"""Une charge complète, de gauche à droite : état, tension d'un accu, USB et les deux autorisations.

La bande verte dit quand la charge a lieu : seulement là où IO17 et IO2 sont toutes deux à 1.

D'où vient chaque chose : le programme de la carte, src/charger.h, src/charger.cpp et src/battery.h.
  2 s d'USB stable avant tout                 USB_STEADY_MS ; tick()
  départ : chaque accu à 3,00 V ou plus       CELL_MIN_MV ; decide()
  essai de chaque blocage seul, 2,5 s chacun  TEST_MS ; tick(), état Testing ; go() : testStep_ 0 = IO17, 1 = IO2
     une fois par branchement, pas à la reprise   tested_
  mesure au repos toutes les 60 s, 1,2 s      MEASURE_EVERY_MS et REST_MS ; go() : à l'état Measuring, seule IO2 retombe
     toutes les 20 s dès 4,10 V               MEASURE_NEAR_MS, NEAR_FULL_MV
  arrêt à 4,20 V au repos                     CELL_STOP_MV ; la dernière mesure précède l'arrêt : IO2 tombe avant IO17
  reprise sous 4,15 V, 10 min après au moins  CELL_RESUME_MV, RECHARGE_GAP_MS
  12 h au plus                                TOTAL_MAX_S
Et hardware/RAPPORT_SwitchTrack_v1.0.md, « Ce qui reste, et pourquoi » : 5 à 6 h, une estimation.

controle() relit ces constantes et les deux lignes de go() à chaque rendu.

L'axe du temps n'a pas d'échelle, chaque durée est écrite ; celui des tensions est coupé sous 4,10 V. Les deux
loupes, elles, sont à l'échelle, la même pour les deux. Le nombre de mesures dessinées au-dessus est symbolique.
"""
import re

import style
from moteur import DOCS, Schema, SchemaRefuse, t

ATTENDU = {
    "charger.h": {"CELL_MIN_MV": "3000", "CELL_STOP_MV": "4200", "CELL_RESUME_MV": "4150", "TOTAL_MAX_S": "12UL * 3600", "USB_STEADY_MS": "2000",
                  "MEASURE_EVERY_MS": "60000", "MEASURE_NEAR_MS": "20000", "NEAR_FULL_MV": "4100", "TEST_MS": "2500", "RECHARGE_GAP_MS": "600000"},
    "battery.h": {"REST_MS": "1200"},
}
# Ce que chaque autorisation vaut dans chaque état : la fonction go() de charger.cpp.
IO17 = {"Charging", "Measuring", "Paused", "Waking", "Testing 0"}
IO2 = {"Charging", "Waking", "Testing 1"}


def controle():
    src, fautes = DOCS.parent / "src", []
    for fichier, valeurs in ATTENDU.items():
        lues = dict(re.findall(r"const uint\d+_t (\w+) = ([^;]+);", (src / fichier).read_text(encoding="utf-8")))
        fautes += [f"{k} vaut {lues.get(k)} dans src/{fichier}, {v} ici" for k, v in valeurs.items() if lues.get(k) != v]
    code = (src / "charger.cpp").read_text(encoding="utf-8")
    for nom, voulus in (("en1_", IO17), ("en2_", IO2)):
        m = re.search(rf"^  {nom} = (s == [^;]+);", code, re.M)
        etats = set(re.findall(r"ChargeState::(\w+)", m[1])) - {"Testing"} if m else set()
        etats |= {f"Testing {p}" for p in re.findall(r"ChargeState::Testing && testStep_ == (\d)", m[1])} if m else set()
        if etats != voulus:
            fautes.append(f"{nom} : {sorted(etats)} dans src/charger.cpp, {sorted(voulus)} ici")
    if fautes:
        raise SchemaRefuse("charge : le programme a changé\n  - " + "\n  - ".join(fautes))


# Les moments : début du dessin, USB branché, essai de IO17, essai de IO2, charge, arrêt, reprise, arrêt, fin.
X0, BRANCHE, ESSAI1, ESSAI2, DEPART, PLEIN, REPRISE, PLEIN2, FIN = 104, 150, 224, 298, 372, 620, 722, 800, 876
ETAT = 26                                       # la bande des états, 28 de haut
V420, V415, V410, V300, V0 = 86, 114, 142, 240, 220
RANGS = {"USB": 268, "IO17": 308, "IO2": 348}   # le niveau 1 ; le niveau 0 est CRENEAU plus bas
CRENEAU = 22
BASDEZONE = RANGS["IO2"] + CRENEAU + 10
MESURE = 4                                      # la largeur dessinée d'une mesure, dans la vue d'ensemble
ZONE = 0.08                                     # la teinte de ce qui charge
LOUPE = 426                                     # haut des deux loupes
SECONDE = 7.4                                   # unités par seconde dans les loupes


