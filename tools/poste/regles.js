// Ce que le poste conclut de l'état des modules : ce qui demande un geste, pourquoi,
// et la phrase du haut. Que des fonctions pures, sans page ni réseau : regles.test.js les essaie.
//
// Un module `m` : { id, titre, status, state, config, suivi, ... } (voir etat.js).
// Un contexte `x` : { t, perdu, lance, recus, depuis, cote, vus }
//   t       heure du serveur, en ms ; figée quand le serveur est perdu
//   lance   heure de lancement du serveur
//   depuis  temps écoulé depuis le dernier signe du serveur, en ms
//   cote    { id: heure de la coupure } : modules laissés de côté
//   vus     { 'id:abandon': heure } : points déjà compris

export const COTE = { left: 'LEFT', right: 'RIGHT' };
export const TYPES = { ST: { type: 'switch-track', nom: 'Switch Track', doc: 'https://github.com/Microcoaster/Switch-Track#readme' } };
// une clé venue d'un module ne doit jamais tomber sur « constructor » ou « toString »
export const dans = (table, cle) => (Object.hasOwn(table, cle) ? table[cle] : undefined);

export const sorte = m => dans(TYPES, m.id.slice(3, 5)) || { type: m.status?.type || '', nom: String(m.status?.name || 'Module') };
export const aiguillage = m => sorte(m).type === 'switch-track';

const HORS_MS = 10000, RETOUR_MS = 30000, MUET_MS = 60000, INSTALLE_MS = 3000;

// espace insécable : « 3 min » ne se coupe pas en fin de ligne
export function duree(ms) {
  const s = Math.max(0, Math.round(ms / 1000));
  if (s < 60) return `${s}\u00a0s`;
  if (s < 3600) return `${Math.floor(s / 60)}\u00a0min`;
  if (s < 86400) return `${Math.floor(s / 3600)}\u00a0h`;
  const j = Math.floor(s / 86400);
  return j > 1 ? `${j}\u00a0jours` : '1\u00a0jour';
}
const pluriel = (n, un, des) => (n > 1 ? des : un);

// Pour ce qui reste longtemps à l'écran : pas de secondes, la phrase ne change pas de longueur sans cesse.
const dureeCalme = ms => (ms < 60000 ? 'moins d’une\u00a0minute' : duree(ms));
// « de Gare », « d’Atelier »
export const deNom = nom => (/^[aeiouœæ]/i.test(nom.normalize('NFD')) ? 'd’' : 'de ') + nom;

// ───────────── un module, en clair ─────────────
// Le premier genre vrai l'emporte.
export function lis(m, x) {
  const s = m.state || {}, c = m.config || {}, enLigne = !x.perdu && !!m.status?.online, arret = !!s.stopped, maj = m.maj ?? null;
  const position = dans(COTE, s.position) ? s.position : 'unknown', bouge = enLigne && !arret && !!s.moving, cible = bouge && dans(COTE, s.target) ? s.target : null;
  const seq = enLigne && !arret ? s.sequence || (s.lock === 'sequence' ? {} : null) : null, train = enLigne && (!!s.train || !!s.inside || s.lock === 'train');
  const nonConfirme = enLigne && !arret && !!m.arret?.echec;
  const genre = x.perdu ? 'perdu' : !enLigne ? 'hors' : nonConfirme ? 'nonconfirme' : arret ? 'arret' : maj !== null ? 'maj' : bouge ? 'bouge' : position === 'unknown' ? 'inconnu' : seq ? 'sequence' : train ? 'train' : 'pret';
  const auto = c.mode === 'auto', actif = enLigne && !arret && !nonConfirme && maj === null;
  // après un réarmement, en AUTO : le prochain passage ne lancera pas de séquence, sauf si VOIE LIBRE lève cette attente
  const attendLibre = actif && !!s.waitingFirstPass;
  const mauvaisCote = actif && auto && !!dans(COTE, c.entry) && position !== 'unknown' && c.entry !== position && !bouge && !seq && !train;
  const retenu = actif && (attendLibre || !!seq || train || (!!s.lock && s.lock !== 'none' && s.lock !== 'stopped'));
  return { m, s, c, genre, enLigne, arret, nonConfirme, position, bouge, cible, seq, train, auto, actif, attendLibre, mauvaisCote, retenu, maj, occupe: bouge || !!seq || train };
}

