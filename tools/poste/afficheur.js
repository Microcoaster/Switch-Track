// L'afficheur du boîtier : une ligne de terminal. Tout ce que la page a à dire passe par elle, et par rien d'autre.
import { $, pose } from './outils.js';

// Les phrases des modules partagés, ramenées à la largeur de l'écran.
const COURTS = [
  [/est à jour\.$/, 'À jour'], [/^La mise à jour n’a pas abouti/, 'Mise à jour ratée'], [/Wi-Fi changé\.$/, 'Wi-Fi changé'], [/^Le module change de Wi-Fi/, 'Change de Wi-Fi…'],
  [/^Il n’a pas pu rejoindre/, 'Wi-Fi refusé, ancien repris'], [/n’a pas donné de nouvelles/, 'Pas de nouvelles du module'], [/est retiré\.$/, 'Module retiré'],
  [/^Arrêt tenté/, 'Arrêt tenté, coupe le courant'], [/^Coupe l’alimentation/, 'Coupe le courant du module'], [/^Séquence en cours\. Maintiens/, 'En séquence, tiens VOIE LIBRE'], [/^Il n’a pas répondu/, 'Pas de réponse'], [/^Le mode changera/, 'Quand le train sera passé'],
  [/^Trop vite/, 'Trop vite, recommence'], [/^Trop d’essais/, 'Attends cinq minutes'], [/^Il vient de revenir/, 'Revenu en ligne, recommence'],
  [/^Confirme d’abord que/, 'Confirme la voie libre d’abord'], [/^Ce n’est pas le bon code/, 'Mauvais code'], [/^Le serveur a refusé/, 'Refusé, réessaie'], [/^Réglage refusé/, 'Réglage refusé'],
];
const court = texte => COURTS.find(([r]) => r.test(texte))?.[1] || texte;
const GRAVE = /refus|Refus|Pas de réponse|pas répondu|pas démarré|ratée|injoignable|Pas de nouvelles|Coupe|tenté|bloqué$|abandonnée|muet|Mauvais|inconnue|non confirmé/;

// ───────────── les annonces des modules partagés ─────────────
let recue = null;
const zone = $('annonce');
new MutationObserver(() => { const texte = zone.textContent; if (texte && !zone.hidden) recue = { texte, fin: Date.now() + 4000, gros: null }; }).observe(zone, { childList: true, characterData: true, subtree: true, attributes: true });
// Une annonce ne cache jamais un arrêt ou une mise à jour commencés après elle.
export function notif(e) {
  if (!recue || Date.now() > recue.fin) return '';
  const gros = e.arret || e.nonConfirme ? 'arret' : e.maj !== null ? 'maj' : ''; recue.gros ??= gros;
  if (gros && gros !== recue.gros) recue = null;
  return recue?.texte || '';
}

// ───────────── la frappe ─────────────
const calme = matchMedia('(prefers-reduced-motion: reduce)'), lignes = new Map();
function ligne(p) {
  let l = lignes.get(p);
  if (!l) { const s = document.createElement('span'), c = document.createElement('i'); s.className = 'tape'; c.className = 'curseur'; p.replaceChildren(s, c); lignes.set(p, l = { s, texte: null, suite: 0 }); }
  return l;
}
// Le texte se tape en moins de 0,4 s ; ce qui est commun avec l'ancien reste en place.
export function affiche(p, brut, ton = '') {
  const l = ligne(p), texte = court(brut);
  pose(p, 'data-ton', ton || (GRAVE.test(texte) ? 'arret' : null));
  if (l.texte === texte) return;
  const avant = l.s.textContent; l.texte = texte; p.dataset.texte = texte; $('a-etat').textContent = texte;
  p.style.setProperty('--n', Math.max(texte.length, 16));
  cancelAnimationFrame(l.suite);
  if (calme.matches || !p.offsetParent) { l.s.textContent = texte; return; }
  let k = 0; while (k < avant.length && avant[k] === texte[k]) k++;
  const pas = Math.min(20, 360 / Math.max(1, texte.length - k)), t0 = performance.now(), deja = k;
  const frappe = t => { const n = Math.min(texte.length, deja + 1 + Math.floor((t - t0) / pas)); l.s.textContent = texte.slice(0, n); if (n < texte.length) l.suite = requestAnimationFrame(frappe); };
  frappe(t0);
}
