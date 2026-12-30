// La page du train : le tourner, le faire rouler, l'ouvrir en pièces, en isoler une.
// Les pièces viennent de docs/tools/scene3d/pieces/train/ ; leurs volumes, déjà calculés, de pieces.bin (voir exporter_train.mjs).
//
//     python -m http.server 8470        depuis la racine du dépôt, puis http://localhost:8470/tools/train/
//
// Options dans l'adresse : ?mesure affiche les images par seconde, ?detail=moyen ou leger fixe le niveau de détail.
import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { train as monte, voie, matieres, CATALOGUE, NOMS, Instances, PAS_TRAVERSE } from '../../docs/tools/scene3d/pieces/train/index.js';

const $ = id => document.getElementById(id), options = new URLSearchParams(location.search), calme = matchMedia('(prefers-reduced-motion: reduce)'), etroit = matchMedia('(max-width: 760px)');
const FOND = '#aca79e', MILIEU = -53, doux = x => { x = Math.min(1, Math.max(0, x)); return x * x * x * (x * (6 * x - 15) + 10); };

// ───────────── les pièces ─────────────
async function charge() {
  const r = await fetch('pieces.bin', { cache: 'no-cache' }); if (!r.ok) throw new Error(`pieces.bin : ${r.status}`);
  const b = await r.arrayBuffer(), n = new DataView(b).getUint32(8, true), s = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 12, n))), o = 12 + n, faites = new Map();
  return (detail, cle) => {
    const k = `${detail} ${cle}`; if (faites.has(k)) return faites.get(k); const d = s.niveaux[detail][cle], g = new T.BufferGeometry(), q = new Uint16Array(b, o + d.p, 3 * d.n), p = new Float32Array(3 * d.n), t = d.boite;
    for (let i = 0; i < p.length; i++) { const a = i % 3; p[i] = t[a] + q[i] / 65535 * (t[a + 3] - t[a]); }
    g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(new Int8Array(b, o + d.N, 3 * d.n), 3, true)); g.setAttribute('usure', new T.BufferAttribute(new Uint8Array(b, o + d.U, 2 * d.n), 2, true));
    g.setIndex(new T.BufferAttribute(new (d.gros ? Uint32Array : Uint16Array)(b, o + d.ix, d.t), 1)); g.computeBoundingBox(); g.computeBoundingSphere(); faites.set(k, g); return g;
  };
}

// ───────────── le studio ─────────────
const canevas = $('vue'), R = new T.WebGLRenderer({ canvas: canevas, powerPreference: 'high-performance' });
R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.shadowMap.autoUpdate = false; R.toneMapping = T.NoToneMapping; R.info.autoReset = false;
const scene = new T.Scene(), camera = new T.PerspectiveCamera(24, 1, 10, 2000), orbite = new OrbitControls(camera, canevas); camera.up.set(0, 0, 1); orbite.object.up.set(0, 0, 1);
const lineaire = (() => { const c = new T.Color(FOND), E = .72, inv = y => (y <= E ? y : E - (1 - E) * Math.log(1 - (y - E) / (1 - E))); return new T.Color(inv(c.r), inv(c.g), inv(c.b)); })(); scene.background = lineaire;
{ // les reflets : un studio sombre, une grande boîte à lumière au-dessus, deux bandes sur les côtés, le sol clair dessous
  const e = new T.Scene(), pan = (x, y, z, w, h, i) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(i, i, i * .98), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m); };
  e.background = new T.Color(.2, .195, .19); pan(0, 0, 10, 13, 9, 3.4); pan(-11, -3, 4, 5, 9, 4.5); pan(10, 6, 5, 3, 10, 5); pan(3, -12, 3, 10, 3, 2); pan(0, 0, -8, 30, 30, .4);
  scene.environment = new T.PMREMGenerator(R).fromScene(e, .02).texture;
}
const cle = new T.DirectionalLight('#fff6ea', 2.15), contre = new T.DirectionalLight('#eaf1ff', .8), ciel = new T.HemisphereLight('#ffffff', '#a59c8c', .85); ciel.position.set(0, 0, 1);
cle.castShadow = true; cle.shadow.mapSize.set(etroit.matches ? 2048 : 4096, etroit.matches ? 2048 : 4096); cle.shadow.radius = 5; scene.add(cle, cle.target, contre, contre.target, ciel);

