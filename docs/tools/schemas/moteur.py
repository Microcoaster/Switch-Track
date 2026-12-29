"""Le moteur des schémas du dépôt.

Un schéma est décrit une seule fois, en Python, et sort en deux images à fond
transparent : <nom>.png pour le thème clair de GitHub, <nom>-dark.png pour le
thème sombre. S'il contient des mots, il sort aussi en anglais, dans docs/en/.

    from moteur import Schema, t

    def dessin(s):
        a = s.boite(1, 1, 160, 64, "USB-C", [t("prise", "socket")])
        b = s.boite(240, 1, 160, 64, "Chargeur", ["`U101`"])
        s.lien([a.d(), b.g()], couleur="puissance")

    SCHEMA = Schema("exemple", hauteur=66, dessin=dessin)

Avant d'écrire quoi que ce soit, le moteur mesure chaque texte dans la page et
refuse un schéma où deux textes se touchent, où un texte sort du cadre, coupe
un trait ou le bord d'une boîte, et où deux liaisons se croisent sans nœud.

Mode d'emploi complet : README.md, à côté de ce fichier. Seule dépendance
hors de Python : Pillow. L'image est prise par Edge ou Chrome, sans fenêtre.
"""
import base64
import html
import io
import json
import os
import re
import shutil
import subprocess
import tempfile
from pathlib import Path

from PIL import Image

ICI = Path(__file__).resolve().parent
DOCS = ICI.parent.parent
LARGEUR = 1012          # la colonne du README de GitHub, en pixels CSS
DENSITE = 2             # deux pixels d'image par pixel CSS

# ------------------------------------------------------------------- charte ---
SANS = '-apple-system, "Segoe UI", "Noto Sans", Helvetica, Arial, sans-serif'
MONO = 'ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, monospace'

# jeton : (thème clair, thème sombre). Les accents ont chacun un seul sens.
JETONS = {
    "encre":     ("#1f2328", "#f0f6fc"),  # textes principaux, traits neutres
    "second":    ("#59636e", "#9198a1"),  # textes secondaires, bords des boîtes
    "filet":     ("#d1d9e0", "#3d444d"),  # filets, axes, séparateurs
    "fond":      ("#ffffff", "#0d1117"),  # texte posé sur un aplat, jamais un fond d'image
    "puissance": ("#d1242f", "#ff7b72"),  # alimentation
    "masse":     ("#59636e", "#9198a1"),  # 0 V
    "signal":    ("#0969da", "#4493f8"),  # tout ou rien, commande, bus de données
    "analogique": ("#8250df", "#ab7df8"),  # mesures
    "vérin":     ("#bc4c00", "#f0883e"),  # sortie vers le vérin
    "charge":    ("#1a7f37", "#3fb950"),  # charge, état correct
}
THEMES = {"clair": 0, "sombre": 1}
TAILLES = (14, 12)      # 28 et 24 px dans l'image
TRAIT, FILET = 2, 1     # épaisseurs, en pixels CSS
FLECHE_L, FLECHE_H = 9, 4.5


class SchemaRefuse(Exception):
    """Le schéma ne respecte pas les règles ; le message dit où."""


_langue = "fr"


def t(fr, en):
    """Le texte dans la langue en cours."""
    return en if _langue == "en" else fr


def css(nom):
    """Le nom d'un jeton devient une valeur CSS ; « none » reste tel quel."""
    if nom == "none":
        return nom
    if nom not in JETONS:
        raise SchemaRefuse(f"couleur hors charte : {nom!r} (au choix : {', '.join(JETONS)})")
    return f"var(--{nom})"


def _n(v):
    return f"{v:.2f}".rstrip("0").rstrip(".")


def _balises(texte):
    """« `nom` » passe en chasse fixe, « **mot** » en demi-gras."""
    s = html.escape(texte, quote=False)
    s = re.sub(r"`([^`]+)`", r'<tspan class="mono">\1</tspan>', s)
    return re.sub(r"\*\*([^*]+)\*\*", r'<tspan class="gras">\1</tspan>', s)


