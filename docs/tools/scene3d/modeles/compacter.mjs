// Fabrique switch.glb, le modèle du module, à partir de l'export brut de la CAO.
//
//     node --import ./docs/tools/scene3d/trois.mjs docs/tools/scene3d/modeles/compacter.mjs export-brut.glb
//
// L'export brut pèse 32 Mo : 18 000 petites pièces, chacune avec sa description, et l'ancienne
// électronique du prototype (ESP32, DRV8871, XL4015, support de piles), que la carte v1.0 remplace.
// Ce script retire ce qui n'existe plus, range le reste par famille (châssis, table, vérin…) et par
// couleur, fusionne les points en double, et note les positions sur 16 bits et les normales sur 8.
// Aucune forme n'est simplifiée : tous les triangles gardés y sont.
//
// Le résultat est un glTF 2.0 ordinaire (extension KHR_mesh_quantization), en millimètres.
import fs from 'node:fs';
import path from 'node:path';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const entree = process.argv[2], sortie = process.argv[3] || path.join(import.meta.dirname, 'switch.glb');
if (!entree) { console.error('Usage : node --import ./docs/tools/scene3d/trois.mjs compacter.mjs export-brut.glb [switch.glb]'); process.exit(1); }

const octets = fs.readFileSync(entree);
const gltf = await new Promise((ok, non) => new GLTFLoader().parse(octets.buffer.slice(octets.byteOffset, octets.byteOffset + octets.length), '', ok, non));
gltf.scene.scale.setScalar(1000);                       // l'export est en mètres
gltf.scene.updateMatrixWorld(true);
const modele = gltf.scene.children[0];

// ───────────── à quelle famille appartient une pièce ─────────────
const boite = new T.Box3(), centre = new T.Vector3();
// ce que la carte v1.0 a remplacé : les trois modules du prototype, son support de piles et ses fils
const RETIRES = new Set(['XL4015_MODELO_PISTASstep', 'DRV8871_modulestp', 'esp32_Wroom_CP2102_USMmicrostep', '1017-1STEP', '=>011233', 'Lineare_Muster_04']);
// Les pinces des deux piles faisaient corps avec le châssis, entre ses trois poutres (y = 365, 397 et 429).
// Leurs faces partent, celles des poutres restent ; les trous laissés à leur jonction sont refermés plus bas.
const PILES = new T.Box3(new T.Vector3(171, 366, 47), new T.Vector3(250, 428, 72));
// quatre pointes par nervure, restes de l'amorce des pinces, partent aussi
const DENTS = new T.Box3(new T.Vector3(175.8, 369.9, 60.9), new T.Vector3(183, 424.1, 62.75));
const pince = () => PILES.containsBox(boite) && (Math.abs(centre.y - 381) < 12.4 || Math.abs(centre.y - 413) < 12.4 || (boite.min.z < 61.5 && boite.max.z < 64 && Math.abs(centre.y - 397) < 4));
const TABLE = new T.Box3(new T.Vector3(147, 317, 70), new T.Vector3(256, 410, 120));    // les vis et les écrous de cette zone suivent la table
const FAMILLES = {
  'Lineare_Muster_01': () => (pince() ? null : 'chassis'),
  'Base': () => (centre.z > 60 ? 'voies_fixes' : 'socle'),
  'Switch-Trackstep': () => 'table',
  'Catwalkstep': () => 'passerelle',
  // l'export contient la tige du vérin deux fois, sortie (Part4…_1) et rentrée (Part4) : seule la première est gardée, elle glisse avec la table
  'LA-T8-6-30-3085-32STEP': noms => (noms.some(n => n.startsWith('Part5^LA')) ? null : noms.some(n => /^Part4\^LA.*_1$/.test(n)) ? 'tige' : noms.some(n => n.startsWith('Part4^LA')) ? null : 'verin'),
  'SLS_Supportsstep': () => (centre.x > 225 ? 'pieds_droite' : 'pieds_gauche'),
  'SLS_Jointsstep': () => (centre.x > 225 ? 'pieds_droite' : 'pieds_gauche'),
  'Ext': () => (centre.x > 225 ? 'pieds_droite' : 'pieds_gauche'),
  'M3_nutstep': () => (TABLE.containsPoint(centre) ? 'vis_table' : 'vis'),
  'M3x10_Screwstep': () => (TABLE.containsPoint(centre) ? 'vis_table' : 'vis'),
};
// le noir et le gris de la maquette : ceux de l'export sont trop bouchés à l'écran
const COULEURS = { '1e1e1e': '252528', '8c8c8c': 'd8dadd' };

