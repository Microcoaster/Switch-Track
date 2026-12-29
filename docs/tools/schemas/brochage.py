"""Le brochage de l'ESP32 sur la carte v1.0 : le module, ses 38 pastilles, et à quoi va chacune.

D'où vient chaque chose :
  module ESP32-WROOM-32E-N8, repère U1   hardware/fabrication_v1/BOM_SwitchTrack_v1.0.csv
  numéro et signal de chaque pastille    hardware/fabrication_v1/Netlist_SwitchTrack_v1.0.net
  nom et sens de chaque broche           hardware/tests/SwitchTrack_test/SwitchTrack_test.ino
  dessin du module, ordre des pastilles, broches lues au démarrage, entrées
  seulement, pastilles 17 à 22 et 32 non reliées
                                         fiche technique Espressif du module, v2.1 : figures 3 et 10,
                                         tableaux 3 et 4

Le module est à l'échelle, vu de dessus, antenne en haut. Sur la carte, il est tourné :
l'antenne dépasse à gauche. Le programme de src/ tourne sur une carte de développement et
n'a pas le même brochage : ce dessin montre la carte v1.0.

Avant de dessiner, controle() relit la netlist et le programme de test : le schéma est
refusé si une broche n'y est plus la même.
"""
import json
import re

from moteur import DOCS, Schema, SchemaRefuse, t

# pastille : (étiquette, nom, rôle fr, rôle en, couleur, sens, marques, signal dans la netlist)
# sens : e entrée, s sortie, - aucun. marques : d lue au démarrage, x entrée seulement.
BROCHES = {
    1: ("GND", "", "masse", "ground", "masse", "-", "", "GND"),
    2: ("3V3", "", "alimentation 3,3 V", "3.3 V supply", "puissance", "e", "", "3.3V"),
    3: ("EN", "", "bouton `RESET`", "`RESET` button", "signal", "e", "", "EN"),
    4: ("IO36", "I_SENSE", "courant du vérin", "actuator current", "analogique", "e", "x", "I_SENSE"),
    5: ("IO39", "VBAT_SENSE", "tension des deux accus", "voltage of both cells", "analogique", "e", "x", "VBAT_SENSE"),
    6: ("IO34", "N_FAULT", "défaut du pont en H", "H-bridge fault", "vérin", "e", "x", "N_FAULT"),
    7: ("IO35", "MUX_ST", "sur USB ou sur accus", "on USB or on cells", "signal", "e", "x", "MUX_ST"),
    8: ("IO32", "CELL_SENSE", "tension de l’accu du bas", "lower cell voltage", "analogique", "e", "", "CELL_SENSE"),
    9: ("IO33", "LED_RIGHT", "LED jaune", "yellow LED", "signal", "s", "", "LED_B"),
    10: ("IO25", "IN1", "vérin, un sens", "actuator, one way", "vérin", "s", "", "IO25_IN1"),
    11: ("IO26", "IN2", "vérin, l’autre sens", "actuator, other way", "vérin", "s", "", "IO26_IN2"),
    12: ("IO27", "NSLEEP", "réveil du pont en H", "wakes the H-bridge", "vérin", "s", "", "NSLEEP"),
    13: ("IO14", "DET1", "prise `SENSOR 1`", "`SENSOR 1` socket", "signal", "e", "", "DET1"),
    14: ("IO12", "", "libre exprès", "left free on purpose", "", "-", "d", ""),
    15: ("GND", "", "masse", "ground", "masse", "-", "", "GND"),
    16: ("IO13", "LED_LEFT", "LED verte", "green LED", "signal", "s", "", "LED_A"),
    23: ("IO15", "LED_ERR", "LED rouge", "red LED", "signal", "s", "d", "IO15"),
    24: ("IO2", "CHG_EN2", "charge, autorisation 2", "charge, permission 2", "charge", "s", "d", "CHG_EN2"),
    25: ("IO0", "", "bouton `BOOT`", "`BOOT` button", "signal", "e", "d", "IO0_BTN"),
    26: ("IO4", "BTN_TOGGLE", "bouton `SWITCH`", "`SWITCH` button", "signal", "e", "", "BTN_TOGGLE"),
    27: ("IO16", "EFUSE_FLT", "défaut du fusible", "eFuse fault", "signal", "e", "", "EFUSE_FLT"),
    28: ("IO17", "CHG_EN", "charge, autorisation 1", "charge, permission 1", "charge", "s", "", "CHG_EN"),
    29: ("IO5", "DET2", "prise `SENSOR 2`", "`SENSOR 2` socket", "signal", "e", "d", "DET2"),
    30: ("IO18", "BTN_A", "bouton externe A", "external button A", "signal", "e", "", "BTN_A"),
    31: ("IO19", "BTN_B", "bouton externe B", "external button B", "signal", "e", "", "BTN_B"),
    32: ("NC", "", "non reliée", "not connected", "", "-", "", ""),
    33: ("IO21", "CHG_STAT", "charge en cours", "charge in progress", "charge", "e", "", "CHG_STAT_IO"),
    34: ("IO3", "RXD", "reçoit de l’USB", "receives from USB", "signal", "e", "", "RXD"),
    35: ("IO1", "TXD", "envoie vers l’USB", "sends to USB", "signal", "s", "", "TXD"),
    36: ("IO22", "LED_WIFI", "LED verte", "green LED", "signal", "s", "", "IO22"),
    37: ("IO23", "LED_TRAIN", "LED blanche", "white LED", "signal", "s", "", "IO23"),
    38: ("GND", "", "masse", "ground", "masse", "-", "", "GND"),
}

