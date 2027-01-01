// Les réglages d'un module : un volet posé sur la vue 3D, quatre onglets, chacun son adresse.
// Rien ne part avant « Appliquer » ; ce qui est modifié survit à un rechargement.
import { $, el, ecrit, pose, cache, classe, inerte, actif, radios, coche } from '../outils.js';
import { etat, change, retientBrouillon, contexte, remetATraiter } from '../etat.js';
import { COTE, bloque, deCote, deNom, mots, placeDe, aiguillage, sorte } from '../regles.js';
import { lienModule } from '../url.js';
import { commande, dire, ditIci, renomme, simule, lanceEssai, finEssai, essaiDe } from '../ordres.js';
import { annonce } from './annonce.js';
import { demandeRetrait, demandeWifi, demandeMaj } from './fenetres.js';

const volet = $('volet'), corps = $('volet-corps'), pied = $('volet-pied'), onglets = [...volet.querySelectorAll('.onglets a')];
const PASSETEMPS = [5, 10, 15, 20, 30, 45, 60, 90, 120, 180, 300, 600];
const CHAMPS = { detecteur: ['sensor2', 'sensor2Branch'], sequence: ['entry', 'before', 'after', 'returnHome', 'timeoutS'] };
const saisie = m => ({ ...m.config, ...m.brouillon });
let ouvert = '', courant = null, peint = () => {};

function modifie(champs) {
  const m = courant; if (!m?.config) return;
  for (const [k, v] of Object.entries(champs)) if (m.config[k] === v) delete m.brouillon[k]; else m.brouillon[k] = v;
  retientBrouillon(m); change();
}
const bouton = (texte, f, genre = 'btn trait') => { const b = el('button', { type: 'button', class: genre, text: texte }); b.addEventListener('click', f); return b; };
const ligne = (nom, commande, large) => el('div', { class: 'ligne' + (large ? ' large' : '') }, el('span', { text: nom }), commande);

// ───────────── second détecteur : on touche la voie, là où il est posé ─────────────
function detecteur() {
  const plan = $('t-plan').content.firstElementChild.cloneNode(true), places = [...plan.querySelectorAll('[role=radio]')], note = el('p', { class: 'note', text: 'Sur les deux voies.' });
  radios(plan, places, b => {
    const v = b.dataset.place;
    if (courant?.config) modifie(v.startsWith('zone-') ? { sensor2: 'zone', sensor2Branch: v.slice(5) } : { sensor2: v, sensor2Branch: v === placeDe(courant.config) ? courant.config.sensor2Branch : 'any' });
  });
  corps.replaceChildren(plan, note);
  return m => { const p = placeDe(saisie(m)); coche(places, places.find(b => b.dataset.place === p)); cache(note, p !== 'zone'); };
}

// ───────────── séquence automatique ─────────────
function sequence() {
  const departs = ['left', 'right', 'any'].map(v => el('button', { type: 'button', role: 'radio', 'data-v': v, text: COTE[v] || 'Les deux' })), choix = el('div', { class: 'choix', role: 'radiogroup', 'aria-label': 'Départ' }, ...departs);
  radios(choix, departs, b => modifie({ entry: b.dataset.v }));
  const pas = (nom, champ, suivant) => {
    const o = el('output'), [moins, plus] = [-1, 1].map(d => { const b = el('button', { type: 'button', 'aria-label': `${nom}, ${d < 0 ? 'moins' : 'plus'}`, text: d < 0 ? '−' : '+' }); b.addEventListener('click', () => { if (actif(b)) modifie({ [champ]: suivant(saisie(courant)[champ], d) }); }); return b; });
    return { racine: el('div', { class: 'pas', role: 'group', 'aria-label': nom }, moins, o, plus), peint(v, texte) { ecrit(o, texte); inerte(moins, suivant(v, -1) === v); inerte(plus, suivant(v, 1) === v); } };
  };
  const entre = (bas, haut) => (v, d) => Math.max(bas, Math.min(haut, v + d));
  const avant = pas('Passages avant', 'before', entre(1, 9)), apres = pas('Passages après', 'after', entre(0, 9)), delai = pas('Attente maximale', 'timeoutS', (v, d) => (d > 0 ? PASSETEMPS.find(n => n > v) : PASSETEMPS.findLast(n => n < v)) ?? v);
  const retour = el('button', { type: 'button', class: 'bascule', role: 'switch', 'aria-label': 'Retour au départ' }, el('i')), jusque = el('em', { text: 'Jusqu’au détecteur 2' }), manu = el('p', { class: 'note', text: 'Ne sert qu’en AUTO.' });
  retour.addEventListener('click', () => { if (actif(retour)) modifie({ returnHome: !saisie(courant).returnHome }); });
  const apresLigne = ligne('Passages après', apres.racine); apresLigne.append(jusque);
  corps.replaceChildren(manu, ligne('Départ', choix, true), ligne('Passages avant', avant.racine), apresLigne, ligne('Retour au départ', retour), ligne('Attente maximale', delai.racine));
  return m => {
    const c = saisie(m), sortie = c.sensor2 === 'release', rentre = c.after > 0 || sortie;
    cache(manu, m.config.mode === 'auto'); coche(departs, departs.find(b => b.dataset.v === c.entry));
    avant.peint(c.before, String(c.before)); apres.peint(c.after, String(c.after)); delai.peint(c.timeoutS, `${c.timeoutS} s`);
    cache(jusque, !sortie); cache(apres.racine, sortie);
    pose(retour, 'aria-checked', String(!!c.returnHome && rentre)); inerte(retour, !rentre);
  };
}

