<div id="haut"></div>

# Travailler sur le firmware

<a href="../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/projet-dark.svg"><img src="img/boutons/projet.svg" alt="Page du projet" height="40"></picture></a>&nbsp; <a href="firmware.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/francais-actif-dark.svg"><img src="img/boutons/francais-actif.svg" alt="Français" height="40"></picture></a>&nbsp; <a href="en/firmware.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/english-dark.svg"><img src="img/boutons/english.svg" alt="English" height="40"></picture></a>

Les commandes et les repères du programme de l'ESP32. Ce qu'il fait est présenté sur la page du projet.

## Les deux programmes

| Programme | Pour | Le mouvement |
|---|---|---|
| `devkit` | Un ESP32 nu, une simple carte de développement | Simulé : il dure 1,2 s et réussit toujours. |
| `carte-v1` | La carte v1.0 | Le vrai vérin, avec les accus et la charge. |

> [!CAUTION]
> **Chaque carte a son programme** : `-e devkit` pour un ESP32 nu, `-e carte-v1` pour la carte. Ne jamais mettre celui de l'ESP32 nu sur la carte : il annoncerait des mouvements que le vérin ne fait pas, et ne surveillerait pas les accus.

Deux garde-fous limitent les conséquences d'une erreur. La compilation s'arrête si une LED ou un bouton est placé sur une broche du vérin ou de la charge. Par le réseau, la carte v1.0 refuse un programme qui n'est pas le sien : le sien porte le nom interne de son brochage, `v1.0r2`. Le câble, lui, ne vérifie rien.

## Compiler, essayer, téléverser

Il faut Python (`python.org`) et PlatformIO (`platformio.org`), qui s'installe avec lui :

```sh
pip install platformio
```

Puis, depuis la racine du dépôt :

```sh
# compiler les deux programmes
python -m platformio run -e devkit -e carte-v1

# téléverser dans un ESP32 nu
python -m platformio run -e devkit -t upload

# lire le port série : le code du module s'y affiche au démarrage
python -m platformio device monitor
```

> [!CAUTION]
> **Avant de téléverser `carte-v1` dans la carte v1.0 : éteindre la carte, retirer les accus et débrancher le vérin.** Dès qu'un vérin sera branché, la table bougera seule, au plus tôt 15 s après l'allumage, pour son auto-réglage. L'ordre complet est dans **Mise en service de la carte**.
>
> <a href="mise-en-service.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/mise-en-service-dark.svg"><img src="img/boutons/mise-en-service.svg" alt="Mise en service de la carte" height="40"></picture></a>

Une fois les accus retirés et le vérin débranché :

```sh
# téléverser dans la carte v1.0
python -m platformio run -e carte-v1 -t upload
```

La logique ne dépend pas de l'ESP32. Elle s'essaie sur un PC, sans rien brancher :

```sh
# 166 essais de la carte simulée, 355 vérifications du circuit
python -m platformio test -e native
```

Il faut un compilateur C++. Sous Windows, sans `g++`, `pip install ziglang` suffit : les essais s'en servent tout seuls. Avec lui, la première compilation échoue parfois. Ce n'est pas un essai raté : relancer la même commande.

Avec `g++`, les 355 vérifications du circuit se lancent aussi seules, sans PlatformIO :

```sh
g++ -std=c++17 -Wall -Wextra -o test_circuit test/test_circuit.cpp src/circuit.cpp
./test_circuit
```

| Programme | Place prise dans son emplacement | Mémoire vive |
|---|---|---|
| `devkit` | 61,7 % | 18,5 % |
| `carte-v1` | 37,4 % | 18,8 % |

À chaque pull request, GitHub refait ces essais et les deux compilations.

## Les fichiers de `src/`

