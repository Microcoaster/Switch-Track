// Le circuit de démonstration autour du module : la voie, ses supports, les plaques de sol, le spike
// du rollback et le train. Le pupitre ne s'en sert pas ; les images et les animations, si.
//
// Même repère que la maquette (tools/pupitre/maquette.js) : millimètres, sol à z = 0.
// Les pièces suivent le kit MicroCoaster Legacy : tubes de 23, 37, 59, 96 et 155 mm, Joint-A à E,
// Platform-C, câble central, traverses tous les 14,2 mm.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Y0, ZR, XB, PENTE, COURBE, dev } from '../../../tools/pupitre/geometrie.js';
import { soude } from '../../../tools/pupitre/maquette.js';
import { wagon } from './pieces/wagon.js';
import { build as plaqueC, ANNEAU_X, DISQUE_X } from './pieces/plaque_c.js';

const V = (x, y, z) => new T.Vector3(x, y, z), U = 1 / Math.hypot(1, PENTE);
const TRONCON = 105, RT = 4;                                    // un tronçon droit ; le rayon d'un tube de structure
// le spike : au bout de la voie directe, un quart de cercle de rayon RS, puis la verticale, sur NSP tronçons
const XS = -113, RS = 230, ARC = RS * Math.PI / 2, NSP = 5, DEPART = dev(46.5);
// un point du spike, à la distance d le long de la voie et à la hauteur h au-dessus des rails : [x, z, angle]
export function spike(d, h = 0) {
  if (d <= 0) return [XS - d, ZR + h, 0];
  if (d < ARC) { const a = d / RS; return [XS - (RS - h) * Math.sin(a), ZR + RS - (RS - h) * Math.cos(a), a]; }
  return [XS - (RS - h), ZR + RS + (d - ARC), Math.PI / 2];
}

const NOIR = () => new T.MeshStandardMaterial({ name: '252528', color: '#252528', metalness: 0, roughness: .78 });

