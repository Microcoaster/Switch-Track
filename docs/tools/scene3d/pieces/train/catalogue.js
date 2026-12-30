// Toutes les pièces du train : leur nom, leur rôle, leur matière, et la fonction qui les fabrique.
// `deduit` signale ce que ni les photos ni le kit ne montrent, et qui est donc une hypothèse.
import * as R from './roulement.js';
import * as V from './vis.js';
import { coquille } from './porte_roues.js';
import * as chassis from './chassis.js';
import * as chariot from './chariot.js';
import * as nez from './nez.js';
import * as caisse from './caisse.js';
import { geometries as siege } from './siege.js';
import * as harnais from './harnais.js';

const axes = c => ({ porteuse: [c.porteuse.d, 4.4], galet: [c.galet.d, 4.2], dessous: [c.galet.d, 4.2] });
export const CATALOGUE = {
  chariot:           { nom: 'Chariot de tête', famille: 'Châssis', matiere: 'noir', role: "Le premier essieu du train. Il porte le nez, et sa douille reçoit le timon du premier wagon : l'ensemble peut pivoter sur lui-même dans les torsions de la voie.", geo: (c, d) => chariot.geometrie(c, d) },
  nez:               { nom: 'Nez', famille: 'Carrosserie', matiere: 'blanc', role: 'La coque inclinée qui ferme le train vers l\'avant. Vissée par-dessous sur le chariot de tête.', geo: (c, d) => nez.geometrie(c, d) },
  chassis_avant:     { nom: 'Châssis avant', famille: 'Châssis', matiere: 'timon', role: 'La structure du premier wagon. Son timon porte deux roulements qui tournent dans la douille du chariot de tête.', geo: (c, d) => chassis.geometrie(c, 'avant', d) },
  chassis_milieu:    { nom: 'Châssis milieu', famille: 'Châssis', matiere: 'timon', role: 'La structure du wagon du milieu : timon à rotule devant, crochet derrière.', geo: (c, d) => chassis.geometrie(c, 'milieu', d) },
  chassis_arriere:   { nom: 'Châssis arrière', famille: 'Châssis', matiere: 'timon', role: 'La structure du dernier wagon : timon à rotule devant, plaque de fin derrière.', geo: (c, d) => chassis.geometrie(c, 'arriere', d) },
  caisse:            { nom: 'Caisse', famille: 'Carrosserie', matiere: 'blanc', role: 'Le plancher à deux niveaux, le mur avant et les flancs. Elle porte quatre sièges et couvre le châssis.', geo: (c, d) => caisse.geometrie(c, d) },
  coque_siege:       { nom: 'Coque de siège', famille: 'Sièges', matiere: 'blanc', role: 'Le dossier rigide. Sa tête porte l\'axe du harnais.', geo: (c, d) => siege.coque(c, d) },
  garniture:         { nom: 'Garniture de siège', famille: 'Sièges', matiere: 'garniture', role: "L'assise et le dossier, moulés à la forme d'un passager, avec deux creux pour les jambes.", geo: (c, d) => siege.garniture(c, d) },
  harnais_gauche:    { nom: 'Harnais gauche', famille: 'Sièges', matiere: 'fil', role: 'Retient le passager. Il pivote sur la tête du siège et se relève vers l\'arrière.', geo: (c, d) => harnais.geometrie(c, 1, d) },
  harnais_droit:     { nom: 'Harnais droit', famille: 'Sièges', matiere: 'fil', role: 'Le même, en miroir : la boucle fermée est toujours du côté du couloir.', geo: (c, d) => harnais.geometrie(c, -1, d) },
  coquille_avant:    { nom: 'Demi-coquille avant', famille: 'Porte-roues', matiere: 'grenu', role: 'La moitié avant du porte-roues. Avec l\'autre, elle entoure le rail et emprisonne les trois axes.', geo: (c, d, t) => coquille(c, 1, d, t) },
  coquille_arriere:  { nom: 'Demi-coquille arrière', famille: 'Porte-roues', matiere: 'grenu', role: 'La moitié arrière du porte-roues. Les deux petites vis se prennent dedans.', geo: (c, d, t) => coquille(c, -1, d, t) },
  roue_porteuse:     { nom: 'Roue porteuse', famille: 'Roues', matiere: 'acier', role: 'La bague extérieure d\'un roulement. Elle roule sur le dessus du rail et porte le poids.', geo: (c, d) => R.bague.exterieure(c.porteuse, d) },
  roue_laterale:     { nom: 'Roue de guidage', famille: 'Roues', matiere: 'acier', role: 'La bague extérieure d\'un roulement. Elle roule sur le flanc extérieur du rail et garde le train centré.', geo: (c, d) => R.bague.exterieure({ ...c.galet, abri: .6 }, d) },
  roue_dessous:      { nom: 'Roue anti-soulèvement', famille: 'Roues', matiere: 'acier', role: 'La bague extérieure d\'un roulement. Elle roule sous le rail et empêche le train de décoller.', geo: (c, d) => R.bague.exterieure({ ...c.galet, abri: .6 }, d) },
  roulement_timon:   { nom: 'Roulement du timon', famille: 'Attelage', matiere: 'acier', role: 'Deux roulements enfilés sur le timon avant : ils laissent le premier wagon tourner sur lui-même derrière le chariot.', geo: (c, d) => R.bague.exterieure(c.galet, d) },
  bague_porteuse:    { nom: 'Bague intérieure, roue porteuse', famille: 'Roues', matiere: 'acier', role: 'La partie fixe du roulement, serrée sur l\'axe.', geo: (c, d) => R.bague.interieure(c.porteuse, d) },
  bague_galet:       { nom: 'Bague intérieure', famille: 'Roues', matiere: 'acier', role: 'La partie fixe du roulement, serrée sur l\'axe.', geo: (c, d) => R.bague.interieure(c.galet, d) },
  axe_porteuse:      { nom: 'Axe de roue porteuse', famille: 'Roues', matiere: 'visserie', deduit: true, role: 'Une goupille d\'acier, prise entre les deux demi-coquilles.', geo: (c, d) => V.goupille(...axes(c).porteuse, d) },
  axe_lateral:       { nom: 'Axe de roue de guidage', famille: 'Roues', matiere: 'visserie', deduit: true, role: 'Une goupille d\'acier verticale, prise entre les deux demi-coquilles.', geo: (c, d) => V.goupille(...axes(c).galet, d) },
  axe_dessous:       { nom: 'Axe de roue anti-soulèvement', famille: 'Roues', matiere: 'visserie', deduit: true, role: 'Une goupille d\'acier, prise entre les deux demi-coquilles.', geo: (c, d) => V.goupille(...axes(c).dessous, d) },
  vis_coquille:      { nom: 'Vis fendue', famille: 'Visserie', matiere: 'visserie', role: 'Serre les deux moitiés du porte-roues.', geo: (c, d) => V.fendue({ L: 5.2 }, d) },
  vis_caisse:        { nom: 'Vis M2 × 4', famille: 'Visserie', matiere: 'visserie', role: 'Six pans creux. Tient la caisse sur le châssis, par-dessous.', geo: (c, d) => V.sixPans({ L: 4 }, d) },
  vis_nez:           { nom: 'Vis M2 × 5', famille: 'Visserie', matiere: 'visserie', role: 'Six pans creux. Tient le nez sur le chariot de tête, par-dessous.', geo: (c, d) => V.sixPans({ L: 5 }, d) },
};
