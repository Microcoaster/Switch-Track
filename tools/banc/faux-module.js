// Un faux module d'aiguillage, pour essayer le banc sans ESP32.
// Il suit docs/protocole.md comme le vrai programme.
const mqtt = require('mqtt');

const id = process.env.MODULE_ID || 'MC-ST-FAUX01';
const base = `mc/v1/${id}/`;
const debut = Date.now();
const etat = { position: 'left', moving: false, train: false, trainCount: 0 };

const client = mqtt.connect(`mqtt://${process.env.HOTE || '127.0.0.1'}:${process.env.MQTT_PORT || 1883}`, {
  clientId: id,
  username: id,
  password: 'banc',
  keepalive: 10,
  will: { topic: base + 'status', payload: '{"online":false}', qos: 1, retain: true },
});

const publie = (sujet, contenu, retain = false) => client.publish(base + sujet, JSON.stringify(contenu), { retain });
function publieEtat() {
  const e = { position: etat.position, moving: etat.moving, train: etat.train, trainCount: etat.trainCount,
    lock: etat.train ? 'train' : 'none', rssi: -55, uptime: Math.round((Date.now() - debut) / 1000) };
  if (etat.moving) e.target = etat.target;
  publie('state', e, true);
}

client.on('connect', () => {
  console.log(`${id} relié au serveur`);
  client.subscribe(base + 'cmd', { qos: 1 });
  publie('status', { online: true, type: 'switch-track', name: 'Switch Track', fw: 'faux', hw: 'pc', ip: '127.0.0.1' }, true);
  publieEtat();
});

client.on('message', (_, payload) => {
  let m;
  try { m = JSON.parse(payload.toString()); } catch { return; }
  const ack = (status, reason) => publie('ack', { id: m.id, status, ...(reason && { reason }), position: etat.position });
  if (m.cmd === 'get_state') { publieEtat(); return ack('done'); }
  if (m.cmd !== 'set_position') return ack('rejected', 'unknown_command');
  const cible = m.position === 'toggle' ? (etat.position === 'left' ? 'right' : 'left') : m.position;
  if (cible !== 'left' && cible !== 'right') return ack('rejected', 'bad_position');
  if (etat.moving) return ack('rejected', 'moving');
  if (cible === etat.position) return ack('done');
  if (etat.train) return ack('rejected', 'train');
  etat.moving = true; etat.target = cible;
  ack('accepted'); publieEtat();
  setTimeout(() => { etat.moving = false; etat.position = cible; ack('done'); publieEtat(); }, 1200);
});

// Un train passe toutes les 20 secondes et occupe l'aiguillage 2 secondes.
if (process.env.TRAINS !== '0') setInterval(() => {
  etat.train = true; etat.trainCount++;
  publie('event', { event: 'train_pass', trainCount: etat.trainCount, uptime: Math.round((Date.now() - debut) / 1000) });
  publieEtat();
  setTimeout(() => { etat.train = false; publieEtat(); }, 2000);
}, Number(process.env.TRAIN_MS || 20000));
