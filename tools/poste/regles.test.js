// Essais des règles d'affichage, sans page ni serveur :
//   node tools/poste/regles.test.js
import assert from 'node:assert/strict';
import { lis, deNom, regle, file, situation, mots, motsSequence, etapes, bloque, trie, trouve, duree, deCote, titreDePage, GARDE } from './regles.js';
import { lisAdresse, ecrisAdresse } from './url.js';

const T = 1_800_000_000_000, S = 1000;
const CONFIG = { mode: 'manual', entry: 'right', before: 1, after: 1, returnHome: true, clearMs: 2000, minGapMs: 400, timeoutS: 30, sensor2: 'off', pairMs: 1000, sensor2Branch: 'any' };
let n = 0;
function module(titre, { state = {}, config = {}, suivi = {}, online = true, ...plus } = {}) {
  return { id: 'MC-ST-' + (++n).toString(16).toUpperCase().padStart(6, '0'), titre, status: { online, hw: 'devkit' }, maj: null, arret: null, muet: null, wifi: 0,
    state: { position: 'left', moving: false, train: false, lock: 'none', stopped: false, trainCount: 0, ...state }, config: { ...CONFIG, ...config }, suivi: { liaison: T - 600 * S, voie: T - 600 * S, ...suivi }, ...plus };
}
const x = (plus = {}) => ({ t: T, perdu: false, recus: true, lance: T - 3600 * S, depuis: 0, cote: {}, vus: {}, ...plus });
const dit = (m, plus) => regle(m, x(plus));

let faits = 0;
function essai(nom, f) { try { f(); faits++; console.log('OK    ' + nom); } catch (e) { console.error('ECHEC ' + nom + '\n' + e.message); process.exitCode = 1; } }

