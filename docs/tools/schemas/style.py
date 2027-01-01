"""La charte des schémas : couleurs, lettres, traits, ombres, espacements. Le seul endroit où ils sont écrits.

Un schéma n'écrit jamais une couleur, une taille ni une épaisseur : il prend un nom d'ici. Changer une
valeur ici, puis lancer tout.py, change tous les schémas d'un coup.

Les textes sortent en tracés : le SVG s'affiche partout pareil, sans police à charger, et la largeur d'un
mot est connue au centième avant le rendu. Les deux polices sont libres (OFL) et sont celles du manuel,
dans hardware/manuel/source/polices, avec leur licence.

Dépendance : fontTools et brotli (pip install fonttools brotli).
"""
import html
import re
from functools import cache
from pathlib import Path

from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

# ------------------------------------------------------------------- feuille ---
FEUILLE = 880           # largeur d'une feuille : la colonne du README de GitHub, une unité = un pixel à l'écran
DENSITE = 5             # pixels d'image par unité : 880 x 5 = 4400 px de large
PAS = 8                 # la grille : écarts et marges sont des multiples de 4 ou de 8
ECART = 24              # l'écart entre deux blocs ; 40 au moins pour une liaison qui porte une valeur
BORDURE = 14            # du bord de la feuille à une boîte : la place de son ombre
MARGE = 16              # la marge intérieure d'une boîte

# ------------------------------------------------------------------ couleurs ---
# nom : (thème clair, thème sombre)
COULEURS = {
    # neutres
    "encre":      ("#1b1f24", "#f0f3f6"),   # ce qu'il faut lire d'abord
    "second":     ("#57606a", "#a3adb8"),   # ce qui précise ; repères et cotes
    "bord":       ("#8c959f", "#6b747e"),   # contour d'une boîte, d'un objet
    "filet":      ("#d0d7de", "#3d444d"),   # séparateurs, grille, axes ; jamais une liaison
    "fond":       ("#ffffff", "#0d1117"),   # texte posé sur un aplat de couleur ; jamais un fond d'image
    "surface":    ("#f6f8fa", "#161b22"),   # l'intérieur d'une boîte
    "creux":      ("#eaeef2", "#21262d"),   # une zone dans une boîte, un état inactif
    # sens : une couleur ne sert qu'à dire une de ces choses
    "puissance":  ("#bf1f28", "#ff8a80"),   # alimentation
    "masse":      ("#57606a", "#a3adb8"),   # 0 V
    "signal":     ("#0b62d0", "#6cb0ff"),   # commande, bus de données, tout ou rien
    "analogique": ("#7a45d1", "#bd9bff"),   # mesure
    "vérin":      ("#a04600", "#f5a35c"),   # la puissance qui va au vérin
    "charge":     ("#146c35", "#56cf7f"),   # charge, état correct
    # matières : ce qui figure un objet réel, sans en faire une couleur de sens
    "carte1":     ("#31373e", "#1d232a"),   # circuit imprimé, dégradé du haut...
    "carte2":     ("#1f2429", "#161a20"),   # ...vers le bas
    "piste":      ("#8d97a1", "#66707b"),   # un tracé sur ce circuit
    "métal1":     ("#fbfcfd", "#38404a"),   # capot, dégradé du haut...
    "métal2":     ("#e4e8ec", "#2a3038"),   # ...vers le bas
    "arête":      ("#b4bcc5", "#5d6771"),   # l'arête d'un capot
    "touche1":    ("#ffffff", "#2a3038"),   # un bouton des pages, dégradé du haut...
    "touche2":    ("#f1f3f6", "#1f242b"),   # ...vers le bas
    "ombre":      ("#1b1f24", "#000000"),
    "ombre-f":    ("0.0085", "0.045"),      # force d'une passe d'ombre ; il y en a OMBRE_PASSES
}
SENS = ("puissance", "masse", "signal", "analogique", "vérin", "charge")
THEMES = {"clair": 0, "sombre": 1}
# Les fonds sur lesquels GitHub pose l'image : le contraste est contrôlé sur chacun.
PAGES = {"clair": ("#ffffff",), "sombre": ("#0d1117", "#212830")}
CONTRASTE = 4.5         # le minimum pour tout texte, quel que soit son fond

