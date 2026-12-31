<div id="haut"></div>

# L'ancien pupitre

<a href="../../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/img/boutons/projet-dark.svg"><img src="../../docs/img/boutons/projet.svg" alt="Page du projet" height="40"></picture></a>

La première page de conduite, avec l'aiguillage en 3D. Elle marche toujours, mais les nouvelles fonctions vont dans le poste, la page actuelle.

<a href="../poste/README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/img/boutons/poste-dark.svg"><img src="../../docs/img/boutons/poste.svg" alt="Poste de conduite" height="40"></picture></a>

Ce dossier reste utile : le poste s'en sert pour sa vue 3D, l'ajout d'un module, ses polices et son logo.

## Ouvrir

```sh
cd tools/banc
npm ci --ignore-scripts   # la première fois
npm start
```

Puis ouvrir `http://localhost:8080/pupitre/`.

<a href="../banc/README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/img/boutons/banc-dark.svg"><img src="../../docs/img/boutons/banc.svg" alt="Serveur et banc d'essai" height="40"></picture></a>

## Ce qu'on y voit

- **Modules** : tous les modules, chacun avec son image, son état et ses deux voies. « Tout arrêter » enclenche l'arrêt d'urgence de tous les modules en ligne.
- **Le pupitre d'un module**, sur un seul écran : la vue de dessus en 3D, où la table coulisse quand le module change de voie ; les commandes `LEFT`, `RIGHT`, `MANU` / `AUTO`, `VOIE LIBRE` et l'arrêt d'urgence ; les réglages du second détecteur et de la séquence ; un essai, avec un ESP32 nu seulement.
- **Ajouter un module** : la mise en route par Bluetooth, dans Chrome ou Edge. Le mot de passe du Wi-Fi n'est ni gardé ni affiché.

Un voyant change quand le module confirme, jamais au clic. Un onglet caché se débranche du serveur, pour toujours laisser une liaison libre à l'arrêt d'urgence, et reprend l'état du moment quand on y revient.

## Les fichiers

| Fichier | Rôle | Sert aussi au poste |
|---|---|---|
| `index.html`, `style.css`, `app.js` | La page, ses couleurs, ses ordres et sa navigation. | |
| `ajouter.js` | L'appairage en Bluetooth. | oui |
| `scene.js` | La vue 3D en direct : lumière, caméra, mouvement. | oui |
| `maquette.js` | La maquette du module. Les images 3D du dépôt en viennent aussi. | oui |
| `geometrie.js` | Le cadrage et la position des voies. | oui |
| `images/` | Les images fixes du module. | |
| `polices/`, `microcoaster_blanc.svg` | Instrument Sans, Bricolage Grotesque et JetBrains Mono (licence OFL) ; le logo. | oui |

Les modèles 3D sont dans `docs/tools/scene3d/modeles/`. Le serveur les donne à l'adresse `/modeles/`. S'ils manquent, le pupitre montre une image fixe.

<a href="../../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/img/boutons/projet-dark.svg"><img src="../../docs/img/boutons/projet.svg" alt="Page du projet" height="40"></picture></a>&nbsp; <a href="#haut"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/img/boutons/haut-dark.svg"><img src="../../docs/img/boutons/haut.svg" alt="Haut de page" height="40"></picture></a>
