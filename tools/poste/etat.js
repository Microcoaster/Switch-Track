// Les modules tels que le serveur les décrit. Ce fichier reçoit et range ; il ne dessine
// rien et n'envoie rien. Ce qu'on en conclut est dans regles.js.
import { Table } from '../pupitre/geometrie.js';
import { sorte } from './regles.js';
import { calme, range } from './outils.js';

const ID = /^MC-[A-Z]{2}-[0-9A-F]{6}$/;
export const modules = new Map();   // identifiant → module
export const etat = { recus: false, perdu: false, lance: 0, ecart: 0, vu: 0, programme: null };

let session = range(() => sessionStorage), memoire = range(() => localStorage), cote = {}, vus = {};
// En démonstration, rien de ce qui est retenu ne se mêle aux vrais modules.
export function ouvreMemoire(demo) {
  if (demo) { session = range(() => sessionStorage, '-demo'); memoire = range(() => localStorage, '-demo'); }
  cote = memoire.lit('mc-poste-cote', {}); vus = memoire.lit('mc-poste-vus', {});
}

let peintre = () => {};
export const surChangement = f => { peintre = f; };
export const change = () => peintre();
const oreilles = [];
export const ecoute = f => { oreilles.push(f); };   // f(message, module) après chaque message d'un module

export const maintenant = () => (etat.perdu ? etat.vu : Date.now()) + etat.ecart;
export const contexte = () => ({ t: maintenant(), perdu: etat.perdu, recus: etat.recus, lance: etat.lance, depuis: Date.now() - etat.vu, cote, vus });

function module(id) {
  let m = modules.get(id);
  if (!m) modules.set(id, m = { id, titre: '', nom: '', status: null, state: null, config: null, suivi: {}, table: new Table(), brouillon: session.lit('mc-brouillon-' + id, {}), hw: '', connu: false,
    envoi: null, muet: null, dit: null, arret: null, maj: null, majT: 0, wifi: 0, vuEtat: 0 });
  return m;
}

// Un module sans nom s'appelle « Switch Track », le suivant « Switch Track 2 ». L'ordre d'arrivée
// est retenu, au même endroit que le pupitre : les deux pages donnent le même numéro.
function nomme() {
  const lu = memoire.lit('mc-ordre', []), ordre = [...new Set([...(Array.isArray(lu) ? lu : []).filter(i => typeof i === 'string' && ID.test(i)), ...modules.keys()])].slice(-200);
  if (ordre.length !== lu.length) memoire.ecrit('mc-ordre', ordre);
  const pris = {};
  for (const id of ordre) { const m = modules.get(id); if (!m) continue; if (m.nom) { m.titre = m.nom; continue; } const base = sorte(m).nom, n = pris[base] = (pris[base] || 0) + 1; m.titre = n > 1 ? `${base} ${n}` : base; }
}

// D'un message, on ne garde que des valeurs simples (texte, nombre, oui ou non). Seule la séquence est un objet, de valeurs simples elle aussi.
const objet = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const plat = o => Object.fromEntries(Object.entries(objet(o) ? o : {}).filter(([, v]) => ['string', 'number', 'boolean'].includes(typeof v)));
const net = (sujet, o) => (sujet === 'state' && objet(o.sequence) ? { ...plat(o), sequence: plat(o.sequence) } : plat(o));

export function retientBrouillon(m) { session.ecrit('mc-brouillon-' + m.id, Object.keys(m.brouillon).length ? m.brouillon : null); }

function apprend(m, sujet, contenu) {
  if (sujet === 'status') {
    if (contenu.online && !m.status?.online) { m.maj = null; m.wifi = 0; if (Object.hasOwn(cote, m.id)) { delete cote[m.id]; memoire.ecrit('mc-poste-cote', cote); } }
    if (!contenu.online) m.muet = null;
    if (contenu.hw) m.hw = contenu.hw;
    m.status = contenu; m.connu = false;
  }
  if (sujet === 'state') {
    m.state = contenu; m.vuEtat = Date.now();
    if (contenu.stopped && m.arret) { clearTimeout(m.arret.minuteur); m.arret = null; }
    m.table.suit({ position: contenu.position, moving: !!contenu.moving && !contenu.stopped, target: contenu.target }, calme.matches);
  }
  if (sujet === 'config') { m.config = contenu; let fait = false; for (const k in m.brouillon) if (contenu[k] === m.brouillon[k]) { delete m.brouillon[k]; fait = true; } if (fait) retientBrouillon(m); }
  if (sujet === 'nom') m.nom = typeof contenu.nom === 'string' ? contenu.nom : '';
}