const lots = new Map(), articulations = [];
let gardees = 0, retirees = 0;
for (const groupe of modele.children) groupe.traverse(o => {
  if (!o.isMesh) return;
  boite.setFromObject(o); boite.getCenter(centre);
  if (RETIRES.has(groupe.name)) { retirees++; return; }
  const range = FAMILLES[groupe.name];
  if (!range) throw new Error(`pièce inconnue dans le modèle : ${groupe.name}`);
  const noms = []; for (let p = o; p !== groupe; p = p.parent) noms.push(p.name);
  const famille = range(noms);
  if (!famille) { retirees++; return; }
  gardees++;
  if (groupe.name === 'SLS_Jointsstep' && centre.x > 225) articulations.push(centre.x);
  const brute = o.material.color.getHexString(), couleur = COULEURS[brute] || brute, cle = `${famille} ${couleur}`;
  if (!lots.has(cle)) lots.set(cle, { famille, couleur, points: [], normales: [], faces: [] });
  const lot = lots.get(cle), geo = o.geometry.clone().applyMatrix4(o.matrixWorld);
  if (!geo.attributes.normal) geo.computeVertexNormals();
  const base = lot.points.length / 3, n = geo.attributes.position.count, faces = geo.index ? [...geo.index.array] : [...Array(n).keys()];
  for (const x of geo.attributes.position.array) lot.points.push(x);
  for (const x of geo.attributes.normal.array) lot.normales.push(x);
  const envers = o.matrixWorld.determinant() < 0;       // pièce en miroir : ses faces sont remises à l'endroit
  for (let i = 0; i < faces.length; i += 3) {
    const s = [faces[i], faces[i + (envers ? 2 : 1)], faces[i + (envers ? 1 : 2)]].map(k => base + k);
    if (famille !== 'chassis' || !s.every(k => DENTS.containsPoint(centre.fromArray(lot.points, 3 * k)))) lot.faces.push(...s);
  }
});

