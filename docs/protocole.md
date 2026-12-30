# Le protocole MicroCoaster

<a href="../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/projet-dark.svg"><img src="img/boutons/projet.svg" alt="Page du projet" height="40"></picture></a>&nbsp; <a href="protocole.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/francais-actif-dark.svg"><img src="img/boutons/francais-actif.svg" alt="Français" height="40"></picture></a>&nbsp; <a href="en/protocol.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/english-dark.svg"><img src="img/boutons/english.svg" alt="English" height="40"></picture></a>

Comment un module parle au système : ses messages, ses ordres, sa mise en route, ses mises à jour. C'est la version 1 du protocole, celle du programme `1.0.0-dev.14` de ce dépôt.

L'enveloppe est la même pour tous les modules MicroCoaster : les sujets, les réponses, l'appairage, le Wi-Fi, les mises à jour. Le contenu de `state` et de `config`, et une partie des ordres, sont propres à l'aiguillage.

Deux programmes le parlent : `devkit`, pour un ESP32 nu, et `carte-v1`, pour la carte v1.0. Ce qui n'existe que sur la carte v1.0 est signalé. Un serveur qui ignore ces champs marche quand même avec elle.

> [!NOTE]
> Les messages montrés ici ont été relevés, pas écrits de tête. Ils viennent du vrai programme de l'ESP32 nu (`src/`, version `1.0.0-dev.12`), compilé pour un PC et relié au serveur du dépôt. Le Wi-Fi, le Bluetooth et l'écriture d'une mise à jour y sont simulés. Les noms de réseau, les adresses et les codes sont des exemples.
>
> Seuls les messages propres à la carte v1.0 ne sont pas relevés : ils sont composés d'après le code, avec des valeurs d'exemple. Cette carte n'a jamais été fabriquée ; son programme n'a tourné que sur PC, contre une carte simulée.

<a href="#le-principe"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/section-principe-dark.svg"><img src="img/boutons/section-principe.svg" alt="Le principe" height="40"></picture></a>&nbsp; <a href="#les-sujets"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/section-sujets-dark.svg"><img src="img/boutons/section-sujets.svg" alt="Les sujets" height="40"></picture></a>&nbsp; <a href="#les-ordres"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/section-ordres-dark.svg"><img src="img/boutons/section-ordres.svg" alt="Les ordres" height="40"></picture></a>&nbsp; <a href="#les-refus-et-les-échecs"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/section-refus-dark.svg"><img src="img/boutons/section-refus.svg" alt="Les refus et les échecs" height="40"></picture></a>&nbsp; <a href="#les-faits"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/section-faits-dark.svg"><img src="img/boutons/section-faits.svg" alt="Les faits" height="40"></picture></a>&nbsp; <a href="#larrêt-durgence"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/section-arret-dark.svg"><img src="img/boutons/section-arret.svg" alt="L'arrêt d'urgence" height="40"></picture></a>&nbsp; <a href="#les-passages-de-train"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/section-passages-dark.svg"><img src="img/boutons/section-passages.svg" alt="Les passages de train" height="40"></picture></a>&nbsp; <a href="#la-mise-en-route"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/section-demarrage-dark.svg"><img src="img/boutons/section-demarrage.svg" alt="La mise en route" height="40"></picture></a>&nbsp; <a href="#changer-de-wi-fi-oublier-un-module"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/section-wifi-dark.svg"><img src="img/boutons/section-wifi.svg" alt="Changer de Wi-Fi, oublier un module" height="40"></picture></a>&nbsp; <a href="#les-mises-à-jour"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/section-maj-dark.svg"><img src="img/boutons/section-maj.svg" alt="Les mises à jour" height="40"></picture></a>&nbsp; <a href="#le-serveur-du-dépôt"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/section-serveur-dark.svg"><img src="img/boutons/section-serveur.svg" alt="Le serveur du dépôt" height="40"></picture></a>&nbsp; <a href="#les-limites"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/section-limites-dark.svg"><img src="img/boutons/section-limites.svg" alt="Les limites" height="40"></picture></a>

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

