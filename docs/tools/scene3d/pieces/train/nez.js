// Le nez : une coque mince et inclinée, posée sur le chariot de tête. Ses deux trous laissent voir les pions noirs du chariot, qui la centrent ; deux vis la tiennent par-dessous.
import { maille, union, moins, commun, symetrique, pousse, cylindre, prisme, pave } from './outils.js';
import { VIS_NEZ, PIONS_NEZ } from './cotes.js';
import { HAUT_NEZ } from './chariot.js';

export function volume(c) {
  const P = c.porteuse, z = c.zPorteuse, plan = (e = 0) => [[-7.5 + e, -11.9 + e, .4], [-7.5 + e, 11.9 - e, .4], [-3.2, 11.5 - e, 2], [5.2 - e, 8 - e, 2.2], [7.1 - e, 4.4 - e * .6, 2], [7.1 - e, -4.4 + e * .6, 2], [5.2 - e, -8 + e, 2.2], [-3.2, -11.5 + e, 2]];
  const profil = [[-7.5, 8.4], [-7.5, 12, .5], [7.2, 8.15, .5], [7.2, 6.9, .3], [3.6, 7.3], [-3.6, 7.7]];
  let s = commun(.45, prisme('z', plan(), 5, 14, 0), prisme('y', profil, -13, 13, 0));
  const dedans = commun(.4, prisme('z', plan(1.15), 5, 14, 0), pousse(prisme('y', [[-7.5, 3], [-7.5, 12], [7.2, 8.15], [7.2, 3]], -13, 13, 0), 0, 0, -1.25));
  s = moins(.25, s, dedans);
  // le passage de roue : une lèvre ronde, qui gonfle un peu le flanc
  const arche = commun(.5, cylindre('y', [0, z], P.D / 2 + .95, 7.4, 10.1, .4), prisme('x', [[7, 7], [7, 11], [12.2, 8.6], [12.2, 7]], -6, 6, 0));
  s = union(1.3, s, symetrique(arche));
  s = union(.5, s, ...VIS_NEZ.map(v => cylindre('z', v, 2, HAUT_NEZ + .03, 10.8, .1)));
  const roue = symetrique(cylindre('y', [0, z], P.D / 2 + .5, 5.5, 14, 0));
  return moins(.12, s, roue, symetrique(pave(-4.95, 4.95, 6, 12.6, 0, z + 1.85 + .3, .3)), ...VIS_NEZ.map(v => cylindre('z', v, 1.02, 0, 9.9, 0)), ...PIONS_NEZ.map(v => cylindre('z', v, 1.12, 0, 15, 0)));
}
export const geometrie = (c, detail = 'moyen') => maille(`nez ${c.cle}`, detail, () => volume(c));
export function build(T, { cotes, detail = 'fin', matieres }) { return new T.Mesh(geometrie(cotes, detail), matieres.blanc); }