// ───────────── les trous laissés par les pinces, refermés ─────────────
// une bande : un profil (y, z) ou (x, z), tiré droit d'un bout à l'autre
function bande(profil, axe, a, b) {
  const lot = lots.get('chassis 252528'), sommet = (p, t) => (axe === 'x' ? [t, p[0], p[1]] : [p[0], t, p[1]]);
  for (let i = 0; i + 1 < profil.length; i++) {
    const [p, q] = [profil[i], profil[i + 1]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = [(q[1] - p[1]) / l, -(q[0] - p[0]) / l];
    const normale = axe === 'x' ? [0, ...n] : [n[0], 0, n[1]], k = lot.points.length / 3;
    lot.points.push(...sommet(p, a), ...sommet(q, a), ...sommet(q, b), ...sommet(p, b));
    for (let j = 0; j < 4; j++) lot.normales.push(...normale);
    lot.faces.push(...(axe === 'x' ? [k, k + 2, k + 1, k, k + 3, k + 2] : [k, k + 1, k + 2, k, k + 2, k + 3]));
  }
}
bande([[394.2, 62.5], [399.8, 62.5]], 'x', 181, 244);       // le dessous de la poutre du milieu
for (const y of [381, 413]) {
  // le dessous de la glissière de droite, avec ses deux chanfreins
  bande([[234, 71.5], [234, 70.5], [235.5, 69], [244.1, 69], [245.6, 70.5], [245.6, 71.5]], 'y', y - 12.6, y + 12.8);
  // le dessous des deux nervures, qui épouse l'ancien logement
  const arc = Array.from({ length: 25 }, (_, i) => { const a = Math.PI - .4 - (Math.PI - .8) * i / 24; return [y + 11 * Math.cos(a), 59.2 + 11 * Math.sin(a)]; });
  for (const x of [175.6, 180.95]) bande([[y - 12.8, 63.5], ...arc, [y + 12.8, 63.5]], 'x', x, x + 1.9);
}

// ───────────── la même grille de 16 bits pour toutes les pièces : aucun joint ne s'ouvre ─────────────
const tout = new T.Box3();
for (const l of lots.values()) for (let i = 0; i < l.points.length; i += 3) tout.expandByPoint(centre.set(l.points[i], l.points[i + 1], l.points[i + 2]));
const taille = tout.getSize(new T.Vector3()), milieu = tout.getCenter(new T.Vector3()), pas = Math.max(taille.x, taille.y, taille.z) / 65534;

const morceaux = [], vues = [], accesseurs = [], maillages = [], materiaux = [], noeuds = [], parFamille = new Map(), couleurs = new Map();
let taille_bin = 0;
function range(tableau, cible) {
  const b = Buffer.from(tableau.buffer, tableau.byteOffset, tableau.byteLength), trou = (4 - b.length % 4) % 4;
  morceaux.push(b, Buffer.alloc(trou)); vues.push({ buffer: 0, byteOffset: taille_bin, byteLength: b.length, target: cible });
  taille_bin += b.length + trou; return vues.length - 1;
}
let avant = 0, apres = 0, triangles = 0;
for (const { famille, couleur, points, normales, faces } of [...lots.values()].sort((a, b) => a.famille.localeCompare(b.famille) || a.couleur.localeCompare(b.couleur))) {
  if (!couleurs.has(couleur)) {
    couleurs.set(couleur, materiaux.length);
    materiaux.push({ name: couleur, doubleSided: true, pbrMetallicRoughness: { baseColorFactor: [...new T.Color(`#${couleur}`).toArray(), 1], metallicFactor: 0, roughnessFactor: .78 } });
  }
  // un morceau ne dépasse pas 65 535 points : ses faces se notent sur 16 bits
  let vus = new Map(), pos = [], nor = [], idx = [];
  const ferme = () => {
    if (!idx.length) return;
    const p = Int16Array.from(pos), min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < p.length; i += 4) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], p[i + k]); max[k] = Math.max(max[k], p[i + k]); }
    const n = p.length / 4, vp = range(p, 34962), vn = range(Int8Array.from(nor), 34962), vi = range(Uint16Array.from(idx), 34963);
    vues[vp].byteStride = 8; vues[vn].byteStride = 4;
    accesseurs.push({ bufferView: vp, componentType: 5122, count: n, type: 'VEC3', min, max }, { bufferView: vn, componentType: 5120, normalized: true, count: n, type: 'VEC3' }, { bufferView: vi, componentType: 5123, count: idx.length, type: 'SCALAR' });
    if (!parFamille.has(famille)) parFamille.set(famille, []);
    parFamille.get(famille).push({ attributes: { POSITION: accesseurs.length - 3, NORMAL: accesseurs.length - 2 }, indices: accesseurs.length - 1, material: couleurs.get(couleur) });
    apres += n; triangles += idx.length / 3; vus = new Map(); pos = []; nor = []; idx = [];
  };
  avant += points.length / 3;
  for (let f = 0; f < faces.length; f += 3) {
    if (vus.size > 65530) ferme();
    for (let k = 0; k < 3; k++) {
      const s = faces[f + k] * 3, l = Math.hypot(normales[s], normales[s + 1], normales[s + 2]) || 1;
      const q = [0, 1, 2].map(i => Math.round((points[s + i] - milieu.getComponent(i)) / pas)), m = [0, 1, 2].map(i => Math.round(normales[s + i] / l * 127)), cle = `${q},${m}`;
      let j = vus.get(cle);
      if (j === undefined) { j = vus.size; vus.set(cle, j); pos.push(...q, 0); nor.push(...m, 0); }
      idx.push(j);
    }
  }
  ferme();
}
for (const [famille, primitives] of parFamille) { maillages.push({ name: famille, primitives }); noeuds.push({ name: famille, mesh: maillages.length - 1 }); }
const enfants = [...noeuds.keys()], axe = articulations.reduce((a, b) => a + b, 0) / articulations.length;
noeuds.push({ name: 'switch_track', children: enfants, translation: milieu.toArray(), scale: [pas, pas, pas], extras: { unite: 'mm', axe_pieds_droite: +axe.toFixed(3) } });

const json = { asset: { version: '2.0', generator: 'docs/tools/scene3d/modeles/compacter.mjs' }, extensionsUsed: ['KHR_mesh_quantization'], extensionsRequired: ['KHR_mesh_quantization'],
  scene: 0, scenes: [{ nodes: [noeuds.length - 1] }], nodes: noeuds, meshes: maillages, materials: materiaux, accessors: accesseurs, bufferViews: vues, buffers: [{ byteLength: taille_bin }] };
let texte = Buffer.from(JSON.stringify(json)); texte = Buffer.concat([texte, Buffer.alloc((4 - texte.length % 4) % 4, 0x20)]);
const u32 = (...x) => { const b = Buffer.alloc(4 * x.length); x.forEach((v, i) => b.writeUInt32LE(v, 4 * i)); return b; };
fs.writeFileSync(sortie, Buffer.concat([u32(0x46546C67, 2, 12 + 8 + texte.length + 8 + taille_bin), u32(texte.length, 0x4E4F534A), texte, u32(taille_bin, 0x004E4942), ...morceaux]));
console.log(`${gardees} pièces gardées, ${retirees} retirées ; ${triangles} triangles ; ${avant} points ramenés à ${apres} ; pas de ${(pas * 1000).toFixed(1)} µm`);
console.log(`${path.basename(sortie)} : ${(fs.statSync(sortie).size / 1e6).toFixed(1)} Mo (brut : ${(octets.length / 1e6).toFixed(1)} Mo) ; familles : ${[...parFamille.keys()].join(', ')}`);
