// « À traiter ». Rien n'y bouge sous le doigt : tant que le pointeur ou le clavier y est,
// chaque entrée garde sa place ; les nouvelles s'ajoutent à la fin.
import { $, el, ecrit, cache, aligne, surveille, onTient } from '../outils.js';
import { modules, change } from '../etat.js';
import { deCote, mots } from '../regles.js';
import { creeEntree } from './entree.js';

const zone = $('file'), liste = $('entrees'), vues = new Map(), partis = new Map();   // partis : entrées réglées, encore là un instant
const occupee = surveille(liste, 1000);
let ordre = [];

export function dessineFile({ x, ms, entrees, vue, regles }) {
  const vide = x.recus && !ms.length && !x.perdu, t = performance.now();
  cache(zone, vide); if (vide) return;
  const nouvelles = new Map(entrees.map(r => [r.cle, r])), couverts = new Set(entrees.flatMap(r => r.ids)), n = entrees.reduce((k, r) => k + r.ids.length, 0);

  // ce qui n'y est plus : réglé, sauf si le module est encore là sous une autre forme (groupe, serveur perdu)
  let suivant = null;
  for (const [cle, v] of vues) if (!nouvelles.has(cle)) {
    const foyer = v.racine.contains(document.activeElement), i = ordre.indexOf(cle);
    vues.delete(cle);
    if (foyer) suivant = ordre.slice(i + 1).concat(ordre.slice(0, i)).find(c => nouvelles.has(c)) || '';
    if (x.perdu || cle === 'serveur' || v.ids.some(id => couverts.has(id))) { v.racine.remove(); continue; }
    v.regle(v.ids.some(id => modules.has(id) && deCote(modules.get(id), x)) ? 'Laissé de côté' : v.ids.some(id => modules.has(id)) ? 'Réglé' : 'Retiré'); partis.set(cle, { v, fin: t + 1200 }); setTimeout(change, 1230);
  }
  for (const [cle, p] of partis) if (nouvelles.has(cle) || x.perdu || (t > p.fin && !onTient())) { partis.delete(cle); if (nouvelles.has(cle)) vues.set(cle, p.v); else p.v.racine.remove(); }

  // l'ordre : celui de la gravité, ou celui qui est déjà à l'écran si quelqu'un est dessus
  const voulu = entrees.map(r => r.cle), encore = ordre.filter(c => nouvelles.has(c) || partis.has(c));
  if (occupee() || onTient()) {
    ordre = [...encore, ...voulu.filter(c => !encore.includes(c))];
    if (!onTient()) ordre = [...ordre.filter(c => nouvelles.get(c)?.niveau === 1), ...ordre.filter(c => nouvelles.get(c)?.niveau !== 1)];
  } else { ordre = [...voulu]; encore.forEach((c, i) => { if (partis.has(c)) ordre.splice(Math.min(i, ordre.length), 0, c); }); }

  for (const r of entrees) { let v = vues.get(r.cle); if (!v) vues.set(r.cle, v = creeEntree('file')); try { v.peint(vue.id && r.cle === vue.id ? { ...r, mince: mots(modules.get(vue.id), x, regles.get(vue.id)) + ', ouvert à côté' } : r); } catch (e) { console.error(r.cle, e); } }
  aligne(liste, ordre.map(c => (vues.get(c) || partis.get(c)?.v)?.racine).filter(Boolean));
  if (suivant !== null) { if (suivant) vues.get(suivant).foyer(); else $('file-titre').focus(); }

  ecrit($('file-compte'), n && !x.perdu ? String(n) : '');
  const rien = $('rien'), cote = ms.filter(m => deCote(m, x)).length, marque = !x.recus && !x.perdu ? 'attente' : `rien ${cote}`;
  cache(liste, !ordre.length); cache(rien, !!ordre.length);
  if (rien.dataset.marque !== marque) {
    rien.dataset.marque = marque;
    if (marque === 'attente') rien.replaceChildren(el('span', { class: 'attente-ligne', style: 'display:block;width:60%' }));
    else { const p = new URLSearchParams(location.search); p.set('filtre', 'hors'); rien.replaceChildren('Rien à traiter.', ...(cote ? [' ', el('a', { href: '?' + p + '#/', 'data-filtre': 'hors', text: `${cote} ${cote > 1 ? 'modules laissés' : 'module laissé'} de côté.` })] : [])); }
  }
}
