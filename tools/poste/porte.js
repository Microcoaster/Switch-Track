// L'ouverture du boîtier. Tout dépend d'un seul nombre, l'angle de la porte : la porte elle-même, la lumière sur sa face, l'ombre qu'elle laisse
// dedans, son revers, et la prise de vue qui recule. Une seule horloge, une seule fonction (dessine) : à chaque image, tout est posé ensemble.
// La règle : boîtier fermé, rien n'existe derrière la face avant. Des calques gardés prêts sous la porte remplissaient la mémoire graphique, le
// navigateur lâchait alors des morceaux de la face et le terminal se voyait au travers. Pendant le mouvement il reste une poignée de feuilles à plat,
// dans un ordre fixe, et le terminal est coupé au bord de la porte : la face et lui ne se superposent jamais.
import { $ } from './outils.js';

const boite = $('boite'), film = $('film'), loquet = $('loquet'), de = s => boite.querySelector(s);
const calme = matchMedia('(prefers-reduced-motion: reduce)'), debout = matchMedia('(orientation: portrait)');
// Une seule prise de vue pour le boîtier et sa porte : largeur l de la porte, distance p de l'œil, sa place ox, recul s le plus faible, largeur mini du
// boîtier ouvert sur un petit écran. L'œil s'éloigne (p2) à mesure que la porte se rabat : grande ouverte, elle a la taille du boîtier, d'un bord à l'autre.
// Les angles sont ceux des vues du revers (images/porte), le dernier est celui de la porte ouverte.
const VUES = [88.8, 89.8, 91, 92.5, 94.3, 96.4, 98.8, 101.6, 104.8, 108.4, 112.4, 116.8, 121.6, 126.8, 132.2, 137.4, 142.2, 146.4, 150, 152.8, 155], FIN = VUES.at(-1);
const PLANS = {
  large: { l: 130, p: 2200, p2: 14000, ox: 65, s: .86, mini: 690 },
  haute: { l: 62, p: 1050, p2: 7000, ox: 31, s: .84, mini: 292 },
};
const nomPlan = () => (debout.matches ? 'haute' : 'large');
const rad = a => a * Math.PI / 180, borne = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), doux = x => x * x * (3 - 2 * x);
const oeil = ({ p, p2 }, a) => { const v = doux(borne((a - 60) / (FIN - 60))); return 1 / ((1 - v) / p + v / p2); };
// où tombe le bord libre de la porte, à gauche des gonds
const bord = (plan, a) => { const { l, ox } = plan, p = oeil(plan, a), f = p / (p - l * Math.sin(rad(a))); return (ox - l * Math.cos(rad(a))) * f - ox; };

// La prise de vue recule juste assez pour que le boîtier et sa porte grande ouverte tiennent ensemble dans la page, bien au milieu. Sur un petit
// écran le boîtier resterait illisible : il garde sa largeur mini, et la porte, à la même taille, sort de l'écran à gauche (rogne).
// Le terminal, lui, est dessiné à sa taille réelle (terminal.css annule le recul) : on le cale sur un pixel entier, ses textes restent nets.
let monte = '', route = null;
let recul = 1, glisse = 0, leve = 0, rogne = false;
function cale() {
  if (route) return;
  const plan = PLANS[nomPlan()], { l, s } = plan, page = document.documentElement.clientWidth, cs = getComputedStyle(boite), w = parseFloat(cs.width), mini = page < 1250 ? plan.mini : 0, marge = Math.max(7, page * .008), total = (1 + bord(plan, FIN) / l) * w;
  const juste = (page - 2 * marge) / total; recul = Math.min(s, Math.max(juste, mini / w)); rogne = recul > juste + .002;
  const u = w / l, r = boite.getBoundingClientRect(), pose = boite.classList.contains('ouverte'), droite = r.right - (pose ? glisse : 0), haut = r.top + r.height / 2 - (pose ? leve : 0) - parseFloat(cs.height) * recul / 2;
  glisse = rogne ? (page - w) / 2 - marge : (total * recul - w) / 2; const [tx, ty, h] = l > 100 ? [3.55, 2.7, 5.65] : [2.05, 2.5, 5.35], x = droite + glisse - w * recul + tx * u * recul, y = haut + ty * u * recul;
  glisse += Math.round(x) - x; leve = Math.round(y) - y;
  boite.style.setProperty('--s', recul.toFixed(4)); for (const [k, v] of [['--gou', Math.max(6, u * recul * 1.4)], ['--tl', (w - 2 * tx * u) * recul], ['--th', parseFloat(cs.height) * recul - h * u * recul]]) boite.style.setProperty(k, Math.round(v) + 'px');
  boite.style.setProperty('--tx', glisse + 'px'); boite.style.setProperty('--ty', leve + 'px'); boite.classList.toggle('rogne', rogne);
  if (monte) monteFilm();
}

