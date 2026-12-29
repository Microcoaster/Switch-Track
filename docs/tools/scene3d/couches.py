# -*- coding: utf-8 -*-
"""La carte ouverte en étages : composants, vernis, quatre couches de cuivre, supports, accus.

    python docs/tools/scene3d/couches.py film       l'animation            docs/anim/couches.webp
    python docs/tools/scene3d/couches.py fixe       les fonds du schéma    docs/tools/schemas/sources/couches.png et .json
    python docs/tools/scene3d/couches.py            les deux

    --palette nom      logique (par défaut), actuelle, teintes ou cuivre-uni : voir PALETTES
    --brouillon        petites images, peu de passes
    --instant t        seulement cet instant du film, en secondes, dans une image PNG
    --sortie dossier   écrire ailleurs
    --images dossier   garder les images du film, ou reprendre celles d'un montage précédent

Le cuivre vient des Gerber, par ../schemas/sources/refaire.py cuivre : à relancer d'abord si la carte change.
Le vernis et ses ouvertures en viennent aussi, par ../atelier/cuivre.py, relancé ici quand il le faut (pygerber).
Les trous viennent des fichiers de perçage ; les composants, la sérigraphie et les accus, du modèle 3D.
La scène est dans couches.html, le studio dans studio.js. Il faut ce que demande rendre.py, et numpy.
"""
import argparse, io, json, os, shutil, struct, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
from PIL import Image

sys.dont_write_bytecode = True
ICI = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [ICI, os.path.join(os.path.dirname(ICI), 'schemas'), os.path.join(os.path.dirname(ICI), 'atelier')]
import monter, photos, rendre                                                             # noqa: E402
from sources.fabrication import percages                                                  # noqa: E402

SOURCES = os.path.join(os.path.dirname(ICI), 'schemas', 'sources')
PORTS = range(8420, 8430)
# Les couleurs. circuit : l'isolant entre les cuivres, de la même teinte pour les quatre couches ; cuivre : une seule
# teinte, ou cuivres, une par couche, avec dans pastilles ce qu'elles donnent une fois rendues, pour le schéma.
PALETTES = {
    'logique': {'cuivre': '#a8552a', 'circuit': '#a9a582'},                               # le cuivre et la fibre de verre, tels quels
    'actuelle': {'cuivre': '#ad5d2c', 'circuit': '#0e2f20'},
    'teintes': {'cuivres': ['#963f3a', '#668a66', '#5b8cbb', '#cfa452'], 'circuit': '#1d2125', 'pastilles': ['#ba5e5b', '#7ba17d', '#6896bf', '#e5b968']},
    'cuivre-uni': {'cuivre': '#ad5d2c', 'circuit': '#4d2c1c'},
}
PALETTE = 'logique'
# orbite : [tour, hauteur] en degrés
VUE = {'orbite': [-72, 32], 'lumiere': [1.55, 1.75], 'reflets': .45, 'cle': [-.4, .22, 1]}
# Le vide ouvert sous chaque étage, en mm, de haut en bas ; les accus restent posés.
ETAGES = {'composants': 21, 'vernis': 20, 'cuivre1': 20, 'cuivre2': 20, 'cuivre3': 20, 'cuivre4': 9, 'vernis_dessous': 14, 'supports': 20}
# cadre : la largeur de l'image en mm, carte fermée puis ouverte
FIXE = {'largeur': 2400, 'passes': 900}
# qualite : en mouvement, à l'arrêt ; la première baisse tant que le fichier dépasse son poids
FILM = {'largeur': 1040, 'hauteur': 1160, 'cadre': (138, 175), 'passes': 504, 'ips': 20, 'qualite': (36, 88), 'poids': 3.45e6}
REPOS, TRAJET, RETARD, TIENT = 1, 1.8, .1, 2.9                  # secondes : fermée, le trajet d'un étage, le retard du suivant, ouverte
OUVRE = TRAJET + RETARD * (len(ETAGES) - 1)
DUREE = REPOS + OUVRE + TIENT + OUVRE
OBTURATEUR, POSES = .6, 9                                         # la part du temps d'une image où le mouvement s'inscrit, et en combien de poses


