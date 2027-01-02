// Le studio : une seule lumière, un seul fond, une seule courbe, pour toutes les images du dépôt.
//
// Une image est la moyenne de plusieurs centaines de passes. À chaque passe la lumière principale
// bouge un peu dans sa boîte, une seconde vient d'un point du plafond, et la caméra se décale d'une
// fraction de pixel. La moyenne donne des ombres douces, de vraies ombres de contact et des bords
// sans escalier. Les points suivent une suite fixe : deux rendus de la même vue sont identiques, et
// une animation ne scintille pas.
//
// Le fond est uni, sans horizon ni dégradé : à chaque passe, la teinte du sol est calculée pour que
// sa partie sans ombre tombe exactement sur FOND. Seules les ombres s'en détachent.
import * as T from 'three';
import { VOYANTS, CARTE } from '../../../tools/pupitre/maquette.js';
import { habille } from './matieres.js';

export const FOND = '#e9eaec';
const EPAULE = .72;                                             // la courbe est droite jusque-là, puis s'arrondit : aucun blanc brûlé

// ces boulons et ces vis vont avec leur pièce : cachés ou écartés avec elle, sauf réglage à leur nom
const SUIT = { boulons_gauche: 'pieds_gauche', boulons_droite: 'pieds_droite', vis_support: 'support', vis_passerelle: 'passerelle' };

const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; }, frac = x => x - Math.floor(x);
const V = a => new T.Vector3(...a);