// ───────────── les vues du revers ─────────────
// Un seul calque pour toutes : un dessin (toile) où porte.js pose la vue de l'angle du moment. La dernière reste ensuite à l'écran comme une image
// ordinaire, en deux définitions : le navigateur prend la bonne.
// Il y a trois revers : large, le même avec sa poignée près des gonds (bord, quand la porte sort de l'écran), et haute.
const LARGEURS = { large: 924, bord: 924, haute: 462 }, nomFilm = () => (debout.matches ? 'haute' : rogne ? 'bord' : 'large');

// les vues de passage ne couvrent que la largeur occupée par la porte à cet angle ; FL la largeur du film, X1 ce qui déborde à droite des gonds (terminal.css)
const FL = { large: 132, bord: 132, haute: 66 }, X1 = { large: 8, bord: 8, haute: 6 }, etendue = (plan, a) => Math.min(plan.l > 100 ? 124 : 60, Math.ceil(bord(plan, a) + 4));
const image = (n, nom) => { const img = new Image(), f = `images/porte/${n}-${nom}`; img.alt = ''; img.draggable = false; return [img, f]; };
const toile = document.createElement('canvas'), encre = toile.getContext('2d'); let vues = [], finale = new Image();
function monteFilm() {
  const n = nomFilm(); if (monte === n) return;
  monte = n; for (const v of vues) v?.close?.(); vues = [];
  const mienne = vues, lit = (img, i) => img.decode().then(() => createImageBitmap(img)).then(b => { if (mienne === vues) mienne[i] = b; else b.close(); }).catch(() => {});
  const charge = VUES.map((_, i, { length }) => { const [img, f] = image(n, i + 1); if (i === length - 1) { img.sizes = Math.round(film.offsetWidth * recul) + 'px'; img.srcset = `${f}.webp ${LARGEURS[n]}w, ${f}-2x.webp ${2 * LARGEURS[n]}w`; finale = img; } img.src = f + '.webp'; return lit(img, i); });
  film.replaceChildren(finale, toile);
  // la barre de la poignée, sortie sous le pointeur, enfoncée sous le doigt
  $('t-retour').replaceChildren(...['survol', 'appui'].map(e => { const [img, f] = image(n, e); img.className = e; img.srcset = `${f}.webp 1x, ${f}-2x.webp 2x`; img.src = f + '.webp'; return img; }));
  return monteFilm.pret = Promise.all(charge);
}
// la vue la plus proche de l'angle, étirée jusqu'au bord exact de la porte
function filme(plan, a, face) {
  let i = VUES.length - 1; while (i && a < (VUES[i - 1] + VUES[i]) / 2) i--;
  const n = monte, v = vues[i], { width: W, height: H } = toile; encre.setTransform(1, 0, 0, 1, 0, 0); encre.clearRect(0, 0, W, H); if (!v) return;
  const gond = W * (FL[n] - X1[n]) / FL[n], g = (i < VUES.length - 1 ? etendue(plan, VUES[i]) : FL[n] - X1[n]) / FL[n] * W, k = borne(bord(plan, Math.max(a, face + .15)) / bord(plan, VUES[i]), .05, 3);
  encre.setTransform(k, 0, 0, 1, gond * (1 - k), 0); encre.drawImage(v, gond - g, 0, g + X1[n] / FL[n] * W, H);
}
// Sans accélération graphique, chaque calque coûte cher : la porte tourne alors sans ses jeux de lumière. On le sait en demandant au navigateur
// un dessin accéléré ; et si une ouverture a traîné quand même, les suivantes sont allégées aussi.
let sonde = false;
function allege() { boite.classList.add('leger'); }
function mesure() { if (sonde) return; sonde = true; const c = document.createElement('canvas').getContext('webgl', { failIfMajorPerformanceCaveat: true }); if (!c) allege(); else c.getExtension('WEBGL_lose_context')?.loseContext(); }
// Les vues sont chargées et décodées d'avance, sans rien afficher.
export function prepare() { monteFilm(); boite.classList.add('prete'); mesure(); }
debout.addEventListener('change', cale);
new ResizeObserver(cale).observe(boite); addEventListener('resize', cale); addEventListener('porte-posee', cale); cale();

