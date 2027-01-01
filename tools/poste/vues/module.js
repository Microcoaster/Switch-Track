// Un module ouvert : sa vraie vue 3D, toutes ses commandes, et ses réglages à la demande.
import { $, el, ecrit, pose, cache, classe, inerte, maintien, aLAppui } from '../outils.js';
import { modules, etat, ecoute, change } from '../etat.js';
import { COTE, aiguillage, bloque, etapes, lis, mots, sorte } from '../regles.js';
import { lienModule } from '../url.js';
import { arrete, choisitMode, choisitVoie, dire, ditIci, finEssai, libere, rearme } from '../ordres.js';
import { allume, touche } from './pieces.js';
import { creeEntree } from './entree.js';
import { dessineReglages } from './reglages.js';

const panneau = $('panneau'), stop = $('stop'), mode = $('mode'), moins = $('barre-moins'), attente = $('scene-attente');
const IMAGES = { left: 'left', right: 'right', unknown: 'milieu' };
let courant = null, lu = null;   // le module affiché, et ce qu'on en a lu au dernier dessin
const P = { ou: 'panneau' };

// ───────────── les commandes ─────────────
const gauche = touche('left', 'l'), droite = touche('right', 'l'), lib = touche('libre', 'l');
$('voies').append(gauche.racine, droite.racine); $('milieu').append(lib.racine);
const non = quoi => (lu ? bloque(lu, quoi) : 'Hors ligne'), refus = texte => courant && dire(courant, texte, 'panneau', 3000);
for (const [p, { b }] of [['left', gauche], ['right', droite]]) b.addEventListener('click', () => { const n = non('voie'); n ? refus(n) : choisitVoie(courant, p, { ...P, bouton: b }); });
mode.addEventListener('click', () => { const n = non('mode'); n ? refus(n) : choisitMode(courant, lu.auto ? 'manual' : 'auto', { ...P, bouton: mode }); });
const maintiens = () => refus('Maintiens une seconde');
maintien(lib.b, { raison: () => non('libre'), fin: () => libere(courant, { ...P, bouton: lib.b }), court: maintiens, refus });
// Arrêt relâché : l'appui arrête. Enclenché : le maintenir une seconde le réarme. L'appui qui vient d'arrêter ne réarme jamais.
// Serveur perdu : on ne sait plus s'il est vraiment arrêté. L'appui renvoie l'arrêt, le maintien ne fait rien.
const enclenche = () => { if (!courant || etat.perdu) return null; const e = lis(courant, { perdu: false }); return e.enLigne && e.arret ? '' : null; };
for (const b of [stop, moins]) {
  maintien(b, { raison: enclenche, fin: () => rearme(courant, P), court: maintiens });
  aLAppui(b, () => { if (courant) arrete(courant); });
}

// ───────────── son entrée « À traiter » ─────────────
const entree = creeEntree('panneau');
entree.cache(true); panneau.querySelector('.panneau-tete').after(entree.racine);

// ───────────── la vue 3D ─────────────
// Un seul moteur pour toute la page : le canevas n'est jamais recréé, on y change de module.
let demandee = false, prete = false, vueDe = null;
function montreScene(id) {
  if (vueDe !== id) { vueDe = id; window.scene3d?.change(); }
  if (!demandee) { demandee = true; import('../../pupitre/scene.js').catch(() => dispatchEvent(new Event('scene-erreur'))); }
}
attente.addEventListener('error', () => cache(attente, true)); attente.addEventListener('load', () => cache(attente, prete));
if (attente.complete && !attente.naturalWidth) cache(attente, true);
addEventListener('scene-prete', () => { prete = true; cache(attente, true); change(); });
ecoute((msg, m) => { if (msg.sujet === 'event' && msg.contenu.event === 'train_pass' && m === courant && !panneau.hidden) window.scene3d?.passage(); });

// ───────────── la séquence, une ligne à stations ─────────────
let sequenceFaite = '';
function dessineSequence(e) {
  const blocs = etapes(e), marque = JSON.stringify(blocs), ligne = $('sequence');
  if (marque === sequenceFaite) return; sequenceFaite = marque;
  cache(ligne, !blocs.length);
  ligne.replaceChildren(...blocs.map(b => {
    const passages = !b.n ? null : b.n > 4 ? el('span', { text: `${b.vus} sur ${b.n}` }) : el('span', { class: 'passages', role: 'img', 'aria-label': `${b.vus} sur ${b.n}` }, ...Array.from({ length: b.n }, (_, i) => el('i', { class: i < b.vus ? 'vu' : null })));
    return el('li', { class: b.etat || null, 'aria-current': b.etat === 'ici' ? 'step' : null }, b.nom, passages);
  }));
}

