"""La carte vue de dessus, et où se trouve chaque fonction.

Le fond est la carte en 3D, vue sans perspective (sources/carte-dessus.png, voir sources/refaire.py).
Chaque point est posé au centre du composant que donne le fichier de placement de
hardware/fabrication_v1 ; les puces sont celles de la nomenclature.

Avant de dessiner, controle() refuse un trait qui passe à moins de 0,2 mm d'un mot imprimé sur la
carte (Gerber_TopSilkscreenLayer.GTO), du point d'un autre repère, ou qui croise un autre trait.
"""
from PIL import Image

from moteur import Schema, SchemaRefuse, _croisement, t
from sources.fabrication import ICI, mots_imprimes, placement

E = 5.5                                             # pixels par mm
XI, YI = 209, 92                                    # le coin haut gauche du fond, qui va de x = -7 à 101 et de y = 62 à -1
X = lambda v: XI + (v + 7) * E
Y = lambda v: YI + (62 - v) * E
C = lambda r: placement()[r][:2]

# Repère : composants marqués, chemin sur la carte en mm depuis le dernier point marqué
# (« x » ou « y » d'un composant : None), sortie, nom, référence.
GAUCHE, DROITE, HAUT, BAS = "gdhb"


def reperes():
    return [
        # vers le haut : la liaison USB passe dans le couloir entre ses voisins, puis les cinq prises
        (HAUT, 80, ["U9"], [(25, C("U9")[1]), (25, 60)], t("Liaison USB", "USB link"), "`U9` · `CP2102N`"),
        (HAUT, 250, ["USB1"], [(C("USB1")[0], 60.75)], "USB-C", "`USB1`"),
        (HAUT, 420, ["J2"], [(C("J2")[0], 60)], "BUTTONS", "`J2`"),
        (HAUT, 590, ["J3"], [(C("J3")[0], 60)], "SENSOR 1", "`J3`"),
        (HAUT, 760, ["J4"], [(C("J4")[0], 60)], "SENSOR 2", "`J4`"),
        (HAUT, 930, ["J1"], [(C("J1")[0], 60)], "ACTUATOR", "`J1`"),
        # à gauche
        (GAUCHE, 53.4, ["U101"], [(C("U101")[0], 53.4), (0, 53.4)], t("Chargeur", "Charger"), "`U101` · `BQ25886`"),
        (GAUCHE, 36, ["U1"], [(-6, C("U1")[1])], "ESP32", "`U1` · `WROOM-32E`"),
        (GAUCHE, 24.5, ["U7"], [(20.98, C("U7")[1]), (20.98, 19.2), (0, 19.2)], t("Protection d’entrée", "Input protection"), "`U7` · `TPS259571`"),
        (GAUCHE, 13, ["U20"], [(0, C("U20")[1])], t("Protection des accus", "Cell protection"), "`U20` · `HY2120`"),
        (GAUCHE, 2, ["U4"], [(0, C("U4")[1])], t("Alimentation 3,3 V", "3.3 V supply"), "`U4` · `TPS62130`"),
        # à droite
        (DROITE, 45.5, ["U10"], [(100, C("U10")[1])], t("Pont en H", "H-bridge"), "`U10` · `DRV8876`"),
        (DROITE, 34, ["C88"], [(100, C("C88")[1])], t("Réserve du vérin", "Actuator reserve"), "`C88` · 470 µF"),
        (DROITE, 22.5, ["U3"], [(C("U3")[0], 27.47), (100, 27.47)], t("Choix de la source", "Source selection"), "`U3` · `TPS2121`"),
        (DROITE, 11, ["U102", "U103"], [(100, C("U103")[1])], t("Équilibreurs", "Balancers"), "`U102` `U103` · `HY2213`"),
        # vers le bas
        (BAS, X(C("LED4")[0]), [], [(C("LED4")[0], 0)], t("Sept LED", "Seven LEDs"), t("`LED3` à `LED9`", "`LED3` to `LED9`")),
        (BAS, X(C("SW3")[0]), ["SW3"], [(C("SW3")[0], 0)], "OFF / ON", "`SW3`"),
        (BAS, 672, ["SW1", "SW2"], [(64.2, C("SW2")[1]), (64.2, 0)], "BOOT, RESET", "`SW2` `SW1`"),
        (BAS, 795, ["SW4"], [(C("SW4")[0], 0)], "SWITCH", "`SW4`"),
    ]


def segments(pts):
    return list(zip(pts, pts[1:]))


