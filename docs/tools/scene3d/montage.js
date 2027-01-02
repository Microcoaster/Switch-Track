// Le montage du module, pièce par pièce : ce qui bouge, d'où, quand, et où regarder. films.js en fait le film « montage »,
// monter.py le coupe ensuite en une boucle par étape.
//
// Une étape : [nom, caméra, [geste, …]]. Un geste : [pièces, départ, instant, réglages]. Les pièces partent de `départ`, en
// millimètres depuis leur place, et y arrivent en douceur. L'instant se compte depuis l'arrivée de la caméra sur l'étape.
// Le premier geste d'une pièce la fait apparaître ; les suivants s'ajoutent : deux départs, deux trajets l'un après l'autre.
// Chaque trajet a été essayé sur les modèles : aucune pièce n'en traverse une autre, sauf là où le plastique se clipse.
const HAUT = 70;                                                   // le module se monte en l'air, puis descend sur ses pieds
const VOYAGE = .9, TENUE = 1, GESTE = .95, FONDU = .3, DEC = 30;
const borne = u => Math.max(0, Math.min(1, u)), doux = u => { u = borne(u); return u * u * u * (u * (6 * u - 15) + 10); }, rond = x => Math.round(x * 1e4) / 1e4;

const DROITE = ['m_table-droite-arriere', 'g_droite', 'm_table-droite-avant'], COURBE = ['m_table-courbe-arriere', 'g_courbe', 'm_table-courbe-avant'];
const POUTRES = ['m_table-poutre-gauche', 'm_table-poutre-droite'], TABLE = [...DROITE, ...COURBE, ...POUTRES];
const BLOC = ['support_imprime', 'carte', 'accus', 'capot', 'bac', 'v_carte_et_capot_z-', 'v_bac_z+'];
const RAILS_TABLE = ['m_rail-table-droit-arriere', 'm_rail-table-droit-avant', 'm_rail-table-courbe-exterieur', 'm_rail-table-courbe-interieur'];
const PIEDS = ['m_socle', 'pieds_droite', 'pieds_gauche', 'boulons_gauche', 'boulons_droite'];
const GLISSE = new Set([...TABLE, ...RAILS_TABLE, 'm_fourche-verin', 'v_fourche_x+']);      // ce que le vérin emmène ; sa tige est déjà dans la maquette
const cam = (orbite, cible) => ({ orbite, cible });

