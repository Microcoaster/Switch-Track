# Pupitre du Switch Track

La page de conduite d'un module : sa maquette 3D en direct, et les commandes.

```
cd tools/banc
npm install
node serveur.js
```

Puis ouvrir `http://localhost:8080/pupitre/`. Le pupitre passe par le serveur du banc d'essai (`tools/banc`), qui lui transmet l'état du module et envoie ses ordres.

## Ce qu'on y voit

- **La maquette**, vue de dessus par défaut. La table coulisse quand le module change de voie. Le train passe quand le détecteur le voit, et les LED de la carte recopient celles du module. Quatre points de vue, et la souris pour tourner autour.
- **L'état** du module en une phrase.
- **Les commandes** : voie `LEFT` ou `RIGHT`, mode manuel ou automatique, « voie libre », arrêt d'urgence.
- **Paramètres avancés** : emplacement du second détecteur (il se place sur la maquette), automatisme, informations, essais sans train, journal.

## Le train sur la maquette

Le module ne sait qu'une chose du train : ses passages devant le détecteur. La maquette en déduit de quel côté il est, puisqu'un passage le fait changer de côté. Avec un second détecteur placé sur la même voie, le sens est connu et la maquette se recale seule. Avec plusieurs trains, cette déduction ne tient plus.

## Fichiers

| Fichier | Rôle |
| --- | --- |
| `index.html` | La page : style, commandes, liaison avec le serveur. |
| `scene.js` | La maquette 3D, issue de la scène du film du dépôt. |
| `parts/` | Le train et les plaques de sol. |
| `switch.glb`, `carte.bin`, `carte.json` | Le modèle du module et celui de la carte. Trop lourds pour le dépôt (42 Mo) : sans eux, le pupitre marche sans la vue 3D. |
| `polices/` | Instrument Sans, Bricolage Grotesque, JetBrains Mono (licence OFL). |
