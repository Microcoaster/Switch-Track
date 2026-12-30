"""La carte vue de dessus, et où se trouve chaque fonction.

Le fond est la carte en 3D, vue sans perspective (sources/carte-dessus.png, voir sources/refaire.py). Les organes
nommés gardent leur lumière, le reste de la carte est assombri : c'est le même rendu, rien n'y est redessiné.

D'où vient chaque chose :
  place de chaque composant             hardware/fabrication/CPL_SwitchTrack_v1.0.csv
  nom de chaque puce                    hardware/fabrication/BOM_SwitchTrack_v1.0.csv, colonne Manufacturer Part
  noms des prises et des boutons        sérigraphie, Gerber_TopSilkscreenLayer.GTO

Avant de dessiner, controle() refuse un organe éclairé qui n'est plus sous son composant, une puce qui n'est plus
celle de la nomenclature, et un rappel qui passe sur un mot imprimé ou sur un autre organe éclairé.
"""
import csv
import io

from PIL import Image, ImageDraw, ImageFilter

from moteur import FILET, Schema, SchemaRefuse, t
from sources.fabrication import FAB, ICI, antenne, contour, mots_imprimes, placement

E = 5.22                                            # unités par mm
CADRE = (-7, 101, -1, 62)                           # ce que montre le fond, en mm : celui de sources/refaire.py
XC, YC = 195.9, 57                                    # le coin haut gauche de la carte
X = lambda v: XC + v * E
Y = lambda v: YC + (60 - v) * E
GAUCHE, DROITE = X(-6) - 20, X(100) + 28            # les bords des deux colonnes d'étiquettes
OMBRE, GRIS = 0.56, 0.5                             # ce qui reste de la lumière et de la couleur hors des organes nommés

# Un organe éclairé : ses composants, et son emprise (x0, y0, x1, y1) en mm sur le rendu.
ORGANES = {
    "usb": (["USB1"], (26.4, 52.4, 36.6, 60.9)),
    "j2": (["J2"], (39.1, 53.9, 51.9, 60.0)),
    "j3": (["J3"], (52.4, 52.6, 64.0, 59.8)),
    "j4": (["J4"], (64.4, 52.6, 76.0, 59.8)),
    "j1": (["J1"], (79.7, 51.7, 90.7, 59.6)),
    "u9": (["U9"], (29.5, 40.9, 35.5, 46.9)),
    "u101": (["U101"], (11.6, 48.9, 16.8, 54.1)),
    "u1": (["U1"], (-6.1, 19.8, 20.7, 40.2)),
    "u7": (["U7"], (39.2, 25.2, 42.0, 27.8)),
    "u20": (["U20"], (35.5, 13.9, 39.7, 17.5)),
    "u4": (["U4"], (15.2, 5.9, 19.4, 10.1)),
    "u10": (["U10"], (82.0, 39.7, 87.2, 47.5)),
    "c88": (["C88"], (74.8, 27.8, 85.8, 36.3)),
    "u21": (["U21"], (52.2, 30.0, 56.0, 33.4)),
    "u102": (["U102"], (76.5, 22.5, 80.6, 25.9)),
    "u103": (["U103"], (76.5, 12.3, 80.6, 15.7)),
    "led": ([f"LED{i}" for i in range(3, 10)], (24.2, 0.5, 53.2, 7.1)),
    "sw3": (["SW3"], (53.7, 0.4, 63.2, 8.5)),
    "sw4": (["SW4"], (63.4, 1.0, 75.2, 7.8)),
    "sw12": (["SW1", "SW2"], (57.4, 17.7, 72.3, 23.8)),
}
C = lambda r: placement()[r][:2]


def puce(repere, nom):
    """« repère · nom », si c'est bien la puce de la nomenclature."""
    texte = (FAB / "BOM_SwitchTrack_v1.0.csv").read_text(encoding="utf-16")
    for l in csv.DictReader(io.StringIO(texte), delimiter="\t"):
        if repere in l["Designator"].split(","):
            if nom not in l["Manufacturer Part"]:
                raise SchemaRefuse(f"reperes : {repere} est {l['Manufacturer Part']} dans la nomenclature, pas {nom}")
            return f"`{repere}` · `{nom}`"
    raise SchemaRefuse(f"reperes : {repere} n'est plus dans la nomenclature")


