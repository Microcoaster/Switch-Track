// MicroCoaster (Legacy) - ONE BOGIE (wheel carrier), both rails.  Units mm.  +X travel, +Y left, +Z up.
// Rails: tubes along X, centres y = +/-9.5, z = 0, radius 1.6.  Tub floor underside at z = 6.3 (wagon.js).
//
// WHEEL ORIENTATION - conclusion from the photos (bogie_gros_plan, train_gros_plan_1/2, presentoir, official render):
//  * LOAD WHEEL: polished steel wheel (miniature bearing, 4.6 mm dia, 2.9 mm wide, same family as the two other rollers) standing ON TOP of the rail.
//    Its axle is LATERAL (along Y) so it rolls along X.  The axle is the pin whose round slotted head sits in the
//    boss on the outer "ear" of the saddle.  The upper third of the wheel sticks out of a slot in the saddle roof
//    (rear view: a vertical silver tread band going up to the tub; front view: a ring with a dark centre).
//  * SILVER ROLLER in the caliper window: SIDE-GUIDE wheel, axle VERTICAL (along Z).  The photos show its curved
//    flank as a flat silver band, its top face as a dark ellipse and the shiny axle tip above it, under a V mark in
//    the lintel.  It sits OUTBOARD of the rail at rail height and bears on the outer flank of the tube.
//    (The rejected version laid this cylinder along the track: wrong.  Its axis never points along X.)
//  * UP-STOP WHEEL: third steel wheel UNDER the rail, LATERAL axle, held in the lower jaw of the caliper; its pin
//    head is the small round slotted head at the bottom edge of the caliper face, and the bottom of the wheel is the
//    silver glint seen below the caliper.
// Parts: saddle (roof slab with wheel slot, two legs, arched rail tunnel, raised outer ear with the axle boss),
// caliper (window frame hung outside the rail, proud bar on the lintel, V mark, snap latch, two small cross-head
// screws on its front face, lower jaw passing under the rail), the cross-member (I-section) that runs through the black chassis block (chassis.js).
// There is NO pivot: the photos of the underside show the two clamps rigidly carried by the chassis block; the car
// steers as a whole, pulled by its drawbar.
// The central coupler box seen between the rails in the rear photos belongs to the coupling part, not to this file.
export function build(T) {
  const g = new T.Group();
  g.name = 'bogie';

  // ---------- materials (shared) ----------
  const mBlack = new T.MeshStandardMaterial({ color: 0x222327, metalness: 0, roughness: 0.5 });
  const mCal = new T.MeshStandardMaterial({ color: 0x2b2c31, metalness: 0, roughness: 0.42 });
  const mCalL = new T.MeshStandardMaterial({ color: 0x3b3c42, metalness: 0, roughness: 0.4, side: T.DoubleSide });
  const mSteel = new T.MeshStandardMaterial({ color: 0xf2f4f7, metalness: 0.9, roughness: 0.17, envMapIntensity: 2.1, emissive: 0x8a8d92, emissiveIntensity: 0.14 });
  const mRoller = new T.MeshStandardMaterial({ color: 0xf6f7f9, metalness: 0.9, roughness: 0.15, envMapIntensity: 2.2, emissive: 0x8a8d92, emissiveIntensity: 0.16 });
  const mSteelD = new T.MeshStandardMaterial({ color: 0x8e9197, metalness: 0.9, roughness: 0.35 });
  const mScrew = new T.MeshStandardMaterial({ color: 0x2c2d32, metalness: 0.1, roughness: 0.42 });
  const mHole = new T.MeshStandardMaterial({ color: 0x08080a, metalness: 0, roughness: 0.9, side: T.DoubleSide });

  // ---------- dimensions ----------
  const RY = 9.5, RR = 1.6;                 // rail
  const WR = 2.3, WW = 2.9;                // load wheel radius / width (top at z = 6.2, just under the tub floor)
  const WZ = RR + WR;                       // load-wheel axle height (3.9): the wheel stands on the rail
  const SX0 = -4.2, SX1 = 3.9;              // saddle length
  const SY0 = 6.2, SY1 = 12.7;              // saddle width (roof slab)
  const SZ0 = 2.35, SZ1 = 4.7;              // roof slab
  const AR = 2.2, LEGZ = 0.15;              // rail tunnel radius, bottom of legs
  const EY = 14.3, EZ = 5.3;               // ear outer face, ear top
  const CY0 = 12.45, CYF = 14.55, CY1 = 15.05; // caliper: back, start of face layer, outer face
  const CXA = -4.4, CXB = 4.2, CZT = 2.9, CZB = -4.5;  // caliper outline
  const GX = 0.55, GR = 1.8, GH = 3.0, GZ = -0.45;      // side roller
  const GY = RY + RR + GR;                  // 12.9: tangent to the outer flank of the rail, flank 0.35 behind the caliper face
  const WXA = GX - 2.45, WXB = GX + 2.45, WZA = -2.3, WZB = 1.6;   // window
  const UR = 2.3, UW = 2.6, UZ = -RR - UR;  // up-stop wheel (-3.9), tangent under the rail

  // ---------- helpers ----------
  const add = (parent, geo, mat) => { const m = new T.Mesh(geo, mat); parent.add(m); return m; };
  const mk = (pts, holes) => {
    const s = new T.Shape(pts.map(p => new T.Vector2(p[0], p[1])));
    (holes || []).forEach(h => s.holes.push(new T.Path(h.map(p => new T.Vector2(p[0], p[1])))));
    return s;
  };
  const ext = (shape, len, b, curveSeg) => {
    const bb = Math.min(b || 0, len * 0.45);
    const o = bb > 0
      ? { depth: len - 2 * bb, bevelEnabled: true, bevelThickness: bb, bevelSize: bb, bevelOffset: -bb, bevelSegments: 1, curveSegments: curveSeg || 8 }
      : { depth: len, bevelEnabled: false, curveSegments: curveSeg || 8 };
    const ge = new T.ExtrudeGeometry(shape, o);
    ge.translate(0, 0, bb);
    return ge;
  };
  // profile [y,z] extruded along X from x0 to x1
  const exX = (pts, x0, x1, b, holes) => {
    const ge = ext(mk(pts, holes), x1 - x0, b);
    ge.applyMatrix4(new T.Matrix4().set(0, 0, 1, x0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1));
    return ge;
  };
  // profile [x,z] extruded along Y from y0 to y1
  const exY = (pts, y0, y1, b, holes) => {
    const sw = a => a.map(p => [p[1], p[0]]);
    const ge = ext(mk(sw(pts), (holes || []).map(sw)), y1 - y0, b);
    ge.applyMatrix4(new T.Matrix4().set(0, 1, 0, 0, 0, 0, 1, y0, 1, 0, 0, 0, 0, 0, 0, 1));
    return ge;
  };
  // profile [x,y] extruded along Z from z0 to z1
  const exZ = (pts, z0, z1, b, holes) => {
    const ge = ext(mk(pts, holes), z1 - z0, b);
    ge.translate(0, 0, z0);
    return ge;
  };
  const arc = (cx, cy, r, a0, a1, n) => {
    const o = [];
    for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; o.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
    return o;
  };
  const rrect = (x0, y0, x1, y1, r, n) => {
    n = n || 3;
    return [].concat(
      arc(x1 - r, y0 + r, r, -Math.PI / 2, 0, n), arc(x1 - r, y1 - r, r, 0, Math.PI / 2, n),
      arc(x0 + r, y1 - r, r, Math.PI / 2, Math.PI, n), arc(x0 + r, y0 + r, r, Math.PI, 1.5 * Math.PI, n));
  };
  const chrect = (x0, y0, x1, y1, c) => [[x0 + c, y0], [x1 - c, y0], [x1, y0 + c], [x1, y1 - c], [x1 - c, y1], [x0 + c, y1], [x0, y1 - c], [x0, y0 + c]];
  // cylinder along axis 'x' | 'y' | 'z' centred at (cx,cy,cz)
  const cyl = (r, len, axis, cx, cy, cz, seg, r2) => {
    const ge = new T.CylinderGeometry(r2 === undefined ? r : r2, r, len, seg || 20);
    if (axis === 'x') ge.rotateZ(-Math.PI / 2);
    if (axis === 'z') ge.rotateX(Math.PI / 2);
    ge.translate(cx, cy, cz);
    return ge;
  };
  // lathe around Y (profile [radius, axial]); axis 'y' keeps it, 'z' turns it upright
  const lathe = (prof, axis, cx, cy, cz, seg) => {
    const ge = new T.LatheGeometry(prof.map(p => new T.Vector2(Math.max(p[0], 0.0001), p[1])), seg || 32);
    if (axis === 'z') ge.rotateX(Math.PI / 2);
    if (axis === 'x') ge.rotateZ(-Math.PI / 2);
    ge.translate(cx, cy, cz);
    return ge;
  };
  // miniature bearing / steel wheel profile: rounded tread edges, recessed shield, inner ring, bore
  const bearingProf = (R, W, bore) => {
    const h = W / 2, e = Math.min(0.38, R * 0.18), p = [];
    p.push([bore, -h]);
    p.push([bore + 0.42, -h]);              // inner ring face
    p.push([bore + 0.42, -h + 0.14]);       // shield recess
    p.push([R - 0.62, -h + 0.14]);
    p.push([R - 0.62, -h]);                 // outer ring face
    p.push([R - e, -h]);
    for (let i = 1; i <= 4; i++) { const a = -Math.PI / 2 + (Math.PI / 2) * i / 4; p.push([R - e + e * Math.cos(a), -h + e + e * Math.sin(a)]); }
    for (let i = 0; i <= 4; i++) { const a = (Math.PI / 2) * i / 4; p.push([R - e + e * Math.cos(a), h - e + e * Math.sin(a)]); }
    p.push([R - 0.62, h]);
    p.push([R - 0.62, h - 0.14]);
    p.push([bore + 0.42, h - 0.14]);
    p.push([bore + 0.42, h]);
    p.push([bore, h]);
    return p;
  };
  // cross-head (Phillips) pan screw head, axis +Y outward, base at y0
  const screwHead = (parent, x, y0, z, R, H, rot) => {
    const prof = [[0, 0], [R, 0], [R, H * 0.45], [R * 0.93, H * 0.75], [R * 0.72, H], [0, H]];
    const grp = new T.Group();
    add(grp, lathe(prof, 'y', 0, 0, 0, 24), mScrew);
    const s1 = new T.BoxGeometry(R * 1.45, 0.16, R * 0.26); s1.translate(0, H - 0.07, 0);
    const s2 = new T.BoxGeometry(R * 0.26, 0.16, R * 1.45); s2.translate(0, H - 0.07, 0);
    add(grp, s1, mHole); add(grp, s2, mHole);
    add(grp, cyl(R * 0.2, 0.18, 'y', 0, H - 0.08, 0, 10), mHole);
    grp.position.set(x, y0, z); grp.rotation.y = rot || 0;
    parent.add(grp);
    return grp;
  };

  // slotted round pin head (dark, as in the photos), axis +Y outward, base at y0
  const slotHead = (parent, x, y0, z, R, H, rot, mat) => {
    const grp = new T.Group();
    add(grp, lathe([[0, 0], [R, 0], [R, H * 0.55], [R * 0.9, H * 0.85], [R * 0.7, H], [0, H]], 'y', 0, 0, 0, 28), mat || mScrew);
    add(grp, new T.BoxGeometry(R * 1.7, 0.14, R * 0.2).translate(0, H - 0.05, 0), mHole);
    grp.position.set(x, y0, z); grp.rotation.y = rot || 0; parent.add(grp); return grp;
  };
  // small steel cross-head screw, axis +X outward, base at x0
  const phillipsX = (parent, x0, y, z, R, H, rot) => {
    const grp = new T.Group();
    add(grp, lathe([[0, 0], [R, 0], [R, H * 0.4], [R * 0.85, H * 0.8], [R * 0.55, H], [0, H]], 'y', 0, 0, 0, 20), mSteel);
    add(grp, new T.BoxGeometry(R * 1.3, 0.12, R * 0.24).translate(0, H - 0.04, 0), mHole);
    add(grp, new T.BoxGeometry(R * 0.24, 0.12, R * 1.3).translate(0, H - 0.04, 0), mHole);
    const piv = new T.Group(); grp.rotation.y = rot || 0; piv.add(grp);
    piv.rotation.z = -Math.PI / 2; piv.position.set(x0, y, z); parent.add(piv); return piv;
  };

  // =====================================================================================
  //  ONE SIDE (built for the +Y rail, then mirrored in Y)
  // =====================================================================================
  const side = new T.Group();

  // ---- 1. saddle roof slab with the load-wheel slot ----
  {
    const out = chrect(SX0, SY0, SX1, SY1, 0.45);
    const slot = rrect(-2.8, RY - WW / 2 - 0.3, 2.8, RY + WW / 2 + 0.3, 0.3, 3);
    add(side, exZ(out, SZ0, SZ1, 0.3, [slot]), mBlack);
    // mould parting line just under the roof slab
    add(side, exZ(chrect(SX0 + 0.08, SY0 + 0.08, SX1 - 0.08, SY1 - 0.08, 0.45), SZ0 - 0.1, SZ0 + 0.05, 0, [rrect(-2.9, RY - 1.9, 2.9, RY + 1.9, 0.3, 2)]), mHole);
  }

  // ---- 2. legs + arched rail tunnel (profile in YZ, along X) ----
  {
    const dy = Math.sqrt(AR * AR - LEGZ * LEGZ);
    const a0 = Math.PI - Math.atan2(LEGZ, dy), a1 = Math.atan2(LEGZ, dy);
    const top = SZ0 + 0.2;
    const full = [[SY0, top], [SY0, LEGZ + 0.4], [SY0 + 0.4, LEGZ]].concat(arc(RY, 0, AR, a0, a1, 18), [[SY1 - 0.4, LEGZ], [SY1, LEGZ + 0.4], [SY1, top]]);
    add(side, exX(full, SX0, -2.9, 0.2), mBlack);
    add(side, exX(full, 2.9, SX1, 0.2), mBlack);
    const YI = RY - WW / 2 - 0.3, YO = RY + WW / 2 + 0.3;   // cheeks with 0.3 mm clearance either side of the wheel
    const aI = Math.acos((YI - RY) / AR), aO = Math.acos((YO - RY) / AR);
    add(side, exX([[SY0, top], [SY0, LEGZ + 0.4], [SY0 + 0.4, LEGZ]].concat(arc(RY, 0, AR, a0, aI, 8), [[YI, top]]), -3.0, 3.0, 0), mBlack);
    add(side, exX([[YO, top]].concat(arc(RY, 0, AR, aO, a1, 8), [[SY1 - 0.4, LEGZ], [SY1, LEGZ + 0.4], [SY1, top]]), -3.0, 3.0, 0), mBlack);
    // foot flange along the inner leg + ejector witness marks on both end faces
    add(side, exX(chrect(SY0 - 0.35, LEGZ, SY0 + 0.5, LEGZ + 0.75, 0.15), SX0 + 0.5, SX1 - 0.5, 0.1), mBlack);
    [[SX0 - 0.005, Math.PI / 2], [SX1 + 0.005, Math.PI / 2]].forEach(e => {
      const ej = new T.TorusGeometry(0.4, 0.04, 6, 20); ej.rotateY(e[1]); ej.translate(e[0], SY0 + 1.0, 3.55);
      add(side, ej, mHole);
    });
  }

  // ---- 3. outer ear of the saddle: raised block carrying the axle boss (reaches the tub) ----
  {
    const ear = [[-1.95, 2.45], [3.55, 2.45], [3.55, EZ - 0.75], [2.8, EZ], [-1.3, EZ], [-1.95, EZ - 0.65]];
    add(side, exY(ear, SY1 - 0.4, EY, 0.28), mBlack);
    // lower shoulder behind the ear (rear), stepped
    add(side, exY([[SX0 + 0.3, 2.6], [-1.9, 2.6], [-1.9, SZ1 + 0.25], [SX0 + 0.75, SZ1 + 0.25], [SX0 + 0.3, SZ1 - 0.2]], SY1 - 0.4, EY - 0.75, 0.2), mBlack);
    // round boss + dark slotted axle head
    add(side, lathe([[0, 0], [1.32, 0], [1.32, 0.3], [1.18, 0.48], [0, 0.48]], 'y', 0, EY - 0.02, WZ, 30), mBlack);
    slotHead(side, 0, EY + 0.44, WZ, 1.08, 0.42, Math.PI / 2 - 0.12);
    // small steel pin on the front upper corner of the ear (bright dot in the photos)
    add(side, cyl(0.27, 0.5, 'y', 3.0, EY - 0.05, 4.55, 10), mSteel);
    add(side, new T.SphereGeometry(0.27, 10, 8).translate(3.0, EY + 0.2, 4.55), mSteel);
    // seam between ear and caliper top
    add(side, exY(chrect(-1.9, CZT - 0.02, 3.5, CZT + 0.1, 0.02), SY1, EY - 0.04, 0), mHole);
  }

  // ---- 4. load wheel (LATERAL axle) ----
  {
    add(side, lathe(bearingProf(WR, WW, 0.7), 'y', 0, RY, WZ, 48), mSteel);
    add(side, cyl(0.7, EY - SY0 + 0.3, 'y', 0, (SY0 + EY) / 2, WZ, 14), mSteelD);
    add(side, cyl(1.0, 0.26, 'y', 0, RY - WW / 2 - 0.14, WZ, 16), mSteelD);
    add(side, cyl(1.0, 0.26, 'y', 0, RY + WW / 2 + 0.14, WZ, 16), mSteelD);
    // inner boss + riveted end of the axle
    add(side, lathe([[0, -0.5], [1.15, -0.5], [1.35, -0.3], [1.35, 0], [0, 0]], 'y', 0, SY0 + 0.03, WZ - 0.25, 24), mBlack);
    add(side, lathe([[0, -0.3], [0.45, -0.3], [0.62, -0.12], [0.62, 0], [0, 0]], 'y', 0, SY0 - 0.45, WZ, 14), mSteelD);
  }

  // ---- 5. caliper: window frame hung outside the rail (profile in XZ, along Y) ----
  {
    const out = [[CXA + 1.05, CZT], [CXB - 0.35, CZT], [CXB, CZT - 0.35], [CXB, CZB + 0.75], [CXB - 0.7, CZB], [CXA + 0.5, CZB], [CXA, CZB + 0.5], [CXA, CZT - 1.15]];
    const win = rrect(WXA, WZA, WXB, WZB, 0.38, 3);
    add(side, exY(out, CY0, CYF + 0.02, 0.15, [win]), mCal);
    // face layer with the V mark (inverted pyramid recess) in the lintel
    const tri = [[GX - 1.8, CZT - 0.16], [GX - 0.1, CZT - 0.16], [GX - 0.95, WZB + 0.14]];
    const face = new T.ExtrudeGeometry(mk(out.map(p => [p[1], p[0]]), [win.map(p => [p[1], p[0]]), tri.map(p => [p[1], p[0]])]),
      { depth: CY1 - CYF - 0.3, bevelEnabled: true, bevelThickness: 0.3, bevelSize: 0.3, bevelOffset: -0.3, bevelSegments: 1, curveSegments: 8 });
    face.applyMatrix4(new T.Matrix4().set(0, 1, 0, 0, 0, 0, 1, CYF, 1, 0, 0, 0, 0, 0, 0, 1));
    add(side, face, mCal);
    {
      const d = CYF + 0.02, f = CY1 - 0.02, c = [GX - 0.95, d + 0.0, CZT - 0.6];
      const v = [];
      const P = tri.map(p => [p[0], f, p[1]]);
      for (let i = 0; i < 3; i++) { const a = P[i], b = P[(i + 1) % 3]; v.push(...a, ...b, ...c); }
      const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.Float32BufferAttribute(v, 3)); pg.computeVertexNormals();
      const pm = add(side, pg, mCalL);
      pm.name = 'vmark';
    }
    // proud bar on the front half of the lintel (the glittering block right of the V mark)
    add(side, exY([[GX + 0.05, WZB + 0.28], [CXB + 0.12, WZB + 0.28], [CXB + 0.12, CZT - 0.2], [CXB - 0.25, CZT + 0.12], [GX + 0.05, CZT + 0.12]], CY0 + 0.4, CY1 + 0.42, 0.14), mCal);
    // rear pillar: raised chamfered pad + latch slot (snap fit of the caliper on the saddle)
    add(side, exY([[CXA + 0.45, CZB + 1.3], [WXA - 0.45, CZB + 1.3], [WXA - 0.45, 0.9], [CXA + 1.25, 0.9], [CXA + 0.45, 0.1]], CY1 - 0.1, CY1 + 0.16, 0.12), mCal);
    add(side, new T.BoxGeometry(0.16, 0.1, 2.3).translate(CXA + 1.3, CY1 + 0.14, -1.7), mHole);
    // snap latch on the rear end face: tongue with a hook
    add(side, exY([[CXA - 0.38, -2.4], [CXA + 0.05, -2.4], [CXA + 0.05, 1.3], [CXA - 0.12, 1.3], [CXA - 0.65, 0.55], [CXA - 0.65, 0.2], [CXA - 0.38, 0.0]], 13.05, 14.45, 0.06), mCal);
    // sill: step line and bottom lip
    add(side, exY(chrect(WXA - 0.1, WZA - 1.05, WXB + 0.1, WZA - 0.5, 0.12), CY1 - 0.1, CY1 + 0.12, 0.1), mCal);
    // retaining lugs either side of the window (keep the roller in)
    add(side, exY([[WXA - 0.05, GZ - 0.6], [WXA + 0.3, GZ - 0.32], [WXA + 0.3, GZ + 0.32], [WXA - 0.05, GZ + 0.6]], CY1 - 0.8, CY1 - 0.15, 0.06), mCal);
    add(side, exY([[WXB + 0.05, GZ - 0.6], [WXB - 0.3, GZ - 0.32], [WXB - 0.3, GZ + 0.32], [WXB + 0.05, GZ + 0.6]], CY1 - 0.8, CY1 - 0.15, 0.06), mCal);
    // thicker stepped cheeks behind the frame (toward the rail)
    add(side, exY(chrect(CXA + 0.25, CZB + 0.2, WXA - 0.3, CZT - 1.2, 0.25), CY0 - 0.55, CY0 + 0.3, 0.15), mCal);
    add(side, exY(chrect(WXB + 0.3, CZB + 0.2, CXB - 0.2, CZT - 0.5, 0.25), CY0 - 0.55, CY0 + 0.3, 0.15), mCal);
    // back web under the roller (closes the frame behind the sill)
    add(side, exY(chrect(WXA - 0.4, CZB + 0.2, WXB + 0.4, WZA + 0.1, 0.1), CY0 - 0.5, CY0 + 0.3, 0), mCal);
    // two small steel cross-head screws on the FRONT end face of the caliper (presentoir / official render)
    phillipsX(side, CXB - 0.02, 13.75, 1.75, 0.55, 0.32, 0.4);
    phillipsX(side, CXB - 0.02, 13.75, -3.05, 0.55, 0.32, 1.0);
    // bottom pin head (axle of the up-stop wheel), straddling the bottom edge of the face
    add(side, lathe([[0, 0], [1.08, 0], [1.08, 0.1], [0.98, 0.18], [0, 0.18]], 'y', GX - 0.45, CY1 - 0.04, UZ - 0.15, 22), mCal);
    slotHead(side, GX - 0.45, CY1 + 0.14, UZ - 0.15, 0.86, 0.28, Math.PI / 2 + 0.25, mCal);
  }

  // ---- 6. side-guide roller: VERTICAL axle ----
  {
    const h = GH / 2, c = 0.2;
    add(side, lathe([[0.45, -h + 0.1], [0.95, -h + 0.1], [0.95, -h], [GR - c, -h], [GR, -h + c], [GR, h - c], [GR - c, h], [0.95, h], [0.95, h - 0.1], [0.45, h - 0.1]], 'z', GX, GY, GZ, 48), mRoller);
    add(side, cyl(0.45, WZB - WZA + 1.4, 'z', GX, GY, (WZA + WZB) / 2, 12), mSteel);                 // axle pin through lintel and sill
    add(side, lathe([[0, 0], [0.62, 0], [0.62, 0.12], [0.45, 0.3], [0, 0.36]], 'z', GX, GY, GZ + h, 16), mSteel);    // axle shoulder + domed tip
    add(side, new T.SphereGeometry(0.42, 12, 8).translate(GX, GY + 0.75, WZB - 0.3), mSteel);          // bright tip seen under the V mark
    add(side, cyl(0.8, 0.18, 'z', GX, GY, GZ - h - 0.09, 14), mSteelD);
  }

  // ---- 7. lower jaw under the rail + up-stop wheel (LATERAL axle) ----
  {
    const jx0 = -3.55, jx1 = 3.45, jy0 = 7.55, jy1 = CY1 - 0.25, jz0 = -5.45, jz1 = -2.75;
    const hole = rrect(-2.75, RY - UW / 2 - 0.3, 2.75, RY + UW / 2 + 0.3, 0.3, 3);
    add(side, exZ(chrect(jx0, jy0, jx1, CY0 + 0.3, 0.5), jz0, jz1, 0.28, [hole]), mCal);
    // base flange under the frame, a little longer toward the rear (the ledge seen left of the caliper)
    add(side, exZ(chrect(jx0 - 0.35, CY0 - 0.6, jx1 + 0.2, jy1, 0.4), jz0, CZB + 0.25, 0.22), mCal);
    add(side, lathe(bearingProf(UR, UW, 0.55), 'y', 0, RY, UZ, 44), mSteel);
    add(side, cyl(0.55, CY1 - jy0 + 0.2, 'y', 0, (jy0 + CY1) / 2 - 0.1, UZ, 12), mSteelD);
    add(side, lathe([[0, -0.3], [0.55, -0.3], [0.8, -0.12], [0.8, 0], [0, 0]], 'y', 0, jy0 - 0.3, UZ, 14), mSteelD);   // riveted inner end
    // up-stop friction pad lip facing the rail on the rear of the jaw
    add(side, exX(chrect(RY - 1.2, jz1 - 0.05, RY + 1.2, jz1 + 0.35, 0.12), jx0 + 0.15, -2.95, 0.08), mCal);
    add(side, exX(chrect(RY - 1.2, jz1 - 0.05, RY + 1.2, jz1 + 0.35, 0.12), 2.95, jx1 - 0.15, 0.08), mCal);
  }

  g.add(side);
  const side2 = side.clone(true);
  side2.scale.y = -1;
  g.add(side2);

  // =====================================================================================
  //  CENTRE: cross-member (rigid, it runs through the chassis block)
  // =====================================================================================
  {
    const I = [[-1.9, 1.5], [1.9, 1.5], [1.9, 2.15], [0.55, 2.4], [0.55, 3.75], [1.9, 4.0], [1.9, 4.6], [-1.9, 4.6], [-1.9, 4.0], [-0.55, 3.75], [-0.55, 2.4], [-1.9, 2.15]];
    add(g, exY(I, -SY0 - 0.1, SY0 + 0.1, 0), mBlack);
    [-5.2, -4.0, 4.0, 5.2].forEach(y => add(g, exY(chrect(-1.75, 1.7, 1.75, 4.4, 0.15), y - 0.2, y + 0.2, 0), mBlack));
    const gus = (sx, sy) => exZ([[sx * 1.7, sy * 3.1], [sx * 1.7, sy * (SY0 + 0.05)], [sx > 0 ? SX1 - 0.4 : SX0 + 0.4, sy * (SY0 + 0.05)]], 2.6, 3.5, 0.12);
    add(g, gus(1, 1), mBlack); add(g, gus(1, -1), mBlack); add(g, gus(-1, 1), mBlack); add(g, gus(-1, -1), mBlack);
  }

  return g;
}
