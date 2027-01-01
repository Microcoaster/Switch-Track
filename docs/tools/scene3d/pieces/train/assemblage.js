// Le montage : chaque pièce est accrochée à une autre par une ligne de la table LIAISONS, comme sur le vrai train.
// Rien n'est posé « à l'œil » : déplacer une accroche déplace tout ce qui y est monté.
import * as T from 'three';
import { cotes as calcule, PLACES, VIS_CAISSE, VIS_NEZ, CHARNIERE } from './cotes.js';
import { CATALOGUE } from './catalogue.js';
import { matieres as fournis } from './matieres.js';
import { VIS as VIS_COQUILLE, FACE_VIS } from './porte_roues.js';
import { APPUI } from './chassis.js';
import { APPUI as APPUI_NEZ } from './chariot.js';

const { PI } = Math, COUCHE = [-PI / 2, 0, 0], X_AVANT = [0, PI / 2, 0], TETE_BAS = [PI, 0, 0];

// Une liaison : [pièce, sur quoi, par quel point (x, y, z), orientation, écart de la vue éclatée, moment, ce qui la tient]
// Les écarts sont dans le repère de la pièce qui porte ; le moment va de 0 (part en premier) à 1.
// tete : de quel côté sont les têtes des deux vis. Les photos les montrent à l'arrière sur le chariot, à l'avant sur les wagons.
export function porteRoues(c, sur, cote, tete = 1) {
  const s = cote, y = s * c.Y, t = (dy, z) => [0, y + s * dy, z], n = s > 0 ? 'g' : 'd', M = s > 0 ? 1 : -1;
  const L = [
    [`coquille_avant`, sur, [0, y, 0], [0, 0, 0], [9, s * 17, 0], .35, 'vissée à la demi-coquille arrière', { miroir: M, tete }],
    [`coquille_arriere`, sur, [0, y, 0], [0, 0, 0], [-9, s * 17, 0], .35, 'moyeu enfilé sur le tourillon du châssis', { miroir: M, tete }],
    ...VIS_COQUILLE.map(([v, z]) => ['vis_coquille', sur, [tete * FACE_VIS, y + s * v, z], [0, tete * PI / 2, 0], [tete * 19, s * 17, 0], .15, 'traverse une demi-coquille, prise dans l\'autre']),
    ['axe_porteuse', sur, t(.275, c.zPorteuse), COUCHE, [0, s * 27, 7], .3, 'prise entre les deux demi-coquilles'],
    ['bague_porteuse', sur, t(0, c.zPorteuse), COUCHE, [0, s * 20.5, 7], .3, 'serrée sur l\'axe'],
    ['roue_porteuse', sur, t(0, c.zPorteuse), COUCHE, [0, s * 14, 7], .3, 'tourne autour de la bague intérieure', { roule: [1, c.porteuse.D / 2] }],
    ['axe_lateral', sur, t(c.yGalet, 0), [0, 0, 0], [0, s * 25, 6], .3, 'prise entre les deux demi-coquilles'],
    ['bague_galet', sur, t(c.yGalet, 0), [0, 0, 0], [0, s * 25, 0], .3, 'serrée sur l\'axe'],
    ['roue_laterale', sur, t(c.yGalet, 0), [0, 0, 0], [0, s * 25, -5], .3, 'tourne autour de la bague intérieure', { roule: [-s, c.galet.D / 2] }],
    ['axe_dessous', sur, t(-.15, c.zDessous), COUCHE, [0, s * 27, -8], .3, 'prise entre les deux demi-coquilles'],
    ['bague_galet', sur, t(0, c.zDessous), COUCHE, [0, s * 20.5, -8], .3, 'serrée sur l\'axe'],
    ['roue_dessous', sur, t(0, c.zDessous), COUCHE, [0, s * 14, -8], .3, 'tourne autour de la bague intérieure', { roule: [-1, c.galet.D / 2] }],
  ];
  return L.map(l => { l.sous = `porte-roues ${n === 'g' ? 'gauche' : 'droit'}`; return l; });
}
export function liaisonsChariot(c) {
  return [
    ['chariot', null, [0, 0, 0], [0, 0, 0], [0, 0, 0], .5, 'posé sur la voie par ses deux porte-roues'],
    ['nez', 'chariot', [0, 0, 0], [0, 0, 0], [3, 0, 17], .5, 'centré par les deux pions du chariot, tenu par deux vis M2 × 5'],
    ...VIS_NEZ.map(([x, y]) => ['vis_nez', 'chariot', [x, y, APPUI_NEZ], TETE_BAS, [0, 0, -13], .1, 'traverse le chariot, prise dans le nez']),
    ...porteRoues(c, 'chariot', 1, -1), ...porteRoues(c, 'chariot', -1, -1),
  ];
}
export function liaisonsWagon(c, i) {
  const ch = i === 0 ? 'chassis_avant' : i === c.wagons - 1 ? 'chassis_arriere' : 'chassis_milieu';
  const timon = i ? 'rotule prise dans le crochet du wagon de devant' : 'deux roulements dans la douille du chariot de tête';
  return [
    [ch, null, [0, 0, 0], [0, 0, 0], [0, 0, 0], .5, timon],
    ...(i ? [] : c.xTimon.flatMap((x, j) => [
      ['roulement_timon', ch, [x, 0, c.zAttelage], X_AVANT, [5 + 4 * j, 0, -9], .2, 'enfilé sur le timon, tourne dans la douille du chariot'],
      ['bague_galet', ch, [x, 0, c.zAttelage], X_AVANT, [5 + 4 * j, 0, -16], .2, 'serrée sur le timon']])),
    ['caisse', ch, [0, 0, 0], [0, 0, 0], [0, 0, 15], .6, 'posée sur le châssis, tenue par quatre vis M2 × 4'],
    ...VIS_CAISSE.map(([x, y]) => ['vis_caisse', ch, [x, y, APPUI], TETE_BAS, [0, 0, -13], .1, 'traverse le châssis, prise dans la caisse']),
    ...PLACES.flatMap(p => [
      ['coque_siege', 'caisse', [p.x, p.y, p.z], [0, 0, 0], [-1.6, p.cote * 5, 14], .3, 'un tenon dans le plancher de la caisse'],
      ['garniture', 'caisse', [p.x, p.y, p.z], [0, 0, 0], [2.2, p.cote * 5, 14], .25, 'un tenon dans le plancher, dos plaqué à la coque'],
      [p.cote > 0 ? 'harnais_gauche' : 'harnais_droit', 'caisse', [p.x + CHARNIERE[0], p.y, p.z + CHARNIERE[2]], [0, 0, 0], [5, p.cote * 12, 23], .15, 'deux pivots dans la tête du siège'],
    ].map(l => { l.sous = `siège ${p.rangee ? 'avant' : 'arrière'} ${p.cote > 0 ? 'gauche' : 'droit'}`; return l; })),
    ...porteRoues(c, ch, 1), ...porteRoues(c, ch, -1),
  ];
}

