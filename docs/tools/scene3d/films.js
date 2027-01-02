// Les animations : chaque film donne l'état de la scène à l'instant t, en secondes, et rien d'autre.
// Aucune horloge : la même valeur de t donne toujours la même image. Tous les films bouclent.
// monter.py en fait les animations de docs/anim.
//
// Les durées de la table sont celles du programme : 1,2 s pour un changement de voie (MOVE_MS, la durée
// simulée de l'ESP32 nu), 2 s laissées au train pour dégager (clearMs), une LED qui s'allume et s'éteint
// toutes les 150 ms.
import * as T from 'three';
import { DETECTEUR } from '../../../tools/pupitre/maquette.js';
import { ESSIEU, PAS_WAGON, QUEUE, WAGONS, XS, spike } from './circuit.js';
import { DUREE, etat as montage } from './montage.js';
import { Studio } from './studio.js';

const COUP = .15, DEGAGE = 2, MOUVEMENT = 1.2, JUSTE = 1e-6;
const borne = u => Math.max(0, Math.min(1, u)), doux = u => { u = borne(u); return u * u * u * (u * (6 * u - 15) + 10); };       // vitesse et accélération nulles aux deux bouts
const glisse = (t, debut) => doux((t - debut) / MOUVEMENT), bouge = (t, debut) => t >= debut && t < debut + MOUVEMENT;

// les LED de la carte, comme le programme les allume : LEFT ou RIGHT clignote tant que la table bouge
function voyants(debut, table, vers, train) {
  const l = ['POWER', 'WIFI'];
  if (vers) { if (Math.floor(debut / COUP + JUSTE) % 2 === 0) l.push(vers); } else l.push(table < .5 ? 'LEFT' : 'RIGHT');
  if (train && train.x > DETECTEUR[0] - 6 && train.x + QUEUE < DETECTEUR[0] + 6) l.push('TRAIN');
  return l;
}

// ── le cycle complet : « Spike derrière le train » dans src/circuit.h ──
// Le train arrive par la voie déviée et sort à droite. La table passe à LEFT derrière lui. Il recule,
// monte dans le spike, redescend et repart ; la table revient à RIGHT.
// Il roule à vitesse constante sur le plat. Dans le spike il ralentit comme un objet lancé : sa vitesse
// ne dépend que de la hauteur moyenne de ses wagons. Le mouvement est dessiné, pas mesuré.
const VITESSE = 560, SOMMET = -470, LOIN = 900;
const hauteur = x => { let h = 0; for (let i = 0; i < WAGONS; i++) h += spike(XS - (x + ESSIEU - i * PAS_WAGON))[1] - spike(0)[1]; return Math.max(0, h) / WAGONS; };
const MONTEE = (() => {                                          // [temps avant le sommet, x], du sommet jusqu'au plat
  const H = hauteur(SOMMET), l = [[0, SOMMET]]; let x = SOMMET, t = 0;
  while (x < 40) { const pas = x < SOMMET + 1 ? .02 : .5; const v = VITESSE * Math.sqrt(Math.max(0, 1 - hauteur(x + pas / 2) / H)); t += pas / v; x += pas; l.push([t, x]); }
  return l;
})();
const DEMI = MONTEE.at(-1)[0];
function autour(dt) {                                            // x à dt secondes du sommet, avant ou après : le mouvement est symétrique
  dt = Math.abs(dt); if (dt >= DEMI) return MONTEE.at(-1)[1] + (dt - DEMI) * VITESSE;
  let a = 0, b = MONTEE.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (MONTEE[m][0] <= dt) a = m; else b = m; }
  const [t0, x0] = MONTEE[a], [t1, x1] = MONTEE[b]; return x0 + (x1 - x0) * (dt - t0) / (t1 - t0);
}
const CYCLE = (() => {
  const depart = -300, vu1 = (DETECTEUR[0] - depart) / VITESSE;  // le nez du train passe au détecteur
  const gauche = vu1 + DEGAGE, sommet = gauche + MOUVEMENT - .25 + DEMI + (LOIN - 40) / VITESSE;
  const vu2 = sommet + DEMI + (DETECTEUR[0] - 40) / VITESSE, droite = vu2 + DEGAGE, entree = droite + MOUVEMENT + .3;
  const avant = 520 / VITESSE;                                   // il entre dans le cadre avant la fin : la boucle le reprend en marche
  return { depart, gauche, sommet, droite, duree: Math.round((entree + avant) * 30) / 30 };
})();

// ── la table seule : LEFT, RIGHT, LEFT ──
// Les deux vis de la table sont cachées : claires, elles ne se voient qu'à LEFT, au bout des glissières, et semblent sortir de nulle part.
const SANS_VIS = ['vis_table'];
const REPOS = .9, ALLER = REPOS / 2, RETOUR = ALLER + MOUVEMENT + REPOS;