// ───────────── test : l'ESP32 nu seulement, la carte du produit n'a pas cet ordre ─────────────
function test() {
  const appuie = (raison, f) => e => { const m = courant, non = raison(); if (non) return dire(m, non, 'test', 3000); f(m, e.currentTarget); };
  let lu = null;
  const simple = () => bloque(lu, 'voie') || (essaiDe(courant) ? 'Un test est en cours' : '');
  const suite = () => bloque(lu, 'voie') || (!lu.auto ? 'Passe en AUTO d’abord' : lu.mauvaisCote ? `Mets la table sur ${COTE[lu.c.entry]} d’abord` : lu.attendLibre ? 'Confirme d’abord que la voie est libre' : lu.genre !== 'pret' ? 'Quand le train sera passé' : '');
  const un = bouton('Détecteur 1', appuie(simple, (m, b) => simule(m, 1, { ou: 'test', bouton: b }))), deux = bouton('Détecteur 2', appuie(simple, (m, b) => simule(m, 2, { ou: 'test', bouton: b })));
  const seq = bouton('Séquence', () => (essaiDe(courant) ? finEssai() : appuie(suite, m => lanceEssai(m))({ currentTarget: seq })), 'btn'), dit = el('p', { class: 'note', role: 'status' });
  corps.replaceChildren(el('div', { class: 'actionne' }, un, deux, seq), dit);
  return (m, e) => {
    lu = e;
    cache(deux, !m.config || m.config.sensor2 === 'off'); inerte(un, !!simple()); inerte(deux, !!simple());
    const encours = essaiDe(m); ecrit(seq, encours ? 'Arrêter le test' : 'Séquence'); inerte(seq, !encours && !!suite());
    ecrit(dit, ditIci(m, 'test') || (encours || !suite() ? mots(m, contexte()) : `${mots(m, contexte())}. Séquence : ${suite().toLowerCase().replace('auto', 'AUTO').replace('left', 'LEFT').replace('right', 'RIGHT')}.`));
  };
}

// ───────────── le module lui-même ─────────────
function module(m0) {
  const champ = el('input', { class: 'champ', maxlength: '32', autocomplete: 'off', id: 'nouveau-nom' }), erreur = el('p', { class: 'erreur', role: 'alert', hidden: true });
  let touche = false;
  champ.value = m0.titre; champ.addEventListener('input', () => { touche = true; peut(); change(); });
  const nomme = async () => {
    const m = courant; if (!actif(enregistre)) return !m.status && dit('Quand il sera revenu');
    inerte(enregistre, true);
    const non = await renomme(m, champ.value.trim());
    if (non) dit(non); else { touche = false; cache(erreur, true); annonce('Enregistré'); }
    change();
  }, dit = t => { ecrit(erreur, t); cache(erreur, false); };
  const enregistre = bouton('Enregistrer', nomme), peut = () => inerte(enregistre, !touche || champ.value.trim() === courant.nom || !courant.status || etat.perdu);   // tout de suite : Entrée peut suivre la dernière lettre
  champ.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); nomme(); } });
  const wifi = bouton('Changer de Wi-Fi', () => (bloque(vu, 'wifi') ? dire(courant, bloque(vu, 'wifi'), 'panneau') : demandeWifi(courant)));
  const wifiHors = el('div', { class: 'aide' }, el('p', { text: 'Appuie 5 à 10 secondes sur le bouton du module, puis choisis son Wi-Fi.' }), el('a', { class: 'btn trait', href: '#/ajouter', text: 'Choisir son Wi-Fi' }));
  const maj = ligne('Mise à jour', bouton('Installer', () => demandeMaj(courant))), cote = ligne('Laissé de côté', bouton('Remettre à traiter', () => remetATraiter(courant.id)));
  const doc = sorte(m0).doc && ligne('Documentation', el('a', { class: 'btn trait', href: sorte(m0).doc, target: '_blank', rel: 'noopener', text: 'Ouvrir' })); if (doc) doc.classList.add('doc-ligne');   // déjà dans l'en-tête du module, sauf quand il est étroit
  const lWifi = ligne('Wi-Fi', wifi, true); lWifi.append(wifiHors);
  let vu = null;
  corps.replaceChildren(...[
    el('div', { class: 'ligne large pleine' }, el('div', { class: 'renomme' }, el('label', { for: 'nouveau-nom', text: 'Nom' }), el('div', {}, champ, enregistre), erreur)),
    cote, lWifi, maj, doc, ligne('Retirer ce module', bouton('Retirer', () => demandeRetrait(courant))), el('div', { class: 'ligne' }, el('span', { text: 'Identifiant' }), el('span', { class: 'identifiant', text: m0.id })),
  ].filter(Boolean));
  return (m, e) => {
    vu = e;
    if (!touche && document.activeElement !== champ && champ.value !== m.titre) champ.value = m.titre;
    peut();
    cache(cote, !deCote(m, contexte())); cache(wifi, e.genre === 'hors'); cache(wifiHors, e.genre !== 'hors'); inerte(wifi, !!bloque(e, 'wifi'));
    cache(maj, !(etat.programme && e.enLigne && e.maj === null && m.status.fw && etat.programme !== m.status.fw));
  };
}

