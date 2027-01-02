"""Les images à cliquer de la page d'accueil, partie « Les documents » : une par document, dans docs/img/vignettes.

    python docs/tools/vignettes.py

Un PDF donne sa vraie page ; le reste est recadré dans les images du dépôt. À relancer quand une source change.
Dépendances : Pillow et PyMuPDF.
"""
from pathlib import Path

import pymupdf
from PIL import Image, ImageDraw, ImageFilter

RACINE = Path(__file__).resolve().parents[2]
TAILLE = (900, 600)
FOND = (228, 230, 233)

# nom : (genre, source, réglage), et la source anglaise si elle diffère
#   page  : une page de PDF posée sur le fond ; réglage = numéro de page, largeur en part de l'image
#   photo : recadrée pour remplir ; réglage = rectangle gardé, en parts de la source (gauche, haut, largeur)
#   dessin : entière, sur blanc ; réglage = marge en pixels
VIGNETTES = {
    "manuel": ("page", "hardware/manuel/Manuel_SwitchTrack_v1.0.pdf", (0, .50), "hardware/manuel/Manual_SwitchTrack_v1.0_EN.pdf"),
    "schema": ("page", "hardware/schema/Schema_SwitchTrack_v1.0.pdf", (1, .86), "hardware/schema/Schematic_SwitchTrack_v1.0_EN.pdf"),
    "carte-3d": ("photo", "docs/img/3d/carte-detail.jpg", (0, 0, 1), None),
    "gerber": ("page", "hardware/fabrication/PCB_SwitchTrack_v1.0.pdf", (7, .92), None),
    "nomenclature": ("page", "hardware/fabrication/PCB_SwitchTrack_v1.0.pdf", (2, .92), None),
    "placement": ("page", "hardware/fabrication/PCB_SwitchTrack_v1.0.pdf", (0, .92), None),
    "easyeda": ("photo", "docs/img/3d/carte-dessus.jpg", (0, 0, 1), None),
    "rapport": ("dessin", "docs/img/schemas/couches.png", 24, "docs/en/img/schemas/couches.png"),
    "mise-en-service": ("dessin", "docs/img/schemas/points-de-test.png", 20, "docs/en/img/schemas/points-de-test.png"),
    "firmware": ("dessin", "docs/img/schemas/brochage.png", 20, "docs/en/img/schemas/brochage.png"),
    "application": ("photo", "docs/img/interface/circuit.png", (0, 0, .65), None),
    "protocole": ("dessin", "docs/img/schemas/mise-en-route.png", 24, "docs/en/img/schemas/mise-en-route.png"),
    "verin": ("photo", "docs/img/3d/verin.jpg", (0, 0, 1), None),
    "essais": ("photo", "docs/img/interface/banc.png", (0, 0, .75), None),
    "impression": ("photo", "docs/img/3d/impression.jpg", (0, 0, 1), None),
    "plateaux": ("photo", "docs/img/3d/impression-plateaux.jpg", (.08, 0, .84), None),
    "pieces": ("photo", "docs/img/3d/capteur-3.jpg", (0, 0, 1), None),
    **{f"plateau-{i}": ("photo", f"docs/img/3d/plateau-{i}.jpg", (0, 0, 1), None) for i in range(1, 9)},
    "images": ("photo", "docs/img/3d/module-large.jpg", (0, 0, 1), None),
}


def page(source, reglage):
    numero, part = reglage
    p = pymupdf.open(source)[numero]
    large = round(TAILLE[0] * part)
    z = 2 * large / p.rect.width
    m = p.get_pixmap(matrix=pymupdf.Matrix(z, z))
    feuille = Image.frombytes("RGB", (m.width, m.height), m.samples).resize((large, round(m.height * large / m.width)), Image.LANCZOS)
    im = Image.new("RGB", TAILLE, FOND)
    x, y = (TAILLE[0] - large) // 2, max(36, (TAILLE[1] - feuille.height) // 2)
    ombre = Image.new("L", TAILLE, 0)
    ImageDraw.Draw(ombre).rectangle((x, y + 8, x + large, y + 8 + feuille.height), fill=90)
    im.paste((60, 64, 70), mask=ombre.filter(ImageFilter.GaussianBlur(14)))
    im.paste(feuille, (x, y))
    return im


def photo(source, reglage):
    im = Image.open(source).convert("RGB")
    gauche, haut, part = reglage
    l = im.width * part
    h = l * TAILLE[1] / TAILLE[0]
    if h > im.height:
        h = im.height
        l = h * TAILLE[0] / TAILLE[1]
    x, y = min(im.width * gauche, im.width - l), min(im.height * haut, im.height - h)
    return im.crop((round(x), round(y), round(x + l), round(y + h))).resize(TAILLE, Image.LANCZOS)


def dessin(source, marge):
    d = Image.open(source).convert("RGBA")
    d.thumbnail((TAILLE[0] - 2 * marge, TAILLE[1] - 2 * marge), Image.LANCZOS)
    im = Image.new("RGB", TAILLE, "white")
    im.paste(d, ((TAILLE[0] - d.width) // 2, (TAILLE[1] - d.height) // 2), d)
    return im


def main():
    genres = {"page": page, "photo": photo, "dessin": dessin}
    for nom, (genre, fr, reglage, en) in VIGNETTES.items():
        for dossier, source in (("docs/img/vignettes", fr), ("docs/en/img/vignettes", en)):
            if source:
                f = RACINE / dossier / f"{nom}.webp"
                f.parent.mkdir(parents=True, exist_ok=True)
                genres[genre](RACINE / source, reglage).save(f, "WEBP", quality=86, method=6)
                print(f"  {dossier}/{nom}.webp  {f.stat().st_size / 1000:.0f} ko")


if __name__ == "__main__":
    main()
