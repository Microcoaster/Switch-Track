"""Les quatre couches de cuivre de la carte, chacune vue de dessus.

Le cuivre vient des Gerber de hardware/fabrication_v1 : sources/refaire.py le range dans
sources/cuivre-1.png à cuivre-4.png, trous percés. Le rôle de chaque couche est relevé sur ces
mêmes fichiers, en suivant chaque piste jusqu'aux broches de la netlist :

  1  TopLayer      pistes de puissance de 1 mm (BUS, accus), signaux, masse autour ; 185 composants
  2  InnerLayer1   un plan de masse d'un seul morceau, 5 391 mm² ; aucune piste
  3  InnerLayer2   des signaux de 0,2 mm, et 80 mm de pistes 3,3 V de 0,4 mm ; aucun plan
  4  BottomLayer   puissance des accus et de l'USB en 1 mm, signaux, masse autour ; 4 composants
"""
from PIL import Image, ImageDraw

from moteur import Schema, t
from sources.fabrication import ICI, MARGE, perce, percages

E = 4.88                                    # pixels par mm
L, H = round(100 * E), round(60 * E)
CUIVRE = {"clair": (178, 96, 52), "sombre": (222, 148, 98)}
CIRCUIT = {"clair": (89, 99, 110, 30), "sombre": (145, 152, 161, 34)}   # le jeton « second », très léger


def couche(n, theme):
    """Le cuivre teinté, sur un circuit presque transparent ; les trous restent vides."""
    gris = Image.open(ICI / f"cuivre-{n}.png")
    k, l, h = gris.width / (100 + 2 * MARGE), *gris.size
    fond = Image.new("L", gris.size, 0)
    d = ImageDraw.Draw(fond)
    m = MARGE * k
    d.rounded_rectangle((m, m, l - m, h - m), 2 * k, fill=255)
    perce(d, percages(0.5), k)
    im = Image.new("RGBA", gris.size, CIRCUIT[theme])
    im.putalpha(fond.point(lambda v: v * CIRCUIT[theme][3] // 255))
    cuivre = Image.new("RGBA", gris.size, CUIVRE[theme])
    cuivre.putalpha(gris)
    im.alpha_composite(cuivre)
    return im.crop((round(m), round(m), l - round(m), h - round(m)))


def dessin(s):
    roles = (
        (t("Couche 1, dessus", "Layer 1, top"), t("Les composants, la puissance et des signaux", "Components, power and signals")),
        (t("Couche 2, interne", "Layer 2, inner"), t("Le plan de masse, d’un seul tenant", "The ground plane, in one piece")),
        (t("Couche 3, interne", "Layer 3, inner"), t("Des signaux et une partie du 3,3 V", "Signals and part of the 3.3 V")),
        (t("Couche 4, dessous", "Layer 4, bottom"), t("La puissance des accus et de l’USB, des signaux", "Power from the cells and USB, signals")),
    )
    for i, (nom, role) in enumerate(roles):
        x, y = 3 + (i % 2) * (1006 - L), (i // 2) * (H + 78)
        s.texte(x, y + 13, nom, 14, gras=True)
        s.texte(x, y + 32, role, couleur="second")
        y += 46
        r = 2 * E
        s.brut(f'<rect x="{x}" y="{y}" width="{L}" height="{H}" rx="{r}" fill="none"'
               f' stroke="var(--second)" stroke-opacity="0.55"/>')
        s.image(couche(i + 1, "clair"), x, y, L, H, sombre=couche(i + 1, "sombre"))


SCHEMA = Schema("couches", hauteur=2 * (H + 46) + 32 + 4, dessin=dessin)
