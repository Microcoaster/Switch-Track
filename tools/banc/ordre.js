// Envoie un ordre à un module et affiche sa réponse. Pour l'étalonnage et les
// essais, banc lancé avec « npm run start:essais », sur ce PC.
//
//   CODE=12345678 node ordre.js MC-ST-XXXXXX '{"cmd":"tune_actuator"}'
const { randomUUID } = require('crypto');
const mqtt = require('mqtt');

const [module_, texte] = process.argv.slice(2);
let ordre;
try { ordre = JSON.parse(texte); } catch { /* dit juste après */ }
if (!/^MC-ST-[0-9A-F]{6}$/.test(module_ || '') || !ordre || typeof ordre.cmd !== 'string') { console.log('Usage : node ordre.js MC-ST-XXXXXX \'{"cmd":"get_state"}\''); process.exit(2); }
const id = randomUUID(), base = `mc/v1/${module_}/`;
const c = mqtt.connect(`mqtt://127.0.0.1:${process.env.MQTT_PORT || 1883}`, { clientId: 'banc-' + id.slice(0, 8), username: 'banc', password: process.env.MC_BANC_PASSE || 'banc', reconnectPeriod: 0 });
const fin = (texte, code) => { console.log(texte); process.exitCode = code; c.end(true); };
const attente = setTimeout(() => fin('Pas de réponse en 90 secondes.', 1), 90000);
c.on('error', e => { clearTimeout(attente); fin(`Banc injoignable (${e.message}). Est-il lancé avec « npm run start:essais » ?`, 1); });
c.on('connect', () => c.subscribe(base + 'ack', () => c.publish(base + 'cmd', JSON.stringify({ ...ordre, id, ...(process.env.CODE && { code: process.env.CODE }) }), { qos: 1 })));
c.on('message', (_, m) => {
  const r = JSON.parse(m.toString());
  if (r.id !== id) return;
  if (r.status === 'accepted') return console.log(r);
  clearTimeout(attente);
  console.log(r);
  fin(r.status === 'done' ? 'Fait.' : 'Refusé ou échoué.', r.status === 'done' ? 0 : 1);
});
