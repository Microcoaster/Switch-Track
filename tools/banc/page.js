// La page du banc d'essai. Aucun script n'est écrit dans page.html : le serveur
// interdit au navigateur d'en exécuter (voir gardes.js).
const modules = Object.create(null);
const liste = document.getElementById('liste');
const MODES = { manual: 'manuel', auto: 'automatique' };
const NOMS = { left: 'LEFT', right: 'RIGHT' };
// Lit une table sans se laisser prendre par les noms réservés de JavaScript.
const lit = (table, cle) => (Object.hasOwn(table, cle) ? table[cle] : undefined);
const fois = n => n + (n > 1 ? ' passages' : ' passage');
// Où sont les détecteurs sur le parcours, et à quoi sert le second.
// Le détecteur 1 fait partie du module : il est dans le petit rail fixe collé à
// la table, du côté où il n'y a qu'une voie. Tous les trains passent devant lui.
// Le second détecteur est un ajout, et c'est son emplacement que l'on choisit.
const PLANS = {
  off: { d2: null, texte: 'Le détecteur 1 est dans le petit rail fixe, collé à la table, du côté où il n\'y a qu\'une voie : tous les trains passent devant lui, dans un sens comme dans l\'autre. Seul, il compte les passages. Le module suppose que le train a dégagé deux secondes après.' },
  direction: { d2: [346, 60], texte: 'Second détecteur sur la même voie que le premier, un peu plus loin de la table. Si le train passe devant le 2 puis le 1, il va vers la table ; devant le 1 puis le 2, il s\'en éloigne. Si l\'un des deux tombe en panne, le module le signale et continue de compter.' },
  'zone-left': { d2: [112, 60], texte: 'Second détecteur sur la voie directe, juste de l\'autre côté de la table. Quand la table est sur LEFT, le train est sur la table tant qu\'il a été vu par l\'un des deux détecteurs et pas encore par l\'autre : le module sait vraiment quand elle est libre. Quand la table est sur RIGHT, ce détecteur n\'est pas sur le trajet : le module fait comme s\'il n\'y avait que le 1.' },
  'zone-right': { d2: [106, 88], texte: 'Second détecteur sur la voie déviée, juste de l\'autre côté de la table. Quand la table est sur RIGHT, le train est sur la table tant qu\'il a été vu par l\'un des deux détecteurs et pas encore par l\'autre : le module sait vraiment quand elle est libre. Quand la table est sur LEFT, ce détecteur n\'est pas sur le trajet : le module fait comme s\'il n\'y avait que le 1.' },
  release: { d2: [392, 60], bosse: true, texte: 'Second détecteur loin du module, après un top hat par exemple. Quand il voit le train, c\'est que le train est parti pour de bon : la table peut revenir à sa position de départ. Plus sûr que de compter les passages.' },
};
// Ce que la page appelle un emplacement, en réglages du module, et l'inverse.
const versModule = s => s.startsWith('zone-') ? { sensor2: 'zone', sensor2Branch: s.slice(5) } : { sensor2: s, sensor2Branch: 'any' };
const versPage = c => c.sensor2 === 'zone' ? (c.sensor2Branch === 'left' ? 'zone-left' : 'zone-right') : (c.sensor2 || 'off');
// Vue de dessus du module. La table porte un morceau droit et un morceau courbe ;
// elle coulisse, et celui qui est en face des rails donne la voie.
function plan(choix, position) {
  const p = PLANS[choix] || PLANS.off;
  const devie = position === 'right', D = 20;
  const dy = devie ? -D : 0;                 // décalage de la table
  const rail = (d, actif, extra = '') => `<path d="${d}" fill="none" stroke="${actif ? '#f0f3f6' : '#4b5563'}" stroke-width="${actif ? 4 : 3}" stroke-linecap="round" ${extra}/>`;
  const commune = p.bosse ? 'M252 60 H304 C324 60 324 34 340 34 C356 34 356 60 372 60 H406' : 'M252 60 H406';
  const pastille = (xy, n) => !xy ? '' : `<g class="det det${n}"><circle cx="${xy[0]}" cy="${xy[1]}" r="10" fill="#f0883e"/><text x="${xy[0]}" y="${xy[1] + 4}" text-anchor="middle" font-size="11" font-weight="700" fill="#0d1117">${n}</text></g>`;
  return `<svg viewBox="0 0 414 136" role="img" aria-label="Vue de dessus du module : la table, les voies et les détecteurs">
    ${rail('M8 60 H148', !devie)}
    ${rail('M148 80 C112 84 60 100 8 118', devie)}
    ${rail(commune, true)}
    <g transform="translate(0 ${dy})">
      <rect x="150" y="46" width="100" height="${D + 48}" rx="6" fill="#161b22" stroke="#30363d"/>
      ${rail('M152 60 H248', !devie)}
      ${rail(`M248 ${60 + D} C214 ${60 + D} 190 ${80 + D} 152 ${80 + D}`, devie)}
    </g>
    <text x="200" y="${devie ? 18 : 20}" text-anchor="middle" font-size="9" fill="#9aa4b1">table ${position === 'left' ? 'sur LEFT' : devie ? 'sur RIGHT' : ''}</text>
    <text x="10" y="50" font-size="10" fill="${!devie ? '#f0f3f6' : '#9aa4b1'}">voie directe</text>
    <text x="64" y="128" font-size="10" fill="${devie ? '#f0f3f6' : '#9aa4b1'}">voie déviée</text>
    <text x="270" y="84" font-size="9" fill="#9aa4b1">rail fixe du détecteur</text>
    ${p.bosse ? '<text x="340" y="28" text-anchor="middle" font-size="9" fill="#9aa4b1">top hat</text>' : ''}
    ${pastille([268, 60], 1)}${pastille(p.d2, 2)}
  </svg><p>${p.texte}</p>`;
}

