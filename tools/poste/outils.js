// Les petits outils de la page. Rien de ce qui vient d'un module ou du serveur ne passe
// par innerHTML : toujours textContent.

export const $ = id => document.getElementById(id);
export const el = (nom, attributs = {}, ...enfants) => {
  const e = document.createElement(nom);
  for (const [k, v] of Object.entries(attributs)) if (k === 'text') e.textContent = v; else if (v !== null && v !== false) e.setAttribute(k, v === true ? '' : v);
  e.append(...enfants.filter(Boolean));
  return e;
};
export const copie = id => $(id).content.firstElementChild.cloneNode(true);

// on n'écrit dans la page que ce qui change
export const ecrit = (e, t) => { if (e.textContent !== t) e.textContent = t; };
export const pose = (e, k, v) => { if (v === null || v === false || v === undefined) { if (e.hasAttribute(k)) e.removeAttribute(k); } else { const t = v === true ? '' : String(v); if (e.getAttribute(k) !== t) e.setAttribute(k, t); } };
export const cache = (e, oui) => { if (e.hidden !== !!oui) e.hidden = !!oui; };
export const classe = (e, nom, oui) => { if (e.classList.contains(nom) !== !!oui) e.classList.toggle(nom, !!oui); };
export const inerte = (e, oui) => pose(e, 'aria-disabled', oui ? 'true' : null);
export const actif = e => e.getAttribute('aria-disabled') !== 'true';
// met les enfants dans cet ordre, sans toucher à ceux qui sont déjà à leur place
export function aligne(parent, enfants) {
  enfants.forEach((e, i) => { if (parent.children[i] !== e) parent.insertBefore(e, parent.children[i] || null); });
  while (parent.children.length > enfants.length) parent.lastElementChild.remove();
}

export const calme = matchMedia('(prefers-reduced-motion: reduce)');
export const attend = ms => new Promise(f => setTimeout(f, ms));

// La mémoire du navigateur, qui peut manquer (navigation privée) : tant pis, on s'en passe.
export const range = (boite, suffixe = '') => ({
  lit(cle, sinon) { try { return JSON.parse(boite().getItem(cle + suffixe)) ?? sinon; } catch { return sinon; } },
  ecrit(cle, v) { try { v === null ? boite().removeItem(cle + suffixe) : boite().setItem(cle + suffixe, JSON.stringify(v)); } catch { /* rien */ } },
});

export function secoue(b) { if (!b) return; b.classList.remove('secoue'); void b.offsetWidth; b.classList.add('secoue'); setTimeout(() => b.classList.remove('secoue'), 260); }

const TOUCHES = [' ', 'Enter'];
let tenus = 0, retenu = null;
export const onTient = () => tenus > 0;   // un bouton est maintenu en ce moment : rien ne doit bouger

// Un maintien qui vient de réussir a souvent changé la page sous le doigt. Tant que la touche (ou le
// doigt) n'est pas relâchée, elle ne commande plus rien : sinon, réarmer ferait bouger la voie.
const relache = quoi => setTimeout(() => { if (retenu === quoi) retenu = null; }, 60);
addEventListener('keydown', e => {
  if (!retenu || e.key !== retenu.touche) return;
  if (!e.repeat) { retenu = null; return; }   // un nouvel appui : le relâchement s'est perdu en route
  e.preventDefault(); e.stopImmediatePropagation();
}, true);
addEventListener('keyup', e => { if (retenu && e.key === retenu.touche) { e.preventDefault(); relache(retenu); } }, true);
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { if (retenu?.doigt) relache(retenu); }, true);
addEventListener('click', e => { if (retenu && (retenu.doigt || e.detail === 0)) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
addEventListener('blur', e => { if (e.target === window) retenu = null; }, true);

// Ce qui retire une protection se maintient une seconde ; ce qui arrête se touche.
// `raison()` rend un texte si le bouton est bloqué, `null` s'il n'est pas concerné, '' s'il répond.
export function maintien(b, { raison = () => '', fin, court, refus }) {
  let minuteur = 0, appui = false;
  const lache = trop => { if (!minuteur) return; clearTimeout(minuteur); minuteur = 0; tenus--; b.classList.remove('tient'); if (trop) court?.(); };
  const tient = par => {
    if (minuteur) return;
    const non = raison(); if (non === null) return; if (non) return refus?.(non);
    b.classList.add('tient'); tenus++;
    minuteur = setTimeout(() => { lache(false); if (!b.isConnected || raison() !== '') return; retenu = par; appui = false; fin(); }, 1000);
  };
  b.addEventListener('pointerdown', e => { appui = true; if (e.button === 0) tient({ doigt: true }); });
  for (const n of ['pointerup', 'pointerleave', 'pointercancel', 'blur']) b.addEventListener(n, () => lache(true));
  b.addEventListener('keydown', e => { if (TOUCHES.includes(e.key)) { e.preventDefault(); if (!e.repeat) tient({ touche: e.key }); } });
  b.addEventListener('keyup', e => { if (TOUCHES.includes(e.key)) { e.preventDefault(); lache(true); } });
  // un clic sans appui vient d'un lecteur d'écran : on lui dit quoi faire
  b.addEventListener('click', () => { if (!appui && raison() !== null) raison() ? refus?.(raison()) : court?.(); appui = false; });
  b.addEventListener('contextmenu', e => e.preventDefault());
}
// L'arrêt n'attend pas que le doigt se relève. Un clic sans appui (lecteur d'écran) compte aussi.
export function aLAppui(b, f) {
  let appui = false;
  const oublie = () => setTimeout(() => { appui = false; }, 60);
  b.addEventListener('pointerdown', e => { if (e.button === 0) { appui = true; f(); } });
  b.addEventListener('pointerup', oublie); b.addEventListener('pointercancel', oublie); b.addEventListener('pointerleave', oublie); b.addEventListener('blur', oublie);
  b.addEventListener('keydown', e => { if (TOUCHES.includes(e.key)) { e.preventDefault(); if (!e.repeat) { appui = true; f(); } } });
  b.addEventListener('keyup', e => { if (TOUCHES.includes(e.key)) { e.preventDefault(); oublie(); } });
  b.addEventListener('click', () => { if (!appui) f(); });
  b.addEventListener('contextmenu', e => e.preventDefault());
}

// Un groupe de boutons radio : un seul arrêt au clavier, les flèches choisissent.
export function radios(groupe, boutons, choisit) {
  boutons.forEach(b => b.addEventListener('click', () => choisit(b)));
  groupe.addEventListener('keydown', e => {
    const pas = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key], i = boutons.indexOf(document.activeElement);
    if (!pas || i < 0) return;
    e.preventDefault();
    const b = boutons[(i + pas + boutons.length) % boutons.length];
    b.focus(); choisit(b);
  });
}
export function coche(boutons, choisi) {
  for (const b of boutons) pose(b, 'aria-checked', b === choisi ? 'true' : 'false');
  const foyer = choisi || boutons[0];
  for (const b of boutons) if (b.tabIndex !== (b === foyer ? 0 : -1)) b.tabIndex = b === foyer ? 0 : -1;
}

// Le pointeur (ou le clavier) est-il dans cette zone ? Tant que oui, l'ordre ne change pas.
export function surveille(zone, delai = 0) {
  let dedans = false, sorti = 0;
  zone.addEventListener('pointerenter', () => { dedans = true; });
  zone.addEventListener('pointerleave', () => { dedans = false; sorti = performance.now(); });
  return () => dedans || performance.now() - sorti < (sorti ? delai : 0) || !!zone.querySelector(':focus-visible');
}