def reperes():
    """Côté, points désignés, chemin sur la carte en mm, place du nom (mm sur le côté, ou unités), nom, référence."""
    return [
        # les cinq prises et la liaison USB, en haut, chacune au-dessus de sa place
        ("h", ["u9"], [C("U9"), (26.15, 43.9), (26.15, 60)], X(26.15) - 1, t("Liaison USB", "USB link"), puce("U9", "CP2102N")),
        ("h", ["usb"], [(31.5, 57.6), (31.5, 60.7)], X(31.5), "USB-C", "`USB1`"),
        ("h", ["j2"], [(45.2, 58.3), (45.2, 60)], X(45.2), "`BUTTONS`", "`J2`"),
        ("h", ["j3"], [(57.6, 58.7), (57.6, 60)], X(57.6), "`SENSOR 1`", "`J3`"),
        ("h", ["j4"], [(70.6, 58.7), (70.6, 60)], X(70.6), "`SENSOR 2`", "`J4`"),
        ("h", ["j1"], [(85.2, 58.7), (85.2, 60)], X(85.2), "`ACTUATOR`", "`J1`"),
        # à gauche
        ("g", ["u101"], [(14.2, 52.9), (0, 52.9)], 52.9, t("Chargeur", "Charger"), puce("U101", "BQ25886")),
        ("g", ["u1"], [(-6, 33.6)], 33.6, "ESP32", puce("U1", "WROOM-32E")),
        ("g", ["u7"], [(39.8, 26.2), (39.8, 19.2), (0, 19.2)], 19.2, t("Fusible électronique", "Electronic fuse"), puce("U7", "TPS259571")),
        ("g", ["u20"], [(37.6, 15.2), (0, 15.2)], 12, t("Protection des accus", "Cell protection"), puce("U20", "HY2120-CB")),
        ("g", ["u4"], [(17.3, 6.8), (0, 6.8)], 4.8, t("Alimentation 3,3 V", "3.3 V supply"), puce("U4", "TPS62130")),
        # à droite
        ("d", ["u10"], [(84.6, 44.8), (100, 44.8)], 44.8, t("Pont en H", "H-bridge"), puce("U10", "DRV8876")),
        ("d", ["c88"], [(80.3, 34.8), (100, 34.8)], 34.8, t("Réserve du vérin", "Actuator reserve"), "`C88` · 470 µF"),
        ("d", ["u21"], [(54.1, 32.45), (71.4, 32.45), (71.4, 27.3), (100, 27.3)], 27.3, t("Surveillant de charge", "Charge supervisor"), puce("U21", "HY2120-LB")),
        ("d", ["u102", "u103"], [(78.5, 24.2), (78.5, 14.2), (78.5, 18.82), (100, 18.82)], 18.82, t("Équilibreurs", "Balancers"), "`U102`  `U103` · `HY2213`"),
        # en bas
        ("b", ["led"], [(41.5, 0.5), (41.5, 0)], 0, t("Sept LED", "Seven LEDs"), t("`LED3` à `LED9`", "`LED3` to `LED9`")),
        ("b", ["sw3"], [(56.6, 2.6), (56.6, 0)], 0, "`OFF / ON`", "`SW3`"),
        ("b", ["sw12"], [(63.3, 17.7), (63.3, 0)], 40, "`BOOT`  `RESET`", "`SW2`  `SW1`"),
        ("b", ["sw4"], [(69.3, 2.2), (69.3, 0)], 0, "`SWITCH`", "`SW4`"),
    ]


def controle(liste):
    puce("U102", "HY2213"), puce("U103", "HY2213"), puce("C88", "470")
    fautes = [f"{r} n'est plus dans l'emprise éclairée « {nom} »" for nom, (reps, (x0, y0, x1, y1)) in ORGANES.items()
              for r in reps if not (x0 <= C(r)[0] <= x1 and y0 <= C(r)[1] <= y1)]

    def pres(a, b, r, m):                           # le segment droit a-b passe-t-il à moins de m du rectangle r ?
        return min(a[0], b[0]) < r[2] + m and max(a[0], b[0]) > r[0] - m and min(a[1], b[1]) < r[3] + m and max(a[1], b[1]) > r[1] - m
    for _, siens, chemin, _, nom, _ in liste:
        for a, b in zip(chemin, chemin[1:]):
            fautes += [f"{nom} : le rappel passe sur le mot imprimé en {tuple(round(v, 1) for v in r)}" for r in mots_imprimes() if pres(a, b, r, 0.2)]
            fautes += [f"{nom} : le rappel passe sur l'organe « {o} »" for o, (_, r) in ORGANES.items() if o not in siens and pres(a, b, r, 0)]
    x0, y0, x1, y1 = contour()
    if (round(x0), round(y0), round(x1), round(y1)) != (0, 0, 100, 60) or abs(antenne()[0] + 6) > 0.1:
        fautes.append("le contour de la carte ou l'antenne a changé")
    if fautes:
        raise SchemaRefuse("reperes : " + "\n  - ".join(fautes))


