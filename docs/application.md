<div id="haut"></div>

# Lancer l'application web

<a href="../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/projet-dark.svg"><img src="img/boutons/projet.svg" alt="Page du projet" height="40"></picture></a>&nbsp; <a href="application.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/francais-actif-dark.svg"><img src="img/boutons/francais-actif.svg" alt="Français" height="40"></picture></a>&nbsp; <a href="en/application.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/english-dark.svg"><img src="img/boutons/english.svg" alt="English" height="40"></picture></a>

Lancer le serveur, relier un module, essayer les pages.

## Qui parle à qui

| Qui | Parle à | Pour | Port |
|---|---|---|---|
| **Le navigateur** | le serveur, dans les deux sens | les pages, les ordres et l'état des modules | 8080 |
| **Chaque module** | le serveur, dans les deux sens | les messages MQTT : ordres, réponses, état | 1883 |
| **Chaque module** | le serveur | télécharger une mise à jour | 8081 |

Les modules ne se parlent pas entre eux. Le navigateur ne parle directement à un module que pour sa mise en route, en Bluetooth ou sur la page de réglage du module.

## Démarrer

Il faut Node.js 22.19 ou plus récent (`nodejs.org`).

```sh
cd tools/banc
npm ci --ignore-scripts      # une seule fois
npm start
```

Sans matériel, un module simulé se lance dans un second terminal. Il porte le numéro `MC-ST-FA0001` et le code `12345678` :

```sh
cd tools/banc
npm run faux-module
```

Ouvrir ensuite cette adresse dans un navigateur :

```text
http://localhost:8080/poste/boitiers.html
```

En ajoutant `?demo=1` à la fin, la page montre dix modules fictifs, sans rien brancher.

## Ajouter un module

La mise en route se fait en Bluetooth, dans Chrome ou Edge, avec **Ajouter un module** en haut à droite. La page trouve le module, puis demande trois choses : son code à huit chiffres, le Wi-Fi à rejoindre et un nom.

**Le code** est tiré au hasard au premier démarrage du module, puis ne change plus. Le module l'affiche à chaque démarrage sur son port série (`python -m platformio device monitor`), et nulle part ailleurs. Le noter sur une étiquette collée au module : c'est « le code de l'étiquette » que la page demande.

<p align="center">
  <a href="img/interface/ajouter-code.png?raw=true"><img src="img/web/interface/ajouter-code.webp" alt="Fenêtre d'ajout d'un module : saisie du code à huit chiffres" width="32%"></a>
  <a href="img/interface/ajouter-wifi.png?raw=true"><img src="img/web/interface/ajouter-wifi.webp" alt="Fenêtre d'ajout d'un module : liste des réseaux Wi-Fi" width="32%"></a>
  <a href="img/interface/ajouter-pret.png?raw=true"><img src="img/web/interface/ajouter-pret.webp" alt="Fenêtre d'ajout d'un module : le module est prêt, champ pour son nom" width="32%"></a>
</p>
<p align="center"><em>Figure 1. Ajouter un module : son code à huit chiffres, le réseau Wi-Fi choisi parmi ceux qu'il capte, puis son nom une fois relié au serveur.</em></p>

Sans Bluetooth, sur un iPhone par exemple, un module qui ne connaît aucun Wi-Fi crée son propre réseau, avec une page de réglage.

## D'autres écrans

<p align="center"><a href="img/interface/boitier-hors-ligne.png?raw=true"><img src="img/web/interface/boitier-hors-ligne.webp" alt="Le boîtier d'un module hors ligne, image grise et voyants éteints" width="100%"></a></p>
<p align="center"><em>Figure 2. Module hors ligne : l'image passe en gris et les voyants s'éteignent.</em></p>

<p align="center"><a href="img/interface/boitier-mise-a-jour.png?raw=true"><img src="img/web/interface/boitier-mise-a-jour.webp" alt="Le second volet ouvert pendant une mise à jour, avancement affiché à l'écran" width="100%"></a></p>
<p align="center"><em>Figure 3. Une mise à jour en cours, en démonstration : l'écran donne l'avancement.</em></p>

<p align="center"><a href="img/interface/pupitre.png?raw=true"><img src="img/web/interface/pupitre.webp" alt="Le premier pupitre, avec la maquette 3D de l'aiguillage et ses boutons" width="100%"></a></p>
<p align="center"><em>Figure 4. Le premier pupitre, avec la maquette 3D en direct.</em></p>

<p align="center"><a href="img/interface/banc.png?raw=true"><img src="img/web/interface/banc.webp" alt="La page du banc d'essai, avec la liste des messages échangés" width="100%"></a></p>
<p align="center"><em>Figure 5. La page du banc d'essai : les ordres envoyés à un module simulé et ses réponses.</em></p>

## Les essais

Ceux des pages et du serveur se lancent depuis la racine du dépôt :

```sh
node tools/poste/regles.test.js     # 29 essais : ce que la page affiche
node tools/poste/gestes.test.js     # 12 essais : maintenir, arrêter
node tools/banc/securite.js         # 311 vérifications du serveur
```

## Les guides détaillés

Le serveur, ses réglages et son banc d'essai ; les pages de conduite ; le premier pupitre en 3D.

<a href="../tools/banc/README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/banc-dark.svg"><img src="img/boutons/banc.svg" alt="Serveur et banc d'essai" height="40"></picture></a>&nbsp; <a href="../tools/poste/README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/poste-dark.svg"><img src="img/boutons/poste.svg" alt="Poste de conduite" height="40"></picture></a>&nbsp; <a href="../tools/pupitre/README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/pupitre-dark.svg"><img src="img/boutons/pupitre.svg" alt="Premier pupitre" height="40"></picture></a>

<a href="../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/projet-dark.svg"><img src="img/boutons/projet.svg" alt="Page du projet" height="40"></picture></a>&nbsp; <a href="#haut"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/haut-dark.svg"><img src="img/boutons/haut.svg" alt="Haut de page" height="40"></picture></a>
