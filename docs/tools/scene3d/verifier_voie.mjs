// Vérifie la voie du circuit de démonstration et ses supports : volumes fermés, rien ne se traverse, rien ne flotte, raccord avec le Switch Track.
//
//     node --import ./docs/tools/scene3d/trois.mjs docs/tools/scene3d/verifier_voie.mjs
//
// 1. chaque pièce modélisée est un volume fermé, percé seulement où il faut ;
// 2. aucune pièce de voie ni de support n'entre dans une autre de plus de 0,05 mm, et chacune est portée, de proche en proche, par le sol
//    (les pièces reprises du module gardent le serrage qu'elles y ont) ;
// 3. aux trois bouts du module, les rails sont dans le prolongement de ceux du module et l'épine est dans son logement, sans rien traverser ;
// 4. le train passe partout sans toucher la voie ni les supports.
import fs from 'node:fs';
import path from 'node:path';
import * as T from 'three';
import { construit } from '../../../tools/pupitre/maquette.js';
import { circuit } from './circuit.js';
import { geoTraverse, geoPorteuse } from './pieces/voie/voie.js';
import { kit, TUBES } from './pieces/voie/supports.js';
import { collisions, rapporte, dit, fin, volume } from './controle.mjs';

const lis = f => fs.readFileSync(path.join(import.meta.dirname, 'modeles', f)), tampon = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.length);
const maquette = await construit({ glb: tampon(lis('switch.glb')), json: JSON.parse(lis('carte.json')), bin: tampon(lis('carte.bin')) });
maquette.groupe.updateMatrixWorld(true);
const { decor, train, place } = circuit(maquette); decor.updateMatrixWorld(true);

console.log('1. les volumes');
{
  const c = { Y: 9.2, rail: 1.6 }, k = kit(maquette), p = { traverse: [geoTraverse(c, 'moyen'), 1], 'traverse porteuse': [geoPorteuse(c, 'moyen'), 1], 'tête': [k['tête'], 0], 'tête à embout': [k['tête à embout'], 0], 'collier articulé': [k['collier articulé'], 2], 'collier à embout': [k['collier à embout'], 1] }, faux = [];
  for (const o of decor.children.flatMap(g => g.name === 'voie' ? g.children.filter(m => !m.isInstancedMesh) : [])) p[`${o.name} ${o.id}`] = [o.geometry, 0];
  for (const [nom, [g, trous]] of Object.entries(p)) { const v = volume(g); if (v.ouvertes || v.vol <= 0 || v.trous !== trous) faux.push(`${nom} (${v.ouvertes} arêtes ouvertes, ${v.vol.toFixed(1)} mm³, ${v.trous} trous au lieu de ${trous})`); }
  dit(!faux.length, faux.length ? faux.join(' ; ') : `${Object.keys(p).length} pièces, toutes fermées, percées seulement où il faut`);
}

// toutes les pièces posées ; une longue pièce droite est ramenée dans son propre axe, pour que la grille du contrôle reste petite
const pieces = [];
decor.traverse(o => {
  if (!o.isMesh) return; const sol = o.name === 'plaque';
  if (o.isInstancedMesh) { for (let i = 0; i < o.count; i++) { const M = new T.Matrix4(); o.getMatrixAt(i, M); pieces.push({ nom: `${o.name}.${i + 1}`, geo: o.geometry, M: M.premultiply(o.matrixWorld), sol: sol || o.name.startsWith('pied') }); } return; }
  const M = new T.Matrix4(), p = o.geometry.attributes.position, a = new T.Vector3().fromBufferAttribute(p, 0); if (Math.abs(p.getY(p.count - 1) - a.y) > 100) M.makeRotationZ(Math.atan(.703)); pieces.push({ nom: o.name, geo: o.geometry.clone().applyMatrix4(M.clone().invert()), M });
});
// Les colonnes sous les lignes droites sont toutes pareilles : on contrôle celles qui entourent le module, et tout le spike.
const ici = pieces.filter(o => { const x = o.M.elements[12]; return /^rail|^épine/.test(o.nom) || (x < 620 && (x > -500)); });
// Les pièces reprises du Switch Track y sont emmanchées en force, et sa maquette les fait se chevaucher : on les a remontées à la même distance
// l'une de l'autre, ce chevauchement-là ne compte donc pas. Il ne vaut qu'entre deux pièces assemblées, pas entre deux pièces qui se croisent.
const EMMANCHE = ['manchon/tube', 'articulation/tube', 'articulation/pied', 'articulation/embase', 'embase/pied', 'articulation/boulon', 'embase/manchon'], sorte = o => o.nom.replace(/[ .].*/, '');
const bouts = o => [0, ...(sorte(o) === 'tube' ? [TUBES[o.nom[5]]] : [])].map(z => new T.Vector3(0, 0, z).applyMatrix4(o.M)), emmanche = (a, b) => EMMANCHE.includes([sorte(a), sorte(b)].sort().join('/')) && bouts(a).some(p => bouts(b).some(q => p.distanceTo(q) < 17));
console.log('2. les pièces entre elles');
{ const r = collisions(ici), n = r.traverse.length; r.traverse = r.traverse.filter(([a, b]) => !emmanche(a, b)); rapporte('la voie et ses supports', ici, r); console.log(`          (${n - r.traverse.length} emmanchements du kit mis à part)`); }

