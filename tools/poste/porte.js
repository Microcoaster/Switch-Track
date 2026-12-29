// L'ouverture du boîtier : un objet à deux volets, comme un livre rigide. Chaque volet est un panneau épais de EP qui tourne de 0 à 180° autour de ses gonds,
// au bord gauche ; un seul œil regarde toute la scène, droit devant, au milieu de l'écran, et recule d'un trait pendant qu'un volet tourne pour qu'il tienne
// dans l'image. Le volet à plat, l'œil revient de près sur l'intérieur, dans le même mouvement : le volet ouvert ne dépasse plus qu'au bord gauche.
// Tout découle de là : la face d'un volet vue de plus en plus de biais, sa tranche, puis son revers et son câblage. Rien n'est étiré, glissé ni fondu.
// Une seule horloge, une seule fonction (dessine) : à chaque image, tout est posé ensemble.
// Un volet, c'est une ligne de VOLETS : le mécanisme est le même pour les deux, et serait le même pour un troisième.
// La règle : ce qu'un volet fermé cache n'existe pas. Des calques gardés prêts sous la porte remplissaient la mémoire graphique, le navigateur lâchait
// alors des morceaux de la face et l'intérieur se voyait au travers. Pendant le mouvement il reste une poignée de feuilles, dans un ordre fixe, et
// l'intérieur est coupé au bord du volet : sa face et lui ne se superposent jamais.
import { $ } from './outils.js';

const boite = $('boite'), poignee = $('t-retour'), de = s => boite.querySelector(s);
const calme = matchMedia('(prefers-reduced-motion: reduce)'), debout = matchMedia('(orientation: portrait)');
const rad = a => a * Math.PI / 180, borne = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), doux = x => x * x * (3 - 2 * x), mele = (a, b, t) => a + (b - a) * t;
// Les longueurs sont en --u. l largeur du boîtier, p distance de l'œil boîtier fermé (2 à 3 fois la largeur : une vraie perspective), s recul le plus
// faible, mini largeur du boîtier pendant l'ouverture sur un petit écran (en pixels).
const EP = 2.4, COIN = 3.4, FIN = 180;
const PLANS = { large: { l: 130, p: 300, s: .86, mini: 690 }, haute: { l: 62, p: 170, s: .84, mini: 292 } };
const nomPlan = () => (debout.matches ? 'haute' : 'large');
// Les volets, du dehors vers le dedans. bord : son retrait dans la caisse ; sous : ce qu'il découvre ; rebord : le gris de sa tôle ; dos : l'ombre de son revers
// sur ce qu'il recouvre ; loin : l'angle où l'œil a fini de reculer, le volet se rabat ensuite devant une caméra immobile (le second part de tout près, l'œil s'écarte plus tôt) ; tient : jusqu'où va sa poignée, depuis les gonds : elle doit rester à l'écran de près (0 : trop loin des gonds, voir colle).
const VOLETS = [
  { face: $('battant'), film: $('film'), loquet: $('loquet'), get sous() { return $(boite.classList.contains('simple') ? 'd-module' : 'd-sequence'); }, dos: de('.ombre-page'), bord: { large: 0, haute: 0 }, rebord: 198, loin: 140, tient: { large: 0, bord: 0, haute: 14.6 }, noms: () => (debout.matches ? 'haute' : rogne ? 'bord' : 'large') },
  { face: $('volet'), film: $('film-volet'), loquet: $('loquet-volet'), sous: $('d-module'), dos: de('.ombre-volet'), bord: { large: 1.9, haute: 1.35 }, rebord: 172, loin: 50, tient: { large: 20, haute: 12.8 }, noms: () => (debout.matches ? 'volet-haute' : 'volet-large') },
];
VOLETS.forEach(v => { v.lueur = v.face.querySelector('.lueur'); v.fini = new Image(); v.toile = document.createElement('canvas'); v.encre = v.toile.getContext('2d'); v.vues = []; v.monte = ''; v.posee = -1; });
const largeur = v => PLANS[nomPlan()].l - 2 * v.bord[nomPlan()];

