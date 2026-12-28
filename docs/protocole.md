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
| `train` | vrai / faux | Un train est sur l'aiguillage. |
| `trainCount` | nombre | Passages comptés depuis l'allumage. |
| `lock` | `none`, `train`, `sequence` | Pourquoi le module refuserait de bouger. |
| `sequence` | objet | Présent seulement pendant une séquence : `stage` (étape), `seen` (passages vus), `needed` (passages attendus avant de changer de voie). |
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
| `rejected` | Refusé, avec `reason` : `train` (un train est sur l'aiguillage), `sequence` (une séquence est en cours), `moving` (un mouvement est en cours), `busy`, `bad_position`, `bad_config`, `unknown_command`. |
| `failed` | Le mouvement a commencé mais n'a pas abouti, avec `reason`. |

| Ordre | Champs | Effet |
|---|---|---|
| `set_position` | `position` : `left`, `right` ou `toggle` | Change de voie. |
| `get_state` | | Fait republier `state`. |
| `set_config` | Un ou plusieurs réglages du circuit (voir plus bas) | Change les réglages et les garde en mémoire. Refusé (`busy`) pendant une séquence ou un mouvement, et (`bad_config`) si une valeur sort des limites. |
| `reset_sequence` | | Abandonne la séquence en cours et rend la main. |
| `restart` | | Redémarre le module. |
| `sim_pass` | | ESP32 nu seulement : fait comme si un train passait. |

### `event`

```json
{"event": "train_pass", "trainCount": 13, "uptime": 3610}
```

Pendant une séquence, d'autres faits sont publiés de la même façon : `sequence_started`, `sequence_switched`, `sequence_done`, `sequence_timeout`, `sequence_failed`, `sequence_cancelled`.

## Les types de circuit

Le détecteur donne une impulsion à chaque passage d'un train, sans dire dans quel sens. Le module compte donc des passages, et le type de circuit lui dit quoi en faire. Ce réglage est gardé dans le module : il s'applique même sans Wi-Fi.

| Type (`mode`) | Ce que fait le module |
|---|---|
| `classic` | Aiguillage simple. Il ne bouge que sur ordre. Après un passage, il refuse de bouger le temps que le train dégage. |
| `rollback` | Aller-retour dans le spike. Le train arrive par la voie d'entrée et monte dans le spike. Dès qu'il a dégagé, la table change de voie toute seule. Le train redescend et repart par l'autre voie ; la table revient alors en position d'entrée. |
| `swing` | Swing launch. Comme `rollback`, mais la table ne change de voie qu'après `passes` passages : le train peut aller et venir plusieurs fois sur la même voie. |

Une séquence démarre quand un train passe alors que la table est en position d'entrée. Elle suit ces étapes, visibles dans `state.sequence.stage` :

| Étape | Sens | Fin de l'étape |
|---|---|---|
| `counting` | On compte les passages. | Le nombre attendu est atteint. |
| `clearing` | Dernier passage vu, le train dégage. | `clearMs` sans rien voir. |
| `switching` | La table passe sur la voie de sortie. | Mouvement terminé, fait `sequence_switched`. |
| `leaving` | On attend que le train reparte. | Un passage. |
| `homing` | Le train est reparti, il dégage. | `clearMs` sans rien voir. |
| `returning` | La table revient en position d'entrée. | Mouvement terminé, fait `sequence_done`. |

Du premier passage à la fin, tout ordre de mouvement est refusé (`sequence`). Trois sécurités :

- **Train qui ne repasse pas.** Sans passage pendant `timeoutS`, la séquence est abandonnée (`sequence_timeout`) : la table ne bouge plus toute seule et la main est rendue.
- **Passage de trop.** Un passage pendant que le train dégage repousse le mouvement d'autant.
- **Impulsions parasites.** Deux impulsions à moins de `minGapMs` comptent pour un seul passage.

Les réglages, tels que publiés sur `config` et acceptés par `set_config` :

```json
{"mode": "rollback", "entry": "right", "passes": 3, "returnHome": true, "clearMs": 2000, "minGapMs": 400, "timeoutS": 30}
```

| Réglage | Limites | Sens |
|---|---|---|
| `mode` | `classic`, `rollback`, `swing` | Type de circuit. |
| `entry` | `left`, `right` | Position de la table quand le train arrive. |
| `passes` | 2 à 9 | `swing` seulement : passages avant de changer de voie. |
| `returnHome` | vrai / faux | Revenir en position d'entrée une fois le train reparti. |
| `clearMs` | 300 à 15000 | Temps laissé au train pour dégager après un passage. |
| `minGapMs` | 50 à 5000 | Écart minimal entre deux passages. |
| `timeoutS` | 5 à 600 | Attente maximale du passage suivant. |

> [!IMPORTANT]
> Le détecteur voit un aimant passer, pas un train présent. Si un passage n'est pas vu, ou si un train s'arrête sur l'aiguillage, le module ne peut pas le savoir. Cette logique suppose aussi que le détecteur voit chaque traversée, dans les deux positions de la table.

Cette logique est écrite à part (`src/circuit.cpp`) et essayée sur PC, sans carte : voir `test/`.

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
- **Ordre différé** : « change de voie dès que le train est passé », pour les timelines.
- **Sens de passage** : avec un seul détecteur, le module compte sans connaître le sens. La seconde entrée de la carte le permettrait.
- **Liaison directe entre modules**, pour le panneau de contrôle et les sécurités.
- **La carte v1.0** : vérin, accus, charge. Le mouvement est simulé.
