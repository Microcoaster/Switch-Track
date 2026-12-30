# -*- coding: utf-8 -*-
"""Photographie les écrans du logiciel : docs/img/interface/.

    python docs/tools/captures.py                      # toutes les captures, deux minutes environ
    python docs/tools/captures.py boitier circuit      # seulement celles-là
    python docs/tools/captures.py --liste
    python docs/tools/captures.py --sortie essais/     # ailleurs que dans docs/img/interface

Rien à lancer avant. Le script démarre le serveur du dépôt (tools/banc/serveur.js) et des modules
simulés (faux-module.js) sur des ports à part, ouvre les vraies pages dans Edge ou Chrome, les
photographie à LARGEUR pixels de large ou plus, puis arrête tout ce qu'il a démarré. Un banc déjà
ouvert sur 8080 et 1883 n'est pas dérangé, et ses données ne sont ni lues ni écrites.

Ce qui est simulé : les modules, et le Bluetooth de l'appairage (BLUETOOTH, plus bas), qui suit
docs/protocole.md. Les pages ne sont pas retouchées : rien n'est ajouté ni masqué, le script choisit
seulement le morceau à garder et fige les clignotements au moment où la lampe est allumée.

Il faut Node.js, « npm ci --ignore-scripts » dans tools/banc, Python avec Pillow, et Edge ou Chrome
(variable CHROME pour un autre chemin). PORTS donne le premier des quatre ports, 8430 par défaut.
"""
import argparse, base64, io, json, math, os, shutil, socket, struct, subprocess, sys, tempfile, time, urllib.request
from PIL import Image

ICI = os.path.dirname(os.path.abspath(__file__))
DEPOT = os.path.dirname(os.path.dirname(ICI))
BANC = os.path.join(DEPOT, 'tools', 'banc')
SORTIE = os.path.join(DEPOT, 'docs', 'img', 'interface')
PORT = int(os.environ.get('PORTS', 8430))
WEB, FIRMWARE, MQTT, CDP = range(PORT, PORT + 4)
LARGEUR = 3840                  # au moins : chaque pixel de la page devient un nombre entier de pixels de l'image
SITE = 'http://127.0.0.1:%d' % WEB

# ───────────── les modules simulés ─────────────
# Le nom, puis l'état voulu : voie, auto, arret, absent. Tous ont le code de faux-module.js.
CODE = '12345678'
CIRCUIT = [('Switch 1', {}), ('Switch 2', {'voie': 'right'}), ('Switch 3', {'auto': True}), ('Switch 4', {}), ('Switch 5', {'absent': True}),
           ('Switch 6', {'voie': 'right'}), ('Switch 7', {'arret': True}), ('Switch 8', {'auto': True}), ('Switch 9', {'voie': 'right'}), ('Switch 10', {})]
ID = {nom: 'MC-ST-DE%04d' % (i + 1) for i, (nom, _) in enumerate(CIRCUIT)}
NEUF = 'MC-ST-FA0001'                                   # celui que l'on appaire ; il n'existe que dans BLUETOOTH
SEQUENCE = {'entry': 'left', 'before': 1, 'after': 2}   # en AUTO : un passage, la table change, deux passages, elle revient

# Le module neuf, vu du Bluetooth. Ce PC n'en a pas forcément, et il n'y a pas de module à appairer.
BLUETOOTH = '''
const dit = new TextEncoder(), lit = new TextDecoder(), pause = ms => new Promise(f => setTimeout(f, ms));
class Canal extends EventTarget {
  parle(o) { this.value = new DataView(dit.encode(JSON.stringify(o)).buffer); this.dispatchEvent(new Event('characteristicvaluechanged')); }
  async startNotifications() { return this; }
}
const reponses = new Canal(), identite = { name: 'Switch Track', type: 'switch-track', fw: 'faux', id: '%(id)s' };
const demandes = { async writeValue(octets) {
  const d = JSON.parse(lit.decode(octets));
  if (d.code !== '%(code)s') return reponses.parle({ err: 'code' });
  await pause(60);
  if (d.op === 'scan') {
    for (const [net, rssi, lock] of [['Maison', -48, true], ['Atelier', -64, true], ['Invités', -78, false]]) reponses.parle({ net, rssi, lock });
    reponses.parle({ scan: 'done' });
  }
  if (d.op === 'wifi') for (const r of [{ wifi: 'connecting' }, { wifi: 'ok', ip: '127.0.0.1' }, { server: 'ok' }]) { await pause(120); reponses.parle(r); }
} };
const service = { getCharacteristic: async nom => (/^6d630002/.test(nom) ? { readValue: async () => new DataView(dit.encode(JSON.stringify(identite)).buffer) } : /^6d630003/.test(nom) ? demandes : reponses) };
const gatt = { connect: async () => ({ getPrimaryService: async () => service }), disconnect() {} };
Object.defineProperty(Navigator.prototype, 'bluetooth', { configurable: true, get: () => ({ requestDevice: async () => ({ gatt }) }) });
''' % {'id': NEUF, 'code': CODE}

