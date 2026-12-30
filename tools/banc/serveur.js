// Banc d'essai MicroCoaster.
//
// Lance trois choses :
//   - un serveur de messages (MQTT, port 1883), ouvert au réseau de la maison
//     pour les modules, avec contrôle de leur code d'appairage ;
//   - un serveur web (port 8080), réservé à ce PC : la page du banc, le poste de
//     conduite et le pupitre ;
//   - un petit serveur (port 8081), ouvert au réseau, qui ne sert que le
//     programme des modules, pour leurs mises à jour.
//
// Variables d'environnement : voir README.md. Contrôles : gardes.js. Fichier
// gardé d'un lancement à l'autre : donnees.js. Essais : securite.js.
const net = require('net');
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { pipeline } = require('stream');
const G = require('./gardes');
const { Donnees, MODULES_MAX } = require('./donnees');
const { repond } = G;

const MQTT_PORT = Number(process.env.MQTT_PORT || 1883);
const WEB_PORT = Number(process.env.WEB_PORT || 8080);
const FIRMWARE_PORT = Number(process.env.FIRMWARE_PORT || WEB_PORT + 1);
// Mode essais : un compte « banc », depuis ce PC seulement, peut envoyer
// n'importe quel ordre par MQTT. Jamais activé tout seul.
const BANC = process.env.MC_BANC === '1' || process.argv.includes('--banc');
const BANC_PASSE = process.env.MC_BANC_PASSE || 'banc';

const RACINE = path.join(__dirname, '..', '..');
// Les dossiers servis en entier : premier morceau de l'adresse -> dossier.
const DOSSIERS = { pupitre: path.join(__dirname, '..', 'pupitre'), poste: path.join(__dirname, '..', 'poste'),
  // les modèles 3D sont rangés avec les outils qui fabriquent les images
  modeles: path.join(RACINE, 'docs', 'tools', 'scene3d', 'modeles'), three: path.join(__dirname, 'node_modules', 'three') };
// Un programme par carte : celui du kit ne sait ni commander le vérin de la carte v1.0
// ni surveiller ses accus, et l'inverse n'a pas de sens non plus. « v1.0r2 » est le nom
// interne de la carte v1.0 : un programme écrit pour un autre brochage ne lui va pas.
const compile = cible => path.join(RACINE, '.pio', 'build', cible, 'firmware.bin');
const PROGRAMMES = {
  '/firmware.bin': process.env.MC_FIRMWARE || compile('devkit'),
  '/firmware-v1.0r2.bin': process.env.MC_FIRMWARE_V1 || compile('carte-v1'),
};
// Le programme qui va à cette carte, d'après ce que le module annonce (« hw »). Carte inconnue : aucun.
const PAR_CARTE = new Map([['devkit', '/firmware.bin'], ['pc', '/firmware.bin'], ['v1.0r2', '/firmware-v1.0r2.bin']]);

const donnees = new Donnees(process.env.MC_DONNEES || path.join(__dirname, 'donnees.json'));
const LANCE = Date.now();      // heure du lancement, donnée aux pages
const modules = new Map();     // identifiant -> { status, state, config, suivi }
const aOublier = new Set();
const pages = new Set();       // les flux ouverts : { res, adresse }

const FLUX_MAX = 32, FLUX_PAR_ADRESSE = 8, FLUX_RETARD_MAX = 1048576;
const CONNEXIONS_MAX = 100, CONNEXIONS_PAR_ADRESSE = 20, MESSAGE_MAX = 2048, PAQUET_MAX = 16384;

const debits = { ordre: new G.Debit(5, 5), reglage: new G.Debit(1, 1), nom: new G.Debit(5, 1), code: new G.Debit(3, 1) };
// Codes faux par MQTT, comptés deux fois : par adresse et par module (une même
// machine peut prendre autant d'adresses qu'elle veut).
const essaisWeb = new G.Essais(), essaisMqtt = new G.Essais(), essaisModule = new G.Essais();
// Modules jamais vus : trois d'un coup, puis un toutes les 20 secondes, en tout.
const premieres = new G.Debit(3, 3 / 60);

