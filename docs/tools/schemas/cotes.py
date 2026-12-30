"""Les cotes de la carte, en millimètres : vue de dessus, puis vue par son bout droit, à la même échelle.

D'où vient chaque chose, relu à chaque rendu par controle() :
  contour 100 x 60, coins de 2 mm           hardware/fabrication, Gerber_BoardOutlineLayer.GKO
  quatre trous de 3,2 mm, entraxes 92 x 53  hardware/fabrication, Drill_NPTH_Through.DRL
  antenne, 6 mm hors de la carte            contour de l'ESP32 imprimé, Gerber_TopSilkscreenLayer.GTO
  milieu de chaque prise, LED, bouton       hardware/fabrication, CPL_SwitchTrack_v1.0.csv
  logements des accus, en pointillé         contour imprimé dessous, Gerber_BottomSilkscreenLayer.GBO
  épaisseur 1,6 mm                          hardware/README.md, réglages de la commande
  corps des pièces, hauteurs 10, 20 et 32   docs/tools/scene3d/modeles/carte.bin, le modèle 3D, accus en place :
                                            d'où le ≈, à vérifier sur la première carte

Les positions partent toutes du bord gauche de la carte (cotation superposée, ISO 129) : un rond marque l'origine.
"""
import json
import re
from array import array
from functools import cache

import style
from moteur import DOCS, Schema, SchemaRefuse, t
from sources.fabrication import antenne, contour, percages, placement, traits

E = 5.5                                 # unités par millimètre
X0, HAUT = 48, 102                      # le coin haut gauche de la carte
Z0 = 745                                # le dessus de la carte, vu par le bout ; les composants sont à gauche
X = lambda v: X0 + v * E
Y = lambda v: HAUT + (60 - v) * E
Z = lambda v: Z0 - v * E
EP = 1.6
LIGNE_HAUT, LIGNE_BAS = HAUT - 26, Y(0) + 24        # les deux lignes de positions
DEHORS_HAUT, DEHORS_BAS = 14, Y(0) + 82             # les cotes d'ensemble

SOMMET, FOND = 10.05, -21.74            # le point le plus haut et le plus bas du modèle
# repère : matière du modèle 3D, puis le corps vu de dessus, x0, x1, y0, y1, et sa hauteur
CORPS = {"USB1": ("mtl51", 27.03, 35.96, 53.4, 60.75, 3.23), "J2": ("mtl28", 39.25, 51.75, 54, 59.7, 7),
         "J3": ("mtl53", 52.55, 63.85, 52.7, 59.6, 8.7), "J4": ("mtl53", 64.55, 75.85, 52.7, 59.6, 8.7),
         "J1": ("mtl26", 79.9, 90.5, 51.8, 59.4, 9.9), "SW3": ("mtl44", 54, 63, 2.73, 6.28, 5.45), "SW4": ("mtl45", 66.3, 72.3, 1.5, 7.5, 4.97)}
PRISES = {"USB1": "USB-C", "J2": "BUTTONS", "J3": "SENSOR 1", "J4": "SENSOR 2", "J1": "ACTUATOR"}
LEDS = [f"LED{i}" for i in (5, 9, 3, 4, 6, 7, 8)]       # de gauche à droite


def nombre(v):
    s = f"{v:.1f}".removesuffix(".0")
    return t(s.replace(".", ","), s)


# ----------------------------------------------------------------- contrôle ---
@cache
def modele():
    """Le modèle 3D de la carte : matière -> ses points, en mm. z = 0 au ras du dessus de la carte."""
    d = DOCS / "tools" / "scene3d" / "modeles"
    m, octets, points = json.loads((d / "carte.json").read_text(encoding="utf-8")), (d / "carte.bin").read_bytes(), {}
    for g in m["g"]:
        if g["n"] != "holes":
            v = array("h", octets[g["o"][0]:g["o"][0] + g["v"] * 6])
            x, y, z = ([(k + 32768) * m["sc"] + m["off"][i] for k in v[i::3]] for i in range(3))
            points[g["n"]] = list(zip(x, y, z))
    return points