# ───────────── les prises ─────────────
# page    l'adresse                      taille  la fenêtre, en pixels CSS
# faire   ce qu'on y fait, dans l'ordre : clic(élément) ou du JavaScript ; chaque étape attend que l'élément soit là
# seul    avec le premier module seulement ; ces prises sont faites en premier
# pret    ce qui doit être vrai avant de déclencher
# cadre   ce qu'on garde, avec marge pixels autour ; sans cadre, toute la page, à la hauteur de son contenu
#         hauteur impose la hauteur ; largeur garde toute la largeur de la page
BUREAU, TELEPHONE, OUVERT = (1280, 800), (390, 844), (1440, 900)


def clic(quoi):
    return 'const e = %s; if (!e) return false; e.click(); return true' % quoi


def bouton(texte):
    return clic('[...document.querySelectorAll("#ajout button")].find(b => b.textContent.startsWith(%s) && !b.disabled)' % json.dumps(texte))


def ecrit(ou, texte):
    return 'const e = document.querySelector(%s); if (!e) return false; e.value = %s; e.dispatchEvent(new Event("input", { bubbles: true })); return true' % (json.dumps(ou), json.dumps(texte))


def boitier(nom, rubrique='', **plus):
    """Le boîtier d'un module. Sans rubrique, fermé ; /sequence, la porte ouverte ; /module, le second volet ouvert aussi.
    Ouvert, la page s'approche de l'intérieur et la porte sort de l'écran à gauche : l'image va donc d'un bord à l'autre de la page."""
    lit = '#t-dit-' + rubrique[1:] if rubrique else '#dit'
    return {'page': '/poste/boitier.html#/' + ID[nom] + rubrique, 'taille': OUVERT if rubrique else BUREAU, 'cadre': '.caisse' if rubrique else '.boitier', 'marge': 28, 'largeur': bool(rubrique),
            'pret': 'document.querySelector("%s").textContent.includes(%s)' % (lit, json.dumps(plus.pop('dit'))), **plus}


