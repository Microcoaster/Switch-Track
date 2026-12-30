// Les matières du train, en un seul endroit. Elles s'ajoutent aux matières de three.js :
//   le grain    un relief très fin, dans l'épaisseur du plastique moulé
//   le creux    lu dans la pièce (attribut « usure », premier canal) : un voile de poussière s'y dépose
//   l'arête     second canal : le frottement l'éclaircit et la polit
//   le grenu    sur le pan incliné des porte-roues et le long des arêtes noires, un grain plus gros qui scintille, comme sur les photos
//   le voile    le plastique clair laisse passer un peu de lumière : ses ombres se réchauffent, ses bords s'éclaircissent
//   le tour     des stries circulaires sur les pièces tournées, et des reflets un peu inégaux qui font voir la rotation
import * as T from 'three';

export const COULEURS = { blanc: '#c8bfad', noir: '#222325', garniture: '#ab7845', fil: '#17181a', acier: '#cfc8bd', visserie: '#bfb8ad', rail: '#b2b5b9' };

//            couleur, rugosité, métal, relief du grain, taille du grain, poussière, arête, tour
const FICHES = {
  blanc:     { nom: 'Plastique blanc cassé, satiné',        c: 'blanc',     r: .42, m: 0, grain: .0012, taille: 5,  creux: .30, poussiere: '#8f8673', arete: .02, voile: .16 },
  noir:      { nom: 'Plastique noir satiné',                c: 'noir',      r: .37, m: 0, grain: .0045, taille: 9,  creux: .14, poussiere: '#6d6a63', arete: .10 },
  grenu:     { nom: 'Plastique noir satiné, grenu sur le pan incliné', c: 'noir', r: .37, m: 0, grain: .0045, taille: 9, creux: .14, poussiere: '#6d6a63', arete: .10, grenu: 1 },   // les porte-roues
  garniture: { nom: 'Plastique souple beige, mat',          c: 'garniture', r: .47, m: 0, grain: .0012, taille: 6,  creux: .34, poussiere: '#6b4a2a', arete: .05, voile: .06 },
  fil:       { nom: "Fil d'acier peint en noir",            c: 'fil',       r: .30, m: 0, grain: .0015, taille: 7,  creux: .06, poussiere: '#6d6a63', arete: .05 },
  timon:     { nom: 'Plastique noir, poli au timon et au crochet', c: 'noir', r: .37, m: 0, grain: .0045, taille: 9, creux: .14, poussiere: '#6d6a63', arete: .10, frotte: 1 },      // le châssis
  acier:     { nom: 'Acier poli',                           c: 'acier',     r: .27, m: 1, grain: 0,     taille: 1,  creux: .95, poussiere: '#121110', arete: 0,   tour: 1 },
  visserie:  { nom: 'Acier zingué',                         c: 'visserie',  r: .34, m: 1, grain: .0012, taille: 8,  creux: .75, poussiere: '#171614', arete: .10 },
};
export const NOMS = Object.fromEntries(Object.entries(FICHES).map(([k, f]) => [k, f.nom]));

const BRUIT = `
float hs(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float bruit(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
  return mix(mix(mix(hs(i), hs(i + vec3(1,0,0)), f.x), mix(hs(i + vec3(0,1,0)), hs(i + vec3(1,1,0)), f.x), f.y), mix(mix(hs(i + vec3(0,0,1)), hs(i + vec3(1,0,1)), f.x), mix(hs(i + vec3(0,1,1)), hs(i + vec3(1,1,1)), f.x), f.y), f.z); }`;

