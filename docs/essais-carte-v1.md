# Premiers essais du programme sur la carte v1.0

<a href="../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/projet-dark.svg"><img src="img/boutons/projet.svg" alt="Page du projet" height="40"></picture></a>&nbsp; <a href="essais-carte-v1.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/francais-actif-dark.svg"><img src="img/boutons/francais-actif.svg" alt="Français" height="40"></picture></a>&nbsp; <a href="en/board-tests-v1.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/english-dark.svg"><img src="img/boutons/english.svg" alt="English" height="40"></picture></a>

À faire **après** la fiche de mise en service, carte par carte, toutes parties réussies. La fiche emploie un programme de test, qui met la carte sous tension partie par partie. Ici, on charge à sa place le vrai programme, `carte-v1`, et on vérifie qu'il s'en sert bien.

<a href="../hardware/FICHE_TESTS_SwitchTrack_v1.0.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/fiche-dark.svg"><img src="img/boutons/fiche.svg" alt="Fiche de mise en service" height="40"></picture></a>

> [!IMPORTANT]
> La carte n'a jamais été fabriquée. Tout ce qui suit est une procédure **proposée**, jamais suivie. Les seuils du programme viennent d'une simulation, pas de mesures.

**Ce qui n'a aucun essai automatique.** Les règles (vérin, accus, charge, auto-réglage) sont essayées sur PC. Le fichier `src/power_v1.cpp`, lui, ne l'est pas : il parle directement à l'ESP32. Il contient la coupure des sorties par les registres, la garde de 500 ms, le chien de garde, la mesure du courant sur deux plages, celle du BUS et de la prise USB, les LED par paires et la veille. Tant que la partie 2 ci-dessous n'est pas faite, **rien ne prouve que ces gardes marchent**.

Règles : on ne pose les accus, on ne branche et on ne câble que carte éteinte, USB débranché et interrupteur sur OFF. Charge toujours sous surveillance, sur une surface qui ne brûle pas. Interrupteur de la carte à portée de main : l'arrêt envoyé par le réseau peut se perdre. Une étape échoue : on s'arrête, on note, on ne passe pas à la suivante.

Les ordres s'envoient avec `tools/banc/ordre.js`. Sous Windows, les taper dans Git Bash. Les champs cités (`power`, `actuator`, `fault`…) ne s'affichent pas dans les pages : les lire sur `http://localhost:8080/flux`, serveur lancé. Leur sens est dans le protocole.

<a href="../tools/banc/README.md#envoyer-un-ordre-à-la-main"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/ordre-main-dark.svg"><img src="img/boutons/ordre-main.svg" alt="Envoyer un ordre à la main" height="40"></picture></a>&nbsp; <a href="protocole.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/protocole-dark.svg"><img src="img/boutons/protocole.svg" alt="Protocole complet" height="40"></picture></a>

Matériel : un multimètre pour toutes les parties ; un chargeur USB-C de 3 A et une prise de 0,5 A (chargeur ou port USB-A) pour les parties 1, 2 et 4 ; un oscilloscope et une résistance de 47 ohms, 2 W ou plus, pour la partie 2 ; un ampèremètre d'au moins 2 A pour la partie 4 (le calibre 10 A d'un multimètre convient). PlatformIO s'installe avec `pip install platformio`.

> [!CAUTION]
> **Seul le programme `1.0.0-dev.14` ou plus récent convient à cette carte.** Le téléversement par le câble ne vérifie rien : effacer tout ancien fichier `firmware.bin` compilé pour `carte-v1`.
>
> **Avant le premier téléversement : éteindre la carte (USB débranché, interrupteur sur OFF), retirer les accus et débrancher le vérin.** Les accus reviennent à la partie 3, le vérin après elle. Dès que le vérin est branché, et tant qu'il n'a pas été réglé, la table bouge toute seule, au plus tôt 15 secondes après l'allumage : garder la voie libre.

