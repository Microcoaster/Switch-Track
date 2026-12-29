// Le poste de conduite : la page commence par ce qui attend l'opérateur.
//   etat.js      ce que le serveur dit       regles.js  ce qu'on en conclut
//   ordres.js    ce qu'on demande            vues/      ce qu'on montre
import { $, cache, ecrit, pose, attend, el, onTient } from './outils.js';
import { modules, etat, change, surChangement, contexte, depart, connus, recoit, perd, entretien, ouvreMemoire } from './etat.js';
import { file, regle, situation, titreDePage } from './regles.js';
import { lisAdresse, ecrisAdresse, lienModule } from './url.js';
import { creeLiaison } from './liaison.js';
import { branche, finEssai, poste } from './ordres.js';
import { surRelie } from './actions.js';
import { annonce } from './vues/annonce.js';
import { dessineBandeau } from './vues/bandeau.js';
import { dessineFile } from './vues/file.js';
import { prepareCircuit, dessineCircuit, animeCircuit, rendFoyer } from './vues/circuit.js';
import { dessineModule } from './vues/module.js';
import { aSection } from './vues/reglages.js';

let vue = lisAdresse(location);
const demo = vue.demo;   // décidé à l'ouverture : la démonstration et le réel ne se mêlent jamais
ouvreMemoire(demo);

// ───────────── l'adresse ─────────────
let frappe = 0;
const ecritAdresse = pousse => { clearTimeout(frappe); frappe = 0; const a = ecrisAdresse(vue); if (a !== (location.search + (location.hash || '#/'))) history[pousse ? 'pushState' : 'replaceState'](null, '', location.pathname + a); };
function navigue(quoi, genre) {
  Object.assign(vue, quoi);
  if (genre === 'frappe') { clearTimeout(frappe); frappe = setTimeout(ecritAdresse, 300, false); } else ecritAdresse(true);
  change();
}
// La seule fonction qui lit l'adresse. L'appeler deux fois de suite est sans effet.
const defile = { page: 0, circuit: 0, file: 0 };
function routage() {
  const avant = vue, enCours = frappe ? { q: vue.q } : {};
  vue = { ...lisAdresse(location), ...enCours };
  ecritAdresse(false);
  if (vue.page === 'ajouter' && avant.page !== 'ajouter') ouvreAjout();
  dessine();
  if (avant.page === vue.page && avant.id === vue.id) {
    if (avant.section !== vue.section) (vue.section && !avant.section ? document.querySelector('.onglets [aria-current]') : !vue.section ? $('reglages') : null)?.focus({ preventScroll: true });
    return;
  }
  if (vue.page === 'circuit') { scrollTo(0, defile.page); $('circuit').scrollTop = defile.circuit; $('file').scrollTop = defile.file; if (avant.id) rendFoyer(avant.id); else $('circuit-titre').focus({ preventScroll: true }); }
  else { if (innerWidth < 1100) scrollTo(0, 0); (vue.page === 'module' ? $('panneau-nom') : $('ajout').querySelector('h2'))?.focus({ preventScroll: true }); }
}
addEventListener('popstate', routage); addEventListener('hashchange', routage);
history.scrollRestoration = 'manual';
const note = () => { if (vue.page === 'circuit') { defile.page = scrollY; defile.circuit = $('circuit').scrollTop; defile.file = $('file').scrollTop; } };
addEventListener('scroll', note, { passive: true, capture: true });

// Échap ferme la couche du dessus : fenêtre (d'elle-même), réglages, module. Jamais un module réel.
addEventListener('keydown', e => {
  if (e.key !== 'Escape' || e.defaultPrevented || $('fenetre').open) return;
  if (vue.section) location.hash = lienModule(vue.id); else if (vue.page !== 'circuit') location.hash = '#/';
});
// Les liens qui changent le filtre restent dans la page.
document.addEventListener('click', e => { const a = e.target.closest('a[data-filtre]'); if (a) { e.preventDefault(); navigue({ filtre: a.dataset.filtre }); } });
prepareCircuit(navigue);

