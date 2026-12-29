// Ajouter un module, par Bluetooth. Le dialogue est décrit dans docs/protocole.md (« La mise en route »).
// Le mot de passe du Wi-Fi passe de ce champ au module, et nulle part ailleurs : ni gardé, ni écrit, ni journalisé.
const SVC = '6d630001-7377-4d43-8f1a-0c0a57e20001', C_INFO = SVC.replace('0001', '0002'), C_RX = SVC.replace('0001', '0003'), C_TX = SVC.replace('0001', '0004');
const el = (nom, a = {}, ...enfants) => { const e = document.createElement(nom); for (const [k, v] of Object.entries(a)) k === 'text' ? e.textContent = v : e.setAttribute(k, v); e.append(...enfants); return e; };
const bouton = (texte, plein, f) => { const b = el('button', { class: 'pilule' + (plein ? ' plein' : ''), type: 'button', text: texte }); b.addEventListener('click', f); return b; };
const attend = ms => new Promise(f => setTimeout(f, ms));
const force = r => (r > -60 ? 'très bon' : r > -72 ? 'bon' : r > -82 ? 'faible' : 'très faible');

let carte, outils, lien = null;   // lien : { appareil, rx, code, ecoute, info }

function montre(etape, titre, texte, corps = [], actions = [], erreur = '') {
  const pas = el('ol', { 'aria-label': `Étape ${etape} sur 4` }, ...[1, 2, 3, 4].map(i => el('li', i <= etape ? { class: 'fait' } : {})));
  carte.replaceChildren(pas, el('h2', { text: titre }), ...(texte ? [el('p', { text: texte })] : []), ...corps, ...(erreur ? [el('p', { class: 'erreur', role: 'alert', text: erreur })] : []), ...(actions.length ? [el('div', { class: 'actions' }, ...actions)] : []));
}
const coupe = () => { const l = lien; lien = null; try { l?.appareil.gatt.disconnect(); } catch { /* déjà coupé */ } };
const envoie = o => lien.rx.writeValue(new TextEncoder().encode(JSON.stringify({ ...o, code: lien.code })));

export function ouvre(ou, aide) {
  carte = ou; outils = aide; coupe();
  if (!navigator.bluetooth) return montre(1, 'Trouver le module', 'Ce navigateur ne sait pas faire de Bluetooth. Utilise Chrome ou Edge, sur PC ou Android.');
  cherche();
}
addEventListener('hashchange', () => { if (location.hash !== '#/ajouter') coupe(); });

function cherche(erreur) { montre(1, 'Trouver le module', 'Branche le module, puis touche Rechercher.', [], [bouton('Rechercher', true, trouve)], erreur); }

async function trouve() {
  let appareil;
  try { appareil = await navigator.bluetooth.requestDevice({ filters: [{ services: [SVC] }] }); }
  catch (e) { return e.name === 'NotFoundError' ? undefined : cherche('Le Bluetooth de cet appareil ne répond pas. Vérifie qu\'il est allumé.'); }
  montre(1, 'Trouver le module', 'Je me relie au module…');
  try {
    let service;
    // Sous Windows, la première liaison Bluetooth tombe souvent aussitôt : on réessaie.
    for (let essai = 1; ; essai++) try { const g = await appareil.gatt.connect(); await attend(400); service = await g.getPrimaryService(SVC); break; } catch (e) { if (essai >= 5) throw e; await attend(900); }
    const info = JSON.parse(new TextDecoder().decode(await (await service.getCharacteristic(C_INFO)).readValue())), rx = await service.getCharacteristic(C_RX), tx = await service.getCharacteristic(C_TX);
    await tx.startNotifications();
    lien = { appareil, rx, code: '', ecoute: null, info };
    tx.addEventListener('characteristicvaluechanged', e => { try { lien?.ecoute?.(JSON.parse(new TextDecoder().decode(e.target.value))); } catch { /* message abîmé */ } });
    demandeCode();
  } catch { coupe(); cherche('Le module ne répond pas. Rapproche-toi, puis recommence.'); }
}