def pose(t, cadre):
    """La carte à l'instant t : fermée, ouverte de haut en bas, tenue, puis refermée par le chemin inverse."""
    t = round((t - REPOS / 2) % DUREE, 6)
    t = min(t, max(0, round(2 * OUVRE + TIENT - t, 6)), OUVRE)               # la fermeture est l'ouverture à l'envers
    vides, total = [], sum(ETAGES.values())
    for i, vide in enumerate(ETAGES.values()):
        u = min(1, max(0, (t - i * RETARD) / TRAJET))
        vides.append(vide * u * u * u * (u * (6 * u - 15) + 10))   # départ et arrivée sans à-coup
    z = [round(sum(vides[i:]), 4) for i in range(len(vides) + 1)]
    return {'z': z, 'cadre': round(cadre[0] + (cadre[1] - cadre[0]) * z[0] / total, 4), 'vise': round((z[0] + 30) / 2, 4)}


class Tirage(rendre.Rendu):
    """Le serveur de rendre.py, qui garde la transparence et reçoit les points de repère."""
    points = None

    def range(self, c, i, octets):
        c = self.commandes[c]
        im = self.avant.get('im') if octets is None else Image.open(io.BytesIO(octets)).convert('RGBA' if c['transparent'] else 'RGB')
        self.avant['im'] = im
        im.save(c['sortie'] % i if '%' in c['sortie'] else c['sortie'])

    def cree(self, port):
        serveur, soi = super().cree(port), self
        pere = serveur.RequestHandlerClass

        class H(pere):
            def do_POST(self):
                if self.path != '/points':
                    return super().do_POST()
                soi.points = json.loads(self.rfile.read(int(self.headers['Content-Length'])))
                self.send_response(200); self.send_header('Content-Length', '0'); self.end_headers()
        serveur.RequestHandlerClass = H
        return serveur


