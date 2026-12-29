# Le poste de conduite

La page qui sert à faire rouler le circuit. Elle dit d'abord ce qui t'attend, pourquoi, et te donne le bouton pour le régler au même endroit. La liste des modules et le module ouvert viennent ensuite.

Le pupitre (`/pupitre/`) reste en place et ne change pas.

## Ouvrir

```
cd tools/banc
npm install      # la première fois
node serveur.js
```

Puis <http://localhost:8080/poste/>. Si le serveur tournait déjà avant l'ajout du poste, il faut le relancer.

Sans carte branchée, `node faux-module.js` dans un autre terminal fait un module d'essai (`MODULE_ID=MC-ST-000002` pour un second).

## La démonstration

<http://localhost:8080/poste/?demo=1> montre dix modules **fictifs**. Un bandeau le dit en haut de la page, et aucun ordre ne part au serveur. Tout ce qui est inventé est dans `demo.js`, qui n'est chargé que dans ce cas. Le code de leur étiquette est `12345678`.

Une situation précise : `?demo=1&cas=` suivi de `calme`, `arret`, `horsligne`, `muet`, `vide`, `chargement` ou `perdu`.

Hors démonstration, rien n'est inventé : tout vient du serveur (`/flux`).

## L'adresse garde l'écran

| Dans l'adresse | Ce que ça garde |
|---|---|
| `?filtre=traiter` | `tous`, `traiter`, `ligne`, `hors`, `auto` |
| `?tri=gravite` | `nom`, `gravite`, `activite` |
| `?q=gare` | la recherche |
| `#/MC-ST-000001` | le module ouvert |
| `#/MC-ST-000001/sequence` | ses réglages : `detecteur`, `sequence`, `test`, `module` |
| `#/ajouter` | l'ajout d'un module |

## Les fichiers

| Fichier | Rôle |
|---|---|
| `regles.js` | ce qui va dans « À traiter », dans quel ordre, et la phrase du haut. Sans page ni réseau. |
| `etat.js` | ce que le serveur dit des modules |
| `liaison.js` | le serveur : flux, demandes, reconnexion |
| `ordres.js` | les ordres, leurs réponses, les refus en clair |
| `actions.js` | les boutons de « À traiter » reliés aux ordres |
| `url.js` | lire et écrire l'adresse |
| `demo.js` | les modules fictifs |
| `vues/` | une vue par partie de l'écran |
| `images/` | l'icône, et les vues fixes montrées pendant que la 3D charge (faites avec `scene3d.photo(k, 1440, 810)`) |

La vue 3D et l'ajout par Bluetooth sont ceux du pupitre (`../pupitre/scene.js`, `../pupitre/ajouter.js`), pas une copie.

## Les essais

```
node tools/poste/regles.test.js     # les règles et la phrase du haut
node tools/poste/gestes.test.js     # maintenir, arrêter, au clavier et au doigt
node tools/banc/securite.js         # le serveur, dont les adresses du poste
```

## À savoir

- Les durées (« hors ligne depuis 3 min ») sont gardées en mémoire par le serveur : elles repartent de zéro quand il redémarre.
- Retirer un module hors ligne et installer une mise à jour se font depuis l'ordinateur du serveur.
- La page s'installe comme une application depuis <http://localhost:8080/poste/> (Chrome ou Edge). Depuis un autre appareil, sans HTTPS, le navigateur ne propose qu'un raccourci.
- Après un arrêt général, chaque module en AUTO demande sa propre confirmation VOIE LIBRE : c'est le programme de la carte qui l'exige.
- « Tout arrêter » ne touche pas un module hors ligne. La page le nomme, il faut couper son alimentation.