APPAIRE = [bouton('Rechercher'), ecrit('.champ.code', '1234 5678')]
AJOUT = {'page': '/poste/#/ajouter', 'taille': (1000, 860), 'bluetooth': True, 'cadre': '#page-ajout > *', 'marge': 32, 'hauteur': 508}   # la même hauteur pour les trois
PRISES = {
    'ajouter-code': {**AJOUT, 'faire': APPAIRE, 'pret': 'document.querySelector(".champ.code")'},
    'ajouter-wifi': {**AJOUT, 'faire': APPAIRE + [bouton('Continuer')], 'pret': 'document.querySelectorAll(".reseaux button").length === 3'},
    'ajouter-pret': {**AJOUT, 'faire': APPAIRE + [bouton('Continuer'), bouton('Maison'), ecrit('.champ[type=password]', 'motdepasse'), bouton('Continuer'), ecrit('.champ', 'Switch 11')],
                     'pret': 'document.querySelector("#ajout h2").textContent.includes("prêt")'},
    'circuit': {'page': '/poste/boitiers.html', 'taille': (1440, 900), 'pret': 'document.querySelectorAll(".mini").length === 10'},
    'circuit-telephone': {'page': '/poste/boitiers.html', 'taille': TELEPHONE, 'pret': 'document.querySelectorAll(".mini").length === 10'},
    'boitier': boitier('Switch 1', dit='Prêt'),
    'boitier-telephone': boitier('Switch 1', dit='Prêt', taille=TELEPHONE, marge=8),
    'boitier-sequence': boitier('Switch 3', '/sequence', dit='Attend un train'),
    'boitier-module': boitier('Switch 3', '/module', dit='En ligne'),
    'boitier-arret': boitier('Switch 7', dit='Arrêt'),
    'boitier-hors-ligne': boitier('Switch 5', dit='Hors ligne'),
    # faux-module.js ne sait pas se mettre à jour : cette prise est faite dans la démonstration de la page
    'boitier-mise-a-jour': {**boitier('Switch 2', '/module', dit='60'), 'page': '/poste/boitier.html?demo=1&cas=calme#/' + ID['Switch 2'] + '/module',
                            'pause': 0, 'faire': [clic('document.querySelector("#e-maj").textContent === "INSTALLER" && document.querySelector("#t-maj:not([aria-disabled=true])")'), clic('document.querySelector("#fenetre .btn:not(.trait)")')]},
    'pupitre': {'page': '/pupitre/#/' + ID['Switch 1'], 'taille': (1440, 900), 'pret': 'document.querySelector("#charge").hidden || getComputedStyle(document.querySelector("#charge")).opacity === "0"', 'cadre': 'body', 'marge': 0},
    # Un seul module, et un aller et retour de la table pour que le journal ait quelque chose à dire.
    'banc': {'page': '/', 'taille': (980, 900), 'seul': True, 'faire': [clic('document.querySelector("[data-o=right]")'), 'return !!document.querySelector("[data-p=right].ici:not(.vers)")',
                                                                        clic('document.querySelector("[data-o=left]")')], 'pret': 'document.querySelector("[data-p=left].ici:not(.vers)")'},
}


# ───────────── le serveur et les modules ─────────────
class Banc:
    def __init__(self, dossier):
        if not os.path.isdir(os.path.join(BANC, 'node_modules', 'mqtt')):
            sys.exit('Il manque les bibliothèques du banc : « npm ci --ignore-scripts » dans tools/banc.')
        for port in (WEB, FIRMWARE, MQTT, CDP):
            with socket.socket() as s:
                if s.connect_ex(('127.0.0.1', port)) == 0:
                    sys.exit('Le port %d est pris : en choisir d\'autres avec la variable PORTS.' % port)
        self.programmes, self.dossier = [], dossier
        donnees = os.path.join(dossier, 'donnees.json')
        # Les modules sont déjà connus du serveur, avec leur nom : il n'en accepte que trois nouveaux à la fois.
        subprocess.run(['node', '-e', 'const { Donnees } = require(process.argv[1]), d = new Donnees(process.argv[2]);'
                        'for (const [nom, id] of JSON.parse(process.argv[3])) { d.apprend(id, process.argv[4], "127.0.0.1"); d.nomme(id, nom); }',
                        os.path.join(BANC, 'donnees.js'), donnees, json.dumps(list(ID.items())), CODE], check=True)
        # Pas de programme compilé proposé : les captures ne dépendent pas de ce qui traîne dans .pio.
        self.lance('serveur.js', WEB_PORT=WEB, FIRMWARE_PORT=FIRMWARE, MQTT_PORT=MQTT, MC_DONNEES=donnees, MC_FIRMWARE=os.path.join(dossier, 'aucun.bin'))
        self.attend('le serveur', lambda: 'Banc prêt' in self.journal('serveur.js'))
        self.modules = {}
        self.accueille(CIRCUIT[0][0])

    def accueille(self, nom):
        self.modules[nom] = self.module(ID[nom])
        self.attend(nom, lambda: (self.etats().get(ID[nom]) or {}).get('config'))

    def peuple(self):
        """Le reste du circuit : tous les modules, chacun dans l'état voulu."""
        for nom, _ in CIRCUIT:
            if nom not in self.modules:
                self.accueille(nom)
        for nom, voulu in CIRCUIT:
            if voulu.get('auto'):
                self.ordre(nom, cmd='set_config', mode='auto', **SEQUENCE)
            if 'voie' in voulu:
                self.ordre(nom, cmd='set_position', position=voulu['voie'])
            if voulu.get('arret'):
                self.ordre(nom, cmd='stop')
            if voulu.get('absent'):
                self.modules[nom].kill()
        self.attend('l\'état voulu', lambda: all(self.conforme(self.etats()[ID[nom]], v) for nom, v in CIRCUIT))

    def lance(self, fichier, **variables):
        with open(os.path.join(self.dossier, fichier + '.log'), 'ab') as journal:
            p = subprocess.Popen(['node', os.path.join(BANC, fichier)], cwd=self.dossier, stdout=journal, stderr=journal,
                                 env={**{k: v for k, v in os.environ.items() if not k.startswith('MC_')}, **{k: str(v) for k, v in variables.items()}})
        self.programmes.append(p)
        return p

    def module(self, id):
        return self.lance('faux-module.js', HOTE='127.0.0.1', MQTT_PORT=MQTT, MODULE_ID=id, MODULE_CODE=CODE, MODULE_HW='v1.0', TRAINS=0)

    def journal(self, fichier):
        with open(os.path.join(self.dossier, fichier + '.log'), encoding='utf-8', errors='replace') as f:
            return f.read()

    def etats(self):
        with urllib.request.urlopen(SITE + '/flux', timeout=5) as r:
            return json.loads(r.readline().decode('utf-8')[len('data: '):])['depart']

    def conforme(self, m, v):
        s, c = m['state'], m['config']
        return bool(m['status'].get('online')) != bool(v.get('absent')) and s['position'] == v.get('voie', 'left') and not s['moving'] and s['stopped'] == bool(v.get('arret')) and (c['mode'] == 'auto') == bool(v.get('auto'))

    def ordre(self, nom, **ordre):
        r = urllib.request.Request(SITE + '/ordre', json.dumps({'id': ID[nom], 'ordre': ordre}).encode(), {'Content-Type': 'application/json'})
        urllib.request.urlopen(r, timeout=5).close()

    def attend(self, quoi, vrai, secondes=20):
        fin = time.time() + secondes
        while time.time() < fin:
            if vrai():
                return
            time.sleep(.2)
        sys.exit('%s : rien au bout de %d s.\n%s' % (quoi, secondes, self.journal('serveur.js')))

    def arrete(self):
        for p in self.programmes:
            p.kill()
        for p in self.programmes:
            p.wait()


