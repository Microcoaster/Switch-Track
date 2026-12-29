// Le pupitre ne décide rien : il montre l'état que chaque module publie et lui envoie des ordres.
// Un voyant change quand le module confirme, jamais au clic.
// Rien de ce qui vient d'un module ou du serveur ne passe par innerHTML : toujours textContent.
import { Table, cadrage, ROUTES, PLAQUES, DET1, PLACES2 } from './geometrie.js';

const $ = id => document.getElementById(id);
const el = (nom, attributs = {}, ...enfants) => { const e = document.createElement(nom); for (const [k, v] of Object.entries(attributs)) k === 'text' ? e.textContent = v : k === 'class' ? e.className = v : e.setAttribute(k, v); e.append(...enfants); return e; };
const icone = nom => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), u = document.createElementNS('http://www.w3.org/2000/svg', 'use'); u.setAttribute('href', '#i-' + nom); s.append(u); return s; };
// on n'écrit dans la page que ce qui change
const ecrit = (e, t) => { if (e.textContent !== t) e.textContent = t; };
const pose = (e, k, v) => { if (v === null || v === false) { if (e.hasAttribute(k)) e.removeAttribute(k); } else if (e.getAttribute(k) !== String(v)) e.setAttribute(k, v); };
const bloque = (e, oui) => pose(e, 'aria-disabled', oui ? 'true' : null);
const libre = e => e.getAttribute('aria-disabled') !== 'true';
const cache = (e, oui) => { if (e.hidden !== !!oui) e.hidden = !!oui; };
// une clé venue d'un module ne doit jamais tomber sur « constructor » ou « toString »
const dans = (table, cle) => (Object.hasOwn(table, cle) ? table[cle] : undefined);
const calme = matchMedia('(prefers-reduced-motion: reduce)');
const souvenir = { lit(k, sinon) { try { return JSON.parse(sessionStorage.getItem(k)) ?? sinon; } catch { return sinon; } }, ecrit(k, v) { try { v === null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, JSON.stringify(v)); } catch { /* pas de mémoire : tant pis */ } } };

// ───────────── les modules ─────────────
const ID = /^MC-[A-Z]{2}-[0-9A-Z]{6}$/;
const TYPES = { ST: { type: 'switch-track', nom: 'Switch Track', doc: 'https://github.com/Microcoaster/Switch-Track#readme' } };
const COTE = { left: 'LEFT', right: 'RIGHT' };
const modules = new Map();     // identifiant → module, dans un ordre qui ne dépend jamais de l'état
let courant = null;            // module ouvert dans le pupitre
let page = '';                 // 'modules', 'pupitre' ou 'ajouter'
let perdu = false, recus = false, frais = false, programme = null, nommable = false;

function module(id) {
  let m = modules.get(id);
  if (!m) modules.set(id, m = { id, status: null, state: null, config: null, nom: '', table: new Table(), brouillon: souvenir.lit('mc-brouillon-' + id, {}), mot: null, arret: null, maj: null, coince: false, verrou: 0, absent: 0, vuEtat: 0 });
  return m;
}
const sorte = m => TYPES[m.id.slice(3, 5)] || { type: m.status?.type || '', nom: String(m.status?.name || 'Module') };
const aiguillage = m => sorte(m).type === 'switch-track';
function nomDe(m) {
  if (m.nom) return m.nom;
  const base = sorte(m).nom, pareils = [...modules.values()].filter(x => !x.nom && sorte(x).nom === base), i = pareils.indexOf(m);
  return i > 0 ? `${base} ${i + 1}` : base;
}
// l'ordre d'arrivée des modules est retenu : un redémarrage du serveur ne mélange pas les tuiles
function range() {
  let ordre = []; try { ordre = JSON.parse(localStorage.getItem('mc-ordre')) || []; } catch { /* rien de retenu */ }
  const rang = id => { const i = ordre.indexOf(id); return i < 0 ? 1e6 : i; };
  const tries = [...modules.entries()].sort((a, b) => rang(a[0]) - rang(b[0]));
  modules.clear(); for (const [id, m] of tries) modules.set(id, m);
  try { localStorage.setItem('mc-ordre', JSON.stringify([...new Set([...ordre.filter(i => typeof i === 'string' && ID.test(i)), ...modules.keys()])].slice(-200))); } catch { /* rien */ }
}

// Ce qu'il y a à dire d'un module. Le premier cas vrai l'emporte.
function lis(m) {
  const s = m.state || {}, c = m.config || {}, enLigne = !perdu && !!m.status?.online, arret = !!s.stopped;
  const position = dans(COTE, s.position) ? s.position : 'unknown', bouge = enLigne && !arret && !!s.moving, cible = bouge && dans(COTE, s.target) ? s.target : null;
  const seq = enLigne && !arret && (s.sequence || (s.lock === 'sequence' ? {} : null)), train = enLigne && (!!s.train || !!s.inside || s.lock === 'train');
  const nonConfirme = enLigne && !arret && !!m.arret?.echec;
  const genre = perdu ? 'perdu' : !enLigne ? 'hors' : nonConfirme ? 'nonconfirme' : arret ? 'arret' : m.maj !== null ? 'maj' : bouge ? 'bouge' : position === 'unknown' ? 'inconnu' : seq ? 'sequence' : train ? 'train' : 'pret';
  const auto = c.mode === 'auto';
  const mauvaisCote = genre === 'pret' && auto && dans(COTE, c.entry) && c.entry !== position;
  // après un réarmement, en AUTO : le prochain passage ne lancera pas de séquence, sauf si VOIE LIBRE lève cette attente
  const ignorePassage = enLigne && !arret && auto && !!s.waitingFirstPass;
  return { m, s, c, genre, enLigne, arret, nonConfirme, position, bouge, cible, seq, train, auto, mauvaisCote, ignorePassage,
    mort: !enLigne, fige: !enLigne || arret || nonConfirme, occupe: bouge || !!seq || train };
}

// ───────────── les ordres ─────────────
const vers = e => (e.cible ? 'Vers ' + COTE[e.cible] : 'En mouvement');
const RAISONS = { train: 'Un train est sur l\'aiguillage', sequence: 'Une séquence est en cours. Maintiens VOIE LIBRE pour l\'arrêter', moving: 'La table bouge déjà', busy: 'Le module est occupé', updating: 'Une mise à jour est en cours', muet: 'Le module ne répond pas', debit: 'Trop vite. Recommence dans une seconde', stopped: 'La table est bloquée', bad_config: 'Le module n\'accepte pas ce réglage' };
const COURTES = { train: 'Train sur l\'aiguillage', sequence: 'Séquence en cours', moving: 'La table bouge déjà', busy: 'Module occupé', updating: 'Mise à jour en cours', muet: 'Pas de réponse', debit: 'Trop vite', stopped: 'Arrêt d\'urgence' };
const acks = [], attentes = new Map(), ordresVus = new Map();   // ordresVus : numéro → commande, vu passer sur le flux

async function poste(chemin, corps) {
  const r = await fetch(chemin, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corps) });
  let lu = null; try { lu = await r.json(); } catch { /* l'ancien serveur ne répond pas toujours en JSON */ }
  return { ok: r.ok, code: r.status, corps: lu };
}
// Envoie un ordre et attend la réponse du module, reconnue à son numéro. Elle peut arriver avant celle du serveur.
function envoie(m, ordre) {
  return new Promise(fin => {
    let numero = null;
    const clos = r => { clearTimeout(trop); attentes.delete(numero); fin(r); };
    const trop = setTimeout(() => clos({ raison: 'muet' }), 2000);
    const lu = a => clos(a.status === 'rejected' || a.status === 'failed' ? { raison: a.reason || 'busy' } : { ok: true });
    poste('/ordre', { id: m.id, ordre }).then(r => {
      if (!r.ok) return clos({ raison: r.code === 404 || r.code === 409 ? 'muet' : r.code === 429 ? 'debit' : 'busy' });
      numero = r.corps?.id ?? r.corps?.envoye?.id;
      const deja = acks.find(a => a.id === numero);
      if (deja) lu(deja); else attentes.set(numero, lu);
    }, () => clos({ raison: 'muet' }));
  });
}
// Un mot de quelques secondes, à la place du détail de l'état.
function dire(m, texte, court = texte, duree = 4000) { m.mot = { texte, court, fin: Date.now() + duree }; dessine(); setTimeout(dessine, duree + 30); }
function secoue(b) { if (!b) return; b.classList.remove('secoue'); void b.offsetWidth; b.classList.add('secoue'); setTimeout(() => b.classList.remove('secoue'), 260); }
async function commande(m, ordre, bouton, propre = {}) {
  m.mot = null;
  const r = await envoie(m, ordre);
  if (!r.ok) { dire(m, dans(propre, r.raison) || dans(RAISONS, r.raison) || RAISONS.busy, dans(COURTES, r.raison) || COURTES.busy); secoue(bouton); }
  return r;
}