// Pourquoi une commande ne répond pas. Vide : elle répond.
export function bloque(e, quoi) {
  const { genre } = e;
  if (genre === 'perdu') return 'Serveur injoignable';
  if (genre === 'hors') return 'Hors ligne';
  if (genre === 'maj') return 'Mise à jour en cours';
  if (quoi === 'mode') return e.m.config ? '' : 'Réglages pas encore reçus';
  if (genre === 'nonconfirme') return 'Arrêt non confirmé';
  if (genre === 'arret') return 'Réarme d’abord';
  if (quoi === 'libre') return e.retenu ? '' : 'La voie est déjà libre';
  if (quoi === 'reglage') return !e.m.config ? 'Réglages pas encore reçus' : e.occupe ? 'Quand le train sera passé' : '';
  return '';
}

// ───────────── refus ─────────────
const REFUS = {
  train: 'Un train est sur le switch', sequence: 'Séquence en cours', moving: 'La table bouge déjà', stopped: 'Réarme d’abord',
  busy: 'Le module est occupé', updating: 'Mise à jour en cours', wifi: 'Il n’a pas pu rejoindre ce réseau. Il est revenu à l’ancien.',
  bad_config: 'Réglage refusé par le module', valeur: 'Réglage refusé par le module', ordre: 'Réglage refusé par le module',
  unknown_command: 'Ce module ne sait pas faire ça', bad_position: 'Ce module ne sait pas faire ça', bad_request: 'Ce module ne sait pas faire ça',
  code: 'Ce n’est pas le bon code. Vérifie l’étiquette.', hors_ligne: 'Hors ligne', inconnu: 'Hors ligne',
  en_ligne: 'Il vient de revenir en ligne. Recommence avec son code.', debit: 'Trop vite, recommence dans une seconde',
  bloque: 'Trop d’essais. Attends cinq minutes.', local: 'À faire depuis le PC du serveur', simulation: 'Ce module n’a pas de test',
  nom: 'Nom trop long', programme: 'Aucune mise à jour prête', reseau: 'Serveur injoignable', muet: 'Pas de réponse', attente: 'Un ordre est déjà parti',
};
export const motDuRefus = raison => dans(REFUS, raison) || 'Le serveur a refusé. Réessaie.';

// ───────────── hors ligne ─────────────
const jamaisVu = m => !m.status;
// Laissé de côté : vrai pour cette coupure-là, ou tant qu'il n'est pas revenu depuis le lancement du serveur.
export function deCote(m, x) {
  if (m.status?.online || !Object.hasOwn(x.cote || {}, m.id)) return false;
  return jamaisVu(m) || x.cote[m.id] === (m.suivi?.liaison ?? 'jamais');
}
const enRoute = (m, x) => (!!m.wifi && x.t < m.wifi) || (m.maj ?? null) !== null;   // il change de Wi-Fi, ou il redémarre après une mise à jour
function absent(m, x) {   // une entrée « hors ligne » est due
  if (m.status?.online || deCote(m, x) || enRoute(m, x)) return false;
  if (jamaisVu(m)) return x.t - (x.lance || 0) > RETOUR_MS;
  return x.t - (m.suivi?.liaison || 0) >= (m.state?.stopped || m.arret ? 0 : HORS_MS);
}
// Absent depuis trop peu de temps pour s'en plaindre, mais on ne peut pas dire « prêt ».
export const seRelie = (m, x) => !m.status?.online && !deCote(m, x) && !absent(m, x);

// ───────────── « À traiter » ─────────────
const REARME = { genre: 'tenir', fait: 'rearme', texte: 'Maintenir pour réarmer' };
const LIBERE = { genre: 'tenir', fait: 'libere', texte: 'VOIE LIBRE', libre: true };
const voie = (position, lent = false) => ({ genre: 'lampe', fait: 'voie', position, lent });
const ABSENT = [
  { genre: 'btn', fait: 'cote', texte: 'Laisser de côté' },
  { genre: 'nu', fait: 'retire', texte: 'Retirer' },
  { genre: 'lien', href: '#/ajouter', texte: 'Refaire son Wi-Fi' },
];

