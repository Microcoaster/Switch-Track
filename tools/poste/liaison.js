// La liaison avec le serveur du banc : un flux pour recevoir, des requêtes pour demander.
// demo.js offre la même chose sans serveur.

const SILENCE_MS = 35000, REPRISE_MS = 3000, RETOUR_MS = 1000;
// /infos et /module/connus ne répondent qu'au PC du serveur : ailleurs, on ne les demande pas.
const ici = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);

export function creeLiaison() {
  let flux = null, reprise = 0, retour = 0, vu = 0, rappels = null;

  function coupe() { clearTimeout(reprise); clearTimeout(retour); flux?.close(); flux = null; }
  function perdu() { coupe(); rappels.perdu(); if (!document.hidden) reprise = setTimeout(relie, REPRISE_MS); }
  function relie() {
    coupe();
    if (document.hidden) return;
    vu = Date.now();
    const f = flux = new EventSource('/flux');
    f.onmessage = e => {
      if (f !== flux) return;
      vu = Date.now();
      let m; try { m = JSON.parse(e.data); } catch { return; }
      if (m.depart) { clearTimeout(retour); rappels.depart(m); } else rappels.message(m);
    };
    f.addEventListener('ping', () => { vu = Date.now(); rappels.signe(); });
    f.onerror = () => { if (f === flux) perdu(); };
  }

  // Un navigateur n'ouvre que six liaisons vers un même serveur, et chaque flux en garde une. Un onglet
  // caché rend donc la sienne : l'arrêt d'urgence d'un autre onglet doit toujours en trouver une libre.
  document.addEventListener('visibilitychange', () => {
    if (!rappels) return;
    if (document.hidden) { coupe(); rappels.pause(); } else { relie(); retour = setTimeout(perdu, RETOUR_MS); }
  });
  // Une tablette qui perd le Wi-Fi garde parfois un flux « ouvert » et muet pendant des minutes.
  setInterval(() => { if (flux && Date.now() - vu > SILENCE_MS) perdu(); }, 1000);

  const lit = async chemin => { const r = await fetch(chemin); return r.ok ? r.json() : null; };
  return {
    ouvre(r) { rappels = r; relie(); },
    relie,
    async poste(chemin, corps) {
      const r = await fetch(chemin, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corps) });
      let lu = null; try { lu = await r.json(); } catch { /* réponse vide */ }
      return { ok: r.ok, code: r.status, corps: lu };
    },
    connus: async () => (ici ? (await lit('/module/connus').catch(() => null))?.modules || null : null),
    infos: async () => (ici ? lit('/infos').catch(() => null) : null),
  };
}
