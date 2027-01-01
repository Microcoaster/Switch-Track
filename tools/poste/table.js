// La table qui glisse : 201 vues du modèle 3D, de LEFT (t000) à RIGHT (t200), au même rythme que lui (geometrie.js). Les vues restent compressées
// en mémoire (9 Mo) ; seules celles des prochains instants sont décodées, hors du fil de la page, et rendues aussitôt passées.
import { $ } from './outils.js';
import { Table } from '../pupitre/geometrie.js';

const N = 200, AVANCE = 170, toile = $('scene-attente'), pinceau = toile.getContext('2d'), calme = matchMedia('(prefers-reduced-motion: reduce)');
const vues = [], decodees = new Map(), encours = new Set();
let table = new Table(), actif = true, enPause = false, prevu = false, montree = -1, charge = null;
const rang = v => Math.round((v ?? .5) * N), nom = i => `images/table/t${String(i).padStart(3, '0')}.webp`;

// ───────────── les fichiers : la vue en place d'abord, puis les autres, de plus en plus serrées ─────────────
// Un fichier ouvert sans serveur ne peut pas lire les images une à une : elles viennent alors de huit paquets, images/table/vues-0.js à vues-7.js.
const TRANCHE = 26, paquets = [];
const lePaquet = k => paquets[k] ||= new Promise(f => { const s = document.createElement('script'); s.src = `images/table/vues-${k}.js`; s.onload = () => f(self.vuesTable?.[k] || []); s.onerror = () => f([]); document.head.append(s); });
const enBlob = b => fetch('data:image/webp;base64,' + b).then(r => r.blob()).catch(() => { const s = atob(b), o = new Uint8Array(s.length); for (let n = 0; n < s.length; n++) o[n] = s.charCodeAt(n); return new Blob([o], { type: 'image/webp' }); });
const simpleImage = i => new Promise(f => { const m = new Image(); m.onload = () => f(m); m.onerror = () => f(null); m.src = nom(i); });
async function lis(i) {
  if (vues[i]) return;
  if (location.protocol === 'file:') {
    if (!charge.suite) { vues[i] = await simpleImage(i); return; }   // la vue en place, sans attendre les paquets
    const l = await lePaquet(Math.floor(i / TRANCHE)), b = l[i % TRANCHE]; l[i % TRANCHE] = null;
    vues[i] ||= b ? await enBlob(b) : await simpleImage(i);
  } else try { const r = await fetch(nom(i)); if (r.ok) vues[i] = await r.blob(); } catch { /* elle manquera : la voisine la remplace */ }
}
async function chargeTout() {
  if (charge) return; charge = {};
  const ici = rang(table.valeur()), ordre = [];
  await lis(ici); redessine();
  await new Promise(f => setTimeout(f, 600)); charge.suite = true;   // la page d'abord
  for (const pas of [200, 40, 8, 2, 1]) for (let i = 0; i <= N; i += pas) if (!ordre.includes(i)) ordre.push(i);
  for (let n = 0; n < ordre.length && actif; n += 6) { while (enPause) await new Promise(f => setTimeout(f, 100)); await Promise.all(ordre.slice(n, n + 6).map(lis)); if (!table.glisse) redessine(); await new Promise(f => setTimeout(f)); }
}

// ───────────── les vues à venir ─────────────
// On demande à une copie de la table où elle sera dans les prochains instants. Quand elle file, une vue sur deux suffit : l'écran n'en montre pas plus.
// Au repos, les premières vues d'un départ attendent, prêtes.
function aVenir(t) {
  const ici = rang(table.valeur(t)), l = new Set([ici]);
  if (table.glisse) {
    const c = Object.assign(new Table(), table, { a: { ...table.a } });
    let avant = ici; for (let d = 8; d <= AVANCE; d += 8) { const v = rang(c.valeur(t + d)), pas = Math.abs(v - avant) > 1 ? 2 : 1; l.add(Math.round(v / pas) * pas); avant = v; }
  } else if (ici < 20) for (let i = 1; i <= 16; i++) l.add(ici + i); else if (ici > N - 20) for (let i = 1; i <= 16; i++) l.add(ici - i);
  return l;
}
function decode(t) {
  const voulues = aVenir(t);
  for (const [i, b] of decodees) if (!voulues.has(i) && Math.abs(i - montree) > 3) { b.close(); decodees.delete(i); }
  for (const i of voulues) {
    if (encours.size >= 8) break;
    if (decodees.has(i) || encours.has(i) || !vues[i]) continue;
    encours.add(i);
    createImageBitmap(vues[i]).then(b => { actif ? decodees.set(i, b) : b.close(); }, () => {}).finally(() => { encours.delete(i); if (!table.glisse) redessine(); });
  }
}

// ───────────── le dessin : la vue la plus proche parmi les prêtes ; à défaut, celle d'avant reste ─────────────
function dessine(t) {
  prevu = false; if (!actif || enPause) return;
  const v = rang(table.valeur(t));
  if (v !== montree) {
    let i = -1; for (let d = 0; d <= 4 && i < 0; d++) i = decodees.has(v - d) ? v - d : decodees.has(v + d) ? v + d : -1;
    if (i >= 0 && i !== montree) { pinceau.globalCompositeOperation = 'copy'; pinceau.drawImage(decodees.get(i), 0, 0); montree = i; }
  }
  decode(t);
  if (table.glisse) redessine();
}
function redessine() { if (!prevu && actif && !enPause) { prevu = true; requestAnimationFrame(dessine); } }

export const repli = {
  suit(etat) { if (!actif) return; table.suit(etat, calme.matches); chargeTout(); redessine(); },
  pause(oui) { enPause = oui; if (!oui && charge) redessine(); },   // la porte tourne : rien d'autre ne travaille
  change() { table = new Table(); },   // un autre module : sa table est posée d'emblée à sa place
  arrete() { actif = false; toile.hidden = true; for (const b of decodees.values()) b.close(); decodees.clear(); vues.length = 0; },
};