// une géométrie retournée d'un côté à l'autre, pour les porte-roues de droite
const envers = new WeakMap();
function retourne(g) {
  if (envers.has(g)) return envers.get(g); const e = g.clone(), p = e.attributes.position.array, n = e.attributes.normal.array, i = e.index.array;
  for (let k = 1; k < p.length; k += 3) { p[k] *= -1; n[k] *= -1; } for (let k = 0; k < i.length; k += 3) [i[k], i[k + 1]] = [i[k + 1], i[k]];
  e.computeBoundingBox(); e.computeBoundingSphere(); envers.set(g, e); return e;
}

// Monte un véhicule. Chaque pièce est un nœud ; `noeud.userData` dit ce qu'elle est, d'où elle vient et ce qu'elle suit.
function monte(liaisons, c, { detail, mat, prefixe, titre, montre, pieces }) {
  const g = new T.Group(), noeuds = {}, tous = []; g.name = prefixe;
  // chaque porte-roues suit son rail : il pivote autour du tourillon de la traverse, et le jeu du moyeu le laisse s'orienter en courbe
  const roues = [1, -1].map(s => { const r = new T.Group(); r.name = `porte_roues_${s > 0 ? 'gauche' : 'droit'}`; r.position.set(0, s * c.Y, c.zPorteuse); g.add(r); return r; });
  for (const l of liaisons) {
    const [id, sur, pose, tourne, ecart, moment, tenu, plus = {}] = l, f = CATALOGUE[id], n = new T.Object3D(), k = tous.filter(q => q.userData.piece === id).length;
    const cle = [id, plus.tete, plus.miroir].filter(x => x !== undefined).join(' '); let geo = pieces ? pieces(cle) : f.geo(c, detail, plus.tete); if (plus.miroir < 0 && !pieces) geo = retourne(geo);
    n.name = `${prefixe}.${id}.${k + 1}`; const surRoues = l.sous?.startsWith('porte-roues') ? roues[l.sous.endsWith('gauche') ? 0 : 1] : null, parent = surRoues ||( sur && !noeuds[sur].userData.racine ? noeuds[sur] : g);
    n.position.set(...pose); if (surRoues) n.position.sub(surRoues.position); n.rotation.set(...tourne);
    n.userData = { piece: id, nom: f.nom, role: f.role, matiere: f.matiere, deduit: !!f.deduit, sur, tenu, ensemble: titre, sous: l.sous || '', repos: n.position.clone(), ecart: new T.Vector3(...ecart), moment, roule: plus.roule, racine: !sur, cle, geo, mat: mat[f.matiere], miroir: plus.miroir < 0 };
    if (montre) { const m = new T.Mesh(geo, mat[f.matiere]); m.castShadow = m.receiveShadow = true; m.name = id; n.add(m); }
    if (!noeuds[id]) noeuds[id] = n; parent.add(n); tous.push(n);
  }
  g.userData = { noeuds: tous, roues, titre }; return g;
}

