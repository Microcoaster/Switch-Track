# -*- coding: utf-8 -*-
"""Les images de la carte seule, dans le studio de ../scene3d.

    python docs/tools/atelier/photos.py                          # les cinq photos, dans docs/img/3d
    python docs/tools/atelier/photos.py carte-detail             # seulement celle-là
    python docs/tools/atelier/photos.py --plat --sortie DOSSIER  # les vues à plat, fond transparent, pour les schémas
    python docs/tools/atelier/photos.py --plat dessus --sortie DOSSIER
    python docs/tools/atelier/photos.py carte-prises --largeur 1280 --passes 100 --sortie essai.png

Les vues à plat sont à l'échelle : 20 points par millimètre, 8 mm de marge autour de la carte et de
son antenne. Il faut ce que demande ../scene3d/rendre.py, et pygerber au premier passage : cuivre.py
tire des Gerber le cuivre qu'on devine sous le vernis (dans docs/tools/html, ignoré par git), et
recommence quand les Gerber ont changé.
"""
import argparse, io, json, os, shutil, subprocess, sys, tempfile, zipfile
from PIL import Image

ICI = os.path.dirname(os.path.abspath(__file__))
OUTILS = os.path.dirname(ICI)
sys.path.insert(0, os.path.join(OUTILS, 'scene3d'))
import rendre as studio                                                     # noqa: E402

DEPOT = studio.DEPOT
IMAGES = os.path.join(DEPOT, 'docs', 'img', '3d')
PORTS = range(8420, 8430)

# Le format est celui de scene3d/vues.json. Repère de la carte, en mm : x de 0 à 100, y de 0 (voyants)
# à 60 (prises), le dessus du circuit à z = 21,75 ; retournée, son dessous est à z = 11,75.
# Sans `voyants`, la carte est hors tension : rien n'est allumé, l'interrupteur est sur OFF.
PHOTOS = {
    'carte-dessus': {'format': '16:9', 'position': [66, -4, 190], 'cible': [66, 31, 20], 'decentre': [-.154, .003], 'focale': 50, 'mat': .6, 'lumiere': [1.45, 1.3]},
    'carte-dessous': {'format': '16:9', 'retournee': True, 'orbite': [-64, 38, 208], 'cible': [51, 30, 12], 'decentre': [0, .035], 'focale': 50, 'lumiere': [1.35, 1.3]},
    'carte-prises': {'format': '16:9', 'orbite': [95, 24, 192], 'cible': [49.4, 34, 15.5], 'focale': 50},
    'carte-detail': {'format': '3:2', 'orbite': [-139, 36, 127], 'cible': [42.5, 38.5, 23.6], 'focale': 50},
    'commandes': {'format': '16:9', 'orbite': [-90, 80, 82], 'cible': [48.5, 12.6, 22], 'focale': 50, 'voyants': ['POWER', 'WIFI', 'LEFT']},
}
X0, X1 = -14.2, 108
PLATS = {
    'dessus': {'taille': [2444, 1526], 'plat': [X0, X1, -8, 68.3], 'position': [0, 0, 500], 'cible': [0, 0, 0], 'haut': [0, 1, 0]},
    'dessous': {'taille': [2444, 1526], 'retournee': True, 'plat': [X0, X1, -8.3, 68], 'position': [0, 0, 500], 'cible': [0, 0, 0], 'haut': [0, 1, 0]},
    'chant': {'taille': [2444, 970], 'plat': [X0, X1, -8.25, 40.25], 'position': [0, -500, 0], 'cible': [0, 0, 0], 'haut': [0, 0, 1]},
    'eclatee': {'taille': [2400, 2400], 'couches': 25, 'plat': [-95, 95, -95, 95], 'position': [350, -400, 268], 'cible': [47, 30, -38], 'haut': [0, 0, 1],
                'reperes': {'dessus': [100, 0, 20.75], 'cuivre 1': [100, 0, -5.05], 'cuivre 2': [100, 0, -30.05], 'cuivre 3': [100, 0, -55.05], 'cuivre 4': [100, 0, -80.05], 'accus': [94, 17.5, -110]}},
}
for v in PHOTOS.values():
    v.update({'ombre': 120, 'lumiere': [1.7, 1.5], 'reflets': .45, 'brille': [.9, .5, 4.5], **v})