Le module s'abonne à son `cmd` en QoS 1, et le serveur y publie en QoS 1. Un ordre peut donc arriver deux fois : le numéro d'ordre évite de l'exécuter deux fois.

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
| `trial` | booléen | Présent, à `true`, seulement tant que le programme est à l'essai après une mise à jour. |
| `hw` | texte | La carte : `devkit` pour un ESP32 nu, `v1.0r2` pour la carte v1.0. C'est le nom interne de son brochage : `v1.0` seul désignait un premier brochage, jamais fabriqué. |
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
| `waitingFirstPass` | booléen | Présent, à `true`, seulement en mode automatique après un réarmement : le prochain passage ne lancera pas de séquence (voir **L'arrêt d'urgence**). |
| `sequence` | objet | Présent seulement pendant une séquence. |
| `fault` | texte | Le dernier défaut du vérin. Absent s'il n'y en a pas, donc toujours absent sur un ESP32 nu. |
| `position_sensors` | texte | Carte v1.0 seulement. `absent` : capteurs non déclarés, réglage d'usine. Sinon, ce qu'ils voient : `left`, `right`, `between` (entre les deux), `fault` (les deux fermés à la fois), `unknown` (pas encore lus). |
| `train_allowed` | booléen | Présent seulement avec des capteurs déclarés. Vrai si la table est à l'arrêt, sur une voie connue, et que le capteur de ce côté le confirme. À `false`, **aucun train ne doit passer**. |
| `power`, `actuator` | objets | Carte v1.0 seulement : l'alimentation et le vérin, décrits plus bas. |
| `rssi` | entier, dBm | La force du Wi-Fi. Plus proche de 0, c'est mieux. |
| `uptime` | entier, secondes | Le temps écoulé depuis l'allumage. |

La position est `unknown` au tout premier démarrage, après un arrêt d'urgence en plein mouvement, après un mouvement raté, et si le courant est coupé pendant un mouvement. Avec des capteurs de position, elle le devient aussi quand ils contredisent le module. Elle le reste jusqu'au prochain mouvement terminé.

#### `power`, la carte v1.0

```json
{"source": "usb_strong", "bus_mv": 7980, "limit_mv": 6000, "battery": "ok", "level": 62, "cells": [3.84, 3.86], "charge": "charging"}
```

| Champ | Type | Sens |
|---|---|---|
| `source` | `battery`, `usb_weak`, `usb_medium`, `usb_strong` | Ce qui alimente la carte. Pour l'USB, le courant que la prise annonce : 0,5 A, 1,5 A ou 3 A. Un USB pas encore lu, ou illisible, vaut `usb_weak`. |
| `bus_mv` | entier, mV | La tension qui alimente le vérin : 6,2 à 8,5 V en temps normal. |
| `limit_mv` | entier, mV | La tension moyenne que le vérin peut recevoir maintenant (tableau suivant). 0 : mouvement refusé. |
| `measure_mismatch` | booléen | Présent, à `true`, seulement si `bus_mv` et les accus se contredisent, USB débranché : une des deux mesures est fausse. La charge est interdite. |
| `battery` | texte | `ok` ; `low` : à recharger ; `too_low` : plus de mouvement sur accus ; `critical` : mise en veille imminente ; `unknown` : pas encore mesurés ; `absent` ; `bad` : un accu abîmé. |
| `level` | entier, 0 à 100 | Le niveau, d'après l'accu le plus faible. C'est une estimation. Absent s'il n'est pas connu. |
| `cells` | deux nombres, en volts | L'accu du bas, puis celui du haut. Présent seulement avec des accus mesurés. |
| `unbalanced` | booléen | Présent, à `true`, seulement si les deux accus sont trop différents. |
| `calibrated` | booléen | Présent, à `false`, seulement tant que la mesure n'est pas étalonnée. La charge reste alors interdite. |
| `charge` | texte | `off` : pas d'USB ; `checking` : mesure avant la charge ; `testing` : essai des deux blocages ; `charging` ; `paused` : le temps d'un mouvement ; `full` ; `blocked` : interdite ; `waiting` : le chargeur ne charge pas, nouvel essai 5 min plus tard ; `fault` : arrêtée jusqu'au prochain branchement ; `waking` : réveil de la protection des accus. |
| `chargeReason` | texte | Pourquoi elle ne charge pas, ou pourquoi elle s'est finie plus tôt (second tableau). Absent sinon. |

