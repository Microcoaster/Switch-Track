// Les supports de voie, pièce par pièce, et de quoi les assembler comme les vrais : rien n'est étiré, chaque longueur est une suite de tubes du kit.
//
// Le Switch Track est posé sur de vraies pièces du kit : tube, articulation (Joint A), manchon (Joint C), embase à six pions, pied, boulon.
// On les reprend telles quelles dans sa maquette. Les autres tubes sont le même, à une autre longueur.
// Trois pièces n'y sont pas et sont modélisées ici, d'après le kit et les photos : la tête de voie, le collier articulé (Joint B), le collier à embout (Joint F).
//
// Le chevalet en A suit la notice du Legacy Kit (pages 11, 14 et 26) : un tube A couché, une articulation à chaque bout, une jambe de chaque côté,
// et au milieu un collier qui porte la tête de voie. Les longueurs des tubes D et E sont celles de la notice (page 8).
//
// Déduit, faute de cote : les longueurs des pieds B, C et D (proportions du kit, à l'échelle du pied A), la hauteur de la tête (mesurée sur le dessin
// de la notice, page 6, à l'échelle de son embout) et l'enfoncement d'une embase sur une plaque de sol.
import * as T from 'three';
import { maille, union, moins, commun, cylindre, tige, pave, prisme } from '../train/outils.js';
import { EPINE, FACE, FOND } from './voie.js';

const V = (x, y, z) => new T.Vector3(x, y, z), X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1);
export const TUBES = { A: 22.65, B: 36.65, C: 59.38, D: 96, E: 156 };
export const PIEDS = { A: 38.1, B: 54, C: 79.7, D: 121.3 };      // du centre du pied au bout de sa languette
export const ENCOCHE = 13.6;                                     // de l'axe de la chaîne au fond d'une encoche
export const PIVOT = 8.05, JEU = 2.1;                            // d'un boulon au bout du tube ; entre deux tubes, l'épaisseur du manchon
export const PIVOT_COLLIER = 14.9, PIVOT_PIED = 16.35;           // du tube serré au boulon ; du sol au boulon d'un pied
export const TETE = 9.5, BAS_TETE = FACE - TETE, PIVOT_TETE = -(BAS_TETE - .65 - PIVOT);           // hauteur de la tête ; des rails au boulon de l'articulation enfichée dessous
export const COLLIER_TETE = 8.45 - BAS_TETE;                     // des rails à l'axe du tube, quand la tête est sur un collier à embout
export const SUR_PLAQUE = { embase: 6.4, pivot: PIVOT_PIED + 6.4 };       // ce que la plaque de sol ajoute

// ───────────── les pièces modélisées ─────────────
const RAYON_TUBE = 6.01;
// La tête : un cône à douze nervures, un plateau à douze boutons, un berceau où repose l'épine. Elle reçoit un embout par-dessous.
function tete() {
  const b = FACE - TETE; let s = union(.3, cylindre('z', [0, 0], 5.95, b, FACE - .5, .1), cylindre('z', [0, 0], 6.2, b, b + 1.3, .2), cylindre('z', [0, 0], 8.97, FACE - 1.55, FACE, .25));
  for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6, co = Math.cos(a), si = Math.sin(a), n = prisme('y', [[5, b + .5], [6.2, b + .5], [8.5, FACE - 1.8], [8.5, FACE - .6], [5, FACE - .6]], -.55, .55, .12); s = union(.12, s, { b: [-9, -9, b, 9, 9, FACE], d: (x, y, z) => n.d(co * x + si * y, co * y - si * x, z) }); }
  s = moins(.1, s, pave(-3.4, 3.4, -5.7, 5.7, FOND, FACE + 1, .2));
  s = union(.1, s, pave(-2.9, 2.9, -1.95, 1.95, FOND - .4, -11.9, .15)); s = moins(.05, s, cylindre('x', [0, EPINE[0]], EPINE[1] + .02, -5, 5, 0));
  for (let k = 0; k < 12; k++) { const a = (k + .5) * Math.PI / 6, c = [7.57 * Math.cos(a), 7.57 * Math.sin(a)]; s = union(.03, s, cylindre('z', c, .95, FACE - .3, FACE + .45, .08), cylindre('z', c, .6, FACE, FACE + .95, .08)); }
  return moins(.1, s, union(.05, cylindre('z', [0, 0], 5.03, b - 1, b + 7.45, .1), cylindre('z', [0, 0], 5.45, b - 1, b + .5, .1)));
}
// la bague commune aux deux colliers : axe z, serrée sur un tube
const bague = () => cylindre('z', [0, 0], 7.35, -5.85, 5.85, .3), alesage = () => cylindre('z', [0, 0], RAYON_TUBE + .02, -8, 8, 0);
// le Joint B : une demi-chape du côté -y, percée pour le boulon d'axe y
function collierArticule() {
  const p = PIVOT_COLLIER, chape = commun(.08, tige([4, 0, 0], [p, 0, 0], 5.85), pave(-1, 25, -8, -.03, -7, 7, 0));
  let s = union(.15, bague(), cylindre('x', [0, 0], 5.85, 5, 8.3, .3), chape, cylindre('y', [p, 0], 3.95, -6.25, -2, .2));
  s = moins(.1, s, alesage(), cylindre('y', [p, 0], 1.6, -9, 1, 0)); return moins(.1, s, cylindre('y', [p, 0], 2.95, -9, -3.2, .1));
}
// le Joint F : un embout qui entre dans une tête ou dans un tube
const collierEmbout = () => moins(.1, union(.15, bague(), cylindre('x', [0, 0], 5.85, 5, 8.3, .3), cylindre('x', [0, 0], 4.95, 7, 15.7, .8)), alesage());