def controle(trous):
    """Les nombres et les formes dessinés ici sont-ils encore ceux des fichiers ?"""
    fautes, p, m = [], placement(), modele()
    proche = lambda a, b, jeu=0.06: all(abs(u - v) <= jeu for u, v in zip(a, b))
    if not proche(contour(), (0, 0, 100, 60)):
        fautes.append(f"contour {contour()}")
    coins = {(round(a), round(b)) for a, b, c, d, *_ in traits("Gerber_BoardOutlineLayer.GKO")}
    if coins != {(0, 2), (0, 58), (2, 60), (98, 60), (100, 58), (100, 2), (98, 0), (2, 0)}:
        fautes.append(f"coins {coins}")
    if sorted((round(a, 2), round(b, 2)) for a, b, *_ in trous) != [(4, 3.5), (4, 56.5), (96, 3.5), (96, 56.5)]:
        fautes.append(f"trous {trous}")
    if not proche(antenne(), (-6, 21, 39)):
        fautes.append(f"antenne {antenne()}")
    if not re.search(r"\*\*4 couches\*\*, 1,6 mm", (DOCS.parent / "hardware/README.md").read_text(encoding="utf-8")):
        fautes.append("épaisseur : « 4 couches, 1,6 mm » n'est plus dans hardware/README.md")
    if [r for r in sorted(LEDS, key=lambda r: p[r][0])] != LEDS:
        fautes.append("ordre des LED")
    for r, (matiere, x0, x1, y0, y1, h) in CORPS.items():
        q = [(x, y, z) for x, y, z in m[matiere] if x0 - .5 < x < x1 + .5 and y0 - .5 < y < y1 + .5 and z > 0]
        vu = [f(v[i] for v in q) for i in (0, 1) for f in (min, max)] + [max(v[2] for v in q)]
        if not proche(vu, (x0, x1, y0, y1, h), .05):
            fautes.append(f"{r} : corps {[round(v, 2) for v in vu]} dans le modèle 3D")
        if abs(p[r][0] - (x0 + x1) / 2) > .35:
            fautes.append(f"{r} : milieu en {p[r][0]} dans le placement")
    hauteurs = [v[2] for q in m.values() for v in q]
    if not proche((max(hauteurs), min(hauteurs)), (SOMMET, FOND), .02):
        fautes.append(f"hauteurs {max(hauteurs):.2f} et {min(hauteurs):.2f} dans le modèle 3D")
    if fautes:
        raise SchemaRefuse("cotes : la carte a changé\n  - " + "\n  - ".join(fautes))


# ------------------------------------------------------------------- dessin ---
class Trait:
    """Dessine en millimètres, dans une des deux vues. fx, fy : du millimètre à la feuille."""

    def __init__(self, s, fx, fy):
        self.s, self.fx, self.fy = s, fx, fy
        self.metal = s.degrade("métal1", "métal2")

    def _pose(self, d, fond, bord, epaisseur, extra=""):
        plein = "none" if fond is None else self.metal if fond == "métal" else f"var(--{fond})"
        trait = f' stroke="var(--{bord})" stroke-width="{style.n(epaisseur)}" stroke-linejoin="round"' if bord else ""
        self.s.brut(f'<path d="{d}" fill="{plein}"{trait}{extra}/>')

    def forme(self, points, fond="métal", bord="second", epaisseur=1, extra=""):
        d = "M" + " L".join(f"{style.n(self.fx(a))} {style.n(self.fy(b))}" for a, b in points) + " Z"
        self._pose(d, fond, bord, epaisseur, extra)

    def rect(self, x0, x1, y0, y1, r=0.0, **o):
        """r : le rayon des coins, en mm."""
        a, b = sorted((self.fx(x0), self.fx(x1)))
        c, d = sorted((self.fy(y0), self.fy(y1)))
        r, k = r * E, style.n
        trace = (f"M{k(a + r)} {k(c)} H{k(b - r)} Q{k(b)} {k(c)} {k(b)} {k(c + r)} V{k(d - r)} Q{k(b)} {k(d)} {k(b - r)} {k(d)}"
                 f" H{k(a + r)} Q{k(a)} {k(d)} {k(a)} {k(d - r)} V{k(c + r)} Q{k(a)} {k(c)} {k(a + r)} {k(c)} Z")
        self._pose(trace, **{"fond": "métal", "bord": "second", "epaisseur": 1, **o})

    def rond(self, x, y, r, fond=None, bord="second", epaisseur=1):
        a, b, r, k = self.fx(x), self.fy(y), r * E, style.n
        self._pose(f"M{k(a - r)} {k(b)} a{k(r)} {k(r)} 0 1 0 {k(2 * r)} 0 a{k(r)} {k(r)} 0 1 0 {k(-2 * r)} 0 Z", fond, bord, epaisseur)

    def ligne(self, *points, bord="bord", epaisseur=.8):
        d = "M" + " L".join(f"{style.n(self.fx(a))} {style.n(self.fy(b))}" for a, b in points)
        self._pose(d, None, bord, epaisseur, ' stroke-linecap="round"')


