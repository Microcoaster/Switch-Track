"""Fabrique les documents imprimables du Switch Track à partir de leurs sources en Markdown.

    python hardware/manuel/source/construire.py                 tout
    python hardware/manuel/source/construire.py manuel fiche    seulement ceux-là
    python hardware/manuel/source/construire.py schema          le schéma complété (hardware/schema/completer.py)

Chaque source est transformée en HTML, imprimée par Edge ou Chrome, puis relue : les numéros de
page du sommaire viennent du PDF lui-même. Les images sont prises où elles sont (docs/img, docs/en/img) ;
il suffit de relancer la commande quand elles changent.

Il faut Python 3.10 ou plus récent avec Pillow et PyMuPDF, et Edge ou Chrome (version 131 ou plus récente).
"""
import hashlib
import html
import os
import re
import shutil
import subprocess
import sys
import tempfile
import time
from pathlib import Path

import pymupdf
from PIL import Image

ICI = Path(__file__).resolve().parent
RACINE = ICI.parents[2]
MANUEL = ICI.parent
GITHUB = "https://github.com/Microcoaster/Switch-Track/blob/main/"
sys.path.insert(0, str(ICI))
import donnees  # noqa: E402

DOCUMENTS = {  # nom -> [(langue, source, PDF, titre)]
    "manuel": [
        ("fr", ICI / "manuel.fr.md", MANUEL / "Manuel_SwitchTrack_v1.0.pdf", "Manuel du Switch Track v1.0"),
        ("en", ICI / "manuel.en.md", MANUEL / "Manual_SwitchTrack_v1.0_EN.pdf", "Switch Track v1.0 manual"),
    ],
    "fiche": [
        ("fr", RACINE / "hardware/FICHE_TESTS_SwitchTrack_v1.0.md", MANUEL / "Fiche_mise_en_service_SwitchTrack_v1.0.pdf", "Switch Track v1.0, fiche de mise en service"),
        ("en", RACINE / "hardware/en/TEST_SHEET_SwitchTrack_v1.0.md", MANUEL / "Commissioning_sheet_SwitchTrack_v1.0_EN.pdf", "Switch Track v1.0, commissioning sheet"),
    ],
}
MOTS = {
    "fr": dict(figure="Figure",
               NOTE="Note", TIP="Conseil", IMPORTANT="Important", WARNING="Attention", CAUTION="Danger"),
    "en": dict(figure="Figure",
               NOTE="Note", TIP="Tip", IMPORTANT="Important", WARNING="Warning", CAUTION="Danger"),
}


def navigateur():
    for c in (shutil.which("msedge"), shutil.which("chrome"), shutil.which("google-chrome"), shutil.which("chromium"),
              r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
              r"C:\Program Files\Google\Chrome\Application\chrome.exe",
              "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"):
        if c and os.path.exists(c):
            return c
    sys.exit("Ni Edge ni Chrome trouvé.")


def imprime(page: Path, pdf: Path, profil: Path):
    pdf.unlink(missing_ok=True)
    subprocess.run([navigateur(), "--headless=new", "--disable-gpu", f"--user-data-dir={profil}", "--no-first-run",
                    "--no-pdf-header-footer", "--virtual-time-budget=10000", f"--print-to-pdf={pdf}", page.as_uri()],
                   check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=180)
    for _ in range(100):  # le navigateur rend parfois la main avant d'avoir fini d'écrire
        if pdf.exists() and pdf.stat().st_size:
            return
        time.sleep(.1)
    sys.exit(f"{pdf.name} : rien n'a été imprimé.")


