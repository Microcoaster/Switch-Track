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

const MQTT_PORT = Number(process.env.MQTT_PORT || 1883);
const WEB_PORT = Number(process.env.WEB_PORT || 8080);

const modules = {};   // identifiant -> { status, state, journal }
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
    diffuse({ id, sujet, contenu, heure: Date.now() });
  });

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
          const message = { id: `b${++numero}`, ...ordre };
          aedes.publish({ topic: `mc/v1/${id}/cmd`, payload: JSON.stringify(message), qos: 1 }, () => {});
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ envoye: message }));
        } catch (e) {
          res.writeHead(400);
          res.end('ordre illisible');
        }
      });
    } else if (req.url === '/infos') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ adresses: adressesLocales(), port: MQTT_PORT }));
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
