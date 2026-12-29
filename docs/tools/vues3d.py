# -*- coding: utf-8 -*-
"""Les vues 3D du module, en qualité studio.

    python docs/tools/vues3d.py                    toutes les vues, puis les planches
    python docs/tools/vues3d.py hero verin         seulement ces vues, puis les planches
    python docs/tools/vues3d.py --brouillon hero   petit et rapide, dans un dossier à part
    python docs/tools/vues3d.py --planches         seulement les planches, sans rien rendre
    python docs/tools/vues3d.py --film             l'animation, docs/schemas/cycle.webp

La scène est celle du pupitre (tools/pupitre/scene.js) : même modèle, même carte, mêmes
fils. Rien n'est redessiné ici. La page vues3d.html y pose un éclairage de studio, règle
les caméras et additionne des centaines de passes par image. Les rendus ne portent aucun
texte ; les étiquettes sont posées ensuite, dans chaque langue, par planches().

Il faut les deux modèles lourds, absents du dépôt : switch.glb et carte.bin. Ils sont
cherchés dans tools/pupitre, sinon dans le dossier donné par MODELES (ou --modeles).
three.js vient de tools/banc/node_modules (npm install), ou de THREE (ou --three).
Navigateur : Edge ou Chrome, ou la variable CHROME. Python avec Pillow.
"""
import argparse, http.server, io, os, shutil, subprocess, sys, tempfile, threading, urllib.parse
from PIL import Image, ImageDraw, ImageFont

ICI = os.path.dirname(os.path.abspath(__file__))
DEPOT = os.path.dirname(os.path.dirname(ICI))
PUPITRE = os.path.join(DEPOT, 'tools', 'pupitre')
SRC, SCHEMAS = os.path.join(ICI, 'src'), os.path.join(DEPOT, 'docs', 'schemas')

# Ce qu'on change dans scene.js avant de le servir. Le pupitre ne montre que le module, fondu en
# deux blocs ; ici on veut aussi le circuit autour, et les pièces encore séparées.
# Si scene.js change et qu'un de ces morceaux n'existe plus, le script s'arrête et le dit.
RETOUCHES = [
    ('function recopie(mod,places){return;', 'function recopie(mod,places){'),
    ('const piste=(f,L)=>{return;', 'const piste=(f,L)=>{'),
    ('me.position.set(q[0],Y0,q[1]);me.castShadow=true}', 'me.position.set(q[0],Y0,q[1]);me.castShadow=true;sc.add(me)}'),
    ('new ResizeObserver(taille).observe(cadreEl);taille();', ''),
    ('function pose(P,s){', 'window.poseTrain=pose;function pose(P,s){'),
    ('fusionne();window.pret=true;demarre()',
     "window.MONTAGE={T,sc,R,g,carte,train,pose:window.poseTrain,PC,PD,sX,mobiles,mLed,led,leds,sol,colonnes,DEC,Y0,ZR};window.dispatchEvent(new Event('montage'))"),
]


def scene():
    s = open(os.path.join(PUPITRE, 'scene.js'), encoding='utf-8').read().replace('\r\n', '\n')
    for avant, apres in RETOUCHES:
        if s.count(avant) != 1:
            sys.exit("scene.js a changé, ce morceau n'y est plus : " + avant)
        s = s.replace(avant, apres)
    return s.encode('utf-8')


erreurs, IMAGES = [], {}          # IMAGES : celles de l'animation, par caméra et par instant


