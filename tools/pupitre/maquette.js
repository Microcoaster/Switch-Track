// La maquette du module Switch Track : son modèle, la carte v1.0, le support imprimé qui la porte,
// le vérin, le détecteur et leurs fils. Rien d'autre ici : ni lumière, ni caméra, ni état.
//
// Deux pages s'en servent, et aucune ne redessine une pièce de son côté :
//   - scene.js, la vue du pupitre et du poste de conduite ;
//   - docs/tools/scene3d, le studio qui fabrique les images et les animations de la documentation.
//
// Cotes en millimètres. Axe x le long de la voie, y vers l'arrière, z vers le haut, sol à z = 0.
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { DEC, Y0 } from './geometrie.js';

// Les modèles : docs/tools/scene3d/modeles dans le dépôt, /modeles/ sur le banc.
export const MODELES = new URL('../modeles/', import.meta.url);
// Où est l'origine de la carte (son coin avant gauche, au ras du dessus), et le détecteur.
export const CARTE = [179.3, 367.05, 45.8], DETECTEUR = [267.2, Y0];
// Les sept voyants, de gauche à droite sur la carte : LED5, LED9, LED3, LED4, LED6, LED7, LED8.
export const VOYANTS = [['POWER', '#ffffff'], ['CHARGE', '#ff3b30'], ['WIFI', '#35e06f'], ['TRAIN', '#ffffff'], ['ERR', '#ff3b30'], ['LEFT', '#35e06f'], ['RIGHT', '#ffd21f']];
const MOBILES = new Set(['table', 'tige', 'vis_table']);          // ce qui glisse avec la table
const FILS = { rouge: '#b11919', noir: '#18181a', jaune: '#d9b21c' };

const matiere = (color, metalness, roughness, plus) => new T.MeshStandardMaterial({ color, metalness, roughness, ...plus });
const v3 = p => (p.isVector3 ? p : new T.Vector3(...p));
function maille(geometrie, mat, nom) {
  const o = new T.Mesh(geometrie, mat); o.castShadow = o.receiveShadow = true; if (nom) o.name = nom; return o;
}
// toutes les pièces d'une même matière en un seul bloc
export const soude = geometries => mergeGeometries(geometries.map(g => {
  const n = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(n.attributes)) if (k !== 'position' && k !== 'normal') n.deleteAttribute(k); return n;
}), false);
const boite = (x0, x1, y0, y1, z0, z1) => new T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
const rond = (r, h, x, y, z, n = 24) => new T.CylinderGeometry(r, r, h, n).rotateX(Math.PI / 2).translate(x, y, z);

export async function charge(base = MODELES) {
  const lis = async (nom, comment) => { const r = await fetch(new URL(nom, base)); if (!r.ok) throw new Error(`${nom} : ${r.status}`); return r[comment](); };
  const [glb, json, bin] = await Promise.all([lis('switch.glb', 'arrayBuffer'), lis('carte.json', 'json'), lis('carte.bin', 'arrayBuffer')]);
  return { glb, json, bin };
}

// ───────────── le modèle de la CAO, déjà rangé par famille et par couleur (scene3d/modeles/compacter.mjs) ─────────────
async function module(glb) {
  const gltf = await new Promise((ok, non) => new GLTFLoader().parse(glb, '', ok, non)), familles = {}, encres = new Map();
  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse(o => {
    if (!o.isMesh) return;
    const famille = o.parent.name === 'switch_track' ? o.name : o.parent.name, couleur = o.material.name;
    // les positions sont notées sur 16 bits : on les repasse en millimètres
    const p = o.geometry.attributes.position, position = new Float32Array(p.count * 3), v = new T.Vector3();
    for (let i = 0; i < p.count; i++) v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).toArray(position, i * 3);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(position, 3)); g.setAttribute('normal', o.geometry.attributes.normal); g.setIndex(o.geometry.index);
    if (!encres.has(couleur)) encres.set(couleur, matiere(`#${couleur}`, 0, .78, { envMapIntensity: .7, side: T.DoubleSide, name: couleur }));
    (familles[famille] ||= new T.Group()).add(maille(g, encres.get(couleur)));
  });
  let axe = 0; gltf.scene.traverse(o => { if (o.userData.axe_pieds_droite) axe = o.userData.axe_pieds_droite; });
  return { familles, encres, axe };
}