export const ETAPES = [
  ['chassis', cam([-114, 40, 440], [200, 366, 76]), [
    [['m_chassis-arriere'], [0, 0, 0], -2],
    [['g_chassis'], [0, -26, 0], .2],
    [['m_chassis-avant'], [0, -70, 0], 1.1, { dure: 1.3 }],
    [['m_voie-deviee-interieur'], [0, -55, 0], 2.5],
    [['g_voie_deviee'], [13, -18, 0], 3.3],
    [['m_voie-deviee-exterieur'], [33, -46, 0], 4.1],
  ]],
  ['table', cam([-112, 36, 350], [201, 226, 98]), [
    [TABLE, [0, -150, 0], 99, { avec: true }],                     // la table se monte devant, puis glisse à l'étape suivante
    [POUTRES, [0, 0, -30], 0],
    [[DROITE[0]], [0, 30, 0], .8], [[DROITE[1]], [0, -20, 0], 1.6], [[DROITE[2]], [0, -42, 0], 2.3], [DROITE, [0, 0, 38], 3.3, { avec: true }],
    [[COURBE[0]], [-10, 30, 0], 4.1], [[COURBE[1]], [7, -20, 0], 4.9], [[COURBE[2]], [14, -42, 0], 5.6], [COURBE, [0, 0, 38], 6.6, { avec: true }],
  ]],
  ['butees', cam([-114, 36, 385], [201, 380, 80]), [
    [TABLE, [0, -150, 0], -.5, { avec: true, dure: 1.8, place: true }],
    [['m_butee-avant-gauche', 'm_butee-avant-droite'], [0, -34, 0], 2], [['v_butee_y+'], [0, -36, 0], 2.9],
    [['m_butee-arriere-gauche', 'm_butee-arriere-droite'], [0, 34, 0], 4.7], [['v_butee_y-'], [0, 36, 0], 5.5],
  ], { cadre: [[1.3, .8, cam([-112, 26, 190], [200, 336, 74])], [3.9, .8, cam([-114, 36, 385], [201, 380, 80])]], table: [[6.7, 1], [8.1, 0]], fin: 9.2 }],
  ['capteur', cam([-112, 50, 120], [267.5, 397, 97]), [
    [['capteur'], [0, 0, 16], .1], [['couvercle'], [0, 0, 20], 1.9], [['vis_couvercle'], [0, 0, 22], 2.8],
  ], { fils: [.95, 1.8] }],
  ['carte', cam([-114, 26, 400], [229, 247, 20]), [
    [BLOC, [0, -150, 0], 99, { avec: true }], [BLOC, [0, 0, -45], 99, { avec: true }],
    [['support_imprime'], [0, 0, -20], 0],
    [['carte'], [0, 0, 44], .9, { dure: 1.1 }], [['capot'], [0, 0, 44], 2.1, { dure: 1.1 }], [['v_carte_et_capot_z-'], [0, 0, 38], 3.2],
    [['accus'], [0, 0, -34], 4.3], [['bac'], [0, 0, -34], 5.2], [['v_bac_z+'], [0, 0, -34], 6.1],
  ], { cadre: [[3.9, .9, cam([-114, 3, 360], [229, 247, 2])]] }],
  ['support', cam([-110, 4, 430], [208, 372, 52]), [
    [BLOC, [0, -150, 0], .1, { avec: true, dure: 1.4, place: true }], [BLOC, [0, 0, -45], 1.5, { avec: true, dure: 1.1, place: true }],
    [['v_support_sous_chassis_z+'], [0, 0, -40], 2.8],
  ]],
  ['verin', cam([-146, 14, 330], [190, 384, 66]), [
    [['verin', 'tige'], [-60, 0, 0], .1, { dure: 1.2 }], [['m_fourche-verin'], [0, -40, 0], 1.5], [['v_fourche_x+'], [-32, 0, 0], 2.5],
  ]],
  ['passerelle', cam([62, 24, 375], [201, 405, 76]), [
    [['m_equerre-passerelle-1', 'm_equerre-passerelle-2'], [0, 34, 0], .1], [['v_equerre_y-'], [0, 34, 0], .9],
    [['m_passerelle'], [0, 0, 40], 1.8], [['v_passerelle_z+'], [0, 0, -22], 2.7], [['m_garde-corps'], [0, 0, 32], 3.6],
  ]],
  ['rails', cam([-76, 42, 400], [200, 384, 82]), [
    ...[['m_rail-entree-arriere', 0, 1], ['m_rail-entree-avant', 0, -1], ['m_rail-sortie-arriere', 0, 1], ['m_rail-sortie-avant', 0, -1], ['m_rail-deviee-arriere', -.583, .812], ['m_rail-deviee-avant', .583, -.812],
      ['m_rail-table-droit-arriere', 0, 1], ['m_rail-table-droit-avant', 0, -1], ['m_rail-table-courbe-exterieur', -.316, .949], ['m_rail-table-courbe-interieur', .316, -.949]]
      .map(([n, x, y], i) => [[n], [14 * x, 14 * y, 16], .1 + .32 * i, { dure: .8 }]),
  ]],
  ['pieds', cam([-66, 18, 600], [200, 384, 34]), [
    [['m_socle'], [0, 0, 24], .1], [['pieds_droite', 'pieds_gauche', 'boulons_gauche', 'boulons_droite'], [0, 0, 26], 1],
  ], { descend: [2.1, 1.5], cadre: [[2.1, 1.5, cam([-66, 24, 500], [200, 386, 46])]], table: [[4.6, 1], [6.6, 0]], allume: 3.9, fin: 8.6 }],
];