// ───────────── les prises de vue ─────────────
// Trois places pour l'œil, chacune { s, x, y } : l'échelle du boîtier et son décalage, son bord droit et son milieu étant fixes.
//   FACE   boîtier fermé.
//   loin   la porte tourne : le boîtier et elle, à plat, deux fois sa largeur, tiennent ensemble dans la page. Sur un petit écran le boîtier serait
//          illisible : il garde sa largeur mini, et la porte ouverte sort de l'écran à gauche (rogne).
//   pres   on est dedans : l'intérieur prend toute la page, sauf la bande où la porte reste visible, assez large pour sa poignée.
//   ecart  le second volet tourne : juste assez de recul pour que son bord, qui vient vers l'œil, ne sorte pas de l'écran.
const FACE = { s: 1, x: 0, y: 0 }, BANDE = .14, BANDE_MAX = .3;
let route = null, niveau = 0, vise = 0;
let loin = FACE, pres = FACE, ecart = FACE, rogne = false, mesures = null;
function cale() {
  if (route) return;
  const plan = PLANS[nomPlan()], { l, s } = plan, html = document.documentElement, page = html.clientWidth, haut = html.clientHeight, cs = getComputedStyle(boite), w = parseFloat(cs.width), h = parseFloat(cs.height), u = w / l;
  const cadre = boite.parentElement, r = cadre.getBoundingClientRect(), droite = r.right, y0 = r.top + parseFloat(getComputedStyle(cadre).paddingTop), milieu = y0 + h / 2;
  const mini = page < 1250 ? plan.mini : 0, marge = Math.max(7, page * .008), juste = (page - 2 * marge) / (2 * w), recul = Math.min(s, Math.max(juste, mini / w));
  rogne = recul > juste + .002;
  loin = { s: recul, x: rogne ? (page - w) / 2 - marge : (2 * w * recul - w) / 2, y: 0 };
  // de près : la hauteur libre va du bas de la barre de navigation au bas de la page
  const tient = Math.max(...VOLETS.map(v => v.tient[v.noms().replace('volet-', '')] + v.bord[nomPlan()])), dessus = Math.min(de0('.haut').bottom, y0), dessous = haut - marge, libre = dessous - dessus;
  const z = Math.max(recul, Math.min((page - marge) * (1 - BANDE) / w, (page - marge) / (w + (tient + marge / u) * u), libre / h));
  const W = w * z, demi = h * z / 2, bout = Math.min(page - marge, page * BANDE_MAX + W);
  pres = { s: z, x: bout - droite, y: demi * 2 <= libre ? borne(milieu, dessus + demi, dessous - demi) - milieu : 0 };
  mesures = { plan, l, w, h, u, droite, milieu, page, haut, marge, centre: page / 2 };
  ecart = prendsDuChamp();
  boite.classList.toggle('rogne', rogne);
  // Les intérieurs sont mis en page à leur taille réelle, celle qu'ils ont de près (terminal.css annule l'échelle), et calés sur des pixels entiers : leurs textes restent nets.
  const met = (k, v) => boite.style.setProperty(k, v), gx = droite + pres.x - W, gy = milieu + pres.y - demi;
  met('--s', z.toFixed(4)); met('--tx', pres.x + 'px'); met('--ty', pres.y + 'px'); met('--gou', Math.round(Math.max(6, u * z * 1.4)) + 'px');
  const b = VOLETS[1].bord[nomPlan()], large = l > 100;
  // l'intérieur du second volet laisse à droite la place de son loquet ; celui de la caisse va d'une paroi à l'autre
  for (const [n, x0, y1, x1, y2] of [['v', b + (large ? 1.2 : .9), b + (large ? 1.2 : .9), b + (large ? 7.4 : 5.6), b + (large ? 1.2 : .9)], ['m', large ? 3.55 : 2.05, large ? 2.7 : 2.5, large ? 3.55 : 2.05, large ? 2.95 : 2.85]]) {
    const X = Math.round(gx + x0 * u * z), Y = Math.round(gy + y1 * u * z), sur = n === 'v' ? b * u : 0;
    met(`--${n}x`, (X - gx) / z - sur + 'px'); met(`--${n}y`, (Y - gy) / z - sur + 'px'); met(`--${n}l`, Math.round(gx + (l - x1) * u * z) - X + 'px'); met(`--${n}h`, Math.round(gy + h * z - y2 * u * z) - Y + 'px');
  }
  met('--colle', colle(scene(VOLETS[0]), pres) + 'px');
  if (VOLETS[0].monte) monteFilm(VOLETS[0]); if (VOLETS[1].monte) monteFilm(VOLETS[1]);
}
const de0 = s => document.querySelector(s).getBoundingClientRect();
// Le recul du second volet : le plus petit qui garde sa hauteur dans la page à chaque angle, et le plus petit pas à gauche qui garde son bord à droite.
function prendsDuChamp() {
  const { h, u, milieu, page, haut } = mesures, v = VOLETS[1], sc = scene(v), H = h / u - 2 * v.bord[nomPlan()], place = Math.min(milieu + pres.y, haut - milieu - pres.y) - 6, f = { ...pres };
  const tient = quoi => { for (let a = 3; a < FIN; a += 3) { const oe = oeil({ ...sc, B: f, C: f }, a, 0), pr = projette(oe, a); if (quoi === 's' ? pr(sc.l, H / 2, 1)[1] * u * oe.s > place : a < 90 && oe.gond + pr(sc.l, 0, 1)[0] * u * oe.s > page - 2) return false; } return true; };
  const cherche = (k, bon, mauvais) => { if (tient(k)) return; for (let i = 0; i < 12; i++) { f[k] = (bon + mauvais) / 2; tient(k) ? bon = f[k] : mauvais = f[k]; } f[k] = bon; };
  cherche('s', pres.s * .6, pres.s); cherche('x', pres.x - page * .08, pres.x);
  return f;
}