const motOrdre = o => (o.cmd === 'set_config' ? 'N’a pas répondu à ton réglage.' : `N’a pas répondu à ton ordre : ${{ release_stop: 'réarmer', reset_sequence: 'VOIE LIBRE', sim_pass: 'test' }[o.cmd] || dans(COTE, o.position) || 'commande'}.`);

// Ce qui demande un geste sur ce module, ou null. Une seule réponse : la première règle vraie.
export function regle(m, x) {
  const e = lis(m, { ...x, perdu: false }), { s, c, actif, position } = e, v = m.suivi || {}, vus = x.vus || {}, { t } = x;
  const r = (rang, niveau, dit, actions, depuis = 0) => ({ id: m.id, rang, niveau, dit, actions, depuis });

  if (e.nonConfirme) return r(1, 1, 'L’arrêt n’est pas confirmé. Coupe l’alimentation du module.', [{ genre: 'btn', fait: 'stop', texte: 'Renvoyer l’arrêt', appui: true }]);

  if (e.enLigne && e.arret) {
    const suite = s.train ? ' Un train est encore sur le switch.' : position === 'unknown' ? ' La table s’est arrêtée en route.' : '';
    return r(2, 1, 'Arrêt d’urgence enclenché.' + suite, [REARME], v.arret);
  }

  // Le seuil tient compte de clearMs : sinon, avec une attente courte, chaque train normal ferait une alerte.
  if (actif && (s.train || s.inside)) {
    const seuil = Math.max(c.timeoutS || 30, Math.ceil((c.clearMs || 0) / 1000) + 5), depuis = Math.max(v.train || t, v.passage || 0), age = t - depuis;
    if (age > seuil * 1000) return r(3, 2, (s.inside ? `Un train est entré il y a ${duree(age)} et n’est pas ressorti.` : `Le détecteur voit un train depuis ${duree(age)}.`) + (e.seq ? ' VOIE LIBRE arrêtera la séquence.' : ''), [LIBERE], depuis);
  }

  if (actif && !e.bouge && position === 'unknown' && m.state && aiguillage(m)) return r(4, 2, 'La position de la table est inconnue. Choisis une voie pour la remettre en place.', [voie('left', true), voie('right', true)], v.voie);

  if (e.enLigne && m.muet && t - m.muet.t < MUET_MS) return r(5, 2, motOrdre(m.muet.ordre), [{ genre: 'btn', fait: 'renvoie', texte: 'Réessayer' }, { genre: 'nu', fait: 'ignore', texte: 'Ignorer' }], m.muet.t);

  if (absent(m, x)) {
    if (jamaisVu(m)) return r(7, 2, 'Pas vu depuis le lancement du serveur. Vérifie son alimentation.', ABSENT);
    return r(6, 2, `Ne répond plus depuis ${dureeCalme(t - (v.liaison || t))}. Vérifie son alimentation.` + (s.stopped ? ' Son arrêt d’urgence reste enclenché.' : ''), ABSENT, v.liaison);
  }

  if (e.attendLibre) return r(8, 2, s.train ? 'Un train est sur le switch. Laisse-le sortir, puis confirme que la voie est vide.' : 'Réarmé en AUTO : le prochain train ne lancera pas la séquence. Si la voie est vide, confirme-le.', [LIBERE], v.attente);

  const abandon = actif && e.auto && v.abandon > (v.voie || 0) && !e.seq;
  if (e.mauvaisCote && t - (v.voie || 0) > INSTALLE_MS) {
    const ici = COTE[position], la = COTE[c.entry];
    return r(9, 2, abandon ? `Aucun train vu en ${c.timeoutS ?? 30}\u00a0s : la séquence s’est arrêtée et la table est restée sur ${ici}.` : `En AUTO, la séquence part de ${la} mais la table est sur ${ici} : elle ne démarrera pas.`, [voie(c.entry)], v.voie);
  }
  if (abandon && !e.mauvaisCote && vus[m.id + ':abandon'] !== v.abandon) return r(10, 3, `Séquence abandonnée : aucun train vu en ${c.timeoutS ?? 30}\u00a0s.`, [{ genre: 'btn', fait: 'compris', quoi: 'abandon', texte: 'Compris' }], v.abandon);

  if (actif && c.sensor2 === 'direction' && v.detecteur2 && vus[m.id + ':detecteur2'] !== v.detecteur2) {
    return r(11, 3, 'Un des deux détecteurs n’a pas vu le dernier train.', [{ genre: 'lien', plein: true, href: `#/${m.id}/detecteur`, texte: 'Voir le réglage' }, { genre: 'nu', fait: 'compris', quoi: 'detecteur2', texte: 'Compris' }], v.detecteur2);
  }
  return null;
}

