"""Les quatre couches de cuivre de la carte, l'une sur l'autre, dans leur ordre réel.

Le fond est rendu en 3D par ../scene3d/couches.py (« couches.py fixe »), qui prend le cuivre dans
sources/cuivre-1.png à cuivre-4.png, tirés des Gerber, et les trous dans les fichiers de perçage.
Partout, le cuivre est plein et le circuit est vert ; l'écart entre les plaques est agrandi.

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

L = 680                                     # largeur de la pile, en pixels
X0 = 60


def dessin(s):
    pile = json.loads((ICI / "couches.json").read_text(encoding="utf-8"))
    s.image(Image.open(ICI / "couches.png"), X0, 1, L, L * pile["taille"][1] / pile["taille"][0])
    noms = (t("Couche 1 · dessus", "Layer 1 · top"), t("Couche 2 · masse", "Layer 2 · ground"),
            t("Couche 3 · signaux et 3,3 V", "Layer 3 · signals and 3.3 V"), t("Couche 4 · dessous", "Layer 4 · bottom"))
    for nom, plaque in zip(noms, pile["plaques"]):
        x, y = X0 + plaque["droite"][0] * L, 1 + plaque["droite"][1] * L
        s.filet(x + 2, y, x + 34, y, couleur="encre", epaisseur=1.5)
        s.texte(x + 44, y, nom, 14, autour=True)


with Image.open(ICI / "couches.png") as _im:
    SCHEMA = Schema("couches", hauteur=round(L * _im.height / _im.width) + 3, dessin=dessin)
