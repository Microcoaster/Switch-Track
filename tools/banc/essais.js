// Essais du module sur un vrai ESP32, à travers le banc.
//
//   node essais.js <identifiant du module> [socle] [broches] [sequences] [detecteurs] [arret] [entretien] [maj]
//
// Sans nom de partie, tout est lancé sauf « entretien » et « maj ». Le banc doit
// tourner en mode essais (« npm run start:essais ») et le module être en ligne,
// en programme « devkit » (les passages de train sont simulés par l'ordre
// sim_pass). « maj » installe le programme compilé sur ce PC : le module
// redémarre. « entretien » demande le code du module, dans la variable
// d'environnement CODE : le banc ne le fournit plus.
const mqtt = require('mqtt');
const id = process.argv[2];
if (!/^MC-[A-Z]{2}-[0-9A-F]{6}$/.test(id || '')) { console.log('Usage : node essais.js <identifiant du module> [socle] [broches] [sequences] [detecteurs] [arret] [entretien] [maj]'); process.exit(2); }
const parties = process.argv.slice(3).length ? process.argv.slice(3) : ['socle', 'broches', 'sequences', 'detecteurs', 'arret'];
const BANC = process.env.BANC || 'http://127.0.0.1:8080';
const CODE = (process.env.CODE || '').replace(/\s/g, '');
if (parties.includes('entretien') && !/^\d{8}$/.test(CODE)) { console.log('La partie « entretien » demande le code du module : variable d\'environnement CODE (huit chiffres).'); process.exit(2); }
// Le compte d'essai : il n'existe que si le banc est en mode essais.
const relie = () => mqtt.connect(process.env.MQTT || 'mqtt://127.0.0.1:1883', { clientId: 'banc-' + Math.random().toString(36).slice(2, 12), username: 'banc', password: process.env.MC_BANC_PASSE || 'banc' });
const c = relie(), b = `mc/v1/${id}/`;
const t0 = Date.now(), vus = [], faits = [], acks = [];
let n = 0, etat = {}, conf = {}, statut = {}, ko = 0, total = 0, etats = 0;
const dit = s => console.log(((Date.now() - t0) / 1000).toFixed(1).padStart(6) + ' s  ' + s);
const attend = ms => new Promise(r => setTimeout(r, ms));
// Envoie un ordre et rend sa réponse finale (« accepted » n'en est pas une).
const lancement = Date.now().toString(36);   // numéros d'ordre jamais réutilisés d'un essai à l'autre
const ordre = o => new Promise(r => { const i = 'e' + lancement + '-' + (++n); vus.push({ id: i, r }); c.publish(b + 'cmd', JSON.stringify({ id: i, ...o }), { qos: 1 }); setTimeout(() => r('sans reponse'), 8000); });
const brut = texte => new Promise(r => c.publish(b + 'cmd', texte, { qos: 1 }, r));
const det = s => ordre({ cmd: 'sim_pass', sensor: s });
// Fait lire « actif » à la vraie broche du détecteur (résistance interne), sans fil.
const fil = (s, lowMs, plus = {}) => ordre({ cmd: 'sim_wire', sensor: s, lowMs, ...plus });
const verifie = (quoi, ok) => { total++; dit((ok ? 'OK    ' : 'ECHEC ') + quoi); if (!ok) ko++; };
const derniers = () => faits.splice(0).join(' ');
const jusqua = async (test, ms) => { for (const fin = Date.now() + ms; Date.now() < fin;) { if (test()) return true; await attend(50); } return test(); };
c.on('message', (t, p) => {
  let m; try { m = JSON.parse(p); } catch { return; }
  const s = t.slice(b.length);
  if (s === 'state') { etat = m; etats++; }
  if (s === 'config') conf = m;
  if (s === 'status') statut = m;
  if (s === 'event') faits.push(m.event === 'train_pass' ? 'passage:' + (m.direction || 'inconnu') : m.event);
  if (s === 'ack') { acks.push({ ...m, t: Date.now() }); const v = vus.find(x => x.id === m.id); if (v && m.status !== 'accepted') v.r(m.status + (m.reason ? ' (' + m.reason + ')' : '')); }
});
// Remet le module dans un état connu : plus de séquence, plus de train, réglages manuels.
const raz = async () => { await ordre({ cmd: 'release_stop' }); await jusqua(() => !etat.moving, 3000); await ordre({ cmd: 'reset_sequence' }); await jusqua(() => !etat.moving, 3000); const r = await ordre(MANUEL); if (r !== 'done') dit('!! remise a zero : ' + r); await attend(300); };
// Une demande faite au banc, comme le ferait une page.
const demande = async (chemin, corps) => { const r = await fetch(BANC + chemin, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corps) }); return { statut: r.status, ...await r.json() }; };
const reponse = (i, statuts, ms) => jusqua(() => acks.some(a => a.id === i && statuts.includes(a.status)), ms).then(() => { const a = acks.filter(x => x.id === i).pop(); return a ? a.status + (a.reason ? ' (' + a.reason + ')' : '') : 'sans reponse'; });
const MANUEL = { cmd: 'set_config', mode: 'manual', entry: 'right', before: 1, after: 1, returnHome: true, sensor2: 'off', sensor2Branch: 'any', clearMs: 2000, minGapMs: 400, timeoutS: 30, pairMs: 1000 };

