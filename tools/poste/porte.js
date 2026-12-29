// L'ouverture du boîtier. Tout dépend d'un seul nombre, l'angle de la porte : la porte elle-même, la lumière sur sa face, l'ombre qu'elle laisse
// dedans, son revers, et la prise de vue qui recule. Les images clés sont calculées d'avance, le navigateur les joue sans nous.
// Pour que ça glisse aussi sur une petite machine : seulement des transformations et des opacités, peu de calques, tous peints à l'avance pendant
// que la page se repose (prepare), et rien d'autre ne travaille tant que la porte tourne (enRoute).
import { $ } from './outils.js';

const boite = $('boite'), film = $('film'), loquet = $('loquet'), de = s => boite.querySelector(s);
const calme = matchMedia('(prefers-reduced-motion: reduce)'), debout = matchMedia('(orientation: portrait)');
// Une seule prise de vue pour le boîtier et sa porte (les mêmes valeurs dans terminal.css) : largeur l de la porte, distance p de l'œil, longue pour que rien
// ne se déforme, et sa place ox ; s est le recul le plus faible. Puis les angles des vues du revers (images/porte), le dernier est celui de la porte ouverte.
const PLANS = {
  large: { l: 130, p: 2200, ox: 65, s: .86, vues: [88.8, 89.8, 91, 92.5, 94.3, 96.4, 98.8, 101.6, 104.8, 108] },
  haute: { l: 62, p: 1050, ox: 31, s: .86, vues: [88.8, 90, 91.6, 93.8, 96.6, 99.4, 102] },
};
const nomPlan = () => (debout.matches ? 'haute' : 'large');
const rad = a => a * Math.PI / 180, borne = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), doux = x => x * x * (3 - 2 * x);
// où tombe le bord libre de la porte, à gauche des gonds
const bord = ({ l, p, ox }, a) => { const f = p / (p - l * Math.sin(rad(a))); return (ox - l * Math.cos(rad(a))) * f - ox; };

// La prise de vue recule juste assez pour que le boîtier et sa porte ouverte tiennent ensemble dans la page, bien au milieu.
let recul = 1, glisse = 0;
function cale() {
  const { l, vues, s, ...o } = PLANS[nomPlan()], page = document.documentElement.clientWidth, u = boite.offsetWidth / l, total = l + bord({ l, ...o }, vues.at(-1));
  recul = Math.min(s, (page - Math.max(12, u * 1.6)) / u / total); glisse = Math.round((total * recul - l) * u / 2);
  boite.style.setProperty('--s', recul.toFixed(4)); boite.style.setProperty('--tx', glisse + 'px'); pistes = null;
}

// ───────────── les vues du revers ─────────────
// La dernière, celle qui reste à l'écran, existe en deux définitions : le navigateur prend la bonne. Les autres ne font que passer.
const LARGEURS = { large: 630, haute: 273 };
let monte = '', pistes = null, jeu = [];
const image = (n, nom) => { const img = new Image(), f = `images/porte/${n}-${nom}`; img.alt = ''; img.draggable = false; return [img, f]; };
function monteFilm() {
  const n = nomPlan(); if (monte === n) return;
  monte = n;
  const l = Math.round(film.offsetWidth * recul);
  film.replaceChildren(...PLANS[n].vues.map((_, i, { length }) => { const [img, f] = image(n, i + 1); if (i === length - 1) { img.sizes = l + 'px'; img.srcset = `${f}.webp ${LARGEURS[n]}w, ${f}-2x.webp ${2 * LARGEURS[n]}w`; } img.src = f + '.webp'; return img; }));
  // la barre de la poignée, sortie sous le pointeur, enfoncée sous le doigt
  $('t-retour').replaceChildren(...['survol', 'appui'].map(e => { const [img, f] = image(n, e); img.className = e; img.srcset = `${f}.webp 1x, ${f}-2x.webp 2x`; img.src = f + '.webp'; return img; }));
  pistes = null;
  return Promise.all([...film.children, ...$('t-retour').children].map(i => i.decode().catch(() => {})));
}
// Sans accélération graphique, chaque calque coûte cher : la porte tourne alors sans ses jeux de lumière. On le sait en demandant au navigateur
// un dessin accéléré ; et si une ouverture a traîné quand même, les suivantes sont allégées aussi.
let sonde = false;
function allege() { boite.classList.add('leger'); pistes = null; }
function mesure() { if (sonde) return; sonde = true; const c = document.createElement('canvas').getContext('webgl', { failIfMajorPerformanceCaveat: true }); if (!c) allege(); else c.getExtension('WEBGL_lose_context')?.loseContext(); }
// Tout est monté, décodé et peint d'avance, derrière la porte fermée.
export function prepare() { monteFilm(); boite.classList.add('prete'); mesure(); if (!jeu.length) partition(); }
debout.addEventListener('change', () => { if (monte) monteFilm(); });
new ResizeObserver(cale).observe(boite); addEventListener('resize', cale); cale();

