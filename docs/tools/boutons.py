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

# nom : (français, anglais, genre)
# genre : plein = la langue de la page, et le document à ouvrir en premier ; contour = tous les autres ;
#         numero = le même, réduit à un chiffre
# Ni flèche ni pictogramme : le bouton se reconnaît à sa forme, et son libellé dit ce que fait le clic.
BOUTONS = {
    # langue et navigation
    "francais":           ("Français", "Français", "contour"),
    "francais-actif":     ("Français", "Français", "plein"),
    "english":            ("English", "English", "contour"),
    "english-actif":      ("English", "English", "plein"),
    "projet":             ("Page du projet", "Project page", "contour"),
    "haut":               ("Haut de page", "Back to top", "contour"),
    # sommaire de la page du projet
    "section-utilite":    ("À quoi il sert", "What it is for", "contour"),
    "section-bascule":    ("Comment il bascule", "How it switches", "contour"),
    "section-mecanisme":  ("Le mécanisme et le montage", "The mechanism and its assembly", "contour"),
    "section-carte":      ("La carte de commande", "The control board", "contour"),
    "section-energie":    ("L'énergie", "Power", "contour"),
    "section-charge":     ("La charge", "Charging", "contour"),
    "section-prises":     ("Prises, LED et boutons", "Connectors, LEDs and buttons", "contour"),
    "section-brochage":   ("Le brochage", "The pinout", "contour"),
    "section-firmware":   ("Le firmware", "The firmware", "contour"),
    "section-web":        ("L'application web", "The web app", "contour"),
    "section-protocole":  ("Le protocole", "The protocol", "contour"),
    "section-securite":   ("La sécurité", "Security", "contour"),
    "section-construire": ("Construire le sien", "Build your own", "contour"),
    "section-depot":      ("Contenu du dépôt", "Repository contents", "contour"),
    "section-images":     ("Refaire les images", "Making the pictures", "contour"),
    "section-etat":       ("État du projet", "Project status", "contour"),
    "section-licences":   ("Licences", "Licences", "contour"),
    # sommaire du protocole
    "section-principe":   ("Le principe", "The principle", "contour"),
    "section-sujets":     ("Les sujets", "The topics", "contour"),
    "section-ordres":     ("Les ordres", "The commands", "contour"),
    "section-refus":      ("Les refus et les échecs", "Refusals and failures", "contour"),
    "section-faits":      ("Les faits", "The events", "contour"),
    "section-arret":      ("L'arrêt d'urgence", "The emergency stop", "contour"),
    "section-passages":   ("Les passages de train", "Train passes", "contour"),
    "section-demarrage":  ("La mise en route", "First setup", "contour"),
    "section-wifi":       ("Changer de Wi-Fi, oublier un module", "Changing Wi-Fi, forgetting a module", "contour"),
    "section-maj":        ("Les mises à jour", "Updates", "contour"),
    "section-serveur":    ("Le serveur du dépôt", "The server in this repository", "contour"),
    "section-limites":    ("Les limites", "Limits", "contour"),
    # parties d'une fiche ou d'un rapport
    **{f"numero-{i}": (str(i), str(i), "numero") for i in range(1, 10)},
    # la carte
    "manuel":             ("Manuel (PDF)", "Manual (PDF)", "plein"),
    "schema":             ("Schéma électrique (PDF)", "Schematic (PDF)", "contour"),
    "fiche":              ("Fiche de mise en service", "Commissioning sheet", "contour"),
    "fiche-pdf":          ("Fiche à imprimer (PDF)", "Printable sheet (PDF)", "contour"),
    "programme-test":     ("Programme de test", "Test program", "contour"),
    "rapport":            ("Rapport de conception", "Design report", "contour"),
    "rapport-controles":  ("Contrôles avant de payer", "Checks before paying", "contour"),
    "logiciel-exige":     ("Ce que le logiciel doit respecter", "What the software must respect", "contour"),
    "vue3d":              ("Carte en 3D, à télécharger", "Board in 3D, to download", "contour"),
    "carte":              ("Dossier de la carte", "Board folder", "contour"),
    "fabrication":        ("Fichiers de fabrication", "Manufacturing files", "contour"),
    "easyeda":            ("Projet EasyEDA Pro", "EasyEDA Pro project", "contour"),
    "sources-manuel":     ("Sources du manuel", "Manual sources", "contour"),
    "refaire-documents":  ("Refaire les documents", "Rebuilding the documents", "contour"),
    "couches-image":      ("Vue éclatée, en image", "Exploded view, still", "contour"),
    "couches-video":      ("Vidéo 4K, à télécharger", "4K video, to download", "contour"),
    # le logiciel
    "protocole":          ("Protocole complet", "Full protocol", "contour"),
    "ordres-carte":       ("Ordres de la carte v1.0", "v1.0 board commands", "contour"),
    "ordre-main":         ("Envoyer un ordre à la main", "Sending a command by hand", "contour"),
    "essais":             ("Ce qui est essayé", "What is tested", "contour"),
    "essais-carte":       ("Premiers essais sur la carte", "First tests on the board", "contour"),
    "essais-pc":          ("Essais sur PC", "Tests on a PC", "contour"),
    "essais-esp32":       ("Essayer un ESP32", "Testing an ESP32", "contour"),
    "verin":              ("Le vérin simulé", "The simulated actuator", "contour"),
    "banc":               ("Serveur et banc d'essai", "Server and test bench", "contour"),
    "poste":              ("Poste de conduite", "Driving console", "contour"),
    "pupitre":            ("Premier pupitre", "First console", "contour"),
    "construire":         ("Construire le sien", "Build your own", "contour"),
    # les outils et les licences
    "outils":             ("Outils des images", "Picture tools", "contour"),
    "outils-schemas":     ("Outils des schémas", "Diagram tools", "contour"),
    "outils-3d":          ("Outils de la 3D", "3D tools", "contour"),
    "licence-carte":      ("Licence de la carte", "Board licence", "contour"),
    "licence-depot":      ("Licence du dépôt", "Repository licence", "contour"),
    # hors de GitHub
    **{f"vendeur-{n.split()[0].lower()}": (n, n, "contour") for n in ("CaryMart", "Maiqi", "Actuonix", "Hitec", "Precision Microdrives", "Pololu")},
    "notice-pont":        ("Notice du DRV8876", "DRV8876 data sheet", "contour"),
}