// Dit en clair ce que le module fera avec ces réglages.
function resume(c) {
  if (c.mode === 'manual') return 'Le module ne bouge que sur ordre. Après un passage, il refuse de bouger le temps que le train dégage.';
  const depart = c.entry === 'any' ? 'Quelle que soit la position de la table' : 'Quand la table est sur ' + NOMS[c.entry];
  let t = `${depart} : après ${fois(c.before)}, la table change de voie toute seule.`;
  if (c.after === 0) return t + ' Elle y reste jusqu\'au train suivant.';
  t += c.sensor2 === 'release' ? ' Elle attend ensuite que le détecteur de sortie voie le train partir, ' : ` Elle attend ensuite ${fois(c.after)} sur la nouvelle voie, `;
  return t + (c.returnHome ? 'puis revient à sa position de départ.' : 'puis reste où elle est.');
}
const ETAPES = {
  counting: s => `Train dans le circuit : passage ${s.seen} sur ${s.needed} avant de changer de voie`,
  clearing: () => 'Le train dégage, la table va changer de voie',
  switching: () => 'La table change de voie',
  leaving: s => s.waiting === 'release' ? 'Voie changée : en attente du détecteur de sortie' : `Voie changée : passage ${s.seen} sur ${s.needed}`,
  homing: () => 'Le train repart, la table va revenir',
  returning: () => 'La table revient en position d\'entrée',
};
const FAITS = {
  setup_open: ['Bluetooth allumé : le module peut recevoir un nouveau Wi-Fi par « Ajouter un module »', ''], setup_closed: ['Bluetooth éteint', ''],
  sensor_stuck: ['un détecteur reste actif : un train est arrêté dessus, ou il est en panne', 'ko'],
  sequence_started: ['séquence : un train est arrivé', ''], sequence_switched: ['séquence : voie changée, le train peut repartir', ''],
  sequence_done: ['séquence terminée', 'bon'], sequence_timeout: ['séquence abandonnée : le train n\'est pas repassé à temps', 'ko'],
  train_turned_back: ['le train est ressorti par où il était entré', ''], train_stuck: ['le train est entré sur l\'aiguillage et n\'en ressort pas : le module reste verrouillé', 'ko'],
  train_released: ['le détecteur de sortie a vu le train partir', ''],
  sensor_missing: ['un seul des deux détecteurs a vu le train : vérifie l\'autre', 'ko'],
  sequence_failed: ['séquence abandonnée : le changement de voie a échoué', 'ko'], sequence_cancelled: ['séquence abandonnée sur demande', 'ko'],
};
const ECHECS = { wifi: 'le nouveau Wi-Fi n\'a pas marché, le module est revenu à l\'ancien', download: 'téléchargement interrompu', checksum: 'fichier abîmé, refusé', size: 'taille inattendue', no_space: 'pas assez de place', flash: 'écriture impossible', bad_request: 'demande incomplète' };
// Ce que répond le banc quand il n'envoie pas l'ordre.
const REFUS = {
  inconnu: 'module inconnu du banc', hors_ligne: 'le module est hors ligne : l\'ordre n\'est pas parti', en_ligne: 'le module est de nouveau relié : il faut son code pour l\'oublier', debit: 'trop d\'ordres à la suite, attends une seconde',
  code: 'code d\'appairage manquant ou faux', bloque: 'trop de codes faux : attends 5 minutes', valeur: 'valeur refusée par le banc', programme: 'aucun programme compilé sur ce PC',
};
const RAISONS = { stopped: 'arrêt d\'urgence enclenché', code: 'code d\'appairage manquant ou faux', bad_request: 'demande incomplète', updating: 'une mise à jour est en cours', sequence: 'une séquence est en cours', busy: 'le module est occupé', bad_config: 'réglage refusé', train: 'un train est sur l\'aiguillage', moving: 'un mouvement est déjà en cours', bad_position: 'position inconnue', unknown_command: 'ordre inconnu' };

