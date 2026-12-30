# -*- coding: utf-8 -*-
"""La carte ouverte en étages : le film et le fond du schéma « couches ».

    python docs/tools/scene3d/couches.py film                              docs/anim et docs/en/anim
    python docs/tools/scene3d/couches.py fixe                              le fond du schéma, puis schemas/tout.py couches
    python docs/tools/scene3d/couches.py film --brouillon --sortie dossier/
    python docs/tools/scene3d/couches.py --instant 4.4 --sortie dossier/   une image du film

--images dossier/ garde les images rendues ; avec le même dossier, la commande suivante ne refait que les noms et les fichiers.
Il faut ce que demande rendre.py, ffmpeg (libaom, libx265), PyMuPDF, et pygerber au premier passage.
"""
import argparse, io, json, os, shutil, subprocess, sys, tempfile, urllib.parse
from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor
import pymupdf
from PIL import Image

sys.dont_write_bytecode = True
ICI = os.path.dirname(os.path.abspath(__file__))
OUTILS = os.path.dirname(ICI)
sys.path[:0] = [ICI, os.path.join(OUTILS, 'schemas'), os.path.join(OUTILS, 'atelier')]
import monter, photos, rendre, style                                                              # noqa: E402
from sources.etages import ETAGES                                                         # noqa: E402
from sources.fabrication import percages                                                  # noqa: E402

SOURCES = os.path.join(OUTILS, 'schemas', 'sources')
ANIM = os.path.join(rendre.DEPOT, 'docs', 'anim')
PORTS = range(8420, 8430)
LOT = 60
# orbite : [tour, hauteur] en degrés ; le reste est expliqué dans studio.js
VUE = {'orbite': [-74, 31], 'lumiere': [1.55, 1.75], 'reflets': .45, 'cle': [-.1, .32, 1]}
# Le vide ouvert sous chaque étage, en mm ; les accus restent posés. Un pas régulier entre les couches, et assez
# de place sous les composants pour qu'ils ne se confondent pas avec le vernis.
ECARTS = {'composants': 41, 'vernis': 16, 'cuivre1': 16, 'cuivre2': 16, 'cuivre3': 16, 'cuivre4': 16, 'vernis_dessous': 15, 'supports': 21}
# L'image fixe est vue de plus près et n'a pas à bouger : ses écarts sont un peu plus serrés.
FIXE = {'largeur': 3800, 'cadre': 118, 'passes': 900,
        'ecarts': {'composants': 41, 'vernis': 14.5, 'cuivre1': 14.5, 'cuivre2': 14.5, 'cuivre3': 14.5, 'cuivre4': 14.5, 'vernis_dessous': 13, 'supports': 18}}

# ---------------------------------------------------------------- le film ---
IPS = monter.IPS
LARGEUR, HAUTEUR, PASSES = 3072, 3840, 400
# le cadre : sa largeur en mm et le point visé, carte fermée puis ouverte ; ouverte, elle laisse la place des noms à droite
FERMEE, OUVERTE = (130, (50, 30, 12)), (175, (68, 30, 94))
# secondes : fermée ; à l'ouverture, le trajet d'un étage et le retard du suivant ; ouverte ; à la fermeture, les mêmes
REPOS, OUVRE, TIENT, FERME = 1.5, (1.9, .42), 5.0, (1.5, .24)
N = len(ECARTS)
# La largeur dans le README : la plus grande que tienne un navigateur pour ce film, où tout bouge (mesures dans README.md).
# Les formats sont ceux de monter.py, communs à toutes les animations.
PAGE = 1080
T_OUVRE, T_FERME = OUVRE[0] + OUVRE[1] * (N - 1), FERME[0] + FERME[1] * (N - 1)
CALE = .2                                               # le cadre finit de se poser juste après la carte
DUREE = REPOS + T_OUVRE + TIENT + T_FERME + CALE


def doux(u, avance=1.3):
    """Le mouvement : un départ sans à-coup, une arrivée plus longue que le départ. Vitesse et accélération nulles aux deux bouts."""
    u = 1 - (1 - min(1, max(0, u))) ** avance
    return u * u * u * (u * (6 * u - 15) + 10)


