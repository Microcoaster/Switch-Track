// Les matières de la carte et ses deux accus, pour les images. Là où le modèle d'origine est trop
// plat, on règle le métal, la rugosité et la couleur : [métal, rugosité, couleur].
import * as T from 'three';

export const MAT = {
  mtl53: [0, .42, '#2f7a3c'], mtl26: [0, .42, '#2a5f9e'], mtl28: [0, .45, '#ececea'], mtl5: [0, .55, '#26272a'], mtl15: [0, .6, '#1d1e21'], mtl52: [0, .6, '#141416'],
  mtl7: [0, .6, '#0a0a0b'], mtl12: [0, .5, '#1b1c1f'], mtl13: [0, .5, '#26272a'], mtl58: [0, .65, '#f1f2f0'], mtl14: [0, .55, '#a9793a'], mtl35: [0, .55, '#a08a4a'],
  mtl36: [0, .6, '#4a3520'], pads: [1, .28, '#dcb45c'], mtl51: [1, .22, '#d3d5d8'], mtl4: [1, .24, '#e3e4e6'], mtl45: [0, .55, '#2a2b2e'], mtl44: [0, .55, '#2a2b2e'],
  mtl47: [0, .55, '#17181a'], mtl31: [0, .7, '#3c5745'], mtl29: [.8, .4, '#cfa552'], mtl50: [0, .6, '#4a4b4e'], mtl59: [0, .75, '#0f4630'],
};
// le capot de l'ESP32 est en métal : ce qui, dans la matière mtl49, tombe dans cette boîte
export const CAPOT = { nom: 'mtl49', couleur: '#c9cac9', metal: 1, rugosite: .36, dedans: (x, y, z) => x > .5 && x < 20 && y > 21 && y < 39.5 && z > -.2 && z < 4 };

// Deux accus propres, à la place des cylindres à facettes du modèle. BT1 : + à gauche ; BT2 : + à droite.
export function accus() {
  const g = new T.Group(), r = 9.05, mat = (color, metalness, roughness) => new T.MeshStandardMaterial({ color, metalness, roughness, side: T.DoubleSide });
  const gaine = new T.MeshPhysicalMaterial({ color: '#b3b7be', roughness: .36, clearcoat: .5, clearcoatRoughness: .25, envMapIntensity: .8, side: T.DoubleSide }), noir = mat('#15161a', 0, .5), acier = mat('#d2d4d8', 1, .24), joint = mat('#e9eaec', 0, .6);
  for (const [y, sens, x] of [[41.6, -1, 60.85], [17.5, 1, 60.85]]) {
    const a = new T.Group();
    // le profil d'un 18650, de la borne − (−32,5) à la borne + (+33,7), tourné autour de son axe
    const tour = (pts, m) => { const o = new T.Mesh(new T.LatheGeometry(pts.map(p => new T.Vector2(p[1], p[0])), 96), m); o.castShadow = o.receiveShadow = true; a.add(o); };
    tour([[-32.5, 0], [-32.5, 7.4], [-32.35, 7.7]], acier); tour([[-32.35, 7.7], [-32.45, 8.6], [-32.1, r], [27.2, r]], gaine); tour([[27.2, r], [30.6, r]], noir);
    tour([[30.6, r], [32.1, r], [32.45, 8.6], [32.4, 7.4]], gaine); tour([[32.4, 7.4], [32.2, 4.2]], joint); tour([[32.2, 4.4], [33.4, 4.1], [33.55, 3.6], [33.55, 0]], acier);
    a.rotation.z = sens > 0 ? -Math.PI / 2 : Math.PI / 2; const b = new T.Group(); b.add(a); b.position.set(x, y, -12.55); g.add(b);
  }
  return g;
}

// Habille la carte de la maquette avec ces matières.
export function habille(carte) {
  for (const o of [...carte.children]) {
    const n = o.name, m = o.material, s = MAT[n]; if (!m) continue;
    if (n.startsWith('cell_')) { carte.remove(o); continue; }
    if (o.isMesh) m.userData.carte = true;
    if (s) { m.metalness = s[0]; m.roughness = s[1]; m.color.set(s[2]); }
    if (n === 'mtl59') m.envMapIntensity = .4;                       // le vernis vert
    if (n === 'mtl4') {                                               // le logo du fournisseur, moulé en blanc au bout des logements
      const p = o.geometry.attributes.position, ix = o.geometry.index.array, garde = [];
      for (let k = 0; k < ix.length; k += 3) if (p.getZ(ix[k]) > -3) garde.push(ix[k], ix[k + 1], ix[k + 2]);
      o.geometry.setIndex(garde);
    }
    if (n !== CAPOT.nom) continue;
    const p = o.geometry.attributes.position, ix = o.geometry.index.array, dedans = [], dehors = [];
    for (let k = 0; k < ix.length; k += 3) { const c = j => (p.getComponent(ix[k], j) + p.getComponent(ix[k + 1], j) + p.getComponent(ix[k + 2], j)) / 3; (CAPOT.dedans(c(0), c(1), c(2)) ? dedans : dehors).push(ix[k], ix[k + 1], ix[k + 2]); }
    const geo = o.geometry.clone(), mc = m.clone(); geo.setIndex(dedans); o.geometry.setIndex(dehors); mc.color.set(CAPOT.couleur); mc.metalness = CAPOT.metal; mc.roughness = CAPOT.rugosite;
    const capot = new T.Mesh(geo, mc); capot.castShadow = capot.receiveShadow = true; carte.add(capot);
  }
  const a = accus(); a.name = 'accus'; a.traverse(o => { if (o.isMesh) o.material.userData.carte = true; }); carte.add(a);
}
