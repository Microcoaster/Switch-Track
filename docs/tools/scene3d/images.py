# -*- coding: utf-8 -*-
"""Refait les images fixes du dépôt.

    python docs/tools/scene3d/images.py              les images de docs/img/3d
    python docs/tools/scene3d/images.py module circuit seulement celles-là
    python docs/tools/scene3d/images.py pupitre      les quatre images de tools/pupitre/images
    python docs/tools/scene3d/images.py poste        les 204 images de tools/poste/images et de son dossier table

Une image de docs/img/3d est une vue de vues.json, du même nom, en 3840 px de large et en JPEG 97, couleurs entières ;
celles de la carte seule viennent de ../atelier/photos.py.
Les images du pupitre et du poste sortent de la vue du pupitre (tools/pupitre/scene.js), sur fond transparent :
le pupitre les montre avant que la 3D soit chargée, le poste n'a qu'elles. Il faut ce que demande rendre.py.
"""
import argparse, contextlib, http.server, io, json, os, shutil, subprocess, sys, tempfile, threading, urllib.parse
from PIL import Image

import rendre
from rendre import DEPOT, ICI, TYPES

IMAGES = ['module', 'module-large', 'table-left', 'table-right', 'verin', 'verin-right', 'carte-montee', 'cablage', 'detecteur', 'circuit',
          'impression', 'impression-plateaux', *('capteur-%d' % i for i in range(1, 5)), *('plateau-%d' % i for i in range(1, 9)),
          *('montage-%d' % i for i in range(1, 8)), 'boitier', 'signature',
          'vis-m2x4', 'vis-m2x5', 'vis-m2x6', 'vis-m3x8', 'vis-goupille']
LARGEUR, PASSES, QUALITE = 3840, 2000, 97
SORTIE = os.path.join(DEPOT, 'docs', 'img', '3d')
PUPITRE = os.path.join(DEPOT, 'tools', 'pupitre', 'images')
POSTE = os.path.join(DEPOT, 'tools', 'poste', 'images')