const SECTION = { detecteur, sequence, test, module };

$('annule').addEventListener('click', () => { const m = courant; if (!m || !actif($('annule'))) return; m.brouillon = {}; retientBrouillon(m); change(); });
$('applique').addEventListener('click', async () => {
  const m = courant, b = $('applique'), non = pourquoi(); if (!m) return;
  if (non) return dire(m, non, 'pied', 3000);
  const envoye = { ...m.brouillon }; if (!Object.keys(envoye).length) return;
  const r = await commande(m, { cmd: 'set_config', ...envoye }, { ou: 'pied', cle: 'reglage', bouton: b });
  if (!r.ok) return;
  Object.assign(m.config, envoye); for (const k in envoye) if (m.brouillon[k] === envoye[k]) delete m.brouillon[k];
  retientBrouillon(m); dire(m, 'Enregistré', 'pied', 2000);
});
let etatLu = null;
const pourquoi = () => bloque(etatLu, 'reglage');

// Quels onglets ce module a, et lequel l'adresse peut ouvrir.
export const aSection = (m, s) => (s === 'test' ? aiguillage(m) && m.hw === 'devkit' : s === 'module' || aiguillage(m));

export function dessineReglages(m, e, section) {
  courant = m; etatLu = e;
  cache(volet, !section);
  if (!section) { ouvert = ''; peint = () => {}; return; }
  for (const a of onglets) { const s = a.dataset.s; a.href = lienModule(m.id, s); cache(a, !aSection(m, s)); pose(a, 'aria-current', s === section ? 'true' : null); pose(a, 'data-modifie', !!CHAMPS[s]?.some(k => k in m.brouillon)); pose(a, 'aria-label', a.hasAttribute('data-modifie') ? `${a.textContent}, modifié` : null); }
  $('volet-ferme').href = lienModule(m.id);
  // au téléphone, les réglages couvrent l'en-tête du module : leur titre dit lequel on règle, et comment il va
  const titre = 'Réglages ' + deNom(m.titre), dit = ditIci(m, 'panneau');
  ecrit($('volet-titre'), titre); pose(volet, 'aria-label', titre); ecrit($('volet-etat'), dit || (e.genre === 'perdu' ? 'Serveur injoignable' : mots(m, contexte()))); classe($('volet-etat'), 'dit', !!dit);
  const reglage = !!CHAMPS[section], sans = reglage && !m.config, cle = [m.id, section, sans].join();
  if (cle !== ouvert) {
    ouvert = cle; corps.scrollTop = 0;
    if (sans) { corps.replaceChildren(el('p', { class: 'note', text: 'Les réglages seront là quand le module sera revenu.' })); peint = () => {}; } else peint = SECTION[section](m);
  }
  peint(m, e);
  cache(pied, !reglage || sans);
  const change_ = Object.keys(m.brouillon).length > 0, envoi = m.envoi?.cle === 'reglage';
  inerte($('annule'), !change_ || envoi); inerte($('applique'), !change_ || envoi || !!pourquoi());
  ecrit($('volet-dit'), ditIci(m, 'pied') || (envoi ? 'Envoi…' : change_ ? pourquoi() : ''));
}