def dessus(s, trous):
    """La carte vue de dessus : les pièces qu'un boîtier doit laisser sortir ou atteindre."""
    d, p = Trait(s, X, Y), placement()
    s.brut(style.ombre(X(0), Y(60), 100 * E, 60 * E, 2 * E))
    d.rect(0, 100, 0, 60, 2, fond="creux", epaisseur=style.BORD)
    for t0 in {(min(q[1], q[3]), max(q[1], q[3])) for q in traits("Gerber_BottomSilkscreenLayer.GBO") if abs(q[1] - q[3]) > 15 and abs(q[0] - q[2]) < .1}:
        d.rect(22.33, 99.37, *t0, r=.6, fond=None, bord="bord", extra=f' stroke-dasharray="{style.POINTILLE}"')
    for x, y, *_, diametre in trous:
        d.rond(x, y, diametre / 2, "fond")
        d.ligne((x - 2.6, y), (x + 2.6, y))
        d.ligne((x, y - 2.6), (x, y + 2.6))
    s.texte(X(7.4), Y(3.5), f"4 × Ø {nombre(3.2)}", autour=True)
    for r in ("BT1", "BT2"):
        s.texte(X(50), Y(p[r][1]), r, couleur="second", mono=True, ancre="m", autour=True)

    # ESP32 : circuit, pastilles du bord, antenne, capot
    a, b0, b1 = antenne()
    for i in range(14):
        for y in (b0, b1):
            d.rect(a + 7.49 + i * 1.27 - .45, a + 7.49 + i * 1.27 + .45, y - .85, y + .85, fond="surface", bord="bord", epaisseur=.7)
    for i in range(10):
        d.rect(19.47 - .85, 19.47 + .85, 30 + (i - 4.5) * 1.27 - .45, 30 + (i - 4.5) * 1.27 + .45, fond="surface", bord="bord", epaisseur=.7)
    d.rect(a, 19.47, b0, b1, .3, fond="surface")
    u = [(5.36, 2), (.9, 2), (.9, 4.18), (3.46, 4.18), (3.46, 6.68), (.9, 6.68), (.9, 9.04), (3.46, 9.04), (3.46, 11.5), (.9, 11.5), (.9, 15.86), (5.9, 15.86)]
    d.ligne(*[(a + v, b0 + w) for v, w in u], bord="second", epaisseur=.72 * E * .62)
    d.ligne((a + .9, b0 + 13.6), (a + 5.9, b0 + 13.6), bord="second", epaisseur=.72 * E * .62)
    d.rect(.87, 18.47, 22.1, 37.9, .5)
    s.texte(X(9.67), Y(30), "ESP32", mono=True, ancre="m", autour=True)

    # le grand condensateur : la pièce la plus haute
    d.forme([(76.15, 27.85), (76.15, 34.7), (77.6, 36.15), (84.45, 36.15), (84.45, 27.85)], fond="surface")
    d.rond(80.3, 32, 4, "métal")
    d.rond(80.3, 32, 3.65, None, "bord", .8)

    # USB-C
    for i in range(12):
        x = 31.5 + (i - 5.5) * .56
        d.rect(x - .17, x + .17, 52.85, 53.6, fond="surface", bord="bord", epaisseur=.6)
    for y in (53.9, 58):
        d.rect(26.55, 36.45, y, y + 1.4, .4, fond="surface", bord="bord", epaisseur=.7)
    _, x0, x1, y0, y1, _ = CORPS["USB1"]
    d.rect(x0, x1, y0, y1, .3)
    d.ligne((x0 + .75, y0 + .2), (x0 + .75, y1 - .2))
    d.ligne((x1 - .75, y0 + .2), (x1 - .75, y1 - .2))
    # BUTTONS : la jupe et ses quatre picots
    _, x0, x1, y0, y1, _ = CORPS["J2"]
    d.rect(x0, x1, y0, y1, .2)
    d.rect(x0 + .8, x1 - .8, y0 + 1, y1 - .8, .1, fond="surface", bord="bord", epaisseur=.8)
    for i in range(4):
        d.rect(41.75 + 2.5 * i - .35, 41.75 + 2.5 * i + .35, 56.05, 56.75, fond="second", bord=None)
    # SENSOR 1 et 2 : trois vis fendues
    for r in ("J3", "J4"):
        _, x0, x1, y0, y1, _ = CORPS[r]
        d.rect(x0 + .4, x1 - .4, y0, y1, .15)
        d.ligne((x0 + .5, 58.35), (x1 - .5, 58.35))
        d.ligne((x0 + .5, 53.7), (x1 - .5, 53.7))
        for i in (-1, 0, 1):
            x = p[r][0] + 3.5 * i
            d.rond(x, 56.2, 1.25, "surface")
            d.ligne((x - 1.05, 56.2), (x + 1.05, 56.2), bord="second", epaisseur=1.4)
    # ACTUATOR : deux vis cruciformes
    _, x0, x1, y0, y1, _ = CORPS["J1"]
    d.rect(80.5, x1, y0, y1, .15)
    d.ligne((80.6, 58.65), (x1 - .1, 58.65))
    d.ligne((80.6, 53.15), (x1 - .1, 53.15))
    d.ligne((85.5, 54), (85.5, 57.8))
    for x in (83, 88):
        d.rond(x, 55.8, 1.7, "surface")
        d.ligne((x - 1, 55.8), (x + 1, 55.8), bord="second", epaisseur=1.4)
        d.ligne((x, 54.8), (x, 56.8), bord="second", epaisseur=1.4)

    # les sept LED, l'interrupteur, le bouton
    for r in LEDS:
        x, l = p[r][0], .62 if r not in ("LED5", "LED9", "LED6") else .42
        d.rect(x - l, x + l, 3.6, 5.6, .1, fond="surface", bord="second", epaisseur=.8)
        d.rect(x - l, x + l, 4.05, 5.15, fond="métal", bord="second", epaisseur=.8)
    for x in (56, 58.5, 61):
        d.rect(x - .28, x + .28, 1.1, 7.9, fond="surface", bord="bord", epaisseur=.7)
    d.rect(*CORPS["SW3"][1:5], .15)
    d.rect(56.6, 60.4, 3.65, 5.35, .1, fond="surface", bord="second", epaisseur=.8)
    d.rect(56.6, 58.3, 3.65, 5.35, .1, fond="second", bord=None)
    for y in (2.25, 6.75):
        d.rect(64.8, 73.8, y - .3, y + .3, fond="surface", bord="bord", epaisseur=.7)
    d.rect(*CORPS["SW4"][1:5], .25)
    d.rond(69.3, 4.5, 1.8, "surface")