| Accus | Source | `limit_mv` |
|---|---|---|
| Bons : 7,0 V au moins, 3,4 V chacun | N'importe laquelle, ou aucune | 6000 |
| Absents ou trop bas | USB 3 A | 5000 |
| Absents ou trop bas | USB 1,5 A | 4000 |
| Absents ou trop bas | USB 0,5 A, ou pas d'USB | 0 |

La tension est fixée avant le départ et ne remonte jamais en route. Avec 4 ou 5 V, la course est plus lente.

| `chargeReason` | Sens |
|---|---|
| `stopped` | Arrêt d'urgence enclenché. |
| `updating` | Mise à jour en cours. |
| `not_calibrated` | La mesure des accus n'est pas étalonnée. |
| `no_battery` | Pas d'accus, ou leur protection est coupée. |
| `cell_low` | Un accu sous 3,00 V. |
| `cell_bad` | Un accu abîmé. |
| `measure_mismatch` | Deux mesures se contredisent (voir plus haut). |
| `interlock` | Un des deux blocages de charge ne marche pas. **Débrancher l'USB.** |
| `timeout` | Durée maximale atteinte : douze heures, ou vingt-quatre si la prise n'a donné que 0,5 A. |
| `suspended` | Le chargeur attend : accus trop chauds ou trop froids, ou sonde de température débranchée. |
| `not_charging` | Le chargeur ne démarre pas ou reste muet. |
| `replug` | La même chose, trois fois de suite : débrancher puis rebrancher la prise USB. |
| `warm` | Avec `full`. Accus au-dessus de 32 °C : la charge s'arrête à 8,0 V au lieu de 8,4 V. **Ce n'est pas un défaut.** |
| `supervisor` | Avec `full`. Un accu est plein avant l'autre, et le surveillant de la carte a coupé. **Ce n'est pas un défaut.** |

#### `actuator`, la carte v1.0

Les seuils du vérin, et d'où ils viennent.

```json
{"tune": "done", "runMs": 1240, "startMa": 740, "peakMa": 270, "meanMa": 140, "limit_mv": 6000, "riseMa": 185, "endMa": 70, "stallPct": 70, "minTravelMs": 600, "maxRunMs": 4220}
```

| Champ | Type | Sens |
|---|---|---|
| `tune` | texte | `none` : jamais réglé, valeurs sûres ; `running` : auto-réglage en cours ; `done` : réglé d'après les mesures ; `refused` : mesures incohérentes, valeurs sûres ; `manual` : réglé par `set_actuator`. |
| `tuneReason` | texte | Pourquoi le dernier auto-réglage n'a pas abouti. Oublié au redémarrage. |
| `runMs`, `startMa`, `peakMa`, `meanMa`, `limit_mv` | | Avec `done` seulement, ce qui a été mesuré : durée d'une course, courant moteur arrêté, pic, courant moyen, tension moyenne pendant ces mesures. `meanMa` à 0 : trop faible pour être mesuré. |
| `riseMa` | entier, mA | Au-dessus, le courant passe : le vérin est là. |
| `endMa` | entier, mA | En dessous, il est peut-être arrivé : le programme vérifie. |
| `stallPct` | entier, % | Part du courant de départ au-dessus de laquelle le vérin est jugé bloqué. |
| `minTravelMs`, `maxRunMs` | entiers, ms | Une course plus courte, ou plus longue, est un défaut. |

### `config`

```json
{"mode": "manual", "entry": "right", "before": 1, "after": 1, "returnHome": true, "clearMs": 2000, "minGapMs": 400, "timeoutS": 30, "sensor2": "off", "pairMs": 1000, "sensor2Branch": "any"}
```

