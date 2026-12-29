"""Lit les fichiers de fabrication de la carte v1.0 : les schémas y prennent leurs cotes.

Tout est en millimètres, dans le repère de ces fichiers : origine au coin bas gauche de la
carte vue de dessus, prises en haut (y = 60), voyants en bas (y = 0).
"""
import csv
import io
import json
import re
import zipfile
from functools import cache
from pathlib import Path

ICI = Path(__file__).resolve().parent
FAB = ICI.parents[3] / "hardware" / "fabrication_v1"
MARGE = 0.254           # le cadre des couches déborde le contour d'une largeur de trait


@cache
def placement():
    """Repère -> (x, y, face, x de la broche 1, y de la broche 1), d'après le fichier de placement."""
    texte = (FAB / "CPL_SwitchTrack_v1.0.csv").read_text(encoding="utf-16")
    mm = lambda v: float(v.removesuffix("mm"))
    return {r["Designator"]: (mm(r["Mid X"]), mm(r["Mid Y"]), r["Layer"], mm(r["Pad X"]), mm(r["Pad Y"]))
            for r in csv.DictReader(io.StringIO(texte), delimiter="\t")}


@cache
def liaisons(repere):
    """Broche -> signal, pour un composant de la netlist."""
    net = json.loads((FAB / "Netlist_SwitchTrack_v1.0.net").read_text(encoding="utf-8"))
    for c in net["components"].values():
        if c["props"]["Designator"] == repere:
            return {n: b["net"] for n, b in c["pinInfoMap"].items()}
    raise KeyError(repere)


@cache
def gerber(nom):
    with zipfile.ZipFile(FAB / "Gerber_SwitchTrack_v1.0.zip") as z:
        return z.read(nom).decode("utf-8", "replace").splitlines()


@cache
def percages(plus_de=0.0):
    """Tous les trous, métallisés ou non : [(x1, y1, x2, y2, diamètre)]. Un trou rond a ses deux
    bouts confondus, un trou oblong non. Les traversées font 0,3 mm."""
    trous, n = set(), r"(-?[\d.]+)"
    for f in ("Drill_PTH_Through.DRL", "Drill_PTH_Through_Via.DRL", "Drill_NPTH_Through.DRL"):
        outils, d = {}, 0
        for l in gerber(f):
            if m := re.match(r"T(\d+)C([\d.]+)", l):
                outils[m[1]] = float(m[2])
            elif m := re.match(r"T(\d+)$", l):
                d = outils[m[1]]
            elif m := re.match(rf"X{n}Y{n}(?:G85X{n}Y{n})?$", l):
                x, y = float(m[1]), float(m[2])
                trous.add((x, y, float(m[3] or x), float(m[4] or y), d))
    return sorted(t for t in trous if t[4] > plus_de)


def perce(dessin, trous, k, jeu=0.0):
    """Vide ces trous dans une image en gris dont le coin haut gauche est (-MARGE, 60 + MARGE)."""
    for x1, y1, x2, y2, d in trous:
        a, b, r = ((x1 + MARGE) * k, (60 + MARGE - y1) * k), ((x2 + MARGE) * k, (60 + MARGE - y2) * k), (d / 2 + jeu) * k
        if a != b:
            dessin.line((*a, *b), fill=0, width=round(2 * r))
        for x, y in (a, b):
            dessin.ellipse((x - r, y - r, x + r, y + r), fill=0)


@cache
def traits(nom):
    """Les traits d'une couche dessinée au trait : [(x1, y1, x2, y2, largeur, rubrique)]."""
    x = y = 0.0
    largeurs, outil, rubrique, suite = {}, None, "", []
    for l in gerber(nom):
        l = l.strip()
        if l.startswith("G04"):
            rubrique = l[4:].rstrip("*")
        elif m := re.match(r"%ADD(\d+)C,([\d.]+)", l):
            largeurs[m[1]] = float(m[2])
        elif m := re.match(r"(?:G54)?D([1-9]\d+)\*", l):
            outil = m[1]
        elif m := re.match(r"(?:G0?[123])?(?:X(-?\d+))?(?:Y(-?\d+))?(?:I-?\d+)?(?:J-?\d+)?D0([123])\*", l):
            a, b = x, y
            x, y = int(m[1]) / 1e5 if m[1] else x, int(m[2]) / 1e5 if m[2] else y
            if m[3] == "1":
                suite.append((a, b, x, y, largeurs.get(outil, 0), rubrique))
    return suite


@cache
def contour():
    """La carte : (x0, y0, x1, y1)."""
    t = traits("Gerber_BoardOutlineLayer.GKO")
    xs, ys = [v for s in t for v in (s[0], s[2])], [v for s in t for v in (s[1], s[3])]
    return min(xs), min(ys), max(xs), max(ys)


def _paquets(segments, ecart):
    """Regroupe des traits voisins ; rend le rectangle de chaque paquet."""
    r = [[min(a, c) - w / 2, min(b, d) - w / 2, max(a, c) + w / 2, max(b, d) + w / 2] for a, b, c, d, w, _ in segments]
    fini = False
    while not fini:
        fini, reste = True, []
        for q in r:
            for p in reste:
                if q[0] - ecart < p[2] and p[0] - ecart < q[2] and q[1] - ecart / 3 < p[3] and p[1] - ecart / 3 < q[3]:
                    p[:] = min(p[0], q[0]), min(p[1], q[1]), max(p[2], q[2]), max(p[3], q[3])
                    fini = False
                    break
            else:
                reste.append(q)
        r = reste
    return [tuple(q) for q in r]


@cache
def mots_imprimes():
    """Le rectangle de chaque mot imprimé sur le dessus de la carte."""
    return _paquets([s for s in traits("Gerber_TopSilkscreenLayer.GTO") if s[5] == "Text Start"], 0.9)


@cache
def antenne():
    """Le contour du module ESP32 imprimé sur la carte : (x du bout de l'antenne, y bas, y haut)."""
    s = [t for t in traits("Gerber_TopSilkscreenLayer.GTO") if min(t[0], t[2]) < -1]
    return min(min(t[0], t[2]) for t in s), min(min(t[1], t[3]) for t in s), max(max(t[1], t[3]) for t in s)