## 1. Sans accus ni vérin, sur USB

| Geste | Attendu |
|---|---|
| `python -m platformio run -e carte-v1 -t upload` (jamais `-e devkit`) | Le port série affiche `(v1.0)` et le code d'appairage : le noter |
| Mettre en route, ouvrir `/flux` | `hw` : `v1.0r2`, `battery` : `absent`, charge `blocked`, `position_sensors` : `absent` |
| Comparer `power.bus_mv` au multimètre, sur le point **BUS** | 6,2 à 6,6 V, écart sous 3 % |
| Brancher la prise de 0,5 A, puis le chargeur de 3 A, fiche dans les deux sens | `source` : `usb_weak` et `limit_mv` : 0, puis `usb_strong` et 5000. Le sens de la fiche ne change rien |
| Sur la prise de 0,5 A, demander un changement de voie | `rejected`, `source_weak`. Rien ne bouge |
| Sur le chargeur de 3 A, attendre au moins 15 secondes après l'allumage | L'auto-réglage essaie et abandonne : `actuator_tune_failed`, `no_current`. Normal, le vérin n'est pas là |
| Toujours sur 3 A, demander un changement de voie | `failed`, `no_current`, `position` : `unknown`. Rien ne chauffe |
| Oscilloscope ou multimètre sur le bornier ACTUATOR, pendant un redémarrage et un téléversement | 0 V, sans à-coup |
| Arrêt d'urgence, puis réarmement | `LEFT` et `RIGHT` clignotent ensemble, sans lueur entre deux éclairs |

## 2. Les gardes, vérin débranché

À faire **avant** de brancher le vérin. À sa place, sur le bornier ACTUATOR, poser carte éteinte une résistance de **47 ohms, 2 W ou plus**. Brancher la carte sur une source de **3 A** : le port du PC suffit pour téléverser, mais s'il est plus faible, le mouvement est refusé ou trop doux pour l'essai. La résistance laisse passer environ 100 mA : le programme croit voir un moteur bloqué, et alimente le pont pendant une demi-seconde. Elle peut chauffer. Oscilloscope sur ACTUATOR.

Deux programmes d'essai se provoquent un défaut 0,3 seconde après le début d'un mouvement. Dans PowerShell :

```
$env:MC_EXTRA_FLAGS="-DMC_TEST_CRASH_MS=300"; python -m platformio run -e carte-v1 -t upload
$env:MC_EXTRA_FLAGS="-DMC_TEST_HANG_MS=300";  python -m platformio run -e carte-v1 -t upload
Remove-Item Env:MC_EXTRA_FLAGS;               python -m platformio run -e carte-v1 -t upload
```

| Geste | Attendu |
|---|---|
| Programme normal, un ordre `left` | Tension sur ACTUATOR pendant une demi-seconde environ, puis `stalled` |
| **Plantage volontaire** (premier programme), un ordre `left` | La tension tombe à 0 au moment du plantage, au même instant. L'ESP32 redémarre, rien ne repart : 0 V |
| **Tâche figée** (second programme), un ordre `left` | La tension tombe à 0 au plus 0,6 seconde après le blocage. L'ESP32 redémarre tout seul vers 30 secondes. 0 V tout du long |
| Bouton RESET pendant un mouvement (programme normal) | 0 V aussitôt, et au redémarrage |

Avec les programmes d'essai, l'auto-réglage part aussi 15 secondes après l'allumage : envoyer l'ordre avant, ou le laisser provoquer le défaut lui-même.

**Remettre le programme normal** (troisième ligne) avant la suite, puis éteindre la carte et retirer la résistance. Si la tension ne tombe pas à 0 dans un seul de ces cas, ne pas brancher le vérin.

## 3. Étalonner la mesure des accus

