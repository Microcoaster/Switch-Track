"""Le brochage de l'ESP32 sur la carte v1.0 : le module vu de dessus, ses 39 pastilles, et à quoi va chacune.

D'où vient chaque chose :
  signal de chaque pastille              hardware/fabrication/Netlist_SwitchTrack_v1.0.net
  numéro de broche de chaque signal      src/board_v1.h et hardware/tests/SwitchTrack_test/SwitchTrack_test.ino
  place et taille des pastilles          FlyingProbeTesting.json, dans hardware/fabrication/Gerber_SwitchTrack_v1.0.zip
  contour du module                      sérigraphie, Gerber_TopSilkscreenLayer.GTO
  module ESP32-WROOM-32E-N8, repère U1   hardware/fabrication/BOM_SwitchTrack_v1.0.csv
  capot, dessin de l'antenne, noms des pastilles, broches lues au démarrage, entrées seulement, pastilles NC
                                         fiche technique Espressif du module, v2.1 : figures 3 et 10, tableaux 3 et 4

Le module est à l'échelle, antenne en haut ; sur la carte il est tourné d'un quart de tour, antenne à gauche.
La pastille 39 est sous le module : elle est en pointillé.

Avant de dessiner, controle() relit la netlist, src/board_v1.h, le programme de test et le perçage de la carte :
le schéma est refusé si une seule broche ou une seule pastille n'y est plus la même.
"""
import json
import re

import style
from moteur import DOCS, FEUILLE, Schema, SchemaRefuse, t
from sources.fabrication import antenne, gerber

# pastille : (nom de la pastille, signal, rôle fr, rôle en, couleur, sens, marques, signal dans la netlist, nom dans board_v1.h)
# sens : e entrée, s sortie, - aucun. marques : d lue au démarrage, x entrée seulement.
BROCHES = {
    1: ("GND", "", "masse", "ground", "masse", "-", "", "GND", ""),
    2: ("3V3", "", "alimentation 3,3 V", "3.3 V supply", "puissance", "e", "", "3.3V", ""),
    3: ("EN", "", "bouton `RESET`", "`RESET` button", "signal", "e", "", "EN", ""),
    4: ("IO36", "I_SENSE", "courant du vérin", "actuator current", "analogique", "e", "x", "I_SENSE", "BRIDGE_CURRENT"),
    5: ("IO39", "VBAT_SENSE", "tension des deux accus", "voltage of both cells", "analogique", "e", "x", "VBAT_SENSE", "VBAT_SENSE"),
    6: ("IO34", "BUS_SENSE", "tension du vérin", "actuator voltage", "analogique", "e", "x", "BUS_SENSE", "BUS_SENSE"),
    7: ("IO35", "USB_SENSE", "câble USB branché", "USB cable plugged in", "signal", "e", "x", "USB_SENSE", "USB_SENSE"),
    8: ("IO32", "CELL_SENSE", "tension de l’accu du bas", "lower cell voltage", "analogique", "e", "", "CELL_SENSE", "CELL_SENSE"),
    9: ("IO33", "CC_SENSE", "courant de la prise USB", "USB port current", "analogique", "e", "", "CC_SENSE", "CC_SENSE"),
    10: ("IO25", "IN1", "vérin, un sens", "actuator, one way", "vérin", "s", "", "IO25_IN1", "BRIDGE_IN1"),
    11: ("IO26", "IN2", "vérin, l’autre sens", "actuator, other way", "vérin", "s", "", "IO26_IN2", "BRIDGE_IN2"),
    12: ("IO27", "NSLEEP", "réveil du pont en H", "wakes the H-bridge", "vérin", "s", "", "NSLEEP", "BRIDGE_NSLEEP"),
    13: ("IO14", "DET1", "prise `SENSOR 1`", "`SENSOR 1` socket", "signal", "e", "", "DET1", "SENSOR_1"),
    14: ("IO12", "LED_WIFI", "LED `WIFI`", "`WIFI` LED", "signal", "s", "d", "LED_WIFI", "LED_LINK"),
    15: ("GND", "", "masse", "ground", "masse", "-", "", "GND", ""),
    16: ("IO13", "LED_DIR", "LED `LEFT` et `RIGHT`", "`LEFT` and `RIGHT` LEDs", "signal", "s", "", "LED_DIR", "LED_DIR"),
    **{p: ("NC", "", "", "", "", "-", "", "", "") for p in (17, 18, 19, 20, 21, 22, 32)},
    23: ("IO15", "LED_STAT", "LED `ERR` et `TRAIN`", "`ERR` and `TRAIN` LEDs", "signal", "s", "d", "LED_STAT", "LED_STAT"),
    24: ("IO2", "CHG_EN2", "charge, autorisation 2", "charge, permission 2", "charge", "s", "d", "CHG_EN2", "CHARGE_EN2"),
    25: ("IO0", "", "bouton `BOOT`", "`BOOT` button", "signal", "e", "d", "IO0_BTN", ""),
    26: ("IO4", "BTN_TOGGLE", "bouton `SWITCH`", "`SWITCH` button", "signal", "e", "", "BTN_TOGGLE", "BTN_SWITCH"),
    27: ("IO16", "N_FAULT", "défaut du pont en H", "H-bridge fault", "vérin", "e", "", "N_FAULT", "BRIDGE_N_FAULT"),
    28: ("IO17", "CHG_EN", "charge, autorisation 1", "charge, permission 1", "charge", "s", "", "CHG_EN", "CHARGE_EN1"),
    29: ("IO5", "DET2", "prise `SENSOR 2`", "`SENSOR 2` socket", "signal", "e", "d", "DET2", "SENSOR_2"),
    30: ("IO18", "BTN_A", "bouton externe A", "external button A", "signal", "e", "", "BTN_A", "BTN_LEFT"),
    31: ("IO19", "BTN_B", "bouton externe B", "external button B", "signal", "e", "", "BTN_B", "BTN_RIGHT"),
    33: ("IO21", "CHG_STAT", "charge en cours", "charge in progress", "charge", "e", "", "CHG_STAT_IO", "CHARGE_STAT"),
    34: ("IO3", "RXD", "reçoit de l’USB", "receives from USB", "signal", "e", "", "RXD", ""),
    35: ("IO1", "TXD", "envoie vers l’USB", "sends to USB", "signal", "s", "", "TXD", ""),
    **{p: (f"IO{p - 14}", "", "libre, non reliée", "free, not connected", "", "-", "", "", "") for p in (36, 37)},
    38: ("GND", "", "masse", "ground", "masse", "-", "", "GND", ""),
    39: ("GND", "", "", "", "masse", "-", "", "GND", ""),
}

