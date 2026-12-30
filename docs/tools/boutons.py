# -*- coding: utf-8 -*-
"""Les boutons des pages : de vraies images à cliquer, à la place des liens bleus.

    python docs/tools/boutons.py                      refait tous les boutons, et retire ceux qui ne sont plus dans la liste
    python docs/tools/boutons.py --poser README.md    pose les boutons d'une page (ou de toutes, sans nom)
    python docs/tools/boutons.py --controle           cherche les liens en texte et les boutons mal posés
    python docs/tools/boutons.py --sortie <dossier>   essaie sans toucher à docs/

Un bouton est décrit une seule fois, dans BOUTONS. Il sort en vectoriel, clair et sombre, en français et en anglais :

    docs/img/boutons/<nom>.svg   <nom>-dark.svg       et les mêmes dans docs/en/img/boutons/

Pour en mettre un dans une page, écrire {{nom cible}}, puis lancer --poser : le HTML complet le remplace.
{{en:nom cible}} prend la version anglaise dans une page française, et inversement avec fr:.
Relancer --poser après un changement de libellé met à jour les textes de remplacement des boutons déjà posés.

Les couleurs, la police et sa graisse viennent de schemas/style.py. Dépendances : Pillow, fontTools et brotli.
"""
import argparse
import html
import math
import os
import re
import sys
from pathlib import Path

ICI = Path(__file__).resolve().parent
DEPOT = ICI.parent.parent
sys.path.insert(0, str(ICI / "schemas"))
sys.dont_write_bytecode = True

import moteur  # noqa: E402
import style  # noqa: E402

