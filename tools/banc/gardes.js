// Ce que le banc accepte d'une page web, et ce qu'il refuse.
// Rien ici ne parle au réseau ni aux modules : que des contrôles.
const crypto = require('crypto');

// Un identifiant de module : MC, deux lettres de type, six chiffres hexadécimaux.
const ID = /^MC-[A-Z]{2}-[0-9A-F]{6}$/;
const idValide = id => typeof id === 'string' && ID.test(id);
const CODE = /^\d{8}$/;
const estObjet = v => v !== null && typeof v === 'object' && !Array.isArray(v);

const CORPS_MAX = 2048;   // octets, corps d'une requête
const ORDRE_MAX = 900;    // octets, message envoyé au module (sa mémoire tampon en fait 1024, sujet compris)

// ---------- En-têtes ----------
// `empreintes` : celles des scripts écrits dans la page (la carte des modules
// du pupitre). Tout autre script vient d'un fichier du serveur.
function csp(empreintes = []) {
  return [
    "default-src 'none'",
    ["script-src 'self'", ...empreintes.map(e => `'sha256-${e}'`)].join(' '),
    "style-src 'self' 'unsafe-inline'",
    "font-src 'self'",
    "img-src 'self' data: blob:",       // blob: les images rangées dans un modèle 3D
    "connect-src 'self' blob:",
    "manifest-src 'self'",
    "base-uri 'none'",
    "form-action 'none'",
    "frame-ancestors 'none'",
  ].join('; ');
}
const ENTETES = {
  'Content-Security-Policy': csp(),
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};

