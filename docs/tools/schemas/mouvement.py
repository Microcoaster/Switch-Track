"""Ce que fait l'aiguillage : la table et ses deux voies, vues de dessus, sur LEFT puis sur RIGHT.

Tout est à l'échelle. Le tracé des voies, la course et la place du détecteur sont lus dans
tools/pupitre/geometrie.js et maquette.js, qui les tiennent de la CAO du mécanisme ; l'encombrement
de la table, du corps du vérin et de sa tige est mesuré sur docs/tools/scene3d/modeles/switch.glb.
"""
import math
import re

from moteur import DOCS, Schema, SchemaRefuse, t

E = 2.28                                    # pixels par mm
XG, XD = 97, 303                            # ce que montre chaque panneau
HAUT = 449
RAIL = 9.2                                  # du milieu de la voie à chaque rail
TABLE = (148.5, 253.9, 319.0, 407.8)        # la table sur LEFT : x0, x1, y0, y1
CORPS, TIGE = (155.3, 170.3, 360.4, 447.7), (159.3, 166.3, 330.6, 360.4)


def geometrie():
    js = (DOCS.parent / "tools/pupitre/geometrie.js").read_text(encoding="utf-8")
    v = {n: float(re.search(rf"\b{n} = ([\d.]+)", js)[1]) for n in ("Y0", "DEC", "XB", "PENTE")}
    paires = re.search(r"COURBE = \[(.*)\];", js)[1].replace("XB", str(v["XB"])).replace("Y0", str(v["Y0"]))
    courbe = [(float(a), float(b)) for a, b in re.findall(r"\[([\d.]+), ([\d.]+)\]", paires)]
    det = re.search(r"DETECTEUR = \[([\d.]+)", (DOCS.parent / "tools/pupitre/maquette.js").read_text(encoding="utf-8"))
    if len(courbe) < 8 or not det:
        raise SchemaRefuse("mouvement : geometrie.js ou maquette.js a changé de forme")
    return v["Y0"], v["DEC"], v["XB"], v["PENTE"], courbe, float(det[1])


def decale(pts, d):
    """La ligne parallèle à distance d."""
    out = []
    for i, (x, y) in enumerate(pts):
        (xa, ya), (xb, yb) = pts[max(0, i - 1)], pts[min(len(pts) - 1, i + 1)]
        n = math.hypot(xb - xa, yb - ya)
        out.append((x - (yb - ya) / n * d, y + (xb - xa) / n * d))
    return out


def prolonge(pts, d=12):
    """La même ligne, allongée aux deux bouts : le cadre la coupe ensuite d'aplomb."""
    def bout(a, b):
        n = math.hypot(a[0] - b[0], a[1] - b[1])
        return a[0] + (a[0] - b[0]) / n * d, a[1] + (a[1] - b[1]) / n * d
    return [bout(pts[0], pts[1]), *pts, bout(pts[-1], pts[-2])]


def lisse(pts, pente, n=40):
    """La courbe de la table : tangente à la voie déviée d'un côté, à la voie directe de l'autre.

    Les points de geometrie.js sont relevés à la main ; elle doit passer à moins de 1,2 mm de chacun."""
    (xa, ya), (xb, yb) = pts[0], next(q for q in pts if q[1] == pts[-1][1])
    l = xb - xa
    f = lambda x: (lambda u: ya + pente * l * (u - 2 * u * u + u ** 3) + (yb - ya) * (3 * u * u - 2 * u ** 3))(min(1, (x - xa) / l))
    if ecart := [q for q in pts if abs(f(q[0]) - q[1]) > 1.2]:
        raise SchemaRefuse(f"mouvement : la courbe passe loin de {ecart}")
    return [(xa + l * i / n, f(xa + l * i / n)) for i in range(n + 1)] + [pts[-1]]


