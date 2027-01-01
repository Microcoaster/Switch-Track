// Vérifie le train : les maillages sont fermés, les roues touchent les rails, rien ne se traverse, rien ne flotte.
//
//     node --import ./docs/tools/scene3d/trois.mjs docs/tools/scene3d/verifier_train.mjs
//
// 1. chaque pièce est un volume fermé, sans arête ouverte, tourné vers l'extérieur ;
// 2. chaque roue est à 0,02 mm de son rail, et tourne de distance / rayon ;
// 3. aucune pièce n'entre dans une autre, ni dans la voie, de plus de 0,05 mm ;
// 4. de proche en proche, chaque pièce est portée : elle touche une pièce qui touche une pièce… jusqu'aux rails ;
// 5. en courbe et en montée, les roues restent sur les rails et les attelages dans leur logement ;
// 6. la vue éclatée sépare toutes les pièces, et les remet exactement où elles étaient ;
// 7. les mêmes contrôles avec un autre écartement et un autre rail ;
// 8. le fichier de pièces de la page (tools/train/pieces.bin) est à jour.
import fs from 'node:fs';
import path from 'node:path';
import * as T from 'three';
import { train, voie, cotes, CATALOGUE } from './pieces/train/index.js';
import { collisions, rapporte, court, dit, fin, volume } from './controle.mjs';

const DETAIL = 'moyen';
const objets = t => { t.groupe.updateMatrixWorld(true); return t.noeuds.map(n => ({ nom: n.name, piece: n.userData.piece, geo: n.userData.geo, M: n.matrixWorld.clone(), n })); };
function deLaVoie(c, x0, x1) {
  const l = [], v = voie({ x0, x1, detail: DETAIL, cotes: c }).groupe; v.updateMatrixWorld(true); let k = 0;
  for (const m of v.children) if (m.isInstancedMesh) for (let i = 0; i < m.count; i++) { const M = new T.Matrix4(); m.getMatrixAt(i, M); l.push({ nom: `traverse.${i + 1}`, geo: m.geometry, M, sol: true }); } else l.push({ nom: ['rail gauche', 'rail droit', 'câble'][k++], geo: m.geometry, M: m.matrixWorld.clone(), sol: true });
  return l;
}

console.log('1. les volumes');
{
  const c = cotes(), l = [], perces = {}; let tous = 0;
  for (const [id, f] of Object.entries(CATALOGUE)) {
    const { trous, vol, ouvertes, triangles } = volume(f.geo(c, DETAIL)); perces[id] = trous; tous += triangles; if (ouvertes || vol <= 0) l.push(`${id} (${ouvertes} arêtes ouvertes, ${vol.toFixed(2)} mm³)`);
  }
  dit(!l.length, l.length ? `volumes mal fermés : ${l.join(' ; ')}` : `${Object.keys(CATALOGUE).length} pièces, ${tous.toLocaleString('fr')} triangles, toutes fermées`);
  const attendu = { nez: 2, caisse: 12, coque_siege: 0, garniture: 0, harnais_gauche: 1, harnais_droit: 1, roue_porteuse: 1, roue_laterale: 1, roue_dessous: 1, roulement_timon: 1, bague_porteuse: 1, bague_galet: 1, axe_porteuse: 0, axe_lateral: 0, axe_dessous: 0 }, faux = Object.keys(attendu).filter(k => perces[k] !== attendu[k]);
  dit(!faux.length, faux.length ? `parois percées : ${faux.map(k => `${k} (${perces[k]} trous au lieu de ${attendu[k]})`).join(', ')}` : 'aucune paroi percée : chaque pièce a juste les trous prévus');
}

