// Tout ce que la page demande aux modules. Elle ne décide rien : un voyant change quand
// le module confirme, jamais au clic.
import { modules, etat, change, ecoute, maintenant } from './etat.js';
import { lis, motDuRefus, dans, COTE } from './regles.js';
import { attend, secoue } from './outils.js';
import { annonce } from './vues/annonce.js';

let liaison = null;
export const branche = l => { liaison = l; };
export const poste = (chemin, corps) => liaison.poste(chemin, corps);

// ───────────── les réponses des modules ─────────────
// Une réponse peut arriver par le flux avant la réponse du serveur qui donne son numéro : on garde les vingt dernières.
const acks = [], guets = new Set(), oublis = new Map(), commandes = new Map();
export function attendAck(numero, ms, bon = () => true) {
  const deja = acks.find(a => a.id === numero && bon(a));
  if (deja) return Promise.resolve(deja);
  return new Promise(fin => {
    const guet = a => { if (a.id === numero && bon(a)) clos(a); }, clos = a => { clearTimeout(minuteur); guets.delete(guet); fin(a); }, minuteur = setTimeout(clos, ms, null);
    guets.add(guet);
  });
}
const final = a => a.status !== 'accepted';
ecoute((msg, m) => {
  if (msg.oublie) { oublis.get(msg.oublie)?.(); return; }
  const { sujet, contenu: c } = msg;
  if (sujet === 'cmd') { commandes.set(c.id, c.cmd); if (commandes.size > 40) commandes.delete(commandes.keys().next().value); if (c.cmd === 'update') { m.maj ??= 0; m.majT = Date.now(); } }
  if (sujet === 'ack') {
    acks.push(c); if (acks.length > 20) acks.shift();
    m.muet = null; for (const g of [...guets]) g(c);
    if (final(c) && c.status !== 'done' && commandes.get(c.id) === 'update') { m.maj = null; annonce(c.status === 'failed' ? 'La mise à jour n’a pas abouti. L’ancien programme est toujours là.' : motDuRefus(c.reason)); }
  }
  if (sujet === 'event') {
    if (c.event === 'update_progress') { m.maj = Math.max(0, Math.min(100, +c.percent || 0)); m.majT = Date.now(); }
    if (c.event === 'update_done') { m.maj = null; annonce(`${m.titre} est à jour.`); }
    if (c.event === 'update_rolled_back') { m.maj = null; annonce('La mise à jour n’a pas abouti. L’ancien programme est toujours là.'); }
  }
  if (sujet === 'state' && c.stopped || sujet === 'status' && !c.online) finEssai(m);
});

// Demande quelque chose au serveur. Rend { ok, corps } ou { raison }.
export async function demande(chemin, corps) {
  try { const r = await poste(chemin, corps); return r.ok ? { ok: true, corps: r.corps || {} } : { raison: r.corps?.erreur || 'autre' }; } catch { return { raison: 'reseau' }; }
}
// Envoie un ordre et attend la réponse du module, reconnue à son numéro.
export async function envoie(m, ordre) {
  const debut = Date.now(), r = await Promise.race([demande('/ordre', { id: m.id, ordre }), attend(2000).then(() => ({ raison: 'muet' }))]);
  if (!r.ok) return r;
  const a = await attendAck(r.corps.id, Math.max(50, 2000 - (Date.now() - debut)));
  if (!a) return { raison: 'muet' };
  return a.status === 'rejected' || a.status === 'failed' ? { raison: a.reason || 'busy' } : { ok: true, status: a.status, numero: a.id };
}

// Quelques mots, à l'endroit de l'appui : 'rang', 'file' ou 'panneau'.
export function dire(m, texte, ou, ms = 6000) { m.dit = { texte, ou, fin: Date.now() + ms }; change(); setTimeout(change, ms + 30); }
export const ditIci = (m, ou) => (m.dit && m.dit.ou === ou && Date.now() < m.dit.fin ? m.dit.texte : '');

