"""Le moteur des schémas du dépôt.

Un schéma est décrit une seule fois, en Python, sur une feuille de 880 unités de large : la colonne du
README de GitHub, une unité pour un pixel. Il sort en vectoriel et en image, à fond transparent, pour le
thème clair et le thème sombre de GitHub, en français et en anglais :

    docs/img/schemas/<nom>.svg   <nom>-dark.svg   <nom>.png   <nom>-dark.png       et les mêmes dans docs/en/

    from moteur import Schema, t

    def dessin(s):
        a = s.boite(2, 2, 200, 64, "USB-C", [t("prise", "socket")])
        b = s.boite(320, 2, 200, 64, t("Chargeur", "Charger"), ["`BQ25886` · `U101`"])
        s.lien([a.d(), b.g()], couleur="puissance")

    SCHEMA = Schema("exemple", hauteur=80, dessin=dessin)

Les couleurs, les tailles, les traits et les ombres viennent de style.py, et de nulle part ailleurs.
Avant d'écrire quoi que ce soit, le moteur contrôle le dessin et refuse un schéma où deux textes se
touchent, où un texte sort du cadre, coupe un trait ou manque de contraste, où deux liaisons se croisent
sans nœud, où une flèche n'arrive sur rien. La liste complète est dans README.md, à côté de ce fichier.

Dépendances : Pillow, fontTools et brotli. L'image est prise par Edge ou Chrome, sans fenêtre, à partir du SVG livré.
"""
import base64
import html
import io
import math
import os
import shutil
import subprocess
import tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image

import style
from style import BORD, COULEURS, COUDE, DENSITE, FEUILLE, FILET, LIAISON, RAYON, TAILLES, THEMES, n

ICI = Path(__file__).resolve().parent
DOCS = ICI.parent.parent


class SchemaRefuse(Exception):
    """Le schéma ne respecte pas les règles ; le message dit où."""


_langue = "fr"


def t(fr, en):
    """Le texte dans la langue en cours."""
    return en if _langue == "en" else fr


def css(nom):
    """Le nom d'une couleur de style.py devient une valeur SVG ; « none » et « url(…) » restent tels quels."""
    if nom == "none" or nom.startswith("url("):
        return nom
    if nom not in COULEURS:
        raise SchemaRefuse(f"couleur hors charte : {nom!r} (au choix : {', '.join(COULEURS)})")
    return f"var(--{nom})"


class Boite:
    """Un rectangle posé, et ses points d'accroche.

    g, d, h, b : gauche, droite, haut, bas. Sans argument, le milieu du côté ;
    avec un nombre, l'ordonnée (g, d) ou l'abscisse (h, b) voulue.
    """

    def __init__(self, x, y, l, h, nom=""):
        self.x, self.y, self.l, self.ht, self.nom = x, y, l, h, nom
        self.cx, self.cy = x + l / 2, y + h / 2
        self.x2, self.y2 = x + l, y + h

    def g(self, y=None):
        return (self.x, self.cy if y is None else y)

    def d(self, y=None):
        return (self.x2, self.cy if y is None else y)

    def h(self, x=None):
        return (self.cx if x is None else x, self.y)

    def b(self, x=None):
        return (self.cx if x is None else x, self.y2)


