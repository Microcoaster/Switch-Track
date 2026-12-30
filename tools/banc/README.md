# Le serveur

<a href="../../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/img/boutons/projet-dark.svg"><img src="../../docs/img/boutons/projet.svg" alt="Page du projet" height="40"></picture></a>

Un programme Node.js qui relie les modules aux pages, sur un ordinateur de la maison.

- Il reçoit et distribue les messages des modules : c'est le serveur MQTT.
- Il sert les pages de conduite à cet ordinateur.
- Il propose aux modules le programme compilé ici.

Il n'est fait que pour le réseau de la maison : voir **Ce qui est protégé**, plus bas.

| Page | Adresse | Rôle |
|---|---|---|
| **Le poste** | `/poste/` | La page de conduite actuelle. |
| **Les boîtiers** | `/poste/boitiers.html` | Un boîtier d'opérateur par module. |
| **Le banc** | `/` | La page technique : chaque message, chaque réglage, les mises à jour. |
| **L'ancien pupitre** | `/pupitre/` | La première page de conduite. |

<a href="../poste/README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/img/boutons/poste-dark.svg"><img src="../../docs/img/boutons/poste.svg" alt="Poste de conduite" height="40"></picture></a>&nbsp; <a href="../pupitre/README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/img/boutons/pupitre-dark.svg"><img src="../../docs/img/boutons/pupitre.svg" alt="Premier pupitre" height="40"></picture></a>

## Démarrer

Il faut Node.js 22.19 ou plus récent (`nodejs.org`). Une seule fois, dans ce dossier :

```sh
npm ci --ignore-scripts
```

Puis, à chaque fois :

```sh
npm start
```

Le programme affiche l'adresse de la page (`http://localhost:8080`) et l'adresse à donner au module.

## Sans matériel

Dans un second terminal, dans ce dossier :

```sh
npm run faux-module
```

Un module `MC-ST-FA0001` apparaît, code `12345678`. Un train y passe toutes les 20 secondes ; pendant 2 secondes, il refuse de changer de voie. Il reste en manuel et ne déroule pas de séquence.

| Variable | Par défaut | Rôle |
|---|---|---|
| `MODULE_ID` | `MC-ST-FA0001` | Son identifiant. Un autre, et un second module apparaît. |
| `MODULE_CODE` | `12345678` | Son code d'appairage. |
| `MODULE_HW` | `pc` | `devkit` : il accepte « Simuler un passage ». |
| `TRAINS` | | `0` : aucun train ne passe seul. |
| `TRAIN_MS` | `20000` | L'écart entre deux trains. |
| `HOTE`, `MQTT_PORT` | `127.0.0.1`, `1883` | Le serveur à rejoindre. |

## Avec un ESP32 nu

1. Téléverser le programme du dépôt, depuis sa racine : `python -m platformio run -e devkit -t upload`.
2. Lire le code à huit chiffres du module sur le port série, au démarrage : `python -m platformio device monitor`.
3. Ouvrir la page dans Chrome ou Edge, sur un ordinateur qui a le Bluetooth, et choisir **Ajouter un module**.
4. Choisir « Switch Track XXXX » (la fin de son identifiant), puis taper le code, choisir le Wi-Fi et donner son mot de passe.

> [!CAUTION]
> Chaque carte a son programme : `-e devkit` pour un ESP32 nu, `-e carte-v1` pour la carte Switch Track v1.0. Ne jamais mettre celui de l'ESP32 nu sur la carte : il annoncerait des mouvements que le vérin ne fait pas, et ne surveillerait pas les accus.

Sur l'ESP32 :

| Élément | Rôle |
|---|---|
| Bouton `BOOT` | Court : change de voie. De 2 à 5 s : réarme après un arrêt, sinon déclare la voie libre. De 5 à 10 s : rallume le Bluetooth 2 minutes. 10 s : efface tout. |
| LED bleue (IO2) | Clignote lentement : attend sa mise en route. Clignote vite : Wi-Fi ou serveur absent. Fixe : relié. |
| IO14 reliée à `GND` | Le détecteur 1 voit le train. |
| IO5 reliée à `GND` | Le détecteur 2 voit le train. |
| IO13 et IO15 | LED `LEFT` et `RIGHT`, facultatives, allumées à 1. Avec `1.0.0-dev.13`, c'étaient IO13 et IO33 ; avant, IO26 et IO27. |