function carte(id) {
  if (modules[id]) return modules[id];
  document.getElementById('vide')?.remove();
  const el = document.createElement('section');
  el.className = 'module';
  el.innerHTML = `
    <div class="tete"><span class="nom"></span><span class="tech"></span><span class="pastille ligne">hors ligne</span><span class="pastille train" hidden>train</span><span class="info"></span></div>
    <div class="voie"><div data-p="left"><b>LEFT</b>voie directe</div><div data-p="right"><b>RIGHT</b>voie déviée</div></div>
    <div class="boutons"><button data-o="left">Gauche</button><button data-o="right">Droite</button><button class="second" data-o="toggle">Basculer</button></div>
    <div class="sequence" hidden></div>
    <div class="chiffres"><span>Passages <b class="passages">0</b></span><span>Wi-Fi <b class="rssi">–</b></span><span>Allumé depuis <b class="duree">–</b></span></div>
    <div class="maj" hidden><span class="maj-texte"></span> <button class="second r-maj">Installer</button></div>
    <details class="circuit"><summary>Type de circuit : <b class="cmode">–</b></summary>
      <div class="reglages">
        <label>Fonctionnement <select class="r-mode"><option value="manual">Manuel : la table ne bouge que sur ordre</option><option value="auto">Automatique : la table suit les passages du train</option></select></label>
        <label class="pour-seq">Position de la table quand le train arrive <select class="r-entry"><option value="left">LEFT, voie directe</option><option value="right">RIGHT, voie déviée</option><option value="any">Peu importe</option></select></label>
        <label class="pour-seq">Passages avant de changer de voie <input type="number" class="r-before" min="1" max="9" value="1"></label>
        <label class="pour-seq">Passages ensuite, sur la nouvelle voie <input type="number" class="r-after" min="0" max="9" value="1"></label>
        <label class="coche pour-seq"><input type="checkbox" class="r-home"> Revenir ensuite à la position de départ</label>
        <label>Second détecteur (le premier est dans le module) <select class="r-s2"><option value="off">Pas de second détecteur</option><option value="direction">Sur la même voie que le premier, plus loin</option><option value="zone-left">Sur la voie directe, de l'autre côté de la table</option><option value="zone-right">Sur la voie déviée, de l'autre côté de la table</option><option value="release">Loin du module, après un top hat</option></select></label>
        <div class="plan"></div>
        <p class="aide"></p>
        <div class="boutons"><button class="r-ok">Appliquer</button><button class="second r-sim">Simuler le détecteur 1</button><button class="second r-sim2">Simuler le détecteur 2</button><button class="second r-reset">Abandonner la séquence</button></div>
      </div>
    </details>
    <details class="circuit entretien"><summary>Wi-Fi et module</summary>
      <div class="reglages">
        <p class="aide">Changer de Wi-Fi : le module essaie le nouveau réseau. S'il n'y retrouve pas ce serveur en 30 secondes, il revient tout seul à l'ancien.</p>
        <label>Nom du nouveau Wi-Fi <input type="text" class="w-ssid" maxlength="32" autocomplete="off"></label>
        <label>Mot de passe <input type="password" class="w-pass" maxlength="64" autocomplete="new-password"></label>
        <label>Code du module, sur son étiquette <input type="text" class="w-code" inputmode="numeric" maxlength="9" autocomplete="off" placeholder="1234 5678"></label>
        <div class="boutons"><button class="w-ok">Changer de Wi-Fi</button></div>
        <p class="aide w-aide"></p>
        <div class="boutons"><button class="second w-oublie">Oublier ce module</button></div>
      </div>
    </details>
    <div class="journal"></div>`;
  el.querySelector('.nom').textContent = 'Module';
  el.querySelector('.tech').textContent = id;
  el.querySelectorAll('button[data-o]').forEach(b => b.addEventListener('click', () => envoiOrdre(id, { cmd: 'set_position', position: b.dataset.o })));
  const q = c => el.querySelector(c);
  const saisie = () => ({ mode: q('.r-mode').value, entry: q('.r-entry').value, before: Number(q('.r-before').value), after: Number(q('.r-after').value), returnHome: q('.r-home').checked, ...versModule(q('.r-s2').value) });
  const visibles = () => {
    const c = saisie();
    q('.aide').textContent = resume(c);
    q('.plan').innerHTML = plan(q('.r-s2').value, modules[id]?.state?.position);
    el.querySelectorAll('.pour-seq').forEach(x => x.hidden = c.mode === 'manual');
    if (c.mode === 'auto') {
      // Avec un détecteur de sortie, c'est lui qui décide : le nombre de passages ne sert plus.
      q('.r-after').closest('label').hidden = c.sensor2 === 'release';
      q('.r-home').closest('label').hidden = c.after === 0;
    }
  };
  el.querySelectorAll('.reglages select, .reglages input').forEach(x => { x.addEventListener('change', visibles); x.addEventListener('input', visibles); });
  visibles();
  const clic = (c, action) => q(c).addEventListener('click', action);
  clic('.r-ok', () => envoiOrdre(id, { cmd: 'set_config', ...saisie() }));
  clic('.r-maj', () => poste(id, '/maj', { id }));
  clic('.r-sim', () => envoiOrdre(id, { cmd: 'sim_pass', sensor: 1 }));
  clic('.r-sim2', () => envoiOrdre(id, { cmd: 'sim_pass', sensor: 2 }));
  clic('.r-reset', () => envoiOrdre(id, { cmd: 'reset_sequence' }));
  // Le code de l'étiquette : le banc ne le connaît pas à ta place, il faut le taper.
  const code = () => {
    const c = q('.w-code').value.replace(/\D/g, '');
    if (c.length === 8) return c;
    note(id, 'tape le code à huit chiffres du module', 'ko');
    q('.w-code').focus();
  };
  clic('.w-ok', async () => {
    const ssid = q('.w-ssid').value.trim(), c = ssid ? code() : note(id, 'donne le nom du nouveau Wi-Fi', 'ko');
    if (!c) return;
    const pass = q('.w-pass').value;
    if (!await poste(id, '/module/wifi', { id, ssid, pass, code: c })) return;
    q('.w-pass').value = q('.w-code').value = '';
    note(id, `le module essaie le Wi-Fi « ${ssid} » : il sera hors ligne quelques secondes`);
  });
  // Deux clics pour confirmer : le premier arme le bouton pendant 5 secondes.
  let arme = 0;
  clic('.w-oublie', () => {
    // Hors ligne, on le retire seulement du banc : pas besoin de son code.
    const b = q('.w-oublie'), horsLigne = !modules[id].status?.online, c = horsLigne || code();
    if (!c) return;
    if (Date.now() > arme) {
      arme = Date.now() + 5000;
      b.dataset.arme = '1';
      b.textContent = 'Cliquer encore pour confirmer';
      setTimeout(() => { if (b.dataset.arme) { delete b.dataset.arme; dessine(id); } }, 5000);
      return;
    }
    arme = 0;
    delete b.dataset.arme;
    q('.w-code').value = '';
    if (horsLigne) poste(id, '/module/retirer', { id }); else poste(id, '/oublier', { id, code: c });
  });
  liste.append(el);
  return modules[id] = { el, status: null, state: null, config: null, maj: '', nom: '', visibles };
}