| Fichier | Rôle | Commun à tous les modules |
|---|---|---|
| `main.cpp` | Le chef d'orchestre : reçoit les ordres, répond, publie l'état, lit le bouton. | en partie |
| `guard.h` | Qui passe : tri des numéros d'ordre, réglages permis pendant un arrêt, codes faux. | oui |
| `config.h` | Ce qui est gardé en mémoire : identifiant, code, réglages, position. | en partie |
| `link.cpp` | Wi-Fi, liaison MQTT, réseau de réglage. | oui |
| `pairing.cpp` | Mise en route par Bluetooth. | oui |
| `updater.cpp` | Mise à jour par le réseau, essai, retour en arrière. | oui |
| `circuit.cpp` | La logique de circuit : passages, séquence, verrou. | non |
| `switch_track.cpp` | L'aiguillage : ordres, mouvement, train présent, arrêt d'urgence. | non |
| `button.h`, `lights.h` | Les gestes du bouton, ce que montrent les LED. | en partie |
| `sensors.cpp` | Les deux détecteurs, lus par interruption. | non |
| `board.h`, `board_devkit.h`, `board_v1.h`, `pin_rules.h` | Les broches de chaque carte, et la règle qui protège celles du vérin et de la charge. | non |
| `image_tag.h` | L'étiquette qui dit à quelle carte va un programme. | oui |
| `mover.h` | Ce qui déplace la table : le vrai vérin, ou le mouvement simulé. | non |
| `actuator.cpp`, `current_sense.h`, `tuner.cpp` | Carte v1.0 : le vérin, la mesure de son courant, l'auto-réglage. | non |
| `battery.cpp`, `charger.cpp` | Carte v1.0 : les accus et leur charge. | non |
| `supply.h` | Carte v1.0 : ce que donne la prise USB, et la tension permise au vérin. | non |
| `power.cpp`, `power_v1.cpp` | Carte v1.0 : les règles qui lient vérin, accus et charge, puis les broches et les gardes. | non |

## L'auto-réglage du vérin

**L'auto-réglage adapte les seuils au vrai vérin.** Tant qu'il n'a pas été fait, et en mode manuel, la table fait seule cinq ou six mouvements, en une demi-minute, au plus tôt 15 s après l'allumage. Le programme mesure le courant et la durée, puis en tire ses seuils. Si les mesures ne se ressemblent pas, il garde les valeurs de départ et le dit. L'ordre `tune_actuator` le relance. Les valeurs de départ viennent d'un modèle calculé.

<a href="verin-simulation.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/verin-dark.svg"><img src="img/boutons/verin.svg" alt="Le vérin simulé" height="40"></picture></a>

> [!WARNING]
> L'auto-réglage fait bouger la table sans qu'on le demande. Tant qu'il n'est pas fait, la voie doit être libre à chaque allumage. Un train détecté ou un arrêt d'urgence le retarde sans l'annuler : la table part alors dès que la voie est dégagée, ou dès le réarmement.

## Le bouton, et les broches de l'ESP32 nu

Le bouton est `BOOT` sur un ESP32 nu, `SWITCH` sur la carte v1.0. La LED bleue, ou la LED `WIFI`, s'éteint à 2 s et scintille à 5 s : c'est le moment de relâcher.

| Appui | Effet |
|---|---|
| Court | Change de voie. |
| 2 à 5 s | Réarme après un arrêt d'urgence. Sinon, déclare la voie libre. |
| 5 à 10 s | Rallume le Bluetooth 2 minutes, pour changer de Wi-Fi. |
| 10 s | Efface les réglages. Le code du module est gardé, ainsi que l'étalonnage des accus et les seuils du vérin. Un arrêt d'urgence enclenché est oublié. |

Sur la carte v1.0, les boutons externes `A` et `B` demandent la voie de gauche et celle de droite.

Les broches de l'ESP32 nu :

| Broche | Rôle |
|---|---|
| `IO0` | Bouton `BOOT` |
| `IO2` | LED bleue. Clignote lentement : attend ses réglages. Vite : Wi-Fi ou serveur absent. Fixe : relié. |
| `IO14`, `IO5` | Détecteurs 1 et 2, actifs quand ils sont reliés à la masse |
| `IO13`, `IO15` | LED `LEFT` et `RIGHT`, facultatives, allumées à 1 |

## Le second détecteur

| Réglage | Où il est posé | Ce qu'il apporte |
|---|---|---|
| `off` | Nulle part | Le module compte les passages, sans connaître leur sens. |
| `zone` | De l'autre côté de la table | Le module sait quand le train entre et quand il est sorti. |
| `direction` | Sur la même voie que le premier, juste à côté | Le sens du passage. |
| `release` | Loin sur le circuit | Le train est parti pour de bon : la table peut revenir. |

