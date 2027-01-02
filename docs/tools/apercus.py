"""Aperçus légers des images de la page d'accueil.

Les images d'origine (4K et plus) restent dans docs/img/3d, interface et
schemas. La page affiche une copie plus légère, rangée dans docs/img/web,
et un clic dessus ouvre l'image d'origine.

    python docs/tools/apercus.py            fabrique les aperçus et met les pages à jour
    python docs/tools/apercus.py --controle  vérifie seulement, sans rien écrire
"""
import re
import sys
from pathlib import Path

from PIL import Image

RACINE = Path(__file__).resolve().parents[2]
PAGES = ["README.md", "README.en.md"]
# les images des pages docs/application.md et docs/en/application.md, avec leur largeur
AILLEURS = {**{f"docs/img/interface/{n}.png": 700 for n in ("ajouter-code", "ajouter-wifi", "ajouter-pret")},
            **{f"docs/img/interface/{n}.png": 2000 for n in ("boitier-hors-ligne", "boitier-mise-a-jour", "pupitre", "banc")},
            # celles de impression-3d/README.md
            "docs/img/3d/impression.jpg": 2000, **{f"docs/img/3d/capteur-{i}.jpg": 1000 for i in range(1, 5)},
            "docs/img/3d/boitier.jpg": 2000, "docs/img/3d/signature.jpg": 2000, **{f"docs/img/3d/montage-{i}.jpg": 1000 for i in range(1, 8)},
            **{f"docs/img/3d/vis-{n}.jpg": 700 for n in ("m2x4", "m2x5", "m2x6", "m3x8", "goupille")}}
LARGEUR_PLEINE = 2000          # largeur d'un aperçu affiché sur toute la colonne
LARGEUR_MINI = 700
QUALITE = 88
SOURCES = ("docs/img/3d/", "docs/img/interface/", "docs/img/schemas/", "docs/en/img/schemas/")

IMG = re.compile(r'(<a href="[^"]+">)?<img src="([^"]+\.(?:jpg|png|webp))"([^>]*)>(</a>)?')
SRCSET = re.compile(r'srcset="(docs/(?:en/)?img/(?:web/)?schemas/[^"]+\.(?:png|webp))"')


def origine(chemin):
    """Chemin de l'image d'origine, que la page pointe déjà sur l'aperçu ou non."""
    if "/img/web/" in chemin:
        base = chemin.replace("/img/web/", "/img/", 1)
        for ext in (".jpg", ".png"):
            if (RACINE / base).with_suffix(ext).exists():
                return str(Path(base).with_suffix(ext)).replace("\\", "/")
        return None
    return chemin if chemin.startswith(SOURCES) else None


def apercu(orig):
    return str(Path(orig.replace("/img/", "/img/web/", 1)).with_suffix(".webp")).replace("\\", "/")


def largeur_cible(attributs):
    m = re.search(r'width="([\d.]+)(%?)"', attributs)
    if not m:
        return LARGEUR_PLEINE
    v = float(m.group(1))
    px = LARGEUR_PLEINE * v / 100 if m.group(2) else v * 2
    return int(max(LARGEUR_MINI, min(LARGEUR_PLEINE, round(px))))


def fabriquer(orig, largeur, besoins):
    besoins[orig] = max(largeur, besoins.get(orig, 0))


def traiter(texte, besoins):
    def img(m):
        lien, src, attributs, fin = m.group(1), m.group(2), m.group(3), m.group(4)
        orig = origine(src)
        if orig is None:
            return m.group(0)
        fabriquer(orig, largeur_cible(attributs), besoins)
        balise = f'<img src="{apercu(orig)}"{attributs}>'
        if lien and fin:
            return f"{lien}{balise}{fin}"
        if lien or fin:                      # image déjà dans un lien écrit sur plusieurs lignes
            return f"{lien or ''}{balise}{fin or ''}"
        return balise

    def srcset(m):
        orig = origine(m.group(1))
        if orig is None:
            return m.group(0)
        fabriquer(orig, LARGEUR_PLEINE, besoins)
        return f'srcset="{apercu(orig)}"'

    return SRCSET.sub(srcset, IMG.sub(img, texte))


def envelopper(texte):
    """Met un lien vers l'origine autour des images qui n'en ont pas."""
    lignes = texte.split("\n")
    dans_lien = False
    for i, ligne in enumerate(lignes):
        ouvre, ferme = ligne.count("<a "), ligne.count("</a>")
        if not dans_lien and ouvre == 0:
            def lier(m):
                orig = origine(m.group(1))
                return f'<a href="{orig}?raw=true">{m.group(0)}</a>' if orig else m.group(0)
            lignes[i] = re.sub(r'<img src="(docs/(?:en/)?img/web/[^"]+)"[^>]*>', lier, ligne)
        dans_lien = (dans_lien or ouvre > ferme) and not (ferme > ouvre)
    return "\n".join(lignes)


def main():
    controle = "--controle" in sys.argv
    besoins, nouveaux = dict(AILLEURS), {}
    for page in PAGES:
        texte = (RACINE / page).read_text(encoding="utf-8")
        nouveaux[page] = envelopper(traiter(texte, besoins))
        if controle and nouveaux[page] != texte:
            print(f"{page} : des images ne passent pas par un aperçu")
            return 1
    defauts = 0
    for orig, largeur in sorted(besoins.items()):
        cible = RACINE / apercu(orig)
        if controle:
            if not cible.exists():
                print(f"aperçu manquant : {apercu(orig)}")
                defauts += 1
            continue
        im = Image.open(RACINE / orig)
        if im.width > largeur:
            im = im.resize((largeur, round(im.height * largeur / im.width)), Image.LANCZOS)
        cible.parent.mkdir(parents=True, exist_ok=True)
        im.save(cible, "WEBP", quality=QUALITE, method=6)
        print(f"{cible.stat().st_size / 1000:7.0f} ko  {apercu(orig)}  ({im.width} px)")
    if not controle:
        for page, texte in nouveaux.items():
            (RACINE / page).write_text(texte, encoding="utf-8", newline="\n")
    total = sum((RACINE / apercu(o)).stat().st_size for o in besoins if (RACINE / apercu(o)).exists())
    print(f"{len(besoins)} aperçus, {total / 1e6:.1f} Mo, {defauts} défaut(s)")
    return 1 if defauts else 0


if __name__ == "__main__":
    sys.exit(main())