def fond():
    """Le rendu, assombri partout sauf sur les organes nommés."""
    im = Image.open(ICI / "carte-dessus.png").convert("RGBA")
    k = im.width / (CADRE[1] - CADRE[0])
    masque = Image.new("L", im.size, 0)
    d = ImageDraw.Draw(masque)
    for _, (x0, y0, x1, y1) in ORGANES.values():
        d.rounded_rectangle([round((x0 - CADRE[0]) * k), round((CADRE[3] - y1) * k), round((x1 - CADRE[0]) * k), round((CADRE[3] - y0) * k)], radius=round(0.5 * k), fill=255)
        for a, b, c, e in mots_imprimes():          # un mot voisin, à cheval sur le bord, reste dans l'ombre
            if a < x1 and c > x0 and b < y1 and e > y0 and not (x0 <= a and c <= x1 and y0 <= b and e <= y1):
                d.rectangle([round((a - 0.15 - CADRE[0]) * k), round((CADRE[3] - e - 0.15) * k), round((c + 0.15 - CADRE[0]) * k), round((CADRE[3] - b + 0.15) * k)], fill=0)
    masque = masque.filter(ImageFilter.GaussianBlur(0.05 * k))
    rvb = im.convert("RGB")
    sombre = Image.blend(rvb.convert("L").convert("RGB"), rvb, GRIS).point(lambda v: round(v * OMBRE))
    sortie = Image.composite(rvb, sombre, masque)
    sortie.putalpha(im.getchannel("A"))
    return sortie


def dessin(s):
    liste = reperes()
    controle(liste)
    x0, x1, y0, y1 = CADRE
    # un liseré sous le bord de la carte : elle se détache aussi sur la page sombre
    s.brut(f'<rect x="{X(0):.2f}" y="{Y(60):.2f}" width="{100 * E:.2f}" height="{60 * E:.2f}" rx="{2 * E}" fill="none" stroke="var(--bord)" stroke-width="2"/>')
    s.image(fond(), X(x0), Y(y1), (x1 - x0) * E, (y1 - y0) * E)
    for cote, siens, chemin, place, nom, ref in liste:
        sur = [(X(a), Y(b)) for a, b in chemin]
        bx, by = sur[-1]
        if len(sur) > 1:
            s.rappel(sur, image=True, bout="led" not in siens and "sw12" not in siens)
        if "led" in siens or "sw12" in siens:       # un groupe : un seul cadre autour
            a, b, c, d = ORGANES[siens[0]][1]
            for trait in (f'stroke="#0d1117" stroke-opacity="0.7" stroke-width="{FILET * 1.25 + 2.5}"', f'stroke="#ffffff" stroke-width="{FILET * 1.25}"'):
                s.brut(f'<rect x="{X(a):.2f}" y="{Y(d):.2f}" width="{(c - a) * E:.2f}" height="{(d - b) * E:.2f}" rx="3" fill="none" {trait}/>')
        if siens == ["u102", "u103"]:               # deux organes, un seul nom
            s.brut(f'<circle cx="{X(78.5):.2f}" cy="{Y(14.2):.2f}" r="3" fill="#ffffff" stroke="#0d1117" stroke-width="1.25"/>')
        if cote in "gd":
            sens = -1 if cote == "g" else 1
            bord, y = (GAUCHE if cote == "g" else DROITE), Y(place)
            m = X(0) - 16 if cote == "g" else X(100) + 12
            s.rappel([(bx, by), (bord - 7 * sens, y)] if abs(y - by) < .1 else [(bx, by), (m, by), (m, y), (bord - 7 * sens, y)], bout=False)
            s.texte(bord, y - 4, nom, gras=True, ancre="d" if cote == "g" else "g")
            s.texte(bord, y + 14, ref, couleur="second", ancre="d" if cote == "g" else "g")
        elif cote == "h":
            s.rappel([(bx, by), (bx, 36)], bout=False)
            a, x = ("d", place) if siens == ["u9"] else ("m", place)
            s.texte(x, 12, nom, gras=True, ancre=a)
            s.texte(x, 29, ref, couleur="second", ancre=a)
        else:
            y = Y(0) + 14 + place
            s.rappel([(bx, by), (bx, y)], bout=False)
            s.texte(bx, y + 17, nom, gras=True, ancre="m")
            s.texte(bx, y + 34, ref, couleur="second", ancre="m")


SCHEMA = Schema("reperes", hauteur=Y(0) + 14 + 40 + 34 + 6, dessin=dessin)
