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

const DETAIL = 'moyen', MARGE = .05, CONTACT = .25;
let fautes = 0; const dit = (bon, texte) => { if (!bon) fautes++; console.log(`${bon ? '  ok    ' : '  FAUTE '}${texte}`); };

// une géométrie et sa grille de triangles, dans son propre repère
const MAILLE = .8, solides = new Map();
function solide(geo) {
  if (solides.has(geo)) return solides.get(geo);
  const p = geo.attributes.position.array, ix = geo.index ? geo.index.array : Uint32Array.from({ length: p.length / 3 }, (_, i) => i), t = new Float64Array(ix.length * 3), grille = new Map(), b = new T.Box3();
  for (let i = 0; i < ix.length; i++) for (let k = 0; k < 3; k++) t[3 * i + k] = p[3 * ix[i] + k];
  const n = ix.length / 3, v = new T.Vector3(); for (let i = 0; i < p.length; i += 3) b.expandByPoint(v.set(p[i], p[i + 1], p[i + 2]));
  const s = { p, ix, t, n, b, grille, aretes: null }; s.cases = (a, fait) => { const c = a.map(x => Math.floor(x / MAILLE)); for (let x = c[0]; x <= c[3]; x++) for (let y = c[1]; y <= c[4]; y++) for (let z = c[2]; z <= c[5]; z++) fait(((x + 512) * 1024 + y + 512) * 1024 + z + 512); };
  for (let i = 0; i < n; i++) { const o = 9 * i, m = k => Math.min(t[o + k], t[o + 3 + k], t[o + 6 + k]), M = k => Math.max(t[o + k], t[o + 3 + k], t[o + 6 + k]); s.cases([m(0), m(1), m(2), M(0), M(1), M(2)], c => { const l = grille.get(c); if (l) l.push(i); else grille.set(c, [i]); }); }
  const vues = new Set(), a = []; for (let i = 0; i < ix.length; i += 3) for (let k = 0; k < 3; k++) { const x = ix[i + k], y = ix[i + (k + 1) % 3], c = Math.min(x, y) * 4194304 + Math.max(x, y); if (!vues.has(c)) { vues.add(c); a.push(x, y); } } s.aretes = a;
  solides.set(geo, s); return s;
}
// les points où une arête de A traverse franchement une face de B ; M passe du repère de A à celui de B
function percees(A, B, M, max = 4) {
  const q = new Float64Array(A.p.length), v = new T.Vector3(), lieux = [], b = B.b.clone().expandByScalar(MARGE);
  for (let i = 0; i < A.p.length; i += 3) { v.set(A.p[i], A.p[i + 1], A.p[i + 2]).applyMatrix4(M); q[i] = v.x; q[i + 1] = v.y; q[i + 2] = v.z; }
  for (let e = 0; e < A.aretes.length && lieux.length < max; e += 2) {
    const i = 3 * A.aretes[e], j = 3 * A.aretes[e + 1], ax = q[i], ay = q[i + 1], az = q[i + 2], bx = q[j], by = q[j + 1], bz = q[j + 2], x0 = Math.min(ax, bx), x1 = Math.max(ax, bx), y0 = Math.min(ay, by), y1 = Math.max(ay, by), z0 = Math.min(az, bz), z1 = Math.max(az, bz);
    if (x1 < b.min.x || x0 > b.max.x || y1 < b.min.y || y0 > b.max.y || z1 < b.min.z || z0 > b.max.z) continue;
    const L = Math.hypot(bx - ax, by - ay, bz - az); if (L < 2 * MARGE) continue; const dx = (bx - ax) / L, dy = (by - ay) / L, dz = (bz - az) / L, t = B.t;
    B.cases([x0, y0, z0, x1, y1, z1], c => {
      for (const f of B.grille.get(c) || []) {
        const o = 9 * f, px = t[o], py = t[o + 1], pz = t[o + 2], ex = t[o + 3] - px, ey = t[o + 4] - py, ez = t[o + 5] - pz, fx = t[o + 6] - px, fy = t[o + 7] - py, fz = t[o + 8] - pz;
        const hx = dy * fz - dz * fy, hy = dz * fx - dx * fz, hz = dx * fy - dy * fx, det = ex * hx + ey * hy + ez * hz, aire = Math.hypot(ey * fz - ez * fy, ez * fx - ex * fz, ex * fy - ey * fx); const long = Math.max(Math.hypot(ex, ey, ez), Math.hypot(fx, fy, fz), Math.hypot(fx - ex, fy - ey, fz - ez)); if (Math.abs(det) < 1e-3 * aire || aire < .004 * long) continue;      // rasante, ou face trop fine pour avoir une direction
        const sx = ax - px, sy = ay - py, sz = az - pz, u = (sx * hx + sy * hy + sz * hz) / det; if (u < 0 || u > 1) continue;
        const gx = sy * ez - sz * ey, gy = sz * ex - sx * ez, gz = sx * ey - sy * ex, w = (dx * gx + dy * gy + dz * gz) / det; if (Math.min(u * aire / Math.hypot(fx, fy, fz), w * aire / Math.hypot(ex, ey, ez), (1 - u - w) * aire / Math.hypot(fx - ex, fy - ey, fz - ez)) < .015) continue;                 // une arête qui frôle le bord d'une face ne la traverse pas
        const l = (fx * gx + fy * gy + fz * gz) / det, enfonce = Math.abs(det) / aire; if (l * enfonce > MARGE && (L - l) * enfonce > MARGE) lieux.push([ax + dx * l, ay + dy * l, az + dz * l]);
      }
    });
  }
  return lieux;
}
// ce point est-il dans le volume ? on compte les faces au-dessus de lui
const dedans = (B, x, y, z) => [[1.7e-4, 2.3e-4], [-2.9e-4, 1.3e-4], [.7e-4, -3.1e-4]].filter(([a, b]) => impair(B, x + a, y + b, z)).length > 1;
function impair(B, x, y, z) { let n = 0; const t = B.t; for (let o = 0; o < t.length; o += 9) { const ax = t[o] - x, ay = t[o + 1] - y, bx = t[o + 3] - x, by = t[o + 4] - y, cx = t[o + 6] - x, cy = t[o + 7] - y, u = bx * cy - by * cx, v = cx * ay - cy * ax, w = ax * by - ay * bx; if ((u > 0 && v > 0 && w > 0) || (u < 0 && v < 0 && w < 0)) { if ((u * t[o + 2] + v * t[o + 5] + w * t[o + 8]) / (u + v + w) > z) n++; } } return n % 2 === 1; }
// la plus petite distance des sommets de A à la surface de B, jusqu'à `max`
const tri = new T.Triangle(), P = new T.Vector3(), Q = new T.Vector3();
function ecart(A, B, M, max) {
  let d = max; const b = B.b.clone().expandByScalar(max), t = B.t;
  for (let i = 0; i < A.p.length && d > .02; i += 3) { P.set(A.p[i], A.p[i + 1], A.p[i + 2]).applyMatrix4(M); if (!b.containsPoint(P)) continue; B.cases([P.x - d, P.y - d, P.z - d, P.x + d, P.y + d, P.z + d], c => { for (const f of B.grille.get(c) || []) { const o = 9 * f; tri.a.fromArray(t, o); tri.b.fromArray(t, o + 3); tri.c.fromArray(t, o + 6); tri.closestPointToPoint(P, Q); d = Math.min(d, Q.distanceTo(P)); } }); }
  return d;
}

