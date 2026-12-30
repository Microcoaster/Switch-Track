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
  // la tête : arrondie derrière et dessus, à fond plat ; le fût, étroit derrière et large contre la garniture ; le pied et ses deux blocs
  const tete = commun(.5, prisme('y', [[0, 9.3], [0, H, .4], [-2.2, H, 2.5], [-4.6, H - .9, 1.9], [-4.65, 10.2, 1.6], [-3.6, 8.5, 1.6], [-1.6, 8.7, .8]], -4, 4, 0), prisme('z', [[.1, -2.12], [.1, 2.12], [-2, 2.12, 2], [-4.7, 1.55, 1.3], [-4.7, -1.55, 1.3], [-2, -2.12, 2]], 7, 14, 0));
  const fut = commun(.25, prisme('y', [[0, 0], [0, 10], [-3.7, 10], [-3.55, 8, 3], [-3.35, 5], [-3.45, 2.4, 3], [-4.35, 0]], -4, 4, 0), prisme('z', [[-.02, -1.95], [-.02, 1.95], [-.62, 1.95, .3], [-1.25, 1.32, .5], [-2.4, 1.12], [-5, 1.12], [-5, -1.12], [-2.4, -1.12], [-1.25, -1.32, .5], [-.62, -1.95, .3]], -1, 11, 0));
  const pied = union(.5, prisme('x', [[-1.1, 1.9, .5], [-1.5, 0], [1.5, 0], [1.1, 1.9, .5]], -4.35, -.04, .3), prisme('x', [[-1.86, 2.75, .2], [-2.2, 0], [2.2, 0], [1.86, 2.75, .2]], -2.1, -.03, .15));
  const col = prisme('x', [[-2.05, 9.6], [-1.2, 7.4], [1.2, 7.4], [2.05, 9.6]], -3.3, -.02, .3);         // sous la tête, la coque s'affine
  let s = union(.6, tete, fut, col); s = union(.7, s, pied);
  s = commun(0, commun(0, s, demi('x', 0, -1)), demi('z', 0, 1));                                                                  // le plan de contact avec la garniture
  const creux = [];
  for (const c of [-1, 1]) {
    creux.push(cylindre('y', [hx, hz], .72, c > 0 ? 1.1 : -5, c > 0 ? 5 : -1.1, 0));
    for (let i = 0; i < 4; i++) creux.push(tige([-2.7 + i * .72, c * (1.72 - i * .02), 8.05], [-2.7 + i * .72, c * 2.42, 9.1], .25, .27));       // les petites dents sous la tête
  }
  return union(.03, moins(.12, s, ...creux), ...TENONS_COQUE.map(([a, b, c, d]) => pave(a, b, c, d, -PROFONDEUR, .5, .12)));
}
export function garniture() {
  // la silhouette vue de face, le flanc vu de côté, la forme vue de dessus : leur intersection, puis le baquet, qui suit la silhouette à distance constante
  const droite = courbe([[.75, 12.95], [1.55, 12.55], [1.95, 11.5], [1.7, 10.35], [1.08, 9.4], [1.2, 8.6], [2.05, 7.95], [2.95, 7.1], [3.4, 5.8], [3.42, 4.2], [3.55, 2.4], [3.75, 0]]), pleine = [...droite, ...droite.slice().reverse().map(([y, z]) => [-y, z])];
  const flanc = [[.02, -.01], [.02, 13], ...courbe([[.72, 13], [1.12, 12.2], [1.12, 10.8], [.86, 9.6], [.95, 8.7], [1.5, 7.85], [2.4, 7], [3, 6.2], [2.76, 5.1], [2.26, 4.1], [1.98, 3], [2.15, 2], [2.8, 1.32], [3.7, 1.15], [4.6, 1.75], [5.3, 2.6], [5.95, 3.3]]), [6.4, 3.12, .2], [6.4, -.01]];
  const bord = courbe([[0, 2.45], [.6, 2.95], [1.5, 3.32], [2.8, 3.6], [4.4, 3.72], [6.7, 3.75]]), plan = e => [...bord.map(([x, y]) => [x, y - e]), ...bord.slice().reverse().map(([x, y]) => [x, e - y])];
  const corps = commun(.16, commun(.16, prisme('x', pleine, .02, 6.6, 0), prisme('y', flanc, -4, 4, 0)), prisme('z', plan(0), -1, 14, 0));
  const dedans = commun(0, prisme('x', retrait(contour(pleine), .5), .5, 9, 0), prisme('z', plan(.5), -1, 15, 0));
  const dos = commun(.55, dedans, prisme('y', [[.72, 14], [.72, 1.7, 1], [2.4, .85, .8], [4.75, .95, .4], [4.75, 14]], -5, 5, 0));
  const jambes = [-1, 1].map(c => union(0, tige([4, c * 1.28, 1.75], [8, c * 1.28, 1.85], .86), pave(4.4, 8, c * 1.28 - .86, c * 1.28 + .86, 1.8, 9, 0)));
  const s = moins(.2, corps, dos, ...jambes, pave(4.5, 8, -.9, .9, 2.65, 9, 0));
  return union(.03, s, ...TENONS_GARNITURE.map(([a, b, c, d]) => pave(a, b, c, d, -PROFONDEUR, .5, .12)));
}
export const geometries = { coque: (c, detail = 'moyen') => maille('coque', detail, coque), garniture: (c, detail = 'moyen') => maille('garniture', detail, garniture) };
export function build(T, { cotes, detail = 'fin', matieres }) { const g = new T.Group(); g.add(new T.Mesh(geometries.coque(cotes, detail), matieres.blanc), new T.Mesh(geometries.garniture(cotes, detail), matieres.garniture)); return g; }