// ---------- une règle, un essai ----------
essai('module au repos : rien', () => { const m = module('Gare'); assert.equal(dit(m), null); assert.equal(mots(m, x()), 'Prêt'); });
essai('0. serveur perdu : remplace toute la file', () => {
  const f = file([module('Gare', { state: { stopped: true } }), module('Spike', { online: false })], x({ perdu: true }));
  assert.equal(f.length, 1); assert.equal(f[0].rang, 0); assert.equal(f[0].niveau, 1); assert.equal(f[0].actions[0].fait, 'relie');
});
essai('1. arrêt non confirmé', () => {
  const r = dit(module('Gare', { arret: { echec: true } }));
  assert.equal(r.rang, 1); assert.equal(r.niveau, 1); assert.equal(r.dit, 'L’arrêt n’est pas confirmé. Coupe l’alimentation du module.'); assert.equal(r.actions[0].fait, 'stop');
  assert.equal(dit(module('Gare', { arret: { echec: false } })), null, 'arrêt encore en cours : pas d’entrée');
});
essai('2. arrêt d’urgence, avec ou sans train, table en route', () => {
  assert.equal(dit(module('Gare', { state: { stopped: true } })).dit, 'Arrêt d’urgence enclenché.');
  assert.equal(dit(module('Gare', { state: { stopped: true, train: true } })).dit, 'Arrêt d’urgence enclenché. Un train est encore sur le switch.');
  assert.equal(dit(module('Gare', { state: { stopped: true, position: 'unknown' } })).dit, 'Arrêt d’urgence enclenché. La table s’est arrêtée en route.');
});
essai('3. train bloqué : seuil, dernier passage, clearMs', () => {
  const bloqueDepuis = (s, config = {}, plus = {}) => module('Spike', { state: { train: true }, config, suivi: { train: T - s * S, ...plus } });
  assert.equal(dit(bloqueDepuis(29)), null);
  assert.equal(dit(bloqueDepuis(45)).dit, 'Le détecteur voit un train depuis 45\u00a0s.');
  assert.equal(dit(bloqueDepuis(45, {}, { passage: T - 5 * S })), null, 'des trains qui s’enchaînent ne sont pas un train bloqué');
  assert.equal(dit(bloqueDepuis(18, { timeoutS: 5, clearMs: 15000 })), null, 'clearMs long : un train normal n’alerte pas');
  assert.equal(dit(module('Spike', { state: { train: true, inside: true }, suivi: { train: T - 48 * S } })).dit, 'Un train est entré il y a 48\u00a0s et n’est pas ressorti.');
  assert.match(dit(module('Spike', { state: { train: true, sequence: { stage: 'counting' } }, suivi: { train: T - 48 * S } })).dit, /VOIE LIBRE arrêtera la séquence\.$/);
});
essai('4. position inconnue, mais pas pendant un mouvement', () => {
  const r = dit(module('Gare', { state: { position: 'unknown' } }));
  assert.equal(r.rang, 4); assert.deepEqual(r.actions.map(a => a.position), ['left', 'right']);
  assert.equal(dit(module('Gare', { state: { position: 'unknown', moving: true, target: 'left' } })), null);
});
essai('5. ordre sans réponse, pendant une minute', () => {
  const muet = { ordre: { cmd: 'set_position', position: 'right' }, t: T - 3 * S };
  assert.equal(dit(module('Quai', { muet })).dit, 'N’a pas répondu à ton ordre : RIGHT.');
  assert.equal(dit(module('Quai', { muet: { ...muet, ordre: { cmd: 'set_config', before: 2 } } })).dit, 'N’a pas répondu à ton réglage.');
  assert.equal(dit(module('Quai', { muet: { ...muet, t: T - 61 * S } })), null);
});
essai('6. hors ligne : dix secondes de grâce, aucune pendant un arrêt', () => {
  const m = (s, plus) => module('Atelier', { online: false, suivi: { liaison: T - s * S }, ...plus });
  assert.equal(dit(m(9)), null); assert.equal(mots(m(9), x()), 'Se relie…');
  assert.equal(dit(m(190)).dit, 'Ne répond plus depuis 3\u00a0min. Vérifie son alimentation.');
  assert.equal(dit(m(1, { state: { stopped: true } })).dit, 'Ne répond plus depuis moins d’une\u00a0minute. Vérifie son alimentation. Son arrêt d’urgence reste enclenché.');
  assert.equal(dit(m(49)).dit, dit(m(51)).dit, 'pas de secondes : la phrase ne saute pas'); assert.equal(mots(m(49), x()), 'Hors ligne'); assert.equal(mots(m(190), x()), 'Hors ligne depuis 3\u00a0min');
  assert.equal(dit(m(30, { wifi: T + 10 * S })), null, 'il change de Wi-Fi');
  assert.equal(dit(m(30, { maj: 100 })), null, 'il redémarre après une mise à jour');
});
essai('6. laissé de côté : pour cette coupure seulement', () => {
  const m = module('Atelier', { online: false, suivi: { liaison: T - 90 * S } });
  assert.equal(dit(m, { cote: { [m.id]: T - 90 * S } }), null); assert.equal(mots(m, x({ cote: { [m.id]: T - 90 * S } })), 'Hors ligne, de côté');
  assert.equal(dit(m, { cote: { [m.id]: T - 900 * S } }).rang, 6, 'revenu entre-temps : nouvelle coupure');
  const jamais = module('Atelier', { online: false }); jamais.status = null; jamais.suivi = {};
  assert.equal(deCote(jamais, x({ cote: { [jamais.id]: T - 900 * S } })), true, 'le serveur a redémarré, le module dort toujours');
});
essai('7. pas vu depuis le lancement : trente secondes pour revenir', () => {
  const m = module('Atelier'); m.status = null; m.state = null; m.config = null; m.suivi = {};
  assert.equal(dit(m, { lance: T - 29 * S }), null); assert.equal(dit(m, { lance: T - 31 * S }).rang, 7); assert.equal(mots(m, x()), 'Pas encore vu');
});
essai('8. attend la voie libre', () => {
  const m = train => module('Quai B', { state: { waitingFirstPass: true, train }, config: { mode: 'auto', entry: 'left' }, suivi: { train: T - S } });
  assert.match(dit(m(false)).dit, /^Réarmé en AUTO/); assert.match(dit(m(true)).dit, /^Un train est sur le switch/); assert.equal(dit(m(false)).actions[0].fait, 'libere');
});
essai('9. table du mauvais côté en AUTO', () => {
  const m = (suivi, config = {}) => module('Retour', { config: { mode: 'auto', entry: 'right', ...config }, suivi });
  assert.equal(dit(m({})).dit, 'En AUTO, la séquence part de RIGHT mais la table est sur LEFT : elle ne démarrera pas.');
  assert.equal(dit(m({})).actions[0].position, 'right');
  assert.equal(dit(m({ voie: T - 60 * S, abandon: T - 30 * S })).dit, 'Aucun train vu en 30\u00a0s : la séquence s’est arrêtée et la table est restée sur LEFT.');
  assert.equal(dit(m({ voie: T - 2 * S })), null, 'la table vient d’arriver'); assert.equal(dit(m({}, { mode: 'manual' })), null); assert.equal(dit(m({}, { entry: 'any' })), null);
});
essai('10. séquence abandonnée, jusqu’à « Compris »', () => {
  const m = module('Top hat', { config: { mode: 'auto', entry: 'left' }, suivi: { abandon: T - 5 * S } });
  assert.equal(dit(m).rang, 10); assert.equal(dit(m).niveau, 3);
  assert.equal(dit(m, { vus: { [m.id + ':abandon']: T - 5 * S } }), null); assert.equal(dit(m, { vus: { [m.id + ':abandon']: T - 500 * S } }).rang, 10, 'un autre abandon');
});
essai('11. détecteur muet', () => {
  const m = module('Top hat', { config: { sensor2: 'direction' }, suivi: { detecteur2: T - 5 * S } });
  assert.equal(dit(m).rang, 11); assert.equal(dit(m).actions[0].href, `#/${m.id}/detecteur`); assert.equal(dit(m, { vus: { [m.id + ':detecteur2']: T - 5 * S } }), null);
  assert.equal(dit(module('Top hat', { suivi: { detecteur2: T } })), null, 'plus de second détecteur : sans objet');
});

