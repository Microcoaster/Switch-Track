# Banc d'essai

Un petit programme pour PC qui remplace le serveur le temps des essais. Il fait deux choses :

- il reçoit et distribue les messages des modules (serveur MQTT, port 1883) ;
- il affiche une page où l'on voit chaque module en direct et où on le commande.

À n'utiliser que sur le réseau de la maison : voir « Ce qui est protégé » plus bas.

## Le lancer

Il faut [Node.js](https://nodejs.org) 22.19 ou plus récent. Dans ce dossier, une seule fois :

```
npm ci --ignore-scripts
```

Puis, à chaque essai :

```
npm start
```

Le programme affiche l'adresse de la page (`http://localhost:8080`) et **l'adresse à donner au module**.

## Sans ESP32

Dans une deuxième fenêtre :

```
npm run faux-module
```

Un module `MC-ST-FA0001` apparaît (son code : `12345678`) sur la page. Un train y passe toutes les 20 secondes : pendant 2 secondes, il refuse de changer de voie.

## Avec un ESP32

1. Téléverser le programme du dépôt (`pio run -e devkit -t upload` ; dans VS Code, « Upload » sous « devkit »).
2. Sur la page du banc, ouverte dans Chrome ou Edge sur un PC qui a le Bluetooth, cliquer sur **« Ajouter un module »** et choisir « Switch Track XXXX » (XXXX : la fin de son identifiant, celle de `MC-ST-…XXXX`).
3. Taper le code à huit chiffres du module. Tant qu'il n'a pas d'étiquette, il l'affiche au démarrage sur le port série (`pio device monitor`).
4. Choisir son Wi-Fi dans la liste et donner son mot de passe.
5. Le module apparaît sur la page. La LED bleue reste allumée.

Aucune adresse à taper : la page donne elle-même celle du PC au module.

Sur l'ESP32 :

| Élément | Rôle |
|---|---|
| Bouton `BOOT` | Appui court : change de voie. 5 à 10 secondes : rallume le Bluetooth 2 minutes, pour changer de Wi-Fi. 10 secondes : efface les réglages. |
| LED bleue | Clignote lentement : attend ses réglages. Clignote vite : Wi-Fi ou serveur absent. Fixe : relié. |
| Broche `14` reliée à `GND` | Le détecteur 1 voit le train. |
| Broche `5` reliée à `GND` | Le détecteur 2 voit le train. |
| Bouton `BOOT`, 2 à 5 secondes | Arrêt d'urgence enclenché : le réarme, rien d'autre. Sinon « la voie est libre » : rend la main après un blocage. |
| Broches `13` et `33` | Voyants `LEFT` et `RIGHT`, si l'on branche deux LED (facultatif). Jusqu'à la version `1.0.0-dev.12`, c'étaient `26` et `27`. |

## Essais automatiques

Ces essais envoient aussi des ordres que les pages n'ont pas le droit d'envoyer. Il faut donc lancer le banc **en mode essais**, à la place de `npm start` :

```
npm run start:essais
```

Puis, module en ligne, dans une deuxième fenêtre :

```
node essais.js MC-ST-XXXXXX
```

Le programme envoie des ordres au module et vérifie chaque réponse : messages, réglages, redémarrage, séquences, second détecteur, et les vraies broches des détecteurs (la broche se met elle-même à la masse, sans fil). Ajouter `maj` pour essayer aussi la mise à jour à distance, ou `entretien` pour le bouton, le Bluetooth et le Wi-Fi : cette partie demande le code du module dans la variable d'environnement `CODE`. Le détail de ce qui est couvert est dans [`docs/essais.md`](../../docs/essais.md).

## Wi-Fi et module

Sur la carte du module, « Wi-Fi et module » permet de lui donner un autre Wi-Fi (il revient seul à l'ancien si le nouveau ne marche pas) et de l'oublier. Les deux demandent le code à huit chiffres du module : le banc le vérifie, mais ne le donne plus.

## Modules retenus

Le banc retient 200 modules au plus, et n'accepte que trois modules jamais vus d'un coup, puis un toutes les 20 secondes. Un module refusé pour cela réessaie tout seul.

Un module **hors ligne** se retire du banc sans son code : sur sa carte, « Supprimer de la page ». Rien n'est effacé dans le module ; s'il revient, il est accepté comme un nouveau. À faire aussi pour un module qui a vraiment changé de code (mémoire entièrement effacée) : le banc le refuse tant que l'ancien code est retenu.

Certains modules retenus n'ont pas de carte : absents depuis le lancement du banc, ou inventés par un curieux du réseau. La liste complète est à `http://localhost:8080/module/connus`. Pour en retirer un, sur ce PC (Git Bash) :

```
curl -H "Content-Type: application/json" -d '{"id":"MC-ST-XXXXXX"}' http://localhost:8080/module/retirer
```

Un module en ligne est refusé (`en_ligne`) : passer par « Oublier ce module », avec son code. Les deux adresses ne répondent qu'à ce PC.

## Ce qui est protégé

- **Les pages ne sont servies qu'à ce PC.** Un autre site ouvert dans le navigateur ne peut ni les lire, ni les afficher dans un cadre, ni envoyer d'ordre.
- **Les pages ne peuvent demander que des ordres simples** (voie, arrêt, réglages). Wi-Fi, oubli et mise à jour ont leurs propres contrôles.
- **Un module est reconnu à son code.** À sa première visite, le banc en retient une empreinte dans `donnees.json` (sur ce PC, ignoré par git) ; ensuite, personne ne peut se faire passer pour lui sans ce code. Dix codes faux, d'où qu'ils viennent, et ce module n'est plus accepté pendant 5 minutes que depuis son adresse habituelle. Un module n'écrit que sur ses propres sujets, et personne sur le réseau ne peut envoyer d'ordre.
- **Une demande tordue n'arrête plus le banc**, et l'arrêt d'urgence n'est jamais freiné.

Ce qui ne l'est pas : la liaison n'est pas chiffrée, le code du module y passe en clair, et le premier qui se présente avec un identifiant inconnu est cru sur parole. Il n'y a pas de comptes : qui utilise ce PC commande tout.

| Variable | Par défaut | Rôle |
|---|---|---|
| `MQTT_PORT` | `1883` | Port des modules, ouvert au réseau. |
| `WEB_PORT` | `8080` | Port des pages, fermé au réseau. |
| `FIRMWARE_PORT` | `WEB_PORT` + 1 | Port des mises à jour, ouvert au réseau. Il ne sert que `/firmware.bin` (kit) et `/firmware-v1.0.bin` (carte v1.0). |
| `MC_BIND` | ce PC seulement | Adresse où servir les pages. `0.0.0.0` les ouvre à tout le réseau (tablette, téléphone), **sans mot de passe**. |
| `MC_HOTES` | | Autres noms acceptés pour ce PC, séparés par des virgules. |
| `MC_BANC` | | `1` : mode essais (`npm run start:essais`). Un compte `banc`, depuis ce PC seulement, envoie n'importe quel ordre. À ne pas laisser en service. |
| `MC_BANC_PASSE` | `banc` | Mot de passe de ce compte. |
| `MC_DONNEES` | | Autre emplacement pour `donnees.json`. |
| `MC_FIRMWARE`, `MC_FIRMWARE_V1` | | Autre emplacement pour le programme du kit et pour celui de la carte v1.0. |

Essais de sécurité, sans matériel et sans déranger un banc déjà ouvert (environ une minute) :

```
npm run securite
```

## Envoyer un ordre à la main

Pour la mise au point de la carte v1.0. Banc lancé en mode essais, sur ce PC :

```
CODE=12345678 node ordre.js MC-ST-XXXXXX '{"cmd":"tune_actuator"}'
```

`CODE` est le code d'appairage du module. Les ordres sont dans [docs/protocole-ajouts-firmware.md](../../docs/protocole-ajouts-firmware.md).

## Types de circuit

Sur la carte du module, « Type de circuit » ouvre les réglages : manuel, ou automatique avec le nombre de passages avant et après le changement de voie. La page dit en clair ce que le module fera. Avec un ESP32 nu, le bouton « Simuler un passage » remplace le détecteur. Le faux module, lui, reste en manuel.

## Mettre à jour un module

Le banc propose aux modules le programme compilé sur ce PC pour leur carte (`pio run -e devkit` ou `pio run -e carte-v1`). Une carte ne reçoit jamais le programme d'une autre. Quand sa version diffère de celle d'un module, un bouton « Installer » apparaît sur sa carte. Le module télécharge, vérifie, redémarre, puis confirme la nouvelle version ; s'il n'y arrive pas, il revient seul à l'ancienne.

Les messages échangés sont décrits dans [docs/protocole.md](../../docs/protocole.md).

## Le pupitre

Le même serveur sert aussi le pupitre du module, avec sa maquette 3D en direct : `http://localhost:8080/pupitre/`. Voir `tools/pupitre/README.md`.
