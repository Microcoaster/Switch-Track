"""Les dix points de test, à leur place sur la carte vue de dessus, et ce qu'on doit y lire.

D'où vient chaque chose :
  nom, place, valeur de chaque point    POINTS et VALEURS, dans hardware/manuel/source/donnees.py (les tableaux du manuel)
  pastilles et sérigraphie de la carte  FlyingProbeTesting.json et Gerber_TopSilkscreenLayer.GTO, dans hardware/fabrication,
                                        lus par donnees.pastilles() et donnees.marquage()
  trous, contour, antenne               Drill_NPTH_Through.DRL, cotes de la carte, sérigraphie

Un point plein est relié à un accu, à travers 1 kΩ ; un point creux est ailleurs sur la carte. Avant de dessiner, controle() vérifie que
chaque point est bien une ouverture du vernis, sur la bonne liaison du programme de test, et qu'aucun rappel ne passe
sur un mot imprimé.
"""
import json
import sys

from moteur import BORD, DOCS, Schema, SchemaRefuse, chemin, t
from sources.fabrication import antenne, gerber, mots_imprimes, percages

sys.path.insert(0, str(DOCS.parent / "hardware" / "manuel" / "source"))
import donnees  # noqa: E402

E = 5                                   # unités par mm
XC, YC = 182, 48                        # le coin haut gauche de la carte
X = lambda v: XC + v * E
Y = lambda v: YC + (60 - v) * E
ACCUS = {n for n, *_, quoi, _, _ in donnees.POINTS if "à travers 1 kΩ" in quoi[0]}
VALEUR = {n: v for n, *_, v in donnees.POINTS}
PREMIERE = lambda n: tuple(v.split(", ")[0] for v in VALEUR[n])        # la valeur seule, sans le mot qui la suit dans le tableau
BUS = [next(l[1] for l in donnees.VALEURS["alimentation"] if l[0][0] == nom) for nom in ("`BUS` sur USB, sans accus", "`BUS` avec des accus")]

# point : (côté, chemin du rappel depuis le point en mm, valeurs à écrire, couleur)
POINTS = {
    "SYS": ("h", [(16.2, 60)], [("sortie du chargeur", "charger output")], "puissance"),
    "EN": ("h", [(26.3, 39.2), (26.3, 60)], [VALEUR["EN"]], "signal"),
    "USB": ("g", [(0, 54.35)], [VALEUR["USB"]], "puissance"),
    "B-": ("g", [(0, 19.35)], [PREMIERE("B-")], "puissance"),
    "3V3": ("g", [(15.85, 10.9), (0, 10.9)], [VALEUR["3V3"]], "puissance"),
    "GND": ("d", [(100, 48.46)], [VALEUR["GND"]], "masse"),
    "BUS": ("d", [(100, 30.6)], [(f"{BUS[0][0]} sans accus", f"{BUS[0][1]}, no cells"), (f"{BUS[1][0]} avec accus", f"{BUS[1][1]}, cells")], "puissance"),
    "MID": ("d", [(100, 21.2)], [PREMIERE("MID")], "puissance"),
    "VBAT": ("b", [(36.05, 22.95), (36.05, 8.8), (36.75, 8.8), (36.75, 0)], [VALEUR["VBAT"]], "puissance"),
    "B+": ("b", [(57.6, 20.01), (57.6, 0)], [PREMIERE("B+")], "puissance"),
}


def trajet(nom, depart):
    """Le rappel d'un point, en mm. Droit, il part à un cheveu du centre quand un mot imprimé est trop près."""
    cote, sur, *_ = POINTS[nom]
    if len(sur) == 1:
        depart = (depart[0], sur[0][1]) if cote in "gd" else (sur[0][0], depart[1])
    return [depart, *sur]


def controle(places):
    donnees.verifie()
    f = json.loads("".join(gerber("FlyingProbeTesting.json")))["pins"]
    c = {n: i for i, n in enumerate(f["fields"])}
    if places.keys() != POINTS.keys() or ACCUS != {"B+", "MID", "B-"}:
        raise SchemaRefuse("points-de-test : la liste des points a changé dans donnees.py")
    fautes = []
    for nom, _, _, net, *_ in donnees.POINTS:
        x, y = places[nom]
        vus = {r[c["NET_NAME"]] for r in f["rows"] if r[c["LAYER"]] == "T" and abs(r[c["PIN_X"]] * .0254 - x) < .05 and abs(r[c["PIN_Y"]] * .0254 - y) < .05}
        if vus != {net}:
            fautes.append(f"{nom} : liaison {vus} dans le programme de test, {net} dans donnees.py")
        pts = trajet(nom, (x, y))
        for a, b in zip(pts, pts[1:]):
            for r in mots_imprimes():
                if min(a[0], b[0]) < r[2] + .2 and max(a[0], b[0]) > r[0] - .2 and min(a[1], b[1]) < r[3] + .2 and max(a[1], b[1]) > r[1] - .2:
                    fautes.append(f"{nom} : le rappel passe sur le mot imprimé en {tuple(round(v, 1) for v in r)}")
    if fautes:
        raise SchemaRefuse("points-de-test : " + "\n  - ".join(fautes))


