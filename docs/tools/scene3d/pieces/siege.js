// MicroCoaster (Legacy) - ONE SEAT + its over-the-shoulder restraint (final, merged from attempts a/b/c).
// Units: mm. +X = travel direction (seat faces +X), +Y = left, +Z = up.
// Origin = centre of the seat footprint on the tub floor (z = 0).
// Sub-groups: 'coque' (warm-white shell), 'garnissage' (tan padding insert), 'harnais' (black restraint, axle along Y at x=AX, z=AZ).
export function build(T) {
  const g = new T.Group();
  g.name = 'siege';
  const gShell = new T.Group(); gShell.name = 'coque'; g.add(gShell);
  const gPad = new T.Group(); gPad.name = 'garnissage'; g.add(gPad);
  const gWire = new T.Group(); gWire.name = 'harnais'; g.add(gWire);

  // ---------- shared materials ----------
  const mWhite = new T.MeshStandardMaterial({ color: '#F4F2EC', metalness: 0, roughness: 0.55 });
  const mGroove = new T.MeshStandardMaterial({ color: '#DDD9CE', metalness: 0, roughness: 0.75 });
  const mTan = new T.MeshStandardMaterial({ color: '#C49559', metalness: 0, roughness: 0.6 });
  const mWire = new T.MeshStandardMaterial({ color: '#26272B', metalness: 0, roughness: 0.4 });
  const mDark = new T.MeshStandardMaterial({ color: '#141518', metalness: 0, roughness: 0.9 });

  // ---------- helpers ----------
  const add = (grp, geo, mat, name) => { const m = new T.Mesh(geo, mat); if (name) m.name = name; grp.add(m); return m; };
  const V = (x, y, z) => new T.Vector3(x, y, z);

  // Extrude a 2D outline to a total thickness, rounded edges, outline not enlarged by the bevel.
  // axis 'y': outline in (x,z) centred on y=c0.  axis 'x': outline in (y,z) centred on x=c0.
  function ext(shape, thick, bevel, axis, c0, segs, curveSegs) {
    const b = Math.min(bevel, thick * 0.49);
    const geo = new T.ExtrudeGeometry(shape, {
      depth: thick - 2 * b, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b,
      bevelSegments: segs || 2, curveSegments: curveSegs || 8, steps: 1
    });
    geo.translate(0, 0, b - thick / 2);
    if (axis === 'y') { geo.rotateX(Math.PI / 2); geo.translate(0, c0, 0); }
    else {
      geo.applyMatrix4(new T.Matrix4().makeBasis(V(0, 1, 0), V(0, 0, 1), V(1, 0, 0)));
      geo.translate(c0, 0, 0);
    }
    return geo;
  }
  function rrect(a0, b0, a1, b1, r) {
    const s = new T.Shape();
    s.moveTo(a0 + r, b0); s.lineTo(a1 - r, b0); s.quadraticCurveTo(a1, b0, a1, b0 + r);
    s.lineTo(a1, b1 - r); s.quadraticCurveTo(a1, b1, a1 - r, b1);
    s.lineTo(a0 + r, b1); s.quadraticCurveTo(a0, b1, a0, b1 - r);
    s.lineTo(a0, b0 + r); s.quadraticCurveTo(a0, b0, a0 + r, b0);
    return s;
  }
  function block(grp, x0, x1, y0, y1, z0, z1, r, mat, name) {
    const s = rrect(y0, z0, y1, z1, Math.min(r * 1.2, (y1 - y0) * 0.45, (z1 - z0) * 0.45));
    return add(grp, ext(s, x1 - x0, r, 'x', (x0 + x1) / 2), mat, name);
  }
  function poly(pts) { const s = new T.Shape(); s.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) s.lineTo(pts[i][0], pts[i][1]); s.closePath(); return s; }
  // Loft of stacked super-elliptic sections {z, x0 (rear), x1 (front), hw (half width), e (squareness)}.
  function loft(secs, n) {
    const pos = [], idx = [];
    for (const s of secs) {
      const cx = (s.x0 + s.x1) / 2, a = (s.x1 - s.x0) / 2, e = s.e || 4;
      for (let i = 0; i < n; i++) {
        const t = (i / n) * Math.PI * 2, c = Math.cos(t), si = Math.sin(t);
        pos.push(cx + a * Math.sign(c) * Math.pow(Math.abs(c), 2 / e), s.hw * Math.sign(si) * Math.pow(Math.abs(si), 2 / e), s.z);
      }
    }
    for (let k = 0; k < secs.length - 1; k++) for (let i = 0; i < n; i++) {
      const a = k * n + i, b = k * n + (i + 1) % n, c = a + n, d = b + n;
      idx.push(a, b, d, a, d, c);
    }
    const s0 = secs[0], s1 = secs[secs.length - 1];
    const i0 = pos.length / 3; pos.push((s0.x0 + s0.x1) / 2, 0, s0.z);
    const i1 = i0 + 1; pos.push((s1.x0 + s1.x1) / 2, 0, s1.z);
    const top = (secs.length - 1) * n;
    for (let i = 0; i < n; i++) { idx.push(i0, (i + 1) % n, i); idx.push(i1, top + i, top + (i + 1) % n); }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx); geo.computeVertexNormals();
    return geo;
  }
  function tube(grp, pts, r, mat, name, segs) {
    const c = new T.CatmullRomCurve3(pts, false, 'centripetal');
    return add(grp, new T.TubeGeometry(c, segs || Math.max(12, pts.length * 7), r, 8, false), mat, name);
  }
  // tube along a polyline with filleted corners (bent-wire look)
  function wire(grp, pts, rads, r, mat, name) {
    const path = new T.CurvePath();
    let prev = pts[0].clone();
    for (let i = 1; i < pts.length - 1; i++) {
      const p = pts[i], a = pts[i - 1], b = pts[i + 1];
      const f = Math.min(rads[i - 1], p.distanceTo(a) * 0.48, p.distanceTo(b) * 0.48);
      const p1 = p.clone().add(a.clone().sub(p).setLength(f)), p2 = p.clone().add(b.clone().sub(p).setLength(f));
      path.add(new T.LineCurve3(prev, p1));
      path.add(new T.QuadraticBezierCurve3(p1, p.clone(), p2));
      prev = p2;
    }
    path.add(new T.LineCurve3(prev, pts[pts.length - 1].clone()));
    return add(grp, new T.TubeGeometry(path, pts.length * 12, r, 8, false), mat, name);
  }
  function ball(grp, p, r, mat, name) { const m = add(grp, new T.SphereGeometry(r, 12, 8), mat, name); m.position.copy(p); return m; }

  // ---------- key dimensions ----------
  const XF = -1.3;                 // front face of the shell = back of the padding
  const HW = 2.9;                  // half width of head and padding
  const AX = -2.5, AZ = 13.05;     // restraint axle (x, z)
  const ZTOP = 16.8;

  // =====================================================================
  // 1. WARM-WHITE SHELL
  // =====================================================================
  // 1a. rear spine + head, one bowling-pin loft: flared foot, long narrow neck, wide head with rounded rear/top edges
  {
    const S = [
      { z: 0.0, x0: -5.5, x1: -3.4, hw: 2.25, e: 6 },
      { z: 1.3, x0: -5.5, x1: -3.4, hw: 2.25, e: 6 },
      { z: 1.9, x0: -5.4, x1: -3.4, hw: 2.1, e: 6 },
      { z: 2.6, x0: -5.15, x1: -3.4, hw: 1.85, e: 5 },
      { z: 3.6, x0: -4.95, x1: -3.4, hw: 1.68, e: 5 },
      { z: 5.5, x0: -4.82, x1: -3.4, hw: 1.52, e: 4.5 },
      { z: 7.8, x0: -4.75, x1: -3.4, hw: 1.38, e: 4.5 },
      { z: 9.6, x0: -4.75, x1: -3.4, hw: 1.32, e: 4.5 },   // neck, narrowest
      { z: 10.6, x0: -4.8, x1: -3.4, hw: 1.42, e: 4.5 },
      { z: 11.3, x0: -4.92, x1: -3.3, hw: 1.68, e: 4.5 },
      { z: 11.9, x0: -5.1, x1: -2.9, hw: 2.1, e: 4.5 },
      { z: 12.35, x0: -5.28, x1: -2.0, hw: 2.55, e: 5 },
      { z: 12.7, x0: -5.42, x1: XF, hw: 2.8, e: 5.5 },
      { z: 13.1, x0: -5.5, x1: XF, hw: HW, e: 6 },
      { z: 15.3, x0: -5.5, x1: XF, hw: HW, e: 6 },
    ];
    const R = ZTOP - 15.3, N = 7;
    for (let k = 1; k <= N; k++) {
      const f = (k / N) * Math.PI / 2, d = R * (1 - Math.cos(f));
      S.push({ z: 15.3 + R * Math.sin(f), x0: -5.5 + d * 0.95, x1: XF - d * 0.12, hw: HW - d * 0.5, e: 6 - k * 0.12 });
    }
    add(gShell, loft(S, 44), mWhite, 'colonne_tete');
  }
  // 1b. head skirt: the head side wall comes down lower towards the front, around the axle
  for (const sy of [1, -1]) {
    const s = new T.Shape();
    s.moveTo(XF, 11.75); s.lineTo(XF, 13.4); s.lineTo(-4.6, 13.4);
    s.quadraticCurveTo(-4.3, 12.5, -3.5, 12.15);
    s.quadraticCurveTo(-2.9, 11.9, -2.4, 11.8);
    s.lineTo(XF, 11.75);
    add(gShell, ext(s, 0.55, 0.12, 'y', sy * (HW - 0.275), 2), mWhite, 'jupe_tete');
  }
  // 1c. back box carrying the padding (two layers: a vertical step line shows on the flank)
  block(gShell, -4.25, -3.0, -2.0, 2.0, 0, 12.5, 0.15, mWhite, 'dos_arriere');
  block(gShell, -3.15, XF, -2.28, 2.28, 0, 12.6, 0.15, mWhite, 'dos_avant');
  // 1d. three small moulded teeth under the head on each flank, and two on each rear shoulder
  for (const sy of [1, -1]) {
    for (let i = 0; i < 3; i++) {
      const x = -3.75 + i * 0.62;
      block(gShell, x, x + 0.4, sy * 2.42 - 0.2, sy * 2.42 + 0.2, 11.2 + i * 0.05, 11.95, 0.12, mWhite, 'dent_flanc');
    }
    for (let i = 0; i < 2; i++) {
      const yy = sy * (1.6 + i * 0.3);
      block(gShell, -4.42, -4.1, yy - 0.11, yy + 0.11, 11.05 - i * 0.1, 11.7, 0.08, mWhite, 'dent_epaule');
    }
  }
  // 1e. head side reliefs: horizontal parting step, short vertical notch near the front top, bore ring around the axle
  for (const sy of [1, -1]) {
    const yo = sy * (HW + 0.005);
    block(gShell, -4.9, -2.2, yo - 0.02, yo + 0.012, 14.96, 15.04, 0.005, mGroove, 'rainure_h');
    block(gShell, -2.28, -2.2, yo - 0.02, yo + 0.012, 14.96, 16.2, 0.005, mGroove, 'rainure_v');
    const boss = add(gShell, new T.CylinderGeometry(0.95, 1.08, 0.22, 20), mWhite, 'bossage_axe');
    boss.position.set(AX, sy * (HW + 0.08), AZ); if (sy < 0) boss.rotation.x = Math.PI;
    const bore = add(gShell, new T.CylinderGeometry(0.72, 0.72, 0.06, 20), mDark, 'alesage');
    bore.position.set(AX, sy * (HW + 0.17), AZ);
  }
  // 1f. foot: chamfered plinth, side panels, two rear gusset fins
  {
    const s = poly([[-5.5, 0], [XF, 0], [XF, 2.5], [-3.3, 2.5], [-3.6, 2.2], [-4.75, 2.2], [-5.5, 1.35]]);
    add(gShell, ext(s, 2 * HW, 0.14, 'y', 0, 2), mWhite, 'socle');
    for (const sy of [1, -1]) {
      block(gShell, -3.0, -1.7, sy * HW - 0.1, sy * HW + 0.07, 0.55, 1.95, 0.05, mWhite, 'panneau_socle');
      const t = poly([[-5.5, 0], [-4.3, 0], [-4.3, 4.0], [-4.6, 4.0], [-5.5, 1.9]]);
      add(gShell, ext(t, 0.5, 0.1, 'y', sy * 1.95, 2), mWhite, 'gousset');
    }
  }

  // =====================================================================
  // 2. TAN PADDING INSERT
  // =====================================================================
  // 2a. scalloped side bolsters (outline traced on train_gros_plan_1: head strip, small shoulder lobe,
  //     big torso lobe, undercut cusp, round notch where the lap hook rests, pointed front horn)
  function flank() {
    const s = new T.Shape();
    s.moveTo(XF, 0);
    s.lineTo(5.1, 0);
    s.quadraticCurveTo(5.4, 0.05, 5.42, 0.4);
    s.lineTo(5.42, 2.6);
    s.quadraticCurveTo(5.4, 4.2, 4.72, 5.05);          // front face up to the horn tip
    s.quadraticCurveTo(4.5, 5.2, 4.38, 4.9);           // rounded tip
    s.quadraticCurveTo(4.15, 3.75, 3.35, 3.25);        // inner face of the horn
    s.quadraticCurveTo(2.5, 2.75, 1.75, 3.25);         // round hook notch
    s.quadraticCurveTo(1.15, 3.75, 1.25, 4.55);
    s.quadraticCurveTo(1.3, 5.05, 1.7, 5.3);           // undercut cusp
    s.quadraticCurveTo(2.25, 5.8, 2.2, 6.7);           // big torso lobe
    s.quadraticCurveTo(2.1, 8.0, 1.1, 8.9);
    s.quadraticCurveTo(0.6, 9.35, 0.62, 9.75);         // scallop between the lobes
    s.quadraticCurveTo(0.85, 10.5, 0.35, 11.05);       // small shoulder lobe
    s.quadraticCurveTo(-0.25, 11.6, -0.38, 12.5);
    s.lineTo(-0.36, 15.9);
    s.quadraticCurveTo(-0.36, 16.72, -0.95, 16.72);    // rounded top of the head strip
    s.lineTo(XF, 16.72);
    s.lineTo(XF, 0);
    return s;
  }
  for (const sy of [1, -1]) add(gPad, ext(flank(), 0.95, 0.26, 'y', sy * (HW - 0.475), 3, 10), mTan, 'flasque');

  // 2b. back pad with three quilted rolls
  block(gPad, XF, -0.75, -2.1, 2.1, 1.5, 12.6, 0.12, mTan, 'dossier');
  for (let i = 0; i < 3; i++) block(gPad, -1.0, -0.42 + (i === 1 ? 0.08 : 0), -1.85, 1.85, 3.0 + i * 3.05, 5.85 + i * 3.05, 0.3, mTan, 'boudin_dossier');
  // 2c. head pad: plate + raised cushion with slight ears
  block(gPad, XF, -0.6, -2.1, 2.1, 12.2, 16.6, 0.2, mTan, 'appui_tete_fond');
  {
    const s = new T.Shape();
    s.moveTo(-1.35, 12.75); s.lineTo(1.35, 12.75);
    s.quadraticCurveTo(1.85, 13.2, 1.9, 13.9); s.lineTo(1.9, 15.7);
    s.quadraticCurveTo(1.9, 16.35, 1.25, 16.35); s.lineTo(-1.25, 16.35);
    s.quadraticCurveTo(-1.9, 16.35, -1.9, 15.7); s.lineTo(-1.9, 13.9);
    s.quadraticCurveTo(-1.85, 13.2, -1.35, 12.75);
    add(gPad, ext(s, 0.7, 0.3, 'x', -0.5, 3), mTan, 'appui_tete');
  }
  // 2d. seat cushion: base, two thigh pads, centre pommel, front lip
  block(gPad, XF, 5.2, -2.1, 2.1, 0, 2.0, 0.2, mTan, 'assise');
  for (const sy of [1, -1]) {
    const s = new T.Shape();
    s.moveTo(-0.9, 1.9); s.quadraticCurveTo(0.6, 2.2, 2.2, 2.2);
    s.quadraticCurveTo(3.9, 2.3, 4.6, 2.75); s.quadraticCurveTo(5.15, 2.85, 5.2, 2.3);
    s.lineTo(5.2, 1.0); s.lineTo(-0.9, 1.0); s.lineTo(-0.9, 1.9);
    add(gPad, ext(s, 1.66, 0.3, 'y', sy * 1.22, 3), mTan, 'cuisse');
  }
  {
    const s = new T.Shape();
    s.moveTo(2.4, 1.8); s.quadraticCurveTo(3.5, 2.5, 4.4, 3.3);
    s.quadraticCurveTo(5.05, 3.5, 5.25, 2.8); s.lineTo(5.3, 0.3); s.lineTo(2.4, 0.3); s.lineTo(2.4, 1.8);
    add(gPad, ext(s, 0.8, 0.28, 'y', 0, 3), mTan, 'pommeau');
  }

  // =====================================================================
  // 3. BLACK RESTRAINT (one moulding: axle, two hubs, one closed loop + lap hook per side)
  // =====================================================================
  const RW = 0.4;                  // 0.8 mm wire
  const YL = 3.78;                 // plane of each side loop
  {
    const ax = add(gWire, new T.CylinderGeometry(0.4, 0.4, 8.5, 12), mWire, 'axe');
    ax.position.set(AX, 0, AZ);
  }
  for (const sy of [1, -1]) {
    // hexagonal hub against the head + chamfered stub
    const hub = add(gWire, new T.CylinderGeometry(0.66, 0.66, 0.9, 6), mWire, 'moyeu');
    hub.position.set(AX, sy * (HW + 0.6), AZ); hub.rotation.y = Math.PI / 6;
    const stub = add(gWire, new T.CylinderGeometry(0.36, 0.5, 0.3, 12), mWire, 'bout_axe');
    stub.position.set(AX, sy * (HW + 1.2), AZ); if (sy < 0) stub.rotation.x = Math.PI;

    const y = sy * YL;
    const J = V(2.75, y, 7.15);    // junction of the two strands, top of the lap hook
    // upper strand: forward from the hub, slightly rising, tight bend over the shoulder, straight drop in front of the chest
    wire(gWire, [V(AX, y, AZ + 0.1), V(-1.9, y, AZ + 0.3), V(3.2, y, 13.85), V(3.4, y, 8.6), J],
      [0.5, 1.15, 1.0], RW, mWire, 'brin_haut');
    // lower strand: bowed diagonal from under the hub down to the junction
    tube(gWire, [V(AX + 0.1, y, AZ - 0.15), V(-1.9, y, 12.0), V(-0.6, y, 10.2), V(1.0, y, 8.4), V(2.2, y, 7.45), J], RW * 0.85, mWire, 'brin_bas', 30);
    // weld gusset at the hub and swelling at the junction
    ball(gWire, V(AX + 0.25, y, AZ), 0.55, mWire, 'soudure_moyeu').scale.set(1.3, 0.8, 1.0);
    ball(gWire, J, 0.56, mWire, 'jonction');
    // thick lap hook: S-bend going down and forward, then curling back into the bolster notch, bulb at the end
    const yh = sy * 3.55;
    tube(gWire, [J, V(2.8, y, 6.5), V(3.25, sy * 3.7, 5.85), V(4.1, sy * 3.62, 5.3), V(4.55, yh, 4.45), V(4.25, yh, 3.6), V(3.45, yh, 3.3), V(2.75, yh, 3.6)],
      0.54, mWire, 'crochet', 40);
    ball(gWire, V(2.7, yh, 3.65), 0.66, mWire, 'boule');
  }

  return g;
}