// L'arrêt part à l'appui et repart tant que le module n'a pas dit « arrêté » : quatre envois, puis on le dit.
// Il ne dépend ni du dessin ni du flux : il part même si le serveur semble perdu, car l'ordre peut encore passer.
const ordreStop = m => { poste('/ordre', { id: m.id, ordre: { cmd: 'stop' } }).catch(() => {}); };
function lanceArret(m) {
  const sur = frais && !perdu, enLigne = !!m.status?.online;
  if (sur && !enLigne) return ordreStop(m);
  if (sur && (m.state?.stopped || (m.arret && !m.arret.echec))) return;
  clearTimeout(m.arret?.minuteur);
  const a = m.arret = { envois: 0, echec: false, minuteur: 0 };
  const tir = () => {
    if (m.arret !== a) return;
    if (a.envois === 4) { a.echec = true; return dessine(); }
    a.envois++; a.minuteur = setTimeout(tir, 500);
    ordreStop(m);
  };
  tir();
}
function arrete(m) {
  lanceArret(m);
  finEssai(m);
  if (perdu) dire(m, 'Arrêt tenté. Coupe aussi l\'alimentation', 'Coupe l\'alimentation');
  else if (!m.status?.online) dire(m, 'Coupe l\'alimentation du module', 'Coupe l\'alimentation');
  dessine();
}
// Tous les ordres partent d'abord, on dessine après : un module illisible ne doit priver aucun autre de son arrêt.
const toutArreter = () => {
  for (const m of modules.values()) try { lanceArret(m); } catch (e) { console.error(m.id, e); }
  finEssai(); dessine();
};
const change = (m, position, bouton) => { const e = lis(m); if (!e.fige) commande(m, { cmd: 'set_position', position }, bouton); };
const rearme = (m, bouton) => { const e = lis(m); return e.enLigne && e.arret ? commande(m, { cmd: 'release_stop' }, bouton) : null; };

// Ce qui retire une protection se maintient une seconde ; ce qui arrête se touche.
function maintien(b, { peut = () => true, debut, fin, abandon, court }) {
  let minuteur = 0;
  const lache = tot => { if (!minuteur) return; clearTimeout(minuteur); minuteur = 0; b.classList.remove('tient'); if (tot) { abandon?.(); court?.(); } };
  const tient = () => { if (minuteur || !peut()) return; b.classList.add('tient'); debut?.(); minuteur = setTimeout(() => { lache(false); fin(); }, 1000); };
  b.addEventListener('pointerdown', e => { if (e.button === 0) tient(); });
  for (const n of ['pointerup', 'pointerleave', 'pointercancel', 'blur']) b.addEventListener(n, () => lache(true));
  b.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) tient(); } });
  b.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); lache(true); } });
  b.addEventListener('contextmenu', e => e.preventDefault());
  return () => lache(false);
}
// L'arrêt n'attend pas que le doigt se relève.
function aLAppui(b, f) {
  b.addEventListener('pointerdown', e => { if (e.button === 0) f(); });
  b.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); if (!e.repeat) f(); } });
  b.addEventListener('contextmenu', e => e.preventDefault());
}

// ───────────── page Modules ─────────────
const tuiles = new Map();
const FILM = 24, IMAGES = { 0: 'images/switch-left.webp', 1: 'images/switch-right.webp', .5: 'images/switch-milieu.webp' };

function nouvelleTuile(m) {
  const t = $('t-tuile').content.firstElementChild.cloneNode(true), q = s => t.querySelector(s), lien = '#/' + encodeURIComponent(m.id);
  q('h2 a').href = q('.t-ouvre').href = lien;
  t.querySelectorAll('.bp').forEach(b => b.addEventListener('click', () => { if (libre(b)) change(m, b.dataset.p, b); }));
  maintien(q('.rearme'), { fin: () => rearme(m, q('.rearme')), court: () => dire(m, 'Maintiens une seconde', 'Maintiens une seconde') });
  q('.t-plus').addEventListener('click', e => menuModule(m, e.currentTarget));
  return { t, etat: q('.t-etat'), nom: q('h2 a'), type: q('.t-type'), auto: q('.t-auto'), plus: q('.t-plus'), lampes: q('.t-lampes'), caps: t.querySelectorAll('.bp'), rearme: q('.rearme'), ouvre: q('.t-ouvre'), avance: q('.avance'), fixe: q('.fixe'), film: q('.film') };
}

// Une lampe de voie : pleine = en place, clignotement rapide = la table y va, lent = position inconnue.
function lampe(b, p, e) {
  const vivant = !e.fige && e.genre !== 'maj', ici = vivant && !e.bouge && e.position === p;
  b.classList.toggle('on', ici);
  b.classList.toggle('vite', vivant && e.bouge && e.cible === p);
  b.classList.toggle('lent', vivant && e.genre === 'inconnu');
  b.classList.toggle('eteint', !vivant);
  bloque(b, !vivant); pose(b, 'aria-pressed', !e.mort && !e.bouge && e.position === p);
}
function dessineTuile(m) {
  const avant = tuiles.get(m.id), neuve = !avant || avant.illisible, x = neuve ? nouvelleTuile(m) : avant;
  const e = lis(m), nom = nomDe(m), mot = m.mot && Date.now() < m.mot.fin && !['hors', 'perdu', 'nonconfirme'].includes(e.genre) ? m.mot.court : '';
  const q = e.seq || {}, compte = ['counting', 'leaving'].includes(q.stage) && q.needed && q.waiting !== 'release' ? ` · ${q.seen} sur ${q.needed}` : '';
  const [dit, ton] = mot ? [mot, 'fort'] : { perdu: ['Serveur perdu', 'gris'], hors: ['Hors ligne\nVérifie son alimentation', 'gris'], nonconfirme: ['Arrêt non confirmé', 'fort'], arret: ['Arrêt d\'urgence', 'fort'], maj: [`Mise à jour ${m.maj} %`, 'fort'],
    bouge: [vers(e), 'fort'], inconnu: ['Position inconnue', 'defaut'], sequence: ['Séquence' + compte, 'fort'], train: ['Train détecté', 'fort'], pret: ['Prêt', ''] }[e.genre];
  x.t.className = `tuile ${e.arret && !e.mort || e.nonConfirme ? 'arret' : ''} ${e.genre === 'inconnu' ? 'inconnu' : ''} ${e.mort ? 'hors' : ''}`;
  ecrit(x.nom, nom); pose(x.nom, 'title', nom); pose(x.nom, 'aria-label', `${nom}, ${dit.replace('\n', '. ')}. Ouvrir le pupitre`);
  ecrit(x.etat, dit); x.etat.className = 't-etat ' + ton; x.etat.style.whiteSpace = dit.includes('\n') ? 'pre-line' : '';
  cache(x.type, !m.nom); ecrit(x.type, sorte(m).nom);
  cache(x.auto, !(e.auto && !e.mort)); pose(x.plus, 'aria-label', 'Actions, ' + nom);
  const commandes = aiguillage(m) && !e.mort && !e.arret && !e.nonConfirme;
  cache(x.lampes, !commandes); cache(x.rearme, !(e.arret && !e.mort)); pose(x.rearme, 'aria-label', `Maintenir une seconde pour réarmer, ${nom}`);
  x.caps.forEach(b => { lampe(b, b.dataset.p, e); pose(b, 'aria-label', `${COTE[b.dataset.p]}, ${nom}`); });
  const c = e.c, total = e.seq && c.before ? (c.before + (c.sensor2 === 'release' ? 1 : c.after || 0)) : 0;
  const part = e.genre === 'maj' ? m.maj : total ? 100 * Math.min(1, ((q.phase === 'after' ? c.before : 0) + (q.seen || 0)) / total) : 0;
  cache(x.avance, !(e.genre === 'maj' || e.seq)); x.avance.style.setProperty('--p', part);
  peintTuile(m, x);
  if (neuve) { avant?.t.remove(); tuiles.set(m.id, x); }
}
// Un module dont l'état ne se dessine pas ne doit pas emporter les autres : il garde une tuile nue, avec son identifiant.
function dessineTuileSure(m) {
  try { dessineTuile(m); } catch (e) {
    const avant = tuiles.get(m.id); if (avant?.illisible) return;
    console.error(m.id, e); avant?.t.remove();
    tuiles.set(m.id, { illisible: true, t: el('article', { class: 'tuile inconnu' }, el('div', { class: 't-vue' }), el('div', { class: 't-pied' }, el('div', { class: 't-dit' }, el('h2', { text: 'Module illisible' }), el('p', { class: 't-etat gris', text: m.id })))) });
  }
}
// La table glisse dans la tuile grâce à une planche de 24 images, sans moteur 3D.
function peintTuile(m, x = tuiles.get(m.id)) {
  if (!x || x.illisible || !aiguillage(m)) return;
  const k = m.table.valeur() ?? .5, grand = modules.size <= 2 && IMAGES[k] && !m.table.glisse, i = Math.round(k * (FILM - 1));
  x.fixe.style.backgroundImage = grand ? `url("${IMAGES[k]}")` : ''; x.fixe.style.visibility = grand ? '' : 'hidden'; x.film.style.visibility = grand ? 'hidden' : '';
  x.film.style.backgroundPosition = `${(i % 4) / 3 * 100}% ${Math.floor(i / 4) / 5 * 100}%`;
}