// ───────────── ajouter un module : le dialogue Bluetooth du pupitre, repris tel quel ─────────────
async function ouvreAjout() {
  const ou = $('ajout');
  if (demo) return ou.replaceChildren(el('h2', { tabindex: '-1', text: 'Ajouter un module' }), el('p', { text: 'En démonstration, on n’ajoute pas de vrai module.' }));
  const a = await import('../pupitre/ajouter.js');
  if (vue.page === 'ajouter') a.ouvre(ou, { modules, nommable: () => true, poste });
}
// Son dernier bouton parle du pupitre : ici, il ouvre le module dans le poste.
new MutationObserver(() => { for (const b of $('ajout').querySelectorAll('.pilule')) if (b.textContent === 'Ouvrir le pupitre') b.textContent = 'Ouvrir le module'; }).observe($('ajout'), { childList: true, subtree: true });

// ───────────── le dessin ─────────────
let prevu = false, anime = false, serre = false;
surChangement(() => { if (!prevu) { prevu = true; requestAnimationFrame(() => { prevu = false; dessine(); }); } });
// Une partie qui ne se dessine pas ne doit pas emporter les autres.
const sur = (f, d) => { try { f(d); } catch (e) { console.error(e); } };
function dessine() {
  const x = contexte(), calme = { ...x, perdu: false }, ms = [...modules.values()], regles = new Map();
  for (const m of ms) try { const r = regle(m, calme); if (r) regles.set(m.id, r); } catch (e) { console.error(m.id, e); }
  if (vue.section && x.recus && modules.has(vue.id) && !aSection(modules.get(vue.id), vue.section)) { vue.section = null; ecritAdresse(false); }
  const entrees = file(ms, x), sit = situation(ms, x, entrees), d = { x, ms, regles, entrees, sit, vue }, ouvert = vue.page === 'module', b = document.body;
  pose(b, 'data-ouvert', ouvert); pose(b, 'data-reglages', ouvert && !!vue.section && modules.has(vue.id));
  // Beaucoup à traiter : la phrase laisse la place à la file. Elle ne regrandit qu'une fois presque tout réglé.
  if (!onTient()) serre = entrees.length >= 3 || (serre && entrees.length > 1); pose(b, 'data-serre', serre);
  pose(b, 'data-vue', vue.page === 'ajouter' ? 'ajouter' : x.recus && !ms.length && !x.perdu && !ouvert ? 'vide' : null);
  cache($('plan'), vue.page === 'ajouter'); cache($('page-ajout'), vue.page !== 'ajouter');
  sur(dessineBandeau, d); sur(dessineFile, d); sur(dessineCircuit, d); sur(dessineModule, d);
  const titre = titreDePage(sit, entrees, ouvert ? modules.get(vue.id)?.titre : ''); if (document.title !== titre) document.title = titre;
  if (!anime) { anime = true; requestAnimationFrame(glisse); }
}
function glisse() { if (animeCircuit()) requestAnimationFrame(glisse); else anime = false; }
setInterval(() => { entretien(); dessine(); }, 1000);

// ───────────── la liaison ─────────────
const liaison = demo ? (await import('./demo.js')).creeDemo(vue.cas) : creeLiaison();
branche(liaison); surRelie(() => { liaison.relie(); annonce('Nouvel essai…'); });
$('reessaie').addEventListener('click', () => liaison.relie());
setTimeout(() => { cache($('lent'), etat.recus); }, 5000);
async function voitProgramme() { etat.programme = (await liaison.infos())?.firmware?.version || null; }

liaison.ouvre({
  async depart(msg) {
    const retour = etat.perdu && etat.recus;
    depart(msg); if (retour) annonce('Serveur retrouvé.');
    if (etat.recus) change();
    const liste = msg.connus || await Promise.race([liaison.connus(), attend(2000)]);   // un serveur plus ancien ne les donne qu'à son PC
    if (liste) connus(liste);
    if (!etat.recus) { etat.recus = true; if (vue.page === 'module') $('panneau-nom').focus({ preventScroll: true }); voitProgramme(); }
    cache($('lent'), true); change();
  },
  message: recoit,
  signe() { etat.vu = Date.now(); },
  perdu() { finEssai(); perd(); },
  pause() { finEssai(); },
});
setInterval(voitProgramme, 60000);

if (demo) { cache($('demo'), false); $('quitte').href = location.pathname; }
if (vue.page === 'ajouter') ouvreAjout();
ecritAdresse(false); ecrit($('a-etat'), ''); dessine();