// ---------- Adresses ----------
const sansPrefixe = a => (a || '').replace(/^::ffff:/, '');
const boucle = a => /^127\./.test(a) || a === '::1';
let adresses = { lues: 0, liste: [] };
// Les adresses de ce PC sur le réseau, celles du réseau de la maison d'abord.
function adressesLocales() {
  if (Date.now() - adresses.lues > 5000) {
    const toutes = Object.values(os.networkInterfaces()).flat().filter(a => a && a.family === 'IPv4' && !a.internal).map(a => a.address);
    const rang = a => (/^192\.168\.56\./.test(a) ? 2 : /^100\./.test(a) ? 1 : 0);
    adresses = { lues: Date.now(), liste: toutes.sort((a, b) => rang(a) - rang(b)) };
  }
  return adresses.liste;
}
const cePC = a => boucle(a) || adressesLocales().includes(a);
const NOMS_HOTES = ['localhost', '127.0.0.1', '[::1]', ...(process.env.MC_HOTES || '').split(',').map(h => h.trim().toLowerCase()).filter(Boolean)];
const hotes = () => new Set([...NOMS_HOTES, ...adressesLocales()].flatMap(h => (WEB_PORT === 80 ? [h, `${h}:80`] : [`${h}:${WEB_PORT}`])));

// ---------- Les programmes compilés sur ce PC, proposés aux modules ----------
const lus = new Map();
function firmware(chemin = '/firmware.bin') {
  const fichier = PROGRAMMES[chemin];
  try {
    const ini = path.join(RACINE, 'platformio.ini'), a = fs.statSync(fichier), b = fs.statSync(ini);
    const cle = [a.mtimeMs, a.size, b.mtimeMs].join();
    if (cle !== lus.get(chemin)?.cle) {
      const octets = fs.readFileSync(fichier);
      const version = (/MC_FW_VERSION=\\"([^\\"]+)/.exec(fs.readFileSync(ini, 'utf8')) || [])[1] || '?';
      lus.set(chemin, { cle, f: { octets, version, size: octets.length, sha256: crypto.createHash('sha256').update(octets).digest('hex') } });
    }
    return lus.get(chemin).f;
  } catch { return null; }
}

// ---------- Flux vers les pages ----------
function diffuse(message) {
  const texte = `data: ${JSON.stringify(message)}\n\n`;
  for (const p of pages) ecritFlux(p, texte);
}
function ecritFlux(p, texte) {
  // Une page qui ne lit plus ne doit pas remplir la mémoire du banc.
  if (!p.res.write(texte) && p.res.writableLength > FLUX_RETARD_MAX) p.res.destroy();
}
// Un événement nommé, pas un commentaire : une page peut ainsi voir que la liaison vit.
setInterval(() => { for (const p of pages) ecritFlux(p, 'event: ping\ndata: {}\n\n'); }, 15000).unref();

// Depuis quand : le poste de conduite en a besoin après un rechargement. Heures de ce PC, en ms.
// Gardé en mémoire seulement : un nouveau lancement repart de zéro.
function suis(mod, sujet, c, t) {
  const s = mod.suivi, depuis = (cle, vrai) => { if (!vrai) delete s[cle]; else s[cle] ??= t; };
  if (sujet === 'status' && (!mod.status || !!mod.status.online !== !!c.online)) s.liaison = t;
  if (sujet === 'state') {
    depuis('arret', c.stopped);
    depuis('train', c.train || c.inside);
    depuis('attente', c.waitingFirstPass);
    if (!mod.state || c.position !== mod.state.position) s.voie = t;
    if (mod.state && c.trainCount > mod.state.trainCount) s.passage = t;
  }
  if (sujet === 'event') {
    if (c.event === 'sequence_timeout') s.abandon = t;
    if (c.event === 'sequence_started') delete s.abandon;
    if (c.event === 'sensor_missing') s.detecteur2 = t;
    if (c.event === 'train_pass' && c.direction) delete s.detecteur2;
  }
}

const fiche = (id, m) => ({ ...m, ...(donnees.nom(id) && { nom: donnees.nom(id) }) });

// ---------- Serveur de messages ----------
let aedes;   // créé par main()
const SUJET = /^mc\/v1\/(MC-[A-Z]{2}-[0-9A-F]{6})\/(status|state|config|ack|event|cmd)$/;
const comptes = new WeakMap();   // liaison -> 'module' ou 'banc'
const refus = raison => Object.assign(new Error(raison), { returnCode: 5 });

function egal(a, b) {
  const h = t => crypto.createHash('sha256').update(t).digest();
  return crypto.timingSafeEqual(h(a), h(b));
}