const memo = {};
// Le train complet : { groupe, vehicules, noeuds, cotes, place(repere, s), roule(d), eclate(k), ouvre(noeud, k) }
//   detail   'fin', 'moyen' ou 'leger'
//   cotes    pour changer l'entraxe, le rayon du rail, le pas, le nombre de wagons : voir cotes.js
//   couleurs voir matieres.js
//   instancie vrai : aucun Mesh n'est créé, c'est à instances.js de dessiner
//   pieces   une fonction qui rend une géométrie déjà calculée, à partir de sa clé : voir exporter_train.mjs
export function train({ detail = 'moyen', cotes = {}, couleurs, instancie = false, pieces } = {}) {
  const c = calcule(cotes), mat = fournis(couleurs), groupe = new T.Group(), o = { detail, mat, montre: !instancie, pieces }; groupe.name = 'train';
  const vehicules = [monte(liaisonsChariot(c), c, { ...o, prefixe: 'tete', titre: 'Chariot de tête' })];
  for (let i = 0; i < c.wagons; i++) vehicules.push(monte(liaisonsWagon(c, i), c, { ...o, prefixe: `wagon${i + 1}`, titre: `Wagon ${i + 1}` }));
  groupe.add(...vehicules); const noeuds = vehicules.flatMap(v => v.userData.noeuds), tournent = noeuds.filter(n => n.userData.roule);
  const q0 = new T.Quaternion(), e = new T.Euler(), Z = new T.Vector3(0, 0, 1);

  // tourne chaque roue de ce que le train a parcouru : angle = distance / rayon
  const roule = d => { for (const n of tournent) { const [sens, r] = n.userData.roule; n.userData.base ||= n.quaternion.clone(); n.quaternion.copy(n.userData.base).multiply(q0.setFromAxisAngle(Z, sens * d / r)); } };

  // Pose le train : repere(s) rend { p, t, n } à l'abscisse s de la voie, p au milieu des rails, t vers l'avant, n vers le haut.
  // Chaque essieu est sur la voie. Le chariot et le premier wagon sont tenus dans le même axe par les deux roulements du timon : seule
  // la torsion entre eux est libre. Ensuite, chaque châssis vise par sa rotule le crochet du wagon de devant.
  const M = new T.Matrix4(), I = new T.Matrix4(), v3 = a => new T.Vector3(...a), h = c.zPorteuse, za = c.zAttelage - h;
  const rail = (repere, s) => { const r = repere(s), t = v3(r.t).normalize(), n = v3(r.n); n.addScaledVector(t, -n.dot(t)).normalize(); return { t, n, b: new T.Vector3().crossVectors(n, t), P: v3(r.p).addScaledVector(n, h) }; };
  function place(repere, s, distance = s) {
    const recule = (a, but, D) => { let f; for (let j = 0; j < 8; j++) { f = rail(repere, a); const e = f.P.distanceTo(but) - D; if (Math.abs(e) < 1e-5) break; a += e; } return [a, f]; };      // l'essieu à la distance D du point visé
    const f0 = rail(repere, s), [s1, f1] = recule(s - c.premier, f0.P, c.premier), X1 = f0.P.clone().sub(f1.P).normalize(), D = Math.hypot(c.xRotule, za); let cible = null, a = s1;
    vehicules.forEach((v, k) => {
      let f = k ? f1 : f0, X = X1.clone(), N = f.n.clone(); if (k < 2) a = k ? s1 : s;
      if (k > 1) {
        [a, f] = recule(a - c.pas, cible, D); const u = cible.clone().sub(f.P), w = u.clone().addScaledVector(f.b, -u.dot(f.b)), long = w.length(); w.normalize();
        // la direction de l'attelage, corrigée de sa hauteur, donne l'axe du châssis dans le plan vertical du wagon
        const an = Math.asin(Math.max(-1, Math.min(1, za / long))), nn = new T.Vector3().crossVectors(w, f.b).normalize(); X = w.clone().applyAxisAngle(f.b, an).addScaledVector(f.b, u.dot(f.b) / D).normalize(); N = nn.applyAxisAngle(f.b, an);
      }
      N.addScaledVector(X, -N.dot(X)).normalize(); const B = new T.Vector3().crossVectors(N, X); M.makeBasis(X, B, N).setPosition(f.P.clone().addScaledVector(N, -h));
      M.decompose(v.position, v.quaternion, v.scale); I.makeBasis(f.t, f.b, f.n); for (const r of v.userData.roues) r.quaternion.setFromRotationMatrix(M.clone().extractRotation(M).invert().multiply(I));
      cible = f.P.clone().addScaledVector(X, c.xCrochet).addScaledVector(N, za); v.userData.repos = v.position.clone(); v.userData.s = a;
    });
    roule(distance);
  }

  // La vue éclatée : k va de 0, monté, à 1, démonté. Chaque pièce part à son moment.
  const doux = x => x * x * (3 - 2 * x);
  function eclate(k, ecartWagons = 34) {
    for (const n of noeuds) { const u = n.userData, d = u.moment * .45; n.position.copy(u.repos).addScaledVector(u.ecart, doux(Math.min(1, Math.max(0, (k - d) / .55)))); }
    const w = doux(Math.min(1, k / .7)); vehicules.forEach((v, i) => { const m = (vehicules.length - 1) / 2; if (v.userData.repos) v.position.copy(v.userData.repos).add(new T.Vector3((m - i) * ecartWagons * w, 0, 0).applyQuaternion(v.quaternion)); });
  }
  // relève ou baisse un harnais
  const ouvre = (n, k, angle = -1.9) => { n.rotation.y = k * angle; };
  const plat = s => ({ p: [s, 0, 0], t: [1, 0, 0], n: [0, 0, 1] }); place(plat, 0);
  return { groupe, vehicules, noeuds, cotes: c, matieres: mat, place, roule, eclate, ouvre, plat };
}
export function build(_T, options) { return train(options).groupe; }
