// Le harnais : un seul fil plié, articulé sur la tête du siège. L'origine est sur l'axe, x va vers l'avant.
// Deux bras partent des moyeux et tiennent la barre de ventre. Côté extérieur la barre finit libre ;
// côté couloir elle revient en boucle jusqu'au moyeu. Il y a donc un modèle gauche et un modèle droit.
import { maille, union, moins, miroir, fil, tige, cylindre } from './outils.js';

export const OUVERT = -1.9;                                      // l'angle du harnais relevé, en radians
export function volume() {                                       // le modèle d'un siège de gauche : l'extérieur est du côté y > 0
  const r = .37, R = .59;
  // le pivot : un axe rond qui entre dans la tête, puis un petit renflement d'où part le bras
  const moyeux = [1, -1].flatMap(c => [cylindre('y', [0, 0], .6, c > 0 ? 1.3 : -2.75, c > 0 ? 2.75 : -1.3, .06), tige([0, c * 2.95, 0], [.05, c * 3.12, 0], .6, .55)]);
  const bras = [fil([[0, 3.08, 0, .46], [.8, 3.1, .03, .4], [2.4, 3.1, .1, r], [4.3, 3.02, .02, r], [5.55, 2.95, -.62, r], [6.12, 2.9, -2, r], [6.3, 2.87, -3.8, .39], [6.45, 2.86, -5.3, .43]], 48),
    fil([[0, -3.08, 0, .46], [.8, -3.02, .03, .4], [2.4, -2.88, .1, r], [4.25, -2.56, .02, r], [5.45, -2.15, -.66, r], [6.05, -1.7, -2.1, r], [6.28, -1.3, -3.8, .39], [6.45, -1.05, -5.3, .43]], 48)];
  // la barre de ventre : du bout libre, coupé net, jusqu'au bas de la boucle ; puis la boucle, qui remonte presque droit au pivot
  const barre = moins(.05, fil([[3.7, 6.42, -7], [4.3, 6.2, -6.75], [5.5, 5.75, -6.35], [6.6, 4.5, -5.85], [7.05, 2.9, -5.6], [7.12, .9, -5.55], [7.05, -1.1, -5.6], [6.5, -3, -5.92], [5.1, -4.3, -6.52], [3.1, -4.95, -7.1], [1.75, -5.05, -6.85], [1.15, -4.95, -5.9]].map((p, i) => [...p, i < 3 ? .53 : R]), 76), bout([4.25, 6.22, -6.77], [-.87, .33, -.36]));
  const boucle = fil([[1.15, -4.95, -5.9, .44], [.62, -5.03, -4.1, .42], [.25, -4.95, -2.5, .41], [.02, -4.4, -.95, .42], [0, -3.5, -.08, .46]], 36), manchon = tige([1.17, -4.95, -6], [.92, -5, -5.1], .62, .57);
  return union(.12, ...moyeux, ...bras, barre, boucle, manchon);
}
// tout ce qui dépasse d'un plan : de quoi couper un fil net
const bout = (p, n) => { const l = Math.hypot(...n), [a, b, c] = n.map(v => v / l); return { b: [p[0] - 2, p[1] - 2, p[2] - 2, p[0] + 2, p[1] + 2, p[2] + 2], d: (x, y, z) => -((x - p[0]) * a + (y - p[1]) * b + (z - p[2]) * c) }; };
export const geometrie = (c, cote = 1, detail = 'moyen') => maille(`harnais ${cote}`, detail, () => (cote > 0 ? volume() : miroir(volume())));
export function build(T, { cotes, cote = 1, detail = 'fin', matieres }) { return new T.Mesh(geometrie(cotes, cote, detail), matieres.fil); }