class Boite:
    """Un rectangle posé, et ses points d'accroche.

    g, d, h, b : gauche, droite, haut, bas. Sans argument, le milieu du côté ;
    avec un nombre, l'ordonnée (g, d) ou l'abscisse (h, b) voulue.
    """

    def __init__(self, x, y, l, h, nom=""):
        self.x, self.y, self.l, self.ht, self.nom = x, y, l, h, nom
        self.cx, self.cy = x + l / 2, y + h / 2
        self.x2, self.y2 = x + l, y + h

    def g(self, y=None):
        return (self.x, self.cy if y is None else y)

    def d(self, y=None):
        return (self.x2, self.cy if y is None else y)

    def h(self, x=None):
        return (self.cx if x is None else x, self.y)

    def b(self, x=None):
        return (self.cx if x is None else x, self.y2)


class Page:
    """La feuille sur laquelle dessin(s) écrit. Unités : pixels CSS."""

    def __init__(self, nom, largeur, hauteur):
        self.nom, self.l, self.h = nom, largeur, hauteur
        self.svg = []       # dessous : aplats et boîtes ; dessus : traits et textes
        self.boites, self.liens, self.noeuds, self.obstacles = [], [], [], []
        self.images = 0

    # ----------------------------------------------------------- textes ---
    def texte(self, x, y, contenu, taille=12, couleur="encre", gras=False, mono=False, ancre="g", autour=False):
        """Une ligne de texte. y = ligne de base ; ancre : g, m (milieu) ou d.

        autour=True : la ligne de base devient le milieu vertical des lettres.
        """
        if taille not in TAILLES:
            raise SchemaRefuse(f"{self.nom} : taille {taille} hors échelle {TAILLES} pour « {contenu} »")
        if autour:
            y += taille * 0.36
        cls = " ".join(c for c, v in (("gras", gras), ("mono", mono)) if v)
        cls = f' class="{cls}"' if cls else ""
        anc = {"g": "start", "m": "middle", "d": "end"}[ancre]
        self.svg.append(f'<text x="{_n(x)}" y="{_n(y)}" font-size="{taille}" text-anchor="{anc}"'
                        f' fill="{css(couleur)}"{cls}>{_balises(contenu)}</text>')

    def lignes(self, x, y, contenus, taille=12, interligne=18, **style):
        """Plusieurs lignes, de haut en bas ; rend la dernière ligne de base."""
        for i, c in enumerate(contenus):
            self.texte(x, y + i * interligne, c, taille, **style)
        return y + (len(contenus) - 1) * interligne

    # ----------------------------------------------------------- boîtes ---
    def boite(self, x, y, l, h, titre="", lignes=(), bord="second", aligne="g", marge=14):
        """Un rectangle au trait fin : un titre, puis des lignes secondaires.

        Le bloc de texte est centré en hauteur. aligne : g ou m (milieu).
        Sans titre ni lignes, la boîte reste vide : poser ses textes soi-même.
        """
        b = Boite(x, y, l, h, titre)
        self.boites.append(b)
        self.svg.append(f'<rect x="{_n(x)}" y="{_n(y)}" width="{_n(l)}" height="{_n(h)}" fill="none"'
                        f' stroke="{css(bord)}" stroke-width="{FILET}"/>')
        if titre or lignes:
            tx, anc = (b.cx, "m") if aligne == "m" else (x + marge, "g")
            haut = (10 if titre else 0) + 18 * len(lignes) - (0 if titre else 9)
            y0 = b.cy - haut / 2 + (10 if titre else 9)
            if titre:
                self.texte(tx, y0, titre, 14, gras=True, ancre=anc)
                y0 += 18
            self.lignes(tx, y0, lignes, couleur="second", ancre=anc)
        return b

    def broche(self, x, y, nom, cote="d", couleur="signal", plein=False):
        """Une étiquette de broche en chasse fixe, posée contre (x, y).

        cote : d = l'étiquette part vers la droite de x, g = vers la gauche.
        """
        l = round(len(nom) * 12 * 0.605) + 14
        b = Boite(x if cote == "d" else x - l, y - 10, l, 20, nom)
        self.boites.append(b)
        self.svg.append(f'<rect x="{_n(b.x)}" y="{_n(b.y)}" width="{l}" height="20"'
                        f' fill="{css(couleur if plein else "none")}" stroke="{css(couleur)}"/>')
        self.texte(b.cx, y, nom, 12, "fond" if plein else couleur, mono=True, ancre="m", autour=True)
        return b

    # --------------------------------------------------------- liaisons ---
    def lien(self, points, couleur="encre", fleche="fin", tirets=False, oblique=False, epaisseur=TRAIT):
        """Une liaison qui passe par ces points. fleche : fin, debut, deux ou None.

        Les segments doivent être droits, horizontaux ou verticaux, sauf si
        oblique=True.
        """
        c = css(couleur)
        pts = [tuple(map(float, p)) for p in points]
        if not oblique:
            for (xa, ya), (xb, yb) in zip(pts, pts[1:]):
                if abs(xa - xb) > 0.01 and abs(ya - yb) > 0.01:
                    raise SchemaRefuse(f"{self.nom} : segment oblique ({xa}, {ya}) vers ({xb}, {yb})")
        self.liens.append(list(pts))
        trace = list(pts)
        if fleche in ("fin", "deux"):
            trace[-1] = self._fleche(pts[-2], pts[-1], c)
        if fleche in ("debut", "deux"):
            trace[0] = self._fleche(pts[1], pts[0], c)
        d = "M" + " L".join(f"{_n(x)} {_n(y)}" for x, y in trace)
        pointille = ' stroke-dasharray="6 4"' if tirets else ""
        self.svg.append(f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{epaisseur}"{pointille}/>')

    def _fleche(self, de, vers, c):
        """Dessine la pointe et rend le point où le trait doit s'arrêter."""
        dx, dy = vers[0] - de[0], vers[1] - de[1]
        n = (dx * dx + dy * dy) ** 0.5
        ux, uy = dx / n, dy / n
        px, py = vers[0] - ux, vers[1] - uy      # un pixel d'air avant le bord
        bx, by = px - ux * FLECHE_L, py - uy * FLECHE_L
        p = [(px, py), (bx - uy * FLECHE_H, by + ux * FLECHE_H), (bx + uy * FLECHE_H, by - ux * FLECHE_H)]
        self.svg.append(f'<path d="M{" L".join(f"{_n(a)} {_n(b)}" for a, b in p)} Z" fill="{c}"/>')
        return bx + ux, by + uy

    def noeud(self, x, y, couleur="puissance"):
        """Un point de jonction : ici, et seulement ici, des liaisons se touchent."""
        self.noeuds.append((x, y))
        self.svg.append(f'<circle cx="{_n(x)}" cy="{_n(y)}" r="4" fill="{css(couleur)}"/>')

    # ------------------------------------------- traits, aplats, cotes ---
    def filet(self, x1, y1, x2, y2, couleur="filet", epaisseur=FILET, tirets=False, libre=False):
        """Un trait de mise en page. libre=True : un texte a le droit de le toucher."""
        if not libre:
            self.obstacles.append(((x1, y1), (x2, y2)))
        pointille = ' stroke-dasharray="3 3"' if tirets else ""
        self.svg.append(f'<path d="M{_n(x1)} {_n(y1)} L{_n(x2)} {_n(y2)}" stroke="{css(couleur)}"'
                        f' stroke-width="{epaisseur}"{pointille}/>')

    def aplat(self, x, y, l, h, couleur="charge", force=1.0):
        """Un rectangle plein, sans bord. force : opacité (0.15 pour une teinte)."""
        self.svg.append(f'<rect x="{_n(x)}" y="{_n(y)}" width="{_n(l)}" height="{_n(h)}"'
                        f' fill="{css(couleur)}" fill-opacity="{_n(force)}"/>')

    def cote(self, a, b, contenu, decalage=20, couleur="second"):
        """Une cote horizontale ou verticale entre deux points, décalée de l'objet.

        decalage > 0 : vers le bas ou la droite ; < 0 : vers le haut ou la gauche.
        """
        (xa, ya), (xb, yb) = a, b
        s = 1 if decalage > 0 else -1
        c = css(couleur)
        if abs(ya - yb) < 0.01 or abs(xb - xa) > abs(yb - ya):
            y = (max(ya, yb) if s > 0 else min(ya, yb)) + decalage
            p, q = (xa, y), (xb, y)
            rappels = [((xa, ya + 3 * s), (xa, y + 4 * s)), ((xb, yb + 3 * s), (xb, y + 4 * s))]
            pose = ((xa + xb) / 2, y - 7 if s < 0 else y + 17, "m")
        else:
            x = (max(xa, xb) if s > 0 else min(xa, xb)) + decalage
            p, q = (x, ya), (x, yb)
            rappels = [((xa + 3 * s, ya), (x + 4 * s, ya)), ((xb + 3 * s, yb), (x + 4 * s, yb))]
            pose = (x + 9 * s, (ya + yb) / 2 + 4.3, "g" if s > 0 else "d")
        for u, v in rappels:
            self.filet(*u, *v, couleur="filet")
        self.obstacles.append((p, q))
        d1, d2 = self._fleche(q, p, c), self._fleche(p, q, c)
        self.svg.append(f'<path d="M{_n(d1[0])} {_n(d1[1])} L{_n(d2[0])} {_n(d2[1])}" stroke="{c}"/>')
        self.texte(pose[0], pose[1], contenu, 12, ancre=pose[2])

    def legende(self, x, y, entrees, pas=None):
        """Une ligne de légende : [(jeton, texte)] ou [(jeton, texte, True)] en tirets.

        pas : écart entre deux entrées, une valeur ou une liste ; par défaut
        il est estimé d'après la longueur du texte.
        """
        for i, e in enumerate(entrees):
            jeton, mot, tir = (*e, False)[:3]
            d = ' stroke-dasharray="6 4"' if tir else ""
            self.svg.append(f'<path d="M{_n(x)} {_n(y)} h24" stroke="{css(jeton)}" stroke-width="{TRAIT}"{d}/>')
            self.texte(x + 32, y, mot, 12, "second", autour=True)
            p = pas[i] if isinstance(pas, (list, tuple)) and i < len(pas) else pas
            x += p if isinstance(p, (int, float)) else 32 + len(mot) * 6.6 + 24

    def image(self, clair, x, y, l, h, sombre=None):
        """Une image déjà faite (un cuivre, un rendu), une par thème au besoin.

        Un chemin, ou une image Pillow : elle est alors réduite ici à sa taille
        exacte dans le fichier final, un point pour un point, sans moiré.
        """
        self.images += 1
        for chemin, cls in ((clair, "clair" if sombre else ""), (sombre, "sombre")):
            if chemin:
                if isinstance(chemin, Image.Image):
                    im, f = chemin.convert("RGBA"), io.BytesIO()
                    voulu = round(l * DENSITE), round(h * DENSITE)
                    (im if im.size == voulu else im.resize(voulu, Image.LANCZOS)).save(f, "PNG")
                    octets, typ = f.getvalue(), "png"
                else:
                    octets = Path(chemin).read_bytes()
                    typ = "jpeg" if str(chemin).lower().endswith(("jpg", "jpeg")) else Path(chemin).suffix[1:]
                donnees = base64.b64encode(octets).decode()
                self.svg.append(f'<image class="{cls}" x="{_n(x)}" y="{_n(y)}" width="{_n(l)}" height="{_n(h)}"'
                                f' href="data:image/{typ};base64,{donnees}"/>')

    def brut(self, svg):
        """Du SVG écrit à la main. Couleurs : fill="var(--puissance)", etc.

        Ses <text> sont contrôlés comme les autres ; ses traits ne le sont pas.
        """
        self.svg.append(svg)

    # --------------------------------------------------------- contrôle ---
    def controler(self, textes):
        """Rend la liste des défauts, à partir des textes mesurés dans la page."""
        fautes = []

        def entre(p, a, b):
            return min(a, b) - 0.01 <= p <= max(a, b) + 0.01

        def rect(m):
            return m["x"], m["y"], m["x"] + m["l"], m["y"] + m["h"]

        def coupe(seg, r, m=0.0):
            """Le segment passe-t-il dans le rectangle élargi de m ?"""
            (xa, ya), (xb, yb) = seg
            t0, t1 = 0.0, 1.0
            for o, d, lo, hi in ((xa, xb - xa, r[0] - m, r[2] + m), (ya, yb - ya, r[1] - m, r[3] + m)):
                if abs(d) < 1e-9:
                    if not lo < o < hi:
                        return False
                else:
                    a, b = sorted(((lo - o) / d, (hi - o) / d))
                    t0, t1 = max(t0, a), min(t1, b)
            return t1 - t0 > 1e-6

        for i, a in enumerate(textes):
            ra = rect(a)
            if ra[0] < 0 or ra[1] < 0 or ra[2] > self.l or ra[3] > self.h:
                fautes.append(f"« {a['mot']} » sort du cadre {self.l} x {self.h}")
            for b in textes[i + 1:]:
                rb = rect(b)
                if ra[0] < rb[2] + 2 and rb[0] < ra[2] + 2 and ra[1] < rb[3] and rb[1] < ra[3]:
                    fautes.append(f"« {a['mot']} » et « {b['mot']} » se touchent")
            for l in self.liens:
                if any(coupe(s, ra, 2) for s in zip(l, l[1:])):
                    fautes.append(f"« {a['mot']} » est coupé par une liaison")
            for s in self.obstacles:
                if coupe(s, ra, 1):
                    fautes.append(f"« {a['mot']} » est coupé par un filet")
            for b in self.boites:
                dehors = ra[2] <= b.x - 2 or ra[0] >= b.x2 + 2 or ra[3] <= b.y - 2 or ra[1] >= b.y2 + 2
                dedans = ra[0] >= b.x + 4 and ra[2] <= b.x2 - 4 and ra[1] >= b.y + 2 and ra[3] <= b.y2 - 2
                if not dehors and not dedans:
                    fautes.append(f"« {a['mot']} » touche le bord de la boîte « {b.nom} »")

        for i, a in enumerate(self.boites):
            if a.x < 0.5 or a.y < 0.5 or a.x2 > self.l - 0.5 or a.y2 > self.h - 0.5:
                fautes.append(f"la boîte « {a.nom} » sort du cadre")
            for b in self.boites[i + 1:]:
                separes = a.x2 <= b.x or b.x2 <= a.x or a.y2 <= b.y or b.y2 <= a.y
                ab = a.x >= b.x and a.x2 <= b.x2 and a.y >= b.y and a.y2 <= b.y2
                ba = b.x >= a.x and b.x2 <= a.x2 and b.y >= a.y and b.y2 <= a.y2
                if not (separes or ab or ba):
                    fautes.append(f"les boîtes « {a.nom} » et « {b.nom} » se chevauchent")

        for l in self.liens:
            for s in zip(l, l[1:]):
                for b in self.boites:
                    if coupe(s, (b.x, b.y, b.x2, b.y2), -1):
                        fautes.append(f"une liaison traverse la boîte « {b.nom} » vers {s[1]}")
                for p in s:
                    if not (0 <= p[0] <= self.l and 0 <= p[1] <= self.h):
                        fautes.append(f"une liaison sort du cadre en {p}")

        for i, la in enumerate(self.liens):
            for lb in self.liens[i + 1:]:
                for (a, b) in zip(la, la[1:]):
                    for (c, d) in zip(lb, lb[1:]):
                        p = _croisement(a, b, c, d)
                        if p and not any(abs(p[0] - x) < 1 and abs(p[1] - y) < 1 for x, y in self.noeuds):
                            fautes.append(f"deux liaisons se touchent sans nœud en ({p[0]:.0f}, {p[1]:.0f})")
                        # superposées sur une longueur, même avec un nœud
                        for k in (0, 1):
                            if all(abs(q[k] - a[k]) < 1 for q in (b, c, d)):
                                j = 1 - k
                                if min(max(a[j], b[j]), max(c[j], d[j])) - max(min(a[j], b[j]), min(c[j], d[j])) > 1:
                                    fautes.append(f"deux liaisons se superposent près de ({a[0]:.0f}, {a[1]:.0f})")
        return list(dict.fromkeys(fautes))


def _croisement(a, b, c, d):
    r, s = (b[0] - a[0], b[1] - a[1]), (d[0] - c[0], d[1] - c[1])
    det = r[0] * s[1] - r[1] * s[0]
    if abs(det) < 1e-9:
        return None
    q = (c[0] - a[0], c[1] - a[1])
    u, v = (q[0] * s[1] - q[1] * s[0]) / det, (q[0] * r[1] - q[1] * r[0]) / det
    if -1e-6 <= u <= 1 + 1e-6 and -1e-6 <= v <= 1 + 1e-6:
        return a[0] + u * r[0], a[1] + u * r[1]
    return None


# --------------------------------------------------------------- navigateur ---
def navigateur():
    """Edge ou Chrome. La variable NAVIGATEUR passe avant tout."""
    essais = [
        os.environ.get("NAVIGATEUR"),
        r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
        r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
        r"C:\Program Files\Google\Chrome\Application\chrome.exe",
        "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
        "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
        *(shutil.which(n) for n in ("microsoft-edge", "google-chrome", "chromium", "chromium-browser")),
    ]
    for e in essais:
        if e and Path(e).exists():
            return e
    raise SystemExit("Ni Edge ni Chrome trouvé : donner son chemin dans la variable NAVIGATEUR.")


# La mesure se lit sur la hauteur des lettres, pas sur l'interligne de la police.
MESURE = """
const r = [...document.querySelectorAll('svg text')].map(e => {
  const b = e.getBBox(), f = parseFloat(getComputedStyle(e).fontSize), y = parseFloat(e.getAttribute('y'));
  const m = e.getCTM(), p = [[b.x, y - .76 * f], [b.x + b.width, y - .76 * f], [b.x, y + .22 * f], [b.x + b.width, y + .22 * f]]
    .map(([u, v]) => [m.a * u + m.c * v + m.e, m.b * u + m.d * v + m.f]);
  const xs = p.map(q => q[0]), ys = p.map(q => q[1]);
  return {mot: e.textContent, x: Math.min(...xs), y: Math.min(...ys),
          l: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys)};
});
document.getElementById('mesure').textContent = JSON.stringify(r);
"""


def _html(page, theme):
    jetons = ";".join(f"--{n}:{v[THEMES[theme]]}" for n, v in JETONS.items())
    cache = "sombre" if theme == "clair" else "clair"
    return f"""<!doctype html><html><head><meta charset="utf-8"><style>
:root{{{jetons}}}
*{{margin:0;padding:0}} html,body{{background:transparent}}
svg{{display:block;font-family:{SANS};text-rendering:geometricPrecision}}
.mono{{font-family:{MONO}}} .gras{{font-weight:600}} image.{cache}{{display:none}}
</style></head><body><svg xmlns="http://www.w3.org/2000/svg" width="{page.l}" height="{page.h}" viewBox="0 0 {page.l} {page.h}">
{chr(10).join(page.svg)}
</svg><script type="application/json" id="mesure"></script><script>{MESURE}</script></body></html>"""


def _lancer(options, page, dossier):
    commande = [navigateur(), "--headless=new", "--disable-gpu", "--no-first-run", "--hide-scrollbars",
                "--disable-extensions", "--disable-lcd-text", f"--user-data-dir={dossier / 'profil'}",
                f"--force-device-scale-factor={DENSITE}", "--default-background-color=00000000",
                *options, page.as_uri()]
    return subprocess.run(commande, capture_output=True, timeout=90).stdout.decode("utf-8", "replace")


# ------------------------------------------------------------------ schéma ---
class Schema:
    """nom : celui du fichier, sans extension. dessin : fonction qui reçoit la Page.

    langues : ("fr", "en") par défaut ; ("fr",) pour une image sans aucun mot.
    sortie : le sous-dossier de docs/ (et de docs/en/).
    """

    def __init__(self, nom, hauteur, dessin, largeur=LARGEUR, langues=("fr", "en"), sortie="img/schemas"):
        self.nom, self.h, self.l, self.dessin = nom, hauteur, largeur, dessin
        self.langues, self.sortie = langues, sortie

    def chemin(self, langue, theme):
        base = DOCS / "en" if langue == "en" else DOCS
        return base / self.sortie / f"{self.nom}{'-dark' if theme == 'sombre' else ''}.png"

    def rendre(self, apercu=None):
        """Contrôle puis écrit toutes les variantes ; rend la liste des fichiers."""
        global _langue
        faits = []
        with tempfile.TemporaryDirectory(prefix="schema-", ignore_cleanup_errors=True) as tmp:
            tmp = Path(tmp)
            pages = {}
            for langue in self.langues:          # tout contrôler avant d'écrire
                _langue = langue
                p = pages[langue] = Page(self.nom, self.l, self.h)
                self.dessin(p)
                f = tmp / f"{langue}.html"
                f.write_text(_html(p, "clair"), encoding="utf-8")
                dom = _lancer(["--dump-dom"], f, tmp)
                m = re.search(r'id="mesure">(.*?)</script>', dom, re.S)
                if not m or not m.group(1):
                    raise SchemaRefuse(f"{self.nom} : le navigateur n'a pas rendu la mesure")
                fautes = p.controler(json.loads(html.unescape(m.group(1))))
                if fautes:
                    raise SchemaRefuse(f"{self.nom} ({langue}) : {len(fautes)} défaut(s)\n  - " + "\n  - ".join(fautes))
            for langue, p in pages.items():
                for theme in THEMES:
                    f, brut = tmp / f"{langue}-{theme}.html", tmp / f"{langue}-{theme}.png"
                    f.write_text(_html(p, theme), encoding="utf-8")
                    # fenêtre plus haute que la page : l'image est coupée au pixel ensuite
                    _lancer([f"--screenshot={brut}", f"--window-size={self.l},{self.h + 120}"], f, tmp)
                    sortie = self.chemin(langue, theme)
                    im = self._verifier(brut, p.images)
                    sortie.parent.mkdir(parents=True, exist_ok=True)
                    im.save(sortie, optimize=True)
                    faits.append(sortie)
        _langue = "fr"
        if apercu:
            self._apercu(Path(apercu))
        return faits

    def _verifier(self, chemin, images):
        if not chemin.exists():
            raise SchemaRefuse(f"{self.nom} : le navigateur n'a pas rendu d'image")
        l, h = self.l * DENSITE, self.h * DENSITE
        im = Image.open(chemin)
        if im.mode != "RGBA" or im.width < l or im.height < h:
            raise SchemaRefuse(f"{self.nom} : capture {im.mode} {im.size}, attendu RGBA {l} x {h} au moins")
        im = im.crop((0, 0, l, h))
        alpha = im.getchannel("A")
        # une image posée (la carte, un cuivre) peut couvrir la feuille : ses bords restent contrôlés
        if alpha.histogram()[0] < (0.05 if images else 0.4) * l * h:
            raise SchemaRefuse(f"{self.nom} : le fond n'est pas transparent")
        x0, y0, x1, y1 = alpha.getbbox()
        if (x0 == 0 or y0 == 0 or x1 == l or y1 == h):
            raise SchemaRefuse(f"{self.nom} : le dessin touche le bord de l'image {(x0, y0, x1, y1)} et risque d'être coupé")
        if h - y1 > 60 * DENSITE:
            print(f"  {self.nom} : {(h - y1) // DENSITE} px vides en bas, la hauteur peut être réduite")
        return im

    def _apercu(self, dossier):
        """Chaque variante posée sur le fond de GitHub qui la reçoit, et sur l'autre."""
        dossier.mkdir(parents=True, exist_ok=True)
        for langue in self.langues:
            for theme, fond in (("clair", "#ffffff"), ("sombre", "#0d1117")):
                im = Image.open(self.chemin(langue, theme))
                f = Image.new("RGBA", (im.width + 80, im.height + 80), fond)
                f.alpha_composite(im, (40, 40))
                f.convert("RGB").save(dossier / f"{self.nom}-{langue}-{theme}.png")