class Page:
    """La feuille sur laquelle dessin(s) écrit. Origine en haut à gauche, y vers le bas."""

    def __init__(self, nom, largeur, hauteur):
        self.nom, self.l, self.h = nom, largeur, hauteur
        self.svg = []                   # (est-ce un texte, le morceau de SVG), du dessous vers le dessus
        self.defs = []
        self.textes, self.boites, self.liens, self.noeuds, self.obstacles = [], [], [], [], []
        self.rappels, self.pointes, self.ancres, self.fautes = [], [], [], []
        self.images = 0

    # ----------------------------------------------------------- textes ---
    def _taille(self, taille, contenu):
        v = TAILLES.get(taille, taille)
        if v not in TAILLES.values():
            raise SchemaRefuse(f"{self.nom} : taille {taille!r} hors charte {TAILLES} pour « {contenu} »")
        return v

    def mesure(self, contenu, taille="texte", gras=False, mono=False):
        """La largeur d'un texte, pour poser une colonne juste."""
        return style.tracer(contenu, self._taille(taille, contenu), gras, mono)[1]

    def texte(self, x, y, contenu, taille="texte", couleur="encre", gras=False, mono=False, ancre="g",
              autour=False, tourne=0, libre=False):
        """Une ligne de texte ; rend sa largeur. y = ligne de base ; ancre : g, m (milieu) ou d.

        autour=True : y devient le milieu des lettres. tourne : angle en degrés autour de (x, y).
        libre=True : le texte est posé sur une image, son fond n'a pas à être uni ; le contraste reste exigé.
        """
        taille = self._taille(taille, contenu)
        trace, avance, (x0, y0, x1, y1) = style.tracer(contenu, taille, gras, mono)
        dx = {"g": 0, "m": -avance / 2, "d": -avance}[ancre]
        dy = taille * style.CAPITALE / 2 if autour else 0
        pose = f"translate({n(x)} {n(y)}) rotate({n(tourne)}) translate({n(dx)} {n(dy)})" if tourne else f"translate({n(x + dx)} {n(y + dy)})"
        a = math.radians(tourne)
        coins = [(x + (u + dx) * math.cos(a) - (v + dy) * math.sin(a), y + (u + dx) * math.sin(a) + (v + dy) * math.cos(a))
                 for u in (x0, x1) for v in (y0, y1)]
        xs, ys = [c[0] for c in coins], [c[1] for c in coins]
        self.textes.append(dict(mot=contenu, x=min(xs), y=min(ys), l=max(xs) - min(xs), h=max(ys) - min(ys), couleur=couleur, libre=libre))
        self.svg.append((True, f'<path aria-label="{style.nu(contenu)}" transform="{pose}" fill="{css(couleur)}" d="{trace}"/>'))
        return avance

    def lignes(self, x, y, contenus, taille="texte", interligne=style.INTERLIGNE, **options):
        """Plusieurs lignes, de haut en bas ; rend la dernière ligne de base."""
        for i, c in enumerate(contenus):
            self.texte(x, y + i * interligne, c, taille, **options)
        return y + (len(contenus) - 1) * interligne

    # ----------------------------------------------------------- objets ---
    def degrade(self, haut, bas, horizontal=False):
        """Un dégradé entre deux couleurs de la charte ; à donner comme couleur de fond."""
        nom = f"d{len(self.defs)}"
        axe = 'x2="1" y2="0"' if horizontal else 'x2="0" y2="1"'
        self.defs.append(f'<linearGradient id="{nom}" {axe}><stop stop-color="{css(haut)}"/><stop offset="1" stop-color="{css(bas)}"/></linearGradient>')
        return f"url(#{nom})"

    def objet(self, x, y, l, h, fond="surface", bord="bord", rayon=RAYON, ombre=True, epaisseur=BORD, nom="", controle=True):
        """Un rectangle plein, arrondi, avec son ombre ; rend une Boite. controle=False : il peut en recouvrir un autre."""
        b = Boite(x, y, l, h, nom)
        if controle:
            self.boites.append(b)
        if ombre:
            self.brut(style.ombre(x, y, l, h, rayon))
        self.brut(f'<rect x="{n(x)}" y="{n(y)}" width="{n(l)}" height="{n(h)}" rx="{n(rayon)}" fill="{css(fond)}"'
                  + (f' stroke="{css(bord)}" stroke-width="{n(epaisseur)}"' if bord else "") + "/>")
        return b

    def boite(self, x, y, l, h, titre="", lignes=(), bord="bord", aligne="g", marge=style.MARGE, fond="surface", ombre=True):
        """Une carte : un titre, puis des lignes secondaires, le tout centré en hauteur. aligne : g ou m.

        Sans titre ni lignes, la boîte reste vide : poser ses textes soi-même.
        """
        b = self.objet(x, y, l, h, fond, bord, RAYON, ombre, nom=titre)
        if titre or lignes:
            tx, anc = (b.cx, "m") if aligne == "m" else (x + marge, "g")
            grand, petit = TAILLES["titre"], TAILLES["texte"]
            haut, corps, suite = grand * style.CAPITALE, petit * style.CAPITALE, style.INTERLIGNE
            total = (haut if titre else 0) + (suite + 1 if titre and lignes else 0) + (len(lignes) - 1) * suite * bool(lignes) + (0 if titre else corps)
            y0 = b.cy - total / 2 + (haut if titre else corps)
            if titre:
                self.texte(tx, y0, titre, grand, gras=True, ancre=anc)
                y0 += suite + 1
            self.lignes(tx, y0, lignes, petit, couleur="second", ancre=anc)
        return b

    def etiquette(self, x, y, mot, couleur="signal", cote="d", plein=True, taille="texte", hauteur=20):
        """Un nom de broche ou de signal dans sa pastille, posée contre (x, y) ; rend une Boite.

        cote : d = elle part vers la droite de x, g = vers la gauche, m = centrée.
        """
        l = self.mesure(mot, taille, gras=plein, mono=True) + 14
        x0 = {"d": x, "g": x - l, "m": x - l / 2}[cote]
        b = self.objet(x0, y - hauteur / 2, l, hauteur, couleur if plein else "surface", couleur, style.RAYON_PETIT, ombre=False, nom=mot)
        self.texte(b.cx, y, mot, taille, "fond" if plein else couleur, gras=plein, mono=True, ancre="m", autour=True)
        return b

    # --------------------------------------------------------- liaisons ---
    def lien(self, points, couleur="encre", fleche="fin", tirets=False, oblique=False, epaisseur=LIAISON, coude=COUDE):
        """Une liaison qui passe par ces points, coudes arrondis. fleche : fin, debut, deux ou None.

        Les segments sont horizontaux ou verticaux, sauf si oblique=True. Une pointe touche ce qu'elle désigne :
        le bord d'une boîte, un nœud, ou un point déclaré par ancre().
        """
        c = css(couleur)
        pts = [tuple(map(float, p)) for p in points]
        if not oblique:
            for (xa, ya), (xb, yb) in zip(pts, pts[1:]):
                if abs(xa - xb) > 0.01 and abs(ya - yb) > 0.01:
                    raise SchemaRefuse(f"{self.nom} : segment oblique ({xa}, {ya}) vers ({xb}, {yb})")
        self.liens.append(list(pts))
        trace = list(pts)
        if fleche in ("fin", "deux"):
            trace[-1] = self._fleche(pts[-2], pts[-1], c)
            self.pointes.append(pts[-1])
        if fleche in ("debut", "deux"):
            trace[0] = self._fleche(pts[1], pts[0], c)
            self.pointes.append(pts[0])
        pointille = f' stroke-dasharray="{style.TIRETS}"' if tirets else ""
        self.brut(f'<path d="{chemin(trace, coude)}" fill="none" stroke="{c}" stroke-width="{n(epaisseur)}"{pointille}/>')

    def _fleche(self, de, vers, c, taille=style.FLECHE, air=1.0):
        """Dessine la pointe et rend le point où le trait doit s'arrêter."""
        long, demi = taille
        dx, dy = vers[0] - de[0], vers[1] - de[1]
        d = math.hypot(dx, dy)
        ux, uy = dx / d, dy / d
        px, py = vers[0] - ux * air, vers[1] - uy * air
        bx, by = px - ux * long, py - uy * long
        creux = long * 0.16                     # l'arrière de la pointe, à peine rentré
        p = [(px, py), (bx - uy * demi, by + ux * demi), (bx + ux * creux, by + uy * creux), (bx + uy * demi, by - ux * demi)]
        self.brut(f'<path d="M{" L".join(f"{n(a)} {n(b)}" for a, b in p)} Z" fill="{c}" stroke="{c}" stroke-width="0.6" stroke-linejoin="round"/>')
        return bx + ux * (creux + 0.5), by + uy * (creux + 0.5)

    def ancre(self, x, y):
        """Déclare un point où une flèche a le droit d'arriver : le bord d'un dessin fait à la main, un mot."""
        self.ancres.append((x, y))
        return x, y

    def noeud(self, x, y, couleur="puissance"):
        """Un point de jonction : ici, et seulement ici, des liaisons se touchent."""
        self.noeuds.append((x, y))
        self.brut(f'<circle cx="{n(x)}" cy="{n(y)}" r="{style.NOEUD}" fill="{css(couleur)}"/>')

    # ------------------------------------------- traits, aplats, cotes ---
    def filet(self, x1, y1, x2, y2, couleur="filet", epaisseur=FILET, tirets=False, libre=False):
        """Un trait de mise en page. libre=True : un texte a le droit de le toucher."""
        if not libre:
            self.obstacles.append(((x1, y1), (x2, y2)))
        pointille = f' stroke-dasharray="{style.POINTILLE}"' if tirets else ""
        self.brut(f'<path d="M{n(x1)} {n(y1)} L{n(x2)} {n(y2)}" stroke="{css(couleur)}" stroke-width="{n(epaisseur)}"{pointille}/>')

    def rappel(self, points, image=False, bout=True):
        """Une ligne de rappel : du point désigné, premier de la liste, jusqu'à son étiquette.

        image=True : elle passe sur une photo ou un rendu ; elle est blanche, bordée de sombre, dans les deux thèmes.
        Le changement se fait en deux appels : la partie sur l'image, puis la partie dehors, bout=False.
        """
        pts = [tuple(map(float, p)) for p in points]
        self.rappels.append(pts)
        d, (x, y) = chemin(pts, 0), pts[0]
        if image:
            self.brut(f'<path d="{d}" fill="none" stroke="#0d1117" stroke-opacity="0.7" stroke-width="{n(FILET * 1.25 + 2.5)}" stroke-linejoin="round"/>'
                      f'<path d="{d}" fill="none" stroke="#ffffff" stroke-width="{n(FILET * 1.25)}" stroke-linejoin="round"/>')
        else:
            self.brut(f'<path d="{d}" fill="none" stroke="{css("second")}" stroke-width="{n(FILET * 1.25)}" stroke-linejoin="round"/>')
        if bout:
            encre, fond = ("#ffffff", "#0d1117") if image else (css("second"), "none")
            self.brut(f'<circle cx="{n(x)}" cy="{n(y)}" r="{style.POINT}" fill="{encre}" stroke="{fond}" stroke-width="1.25"/>')

    def aplat(self, x, y, l, h, couleur="charge", force=1.0, rayon=0):
        """Un rectangle plein, sans bord. force : opacité (0.12 pour une teinte)."""
        self.brut(f'<rect x="{n(x)}" y="{n(y)}" width="{n(l)}" height="{n(h)}" rx="{n(rayon)}" fill="{css(couleur)}" fill-opacity="{n(force)}"/>')

    def cote(self, a, b, contenu, decalage=20, couleur="second", taille="texte"):
        """Une cote horizontale ou verticale entre deux points, décalée de l'objet, son nombre dans le trait.

        decalage > 0 : vers le bas ou la droite ; < 0 : vers le haut ou la gauche. Si le nombre ne tient pas
        entre les flèches, il passe à côté, et les flèches viennent de l'extérieur quand elles non plus.
        """
        (xa, ya), (xb, yb) = a, b
        s, c = (1 if decalage > 0 else -1), css(couleur)
        couchee = abs(ya - yb) < 0.01 or abs(xb - xa) > abs(yb - ya)
        if couchee:
            y = (max(ya, yb) if s > 0 else min(ya, yb)) + decalage
            p, q = (min(xa, xb), y), (max(xa, xb), y)
            rappels = [((xa, ya + 3 * s), (xa, y + 4 * s)), ((xb, yb + 3 * s), (xb, y + 4 * s))]
        else:
            x = (max(xa, xb) if s > 0 else min(xa, xb)) + decalage
            p, q = (x, min(ya, yb)), (x, max(ya, yb))
            rappels = [((xa + 3 * s, ya), (x + 4 * s, ya)), ((xb + 3 * s, yb), (x + 4 * s, yb))]
        for u, v in rappels:
            self.filet(*u, *v, couleur="bord", epaisseur=0.75)
        long = math.dist(p, q)
        place = (self.mesure(contenu, taille) if couchee else TAILLES["texte"]) + 12      # le trou laissé au nombre
        ux, uy = (1, 0) if couchee else (0, 1)
        dedans = long >= 2 * style.POINTE[0] + 6
        trait = lambda u, v: self.brut(f'<path d="M{n(u[0])} {n(u[1])} L{n(v[0])} {n(v[1])}" stroke="{c}" stroke-width="{FILET}"/>')
        if dedans:
            d1, d2 = self._fleche(q, p, c, style.POINTE, 0), self._fleche(p, q, c, style.POINTE, 0)
        else:
            for bout, sens in ((p, -1), (q, 1)):
                loin = bout[0] + sens * 18 * ux, bout[1] + sens * 18 * uy
                trait(self._fleche(loin, bout, c, style.POINTE, 0), loin)
        if long >= place + 2 * style.POINTE[0] + 12:
            m = (p[0] + q[0]) / 2, (p[1] + q[1]) / 2
            for u, v in ((d1, (m[0] - ux * place / 2, m[1] - uy * place / 2)), ((m[0] + ux * place / 2, m[1] + uy * place / 2), d2)):
                trait(u, v)
                self.obstacles.append((u, v))
            self.texte(*m, contenu, taille, ancre="m", autour=True)
        else:
            if dedans:
                trait(d1, d2)
            self.obstacles.append((p, q))
            if couchee:
                x, y, ou = ((p[0] + q[0]) / 2, p[1] + (-7 if s < 0 else 17), "m") if dedans else (q[0] + 24, p[1], "g")
                self.texte(x, y, contenu, taille, ancre=ou, autour=not dedans)
            else:
                self.texte(p[0] + 9 * s, (p[1] + q[1]) / 2, contenu, taille, ancre="g" if s > 0 else "d", autour=True)

    def image(self, clair, x, y, l, h, sombre=None):
        """Une image déjà faite (un cuivre, un rendu 3D), une par thème au besoin : un chemin ou une image Pillow.

        Elle est ramenée ici à la définition exacte du fichier final, un point pour un point, et reste sans perte.
        Une image trop petite est refusée : il lui faut au moins l x DENSITE points de large.
        """
        self.images += 1
        voulu = round(l * DENSITE), round(h * DENSITE)
        for source, cls in ((clair, "clair" if sombre else ""), (sombre, "sombre")):
            if source is None:
                continue
            im = source if isinstance(source, Image.Image) else Image.open(source)
            im = im.convert("RGBA")
            if im.width < voulu[0] * 0.99:
                self.fautes.append(f"le fond posé en ({x:.0f}, {y:.0f}) fait {im.width} px de large, il en faut {voulu[0]}")
            f = io.BytesIO()
            (im if im.size == voulu else im.resize(voulu, Image.LANCZOS)).save(f, "PNG")
            self.brut(f'<image{f" data-theme={chr(34)}{cls}{chr(34)}" if cls else ""} x="{n(x)}" y="{n(y)}" width="{n(l)}" height="{n(h)}"'
                      f' preserveAspectRatio="none" href="data:image/png;base64,{base64.b64encode(f.getvalue()).decode()}"/>')

    def brut(self, svg):
        """Du SVG écrit à la main, avec les couleurs de la charte : fill="var(--puissance)". Jamais de <text>."""
        if "<text" in svg:
            raise SchemaRefuse(f"{self.nom} : un <text> dans brut() ; passer par texte(), qui le met en tracés")
        self.svg.append((False, svg))

    # --------------------------------------------------------- sorties ---
    def fichier(self, theme, avec_textes=True):
        """Le SVG complet d'un thème : autonome, sans police, sans style, sans script."""
        autre = "sombre" if theme == "clair" else "clair"
        corps = "\n".join(s for texte, s in self.svg if (avec_textes or not texte) and f'data-theme="{autre}"' not in s)
        defs = f'<defs>{"".join(self.defs)}</defs>\n' if self.defs else ""
        return style.peindre(f'<svg xmlns="http://www.w3.org/2000/svg" width="{self.l}" height="{self.h}" viewBox="0 0 {self.l} {self.h}">\n'
                             f"{defs}{corps}\n</svg>\n", theme)

    # --------------------------------------------------------- contrôle ---
    def controler(self):
        """Rend la liste des défauts de géométrie."""
        fautes = list(self.fautes)

        def rect(m):
            return m["x"], m["y"], m["x"] + m["l"], m["y"] + m["h"]

        def coupe(seg, r, m=0.0):
            """Le segment passe-t-il dans le rectangle élargi de m ?"""
            (xa, ya), (xb, yb) = seg
            t0, t1 = 0.0, 1.0
            for o, d, lo, hi in ((xa, xb - xa, r[0] - m, r[2] + m), (ya, yb - ya, r[1] - m, r[3] + m)):
                if abs(d) < 1e-9:
                    if not lo < o < hi:
                        return False
                else:
                    a, b = sorted(((lo - o) / d, (hi - o) / d))
                    t0, t1 = max(t0, a), min(t1, b)
            return t1 - t0 > 1e-6

        for i, a in enumerate(self.textes):
            ra = rect(a)
            if ra[0] < 1 or ra[1] < 1 or ra[2] > self.l - 1 or ra[3] > self.h - 1:
                fautes.append(f"« {a['mot']} » sort du cadre {self.l} x {self.h} : {tuple(round(v, 1) for v in ra)}")
            for b in self.textes[i + 1:]:
                rb = rect(b)
                if ra[0] < rb[2] + 3 and rb[0] < ra[2] + 3 and ra[1] < rb[3] + 1 and rb[1] < ra[3] + 1:
                    fautes.append(f"« {a['mot']} » et « {b['mot']} » se touchent")
            for l in self.liens + self.rappels:
                if any(coupe(s, ra, 2) for s in zip(l, l[1:])):
                    fautes.append(f"« {a['mot']} » est coupé par une liaison")
            for s in self.obstacles:
                if coupe(s, ra, 1.5):
                    fautes.append(f"« {a['mot']} » est coupé par un filet")
            for b in self.boites:
                dehors = ra[2] <= b.x - 2 or ra[0] >= b.x2 + 2 or ra[3] <= b.y - 2 or ra[1] >= b.y2 + 2
                dedans = ra[0] >= b.x + 3 and ra[2] <= b.x2 - 3 and ra[1] >= b.y + 2 and ra[3] <= b.y2 - 2
                if not dehors and not dedans:
                    fautes.append(f"« {a['mot']} » touche le bord de la boîte « {b.nom} »")

        for i, a in enumerate(self.boites):
            if a.x < 0.5 or a.y < 0.5 or a.x2 > self.l - 0.5 or a.y2 > self.h - 0.5:
                fautes.append(f"la boîte « {a.nom} » sort du cadre")
            for b in self.boites[i + 1:]:
                separes = a.x2 <= b.x or b.x2 <= a.x or a.y2 <= b.y or b.y2 <= a.y
                ab = a.x >= b.x and a.x2 <= b.x2 and a.y >= b.y and a.y2 <= b.y2
                ba = b.x >= a.x and b.x2 <= a.x2 and b.y >= a.y and b.y2 <= a.y2
                if not (separes or ab or ba):
                    fautes.append(f"les boîtes « {a.nom} » et « {b.nom} » se chevauchent")

        for l in self.liens:
            for s in zip(l, l[1:]):
                for b in self.boites:
                    if coupe(s, (b.x, b.y, b.x2, b.y2), -1):
                        fautes.append(f"une liaison traverse la boîte « {b.nom} » vers {s[1]}")
                for p in s:
                    if not (0 <= p[0] <= self.l and 0 <= p[1] <= self.h):
                        fautes.append(f"une liaison sort du cadre en {p}")

        def touche(p):
            """La pointe est-elle posée sur quelque chose ?"""
            for b in self.boites:
                if b.x - 1.5 <= p[0] <= b.x2 + 1.5 and b.y - 1.5 <= p[1] <= b.y2 + 1.5:
                    return True
            return any(math.dist(p, q) < 1.5 for q in (*self.noeuds, *self.ancres))

        fautes += [f"une flèche n'arrive sur rien en ({p[0]:.1f}, {p[1]:.1f})" for p in self.pointes if not touche(p)]

        traits = self.liens + self.rappels      # une ligne de rappel peut passer sur un objet, pas sur un trait
        for i, la in enumerate(traits):
            for lb in traits[i + 1:]:
                suite = i >= len(self.liens) and math.dist(la[-1], lb[0]) < 0.1     # les deux parties d'un même rappel
                for (a, b) in zip(la, la[1:]):
                    for (c, d) in zip(lb, lb[1:]):
                        p = _croisement(a, b, c, d)
                        if p and not (suite and math.dist(p, lb[0]) < 1) and not any(abs(p[0] - x) < 1 and abs(p[1] - y) < 1 for x, y in self.noeuds):
                            fautes.append(f"deux liaisons se touchent sans nœud en ({p[0]:.0f}, {p[1]:.0f})")
                        # superposées sur une longueur, même avec un nœud
                        for k in (0, 1):
                            if all(abs(q[k] - a[k]) < 1 for q in (b, c, d)):
                                j = 1 - k
                                if min(max(a[j], b[j]), max(c[j], d[j])) - max(min(a[j], b[j]), min(c[j], d[j])) > 1:
                                    fautes.append(f"deux liaisons se superposent près de ({a[0]:.0f}, {a[1]:.0f})")
        return list(dict.fromkeys(fautes))

    def controler_fond(self, im, theme):
        """Rend les défauts vus sous les lettres, dans le dessin rendu sans ses textes : contraste, trait qui passe."""
        fautes, k = [], im.width / self.l
        for page in style.PAGES[theme]:
            fond = Image.new("RGBA", im.size, page)
            fond.alpha_composite(im)
            for a in self.textes:
                encre = style.rvb(COULEURS[a["couleur"]][THEMES[theme]])
                r = [round(v * k) for v in (a["x"] - 0.5, a["y"] - 0.5, a["x"] + a["l"] + 0.5, a["y"] + a["h"] + 0.5)]
                bout = fond.crop(r).convert("RGB")
                tons = sorted(bout.getcolors(bout.width * bout.height), reverse=True)
                total, courant = bout.width * bout.height, tons[0][1]
                # le pire contraste, une fois écartés les 2 % de points les plus mauvais
                notes = sorted((style.contraste(encre, c), q) for q, c in tons)
                vus, pire = 0, notes[-1][0]
                for note, q in notes:
                    vus += q
                    if vus > 0.02 * total:
                        pire = note
                        break
                if pire < style.CONTRASTE:
                    fautes.append(f"« {a['mot']} » manque de contraste : {pire:.1f} sur la page {page}, il faut {style.CONTRASTE}")
                loin = sum(q for q, c in tons if max(abs(u - v) for u, v in zip(c, courant)) > 26)
                if not a["libre"] and loin > 0.015 * total:
                    fautes.append(f"« {a['mot']} » n'a pas un fond uni ({100 * loin / total:.0f} % s'en écarte) : un trait passe dessous ?")
        return list(dict.fromkeys(fautes))


