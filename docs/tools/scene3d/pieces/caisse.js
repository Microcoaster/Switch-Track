// MicroCoaster Legacy - car TUB (caisse), warm-white body tray, without seats / bogies / nose.
// Units mm. +X = travel direction (front), +Y = left, +Z = up. z=0 = top of the floor where seats stand.
export function build(T) {
  const g = new T.Group();
  g.name = 'caisse';

  // ---------- materials (shared) ----------
  const mBody = new T.MeshStandardMaterial({ color: '#F4F2EC', roughness: 0.58, metalness: 0 });
  const mDark = new T.MeshStandardMaterial({ color: '#1C1D20', roughness: 0.8, metalness: 0 });

  // ---------- main dimensions ----------
  const L = 19.5;      // half length (39 mm)
  const W = 13.5;      // half width (27 mm)
  const CR = 2.2;      // rear corner facet
  const CF = 3.0;      // front corner facet (bigger)
  const TW = 1.8;      // rim / wall thickness
  const ZB = -2.0;     // underside of the deck plate
  const HR = 1.2;      // ledge (low rim) height above floor
  const HB = 3.0;      // top of the raised side blocks
  const HC = 3.4;      // front wall height at the corners (bottom of its top chamfers)
  const HT = 6.9;      // top of the tall front wall (centre)
  const K = 0.4142;    // tan(22.5 deg) for 45 deg facet offsets

  // ---------- helpers ----------
  const add = (geo, mat) => { const m = new T.Mesh(geo, mat || mBody); g.add(m); return m; };
  const shapeOf = (pts) => {
    const s = new T.Shape();
    pts.forEach((p, i) => (i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1])));
    s.closePath();
    return s;
  };
  // extrusion that keeps the drawn outline exactly and spans z in [0, depth]
  const ext = (shape, depth, bev) => {
    const b = bev || 0;
    const geo = new T.ExtrudeGeometry(shape, {
      depth: depth - 2 * b, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b,
      bevelOffset: -b, bevelSegments: 2, curveSegments: 16, steps: 1
    });
    geo.translate(0, 0, b);
    return geo;
  };
  // plan polygon (x,y) extruded vertically from z0 to z1
  const plan = (pts, z0, z1, bev) => { const geo = ext(shapeOf(pts), z1 - z0, bev); geo.translate(0, 0, z0); return geo; };
  // side profile (x,z) extruded along Y from y0 to y1
  const profXZ = (pts, y0, y1, bev) => {
    const geo = ext(shapeOf(pts), y1 - y0, bev);
    geo.rotateX(Math.PI / 2);          // (x,y,z) -> (x,-z,y)
    geo.translate(0, y1, 0);
    return geo;
  };
  // cross profile (y,z) extruded along X from x0 to x1
  const mYZ = new T.Matrix4().makeBasis(new T.Vector3(0, 1, 0), new T.Vector3(0, 0, 1), new T.Vector3(1, 0, 0));
  const profYZ = (pts, x0, x1, bev) => {
    const geo = ext(shapeOf(pts), x1 - x0, bev);
    geo.applyMatrix4(mYZ);
    geo.translate(x0, 0, 0);
    return geo;
  };
  const box = (x0, x1, y0, y1, z0, z1) => {
    const geo = new T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0);
    geo.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    return geo;
  };
  // vertical-axis ring boss, hanging from zTop down to zBot, chamfered lower edge
  const boss = (x, y, rOut, rIn, zTop, zBot, ch) => {
    const pts = [
      new T.Vector2(rIn, zTop), new T.Vector2(rIn, zBot + ch * 0.6), new T.Vector2(rIn + ch * 0.6, zBot),
      new T.Vector2(rOut - ch, zBot), new T.Vector2(rOut, zBot + ch), new T.Vector2(rOut, zTop)
    ];
    const geo = new T.LatheGeometry(pts, 28);
    geo.rotateX(Math.PI / 2);
    geo.translate(x, y, 0);
    return geo;
  };

  // ---------- 1. deck plate (floor) with faceted corners ----------
  const outline = [
    [-L + CR, -W], [L - CF, -W], [L, -W + CF], [L, W - CF],
    [L - CF, W], [-L + CR, W], [-L, W - CR], [-L, -W + CR]
  ];
  const SI = 0.45;      // the lower plate is slightly inset under the upper body (belt line)
  const slab = [
    [-L + CR, -W + SI], [L - CF, -W + SI], [L - SI, -W + CF], [L - SI, W - CF],
    [L - CF, W - SI], [-L + CR, W - SI], [-L + SI, W - CR], [-L + SI, -W + CR]
  ];
  add(plan(slab, ZB, 0, 0.3));

  // ---------- 2. rear low rim, wrapping the two rear corner facets ----------
  const xr = -L + CR + 1.2;
  const rearStrip = [
    [xr, -W], [xr, -W + TW], [-L + CR + K * TW, -W + TW], [-L + TW, -W + CR + K * TW],
    [-L + TW, W - CR - K * TW], [-L + CR + K * TW, W - TW], [xr, W - TW], [xr, W],
    [-L + CR, W], [-L, W - CR], [-L, -W + CR], [-L + CR, -W]
  ];
  add(plan(rearStrip, -1.0, HR, 0.18));
  // rear corner posts (slightly proud of the ledge, as on the photos)
  for (const s of [1, -1]) {
    const post = [
      [-L + CR, s * W], [-L, s * (W - CR)], [-L + TW, s * (W - CR - K * TW)], [-L + CR + K * TW, s * (W - TW)]
    ];
    add(plan(s > 0 ? post.slice().reverse() : post, HR - 0.3, HR + 0.45, 0.15));
  }

  // ---------- 3. tall front wall, wrapping the two front corner facets ----------
  const xf = L - CF - 1.0;
  const frontStrip = [
    [xf, -W], [L - CF, -W], [L, -W + CF], [L, W - CF], [L - CF, W], [xf, W],
    [xf, W - TW], [L - CF - K * TW, W - TW], [L - TW, W - CF - K * TW],
    [L - TW, -W + CF + K * TW], [L - CF - K * TW, -W + TW], [xf, -W + TW]
  ];
  add(plan(frontStrip, -1.0, HC, 0.22));
  // upper part: flat-topped centre slab ...
  add(profYZ([[-(W - CF), HC - 0.4], [W - CF, HC - 0.4], [W - CF, HT], [-(W - CF), HT]], L - TW, L, 0.22));
  // ... and the two corner facets whose top edge slopes from HT down to HC (chamfered top corners of the headboard)
  {
    const Lf = CF * Math.SQRT2, q = Math.SQRT1_2;
    for (const s of [1, -1]) {
      const pts = s > 0 ? [[0, HC - 0.4], [Lf, HC - 0.4], [Lf, HC], [0, HT]] : [[0, HC - 0.4], [Lf, HC - 0.4], [Lf, HT], [0, HC]];
      const geo = ext(shapeOf(pts), TW, 0.22);
      const d = s > 0 ? new T.Vector3(-q, q, 0) : new T.Vector3(q, q, 0);
      const n = new T.Vector3(q, s * q, 0);
      const o = s > 0 ? new T.Vector3(L, W - CF, 0) : new T.Vector3(L - CF, -W, 0);
      o.addScaledVector(n, -TW);
      geo.applyMatrix4(new T.Matrix4().makeBasis(d, new T.Vector3(0, 0, 1), n).setPosition(o));
      add(geo);
    }
  }
  // inner foot fillet of the front wall (thicker base)
  add(profYZ([[-W + CF + 0.6, 0], [W - CF - 0.6, 0], [W - CF - 1.2, 1.1], [-W + CF + 1.2, 1.1]], L - TW - 0.9, L - TW + 0.2, 0.12));
  // inner reinforcing pad + four triangular gussets on the rear face of the wall
  add(profYZ([[-8.2, 1.0], [8.2, 1.0], [8.2, 5.4], [7.4, 6.1], [-7.4, 6.1], [-8.2, 5.4]], L - TW - 0.3, L - TW + 0.1, 0.12));
  for (const y of [-9.4, -1.6, 1.6, 9.4]) add(profXZ([[L - TW - 1.5, 0], [L - TW + 0.1, 0], [L - TW + 0.1, 4.6], [L - TW - 0.35, 4.6]], y - 0.35, y + 0.35, 0.08));
  // outer face: shallow framed panel with two ejector marks
  add(profYZ([[-8.6, 0.9], [8.6, 0.9], [8.6, 5.2], [7.7, 6.2], [-7.7, 6.2], [-8.6, 5.2]], L - 0.05, L + 0.22, 0.1));
  for (const y of [-5.2, 5.2]) { const c = new T.CylinderGeometry(0.5, 0.5, 0.12, 16); c.rotateZ(Math.PI / 2); c.translate(L + 0.26, y, 3.6); add(c); }
  // central coupling notch block under the front wall
  add(profYZ([[-3.0, ZB + 0.1], [3.0, ZB + 0.1], [2.4, 0.6], [-2.4, 0.6]], L - 0.1, L + 0.4, 0.12));

  // ---------- 4. side rims: ledge + two raised trapezoid blocks + mid notch + ramp to the front wall ----------
  const sideTop = [
    [xr - 0.4, -1.0],
    [xf + 0.4, -1.0],
    [xf + 0.4, HC],
    [15.0, HC],            // top of the short cheek ramp
    [13.9, HR],            // foot of ramp
    [9.7, HR],
    [8.9, HB],             // block B (beside the front seat)
    [3.3, HB],
    [2.5, HR],
    [1.9, HR],
    [1.5, 0.55],           // mid notch
    [-3.5, 0.55],
    [-3.9, HR],
    [-5.0, HR],
    [-6.1, HB],            // block A (beside the rear seat)
    [-13.9, HB],
    [-14.6, HR],
    [xr - 0.4, HR]
  ];
  add(profXZ(sideTop, W - TW, W, 0.2));
  add(profXZ(sideTop, -W, -W + TW, 0.2));

  // inner sloped gussets of the raised blocks (they lean onto the floor)
  for (const s of [1, -1]) {
    for (const [x0, x1] of [[-13.7, -6.4], [3.6, 8.7]]) {
      const yo = s * (W - TW + 0.1), yi = s * (W - TW - 0.75);
      const pts = s > 0
        ? [[yi, 0], [yo, 0], [yo, HB - 0.08]]
        : [[yo, 0], [yi, 0], [yo, HB - 0.08]];
      add(profYZ(pts, x0, x1, 0.08));
    }
  }

  // ---------- 5. stepped side skirts under the ledge ----------
  // rear skirt kept shallow: it must clear the load wheel (top at z = 6.2 in the car frame) and let its steel crescent show
  const skirtRear = [[-17.6, -0.9], [-10.4, -0.9], [-10.4, -1.7], [-10.9, -2.05], [-17.1, -2.05], [-17.6, -1.7]];
  const skirtFront = [[3.0, -1.0], [L - CF, -1.0], [L - CF, -4.7], [5.3, -4.7], [3.0, -2.4]];
  for (const s of [1, -1]) {
    const SK = 0.8;   // skirts are set back from the belt line (stepped side panel)
    const y0 = s > 0 ? W - SK - 1.4 : -W + SK, y1 = s > 0 ? W - SK : -W + SK + 1.4;
    add(profXZ(skirtRear, y0, y1, 0.22));
    // the deep front panel is flush with the belt (only a seam shows), unlike the recessed rear skirt
    add(profXZ(skirtFront, s > 0 ? W - 1.5 : -W, s > 0 ? W : -W + 1.5, 0.22));
    // front corner facet of the skirt (follows the 45 deg corner down to the wall)
    const fc = [[L - CF - 0.1, s * W], [L, s * (W - CF - 0.1)], [L - 1.5, s * (W - CF - 0.1 - K * 1.5)], [L - CF - 0.1 - K * 1.5, s * (W - 1.5)]];
    add(plan(s > 0 ? fc : fc.slice().reverse(), -4.7, -1.0, 0.2));
    // small stiffening webs inside the skirts
    for (const x of [-17.0, 8, 13]) {
      add(box(x - 0.35, x + 0.35, s > 0 ? W - 3.0 : -W + 1.2, s > 0 ? W - 1.2 : -W + 3.0, x > 0 ? -3.2 : -2.8, ZB + 0.1));
    }
    // moulding pips on the skirt faces
    for (const [x, z] of [[-14.5, -1.45], [10.5, -3.4]]) {
      const pip = new T.CylinderGeometry(0.42, 0.42, 0.3, 14);
      pip.translate(0, 0, 0);
      const m = add(pip);
      m.position.set(x, s * (W - (x > 0 ? 0 : SK) + 0.05), z);
    }
  }

  // ---------- 6. interior: seat plinths, spine and cross rib ----------
  const PX = 9, PY = 10, PH = 0.85;
  const SXS = [-11.5, 6.5];   // seat rows (same values in wagon.js): rear row against the rear rim, foot well in front
  const plinthShape = (() => {
    const hx = PX / 2, hy = PY / 2, c = 0.8;
    const s = shapeOf([[-hx + c, -hy], [hx - c, -hy], [hx, -hy + c], [hx, hy - c], [hx - c, hy], [-hx + c, hy], [-hx, hy - c], [-hx, -hy + c]]);
    // two peg sockets and one keyed slot for the seat
    for (const yy of [-2.6, 2.6]) {
      const h = new T.Path(); h.absarc(1.4, yy, 0.75, 0, Math.PI * 2, true); s.holes.push(h);
    }
    const sl = new T.Path();
    sl.moveTo(-3.3, -1.7); sl.lineTo(-3.3, 1.7); sl.lineTo(-2.2, 1.7); sl.lineTo(-2.2, -1.7); sl.closePath();
    s.holes.push(sl);
    return s;
  })();
  const plinthGeo = ext(plinthShape, PH, 0.14);
  // raised locating lip at the back of each plinth + front toe step
  const lipGeo = box(-PX / 2, -PX / 2 + 0.9, -PY / 2 + 0.9, PY / 2 - 0.9, PH - 0.3, PH - 0.02);   // flush: the seat stands ON the plinth
  const toeGeo = (() => {
    const geo = ext(shapeOf([[0, 0], [1.5, 0], [0, 0.6]]), PY - 2.4, 0.06);
    geo.rotateX(Math.PI / 2); geo.translate(PX / 2 - 0.05, (PY - 2.4) / 2, 0);
    return geo;
  })();
  for (const sx of SXS) {
    for (const sy of [6.3, -6.3]) {
      for (const geo of [plinthGeo, lipGeo, toeGeo]) {
        const m = add(geo);
        m.position.set(sx, sy, 0);
      }
    }
  }
  // central spine between left and right seats
  add(profYZ([[-0.75, 0], [0.75, 0], [0.5, 0.75], [-0.5, 0.75]], -L + TW - 0.1, L - TW + 0.1, 0.08));
  // cross rib between the two rows
  add(profXZ([[-3.15, 0], [-1.75, 0], [-2.0, 0.75], [-2.9, 0.75]], -W + TW - 0.1, W - TW + 0.1, 0.08));
  // floor drain / ejector dimples in the foot wells (dark, flush)
  for (const [x, y] of [[-4.7, 6.3], [-4.7, -6.3], [13.6, 6.3], [13.6, -6.3]]) {
    const d = new T.CircleGeometry(0.55, 16);
    const m = add(d, mDark);
    m.position.set(x, y, 0.02);
  }

  // ---------- 7. rear face: hinge lugs with pips under each seat ----------
  for (const sy of [6.3, -6.3]) {
    const lug = [[-1.7, -0.45], [1.7, -0.45], [1.7, -1.6], [1.2, -2.15], [-1.2, -2.15], [-1.7, -1.6]];
    const m = add(profYZ(lug, -L - 0.4, -L + 0.2, 0.12));
    m.position.y = sy;
    const pip = new T.CylinderGeometry(0.5, 0.5, 0.35, 16);
    pip.rotateZ(Math.PI / 2);
    const p = add(pip);
    p.position.set(-L - 0.5, sy, -1.3);
  }

  // ---------- 8. underside: central hull, ribs, bogie pivot bosses ----------
  // (no white keel / pivot bosses: the black chassis block of chassis.js is screwed here, as on the photos)
  // longitudinal ribs, interrupted above the load wheels
  for (const y of [-9.2, 9.2]) add(box(-9.0, 16, y - 0.4, y + 0.4, -2.9, ZB + 0.1));
  // cross ribs
  for (const x of [-17.3, -8.5, 0.3, 9, 15.5]) add(box(x - 0.4, x + 0.4, -W + 1.2, W - 1.2, -2.8, ZB + 0.1));
  // seat screw posts (one under each seat) with dark screw recesses
  for (const sx of [SXS[1]]) for (const sy of [6.3, -6.3]) {
    add(boss(sx + 0.6, sy + Math.sign(sy) * 1.2, 1.35, 0.6, ZB + 0.05, ZB - 1.2, 0.2));
    const d = new T.CircleGeometry(0.6, 14); d.rotateX(Math.PI);
    const m = add(d, mDark); m.position.set(sx + 0.6, sy + Math.sign(sy) * 1.2, ZB - 0.5);
  }
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}