def serveur(port, modeles, three, sortie, fini):
    types = {'.js': 'text/javascript', '.html': 'text/html; charset=utf-8', '.json': 'application/json'}

    class H(http.server.BaseHTTPRequestHandler):
        def do_GET(self):
            p = urllib.parse.unquote(urllib.parse.urlparse(self.path).path)
            if p == '/pupitre/scene.js':
                return self.rend(scene(), '.js')
            if p == '/':
                f = os.path.join(ICI, 'vues3d.html')
            elif p == '/atelier/matieres.js':
                f = os.path.join(ICI, 'atelier', 'matieres.js')
            elif p.startswith('/three/'):
                f = os.path.join(three, *p[7:].split('/'))
            elif p.startswith('/pupitre/'):
                bouts = p[9:].split('/')
                f = os.path.join(PUPITRE, *bouts)
                if not os.path.isfile(f):
                    f = os.path.join(modeles, *bouts)
            else:
                f = ''
            if '..' in p or not os.path.isfile(f):
                self.send_response(404); self.end_headers(); return
            self.rend(open(f, 'rb').read(), os.path.splitext(f)[1])

        def rend(self, d, ext):
            self.send_response(200)
            self.send_header('Content-Type', types.get(ext, 'application/octet-stream'))
            self.send_header('Content-Length', str(len(d)))
            self.end_headers(); self.wfile.write(d)

        def do_POST(self):
            u = urllib.parse.urlparse(self.path)
            d = self.rfile.read(int(self.headers['Content-Length'] or 0))
            if u.path == '/image':
                n = os.path.basename(urllib.parse.parse_qs(u.query)['n'][0])
                im = Image.open(io.BytesIO(d)).convert('RGB')
                if '~' in n:                      # une image de l'animation : film() les assemble à la fin
                    cam, i = n.split('~')
                    IMAGES.setdefault(cam, {})[int(i)] = im
                    self.send_response(200); self.end_headers(); return
                im.save(os.path.join(sortie, '3d-%s.jpg' % n), quality=93, subsampling=0, optimize=True)
                print('  3d-%s.jpg  %dx%d' % (n, *im.size), flush=True)
            elif u.path == '/dit':
                t = d.decode('utf-8')
                print('  ' + t, flush=True)
                if t.startswith('ERREUR'):
                    erreurs.append(t); fini.set()
            elif u.path == '/fin':
                fini.set()
            self.send_response(200); self.end_headers()

        def log_message(self, *a):
            pass

    class S(http.server.ThreadingHTTPServer):
        allow_reuse_address = False   # un port déjà pris se voit tout de suite

    s = S(('127.0.0.1', port), H)
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return s


def navigateur():
    for c in (os.environ.get('CHROME'), r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe',
              r'C:\Program Files\Google\Chrome\Application\chrome.exe'):
        if c and os.path.isfile(c):
            return c
    sys.exit('Ni Edge ni Chrome : donner le chemin dans CHROME.')


