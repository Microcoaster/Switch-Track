# -*- coding: utf-8 -*-
"""Fait les animations du dépôt, dans docs/anim.

    python docs/tools/scene3d/monter.py bascule      la table va à droite et revient
    python docs/tools/scene3d/monter.py cycle        le train, le spike, les deux bascules
    python docs/tools/scene3d/monter.py carte        la carte fait un tour sur elle-même
    python docs/tools/scene3d/monter.py montage      le montage du module, et une boucle par étape dans docs/anim/montage
    python docs/tools/scene3d/monter.py tout         les quatre

    --brouillon        peu de passes par image : pour juger le mouvement en quelques minutes
    --sortie dossier   écrire ailleurs que dans docs/anim
    --images dossier   garder les images, ou reprendre celles d'un montage précédent
    --doux             ménager l'ordinateur : un seul rendu à la fois, avec des pauses
    --recoder          ne rien rendre : recoder l'AVIF déjà dans docs/anim au réglage de son film (carte, couches)

Chaque film, sauf le montage, donne trois fichiers : <nom>.avif pour le README, <nom>.webp pour les navigateurs sans AVIF, <nom>-4k.mp4 à télécharger.
Le mouvement et la caméra sont dans films.js ; rendre.py fait les images ; ce fichier les assemble. couches.py prend ici
ses trois formats : toutes les animations sortent avec les mêmes réglages.
Il faut ce que demande rendre.py, ffmpeg (libaom, libx265) et Node.
"""
import argparse, io, json, os, shutil, struct, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
from PIL import Image

ICI = os.path.dirname(os.path.abspath(__file__))
DEPOT = os.path.dirname(os.path.dirname(os.path.dirname(ICI)))
IPS = 60
FILMS = ('bascule', 'cycle', 'carte', 'montage')
LARGEUR, FORMAT, PASSES = 3840, '3:2', 400           # l'image rendue ; les fichiers du README en sont des réductions
PAGE = 1680                                          # leur largeur : le double de la colonne de GitHub
LOT = 60                                             # un navigateur garde en mémoire les images envoyées : on le relance

# Les réglages communs. Le README montre l'AVIF : un navigateur décode une image animée sans l'aide de la carte graphique
# (mesures dans README.md). « lag-in-frames 0 » : pas d'image cachée à décoder d'un coup, chaque image coûte le même temps.
# Dix bits : en huit, le dégradé du fond se raye de fines lignes horizontales.
# La finesse de l'AVIF se règle par film : la carte qui tourne et les couches changent toute l'image à chaque instant, et
# pesaient 9 et 19 Mo à 12. À 34, elles font 2,5 et 4 Mo, sans différence visible à la taille de la page.
FINESSE, FINESSES = 12, {'carte': 34, 'couches': 34, 'montage': 30}
AVIF = ('-c:v', 'libaom-av1', '-cpu-used', 3, '-b:v', 0, '-lag-in-frames', 0, '-tiles', '4x2', '-row-mt', 1, '-g', 9999)
WEBP = 92
# Le montage dure plus d'une minute : 30 images par seconde, moins de passes, et pas de WebP, qui pèserait plus de 100 Mo.
PAS, PASSES_FILM = {'montage': 2}, {'montage': 240}
FILM_LONG, BOUCLE = 1200, 960                       # largeur du film entier, et d'une étape
VIDEO = ('-c:v', 'libx265', '-preset', 'slow', '-crf', 10, '-x265-params', 'log-level=error')
COULEUR = ('-color_primaries', 'bt709', '-color_trc', 'iec61966-2-1', '-colorspace', 'bt709', '-color_range', 'pc')


# ------------------------------------------------------------ les formats ---
# images : le chemin des images, avec %04d ; durees : pour chacune, le nombre de soixantièmes de seconde où elle reste.
def ffmpeg(*a):
    subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', *map(str, a)], check=True)


def avif(images, durees, sortie, largeur, debut=0, regle=None):
    """L'image animée du README. Les images sont codées à cadence fixe, puis chacune reçoit sa vraie durée."""
    with tempfile.TemporaryDirectory(prefix='monter-') as d:
        brut = os.path.join(d, 'f.ivf')
        ffmpeg('-framerate', IPS, '-start_number', debut, '-i', images, '-frames:v', len(durees), '-vf', 'scale=%d:-2:flags=lanczos:out_color_matrix=bt709:out_range=pc,format=yuv444p10le' % largeur, *COULEUR, *AVIF, '-crf', regle or finesse(sortie), brut)
        cadence(brut, durees, sortie)


def finesse(sortie):
    return FINESSES.get(os.path.splitext(os.path.basename(sortie))[0], FINESSE)


def debut(durees):
    """Le moment où l'image N commence, pour ffmpeg. Seules les durées inhabituelles y sont écrites : il refuse les formules trop longues."""
    u = max(set(durees), key=durees.count)
    return '%d*N' % u + ''.join('%+d*gt(N\\,%d)' % (n - u, i) for i, n in enumerate(durees) if n != u)