const parNom = (a, b) => a.localeCompare(b, 'fr', { numeric: true, sensitivity: 'base' });
const parGravite = (a, b) => a.niveau - b.niveau || a.rang - b.rang || (a.depuis || 0) - (b.depuis || 0) || parNom(a.nom, b.nom);

// La file : une entrée par module, sauf deux regroupements. Jamais filtrée : un filtre ne doit pas cacher un arrêt.
export function file(modules, x) {
  if (x.perdu) return [{ cle: 'serveur', ids: [], rang: 0, niveau: 1, nom: 'Serveur', perdu: true, dit: 'La page a perdu le serveur : aucune commande n’est sûre de passer. Coupe l’alimentation si un train est en danger.', actions: [{ genre: 'btn', fait: 'relie', texte: 'Réessayer' }] }];
  const ms = [...modules], entrees = ms.map(m => { const r = regle(m, x); return r && { ...r, cle: m.id, ids: [m.id], nom: m.titre }; }).filter(Boolean).sort(parGravite);
  const regroupe = (choisis, groupe) => {
    if (choisis.length < groupe.des) return;
    const i = entrees.indexOf(choisis[0]);
    entrees[i] = { ...choisis[0], ...groupe, ids: choisis.map(r => r.id), membres: choisis, depuis: choisis[0].depuis };
    for (const r of choisis.slice(1)) entrees.splice(entrees.indexOf(r), 1);
  };
  const arretes = entrees.filter(r => r.rang === 2), absents = entrees.filter(r => r.rang === 6 || r.rang === 7);
  const enLigne = ms.filter(m => m.status?.online).length;
  regroupe(arretes, { des: 2, cle: 'g-arret', nom: arretes.length === enLigne ? 'Tout le circuit' : 'Arrêts', dit: `Arrêt d’urgence sur ${arretes.length} modules.`, actions: [{ ...REARME, texte: 'Maintenir pour tout réarmer' }], suite: [{ ...REARME, texte: 'Réarmer' }] });
  regroupe(absents, { des: 3, cle: 'g-hors', nom: 'Hors ligne', dit: `${absents.length} modules ne répondent plus. Vérifie leur alimentation.`, actions: [{ genre: 'btn', fait: 'cote', texte: 'Tout laisser de côté' }], suite: ABSENT.slice(0, 2).map(a => ({ ...a, genre: 'nu' })) });
  return entrees;
}

// ───────────── l'état en quelques mots ─────────────
const motEtape = q => {
  const passage = q.needed ? `passage ${q.seen || 0} sur ${q.needed}` : '';
  return q.waiting === 'release' ? 'attend le détecteur 2' : dans({ counting: passage, leaving: passage, clearing: 'le train dégage', homing: 'le train dégage', switching: 'changement de voie', returning: 'retour' }, q.stage) || '';
};
export function mots(m, x, r = regle(m, x)) {
  const e = lis(m, { ...x, perdu: false }), q = e.seq || {};
  if (e.genre === 'hors') {
    if (m.wifi && x.t < m.wifi) return 'Change de Wi-Fi…';
    if (e.maj !== null) return 'Mise à jour, il redémarre…';
    if (deCote(m, x)) return 'Hors ligne, de côté';
    if (r?.rang === 7) return 'Pas encore vu';
    if (!r) return 'Se relie…';
    const ms = x.t - (m.suivi?.liaison || x.t);
    return ms < 60000 ? 'Hors ligne' : `Hors ligne depuis ${duree(ms)}`;
  }
  if (r?.rang === 5) return 'N’a pas répondu';
  switch (e.genre) {
    case 'nonconfirme': return 'Arrêt non confirmé';
    case 'arret': return 'Arrêt d’urgence';
    case 'maj': return `Mise à jour ${e.maj} %`;
    case 'bouge': return e.cible ? 'Vers ' + COTE[e.cible] : 'En mouvement';
    case 'inconnu': return 'Position inconnue';
  }
  if (r?.rang === 3) return 'Train bloqué';
  if (r?.rang === 8) return 'Attend la voie libre';
  if (e.genre === 'sequence') return ['Séquence', motEtape(q)].filter(Boolean).join(', ');
  if (e.genre === 'train') return 'Train détecté';
  return { 9: 'Mauvais départ', 10: 'Séquence abandonnée', 11: 'Détecteur muet' }[r?.rang] || 'Prêt';
}