# ───────────── le navigateur, commandé par son protocole de mise au point ─────────────
class Prise:
    """Une liaison WebSocket, réduite à ce qu'il faut ici."""

    def __init__(self, adresse):
        hote, chemin = adresse[len('ws://'):].split('/', 1)
        nom, port = hote.split(':')
        self.s = socket.create_connection((nom, int(port)), timeout=60)
        cle = base64.b64encode(os.urandom(16)).decode()
        self.s.sendall(('GET /%s HTTP/1.1\r\nHost: %s\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: %s\r\nSec-WebSocket-Version: 13\r\n\r\n' % (chemin, hote, cle)).encode())
        self.f = self.s.makefile('rb')
        if b' 101 ' not in self.f.readline():
            sys.exit('Le navigateur refuse la liaison.')
        while self.f.readline().strip():
            pass

    def envoie(self, octets, code=1):
        n, masque = len(octets), os.urandom(4)
        tete = bytes([128 | code]) + (bytes([128 | n]) if n < 126 else bytes([254]) + struct.pack('>H', n) if n < 65536 else bytes([255]) + struct.pack('>Q', n))
        self.s.sendall(tete + masque + bytes(o ^ masque[i % 4] for i, o in enumerate(octets)))

    def recoit(self):
        tout = b''
        while True:
            a, b = self.f.read(2)
            n = b & 127
            if n > 125:
                n = struct.unpack('>H', self.f.read(2))[0] if n == 126 else struct.unpack('>Q', self.f.read(8))[0]
            octets = self.f.read(n)
            if a & 15 == 9:
                self.envoie(octets, 10)
            elif a & 15 < 3:
                tout += octets
                if a & 128:
                    return tout.decode('utf-8')


