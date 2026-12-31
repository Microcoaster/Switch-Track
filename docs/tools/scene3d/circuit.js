// Le circuit de démonstration autour du module : la voie, ses supports, les plaques de sol, le spike
// du rollback et le train. Le pupitre ne s'en sert pas ; les images et les animations, si.
//
// Même repère que la maquette (tools/pupitre/maquette.js) : millimètres, sol à z = 0.
// Le train est dans pieces/train/, la voie et ses supports dans pieces/voie/ : ici, on les assemble autour du module.
import * as T from 'three';
import { Y0, ZR, COURBE, PENTE, dev } from '../../../tools/pupitre/geometrie.js';
import { soude } from '../../../tools/pupitre/maquette.js';
import { train as monte, COTES } from './pieces/train/index.js';
import { build as plaqueC, ANNEAU_X, DISQUE_X } from './pieces/plaque_c.js';
import { troncon, PAS_TRAVERSE } from './pieces/voie/voie.js';
import { Montage, kit, portee, zero, SUITES, TUBES, PIEDS, SUR_PLAQUE, PIVOT_TETE, COLLIER_TETE, HAUTEUR_VOIE } from './pieces/voie/supports.js';

const V = (x, y, z) => new T.Vector3(x, y, z), U = 1 / Math.hypot(1, PENTE), X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1);
const VOIE = { Y: 9.2, rail: 1.6 }, BAS = -.33;                 // les rails du module : 9,2 mm de part et d'autre de l'axe, 0,33 mm sous ZR
const BOUTS = { gauche: 96.92, droite: 305.06, deviee: 46.46 };  // là où s'arrêtent les rails du module (en x, puis en distance de la table)
// les douilles des plaques de sol, à gauche du module : une tous les 35 mm par plaque, une plaque tous les 140 mm
const P = 35, PAS = DISQUE_X - ANNEAU_X, douille = (plaque, k) => 82.5 - DISQUE_X - PAS * plaque + P * k;
// le spike : au bout de la voie directe, un quart de cercle de rayon RS, puis la verticale. Le cadre qui la tient est à l'aplomb d'une douille : XS s'en déduit.
const RS = 230, ARC = RS * Math.PI / 2, HAUT = 525, CADRE = douille(3, 2), DEPART = dev(BOUTS.deviee);
export const XS = CADRE + COLLIER_TETE + RS - BAS;                 // là où la voie directe commence à monter
// Les chevalets du kit portent les rails 2 mm plus haut que ceux du module. La voie est souple : elle prend cette hauteur, en pente douce, avant le premier.
// PREMIER : du bout du module au premier support, sur chaque voie. leve rend la hauteur prise à la distance s du module, et la pente.
const LEVE = HAUTEUR_VOIE - (ZR + BAS), ZV = ZR + LEVE, PREMIER = { gauche: BOUTS.gauche - douille(1, 2), droite: 316.5 - ANNEAU_X + 2 * P - BOUTS.droite, deviee: 175.7 };
const leve = (s, L) => { const u = Math.max(0, Math.min(1, s / L)); return [LEVE * u * u * (3 - 2 * u), LEVE * 6 * u * (1 - u) / L]; };
// un point du spike, à la distance d le long de la voie et à la hauteur h au-dessus des rails : [x, z, angle]
export function spike(d, h = 0) {
  if (d <= 0) { const [z, p] = leve(BOUTS.gauche - XS + d, PREMIER.gauche), a = Math.atan(p); return [XS - d + h * Math.sin(a), ZR + z + h * Math.cos(a), a]; }
  if (d < ARC) { const a = d / RS; return [XS - (RS - h) * Math.sin(a), ZV + RS - (RS - h) * Math.cos(a), a]; }
  return [XS - (RS - h), ZV + RS + (d - ARC), Math.PI / 2];
}
// le repère de la voie du spike à la distance d, et la matrice qui y pose une pièce
const surSpike = d => { const [x, z, a] = spike(d, BAS); return { p: [x, Y0, z], t: [-Math.cos(a), 0, Math.sin(a)], n: [Math.sin(a), 0, Math.cos(a)] }; };
const poseSur = ({ p, t, n }) => { const x = V(...t), z = V(...n); return new T.Matrix4().makeBasis(x, new T.Vector3().crossVectors(z, x), z).setPosition(...p); };

