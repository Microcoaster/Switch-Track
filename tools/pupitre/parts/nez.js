// NEZ du train MicroCoaster (Legacy) - plaque avant de la voiture de tete.
// Repere : +X = avant, +Y = gauche, +Z = haut. x=0 = face avant de la caisse, z=0 = dessus du plancher. Unites : mm.
// Base : tentative nez_a (coque par anneaux), reprise par le juge : plaque plate a bord arrondi, pans coupes,
// epaule qui s'elargit vers l'arriere (drape), jupe ondulee avec arche de roue, trous en goutte.
export function build(T) {
  const g = new T.Group();
  g.name = 'nez';

  // ---------- matieres partagees ----------
  const mBlanc = new T.MeshStandardMaterial({ color: '#F4F2EC', roughness: 0.6, metalness: 0, side: T.DoubleSide });
  const mNoir = new T.MeshStandardMaterial({ color: '#1C1D20', roughness: 0.8, metalness: 0, side: T.DoubleSide });
  const mVis = new T.MeshStandardMaterial({ color: '#141518', roughness: 0.55, metalness: 0.3 });

  // ---------- parametres generaux ----------
  const W = 11;            // demi-largeur a la caisse (22 mm)
  const X0 = 0.35;         // bord arriere de la plaque (joint contre la caisse)
  const L = 18.6;          // bout avant
  const TILT = 0.13;       // inclinaison, nez vers le bas (~7.5 deg)
  const ZTOP = 3.45;       // hauteur du dessus de la plaque a l'arriere
  const N = 200;           // echantillons du contour
  const CX = 8.5;          // centre du lancer de rayons
  const EP = 1.1;          // epaisseur de la coque

  // ---------- outils ----------
  function rayon(poly, a) {
    const dx = Math.cos(a), dy = Math.sin(a);
    let best = 0;
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i], q = poly[(i + 1) % poly.length];
      const ex = q[0] - p[0], ey = q[1] - p[1];
      const den = dx * ey - dy * ex;
      if (Math.abs(den) < 1e-9) continue;
      const t = ((p[0] - CX) * ey - p[1] * ex) / den;
      const u = ((p[0] - CX) * dy - p[1] * dx) / den;
      if (t > 0 && u >= -1e-6 && u <= 1 + 1e-6 && t > best) best = t;
    }
    return best;
  }
  function lisse(arr, k, passes) {
    let a = arr.slice();
    for (let p = 0; p < passes; p++) {
      const b = a.slice();
      for (let i = 0; i < a.length; i++) {
        let s = 0;
        for (let j = -k; j <= k; j++) s += a[(i + j + a.length) % a.length];
        b[i] = s / (2 * k + 1);
      }
      a = b;
    }
    return a;
  }
  function contour(poly, k, passes) {
    const r = [];
    for (let i = 0; i < N; i++) r.push(rayon(poly, (i / N) * Math.PI * 2));
    const rs = lisse(r, k, passes);
    return rs.map((rr, i) => {
      const a = (i / N) * Math.PI * 2;
      return [CX + rr * Math.cos(a), rr * Math.sin(a)];
    });
  }
  const sym = (h) => h.concat(h.slice().reverse().map((p) => [p[0], -p[1]]));
  const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  // normales sortantes d'un contour ferme (sens trigonometrique)
  function normales(pts) {
    const n = pts.length;
    return pts.map((p, i) => {
      const a = pts[(i - 1 + n) % n], b = pts[(i + 1) % n];
      const tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty) || 1;
      return [ty / l, -tx / l];
    });
  }
  // peau lissee passant par une suite d'anneaux (sommets partages)
  function peau(rings, mat, parent, ferme = true) {
    const n = rings[0].length, pos = [], idx = [];
    rings.forEach((r) => r.forEach((v) => pos.push(v.x, v.y, v.z)));
    for (let k = 0; k < rings.length - 1; k++) {
      const lim = ferme ? n : n - 1;
      for (let i = 0; i < lim; i++) {
        const a = k * n + i, b = k * n + (i + 1) % n, c = a + n, d = b + n;
        idx.push(a, c, b, b, c, d);
      }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const m = new T.Mesh(geo, mat);
    parent.add(m);
    return m;
  }
  const V = (x, y, z) => new T.Vector3(x, y, z);
  function forme(pts) {
    const s = new T.Shape();
    pts.forEach((p, i) => (i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1])));
    s.closePath();
    return s;
  }
  function cyl(r0, r1, h, seg, mat, open) {
    const m = new T.Mesh(new T.CylinderGeometry(r0, r1, h, seg, 1, !!open), mat);
    m.rotation.x = Math.PI / 2; // axe -> Z
    return m;
  }

  // =====================================================================
  // 1) PLAQUE (coque) - construite a plat, dessus a z=0, puis inclinee
  // =====================================================================
  const capot = new T.Group();

  // contour exterieur : cotes paralleles, pans coupes a ~45 deg, bout avant droit
  const polyExt = sym([[L, 0], [L, 6.7], [L - 4.3, W], [X0, W]]);
  // contour du meplat central (decale de ~2.6 vers l'interieur)
  const polyInt = sym([[L - 2.6, 0], [L - 2.6, 5.6], [L - 5.4, W - 2.6], [X0 + 2.6, W - 2.6]]);
  const ext = contour(polyExt, 2, 2);
  const inn = contour(polyInt, 3, 2);
  const nor = normales(ext);

  // poids "flanc arriere" : la ou l'epaule s'elargit et la jupe descend
  const flanc = (p) => smooth(7.5, 10.2, Math.abs(p[1]));
  const drape = (p) => flanc(p) * (1 - smooth(4.5, 11.5, p[0]));
  // epaisseur visible du bord (levre + jupe)
  const haut = (p) => {
    const x = p[0], f = flanc(p);
    const arriere = 1 - smooth(1.2, 4.2, x);                    // lobe descendant contre la caisse
    const arche = Math.exp(-Math.pow((x - 7.4) / 2.1, 2));      // arche au-dessus du galet
    const vague = Math.exp(-Math.pow((x - 11.6) / 1.5, 2));     // ondulation devant le galet
    return 1.55 + f * (1.75 * arriere + 0.95 * vague - 0.45 * arche);
  };
  const rIn = (p) => 0.55 + 1.75 * drape(p) * smooth(0.4, 2.4, p[0]);
  const rDn = (p) => Math.min(0.55 + 1.45 * drape(p), haut(p) - 0.3);

  const rings = [];
  const off = (d) => ext.map((p, i) => [p[0] - nor[i][0] * d(p), p[1] - nor[i][1] * d(p)]);
  const bordTop = off((p) => rIn(p) + 0.2);   // limite du meplat
  const bordPl = off(() => EP);                // limite du plafond
  rings.push(bordTop.map((p) => V(p[0], p[1], 0)));
  // epaule en quart d'ellipse
  const NS = 7;
  for (let k = 0; k <= NS; k++) {
    const th = (k / NS) * Math.PI / 2;
    rings.push(ext.map((p, i) => {
      const d = rIn(p) * (1 - Math.sin(th));
      return V(p[0] - nor[i][0] * d, p[1] - nor[i][1] * d, -rDn(p) * (1 - Math.cos(th)));
    }));
  }
  // levre verticale puis petit arrondi bas et retour dessous
  rings.push(ext.map((p) => V(p[0], p[1], -haut(p) + 0.22)));
  rings.push(ext.map((p, i) => V(p[0] - nor[i][0] * 0.07, p[1] - nor[i][1] * 0.07, -haut(p) + 0.07)));
  rings.push(ext.map((p, i) => V(p[0] - nor[i][0] * 0.25, p[1] - nor[i][1] * 0.25, -haut(p))));
  rings.push(ext.map((p, i) => V(p[0] - nor[i][0] * EP, p[1] - nor[i][1] * EP, -haut(p))));
  // paroi interieure et plafond
  rings.push(bordPl.map((p) => V(p[0], p[1], -EP)));
  peau(rings, mBlanc, capot);

  // trous en goutte (pointe vers l'avant-exterieur)
  const HX = 9.6, HY = 4.7, HR = 1.02;
  function goutte(cx, cy, r, sgn, n = 26) {
    const pts = [];
    const dir = sgn * 0.5;                    // pointe legerement vers l'exterieur
    const ouv = 0.7;                         // demi-angle de raccord de la pointe
    pts.push([cx + Math.cos(dir) * r * 1.3, cy + Math.sin(dir) * r * 1.3]);
    for (let i = 0; i <= n; i++) {
      const a = dir + ouv + (i / n) * (Math.PI * 2 - 2 * ouv);
      pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    }
    return pts;
  }
  const sTop = forme(bordTop);
  [1, -1].forEach((s) => {
    const pts = goutte(HX, s * HY, HR * 1.14, s).reverse();
    const h = new T.Path();
    pts.forEach((p, i) => (i ? h.lineTo(p[0], p[1]) : h.moveTo(p[0], p[1])));
    h.closePath();
    sTop.holes.push(h);
  });
  capot.add(new T.Mesh(new T.ShapeGeometry(sTop, 20), mBlanc));

  // plafond (dessous de la coque)
  const sPl = forme(bordPl);
  [HY, -HY].forEach((y) => { const h = new T.Path(); h.absarc(HX, y, HR, 0, Math.PI * 2, true); sPl.holes.push(h); });
  const plafond = new T.Mesh(new T.ShapeGeometry(sPl, 16), mBlanc);
  plafond.position.z = -EP;
  capot.add(plafond);

  [1, -1].forEach((s) => {
    const y = s * HY;
    const g0 = goutte(HX, y, HR * 1.14, s), g1 = goutte(HX, y, HR, s);
    // petit chanfrein d'entree (blanc) puis puits sombre
    peau([g0.map((p) => V(p[0], p[1], 0)), g1.map((p) => V(p[0], p[1], -0.2))], mBlanc, capot);
    peau([g1.map((p) => V(p[0], p[1], -0.2)), g1.map((p) => V(p[0], p[1], -3.2))], mNoir, capot);
    // tete de vis noire au fond du puits (empreinte cruciforme a peine visible)
    const tete = cyl(HR * 1.2, HR * 1.2, 0.5, 24, mVis, false);
    tete.position.set(HX, y, -2.3);
    capot.add(tete);
    for (let k = 0; k < 2; k++) {
      const fente = new T.Mesh(new T.BoxGeometry(1.3, 0.26, 0.1), mNoir);
      fente.position.set(HX, y, -2.04);
      fente.rotation.z = k * Math.PI / 2 + 0.5;
      capot.add(fente);
    }
    // canon de vissage sous la coque + fond
    const canon = cyl(1.95, 2.15, 2.3, 24, mBlanc, true);
    canon.position.set(HX, y, -EP - 1.15);
    capot.add(canon);
    const fondCanon = new T.Mesh(new T.RingGeometry(HR, 2.15, 24), mBlanc);
    fondCanon.position.set(HX, y, -EP - 2.3);
    capot.add(fondCanon);
    // goussets du canon
    for (let k = 0; k < 3; k++) {
      const a = k * (Math.PI * 2 / 3) + Math.PI / 2;
      const go = new T.Mesh(new T.BoxGeometry(1.5, 0.5, 1.4), mBlanc);
      go.position.set(HX + Math.cos(a) * 2.7, y + Math.sin(a) * 2.7, -EP - 0.7);
      go.rotation.z = a;
      capot.add(go);
    }
  });

  // nervures de raidissement sous la plaque
  const nervL = new T.Mesh(new T.BoxGeometry(12.0, 0.7, 1.2), mBlanc);
  nervL.position.set(8.0, 0, -EP - 0.6);
  capot.add(nervL);
  const nervT = new T.Mesh(new T.BoxGeometry(0.7, 14.0, 1.0), mBlanc);
  nervT.position.set(13.6, 0, -EP - 0.5);
  capot.add(nervT);
  [1, -1].forEach((s) => {
    const nv = new T.Mesh(new T.BoxGeometry(0.6, 3.2, 1.0), mBlanc);
    nv.position.set(4.2, s * 6.6, -EP - 0.5);
    capot.add(nv);
  });

  // trace du point d'injection (tres leger) au centre
  const pinj = new T.Mesh(new T.CylinderGeometry(0.5, 0.5, 0.04, 20), mBlanc);
  pinj.rotation.x = Math.PI / 2;
  pinj.position.set(5.2, 0, 0.0);
  capot.add(pinj);

  // inclinaison : pivot sur l'arete arriere haute
  capot.position.set(0, 0, ZTOP);
  capot.rotation.y = TILT;
  g.add(capot);

  // =====================================================================
  // 2) LIAISON A LA CAISSE : talon sous le bord arriere + languette centrale
  // =====================================================================
  {
    // talon : profil (x,z), en retrait sous le bord arrondi de la plaque (laisse un trait d'ombre contre la caisse)
    const s = new T.Shape();
    s.moveTo(0.0, 0.3);
    s.lineTo(0.0, 2.75);
    s.quadraticCurveTo(0.0, 3.0, 0.3, 3.0);
    s.lineTo(1.5, 3.0);
    s.lineTo(1.5, 1.2);
    s.lineTo(1.1, 0.3);
    s.closePath();
    const larg = 2 * W - 3.6;
    const talon = new T.Mesh(new T.ExtrudeGeometry(s, { depth: larg - 0.5, bevelEnabled: true, bevelThickness: 0.25, bevelSize: 0.2, bevelSegments: 2, curveSegments: 6 }), mBlanc);
    talon.rotation.x = Math.PI / 2;
    talon.position.y = (larg - 0.5) / 2;
    g.add(talon);

    // languette centrale qui passe sous la plaque vers le chassis
    const sCol = new T.Shape();
    sCol.moveTo(-4.6, 0); sCol.lineTo(4.6, 0); sCol.lineTo(3.6, 4.2); sCol.lineTo(-3.6, 4.2); sCol.closePath();
    const col = new T.Mesh(new T.ExtrudeGeometry(sCol, { depth: 1.9, bevelEnabled: true, bevelThickness: 0.2, bevelSize: 0.2, bevelSegments: 1 }), mBlanc);
    col.rotation.set(0, 0, Math.PI / 2);
    col.position.set(4.6, 0, 0.1);
    g.add(col);
  }

  return g;
}