const boite = o => o.geo.boundingBox ? o.geo.boundingBox.clone().applyMatrix4(o.M) : (o.geo.computeBoundingBox(), o.geo.boundingBox.clone().applyMatrix4(o.M));
const objets = t => { t.groupe.updateMatrixWorld(true); return t.noeuds.map(n => ({ nom: n.name, piece: n.userData.piece, geo: n.userData.geo, M: n.matrixWorld.clone(), n })); };
function deLaVoie(c, x0, x1) {
  const l = [], v = voie({ x0, x1, detail: DETAIL, cotes: c }).groupe; v.updateMatrixWorld(true); let k = 0;
  for (const m of v.children) if (m.isInstancedMesh) for (let i = 0; i < m.count; i++) { const M = new T.Matrix4(); m.getMatrixAt(i, M); l.push({ nom: `traverse.${i + 1}`, geo: m.geometry, M, sol: true }); } else l.push({ nom: ['rail gauche', 'rail droit', 'câble'][k++], geo: m.geometry, M: m.matrixWorld.clone(), sol: true });
  return l;
}
function collisions(l, marge) {
  const b = l.map(boite), vus = new Map(), traverse = [], touche = l.map(() => []); let paires = 0;
  for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) {
    if (l[i].sol && l[j].sol) { touche[i].push(j); touche[j].push(i); continue; }
    if (!b[i].clone().expandByScalar(CONTACT).intersectsBox(b[j])) continue; paires++;
    const M = l[j].M.clone().invert().multiply(l[i].M), cle = l[i].geo.uuid + l[j].geo.uuid + M.elements.map(x => x.toFixed(4)).join(); let r = vus.get(cle);
    if (!r) {
      const A = solide(l[i].geo), B = solide(l[j].geo), I = M.clone().invert(), p = percees(A, B, M), q = percees(B, A, I); P.fromArray(A.p).applyMatrix4(M); let d = dedans(B, P.x, P.y, P.z); P.fromArray(B.p).applyMatrix4(I); d ||= dedans(A, P.x, P.y, P.z);
      if (d && !p.length && !q.length && Math.min(ecart(A, B, M, CONTACT), ecart(B, A, I, CONTACT)) < MARGE) d = false;      // un sommet au contact, pas un volume avalé
      r = { p: p.map(x => new T.Vector3(...x).applyMatrix4(l[j].M)).concat(q.map(x => new T.Vector3(...x).applyMatrix4(l[i].M))), d, e: Math.min(ecart(A, B, M, CONTACT), ecart(B, A, I, CONTACT)) }; vus.set(cle, r);
    }
    if (r.p.length || r.d) traverse.push([l[i], l[j], r]); if (r.e < CONTACT || r.p.length) { touche[i].push(j); touche[j].push(i); }
  }
  return { traverse, touche, paires };
}
const court = n => n.replace(/\.\d+$/, '');
function rapporte(titre, l, { traverse, touche, paires }) {
  const g = new Map(); for (const [a, b, r] of traverse) { const k = [court(a.nom), court(b.nom)].join(' / '); if (!g.has(k)) g.set(k, r); }
  dit(!g.size, `${titre} : ${l.length} pièces, ${paires} paires voisines, ${g.size ? `${g.size} se traversent` : 'aucune ne se traverse'}`);
  for (const [k, r] of [...g].slice(0, 25)) console.log(`          ${k}${r.d ? ' (avalée)' : ''} : ${r.p.slice(0, 3).map(v => v.toArray().map(x => x.toFixed(2)).join(', ')).join(' ; ')}`);
  const vus = new Set(), pile = l.flatMap((o, i) => o.sol ? [i] : []); while (pile.length) { const i = pile.pop(); if (vus.has(i)) continue; vus.add(i); pile.push(...touche[i]); }
  const vol = l.filter((o, i) => !vus.has(i)); dit(!vol.length, vol.length ? `${titre} : flottent ${vol.map(o => o.nom).slice(0, 12).join(', ')}` : `${titre} : chaque pièce est portée, de proche en proche, par les rails`);
}