const ANORMAUX = ['nonconfirme', 'arret', 'inconnu', 'hors'], COULEURS = { nonconfirme: 'var(--stop)', arret: 'var(--stop)', inconnu: 'var(--fault)', hors: 'var(--line-control)' };
const MOTS = { nonconfirme: 'arrêt non confirmé', arret: 'arrêt d\'urgence', inconnu: 'position inconnue', hors: 'hors ligne', bouge: 'en mouvement', sequence: 'séquence', train: 'train détecté', maj: 'mise à jour', pret: 'prêt', perdu: 'serveur perdu' };
function dessineModules() {
  const liste = [...modules.values()], n = liste.length, tous = liste.map(lis), de = g => tous.filter(e => e.genre === g);
  const grille = $('grille');
  pose(grille, 'data-n', n > 12 ? 13 : n > 6 ? 7 : n > 4 ? 5 : n === 1 ? 4 : n || 1);   // un seul module : une tuile de taille normale, pas toute la page
  for (const [id, x] of tuiles) if (!modules.has(id)) { x.t.remove(); tuiles.delete(id); }
  if (!recus) { if (!grille.querySelector('.os')) grille.replaceChildren(...[0, 1, 2].map(() => el('div', { class: 'os' }))); pose(grille, 'data-n', 3); }
  else { grille.querySelectorAll('.os').forEach(o => o.remove()); liste.forEach((m, i) => { dessineTuileSure(m); const t = tuiles.get(m.id).t; if (grille.children[i] !== t) grille.insertBefore(t, grille.children[i] || null); }); }
  const vide = recus && !n; cache($('vide'), !vide); cache($('m-titre'), vide); cache(grille, vide);

  const arretes = de('arret'), nonConf = de('nonconfirme'), enLigne = tous.filter(e => e.enLigne), hors = de('hors'), bande = !perdu && arretes.length >= 2 && arretes.length + nonConf.length === enLigne.length;
  const compte = (l, un, des) => l.length === 1 ? '1 ' + un : `${l.length} ${des}`;
  const [titre, dit] = !recus ? ['', ''] : perdu ? ['Serveur perdu', 'Les commandes ne partent plus. Coupe l\'alimentation si un train est en danger.']
    : bande ? ['Arrêt d\'urgence', [`${arretes.length} modules arrêtés`, nonConf.length && 'Non confirmé : ' + nonConf.map(e => nomDe(e.m)).join(', '), hors.length && 'Hors ligne, non commandé : ' + hors.map(e => nomDe(e.m)).join(', ')].filter(Boolean).join('. ')]
    : arretes.length || nonConf.length ? [compte([...arretes, ...nonConf], 'module à l\'arrêt', 'modules à l\'arrêt'), '']
    : de('inconnu').length ? [compte(de('inconnu'), 'position inconnue', 'positions inconnues'), '']
    : hors.length ? [compte(hors, 'module hors ligne', 'modules hors ligne'), '']
    : tous.some(e => e.bouge || e.seq) ? ['En marche', ''] : ['Tout est prêt', ''];
  ecrit($('m-etat'), titre); ecrit($('m-dit'), dit); $('m-titre').classList.toggle('bande', bande);
  const mauvais = perdu || bande ? [] : ANORMAUX.flatMap(de), puces = $('m-puces'), place = innerWidth < 1280 ? 2 : 3, marque = place + mauvais.map(e => e.m.id + e.genre + nomDe(e.m)).join('|');
  if (puces.dataset.marque !== marque) {
    puces.dataset.marque = marque;
    puces.replaceChildren(...mauvais.slice(0, place).map(e => { const a = el('a', { class: 'puce', href: '#/' + encodeURIComponent(e.m.id) }, el('i'), el('span', { text: `${nomDe(e.m)} · ${MOTS[e.genre]}` })); a.style.setProperty('--pt', COULEURS[e.genre]); return a; }), ...(mauvais.length > place ? [el('span', { class: 'puce reste', text: '+' + (mauvais.length - place) })] : []));
  }
  if (page === 'modules' && recus) annonce([titre, dit].filter(Boolean).join('. '), perdu || bande || nonConf.length > 0);
}

// ───────────── le pupitre ─────────────
const mod = () => modules.get(courant);
const ETAPES = { counting: 0, clearing: 0, switching: 1, leaving: 2, homing: 2, returning: 3 };

function etatConsole(e) {
  const { m, s, c } = e, q = e.seq || {}, passage = q.seen ? `Passage ${q.seen} sur ${q.needed}` : 'Attend le train', etroit = innerWidth < 1280;
  switch (e.genre) {
    case 'perdu': return ['Serveur perdu', 'Coupe l\'alimentation si un train est en danger'];
    case 'hors': return ['Hors ligne', e.arret ? 'Arrêt d\'urgence toujours enclenché' : 'Vérifie son alimentation'];
    case 'nonconfirme': return ['Arrêt non confirmé', 'Coupe l\'alimentation du module'];
    case 'arret': return ['Arrêt d\'urgence', e.position === 'unknown' ? 'La table s\'est arrêtée en route' : 'La table est bloquée'];
    case 'maj': return ['Mise à jour', `${m.maj} %`];
    case 'bouge': return [vers(e), !e.seq ? '' : q.stage === 'returning' ? 'Retour au départ' : 'Changement de voie'];
    case 'inconnu': return ['Position inconnue', 'Choisis LEFT ou RIGHT'];
    case 'sequence': return ['Séquence', dans({ counting: passage, clearing: 'Le train dégage', homing: 'Le train dégage', switching: 'Changement de voie', returning: 'Retour au départ', leaving: q.waiting === 'release' ? 'Attend le détecteur 2' : passage }, q.stage) || ''];
    case 'train': return ['Train détecté', 'La table attend qu\'il soit passé'];
    default: return ['Prêt', e.mauvaisCote ? (etroit ? `Départ sur ${COTE[c.entry]}` : `La séquence part de ${COTE[c.entry]}, la table est sur ${COTE[e.position]}`) : e.ignorePassage ? 'Ignore le prochain passage' : e.auto ? 'Attend le train' : `Voie ${COTE[e.position]}`];
  }
}

