# Comment un module parle au système

Version 1 du protocole MicroCoaster. Il vaut pour tous les modules (aiguillage, lift, launch, fumée, audio) ; seuls le contenu de `state` et la liste des ordres changent d'un module à l'autre.

> [!NOTE]
> Premier jalon. Ce document décrit ce que fait le programme de ce dépôt aujourd'hui, sur un ESP32 nu. Ce qui n'est pas encore fait est listé à la fin.

## Le principe

- Le module se connecte en **Wi-Fi** à un **serveur de messages MQTT**. La WebApp s'y connecte aussi.
- Chaque message est un petit texte **JSON**, publié sur un **sujet**. Qui s'abonne à un sujet reçoit ses messages.
- Le module ne dépend jamais de la liaison : sans Wi-Fi ou sans serveur, ses boutons marchent et il se reconnecte seul.

Chaque module a deux numéros :

- un **code d'appairage** de huit chiffres, du genre `1234 5678`, tiré au hasard à son premier démarrage. C'est le seul que voit l'utilisateur : il sert à confirmer « c'est bien ce module-là » quand on l'ajoute à son compte. Il ne circule que dans deux cas : le module le donne au serveur en se connectant (c'est son mot de passe), et l'utilisateur le tape pour les deux ordres qui l'exigent (`set_wifi`, `forget`) ;
- un **identifiant technique** tiré de son adresse matérielle, par exemple `MC-ST-A1B2C3`. Il range les messages, personne n'a à le taper. Tous les sujets du module commencent par `mc/v1/<identifiant>/`.

Dans la WebApp, le module s'appelle par son nom, « Switch Track ».

## Les sujets

| Sujet | Sens | Gardé en mémoire par le serveur | Rôle |
|---|---|---|---|
| `status` | module → système | oui | Le module est-il là, quel type, quelle version. |
| `state` | module → système | oui | Son état complet, à chaque changement et toutes les 30 s. |
| `cmd` | système → module | non | Un ordre. |
| `ack` | module → système | non | La réponse à un ordre. |
| `config` | module → système | oui | Les réglages du circuit, à la connexion et à chaque changement. |
| `event` | module → système | non | Un fait ponctuel : un train est passé, une séquence a commencé. |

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
| `train` | vrai / faux | Un train est sur l'aiguillage, ou vient d'y passer. |
| `trainCount` | nombre | Passages comptés depuis l'allumage. |
| `lock` | `none`, `train`, `sequence`, `stopped` | Pourquoi le module refuserait de bouger. |
| `stopped` | `true`, `false` | Arrêt d'urgence enclenché. |
| `sequence` | objet | Présent seulement pendant une séquence : `stage` (étape), `seen` (passages vus), `needed` (passages attendus avant de changer de voie). |
| `waitingFirstPass` | `true` | Présent seulement en mode automatique, après un réarmement : le prochain passage ne lancera pas de séquence (voir « L'arrêt d'urgence »). |
| `rssi` | nombre négatif | Qualité du Wi-Fi (plus proche de 0 = meilleur). |
| `uptime` | secondes | Temps depuis l'allumage. |

### `cmd` et `ack`

Chaque ordre porte un **numéro `id`** choisi par celui qui l'envoie. La réponse reprend ce numéro : on sait toujours à quel ordre elle correspond.

Ce numéro ne doit **jamais resservir** (40 caractères au plus). Le module retient les derniers numéros traités et ignore, sans répondre, un ordre qu'il a déjà vu : un message renvoyé deux fois par le réseau, ou publié « retenu » par erreur, n'est pas exécuté deux fois. **`stop` est la seule exception** : il est exécuté même si son numéro a déjà servi, car s'arrêter deux fois est sans danger. Un ordre ne se publie jamais en « retenu », et un numéro ne doit pas pouvoir se deviner : le banc tire un identifiant au hasard (UUID). Un message de plus de 1024 octets est ignoré.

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
| `rejected` | Refusé, avec `reason` : `train` (un train est sur l'aiguillage), `sequence` (une séquence est en cours), `moving` (un mouvement est en cours), `updating` (une mise à jour est en cours), `busy` (mouvement, séquence ou train en cours, ou programme à l'essai), `stopped` (arrêt d'urgence enclenché), `bad_position`, `bad_config`, `bad_request`, `code` (code d'appairage manquant ou faux), `unknown_command`. |
| `failed` | Le mouvement a commencé mais n'a pas abouti, avec `reason`. |