// ───────────── la géométrie ─────────────
// La scène d'un volet, à l'angle a et de près à z : la prise de vue ; p et ox la distance de l'œil et sa place depuis les gonds du volet ; gond leur place à l'écran.
// L'écran ne bouge pas et l'œil ne change pas d'objectif : reculer, c'est voir plus petit et de plus loin, dans la même proportion.
const scene = v => ({ ...mesures, v, l: largeur(v), bord: v.bord[nomPlan()], A: v === VOLETS[0] ? FACE : pres, B: v === VOLETS[0] ? loin : ecart, C: pres });
const oeil = (sc, a, z) => {
  const d = doux(borne(a / sc.v.loin)), [s, x, y] = ['s', 'x', 'y'].map(k => mele(mele(sc.A[k], sc.B[k], d), sc.C[k], z)), gond = sc.droite + x - (sc.w - sc.bord * sc.u) * s;
  return { s, x, y, gond, p: sc.plan.p / s, ox: (sc.centre - gond) / (s * sc.u) };
};
// L'œil vu depuis le volet : es le long de lui depuis les gonds, h au-dessus de son plan milieu, du côté du revers.
const vu = ({ p, ox }, a) => { const c = Math.cos(rad(a)), n = Math.sin(rad(a)); return { es: ox * c + (p + EP / 2) * n, h: ox * n - (p + EP / 2) * c }; };
// Où tombe à l'écran un point du volet : x depuis les gonds, y depuis le milieu, z devant (1) ou derrière (-1).
const projette = ({ p, ox }, a) => { const c = Math.cos(rad(a)), n = Math.sin(rad(a)); return (x, y, z) => { z *= EP / 2; const f = p / (p - x * n - z * c + EP / 2); return [ox + (x * c - z * n - ox) * f, y * f]; }; };
// La poignée de la porte large est loin des gonds, hors de l'écran quand on est de près : elle s'arrête alors au bord de la page, et la porte glisse dessous.
const POIGNEE = { large: 127.93, bord: 40.16 }, colle = (sc, { s, x }) => { const loin = POIGNEE[VOLETS[0].noms()]; return loin ? Math.max(0, (sc.marge - (sc.droite + x - sc.w * s - loin * sc.u * s)) / s) : 0; };