// La séquence en blocs. Au repos en AUTO, c'est le programme ; pendant, on voit où en est le train.
let rubanFait = '';
function dessineRuban(e) {
  const { c } = e, q = e.seq || {}, montre = e.auto && !e.fige && e.genre !== 'maj', sortie = c.sensor2 === 'release', apres = c.after > 0 || sortie;
  const i = dans(ETAPES, q.stage) ?? -1, attend = q.stage === 'clearing' || q.stage === 'homing';
  const pips = (n, vus) => n > 4 ? `${vus}/${n}` : [n, vus];
  const blocs = !montre ? [] : [
    ['AVANT', pips(c.before, i < 0 ? 0 : i === 0 ? q.seen || 0 : c.before)], ['CHANGEMENT'],
    ...(apres ? [sortie ? ['DÉTECTEUR 2'] : ['APRÈS', pips(c.after, i < 2 ? 0 : i === 2 ? q.seen || 0 : c.after)]] : []),
    ...(apres && c.returnHome ? [['RETOUR']] : []),
  ].map((b, j) => [...b, j === i ? 'ici' : j < i ? 'fait' : attend && j === i + 1 ? 'suivant' : '']);
  const marque = JSON.stringify(blocs); if (marque === rubanFait) return; rubanFait = marque;
  $('ruban').replaceChildren(...blocs.map(b => {
    const quoi = b.length === 3 ? b[1] : null, s = el('span', { class: b.at(-1) }, b[0]);
    if (typeof quoi === 'string') s.append(quoi); else if (quoi) s.append(el('u', {}, ...Array.from({ length: quoi[0] }, (_, k) => el('i', { class: k < quoi[1] ? 'vu' : '' }))));
    return s;
  }));
}

let essaiLampes = 0, ditAvant = '';
function dessineConsole() {
  const m = mod(); if (!m) return;
  const e = lis(m), { genre, fige, mort } = e, rouge = genre === 'arret' || genre === 'nonconfirme';
  let [titre, dit] = etatConsole(e);
  const mot = m.mot && Date.now() < m.mot.fin ? m.mot.texte : ''; if (mot) dit = mot;
  const bandeau = $('etat');
  bandeau.className = `etat ${rouge ? 'rouge' : ''} ${genre === 'inconnu' ? 'defaut' : ''} ${mot ? 'mot' : ''} ${mot.length > 34 ? 'long' : ''}`;
  ecrit($('e-titre'), titre);
  if (ditAvant !== dit) { ditAvant = dit; const d = $('e-dit'); d.classList.add('change'); void d.offsetWidth; d.textContent = dit; d.classList.remove('change'); }
  const pt = { bouge: `var(--${e.cible})`, inconnu: 'var(--fault)', sequence: 'var(--train)', train: 'var(--train)', maj: 'var(--text)', arret: '#fff', nonconfirme: '#fff' }[genre] || 'var(--line-strong)';
  for (const p of document.querySelectorAll('.pupitre .e-pt')) { p.style.setProperty('--pt', pt); p.className = `e-pt ${mort ? 'creux' : ''} ${genre === 'bouge' ? 'vite' : genre === 'inconnu' ? 'lent' : ''}`; }
  cache($('b-rearme'), genre !== 'arret'); cache($('e-avance'), genre !== 'maj'); $('e-avance').style.setProperty('--p', m.maj || 0);
  dessineRuban(e);

  // la platine
  $('console').classList.toggle('arret', rouge);
  if (!essaiLampes) for (const p of ['left', 'right']) lampe($('b-' + p), p, e);
  const vivant = !fige && genre !== 'maj', mode = $('b-mode');
  bloque(mode, mort || genre === 'maj'); mode.classList.toggle('eteint', mort || genre === 'maj'); pose(mode, 'aria-checked', e.auto);
  document.querySelectorAll('#crans b').forEach(b => b.classList.toggle('la', !mort && (b.dataset.m === 'auto') === e.auto));
  const retenu = vivant && (e.ignorePassage || !!e.s.lock && e.s.lock !== 'none' && e.s.lock !== 'stopped'), coince = retenu && (m.coince || (e.s.lock === 'train' && Date.now() - m.verrou > (e.c.timeoutS || 30) * 1000)), lib = $('b-libre');
  if (!essaiLampes) { lib.classList.toggle('faible', retenu && !coince); lib.classList.toggle('vite', coince); lib.classList.toggle('eteint', !vivant); }
  bloque(lib, !retenu);
  const stop = $('b-stop'), bas = !mort && (e.arret || !!m.arret);
  stop.classList.toggle('bas', bas); stop.classList.toggle('eteint', mort);
  pose(stop, 'aria-label', e.arret && !mort ? 'Arrêt d\'urgence, enclenché. Maintenir une seconde pour réarmer' : 'Arrêt d\'urgence');

  // la vue
  $('vue').classList.toggle('hors', mort);
  pose($('vue'), 'aria-label', 'Switch Track vu de dessus, ' + (mort ? 'hors ligne' : e.bouge ? 'la table bouge, ' + vers(e).toLowerCase() : e.position === 'unknown' ? 'position inconnue' : 'voie ' + COTE[e.position]));
  dessineRoute(e); dessineDetecteurs(e);
  window.scene3d?.etat({ enLigne: e.enLigne, position: e.position, target: e.cible, moving: e.bouge, train: e.train, erreur: genre === 'inconnu', stopped: e.arret });

  dessineReglages(e);
  ecrit($('barre').querySelector('b'), titre); bloque($('b-stop2'), mort || e.arret); $('barre').classList.toggle('rouge', rouge);
  if (page === 'pupitre') annonce([titre, dit].filter(Boolean).join('. '), rouge || genre === 'perdu');
}

// ── la vue : plaques, voie éclairée, détecteurs, posés sur le dessin
const vue = $('vue'), route = $('route');
let routeAvant = '', plan = null;
const trace = (pts, f) => 'M' + pts.map(p => f(p).map(v => v.toFixed(1)).join(' ')).join('L');
function poseCalque() {
  const w = vue.clientWidth, h = vue.clientHeight; if (!w || !h) return;
  plan = cadrage(w, h); route.setAttribute('viewBox', `0 0 ${w} ${h}`); routeAvant = '';
  // sur un cadre étroit, une plaque qui mordrait sur sa voie se décale en hauteur, là où le dessin est vide
  const bord = innerWidth < 1280 ? 6 : 8, decale = innerWidth <= 640 ? { left: -34, right: 26 } : { left: 0, right: 0 };
  for (const p of ['left', 'right']) { const n = $('n-' + p), [x, y] = plan.ecran(PLAQUES[p]), g = Math.round(x - 12 - n.offsetWidth); n.style.transform = `translate(${Math.max(bord, g)}px, ${Math.min(h - n.offsetHeight - 6, Math.round(y - n.offsetHeight / 2) + (g < bord ? decale[p] : 0))}px)`; }
  poseDet($('det1'), DET1); dessineConsole();
}
function poseDet(d, xy) { const [x, y] = plan.ecran(xy), l = d.offsetWidth || 20; d.style.transform = `translate(${Math.min(vue.clientWidth - l - 8, Math.round(x - l / 2))}px, ${Math.round(y - 10)}px)`; }
function dessineRoute(e) {
  if (!plan) return;
  const cote = e.bouge ? null : COTE[e.position] ? e.position : null, etat = e.mort ? 'rien' : e.bouge ? 'bouge' : cote ? 'posee' : 'perdue', marque = etat + cote;
  for (const p of ['left', 'right']) $('n-' + p).classList.toggle('la', !e.mort && cote === p);
  if (marque === routeAvant) return; routeAvant = marque;
  const r = ROUTES[cote || 'left'];
  // la ligne se referme de la table vers la sortie : on la remet à zéro avant de la dessiner
  route.setAttribute('class', 'route bouge'); void route.getBoundingClientRect();
  for (const n of ['sortie', 'table', 'commun']) route.querySelector('.' + n).setAttribute('d', trace([...r[n]].reverse(), plan.ecran));
  route.style.setProperty('--c', `var(--${cote || 'left'})`); void route.getBoundingClientRect();
  route.setAttribute('class', 'route ' + etat);
}
let survol = null;
const placeDe = c => c.sensor2 === 'zone' ? (dans(COTE, c.sensor2Branch) ? 'zone-' + c.sensor2Branch : 'zone') : c.sensor2 || 'off';
function dessineDetecteurs(e) {
  if (!plan) return;
  const m = e.m, d = $('det2'), choisi = placeDe({ ...m.config, ...m.brouillon }), p = survol || choisi, t = Date.now();
  const ou2 = dans(PLACES2, p); cache(d, !ou2);
  if (ou2) { d.classList.toggle('loin', p === 'release'); ecrit(d, p === 'release' ? '2 →' : '2'); d.classList.toggle('pas-encore', p !== placeDe(m.config || {})); poseDet(d, ou2); }
  $('det1').classList.toggle('vu', !e.mort && (e.train && e.s.inside !== 2 || t < (m.eclat1 || 0))); d.classList.toggle('vu', !e.mort && !d.classList.contains('pas-encore') && t < (m.eclat2 || 0));
}
function eclat(m, n) { m['eclat' + n] = Date.now() + 1600; if (m.id === courant) { if (n === 1) window.scene3d?.passage(); $('det' + n).classList.remove('vu'); void $('det' + n).offsetWidth; } setTimeout(dessine, 1650); }