// ── la carte seule, un tour complet sur elle-même ──
// Debout sur son bord avant, elle tourne autour de la verticale, un peu moins vite quand elle est de face.
const SANS_CARTE = ['chassis', 'passerelle', 'pieds_droite', 'pieds_gauche', 'socle', 'table', 'tige', 'verin', 'vis', 'vis_table', 'voies_fixes', 'support', 'vis_carte', 'fils_verin', 'fils_detecteur', 'detecteur'];
const CENTRE = [50, 30, -7];
const tour = u => 360 * u - 12 * Math.sin(4 * Math.PI * u);

export const FILMS = {
  cycle: { vue: 'module', duree: CYCLE.duree, camera: { decor: 'circuit', orbite: [-41, 20, 1185], cible: [-10, 365, 219], focale: 41 }, etat(t) {
    const { depart, gauche, sommet, droite, duree } = CYCLE;
    let train = { voie: 'deviee', x: depart + VITESSE * t };
    if (t > duree - 1.2) train = { voie: 'deviee', x: depart + VITESSE * (t - duree) };
    else if (train.x > LOIN) { train = { voie: 'directe', x: autour(t - sommet) }; if (train.x > LOIN) train = null; }
    const table = t < sommet ? 1 - glisse(t, gauche) : glisse(t, droite), [debut, vers] = bouge(t, gauche) ? [gauche, 'LEFT'] : bouge(t, droite) ? [droite, 'RIGHT'] : [0, null];
    return { train, table, cache: SANS_VIS, voyants: voyants(t - debut, table, vers, train) };
  } },
  bascule: { vue: 'module', duree: 2 * (REPOS + MOUVEMENT), camera: { orbite: [-72, 35, 392], cible: [207, 392, 54], focale: 45 }, etat(t) {
    const table = t < RETOUR ? glisse(t, ALLER) : 1 - glisse(t, RETOUR), [debut, vers] = bouge(t, ALLER) ? [ALLER, 'RIGHT'] : bouge(t, RETOUR) ? [RETOUR, 'LEFT'] : [0, null];
    return { train: null, table, cache: SANS_VIS, voyants: voyants(t - debut, table, vers, null) };
  } },
  carte: { vue: 'module', duree: 6, camera: { orbite: [-90, 21, 246], cible: [230, 397, 58], focale: 50 }, etat(t) {
    const a = tour(t / FILMS.carte.duree);
    return { train: null, table: 0, cache: SANS_CARTE, ecarte: { carte: [0, 0, 22] }, voyants: ['POWER', 'WIFI', 'LEFT'], tourne: { carte: [CENTRE, a] } };
  } },
  montage: { vue: 'montage', duree: DUREE, camera: { focale: 45, ombre: 420 }, etat: t => ({ train: null, ...montage(t) }) },
};

// l'état complet d'un film à l'instant t (ramené dans sa durée), caméra comprise, prêt pour Studio.image()
export function instant(film, t) { const f = FILMS[film]; return { ...f.camera, ...f.etat(((t % f.duree) + f.duree) % f.duree) }; }

// Un réglage de plus, pour les films : tourne = { carte: [centre, angle] } met la pièce debout, puis la
// fait tourner autour de la verticale, en degrés, sans déplacer son centre.
const NOIR = new T.Color('#252528'), CLAIR = new T.Color('#9aa1aa');
const etat = Studio.prototype.etat;
Studio.prototype.etat = function (vue) {
  etat.call(this, vue);
  for (const g of Object.values(this.pieces)) g.rotation.set(0, 0, 0);
  // le film du montage : accus à part, pièces claires qui foncent une fois posées, fils du capteur qui se déroulent
  const accus = this.maquette.pieces.carte.getObjectByName('accus'); accus.position.set(...(vue.ecarte?.accus || [0, 0, 0])); if (vue.fondu?.accus === 0) accus.visible = false;
  for (const [n, g] of Object.entries(this.pieces)) { if (vue.fondu?.[n] === 0) g.visible = false; g.traverse(o => { if (o.material?.userData.noir) o.material.color.copy(NOIR).lerp(CLAIR, vue.clair?.[n] || 0); if (o.name === 'fil') o.geometry.setDrawRange(0, Math.round((vue.fils ?? 1) * o.geometry.index.count / 6) * 6); }); }
  for (const [n, [centre, angle]] of Object.entries(vue.tourne || {})) {
    const g = this.pieces[n], c = new T.Vector3(...centre); g.position.add(c);
    g.rotation.set(Math.PI / 2, 0, angle * Math.PI / 180, 'ZXY'); g.position.sub(c.applyEuler(g.rotation));
  }
};