def bout(s):
    """La même carte vue par son bout droit : composants à gauche, accus à droite. L'abscisse est une hauteur."""
    d = Trait(s, Z, Y)
    d.rect(3.23, 0, 53.4, 60.75, .1)                                                # USB-C
    d.rect(7, 0, 54, 59.7, .1)                                                      # BUTTONS
    d.forme([(0, 51.8), (6.12, 51.8), (9.9, 53.15), (9.9, 58.65), (6.37, 59.4), (0, 59.4)])      # ACTUATOR
    d.rect(.8, 0, 21, 39, fond="surface", epaisseur=.8)                             # ESP32, circuit puis capot
    d.rect(2.96, .8, 22.1, 37.9, .1)
    d.rect(2.05, 0, 27.85, 36.15, fond="surface")                                   # le grand condensateur
    d.rect(SOMMET, 2.05, 28, 36, .35)
    d.ligne((3.1, 28.1), (3.1, 35.9))
    d.rect(1.55, 0, 18.4, 23.6, .1)                                                 # BOOT et RESET
    d.rect(5.45, 0, 3.75, 5.25, fond="surface", epaisseur=.8)                       # OFF ON
    d.rect(4.97, 3, 2.8, 6.2, .2)                                                   # SWITCH
    d.rect(3.45, 0, 1.5, 7.5, .1)
    for y in (55.8,):                                                               # les pattes du bornier
        d.rect(-EP, -3.5, y - .5, y + .5, fond="surface", epaisseur=.8)
    for r in ("BT1", "BT2"):
        c = placement()[r][1]
        rayon = abs(FOND) - 12.55
        d.rond(-12.55, c, rayon, "métal")                                           # l'accu, puis son logement, qui finit en épousant l'accu
        moitie = [(-EP, 10.34), (-9.75, 10.34), (-12.65, 9.62)] + [(z / 100, (rayon ** 2 - (z / 100 + 12.55) ** 2) ** .5) for z in range(-1390, -1666, -25)]
        d.forme([(z, c + v) for z, v in moitie] + [(z, c - v) for z, v in reversed(moitie)], fond="surface")
        d.ligne((-2.5, c + 1.9), (-16.6, c + 1.9))
        d.ligne((-2.5, c - 1.9), (-16.6, c - 1.9))
        s.texte(Z(-9.1), Y(c), r, couleur="second", mono=True, ancre="m", autour=True)
    d.rect(0, -EP, 0, 60, fond="second", bord="second")


