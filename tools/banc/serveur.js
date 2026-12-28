// Banc d'essai MicroCoaster.
// Lance un serveur de messages (MQTT, port 1883) et une page web (port 8080)
// qui montre les modules connectés et permet de les commander.
// Il accepte tout le monde, sans mot de passe : réseau de la maison uniquement.
const net = require('net');
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const creeAedes = require('aedes');
const crypto = require('crypto');

// Le programme compilé sur ce PC, proposé aux modules comme mise à jour.
const RACINE = path.join(__dirname, '..', '..');
const FIRMWARE = path.join(RACINE, '.pio', 'build', 'devkit', 'firmware.bin');
function firmware() {
  try {
    const octets = fs.readFileSync(FIRMWARE);
    const version = (/MC_FW_VERSION=\\"([^\\"]+)/.exec(fs.readFileSync(path.join(RACINE, 'platformio.ini'), 'utf8')) || [])[1] || '?';
    return { octets, version, size: octets.length, sha256: crypto.createHash('sha256').update(octets).digest('hex') };
  } catch { return null; }
}

const MQTT_PORT = Number(process.env.MQTT_PORT || 1883);
const WEB_PORT = Number(process.env.WEB_PORT || 8080);

const modules = {};   // identifiant -> { status, state, journal }
const codes = {};     // identifiant -> code d'appairage, donné par le module quand il se relie
const aOublier = new Set();
const pages = new Set();

function diffuse(message) {
  const texte = `data: ${JSON.stringify(message)}\n\n`;
  for (const p of pages) p.write(texte);
}

// Les adresses de ce PC sur le réseau, celles du réseau de la maison d'abord.
function adressesLocales() {
  const toutes = Object.values(os.networkInterfaces()).flat().filter(a => a && a.family === 'IPv4' && !a.internal).map(a => a.address);
  const rang = a => (/^192\.168\.56\./.test(a) ? 2 : /^100\./.test(a) ? 1 : 0);
  return toutes.sort((a, b) => rang(a) - rang(b));
}