def controle(liste):
    """Aucun trait sur un mot imprimé, sur le point d'un voisin ni sur un autre trait."""
    def pres(a, b, r, m):                           # le segment droit a-b passe-t-il à moins de m du rectangle r ?
        return (min(a[0], b[0]) < r[2] + m and max(a[0], b[0]) > r[0] - m and min(a[1], b[1]) < r[3] + m and max(a[1], b[1]) > r[1] - m)
    fautes, chemins = [], []
    for _, _, comps, chemin, nom, _ in liste:
        pts = [C(c) for c in comps] + chemin
        for a, b in segments(pts):
            if abs(a[0] - b[0]) > 1e-6 and abs(a[1] - b[1]) > 1e-6:
                fautes.append(f"{nom} : segment oblique {a} {b}")
            fautes += [f"{nom} : trait sur le mot imprimé en {tuple(round(v, 1) for v in r)}" for r in mots_imprimes() if pres(a, b, r, 0.2)]
        chemins.append((nom, comps, pts))
    for i, (na, ca, pa) in enumerate(chemins):
        for nb, cb, pb in chemins[i + 1:]:
            fautes += [f"{na} croise {nb}" for s in segments(pa) for u in segments(pb) if _croisement(*s, *u)]
            for c, pts in [(c, pb) for c in ca] + [(c, pa) for c in cb]:
                x, y = C(c)
                fautes += [f"le trait de {na} ou {nb} passe sur {c}" for s in segments(pts) if pres(*s, (x, y, x, y), 1.2)]
    if fautes:
        raise SchemaRefuse("reperes : " + "\n  - ".join(fautes))


def dessin(s):
    liste = reperes()
    controle(liste)
    s.image(Image.open(ICI / "carte-dessus.png"), XI, YI, 108 * E, 63 * E)
    d = lambda pts: "M" + " L".join(f"{x:.2f} {y:.2f}" for x, y in pts)
    dessus, dessous, points = [], [], []
    # les sept LED : une accolade sous leur rangée, au ras de la carte
    a, b, y = X(C("LED5")[0] - 1.2), X(C("LED8")[0] + 1.2), Y(0) + 12
    s.brut(f'<path d="M{a:.2f} {y - 7} V{y} H{b:.2f} V{y - 7}" fill="none" stroke="var(--encre)" stroke-width="1.5" stroke-linejoin="round"/>')
    niveaux = {GAUCHE: [], DROITE: [], HAUT: [], BAS: []}
    for cote, place, comps, chemin, nom, ref in liste:
        sur = [(X(a), Y(b)) for a, b in [C(c) for c in comps] + chemin]
        bord = sur[-1]
        if cote in (HAUT, BAS):
            x, y = place, (40 if cote == HAUT else Y(0) + 50)
            s.texte(x, y - 27 if cote == HAUT else y + 13, nom, 14, gras=True, ancre="m")
            s.texte(x, y - 8 if cote == HAUT else y + 31, ref, couleur="second", ancre="m")
        else:
            x, y = (186 if cote == GAUCHE else 822), Y(place)
            a = "d" if cote == GAUCHE else "g"
            s.texte(x, y + 1, nom, 14, gras=True, ancre=a)
            s.texte(x, y + 19, ref, couleur="second", ancre=a)
        niveaux[cote].append((bord, x, y, sur))
    for cote, l in niveaux.items():
        for i, (bord, x, y, sur) in enumerate(l):
            if cote in (HAUT, BAS):
                n = len(l)
                pas = 8
                # ceux qui partent vers la gauche tournent d'autant plus haut qu'ils sont à droite, et l'inverse
                vers_g = [j for j, q in enumerate(l) if q[1] < q[0][0] - 1]
                vers_d = [j for j, q in enumerate(l) if q[1] > q[0][0] + 1]
                rang = vers_g.index(i) if i in vers_g else len(vers_d) - 1 - vers_d.index(i) if i in vers_d else 0
                fin = 46 if cote == HAUT else y - 6
                m = (YI + 2 * E - 10 - rang * pas) if cote == HAUT else (Y(0) + 10 + rang * pas)
                hors = [bord, (bord[0], m), (x, m), (x, fin)] if abs(x - bord[0]) > 1 else [bord, (x, fin)]
            else:
                fin = x + 8 if cote == GAUCHE else x - 8
                m = 203 if cote == GAUCHE else 806
                hors = [bord, (m, bord[1]), (m, y - 4), (fin, y - 4)] if abs(bord[1] - y + 4) > 1 else [bord, (fin, bord[1])]
            if len(sur) == 1:                       # l'accolade
                hors[0] = (bord[0], bord[1] + 12)
            s.liens.append(hors)
            s.brut(f'<path d="{d(hors)}" fill="none" stroke="var(--encre)" stroke-width="1.5" stroke-linejoin="round"/>')
            dessous.append(f'<path d="{d(sur)}" fill="none" stroke="#0d1117" stroke-opacity="0.75" stroke-width="4.5" stroke-linejoin="round"/>')
            dessus.append(f'<path d="{d(sur)}" fill="none" stroke="#ffffff" stroke-width="1.5" stroke-linejoin="round"/>')
    for _, _, comps, *_ in liste:
        points += [f'<circle cx="{X(C(c)[0]):.2f}" cy="{Y(C(c)[1]):.2f}" r="4.5" fill="#ffffff" stroke="#0d1117" stroke-width="1.5"/>' for c in comps]
    s.brut("".join(dessous + dessus + points))


SCHEMA = Schema("reperes", hauteur=round(YI + 62 * E + 90), dessin=dessin)
