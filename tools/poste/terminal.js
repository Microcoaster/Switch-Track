// Le terminal de configuration, derrière la porte du boîtier : une zone de couleur par groupe. Deux rubriques, nommées dans LIBELLES : la séquence (comment l'aiguillage se comporte)
// et le module (son nom, son Wi-Fi, sa mise à jour). Les mêmes réglages, gardes et ordres que le volet du poste (vues/reglages.js) :
// les règles viennent de regles.js, les ordres de ordres.js, les fenêtres (code, Wi-Fi) de vues/fenetres.js.
// Rien ne part avant APPLIQUER ; le brouillon survit à un rechargement.
import { $, el, ecrit, pose, cache, classe, inerte, actif, radios, coche } from './outils.js';
import { etat, change, retientBrouillon, remetATraiter } from './etat.js';
import { COTE, aiguillage, bloque, deCote, lis, mots, placeDe, regle, sorte } from './regles.js';
import { lisAdresse, lienModule } from './url.js';
import { commande, dire, ditIci, renomme, simule, lanceEssai, finEssai, essaiDe } from './ordres.js';
import { affiche, notif } from './afficheur.js';
import { demandeRetrait, demandeWifi, demandeMaj } from './vues/fenetres.js';

const t = id => $('t-' + id), ligne = id => $('l-' + id);
// Les mots écrits sur les deux plaquettes et sur la zone bleue : pour les changer, c'est ici, et seulement ici.
const LIBELLES = { reglages: 'SÉQUENCE', module: 'MODULE', lien: 'SERVEUR' };
for (const e of document.querySelectorAll('[data-libelle]')) e.textContent = LIBELLES[e.dataset.libelle];

const OU = 'reglages', PASSETEMPS = [5, 10, 15, 20, 30, 45, 60, 90, 120, 180, 300, 600];
let courant = null, lu = null, nomTouche = false;

const refus = texte => courant && dire(courant, texte, OU, 3000);
const saisie = m => ({ ...m.config, ...m.brouillon });
const modifie = champs => {
  const m = courant; if (!m?.config) return;
  for (const [k, v] of Object.entries(champs)) if (m.config[k] === v) delete m.brouillon[k]; else m.brouillon[k] = v;
  retientBrouillon(m); change();
};
// Un train de passage n'empêche pas de préparer un réglage, seulement de l'appliquer. Un arrêt ou une absence bloque tout.
const fige = () => (!lu ? 'Hors ligne' : bloque(lu, 'voie') || bloque(lu, 'mode'));
const siLibre = f => (...a) => { const n = fige(); n ? refus(n) : f(...a); };

// ───────────── les deux rubriques ─────────────
const faces = [...t('faces').children];
const rubrique = m => (m && !aiguillage(m) ? 'liaison' : lisAdresse(location).section === 'module' ? 'liaison' : 'conduite');
radios(t('faces'), faces, b => {
  const f = b.dataset.v;
  if (!courant || f === rubrique(courant)) return;
  if (!aiguillage(courant)) return refus('Rien à régler');
  finEssai();
  history.replaceState(history.state, '', location.pathname + location.search + lienModule(courant.id, f === 'liaison' ? 'module' : 'sequence'));
  pose($('zones'), 'data-vers', f);   // les zones arrivent du côté de la touche
  change();
});

// ───────────── le second détecteur ─────────────
const places = [...t('places').querySelectorAll('[role=radio]')];
radios(t('places'), places, siLibre(b => {
  const v = b.dataset.place;
  modifie(v.startsWith('zone-') ? { sensor2: 'zone', sensor2Branch: v.slice(5) } : { sensor2: v, sensor2Branch: v === placeDe(courant.config) ? courant.config.sensor2Branch : 'any' });
}));

// ───────────── la séquence ─────────────
const departs = [...t('entry').children];
// Un ancien réglage peut encore dire « any », les deux côtés : aucun repère n'est allumé, le bouton reste au milieu,
// et rien ne change tant qu'un côté n'est pas choisi.
radios(t('entry'), departs, siLibre(b => modifie({ entry: b.dataset.v })));
t('entry-bouton').addEventListener('click', siLibre(() => { const i = departs.findIndex(b => b.dataset.v === saisie(courant).entry); modifie({ entry: departs[(i + 1) % 2].dataset.v }); }));
const rentre = c => c.after > 0 || c.sensor2 === 'release';
t('returnHome').addEventListener('click', siLibre(() => { const c = saisie(courant); if (rentre(c)) modifie({ returnHome: !c.returnHome }); else refus('Aucun passage après'); }));