// Le petit écran de la séquence : l'étape en cours, ou ce qu'elle attend pour partir.
export function motsSequence(m, x, r = regle(m, x)) {
  const e = lis(m, { ...x, perdu: false }), { c } = e, etape = e.seq && ['sequence', 'bouge'].includes(e.genre) ? motEtape(e.seq) || 'en cours' : '';
  if (etape && r?.rang !== 3 && r?.rang !== 5) return etape[0].toUpperCase() + etape.slice(1);
  if (e.genre !== 'pret' || r || !m.config) return mots(m, x, r);
  if (!e.auto) return 'En pause, mode MANU';
  return dans(COTE, c.entry) ? `Attend un train sur ${COTE[c.entry]}` : 'Attend un train';
}

// La séquence, étape par étape. Au repos en AUTO, c'est le programme ; pendant, on voit où en est le train.
const ETAPES = { counting: 0, clearing: 0, switching: 1, leaving: 2, homing: 2, returning: 3 };
export function etapes(e) {
  const { c } = e, q = e.seq || {}, i = dans(ETAPES, q.stage) ?? -1, sortie = c.sensor2 === 'release', apres = c.after > 0 || sortie;
  if (!e.auto || !e.actif) return [];
  const degage = q.stage === 'clearing' || q.stage === 'homing', vus = (etape, n) => (i > etape ? n : i === etape ? Math.min(n, degage ? n : q.seen || 0) : 0);
  return [
    { nom: 'Avant', n: c.before, vus: vus(0, c.before) }, { nom: 'Changement' },
    ...(apres ? [sortie ? { nom: 'Détecteur 2' } : { nom: 'Après', n: c.after, vus: vus(2, c.after) }] : []),
    ...(apres && c.returnHome ? [{ nom: 'Retour' }] : []),
  ].map((b, j) => ({ ...b, etat: j === i ? 'ici' : j < i ? 'fait' : degage && j === i + 1 ? 'suivant' : '' }));
}

// Où est posé le second détecteur, d'après les réglages.
export const placeDe = c => (c.sensor2 === 'zone' ? (dans(COTE, c.sensor2Branch) ? 'zone-' + c.sensor2Branch : 'zone') : c.sensor2 || 'off');