// le bout de la voie et de son ombre se perd dans le fond
const loin = { value: new T.Vector3(MILIEU, 105, 190) }, fondu = { value: 1 };
const efface = m => { m.transparent = true; m.onBeforeCompile = s => { Object.assign(s.uniforms, { loin, fondu }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vX;').replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 q = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\nq = instanceMatrix * q;\n#endif\nvX = (modelMatrix * q).x; }');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vX; uniform vec3 loin; uniform float fondu;').replace(/}\s*$/, 'gl_FragColor.a *= fondu * (1. - smoothstep(loin.y, loin.z, abs(vX - loin.x))); }'); }; return m; };
const sol = new T.Mesh(new T.PlaneGeometry(900, 900), efface(new T.ShadowMaterial({ color: '#1d1812', opacity: .42 }))); sol.position.set(MILIEU, 0, -14.4); sol.receiveShadow = true; scene.add(sol);

const composeur = new EffectComposer(R, new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, samples: 4 })), rendu = new RenderPass(scene, camera), ao = new GTAOPass(scene, camera, 1, 1);
ao.updateGtaoMaterial({ radius: 3.2, distanceExponent: 1.4, thickness: 2, scale: 1.15, samples: 12, distanceFallOff: 1, screenSpaceRadius: false }); ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 5, radiusExponent: 1.6, rings: 2, samples: 12 });
const sortie = new ShaderPass({ uniforms: { tDiffuse: { value: null } }, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: `uniform sampler2D tDiffuse; varying vec2 v;
  vec3 courbe(vec3 x){ vec3 a = vec3(.72); return mix(x, a + (1. - a) * (1. - exp(-(x - a) / (1. - a))), step(a, x)); }
  vec3 srgb(vec3 c){ return mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)); }
  void main(){ gl_FragColor = vec4(srgb(courbe(max(texture2D(tDiffuse, v).rgb, 0.))) + (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255., 1.); }` });
composeur.addPass(rendu); composeur.addPass(ao); composeur.addPass(sortie);

// ───────────── l'état ─────────────
const etat = { eclate: 0, versEclate: 0, ouvert: 0, versOuvert: 0, vitesse: 0, roule: false, distance: 0, seule: null, survol: [], detail: options.get('detail') || (etroit.matches ? 'leger' : 'moyen'), sale: true, mesure: [] };
let geometrie, T1, V1, instances, sous, mouvement = null, marche = false;

function pose() {                                                // tout ce qui bouge, remis à sa place
  T1.place(T1.plat, 0, etat.distance); T1.eclate(etat.eclate, etroit.matches ? 26 : 34); for (const n of T1.noeuds) if (n.userData.piece.startsWith('harnais')) T1.ouvre(n, doux(etat.ouvert));
  V1.traverses.position.x = -(etat.distance % PAS_TRAVERSE); instances.maj(n => !etat.seule || n === etat.seule);
  fondu.value = etat.seule ? 0 : 1 - doux(etat.eclate * 2.2); V1.groupe.visible = sol.visible = fondu.value > .002; for (const m of V1.groupe.children) m.castShadow = fondu.value > .5; trace();
}

// les traits de montage de la vue éclatée : de chaque pièce à la place d'où elle vient
const traits = new T.LineSegments(new T.BufferGeometry(), new T.LineBasicMaterial({ color: '#3a342b', transparent: true, opacity: 0, depthWrite: false })); traits.frustumCulled = false; scene.add(traits);
function trace() {
  const o = etat.seule ? 0 : doux((etat.eclate - .55) * 2.5) * .5; traits.visible = o > 0; if (!o) return; traits.material.opacity = o; const a = traits.geometry.attributes.position || new T.BufferAttribute(new Float32Array(6 * T1.noeuds.length), 3), p = new T.Vector3(), c = new T.Vector3();
  T1.noeuds.forEach((n, i) => { n.userData.geo.boundingBox.getCenter(c); p.copy(c).applyMatrix4(n.matrixWorld); a.setXYZ(2 * i, p.x, p.y, p.z); p.copy(c).applyQuaternion(n.quaternion).add(n.userData.repos).applyMatrix4(n.parent.matrixWorld); a.setXYZ(2 * i + 1, p.x, p.y, p.z); }); traits.geometry.setAttribute('position', a); a.needsUpdate = true;
}

