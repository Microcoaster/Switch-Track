# -*- coding: utf-8 -*-
"""Les quatre couches de cuivre de la carte, l'une sur l'autre.

    python docs/tools/scene3d/couches.py film       l'animation            docs/anim/couches.webp
    python docs/tools/scene3d/couches.py fixe       les fonds du schéma    docs/tools/schemas/sources/couches.png et .json
    python docs/tools/scene3d/couches.py            les deux

    --brouillon        petites images, peu de passes
    --sortie dossier   écrire ailleurs
    --images dossier   garder les images du film, ou reprendre celles d'un montage précédent

Le cuivre vient des Gerber, par ../schemas/sources/refaire.py cuivre : à relancer d'abord si la carte change.
Les trous viennent des fichiers de perçage. La scène est dans couches.html, le studio dans studio.js.
Il faut ce que demande rendre.py, et numpy.
"""
import argparse, io, json, os, shutil, struct, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
from PIL import Image

sys.dont_write_bytecode = True
ICI = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [ICI, os.path.join(os.path.dirname(ICI), 'schemas')]
import monter, rendre                                                                     # noqa: E402
from sources.fabrication import percages                                                  # noqa: E402

SOURCES = os.path.join(os.path.dirname(ICI), 'schemas', 'sources')
PORTS = range(8440, 8450)
# orbite : [tour, hauteur] en degrés ; cadre : largeur de l'image en mm ; ecart : le vide entre deux plaques ;
# suit : la caméra vise toujours le milieu de la pile.
VUE = {'orbite': [-72, 33], 'cuivre': '#ad5d2c', 'circuit': '#0e2f20', 'lumiere': [1.55, 1.75], 'reflets': .45, 'cle': [-.4, .22, 1]}
FIXE = {'ecart': 34, 'largeur': 2400, 'passes': 900}
FILM = {'ecart': 21, 'largeur': 1040, 'passes': 400, 'ips': 25, 'qualite': (42, 92)}   # qualité : en mouvement, à l'arrêt
REPOS, OUVRE, TIENT = .8, 1.8, 2.2                                # secondes : fermée, le temps d'un trajet, ouverte
DUREE = REPOS + OUVRE + TIENT + OUVRE


def ouverture(t):
    """De 0, la carte fermée, à 1, les couches écartées. Départ et arrivée sans à-coup."""
    trajet = lambda debut: min(1, max(0, (t - debut) / OUVRE))
    u = trajet(REPOS / 2) - trajet(REPOS / 2 + OUVRE + TIENT)
    return u * u * u * (u * (6 * u - 15) + 10)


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


def rend(vue, ecarts, largeur, hauteur, passes, sortie, transparent):
    commande = {'n': 0, 'vue': 'pile', 'ecarts': ecarts, 'largeur': largeur, 'hauteur': hauteur, 'passes': passes, 'sortie': sortie,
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


def fixe(sortie, brouillon):
    e, l = FIXE['ecart'], FIXE['largeur']
    vue = {**VUE, 'cadre': 117, 'cible': [50, 30, 1.5 * (e + .4)]}
    h = round(l * 1.4); f = os.path.join(sortie, 'couches.png')
    points = rend(vue, [e], l, h, 60 if brouillon else FIXE['passes'], f, True)
    # l'image au plus juste ; les points suivent, en fraction de sa largeur
    im = Image.open(f); x0, y0, x1, y1 = im.getchannel('A').point(lambda a: 255 * (a > 8)).getbbox()
    if x0 == 0 or y0 == 0 or x1 == l or y1 == h:
        sys.exit('La pile sort du cadre : %s' % ((x0, y0, x1, y1),))
    im = im.crop((x0, y0, x1, y1)); im.save(f, optimize=True)
    points = [{n: [round((x - x0) / im.width, 5), round((y - y0) / im.width, 5)] for n, (x, y) in p.items()} for p in points]
    with open(os.path.join(sortie, 'couches.json'), 'w', encoding='utf-8') as g:
        json.dump({'taille': im.size, 'plaques': points}, g, indent=1)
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


def film(sortie, brouillon, garde):
    r = {**FILM, **({'largeur': 480, 'passes': 24} if brouillon else {})}
    n, h = round(DUREE * r['ips']), round(r['largeur'] * .75 / 2) * 2
    dossier = garde or tempfile.mkdtemp(prefix='couches-film-'); os.makedirs(dossier, exist_ok=True)
    try:
        noms = [os.path.join(dossier, '%04d.png' % i) for i in range(n)]
        if not all(os.path.isfile(f) for f in noms):
            ecarts = [round(r['ecart'] * ouverture(i / r['ips']), 4) for i in range(n)]
            rend({**VUE, 'cadre': 150, 'cible': [50, 30, 0], 'suit': True}, ecarts, r['largeur'], h, r['passes'], os.path.join(dossier, '%04d.png'), False)
        f = os.path.join(sortie, 'couches.webp'); k, ms = assemble(noms, r['ips'], r['qualite'], f)
    finally:
        if not garde:
            shutil.rmtree(dossier, ignore_errors=True)
    print('%s  %.1f s, %d images, %.2f Mo' % (f, ms / 1000, k, os.path.getsize(f) / 1e6))


if __name__ == '__main__':
    p = argparse.ArgumentParser(description='Les quatre couches de cuivre de la carte.')
    p.add_argument('quoi', nargs='?', choices=['film', 'fixe', 'tout'], default='tout')
    p.add_argument('--brouillon', action='store_true'); p.add_argument('--sortie'); p.add_argument('--images')
    a = p.parse_args()
    if a.sortie:
        os.makedirs(a.sortie, exist_ok=True)
    if a.quoi != 'film':
        fixe(a.sortie or SOURCES, a.brouillon)
    if a.quoi != 'fixe':
        film(a.sortie or os.path.join(rendre.DEPOT, 'docs', 'anim'), a.brouillon, a.images)