console.log('1. les volumes');
{
  const c = cotes(), l = [], perces = {}; let tous = 0;
  for (const [id, f] of Object.entries(CATALOGUE)) {
    const g = f.geo(c, DETAIL), p = g.attributes.position.array, ix = g.index.array, sommets = new Set(), ids = new Map(), id2 = [], ar = new Map(); let vol = 0, faces = 0;
    for (let i = 0; i < p.length; i += 3) { const k = [p[i], p[i + 1], p[i + 2]].map(x => Math.round(x * 5e3)).join(); if (!ids.has(k)) ids.set(k, ids.size); id2.push(ids.get(k)); }
    for (let i = 0; i < ix.length; i += 3) { const s = [0, 1, 2].map(k => id2[ix[i + k]]); if (new Set(s).size < 3) continue; faces++; s.forEach(k => sommets.add(k)); for (let k = 0; k < 3; k++) { const a = s[k], b = s[(k + 1) % 3], q = a < b ? `${a},${b}` : `${b},${a}`; ar.set(q, (ar.get(q) || 0) + (a < b ? 1 : -1)); } const [a, b, d] = [0, 1, 2].map(k => new T.Vector3().fromArray(p, 3 * ix[i + k])); vol += a.dot(b.cross(d)) / 6; }
    perces[id] = 1 - (sommets.size - ar.size + faces) / 2;                                              // le nombre de trous qui traversent la pièce (formule d'Euler)
    const ouvertes = [...ar.values()].filter(v => v).length; tous += ix.length / 3; if (ouvertes || vol <= 0) l.push(`${id} (${ouvertes} arêtes ouvertes, ${vol.toFixed(2)} mm³)`);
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
console.log(fautes ? `${fautes} faute(s)` : 'Tout est bon.'); process.exit(fautes ? 1 : 0);