// ───────────── la caméra ─────────────
const boite = noeuds => { const b = new T.Box3(), c = new T.Box3(); for (const n of noeuds) { n.updateWorldMatrix(true, false); b.union(c.copy(n.userData.geo.boundingBox).applyMatrix4(n.matrixWorld)); } return b; };
// la distance qui fait tenir la boîte dans le cadre, vue dans la direction d
function cadre(b, d, marge = 1.12) {
  const C = b.getCenter(new T.Vector3()), z = d.clone().normalize(), x = new T.Vector3().crossVectors(camera.up, z).normalize(), y = new T.Vector3().crossVectors(z, x), ty = Math.tan(camera.fov * Math.PI / 360), tx = ty * camera.aspect, m = [Infinity, -Infinity, Infinity, -Infinity], coins = [];
  for (let i = 0; i < 8; i++) { const p = new T.Vector3(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).sub(C); coins.push([p.dot(x), p.dot(y), p.dot(z)]); }
  for (const [u, v] of coins) { m[0] = Math.min(m[0], u); m[1] = Math.max(m[1], u); m[2] = Math.min(m[2], v); m[3] = Math.max(m[3], v); } const u0 = (m[0] + m[1]) / 2, v0 = (m[2] + m[3]) / 2; let D = 0; for (const [u, v, w] of coins) D = Math.max(D, w + Math.abs(u - u0) * marge / tx, w + Math.abs(v - v0) * marge / ty);
  const cible = C.addScaledVector(x, u0).addScaledVector(y, v0 - (etat.seule ? 0 : D * ty * .06)); return { cible, D };
}
function va({ cible, D }, d, duree = 900) {
  const versS = new T.Spherical().setFromVector3(new T.Vector3(d.x, d.z, -d.y)), v0 = camera.position.clone().sub(orbite.target), S0 = new T.Spherical().setFromVector3(new T.Vector3(v0.x, v0.z, -v0.y)), c0 = orbite.target.clone(); let a = versS.theta - S0.theta; a -= Math.round(a / (2 * Math.PI)) * 2 * Math.PI;
  const place = k => { const r = Math.exp(Math.log(S0.radius) * (1 - k) + Math.log(D) * k), s = new T.Spherical(r, S0.phi + (versS.phi - S0.phi) * k, S0.theta + a * k), p = new T.Vector3().setFromSpherical(s); orbite.target.lerpVectors(c0, cible, k); camera.position.set(p.x, -p.z, p.y).add(orbite.target); };
  if (calme.matches || !duree) { place(1); mouvement = null; } else mouvement = { t0: performance.now(), duree, place }; reveille();
}
const direction = () => camera.position.clone().sub(orbite.target).normalize(), DEPART = () => (etroit.matches ? new T.Vector3(.93, .62, .5) : new T.Vector3(.62, .95, .42)).normalize();
function vueTrain(duree, d = direction()) { const k = etat.eclate; T1.eclate(etat.versEclate, etroit.matches ? 26 : 34); const b = boite(T1.noeuds); T1.eclate(k, etroit.matches ? 26 : 34); va(cadre(b, d, etat.versEclate ? 1.06 : 1.14), d, duree); }