async function creeAedes() {
  const options = {
    heartbeatInterval: 5000, connectTimeout: 10000, maximumPacketSize: PAQUET_MAX, maxSubscriptions: 10, maxInflightInbound: 20,
    authenticate, authorizePublish, authorizeSubscribe,
  };
  const { Aedes, default: ancien } = await import('aedes');
  if (Aedes) return Aedes.createBroker(options);
  console.log('ATTENTION : la bibliothèque aedes installée est ancienne et a des failles connues. Lance « npm ci --ignore-scripts » dans tools/banc.');
  return ancien(options);
}

// Un module se présente avec son identifiant et son code d'appairage. À sa
// première visite, on retient une empreinte de ce code ; ensuite, il est exigé.
function authenticate(client, utilisateur, motDePasse, suite) {
  try {
    const code = motDePasse ? motDePasse.toString() : '', adresse = sansPrefixe(client.conn.remoteAddress);
    if (BANC && utilisateur === 'banc' && /^banc-[\w-]{1,30}$/.test(client.id) && boucle(adresse) && egal(code, BANC_PASSE)) {
      comptes.set(client, 'banc');
      return suite(null, true);
    }
    const id = client.id, cle = `${adresse}|${id}`;
    if (!G.idValide(id) || utilisateur !== id || !G.CODE.test(code) || !client.clean) return suite(refus('identité refusée'));
    if (donnees.connu(id)) {
      if (essaisMqtt.bloque(cle)) return suite(refus('trop d\'essais'));
      // Le vrai module, à son adresse habituelle, passe toujours : les essais
      // d'un autre ne doivent pas pouvoir l'enfermer dehors.
      if (essaisModule.bloque(id) && adresse !== donnees.adresse(id)) return suite(refus('trop d\'essais'));
      if (!donnees.codeBon(id, code)) {
        essaisMqtt.rate(cle);
        // Un compte déjà plein n'est pas prolongé par l'adresse habituelle.
        if (!essaisModule.bloque(id)) essaisModule.rate(id);
        console.log(`${id} refusé (depuis ${adresse}) : ce n'est pas le code retenu pour ce module.`);
        if (essaisModule.bloque(id)) console.log(`  Dix essais faux : ${id} n'est plus accepté pendant 5 minutes, sauf depuis son adresse habituelle (${donnees.adresse(id) || 'inconnue'}). S'il a vraiment changé de code, retire-le du banc (README.md, « Modules retenus »).`);
        return suite(refus('code refusé'));
      }
      essaisMqtt.reussi(cle);
      donnees.retientAdresse(id, adresse);
    } else {
      if (donnees.plein(id)) return refuseNouveau(id, adresse, `le banc retient déjà ${MODULES_MAX} modules`, suite);
      if (!premieres.prend('')) return refuseNouveau(id, adresse, 'trop de nouveaux modules à la fois, il sera accepté un peu plus tard', suite);
      donnees.apprend(id, code, adresse);
      console.log(`${id} : première visite (depuis ${adresse}), son code est retenu.`);
    }
    comptes.set(client, 'module');
    suite(null, true);
  } catch (e) { suite(refus(e.message)); }
}

// Un module jamais vu est refusé. Dit une fois toutes les 10 secondes au plus :
// une rafale de faux modules ne doit pas noyer la fenêtre du banc.
let dernierRefus = 0;
function refuseNouveau(id, adresse, raison, suite) {
  if (Date.now() - dernierRefus > 10000) {
    dernierRefus = Date.now();
    console.log(`${id} (depuis ${adresse}), jamais vu, refusé : ${raison}. Voir README.md, « Modules retenus ».`);
  }
  suite(refus('nouveau module refusé'));
}

// Un module ne publie que sur ses propres sujets, et jamais d'ordre. Un ordre
// n'est jamais « retenu » : il serait rejoué à chaque reconnexion.
function authorizePublish(client, packet, suite) {
  const m = SUJET.exec(packet.topic), compte = client && comptes.get(client);
  if (!m || !compte || packet.qos > 1) return suite(refus('sujet refusé'));
  const [, id, sujet] = m, octets = Buffer.byteLength(packet.payload || '');
  if (packet.retain && !['status', 'state', 'config'].includes(sujet)) return suite(refus('message retenu refusé'));
  if (compte === 'module' && (id !== client.id || sujet === 'cmd')) return suite(refus('sujet refusé'));
  if (octets > (compte === 'banc' ? 8192 : MESSAGE_MAX)) return suite(refus('message trop gros'));
  suite(null);
}
function authorizeSubscribe(client, abonnement, suite) {
  const compte = comptes.get(client);
  const permis = compte === 'banc' ? abonnement.topic.startsWith('mc/v1/') : compte === 'module' && abonnement.topic === `mc/v1/${client.id}/cmd`;
  suite(null, permis ? abonnement : null);   // null : abonnement refusé, la liaison reste
}

