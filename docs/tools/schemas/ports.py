"""Les cinq prises, fil par fil, dans l'ordre où elles sont sur la carte vue de dessus.

D'où vient chaque chose :
  position et signal de chaque broche   placement et netlist de hardware/fabrication, relus par controle()
  lettres B A 3V G, S 3V G, noms        sérigraphie, Gerber_TopSilkscreenLayer.GTO, tracée telle quelle.
                                        OUT2 et OUT1 ne sont pas imprimés sur la carte.
  pistes sous le vernis                 Gerber_TopLayer.GTL
  corps des prises                      modèle 3D de la carte, relu par cotes.controle()
  tensions, courants                    hardware/RAPPORT_SwitchTrack_v1.0.md : capteurs « environ 2,9 V », vérin 6 V et 1,1 A max.
                                        Calculs, rien n'est mesuré.
  couleur et diamètre des fils          la maquette 3D, tools/pupitre/maquette.js (FILS, cablage) ; les boutons externes n'y sont
                                        pas, leurs fils restent gris et sans couleur écrite

Tout est vectoriel et à l'échelle, sauf l'écartement des fils, qui s'ouvrent pour laisser la place à leur nom.
Les couleurs écrites ici en clair sont des matières (plastique, métal, vernis, gaine) : les mêmes dans les deux thèmes.
"""
import re

import cotes
import style
from moteur import DOCS, Schema, SchemaRefuse, t
from sources.fabrication import liaisons, mots_imprimes, percages, placement, traits

E = 11                                      # unités par millimètre
X = lambda v: 866 - (100 - v) * E           # le bord droit de la carte est à 866
BORD, COUPE = 224, 49.1                     # la hauteur du bord des prises ; la carte est coupée à y = 48,9 mm
Y = lambda v: BORD + (60 - v) * E
GAUCHE = 14                                 # la coupe de gauche
TITRE, ROLE, TEINTE, ETIQUETTE = 22, 52, 70, 94        # lignes de base, puis milieu des manchons
N = style.n

# la gaine d'un fil : bord, corps, reflet
GAINES = {"rouge": ("#7d1013", "#c3221f", "#f0726a"), "noir": ("#17191c", "#2a2c31", "#7d828a"),
          "jaune": ("#96780f", "#e0b922", "#fbe88f"), "gris": ("#565d66", "#8b939d", "#cfd5db")}
MOTS = {"rouge": ("rouge", "red"), "noir": ("noir", "black"), "jaune": ("jaune", "yellow")}

# prise : nom imprimé, milieu de sa colonne, pas des étiquettes, diamètre des fils en mm, puis ses broches de gauche à droite :
# (lettre, x en mm, numéro, signal de la netlist, rôle, gaine)
BOUTON, SIGNAL, MASSE, TENSION = ("bouton", "button"), ("signal", "signal"), ("masse", "ground"), ("≈ 2,9 V", "≈ 2.9 V")
capteur = lambda x, net: [("S", x - 3.5, "3", net, SIGNAL, "jaune"), ("3V", x, "2", "3V3_EXT", TENSION, "rouge"), ("G", x + 3.5, "1", "GND", MASSE, "noir")]
PRISES = {
    "J2": ("BUTTONS", 253, 52, 1, [("B", 41.75, "4", "BTNB_C", BOUTON, "gris"), ("A", 44.25, "3", "BTNA_C", BOUTON, "gris"),
                                   ("3V", 46.75, "2", "3V3_EXT", TENSION, "gris"), ("G", 49.25, "1", "GND", MASSE, "gris")]),
    "J3": ("SENSOR 1", 446, 50, 1, capteur(58.2, "DET1_C")),
    "J4": ("SENSOR 2", 615, 50, 1, capteur(70.2, "DET2_C")),
    "J1": ("ACTUATOR", 766, 56, 1.5, [("OUT2", 83, "2", "OUT2", None, "rouge"), ("OUT1", 88, "1", "OUT1", None, "noir")]),
}


