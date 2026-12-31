<div id="haut"></div>

# Le poste de conduite

<a href="../../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/img/boutons/projet-dark.svg"><img src="../../docs/img/boutons/projet.svg" alt="Page du projet" height="40"></picture></a>

Les pages qui servent à faire rouler le circuit. C'est l'interface actuelle ; l'ancien pupitre reste en place à côté.

<a href="../pupitre/README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/img/boutons/pupitre-dark.svg"><img src="../../docs/img/boutons/pupitre.svg" alt="Premier pupitre" height="40"></picture></a>

| Page | Adresse | Ce qu'on y fait |
|---|---|---|
| **Le circuit** | `/poste/` | Voir d'abord ce qui demande un geste, pourquoi, et le régler au même endroit. La liste des modules vient ensuite. |
| **Les boîtiers** | `/poste/boitiers.html` | Voir tous les modules d'un coup, chacun en miniature de son boîtier. |
| **Le boîtier** | `/poste/boitier.html#/MC-ST-…` | Conduire un module : voie, mode, voie libre, arrêt d'urgence. Il s'ouvre en deux temps : la porte découvre la séquence, un second volet découvre le module. |

## Ouvrir

Les pages sont servies par le serveur de `tools/banc` :

```sh
cd tools/banc
npm ci --ignore-scripts   # la première fois
npm start
```

Puis ouvrir `http://localhost:8080/poste/`. Sans carte branchée, `npm run faux-module` dans un second terminal fait un module d'essai.

<a href="../banc/README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/img/boutons/banc-dark.svg"><img src="../../docs/img/boutons/banc.svg" alt="Serveur et banc d'essai" height="40"></picture></a>

## La démonstration

`http://localhost:8080/poste/boitiers.html?demo=1` montre dix modules **fictifs**. Un bandeau le dit en haut de la page, et aucun ordre ne part au serveur. Leur code est `12345678`.

`?demo=1` marche sur les trois pages. Pour une situation précise, ajouter `&cas=` suivi de `calme`, `arret`, `horsligne`, `muet`, `vide`, `chargement` ou `perdu`.

Hors démonstration, tout vient du serveur.

## Conduire

- **Un voyant change quand le module confirme**, jamais au clic.
- **L'arrêt d'urgence part dès l'appui**, et la page l'envoie jusqu'à quatre fois tant que le module n'a pas répondu. Il part même si la page croit le serveur perdu.
- **Réarmer et déclarer la voie libre** demandent un appui maintenu d'une seconde.
- **Le loquet de droite ouvre la porte sur la séquence**, celui de la séquence ouvre le second volet sur le module. La vue s'approche de l'intérieur. Toute la partie ouverte, jusqu'au bord gauche de la page, ramène d'un niveau ; Échap aussi.
- **Rien ne part avant APPLIQUER** dans la séquence. Un brouillon survit à un rechargement.
- **« Tout arrêter »** ne touche pas un module hors ligne : la page le nomme, il faut couper son alimentation.
- **Après un réarmement**, chaque module en automatique attend sa propre confirmation VOIE LIBRE. C'est le module qui l'exige.

Retirer un module hors ligne et installer une mise à jour ne se font que depuis l'ordinateur du serveur. Les durées affichées (« hors ligne depuis 3 min ») repartent de zéro quand le serveur redémarre.

## L'adresse garde l'écran

| Dans l'adresse | Ce qu'elle garde |
|---|---|
| `?filtre=traiter` | Le filtre : `tous`, `traiter`, `ligne`, `hors`, `auto`. |
| `?tri=gravite` | Le tri : `nom`, `gravite`, `activite`. |
| `?q=gare` | La recherche. |
| `#/MC-ST-000001` | Le module ouvert. |
| `#/MC-ST-000001/sequence` | Ses réglages : `detecteur`, `sequence`, `test`, `module`. |
| `#/ajouter` | L'ajout d'un module. |

## Les fichiers

**Communs aux trois pages**

| Fichier | Rôle |
|---|---|
| `regles.js` | Ce qui va dans « À traiter », dans quel ordre, et la phrase du haut. Sans page ni réseau. Les types de module y sont déclarés (`TYPES`). |
| `etat.js` | Ce que le serveur dit des modules. |
| `liaison.js` | Le serveur : flux, demandes, reconnexion. |
| `ordres.js` | Les ordres, leurs réponses, les refus en clair. |
| `url.js`, `outils.js` | L'adresse de la page, les petits outils. |
| `demo.js` | Les modules fictifs, chargés seulement en démonstration. |

**Le circuit** : `index.html`, `app.js`, `actions.js` (les boutons de « À traiter ») et `vues/`, une vue par partie de l'écran.

**Les boîtiers** : `boitiers.html`, `boitiers.js`.

**Le boîtier**

| Fichier | Rôle |
|---|---|
| `boitier.html`, `boitier.js` | Le boîtier et ses commandes. |
| `porte.js` | L'ouverture des deux volets, et la vue qui s'approche. |
| `images/porte/` | Le revers des volets pendant qu'ils tournent, rendu d'avance par `rendu-porte/`. |
| `terminal.js` | L'intérieur : la séquence sur le second volet, le module au fond. |
| `table.js` | L'aiguillage vu de dessus : 201 images du modèle 3D, rendues d'avance dans `images/table` par `python docs/tools/tout.py poste`. |
| `afficheur.js` | La ligne de texte de l'écran. |

`reglages.html` renvoie les anciennes adresses vers le boîtier. La vue 3D du circuit et l'ajout par Bluetooth viennent de l'ancien pupitre (`../pupitre/scene.js`, `../pupitre/ajouter.js`), sans copie : ne pas supprimer ce dossier.

## Les essais

Depuis la racine du dépôt :

```sh
node tools/poste/regles.test.js     # les règles et la phrase du haut
node tools/poste/gestes.test.js     # maintenir, arrêter, au clavier et au doigt
node tools/banc/securite.js         # le serveur, dont les adresses du poste
```

<a href="../../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/img/boutons/projet-dark.svg"><img src="../../docs/img/boutons/projet.svg" alt="Page du projet" height="40"></picture></a>&nbsp; <a href="#haut"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/img/boutons/haut-dark.svg"><img src="../../docs/img/boutons/haut.svg" alt="Haut de page" height="40"></picture></a>