// ── réglages
const PASSETEMPS = [5, 10, 15, 20, 30, 45, 60, 90, 120, 180, 300, 600];
const PHRASES = { off: 'Le détecteur 1 compte les passages.', 'zone-left': 'Voie directe : le module sait quand le train a quitté la table.', 'zone-right': 'Voie déviée : le module sait quand le train a quitté la table.', direction: 'Juste après le détecteur 1 : le module connaît le sens du train.', release: 'Plus loin sur le circuit : quand il voit le train, la table revient.' };
const places = [...document.querySelectorAll('[data-place]')], lignes = Object.fromEntries([...document.querySelectorAll('.ligne')].map(l => [l.dataset.champ, l]));
const change1 = (m, champs) => {
  for (const [k, v] of Object.entries(champs)) if (m.config?.[k] === v) delete m.brouillon[k]; else m.brouillon[k] = v;
  m.pied = null; souvenir.ecrit('mc-brouillon-' + m.id, Object.keys(m.brouillon).length ? m.brouillon : null); dessine();
};
const saisie = m => ({ ...m.config, ...m.brouillon });
const reglable = () => { const m = mod(); return m && m.config && !lis(m).fige && !m.envoi ? m : null; };

function dessineReglages(e) {
  const m = e.m, c = saisie(m), d = m.brouillon, touche = Object.keys(d).length > 0, choisi = placeDe(c), sortie = c.sensor2 === 'release', bl = e.fige || !m.config;
  $('reglages').classList.toggle('bloque', bl);
  const foyer = places.find(p => p.dataset.place === choisi) || places[0];
  for (const p of places) { pose(p, 'aria-checked', p.dataset.place === choisi); p.tabIndex = p === foyer ? 0 : -1; bloque(p, bl); }
  $('s-det').classList.toggle('change', 'sensor2' in d || 'sensor2Branch' in d);
  cache($('det-dit'), !m.config || choisi !== 'zone');
  for (const [k, l] of Object.entries(lignes)) {
    l.classList.toggle('change', k in d); l.querySelectorAll('button').forEach(b => bloque(b, bl));
    const o = l.querySelector('output'); if (o) { const v = c[k]; ecrit(o, v === undefined ? '' : k === 'timeoutS' ? `${v} s` : String(v)); const [moins, plus] = l.querySelectorAll('button'), [bas, haut] = k === 'timeoutS' ? [5, 600] : [k === 'before' ? 1 : 0, 9]; bloque(moins, bl || v <= bas); bloque(plus, bl || v >= haut); }
  }
  lignes.entry.querySelectorAll('button').forEach(b => pose(b, 'aria-pressed', c.entry === b.dataset.v));
  cache(lignes.after.querySelector('em'), !sortie); cache(lignes.after.querySelector('.pas'), sortie);
  const retour = $('r-home'); pose(retour, 'aria-checked', !!c.returnHome && (c.after > 0 || sortie)); bloque(retour, bl || (!c.after && !sortie));

  // test : l'ESP32 nu seulement, la carte du produit n'a pas cet ordre
  cache($('s-test'), m.status?.hw !== 'devkit' && !(e.mort && m.devkit));
  const sims = document.querySelectorAll('[data-sim]'); cache(sims[1], !m.config || m.config.sensor2 === 'off'); sims.forEach(b => bloque(b, bl || e.genre === 'maj' || !!essai));
  const seq = $('b-seq'); cache(seq, !e.auto); ecrit(seq, essai?.m === m ? 'Arrêter le test' : 'Séquence'); bloque(seq, bl || (!essai && (e.mauvaisCote || e.ignorePassage || e.occupe || e.genre !== 'pret')));

  const pied = $('pied'), fait = m.pied && Date.now() < m.pied.fin ? m.pied : null, plein = touche || !!fait;
  pied.className = `pied ${plein ? 'plein' : ''} ${fait?.refus ? 'refus' : ''}`;
  ecrit($('pied-dit'), fait ? fait.texte : !touche ? '' : m.envoi ? 'Envoi…' : e.occupe && !e.fige ? 'Quand le train sera passé' : 'Modifié');
  cache($('r-annule'), !touche); cache($('r-ok'), !touche); bloque($('r-annule'), !!m.envoi); bloque($('r-ok'), bl || e.occupe || !!m.envoi || e.genre === 'maj');
}

for (const p of places) {
  p.title = PHRASES[p.dataset.place];
  p.addEventListener('click', () => { const m = reglable(); if (!m || !libre(p)) return; const v = p.dataset.place; change1(m, v.startsWith('zone-') ? { sensor2: 'zone', sensor2Branch: v.slice(5) } : { sensor2: v, sensor2Branch: v === placeDe(m.config) ? m.config.sensor2Branch : 'any' }); });
  const voit = oui => () => { survol = oui && libre(p) && p.dataset.place !== 'off' ? p.dataset.place : null; const m = mod(); if (m) dessineDetecteurs(lis(m)); };
  p.addEventListener('mouseenter', voit(true)); p.addEventListener('mouseleave', voit(false));
}
$('s-det').addEventListener('keydown', e => {
  const pas = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key], i = places.indexOf(document.activeElement); if (!pas || i < 0) return;
  e.preventDefault(); const p = places[(i + pas + places.length) % places.length]; p.focus(); p.click();
});
lignes.entry.querySelectorAll('button').forEach(b => b.addEventListener('click', () => { const m = reglable(); if (m && libre(b)) change1(m, { entry: b.dataset.v }); }));
for (const k of ['before', 'after', 'timeoutS']) lignes[k].querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
  const m = reglable(); if (!m || !libre(b)) return;
  const v = saisie(m)[k], d = +b.dataset.d;
  change1(m, { [k]: k !== 'timeoutS' ? v + d : d > 0 ? PASSETEMPS.find(x => x > v) ?? v : PASSETEMPS.findLast(x => x < v) ?? v });
}));
$('r-home').addEventListener('click', () => { const m = reglable(); if (m && libre($('r-home'))) change1(m, { returnHome: !saisie(m).returnHome }); });
$('r-annule').addEventListener('click', () => { const m = mod(); if (!m || !libre($('r-annule'))) return; m.brouillon = {}; change1(m, {}); $('r-home').focus({ preventScroll: true }); });
$('r-ok').addEventListener('click', async () => {
  const m = reglable(); if (!m || !libre($('r-ok'))) return;
  const envoye = { ...m.brouillon }; if (!Object.keys(envoye).length) return;
  const la = document.activeElement === $('r-ok');
  m.envoi = true; m.pied = null; dessine();
  const r = await envoie(m, { cmd: 'set_config', ...envoye }); m.envoi = false;
  if (r.ok) { Object.assign(m.config, envoye); change1(m, envoye); }
  m.pied = { texte: r.ok ? 'Enregistré' : dans(RAISONS, r.raison) || RAISONS.busy, refus: !r.ok, fin: Date.now() + (r.ok ? 2000 : 4000) };
  if (r.ok) annonce('Enregistré'); dessine(); if (r.ok && la && document.activeElement === document.body) $('r-home').focus({ preventScroll: true }); setTimeout(dessine, (r.ok ? 2000 : 4000) + 30);
});

