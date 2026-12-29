"""Les cotes de la carte, en millimètres : vue de dessus, puis vue de son bout droit.

D'où vient chaque chose (fichiers de hardware/fabrication_v1, relus à chaque rendu) :
  contour 100 x 60, coins de 2 mm           Gerber_BoardOutlineLayer.GKO
  quatre trous de 3,2 mm, entraxes 92 x 53  Drill_NPTH_Through.DRL
  antenne, 6 mm hors de la carte            contour de l'ESP32 imprimé, Gerber_TopSilkscreenLayer.GTO
  milieu de chaque prise, voyant, bouton    fichier de placement
  logements des accus, en tirets            contour imprimé dessous, Gerber_BottomSilkscreenLayer.GBO
  épaisseur 1,6 mm                          manuel de la carte, caractéristiques
  corps des prises, hauteurs environ 10, 20 et 32 mm
                                            modèle 3D (docs/tools/scene3d/modeles/carte.bin), accus en place :
                                            à vérifier sur la première carte
"""
import math

from moteur import FLECHE_H, FLECHE_L, Schema, SchemaRefuse, t
from sources.fabrication import antenne, contour, percages, placement, traits

E = 6                                   # pixels par mm
X0, Y1 = 62, 100                        # le coin haut gauche de la carte
Z0 = 850                                # le dessus de la carte, vu de côté ; les composants sont à gauche
X = lambda v: X0 + v * E
Y = lambda v: Y1 + (60 - v) * E
Z = lambda v: Z0 - v * E
EP = 1.6
HAUT, BAS, LOGEMENT = 10.05, -21.74, -14.9      # le point le plus haut, le plus bas, le bas des logements
# corps vus de dessus : x0, x1, y0, y1, d'après le modèle 3D
CORPS = {"USB1": (27.03, 35.97, 49.12, 60.75), "J2": (39.25, 51.75, 54.0, 59.7), "J3": (52.55, 63.85, 52.7, 59.6),
         "J4": (64.55, 75.85, 52.7, 59.6), "J1": (79.9, 90.5, 50.65, 59.4), "SW3": (54.0, 63.0, 2.4, 6.6), "SW4": (66.3, 72.3, 1.5, 7.5)}
NOMS = {"USB1": "USB-C", "J2": "BUTTONS", "J3": "SENSOR 1", "J4": "SENSOR 2", "J1": "ACTUATOR"}


def nombre(v):
    s = f"{v:.1f}".removesuffix(".0")
    return t(s.replace(".", ","), s)


def controle(trous):
    """Les nombres écrits ici sont-ils encore ceux des fichiers ?"""
    if [round(v, 2) for v in contour()] != [0, 0, 100, 60]:
        raise SchemaRefuse(f"cotes : contour {contour()}")
    if sorted((round(a, 2), round(b, 2)) for a, b, *_ in trous) != [(4, 3.5), (4, 56.5), (96, 3.5), (96, 56.5)]:
        raise SchemaRefuse(f"cotes : trous {trous}")
    for r, (x0, x1, *_) in CORPS.items():
        if abs(placement()[r][0] - (x0 + x1) / 2) > 0.35:
            raise SchemaRefuse(f"cotes : {r} n'est plus au milieu de son corps")


def rect(s, a, b, c, d, couleur="encre", plein=0.0, tirets=False, r=0, cache=False):
    """Un rectangle d'après deux coins opposés, en pixels. cache : les corps posés dessus le masquent."""
    pointille = ' stroke-dasharray="4 4"' if tirets else ""
    pointille += ' mask="url(#dessus)"' if cache else ""
    s.brut(f'<rect x="{min(a, b):.2f}" y="{min(c, d):.2f}" width="{abs(b - a):.2f}" height="{abs(d - c):.2f}" rx="{r}"'
           f' fill="var(--second)" fill-opacity="{plein}" stroke="var(--{couleur})"{pointille}/>')