async function socle() {
  dit('=== SOCLE : messages, ordres, redemarrage');
  await raz();
  verifie('fiche du module complete : ' + JSON.stringify(statut), statut.online === true && statut.type === 'switch-track' && statut.name === 'Switch Track' && !!statut.fw && !!statut.hw && /^\d+\.\d+\.\d+\.\d+$/.test(statut.ip || ''));
  verifie('etat complet', ['position', 'moving', 'train', 'trainCount', 'lock', 'rssi', 'uptime'].every(k => k in etat));
  const avant = etats;
  verifie('get_state fait republier l\'etat', await ordre({ cmd: 'get_state' }) === 'done' && await jusqua(() => etats > avant, 1500));
  verifie('ordre inconnu refuse', await ordre({ cmd: 'danse' }) === 'rejected (unknown_command)');
  verifie('message sans ordre refuse', await ordre({}) === 'rejected (unknown_command)');
  verifie('position inconnue refusee', await ordre({ cmd: 'set_position', position: 'haut' }) === 'rejected (bad_position)');
  verifie('position absente refusee', await ordre({ cmd: 'set_position' }) === 'rejected (bad_position)');
  // Des messages abîmés ne doivent ni planter le module ni le faire bouger.
  const p0 = etat.position;
  await brut('ceci n\'est pas du JSON'); await brut('{"id":"x","cmd":'); await brut(''); await brut('[1,2,3]'); await brut('"texte"');
  await brut('{"id":{"a":1},"cmd":["set_position"],"position":{}}');
  await brut(JSON.stringify({ id: 'gros', cmd: 'get_state', bourre: 'x'.repeat(3000) }));
  await brut('{"id":"' + 'i'.repeat(300) + '","cmd":"get_state"}');
  await attend(800);
  verifie('sept messages abimes : le module repond toujours, sans avoir bouge', await ordre({ cmd: 'get_state' }) === 'done' && etat.position === p0 && statut.online === true);
  await ordre({ cmd: 'set_position', position: 'left' }); await attend(200);
  acks.length = 0;
  const d0 = Date.now(), r = await ordre({ cmd: 'set_position', position: 'right' });
  const recu = acks.find(a => a.status === 'accepted'), fini = acks.find(a => a.status === 'done');
  verifie('ordre en deux temps : recu puis termine, position ' + etat.position, r === 'done' && recu && fini && recu.position === 'left' && fini.position === 'right');
  verifie('ordre pris en compte en ' + (recu ? recu.t - d0 : '?') + ' ms (moins de 300)', recu && recu.t - d0 < 300);
  verifie('mouvement de ' + (recu && fini ? fini.t - recu.t : '?') + ' ms (entre 1100 et 1500)', recu && fini && fini.t - recu.t > 1100 && fini.t - recu.t < 1500);
  acks.length = 0;
  verifie('deja en position : termine tout de suite, sans mouvement', await ordre({ cmd: 'set_position', position: 'right' }) === 'done' && !acks.some(a => a.status === 'accepted'));
  const p1 = ordre({ cmd: 'set_position', position: 'left' }); await attend(300);
  verifie('etat pendant le mouvement : moving, target', etat.moving === true && etat.target === 'left');
  verifie('ordre pendant un mouvement refuse', await ordre({ cmd: 'set_position', position: 'right' }) === 'rejected (moving)');
  verifie('reglage pendant un mouvement refuse', await ordre({ cmd: 'set_config', mode: 'manual' }) === 'rejected (busy)');
  verifie('le premier mouvement va au bout', await p1 === 'done' && await jusqua(() => etat.position === 'left' && !etat.moving, 1000));
  verifie('basculer : ' + (await ordre({ cmd: 'set_position', position: 'toggle' })), await jusqua(() => etat.position === 'right' && !etat.moving, 1000));
  dit('--- reglages : limites et types');
  for (const [nom, mauvais] of [['before 0', { before: 0 }], ['before 10', { before: 10 }], ['before -1', { before: -1 }], ['before enorme', { before: 5e9 }], ['before a virgule', { before: 1.5 }], ['before en texte', { before: 'deux' }], ['mode en nombre', { mode: 1 }], ['returnHome en texte', { returnHome: 'oui' }], ['after 10', { after: 10 }], ['clearMs 299', { clearMs: 299 }], ['clearMs 70000', { clearMs: 70000 }], ['minGapMs 10', { minGapMs: 10 }], ['timeoutS 4', { timeoutS: 4 }], ['timeoutS 601', { timeoutS: 601 }], ['pairMs 99', { pairMs: 99 }], ['entry inconnue', { entry: 'haut' }], ['mode inconnu', { mode: 'turbo' }], ['sensor2 inconnu', { sensor2: 'radar' }]])
    verifie('refuse : ' + nom, await ordre({ cmd: 'set_config', ...mauvais }) === 'rejected (bad_config)');
  await attend(300);
  verifie('apres ces refus, les reglages n\'ont pas change', conf.mode === 'manual' && conf.before === 1 && conf.after === 1 && conf.clearMs === 2000 && conf.sensor2 === 'off');
  verifie('reglage partiel : seul le champ donne change', await ordre({ cmd: 'set_config', timeoutS: 45 }) === 'done' && await jusqua(() => conf.timeoutS === 45, 1000) && conf.clearMs === 2000 && conf.mode === 'manual');
  verifie('limites acceptees (before 9, after 0, clearMs 300 et 15000)', await ordre({ cmd: 'set_config', before: 9, after: 0, clearMs: 300, minGapMs: 300 }) === 'done' && await ordre({ cmd: 'set_config', clearMs: 15000 }) === 'done');
  dit('--- redemarrage : ce que le module retient');
  verifie('anti-rebond plus long que le degagement : refuse', await ordre({ cmd: 'set_config', clearMs: 300, minGapMs: 400 }) === 'rejected (bad_config)');
  // Arrivée attendue à droite, table à gauche : le passage ne lance pas de séquence.
  await ordre({ cmd: 'set_config', mode: 'auto', entry: 'right', before: 2, after: 3, returnHome: false, sensor2: 'zone', clearMs: 1500, minGapMs: 400 });
  await ordre({ cmd: 'set_position', position: 'left' }); await det(1);
  verifie('reglage refuse avec un train sur l\'aiguillage', await ordre({ cmd: 'set_config', timeoutS: 40 }) === 'rejected (busy)');
  verifie('redemarrage refuse avec un train sur l\'aiguillage', await ordre({ cmd: 'restart' }) === 'rejected (busy)');
  await det(2); await jusqua(() => etat.lock === 'none', 4000);
  const compte = etat.trainCount;
  await brut(JSON.stringify({ cmd: 'restart' })); await attend(600);
  verifie('redemarrage sans numero d\'ordre : ignore', statut.online === true);
  statut = {}; const r0 = Date.now();
  const rid = 'e' + lancement + '-redemarre';
  await brut(JSON.stringify({ id: rid, cmd: 'restart' }));
  verifie('arret annonce tout de suite', await jusqua(() => statut.online === false, 1500));
  conf = {}; etat = {};
  verifie('retour en ligne en ' + (await jusqua(() => statut.online === true && conf.mode && etat.position, 15000) ? ((Date.now() - r0) / 1000).toFixed(1) : '?') + ' s', statut.online === true);
  verifie('position retenue : ' + etat.position, etat.position === 'left');
  verifie('reglages retenus', conf.mode === 'auto' && conf.entry === 'right' && conf.before === 2 && conf.after === 3 && conf.returnHome === false && conf.sensor2 === 'zone' && conf.clearMs === 1500 && conf.timeoutS === 45);
  verifie('compteur de passages remis a zero (il valait ' + compte + ')', compte >= 1 && etat.trainCount === 0);
  verifie('aucune sequence ni train fantome au demarrage', etat.lock === 'none' && etat.train === false && !etat.sequence);
  await attend(500); statut.vu = true;
  await brut(JSON.stringify({ id: rid, cmd: 'restart' })); await attend(1500);
  verifie('le meme ordre de redemarrage rejoue : ignore', statut.vu === true && statut.online === true);
  acks.length = 0;
  const double = JSON.stringify({ id: 'e' + lancement + '-double', cmd: 'get_state' });
  await brut(double); await brut(double); await attend(600);
  verifie('ordre recu deux fois : traite une seule fois', acks.filter(a => a.id.endsWith('-double')).length === 1);
  await raz(); await ordre({ cmd: 'set_position', position: 'right' });
}

