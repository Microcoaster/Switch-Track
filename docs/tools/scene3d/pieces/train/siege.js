// Un siège, en deux pièces : la coque blanche, qui porte l'axe du harnais, et la garniture beige, moulée sur la forme d'un passager.
// L'origine est au sol, au milieu, au plan de contact des deux pièces ; x va vers l'avant.
import { maille, union, moins, commun, demi, pave, cylindre, prisme, contour, retrait, courbe, tige } from './outils.js';
import { CHARNIERE } from './cotes.js';

// les tenons qui entrent dans la caisse : [x0, x1, y0, y1]
export const TENONS_COQUE = [[-3.7, -2, -1.2, 1.2]], TENONS_GARNITURE = [[4.4, 5.9, -1.6, 1.6]];
export const FENETRES = [[1.2, 2.5, .7, 2.7]];                   // une fenêtre du plancher, sous la garniture, vue sur les photos de dessous
export const PROFONDEUR = 1.2;

export function coque() {
  const [hx, , hz] = CHARNIERE, H = 12.95;
  // la tête, arrondie derrière et dessus ; elle descend en creux jusqu'au fût, étroit, dont les flancs s'ouvrent vers la garniture
  const dos = [[0, H], [-1.6, H], ...courbe([[-2.6, 12.85], [-3.9, 12.2], [-4.6, 11.1], [-4.55, 10], [-3.95, 9], [-3.45, 8.1], [-3.2, 6.9], [-3.12, 5], [-3.15, 3], [-3.35, 1.5], [-3.85, 0]]), [0, 0]];
  const tete = commun(.4, prisme('z', [[.1, -2.12], [.1, 2.12], [-2, 2.12, 2], [-4.7, 1.5, 1.3], [-4.7, -1.5, 1.3], [-2, -2.12, 2]], 7, 14, 0), prisme('x', [[-1, 8.2], [-2.3, 9.95, 1], [-2.3, 14], [2.3, 14], [2.3, 9.95, 1], [1, 8.2]], -6, 1, 0));
  // le flanc : une nervure derrière, puis un panneau en creux jusqu'au plan de la garniture
  const cote = [[.02, 1.72], [-2.45, 1, .12], [-2.7, 1.22, .16], [-3, 1.24, .25], [-6, 1]];
  const fut = prisme('z', [...cote, ...cote.slice().reverse().map(([x, y]) => [x, -y, .12])], -1, 12, 0);
  // le pied : la nervure s'évase, et un bloc aux flancs inclinés remplit le bas du panneau
  const nervure = prisme('x', [[-1.45, -1], [-1.42, 0], [-1.24, 1.7, 2], [-1.1, 3.2], [1.1, 3.2], [1.24, 1.7, 2], [1.42, 0], [1.45, -1]], -6, -2.25, .1);
  const bloc = commun(.12, prisme('x', [[-1.5, 2.6, .15], [-2.15, 0], [2.15, 0], [1.5, 2.6, .15]], -2.9, -.02, 0), prisme('y', [[.1, 0], [.1, 2.95], [-2.6, 2.4, .1], [-2.35, 0]], -4, 4, 0));
  let s = commun(.22, prisme('y', dos, -4, 4, 0), union(.7, tete, union(.12, fut, nervure))); s = union(.08, s, bloc);
  s = commun(0, commun(0, s, demi('x', 0, -1)), demi('z', 0, 1));                                                                  // le plan de contact avec la garniture
  const creux = [];
  for (const c of [-1, 1]) {
    creux.push(cylindre('y', [hx, hz], .66, c > 0 ? 1.1 : -5, c > 0 ? 5 : -1.1, 0));
    creux.push(tige([-1.7, c * 3.32, hz + .75], [.6, c * 3.2, hz + .95], 1.35, 1.35));                                              // le méplat creusé devant l'axe
    for (let i = 0; i < 4; i++) creux.push(tige([-2.6 + i * .7, c * (1.42 + i * .05), 8.35], [-2.6 + i * .7, c * 2.36, 9.5], .2, .22));       // les petites dents sous la tête
  }
  return union(.03, moins(.1, s, ...creux), ...TENONS_COQUE.map(([a, b, c, d]) => pave(a, b, c, d, -PROFONDEUR, .5, .12)));
}
export function garniture() {
  // la silhouette vue de face, le flanc vu de côté, la forme vue de dessus : leur intersection, puis le baquet, qui suit la silhouette à distance constante
  const droite = courbe([[.75, 12.95], [1.55, 12.55], [1.95, 11.5], [1.7, 10.35], [1.08, 9.4], [1.2, 8.6], [2.05, 7.95], [2.95, 7.1], [3.4, 5.8], [3.42, 4.2], [3.55, 2.4], [3.75, 0]]), enface = d => [...d, ...d.slice().reverse().map(([y, z]) => [-y, z])], pleine = enface(droite);
  const onde = courbe([[1, 13], [1.5, 12.4], [1.58, 11.3], [1.34, 10.2], [1.24, 9.4], [1.42, 8.55], [2.05, 7.7], [2.72, 6.9], [3.06, 6], [3.02, 5], [2.72, 4.1], [2.4, 3.2], [2.34, 2.4], [2.7, 1.72], [3.42, 1.38], [4.15, 1.5], [4.8, 2.05], [5.4, 2.8], [5.95, 3.42], [6.4, 3.56], [6.78, 3.3], [6.86, 2.7]]);
  const flanc = [[.02, -.01], [.02, 13], ...onde, [6.86, -.01]];
  const bord = courbe([[0, 2.45], [.6, 2.95], [1.5, 3.32], [2.8, 3.6], [4.4, 3.72], [7, 3.75]]), plan = e => [...bord.map(([x, y]) => [x, y - e]), ...bord.slice().reverse().map(([x, y]) => [x, e - y])];
  const forme = e => commun(.14, commun(.5, prisme('x', e ? retrait(contour(pleine), e) : pleine, .02, 7, 0), prisme('z', plan(e), -1, 14, 0)), prisme('y', flanc, -4, 4, 0));
  // le bord marqué : tout le long de l'onde, une lèvre dépasse du flanc
  const dansLaLevre = prisme('y', retrait(contour([[-4, -4], [-4, 14], [1, 14], ...onde.slice(2), [6.86, -4]]), .52), -9, 9, 0);
  const corps = union(.12, forme(.2), moins(0, forme(0), dansLaLevre));
  const dedans = commun(.5, prisme('x', retrait(contour(pleine), .58), .5, 9, 0), prisme('z', plan(.58), -1, 15, 0));
  const dos = commun(.55, dedans, prisme('y', [[.72, 14], [.72, 1.7, 1], [2.4, .85, .8], [5.05, .95, .4], [5.05, 14]], -5, 5, 0));
  const jambes = [-1, 1].map(c => union(0, tige([4, c * 1.36, 1.75], [8, c * 1.36, 1.85], .95), pave(4.4, 8, c * 1.36 - .95, c * 1.36 + .95, 1.8, 9, 0)));
  const s = moins(.16, corps, dos, ...jambes, pave(4.8, 8, -.9, .9, 2.75, 9, 0));
  return union(.03, s, ...TENONS_GARNITURE.map(([a, b, c, d]) => pave(a, b, c, d, -PROFONDEUR, .5, .12)));
}
const FINESSE = { moyen: [.115, .006], leger: [.17, .02] };        // la lèvre ne fait que 0,2 mm : la maille courante la déchirerait
export const geometries = { coque: (c, detail = 'moyen') => maille('coque', detail, coque), garniture: (c, detail = 'moyen') => maille('garniture', FINESSE[detail] || detail, garniture) };
export function build(T, { cotes, detail = 'fin', matieres }) { const g = new T.Group(); g.add(new T.Mesh(geometries.coque(cotes, detail), matieres.blanc), new T.Mesh(geometries.garniture(cotes, detail), matieres.garniture)); return g; }