## Mettre à jour un module

Le serveur propose à chaque module le programme compilé sur cet ordinateur pour sa carte : `python -m platformio run -e devkit` pour un ESP32 nu, `python -m platformio run -e carte-v1` pour la carte v1.0. Une carte ne reçoit jamais le programme d'une autre : le serveur se fie au nom interne que le module annonce (`hw`), `devkit` ou `v1.0r2`, celui de la carte v1.0.

Quand sa version diffère de celle d'un module, les pages offrent de l'installer. Le module télécharge, vérifie, redémarre, puis confirme ; s'il n'y arrive pas, il revient seul à l'ancien. Le détail est dans le protocole.

<a href="../../docs/protocole.md#les-mises-à-jour"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/img/boutons/protocole-dark.svg"><img src="../../docs/img/boutons/protocole.svg" alt="Protocole complet" height="40"></picture></a>

> [!NOTE]
> Les pages lisent la version proposée dans le programme `devkit`. Il doit donc être compilé aussi, même si l'on n'a que des cartes v1.0 : `python -m platformio run -e devkit -e carte-v1`.

## Les modules retenus

Le serveur retient 200 modules au plus. Il en accepte trois nouveaux d'un coup, puis un toutes les 20 secondes ; un module refusé pour cela réessaie tout seul.

Un module **hors ligne** se retire sans son code, depuis les pages. Rien n'est effacé dans le module : s'il revient, il est accepté comme un nouveau. C'est aussi ce qu'il faut faire quand toute la mémoire d'un module a été effacée, puisque son code a changé.

Certains modules retenus n'apparaissent sur aucune page. La liste complète est à `http://localhost:8080/module/connus`. Pour en retirer un, sur cet ordinateur :

```sh
curl -H "Content-Type: application/json" -d '{"id":"MC-ST-XXXXXX"}' http://localhost:8080/module/retirer
```

Un module en ligne est refusé (`en_ligne`) : il faut alors l'oublier, avec son code.

## Les réglages du serveur

| Variable | Par défaut | Rôle |
|---|---|---|
| `MQTT_PORT` | `1883` | Port des modules, ouvert au réseau. |
| `WEB_PORT` | `8080` | Port des pages, fermé au réseau. |
| `FIRMWARE_PORT` | `WEB_PORT` + 1 | Port des mises à jour, ouvert au réseau. Il ne sert que `/firmware.bin` (ESP32 nu) et `/firmware-v1.0r2.bin` (carte v1.0). |
| `MC_BIND` | cet ordinateur seulement | Adresse où servir les pages. `0.0.0.0` les ouvre à tout le réseau, **sans mot de passe**. |
| `MC_HOTES` | | Autres noms acceptés pour cet ordinateur, séparés par des virgules. |
| `MC_DONNEES` | `donnees.json` | Où garder les noms et les empreintes des codes. |
| `MC_FIRMWARE` | le programme `devkit` compilé | Un autre programme à proposer aux ESP32 nus. |
| `MC_FIRMWARE_V1` | le programme `carte-v1` compilé | Un autre programme à proposer aux cartes v1.0. |
| `MC_BANC` | | `1` : mode essais, voir **Essayer un ESP32**. |
| `MC_BANC_PASSE` | `banc` | Le mot de passe du compte d'essai. |

## Les essais

### Essayer le serveur

Sans matériel, et sans déranger un serveur déjà ouvert. Environ une minute :

```sh
npm run securite
```

### Essayer un ESP32

Ces essais envoient des ordres que les pages n'ont pas le droit d'envoyer. Le serveur doit donc être lancé en mode essais, à la place de `npm start` :

```sh
npm run start:essais
```

Module en ligne, dans un second terminal :

```sh
node essais.js MC-ST-XXXXXX
```

