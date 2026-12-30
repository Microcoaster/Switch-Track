"""Le support imprimé de la carte, coté : vu de dessus, de face, du bout droit, et en perspective.

Toutes les cotes sont en millimètres et viennent de la fonction support() de tools/pupitre/maquette.js, la maquette 3D.
Le repère est celui de la carte : x et y depuis son coin avant gauche, z = 0 sur son dessus. controle() relit
maquette.js à chaque rendu et refuse le schéma si une seule de ces cotes n'y est plus. Les trous de 3,2 mm de la
carte, au pas de 92 x 53, sont relus dans Drill_NPTH_Through.DRL.

Les vues sont alignées : la vue de face sous la vue de dessus, le bout droit à sa droite, rabattu vers l'extérieur.
"""
import math
import re

import style
from moteur import DOCS, FEUILLE, Schema, SchemaRefuse, t
from sources.fabrication import contour, percages

ORIGINE = 179.3, 367.05, 45.8           # CARTE, dans maquette.js : le coin avant gauche de la carte dans le module
PLATEAU = [(-2.6, -3), (91, -3), (91, -.4), (103.2, -.4), (103.2, 60.8), (91, 60.8), (91, 63), (-2.6, 63)]
OUVERTURE = [(8, 3.2), (8, 58.8), (91.6, 58.8), (91.6, 52.7), (100.2, 52.7), (100.2, 6.7), (91.6, 6.7), (91.6, 3.2)]
DESSUS, EPAISSEUR = -1.86, 3
BAS = DESSUS - EPAISSEUR
REBORD = [(-2.6, 91, -3, -.4), (-2.6, -.4, -3, 63), (-2.6, 24, 60.4, 63)]   # x0, x1, y0, y1
HAUT_REBORD = -.15
POUTRE = 63 - ORIGINE[2]                # le dessous des traverses du châssis
SEMELLE, PROFONDEUR = 1.8, 5.8          # épaisseur et profondeur d'une semelle
EQUERRE = 6, 13, 2                      # saillie, hauteur, épaisseur


def patte(x0, x1, y0, y1, vers, large):
    a, b, c, d = x0 - ORIGINE[0], x1 - ORIGINE[0], y0 - ORIGINE[1], y1 - ORIGINE[1]
    m = (a + b) / 2
    s0 = c if vers < 0 else d - PROFONDEUR
    return dict(x0=a, x1=b, y0=c, y1=d, vers=vers, large=large, s0=s0, s1=s0 + PROFONDEUR, a=a if large else m - 4.6, b=b if large else m + 4.6,
                vis=[(x, s0 + 2.9 - (vers * .8 if large else 0)) for x in ((a + 3.4, b - 3.4) if large else (m - 3.1, m + 3.1))])


PATTES = {"avant": patte(184.5, 198.5, 361.9, 364.5, -1, True), "arrière": patte(184.5, 198.5, 429.6, 432.2, 1, True),
          "fine": patte(241.7, 244.9, 361.9, 364.5, -1, False)}

E = 4.6                                 # unités par mm
X0, Y0 = 78, 58                         # la gauche du plateau, le haut de la vue de dessus
AVANT, ARRIERE = PATTES["avant"]["y0"] - EQUERRE[0], PATTES["arrière"]["y1"] + EQUERRE[0]
X = lambda v: X0 + (v + 2.6) * E
Y = lambda v: Y0 + (ARRIERE - v) * E
YF = Y(AVANT) + 62                      # la ligne des traverses, vue de face
Z = lambda v: YF + (POUTRE - v) * E
XS = X(103.2) + 104                     # la même, vue du bout droit
S = lambda v: XS + (POUTRE - v) * E