const liaisons = new Map();   // adresse -> nombre de liaisons ouvertes
const serveurMqtt = net.createServer(conn => {
  // Une seule machine ne doit pas pouvoir prendre toutes les places.
  const adresse = sansPrefixe(conn.remoteAddress), n = (liaisons.get(adresse) || 0) + 1;
  if (n > CONNEXIONS_PAR_ADRESSE && !boucle(adresse)) { conn.on('error', () => {}); return conn.destroy(); }
  liaisons.set(adresse, n);
  conn.on('close', () => { const reste = liaisons.get(adresse) - 1; if (reste) liaisons.set(adresse, reste); else liaisons.delete(adresse); });
  const client = aedes.handle(conn);
  // Un message annoncé énorme s'accumulerait avant tout contrôle. Les versions
  // récentes d'aedes le coupent elles-mêmes (maximumPacketSize), pas les anciennes.
  conn.on('readable', () => { if (client._parser?._list?.length > PAQUET_MAX) conn.destroy(); });
});
serveurMqtt.maxConnections = CONNEXIONS_MAX;

// Efface du serveur les derniers messages d'un module, son code et son nom, et
// le retire des pages.
function efface(id) {
  aOublier.delete(id);
  for (const sujet of ['status', 'state', 'config']) aedes.publish({ topic: `mc/v1/${id}/${sujet}`, payload: '', retain: true, qos: 1 }, () => {});
  modules.delete(id);
  donnees.oublie(id);
  for (const d of [...Object.values(debits), essaisMqtt, essaisModule]) d.oublie(id);
  diffuse({ oublie: id });
}
function surDepart(client) { if (aOublier.has(client.id)) setTimeout(() => efface(client.id), 500); }

function surMessage(packet) {
  const m = SUJET.exec(packet.topic);
  if (!m || Buffer.byteLength(packet.payload || '') > MESSAGE_MAX) return;
  const [, id, sujet] = m;
  let contenu;
  try { contenu = JSON.parse(packet.payload.toString()); } catch { return; }
  if (!G.estObjet(contenu)) return;
  let mod = modules.get(id);
  if (!mod) {
    if (sujet === 'cmd' || modules.size >= MODULES_MAX) return;
    modules.set(id, mod = { status: null, state: null, config: null, suivi: {} });
    // Les pages déjà ouvertes ne connaissent pas encore son nom.
    if (donnees.nom(id)) diffuse({ id, sujet: 'nom', contenu: { nom: donnees.nom(id) }, heure: Date.now() });
  }
  const heure = Date.now();
  suis(mod, sujet, contenu, heure);
  if (sujet === 'status' || sujet === 'state' || sujet === 'config') mod[sujet] = contenu;
  // Le mot de passe du Wi-Fi et le code ne sont jamais renvoyés vers les pages.
  if (sujet === 'cmd') contenu = { ...contenu, ...(contenu.pass !== undefined && { pass: '•••' }), ...(contenu.code !== undefined && { code: '•••' }) };
  diffuse({ id, sujet, contenu, heure, suivi: mod.suivi });
}

// Relié, et abonné à ses ordres : sinon l'ordre se perdrait sans bruit.
function enLigne(id) {
  const c = Object.hasOwn(aedes.clients, id) ? aedes.clients[id] : null;
  return !!c && c.connected && !c.closed && Object.hasOwn(c.subscriptions, `mc/v1/${id}/cmd`);
}

// Le seul endroit d'où part un ordre. Le numéro est tiré ici : une page ne le
// choisit pas, et personne ne peut le deviner. Rend ce numéro, ou null si le
// message ne tiendrait pas dans la mémoire du module.
function envoie(id, ordre) {
  const numero = crypto.randomUUID(), payload = JSON.stringify({ id: numero, ...ordre });
  if (Buffer.byteLength(payload) > G.ORDRE_MAX) return null;
  aedes.publish({ topic: `mc/v1/${id}/cmd`, payload, qos: 1 }, () => {});
  return numero;
}