// ───────────── la voie : deux rails gris, un câble central noir, des traverses clipsées ─────────────
function voie(g, noir, gris, repere, longueur) {
  const BAS = -5.9, fr = s => { const o = repere(s), p = V(...o.p), t = V(...o.t), n = V(...o.n); return { p, t, n, b: new T.Vector3().crossVectors(n, t) }; };
  const pose = (m4, q) => m4.makeBasis(q.t, q.b, q.n).setPosition(q.p);
  const ajoute = (geo, mat) => { const m = new T.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
  const tube = (dy, dz, r, mat) => {
    class C extends T.Curve { getPoint(k, o = new T.Vector3()) { const q = fr(k * longueur); o.copy(q.p).addScaledVector(q.b, dy).addScaledVector(q.n, dz); return dy && k === 0 ? o.addScaledVector(q.t, -1) : o; } }
    ajoute(new T.TubeGeometry(new C(), Math.ceil(longueur / 2.5), r, 20, false), mat);
  };
  tube(9.2, 0, 1.6, gris); tube(-9.2, 0, 1.6, gris); tube(0, BAS, 2, noir);
  // le raccord avec la voie du module
  const raccord = [new T.CylinderGeometry(3.3, 3.3, 19, 28).rotateZ(Math.PI / 2).translate(-1.5, 0, BAS)];
  const traverse = [new T.CylinderGeometry(3, 3, 2.4, 28).rotateZ(Math.PI / 2).translate(0, 0, BAS), new T.BoxGeometry(1.8, 15.6, 1.3).translate(0, 0, -2.3)];
  for (const c of [-1, 1]) {
    const a = c * Math.atan2(3.2, 6);
    raccord.push(new T.BoxGeometry(16, 1.5, 3.4).translate(0, c * 7.35, -1.5), new T.BoxGeometry(16, 7.4, 1.3).rotateX(a).translate(0, c * 4.5, BAS + 3.1));
    traverse.push(new T.BoxGeometry(1.8, 7.2, 1.5).rotateX(a).translate(0, c * 4.5, BAS + 3.1), new T.BoxGeometry(2.2, 1.7, 2.4).translate(0, c * 7.35, -.9));
  }
  ajoute(soude(raccord), noir).applyMatrix4(pose(new T.Matrix4(), fr(10.1)));
  const n = Math.floor((longueur - 6) / 14.2) + 1, im = new T.InstancedMesh(soude(traverse), noir, n), m4 = new T.Matrix4();
  for (let j = 0; j < n; j++) im.setMatrixAt(j, pose(m4, fr(3 + j * 14.2)));
  im.castShadow = im.receiveShadow = true; im.frustumCulled = false; g.add(im);
}

// un même bloc, posé à plusieurs endroits : [x, y, angle]
function recopie(g, blocs, places) {
  const o = new T.Object3D();
  for (const [mat, geo] of blocs) {
    const im = new T.InstancedMesh(geo, mat, places.length);
    places.forEach(([x, y, angle], j) => { o.position.set(x, y, 0); o.rotation.set(0, 0, angle); o.updateMatrix(); im.setMatrixAt(j, o.matrix); });
    im.castShadow = im.receiveShadow = true; im.frustumCulled = false; g.add(im);
  }
}

// ───────────── la structure du spike ─────────────
function structure(g, noir) {
  const acier = new T.MeshStandardMaterial({ color: '#8d9096', metalness: .6, roughness: .4 }), P = [], A = [], X = V(1, 0, 0), Y = V(0, 1, 0);
  const cyl = (a, b, r, liste = P, n = 28) => {
    const d = new T.Vector3().subVectors(b, a), q = new T.Quaternion().setFromUnitVectors(Y, d.clone().normalize());
    liste.push(new T.CylinderGeometry(r, r, d.length(), n).applyQuaternion(q).translate(...a.clone().addScaledVector(d, .5).toArray()));
  };
  const plus = (p, u, s) => p.clone().addScaledVector(u, s);
  // une grande longueur est faite de tubes du kit mis bout à bout par des Joint-C
  const TUBES = [96, 59, 37, 23, 155], JC = 2.4, assemblages = [];
  (function f(i, s, l) { if (l.length) assemblages.push([s + JC * (l.length - 1), l.slice()]); if (l.length < 6) for (let j = i; j < 5; j++) { l.push(TUBES[j]); f(j, s + TUBES[j], l); l.pop(); } })(0, 0, []);
  const meilleur = (L, max) => { let b = null; for (const [s, l] of assemblages) { if (l.some(x => x > max)) continue; const e = Math.abs(s - L) + l.length * 1.5; if (!b || e < b[0]) b = [e, s, l]; } return b; };
  const poutre = (a, b, sym = false, max = 96) => {
    const L = a.distanceTo(b), u = b.clone().sub(a).normalize(), at = s => plus(a, u, s), [, total, choix] = meilleur(L, max);
    let seg = choix.slice().sort((x, y) => y - x), p = 0; const k = L / total;
    if (sym && seg.length > 2) { const r = []; seg.forEach((s, i) => (i % 2 ? r.unshift(s) : r.push(s))); seg = r; }
    seg.forEach((s, i) => { cyl(at(p), at(p + s * k), RT); p += s * k; if (i < seg.length - 1) { cyl(at(p - 1.6), at(p + JC * k + 1.6), RT + .7); cyl(at(p), at(p + JC * k), RT + 2.1, P, 36); p += JC * k; } });
  };
  // deux têtes rondes de Joint-A et Joint-B accolées, sur un boulon M3 d'axe ax
  const oeils = (p, ax, n = 2) => {
    for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * 4.05; cyl(plus(p, ax, o - 1.95), plus(p, ax, o + 1.95), RT, P, 32); }
    const h = n * 2.02; cyl(plus(p, ax, -h - 1), plus(p, ax, -h), 1.7, A, 6); cyl(plus(p, ax, h), plus(p, ax, h + 1), 1.7, A, 6);
  };
  const collier = (p, u) => cyl(plus(p, u, -4), plus(p, u, 4), RT + 1.4, P, 32);
  // Joint-B et Joint-A : une bague sur le tube porteur (centre c, axe d), une patte tournée vers le tube qui arrive, un boulon. Rend le centre du boulon.
  const articulation = (c, d, vers) => {
    const u = d.clone().normalize(), b0 = vers.clone().sub(c), r = b0.addScaledVector(u, -b0.dot(u)).normalize(), ax = new T.Vector3().crossVectors(u, r).normalize(), p = plus(c, r, 2 * RT + 2), b = vers.clone().sub(p).normalize();
    collier(c, u); cyl(plus(plus(c, r, RT), ax, 2.02), plus(p, ax, 2.02), 2.5); cyl(plus(p, b, RT + 1.4), plus(p, b, RT + 3), RT + .7); oeils(p, ax); return p;
  };
  // Joint-E : une bague avec un départ de tube sur le côté
  const jointE = (c, d, p) => { const r = p.clone().sub(c).normalize(); collier(c, d); cyl(plus(c, r, RT), plus(c, r, RT + 3.4), RT + .7); cyl(plus(c, r, RT), p, RT - .5); };
  const couronne = (x, y, z0, z1, rayon, r) => { for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; cyl(V(x + rayon * Math.cos(a), y + rayon * Math.sin(a), z0), V(x + rayon * Math.cos(a), y + rayon * Math.sin(a), z1), r, P, 12); } };
  // une embase dans une douille de la chaîne
  const embase = x => {
    for (const [r1, r2, h, z] of [[11.5, 12.5, 4, 9], [7.2, 8.6, 9, 15]]) P.push(new T.CylinderGeometry(r1, r2, h, 36).rotateX(Math.PI / 2).translate(x, Y0, z));
    couronne(x, Y0, 9, 14, 9.2, 1.5); return V(x, Y0, 12);
  };
  // un pied latéral : un disque au sol, relié à la chaîne par une barrette
  const pied = (x, c, w) => {
    const y = Y0 + c * w; cyl(V(x, y, 0), V(x, y, 5), 13.8, P, 40); couronne(x, y, 4, 8, 9.6, 1.6);
    P.push(new T.BoxGeometry(7, w - 22, 3.4).translate(x, Y0 + c * (w / 2 + 2), 2.2)); cyl(V(x, y, 5), V(x, y, 10), 5.8);
    const p = V(x, y, 14.5); oeils(p, X); return p;
  };
  // un chevalet en A en travers de la voie. Avec `bague`, les deux jambes reçoivent le même assemblage de tubes et chaque pied s'écarte d'autant.
  const chevalet = (x, tete, w, niveaux, bague) => {
    const W = { [-1]: w, 1: w };
    if (bague) {
      const lg = (c, ww) => { const [cc, d] = bague(c), u = d.clone().normalize(), p = V(x, Y0 + c * ww, 14.5), b0 = p.clone().sub(cc), r = b0.addScaledVector(u, -b0.dot(u)).normalize(); return p.distanceTo(plus(cc, r, 2 * RT + 2)); };
      const S = meilleur((lg(-1, w) + lg(1, w)) / 2, 96)[1]; for (const c of [-1, 1]) for (let i = 0; i < 12; i++) W[c] += (S - lg(c, W[c])) * 1.05;
    }
    const J = [-1, 1].map(c => { const p = pied(x, c, W[c]), t = tete(c, p); poutre(p, t); return [p, t]; });
    for (const f of niveaux) {
      const zc = 14.5 + f * ((J[0][1].z + J[1][1].z) / 2 - 14.5), [a, b] = J.map(([p, t]) => p.clone().lerp(t, (zc - p.z) / (t.z - p.z)));
      poutre(articulation(a, J[0][1].clone().sub(J[0][0]), b), articulation(b, J[1][1].clone().sub(J[1][0]), a), true, 155);
    }
  };
  // la traverse porteuse ronde, perpendiculaire à la voie à la distance d du départ du spike
  const tetePorteuse = porteuseRonde(), porteuse = d => {
    const [x, z, a] = spike(d, -.3), t = V(-Math.cos(a), 0, Math.sin(a)), n = V(Math.sin(a), 0, Math.cos(a));
    P.push(tetePorteuse.clone().applyMatrix4(new T.Matrix4().makeBasis(t, new T.Vector3().crossVectors(n, t), n).setPosition(x, Y0, z)));
  };
  // sous l'arrondi : un poteau dans la douille, et un chevalet boulonné sur un collier à deux œils
  for (const x of [-232.5, -302.5]) {
    const a = Math.asin((XS - x) / (RS + 26.3)), q = spike(a * RS, -26.3), h = V(q[0], Y0, q[1]), pd = embase(x), u = h.clone().sub(pd).normalize(), hc = plus(h, u, -13), bg = c => plus(hc, u, c > 0 ? 0 : -9.5);
    porteuse(a * RS); poutre(h, pd); chevalet(x, (c, p) => articulation(bg(c), u, p), 42 + h.z * .3, [], c => [bg(c), u]);
  }
  // le long de la verticale : un chevalet monté comme le cadre du lift, ses traverses, et une jambe de force vers l'arrière
  const xm = XS - RS - 33, zt = ZR + RS + NSP * TRONCON - ARC - 46, xv = XS - RS - 24, e = 11.5, Lj = 4 * 96 + 59 + 4 * JC, w = e + Math.sqrt(Lj * Lj - (zt - 14.5) ** 2), fL = L => (w - (L + 4 * RT + 4) / 2) / (w - e), zB = 14.5 + (zt - 14.5) * fL(59);
  const haut = [-1, 1].map(c => V(xm, Y0 + c * e, zt)); chevalet(xm, c => { const p = haut[(c + 1) / 2]; oeils(p, X); return p; }, w, [fL(155), fL(59)]); poutre(haut[0], haut[1]);
  for (const z of [zB, zt]) { jointE(V(xm, Y0, z), Y, V(xv, Y0, z)); porteuse(ARC + z - ZR - RS); }
  const zF = 14.5 + (zt - 14.5) * fL(155), arriere = embase(-442.5); poutre(arriere, articulation(V(xm, Y0, zF), Y, arriere));
  // la butée au bout du spike ferme les deux rails et le câble central
  const [bx, bz] = spike(NSP * TRONCON, -.3);
  P.push(new T.BoxGeometry(5, 22.4, 3).translate(bx, Y0, bz + 1.5), new T.BoxGeometry(11, 6.4, 3).translate(bx - 3.6, Y0, bz + 1.5));
  for (const [liste, mat] of [[P, noir], [A, acier]]) { const m = new T.Mesh(soude(liste), mat); m.castShadow = m.receiveShadow = true; g.add(m); }
}
// socle cannelé, collerette à ergots, œil du câble central, fourche jusqu'aux deux rails
function porteuseRonde() {
  const P = [], vz = (r1, r2, h, z, n = 36) => new T.CylinderGeometry(r1, r2, h, n).rotateX(Math.PI / 2).translate(0, 0, z);
  P.push(vz(4.6, 4.6, 7, -22.8, 28), vz(7.6, 5.6, 6.6, -17, 40), vz(8.8, 8.8, 1.6, -12.9, 44), new T.BoxGeometry(5.2, 7, 3.4).translate(0, 0, -10.7), new T.CylinderGeometry(4, 4, 5.2, 32).rotateZ(Math.PI / 2).translate(0, 0, -5.9));
  for (let k = 0; k < 14; k++) P.push(new T.BoxGeometry(1.1, 1.5, 6.4).rotateY(.29).translate(6.9, 0, -17).rotateZ(k * Math.PI / 7));
  for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5 + .3; P.push(new T.CylinderGeometry(.85, .85, 1.2, 10).rotateX(Math.PI / 2).translate(7.3 * Math.cos(a), 7.3 * Math.sin(a), -11.6)); }
  for (const c of [-1, 1]) P.push(new T.BoxGeometry(5.2, 7.6, 2.2).rotateX(c * Math.atan2(3.4, 6)).translate(0, c * 4.9, -3.1), new T.BoxGeometry(5.2, 1.9, 3).translate(0, c * 7.35, -1.1));
  return mergeGeometries(P.map(g => g.toNonIndexed()), false);
}

