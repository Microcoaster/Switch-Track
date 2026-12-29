// Le circuit : une rangée par module, entre la rampe des voies et celle des lampes.
import { $, el, ecrit, pose, cache, classe, copie, aligne, radios, coche, maintien, surveille, onTient } from '../outils.js';
import { modules, change } from '../etat.js';
import { GARDE, aiguillage, bloque, lis, mots, trie, trouve } from '../regles.js';
import { lienModule } from '../url.js';
import { choisitVoie, rearme, dire, ditIci } from '../ordres.js';
import { voie, lampe, tenir, marque, allume, peintVoie, glisse } from './pieces.js';

const liste = $('liste'), rangees = $('rangees'), vues = new Map(), occupee = surveille(liste, 300);
const boutonsFiltre = [...document.querySelectorAll('.filtres button')];
let demandeAvant = '', ordre = [], range = 0;

// `navigue` : change la vue et l'adresse (app.js).
export function prepareCircuit(navigue) {
  radios($('filtres'), boutonsFiltre, b => navigue({ filtre: b.dataset.f }));
  $('tri').addEventListener('change', e => navigue({ tri: e.target.value }));
  $('cherche').addEventListener('input', e => navigue({ q: e.target.value.slice(0, 40) }, 'frappe'));
  $('cherche').addEventListener('keydown', e => { if (e.key === 'Escape' && e.target.value) { e.preventDefault(); e.stopPropagation(); navigue({ q: '' }); } });
  $('tout-afficher').addEventListener('click', () => { navigue({ q: '', filtre: 'tous' }); $('circuit-titre').focus(); });
}

// Au téléphone, la bande des filtres dépasse : le filtre choisi se met en vue, et un fondu dit qu'il en reste.
const bande = $('filtres');
let filtreVu = '';
const bord = () => pose(bande, 'data-suite', bande.scrollWidth - bande.clientWidth - bande.scrollLeft > 4);
bande.addEventListener('scroll', bord, { passive: true }); new ResizeObserver(() => { filtreVu = ''; change(); }).observe(bande);
function montreFiltre(f) {
  if (filtreVu === f || !bande.clientWidth) return; filtreVu = f;
  const b = boutonsFiltre.find(k => k.dataset.f === f), z = bande.getBoundingClientRect(), r = b.getBoundingClientRect();
  if (r.right > z.right - 28) bande.scrollLeft += r.right - z.right + 28; else if (r.left < z.left) bande.scrollLeft += r.left - z.left - 12;
  bord();
}

function nouvelle(m) {
  const r = copie('t-rang'), q = s => r.querySelector(s), svg = voie(), v = { r, svg, nom: q('.rang-nom a'), etat: q('.rang-etat'), dit: q('.rang-dit'), court: q('.rang-mode-court'), mode: q('.rang-mode'), lampes: q('.rang-lampes'), l: {}, rearme: null, marque: null };
  q('.rang-voie').append(svg); v.nom.href = lienModule(m.id);
  if (!aiguillage(m)) { svg.remove(); return v; }
  for (const p of ['left', 'right']) {
    const b = v.l[p] = lampe(p);
    b.addEventListener('click', () => { const non = bloque(lis(m, contexteDe()), 'voie'); non ? dire(m, non, 'rang', 3000) : choisitVoie(m, p, { ou: 'rang', bouton: b }); });
  }
  v.rearme = tenir('Réarmer');
  maintien(v.rearme, { raison: () => { const e = lis(m, contexteDe()); return e.genre === 'perdu' ? 'Serveur injoignable' : e.enLigne && e.arret ? '' : null; }, fin: () => rearme(m, { ou: 'rang', bouton: v.rearme }), court: () => dire(m, 'Maintiens une seconde', 'rang', 3000), refus: non => dire(m, non, 'rang', 3000) });
  v.lampes.append(v.l.left, v.l.right, v.rearme);
  return v;
}
let courant = null; const contexteDe = () => courant.x;

