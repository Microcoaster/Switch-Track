"""La carte ouverte en étages, dans leur ordre réel : composants, vernis, quatre couches de cuivre, accus.

Le fond est rendu en 3D par ../scene3d/couches.py (« couches.py fixe »), qui prend le cuivre et le vernis
dans les Gerber, les trous dans les fichiers de perçage, les composants et la sérigraphie dans le modèle 3D.
L'écart entre les étages est agrandi. Si la palette donne une teinte à chaque couche, une pastille la rappelle.

Le rôle de chaque couche est relevé sur les Gerber de hardware/fabrication :

  1  TopLayer      pistes de puissance de 1 mm (BUS, accus), signaux, masse autour ; 185 composants
  2  InnerLayer1   un plan de masse d'un seul morceau, 5 340 mm² une fois percé ; aucune piste
  3  InnerLayer2   des signaux de 0,2 mm, et 80 mm de pistes 3,3 V de 0,4 mm ; aucun plan
  4  BottomLayer   puissance des accus et de l'USB en 1 mm, signaux, masse autour ; 4 composants
"""
import json

from PIL import Image

from moteur import Schema, t
from sources.fabrication import ICI

L = 560                                     # largeur de la pile, en pixels
X0 = 120
NOMS = {"composants": ("Composants", "Components"), "vernis": ("Vernis et sérigraphie", "Solder mask and silkscreen"),
        "cuivre1": ("Couche 1 · dessus", "Layer 1 · top"), "cuivre2": ("Couche 2 · masse", "Layer 2 · ground"),
        "cuivre3": ("Couche 3 · signaux et 3,3 V", "Layer 3 · signals and 3.3 V"), "cuivre4": ("Couche 4 · dessous", "Layer 4 · bottom"),
        "vernis_dessous": ("Vernis", "Solder mask"), "accus": ("Accus 18650", "18650 cells")}


def dessin(s):
    pile = json.loads((ICI / "couches.json").read_text(encoding="utf-8"))
    s.image(Image.open(ICI / "couches.png"), X0, 1, L, L * pile["taille"][1] / pile["taille"][0])
    bout = X0 + L + 34                      # les tirets finissent tous au même endroit
    for etage, nom in NOMS.items():
        x, y = X0 + pile["etages"][etage][0] * L, 1 + pile["etages"][etage][1] * L
        s.filet(x + 4, y, bout, y, couleur="encre", epaisseur=1.5)
        teinte = pile["pastilles"][int(etage[-1]) - 1] if pile["pastilles"] and etage.startswith("cuivre") else None
        if teinte:
            s.brut(f'<circle cx="{bout + 13}" cy="{y}" r="7" fill="{teinte}"/>')
        s.texte(bout + (28 if teinte else 10), y, t(*nom), 14, autour=True)


with Image.open(ICI / "couches.png") as _im:
    SCHEMA = Schema("couches", hauteur=round(L * _im.height / _im.width) + 3, dessin=dessin)