export function dessineModule({ x, vue, regles }) {
  const m = vue.id ? modules.get(vue.id) : null;
  cache(panneau, !vue.id);
  if (courant && courant !== m) finEssai(courant);
  courant = m; cache(moins, !m);
  if (!vue.id) { lu = null; dessineReglages(m, null, null); vueDe = null; return; }

  const absent = !m && x.recus, attend = !m && !x.recus;
  cache($('panneau-absent'), !absent); pose(panneau, 'data-absent', absent); cache($('commandes'), !m); cache($('reglages'), !m); cache($('doc'), !m || !sorte(m).doc); pose($('scene').parentElement, 'hidden', absent);
  if (!m) { lu = null; entree.cache(true); dessineReglages(null, null, null); pose(panneau, 'data-ton', null); ecrit($('panneau-nom'), attend ? 'Un instant…' : 'Module introuvable'); ecrit($('panneau-etat'), ''); return; }

  const e = lu = lis(m, x), vrai = lis(m, { ...x, perdu: false }), r = x.perdu ? null : regles.get(m.id), dit = ditIci(m, 'panneau'), rouge = vrai.enLigne && (vrai.arret || vrai.nonConfirme);
  pose(panneau, 'data-ton', x.perdu || !vrai.enLigne ? 'hors' : rouge ? 'arret' : null);
  ecrit($('panneau-nom'), m.titre); pose($('panneau-nom'), 'title', m.titre);
  ecrit($('panneau-etat'), dit || (x.perdu ? 'Serveur injoignable' : mots(m, x, r))); classe($('panneau-etat'), 'dit', !!dit);
  pose($('doc'), 'href', sorte(m).doc || null);
  const bReglages = $('reglages'); pose(bReglages, 'aria-expanded', String(!!vue.section)); bReglages.href = lienModule(m.id, vue.section ? null : aiguillage(m) ? 'detecteur' : 'module');
  // une réponse à un appui dans l'entrée s'affiche dans l'entrée ; ailleurs, sous le nom
  if (!r && entree.racine.contains(document.activeElement)) $('panneau-nom').focus({ preventScroll: true });
  entree.cache(!r); if (r) entree.peint({ ...r, cle: m.id, ids: [m.id], nom: m.titre });

  // la vue
  const vueLa = aiguillage(m);
  if (vueLa) {
    montreScene(m.id);
    const src = `images/switch-${IMAGES[vrai.bouge ? 'unknown' : vrai.position]}.webp`; if (!prete) pose(attente, 'src', src);
    window.scene3d?.etat({ enLigne: vrai.enLigne, position: vrai.position, target: vrai.cible, moving: vrai.bouge, train: vrai.train, erreur: vrai.genre === 'inconnu', stopped: vrai.arret });
    pose($('scene').parentElement, 'aria-label', `${m.titre}, vu de dessus : ${!e.enLigne ? 'état inconnu' : e.bouge ? 'la table bouge' : COTE[e.position] ? 'voie ' + COTE[e.position] : 'position inconnue'}`);
  } else pose($('scene').parentElement, 'hidden', true);

  // les commandes
  cache($('voies'), !vueLa); cache($('milieu'), !vueLa); dessineSequence(e);
  allume(gauche.b, 'left', e, 'panneauleft'); allume(droite.b, 'right', e, 'panneauright');
  inerte(mode, !!bloque(e, 'mode')); pose(mode, 'aria-checked', String(e.auto));
  const n = bloque(e, 'libre'); classe(lib.b, 'faible', !n); classe(lib.b, 'eteint', !!bloque(e, 'voie')); inerte(lib.b, !!n); classe(lib.b, 'envoi', m.envoi?.cle === 'panneaulibre' && Date.now() - m.envoi.t > 150);
  const bas = e.enLigne && (vrai.arret || (!!m.arret && !m.arret.echec));
  classe(stop, 'bas', bas); classe(stop, 'eteint', !vrai.enLigne); pose(stop, 'aria-label', e.enLigne && e.arret ? `Arrêt d’urgence enclenché, ${m.titre}. Maintenir une seconde pour réarmer` : `Arrêt d’urgence, ${m.titre}`);
  classe(moins, 'bas', bas); classe(moins, 'eteint', !vrai.enLigne); ecrit(moins.lastElementChild, e.enLigne && e.arret ? 'Maintenir pour réarmer' : 'Arrêter ce module');

  dessineReglages(m, e, vue.section);
}
