// La caisse d'un wagon : un plancher à deux niveaux, une jupe profonde à l'avant, un mur devant, quatre accoudoirs.
// Elle se pose sur le châssis, tenue par quatre vis venues du dessous.
import { maille, union, moins, symetrique, pave, cylindre, prisme } from './outils.js';
import { PLACES, PLANCHER, VIS_CAISSE } from './cotes.js';
import { DESSUS } from './chassis.js';
import { TENONS_COQUE, TENONS_GARNITURE, FENETRES } from './siege.js';

export function volume() {
  const [zr, za] = PLANCHER, S = [PLACES[0].x, PLACES[2].x], y = PLACES[0].y;
  const plancher = union(.15, pave(6.2, 23, -1, 12.9, za - 1.25, za, .12), pave(-7.75, 7, -1, 13.1, zr - .75, zr, .14), pave(5.8, 7, -1, 13, za - 1.2, zr - .1, .12));
  // le flanc : une bande sur toute la longueur, puis la jupe, deux fois plus haute devant que derrière
  const flanc = union(0, pave(5.8, 23.4, 11.75, 13.45, za - 1, 10.55, .16), prisme('y', [[23.3, 5.2, .3], [9.5, 5.2, .25], [7.85, 7.5, .2], [3.2, 7.5, .2], [2.4, 8.4, .2], [.7, 9.45, .2], [.7, 10], [23.3, 10]], 12.05, 13.55, .14));
  const mur = prisme('x', [[-1, 7.7], [-1, 12.9], [10.7, 12.9, .5], [13.1, 10.7, .4], [13.5, 9.8, .3], [13.5, 5.2, .3], [12, 5.2, .3], [11.2, 7.1, .5], [4.6, 7.1, .3], [3.6, 7.7, .4]], 22.1, 23.5, .16);
  const accoudoir = x => prisme('y', [[x - 4.55, 9.6], [x - 4.55, 12.35, .35], [x - .2, 12.35, .4], [x + 1.55, 10.3, .2], [x + 1.55, 9.6]], 11.05, 12.55, .16);
  const demie = union(.18, plancher, flanc, mur, ...S.map(accoudoir));
  // dessous et derrière : les renforts des sièges, le panneau arrière, les bossages des vis
  const renforts = [pave(-7.7, -5, y - 2.9, y + 3, 8.9, 10, .2), pave(-5.95, -4.7, -1, 4.9, 7.55, 9.8, .15), ...VIS_CAISSE.filter(v => v[1] > 0).map(v => cylindre('z', v, 1.9, DESSUS + .03, 8.6, .1))];
  const tunnel = union(.2, pave(-2.6, 8, -1, 2, 9.6, 11.3, .4), pave(7, 22.8, -1, 1.5, 8.4, 10.1, .35));
  let s = union(.15, demie, ...renforts, tunnel);
  const trous = [];
  for (const x of S) { for (const [a, b, c, d] of [...TENONS_COQUE, ...TENONS_GARNITURE, ...FENETRES]) trous.push(pave(x + a - .08, x + b + .08, y + c - .08, y + d + .08, 0, 20, .05)); }
  trous.push(...VIS_CAISSE.filter(v => v[1] > 0).map(v => cylindre('z', v, 1.02, 0, 8.45, 0)));
  return moins(.07, symetrique(s), ...trous.map(symetrique));
}
export const geometrie = (c, detail = 'moyen') => maille('caisse', detail, () => volume());
export function build(T, { cotes, detail = 'fin', matieres }) { return new T.Mesh(geometrie(cotes, detail), matieres.blanc); }
