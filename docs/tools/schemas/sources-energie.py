"""Ce que chaque source permet : le courant que la carte prend à l'USB, et la tension moyenne du vérin.

Une ligne par source. À gauche, le courant annoncé par la prise (contour) et celui que la carte lui prend au plus (plein).
À droite, la tension moyenne du vérin, avec des accus bons puis sans accus.

D'où vient chaque valeur, relue à chaque rendu par controle() :
  résistances de la limite USB          hardware/fabrication/Netlist_SwitchTrack_v1.0.net : R101, R161, R162, R163
  courant pris = 1 110 / résistance     notice du BQ25886, K_ILIM typique ; valeur calculée, garantie par TI jusqu'à 1,5 A seulement
  6 V, 5 V, 4 V, refusé                 src/supply.h : LIMIT_BATTERY_MV, LIMIT_STRONG_MV, LIMIT_MEDIUM_MV et driveLimitMv()
"""
import json
import re

import style
from moteur import DOCS, Schema, SchemaRefuse, t

K_ILIM = 1110                                       # A x ohm
OHMS = {"R101": "2.2kΩ", "R161": "1kΩ", "R162": "330Ω", "R163": "1kΩ"}
VOLTS = {"LIMIT_BATTERY_MV": 6000, "LIMIT_STRONG_MV": 5000, "LIMIT_MEDIUM_MV": 4000}
PRIS = {3: 2.45, 1.5: 1.34, 0.5: 0.5}               # courant pris, arrondi, par courant annoncé

NOMS, X_A, X_ACCUS, X_SANS = 14, 178, 500, 706      # les quatre colonnes
AMPERE, VOLT = 76, 17                               # unités par ampère, par volt
HAUT, PAS, BARRE = 60, 50, 20


def controle():
    net = json.loads((DOCS.parent / "hardware/fabrication/Netlist_SwitchTrack_v1.0.net").read_text(encoding="utf-8"))
    pieces = {c["props"].get("Designator"): c["props"].get("Name") for c in net["components"].values()}
    fautes = [f"{r} vaut {pieces.get(r)} dans la netlist, {v} ici" for r, v in OHMS.items() if pieces.get(r) != v]
    r = lambda *branches: 1 / sum(1 / b for b in branches)
    for annonce, ohms in ((0.5, 2200), (1.5, r(2200, 1330)), (3, r(2200, 1330, 1000))):
        if abs(K_ILIM / ohms - PRIS[annonce]) > .01:
            fautes.append(f"prise de {annonce} A : {K_ILIM / ohms:.2f} A calculés, {PRIS[annonce]} ici")
    source = (DOCS.parent / "src/supply.h").read_text(encoding="utf-8")
    lues = {k: int(v) for k, v in re.findall(r"(LIMIT_\w+_MV) = (\d+);", source)}
    if lues != VOLTS:
        fautes.append(f"tensions du vérin : {lues} dans src/supply.h, {VOLTS} ici")
    if fautes:
        raise SchemaRefuse("sources-energie : la carte ou le programme a changé\n  - " + "\n  - ".join(fautes))


def dessin(s):
    controle()
    virgule = lambda v: t(f"{v:g}".replace(".", ","), f"{v:g}")
    for x, mot in ((X_A, t("Limite de courant USB", "USB current limit")), (X_ACCUS, t("Vérin, avec des accus", "Actuator, with cells")),
                   (X_SANS, t("Vérin, sans accus", "Actuator, without cells"))):
        s.texte(x, 24, mot, gras=True)
    s.filet(NOMS, 38, 866, 38)
    for i, (annonce, sans) in enumerate(((3, 5), (1.5, 4), (0.5, 0), (0, None))):
        y = HAUT + i * PAS + BARRE / 2
        if i:
            s.filet(NOMS, y - PAS / 2, 866, y - PAS / 2)
        nom = t(f"Prise de {virgule(annonce)} A", f"{virgule(annonce)} A port") if annonce else t("Sans USB", "No USB")
        s.texte(NOMS, y, nom, "titre", gras=True, autour=True)

        def barre(x, longueur, couleur, mot, plein=None):
            """Une barre, et sa valeur juste après."""
            s.objet(x, y - BARRE / 2, longueur, BARRE, "creux", "bord", 3, ombre=False, nom=f"{nom} {mot}", epaisseur=1)
            if plein:
                s.aplat(x, y - BARRE / 2, plein, BARRE, couleur, 1, 3)
            s.texte(x + longueur + 10, y, mot, autour=True)
        if annonce:
            barre(X_A, annonce * AMPERE, "puissance", f"{virgule(PRIS[annonce])} A", PRIS[annonce] * AMPERE)
        else:
            s.texte(X_A, y, "0 A", couleur="second", autour=True)
        barre(X_ACCUS, 6 * VOLT, "vérin", "6 V", 6 * VOLT)
        if sans:
            barre(X_SANS, 6 * VOLT, "vérin", f"{sans} V", sans * VOLT)
        else:
            s.texte(X_SANS, y, t("mouvement refusé", "move refused") if annonce else t("carte éteinte", "board off"), couleur="second", autour=True)


SCHEMA = Schema("sources-energie", hauteur=HAUT + 4 * PAS - 18, dessin=dessin)