function roues(titre, t, c, centre) {                            // la distance de chaque roue au rail qu'elle suit
  t.groupe.updateMatrixWorld(true); let pire = 0, n = 0; const o = new T.Vector3(), a = new T.Vector3();
  for (const w of t.noeuds) if (w.userData.roule) { o.setFromMatrixPosition(w.matrixWorld); a.set(0, 0, 1).transformDirection(w.matrixWorld); pire = Math.max(pire, Math.abs(centre(o, a, w) - c.rail - w.userData.roule[1] - c.jeu)); n++; }
  return [pire, n];
}
console.log('2. les roues sur les rails');
{
  const t = train({ detail: 'leger', instancie: true }), c = t.cotes, droit = o => Math.hypot(Math.abs(o.y) - c.Y, o.z); const [e, n] = roues('', t, c, droit); dit(e < 1e-6, `${n} roues à ${c.jeu} mm de leur rail`);
  const tournees = () => t.noeuds.filter(n => n.userData.roule).map(n => { n.updateWorldMatrix(true, false); return new T.Vector3(1, 0, 0).transformDirection(n.matrixWorld); }); t.place(t.plat, 0); const a = tournees(); t.place(t.plat, 1.5); const b = tournees(); let pire = 0; t.noeuds.filter(n => n.userData.roule).forEach((n, i) => { pire = Math.max(pire, Math.abs(a[i].angleTo(b[i]) - 1.5 / n.userData.roule[1])); }); dit(pire < 1e-6, 'après 1,5 mm, chaque roue a tourné de 1,5 / rayon');
  // au point de contact, la roue ne glisse pas : la vitesse du bord est opposée à celle du train
  let glisse = 0; for (const n of t.noeuds) if (n.userData.roule) { t.place(t.plat, 0); n.updateWorldMatrix(true, false); const M0 = n.matrixWorld.clone(), o = new T.Vector3().setFromMatrixPosition(M0), y = Math.sign(o.y) * c.Y, vers = new T.Vector3(0, y - o.y, -o.z).setLength(n.userData.roule[1]), p = o.clone().add(vers).applyMatrix4(M0.clone().invert()), h = 1e-3; t.place(t.plat, h); n.updateWorldMatrix(true, false); glisse = Math.max(glisse, p.applyMatrix4(n.matrixWorld).sub(o.clone().add(vers)).length() / h); } dit(glisse < 1e-2, `au point de contact, le glissement est de ${(glisse * 100).toFixed(2)} % de la vitesse du train`);
}
console.log('3 et 4. rien ne se traverse, rien ne flotte');
const complet = (titre, k, opts = {}) => { const t = train({ detail: DETAIL, cotes: k, instancie: true }); if (opts.avant) opts.avant(t); const l = [...objets(t), ...deLaVoie(k, -152, 26)]; rapporte(titre, l, collisions(l)); };
complet('le train monté', {});
complet('harnais relevés', {}, { avant: t => { for (const n of t.noeuds) if (n.userData.piece.startsWith('harnais')) t.ouvre(n, 1); } });

console.log('5. en courbe et en montée');
for (const [titre, R, haut] of [['virage de 230 mm', 230, false], ['montée de 230 mm de rayon', 230, true]]) {
  const t = train({ detail: DETAIL, instancie: true }), c = t.cotes, centre = haut ? [0, 0, R] : [0, R, 0];
  const repere = s => { const a = s / R, S = Math.sin(a), C = Math.cos(a); return haut ? { p: [R * S, 0, R - R * C], t: [C, 0, S], n: [-S, 0, C] } : { p: [R * S, R - R * C, 0], t: [C, S, 0], n: [0, 0, 1] }; }; t.place(repere, 60);
  // la distance au rail se mesure dans le plan de l'essieu : le rail y est un cercle vu de face
  const [e] = roues('', t, c, o => { if (haut) return Math.hypot(Math.abs(o.y) - c.Y, R - Math.hypot(o.x, o.z - R)); const r = Math.hypot(o.x, o.y - R); return Math.hypot(Math.abs(R - r) - c.Y, o.z); }); dit(e < .03, `${titre} : les roues restent à moins de ${Math.max(.01, e).toFixed(2)} mm de leur place sur le rail`);
  t.groupe.updateMatrixWorld(true); let pire = 0; for (let i = 1; i < t.vehicules.length; i++) { const a = new T.Vector3(i > 1 ? c.xRotule : c.premier + c.xDouille, 0, c.zAttelage).applyMatrix4(t.vehicules[i].matrixWorld), b = new T.Vector3(i > 1 ? c.xCrochet : c.xDouille, 0, c.zAttelage).applyMatrix4(t.vehicules[i - 1].matrixWorld); pire = Math.max(pire, a.distanceTo(b)); } dit(pire < .01, `${titre} : attelages à ${pire.toFixed(4)} mm de leur logement`);
  const l = objets(t); rapporte(titre, [...l.map(o => ({ ...o, sol: o.piece === 'roue_porteuse' }))], collisions(l));
}
console.log('6. la vue éclatée');
{
  const t = train({ detail: DETAIL, instancie: true }), poses = () => { t.groupe.updateMatrixWorld(true); return t.noeuds.map(n => n.matrixWorld.clone()); }, a = poses(); t.eclate(1); const l = objets(t), r = collisions(l), g = new Set(r.traverse.map(([x, y]) => `${court(x.nom)} / ${court(y.nom)}`));
  dit(!g.size, `démonté : ${g.size ? `se traversent ${[...g].slice(0, 12).join(' ; ')}` : 'toutes les pièces sont séparées'}`); t.eclate(0); const b = poses(); let e = 0; a.forEach((m, i) => m.elements.forEach((x, k) => { e = Math.max(e, Math.abs(x - b[i].elements[k])); })); dit(e < 1e-9, 'remonté : chaque pièce est revenue exactement à sa place');
}
console.log('7. un autre écartement, un autre rail');
complet('entraxe 18,4', { entraxe: 18.4 }); complet('entraxe 22', { entraxe: 22 }); complet('rail de 1,9 mm de rayon', { rail: 1.9 });

console.log('8. le fichier de la page');
{
  const f = path.join(import.meta.dirname, '../../../tools/train/pieces.bin');
  if (!fs.existsSync(f)) dit(false, 'tools/train/pieces.bin manque : lancer exporter_train.mjs'); else { const { exporte } = await import('./exporter_train.mjs'); dit(Buffer.compare(fs.readFileSync(f), exporte()) === 0, 'tools/train/pieces.bin correspond aux modules'); }
}
fin();