LIGNE = 22                      # d'une pastille à la suivante
MM = LIGNE / 1.27               # unités par millimètre
MX, MY = FEUILLE / 2 - 9 * MM, 10       # coin haut gauche du module, 18 x 25,5 mm ; l’ombre déborde de 8
MD, BAS = MX + 18 * MM, MY + 25.5 * MM
# distances au bord du module, vers l'extérieur
BOUT = 1.05 * MM                # le bout d'une pastille
DEPART, ARRIVEE = BOUT + 2, BOUT + 21   # la liaison
MARQUE, SIGNAL = BOUT + 28, BOUT + 37


def pastilles():
    """Numéro -> [(u, v, largeur, hauteur)] en mm dans le repère du dessin, tiré du fichier de test sous pointes."""
    f = json.loads("".join(gerber("FlyingProbeTesting.json")))["pins"]
    c = {nom: i for i, nom in enumerate(f["fields"])}
    bout, bas, _ = antenne()
    sortie = {}
    for r in f["rows"]:
        if m := re.fullmatch(r"U1_(\d+)", r[c["PIN_NAME"]]):
            x, y, l, h = (r[c[k]] * 0.0254 for k in ("PIN_X", "PIN_Y", "PAD_SIZEX", "PAD_SIZEY"))
            sortie.setdefault(int(m[1]), []).append((y - bas, x - bout, h, l))      # un quart de tour : l'antenne passe en haut
    return sortie


