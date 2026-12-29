// Ce que le banc retient d'un lancement à l'autre : l'empreinte du code
// d'appairage de chaque module, et le nom que son propriétaire lui a donné.
// Le fichier reste sur ce PC (il est ignoré par git).
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { idValide, estObjet, nomPropre } = require('./gardes');

const MODULES_MAX = 200;
const empreinte = (code, sel) => crypto.scryptSync(code, Buffer.from(sel, 'hex'), 32, { N: 4096 }).toString('hex');

class Donnees {
  constructor(fichier) {
    this.fichier = fichier;
    this.modules = new Map();   // identifiant -> { sel, empreinte, nom }
    let texte;
    try { texte = fs.readFileSync(fichier, 'utf8'); } catch { return; }
    try {
      for (const [id, m] of Object.entries(JSON.parse(texte).modules)) {
        if (!idValide(id) || !estObjet(m) || this.modules.size >= MODULES_MAX) continue;
        const garde = {};
        if (/^[0-9a-f]{32}$/.test(m.sel) && /^[0-9a-f]{64}$/.test(m.empreinte)) Object.assign(garde, { sel: m.sel, empreinte: m.empreinte });
        const nom = nomPropre(m.nom);
        if (nom) garde.nom = nom;
        this.modules.set(id, garde);
      }
    } catch {
      // Fichier abîmé : on le met de côté plutôt que de l'écraser.
      const cote = `${fichier}.abime`;
      try { fs.renameSync(fichier, cote); } catch { /* tant pis */ }
      console.error(`Fichier illisible, mis de côté : ${cote}. Les codes des modules seront réappris.`);
    }
  }

  ecrit() {
    const temporaire = `${this.fichier}.tmp`;
    try {
      fs.writeFileSync(temporaire, JSON.stringify({ modules: Object.fromEntries(this.modules) }, null, 2) + '\n', { mode: 0o600 });
      fs.renameSync(temporaire, this.fichier);
    } catch (e) { console.error(`Impossible d'écrire ${path.basename(this.fichier)} : ${e.message}`); }
  }

  connu(id) { return !!this.modules.get(id)?.empreinte; }

  // Compare un code à celui déjà retenu pour ce module.
  codeBon(id, code) {
    const m = this.modules.get(id);
    return !!m?.empreinte && crypto.timingSafeEqual(Buffer.from(empreinte(code, m.sel), 'hex'), Buffer.from(m.empreinte, 'hex'));
  }

  // Première rencontre : on retient le code. Un code déjà retenu n'est jamais remplacé.
  apprend(id, code) {
    if (this.connu(id)) return false;
    if (!this.modules.has(id) && this.modules.size >= MODULES_MAX) return false;
    const sel = crypto.randomBytes(16).toString('hex');
    this.modules.set(id, { ...this.modules.get(id), sel, empreinte: empreinte(code, sel) });
    this.ecrit();
    return true;
  }

  nom(id) { return this.modules.get(id)?.nom || ''; }
  nomme(id, nom) {
    const m = { ...this.modules.get(id) };
    if (nom) m.nom = nom; else delete m.nom;
    if (Object.keys(m).length) this.modules.set(id, m); else this.modules.delete(id);
    this.ecrit();
  }

  oublie(id) { if (this.modules.delete(id)) this.ecrit(); }
}

module.exports = { Donnees, MODULES_MAX };