// ───────────── les revers ─────────────
// Le revers d'un volet est un objet en relief (câbles, contacts, poignée), rendu d'avance sous une quinzaine d'angles DANS LE PLAN DE SA TÔLE : posée à
// plat sur le volet et tournée avec lui, chaque vue redonne l'objet tel que l'œil le voit. C'est la page qui le fait tourner, d'un mouvement continu ;
// on ne change de vue que pour ses reliefs. La dernière reste ensuite à l'écran comme une image ordinaire, en trois définitions.
// La porte a trois revers : large, le même avec sa poignée près des gonds (bord, quand elle sort de l'écran), et haute. Le second volet en a deux.
// a0 l'angle de la première vue, les suivantes à PAS ; s et ox la prise de vue du départ, s1 et oxf celle de l'arrivée ; zone ce que couvre une vue, de part et d'autre des gonds.
const PAS = [0, 2, 4.5, 7.5, 11, 15, 20, 26, 33, 41, 50, 60, 71, 82];
const REVERS = {
  large: { l: 130, p: 300, a0: 89.5, s1: .57, oxf: 0 }, bord: { l: 130, p: 300, a0: 85.8, s1: .86, oxf: 27 }, haute: { l: 62, p: 170, a0: 87.8, s1: .78, oxf: 12 },
  'volet-large': { l: 126.2, p: 300, a0: 86.6, s: 1, ox: 52, s1: .79, oxf: 38.5, loin: 50 }, 'volet-haute': { l: 59.3, p: 170, a0: 86.7, s: .82, ox: 22.5, s1: .82, oxf: 22.5, loin: 50 },
};
const biais = (l, { es, h }) => Math.atan2(es - l / 2, h);   // ce qui choisit la vue : de combien l'œil est de côté
for (const r of Object.values(REVERS)) { const { l, p, s = 1, ox = l / 2, loin = 140 } = r; r.biais = [...PAS.map(x => r.a0 + x), FIN].map(a => { const d = doux(borne(a / loin)); return biais(l, vu({ p: p / mele(s, r.s1, d), ox: mele(ox, r.oxf, d) }, a)); }); r.zone = l > 100 ? [-l - 11, 24] : [-l - 10, 14]; }