const NOIR = () => new T.MeshStandardMaterial({ name: '252528', color: '#252528', metalness: 0, roughness: .78 });

// ───────────── les supports ─────────────
const plus = (p, u, s) => p.clone().addScaledVector(u, s), plat = u => new T.Vector3().crossVectors(Z, u).normalize();
// une barre entre un collier articulé, serré quelque part entre a et b sur un tube d'axe u, et un pied ou une douille
function contrefiche(m, a, u, bornes, q, pose, l) {
  const f = s => m.collier(plus(a, u, s), u, q, false).p.distanceTo(q) - portee(l), n = 40; let s = null;
  for (let i = 0; i < n && s === null; i++) s = zero(f, bornes[0] + (bornes[1] - bornes[0]) * i / n, bornes[0] + (bornes[1] - bornes[0]) * (i + 1) / n);
  if (s === null) return null;
  const { p, ax } = m.collier(plus(a, u, s), u, q), h = plat(q.clone().sub(p)); pose(h); m.barre(p, q, l, ax, h.clone().negate()); return s;
}
// Sous l'arrondi : un poteau dans la douille, une tête articulée, et un chevalet de deux jambes serrées sur le poteau, juste sous la tête.
// Les tubes ont des longueurs fixes : la place de la tête s'ajuste le long de la voie, au plus près de la verticale de la douille,
// et celle des deux colliers le long du poteau. Rend la place de la tête.
function pilier(m, x0) {
  const A = V(x0, Y0, SUR_PLAQUE.pivot), base = V(x0, Y0, 0), tete = d => { const [x, z] = spike(d, BAS - PIVOT_TETE); return V(x, Y0, z); }, aplomb = RS * Math.asin((XS - x0) / (RS - BAS + PIVOT_TETE)); let b = null;
  for (const l of SUITES) {
    const d = zero(d => tete(d).distanceTo(A) - portee(l), Math.max(1, aplomb - 60), aplomb + 60); if (d === null) continue;
    const p = tete(d), u = p.clone().sub(A).normalize(), L = A.distanceTo(p), haut = L - 14, joints = [], jambes = []; let s = 8.05; l.slice(0, -1).forEach(k => { s += TUBES[k]; joints.push(s + 1.05); s += 2.1; });
    // toutes les jambes possibles dont le collier est dans les 30 mm sous la tête, à l'écart des manchons
    for (const k of Object.keys(PIEDS)) for (const q of SUITES) if (q.length < 4) for (let v0 = haut; v0 > haut - 30; v0 -= 6) {
      const pied = Montage.boulonPied(base, Y, k), v = zero(v => m.collier(plus(A, u, v), u, pied, false).p.distanceTo(pied) - portee(q), v0 - 6, v0); if (v !== null && !joints.some(j => Math.abs(j - v) < 8.2)) jambes.push({ k, q, v, w: pied.y - Y0 });
    }
    for (const g of jambes) for (const h of jambes) {
      if (g.v - h.v < 11.9) continue; const ideal = 42 + p.z * .3, e = 4 * Math.abs(p.x - x0) / p.z + l.length * .05 + (2 * haut - g.v - h.v) / 40 + (g.q.length + h.q.length) * .08 + (Math.abs(g.w - ideal) + Math.abs(h.w - ideal)) / 60 + Math.abs(g.w - h.w) / 40;
      if (!b || e < b.e) b = { e, d, l, p, u, jambes: [g, h] };
    }
  }
  if (!b) throw new Error(`pas de trépied pour la douille ${x0}`);
  const { d, l, p, u, jambes } = b, o = surSpike(d), n = Y.clone().negate(); m.met('tête', poseSur(o)); m.articulation(p, V(...o.n), Y); m.boulon(p, Y); m.douille(base, Y); m.barre(A, p, l, n, n);
  jambes.forEach(({ k, q, v }, i) => { const cote = i ? n : Y; contrefiche(m, A, u, [v - .5, v + .5], Montage.boulonPied(base, cote, k), h => m.pied(base, cote, k, h), q); });
  return d;
}
// Le long de la verticale : un cadre en A sur deux pieds D, trois barres en travers, deux colliers à embout qui portent chacun une tête,
// et une jambe de force vers une douille plus loin. Rend les places des têtes.
function cadre(m) {
  const base = V(CADRE, Y0, 0), e = portee(['A']) / 2, pieds = [1, -1].map(c => Montage.boulonPied(base, V(0, c, 0), 'D')), l = ['D', 'D', 'C', 'D', 'D'], L = portee(l), w = Math.abs(pieds[0].y - Y0) - e, zt = pieds[0].z + Math.sqrt(L * L - w * w), hauts = [1, -1].map(c => V(CADRE, Y0 + c * e, zt)), N = X.clone().negate();
  pieds.forEach((q, i) => { m.pied(base, V(0, i ? -1 : 1, 0), 'D', X); m.barre(q, hauts[i], l, N, N); m.boulon(hauts[i], X); }); m.barre(hauts[0], hauts[1], ['A'], X, X);
  // une barre en travers, là où l'écart des jambes est celui de ses tubes
  const u = pieds.map((q, i) => hauts[i].clone().sub(q).normalize()), travers = k => {
    const f = s => { const c = pieds.map((q, i) => plus(q, u[i], s)), a = m.collier(c[0], u[0], c[1], false), b = m.collier(c[1], u[1], c[0], false); return a.p.distanceTo(b.p) - portee([k]); }, s = zero(f, 30, L - 60), c = pieds.map((q, i) => plus(q, u[i], s)), a = m.collier(c[0], u[0], c[1]), b = m.collier(c[1], u[1], c[0]);
    m.barre(a.p, b.p, [k], a.ax, b.ax); return a.p.z;
  };
  const zE = travers('E'), zC = travers('C'), tetes = [];
  for (const z of [zC, zt]) { const d = zero(d => { const o = surSpike(d); return o.p[2] - o.n[2] * COLLIER_TETE - z; }, ARC - 60, HAUT), o = surSpike(d); m.embout(V(CADRE, Y0, z), Y, V(...o.n)); m.met('tête', poseSur(o)); tetes.push(d); }
  // la jambe de force : le collier glisse le long de la barre basse jusqu'à ce que les tubes tombent juste
  let r = null; for (const x of [douille(3, 1), douille(3, 0)]) for (const q of SUITES) { const A = V(x, Y0, SUR_PLAQUE.pivot), y = zero(y => m.collier(V(CADRE, Y0 + y, zE), Y, A, false).p.distanceTo(A) - portee(q), 0, 60); if (y === null) continue; const n = y / 60 + q.length * .1 + (x === douille(3, 0) ? 0 : .5); if (!r || n < r.n) r = { n, x, q, y, A }; }
  contrefiche(m, V(CADRE, Y0, zE), Y, [r.y - .5, r.y + .5], r.A, h => m.douille(V(r.x, Y0, 0), h), r.q);
  return tetes;
}