// Sort d'une famille les triangles dont le centre répond à `dedans` : ils forment une pièce à part.
function separe(g, dedans) {
  const sortis = new T.Group();
  for (const o of [...g.children]) {
    const p = o.geometry.attributes.position, ix = o.geometry.index.array, reste = [], part = [];
    for (let i = 0; i < ix.length; i += 3) { const c = k => (p.getComponent(ix[i], k) + p.getComponent(ix[i + 1], k) + p.getComponent(ix[i + 2], k)) / 3; (dedans(c(0), c(1), c(2)) ? part : reste).push(ix[i], ix[i + 1], ix[i + 2]); }
    if (!part.length) continue;
    const geo = o.geometry.clone(); geo.setIndex(part); o.geometry.setIndex(reste); sortis.add(maille(geo, o.material));
  }
  return sortis;
}

// ───────────── la carte v1.0, telle que la visionneuse du dépôt la montre ─────────────
function carte(json, bin) {
  const g = new T.Group();
  for (const q of json.g) {
    if (q.n === 'holes') continue;
    const p16 = new Int16Array(bin, q.o[0], q.v * 3), n8 = new Int8Array(bin, q.o[1], q.v * 4), position = new Float32Array(q.v * 3), normale = new Float32Array(q.v * 3);
    for (let i = 0; i < q.v * 3; i++) position[i] = (p16[i] + 32768) * json.sc + json.off[i % 3];
    for (let i = 0; i < q.v; i++) for (let k = 0; k < 3; k++) normale[i * 3 + k] = n8[i * 4 + k] / 127;
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(position, 3)); geo.setAttribute('normal', new T.BufferAttribute(normale, 3)); geo.setIndex(new T.BufferAttribute(new Uint32Array(bin, q.o[2], q.i), 1));
    const metal = q.k === 2;
    g.add(maille(geo, matiere(new T.Color().setRGB(...q.c, T.SRGBColorSpace), metal ? .85 : 0, metal ? .32 : q.k === 1 ? .45 : .7, { side: T.DoubleSide }), q.n));
  }
  return g;
}
// les voyants : une lentille à la place de celle de chaque LED du modèle, et son halo quand elle est allumée.
// POWER, CHARGE et ERR sont en boîtier 0603, les quatre autres en 0805.
function voyants(surCarte) {
  let halo = null;
  if (globalThis.document) {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d'), d = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (const [u, a] of [[0, 1], [.18, .75], [.45, .18], [1, 0]]) d.addColorStop(u, `rgba(255,255,255,${a})`);
    x.fillStyle = d; x.fillRect(0, 0, 128, 128); halo = new T.CanvasTexture(c);
  }
  return Object.fromEntries(VOYANTS.map(([nom, couleur], i) => {
    const m = matiere('#e9e9e4', 0, .4, { emissive: couleur, emissiveIntensity: 0 }), x = 26.8 + 4.2 * i, [l, h] = nom === 'POWER' ? [.42, .82] : nom === 'CHARGE' || nom === 'ERR' ? [.42, .73] : [.65, 1.02];
    const lentille = maille(boite(x - l, x + l, 4, 5.2, .3, h), m, 'voyant'); lentille.castShadow = false;
    // le halo est couché sur la carte, comme une lumière qui s'y pose ; il n'existe que voyant allumé
    const lueur = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: halo, color: couleur, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false }));
    lueur.visible = false; lueur.scale.set(9, 9, 1); lueur.position.set(x, 4.6, .06); surCarte.add(lentille, lueur);
    return [nom, { matiere: m, lueur }];
  }));
}