Ce sont les réglages d'usine. Chaque champ est décrit dans **Les réglages**.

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
| `reason` | texte | Présent seulement avec `rejected` et `failed` : la raison. |
| `detail` | texte | Carte v1.0, avec un mouvement raté : ce qui est arrivé au vérin. |
| `position` | `left`, `right`, `unknown` | La voie au moment de la réponse. |

Les règles du numéro :

- **Il ne resservira jamais.** Le module retient les huit derniers numéros et ignore, sans répondre, un ordre déjà vu. `stop` fait exception : il est exécuté à chaque fois, car s'arrêter deux fois est sans danger.
- **40 caractères au plus.** Au-delà, l'ordre est ignoré.
- **Sans numéro**, l'ordre est exécuté mais le module ne répond pas. `update`, `forget` et `restart` sont alors ignorés.
- Il ne doit pas pouvoir se deviner : le serveur du dépôt tire un UUID.

Un message illisible est ignoré. Un paquet de plus de 1536 octets, sujet compris, n'atteint pas le programme.

### Tous les ordres

| Ordre | Champs | Effet |
|---|---|---|
| `set_position` | `position` : `left`, `right` ou `toggle` | Change de voie. |
| `stop` | | Arrêt d'urgence. |
| `release_stop` | | Réarme après un arrêt d'urgence, et rien d'autre. |
| `reset_sequence` | | « La voie est libre » : abandonne la séquence, oublie le train et rend la main. |
| `set_config` | Un ou plusieurs réglages | Change ces réglages et les garde. |
| `get_state` | | Fait republier `state`. |
| `set_wifi` | `ssid`, `pass`, `code` | Change de Wi-Fi. |
| `forget` | `code` | Efface tout et redémarre en mode réglage. |
| `update` | `url`, `size`, `sha256` | Installe un programme. |
| `restart` | | Redémarre le module. |

Trois ordres n'existent que sur un ESP32 nu (`hw` : `devkit`). Ils servent aux essais.

| Ordre | Champs | Effet |
|---|---|---|
| `sim_pass` | `sensor` : 1 ou 2 (1 par défaut) | Fait comme si ce détecteur voyait le train. |
| `sim_wire` | `sensor` ; `lowMs` (60 par défaut) et `afterMs`, 60000 au plus ; `blockMs`, 4000 au plus | La broche du détecteur se met elle-même à la masse pendant `lowMs`, après `afterMs`. `blockMs` occupe le programme pendant ce temps. |
| `sim_button` | `ms` : 200 par défaut, 8000 au plus | Appuie sur le bouton pendant `ms`. L'appui de 10 s, qui efface tout, ne se simule pas. |

### Les ordres de la carte v1.0

Tous exigent le code d'appairage, dans `code`. Un ESP32 nu répond `unknown_command`. Aucun n'est offert par les pages ; ils s'envoient à la main.

<a href="../tools/banc/README.md#envoyer-un-ordre-à-la-main"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/ordre-main-dark.svg"><img src="img/boutons/ordre-main.svg" alt="Envoyer un ordre à la main" height="40"></picture></a>

| Ordre | Champs | Effet |
|---|---|---|
| `tune_actuator` | | Lance l'auto-réglage. **La table bouge : la voie doit être libre.** |
| `set_actuator` | `riseMa`, `endMa`, `stallPct`, `stallMs`, `minTravelMs`, `maxRunMs`, `invert`, `position_sensors` | Règle le vérin à la main. `invert` échange gauche et droite ; en changer rend la position `unknown`. `position_sensors` : `true` si les deux contacts de position sont montés, `false` sinon. |
| `calibrate` | `vbat`, `mid`, en volts | Étalonne la mesure des accus, avec les deux tensions lues au multimètre sur les points `VBAT` et `MID`. |
| `wake_battery` | | Réveille la protection des accus après une coupure, par une impulsion de charge de 2 s. Une seule fois par branchement de l'USB. `done` dit que l'impulsion part ; le résultat se lit dans `power`. |

