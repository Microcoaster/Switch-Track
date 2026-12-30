// Le harnais : un seul fil plié, articulé sur la tête du siège. L'origine est sur l'axe, x va vers l'avant.
// Deux bras partent des moyeux et tiennent la barre de ventre. Côté extérieur la barre finit libre ;
// côté couloir elle revient en boucle jusqu'au moyeu. Il y a donc un modèle gauche et un modèle droit.
import { maille, union, moins, miroir, fil, tige, cylindre, prisme, pave } from './outils.js';

export const OUVERT = -1.9;                                      // l'angle du harnais relevé, en radians
export function volume() {                                       // le modèle d'un siège de gauche : l'extérieur est du côté y > 0
  const r = .43, R = .64, hexa = Array.from({ length: 6 }, (_, i) => [.72 * Math.cos((i + .5) * Math.PI / 3), .72 * Math.sin((i + .5) * Math.PI / 3)]);
  const moyeux = [1, -1].flatMap(c => [cylindre('y', [0, 0], .62, c > 0 ? 1.3 : -2.6, c > 0 ? 2.6 : -1.3, .1), prisme('y', hexa, c > 0 ? 1.95 : -3.5, c > 0 ? 3.5 : -1.95, .1)]);
  const bras = [fil([[-.1, 3.05, 0, .6], [1, 3.1, -.02, .52], [2.6, 3.1, -.05, r], [4.9, 3, -.1, r], [6.5, 2.92, -.9, r], [6.95, 2.88, -2.6, r], [7.05, 2.86, -5.4, .5]], 44),
    fil([[-.1, -3.05, 0, .6], [1, -3, -.02, .52], [2.6, -2.85, -.05, r], [4.8, -2.5, -.12, r], [6.35, -2.05, -.95, r], [6.9, -1.6, -2.7, r], [7.05, -1.05, -5.4, .5]], 44)];
  // la barre de ventre : du bout libre, dehors, jusqu'au bas de la boucle ; puis la boucle, qui remonte presque droit au moyeu
  const barre = fil([[4.3, 6.2, -6.75, R], [5.5, 5.75, -6.35, R], [6.6, 4.5, -5.85, R], [7.05, 2.9, -5.6, .6], [7.1, .9, -5.55, .58], [7, -1.1, -5.6, .58], [6.3, -3, -5.95, .6], [4.9, -4.3, -6.6, R], [3, -4.95, -7.2, R], [1.75, -5.05, -6.9, R], [1.15, -4.95, -5.9, R]], 70);
  const boucle = fil([[1.15, -4.95, -5.9, .55], [.62, -5.03, -4.1, .5], [.25, -4.95, -2.5, .48], [-.02, -4.4, -.9, .5], [-.1, -3.5, -.05, .6]], 34), manchon = tige([1.17, -4.95, -6], [.92, -5, -5.1], .74, .68);
  return union(.18, ...moyeux, ...bras, barre, boucle, manchon);
}
export const geometrie = (c, cote = 1, detail = 'moyen') => maille(`harnais ${cote}`, detail, () => (cote > 0 ? volume() : miroir(volume())));
export function build(T, { cotes, cote = 1, detail = 'fin', matieres }) { return new T.Mesh(geometrie(cotes, cote, detail), matieres.fil); }
