// Le châssis d'un wagon : un bloc à quatre lobes sous la caisse, une traverse vers les deux porte-roues,
// le timon devant, le crochet derrière. Trois variantes :
//   avant    le timon porte deux roulements, qui entrent dans la douille du chariot de tête
//   milieu   le timon finit en rotule, prise dans le crochet du wagon de devant
//   arriere  la même rotule, et une plaque de fin à la place du crochet
import { maille, union, moins, symetrique, pave, cylindre, prisme, sphere, tige, pousse } from './outils.js';
import { VIS_CAISSE } from './cotes.js';

export const DESSOUS = 2, DESSUS = 7.42, APPUI = 4.35;           // le bas, le plan de pose de la caisse, l'appui des têtes de vis
export const ROTULE = 2.1;

export function traverse(c) {                                    // de part et d'autre : le bras et le tourillon du porte-roues
  const y = c.Y - 3, z = c.zPorteuse;
  return union(.06, union(.35, pave(-1.9, 1.9, 0, y - 1.35, z - 1.5, z + 1.55, .25), cylindre('y', [0, z], 1.95, y - 1.9, y - .67, .15)), cylindre('y', [0, z], 1.5, y - 2, y + .55, .1));
}
export function volume(c, type = 'milieu') {
  const zt = c.zAttelage, Y = c.Y;
  const bloc = prisme('z', [[2.6, 0], [2.6, 4.2, .8], [5.3, 6.5, .9], [8.2, 6.9, 1.2], [9.3, 6.4, 1.5], [10.6, 7.1, 1.2], [14.6, 7.1, 1.7], [16.6, 5.2, 1.2], [16.6, 3, 1.1], [15, 2.1, .4], [15, 0]].flatMap((p, i, t) => i === 0 || i === t.length - 1 ? [] : [p]).concat([[15, -.5], [2.6, -.5]]), DESSOUS, DESSUS, .45);
  const oreille = union(.25, pave(5.7, 8.5, 5.5, Y + 1.1, 3.7, 6.5, .3), prisme('y', [[5.45, 4], [5.45, 5.7], [6.4, 6.6], [7.8, 6.6], [8.65, 5.7], [8.65, 4], [7.8, 3.05], [6.4, 3.05]], Y + .7, Y + 2.9, .22));
  let s = symetrique(union(.3, bloc, oreille, traverse(c)));
  s = union(.35, s, pave(-1.7, 4, -1.75, 1.75, 2.35, 5.7, .3));
  s = union(.2, s, cylindre('y', [1.45, 2.3], 1.05, -2.3, 2.3, .2));                                    // la nervure ronde en travers
  // le timon : une embase, un fourreau carré ouvert vers l'avant, une tige
  s = union(.3, s, pave(13.6, 17.4, -1.9, 1.9, 2.25, 5.5, .25), pave(14, 21.6, -1.75, 1.75, 5.05, 7.3, .2), cylindre('x', [0, zt], 1.55, 17, 19.4, .2));
  if (type === 'avant') {
    const [a, b] = c.xTimon, h = c.galet.B / 2, r = c.galet.d / 2 - .05;
    s = union(.05, s, cylindre('x', [0, zt], 1.05, 19, a - h, .05), cylindre('x', [0, zt], 1.55, a - h - 1, a - h - .06, .1), cylindre('x', [0, zt], r, a - h - .5, b + h + .35, .15), cylindre('x', [0, zt], 1.3, a + h + .06, b - h - .06, .1));
  } else s = union(.45, s, tige([18, 0, zt], [c.xRotule - 1, 0, zt], 1.1, .95), sphere([c.xRotule, 0, zt], ROTULE));
  // derrière : le bras, puis le crochet ou la plaque de fin
  const xc = c.xCrochet;
  if (type === 'arriere') s = union(.25, s, pave(-4.6, -1, -1.7, 1.7, 2.7, 5.7, .25), pave(-5.35, -4.2, -2.85, 2.85, 2.3, 6.15, .3));
  else s = union(.4, s, prisme('z', [[-1, -1.85], [-1, 1.85], [xc + 2.4, 1.35], [xc + 2.4, -1.35]], 2.6, 5.4, .25), cylindre('z', [xc, 0], 3.25, 2.75, 5.05, .3));
  // ce qui est creusé
  const trous = [pave(3.8, 6.1, -1.15, 1.15, 0, 3.3, .2), pave(17.6, 23, -1.2, 1.2, 5.6, 6.8, .12), ...VIS_CAISSE.flatMap(v => [cylindre('z', v, 2.25, 0, APPUI, 0), cylindre('z', v, 1.12, 0, 9, 0)])];
  if (type === 'arriere') trous.push(pave(-3.7, -2.5, -1.05, 1.05, 0, 9, .15));
  else {
    const f = xc + 4.2; trous.push(pave(f, f + 1.75, -.95, .95, 0, 9, .15), pave(f + 2.25, f + 3.7, -1.1, 1.1, 0, 9, .15));
    trous.push(sphere([xc, 0, zt], ROTULE + .1), cylindre('z', [xc, 0], ROTULE - .35, 0, 9, 0), prisme('z', [[xc - .7, -1.55], [xc - .7, 1.55], [xc - 5, 3.1], [xc - 5, -3.1]], 0, 9, 0));
  }
  return moins(.16, s, ...trous);
}
export const geometrie = (c, type, detail = 'moyen') => maille(`chassis ${c.cle} ${type}`, detail, () => volume(c, type));
export function build(T, { cotes, type = 'milieu', detail = 'fin', matieres }) { return new T.Mesh(geometrie(cotes, type, detail), matieres.timon); }