def controle():
    """Broches, position, tensions et couleurs sont-elles encore celles des fichiers ?"""
    cotes.controle([q for q in percages(3.1) if abs(q[4] - 3.2) < 0.05])
    fautes = []
    for r, (_, _, _, _, broches) in PRISES.items():
        net, (cx, _, _, x1, _) = liaisons(r), placement()[r]
        fautes += [f"{r}.{num} : « {net[num]} » dans la netlist, « {s} » ici" for _, _, num, s, _, _ in broches if net[num] != s]
        fautes += [f"{r}.{num} : pas de trou en x = {x}" for _, x, num, *_ in broches if not any(abs(q[0] - x) < .02 and q[1] > 55 for q in percages(.9))]
        un = next(x for _, x, num, *_ in broches if num == "1")
        if abs(un - x1) > 0.15 or abs(sum(b[1] for b in broches) / len(broches) - cx) > 0.15:
            fautes.append(f"{r} : broche 1 en {x1}, centre en {cx} dans le placement")
    if {n for b, n in liaisons("USB1").items() if b in ("A4B9", "B4A9")} != {"VBUS_C"}:
        fautes.append("USB1 : les broches 5 V ne sont plus reliées à VBUS_C")
    depot = DOCS.parent
    rapport = (depot / "hardware/RAPPORT_SwitchTrack_v1.0.md").read_text(encoding="utf-8")
    for m in ("Ils reçoivent environ 2,9 V", "courant limité à 1,1 A", "limiter la tension moyenne à 6 V"):
        if m not in rapport:
            fautes.append(f"« {m} » n'est plus dans le rapport")
    maquette = (depot / "tools/pupitre/maquette.js").read_text(encoding="utf-8")
    vues = {(float(x), c) for x, c in re.findall(r"X \+ ([\d.]+), '(jaune|rouge|noir)'", maquette)}
    if vues != {(b[1], b[5]) for r in ("J3", "J1") for b in PRISES[r][4]}:
        fautes.append(f"fils {sorted(vues)} dans maquette.js")
    if fautes:
        raise SchemaRefuse("ports : la carte a changé\n  - " + "\n  - ".join(fautes))


# ----------------------------------------------------------------- matières ---
class Atelier:
    """Dessine en millimètres, avec de vraies matières."""

    def __init__(self, s):
        self.s = s

    def degrade(self, *tons, couche=False):
        """Un dégradé de matière, de haut en bas ou, couche=True, de gauche à droite."""
        nom = f"m{len(self.s.defs)}"
        pas = "".join(f'<stop offset="{N(i / (len(tons) - 1))}" stop-color="{c}"/>' for i, c in enumerate(tons))
        self.s.defs.append(f'<linearGradient id="{nom}" {"x2=" + chr(34) + "1" + chr(34) + " y2=" if couche else "x2=" + chr(34) + "0" + chr(34) + " y2="}"{0 if couche else 1}">{pas}</linearGradient>')
        return f"url(#{nom})"

    def rect(self, x0, x1, y0, y1, fond, bord=None, r=0.0, epaisseur=1):
        trait = f' stroke="{bord}" stroke-width="{N(epaisseur)}"' if bord else ""
        self.s.brut(f'<rect x="{N(X(x0))}" y="{N(Y(y1))}" width="{N((x1 - x0) * E)}" height="{N((y1 - y0) * E)}" rx="{N(r * E)}" fill="{fond}"{trait}/>')

    def rond(self, x, y, r, fond, bord=None, epaisseur=1):
        trait = f' stroke="{bord}" stroke-width="{N(epaisseur)}"' if bord else ""
        self.s.brut(f'<circle cx="{N(X(x))}" cy="{N(Y(y))}" r="{N(r * E)}" fill="{fond}"{trait}/>')

    def trait(self, points, couleur, epaisseur, extra=""):
        d = "M" + " L".join(f"{N(X(a))} {N(Y(b))}" for a, b in points)
        self.s.brut(f'<path d="{d}" fill="none" stroke="{couleur}" stroke-width="{N(epaisseur)}" stroke-linecap="round" stroke-linejoin="round"{extra}/>')

    def ombre(self, x0, x1, y0, y1, haut=5):
        """L'ombre d'une prise sur la carte : des rectangles translucides, comme style.ombre."""
        s = []
        for i in range(12):
            e = haut * (1 - (1 - (i + 1) / 12) ** .5)
            s.append(f'<rect x="{N(X(x0) - e + 1)}" y="{N(Y(y1) - e + 3)}" width="{N((x1 - x0) * E + 2 * e)}" height="{N((y1 - y0) * E + 2 * e)}" rx="{N(e + 1)}"/>')
        self.s.brut(f'<g fill="#000" fill-opacity="0.045">{"".join(s)}</g>')


