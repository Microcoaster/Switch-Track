// MicroCoaster (Legacy) - CHASSIS : the black central block screwed under each tub (photos dessous_train_1/2, bogie_demonte).
// Car frame: +X travel, +Y left, +Z up, rails at z = 0 (centres y = +/-9.5), origin = car centre.
// One block per car carries: the wheel cross-member at the rear (bogie.js is placed at x = XR and runs through it),
// a rigid drawbar going forward, and a C-shaped hook at the rear which grips the head of the next car's drawbar.
// One single articulation per gap (hook + head).  The lead car has no drawbar head: its pin carries two small
// steel bearings and plugs into the socket of the front truck (avant()).
export const XR = -13.5;      // axle position under the tub
export const ZT = 2.5;        // height of the drawbar / hook axis
export const XH = -21.6;      // hook centre (car frame) = drawbar head of the follower at PAS + XH
export const ZH = 5.5;        // top of the block (underside of the tub ribs)
const ZL = -0.9;              // bottom of the block, between the rails

function mats(T) {
  return {
    mN: new T.MeshStandardMaterial({ color: 0x222327, metalness: 0, roughness: 0.5 }),
    mD: new T.MeshStandardMaterial({ color: 0x08080a, metalness: 0, roughness: 0.9 }),
    mA: new T.MeshStandardMaterial({ color: 0xf2f4f7, metalness: 0.9, roughness: 0.17, envMapIntensity: 2.1, emissive: 0x8a8d92, emissiveIntensity: 0.14 }),
    mV: new T.MeshStandardMaterial({ color: 0xd4d7dc, metalness: 0.55, roughness: 0.32, envMapIntensity: 1.6, emissive: 0x8a8d92, emissiveIntensity: 0.3 }),   // satin screw heads (they face the ground)
    mAd: new T.MeshStandardMaterial({ color: 0x8e9197, metalness: 0.9, roughness: 0.35 })
  };
}
function outils(T, g) {
  const add = (geo, mat) => { const m = new T.Mesh(geo, mat); g.add(m); return m; };
  const shape = pts => new T.Shape(pts.map(p => new T.Vector2(p[0], p[1])));
  // plan outline [x,y] extruded from z0 to z1 with a chamfer b
  const plan = (pts, z0, z1, b) => {
    const s = Array.isArray(pts) ? shape(pts) : pts;
    const ge = new T.ExtrudeGeometry(s, { depth: z1 - z0 - 2 * b, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 1, curveSegments: 20 });
    ge.translate(0, 0, z0 + b); return ge;
  };
  const cyl = (r, len, axis, x, y, z, seg) => {
    const ge = new T.CylinderGeometry(r, r, len, seg || 24);
    if (axis === 'x') ge.rotateZ(-Math.PI / 2);
    if (axis === 'z') ge.rotateX(Math.PI / 2);
    ge.translate(x, y, z); return ge;
  };
  return { add, shape, plan, cyl };
}
// socket-head cap screw seen from below (head toward -Z), sunk in a counterbore of the block underside
function vis(T, o, M, x, y, z) {
  o.add(o.cyl(1.75, 0.12, 'z', x, y, z - 0.03, 28), M.mD);                       // counterbore shadow
  o.add(o.cyl(1.4, 0.5, 'z', x, y, z - 0.2, 28), M.mV);                          // polished head
  const hex = new T.CylinderGeometry(0.72, 0.72, 0.1, 6); hex.rotateX(Math.PI / 2); hex.translate(x, y, z - 0.46);
  o.add(hex, M.mD);                                                              // hex socket
}