// Les vraies broches des détecteurs, lues par interruption.
async function broches() {
  dit('=== BROCHES DES DETECTEURS (IO14 et IO5)');
  await raz(); await ordre({ ...MANUEL, sensor2: 'direction' }); await attend(500);
  let c0 = etat.trainCount; faits.length = 0;
  await fil(1, 80); await attend(150); await fil(2, 80);
  verifie('broche 14 puis broche 5 : un passage, vers l\'avant', await jusqua(() => etat.trainCount === c0 + 1, 1500) && derniers() === 'passage:forward');
  await attend(2300); c0 = etat.trainCount; faits.length = 0;
  await fil(2, 80); await attend(150); await fil(1, 80);
  verifie('broche 5 puis broche 14 : vers l\'arriere', await jusqua(() => etat.trainCount === c0 + 1, 1500) && derniers() === 'passage:backward');
  await raz(); c0 = etat.trainCount;
  await fil(1, 5); await attend(400); await fil(1, 12); await attend(600);
  verifie('parasites de 5 et 12 ms : ignores', etat.trainCount === c0 && etat.train === false);
  await fil(1, 40); 
  verifie('impulsion de 40 ms : comptee', await jusqua(() => etat.trainCount === c0 + 1, 1000));
  await attend(2300); c0 = etat.trainCount;
  await fil(2, 80); await attend(500);
  verifie('broche 5 ignoree quand le second detecteur est coupe', etat.trainCount === c0 && etat.train === false);
  // Le programme est occupé 3 s (comme pendant un essai de connexion) : le train passe au milieu.
  await raz(); await ordre({ ...MANUEL, mode: 'auto', sensor2: 'zone' }); await ordre({ cmd: 'set_position', position: 'right' }); await attend(300);
  c0 = etat.trainCount; faits.length = 0;
  await ordre({ cmd: 'sim_wire', sensor: 2, lowMs: 60, afterMs: 1500 });   // tombera pendant l'occupation, après le détecteur 1
  await ordre({ cmd: 'sim_wire', sensor: 1, lowMs: 60, afterMs: 500, blockMs: 3000 });
  await attend(3600);
  verifie('train passe pendant 3 s d\'occupation : compte, dans le bon sens, sequence lancee', etat.trainCount === c0 + 1 && derniers().startsWith('passage:forward sequence_started'));
  await jusqua(() => !etat.sequence || etat.sequence.stage === 'leaving', 5000);
  await ordre({ cmd: 'reset_sequence' }); await ordre({ cmd: 'set_position', position: 'right' }); await attend(1500);
  // Aimant arrêté sur le détecteur.
  await raz(); await ordre({ ...MANUEL, timeoutS: 5 }); await attend(300); faits.length = 0;
  await fil(1, 9000); await attend(4000);
  verifie('detecteur maintenu 4 s : toujours verrouille', etat.train === true && await ordre({ cmd: 'set_position', position: 'toggle' }) === 'rejected (train)');
  verifie('signale au bout de 5 s', await jusqua(() => faits.includes('sensor_stuck'), 2500));
  await ordre({ cmd: 'reset_sequence' });
  verifie('« voie libre » : la main est rendue malgre le detecteur actif', await jusqua(() => etat.train === false, 1000) && await ordre({ cmd: 'set_position', position: 'toggle' }) === 'done');
  await attend(4500);
  verifie('detecteur relache : pas de passage en plus, rien de verrouille', etat.train === false);
  await ordre(MANUEL); await ordre({ cmd: 'set_position', position: 'right' });
}