def chemin(points, coude=COUDE):
    """Le tracé d'une ligne brisée, ses coudes arrondis."""
    d = f"M{n(points[0][0])} {n(points[0][1])}"
    for a, b, c in zip(points, points[1:], points[2:]):
        la, lc = math.dist(a, b), math.dist(b, c)
        r = min(coude, la / 2, lc / 2)
        if r < 0.5:
            d += f" L{n(b[0])} {n(b[1])}"
            continue
        p = [b[i] + (a[i] - b[i]) * r / la for i in (0, 1)]
        q = [b[i] + (c[i] - b[i]) * r / lc for i in (0, 1)]
        d += f" L{n(p[0])} {n(p[1])} Q{n(b[0])} {n(b[1])} {n(q[0])} {n(q[1])}"
    return d + f" L{n(points[-1][0])} {n(points[-1][1])}"


def _croisement(a, b, c, d):
    r, s = (b[0] - a[0], b[1] - a[1]), (d[0] - c[0], d[1] - c[1])
    det = r[0] * s[1] - r[1] * s[0]
    if abs(det) < 1e-9:
        return None
    q = (c[0] - a[0], c[1] - a[1])
    u, v = (q[0] * s[1] - q[1] * s[0]) / det, (q[0] * r[1] - q[1] * r[0]) / det
    if -1e-6 <= u <= 1 + 1e-6 and -1e-6 <= v <= 1 + 1e-6:
        return a[0] + u * r[0], a[1] + u * r[1]
    return None


