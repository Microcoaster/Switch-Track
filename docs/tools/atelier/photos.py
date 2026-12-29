"""Les images 3D de la carte seule : ouvre studio.html dans un navigateur sans
affichage, lui demande des prises de vue et range ce qu'il renvoie.

    python docs/tools/atelier/photos.py                  # toutes, dans docs/tools/src
    python docs/tools/atelier/photos.py carte-face ...   # seulement celles-là
    python docs/tools/atelier/photos.py --essai DOSSIER [--n PASSAGES]  PRISE ...

Il faut le modèle 3D de la carte (carte.json et carte.bin, dans tools/pupitre ;
la variable MODELE indique un autre dossier) et le cuivre des quatre couches,
que cuivre.py tire des Gerber au premier passage. Le serveur n'écoute que sur
cette machine et s'arrête avec le navigateur.
"""
import http.server, io, json, os, shutil, subprocess, sys, tempfile, threading, urllib.parse, zipfile
from PIL import Image

ICI = os.path.dirname(os.path.abspath(__file__))
OUTILS = os.path.dirname(ICI); DEPOT = os.path.dirname(os.path.dirname(OUTILS))
MODELE = os.environ.get('MODELE') or os.path.join(DEPOT, 'tools', 'pupitre')
TRAVAIL = os.environ.get('TRAVAIL') or os.path.join(OUTILS, 'html')      # ignoré par git
NAVIGATEURS = [os.environ.get('CHROME'), r'C:\Program Files\Google\Chrome\Application\chrome.exe',
               r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe']

# nom -> (demande au studio, format). Les photos sont posées sur le fond de la
# page (#0D1117) ; les autres gardent un fond transparent pour les planches.
PRISES = {
    'carte-face': ('carte-face', 'jpg'), 'carte-accus': ('carte-accus', 'jpg'), 'carte-prises': ('carte-prises', 'jpg'),
    'carte-dessus': ('ortho:dessus:20', 'png'), 'carte-dessous': ('ortho:dessous:20', 'png'),
    'carte-chant': ('ortho:chant:20', 'png'), 'carte-eclatee': ('eclate', 'png'),
    'carte-bornes': ('gros:carte-bornes:61:53:80:18:44', 'jpg'),      # le bord des prises, vu de dessus, de près
}


def cuivre():
    d = os.path.join(TRAVAIL, 'cu')
    if not os.path.isfile(os.path.join(d, 'vbottom.png')):
        os.makedirs(d, exist_ok=True); g = os.path.join(TRAVAIL, 'gerber')
        zipfile.ZipFile(os.path.join(DEPOT, 'hardware', 'fabrication_v1', 'Gerber_SwitchTrack_v1.0.zip')).extractall(g)
        subprocess.run([sys.executable, os.path.join(ICI, 'cuivre.py'), g, d], check=True)
    return d


def tirer(demandes, n, recu):
    """Lance le studio, attend la fin, appelle recu(nom, octets) à chaque image."""
    cu = cuivre(); fin = threading.Event(); notes = {}

    class H(http.server.BaseHTTPRequestHandler):
        def log_message(self, *a): os.environ.get('BAVARD') and print(*a[1:], file=sys.stderr, flush=True)

        def do_GET(self):
            p = urllib.parse.urlparse(self.path).path
            f = {'/': os.path.join(ICI, 'studio.html'), '/matieres.js': os.path.join(ICI, 'matieres.js')}.get(p)
            if p in ('/carte.json', '/carte.bin'): f = os.path.join(MODELE, p[1:])
            if p.startswith('/cu/'): f = os.path.join(cu, os.path.basename(p))
            if not f or not os.path.isfile(f): self.send_response(404); self.end_headers(); return
            b = open(f, 'rb').read(); self.send_response(200)
            self.send_header('Content-Type', {'.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png'}.get(os.path.splitext(f)[1], 'application/octet-stream'))
            self.send_header('Content-Length', str(len(b))); self.end_headers(); self.wfile.write(b)

        def do_POST(self):
            b = self.rfile.read(int(self.headers['Content-Length'])); u = urllib.parse.urlparse(self.path)
            self.send_response(200); self.send_header('Content-Length', '0'); self.end_headers()
            if u.path == '/fin': notes.update(json.loads(b)); fin.set()
            else: recu(os.path.basename(urllib.parse.parse_qs(u.query)['n'][0]), b)

    port = int(os.environ.get('PORT_STUDIO', 8431))
    s = http.server.ThreadingHTTPServer(('127.0.0.1', port), H); threading.Thread(target=s.serve_forever, daemon=True).start()
    profil = tempfile.mkdtemp(prefix='studio-carte-', dir=TRAVAIL)
    nav = next(x for x in NAVIGATEURS if x and os.path.isfile(x))
    url = 'http://127.0.0.1:%d/?n=%d&p=%s' % (s.server_address[1], n, ','.join(demandes))
    p = subprocess.Popen([nav, '--headless=new', '--use-angle=d3d11', '--enable-gpu', '--enable-unsafe-swiftshader', '--no-first-run', '--disable-gpu-watchdog', '--user-data-dir=' + profil, url],
                         stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    ok = fin.wait(1800)
    subprocess.run(['taskkill', '/T', '/F', '/PID', str(p.pid)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL) if os.name == 'nt' else p.kill()
    p.wait(); s.shutdown(); shutil.rmtree(profil, ignore_errors=True)
    if not ok or 'erreur' in notes: sys.exit('studio : ' + notes.get('erreur', 'pas de réponse'))
    return notes


def sur_fond(b):
    i = Image.open(io.BytesIO(b)).convert('RGBA'); f = Image.new('RGBA', i.size, '#0D1117'); f.alpha_composite(i); return f.convert('RGB')


if __name__ == '__main__':
    a = sys.argv[1:]; n = 256; dst = os.path.join(OUTILS, 'src')
    if '--n' in a: k = a.index('--n'); n = int(a[k + 1]); del a[k:k + 2]
    if '--essai' in a: k = a.index('--essai'); dst = a[k + 1]; del a[k:k + 2]
    noms = a or list(PRISES); os.makedirs(dst, exist_ok=True)

    def recu(nom, b):
        fmt = PRISES.get(nom, ('', 'png'))[1]; f = os.path.join(dst, nom + '.' + fmt)
        if fmt == 'jpg': sur_fond(b).save(f, quality=93, subsampling=0, optimize=True)
        else: Image.open(io.BytesIO(b)).save(f, optimize=True)
        print(' ', f, Image.open(f).size, os.path.getsize(f) // 1024, 'Ko')
    r = tirer([PRISES[x][0] if x in PRISES else x for x in noms], n, recu)
    if r:                                    # où tombent les pièces dans les images : planches.py s'en sert pour ses traits
        f = os.path.join(dst, 'carte-notes.json'); v = json.load(open(f)) if os.path.isfile(f) else {}
        v.update({k: x for k, x in r.items() if not k.startswith('ortho')}); json.dump(v, open(f, 'w', newline='\n'), indent=1); print(' ', f)