def instant(t):
    """La carte à l'instant t : (l'ouverture de chaque écart, la présence de chaque nom, l'avance du cadre), de 0 à 1.

    Le film commence sur la carte fermée, s'ouvre de haut en bas, tient, et se referme de bas en haut.
    Un nom apparaît quand son étage est détaché, et s'efface juste avant qu'il ne rejoigne les autres.
    Le cadre s'écarte avant le premier nom, et ne revient qu'après le dernier : un nom ne passe jamais sur la carte.
    """
    t = t % DUREE
    if t <= REPOS + T_OUVRE + TIENT / 2:
        t -= REPOS
        ouverts = [doux((t - i * OUVRE[1]) / OUVRE[0]) for i in range(N)]
        noms = [doux((t - i * OUVRE[1] - .5 * OUVRE[0]) / .5, 1) for i in range(N)]
        return ouverts, noms + [doux((t - (N - 1) * OUVRE[1] - .8 * OUVRE[0]) / .5, 1)], doux((t + .2) / 1.9, 1)
    t -= REPOS + T_OUVRE + TIENT
    ouverts = [1 - doux((t - (N - 1 - i) * FERME[1]) / FERME[0]) for i in range(N)]
    noms = [1 - doux((t - (N - 1 - i) * FERME[1]) / .3, 1) for i in range(N)]
    return ouverts, noms + [1 - doux(t / .3, 1)], 1 - doux((t - T_FERME - CALE + 1.9) / 1.9, 1)


def pose(ouverts, recul, fermee=FERMEE, ouverte=OUVERTE):
    """La hauteur de chaque étage et le cadre, pour une ouverture donnée de chaque écart."""
    vides = [v * u for v, u in zip(ECARTS.values(), ouverts)]
    k = sum(vides) / sum(ECARTS.values())
    entre = lambda a, b, k: round(a + (b - a) * k, 4)
    (l0, (x0, y0, z0)), (l1, (x1, y1, z1)) = fermee, ouverte
    return {'z': [round(sum(vides[i:]), 4) for i in range(N + 1)], 'cadre': entre(l0, l1, recul), 'cible': [entre(x0, x1, recul), entre(y0, y1, recul), entre(z0, z1, k)]}


# --------------------------------------------------------------- le rendu ---
class Tirage(rendre.Rendu):
    """Le serveur de rendre.py, qui garde la transparence et reçoit les points où accrocher les noms."""

    def range(self, c, i, octets):
        c = self.commandes[c]
        im = Image.open(io.BytesIO(octets)).convert('RGBA' if c['transparent'] else 'RGB')
        im.save(c['sortie'] % i if '%' in c['sortie'] else c['sortie'], compress_level=1)

    def cree(self, port):
        serveur, soi = super().cree(port), self
        soi.points = {}
        pere = serveur.RequestHandlerClass

        class H(pere):
            def do_POST(self):
                u = urllib.parse.urlparse(self.path)
                if u.path != '/points':
                    return super().do_POST()
                soi.points[int(u.query[2:])] = json.loads(self.rfile.read(int(self.headers['Content-Length'])))
                self.send_response(200); self.send_header('Content-Length', '0'); self.end_headers()
        serveur.RequestHandlerClass = H
        return serveur