Le programme envoie des ordres et vérifie chaque réponse : messages, réglages, redémarrage, séquences, second détecteur, arrêt d'urgence. Il actionne aussi les vraies broches des détecteurs, sans fil. Deux parties se demandent par leur nom, à la suite de l'identifiant :

- `maj` : installe par le réseau le programme compilé ici ;
- `entretien` : le bouton, le Bluetooth et le Wi-Fi. Cette partie demande le code du module dans la variable `CODE`.

> [!NOTE]
> La dernière vérification de `maj`, « version confirmée », peut échouer alors que la mise à jour a réussi. Quand un module publie `status` puis `update_done` d'un seul trait, la bibliothèque MQTT du serveur ne transmet pas toujours le premier aux autres abonnés MQTT. Les pages, elles, reçoivent les deux.

### Envoyer un ordre à la main

Serveur en mode essais, sur cet ordinateur :

```sh
CODE=12345678 node ordre.js MC-ST-XXXXXX '{"cmd":"tune_actuator"}'
```

`CODE` est le code d'appairage du module. C'est ainsi que se demandent les ordres de la carte v1.0 qui n'ont pas de bouton dans les pages : auto-réglage et réglage du vérin, capteurs de position, étalonnage, réveil des accus. Sous Windows, taper cette ligne dans **Git Bash** : PowerShell enlève les guillemets de l'ordre, et `ordre.js` ne le comprend plus.

<a href="../../docs/protocole.md#les-ordres-de-la-carte-v10"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/img/boutons/ordres-carte-dark.svg"><img src="../../docs/img/boutons/ordres-carte.svg" alt="Ordres de la carte v1.0" height="40"></picture></a>

Ce que ces ordres changent (accus, charge, seuils du vérin) ne s'affiche pas dans les pages. L'adresse `http://localhost:8080/flux`, ouverte dans un navigateur, donne tous les messages tels quels.

Ce qui est couvert, et ce qui ne l'est pas :

<a href="../../docs/essais.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/img/boutons/essais-dark.svg"><img src="../../docs/img/boutons/essais.svg" alt="Ce qui est essayé" height="40"></picture></a>

## Ce qui est protégé

- **Les pages ne sont servies qu'à cet ordinateur.** Un autre site ouvert dans le navigateur ne peut ni les lire, ni les afficher dans un cadre, ni envoyer d'ordre.
- **Les pages ne demandent que des ordres simples** : voie, arrêt, réglages. Wi-Fi, oubli et mise à jour ont leurs propres contrôles.
- **Un module est reconnu à son code.** Le serveur en retient une empreinte à la première visite, puis l'exige. Le code tapé dans une page est vérifié, jamais renvoyé.
- **Un module n'écrit que sur ses propres sujets**, et personne sur le réseau ne peut envoyer d'ordre.
- **L'arrêt d'urgence n'est jamais freiné.**

Ce qui ne l'est pas : la liaison n'est pas chiffrée, le code y passe en clair, et le premier qui se présente avec un identifiant inconnu est cru. Il n'y a pas de comptes. La liste complète est à la fin du protocole.

<a href="../../docs/protocole.md#les-limites"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/img/boutons/protocole-dark.svg"><img src="../../docs/img/boutons/protocole.svg" alt="Protocole complet" height="40"></picture></a>

## Les fichiers

| Fichier | Rôle |
|---|---|
| `serveur.js` | Le serveur : messages, pages, mises à jour. |
| `gardes.js` | Ce qui est permis : identifiants, ordres, réglages, cadence. |
| `donnees.js` | Ce qui est retenu : noms et empreintes des codes. |
| `page.html`, `page.js` | La page du banc. |
| `faux-module.js` | Un module simulé. |
| `securite.js`, `essais.js` | Les essais du serveur, les essais d'un ESP32. |
| `ordre.js` | Un ordre envoyé à la main, en mode essais. |

<a href="../../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/img/boutons/projet-dark.svg"><img src="../../docs/img/boutons/projet.svg" alt="Page du projet" height="40"></picture></a>&nbsp; <a href="#le-serveur"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/img/boutons/haut-dark.svg"><img src="../../docs/img/boutons/haut.svg" alt="Haut de page" height="40"></picture></a>