function note(id, texte, classe) {
  const j = carte(id).el.querySelector('.journal');
  const l = document.createElement('div');
  if (classe) l.className = classe;
  l.textContent = new Date().toLocaleTimeString() + '  ' + texte;
  j.prepend(l);
  while (j.children.length > 40) j.lastChild.remove();
}

function duree(s) { return s < 60 ? s + ' s' : s < 3600 ? Math.floor(s / 60) + ' min' : Math.floor(s / 3600) + ' h ' + Math.floor(s % 3600 / 60) + ' min'; }

function dessine(id) {
  const m = carte(id), el = m.el, s = m.state || {}, enLigne = !!(m.status && m.status.online);
  const p = el.querySelector('.ligne');
  p.textContent = enLigne ? 'en ligne' : 'hors ligne';
  p.className = 'pastille ligne ' + (enLigne ? 'on' : 'off');
  el.querySelector('.pastille.train').hidden = !(enLigne && s.train);
  el.querySelector('.nom').textContent = m.nom || (m.status && m.status.name) || 'Module';
  el.querySelector('.info').textContent = m.status && m.status.online ? `${m.status.type} · ${m.status.fw} · ${m.status.ip}` : '';
  el.querySelectorAll('.voie div').forEach(d => {
    d.className = s.moving && s.target === d.dataset.p ? 'vers' : !s.moving && s.position === d.dataset.p ? 'ici' : '';
  });
  // Hors ligne, tout est grisé sauf « Supprimer de la page ».
  el.querySelectorAll('button').forEach(b => b.disabled = !enLigne && !b.classList.contains('w-oublie'));
  const seq = el.querySelector('.sequence');
  seq.hidden = !(enLigne && s.sequence);
  if (s.sequence) seq.textContent = (lit(ETAPES, s.sequence.stage) || (() => s.sequence.stage))(s.sequence);
  const fw = m.status && m.status.fw, dispo = programme && enLigne && fw && programme.version !== fw;
  el.querySelector('.maj').hidden = !dispo && !m.maj;
  el.querySelector('.maj-texte').textContent = m.maj || (dispo ? `Version ${programme.version} prête sur ce PC (le module a la ${fw}).` : '');
  el.querySelector('.r-maj').hidden = !!m.maj || !dispo;
  el.querySelector('.r-sim').hidden = !(m.status && m.status.hw === 'devkit');
  el.querySelector('.r-sim2').hidden = el.querySelector('.r-sim').hidden || !m.config || m.config.sensor2 === 'off';
  el.querySelector('.r-reset').hidden = !(s.sequence || s.inside || s.waitingFirstPass);
  // En ligne : on le remet à zéro et on le retire. Hors ligne : on le retire seulement.
  if (!el.querySelector('.w-oublie').dataset.arme) el.querySelector('.w-oublie').textContent = enLigne ? 'Oublier ce module' : 'Supprimer de la page';
  el.querySelector('.w-aide').textContent = enLigne
    ? 'Oublier ce module : il efface son Wi-Fi et ses réglages, puis disparaît de cette page. Il faudra refaire sa mise en route. Son code d\'appairage ne change pas.'
    : 'Ce module est hors ligne. Tu peux le supprimer de cette page : rien n\'est effacé dans le module, il reviendra dans la liste s\'il se rallume et retrouve son Wi-Fi.';
  el.querySelectorAll('.w-ssid, .w-pass, .w-ok').forEach(x => x.disabled = !enLigne);
  el.querySelector('.r-reset').textContent = s.sequence ? 'Abandonner la séquence' : 'Déclarer la voie libre';
  el.querySelector('.pastille.train').textContent = s.inside ? 'train sur l\'aiguillage' : 'train';
  el.querySelector('.passages').textContent = s.trainCount ?? 0;
  el.querySelector('.rssi').textContent = s.rssi != null ? s.rssi + ' dBm' : '–';
  el.querySelector('.duree').textContent = s.uptime != null ? duree(s.uptime) : '–';
}

