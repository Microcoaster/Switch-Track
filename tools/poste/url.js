// L'adresse de la page dit tout de la vue : recharger ou partager ne perd rien.
//   /poste/?filtre=traiter&q=quai&tri=gravite&demo=1#/MC-ST-06BE3C/sequence
// Le module est dans le « # » parce que ajouter.js, repris tel quel, en dépend.

export const FILTRES = ['tous', 'traiter', 'ligne', 'hors', 'auto'];
export const TRIS = ['nom', 'gravite', 'activite'];
export const SECTIONS = ['detecteur', 'sequence', 'test', 'module'];
const ID = /^MC-[A-Z]{2}-[0-9A-F]{6}$/;

const parmi = (liste, v) => (liste.includes(v) ? v : liste[0]);

// Lit une adresse. Une valeur inconnue rend la valeur par défaut, jamais une erreur.
export function lisAdresse({ search = '', hash = '' }) {
  const p = new URLSearchParams(search), demo = p.get('demo') === '1';
  let chemin = '';
  try { chemin = decodeURIComponent(hash.replace(/^#\/?/, '')); } catch { /* adresse abîmée : la liste */ }
  const [premier = '', section = ''] = chemin.split('/'), id = ID.test(premier) ? premier : null;
  return {
    filtre: parmi(FILTRES, p.get('filtre')),
    q: (p.get('q') || '').slice(0, 40),
    tri: parmi(TRIS, p.get('tri')),
    demo,
    cas: demo ? (p.get('cas') || '').replace(/[^a-z]/g, '') : '',
    page: id ? 'module' : premier === 'ajouter' ? 'ajouter' : 'circuit',
    id,
    section: id && SECTIONS.includes(section) ? section : null,
    code: premier === 'ajouter' ? p.get('code') || '' : '',   // le QR code de l'étiquette, lu par ajouter.js
  };
}

export const lienModule = (id, section) => '#/' + id + (section ? '/' + section : '');

// L'inverse : l'adresse la plus courte qui décrit cette vue.
export function ecrisAdresse(v) {
  const p = new URLSearchParams();
  if (v.filtre && v.filtre !== 'tous') p.set('filtre', v.filtre);
  if (v.q) p.set('q', v.q);
  if (v.tri && v.tri !== 'nom') p.set('tri', v.tri);
  if (v.demo) p.set('demo', '1');
  if (v.demo && v.cas) p.set('cas', v.cas);
  if (v.page === 'ajouter' && v.code) p.set('code', v.code);
  const cherche = p.toString();
  return (cherche ? '?' + cherche : '') + (v.page === 'module' ? lienModule(v.id, v.section) : v.page === 'ajouter' ? '#/ajouter' : '#/');
}