const image = (n, nom) => { const img = new Image(), f = `images/porte/${n}-${nom}`; img.alt = ''; img.draggable = false; return [img, f]; };
function monteFilm(v) {
  const n = v.noms(); if (v.monte === n) return v.pret;
  const { l } = REVERS[n]; v.monte = n; for (const b of v.vues) b?.close?.(); v.vues = []; v.posee = -1;
  const miennes = v.vues, lit = (img, i) => img.decode().then(() => createImageBitmap(img)).then(b => { if (miennes === v.vues) miennes[i] = b; else b.close(); }).catch(() => {});
  const charge = [...PAS, FIN].map((_, i) => { const der = i === PAS.length, [img, f] = image(n, der ? 'fin' : i + 1); if (der) { const L = Math.round((l + 4) * 7); img.sizes = Math.round((l + 4) * mesures.u * pres.s) + 'px'; img.srcset = `${f}.webp ${L}w, ${f}-2x.webp ${2 * L}w, ${f}-3x.webp ${3 * L}w`; v.fini = img; } img.src = f + '.webp'; return lit(img, i); });
  v.film.replaceChildren(v.fini, v.toile);
  if (niveau === VOLETS.indexOf(v) + 1) montePoignee(v);
  return v.pret = Promise.all(charge);
}
// Le second volet n'est préparé que boîtier ouvert, et rendu quand on le referme.
function demonte(v) { v.monte = ''; for (const b of v.vues) b?.close?.(); v.vues = []; v.fini = new Image(); v.film.replaceChildren(); }
// la barre de la poignée : au repos (elle n'est montrée que collée au bord de la page), sortie sous le pointeur, enfoncée sous le doigt
function montePoignee(v) {
  const n = v.monte; if (!n || poignee.dataset.de === n) return; poignee.dataset.de = n;
  poignee.replaceChildren(...[...(POIGNEE[n] ? ['repos'] : []), 'survol', 'appui'].map(e => { const [img, f] = image(n, e); img.className = e; img.srcset = `${f}.webp 1x, ${f}-2x.webp 2x`; img.src = f + '.webp'; return img; }));
}
// Pose sur le volet la vue prise sous le biais du moment ; entre deux vues, un mélange des deux : la lumière glisse sur la tôle au lieu de sauter.
// Rend vrai quand il est vu bien en face : la dernière vue, nette, peut prendre le relais.
function filme(v, l, oe) {
  const { biais: b, zone: [x0, x1] } = REVERS[v.monte], x = biais(l, oe), N = b.length - 1; let i = 0; while (i < N - 1 && b[i + 1] > x) i++;
  const part = Math.round(borne((b[i] - x) / (b[i] - b[i + 1])) * 24) / 24, ici = i + part, { vues, toile, encre } = v; if (ici === v.posee || !vues[i] || !vues[i + 1]) return v.posee === N; v.posee = ici;
  const { width: W, height: H } = toile, k = W / (x1 - x0), met = j => (j < N ? encre.drawImage(vues[j], 0, 0, W, H) : encre.drawImage(vues[j], (-l - 2 - x0) * k, 0, (l + 4) * k, H));
  encre.clearRect(0, 0, W, H); if (part < 1) met(i); if (part) { encre.globalAlpha = part; met(i + 1); encre.globalAlpha = 1; }
  return ici === N;
}
// Sans accélération graphique, chaque calque coûte cher : les volets tournent alors sans leurs jeux de lumière. On le sait en demandant au navigateur
// un dessin accéléré ; et si une ouverture a traîné quand même, les suivantes sont allégées aussi.
let sonde = false;
function allege() { boite.classList.add('leger'); }
function mesure() { if (sonde) return; sonde = true; const c = document.createElement('canvas').getContext('webgl', { failIfMajorPerformanceCaveat: true }); if (!c) allege(); else c.getExtension('WEBGL_lose_context')?.loseContext(); }
// Les vues sont chargées et décodées d'avance, sans rien afficher.
export function prepare(n = niveau) { const v = VOLETS[n]; if (v) { monteFilm(v); mesure(); } }
debout.addEventListener('change', cale);
new ResizeObserver(cale).observe(boite); addEventListener('resize', cale); addEventListener('porte-posee', cale); cale();