def controle():
    js = (DOCS.parent / "tools/pupitre/maquette.js").read_text(encoding="utf-8")
    corps = re.sub(r"\s+", "", js[js.index("function support()"):js.index("// ───────────── les fils")])
    points = lambda l: "[" + ",".join("[" + ",".join(style.n(v).replace("0.", ".") if abs(v) < 1 and v else style.n(v) for v in p) + "]" for p in l) + "]"
    voulu = {
        "le contour du plateau": points(PLATEAU), "son ouverture": points(OUVERTURE), "son rebord": points(REBORD),
        "ses hauteurs": f"DESSOUS={DESSUS},EP={EPAISSEUR},", "le haut du rebord": "DESSOUS-.3,-.15)", "le dessous des traverses": "HAUT=63;",
        "la patte avant": "{x0:184.5,x1:198.5,y0:361.9,y1:364.5,vers:-1,large:true}", "la patte arrière": "{x0:184.5,x1:198.5,y0:429.6,y1:432.2,vers:1,large:true}",
        "la patte fine": "{x0:241.7,x1:244.9,y0:361.9,y1:364.5,vers:-1,large:false}",
        "les semelles": "xm-4.6,b=large?x1:xm+4.6,s0=vers<0?y0:y1-5.8,s1=s0+5.8", "leur épaisseur": "HAUT-1.8,HAUT",
        "les vis": "x0+3.4,x1-3.4]:[xm-3.1,xm+3.1]", "les équerres": "[[e+.2,0],[e+.2,13],[e-6,0]]", "leur épaisseur, ": "[x0,x1-2]",
    }
    fautes = [f"{quoi} : « {v} » n'est plus dans maquette.js" for quoi, v in voulu.items() if v not in corps]
    if f"CARTE=[{','.join(map(str, ORIGINE))}]" not in js.replace(" ", ""):
        fautes.append("la place de la carte dans le module a changé")
    trous = {(round(x, 2), round(y, 2)) for x, y, *_, d in percages(3.1) if abs(d - 3.2) < .05}
    if not {(4, 3.5), (96, 3.5), (4, 56.5), (96, 56.5)} <= trous or [round(v) for v in contour()] != [0, 0, 100, 60]:
        fautes.append(f"les trous de vis ou le contour de la carte ont changé : {sorted(trous)}")
    if fautes:
        raise SchemaRefuse("support : " + "\n  - ".join(fautes))


# ------------------------------------------------------------------- tracés ---
def forme(s, points, fond="creux", trait="second", epaisseur=style.BORD, trou=()):
    d = "".join("M" + " L".join(f"{style.n(a)} {style.n(b)}" for a, b in p) + "Z" for p in (points, trou) if p)
    s.brut(f'<path d="{d}" fill="var(--{fond})" fill-rule="evenodd" stroke="var(--{trait})" stroke-width="{epaisseur}" stroke-linejoin="round"/>')


def rect(s, a, b, c, d, **options):
    forme(s, [(a, b), (c, b), (c, d), (a, d)], **options)


def carte(s, x, y, l, h, r=0):
    s.brut(f'<rect x="{x:.2f}" y="{y:.2f}" width="{l:.2f}" height="{h:.2f}" rx="{r}" fill="none" stroke="var(--encre)" stroke-width="1.25" stroke-dasharray="{style.POINTILLE}"/>')


def traverses(s, x1, y1, x2, y2):
    s.brut(f'<path d="M{x1:.2f} {y1:.2f} L{x2:.2f} {y2:.2f}" stroke="var(--second)" stroke-dasharray="12 3 2 3"/>')


def vue_dessus(s):
    for p in PATTES.values():
        if p["large"]:
            e = p["y0"] if p["vers"] < 0 else p["y1"]
            for x in (p["x0"], p["x1"] - EQUERRE[2]):
                rect(s, X(x), Y(e), X(x + EQUERRE[2]), Y(e + p["vers"] * EQUERRE[0]))
    forme(s, [(X(a), Y(b)) for a, b in PLATEAU], trou=[(X(a), Y(b)) for a, b in OUVERTURE])
    a, b, c = (-2.6, 91, -3, -.4), (-2.6, -.4, -3, 63), (-2.6, 24, 60.4, 63)
    forme(s, [(X(u), Y(v)) for u, v in [(a[0], a[2]), (a[1], a[2]), (a[1], a[3]), (b[1], a[3]), (b[1], c[2]), (c[1], c[2]), (c[1], c[3]), (a[0], c[3])]], fond="filet")
    for p in PATTES.values():
        rect(s, X(p["a"]), Y(p["s1"]), X(p["b"]), Y(p["s0"]), fond="bord")
        for x, y in p["vis"]:
            s.brut(f'<path d="M{X(x) - 4:.2f} {Y(y):.2f} h8 M{X(x):.2f} {Y(y) - 4:.2f} v8" stroke="var(--fond)" stroke-width="1"/>')
    carte(s, X(0), Y(60), 100 * E, 60 * E, 2 * E)
    for x in (4, 96):
        for y in (3.5, 56.5):
            s.brut(f'<circle cx="{X(x):.2f}" cy="{Y(y):.2f}" r="{1.6 * E:.2f}" fill="none" stroke="var(--encre)" stroke-width="1.25"/>'
                   f'<path d="M{X(x) - 3:.2f} {Y(y):.2f} h6 M{X(x):.2f} {Y(y) - 3:.2f} v6" stroke="var(--encre)" stroke-width="0.75"/>')