# ───────────── du Markdown au HTML ─────────────
class Document:
    """Le Markdown de GitHub (titres, listes, tableaux, encadrés, code), et quelques lignes de plus :

    # Titre {#nom}                          un chapitre numéroté ; ## une section ; ### un intertitre
    [[nom]]                                 renvoi vers un chapitre, une section ou une figure
    !figure nom classe | image … | légende  une figure numérotée
    !tableau nom                            un tableau de donnees.py
    !page                                   change de page
    !html … !fin                            du HTML tel quel
    !sommaire                               le sommaire

    Dans une page lue aussi sur GitHub, une directive se cache dans un commentaire, <!--!figure …-->, suivie
    du HTML qui la remplace là-bas ; et <!--github--> … <!--fin--> n'est pas imprimé.
    """

    def __init__(self, langue, source: Path, atelier: Path, titre):
        self.l, self.source, self.atelier, self.titre, self.t = langue, source, atelier, titre, MOTS[langue]
        self.reperes, self.plan, self.manquants = {}, [], set()
        self.html_brut, self.options = [], {}

    # -- images : réduites à la définition d'impression, transparence posée sur du blanc
    def image(self, chemin, largeur_mm):
        p = (RACINE / chemin.lstrip("/")).resolve()
        if self.l == "en":
            en = Path(str(p).replace(str(RACINE / "docs"), str(RACINE / "docs" / "en"), 1))
            p = en if en.exists() else p
        if p.suffix == ".svg":
            return p.as_uri()
        photo = p.suffix.lower() in (".jpg", ".jpeg") or "interface" in p.parts
        dpi = 230 if photo else 400
        cle = hashlib.sha1(f"{p}{p.stat().st_mtime_ns}{largeur_mm}{dpi}".encode()).hexdigest()[:12]
        out = self.atelier / f"{p.stem}-{cle}{'.jpg' if photo else '.png'}"
        if not out.exists():
            im = Image.open(p)
            if im.mode != "RGB":
                im = im.convert("RGBA")
                fond = Image.new("RGBA", im.size, "white")
                fond.alpha_composite(im)
                im = fond.convert("RGB")
            large = round(largeur_mm / 25.4 * dpi)
            if im.width > large:
                im = im.resize((large, round(im.height * large / im.width)), Image.LANCZOS)
            im.save(out, **({"quality": 88} if photo else {"optimize": True}))
        return out.as_uri()

    # -- le texte d'une ligne
    def ligne(self, s):
        codes = []
        s = re.sub(r"`([^`]+)`", lambda m: codes.append(m[1]) or f"\x01{len(codes) - 1}\x02", s)
        s = html.escape(s, quote=False).replace("&lt;br&gt;", "<br>").replace("&amp;nbsp;", "&nbsp;")
        s = re.sub(r"\[\[([\w-]+)\]\]", self.renvoi, s)
        s = re.sub(r"\[([^\]]+)\]\(([^)\s]+)\)", self.lien, s)
        s = re.sub(r"&lt;(https?://[^&\s]+)&gt;", r'<a href="\1">\1</a>', s)
        s = re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", s)
        s = re.sub(r"(?<![\w*])\*([^*\s][^*]*?)\*(?!\w)", r"<i>\1</i>", s)
        s = re.sub(r"_{4,}", '<span class="blanc"></span>', s)
        s = s.replace("☐", '<span class="case"></span>')
        if self.l == "fr":  # espaces insécables devant la ponctuation haute, et entre un nombre et son unité
            s = re.sub(r" ([;:!?»%])", "\u00a0\\1", s).replace("« ", "«\u00a0")
        s = re.sub(r"(\d) (V|A|mA|µA|mAh|mm|cm|kΩ|MΩ|Ω|µF|nF|µs|ms|s|min|h|°C|W|Mo|MB|g|kHz|MHz|GHz|bauds?|baud|€)\b", "\\1\u00a0\\2", s)
        return re.sub("\x01(\\d+)\x02", lambda m: f"<code>{html.escape(codes[int(m[1])], quote=False)}</code>", s)

    def renvoi(self, m):
        r = self.reperes.get(m[1])
        if not r:
            self.manquants.add(m[1])
            return "?"
        return f'<a class="renvoi" href="#{m[1]}">{r}</a>'  # le numéro seul : la phrase dit « section » ou « figure »

    def lien(self, m):
        texte, cible = m[1], m[2]
        if cible.startswith("#"):
            return f'<a href="{cible}">{texte}</a>' if cible[1:] in self.reperes else texte
        if not re.match(r"https?:", cible):  # un fichier du dépôt : le PDF voyage seul, le lien mène à GitHub
            chemin, _, ancre = cible.partition("#")
            p = (self.source.parent / chemin).resolve()
            if self.source.parent in (ICI, RACINE / "hardware/schema"):  # leurs chemins partent de la racine
                p = (RACINE / chemin).resolve()
            if not p.exists():
                self.manquants.add(cible)
            cible = GITHUB + p.relative_to(RACINE).as_posix() + (f"#{ancre}" if ancre else "")
        return f'<a href="{cible}">{texte}</a>'

    # -- premier passage : numéroter les titres et les figures
    def numerote(self, lignes):
        c = s = f = 0
        annexe = False
        for l in lignes:
            if m := re.match(r"(#{1,2}) (.*?)\s*\{#([\w-]+)([^}]*)\}\s*$", l):
                nu = "nu" in m[4].split()
                annexe = "annexe" in m[4].split() or (annexe and len(m[1]) == 2)
                if len(m[1]) == 1:
                    s = 0
                    if annexe:
                        self.annexes = getattr(self, "annexes", 0) + 1
                        n = chr(64 + self.annexes)
                    elif nu:
                        n = ""
                    else:
                        c += 1
                        n = str(c)
                    self.chapitre = n
                else:
                    s += 1
                    n = f"{self.chapitre}.{s}" if self.chapitre else ""
                self.reperes[m[3]] = n if n else re.sub(r"[*`]", "", m[2])
                self.plan.append((len(m[1]), n, m[2], m[3]))
            elif m := re.match(r"!figure ([\w-]+)", l):
                f += 1
                self.reperes[m[1]] = str(f)

    # -- second passage : les blocs
    def convertit(self, pages=None):
        texte = self.source.read_text(encoding="utf-8")
        if texte.startswith("---\n"):
            tete, texte = texte[4:].split("\n---\n", 1)
            self.options = dict(l.split(": ", 1) for l in tete.splitlines() if ": " in l)
        texte = re.sub(r"<!--github-->.*?<!--fin-->", "", texte, flags=re.S)  # ce qui n'a de sens qu'à l'écran
        texte = re.sub(r"<!--(!.*?)-->\n(?:<.*\n)*", r"\1\n", texte)          # une directive cachée, et le HTML qui la remplace sur GitHub
        lignes = [l for l in texte.splitlines() if not l.startswith("<!--")]
        if not any(re.match(r"## .*\{#", l) or re.match(r"# .*\{#", l) for l in lignes):
            lignes = self.adopte(lignes)
        self.reperes, self.plan, self.annexes, self.chapitre = {}, [], 0, ""
        self.numerote(lignes)
        self.pages = pages or {}
        out, i = [], 0
        numeros = {ident: n for _, n, _, ident in self.plan}
        while i < len(lignes):
            l = lignes[i]
            if not l.strip() or l.startswith("<!--"):
                i += 1
            elif l.startswith("```"):
                j = next(k for k in range(i + 1, len(lignes)) if lignes[k].startswith("```"))
                out.append("<pre>" + html.escape("\n".join(lignes[i + 1:j]), quote=False) + "</pre>")
                i = j + 1
            elif m := re.match(r"(#{1,4}) (.*?)\s*(?:\{#([\w-]+)([^}]*)\})?\s*$", l):
                n = len(m[1])
                num = numeros.get(m[3], "") if m[3] else ""
                ident = f' id="{m[3]}"' if m[3] else ""
                cls = f' class="{m[4].strip()}"' if m[3] and m[4].strip() else ""
                span = f'<span class="num">{num}</span>' if num else ""
                out.append(f"<h{n}{ident}{cls}>{span}<span>{self.ligne(m[2])}</span></h{n}>")
                i += 1
            elif l.startswith("!html"):
                j = lignes.index("!fin", i)
                out.append("\n".join(lignes[i + 1:j]))
                i = j + 1
            elif l.startswith("!page"):
                out.append('<div class="saut"></div>')
                i += 1
            elif l.startswith("!sommaire"):
                out.append(self.sommaire(l))
                i += 1
            elif l.startswith("!tableau "):
                out.append(donnees.tableau(l.split()[1], self))
                i += 1
            elif l.startswith("!figure "):
                out.append(self.figure(l))
                i += 1
            elif l.startswith(">"):
                j = i
                while j < len(lignes) and lignes[j].startswith(">"):
                    j += 1
                bloc = [re.sub(r"^> ?", "", x) for x in lignes[i:j]]
                genre = "NOTE"
                if m := re.match(r"\[!(\w+)\]", bloc[0]):
                    genre, bloc = m[1], bloc[1:]
                out.append(f'<aside class="{genre.lower()}"><b class="genre">{self.t[genre]}</b>{self.blocs(bloc)}</aside>')
                i = j
            else:
                j = i + 1
                special = r"(#|>|```|!\w|$)"
                if not l.startswith("|"):
                    while j < len(lignes) and not re.match(special, lignes[j]) and not lignes[j].startswith("|") \
                            and bool(re.match(r"( {2,}|- |\d+\. )", lignes[j])) == bool(re.match(r"(- |\d+\. )", l)):
                        j += 1
                else:
                    while j < len(lignes) and lignes[j].startswith("|"):
                        j += 1
                out.append(self.blocs(lignes[i:j]))
                i = j
        return "\n".join(out)

    def adopte(self, lignes):
        """Un document écrit d'abord pour GitHub : ses titres reçoivent l'ancre que GitHub leur donne."""
        sortie = []
        for l in lignes:
            if m := re.match(r"(#{1,3}) (.+?)\s*$", l):
                nom = re.sub(r"[^\w\- ]", "", m[2].lower()).replace(" ", "-")
                l = f"{m[1]} {m[2]} {{#{nom} nu}}" if len(m[1]) < 3 else l
            sortie.append(l)
        return sortie

    def blocs(self, b):
        """Paragraphes, listes et tableaux."""
        out, i = [], 0
        while i < len(b):
            l = b[i]
            if not l.strip():
                i += 1
            elif l.startswith("|"):
                j = i
                while j < len(b) and b[j].startswith("|"):
                    j += 1
                out.append(self.table(b[i:j]))
                i = j
            elif m := re.match(r"(- |\d+\. )", l):
                tag, items, j = ("ul" if m[1] == "- " else "ol"), [], i
                while j < len(b) and (re.match(r"(- |\d+\. )", b[j]) or b[j].startswith("  ")):
                    if k := re.match(r"(?:- |\d+\. )(.*)", b[j]):
                        items.append(k[1])
                    else:
                        items[-1] += " " + b[j].strip()
                    j += 1
                debut = int(m[1][:-2]) if tag == "ol" else 1
                attr = f' start="{debut}" style="--n:{debut - 1}"' if debut != 1 else ""
                out.append(f"<{tag}{attr}>" + "".join(f"<li>{self.ligne(x)}</li>" for x in items) + f"</{tag}>")
                i = j
            else:
                j = i
                while j < len(b) and b[j].strip() and not re.match(r"(\||- |\d+\. )", b[j]):
                    j += 1
                j = max(j, i + 1)
                out.append(f"<p>{self.ligne(' '.join(x.strip() for x in b[i:j]))}</p>")
                i = j
        return "".join(out)

    def table(self, rangs, classe=""):
        cases = lambda r: [c.strip().replace("\x03", "|") for c in r.strip().replace("\\|", "\x03").strip("|").split("|")]
        tete, corps = cases(rangs[0]), [cases(r) for r in rangs[2:]]
        return self.tableau(tete, corps, classe)

    def tableau(self, tete, corps, classe=""):
        """Une ligne d'une seule case non vide, suivie de cases vides à « === », est un intertitre."""
        noms = [re.sub(r"\W", "", t.lower()) for t in tete]
        n = len(tete)
        vide = not any(tete)
        h = "" if vide else "<thead><tr>" + "".join(f"<th>{self.ligne(t)}</th>" for t in tete) + "</tr></thead>"
        r = []
        for c in corps:
            if len(c) == 1:
                r.append(f'<tr class="titre"><td colspan="{n}">{self.ligne(c[0])}</td></tr>')
                continue
            r.append("<tr>" + "".join(f'<td class="c-{noms[i] or i}">{self.ligne(x)}</td>' for i, x in enumerate(c)) + "</tr>")
        cl = " ".join(filter(None, [classe, "court" if len(corps) <= 12 else "", "sans-tete" if vide else "", "t-" + (noms[0] or "x")]))
        return f'<table class="{cl}">{h}<tbody>{"".join(r)}</tbody></table>'

    def figure(self, l):
        tete, images, legende = [x.strip() for x in l[8:].split("|", 2)]
        nom, *cl = tete.split()
        images = images.split()
        largeur = next((int(c[1:]) for c in cl if re.match(r"l\d+$", c)), 170)
        chaque = largeur / len(images) if "rang" in cl else largeur
        corps = ""
        for im in images:
            if im.startswith("@"):
                corps += donnees.dessin(im[1:], self)
            else:
                corps += f'<img src="{self.image(im, chaque)}" alt="">'
        num = self.reperes[nom]
        cadre = ' data-photo=""' if any(x.endswith(".jpg") or "/interface/" in x for x in images) else ""
        return (f'<figure id="{nom}" class="{" ".join(c for c in cl if not re.match(r"l[0-9]+$", c))}"{cadre} style="--l:{largeur}mm"><div class="images">{corps}</div>'
                f'<figcaption><b>{self.t["figure"]} {num}.</b> {self.ligne(legende)}</figcaption></figure>')

    def sommaire(self, l):
        out = []
        for niveau, n, titre, ident in self.plan:
            if "sommaire" in ident or niveau > (2 if "detail" in l else 1):
                continue
            out.append(f'<li class="n{niveau}"><a href="#{ident}"><span class="num">{n}</span><span class="t">{self.ligne(titre)}</span><span class="pg">{self.pages.get(ident, "")}</span></a></li>')
        return f'<ol class="sommaire">{"".join(out)}</ol>'

    def page(self, corps):
        style = (ICI / "document.css").read_text(encoding="utf-8").replace("url(\"", f'url("{ICI.as_uri()}/')
        pied = html.escape(self.options.get("pied", self.titre)).replace('"', "'")
        return (f'<!DOCTYPE html><html lang="{self.l}"><head><meta charset="utf-8"><title>{html.escape(self.titre)}</title>'
                f'<style>{style}\n:root{{--pied:"{pied}"}}</style></head><body class="{self.options.get("classe", "manuel" if self.source.parent == ICI else "fiche")}">'
                f"{corps.replace('{{logo-blanc}}', (ICI / 'logo/microcoaster_blanc.svg').as_uri()).replace('{{logo-noir}}', (ICI / 'logo/microcoaster_noir.svg').as_uri())}</body></html>")


