/* MicroCoaster – Switch Track : comportements de la page. Aucune dépendance. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.documentElement.classList.add('js');

  /* ── langue ── */
  const langue = () => document.documentElement.lang;
  const poserLangue = (l) => {
    document.documentElement.lang = l;
    $$('.langue button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.l === l)));
    document.title = l === 'en' ? 'MicroCoaster – Switch Track v1.0, track switch control board' : 'MicroCoaster – Switch Track v1.0, carte de commande d’aiguillage';
    try { localStorage.setItem('mc-langue', l); } catch (e) { /* navigation privée */ }
    document.dispatchEvent(new Event('langue'));
  };
  let l0 = null;
  try { l0 = localStorage.getItem('mc-langue'); } catch (e) { /* rien */ }
  poserLangue(l0 || ((navigator.language || 'fr').toLowerCase().startsWith('fr') ? 'fr' : 'en'));
  $$('.langue button').forEach((b) => b.addEventListener('click', () => poserLangue(b.dataset.l)));
  const t = (el) => el.dataset[langue()] || '';

  /* ── barre, menu, apparitions ── */
  const barre = $('.barre');
  addEventListener('scroll', () => barre.classList.toggle('pose', scrollY > 20), { passive: true });
  const liens = $$('.barre nav a');
  const vues = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) liens.forEach((a) => a.classList.toggle('ici', a.getAttribute('href') === '#' + e.target.id));
  }), { rootMargin: '-45% 0px -50% 0px' });
  $$('section.bloc[id]').forEach((s) => vues.observe(s));
  const app = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('vu'); app.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  $$('.vient').forEach((e) => app.observe(e));

  /* ── ouverture : la carte suit le pointeur ── */
  const scene = $('.scene');
  if (scene && !calme && matchMedia('(hover: hover)').matches) {
    const pl = $('.plateau', scene);
    addEventListener('pointermove', (e) => {
      if (scrollY > innerHeight) return;
      pl.style.setProperty('--ry', (-10 + (e.clientX / innerWidth - .5) * 22).toFixed(2) + 'deg');
      pl.style.setProperty('--rx', (6 - (e.clientY / innerHeight - .5) * 16).toFixed(2) + 'deg');
    }, { passive: true });
  }

  /* ── 01 : l'aiguillage ── */
  (() => {
    const svg = $('#aig'); if (!svg) return;
    const rD = $('#aig-droite'), rG = $('#aig-gauche'), lame = $('#aig-lame'), tige = $('#aig-tige'), train = $('#aig-train');
    const lecture = $('#aig-lecture'), bG = $('#aig-bg'), bD = $('#aig-bd');
    const ledG = $('#aig-led-g'), ledD = $('#aig-led-d'), c1 = $('#aig-c1'), c2 = $('#aig-c2');
    const PIVOT = 270, LAME = 132;
    const pG = rG.getPointAtLength(PIVOT + LAME), pD = rD.getPointAtLength(PIVOT + LAME);
    let k = 1, cible = 1, bouge = false, depart = 0, k0 = 1;   // k : 0 = droite (voie directe), 1 = gauche (voie déviée)
    let s = 0, voie = rG, avant = performance.now();
    const dire = (cle) => { lecture.innerHTML = lecture.dataset[cle + (langue() === 'en' ? 'En' : 'Fr')]; lecture.dataset.cle = cle; };
    const dessiner = () => {
      const x = pD.x + (pG.x - pD.x) * k, y = pD.y + (pG.y - pD.y) * k;
      lame.setAttribute('x2', x); lame.setAttribute('y2', y);
      tige.setAttribute('x2', x); tige.setAttribute('y2', y + 5);
      rG.classList.toggle('actif', k > .98); rD.classList.toggle('actif', k < .02);
      ledG.classList.toggle('on', !bouge && k === 1); ledD.classList.toggle('on', !bouge && k === 0);
    };
    const aller = (c) => {
      if (bouge || c === cible) return;
      cible = c; bouge = true; depart = performance.now(); k0 = k; dire('mvt');
      bG.setAttribute('aria-pressed', String(c === 1)); bD.setAttribute('aria-pressed', String(c === 0));
      if (calme) { k = c; bouge = false; dire(c ? 'gauche' : 'droite'); dessiner(); }
    };
    bG.addEventListener('click', () => aller(1)); bD.addEventListener('click', () => aller(0));
    document.addEventListener('langue', () => dire(lecture.dataset.cle || 'gauche'));
    const boucle = (ts) => {
      const dt = Math.min(60, ts - avant); avant = ts;
      if (bouge) {
        const p = Math.min(1, (ts - depart) / 1300), e = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
        k = k0 + (cible - k0) * e;
        if (p >= 1) { k = cible; bouge = false; dire(cible ? 'gauche' : 'droite'); }
        dessiner();
      }
      // le train attend devant l'aiguillage tant que la lame bouge
      const total = voie.getTotalLength();
      if (!(bouge && s > PIVOT - 70 && s < PIVOT + 6)) s += dt * .17;
      if (s < PIVOT) voie = k > .5 ? rG : rD;
      if (s > total + 40) { s = -40; }
      const p = voie.getPointAtLength(Math.max(0, Math.min(total, s))), q = voie.getPointAtLength(Math.max(0, Math.min(total, s + 2)));
      train.setAttribute('transform', `translate(${p.x} ${p.y}) rotate(${Math.atan2(q.y - p.y, q.x - p.x) * 180 / Math.PI})`);
      train.style.opacity = s < 0 || s > total ? 0 : 1;
      c1.classList.toggle('vu', Math.abs(s - 120) < 26);
      c2.classList.toggle('vu', voie === rD && Math.abs(s - 560) < 26);
      requestAnimationFrame(boucle);
    };
    dire('gauche'); dessiner();
    if (!calme) requestAnimationFrame(boucle); else { train.setAttribute('transform', 'translate(120 230)'); }
  })();

  /* ── 02 : visite de la carte ── */
  (() => {
    const zone = $('.visite'); if (!zone) return;
    const reperes = $$('.repere', zone), fiche = $('.fiche-zone');
    let i = 0;
    const montrer = (n) => {
      i = (n + reperes.length) % reperes.length;
      const r = reperes[i];
      reperes.forEach((x) => x.setAttribute('aria-pressed', String(x === r)));
      $('.n', fiche).textContent = String(i + 1).padStart(2, '0');
      $('h3', fiche).textContent = r.dataset[langue() === 'en' ? 'tEn' : 'tFr'];
      $('.desc', fiche).textContent = r.dataset[langue() === 'en' ? 'dEn' : 'dFr'];
      $('.refs', fiche).textContent = r.dataset.ref || '';
    };
    reperes.forEach((r, n) => r.addEventListener('click', () => montrer(n)));
    $('#zone-prec').addEventListener('click', () => montrer(i - 1));
    $('#zone-suiv').addEventListener('click', () => montrer(i + 1));
    document.addEventListener('langue', () => montrer(i));
    montrer(0);
  })();

  /* ── 03 : circulation de l'énergie ── */
  (() => {
    const svg = $('#nrj'); if (!svg) return;
    const MODES = {
      usb: { sous: ['usb', 'chg', 'sel', 'bus', 'reg', 'esp', 'hb', 'ver'], coupe: [], fils: ['usb-sel', 'sel-bus', 'bus-reg', 'reg-esp', 'bus-hb', 'hb-ver'] },
      charge: { sous: ['usb', 'chg', 'acc', 'sel', 'bus', 'reg', 'esp', 'hb', 'ver'], coupe: [], fils: ['usb-sel', 'sel-bus', 'bus-reg', 'reg-esp', 'bus-hb', 'hb-ver', 'usb-chg', 'chg-acc', 'esp-chg'] },
      accus: { sous: ['acc', 'prot', 'sel', 'bus', 'reg', 'esp', 'hb', 'ver'], coupe: [], fils: ['acc-prot', 'prot-sel', 'sel-bus', 'bus-reg', 'reg-esp', 'bus-hb', 'hb-ver'] },
      off: { sous: ['usb', 'chg', 'sel', 'bus'], coupe: ['reg', 'prot'], fils: ['usb-sel', 'sel-bus'] },
    };
    const touches = $$('[data-mode]'), texte = $('#nrj-texte');
    const poser = (m) => {
      const d = MODES[m];
      $$('.boite', svg).forEach((b) => { b.classList.toggle('sous', d.sous.includes(b.dataset.id)); b.classList.toggle('coupe', d.coupe.includes(b.dataset.id)); });
      $$('.fil', svg).forEach((f) => f.classList.toggle('passe', d.fils.includes(f.dataset.id)));
      touches.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === m)));
      $$('[data-pour]', texte).forEach((p) => { p.hidden = p.dataset.pour !== m; });
    };
    touches.forEach((b) => b.addEventListener('click', () => poser(b.dataset.mode)));
    poser('usb');
  })();

  /* ── 04 : les deux blocages de charge ── */
  (() => {
    const a = $('#io17'), b = $('#io2'), res = $('.resultat'); if (!a) return;
    const maj = () => {
      const cle = (a.getAttribute('aria-pressed') === 'true' ? '1' : '0') + (b.getAttribute('aria-pressed') === 'true' ? '1' : '0');
      res.classList.toggle('ok', cle === '11');
      $$('[data-cas]', res).forEach((e) => { e.hidden = e.dataset.cas !== cle; });
    };
    [a, b].forEach((x) => x.addEventListener('click', () => { x.setAttribute('aria-pressed', String(x.getAttribute('aria-pressed') !== 'true')); maj(); }));
    maj();
  })();

  /* ── 05 : les quatre couches ── */
  (() => {
    const pile = $('.pile'); if (!pile) return;
    const plans = $$('.plan', pile), boutons = $$('.liste-couches button'), gl = $('#ecart');
    let choix = null;
    const maj = () => {
      plans.forEach((p) => { p.classList.toggle('choisi', p.dataset.c === choix); p.classList.toggle('efface', choix !== null && p.dataset.c !== choix); });
      boutons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.c === choix)));
    };
    boutons.forEach((b) => b.addEventListener('click', () => { choix = choix === b.dataset.c ? null : b.dataset.c; maj(); }));
    gl.addEventListener('input', () => pile.style.setProperty('--ecart', gl.value + 'px'));
    pile.style.setProperty('--ecart', gl.value + 'px');
    if (!calme) {
      const axe = $('.axe', pile);
      pile.addEventListener('pointermove', (e) => {
        const r = pile.getBoundingClientRect();
        axe.style.transform = `rotateX(${58 - ((e.clientY - r.top) / r.height - .5) * 14}deg) rotateZ(${-32 + ((e.clientX - r.left) / r.width - .5) * 24}deg)`;
      });
      pile.addEventListener('pointerleave', () => { axe.style.transform = ''; });
    }
  })();

  /* ── 06 : la vue 3D se charge à la demande ── */
  (() => {
    const b = $('#charger3d'); if (!b) return;
    b.addEventListener('click', () => {
      const c = $('.vue3d'), f = document.createElement('iframe');
      f.src = '3d.html'; f.title = 'Switch Track v1.0 – 3D'; f.allow = 'fullscreen'; f.loading = 'eager';
      c.appendChild(f); $('.attente', c).remove(); f.focus();
    });
  })();
})();