| Ordre | Champs | Effet |
|---|---|---|
| `set_position` | `position` : `left`, `right` ou `toggle` | Change de voie. |
| `get_state` | | Fait republier `state`. |
| `set_config` | Un ou plusieurs réglages du circuit (voir plus bas) | Change les réglages et les garde en mémoire. Refusé (`busy`) pendant une séquence, un mouvement, ou tant qu'un train est sur l'aiguillage ; refusé (`bad_config`) si une valeur sort des limites ou n'a pas le bon type. Dans ce cas rien n'est changé. Pendant un arrêt d'urgence, seul `mode` peut changer, et seul : un `set_config` qui contient autre chose est refusé (`stopped`). |
| `stop` | | Arrêt d'urgence : coupe le vérin tout de suite, où que soit la table, puis refuse tout mouvement (ordre, bouton, séquence) jusqu'au réarmement. Accepté à tout moment, même pendant une mise à jour. Si la table bougeait, l'ordre en cours se termine par `failed` (`stopped`) et la position devient `unknown`. Une séquence en cours est abandonnée, mais un train présent n'est pas oublié (voir « L'arrêt d'urgence »). L'arrêt est retenu : une coupure de courant ne le lève pas. |
| `release_stop` | | Réarme après un arrêt d'urgence, et rien d'autre : un train présent n'est pas oublié. Sur le module, un appui de 2 à 5 s sur le bouton fait de même. |
| `reset_sequence` | | « La voie est libre » : abandonne la séquence en cours, oublie le train que le module croyait sur l'aiguillage, passe outre un détecteur resté actif, et rend la main. Après un réarmement, le premier passage peut alors lancer une séquence. C'est à l'utilisateur de s'assurer que la voie est vraiment libre. |
| `update` | `url`, `size`, `sha256` | Installe un nouveau programme (voir « Les mises à jour »). |
| `set_wifi` | `ssid`, `pass`, `code` | Change de Wi-Fi (voir « Changer de Wi-Fi, oublier un module »). |
| `forget` | `code` | Efface le Wi-Fi, le serveur et les réglages, puis redémarre en mode réglage. Exige un `id`. |
| `restart` | | Redémarre le module. Exige un `id` ; refusé (`busy`) pendant un mouvement, une séquence, ou avec un train sur l'aiguillage. |
| `sim_pass` | `sensor` : 1 ou 2 | ESP32 nu seulement : fait comme si ce détecteur voyait le train. |
| `sim_button` | `ms`, 8000 au plus | ESP32 nu seulement : appuie sur le bouton pendant `ms`. L'appui de 10 s, qui efface tout, ne peut pas être simulé. |
| `sim_wire` | `sensor`, `lowMs`, `afterMs`, `blockMs` | ESP32 nu seulement : la broche du détecteur se met elle-même à la masse pendant `lowMs`, comme avec un fil. `blockMs` occupe le programme pendant ce temps. Sert aux essais. |

### `event`

```json
{"event": "train_pass", "trainCount": 13, "uptime": 3610}
```

L'arrêt d'urgence publie `emergency_stop`, et son réarmement `stop_released`. Un ordre de voie reçu entre les deux est refusé avec la raison `stopped`.

Pendant une séquence, d'autres faits sont publiés de la même façon : `sequence_started`, `sequence_switched`, `sequence_done`, `sequence_timeout`, `sequence_failed`, `sequence_cancelled`.

## L'arrêt d'urgence

`stop` fait quatre choses, tout de suite :