# ------------------------------------------------------------------- lettres ---
POLICES = Path(__file__).resolve().parents[3] / "hardware" / "manuel" / "source" / "polices"
SANS = POLICES / "instrument-sans-latin-wght-normal.woff2"      # les étiquettes
MONO = POLICES / "JetBrainsMono-Variable.ttf"                   # broches, signaux, références
TAILLES = {"titre": 16, "texte": 13, "petit": 11.5, "bouton": 14}     # bouton : ceux des pages, faits par ../boutons.py
INTERLIGNE = 18         # entre deux lignes de « texte »
GRAISSES = {(False, False): 460, (False, True): 640, (True, False): 500, (True, True): 720}   # (chasse fixe, gras)
OPTIQUE = 0.95          # à taille égale, la chasse fixe paraît plus grande que l'autre
CAPITALE = 0.72         # hauteur d'une majuscule, en part de la taille

# -------------------------------------------------------------------- traits ---
LIAISON = 1.75          # une liaison, une courbe : ce que le schéma raconte
BORD = 1.25             # le contour d'un objet
FILET = 1               # rappels, cotes, séparateurs
COUDE = 6               # rayon d'un coude de liaison
FLECHE = (8.5, 3.7)     # longueur et demi-largeur d'une pointe de liaison
POINTE = (7, 2.4)       # la même, pour une cote
TIRETS = "5 4"          # une commande, un ordre
POINTILLE = "2 3"       # ce qui est caché, inutilisé ou théorique
NOEUD = 3.6             # rayon d'une jonction
POINT = 3               # rayon du bout d'une ligne de rappel

# ---------------------------------------------------------------- profondeur ---
RAYON = 8               # coins d'une boîte
RAYON_PETIT = 3         # coins d'une pastille, d'une étiquette
OMBRE_PASSES, OMBRE_LARGE, OMBRE_BAS = 26, 11, 3     # des rectangles translucides : pas de filtre, le PDF reste vectoriel


def ombre(x, y, l, h, r=RAYON):
    """L'ombre portée d'un rectangle, douce et basse : un objet posé, pas un effet."""
    s = []
    for i in range(OMBRE_PASSES):
        e = OMBRE_LARGE * (1 - (1 - (i + 1) / OMBRE_PASSES) ** 0.5)     # plus serrées près de l'objet : elle s'éteint sans bord
        s.append(f'<rect x="{n(x - e)}" y="{n(y - e + OMBRE_BAS)}" width="{n(l + 2 * e)}" height="{n(h + 2 * e)}" rx="{n(r + e)}"/>')
    return f'<g fill="var(--ombre)" fill-opacity="var(--ombre-f)">{"".join(s)}</g>'


# -------------------------------------------------------------------- outils ---
def n(v, d=2):
    """Un nombre, au centième, sans zéro inutile."""
    s = f"{v:.{d}f}".rstrip("0").rstrip(".")
    return "0" if s in ("-0", "") else s


def peindre(svg, theme):
    """Remplace chaque var(--nom) par la valeur du thème : le fichier final ne dépend d'aucun style."""
    return re.sub(r"var\(--([\w-]+)\)", lambda m: COULEURS[m[1]][THEMES[theme]], svg)


def luminance(rvb):
    v = [c / 255 for c in rvb[:3]]
    v = [c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4 for c in v]
    return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]


def rvb(code):
    return tuple(int(code[i:i + 2], 16) for i in (1, 3, 5))


def contraste(a, b):
    a, b = sorted((luminance(a), luminance(b)), reverse=True)
    return (a + 0.05) / (b + 0.05)


