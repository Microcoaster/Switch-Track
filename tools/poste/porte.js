// L'ouverture du boîtier. Tout dépend d'un seul nombre, l'angle de la porte : la porte elle-même, la lumière sur sa face, l'ombre qui se retire
// de l'intérieur, son revers, et la prise de vue qui recule. On calcule d'avance les images clés de chacun, le navigateur les joue sans nous :
// seulement des transformations et des opacités.
import { $ } from './outils.js';

const boite = $('boite'), film = $('film'), loquet = $('loquet'), de = s => boite.querySelector(s);
const calme = matchMedia('(prefers-reduced-motion: reduce)'), debout = matchMedia('(orientation: portrait)');
// largeur de la porte, distance et place de l'œil, recul de la prise de vue (les mêmes que dans terminal.css) ; angles des vues du revers (images/porte)
const PLANS = {
  large: { l: 130, p: 900, ox: 13, s: .82, vues: [90.2, 91.5, 93, 95, 97.7, 101] },
  haute: { l: 62, p: 430, ox: 6.2, s: .86, vues: [90.2, 92, 94.7, 98.3] },
};
const nomPlan = () => (debout.matches ? 'haute' : 'large');
const rad = a => a * Math.PI / 180, borne = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), doux = x => x * x * (3 - 2 * x);
// où tombe le bord libre de la porte, à gauche des gonds
const bord = ({ l, p, ox }, a) => { const f = p / (p - l * Math.sin(rad(a))); return (ox - l * Math.cos(rad(a))) * f - ox; };

// ───────────── les vues du revers ─────────────
// chaque vue existe en deux définitions : le navigateur prend celle de l'écran
const LARGEURS = { large: 483, haute: 221 };
let monte = '';
function monteFilm() {
  const n = nomPlan(); if (monte === n) return;
  monte = n;
  film.replaceChildren(...PLANS[n].vues.map((_, i) => { const img = new Image(); img.alt = ''; const f = `images/porte/${n}-${i + 1}`; img.sizes = Math.round(film.offsetWidth * PLANS[n].s) + 'px'; img.srcset = `${f}.webp ${LARGEURS[n]}w, ${f}-2x.webp ${2 * LARGEURS[n]}w`; img.src = f + '.webp'; img.decode().catch(() => {}); return img; }));
}
export function prepare() { monteFilm(); boite.classList.add('prete'); }
addEventListener('load', () => setTimeout(monteFilm, 1500));   // la page affichée, le revers se charge
debout.addEventListener('change', () => { if (monte) monteFilm(); });

// ───────────── les images clés, de fermée (0) à ouverte (1) ─────────────
const PAS = 60;
function partition() {
  const plan = PLANS[nomPlan()], { vues, s } = plan, fin = vues.at(-1), images = [...film.children], n = Array.from({ length: PAS + 1 }, (_, i) => i / PAS);
  const suite = f => n.map(q => ({ offset: q, ...f(q * fin, q) })), saut = (de_, a) => {   // visible entre deux angles, sans fondu
    const k = [], u = borne(de_ / fin), v = borne(a / fin), o = de_ <= 0 ? 1 : 0;
    k.push({ offset: 0, opacity: o }); if (de_ > 0) k.push({ offset: u, opacity: 0 }, { offset: u, opacity: 1 }); if (a < fin) k.push({ offset: v, opacity: 1 }, { offset: v, opacity: 0 }); k.push({ offset: 1, opacity: a < fin ? 0 : 1 }); return k; };
  const pistes = [
    [boite, suite((a, q) => ({ transform: `scale(${1 - (1 - s) * doux(q)})` }))],
    [$('battant'), suite(a => ({ transform: `rotateY(${-a}deg)` }))], [de('.tranche'), saut(0, vues[0] - .5)],
    [de('.lueur'), suite(a => ({ opacity: .8 * (1 - Math.cos(rad(a))) ** 1.3 }))],
    [de('.reflet'), suite((a, q) => ({ opacity: .55 * Math.sin(Math.PI * borne(q / .75)) ** 2, transform: `translateX(${-70 + 150 * q}%)` }))],
    [de('.voile'), suite((a, q) => ({ opacity: .8 * (1 - q) ** 1.4 }))],
  ];
  // l'ombre portée dedans : son bord suit celui de la porte
  pistes.push([de('.ombre-porte'), suite((a, q) => ({ transform: `scaleX(${Math.max(.13, Math.cos(rad(a)) * .95 + .13)})`, opacity: 1 - .38 * q }))]);
  pistes.push([de('.ombre-page'), suite(a => ({ opacity: borne((a - 72) / 22), transform: `scaleX(${borne((a - 60) / (fin - 60), .05)})` }))]);
  vues.forEach((v, i) => {
    const debut = i ? (vues[i - 1] + v) / 2 : v - .5, stop = i < vues.length - 1 ? (v + vues[i + 1]) / 2 : 999, r = bord(plan, v);
    pistes.push([images[i], saut(debut, stop)], [images[i], suite(a => ({ transform: `scaleX(${a < debut - 3 ? 1 : borne(bord(plan, Math.max(a, 89.4)) / r, .05, 3)})` }))]);
  });
  return pistes;
}