1. le vérin est coupé, où que soit la table ;
2. la séquence en cours est abandonnée, quelle que soit son étape, même si elle ne faisait que compter (`sequence_cancelled`, ou `sequence_failed` si la table bougeait) ;
3. un train présent sur l'aiguillage **garde le verrou** : le module ne l'oublie pas, même si l'arrêt dure. Le délai `clearMs` ne court pas pendant l'arrêt, il repart au réarmement. Tant que l'arrêt tient, `restart`, `update`, `set_wifi` et `forget` restent donc refusés (`busy`) ;
4. plus rien ne bouge jusqu'au réarmement. Les passages sont encore comptés et publiés, mais n'en lancent aucune.

Pendant l'arrêt, l'opérateur peut passer de `auto` à `manual` ou l'inverse (`set_config` avec `mode` seul). Tout autre réglage est refusé (`stopped`).

`release_stop` rend la main, sans rien faire bouger. **Même en mode automatique, la table ne repart pas toute seule** : le premier passage après un réarmement est compté et publié, mais ne lance jamais de séquence, quel que soit le train. Le module ne voit pas un train arrêté plus loin que le détecteur : il ne peut donc pas savoir si ce passage est celui d'un train resté là, et fait comme si c'était le cas. Les séquences reprennent :

- au passage suivant, une fois la voie dégagée après ce premier passage ;
- ou tout de suite, si l'opérateur déclare la voie libre **après** le réarmement (`reset_sequence`, ou un second appui de 2 à 5 s sur le bouton).

En attendant, `state` porte `"waitingFirstPass": true`. Les ordres de voie, eux, sont acceptés dès que le module ne voit plus de train. Limites : deux passages de ce même train espacés de plus de `clearMs` comptent pour deux trains, et un redémarrage du module après le réarmement lève l'attente.

## Les passages de train

Un détecteur donne une impulsion quand l'aimant du train passe devant lui. Le module compte des passages, et ses réglages lui disent quoi en faire. Ils sont gardés dans le module : ils s'appliquent même sans Wi-Fi.

Deux modes :

- **`manual`**. Le module ne bouge que sur ordre. Après un passage, il refuse de bouger le temps que le train dégage. C'est le cas d'une voie de garage, ou d'un aiguillage commandé par une timeline.
- **`auto`**. Le module déroule une séquence tout seul :
  1. il compte `before` passages, table en position de départ ;
  2. il change de voie dès que le train a dégagé ;
  3. il compte `after` passages sur la nouvelle voie ;
  4. il revient en position de départ si `returnHome` est vrai.

Ces réglages couvrent les aiguillages qu'on rencontre sur les attractions :

| Cas | `before` | `after` | Ce qui se passe |
|---|---|---|---|
| Passage puis marche arrière | 1 | 1 | Le train passe une fois et s'arrête plus loin. La table change derrière lui. Il revient en marche arrière par l'autre voie, puis la table reprend sa place. |
| Spike derrière le train | 1 | 2 | Le train entre sur la voie de lancement. La table change derrière lui. Il recule dans le spike, puis repart en avant : deux passages sur la nouvelle voie. |
| Va-et-vient puis sortie | 2 à 9 | 1 | Le train passe plusieurs fois sur la même voie avant que la table ne lui ouvre la sortie. |
| Alternance | 1 | 0 | Avec `entry` à `any` : la table change de voie après chaque train. Deux quais ou deux voies servis tour à tour. |

Avec `returnHome` à faux, la table reste sur la nouvelle voie à la fin : c'est le cas d'un train qui recule une fois et reste garé.

### Le second détecteur

La carte a deux entrées de détecteur.

Le **détecteur 1 fait partie du module**. Il est logé dans le petit rail fixe collé à la table, du côté où il n'y a qu'une voie : tous les trains passent devant lui, dans un sens comme dans l'autre. De l'autre côté de la table partent la voie directe (`left`) et la voie déviée (`right`).

Le **second détecteur est un ajout**. Son rôle se règle par son emplacement (`sensor2`, et `sensor2Branch` quand il est sur une seule des deux voies) :