// ───────────── les supports de voie et les plaques de sol ─────────────
function sol(g, noir, maquette) {
  // le support : la paire de pieds de droite du module, raccourcie de 14 mm, sous une traverse porteuse
  const AB = 14, pieds = [];
  for (const m of maquette.pieces.pieds_droite.children) {
    const geo = m.geometry.clone().translate(-maquette.axe, -Y0, 0), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const z = p.getZ(i); p.setZ(i, z < 20 ? z : z < 79 ? 20 + (z - 20) * (59 - AB) / 59 : z - AB); }
    pieds.push([m.material, geo]);
  }
  const ZH = 87.2 - AB, cy = (r, l) => new T.CylinderGeometry(r, r, l, 40).translate(0, 0, ZH);
  pieds.push([noir, soude([cy(4.2, 20), cy(6.4, 6), porteuseRonde().translate(0, 0, ZR - .3)])]);
  // la plaque : un anneau, un corps à trois douilles, un disque ; l'anneau d'une plaque coiffe le disque de la suivante
  const src = plaqueC(T), parMatiere = new Map(); src.updateMatrixWorld(true);
  src.traverse(o => { if (!o.isMesh) return; const l = parMatiere.get(o.material) || []; l.push(o.geometry.clone().applyMatrix4(o.matrixWorld)); parMatiere.set(o.material, l); });
  const plaque = [...parMatiere].map(([m, l]) => [m, soude(l)]), P = 35, PAS = DISQUE_X - ANNEAU_X, CORPS = DISQUE_X - 2 * P, plaques = [], supports = [];
  for (let k = 0; k < 11; k++) plaques.push([316.5 - ANNEAU_X + PAS * k, Y0, 0]);                       // à droite, depuis le disque de la base du module
  for (let m = 0; m < 10; m++) supports.push([316.5 - ANNEAU_X + P * (2 + 4 * m), Y0, 0]);
  for (let k = 0; k < 4; k++) plaques.push([82.5 - DISQUE_X - PAS * k, Y0, 0]);                         // à gauche, depuis son anneau
  supports.push([82.5 - CORPS - P * 4, Y0, Math.PI]);
  // sous la voie déviée, depuis le second anneau de la base
  const [ax, ay] = [110, 335], d = [-U, -PENTE * U], w = [ax - DEPART[0], ay - DEPART[1]], ec = w[0] * -d[1] + w[1] * d[0], s0 = w[0] * d[0] + w[1] * d[1] + Math.sqrt(Math.max(0, CORPS * CORPS - ec * ec));
  const pt = j => [DEPART[0] + d[0] * (s0 + P * j), DEPART[1] + d[1] * (s0 + P * j)];
  for (let k = 0; k < 11; k++) plaques.push([...pt(2 + 4 * k), Math.atan2(-d[1], -d[0])]);
  for (let m = 0; m < 7; m++) supports.push([...pt(4 + 6 * m), Math.atan2(d[1], d[0])]);
  recopie(g, plaque, plaques); recopie(g, pieds, supports);
}