function demandeCode(erreur) {
  const champ = el('input', { class: 'champ code', inputmode: 'numeric', maxlength: '9', placeholder: '1234 5678', autocomplete: 'off', 'aria-label': 'Code du module, huit chiffres' });
  champ.value = new URLSearchParams(location.search).get('code') || '';
  champ.addEventListener('input', () => { const c = champ.value.replace(/\D/g, '').slice(0, 8); champ.value = c.length > 4 ? c.slice(0, 4) + ' ' + c.slice(4) : c; });
  const suite = () => { const c = champ.value.replace(/\D/g, ''); if (c.length !== 8) return champ.focus(); lien.code = c; reseaux(); };
  champ.addEventListener('keydown', e => { if (e.key === 'Enter') suite(); });
  montre(2, 'Code du module', 'C\'est le code de l\'étiquette.', [champ], [bouton('Continuer', true, suite)], erreur); champ.focus();
}

function reseaux() {
  const vus = []; montre(3, 'Wi-Fi', 'Le module regarde quels réseaux il capte…');
  lien.ecoute = m => { if (m.err === 'locked') return demandeCode('Trop de codes faux. Le module attend ' + Math.max(1, Math.ceil((m.s || 300) / 60)) + ' min avant un nouvel essai.'); if (m.err === 'code') return demandeCode('Ce n\'est pas le bon code. Vérifie l\'étiquette du module.'); if (m.net) vus.push(m); if (m.scan) choisit(vus); };
  envoie({ op: 'scan' }).catch(perdu);
}
const perdu = () => { coupe(); cherche('La liaison avec le module s\'est coupée. Recommence.'); };

function choisit(vus, erreur) {
  if (!vus.length) return montre(3, 'Wi-Fi', 'Le module ne capte aucun réseau. Rapproche-le de ta box.', [], [bouton('Rechercher', true, reseaux)]);
  const liste = el('div', { class: 'reseaux' }, ...vus.map(r => { const b = el('button', { type: 'button' }, el('span', { text: r.net }), el('small', { text: force(r.rssi) })); b.addEventListener('click', () => (r.lock ? motDePasse(vus, r) : rejoint(vus, r, ''))); return b; }));
  montre(3, 'Wi-Fi', 'Choisis ton réseau.', [liste], [bouton('Rechercher', false, reseaux)], erreur);
}
function motDePasse(vus, r, erreur) {
  const champ = el('input', { class: 'champ', type: 'password', maxlength: '64', autocomplete: 'off' }), suite = () => { const p = champ.value; champ.value = ''; rejoint(vus, r, p); };
  champ.addEventListener('keydown', e => { if (e.key === 'Enter') suite(); });
  montre(3, r.net, '', [el('label', { text: 'Mot de passe' }, champ)], [bouton('Retour', false, () => choisit(vus)), bouton('Continuer', true, suite)], erreur); champ.focus();
}
async function rejoint(vus, r, pass) {
  montre(3, r.net, 'Le module rejoint ce réseau…');
  let adresses, port;
  try { ({ adresses, port } = await (await fetch('/infos')).json()); if (!adresses?.length) throw 0; } catch { return choisit(vus, 'Le serveur ne répond pas. Vérifie qu\'il tourne, puis recommence.'); }
  lien.ecoute = m => {
    if (m.wifi === 'bad_password') return motDePasse(vus, r, 'Mot de passe refusé par la box. Réessaie.');
    if (m.wifi === 'not_found' || m.wifi === 'timeout') return choisit(vus, 'Le module n\'arrive pas à rejoindre ce réseau. Rapproche-le de la box.');
    if (m.wifi === 'ok') montre(3, r.net, 'Wi-Fi rejoint. Le module cherche le serveur…');
    if (m.server === 'unreachable') return choisit(vus, 'Le module a rejoint ce réseau mais ne trouve pas ce PC. Ils doivent être sur le même Wi-Fi, et le pare-feu doit autoriser Node.js.');
    if (m.server === 'ok') pret();
  };
  envoie({ op: 'wifi', ssid: r.net, pass, host: adresses.join(','), port }).catch(perdu);
}
function pret() {
  const id = lien.info.id, ici = '#/' + encodeURIComponent(id), champ = el('input', { class: 'champ', maxlength: '32', autocomplete: 'off' }); champ.value = lien.info.name || ''; coupe();
  const finit = async () => { const nom = champ.value.trim(); if (outils.nommable() && nom) await outils.poste('/module/nom', { id, nom }).catch(() => {}); location.hash = outils.modules.has(id) ? ici : '#/'; };
  montre(4, 'C\'est prêt', 'Le module est relié.', outils.nommable() ? [el('label', { text: 'Nom du module' }, champ)] : [], [bouton('Ouvrir le pupitre', true, finit)]);
}