// ---------- Requêtes ----------
const erreur = (res, statut, nom, plus) => { repond(res, statut, { erreur: nom, ...plus }); };
const trop = (res, secondes = 1) => { res.setHeader('Retry-After', secondes); erreur(res, 429, 'debit'); };

// Les contrôles communs : identifiant, module connu, module en ligne. Rend faux
// si la réponse est déjà partie.
function moduleJoignable(res, id) {
  if (!modules.has(id)) return erreur(res, 404, 'inconnu'), false;
  if (!enLigne(id)) return erreur(res, 409, 'hors_ligne'), false;
  return true;
}
// Le code tapé par l'utilisateur. Le banc ne le donne jamais, il le vérifie
// seulement ; le module le vérifie aussi. Rend le code, ou undefined.
function codeTape(res, id, code) {
  const propre = typeof code === 'string' ? code.replace(/\s/g, '') : '';
  if (!G.CODE.test(propre)) return erreur(res, 400, 'code'), undefined;
  if (essaisWeb.bloque(id)) return res.setHeader('Retry-After', 300), erreur(res, 429, 'bloque'), undefined;
  if (!debits.code.prend(id)) return trop(res), undefined;
  if (donnees.connu(id) && !donnees.codeBon(id, propre)) {
    essaisWeb.rate(id);
    return erreur(res, 403, 'code'), undefined;
  }
  essaisWeb.reussi(id);
  return propre;
}

async function ordre(req, res) {
  const corps = await G.litJson(req, res);
  if (!corps) return;
  const { id } = corps;
  if (!G.idValide(id)) return erreur(res, 400, 'identifiant');
  const v = G.valideOrdre(corps.ordre);
  if (v.erreur) return erreur(res, 400, v.erreur);
  if (!moduleJoignable(res, id)) return;
  const { cmd } = v.ordre;
  if (cmd === 'sim_pass' && modules.get(id).status?.hw !== 'devkit') return erreur(res, 403, 'simulation');
  // L'arrêt d'urgence n'est jamais freiné.
  if (cmd !== 'stop' && !debits.ordre.prend(id)) return trop(res);
  if (cmd === 'set_config' && !debits.reglage.prend(id)) return trop(res);
  const numero = envoie(id, v.ordre);
  if (!numero) return erreur(res, 413, 'taille');
  repond(res, 200, { id: numero });
}

async function wifi(req, res) {
  const corps = await G.litJson(req, res);
  if (!corps) return;
  const { id, ssid, pass = '' } = corps;
  if (!G.idValide(id)) return erreur(res, 400, 'identifiant');
  if (typeof ssid !== 'string' || !ssid || Buffer.byteLength(ssid) > 32 || typeof pass !== 'string' || Buffer.byteLength(pass) > 64) return erreur(res, 400, 'valeur');
  if (!moduleJoignable(res, id)) return;
  const code = codeTape(res, id, corps.code);
  if (!code) return;
  const numero = envoie(id, { cmd: 'set_wifi', ssid, pass, code });
  if (!numero) return erreur(res, 413, 'taille');
  repond(res, 200, { id: numero });
}

// Oublie un module : s'il est en ligne, il efface ses réglages ; dans tous les
// cas ses traces sont retirées du serveur et des pages.
async function oublier(req, res) {
  const corps = await G.litJson(req, res);
  if (!corps) return;
  const { id } = corps;
  if (!G.idValide(id)) return erreur(res, 400, 'identifiant');
  if (!modules.has(id) && !donnees.connu(id)) return erreur(res, 404, 'inconnu');
  const code = codeTape(res, id, corps.code);
  if (!code) return;
  if (!enLigne(id)) {
    efface(id);
    return repond(res, 200, { enLigne: false });
  }
  aOublier.add(id);
  const numero = envoie(id, { cmd: 'forget', code });
  // S'il refuse (occupé), on n'efface rien : la page affichera son refus.
  setTimeout(() => aOublier.delete(id), 8000).unref();
  repond(res, 200, { enLigne: true, id: numero });
}

// Une liaison est ouverte sous cet identifiant, qu'il écoute ses ordres ou non.
const relie = id => Object.hasOwn(aedes.clients, id) && !aedes.clients[id].closed;

