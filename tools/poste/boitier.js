// Le pupitre d'un module, dessiné comme un vrai boîtier d'opérateur.
// Il réutilise tel quel ce que le poste sait déjà : etat.js, regles.js, ordres.js, liaison.js.
import { $, ecrit, pose, cache, classe, inerte, maintien, aLAppui } from './outils.js';
import { modules, etat, change, surChangement, contexte, depart, connus, recoit, perd, entretien, ouvreMemoire, ecoute } from './etat.js';
import { COTE, aiguillage, bloque, lis, mots, regle, sorte } from './regles.js';
import { lisAdresse, lienModule } from './url.js';
import { creeLiaison } from './liaison.js';
import { branche, finEssai, arrete, choisitMode, choisitVoie, dire, ditIci, libere, rearme } from './ordres.js';
import { allume } from './vues/pieces.js';
import { dessineTerminal, quitteTerminal } from './terminal.js';
import { affiche, notif } from './afficheur.js';
import { tourne, prepare, enRoute } from './porte.js';
import { repli } from './table.js';

const adresse = lisAdresse(location), demo = adresse.demo, suite = demo ? '?demo=1' : '', garde = demo && adresse.cas ? suite + '&cas=' + adresse.cas : suite;   // garde : la même démonstration d'une page à l'autre
ouvreMemoire(demo);
// Le module vu de dessus : 201 vues du modèle 3D, rendues d'avance (table.js). La 3D en direct figeait la page plusieurs secondes en se chargeant ;
// true la remet, à la place des vues, une fois chargée.
const EN_DIRECT = false;

const gauche = $('left'), droite = $('right'), lib = $('libre'), boite = $('boite'), mode = $('mode'), stop = $('stop');
const P = { ou: 'panneau' };
let courant = null, lu = null, vueDe = null, prete = false, demandee = false, ouvert = null, parti = false;

// ───────────── les commandes ─────────────
try { for (const c of ['microcoaster-pupitre', 'microcoaster-pupitre-demo']) localStorage.removeItem(c); } catch { /* rien */ }   // un ancien verrou d'écran, qui n'existe plus
const non = quoi => (lu ? bloque(lu, quoi) : 'Hors ligne'), refus = texte => courant && dire(courant, texte, 'panneau', 3000);
for (const [p, b] of [['left', gauche], ['right', droite]]) b.addEventListener('click', () => { if (!courant) return; const n = non('voie'); n ? refus(n) : choisitVoie(courant, p, { ...P, bouton: b }); });
mode.addEventListener('click', () => { if (!courant) return; const n = non('mode'); n ? refus(n) : choisitMode(courant, lu.auto ? 'manual' : 'auto', { ...P, bouton: mode }); });
const maintiens = () => refus('Maintiens une seconde');
maintien(lib, { raison: () => (courant ? non('libre') : null), fin: () => libere(courant, { ...P, bouton: lib }), court: maintiens, refus });
// Relâché : l'appui arrête. Enclenché : le maintenir une seconde le réarme.
const enclenche = () => { if (!courant || etat.perdu) return null; const e = lis(courant, { perdu: false }); return e.enLigne && e.arret ? '' : null; };
maintien(stop, { raison: enclenche, fin: () => rearme(courant, P), court: maintiens });
aLAppui(stop, () => { if (courant) arrete(courant); });
// Le loquet du flanc droit ouvre la porte : le boîtier s'ouvre sur son terminal. L'adresse dit s'il est ouvert, et sur quelle rubrique
// (#/MC-…/sequence, #/MC-…/module) : un lien y mène tout droit, et « précédent » referme.
const vaA = (section, pousse) => { history[pousse ? 'pushState' : 'replaceState'](pousse ? { porte: true } : history.state, '', location.pathname + garde + lienModule(courant.id, section)); change(); };
$('loquet').addEventListener('click', () => { if (courant && !ouvert) vaA(aiguillage(courant) ? 'sequence' : 'module', true); });
const ferme = () => { if (!ouvert || !courant) return; if (history.state?.porte) history.back(); else vaA(null); };
$('t-retour').addEventListener('click', ferme);
boite.addEventListener('keydown', e => { if (e.key === 'Escape' && e.target.tagName !== 'INPUT') ferme(); });
// La porte ne s'anime que sur un geste : ouverte par un lien, elle l'est déjà.
function porte(section) {
  const veut = !!section, premier = ouvert === null;
  if (veut === ouvert) return;
  ouvert = veut;
  tourne(veut, !premier); repli.pause(enRoute());
  $('boitier').inert = veut; $('terminal').inert = $('t-retour').inert = !veut;
  if (!veut) quitteTerminal();
  if (!premier) (veut ? $('t-titre') : $('loquet')).focus({ preventScroll: true });
}
// On approche du loquet : l'intérieur se dessine déjà, derrière la porte, pour que l'ouverture parte d'un trait.
const approche = () => { if (courant && !ouvert) { dessineTerminal(courant, contexte()); prepare(); } };
for (const e of ['pointerenter', 'pointerdown', 'focus']) $('loquet').addEventListener(e, approche);
porte(adresse.section);
// La page affichée et au repos, l'intérieur se dessine derrière la porte fermée : la première ouverture n'a plus rien à préparer.
const repos = window.requestIdleCallback || (f => setTimeout(f, 200));
const dabord = () => (courant ? repos(() => { if (!enRoute()) approche(); }, { timeout: 1500 }) : setTimeout(dabord, 150));
if (document.readyState === 'complete') setTimeout(dabord, 300); else addEventListener('load', () => setTimeout(dabord, 300));
addEventListener('porte-posee', () => { repli.pause(false); change(); });
$('circuit').href = $('retour').href = 'boitiers.html' + garde;
addEventListener('pagehide', () => finEssai());

