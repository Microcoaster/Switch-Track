// Les animations : chaque film donne l'état de la scène à l'instant t, en secondes, et rien d'autre.
// Aucune horloge : la même valeur de t donne toujours la même image. Tous les films bouclent.
import { DETECTEUR } from '../../../tools/pupitre/maquette.js';
import { PAS_WAGON, WAGONS } from './circuit.js';

const borne = u => Math.max(0, Math.min(1, u)), doux = u => { u = borne(u); return u * u * (3 - 2 * u); };

// une grandeur donnée à quelques instants, [t, valeur], reliée sans à-coup et sans dépassement
function courbe(cles) {
  const n = cles.length, pente = i => (cles[i + 1][1] - cles[i][1]) / (cles[i + 1][0] - cles[i][0]);
  const m = cles.map((_, i) => { if (i === 0) return pente(0); if (i === n - 1) return pente(n - 2); const a = pente(i - 1), b = pente(i); return a * b <= 0 ? 0 : 2 * a * b / (a + b); });
  return t => {
    if (t <= cles[0][0]) return cles[0][1]; if (t >= cles[n - 1][0]) return cles[n - 1][1];
    let i = 0; while (cles[i + 1][0] < t) i++;
    const h = cles[i + 1][0] - cles[i][0], u = (t - cles[i][0]) / h, a = cles[i][1], b = cles[i + 1][1];
    return (2 * u ** 3 - 3 * u * u + 1) * a + (u ** 3 - 2 * u * u + u) * m[i] * h + (3 * u * u - 2 * u ** 3) * b + (u ** 3 - u * u) * m[i + 1] * h;
  };
}
// les voyants de la carte, comme le programme les allume : LEFT ou RIGHT clignote tant que la table bouge
function voyants(t, table, vers, train) {
  const l = ['POWER', 'WIFI'], coup = Math.floor(t / .3 + 1e-6) % 2 === 0;
  if (vers) { if (coup) l.push(vers); } else l.push(table < .5 ? 'LEFT' : 'RIGHT');
  if (train && train.x > DETECTEUR[0] - 6 && train.x - (WAGONS - 1) * PAS_WAGON - 24 < DETECTEUR[0] + 6) l.push('TRAIN');
  return l;
}

// ── le cycle complet : le train arrive par la voie déviée et sort à droite ; la table passe à LEFT ;
// il revient, monte dans le spike, redescend et repart ; la table revient à RIGHT.
const ALLER = courbe([[0, -730], [2.2, 130], [4.6, 1290]]), RETOUR = courbe([[5.6, 1290], [7.4, 420], [8.6, -160], [9.9, -470], [11.2, -160], [12.4, 420], [14.2, 1290]]);
// ── la table seule : LEFT, RIGHT, LEFT
// ── le train franchit l'aiguillage par la voie déviée, au-dessus du détecteur
const PASSAGE = courbe([[0, -430], [4, 1010]]);

export const FILMS = {
  cycle: { vue: 'ensemble', duree: 16, etat(t) {
    const train = t < 4.6 ? { voie: 'deviee', x: ALLER(t) } : t > 5.6 && t < 14.2 ? { voie: 'directe', x: RETOUR(t) } : null;
    const vers = t >= 4.2 && t < 5.4 ? 'LEFT' : t >= 14.2 && t < 15.4 ? 'RIGHT' : null, table = t < 9 ? 1 - doux((t - 4.2) / 1.2) : doux((t - 14.2) / 1.2);
    return { train, table, voyants: voyants(t, table, vers, train) };
  } },
  bascule: { vue: 'module', duree: 4.8, etat(t) {
    const vers = t >= .6 && t < 1.8 ? 'RIGHT' : t >= 3 && t < 4.2 ? 'LEFT' : null, table = t < 2.4 ? doux((t - .6) / 1.2) : 1 - doux((t - 3) / 1.2);
    return { train: null, table, voyants: voyants(t, table, vers, null) };
  } },
  passage: { vue: 'train-aiguillage', duree: 4, etat(t) { const train = { voie: 'deviee', x: PASSAGE(t) }; return { train, table: 1, voyants: voyants(t, 1, null, train) }; } },
};

// l'état complet d'un film à l'instant t (ramené dans sa durée), prêt pour Studio.image()
export function instant(film, t) { const f = FILMS[film]; return f.etat(((t % f.duree) + f.duree) % f.duree); }