def ou_sont(pdf, identifiants):
    """La page de chaque titre, lue dans les liens du PDF."""
    d, pages = pymupdf.open(pdf), {}
    for p in d:
        for lien in p.get_links():
            nom = lien.get("nameddest") or ""
            if nom in identifiants and lien.get("page", -1) >= 0:
                pages[nom] = lien["page"] + 1
    return pages


def fabrique(langue, source, pdf, titre, atelier: Path, finition=None, retouche=None):
    atelier.mkdir(parents=True, exist_ok=True)
    doc = Document(langue, source, atelier, titre)
    page, brouillon = atelier / f"{pdf.stem}.html", atelier / f"{pdf.stem}.pdf"
    pages = {}
    for _ in range(3):
        corps = doc.convertit(pages)
        corps = re.sub(r"\{\{image (\S+) (\d+)\}\}", lambda m: doc.image(m[1], int(m[2])), corps)
        if retouche:
            corps = retouche(corps, doc)
        page.write_text(doc.page(corps), encoding="utf-8")
        imprime(page, brouillon, atelier / "profil")
        trouve = ou_sont(brouillon, {p[3] for p in doc.plan})
        if trouve == pages or "!sommaire" not in source.read_text(encoding="utf-8"):
            break
        pages = trouve
    if doc.manquants:
        sys.exit(f"{source.name} : renvois ou liens sans cible : {', '.join(sorted(doc.manquants))}")
    d = pymupdf.open(brouillon)
    toc = [[n, re.sub(r"[*`]", "", f"{num}  {t}" if num else t), pages[i]] for n, num, t, i in doc.plan if i in pages]
    if toc and toc[0][0] == 1:
        d.set_toc(toc)
    if finition:
        finition(d, doc)
    d.set_metadata({"title": titre, "subject": "MicroCoaster Switch Track v1.0", "author": "MicroCoaster", "keywords": "", "creator": "", "producer": ""})
    d.save(pdf, garbage=4, deflate=True, deflate_fonts=True, use_objstms=1)
    print(f"{pdf.relative_to(RACINE).as_posix()} : {len(d)} pages, {pdf.stat().st_size / 1e6:.1f} Mo")
    return doc