// L'empreinte des cartes de modules écrites dans une page, recalculée à chaque
// lecture. Le navigateur la calcule sur des fins de ligne « \n », même si le
// fichier a été enregistré sous Windows.
function empreintesImportmap(html) {
  const cartes = html.replace(/\r\n?/g, '\n').matchAll(/<script\b[^>]*\btype\s*=\s*["']?importmap["']?[^>]*>([\s\S]*?)<\/script>/gi);
  return [...cartes].map(m => crypto.createHash('sha256').update(m[1]).digest('base64'));
}

// ---------- Réponses ----------
function repond(res, statut, contenu) {
  if (res.headersSent || res.destroyed) return;
  const texte = JSON.stringify(contenu);
  res.writeHead(statut, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'Content-Length': Buffer.byteLength(texte) });
  res.end(texte);
}

// ---------- Qui parle ----------
// `hotes` : fonction qui rend l'ensemble des adresses acceptées, avec leur port.
function creeGarde(hotes) {
  return function garde(req, res) {
    for (const [nom, valeur] of Object.entries(ENTETES)) res.setHeader(nom, valeur);
    const non = (statut, erreur) => { repond(res, statut, { erreur }); return false; };
    const hote = (req.headers.host || '').toLowerCase();
    // Un nom inconnu qui mène ici : quelqu'un d'autre a fait pointer son site sur ce PC.
    if (!hotes().has(hote)) return non(421, 'hote');
    const origine = req.headers.origin, site = req.headers['sec-fetch-site'];
    if (origine !== undefined && origine !== `http://${hote}`) return non(403, 'origine');
    if (req.method === 'POST') {
      if (site !== undefined && site !== 'same-origin') return non(403, 'origine');
      if (!/^application\/json\s*(;|$)/i.test(req.headers['content-type'] || '')) return non(415, 'type');
    } else if (site !== undefined && site !== 'same-origin' && site !== 'none' && req.headers['sec-fetch-mode'] !== 'navigate') {
      return non(403, 'origine');
    }
    return true;
  };
}

// Lit le corps JSON d'une requête. Rend un objet, ou undefined si la réponse
// d'erreur est déjà partie.
function litJson(req, res) {
  return new Promise(fini => {
    const morceaux = [];
    let taille = 0, trop = false;
    const refuse = () => {
      trop = true;
      morceaux.length = 0;
      res.setHeader('Connection', 'close');
      repond(res, 413, { erreur: 'taille' });
      fini(undefined);
    };
    if (Number(req.headers['content-length']) > CORPS_MAX) refuse();
    req.on('data', m => {
      taille += m.length;
      if (trop) { if (taille > 1048576) req.destroy(); return; }
      if (taille > CORPS_MAX) return refuse();
      morceaux.push(m);
    });
    req.on('error', () => fini(undefined));
    req.on('close', () => fini(undefined));
    req.on('end', () => {
      if (trop) return;
      let corps;
      try { corps = JSON.parse(Buffer.concat(morceaux).toString('utf8')); } catch { /* traité juste après */ }
      if (estObjet(corps)) return fini(corps);
      repond(res, 400, { erreur: 'json' });
      fini(undefined);
    });
  });
}

// ---------- Ce qu'une page peut demander à un module ----------
const parmi = (...valeurs) => v => valeurs.includes(v);
const entier = (min, max) => v => Number.isInteger(v) && v >= min && v <= max;
const REGLAGES = {
  mode: parmi('manual', 'auto'), entry: parmi('left', 'right', 'any'), before: entier(1, 9), after: entier(0, 9),
  returnHome: v => typeof v === 'boolean', clearMs: entier(300, 15000), minGapMs: entier(50, 5000), timeoutS: entier(5, 600),
  sensor2: parmi('off', 'zone', 'direction', 'release'), pairMs: entier(100, 5000), sensor2Branch: parmi('any', 'left', 'right'),
};
const SANS_CHAMP = ['stop', 'release_stop', 'reset_sequence', 'get_state'];

// Reconstruit l'ordre avec les seuls champs connus. Rend { ordre } ou { erreur }.
function valideOrdre(recu) {
  if (!estObjet(recu) || typeof recu.cmd !== 'string') return { erreur: 'ordre' };
  const { cmd } = recu;
  if (SANS_CHAMP.includes(cmd)) return { ordre: { cmd } };
  if (cmd === 'set_position') {
    return ['left', 'right', 'toggle'].includes(recu.position) ? { ordre: { cmd, position: recu.position } } : { erreur: 'valeur' };
  }
  if (cmd === 'sim_pass') {
    const sensor = recu.sensor === undefined ? 1 : recu.sensor;
    return sensor === 1 || sensor === 2 ? { ordre: { cmd, sensor } } : { erreur: 'valeur' };
  }
  if (cmd === 'set_config') {
    const ordre = { cmd };
    for (const [champ, bon] of Object.entries(REGLAGES)) {
      if (!Object.hasOwn(recu, champ)) continue;
      if (!bon(recu[champ])) return { erreur: 'valeur' };
      ordre[champ] = recu[champ];
    }
    return Object.keys(ordre).length > 1 ? { ordre } : { erreur: 'valeur' };
  }
  return { erreur: 'ordre' };
}

// Le nom donné à un module : une ligne de 32 caractères au plus. Rend undefined s'il est refusé.
function nomPropre(nom) {
  if (typeof nom !== 'string' || nom.length > 200) return undefined;
  const propre = nom.replace(/[\p{Cc}\u2028\u2029\u202a-\u202e\u2066-\u2069]/gu, ' ').trim();
  return propre.length <= 32 ? propre : undefined;
}

// ---------- Limites de cadence ----------
// Une réserve de jetons par clé : `reserve` d'un coup, puis `parSeconde`.
class Debit {
  constructor(reserve, parSeconde) { this.reserve = reserve; this.parSeconde = parSeconde; this.cles = new Map(); }
  prend(cle) {
    const t = Date.now(), c = this.cles.get(cle) || { jetons: this.reserve, t };
    c.jetons = Math.min(this.reserve, c.jetons + (t - c.t) / 1000 * this.parSeconde);
    c.t = t;
    this.cles.set(cle, c);
    if (c.jetons < 1) return false;
    c.jetons--;
    return true;
  }
  oublie(cle) { this.cles.delete(cle); }
}

// Dix codes faux de suite : plus aucun essai pendant 5 minutes.
class Essais {
  constructor(max = 10, blocageMs = 300000) { this.max = max; this.blocageMs = blocageMs; this.cles = new Map(); }
  bloque(cle) {
    const c = this.cles.get(cle);
    if (!c || Date.now() - c.t < this.blocageMs) return !!c && c.n >= this.max;
    this.cles.delete(cle);
    return false;
  }
  rate(cle) {
    if (this.cles.size > 5000) for (const [k, c] of this.cles) if (Date.now() - c.t >= this.blocageMs) this.cles.delete(k);
    const c = this.cles.get(cle) || { n: 0 };
    c.n++;
    c.t = Date.now();
    this.cles.set(cle, c);
  }
  reussi(cle) { this.cles.delete(cle); }
  // Efface les comptes d'un module, sous toutes les adresses (« adresse|identifiant »).
  oublie(id) { for (const cle of this.cles.keys()) if (cle === id || cle.endsWith(`|${id}`)) this.cles.delete(cle); }
}

module.exports = { ID, CODE, idValide, estObjet, CORPS_MAX, ORDRE_MAX, ENTETES, csp, empreintesImportmap, repond, creeGarde, litJson, valideOrdre, nomPropre, Debit, Essais };