def courbe(p):
    """Un arc de Bézier : son tracé, et l'abscisse où il coupe une ordonnée."""
    (x0, y0), (x1, y1), (x2, y2), (x3, y3) = p
    point = lambda u: tuple((1 - u) ** 3 * a + 3 * (1 - u) ** 2 * u * b + 3 * (1 - u) * u * u * c + u ** 3 * d
                            for a, b, c, d in ((x0, x1, x2, x3), (y0, y1, y2, y3)))

    def coupe(y):
        return min((point(i / 2000) for i in range(2001)), key=lambda q: abs(q[1] - y))[0]
    return f"M{x0} {y0} C{x1} {y1} {x2} {y2} {x3} {y3}", coupe


def trace(s, haut, bas, debut, fin, fronts, couleur, niveau=0):
    """Un signal tout ou rien : il change de niveau à chaque front."""
    y = {0: bas, 1: haut}
    d = f"M{style.n(debut)} {y[niveau]}"
    for x in fronts:
        niveau = 1 - niveau
        d += f" H{style.n(x)} V{y[niveau]}"
    s.brut(f'<path d="{d} H{style.n(fin)}" fill="none" stroke="var(--{couleur})" stroke-width="{style.LIAISON}" stroke-linejoin="round"/>')


def rang(s, nom, haut, couleur):
    """Le nom d'un signal et ses deux niveaux."""
    s.etiquette(2, haut + CRENEAU / 2, nom, couleur)
    for y, v in ((haut, "1"), (haut + CRENEAU, "0")):
        s.texte(X0 - 12, y, v, "petit", "second", mono=True, ancre="d", autour=True)