// Les modules que le banc retient, même ceux qu'aucune page ne montre : un
// module absent depuis le lancement du banc, ou qui n'a jamais rien publié.
function connus(req, res) {
  if (!cePC(sansPrefixe(req.socket.remoteAddress))) return erreur(res, 403, 'local');
  repond(res, 200, { max: MODULES_MAX, modules: donnees.liste().map(id => ({ id, nom: donnees.nom(id), enLigne: relie(id) })) });
}

// Retire un module éteint du banc, sans son code. Rien n'est envoyé au module :
// s'il revient, c'est une première visite. Le code retenu est perdu : le premier
// qui se présente avec cet identifiant est cru. D'où « ce PC seulement », même
// quand les pages sont ouvertes au réseau.
async function retirer(req, res) {
  if (!cePC(sansPrefixe(req.socket.remoteAddress))) return erreur(res, 403, 'local');
  const corps = await G.litJson(req, res);
  if (!corps) return;
  const { id } = corps;
  if (!G.idValide(id)) return erreur(res, 400, 'identifiant');
  if (!modules.has(id) && !donnees.liste().includes(id)) return erreur(res, 404, 'inconnu');
  if (relie(id)) return erreur(res, 409, 'en_ligne');
  efface(id);
  repond(res, 200, { retire: id });
}

// Donne un nom à un module. Vide : il reprend son nom d'origine.
async function nommer(req, res) {
  const corps = await G.litJson(req, res);
  if (!corps) return;
  const { id } = corps, nom = G.nomPropre(corps.nom);
  if (!G.idValide(id)) return erreur(res, 400, 'identifiant');
  if (nom === undefined) return erreur(res, 400, 'nom');
  if (!modules.has(id)) return erreur(res, 404, 'inconnu');
  if (!debits.nom.prend(id)) return trop(res);
  donnees.nomme(id, nom);
  diffuse({ id, sujet: 'nom', contenu: { nom }, heure: Date.now() });
  repond(res, 200, { nom });
}

// Demande à un module d'installer le programme compilé sur ce PC. L'adresse et
// l'empreinte viennent d'ici, jamais de la page.
async function miseAJour(req, res) {
  const corps = await G.litJson(req, res);
  if (!corps) return;
  const { id, abime = false } = corps;
  if (!G.idValide(id)) return erreur(res, 400, 'identifiant');
  // « abime » : essai volontaire avec une fausse empreinte, que le module doit refuser.
  if (typeof abime !== 'boolean' || (abime && !BANC) || Object.hasOwn(corps, 'url')) return erreur(res, 400, 'valeur');
  if (!moduleJoignable(res, id)) return;
  const chemin = PAR_CARTE.get(modules.get(id).status?.hw ?? 'devkit');
  const f = chemin && firmware(chemin);
  if (!f) return erreur(res, 404, 'programme');
  if (!debits.ordre.prend(id)) return trop(res);
  // L'adresse de ce PC telle que le module la voit : celle de sa propre liaison.
  const vue = sansPrefixe(aedes.clients[id].conn.localAddress) || adressesLocales()[0];
  const numero = envoie(id, { cmd: 'update', url: `http://${vue}:${FIRMWARE_PORT}${chemin}`, size: f.size, sha256: abime ? '0'.repeat(64) : f.sha256, version: f.version });
  repond(res, 200, { id: numero, version: f.version });
}

function infos(req, res) {
  if (!cePC(sansPrefixe(req.socket.remoteAddress))) return erreur(res, 403, 'local');
  const f = firmware();
  repond(res, 200, { adresses: adressesLocales(), port: MQTT_PORT, firmware: f && { version: f.version, size: f.size }, banc: BANC });
}

function flux(req, res) {
  const adresse = sansPrefixe(req.socket.remoteAddress);
  if (pages.size >= FLUX_MAX || [...pages].filter(p => p.adresse === adresse).length >= FLUX_PAR_ADRESSE) return erreur(res, 503, 'sature');
  const p = { res, adresse };
  pages.add(p);
  res.on('close', () => pages.delete(p));
  res.on('error', () => pages.delete(p));
  res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
  ecritFlux(p, `data: ${JSON.stringify({ depart: Object.fromEntries([...modules].map(([id, m]) => [id, fiche(id, m)])), connus: donnees.liste().map(id => ({ id, nom: donnees.nom(id) })), maintenant: Date.now(), lance: LANCE })}\n\n`);
}

