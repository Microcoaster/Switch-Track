// De quoi mouler une pièce : des volumes décrits par leur distance signée, puis un maillage.
//
// Un volume est { d(x, y, z), b } : d est négatif dedans, positif dehors, et vaut la distance à la surface ;
// b est sa boîte [x0, y0, z0, x1, y1, z1]. On les réunit et on les creuse avec un vrai congé dans l'angle,
// comme sur une pièce moulée. Tout est en millimètres.
import * as T from 'three';

const { abs, min, max, sqrt, sign } = Math, hypot = (a, b, c = 0) => sqrt(a * a + b * b + c * c);          // Math.hypot est dix fois plus lent
const boiteVide = () => [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];

// ───────────── les volumes ─────────────
// un pavé, donné par ses faces ; r est le rayon de ses arêtes
export function pave(x0, x1, y0, y1, z0, z1, r = .15) {
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, cz = (z0 + z1) / 2, a = (x1 - x0) / 2 - r, b = (y1 - y0) / 2 - r, c = (z1 - z0) / 2 - r;
  return { b: [x0, y0, z0, x1, y1, z1], d(x, y, z) { const X = abs(x - cx) - a, Y = abs(y - cy) - b, Z = abs(z - cz) - c; return hypot(max(X, 0), max(Y, 0), max(Z, 0)) + min(max(X, Y, Z), 0) - r; } };
}
// un cylindre d'axe x, y ou z ; r est son rayon, a0 et a1 ses deux bouts, c son centre dans les deux autres axes, dans l'ordre x, y, z
export function cylindre(axe, c, r, a0, a1, arete = .15) {
  const m = (a0 + a1) / 2, h = (a1 - a0) / 2 - arete, R = r - arete, [u, v] = c;
  const f = (p, q, s) => { const A = hypot(p - u, q - v) - R, B = abs(s - m) - h; return hypot(max(A, 0), max(B, 0)) + min(max(A, B), 0) - arete; };
  if (axe === 'x') return { b: [a0, u - r, v - r, a1, u + r, v + r], d: (x, y, z) => f(y, z, x) };
  if (axe === 'y') return { b: [u - r, a0, v - r, u + r, a1, v + r], d: (x, y, z) => f(x, z, y) };
  return { b: [u - r, v - r, a0, u + r, v + r, a1], d: (x, y, z) => f(x, y, z) };
}
export function sphere([a, b, c], r) { return { b: [a - r, b - r, c - r, a + r, b + r, c + r], d: (x, y, z) => hypot(x - a, y - b, z - c) - r }; }
// un ellipsoïde (distance approchée, juste près de la surface)
export function oeuf([a, b, c], [rx, ry, rz]) {
  return { b: [a - rx, b - ry, c - rz, a + rx, b + ry, c + rz], d(x, y, z) { x -= a; y -= b; z -= c; const k = hypot(x / rx, y / ry, z / rz), l = hypot(x / rx / rx, y / ry / ry, z / rz / rz); return l < 1e-9 ? -min(rx, ry, rz) : k * (k - 1) / l; } };
}
// une tige ronde entre deux points ; le rayon peut changer d'un bout à l'autre
export function tige([ax, ay, az], [bx, by, bz], r0, r1 = r0) {
  const ux = bx - ax, uy = by - ay, uz = bz - az, L = ux * ux + uy * uy + uz * uz || 1e-9, R = max(r0, r1);
  return { b: [min(ax, bx) - R, min(ay, by) - R, min(az, bz) - R, max(ax, bx) + R, max(ay, by) + R, max(az, bz) + R],
    d(x, y, z) { const t = min(1, max(0, ((x - ax) * ux + (y - ay) * uy + (z - az) * uz) / L)); return hypot(x - ax - t * ux, y - ay - t * uy, z - az - t * uz) - r0 - (r1 - r0) * t; } };
}
// un fil plié : une suite de points [x, y, z, rayon], lissée. La distance est prise à la courbe elle-même, pas à une ligne brisée :
// l'échantillon le plus proche, puis deux pas de Newton sur la parabole qui passe par lui et ses voisins.
export function fil(points, n = 60) {
  const c = new T.CatmullRomCurve3(points.map(p => new T.Vector3(p[0], p[1], p[2])), false, 'centripetal'), m = points.length - 1, P = new Float64Array(12 * (n + 1)), b = boiteVide();
  const lu = i => { const t = min(1, max(0, i / n)), k = min(m - 1, Math.floor(t * m)), f = t * m - k, q = c.getPoint(t), g = f * f * (3 - 2 * f); return [q.x, q.y, q.z, points[k][3] * (1 - g) + points[k + 1][3] * g]; };
  for (let i = 0; i <= n; i++) { const q = lu(i), a = i ? lu(i - 1) : null, e = i < n ? lu(i + 1) : null, A = a || q.map((v, j) => 2 * v - e[j]), E = e || q.map((v, j) => 2 * v - a[j]); for (let j = 0; j < 4; j++) { P[12 * i + j] = q[j]; P[12 * i + 4 + j] = (E[j] - A[j]) / 2; P[12 * i + 8 + j] = j < 3 ? E[j] - 2 * q[j] + A[j] : 0; } for (let j = 0; j < 3; j++) { b[j] = min(b[j], q[j] - q[3]); b[j + 3] = max(b[j + 3], q[j] + q[3]); } }
  return { b, d(x, y, z) {
    let k = 0, dm = Infinity; for (let i = 0; i <= n; i++) { const u = x - P[12 * i], v = y - P[12 * i + 1], w = z - P[12 * i + 2], d = u * u + v * v + w * w; if (d < dm) { dm = d; k = i; } }
    const o = 12 * k, X = x - P[o], Y = y - P[o + 1], Z = z - P[o + 2], tx = P[o + 4], ty = P[o + 5], tz = P[o + 6], cx = P[o + 8], cy = P[o + 9], cz = P[o + 10], TT = tx * tx + ty * ty + tz * tz; let s = (X * tx + Y * ty + Z * tz) / TT;
    for (let i = 0; i < 2; i++) { s = min(1, max(-1, s)); const ex = X - tx * s - cx * s * s / 2, ey = Y - ty * s - cy * s * s / 2, ez = Z - tz * s - cz * s * s / 2, gx = tx + cx * s, gy = ty + cy * s, gz = tz + cz * s; s += (ex * gx + ey * gy + ez * gz) / (gx * gx + gy * gy + gz * gz || 1); }
    s = min(k === n ? 0 : 1, max(k ? -1 : 0, s)); return hypot(X - tx * s - cx * s * s / 2, Y - ty * s - cy * s * s / 2, Z - tz * s - cz * s * s / 2) - P[o + 3] - P[o + 7] * s;
  } };
}

