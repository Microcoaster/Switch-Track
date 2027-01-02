// Les pièces à imprimer, lues dans impression-3d/, pour les images de ce dossier.
//   entieres  le châssis, le support et le couvercle du capteur, à leur place dans le module
//   plateau_1 à plateau_7  les pièces posées comme sur le plateau de l'imprimante, plaque comprise
//   loge, capteur, couvercle, vis_couvercle  le détail du capteur, étape par étape
import * as T from 'three';
import { STLLoader } from 'three/addons/loaders/STLLoader.js';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

const NOIR = () => new T.MeshStandardMaterial({ color: '#252528', roughness: .5, side: T.DoubleSide });
const RAIL = () => new T.MeshStandardMaterial({ color: '#e4e9ed', roughness: .4, side: T.DoubleSide });
const mat = (color, metalness = 0, roughness = .5) => new T.MeshStandardMaterial({ color, metalness, roughness, side: T.DoubleSide });
const COTE = 220, XS = 265.2, Y = 397;                              // le plateau de la K1C ; le centre du capteur

const maille = (g, m) => { const o = new T.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; };
const lis = async f => toCreasedNormals(await new STLLoader().loadAsync(`/impression-3d/${f}.stl`), .45);
const boite = (x0, x1, y0, y1, z0, z1) => new T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);

// un boîtier TO-92 LPG couché, la face marquée en haut, ses trois pattes et ses trois fils
function capteur() {
  const g = new T.Group(), f = new T.Shape([[-2, 0], [2, 0], [2, .76], [1.24, 1.52], [-1.24, 1.52], [-2, .76]].map(p => new T.Vector2(...p)));
  g.add(maille(new T.ExtrudeGeometry(f, { depth: 3.15, bevelEnabled: false }).applyMatrix4(new T.Matrix4().set(0, 0, 1, XS - 1.575, 1, 0, 0, Y, 0, 1, 0, 96.98, 0, 0, 0, 1)), mat('#0b0c0e', 0, .32)));
  for (const [k, c] of [[-1, '#b11919'], [0, '#3a3b3f'], [1, '#d9b21c']]) {
    const y = Y + k * 1.27, x = 270.6 + k * 1.15; g.add(maille(boite(XS + 1.5, 270, y - .21, y + .21, 97.3, 97.73), mat('#cfd2d6', .9, .3)));
    const c3 = new T.CatmullRomCurve3([[269.2, y, 97.5], [270.3, y, 97.25], [x, 399.4, 95.1], [x, 402.5, 94.8], [x, 406, 92], [x, 409, 80]].map(p => new T.Vector3(...p)));
    g.add(maille(new T.TubeGeometry(c3, 90, .55, 20), mat(c, 0, .45)));
  }
  return g;
}

function vis() {
  const g = new T.Group(), m = mat('#c3c6cb', .85, .32), croix = mat('#3c3e42', .6, .5);
  for (const [x, y] of [[261, Y + 1.8], [274.7, Y - 1.8]]) {
    g.add(maille(new T.LatheGeometry([[0, 93], [.5, 93.5], [.95, 94], [.95, 98], [1.9, 98.95], [1.9, 99.15], [0, 99.15]].map(p => new T.Vector2(...p)), 64).rotateX(Math.PI / 2).translate(x, y, 0), m));
    for (const [a, b] of [[1.05, .2], [.2, 1.05]]) g.add(maille(boite(x - a, x + a, y - b, y + b, 99.1, 99.17), croix));
  }
  return g;
}

export async function ajoute(maquette) {
  const P = {}, met = (n, ...o) => { P[n] = new T.Group(); P[n].name = n; P[n].add(...o); maquette.groupe.add(P[n]); };
  const [chassis, support, couvercle, places] = await Promise.all([lis('entier/chassis'), lis('entier/support-carte'), lis('entier/couvercle-capteur'), fetch('./impression.json').then(r => r.json())]);
  met('chassis_imprime', maille(chassis, NOIR())); met('support_imprime', maille(support, NOIR())); met('couvercle', maille(couvercle, NOIR())); met('capteur', capteur()); met('vis_couvercle', vis());
  for (const [n, pieces] of Object.entries(places)) {
    const g = new T.Group(), plaque = maille(boite(0, COTE, 0, COTE, 0, 2), mat('#6f747b', 0, .9)); g.add(plaque);
    for (const [nom, x, y, z] of pieces) {                         // le 3MF centre chaque pièce ; le STL part de zéro
      const s = await lis(`pieces/${nom}`); s.center(); const o = maille(s, nom.startsWith('rail') ? RAIL() : NOIR()); o.position.set(x, y, z + 2); g.add(o);
    }
    met(`plateau_${n}`, g);
  }
  Object.assign(maquette.pieces, P); return Object.keys(P);
}