// ───────────── la phrase du haut ─────────────
export function situation(modules, x, entrees = file(modules, x)) {
  const ms = [...modules], r = (n, ton, phrase, sous = '', plus = {}) => ({ n, ton, phrase, sous, ...plus });
  if (!x.recus && !x.perdu) return r(1, 'attente', 'Connexion au circuit…');
  if (x.perdu) return r(2, 'perdu', 'Serveur injoignable', x.recus ? `Dernier état connu il y a ${duree(x.depuis || 0)}.` : 'Aucun état reçu.', { titre: 'Serveur injoignable' });
  const lus = ms.map(m => lis(m, x)), enLigne = lus.filter(e => e.enLigne), hors = ms.filter(m => !m.status?.online);
  const arretes = enLigne.filter(e => e.arret), douteux = enLigne.filter(e => e.nonConfirme), noms = l => l.map(m => m.titre).join(', ');
  if (enLigne.some(e => e.m.arret && !e.m.arret.echec && !e.arret)) return r(3, 'arret', 'Arrêt en cours…', '', { titre: 'Arrêt en cours' });
  if (douteux.length) return r(4, 'arret', 'Arrêt non confirmé', `Coupe l’alimentation : ${noms(douteux.map(e => e.m))}.`, { doute: true, titre: 'Arrêt non confirmé' });
  if (arretes.length && arretes.length === enLigne.length) {
    const n = arretes.length;
    return r(5, 'arret', 'Arrêt d’urgence', `${n} ${pluriel(n, 'module arrêté', 'modules arrêtés')}.` + (hors.length ? ` Pas ${pluriel(hors.length, 'commandé', 'commandés')} : ${noms(hors)}, hors ligne.` : ''), { titre: 'Arrêt d’urgence' });
  }
  const nombre = entrees.reduce((n, a) => n + a.ids.length, 0);
  if (arretes.length) {
    const n = arretes.length, reste = nombre - n;
    return r(6, 'arret', n === 1 ? `${arretes[0].m.titre} est à l’arrêt` : `${n} modules à l’arrêt`, reste ? `${reste} ${pluriel(reste, 'autre module t’attend', 'autres modules t’attendent')}.` : '', { titre: 'Module à l’arrêt' });
  }
  if (!ms.length) return r(7, 'calme', 'Aucun module');
  const arrivent = ms.filter(m => seRelie(m, x));
  if (!enLigne.length) return arrivent.length === ms.length ? r(8, 'attente', 'Les modules arrivent…') : r(8, 'attend', 'Aucun module en ligne');
  const bloquants = entrees.filter(a => a.niveau < 3);
  if (nombre === 1 && bloquants.length) return r(9, 'attend', `${entrees[0].nom} t’attend`);
  if (bloquants.length) return r(10, 'attend', `${nombre} modules t’attendent`);
  // un module manque depuis quelques secondes : ce n'est pas encore un problème, mais « Tout est prêt » serait faux
  if (arrivent.length) return r(14, 'attente', arrivent.length === 1 ? `${arrivent[0].titre} se relie…` : `${arrivent.length} modules se relient…`);
  if (nombre) return r(11, 'calme', `${nombre} ${pluriel(nombre, 'point', 'points')} à vérifier`, 'Le reste est prêt.');
  if (lus.some(e => e.occupe)) return r(12, 'calme', 'Ça roule', 'Rien à traiter.');
  const cote = hors.length;
  return r(13, 'calme', 'Tout est prêt', `${enLigne.length} ${pluriel(enLigne.length, 'module', 'modules')} en ligne${cote ? `, ${cote} de côté` : ''}.`);
}

export function titreDePage(sit, entrees, ouvert) {
  const n = entrees.reduce((k, a) => k + a.ids.length, 0);
  return [sit.titre || ouvert || (n ? `${n} à traiter` : ''), 'MicroCoaster'].filter(Boolean).join(' · ');
}

// ───────────── la liste : filtre, recherche, tri ─────────────
const simple = t => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
export const GARDE = {
  tous: () => true, traiter: (m, x) => !!regle(m, x), ligne: m => !!m.status?.online, hors: m => !m.status?.online, auto: m => m.config?.mode === 'auto',
};
export function trouve(m, q) {
  const ou = simple(`${m.titre} ${sorte(m).nom} ${m.id}`);
  return simple(q).split(/\s+/).filter(Boolean).every(mot => ou.includes(mot));
}
export function trie(modules, tri, x) {
  const ms = [...modules], nom = (a, b) => parNom(a.titre, b.titre) || (a.id < b.id ? -1 : 1);
  if (tri === 'activite') { const vu = m => Math.max(m.suivi?.passage || 0, m.suivi?.voie || 0); return ms.sort((a, b) => vu(b) - vu(a) || nom(a, b)); }
  if (tri === 'gravite') {
    const r = new Map(ms.map(m => [m, { ...regle(m, x), nom: m.titre }]));
    return ms.sort((a, b) => { const p = r.get(a), q = r.get(b); return !p.niveau || !q.niveau ? (q.niveau ? 1 : 0) - (p.niveau ? 1 : 0) || nom(a, b) : parGravite(p, q); });
  }
  return ms.sort(nom);
}