function supprime(id) { const m = modules.get(id); if (!m) return; clearTimeout(m.arret?.minuteur); modules.delete(id); session.ecrit('mc-brouillon-' + id, null); }

// Le premier message d'un flux : l'état complet du moment.
export function depart(msg) {
  const relance = !!etat.lance && msg.lance !== etat.lance;
  etat.lance = msg.lance || 0; etat.ecart = (msg.maintenant || Date.now()) - Date.now(); etat.vu = Date.now(); etat.perdu = false;
  for (const m of [...modules.values()]) if (!Object.hasOwn(msg.depart, m.id)) {
    // Le serveur a redémarré : il ne connaît plus ce module tant qu'il n'est pas revenu. Sinon, il a été retiré.
    if (relance || m.connu) { m.status = null; m.suivi = {}; m.connu = true; } else supprime(m.id);
  }
  for (const [id, v] of Object.entries(msg.depart)) if (ID.test(id) && objet(v)) {
    const m = module(id);
    m.maj = null; m.suivi = plat(v.suivi); m.nom = typeof v.nom === 'string' ? v.nom : '';
    for (const s of ['status', 'state', 'config']) if (objet(v[s])) apprend(m, s, net(s, v[s]));
  }
  nomme();
}
// Les modules que le serveur retient mais n'a pas revus depuis son lancement : sans eux, « Tout est prêt » serait faux.
export function connus(liste) {
  const la = new Set();
  for (const k of Array.isArray(liste) ? liste : []) if (ID.test(k?.id)) { la.add(k.id); if (!modules.has(k.id)) { const m = module(k.id); m.connu = true; m.nom = typeof k.nom === 'string' ? k.nom : ''; } }
  for (const m of [...modules.values()]) if (m.connu && !la.has(m.id)) supprime(m.id);
  nomme(); change();
}

export function recoit(msg) {
  etat.vu = Date.now();
  if (msg.oublie) { supprime(msg.oublie); nomme(); oreilles.forEach(f => f(msg, null)); return change(); }
  const { id, sujet } = msg;
  if (!ID.test(id) || !objet(msg.contenu)) return;
  if (Number.isFinite(msg.heure)) etat.ecart = msg.heure - Date.now();
  if (!modules.has(id) && !['status', 'state', 'config', 'nom'].includes(sujet)) return;
  const neuf = !modules.has(id), m = module(id), contenu = net(sujet, msg.contenu);
  if (msg.suivi) m.suivi = plat(msg.suivi);
  apprend(m, sujet, contenu);
  if (neuf || sujet === 'nom' || (sujet === 'status' && !m.titre)) nomme();
  oreilles.forEach(f => f({ id, sujet, contenu }, m));
  change();
}

export function perd() { if (!etat.perdu) { etat.perdu = true; etat.vu ||= Date.now(); } change(); }

// ───────────── ce que cette page retient ─────────────
export function metDeCote(ids) { for (const id of ids) cote[id] = modules.get(id)?.suivi?.liaison ?? 'jamais'; memoire.ecrit('mc-poste-cote', cote); change(); }
export function remetATraiter(id) { delete cote[id]; memoire.ecrit('mc-poste-cote', cote); change(); }
export function compris(m, quoi) {
  vus[`${m.id}:${quoi}`] = m.suivi[quoi];
  for (const k of Object.keys(vus)) if (!modules.has(k.split(':')[0])) delete vus[k];
  memoire.ecrit('mc-poste-vus', vus); change();
}

// Une mise à jour dont on n'a plus de nouvelles ne doit pas cacher un module éteint.
export function entretien() { for (const m of modules.values()) { if (m.maj !== null && Date.now() - m.majT > 120000) m.maj = null; if (m.muet && maintenant() - m.muet.t > 60000) m.muet = null; } }