// ───────────── le support de la carte ─────────────
// Un plateau imprimé, sous le bord de la carte, qui laisse la place aux deux accus. Trois pattes le
// tiennent sous les deux poutres extérieures du châssis : deux larges à gauche, une fine à l'avant droit,
// entre l'interrupteur et le bouton. Rien devant les borniers, rien d'accroché aux pieds.
function support() {
  const [X, Y, Z] = CARTE, DESSOUS = -1.86, EP = 3, noir = matiere('#17181a', 0, .62), acier = matiere('#9a9da3', .8, .35), P = [], V = [], S = [], D = [];
  const trace = pts => new T.Shape(pts.map(p => new T.Vector2(...p)));
  // le plateau, en repère de la carte ; à droite il se rétrécit pour passer entre les deux pieds, et contourne les logements des accus
  const contour = trace([[-2.6, -3], [91, -3], [91, -.4], [103.2, -.4], [103.2, 60.8], [91, 60.8], [91, 63], [-2.6, 63]]);
  contour.holes.push(trace([[8, 3.2], [8, 58.8], [91.6, 58.8], [91.6, 52.7], [100.2, 52.7], [100.2, 6.7], [91.6, 6.7], [91.6, 3.2]]));
  P.push(new T.ExtrudeGeometry(contour, { depth: EP - .6, bevelThickness: .3, bevelSize: .3, bevelOffset: -.3, bevelSegments: 2 }).translate(0, 0, DESSOUS - EP + .3));
  // un rebord cale la carte sur trois côtés, au ras de son dessus : l'antenne, les voyants et les prises restent libres
  for (const b of [[-2.6, 91, -3, -.4], [-2.6, -.4, -3, 63], [-2.6, 24, 60.4, 63]]) P.push(boite(...b, DESSOUS - .3, -.15));
  for (const g of P) g.translate(X, Y, Z);
  // les quatre vis de la carte, posées dessus : trous de 3,2 mm au pas de 92 x 53 (Drill_NPTH des Gerbers)
  for (const x of [4, 96]) for (const y of [3.5, 56.5]) { V.push(rond(2.6, 1.5, X + x, Y + y, Z + .7, 32)); S.push(rond(1.2, .1, X + x, Y + y, Z + 1.46, 6)); }
  // les pattes : un montant, une semelle à plat sous la poutre (z = 63), deux vis dessous, deux équerres dehors
  const bas = Z + DESSOUS - EP, HAUT = 63;
  for (const { x0, x1, y0, y1, vers, large } of [
    { x0: 184.5, x1: 198.5, y0: 361.9, y1: 364.5, vers: -1, large: true },
    { x0: 184.5, x1: 198.5, y0: 429.6, y1: 432.2, vers: 1, large: true },
    { x0: 241.7, x1: 244.9, y0: 361.9, y1: 364.5, vers: -1, large: false }]) {
    const xm = (x0 + x1) / 2, a = large ? x0 : xm - 4.6, b = large ? x1 : xm + 4.6, s0 = vers < 0 ? y0 : y1 - 5.8, s1 = s0 + 5.8;
    P.push(boite(x0, x1, y0, y1, bas, HAUT - .5), boite(a, b, s0, s1, HAUT - 1.8, HAUT));
    for (const x of large ? [x0 + 3.4, x1 - 3.4] : [xm - 3.1, xm + 3.1]) D.push(rond(large ? 1.7 : 1.3, 1, x, (s0 + s1) / 2 + (large ? -vers * .8 : 0), HAUT - 2.2, 24));
    if (large) for (const x of [x0, x1 - 2]) {
      const e = vers < 0 ? y0 : y1, coin = trace(vers < 0 ? [[e + .2, 0], [e + .2, 13], [e - 6, 0]] : [[e - .2, 0], [e + 6, 0], [e - .2, 13]]);
      P.push(new T.ExtrudeGeometry(coin, { depth: 2, bevelEnabled: false }).applyMatrix4(new T.Matrix4().makeBasis(v3([0, 1, 0]), v3([0, 0, 1]), v3([1, 0, 0])).setPosition(x, 0, bas)));
    }
  }
  const g = new T.Group(), vis = new T.Group(), dessous = new T.Group();
  g.add(maille(soude(P), noir));
  vis.add(maille(soude(V), acier), maille(soude(S), noir)); dessous.add(maille(soude(D), acier));
  return { g, vis, dessous };
}

// ───────────── les fils ─────────────
// Un départ en courbe (Bézier), puis des tronçons droits reliés par des coudes nets.
function fil(depart, points, rayon, coude, couleur, nom) {
  const P = points.map(v3), chemin = new T.CurvePath(); let d = P[0].clone();
  chemin.add(new T.CubicBezierCurve3(...depart.map(v3), d.clone()));
  for (let k = 1; k < P.length - 1; k++) {
    const l1 = P[k].distanceTo(P[k - 1]), l2 = P[k].distanceTo(P[k + 1]), r = Math.min(coude, l1 * .45, l2 * .45), p1 = P[k].clone().lerp(P[k - 1], r / l1), p2 = P[k].clone().lerp(P[k + 1], r / l2);
    chemin.add(new T.LineCurve3(d, p1)); chemin.add(new T.QuadraticBezierCurve3(p1, P[k], p2)); d = p2;
  }
  chemin.add(new T.LineCurve3(d, P.at(-1)));
  const o = maille(new T.TubeGeometry(chemin, 80 + points.length * 40, rayon, 16), matiere(couleur, 0, .45), nom);
  o.userData = { chemin: chemin.getSpacedPoints(200), rayon }; return o;
}
function cablage() {
  const [X, Y, Z] = CARTE, metal = matiere('#c9ccd2', .9, .3), verin = new T.Group(), detecteur = new T.Group(), embouts = { verin: [], detecteur: [] };
  const TROU = Y + 57.5, HAUTEUR = Z + 3.3;                          // le fond et la hauteur des trous des borniers
  const embout = (x, r) => new T.CylinderGeometry(r, r, 1.7, 16).translate(x, Y + 60.1, HAUTEUR);
  // le vérin : deux fils souples sortent de son dos, font une boucle derrière la carte, entrent dans ACTUATOR (J1, pas de 5 mm)
  for (const [x, couleur, depart] of [
    [X + 83, 'rouge', [[161.05, 447.9, 47.5], [161.05, 470, 49.5], [X + 83, 452, HAUTEUR - 3.5]]],
    [X + 88, 'noir', [[159.55, 447.9, 47.5], [159.55, 474, 45.5], [X + 88, 455, HAUTEUR - 6]]]]) {
    verin.add(fil(depart, [[x, Y + 62, HAUTEUR], [x, TROU, HAUTEUR]], .75, 2.4, FILS[couleur], `verin ${couleur}`)); embouts.verin.push(embout(x, 1));
  }
  verin.add(maille(boite(158.3, 162.3, 447.7, 450.4, 46.2, 48.8), matiere('#17181a', 0, .62)), maille(soude(embouts.verin), metal));
  // le détecteur : S jaune, 3V rouge, G noir. Les fils sortent du flanc arrière de l'auge, pendent derrière la carte sans se croiser, entrent dans SENSOR 1 (J3, pas de 3,5 mm)
  const [XD] = DETECTEUR, SORTIE = [402.4, 93];
  for (const [e, x, couleur] of [[-1.1, X + 54.7, 'jaune'], [0, X + 58.2, 'rouge'], [1.1, X + 61.7, 'noir']]) {
    detecteur.add(fil([[XD + e, SORTIE[0], SORTIE[1]], [XD + e, 438 + e, SORTIE[1] - 18], [x + 3, 460 - e, HAUTEUR - 11]], [[x, Y + 62, HAUTEUR], [x, TROU, HAUTEUR]], .5, 2.2, FILS[couleur], `detecteur ${couleur}`));
    embouts.detecteur.push(embout(x, .75));
  }
  detecteur.add(maille(soude(embouts.detecteur), metal));
  return { verin, detecteur };
}