# ----------------------------------------------------------- textes en tracés ---
@cache
def _police(chemin, graisse):
    f = TTFont(chemin)
    axe = f["fvar"].axes[0]
    f = instancer.instantiateVariableFont(f, {"wght": min(axe.maxValue, max(axe.minValue, graisse))}, inplace=True)
    return f, f.getBestCmap(), f.getGlyphSet(), f["head"].unitsPerEm, _crenage(f)


def _crenage(police):
    """Les paires crénées de la police : (glyphe, glyphe) -> écart. Lit les paires et les classes de GPOS."""
    if "GPOS" not in police:
        return lambda a, b: 0
    table = police["GPOS"].table
    voulus = sorted({i for r in table.FeatureList.FeatureRecord if r.FeatureTag == "kern" for i in r.Feature.LookupListIndex})
    lots = []
    for i in voulus:
        sous = [getattr(s, "ExtSubTable", s) for s in table.LookupList.Lookup[i].SubTable]
        lots.append([s for s in sous if s.LookupType == 2])

    @cache
    def paire(a, b):
        for lot in lots:
            for s in lot:
                if a not in s.Coverage.glyphs:
                    continue
                if s.Format == 1:
                    for v in s.PairSet[s.Coverage.glyphs.index(a)].PairValueRecord:
                        if v.SecondGlyph == b:
                            return getattr(v.Value1, "XAdvance", 0) or 0
                else:
                    v = s.Class1Record[s.ClassDef1.classDefs.get(a, 0)].Class2Record[s.ClassDef2.classDefs.get(b, 0)].Value1
                    return getattr(v, "XAdvance", 0) or 0
        return 0
    return paire


def _morceaux(contenu, gras, mono):
    """« `nom` » passe en chasse fixe, « **mot** » en gras : [(texte, gras, mono)]."""
    for m in re.finditer(r"`([^`]+)`|\*\*([^*]+)\*\*|([^`*]+|[`*])", contenu):
        yield (m[1], gras, True) if m[1] else (m[2], True, mono) if m[2] else (m[3], gras, mono)


@cache
def tracer(contenu, taille, gras=False, mono=False):
    """Un texte posé en (0, 0), ligne de base : (chemin SVG, avance, (x0, y0, x1, y1) de l'encre).

    Un signe absent de la police des étiquettes (≈, Ω, µ, →) est pris dans celle à chasse fixe.
    """
    x, chemins, boites = 0.0, [], []
    for texte, g, m in _morceaux(contenu, gras, mono):
        avant = None
        for c in texte:
            fixe = m or ord(c) not in _police(SANS, GRAISSES[False, g])[1]
            f, cmap, glyphes, em, crenage = _police(MONO if fixe else SANS, GRAISSES[fixe, g])
            if ord(c) not in cmap:
                raise ValueError(f"signe absent des deux polices : {c!r} dans « {contenu} »")
            k = taille / em * (OPTIQUE if fixe else 1)
            nom = cmap[ord(c)]
            if avant and avant[0] == fixe:
                x += crenage(avant[1], nom) * k
            air = 0.11 * taille if c == "·" else 0        # le point médian sépare deux informations : il lui faut de l'air
            x += air
            place = (k, 0, 0, -k, x, 0)
            plume = SVGPathPen(glyphes, ntos=n)
            glyphes[nom].draw(TransformPen(plume, place))
            chemins.append(plume.getCommands())
            bords = BoundsPen(glyphes)
            glyphes[nom].draw(TransformPen(bords, place))
            if bords.bounds:
                boites.append(bords.bounds)
            x += glyphes[nom].width * k + air
            avant = fixe, nom
    encre = (min(b[0] for b in boites), min(b[1] for b in boites), max(b[2] for b in boites), max(b[3] for b in boites))
    return "".join(chemins), x, encre


def nu(contenu):
    """Le texte sans ses marques, pour l'attribut aria-label."""
    return html.escape(re.sub(r"`|\*\*", "", contenu))
