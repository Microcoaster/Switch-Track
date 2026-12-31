// Ce que partagent les contrôles du train et de la voie : mesurer un volume, chercher les pièces qui se traversent et celles qui flottent.
import * as T from 'three';

const MARGE = .05, CONTACT = .25;
let fautes = 0; export const dit = (bon, texte) => { if (!bon) fautes++; console.log(`${bon ? '  ok    ' : '  FAUTE '}${texte}`); };
export const fin = () => { console.log(fautes ? `${fautes} faute(s)` : 'Tout est bon.'); process.exit(fautes ? 1 : 0); };

// une géométrie et sa grille de triangles, dans son propre repère
const MAILLE = .8, solides = new Map();
function solide(geo) {
  if (solides.has(geo)) return solides.get(geo);
  const p = geo.attributes.position.array, lus = new Map(), ix = (geo.index ? Uint32Array.from(geo.index.array) : Uint32Array.from({ length: p.length / 3 }, (_, i) => i)).map(i => { const k = `${p[3 * i].toFixed(4)},${p[3 * i + 1].toFixed(4)},${p[3 * i + 2].toFixed(4)}`; if (!lus.has(k)) lus.set(k, i); return lus.get(k); }), t = new Float64Array(ix.length * 3), grille = new Map(), b = new T.Box3();
  for (let i = 0; i < ix.length; i++) for (let k = 0; k < 3; k++) t[3 * i + k] = p[3 * ix[i] + k];
  const n = ix.length / 3, v = new T.Vector3(); for (let i = 0; i < p.length; i += 3) b.expandByPoint(v.set(p[i], p[i + 1], p[i + 2]));
  const s = { p, ix, t, n, b, grille, aretes: null }; s.cases = (a, fait) => { const c = a.map(x => Math.floor(x / MAILLE)); for (let x = c[0]; x <= c[3]; x++) for (let y = c[1]; y <= c[4]; y++) for (let z = c[2]; z <= c[5]; z++) fait(((x + 512) * 1024 + y + 512) * 1024 + z + 512); };
  for (let i = 0; i < n; i++) { const o = 9 * i, m = k => Math.min(t[o + k], t[o + 3 + k], t[o + 6 + k]), M = k => Math.max(t[o + k], t[o + 3 + k], t[o + 6 + k]); s.cases([m(0), m(1), m(2), M(0), M(1), M(2)], c => { const l = grille.get(c); if (l) l.push(i); else grille.set(c, [i]); }); }
  const vues = new Set(), a = []; for (let i = 0; i < ix.length; i += 3) for (let k = 0; k < 3; k++) { const x = ix[i + k], y = ix[i + (k + 1) % 3], c = Math.min(x, y) * 4194304 + Math.max(x, y); if (!vues.has(c)) { vues.add(c); a.push(x, y); } } s.aretes = a;
  solides.set(geo, s); return s;
}
// les points où une arête de A traverse franchement une face de B ; M passe du repère de A à celui de B
function percees(A, B, M, max = 4, MARGE = .05) {
  const q = new Float64Array(A.p.length), v = new T.Vector3(), lieux = [], b = B.b.clone().expandByScalar(MARGE);
  for (let i = 0; i < A.p.length; i += 3) { v.set(A.p[i], A.p[i + 1], A.p[i + 2]).applyMatrix4(M); q[i] = v.x; q[i + 1] = v.y; q[i + 2] = v.z; }
  for (let e = 0; e < A.aretes.length && lieux.length < max; e += 2) {
    const i = 3 * A.aretes[e], j = 3 * A.aretes[e + 1], ax = q[i], ay = q[i + 1], az = q[i + 2], bx = q[j], by = q[j + 1], bz = q[j + 2], x0 = Math.min(ax, bx), x1 = Math.max(ax, bx), y0 = Math.min(ay, by), y1 = Math.max(ay, by), z0 = Math.min(az, bz), z1 = Math.max(az, bz);
    if (x1 < b.min.x || x0 > b.max.x || y1 < b.min.y || y0 > b.max.y || z1 < b.min.z || z0 > b.max.z) continue;
    const L = Math.hypot(bx - ax, by - ay, bz - az); if (L < 2 * MARGE) continue; const dx = (bx - ax) / L, dy = (by - ay) / L, dz = (bz - az) / L, t = B.t;
    // on ne suit l'arête que dans la boîte de B, par bouts de 3 mm : une longue arête en biais couvrirait sinon des millions de cases
    let l0 = 0, l1 = L; for (const [o, u, m, k] of [[ax, dx, b.min.x, b.max.x], [ay, dy, b.min.y, b.max.y], [az, dz, b.min.z, b.max.z]]) { if (Math.abs(u) < 1e-9) continue; const r = (m - o) / u, w = (k - o) / u; l0 = Math.max(l0, Math.min(r, w)); l1 = Math.min(l1, Math.max(r, w)); }
    for (let d0 = l0; d0 < l1; d0 += 3) { const d1 = Math.min(l1, d0 + 3), X0 = ax + dx * d0, X1 = ax + dx * d1, Y0 = ay + dy * d0, Y1 = ay + dy * d1, Z0 = az + dz * d0, Z1 = az + dz * d1; B.cases([Math.min(X0, X1), Math.min(Y0, Y1), Math.min(Z0, Z1), Math.max(X0, X1), Math.max(Y0, Y1), Math.max(Z0, Z1)], c => {
      for (const f of B.grille.get(c) || []) {
        const o = 9 * f, px = t[o], py = t[o + 1], pz = t[o + 2], ex = t[o + 3] - px, ey = t[o + 4] - py, ez = t[o + 5] - pz, fx = t[o + 6] - px, fy = t[o + 7] - py, fz = t[o + 8] - pz;
        const hx = dy * fz - dz * fy, hy = dz * fx - dx * fz, hz = dx * fy - dy * fx, det = ex * hx + ey * hy + ez * hz, aire = Math.hypot(ey * fz - ez * fy, ez * fx - ex * fz, ex * fy - ey * fx); const long = Math.max(Math.hypot(ex, ey, ez), Math.hypot(fx, fy, fz), Math.hypot(fx - ex, fy - ey, fz - ez)); if (Math.abs(det) < 1e-3 * aire || aire < .004 * long) continue;      // rasante, ou face trop fine pour avoir une direction
        const sx = ax - px, sy = ay - py, sz = az - pz, u = (sx * hx + sy * hy + sz * hz) / det; if (u < 0 || u > 1) continue;
        const gx = sy * ez - sz * ey, gy = sz * ex - sx * ez, gz = sx * ey - sy * ex, w = (dx * gx + dy * gy + dz * gz) / det; if (Math.min(u * aire / Math.hypot(fx, fy, fz), w * aire / Math.hypot(ex, ey, ez), (1 - u - w) * aire / Math.hypot(fx - ex, fy - ey, fz - ez)) < .015) continue;                 // une arête qui frôle le bord d'une face ne la traverse pas
        const l = (fx * gx + fy * gy + fz * gz) / det, enfonce = Math.abs(det) / aire; if (l * enfonce > MARGE && (L - l) * enfonce > MARGE) lieux.push([ax + dx * l, ay + dy * l, az + dz * l]);
      }
    }); }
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

// marge(a, b) : ce que deux pièces ont le droit de se prendre, 0,05 mm sauf avis contraire
export function collisions(l, marge = () => MARGE) {
  const b = l.map(boite), vus = new Map(), traverse = [], touche = l.map(() => []); let paires = 0;
  for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) {
    if (l[i].sol && l[j].sol) { touche[i].push(j); touche[j].push(i); continue; }
    if (!b[i].clone().expandByScalar(CONTACT).intersectsBox(b[j])) continue; paires++;
    const M = l[j].M.clone().invert().multiply(l[i].M), cle = l[i].geo.uuid + l[j].geo.uuid + M.elements.map(x => x.toFixed(4)).join(); let r = vus.get(cle);
    if (!r) {
      const A = solide(l[i].geo), B = solide(l[j].geo), I = M.clone().invert(), m = marge(l[i], l[j]), p = percees(A, B, M, 4, m), q = percees(B, A, I, 4, m); P.fromArray(A.p).applyMatrix4(M); let d = dedans(B, P.x, P.y, P.z); P.fromArray(B.p).applyMatrix4(I); d ||= dedans(A, P.x, P.y, P.z);
      if (d && !p.length && !q.length && Math.min(ecart(A, B, M, CONTACT), ecart(B, A, I, CONTACT)) < MARGE) d = false;      // un sommet au contact, pas un volume avalé
      r = { p: p.map(x => new T.Vector3(...x).applyMatrix4(l[j].M)).concat(q.map(x => new T.Vector3(...x).applyMatrix4(l[i].M))), d, e: Math.min(ecart(A, B, M, CONTACT), ecart(B, A, I, CONTACT)) }; vus.set(cle, r);
    }
    if (r.p.length || r.d) traverse.push([l[i], l[j], r]); if (r.e < CONTACT || r.p.length) { touche[i].push(j); touche[j].push(i); }
  }
  return { traverse, touche, paires };
}
export const court = n => n.replace(/\.\d+$/, '');
export function rapporte(titre, l, { traverse, touche, paires }) {
  const g = new Map(); for (const [a, b, r] of traverse) { const k = [court(a.nom), court(b.nom)].join(' / '); if (!g.has(k)) g.set(k, r); }
  dit(!g.size, `${titre} : ${l.length} pièces, ${paires} paires voisines, ${g.size ? `${g.size} se traversent` : 'aucune ne se traverse'}`);
  for (const [k, r] of [...g].slice(0, 25)) console.log(`          ${k}${r.d ? ' (avalée)' : ''} : ${r.p.slice(0, 3).map(v => v.toArray().map(x => x.toFixed(2)).join(', ')).join(' ; ')}`);
  const vus = new Set(), pile = l.flatMap((o, i) => o.sol ? [i] : []); while (pile.length) { const i = pile.pop(); if (vus.has(i)) continue; vus.add(i); pile.push(...touche[i]); }
  const vol = l.filter((o, i) => !vus.has(i)); dit(!vol.length, vol.length ? `${titre} : flottent ${vol.map(o => o.nom).slice(0, 12).join(', ')}` : `${titre} : chaque pièce est portée, de proche en proche, jusqu'à ce qui la porte`);
}

// Un maillage est-il fermé ? Le nombre d'arêtes ouvertes, le volume, et le nombre de trous qui traversent la pièce (formule d'Euler).
export function volume(g) {
  const p = g.attributes.position.array, ix = g.index ? g.index.array : Array.from({ length: p.length / 3 }, (_, i) => i), sommets = new Set(), ids = new Map(), id2 = [], ar = new Map(); let vol = 0, faces = 0;
  for (let i = 0; i < p.length; i += 3) { const k = [p[i], p[i + 1], p[i + 2]].map(x => Math.round(x * 5e3)).join(); if (!ids.has(k)) ids.set(k, ids.size); id2.push(ids.get(k)); }
  for (let i = 0; i < ix.length; i += 3) { const s = [0, 1, 2].map(k => id2[ix[i + k]]); if (new Set(s).size < 3) continue; faces++; s.forEach(k => sommets.add(k)); for (let k = 0; k < 3; k++) { const a = s[k], b = s[(k + 1) % 3], q = a < b ? `${a},${b}` : `${b},${a}`; ar.set(q, (ar.get(q) || 0) + (a < b ? 1 : -1)); } const [a, b, d] = [0, 1, 2].map(k => new T.Vector3().fromArray(p, 3 * ix[i + k])); vol += a.dot(b.cross(d)) / 6; }
  const trous = 1 - (sommets.size - ar.size + faces) / 2;                                              // le nombre de trous qui traversent la pièce (formule d'Euler)
  return { trous, vol, ouvertes: [...ar.values()].filter(v => v).length, triangles: ix.length / 3 };
}