def pistes():
    """Les pistes de la couche du dessus ; les bouts de moins de 9 mm, qui ne vont que d'une pastille à sa voisine, sont laissés."""
    lots = []
    for q in traits("Gerber_TopLayer.GTL"):
        if q[5] == "Track Start":
            bouts = {(round(q[0], 2), round(q[1], 2)), (round(q[2], 2), round(q[3], 2))}
            touches = [l for l in lots if l[0] & bouts]
            lots = [l for l in lots if not l[0] & bouts] + [(bouts.union(*(l[0] for l in touches)), [q] + [p for l in touches for p in l[1]])]
    return [q for _, lot in lots if sum(((q[0] - q[2]) ** 2 + (q[1] - q[3]) ** 2) ** .5 for q in lot) > 9 for q in lot]


def carte(a):
    """Le bord de la carte : coupée à gauche et en bas, son vrai bord en haut et à droite."""
    s, x, y, b, r = a.s, X(100), Y(60), Y(COUPE), 2 * E
    forme = f"M{GAUCHE} {N(y)} H{N(x - r)} A{r} {r} 0 0 1 {N(x)} {N(y + r)} V{N(b)} H{GAUCHE} Z"
    s.defs.append(f'<clipPath id="carte"><path d="{forme}"/></clipPath>')
    s.brut(f'<path d="{forme}" fill="{a.degrade("#1c4d35", "#123826")}"/><g clip-path="url(#carte)">')
    # les pistes de la couche du dessus, devinées sous le vernis
    par_largeur = {}
    for q in pistes():
        if max(q[1], q[3]) > COUPE - 1 and max(q[0], q[2]) > 21:
            par_largeur.setdefault(q[4], []).append(f"M{N(X(q[0]))} {N(Y(q[1]))} L{N(X(q[2]))} {N(Y(q[3]))}")
    for largeur, d in sorted(par_largeur.items()):
        s.brut(f'<path d="{" ".join(d)}" fill="none" stroke="#22593f" stroke-width="{N(largeur * E)}" stroke-linecap="round"/>')
    s.brut("</g>")
    # le trou de fixation, puis le vrai bord
    a.rond(96, 56.5, 1.6, "var(--fond)", "#0a2417", 1.5)
    s.brut(f'<path d="M{GAUCHE} {N(y + .6)} H{N(x - r)} A{N(r - .6)} {N(r - .6)} 0 0 1 {N(x - .6)} {N(y + r)} V{N(b)}" fill="none" stroke="#5f9478" stroke-width="1.25"/>')


def serigraphie(s):
    """Ce que la carte porte imprimé pour ces prises : leurs noms et leurs lettres."""
    mots = [m for m in mots_imprimes() if m[1] > 50 and m[0] > 40]
    d = [f"M{N(X(q[0]))} {N(Y(q[1]))} L{N(X(q[2]))} {N(Y(q[3]))}" for q in traits("Gerber_TopSilkscreenLayer.GTO") if q[5] == "Text Start"
         and any(m[0] <= min(q[0], q[2]) and max(q[0], q[2]) <= m[2] and m[1] <= min(q[1], q[3]) and max(q[1], q[3]) <= m[3] for m in mots)]
    s.brut(f'<path d="{" ".join(d)}" fill="none" stroke="#f4f6f5" stroke-width="{N(.1524 * E)}" stroke-linecap="round"/>')


def vis(a, x, y, r, croix):
    a.rond(x, y, r + .28, "#000", None)
    a.rond(x, y, r, a.degrade("#f7f8f9", "#b4b9bf"), "#6f757c", .8)
    fente = [((x - r * .78, y), (x + r * .78, y))] if not croix else [((x - r * .6, y), (x + r * .6, y)), ((x, y - r * .6), (x, y + r * .6))]
    for p, q in fente:
        a.trait([p, q], "#3b4046", .34 * E, ' ' if not croix else '')


def bornier(a, x0, x1, y0, y1, tons, sombre, contour, vis_, rayon, croix, haut, bas):
    """Un bornier à vis vu de dessus : ses deux pans inclinés, sa face, ses vis."""
    a.ombre(x0, x1, y0, y1)
    a.rect(x0, x1, y0, y1, a.degrade(*tons), contour, .12)
    a.rect(x0 + .04, x1 - .04, haut, y1 - .04, sombre, None, .08)
    a.rect(x0 + .04, x1 - .04, y0 + .04, bas, sombre, None, .08)
    for x in vis_:
        vis(a, x, 56.2 if not croix else 55.8, rayon, croix)