// ───────────── les images clés, de fermée (0) à ouverte (1) ─────────────
const PAS = 60;
function partition() {
  if (pistes) return pistes;
  const plan = PLANS[nomPlan()], { vues } = plan, face = 90 - Math.atan(plan.ox / plan.p) * 180 / Math.PI,   // l'angle où elle est vue par la tranche
     fin = vues.at(-1), images = [...film.children], n = Array.from({ length: PAS + 1 }, (_, i) => i / PAS);
  const suite = f => n.map(q => ({ offset: q, ...f(q * fin, q) })), saut = (de_, a) => {   // visible entre deux angles, sans fondu
    const k = [], u = borne(de_ / fin), v = borne(a / fin), o = de_ <= 0 ? 1 : 0;
    k.push({ offset: 0, opacity: o }); if (de_ > 0) k.push({ offset: u, opacity: 0 }, { offset: u, opacity: 1 }); if (a < fin) k.push({ offset: v, opacity: 1 }, { offset: v, opacity: 0 }); k.push({ offset: 1, opacity: a < fin ? 0 : 1 }); return k; };
  pistes = [
    [boite, suite((a, q) => ({ transform: `translateX(${glisse * doux(q)}px) scale(${1 - (1 - recul) * doux(q)})` }))],
    [$('battant'), suite(a => ({ transform: `rotateY(${-a}deg)` }))], [de('.tranche'), saut(0, face)],
    [de('.lueur'), suite(a => ({ opacity: .8 * (1 - Math.cos(rad(a))) ** 1.3 }))],
  ];
  // l'ombre portée dedans : son bord suit celui de la porte
  pistes.push([de('.ombre-porte'), suite((a, q) => ({ transform: `scaleX(${borne(Math.cos(rad(a)) * .95 + .13, .13)})`, opacity: 1 - .5 * q }))]);
  pistes.push([de('.ombre-page'), suite(a => ({ opacity: borne((a - 74) / 24), transform: `scaleX(${borne((a - 80) / (fin - 80), .05)})` }))]);
  vues.forEach((v, i) => {
    const debut = i ? (vues[i - 1] + v) / 2 : face, stop = i < vues.length - 1 ? (v + vues[i + 1]) / 2 : 999, r = bord(plan, v);
    pistes.push([images[i], saut(debut, stop)], [images[i], suite(a => ({ transform: `scaleX(${a < debut - 3 ? 1 : borne(bord(plan, Math.max(a, face + .15)) / r, .05, 3)})` }))]);
  });
  if (boite.classList.contains('leger')) pistes = pistes.filter(([e]) => !e.matches('.lueur, .ombre-page, .tranche'));
  return pistes;
}

// ───────────── le geste ─────────────
const bezier = (x1, y1, x2, y2) => x => { let a = 0, b = 1, t = x; for (let i = 0; i < 24; i++) { t = (a + b) / 2; (3 * t * (1 - t) ** 2 * x1 + 3 * t * t * (1 - t) * x2 + t ** 3 < x) ? a = t : b = t; } return 3 * t * (1 - t) ** 2 * y1 + 3 * t * t * (1 - t) * y2 + t ** 3; };
const trace = f => `linear(${Array.from({ length: 61 }, (_, i) => f(i / 60).toFixed(4)).join(',')})`;
// le loquet saute et la porte se décolle d'un doigt ; puis elle prend son élan et se pose en douceur contre sa butée
const elan = bezier(.42, .02, .24, 1), OUVRE = { duration: 1180, easing: trace(t => (t < .1 ? .016 * doux(t / .1) : .016 + .984 * elan((t - .1) / .9))) };
// au retour, elle revient sans hâte et le loquet la reprend
const retour = bezier(.45, .04, .32, 1), FERME = { duration: 940, easing: trace(t => 1 - retour(t)) };
let suivi = 0, partie = true;
export const enRoute = () => jeu.length > 0;
const pousse = ms => { loquet.classList.add('presse'); setTimeout(() => loquet.classList.remove('presse'), ms); };
function pose(veut) { boite.classList.toggle('ouverte', veut); }

// le rythme réel de la porte, compté sans rien dessiner
function cadence(moi) {
  const temps = []; let avant = 0;
  const pas = t => { if (moi !== suivi || !jeu.length) { temps.sort((a, b) => a - b); if (temps.length > 5 && temps[temps.length >> 1] > 24) setTimeout(allege); return; } if (avant) temps.push(t - avant); avant = t; requestAnimationFrame(pas); };
  requestAnimationFrame(pas);
}

export function tourne(veut, anime) {
  if (veut) prepare();
  if (jeu.length) {   // changé d'avis en route : la porte repart d'où elle est
    pose(veut);
    if (partie) for (const a of jeu) a.reverse();
    else { suivi++; for (const a of jeu) a.cancel(); jeu = []; boite.classList.remove('anime'); dispatchEvent(new Event('porte-posee')); }   // elle n'avait pas encore bougé
    return;
  }
  pose(veut);
  if (!anime || calme.matches || !boite.animate) return;
  boite.classList.add('anime', 'prete');
  const l = partition(), o = veut ? OUVRE : FERME, moi = ++suivi;
  try { jeu = l.map(([e, k]) => e.animate(k, { duration: o.duration, easing: o.easing, fill: 'both' })); }
  catch { jeu = l.map(([e, k]) => e.animate(k, { duration: o.duration, easing: 'ease-in-out', direction: veut ? 'normal' : 'reverse', fill: 'both' })); }
  // le loquet s'enfonce, les couches se peignent ; la porte ne part qu'ensuite, d'un trait
  partie = false; for (const a of jeu) a.pause();
  let reste = 3; const part = () => { if (moi !== suivi) return; if (reste--) return requestAnimationFrame(part); partie = true; for (const a of jeu) a.play(); cadence(moi); };
  requestAnimationFrame(part);
  if (veut) pousse(260); else setTimeout(() => pousse(140), o.duration - 90);
  Promise.all(jeu.map(a => a.finished)).then(() => {
    if (moi !== suivi) return;
    for (const a of jeu) a.cancel(); jeu = [];
    boite.classList.remove('anime'); dispatchEvent(new Event('porte-posee'));
  }).catch(() => {});
}