Carte éteinte, poser les accus, chacun entre 3,6 et 3,9 V. Rallumer : USB branché, interrupteur sur ON. Si `power.battery` vaut `absent`, réveiller leur protection avec l'ordre `wake_battery`. Attendre 10 secondes sans mouvement. Mesurer **VBAT** et **MID** au multimètre (noir sur GND), puis, avec ces valeurs :

```
CODE=12345678 node ordre.js MC-ST-XXXXXX '{"cmd":"calibrate","vbat":7.62,"mid":3.81}'
```

Attendu : `done`, et `power.cells` égal au multimètre à 0,02 V près. Débrancher ensuite l'USB : `source` passe à `battery`, `limit_mv` reste à 6000, et `measure_mismatch` ne doit pas apparaître. Au-delà de 8 % d'écart, le programme refuse : le défaut est sur la carte. **La charge reste interdite avant cette étape.**

**Avant la partie 4**, éteindre la carte, la monter sous la voie et câbler le vérin et le détecteur : étape 7 de **Construire le sien**, sur la page du projet, et sections 7 et 8 du manuel.

<a href="../README.md#construire-le-sien"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/construire-dark.svg"><img src="img/boutons/construire.svg" alt="Construire le sien" height="40"></picture></a>&nbsp; <a href="../hardware/manuel/Manuel_SwitchTrack_v1.0.pdf"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/manuel-dark.svg"><img src="img/boutons/manuel.svg" alt="Manuel (PDF)" height="40"></picture></a>

## 4. Le vérin

Le module est maintenant **monté et câblé**, carte sous la voie, vérin attaché à la table.

> [!WARNING]
> **L'auto-réglage peut partir seul**, au plus tôt 15 secondes après l'allumage : la table fait cinq ou six mouvements, en une demi-minute. Voie libre et doigts loin de la table **avant** de rallumer.

1. Rallumer : USB branché, puis interrupteur sur ON. Laisser l'auto-réglage aller au bout. Attendu : l'événement `actuator_tuned`, et `tune` : `done` dans `state.actuator`, avec les mesures et les seuils. S'il n'est pas parti ou s'il a échoué, le lancer : `{"cmd":"tune_actuator"}`.
2. Un ordre `left`, un ordre `right`. Si gauche et droite sont inversées : `{"cmd":"set_actuator","invert":true}`.
3. Comparer `startMa`, `peakMa`, `meanMa` et `runMs` aux chiffres simulés. Vérifier `startMa` (à 6 V) avec un ampèremètre, posé en série carte éteinte, table bloquée un court instant. Noter ces mesures : les chiffres simulés, eux, n'ont jamais été comparés à un vrai vérin.
4. Vingt courses dans chaque sens, sur USB avec accus, puis sur accus seuls. À refaire après la partie 5, sur accus pleins, puis presque vides. Attendu : toujours `ok`, `checks` à 1, `limit_mv` à 6000, `runMs` à 5 % près dans les deux cas, jamais de `shed`.
5. Carte éteinte, retirer les accus. Vingt courses sur le chargeur de 3 A, puis sur une prise USB-C de 1,5 A si vous en avez une. Attendu : `limit_mv` à 5000, puis 4000 ; une course plus lente mais complète ; aucun redémarrage ; `bus_min_mv` au-dessus de 5800. Si le vérin manque de force à 4 V (`stalled`), noter que cette carte demande des accus ou une prise de 3 A. Remettre les accus, carte éteinte.
6. Si les deux capteurs de position sont montés : `{"cmd":"set_actuator","position_sensors":true}`. Attendu : `position_sensors` suit la table (`left`, `between`, `right`) et `train_allowed` passe à `true` à chaque arrivée.
7. Provoquer chaque défaut, une fois. À chaque fois le vérin s'arrête et la position devient `unknown` :