// Bouton, Bluetooth, changement de Wi-Fi, oubli. Dure environ 4 minutes.
// Le changement de Wi-Fi réussi et l'oubli d'un module en ligne ne sont pas
// essayés ici : l'un demande le mot de passe du Wi-Fi, l'autre efface le module.
async function arret() {
  dit('=== ARRET D\'URGENCE');
  await raz(); await ordre({ cmd: 'release_stop' }); await ordre({ cmd: 'set_position', position: 'left' }); await attend(300);
  faits.length = 0;
  verifie('arret accepte', await ordre({ cmd: 'stop' }) === 'done');
  verifie('etat : arrete et verrouille', await jusqua(() => etat.stopped === true && etat.lock === 'stopped', 1500));
  verifie('evenement emergency_stop', faits.includes('emergency_stop'));
  verifie('ordre de voie refuse (stopped)', await ordre({ cmd: 'set_position', position: 'right' }) === 'rejected (stopped)');
  verifie('second arret : sans effet, accepte', await ordre({ cmd: 'stop' }) === 'done' && faits.filter(f => f === 'emergency_stop').length === 1);
  verifie('bouton court : la table ne bouge pas', (await ordre({ cmd: 'sim_button', ms: 150 }), await attend(700), etat.position === 'left' && !etat.moving));
  await ordre({ cmd: 'restart' }); await attend(1500);
  verifie('apres redemarrage : toujours arrete', await jusqua(() => statut.online === true && etat.stopped === true && etat.uptime < 20, 25000));
  faits.length = 0;
  verifie('rearmement accepte', await ordre({ cmd: 'release_stop' }) === 'done' && await jusqua(() => etat.stopped === false && etat.lock === 'none', 1500));
  verifie('evenement stop_released', faits.includes('stop_released'));
  verifie('la table repart', await ordre({ cmd: 'set_position', position: 'right' }) === 'done' && await jusqua(() => etat.position === 'right', 1500));
  // Arrêt pendant un mouvement : la table s'arrête, sa position n'est plus connue.
  const r = ordre({ cmd: 'set_position', position: 'left' });
  await attend(250); await ordre({ cmd: 'stop' });
  verifie('arret pendant un mouvement : l\'ordre echoue (stopped)', await r === 'failed (stopped)');
  verifie('... position inconnue, plus de mouvement', await jusqua(() => etat.position === 'unknown' && etat.moving === false, 1500));
  await ordre({ cmd: 'release_stop' });
  verifie('... apres rearmement, un ordre recale la table', await ordre({ cmd: 'set_position', position: 'left' }) === 'done' && await jusqua(() => etat.position === 'left', 1500));

  dit('--- Arret avec un numero d\'ordre deja vu');
  const vu = 'e' + lancement + '-dejavu';
  await brut(JSON.stringify({ id: vu, cmd: 'get_state' })); await attend(400);
  acks.length = 0;
  await brut(JSON.stringify({ id: vu, cmd: 'stop' }));
  verifie('le module s\'arrete quand meme, et le dit', await jusqua(() => etat.stopped === true && acks.some(a => a.id === vu && a.status === 'done'), 1500));
  verifie('... un autre ordre avec ce numero reste ignore', (await brut(JSON.stringify({ id: vu, cmd: 'get_state' })), await ordre({ cmd: 'release_stop' }) === 'done') && acks.filter(a => a.id === vu).length === 1);

  dit('--- Arret pendant le comptage d\'une sequence');
  await ordre({ cmd: 'reset_sequence' });   // voie declaree libre : sans cela, le premier passage apres le rearmement ne lance rien
  await ordre({ ...MANUEL, mode: 'auto', before: 2, entry: 'left' }); await attend(300);
  await det(1); await jusqua(() => (etat.sequence || {}).stage === 'counting', 1500);
  faits.length = 0;
  await ordre({ cmd: 'stop' });
  verifie('la sequence est abandonnee, le train reste la', await jusqua(() => etat.stopped === true && !etat.sequence && etat.train === true, 1500) && faits.includes('sequence_cancelled'));
  verifie('reglage refuse pendant l\'arret (stopped)', await ordre({ cmd: 'set_config', before: 1 }) === 'rejected (stopped)');
  verifie('mode et autre reglage ensemble : refuse', await ordre({ cmd: 'set_config', mode: 'manual', before: 1 }) === 'rejected (stopped)');
  verifie('mode seul : accepte pendant l\'arret, train toujours la', await ordre({ cmd: 'set_config', mode: 'manual' }) === 'done' && await jusqua(() => conf.mode === 'manual', 1500) && conf.before === 2);
  verifie('... et retour en automatique', await ordre({ cmd: 'set_config', mode: 'auto' }) === 'done' && await jusqua(() => conf.mode === 'auto', 1500));
  await det(1); await attend(500); await det(1); await ordre({ cmd: 'release_stop' }); await attend(6000);   // assez de passages pour une séquence entière
  verifie('rearme en automatique : la table ne bouge pas toute seule', etat.position === 'left' && !etat.moving && !etat.sequence && etat.lock === 'none');
  verifie('... et l\'etat dit que le premier passage ne lancera rien', etat.waitingFirstPass === true);
  await ordre({ cmd: 'reset_sequence' });
  verifie('« voie libre » apres le rearmement leve cette attente', await jusqua(() => !etat.waitingFirstPass, 1500) && conf.mode === 'auto');
  await raz();

  dit('--- Le train deja la au rearmement ne lance rien');
  const ALTERNE = { ...MANUEL, mode: 'auto', entry: 'any', before: 1, after: 0 };
  await ordre({ cmd: 'set_position', position: 'left' }); await ordre(ALTERNE); await attend(300);
  await det(1); await ordre({ cmd: 'stop' }); await attend(5000);
  verifie('arret plus long que clearMs, un seul detecteur : le train n\'est pas oublie', etat.stopped === true && etat.train === true);
  faits.length = 0;
  await ordre({ cmd: 'sim_button', ms: 3000 });
  verifie('bouton 3 s pendant l\'arret : rearme', await jusqua(() => etat.stopped === false && faits.includes('stop_released'), 5000));
  verifie('... et rien d\'autre : le train garde le verrou', etat.train === true && etat.lock === 'train' && etat.waitingFirstPass === true && await ordre({ cmd: 'set_position', position: 'right' }) === 'rejected (train)');
  await jusqua(() => etat.lock === 'none', 4000); await attend(1000);
  await det(1); await attend(4500);
  verifie('ce train repart : compte, mais aucune sequence', faits.includes('passage:inconnu') && !faits.includes('sequence_started') && etat.position === 'left' && etat.lock === 'none' && !etat.waitingFirstPass);
  await det(1); await attend(3800);
  verifie('le passage suivant lance bien la sequence', faits.includes('sequence_started') && etat.position === 'right');
  await ordre({ cmd: 'stop' }); await ordre({ cmd: 'sim_button', ms: 3000 });
  await jusqua(() => etat.stopped === false && etat.waitingFirstPass === true, 5000);
  await ordre({ cmd: 'sim_button', ms: 3000 });
  verifie('second appui de 3 s : voie declaree libre, l\'attente est levee', await jusqua(() => !etat.waitingFirstPass, 5000) && etat.stopped === false);
  await det(1); await attend(3800);
  verifie('... le premier passage lance la sequence', etat.position === 'left' && etat.lock === 'none');
  await raz();
}