| `sensor2` | Emplacement | Ce qu'il apporte |
|---|---|---|
| `off` | Pas de second détecteur. | Une impulsion = un passage, sens inconnu. Le train est supposé dégagé `clearMs` après. |
| `zone` | De l'autre côté de la table, sur la voie directe (`sensor2Branch: left`) ou sur la voie déviée (`right`). | La première impulsion dit « le train entre », celle de l'autre détecteur « il est sorti ». Le module sait quand le train est vraiment sur l'aiguillage (`state.inside`) et dans quel sens il l'a traversé. Un passage n'est compté qu'à la sortie. Quand la table est sur l'autre voie, ce détecteur n'est pas sur le trajet : le module l'ignore et fait comme s'il n'y avait que le détecteur 1. Avec `sensor2Branch: any`, le second détecteur est supposé voir tous les trains. |
| `direction` | Sur la même voie que le premier, un peu plus loin de la table. | L'ordre des deux impulsions donne le sens. Si un seul détecteur voit le train dans les `pairMs`, le passage compte quand même et le module publie `sensor_missing`. |
| `release` | Loin du module, par exemple après un top hat. | Son impulsion dit « le train est parti pour de bon ». En mode automatique, c'est elle qui fait revenir la table, à la place du nombre `after` de passages. |

Le sens est donné dans `train_pass` : `"direction": "forward"` du détecteur 1 vers le 2, `"backward"` dans l'autre sens.

Un détecteur qui reste actif (train arrêté dessus) garde le module verrouillé. Au bout de `timeoutS`, le module publie `sensor_stuck` ; `reset_sequence` permet de passer outre.

