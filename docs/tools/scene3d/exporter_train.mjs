// Calcule les pièces du train une fois pour toutes, et les range dans tools/train/pieces.bin pour la page.
//
//     node --import ./docs/tools/scene3d/trois.mjs docs/tools/scene3d/exporter_train.mjs
//
// La page pourrait les fabriquer elle-même, mais il faut dix secondes sur un PC, bien plus sur un téléphone.
// Le fichier : « TRAIN1 » et deux octets nuls, la longueur du sommaire (4 octets), le sommaire en JSON, puis les tableaux.
// Une pièce : positions sur 16 bits dans sa boîte, normales et usure sur 8 bits, triangles. À relancer après tout changement d'une pièce.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import * as T from 'three';
import { train, cotes } from './pieces/train/index.js';
import { traverse } from './pieces/train/voie.js';
import { maille } from './pieces/train/outils.js';

export function exporte() {
  const sommaire = { cotes: cotes().cle, niveaux: {} }, blocs = []; let place = 0;
  const pose = a => { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), o = place; blocs.push(b); place += b.length; const r = (4 - place % 4) % 4; if (r) { blocs.push(Buffer.alloc(r)); place += r; } return o; };
  for (const detail of ['moyen', 'leger']) {
    const l = sommaire.niveaux[detail] = {}, met = (cle, g) => {
      if (l[cle]) return; g.computeBoundingBox(); const b = g.boundingBox, t = b.getSize(new T.Vector3()), p = g.attributes.position.array, n = p.length / 3, q = new Uint16Array(3 * n), N = new Int8Array(3 * n), U = new Uint8Array(2 * n);
      for (let i = 0; i < 3 * n; i++) { q[i] = Math.round((p[i] - b.min.getComponent(i % 3)) / (t.getComponent(i % 3) || 1) * 65535); N[i] = Math.round(g.attributes.normal.array[i] * 127); }
      for (let i = 0; i < 2 * n; i++) U[i] = Math.round(Math.max(0, Math.min(1, g.attributes.usure.array[i])) * 255);
      const ix = n < 65536 ? Uint16Array.from(g.index.array) : Uint32Array.from(g.index.array);
      l[cle] = { n, t: ix.length, gros: n >= 65536, boite: [...b.min.toArray(), ...b.max.toArray()].map(x => +x.toFixed(5)), p: pose(q), N: pose(N), U: pose(U), ix: pose(ix) };
    };
    for (const n of train({ detail, instancie: true }).noeuds) met(n.userData.cle, n.userData.geo);
    met('traverse', maille(`traverse ${cotes().cle}`, detail, () => traverse(cotes())));
  }
  const texte = Buffer.from(JSON.stringify(sommaire)), tete = Buffer.alloc(12); tete.write('TRAIN1'); const vide = (4 - texte.length % 4) % 4; tete.writeUInt32LE(texte.length + vide, 8);
  return Buffer.concat([tete, texte, Buffer.alloc(vide, 32), ...blocs]);
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) { const f = path.join(import.meta.dirname, '../../../tools/train/pieces.bin'), b = exporte(); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, b); console.log(`${path.relative(process.cwd(), f)} : ${(b.length / 1e6).toFixed(2)} Mo`); }