def vue_face(s):
    rect(s, X(-2.6), Z(DESSUS), X(103.2), Z(BAS))
    s.brut(f'<path d="M{X(91):.2f} {Z(DESSUS):.2f} V{Z(BAS):.2f}" stroke="var(--second)" stroke-width="{style.BORD}"/>')
    rect(s, X(-2.6), Z(HAUT_REBORD), X(91), Z(DESSUS), fond="filet")
    for nom in ("avant", "fine"):
        p = PATTES[nom]
        rect(s, X(p["x0"]), Z(POUTRE - .5), X(p["x1"]), Z(BAS))
        if p["large"]:
            for x in (p["x0"], p["x1"] - EQUERRE[2]):
                rect(s, X(x), Z(BAS + EQUERRE[1]), X(x + EQUERRE[2]), Z(BAS))
        rect(s, X(p["a"]), Z(POUTRE), X(p["b"]), Z(POUTRE - SEMELLE), fond="bord")
    carte(s, X(0), Z(0), 100 * E, 1.6 * E)
    traverses(s, X(-2.6), YF, X(103.2), YF)


def vue_bout(s):
    for nom in ("avant", "arrière"):
        p = PATTES[nom]
        e = p["y0"] if p["vers"] < 0 else p["y1"]
        forme(s, [(S(BAS), Y(e)), (S(BAS + EQUERRE[1]), Y(e)), (S(BAS), Y(e + p["vers"] * EQUERRE[0]))])
        rect(s, S(POUTRE - .5), Y(p["y1"]), S(BAS), Y(p["y0"]))
        rect(s, S(POUTRE), Y(p["s1"]), S(POUTRE - SEMELLE), Y(p["s0"]), fond="bord")
    rect(s, S(HAUT_REBORD), Y(63), S(DESSUS), Y(-3), fond="filet")
    rect(s, S(DESSUS), Y(63), S(BAS), Y(-3))
    s.brut("".join(f'<path d="M{S(DESSUS):.2f} {Y(y):.2f} H{S(BAS):.2f}" stroke="var(--second)" stroke-width="{style.BORD}"/>' for y in (60.8, -.4)))
    carte(s, S(0), Y(60), 1.6 * E, 60 * E)
    traverses(s, XS, Y(ARRIERE), XS, Y(AVANT))


def perspective(s, gauche, droite, haut):
    """Le support vu de l'avant droit, un peu de dessus. Les pièces sont posées de l'arrière vers l'avant."""
    tour, site = math.radians(-58), math.radians(30)
    cote, vers = (-math.sin(tour), math.cos(tour)), (math.cos(tour), math.sin(tour))
    plan = lambda x, y, z: (cote[0] * x + cote[1] * y, -(z * math.cos(site) - (vers[0] * x + vers[1] * y) * math.sin(site)))
    tous = [plan(x, y, z) for x, y in PLATEAU for z in (BAS, DESSUS)] + [plan(p[a], p[b], POUTRE) for p in PATTES.values() for a in ("a", "b") for b in ("s0", "s1")]
    u0, u1, v0 = min(p[0] for p in tous), max(p[0] for p in tous), min(p[1] for p in tous)
    k = (droite - gauche) / (u1 - u0)
    P = lambda x, y, z: (gauche + (plan(x, y, z)[0] - u0) * k, haut + (plan(x, y, z)[1] - v0) * k)
    face = lambda pts, fond, trou=(): forme(s, [P(*p) for p in pts], fond, epaisseur=0.9, trou=[P(*p) for p in trou])

    def bloc(x0, x1, y0, y1, z0, z1, dessus="surface"):
        face([(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)], "filet")
        face([(x1, y0, z0), (x1, y1, z0), (x1, y1, z1), (x1, y0, z1)], "creux")
        face([(x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)], dessus)

    def equerres(p):
        e = p["y0"] if p["vers"] < 0 else p["y1"]
        bout = e + p["vers"] * EQUERRE[0]
        for x in (p["x0"], p["x1"] - EQUERRE[2]):
            x1 = x + EQUERRE[2]
            if p["vers"] < 0:
                face([(x, bout, BAS), (x1, bout, BAS), (x1, e, BAS + EQUERRE[1]), (x, e, BAS + EQUERRE[1])], "surface")
            face([(x1, bout, BAS), (x1, e, BAS), (x1, e, BAS + EQUERRE[1])], "creux")

    def pose(p):
        if p["vers"] > 0:
            equerres(p)
        # la semelle dépasse vers la carte : devant le montant à l'arrière, derrière lui à l'avant
        bloc(p["x0"], p["x1"], p["y0"], p["y1"], BAS, POUTRE - SEMELLE)
        bloc(p["a"], p["b"], p["s0"], p["s1"], POUTRE - SEMELLE, POUTRE, "bord")
        if p["vers"] < 0 and p["large"]:
            equerres(p)

    pose(PATTES["arrière"])
    for contour_, dehors in ((OUVERTURE, False), (PLATEAU, True)):
        aire = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(contour_, contour_[1:] + contour_[:1]))
        for a, b in zip(contour_, contour_[1:] + contour_[:1]):         # les chants tournés vers nous
            n = (b[1] - a[1], a[0] - b[0]) if (aire > 0) == dehors else (a[1] - b[1], b[0] - a[0])
            if n[0] * vers[0] + n[1] * vers[1] > 0:
                face([(*a, BAS), (*b, BAS), (*b, DESSUS), (*a, DESSUS)], "filet" if abs(n[1]) > abs(n[0]) else "creux")
    face([(*p, DESSUS) for p in PLATEAU], "surface", [(*p, DESSUS) for p in OUVERTURE])
    for r in (REBORD[2], REBORD[1], REBORD[0]):
        bloc(*r, DESSUS, HAUT_REBORD)
    pose(PATTES["avant"])
    pose(PATTES["fine"])