function matiere(f, couleur) {
  const m = new T.MeshStandardMaterial({ color: couleur, roughness: f.r, metalness: f.m, envMapIntensity: f.m ? 1.7 : f.c === 'noir' || f.c === 'fil' ? 1.35 : 1 }); m.name = f.nom; m.userData.train = true;
  const u = { grain: { value: new T.Vector2(f.grain, f.taille) }, usureK: { value: new T.Vector4(f.creux, f.arete, f.tour || 0, f.frotte || 0) }, poussiere: { value: new T.Color(f.poussiere) }, special: { value: new T.Vector3(f.grenu || 0, f.voile || 0, f.c === 'noir' ? 1 : 0) } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 usure; varying vec2 vUsure; varying vec3 vPiece, vNPiece;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvUsure = usure; vPiece = position; vNPiece = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vUsure; varying vec3 vPiece, vNPiece; uniform vec2 grain; uniform vec4 usureK; uniform vec3 poussiere, special;${BRUIT}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float nuage = bruit(vPiece * 1.3 + 7.), creuxK = clamp(vUsure.x * 1.5, 0., 1.), dessus = .55 + .45 * clamp(vNPiece.z, 0., 1.);
        float depot = usureK.x * creuxK * mix(1., dessus * (.65 + .7 * nuage), 1. - step(.5, metalness));
        diffuseColor.rgb = mix(diffuseColor.rgb, poussiere, clamp(depot, 0., .9));
        float zone = max(smoothstep(18.5, 21., vPiece.x), smoothstep(-7.6, -9.2, vPiece.x)), frotte = usureK.w * zone * (.25 + .75 * smoothstep(.35, .75, bruit(vec3(vPiece.x * .9, vPiece.yz * 5.))));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.34), usureK.y * vUsure.y * (1. - step(.5, metalness)) + frotte * .07);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = clamp(roughnessFactor + depot * .35 + (nuage - .5) * .10 - vUsure.y * mix(.10, .05, usureK.z) - frotte * .22, .08, 1.);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += diffuseColor.rgb * vec3(1., .80, .56) * special.y * (.8 + .9 * vUsure.y) * (1. - .6 * creuxK);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 q = vPiece * grain.y; float net = 1. - smoothstep(.35, 1.1, length(fwidth(q))), haut = (bruit(q) + .5 * bruit(q * 2.1)) * grain.x * net;
          if (usureK.z > .5) { float ray = length(vPiece.xy), axe = abs(vNPiece.z); vec3 st = mix(vec3(vPiece.z * 26., 1., 3.), vec3(ray * 26., 5., 2.), axe); float n2 = 1. - smoothstep(.3, 1., fwidth(mix(vPiece.z, ray, axe)) * 26.); haut += bruit(st) * .0016 * n2 * (1. - .75 * vUsure.y); }
          float pan = special.x * smoothstep(.3, .5, abs(vNPiece.y)) * smoothstep(.45, .65, vNPiece.z) * smoothstep(1.9, 2.3, vPiece.z) * smoothstep(4.2, 3.8, vPiece.z), gros = clamp(pan + special.z * .35 * smoothstep(.4, .9, vUsure.y), 0., 1.);
          if (gros > .01) { vec3 g = vPiece * 9.; haut += gros * (bruit(g) + .55 * bruit(g * 2.2)) * .026 * (1. - smoothstep(.7, 2.2, length(fwidth(g)))); }
          vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), r1 = cross(py, normal), r2 = cross(normal, px); float det = dot(px, r1) * faceDirection;
          vec3 pente = sign(det) * (dFdx(haut) * r1 + dFdy(haut) * r2); normal = normalize(abs(det) * normal - pente); }`);
  };
  m.customProgramCacheKey = () => 'train-2'; return m;
}

// { blanc, noir, garniture, fil, timon, acier, visserie } ; on peut changer une couleur : matieres({ blanc: '#d33' })
const faites = new Map();
export function matieres(couleurs = {}) {
  const c = { ...COULEURS, ...couleurs }, cle = JSON.stringify(c); if (faites.has(cle)) return faites.get(cle);
  const m = Object.fromEntries(Object.entries(FICHES).map(([k, f]) => [k, matiere(f, c[f.c])])); faites.set(cle, m); return m;
}