function envoieFirmware(req, res) {
  const f = firmware(req.url);
  if (!f) return erreur(res, 404, 'programme');
  res.writeHead(200, { 'Content-Type': 'application/octet-stream', 'Content-Length': f.size });
  res.end(f.octets);
}

// ---------- Fichiers ----------
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.glb': 'model/gltf-binary', '.bin': 'application/octet-stream',
  '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json',
};

// Un chemin demandé, ramené dans son dossier. Rend undefined s'il est refusé.
function cheminSur(base, rel) {
  // Ni sortie du dossier, ni autre disque, ni flux caché de Windows (« fichier::$DATA »), ni fichier caché.
  if (/[\0\\:]/.test(rel) || rel.split('/').some(m => !m || m.startsWith('.'))) return undefined;
  if (!Object.hasOwn(TYPES, path.extname(rel).toLowerCase())) return undefined;
  const fichier = path.join(base, rel);
  return fichier.startsWith(base + path.sep) ? fichier : undefined;
}

async function envoieFichier(res, fichier, { page = false, garde = false } = {}) {
  let infosFichier;
  try { infosFichier = await fs.promises.stat(fichier); } catch { return erreur(res, 404, 'introuvable'); }
  if (!infosFichier.isFile()) return erreur(res, 404, 'introuvable');
  const entetes = { 'Content-Type': TYPES[path.extname(fichier).toLowerCase()], 'Cache-Control': garde ? 'max-age=86400' : 'no-store' };
  if (page) {
    const html = await fs.promises.readFile(fichier);
    res.writeHead(200, { ...entetes, 'Content-Length': html.length, 'Content-Security-Policy': G.csp(G.empreintesImportmap(html.toString('utf8'))) });
    return res.end(html);
  }
  res.writeHead(200, { ...entetes, 'Content-Length': infosFichier.size });
  pipeline(fs.createReadStream(fichier), res, () => {});   // page fermée en route, disque : la réponse est coupée, rien de plus
}

function fichiers(req, res, chemin) {
  const dossier = chemin.split('/')[1], trois = dossier === 'three';
  let rel;
  try { rel = decodeURIComponent(chemin.slice(dossier.length + 2)); } catch { return erreur(res, 400, 'adresse'); }
  if (!trois && rel === '') rel = 'index.html';
  // De three, seulement ce que la vue 3D charge.
  if (trois && !/^(build\/three\.module(\.min)?\.js|examples\/jsm\/[\w./-]+\.js)$/.test(rel)) return erreur(res, 404, 'introuvable');
  // Des modèles, seulement les trois fichiers de la maquette.
  if (dossier === 'modeles' && !/^(switch\.glb|carte\.json|carte\.bin)$/.test(rel)) return erreur(res, 404, 'introuvable');
  const fichier = cheminSur(DOSSIERS[dossier], rel);
  if (!fichier) return erreur(res, 404, 'introuvable');
  return envoieFichier(res, fichier, { page: /\.html$/i.test(fichier), garde: trois || /\.(glb|bin|ttf|woff2)$/i.test(fichier) });
}

// ---------- Aiguillage des requêtes ----------
const local = nom => (req, res) => envoieFichier(res, path.join(__dirname, nom), { page: nom.endsWith('.html') });
const ROUTES = new Map(Object.entries({
  '/': { GET: local('page.html') },
  '/index.html': { GET: local('page.html') },
  '/page.js': { GET: local('page.js') },
  '/pupitre': { GET: (req, res) => { res.writeHead(302, { Location: '/pupitre/' }); res.end(); } },
  '/poste': { GET: (req, res) => { res.writeHead(302, { Location: '/poste/' }); res.end(); } },
  '/flux': { GET: flux },
  '/infos': { GET: infos },
  '/ordre': { POST: ordre },
  '/oublier': { POST: oublier },
  '/maj': { POST: miseAJour },
  '/module/connus': { GET: connus },
  '/module/nom': { POST: nommer },
  '/module/retirer': { POST: retirer },
  '/module/wifi': { POST: wifi },
}));
const garde = G.creeGarde(hotes);