// ───────────── une image du mouvement : le volet, de fermé (q = 0) à ouvert (1) ; l'œil, de loin (z = 0) à près (1) ─────────────
const tranche = de('.tranche'), lame = tranche.getContext('2d', { willReadFrequently: true }), ombre = de('.ombre-porte'), mobiles = [boite, tranche, ombre, poignee, ...VOLETS.flatMap(v => [v.face, v.lueur, v.film, v.dos]), ...['d-sequence', 'd-module'].flatMap(d => [$(d), $(d).firstElementChild])];
let sc = null;
function installe(v) {   // ce qui ne change pas pendant que le volet tourne : mesuré une fois
  sc = scene(v); sc.haut = sc.h / sc.u - 2 * sc.bord; sc.leger = boite.classList.contains('leger');
  const e = Math.min(devicePixelRatio * Math.max(sc.B.s, sc.C.s) * sc.u, 11) / sc.u; v.toile.width = Math.round(v.film.offsetWidth * e); v.toile.height = Math.round(v.film.offsetHeight * e); v.posee = -1;
  const n = Math.min(e, 1.5); tranche.width = Math.round(tranche.offsetWidth * n); tranche.height = Math.round(tranche.offsetHeight * n); sc.k = n * sc.u;   // une bande unie, en plein mouvement : une définition moyenne suffit
}
// L'épaisseur d'un volet : le rebord de tôle, du coin du haut à celui du bas, facette par facette, et une arête claire devant.
// Dessinée par le processeur (willReadFrequently) : tracés par la carte graphique, ces petits polygones faisaient planter son processus sur un Intel.
const FACES = 10, ROND = Array.from({ length: FACES + 1 }, (_, i) => { const t = i / FACES * Math.PI / 2; return [Math.cos(t), Math.sin(t)]; });
function epaisseur(proj) {
  const { u, k, l, haut: h, bord, v: { rebord } } = sc, profil = [...ROND.map(([c, n]) => [l - COIN + COIN * c, -h / 2 + COIN - COIN * n, n]).reverse(), ...ROND.map(([c, n]) => [l - COIN + COIN * c, h / 2 - COIN + COIN * n, -n])], av = profil.map(([x, y]) => proj(x, y, 1)), ar = profil.map(([x, y]) => proj(x, y, -1));
  const { width: W, height: H } = tranche, x0 = Math.min(av[FACES][0], ar[FACES][0]) - 4; lame.setTransform(1, 0, 0, 1, 0, 0); lame.clearRect(0, 0, W, H); lame.setTransform(k, 0, 0, k, -x0 * k, H / 2); lame.lineJoin = 'round';
  for (let i = 0; i < profil.length - 1; i++) { const n = (profil[i][2] + profil[i + 1][2]) / 2, g = Math.round(rebord + (n > 0 ? 34 : 70) * n); lame.fillStyle = lame.strokeStyle = `rgb(${g},${g + 4},${g + 5})`; lame.lineWidth = .12; lame.beginPath(); for (const [x, y] of [av[i], av[i + 1], ar[i + 1], ar[i]]) lame.lineTo(x, y); lame.closePath(); lame.fill(); lame.stroke(); }
  lame.strokeStyle = 'rgba(255,255,255,.55)'; lame.lineWidth = .3; lame.beginPath(); for (const [x, y] of av) lame.lineTo(x, y); lame.stroke();
  tranche.style.transform = `translateX(${(bord + x0) * u}px)`;
}
function dessine(q, z) {
  const { v, l, u, bord, leger } = sc, a = q * FIN, oe = oeil(sc, a, z), { s, x, y, p, ox } = oe, oeilV = vu(oe, a), c = Math.cos(rad(a)), proj = projette(oe, a), b = Math.max(proj(l, 0, 1)[0], proj(l, 0, -1)[0]), face = oeilV.h < -EP / 2, dos = oeilV.h > EP / 2;
  // la charnière est au bord gauche, à mi-épaisseur : le volet fermé est dans le plan de la page, ouvert à plat aussi, de l'autre côté
  const regard = `translateX(${ox * u}px) perspective(${p * u}px) translateX(${-ox * u}px) translateZ(${-EP / 2 * u}px)`, avant = t => `${regard} rotateY(${-t}deg) translateZ(${EP / 2 * u}px)`, arriere = `${regard} rotateY(${FIN - a}deg) translateZ(${EP / 2 * u}px)`;
  boite.style.transform = `translate(${x}px, ${y}px) scale(${s})`;
  // une face ne se voit que du côté de l'œil. Effacée, la face avant reste peinte (.003 ne se voit pas) : au retour elle est là d'un coup
  v.face.style.transform = avant(face ? a : 70); v.face.style.opacity = face ? 1 : .003;
  const enFace = dos && filme(v, l, oeilV); v.film.classList.toggle('net', enFace); v.film.style.transform = arriere; v.film.style.opacity = dos ? 1 : 0;
  const mince = a > .5 && oeilV.es > l; tranche.style.opacity = mince ? 1 : 0; if (mince) epaisseur(proj);
  // la poignée qui s'arrête au bord de la page : posée sur la porte, au même angle qu'elle ; le second volet passe par-dessus
  const garde = bord ? POIGNEE[VOLETS[0].monte] : enFace && z > 0; poignee.style.visibility = garde ? 'visible' : 'hidden'; if (garde) poignee.style.transform = `${bord ? '' : arriere} translateX(${colle(sc, oe)}px)`;
  // ce que le volet découvre ne bouge pas, et s'arrête à son bord
  const cache = Math.max(0, (bord + b - 1) * u); v.sous.style.transform = `translateX(${cache}px)`; v.sous.firstElementChild.style.translate = `${-cache}px`;
  ombre.style.transform = `scaleX(${borne(c * .95 + .13, .13)})`; ombre.style.opacity = borne(1.15 - q * 1.5);
  if (leger) return;
  v.lueur.style.opacity = face ? .62 * (1 - c) ** 1.2 : 0;
  v.dos.style.opacity = borne((a - 95) / 60); v.dos.style.transform = `scaleX(${borne(-c, .02)})`;
}
function rangeTout() { for (const e of mobiles) for (const k of ['transform', 'translate', 'opacity', 'visibility']) e?.style.removeProperty(k); for (const v of VOLETS) v.film.classList.remove('net'); }