```text
> {"id":"v1","cmd":"calibrate","vbat":7.62,"mid":3.81,"code":"12345678"}
< {"id":"v1","status":"done","position":"left"}
> {"id":"v2","cmd":"tune_actuator","code":"12345678"}
< {"id":"v2","status":"accepted","position":"left"}
< {"id":"v2","status":"done","position":"left"}
> {"id":"v3","cmd":"set_position","position":"right"}
< {"id":"v3","status":"accepted","position":"left"}
< {"id":"v3","status":"failed","reason":"actuator","detail":"stalled","position":"unknown"}
```

### Les capteurs de position

Ils sont facultatifs. Ce sont deux contacts, un par côté, fermés quand la table est en place. Sans eux, le module reconnaît l'arrivée au courant du vérin. Une fois déclarés (`{"cmd":"set_actuator","position_sensors":true}`), ils doivent la **confirmer** :

- après un mouvement, le contact visé doit se fermer en une demi-seconde. Sinon, le mouvement est raté (`position_not_reached`) ;
- les deux contacts fermés à la fois : `position_sensor_fault` ;
- à l'arrêt, un contact qui se rouvre une demi-seconde : la table a bougé sans ordre (`position_lost`).

Dans les trois cas, `position` devient `unknown` et `train_allowed` passe à `false`. Un mouvement réussi rétablit tout.

### L'auto-réglage du vérin

Le programme de la carte v1.0 mesure le vérin branché et en tire ses seuils. La table va à gauche, fait deux allers-retours, puis revient du côté d'où elle est partie : cinq ou six mouvements, une demi-minute environ.

