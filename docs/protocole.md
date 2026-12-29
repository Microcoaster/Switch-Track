# Le protocole MicroCoaster

*Version anglaise : [protocol.md](en/protocol.md).*

Comment un module parle au système : ses messages, ses ordres, sa mise en route, ses mises à jour. C'est la version 1 du protocole, celle du programme `1.0.0-dev.12` de ce dépôt.

L'enveloppe est la même pour tous les modules MicroCoaster : les sujets, les réponses, l'appairage, le Wi-Fi, les mises à jour. Le contenu de `state` et de `config`, et une partie des ordres, sont propres à l'aiguillage.

> [!NOTE]
> Les messages montrés ici ont été relevés, pas écrits de tête. Ils viennent du vrai programme du module (`src/`), compilé pour un PC et relié au serveur du dépôt. Le Wi-Fi, le Bluetooth et l'écriture d'une mise à jour y sont simulés. Les noms de réseau, les adresses et les codes sont des exemples.

**Sommaire** : [Le principe](#le-principe) · [Les sujets](#les-sujets) · [Les ordres](#les-ordres) · [Les refus et les échecs](#les-refus-et-les-échecs) · [Les faits](#les-faits) · [L'arrêt d'urgence](#larrêt-durgence) · [Les passages de train](#les-passages-de-train) · [La mise en route](#la-mise-en-route) · [Changer de Wi-Fi, oublier un module](#changer-de-wi-fi-oublier-un-module) · [Les mises à jour](#les-mises-à-jour) · [Le serveur du dépôt](#le-serveur-du-dépôt) · [Les limites](#les-limites)

## Le principe

- Le module se connecte en Wi-Fi à un **serveur de messages MQTT**.
- Chaque message est un texte **JSON** en UTF-8, publié sur un **sujet**. Qui s'abonne à un sujet reçoit ses messages.
- Le module ne dépend pas de la liaison. Sans Wi-Fi ou sans serveur, son bouton, ses détecteurs et ses séquences marchent toujours, et il se reconnecte seul.

Chaque module a deux numéros.

| Numéro | Exemple | D'où il vient | À quoi il sert |
|---|---|---|---|
| **Identifiant** | `MC-ST-A1B2C3` | `MC-ST-`, puis la fin de l'adresse matérielle de l'ESP32. | Range les messages. Personne n'a à le taper. |
| **Code d'appairage** | `1234 5678` | Huit chiffres tirés au hasard au premier démarrage, gardés dans le module. | Prouve qu'on a le module en main. C'est aussi son mot de passe auprès du serveur. |

Le code d'appairage se lit sur le port série, au démarrage du module. Il n'est écrit nulle part ailleurs.

## Les sujets

Tous les sujets d'un module commencent par `mc/v1/<identifiant>/`.

| Sujet | Sens | QoS | Retenu | Rôle |
|---|---|---|---|---|
| `status` | module vers système | 0 | oui | Le module est-il là, quel type, quelle version. |
| `state` | module vers système | 0 | oui | Son état complet, à chaque changement et toutes les 30 s. |
| `config` | module vers système | 0 | oui | Ses réglages, à la connexion et à chaque changement. |
| `cmd` | système vers module | 1 | non | Un ordre. |
| `ack` | module vers système | 0 | non | La réponse à un ordre. |
| `event` | module vers système | 0 | non | Un fait ponctuel : un train est passé, une séquence a commencé. |

Un message **retenu** est gardé par le serveur, qui le donne tout de suite à quiconque s'abonne. Une page affiche donc l'état d'un module dès son ouverture.

Le module s'abonne à son `cmd` en QoS 1, et le serveur y publie en QoS 1. Un ordre peut donc arriver deux fois : le [numéro d'ordre](#les-ordres) évite de l'exécuter deux fois.

### `status`

```json
{"online": true, "type": "switch-track", "name": "Switch Track", "fw": "1.0.0-dev.12", "hw": "devkit", "ip": "192.168.1.42"}
```

| Champ | Type | Sens |
|---|---|---|
| `online` | booléen | Le module est relié. |
| `type` | texte | Le genre de module. Ici, `switch-track`. |
| `name` | texte | Son nom d'origine. |
| `fw` | texte | La version de son programme. |
| `trial` | booléen | Présent, à `true`, seulement tant que le programme est à l'essai après une [mise à jour](#les-mises-à-jour). |
| `hw` | texte | La carte : `devkit` pour un ESP32 nu. |
| `ip` | texte | Son adresse sur le réseau. |

Un module absent se réduit à ceci :

```json
{"online": false}
```

- **Coupure** (courant, Wi-Fi) : le serveur publie lui-même ce message, que le module a déposé en se connectant (le « testament » MQTT, en QoS 1). Le module donne signe de vie toutes les 4 s ; le serveur le déclare absent après 6 s de silence environ.
- **Départ voulu** (redémarrage, oubli, changement de Wi-Fi) : le module le publie tout de suite, avant de partir.

### `state`

```json
{"position": "left", "moving": true, "target": "right", "train": false, "trainCount": 0, "stopped": false, "lock": "none", "rssi": -58, "uptime": 3}
```

| Champ | Type | Sens |
|---|---|---|
| `position` | `left`, `right`, `unknown` | La voie en place. `left` : voie directe. `right` : voie déviée. Pendant un mouvement, c'est encore la voie de départ. |
| `moving` | booléen | La table bouge. |
| `target` | `left`, `right` | La voie visée. Présent seulement pendant un mouvement. |
| `train` | booléen | Un train est sur l'aiguillage, ou vient d'y passer. |
| `inside` | booléen | Présent seulement si le second détecteur est réglé sur `zone`. Vrai quand le train est entré et pas encore ressorti. |
| `trainCount` | entier | Les passages comptés depuis l'allumage. |
| `stopped` | booléen | L'arrêt d'urgence est enclenché. |
| `lock` | `none`, `train`, `sequence`, `stopped` | Ce qui empêche la table de bouger. |
| `waitingFirstPass` | booléen | Présent, à `true`, seulement en mode automatique après un réarmement : le prochain passage ne lancera pas de séquence ([pourquoi](#larrêt-durgence)). |
| `sequence` | objet | Présent seulement pendant une [séquence](#la-séquence-automatique). |
| `rssi` | entier, dBm | La force du Wi-Fi. Plus proche de 0, c'est mieux. |
| `uptime` | entier, secondes | Le temps écoulé depuis l'allumage. |

La position est `unknown` au tout premier démarrage, après un arrêt d'urgence en plein mouvement, et si le courant est coupé pendant un mouvement. Elle le reste jusqu'au prochain mouvement terminé.

### `config`

```json
{"mode": "manual", "entry": "right", "before": 1, "after": 1, "returnHome": true, "clearMs": 2000, "minGapMs": 400, "timeoutS": 30, "sensor2": "off", "pairMs": 1000, "sensor2Branch": "any"}
```

Ce sont les réglages d'usine. Chaque champ est décrit dans [Les réglages](#les-réglages).

## Les ordres

Un ordre porte un **numéro** `id` choisi par celui qui l'envoie. La réponse reprend ce numéro.

```json
{"id": "c3", "cmd": "set_position", "position": "right"}
```

Un ordre qui prend du temps reçoit deux réponses : l'accord, puis le résultat.

```json
{"id": "c3", "status": "accepted", "position": "left"}
{"id": "c3", "status": "done", "position": "right"}
```

| Champ de `ack` | Type | Sens |
|---|---|---|
| `id` | texte | Le numéro de l'ordre. |
| `status` | `accepted`, `done`, `rejected`, `failed` | Commencé, terminé, refusé, ou commencé puis raté. |
| `reason` | texte | Présent seulement avec `rejected` et `failed` : [la raison](#les-refus-et-les-échecs). |
| `position` | `left`, `right`, `unknown` | La voie au moment de la réponse. |

Les règles du numéro :

- **Il ne resservira jamais.** Le module retient les huit derniers numéros et ignore, sans répondre, un ordre déjà vu. `stop` fait exception : il est exécuté à chaque fois, car s'arrêter deux fois est sans danger.
- **40 caractères au plus.** Au-delà, l'ordre est ignoré.
- **Sans numéro**, l'ordre est exécuté mais le module ne répond pas. `update`, `forget` et `restart` sont alors ignorés.
- Il ne doit pas pouvoir se deviner : le serveur du dépôt tire un UUID.

Un message illisible est ignoré. Un paquet de plus de 1024 octets, sujet compris, n'atteint pas le programme.

### Tous les ordres

| Ordre | Champs | Effet |
|---|---|---|
| `set_position` | `position` : `left`, `right` ou `toggle` | Change de voie. |
| `stop` | | [Arrêt d'urgence](#larrêt-durgence). |
| `release_stop` | | Réarme après un arrêt d'urgence, et rien d'autre. |
| `reset_sequence` | | « La voie est libre » : abandonne la séquence, oublie le train et rend la main. |
| `set_config` | Un ou plusieurs [réglages](#les-réglages) | Change ces réglages et les garde. |
| `get_state` | | Fait republier `state`. |
| `set_wifi` | `ssid`, `pass`, `code` | [Change de Wi-Fi](#changer-de-wi-fi-oublier-un-module). |
| `forget` | `code` | [Efface tout](#changer-de-wi-fi-oublier-un-module) et redémarre en mode réglage. |
| `update` | `url`, `size`, `sha256` | [Installe un programme](#les-mises-à-jour). |
| `restart` | | Redémarre le module. |

Trois ordres n'existent que sur un ESP32 nu (`hw` : `devkit`). Ils servent aux essais.

| Ordre | Champs | Effet |
|---|---|---|
| `sim_pass` | `sensor` : 1 ou 2 (1 par défaut) | Fait comme si ce détecteur voyait le train. |
| `sim_wire` | `sensor` ; `lowMs` (60 par défaut) et `afterMs`, 60000 au plus ; `blockMs`, 4000 au plus | La broche du détecteur se met elle-même à la masse pendant `lowMs`, après `afterMs`. `blockMs` occupe le programme pendant ce temps. |
| `sim_button` | `ms` : 200 par défaut, 8000 au plus | Appuie sur le bouton pendant `ms`. L'appui de 10 s, qui efface tout, ne se simule pas. |

### Un exemple pour chaque ordre

`>` : l'ordre reçu sur `cmd`. `<` : la réponse publiée sur `ack`.

**`set_position`**, le mouvement complet, puis la voie déjà en place :

```text
> {"id":"c3","cmd":"set_position","position":"right"}
< {"id":"c3","status":"accepted","position":"left"}
< {"id":"c3","status":"done","position":"right"}

> {"id":"c5","cmd":"set_position","position":"right"}
< {"id":"c5","status":"done","position":"right"}
```

**`stop`**, pendant que l'ordre `c25` faisait bouger la table :

```text
> {"id":"c25","cmd":"set_position","position":"right"}
< {"id":"c25","status":"accepted","position":"left"}
> {"id":"c26","cmd":"stop"}
< {"id":"c26","status":"done","position":"unknown"}
< {"id":"c25","status":"failed","reason":"stopped","position":"unknown"}
```

**`release_stop`** et **`reset_sequence`** :

```text
> {"id":"c36","cmd":"release_stop"}
< {"id":"c36","status":"done","position":"left"}
> {"id":"c37","cmd":"reset_sequence"}
< {"id":"c37","status":"done","position":"left"}
```

**`set_config`**, accepté puis refusé (`before` va de 1 à 9) :

```text
> {"id":"c15","cmd":"set_config","mode":"auto","entry":"left","before":1,"after":1,"clearMs":600,"minGapMs":100,"timeoutS":5}
< {"id":"c15","status":"done","position":"left"}
> {"id":"c14","cmd":"set_config","before":12}
< {"id":"c14","status":"rejected","reason":"bad_config","position":"left"}
```

**`get_state`** :

```text
> {"id":"c1","cmd":"get_state"}
< {"id":"c1","status":"done","position":"unknown"}
```

**`set_wifi`**, vers un réseau qui marche, puis vers un réseau introuvable :

```text
> {"id":"c69","cmd":"set_wifi","ssid":"MaBox2","pass":"x","code":"12345678"}
< {"id":"c69","status":"accepted","position":"right"}
< {"id":"c69","status":"done","position":"right"}

> {"id":"c68","cmd":"set_wifi","ssid":"Faux","pass":"x","code":"12345678"}
< {"id":"c68","status":"accepted","position":"right"}
< {"id":"c68","status":"failed","reason":"wifi","position":"right"}
```

**`forget`**, envoyé par le serveur, d'où son numéro :

```text
> {"id":"e69b8db2-e633-4e4b-934e-a6e5e282a174","cmd":"forget","code":"12345678"}
< {"id":"e69b8db2-e633-4e4b-934e-a6e5e282a174","status":"done","position":"left"}
```

**`update`**, avec une empreinte qui ne correspond pas au fichier :

```text
> {"id":"c71","cmd":"update","url":"http://192.168.1.10:8081/firmware.bin","size":1217312,"sha256":"0000000000000000000000000000000000000000000000000000000000000000"}
< {"id":"c71","status":"accepted","position":"right"}
< {"id":"c71","status":"failed","reason":"checksum","position":"right"}
```

**`restart`** :

```text
> {"id":"c73","cmd":"restart"}
< {"id":"c73","status":"done","position":"right"}
```

**`sim_pass`**, **`sim_wire`** et **`sim_button`** :

```text
> {"id":"c44","cmd":"sim_pass","sensor":1}
< {"id":"c44","status":"done","position":"left"}
> {"id":"c60","cmd":"sim_wire","sensor":1,"lowMs":6000}
< {"id":"c60","status":"done","position":"left"}
> {"id":"c63","cmd":"sim_button","ms":9000}
< {"id":"c63","status":"rejected","reason":"bad_request","position":"right"}
```

## Les refus et les échecs

Un ordre **refusé** (`rejected`) n'a rien changé.

| `reason` | Sens | Ordres concernés |
|---|---|---|
| `stopped` | L'arrêt d'urgence est enclenché. | `set_position`, `set_config` |
| `moving` | La table bouge déjà. | `set_position` |
| `sequence` | Une séquence est en cours. | `set_position` |
| `train` | Un train est sur l'aiguillage. | `set_position` |
| `busy` | Mouvement, séquence ou train en cours. Aussi, pour les ordres marqués d'un astérisque, un programme encore à l'essai. | `set_config`, `restart`\*, `update`\*, `set_wifi`\*, `forget`\* |
| `updating` | Une mise à jour est en cours. | Tous, sauf `stop` |
| `code` | Code d'appairage absent ou faux. | `set_wifi`, `forget` |
| `bad_position` | Ni `left`, ni `right`, ni `toggle`. | `set_position` |
| `bad_config` | Une valeur sort des limites ou n'a pas le bon type. Aucun réglage n'est changé. | `set_config` |
| `bad_request` | Un champ manque ou dépasse la limite. | `set_wifi`, `sim_wire`, `sim_button` |
| `unknown_command` | L'ordre n'existe pas. | |

Un ordre **raté** (`failed`) avait commencé.

| `reason` | Sens | Ordre |
|---|---|---|
| `stopped` | Un arrêt d'urgence a coupé le mouvement. | `set_position` |
| `actuator` | La table n'est pas arrivée. Raison réservée au vérin de la carte v1.0 : le mouvement simulé d'un ESP32 nu réussit toujours. | `set_position` |
| `wifi` | Le nouveau Wi-Fi n'a pas mené au serveur ; le module est revenu à l'ancien. | `set_wifi` |
| `bad_request` | Adresse, taille ou empreinte absente ou mal formée. | `update` |
| `download` | Téléchargement refusé ou interrompu. | `update` |
| `size` | Le fichier n'a pas la taille annoncée. | `update` |
| `checksum` | L'empreinte ne correspond pas. | `update` |
| `no_space` | Le programme est trop gros. | `update` |
| `flash` | L'écriture a échoué. | `update` |

## Les faits

```json
{"event": "train_pass", "direction": "forward", "trainCount": 9, "uptime": 41}
```

Chaque fait porte `event`, `trainCount` et `uptime`. Deux champs s'ajoutent selon le cas : `direction` et `percent`.

| `event` | Ce qui s'est passé |
|---|---|
| `train_pass` | Un train est passé. `direction` vaut `forward` (du détecteur 1 vers le 2) ou `backward`, si le second détecteur permet de le savoir. |
| `sequence_started` | Une séquence commence. |
| `sequence_switched` | La table a changé de voie. |
| `sequence_done` | La séquence est finie. |
| `sequence_timeout` | Le train attendu n'est pas repassé : séquence abandonnée. |
| `sequence_cancelled` | Séquence abandonnée sur demande. |
| `sequence_failed` | Le mouvement d'une séquence a échoué ou a été coupé. |
| `sensor_stuck` | Un détecteur reste actif depuis `timeoutS`. |
| `sensor_missing` | `direction` : un seul des deux détecteurs a vu le train. |
| `train_turned_back` | `zone` : le train est ressorti par où il était entré. Ce n'est pas un passage. |
| `train_stuck` | `zone` : entré depuis `timeoutS`, pas ressorti. |
| `train_released` | `release` : le train a atteint le détecteur de sortie. |
| `emergency_stop`, `stop_released` | Arrêt d'urgence enclenché, réarmé. |
| `setup_open`, `setup_closed` | Bluetooth allumé, éteint. |
| `update_progress` | Téléchargement en cours. `percent` : de 0 à 100, par pas de 10. |
| `update_done` | Le nouveau programme est confirmé. |
| `update_rolled_back` | Le module est revenu à l'ancien programme. |

## L'arrêt d'urgence

`stop` agit tout de suite, même pendant une mise à jour.

1. Le mouvement est coupé, où que soit la table. La position devient `unknown` si elle bougeait.
2. La séquence en cours est abandonnée.
3. Un train présent **garde le verrou**. Le délai `clearMs` ne court pas pendant l'arrêt ; il repart au réarmement.
4. Plus rien ne bouge jusqu'au réarmement : ni ordre, ni bouton, ni séquence. Les passages sont encore comptés et publiés.

L'arrêt est gardé en mémoire : une coupure de courant ne le lève pas. Pendant l'arrêt, un seul réglage peut changer, et seul : `mode`.

`release_stop` rend la main sans rien faire bouger. **Même en mode automatique, la table ne repart pas toute seule.** Le module ne sait pas si un train est resté arrêté plus loin sur la voie. Le premier passage après un réarmement est donc compté, mais ne lance jamais de séquence ; `state` porte alors `"waitingFirstPass": true`. Les séquences reprennent :

- au passage suivant, une fois la voie dégagée ;
- ou tout de suite, si l'opérateur déclare la voie libre **après** le réarmement (`reset_sequence`, ou un second appui de 2 à 5 s sur le bouton).

`reset_sequence` passe outre un train que le module croit présent. C'est à l'opérateur de vérifier que la voie est vraiment libre.

> [!WARNING]
> Un arrêt envoyé par le réseau peut se perdre : Wi-Fi coupé, serveur éteint. Une page doit attendre la réponse, et le dire si elle ne vient pas. Cet ordre ne doit jamais être le seul moyen d'arrêter un module.

## Les passages de train

Un détecteur donne une impulsion quand l'aimant du train passe devant lui. Le module compte les passages, et ses réglages lui disent quoi en faire. Ils sont gardés dans le module : ils s'appliquent aussi sans Wi-Fi.

- **`manual`** : la table ne bouge que sur ordre. Après un passage, elle attend que le train ait dégagé.
- **`auto`** : le module déroule une séquence quand un train passe.

### La séquence automatique

Une séquence démarre quand un train passe, table immobile et dans la position `entry`.

```mermaid
stateDiagram-v2
    direction TB
    [*] --> counting: premier passage
    counting --> clearing: before passages
    clearing --> switching: voie dégagée
    switching --> leaving: table arrivée
    leaving --> homing: after passages
    homing --> returning: voie dégagée
    returning --> [*]: table revenue
```

Pendant la séquence, `state` porte `"lock": "sequence"` et cet objet :

```json
{"stage": "counting", "seen": 1, "needed": 2, "phase": "before"}
```

| Champ de `sequence` | Type | Sens |
|---|---|---|
| `stage` | texte | L'étape en cours (tableau suivant). |
| `seen` | entier | Les passages vus dans cette phase. |
| `needed` | entier | Les passages attendus dans cette phase. |
| `phase` | `before`, `after` | Avant ou après le changement de voie. |
| `waiting` | `release` | Présent seulement avec `sensor2` à `release` : c'est le détecteur de sortie qui est attendu, pas un nombre de passages. |

| Étape | Ce qui se passe | Elle finit quand |
|---|---|---|
| `counting` | Le module compte les passages. | `before` passages sont vus. |
| `clearing` | Le train dégage. | Rien n'est vu pendant `clearMs`. |
| `switching` | La table change de voie. | Le mouvement est terminé : `sequence_switched`. |
| `leaving` | Le module compte les passages sur la nouvelle voie. | `after` passages sont vus. |
| `homing` | Le train dégage. | Rien n'est vu pendant `clearMs`. |
| `returning` | La table revient. | Le mouvement est terminé : `sequence_done`. |

Avec `before` à 1, l'étape `counting` est sautée. Avec `after` à 0, la séquence s'arrête au changement de voie. Avec `returnHome` à faux, la table reste sur la nouvelle voie.

Trois sécurités :

- **Le train ne repasse pas** : sans passage pendant `timeoutS`, la séquence est abandonnée (`sequence_timeout`) et la main est rendue.
- **Un passage de trop** pendant que le train dégage repousse le mouvement d'autant.
- **Deux impulsions** à moins de `minGapMs` comptent pour un seul passage.

Les cas prévus :

| Cas | `before` | `after` | Ce qui se passe |
|---|---|---|---|
| Passage puis marche arrière | 1 | 1 | Le train passe et s'arrête plus loin. La table change derrière lui. Il revient en marche arrière par l'autre voie, puis la table reprend sa place. |
| Spike derrière le train | 1 | 2 | Le train entre sur la voie de lancement, la table change derrière lui. Il recule dans le spike, puis repart en avant : deux passages. |
| Va-et-vient puis sortie | 2 à 9 | 1 | Le train passe plusieurs fois sur la même voie avant que la table lui ouvre la sortie. |
| Alternance | 1 | 0 | Avec `entry` à `any` : la table change de voie après chaque train. |

### Les réglages

| Réglage | Type et limites | D'usine | Sens |
|---|---|---|---|
| `mode` | `manual`, `auto` | `manual` | Sur ordre seulement, ou selon les passages. |
| `entry` | `left`, `right`, `any` | `right` | La position exigée pour démarrer une séquence. |
| `before` | entier, 1 à 9 | 1 | Passages avant le changement de voie. |
| `after` | entier, 0 à 9 | 1 | Passages attendus ensuite. |
| `returnHome` | booléen | `true` | Revenir en position de départ à la fin. |
| `clearMs` | entier, 300 à 15000 ms | 2000 | Temps laissé au train pour dégager. |
| `minGapMs` | entier, 50 à 5000 ms, sans dépasser `clearMs` | 400 | Écart minimal entre deux passages. |
| `timeoutS` | entier, 5 à 600 s | 30 | Attente maximale du passage suivant. |
| `sensor2` | `off`, `zone`, `direction`, `release` | `off` | Le rôle du second détecteur. |
| `pairMs` | entier, 100 à 5000 ms | 1000 | `direction` : délai maximal entre les deux détecteurs. |
| `sensor2Branch` | `any`, `left`, `right` | `any` | `zone` : la voie où est posé le second détecteur. |

### Le second détecteur

Le **détecteur 1 fait partie du module**. Il est dans le petit rail fixe collé à la table, du côté où il n'y a qu'une voie : tous les trains passent devant lui. De l'autre côté partent la voie directe (`left`) et la voie déviée (`right`).

Le **second détecteur est un ajout**. Son rôle dépend de sa place.

| `sensor2` | Où il est posé | Ce qu'il apporte |
|---|---|---|
| `off` | Nulle part. | Une impulsion, un passage. Sens inconnu. Le train est supposé dégagé après `clearMs`. |
| `zone` | De l'autre côté de la table, sur la voie `sensor2Branch`. | Le module sait quand le train est vraiment sur l'aiguillage (`inside`) et dans quel sens il l'a traversé. Le passage est compté à la sortie. Table sur l'autre voie, ce détecteur n'est pas sur le trajet : il est ignoré. |
| `direction` | Sur la même voie que le premier, un peu plus loin de la table. | L'ordre des deux impulsions donne le sens. Si un seul détecteur voit le train dans les `pairMs`, le passage compte quand même, avec `sensor_missing`. |
| `release` | Plus loin sur le circuit, après un top hat par exemple. | Son impulsion dit que le train est parti. En mode automatique, elle fait revenir la table, à la place du nombre `after`. |

Un détecteur qui reste actif garde le module verrouillé. Avec `zone`, un train entré et jamais ressorti le verrouille sans limite de temps. C'est voulu : `reset_sequence` rend la main.

> [!IMPORTANT]
> Un détecteur voit un aimant passer, pas un train présent. Un passage manqué, ou un train arrêté entre deux détecteurs, est invisible pour le module.

## La mise en route

Elle se fait en **Bluetooth**, depuis la page « Ajouter un module », dans Chrome ou Edge. L'utilisateur donne le code du module, choisit son Wi-Fi et tape son mot de passe. Il n'a aucune adresse à taper.

```mermaid
sequenceDiagram
    participant P as Page
    participant M as Module
    participant S as Serveur
    P->>M: scan, avec le code
    M-->>P: un réseau par message
    M-->>P: liste complète
    P->>M: wifi, réseau, mot de passe, adresse du serveur
    M-->>P: Wi-Fi rejoint
    M->>S: connexion, identifiant et code
    M-->>P: serveur trouvé
```

Le module s'annonce sous le nom `Switch Track B2C3` : la fin de son identifiant, jamais son code. Le Bluetooth reste allumé tant que le module n'est relié à aucun serveur, et s'éteint 30 s après.

### Le dialogue Bluetooth

Service `6d630001-7377-4d43-8f1a-0c0a57e20001`. Ses trois caractéristiques ne changent que par le début de l'identifiant.

| Caractéristique | Accès | Contenu |
|---|---|---|
| `6d630002-…` | lecture | L'identité du module. |
| `6d630003-…` | écriture, 400 octets au plus | Les demandes de la page. |
| `6d630004-…` | notification | Les réponses du module. |

L'identité :

```json
{"name": "Switch Track", "type": "switch-track", "fw": "1.0.0-dev.12", "id": "MC-ST-A1B2C3"}
```

**Chercher les réseaux.** Une réponse par réseau, 12 au plus, puis la fin.

```text
> {"op":"scan","code":"12345678"}
< {"net":"MaBox","rssi":-61,"lock":true}
< {"net":"Voisin","rssi":-82,"lock":false}
< {"scan":"done"}
```

**Rejoindre un réseau.**

```text
> {"op":"wifi","code":"12345678","ssid":"MaBox","pass":"…","host":"192.168.1.10","port":1883}
< {"wifi":"connecting"}
< {"wifi":"ok","ip":"192.168.1.42"}
< {"server":"ok"}
```

`host` accepte plusieurs adresses séparées par des virgules, 200 caractères au plus. Le module les essaie tour à tour et garde celle qui répond.

| Réponse | Sens |
|---|---|
| `{"scan":"failed"}` | La recherche de réseaux a échoué. |
| `{"wifi":"bad_password"}` | Mot de passe refusé. |
| `{"wifi":"not_found"}` | Réseau introuvable. |
| `{"wifi":"timeout"}` | Pas de Wi-Fi au bout de 20 s. |
| `{"server":"unreachable"}` | Wi-Fi rejoint, mais pas de serveur au bout de 15 s. |
| `{"err":"unreadable"}` | La demande n'est pas du JSON. |
| `{"err":"op"}` | Demande inconnue. |
| `{"err":"ssid"}` | Nom de réseau absent ou trop long. |
| `{"err":"server"}` | Adresse ou port du serveur incorrects. |
| `{"err":"code"}` | Code d'appairage absent ou faux. La demande suivante attendra 2 s. |
| `{"err":"locked","s":300}` | Dix codes faux : tout est refusé, même le bon code, pendant 5 min. `s` : les secondes restantes. |

### Sans Bluetooth

Un module qui ne connaît aucun Wi-Fi crée aussi un réseau `MicroCoaster-SwitchTrack-B2C3`, avec une page de réglage. Il sert aux appareils dont le navigateur n'a pas le Bluetooth, comme un iPhone. Ce réseau n'a pas de mot de passe : sa page ne montre pas le code d'appairage et n'accepte pas de programme.

Un module qui connaît un Wi-Fi ne revient jamais seul en mode réglage. Si ce Wi-Fi est absent, il réessaie toutes les 15 s, sans limite.

## Changer de Wi-Fi, oublier un module

`set_wifi` et `forget` exigent le code d'appairage.

**Changer de Wi-Fi à distance.** `ssid` a 32 caractères au plus, `pass` 64.

1. Le module répond `accepted`, s'annonce absent, puis rejoint le nouveau réseau.
2. S'il y retrouve le serveur, il répond `done` et garde ce réseau.
3. Sinon, au bout de 30 s, il **revient à l'ancien** et répond `failed`, raison `wifi`.

**Changer de Wi-Fi sur place.** Un appui de 5 à 10 s sur le bouton rallume le Bluetooth pour 2 minutes, sans rien effacer. On refait alors « Ajouter un module ». C'est la voie à suivre pour changer aussi de serveur.

**Oublier un module.** `forget` efface le Wi-Fi, l'adresse du serveur, la position et les réglages, puis redémarre en mode réglage. Le code d'appairage est gardé. Le serveur efface de son côté les messages retenus du module, en publiant un message vide et retenu sur `status`, `state` et `config`.

### Le bouton

| Appui | Voyant pendant l'appui | Effet |
|---|---|---|
| Court | | Change de voie. |
| 2 à 5 s | éteint | Arrêt d'urgence enclenché : réarme, et rien d'autre. Sinon : « la voie est libre ». |
| 5 à 10 s | scintille | Rallume le Bluetooth 2 minutes. |
| 10 s | | Efface tout. |

### Ce que le module retient

| Gardé après une coupure de courant | Oublié |
|---|---|
| Wi-Fi, adresse du serveur, code d'appairage | Compteur de passages |
| Réglages, arrêt d'urgence | Séquence en cours |
| Position de la table | Train présent sur l'aiguillage |

## Les mises à jour

Le programme du module se remplace par le réseau, sans câble.

```json
{"id": "695a3645-17bf-48ce-883e-0adf0ea69754", "cmd": "update", "url": "http://192.168.1.10:8081/firmware.bin", "size": 1217312, "sha256": "d958fcbbcac2ce66ced1d75690ca55a1067c1abc7517e97bb7cf3fe4fa87a90d"}
```

`url` commence par `http://`, `size` est en octets, `sha256` a 64 chiffres hexadécimaux. Le module ignore tout autre champ.

1. Le module répond `accepted`, puis télécharge en publiant `update_progress`. Il refuse les autres ordres (`updating`), sauf `stop`.
2. Il compare l'empreinte SHA-256 à celle annoncée. Si elle diffère, il répond `failed` et garde son programme.
3. Sinon, il répond `done` et redémarre sur le nouveau programme, écrit **à côté** de l'ancien.
4. Le nouveau programme est **à l'essai** : `status` porte `"trial": true`. Il est confirmé après 10 s de liaison au serveur (`update_done`).
5. S'il plante, s'il se fige plus de 30 s, ou s'il n'est toujours pas relié au bout de 90 s, le module revient à l'ancien programme (`update_rolled_back`).

```text
{"event":"update_progress","percent":40,"trainCount":0,"uptime":3}
{"id":"695a3645-17bf-48ce-883e-0adf0ea69754","status":"done","position":"unknown"}
{"online":false}
{"online":true,"type":"switch-track","name":"Switch Track","fw":"1.0.0-dev.12","trial":true,"hw":"devkit","ip":"192.168.1.42"}
{"event":"update_done","trainCount":0,"uptime":10}
```

Le téléchargement est abandonné s'il n'avance plus pendant 15 s, et dans tous les cas au bout de 3 min.

## Le serveur du dépôt

Cette partie décrit `tools/banc/serveur.js`, le serveur de messages et de pages de ce dépôt. Pour le lancer : [tools/banc](../tools/banc/README.md).

### Reconnaître un module

Le module donne son identifiant comme nom de client et comme nom d'utilisateur, et son code d'appairage comme mot de passe. Le serveur retient une empreinte du code **à la première visite**, puis l'exige. Il l'oublie avec le module.

- **Codes faux.** Dix en 5 minutes depuis une adresse, et cette adresse ne peut plus se présenter comme ce module. Dix en tout pour ce module, et seule la dernière adresse où il a donné le bon code le peut encore.
- **Nouveaux modules.** Trois d'un coup, puis un toutes les 20 s, et 200 retenus au plus. Un module connu n'est jamais freiné.
- **Droits.** Un module ne publie que sur ses propres sujets, jamais sur `cmd`, et ne s'abonne qu'à son `cmd`. Seul le serveur envoie des ordres. Un message de module fait 2048 octets au plus.

### Les demandes des pages

Les pages reçoivent tout par un flux d'événements (`GET /flux`) et demandent par `POST`, en JSON.

| Demande | Corps | Réponse |
|---|---|---|
| `POST /ordre` | `id`, `ordre` | `{"id":"<numéro>"}`. La réponse du module arrive par le flux. |
| `POST /module/nom` | `id`, `nom` (32 caractères au plus) | `{"nom":"Gare"}`. Vide : le nom d'origine. |
| `POST /module/wifi` | `id`, `ssid`, `pass`, `code` | `{"id":"<numéro>"}` |
| `POST /oublier` | `id`, `code` | `{"enLigne":true,"id":"<numéro>"}` |
| `POST /module/retirer` | `id` | `{"retire":"MC-ST-A1B2C3"}`. Module éteint seulement, sans code. Rien n'est effacé dans le module. |
| `POST /maj` | `id` | `{"id":"<numéro>"}`. L'adresse et l'empreinte viennent du serveur. |
| `GET /module/connus` | | `{"max":200,"modules":[{"id":"MC-ST-A1B2C3","nom":"","enLigne":false}]}` |
| `GET /infos` | | Les adresses du serveur, le port MQTT et le programme proposé. |

`/ordre` accepte `stop`, `release_stop`, `reset_sequence`, `get_state`, `set_position`, `set_config`, et `sim_pass` sur un ESP32 nu. Le serveur reconstruit l'ordre avec les seuls champs connus et choisit son numéro. Il accepte cinq ordres par seconde et par module, dont un changement de réglages. **`stop` n'est jamais freiné.**

Un refus est un code HTTP et un mot : `{"erreur": "hors_ligne"}`.

| Code | `erreur` | Sens |
|---|---|---|
| 400 | `json`, `identifiant`, `ordre`, `valeur`, `nom`, `code`, `adresse` | La demande est mal formée ou l'ordre n'est pas permis. |
| 403 | `origine`, `local`, `code`, `simulation` | Autre site, autre ordinateur, mauvais code, ou simulation sur un module qui n'est pas un ESP32 nu. |
| 404 | `inconnu`, `programme`, `introuvable` | Module, programme ou page inconnus. |
| 405, 413, 415, 421 | `methode`, `taille`, `type`, `hote` | Mauvaise méthode, corps de plus de 2048 octets, autre chose que du JSON, nom de serveur inattendu. |
| 409 | `hors_ligne`, `en_ligne` | Le module est absent, ou au contraire relié. |
| 429 | `debit`, `bloque` | Trop de demandes, ou trop de codes faux. |
| 500, 503 | `interne`, `sature` | Erreur du serveur, ou trop de pages ouvertes. |

## Les limites

Ce protocole est fait pour le réseau d'une maison.

- **Rien n'est chiffré.** Le code d'appairage, et le mot de passe du Wi-Fi lors d'un `set_wifi` ou d'une mise en route par Bluetooth, passent en clair.
- **La première visite est crue sur parole.** Qui se présente avant le vrai module, avec son identifiant, prend sa place jusqu'à ce qu'on le retire du serveur.
- **Il n'y a pas de comptes.** Qui ouvre les pages sur l'ordinateur du serveur commande tous les modules.
- **Une mise à jour n'est pas signée.** L'empreinte protège d'un fichier abîmé, pas d'un fichier malveillant.
- **Le Wi-Fi de réglage est ouvert.** À portée, n'importe qui peut choisir le réseau d'un module qui n'en a aucun.
- **Le code a huit chiffres.** À dix essais toutes les 5 minutes, les essayer tous prendrait environ 95 ans. Avant la version `1.0.0-dev.12`, les quatre derniers étaient visibles dans le nom Bluetooth : le code d'un module mis en route avec une version plus ancienne est à changer, en effaçant toute sa mémoire par le câble, puis en le retirant du serveur.
- **Le sens du train est mesuré, pas utilisé.** Une séquence ne refuse pas un passage dans le mauvais sens.
- **Deux passages d'un même train** espacés de plus de `clearMs` comptent pour deux trains.
- **La carte v1.0 n'est pas pilotée.** Le programme tourne sur un ESP32 nu et simule le mouvement en 1,2 s. Le vérin, les accus et la charge ne font pas partie de ce protocole.

Ce qui a été essayé, et comment : [essais.md](essais.md).