// ───────────── le geste ─────────────
const bezier = (x1, y1, x2, y2) => x => { let a = 0, b = 1, t = x; for (let i = 0; i < 24; i++) { t = (a + b) / 2; (3 * t * (1 - t) ** 2 * x1 + 3 * t * t * (1 - t) * x2 + t ** 3 < x) ? a = t : b = t; } return 3 * t * (1 - t) ** 2 * y1 + 3 * t * t * (1 - t) * y2 + t ** 3; };
// le loquet saute et le volet se décolle d'un doigt ; puis il prend son élan, arrive sur sa butée et y revient d'un ou deux degrés
const elan = bezier(.34, .06, .56, .95), pivote = t => (t < .09 ? .018 * doux(t / .09) : t < .88 ? .018 + .982 * elan((t - .09) / .79) : 1 - .009 * Math.sin(Math.PI * (t - .88) / .12) * (1 - (t - .88) / .24));
// au retour, il revient sans hâte et le loquet le reprend ; l'œil suit la même courbe
const retour = bezier(.38, .05, .52, .97), PIVOTE = 1640, REVIENT = 1400;
// L'œil s'avance quand le volet arrive à plat (AVANCE, sur les tout derniers degrés) : un seul mouvement. Au retour il recule d'abord, et le volet part quand il ralentit.
const AVANCE = { des: 1290, en: 960 }, RECULE = { en: 800, puis: 520 };
const OUVRE = { duree: AVANCE.des + AVANCE.en, q: t => pivote(borne(t / PIVOTE)), z: t => retour(borne((t - AVANCE.des) / AVANCE.en)) };
const FERME = { duree: RECULE.puis + REVIENT, q: t => 1 - retour(borne((t - RECULE.puis) / REVIENT)), z: t => 1 - retour(borne(t / RECULE.en)) };
export const enRoute = () => !!route;
const pousse = (v, ms) => { v.loquet.classList.add('presse'); setTimeout(() => v.loquet.classList.remove('presse'), ms); };