// ───────────── les pièces reprises dans la maquette ─────────────
// Un groupe de la maquette mélange plusieurs pièces : on les sépare en morceaux d'un seul tenant, et on prend ceux qui tiennent dans une boîte.
function morceaux(groupe) {
  groupe.updateWorldMatrix(true, true); const l = [], v = V(0, 0, 0);
  groupe.traverse(o => {
    if (!o.isMesh) return; const g = o.geometry, p = g.attributes.position, q = g.attributes.normal, n = p.count, ix = g.index ? g.index.array : Array.from({ length: n }, (_, i) => i), P = new Float32Array(3 * n), N = new Float32Array(3 * n), M = o.matrixWorld, R = new T.Matrix3().getNormalMatrix(M), ids = new Map(), pere = [], id = [];
    for (let i = 0; i < n; i++) { v.fromBufferAttribute(p, i).applyMatrix4(M).toArray(P, 3 * i); const c = [0, 1, 2].map(k => Math.round(P[3 * i + k] * 50)).join(); if (!ids.has(c)) { ids.set(c, pere.length); pere.push(pere.length); } id.push(ids.get(c)); v.fromBufferAttribute(q, i).applyMatrix3(R).normalize().toArray(N, 3 * i); }
    const f = i => { while (pere[i] !== i) i = pere[i] = pere[pere[i]]; return i; }; for (let i = 0; i < ix.length; i += 3) { const a = f(id[ix[i]]); pere[f(id[ix[i + 1]])] = a; pere[f(id[ix[i + 2]])] = a; }
    const m = new Map(); for (let i = 0; i < ix.length; i += 3) { const r = f(id[ix[i]]); let e = m.get(r); if (!e) l.push(e = { p: [], n: [], b: new T.Box3() }), m.set(r, e); for (let k = 0; k < 3; k++) { const j = 3 * ix[i + k]; e.p.push(P[j], P[j + 1], P[j + 2]); e.n.push(N[j], N[j + 1], N[j + 2]); e.b.expandByPoint(v.fromArray(P, j)); } }
  });
  return l;
}
function extrait(l, a, b, origine, taille = 0) {                  // les morceaux contenus dans la boîte [a, b], ramenés à `origine`
  const B = new T.Box3(V(...a), V(...b)), m = l.filter(m => B.containsBox(m.b) && m.p.length > 9 * taille), p = m.flatMap(m => m.p), n = m.flatMap(m => m.n);
  if (!p.length) throw new Error(`rien dans la boîte ${a} ${b} : la maquette a changé`);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); return g.translate(-origine[0], -origine[1], -origine[2]);
}
const deplace = (g, axe, f) => { g = g.clone(); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setComponent(i, axe, f(p.getComponent(i, axe))); return g; };

