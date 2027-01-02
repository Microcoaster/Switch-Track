# -*- coding: utf-8 -*-
"""Rend les vues et les animations 3D du dépôt.

    python docs/tools/scene3d/rendre.py --vue module --largeur 2560 --sortie module.png
    python docs/tools/scene3d/rendre.py --vue module verin --sortie dossier/
    python docs/tools/scene3d/rendre.py --film cycle --images 200 --largeur 1600 --sortie dossier/
    python docs/tools/scene3d/rendre.py --film cycle --instant 4.8 --sortie essai.png
    python docs/tools/scene3d/rendre.py --liste

Une vue est une ligne de vues.json ; --vues en lit un autre en plus, --avec change quelques réglages
pour un essai : --avec '{"table": 0.5, "cache": ["passerelle"]}'. Le format est décrit dans README.md.
Avec --images N, un film donne N images réparties sur sa durée, nommées 0000.png, 0001.png, etc. ;
la dernière précède la première : la boucle est sans raccord. Il en rend une seule quand rien ne bouge.

Il faut Edge ou Chrome (variable CHROME pour un autre chemin), Python avec Pillow, et three.js :
« npm ci --ignore-scripts » dans tools/banc, ou son dossier dans la variable THREE.
"""
import argparse, http.server, io, json, os, shutil, subprocess, sys, tempfile, threading, urllib.parse
from PIL import Image

ICI = os.path.dirname(os.path.abspath(__file__))
DEPOT = os.path.dirname(os.path.dirname(os.path.dirname(ICI)))
TYPES = {'.js': 'text/javascript', '.html': 'text/html; charset=utf-8', '.json': 'application/json'}


class Rendu:
    """Un serveur local, le temps des rendus : il donne la scène et reçoit les images."""

    def __init__(self, vues, commandes, three, ports):
        self.commande = json.dumps({'vues': vues, 'commandes': commandes}).encode('utf-8')
        self.commandes, self.three, self.fini, self.erreurs, self.avant = commandes, three, threading.Event(), [], {}
        for port in ports:
            try:
                self.serveur = self.cree(port); self.port = port; break
            except OSError:
                continue
        else:
            sys.exit('Aucun port libre entre %d et %d.' % (ports[0], ports[-1]))
        threading.Thread(target=self.serveur.serve_forever, daemon=True).start()

    def range(self, c, i, octets):
        c = self.commandes[c]
        im = self.avant[c['n']] if octets is None else Image.open(io.BytesIO(octets)).convert('RGB')
        self.avant[c['n']] = im
        chemin = c['sortie'] if not c['dossier'] else os.path.join(c['sortie'], c['motif'] % i)
        os.makedirs(os.path.dirname(os.path.abspath(chemin)), exist_ok=True)
        im.save(chemin, **({'quality': 95, 'subsampling': 0} if chemin.lower().endswith(('.jpg', '.jpeg')) else {'compress_level': 1} if c.get('film') else {}))
        print('  %s  %dx%d' % (chemin, *im.size), flush=True)

    def cree(self, port):
        soi = self

        class H(http.server.BaseHTTPRequestHandler):
            def do_GET(self):
                p = urllib.parse.unquote(urllib.parse.urlparse(self.path).path)
                if p == '/commande':
                    return self.rend(soi.commande, '.json')
                bouts = p.strip('/').split('/')
                f = os.path.join(soi.three, *bouts[1:]) if bouts[0] == 'three' else os.path.join(DEPOT, *bouts) if bouts[0] in ('docs', 'tools', 'impression-3d') else ''
                if '..' in bouts or not os.path.isfile(f):
                    self.send_response(404); self.end_headers(); return
                with open(f, 'rb') as g:
                    self.rend(g.read(), os.path.splitext(f)[1])

            def rend(self, d, ext):
                self.send_response(200)
                self.send_header('Content-Type', TYPES.get(ext, 'application/octet-stream'))
                self.send_header('Content-Length', str(len(d)))
                self.end_headers(); self.wfile.write(d)

            def do_POST(self):
                u, d = urllib.parse.urlparse(self.path), self.rfile.read(int(self.headers['Content-Length'] or 0))
                q = dict(urllib.parse.parse_qsl(u.query))
                if u.path == '/image':
                    soi.range(int(q['c']), int(q['i']), None if 'meme' in q else d)
                elif u.path == '/dit':
                    t = d.decode('utf-8'); print('  ' + t, flush=True)
                    if t.startswith('ERREUR'):
                        soi.erreurs.append(t); soi.fini.set()
                elif u.path == '/fin':
                    soi.fini.set()
                self.send_response(200); self.send_header('Content-Length', '0'); self.end_headers()

            def log_message(self, *a):
                pass

        class S(http.server.ThreadingHTTPServer):
            allow_reuse_address = False              # un port déjà pris se voit tout de suite
        return S(('127.0.0.1', port), H)


