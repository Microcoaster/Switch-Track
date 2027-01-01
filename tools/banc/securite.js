// Essais de sécurité du banc, sans aucun matériel.
//
//   node securite.js        (ou : npm run securite)
//
// Le programme lance son propre banc sur d'autres ports (18830, 18080, 18081),
// avec ses propres faux modules et un dossier temporaire : un banc déjà ouvert
// et les vrais modules ne sont pas touchés. Après chaque essai, il vérifie que
// le banc répond toujours. Code de sortie 1 s'il y a un échec.
const http = require('http');
const net = require('net');
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { spawn } = require('child_process');
const mqtt = require('mqtt');
const { Donnees, MODULES_MAX } = require('./donnees');

const MQTT = Number(process.env.ESSAI_MQTT_PORT || 18830), WEB = Number(process.env.ESSAI_WEB_PORT || 18080), PROGRAMME = WEB + 1;
const DOSSIER = fs.mkdtempSync(path.join(os.tmpdir(), 'mc-securite-'));
const DONNEES = path.join(DOSSIER, 'donnees.json'), BINAIRE = path.join(DOSSIER, 'firmware.bin'), BINAIRE_V1 = path.join(DOSSIER, 'firmware-v1.bin');
const octetsBinaire = crypto.randomBytes(60000), octetsV1 = crypto.randomBytes(70000);
fs.writeFileSync(BINAIRE, octetsBinaire);
fs.writeFileSync(BINAIRE_V1, octetsV1);
const CODE = '12345678';
// Les faux modules de ces essais sont déjà connus du banc, sauf MC-ST-0000F1 :
// la limite des premières visites a son propre essai (28).
const dejaConnus = new Donnees(DONNEES);
for (const id of ['A1', 'A7', 'A8', 'B2', 'C3', 'D4', 'E5', 'F6']) dejaConnus.apprend(`MC-ST-0000${id}`, CODE, '127.0.0.1');
const attend = ms => new Promise(r => setTimeout(r, ms));
const jusqua = async (test, ms = 1500) => { for (const fin = Date.now() + ms; Date.now() < fin;) { if (test()) return true; await attend(10); } return !!test(); };

// ---------- Compte rendu ----------
let total = 0, ko = 0, numero = '';
function verifie(quoi, ok, detail = '') {
  total++;
  if (!ok) ko++;
  console.log(`${ok ? 'OK   ' : 'ECHEC'} ${numero.padStart(3)}  ${quoi}${ok || detail === '' ? '' : '  ->  ' + (typeof detail === 'string' ? detail : JSON.stringify(detail))}`);
}
async function essai(n, titre, action) {
  numero = String(n);
  console.log(`\n--- ${n}. ${titre}`);
  try { await action(); } catch (e) { verifie('essai interrompu', false, e.stack); }
  const r = await requete({ chemin: '/pupitre/' });
  verifie('le banc repond toujours', r.statut === 200, r);
}

// ---------- Le banc essayé ----------
let banc = null;
async function lance(env) {
  const { MC_BANC, MC_BIND, MC_HOTES, FIRMWARE_PORT, ...propre } = process.env;
  banc = spawn(process.execPath, [path.join(__dirname, 'serveur.js')], { env: { ...propre, MQTT_PORT: MQTT, WEB_PORT: WEB, MC_DONNEES: DONNEES, MC_FIRMWARE: BINAIRE, MC_FIRMWARE_V1: BINAIRE_V1, ...env } });
  banc.texte = '';
  banc.stdout.on('data', d => { banc.texte += d; });
  banc.stderr.on('data', d => { banc.texte += d; });
  if (!await jusqua(() => banc.texte.includes('Banc prêt') || banc.exitCode !== null, 10000) || banc.exitCode !== null) throw new Error('le banc ne démarre pas :\n' + banc.texte);
}
async function arrete() {
  if (!banc || banc.exitCode !== null) return;
  const fini = new Promise(r => banc.once('exit', r));
  banc.kill();
  await fini;
}
process.on('exit', () => { banc?.kill(); fs.rmSync(DOSSIER, { recursive: true, force: true }); });

// ---------- Requêtes ----------
// http.request plutôt que fetch : lui seul laisse choisir Host, Origin et un chemin abîmé.
function requete({ methode = 'GET', chemin, entetes = {}, corps, hote = '127.0.0.1', port = WEB }) {
  return new Promise(r => {
    const q = http.request({ host: hote, port, method: methode, path: chemin, agent: false, headers: { Host: `localhost:${port}`, ...entetes, ...(corps !== undefined && { 'Content-Length': Buffer.byteLength(corps) }) } }, s => {
      const morceaux = [];
      s.on('data', m => morceaux.push(m));
      s.on('error', e => r({ statut: 0, erreur: e.code }));
      s.on('end', () => {
        const octets = Buffer.concat(morceaux), texte = octets.toString('utf8');
        let json = null;
        try { json = JSON.parse(texte); } catch { /* pas du JSON */ }
        r({ statut: s.statusCode, entetes: s.headers, texte, json, octets });
      });
    });
    q.setTimeout(4000, () => q.destroy());
    q.on('error', e => r({ statut: 0, erreur: e.code || e.message }));
    q.end(corps);
  });
}
const BON = { Origin: `http://localhost:${WEB}`, 'Content-Type': 'application/json', 'Sec-Fetch-Site': 'same-origin', 'Sec-Fetch-Mode': 'cors' };
const poste = (chemin, corps, entetes = BON) => requete({ methode: 'POST', chemin, entetes, corps: typeof corps === 'string' ? corps : JSON.stringify(corps) });
const ordre = (id, o) => poste('/ordre', { id, ordre: o });

// Ouvre /flux et range ce qui arrive.
function flux(entetes = {}) {
  return new Promise(r => {
    const f = { statut: 0, depart: null, messages: [], brut: '', ferme: () => q.destroy() };
    const q = http.request({ host: '127.0.0.1', port: WEB, path: '/flux', agent: false, headers: { Host: `localhost:${WEB}`, ...entetes } }, s => {
      f.statut = s.statusCode;
      if (s.statusCode !== 200) { s.resume(); return r(f); }
      s.on('error', () => {});
      s.on('data', d => {
        f.brut += d;
        f.messages = f.brut.split('\n\n').slice(0, -1).filter(l => l.startsWith('data: ')).map(l => JSON.parse(l.slice(6)));
        if (!f.depart && f.messages[0]) { f.depart = f.messages[0].depart; r(f); }
      });
    });
    q.on('error', () => r(f));
    q.end();
  });
}

