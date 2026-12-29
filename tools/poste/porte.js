// L'ouverture du boîtier : une vraie porte. Un panneau rigide, épais de EP, tourne de 0 à 180° autour de ses gonds, au bord gauche ; un seul œil regarde
// toute la scène, droit devant, au milieu de l'écran, et recule d'un trait pendant qu'elle tourne pour que la porte et le boîtier tiennent dans l'image.
// Tout découle de là : la face avant vue de plus en plus de biais, la tranche, puis le revers et son câblage. Rien n'est étiré, glissé ni fondu.
// Une seule horloge, une seule fonction (dessine) : à chaque image, tout est posé ensemble.
// La règle : boîtier fermé, rien n'existe derrière la face avant. Des calques gardés prêts sous la porte remplissaient la mémoire graphique, le
// navigateur lâchait alors des morceaux de la face et le terminal se voyait au travers. Pendant le mouvement il reste une poignée de feuilles, dans un
// ordre fixe, et le terminal est coupé au bord de la porte : la face et lui ne se superposent jamais.
import { $ } from './outils.js';

const boite = $('boite'), film = $('film'), loquet = $('loquet'), de = s => boite.querySelector(s);
const calme = matchMedia('(prefers-reduced-motion: reduce)'), debout = matchMedia('(orientation: portrait)');
const rad = a => a * Math.PI / 180, borne = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), doux = x => x * x * (3 - 2 * x);
// Les longueurs sont en --u. l largeur de la porte, p distance de l'œil boîtier fermé (2 à 3 fois la largeur : une vraie perspective), s recul le plus
// faible, mini largeur du boîtier ouvert sur un petit écran (en pixels).
const EP = 2.4, COIN = 3.4, FIN = 180, LOIN = 140;   // LOIN : l'angle où l'œil a fini de reculer ; la porte se rabat ensuite devant une caméra immobile
const PLANS = { large: { l: 130, p: 300, s: .86, mini: 690 }, haute: { l: 62, p: 170, s: .84, mini: 292 } };
const nomPlan = () => (debout.matches ? 'haute' : 'large');

// La prise de vue recule juste assez pour que le boîtier et sa porte à plat, deux fois sa largeur, tiennent ensemble dans la page. Sur un petit
// écran le boîtier resterait illisible : il garde sa largeur mini, et la porte ouverte sort de l'écran à gauche (rogne).
// Le terminal, lui, est dessiné à sa taille réelle (terminal.css annule le recul) : on le cale sur un pixel entier, ses textes restent nets.
let monte = '', route = null;
let recul = 1, glisse = 0, leve = 0, rogne = false;
function cale() {
  if (route) return;
  const plan = PLANS[nomPlan()], { l, s } = plan, page = document.documentElement.clientWidth, cs = getComputedStyle(boite), w = parseFloat(cs.width), mini = page < 1250 ? plan.mini : 0, marge = Math.max(7, page * .008), total = 2 * w;
  const juste = (page - 2 * marge) / total; recul = Math.min(s, Math.max(juste, mini / w)); rogne = recul > juste + .002;
  const u = w / l, r = boite.getBoundingClientRect(), pose = boite.classList.contains('ouverte'), droite = r.right - (pose ? glisse : 0), haut = r.top + r.height / 2 - (pose ? leve : 0) - parseFloat(cs.height) * recul / 2;
  glisse = rogne ? (page - w) / 2 - marge : (total * recul - w) / 2; const [tx, ty, h] = l > 100 ? [3.55, 2.7, 5.65] : [2.05, 2.5, 5.35], x = droite + glisse - w * recul + tx * u * recul, y = haut + ty * u * recul;
  glisse += Math.round(x) - x; leve = Math.round(y) - y;
  boite.style.setProperty('--s', recul.toFixed(4)); for (const [k, v] of [['--gou', Math.max(6, u * recul * 1.4)], ['--tl', (w - 2 * tx * u) * recul], ['--th', parseFloat(cs.height) * recul - h * u * recul]]) boite.style.setProperty(k, Math.round(v) + 'px');
  boite.style.setProperty('--tx', glisse + 'px'); boite.style.setProperty('--ty', leve + 'px'); boite.classList.toggle('rogne', rogne);
  if (monte) monteFilm();
}