// ───────────── les plaques de sol ─────────────
// un même bloc, posé à plusieurs endroits : [x, y, angle]
function recopie(g, blocs, places) {
  const o = new T.Object3D();
  for (const [mat, geo] of blocs) {
    const im = new T.InstancedMesh(geo, mat, places.length);
    places.forEach(([x, y, angle], j) => { o.position.set(x, y, 0); o.rotation.set(0, 0, angle); o.updateMatrix(); im.setMatrixAt(j, o.matrix); });
    im.name = 'plaque'; im.castShadow = im.receiveShadow = true; im.frustumCulled = false; g.add(im);
  }
}
// La plaque : un anneau, un corps à trois douilles, un disque ; l'anneau d'une plaque coiffe le disque de la suivante.
// Pose les trois chaînes, et rend les douilles où monter une colonne : [x, y, direction de la voie].
function sol(g) {
  const src = plaqueC(T), parMatiere = new Map(); src.updateMatrixWorld(true);
  src.traverse(o => { if (!o.isMesh) return; const l = parMatiere.get(o.material) || []; l.push(o.geometry.clone().applyMatrix4(o.matrixWorld)); parMatiere.set(o.material, l); });
  const CORPS = DISQUE_X - 2 * P, plaques = [], colonnes = [];
  for (let k = 0; k < 11; k++) plaques.push([316.5 - ANNEAU_X + PAS * k, Y0, 0]);                       // à droite, depuis le disque de la base du module
  for (let m = 0; m < 10; m++) colonnes.push([316.5 - ANNEAU_X + P * (2 + 4 * m), Y0, X]);
  for (let k = 0; k < 4; k++) plaques.push([82.5 - DISQUE_X - PAS * k, Y0, 0]);                         // à gauche, depuis son anneau
  const gauche = [douille(1, 2), Y0, X.clone().negate()];
  // sous la voie déviée, depuis le second anneau de la base
  const [ax, ay] = [110, 335], d = [-U, -PENTE * U], w = [ax - DEPART[0], ay - DEPART[1]], ec = w[0] * -d[1] + w[1] * d[0], s0 = w[0] * d[0] + w[1] * d[1] + Math.sqrt(Math.max(0, CORPS * CORPS - ec * ec));
  const s = j => s0 + P * j; if (Math.abs(s(4) - PREMIER.deviee) > .01) throw new Error(`le premier support de la voie déviée est à ${s(4).toFixed(3)} mm`);
  const pt = j => [DEPART[0] + d[0] * s(j), DEPART[1] + d[1] * s(j)], deviees = [];
  for (let k = 0; k < 11; k++) plaques.push([...pt(2 + 4 * k), Math.atan2(-d[1], -d[0])]);
  for (let m = 0; m < 7; m++) deviees.push([...pt(4 + 6 * m), V(...d, 0), s(4 + 6 * m)]);
  recopie(g, [...parMatiere].map(([m, l]) => [m, soude(l)]), plaques);
  return { droite: colonnes, gauche, deviees };
}

