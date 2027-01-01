// Un tronçon de voie droite pour présenter le train, fait des vraies pièces de voie (pieces/voie/voie.js).
import * as T from 'three';
import { cotes as calcule } from './cotes.js';
import { troncon, PAS_TRAVERSE, COULEURS } from '../voie/voie.js';

export { PAS_TRAVERSE };
// { groupe, traverses, matieres, repere } : la voie de x0 à x1, et la fonction que `place` attend
export function voie({ x0 = -180, x1 = 60, detail = 'moyen', cotes = {}, rail = COULEURS.rail, noir = COULEURS.noir, geo } = {}) {
  const c = calcule(cotes), gris = new T.MeshStandardMaterial({ color: rail, roughness: .36, metalness: .25 }), sombre = new T.MeshStandardMaterial({ color: noir, roughness: .62 }), repere = s => ({ p: [s, 0, 0], t: [1, 0, 0], n: [0, 0, 1] });
  const { groupe, traverses } = troncon({ c: { Y: c.Y, rail: c.rail }, repere, s0: x0, s1: x1, premiere: (x1 - x0 - 8) % PAS_TRAVERSE / 2 + 4, gris, noir: sombre, detail, geo });
  return { groupe, traverses, matieres: [gris, sombre], repere };
}