export function build(T, opt = {}) {
  const g = new T.Group(); g.name = 'chassis';
  const M = mats(T), o = outils(T, g);
  const xa = XR - 3.3, YW = 5.7;
  // ---- block: wide between the wheel clusters, tapering forward into the drawbar neck ----
  const corps = [[xa + 0.8, -YW], [-5.5, -YW], [5.5, -2.3], [10.2, -1.7], [10.2, 1.7], [5.5, 2.3], [-5.5, YW], [xa + 0.8, YW], [xa, YW - 0.8], [xa, -YW + 0.8]];
  o.add(o.plan(corps, 0.9, ZH, 0.35), M.mN);
  // lower belly (the thick part with the screws, hanging between the rails)
  const ventre = [[xa + 1.6, -4.7], [-6.0, -4.7], [3.6, -2.1], [6.2, -1.6], [6.2, 1.6], [3.6, 2.1], [-6.0, 4.7], [xa + 1.6, 4.7], [xa + 0.9, 4.0], [xa + 0.9, -4.0]];
  o.add(o.plan(ventre, ZL, 1.4, 0.4), M.mN);
  // four socket-head screws on the underside
  [[-10.2, 3.1], [-10.2, -3.1], [-2.6, 2.2], [-2.6, -2.2]].forEach(p => vis(T, o, M, p[0], p[1], ZL));
  // square moulding windows either side of the neck (seen on the photos between block and wheels)
  [[xa + 1.9, 0]].forEach(p => o.add(o.plan([[p[0] - 0.7, -1.0], [p[0] + 0.7, -1.0], [p[0] + 0.7, 1.0], [p[0] - 0.7, 1.0]], ZL - 0.02, ZL + 0.1, 0), M.mD));

  // ---- rear hook: short arm + C ring (vertical axis), open toward the rear ----
  {
    const z0 = ZT - 1.0, z1 = ZT + 1.0, Ro = 2.3, Ri = 1.2, a = 0.62;        // a = half opening angle
    o.add(o.plan([[XH + Ro - 0.5, -1.1], [xa + 0.6, -1.5], [xa + 0.6, 1.5], [XH + Ro - 0.5, 1.1]], z0, z1, 0.2), M.mN);
    const s = new T.Shape();
    s.absarc(XH, 0, Ro, Math.PI + a, Math.PI - a + 2 * Math.PI, false);
    s.absarc(XH, 0, Ri, Math.PI - a, Math.PI + a - 2 * Math.PI, true);
    s.closePath();
    o.add(o.plan(s, z0, z1, 0.18), M.mN);
  }

  // ---- drawbar toward the car in front ----
  if (opt.tete) {
    // lead car: steel pin with two miniature bearings, plugged in the socket of the front truck
    const xb = opt.xn - 0.2;
    o.add(o.cyl(0.75, xb - 9.8, 'x', (xb + 9.8) / 2, 0, ZT, 16), M.mAd);
    o.add(o.cyl(1.25, 1.6, 'x', 10.9, 0, ZT, 20), M.mN);
    for (const x of [opt.xn - 6.3, opt.xn - 2.0]) {     // the first one shows at the mouth of the socket
      o.add(o.cyl(1.75, 1.5, 'x', x, 0, ZT, 28), M.mA);
      o.add(o.cyl(1.05, 1.56, 'x', x, 0, ZT, 20), M.mAd);
    }
  } else {
    const xh = opt.pas + XH;                                                     // head = hook centre of the car in front
    o.add(o.cyl(0.9, xh - 9.8, 'x', (xh + 9.8) / 2, 0, ZT, 16), M.mN);            // rigid rod
    o.add(o.cyl(1.3, 2.2, 'x', 11.0, 0, ZT, 20), M.mN);                          // root
    o.add(o.cyl(1.5, 0.9, 'x', xh - 3.6, 0, ZT, 20), M.mN);                      // collar (stop against the hook)
    o.add(o.cyl(1.05, 2.9, 'z', xh, 0, ZT, 20), M.mN);                           // head held in the C ring
    o.add(o.cyl(1.5, 0.35, 'z', xh, 0, ZT + 1.3, 20), M.mN);                     // retaining caps above / below the ring
    o.add(o.cyl(1.5, 0.35, 'z', xh, 0, ZT - 1.3, 20), M.mN);
  }
  return g;
}

// Front truck body (frame: x = 0 at the front axle): black block between the two clamps, carrying the nose plate,
// with the round socket that receives the lead car's pin.  zTop = underside of the nose plate.
export function avant(T, zTop) {
  const g = new T.Group(); g.name = 'chariotAvant';
  const M = mats(T), o = outils(T, g);
  const x0 = -4.6, x1 = 3.9, Y = 5.2;
  o.add(o.plan([[x0, -Y + 1], [x0 + 1, -Y], [x1 - 1, -Y], [x1, -Y + 1], [x1, Y - 1], [x1 - 1, Y], [x0 + 1, Y], [x0, Y - 1]], ZL, zTop, 0.4), M.mN);
  // socket mouth on the rear face
  const ring = new T.TorusGeometry(2.15, 0.35, 10, 28); ring.rotateY(Math.PI / 2); ring.translate(x0 - 0.05, 0, ZT); o.add(ring, M.mN);
  const fond = new T.CircleGeometry(2.0, 28); fond.rotateY(-Math.PI / 2); fond.translate(x0 - 0.03, 0, ZT); o.add(fond, M.mD);
  vis(T, o, M, 0.4, 0, ZL);
  // two posts up to the nose screws
  for (const s of [1, -1]) o.add(o.cyl(1.5, 1.2, 'z', 2.2, s * 4.7, zTop + 0.3, 18), M.mN);
  return g;
}