export class Studio {
  constructor(canevas, maquette, circuit) {
    Object.assign(this, { canevas, maquette, circuit });
    const R = this.R = new T.WebGLRenderer({ canvas: canevas, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.toneMapping = T.NoToneMapping; R.setPixelRatio(1);
    const sc = this.scene = new T.Scene(); sc.add(maquette.groupe, circuit.decor, circuit.train);
    this.pieces = { ...maquette.pieces, circuit: circuit.decor, train: circuit.train };
    this.origines = Object.fromEntries(Object.entries(this.pieces).map(([n, g]) => [n, g.position.clone()]));
    habille(maquette.pieces.carte); this.interrupteur(); this.matieres(); this.lumieres(); this.cumul();
  }

  // Le curseur de l'interrupteur OFF / ON, sorti de son boîtier : côté ON quand un voyant est allumé, côté OFF sinon.
  interrupteur() {
    const o = this.maquette.pieces.carte.getObjectByName('mtl44'), p = o.geometry.attributes.position, ix = o.geometry.index.array, reste = [], part = [];
    for (let k = 0; k < ix.length; k += 3) {
      const s = [ix[k], ix[k + 1], ix[k + 2]], dans = s.every(i => p.getX(i) > 58.7 && p.getX(i) < 60.3 && p.getY(i) > 3.7 && p.getY(i) < 5.3) && s.some(i => p.getZ(i) > 3.3);
      (dans ? part : reste).push(...s);
    }
    const g = o.geometry.clone(); g.setIndex(part); o.geometry.setIndex(reste);
    this.curseur = new T.Mesh(g, o.material); this.curseur.castShadow = this.curseur.receiveShadow = true; o.parent.add(this.curseur);
  }

  // un peu plus de reflet sur le plastique noir, des rails satinés
  matieres() {
    const faites = new Set(); this.metaux = [];
    this.scene.traverse(o => {
      if (!o.isMesh || faites.has(o.material)) return; faites.add(o.material);
      const m = o.material, c = m.color.getHexString(); if (m.userData.train) return;                 // réglées dans pieces/train/matieres.js
      if (m.userData.carte) { if (m.metalness > .5) { m.userData.r = m.roughness; this.metaux.push(m); } return; }
      m.envMapIntensity = 1;
      if (c === '252528' || c === '17181a') { m.color.set('#1d1e20'); m.roughness = .5; }
      if (c === 'd8dadd') { m.color.set('#b2b5b9'); m.roughness = .34; m.metalness = .25; }
      if (['e4e9ed', 'e5eaed', 'e5ebed', 'f8fbfe'].includes(c)) { m.color.set('#bfc3c7'); m.roughness = .4; m.metalness = .3; }
    });
  }

  lumieres() {
    const sc = this.scene, R = this.R;
    // les reflets : un studio sombre, une grande boîte à lumière au-dessus, deux bandes sur les côtés, le sol clair dessous
    const e = new T.Scene(), pan = (x, y, z, w, h, i) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(i, i, i), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m); };
    e.background = new T.Color(.17, .17, .175); pan(0, 0, 10, 13, 9, 3.2); pan(-11, -3, 4, 5, 9, 4.5); pan(10, 6, 5, 3, 10, 5); pan(3, -12, 3, 10, 3, 1.6); pan(0, 0, -8, 30, 30, .36);
    sc.environment = new T.PMREMGenerator(R).fromScene(e, .02).texture; sc.environmentIntensity = .55;
    const lampe = couleur => { const l = new T.DirectionalLight(couleur, 1); l.castShadow = true; l.shadow.mapSize.set(4096, 4096); l.shadow.bias = -.0004; l.shadow.radius = 1; sc.add(l, l.target); return l; };
    this.cle = lampe('#ffffff'); this.dome = lampe('#ffffff');
    this.contre = new T.DirectionalLight('#ffffff', .7); this.bas = new T.HemisphereLight('#000000', '#ffffff', .7); this.bas.position.set(0, 0, 1);
    sc.add(this.contre, this.contre.target, this.bas);
    // le sol ne reçoit que la clé et le plafond : sa teinte sans ombre se calcule
    this.sol = new T.Mesh(new T.PlaneGeometry(40000, 40000), new T.ShaderMaterial({
      lights: true, uniforms: T.UniformsUtils.merge([T.UniformsLib.lights, { fond: { value: 1 }, part: { value: .5 } }]),
      vertexShader: `#include <common>
        #include <shadowmap_pars_vertex>
        void main(){ vec3 transformedNormal = normalMatrix * normal; vec4 worldPosition = modelMatrix * vec4(position, 1.); gl_Position = projectionMatrix * viewMatrix * worldPosition;
        #include <shadowmap_vertex>
        }`,
      fragmentShader: `#include <common>
        #include <packing>
        #include <lights_pars_begin>
        #include <shadowmap_pars_fragment>
        uniform float fond, part;
        void main(){
          float c = 1., d = 1.;
          #if NUM_DIR_LIGHT_SHADOWS > 1
            DirectionalLightShadow a = directionalLightShadows[0], b = directionalLightShadows[1];
            c = getShadow(directionalShadowMap[0], a.shadowMapSize, a.shadowBias, a.shadowRadius, vDirectionalShadowCoord[0]);
            d = getShadow(directionalShadowMap[1], b.shadowMapSize, b.shadowBias, b.shadowRadius, vDirectionalShadowCoord[1]);
          #endif
          gl_FragColor = vec4(vec3(fond * (part * c + (1. - part) * d)), 1.);
        }`,
    }));
    this.sol.receiveShadow = true; sc.add(this.sol);
    // la valeur linéaire qui, passée dans la courbe, donne FOND
    const c = new T.Color(FOND), y = c.g; this.teinte = [c.r / c.g, 1, c.b / c.g];
    this.fond = y <= EPAULE ? y : EPAULE - (1 - EPAULE) * Math.log(1 - (y - EPAULE) / (1 - EPAULE));
  }