function recu({ id, sujet, contenu }) {
  const m = carte(id);
  if (sujet === 'status') { const avant = m.status && m.status.online; m.status = contenu; if (avant !== contenu.online) note(id, contenu.online ? 'module relié' : 'module disparu', contenu.online ? 'bon' : 'ko'); }
  if (sujet === 'state') m.state = contenu;
  if (sujet === 'config') reglages(id, contenu);
  if (sujet === 'nom') m.nom = contenu.nom;
  if (sujet === 'event' && lit(FAITS, contenu.event)) note(id, ...lit(FAITS, contenu.event));
  if (sujet === 'event' && contenu.event === 'update_progress') m.maj = `Mise à jour : ${contenu.percent} %`;
  if (sujet === 'event' && contenu.event === 'update_done') { m.maj = ''; note(id, 'mise à jour réussie : la nouvelle version est confirmée', 'bon'); }
  if (sujet === 'event' && contenu.event === 'update_rolled_back') { m.maj = ''; note(id, 'mise à jour refusée : la nouvelle version ne marchait pas, le module est revenu à l\'ancienne', 'ko'); }
  if (sujet === 'cmd' && contenu.cmd === 'update') m.maj = 'Mise à jour : téléchargement…';
  if (sujet === 'ack' && m.maj && contenu.status === 'done') m.maj = 'Mise à jour installée : le module redémarre et essaie la nouvelle version…';
  if (sujet === 'ack' && m.maj && (contenu.status === 'failed' || contenu.status === 'rejected')) m.maj = '';
  if (sujet === 'cmd') note(id, `ordre ${contenu.id} envoyé : ${contenu.position || contenu.cmd}`);
  if (sujet === 'ack') note(id, `ordre ${contenu.id} : ` + ({ accepted: 'reçu, le mouvement commence', done: 'terminé' + (contenu.position ? ', position ' + contenu.position : ''), rejected: 'refusé, ' + (lit(RAISONS, contenu.reason) || contenu.reason), failed: 'échec, ' + (lit(ECHECS, contenu.reason) || contenu.reason) }[contenu.status] || contenu.status), contenu.status === 'done' ? 'bon' : contenu.status === 'accepted' ? '' : 'ko');
  if (sujet === 'state' && m.planPos !== contenu.position) { m.planPos = contenu.position; m.visibles(); }
  if (sujet === 'event' && contenu.event === 'train_pass') { m.el.querySelectorAll('.det').forEach(g => { g.classList.remove('vu'); void g.getBoundingClientRect(); g.classList.add('vu'); }); }
  if (sujet === 'event' && contenu.event === 'train_pass') note(id, 'un train est passé (n° ' + contenu.trainCount + ')' + ({ forward: ', du détecteur 1 vers le 2', backward: ', du détecteur 2 vers le 1' }[contenu.direction] || ''));
  dessine(id);
}