def controle():
    """Compare BROCHES à la netlist, au programme de la carte, au programme de test et aux pastilles réelles."""
    depot = DOCS.parent
    net = json.loads((depot / "hardware/fabrication/Netlist_SwitchTrack_v1.0.net").read_text(encoding="utf-8"))
    pieces = {c["props"].get("Designator"): c for c in net["components"].values()}
    u1 = {int(p): v["net"] for p, v in pieces["U1"]["pinInfoMap"].items()}
    # IO0 passe par une résistance de 22 ohms, R2, avant le bouton BOOT
    r2 = {v["net"] for v in pieces["R2"]["pinInfoMap"].values()}
    if u1[25] in r2:
        u1[25] = (r2 - {u1[25]}).pop()
    fautes = [f"pastille {p} : « {u1.get(p)} » dans la netlist, « {BROCHES[p][7] if p in BROCHES else None} » ici"
              for p in sorted(u1.keys() | BROCHES.keys()) if p not in BROCHES or u1.get(p) != BROCHES[p][7]]

    numero = lambda b: int(b[0][2:])
    ino = (depot / "hardware/tests/SwitchTrack_test/SwitchTrack_test.ino").read_text(encoding="utf-8")
    test = {nom: int(v) for nom, v in re.findall(r"const int PIN_(\w+)\s*=\s*(\d+);", ino)}
    ici = {b[1]: numero(b) for b in BROCHES.values() if b[1] and b[1] not in ("RXD", "TXD")}
    fautes += [f"{k} : IO{test.get(k)} dans le programme de test, IO{ici.get(k)} ici" for k in sorted(test.keys() | ici.keys()) if test.get(k) != ici.get(k)]
    carte = {nom: int(v) for nom, v in re.findall(r"constexpr int (\w+) = (\d+);", (depot / "src/board_v1.h").read_text(encoding="utf-8"))}
    ici = {b[8]: numero(b) for b in BROCHES.values() if b[8]}
    fautes += [f"{k} : IO{carte.get(k)} dans src/board_v1.h, IO{ici.get(k)} ici" for k in sorted(carte.keys() | ici.keys()) if carte.get(k) != ici.get(k)]

    # la place de chaque pastille sur la carte est-elle celle où elle est dessinée ?
    for p, l in pastilles().items():
        if p < 39 and any(abs(a - b) > 0.06 for a, b in zip(l[0], theorique(p))):
            fautes.append(f"pastille {p} : {l[0]} dans les fichiers de fabrication, {theorique(p)} ici")
    if fautes:
        raise SchemaRefuse("brochage : la carte a changé\n  - " + "\n  - ".join(fautes))


def theorique(p):
    """Le centre et la taille d'une pastille du bord, en mm : au pas de 1,27, à cheval sur le contour."""
    if p <= 14:
        return 0, 7.49 + (p - 1) * 1.27, 2.1, 0.95
    if p <= 24:
        return 9 + (p - 19.5) * 1.27, 25.5, 0.95, 2.1
    return 18, 7.49 + (38 - p) * 1.27, 2.1, 0.95


def module(s):
    """Le circuit, l'antenne et le capot, aux cotes de la fiche technique."""
    x, y = (lambda mm: style.n(MX + mm * MM)), (lambda mm: style.n(MY + mm * MM))
    s.objet(MX, MY, 18 * MM, 25.5 * MM, s.degrade("carte1", "carte2"), "arête", rayon=3, nom="module", controle=False)
    s.brut(f'<path d="M{x(2)} {y(5.36)} V{y(.9)} H{x(4.18)} V{y(3.46)} H{x(6.68)} V{y(.9)} H{x(9.04)} V{y(3.46)}'
           f' H{x(11.5)} V{y(.9)} H{x(15.86)} V{y(5.9)} M{x(13.6)} {y(.9)} V{y(5.9)}" fill="none" stroke="var(--piste)" stroke-width="{.72 * MM:.2f}"/>')
    # le capot : un objet de métal posé sur le circuit
    a, b, l, h = MX + 1.1 * MM, MY + 6.85 * MM, 15.8 * MM, 17.6 * MM
    s.objet(a, b, l, h, s.degrade("métal1", "métal2"), "arête", rayon=5, nom="capot", controle=False)


