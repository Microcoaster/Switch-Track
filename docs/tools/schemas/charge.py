"""Une charge complète, de gauche à droite.

Ce que la carte garantit seule : sans programme, IO17 et IO2 sont à 0 et rien ne
charge. Le reste est la règle donnée au firmware ; le programme de
src/ ne commande pas la charge.

D'où vient chaque valeur : hardware/RAPPORT_SwitchTrack_v1.0.md
  bloquée par défaut, il faut IO17 et IO2 à 1   §3, huitième et dixième passes
  mesure accu par accu, 3,00 V ou plus         « Ce que le logiciel devra respecter »
  arrêt à 4,20 V au repos, reprise sous 4,15   même liste ; 12 h au total, même liste
  5 à 6 h                                      « Ce qui reste, et pourquoi »
  à l'arrêt, les deux commandes à 0            chargeOff(), hardware/tests/SwitchTrack_test
L'échelle des tensions est dilatée entre 4,15 et 4,20 V, et l'axe du temps n'a
pas d'échelle : la coupure de l'axe le montre. Aucune phrase dans l'image : le
déroulement est expliqué dans la légende, sous elle.
"""
from moteur import Schema, t

# Début de chacun des cinq moments, puis la fin ; PLEIN : fin de la recharge d'appoint.
X = (118, 256, 398, 700, 844, 1011)
PLEIN = 932


def dessin(s):
    ETAT, USB, A1, A2 = 1, 50, 88, 126
    V420, V415, V300 = 176, 202, 276
    for x in X[1:5]:
        s.filet(x, 29 if x == X[1] else 1, x, V300)

    # L'état de la charge
    s.texte(1, ETAT + 14, "Charge", autour=True)
    etats = ((X[0], X[2], t("bloquée", "blocked"), 0), (X[2], X[3], t("en cours", "running"), 1), (X[3], X[4], t("arrêtée", "stopped"), 0),
             (X[4], PLEIN, t("en cours", "running"), 1), (PLEIN, X[5], t("arrêtée", "stopped"), 0))
    for a, b, etat, actif in etats:
        s.aplat(a, ETAT, b - a, 28, "charge" if actif else "second", 1 if actif else 0.15)
        s.texte((a + b) / 2, ETAT + 14, etat, couleur="fond" if actif else "encre", gras=bool(actif), ancre="m", autour=True)

    # Le câble et les deux autorisations : bas = 0, haut = 1
    marche = lambda y, *x: f"M{X[0]} {y + 20}" + "".join(f" H{a} V{y if i % 2 == 0 else y + 20}" for i, a in enumerate(x)) + f" H{X[5]}"
    for y, nom, couleur, sauts in ((USB, "USB", "puissance", X[1:2]), (A1, "`IO17`", "signal", (*X[2:5], PLEIN)), (A2, "`IO2`", "signal", (*X[2:5], PLEIN))):
        s.texte(1, y + 10, nom, autour=True)
        s.texte(X[0] - 12, y + 1, "1", couleur="second", mono=True, ancre="d", autour=True)
        s.texte(X[0] - 12, y + 19, "0", couleur="second", mono=True, ancre="d", autour=True)
        s.brut(f'<path d="{marche(y, *sauts)}" fill="none" stroke="var(--{couleur})" stroke-width="2"/>')

    # La tension d'un accu
    s.texte(1, V420, t("Accu", "Cell"), autour=True)
    for y, v in ((V420, t("4,20 V", "4.20 V")), (V415, t("4,15 V", "4.15 V")), (V300, t("3,00 V", "3.00 V"))):
        s.texte(X[0] - 12, y, v, couleur="second", ancre="d", autour=True)
        s.filet(X[0], y, X[5], y, tirets=True)
    y0, coupe = 254, 226
    s.filet(X[0], V420, X[0], coupe)
    s.filet(X[0], coupe + 6, X[0], V300)
    s.brut("".join(f'<path d="M{X[0] - 5} {y + 3} L{X[0] + 5} {y - 3}" stroke="var(--second)"/>' for y in (coupe, coupe + 6)))
    s.brut(f'<path d="M{X[0]} {y0} H{X[2]} C{X[2] + 60} {y0 - 32} {X[3] - 150} {V420} {X[3]} {V420}'
           f' C{X[3] + 50} {V420} {X[4] - 60} {V415 - 8} {X[4]} {V415}'
           f' C{X[4] + 26} {V415 - 16} {PLEIN - 36} {V420} {PLEIN} {V420} C{PLEIN + 30} {V420} {PLEIN + 50} {V420 + 3} {X[5]} {V420 + 9}"'
           f' fill="none" stroke="var(--encre)" stroke-width="2"/>')
    m = (X[1] + X[2]) / 2
    for x, y in ((m, y0), (X[3], V420), (X[4], V415)):
        s.brut(f'<circle cx="{x}" cy="{y}" r="4" fill="var(--encre)"/>')
    s.texte(m, y0 - 12, t("mesure", "reading"), couleur="second", ancre="m")
    s.cote((X[2], V300), (X[3], V300), t("5 à 6 h", "5 to 6 h"), decalage=16)
    s.texte(X[5], V300 + 20, t("temps →", "time →"), couleur="second", ancre="d", autour=True)


SCHEMA = Schema("charge", hauteur=316, dessin=dessin)