# --------------------------------------------------------------- navigateur ---
def navigateur():
    """Edge ou Chrome. La variable NAVIGATEUR passe avant tout."""
    essais = [
        os.environ.get("NAVIGATEUR"),
        r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
        r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
        r"C:\Program Files\Google\Chrome\Application\chrome.exe",
        "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
        "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
        *(shutil.which(nom) for nom in ("microsoft-edge", "google-chrome", "chromium", "chromium-browser")),
    ]
    for e in essais:
        if e and Path(e).exists():
            return e
    raise SystemExit("Ni Edge ni Chrome trouvé : donner son chemin dans la variable NAVIGATEUR.")


def photographier(svg, l, h, densite, dossier, page=None, marge=0):
    """Le SVG affiché comme sur GitHub, par une balise <img>, puis photographié ; rend une image Pillow."""
    d = Path(tempfile.mkdtemp(dir=dossier))
    (d / "s.svg").write_text(svg, encoding="utf-8")
    (d / "p.html").write_text(f'<!doctype html><meta charset="utf-8"><style>*{{margin:0;padding:0}}html{{min-height:100vh}}html,body{{background:{page or "transparent"}}}'
                              f'img{{display:block;margin:{marge}px;width:{l}px;height:auto}}</style><img src="s.svg" alt="">', encoding="utf-8")
    commande = [navigateur(), "--headless=new", "--disable-gpu", "--no-first-run", "--hide-scrollbars", "--disable-extensions",
                "--disable-lcd-text", "--force-color-profile=srgb", f"--user-data-dir={d / 'profil'}", f"--force-device-scale-factor={densite}",
                "--default-background-color=00000000", f"--screenshot={d / 'p.png'}",
                # fenêtre plus haute que la page : l'image est coupée au pixel ensuite
                f"--window-size={max(500, l + 2 * marge)},{math.ceil(h + 2 * marge) + 120}", (d / "p.html").as_uri()]
    subprocess.run(commande, capture_output=True, timeout=240)
    if not (d / "p.png").exists():
        raise SchemaRefuse("le navigateur n'a pas rendu d'image")
    im = Image.open(d / "p.png").convert("RGBA")
    voulu = round((l + 2 * marge) * densite), round((h + 2 * marge) * densite)
    if im.width < voulu[0] or im.height < voulu[1]:
        raise SchemaRefuse(f"capture de {im.size}, il en faut {voulu}")
    return im.crop((0, 0, *voulu))