def pastille(s, p):
    """Une pastille à cheval sur le bord, à sa taille réelle, son nom dedans et son numéro à côté, sur le capot."""
    u, v, l, h = theorique(p)
    x, y, l, h = MX + u * MM, MY + v * MM, l * MM, h * MM
    nom, _, _, _, couleur, *_ = BROCHES[p]
    s.objet(x - l / 2, y - h / 2, l, h, couleur or "surface", couleur or "bord", rayon=2, ombre=False, nom=f"pastille {p}", epaisseur=1)
    debout = 14 < p < 25
    s.texte(x, y, nom, "petit", "fond" if couleur else "second", gras=bool(couleur), mono=True, ancre="m", autour=True, tourne=-90 if debout else 0)
    if debout:
        s.texte(x, MY + 24 * MM, str(p), "petit", "second", mono=True, ancre="m", autour=True)      # sur la ligne de 14 et 25
    else:
        s.texte(x + (l / 2 + 8) * (1 if p < 15 else -1), y, str(p), "petit", "second", mono=True, ancre="g" if p < 15 else "d", autour=True)
    return x, y


def ligne(s, p, y, coude=None):
    """La liaison d'une pastille, puis son signal et son rôle. coude : l'abscisse d'une pastille du bas."""
    _, signal, fr, en, couleur, sens, marques, *_ = BROCHES[p]
    droite = p > 19
    x = (lambda d: MD + d) if droite else (lambda d: MX - d)
    ancre = "g" if droite else "d"
    if coude is None:
        points = [x(DEPART - 2), x(ARRIVEE)]
        points = [(q, y) for q in points]
    else:
        points = [(coude, BAS + BOUT), (coude, y), (x(ARRIVEE), y)]
    if couleur:
        s.ancre(x(ARRIVEE), y)
        s.lien(points, couleur, fleche={"e": "debut", "s": "fin", "-": None}[sens])
    else:
        s.filet(*points[0], *points[1], couleur="bord", tirets=True)
    m = x(MARQUE)
    if "d" in marques:                  # lue au démarrage : un losange
        s.brut(f'<path d="M{m:.2f} {y - 4.6:.2f} l4.6 4.6 l-4.6 4.6 l-4.6 -4.6 Z" fill="var(--encre)"/>')
    if "x" in marques:                  # entrée seulement : un rond
        s.brut(f'<circle cx="{m:.2f}" cy="{y:.2f}" r="3.6" fill="none" stroke="var(--encre)" stroke-width="1.5"/>')
    if signal:
        s.texte(x(SIGNAL), y, signal, mono=True, ancre=ancre, autour=True)
    role = SIGNAL + (s.mesure("BTN_TOGGLE", mono=True) + 11 if signal else 0)
    s.texte(x(role), y, t(fr, en), couleur="second", ancre=ancre, autour=True)


def dessin(s):
    controle()
    module(s)
    for p in (*range(1, 15), *range(25, 39)):
        _, y = pastille(s, p)
        if BROCHES[p][0] != "NC":
            ligne(s, p, y)
    haut = BAS + BOUT + 16
    for p in range(15, 25):
        x, _ = pastille(s, p)
        if BROCHES[p][0] != "NC":
            ligne(s, p, haut if p in (15, 24) else haut + LIGNE, coude=x)

    # la pastille 39, sous le module : neuf carrés de masse, en pointillé
    carres = [(MX + u * MM, MY + v * MM, l * MM) for u, v, l, _ in pastilles()[39]]
    s.brut("".join(f'<rect x="{x - c / 2:.2f}" y="{y - c / 2:.2f}" width="{c:.2f}" height="{c:.2f}" rx="1" fill="var(--masse)" fill-opacity="0.14"'
                   f' stroke="var(--masse)" stroke-dasharray="{style.POINTILLE}"/>' for x, y, c in carres))
    droite, milieu = max(x + c / 2 for x, _, c in carres) + 10, sum(y for _, y, _ in carres) / 9
    s.texte(droite, milieu, "39", "petit", "second", mono=True, autour=True)
    s.texte(droite + 20, milieu, "GND", "petit", "second", gras=True, mono=True, autour=True)

    s.texte(FEUILLE / 2, MY + 10.6 * MM, "ESP32-WROOM-32E", "titre", gras=True, ancre="m")
    s.texte(FEUILLE / 2, MY + 10.6 * MM + 20, "U1", couleur="second", mono=True, ancre="m")


SCHEMA = Schema("brochage", hauteur=BAS + BOUT + 16 + LIGNE + 12, dessin=dessin)