const entre = (bas, haut) => (v, d) => Math.max(bas, Math.min(haut, v + d));
function nombre(champ, nom, suivant, unite = '') {
  const r = t(champ), [moins, o, plus] = r.children;
  pose(r, 'aria-label', nom);
  for (const [b, d, mot] of [[moins, -1, 'moins'], [plus, 1, 'plus']]) { pose(b, 'aria-label', `${nom}, ${mot}`); b.addEventListener('click', siLibre(() => modifie({ [champ]: suivant(saisie(courant)[champ], d) }))); }
  return (v, bloquee, texte) => {
    const vide = v === undefined;
    ecrit(o, texte || (vide ? '–' : v + unite)); classe(r, 'bloque', bloquee); classe(r, 'mot', !!texte);
    for (const [b, d] of [[moins, -1], [plus, 1]]) { cache(b, !!texte); inerte(b, bloquee || vide); b.disabled = !bloquee && !vide && suivant(v, d) === v; }
  };
}
const avant = nombre('before', 'Passages avant', entre(1, 9)), apres = nombre('after', 'Passages après', entre(0, 9));
const delai = nombre('timeoutS', 'Attente maximale', (v, d) => (d > 0 ? PASSETEMPS.find(n => n > v) : PASSETEMPS.findLast(n => n < v)) ?? v, ' s');

// ───────────── annuler, appliquer ─────────────
const change_ = m => Object.keys(m.brouillon).length > 0;
t('annule').addEventListener('click', () => { const m = courant; if (!m || !actif(t('annule'))) return; m.brouillon = {}; retientBrouillon(m); change(); });
t('applique').addEventListener('click', async () => {
  const m = courant, b = t('applique'); if (!m || !lu) return;
  const non = bloque(lu, 'reglage'); if (non) return refus(non);
  const envoye = { ...m.brouillon }; if (!Object.keys(envoye).length || m.envoi) return;
  const r = await commande(m, { cmd: 'set_config', ...envoye }, { ou: OU, cle: 'reglage', bouton: b });
  if (!r.ok) return;
  Object.assign(m.config, envoye); for (const k in envoye) if (m.brouillon[k] === envoye[k]) delete m.brouillon[k];
  retientBrouillon(m); dire(m, 'Enregistré', OU, 2000);
});

// ───────────── le nom ─────────────
const nom = t('nom'), enregistre = t('enregistre');
const peutNommer = () => inerte(enregistre, !courant || !nomTouche || nom.value.trim() === courant.nom || !courant.status || etat.perdu);
async function nomme() {
  const m = courant; if (!m) return;
  if (!actif(enregistre)) return !m.status && refus('Quand il sera revenu');
  inerte(enregistre, true);
  const non = await renomme(m, nom.value.trim());
  if (non) dire(m, non, OU, 4000); else { nomTouche = false; dire(m, 'Enregistré', OU, 2000); }
  change();
}
nom.addEventListener('input', () => { nomTouche = true; peutNommer(); });
nom.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); nomme(); } });
enregistre.addEventListener('click', nomme);

// ───────────── le module : un appui ouvre la fenêtre, c'est elle qui demande confirmation ou le code ─────────────
const hors = () => lu?.genre === 'hors', majPrete = m => !!(etat.programme && m.status?.fw && etat.programme !== m.status.fw);
const nonWifi = () => (hors() ? '' : bloque(lu, 'wifi') || bloque(lu, 'voie')), nonRetire = () => (hors() ? '' : bloque(lu, 'voie')), nonMaj = () => bloque(lu, 'voie');
// Hors ligne, le Wi-Fi du module se choisit par Bluetooth, sur la page d'ajout.
function wifiHors() {
  const f = $('fenetre'), non = el('button', { type: 'button', class: 'btn trait', text: 'Annuler' }), oui = el('button', { type: 'button', class: 'btn', text: 'Choisir' });
  non.addEventListener('click', () => f.close());
  oui.addEventListener('click', () => { location.href = './' + (lisAdresse(location).demo ? '?demo=1' : '') + '#/ajouter'; });
  f.replaceChildren(el('h2', { id: 'fenetre-titre', text: 'Changer de Wi-Fi' }), el('p', { text: 'Appuie 5 à 10 secondes sur le bouton du module, puis choisis son Wi-Fi.' }), el('div', { class: 'actions' }, non, oui));
  f.showModal(); non.focus();
}
for (const [id, raison, fait] of [['wifi', nonWifi, () => (hors() ? wifiHors() : demandeWifi(courant))], ['retire', nonRetire, () => demandeRetrait(courant)], ['maj', nonMaj, () => (majPrete(courant) ? demandeMaj(courant) : dire(courant, 'À jour', OU, 2000))]])
  t(id).addEventListener('click', () => { if (!lu) return; const non = raison(); non ? refus(non) : fait(); });
