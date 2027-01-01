"""La carte ouverte en étages, dans leur ordre réel : composants, vernis, quatre couches de cuivre, supports, accus.

Le fond est rendu en 3D par ../scene3d/couches.py (« couches.py fixe »), qui prend le cuivre et le vernis
dans les Gerber, les trous dans les fichiers de perçage, les composants et la sérigraphie dans le modèle 3D.
L'écart entre les étages est agrandi : le circuit fait 1,6 mm d'épaisseur.

Les noms sont ceux de l'animation, dans sources/etages.py, avec l'origine de chacun.
"""
import json

from PIL import Image

from moteur import Schema, SchemaRefuse, t
from sources.etages import ETAGES
from sources.fabrication import ICI, placement

PILE = 610                                  # largeur de la pile
X0, Y0 = 56, 4
BOUT = X0 + PILE + 40                       # les rappels finissent tous là


def controle():
    """« sur le dessus » : presque tous les composants. Au dos, les supports d'accus et 25 petites pièces."""
    dessous = sorted(r for r, p in placement().items() if p[2].startswith("B"))
    if len(dessous) != 27 or not {"BT1", "BT2", "RT101"} <= set(dessous):
        raise SchemaRefuse(f"couches : les composants du dessous ont changé : {dessous}")


def dessin(s):
    controle()
    pile = json.loads((ICI / "couches.json").read_text(encoding="utf-8"))
    s.image(Image.open(ICI / "couches.png"), X0, Y0, PILE, PILE * pile["taille"][1] / pile["taille"][0])
    for etage, noms in ETAGES.items():
        x, y = X0 + pile["etages"][etage][0] * PILE, Y0 + pile["etages"][etage][1] * PILE
        nom, precision = t(*noms)
        s.rappel([(x, y), (BOUT, y)], bout=False)
        s.brut(f'<circle cx="{x:.2f}" cy="{y:.2f}" r="3" fill="#ffffff" stroke="#0d1117" stroke-width="1.25"/>')
        s.texte(BOUT + 10, y - 3, nom, "titre", gras=True)
        s.texte(BOUT + 10, y + 14, precision, couleur="second")


with Image.open(ICI / "couches.png") as _im:
    SCHEMA = Schema("couches", hauteur=round(PILE * _im.height / _im.width) + 2 * Y0, dessin=dessin)
