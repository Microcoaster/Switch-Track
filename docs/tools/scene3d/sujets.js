// Ce que train.html sait montrer : le train, un porte-roues, un wagon, ou n'importe quelle pièce du catalogue à son nom.
import * as T from 'three';
import { train, voie, cotes, matieres, CATALOGUE } from './pieces/train/index.js';

export async function sujet(nom, vue) {
  const g = new T.Group(), detail = vue.detail || 'fin';
  if (CATALOGUE[nom]) { const f = CATALOGUE[nom]; g.add(new T.Mesh(f.geo(cotes(vue.cotes), detail), matieres(vue.couleurs)[f.matiere])); return g; }
  const t = train({ detail, cotes: vue.cotes, couleurs: vue.couleurs }); g.add(t.groupe);
  t.place(t.plat, vue.x || 0); if (vue.eclate) t.eclate(vue.eclate, vue.ecart);
  if (vue.releve) for (const n of t.noeuds) if (vue.releve.includes(n.name)) t.ouvre(n, 1);
  if (nom === 'train') { if (vue.voie !== false) g.add(voie({ x0: -152, x1: 26, detail, cotes: vue.cotes }).groupe); return g; }
  // une partie du train : on cache le reste. `garde` liste des noms de véhicule, de sous-ensemble ou de pièce.
  if (nom === 'partie') { const garde = n => vue.garde.every(q => [].concat(q).some(r => [n.name, n.userData.piece, n.userData.sous, n.userData.ensemble].some(v => String(v).startsWith(r)))); for (const n of t.noeuds) if (garde(n) === !!vue.sauf) for (const m of n.children.filter(m => m.isMesh)) m.removeFromParent(); return g; }
  throw new Error(`sujet inconnu : ${nom}. Les pièces : ${Object.keys(CATALOGUE).join(', ')}`);
}
