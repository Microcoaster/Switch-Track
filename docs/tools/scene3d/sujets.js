// Ce que train.html sait montrer.
import * as T from 'three';
import { wagon } from './pieces/wagon.js';

// un tronçon de voie : deux rails, un câble central, des traverses
export function voie(x0, x1) {
  const g = new T.Group(), gris = new T.MeshStandardMaterial({ color: '#b2b5b9', roughness: .34, metalness: .25 }), noir = new T.MeshStandardMaterial({ color: '#1d1e20', roughness: .6 }), L = x1 - x0, xm = (x0 + x1) / 2;
  const met = (geo, mat, x, y, z) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; };
  for (const c of [-1, 1]) met(new T.CylinderGeometry(1.6, 1.6, L, 40).rotateZ(Math.PI / 2), gris, xm, c * 9.5, 0);
  met(new T.CylinderGeometry(2, 2, L, 32).rotateZ(Math.PI / 2), noir, xm, 0, -10.8);
  return g;
}

export async function sujet(nom, vue) {
  const g = new T.Group();
  if (nom === 'train') {
    g.add(voie(-150, 40)); const X = 26.9;                             // l'essieu avant de l'ancien train est à 26,9 mm du centre du premier wagon
    for (let i = 0; i < 3; i++) { const w = wagon(T, i, 3); w.position.x = -43 * i - X; g.add(w); }
    if (vue.voie === false) g.remove(g.children[0]);
    return g;
  }
  throw new Error(`sujet inconnu : ${nom}`);
}