def cadence(brut, durees, sortie):
    """Donne à chaque image codée sa vraie durée, et range le tout dans un AVIF qui boucle."""
    temps = debut(durees)
    ffmpeg('-i', brut, '-c', 'copy', '-bsf:v', 'setts=ts=%s:duration=if(eq(N\\,%d)\\,%d\\,1)' % (temps, len(durees) - 1, durees[-1]), '-loop', 0, sortie)


def recode(fichier):
    """Recode un AVIF du dépôt au réglage de son film, sans refaire les images : mêmes images, mêmes durées."""
    r = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:1', '-show_entries', 'stream=time_base:packet=duration', '-of', 'json', fichier], capture_output=True, text=True, check=True)
    j = json.loads(r.stdout); pas = int(j['streams'][0]['time_base'].split('/')[1]) // IPS
    durees = [round(int(p['duration']) / pas) for p in j['packets']]
    with tempfile.TemporaryDirectory(prefix='monter-') as d:
        brut, neuf = os.path.join(d, 'f.ivf'), os.path.join(d, 'f.avif')
        ffmpeg('-i', fichier, '-map', '0:1', '-fps_mode', 'passthrough', '-pix_fmt', 'yuv444p10le', *COULEUR, *AVIF, '-crf', finesse(fichier), brut)
        cadence(brut, durees, neuf)
        avant = os.path.getsize(fichier); shutil.move(neuf, fichier)
    print('%s  %.2f s, %d images, %.1f Mo au lieu de %.1f' % (fichier, sum(durees) / IPS, len(durees), os.path.getsize(fichier) / 1e6, avant / 1e6), flush=True)


def webp(images, durees, sortie, largeur):
    """La même en WebP, à 30 images par seconde, pour les navigateurs qui ne lisent pas l'AVIF."""
    debuts, t, choisies = [], 0, []
    for i, n in enumerate(durees):
        if t % 2 == 0 or n > 1:
            choisies.append(i); debuts.append(t)
        t += n
    l, h = Image.open(images % 0).size; h = round(largeur * h / l)

    def code(i):
        o = io.BytesIO(); Image.open(images % i).resize((largeur, h), Image.LANCZOS).save(o, 'WEBP', quality=WEBP, method=6, use_sharp_yuv=True)
        return morceaux(o.getvalue())
    with ThreadPoolExecutor() as e:
        codes = list(e.map(code, choisies))
    ms = [round(1000 * d / IPS) for d in debuts + [t]]
    u24 = lambda v: struct.pack('<I', v)[:3]
    bloc = lambda nom, d: nom + struct.pack('<I', len(d)) + d + b'\0' * (len(d) & 1)
    cote = u24(largeur - 1) + u24(h - 1)
    corps = b'WEBP' + bloc(b'VP8X', b'\x02\0\0\0' + cote) + bloc(b'ANIM', b'\xff\xff\xff\xff\0\0')
    corps += b''.join(bloc(b'ANMF', b'\0' * 6 + cote + u24(b - a) + b'\2' + c) for c, a, b in zip(codes, ms, ms[1:]))
    with open(sortie, 'wb') as g:
        g.write(b'RIFF' + struct.pack('<I', len(corps)) + corps)


def morceaux(octets):
    """Les blocs d'un WebP d'une image, sans son en-tête : ALPH et VP8, ou VP8L."""
    i, l = 12, b''
    while i < len(octets):
        n = struct.unpack('<I', octets[i + 4:i + 8])[0]; n += n & 1
        if octets[i:i + 4] in (b'ALPH', b'VP8 ', b'VP8L'):
            l += octets[i:i + 8 + n]
        i += 8 + n
    return l


def video(images, durees, sortie, _=None):
    """Le film en 4K, à télécharger : une vidéo que la carte graphique décode, à 60 images par seconde partout."""
    ffmpeg('-framerate', IPS, '-i', images, '-vf', 'setpts=(%s)/(%d*TB),fps=%d:round=near,tpad=stop_mode=clone:stop=%d,scale=out_color_matrix=bt709:out_range=tv:flags=accurate_rnd,format=yuv420p10le' % (debut(durees), IPS, IPS, durees[-1] - 1),
           '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-color_range', 'tv', *VIDEO, '-movflags', '+faststart', '-tag:v', 'hvc1', '-frames:v', sum(durees), sortie)


def monte(nom, images, durees, sortie, largeur):
    """Les trois fichiers d'un film."""
    os.makedirs(sortie, exist_ok=True)
    for f, fait in ((nom + '.avif', avif), (nom + '.webp', webp), (nom + '-4k.mp4', video)):
        f = os.path.join(sortie, f); fait(images, durees, f, largeur); poids = os.path.getsize(f)
        print('%s  %.2f s, %d images, %.1f Mo%s' % (f, sum(durees) / IPS, len(durees), poids / 1e6, '  TROP LOURD pour GitHub' if poids > 100e6 else ''), flush=True)


