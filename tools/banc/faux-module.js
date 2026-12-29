// Un faux module d'aiguillage, pour essayer le banc sans ESP32.
// Il suit docs/protocole.md comme le vrai programme, en plus simple : il reste
// en manuel et ne déroule aucune séquence.
const mqtt = require('mqtt');

const id = process.env.MODULE_ID || 'MC-ST-FA0001';
const CODE = process.env.MODULE_CODE || '12345678';   // un code d'essai, celui d'aucun vrai module
const base = `mc/v1/${id}/`;
const debut = Date.now();
const etat = { position: 'left', moving: false, train: false, trainCount: 0, stopped: false };
const reglages = { mode: 'manual', entry: 'right', before: 1, after: 1, returnHome: true, clearMs: 2000, minGapMs: 400, timeoutS: 30, sensor2: 'off', pairMs: 1000, sensor2Branch: 'any' };
let mouvement = null;   // { id, fin }

const client = mqtt.connect(`mqtt://${process.env.HOTE || '127.0.0.1'}:${process.env.MQTT_PORT || 1883}`, {
  clientId: id,
  username: id,
  password: CODE,
  keepalive: 10,
  will: { topic: base + 'status', payload: '{"online":false}', qos: 1, retain: true },
});
client.on('error', e => console.log(`${id} : ${e.message}`));

const publie = (sujet, contenu, retain = false) => client.publish(base + sujet, JSON.stringify(contenu), { retain });
const uptime = () => Math.round((Date.now() - debut) / 1000);
const fait = (event, plus) => publie('event', { event, ...plus, trainCount: etat.trainCount, uptime: uptime() });
function publieEtat() {
  const e = { position: etat.position, moving: etat.moving, train: etat.train, trainCount: etat.trainCount, stopped: etat.stopped,
    lock: etat.stopped ? 'stopped' : etat.train ? 'train' : 'none', rssi: -55, uptime: uptime() };
  if (etat.moving) e.target = etat.target;
  publie('state', e, true);
}

client.on('connect', () => {
  console.log(`${id} relié au serveur`);
  client.subscribe(base + 'cmd', { qos: 1 });
  publie('status', { online: true, type: 'switch-track', name: 'Switch Track', fw: 'faux', hw: process.env.MODULE_HW || 'pc', ip: '127.0.0.1' }, true);
  publieEtat();
  publie('config', reglages, true);
});

function passage() {
  etat.train = true; etat.trainCount++;
  fait('train_pass');
  publieEtat();
  clearTimeout(passage.fin);
  passage.fin = setTimeout(() => { etat.train = false; publieEtat(); }, 2000);
}

client.on('message', (_, payload) => {
  let m;
  try { m = JSON.parse(payload.toString()); } catch { return; }
  if (!m || typeof m !== 'object') return;
  const reponse = (numero, status, reason) => publie('ack', { id: numero, status, ...(reason && { reason }), position: etat.position });
  const ack = (status, reason) => reponse(m.id, status, reason);
  if (m.cmd === 'stop') {
    const deja = etat.stopped;
    etat.stopped = true;
    if (mouvement) { clearTimeout(mouvement.fin); etat.moving = false; etat.position = 'unknown'; reponse(mouvement.id, 'failed', 'stopped'); mouvement = null; }
    if (!deja) fait('emergency_stop');
    publieEtat();
    return ack('done');
  }
  if (m.cmd === 'release_stop') {
    if (etat.stopped) { etat.stopped = false; fait('stop_released'); publieEtat(); }
    return ack('done');
  }
  if (m.cmd === 'get_state') { publieEtat(); return ack('done'); }
  if (m.cmd === 'reset_sequence') { etat.train = false; publieEtat(); return ack('done'); }
  if (m.cmd === 'sim_pass' && process.env.MODULE_HW === 'devkit') { passage(); return ack('done'); }
  if (m.cmd === 'set_config') {
    const { id: _id, cmd: _cmd, ...voulus } = m;
    if (etat.stopped && Object.keys(voulus).join() !== 'mode') return ack('rejected', 'stopped');
    if (!etat.stopped && (etat.moving || etat.train)) return ack('rejected', 'busy');
    Object.assign(reglages, voulus);
    publie('config', reglages, true);
    return ack('done');
  }
  if (m.cmd !== 'set_position') return ack('rejected', 'unknown_command');
  const cible = m.position === 'toggle' ? (etat.position === 'left' ? 'right' : 'left') : m.position;
  if (cible !== 'left' && cible !== 'right') return ack('rejected', 'bad_position');
  if (etat.stopped) return ack('rejected', 'stopped');
  if (etat.moving) return ack('rejected', 'moving');
  if (cible === etat.position) return ack('done');
  if (etat.train) return ack('rejected', 'train');
  etat.moving = true; etat.target = cible;
  ack('accepted'); publieEtat();
  mouvement = { id: m.id, fin: setTimeout(() => { mouvement = null; etat.moving = false; etat.position = cible; ack('done'); publieEtat(); }, 1200) };
});

// Un train passe toutes les 20 secondes et occupe l'aiguillage 2 secondes.
if (process.env.TRAINS !== '0') setInterval(passage, Number(process.env.TRAIN_MS || 20000));