// ───────────── le train ─────────────
// Deux trajets, repérés par x : la voie directe (qui continue dans le spike) et la voie déviée.
// Sous x = XS sur la voie directe, x est la longueur développée le long du spike.
const trajet = points => { const d = [0]; for (let i = 1; i < points.length; i++) d.push(d[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1])); return { p: points, d, L: d.at(-1) }; };
const TRAJETS = { directe: trajet([[-900, Y0], [1300, Y0]]), deviee: trajet([dev(1100), dev(0), ...COURBE.slice(1), [1300, Y0]]) };
const point = (P, s) => { s = Math.max(0, Math.min(P.L - .01, s)); let i = 1; while (P.d[i] < s) i++; const k = (s - P.d[i - 1]) / (P.d[i] - P.d[i - 1]), [a, b] = [P.p[i - 1], P.p[i]]; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; };
const abscisse = (P, x) => { let a = 0, b = P.L; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (point(P, m)[0] < x) a = m; else b = m; } return a; };

export const WAGONS = 3, PAS_WAGON = 43;
function train() {
  const g = new T.Group(), wagons = [], ESSIEU = -13.5;
  for (let i = 0; i < WAGONS; i++) { const w = wagon(T, i, WAGONS); w.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); g.add(w); wagons.push(w); }
  const rail = (voie, s) => { const P = TRAJETS[voie], a = point(P, s); if (voie === 'directe' && a[0] < XS) { const q = spike(XS - a[0]); return [q[0], Y0, q[1]]; } return [...a, ZR]; };
  // chaque wagon repose sur son essieu et sur celui de devant ; l'essieu suit la tangente du rail
  const place = (voie, x) => {
    const s0 = abscisse(TRAJETS[voie], x);
    wagons.forEach((w, i) => {
      const s = s0 - i * PAS_WAGON + ESSIEU, a = rail(voie, s), b = rail(voie, s + (i ? PAS_WAGON : 40.8)), d = b.map((v, k) => v - a[k]), L = Math.hypot(...d), t1 = rail(voie, s - 3), t2 = rail(voie, s + 3), bogie = w.getObjectByName('bogie');
      w.position.set(...a.map((v, k) => v - ESSIEU * d[k] / L));
      if (voie === 'directe') { const th = Math.atan2(-d[2], d[0]); w.rotation.set(0, th, 0); bogie.rotation.set(0, Math.atan2(t1[2] - t2[2], t2[0] - t1[0]) - th, 0); }
      else { const th = Math.atan2(d[1], d[0]); w.rotation.set(0, 0, th); bogie.rotation.set(0, 0, Math.atan2(t2[1] - t1[1], t2[0] - t1[0]) - th); }
    });
  };
  return { g, place };
}