// Un contour : des points [u, v] ou [u, v, rayon] ; le rayon arrondit le coin.
export function contour(pts) {
  const n = pts.length, s = [];
  for (let i = 0; i < n; i++) {
    const p = pts[i], r = p[2] || 0; if (!r) { s.push([p[0], p[1]]); continue; }
    const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], ua = [a[0] - p[0], a[1] - p[1]], ub = [b[0] - p[0], b[1] - p[1]], la = hypot(...ua), lb = hypot(...ub);
    ua[0] /= la; ua[1] /= la; ub[0] /= lb; ub[1] /= lb;
    const cs = ua[0] * ub[0] + ua[1] * ub[1], demi = Math.acos(max(-1, min(1, cs))) / 2, t = min(r / Math.tan(demi), la * .49, lb * .49), R = t * Math.tan(demi);
    const bi = [ua[0] + ub[0], ua[1] + ub[1]], lbi = hypot(...bi) || 1, C = [p[0] + bi[0] / lbi * R / Math.sin(demi), p[1] + bi[1] / lbi * R / Math.sin(demi)];
    const A0 = Math.atan2(p[1] + ua[1] * t - C[1], p[0] + ua[0] * t - C[0]); let dA = Math.atan2(p[1] + ub[1] * t - C[1], p[0] + ub[0] * t - C[0]) - A0; if (dA > Math.PI) dA -= 2 * Math.PI; if (dA < -Math.PI) dA += 2 * Math.PI;
    const k = max(2, Math.ceil(abs(dA) / .22)); for (let j = 0; j <= k; j++) s.push([C[0] + R * Math.cos(A0 + dA * j / k), C[1] + R * Math.sin(A0 + dA * j / k)]);
  }
  return s;
}
// une ligne souple qui passe par tous les points donnés, n segments entre deux points
export function courbe(pts, n = 5) {
  const s = [], q = i => pts[max(0, min(pts.length - 1, i))];
  for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < n; j++) {
    const t = j / n, [a, b, c, d] = [q(i - 1), q(i), q(i + 1), q(i + 2)];
    s.push([0, 1].map(k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t)));
  }
  return [...s, pts[pts.length - 1].slice(0, 2)];
}
// la distance signée à un contour fermé
function plan(pts) {
  const n = pts.length, X = pts.map(p => p[0]), Y = pts.map(p => p[1]);
  return (u, v) => {
    let d = Infinity, s = 1;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const ex = X[j] - X[i], ey = Y[j] - Y[i], wx = u - X[i], wy = v - Y[i], t = min(1, max(0, (wx * ex + wy * ey) / (ex * ex + ey * ey || 1e-12))), bx = wx - ex * t, by = wy - ey * t;
      d = min(d, bx * bx + by * by); const a = v >= Y[i], b = v < Y[j], c = ex * wy > ey * wx; if ((a && b && c) || (!a && !b && !c)) s = -s;
    }
    return s * sqrt(d);
  };
}
export const retrait = (pts, r) => {                                    // le même contour, rentré de r
  const n = pts.length; let aire = 0; for (let i = 0, j = n - 1; i < n; j = i++) aire += pts[j][0] * pts[i][1] - pts[i][0] * pts[j][1]; const o = sign(aire);
  return pts.map((p, i) => {
    const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], e = [p[0] - a[0], p[1] - a[1]], f = [b[0] - p[0], b[1] - p[1]], le = hypot(...e) || 1e-9, lf = hypot(...f) || 1e-9;
    const n1 = [-e[1] / le * o, e[0] / le * o], n2 = [-f[1] / lf * o, f[0] / lf * o], k = 1 + n1[0] * n2[0] + n1[1] * n2[1], m = r / max(k, .25); return [p[0] + (n1[0] + n2[0]) * m, p[1] + (n1[1] + n2[1]) * m];
  });
};
// un contour extrudé le long d'un axe, de a0 à a1, arêtes arrondies de r. Le contour est dans les deux autres axes, dans l'ordre x, y, z.
export function prisme(axe, pts, a0, a1, r = .15) {
  const C = contour(pts), f = plan(r ? retrait(C, r) : C), m = (a0 + a1) / 2, h = (a1 - a0) / 2 - r, us = C.map(p => p[0]), vs = C.map(p => p[1]), u0 = min(...us), u1 = max(...us), v0 = min(...vs), v1 = max(...vs);
  const g = (u, v, s) => { const B = abs(s - m) - h, U = max(u0 - u, u - u1, v0 - v, v - v1); if (U > 3 || B > 3) return hypot(max(U, 0), max(B - r, 0)); const A = f(u, v); return hypot(max(A, 0), max(B, 0)) + min(max(A, B), 0) - r; };
  if (axe === 'x') return { b: [a0, u0, v0, a1, u1, v1], d: (x, y, z) => g(y, z, x) };
  if (axe === 'y') return { b: [u0, a0, v0, u1, a1, v1], d: (x, y, z) => g(x, z, y) };
  return { b: [u0, v0, a0, u1, v1, a1], d: (x, y, z) => g(x, y, z) };
}