# ------------------------------------------------------------------ schéma ---
class Schema:
    """nom : celui du fichier, sans extension. dessin : fonction qui reçoit la Page.

    largeur : celle de la colonne du README, sauf raison précise.
    langues : ("fr", "en") par défaut ; ("fr",) pour une image sans aucun mot.
    sortie : le sous-dossier de docs/ (et de docs/en/).
    """

    def __init__(self, nom, hauteur, dessin, largeur=FEUILLE, langues=("fr", "en"), sortie="img/schemas"):
        self.nom, self.h, self.l, self.dessin = nom, round(hauteur), largeur, dessin
        self.langues, self.sortie = langues, sortie

    def chemin(self, langue, theme, suffixe=".png", racine=DOCS):
        base = Path(racine) / "en" if langue == "en" else Path(racine)
        return base / self.sortie / f"{self.nom}{'-dark' if theme == 'sombre' else ''}{suffixe}"

    def rendre(self, apercu=None, racine=DOCS):
        """Contrôle puis écrit toutes les variantes ; rend la liste des fichiers. racine : écrire ailleurs que dans docs/."""
        global _langue
        faits, pages = [], {}
        try:
            for _langue in self.langues:
                p = pages[_langue] = Page(self.nom, self.l, self.h)
                self.dessin(p)
                self._refuser(_langue, p.controler())
        finally:
            _langue = "fr"
        variantes = [(langue, theme) for langue in self.langues for theme in THEMES]
        with tempfile.TemporaryDirectory(prefix="schema-", ignore_cleanup_errors=True) as tmp, ThreadPoolExecutor(4) as ex:
            # tout contrôler avant d'écrire
            nus = ex.map(lambda v: photographier(pages[v[0]].fichier(v[1], avec_textes=False), self.l, self.h, 3, tmp), variantes)
            for (langue, theme), im in zip(variantes, nus):
                self._refuser(langue, pages[langue].controler_fond(im, theme))
            finis = ex.map(lambda v: photographier(pages[v[0]].fichier(v[1]), self.l, self.h, DENSITE, tmp), variantes)
            for (langue, theme), im in zip(variantes, finis):
                self._verifier(im, pages[langue].images)
                svg, png = (self.chemin(langue, theme, s, racine) for s in (".svg", ".png"))
                svg.parent.mkdir(parents=True, exist_ok=True)
                svg.write_text(pages[langue].fichier(theme), encoding="utf-8", newline="\n")
                im.save(png, optimize=True)
                faits += [svg, png]
            if apercu:
                self._apercu(Path(apercu), pages, tmp, racine)
        return faits

    def _refuser(self, langue, fautes):
        if fautes:
            raise SchemaRefuse(f"{self.nom} ({langue}) : {len(fautes)} défaut(s)\n  - " + "\n  - ".join(fautes))

    def _verifier(self, im, images):
        l, h = im.size
        alpha = im.getchannel("A")
        # une image posée (la carte, un cuivre) peut couvrir la feuille : ses bords restent contrôlés
        if alpha.histogram()[0] < (0.05 if images else 0.3) * l * h:
            raise SchemaRefuse(f"{self.nom} : le fond n'est pas transparent")
        x0, y0, x1, y1 = alpha.getbbox()
        if x0 == 0 or y0 == 0 or x1 == l or y1 == h:
            raise SchemaRefuse(f"{self.nom} : le dessin touche le bord de l'image {(x0, y0, x1, y1)} et risque d'être coupé")
        vides = {"à gauche": x0, "en haut": y0, "à droite": l - x1, "en bas": h - y1}
        for cote, v in vides.items():
            if v > 16 * DENSITE:
                print(f"  {self.nom} : {v // DENSITE} unités vides {cote}")

    def _apercu(self, dossier, pages, tmp, racine):
        """Chaque variante sur le fond de GitHub qui la reçoit : l'image entière, puis à sa taille d'affichage."""
        dossier.mkdir(parents=True, exist_ok=True)
        for langue in self.langues:
            for theme in THEMES:
                fond, base = style.PAGES[theme][0], f"{self.nom}-{langue}-{theme}"
                im = Image.open(self.chemin(langue, theme, racine=racine))
                f = Image.new("RGBA", (im.width + 120, im.height + 120), fond)
                f.alpha_composite(im, (60, 60))
                f.convert("RGB").save(dossier / f"{base}.png")
                for nom, l, densite in (("ordinateur", 880, 1), ("telephone", 360, 3)):
                    photographier(pages[langue].fichier(theme), l, self.h * l / self.l, densite, tmp, fond, 16).convert("RGB").save(dossier / f"{base}-{nom}.png")