def panneau(s, ox, k):
    y0, course, xb, pente, courbe, xdet = geometrie()
    X, Y = lambda v: ox + (v - XG) * E, lambda v: 40 + (HAUT - v) * E
    d = lambda pts: "M" + " L".join(f"{X(a):.2f} {Y(b):.2f}" for a, b in pts)
    rect = lambda a, b, c, e: f'x="{X(a):.2f}" y="{Y(e):.2f}" width="{(b - a) * E:.2f}" height="{(e - c) * E:.2f}"'
    dy = k * course
    courbe = lisse(courbe, pente)
    directe, commun = [(XG, y0), (xb, y0)], [(TABLE[1], y0), (XD, y0)]
    deviee = [(XG, courbe[0][1] - (xb - XG) * pente), (xb, courbe[0][1])]
    sur_table = [[(xb, y0 + dy), (TABLE[1], y0 + dy)], [(a, b - course + dy) for a, b in courbe]]

    s.brut(f'<clipPath id="f{k}g"><rect {rect(XG, xb - .5, 300, 460)}/></clipPath><clipPath id="f{k}t"><rect {rect(xb, TABLE[1], 300, 460)}/></clipPath>'
           f'<clipPath id="f{k}d"><rect {rect(TABLE[1] + .5, XD, 300, 460)}/></clipPath>')
    # le vérin est sous la table : en tirets là où elle le cache, absent sous les voies
    lits = "".join(f'<path d="{d(p)}" stroke="#000" stroke-width="{2 * (RAIL + 1.6) * E}" fill="none"/>' for p in sur_table)
    s.brut(f'<mask id="m{k}" maskUnits="userSpaceOnUse" x="0" y="0" width="1012" height="600"><rect width="1012" height="600" fill="#fff"/>{lits}</mask>')
    ta, tb, tc, te = TABLE[0], TABLE[1], TABLE[2] + dy, TABLE[3] + dy
    s.brut(f'<rect {rect(ta, tb, tc, te)} fill="var(--second)" fill-opacity="0.12" stroke="var(--second)"/>')
    a, b, c, e = CORPS
    # sur LEFT, la tige est sortie et tient la table sous la courbe ; sur RIGHT, elle est rentrée dans le corps
    cache = (f'M{X(a):.2f} {Y(te):.2f} V{Y(c):.2f} H{X(b):.2f} V{Y(te):.2f} M{X(TIGE[0]):.2f} {Y(c):.2f} V{Y(345):.2f} M{X(TIGE[1]):.2f} {Y(c):.2f} V{Y(345):.2f}'
             if k == 0 else f'M{X(a):.2f} {Y(te):.2f} V{Y(370):.2f} M{X(b):.2f} {Y(te):.2f} V{Y(376):.2f}')
    s.brut(f'<rect {rect(a, b, te, e)} fill="var(--vérin)" fill-opacity="0.18"/>'
           f'<path d="M{X(a):.2f} {Y(te):.2f} V{Y(e):.2f} H{X(b):.2f} V{Y(te):.2f}" fill="none" stroke="var(--vérin)" stroke-width="1.5"/>'
           f'<path mask="url(#m{k})" d="{cache}" fill="none" stroke="var(--vérin)" stroke-width="1.5" stroke-dasharray="4 3"/>')

    # les voies : un lit clair, deux rails ; la voie ouverte à l'encre
    for pts, cadre, ouverte in ((directe, "g", k == 0), (deviee, "g", k == 1), (commun, "d", True),
                                (sur_table[0], "t", k == 0), (sur_table[1], "t", k == 1)):
        pts = prolonge(pts)
        ton = 'stroke="var(--encre)"' if ouverte else 'stroke="var(--second)" stroke-opacity="0.6"'
        s.brut(f'<g clip-path="url(#f{k}{cadre})" fill="none"><path d="{d(pts)}" stroke="var(--second)" stroke-opacity="{0.22 if ouverte else 0.1}" stroke-width="{2 * RAIL * E:.2f}"/>'
               + "".join(f'<path d="{d(decale(pts, c * RAIL))}" {ton} stroke-width="{2.5 if ouverte else 2}"/>' for c in (1, -1)) + "</g>")

    # le chemin du train, dans les deux sens
    if k == 0:
        chemin = [(XG + 3, y0), (XD - 3, y0)]
    else:
        chemin = [(XG + 3, deviee[0][1] + 3 * pente), *sur_table[1], (XD - 3, y0)]
    s.lien([(X(a), Y(b)) for a, b in chemin], couleur="charge", fleche="deux", oblique=True, epaisseur=2)
    # le détecteur, entre les deux rails
    s.brut(f'<rect {rect(xdet - 5.5, xdet + 5.5, y0 - 3.3, y0 + 3.3)} rx="2" fill="var(--fond)" stroke="var(--signal)" stroke-width="2"/>')
    return X, Y, dy, tc


def dessin(s):
    course = f"{geometrie()[1]:.0f} mm"
    for k, ox, nom, suite in ((0, 5, "LEFT", t("la voie directe est ouverte", "the straight track is open")),
                              (1, 1007 - (XD - XG) * E, "RIGHT", t("la voie déviée est ouverte", "the diverging track is open"))):
        X, Y, dy, bas = panneau(s, ox, k)
        s.texte(ox, 13, f"{nom}", 14, gras=True)
        s.texte(ox + (40 if k == 0 else 52), 13, suite, 14, couleur="second")
        s.texte(X(173.5), Y(443.4), t("vérin", "actuator"), couleur="vérin")
        s.texte(X(280.5), Y(379.5), t("détecteur", "detector"), couleur="signal", ancre="m")
        s.texte(X(246), Y(bas + 8), "table", couleur="second", ancre="d")
        s.texte(X(98), Y(413), t("voie directe", "straight track"), couleur="encre" if k == 0 else "second")
        s.texte(X(98), Y(369), t("voie déviée", "diverging track"), couleur="encre" if k else "second")
    # la course : du bord avant de la table sur LEFT à son bord sur RIGHT
    s.brut(f'<path d="M{X(TABLE[0]):.2f} {Y(TABLE[2]):.2f} H{X(TABLE[1]):.2f}" stroke="var(--second)" stroke-dasharray="4 4"/>')
    s.cote((X(TABLE[1]), Y(bas)), (X(TABLE[1]), Y(TABLE[2])), course, decalage=22)


SCHEMA = Schema("mouvement", hauteur=round(40 + (HAUT - 312) * E), dessin=dessin)