// ── test : le module reçoit les passages comme si un train était là
let essai = null;
const simule = (m, sensor) => envoie(m, { cmd: 'sim_pass', sensor });
document.querySelectorAll('[data-sim]').forEach(b => b.addEventListener('click', () => { const m = mod(); if (m && libre(b)) commande(m, { cmd: 'sim_pass', sensor: +b.dataset.sim }, b); }));
$('b-seq').addEventListener('click', () => {
  const m = mod(); if (!m || !libre($('b-seq'))) return;
  if (essai) return finEssai(essai.m);
  essai = { m, dernier: 0, commence: false, libere: false, enCours: false, horloge: setInterval(avanceEssai, 150) }; avanceEssai(); dessine();
});
function finEssai(m) { if (!essai || (m && essai.m !== m)) return; clearInterval(essai.horloge); essai = null; dessine(); }
// Le test suit le module : il n'envoie le passage suivant que si le module l'attend.
async function avanceEssai() {
  const x = essai; if (!x || x.enCours) return;
  const { m } = x, e = lis(m), c = e.c, q = e.seq, t = Date.now(), attente = ms => new Promise(f => setTimeout(f, ms));
  if (e.fige || !e.auto || courant !== m.id) return finEssai();
  if (q?.stage) x.commence = true;
  if (!q && x.commence) return finEssai();                                             // la séquence est allée au bout, ou a été abandonnée
  if (x.dernier && !x.commence) {                                                      // un seul passage tant que rien n'a démarré
    if (t - x.dernier > 4000) { finEssai(); dire(m, 'La séquence n\'a pas démarré', 'Séquence non démarrée'); }
    return;
  }
  if (x.dernier && (t - x.dernier < (c.minGapMs || 400) + 300 || m.vuEtat < x.dernier)) return;   // trop tôt, ou l'effet du passage n'est pas encore connu
  if (x.commence && !['counting', 'leaving'].includes(q.stage)) return;
  x.enCours = true;
  if (q?.stage === 'leaving' && c.sensor2 === 'release') { if (!x.libere) { x.libere = true; await simule(m, 2); } }
  else {
    await simule(m, 1);
    const surVoie = c.sensor2Branch === 'any' || c.sensor2Branch === e.position;
    if (c.sensor2 === 'direction') { await attente(Math.min(300, (c.pairMs || 1000) / 2)); if (essai === x) await simule(m, 2); }
    if (c.sensor2 === 'zone' && surVoie) { await attente(Math.max(0, 800)); if (essai === x) await simule(m, 2); }
  }
  x.dernier = Date.now() - 60; x.enCours = false;
}

// ── les commandes de la platine
for (const p of ['left', 'right']) {
  const b = $('b-' + p), plaque = $('n-' + p), v = oui => () => plaque.classList.toggle('vise', oui && libre(b));
  b.addEventListener('click', () => { const m = mod(); if (m && libre(b)) change(m, p, b); });
  b.addEventListener('mouseenter', v(true)); b.addEventListener('mouseleave', v(false)); b.addEventListener('focus', () => { if (b.matches(':focus-visible')) v(true)(); }); b.addEventListener('blur', v(false));
}
const met = mode => { const m = mod(); if (!m || !libre($('b-mode')) || !m.config || m.config.mode === mode) return; commande(m, { cmd: 'set_config', mode }, $('b-mode'), { busy: 'Le mode changera quand le train sera passé. Réessaie ensuite' }); };
$('b-mode').addEventListener('click', () => met(mod()?.config?.mode === 'auto' ? 'manual' : 'auto'));
document.querySelectorAll('#crans b').forEach(b => b.addEventListener('click', () => met(b.dataset.m)));
const maintiens = () => { const m = mod(); if (m) dire(m, 'Maintiens une seconde'); };
maintien($('b-libre'), { peut: () => libre($('b-libre')), fin: () => { const m = mod(); if (m && libre($('b-libre'))) commande(m, { cmd: 'reset_sequence' }, $('b-libre')).then(r => { if (r.ok) m.coince = false; }); }, court: maintiens });
const tourne = oui => $('b-stop').classList.toggle('tourne', oui);
maintien($('b-rearme'), { debut: () => tourne(true), abandon: () => tourne(false), court: maintiens, fin: async () => { const m = mod(); if (m) await rearme(m, null); if (document.activeElement === $('b-rearme') || document.activeElement === document.body) $('b-stop').focus({ preventScroll: true }); setTimeout(() => tourne(false), 150); } });
// Déjà arrêté : tenir le coup-de-poing une seconde le réarme, comme le bouton du haut. L'appui qui arrête ne réarme jamais.
maintien($('b-stop'), { peut: () => { const m = mod(); return !!m && lis(m).arret; }, debut: () => tourne(true), abandon: () => tourne(false), court: maintiens, fin: async () => { const m = mod(); if (m) await rearme(m, null); setTimeout(() => tourne(false), 150); } });
aLAppui($('b-stop'), () => { const m = mod(); if (m) arrete(m); });
aLAppui($('b-stop2'), () => { const m = mod(); if (m) arrete(m); });
aLAppui($('tout'), toutArreter);

function essaieLampes() {
  clearTimeout(essaiLampes); if (calme.matches) return;
  const l = [$('b-left'), $('b-right'), $('b-libre')];
  l.forEach(b => b.classList.remove('on', 'vite', 'lent', 'faible', 'eteint'));
  l.forEach((b, i) => { setTimeout(() => b.classList.add('on'), 90 * i); setTimeout(() => b.classList.remove('on'), 90 * i + 250); });
  essaiLampes = setTimeout(() => { essaiLampes = 0; $('b-libre').classList.remove('on'); dessine(); }, 450);
}

