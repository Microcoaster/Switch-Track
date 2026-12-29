"""Les cinq prises, broche par broche, dans l'ordre où elles sont sur la carte.

D'où vient chaque chose :
  position et signal de chaque broche   placement et netlist de hardware/fabrication_v1, relus par controle()
  lettres B A 3V G, S 3V G              sérigraphie. OUT2 et OUT1 ne sont pas imprimés sur la carte.
  rôle, tensions, courants              README, hardware/RAPPORT_SwitchTrack_v1.0.md (calculs, rien n'est mesuré)
  couleur des fils                      la maquette 3D ; les boutons externes n'y sont pas, leurs fils restent gris
Le fond est la carte en 3D, vue sans perspective (sources/carte-prises.png, voir sources/refaire.py).
"""
from PIL import Image, ImageChops

from moteur import Schema, SchemaRefuse, t
from sources.fabrication import ICI, liaisons, placement

E = 12.8                                    # pixels par mm
X0, Y60 = 22, 142                           # le fond commence à x = 22 mm ; le bord de la carte est à cette hauteur
X = lambda v: (v - X0) * E + 0.5
Y = lambda v: Y60 + (60 - v) * E
COUPE = 47.6                                # en mm : sous cette ligne, la carte n'est plus montrée
ROUGE, NOIR, JAUNE, GRIS = "#b11919", "#18181a", "#d9b21c", "#7d8590"

# prise : centre des broches en mm, de gauche à droite, avec le signal de la netlist
BROCHES = {
    "J2": [("B", 41.75, "4", "BTNB_C", GRIS), ("A", 44.25, "3", "BTNA_C", GRIS), ("3V", 46.75, "2", "3V3_EXT", GRIS), ("G", 49.25, "1", "GND", GRIS)],
    "J3": [("S", 54.7, "3", "DET1_C", JAUNE), ("3V", 58.2, "2", "3V3_EXT", ROUGE), ("G", 61.7, "1", "GND", NOIR)],
    "J4": [("S", 66.7, "3", "DET2_C", JAUNE), ("3V", 70.2, "2", "3V3_EXT", ROUGE), ("G", 73.7, "1", "GND", NOIR)],
    "J1": [("OUT2", 83, "2", "OUT2", ROUGE), ("OUT1", 88, "1", "OUT1", NOIR)],
}


def controle():
    fautes = []
    for r, broches in BROCHES.items():
        net, (cx, _, _, x1, _) = liaisons(r), placement()[r]
        fautes += [f"{r}.{n} : « {net[n]} » dans la netlist, « {s} » ici" for _, _, n, s, _ in broches if net[n] != s]
        # la broche 1 est à la position du fichier de placement ; les autres suivent autour du centre
        un = next(x for _, x, n, *_ in broches if n == "1")
        if abs(un - x1) > 0.15 or abs(sum(b[1] for b in broches) / len(broches) - cx) > 0.15:
            fautes.append(f"{r} : broche 1 en {x1}, centre en {cx} dans le placement")
    if fautes:
        raise SchemaRefuse("ports : la carte a changé\n  - " + "\n  - ".join(fautes))


def bande():
    """Le bord des prises, qui s'efface vers le bas et vers la gauche au lieu d'être coupé net."""
    im = Image.open(ICI / "carte-prises.png")
    ppm = im.width / 79
    im = im.crop((0, 0, im.width, round((62 - COUPE) * ppm)))
    l, h = im.size
    bas = Image.new("L", (1, h))
    bas.putdata([255 - max(0, round(255 * (i - (h - 2.4 * ppm)) / (2.4 * ppm))) for i in range(h)])
    gauche = Image.new("L", (l, 1))
    gauche.putdata([min(255, round(255 * i / (3 * ppm))) for i in range(l)])
    fondu = ImageChops.multiply(bas.resize((l, h)), gauche.resize((l, h)))
    im.putalpha(ImageChops.multiply(im.getchannel("A"), fondu))
    return im


def fil(s, x, y0, y1, couleur, epaisseur=3):
    s.brut(f'<path d="M{x:.2f} {y0} V{y1:.2f}" stroke="var(--second)" stroke-width="{epaisseur + 2}"/>'
           f'<path d="M{x:.2f} {y0} V{y1:.2f}" stroke="{couleur}" stroke-width="{epaisseur}"/>')


def dessin(s):
    controle()
    s.image(bande(), 0.5, Y(62), 79 * E, (62 - COUPE) * E)
    p = placement()
    masse, tension = t("masse", "ground"), t("≈ 2,9 V", "≈ 2.9 V")
    prises = (
        ("USB1", "USB-C", t("5 V, 2 A conseillés", "5 V, 2 A advised"), (t("alimentation", "power"), t("charge des accus", "cell charging"), t("programmation", "programming"))),
        ("J2", "BUTTONS", t("JST XH, 2,5 mm", "JST XH, 2.5 mm"), (("B", t("bouton B, vers `G`", "button B, to `G`")), ("A", t("bouton A, vers `G`", "button A, to `G`")), ("3V", tension), ("G", masse))),
        ("J3", "SENSOR 1", t("à vis, 3,5 mm", "screw, 3.5 mm"), (("S", t("0 V : un train", "0 V: a train")), ("3V", tension), ("G", masse))),
        ("J4", "SENSOR 2", t("à vis, 3,5 mm", "screw, 3.5 mm"), (("S", t("0 V : un train", "0 V: a train")), ("3V", tension), ("G", masse))),
        ("J1", "ACTUATOR", t("à vis, 5 mm", "screw, 5 mm"), (("OUT2", t("vérin, fil rouge", "actuator, red wire")), ("OUT1", t("vérin, fil noir", "actuator, black wire")),
         ("", t("6 V, 1,1 A au plus", "6 V, 1.1 A at most")))),
    )
    bas = Y(COUPE) + 18
    for r, nom, genre, lignes in prises:
        x = X(p[r][0])
        s.texte(x, 13, nom, 14, gras=True, ancre="m")
        if r == "USB1":
            s.texte(x, 32, genre, couleur="second", ancre="m")
            fil(s, x, 78, Y(60.75), GRIS, 8)
            for i, l in enumerate(lignes):
                s.texte(x, bas + i * 20, l, ancre="m")
            continue
        s.texte(x, 32, genre, couleur="second", ancre="m")
        for lettre, xb, _, _, couleur in BROCHES[r]:
            s.texte(X(xb), 66, lettre, mono=True, ancre="m")
            fil(s, X(xb), 78, Y(56.4) if r == "J2" else Y(59.45), couleur)
        marge = 40 if r == "J1" else 24
        gauche = x - {"J2": 66, "J1": 80}.get(r, 54)
        for i, (lettre, role) in enumerate(lignes):
            if lettre:
                s.texte(gauche, bas + i * 20, lettre, mono=True)
            s.texte(gauche + marge, bas + i * 20, role)


SCHEMA = Schema("ports", hauteur=round(Y(COUPE) + 18 + 60 + 14), dessin=dessin)