// ───────────── les assemblages ─────────────
const horsBoite = (b, x, y, z) => { const X = x < b[0] ? b[0] - x : x > b[3] ? x - b[3] : 0, Y = y < b[1] ? b[1] - y : y > b[4] ? y - b[4] : 0, Z = z < b[2] ? b[2] - z : z > b[5] ? z - b[5] : 0; return X || Y || Z ? sqrt(X * X + Y * Y + Z * Z) : 0; };
// `l(x, y, z, R)`, quand il existe, rend le même volume sans les morceaux qui ne comptent pas dans la boule de centre (x, y, z) et de rayon R :
// le maillage travaille bloc par bloc, et ne calcule ainsi que ce qui est proche.
const local = (s, x, y, z, R) => (s.l ? s.l(x, y, z, R) : s);
// réunit ; k est le rayon du congé dans l'angle rentrant
export function union(k, ...s) {
  s = s.flat().filter(Boolean); const n = s.length, b = boiteVide(); for (const q of s) for (let i = 0; i < 3; i++) { b[i] = min(b[i], q.b[i]); b[i + 3] = max(b[i + 3], q.b[i + 3]); }
  if (n === 1) return s[0];
  return { b, l(x, y, z, R) { const v = s.map(q => q.d(x, y, z)), U = max(k, min(...v) + R); return union(k, ...s.filter((q, i) => v[i] - R < U).map(q => local(q, x, y, z, R))); }, d(x, y, z) {
    let d = Infinity;
    for (let i = 0; i < n; i++) { const q = s[i], l = horsBoite(q.b, x, y, z); if (l >= max(k, d)) continue; const e = q.d(x, y, z); d = k && d < k + 1 && e < k + 1 ? max(k, min(d, e)) - hypot(max(k - d, 0), max(k - e, 0)) : min(d, e); }
    if (d === Infinity) { for (let i = 0; i < n; i++) d = min(d, max(horsBoite(s[i].b, x, y, z), .01)); }
    return d;
  } };
}
// creuse a avec tous les autres ; k arrondit l'arête laissée
export function moins(k, a, ...s) {
  s = s.flat().filter(Boolean); const n = s.length;
  if (!n) return a;
  return { b: a.b.slice(), l(x, y, z, R) { const v = a.d(x, y, z); return moins(k, local(a, x, y, z, R), ...s.filter(q => q.d(x, y, z) < 2 * R + k - v).map(q => local(q, x, y, z, R))); }, d(x, y, z) {
    let d = a.d(x, y, z);
    for (let i = 0; i < n; i++) { const q = s[i], l = horsBoite(q.b, x, y, z); if (-l <= d - k && l > k) continue; const e = -q.d(x, y, z); d = k && d > -k - 1 && e > -k - 1 ? min(-k, max(d, e)) + hypot(max(k + d, 0), max(k + e, 0)) : max(d, e); }
    return d;
  } };
}
export function commun(k, a, c) {
  const b = a.b.map((v, i) => (i < 3 ? max(v, c.b[i]) : min(v, c.b[i])));
  return { b, l: (x, y, z, R) => commun(k, local(a, x, y, z, R), local(c, x, y, z, R)), d(x, y, z) { const d = a.d(x, y, z), e = c.d(x, y, z); return k ? min(-k, max(d, e)) + hypot(max(k + d, 0), max(k + e, 0)) : max(d, e); } };
}
export const demi = (axe, a, sens) => { const i = 'xyz'.indexOf(axe), b = [-1e3, -1e3, -1e3, 1e3, 1e3, 1e3]; b[sens > 0 ? i : i + 3] = a; return { b, d: (x, y, z) => sens * (a - (i === 0 ? x : i === 1 ? y : z)) }; };      // un demi-espace
// déplacements
export const pousse = (s, a, b, c) => ({ l: (x, y, z, R) => pousse(local(s, x - a, y - b, z - c, R), a, b, c), b: s.b.map((v, i) => v + [a, b, c][i % 3]), d: (x, y, z) => s.d(x - a, y - b, z - c) });
export const symetrique = s => { const m = max(abs(s.b[1]), abs(s.b[4])); return { b: [s.b[0], -m, s.b[2], s.b[3], m, s.b[5]], l: (x, y, z, R) => symetrique(local(s, x, abs(y), z, R)), d: (x, y, z) => s.d(x, abs(y), z) }; };      // ce qui est décrit pour y > 0, recopié de l'autre côté
export const miroir = s => ({ l: (x, y, z, R) => miroir(local(s, x, -y, z, R)), b: [s.b[0], -s.b[4], s.b[2], s.b[3], -s.b[1], s.b[5]], d: (x, y, z) => s.d(x, -y, z) });
export function tourne(s, axe, angle, [cx, cy, cz] = [0, 0, 0]) {
  const co = Math.cos(angle), si = Math.sin(angle), i = 'xyz'.indexOf(axe), u = (i + 1) % 3, v = (i + 2) % 3, C = [cx, cy, cz], b = boiteVide();
  for (let k = 0; k < 8; k++) { const p = [s.b[k & 1 ? 3 : 0], s.b[k & 2 ? 4 : 1], s.b[k & 4 ? 5 : 2]], q = p.slice(), a = p[u] - C[u], e = p[v] - C[v]; q[u] = C[u] + co * a - si * e; q[v] = C[v] + si * a + co * e; for (let j = 0; j < 3; j++) { b[j] = min(b[j], q[j]); b[j + 3] = max(b[j + 3], q[j]); } }
  return { b, d: i === 0 ? (x, y, z) => { y -= cy; z -= cz; return s.d(x, cy + co * y + si * z, cz - si * y + co * z); } : i === 1 ? (x, y, z) => { z -= cz; x -= cx; return s.d(cx - si * z + co * x, y, cz + co * z + si * x); } : (x, y, z) => { x -= cx; y -= cy; return s.d(cx + co * x + si * y, cy - si * x + co * y, z); } };
}

