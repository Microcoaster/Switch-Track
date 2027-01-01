// Pour Node : fait trouver « three » à la maquette, dans les modules du banc d'essai
// (npm ci dans tools/banc), ou dans le dossier donné par THREE.
//     node --import ./docs/tools/scene3d/trois.mjs script.mjs
import { registerHooks } from 'node:module';
import fs from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const THREE = process.env.THREE || fileURLToPath(new URL('../../../tools/banc/node_modules/three', import.meta.url));
if (!fs.existsSync(THREE)) { console.error(`three.js est introuvable dans ${THREE} : lancer « npm ci » dans tools/banc.`); process.exit(1); }
const racine = pathToFileURL(THREE).href;
registerHooks({
  resolve(nom, contexte, suite) {
    if (nom === 'three') return { url: `${racine}/build/three.module.js`, shortCircuit: true };
    if (nom.startsWith('three/addons/')) return { url: `${racine}/examples/jsm/${nom.slice(13)}`, shortCircuit: true };
    return suite(nom, contexte);
  },
});