async function main() {
  const aedes = creeAedes({ heartbeatInterval: 5000 });
  net.createServer(aedes.handle).listen(MQTT_PORT);

  // Le module se présente avec son code d'appairage. Le banc accepte tout le
  // monde, mais retient ce code : il le joint aux ordres qui l'exigent.
  aedes.authenticate = (client, utilisateur, motDePasse, suite) => {
    if (motDePasse) codes[client.id] = motDePasse.toString();
    suite(null, true);
  };
  // Efface du serveur les derniers messages d'un module, et le retire des pages.
  const efface = id => {
    aOublier.delete(id);
    for (const sujet of ['status', 'state', 'config']) aedes.publish({ topic: `mc/v1/${id}/${sujet}`, payload: '', retain: true, qos: 1 }, () => {});
    delete modules[id];
    diffuse({ oublie: id });
  };
  aedes.on('clientDisconnect', client => { if (aOublier.has(client.id)) setTimeout(() => efface(client.id), 500); });

  aedes.on('publish', packet => {
    const m = /^mc\/v1\/([^/]+)\/(status|state|config|ack|event|cmd)$/.exec(packet.topic);
    if (!m) return;
    const [, id, sujet] = m;
    let contenu;
    try { contenu = JSON.parse(packet.payload.toString()); } catch { return; }
    const mod = (modules[id] ||= { status: null, state: null, config: null });
    if (sujet === 'status') mod.status = contenu;
    if (sujet === 'state') mod.state = contenu;
    if (sujet === 'config') mod.config = contenu;
    // Le mot de passe du Wi-Fi et le code ne sont jamais renvoyés vers les pages.
    if (sujet === 'cmd') contenu = { ...contenu, ...(contenu.pass !== undefined && { pass: '•••' }), ...(contenu.code !== undefined && { code: '•••' }) };
    diffuse({ id, sujet, contenu, heure: Date.now() });
  });

  // Chaque ordre porte un numéro jamais réutilisé : le module ignore un numéro déjà vu.
const lancement = Date.now().toString(36);
let numero = 0;
  http.createServer((req, res) => {
    if (req.url === '/flux') {
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
      res.write(`data: ${JSON.stringify({ depart: modules })}\n\n`);
      pages.add(res);
      req.on('close', () => pages.delete(res));
    } else if (req.url === '/ordre' && req.method === 'POST') {
      let corps = '';
      req.on('data', c => { corps += c; if (corps.length > 2000) req.destroy(); });
      req.on('end', () => {
        try {
          const { id, ordre } = JSON.parse(corps);
          if (!/^[A-Za-z0-9-]{1,40}$/.test(id)) throw new Error('identifiant');
          const message = { id: `b${lancement}-${++numero}`, ...ordre };
          if (['set_wifi', 'forget'].includes(message.cmd) && !message.code) message.code = codes[id];
          aedes.publish({ topic: `mc/v1/${id}/cmd`, payload: JSON.stringify(message), qos: 1 }, () => {});
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ envoye: message }));
        } catch (e) {
          res.writeHead(400);
          res.end('ordre illisible');
        }
      });
    } else if (req.url === '/oublier' && req.method === 'POST') {
      // Oublie un module : s'il est en ligne, il efface ses réglages ; dans tous
      // les cas ses traces sont retirées du serveur et des pages.
      let corps = '';
      req.on('data', c => { corps += c; if (corps.length > 2000) req.destroy(); });
      req.on('end', () => {
        try {
          const { id } = JSON.parse(corps);
          if (!/^[A-Za-z0-9-]{1,40}$/.test(id)) throw new Error('identifiant');
          const enLigne = !!aedes.clients[id];
          if (enLigne) {
            aOublier.add(id);
            aedes.publish({ topic: `mc/v1/${id}/cmd`, payload: JSON.stringify({ id: `b${lancement}-${++numero}`, cmd: 'forget', code: codes[id] }), qos: 1 }, () => {});
            // S'il refuse (occupé), on n'efface rien : la page affichera son refus.
            setTimeout(() => aOublier.delete(id), 8000);
          } else {
            efface(id);
          }
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ enLigne }));
        } catch (e) {
          res.writeHead(400);
          res.end(String(e.message));
        }
      });
    } else if (req.url === '/infos') {
      const f = firmware();
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ adresses: adressesLocales(), port: MQTT_PORT, firmware: f && { version: f.version, size: f.size } }));
    } else if (req.url === '/firmware.bin') {
      const f = firmware();
      if (!f) { res.writeHead(404); return res.end(); }
      res.writeHead(200, { 'Content-Type': 'application/octet-stream', 'Content-Length': f.size });
      res.end(f.octets);
    } else if (req.url === '/maj' && req.method === 'POST') {
      // Demande à un module d'installer le programme compilé sur ce PC.
      let corps = '';
      req.on('data', c => { corps += c; if (corps.length > 2000) req.destroy(); });
      req.on('end', () => {
        try {
          const { id, abime } = JSON.parse(corps);
          if (!/^[A-Za-z0-9-]{1,40}$/.test(id)) throw new Error('identifiant');
          const f = firmware();
          if (!f) throw new Error('pas de programme compilé');
          // L'adresse de ce PC telle que le module la voit : celle de sa propre liaison.
          const vue = aedes.clients[id]?.conn?.localAddress?.replace(/^::ffff:/, '') || adressesLocales()[0];
          // « abime » : essai volontaire avec une fausse empreinte, que le module doit refuser.
          const message = { id: `b${lancement}-${++numero}`, cmd: 'update', url: `http://${vue}:${WEB_PORT}/firmware.bin`, size: f.size, sha256: abime ? '0'.repeat(64) : f.sha256, version: f.version };
          aedes.publish({ topic: `mc/v1/${id}/cmd`, payload: JSON.stringify(message), qos: 1 }, () => {});
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ envoye: message }));
        } catch (e) {
          res.writeHead(400);
          res.end(String(e.message));
        }
      });
    } else if (req.method === 'GET' && (req.url.startsWith('/pupitre') || req.url.startsWith('/three/'))) {
      // Le pupitre et sa maquette 3D : des fichiers servis tels quels, sans sortir de leur dossier.
      if (req.url === '/pupitre') { res.writeHead(302, { Location: '/pupitre/' }); return res.end(); }
      const trois = req.url.startsWith('/three/');
      const base = trois ? path.join(__dirname, 'node_modules', 'three') : path.join(__dirname, '..', 'pupitre');
      let rel = decodeURIComponent(req.url.split('?')[0].slice(trois ? 7 : 9)) || 'index.html';
      const fichier = path.join(base, rel);
      if (!fichier.startsWith(base + path.sep) || !fs.existsSync(fichier) || !fs.statSync(fichier).isFile()) { res.writeHead(404); return res.end('introuvable'); }
      const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary', '.bin': 'application/octet-stream' };
      const lourd = /\.(glb|bin|ttf|woff2)$/.test(fichier) || trois;
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(fichier)] || 'application/octet-stream', 'Content-Length': fs.statSync(fichier).size, 'Cache-Control': lourd ? 'max-age=86400' : 'no-store' });
      fs.createReadStream(fichier).pipe(res);
    } else if (req.url === '/' || req.url === '/index.html') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(fs.readFileSync(path.join(__dirname, 'page.html')));
    } else {
      res.writeHead(404);
      res.end();
    }
  }).listen(WEB_PORT);

  const adresses = adressesLocales();
  console.log(`Page du banc      : http://localhost:${WEB_PORT}`);
  console.log(`Serveur de messages : port ${MQTT_PORT}`);
  console.log(`Adresse à donner au module : ${adresses.join(' ou ') || '(aucune adresse réseau trouvée)'}`);
}

main().catch(e => { console.error(e); process.exit(1); });