def fixes(noms, passes, sortie):
    os.makedirs(sortie, exist_ok=True)
    with tempfile.TemporaryDirectory() as d:
        sys.argv = ['rendre.py', '--vue', *noms, '--largeur', str(LARGEUR), '--passes', str(passes), '--sortie', d + os.sep]
        with contextlib.redirect_stdout(io.StringIO()):
            rendre.main()
        for n in noms:
            f = os.path.join(sortie, n + '.jpg')
            Image.open(os.path.join(d, n + '.png')).convert('RGB').save(f, quality=QUALITE, subsampling=0, optimize=True, progressive=True)
            print('  %s  %d Ko' % (os.path.relpath(f, DEPOT) if f.startswith(DEPOT) else f, os.path.getsize(f) // 1024))


# ───────────── les images du pupitre et du poste ─────────────
# switch-left, switch-milieu, switch-right : la table à 0, 0,5 et 1. switch-film : 24 positions, de LEFT à
# RIGHT, rangées de gauche à droite puis de haut en bas (tools/pupitre/app.js, FILM, et style.css, .photo .film).
FILM, COLONNES, TUILE = 24, 4, (640, 360)
# Au poste, la table qui glisse est faite de 201 vues, t000 (LEFT) à t200 (RIGHT) (tools/poste/table.js).
VUES, VUE = 200, (960, 540)
FIXES = {'switch-left': 0, 'switch-milieu': .5, 'switch-right': 1}
PAGE = """<!doctype html><meta charset="utf-8"><style>body{margin:0}div{width:640px;height:360px}canvas{display:block}</style>
<script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/addons/":"/three/examples/jsm/"}}</script>
<div><canvas id="scene"></canvas></div><script type="module">
const dit = (u, corps) => fetch(u, { method: 'POST', body: corps });
addEventListener('scene-erreur', () => dit('/erreur', window.err));
addEventListener('error', e => dit('/erreur', e.message));
addEventListener('scene-prete', async () => { try {
  for (const [nom, k, w, h] of %s) await dit('/image/' + nom, await new Promise(ok => window.scene3d.photo(k, w, h, 0).toBlob(ok, 'image/png')));
  await dit('/fin', ''); } catch (e) { dit('/erreur', String(e)); } });
await import('/tools/pupitre/scene.js');
</script>"""


def tire(poses):
    """Les images demandées, (nom, place de la table, largeur, hauteur), rendues par la vue du pupitre."""
    three = os.environ.get('THREE', os.path.join(DEPOT, 'tools', 'banc', 'node_modules', 'three'))
    if not os.path.isfile(os.path.join(three, 'build', 'three.module.js')):
        sys.exit('three.js est introuvable dans %s : lancer « npm ci --ignore-scripts » dans tools/banc, ou donner THREE.' % three)
    racines = {'three': three, 'tools/pupitre': os.path.join(DEPOT, 'tools', 'pupitre'), 'tools/modeles': os.path.join(ICI, 'modeles')}
    images, fini, erreurs = {}, threading.Event(), []

    class H(http.server.BaseHTTPRequestHandler):
        def do_GET(self):
            p = urllib.parse.urlparse(self.path).path.strip('/')
            if p == 'page.html':
                return self.rend(200, (PAGE % json.dumps(poses)).encode('utf-8'), '.html')
            for prefixe, dossier in racines.items():
                f = os.path.join(dossier, p[len(prefixe) + 1:])
                if p.startswith(prefixe + '/') and '..' not in p and os.path.isfile(f):
                    with open(f, 'rb') as g:
                        return self.rend(200, g.read(), os.path.splitext(f)[1])
            self.rend(404, b'', '.html')

        def do_POST(self):
            corps = self.rfile.read(int(self.headers['Content-Length'] or 0))
            if self.path.startswith('/image/'):
                images[self.path[7:]] = Image.open(io.BytesIO(corps)).convert('RGBA')
            else:
                if self.path == '/erreur':
                    erreurs.append(corps.decode('utf-8'))
                fini.set()
            self.rend(200, b'', '.html')

        def rend(self, code, corps, ext):
            self.send_response(code)
            self.send_header('Content-Type', TYPES.get(ext, 'application/octet-stream'))
            self.send_header('Content-Length', str(len(corps)))
            self.end_headers(); self.wfile.write(corps)

        def log_message(self, *a):
            pass

    class S(http.server.ThreadingHTTPServer):
        allow_reuse_address = False
    for port in range(8460, 8500):
        try:
            serveur = S(('127.0.0.1', port), H); break
        except OSError:
            continue
    else:
        sys.exit('Aucun port libre entre 8460 et 8499.')
    threading.Thread(target=serveur.serve_forever, daemon=True).start()
    profil = tempfile.mkdtemp(prefix='scene3d-')
    nav = subprocess.Popen([rendre.navigateur(), '--headless=new', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--force_high_performance_gpu', '--no-first-run',
                            '--disable-background-timer-throttling', '--window-size=1280,800', '--user-data-dir=' + profil, 'http://127.0.0.1:%d/page.html' % serveur.server_port],
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        ok = fini.wait(600)
    finally:
        rendre.ferme(nav, os.path.basename(profil))
        serveur.shutdown(); serveur.server_close(); shutil.rmtree(profil, ignore_errors=True)
    if erreurs or not ok:
        sys.exit('La vue du pupitre n\'a pas rendu ses images : %s' % (erreurs[0] if erreurs else 'trop long'))
    return images


def pose(f, im):
    os.makedirs(os.path.dirname(f), exist_ok=True)
    im.save(f, quality=82, alpha_quality=90, method=6)


def pupitre(sortie):
    images = tire([(n, k, 1440, 810) for n, k in FIXES.items()] + [('film-%02d' % i, i / (FILM - 1), *TUILE) for i in range(FILM)])
    planche = Image.new('RGBA', (TUILE[0] * COLONNES, TUILE[1] * (FILM // COLONNES)))
    for i in range(FILM):
        planche.paste(images['film-%02d' % i], (i % COLONNES * TUILE[0], i // COLONNES * TUILE[1]))
    for nom, im in [*((n, images[n]) for n in FIXES), ('switch-film', planche)]:
        f = os.path.join(sortie, nom + '.webp'); pose(f, im)
        print('  %s  %dx%d  %d Ko' % (os.path.relpath(f, DEPOT) if f.startswith(DEPOT) else f, *im.size, os.path.getsize(f) // 1024))


def poste(sortie):
    images = tire([(n, k, 1440, 810) for n, k in FIXES.items()] + [('table/t%03d' % i, i / VUES, *VUE) for i in range(VUES + 1)])
    for nom, im in images.items():
        pose(os.path.join(sortie, *(nom + '.webp').split('/')), im)
    print('  %s  %d images' % (os.path.relpath(sortie, DEPOT) if sortie.startswith(DEPOT) else sortie, len(images)))


def principal(args=None):
    p = argparse.ArgumentParser(description='Les images fixes du dépôt.')
    p.add_argument('noms', nargs='*', help='%s, pupitre ou poste' % ', '.join(IMAGES))
    p.add_argument('--passes', type=int, default=PASSES, help='passes par image (%d par défaut)' % PASSES)
    p.add_argument('--sortie', help='écrire ailleurs que dans le dépôt')
    a = p.parse_args(args)
    inconnus = [n for n in a.noms if n not in IMAGES + ['pupitre', 'poste']]
    if inconnus:
        p.error('image inconnue : %s' % ', '.join(inconnus))
    if 'pupitre' in a.noms:
        pupitre(a.sortie or PUPITRE)
    if 'poste' in a.noms:
        poste(a.sortie or POSTE)
    noms = [n for n in a.noms if n not in ('pupitre', 'poste')] or ([] if a.noms else IMAGES)
    if noms:
        fixes(noms, a.passes, a.sortie or SORTIE)


if __name__ == '__main__':
    principal()
