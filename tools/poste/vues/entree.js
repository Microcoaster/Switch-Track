// Une entrée de « À traiter » : le module, la cause, et le bouton qui la résout.
// Le même composant sert dans la file et en tête du module ouvert (.ici).
import { $, el, ecrit, pose, classe, maintien, aLAppui, cache } from '../outils.js';
import { modules } from '../etat.js';
import { lienModule } from '../url.js';
import { ditIci } from '../ordres.js';
import { fais } from '../actions.js';
import { marque, tenir, touche } from './pieces.js';

function bouton(a, ids, ou) {
  const nom = ids.length === 1 ? modules.get(ids[0])?.titre : '';
  const dit = b => { if (nom) b.setAttribute('aria-label', `${a.texte}, ${nom}`); return b; };
  if (a.genre === 'lien') return dit(el('a', { class: a.plein ? 'btn trait' : 'btn nu', href: a.href, text: a.texte }));
  if (a.genre === 'lampe') { const { racine, b } = touche(a.position, 'm'); b.setAttribute('aria-label', `${b.getAttribute('aria-label')}, ${nom}`); if (a.lent) b.classList.add('lent'); b.addEventListener('click', () => fais(a, ids, ou, b)); return racine; }
  if (a.genre === 'tenir') {   // VOIE LIBRE est le même voyant que dans le module ; l'anneau vide dit qu'il se maintient
    const { racine, b } = a.libre ? touche('libre', 'm') : (k => ({ racine: k, b: k }))(tenir(a.texte));
    if (a.libre) { b.classList.add('faible'); b.setAttribute('aria-label', `Maintenir une seconde : ${a.texte}, ${nom}`); } else dit(b);
    maintien(b, { fin: () => fais(a, ids, ou, b), court: () => fais({ fait: 'maintiens' }, ids, ou, b) });
    return racine;
  }
  const b = dit(el('button', { type: 'button', class: a.genre === 'nu' ? 'btn nu' : 'btn', text: a.texte }));
  if (a.appui) aLAppui(b, () => fais(a, ids, ou, b)); else b.addEventListener('click', () => fais(a, ids, ou, b));
  return b;
}

let numero = 0;
// `r.mince` : son module est ouvert à côté, avec ses boutons. Une ligne suffit ici.
export function creeEntree(ou) {
  const lien = el('a'), nom = el('h3', { class: 'traite-nom', tabindex: '-1' }), dit = el('p', { class: 'traite-dit' }), agir = el('div', { class: 'traite-agir' });
  const racine = el(ou === 'panneau' ? 'div' : 'li', { class: 'traite' + (ou === 'panneau' ? ' ici' : '') }, nom, dit, agir);
  let signature = '', deplie = false;
  const suite = 'suite-' + ++numero;
  const x = {
    racine, ids: [],
    peint(r) {
      x.ids = r.ids;
      const seul = r.ids.length === 1 ? modules.get(r.ids[0]) : null, reponse = seul ? ditIci(seul, ou) : r.membres ? r.ids.map(i => modules.get(i)).filter(Boolean).map(m => [m, ditIci(m, ou)]).filter(([, t]) => t).map(([m, t]) => `${m.titre} : ${t}`)[0] || '' : '';
      pose(racine, 'data-niveau', r.niveau); pose(racine, 'data-perdu', !!r.perdu); pose(racine, 'data-doute', r.rang === 1);
      classe(racine, 'regle', false); classe(racine, 'mince', !!r.mince);
      ecrit(dit, reponse || r.mince || r.dit); classe(dit, 'dit', !!reponse);
      const s = JSON.stringify([r.actions, r.ids, r.nom, deplie, r.niveau, !!r.mince]);
      if (s === signature) return;
      const foyer = agir.contains(document.activeElement); signature = s;
      if (seul) { lien.href = lienModule(seul.id); ecrit(lien, r.nom); nom.replaceChildren(marque(r.niveau), lien); } else nom.replaceChildren(marque(r.niveau), r.nom);
      classe(agir, 'duo', r.actions.some(a => a.genre === 'lampe' || a.libre)); classe(racine, 'large', r.actions.length > 2 || !!r.membres);
      agir.replaceChildren(...(r.mince ? [] : r.actions).map(a => bouton(a, r.ids, ou)));
      racine.querySelector('.traite-suite')?.remove();
      if (r.membres) {
        const b = el('button', { type: 'button', class: 'btn nu', 'aria-expanded': String(deplie), 'aria-controls': suite, text: deplie ? 'Replier' : 'Voir un par un' });
        b.addEventListener('click', () => { deplie = !deplie; x.peint(r); agir.lastElementChild.focus(); });
        agir.append(b);
        if (deplie) racine.append(el('ul', { class: 'traite-suite', id: suite }, ...r.membres.map(k => el('li', {}, el('a', { href: lienModule(k.id), text: k.nom }), el('div', { class: 'traite-suite-agir' }, ...r.suite.map(a => bouton(a, [k.id], ou)))))));
      }
      if (foyer) x.foyer();
    },
    // Après un geste, le clavier va sur le nom : jamais sur le bouton suivant, que la touche encore tenue actionnerait.
    foyer() { (ou === 'panneau' ? $('panneau-nom') : lien.isConnected ? lien : nom).focus({ preventScroll: true }); },
    // Réglée : la plaque se vide, puis s'en va.
    regle(mot) { signature = ''; classe(racine, 'regle', true); ecrit(dit, mot); classe(dit, 'dit', false); agir.replaceChildren(); racine.querySelector('.traite-suite')?.remove(); },
    cache(oui) { cache(racine, oui); },
  };
  return x;
}