def monte_etapes(images, suite, sortie):
    """Le montage : le film entier, sa vidéo, et une boucle par étape."""
    r = subprocess.run(['node', '--input-type=module', '-e', "import('./montage.js').then(m => console.log(JSON.stringify(m.BOUCLES)))"], cwd=ICI, capture_output=True, text=True, check=True)
    durees = [n for _, n in suite]; os.makedirs(os.path.join(sortie, 'montage'), exist_ok=True)

    def boucle(b):
        k = [i for i, (t, n) in enumerate(suite) if t + n / IPS > b['debut'] - .15 and t < b['fin']]
        with Image.open(images % k[-1]) as im:             # l'étape finie, pour les navigateurs sans AVIF
            im.resize((BOUCLE, round(BOUCLE * im.height / im.width)), Image.LANCZOS).save(os.path.join(sortie, 'montage', b['nom'] + '.webp'), quality=88, method=6)
        f = os.path.join(sortie, 'montage', b['nom'] + '.avif'); avif(images, [durees[i] for i in k], f, BOUCLE, k[0], FINESSES['montage']); return f
    taches = [lambda b=b: boucle(b) for b in json.loads(r.stdout)]
    taches += [lambda: [f := os.path.join(sortie, 'montage.avif'), avif(images, durees, f, FILM_LONG)][0], lambda: [f := os.path.join(sortie, 'montage-4k.mp4'), video(images, durees, f)][0]]
    with ThreadPoolExecutor(2) as e:
        for f in e.map(lambda g: g(), taches):
            print('%s  %.1f Mo' % (f, os.path.getsize(f) / 1e6), flush=True)


# ----------------------------------------------------- les films de films.js ---
def etapes(film):
    """Les instants à rendre et leur durée, demandés à films.js. Un arrêt n'est qu'une image, montrée longtemps."""
    code = ("import('./films.js').then(({ FILMS, instant }) => { const n = Math.round(FILMS['%s'].duree * %d), p = %d, l = []; let avant;"
            "for (let i = 0; i < n; i += p) { const e = JSON.stringify(instant('%s', i / %d)); e === avant ? l.at(-1)[1] += p : l.push([i / %d, p]); avant = e; }"
            "console.log(JSON.stringify(l)); })") % (film, IPS, PAS.get(film, 1), film, IPS, IPS)
    r = subprocess.run(['node', '--import', './trois.mjs', '--input-type=module', '-e', code], cwd=ICI, capture_output=True, text=True)
    if r.returncode:
        sys.exit(r.stderr)
    return json.loads(r.stdout)


def images(film, instants, passes, dossier, doux=False):
    manque = [i for i in range(len(instants)) if not os.path.isfile(os.path.join(dossier, '%04d.png' % i))]
    lots = [manque[k:k + LOT] for k in range(0, len(manque), LOT)]

    def rend(lot):
        d = tempfile.mkdtemp(prefix='lot-', dir=dossier)
        try:
            subprocess.run([sys.executable, os.path.join(ICI, 'rendre.py'), '--film', film, '--instant', *('%.6f' % instants[i] for i in lot), '--largeur', str(LARGEUR), '--format', FORMAT,
                            '--passes', str(passes), '--repos', '15' if doux else '0', '--sortie', d], check=True, stdout=subprocess.DEVNULL)
            for k, i in enumerate(lot):
                os.replace(os.path.join(d, '%04d.png' % k), os.path.join(dossier, '%04d.png' % i))
        finally:
            shutil.rmtree(d, ignore_errors=True)
    with ThreadPoolExecutor(1 if doux else 2) as e:
        list(e.map(rend, lots))


def main():
    p = argparse.ArgumentParser(description='Les animations du dépôt.')
    p.add_argument('nom', nargs='+', choices=[*FILMS, 'couches', 'tout'])
    p.add_argument('--recoder', action='store_true')
    p.add_argument('--doux', action='store_true')
    p.add_argument('--brouillon', action='store_true')
    p.add_argument('--sortie', default=os.path.join(DEPOT, 'docs', 'anim'))
    p.add_argument('--images')
    a = p.parse_args()
    if a.recoder:
        for nom in a.nom:
            recode(os.path.join(os.path.abspath(a.sortie), nom + '.avif'))
        return
    for nom in FILMS if 'tout' in a.nom else a.nom:
        dossier = os.path.join(os.path.abspath(a.images), nom) if a.images else tempfile.mkdtemp(prefix='monter-')
        os.makedirs(dossier, exist_ok=True)
        try:
            suite = etapes(nom)
            images(nom, [t for t, _ in suite], 24 if a.brouillon else PASSES_FILM.get(nom, PASSES), dossier, a.doux)
            if nom == 'montage':
                monte_etapes(os.path.join(dossier, '%04d.png'), suite, os.path.abspath(a.sortie)); continue
            monte(nom, os.path.join(dossier, '%04d.png'), [n for _, n in suite], os.path.abspath(a.sortie), PAGE)
        finally:
            if not a.images:
                shutil.rmtree(dossier, ignore_errors=True)


if __name__ == '__main__':
    main()
