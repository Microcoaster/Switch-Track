// Les objets de l'interface : tracé de voie, lampe, bouton à maintenir, arrêt d'urgence.
// Leur dessin est dans les <template> de index.html, leur allure dans style.css.
import { copie, el, pose, classe, inerte } from '../outils.js';
import { COTE, bloque } from '../regles.js';

const NOMS = { ...COTE, libre: 'VOIE LIBRE' };
export const voie = () => copie('t-voie');
export function lampe(p, taille = '') { const b = copie('t-lampe'); b.dataset.p = p; if (taille) b.classList.add(taille); b.setAttribute('aria-label', NOMS[p]); return b; }
export function touche(p, taille) { const b = lampe(p, taille), t = el('div', { class: 'touche' }, el('span', { class: 'touche-nom', 'aria-hidden': 'true', text: NOMS[p] }), b); return { racine: t, b }; }
export const tenir = (texte, plus = '') => el('button', { type: 'button', class: 'tenir ' + plus }, el('span', { text: texte }));
export const marque = n => el('i', { class: 'marque', 'data-m': n });

// Le tracé : la voie en place s'allume, et seulement quand le module l'a confirmée.
export function peintVoie(svg, e) {
  const place = e.position === 'unknown' ? 'inconnue' : e.position;
  pose(svg, 'data-pos', e.bouge ? 'bouge' : place);
  pose(svg, 'data-train', e.train); pose(svg, 'data-mort', !e.enLigne); pose(svg, 'data-arret', e.enLigne && e.arret);
}
export function glisse(svg, m) { const k = String(m.table.valeur() ?? .5); if (svg.style.getPropertyValue('--k') !== k) svg.style.setProperty('--k', k); }

// Une lampe de voie : pleine, en place ; clignotement rapide, la table y va ; lent, position inconnue ; anneau, ordre parti.
export function allume(b, p, e, cle) {
  const vivant = !bloque(e, 'voie'), { envoi } = e.m;
  classe(b, 'on', vivant && !e.bouge && e.position === p);
  classe(b, 'vite', vivant && e.bouge && e.cible === p);
  classe(b, 'lent', vivant && e.genre === 'inconnu');
  classe(b, 'eteint', !vivant);
  classe(b, 'envoi', !!envoi && envoi.cle === cle && Date.now() - envoi.t > 150);
  inerte(b, !vivant); pose(b, 'aria-pressed', e.enLigne && !e.bouge && e.position === p ? 'true' : 'false');
}