def ferme(p, marque):
    """Ferme notre navigateur, et lui seul. Edge se relance parfois sous un autre numéro : on le
    reconnaît au nom de son profil, qui n'existe que pour ce rendu."""
    if os.name == 'nt':
        subprocess.run(['powershell', '-NoProfile', '-Command',
                        "Get-CimInstance Win32_Process | Where-Object { $_.Name -match '^(msedge|chrome)\\.exe$' -and $_.CommandLine -match '%s' }"
                        " | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }" % marque],
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    else:
        p.kill()
    p.wait()


def rendre(a, sortie):
    for f, d in (('switch.glb', a.modeles), ('carte.bin', a.modeles), ('build/three.module.js', a.three)):
        if not os.path.isfile(os.path.join(PUPITRE, f)) and not os.path.isfile(os.path.join(d, f)):
            sys.exit('Il manque %s (cherché dans %s).' % (f, d))
    os.makedirs(sortie, exist_ok=True)
    scene()
    fini, profil = threading.Event(), tempfile.mkdtemp(prefix='vues3d-', dir=a.temp)
    s = serveur(a.port, a.modeles, a.three, sortie, fini)
    q = {'vues': ','.join(a.vues)}
    if a.brouillon:
        q['brouillon'] = '1'
    if a.film:
        q = {'film': FILM_DUREE}
    if a.plus:
        q.update(urllib.parse.parse_qsl(a.plus))
    p = subprocess.Popen([navigateur(), '--headless=new', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-first-run', '--force_high_performance_gpu',
                          '--user-data-dir=' + profil, '--disable-background-timer-throttling',
                          'http://127.0.0.1:%d/?%s' % (a.port, urllib.parse.urlencode(q))],
                         stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    ok = fini.wait(a.attente)
    ferme(p, os.path.basename(profil))
    s.shutdown(); s.server_close()
    shutil.rmtree(profil, ignore_errors=True)
    if erreurs:
        sys.exit(1)
    if not ok:
        sys.exit('Le rendu n\'a pas fini en %d s.' % a.attente)


# ───────────── les planches ─────────────
# 1168 px à l'écran, comme les planches techniques, deux fois plus dense. Cartes arrondies de 14, 16 px entre
# deux cartes, et rien autour : leur bord tombe sur celui du texte. Le fond est celui de GitHub en thème sombre.
FOND, BORD, DENSITE = '#0D1117', '#34363D', 2
GOUTTIERE, RAYON, LARGE = 16, 14, 1168
MOITIE = (LARGE - GOUTTIERE) // 2
CASE = round(MOITIE * 2 / 3)                   # une case de la grille, au format 3:2
POLICE = os.path.join(PUPITRE, 'polices', 'JetBrainsMono-Variable.ttf')
# nom : (hauteur, [(vue, x, y, largeur, hauteur, étiquette française, anglaise)]). Une planche dont les
# étiquettes changent d'une langue à l'autre existe aussi dans docs/en ; les autres servent aux deux.
PLANCHES = {
    'module-3d': (LARGE // 2, [('hero', 0, 0, LARGE, LARGE // 2, '', '')]),
    'vue-table': (CASE, [('left', 0, 0, MOITIE, CASE, 'LEFT', 'LEFT'), ('right', MOITIE + GOUTTIERE, 0, MOITIE, CASE, 'RIGHT', 'RIGHT')]),
    'vue-ouvert': (2 * CASE + GOUTTIERE, [
        ('eclate', 0, 0, MOITIE, 2 * CASE + GOUTTIERE, 'Ouvert', 'Opened up'),
        ('carte', MOITIE + GOUTTIERE, 0, MOITIE, CASE, 'Vu de derrière', 'From behind'),
        ('dessous', MOITIE + GOUTTIERE, CASE + GOUTTIERE, MOITIE, CASE, 'Vu de dessous', 'From below')]),
    'plans-3d': (2 * CASE + GOUTTIERE, [
        ('train', 0, 0, MOITIE, CASE, 'Le train sur l’aiguillage', 'The train on the switch'),
        ('circuit', MOITIE + GOUTTIERE, 0, MOITIE, CASE, 'Le circuit', 'The layout'),
        ('verin', 0, CASE + GOUTTIERE, MOITIE, CASE, 'Le vérin', 'The actuator'),
        ('detecteur', MOITIE + GOUTTIERE, CASE + GOUTTIERE, MOITIE, CASE, 'Le détecteur', 'The detector')]),
}


def carte(im, w, h):
    """L'image recadrée au centre pour remplir w x h, et le masque de ses coins arrondis."""
    e = max(w / im.width, h / im.height)
    im = im.resize((round(im.width * e), round(im.height * e)), Image.LANCZOS)
    x, y = (im.width - w) // 2, (im.height - h) // 2
    m = Image.new('L', (w * 4, h * 4), 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, w * 4 - 1, h * 4 - 1), RAYON * DENSITE * 4, fill=255)
    return im.crop((x, y, x + w, y + h)), m.resize((w, h), Image.LANCZOS)


def etiquette(p, x, y, texte, d):
    """Le nom d'une vue, en haut à gauche de sa carte : blanc sur une plaque sombre."""
    f = ImageFont.truetype(POLICE, 19 * d); f.set_variation_by_axes([500])
    larg, haut, marge = round(f.getlength(texte)) + 24 * d, 36 * d, 14 * d
    m = Image.new('L', (larg * 4, haut * 4), 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, larg * 4 - 1, haut * 4 - 1), 7 * d * 4, fill=255)
    p.paste(Image.new('RGB', (larg, haut), FOND), (x + marge, y + marge), m.resize((larg, haut), Image.LANCZOS))
    ImageDraw.Draw(p).text((x + marge + 12 * d, y + marge + haut / 2), texte, font=f, fill='#F5F5F7', anchor='lm')


def planches(src, sortie, sortie_en):
    d = DENSITE
    for nom, (haut, cases) in PLANCHES.items():
        p = Image.new('RGB', (LARGE * d, haut * d), FOND)
        for vue, x, y, w, h, fr, en in cases:
            x, y, w, h = x * d, y * d, w * d, h * d
            p.paste(Image.new('RGB', (w, h), BORD), (x, y), carte(Image.new('RGB', (w, h)), w, h)[1])
            im, m = carte(Image.open(os.path.join(src, '3d-%s.jpg' % vue)).convert('RGB'), w - d, h - d)
            p.paste(im, (x + d // 2, y + d // 2), m)
        deux = any(c[5] != c[6] for c in cases)
        for k, dossier in ((5, sortie), (6, sortie_en))[:2 if deux else 1]:
            q = p.copy()
            for c in cases:
                if c[k]:
                    etiquette(q, c[1] * d, c[2] * d, c[k], d)
            f = os.path.join(dossier, nom + '.jpg')
            q.save(f, quality=90, subsampling=0, optimize=True, progressive=True)
            print('  %s  %dx%d  %d ko' % (os.path.relpath(f, DEPOT).replace(os.sep, '/'), *q.size, os.path.getsize(f) // 1024))


# ───────────── l'animation ─────────────
# Les quatre caméras de vues3d.html, assemblées : le circuit en haut, trois gros plans dessous. Même cadre que les planches.
FILM = {'film': (0, 0), 'film-table': (0, 696), 'film-carte': (540, 696), 'film-spike': (1080, 696)}
FILM_TAILLE, FILM_PAS, FILM_DUREE = (1600, 1040), 80, 14.4     # en points, en millisecondes par image, en secondes


def film(sortie):
    total = round(FILM_DUREE * 1000 / FILM_PAS)
    masque = {}
    images, derniere = [], Image.new('RGB', FILM_TAILLE, FOND)
    for i in range(total):
        derniere = derniere.copy()
        for cam, (x, y) in FILM.items():
            im = IMAGES[cam].get(i)
            if im is None:
                continue
            if cam not in masque:
                m = Image.new('L', (im.width * 4, im.height * 4), 0)
                ImageDraw.Draw(m).rounded_rectangle((0, 0, m.width - 1, m.height - 1), 19 * 4, fill=255)
                masque[cam] = m.resize(im.size, Image.LANCZOS)
            derniere.paste(im, (x, y), masque[cam])
        images.append(derniere)
    images[0].save(sortie, save_all=True, append_images=images[1:], duration=FILM_PAS, loop=0,
                   quality=82, method=4, kmin=0, kmax=0, allow_mixed=False)
    print('  %s  %dx%d  %d images  %d ko' % (os.path.basename(sortie), *FILM_TAILLE, total, os.path.getsize(sortie) // 1024))


def main():
    p = argparse.ArgumentParser(description='Les vues 3D du module.')
    p.add_argument('vues', nargs='*')
    p.add_argument('--brouillon', action='store_true')
    p.add_argument('--planches', action='store_true')
    p.add_argument('--film', action='store_true')
    p.add_argument('--port', type=int, default=8447)
    p.add_argument('--modeles', default=os.environ.get('MODELES', PUPITRE))
    p.add_argument('--three', default=os.environ.get('THREE', os.path.join(DEPOT, 'tools', 'banc', 'node_modules', 'three')))
    p.add_argument('--temp', default=os.environ.get('TEMP_VUES'), help='où créer le profil temporaire du navigateur')
    p.add_argument('--sortie', help='dossier des rendus (par défaut docs/tools/src)')
    p.add_argument('--attente', type=int, default=1500)
    p.add_argument('--plus', help='paramètres ajoutés à la page, pour essayer')
    a = p.parse_args()
    sortie = a.sortie or (os.path.join(tempfile.gettempdir(), 'vues3d') if a.brouillon else SRC)
    if not a.planches:
        rendre(a, sortie)
    if a.film:
        film(os.path.join(a.sortie or SCHEMAS, 'cycle.webp'))
    elif a.brouillon or a.sortie:
        print('  rendus dans ' + sortie)
    else:
        planches(SRC, SCHEMAS, os.path.join(DEPOT, 'docs', 'en', 'schemas'))


if __name__ == '__main__':
    main()