// ---------- la file ----------
essai('une seule entrée par module, la plus grave d’abord', () => {
  const m = module('Gare', { state: { stopped: true, position: 'unknown', waitingFirstPass: true } });
  assert.equal(file([m], x()).length, 1);
  const f = file([module('A', { config: { sensor2: 'direction' }, suivi: { detecteur2: T } }), module('B', { state: { position: 'unknown' } }), m], x());
  assert.deepEqual(f.map(a => a.nom), ['Gare', 'B', 'A']);
});
essai('à rang égal : la plus ancienne, puis le nom', () => {
  const a = (nom, s) => module(nom, { online: false, suivi: { liaison: T - s * S } });
  assert.deepEqual(file([a('Zoé', 20), a('Ana', 20), module('Vieux'), a('Bob', 90)].slice(0, 2), x()).map(e => e.nom), ['Ana', 'Zoé']);
  assert.deepEqual(file([a('Ana', 20), a('Bob', 90)], x()).map(e => e.nom), ['Bob', 'Ana']);
});
essai('regroupements : deux arrêts, trois absents', () => {
  const stop = nom => module(nom, { state: { stopped: true } }), hors = nom => module(nom, { online: false });
  const f = file([stop('A'), stop('B'), hors('C'), hors('D'), hors('E')], x());
  assert.deepEqual(f.map(e => e.cle), ['g-arret', 'g-hors']); assert.equal(f[0].dit, 'Arrêt d’urgence sur 2 modules.'); assert.equal(f[1].ids.length, 3);
  assert.deepEqual(file([stop('A'), hors('C'), hors('D')], x()).map(e => e.ids.length), [1, 1, 1]);
  assert.ok(!file([module('A', { state: { waitingFirstPass: true }, config: { mode: 'auto', entry: 'left' } }), module('B', { state: { waitingFirstPass: true }, config: { mode: 'auto', entry: 'left' } })], x()).some(e => e.membres), 'VOIE LIBRE n’est jamais groupée');
});