def courbe(x0, y0, x1, y1):
    m = (y0 + y1) / 2
    return f"M{N(x0)} {N(y0)} C{N(x0)} {N(m)} {N(x1)} {N(m)} {N(x1)} {N(y1)}"


def fil(s, x0, y0, x1, y1, d, gaine):
    """Un fil souple, de la prise à son étiquette : il part et arrive droit. d : son diamètre, en unités."""
    trace = lambda e: courbe(x0 + e, y0, x1 + e, y1)
    bord, corps, reflet = GAINES[gaine]
    s.brut(f'<path d="{trace(0)}" fill="none" stroke="var(--arête)" stroke-width="{N(d + 1.6)}"/>' if gaine == "noir" else "")
    melange = lambda p, q, k: "#" + "".join(f"{round(u + (v - u) * k):02x}" for u, v in zip(style.rvb(p), style.rvb(q)))
    # la gaine est ronde : des traits de plus en plus fins, du bord vers le reflet, qui se décale un peu vers la lumière
    ton = lambda p: melange(bord, corps, min(1, p / .35)) if p < .35 else melange(corps, reflet, max(0, (p - .5) / .5) ** 1.4)
    couches = [(1 - .92 * p, .15 * p, ton(p)) for p in (i / 15 for i in range(16))]
    s.brut("".join(f'<path d="{trace(-d * e)}" fill="none" stroke="{c}" stroke-width="{N(d * k)}"/>' for k, e, c in couches))


def usb(a):
    """La prise USB-C de la carte, et la fiche d'un câble branchée dedans."""
    s, acier = a.s, a.degrade("#a9aeb5", "#e9ecee", "#f4f5f6", "#d5d9dd", "#9da3aa", couche=True)
    or_ = a.degrade("#e3bd68", "#b98f3b")
    for x0, x1 in ((26.55, 28), (35, 36.45)):
        for y in (53.7, 57.9):
            a.rect(x0, x1, y, y + 1.7, or_, "#7d6126", .6, .8)
    for i in range(12):
        x = 31.5 + (i - 5.5) * .56
        a.rect(x - .17, x + .17, 52.6, 53.6, or_)
    a.ombre(27.03, 35.96, 53.4, 60)
    # la fiche : sa languette, son corps, le câble
    noir, plastique = "#0c0d0f", a.degrade("#17191c", "#3a3e44", "#43474e", "#2a2d32", "#121417", couche=True)
    a.rect(27.4, 35.6, 60.4, 61.5, acier, "#6f757c", 0, .8)
    a.rect(27.03, 35.96, 53.4, 60.75, acier, "#6f757c", .25)
    a.trait([(27.85, 53.7), (27.85, 60.5)], "#8d939a", .8)
    a.trait([(35.15, 53.7), (35.15, 60.5)], "#8d939a", .8)
    for x in (29.4, 33.6):
        a.rect(x - .75, x + .75, 53.6, 54.5, "#565c64", "#40454c", .1, .8)
    haut, col, epaule = 80, 120, 139                            # le bout du câble, l'anti-pli, le corps
    c, bas = X(31.5), N(Y(61.4))
    peint = f'fill="{plastique}" stroke="var(--arête)" stroke-width="1" stroke-linejoin="round"'
    s.brut(f'<rect x="{N(c - 17)}" y="{haut}" width="34" height="{col - haut + 10}" rx="2" {peint}/>')
    s.brut(f'<path d="M{N(c - 26)} {epaule + 8} V{epaule} L{N(c - 21)} {col + 2} Q{N(c - 20.5)} {col} {N(c - 18.5)} {col} H{N(c + 18.5)} Q{N(c + 20.5)} {col} {N(c + 21)} {col + 2}'
           f' L{N(c + 26)} {epaule} V{epaule + 8} Z" {peint}/>')
    s.brut("".join(f'<path d="M{N(c - 15)} {y} H{N(c + 15)}" stroke="{noir}" stroke-width="1.75" stroke-linecap="round"/>' for y in (126, 130.5, 135)))
    s.brut(f'<path d="M{N(c - 55)} {bas} V{epaule + 12} Q{N(c - 55)} {epaule} {N(c - 43)} {epaule} H{N(c + 43)} Q{N(c + 55)} {epaule} {N(c + 55)} {epaule + 12} V{bas} Z" {peint}/>')