# -------------------------------------------------------------------- cotes ---
def positions(s, y, sens, reperes):
    """Des positions comptées depuis le bord gauche, sur une seule ligne. sens : -1 au-dessus de la carte, 1 dessous.

    reperes : [(mm, nom ou None, départ de la ligne de rappel, en unités)]
    """
    s.filet(X(0) + 3, y, X(max(r[0] for r in reperes)) - 5, y, couleur="second")
    s.brut(f'<circle cx="{X(0)}" cy="{y}" r="3" fill="none" stroke="var(--second)" stroke-width="{style.FILET * 1.25}"/>')
    s.filet(X(0), HAUT - 4 if sens < 0 else Y(0) + 4, X(0), y - 3 * sens, couleur="bord", epaisseur=.75)
    s.texte(X(0) - 9, y, "0", ancre="d", autour=True)
    for v, nom, depart in reperes:
        s.filet(X(v), depart, X(v), y + 3 * sens, couleur="bord", epaisseur=.75)
        s._fleche((X(0), y), (X(v), y), "var(--second)", style.POINTE, 0)
        s.texte(X(v), y - 9 if sens < 0 else y + 18, nombre(v), ancre="m")
        if nom:
            s.texte(X(v), y - 27 if sens < 0 else y + 36, nom, "petit", "second", mono=True, ancre="m")


def dessin(s):
    trous = [q for q in percages(3.1) if abs(q[4] - 3.2) < 0.05]
    controle(trous)
    p = placement()
    dessus(s, trous)
    bout(s)

    positions(s, LIGNE_HAUT, -1, [(p[r][0], nom, Y(max(60, CORPS[r][4])) - 4) for r, nom in PRISES.items()])
    premiere, derniere = p[LEDS[0]][0], p[LEDS[-1]][0]
    positions(s, LIGNE_BAS, 1, [(premiere, None, Y(0) + 4), (derniere, None, Y(0) + 4),
                                (p["SW3"][0], "OFF ON", Y(0) + 4), (p["SW4"][0], "SWITCH", Y(0) + 4)])
    s.texte(X((premiere + derniere) / 2), LIGNE_BAS + 36, t("7 LED", "7 LEDs"), "petit", "second", ancre="m")

    # entraxes, contour, antenne
    for v in (4, 96):                                                   # la ligne de rappel s'ouvre là où elle croise celle des positions
        for a, b in ((Y(56.5) - 2.6 * E, LIGNE_HAUT + 5), (LIGNE_HAUT - 5, DEHORS_HAUT - 4)):
            s.filet(X(v), a, X(v), b, couleur="bord", epaisseur=.75)
    s.cote((X(4), DEHORS_HAUT + 1), (X(96), DEHORS_HAUT + 1), "92", decalage=-1)
    droite = X(98.6) - 3                                                # le bout du repère de chaque trou
    s.cote((droite, Y(56.5)), (droite, Y(3.5)), "53", decalage=X(100) + 22 - droite)
    s.cote((X(100), Y(60)), (X(100), Y(0)), "60", decalage=52)
    origine = LIGNE_BAS + 2                                             # sous le rond de l'origine
    s.cote((X(0), origine), (X(100), Y(0)), "100", decalage=DEHORS_BAS - origine)
    a, bas, _ = antenne()
    s.filet(X(a), Y(bas) + 3, X(a), origine + 3, couleur="bord", epaisseur=.75)
    s.cote((X(a), origine), (X(0), origine), "6", decalage=DEHORS_BAS - origine)
    s.texte((X(a) + X(0)) / 2, DEHORS_BAS + 35, t("antenne", "antenna"), "petit", "second", ancre="m")

    # hauteurs
    s.cote((Z(SOMMET), Y(60) - 6), (Z(0), Y(60) - 6), "≈ 10", decalage=LIGNE_HAUT - Y(60) + 6)
    s.cote((Z(-EP), Y(60) - 6), (Z(FOND), Y(60) - 6), "≈ 20", decalage=LIGNE_HAUT - Y(60) + 6)
    s.cote((Z(0), Y(0)), (Z(-EP), Y(0)), nombre(EP), decalage=LIGNE_BAS - Y(0))
    s.cote((Z(SOMMET), Y(0)), (Z(FOND), Y(0)), "≈ 32", decalage=DEHORS_BAS - Y(0))


SCHEMA = Schema("cotes", hauteur=DEHORS_BAS + 40, dessin=dessin)