# nom : (français, anglais, genre, pictogramme)
# genre : plein = le document à ouvrir en premier ; contour = tous les autres ; actif = la langue de la page ;
#         section = un saut dans la page, chevron à droite ; numero = le même, réduit à un chiffre
BOUTONS = {
    # langue et navigation
    "francais":           ("Français", "Français", "contour", "langue"),
    "francais-actif":     ("Français", "Français", "actif", "coche"),
    "english":            ("English", "English", "contour", "langue"),
    "english-actif":      ("English", "English", "actif", "coche"),
    "projet":             ("Page du projet", "Project page", "contour", "retour"),
    "haut":               ("Haut de page", "Back to top", "contour", "haut"),
    # sommaire de la page du projet
    "section-utilite":    ("À quoi il sert", "What it is for", "section", ""),
    "section-bascule":    ("Comment il bascule", "How it switches", "section", ""),
    "section-mecanisme":  ("Le mécanisme et le montage", "The mechanism and its assembly", "section", ""),
    "section-carte":      ("La carte de commande", "The control board", "section", ""),
    "section-energie":    ("L'énergie", "Power", "section", ""),
    "section-charge":     ("La charge", "Charging", "section", ""),
    "section-prises":     ("Prises, LED et boutons", "Connectors, LEDs and buttons", "section", ""),
    "section-brochage":   ("Le brochage", "The pinout", "section", ""),
    "section-firmware":   ("Le firmware", "The firmware", "section", ""),
    "section-web":        ("L'application web", "The web app", "section", ""),
    "section-protocole":  ("Le protocole", "The protocol", "section", ""),
    "section-securite":   ("La sécurité", "Security", "section", ""),
    "section-construire": ("Construire le sien", "Build your own", "section", ""),
    "section-depot":      ("Contenu du dépôt", "Repository contents", "section", ""),
    "section-images":     ("Refaire les images", "Making the pictures", "section", ""),
    "section-etat":       ("État du projet", "Project status", "section", ""),
    "section-licences":   ("Licences", "Licences", "section", ""),
    # sommaire du protocole
    "section-principe":   ("Le principe", "The principle", "section", ""),
    "section-sujets":     ("Les sujets", "The topics", "section", ""),
    "section-ordres":     ("Les ordres", "The commands", "section", ""),
    "section-refus":      ("Les refus et les échecs", "Refusals and failures", "section", ""),
    "section-faits":      ("Les faits", "The events", "section", ""),
    "section-arret":      ("L'arrêt d'urgence", "The emergency stop", "section", ""),
    "section-passages":   ("Les passages de train", "Train passes", "section", ""),
    "section-demarrage":  ("La mise en route", "First setup", "section", ""),
    "section-wifi":       ("Changer de Wi-Fi, oublier un module", "Changing Wi-Fi, forgetting a module", "section", ""),
    "section-maj":        ("Les mises à jour", "Updates", "section", ""),
    "section-serveur":    ("Le serveur du dépôt", "The server in this repository", "section", ""),
    "section-limites":    ("Les limites", "Limits", "section", ""),
    # parties d'une fiche ou d'un rapport
    **{f"numero-{i}": (str(i), str(i), "numero", "") for i in range(1, 10)},
    # la carte
    "manuel":             ("Manuel (PDF)", "Manual (PDF)", "plein", "document"),
    "schema":             ("Schéma électrique (PDF)", "Schematic (PDF)", "contour", "document"),
    "fiche":              ("Fiche de mise en service", "Commissioning sheet", "contour", "document"),
    "fiche-pdf":          ("Fiche à imprimer (PDF)", "Printable sheet (PDF)", "contour", "document"),
    "programme-test":     ("Programme de test", "Test program", "contour", "code"),
    "rapport":            ("Rapport de conception", "Design report", "contour", "document"),
    "rapport-controles":  ("Contrôles avant de payer", "Checks before paying", "contour", "document"),
    "logiciel-exige":     ("Ce que le logiciel doit respecter", "What the software must respect", "section", ""),
    "vue3d":              ("Carte en 3D, à télécharger", "Board in 3D, to download", "contour", "cube"),
    "carte":              ("Dossier de la carte", "Board folder", "contour", "dossier"),
    "fabrication":        ("Fichiers de fabrication", "Manufacturing files", "contour", "dossier"),
    "easyeda":            ("Projet EasyEDA Pro", "EasyEDA Pro project", "contour", "dossier"),
    "sources-manuel":     ("Sources du manuel", "Manual sources", "contour", "dossier"),
    "refaire-documents":  ("Refaire les documents", "Rebuilding the documents", "contour", "document"),
    "couches-image":      ("Vue éclatée, en image", "Exploded view, still", "contour", "image"),
    "couches-video":      ("Vidéo 4K", "4K video", "contour", "telecharger"),
    # le logiciel
    "protocole":          ("Protocole complet", "Full protocol", "contour", "document"),
    "ordres-carte":       ("Ordres de la carte v1.0", "v1.0 board commands", "contour", "document"),
    "ordre-main":         ("Envoyer un ordre à la main", "Sending a command by hand", "contour", "document"),
    "essais":             ("Ce qui est essayé", "What is tested", "contour", "document"),
    "essais-carte":       ("Premiers essais sur la carte", "First tests on the board", "contour", "document"),
    "essais-pc":          ("Essais sur PC", "Tests on a PC", "contour", "document"),
    "essais-esp32":       ("Essayer un ESP32", "Testing an ESP32", "contour", "document"),
    "verin":              ("Le vérin simulé", "The simulated actuator", "contour", "document"),
    "banc":               ("Serveur et banc d'essai", "Server and test bench", "contour", "document"),
    "poste":              ("Poste de conduite", "Driving console", "contour", "document"),
    "pupitre":            ("Premier pupitre", "First console", "contour", "document"),
    "construire":         ("Construire le sien", "Build your own", "contour", "document"),
    # les outils et les licences
    "outils":             ("Outils des images", "Picture tools", "contour", "document"),
    "outils-schemas":     ("Outils des schémas", "Diagram tools", "contour", "document"),
    "outils-3d":          ("Outils de la 3D", "3D tools", "contour", "document"),
    "licence-carte":      ("Licence de la carte", "Board licence", "contour", "document"),
    "licence-depot":      ("Licence du dépôt", "Repository licence", "contour", "document"),
    # hors de GitHub
    "fiche-vendeur":      ("Voir la fiche", "Data sheet", "contour", "externe"),
    "notice-pont":        ("Notice du DRV8876", "DRV8876 data sheet", "contour", "externe"),
}