// Tout le décor. `maquette` est ce que rend construit() : les pieds de la voie sont ceux du module.
export function circuit(maquette) {
  const decor = new T.Group(), noir = NOIR(), gris = maquette.encres.get('d8dadd') || new T.MeshStandardMaterial({ color: '#d8dadd' }), Z = ZR - .3;
  decor.name = 'circuit';
  voie(decor, noir, gris, s => { if (s < 210) return { p: [97 - s, Y0, Z], t: [-1, 0, 0], n: [0, 0, 1] }; const [x, z, a] = spike(s - 210, -.3); return { p: [x, Y0, z], t: [-Math.cos(a), 0, Math.sin(a)], n: [Math.sin(a), 0, Math.cos(a)] }; }, 210 + NSP * TRONCON);
  voie(decor, noir, gris, s => ({ p: [305 + s, Y0, Z], t: [1, 0, 0], n: [0, 0, 1] }), 1050);
  voie(decor, noir, gris, s => ({ p: [DEPART[0] - U * s, DEPART[1] - PENTE * U * s, Z], t: [-U, -PENTE * U, 0], n: [0, 0, 1] }), 1155);
  structure(decor, noir); sol(decor, noir, maquette);
  const t = train(); t.g.name = 'train';
  return { decor, train: t.g, place: t.place };
}