def boutons(a):
    """Le connecteur JST XH : sa jupe blanche, sa cuvette, ses quatre picots."""
    a.ombre(39.25, 51.75, 54, 59.7)
    a.s.defs.append(f'<clipPath id="jupe"><rect x="{N(X(39.25))}" y="{N(Y(59.7))}" width="{N(12.5 * E)}" height="{N(5.7 * E)}"/></clipPath>')
    a.rect(39.25, 51.75, 54, 59.7, a.degrade("#fbfbf9", "#dfe0dc"), "#8f938f", .15)
    a.rect(40.05, 50.95, 54.95, 58.95, a.degrade("#b9bbb7", "#d2d3cf"), "#a2a5a1", .1, .8)
    for x in (42.1, 48.9):                                      # les deux ouvertures du devant
        a.rect(x - .55, x + .55, 54, 54.95, "#c3c5c1", "#a2a5a1", 0, .8)


def dessin(s):
    controle()
    a = Atelier(s)
    carte(a)
    usb(a)
    boutons(a)
    vert = (("#45a058", "#2f7a3c"), "#235c2f", "#174022")
    for r in ("J3", "J4"):
        x = placement()[r][0]
        for x0, x1, y in ((x - 5.65, x - 5.2, 53.9), (x + 5.2, x + 5.65, 57.6)):       # les queues d'aronde des côtés
            a.rect(x0, x1, y, y + .45, vert[1])
        bornier(a, x - 5.25, x + 5.25, 52.7, 59.6, *vert, [x - 3.5, x, x + 3.5], 1.2, False, 58.35, 53.7)
    a.rect(79.9, 80.6, 52.9, 53.6, "#1f4a80")
    bornier(a, 80.5, 90.5, 51.8, 59.4, ("#4a86cf", "#2a5f9e"), "#1f4a80", "#163761", [83, 88], 1.7, True, 58.65, 53.15)
    a.trait([(85.5, 54.2), (85.5, 57.6)], "#1f4a80", 1.5)

    serigraphie(s)
    metal = a.degrade("#8f959c", "#f3f4f5", "#d9dce0", "#8a9097", couche=True)
    bas = ETIQUETTE + 10
    for r, (nom, centre, pas, diametre, broches) in PRISES.items():
        large = pas * len(broches)
        s.texte(centre, TITRE, nom, "titre", gras=True, ancre="m")
        s.filet(centre - large / 2 + 3, TITRE + 10, centre + large / 2 - 3, TITRE + 10)
        d = diametre * E
        for i, (lettre, x, _, _, role, gaine) in enumerate(broches):
            u = centre + (i - (len(broches) - 1) / 2) * pas
            if r == "J2":                                       # une cosse sertie, sur le picot
                fin = 57.4
                s.brut(f'<path clip-path="url(#jupe)" d="{courbe(X(x) + 3, Y(55.6), u + 3, bas)}" fill="none" stroke="#000" stroke-opacity="0.2" stroke-width="{N(d)}"/>')
                a.rect(x - .42, x + .42, 55.75, fin + .2, metal, "#5f656c", .1, .8)
            else:                                               # un embout serti, qui entre sous la vis
                fin = 61.1
                entree = 59.4 if r == "J1" else 59.6
                a.rect(x - diametre / 2 - .12, x + diametre / 2 + .12, entree - .75, entree, "#0c0f12", None, .1)
                a.rect(x - diametre / 2 + .02, x + diametre / 2 - .02, entree - .45, fin + .1, metal, "#5f656c", .05, .8)
            fil(s, X(x), Y(fin), u, bas - 1, d, gaine)
            l = s.mesure(lettre, mono=True, gras=True) + 14
            s.objet(u - l / 2, ETIQUETTE - 10, l, 20, "surface", "bord", style.RAYON_PETIT, ombre=False, nom=f"{r} {lettre}")
            s.texte(u, ETIQUETTE, lettre, gras=True, mono=True, ancre="m", autour=True)
            if role:
                s.texte(u, ROLE, t(*role), ancre="m")
            if gaine in MOTS:
                s.texte(u, TEINTE, t(*MOTS[gaine]), "petit", "second", ancre="m")
    s.texte(PRISES["J1"][1], ROLE, t("6 V, 1,1 A max", "6 V, 1.1 A max"), ancre="m")
    s.texte(X(31.5), TITRE, "USB-C", "titre", gras=True, ancre="m")
    s.filet(X(31.5) - 25, TITRE + 10, X(31.5) + 25, TITRE + 10)
    s.texte(X(31.5), ROLE, "5 V", ancre="m")


SCHEMA = Schema("ports", hauteur=Y(COUPE) + 14, dessin=dessin)