function dessineRangee(m, { x, regles, vue }) {
  let v = vues.get(m.id); if (!v) vues.set(m.id, v = nouvelle(m));
  const e = lis(m, { ...x, perdu: false }), vrai = lis(m, x), r = x.perdu ? null : regles.get(m.id), dit = ditIci(m, 'rang'), auto = m.config ? (e.auto ? 'AUTO' : 'MANU') : '';
  pose(v.r, 'data-etat', { nonconfirme: 'arret' }[e.genre] || e.genre); pose(v.r, 'data-attend', !!r); pose(v.r, 'aria-current', vue.id === m.id ? 'true' : null);
  const phrase = mots(m, x, regles.get(m.id));
  ecrit(v.nom, m.titre); pose(v.nom, 'title', m.titre); pose(v.nom, 'aria-label', `${m.titre}, ${phrase}. Ouvrir`);
  ecrit(v.dit, dit || phrase); ecrit(v.court, auto); ecrit(v.mode, auto); classe(v.etat, 'dit', !!dit);
  const n = r && !dit ? r.niveau : 0;
  if ((v.marque ? +v.marque.dataset.m : 0) !== n) { v.marque?.remove(); v.marque = n ? marque(n) : null; if (n) v.etat.prepend(v.marque); }
  if (!aiguillage(m)) return;
  peintVoie(v.svg, e); glisse(v.svg, m);
  const arret = e.genre === 'arret';
  // les boutons changent sous le doigt : le clavier va sur le nom, jamais sur une autre commande
  if (arret === v.rearme.hidden && v.lampes.contains(document.activeElement)) v.nom.focus({ preventScroll: true });
  cache(v.rearme, !arret); pose(v.rearme, 'aria-label', `Maintenir une seconde pour réarmer, ${m.titre}`); pose(v.rearme, 'aria-disabled', x.perdu ? 'true' : null);
  for (const p of ['left', 'right']) { const b = v.l[p]; cache(b, arret); allume(b, p, vrai, 'rang' + p); pose(b, 'aria-label', `${p.toUpperCase()}, ${m.titre}`); }
}

export function dessineCircuit(d) {
  courant = d;
  const { x, ms, vue, regles, entrees } = d, vide = x.recus && !ms.length && !x.perdu, attend = !x.recus;
  cache($('vide'), !vide); cache($('circuit-tete'), vide); cache($('attente'), !attend); cache(liste, attend || vide);
  ecrit($('circuit-compte'), attend ? '' : String(ms.length)); cache($('ajouter'), attend);
  if (attend || vide) { cache($('outils'), true); cache($('aucun'), true); for (const v of vues.values()) v.r.remove(); vues.clear(); ordre = []; return; }

  // recherche, filtres, tri : inutiles avec trois modules, sauf si l'adresse en porte un
  cache($('outils'), ms.length <= 3 && vue.filtre === 'tous' && !vue.q && vue.tri === 'nom');
  coche(boutonsFiltre, boutonsFiltre.find(b => b.dataset.f === vue.filtre));
  const calme = { ...x, perdu: false };
  for (const b of boutonsFiltre) ecrit(b.querySelector('span'), String(b.dataset.f === 'traiter' ? regles.size : ms.filter(m => GARDE[b.dataset.f](m, calme)).length));
  if ($('tri').value !== vue.tri) $('tri').value = vue.tri;
  if ($('cherche').value !== vue.q && $('cherche').value.trim() !== vue.q) $('cherche').value = vue.q;

  // Une liste ne se réordonne pas sous le doigt. Hors d'un choix de l'utilisateur : toutes les cinq secondes au plus.
  const demande = [vue.filtre, vue.q, vue.tri].join('|'), t = performance.now(), choisi = demande !== demandeAvant, garde = m => GARDE[vue.filtre](m, calme) && trouve(m, vue.q);
  const voulu = trie(ms.filter(garde), vue.tri, calme).map(m => m.id);
  if (choisi || (!occupee() && !onTient() && (vue.tri === 'nom' || t - range > 5000 || voulu.length !== ordre.length))) { ordre = voulu; range = t; demandeAvant = demande; }
  else ordre = [...ordre.filter(id => modules.has(id)), ...voulu.filter(id => !ordre.includes(id))];

  for (const [id, v] of vues) if (!ordre.includes(id)) { v.r.remove(); vues.delete(id); }
  for (const id of ordre) try { dessineRangee(modules.get(id), d); } catch (e) {
    // un module dont l'état ne se dessine pas ne doit pas emporter les autres
    if (!vues.get(id)?.illisible) { console.error(id, e); vues.get(id)?.r.remove(); vues.set(id, { illisible: true, r: el('li', { class: 'rang', 'data-etat': 'hors' }, el('i', { class: 'rang-voie' }), el('div', { class: 'rang-corps' }, el('h3', { class: 'rang-nom', text: 'Module illisible' }), el('p', { class: 'rang-etat', text: id })), el('i', { class: 'rang-lampes' })) }); }
  }
  aligne(rangees, ordre.map(id => vues.get(id).r));
  montreFiltre(vue.filtre);
  cache(liste, !ordre.length); cache($('aucun'), !!ordre.length);
  pose(liste, 'data-peu', ms.length <= 3 && !vue.id); pose(liste, 'data-fige', x.perdu); pose(liste, 'data-groupe', entrees.some(r => r.cle === 'g-arret'));   // l'arrêt se règle dans « À traiter » : les rangées ne crient pas en plus
}

// La table glisse d'une image à l'autre, sans tout redessiner. Rend vrai s'il reste du chemin.
export function animeCircuit() { let encore = false; for (const [id, v] of vues) { const m = modules.get(id); if (!m || !v.svg) continue; glisse(v.svg, m); encore ||= m.table.glisse; } return encore; }
export const rendFoyer = id => { const v = vues.get(id); (v?.nom || $('circuit-titre')).focus({ preventScroll: true }); };