async function entretien() {
  dit('=== BOUTON, BLUETOOTH, WI-FI, OUBLI');
  await raz(); await ordre({ cmd: 'set_position', position: 'right' }); await attend(300);
  await ordre({ cmd: 'sim_button', ms: 300 });
  verifie('appui court : la table change de voie', await jusqua(() => etat.position === 'left' && !etat.moving, 3000));
  await ordre({ ...MANUEL, mode: 'auto', before: 2, entry: 'any' }); await det(1); await attend(300); faits.length = 0;
  await ordre({ cmd: 'sim_button', ms: 3000 });
  verifie('appui de 3 s : « voie libre », la sequence est abandonnee', await jusqua(() => faits.includes('sequence_cancelled') && etat.lock === 'none', 5000));
  verifie('... et la table n\'a pas bouge', etat.position === 'left');
  await raz(); faits.length = 0;
  await ordre({ cmd: 'sim_button', ms: 6000 });
  verifie('appui de 6 s : le Bluetooth se rallume', await jusqua(() => faits.includes('setup_open'), 9000));
  verifie('... sans rien effacer : toujours en ligne, reglages gardes', statut.online === true && conf.mode === 'manual' && etat.position === 'left');
  verifie('appui de 9 s refuse a distance (celui de 10 s efface tout)', await ordre({ cmd: 'sim_button', ms: 9000 }) === 'rejected (bad_request)');
  const ouvert = Date.now();
  acks.length = 0;
  verifie('changement de Wi-Fi sans code : refuse', await ordre({ cmd: 'set_wifi', ssid: 'MC-essai-absent' }) === 'rejected (code)');
  verifie('changement de Wi-Fi avec un faux code : refuse', await ordre({ cmd: 'set_wifi', ssid: 'MC-essai-absent', code: '00000000' }) === 'rejected (code)');
  verifie('oubli sans code : refuse', await ordre({ cmd: 'forget' }) === 'rejected (code)');
  verifie('oubli avec un faux code : refuse, module toujours la', await ordre({ cmd: 'forget', code: '00000000' }) === 'rejected (code)' && statut.online === true);
  verifie('changement de Wi-Fi sans nom de reseau : refuse', await ordre({ cmd: 'set_wifi', ssid: '', code: CODE }) === 'rejected (bad_request)');
  verifie('le banc refuse un faux code sans deranger le module', (await demande('/module/wifi', { id, ssid: 'MC-essai-absent', code: CODE === '00000000' ? '11111111' : '00000000' })).statut === 403);
  await det(1);
  verifie('changement de Wi-Fi refuse avec un train sur l\'aiguillage', await ordre({ cmd: 'set_wifi', ssid: 'MC-essai-absent', code: CODE }) === 'rejected (busy)');
  await raz();
  // Un Wi-Fi qui n'existe pas : le module doit revenir seul à l'ancien.
  const w0 = Date.now(), w = (await demande('/module/wifi', { id, ssid: 'MC-essai-absent', pass: '', code: CODE })).id;
  verifie('Wi-Fi inexistant : ordre accepte, le module quitte son Wi-Fi', await reponse(w, ['accepted'], 3000) === 'accepted' && await jusqua(() => statut.online === false, 8000));
  verifie('... il revient seul a l\'ancien en ' + (await jusqua(() => statut.online === true, 70000) ? Math.round((Date.now() - w0) / 1000) : '?') + ' s', statut.online === true);
  verifie('... et dit que le changement a echoue', await reponse(w, ['failed', 'done'], 5000) === 'failed (wifi)');
  verifie('... reglages et position intacts, ordres acceptes', conf.mode === 'manual' && etat.position === 'left' && await ordre({ cmd: 'set_position', position: 'right' }) === 'done');
  // Oubli d'un module éteint : ses traces disparaissent du serveur.
  const faux = 'MC-ST-00F0FF';
  await new Promise(r => c.publish(`mc/v1/${faux}/status`, '{"online":false}', { retain: true, qos: 1 }, r));
  await attend(200); await demande('/oublier', { id: faux, code: '12345678' }); await attend(500);
  const reste = await new Promise(r => { const c2 = relie(); let vu = false; c2.on('message', (t, p) => { if (p.length) vu = true; }); c2.on('connect', () => { c2.subscribe(`mc/v1/${faux}/#`); setTimeout(() => { c2.end(); r(vu); }, 800); }); });
  verifie('module eteint oublie : plus aucune trace sur le serveur', reste === false);
  faits.length = 0;
  verifie('le Bluetooth s\'eteint seul 2 minutes apres (' + (await jusqua(() => faits.includes('setup_closed'), Math.max(1000, 200000 - (Date.now() - ouvert))) ? Math.round((Date.now() - ouvert) / 1000) : '?') + ' s)', faits.includes('setup_closed'));
  verifie('ordre pris en compte vite une fois le Bluetooth eteint', await (async () => { await attend(1000); acks.length = 0; const d0 = Date.now(); await ordre({ cmd: 'set_position', position: 'toggle' }); const a = acks.find(x => x.status === 'accepted'); return a && a.t - d0 < 300; })());
  await raz(); await ordre({ cmd: 'set_position', position: 'right' });
}