PAS = 24                    # une pastille par ligne de texte
MM = PAS / 1.27             # pixels par millimètre
MX, MY = 506 - 9 * MM, 2    # coin haut gauche du module, 18 x 25,5 mm
Y1 = MY + 7.49 * MM         # première pastille des côtés
BAS = MY + 25.5 * MM
LIGNE_A = 516               # les deux lignes sous le module
LIGNE_B = LIGNE_A + PAS


def controle():
    """Compare BROCHES à la netlist de fabrication et au programme de test."""
    materiel = DOCS.parent / "hardware"
    net = json.loads((materiel / "fabrication_v1/Netlist_SwitchTrack_v1.0.net").read_text(encoding="utf-8"))
    pieces = {c["props"].get("Designator"): c for c in net["components"].values()}
    u1 = {int(p): v["net"] for p, v in pieces["U1"]["pinInfoMap"].items()}
    # IO0 passe par une résistance de 22 ohms, R2, avant le bouton BOOT
    r2 = {v["net"] for v in pieces["R2"]["pinInfoMap"].values()}
    if u1[25] in r2:
        u1[25] = (r2 - {u1[25]}).pop()
    fautes = [f"pastille {p} : « {u1[p]} » dans la netlist, « {b[7]} » ici" for p, b in BROCHES.items() if u1[p] != b[7]]
    fautes += [f"pastille {p} : reliée à « {u1[p]} »" for p in range(17, 23) if u1[p]]
    ino = (materiel / "tests/SwitchTrack_test/SwitchTrack_test.ino").read_text(encoding="utf-8")
    test = {nom: int(n) for nom, n in re.findall(r"const int PIN_(\w+)\s*=\s*(\d+);", ino)}
    ici = {b[1]: int(b[0][2:]) for b in BROCHES.values() if b[1] and b[1] not in ("RXD", "TXD")}
    fautes += [f"{n} : IO{test.get(n)} dans le programme de test, IO{ici.get(n)} ici"
               for n in sorted(test.keys() | ici.keys()) if test.get(n) != ici.get(n)]
    if fautes:
        raise SchemaRefuse("brochage : la carte a changé\n  - " + "\n  - ".join(fautes))


def losange(s, x, y):
    s.brut(f'<path d="M{x} {y - 5} l5 5 l-5 5 l-5 -5 Z" fill="var(--encre)"/>')


def rond(s, x, y):
    s.brut(f'<circle cx="{x}" cy="{y}" r="4" fill="none" stroke="var(--encre)" stroke-width="1.5"/>')


def module(s):
    """Le contour, l'antenne et le capot, aux cotes de la fiche technique."""
    def x(mm):
        return f"{MX + mm * MM:.2f}"

    def y(mm):
        return f"{MY + mm * MM:.2f}"

    s.brut(f'<path d="M{x(2)} {y(5.36)} V{y(.75)} H{x(4.18)} V{y(3.46)} H{x(6.68)} V{y(.75)} H{x(9.04)} V{y(3.46)}'
           f' H{x(11.5)} V{y(.75)} H{x(15.86)} V{y(6.14)} M{x(13.6)} {y(.75)} V{y(6.14)}"'
           f' fill="none" stroke="var(--filet)" stroke-width="{.82 * MM:.2f}"/>')
    # Le bord s'interrompt sous chaque pastille : celles qui sont creuses restent transparentes.
    g, d, demi, vide = MX, MX + 18 * MM, .45 * MM, PAS - .9 * MM
    premiere, derniere = 506 - 4.5 * PAS, 506 + 4.5 * PAS
    bord = f"M{g:.2f} {Y1 - demi:.2f} V{MY} H{d:.2f} V{Y1 - demi:.2f}"
    for i in range(13):
        bord += "".join(f" M{c:.2f} {Y1 + i * PAS + demi:.2f} v{vide:.2f}" for c in (g, d))
    for c, fin in ((g, premiere - demi), (d, derniere + demi)):
        bord += f" M{c:.2f} {Y1 + 13 * PAS + demi:.2f} V{BAS:.2f} H{fin:.2f}"
    bord += "".join(f" M{premiere + i * PAS + demi:.2f} {BAS:.2f} h{vide:.2f}" for i in range(9))
    s.brut(f'<path d="{bord}" fill="none" stroke="var(--encre)" stroke-width="1.5"/>')
    s.brut(f'<rect x="{x(1.1)}" y="{y(6.85)}" width="{15.8 * MM:.2f}" height="{17.6 * MM:.2f}" rx="4"'
           f' fill="var(--second)" fill-opacity="0.08" stroke="var(--second)"/>')


