// La visserie. L'axe est z ; la tête est du côté de z > 0, l'appui sous tête à z = 0, la tige descend.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { tour, moule, moins, union, cylindre, prisme, pave, commun, sphere, demi } from './outils.js';

const memo = new Map(), une = (c, f) => { if (!memo.has(c)) memo.set(c, f()); return memo.get(c); };
const boite = g => { g.computeBoundingBox(); g.computeBoundingSphere(); return g; };
const uni = g => { for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'usure'].includes(n)) g.deleteAttribute(n); return g; };

// une tige filetée : un vrai pas d'hélice
export function filet(r, pas, z0, z1, detail) {
  const n = detail === 'fin' ? 28 : detail === 'leger' ? 10 : 14, m = Math.max(2, Math.round((z1 - z0) / pas * (detail === 'leger' ? 2 : detail === 'fin' ? 6 : 4))), h = pas * .54, p = [], u = [], ix = [];
  for (let i = 0; i <= m; i++) for (let j = 0; j <= n; j++) {
    const z = z0 + (z1 - z0) * i / m, a = j / n * 2 * Math.PI, f = ((z / pas - j / n) % 1 + 1) % 1, dent = Math.min(1, Math.abs(f - .5) * 2.6), bout = Math.min(1, (z - z0) / .35);
    const R = (r - h * dent) * (.72 + .28 * bout); p.push(R * Math.cos(a), R * Math.sin(a), z); u.push(dent * .8, 0);
  }
  for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { const a = i * (n + 1) + j, b = a + n + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); }
  const c = p.length / 3; p.push(0, 0, z0 - .05); u.push(0, 0); p.push(0, 0, z1); u.push(0, 0); for (let j = 0; j < n; j++) ix.push(c, j + 1, j, c + 1, m * (n + 1) + j, m * (n + 1) + j + 1);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('usure', new T.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
// vis M2 à tête cylindrique, six pans creux de 1,5
export const sixPans = ({ L = 4, D = 2, tete = 3.7, h = 1.9, cle = 1.5 } = {}, detail = 'moyen') => une(`6p ${L} ${D} ${tete} ${detail}`, () => {
  const a = cle / Math.sqrt(3), hexa = Array.from({ length: 6 }, (_, i) => [a * Math.cos(i * Math.PI / 3), a * Math.sin(i * Math.PI / 3)]);
  const T1 = moule(moins(.05, cylindre('z', [0, 0], tete / 2, 0, h, .16), prisme('z', hexa, h - 1.05, h + 2, .02)), [detail === 'leger' ? .16 : .09, detail === 'fin' ? .004 : .008]);
  return boite(mergeGeometries([uni(T1), uni(filet(D / 2, .4, -L, .02, detail))]));
});
// petite vis à tête fendue, qui serre les deux demi-coquilles
export const fendue = ({ L = 5, D = 1.1, tete = 1.8, h = .75 } = {}, detail = 'moyen') => une(`f ${L} ${D} ${tete} ${detail}`, () => {
  const dome = commun(.06, cylindre('z', [0, 0], tete / 2, 0, h, .06), sphere([0, 0, h - 1.75], 1.75));
  const T1 = moule(moins(.04, dome, pave(-2, 2, -.17, .17, h - .38, h + 1, .02)), [detail === 'leger' ? .12 : .06, detail === 'fin' ? .003 : .006]);
  return boite(mergeGeometries([uni(T1), uni(filet(D / 2, .25, -L, .02, detail))]));
});
// un axe : une goupille d'acier chanfreinée, centrée
export const goupille = (d, L, detail = 'moyen') => une(`g ${d} ${L} ${detail}`, () => { const r = d / 2 - .01, c = .12, h = L / 2; return tour([[0, -h], [r - c, -h], [r, -h + c], [r, h - c], [r - c, h], [0, h]], detail === 'leger' ? 14 : 28); });

export function build(T, { type = 'sixPans', detail = 'fin', matieres, ...p }) { return new T.Mesh({ sixPans, fendue }[type](p, detail), matieres.visserie); }