// ───────────── la vue 3D ─────────────
function montreScene(id) {
  if (vueDe !== id) { vueDe = id; window.scene3d?.change(); repli.change(); }
  if (EN_DIRECT && !demandee && !ouvert) { demandee = true; import('../pupitre/scene.js').catch(() => dispatchEvent(new Event('scene-erreur'))); }
}
addEventListener('scene-prete', () => { prete = true; repli.arrete(); change(); });
ecoute((msg, m) => { if (msg.sujet === 'event' && msg.contenu.event === 'train_pass' && m === courant) window.scene3d?.passage(); });

// ───────────── le dessin ─────────────
// Absent, c'est absent : ni durée, ni détail.
const simple = texte => (/^(Hors ligne|Pas encore vu)/.test(texte) ? 'Hors ligne' : texte);
function dessine() {
  const x = contexte(), { id: voulu, section } = lisAdresse(location);
  if (enRoute() && !!section === ouvert) return;   // la porte tourne : la page attend qu'elle soit posée
  // retiré d'ici, ou depuis un autre écran : il n'y a plus rien à conduire
  if (courant && x.recus && !x.perdu && !modules.has(courant.id)) { if (!parti) { parti = true; location.replace('boitiers.html' + garde); } return; }
  const m = (voulu && modules.get(voulu)) || (!voulu && modules.values().next().value) || null;
  if (m && !voulu) history.replaceState(history.state, '', location.pathname + garde + lienModule(m.id, section));
  if (courant && courant !== m) finEssai(courant);
  courant = m;
  porte(m || !x.recus ? section : null);
  const b = $('boitier');
  if (!m) {
    lu = null;
    ecrit($('nom'), ''); ecrit($('type'), x.recus ? (voulu ? 'Introuvable' : 'Aucun module') : '…');
    const quoi = !x.recus ? 'Liaison avec le serveur…' : x.perdu ? 'Serveur injoignable' : voulu ? 'Module introuvable' : 'Aucun module';
    affiche($(ouvert ? 't-dit' : 'dit'), quoi, x.recus && !x.perdu ? 'hors' : ''); pose($('terminal'), 'data-ton', 'hors');
    pose(b, 'data-ton', 'hors'); for (const k of [gauche, droite, lib, stop]) classe(k, 'eteint', true);
    cache($('doc'), true); if (x.recus && !prete) repli.suit({ position: 'unknown', moving: false, target: null });
    return;
  }
  if (ouvert) dessineTerminal(m, x);
  const e = lu = lis(m, x), vrai = lis(m, { ...x, perdu: false }), r = x.perdu ? null : regle(m, { ...x, perdu: false }), dit = notif(vrai) || ditIci(m, 'panneau') || ditIci(m, 'reglages');
  const rouge = vrai.enLigne && (vrai.arret || vrai.nonConfirme);
  pose(b, 'data-ton', x.perdu || !vrai.enLigne ? 'hors' : rouge ? 'arret' : null);
  // la plaque dit ce qu'est l'appareil ; dessous, le nom que l'utilisateur lui a donné
  const type = sorte(m).nom, titre = `${type} · ${m.nom || m.id}`;
  ecrit($('type'), type); ecrit($('nom'), m.nom || m.id); if (document.title !== titre) document.title = titre;
  if (!ouvert) affiche($('dit'), dit || (x.perdu ? 'Serveur injoignable' : simple(mots(m, x, r))), dit ? '' : x.perdu || rouge ? 'arret' : !vrai.enLigne ? 'hors' : '');
  const doc = sorte(m).doc; cache($('doc'), !doc); pose($('doc'), 'href', doc || null);

  if (aiguillage(m)) {
    montreScene(m.id);
    if (!prete) { repli.suit({ position: vrai.position, moving: vrai.bouge, target: vrai.cible }); }
    window.scene3d?.etat({ enLigne: vrai.enLigne, position: vrai.position, target: vrai.cible, moving: vrai.bouge, train: vrai.train, erreur: vrai.genre === 'inconnu', stopped: vrai.arret });
    pose($('vue'), 'aria-label', `${m.titre}, vu de dessus : ${!e.enLigne ? 'état inconnu' : e.bouge ? 'la table bouge' : COTE[e.position] ? 'voie ' + COTE[e.position] : 'position inconnue'}`);
  }

  allume(gauche, 'left', e, 'panneauleft'); allume(droite, 'right', e, 'panneauright');
  inerte(mode, !!bloque(e, 'mode')); pose(mode, 'aria-checked', String(e.auto));
  const n = bloque(e, 'libre'); classe(lib, 'faible', !n); classe(lib, 'eteint', !!bloque(e, 'voie')); inerte(lib, !!n); classe(lib, 'envoi', m.envoi?.cle === 'panneaulibre' && Date.now() - m.envoi.t > 150);
  const bas = e.enLigne && (vrai.arret || (!!m.arret && !m.arret.echec));
  classe(stop, 'bas', bas); classe(stop, 'eteint', !vrai.enLigne);
  pose(stop, 'aria-label', e.enLigne && e.arret ? `Arrêt d’urgence enclenché, ${m.titre}. Maintenir une seconde pour réarmer` : `Arrêt d’urgence, ${m.titre}`);
}
let prevu = false;
surChangement(() => { if (!prevu) { prevu = true; requestAnimationFrame(() => { prevu = false; try { dessine(); } catch (e) { console.error(e); } }); } });
setInterval(() => { entretien(); change(); }, 1000);
addEventListener('hashchange', change); addEventListener('popstate', change);

// ───────────── la liaison ─────────────
const voitProgramme = async () => { etat.programme = (await liaison.infos())?.firmware?.version || null; change(); };   // y a-t-il une mise à jour ?
const attendMs = ms => new Promise(f => setTimeout(f, ms));
const liaison = demo ? (await import('./demo.js')).creeDemo(adresse.cas) : creeLiaison();
branche(liaison);
liaison.ouvre({
  async depart(msg) {
    depart(msg);
    const liste = msg.connus || await Promise.race([liaison.connus(), attendMs(2000)]);
    if (liste) connus(liste);
    if (!etat.recus) voitProgramme();
    etat.recus = true; change();
  },
  message: recoit,
  signe() { etat.vu = Date.now(); },
  perdu() { finEssai(); perd(); },
  pause() { finEssai(); },
});
setInterval(voitProgramme, 60000);
if (demo) cache($('demo'), false);
change();