// ───────────── les gestes ─────────────
const voile = new T.MeshBasicMaterial({ color: '#ffb35c', transparent: true, opacity: .5, depthFunc: T.LessEqualDepth, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), voiles = new T.Group(); scene.add(voiles);
function eclaire(noeuds) { if (noeuds.length === etat.survol.length && noeuds.every((n, i) => n === etat.survol[i])) return; etat.survol = noeuds; reveille(); }
function isole(n) {
  if (!n) return ensemble(); arrete(); etat.survol = []; etat.seule = n; pose(); const u = n.userData, t = u.geo.boundingBox.getSize(new T.Vector3()), f1 = x => x.toLocaleString('fr', { maximumFractionDigits: 1, minimumFractionDigits: 1 });
  $('f-nom').textContent = u.nom; $('f-role').textContent = u.role; $('f-matiere').textContent = NOMS[u.matiere]; $('f-taille').textContent = `${t.toArray().sort((a, b) => b - a).map(f1).join(' × ')} mm`; $('f-tenu').textContent = u.tenu[0].toUpperCase() + u.tenu.slice(1) + '.'; $('f-nombre').textContent = T1.noeuds.filter(m => m.userData.piece === u.piece).length; $('f-deduit').hidden = !u.deduit;
  $('fiche').hidden = $('retour').hidden = false; $('commandes').hidden = true; $('etiquette').hidden = true; $('cote').scrollTop = 0; marque(u.piece); instances.niveau(k => geometrie('moyen', k)); instances.maj(m => m === n); va(cadre(boite([n]), direction(), 1.7), direction());
}
function ensemble() { if (!etat.seule) return; etat.seule = null; instances.niveau(k => geometrie(etat.detail, k)); pose(); $('fiche').hidden = $('retour').hidden = true; $('commandes').hidden = false; marque(null); vueTrain(900); }
function marque(id) { for (const b of $('liste').querySelectorAll('button')) if (b.dataset.id === id) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); }
function arrete() { etat.roule = false; $('rouler').setAttribute('aria-pressed', 'false'); $('rouler').textContent = 'Rouler'; }
$('rouler').onclick = () => { etat.roule = !etat.roule; if (etat.roule && etat.versEclate) { etat.versEclate = 0; $('eclater').setAttribute('aria-pressed', 'false'); $('eclater').textContent = 'Vue éclatée'; vueTrain(1500); } $('rouler').setAttribute('aria-pressed', etat.roule); $('rouler').textContent = etat.roule ? 'Arrêter' : 'Rouler'; reveille(); };
$('eclater').onclick = () => { arrete(); etat.versEclate = etat.versEclate ? 0 : 1; $('eclater').setAttribute('aria-pressed', !!etat.versEclate); $('eclater').textContent = etat.versEclate ? 'Remonter le train' : 'Vue éclatée'; vueTrain(1700); reveille(); };
$('harnais').onclick = () => { etat.versOuvert = etat.versOuvert ? 0 : 1; $('harnais').setAttribute('aria-pressed', !!etat.versOuvert); $('harnais').textContent = etat.versOuvert ? 'Baisser les harnais' : 'Relever les harnais'; reveille(); };
$('retour').onclick = () => { ensemble(); canevas.focus({ preventScroll: true }); };
addEventListener('keydown', e => { if (e.key === 'Escape') ensemble(); });

const sousPoint = e => { const r = canevas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; return [sous(R, camera, Math.floor(x * R.getPixelRatio()), Math.floor(y * R.getPixelRatio()), canevas.width, canevas.height), x, y]; };
let appui = null, vise = null;
canevas.addEventListener('pointerdown', e => { appui = [e.clientX, e.clientY, e.pointerId, performance.now()]; if (mouvement) mouvement = null; vise = null; eclaire([]); $('etiquette').hidden = true; });
canevas.addEventListener('pointerup', e => { if (appui && appui[2] === e.pointerId && Math.hypot(e.clientX - appui[0], e.clientY - appui[1]) < 6 && performance.now() - appui[3] < 600 && !etat.seule) { const [n] = sousPoint(e); if (n) isole(n); } appui = null; });
canevas.addEventListener('pointercancel', () => { appui = null; });
canevas.addEventListener('pointermove', e => { if (e.pointerType === 'touch' || e.buttons || etat.seule) return; vise = e; reveille(); });
canevas.addEventListener('pointerleave', () => { vise = null; canevas.classList.remove('vise'); $('etiquette').hidden = true; if (!etat.seule) eclaire([]); });
function designe() { const e = vise; vise = null; if (!e || etat.seule) return; const [n, x, y] = sousPoint(e), l = $('etiquette'); eclaire(n ? [n] : []); canevas.classList.toggle('vise', !!n); l.hidden = !n; if (n) { l.textContent = n.userData.nom; const w = l.offsetWidth; l.style.transform = `translate(${Math.min(canevas.clientWidth - w - 8, x + 16)}px, ${Math.max(8, y - 40)}px)`; } }