// ───────────── une image du mouvement, de fermée (0) à ouverte (1) ─────────────
const battant = $('battant'), lueur = de('.lueur'), tranche = de('.tranche'), ombre = de('.ombre-porte'), page = de('.ombre-page'), volet = de('.volet'), terminal = $('terminal'), mobiles = [boite, battant, lueur, tranche, ombre, page, volet, terminal];
let scene = null;
function installe() {   // ce qui ne change pas pendant que la porte tourne : mesuré une fois
  const plan = PLANS[nomPlan()], u = boite.offsetWidth / plan.l, e = Math.min(devicePixelRatio * recul, 2200 / film.offsetWidth);
  toile.width = Math.round(film.offsetWidth * e); toile.height = Math.round(film.offsetHeight * e);
  scene = { plan, u, x: plan.ox * u, face: 90 - Math.atan(plan.ox / oeil(plan, 90)) * 180 / Math.PI, leger: boite.classList.contains('leger'), avant: null };   // face : l'angle où la porte est vue par la tranche
}
function dessine(q) {
  const { plan, u, x, face, leger } = scene, a = q * FIN, d = doux(q), devant = a < face, b = bord(plan, a), v = devant ? a : face;
  const porte = `translateX(${x}px) perspective(${oeil(plan, v) * u}px) translateX(${-x}px) rotateY(${-v}deg)`;
  boite.style.transform = `translate(${glisse * d}px, ${leve * d}px) scale(${1 - (1 - recul) * d})`;
  // la face avant jusqu'à la tranche, le revers ensuite. Effacée, elle reste peinte (.003 ne se voit pas) : au retour elle est là d'un coup
  battant.style.transform = porte; battant.style.opacity = devant ? 1 : .003;
  if (devant) { if (scene.avant !== true) encre.clearRect(0, 0, toile.width, toile.height); } else filme(plan, a, face);
  scene.avant = devant;
  // le terminal s'arrête au bord de la porte (3,6 : l'arrondi de son coin, vu sous cet angle)
  const cache = devant ? Math.max(0, (-b - 3.6 * Math.cos(rad(a))) * u) : 0; volet.style.transform = `translateX(${cache}px)`; terminal.style.transform = `translateX(${-cache}px) scale(${1 / recul})`;
  ombre.style.transform = `scaleX(${borne(Math.cos(rad(a)) * .95 + .13, .13)})`; ombre.style.opacity = 1 - q;
  if (leger) return;
  lueur.style.opacity = .7 * (1 - Math.cos(rad(v))) ** 1.3;
  tranche.style.transform = `${porte} translateX(${plan.l * u}px) rotateY(90deg)`; tranche.style.opacity = devant && a > 2 ? 1 : 0;
  page.style.opacity = borne((a - 74) / 24); page.style.transform = `scaleX(${borne(b / bord(plan, FIN), .02)})`;
}
function range() { for (const e of mobiles) for (const k of ['transform', 'opacity']) e.style.removeProperty(k); }

// ───────────── le geste ─────────────
const bezier = (x1, y1, x2, y2) => x => { let a = 0, b = 1, t = x; for (let i = 0; i < 24; i++) { t = (a + b) / 2; (3 * t * (1 - t) ** 2 * x1 + 3 * t * t * (1 - t) * x2 + t ** 3 < x) ? a = t : b = t; } return 3 * t * (1 - t) ** 2 * y1 + 3 * t * t * (1 - t) * y2 + t ** 3; };
// le loquet saute et la porte se décolle d'un doigt ; puis elle prend son élan et se pose en douceur contre sa butée
const elan = bezier(.42, .02, .24, 1), OUVRE = { duree: 1320, q: t => (t < .1 ? .016 * doux(t / .1) : .016 + .984 * elan((t - .1) / .9)) };
// au retour, elle revient sans hâte et le loquet la reprend
const retour = bezier(.45, .04, .32, 1), FERME = { duree: 1080, q: t => 1 - retour(t) };
export const enRoute = () => !!route;
const pousse = ms => { loquet.classList.add('presse'); setTimeout(() => loquet.classList.remove('presse'), ms); };

export function tourne(veut, anime) {
  if (veut) prepare();
  boite.classList.toggle('ouverte', veut);
  if (route) { route.sens = -route.sens; return; }   // changé d'avis en route : la porte repart d'où elle est
  if (!anime || calme.matches) return;
  const moi = route = { ...(veut ? OUVRE : FERME), t: 0, sens: 1, avant: 0, temps: [] };
  boite.classList.add('anime', 'prete'); installe(); dessine(veut ? 0 : 1);
  if (veut) pousse(260);
  // le loquet s'enfonce, les vues finissent de se décoder (la première fois seulement) ; la porte ne part qu'ensuite, d'un trait
  let reste = 3, pret = false; Promise.race([monteFilm.pret, new Promise(f => setTimeout(f, 600))]).then(() => { pret = true; });
  const image = now => {
    if (route !== moi) return;
    if (reste > 0) reste--;
    else if (pret || moi.t) {
      const dt = moi.avant ? now - moi.avant : 0; moi.avant = now; if (dt) moi.temps.push(dt);
      // à l'heure, quel que soit l'écran (60 ou 240 images par seconde) ; après un accroc, elle reprend où elle était au lieu de sauter
      const t = moi.t + moi.sens * Math.min(dt, 50); if (!veut && moi.t < moi.duree - 90 && t >= moi.duree - 90) pousse(140);
      moi.t = borne(t, 0, moi.duree); dessine(borne(moi.q(moi.t / moi.duree)));
      if (moi.t === (moi.sens > 0 ? moi.duree : 0) && dt) return arrive(moi);
    }
    requestAnimationFrame(image);
  };
  requestAnimationFrame(image);
}
function arrive(moi) {
  if (route !== moi) return;
  route = null; range(); boite.classList.remove('anime');
  const l = moi.temps.sort((a, b) => a - b); if (l.length > 5 && l[l.length >> 1] > 24) allege();   // elle a traîné : la prochaine sera plus légère
  dispatchEvent(new Event('porte-posee'));
}
document.addEventListener('visibilitychange', () => { if (document.hidden && route) arrive(route); });   // page cachée : la porte se pose
