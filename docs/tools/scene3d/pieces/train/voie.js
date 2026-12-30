// Un tronçon de voie droite pour présenter le train : deux rails, le câble central, des traverses en V tous les 14,2 mm.
// Ce n'est pas la voie du circuit de démonstration (circuit.js), seulement de quoi poser le train.
import * as T from 'three';
import { maille, union, moins, symetrique, cylindre, prisme, tige, pave } from './outils.js';
import { cotes as calcule } from './cotes.js';

export const PAS_TRAVERSE = 14.2, CABLE = [-10.8, 2];
export function traverse(c) {
  const Y = c.Y, [zc, rc] = CABLE, r = c.rail;
  const profil = prisme('x', [[-1, zc - .4], [1.2, zc - .4], [Y - 3.7, -4.1, 1], [Y - 3, -1.8, .5], [Y - 1.4, -.9, .6], [Y - 1.1, .2, .4], [Y - 1.8, .3, .4], [Y - 3.6, -1.9, 2.2], [-1, -3.3]], -1.2, 1.2, .3);
  let s = symetrique(union(.6, moins(.4, profil, prisme('x', [[-1, -4.6], [4.4, -3.8, 1], [1.7, zc + 2.2, .6], [-1, zc + 2.4]], -3, 3, 0)), pave(-1.2, 1.2, Y - 2.4, Y - 1, -1, .75, .3)));
  s = union(.5, s, cylindre('x', [0, zc], rc + .8, -1.2, 1.2, .3));
  return moins(.05, s, symetrique(tige([-5, Y, 0], [5, Y, 0], r - .02)), tige([-5, 0, zc], [5, 0, zc], rc - .02));
}
// { groupe, repere } : la voie de x0 à x1, et la fonction que `place` attend
export function voie({ x0 = -180, x1 = 60, detail = 'moyen', cotes = {}, rail = '#b2b5b9', noir = '#1f2123', geo } = {}) {
  const c = calcule(cotes), g = new T.Group(), L = x1 - x0, xm = (x0 + x1) / 2, met = (geo, m) => { const o = new T.Mesh(geo, m); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  const gris = new T.MeshStandardMaterial({ color: rail, roughness: .36, metalness: .25 }), sombre = new T.MeshStandardMaterial({ color: noir, roughness: .62 }), n = detail === 'leger' ? 20 : 40;
  const tube = (r, e, y, z, m) => { const s = new T.Shape().absarc(0, 0, r, 0, 2 * Math.PI), t = new T.Path().absarc(0, 0, e, 0, 2 * Math.PI, true); s.holes.push(t); return met(new T.ExtrudeGeometry(s, { depth: L - .3, bevelThickness: .15, bevelSize: .15, bevelOffset: -.15, bevelSegments: 2, curveSegments: n }).rotateY(Math.PI / 2).translate(x0 + .15, y, z), m); };
  for (const s of [1, -1]) tube(c.rail, .7, s * c.Y, 0, gris); tube(CABLE[1], .9, 0, CABLE[0], sombre);
  const k = Math.floor((L - 8) / PAS_TRAVERSE) + 1, im = new T.InstancedMesh(geo || maille(`traverse ${c.cle}`, detail, () => traverse(c)), sombre, k), M = new T.Matrix4(), d0 = xm - (k - 1) * PAS_TRAVERSE / 2;
  for (let i = 0; i < k; i++) im.setMatrixAt(i, M.makeTranslation(d0 + i * PAS_TRAVERSE, 0, 0)); im.castShadow = im.receiveShadow = true; im.computeBoundingSphere(); g.add(im); g.name = 'voie';
  return { groupe: g, traverses: im, matieres: [gris, sombre], repere: s => ({ p: [s, 0, 0], t: [1, 0, 0], n: [0, 0, 1] }) };
}