def pastille(s, x, y, couleur, couchee=True):
    """Une pastille à cheval sur le bord du module : 0,9 x 2,1 mm. Creuse si rien n'y est relié."""
    l, h = (1.9 * MM, .9 * MM) if couchee else (.9 * MM, 1.9 * MM)
    peinture = f'fill="var(--{couleur})"' if couleur else 'fill="none" stroke="var(--filet)" stroke-width="1.5"'
    s.brut(f'<rect x="{x - l / 2:.2f}" y="{y - h / 2:.2f}" width="{l:.2f}" height="{h:.2f}" rx="1" {peinture}/>')


def ligne(s, p, y, coude=None):
    """L'étiquette, le nom et le rôle d'une broche, puis son trait jusqu'à la pastille."""
    mot, nom, fr, en, couleur, sens, marques, _ = BROCHES[p]
    droite = p > 19
    k = 1 if droite else -1
    ancre = "g" if droite else "d"

    def x(d):                       # d : distance au bord du module, vers l'extérieur
        return MX + 18 * MM + d if droite else MX - d

    etiquette = s.boite(x(56) if droite else x(100), y - 9, 44, 18, bord=couleur or "filet")
    if couleur:
        s.aplat(etiquette.x, etiquette.y, 44, 18, couleur)
    s.texte(etiquette.cx, y, mot, couleur="fond" if couleur else "second", mono=True, ancre="m", autour=True)
    for marque, dessin in (("d", losange), ("x", rond)):
        if marque in marques:
            dessin(s, x(110), y)
    s.texte(x(120), y, nom or t(fr, en), couleur="encre" if nom else "second", mono=bool(nom), ancre=ancre, autour=True)
    if nom:
        s.texte(x(202), y, t(fr, en), couleur="second", ancre=ancre, autour=True)

    points = [(x(56), y), (x(.95 * MM), y)] if coude is None else [(x(56), y), (coude, y), (coude, BAS + .95 * MM)]
    if couleur:
        s.lien(points, couleur, fleche={"e": "fin", "s": "debut", "-": None}[sens])
    else:
        s.filet(*points[0], *points[1], couleur="second", tirets=True)


def legendes(s):
    for i, (jeton, mot) in enumerate((
            ("puissance", t("alimentation", "power")), ("masse", t("masse", "ground")),
            ("signal", t("numérique", "digital")), ("analogique", t("mesure", "analog reading")),
            ("vérin", t("vérin", "actuator")), ("charge", t("charge des accus", "cell charging")))):
        x, y = 1 + 140 * (i // 3), 12 + 24 * (i % 3)
        s.aplat(x, y - 7, 24, 14, jeton)
        s.texte(x + 34, y, mot, couleur="second", autour=True)
    x1, x2, y = 742, 884, 12
    s.lien([(x1, y), (x1 + 24, y)], "second")
    s.texte(x1 + 34, y, t("sens du signal", "signal direction"), couleur="second", autour=True)
    s.filet(x1, y + 24, x1 + 24, y + 24, couleur="second", tirets=True)
    s.texte(x1 + 34, y + 24, t("inutilisée", "unused"), couleur="second", autour=True)
    losange(s, x2 + 12, y)
    s.texte(x2 + 24, y, t("lue au démarrage", "read at start-up"), couleur="second", autour=True)
    rond(s, x2 + 12, y + 24)
    s.texte(x2 + 24, y + 24, t("entrée seulement", "input only"), couleur="second", autour=True)


def dessin(s):
    controle()
    module(s)
    for i in range(14):
        for p, bord, ancre, dedans in ((1 + i, MX, "g", 1), (38 - i, MX + 18 * MM, "d", -1)):
            y = Y1 + i * PAS
            pastille(s, bord, y, BROCHES[p][4])
            s.texte(bord + dedans * (1.1 * MM + 7), y, str(p), couleur="second", mono=True, ancre=ancre, autour=True)
            ligne(s, p, y)
    for i in range(10):
        p, x = 15 + i, 506 + (i - 4.5) * PAS
        pastille(s, x, BAS, BROCHES[p][4] if p in BROCHES else "", couchee=False)
        s.texte(x, Y1 + 13 * PAS, str(p), couleur="second", mono=True, ancre="m", autour=True)
        if p in BROCHES:
            ligne(s, p, LIGNE_A if p in (15, 24) else LIGNE_B, coude=x)
    # Les six pastilles que le module ne relie à rien
    a, b = 506 - 2.5 * PAS, 506 + 2.5 * PAS
    s.brut(f'<path d="M{a} {LIGNE_A - 7} v6 H{b} v-6" fill="none" stroke="var(--second)"/>')
    s.texte(506, LIGNE_A + 14, t("non reliées", "not connected"), couleur="second", ancre="m", autour=True)

    s.texte(506, 292, "ESP32-WROOM-32E", 14, gras=True, ancre="m")
    s.texte(506, 312, t("`U1`, vu de dessus", "`U1`, top view"), couleur="second", ancre="m")
    legendes(s)


SCHEMA = Schema("brochage", hauteur=LIGNE_B + 12, dessin=dessin, sortie="img/schemas")