def dessin(s):
    trous = [q for q in percages(3.1) if abs(q[4] - 3.2) < 0.05]
    controle(trous)
    p, (xa, ya0, ya1) = placement(), antenne()

    # ---- vue de dessus
    s.brut('<mask id="dessus" maskUnits="userSpaceOnUse" x="0" y="0" width="1012" height="600"><rect width="1012" height="600" fill="#fff"/>'
           + "".join(f'<rect x="{X(a)}" y="{Y(d)}" width="{(b - a) * E}" height="{(d - c) * E}" fill="#000"/>'
                     for a, b, c, d in [*CORPS.values(), (xa, 19.47, ya0, ya1)]) + "</mask>")
    s.texte(X0, 13, t("Vue de dessus", "Top view"), 14, gras=True)
    for t0 in {(min(q[1], q[3]), max(q[1], q[3]), min(q[0], q[2])) for q in traits("Gerber_BottomSilkscreenLayer.GBO")
               if abs(q[1] - q[3]) > 15 and q[0] < 50}:
        rect(s, X(t0[2]), X(99.375), Y(t0[0]), Y(t0[1]), "second", tirets=True, cache=True)
    rect(s, X(0), X(100), Y(0), Y(60), plein=0.06, r=2 * E, cache=True)
    for a, b, *_, d in trous:
        s.brut(f'<circle cx="{X(a)}" cy="{Y(b)}" r="{d / 2 * E:.2f}" fill="none" stroke="var(--encre)"/>')
    s.texte(X(6.7), Y(3.5), f"4 × ∅ {nombre(3.2)}", autour=True)
    rect(s, X(xa), X(19.47), Y(ya0), Y(ya1), plein=0.16)
    s.texte(X(9.5), Y(30), "ESP32", 12, mono=True, ancre="m", autour=True)
    for r, (a, b, c, d) in CORPS.items():
        rect(s, X(a), X(b), Y(c), Y(d), plein=0.16)
        if r in NOMS:
            s.texte(X((a + b) / 2), Y((c + d) / 2), NOMS[r], 12, mono=True, ancre="m", autour=True)
    voyants = sorted(p[f"LED{i}"][0] for i in range(3, 10))
    for v in voyants:
        rect(s, X(v - 0.7), X(v + 0.7), Y(3.4), Y(5.8), plein=0.16)
    s.texte(X((voyants[0] + voyants[-1]) / 2), Y(9.5), t("sept LED", "seven LEDs"), couleur="second", ancre="m", autour=True)
    s.texte(X(p["SW3"][0]), Y(9.5), "OFF ON", couleur="second", mono=True, ancre="m", autour=True)
    s.texte(X(p["SW4"][0] + 0.6), Y(9.5), "SWITCH", couleur="second", mono=True, ancre="m", autour=True)
    for r in ("BT1", "BT2"):
        s.texte(X(50), Y(p[r][1]), t(f"accu `{r}`, dessous", f"cell `{r}`, underneath"), couleur="second", ancre="m", autour=True)

    # positions comptées depuis le bord gauche
    for v, bord in [(0, 1), (0, 0)] + [(p[r][0], 1) for r in NOMS] + [(voyants[0], 0), (voyants[-1], 0), (p["SW3"][0], 0), (p["SW4"][0], 0)]:
        y, sens = (Y1, -1) if bord else (Y(0), 1)
        s.filet(X(v), y + 7 * sens, X(v), y + 16 * sens, couleur="second")
        s.texte(X(v), y - 22 if bord else y + 30, nombre(v), ancre="m")
    s.cote((X(4), Y(56.5) - 8), (X(96), Y(56.5) - 8), "92", decalage=-73)
    s.cote((X(0), Y(0) + 34), (X(100), Y(0) + 34), "100", decalage=16)
    s.cote((X(96) + 10, Y(56.5)), (X(96) + 10, Y(3.5)), "53", decalage=42)
    s.cote((X(100), Y(60)), (X(100), Y(0)), "60", decalage=62)
    s.cote((X(xa), Y(ya0)), (X(0) - 0.6, Y(ya0)), "6", decalage=16)
    s.texte(X(0) - 8, Y(ya0) + 50, t("antenne", "antenna"), couleur="second", ancre="d")

    # ---- vue du bout droit : les composants à gauche, les accus à droite
    s.texte(Z(HAUT), 13, t("Vue de côté", "Side view"), 14, gras=True)
    for a, b, h in ((59.4, 60.75, 3.23), (50.65, 59.4, 9.9), (36.15, 39, 2.96), (27.85, 36.15, HAUT), (21, 27.85, 2.96), (1.5, 7.5, 4.97)):
        rect(s, Z(0), Z(h), Y(a), Y(b), plein=0.16)
    rect(s, Z(0), Z(-EP), Y(0), Y(60), plein=0.35)
    r = 9.24 * E
    for nom, y0, y1 in (("BT1", 31.275, 51.925), ("BT2", 7.175, 27.825)):
        rect(s, Z(-EP), Z(LOGEMENT), Y(y0), Y(y1), plein=0.16)
        yc, dz = p[nom][1], BAS + 9.24 - LOGEMENT
        dy = math.sqrt(9.24 ** 2 - dz ** 2)
        s.brut(f'<path d="M{Z(LOGEMENT):.2f} {Y(yc + dy):.2f} A{r} {r} 0 0 1 {Z(LOGEMENT):.2f} {Y(yc - dy):.2f}"'
               f' fill="var(--second)" fill-opacity="0.16" stroke="var(--encre)"/>')
        s.texte((Z(-EP) + Z(LOGEMENT)) / 2, Y(yc), f"{nom}", mono=True, ancre="m", autour=True)
    s.cote((Z(HAUT), Y1 - 4), (Z(0), Y1 - 4), "≈ 10", decalage=-24)
    s.cote((Z(-EP), Y1), (Z(BAS), Y1), "≈ 20", decalage=-28)
    s.cote((Z(HAUT), Y(0) + 34), (Z(BAS), Y(0) + 34), "≈ 32", decalage=16)
    # 1,6 mm : trop mince pour deux flèches dedans, elles viennent de l'extérieur
    y = Y(0) + 16
    for x, sens in ((Z(0), -1), (Z(-EP), 1)):
        s.filet(x, Y(0) + 3, x, y + 5)
        s.brut(f'<path d="M{x} {y} l{sens * FLECHE_L} {FLECHE_H} v{-2 * FLECHE_H} z" fill="var(--second)"/>'
               f'<path d="M{x + sens * FLECHE_L} {y} h{sens * 10}" stroke="var(--second)"/>')
    s.texte(Z(-EP) + 28, y, nombre(EP), autour=True)


SCHEMA = Schema("cotes", hauteur=Y1 + 60 * E + 78, dessin=dessin)
