// Les fenêtres : ce qu'on ne peut pas défaire se confirme, ce qui touche à l'identité du module
// demande le code de son étiquette. Ni code ni mot de passe ne sont gardés ou journalisés.
import { $, el, cache, pose, actif, inerte } from '../outils.js';
import { retire, changeWifi, installe } from '../ordres.js';
import { annonce } from './annonce.js';

const fenetre = $('fenetre');
// `valide()` rend un texte (le refus, la fenêtre reste) ou '' (c'est fait, elle se ferme).
function ouvre(titre, texte, corps, action, valide) {
  const erreur = el('p', { class: 'erreur', role: 'alert', hidden: true }), non = el('button', { type: 'button', class: 'btn trait', text: 'Annuler' }), oui = el('button', { type: 'button', class: 'btn', text: action });
  const champs = corps.flatMap(c => [...c.querySelectorAll('input')]);
  non.addEventListener('click', () => fenetre.close());
  const essaie = async () => {
    if (!actif(oui)) return;
    inerte(oui, true); oui.textContent = 'Un instant…'; cache(erreur, true); champs.forEach(c => pose(c, 'aria-invalid', null));
    const refus = await valide();
    if (!oui.isConnected) return;
    inerte(oui, false); oui.textContent = action;
    if (!refus) return fenetre.close();
    erreur.textContent = refus; cache(erreur, false);
    const c = refus.includes('code') && champs.at(-1); if (c) { pose(c, 'aria-invalid', 'true'); c.focus(); }
  };
  oui.addEventListener('click', essaie);
  for (const c of champs) c.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); essaie(); } });
  fenetre.replaceChildren(el('h2', { id: 'fenetre-titre', text: titre }), el('p', { text: texte }), ...corps, erreur, el('div', { class: 'actions' }, non, oui));
  fenetre.showModal(); (champs[0] || non).focus();
}
fenetre.addEventListener('click', e => { if (e.target === fenetre) fenetre.close(); });
fenetre.addEventListener('close', () => fenetre.replaceChildren());   // les champs s'en vont avec leur contenu

function champCode() {
  const champ = el('input', { class: 'champ code', inputmode: 'numeric', maxlength: '9', placeholder: '1234 5678', autocomplete: 'off' });
  champ.addEventListener('input', () => { const c = champ.value.replace(/\D/g, '').slice(0, 8); champ.value = c.length > 4 ? c.slice(0, 4) + ' ' + c.slice(4) : c; });
  return { ligne: el('label', { text: 'Code de l’étiquette' }, champ), prend() { const c = champ.value.replace(/\D/g, ''); champ.value = ''; return c; } };
}

export function demandeRetrait(m) {
  const nom = m.titre, fini = refus => { if (!refus) { annonce(`${nom} est retiré.`); if (location.hash.startsWith('#/' + m.id)) location.hash = '#/'; else $('file-titre').focus(); } return refus; };
  if (!m.status?.online) return ouvre(`Retirer ${nom} ?`, 'Il disparaîtra de ce serveur. Son Wi-Fi et ses réglages restent dans le module.', [], 'Retirer', async () => (m.status?.online ? 'Il vient de revenir en ligne. Recommence avec son code.' : fini(await retire(m))));
  const code = champCode();
  ouvre(`Retirer ${nom} ?`, 'Son Wi-Fi et ses réglages seront effacés.', [code.ligne], 'Retirer', async () => { const c = code.prend(); return c.length === 8 ? fini(await retire(m, c)) : 'Tape les huit chiffres du code.'; });
}

export function demandeWifi(m) {
  const ssid = el('input', { class: 'champ', maxlength: '32', autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false' }), pass = el('input', { class: 'champ', type: 'password', maxlength: '64', autocomplete: 'new-password' });
  const voir = el('button', { type: 'button', class: 'btn trait', 'aria-pressed': 'false', text: 'Afficher' }), code = champCode();
  voir.addEventListener('click', () => { const oui = pass.type === 'password'; pass.type = oui ? 'text' : 'password'; voir.textContent = oui ? 'Cacher' : 'Afficher'; pose(voir, 'aria-pressed', String(oui)); });
  ouvre('Changer de Wi-Fi', 'Le nouveau Wi-Fi doit atteindre ce serveur.', [el('label', { text: 'Nom du réseau' }, ssid), el('div', { class: 'secret' }, el('label', { text: 'Mot de passe' }, pass), voir), code.ligne], 'Changer', async () => {
    if (!ssid.value.trim()) { ssid.focus(); return 'Donne le nom du réseau.'; }
    const c = code.prend(), p = pass.value;
    if (c.length !== 8) return 'Tape les huit chiffres du code.';
    pass.value = '';
    return changeWifi(m, { ssid: ssid.value, pass: p, code: c });
  });
}

export const demandeMaj = m => ouvre('Installer la mise à jour ?', 'Le module ne répondra plus pendant quelques secondes.', [], 'Installer', () => installe(m));

