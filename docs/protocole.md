# Comment un module parle au système

Version 1 du protocole MicroCoaster. Il vaut pour tous les modules (aiguillage, lift, launch, fumée, audio) ; seuls le contenu de `state` et la liste des ordres changent d'un module à l'autre.

> [!NOTE]
> Premier jalon. Ce document décrit ce que fait le programme de ce dépôt aujourd'hui, sur un ESP32 nu. Ce qui n'est pas encore fait est listé à la fin.

## Le principe

- Le module se connecte en **Wi-Fi** à un **serveur de messages MQTT**. La WebApp s'y connecte aussi.
- Chaque message est un petit texte **JSON**, publié sur un **sujet**. Qui s'abonne à un sujet reçoit ses messages.
- Le module ne dépend jamais de la liaison : sans Wi-Fi ou sans serveur, ses boutons marchent et il se reconnecte seul.

Chaque module a deux numéros :

- un **code d'appairage** de huit chiffres, du genre `1234 5678`, tiré au hasard à son premier démarrage. C'est le seul que voit l'utilisateur : il sert à confirmer « c'est bien ce module-là » quand on l'ajoute à son compte. Il ne circule jamais dans les messages ;
- un **identifiant technique** tiré de son adresse matérielle, par exemple `MC-ST-A1B2C3`. Il range les messages, personne n'a à le taper. Tous les sujets du module commencent par `mc/v1/<identifiant>/`.

Dans la WebApp, le module s'appelle par son nom, « Switch Track ».

## Les sujets

| Sujet | Sens | Gardé en mémoire par le serveur | Rôle |
|---|---|---|---|
| `status` | module → système | oui | Le module est-il là, quel type, quelle version. |
| `state` | module → système | oui | Son état complet, à chaque changement et toutes les 30 s. |
| `cmd` | système → module | non | Un ordre. |
| `ack` | module → système | non | La réponse à un ordre. |
| `event` | module → système | non | Un fait ponctuel : un train est passé. |

« Gardé en mémoire » : le serveur conserve le dernier message et le donne tout de suite à quiconque s'abonne. La WebApp affiche donc l'état d'un module dès son ouverture, sans attendre.

### `status`

```json
{"online": true, "type": "switch-track", "name": "Switch Track", "fw": "1.0.0-dev.1", "hw": "devkit", "ip": "192.168.1.42"}
```

Si le module disparaît (coupure de courant, Wi-Fi perdu), **le serveur publie lui-même** `{"online": false}` au bout d'environ 6 secondes. Pour un arrêt voulu (redémarrage, remise à zéro), le module l'annonce lui-même, tout de suite. Le module n'a rien à faire : il a déposé ce message à la connexion.

### `state`

```json
{"position": "left", "moving": false, "train": false, "trainCount": 12, "lock": "none", "rssi": -58, "uptime": 3605}
```

| Champ | Valeurs | Sens |
|---|---|---|
| `position` | `left`, `right`, `unknown` | Voie en place. `left` = voie directe, `right` = voie déviée. |
| `moving` | vrai / faux | La table est en train de bouger. |
| `target` | `left`, `right` | Présent seulement pendant un mouvement. |
| `train` | vrai / faux | Un train est sur l'aiguillage. |
| `trainCount` | nombre | Passages comptés depuis l'allumage. |
| `lock` | `none`, `train` | Pourquoi le module refuserait de bouger. |
| `rssi` | nombre négatif | Qualité du Wi-Fi (plus proche de 0 = meilleur). |
| `uptime` | secondes | Temps depuis l'allumage. |

### `cmd` et `ack`

Chaque ordre porte un **numéro `id`** choisi par celui qui l'envoie. La réponse reprend ce numéro : on sait toujours à quel ordre elle correspond.

```json
{"id": "a41", "cmd": "set_position", "position": "right"}
```

Le module répond en **deux temps** :

```json
{"id": "a41", "status": "accepted", "position": "left"}
{"id": "a41", "status": "done", "position": "right"}
```