// Les réglages reçus du module remplissent le formulaire (jamais l'inverse en silence).
function reglages(id, c) {
  const m = carte(id), q = s => m.el.querySelector(s);
  m.config = c;
  q('.cmode').textContent = MODES[c.mode] || c.mode;
  q('.r-mode').value = c.mode;
  q('.r-entry').value = c.entry;
  q('.r-before').value = c.before;
  q('.r-after').value = c.after;
  q('.r-home').checked = c.returnHome;
  q('.r-s2').value = versPage(c);
  m.visibles();
}

function envoiOrdre(id, ordre) {
  return poste(id, '/ordre', { id, ordre });
}

// Envoie une demande au banc. Rend sa réponse, ou null après avoir noté le refus.
async function poste(id, chemin, corps) {
  try {
    const r = await fetch(chemin, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corps) });
    const reponse = await r.json();
    if (r.ok) return reponse;
    note(id, 'refusé : ' + (lit(REFUS, reponse.erreur) || reponse.erreur), 'ko');
  } catch { note(id, 'le banc ne répond pas', 'ko'); }
  return null;
}

// ---------- Ajouter un module, par Bluetooth ----------
const SVC = '6d630001-7377-4d43-8f1a-0c0a57e20001', C_INFO = '6d630002-7377-4d43-8f1a-0c0a57e20001', C_RX = '6d630003-7377-4d43-8f1a-0c0a57e20001', C_TX = '6d630004-7377-4d43-8f1a-0c0a57e20001';
const boite = document.getElementById('boite'), etape = document.getElementById('etape');
const ajout = { rx: null, code: '', ecoute: null, appareil: null };
const texte = s => { const d = document.createElement('div'); d.textContent = s; return d.innerHTML; };
function montre(html) { etape.innerHTML = html; if (!boite.open) boite.showModal(); }
etape.addEventListener('click', e => { if (e.target.closest('[data-ferme]')) ferme(); });
function ferme() { try { ajout.appareil?.gatt.disconnect(); } catch {} boite.close(); }
const envoie = o => ajout.rx.writeValue(new TextEncoder().encode(JSON.stringify({ ...o, code: ajout.code })));
const BARRES = r => (r > -60 ? 'très bon' : r > -72 ? 'bon' : r > -82 ? 'faible' : 'très faible');

