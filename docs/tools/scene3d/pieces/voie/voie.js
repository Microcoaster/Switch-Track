// La voie, pièce par pièce : deux rails gris fendus, une épine noire, des traverses noires enfilées dessus.
//
// D'où viennent les formes :
// - la section de la traverse, du rail et de l'œil de l'épine est celle des bouts de voie du Switch Track lui-même (modeles/switch.glb) :
//   les rails y sont des tubes fendus vers l'intérieur, clipsés sur la tête ronde de chaque traverse ;
// - la traverse porteuse, celle qui se monte sur un support, suit la « Befestigungsschwelle » du kit et les photos ;
// - les couleurs sont celles des photos du produit : rails gris clair et lisses, épine et traverses noires.
// Le pas des traverses n'est coté nulle part : 9,9 mm dans le kit (cotes volontairement fausses), entre 9 et 11,6 mm sur les photos.
//
// Repère : x le long de la voie, y vers la gauche, z vers le haut, l'origine au milieu des deux rails. Millimètres.
import * as T from 'three';
import { maille, union, moins, commun, symetrique, cylindre, prisme, pave } from '../train/outils.js';

export const PAS_TRAVERSE = 10;
export const EPINE = [-10.98, 2];                                // hauteur de l'axe, rayon
export const RAIL = { rayon: 1.6, paroi: .68, fente: 39 };       // la fente s'ouvre de 39° de part et d'autre de l'horizontale, vers l'intérieur
export const COULEURS = { rail: '#b2b5b9', noir: '#1f2123' };

// c = { Y, rail } : la distance de l'axe à un rail, le rayon du rail
const demi = ({ Y }, z) => p => [p[0] > 6 ? p[0] + Y - 9.2 : p[0], p[1], ...(p[2] ? [p[2]] : [])];
const bras = c => [[-1, -2.15], [1.5, -2.15, .8], [2.69, -1.96], [3.79, -1.4], [6.43, .45, .8], [7.17, .73], [7.86, .77], [8.15, .68], [8.38, .5], [9, .46], [9, -.46], [8.38, -.5], [8.13, -.78], [7.48, -.86], [6.81, -1.12], [6.11, -1.75, .3], [5.85, -2.26, .5]].map(demi(c));
const tetes = (c, x) => { const r = c.rail - RAIL.paroi - .04; return cylindre('x', [c.Y, 0], r, -x, x, .2); };
const [ZE, RE] = EPINE;

// la traverse courante : une fourche ajourée, une tête ronde dans chaque rail, un œil fendu autour de l'épine
export function traverse(c, x = 1.5) {
  const plein = prisme('x', [...bras(c), [3.14, -10.25], [3.1, -11.6], [-1, -11.6]], -x, x, .2);
  const jour = prisme('x', [[-1, -3.43], [3.82, -3.43, .55], [3.78, -4.6], [2.5, -8.48, .5], [1.6, -8.4, .4], [.8, -8.02], [-1, -7.93]], -x - 1, x + 1, 0);
  let s = symetrique(union(.02, moins(.15, plein, jour), tetes(c, x)));
  s = union(.4, s, cylindre('x', [0, ZE], 3.28, -x, x, .2));
  return moins(.05, s, cylindre('x', [0, ZE], RE + .03, -x - 1, x + 1, 0), prisme('x', [[-.5, -15], [-.5, -13.5, .1], [-1.4, -12.4], [1.4, -12.4], [.5, -13.5, .1], [.5, -15]], -x - 1, x + 1, 0));
}
// la traverse porteuse : la même fourche, un étrier ouvert à cheval sur l'épine, deux pieds qui entrent dans la tête du support
export const FACE = -14.6, FOND = -15.8;                          // le dessus de la tête, le fond de son logement
export function traversePorteuse(c) {
  const x = 1.5, corps = moins(.15, prisme('x', [...bras(c), [3.3, -9.6], [-1, -9.6]], -x, x, .2), prisme('x', [[-1, -4.3], [3.5, -4.3, .4], [1.75, -7.9, .3], [-1, -7.7]], -3, 3, 0));
  const jambe = prisme('x', [[-1, -8.4], [3.2, -8.4], [3.4, -9.7], [5.3, -13.6, .4], [5.3, FOND + .05], [2.45, FOND + .05], [2.45, -11.4], [-1, -11.4]], -2, 2, .2);
  let s = symetrique(union(.25, union(.02, corps, tetes(c, x)), jambe));
  s = union(.2, s, commun(.1, cylindre('x', [0, ZE], 3.3, -2.7, 2.7, .2), pave(-3, 3, -4, 4, -13.2, -7, 0)));
  return moins(.05, s, cylindre('x', [0, ZE], RE + .03, -4, 4, 0), pave(-4, 4, -RE - .03, RE + .03, -17, ZE, 0));
}

const cle = c => `${c.Y}/${c.rail}`;
export const geoTraverse = (c, detail) => maille(`traverse ${cle(c)}`, detail, () => traverse(c));
export const geoPorteuse = (c, detail) => maille(`traverse porteuse ${cle(c)}`, detail, () => traversePorteuse(c));

// le contour d'un rail, dans le plan (vers l'extérieur, vers le haut) : un C
function profilRail(r, n) {
  const e = r - RAIL.paroi, a = Math.PI - RAIL.fente * Math.PI / 180, l = [];
  for (let i = 0; i <= n; i++) { const t = -a + 2 * a * i / n; l.push([r * Math.cos(t), r * Math.sin(t)]); }
  for (let i = 0; i <= n; i++) { const t = a - 2 * a * i / n; l.push([e * Math.cos(t), e * Math.sin(t)]); }
  return l;
}
const rond = (r, n) => Array.from({ length: n }, (_, i) => [r * Math.cos(i * 2 * Math.PI / n), r * Math.sin(i * 2 * Math.PI / n)]);

