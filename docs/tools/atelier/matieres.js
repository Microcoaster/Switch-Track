// La carte seule, vue de près. Les matières et les accus sont ceux de toutes les images du dépôt
// (../scene3d/matieres.js) ; s'y ajoutent ici ce qui ne se voit qu'en gros plan :
//   corrige(carte)   les défauts du modèle 3D exporté par EasyEDA ;
//   vernis(carte)    le cuivre des Gerber sous le vernis vert, et la dorure des pastilles.
// Les deux se font sur la carte de maquette.js, avant de la donner au studio.
import * as T from 'three';
export * from '../scene3d/matieres.js';

// un paquet de triangles, positions et normales à plat
const prend = (g, garde) => {
  const p = g.attributes.position, n = g.attributes.normal, ix = g.index.array, reste = [], P = [], N = [];
  for (let k = 0; k < ix.length; k += 3) {
    const s = [ix[k], ix[k + 1], ix[k + 2]], c = j => (p.getComponent(s[0], j) + p.getComponent(s[1], j) + p.getComponent(s[2], j)) / 3;
    if (!garde(c(0), c(1), c(2), s, p)) { reste.push(...s); continue; }
    for (const i of s) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); }
  }
  return { reste, P, N };
};
function ajoute(o, P, N) {
  if (!P.length) return;
  const g = o.geometry, a = g.attributes.position, b = g.attributes.normal, v = a.count, colle = (x, y) => { const r = new Float32Array(x.length + y.length); r.set(x); r.set(y, x.length); return new T.BufferAttribute(r, 3); };
  const ix = new Uint32Array(g.index.count + P.length / 3); ix.set(g.index.array); for (let i = 0; i < P.length / 3; i++) ix[g.index.count + i] = v + i;
  const neuf = new T.BufferGeometry(); neuf.setAttribute('position', colle(a.array, P)); neuf.setAttribute('normal', colle(b.array, N)); neuf.setIndex(new T.BufferAttribute(ix, 1)); o.geometry = neuf;
}

// Textes et logos que la bibliothèque 3D dessine sur les pièces (« VQFN24 », « SMD PIND », sa propre
// marque) et que les vraies pièces ne portent pas : ils prennent la matière qui les entoure.
// [matière, matière voisine, x, X, y, Y, z, Z, cote de la face, axe de la face, sens]
// Sans matière voisine, la marque est seulement posée dessus : on l'enlève. Les repères de broche 1 restent.
const MARQUES = [
  ['mtl38', 'mtl5', 12.8, 15.4, 51, 52, 1, 1.03, 1.02], ['mtl38', 'mtl5', 40.4, 40.8, 25.8, 27.2, .79, .82, .81], ['mtl13', 'mtl12', 31.8, 33, 43.6, 44.4, .9, .93, .92],
  ['mtl4', 'mtl15', 85.3, 86.7, 44.8, 45.4, 1.19, 1.21, 1.2], ['mtl4', 'mtl15', 17.5, 18.5, 6.7, 7.2, .75, .77, .76],
  ['mtl2', 'mtl20', 18.6, 20.2, 56.4, 57.7, 2.08, 2.11, 2.1], ['mtl2', 'mtl20', 11.1, 12.7, 7.3, 8.6, 2.08, 2.11, 2.1],
  ['mtl7', 'mtl28', 43.2, 46.5, 53.98, 54.02, 5, 6.1, 54.0009, 1, -1], ['mtl27', 'mtl26', 83.4, 87.9, 51.78, 51.82, 1.3, 2.8],
  ['mtl7', null, 29.7, 33, 58.9, 60, 3.2, 3.26], ['mtl27', 'mtl45', 66.7, 71.9, 7.48, 7.52, .5, 3.14],
  ['mtl18', 'mtl5', 34.2, 34.35, 30.3, 32.7, 1.2, 2], ['mtl4', 'mtl15', 77.24, 77.31, 54.2, 55, .6, .85],
  ['mtl7', 'mtl41', 60, 62.4, 23.58, 23.62, .16, .73], ['mtl7', 'mtl41', 67.5, 69.9, 23.58, 23.62, .16, .73],
  ...[[28.6, 23], [41.4, 17.2], [44.2, 33.6], [45.2, 17.6], [82.3, 15.4], [82.3, 25.6], [90.3, 15.4], [90.3, 25.6], [49.68, 34.175], [53.7, 36.71]].map(([x, y]) => ['mtl16', 'mtl15', x, x + .75, y - .01, y + .05, .75, .99]),
];
// La même marque sur le flanc de chaque résistance et de chaque gros condensateur : de petits triangles
// noirs, plats, à la même hauteur partout. [matière voisine, z, Z]
const FLANCS = [['mtl37', .235, .395], ['mtl14', .155, .505], ['mtl37', -2.27, -2.09]];
// Ce que MAT ne règle pas : le corps des petits condensateurs, les embouts du fusible, les bords dorés de l'ESP32.
const TEINTES = { mtl1: [0, .55, '#94724a'], mtl14: [0, .55, '#a5794a'], mtl21: [.75, .38, '#cfa552'], mtl48: [.8, .4, '#cfa552'] };
// Deux résistances 0402 sans modèle 3D, remplacées par EasyEDA par un damier : on y copie leur voisine
// de même boîtier et de même sens. [référence, x, y, voisine, x, y]
const DAMIERS = [['R73', 79.2, 46.1, 'R83', 79.2, 42.9], ['R84', 43.6, 8, 'R67', 47.8, 8]];
const PLATES = new Set(['pads', 'mtl58', 'mtl59', 'mtl6']);          // pastilles, sérigraphie, circuit, damier