def navigateur():
    for c in (os.environ.get('CHROME'), r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe', r'C:\Program Files\Google\Chrome\Application\chrome.exe',
              shutil.which('google-chrome'), shutil.which('chromium'), shutil.which('microsoft-edge')):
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


def main():
    p = argparse.ArgumentParser(description='Les vues et les animations 3D du dépôt.')
    p.add_argument('--vue', nargs='+', default=[], help='une ou plusieurs vues ; avec --film, la caméra du film')
    p.add_argument('--film', help='cycle, bascule ou carte (films.js)')
    p.add_argument('--images', type=int, help='nombre d\'images du film')
    p.add_argument('--instant', type=float, nargs='+', help='seulement ces instants du film, en secondes')
    p.add_argument('--largeur', type=int, default=2560)
    p.add_argument('--format', help='16:9 ou 3:2, au lieu de celui de la vue')
    p.add_argument('--passes', type=int, help='passes par image : 600 par défaut, 96 pour un film, 48 pour un essai')
    p.add_argument('--sortie', default='.', help='un fichier .png ou .jpg, ou un dossier')
    p.add_argument('--vues', help='un autre fichier de vues, lu en plus de vues.json')
    p.add_argument('--avec', help='réglages ajoutés à la vue, en JSON')
    p.add_argument('--liste', action='store_true')
    p.add_argument('--three', default=os.environ.get('THREE', os.path.join(DEPOT, 'tools', 'banc', 'node_modules', 'three')))
    p.add_argument('--repos', type=int, default=0, help='pause de la carte graphique toutes les 8 passes, en millisecondes')
    p.add_argument('--temp', help='où créer le profil temporaire du navigateur')
    p.add_argument('--attente', type=int, default=7200, help='secondes avant d\'abandonner')
    a = p.parse_args()

    vues = {}
    for f in [os.path.join(ICI, 'vues.json')] + ([a.vues] if a.vues else []):
        with open(f, encoding='utf-8') as g:
            vues.update(json.load(g))
    if a.liste:
        for n, v in vues.items():
            print('%-18s %s' % (n, json.dumps(v, ensure_ascii=False)))
        return
    if a.avec:
        for n in vues:
            vues[n] = {**vues[n], **json.loads(a.avec)}
    if not a.film and not a.vue:
        p.error('il faut --vue ou --film')
    if a.film and not (a.images or a.instant):
        p.error('--film demande --images N ou --instant t')
    if not os.path.isfile(os.path.join(a.three, 'build', 'three.module.js')):
        sys.exit('three.js est introuvable dans %s : lancer « npm ci --ignore-scripts » dans tools/banc, ou donner THREE.' % a.three)

    fichier = a.sortie.lower().endswith(('.png', '.jpg', '.jpeg'))
    base = {'largeur': a.largeur, 'format': a.format, 'passes': a.passes, 'repos': a.repos}
    if a.film:
        n = len(a.instant) if a.instant else a.images
        if fichier and n > 1:
            p.error('plusieurs images : --sortie doit être un dossier')
        commandes = [{**base, 'n': 0, 'film': a.film, 'vue': a.vue[0] if a.vue else None, 'images': a.images, 'instants': a.instant,
                      'passes': a.passes or 96, 'sortie': a.sortie, 'dossier': not fichier, 'motif': '%04d.png'}]
    else:
        if fichier and len(a.vue) > 1:
            p.error('plusieurs vues : --sortie doit être un dossier')
        commandes = [{**base, 'n': i, 'vue': v, 'sortie': a.sortie, 'dossier': not fichier, 'motif': v.replace('%', '') + '.png%.0s'} for i, v in enumerate(a.vue)]

    r = Rendu(vues, commandes, a.three, range(8460, 8500))
    profil = tempfile.mkdtemp(prefix='scene3d-', dir=a.temp)
    nav = subprocess.Popen([navigateur(), '--headless=new', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--force_high_performance_gpu', '--no-first-run',
                            '--disable-background-timer-throttling', '--user-data-dir=' + profil, 'http://127.0.0.1:%d/docs/tools/scene3d/page.html' % r.port],
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        ok = r.fini.wait(a.attente)
    finally:
        ferme(nav, os.path.basename(profil))
        r.serveur.shutdown(); r.serveur.server_close()
        shutil.rmtree(profil, ignore_errors=True)
    if r.erreurs:
        sys.exit(1)
    if not ok:
        sys.exit('Le rendu n\'a pas fini en %d s.' % a.attente)


if __name__ == '__main__':
    main()
