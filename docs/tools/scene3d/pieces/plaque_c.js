// MicroCoaster Legacy - plaque de sol "Platform-C" : un anneau, un corps à trois douilles rondes et six encoches, un disque.
// Unités : mm. +X = sens de marche, +Y = gauche, +Z = haut. Origine : centre de la première douille, posée sur z = 0.
// Les profils (encoche, anneau, disque, logement de l'anneau) sont ceux de la base du Switch Track, qui porte les mêmes accroches.
export const PAS = 35;                 // entraxe des douilles
export const ANNEAU_X = -35;           // centre de l'anneau (côté -X)
export const DISQUE_X = 2 * PAS + 35;  // centre du disque (côté +X) = 105

const DEMI = 18.15;                    // demi-largeur du corps
const H = 10.55, CH = 1.2;              // hauteur, chanfrein du dessus
const Z_LOGEMENT = 6.9;                // sous le bout droit, la place de l'anneau de la plaque suivante
const Z_CREUX = 10.1;                  // fond des flèches et du tour des douilles
const Z_FOND = 1.4;                    // fond des douilles
const R_BOUT = 22, X_BOUT = 23;        // l'arrondi des bouts, tangent au flanc à X_BOUT de l'anneau et du disque
const R_GAUCHE = 13.3, R_LOGEMENT = 16.3, R_GORGE = 9;   // les découpes rondes : autour du disque reçu, de l'anneau reçu, de la gorge du disque
const R_DOUILLE = 6.2, R_COL = 8.6, R_TOUR = 11.1;
const DOUILLES = [0, PAS, 2 * PAS];

// L'encoche, en queue d'aronde : la languette d'un pied s'y glisse par le dessus. [demi-largeur, distance à l'axe], du flanc au fond.
const largeur = y => 2.65 + (17.75 - y) * .342;
const encoche = y => [[largeur(y - .4) + .4, y], [largeur(y - .4), y - .4], [largeur(13.95), 13.95], [3.65, 13.5]];

