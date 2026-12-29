# Pupitre du Switch Track

La page de conduite d'un module : sa maquette 3D en direct, et les commandes.

```
cd tools/banc
npm install
node serveur.js
```

Puis ouvrir `http://localhost:8080/pupitre/`. Le pupitre passe par le serveur du banc d'essai (`tools/banc`), qui lui transmet l'état du module et envoie ses ordres.

## Ce qu'on y voit

- **Modules** : la liste de tous les modules, avec pour chacun son état, ses deux voies et son arrêt. « Tout arrêter » enclenche l'arrêt d'urgence de tous les modules en ligne.
- **Le pupitre d'un module**, sur un seul écran :
  - le module vu de dessus, en 3D : la table coulisse quand il change de voie, le détecteur s'allume quand il voit un train, les LED de la carte recopient celles du module ;
  - les commandes : voie `LEFT` ou `RIGHT`, sélecteur manuel / automatique, « voie libre », arrêt d'urgence. Arrêt enclenché, seuls le sélecteur et « Réarmer » répondent ;
  - les réglages : emplacement du second détecteur, séquence automatique, et un onglet d'essai qui simule le passage d'un train.

## Fichiers

| Fichier | Rôle |
| --- | --- |
| `index.html` | La page : style, commandes, liaison avec le serveur. |
| `scene.js` | La maquette 3D, issue de la scène du film du dépôt. |
| `parts/` | Pièces de la scène. |
| `switch.glb`, `carte.bin`, `carte.json` | Le modèle du module et celui de la carte. Trop lourds pour le dépôt (42 Mo) : sans eux, le pupitre marche sans la vue 3D. |
| `polices/` | Instrument Sans, Bricolage Grotesque, JetBrains Mono (licence OFL). |