export function corrige(carte) {
  const M = Object.fromEntries(carte.children.filter(o => o.isMesh && o.name).map(o => [o.name, o]));
  for (const [de, vers, x, X, y, Y, z, Z, cote, axe = 2, sens = 1] of MARQUES) {
    const r = prend(M[de].geometry, (a, b, c) => a > x && a < X && b > y && b < Y && c > z && c < Z);
    if (!r.P.length) throw new Error(`marque introuvable : ${de} vers ${x}, ${y}`);
    if (cote) {                                                           // un texte en relief a deux faces et des flancs : on garde celle du dessus, à fleur
      const P = [], [u, v] = [(axe + 1) % 3, (axe + 2) % 3];
      for (let k = 0; k < r.P.length; k += 9) {
        const t = r.P.slice(k, k + 9), aire = (t[3 + u] - t[u]) * (t[6 + v] - t[v]) - (t[3 + v] - t[v]) * (t[6 + u] - t[u]);
        if (aire * sens > 0) { t[axe] = t[3 + axe] = t[6 + axe] = cote; P.push(...t); }
      }
      r.P = P; r.N = P.map((_, i) => (i % 3 === axe ? sens : 0));
    }
    M[de].geometry.setIndex(r.reste); if (vers) ajoute(M[vers], r.P, r.N);
  }
  for (const [vers, z, Z] of FLANCS) {
    const r = prend(M.mtl7.geometry, (a, b, c, s, p) => c > z && c < Z && s.every(i => p.getZ(i) > z && p.getZ(i) < Z) && [p.getX(s[0]) - p.getX(s[1]), p.getX(s[0]) - p.getX(s[2])].every(d => Math.abs(d) < .004) !== [p.getY(s[0]) - p.getY(s[1]), p.getY(s[0]) - p.getY(s[2])].every(d => Math.abs(d) < .004));
    M.mtl7.geometry.setIndex(r.reste); ajoute(M[vers], r.P, r.N);
  }
  for (const [n, [metal, rugosite, couleur]] of Object.entries(TEINTES)) { const m = M[n].material; m.metalness = metal; m.roughness = rugosite; m.color.set(couleur); }
  M.mtl6.visible = false;
  for (const [nom, x, y, voisine, u, v] of DAMIERS) {
    M.mtl7.geometry.setIndex(prend(M.mtl7.geometry, (a, b, c) => Math.abs(a - x) < .6 && Math.abs(b - y) < .6 && c < .05).reste);
    let n = 0;
    for (const o of Object.values(M)) {
      if (PLATES.has(o.name)) continue;
      const r = prend(o.geometry, (a, b, c) => Math.abs(a - u) < .56 && Math.abs(b - v) < .56 && c > -.05 && c < 1);
      for (let i = 0; i < r.P.length; i += 3) { r.P[i] += x - u; r.P[i + 1] += y - v; }
      n += r.P.length / 9; ajoute(o, r.P, r.N);
    }
    if (!n) throw new Error(`${voisine} introuvable, ${nom} reste vide`);
  }
  // L'interrupteur OFF / ON : le modèle a son curseur côté OFF, on le pousse côté ON.
  // Le curseur est une boîte de 1,5 mm posée dans une fenêtre dont le fond est à z = 3,25.
  const sw = M.mtl44, r = prend(sw.geometry, (a, b, c, s, p) => a > 56.7 && a < 58.3 && b > 3.7 && b < 5.3 && s.some(i => p.getZ(i) > 3.3) && s.every(i => p.getX(i) > 56.7 && p.getX(i) < 58.3));
  if (!r.P.length) throw new Error('curseur introuvable');
  sw.geometry.setIndex(r.reste);
  for (let i = 0; i < r.P.length; i += 3) r.P[i] += 2;
  ajoute(sw, r.P, r.N); ajoute(sw, [56.75, 3.75, 3.25, 58.25, 3.75, 3.25, 58.25, 5.25, 3.25, 56.75, 3.75, 3.25, 58.25, 5.25, 3.25, 56.75, 5.25, 3.25], Array.from({ length: 18 }, (_, i) => +(i % 3 === 2)));
}