| Geste | Attendu |
|---|---|
| Vérin débranché, carte éteinte, puis un ordre | `no_current` |
| Un fil coupé en pleine course, par un petit interrupteur posé en série carte éteinte | `wire_lost`, jamais `done` |
| Table bloquée par une cale en bois | `stalled` en moins d'une seconde |
| Arrêt d'urgence en pleine course | Arrêt immédiat |
| USB débranché en pleine course, accus bons | La table finit sa course, `source_changed` |
| Sans accus, USB débranché en pleine course | La carte s'éteint. Au retour : `supply_lost`, `position` : `unknown`, rien ne bouge |
| Avec capteurs : un capteur débranché, puis un ordre vers ce côté | `position_not_reached`, `train_allowed` : `false` |
| Avec capteurs : table poussée à la main, à l'arrêt | `position_lost` en une seconde environ |
| Auto-réglage avec un train sur le détecteur | Refusé, `train`, rien ne bouge |
| Arrêt d'urgence pendant l'auto-réglage | Arrêt immédiat, `failed`, `stopped`, réglages d'avant gardés |

## 5. La charge

Seulement après la partie 3. Au multimètre pendant tout le premier cycle.

| Geste | Attendu |
|---|---|
| Brancher l'USB, arrêt d'urgence relâché | `checking`, `testing` (essai des deux blocages), puis `charging`, LED CHARGE fixe |
| Demander un mouvement pendant la charge | La charge se coupe avant, puis reprend |
| Débrancher la sonde de température | LED CHARGE clignotante, `waiting`, `suspended`. Rebranchée, la charge repart en cinq minutes environ |
| Débrancher et rebrancher l'USB | La charge s'arrête, puis repart d'elle-même |
| Laisser finir | `full`, aucun accu au-dessus de 4,20 V au multimètre (4,25 V : débrancher tout). Avec `supervisor`, un accu était plein avant l'autre : normal |
| Laisser finir une charge à plus de 32 °C | `full`, `warm`, vers 8,0 V au total. Ce n'est pas un défaut |
| USB débranché, vider jusqu'à l'avertissement, puis jusqu'à la veille | `battery_low` vers 7,2 V, mouvements refusés vers 7,0 V, veille vers 6,6 V |
| Module en veille : appuyer sur SWITCH, puis brancher l'USB | Le bouton ne fait **rien**. Seul l'USB le réveille |

La charge s'arrête au bout de douze heures, vingt-quatre si la prise n'a donné que 0,5 A. Ce compte résiste à un câble débranché moins de dix minutes et à un redémarrage du programme. **Limite connue** : le bouton RESET et une coupure des accus le remettent à zéro. Ne pas s'en servir pour prolonger une charge qui n'en finit pas ; la limite de tension, elle, reste active dans tous les cas.

Après l'essai des deux blocages, le témoin du chargeur reste surveillé : s'il indique une charge que le programme n'a pas autorisée, l'état passe à `fault`, `interlock`. Le programme ne peut alors plus rien couper lui-même : **débrancher l'USB**.

## 6. Le reste

| Geste | Attendu |
|---|---|
| Couper l'interrupteur en pleine course | Au retour, `position` : `unknown`, rien ne bouge |
| Mise à jour à distance depuis le banc, les deux programmes compilés | Le programme de la carte v1.0 est proposé, installé, confirmé |
| La même, avec le programme de l'ESP32 nu envoyé à la main (`update`) | `failed`, `board` : le module garde son programme |

Garder ces mesures avec la fiche de la carte. Pour les comparer au modèle qui a donné les seuils de départ :

<a href="verin-simulation.md#comparer-avec-votre-vérin"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/verin-dark.svg"><img src="img/boutons/verin.svg" alt="Le vérin simulé" height="40"></picture></a>

<a href="../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/projet-dark.svg"><img src="img/boutons/projet.svg" alt="Page du projet" height="40"></picture></a>&nbsp; <a href="#premiers-essais-du-programme-sur-la-carte-v10"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/haut-dark.svg"><img src="img/boutons/haut.svg" alt="Haut de page" height="40"></picture></a>
