// Le message bref du bas, et les deux zones lues par les lecteurs d'écran.
import { $, cache } from '../outils.js';

let minuteur = 0;
export function annonce(texte) {
  const a = $('annonce');
  clearTimeout(minuteur);
  a.textContent = texte; cache(a, false);
  minuteur = setTimeout(() => { cache(a, true); a.textContent = ''; }, 4000);
}

const dernier = {};
// `fort` : interrompt la lecture en cours. Réservé aux arrêts, au serveur perdu et aux refus.
export function lit(texte, fort) {
  const zone = fort ? 'a-alerte' : 'a-etat';
  if (dernier[zone] === texte) return;
  dernier[zone] = texte; $(zone).textContent = texte;
  if (!fort) { dernier['a-alerte'] = ''; $('a-alerte').textContent = ''; }
}