t('cote').addEventListener('click', () => courant && remetATraiter(courant.id));

// ───────────── le test : le module reçoit les passages comme si un train était là ─────────────
const nonSimple = () => bloque(lu, 'voie') || (essaiDe(courant) ? 'Un test est en cours' : ''), sans2 = () => !courant.config || courant.config.sensor2 === 'off';
const nonSuite = () => bloque(lu, 'voie') || (!lu.auto ? 'Passe en AUTO d’abord' : lu.mauvaisCote ? `Mets la table sur ${COTE[lu.c.entry]} d’abord` : lu.attendLibre ? 'Confirme d’abord que la voie est libre' : lu.genre !== 'pret' ? 'Quand le train sera passé' : '');
for (const n of [1, 2]) { const b = t('sim' + n); b.addEventListener('click', () => { if (!lu) return; const non = nonSimple() || (n === 2 && sans2() ? 'Pas de détecteur 2' : ''); non ? refus(non) : simule(courant, n, { ou: OU, bouton: b }); }); }
t('essai').addEventListener('click', () => { if (!lu) return; if (essaiDe(courant)) return finEssai(); const non = nonSuite(); non ? refus(non) : lanceEssai(courant); });

export function quitteTerminal() { finEssai(); nomTouche = false; }   // un test ne continue pas porte fermée

// ───────────── le dessin ─────────────
const simple = texte => (/^(Hors ligne|Pas encore vu)/.test(texte) ? 'Hors ligne' : texte);
const touche = (id, { on = false, bloquee = false, envoi = false, attend = false } = {}) => { const b = t(id); classe(b, 'eteint', bloquee); classe(b, 'on', on && !bloquee); classe(b, 'lent', attend && !bloquee); classe(b, 'envoi', envoi); inerte(b, bloquee); };
const neuf = (e, oui) => pose(e, 'data-neuf', oui);

