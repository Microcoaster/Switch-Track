// Les pièces à imprimer, lues dans impression-3d/, pour les images de ce dossier.
//   entieres  le châssis, le support et le couvercle du capteur, à leur place dans le module
//   plateau_1 à plateau_8  les pièces posées comme sur le plateau de l'imprimante, plaque comprise
//   capteur, couvercle, vis_couvercle  le détail du capteur, étape par étape
//   m_<pièce>, n_<pièce>  une pièce du dossier pieces/ remise à sa place dans le module, noire ou claire (celle que l'on ajoute)
//   v_<vis>_<sens>, g_<goupilles>  les vis d'un même groupe et d'un même sens, les goupilles d'une même pièce
import * as T from 'three';
import { STLLoader } from 'three/addons/loaders/STLLoader.js';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

const NOIR = () => { const m = new T.MeshStandardMaterial({ color: '#252528', roughness: .5, side: T.DoubleSide }); m.userData.noir = true; return m; };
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
    const fil = maille(new T.TubeGeometry(c3, 90, .55, 20), mat(c, 0, .45)); fil.name = 'fil'; g.add(fil);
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

// une vis à tête cylindrique six pans creux ; l'origine est sous la tête, la tige descend vers -z
function visCylindrique(type) {
  const [, d, l] = type.match(/M(\d)x(\d)/).map(Number), R = d < 3 ? 1.9 : 2.75, k = d < 3 ? .75 : 1.25, g = new T.Group();
  const profil = [[0, -l], [d * .36, -l], [d * .47, -l + .5], [d * .47, 0], [R, 0], [R, d - .25], [R - .25, d], [k, d], [k, d * .45], [0, d * .45]].map(p => new T.Vector2(...p));
  g.add(maille(new T.LatheGeometry(profil, 64).rotateX(Math.PI / 2), mat('#c3c6cb', .85, .32))); return g;
}

export async function ajoute(maquette, noms) {
  const P = {}, met = (n, ...o) => { P[n] = new T.Group(); P[n].name = n; P[n].add(...o); maquette.groupe.add(P[n]); }, veut = n => noms.has(n);
  const { plateaux, montage, vis: VIS, goupilles } = await fetch('./impression.json').then(r => r.json());
  for (const [n, f] of [['chassis_imprime', 'chassis'], ['support_imprime', 'support-carte'], ['couvercle', 'couvercle-capteur'], ['capot', 'boitier-capot'], ['bac', 'boitier-bac']])
    if (veut(n)) met(n, maille(await lis('entier/' + f), NOIR()));
  if (veut('capteur')) met('capteur', capteur());
  if (veut('vis_couvercle')) met('vis_couvercle', vis());
  for (const [nom, m] of Object.entries(montage)) for (const [lettre, matiere] of [['m_', nom.startsWith('rail') ? RAIL() : NOIR()], ['n_', mat('#8b9199', 0, .55)]]) {
    if (!veut(lettre + nom)) continue;
    const o = maille(await lis(`pieces/${nom}`), matiere); o.applyMatrix4(new T.Matrix4().set(...m[0], ...m[1], ...m[2], 0, 0, 0, 1)); met(lettre + nom, o);
  }
  const Z = new T.Vector3(0, 0, 1);
  for (const [nom, type, o, d] of VIS) {
    const n = `v_${nom}_${'xyz'[d.findIndex(v => v)]}${d.find(v => v) > 0 ? '+' : '-'}`; if (!veut(n) || type.includes('fraisee')) continue;
    const v = visCylindrique(type); v.quaternion.setFromUnitVectors(Z, new T.Vector3(...d).negate()); v.position.set(...o); if (P[n]) P[n].add(v); else met(n, v);
  }
  // t_<vis> : une vis seule, debout sur le sol ; t_goupille : un bout de filament
  for (const n of noms) if (n.startsWith('t_')) {
    if (n === 't_goupille') { const c = maille(new T.CylinderGeometry(.875, .875, 6.5, 48), mat('#d9822b', 0, .5)); c.rotation.x = Math.PI / 2; c.position.z = 3.25; met(n, c); continue; }
    if (n === 't_M2x6_fraisee') {
      const g = new T.Group(), m = mat('#c3c6cb', .85, .32); g.add(maille(new T.LatheGeometry([[0, 0], [.72, 0], [.94, .5], [.94, 4.8], [1.9, 5.85], [1.9, 6], [0, 6]].map(p => new T.Vector2(...p)), 64).rotateX(Math.PI / 2), m));
      for (const [a, b] of [[1.05, .2], [.2, 1.05]]) g.add(maille(boite(-a, a, -b, b, 5.95, 6.02), mat('#3c3e42', .6, .5))); met(n, g); continue;
    }
    const v = visCylindrique(n); v.position.z = Number(n.at(-1)); met(n, v);
  }
  for (const [nom, d, points] of goupilles) if (veut('g_' + nom)) met('g_' + nom, ...points.map(p => {
    const c = maille(new T.CylinderGeometry(.875, .875, 6.5, 32), mat('#d9822b', 0, .5)); c.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(...d).normalize()); c.position.set(...p); return c;
  }));
  for (const [n, pieces] of Object.entries(plateaux)) {
    if (!veut(`plateau_${n}`)) continue;
    const g = new T.Group(), plaque = maille(boite(0, COTE, 0, COTE, 0, 2), mat('#6f747b', 0, .9)); g.add(plaque);
    for (const [nom, x, y, z] of pieces) {                         // le 3MF centre chaque pièce ; le STL part de zéro
      const s = await lis(`pieces/${nom}`); s.center(); const o = maille(s, nom.startsWith('rail') ? RAIL() : NOIR()); o.position.set(x, y, z + 2); g.add(o);
    }
    met(`plateau_${n}`, g);
  }
  Object.assign(maquette.pieces, P); return Object.keys(P);
}
