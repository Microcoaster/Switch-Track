// Le modèle de la carte pour hardware/vue3d/SwitchTrack_3D.html. C'est vue3d.py qui lance ce script.
//
//     node --import ./docs/tools/scene3d/trois.mjs docs/tools/atelier/vue3d.mjs modele.json modele.bin
//
// La carte est celle des photos : corrigée par matieres.js, avec les mêmes matières et les mêmes accus.
// Positions sur 16 bits, normales sur 8, points en double fusionnés, le tout compressé (deflate).
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import * as T from 'three';
import { construit } from '../../../tools/pupitre/maquette.js';
import { corrige, voyants, condensateur, habille } from './matieres.js';

const MODELES = path.join(import.meta.dirname, '../scene3d/modeles'), lis = f => fs.readFileSync(path.join(MODELES, f)), tampon = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.length);
const { carte } = (await construit({ glb: tampon(lis('switch.glb')), json: JSON.parse(lis('carte.json')), bin: tampon(lis('carte.bin')) })).pieces;
corrige(carte); voyants(carte); condensateur(carte); habille(carte);
carte.removeFromParent(); carte.position.set(0, 0, 0); carte.updateMatrixWorld(true);

const accus = carte.getObjectByName('accus'), dans = (o, g) => { for (; o; o = o.parent) if (o === g) return true; return false; };
const pieces = []; carte.traverse(o => { if (o.isMesh && o.visible && (o.geometry.index?.count ?? 1) > 0) pieces.push(o); });
const cadre = new T.Box3(); for (const o of pieces) cadre.expandByObject(o, true);
const origine = cadre.min.toArray(), pas = Math.max(...cadre.getSize(new T.Vector3()).toArray()) / 65535;

const blocs = [], groupes = []; let ici = 0;
const pose = a => { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), vide = Buffer.alloc((4 - b.length % 4) % 4), o = ici; blocs.push(b, vide); ici += b.length + vide.length; return o; };
for (const o of pieces) {
  const p = o.geometry.attributes.position, n = o.geometry.attributes.normal, ix = o.geometry.index, vus = new Map(), P = [], N = [], I = [], v = new T.Vector3(), w = new T.Vector3(), tourne = new T.Matrix3().getNormalMatrix(o.matrixWorld);
  const sommet = i => {
    v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); w.fromBufferAttribute(n, i).applyMatrix3(tourne).normalize();
    const a = v.toArray().map((x, k) => Math.round((x - origine[k]) / pas)), b = w.toArray().map(x => Math.round(x * 127)), cle = [...a, ...b].join();
    if (!vus.has(cle)) { vus.set(cle, P.length / 3); P.push(...a); N.push(...b, 0); }
    return vus.get(cle);
  };
  for (let k = 0; k < (ix ? ix.count : p.count); k += 3) {
    const t = [0, 1, 2].map(j => sommet(ix ? ix.getX(k + j) : k + j));
    if (t[0] !== t[1] && t[1] !== t[2] && t[0] !== t[2]) I.push(...t);
  }
  if (!I.length) continue;
  const m = o.material, long = P.length / 3 > 65535;
  groupes.push({ couleur: m.color.toArray().map(x => +x.toFixed(4)), metal: m.metalness, rugosite: m.roughness, ...(o.name === 'mtl59' && { circuit: 1 }), ...(dans(o, accus) && { accus: 1 }),
    p: pose(new Uint16Array(P)), n: pose(new Int8Array(N)), i: pose(long ? new Uint32Array(I) : new Uint16Array(I)), v: P.length / 3, t: I.length, ...(long && { long: 1 }) });
}
const brut = Buffer.concat(blocs), serre = zlib.deflateRawSync(brut, { level: 9 });
fs.writeFileSync(process.argv[2], JSON.stringify({ origine: origine.map(x => +x.toFixed(4)), pas: +pas.toPrecision(8), groupes }));
fs.writeFileSync(process.argv[3], serre);
console.log(`  ${groupes.length} matières, ${Math.round(groupes.reduce((s, g) => s + g.t, 0) / 3)} triangles, ${(brut.length / 1e6).toFixed(1)} Mo, ${(serre.length / 1e6).toFixed(1)} Mo compressés`);