// ---------- la phrase ----------
const phrase = (ms, plus) => { const s = situation(ms, x(plus)); return [s.n, s.phrase, s.sous]; };
essai('phrase : avant toute réponse, serveur perdu', () => {
  assert.deepEqual(phrase([], { recus: false }), [1, 'Connexion au circuit…', '']);
  assert.deepEqual(phrase([module('A')], { perdu: true, depuis: 20 * S }), [2, 'Serveur injoignable', 'Dernier état connu il y a 20\u00a0s.']);
  assert.deepEqual(phrase([], { perdu: true, recus: false }), [2, 'Serveur injoignable', 'Aucun état reçu.']);
});
essai('phrase : arrêts', () => {
  const stop = nom => module(nom, { state: { stopped: true } });
  assert.equal(phrase([module('Gare', { arret: { echec: false } })])[1], 'Arrêt en cours…');
  assert.deepEqual(phrase([module('Gare', { arret: { echec: true } }), stop('B')]), [4, 'Arrêt non confirmé', 'Coupe l’alimentation : Gare.']);
  assert.deepEqual(phrase([stop('A'), stop('B'), module('Spike', { online: false })]), [5, 'Arrêt d’urgence', '2 modules arrêtés. Pas commandé : Spike, hors ligne.']);
  assert.deepEqual(phrase([stop('Gare'), module('B'), module('C', { state: { position: 'unknown' } })]), [6, 'Gare est à l’arrêt', '1 autre module t’attend.']);
  assert.deepEqual(phrase([stop('A'), stop('B'), module('C')]), [6, '2 modules à l’arrêt', '']);
});
essai('phrase : ce qui attend', () => {
  const inconnu = nom => module(nom, { state: { position: 'unknown' } }), verif = module('V', { config: { sensor2: 'direction' }, suivi: { detecteur2: T } });
  assert.deepEqual(phrase([]), [7, 'Aucun module', '']);
  assert.equal(phrase([module('A', { online: false })])[1], 'Aucun module en ligne');
  assert.equal(phrase([inconnu('Quai B'), module('C')])[1], 'Quai B t’attend');
  assert.equal(phrase([inconnu('A'), verif, module('C')])[1], '2 modules t’attendent');
  assert.deepEqual(phrase([verif, module('C')]), [11, '1 point à vérifier', 'Le reste est prêt.']);
  assert.equal(phrase([module('A'), ...['B', 'C', 'D'].map(k => module(k, { online: false }))])[1], '3 modules t’attendent', 'un groupe compte tous ses modules');
});
essai('phrase : calme', () => {
  const eteint = module('Z', { online: false });
  assert.deepEqual(phrase([module('A')]), [13, 'Tout est prêt', '1 module en ligne.']);
  assert.deepEqual(phrase([module('A'), module('B'), eteint], { cote: { [eteint.id]: eteint.suivi.liaison } }), [13, 'Tout est prêt', '2 modules en ligne, 1 de côté.']);
  assert.equal(phrase([module('A', { state: { moving: true, target: 'right' } })])[1], 'Ça roule');
  assert.equal(phrase([module('A'), module('Gare', { online: false, suivi: { liaison: T - 3 * S } })])[1], 'Gare se relie…', 'jamais « prêt » quand un module manque');
});
essai('titre de la page', () => {
  const m = [module('A', { state: { position: 'unknown' } }), module('B')], f = file(m, x()), s = situation(m, x(), f);
  assert.equal(titreDePage(s, f), '1 à traiter · MicroCoaster'); assert.equal(titreDePage(s, f, 'Gare'), 'Gare · MicroCoaster');
  const a = [module('A', { state: { stopped: true } })]; assert.equal(titreDePage(situation(a, x()), file(a, x()), 'Gare'), 'Arrêt d’urgence · MicroCoaster');
});