function liste() {
  const l = new Map(); for (const n of T1.noeuds) { const id = n.userData.piece; if (!l.has(id)) l.set(id, []); l.get(id).push(n); }
  for (const famille of ['Carrosserie', 'Sièges', 'Châssis', 'Attelage', 'Porte-roues', 'Roues', 'Visserie']) {
    const h = document.createElement('h3'); h.textContent = famille; $('liste').append(h);
    for (const [id, f] of Object.entries(CATALOGUE)) if (f.famille === famille && l.has(id)) {
      const b = document.createElement('button'), n = l.get(id), s = document.createElement('span'); b.dataset.id = id; b.textContent = f.nom; if (n.length > 1) { s.textContent = n.length; s.setAttribute('aria-label', `${n.length} exemplaires`); b.append(s); }
      b.onclick = () => isole(n[0]); b.onpointerenter = e => { if (e.pointerType !== 'touch' && !etat.seule) eclaire(n); }; b.onpointerleave = () => { if (!etat.seule) eclaire([]); }; $('liste').append(b);
    }
  }
}

// ───────────── l'image ─────────────
function taille() {
  const w = canevas.parentElement.clientWidth, h = canevas.parentElement.clientHeight, p = etat.ratio ||= Math.min(devicePixelRatio, 2); if (!w || !h) return; R.setPixelRatio(p); R.setSize(w, h, false); composeur.setPixelRatio(p); composeur.setSize(w, h); const a = camera.aspect; camera.aspect = w / h; camera.updateProjectionMatrix();
  if (T1 && Math.abs(a - camera.aspect) > .01) { if (etat.seule) va(cadre(boite([etat.seule]), direction(), 1.7), direction(), 0); else vueTrain(0); } reveille();
}
function eclairage() {                                           // la lumière suit la caméra : la clé vient toujours du haut à gauche de l'image
  const C = etat.seule ? orbite.target : new T.Vector3(MILIEU, 0, 5), S = etat.seule ? etat.seule.userData.geo.boundingSphere.radius * 1.3 : 95 + 90 * etat.eclate, d = direction(), x = new T.Vector3().crossVectors(camera.up, d).normalize(), y = d.clone().setZ(0).normalize(), pose = (l, a, b, c) => l.position.copy(C).add(x.clone().multiplyScalar(a).addScaledVector(y, b).add(new T.Vector3(0, 0, c)).normalize().multiplyScalar(400));
  pose(cle, -.55, .3, 1); pose(contre, .6, -.9, .55); cle.target.position.copy(C); contre.target.position.copy(C); const o = cle.shadow.camera; if (o.right !== S) { Object.assign(o, { left: -S, right: S, top: S, bottom: -S, near: 400 - S * 1.6, far: 400 + S * 1.6 + 60 }); o.updateProjectionMatrix(); cle.shadow.normalBias = S / 1500; cle.shadow.bias = -.0002; }
}
let avant = 0;
function reveille() { etat.sale = true; if (!marche) { marche = true; avant = performance.now(); requestAnimationFrame(image); } }
function image(t) {
  const dt = Math.min(.25, Math.max(0, (t - avant) / 1000)); let bouge = false; avant = t; etat.sale = false; const vers = (a, b, v) => (a < b ? Math.min(b, a + v) : Math.max(b, a - v)), saut = calme.matches ? 9 : 1;
  if (etat.eclate !== etat.versEclate) { etat.eclate = vers(etat.eclate, etat.versEclate, dt / 1.7 * saut); bouge = true; }
  if (etat.ouvert !== etat.versOuvert) { etat.ouvert = vers(etat.ouvert, etat.versOuvert, dt / .9 * saut); bouge = true; }
  const v = etat.roule && etat.eclate === 0 ? 55 : 0; if (etat.vitesse !== v || v) { etat.vitesse = vers(etat.vitesse, v, dt * 60); etat.distance += etat.vitesse * dt; bouge = true; } if (etat.roule && etat.eclate) bouge = true;
  if (bouge) pose(); if (mouvement) { const k = (t - mouvement.t0) / mouvement.duree; mouvement.place(doux(k)); if (k >= 1) mouvement = null; bouge = true; } const tourne = orbite.update(); if (vise) designe();
  voiles.clear(); for (const n of etat.survol) { const m = new T.Mesh(n.userData.geo, voile); m.matrixAutoUpdate = false; n.updateWorldMatrix(true, false); m.matrix.copy(n.matrixWorld); m.frustumCulled = false; voiles.add(m); }
  const D = camera.position.distanceTo(orbite.target); camera.near = Math.max(1, D - 260); camera.far = D + 420; camera.updateProjectionMatrix(); eclairage(); R.shadowMap.needsUpdate = true; R.info.reset(); composeur.render(dt);
  if (bouge || tourne) allure(t); else etat.mesure.length = 0; if (bouge || tourne || etat.sale || vise) requestAnimationFrame(image); else marche = false;
}
// si l'appareil peine, on allège : d'abord la finesse de l'image, puis les pièces, puis l'occlusion
function allure(t) {
  const m = etat.mesure; m.push(t); if (m.length < 50) return; const ips = 1000 * (m.length - 1) / (t - m[0]); m.length = 0; etat.ips = ips; if (options.has('mesure')) mesure(); if (ips > 42 || ips < 6 || options.has('detail')) return;      // sous 6, c'est l'onglet qui dort, pas l'appareil qui peine
  if (etat.ratio > 1.25) { etat.ratio = Math.max(1, etat.ratio * .7); taille(); } else if (etat.detail !== 'leger') { etat.detail = 'leger'; if (!etat.seule) instances.niveau(k => geometrie('leger', k)); } else if (ao.enabled) ao.enabled = false; else if (etat.ratio > .8) { etat.ratio = .75; taille(); }
}
function mesure() { let e = $('mesure'); if (!e) { e = document.createElement('p'); e.id = 'mesure'; e.style.cssText = 'position:absolute;right:12px;top:72px;z-index:2;pointer-events:none;padding:6px 10px;border-radius:8px;background:#08090a;font-variant-numeric:tabular-nums'; canevas.parentElement.append(e); } e.textContent = `${etat.ips?.toFixed(0) ?? ''} images/s, ${R.info.render.calls} appels, ${R.info.render.triangles.toLocaleString('fr')} triangles, ${etat.detail}, × ${etat.ratio.toFixed(2)}`; }