def carte(s):
    """La carte au trait, très pâle : elle situe, elle ne se lit pas."""
    bout, bas, haut = antenne()
    s.objet(X(bout), Y(haut), 26.3 * E, (haut - bas) * E, "surface", "bord", rayon=0, nom="antenne", controle=False)
    s.objet(X(0), Y(60), 100 * E, 60 * E, "surface", "bord", rayon=2 * E, nom="carte", controle=False)
    # le module est posé sur la carte : l'antenne passe au-dessus du bord
    s.brut(f'<path d="M{X(0) + 1:.2f} {Y(haut):.2f} H{X(bout):.2f} V{Y(bas):.2f} H{X(0) + 1:.2f}" fill="var(--surface)" stroke="var(--bord)" stroke-width="{BORD}"/>')
    chemins, aplats = donnees.marquage()
    d = [f'<g transform="translate({XC} {YC}) scale({E})"><g fill="var(--filet)">']
    for x, y, w, h, a, forme in donnees.pastilles():
        if w < 90:
            rx = min(w, h) / 2 if forme in ("O", "C") else 0.08
            d.append(f'<rect x="{x - w / 2:.2f}" y="{y - h / 2:.2f}" width="{w:.2f}" height="{h:.2f}" rx="{rx:.2f}"' + (f' transform="rotate({-a} {x:.2f} {y:.2f})"' if a % 180 else "") + "/>")
    d.append('</g><g fill="none" stroke="var(--bord)" stroke-opacity="0.62" stroke-linecap="round" stroke-linejoin="round">')
    d += [f'<path stroke-width="{w:.2f}" d="{c}"/>' for w, c in chemins.items()]
    d.append('</g><g fill="var(--bord)" fill-opacity="0.62">' + "".join(f'<path d="{a}Z"/>' for a in aplats) + "</g></g>")
    s.brut("".join(d))
    for x, y, *_, diam in percages(3):          # les quatre trous de vis, et ceux qui calent les supports d'accus
        s.brut(f'<circle cx="{X(x):.2f}" cy="{Y(y):.2f}" r="{diam / 2 * E:.2f}" fill="var(--creux)" stroke="var(--bord)" stroke-width="1"/>')


def dessin(s):
    places = {n: (x, y) for n, x, y, *_ in donnees.POINTS}
    controle(places)
    carte(s)
    for nom, (cote, _, valeurs, couleur) in POINTS.items():
        plein, valeurs = nom in ACCUS, [t(*v) for v in valeurs]
        pts = [(X(a), Y(b)) for a, b in trajet(nom, places[nom])]
        bx, by = pts[-1]
        bout = {"g": (X(-6) - 14, by), "d": (X(100) + 20, by), "h": (bx, 27), "b": (bx, Y(0) + 18)}[cote]
        # la carte s'efface autour du rappel et du point, son bord non
        court = (bx - 1.5 * (bx > X(50)) + 1.5 * (bx < X(50)), by) if cote in "gd" else (bx, by + (1.5 if cote == "h" else -1.5))
        s.brut(f'<path d="{chemin(pts[:-1] + [court], 0)}" fill="none" stroke="var(--surface)" stroke-width="2.6"/>')
        x, y = X(places[nom][0]), Y(places[nom][1])
        s.brut(f'<circle cx="{x:.2f}" cy="{y:.2f}" r="5.3" fill="var(--surface)"/>')
        s.rappel(pts[:-1] + [bout], bout=False)
        s.brut(f'<circle cx="{x:.2f}" cy="{y:.2f}" r="{4.5 if plein else 3.6}" fill="var(--{couleur if plein else "surface"})" stroke="var(--{couleur})" stroke-width="{0 if plein else 1.75}"/>')
        ex, ey = bout
        if cote in "gd":
            b = s.etiquette(ex, ey, nom, couleur, cote, plein)
            a = "d" if cote == "g" else "g"
            tx = b.x - 8 if cote == "g" else b.x2 + 8
            for i, v in enumerate(valeurs):
                s.texte(tx, ey + i * 18, v, couleur="second", ancre=a, autour=True)
        else:
            ey += -10 if cote == "h" else 10
            b = s.etiquette(ex, ey, nom, couleur, "m", plein)
            g = nom in ("SYS", "VBAT")
            s.texte(b.x - 8 if g else b.x2 + 8, ey, valeurs[0], couleur="second", ancre="d" if g else "g", autour=True)


SCHEMA = Schema("points-de-test", hauteur=Y(0) + 18 + 20 + 6, dessin=dessin)