// la même chose, sur la règle du temps du film
const PLAN = [], GESTES = []; let t = 0;
for (const [nom, camera, gestes, plus = {}] of ETAPES) {
  const debut = t + (PLAN.length ? VOYAGE : .3), fin = debut + (plus.fin || Math.max(...gestes.filter(g => g[2] < 90).map(([, , i, r]) => i + (r?.dure || GESTE))) + TENUE);
  for (const [pieces, de, i, r = {}] of gestes) {
    if (r.place) for (const g of GESTES) if (g.attend && g.pieces === pieces && de.every((v, k) => v === g.de[k])) { g.debut = debut + i; g.dure = r.dure; g.attend = false; }
    if (!r.place) GESTES.push({ pieces, de, debut: debut + i, dure: r.dure || GESTE, avec: !!r.avec, attend: i > 90 });
  }
  const sur = l => (l || []).map(([a, v]) => [debut + a, v]);
  PLAN.push({ nom, depart: t, debut, fin, camera, cadre: (plus.cadre || []).map(([a, d, c]) => [debut + a, d, c]), table: sur(plus.table), descend: plus.descend && [debut + plus.descend[0], plus.descend[1]], allume: plus.allume && debut + plus.allume, fils: plus.fils && plus.fils.map(x => debut + x) });
  t = fin;
}
export const DUREE = Math.round((t + .6) * 30) / 30, BOUCLES = PLAN.map(p => ({ nom: p.nom, debut: p.debut, fin: p.fin }));
const PIECES = [...new Set(GESTES.flatMap(g => g.pieces))];
export const SEULEMENT = PIECES.filter(n => n !== 'accus');
const DE_LA_TABLE = PLAN.flatMap(p => p.table), DESCEND = PLAN.find(p => p.descend).descend, ALLUME = PLAN.find(p => p.allume).allume, FILS = PLAN.find(p => p.fils).fils;
const CAMERAS = PLAN.flatMap((p, i) => [[i ? p.depart : -1, VOYAGE, p.camera], ...p.cadre]);

export function etat(t) {
  const ecarte = {}, fondu = {}, clair = {}, monte = HAUT * (1 - doux((t - DESCEND[0]) / DESCEND[1]));
  let table = 0, bouge = null; for (const [d, v] of DE_LA_TABLE) { const k = doux((t - d) / 1.2); table += (v - table) * k; if (t >= d && t < d + 1.2) bouge = [d, v]; }
  for (const n of PIECES) {
    const p = [0, 0, PIEDS.includes(n) ? 0 : monte]; let vu = 0, pose = 0;
    for (const g of GESTES) if (g.pieces.includes(n)) {
      const k = 1 - doux((t - g.debut) / g.dure); for (let i = 0; i < 3; i++) p[i] += g.de[i] * k;
      if (!g.avec) { vu = borne((t - g.debut) / FONDU); pose = borne((t - g.debut - g.dure * .8) / .5); }
    }
    if (GLISSE.has(n)) p[1] += DEC * table;
    if (n === 'accus') for (let i = 0; i < 3; i++) p[i] -= ecarte.carte[i];
    ecarte[n] = p.map(rond); if (vu < 1) fondu[n] = rond(vu); if (pose < 1) clair[n] = rond(1 - pose);
  }
  let c = CAMERAS[0][2]; for (const [d, dure, v] of CAMERAS) { const k = doux((t - d) / dure); if (k) c = { orbite: c.orbite.map((x, i) => x + (v.orbite[i] - x) * k), cible: c.cible.map((x, i) => x + (v.cible[i] - x) * k) }; }
  const voyants = t < ALLUME ? [] : ['POWER', 'WIFI', ...(bouge ? (Math.floor((t - bouge[0]) / .15 + 1e-6) % 2 ? [] : [bouge[1] ? 'RIGHT' : 'LEFT']) : [table < .5 ? 'LEFT' : 'RIGHT'])];
  return { table: rond(table), ecarte, fondu, clair, fils: rond(borne((t - FILS[0]) / (FILS[1] - FILS[0]))), voyants, orbite: c.orbite.map(rond), cible: [rond(c.cible[0]), rond(c.cible[1]), rond(c.cible[2] + monte)] };
}
