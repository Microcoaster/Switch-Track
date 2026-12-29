// Tous les modules du circuit, chacun en miniature de son boîtier. Un clic ouvre le vrai (boitier.html).
// La page montre, elle ne commande rien : tout vient de etat.js et de regles.js.
import { $, el, ecrit, pose, cache, classe, aligne } from './outils.js';
import { modules, etat, change, surChangement, contexte, depart, connus, recoit, perd, entretien, ouvreMemoire } from './etat.js';
import { COTE, aiguillage, lis, sorte, trie } from './regles.js';
import { lisAdresse, lienModule } from './url.js';
import { creeLiaison } from './liaison.js';

const adresse = lisAdresse(location), demo = adresse.demo, suite = demo ? '?demo=1' + (adresse.cas ? '&cas=' + adresse.cas : '') : '';
ouvreMemoire(demo);
$('ajouter').href = './' + (demo ? '?demo=1' : '') + '#/ajouter';

// ───────────── une miniature ─────────────
const VIS = [[0, 0, 25], [1, 0, 140], [0, 1, 100], [1, 1, 60]], tuiles = new Map();
const voie = p => el('span', { class: 'voie' }, el('i', { class: 'lampe', 'data-p': p }, el('i', { class: 'verre' })), el('span', { text: COTE[p] }));
function nouvelle(m) {
  const t = { type: el('span', { class: 'mini-type' }), nom: el('span', { class: 'mini-nom' }), left: voie('left'), right: voie('right'), mot: el('span', { class: 'mot' }), voies: el('span', { class: 'voies' }), vue: el('img', { alt: '', draggable: 'false' }) };
  t.voies.append(t.left, t.right);
  t.a = el('a', { class: 'mini coffret', href: 'boitier.html' + suite + lienModule(m.id) },
    ...VIS.map(([x, y, a]) => el('i', { class: 'vis', style: `--x:${x};--y:${y};--a:${a}deg` })),
    el('span', { class: 'hublot' }, t.vue),
    el('span', { class: 'plaquette' }, el('span', { class: 'mini-tete' }, t.type, t.nom), el('span', { class: 'mini-etat' }, t.voies, t.mot)));
  t.li = el('li', {}, t.a);
  return t;
}

// Ce que la miniature dit à la place des deux lampes, quand la position ne suffit pas.
const mot = (m, e) => ({ perdu: 'Sans nouvelles', hors: 'Hors ligne', arret: 'Arrêt d’urgence', nonconfirme: 'Arrêt non confirmé', maj: 'Mise à jour' })[e.genre] || (!aiguillage(m) ? 'En ligne' : e.genre === 'inconnu' ? 'Position inconnue' : '');

function dessineTuile(m, x) {
  let t = tuiles.get(m.id); if (!t) tuiles.set(m.id, t = nouvelle(m));
  const e = lis(m, x), type = sorte(m).nom, nom = m.nom || m.id, dit = mot(m, e), ou = e.bouge ? e.cible : e.position;
  ecrit(t.type, type); ecrit(t.nom, nom);
  pose(t.a, 'data-ton', !e.enLigne ? 'hors' : e.arret || e.nonConfirme ? 'arret' : null);
  pose(t.a, 'aria-label', `${type}, ${nom} : ${dit || (e.bouge ? 'en mouvement' : COTE[ou])}`);
  cache(t.vue, !aiguillage(m)); if (aiguillage(m)) pose(t.vue, 'src', `images/table/t${e.bouge || e.position === 'unknown' ? '100' : e.position === 'left' ? '000' : '200'}.webp`);
  cache(t.voies, !!dit); cache(t.mot, !dit); ecrit(t.mot, dit);
  for (const p of ['left', 'right']) { classe(t[p], 'ici', p === ou); classe(t[p].firstChild, 'on', !e.bouge && p === ou); classe(t[p].firstChild, 'vite', e.bouge && p === ou); }
}

function dessine() {
  const x = contexte(), ms = trie(modules.values(), 'nom', x);
  const message = !x.recus && !x.perdu ? 'Liaison avec le serveur…' : x.perdu ? 'Serveur injoignable' : !ms.length ? 'Aucun module' : '';
  cache($('message'), !message); ecrit($('message'), message);
  for (const [id, t] of tuiles) if (!modules.has(id)) { t.li.remove(); tuiles.delete(id); }
  for (const m of ms) dessineTuile(m, x);
  aligne($('minis'), ms.map(m => tuiles.get(m.id).li)); cache($('minis'), !ms.length);
}
let prevu = false;
surChangement(() => { if (!prevu) { prevu = true; requestAnimationFrame(() => { prevu = false; try { dessine(); } catch (e) { console.error(e); } }); } });
setInterval(() => { entretien(); change(); }, 1000);

// ───────────── la liaison ─────────────
const liaison = demo ? (await import('./demo.js')).creeDemo(adresse.cas) : creeLiaison();
liaison.ouvre({
  async depart(msg) {
    depart(msg);
    const liste = msg.connus || await Promise.race([liaison.connus(), new Promise(f => setTimeout(f, 2000))]);
    if (liste) connus(liste);
    etat.recus = true; change();
  },
  message: recoit,
  signe() { etat.vu = Date.now(); },
  perdu: perd,
  pause() {},
});
if (demo) cache($('demo'), false);
change();