def rend(poses, largeur, hauteur, passes, sortie, transparent=False):
    """Rend ces poses par couches.html, dans le fichier ou les fichiers « sortie » (%04d) ; donne, pour chacune, le point
    d'accroche de chaque étage, en pixels.

    Un navigateur garde en mémoire toutes les images qu'il a envoyées : on le relance toutes les LOT images.
    """
    photos.cuivre()
    three = os.environ.get('THREE', os.path.join(rendre.DEPOT, 'tools', 'banc', 'node_modules', 'three'))

    def lot(debut):
        commande = {'n': 0, 'vue': VUE, 'poses': poses[debut:debut + LOT], 'debut': debut, 'largeur': largeur, 'hauteur': hauteur, 'passes': passes,
                    'sortie': sortie, 'transparent': transparent, 'trous': percages()}
        r = Tirage({}, [commande], three, PORTS)
        profil = tempfile.mkdtemp(prefix='couches-')
        nav = subprocess.Popen([rendre.navigateur(), '--headless=new', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--force_high_performance_gpu', '--no-first-run',
                                '--disable-background-timer-throttling', '--user-data-dir=' + profil, 'http://127.0.0.1:%d/docs/tools/scene3d/couches.html' % r.port],
                               stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        try:
            ok = r.fini.wait(3600)
        finally:
            rendre.ferme(nav, os.path.basename(profil)); r.serveur.shutdown(); r.serveur.server_close(); shutil.rmtree(profil, ignore_errors=True)
        return r.points if ok and not r.erreurs else None

    points, debuts = {}, range(0, len(poses), LOT)
    with ThreadPoolExecutor(2) as e:
        for debut, p in zip(debuts, e.map(lambda d: lot(d) or lot(d), debuts)):                # un second essai
            if not p:
                sys.exit("Le rendu des couches a échoué, à partir de l'image %d." % debut)
            points.update(p)
    return [points[i] for i in range(len(poses))]


# --------------------------------------------------------------- les noms ---
# en pixels du film : le bord gauche des noms, le corps du nom et de sa précision, l'épaisseur du trait, le rayon du point
NOM = {'x': 2360, 'nom': 92, 'precision': 74, 'trait': 5, 'point': 15}


def noms(points, presences, langue):
    """Le SVG des noms d'une image. Les lettres sont celles de la charte des schémas, en tracés."""
    encre, second = (style.COULEURS[c][0] for c in ('encre', 'second'))
    s = []
    for (etage, textes), a in zip(ETAGES.items(), presences):
        if a <= 0:
            continue
        x, y = points[etage]; (nom, precision), g = textes[langue], NOM
        bout = g['x'] - 34
        fin = x + (bout - x) * a                                   # le trait se tire de l'étage vers son nom
        # la précision est à 82 % : elle reste lisible sur l'ombre du sol, où le gris de la charte manque de contraste
        s.append('<g opacity="%.4f"><path d="M%.3f %.3fH%.3f" stroke="%s" stroke-width="%s"/><circle cx="%.3f" cy="%.3f" r="%s" fill="#fff" stroke="%s" stroke-width="%s"/>'
                 % (a, x, y, fin, second, g['trait'], x, y, g['point'], encre, g['trait']))
        for mot, corps, gras, couleur, dy in ((nom, g['nom'], True, encre, -10), (precision, g['precision'], False, encre, 10 + .72 * g['precision'])):
            s.append('<path transform="translate(%.3f %.3f)" fill="%s" fill-opacity="%s" d="%s"/>' % (g['x'], y + dy, couleur, 1 if gras else .82, style.tracer(mot, corps, gras)[0]))
        s.append('</g>')
    return '<svg xmlns="http://www.w3.org/2000/svg" width="%d" height="%d" viewBox="0 0 %d %d">%s</svg>' % (LARGEUR, HAUTEUR, LARGEUR, HAUTEUR, ''.join(s)) if s else None


def pose_noms(im, svg):
    """Les noms posés sur l'image, lissés à leur place exacte."""
    if svg:
        p = pymupdf.open('svg', svg.encode())[0].get_pixmap(alpha=True, matrix=pymupdf.Matrix(im.width / LARGEUR, im.width / LARGEUR))
        calque = Image.frombytes('RGBa', (p.width, p.height), p.samples).convert('RGBA')
        im = im.convert('RGBA'); im.alpha_composite(calque); im = im.convert('RGB')
    return im


# ------------------------------------------------------------ le schéma ---
def fixe(sortie, brouillon=False):
    """Le fond du schéma : la pile ouverte, sans sol ni fond, coupée au plus juste, et le point d'accroche de chaque étage."""
    r = FIXE; l = r['largeur'] // (4 if brouillon else 1); h = round(l * 1.8); f = os.path.join(sortie, 'couches.png')
    vides = list(r['ecarts'].values())
    z = [sum(vides[i:]) for i in range(N + 1)]
    points = rend([{'z': z, 'cadre': r['cadre'], 'cible': [51, 30, z[0] / 2 + 14]}], l, h, 60 if brouillon else r['passes'], f, True)[0]
    im = Image.open(f); x0, y0, x1, y1 = im.getchannel('A').point(lambda a: 255 * (a > 8)).getbbox()
    if x0 == 0 or y0 == 0 or x1 == l or y1 == h:
        sys.exit('La pile sort du cadre : %s sur %s' % ((x0, y0, x1, y1), (l, h)))
    im = im.crop((x0, y0, x1, y1)); im.save(f, optimize=True)
    # les points, en fraction de la largeur de l'image
    points = {n: [round((x - x0) / im.width, 5), round((y - y0) / im.width, 5)] for n, (x, y) in points.items()}
    with open(os.path.join(sortie, 'couches.json'), 'w', encoding='utf-8', newline='\n') as g:
        json.dump({'taille': im.size, 'etages': points}, g, indent=1)
    print('%s  %dx%d  %d Ko' % (f, *im.size, os.path.getsize(f) // 1024))


# ---------------------------------------------------------------- le film ---
def etapes():
    """Les images du film, sans les doublons : [(instant, nombre de soixantièmes de seconde)]. Un arrêt n'est qu'une image, montrée longtemps."""
    suite = []
    for k in range(round(DUREE * IPS)):
        e = instant(k / IPS)
        if suite and suite[-1][0] == e:
            suite[-1][1] += 1
        else:
            suite.append([e, 1])
    return suite


def habille(tache):
    source, cible, points, presences, langue = tache
    pose_noms(Image.open(source), noms(points, presences, langue)).save(cible, compress_level=1)


def film(sortie, brouillon, garde):
    suite = etapes(); durees = [n for _, n in suite]
    dossier = garde or tempfile.mkdtemp(prefix='couches-film-'); os.makedirs(dossier, exist_ok=True)
    try:
        nues, repere = os.path.join(dossier, '%04d.png'), os.path.join(dossier, 'points.json')
        if not os.path.isfile(repere):
            points = rend([pose(e[0], e[2]) for e, _ in suite], LARGEUR, HAUTEUR, 32 if brouillon else PASSES, nues)
            with open(repere, 'w') as g:
                json.dump(points, g)
        with open(repere) as g:
            points = json.load(g)
        for langue, sous in enumerate(('fr', 'en')):
            os.makedirs(os.path.join(dossier, sous), exist_ok=True); images = os.path.join(dossier, sous, '%04d.png')
            with ProcessPoolExecutor(max(1, (os.cpu_count() or 4) // 2)) as e:
                list(e.map(habille, [(nues % i, images % i, points[i], suite[i][0][1], langue) for i in range(len(suite))]))
            cible = sortie if sous == 'fr' else os.path.join(os.path.dirname(sortie), 'en', os.path.basename(sortie))
            monter.monte('couches', images, durees, cible, PAGE)
    finally:
        if not garde:
            shutil.rmtree(dossier, ignore_errors=True)


if __name__ == '__main__':
    p = argparse.ArgumentParser(description='La carte ouverte en étages.')
    p.add_argument('quoi', nargs='?', choices=['film', 'fixe', 'tout'], default='tout')
    p.add_argument('--brouillon', action='store_true')
    p.add_argument('--instant', type=float, nargs='+'); p.add_argument('--sortie'); p.add_argument('--images')
    a = p.parse_args()
    if a.sortie:
        os.makedirs(a.sortie, exist_ok=True)
    if a.instant:
        for t in a.instant:
            e = instant(t); f = os.path.join(a.sortie or '.', 'couches-%05.2f.png' % t)
            points = rend([pose(e[0], e[2])], LARGEUR, HAUTEUR, 60 if a.brouillon else PASSES, f)[0]
            habille((f, f, points, e[1], 0)); print(f)
        sys.exit()
    if a.quoi != 'film':
        fixe(a.sortie or SOURCES, a.brouillon)
    if a.quoi != 'fixe':
        film(os.path.abspath(a.sortie or ANIM), a.brouillon, a.images)