// ───────────── le départ ─────────────
try {
  geometrie = await charge(); T1 = monte({ instancie: true, pieces: k => geometrie(etat.detail, k) }); V1 = voie({ x0: MILIEU - 200, x1: MILIEU + 200, geo: geometrie(etat.detail, 'traverse') }); V1.matieres.forEach(efface); scene.add(T1.groupe, V1.groupe);
  instances = new Instances(T1.noeuds); scene.add(instances.groupe); sous = instances.reperage(); liste(); pose(); taille();
  const d = DEPART(); camera.position.copy(d).multiplyScalar(300); orbite.target.set(0, 0, 0); vueTrain(0, d); orbite.enableDamping = !calme.matches; orbite.dampingFactor = .09; orbite.minDistance = 12; orbite.maxDistance = 900; orbite.zoomSpeed = .8; orbite.addEventListener('change', reveille); orbite.addEventListener('start', () => { mouvement = null; });
  new ResizeObserver(taille).observe(canevas.parentElement); $('attente').hidden = true; reveille(); window.page = { etat, T1, R, isole, ensemble, camera, orbite, instances, ao };
} catch (e) { console.error(e); $('attente').textContent = "Les pièces n'ont pas pu être chargées. La page doit être servie depuis la racine du dépôt, après « npm ci » dans tools/banc."; }
