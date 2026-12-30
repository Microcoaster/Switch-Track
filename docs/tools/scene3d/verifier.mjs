// Vérifie la maquette : rien ne se traverse, rien ne flotte, et la carte en 3D est bien celle de la fabrication.
//
//     node --import ./docs/tools/scene3d/trois.mjs docs/tools/scene3d/verifier.mjs
//
// 1. les fils ne touchent aucune pièce, table à LEFT, au milieu et à RIGHT ;
// 2. les pièces qui ne doivent pas se traverser ne se traversent pas (au-delà de 0,15 mm) ;
// 3. chaque pièce rapportée touche celle qui la porte ;
// 4. chaque composant du fichier de placement a son volume en 3D, au même endroit.
import fs from 'node:fs';
import path from 'node:path';
import * as T from 'three';
import { construit } from '../../../tools/pupitre/maquette.js';

const ICI = import.meta.dirname, lis = f => fs.readFileSync(path.join(ICI, f)), tampon = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.length);
const maquette = await construit({ glb: tampon(lis('modeles/switch.glb')), json: JSON.parse(lis('modeles/carte.json')), bin: tampon(lis('modeles/carte.bin')) });
let fautes = 0; const dit = (bon, texte) => { if (!bon) fautes++; console.log(`${bon ? '  ok    ' : '  FAUTE '}${texte}`); };
const f1 = v => v.map(x => x.toFixed(1)).join(', ');

// les triangles d'un groupe, rangés dans une grille de 4 mm
class Solide {
  constructor(noms, garde = () => true) {
    this.t = []; this.grille = new Map(); maquette.groupe.updateMatrixWorld(true);
    for (const nom of [].concat(noms)) maquette.pieces[nom].traverse(o => {
      if (!o.isMesh || !garde(o)) return;
      const p = o.geometry.attributes.position, ix = o.geometry.index, n = ix ? ix.count : p.count, v = new T.Vector3(), pts = [];
      for (let i = 0; i < p.count; i++) pts.push(v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).toArray());
      for (let i = 0; i < n; i += 3) this.t.push([0, 1, 2].map(k => pts[ix ? ix.getX(i + k) : i + k]));
    });
    this.t.forEach((t, i) => this.cases([0, 1, 2].map(k => Math.min(t[0][k], t[1][k], t[2][k])), [0, 1, 2].map(k => Math.max(t[0][k], t[1][k], t[2][k])), c => { const l = this.grille.get(c); if (l) l.push(i); else this.grille.set(c, [i]); }));
  }
  cases(a, b, fait) { const [x0, y0, z0, x1, y1, z1] = [...a, ...b].map(v => Math.floor(v / 4)); for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) fait(`${x},${y},${z}`); }
  proches(a, b) { const s = new Set(); this.cases(a, b, c => { for (const i of this.grille.get(c) || []) s.add(i); }); return s; }
  distance(p, max) {
    let d = max; const tri = new T.Triangle(), q = new T.Vector3(...p), r = new T.Vector3();
    for (const i of this.proches(p.map(v => v - max), p.map(v => v + max))) { const t = this.t[i]; tri.set(new T.Vector3(...t[0]), new T.Vector3(...t[1]), new T.Vector3(...t[2])); tri.closestPointToPoint(q, r); const l = r.distanceTo(q); if (l < d) d = l; }
    return d;
  }
  // les endroits où une arête de A entre franchement dans une face de cette pièce
  percees(A, marge = .15) {
    const lieux = [], vues = new Set(), d = [0, 0, 0], e1 = [0, 0, 0], e2 = [0, 0, 0], croix = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], sc = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    for (const t of A.t) for (let k = 0; k < 3; k++) {
      const a = t[k], b = t[(k + 1) % 3], cle = [a, b].map(v => v.map(x => x.toFixed(2)).join()).sort().join('|'); if (vues.has(cle)) continue; vues.add(cle);
      const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); if (L < 2 * marge) continue;
      for (let i = 0; i < 3; i++) d[i] = (b[i] - a[i]) / L;
      for (const j of this.proches(a.map((v, i) => Math.min(v, b[i])), a.map((v, i) => Math.max(v, b[i])))) {
        const q = this.t[j]; for (let i = 0; i < 3; i++) { e1[i] = q[1][i] - q[0][i]; e2[i] = q[2][i] - q[0][i]; }
        const h = croix(d, e2), det = sc(e1, h), aire = Math.hypot(...croix(e1, e2)); if (Math.abs(det) < 1e-4 * aire || !aire) continue;
        const s = a.map((v, i) => v - q[0][i]), u = sc(s, h) / det, g = croix(s, e1), v = sc(d, g) / det, w = sc(e2, g) / det;
        const enfonce = Math.abs(det) / aire;                                        // sinus de l'angle entre l'arête et la face
        if (u > .001 && v > .001 && u + v < .999 && w * enfonce > marge && (L - w) * enfonce > marge) lieux.push(a.map((x, i) => x + d[i] * w));
      }
    }
    return lieux;
  }
}
const groupes = lieux => { const g = []; for (const p of lieux) { const m = g.find(q => Math.hypot(...q.map((v, i) => v - p[i])) < 6); if (!m) g.push(p); } return g; };