// ───────────── le geste ─────────────
const bezier = (x1, y1, x2, y2) => x => { let a = 0, b = 1, t = x; for (let i = 0; i < 24; i++) { t = (a + b) / 2; (3 * t * (1 - t) ** 2 * x1 + 3 * t * t * (1 - t) * x2 + t ** 3 < x) ? a = t : b = t; } return 3 * t * (1 - t) ** 2 * y1 + 3 * t * t * (1 - t) * y2 + t ** 3; };
const trace = f => `linear(${Array.from({ length: 61 }, (_, i) => f(i / 60).toFixed(4)).join(',')})`;
// le loquet saute et la porte se décolle d'un doigt ; puis elle prend son élan et se pose en douceur contre sa butée
const elan = bezier(.42, .02, .24, 1), OUVRE = { duration: 1180, easing: trace(t => (t < .1 ? .016 * doux(t / .1) : .016 + .984 * elan((t - .1) / .9))) };
// au retour, elle revient sans hâte et le loquet la reprend
const retour = bezier(.45, .04, .32, 1), FERME = { duration: 940, easing: trace(t => 1 - retour(t)) };
let jeu = [], suivi = 0, partie = true;
const pousse = ms => { loquet.classList.add('presse'); setTimeout(() => loquet.classList.remove('presse'), ms); };
function pose(veut) { boite.classList.toggle('ouverte', veut); }

export function tourne(veut, anime) {
  if (veut) prepare();
  if (jeu.length) {   // changé d'avis en route : la porte repart d'où elle est
    pose(veut);
    if (partie) for (const a of jeu) a.reverse();
    else { suivi++; for (const a of jeu) a.cancel(); jeu = []; boite.classList.remove('anime'); boite.classList.toggle('prete', veut); }   // elle n'avait pas encore bougé
    return;
  }
  pose(veut);
  if (!anime || calme.matches || !boite.animate) { boite.classList.toggle('prete', veut); return; }
  boite.classList.add('anime', 'prete');
  const pistes = partition(), o = veut ? OUVRE : FERME, moi = ++suivi;
  try { jeu = pistes.map(([e, k]) => e.animate(k, { duration: o.duration, easing: o.easing, fill: 'both' })); }
  catch { jeu = pistes.map(([e, k]) => e.animate(k, { duration: o.duration, easing: 'ease-in-out', direction: veut ? 'normal' : 'reverse', fill: 'both' })); }
  // le loquet s'enfonce, les couches se peignent ; la porte ne part qu'ensuite, d'un trait
  partie = false; for (const a of jeu) a.pause();
  let reste = 3; const part = () => { if (moi !== suivi) return; if (reste--) return requestAnimationFrame(part); partie = true; for (const a of jeu) a.play(); };
  requestAnimationFrame(part);
  if (veut) pousse(260); else setTimeout(() => pousse(140), o.duration - 90);
  Promise.all(jeu.map(a => a.finished)).then(() => {
    if (moi !== suivi) return;
    for (const a of jeu) a.cancel(); jeu = [];
    boite.classList.remove('anime'); if (!boite.classList.contains('ouverte')) boite.classList.remove('prete');
  }).catch(() => {});
}