// ---------- Faux modules ----------
function relie({ id, utilisateur = id, code = CODE, reconnexion = 0 }) {
  return new Promise(r => {
    const c = mqtt.connect(`mqtt://127.0.0.1:${MQTT}`, { clientId: id, username: utilisateur, password: code, reconnectPeriod: reconnexion, connectTimeout: 3000, will: { topic: `mc/v1/${id}/status`, payload: '{"online":false}', qos: 1, retain: true } });
    c.recus = [];
    c.coupe = false;
    c.on('message', (t, p, k) => {
      let lu = null;   // l'essai 13 lui envoie exprès des messages illisibles
      try { lu = JSON.parse(p.toString()); } catch { /* illisible */ }
      c.recus.push({ sujet: t, ordre: lu || {}, retenu: k.retain, t: Date.now() });
    });
    c.on('error', e => { c.refus = e.code ?? e.message; r(c); });
    c.on('close', () => { c.coupe = true; r(c); });
    c.on('connect', () => { c.coupe = false; c.relie = true; r(c); });
  });
}
async function module_(id, { hw = 'devkit', ...options } = {}) {
  const c = await relie({ id, ...options });
  if (!c.relie) throw new Error(`${id} refusé : ${c.refus}`);
  const presente = () => {
    c.subscribe(`mc/v1/${id}/cmd`, { qos: 1 });
    c.publish(`mc/v1/${id}/status`, JSON.stringify({ online: true, type: 'switch-track', name: 'Switch Track', fw: 'essai', hw, ip: '127.0.0.1' }), { retain: true, qos: 1 });
    c.publish(`mc/v1/${id}/state`, JSON.stringify({ position: 'left', moving: false }), { retain: true, qos: 1 });
  };
  presente();
  c.on('connect', presente);
  c.ordres = () => c.recus.map(x => x.ordre);
  await attend(150);
  return c;
}
// Une connexion MQTT écrite à la main, depuis l'adresse de son choix : tout
// 127.x.x.x mène à ce PC. Rend la réponse du serveur (0 accepté, 5 refusé).
function frappe(id, code, depuis) {
  const champ = t => { const b = Buffer.from(t); return Buffer.concat([Buffer.from([b.length >> 8, b.length & 255]), b]); };
  const corps = Buffer.concat([champ('MQTT'), Buffer.from([4, 0xc2, 0, 30]), champ(id), champ(id), champ(code)]);
  return new Promise(r => {
    const s = net.connect({ host: '127.0.0.1', port: MQTT, localAddress: depuis }, () => s.write(Buffer.concat([Buffer.from([0x10, corps.length]), corps])));
    s.on('data', d => { r(d[3]); s.destroy(); });
    s.on('error', e => r(e.code));
    s.on('close', () => r('coupe'));
    s.setTimeout(3000, () => s.destroy());
  });
}
const abonne = (c, sujet) => new Promise(r => c.subscribe(sujet, { qos: 1 }, (e, g) => r(!e && g?.[0]?.qos < 128)));
const compteBanc = () => relie({ id: 'banc-' + crypto.randomBytes(4).toString('hex'), utilisateur: 'banc', code: 'banc' });
// Publie, puis dit si le serveur a coupé la liaison (sa façon de refuser).
async function publieRefuse(c, sujet, contenu, options = {}) {
  c.publish(sujet, contenu, { qos: 0, ...options });
  return jusqua(() => c.coupe, 800);
}

const M = 'MC-ST-0000F1', UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const cles = o => Object.keys(o || {}).sort().join();

