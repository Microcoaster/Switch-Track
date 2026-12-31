// Le porte-roues : une pièce en C qui entoure le rail et tient trois roulements, un dessus, un dehors, un dessous.
// Il est fait de deux demi-coquilles, avant et arrière, serrées par deux petites vis : c'est ainsi qu'on y met les roulements.
//
// Repère local : l'origine est au centre du rail, x vers l'avant, y vers l'extérieur de la voie, z vers le haut.
import { maille, union, moins, commun, demi, pave, cylindre, prisme, tige } from './outils.js';

export const VIS = [[2.62, 2.5], [2.62, -2.85]];                // y et z des deux vis ; leur axe est x
export const FACE_VIS = 3.45;                                    // le plan où leur tête s'appuie
const JOINT = .025;                                              // le jour entre les deux moitiés

export function volume(c, moitie, tete = 1) {                    // tete : 1, les vis entrent par l'avant ; -1, par l'arrière
  const { rail: r, zPorteuse: zp, yGalet: yg, zDessous: zd, porteuse: P, galet: G } = c, e = yg + G.D / 2, haut = zp + 1.85;
  // la selle autour de la roue porteuse, avec son arche au-dessus du rail
  const selle = prisme('x', [[-3, 2.95, .3], [-3, haut, .55], [2.85, haut, .55], [2.85, .5], [1.5, .5]], -4.7, 4.7, .38);
  // le logement du galet : une face tombante en haut, une face droite percée d'une fenêtre
  const corps = commun(.25, prisme('x', [[1.2, 3.85], [2.75, 3.85, .3], [e - .62, 2.2, .45], [e - .62, -3.05, .55], [4.6, -3.3], [1.2, -3.3]], -4, 4, 0), prisme('z', [[-3.62, 1], [-3.62, 4.4, .5], [-3.15, 9], [3.15, 9], [3.62, 4.4, .5], [3.62, 1]], -9, 9, 0));
  // la mâchoire, sous le rail
  const machoire = prisme('z', [[-3.05, -2.7, 1], [-3.05, 4.9, .8], [3.05, 4.9, .8], [3.05, -2.7, 1]], zd - 1.55, -2.2, .4);
  const nez = commun(.1, prisme('y', [[-.95, 1.75], [0, zp - 1], [.95, 1.75]], 3.6, e - .62 + .1, .12), demi('z', 1.6, 1));     // le petit chevron, sur la tête de l'axe du galet
  const bosses = [cylindre('y', [0, zp + .1], 1.22, 1, 4.2, .14), cylindre('y', [0, zd], .92, 1, 5.7, .14)];                               // le bout des deux axes couchés
  const languette = pave(-1.15, 1.15, -3.35, -2.2, zd - 1.2, zd - .55, .12);
  const pivot = cylindre('y', [0, zp], 2.15, -3.45, -2, .12);                                                                          // le moyeu tourné vers le châssis
  let s = union(.3, selle, corps, machoire); s = union(.12, s, nez, ...bosses, languette, pivot);
  const passage = union(0, tige([-9, 0, 0], [9, 0, 0], r + .72), tige([-9, 0, .25], [9, 0, .25], r + .72), prisme('x', [[-9, -2.35], [0, -r - .72], [0, r + .97], [-9, 3]], -9, 9, 0));     // le rail et ses attaches passent là
  const p = P.D / 2 + .22, g = G.D / 2 + .22, b = P.B / 2 + .14, h = G.B / 2 + .14;
  s = moins(.1, s, passage,
    prisme('z', [[-p, -b, .5], [-p, b, .5], [p, b, .5], [p, -b, .5]], 0, haut + 2, 0),
    union(0, cylindre('z', [0, yg], g, -h, h, .05), pave(-2.2, 2.2, yg, e + 2, -h - .02, h + .42, .3)),
    prisme('z', [[-g, -b, .5], [-g, b, .5], [g, b, .5], [g, -b, .5]], zd - 4, 0, 0));
  s = moins(.12, s, pave(tete > 0 ? FACE_VIS : -6, tete > 0 ? 6 : -FACE_VIS, .9, 3.4, -.5, 3.42, .15));       // du côté des têtes de vis, la jambe de la selle s'arrête plus haut
  // les trois axes, les vis, le pivot
  s = moins(.05, s, cylindre('y', [0, zp], P.d / 2 + .01, -1.95, 2.5, 0), cylindre('z', [0, yg], G.d / 2 + .01, -2.12, 2.12, 0), cylindre('y', [0, zd], G.d / 2 + .01, -2.28, 1.98, 0),
    cylindre('y', [0, zp], 1.84, -4, -2.28, 0), ...VIS.map(v => cylindre('x', v, .56, tete > 0 ? -3 : -9, tete > 0 ? 9 : 3, 0)));
  // la face d'appui des vis, puis la coupe au plan de joint
  s = moins(.05, s, ...VIS.map(v => cylindre('x', v, 1.02, tete > 0 ? FACE_VIS : -9, tete > 0 ? 9 : -FACE_VIS, 0)));
  return moitie ? commun(.09, s, demi('x', moitie * JOINT, moitie)) : s;
}
// La demi-coquille du côté gauche ; moitie vaut 1 pour l'avant, -1 pour l'arrière.
export const coquille = (c, moitie, detail = 'moyen', tete = 1) => maille(`coquille ${c.cle} ${moitie} ${tete}`, detail, () => volume(c, moitie, tete));

export function build(T, { cotes, detail = 'fin', matieres }) { const g = new T.Group(); for (const m of [1, -1]) g.add(new T.Mesh(coquille(cotes, m, detail), matieres.noir)); return g; }