class Navigateur:
    def __init__(self, dossier):
        profil = os.path.join(dossier, 'navigateur')
        self.p = subprocess.Popen([self.trouve(), '--headless=new', '--no-first-run', '--disable-extensions', '--hide-scrollbars', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist',
                                   '--disable-background-timer-throttling', '--force-color-profile=srgb', '--lang=fr', '--remote-debugging-port=%d' % CDP, '--user-data-dir=' + profil, 'about:blank'],
                                  stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        for _ in range(100):
            try:
                with urllib.request.urlopen('http://127.0.0.1:%d/json/version' % CDP, timeout=2) as r:
                    adresse = json.load(r)['webSocketDebuggerUrl']
                break
            except OSError:
                time.sleep(.2)
        else:
            sys.exit('Le navigateur ne démarre pas.')
        self.prise, self.n, self.erreurs = Prise(adresse), 0, []

    @staticmethod
    def trouve():
        for c in (os.environ.get('CHROME'), r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe', r'C:\Program Files\Google\Chrome\Application\chrome.exe',
                  shutil.which('google-chrome'), shutil.which('chromium'), shutil.which('microsoft-edge')):
            if c and os.path.isfile(c):
                return c
        sys.exit('Ni Edge ni Chrome : donner le chemin dans CHROME.')

    def demande(self, methode, session=None, **valeurs):
        self.n += 1
        self.prise.envoie(json.dumps({'id': self.n, 'method': methode, 'params': valeurs, **({'sessionId': session} if session else {})}).encode())
        while True:
            m = json.loads(self.prise.recoit())
            if m.get('method') == 'Runtime.exceptionThrown':
                d = m['params']['exceptionDetails']
                self.erreurs.append(d.get('exception', {}).get('description') or d['text'])
            if m.get('id') == self.n:
                if 'error' in m:
                    raise RuntimeError('%s : %s' % (methode, m['error']['message']))
                return m['result']

    def arrete(self):
        try:
            self.demande('Browser.close')
        except (OSError, ValueError):
            pass
        try:
            self.p.wait(10)
        except subprocess.TimeoutExpired:
            self.p.kill()


# Les images et les polices sont là, plus rien ne glisse ; les clignotements s'arrêtent, lampe allumée,
# et un texte qui change pendant la prise n'est pas saisi au milieu de son fondu.
CALME = '''await document.fonts.ready;
const anime = Element.prototype.animate; Element.prototype.animate = function (...x) { const a = anime.apply(this, x); try { a.finish(); } catch { /* rien */ } return a; };
await Promise.all([...document.images].filter(i => i.currentSrc && !i.hidden).map(i => i.decode().catch(() => {})));
for (const a of document.getAnimations()) { const nom = a.animationName; try { if (a.effect.getComputedTiming().endTime === Infinity) { a.pause(); a.currentTime = nom === 'alerte' ? 700 : nom === 'palpite' ? 220 : 0; } else a.finish(); } catch { /* rien */ } }
await new Promise(f => requestAnimationFrame(() => requestAnimationFrame(f)));'''


def photographie(nav, nom, d, sortie):
    contexte = nav.demande('Target.createBrowserContext')['browserContextId']      # aucune mémoire d'une prise à l'autre
    cible = nav.demande('Target.createTarget', url='about:blank', browserContextId=contexte)['targetId']
    s = nav.demande('Target.attachToTarget', targetId=cible, flatten=True)['sessionId']
    (l, h), nav.erreurs = d['taille'], []

    def taille(h, densite=2):
        nav.demande('Emulation.setDeviceMetricsOverride', s, width=l, height=h, deviceScaleFactor=densite, mobile=d['taille'] == TELEPHONE)

    def js(corps):
        r = nav.demande('Runtime.evaluate', s, expression='(async () => { %s })()' % corps, awaitPromise=True, returnByValue=True)
        if 'exceptionDetails' in r:
            raise RuntimeError(r['exceptionDetails'].get('exception', {}).get('description', 'erreur JavaScript'))
        return r['result'].get('value')

    def attend(corps, quoi):
        for _ in range(300):
            if js(corps):
                return
            time.sleep(.1)
        raise RuntimeError('%s : %s n\'arrive pas.' % (nom, quoi))

    nav.demande('Page.enable', s)
    nav.demande('Runtime.enable', s)
    taille(h)
    if d['taille'] == TELEPHONE:
        nav.demande('Emulation.setTouchEmulationEnabled', s, enabled=True)
    if d.get('bluetooth'):
        nav.demande('Page.addScriptToEvaluateOnNewDocument', s, source='{%s}' % BLUETOOTH)
    nav.demande('Page.navigate', s, url=SITE + d['page'])
    attend('return document.readyState === "complete" && location.href !== "about:blank"', 'la page')
    for i, etape in enumerate(d.get('faire', [])):
        attend(etape, 'l\'étape %d' % (i + 1))
    attend('return !!(%s)' % d['pret'], 'l\'écran voulu')
    time.sleep(d.get('pause', .8))                                                                  # la porte et la table se posent
    if 'cadre' not in d:
        taille(200)
        h = js('return Math.ceil(document.documentElement.scrollHeight)')
        taille(h)
        js('scrollTo(0, 0)')

    def cadre():
        if 'cadre' not in d:
            return 0, 0, l, h
        x, y, L, H = js('''const r = [...document.querySelectorAll(%s)].map(e => e.getBoundingClientRect()), m = %d;
            const x = Math.floor(Math.min(...r.map(e => e.left))) - m, y = Math.floor(Math.min(...r.map(e => e.top)) + scrollY) - m;
            return [x, y, Math.ceil(Math.max(...r.map(e => e.right))) + m - x, Math.ceil(Math.max(...r.map(e => e.bottom)) + scrollY) + m - y]''' % (json.dumps(d['cadre']), d['marge']))
        return (0, y, l, H) if d.get('largeur') else (x, y, L, d.get('hauteur', H))

    # la page se redessine à la densité voulue : textes, tracés et images sont nets, rien n'est agrandi après coup
    taille(h, math.ceil(LARGEUR / cadre()[2]))
    time.sleep(1 if d.get('pause', .8) else .3)
    js(CALME)
    x, y, L, H = cadre()
    if x < 0 or y < 0 or x + L > l or y + H > h:
        raise RuntimeError('%s : le cadre %s sort de la fenêtre.' % (nom, (x, y, L, H)))
    png = base64.b64decode(nav.demande('Page.captureScreenshot', s, format='png', clip={'x': x, 'y': y, 'width': L, 'height': H, 'scale': 1})['data'])
    nav.demande('Target.closeTarget', targetId=cible)
    nav.demande('Target.disposeBrowserContext', browserContextId=contexte)
    for e in nav.erreurs:
        print('  %s, erreur dans la page : %s' % (nom, e))
    im = Image.open(io.BytesIO(png)).convert('RGB')
    os.makedirs(sortie, exist_ok=True)
    chemin = os.path.join(sortie, nom + '.png')
    im.save(chemin, optimize=True)
    print('  %s  %dx%d  %d Ko' % (os.path.relpath(chemin).replace(os.sep, '/') if os.path.splitdrive(chemin)[0] == os.path.splitdrive(os.getcwd())[0] else chemin, *im.size, os.path.getsize(chemin) // 1024), flush=True)


def main():
    p = argparse.ArgumentParser(description='Les captures d\'écran du dépôt.')
    p.add_argument('prises', nargs='*', help='les noms voulus ; toutes si rien n\'est donné')
    p.add_argument('--sortie', default=SORTIE)
    p.add_argument('--liste', action='store_true')
    p.add_argument('--temp', help='où créer le dossier temporaire')
    a = p.parse_args()
    if a.liste:
        for nom, d in PRISES.items():
            print('%-22s %s' % (nom, d['page']))
        return
    inconnues = [n for n in a.prises if n not in PRISES]
    if inconnues:
        p.error('prise inconnue : ' + ', '.join(inconnues))
    dossier, banc, nav, rates = tempfile.mkdtemp(prefix='captures-', dir=a.temp), None, None, 0
    try:
        banc = Banc.__new__(Banc)
        banc.programmes = []
        banc.__init__(dossier)
        nav = Navigateur(dossier)
        voulues = sorted(a.prises or PRISES, key=lambda n: not PRISES[n].get('seul'))
        for nom in voulues:
            if not PRISES[nom].get('seul') and len(banc.modules) == 1:
                banc.peuple()
            try:
                photographie(nav, nom, PRISES[nom], a.sortie)
            except RuntimeError as e:
                rates += 1
                print('  ÉCHEC : %s' % e, file=sys.stderr)
    finally:
        if nav:
            nav.arrete()
        if banc:
            banc.arrete()
        for _ in range(20):
            shutil.rmtree(dossier, ignore_errors=True)
            if not os.path.exists(dossier):
                break
            time.sleep(.25)
    sys.exit(1 if rates else 0)


if __name__ == '__main__':
    main()