// ───────────── le détecteur : encastré au fond du petit rail fixe de sortie, entre les deux rails ─────────────
function capteur() {
  const [X, Y] = DETECTEUR, g = new T.Group();
  g.add(maille(boite(X - 5.5, X + 5.5, Y - 3.3, Y + 3.3, 99.2, 100.15), matiere('#565b65', .15, .5)));
  g.add(maille(boite(X - .5, X + 3.5, Y - 2, Y + 2, 100, 100.3), matiere('#15161a', 0, .4)));
  g.add(maille(soude([-4.2, 4.2].map(x => rond(.8, .3, X + x, Y, 100.12, 16))), matiere('#c9ccd2', .9, .3)));
  g.add(maille(boite(X - 1.9, X + 1.9, 400.6, 402.6, 91.6, 94.4), matiere('#17181a', 0, .62)));      // la sortie des fils, au flanc arrière de l'auge
  return g;
}

// Tout le module, monté. `pieces` range chaque famille dans son groupe : on peut les cacher ou les écarter une à une.
export async function construit(donnees) {
  const { glb, json, bin } = donnees || await charge(), { familles, encres, axe } = await module(glb);
  const groupe = new T.Group(), mobile = new T.Group(), pieces = {};
  const range = (nom, g) => { g.name = nom; pieces[nom] = g; (MOBILES.has(nom) ? mobile : groupe).add(g); };
  for (const [nom, g] of Object.entries(familles)) range(nom, g);
  // les boulons des articulations des pieds vont avec leurs pieds, les vis de la passerelle avec elle, pas avec la visserie du châssis
  const boulon = (x, z) => z < 20 || (z > 84 && z < 90.1 && (x < 131 || x > 271));
  range('boulons_gauche', separe(familles.vis, (x, y, z) => x < 200 && boulon(x, z))); range('boulons_droite', separe(familles.vis, (x, y, z) => boulon(x, z)));
  range('vis_passerelle', separe(familles.vis, (x, y, z) => z > 87 && y > 399 && y < 420));
  const c = carte(json, bin); c.position.set(...CARTE); range('carte', c);
  const s = support(); range('support', s.g); range('vis_carte', s.vis); range('vis_support', s.dessous);
  const f = cablage(); range('fils_verin', f.verin); range('fils_detecteur', f.detecteur);
  range('detecteur', capteur());
  mobile.name = 'mobile'; groupe.add(mobile);
  const lampes = voyants(c);
  return {
    groupe, pieces, mobile, lampes, encres, axe,
    // la table, de 0 (LEFT) à 1 (RIGHT) : elle glisse d'un seul tenant avec la tige du vérin
    table(k) { mobile.position.y = k * DEC; },
    allume(nom, oui, force = 6, halo = .95) { const l = lampes[nom]; if (l) { l.matiere.emissiveIntensity = oui ? force : 0; l.lueur.material.opacity = oui ? halo : 0; l.lueur.visible = !!oui; } },
  };
}