async function sequences() {
  dit('=== SEQUENCES AUTOMATIQUES');
  await raz();

  dit('--- Passage puis marche arriere : 1 passage, changement, 1 passage');
  verifie('reglage accepte', await ordre({ cmd: 'set_config', mode: 'auto', entry: 'right', before: 1, after: 1, returnHome: true }) === 'done');
  await ordre({ cmd: 'set_position', position: 'right' }); await attend(300);
  verifie('reglage republie : ' + conf.mode, conf.mode === 'auto' && conf.entry === 'right');
  await ordre({ cmd: 'sim_pass' }); await attend(300);
  verifie('sequence lancee, verrou = ' + etat.lock, etat.lock === 'sequence');
  verifie('ordre manuel refuse', await ordre({ cmd: 'set_position', position: 'left' }) === 'rejected (sequence)');
  verifie('reglage refuse pendant la sequence', await ordre({ cmd: 'set_config', mode: 'manual' }) === 'rejected (busy)');
  await attend(1200); verifie('pas encore bouge a 1,5 s', etat.position === 'right' && !etat.moving);
  await attend(2500); verifie('voie changee toute seule : ' + etat.position + ', etape ' + (etat.sequence || {}).stage, etat.position === 'left' && (etat.sequence || {}).stage === 'leaving');
  await ordre({ cmd: 'sim_pass' }); await attend(3800);
  verifie('retour en entree : ' + etat.position + ', verrou ' + etat.lock, etat.position === 'right' && etat.lock === 'none');
  dit('--- Va-et-vient : 3 passages, changement, 1 passage');
  verifie('reglage accepte', await ordre({ cmd: 'set_config', before: 3 }) === 'done');
  await ordre({ cmd: 'sim_pass' }); await attend(100); await ordre({ cmd: 'sim_pass' }); await attend(2500);
  verifie('rebond ignore : passage ' + (etat.sequence || {}).seen + ' sur ' + (etat.sequence || {}).needed, (etat.sequence || {}).seen === 1 && etat.position === 'right');
  await ordre({ cmd: 'sim_pass' }); await attend(2500);
  verifie('2 passages, toujours pas bouge', (etat.sequence || {}).seen === 2 && etat.position === 'right');
  await ordre({ cmd: 'sim_pass' }); await attend(3700);
  verifie('3e passage : voie changee, ' + etat.position, etat.position === 'left');
  await ordre({ cmd: 'sim_pass' }); await attend(3800);
  verifie('sequence finie : ' + etat.position, etat.position === 'right' && etat.lock === 'none');
  dit('--- Abandon et reglages refuses');
  await ordre({ cmd: 'sim_pass' }); await attend(300);
  await ordre({ cmd: 'reset_sequence' }); await attend(2300);
  verifie('abandon : main rendue', etat.lock === 'none' && await ordre({ cmd: 'set_position', position: 'left' }) === 'done');
  verifie('9 passages maxi : 12 refuse', await ordre({ cmd: 'set_config', before: 12 }) === 'rejected (bad_config)');
  verifie('type inconnu refuse', await ordre({ cmd: 'set_config', mode: 'looping' }) === 'rejected (bad_config)');
  dit('--- Spike derriere le train : 1 passage, changement, 2 passages');
  await ordre({ cmd: 'set_position', position: 'right' });
  verifie('reglage accepte', await ordre({ cmd: 'set_config', before: 1, after: 2 }) === 'done');
  await ordre({ cmd: 'sim_pass' }); await attend(3800);
  verifie('voie changee : ' + etat.position, etat.position === 'left');
  await ordre({ cmd: 'sim_pass' }); await attend(3000);
  verifie('1er passage sur la nouvelle voie : la table attend, ' + (etat.sequence || {}).seen + ' sur ' + (etat.sequence || {}).needed, etat.position === 'left' && (etat.sequence || {}).stage === 'leaving' && (etat.sequence || {}).seen === 1);
  await ordre({ cmd: 'sim_pass' }); await attend(3800);
  verifie('2e passage : retour au depart, ' + etat.position, etat.position === 'right' && etat.lock === 'none');
  dit('--- Alternance : la table change apres chaque train');
  verifie('reglage accepte', await ordre({ cmd: 'set_config', entry: 'any', after: 0 }) === 'done');
  await ordre({ cmd: 'sim_pass' }); await attend(3800);
  verifie('train 1 : ' + etat.position, etat.position === 'left' && etat.lock === 'none');
  await ordre({ cmd: 'sim_pass' }); await attend(3800);
  verifie('train 2 : ' + etat.position, etat.position === 'right' && etat.lock === 'none');
  dit('--- Manuel');
  verifie('reglage accepte', await ordre({ cmd: 'set_config', mode: 'manual', entry: 'right', before: 1, after: 1 }) === 'done');
  await ordre({ cmd: 'set_position', position: 'left' });
  await ordre({ cmd: 'sim_pass' }); await attend(200);
  verifie('refuse pendant le degagement', await ordre({ cmd: 'set_position', position: 'right' }) === 'rejected (train)');
  await attend(2200);
  verifie('accepte ensuite, sans mouvement automatique', etat.position === 'left' && await ordre({ cmd: 'set_position', position: 'right' }) === 'done');
}