console.log('1. les fils');
const FILS = [...maquette.pieces.fils_verin.children, ...maquette.pieces.fils_detecteur.children].filter(o => o.userData.chemin);
const AUTRES = ['chassis', 'voies_fixes', 'socle', 'verin', 'pieds_droite', 'pieds_gauche', 'vis', 'boulons_droite', 'boulons_gauche', 'support', 'vis_carte', 'vis_support', 'passerelle', 'vis_passerelle', 'carte'];
const fixes = new Solide(AUTRES);
for (const o of FILS) {
  const { chemin, rayon } = o.userData; let pire = [9];
  // on laisse de côté le trou du bornier, et la sortie de la pièce d'où part le fil
  chemin.forEach((p, i) => { const q = p.toArray(); if (q[1] < 429.6 && q[2] < 60) return; if (i < 6) return; const d = fixes.distance(q, 3) - rayon; if (d < pire[0]) pire = [d, q]; });
  dit(pire[0] > .2, `${o.name} : au plus près, ${pire[0] > 2 ? 'plus de 2' : pire[0].toFixed(2)} mm des pièces fixes${pire[1] ? ` en ${f1(pire[1])}` : ''}`);
}
for (const k of [0, .5, 1]) {
  maquette.table(k); const mobile = new Solide(['table', 'tige', 'vis_table']); let pire = [9];
  for (const o of FILS) for (const p of o.userData.chemin) { const d = mobile.distance(p.toArray(), 3) - o.userData.rayon; if (d < pire[0]) pire = [d, p.toArray(), o.name]; }
  dit(pire[0] > .5, `table à ${k} : ${pire[0] > 2 ? 'plus de 2' : pire[0].toFixed(2)} mm entre les fils et ce qui bouge${pire[1] ? ` (${pire[2]}, ${f1(pire[1])})` : ''}`);
}
for (let i = 0; i < FILS.length; i++) for (let j = i + 1; j < FILS.length; j++) {
  let d = 9; for (const p of FILS[i].userData.chemin) for (const q of FILS[j].userData.chemin) d = Math.min(d, p.distanceTo(q)); d -= FILS[i].userData.rayon + FILS[j].userData.rayon;
  if (d < 0) dit(false, `${FILS[i].name} et ${FILS[j].name} se traversent (${d.toFixed(2)} mm)`);
}

console.log('2. les pièces qui ne doivent pas se traverser');
// l'encre de la sérigraphie (mtl58) a une épaisseur dans le modèle d'EasyEDA, presque aucune en vrai : elle ne compte pas
const sansEncre = o => o.name !== 'mtl58';
const croise = (a, b, marge) => { const A = new Solide(a, sansEncre), B = new Solide(b, sansEncre), l = groupes([...B.percees(A, marge), ...A.percees(B, marge)]); dit(!l.length, `${a} / ${b}${l.length ? ` : ${l.length} endroit(s), ${l.slice(0, 5).map(f1).join(' ; ')}` : ''}`); };
maquette.table(0);
croise('support', 'carte'); croise('support', 'chassis'); croise('support', 'pieds_droite'); croise('support', 'pieds_gauche'); croise('support', 'verin'); croise('support', 'socle'); croise('support', 'vis'); croise('support', 'boulons_droite');
croise('carte', 'chassis'); croise('carte', 'pieds_droite'); croise('carte', 'verin'); croise('carte', 'socle');
for (const k of [0, .5, 1]) {
  maquette.table(k); const mobile = ['table', 'tige'];
  for (const n of ['support', 'carte', 'passerelle', 'detecteur', 'pieds_gauche', 'pieds_droite']) { const A = new Solide(n), B = new Solide(mobile), l = groupes([...B.percees(A), ...A.percees(B)]); if (l.length) dit(false, `table à ${k} / ${n} : ${l.map(f1).slice(0, 5).join(' ; ')}`); else if (n === 'support') dit(true, `table à ${k} : ne touche ni le support, ni la carte`); }
}
maquette.table(0);