  cumul() {
    this.plat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.ecran = new T.Scene(); this.carre = new T.Mesh(new T.PlaneGeometry(2, 2)); this.ecran.add(this.carre);
    const vertexShader = 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }';
    this.ajoute = new T.ShaderMaterial({ uniforms: { t: { value: null } }, vertexShader, fragmentShader: 'uniform sampler2D t; varying vec2 v; void main(){ gl_FragColor = vec4(min(texture2D(t, v).rgb, vec3(4.)), 1.); }',
      blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor, depthTest: false, depthWrite: false });
    this.tire = new T.ShaderMaterial({ uniforms: { t: { value: null }, n: { value: 1 }, teinte: { value: V(this.teinte) } }, vertexShader, depthTest: false, fragmentShader: `uniform sampler2D t; uniform float n; uniform vec3 teinte; varying vec2 v;
      vec3 courbe(vec3 x){ vec3 a = vec3(${EPAULE}); return mix(x, a + (1. - a) * (1. - exp(-(x - a) / (1. - a))), step(a, x)); }
      vec3 srgb(vec3 c){ return mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)); }
      void main(){ gl_FragColor = vec4(srgb(courbe(texture2D(t, v).rgb / n) * teinte), 1.); }` });
  }

  // Met la scène dans l'état demandé : voir le format des vues dans README.md.
  etat({ decor = 'module', table = 0, train = null, cache = [], ecarte = {}, voyants = [], brille = [1.6, .5, 5] }) {
    const sans = new Set(cache); if (decor === 'module') sans.add('circuit');
    for (const n of [...sans, ...Object.keys(ecarte)]) if (!this.pieces[n] && n !== 'accus') throw new Error(`pièce inconnue : ${n}. Les pièces : ${Object.keys(this.pieces).join(', ')}, accus`);
    ecarte = { ...ecarte };
    for (const [n, avec] of Object.entries(SUIT)) { if (sans.has(avec)) sans.add(n); if (ecarte[avec]) ecarte[n] ||= ecarte[avec]; }
    for (const [n, g] of Object.entries(this.pieces)) { g.visible = !sans.has(n); g.position.copy(this.origines[n]); if (ecarte[n]) g.position.add(V(ecarte[n])); }
    this.maquette.pieces.carte.getObjectByName('accus').visible = !sans.has('accus');
    this.maquette.table(table);
    this.circuit.train.visible = !!train && !sans.has('train'); if (train) this.circuit.place(train.voie, train.x);
    // sans réglage `voyants`, la carte est hors tension
    this.curseur.position.x = voyants.length ? 0 : -2;
    for (const [n] of VOYANTS) { this.maquette.allume(n, voyants.includes(n), brille[0], brille[1]); this.maquette.lampes[n].lueur.scale.set(brille[2], brille[2], 1); }
  }

  camera({ position, orbite, cible, focale = 40, haut, decentre }, w, h) {
    const C = V(cible); let O;
    if (position) O = V(position);
    else { const [tour, hauteur, distance] = orbite, a = tour * Math.PI / 180, e = hauteur * Math.PI / 180; O = C.clone().add(V([Math.cos(e) * Math.cos(a), Math.cos(e) * Math.sin(a), Math.sin(e)]).multiplyScalar(distance)); }
    if (O.z < 4) throw new Error(`caméra sous le sol (z = ${O.z.toFixed(1)})`);
    if (focale < 35 || focale > 50) throw new Error(`focale ${focale} : la charte demande 35 à 50 mm`);
    const cam = new T.PerspectiveCamera(2 * Math.atan(12 * (36 / 24) / (w / h) / focale) * 180 / Math.PI, w / h, 15, 12000);     // focale équivalente 24 × 36, sur la largeur
    const vertical = Math.hypot(O.x - C.x, O.y - C.y) < 1; cam.up.set(...(haut || (vertical ? [0, 1, 0] : [0, 0, 1])));
    cam.position.copy(O); cam.lookAt(C); cam.updateMatrixWorld(); if (decentre) cam.userData.decentre = decentre; return cam;
  }

  // Rend une vue ; donne un Blob PNG de largeur × hauteur.
  async image(vue, w, h, { passes, suite, repos = 0 } = {}) {
    const { R, scene, cle, dome, contre } = this, N = passes || vue.passes || 600;
    this.etat(vue); const cam = this.camera(vue, w, h), C = V(vue.cible), O = cam.position;
    R.setSize(w, h, false);
    if (!this.passe || this.passe.width !== w || this.passe.height !== h) {
      this.passe?.dispose(); this.somme?.dispose();
      this.passe = new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType });
      this.somme = new T.WebGLRenderTarget(w, h, { type: T.FloatType, minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: false });
    }
    for (const m of this.metaux) { m.roughness = vue.mat ?? m.userData.r; m.envMapIntensity = vue.mat ? .45 : 1; }
    // l'emprise des ombres couvre le cadre et ce qui l'entoure
    const S = vue.ombre || (vue.decor === 'circuit' ? 1000 : 420), D = 1.5 * S + 400, centre = V(vue.ombre_centre || vue.cible);
    for (const l of [cle, dome]) { Object.assign(l.shadow.camera, { left: -S, right: S, top: S, bottom: -S, near: 10, far: 3 * S + 900 }); l.shadow.camera.updateProjectionMatrix(); l.target.position.copy(centre); l.shadow.normalBias = S / 1700; }
    // la clé vient toujours du haut à gauche de l'image, le contre-jour de l'arrière droit
    const droite = new T.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), enHaut = new T.Vector3().setFromMatrixColumn(cam.matrixWorld, 1), Z = V([0, 0, 1]);
    const plat = v => v.clone().setZ(0), devant = plat(O.clone().sub(C)), deDessus = devant.length() < 1; if (deDessus) devant.copy(enHaut).negate(); devant.normalize();
    const base = (a, b, c) => droite.clone().multiplyScalar(a).addScaledVector(devant, b).addScaledVector(Z, c);
    const dc = (vue.cle ? base(...vue.cle) : deDessus ? base(-.3, -.22, 1) : base(-.62, .34, 1)).normalize(), u = new T.Vector3().crossVectors(dc, Z).normalize(), t = new T.Vector3().crossVectors(dc, u);
    contre.position.copy(centre).add(base(.55, -.9, .5).multiplyScalar(500)); contre.target.position.copy(centre);
    scene.environmentIntensity = vue.reflets ?? (deDessus ? .2 : .55);
    const [ic, id] = vue.lumiere || [2.5, 2.1], boite = vue.boite || .24, plafond = .14; cle.intensity = ic;
    R.setRenderTarget(this.somme); R.setClearColor(0, 0); R.clear(); R.autoClear = false;
    // un fondu : la pièce n'est là que dans une part des passes
    const fondu = Object.entries(vue.fondu || {}).filter(([, a]) => a > 0 && a < 1).map(([n, a]) => [n === 'accus' ? this.maquette.pieces.carte.getObjectByName(n) : this.pieces[n], a]);
    for (let i = 1; i <= N; i++) {
      for (const [g, a] of fondu) g.visible = halton(i, 11) < a;
      const a = halton(i, 2) * 2 * Math.PI, r = Math.sqrt(halton(i, 3)) * boite;
      const dk = dc.clone().addScaledVector(u, r * Math.cos(a)).addScaledVector(t, r * Math.sin(a)).normalize(); cle.position.copy(dk).multiplyScalar(D).add(centre);
      const z = plafond + (1 - plafond) * frac(i * .7548776662 + .13), p = 2 * Math.PI * frac(i * .5698402910 + .41), s = Math.sqrt(1 - z * z);
      dome.position.set(s * Math.cos(p), s * Math.sin(p), z).multiplyScalar(D).add(centre); dome.intensity = id * (.45 + .75 * z);
      // ce que le sol reçoit de chacune des deux lumières, sans ombre
      const ek = ic * dk.z, ed = dome.intensity * z, moyenne = this.moyenne ||= {}, cleM = `${ic} ${id} ${boite} ${dc.z.toFixed(4)} ${N}`;
      const total = moyenne[cleM] ||= this.eclairement(N, ic, id, boite, dc, u, t, plafond) ;
      this.sol.material.uniforms.fond.value = this.fond * (ek + ed) / total; this.sol.material.uniforms.part.value = ek / (ek + ed);
      scene.background = new T.Color(1, 1, 1).multiplyScalar(this.fond * (ek + ed) / total);
      cam.setViewOffset(w, h, (halton(i, 5) - .5) * 1.1 + (cam.userData.decentre?.[0] || 0) * w, (halton(i, 7) - .5) * 1.1 + (cam.userData.decentre?.[1] || 0) * h, w, h);
      R.setRenderTarget(this.passe); R.clear(); R.render(scene, cam);
      this.ajoute.uniforms.t.value = this.passe.texture; this.carre.material = this.ajoute; R.setRenderTarget(this.somme); R.render(this.ecran, this.plat);
      if (i % 8 === 0) { R.getContext().finish(); await (suite ? suite(i / N) : new Promise(ok => setTimeout(ok, repos))); }
    }
    this.carre.material = this.tire; this.tire.uniforms.t.value = this.somme.texture; this.tire.uniforms.n.value = N;
    R.setRenderTarget(null); R.clear(); R.render(this.ecran, this.plat);
    return new Promise(ok => this.canevas.toBlob(ok, 'image/png'));
  }

  // l'éclairement moyen d'un sol sans ombre, sur les mêmes N passes
  eclairement(N, ic, id, boite, dc, u, t, plafond) {
    let e = 0;
    for (let i = 1; i <= N; i++) {
      const a = halton(i, 2) * 2 * Math.PI, r = Math.sqrt(halton(i, 3)) * boite, z = plafond + (1 - plafond) * frac(i * .7548776662 + .13);
      e += ic * dc.clone().addScaledVector(u, r * Math.cos(a)).addScaledVector(t, r * Math.sin(a)).normalize().z + id * (.45 + .75 * z) * z;
    }
    return e / N;
  }
}
