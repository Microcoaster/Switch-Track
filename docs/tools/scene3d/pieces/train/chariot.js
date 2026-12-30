// Le chariot de tête : l'essieu avant du train. Il porte le nez, et sa douille reçoit les deux roulements du timon du premier wagon.
import { maille, union, moins, symetrique, commun, cylindre, prisme } from './outils.js';
import { traverse } from './chassis.js';
import { VIS_NEZ, PIONS_NEZ } from './cotes.js';

export const APPUI = 4.6, HAUT_NEZ = 7.05;                       // l'appui des têtes de vis ; l'épaulement où le nez se pose
export const BOUT = 10.4;                                         // le bout des deux pions, visible dans les trous du nez
export function volume(c) {
  const zt = c.zAttelage, x0 = c.xDouille, [vx, vy] = VIS_NEZ[0], [px, py] = PIONS_NEZ[0];
  const w = Math.min(5.7, c.Y - 3.85);                                                                  // le flanc s'arrête avant le moyeu du porte-roues
  const flanc = prisme('z', [[-8.9, -.5], [-8.9, 5.6, 1.4], [-7.6, 7.4, 1.4], [-5.1, 7.4, .6], [-4.95, w, .3], [-.6, w, .8], [-.4, 4.6, .5], [3.2, 3.2, .6], [3.2, -.5]], 3, 6.5, .4);
  let s = symetrique(union(.35, flanc, traverse(c), cylindre('z', [vx, vy], 2.1, 4, HAUT_NEZ, .2), cylindre('z', [px, w - .95], .9, 4, 7.4, .1), cylindre('z', [px, py], 1.05, 6.8, BOUT, .12)));
  // dessous : un bloc à pans, plus étroit en bas, au nez arrondi ; un coin incliné le relie à la grosse bague de la douille
  const bloc = commun(.3, prisme('y', [[3.95, 6.9, .3], [3.95, .5, 1.3], [.4, .2, 2], [-6.4, .2], [-6.4, 6.9]], -4, 4, 0), prisme('x', [[-2.6, 7], [-2.15, .1], [2.15, .1], [2.6, 7]], -8, 5, 0));
  const coin = commun(.1, prisme('y', [[-5.5, .25], [-7.45, -.42], [-8.15, .3], [-8.15, 2], [-5.5, 2]], -3, 3, 0), prisme('z', [[-5.4, -1.7], [-8.3, -1.3], [-8.3, 1.3], [-5.4, 1.7]], -2, 3, 0));
  s = union(.2, s, cylindre('x', [0, zt], 3.75, x0, -5, .4), bloc); s = union(.06, s, coin);
  const b = c.xTimon[1] - c.premier + c.galet.B / 2 + .5;                                               // le fond de la douille
  return moins(.05, s, cylindre('x', [0, zt], c.galet.D / 2 + .05, x0 - 2, b, 0), ...VIS_NEZ.flatMap(v => [cylindre('z', v, 1.96, 0, APPUI, 0), cylindre('z', v, 1.12, 0, 9, 0)]));
}
export const geometrie = (c, detail = 'moyen') => maille(`chariot ${c.cle}`, detail, () => volume(c));
export function build(T, { cotes, detail = 'fin', matieres }) { return new T.Mesh(geometrie(cotes, detail), matieres.noir); }
