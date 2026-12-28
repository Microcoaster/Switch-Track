# Banc d'essai

Un petit programme pour PC qui remplace le serveur le temps des essais. Il fait deux choses :

- il reçoit et distribue les messages des modules (serveur MQTT, port 1883) ;
- il affiche une page où l'on voit chaque module en direct et où on le commande.

Il accepte tout le monde, sans mot de passe : à n'utiliser que sur le réseau de la maison.

## Le lancer

Il faut [Node.js](https://nodejs.org). Dans ce dossier, une seule fois :

```
npm install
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

Un module `MC-ST-FAUX01` apparaît sur la page. Un train y passe toutes les 20 secondes : pendant 2 secondes, il refuse de changer de voie.

## Avec un ESP32

1. Téléverser le programme du dépôt (`pio run -t upload`, ou le bouton « Upload » de PlatformIO dans VS Code).
2. Sur la page du banc, ouverte dans Chrome ou Edge sur un PC qui a le Bluetooth, cliquer sur **« Ajouter un module »** et choisir « Switch Track XXXX ».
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
| Bouton `BOOT`, 2 à 5 secondes | « La voie est libre » : rend la main après un blocage. |
| Broches `26` et `27` | Voyants `LEFT` et `RIGHT`, si l'on branche deux LED (facultatif). |

## Essais automatiques

Banc lancé et module en ligne :

```
node essais.js MC-ST-XXXXXX
```

Le programme envoie des ordres au module et vérifie chaque réponse : messages, réglages, redémarrage, séquences, second détecteur, et les vraies broches des détecteurs (la broche se met elle-même à la masse, sans fil). Ajouter `maj` pour essayer aussi la mise à jour à distance. Le détail de ce qui est couvert est dans [`docs/essais.md`](../../docs/essais.md).

## Wi-Fi et module

Sur la carte du module, « Wi-Fi et module » permet de lui donner un autre Wi-Fi (il revient seul à l'ancien si le nouveau ne marche pas) et de l'oublier. Le banc joint lui-même le code d'appairage du module, qu'il a reçu quand le module s'est relié.

## Types de circuit

Sur la carte du module, « Type de circuit » ouvre les réglages : manuel, ou automatique avec le nombre de passages avant et après le changement de voie. La page dit en clair ce que le module fera. Avec un ESP32 nu, le bouton « Simuler un passage » remplace le détecteur. Le faux module, lui, reste en manuel.

## Mettre à jour un module

Le banc propose aux modules le programme compilé sur ce PC (`pio run`). Quand sa version diffère de celle d'un module, un bouton « Installer » apparaît sur sa carte. Le module télécharge, vérifie, redémarre, puis confirme la nouvelle version ; s'il n'y arrive pas, il revient seul à l'ancienne.

Les messages échangés sont décrits dans [docs/protocole.md](../../docs/protocole.md).

## Le pupitre

Le même serveur sert aussi le pupitre du module, avec sa maquette 3D en direct : `http://localhost:8080/pupitre/`. Voir `tools/pupitre/README.md`.