// ---------- commandes, séquence, liste ----------
essai('commandes bloquées, avec leur raison', () => {
  const e = (plus, k) => lis(module('A', plus), x(k));
  assert.equal(bloque(e({}), 'voie'), ''); assert.equal(bloque(e({}), 'libre'), 'La voie est déjà libre'); assert.equal(bloque(e({ state: { train: true, lock: 'train' } }), 'libre'), '');
  assert.equal(bloque(e({ state: { stopped: true } }), 'voie'), 'Réarme d’abord'); assert.equal(bloque(e({ state: { stopped: true } }), 'mode'), '', 'MANU / AUTO reste actif pendant l’arrêt');
  assert.equal(bloque(e({ online: false }), 'mode'), 'Hors ligne'); assert.equal(bloque(e({}, { perdu: true }), 'voie'), 'Serveur injoignable'); assert.equal(bloque(e({ state: { train: true } }), 'reglage'), 'Quand le train sera passé');
  assert.equal(bloque(e({ state: { train: true } }), 'voie'), '', 'le module juge, pas la page');
});
essai('étapes de la séquence', () => {
  const e = seq => etapes(lis(module('A', { config: { mode: 'auto', after: 2 }, state: seq ? { lock: 'sequence', sequence: seq } : {} }), x()));
  assert.deepEqual(e(null).map(b => b.nom), ['Avant', 'Changement', 'Après', 'Retour']);
  const b = e({ stage: 'leaving', seen: 1, needed: 2 }); assert.deepEqual(b.map(k => k.etat), ['fait', 'fait', 'ici', '']); assert.equal(b[2].vus, 1);
  assert.deepEqual(etapes(lis(module('A', { config: { mode: 'auto', sensor2: 'release' } }), x())).map(k => k.nom), ['Avant', 'Changement', 'Détecteur 2', 'Retour']); assert.deepEqual(etapes(lis(module('A'), x())), []);
});
essai('le petit écran de la séquence', () => {
  const dit = (config, state = {}, plus = {}) => motsSequence(module('A', { config, state, ...plus }), x()), auto = { mode: 'auto', entry: 'left' }, seq = (sequence, plus = {}) => ({ lock: 'sequence', sequence, ...plus });
  assert.equal(dit({}), 'En pause, mode MANU'); assert.equal(dit(auto), 'Attend un train sur LEFT'); assert.equal(dit({ ...auto, entry: 'any' }), 'Attend un train'); assert.equal(dit({ ...auto, entry: 'constructor' }), 'Attend un train');
  assert.equal(dit(auto, seq({ stage: 'counting', seen: 1, needed: 2 })), 'Passage 1 sur 2'); assert.equal(dit(auto, seq({ stage: 'switching' }, { moving: true, target: 'right' })), 'Changement de voie'); assert.equal(dit(auto, seq({})), 'En cours');
  assert.equal(dit(auto, seq({ stage: 'leaving', waiting: 'release' })), 'Attend le détecteur 2'); assert.equal(dit(auto, { stopped: true }), 'Arrêt d’urgence'); assert.equal(dit(auto, {}, { online: false }), mots(module('A', { online: false }), x()));
  assert.equal(mots(module('A', { config: auto, state: seq({ stage: 'homing' }) }), x()), 'Séquence, le train dégage'); assert.equal(mots(module('A', { config: auto, state: seq({}) }), x()), 'Séquence');
});
essai('filtres, recherche, tris', () => {
  const a = module('Top hat 10', { suivi: { voie: T - 5 * S } }), b = module('Top hat 2', { state: { position: 'unknown' } }), c = module('Écluse', { config: { mode: 'auto', entry: 'left' } }), tous = [a, b, c];
  assert.deepEqual(trie(tous, 'nom', x()).map(m => m.titre), ['Écluse', 'Top hat 2', 'Top hat 10']); assert.deepEqual(trie(tous, 'gravite', x()).map(m => m.titre), ['Top hat 2', 'Écluse', 'Top hat 10']); assert.equal(trie(tous, 'activite', x())[0], a);
  assert.ok(trouve(c, 'ecluse switch')); assert.ok(!trouve(c, 'ecluse gare')); assert.deepEqual(tous.filter(m => GARDE.traiter(m, x())), [b]); assert.deepEqual(tous.filter(m => GARDE.auto(m, x())), [c]);
});
essai('de Gare, d’Atelier', () => assert.deepEqual(['Gare', 'Atelier', 'Écluse', 'Top hat'].map(deNom), ['de Gare', 'd’Atelier', 'd’Écluse', 'de Top hat']));
essai('durées', () => assert.deepEqual([45, 60, 3599, 7200, 90000, 200000].map(s => duree(s * S)), ['45\u00a0s', '1\u00a0min', '59\u00a0min', '2\u00a0h', '1\u00a0jour', '2\u00a0jours']));
essai('adresse : aller et retour, valeurs inconnues', () => {
  const v = lisAdresse({ search: '?filtre=traiter&q=quai&tri=gravite&demo=1', hash: '#/MC-ST-06BE3C/sequence' });
  assert.equal(ecrisAdresse(v), '?filtre=traiter&q=quai&tri=gravite&demo=1#/MC-ST-06BE3C/sequence');
  assert.equal(ecrisAdresse(lisAdresse({ search: '?filtre=zzz&tri=1&cas=vide', hash: '#/n-importe/quoi' })), '#/'); assert.equal(ecrisAdresse(lisAdresse({ hash: '#/MC-ST-06BE3C/zzz' })), '#/MC-ST-06BE3C'); assert.equal(lisAdresse({ hash: '#/%zz' }).page, 'circuit');
});

console.log(`\n${faits} essais réussis${process.exitCode ? ', des échecs' : ''}`);