// ───────────── en-tête, menus, boîtes ─────────────
function dessineTete() {
  const m = mod(), n = modules.size;
  cache($('ou'), !m); cache($('doc'), !m || !sorte(m).doc); cache($('plus'), !m); document.body.classList.toggle('dedans', page !== 'modules');
  cache($('tout'), !(page === 'modules' ? n > 0 : m && n > 1)); bloque($('tout'), perdu || ![...modules.values()].some(x => x.status?.online));
  if (m) { ecrit($('ou-nom').firstElementChild, nomDe(m)); $('ou-nom').classList.toggle('seul', n < 2); $('ou-nom').tabIndex = n < 2 ? -1 : 0; pose($('doc'), 'href', sorte(m).doc || null); ecrit($('p-titre'), 'Pupitre, ' + nomDe(m)); }
  const t = m ? nomDe(m) : page === 'ajouter' ? 'Ajouter un module' : 'Modules'; if (document.title !== t + ' · MicroCoaster') document.title = t + ' · MicroCoaster';
}
let menuDe = null;
function ouvreMenu(ancre, lignes, etiquette) {
  const menu = $('menu'); if (menuDe === ancre) return fermeMenu();
  menu.replaceChildren(...lignes); pose(menu, 'aria-label', etiquette); menu.hidden = false; menuDe = ancre; pose(ancre, 'aria-expanded', 'true');
  const r = ancre.getBoundingClientRect(), w = menu.offsetWidth, h = menu.offsetHeight;
  menu.style.left = Math.max(8, Math.min(innerWidth - w - 8, ancre.id === 'ou-nom' ? r.left : r.right - w)) + 'px';
  menu.style.top = (r.bottom + 6 + h > innerHeight - 8 ? Math.max(8, r.top - h - 6) : r.bottom + 6) + 'px';
  menu.querySelector('[role=menuitem]')?.focus();
}
function fermeMenu(rend = true) { if (!menuDe) return; $('menu').hidden = true; pose(menuDe, 'aria-expanded', 'false'); if (rend) menuDe.focus({ preventScroll: true }); menuDe = null; }
addEventListener('pointerdown', e => { if (menuDe && !$('menu').contains(e.target) && !menuDe.contains(e.target)) fermeMenu(false); });
addEventListener('resize', () => fermeMenu(false));
$('menu').addEventListener('keydown', e => {
  if (e.key === 'Escape' || e.key === 'Tab') { e.preventDefault(); return fermeMenu(); }
  const pas = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (!pas) return; e.preventDefault();
  const l = [...$('menu').querySelectorAll('[role=menuitem]')]; l[(l.indexOf(document.activeElement) + pas + l.length) % l.length].focus();
});
const action = (texte, f) => { const b = el('button', { role: 'menuitem', text: texte }); b.addEventListener('click', () => { fermeMenu(); f(); }); return b; };
function menuModule(m, ancre) {
  const fw = m.status?.fw;
  ouvreMenu(ancre, [
    ...(nommable ? [action('Renommer', () => boiteNom(m))] : []),
    action('Changer de Wi-Fi', () => boiteWifi(m)),
    ...(programme && fw && !perdu && m.status.online && programme !== fw ? [action('Installer la mise à jour', () => installe(m))] : []),
    action('Retirer ce module', () => boiteRetire(m)),
    el('div', { class: 'id', text: m.id }),
  ], 'Actions, ' + nomDe(m));
}
$('plus').addEventListener('click', e => { const m = mod(); if (m) menuModule(m, e.currentTarget); });
$('ou-nom').addEventListener('click', e => {
  if (modules.size < 2) return;
  ouvreMenu(e.currentTarget, [...modules.values()].map(m => {
    const g = lis(m).genre, a = el('a', { role: 'menuitem', href: '#/' + encodeURIComponent(m.id) }, el('i'), el('span', { text: nomDe(m) }), el('small', { text: MOTS[g] }));
    if (COULEURS[g]) a.style.setProperty('--pt', COULEURS[g]); if (m.id === courant) a.setAttribute('aria-current', 'page'); a.addEventListener('click', () => fermeMenu(false)); return a;
  }), 'Changer de module');
});

function boite(titre, texte, corps, boutons) {
  const d = $('boite'), erreur = el('p', { class: 'erreur' }); erreur.hidden = true;
  const actions = el('div', { class: 'actions' }, ...boutons.map(([t, classe, f]) => { const b = el('button', { class: 'pilule ' + classe, text: t, type: 'button' }); b.addEventListener('click', async () => { if (!f) return d.close(); const r = await f(); if (typeof r === 'string') { erreur.textContent = r; erreur.hidden = false; } else d.close(); }); return b; }));
  const h = el('h2', { id: 'boite-t', text: titre }); d.setAttribute('aria-labelledby', 'boite-t');
  d.replaceChildren(h, ...(texte ? [el('p', { text: texte })] : []), ...corps, erreur, actions); d.showModal();
}
$('boite').addEventListener('click', e => { if (e.target === $('boite')) $('boite').close(); });
const ECHECS = { code: 'Ce n\'est pas le bon code. Vérifie l\'étiquette du module.', bloque: 'Trop d\'essais. Attends cinq minutes.', debit: 'Trop vite. Attends une seconde, puis recommence.', hors_ligne: 'Le module est hors ligne.', en_ligne: 'Le module est revenu en ligne. Ferme cette fenêtre et recommence.', inconnu: 'Ce module est déjà retiré.', local: 'Fais-le depuis le PC du serveur.', nom: 'Ce nom est trop long.', programme: 'Aucune mise à jour prête sur ce PC.' };
const demande = async (chemin, corps) => { try { const r = await poste(chemin, corps); return r.ok ? r : dans(ECHECS, r.corps?.erreur) || 'Le serveur n\'a pas accepté. Réessaie.'; } catch { return 'Serveur perdu.'; } };
const parEntree = champ => champ.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); $('boite').querySelector('.actions .plein').click(); } });
function boiteRetire(m) {
  // en ligne, le module efface ses réglages : il faut le code de son étiquette, qui prouve qu'il est à soi. Éteint, le serveur l'oublie, sans code.
  if (!m.status?.online) return boite(`Retirer ${nomDe(m)} ?`, 'Il est hors ligne : son Wi-Fi et ses réglages resteront dans le module.', [], [['Annuler', ''], ['Retirer', 'plein', () => demande('/module/retirer', { id: m.id })]]);
  const code = el('input', { class: 'champ code', inputmode: 'numeric', maxlength: '9', placeholder: '1234 5678', autocomplete: 'off' }); parEntree(code);
  boite(`Retirer ${nomDe(m)} ?`, 'Son Wi-Fi et ses réglages seront effacés.',
    nommable ? [el('label', { text: 'Code du module' }, code)] : [], [['Annuler', ''], ['Retirer', 'plein', () => demande('/oublier', nommable ? { id: m.id, code: code.value.replace(/\D/g, '') } : { id: m.id })]]);
}
function boiteNom(m) {
  const champ = el('input', { class: 'champ', maxlength: '32', 'aria-label': 'Nom du module', autocomplete: 'off' }); champ.value = nomDe(m); parEntree(champ);
  boite('Renommer', '', [champ], [['Annuler', ''], ['Enregistrer', 'plein', async () => { const r = await demande('/module/nom', { id: m.id, nom: champ.value.trim() }); if (typeof r === 'string') return r; m.nom = r.corps?.nom ?? ''; dessine(); }]]); champ.select();
}
const boiteWifi = () => boite('Changer de Wi-Fi', 'Appuie 5 secondes sur le bouton du module, puis choisis son nouveau Wi-Fi ici.', [], [['Annuler', ''], ['Continuer', 'plein', () => { location.hash = '#/ajouter'; }]]);
async function installe(m) { m.maj = 0; dessine(); const r = await demande('/maj', { id: m.id }); if (typeof r === 'string') { m.maj = null; dire(m, r, 'Module occupé'); } }