// Toutes les pièces, chacune dans son repère :
//   tube : axe z, de 0 à sa longueur ;  manchon : axe z, le milieu de sa collerette à 0 ;  boulon : axe x, tête et écrou de part et d'autre de 0
//   articulation : le boulon à 0, l'embout vers -z, la demi-chape du côté +x ;  embase : axe z, posée à 0
//   pied : le sol à 0, le centre du disque à l'origine, la languette vers +y ;  tête : le repère de la voie ;  colliers : le tube serré sur l'axe z, le départ vers +x
export function kit(maquette, detail = 'moyen') {
  const xa = maquette.axe, D = morceaux(maquette.pieces.pieds_droite), G = morceaux(maquette.pieces.pieds_gauche), B = morceaux(maquette.pieces.boulons_droite), p = {};
  const c = extrait(G, [129, 355, 13], [142, 368.5, 73], [135.531, 361.919, 13.2], 1000), C = TUBES.C;
  for (const [k, L] of Object.entries(TUBES)) p[`tube ${k}`] = deplace(c, 2, z => (z < C / 2 ? Math.min(z, L / 2 - 1) : L - Math.min(C - z, L / 2 - 1)));
  p.manchon = extrait(G, [126.5, 353, -.1], [144.5, 371, 24.5], [135.531, 361.919, 12.15], 9000);
  p.articulation = extrait(D, [272, 339, 0], [285, 351.8, 22.6], [xa, 345.32, PIVOT_PIED], 5000);
  p.embase = extrait(D, [263.5, 332.5, 4.1], [293.5, 358.5, 14], [xa, 345.32, 4.2]);
  const pied = extrait(D, [262, 329, 0], [295, 383.6, 10.6], [xa, 345.32, 0], 5000); for (const [k, L] of Object.entries(PIEDS)) p[`pied ${k}`] = deplace(pied, 1, y => (y < 17 ? y : y > 27 ? y + L - PIEDS.A : y + (L - PIEDS.A) * (y - 17) / 10));
  p.boulon = extrait(B, [271.9, 342.4, 13.1], [285.3, 348.3, 19.6], [xa, 345.32, PIVOT_PIED]);
  p['tête'] = maille('tête', detail, tete);
  p['collier articulé'] = maille('collier articulé', detail, collierArticule); p['collier à embout'] = maille('collier à embout', detail, collierEmbout);
  return p;
}

// ───────────── l'assemblage ─────────────
const repere = (o, x, z) => new T.Matrix4().makeBasis(x, new T.Vector3().crossVectors(z, x), z).setPosition(o);
const plus = (p, u, s) => p.clone().addScaledVector(u, s);
const longueur = l => l.reduce((s, k) => s + TUBES[k], 0) + JEU * (l.length - 1);
export const portee = l => longueur(l) + 2 * PIVOT;               // d'un boulon à l'autre, pour une suite de tubes
// Le chevalet en A sous une voie à plat : un tube A en travers, deux jambes de deux tubes A, deux pieds A. Rien n'y est réglable en hauteur :
// ces pièces fixent celle du tube couché, donc celle des rails.
const CHEVALET = { travers: ['A'], jambe: ['A', 'A'], pied: 'A' }, DEMI = portee(CHEVALET.travers) / 2;
const COUCHE = PIVOT_PIED + Math.sqrt(portee(CHEVALET.jambe) ** 2 - (ENCOCHE + PIEDS[CHEVALET.pied] - DEMI) ** 2);
export const HAUTEUR_VOIE = COUCHE + COLLIER_TETE;
// les suites de tubes possibles, de `max` tubes au plus, dont la portée est la plus proche de d
export const SUITES = (function () { const r = [], k = Object.keys(TUBES).reverse(); (function f(i, l) { if (l.length) r.push(l); if (l.length < 6) for (let j = i; j < k.length; j++) f(j, [...l, k[j]]); })(0, []); return r; })();