// Les LED : la lentille de chaque LED du modèle devient la lampe que le studio allume.
export function voyants(carte) {
  const M = n => carte.getObjectByName(n), verres = carte.children.filter(o => o.name === 'voyant');
  verres.forEach((verre, i) => {
    const x = 26.8 + 4.2 * i, P = [], N = [];
    for (const n of ['mtl4', 'mtl30']) {
      const r = prend(M(n).geometry, (a, b, c, s, p) => Math.abs(a - x) < .75 && b > 3.6 && b < 5.65 && s.every(j => p.getZ(j) > (n === 'mtl30' ? .3 : i ? .605 : .255)));
      M(n).geometry.setIndex(r.reste); P.push(...r.P); N.push(...r.N);
    }
    if (!P.length) throw new Error(`LED ${i + 1} introuvable`);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); verre.geometry = g; verre.material.side = T.DoubleSide;
  });
}

// Le condensateur de 470 µF : une boîte en aluminium bien ronde, à la place d'un prisme à douze pans.
export function condensateur(carte) {
  const [X, Y, R, H] = [80.3, 32, 4, 10.05], hors = nom => { const o = carte.getObjectByName(nom); o.geometry.setIndex(prend(o.geometry, (a, b, c) => Math.hypot(a - X, b - Y) < R + .15 && c > (nom === 'mtl4' ? .5 : 10)).reste); };
  hors('mtl4'); hors('mtl7');
  const mat = (color, metalness, roughness) => { const m = new T.MeshStandardMaterial({ color, metalness, roughness, side: T.DoubleSide }); m.userData = { carte: true, r: roughness }; return m; };
  const profil = [[R, .6], [R, 2.7], [R - .28, 2.95], [R - .28, 3.15], [R, 3.4], [R, H - .35], [R - .1, H - .1], [R - .35, H]].map(p => new T.Vector2(...p));
  const alu = mat('#c4c7cb', 1, .42), boite = new T.Mesh(new T.LatheGeometry(profil, 128).rotateX(Math.PI / 2), alu), dessus = new T.Mesh(new T.CircleGeometry(R - .35, 128).translate(0, 0, H), alu);
  // le repère noir du pôle moins : un segment du disque, côté x croissant
  const a = Math.acos(1.71 / (R - .35)), s = new T.Shape(); s.absarc(0, 0, R - .35, -a, a); s.closePath();
  const moins = new T.Mesh(new T.ShapeGeometry(s, 48).translate(0, 0, H + .01), mat('#1d1e21', 0, .6));
  for (const o of [boite, dessus, moins]) { o.position.set(X, Y, 0); o.castShadow = o !== moins; o.receiveShadow = true; carte.add(o); }
  return [alu];
}