# ------------------------------------------------------------------- mesures ---
AIR = 4                 # le vide autour du bouton, dans l'image : l'écart entre deux boutons et entre deux rangées
HAUTEUR = 36            # le bouton lui-même
PICTO = 16              # le carré d'un pictogramme
BLANC = 16              # du bord au texte
SERRE = 13              # du bord à un pictogramme
ENTRE = 8               # du pictogramme au texte
CHEVRON = 9             # le chevron d'un saut dans la page
TRAIT = 1.5             # le trait des pictogrammes
LARGEUR_MAX = 330       # au-delà, un téléphone le réduirait
AFFICHE = HAUTEUR + 2 * AIR

# genre : (haut et bas du fond, bord, texte, pictogramme)
GENRES = {
    "plein":   ("encre", "encre", "encre", "fond", "fond"),
    "actif":   ("encre", "encre", "encre", "fond", "fond"),
    "contour": ("touche1", "touche2", "bord", "encre", "second"),
    "section": ("touche1", "touche2", "bord", "encre", "second"),
    "numero":  ("touche1", "touche2", "bord", "encre", "second"),
}

# Chaque pictogramme tient dans 16 x 16, en traits, sauf « langue »
PICTOS = {
    "document":    "M9.5 1.75H4.25A1.5 1.5 0 0 0 2.75 3.25V12.75A1.5 1.5 0 0 0 4.25 14.25H11.75A1.5 1.5 0 0 0 13.25 12.75V5.5Z M9.5 1.75V5.5H13.25 M5.5 8.5H10.5 M5.5 11.25H9",
    "telecharger": "M8 1.75V10 M4.5 6.75L8 10.25L11.5 6.75 M2 11V12.5A1.75 1.75 0 0 0 3.75 14.25H12.25A1.75 1.75 0 0 0 14 12.5V11",
    "dossier":     "M1.75 12V4A1.25 1.25 0 0 1 3 2.75H5.9L7.6 4.75H13A1.25 1.25 0 0 1 14.25 6V12A1.25 1.25 0 0 1 13 13.25H3A1.25 1.25 0 0 1 1.75 12Z",
    "retour":      "M14 8H2.5 M7 3.5L2.5 8L7 12.5",
    "haut":        "M8 14V2.5 M3.5 7L8 2.5L12.5 7",
    "externe":     "M4 12L12.25 3.75 M5.5 3.5H12.5V10.5",
    "coche":       "M2.75 8.5L6.25 12L13.25 4.5",
    "code":        "M5 4L1.5 8L5 12 M11 4L14.5 8L11 12",
    "cube":        "M8 1.5L13.75 4.75V11.25L8 14.5L2.25 11.25V4.75Z M2.25 4.75L8 8L13.75 4.75 M8 8V14.5",
    "image":       "M3.25 2.25H12.75A1.25 1.25 0 0 1 14 3.5V12.5A1.25 1.25 0 0 1 12.75 13.75H3.25A1.25 1.25 0 0 1 2 12.5V3.5A1.25 1.25 0 0 1 3.25 2.25Z M2.25 11.5L5.75 8L11 13.5 M9 11.5L11 9.5L13.75 12.25 M10.4 5.6H10.6",
    "langue":      "M8 1.75A6.25 6.25 0 1 0 8 14.25A6.25 6.25 0 1 0 8 1.75Z M1.75 8H14.25 M8 1.75C4.6 5.2 4.6 10.8 8 14.25 M8 1.75C11.4 5.2 11.4 10.8 8 14.25",
}