export function build(T) {
  const g = new T.Group(); g.name = 'plaque_c';
  const mat = new T.MeshStandardMaterial({ color: '#252528', metalness: 0, roughness: 0.72 });
  const pose = geo => { const m = new T.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; g.add(m); return m; };

  // ───────────── les contours ─────────────
  const arc = (cx, cy, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
  // le demi-bout, côté +Y : du flanc jusqu'au cercle de rayon rc centré en cx. sens = +1 à droite, -1 à gauche ; d = retrait du contour.
  function bout(sens, d, rc, n = 28) {
    const cx = sens > 0 ? DISQUE_X : ANNEAU_X, ax = cx - sens * X_BOUT, ay = DEMI - R_BOUT, r = R_BOUT - d;
    let a = 0, b = Math.PI / 2;                                            // l'angle, depuis le flanc, où l'arrondi entre dans le cercle
    for (let i = 0; i < 40; i++) { const m = (a + b) / 2; Math.hypot(ax + sens * r * Math.sin(m) - cx, ay + r * Math.cos(m)) > rc ? a = m : b = m; }
    return Array.from({ length: n + 1 }, (_, i) => [ax + sens * r * Math.sin(a * i / n), ay + r * Math.cos(a * i / n)]);
  }
  const miroir = l => l.map(([x, y]) => [x, -y]).reverse();
  const rond = (cx, p, q, n = 40) => { const r = Math.hypot(p[0] - cx, p[1]); let a = Math.atan2(p[1], p[0] - cx), b = Math.atan2(q[1], q[0] - cx); if (cx > 0) { if (a < 0) a += 2 * Math.PI; if (b < 0) b += 2 * Math.PI; } return arc(cx, 0, r, a, b, n).slice(1, -1); };
  // le bord de la moitié +Y, de droite à gauche : l'arrondi droit, le flanc et ses encoches, l'arrondi gauche
  const bord = (d, droite) => [...bout(1, d, droite).reverse(), ...DOUILLES.slice().reverse().flatMap(x => { const e = encoche(DEMI - d); return [...e.map(([l, y]) => [x + l, y]), ...e.reverse().map(([l, y]) => [x - l, y])]; }), ...bout(-1, d, R_GAUCHE + d)];
  function contour(d, droite) {
    const h = bord(d, droite), b = miroir(h);
    return [...h, ...rond(ANNEAU_X, h.at(-1), b[0]), ...b, ...rond(DISQUE_X, b.at(-1), h[0])];
  }
  // la flèche en creux : un chevron, puis un bord parallèle à l'arrondi, jusqu'au cercle de rayon rc
  const fleche = (sens, rc) => { const x = sens > 0 ? 2 * PAS : 0; return [[x + sens * 17.5, 0], [x + sens * 9.8, DEMI - 4.6], ...bout(sens, 4.6, rc)]; };

  // ───────────── les volumes ─────────────
  const trace = (F, l) => { const f = new F(); l.forEach((p, i) => i ? f.lineTo(...p) : f.moveTo(...p)); f.closePath(); return f; };
  const cercle = (x, r) => arc(x, 0, r, 0, 2 * Math.PI, 72).slice(0, -1);
  const plein = (l, z0, z1, trous = []) => { const s = trace(T.Shape, l); s.holes = trous.map(t => trace(T.Path, t)); pose(new T.ExtrudeGeometry(s, { depth: z1 - z0, bevelEnabled: false })).position.z = z0; };
  const tour = (x, profil, a0 = 0, a = 2 * Math.PI) => { const m = pose(new T.LatheGeometry(profil.flatMap((p, i) => i && i < profil.length - 1 ? [p, p] : [p]).map(p => new T.Vector2(...p)), Math.round(96 * a / 2 / Math.PI), a0, a)); m.geometry = facettes(m.geometry); m.rotation.x = Math.PI / 2; m.position.x = x; };
  // des arêtes franches le long du profil : chaque bande garde sa propre normale
  function facettes(geo) {
    const o = geo.toNonIndexed(), p = o.attributes.position, n = o.attributes.normal, A = new T.Vector3(), B = new T.Vector3(), C = new T.Vector3(), N = new T.Vector3(), garde = [];
    for (let i = 0; i < p.count; i += 3) {
      A.fromBufferAttribute(p, i); B.fromBufferAttribute(p, i + 1); C.fromBufferAttribute(p, i + 2); N.crossVectors(C.clone().sub(B), A.clone().sub(B)); if (N.length() < 1e-7) continue; N.normalize();
      garde.push(i); const h = Math.hypot(N.x, N.z);
      for (let k = 0; k < 3; k++) { const x = p.getX(i + k), z = p.getZ(i + k), r = Math.hypot(x, z), s = Math.sign(N.x * (A.x + B.x + C.x) + N.z * (A.z + B.z + C.z)) || 1; r > 1e-6 && h > 1e-3 ? n.setXYZ(i + k, s * h * x / r, N.y, s * h * z / r) : n.setXYZ(i + k, N.x, N.y, N.z); }
    }
    const q = new T.BufferGeometry(); for (const k of ['position', 'normal', 'uv']) { const a = o.attributes[k], t = []; for (const i of garde) for (let j = 0; j < 3; j++) for (let c = 0; c < a.itemSize; c++) t.push(a.getComponent(i + j, c)); q.setAttribute(k, new T.Float32BufferAttribute(t, a.itemSize)); }
    return q;
  }

  const douilles = r => DOUILLES.map(x => cercle(x, r));
  plein(contour(0, R_LOGEMENT), 0, Z_LOGEMENT, douilles(R_DOUILLE));                              // le bas, échancré à droite pour l'anneau suivant
  plein(contour(0, R_GORGE), Z_LOGEMENT, H - CH, douilles(R_DOUILLE));                            // le haut, qui rejoint le disque
  plein(contour(CH, R_GORGE), H - CH, Z_CREUX, douilles(R_COL - .3));                             // le fond des creux
  {                                                                                               // la peau : le tour des douilles et les deux flèches y sont ajourés
    const h = bord(CH, R_GORGE), b = miroir(h), f = fleche(1, R_GORGE), m = miroir(f), g1 = fleche(-1, R_GAUCHE + 2.3), g2 = miroir(g1.slice(1));
    const peau = [...h, ...rond(ANNEAU_X, h.at(-1), b[0]), ...b, ...rond(DISQUE_X, b.at(-1), m[0], 12), ...m, ...f.slice(1), ...rond(DISQUE_X, f.at(-1), h[0], 12)];
    plein(peau, Z_CREUX, H, [...douilles(R_TOUR), [...g1, ...rond(ANNEAU_X, g1.at(-1), g2[0]), ...g2]]);
  }
  {                                                                                               // le chanfrein, du contour au contour rentré
    const a = contour(0, R_GORGE), b = contour(CH, R_GORGE), v = [];
    for (let i = 0; i < a.length; i++) { const j = (i + 1) % a.length, p = [...a[i], H - CH], q = [...a[j], H - CH], r = [...b[j], H], s = [...b[i], H]; v.push(...p, ...q, ...r, ...p, ...r, ...s); }
    const c = new T.BufferGeometry(); c.setAttribute('position', new T.Float32BufferAttribute(v, 3)); c.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(v.length / 3 * 2), 2)); c.computeVertexNormals(); pose(c);
  }
  for (const x of DOUILLES) {
    plein(cercle(x, R_DOUILLE + .1), .2, Z_FOND);
    tour(x, [[R_COL, Z_CREUX - .05], [R_COL - .12, H - .1], [7.35, H - .1], [R_DOUILLE, H - CH - .02]]);   // la collerette et son entrée évasée
  }
  tour(ANNEAU_X, [[12.75, .3], [13.05, 0], [15.7, 0], [16, .3], [16, 4.7], [14, 6.75], [13, 6.75], [12.75, 6.5], [12.75, .3]]);
  tour(DISQUE_X, [[0, 0], [12.2, 0], [12.5, .3], [12.5, 8.2], [12.3, 9.2], [11.5, 10], [R_GORGE - .1, 10], [8.4, 9.9], [6.4, 9.9], [6, 10.35], [0, 10.35]]);
  {                                                                                               // le rebord du disque, là où le corps ne le couvre pas ; ses bouts sont noyés dans le corps
    const p = bout(1, 0, 11.5).at(-1), a = Math.atan2(p[1], p[0] - DISQUE_X) + .12;
    tour(DISQUE_X, [[12.3, 9.2], [10.9, H - .02], [R_GORGE, H - .02], [R_GORGE - .25, 9.8]], Math.PI / 2 - a, 2 * a);
  }
  const ergot = pose(new T.CylinderGeometry(.5, .5, 6.6, 16)); ergot.rotation.x = Math.PI / 2; ergot.position.set(DISQUE_X + 12.45, 0, 4.9);   // le cran qui tient l'angle entre deux plaques
  return g;
}
