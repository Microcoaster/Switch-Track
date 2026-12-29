"""Une charge complète, de gauche à droite.

Ce que la carte garantit seule : sans programme, IO17 et IO2 sont à 0 et rien ne
charge. Le reste est la règle que le firmware devra suivre ; au 29/12/2026, le
dossier src/ ne contient encore aucun code de charge.

D'où vient chaque valeur : hardware/RAPPORT_SwitchTrack_v1.0.md
  bloqué par défaut, il faut IO17 et IO2 à 1   §3, huitième et dixième passes
  mesure accu par accu, 3,00 V ou plus         « Ce que le logiciel devra respecter »
  arrêt à 4,20 V au repos, reprise sous 4,15   même liste ; 12 h au total, même liste
  5 à 6 h                                      « Ce qui reste, et pourquoi »
  à l'arrêt, les deux commandes à 0            chargeOff(), hardware/tests/SwitchTrack_test
L'échelle des tensions est dilatée entre 4,15 et 4,20 V, et l'axe du temps n'a
pas d'échelle : la coupure de l'axe le montre.
"""
from moteur import Schema, t

# Début de chacun des cinq moments, puis la fin ; PLEIN : fin de la recharge d'appoint.
X = (118, 286, 460, 710, 860, 1011)
PLEIN = 960


def dessin(s):
    moments = (
        (t("Par défaut", "By default"), "second", t("bloquée", "blocked"),
         t(("Sans ordre du programme,", "rien ne charge."), ("Unless the program asks,", "nothing charges."))),
        (t("Câble branché", "Cable plugged in"), "second", t("bloquée", "blocked"),
         t(("Le programme mesure les", "accus : 3,00 V ou plus ?"), ("The program measures the", "cells: 3.00 V or more?"))),
        (t("Charge", "Charging"), "charge", t("en cours", "running"),
         t(("Les deux autorisations sont données.", "5 à 6 h, jamais plus de 12 h."), ("Both permissions are given.", "5 to 6 h, never more than 12 h."))),
        (t("Accus pleins", "Cells full"), "second", t("arrêtée", "stopped"),
         t(("4,20 V au repos :", "la charge s’arrête."), ("4.20 V at rest:", "charging stops."))),
        (t("Appoint", "Top-up"), "charge", "",
         t(("Sous 4,15 V,", "la charge reprend."), ("Below 4.15 V,", "charging resumes."))),
    )
    CHG, A1, A2 = 66, 118, 152
    V420, V415, V300 = 228, 254, 328
    for x in X[1:5]:
        s.filet(x, 1, x, V300)

    # Les cinq moments, et ce que fait la charge à chacun
    s.texte(1, CHG + 14, "Charge", autour=True)
    for i, (titre, teinte, etat, texte) in enumerate(moments):
        s.texte(X[i] + 12, 13, titre, 14, gras=True)
        s.lignes(X[i] + 12, 32, texte, couleur="second")
        fin, actif = (PLEIN if i == 4 else X[i + 1]), teinte == "charge"
        s.aplat(X[i], CHG, fin - X[i], 28, teinte, 1 if actif else 0.15)
        if etat:
            s.texte((X[i] + fin) / 2, CHG + 14, etat, couleur="fond" if actif else "encre", gras=actif, ancre="m", autour=True)
    s.aplat(PLEIN, CHG, X[5] - PLEIN, 28, "second", 0.15)

    # Les deux autorisations : bas = 0, haut = 1
    for y, nom, broche in ((A1, t("Autorisation 1", "Permission 1"), "IO17"), (A2, t("Autorisation 2", "Permission 2"), "IO2")):
        s.texte(1, y + 10, nom, autour=True)
        s.brut(f'<path d="M{X[0]} {y + 18} H{X[2]} V{y} H{X[3]} V{y + 18} H{X[4]} V{y} H{PLEIN} V{y + 18} H{X[5]}"'
               f' fill="none" stroke="var(--signal)" stroke-width="2"/>')
        s.texte(X[0] + 12, y + 6, t(f"`{broche}` à 0", f"`{broche}` at 0"), couleur="signal", autour=True)
        s.texte(X[2] + 12, y + 11, t(f"`{broche}` à 1", f"`{broche}` at 1"), couleur="signal", autour=True)

    # La tension de chaque accu
    s.texte(1, V420 - 20, t("Tension d’un accu", "Cell voltage"))
    for y, v in ((V420, t("arrêt 4,20 V", "stop 4.20 V")), (V415, t("reprise 4,15 V", "resume 4.15 V")),
                 (V300, t("minimum 3,00 V", "minimum 3.00 V"))):
        s.texte(X[0] - 12, y, v, couleur="second", ancre="d", autour=True)
        s.filet(X[0], y, X[5], y, tirets=True)
    y0 = 304
    s.filet(X[0], V420, X[0], 276)
    s.filet(X[0], 282, X[0], V300)
    s.brut("".join(f'<path d="M{X[0] - 5} {y + 3} L{X[0] + 5} {y - 3}" stroke="var(--second)"/>' for y in (276, 282)))
    s.brut(f'<path d="M{X[0]} {y0} H{X[2]} C{X[2] + 50} {y0 - 30} {X[3] - 130} {V420} {X[3]} {V420}'
           f' C{X[3] + 50} {V420} {X[4] - 60} {V415 - 8} {X[4]} {V415}'
           f' C{X[4] + 30} {V415 - 16} {PLEIN - 40} {V420} {PLEIN} {V420} C{PLEIN + 20} {V420} {PLEIN + 30} {V420 + 1} {X[5]} {V420 + 5}"'
           f' fill="none" stroke="var(--encre)" stroke-width="2"/>')
    for x, y in (((X[1] + X[2]) / 2, y0), (X[3], V420), (X[4], V415)):
        s.brut(f'<circle cx="{x}" cy="{y}" r="4" fill="var(--encre)"/>')
    s.texte((X[1] + X[2]) / 2, y0 - 12, t("mesure", "reading"), couleur="second", ancre="m")


SCHEMA = Schema("charge", hauteur=336, dessin=dessin)