// ───────────── la géométrie ─────────────
// La scène à l'angle a : d le chemin de la prise de vue, s son échelle, p et ox la distance de l'œil et sa place depuis les gonds.
// L'écran ne bouge pas et l'œil ne change pas d'objectif : reculer, c'est voir plus petit et de plus loin, dans la même proportion.
const oeil = (sc, a) => { const d = doux(borne(a / LOIN)), s = 1 - (1 - sc.recul) * d; return { d, s, p: sc.plan.p / s, ox: sc.l + (sc.centre - sc.droite - sc.glisse * d) / (s * sc.u) }; };
// L'œil vu depuis la porte : es le long d'elle depuis les gonds, h au-dessus de son plan milieu, du côté du revers.
const vu = ({ p, ox }, a) => { const c = Math.cos(rad(a)), n = Math.sin(rad(a)); return { es: ox * c + (p + EP / 2) * n, h: ox * n - (p + EP / 2) * c }; };
// Où tombe à l'écran un point de la porte : x depuis les gonds, y depuis le milieu, z devant (1) ou derrière (-1).
const projette = ({ p, ox }, a) => { const c = Math.cos(rad(a)), n = Math.sin(rad(a)); return (x, y, z) => { z *= EP / 2; const f = p / (p - x * n - z * c + EP / 2); return [ox + (x * c - z * n - ox) * f, y * f]; }; };

// ───────────── le revers ─────────────
// Le revers de la porte est un objet en relief (câbles, contacts, poignée), rendu d'avance sous une quinzaine d'angles DANS LE PLAN DE SA TÔLE : posée à
// plat sur la porte et tournée avec elle, chaque vue redonne l'objet tel que l'œil le voit. C'est la page qui le fait tourner, d'un mouvement continu ;
// on ne change de vue que pour ses reliefs. La dernière reste ensuite à l'écran comme une image ordinaire, en deux définitions.
// Il y a trois revers : large, le même avec sa poignée près des gonds (bord, quand la porte sort de l'écran), et haute.
// a0 l'angle de la première vue, les suivantes à PAS ; s et oxf la prise de vue où elles ont été rendues ; zone ce que couvre une vue, de part et d'autre des gonds.
const PAS = [0, 2, 4.5, 7.5, 11, 15, 20, 26, 33, 41, 50, 60, 71, 82];
const REVERS = { large: { a0: 89.5, s: .57, oxf: 0 }, bord: { a0: 85.8, s: .86, oxf: 27 }, haute: { a0: 87.8, s: .78, oxf: 12 } }, ZONE = { large: [-141, 24], haute: [-72, 14] };
const nomFilm = () => (debout.matches ? 'haute' : rogne ? 'bord' : 'large');
const biais = (l, { es, h }) => Math.atan2(es - l / 2, h);   // ce qui choisit la vue : de combien l'œil est de côté
for (const [n, r] of Object.entries(REVERS)) { const { l, p } = PLANS[n] || PLANS.large; r.biais = [...PAS.map(x => r.a0 + x), FIN].map(a => { const d = doux(borne(a / LOIN)); return biais(l, vu({ p: p / (1 - (1 - r.s) * d), ox: l / 2 + (r.oxf - l / 2) * d }, a)); }); }