async function detecteurs() {
  dit('=== SECOND DETECTEUR');
  await raz();
  // Second détecteur sur une seule voie, de l'autre côté de la table.
  verifie('branche inconnue refusee', await ordre({ cmd: 'set_config', sensor2Branch: 'haut' }) === 'rejected (bad_config)');
  await ordre({ ...MANUEL, sensor2: 'zone', sensor2Branch: 'right' }); await ordre({ cmd: 'set_position', position: 'right' }); await attend(300);
  verifie('reglage de branche publie', conf.sensor2 === 'zone' && conf.sensor2Branch === 'right');
  let b0 = etat.trainCount; faits.length = 0;
  await det(1); await attend(2600);
  verifie('table sur la voie du detecteur 2 : train sur la table, verrouille au-dela du delai', etat.inside === true && etat.train === true && etat.trainCount === b0);
  await det(2);
  verifie('... il sort devant le detecteur 2 : un passage, sens connu', await jusqua(() => etat.trainCount === b0 + 1 && etat.inside === false, 1500) && derniers() === 'passage:forward');
  await jusqua(() => etat.lock === 'none', 4000); await ordre({ cmd: 'set_position', position: 'left' }); await attend(300);
  b0 = etat.trainCount; faits.length = 0;
  await det(1);
  verifie('table sur l\'autre voie : passage compte tout de suite, comme avec un seul detecteur', await jusqua(() => etat.trainCount === b0 + 1, 1500) && etat.inside === false && derniers() === 'passage:inconnu');
  verifie('... et le module se libere seul apres le delai', await jusqua(() => etat.lock === 'none', 3500));
  await det(2); await attend(400);
  verifie('... le detecteur 2, hors trajet, est ignore', etat.trainCount === b0 + 1 && etat.train === false && etat.inside === false);
  await raz(); await ordre({ cmd: 'set_position', position: 'right' });
  await ordre({ ...MANUEL, sensor2Branch: 'any' }); await attend(300);

  const base = { cmd: 'set_config', mode: 'manual', entry: 'right', before: 1, after: 1, returnHome: true };
  dit('--- Un detecteur de chaque cote de l\'aiguillage');
  verifie('reglage accepte et republie', await ordre({ ...base, sensor2: 'zone' }) === 'done' && (await attend(300), conf.sensor2 === 'zone'));
  await ordre({ cmd: 'set_position', position: 'right' }); derniers();
  await det(1); await attend(4000);
  verifie('train entre : toujours verrouille 4 s apres, inside=' + etat.inside, etat.inside === true && etat.train === true && await ordre({ cmd: 'set_position', position: 'left' }) === 'rejected (train)');
  await det(2); await attend(300);
  verifie('train sorti : ' + derniers(), etat.inside === false && etat.trainCount >= 1);
  await attend(2200);
  verifie('voie libre, ordre accepte', await ordre({ cmd: 'set_position', position: 'left' }) === 'done');
  await det(2); await attend(700); await det(1); await attend(300);
  verifie('sens inverse : ' + derniers(), true);
  await attend(2200); await det(1); await attend(1500); await det(1); await attend(300);
  verifie('entre puis ressort du meme cote : ' + derniers(), etat.inside === false);
  await attend(2200); await det(1); await attend(500);
  verifie('abandon (voie declaree libre)', await ordre({ cmd: 'reset_sequence' }) === 'done' && (await attend(2300), etat.train === false && etat.inside === false));
  dit('--- Deux detecteurs colles');
  verifie('reglage accepte', await ordre({ ...base, sensor2: 'direction' }) === 'done'); derniers();
  await det(1); await attend(80); await det(2); await attend(300);
  const f1 = derniers(); verifie('sens 1 vers 2 : ' + f1, f1 === 'passage:forward');
  await attend(2300); await det(2); await attend(80); await det(1); await attend(300);
  const f2 = derniers(); verifie('sens 2 vers 1 : ' + f2, f2 === 'passage:backward');
  await attend(2300); await det(1); await attend(1500);
  const f3 = derniers(); verifie('un seul detecteur a vu : ' + f3, f3.split(' ').sort().join(' ') === 'passage:inconnu sensor_missing');
  dit('--- Detecteur de sortie (apres un top hat), mode automatique');
  await attend(2300); await ordre({ cmd: 'set_position', position: 'right' });
  verifie('reglage accepte', await ordre({ ...base, mode: 'auto', sensor2: 'release' }) === 'done'); derniers();
  await det(1); await attend(3800);
  verifie('voie changee, attente du detecteur de sortie : ' + (etat.sequence || {}).waiting, etat.position === 'left' && (etat.sequence || {}).waiting === 'release');
  await det(1); await attend(2600); await det(1); await attend(2600);
  verifie('deux passages de plus : la table attend toujours', etat.position === 'left' && etat.lock === 'sequence');
  await det(2); await attend(1800);
  verifie('detecteur de sortie : retour au depart, ' + etat.position, etat.position === 'right' && etat.lock === 'none');
  verifie('faits : ' + derniers(), true);
  dit('--- Retour au reglage de depart');
  verifie('second detecteur inutilise : son impulsion est ignoree', await ordre({ ...base, sensor2: 'off' }) === 'done' && (await det(2), await attend(400), etat.train === false));
}