// ───────────── le maillage ─────────────
// La finesse : le pas de la grille, en mm, et l'écart toléré quand on enlève les triangles inutiles.
export const DETAILS = { fin: [.115, .0022], moyen: [.2, .007], leger: [.34, .025] };
const memoire = new Map();
export function maille(cle, detail, fabrique) {                  // une même pièce n'est maillée qu'une fois
  const c = `${cle}|${detail}`; if (!memoire.has(c)) memoire.set(c, moule(fabrique(), detail)); return memoire.get(c);
}

export function moule(tout, detail = 'moyen') {
  let s = tout;
  const [h, ecart] = Array.isArray(detail) ? detail : DETAILS[detail], M = 1.5 * h, o = [s.b[0] - M, s.b[1] - M, s.b[2] - M], B = 6;
  const nb = [0, 1, 2].map(i => Math.ceil((s.b[i + 3] - s.b[i] + 2 * M) / h / B)), N = nb.map(v => v * B + 1), [NX, NY, NZ] = N, val = new Float32Array(NX * NY * NZ).fill(1e3), id = (i, j, k) => i + NX * (j + NY * k), actifs = [], proches = [], R = .87 * B * h + 2 * h;
  // on ne calcule que les blocs que la surface peut traverser
  const portee = B * h * .87 * 1.25, gros = new Float32Array(nb[0] * nb[1] * nb[2]);
  for (let c = 0; c < nb[2]; c++) for (let b = 0; b < nb[1]; b++) for (let a = 0; a < nb[0]; a++) {
    const C = [o[0] + (a + .5) * B * h, o[1] + (b + .5) * B * h, o[2] + (c + .5) * B * h], m = tout.d(...C); gros[a + nb[0] * (b + nb[1] * c)] = m; if (abs(m) > portee) continue; actifs.push(a, b, c); s = local(tout, ...C, R); proches.push(s);
    for (let k = c * B; k <= (c + 1) * B; k++) for (let j = b * B; j <= (b + 1) * B; j++) for (let i = a * B; i <= (a + 1) * B; i++) { const q = id(i, j, k); if (val[q] === 1e3) val[q] = s.d(o[0] + i * h, o[1] + j * h, o[2] + k * h) || 1e-9; }
  }
  const som = new Map(), P = [], NS = [], F = [], g = [0, 0, 0], e = h * .25;
  const pente = (x, y, z) => { const a = s.d(x + e, y - e, z - e), b = s.d(x - e, y - e, z + e), c = s.d(x - e, y + e, z - e), d = s.d(x + e, y + e, z + e); g[0] = a - b - c + d; g[1] = -a - b + c + d; g[2] = -a + b - c + d; const l = hypot(...g) || 1; g[0] /= l; g[1] /= l; g[2] /= l; };
  // là où la surface coupe une arête de la grille : le point et sa normale, calculés une seule fois
  const coupes = new Map(), coupe = (i, j, k, a) => {
    const q = id(i, j, k), cle = q * 3 + a; let r = coupes.get(cle); if (r) return r;
    let u = 0, w = 1, A = val[q], D = val[id(i + (a === 0), j + (a === 1), k + (a === 2))]; const X = o[0] + i * h, Y = o[1] + j * h, Z = o[2] + k * h, en = f => s.d(X + (a === 0 ? f * h : 0), Y + (a === 1 ? f * h : 0), Z + (a === 2 ? f * h : 0)); let f = A / (A - D);
    let m = 0; for (let t = 0; t < 3; t++) { m = en(f); if (abs(m) < 1e-3 * h) break; if ((m < 0) === (A < 0)) { u = f; A = m; } else { w = f; D = m; } f = u + (w - u) * A / (A - D); m = 0; }
    const x = X + (a === 0 ? f * h : 0), y = Y + (a === 1 ? f * h : 0), z = Z + (a === 2 ? f * h : 0), p = h * .12, nx = s.d(x + p, y, z) - m, ny = s.d(x, y + p, z) - m, nz = s.d(x, y, z + p) - m, l = hypot(nx, ny, nz) || 1;
    r = [x, y, z, nx / l, ny / l, nz / l]; coupes.set(cle, r); return r;
  };
  // Un sommet par case. Sur une face lisse il est posé sur la surface ; sur une arête vive il se met à la rencontre des plans (« dual contouring »).
  const sommet = (i, j, k) => {
    const q = id(i, j, k); let v = som.get(q); if (v !== undefined) return v;
    const C = [], c = []; for (let t = 0; t < 8; t++) c.push(val[id(i + (t & 1), j + (t >> 1 & 1), k + (t >> 2))]);
    for (let t = 0; t < 8; t++) for (let u = 1, a = 0; u < 8; u <<= 1, a++) if (!(t & u) && (c[t] < 0) !== (c[t | u] < 0)) C.push(coupe(i + (t & 1), j + (t >> 1 & 1), k + (t >> 2), a));
    const n = C.length; let x = 0, y = 0, z = 0; for (const p of C) { x += p[0] / n; y += p[1] / n; z += p[2] / n; }
    let vifs = 1; for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) vifs = min(vifs, C[a][3] * C[b][3] + C[a][4] * C[b][4] + C[a][5] * C[b][5]);
    {
      const e = vifs > .8 ? .15 : .02, A = [e, 0, 0, e, 0, e], B = [0, 0, 0]; for (const p of C) { const d = p[3] * (p[0] - x) + p[4] * (p[1] - y) + p[5] * (p[2] - z); A[0] += p[3] * p[3]; A[1] += p[3] * p[4]; A[2] += p[3] * p[5]; A[3] += p[4] * p[4]; A[4] += p[4] * p[5]; A[5] += p[5] * p[5]; B[0] += d * p[3]; B[1] += d * p[4]; B[2] += d * p[5]; }
      const [a, b, cc, d, f, m] = A, D = a * (d * m - f * f) - b * (b * m - f * cc) + cc * (b * f - d * cc);
      const dx = (B[0] * (d * m - f * f) - b * (B[1] * m - f * B[2]) + cc * (B[1] * f - d * B[2])) / D, dy = (a * (B[1] * m - f * B[2]) - B[0] * (b * m - f * cc) + cc * (b * B[2] - B[1] * cc)) / D, dz = (a * (d * B[2] - B[1] * f) - b * (b * B[2] - B[1] * cc) + B[0] * (b * f - d * cc)) / D;
      const borne = (w, i) => min(o[i[0]] + (i[1] + 1.05) * h, max(o[i[0]] + (i[1] - .05) * h, w)); x = borne(x + dx, [0, i]); y = borne(y + dy, [1, j]); z = borne(z + dz, [2, k]);
    }
    v = P.length / 3; P.push(x, y, z); let nx = 0, ny = 0, nz = 0; for (const p of C) { nx += p[3]; ny += p[4]; nz += p[5]; } const ln = hypot(nx, ny, nz) || 1; NS.push(nx / ln, ny / ln, nz / ln); som.set(q, v); return v;
  };
  const vu = new Set();
  for (let t = 0; t < actifs.length; t += 3) for (let k = (s = proches[t / 3], actifs[t + 2] * B); k <= (actifs[t + 2] + 1) * B; k++) for (let j = actifs[t + 1] * B; j <= (actifs[t + 1] + 1) * B; j++) for (let i = actifs[t] * B; i <= (actifs[t] + 1) * B; i++) {
    const q = id(i, j, k), dans = val[q] < 0;
    for (let a = 0; a < 3; a++) {
      const p = [i, j, k]; if (++p[a] >= N[a]) continue; const w = val[id(...p)]; if (w === 1e3 || val[q] === 1e3 || (w < 0) === dans) continue;
      const u = (a + 1) % 3, v = (a + 2) % 3, C = [i, j, k]; if (!C[u] || !C[v] || C[u] >= N[u] - 1 || C[v] >= N[v] - 1) continue; const cle = q * 3 + a; if (vu.has(cle)) continue; vu.add(cle);
      const S = [[1, 1], [0, 1], [0, 0], [1, 0]].map(([m, n]) => { const D = C.slice(); D[u] -= m; D[v] -= n; return sommet(...D); }); if (!dans) S.reverse(); F.push(S[0], S[1], S[2], S[0], S[2], S[3]);
    }
  }
  // le creux et l'arête, lus dans le volume : là où la poussière se dépose, là où le frottement polit
  const nv = P.length / 3, creux = new Float32Array(nv), vif = new Float32Array(nv);
  const lit = (x, y, z) => {                                       // la distance, lue dans la grille ; au-delà des blocs calculés, celle du bloc
    const u = (x - o[0]) / h, v = (y - o[1]) / h, w = (z - o[2]) / h; if (u < 0 || v < 0 || w < 0 || u >= NX - 1 || v >= NY - 1 || w >= NZ - 1) return 9;
    const i = u | 0, j = v | 0, k = w | 0, q = id(i, j, k); if (val[q] === 1e3 || val[q + 1 + NX + NX * NY] === 1e3) return gros[(i / B | 0) + nb[0] * ((j / B | 0) + nb[1] * (k / B | 0))] - portee * .4;
    const a = u - i, b = v - j, c = w - k, L = (p, r, t) => p + (r - p) * t, S = NX * NY; return L(L(L(val[q], val[q + 1], a), L(val[q + NX], val[q + NX + 1], a), b), L(L(val[q + S], val[q + S + 1], a), L(val[q + S + NX], val[q + S + NX + 1], a), b), c);
  };
  for (let i = 0; i < nv; i++) {
    const x = P[3 * i], y = P[3 * i + 1], z = P[3 * i + 2], u = NS[3 * i], v = NS[3 * i + 1], n = NS[3 * i + 2]; let a = 0, w = 1, t = 0;
    for (const r of [.25, .55, 1.1, 2]) { a += w * min(r, max(0, r - lit(x + u * r, y + v * r, z + n * r))) / r; t += w; w *= .8; }
    creux[i] = min(1, a / t); vif[i] = min(1, max(0, .3 + lit(x - u * .3, y - v * .3, z - n * .3)) / .12);
  }
  s = tout;
  // après l'allègement, chaque sommet revient exactement sur la surface
  const cale = p => { const d = s.d(p[0], p[1], p[2]); if (abs(d) > 1e-4 && abs(d) < h) { pente(...p); p[0] -= d * g[0]; p[1] -= d * g[1]; p[2] -= d * g[2]; } };
  return allege(P, F, creux, vif, ecart, cale);
}