const image = (n, nom) => { const img = new Image(), f = `images/porte/${n}-${nom}`; img.alt = ''; img.draggable = false; return [img, f]; };
const toile = document.createElement('canvas'), encre = toile.getContext('2d'); let vues = [], finale = new Image(), posee = -1;
function monteFilm() {
  const n = nomFilm(), l = PLANS[n]?.l ?? 130; if (monte === n) return;
  monte = n; for (const v of vues) v?.close?.(); vues = []; posee = -1;
  const mienne = vues, lit = (img, i) => img.decode().then(() => createImageBitmap(img)).then(b => { if (mienne === vues) mienne[i] = b; else b.close(); }).catch(() => {});
  const charge = [...PAS, FIN].map((_, i) => { const der = i === PAS.length, [img, f] = image(n, der ? 'fin' : i + 1); if (der) { const L = (l + 4) * 7; img.sizes = Math.round((l + 4) / l * boite.offsetWidth * recul) + 'px'; img.srcset = `${f}.webp ${L}w, ${f}-2x.webp ${2 * L}w`; finale = img; } img.src = f + '.webp'; return lit(img, i); });
  film.replaceChildren(finale, toile);
  // la barre de la poignée, sortie sous le pointeur, enfoncée sous le doigt
  $('t-retour').replaceChildren(...['survol', 'appui'].map(e => { const [img, f] = image(n, e); img.className = e; img.srcset = `${f}.webp 1x, ${f}-2x.webp 2x`; img.src = f + '.webp'; return img; }));
  boite.style.setProperty('--gond', `url("${new URL(`images/porte/${n}-gond.webp`, document.baseURI)}")`);
  return monteFilm.pret = Promise.all(charge);
}
// Pose sur la porte la vue prise sous le biais du moment ; entre deux vues, un mélange des deux : la lumière glisse sur la tôle au lieu de sauter.
function filme(l, oe) {
  const b = REVERS[monte].biais, x = biais(l, oe), N = b.length - 1; let i = 0; while (i < N - 1 && b[i + 1] > x) i++;
  const part = Math.round(borne((b[i] - x) / (b[i] - b[i + 1])) * 24) / 24, ici = i + part; if (ici === posee || !vues[i] || !vues[i + 1]) return; posee = ici;
  const { width: W, height: H } = toile, [x0, x1] = ZONE[l > 100 ? 'large' : 'haute'], k = W / (x1 - x0), met = j => (j < N ? encre.drawImage(vues[j], 0, 0, W, H) : encre.drawImage(vues[j], (-l - 2 - x0) * k, 0, (l + 4) * k, H));
  encre.clearRect(0, 0, W, H); if (part < 1) met(i); if (part) { encre.globalAlpha = part; met(i + 1); encre.globalAlpha = 1; }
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
const battant = $('battant'), lueur = de('.lueur'), tranche = de('.tranche'), lame = tranche.getContext('2d', { willReadFrequently: true }), ombre = de('.ombre-porte'), page = de('.ombre-page'), volet = de('.volet'), terminal = $('terminal'), mobiles = [boite, battant, lueur, tranche, film, ombre, page, volet, terminal];
let scene = null;
function installe() {   // ce qui ne change pas pendant que la porte tourne : mesuré une fois
  const plan = PLANS[nomPlan()], { l } = plan, w = boite.offsetWidth, u = w / l, h = boite.offsetHeight / u, ouverte = boite.style.transform; boite.style.transform = 'none';
  const droite = boite.getBoundingClientRect().right; boite.style.transform = ouverte;
  const e = Math.min(devicePixelRatio * recul * u, 11) / u; toile.width = Math.round(film.offsetWidth * e); toile.height = Math.round(film.offsetHeight * e); posee = -1;
  const n = Math.min(e, 1.5); tranche.width = Math.round(tranche.offsetWidth * n); tranche.height = Math.round(tranche.offsetHeight * n);   // une bande unie, en plein mouvement : une définition moyenne suffit
  scene = { plan, l, u, h, k: n * u, recul, glisse, droite, centre: document.documentElement.clientWidth / 2, leger: boite.classList.contains('leger') };
}
// L'épaisseur de la porte : le rebord de tôle, du coin du haut à celui du bas, facette par facette, et une arête claire devant.
// Dessinée par le processeur (willReadFrequently) : tracés par la carte graphique, ces petits polygones faisaient planter son processus sur un Intel.
const FACES = 10, ROND = Array.from({ length: FACES + 1 }, (_, i) => { const t = i / FACES * Math.PI / 2; return [Math.cos(t), Math.sin(t)]; });
function epaisseur(proj, u, k, l, h) {
  const profil = [...ROND.map(([c, n]) => [l - COIN + COIN * c, -h / 2 + COIN - COIN * n, n]).reverse(), ...ROND.map(([c, n]) => [l - COIN + COIN * c, h / 2 - COIN + COIN * n, -n])], av = profil.map(([x, y]) => proj(x, y, 1)), ar = profil.map(([x, y]) => proj(x, y, -1));
  const { width: W, height: H } = tranche, x0 = Math.min(av[FACES][0], ar[FACES][0]) - 4; lame.setTransform(1, 0, 0, 1, 0, 0); lame.clearRect(0, 0, W, H); lame.setTransform(k, 0, 0, k, -x0 * k, H / 2); lame.lineJoin = 'round';
  for (let i = 0; i < profil.length - 1; i++) { const n = (profil[i][2] + profil[i + 1][2]) / 2, g = Math.round(198 + (n > 0 ? 34 : 70) * n); lame.fillStyle = lame.strokeStyle = `rgb(${g},${g + 4},${g + 5})`; lame.lineWidth = .12; lame.beginPath(); for (const [x, y] of [av[i], av[i + 1], ar[i + 1], ar[i]]) lame.lineTo(x, y); lame.closePath(); lame.fill(); lame.stroke(); }
  lame.strokeStyle = 'rgba(255,255,255,.55)'; lame.lineWidth = .3; lame.beginPath(); for (const [x, y] of av) lame.lineTo(x, y); lame.stroke();
  tranche.style.transform = `translateX(${x0 * u}px)`;
}
function dessine(q) {
  const { l, u, h, k, leger } = scene, a = q * FIN, oe = oeil(scene, a), { d, s, p, ox } = oe, v = vu(oe, a), c = Math.cos(rad(a)), proj = projette(oe, a), b = Math.max(proj(l, 0, 1)[0], proj(l, 0, -1)[0]), face = v.h < -EP / 2, dos = v.h > EP / 2;
  // la charnière est au bord gauche, à mi-épaisseur : la porte fermée est dans le plan de la page, la porte ouverte à plat aussi, de l'autre côté
  const regard = `translateX(${ox * u}px) perspective(${p * u}px) translateX(${-ox * u}px) translateZ(${-EP / 2 * u}px)`, avant = t => `${regard} rotateY(${-t}deg) translateZ(${EP / 2 * u}px)`;
  boite.style.transform = `translate(${glisse * d}px, ${leve * d}px) scale(${s})`;
  // une face ne se voit que du côté de l'œil. Effacée, la face avant reste peinte (.003 ne se voit pas) : au retour elle est là d'un coup
  battant.style.transform = avant(face ? a : 70); battant.style.opacity = face ? 1 : .003;
  if (dos) filme(l, v); film.style.transform = `${regard} rotateY(${FIN - a}deg) translateZ(${EP / 2 * u}px)`; film.style.opacity = dos ? 1 : 0;
  const mince = a > .5 && v.es > l; tranche.style.opacity = mince ? 1 : 0; if (mince) epaisseur(proj, u, k, l, h);
  // le terminal ne bouge pas ; il s'arrête au bord de la porte
  const cache = Math.max(0, (b - 1) * u); volet.style.transform = `translateX(${cache}px)`; terminal.style.transform = `translateX(${-cache}px) scale(${1 / recul})`;
  ombre.style.transform = `scaleX(${borne(c * .95 + .13, .13)})`; ombre.style.opacity = borne(1.15 - q * 1.5);
  if (leger) return;
  lueur.style.opacity = face ? .62 * (1 - c) ** 1.2 : 0;
  page.style.opacity = borne((a - 95) / 60); page.style.transform = `scaleX(${borne(-c, .02)})`;
}
function range() { for (const e of mobiles) for (const k of ['transform', 'opacity']) e.style.removeProperty(k); }

// ───────────── le geste ─────────────
const bezier = (x1, y1, x2, y2) => x => { let a = 0, b = 1, t = x; for (let i = 0; i < 24; i++) { t = (a + b) / 2; (3 * t * (1 - t) ** 2 * x1 + 3 * t * t * (1 - t) * x2 + t ** 3 < x) ? a = t : b = t; } return 3 * t * (1 - t) ** 2 * y1 + 3 * t * t * (1 - t) * y2 + t ** 3; };
// le loquet saute et la porte se décolle d'un doigt ; puis elle prend son élan, arrive sur sa butée et y revient d'un ou deux degrés
const elan = bezier(.34, .06, .56, .95), OUVRE = { duree: 1640, q: t => (t < .09 ? .018 * doux(t / .09) : t < .88 ? .018 + .982 * elan((t - .09) / .79) : 1 - .009 * Math.sin(Math.PI * (t - .88) / .12) * (1 - (t - .88) / .24)) };
// au retour, elle revient sans hâte et le loquet la reprend
const retour = bezier(.38, .05, .52, .97), FERME = { duree: 1400, q: t => 1 - retour(t) };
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
  route = null; range(); boite.classList.remove('anime'); toile.width = toile.height = tranche.width = tranche.height = 1;   // les deux dessins sont rendus : à l'arrêt, une image ordinaire ou rien
  const l = moi.temps.sort((a, b) => a - b); if (l.length > 5 && l[l.length >> 1] > 24) allege();   // elle a traîné : la prochaine sera plus légère
  dispatchEvent(new Event('porte-posee'));
}
document.addEventListener('visibilitychange', () => { if (document.hidden && route) arrive(route); });   // page cachée : la porte se pose