// Un ordre à la fois par module, sauf l'arrêt, qui passe toujours.
export async function commande(m, ordre, { ou = 'panneau', cle = '', bouton = null, propre = {} } = {}) {
  // Sans nouvelles du serveur, l'état affiché est périmé : rien ne part à l'aveugle, sauf l'arrêt (plus bas).
  if (etat.perdu) { dire(m, motDuRefus('reseau'), ou, 3000); return { raison: 'reseau' }; }
  if (m.envoi) return { raison: 'attente' };
  m.dit = null; m.muet = null;
  const envoi = m.envoi = { cle, t: Date.now() };
  change(); setTimeout(change, 170);
  const r = await envoie(m, ordre);
  if (m.envoi === envoi) m.envoi = null;
  if (r.ok) {
    // accepté : la table doit bouger, puis le module dire « fait ». Sinon, il s'est tu.
    if (r.status === 'accepted') attendAck(r.numero, 10000, final).then(a => { if (!a && m.status?.online && !m.state?.moving && !m.envoi && !(ordre.position && m.state?.position === ordre.position)) { m.muet = { ordre, t: maintenant() }; change(); } });
  } else {
    if (r.raison === 'muet' && m.status?.online) m.muet = { ordre, t: maintenant() };
    dire(m, dans(propre, r.raison) || motDuRefus(r.raison), ou); secoue(bouton);
  }
  change();
  return r;
}

const DANS_LE_PANNEAU = { sequence: 'Séquence en cours. Maintiens VOIE LIBRE pour l’arrêter' };
export async function choisitVoie(m, position, { ou, bouton }) {
  const e = lis(m, { perdu: false }), deja = e.position === position && !e.bouge;
  const r = await commande(m, { cmd: 'set_position', position }, { ou, bouton, cle: ou + position, propre: ou === 'panneau' ? DANS_LE_PANNEAU : {} });
  if (r.ok && deja) dire(m, 'Déjà sur ' + COTE[position], ou, 3000);
}
export const libere = (m, o) => commande(m, { cmd: 'reset_sequence' }, { ...o, cle: o.ou + 'libre' });
export const rearme = (m, o) => commande(m, { cmd: 'release_stop' }, { ...o, cle: o.ou + 'rearme' });
export const choisitMode = (m, mode, o) => commande(m, { cmd: 'set_config', mode }, { ...o, cle: 'mode', propre: { busy: 'Le mode changera quand le train sera passé. Réessaie ensuite.' } });
export async function rearmeTous(ms) {
  if (etat.perdu) return annonce(motDuRefus('reseau'));
  const faits = await Promise.all(ms.filter(m => m.status?.online && m.state?.stopped).map(async m => [m, await rearme(m, { ou: 'file' })]));
  const bons = faits.filter(([, r]) => r.ok).length, muets = faits.filter(([, r]) => !r.ok).map(([m]) => m.titre);
  if (faits.length) annonce(`${bons} ${bons > 1 ? 'réarmés' : 'réarmé'}.` + (muets.length ? ` ${muets.join(', ')} ${muets.length > 1 ? 'n’ont' : 'n’a'} pas répondu.` : ''));
}

// ───────────── l'arrêt d'urgence ─────────────
// Il part à l'appui et repart tant que le module n'a pas dit « arrêté » : quatre envois, puis on le dit.
// Il ne dépend ni du dessin ni du flux : il part même si le serveur semble perdu, car l'ordre peut encore passer.
const ordreStop = m => { poste('/ordre', { id: m.id, ordre: { cmd: 'stop' } }).catch(() => {}); };
function lanceArret(m) {
  const enLigne = !!m.status?.online;
  if (!etat.perdu && !enLigne) return m.status ? ordreStop(m) : undefined;   // peut-être en train de revenir : un seul essai
  if (!etat.perdu && (m.state?.stopped || (m.arret && !m.arret.echec))) return;
  clearTimeout(m.arret?.minuteur);
  const a = m.arret = { envois: 0, echec: false, minuteur: 0 };
  const tir = () => {
    if (m.arret !== a) return;
    if (a.envois === 4) { a.echec = true; return change(); }
    a.envois++; a.minuteur = setTimeout(tir, 500);
    ordreStop(m);
  };
  tir();
}
export function arrete(m, ou = 'panneau') {
  lanceArret(m);
  finEssai(m);
  if (etat.perdu) annonce('Arrêt tenté. Coupe aussi l’alimentation.'); else if (!m.status?.online) dire(m, 'Coupe l’alimentation du module', ou);
  change();
}
// Tous les ordres partent d'abord, on dessine après : un module illisible ne doit priver aucun autre de son arrêt.
export function toutArreter() {
  for (const m of modules.values()) try { lanceArret(m); } catch (e) { console.error(m.id, e); }
  finEssai();
  if (etat.perdu) annonce('Arrêt tenté. Coupe aussi l’alimentation.');
  change();
}

