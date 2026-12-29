# Pupitre du Switch Track

La page de conduite des modules : leur maquette 3D en direct, et les commandes.

```
cd tools/banc
npm install
node serveur.js
```

Puis ouvrir `http://localhost:8080/pupitre/`. Le pupitre passe par le serveur du banc d'essai (`tools/banc`), qui lui transmet l'état des modules et envoie ses ordres. Il ne décide rien : un voyant change quand le module confirme, jamais au clic.

Un onglet caché se débranche du serveur et reprend l'état du moment quand on y revient : un navigateur n'ouvre que six liaisons vers le même serveur, et l'arrêt d'urgence doit toujours en trouver une libre. L'arrêt est envoyé même si la page croit le serveur perdu.

## Ce qu'on y voit

- **Modules** : tous les modules, chacun avec son image, son état et ses deux voies. « Tout arrêter » enclenche l'arrêt d'urgence de tous les modules en ligne.
- **Le pupitre d'un module**, sur un seul écran :
  - le module vu de dessus, en 3D : la table coulisse quand il change de voie, la voie ouverte s'éclaire, le détecteur s'allume au passage d'un train ;
  - les commandes : `LEFT`, `RIGHT`, sélecteur `MANU` / `AUTO`, `VOIE LIBRE`, arrêt d'urgence. L'arrêt part dès l'appui. Réarmer et libérer la voie se maintiennent une seconde. Arrêt enclenché, seuls le sélecteur et le réarmement répondent ;
  - les réglages : place du second détecteur, séquence automatique. Rien ne part avant « Appliquer » ;
  - le test, avec un ESP32 nu seulement : simuler un passage, ou toute la séquence.
- **Ajouter un module** : appairage en Bluetooth, avec Chrome ou Edge. Le mot de passe du Wi-Fi n'est ni gardé ni affiché.

La page marche aussi sur téléphone et au clavier.

## Fichiers

| Fichier | Rôle |
| --- | --- |
| `index.html` | La structure des trois pages. |
| `style.css` | Les couleurs, les boutons, la mise en page. |
| `app.js` | L'état des modules, les ordres, les réglages, la navigation. |
| `ajouter.js` | L'appairage en Bluetooth. |
| `scene.js` | La maquette 3D, issue de la scène du film du dépôt. |
| `geometrie.js` | Le cadrage et la position des voies, communs à la 3D et à la page. |
| `images/` | Le module en images : tuiles, et vue de secours sans la 3D. |
| `parts/` | Pièces de la scène. |
| `switch.glb`, `carte.bin`, `carte.json` | Le modèle du module et celui de la carte. Les deux premiers sont trop lourds pour le dépôt (42 Mo) : sans eux, le pupitre montre une image fixe. |
| `polices/` | Instrument Sans, Bricolage Grotesque, JetBrains Mono (licence OFL). |