- **Il part seul une fois**, 15 s après l'allumage, tant que rien n'est enregistré, et en mode manuel seulement : en automatique, un train pourrait arriver sans prévenir. S'il n'aboutit pas pour une raison extérieure au vérin (vérin débranché, train, arrêt d'urgence, alimentation trop faible), il est retenté à l'allumage suivant.
- **Refusé** si un train est là, pendant un arrêt d'urgence, une séquence ou un mouvement, ou si l'alimentation ne le permet pas.
- **Abandonné** si l'une de ces conditions apparaît en route. L'arrêt d'urgence coupe le vérin aussitôt. Un train laisse finir le mouvement commencé, puis plus rien ne bouge : une table laissée à mi-course serait pire. Les seuils d'avant sont gardés.
- **Mesures incohérentes** : le module revient aux valeurs sûres, et ne recommence pas de lui-même.

Pendant ce temps, tous les ordres sont refusés (`tuning`), sauf `stop` et `get_state`. Les valeurs sûres et les calculs viennent d'un vérin simulé.

<a href="verin-simulation.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/verin-dark.svg"><img src="img/boutons/verin.svg" alt="Le vérin simulé" height="40"></picture></a>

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
| `code` | Code d'appairage absent ou faux. | `set_wifi`, `forget`, et les quatre ordres de la carte v1.0 |
| `bad_position` | Ni `left`, ni `right`, ni `toggle`. | `set_position` |
| `bad_config` | Une valeur sort des limites ou n'a pas le bon type. Aucun réglage n'est changé. | `set_config` |
| `bad_request` | Un champ manque ou dépasse la limite. | `set_wifi`, `sim_wire`, `sim_button` |
| `unknown_command` | L'ordre n'existe pas, ou pas sur cette carte. | |

S'y ajoutent, sur la carte v1.0 :

| `reason` | Sens | Ordres concernés |
|---|---|---|
| `tuning` | Un auto-réglage est en cours. | Tous, sauf `stop` et `get_state` |
| `source_weak` | La prise USB n'annonce que 0,5 A et les accus sont absents ou trop bas. Brancher une prise USB-C de 1,5 A ou 3 A, ou charger les accus. | `set_position`, `tune_actuator` |
| `supply_low` | Pas d'accus pour aider, et la tension du vérin est illisible ou impossible. | `set_position`, `tune_actuator` |
| `battery_low` | Pas d'USB, et accus trop faibles pour bouger. | `set_position`, `tune_actuator` |
| `battery_fault` | La carte marche sur ses accus mais ne les voit pas : la mesure est en panne. | `set_position`, `tune_actuator` |
| `busy` | Accus ou prise USB pas encore mesurés (première seconde), ou accus pas au repos. | `set_position`, `tune_actuator`, `calibrate` |
| `stopped`, `train`, `sequence`, `moving` | Comme ci-dessus. | `tune_actuator` |
| `bad_request` | Tension absente ou impossible, ou plus de 8 % d'écart : le défaut est alors sur la carte. | `calibrate` |
| `no_battery` | Pas d'accus à mesurer. | `calibrate` |
| `not_needed`, `already_tried`, `moving`, `stopped` | Rien à réveiller, déjà essayé pour ce branchement, mouvement en cours, arrêt d'urgence. | `wake_battery` |
| `bad_config`, `busy` | Réglage impossible, ou module occupé. | `set_actuator` |

Un ordre **raté** (`failed`) avait commencé.

| `reason` | Sens | Ordre |
|---|---|---|
| `stopped` | Un arrêt d'urgence a coupé le mouvement. | `set_position` |
| `actuator` | La table n'est pas arrivée ; `detail` dit pourquoi. Carte v1.0 seulement : le mouvement simulé d'un ESP32 nu réussit toujours. | `set_position` |
| `stopped`, `train`, `sequence`, `battery_low`, `battery_fault`, `source_weak`, `supply_low`, `busy` | Auto-réglage abandonné en route. Les seuils d'avant sont gardés. | `tune_actuator` |
| `current_range`, `overload`, `duration_range`, `unsteady`, `source_changed`, ou un défaut du vérin | Mesures incohérentes : les conditions exactes sont dans **Le vérin simulé**. | `tune_actuator` |
| `wifi` | Le nouveau Wi-Fi n'a pas mené au serveur ; le module est revenu à l'ancien. | `set_wifi` |
| `bad_request` | Adresse, taille ou empreinte absente ou mal formée. | `update` |
| `download` | Téléchargement refusé ou interrompu. | `update` |
| `size` | Le fichier n'a pas la taille annoncée. | `update` |
| `checksum` | L'empreinte ne correspond pas. | `update` |
| `no_space` | Le programme est trop gros. | `update` |
| `flash` | L'écriture a échoué. | `update` |
| `board` | Le programme est celui d'une autre carte. | `update` |

Les défauts du vérin, sur la carte v1.0. Ils se lisent dans `detail`, puis dans `fault` de `state`. La position devient `unknown`.

| `detail` | Sens |
|---|---|
| `no_current` | Aucun courant, dans aucun sens : vérin débranché. |
| `wire_lost` | Le même constat en pleine course : un fil vient de lâcher. |
| `stalled` | Bloqué : trop de courant, trop longtemps. |
| `timeout` | Course trop longue. |
| `too_fast` | En butée bien trop tôt pour une course entière. |
| `driver` | Le pont du vérin signale un défaut. |
| `low_supply` | Accus trop faibles pendant l'effort. |
| `supply_low` | La tension du vérin s'effondrait, ou la prise USB s'est mise à annoncer moins. |
| `supply_lost` | Vu au redémarrage : la carte s'est éteinte pendant un mouvement sans accus. |
| `position_not_reached` | Le vérin s'est arrêté, mais le capteur visé ne s'est pas fermé. |
| `position_sensor_fault` | Les deux capteurs fermés à la fois : un capteur ou son câble est en panne. |
| `position_lost` | La table a quitté sa place sans ordre. |
| `current_sense` | La mesure du courant ne marche pas. |
| `watchdog` | Le programme s'est figé ; la garde a coupé le vérin. |

## Les faits

```json
{"event": "train_pass", "direction": "forward", "trainCount": 9, "uptime": 41}
```

Chaque fait porte `event`, `trainCount` et `uptime`. Deux champs s'ajoutent selon le cas, `direction` et `percent`, et d'autres sur la carte v1.0.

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

Sur la carte v1.0 seulement :

| `event` | Ce qui s'est passé | Champs en plus |
|---|---|---|
| `move_report` | Un mouvement est fini, réussi ou non. Sert à suivre la santé du vérin. | `ok`, `fault`, `runMs`, `startMa`, `peakMa`, `meanMa`, `checks` (vérifications en route, 1 en temps normal), `source`, `limit_mv`, `duty` (part du temps où le vérin est alimenté, en millièmes), `bus_min_mv` (tension la plus basse). Présents, à `true`, seulement si c'est arrivé : `shed` (tension en baisse, vérin ralenti), `source_changed` (USB branché, débranché ou changé en route) |
| `actuator_fault` | Le vérin a un défaut, ou un capteur de position contredit le module. | `fault` |
| `actuator_tuned` | Auto-réglage réussi. | |
| `actuator_tune_failed` | Auto-réglage raté. | `reason` |
| `battery_low` | Les accus ont baissé d'un cran. | `battery` |
| `battery_critical` | Accus presque vides : le module se met en veille. Seul l'USB le réveille. | |
| `charge_done` | Charge finie, y compris à 8,0 V (`warm`) ou par le surveillant (`supervisor`). | |
| `charge_fault` | Charge arrêtée sur un défaut. | `reason` |
| `source_weak` | La prise USB est trop faible pour bouger sans accus. | |
| `measure_mismatch` | Deux mesures de tension se contredisent. | |
| `supply_lost` | La carte vient de redémarrer après s'être éteinte en plein mouvement. | |

## L'arrêt d'urgence

`stop` agit tout de suite, même pendant une mise à jour.

1. Le mouvement est coupé, où que soit la table. La position devient `unknown` si elle bougeait. Sur la carte v1.0, la charge est coupée aussi.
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

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="img/schemas/sequence-dark.svg">
  <img src="img/schemas/sequence.svg" alt="Les six étapes de la séquence automatique : compter, dégager, changer de voie, compter, dégager, revenir, puis attendre le train suivant." width="100%">
</picture>
<p align="center"><em>La séquence automatique, étape par étape. En bleu, un train passe devant le détecteur ; en orange, la table arrive ; en noir ou en blanc, plus rien n'est vu pendant <code>clearMs</code>. En gris, les raccourcis que donnent les réglages. Le petit aiguillage montre le cas courant : le train passe, s'arrête plus loin, puis revient par l'autre voie.</em></p>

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

Hors séquence, le module attend un train : c'est l'état `idle` du schéma, et `state` ne porte alors pas `sequence`.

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

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="img/schemas/mise-en-route-dark.svg">
  <img src="img/schemas/mise-en-route.svg" alt="Les échanges entre la page, le module et le serveur, de haut en bas : la recherche des réseaux, le choix du Wi-Fi, puis la connexion au serveur." width="100%">
</picture>
<p align="center"><em>La mise en route quand tout va bien, de haut en bas. Entre la page et le module, tout passe en Bluetooth ; en tirets, le Wi-Fi. En bleu, les demandes ; en gris, les réponses. Chaque demande de la page porte le code du module.</em></p>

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

C'est `BOOT` sur un ESP32 nu, `SWITCH` sur la carte v1.0.

| Appui | LED pendant l'appui | Effet |
|---|---|---|
| Court | | Change de voie. |
| 2 à 5 s | éteinte | Arrêt d'urgence enclenché : réarme, et rien d'autre. Sinon : « la voie est libre ». |
| 5 à 10 s | scintille | Rallume le Bluetooth 2 minutes. |
| 10 s | | Efface tout. |

Un bouton déjà appuyé à l'allumage ne fait rien tant qu'il n'est pas relâché. La carte v1.0 a aussi deux boutons externes : `A` demande la voie de gauche, `B` celle de droite. Un appui long sur eux ne fait rien.

### Ce que le module retient

| Gardé après une coupure de courant | Oublié |
|---|---|
| Wi-Fi, adresse du serveur, code d'appairage | Compteur de passages |
| Réglages, arrêt d'urgence | Séquence en cours |
| Position de la table | Train présent sur l'aiguillage |
| Carte v1.0 : étalonnage des accus, seuils du vérin, capteurs de position déclarés | Raison du dernier auto-réglage raté |

L'étalonnage, les seuils du vérin et la présence des capteurs tiennent au matériel : ils restent même après `forget` ou un effacement de 10 s.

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

**Un programme par carte.** Celui de la carte v1.0 contient une étiquette, `v1.0r2`, vérifiée après l'empreinte. La carte v1.0 refuse tout programme qui ne l'a pas (`failed`, raison `board`), y compris ceux écrits pour le premier brochage (`1.0.0-dev.13`). L'ESP32 nu refuse celui de la carte v1.0, mais accepte les anciens programmes, qui n'ont pas d'étiquette. Cela protège d'une erreur, pas d'une personne malveillante, et ne joue pas pour un téléversement par le câble.

Le téléchargement est abandonné s'il n'avance plus pendant 15 s, et dans tous les cas au bout de 3 min.

## Le serveur du dépôt

Cette partie décrit `tools/banc/serveur.js`, le serveur de messages et de pages de ce dépôt. Il a son propre guide.

<a href="../tools/banc/README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/banc-dark.svg"><img src="img/boutons/banc.svg" alt="Serveur et banc d'essai" height="40"></picture></a>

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
| `POST /maj` | `id` | `{"id":"<numéro>"}`. L'adresse et l'empreinte viennent du serveur, qui choisit le programme selon le `hw` du module : `/firmware.bin` pour un ESP32 nu, `/firmware-v1.0r2.bin` pour la carte v1.0. |
| `GET /module/connus` | | `{"max":200,"modules":[{"id":"MC-ST-A1B2C3","nom":"","enLigne":false}]}` |
| `GET /infos` | | Les adresses du serveur, le port MQTT et le programme proposé aux ESP32 nus. |

`/ordre` accepte `stop`, `release_stop`, `reset_sequence`, `get_state`, `set_position`, `set_config`, et `sim_pass` sur un ESP32 nu. Le serveur reconstruit l'ordre avec les seuls champs connus et choisit son numéro. Il accepte cinq ordres par seconde et par module, dont un changement de réglages. **`stop` n'est jamais freiné.**

Un refus est un code HTTP et un mot : `{"erreur": "hors_ligne"}`.

| Code | `erreur` | Sens |
|---|---|---|
| 400 | `json`, `identifiant`, `ordre`, `valeur`, `nom`, `code`, `adresse` | La demande est mal formée ou l'ordre n'est pas permis. |
| 403 | `origine`, `local`, `code`, `simulation` | Autre site, autre ordinateur, mauvais code, ou simulation sur un module qui n'est pas un ESP32 nu. |
| 404 | `inconnu`, `programme`, `introuvable` | Module inconnu, pas de programme pour cette carte, page inconnue. |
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
- **Un ESP32 nu simule le mouvement** : 1,2 s, toujours réussi. Il ne dit rien d'un vrai vérin.
- **Les seuils de la carte v1.0 viennent d'une simulation.** Courants, durées et tensions sont à vérifier sur la carte, avec les premiers essais du programme.
- **Les pages ne montrent pas ce qui est propre à la carte v1.0.** Le module publie ses accus, sa charge et ses seuils ; ni le poste ni le banc ne les affichent. Pour un refus comme `source_weak` ou `battery_low`, le poste donne un message général, et le banc le mot tel quel. Le reste se lit sur `http://localhost:8080/flux`, qui donne tous les messages tels quels.

Ce qui a été essayé, et ce qui reste à essayer sur la carte :

<a href="essais.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/essais-dark.svg"><img src="img/boutons/essais.svg" alt="Ce qui est essayé" height="40"></picture></a>&nbsp; <a href="essais-carte-v1.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/essais-carte-dark.svg"><img src="img/boutons/essais-carte.svg" alt="Premiers essais sur la carte" height="40"></picture></a>

<a href="../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/projet-dark.svg"><img src="img/boutons/projet.svg" alt="Page du projet" height="40"></picture></a>&nbsp; <a href="#le-protocole-microcoaster"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/haut-dark.svg"><img src="img/boutons/haut.svg" alt="Haut de page" height="40"></picture></a>