def dessin(s):
    controle()
    v = lambda fr: t(fr, fr.replace(",", "."))

    # Les durées, au-dessus des états
    for a, b, mot in ((BRANCHE, ESSAI1, v("2 s")), (ESSAI1, ESSAI2, v("2,5 s")), (ESSAI2, DEPART, v("2,5 s")),
                      (DEPART, PLEIN, t("5 à 6 h · 12 h max", "5 to 6 h · 12 h max")), (PLEIN, REPRISE, "≥ 10 min")):
        s.cote((a, ETAT), (b, ETAT), mot, -16)

    # Les états ; la charge en cours descend sur toute la hauteur
    cours, arret = t("en cours", "charging"), t("arrêtée", "stopped")
    for a, b, mot, actif in ((X0, ESSAI1, t("bloquée", "blocked"), 0), (ESSAI1, DEPART, t("essai", "test"), 0), (DEPART, PLEIN, cours, 1),
                             (PLEIN, REPRISE, arret, 0), (REPRISE, PLEIN2, cours, 1), (PLEIN2, FIN, arret, 0)):
        if actif:
            s.aplat(a, ETAT + 28, b - a, BASDEZONE - ETAT - 28, "charge", ZONE)
        s.aplat(a + 1, ETAT, b - a - 2, 28, "charge" if actif else "creux", 0.16 if actif else 1, style.RAYON_PETIT)
        s.texte((a + b) / 2, ETAT + 14, mot, couleur="charge" if actif else "second", gras=True, ancre="m", autour=True)
    for x in (BRANCHE, ESSAI1, ESSAI2, DEPART, PLEIN, REPRISE, PLEIN2):
        s.filet(x, ETAT + 28, x, BASDEZONE)

    # La tension d'un accu, au repos
    s.texte(2, V420, t("Accu", "Cell"), gras=True, autour=True)
    for y, mot in ((V420, "4,20 V"), (V415, "4,15 V"), (V410, "4,10 V"), (V300, "3,00 V")):
        s.texte(X0 - 12, y, v(mot), couleur="second", ancre="d", autour=True)
        s.filet(X0, y, FIN, y, tirets=True, couleur="bord", epaisseur=0.75)
    s.texte(2, (V420 + V415) / 2, t("au repos", "at rest"), "petit", "second", autour=True)
    s.filet(X0, V420 - 10, X0, 180, couleur="bord")
    s.filet(X0, 186, X0, V300, couleur="bord")
    # l'axe est coupé : son échelle n'est pas continue
    s.brut("".join(f'<path d="M{X0 - 5} {y + 3} l10 -6" stroke="var(--second)" stroke-width="{style.FILET}"/>' for y in (180, 186)))
    monte, coupe = courbe(((DEPART, V0), (DEPART + 48, V0 - 44), (DEPART + 180, V420 + 20), (PLEIN, V420)))
    arcs = ((f"M{X0} {V0} H{DEPART}", 0), (monte, 1),
            (courbe(((PLEIN, V420), (PLEIN + 18, V420 + 18), (REPRISE - 40, V415 - 4), (REPRISE, V415)))[0], 0),
            (courbe(((REPRISE, V415), (REPRISE + 20, V415 - 14), (PLEIN2 - 30, V420 + 4), (PLEIN2, V420)))[0], 1),
            (courbe(((PLEIN2, V420), (PLEIN2 + 14, V420 + 13), (FIN - 34, V420 + 18), (FIN, V420 + 20)))[0], 0))
    for d, actif in arcs:
        s.brut(f'<path d="{d}" fill="none" stroke="var(--{"charge" if actif else "second"})" stroke-width="{2 * style.LIAISON}" stroke-linejoin="round"/>')
    for x, y in ((ESSAI1, V0), (DEPART, V0), (PLEIN, V420), (REPRISE, V415), (PLEIN2, V420)):
        s.brut(f'<circle cx="{x}" cy="{y}" r="4.5" fill="var(--encre)"/>')

    # L'USB et les deux autorisations
    pres, mesures = coupe(V410), [DEPART + 30]
    while mesures[-1] < PLEIN - 19:             # la première mesure à 4,10 V rend les suivantes trois fois plus proches
        mesures.append(mesures[-1] + (30 if mesures[-1] < pres else 10))
    reprises = [REPRISE + 10 * i for i in range(1, 7)]
    creux = lambda l: [f for x in l for f in (x, x + MESURE)]
    for nom, couleur, fronts in (
            ("USB", "puissance", [BRANCHE]),
            ("IO17", "charge", [ESSAI1, ESSAI2, DEPART, PLEIN, REPRISE, PLEIN2]),
            ("IO2", "charge", [ESSAI2, *creux(mesures), PLEIN - MESURE, REPRISE, *creux(reprises), PLEIN2 - MESURE])):
        rang(s, nom, RANGS[nom], couleur)
        trace(s, RANGS[nom], RANGS[nom] + CRENEAU, X0, FIN, fronts, couleur)

    # Les deux loupes : une période avant 4,10 V, une période après
    ecart = 16
    marge = (FIN - X0 - ecart - (62.4 + 22.4) * SECONDE) / 4      # de part et d'autre d'une période
    haut17, haut2 = LOUPE + 38, LOUPE + 72
    bas = haut2 + 18 + 32
    x = X0
    for duree, titre, (a, b) in ((60, v("< 4,10 V"), (mesures[0], mesures[1])), (20, v("≥ 4,10 V"), (mesures[-3], mesures[-2]))):
        l = (duree + 2.4) * SECONDE + 2 * marge
        y0, y1 = RANGS["IO17"] - 7, BASDEZONE - 3
        a, b = a - 3, b + MESURE + 3
        s.brut(f'<path d="M{style.n(a)} {y1} L{style.n(b)} {y1} L{style.n(x + l - 4)} {LOUPE} L{style.n(x + 4)} {LOUPE} Z" fill="var(--second)" fill-opacity="0.12"/>')
        s.brut(f'<rect x="{style.n(a)}" y="{y0}" width="{style.n(b - a)}" height="{y1 - y0}" rx="3" fill="none" stroke="var(--second)" stroke-width="{style.BORD}"/>')
        s.objet(x, LOUPE, l, bas - LOUPE, nom=titre, ombre=False)
        s.texte(x + l / 2, LOUPE + 21, titre, gras=True, ancre="m")
        m1 = x + marge
        m2 = m1 + (1.2 + duree) * SECONDE
        p = 1.2 * SECONDE
        for u, w in ((x + 1, m1), (m1 + p, m2), (m2 + p, x + l - 1)):
            s.aplat(u, haut17 - 6, w - u, haut2 + 18 - haut17 + 12, "charge", ZONE)
        s.cote((m1 + p, haut2), (m2, haut2), f"{duree} s", 11)
        s.cote((m1, haut2 + 18), (m1 + p, haut2 + 18), t("mesure 1,2 s", "reading 1.2 s"), 16)
        trace(s, haut17, haut17 + 18, x + 1, x + l - 1, [], "charge", 1)
        trace(s, haut2, haut2 + 18, x + 1, x + l - 1, [m1, m1 + p, m2, m2 + p], "charge", 1)
        x += l + ecart
    for nom, y in (("IO17", haut17 + 9), ("IO2", haut2 + 9)):
        s.etiquette(2, y, nom, "charge")


SCHEMA = Schema("charge", hauteur=LOUPE + 126, dessin=dessin)