document.getElementById('ajout').addEventListener('click', async () => {
  if (!navigator.bluetooth) return montre(`<h2>Bluetooth indisponible</h2><p>Ce navigateur ne sait pas parler en Bluetooth. Utilise Chrome ou Edge, sur PC ou sur Android.</p><div class="ligneb"><button data-ferme>Fermer</button></div>`);
  try {
    ajout.appareil = await navigator.bluetooth.requestDevice({ filters: [{ services: [SVC] }] });
    montre(`<h2>Connexion…</h2><p>Je me relie au module.</p>`);
    // Sous Windows, la première liaison Bluetooth tombe souvent aussitôt : on réessaie.
    let service;
    for (let essai = 1; ; essai++) {
      try {
        const gatt = await ajout.appareil.gatt.connect();
        await new Promise(r => setTimeout(r, 400));
        service = await gatt.getPrimaryService(SVC);
        break;
      } catch (e) {
        if (essai >= 5) throw e;
        montre(`<h2>Connexion…</h2><p>Je me relie au module (essai ${essai + 1}).</p>`);
        await new Promise(r => setTimeout(r, 900));
      }
    }
    const info = JSON.parse(new TextDecoder().decode(await (await service.getCharacteristic(C_INFO)).readValue()));
    ajout.rx = await service.getCharacteristic(C_RX);
    const tx = await service.getCharacteristic(C_TX);
    await tx.startNotifications();
    tx.addEventListener('characteristicvaluechanged', e => ajout.ecoute?.(JSON.parse(new TextDecoder().decode(e.target.value))));
    demandeCode(info);
  } catch (e) {
    if (e.name !== 'NotFoundError') montre(`<h2>Connexion impossible</h2><p class="erreur">${texte(e.message)}</p><div class="ligneb"><button data-ferme>Fermer</button></div>`);
  }
});

function demandeCode(info, erreur) {
  const connu = new URLSearchParams(location.search).get('code') || '';
  montre(`<h2>${texte(info.name)} trouvé</h2><p ${erreur ? 'class="erreur"' : ''}>${erreur || 'Tape le code à huit chiffres inscrit sur le module.'}</p>
    <input class="code" id="code" inputmode="numeric" maxlength="9" placeholder="1234 5678">
    <div class="ligneb"><button class="second" data-ferme>Annuler</button><button id="ok">Continuer</button></div>`);
  const champ = document.getElementById('code');
  champ.value = connu;
  champ.focus();
  const valide = () => {
    ajout.code = champ.value.replace(/\D/g, '');
    if (ajout.code.length !== 8) return;
    cherche(info);
  };
  document.getElementById('ok').addEventListener('click', valide);
  champ.addEventListener('keydown', e => { if (e.key === 'Enter') valide(); });
}

function cherche(info) {
  const reseaux = [];
  montre(`<h2>Recherche des Wi-Fi…</h2><p>Le module regarde quels réseaux il capte.</p>`);
  ajout.ecoute = m => {
    if (m.err === 'code') return demandeCode(info, 'Ce n\'est pas le bon code. Vérifie l\'étiquette du module.');
    if (m.err === 'locked') return montre(`<h2>Module bloqué</h2><p class="erreur">Trop de codes faux. Le module refuse tout pendant encore ${Math.ceil(Number(m.s) / 60) || 5} minute(s).</p><div class="ligneb"><button data-ferme>Fermer</button></div>`);
    if (m.net) reseaux.push(m);
    if (m.scan) choisit(info, reseaux);
  };
  envoie({ op: 'scan' });
}

function choisit(info, reseaux) {
  if (!reseaux.length) return montre(`<h2>Aucun Wi-Fi capté</h2><p>Rapproche le module de ta box, puis recommence.</p><div class="ligneb"><button class="second" data-ferme>Fermer</button><button id="re">Rechercher encore</button></div>`), document.getElementById('re').addEventListener('click', () => cherche(info));
  montre(`<h2>Choisis ton Wi-Fi</h2><p>Voici ce que le module capte, du plus fort au plus faible.</p><div class="reseaux"></div><div class="ligneb"><button class="second" data-ferme>Annuler</button></div>`);
  const liste = etape.querySelector('.reseaux');
  for (const r of reseaux) {
    const b = document.createElement('button');
    b.innerHTML = `<span>${texte(r.net)}</span><small>${BARRES(r.rssi)}</small>`;
    b.addEventListener('click', () => motDePasse(info, r));
    liste.append(b);
  }
}