// ───────────── le train ─────────────
// Deux trajets, repérés par x : la voie directe (qui continue dans le spike) et la voie déviée.
// Sous x = XS sur la voie directe, x est la longueur développée le long du spike.
const trajet = points => { const d = [0]; for (let i = 1; i < points.length; i++) d.push(d[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1])); return { p: points, d, L: d.at(-1) }; };
const TRAJETS = { directe: trajet([[-900, Y0], [1300, Y0]]), deviee: trajet([dev(1100), dev(0), ...COURBE.slice(1), [1300, Y0]]) };
const point = (P, s) => { s = Math.max(0, Math.min(P.L - .01, s)); let i = 1; while (P.d[i] < s) i++; const k = (s - P.d[i - 1]) / (P.d[i] - P.d[i - 1]), [a, b] = [P.p[i - 1], P.p[i]]; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; };
const abscisse = (P, x) => { let a = 0, b = P.L; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (point(P, m)[0] < x) a = m; else b = m; } return a; };

// Le train est celui de pieces/train/. Les rails du module sont à 9,2 mm de l'axe, 0,3 mm sous ZR : il se monte à cet écartement.
export const WAGONS = COTES.wagons, PAS_WAGON = COTES.pas;
// x est un point du premier wagon, juste devant son essieu ; NEZ est l'abscisse de l'essieu de tête, ESSIEU celle du premier wagon, QUEUE l'arrière du train
export const NEZ = 27.3, ESSIEU = NEZ - COTES.premier, QUEUE = ESSIEU - (WAGONS - 1) * PAS_WAGON - 8;
// ses couleurs sont celles des photos en lumière neutre : la lumière du studio l'est aussi
function train() {
  const t = monte({ detail: 'moyen', cotes: { entraxe: 2 * VOIE.Y }, couleurs: { blanc: '#cdc9c0', garniture: '#a3805f' } });
  const rail = (voie, s) => {
    const P = TRAJETS[voie], a = point(P, s); if (voie === 'directe' && a[0] < BOUTS.gauche) { const q = spike(XS - a[0], BAS); return [q[0], Y0, q[1]]; }
    return [...a, ZR + BAS + (a[0] > BOUTS.droite ? leve(a[0] - BOUTS.droite, PREMIER.droite) : leve(voie === 'deviee' ? (DEPART[0] - a[0]) / U : 0, PREMIER.deviee))[0]];
  };
  // la tangente est prise sur 6 mm : elle lisse les petits angles du tracé relevé
  const repere = voie => s => { const p = rail(voie, s), a = rail(voie, s - 3), b = rail(voie, s + 3), t = V(...b).sub(V(...a)).normalize(), n = voie === 'directe' ? new T.Vector3().crossVectors(t, Y) : new T.Vector3().crossVectors(t, plat(t)); return { p, t: t.toArray(), n: n.toArray() }; };
  return { g: t.groupe, place(voie, x) { const s = abscisse(TRAJETS[voie], x) + NEZ; t.place(repere(voie), s); } };
}

