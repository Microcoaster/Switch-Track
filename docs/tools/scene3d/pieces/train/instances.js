// Dessine le train en peu d'appels : toutes les pièces identiques partagent une géométrie et partent en une seule fois.
// S'emploie avec train({ instancie: true }) : les nœuds donnent les places, cette classe donne les images.
import * as T from 'three';

export class Instances {
  constructor(noeuds) {
    this.groupe = new T.Group(); this.groupe.name = 'instances'; this.lots = [];
    const l = new Map(); for (const n of noeuds) { const c = n.userData.cle; if (!l.has(c)) l.set(c, []); l.get(c).push(n); }
    for (const [cle, liste] of l) {
      const im = new T.InstancedMesh(liste[0].userData.geo, liste[0].userData.mat, liste.length); im.name = cle; im.castShadow = im.receiveShadow = true; im.frustumCulled = false; im.instanceMatrix.setUsage(T.DynamicDrawUsage);
      this.lots.push({ cle, liste, im, ici: liste }); this.groupe.add(im);
    }
  }
  // change de niveau de détail : geo(cle) rend la géométrie
  niveau(geo) { for (const { cle, im } of this.lots) im.geometry = geo(cle); }
  // recopie la place de chaque pièce ; `montre(noeud)` dit lesquelles se voient
  maj(montre = () => true) {
    for (const lot of this.lots) { let k = 0; lot.ici = []; for (const n of lot.liste) if (montre(n)) { n.updateWorldMatrix(true, false); lot.im.setMatrixAt(k++, n.matrixWorld); lot.ici.push(n); } lot.im.count = k; lot.im.visible = k > 0; lot.im.instanceMatrix.needsUpdate = true; }
  }
  // de quoi trouver la pièce sous un point : chaque pièce est dessinée d'une couleur qui est son numéro
  reperage() {
    const scene = new T.Scene(), numeros = []; scene.matrixWorldAutoUpdate = false;
    const maj = () => {
      scene.clear(); numeros.length = 0;
      for (const { im, ici } of this.lots) if (im.visible) {
        const m = new T.InstancedMesh(im.geometry, new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: { base: { value: numeros.length + 1 } }, vertexShader: 'flat out float n; uniform float base; void main(){ n = base + float(gl_InstanceID); gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(position, 1.); }',
          fragmentShader: 'flat in float n; out vec4 c; void main(){ c = vec4(mod(n, 256.), floor(n / 256.), 0., 255.) / 255.; }' }), 0);
        m.instanceMatrix = im.instanceMatrix; m.count = im.count; m.frustumCulled = false; scene.add(m); numeros.push(...ici);
      }
    };
    const cible = new T.WebGLRenderTarget(1, 1), p = new Uint8Array(4);
    // x et y en pixels d'écran, dans un cadre de w × h
    return (R, camera, x, y, w, h) => {
      maj(); const c = camera.clone(); c.setViewOffset(w, h, x, y, 1, 1); const f = R.getRenderTarget(), a = new T.Color(), o = R.getClearAlpha(), tm = R.toneMapping, ombres = R.shadowMap.autoUpdate; R.getClearColor(a); R.toneMapping = T.NoToneMapping; R.shadowMap.autoUpdate = false;
      R.setRenderTarget(cible); R.setClearColor(0, 0); R.clear(); R.render(scene, c); R.readRenderTargetPixels(cible, 0, 0, 1, 1, p); R.setRenderTarget(f); R.setClearColor(a, o); R.toneMapping = tm; R.shadowMap.autoUpdate = ombres;
      scene.children.forEach(m => m.material.dispose()); return numeros[p[0] + 256 * p[1] - 1] || null;
    };
  }
}