def rend(vue, images, largeur, hauteur, passes, sortie, transparent):
    photos.cuivre()
    commande = {'n': 0, 'vue': 'pile', 'images': images, 'largeur': largeur, 'hauteur': hauteur, 'passes': passes, 'sortie': sortie,
                'transparent': transparent, 'trous': percages(0.5)}
    three = os.environ.get('THREE', os.path.join(rendre.DEPOT, 'tools', 'banc', 'node_modules', 'three'))
    r = Tirage({'pile': vue}, [commande], three, PORTS)
    profil = tempfile.mkdtemp(prefix='couches-')
    nav = subprocess.Popen([rendre.navigateur(), '--headless=new', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--force_high_performance_gpu', '--no-first-run',
                            '--disable-background-timer-throttling', '--user-data-dir=' + profil, 'http://127.0.0.1:%d/docs/tools/scene3d/couches.html' % r.port],
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        ok = r.fini.wait(3600)
    finally:
        rendre.ferme(nav, os.path.basename(profil)); r.serveur.shutdown(); r.serveur.server_close(); shutil.rmtree(profil, ignore_errors=True)
    if r.erreurs or not ok:
        sys.exit('Le rendu des couches a échoué.')
    return r.points


def vue(t, ips):
    """Une image du film : une pose à l'arrêt, plusieurs en mouvement, toujours dans le même ordre à l'aller et au retour."""
    poses = {json.dumps(p): p for p in (pose(t + OBTURATEUR / ips * (k / (POSES - 1) - .5), FILM['cadre']) for k in range(POSES))}
    return sorted(poses.values(), key=lambda p: p['z']) if len(poses) == POSES else [pose(t, FILM['cadre'])]


def fixe(sortie, palette, brouillon):
    l = FIXE['largeur']; h = round(l * 1.75); f = os.path.join(sortie, 'couches.png')
    ouverte = pose(REPOS / 2 + OUVRE + TIENT / 2, (0, 118))
    points = rend({**VUE, **palette}, [[ouverte]], l, h, 60 if brouillon else FIXE['passes'], f, True)
    # l'image au plus juste ; les points suivent, en fraction de sa largeur
    im = Image.open(f); x0, y0, x1, y1 = im.getchannel('A').point(lambda a: 255 * (a > 8)).getbbox()
    if x0 == 0 or y0 == 0 or x1 == l or y1 == h:
        sys.exit('La pile sort du cadre : %s' % ((x0, y0, x1, y1),))
    im = im.crop((x0, y0, x1, y1)); im.save(f, optimize=True)
    points = {n: [round((x - x0) / im.width, 5), round((y - y0) / im.width, 5)] for n, (x, y) in points.items()}
    with open(os.path.join(sortie, 'couches.json'), 'w', encoding='utf-8') as g:
        json.dump({'taille': im.size, 'etages': points, 'pastilles': palette.get('pastilles')}, g, indent=1)
    print('%s  %dx%d  %d Ko' % (f, *im.size, os.path.getsize(f) // 1024))


def assemble(noms, ips, qualite, sortie):
    """Un WebP animé. Une image montrée longtemps est nette ; celles du mouvement sont plus légères."""
    lues, debuts = [], []
    for i, f in enumerate(noms):
        im = Image.open(f).convert('RGB')
        if not lues or im.tobytes() != lues[-1].tobytes():
            lues.append(im); debuts.append(round(1000 * i / ips))
    durees = [b - a for a, b in zip(debuts, debuts[1:] + [round(1000 * len(noms) / ips)])]

    def code(im, ms):
        o = io.BytesIO(); im.save(o, 'WEBP', quality=qualite[ms > 100], method=6, use_sharp_yuv=True)
        return monter.morceaux(o.getvalue())
    with ThreadPoolExecutor() as e:
        codes = list(e.map(code, lues, durees))
    u24 = lambda v: struct.pack('<I', v)[:3]
    bloc = lambda nom, d: nom + struct.pack('<I', len(d)) + d + b'\0' * (len(d) & 1)
    cote = u24(lues[0].width - 1) + u24(lues[0].height - 1)
    corps = b'WEBP' + bloc(b'VP8X', b'\x02\0\0\0' + cote) + bloc(b'ANIM', b'\xff\xff\xff\xff\0\0')
    corps += b''.join(bloc(b'ANMF', b'\0' * 6 + cote + u24(ms) + b'\2' + c) for c, ms in zip(codes, durees))
    with open(sortie, 'wb') as g:
        g.write(b'RIFF' + struct.pack('<I', len(corps)) + corps)
    return len(lues), sum(durees)


def film(sortie, palette, brouillon, garde):
    r = dict(FILM); l, h, passes = r['largeur'], r['hauteur'], r['passes']
    if brouillon:
        l, h, passes = l // 2, h // 2, 24
    # chaque image n'est rendue qu'une fois : l'arrêt et le retour reprennent les images de l'aller
    toutes = [vue(i / r['ips'], r['ips']) for i in range(round(DUREE * r['ips']))]
    images = list({json.dumps(p): p for p in toutes}.values())
    dossier = garde or tempfile.mkdtemp(prefix='couches-film-'); os.makedirs(dossier, exist_ok=True)
    try:
        noms = [os.path.join(dossier, '%04d.png' % i) for i in range(len(images))]
        if not all(os.path.isfile(f) for f in noms):
            rend({**VUE, **palette}, images, l, h, passes, os.path.join(dossier, '%04d.png'), False)
        f = os.path.join(sortie, 'couches.webp'); mouvement, arret = r['qualite']
        while True:
            k, ms = assemble([noms[images.index(p)] for p in toutes], r['ips'], (mouvement, arret), f)
            if os.path.getsize(f) <= r['poids'] or mouvement < 16:
                break
            mouvement -= 2
    finally:
        if not garde:
            shutil.rmtree(dossier, ignore_errors=True)
    print('%s  %.1f s, %d images, %.2f Mo, qualité %d et %d' % (f, ms / 1000, k, os.path.getsize(f) / 1e6, mouvement, arret))


def instant(t, sortie, palette, brouillon):
    k = 2 if brouillon else 1; f = os.path.join(sortie, 'couches-%05.2f.png' % t)
    rend({**VUE, **palette}, [vue(t, FILM['ips'])], FILM['largeur'] // k, FILM['hauteur'] // k, 48 if brouillon else FILM['passes'], f, False); print(f)


if __name__ == '__main__':
    p = argparse.ArgumentParser(description='La carte ouverte en étages.')
    p.add_argument('quoi', nargs='?', choices=['film', 'fixe', 'tout'], default='tout')
    p.add_argument('--palette', choices=PALETTES, default=PALETTE); p.add_argument('--brouillon', action='store_true')
    p.add_argument('--instant', type=float, nargs='+'); p.add_argument('--sortie'); p.add_argument('--images')
    a = p.parse_args(); palette = PALETTES[a.palette]
    if a.sortie:
        os.makedirs(a.sortie, exist_ok=True)
    if a.instant:
        for t in a.instant:
            instant(t, a.sortie or '.', palette, a.brouillon)
        sys.exit()
    if a.quoi != 'film':
        fixe(a.sortie or SOURCES, palette, a.brouillon)
    if a.quoi != 'fixe':
        film(a.sortie or os.path.join(rendre.DEPOT, 'docs', 'anim'), palette, a.brouillon, a.images)