export function dessineTerminal(m, x) {
  if (courant !== m) nomTouche = false;
  courant = m;
  const e = lu = lis(m, x), r = x.perdu ? null : regle(m, x), dit = notif(e) || ditIci(m, OU) || ditIci(m, 'panneau'), type = sorte(m).nom, estVoie = aiguillage(m), attente = change_(m), envoi = m.envoi?.cle === 'reglage';
  const face = rubrique(m), arret = e.arret || e.nonConfirme;
  pose($('terminal'), 'data-rubrique', face); pose($('terminal'), 'data-ton', !e.enLigne ? 'hors' : arret ? 'arret' : null);
  for (const c of $('terminal').querySelectorAll('[data-face]')) cache(c, c.dataset.face !== face);
  coche(faces, faces.find(b => b.dataset.v === face)); neuf(faces[0], attente && face === 'liaison'); inerte(faces[0], !estVoie);
  ecrit(t('titre'), type); ecrit(t('nomme'), m.nom || m.titre);
  // Arrêté, tout est bloqué ici : l'écran dit où réarmer.
  affiche(t('dit'), dit || (envoi ? 'Envoi…' : x.perdu ? 'Serveur injoignable' : e.arret ? 'Arrêt d’urgence, réarme devant' : face === 'conduite' && attente && e.genre === 'pret' ? 'À appliquer' : face === 'liaison' && e.enLigne && !arret && e.maj === null ? 'En ligne' : simple(mots(m, x, r))),
    dit ? '' : x.perdu || arret ? 'arret' : !e.enLigne ? 'hors' : '');

  peins(m.config ? saisie(m) : {}, m, !!fige());
  const nonReglage = bloque(e, 'reglage');
  touche('annule', { on: attente && !envoi, bloquee: !attente || envoi }); classe(t('annule'), 'eteint', false);
  touche('applique', { attend: attente && !envoi && !nonReglage, bloquee: !attente || envoi || !!nonReglage, envoi }); classe(t('applique'), 'eteint', !!nonReglage);

  pose(t('fil'), 'data-lie', String(e.enLigne)); ecrit(t('numero'), m.id);
  if (!nomTouche && document.activeElement !== nom && nom.value !== (m.nom || m.titre)) nom.value = m.nom || m.titre;
  nom.disabled = !m.status || etat.perdu; peutNommer();
  // Wi-Fi : allumé, le module y est relié ; il clignote quand le module n'y est plus, et l'appui sert à le refaire. Bloqué, il reste allumé, en veilleuse.
  const sansWifi = hors(), nonW = !!nonWifi(); touche('wifi', { attend: sansWifi, bloquee: nonW });
  if (e.enLigne) { classe(t('wifi'), 'on', true); classe(t('wifi'), 'eteint', false); } classe(t('wifi'), 'faible', e.enLigne && nonW);
  ecrit($('e-wifi'), sansWifi ? 'REFAIRE' : 'CHANGER'); pose(t('wifi'), 'aria-label', sansWifi ? 'Hors ligne, refaire le Wi-Fi' : 'Connecté, changer de Wi-Fi');
  // Mise à jour : allumé, le module est à jour ; il clignote quand il y en a une à installer.
  const prete = majPrete(m), majOk = e.enLigne && !arret && e.maj === null;
  touche('maj', { on: majOk && !prete, attend: majOk && prete, bloquee: !majOk || (prete && !!nonMaj()), envoi: e.maj !== null });
  ecrit($('e-maj'), !e.enLigne ? '–' : prete ? 'INSTALLER' : 'À JOUR'); pose(t('maj'), 'aria-label', !e.enLigne ? 'Mise à jour' : prete ? 'Installer la mise à jour' : 'À jour');
  touche('retire', { bloquee: !!nonRetire() });
  cache($('z-cote'), !deCote(m, x)); touche('cote', { on: true });

  const encours = essaiDe(m), charge = c => m.envoi?.cle === c;
  cache($('z-test'), !(estVoie && m.hw === 'devkit'));
  touche('sim1', { bloquee: !!nonSimple(), envoi: charge('sim1') }); touche('sim2', { bloquee: !!nonSimple() || sans2(), envoi: charge('sim2') });
  touche('essai', { on: encours, bloquee: !encours && !!nonSuite() }); pose(t('essai'), 'aria-label', encours ? 'Arrêter le test' : 'Tester la séquence'); ecrit($('e-essai'), encours ? 'ARRÊTER' : 'SÉQUENCE'); pose(t('essai'), 'aria-pressed', String(!!encours));
}

// Ce que montrent les commandes : la valeur choisie. Un point ambre dit qu'elle n'est pas encore dans le module.
function peins(c, m, bloquee) {
  const b = m.brouillon || {}, touchee = k => k in b, p = m.config ? placeDe(c) : null, change2 = touchee('sensor2') || touchee('sensor2Branch');
  coche(places, places.find(k => k.dataset.place === p));
  for (const k of places) { const ici = k.dataset.place === p || (p === 'zone' && k.dataset.place.startsWith('zone-')); classe(k, 'on', ici && !change2); classe(k, 'lent', ici && change2); classe(k, 'eteint', bloquee); inerte(k, bloquee); }
  neuf($('z-detecteur'), change2);
  coche(departs, departs.find(k => k.dataset.v === c.entry));
  const peutRentrer = !!m.config && rentre(c);
  for (const k of departs) inerte(k, bloquee);
  pose(t('entry-bouton'), 'data-v', c.entry || 'any'); inerte(t('entry-bouton'), bloquee);
  pose(t('returnHome'), 'aria-checked', String(!!c.returnHome && peutRentrer)); inerte(t('returnHome'), bloquee || !peutRentrer);
  avant(c.before, bloquee); apres(c.after, bloquee, c.sensor2 === 'release' && 'DÉT. 2'); delai(c.timeoutS, bloquee);
  for (const k of ['entry', 'before', 'after', 'returnHome', 'timeoutS']) neuf(ligne(k), touchee(k));
}
