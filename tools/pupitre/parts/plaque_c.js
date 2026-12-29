// MicroCoaster Legacy - plaque de sol "Platform-C" (trois douilles hexagonales).
// Unites : mm. +X = sens de marche, +Y = gauche, +Z = haut. Origine : centre de la premiere douille, posee sur z=0.
export const PAS = 35;                 // entraxe des douilles
export const ANNEAU_X = -35;           // centre de l'anneau (cote -X)
export const DISQUE_X = 2 * PAS + 35;  // centre du disque (cote +X) = 105

export function build(T) {
  const g = new T.Group();
  g.name = 'plaque_c';
  const mat = new T.MeshStandardMaterial({ color: '#252528', metalness: 0, roughness: 0.72 });
  const matFond = new T.MeshStandardMaterial({ color: '#1b1b1e', metalness: 0, roughness: 0.85 });

  const matDouble = mat.clone(); matDouble.side = T.DoubleSide;
  // ---- cotes ----
  const DEMI = 17.5;          // demi-largeur du corps (35 mm)
  const H = 10.5;             // hauteur du corps
  const XL = -25, XR = 2 * PAS + 28.5; // extremites du corps
  const RC_L = 5.5, RC_R = 9.5;        // rayons des coins
  const R_AN_EXT = 16, R_AN_INT = 12.75, H_AN = 7;
  const R_DISQUE = 12.5, JEU_DISQUE = 0.9;
  const Z_PLANCHER = 2.5;     // fond des douilles
  const Z_LAMAGE = 9.9;       // fond du lamage circulaire autour des douilles
  const CH = 0.58;            // chanfrein d'arete superieure
  const R_HEX = 6.2;          // rayon circonscrit de l'hexagone
  const R_LAM = 11.2;         // rayon du lamage
  const SOCKETS = [0, PAS, 2 * PAS];

  // ---- contour du corps (polygone, sens trigonometrique) ----
  function contour(inset, rCoupeAnneau) {
    const d = inset || 0;
    const pts = [];
    const arc = (cx, cy, r, a0, a1, n) => {
      for (let i = 0; i <= n; i++) {
        const a = a0 + (a1 - a0) * i / n;
        pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
      }
    };
    const yb = DEMI - d;
    // cote -Y, de gauche a droite, avec les encoches en dent de scie au droit de chaque douille
    arc(XL + d + RC_L - d, -yb + RC_L - d, RC_L - d, Math.PI, 1.5 * Math.PI, 8);
    for (const xs of SOCKETS) {
      pts.push([xs - 1.6 - d, -yb]);
      pts.push([xs - 1.6 - d, -yb + 3.3]);
      pts.push([xs - 0.4 + d, -yb + 3.3]);
      pts.push([xs + 3.9 + d * 1.6, -yb]);
    }
    arc(XR - RC_R, -yb + RC_R - d, RC_R - d, 1.5 * Math.PI, 2 * Math.PI, 12);
    arc(XR - RC_R, yb - RC_R + d, RC_R - d, 0, 0.5 * Math.PI, 12);
    for (const xs of SOCKETS.slice().reverse()) {
      pts.push([xs + 3.9 + d * 1.6, yb]);
      pts.push([xs - 0.4 + d, yb - 3.3]);
      pts.push([xs - 1.6 - d, yb - 3.3]);
      pts.push([xs - 1.6 - d, yb]);
    }
    arc(XL + RC_L, yb - RC_L + d, RC_L - d, 0.5 * Math.PI, Math.PI, 8);

    // decoupes concaves : anneau (a gauche) et disque (a droite)
    const coupes = [
      { cx: ANNEAU_X, r: (rCoupeAnneau || R_AN_EXT - 0.15) + d, gauche: true },
      { cx: DISQUE_X, r: R_DISQUE + JEU_DISQUE + d, gauche: false },
    ];
    let poly = pts;
    for (const c of coupes) {
      const dedans = (p) => Math.hypot(p[0] - c.cx, p[1]) < c.r;
      const n = poly.length;
      // on tourne la liste pour commencer sur un point exterieur
      let s = 0; while (dedans(poly[s])) s++;
      const rot = poly.slice(s).concat(poly.slice(0, s));
      const out = [];
      let i = 0;
      while (i < n) {
        if (!dedans(rot[i])) { out.push(rot[i]); i++; continue; }
        const avant = rot[i - 1];
        let j = i; while (j < n && dedans(rot[j])) j++;
        const apres = rot[j % n];
        const pin = croise(avant, rot[i], c), pout = croise(apres, rot[j - 1], c);
        let a0 = Math.atan2(pin[1], pin[0] - c.cx), a1 = Math.atan2(pout[1], pout[0] - c.cx);
        if (!c.gauche) { if (a0 < 0) a0 += 2 * Math.PI; if (a1 < 0) a1 += 2 * Math.PI; }
        const k = 28;
        for (let q = 0; q <= k; q++) {
          const a = a0 + (a1 - a0) * q / k;
          out.push([c.cx + c.r * Math.cos(a), c.r * Math.sin(a)]);
        }
        i = j;
      }
      poly = out;
    }
    return poly;
  }
  // intersection du segment (exterieur -> interieur) avec le cercle
  function croise(a, b, c) {
    let lo = 0, hi = 1;
    for (let k = 0; k < 30; k++) {
      const m = (lo + hi) / 2;
      const x = a[0] + (b[0] - a[0]) * m, y = a[1] + (b[1] - a[1]) * m;
      if (Math.hypot(x - c.cx, y) < c.r) hi = m; else lo = m;
    }
    return [a[0] + (b[0] - a[0]) * lo, a[1] + (b[1] - a[1]) * lo];
  }
  function forme(poly) {
    const s = new T.Shape();
    poly.forEach((p, i) => (i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1])));
    s.closePath();
    return s;
  }
  function trouPoly(poly) {
    const h = new T.Path();
    poly.forEach((p, i) => (i ? h.lineTo(p[0], p[1]) : h.moveTo(p[0], p[1])));
    h.closePath();
    return h;
  }
  const hexa = (cx, r) => { const p = []; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; p.push([cx + r * Math.cos(a), r * Math.sin(a)]); } return p; };
  const cercle = (cx, r, n) => { const p = []; for (let i = 0; i < n; i++) { const a = i * 2 * Math.PI / n; p.push([cx + r * Math.cos(a), r * Math.sin(a)]); } return p; };
  // rainure = rectangle fin oriente de p a q
  const rainure = (p, q, w) => {
    const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy), nx = -dy / l * w / 2, ny = dx / l * w / 2;
    return [[p[0] + nx, p[1] + ny], [p[0] - nx, p[1] - ny], [q[0] - nx, q[1] - ny], [q[0] + nx, q[1] + ny]];
  };
  const add = (geo, m, z) => { const me = new T.Mesh(geo, m || mat); if (z) me.position.z = z; g.add(me); return me; };

  const polyBas = contour(0);          // sous z=7 : epouse l'anneau
  const Z_GRADIN = H_AN + 0.25;
  const poly = contour(0, R_AN_EXT + 2.6); // au-dessus : gradin en croissant autour de l'anneau

  // ---- semelle (legerement rentree en bas : petit chanfrein de pied) ----
  add(new T.ExtrudeGeometry(forme(contour(0.35)), { depth: 0.4, bevelEnabled: false }), mat, 0);
  const Z_FRAISE = Z_LAMAGE - 1.7, R_FRAISE = 8.7; // fraisure conique d'entree des douilles
  // ---- etage bas (epouse l'anneau), perce des trois hexagones ----
  const sBas = forme(polyBas);
  for (const xs of SOCKETS) sBas.holes.push(trouPoly(hexa(xs, R_HEX)));
  add(new T.ExtrudeGeometry(sBas, { depth: Z_GRADIN - 0.4, bevelEnabled: false }), mat, 0.4);
  // ---- etage haut (gradin en croissant cote anneau), perce au diametre de la fraisure ----
  const sHaut = forme(poly);
  for (const xs of SOCKETS) sHaut.holes.push(trouPoly(cercle(xs, R_FRAISE, 48)));
  add(new T.ExtrudeGeometry(sHaut, { depth: Z_LAMAGE - Z_GRADIN, bevelEnabled: false }), mat, Z_GRADIN);
  // planchers hexagonaux et parois hexagonales hautes des douilles
  for (const xs of SOCKETS) {
    add(new T.ExtrudeGeometry(forme(hexa(xs, R_HEX + 0.05)), { depth: Z_PLANCHER - 0.2, bevelEnabled: false }), mat, 0.2);
    const v = [], idx = [];
    for (let i = 0; i < 6; i++) {
      const a0 = i * Math.PI / 3, a1 = (i + 1) * Math.PI / 3, bI = v.length / 3;
      v.push(xs + R_HEX * Math.cos(a1), R_HEX * Math.sin(a1), Z_GRADIN - 0.02, xs + R_HEX * Math.cos(a0), R_HEX * Math.sin(a0), Z_GRADIN - 0.02,
             xs + R_HEX * Math.cos(a0), R_HEX * Math.sin(a0), Z_FRAISE + 0.03, xs + R_HEX * Math.cos(a1), R_HEX * Math.sin(a1), Z_FRAISE + 0.03);
      idx.push(bI, bI + 1, bI + 2, bI, bI + 2, bI + 3);
    }
    const gh = new T.BufferGeometry();
    gh.setAttribute('position', new T.Float32BufferAttribute(v, 3)); gh.setIndex(idx); gh.computeVertexNormals();
    const mh = add(gh, mat); mh.material = matDouble;
  }

  // ---- peau superieure : chanfrein d'arete, lamages circulaires, rainure diagonale en chevron ----
  const sPeau = forme(poly);
  for (const xs of SOCKETS) sPeau.holes.push(trouPoly(cercle(xs, R_LAM, 48)));
  const G1 = [80.6, -14.6], G2 = [88.4, -3.2], G3 = [83.4, 8.8];
  sPeau.holes.push(trouPoly(rainure(G1, G2, 1.1)));
  sPeau.holes.push(trouPoly(rainure([G2[0] - 0.75, G2[1] + 2.0], G3, 0.7)));
  const ep = H - Z_LAMAGE; // 0.6
  add(new T.ExtrudeGeometry(sPeau, {
    depth: ep - CH, bevelEnabled: true, bevelThickness: CH, bevelSize: CH, bevelOffset: -CH, bevelSegments: 1, curveSegments: 4,
  }), mat, Z_LAMAGE - CH + CH); // biseau bas noye dans le corps (z 9.9-0.45 .. ), dessus a 10.5
  // (ExtrudeGeometry : z va de -bevelThickness a depth+bevelThickness -> 9.9-0.45+0.45 ... ) on recale :
  g.children[g.children.length - 1].position.z = H - (ep - CH) - CH;

  // ---- douilles : collerette, chanfrein d'entree hexagonal, fond ----
  for (const xs of SOCKETS) {
    // jonc annulaire en relief dans le lamage
    const prof = [
      new T.Vector2(9.25, 0), new T.Vector2(9.4, 0.26), new T.Vector2(9.55, 0.32),
      new T.Vector2(10.2, 0.32), new T.Vector2(10.35, 0.26), new T.Vector2(10.5, 0),
    ];
    const col = add(new T.LatheGeometry(prof, 48), mat);
    col.rotation.x = Math.PI / 2; col.position.set(xs, 0, Z_LAMAGE);
    // fraisure conique : petit plat, cone, levre
    const cone = [
      new T.Vector2(R_HEX * 0.866 - 0.04, Z_FRAISE + 0.02), new T.Vector2(R_HEX + 0.35, Z_FRAISE + 0.02),
      new T.Vector2(R_FRAISE - 0.25, Z_LAMAGE - 0.12), new T.Vector2(R_FRAISE + 0.02, Z_LAMAGE + 0.005),
    ];
    const co = add(new T.LatheGeometry(cone, 48), mat);
    co.rotation.x = Math.PI / 2; co.position.set(xs, 0, 0);
    // fond de douille : pastille + teton central de centrage
    const fond = add(new T.CylinderGeometry(2.2, 2.6, 0.5, 24), matFond);
    fond.rotation.x = Math.PI / 2; fond.position.set(xs, 0, Z_PLANCHER + 0.25);
    const trou = add(new T.CylinderGeometry(1.1, 1.1, 0.12, 20), new T.MeshStandardMaterial({ color: '#0c0c0d', roughness: 1 }));
    trou.rotation.x = Math.PI / 2; trou.position.set(xs, 0, Z_PLANCHER + 0.56);
  }

  // ---- anneau (tour) : chanfreins haut / bas, levre interieure ----
  {
    const p = [
      [R_AN_INT, 0.35], [R_AN_INT + 0.35, 0], [R_AN_EXT - 2.2, 0], [R_AN_EXT, 2.6],
      [R_AN_EXT, H_AN - 0.6], [R_AN_EXT - 0.6, H_AN], [R_AN_INT + 0.9, H_AN], [R_AN_INT, H_AN - 0.9], [R_AN_INT, 0.35],
    ].map((q) => new T.Vector2(q[0], q[1]));
    const an = add(new T.LatheGeometry(p, 72), mat);
    an.rotation.x = Math.PI / 2; an.position.set(ANNEAU_X, 0, 0);
  }

  // ---- disque : pied chanfreine, epaulement, plateau etage a 11 mm, gorge et pastille en relief ----
  {
    const R = R_DISQUE;
    const p = [
      [0, 0], [R - 0.5, 0], [R, 0.5], [R, 8.3], [R - 0.7, 9.0],
      [10.4, 9.0], [10.0, 9.25], [10.0, 10.55], [9.55, 11.0],
      [7.6, 11.0], [7.35, 10.7], [6.75, 10.7], [6.5, 11.0],
      [2.3, 11.0], [2.1, 10.8], [0, 10.8],
    ].map((q) => new T.Vector2(q[0], q[1]));
    const di = add(new T.LatheGeometry(p, 72), mat);
    di.rotation.x = Math.PI / 2; di.position.set(DISQUE_X, 0, 0);
    // fente verticale de moulage sur le flanc (visible sur les photos, cote exterieur)
    const f = add(new T.BoxGeometry(0.5, 0.5, 8.0), matFond);
    f.position.set(DISQUE_X + R * Math.cos(-0.9) - 0.12 * Math.cos(-0.9), R * Math.sin(-0.9) + 0.12 * 0.78, 4.3);
    f.rotation.z = -0.9;
  }

  // ---- col de liaison corps -> disque (pont bas) ----
  {
    const x0 = XR - 9, x1 = DISQUE_X - R_DISQUE + 1.5;
    const s = new T.Shape();
    s.moveTo(x0, -4.2); s.lineTo(x1, -3.2); s.lineTo(x1, 3.2); s.lineTo(x0, 4.2); s.closePath();
    add(new T.ExtrudeGeometry(s, { depth: 5.2, bevelEnabled: false }), mat, 0);
  }

  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}
