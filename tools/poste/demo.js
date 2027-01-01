// ═══ DONNÉES FICTIVES ═══
// Dix modules inventés, chargés seulement avec ?demo=1. Ils répondent ici, dans la page :
// aucun ordre, aucune requête ne part vers le serveur. Même interface que liaison.js.
//
// ?demo=1&cas=…  prépare un écran précis, pour les captures :
//   calme, arret, horsligne, muet, vide, chargement, perdu

const CODE = '12345678';   // le code d'étiquette de tous les modules fictifs
const REGLAGES = { mode: 'manual', entry: 'right', before: 1, after: 1, returnHome: true, clearMs: 2000, minGapMs: 400, timeoutS: 30, sensor2: 'off', pairMs: 1000, sensor2Branch: 'any' };
const AUTO = { mode: 'auto' };
const autre = p => (p === 'left' ? 'right' : 'left');

// nom, réglages, état au départ, « depuis quand » en secondes avant l'ouverture, trains : { premier, tous } en secondes
const MODULES = [
  { nom: 'Switch 1', state: { position: 'unknown', stopped: true }, il_y_a: { arret: 25, voie: 25 } },
  { nom: 'Switch 2', hw: 'devkit', state: { position: 'left' } },
  { nom: 'Switch 3', config: { ...AUTO, entry: 'left', after: 2, sensor2: 'zone', sensor2Branch: 'left' }, state: { position: 'left', train: true, inside: true }, il_y_a: { train: 48, passage: 48 } },
  { nom: 'Switch 4', config: { ...AUTO, entry: 'left', after: 2 }, state: { position: 'left' }, trains: [2, 9, 15], boucle: 25 },
  { nom: 'Switch 5', horsLigne: 190, state: { position: 'right' } },
  { nom: 'Switch 6', config: AUTO, state: { position: 'right' }, attente: true, il_y_a: { attente: 40 } },
  { nom: 'Switch 7', hw: 'devkit', config: { ...AUTO, entry: 'any', after: 0 }, state: { position: 'left' }, trains: [6], boucle: 18 },
  { nom: 'Switch 8', config: { ...AUTO, entry: 'left', sensor2: 'release' }, state: { position: 'left' } },
  { nom: 'Switch 9', config: AUTO, state: { position: 'left' }, il_y_a: { voie: 120, abandon: 90 } },
  { nom: 'Switch 10', state: { position: 'right' }, trains: [12], boucle: 40 },
];