def nombre(v):
    v = style.n(round(v, 1))
    return t(v.replace(".", ","), v)


def dessin(s):
    controle()
    vue_dessus(s)
    vue_face(s)
    vue_bout(s)
    h = lambda x0, x1, y, dec, v=None: s.cote((X(x0), y), (X(x1), y), nombre(v or x1 - x0), dec)
    a, f = PATTES["avant"], PATTES["fine"]

    # de dessus : les entraxes au plus près, le hors tout dehors
    h(4, 96, Y(56.5), -(Y(56.5) - Y0) - 18)
    h(-2.6, 103.2, Y(63), -(Y(63) - Y0) - 42)
    s.cote((X(-2.6), Y(63)), (X(-2.6), Y(-3)), nombre(66), -24)
    s.cote((X(a["x0"]), Y0), (X(a["x0"]), Y(AVANT)), nombre(ARRIERE - AVANT), -(X(a["x0"]) - X(-2.6)) - 58)
    s.cote((X(96), Y(56.5)), (X(96), Y(3.5)), nombre(53), X(103.2) - X(96) + 24)
    s.cote((X(103.2), Y(60.8)), (X(103.2), Y(-.4)), nombre(61.2), 58)
    # de face
    s.cote((X(-2.6), YF), (X(0), Z(0)), nombre(POUTRE), -24)
    s.cote((X(103.2), YF), (X(103.2), Z(BAS)), nombre(22), 24)
    h(f["a"], f["b"], YF, -16)
    for x0, x1 in ((0, a["x0"]), (a["x0"], a["x1"]), (a["x1"], f["x0"]), (f["x0"], f["x1"])):
        h(x0, x1, Z(BAS), 20)
    # du bout droit
    s.cote((S(BAS + EQUERRE[1]), Y(PATTES["arrière"]["y1"])), (S(BAS), Y0), nombre(13), -18)
    s.cote((S(BAS), Y0), (S(BAS), Y(PATTES["arrière"]["y1"])), nombre(6), 18)
    s.cote((XS, Y(a["s1"])), (XS, Y(a["s0"])), nombre(5.8), -16)
    s.cote((S(DESSUS), Y(AVANT)), (S(BAS), Y(AVANT)), nombre(3), 18)

    # les noms, à côté de ce qu'ils nomment
    s.texte(X(21.2), Y(67.5), t("patte large", "wide leg"), autour=True)
    s.texte(X(21.2), Y(-8), t("patte large", "wide leg"), autour=True)
    s.texte(X(70.6), Y(-5.6), t("patte fine", "thin leg"), autour=True)
    s.rappel([(X(-1.5), Y(44)), (X(11), Y(44))])
    s.texte(X(11) + 6, Y(44), t("rebord", "rim"), autour=True)
    s.rappel([(X(4), Y(18)), (X(11), Y(18))])
    s.texte(X(11) + 6, Y(18), t("plateau", "frame"), autour=True)
    s.rappel([(X(70), Y(60)), (X(70), Y(54))])
    s.texte(X(70), Y(54) + 17, t("carte", "board"), ancre="m")
    s.rappel([(X(96), Y(56.5) + 1.6 * E), (X(96), Y(49))], bout=False)
    s.texte(X(93), Y(49) + 17, t("4 × Ø 3,2", "4 × Ø 3.2"), ancre="m")
    s.texte(X(103.2), YF - 9, t("dessous des traverses", "cross-beam underside"), couleur="second", ancre="d")
    perspective(s, XS - 34, FEUILLE - 14, YF - 26)


SCHEMA = Schema("support", hauteur=Z(BAS) + 46, dessin=dessin)