// Tire une section fermée le long de la voie. repere(s) rend { p, t, n } ; la section est posée à (y, z) et son premier axe tourné vers `sens`.
// Une ligne droite ne prend que deux anneaux, une courbe un tous les 2,5 mm.
export function etire(repere, s0, s1, section, y, z, sens = 1) {
  const v = a => new T.Vector3(...a), fr = s => { const o = repere(s), t = v(o.t), n = v(o.n); return { p: v(o.p), t, n, b: new T.Vector3().crossVectors(n, t) }; };
  const k = Math.max(1, Math.ceil((s1 - s0) / 2.5)), tout = Array.from({ length: k + 1 }, (_, i) => fr(s0 + (s1 - s0) * i / k)), anneaux = tout.filter((q, i) => !i || i === k || q.t.angleTo(tout[i - 1].t) > 1e-5 || q.t.angleTo(tout[i + 1].t) > 1e-5);
  const m = section.length, P = [], N = [], I = [], pli = Math.cos(.7), nor = section.map((a, i) => { const b = section[(i + 1) % m], d = [b[1] - a[1], a[0] - b[0]], l = Math.hypot(...d); return [d[0] / l, d[1] / l]; });
  const mixe = (a, b) => { if (a[0] * b[0] + a[1] * b[1] < pli) return a; const d = [a[0] + b[0], a[1] + b[1]], l = Math.hypot(...d); return [d[0] / l, d[1] / l]; };
  const pose = (q, [u, w]) => q.p.clone().addScaledVector(q.b, y + sens * u).addScaledVector(q.n, z + w), dir = (q, [u, w]) => new T.Vector3().addScaledVector(q.b, sens * u).addScaledVector(q.n, w);
  for (let i = 0; i < m; i++) {                                  // une bande par côté de la section
    const j = (i + 1) % m, na = mixe(nor[i], nor[(i + m - 1) % m]), nb = mixe(nor[i], nor[j]), o = P.length / 3;
    for (const q of anneaux) { P.push(...pose(q, section[i]), ...pose(q, section[j])); N.push(...dir(q, na), ...dir(q, nb)); }
    for (let a = 0; a < anneaux.length - 1; a++) { const e = o + 2 * a, l = [e, e + 1, e + 3, e, e + 3, e + 2]; if (sens < 0) l.reverse(); I.push(...l); }
  }
  const bouts = T.ShapeUtils.triangulateShape(section.map(a => new T.Vector2(...a)), []);
  for (const [q, c] of [[anneaux[0], -1], [anneaux.at(-1), 1]]) { const o = P.length / 3; for (const a of section) { P.push(...pose(q, a)); N.push(...q.t.clone().multiplyScalar(c)); } for (const f of bouts) { const l = f.map(i => o + i); if (c * sens < 0) l.reverse(); I.push(...l); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
}
export const rail = (c, repere, s0, s1, cote, n = 40) => etire(repere, s0, s1, profilRail(c.rail, n), cote * c.Y, 0, cote);
export const epine = (repere, s0, s1, n = 32) => etire(repere, s0, s1, rond(RE, n), 0, ZE);

// Un tronçon de voie. s0 et s1 bornent les rails ; l'épine peut dépasser, pour entrer dans la pièce voisine.
// `porteuses` : les abscisses des traverses porteuses, qui prennent la place des traverses courantes.
export function troncon({ c, repere, s0, s1, premiere = PAS_TRAVERSE / 2, avant = 0, apres = 0, porteuses = [], gris, noir, detail = 'moyen', geo }) {
  const g = new T.Group(), n = detail === 'leger' ? 20 : 48, met = (nom, geometrie, m) => { const o = new T.Mesh(geometrie, m); o.name = nom; o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  met('rail gauche', rail(c, repere, s0, s1, 1, n), gris); met('rail droit', rail(c, repere, s0, s1, -1, n), gris); met('épine', epine(repere, s0 - avant, s1 + apres, n), noir);
  const pose = s => { const o = repere(s), t = new T.Vector3(...o.t), z = new T.Vector3(...o.n); return new T.Matrix4().makeBasis(t, new T.Vector3().crossVectors(z, t), z).setPosition(...o.p); };
  const serie = (nom, geometrie, l) => { if (!l.length) return null; const im = new T.InstancedMesh(geometrie, noir, l.length); l.forEach((s, i) => im.setMatrixAt(i, pose(s))); im.name = nom; im.castShadow = im.receiveShadow = true; im.computeBoundingSphere(); g.add(im); return im; };
  // entre deux traverses porteuses, le pas s'ajuste un peu pour tomber juste sur la suivante
  const l = [], tenues = [...porteuses].sort((a, b) => a - b); let s = s0 + premiere;
  for (const q of tenues) { const k = Math.max(1, Math.round((q - s) / PAS_TRAVERSE)), e = (q - s) / k; for (let i = 0; i < k; i++) l.push(s + i * e); s = q + PAS_TRAVERSE; }
  for (; s < s1 - 1.6; s += PAS_TRAVERSE) l.push(s);
  g.name = 'voie'; const traverses = serie('traverse', geo || geoTraverse(c, detail), l); if (porteuses.length) serie('traverse porteuse', geoPorteuse(c, detail), porteuses);
  return { groupe: g, traverses, abscisses: l };
}