Faits publiés en plus : `train_turned_back` (`zone` : le train est ressorti par où il était entré, ce n'est pas un passage), `train_stuck` (`zone` : entré depuis `timeoutS` et toujours pas ressorti ; le module reste verrouillé), `train_released` (`release`), `sensor_missing` (`direction`).

Avec `zone`, un train entré et jamais vu ressortir verrouille le module sans limite de temps : c'est voulu. On rend la main avec l'ordre `reset_sequence`, ou sur le module par un appui de 2 à 5 secondes sur le bouton (deux appuis si l'arrêt d'urgence est enclenché : le premier ne fait que réarmer).

### La séquence automatique

Une séquence démarre quand un train passe, table immobile et dans la position `entry`. Ses étapes sont visibles dans `state.sequence` :

```json
{"stage": "leaving", "seen": 1, "needed": 2, "phase": "after"}
```

| Étape | Sens | Fin de l'étape |
|---|---|---|
| `counting` | On compte les passages avant le changement. | `before` passages vus. |
| `clearing` | Dernier passage vu, le train dégage. | `clearMs` sans rien voir. |
| `switching` | La table change de voie. | Mouvement terminé, fait `sequence_switched`. |
| `leaving` | On compte les passages sur la nouvelle voie. | `after` passages vus. |
| `homing` | Dernier passage vu, le train dégage. | `clearMs` sans rien voir. |
| `returning` | La table revient en position de départ. | Mouvement terminé, fait `sequence_done`. |

Du premier passage à la fin, tout ordre de mouvement est refusé (`sequence`). Trois sécurités :

- **Train qui ne repasse pas.** Sans passage pendant `timeoutS`, la séquence est abandonnée (`sequence_timeout`) : la table ne bouge plus toute seule et la main est rendue.
- **Passage de trop.** Un passage pendant que le train dégage repousse le mouvement d'autant.
- **Impulsions parasites.** Deux impulsions à moins de `minGapMs` comptent pour un seul passage.

Les réglages, tels que publiés sur `config` et acceptés par `set_config` :

```json
{"mode": "auto", "entry": "right", "before": 1, "after": 1, "returnHome": true, "clearMs": 2000, "minGapMs": 400, "timeoutS": 30, "sensor2": "off", "pairMs": 1000, "sensor2Branch": "any"}
```

| Réglage | Limites | Sens |
|---|---|---|
| `mode` | `manual`, `auto` | Le module bouge sur ordre seulement, ou suit les passages. |
| `entry` | `left`, `right`, `any` | Position de la table exigée pour démarrer une séquence. |
| `before` | 1 à 9 | Passages avant de changer de voie. |
| `after` | 0 à 9 | Passages attendus ensuite sur la nouvelle voie. À 0, la séquence s'arrête au changement de voie. |
| `returnHome` | vrai / faux | Revenir en position de départ à la fin. |
| `clearMs` | 300 à 15000 | Temps laissé au train pour dégager après un passage. |
| `minGapMs` | 50 à 5000, sans dépasser `clearMs` | Écart minimal entre deux passages. |
| `timeoutS` | 5 à 600 | Attente maximale du passage suivant. |
| `sensor2` | `off`, `zone`, `direction`, `release` | Emplacement et rôle du second détecteur. |
| `pairMs` | 100 à 5000 | `direction` : délai maximal entre les deux détecteurs. |
| `sensor2Branch` | `any`, `left`, `right` | `zone` : la voie sur laquelle est le second détecteur. |

> [!IMPORTANT]
> Le détecteur voit un aimant passer, pas un train présent. Si un passage n'est pas vu, ou si un train s'arrête sur l'aiguillage, le module ne peut pas le savoir. Cette logique suppose aussi que le détecteur voit chaque traversée, dans les deux positions de la table.

Cette logique est écrite à part (`src/circuit.cpp`) et essayée sur PC, sans carte : voir `test/`.

## Les mises à jour

Le programme du module se remplace à distance, sans câble.

```json
{"id": "u7", "cmd": "update", "url": "http://192.168.1.10:8081/firmware.bin", "size": 1204208, "sha256": "604c765d…"}
```

1. Le module répond `accepted`, puis télécharge le fichier en publiant `{"event": "update_progress", "percent": 40}` tous les 10 %. Pendant ce temps il refuse tout autre ordre (`updating`).
2. Il calcule l'empreinte SHA-256 de ce qu'il a reçu. Si elle ne correspond pas, il répond `failed` (`checksum`) et garde son programme.
3. Sinon il répond `done` et redémarre sur le nouveau programme, écrit **à côté** de l'ancien.
4. Le nouveau programme est **à l'essai** : `status` porte `"trial": true`. Il n'est confirmé qu'après être resté relié au serveur 10 secondes ; le module publie alors `update_done`.
5. S'il plante, s'il se fige, ou s'il n'est toujours pas relié au bout de 90 secondes, le module redémarre sur l'ancien programme, resté intact, et publie `update_rolled_back`.

Une mise à jour exige un `id`. Elle est refusée (`busy`) pendant un mouvement, une séquence, avec un train sur l'aiguillage, ou tant que le programme en place est à l'essai. Le téléchargement est abandonné s'il n'avance plus pendant 15 secondes, et de toute façon au bout de 3 minutes.

| `reason` d'un `failed` | Sens |
|---|---|
| `download` | Téléchargement refusé ou interrompu. |
| `size` | Le fichier n'a pas la taille annoncée. |
| `checksum` | L'empreinte ne correspond pas : fichier abîmé. |
| `no_space` | Le programme est trop gros. |
| `flash` | Écriture impossible. |
| `bad_request` | Adresse, taille ou empreinte manquante. |

Une mise à jour est refusée (`busy`) pendant un mouvement, une séquence, ou tant que le programme en place est encore à l'essai.

Mesuré sur ESP32 : 6 à 7 secondes pour télécharger et installer 1,2 Mo, puis 1,3 seconde de redémarrage.

## La mise en route

Elle se fait en **Bluetooth**, depuis la page « Ajouter un module ». L'utilisateur ne tape ni adresse, ni nom de réseau.

1. La page trouve le module, qui s'annonce sous le nom `Switch Track B2C3` (la fin de son identifiant technique, `MC-ST-A1B2C3` ; jamais son code, que tout le voisinage pourrait lire).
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

Toute demande porte le code d'appairage. Sans le bon code, le module répond `{"err": "code"}` et ne fait rien. La demande suivante attend alors 2 secondes avant d'être traitée, sans réponse particulière. Au dixième code faux, le module répond `{"err": "locked", "s": 300}` et refuse tout, même avec le bon code, pendant 5 minutes (`s` : secondes restantes). Un bon code remet le compte à zéro. Débrancher le module aussi.

| Demande | Réponses du module |
|---|---|
| `{"op": "scan", "code": "12345678"}` | Une ligne par réseau, `{"net": "MaBox", "rssi": -61, "lock": true}`, puis `{"scan": "done"}`. |
| `{"op": "wifi", "code": "…", "ssid": "MaBox", "pass": "…", "host": "192.168.1.23", "port": 1883}` | `{"wifi": "connecting"}`, puis `{"wifi": "ok", "ip": "…"}` ou `bad_password`, `not_found`, `timeout` ; enfin `{"server": "ok"}` ou `{"server": "unreachable"}`. |

`host` peut contenir plusieurs adresses séparées par des virgules : le module les essaie tour à tour et garde celle qui répond.

### En secours

Si le navigateur ne sait pas faire de Bluetooth (iPhone), le module sans Wi-Fi crée un réseau `MicroCoaster-SwitchTrack-B2C3` (la fin de son identifiant) avec une page de réglage. Ce réseau n'a pas de mot de passe : la page ne montre donc pas le code d'appairage, et n'accepte pas de programme. Un appui de 10 secondes sur le bouton efface les réglages.

Un module qui connaît déjà un Wi-Fi ne retourne jamais seul en mode réglage : si ce Wi-Fi est absent (box pas encore rallumée après une coupure), il réessaie toutes les 15 secondes, sans limite. Pour lui donner un autre Wi-Fi, voir « Changer de Wi-Fi, oublier un module ».

## Changer de Wi-Fi, oublier un module

Ces deux ordres touchent à l'identité du module : ils exigent son **code d'appairage** (`code`), celui de l'étiquette. Sans lui, ou avec un faux, le module répond `rejected` (`code`). Les deux sont refusés (`busy`) pendant un mouvement, une séquence, ou avec un train sur l'aiguillage.

**Changer de Wi-Fi à distance**

```json
{"id": "w3", "cmd": "set_wifi", "ssid": "NouvelleBox", "pass": "…", "code": "12345678"}
```

1. Le module répond `accepted`, annonce qu'il part (`status` hors ligne), et rejoint le nouveau Wi-Fi.
2. S'il retrouve le serveur par ce Wi-Fi, il répond `done` : le nouveau Wi-Fi est gardé.
3. Sinon, au bout de 30 secondes, il **revient à l'ancien Wi-Fi** et répond `failed` (`wifi`). On ne perd pas un module pour une faute de frappe dans le mot de passe.

Le serveur doit donc être joignable depuis le nouveau Wi-Fi. Pour emmener un module ailleurs, on passe par le Bluetooth (ci-dessous).

**Changer de Wi-Fi sur place, par Bluetooth**

Un appui de 5 à 10 secondes sur le bouton rallume le Bluetooth pour 2 minutes, sans rien effacer (fait `setup_open`, puis `setup_closed`). On refait alors « Ajouter un module » : le module reçoit son nouveau Wi-Fi et, si besoin, une nouvelle adresse de serveur. Tant que le module n'est relié à aucun serveur, le Bluetooth reste allumé de lui-même.

**Oublier un module**

`forget` fait la même chose que l'appui de 10 secondes : le module efface son Wi-Fi, l'adresse du serveur, sa position et ses réglages de circuit, puis redémarre en mode réglage. Son code d'appairage est gardé. C'est au serveur d'effacer de son côté les derniers messages du module (`status`, `state`, `config`, publiés « retenus »), en publiant un message vide et retenu sur chacun.

**Le bouton, en résumé**

| Appui | Voyant pendant l'appui | Effet |
|---|---|---|
| Court | | Change de voie. |
| 2 à 5 s | éteint | Arrêt d'urgence enclenché : le réarme, rien d'autre. Sinon : « La voie est libre ». |
| 5 à 10 s | scintille | Rallume le Bluetooth 2 minutes. |
| 10 s | | Efface tout. |

## Sécurité

Ce qui suit vaut pour le programme de ce dépôt et pour le banc d'essai (`tools/banc`). Il n'y a pas encore de comptes ni de chiffrement : c'est une protection pour le réseau de la maison, pas pour un produit vendu.

**Se connecter au serveur.** Le module se présente avec son identifiant technique, à la fois comme nom de client et comme nom d'utilisateur, et son code d'appairage comme mot de passe. Le serveur retient une empreinte de ce code **à la première visite**, puis l'exige. Un code retenu n'est jamais remplacé ; il est oublié avec le module (`forget`, ou `/module/retirer`).

Les codes faux sont comptés de deux façons, toujours sur 5 minutes : dix depuis une même adresse, et cette adresse ne peut plus se présenter comme ce module ; dix **en tout** pour ce module, et plus aucune adresse ne le peut, sauf la dernière d'où il a donné le bon code. Changer d'adresse n'apporte donc rien, et personne ne peut enfermer dehors le vrai module à son adresse habituelle. Si la box lui donne une nouvelle adresse pendant une telle attaque, il attend la fin du blocage.

**Nouveaux modules.** Le serveur accepte trois modules jamais vus d'un coup, puis un toutes les 20 secondes, et en retient 200 au plus. Un module déjà connu n'est jamais freiné. Un module refusé réessaie tout seul.

**Qui publie quoi.** Un module ne publie que sur ses propres sujets, jamais sur `cmd`, et ne s'abonne qu'à son propre `cmd`. Personne sur le réseau ne peut envoyer un ordre : seul le serveur le fait. Un ordre « retenu » est toujours refusé. Un message de module fait 2048 octets au plus.

**Ce qu'une page peut demander** (`POST /ordre`, JSON) : `stop`, `release_stop`, `reset_sequence`, `get_state`, `set_position`, `set_config`, et `sim_pass` sur un ESP32 nu. Le serveur reconstruit l'ordre avec les seuls champs connus et choisit son numéro. Le reste passe par des demandes à part :

| Demande | Corps | Effet |
|---|---|---|
| `/module/nom` | `id`, `nom` (32 caractères au plus) | Donne un nom au module. Vide : son nom d'origine. |
| `/module/wifi` | `id`, `ssid`, `pass`, `code` | Change de Wi-Fi. |
| `/oublier` | `id`, `code` | Oublie le module. |
| `/module/retirer` | `id` | Retire du serveur un module éteint, sans son code (voir plus bas). |
| `/maj` | `id` | Installe le programme compilé sur ce PC. L'adresse et l'empreinte viennent du serveur. |

**Retirer un module sans son code.** `POST /module/retirer`, corps `{"id": "MC-ST-A1B2C3"}`, réponse `200 {"retire": "MC-ST-A1B2C3"}`. Le serveur efface l'empreinte du code, le nom et les derniers messages, et annonce `{"oublie": "MC-ST-A1B2C3"}` aux pages. Rien n'est envoyé au module ni effacé dedans : s'il revient, c'est une première visite. Refus : `400` (`identifiant`), `404` (`inconnu`), `409` (`en_ligne` : une liaison est ouverte sous cet identifiant, il faut alors `/oublier` et le code), `403` (`local`). `GET /module/connus` donne la liste complète, même les modules qu'aucune page ne montre : `{"max": 200, "modules": [{"id": "MC-ST-A1B2C3", "nom": "", "enLigne": false}]}`. Ces deux demandes ne sont acceptées que depuis le PC du serveur, même avec `MC_BIND` : une fois l'empreinte effacée, le premier qui se présente avec cet identifiant est cru.

Le code est tapé par l'utilisateur : le serveur le vérifie, ne le fournit jamais et ne le renvoie jamais.

**Cadence.** Cinq ordres par seconde et par module, un seul changement de réglages par seconde. `stop` n'est jamais freiné.

**L'arrêt envoyé par le réseau peut se perdre** (Wi-Fi coupé, serveur arrêté). Une page doit attendre l'`ack` et le dire s'il ne vient pas. Ce ne doit jamais être le seul moyen d'arrêter le module.

## Ce que le module retient

| Gardé après une coupure de courant | Oublié |
|---|---|
| Wi-Fi, adresse du serveur, code d'appairage | Compteur de passages |
| Réglages du circuit | Séquence en cours |
| Position de la table | Train présent sur l'aiguillage |

Si le courant est coupé **pendant** un mouvement, la position est `unknown` au rallumage : le module ne lance aucune séquence tant qu'un ordre ne l'a pas remis dans une position connue.

## Ce qui n'est pas encore fait

- **Liaison chiffrée.** Les messages passent en clair : à n'utiliser que sur le réseau de la maison pour l'instant.
- **Rattachement du module à un compte.** Le serveur contrôle le code du module, mais retient celui de la première visite : quelqu'un du réseau qui se présente avant le vrai module, avec son identifiant, prend sa place jusqu'à ce qu'on l'efface. Quiconque ouvre la page du banc sur ce PC commande tous les modules.
- **Le code d'appairage circule en clair** sur le réseau à chaque connexion du module. Qui écoute le Wi-Fi de la maison peut le lire. Il faudra une liaison chiffrée, et un secret propre à la liaison, distinct du code de l'étiquette.
- **Deviner le code.** Aucun de ses huit chiffres n'est public : 100 millions de possibilités. Par le réseau, dix essais par module toutes les 5 minutes, soit 2 880 par jour : 95 ans pour toutes les essayer (moitié moins pour qui réussit aussi à prendre l'adresse du module). En Bluetooth, environ 2 700 par jour : 100 ans, sauf à débrancher le module, ce qui remet son compte à zéro. **Avant la version 1.0.0-dev.12**, les quatre derniers chiffres étaient dans le nom Bluetooth et dans celui du Wi-Fi de réglage. Qui les a relevés n'a plus que 10 000 essais à faire : trois jours et demi au plus. Le code d'un module ne change pas avec la mise à jour ; pour en tirer un autre, il faut effacer toute sa mémoire par le câble, puis le retirer du serveur.
- **Un voisin de réseau peut encore gêner l'arrivée d'un module neuf** : tant que sa rafale de faux modules dure, il lui prend ses places. Il ne peut plus la bloquer pour toujours : les faux se retirent dès qu'ils sont hors ligne.
- **Le Wi-Fi de réglage est ouvert** : à portée, n'importe qui peut choisir le Wi-Fi et le serveur d'un module qui n'en a pas encore.
- **Code QR** sur le module, pour ne même pas taper le code : la page le lirait dans l'adresse (`?code=`), c'est prévu côté page.
- **Le mot de passe du Wi-Fi circule en clair**, dans le Bluetooth comme dans l'ordre `set_wifi`, protégé seulement par la courte portée ou le réseau de la maison, et par le code. À chiffrer avant toute vente.
- **Mises à jour signées.** L'empreinte protège d'un fichier abîmé, pas d'un fichier malveillant : quiconque peut publier sur le serveur peut faire installer un programme. À signer, et à télécharger en liaison chiffrée, avant toute vente.
- **Séquence après un train en retard, côté d'arrivée libre** (`entry: any`) : si le train revient après l'abandon de la séquence, une nouvelle séquence part de la position où la table est restée.
- **Ordre différé** : « change de voie dès que le train est passé », pour les timelines.
- **Sens de passage dans la séquence** : le sens est mesuré et publié, mais la séquence ne s'en sert pas encore pour refuser un passage dans le mauvais sens.
- **Liaison directe entre modules**, pour le panneau de contrôle et les sécurités.
- **La carte v1.0** : vérin, accus, charge. Le mouvement est simulé.
