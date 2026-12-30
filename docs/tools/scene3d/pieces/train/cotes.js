// Toutes les cotes du train, en millimètres. Le reste s'en déduit : changer l'entraxe ou le rayon des rails
// déplace les roues, donc les porte-roues et les traverses.
//
// Repère d'un wagon : x vers l'avant, y vers la gauche, z vers le haut ; l'origine est au milieu des deux rails,
// à la verticale de l'essieu. La caisse et le timon sont donc devant l'origine, le crochet derrière.
export const COTES = {
  entraxe: 19,            // entre les axes des deux rails
  rail: 1.6,              // rayon d'un rail
  pas: 38.5,              // d'un wagon au suivant
  premier: 33.6,          // du chariot de tête au premier wagon
  wagons: 3,
  porteuse: { D: 6, d: 2, B: 2.5 },       // roulement type MR62
  galet: { D: 5, d: 2, B: 2.5 },          // roulement type MR52 : guidage, anti-soulèvement et timon
  jeu: .02,               // entre une roue et son rail
};

export function cotes(c = {}) {
  const k = { ...COTES, ...c, porteuse: { ...COTES.porteuse, ...c.porteuse }, galet: { ...COTES.galet, ...c.galet } };
  k.Y = k.entraxe / 2;                                           // un rail
  k.zPorteuse = k.rail + k.porteuse.D / 2 + k.jeu;               // l'axe de la roue porteuse, et celui des traverses
  k.yGalet = k.rail + k.galet.D / 2 + k.jeu;                     // l'axe du galet, compté depuis le rail
  k.zDessous = -(k.rail + k.galet.D / 2 + k.jeu);                // l'axe de la roue anti-soulèvement
  k.zAttelage = 3.9;                                             // l'axe du timon, de la rotule et du crochet
  k.xCrochet = -10;                                              // le centre du crochet
  k.xRotule = k.pas + k.xCrochet;                                // le centre de la rotule
  k.xDouille = -10.9;                                            // l'entrée de la douille du chariot de tête
  k.xTimon = [k.premier - 10.1, k.premier - 3.4];                // les deux roulements du timon de tête
  k.cle = [k.entraxe, k.rail, k.pas, k.premier, k.porteuse.D, k.galet.D].join('/');
  return k;
}
// la caisse et ses quatre places
export const PLANCHER = [10.15, 8.8];                            // rangée arrière, rangée avant
export const PLACES = [[-3.06, 1, 0], [-3.06, -1, 0], [12.3, 1, 1], [12.3, -1, 1]].map(([x, c, r]) => ({ x, y: c * 6.43, z: PLANCHER[r], cote: c, rangee: r }));
export const VIS_CAISSE = [[11.65, 4.7], [11.65, -4.7], [6.3, 4.7], [6.3, -4.7]];
export const VIS_NEZ = [[-6.2, 4.7], [-6.2, -4.7]];              // les vis qui tiennent le nez, par-dessous
export const PIONS_NEZ = [[-2.2, 5.2], [-2.2, -5.2]];            // les deux pions noirs qu'on voit dans les trous du nez
export const CHARNIERE = [-2.55, 0, 10.7];                       // l'axe du harnais, depuis le pied du siège