// Tout le décor. `maquette` est ce que rend construit() : les tubes, les articulations et les pieds de la voie sont ceux du module.
export function circuit(maquette, detail = 'moyen') {
  const decor = new T.Group(), noir = NOIR(), acier = new T.MeshStandardMaterial({ color: '#c9ccd0', metalness: .6, roughness: .35 }), gris = maquette.encres.get('d8dadd') || new T.MeshStandardMaterial({ color: '#d8dadd' }), m = new Montage();
  decor.name = 'circuit';
  const { droite, gauche, deviees } = sol(decor);
  for (const [x, y, t] of [...droite, gauche, ...deviees]) m.chevalet(V(x, y, 0), t);
  const arrondi = [douille(2, 2), douille(2, 0)].map(x => pilier(m, x)), vertical = cadre(m);
  // les trois voies : les rails touchent ceux du module, l'épine entre de 14,5 mm dans son logement, la première traverse est à un pas de la dernière du module
  const debut = XS - BOUTS.gauche, pose = o => decor.add(troncon({ c: VOIE, gris, noir, detail, s0: .1, premiere: PAS_TRAVERSE - 2.1, avant: 14.5, ...o }).groupe);
  pose({ s1: HAUT - debut, porteuses: [BOUTS.gauche - gauche[0], ...[...arrondi, ...vertical].map(d => d - debut)], repere: s => surSpike(s + debut) });
  pose({ s1: 1050, porteuses: droite.map(([x]) => x - BOUTS.droite), repere: s => { const [z, p] = leve(s, PREMIER.droite), c = 1 / Math.hypot(1, p); return { p: [BOUTS.droite + s, Y0, ZR + BAS + z], t: [c, 0, c * p], n: [-c * p, 0, c] }; } });
  pose({ s1: 1155, porteuses: deviees.map(l => l[3]), repere: s => { const [z, p] = leve(s, PREMIER.deviee), c = 1 / Math.hypot(1, p); return { p: [DEPART[0] - U * s, DEPART[1] - PENTE * U * s, ZR + BAS + z], t: [-U * c, -PENTE * U * c, c * p], n: [U * c * p, PENTE * U * c * p, c] }; } });
  decor.add(m.groupe(kit(maquette, detail), noir, acier));
  const t = train(); t.g.name = 'train';
  return { decor, train: t.g, place: t.place };
}