## Ajouter une fonction

Exemple suivi de bout en bout dans une copie du dépôt : `reset_count`, un ordre qui remet le compteur de passages à zéro.

1. **L'action.** Dans `src/circuit.h`, à côté de `count()` : `void clearCount() { count_ = 0; }`. Dans `src/switch_track.h` : `void clearCount() { seq_.clearCount(); }`.
2. **L'ordre.** Dans `onCommand()` de `src/main.cpp` :

   ```cpp
   } else if (!strcmp(cmd, "reset_count")) {
     if (track.busy()) {
       sendAck(id, "rejected", "busy");
     } else {
       track.clearCount();
       stateDirty = true;          // republie state
       sendAck(id, "done");
     }
   ```

3. **Le droit de passer.** Dans `tools/banc/gardes.js`, ajouter `'reset_count'` à `SANS_CHAMP`. Sans cette ligne, le serveur refuse l'ordre. Un ordre avec des champs se vérifie dans `valideOrdre()`.
4. **Le module simulé.** Le même ordre dans `tools/banc/faux-module.js`.
5. **Les essais.** Un cas dans `test/test_circuit.cpp`, un autre dans `tools/banc/essais.js`.
6. **Le bouton.** Depuis une page du poste : `commande(m, { cmd: 'reset_count' })`, de `tools/poste/ordres.js`.
7. **Le document.** Une ligne dans `docs/protocole.md` et sa jumelle dans `docs/en/protocol.md`.

## Ajouter un type de module

Le socle (Wi-Fi, messages, mise en route, mises à jour) sert à tous les modules MicroCoaster. Un nouveau module change la mécanique, pas la liaison.

1. **Partir de `src/`.** Garder `guard.h`, `link`, `pairing`, `updater`, `image_tag.h` et l'essentiel de `config.h`. Remplacer `switch_track` et `circuit` par la mécanique du nouveau module. Une autre carte demande son fichier `board_….h` et sa cible dans `platformio.ini`.
2. **Lui donner un préfixe de deux lettres** dans `config.h` : `MC-ST-…` devient `MC-XX-…`. Le serveur accepte tout préfixe de deux majuscules.
3. **Dire ce qu'il est** : `type` et `name` dans `sendStatus()` (`main.cpp`), `type`, `name` et nom Bluetooth dans `pairing.cpp`, nom du réseau de réglage dans `link.cpp`.
4. **Choisir ce que contient `state`.** Garder `stopped`, `lock`, `rssi` et `uptime` : les pages s'en servent.
5. **Déclarer ses ordres et ses réglages** dans `tools/banc/gardes.js`.
6. **Le montrer** : une ligne dans `TYPES` (`tools/poste/regles.js`), puis une vue à lui.

Un module d'un type inconnu apparaît déjà dans les listes, avec l'arrêt d'urgence, le nom, le Wi-Fi, la mise à jour et le retrait.

## Les verrous de l'ESP32

L'ESP32 peut être verrouillé contre la lecture et le remplacement de son programme. Ces verrous ont été étudiés :

| Verrou de l'ESP32 | Ce qu'il apporte |
|---|---|
| **Démarrage sécurisé** (*Secure Boot*) | L'ESP32 ne lance qu'un programme signé avec la bonne clé. |
| **Chiffrement de la mémoire** (*flash encryption*) | Le programme et les réglages ne se lisent plus depuis l'extérieur. |
| **Fermeture du mode de programmation USB** | Le câble ne permet plus d'écrire quoi que ce soit. |

Ils sont réalisables sur cette carte. Ils grillent aussi des fusibles internes à l'ESP32, sans retour possible : une erreur ou une clé perdue, et la carte ne se programme plus jamais. Ils ne sont donc **pas activés**. La question se posera si le module part en production.

<a href="../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/projet-dark.svg"><img src="img/boutons/projet.svg" alt="Page du projet" height="40"></picture></a>&nbsp; <a href="#haut"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/haut-dark.svg"><img src="img/boutons/haut.svg" alt="Haut de page" height="40"></picture></a>