// Installe le programme compilé sur ce PC et vérifie que le module refuse tout pendant ce temps.
async function maj() {
  dit('=== MISE A JOUR A DISTANCE');
  await ordre({ ...MANUEL, mode: 'auto' }); await ordre({ cmd: 'set_position', position: 'right' }); await det(1); await attend(200);
  const installe = abime => demande('/maj', { id, abime });
  acks.length = 0; await installe(false);
  verifie('mise a jour refusee pendant une sequence', await jusqua(() => acks.some(a => a.status === 'rejected' && a.reason === 'busy'), 3000));
  await ordre({ cmd: 'reset_sequence' }); await ordre(MANUEL); await attend(2300);
  acks.length = 0; faits.length = 0; await installe(true);
  verifie('fichier a la mauvaise empreinte refuse', await jusqua(() => acks.some(a => a.status === 'failed' && a.reason === 'checksum'), 60000));
  verifie('le module marche toujours ensuite', await ordre({ cmd: 'get_state' }) === 'done');
  acks.length = 0; faits.length = 0; statut = {};
  const version = (await installe(false)).version;
  await jusqua(() => faits.includes('update_progress'), 5000);
  verifie('ordre refuse pendant la mise a jour', await ordre({ cmd: 'set_position', position: 'toggle' }) === 'rejected (updating)');
  verifie('telechargement et installation', await jusqua(() => acks.some(a => a.status === 'done'), 90000));
  verifie('redemarre sur la version ' + version + ', a l\'essai', await jusqua(() => statut.online === true && statut.fw === version && statut.trial === true, 20000));
  verifie('version confirmee', await jusqua(() => faits.includes('update_done') && statut.trial !== true, 20000));
}

c.on('error', e => { console.log(`Liaison refusée par le banc (${e.message}). Il doit tourner en mode essais : npm run start:essais`); process.exit(2); });
c.once('connect', async () => {
  c.subscribe(b + '#'); await attend(700);
  if (!statut.online) { console.log(`Le module ${id} n'est pas en ligne sur ce banc.`); process.exit(2); }
  const toutes = { socle, broches, sequences, detecteurs, arret, entretien, maj };
  for (const p of parties) { if (!toutes[p]) { console.log('Partie inconnue : ' + p); process.exit(2); } await toutes[p](); }
  console.log(`\n${total} verifications, ${ko} echec(s)`);
  process.exit(ko ? 1 : 0);
});