async function principaux() {
  let m = await module_(M);
  const rien = async (avant, ms = 250) => { await attend(ms); return m.recus.length === avant; };

  await essai(1, 'Un ordre normal', async () => {
    const r = await ordre(M, { cmd: 'set_position', position: 'left' });
    verifie('200, et la reponse ne contient que le numero', r.statut === 200 && cles(r.json) === 'id' && UUID.test(r.json.id), r.texte);
    await jusqua(() => m.recus.length > 0);
    const o = m.ordres()[0];
    verifie('le module recoit exactement id, cmd, position', m.recus.length === 1 && cles(o) === 'cmd,id,position' && o.position === 'left' && o.id === r.json.id, o);
  });

  await essai(2, 'Demande venue d\'un autre site', async () => {
    const avant = m.recus.length;
    for (const [chemin, corps] of [['/ordre', { id: M, ordre: { cmd: 'release_stop' } }], ['/oublier', { id: M, code: CODE }], ['/maj', { id: M }], ['/module/wifi', { id: M, ssid: 'x', code: CODE }], ['/module/nom', { id: M, nom: 'x' }], ['/module/retirer', { id: M }]]) {
      for (const Origin of ['https://evil.example', 'null', `http://localhost:${WEB + 9}`]) {
        const r = await poste(chemin, corps, { ...BON, Origin, 'Sec-Fetch-Site': 'cross-site' });
        verifie(`${chemin} depuis ${Origin} : 403`, r.statut === 403, r);
      }
    }
    const sans = await poste('/ordre', { id: M, ordre: { cmd: 'release_stop' } }, { 'Content-Type': 'application/json', 'Sec-Fetch-Site': 'cross-site' });
    verifie('sans Origin mais annonce « cross-site » : 403', sans.statut === 403, sans);
    const lu = await requete({ chemin: '/infos', entetes: { 'Sec-Fetch-Site': 'cross-site', 'Sec-Fetch-Mode': 'no-cors' } });
    verifie('lecture depuis un autre site : 403', lu.statut === 403, lu);
    verifie('le module n\'a rien recu', await rien(avant));
  });

  await essai(3, 'Corps qui n\'est pas annonce en JSON', async () => {
    const avant = m.recus.length;
    for (const type of ['text/plain', 'application/x-www-form-urlencoded', 'application/jsonp', undefined]) {
      const r = await poste('/ordre', { id: M, ordre: { cmd: 'release_stop' } }, type ? { 'Content-Type': type } : {});
      verifie(`${type || 'aucun type'} : 415`, r.statut === 415, r);
    }
    verifie('le module n\'a rien recu', await rien(avant));
  });

  await essai(4, 'Nom d\'hote inconnu (DNS detourne)', async () => {
    const avant = m.recus.length, Host = `evil.example:${WEB}`;
    const f = await flux({ Host });
    verifie('/flux : 421, aucune donnee', f.statut === 421 && !f.depart, f);
    const r = await poste('/ordre', { id: M, ordre: { cmd: 'release_stop' } }, { ...BON, Host, Origin: `http://${Host}` });
    verifie('/ordre : 421', r.statut === 421, r);
    const p = await requete({ chemin: '/pupitre/', entetes: { Host: 'localhost' } });
    verifie('bon nom sans le port : 421', p.statut === 421, p.statut);
    verifie('le module n\'a rien recu', await rien(avant));
  });

  await essai(5, 'Ordres interdits aux pages', async () => {
    const avant = m.recus.length;
    for (const cmd of ['update', 'restart', 'set_wifi', 'forget', 'sim_wire', 'sim_button', 'danse', '', 'constructor', '__proto__', 7, null, ['stop']]) {
      const r = await ordre(M, { cmd, url: 'http://evil.example/fw.bin', size: 1, sha256: '0'.repeat(64), ssid: 'x', code: CODE });
      verifie(`${JSON.stringify(cmd)} : 400`, r.statut === 400, r);
    }
    verifie('le module n\'a rien recu', await rien(avant));
  });

  await essai(6, 'Le code d\'appairage ne sort jamais du banc', async () => {
    const f = await flux(), reponses = [];
    for (const [chemin, corps] of [['/ordre', { id: M, ordre: { cmd: 'set_wifi' } }], ['/ordre', { id: M, ordre: { cmd: 'forget' } }], ['/oublier', { id: M }], ['/module/wifi', { id: M, ssid: 'x' }]]) reponses.push(await poste(chemin, corps));
    verifie('demandes sans code : toutes refusees', reponses.every(r => r.statut === 400), reponses.map(r => r.statut));
    verifie('aucune reponse ne contient le code', reponses.every(r => !r.texte.includes(CODE)));
    verifie('le flux ne contient pas le code', !f.brut.includes(CODE));
    f.ferme();
  });

  await essai(7, 'Champs en trop', async () => {
    await attend(1100);
    const avant = m.recus.length;
    const r = await ordre(M, { id: 'x', cmd: 'stop', foo: 1, retain: true });
    await jusqua(() => m.recus.length > avant);
    const recu = m.recus.at(-1), o = recu.ordre;
    verifie('numero tire par le serveur, champs inconnus retires', r.statut === 200 && UUID.test(r.json.id) && cles(o) === 'cmd,id' && o.id === r.json.id, o);
    verifie('ordre non retenu', recu.retenu === false);
  });

  await essai(8, 'Identifiants tordus', async () => {
    const avant = m.recus.length;
    for (const id of ['../x', 'a/b', '+', '#', '__proto__', 'constructor', [M], null, 'M'.repeat(41), M.toLowerCase(), M + '\n', '', 5, {}]) {
      const r = await ordre(id, { cmd: 'stop' });
      verifie(`${JSON.stringify(id).slice(0, 30)} : 400`, r.statut === 400, r);
    }
    verifie('rien n\'est publie', await rien(avant));
  });

  await essai(9, 'Corps abimes', async () => {
    for (const corps of ['', '{', 'null', '[]', '"x"', '{"id":1}', '['.repeat(5000), '['.repeat(2000), '{"id":"' + M + '"}', '{"id":"' + M + '","ordre":[]}']) {
      const r = await poste('/ordre', corps);
      verifie(`${corps.slice(0, 24) || '(vide)'} : ${r.statut}`, r.statut === 400 || r.statut === 413, r);
    }
  });

  await essai(10, 'Corps de 100 ko', async () => {
    const r = await poste('/ordre', 'x'.repeat(100000));
    verifie('413 (ou liaison coupee)', r.statut === 413 || r.erreur === 'ECONNRESET' || r.erreur === 'EPIPE', r);
    const morceaux = await new Promise(fin => {   // taille non annoncée
      const q = http.request({ host: '127.0.0.1', port: WEB, method: 'POST', path: '/ordre', agent: false, headers: { Host: `localhost:${WEB}`, ...BON, 'Transfer-Encoding': 'chunked' } }, s => { s.resume(); fin(s.statusCode); });
      q.on('error', e => fin(e.code));
      for (let i = 0; i < 50; i++) q.write('x'.repeat(2000));
      q.end();
    });
    verifie('meme chose sans annoncer la taille', morceaux === 413 || morceaux === 'ECONNRESET' || morceaux === 'EPIPE', morceaux);
  });

  await essai(11, 'Adresses mal codees', async () => {
    for (const chemin of ['/pupitre/%zz', '/pupitre/%', '/three/%E0%A4%A']) {
      const r = await requete({ chemin });
      verifie(`${chemin} : 400`, r.statut === 400, r);
    }
  });

  await essai(12, 'Sortir du dossier servi', async () => {
    for (const chemin of ['/pupitre/..%2fbanc%2fserveur.js', '/pupitre/..%5cbanc%5cserveur.js', '/pupitre/%2e%2e/banc/serveur.js', '/pupitre/../banc/serveur.js', '/pupitre/../banc/donnees.json', '/three/..%2faedes%2fpackage.json', '/three/package.json', '/three/src/Three.js',
      '/pupitre/%00', '/pupitre/index.html%00.js', '/pupitrefoo', '/pupitre/index.html::$DATA', '/pupitre/index.html%3A%3A%24DATA', '/pupitre/README.md', '/pupitre/C:%5cWindows%5cwin.ini', '/pupitre/.git/config.json', '/pupitre//index.html', '/serveur.js', '/donnees.json',
      '/poste/..%2fbanc%2fserveur.js', '/poste/..%5cbanc%5cserveur.js', '/poste/%2e%2e/banc/donnees.json', '/poste/vues/..%2f..%2fbanc%2fserveur.js', '/postefoo', '/poste/README.md', '/poste/%00', '/poste/index.html::$DATA', '/constructor/index.html',
      '/modeles/', '/modeles/compacter.mjs', '/modeles/..%2fvues.json', '/modeles/../vues.json', '/modelesfoo']) {
      const r = await requete({ chemin });
      verifie(`${chemin} : ${r.statut}`, (r.statut === 400 || r.statut === 404) && !/require\(|"version"|<html|\[fonts\]/.test(r.texte), r);
    }
    verifie('un fichier normal est bien servi', (await requete({ chemin: '/three/build/three.module.js' })).statut === 200);
    for (const nom of ['switch.glb', 'carte.json', 'carte.bin']) verifie(`le modele ${nom} est servi`, (await requete({ chemin: `/modeles/${nom}` })).statut === 200);
  });

  await essai(13, 'Ordres MQTT abimes', async () => {
    const f = await flux(), b = await compteBanc(), avant = f.messages.length;
    for (const texte of ['null', '1', '[]', '{', '"x"', '']) b.publish(`mc/v1/${M}/cmd`, texte);
    await attend(400);
    verifie('rien n\'arrive aux pages', f.messages.length === avant, f.messages.slice(avant));
    b.publish(`mc/v1/${M}/cmd`, JSON.stringify({ id: 'e1', cmd: 'set_wifi', ssid: 'x', pass: 'secretwifi', code: CODE }));
    await jusqua(() => f.messages.length > avant);
    verifie('mot de passe et code masques dans le flux', f.messages.length > avant && !f.brut.includes('secretwifi') && !f.brut.includes(CODE), f.messages.at(-1));
    f.ferme(); b.end(true);
  });

  await essai(14, 'Script ou nom reserve dans un sujet', async () => {
    for (const id of ['"><img src=x onerror=alert(1)>', '__proto__', 'constructor', 'MC-ST-0000f1']) {
      const b = await compteBanc(), a = await module_('MC-ST-0000A1');
      verifie(`${id} : refuse au compte d'essai`, await publieRefuse(b, `mc/v1/${id}/status`, '{"online":true}', { retain: true }));
      verifie(`${id} : refuse a un module`, await publieRefuse(a, `mc/v1/${id}/status`, '{"online":true}', { retain: true }));
      b.end(true); a.end(true);
    }
    const f = await flux();
    verifie('aucun n\'apparait dans une nouvelle page', Object.keys(f.depart).every(k => /^MC-ST-0000(F1|A1)$/.test(k)), Object.keys(f.depart));
    f.ferme();
  });

  await essai(15, 'Usurper un module par MQTT', async () => {
    verifie('mauvais code pour un module connu : refuse', (await relie({ id: M, code: '87654321' })).refus === 5);
    verifie('... le vrai module reste relie', !m.coupe);
    for (const [quoi, o] of [['autre nom d\'utilisateur', { id: M, utilisateur: 'MC-ST-0000A1' }], ['sans code', { id: M, code: '' }], ['identifiant tordu', { id: 'intrus' }], ['faux compte d\'essai', { id: 'banc-x', utilisateur: 'banc', code: 'faux' }], ['compte d\'essai avec l\'identifiant d\'un module', { id: M, utilisateur: 'banc', code: 'banc' }]]) {
      verifie(`${quoi} : refuse`, (await relie(o)).refus === 5);
    }
    const avant = m.recus.length;
    for (const sujet of [`mc/v1/${M}/status`, `mc/v1/${M}/cmd`, 'mc/v1/MC-ST-0000A1/cmd', 'autre/sujet']) {
      const a = await module_('MC-ST-0000A1');
      verifie(`un module qui publie sur ${sujet} : refuse`, await publieRefuse(a, sujet, '{"id":"z","cmd":"release_stop","online":false}'));
      a.end(true);
    }
    const f = await flux();
    verifie('... la fiche du vrai module n\'a pas change', f.depart[M].status.online === true, f.depart[M]);
    f.ferme();
    const a = await module_('MC-ST-0000A1');
    for (const sujet of ['mc/v1/#', '#', `mc/v1/${M}/cmd`, 'mc/v1/+/cmd', 'mc/v1/MC-ST-0000A1/#']) verifie(`un module qui s'abonne a ${sujet} : refuse`, !await abonne(a, sujet));
    const b = await compteBanc();
    verifie('ordre « retenu » : refuse, meme au compte d\'essai', await publieRefuse(b, `mc/v1/${M}/cmd`, '{"id":"r","cmd":"release_stop"}', { retain: true }));
    verifie('le vrai module n\'a rien recu', await rien(avant));
    verifie('... et il est toujours relie', !m.coupe && (await ordre(M, { cmd: 'stop' })).statut === 200 && await jusqua(() => m.recus.length === avant + 1));
    a.end(true); b.end(true);

    const v = await module_('MC-ST-0000B2'); v.end(true); await attend(100);
    const codes = [];
    for (let i = 0; i < 10; i++) codes.push((await relie({ id: 'MC-ST-0000B2', code: '0000000' + i })).refus);
    verifie('dix codes faux : tous refuses', codes.every(c => c === 5), codes);
    verifie('... ensuite meme le bon est refuse, un moment', (await relie({ id: 'MC-ST-0000B2' })).refus === 5);
  });

  await essai(16, 'En-tetes de protection', async () => {
    for (const [quoi, q] of [['/pupitre/', { chemin: '/pupitre/' }], ['un fichier du pupitre', { chemin: '/pupitre/scene.js' }], ['/poste/', { chemin: '/poste/' }], ['un fichier du poste', { chemin: '/poste/vues/file.js' }], ['/', { chemin: '/' }], ['/page.js', { chemin: '/page.js' }], ['/infos', { chemin: '/infos' }], ['404', { chemin: '/rien' }], ['403', { chemin: '/infos', entetes: { Origin: 'https://evil.example' } }], ['421', { chemin: '/', entetes: { Host: 'evil.example' } }]]) {
      const { entetes: h = {} } = await requete(q), csp = h['content-security-policy'] || '', scripts = /script-src ([^;]*)/.exec(csp)?.[1] || '';
      verifie(`${quoi} : complets`, csp.startsWith("default-src 'none'") && csp.includes("frame-ancestors 'none'") && csp.includes("base-uri 'none'") && scripts.startsWith("'self'") && !/unsafe|\*|http/.test(scripts)
        && h['x-content-type-options'] === 'nosniff' && h['x-frame-options'] === 'DENY' && h['referrer-policy'] === 'no-referrer' && h['cross-origin-resource-policy'] === 'same-origin' && h['cross-origin-opener-policy'] === 'same-origin' && !!h['permissions-policy'] && !h['access-control-allow-origin'], h);
    }
    for (const dossier of ['pupitre', 'poste']) {
      const p = await requete({ chemin: `/${dossier}/` }), carte = /<script type="importmap">([\s\S]*?)<\/script>/.exec(p.texte);
      if (carte) verifie(`la carte des modules du ${dossier} est autorisee par son empreinte`, p.entetes['content-security-policy'].includes(`'sha256-${crypto.createHash('sha256').update(carte[1].replace(/\r\n?/g, '\n')).digest('base64')}'`));
    }
    const poste_ = (await requete({ chemin: '/poste/' })).texte, vers = await requete({ chemin: '/poste' });
    verifie('poste : aucun script ecrit dans la page, sauf la carte des modules', !/<script(?![^>]*\b(?:src=|type="importmap"))/i.test(poste_) && !/<[^>]+\son\w+\s*=/i.test(poste_));
    verifie('/poste mene a /poste/', vers.statut === 302 && vers.entetes.location === '/poste/', vers);
    const page = (await requete({ chemin: '/' })).texte, js = (await requete({ chemin: '/page.js' })).texte;
    verifie('page du banc : aucun script ecrit dans la page', !/<script(?![^>]*\bsrc=)/i.test(page) && !/\son\w+\s*=/i.test(page) && !/\son(click|change|input|load|error)\s*=\s*["']/i.test(js));
    verifie('page du banc : aucun mot de passe garde par le navigateur', !/localStorage\.setItem|sessionStorage/.test(js) && js.includes("localStorage.removeItem('mc-wifi')"));
  });

  await essai(17, 'Trop de pages ouvertes', async () => {
    const f = [];
    for (let i = 0; i < 9; i++) f.push(await flux());
    verifie('huit flux acceptes, le neuvieme refuse (503)', f.slice(0, 8).every(x => x.statut === 200) && f[8].statut === 503, f.map(x => x.statut));
    verifie('l\'arret d\'urgence passe quand meme', (await ordre(M, { cmd: 'stop' })).statut === 200);
    f.forEach(x => x.ferme());
    await attend(200);
    const g = await flux();
    verifie('apres fermeture : de nouveau accepte', g.statut === 200);
    g.ferme();
  });

  await essai(18, 'Arret vers un module absent', async () => {
    const r = await ordre('MC-ST-0000EE', { cmd: 'stop' });
    verifie('module inconnu : 404', r.statut === 404 && r.json.erreur === 'inconnu', r);
    const c = await module_('MC-ST-0000C3');
    verifie('module relie : 200', (await ordre('MC-ST-0000C3', { cmd: 'stop' })).statut === 200);
    c.end(true); await attend(200);
    const s = await ordre('MC-ST-0000C3', { cmd: 'stop' });
    verifie('module debranche : 409 hors_ligne', s.statut === 409 && s.json.erreur === 'hors_ligne', s);
  });

  await essai(19, 'Rafale d\'ordres, puis arret', async () => {
    await attend(1100);
    const statuts = (await Promise.all(Array.from({ length: 30 }, () => ordre(M, { cmd: 'set_position', position: 'toggle' })))).map(r => r.statut);
    verifie(`une partie refusee (429) : ${statuts.filter(s => s === 429).length} sur 30`, statuts.includes(429) && statuts.includes(200) && statuts.every(s => s === 200 || s === 429));
    const t = Date.now(), r = await ordre(M, { cmd: 'stop' });
    const recu = () => m.recus.find(x => x.ordre.id === r.json?.id);
    verifie('l\'arret est accepte', r.statut === 200, r);
    verifie('... et recu en moins de 300 ms', await jusqua(recu) && recu().t - t < 300);
    const arrets = (await Promise.all(Array.from({ length: 30 }, () => ordre(M, { cmd: 'stop' })))).map(x => x.statut);
    verifie('trente arrets de suite : aucun n\'est freine', arrets.every(s => s === 200), arrets);
  });

  await essai(20, 'Depuis une autre machine du reseau', async () => {
    const ip = Object.values(os.networkInterfaces()).flat().find(a => a.family === 'IPv4' && !a.internal)?.address;
    if (!ip) return console.log('      (aucune adresse reseau sur ce PC : essai impossible)');
    const r = await requete({ hote: ip, chemin: '/pupitre/', entetes: { Host: `${ip}:${WEB}` } });
    verifie('les pages ne repondent pas sur l\'adresse du reseau', r.statut === 0, r);
    const f = await requete({ hote: ip, port: PROGRAMME, chemin: '/firmware.bin' });
    verifie('le port des mises a jour donne le programme', f.statut === 200 && f.octets.equals(octetsBinaire), f.statut);
    for (const [methode, chemin] of [['GET', '/flux'], ['GET', '/'], ['GET', '/infos'], ['GET', '/pupitre/'], ['POST', '/ordre'], ['GET', '/firmware.bin/../serveur.js']]) {
      const x = await requete({ hote: ip, port: PROGRAMME, methode, chemin, entetes: BON });
      verifie(`... et rien d'autre : ${methode} ${chemin} : ${x.statut}`, x.statut === 404, x);
    }
    verifie('... POST /firmware.bin : 405', (await requete({ hote: ip, port: PROGRAMME, methode: 'POST', chemin: '/firmware.bin' })).statut === 405);
    verifie('le programme n\'est plus sur le port des pages', (await requete({ chemin: '/firmware.bin' })).statut === 404);
  });

  // ---------- En plus de la revue ----------
  await essai(21, 'Reglages et simulation', async () => {
    await attend(1100);
    let avant = m.recus.length;
    const bon = { cmd: 'set_config', mode: 'auto', before: 2, returnHome: false, clearMs: 2000 };
    const r = await ordre(M, { ...bon, url: 'x', inconnu: 1 });
    await jusqua(() => m.recus.length > avant);
    verifie('reglages connus transmis, les autres retires', r.statut === 200 && cles(m.ordres().at(-1)) === 'before,clearMs,cmd,id,mode,returnHome', m.ordres().at(-1));
    verifie('deuxieme reglage dans la meme seconde : 429', (await ordre(M, bon)).statut === 429);
    await attend(1100); avant = m.recus.length;
    for (const mauvais of [{}, { before: 0 }, { before: 1.5 }, { before: '2' }, { after: 10 }, { mode: 'turbo' }, { returnHome: 'oui' }, { clearMs: 70000 }, { timeoutS: 601 }, { sensor2: { a: 1 } }]) verifie(`${JSON.stringify(mauvais)} : 400`, (await ordre(M, { cmd: 'set_config', ...mauvais })).statut === 400);
    for (const mauvais of ['haut', undefined, ['left']]) verifie(`position ${JSON.stringify(mauvais)} : 400`, (await ordre(M, { cmd: 'set_position', position: mauvais })).statut === 400);
    verifie('rien n\'est parti', await rien(avant));
    verifie('sim_pass vers un ESP32 nu : 200', (await ordre(M, { cmd: 'sim_pass', sensor: 2 })).statut === 200);
    verifie('sim_pass, detecteur 3 : 400', (await ordre(M, { cmd: 'sim_pass', sensor: 3 })).statut === 400);
    const carte = await module_('MC-ST-0000D4', { hw: 'v1.0r2' });
    verifie('sim_pass vers un vrai module : 403', (await ordre('MC-ST-0000D4', { cmd: 'sim_pass', sensor: 1 })).statut === 403);
    carte.end(true);
    for (const [methode, chemin, permis] of [['GET', '/ordre', 'POST'], ['POST', '/flux', 'GET'], ['PUT', '/infos', 'GET'], ['DELETE', '/pupitre/index.html', 'GET']]) {
      const x = await requete({ methode, chemin, entetes: BON });
      verifie(`${methode} ${chemin} : 405`, x.statut === 405 && x.entetes.allow === permis, x);
    }
  });

  await essai(22, 'Nom d\'un module', async () => {
    const f = await flux();
    const r = await poste('/module/nom', { id: M, nom: '  Gare <b>nord</b>  ' });
    verifie('nom enregistre, espaces retires', r.statut === 200 && r.json.nom === 'Gare <b>nord</b>', r);
    await jusqua(() => f.messages.some(x => x.sujet === 'nom'));
    verifie('annonce aux pages ouvertes', f.messages.some(x => x.id === M && x.sujet === 'nom' && x.contenu.nom === 'Gare <b>nord</b>'));
    const g = await flux();
    verifie('present dans « depart »', g.depart[M].nom === 'Gare <b>nord</b>', g.depart[M]);
    verifie('33 caracteres : 400', (await poste('/module/nom', { id: M, nom: 'x'.repeat(33) })).statut === 400);
    verifie('pas un texte : 400', (await poste('/module/nom', { id: M, nom: { a: 1 } })).statut === 400);
    verifie('module inconnu : 404', (await poste('/module/nom', { id: 'MC-ST-0000EE', nom: 'x' })).statut === 404);
    f.ferme(); g.ferme();
  });

  await essai(23, 'Wi-Fi, mise a jour, oubli', async () => {
    const id = 'MC-ST-0000E5', e = await module_(id), f = await flux();
    verifie('Wi-Fi, faux code : 403', (await poste('/module/wifi', { id, ssid: 'Box', pass: 'motdepasse', code: '00000000' })).statut === 403);
    verifie('oubli, faux code : 403', (await poste('/oublier', { id, code: '00000000' })).statut === 403);
    verifie('oubli sans code : 400', (await poste('/oublier', { id })).statut === 400);
    await attend(150);
    verifie('le module n\'a rien recu', e.recus.length === 0);
    const w = await poste('/module/wifi', { id, ssid: 'Box', pass: 'motdepasse', code: '1234 5678' });
    await jusqua(() => e.recus.length === 1);
    verifie('Wi-Fi, bon code : transmis, reponse reduite au numero', w.statut === 200 && cles(w.json) === 'id' && e.ordres()[0]?.code === CODE && e.ordres()[0]?.pass === 'motdepasse', w);
    verifie('ni code ni mot de passe dans le flux', !f.brut.includes(CODE) && !f.brut.includes('motdepasse'));

    verifie('mise a jour avec une adresse choisie par la page : 400', (await poste('/maj', { id, url: 'http://evil.example/fw.bin' })).statut === 400);
    const u = await poste('/maj', { id });
    await jusqua(() => e.recus.length === 2);
    const o = e.ordres()[1];
    verifie('mise a jour : adresse et empreinte fixees par le banc', u.statut === 200 && cles(u.json) === 'id,version' && o?.url === `http://127.0.0.1:${PROGRAMME}/firmware.bin` && o.sha256 === crypto.createHash('sha256').update(octetsBinaire).digest('hex') && o.size === octetsBinaire.length, o);
    const telecharge = await requete({ port: PROGRAMME, chemin: new URL(o.url).pathname });
    verifie('... et cette adresse donne bien le programme', telecharge.octets?.equals(octetsBinaire));

    // Chaque carte recoit son programme, et jamais celui d'une autre.
    const v1 = await module_('MC-ST-0000A7', { hw: 'v1.0r2' }), autre = await module_('MC-ST-0000A8', { hw: 'v9.9' });
    const ancienne = await module_('MC-ST-0000A9', { hw: 'v1.0' });
    const uv1 = await poste('/maj', { id: 'MC-ST-0000A7' });
    await jusqua(() => v1.recus.length === 1);
    const ov1 = v1.ordres()[0];
    verifie('carte v1.0 : son propre programme', uv1.statut === 200 && ov1?.url === `http://127.0.0.1:${PROGRAMME}/firmware-v1.0r2.bin` && ov1.size === octetsV1.length && ov1.sha256 === crypto.createHash('sha256').update(octetsV1).digest('hex'), ov1);
    verifie('... et cette adresse le donne', (await requete({ port: PROGRAMME, chemin: '/firmware-v1.0r2.bin' })).octets?.equals(octetsV1));
    const ua = await poste('/maj', { id: 'MC-ST-0000A8' });
    await attend(150);
    verifie('carte inconnue : aucun programme propose', ua.statut === 404 && ua.json.erreur === 'programme' && autre.recus.length === 0, ua);
    const uo = await poste('/maj', { id: 'MC-ST-0000A9' });
    await attend(150);
    verifie('carte annoncee v1.0, ancien brochage : aucun programme propose', uo.statut === 404 && uo.json.erreur === 'programme' && ancienne.recus.length === 0, uo);
    verifie('... et l\'ancienne adresse ne donne rien', (await requete({ port: PROGRAMME, chemin: '/firmware-v1.0.bin' })).statut === 404);
    v1.end(true); autre.end(true); ancienne.end(true);

    await attend(2000);
    const x = await poste('/oublier', { id, code: CODE });
    await jusqua(() => e.recus.length === 3);
    verifie('oubli, bon code : le module recoit forget', x.statut === 200 && x.json.enLigne === true && !x.texte.includes(CODE) && e.ordres()[2]?.cmd === 'forget', x);
    e.end(true);
    verifie('... puis il disparait des pages et du fichier', await jusqua(() => f.messages.some(k => k.oublie === id), 2500) && !fs.readFileSync(DONNEES, 'utf8').includes(id));
    f.ferme();

    const g = await module_('MC-ST-0000F6'), statuts = [];
    for (let i = 0; i < 10; i++) { statuts.push((await poste('/oublier', { id: 'MC-ST-0000F6', code: '0000000' + i })).statut); await attend(1050); }
    const bloque = await poste('/oublier', { id: 'MC-ST-0000F6', code: CODE });
    verifie('dix codes faux : plus aucun essai, meme avec le bon', statuts.every(s => s === 403) && bloque.statut === 429 && bloque.json.erreur === 'bloque', [statuts, bloque]);
    verifie('... l\'arret d\'urgence passe toujours', (await ordre('MC-ST-0000F6', { cmd: 'stop' })).statut === 200);
    g.end(true);
  });

  await essai(24, 'Paquets MQTT faits pour planter le serveur', async () => {
    const profond = 'a/'.repeat(30000) + 'b';
    const a = await module_('MC-ST-0000A1');
    verifie('sujet de 30000 niveaux : liaison coupee', await publieRefuse(a, profond, 'x')); a.end(true);
    const b = await module_('MC-ST-0000A1');
    verifie('abonnement de 150 niveaux : refuse', !await abonne(b, '+/'.repeat(150) + '#')); b.end(true);
    const w = mqtt.connect(`mqtt://127.0.0.1:${MQTT}`, { clientId: 'MC-ST-0000A1', username: 'MC-ST-0000A1', password: CODE, reconnectPeriod: 0, will: { topic: profond, payload: 'x' } });
    w.on('error', () => {});
    await attend(400); w.stream?.destroy(); await attend(300);
    verifie('derniere volonte de 30000 niveaux : sans effet', banc.exitCode === null);
    const g = await module_('MC-ST-0000A1');
    verifie('message de 3000 octets : refuse', await publieRefuse(g, 'mc/v1/MC-ST-0000A1/event', 'x'.repeat(3000))); g.end(true);
    const q = await module_('MC-ST-0000A1');
    verifie('qualite de service 2 : refusee', await publieRefuse(q, 'mc/v1/MC-ST-0000A1/event', '{}', { qos: 2 })); q.end(true);
    for (const octets of [Buffer.from('GET / HTTP/1.1\r\n\r\n'), Buffer.alloc(2000, 0xff), Buffer.from([0x30, 0xff, 0xff, 0xff, 0x7f]), crypto.randomBytes(5000), Buffer.alloc(0)]) {
      await new Promise(r => { const s = net.connect(MQTT, '127.0.0.1', () => { s.write(octets); setTimeout(() => { s.destroy(); r(); }, 60); }); s.on('error', () => {}); });
    }
    const coupe = await new Promise(r => {   // annonce 200 Mo, envoie sans s'arrêter
      const s = net.connect(MQTT, '127.0.0.1', () => { s.write(Buffer.from([0x10, 0x80, 0x80, 0x80, 0x64])); const t = setInterval(() => s.write(Buffer.alloc(16384)), 5); s.on('close', () => { clearInterval(t); r(true); }); setTimeout(() => { clearInterval(t); s.destroy(); r(false); }, 3000); });
      s.on('error', () => {});
    });
    verifie('paquet annonce de 200 Mo : coupe avant d\'etre accumule', coupe);
    verifie('le vrai module est toujours relie', !m.coupe);
  });

  m.end(true);
}

// Le banc relancé, cette fois en mode normal : c'est celui qui sert tous les jours.
async function relance() {
  const reel = await module_(M, { reconnexion: 300 });
  await essai(25, 'Banc arrete puis relance, sans le mode essais', async () => {
    const brut = fs.readFileSync(DONNEES, 'utf8');
    verifie('le fichier garde une empreinte, pas le code', brut.includes(M) && !brut.includes(CODE));
    await arrete();
    await jusqua(() => reel.coupe, 3000);
    await lance({});
    verifie('le module se relie tout seul', await jusqua(() => !reel.coupe && reel.connected, 6000));
    await attend(300);
    const f = await flux();
    verifie('il est la, avec son nom', f.depart[M]?.status?.online === true && f.depart[M].nom === 'Gare <b>nord</b>', f.depart);
    f.ferme();
    const avant = reel.recus.length;
    verifie('il recoit les ordres', (await ordre(M, { cmd: 'stop' })).statut === 200 && await jusqua(() => reel.recus.length === avant + 1));
    verifie('un faux code est toujours refuse', (await relie({ id: M, code: '87654321' })).refus === 5 && !reel.coupe);
    verifie('le compte d\'essai n\'existe pas', (await compteBanc()).refus === 5);
    verifie('mise a jour « abimee » : 400', (await poste('/maj', { id: M, abime: true })).statut === 400);
    verifie('nom vide : le nom d\'origine revient', (await poste('/module/nom', { id: M, nom: ' ' })).json?.nom === '' && !fs.readFileSync(DONNEES, 'utf8').includes('nord'));
  });
  reel.end(true);

  await essai(26, 'Fichier de donnees abime', async () => {
    await arrete();
    fs.writeFileSync(DONNEES, '{"modules":{"MC-ST');
    await lance({});
    verifie('le banc demarre et met le fichier de cote', fs.existsSync(DONNEES + '.abime'));
    const n = await module_(M);
    verifie('le module est de nouveau accepte', !!n.relie);
    n.end(true);
  });

  await essai(27, 'Deviner un code en changeant d\'adresse', async () => {
    await arrete();
    fs.rmSync(DONNEES + '.abime');
    fs.rmSync(DONNEES);
    const d = new Donnees(DONNEES), connus = ['A7', 'A8', 'A9'].map(x => 'MC-ST-0000' + x);
    connus.forEach(id => d.apprend(id, CODE, '127.0.0.1'));
    await lance({});
    const [id, demenage, voisin] = connus, vrai = await module_(id);
    const dix = async (qui, reseau) => { const r = []; for (let i = 0; i < 10; i++) r.push(await frappe(qui, '9000000' + i, `127.0.${reseau}.${i + 1}`)); return r; };
    const faux = await dix(id, 1);
    verifie('dix codes faux depuis dix adresses : refuses', faux.every(x => x === 5), faux);
    verifie('... ensuite meme le bon code est refuse depuis une nouvelle adresse', await frappe(id, CODE, '127.0.2.1') === 5);
    verifie('... le vrai module est toujours relie et recoit l\'arret', !vrai.coupe && (await ordre(id, { cmd: 'stop' })).statut === 200 && await jusqua(() => vrai.recus.length === 1));
    vrai.end(true); await attend(200);
    const revient = await relie({ id });
    verifie('... et s\'il se coupe, il revient a son adresse habituelle', !!revient.relie, revient.refus);
    revient.end(true);
    verifie('les autres modules ne sont pas touches', await frappe(voisin, CODE, '127.0.2.1') === 0);
    // Un module qui a changé d'adresse : c'est la nouvelle qui compte.
    verifie('bon code depuis une nouvelle adresse : accepte', await frappe(demenage, CODE, '127.0.3.1') === 0);
    await dix(demenage, 4);
    verifie('apres dix codes faux : accepte a sa nouvelle adresse seulement', await frappe(demenage, CODE, '127.0.3.1') === 0 && await frappe(demenage, CODE, '127.0.0.1') === 5);
    // Le banc relancé : l'adresse habituelle a été gardée, le vrai module n'est pas enfermé dehors.
    await arrete(); await lance({});
    await dix(demenage, 5);
    verifie('banc relance, dix codes faux avant le retour du module : il passe quand meme', await frappe(demenage, CODE, '127.0.2.1') === 5 && await frappe(demenage, CODE, '127.0.3.1') === 0);
    // Retiré puis revenu avec un autre code (mémoire effacée) : le compte repart de zéro.
    await attend(200);
    verifie('module retire : son nouveau code est accepte tout de suite, l\'ancien non', (await poste('/module/retirer', { id: demenage })).statut === 200 && await frappe(demenage, '55555555', '127.0.6.1') === 0 && await frappe(demenage, CODE, '127.0.6.2') === 5);
  });

  await essai(28, 'Rafale de modules inventes', async () => {
    await arrete(); await lance({});   // la réserve des premières visites est pleine
    const connu = await module_('MC-ST-0000A7'), f = await flux();
    const inventes = Array.from({ length: 40 }, (_, i) => 'MC-ST-F' + String(i).padStart(5, '0')), r = [];
    for (const [i, id] of inventes.entries()) r.push(await frappe(id, '11111111', `127.0.7.${i + 1}`));
    const debut = Date.now(), pris = inventes.filter((_, i) => r[i] === 0);
    verifie('quarante identifiants inventes, depuis quarante adresses : trois acceptes', pris.length === 3 && r.every(x => x === 0 || x === 5), r);
    verifie('un module deja connu n\'est jamais freine', (await Promise.all(Array.from({ length: 12 }, () => frappe('MC-ST-0000A9', CODE, '127.0.0.1')))).every(x => x === 0 || x === 'coupe') && await frappe('MC-ST-0000A9', CODE, '127.0.0.1') === 0);
    const liste = await requete({ chemin: '/module/connus' });
    verifie('la liste montre les inventes, qu\'aucune page ne connait', liste.statut === 200 && liste.json.max === MODULES_MAX && pris.every(id => liste.json.modules.some(m => m.id === id && m.enLigne === false)) && pris.every(id => !(id in f.depart)), liste.texte);
    const g = await flux(), dits = g.messages[0].connus;
    verifie('le premier message de la page les nomme aussi, sans empreinte ni adresse', Array.isArray(dits) && dits.length === liste.json.modules.length && pris.every(id => dits.some(m => m.id === id)) && dits.every(m => cles(m) === 'id,nom'), dits); g.ferme();
    verifie('... qui est en ligne, et aucune empreinte', liste.json.modules.find(m => m.id === 'MC-ST-0000A7')?.enLigne === true && liste.json.modules.every(m => cles(m) === 'enLigne,id,nom'), liste.texte);
    const avant = connu.recus.length, x = await poste('/module/retirer', { id: 'MC-ST-0000A7' });
    verifie('retirer un module en ligne : 409, il garde son code', x.statut === 409 && x.json.erreur === 'en_ligne' && fs.readFileSync(DONNEES, 'utf8').includes('MC-ST-0000A7'), x);
    verifie('identifiant tordu : 400, inconnu : 404', (await poste('/module/retirer', { id: '__proto__' })).statut === 400 && (await poste('/module/retirer', { id: 'MC-ST-0000EE' })).statut === 404);
    const retires = [];
    for (const id of pris) retires.push(await poste('/module/retirer', { id }));
    verifie('retirer un module eteint, sans son code : 200', retires.every((q, i) => q.statut === 200 && q.json.retire === pris[i]), retires);
    verifie('... efface du fichier et annonce aux pages', !/MC-ST-F0/.test(fs.readFileSync(DONNEES, 'utf8')) && await jusqua(() => pris.every(id => f.messages.some(m => m.oublie === id))));
    connu.end(true); await attend(200);
    verifie('un module connu, une fois eteint, se retire aussi, sans rien recevoir', (await poste('/module/retirer', { id: 'MC-ST-0000A7' })).statut === 200 && connu.recus.length === avant && !(await flux()).depart['MC-ST-0000A7']);
    verifie('un vrai module neuf est refuse pendant la rafale', await frappe('MC-ST-ABCDEF', CODE, '127.0.0.1') === 5);
    await attend(Math.max(0, 21000 - (Date.now() - debut)));
    verifie('... et accepte dans les 20 secondes qui suivent', await frappe('MC-ST-ABCDEF', CODE, '127.0.0.1') === 0);
    f.ferme();
  });

  await essai(29, 'Liste des modules pleine', async () => {
    await arrete();
    const { modules } = JSON.parse(fs.readFileSync(DONNEES, 'utf8')), modele = modules['MC-ST-ABCDEF'];
    for (let i = 0; Object.keys(modules).length < MODULES_MAX; i++) modules['MC-ST-F' + String(i).padStart(5, '0')] = modele;
    fs.writeFileSync(DONNEES, JSON.stringify({ modules }));
    await lance({});
    verifie('deux cents retenus : un nouveau est refuse, un ancien passe', await frappe('MC-ST-0000B9', CODE, '127.0.0.1') === 5 && await frappe('MC-ST-ABCDEF', CODE, '127.0.0.1') === 0);
    verifie('un invente retire sans son code : le nouveau est accepte', (await poste('/module/retirer', { id: 'MC-ST-F00000' })).statut === 200 && await frappe('MC-ST-0000B9', CODE, '127.0.0.1') === 0);
  });

  await essai(30, 'Depuis quand : ce que le serveur retient pour le poste', async () => {
    const id = 'MC-ST-ABCDEF', c = await module_(id), f = await flux(), t0 = f.messages[0];
    verifie('heure du serveur et heure du lancement donnees a la page', Number.isFinite(t0.maintenant) && Number.isFinite(t0.lance) && t0.lance <= t0.maintenant, Object.keys(t0));
    const avant = f.depart[id]?.suivi?.liaison;
    verifie('chaque module dit depuis quand il est la', Number.isFinite(avant), f.depart[id]);
    c.publish(`mc/v1/${id}/state`, JSON.stringify({ position: 'left', moving: false, stopped: true, trainCount: 3 }), { retain: true, qos: 1 });
    const dit = await jusqua(() => f.messages.some(x => x.id === id && x.sujet === 'state' && Number.isFinite(x.suivi?.arret)));
    verifie('un arret porte son heure', dit, f.messages.at(-1));
    c.publish(`mc/v1/${id}/state`, JSON.stringify({ position: 'left', moving: false, stopped: false, trainCount: 4 }), { retain: true, qos: 1 });
    const fini = await jusqua(() => f.messages.some(x => x.id === id && x.contenu.trainCount === 4 && !('arret' in x.suivi) && Number.isFinite(x.suivi.passage)));
    verifie('rearme : l\'heure s\'efface, le passage est note', fini, f.messages.at(-1));
    c.end(true);
    const parti = await jusqua(() => f.messages.some(x => x.id === id && x.sujet === 'status' && x.contenu.online === false && x.suivi.liaison > avant));
    verifie('coupe : l\'heure de la liaison change', parti, f.messages.at(-1));
    const g = await flux();
    verifie('une nouvelle page retrouve cette heure', g.depart[id]?.suivi?.liaison > avant, g.depart[id]);
    verifie('le suivi ne contient que des heures', Object.values(g.depart).every(x => Object.values(x.suivi || {}).every(Number.isFinite)), g.depart);
    f.ferme(); g.ferme();
  });
}

(async () => {
  try {
    await lance({ MC_BANC: '1' });
    await principaux();
    await relance();
  } catch (e) { numero = '!'; verifie('essais interrompus', false, e.stack); }
  const texte = banc?.texte || '';
  await arrete();
  if (/Erreur sur/.test(texte)) console.log('\nErreurs notees par le banc :\n' + texte);
  console.log(`\n${total} verifications, ${ko} echec(s)`);
  process.exit(ko ? 1 : 0);
})();