# -------------------------------------------------------------------- dessin ---
def dessine(nom, langue):
    """La feuille d'un bouton, prête à sortir dans les deux thèmes."""
    fr, en, genre, picto = BOUTONS[nom]
    mot = en if langue == "en" else fr
    haut, bas, bord, encre, second = GENRES[genre]
    avance = style.tracer(mot, style.TAILLES["bouton"], True)[1]
    if genre == "numero":
        large, x = HAUTEUR, (HAUTEUR - avance) / 2
    else:
        x = SERRE + PICTO + ENTRE if picto else BLANC
        large = x + avance + (ENTRE - 1 + CHEVRON + SERRE if genre == "section" else BLANC)
    juste = math.ceil(large / 2) * 2                    # un nombre pair de pixels : bords nets, milieu juste
    x += AIR + (juste - large) / 2 * (genre != "numero")
    p = moteur.Page(f"{nom} ({langue})", juste + 2 * AIR, AFFICHE)
    if p.l > LARGEUR_MAX:
        raise moteur.SchemaRefuse(f"{nom} ({langue}) : {p.l} px de large, {LARGEUR_MAX} au plus")
    fond = p.degrade(haut, bas) if haut != bas else haut
    e = style.BORD
    p.objet(AIR + e / 2, AIR + e / 2, juste - e, HAUTEUR - e, fond, bord, (HAUTEUR - e) / 2, ombre=False, epaisseur=e, nom=nom)
    milieu = AFFICHE / 2
    trait = f'fill="none" stroke="{moteur.css(second)}" stroke-width="{TRAIT}" stroke-linecap="round" stroke-linejoin="round"'
    if picto:
        p.brut(f'<path transform="translate({style.n(x - ENTRE - PICTO)} {style.n(milieu - PICTO / 2)})" d="{PICTOS[picto]}" {trait}/>')
    p.texte(x, milieu, mot, "bouton", encre, gras=True, autour=True)
    if genre == "section":
        c, y = x + avance + ENTRE - 1, milieu - CHEVRON / 4
        p.brut(f'<path d="M{style.n(c)} {style.n(y)}l{CHEVRON / 2} {CHEVRON / 2}l{CHEVRON / 2} -{CHEVRON / 2}" {trait}/>')
    fautes = p.controler()
    for theme, i in style.THEMES.items():
        for a in {haut, bas}:
            c = style.contraste(style.rvb(style.COULEURS[encre][i]), style.rvb(style.COULEURS[a][i]))
            if c < style.CONTRASTE:
                fautes.append(f"contraste de {c:.1f} en thème {theme}")
    if fautes:
        raise moteur.SchemaRefuse(f"{nom} ({langue}) : " + " ; ".join(fautes))
    return p


def dossier(langue, racine=moteur.DOCS):
    return Path(racine) / ("en/img/boutons" if langue == "en" else "img/boutons")


def rendre(racine=moteur.DOCS):
    """Écrit tous les boutons ; rend leur nombre."""
    for langue in ("fr", "en"):
        ou, faits = dossier(langue, racine), set()
        ou.mkdir(parents=True, exist_ok=True)
        for nom in BOUTONS:
            p = dessine(nom, langue)
            for theme, suffixe in (("clair", ""), ("sombre", "-dark")):
                f = ou / f"{nom}{suffixe}.svg"
                f.write_text(p.fichier(theme), encoding="utf-8", newline="\n")
                faits.add(f)
        for f in set(ou.glob("*.svg")) - faits:
            f.unlink()
            print("  retiré", f.name)
        print(f"  {ou.relative_to(Path(racine).parent).as_posix()} : {len(faits)} fichiers")
    return len(BOUTONS)


# --------------------------------------------------------------------- pages ---
# Les pages qui n'ont que des boutons. Le journal et les sources des PDF gardent leurs liens.
HORS = ("CHANGELOG.md", "hardware/manuel/source/", "hardware/schema/")
BOUTON = re.compile(r'<a href="([^"]*)"><picture><source [^>]*?srcset="([^"]*?img/boutons/)([\w-]+?)-dark\.svg"><img [^>]*></picture></a>')
MARQUE = re.compile(r"(?<!`)\{\{(?:(fr|en):)?([\w-]+) ([^\s}]+)\}\}")