// Enlève les triangles dont on peut se passer : contraction d'arêtes par erreur quadratique (Garland et Heckbert),
// en parcourant les triangles seuil après seuil. Une pièce plate finit avec quelques grands triangles, un congé garde les siens.
function allege(P, F, creux, vif, ecart, cale) {
  const nv = P.length / 3, nf = F.length / 3, Q = new Float64Array(nv * 10), mort = new Uint8Array(nf), sale = new Uint8Array(nf), N = new Float64Array(nf * 3), pos = Float64Array.from(P), f = Uint32Array.from(F), autour = Array.from({ length: nv }, () => []);
  const normale = t => { const a = 3 * f[3 * t], b = 3 * f[3 * t + 1], c = 3 * f[3 * t + 2], ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2]; let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const l = hypot(x, y, z) || 1e-12; N[3 * t] = x / l; N[3 * t + 1] = y / l; N[3 * t + 2] = z / l; return l; };
  for (let t = 0; t < nf; t++) {
    normale(t); const a = N[3 * t], b = N[3 * t + 1], c = N[3 * t + 2], p = 3 * f[3 * t], d = -(a * pos[p] + b * pos[p + 1] + c * pos[p + 2]), q = [a * a, a * b, a * c, a * d, b * b, b * c, b * d, c * c, c * d, d * d];
    for (let i = 0; i < 3; i++) { const v = f[3 * t + i]; autour[v].push(t); for (let j = 0; j < 10; j++) Q[10 * v + j] += q[j]; }
  }
  const S = new Float64Array(10), erreur = (x, y, z) => S[0] * x * x + 2 * S[1] * x * y + 2 * S[2] * x * z + 2 * S[3] * x + S[4] * y * y + 2 * S[5] * y * z + 2 * S[6] * y + S[7] * z * z + 2 * S[8] * z + S[9], best = [0, 0, 0];
  const cout = (a, b) => {
    for (let j = 0; j < 10; j++) S[j] = Q[10 * a + j] + Q[10 * b + j];
    const A = 3 * a, B = 3 * b, d = S[0] * (S[4] * S[7] - S[5] * S[5]) - S[1] * (S[1] * S[7] - S[5] * S[2]) + S[2] * (S[1] * S[5] - S[4] * S[2]), L = hypot(pos[A] - pos[B], pos[A + 1] - pos[B + 1], pos[A + 2] - pos[B + 2]); let e = Infinity;
    const essai = (x, y, z) => { const v = abs(erreur(x, y, z)); if (v < e) { e = v; best[0] = x; best[1] = y; best[2] = z; } };
    essai(pos[A], pos[A + 1], pos[A + 2]); essai(pos[B], pos[B + 1], pos[B + 2]); essai((pos[A] + pos[B]) / 2, (pos[A + 1] + pos[B + 1]) / 2, (pos[A + 2] + pos[B + 2]) / 2);
    if (abs(d) > 1e-4) {
      const r = [-S[3], -S[6], -S[8]], x = (r[0] * (S[4] * S[7] - S[5] * S[5]) - S[1] * (r[1] * S[7] - S[5] * r[2]) + S[2] * (r[1] * S[5] - S[4] * r[2])) / d, y = (S[0] * (r[1] * S[7] - S[5] * r[2]) - r[0] * (S[1] * S[7] - S[5] * S[2]) + S[2] * (S[1] * r[2] - r[1] * S[2])) / d, z = (S[0] * (S[4] * r[2] - r[1] * S[5]) - S[1] * (S[1] * r[2] - r[1] * S[2]) + r[0] * (S[1] * S[5] - S[4] * S[2])) / d;
      if (hypot(x - (pos[A] + pos[B]) / 2, y - (pos[A + 1] + pos[B + 1]) / 2, z - (pos[A + 2] + pos[B + 2]) / 2) < L) essai(x, y, z);
    }
    const dc = creux[a] - creux[b]; return e + 4e-4 * dc * dc * L * L + 1e-7 * L * L;                 // on garde de quoi porter la poussière, et on préfère les arêtes courtes
  };
  const retourne = (v, autre) => {                               // la contraction plierait-elle un triangle ?
    for (const t of autour[v]) {
      if (mort[t]) continue; const i = f[3 * t] === v ? 0 : f[3 * t + 1] === v ? 1 : 2, a = f[3 * t + (i + 1) % 3], b = f[3 * t + (i + 2) % 3]; if (a === autre || b === autre) continue;
      const A = 3 * a, B = 3 * b, ux = pos[A] - best[0], uy = pos[A + 1] - best[1], uz = pos[A + 2] - best[2], vx = pos[B] - best[0], vy = pos[B + 1] - best[1], vz = pos[B + 2] - best[2], lu = hypot(ux, uy, uz) || 1e-12, lv = hypot(vx, vy, vz) || 1e-12;
      if (abs((ux * vx + uy * vy + uz * vz) / lu / lv) > .9985) return true;
      const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = hypot(x, y, z) || 1e-12; if ((x * N[3 * t] + y * N[3 * t + 1] + z * N[3 * t + 2]) / l < .5) return true;
    }
    return false;
  };
  const limite = ecart * ecart, tours = 14;
  for (let n = 0; n < tours; n++) {
    const seuil = limite * Math.pow((n + 1) / tours, 3); sale.fill(0); let enleves = 0;
    for (let t = 0; t < nf; t++) {
      if (mort[t] || sale[t]) continue;
      for (let i = 0; i < 3; i++) {
        const a = f[3 * t + i], b = f[3 * t + (i + 1) % 3]; if (cout(a, b) > seuil || retourne(a, b) || retourne(b, a)) continue;
        // les deux sommets ne doivent partager que les deux triangles de l'arête, sinon la surface se pince
        const va = new Set(); for (const q of autour[a]) if (!mort[q]) for (let j = 0; j < 3; j++) va.add(f[3 * q + j]); const vb = new Set(); for (const q of autour[b]) if (!mort[q]) for (let j = 0; j < 3; j++) if (va.has(f[3 * q + j])) vb.add(f[3 * q + j]); if (vb.size !== 4) continue;
        pos[3 * a] = best[0]; pos[3 * a + 1] = best[1]; pos[3 * a + 2] = best[2]; for (let j = 0; j < 10; j++) Q[10 * a + j] += Q[10 * b + j]; creux[a] = (creux[a] + creux[b]) / 2; vif[a] = max(vif[a], vif[b]);
        for (const q of autour[b]) { if (mort[q]) continue; for (let j = 0; j < 3; j++) if (f[3 * q + j] === b) f[3 * q + j] = a; autour[a].push(q); }
        autour[b] = []; const reste = []; for (const q of autour[a]) { if (mort[q]) continue; const A = f[3 * q], B = f[3 * q + 1], C = f[3 * q + 2]; if (A === B || B === C || A === C) { mort[q] = 1; enleves++; continue; } normale(q); sale[q] = 1; reste.push(q); } autour[a] = reste; break;
      }
    }
    if (!enleves && n > 6) break;
  }
  for (let v = 0; v < nv; v++) if (autour[v].length) { const p = [pos[3 * v], pos[3 * v + 1], pos[3 * v + 2]]; cale(p); pos[3 * v] = p[0]; pos[3 * v + 1] = p[1]; pos[3 * v + 2] = p[2]; }
  // Les normales : à chaque coin, la moyenne des faces voisines qui tournent de moins de 38°, pesées par leur aire.
  // Un plat reste plat jusqu'à son arête, et l'arrondi prend tout le dégradé.
  const aire = new Float64Array(nf); for (let t = 0; t < nf; t++) if (!mort[t]) aire[t] = normale(t);
  const vp = [], vn = [], va = [], ix = [], coins = new Map(), seuil = Math.cos(38 * Math.PI / 180);
  for (let t = 0; t < nf; t++) {
    if (mort[t]) continue;
    for (let i = 0; i < 3; i++) {
      const v = f[3 * t + i]; let x = 0, y = 0, z = 0; for (const q of autour[v]) { if (mort[q] || N[3 * t] * N[3 * q] + N[3 * t + 1] * N[3 * q + 1] + N[3 * t + 2] * N[3 * q + 2] < seuil) continue; const w = aire[q]; x += N[3 * q] * w; y += N[3 * q + 1] * w; z += N[3 * q + 2] * w; }
      const l = hypot(x, y, z) || 1; x /= l; y /= l; z /= l; const c = `${v}|${Math.round(x * 40)}|${Math.round(y * 40)}|${Math.round(z * 40)}`; let k = coins.get(c);
      if (k === undefined) { k = vp.length / 3; coins.set(c, k); vp.push(pos[3 * v], pos[3 * v + 1], pos[3 * v + 2]); vn.push(x, y, z); va.push(creux[v], vif[v]); } ix.push(k);
    }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(vp, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(vn, 3)); g.setAttribute('usure', new T.Float32BufferAttribute(va, 2)); g.setIndex(ix); g.computeBoundingBox(); g.computeBoundingSphere(); return g;
}