// ───────────── navigation, annonces, dessin ─────────────
const dernier = {};
function annonce(t, fort) { const k = fort ? 'a-alerte' : 'a-etat'; if (dernier[k] === t) return; dernier[k] = t; $(k).textContent = t; if (!fort) dernier['a-alerte'] = $('a-alerte').textContent = ''; }
let sceneDemandee = false, vueDe = null;
function routage() {
  let id = ''; try { id = decodeURIComponent(location.hash.replace(/^#\/?/, '')); } catch { /* adresse abîmée : page Modules */ }
  const avant = page + courant, connu = ID.test(id) && (modules.has(id) || !recus);
  page = id === 'ajouter' ? 'ajouter' : connu ? 'pupitre' : 'modules'; const nouveau = page === 'pupitre' ? id : null;
  if (essai && essai.m.id !== nouveau) finEssai();
  courant = nouveau;
  cache($('p-modules'), page !== 'modules'); cache($('p-pupitre'), page !== 'pupitre'); cache($('p-ajouter'), page !== 'ajouter');
  if (page === 'pupitre' && modules.has(id)) {
    if (vueDe !== id) { vueDe = id; ditAvant = routeAvant = rubanFait = ''; window.scene3d?.change(); const k = modules.get(id).table.valeur() ?? .5; pose($('attente'), 'src', IMAGES[k] || IMAGES[.5]); }
    if (!sceneDemandee) { sceneDemandee = true; import('./scene.js').catch(() => dispatchEvent(new Event('scene-erreur'))); }
    requestAnimationFrame(() => { poseCalque(); });
    if (avant !== page + courant) essaieLampes();
  } else if (page !== 'pupitre') vueDe = null;
  if (page === 'ajouter' && avant !== page + courant) import('./ajouter.js').then(a => a.ouvre($('ajout'), { modules, nommable: () => nommable, poste }));
  dessine();
  if (avant !== page + courant && avant !== 'null') { fermeMenu(false); scrollTo(0, 0); document.querySelector('main:not([hidden]) h1')?.focus({ preventScroll: true }); }
}
function dessine() { dessineTete(); if (page === 'pupitre') dessineConsole(); else if (page === 'modules') dessineModules(); }
addEventListener('hashchange', routage);
new ResizeObserver(poseCalque).observe(vue); document.fonts.ready.then(poseCalque);
addEventListener('scene-prete', () => { vue.classList.add('prete'); cache($('charge'), true); dessine(); });
addEventListener('scene-erreur', () => cache($('charge'), true));
setInterval(() => { for (const [id, m] of modules) if (m.absent && Date.now() > m.absent && id !== courant) modules.delete(id); dessine(); }, 1000);
// sur téléphone, l'arrêt reste sous la main quand la platine sort de l'écran
new IntersectionObserver(l => cache($('barre'), l[0].isIntersecting || page !== 'pupitre'), { threshold: .35 }).observe($('platine'));

let anime = false;
function bougeTuiles() { let encore = false; if (page === 'modules') for (const m of modules.values()) { peintTuile(m); encore ||= m.table.glisse; } if (encore) requestAnimationFrame(bougeTuiles); else anime = false; }

// ───────────── liaison avec le serveur ─────────────
// D'un message, on ne garde que des valeurs simples (texte, nombre, oui ou non). Seule la séquence est un objet, de valeurs simples elle aussi.
const objet = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const plat = o => Object.fromEntries(Object.entries(objet(o) ? o : {}).filter(([, v]) => ['string', 'number', 'boolean'].includes(typeof v)));
const net = (sujet, o) => (sujet === 'state' && objet(o.sequence) ? { ...plat(o), sequence: plat(o.sequence) } : plat(o));
function apprend(m, sujet, brut) {
  const contenu = net(sujet, brut);
  if (sujet === 'status') { if (contenu?.online && !m.status?.online) m.maj = null; if (contenu?.hw) m.devkit = contenu.hw === 'devkit'; m.status = contenu; m.absent = 0; if (!contenu?.online) finEssai(m); }
  if (sujet === 'state') {
    if (contenu?.lock !== m.state?.lock || !m.verrou) m.verrou = Date.now(); if (!contenu?.lock || contenu.lock === 'none') m.coince = false;
    m.state = contenu; m.vuEtat = Date.now();
    if (contenu?.stopped && m.arret) { clearTimeout(m.arret.minuteur); m.arret = null; } if (contenu?.stopped) finEssai(m);
    m.table.suit({ position: contenu?.position, moving: !!contenu?.moving && !contenu?.stopped, target: contenu?.target }, calme.matches);
    if (!anime) { anime = true; requestAnimationFrame(bougeTuiles); }
  }
  if (sujet === 'config') { m.config = contenu; for (const k in m.brouillon) if (contenu?.[k] === m.brouillon[k]) delete m.brouillon[k]; }
  if (sujet === 'nom') m.nom = typeof contenu?.nom === 'string' ? contenu.nom : '';
}
function recu({ id, sujet, contenu: brut }) {
  if (!ID.test(id) || !objet(brut)) return;
  const contenu = net(sujet, brut);
  const neuf = !modules.has(id); if (neuf && !['status', 'state', 'config', 'nom'].includes(sujet)) return;
  const m = module(id); if (neuf) range();
  apprend(m, sujet, contenu);
  if (sujet === 'cmd') { ordresVus.set(contenu.id, contenu.cmd); if (ordresVus.size > 40) ordresVus.delete(ordresVus.keys().next().value); if (contenu.cmd === 'sim_pass') eclat(m, contenu.sensor === 2 ? 2 : 1); if (contenu.cmd === 'update') m.maj ??= 0; }
  if (sujet === 'ack') {
    acks.push(contenu); if (acks.length > 20) acks.shift(); attentes.get(contenu.id)?.(contenu);
    const non = contenu.status === 'rejected' || contenu.status === 'failed', quoi = ordresVus.get(contenu.id);
    if (non && quoi === 'update') { m.maj = null; dire(m, contenu.status === 'failed' ? 'La mise à jour n\'a pas abouti' : dans(RAISONS, contenu.reason) || RAISONS.busy, 'Mise à jour refusée'); }
    if (non && quoi === 'forget') dire(m, dans(RAISONS, contenu.reason) || RAISONS.busy, dans(COURTES, contenu.reason) || COURTES.busy);
  }
  if (sujet === 'event') {
    const f = contenu.event;
    if (f === 'train_pass' && Date.now() > (m.eclat1 || 0) - 800) eclat(m, 1);
    if (f === 'train_released') eclat(m, 2);
    if (f === 'sensor_stuck' || f === 'train_stuck') m.coince = true;
    if (f === 'update_progress') m.maj = Math.max(0, Math.min(100, +contenu.percent || 0));
    if (f === 'update_done' || f === 'update_rolled_back') m.maj = null;
    if (f === 'sequence_timeout') dire(m, `Séquence abandonnée : aucun train vu en ${m.config?.timeoutS ?? 30} s`, 'Séquence abandonnée', 6000);
    if (f === 'sensor_missing') dire(m, 'Le détecteur 2 n\'a rien vu', 'Le détecteur 2 n\'a rien vu', 6000);
  }
  if (neuf) routage(); else dessine();
}
function depart(d) {
  frais = true;
  for (const m of modules.values()) if (!Object.hasOwn(d, m.id)) { m.status = { online: false }; m.absent = Date.now() + 30000; }   // le serveur redémarre : le module a 30 s pour revenir
  for (const [id, v] of Object.entries(d)) if (ID.test(id) && v) { const m = module(id); m.maj = null; for (const s of ['status', 'state', 'config']) if (v[s]) apprend(m, s, v[s]); if (typeof v.nom === 'string') m.nom = v.nom; }
  range(); if (perdu) gardeImages(); recus = true; perdu = false; routage();
}
// Un navigateur n'ouvre que six liaisons vers un même serveur, et chaque flux en garde une : six onglets ouverts, et plus aucun
// ordre ne partirait. Un onglet caché rend donc la sienne, et la reprend, avec l'état du moment, quand on y revient.
let flux = null, reprise = 0;
function relie() {
  clearTimeout(reprise); flux?.close(); flux = null; frais = false;
  if (document.hidden) return finEssai();
  flux = new EventSource('/flux');
  flux.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch { return; } if (m.depart) depart(m.depart); else if (m.oublie) { modules.delete(m.oublie); souvenir.ecrit('mc-brouillon-' + m.oublie, null); routage(); } else if (m.id) recu(m); };
  flux.onerror = () => { if (!perdu) { perdu = true; recus = true; finEssai(); } dessine(); if (flux?.readyState === EventSource.CLOSED) reprise = setTimeout(relie, 3000); };
}
document.addEventListener('visibilitychange', relie);
const voitProgramme = () => fetch('/infos').then(r => r.ok ? r.json() : null).then(i => { programme = i?.firmware?.version || null; if (i && 'banc' in i) nommable = true; }).catch(() => {});
// le serveur sait-il retenir un nom ? L'ancien répond 404 sans un mot.
const voitNoms = () => poste('/module/nom', {}).then(r => { nommable = r.code !== 404 || !!r.corps; }).catch(() => {});

// Les images sont gardées en mémoire : si le serveur tombe, les tuiles montrent encore le module.
const enMemoire = new Set();
async function gardeImages() {
  for (const k of [...Object.keys(IMAGES), 'film']) if (!enMemoire.has(k)) try {
    const r = await fetch(k === 'film' ? 'images/switch-film.webp' : IMAGES[k]); if (!r.ok) continue;
    const url = URL.createObjectURL(await r.blob()); enMemoire.add(k);
    if (k === 'film') document.documentElement.style.setProperty('--film', `url("${url}")`); else IMAGES[k] = url;
    dessine();
  } catch { /* on réessaie au retour du serveur */ }
}
routage(); relie(); gardeImages(); voitProgramme().then(() => nommable || voitNoms()); setInterval(voitProgramme, 60000);

// Prise pour les essais, sur ce PC seulement : de faux modules, un serveur perdu. Rien ne s'affiche.
if (['localhost', '127.0.0.1'].includes(location.hostname)) window.pupitre = { modules, recu, depart, lis, dessine, perd(oui) { perdu = oui; dessine(); }, get essai() { return essai; } };