console.log('3. ce qui est porté touche ce qui porte');
const contact = (a, b, max = .3) => { const A = new Solide(a), B = new Solide(b), vus = new Set(); let d = 9; for (const t of A.t) for (const p of [...t, [0, 1, 2].map(i => (t[0][i] + t[1][i] + t[2][i]) / 3)]) { const c = f1(p); if (vus.has(c)) continue; vus.add(c); d = Math.min(d, B.distance(p, 2)); if (d < .05) break; } dit(d < max, `${a} contre ${b} : ${d.toFixed(2)} mm`); };
contact('support', 'chassis'); contact('support', 'carte'); contact('vis_carte', 'carte'); contact('vis_support', 'support'); contact('detecteur', 'chassis'); contact('fils_detecteur', 'detecteur'); contact('fils_verin', 'verin'); contact('passerelle', 'chassis'); contact('vis_passerelle', 'passerelle');

console.log('4. la carte et son fichier de placement');
{
  const csv = new TextDecoder('utf-16le').decode(lis('../../../hardware/fabrication/CPL_SwitchTrack_v1.0.csv')).split(/\r?\n/).slice(1).map(l => l.split('\t').map(c => c.replace(/"/g, ''))).filter(l => l.length > 10);
  // les volumes du modèle, morceau par morceau
  const boites = [];
  for (const o of maquette.pieces.carte.children) {
    if (!o.isMesh || !/^mtl|^cell/.test(o.name) || ['mtl58', 'mtl59'].includes(o.name)) continue;
    const p = o.geometry.attributes.position, ix = o.geometry.index.array, points = new Map(), id = [], pere = [];
    for (let i = 0; i < p.count; i++) { const c = [p.getX(i), p.getY(i), p.getZ(i)].map(v => v.toFixed(2)).join(); if (!points.has(c)) { points.set(c, pere.length); pere.push(pere.length); } id.push(points.get(c)); }
    const trouve = i => { while (pere[i] !== i) i = pere[i] = pere[pere[i]]; return i; };
    for (let i = 0; i < ix.length; i += 3) { const a = trouve(id[ix[i]]); pere[trouve(id[ix[i + 1]])] = a; pere[trouve(id[ix[i + 2]])] = a; }
    const b = new Map(), v = new T.Vector3(); for (let i = 0; i < p.count; i++) { const r = trouve(id[i]); if (!b.has(r)) b.set(r, new T.Box3()); b.get(r).expandByPoint(v.fromBufferAttribute(p, i)); }
    boites.push(...b.values());
  }
  const absents = [], loin = [];
  for (const l of csv) {
    const [nom, , , mx, my] = l, x = parseFloat(mx), y = parseFloat(my), dessous = l[10] === 'B';
    const ici = boites.filter(b => (dessous ? b.min.z < -1.75 : b.max.z > .1) && b.min.x - .2 < x && b.max.x + .2 > x && b.min.y - .2 < y && b.max.y + .2 > y);
    if (!ici.length) absents.push(nom);
  }
  // les prises et les commandes : le centre du corps, face au centre donné à la fabrique
  const corps = { J1: 'mtl26', J2: 'mtl28', J3: 'mtl53', J4: 'mtl53', USB1: 'mtl51', SW3: 'mtl44', SW4: 'mtl45', SW1: 'mtl41', SW2: 'mtl41', BT1: 'cell_wrap', BT2: 'cell_wrap' };
  const cotes = [];
  for (const [nom, mtl] of Object.entries(corps)) {
    const l = csv.find(c => c[0] === nom), x = parseFloat(l[3]), y = parseFloat(l[4]), g = maquette.pieces.carte.children.find(o => o.name === mtl).geometry.attributes.position, b = new T.Box3(), v = new T.Vector3();
    const rx = /^BT/.test(nom) ? 99 : /^SW[12]$/.test(nom) ? 3 : 6.5, ry = /^BT/.test(nom) ? 10 : 6.5; for (let i = 0; i < g.count; i++) { v.fromBufferAttribute(g, i); if (Math.abs(v.x - x) < rx && Math.abs(v.y - y) < ry) b.expandByPoint(v); }
    const c = b.getCenter(v), e = Math.abs(c.x - x); cotes.push(`${nom} ${e.toFixed(2)}`); if (e > .5) loin.push(`${nom} (${(c.x - x).toFixed(2)} mm)`);
  }
  dit(!absents.length, `${csv.length} composants placés, ${csv.length - absents.length} retrouvés en 3D${absents.length ? ` ; sans volume : ${absents.join(', ')}` : ''}`);
  dit(!loin.length, `prises et commandes, écart le long de la carte en mm : ${cotes.join(', ')}`);
}
console.log(fautes ? `${fautes} faute(s)` : 'Tout est bon.'); process.exit(fautes ? 1 : 0);