// ───────────── le module lui-même ─────────────
export async function renomme(m, nom) { const r = await demande('/module/nom', { id: m.id, nom }); return r.ok ? '' : motDuRefus(r.raison); }
// Éteint : le serveur l'oublie, sans code. En ligne : le module efface ses réglages, il faut le code de l'étiquette.
export async function retire(m, code) {
  if (!m.status?.online) { const r = await demande('/module/retirer', { id: m.id }); return r.ok ? '' : r.raison === 'inconnu' ? '' : motDuRefus(r.raison); }
  const parti = new Promise(f => oublis.set(m.id, () => f('')));
  const r = await demande('/oublier', { id: m.id, code });
  if (!r.ok) { oublis.delete(m.id); return motDuRefus(r.raison); }
  if (!r.corps.enLigne) return '';
  const fin = await Promise.race([parti, attendAck(r.corps.id, 8000, a => a.status === 'rejected').then(a => (a ? motDuRefus(a.reason) : modules.has(m.id) ? 'Il n’a pas répondu. Réessaie.' : ''))]);
  oublis.delete(m.id);
  return fin;
}
export async function changeWifi(m, { ssid, pass, code }) {
  const r = await demande('/module/wifi', { id: m.id, ssid, pass, code });
  if (!r.ok) return r.raison === 'valeur' ? 'Ce nom ou ce mot de passe est trop long.' : motDuRefus(r.raison);
  const a = await attendAck(r.corps.id, 3000);
  if (!a) return motDuRefus('muet');
  if (a.status === 'rejected' || a.status === 'failed') return motDuRefus(a.reason);
  if (a.status === 'done') { annonce(`${m.titre} : Wi-Fi changé.`); return ''; }
  m.wifi = maintenant() + 45000; annonce('Le module change de Wi-Fi…'); change();
  attendAck(r.corps.id, 45000, final).then(b => { m.wifi = 0; annonce(b?.status === 'done' ? `${m.titre} : Wi-Fi changé.` : b ? motDuRefus(b.reason) : `${m.titre} n’a pas donné de nouvelles. Vérifie son Wi-Fi.`); change(); });
  return '';
}
export async function installe(m) { const r = await demande('/maj', { id: m.id }); if (!r.ok) return motDuRefus(r.raison); m.maj ??= 0; m.majT = Date.now(); change(); return ''; }

// ───────────── le test : le module reçoit les passages comme si un train était là ─────────────
let essai = null;
export const essaiDe = m => essai?.m === m;
export const simule = (m, sensor, o) => commande(m, { cmd: 'sim_pass', sensor }, { ...o, cle: 'sim' + sensor });
export function lanceEssai(m) { finEssai(); essai = { m, dernier: 0, commence: false, libere: false, enCours: false, horloge: setInterval(avanceEssai, 150) }; avanceEssai(); change(); }
export function finEssai(m) { if (!essai || (m && essai.m !== m)) return; clearInterval(essai.horloge); essai = null; change(); }
// Le test suit le module : il n'envoie le passage suivant que si le module l'attend.
async function avanceEssai() {
  const x = essai; if (!x || x.enCours) return;
  const { m } = x, e = lis(m, { perdu: etat.perdu }), { c, seq: q } = e, t = Date.now(), passe = n => envoie(m, { cmd: 'sim_pass', sensor: n });
  if (!e.actif || !e.auto) return finEssai();
  if (q?.stage) x.commence = true;
  if (!q && x.commence) return finEssai();                                             // la séquence est allée au bout, ou a été abandonnée
  if (x.dernier && !x.commence) {                                                      // un seul passage tant que rien n'a démarré
    if (t - x.dernier > 4000) { finEssai(); dire(m, 'La séquence n’a pas démarré', 'panneau'); }
    return;
  }
  if (x.dernier && (t - x.dernier < (c.minGapMs || 400) + 300 || m.vuEtat < x.dernier)) return;   // trop tôt, ou l'effet du passage n'est pas encore connu
  if (x.commence && !['counting', 'leaving'].includes(q.stage)) return;
  x.enCours = true;
  if (q?.stage === 'leaving' && c.sensor2 === 'release') { if (!x.libere) { x.libere = true; await passe(2); } }
  else {
    await passe(1);
    const surVoie = c.sensor2Branch === 'any' || c.sensor2Branch === e.position;
    if (c.sensor2 === 'direction') { await attend(Math.min(300, (c.pairMs || 1000) / 2)); if (essai === x) await passe(2); }
    if (c.sensor2 === 'zone' && surVoie) { await attend(800); if (essai === x) await passe(2); }
  }
  x.dernier = Date.now() - 60; x.enCours = false;
}