export class Montage {
  constructor() { this.poses = new Map(); }
  met(nom, M) { const l = this.poses.get(nom); if (l) l.push(M); else this.poses.set(nom, [M]); }
  // une articulation au boulon p : son embout part vers u, sa demi-chape est du côté ax
  articulation(p, u, ax) { this.met('articulation', repere(p, ax, u.clone().negate())); }
  boulon(p, ax) { const z = Math.abs(ax.z) > .9 ? X : Z, y = new T.Vector3().crossVectors(z, ax).normalize(); this.met('boulon', repere(p, ax, new T.Vector3().crossVectors(ax, y))); }
  // des tubes bout à bout depuis p, vers u ; un manchon entre deux
  tubes(p, u, l) { const x = new T.Vector3().crossVectors(Math.abs(u.y) > .9 ? X : Y, u).normalize(); let s = 0; l.forEach((k, i) => { this.met(`tube ${k}`, repere(plus(p, u, s), x, u)); s += TUBES[k]; if (i < l.length - 1) { this.met('manchon', repere(plus(p, u, s + JEU / 2), x, u)); s += JEU; } }); return plus(p, u, s); }
  // une barre entre deux boulons : une articulation à chaque bout, les tubes entre les deux. ap et aq : le côté de la demi-chape.
  barre(p, q, l, ap, aq) {
    const u = q.clone().sub(p), d = u.length(); u.divideScalar(d); const e = Math.abs(d - portee(l)); if (e > .02) throw new Error(`une barre ${l.join('+')} de ${portee(l).toFixed(2)} mm ne va pas entre deux boulons distants de ${d.toFixed(2)} mm`);
    this.articulation(p, u, ap); this.articulation(q, u.clone().negate(), aq); this.tubes(plus(p, u, PIVOT), u, l);
  }
  // un pied relié à la chaîne : base = le point de l'axe de la chaîne au droit d'une encoche, cote = la direction du pied. Rend son boulon ; ax est l'axe de ce boulon.
  pied(base, cote, k, ax) { const o = plus(base, cote, ENCOCHE + PIEDS[k]).setZ(0), y = cote.clone().negate(), x = new T.Vector3().crossVectors(y, Z); this.met(`pied ${k}`, new T.Matrix4().makeBasis(x, y, Z).setPosition(o)); this.met('embase', repere(o.clone().setZ(4.2), x, Z)); const p = o.clone().setZ(PIVOT_PIED); this.articulation(p, Z.clone().negate(), ax); this.boulon(p, ax); return p; }
  static boulonPied(base, cote, k) { return plus(base, cote, ENCOCHE + PIEDS[k]).setZ(PIVOT_PIED); }
  // une embase dans une douille de la chaîne, avec une articulation
  douille(base, ax) { this.met('embase', repere(base.clone().setZ(4.2 + SUR_PLAQUE.embase), X, Z)); const p = base.clone().setZ(SUR_PLAQUE.pivot); this.articulation(p, Z.clone().negate(), ax); this.boulon(p, ax); return p; }
  // un collier articulé serré en c sur un tube d'axe u, tourné vers le point q. Rend { p, ax } : son boulon, et le côté où vient la barre.
  collier(c, u, q, pose = true) { const r = q.clone().sub(c); r.addScaledVector(u, -r.dot(u)).normalize(); const p = plus(c, r, PIVOT_COLLIER), ax = new T.Vector3().crossVectors(u, r); if (pose) { this.met('collier articulé', repere(c, r, u)); this.boulon(p, ax); } return { p, ax }; }
  // un collier à embout serré en c sur un tube d'axe u, son embout vers r
  embout(c, u, r) { this.met('collier à embout', repere(c, r, u)); }
  // un chevalet en A au-dessus de base, en travers de la direction t
  chevalet(base, t) {
    const n = t.clone().negate(), lat = new T.Vector3().crossVectors(Z, t).normalize(), hauts = [];
    for (const c of [1, -1]) { const cote = lat.clone().multiplyScalar(c), q = this.pied(base, cote, CHEVALET.pied, t), h = plus(base, cote, DEMI).setZ(COUCHE); this.barre(q, h, CHEVALET.jambe, n, n); this.boulon(h, t); hauts.push(h); }
    this.barre(hauts[0], hauts[1], CHEVALET.travers, t, t);
    const o = base.clone().setZ(COUCHE); this.embout(o, lat, Z); this.met('tête', repere(o.setZ(HAUTEUR_VOIE), t, Z));
  }
  groupe(pieces, noir, acier) {
    const g = new T.Group(); g.name = 'supports';
    for (const [nom, l] of this.poses) { const im = new T.InstancedMesh(pieces[nom], nom === 'boulon' ? acier : noir, l.length); l.forEach((M, i) => im.setMatrixAt(i, M)); im.name = nom; im.castShadow = im.receiveShadow = true; im.computeBoundingSphere(); im.frustumCulled = false; g.add(im); }
    return g;
  }
}
// un zéro de f entre a et b
export const zero = (f, a, b) => { let fa = f(a); if (fa * f(b) > 0) return null; for (let i = 0; i < 60; i++) { const m = (a + b) / 2, v = f(m); if (v * fa > 0) { a = m; fa = v; } else b = m; } return (a + b) / 2; };