for v in PLATS.values():
    v.update(transparent=True, mat=.8)


def cuivre():
    travail = os.path.join(OUTILS, 'html'); d = os.path.join(travail, 'cu')
    gerber, fait = os.path.join(DEPOT, 'hardware', 'fabrication', 'Gerber_SwitchTrack_v1.0.zip'), os.path.join(d, 'vbottom.png')
    if not os.path.isfile(fait) or os.path.getmtime(fait) < os.path.getmtime(gerber):
        os.makedirs(d, exist_ok=True); g = tempfile.mkdtemp(prefix='gerber-')
        zipfile.ZipFile(gerber).extractall(g)
        subprocess.run([sys.executable, os.path.join(ICI, 'cuivre.py'), g, d], check=True); shutil.rmtree(g, ignore_errors=True)


class Tirage(studio.Rendu):
    def range(self, c, i, octets):
        c = self.commandes[c]; f = c['sortie']; im = Image.open(io.BytesIO(octets))
        os.makedirs(os.path.dirname(os.path.abspath(f)), exist_ok=True)
        if f.lower().endswith('.jpg'):
            im.convert('RGB').save(f, quality=90, subsampling=0, optimize=True, progressive=True)
        else:
            im.convert('RGBA' if c['plat'] else 'RGB').save(f, optimize=True)
        print('  %s  %dx%d  %d Ko' % (f, *im.size, os.path.getsize(f) // 1024), flush=True)


def main():
    p = argparse.ArgumentParser(description='Les images de la carte seule.')
    p.add_argument('noms', nargs='*', help=', '.join(PHOTOS) + ' ; avec --plat : ' + ', '.join(PLATS))
    p.add_argument('--plat', action='store_true', help='les vues à plat, fond transparent')
    p.add_argument('--sortie', help='un dossier, ou un fichier pour une seule image')
    p.add_argument('--largeur', type=int, default=2560)
    p.add_argument('--passes', type=int, help='1500 par défaut ; 60 suffit pour un essai')
    p.add_argument('--avec', help='réglages ajoutés à la vue, en JSON, pour un essai')
    a = p.parse_args()
    vues = PLATS if a.plat else PHOTOS
    for n in a.noms:
        if n not in vues:
            p.error('image inconnue : %s. Au choix : %s' % (n, ', '.join(vues)))
    if a.plat and not a.sortie:
        p.error('--plat demande --sortie')
    if a.avec:
        vues = {n: {**v, **json.loads(a.avec)} for n, v in vues.items()}
    noms = a.noms or list(vues); d = a.sortie or IMAGES; seul = d.lower().endswith(('.png', '.jpg'))
    if seul and len(noms) > 1:
        p.error('plusieurs images : --sortie doit être un dossier')
    cuivre()
    commandes = [{'n': i, 'vue': n, 'largeur': a.largeur, 'passes': a.passes, 'plat': a.plat,
                  'sortie': d if seul else os.path.join(d, 'carte-%s.png' % n if a.plat else n + '.jpg')} for i, n in enumerate(noms)]
    r = Tirage(vues, commandes, os.environ.get('THREE', os.path.join(DEPOT, 'tools', 'banc', 'node_modules', 'three')), PORTS)
    profil = tempfile.mkdtemp(prefix='atelier-')
    nav = subprocess.Popen([studio.navigateur(), '--headless=new', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--force_high_performance_gpu', '--no-first-run',
                            '--disable-background-timer-throttling', '--user-data-dir=' + profil, 'http://127.0.0.1:%d/docs/tools/atelier/studio.html' % r.port],
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        ok = r.fini.wait(1800)
    finally:
        studio.ferme(nav, os.path.basename(profil)); r.serveur.shutdown(); r.serveur.server_close(); shutil.rmtree(profil, ignore_errors=True)
    if r.erreurs or not ok:
        sys.exit(1)


if __name__ == '__main__':
    main()
