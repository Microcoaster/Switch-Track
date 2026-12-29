// Les gestes proposés dans « À traiter », reliés à ce qu'ils font.
import { modules, change, metDeCote, compris } from './etat.js';
import { choisitVoie, libere, rearme, rearmeTous, commande, arrete, dire } from './ordres.js';
import { demandeRetrait } from './vues/fenetres.js';

let relie = () => {};
export const surRelie = f => { relie = f; };

export function fais(a, ids, ou, bouton) {
  const ms = ids.map(id => modules.get(id)).filter(Boolean), m = ms[0], o = { ou, bouton };
  switch (a.fait) {
    case 'relie': return relie();
    case 'cote': return metDeCote(ids);
  }
  if (!m) return;
  switch (a.fait) {
    case 'maintiens': return dire(m, 'Maintiens une seconde', ou, 3000);
    case 'rearme': return ms.length > 1 ? rearmeTous(ms) : rearme(m, o);
    case 'libere': return libere(m, o);
    case 'voie': return choisitVoie(m, a.position, o);
    case 'stop': return arrete(m, ou);
    case 'renvoie': return m.muet && commande(m, m.muet.ordre, { ...o, cle: 'renvoie' });
    case 'ignore': m.muet = null; return change();
    case 'compris': return compris(m, a.quoi);
    case 'retire': return demandeRetrait(m);
  }
}