function motDePasse(info, r, erreur) {
  if (!r.lock) return rejoint(info, r, '');
  montre(`<h2>${texte(r.net)}</h2><p ${erreur ? 'class="erreur"' : ''}>${erreur || 'Mot de passe de ce Wi-Fi. Il part vers le module et n\'est retenu nulle part ailleurs.'}</p>
    <input id="mdp" type="password" autocomplete="off" placeholder="Mot de passe du Wi-Fi">
    <div class="ligneb"><button class="second" data-ferme>Annuler</button><button id="ok">Connecter</button></div>`);
  const champ = document.getElementById('mdp');
  champ.focus();
  const valide = () => rejoint(info, r, champ.value);
  document.getElementById('ok').addEventListener('click', valide);
  champ.addEventListener('keydown', e => { if (e.key === 'Enter') valide(); });
}

async function rejoint(info, r, pass) {
  montre(`<h2>Connexion au Wi-Fi…</h2><p>Le module rejoint « ${texte(r.net)} ».</p>`);
  let adresses, port;
  try {
    ({ adresses, port } = await (await fetch('/infos')).json());
  } catch {
    return montre(`<h2>Banc à relancer</h2><p class="erreur">Le banc qui tourne est une ancienne version. Arrête-le avec Ctrl+C, relance « npm start », puis recommence.</p><div class="ligneb"><button data-ferme>Fermer</button></div>`);
  }
  ajout.ecoute = m => {
    if (m.wifi === 'bad_password') return motDePasse(info, r, 'Mot de passe refusé par la box. Réessaie.');
    if (m.wifi === 'not_found' || m.wifi === 'timeout') return montre(`<h2>Wi-Fi injoignable</h2><p class="erreur">Le module n'arrive pas à rejoindre ce réseau. Rapproche-le de la box.</p><div class="ligneb"><button data-ferme>Fermer</button></div>`);
    if (m.wifi === 'ok') montre(`<h2>Wi-Fi rejoint</h2><p>Le module cherche maintenant le serveur.</p>`);
    if (m.server === 'ok') { montre(`<h2>${texte(info.name)} est prêt</h2><p>Il est relié et apparaît dans la liste.</p><div class="ligneb"><button data-ferme>Terminer</button></div>`); }
    if (m.server === 'unreachable') montre(`<h2>Serveur injoignable</h2><p class="erreur">Le module a rejoint « ${texte(r.net)} » mais ne trouve pas ce PC. Le PC doit être sur le même réseau que lui : choisis le Wi-Fi de ta box. Si c'est déjà le cas, vérifie que le pare-feu de Windows autorise Node.js.</p><div class="ligneb"><button data-ferme>Fermer</button></div>`);
  };
  envoie({ op: 'wifi', ssid: r.net, pass, host: adresses.join(','), port });
}
// Les anciennes versions de cette page gardaient ici les mots de passe des Wi-Fi, en clair.
localStorage.removeItem('mc-wifi');

let programme = null;   // le programme compilé sur ce PC, s'il y en a un
const voitProgramme = () => fetch('/infos').then(r => r.json()).then(i => { programme = i.firmware; Object.keys(modules).forEach(dessine); }).catch(() => {});
voitProgramme();
setInterval(voitProgramme, 15000);

// Une page cachée ferme son flux : un navigateur n'ouvre que six liaisons par
// site, et une septième page ne pourrait plus envoyer un seul ordre.
let flux = null;
function ecoute() {
  flux?.close();
  flux = null;
  if (document.hidden) return;
  flux = new EventSource('/flux');
  flux.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.depart) {
      for (const id of Object.keys(modules)) if (!Object.hasOwn(m.depart, id)) retire(id);
      for (const [id, v] of Object.entries(m.depart)) {
        Object.assign(carte(id), { status: v.status, state: v.state, nom: v.nom || '' });
        if (v.config) reglages(id, v.config);
        dessine(id);
      }
    } else if (m.oublie) retire(m.oublie);
    else recu(m);
  };
}
function retire(id) { modules[id]?.el.remove(); delete modules[id]; }
document.addEventListener('visibilitychange', ecoute);
ecoute();