def pose_schemas(d, doc):
    """Pose les pages du schéma, en vectoriel, dans les cadres que le document leur réserve."""
    import completer
    completer.pose(d, doc)


def dessins(atelier):
    """Les points de test, en fichier : la même figure que dans les PDF, pour la fiche lue sur GitHub."""
    svg = donnees.dessin("points", Document("fr", ICI, atelier, "")).replace(' style="width:var(--l)"', "")
    svg = svg.replace("JetBrains Mono", "Consolas, Menlo, monospace").replace('font-size="3">', 'font-size="3"><rect x="-19" y="-8.5" width="135" height="73" rx="2" fill="#fff"/>', 1)
    (MANUEL / "points-de-test.svg").write_text(svg + "\n", encoding="utf-8", newline="\n")


def main(demandes):
    sys.path.insert(0, str(RACINE / "hardware/schema"))
    noms = demandes or ["schema", "fiche", "manuel"]
    with tempfile.TemporaryDirectory(prefix="switchtrack-", ignore_cleanup_errors=True) as t:
        atelier = Path(os.environ.get("MC_ATELIER", t))
        for nom in noms:
            if nom == "schema":
                import completer
                completer.main([], atelier)
                continue
            for langue, source, pdf, titre in DOCUMENTS[nom]:
                if nom == "fiche" and langue == "fr":
                    dessins(atelier)
                fabrique(langue, source, pdf, titre, atelier, pose_schemas if nom == "manuel" else None)


if __name__ == "__main__":
    main(sys.argv[1:])