# ------------------------------------------------------------------- mesures ---
AIR = 2                 # le vide au-dessus et au-dessous, dans l'image : l'écart entre deux rangées
HAUTEUR = 36            # le bouton lui-même
BLANC = 18              # du bord au libellé
LARGEUR_MAX = 330       # au-delà, un téléphone le réduirait
AFFICHE = HAUTEUR + 2 * AIR

# genre : (haut et bas du fond, bord, libellé)
GENRES = {
    "plein":   ("encre", "encre", "encre", "fond"),
    "contour": ("touche1", "touche2", "bord", "encre"),
    "numero":  ("touche1", "touche2", "bord", "encre"),
}


# -------------------------------------------------------------------- dessin ---
def dessine(nom, langue):
    """La feuille d'un bouton, prête à sortir dans les deux thèmes."""
    fr, en, genre = BOUTONS[nom]
    mot = en if langue == "en" else fr
    haut, bas, bord, encre = GENRES[genre]
    _, _, (x0, _, x1, _) = style.tracer(mot, style.TAILLES["bouton"], True)
    large = HAUTEUR if genre == "numero" else math.ceil((x1 - x0) / 2 + BLANC) * 2      # pair : bords nets, milieu juste
    p = moteur.Page(f"{nom} ({langue})", large, AFFICHE)
    if large > LARGEUR_MAX:
        raise moteur.SchemaRefuse(f"{nom} ({langue}) : {large} px de large, {LARGEUR_MAX} au plus")
    fond = p.degrade(haut, bas) if haut != bas else haut
    e = style.BORD
    p.objet(e / 2, AIR + e / 2, large - e, HAUTEUR - e, fond, bord, (HAUTEUR - e) / 2, ombre=False, epaisseur=e, nom=nom)
    p.texte(large / 2 - (x0 + x1) / 2, AFFICHE / 2, mot, "bouton", encre, gras=True, autour=True)      # l'encre au milieu, pas l'avance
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
VOISINS = re.compile(r"(</picture></a>)(?:&nbsp;)? (?=<a href=\"[^\"]*\"><picture><source [^>]*?img/boutons/)")     # l'écart entre deux boutons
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
    texte = VOISINS.sub(r"\1&nbsp; ", texte)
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
            for _, _, nom in BOUTON.findall(l if l.lstrip().startswith("|") else ""):
                if not nom.startswith("numero"):            # GitHub y réduit les images, jusqu'à l'illisible sur un téléphone
                    fautes += 1
                    print(f"  {ici}:{i} : bouton dans un tableau, {nom}")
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