// ───────────── les pièces tournées ─────────────
// Un profil [rayon, hauteur, creux, arête] tourné autour de z, avec des arêtes franches : chaque segment a ses normales.
export function tour(profil, n = 48, { creux = 0 } = {}) {
  const p = [], q = [], u = [], ix = [];
  for (let i = 1; i < profil.length; i++) {
    const [r0, z0] = profil[i - 1], [r1, z1] = profil[i], l = hypot(r1 - r0, z1 - z0) || 1, nr = (z1 - z0) / l, nz = -(r1 - r0) / l, b = p.length / 3;
    for (let j = 0; j <= n; j++) { const a = j / n * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a); p.push(r0 * c, r0 * s, z0, r1 * c, r1 * s, z1); q.push(nr * c, nr * s, nz, nr * c, nr * s, nz); u.push(profil[i - 1][2] ?? creux, profil[i - 1][3] || 0, profil[i][2] ?? creux, profil[i][3] || 0); }
    for (let j = 0; j < n; j++) { const k = b + 2 * j; if (r0 > 1e-6) ix.push(k, k + 2, k + 1); if (r1 > 1e-6) ix.push(k + 1, k + 2, k + 3); }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(q, 3)); g.setAttribute('usure', new T.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.computeBoundingBox(); g.computeBoundingSphere(); return g;
}