console.log('3. le raccord avec le Switch Track');
{
  const U = 1 / Math.hypot(1, .703), bouts = { gauche: [[96.92, 397], [-1, 0]], droite: [[305.06, 397], [1, 0]], 'dévié': [[148.59 - 46.46 * U, 362.11 - 46.46 * U * .703], [-U, -.703 * U]] }, v = new T.Vector3();
  for (const [nom, [[x, y], [dx, dy]]] of Object.entries(bouts)) {
    const tri = [], rails = []; for (const n of ['chassis', 'voies_fixes', 'pieds_gauche', 'pieds_droite']) maquette.pieces[n].traverse(o => {
      if (!o.isMesh) return; const p = o.geometry.attributes.position, ix = o.geometry.index, l = [], gris = o.material.color.getHexString() === 'd8dadd'; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); l.push([(v.x - x) * dx + (v.y - y) * dy, (v.y - y) * dx - (v.x - x) * dy, v.z - 101.47]); }
      for (let i = 0; i < (ix ? ix.count : p.count); i += 3) { const t = [0, 1, 2].map(k => l[ix ? ix.getX(i + k) : i + k]); if (t.some(q => q[0] > -25 && Math.abs(q[1]) < 30 && Math.abs(q[2]) < 25)) { tri.push(...t.flat()); if (gris) for (const q of t) if (q[0] > -.2) rails.push(Math.hypot(Math.abs(q[1]) - 9.2, q[2])); } }
    });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(tri, 3)); const M = new T.Matrix4().makeRotationZ(Math.atan2(dy, dx)).setPosition(x, y, 101.47), module = { nom: 'module', geo: g, M };
    dit(rails.length > 20 && Math.max(...rails) < 1.7, `${nom} : les rails du module et ceux de la voie ont le même axe (au plus loin, ${Math.max(...rails).toFixed(2)} mm pour un rayon de 1,6)`);
    const pres = pieces.filter(o => !/^rail|^épine/.test(o.nom) && Math.hypot(o.M.elements[12] - x, o.M.elements[13] - y) < 40), long = pieces.filter(o => /^rail|^épine/.test(o.nom) && o.geo.attributes.position.array.length);
    const r = collisions([module, ...pres, ...long.filter(o => { const b = o.geo.boundingBox || (o.geo.computeBoundingBox(), o.geo.boundingBox); return b.clone().expandByScalar(1).containsPoint(new T.Vector3(x + dx * 5, y + dy * 5, o.nom === 'épine' ? 90.5 : 101.47).add(o.nom === 'épine' ? new T.Vector3() : new T.Vector3(-dy, dx, 0).multiplyScalar(o.nom === 'rail gauche' ? 9.2 : -9.2)).applyMatrix4(o.M.clone().invert())); })], () => .1);
    const mal = r.traverse.filter(([a, b, q]) => (a === module || b === module) && q.p.length); dit(!mal.length, `${nom} : ${mal.length ? mal.map(([a, b, q]) => `${b.nom} entre dans le module en ${q.p[0].toArray().map(x => x.toFixed(2))}`).join(' ; ') : `rien n'entre dans le module ; ${r.touche[0].length} pièces le touchent`}`);
  }
}

console.log('4. le passage du train');
{
  const fautes = new Set(); let n = 0;
  for (const [voie, x] of [['directe', 340], ['directe', 420], ['directe', 40], ['directe', -90], ['directe', -200], ['directe', -260], ['directe', -330], ['directe', -400], ['directe', -470], ['directe', -520], ['deviee', 40], ['deviee', 0], ['deviee', 430]]) {
    place(voie, x); train.updateMatrixWorld(true); const l = [], b = new T.Box3().setFromObject(train).expandByScalar(5); train.traverse(o => { if (o.isMesh) l.push({ nom: o.parent?.name || o.name, geo: o.geometry, M: o.matrixWorld.clone(), train: true }); });
    const pres = pieces.filter(o => { const g = o.geo.boundingBox || (o.geo.computeBoundingBox(), o.geo.boundingBox); return g.clone().applyMatrix4(o.M).intersectsBox(b); }).map(o => ({ ...o, sol: true })); n += pres.length;
    for (const [p, q] of collisions([...l, ...pres]).traverse) if (p.train !== q.train) fautes.add(`${p.nom} / ${q.nom} (${voie}, ${x})`);
  }
  dit(!fautes.size, fautes.size ? `le train touche : ${[...fautes].slice(0, 12).join(' ; ')}` : `en 13 endroits des deux trajets, le train ne touche rien d'autre que les rails (${n} pièces voisines)`);
}
fin();