export function creeDemo(cas) {
  const T0 = Date.now(), modules = new Map();
  let rappels = null, numero = 0;
  if (cas !== 'vide') MODULES.forEach((d, i) => { const id = 'MC-ST-DE' + String(i + 1).padStart(4, '0'); modules.set(id, cree(id, d)); });
  if (cas === 'horsligne') for (const m of [...modules.values()].slice(0, 3)) { m.status = { online: false }; m.state.stopped = false; m.suivi.liaison = T0 - 240000; }

  function cree(id, d) {
    const calme = cas === 'calme' || cas === 'arret', depuis = Object.fromEntries(Object.entries(calme ? {} : d.il_y_a || {}).map(([k, s]) => [k, T0 - s * 1000]));
    const depart = d.config ? (['left', 'any'].includes(d.config.entry) ? 'left' : 'right') : d.state.position === 'right' ? 'right' : 'left';   // chacun à sa place : tout est calme
    const m = { id, nom: d.nom, d, minuteurs: new Set(), mouvement: null, numeroMouvement: null, attente: !calme && !!d.attente, muet: cas === 'muet' && d.nom === 'Switch 1',
      status: d.horsLigne && !calme ? { online: false } : { online: true, type: 'switch-track', name: 'Switch Track', fw: 'demo-1', hw: d.hw || 'v1.0r2' },
      config: { ...REGLAGES, ...d.config }, seq: null,
      state: { position: 'left', moving: false, train: false, trainCount: 4, stopped: false, ...(calme ? { position: depart } : d.state) },
      suivi: { liaison: T0 - (d.horsLigne && !calme ? d.horsLigne : 1800) * 1000, voie: T0 - 900000, ...depuis } };
    if (cas === 'arret') { m.state.stopped = true; m.suivi.arret = T0 - 4000; }
    if (cas === 'muet') { m.state.stopped = false; if (m.muet) m.state.position = 'left'; }
    return m;
  }

  // ───── ce que le vrai module publierait ─────
  const vue = m => { const s = m.state; return { ...s, lock: s.stopped ? 'stopped' : m.seq ? 'sequence' : s.train ? 'train' : 'none', ...(s.moving && { target: m.cible }), ...(m.seq && { sequence: { ...m.seq } }), ...(m.attente && m.config.mode === 'auto' && { waitingFirstPass: true }) }; };
  // « depuis quand », comme le serveur le retient (suis, dans serveur.js)
  function suis(m, sujet, c, t) {
    const s = m.suivi, depuis = (cle, vrai) => { if (!vrai) delete s[cle]; else s[cle] ??= t; }, avant = m.publie || {};
    if (sujet === 'status') s.liaison = t;
    if (sujet === 'state') { depuis('arret', c.stopped); depuis('train', c.train || c.inside); depuis('attente', c.waitingFirstPass); if (avant.position && c.position !== avant.position) s.voie = t; if (c.trainCount > avant.trainCount) s.passage = t; m.publie = c; }
    if (sujet === 'event') { if (c.event === 'sequence_timeout') s.abandon = t; if (c.event === 'sequence_started') delete s.abandon; if (c.event === 'sensor_missing') s.detecteur2 = t; if (c.event === 'train_pass' && c.direction) delete s.detecteur2; }
  }
  function dit(m, sujet, contenu) { const t = Date.now(); suis(m, sujet, contenu, t); rappels.message({ id: m.id, sujet, contenu, heure: t, suivi: { ...m.suivi } }); }
  const publie = m => dit(m, 'state', vue(m));
  const fait = (m, event, plus) => dit(m, 'event', { event, ...plus });
  const plusTard = (m, ms, f) => { const h = setTimeout(() => { m.minuteurs.delete(h); if (modules.get(m.id) === m) f(); }, ms); m.minuteurs.add(h); return h; };
  const annule = (m, h) => { clearTimeout(h); m.minuteurs.delete(h); };

  // ───── la table, les trains, la séquence ─────
  function bouge(m, cible, fini, num) {
    m.state.moving = true; m.cible = cible; m.numeroMouvement = num || null; publie(m);
    m.mouvement = plusTard(m, 1200, () => { m.mouvement = null; m.state.moving = false; m.state.position = cible; fini?.(); publie(m); });
  }
  function finSequence(m) { annule(m, m.garde); m.seq = null; }
  function attendTrain(m) { annule(m, m.garde); m.garde = plusTard(m, m.config.timeoutS * 1000, () => { finSequence(m); fait(m, 'sequence_timeout'); publie(m); }); }
  function change(m) {
    const { after, sensor2 } = m.config, sortie = sensor2 === 'release';
    m.seq.stage = 'switching';
    bouge(m, autre(m.state.position), () => { if (!after && !sortie) return finSequence(m); m.seq = { stage: 'leaving', phase: 'after', seen: 0, needed: sortie ? 1 : after, ...(sortie && { waiting: 'release' }) }; attendTrain(m); });
  }
  function rentre(m) { annule(m, m.garde); if (!m.config.returnHome) { finSequence(m); return publie(m); } m.seq = { stage: 'returning', phase: 'after', seen: 0, needed: 0 }; bouge(m, autre(m.state.position), () => finSequence(m)); }
  function passage(m, capteur = 1) {
    const { state: s, config: c } = m;
    if (!m.status.online) return;
    if (capteur === 2) { if (s.inside) { s.inside = false; publie(m); } if (m.seq?.waiting === 'release') { fait(m, 'train_released'); plusTard(m, 600, () => m.seq && rentre(m)); } return; }
    s.train = true; s.trainCount++; fait(m, 'train_pass');
    if (!s.stopped && c.mode === 'auto' && !s.moving && !m.attente) {
      if (!m.seq && (c.entry === 'any' || c.entry === s.position)) { m.seq = { stage: 'counting', phase: 'before', seen: 1, needed: c.before }; fait(m, 'sequence_started'); attendTrain(m); }
      else if (m.seq && ['counting', 'leaving'].includes(m.seq.stage) && !m.seq.waiting) { m.seq.seen++; attendTrain(m); }
      if (m.seq && !m.seq.waiting && m.seq.seen >= m.seq.needed) m.seq.stage = m.seq.phase === 'before' ? 'clearing' : 'homing';
    }
    publie(m); annule(m, m.degage);
    m.degage = plusTard(m, c.clearMs, () => { s.train = false; s.inside = false; m.attente = false; if (m.seq?.stage === 'clearing') change(m); else if (m.seq?.stage === 'homing') rentre(m); else publie(m); });
  }

  // ───── les ordres, avec les mêmes refus que le module ─────
  function ordre(m, o, num) {
    const { state: s } = m, ack = (status, reason) => dit(m, 'ack', { id: num, status, ...(reason && { reason }), position: s.position });
    if (m.muet) return;
    switch (o.cmd) {
      case 'stop':
        if (m.mouvement) { annule(m, m.mouvement); m.mouvement = null; s.moving = false; s.position = 'unknown'; if (m.numeroMouvement) dit(m, 'ack', { id: m.numeroMouvement, status: 'failed', reason: 'stopped', position: 'unknown' }); }
        finSequence(m); s.stopped = true; publie(m); return ack('done');
      case 'release_stop': if (s.stopped) { s.stopped = false; m.attente = true; publie(m); } return ack('done');
      case 'reset_sequence': finSequence(m); s.train = false; s.inside = false; m.attente = false; publie(m); return ack('done');
      case 'sim_pass': ack('done'); return passage(m, o.sensor);
      case 'set_config': {
        const { cmd, ...voulus } = o;
        if (s.stopped && Object.keys(voulus).join() !== 'mode') return ack('rejected', 'stopped');
        if (!s.stopped && (s.moving || s.train || m.seq)) return ack('rejected', 'busy');
        Object.assign(m.config, voulus); dit(m, 'config', { ...m.config }); publie(m); return ack('done');
      }
      case 'set_position': {
        const non = s.stopped ? 'stopped' : s.moving ? 'moving' : m.seq ? 'sequence' : s.position !== o.position && s.train ? 'train' : '';
        if (non) return ack('rejected', non);
        if (s.position === o.position) return ack('done');
        ack('accepted'); return bouge(m, o.position, () => plusTard(m, 0, () => dit(m, 'ack', { id: num, status: 'done', position: s.position })), num);
      }
    }
    ack('rejected', 'unknown_command');
  }
  const oublie = m => { for (const h of m.minuteurs) clearTimeout(h); modules.delete(m.id); rappels.message({ oublie: m.id }); };

  // ───── les routes du serveur, imitées ─────
  async function poste(chemin, corps) {
    await new Promise(f => setTimeout(f, 40));
    const oui = c => ({ ok: true, code: 200, corps: c }), non = (code, erreur) => ({ ok: false, code, corps: { erreur } });
    if (cas === 'perdu') throw new Error('serveur perdu (démonstration)');
    const m = modules.get(corps.id), num = `demo-${++numero}`, horsLigne = !m?.status.online;
    if (!m) return non(404, 'inconnu');
    const code = String(corps.code ?? '').replace(/\s/g, '');
    switch (chemin) {
      case '/ordre': if (horsLigne) return non(409, 'hors_ligne'); setTimeout(() => ordre(m, corps.ordre, num), 60); return oui({ id: num });
      case '/module/nom': m.nom = String(corps.nom || '').trim().slice(0, 32); dit(m, 'nom', { nom: m.nom }); return oui({ nom: m.nom });
      case '/module/retirer': if (!horsLigne) return non(409, 'en_ligne'); oublie(m); return oui({ retire: m.id });
      case '/oublier': if (code !== CODE) return non(403, 'code'); setTimeout(() => oublie(m), 900); return oui({ enLigne: !horsLigne, id: num });
      case '/module/wifi':
        if (horsLigne) return non(409, 'hors_ligne'); if (code !== CODE) return non(403, 'code');
        setTimeout(() => dit(m, 'ack', { id: num, status: 'accepted' }), 80); plusTard(m, 4000, () => dit(m, 'ack', { id: num, status: 'done' })); return oui({ id: num });
      case '/maj':
        if (horsLigne) return non(409, 'hors_ligne');
        setTimeout(() => dit(m, 'ack', { id: num, status: 'accepted' }), 80);
        for (let p = 1; p <= 10; p++) plusTard(m, 400 * p, () => fait(m, 'update_progress', { percent: 10 * p }));
        plusTard(m, 4400, () => { m.status = { ...m.status, fw: 'demo-2' }; dit(m, 'status', m.status); fait(m, 'update_done'); }); return oui({ id: num, version: 'demo-2' });
    }
    return non(404, 'introuvable');
  }

  function roule() {
    if (cas === 'calme' || cas === 'arret' || cas === 'horsligne' || cas === 'muet') return;
    for (const m of modules.values()) for (const s of m.d.trains || []) {
      const passe = () => { passage(m); plusTard(m, m.d.boucle * 1000, passe); };
      plusTard(m, s * 1000, passe);
    }
  }
  return {
    ouvre(r) {
      rappels = r;
      if (cas === 'chargement') return;
      setTimeout(() => {
        for (const m of modules.values()) m.publie = vue(m);
        r.depart({ depart: Object.fromEntries([...modules].map(([id, m]) => [id, { nom: m.nom, status: m.status, state: vue(m), config: { ...m.config }, suivi: { ...m.suivi } }])), maintenant: Date.now(), lance: T0 - 3600000 });
        roule();
        if (cas === 'perdu') setTimeout(() => r.perdu(), 300); else setInterval(() => r.signe(), 15000);
      }, 60);
    },
    relie() { if (cas === 'perdu') rappels.perdu(); },
    poste,
    connus: async () => null,
    infos: async () => ({ firmware: { version: 'demo-2' } }),
  };
}