function traite(req, res) {
  if (!garde(req, res)) return;
  const chemin = req.url.split('?')[0];
  const route = ROUTES.get(chemin) || (/^\/(pupitre|poste|modeles|three)\//.test(chemin) ? { GET: (q, r) => fichiers(q, r, chemin) } : null);
  if (!route) return erreur(res, 404, 'introuvable');
  if (!Object.hasOwn(route, req.method)) {
    res.setHeader('Allow', Object.keys(route).join(', '));
    return erreur(res, 405, 'methode');
  }
  return route[req.method](req, res);
}

// Une requête qui se passe mal ne doit jamais arrêter le banc : ce serait
// perdre l'arrêt d'urgence de tous les modules.
function sansPanne(gestionnaire) {
  return async (req, res) => {
    try { await gestionnaire(req, res); } catch (e) {
      console.error(`Erreur sur ${req.method} : ${e.stack}`);
      if (res.headersSent) res.destroy(); else erreur(res, 500, 'interne');
    }
  };
}
function creeWeb(gestionnaire, connexions) {
  const s = http.createServer({ headersTimeout: 10000, requestTimeout: 15000, maxHeaderSize: 16384 }, sansPanne(gestionnaire));
  s.maxConnections = connexions;
  return s;
}

// Le port des mises à jour, ouvert au réseau : le programme de chaque carte, rien d'autre.
function programmeSeul(req, res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (!Object.hasOwn(PROGRAMMES, req.url)) return erreur(res, 404, 'introuvable');
  if (req.method !== 'GET') { res.setHeader('Allow', 'GET'); return erreur(res, 405, 'methode'); }
  return envoieFirmware(req, res);
}

// ---------- Démarrage ----------
function ecoute(serveur, port, adresse, { quoi, facultatif = false }) {
  return new Promise(pret => {
    const refuse = e => {
      console.error(`${quoi} : impossible d'ouvrir le port ${port}${adresse ? ' sur ' + adresse : ''} (${e.code}).${e.code === 'EADDRINUSE' ? ' Un autre banc tourne peut-être déjà.' : ''}`);
      if (!facultatif) process.exit(1);
      pret(false);
    };
    serveur.once('error', refuse);
    serveur.listen(port, adresse, () => { serveur.off('error', refuse); serveur.on('error', e => console.error(`${quoi} : ${e.message}`)); pret(true); });
  });
}

async function main() {
  aedes = await creeAedes();
  aedes.on('clientDisconnect', surDepart);
  aedes.on('publish', surMessage);
  aedes.on('error', e => console.error(`Serveur de messages : ${e.message}`));
  // Les modules sont sur le réseau : ces deux ports restent ouverts.
  await ecoute(serveurMqtt, MQTT_PORT, '0.0.0.0', { quoi: 'Serveur de messages' });
  await ecoute(creeWeb(programmeSeul, 20), FIRMWARE_PORT, '0.0.0.0', { quoi: 'Mises à jour', facultatif: true });
  // Les pages, elles, ne sont servies qu'à ce PC, sauf demande contraire.
  const ouvert = process.env.MC_BIND;
  if (ouvert) await ecoute(creeWeb(traite, 256), WEB_PORT, ouvert, { quoi: 'Pages' });
  if (!ouvert || !['0.0.0.0', '::', '127.0.0.1'].includes(ouvert)) await ecoute(creeWeb(traite, 256), WEB_PORT, '127.0.0.1', { quoi: 'Pages' });
  if (!ouvert) await ecoute(creeWeb(traite, 256), WEB_PORT, '::1', { quoi: 'Pages (IPv6)', facultatif: true });

  console.log(`Page du banc      : http://localhost:${WEB_PORT}`);
  console.log(`Poste de conduite : http://localhost:${WEB_PORT}/poste/`);
  console.log(`Pupitre           : http://localhost:${WEB_PORT}/pupitre/`);
  console.log(`Serveur de messages : port ${MQTT_PORT}`);
  console.log(`Mises à jour      : port ${FIRMWARE_PORT}`);
  console.log(`Adresse à donner au module : ${adressesLocales().join(' ou ') || '(aucune adresse réseau trouvée)'}`);
  if (ouvert) console.log(`ATTENTION : MC_BIND=${ouvert}, les pages sont ouvertes au réseau, sans mot de passe.`);
  if (BANC) console.log('ATTENTION : mode essais. Le compte « banc » peut tout commander depuis ce PC.');
  console.log('Banc prêt.');
}

main().catch(e => { console.error(e); process.exit(1); });
