// Une roue : un petit roulement à billes du commerce, flasqué des deux côtés. Son axe est z, son centre à l'origine.
// La bague extérieure roule sur le rail et tourne avec ses flasques ; la bague intérieure reste sur l'axe.
import { tour } from './outils.js';

const N = { fin: 72, moyen: 48, leger: 28 };

// La bande de contact, au milieu de la bague extérieure, est polie par le rail.
function geometries({ D, d, B, abri = .15 }, detail = 'moyen') {                 // abri : l'ombre où se trouvent ses faces, une fois montée
  const R = D / 2, h = B / 2, c = .11, bi = d / 2 + (R - d / 2) * .32, lev = R - Math.max(.26, (R - d / 2) * .2), n = N[detail] || 48, k = .55;
  const face = s => [[lev, s * h, abri * .6], [R - c, s * h], [R - c * .3, s * (h - c * .3)], [R, s * (h - c)]];
  const flasque = s => [[bi + .07, s * (h - .34), 1], [bi + .07, s * (h - .08), abri + .3], [lev - .06, s * (h - .08), abri], [lev - .03, s * (h - .13), .8], [lev, s * (h - .13), .8]];
  const ext = tour([...flasque(-1), ...face(-1), [R, -k], [R, -k, 0, 1], [R, k, 0, 1], [R, k], ...face(1).reverse(), ...flasque(1).reverse(), [bi + .07, -(h - .34), 1]], n);
  const a = d / 2, int = tour([[a, -h + .1], [a + .1, -h, abri], [bi - .07, -h, abri], [bi, -h + .07, 1], [bi, h - .07, 1], [bi - .07, h, abri], [a + .1, h, abri], [a, h - .1], [a, -h + .1]], n);
  return { ext, int };
}

const memo = new Map(), une = (p, detail) => { const c = JSON.stringify([p, detail]); if (!memo.has(c)) memo.set(c, geometries(p, detail)); return memo.get(c); };
export const bague = { exterieure: (p, detail) => une(p, detail).ext, interieure: (p, detail) => une(p, detail).int };

// Un roulement complet, prêt à poser.
export function build(T, { D = 5, d = 2, B = 2.5, detail = 'fin', matieres }) {
  const g = new T.Group(); for (const [n, geo] of Object.entries(une({ D, d, B }, detail))) { const m = new T.Mesh(geo, matieres.acier); m.name = n; g.add(m); } return g;
}
