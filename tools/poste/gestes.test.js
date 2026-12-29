// Essais des gestes au clavier et à la souris, avec une petite fausse page :
//   node tools/poste/gestes.test.js
import assert from 'node:assert/strict';

const attend = ms => new Promise(f => setTimeout(f, ms));
class Zone {
  ecoutes = [];
  addEventListener(nom, f) { this.ecoutes.push([nom, f]); }
  recoit(e) { for (const [nom, f] of this.ecoutes) if (nom === e.type && !e.fini) f(e); }
}
class Bouton extends Zone {
  isConnected = true; classList = { add() {}, remove() {} };
}
const page = new Zone();
Object.assign(globalThis, { window: globalThis, addEventListener: page.addEventListener.bind(page), matchMedia: () => ({ matches: false }), document: {} });
const { maintien, aLAppui, onTient } = await import('./outils.js');

let foyer = null;   // le bouton qui a le clavier
const lance = (type, plus = {}, cible = foyer) => { const e = { type, target: cible, detail: 0, button: 0, ...plus, preventDefault() { this.refuse = true; }, stopImmediatePropagation() { this.fini = true; } }; page.recoit(e); if (!e.fini) cible.recoit(e); return e; };
// Une touche, avec ce que le navigateur en fait : Entrée clique à chaque répétition, Espace au relâchement.
const enfonce = (key, repeat = false) => { if (!lance('keydown', { key, repeat }).refuse && key === 'Enter') lance('click'); };
const relache = key => { if (!lance('keyup', { key }).refuse && key === ' ') lance('click'); };
async function tient(key, ms) { enfonce(key); for (const fin = Date.now() + ms; Date.now() < fin;) { await attend(40); enfonce(key, true); } relache(key); }

let faits = 0;
async function essai(nom, f) { try { await f(); faits++; console.log('OK    ' + nom); } catch (e) { console.error('ECHEC ' + nom + '\n' + e.message); process.exitCode = 1; } }
// Le bouton qui réarme, et le voyant LEFT qui prend sa place, avec le clavier dessus : le pire des cas.
function scene() {
  const ordres = [], rearme = new Bouton(), gauche = new Bouton(), stop = new Bouton();
  maintien(rearme, { fin: () => { ordres.push('release_stop'); foyer = gauche; } });
  gauche.addEventListener('click', () => ordres.push('left')); aLAppui(stop, () => ordres.push('stop'));
  foyer = rearme;
  return { ordres, rearme, gauche, stop };
}

for (const [nom, key] of [['Espace', ' '], ['Entrée', 'Enter']]) {
  await essai(`${nom} tenu 1,6 s : un seul ordre, même si un voyant prend la place`, async () => { const { ordres } = scene(); await tient(key, 1600); await attend(80); assert.deepEqual(ordres, ['release_stop']); assert.equal(onTient(), false); });
  await essai(`${nom} : le voyant répond de nouveau après le relâchement`, async () => { const { ordres } = scene(); await tient(key, 1600); await attend(80); enfonce(key); relache(key); assert.deepEqual(ordres, ['release_stop', 'left']); });
  await essai(`${nom} : l’arrêt répond tout de suite après`, async () => { const { ordres, stop } = scene(); await tient(key, 1600); foyer = stop; enfonce(key); relache(key); assert.deepEqual(ordres, ['release_stop', 'stop']); });
  await essai(`${nom} tenu 0,6 s : rien`, async () => { const { ordres } = scene(); await tient(key, 600); await attend(600); assert.deepEqual(ordres, []); });
}
await essai('relâchement perdu : le nouvel appui passe', async () => { const { ordres } = scene(); enfonce(' '); await attend(1050); enfonce(' '); relache(' '); assert.deepEqual(ordres, ['release_stop', 'left']); });
await essai('à la souris : le clic du relâchement ne commande rien', async () => {
  const { ordres, gauche } = scene();
  lance('pointerdown'); await attend(1050); lance('pointerup'); lance('click', { detail: 1 }, gauche); assert.deepEqual(ordres, ['release_stop']);
  await attend(80); lance('click', { detail: 1 }, gauche); assert.deepEqual(ordres, ['release_stop', 'left']);
});
await essai('un arrêt au doigt passe pendant un maintien', async () => { const { ordres, stop } = scene(); lance('pointerdown'); await attend(1050); lance('pointerdown', {}, stop); assert.deepEqual(ordres, ['release_stop', 'stop']); });
await essai('bloqué entre-temps : rien ne part', async () => { const ordres = [], b = new Bouton(); let non = ''; maintien(b, { raison: () => non, fin: () => ordres.push('x') }); foyer = b; enfonce(' '); await attend(500); non = null; await attend(600); relache(' '); assert.deepEqual(ordres, []); });

console.log(`\n${faits} essais réussis${process.exitCode ? ', des échecs' : ''}`);