// Ouvre ou ferme jusqu'à ce que n volets soient ouverts, un par un. Changé d'avis en route, le volet repart d'où il est.
export function ouvreJusqua(n, anime) {
  vise = n;
  if (route) { const monte = route.ouvre === route.sens > 0; if (monte !== vise > route.rang) route.sens = -route.sens; return; }
  if (n === niveau) return;
  if (anime && !calme.matches) return part();
  niveau = n; range();
  if (anime) boite.animate([{ opacity: .25 }, { opacity: 1 }], { duration: 180, easing: 'ease-out' });   // sans mouvement : un court fondu
  dispatchEvent(new Event('porte-posee'));
}
// Au repos : ce qui est ouvert, écrit sur le boîtier. terminal.css en tire ce qui existe à l'écran.
function range() {
  boite.dataset.pose = niveau; delete boite.dataset.tourne; boite.classList.remove('anime');
  for (let i = 0; i < niveau; i++) monteFilm(VOLETS[i]);
  if (niveau) montePoignee(VOLETS[niveau - 1]); else if (VOLETS[1].monte) demonte(VOLETS[1]);
}
function part() {
  const ouvre = vise > niveau, rang = ouvre ? niveau : niveau - 1, v = VOLETS[rang], pret = { oui: false };
  prepare(rang); montePoignee(VOLETS[0]);
  const moi = route = { ...(ouvre ? OUVRE : FERME), ouvre, rang, v, t: 0, sens: 1, avant: 0, temps: [] };
  boite.dataset.tourne = rang + 1; delete boite.dataset.pose; boite.classList.add('anime'); installe(v); dessine(moi.q(0), moi.z(0));
  if (ouvre) pousse(v, 260);
  // le loquet s'enfonce, les vues finissent de se décoder (la première fois seulement) ; le volet ne part qu'ensuite, d'un trait
  let reste = 3; Promise.race([v.pret, new Promise(f => setTimeout(f, 600))]).then(() => { pret.oui = true; });
  const image = now => {
    if (route !== moi) return;
    if (reste > 0) reste--;
    else if (pret.oui || moi.t) {
      const dt = moi.avant ? now - moi.avant : 0; moi.avant = now; if (dt) moi.temps.push(dt);
      // à l'heure, quel que soit l'écran (60 ou 240 images par seconde) ; après un accroc, il reprend où il était au lieu de sauter
      const t = moi.t + moi.sens * Math.min(dt, 50); if (!ouvre && moi.t < moi.duree - 90 && t >= moi.duree - 90) pousse(v, 140);
      moi.t = borne(t, 0, moi.duree); dessine(borne(moi.q(moi.t)), moi.z(moi.t));
      if (moi.t === (moi.sens > 0 ? moi.duree : 0) && dt) return arrive(moi);
    }
    requestAnimationFrame(image);
  };
  requestAnimationFrame(image);
}
function arrive(moi) {
  if (route !== moi) return;
  const ouvert = moi.ouvre === moi.sens > 0; niveau = moi.rang + (ouvert ? 1 : 0);
  route = null; const { toile } = moi.v; toile.width = toile.height = tranche.width = tranche.height = 1;   // les deux dessins sont rendus : à l'arrêt, une image ordinaire ou rien
  const l = moi.temps.sort((a, b) => a - b); if (l.length > 5 && l[l.length >> 1] > 24) allege();   // il a traîné : le prochain sera plus léger
  if (document.hidden) niveau = vise;   // page cachée : tout se pose
  rangeTout(); if (niveau !== vise) return part();   // il reste un volet à tourner
  range(); dispatchEvent(new Event('porte-posee'));
}
document.addEventListener('visibilitychange', () => { if (document.hidden && route) { route.sens = route.ouvre === vise > route.rang ? 1 : -1; arrive(route); } });
// Ce qui tourne en ce moment : le rang du volet, et s'il est en train de s'ouvrir.
export const mouvement = () => route && { rang: route.rang, ouvre: route.ouvre === route.sens > 0 };
range();