// Les deux faces de la carte : le cuivre se devine sous le vernis, il est doré là où le vernis est ouvert.
const VERNIS = '#0b4a2b', SOUS = '#062d19', NU = '#6d6b50', OR = '#d8b25e';
export async function vernis(carte, dossier, finesse) {
  const image = u => new Promise((ok, non) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => non(new Error(u)); i.src = u; });
  const [haut, bas, vHaut, vBas] = await Promise.all(['top', 'bottom', 'vtop', 'vbottom'].map(n => image(`${dossier}/${n}.png`)));
  const toile = f => { const c = document.createElement('canvas'); c.width = haut.width; c.height = haut.height; f(c.getContext('2d'), c.width, c.height); return c; };
  const teinte = (a, b, couleur) => toile((x, w, h) => { x.drawImage(a, 0, 0, w, h); x.globalCompositeOperation = 'source-in'; if (b) x.drawImage(b, 0, 0, w, h); x.fillStyle = couleur; x.fillRect(0, 0, w, h); });
  const texture = (c, couleur) => { const t = new T.CanvasTexture(c); t.colorSpace = couleur ? T.SRGBColorSpace : T.NoColorSpace; t.anisotropy = finesse; return t; };
  const face = (cu, ouvert) => {
    const peint = (fond, vert, nu, or) => toile((x, w, h) => { x.fillStyle = fond; x.fillRect(0, 0, w, h); x.drawImage(teinte(cu, null, vert), 0, 0); x.drawImage(teinte(ouvert, null, nu), 0, 0); x.drawImage(teinte(cu, ouvert, or), 0, 0); });
    const rm = texture(peint('#008000', '#008000', '#00b000', '#0052b0'));                 // rugosité en vert, métal en bleu
    return new T.MeshPhysicalMaterial({ map: texture(peint(SOUS, VERNIS, NU, OR), true), metalnessMap: rm, roughnessMap: rm, metalness: 1, roughness: 1,
      bumpMap: texture(peint('#000', '#fff', '#000', '#888')), bumpScale: .5, specularIntensity: .5, clearcoat: .06, clearcoatRoughness: .35, envMapIntensity: .32, side: T.DoubleSide });
  };
  const o = carte.getObjectByName('mtl59'), g = o.geometry, p = g.attributes.position, n = g.attributes.normal, ix = g.index.array, uv = new Float32Array(p.count * 2), faces = [[], [], []];
  // le cadre des Gerber déborde le contour d'une demi-largeur de trait
  for (let i = 0; i < p.count; i++) { uv[i * 2] = (p.getX(i) + .254) / 100.508; uv[i * 2 + 1] = (p.getY(i) + .254) / 60.508; }
  for (let k = 0; k < ix.length; k += 3) { const z = (n.getZ(ix[k]) + n.getZ(ix[k + 1]) + n.getZ(ix[k + 2])) / 3; faces[z > .7 ? 0 : z < -.7 ? 1 : 2].push(ix[k], ix[k + 1], ix[k + 2]); }
  g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(faces.flat()); g.clearGroups();
  let d = 0; faces.forEach((f, i) => { g.addGroup(d, f.length, i); d += f.length; });
  o.material = [face(haut, vHaut), face(bas, vBas), new T.MeshStandardMaterial({ color: '#8f8c62', roughness: .7, envMapIntensity: .5, side: T.DoubleSide })];
  o.name = 'circuit';
  for (const m of o.material) m.userData.carte = true;
}