| `status` | Sens |
|---|---|
| `accepted` | Ordre reçu, le mouvement commence. |
| `done` | Terminé. Arrive seul si le module était déjà dans la position demandée. |
| `rejected` | Refusé, avec `reason` : `train` (un train est sur l'aiguillage), `moving` (un mouvement est en cours), `bad_position`, `unknown_command`. |
| `failed` | Le mouvement a commencé mais n'a pas abouti, avec `reason`. |

| Ordre | Champs | Effet |
|---|---|---|
| `set_position` | `position` : `left`, `right` ou `toggle` | Change de voie. |
| `get_state` | | Fait republier `state`. |
| `restart` | | Redémarre le module. |

### `event`

```json
{"event": "train_pass", "trainCount": 13, "uptime": 3610}
```

## La mise en route

Elle se fait en **Bluetooth**, depuis la page « Ajouter un module ». L'utilisateur ne tape ni adresse, ni nom de réseau.

1. La page trouve le module, qui s'annonce sous le nom `Switch Track 5678` (les quatre derniers chiffres de son code).
2. L'utilisateur tape le code à huit chiffres du module.
3. Le module envoie la liste des Wi-Fi qu'il capte. L'utilisateur touche le sien et donne son mot de passe, une seule fois.
4. La page envoie le Wi-Fi au module, avec l'adresse du serveur qu'elle connaît déjà.
5. Le module rejoint le Wi-Fi, se relie au serveur, et le dit à la page.

Le Bluetooth ne sert qu'à cela. Trente secondes après s'être relié au serveur, le module l'éteint : son Wi-Fi reste alors éveillé en permanence et un ordre est pris en compte en une vingtaine de millisecondes (mesuré sur ESP32, réseau local). Le Bluetooth revient au démarrage tant que le module n'est pas relié.

### Le dialogue Bluetooth

Service `6d630001-7377-4d43-8f1a-0c0a57e20001`, trois caractéristiques :

| Caractéristique | Fin de l'identifiant | Usage |
|---|---|---|
| Identité | `…0002…` | Lecture : `{"name": "Switch Track", "type": "switch-track", "fw": "…", "id": "MC-ST-A1B2C3"}` |
| Demandes | `…0003…` | Écriture, par la page. |
| Réponses | `…0004…` | Notification, par le module. |

Toute demande porte le code d'appairage. Sans le bon code, le module répond `{"err": "code"}` et ne fait rien.

| Demande | Réponses du module |
|---|---|
| `{"op": "scan", "code": "12345678"}` | Une ligne par réseau, `{"net": "MaBox", "rssi": -61, "lock": true}`, puis `{"scan": "done"}`. |
| `{"op": "wifi", "code": "…", "ssid": "MaBox", "pass": "…", "host": "192.168.1.23", "port": 1883}` | `{"wifi": "connecting"}`, puis `{"wifi": "ok", "ip": "…"}` ou `bad_password`, `not_found`, `timeout` ; enfin `{"server": "ok"}` ou `{"server": "unreachable"}`. |

`host` peut contenir plusieurs adresses séparées par des virgules : le module les essaie tour à tour et garde celle qui répond.

### En secours

Si le navigateur ne sait pas faire de Bluetooth (iPhone), le module sans Wi-Fi crée un réseau `MicroCoaster-SwitchTrack-5678` avec une page de réglage. Un appui de 5 secondes sur le bouton efface les réglages.

## Ce qui n'est pas encore fait

- **Liaison chiffrée.** Les messages passent en clair : à n'utiliser que sur le réseau de la maison pour l'instant.
- **Contrôle du code d'appairage** par le serveur, et rattachement du module à un compte. Le banc d'essai accepte tout le monde.
- **Code QR** sur le module, pour ne même pas taper le code : la page le lirait dans l'adresse (`?code=`), c'est prévu côté page.
- **Le mot de passe du Wi-Fi circule en clair dans le Bluetooth**, protégé seulement par la courte portée et le code. À chiffrer avant toute vente.
- **Mises à jour à distance.**
- **Types de circuit** (aiguillage simple, aller-retour dans le spike, swing launch) et comptage des passages.
- **Liaison directe entre modules**, pour le panneau de contrôle et les sécurités.
- **La carte v1.0** : vérin, accus, charge. Le mouvement est simulé.