def pages():
    """Les pages Markdown du dépôt, sans les modules installés."""
    return sorted(f for f in DEPOT.rglob("*.md") if not {"node_modules", ".pio", ".git"} & set(f.parts)
                  and not f.relative_to(DEPOT).as_posix().startswith(HORS))


def langue_de(page):
    p = page.relative_to(DEPOT).as_posix()
    return "en" if "/en/" in f"/{p}" or p.endswith(".en.md") else "fr"


def balise(nom, cible, page, langue):
    """Le HTML d'un bouton, d'un seul tenant : un espace dans le lien donnerait un trait bleu."""
    if nom not in BOUTONS:
        raise SystemExit(f"{page.name} : bouton inconnu, {nom}")
    ou = os.path.relpath(dossier(langue), page.parent).replace(os.sep, "/")
    mot = html.escape(BOUTONS[nom][langue == "en"], quote=False)
    return (f'<a href="{cible}"><picture><source media="(prefers-color-scheme: dark)" srcset="{ou}/{nom}-dark.svg">'
            f'<img src="{ou}/{nom}.svg" alt="{mot}" height="{AFFICHE}"></picture></a>')


def poser(page):
    """Remplace les {{nom cible}} et remet à jour les boutons déjà là ; rend leur nombre."""
    avant = page.read_text(encoding="utf-8")
    texte = MARQUE.sub(lambda m: balise(m[2], m[3], page, m[1] or langue_de(page)), avant)
    texte = BOUTON.sub(lambda m: balise(m[3], m[1], page, "en" if "en/img/boutons/" in (page.parent / m[2]).resolve().as_posix() + "/" else "fr"), texte)
    if texte != avant:
        page.write_text(texte, encoding="utf-8", newline="\n")
    return len(BOUTON.findall(texte))


def controler():
    """Montre les liens en texte et les boutons mal posés ; rend le nombre de défauts."""
    fautes, vus = 0, set()
    for page in pages():
        texte = page.read_text(encoding="utf-8")
        ici = page.relative_to(DEPOT).as_posix()
        for cible, ou, nom in BOUTON.findall(texte):
            vus.add(nom)
            if nom not in BOUTONS or not (page.parent / ou / f"{nom}.svg").exists():
                fautes += 1
                print(f"  {ici} : bouton absent, {nom}")
        sans_code = re.sub(r"^( *)(```|~~~).*?^\1\2", lambda m: "\n" * m[0].count("\n"), texte, flags=re.S | re.M)
        for i, l in enumerate(sans_code.splitlines(), 1):
            l = re.sub(r"`[^`]*`", "", l)
            nu = re.sub(r"<[^>]+>", "", re.sub(r"<a [^>]*>(?:<picture>.*?</picture>|<img [^>]*>)</a>", "", l))
            for m in re.findall(r"(?<!!)\[[^\]!]+\]\([^)]+\)|https?://\S+|www\.\S+", nu) + re.findall(r"<a [^>]*>[^<\s][^<]*</a>|<https?:[^>]+>", l):
                fautes += 1
                print(f"  {ici}:{i} : lien en texte, {m}")
    for nom in BOUTONS.keys() - vus:
        print(f"  jamais posé : {nom}")
    print(f"  {len(pages())} pages, {fautes} défaut(s)")
    return fautes


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    a = argparse.ArgumentParser(description="Refait les boutons des pages.")
    a.add_argument("--poser", nargs="*", metavar="page", help="poser les boutons d'une page ; de toutes, sans nom")
    a.add_argument("--controle", action="store_true", help="chercher les liens en texte")
    a.add_argument("--sortie", help="dossier qui remplace docs/")
    o = a.parse_args()
    if o.poser is not None:
        for page in [Path(p).resolve() for p in o.poser] or pages():
            print(f"  {page.relative_to(DEPOT).as_posix()} : {poser(page)} boutons")
        return 0
    if o.controle:
        return 1 if controler() else 0
    try:
        print(f"  {rendre(Path(o.sortie).resolve() if o.sortie else moteur.DOCS)} boutons")
    except moteur.SchemaRefuse as e:
        print("REFUSÉ", e)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
