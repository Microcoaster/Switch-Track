<div align="center">

<p>
  <img src="docs/langues/fr-on.png" alt="Français, page affichée" width="150" />
  <a href="README.en.md"><img src="docs/langues/en-off.png" alt="Read this page in English" width="150" /></a>
</p>

<p><img src="docs/banniere.png?v=6" alt="MicroCoaster Switch Track : le module d'aiguillage, sa carte, sa maquette 3D et son firmware. ESP32, USB-C, deux accus 18650, quatre couches, 189 composants, matériel libre, version 1.0." width="100%"></p>

[Le module](#module) · [Comment il bascule](#principe) · [La maquette 3D](#maquette) · [La carte](#carte) · [Prises et broches](#broches)<br>[Le firmware](#firmware) · [Essayer sur un PC](#essayer) · [Fichiers](#fichiers) · [Méthode et licences](#methode)

</div>

<a id="module"></a>
<img src="docs/sections/s01.png?v=2" alt="01 Le module" width="100%">

Switch Track est l'aiguillage motorisé de MicroCoaster, un circuit de montagnes russes miniatures. Un vérin électrique fait glisser une portion de voie sur le côté, et le train prend la voie choisie : la voie directe, ou la voie déviée.

Ce dépôt contient le module entier. Ses parties n'en sont pas au même point :

| Partie | Aujourd'hui | Ce qui manque |
|---|---|---|
| [**Maquette&nbsp;3D**](#maquette) | Faite, avec les vraies pièces du kit. | Imprimer et monter le support de la carte et le câblage. |
| [**Carte&nbsp;v1.0**](#carte) | Conçue et relue, fichiers de fabrication prêts. | **Jamais fabriquée**, donc jamais mise sous tension. |
| [**Firmware**](#firmware) | Tourne sur un ESP32 nu, avec un vérin simulé. | **Toute la partie propre à la carte** : vérin, accus, charge, LED, boutons. |
| [**Outils&nbsp;PC**](#essayer) | Un banc d'essai et des pages pour conduire le module. | Une liaison chiffrée, avant tout usage hors de la maison. |

<p><img src="docs/schemas/module-3d.jpg?v=2" alt="Le module d'aiguillage vu de trois quarts : la table et ses deux voies, la passerelle derrière, le vérin à gauche, et la carte sous la voie avec ses accus." width="100%"></p>

| | Le module en chiffres |
|---|---|
| **Mouvement** | Un vérin 6 V à deux fils, qui s'arrête seul sur ses butées. 1,1 A au plus. |
| **Commande** | Par Wi-Fi, par le bouton `SWITCH` de la carte, ou par deux boutons déportés. Les boutons de la carte attendent son firmware. |
| **Détection** | Un détecteur de train à la sortie de l'aiguillage. Un second est possible, pour connaître le sens ou la sortie du train. |
| **Énergie** | L'USB-C, ou deux accus 18650 rechargés sur la carte. |
| **Carte** | ESP32, 100 × 60 mm, quatre couches, 189 composants. |
| **Licence** | Matériel libre, CERN-OHL-S v2. |

<a id="principe"></a>
<img src="docs/sections/s02.png?v=2" alt="02 Comment il bascule" width="100%">

La table porte deux morceaux de voie, un droit et un courbe. Le vérin la pousse ou la tire, et l'un des deux se retrouve en face des rails.

<p><img src="docs/schemas/vue-table.jpg" alt="La table vue de dessus dans ses deux positions. À gauche, position LEFT : la voie droite est en face des rails. À droite, position RIGHT : la table a glissé et la voie courbe relie la voie déviée." width="100%"></p>

À gauche, la position `LEFT` : la voie directe est ouverte. À droite, la position `RIGHT` : la table a glissé, et le train part sur la voie déviée.

Le module a deux modes. En manuel, il change de voie sur ordre, puis rend compte. En automatique, il compte les passages du train et change de voie tout seul. Dans les deux cas, il refuse de bouger quand un train est sur l'aiguillage.

L'animation suit un cycle complet. Le train passe et s'arrête, la table glisse, il recule jusque dans le spike, la voie verticale, puis repart en avant.

<p align="center"><img src="docs/schemas/cycle.webp" alt="Animation 3D d'un cycle complet de l'aiguillage. En haut, le circuit entier : le train traverse l'aiguillage, la table glisse, le train monte en arrière dans le spike, une voie verticale, puis redescend. En bas, trois plans rapprochés du même instant : la table, la carte et ses LED, le spike." width="91%"></p>

<sub>L'animation date d'une version précédente de la maquette : la carte et ses fils y sont placés autrement que dans les autres vues.</sub>

Le vérin a ses propres butées : arrivé au bout, il se coupe tout seul. La carte n'a donc pas besoin de capteur de position. Elle mesure le courant du vérin, et quand il retombe, la table est arrivée.

<p><img src="docs/schemas/mouvement.png?v=2" alt="Figure 1. Le courant du vérin pendant un changement de voie, allure attendue, pas encore mesurée. Ordre reçu ; le pont se réveille et alimente le vérin ; la voie glisse ; fin de course, moins de 50 mA pendant 50 ms ; repos, LEFT ou RIGHT reste allumée. Limite : 1,1 A." width="100%"></p>

C'est le fonctionnement prévu pour la carte. Le firmware actuel ne pilote pas encore de vérin, et cette courbe sera mesurée sur la première carte fabriquée.

<a id="maquette"></a>
<img src="docs/sections/s03.png?v=2" alt="03 La maquette 3D" width="100%">

Le module est modélisé avec les vraies pièces MicroCoaster : les rails, les pieds et leurs joints, les plaques de sol, le train, le bloc d'aiguillage et son vérin. La carte v1.0 y est posée telle qu'elle a été conçue, composant par composant.

Ouvert étage par étage, il montre ce qui tient quoi :

<p><img src="docs/schemas/vue-ouvert.jpg" alt="Trois vues de la maquette. À gauche, le module ouvert étage par étage : la passerelle, la table et ses deux voies, le châssis et le vérin, la carte et son support, le socle et ses pieds. À droite, la carte sur son support sous la voie, avec les fils du vérin et du détecteur, puis le module vu de dessous avec ses deux accus 18650." width="100%"></p>

- **La carte** est logée sous la voie. Son support pend au châssis par trois pattes vissées. Quatre vis tiennent la carte, et les deux accus sont dessous.
- **Le vérin** a deux fils, un rouge et un noir. Ils font une boucle souple derrière la carte, jusqu'au bornier `ACTUATOR`.
- **Le détecteur** est encastré dans le fond de la voie, entre les deux rails, à la sortie de l'aiguillage. Ses trois fils descendent derrière la carte, jusqu'au bornier `SENSOR 1`.

En place sur le circuit, puis de près, le vérin et le détecteur avec leurs fils :

<p><img src="docs/schemas/plans-3d.jpg?v=2" alt="Quatre vues de la maquette : le train sur l'aiguillage, vers la voie déviée ; le circuit entier, avec le train dans le spike ; le vérin et ses deux fils, rouge et noir, jusqu'au bornier ACTUATOR ; le détecteur au fond de la voie et ses trois fils jusqu'au bornier SENSOR 1." width="100%"></p>

> [!NOTE]
> Le support, le câblage et la place du détecteur sont une proposition : ils n'ont pas encore été imprimés ni montés sur un vrai module.

<a id="carte"></a>
<img src="docs/sections/s04.png?v=2" alt="04 La carte électronique" width="100%">

Une seule carte fait tout. Elle alimente le vérin, recharge et protège les accus, lit les détecteurs et les boutons, et porte l'ESP32, le microcontrôleur qui exécute le programme.

<p><img src="docs/schemas/carte-face.jpg" alt="La carte Switch Track en 3D, vue de trois quarts : l'ESP32 et son antenne à gauche, les prises sur le bord arrière, les LED, l'interrupteur et le bouton SWITCH sur le bord avant." width="100%"></p>

Les prises sont toutes sur un bord. Les LED, l'interrupteur et le bouton `SWITCH` sont sur le bord opposé. Entre les deux, chaque fonction a sa zone, encadrée et nommée sur la carte :

<p><img src="docs/schemas/reperes.png?v=2" alt="Figure 2. La carte vue de dessus. En haut, les prises : USB-C, BUTTONS, SENSOR 1, SENSOR 2 en réserve, ACTUATOR. À gauche : chargeur, liaison USB, ESP32, protection d'entrée, protection des accus, alimentation 3,3 V. À droite : pont en H, condensateur de 470 µF, équilibreurs, trous de fixation. En bas : sept LED, choix de la source, interrupteur, boutons BOOT et RESET, bouton SWITCH." width="100%"></p>

<details>
<summary><b>Les puces principales, avec leur repère sur le schéma</b></summary>

<br>

| Repère | Puce | Son rôle |
|---|---|---|
| U1 | ESP32-WROOM-32E | Exécute le programme. Wi-Fi et Bluetooth. |
| U10 | DRV8876 | Pont en H : alimente le vérin dans les deux sens et mesure son courant. |
| U101 | BQ25886 | Recharge les deux accus depuis l'USB. |
| U3 | TPS2121 | Choisit entre l'USB et les accus. |
| U4 | TPS62130 | Fabrique le 3,3 V. |
| U7 | TPS2595 | Coupure électronique à 2 A, côté accus. |
| U20 | HY2120 | Coupe les accus en cas de surcharge, de décharge profonde ou de court-circuit. |
| U102, U103 | HY2213 | Équilibrent les deux accus. |
| U9 | CP2102N | Relie le port USB à l'ESP32, pour le programmer. |

</details>

### Les prises

Chaque prise est agrandie ci-dessous, avec le rôle de chaque broche. Les lettres sont celles gravées sur la carte. Ce qu'il faut brancher est détaillé [plus bas](#broches).

<p><img src="docs/schemas/ports.png" alt="Figure 3. Les prises, broche par broche, de gauche à droite sur la carte. USB-C : 5 V, chargeur 2 A conseillé. BUTTONS : B, A, 3V, G. SENSOR 1 et SENSOR 2 : S, 3V, G ; 0 V sur S veut dire train détecté. ACTUATOR : OUT2 et OUT1, vérin 6 V, 1,1 A au plus, sans polarité imposée. Accus : deux 18650 sans protection intégrée, BT1 le + du côté de l'antenne, BT2 le + à l'opposé. Les trois sorties 3V donnent environ 2,9 V et se partagent 60 mA." width="100%"></p>

### Les dimensions

Les deux accus 18650 sont sous la carte, dans des logements soudés. Ce sont eux qui font l'épaisseur de l'ensemble.

<p><img src="docs/schemas/carte-accus.jpg" alt="Le dessous de la carte : deux accus 18650 côte à côte dans leurs logements, montés en sens opposés." width="100%"></p>

<p><img src="docs/schemas/cotes.png?v=2" alt="Figure 4. Encombrement : carte de 100 × 60 mm, 1,6 mm d'épaisseur, antenne qui dépasse de 6 mm, quatre trous de 3,2 mm à 92 × 53 mm d'entraxe. Environ 10 mm au-dessus, 20 mm dessous avec les accus, 32 mm en tout." width="100%"></p>

Pour dessiner un boîtier, compter 32 mm de haut et laisser la place de l'antenne, qui dépasse du bord. Les hauteurs viennent du modèle 3D : à vérifier sur la première carte.

### Les quatre couches

La carte est un empilement de quatre feuilles de cuivre, 1,6 mm d'épaisseur en tout. La voici ouverte, avec le vrai cuivre de chaque couche.

<p><img src="docs/schemas/couches.png?v=2" alt="Figure 5. La carte ouverte, de haut en bas : 189 composants, dont 4 sous la carte ; couche 1, 75 % de cuivre ; couche 2, 93 %, plan de masse ; couche 3, 8 %, signaux ; couche 4, 86 % ; les deux accus 18650." width="100%"></p>

Les pistes qui portent le courant du vérin et des accus font 1 mm de large. Le reste est fin : 0,15 mm au plus serré. En tout, 653 traversées relient les couches entre elles.

### L'énergie

Deux sources, l'USB-C et les accus. Un sélecteur passe de l'une à l'autre tout seul : si on débranche le câble, la carte continue sur ses accus.

<p><img src="docs/schemas/energie.png?v=2" alt="Figure 6. Le chemin de l'énergie. L'USB-C alimente le chargeur BQ25886 et le sélecteur TPS2121. Le chargeur charge les deux accus à travers les protections ; les accus se déchargent par le même chemin, puis passent la coupure à 2 A et le sélecteur. Le BUS alimente le pont en H et le vérin, et l'alimentation 3,3 V. L'ESP32 autorise la charge par IO17 et IO2." width="100%"></p>

Entre les accus et le reste de la carte, cinq protections. Aucune ne dépend du firmware :

- **Surcharge, décharge profonde, court-circuit** : le HY2120 coupe le fil négatif des accus.
- **Équilibrage** : un HY2213 par accu dérive le courant au-dessus de 4,20 V.
- **Accu monté à l'envers** : la liaison ne se ferme que si chaque accu est dans le bon sens.
- **Température** : une sonde entre les deux logements réduit puis suspend la charge.
- **Surintensité** : un fusible 5 A, un fusible réarmable, puis une coupure électronique à 2 A.

### La charge

Charger deux accus lithium en série sans les surveiller est dangereux. La carte part donc du principe inverse : **par défaut, elle ne charge pas**. Il faut deux autorisations distinctes, données par un programme en marche qui mesure chaque accu.

<p><img src="docs/schemas/charge.png?v=2" alt="Figure 7. La charge n'est permise que si IO17 et IO2 sont tous les deux à 1 ; dans les trois autres cas elle est bloquée, suspendue ou arrêtée. Tension de chaque accu : pas de charge normale sous 3,00 V, arrêt à 4,20 V, reprise sous 4,15 V, douze heures au plus." width="100%"></p>

Brancher le câble ne suffit donc pas : l'interrupteur doit être sur `ON`, et le programme doit tourner. Ces règles sont un point de départ : elles seront revues et essayées sur la vraie carte, avec son firmware.

<a id="broches"></a>
<img src="docs/sections/s05.png?v=2" alt="05 Prises et broches" width="100%">

Voici le bord des prises, vu de face, comme au moment de brancher un câble. L'ordre est donc inversé par rapport à la vue de dessus.

<p><img src="docs/schemas/carte-prises.jpg" alt="Le bord des prises vu de face, de gauche à droite : ACTUATOR, SENSOR 2, SENSOR 1, BUTTONS, USB-C." width="100%"></p>

### Que brancher

Les broches sont données de gauche à droite, carte vue de dessus, prises vers le haut.

| Prise | Broches | À brancher |
|---|---|---|
| **USB-C** | prise standard | Un chargeur USB de 5 V, 2 A conseillés, ou un ordinateur. |
| **`BUTTONS`** | `B` `A` `3V` `G` | Un bouton entre `A` et `G`, un autre entre `B` et `G`. Prise JST XH. |
| **`SENSOR 1`** | `S` `3V` `G` | Le détecteur de train. Bornier à vis. |
| **`SENSOR 2`** | `S` `3V` `G` | Un second détecteur, facultatif. Bornier à vis. |
| **`ACTUATOR`** | `OUT2` `OUT1` | Les deux fils du vérin 6 V, 1,1 A au plus. Bornier à vis. |

Le vérin n'a ni plus ni moins : la carte inverse le courant pour changer de sens. Si la gauche et la droite sont échangées, il suffit de croiser les deux fils.

**Le détecteur** peut être de deux types :

| Broche | Contact à lame (ILS) | Capteur à effet Hall |
|---|---|---|
| `S` | un fil | sortie |
| `3V` | rien | alimentation |
| `G` | l'autre fil | masse |

Un capteur Hall doit accepter 2,7 V et avoir une sortie à collecteur ouvert. Les modèles 5 V courants, `3144` ou `KY-003`, ne marchent pas ici.

**Les deux accus** se montent tête-bêche :

| Logement | Côté antenne | Côté opposé |
|---|---|---|
| `BT1`, côté prises | **+** | **−** |
| `BT2`, côté LED | **−** | **+** |

Deux 18650 du même modèle, sans protection intégrée, chacun à plus de 3,0 V quand on les insère.

> [!IMPORTANT]
> Les trois bornes `3V` partagent la même sortie : environ 2,9 V, 60 mA au total. Elle alimente les capteurs, rien d'autre. Le vérin ne se branche que sur `ACTUATOR`.

### Les LED et les boutons

Sept LED, sur le bord opposé aux prises, de gauche à droite :

| Gravé | Couleur | Allumée | Clignote |
|---|---|---|---|
| `POWER` | blanche | la carte est alimentée | |
| `CHARGE` | rouge | charge en cours | charge non autorisée, ou défaut |
| `WIFI` | verte | relié au serveur | lent : attend ses réglages<br>vite : Wi-Fi ou serveur absent |
| `TRAIN` | blanche | train détecté | |
| `ERR` | rouge | défaut des accus ou du vérin | |
| `LEFT` | verte | voie directe ouverte | la table y va |
| `RIGHT` | jaune | voie déviée ouverte | la table y va |

`LEFT` et `RIGHT` qui clignotent ensemble : arrêt d'urgence. Toutes les deux éteintes : position inconnue.

`POWER` et `CHARGE` ne dépendent pas du programme. Les cinq autres montrent ce qui est prévu, car le firmware ne connaît pas encore cette carte. Le clignotement de `CHARGE` reste à confirmer sur la première carte.

| Gravé | Effet |
|---|---|
| `OFF`&nbsp;/&nbsp;`ON` | Allume ou éteint la carte. Sur `OFF`, pas de charge et pas de programmation. |
| `SWITCH` | Change de voie. Attend le firmware de la carte. |
| `RESET` | Redémarre l'ESP32. |
| `BOOT` | Tenu pendant un redémarrage : mode programmation. Inutile en temps normal, le port USB le fait tout seul. |

### Le brochage de l'ESP32

Chaque broche utilisée porte son numéro GPIO, son nom et son rôle. La couleur donne la famille, la flèche donne le sens.

<p><img src="docs/schemas/brochage.png" alt="Figure 8. Le module ESP32-WROOM-32E vu de dessus, antenne en haut, avec ses 38 broches. Chaque broche utilisée porte son numéro GPIO, son nom et son rôle, dans la couleur de sa famille : vérin en bleu, accus et énergie en jaune pâle, boutons et détecteurs en bleu-vert, LED en blanc, programmation en rose. Les broches réservées sont en gris : les masses, le 3,3 V, IO12 laissée libre et IO6 à IO11, prises par la mémoire du module. Une flèche donne le sens de chaque broche, un losange signale celles que l'ESP32 lit à la mise sous tension : 0, 2, 5, 12 et 15." width="100%"></p>

Les noms sont ceux du [programme d'essai](hardware/tests/SwitchTrack_test/) de la carte. « 0 » veut dire 0 V, « 1 » veut dire 3,3 V.

<details>
<summary><b>Le vérin, les accus et l'alimentation</b></summary>

<br>

**Le vérin**

| GPIO | Nom | Sens | Actif à | Rôle |
|---|---|---|---|---|
| 25 | `IN1` | sortie | PWM | vérin dans un sens |
| 26 | `IN2` | sortie | PWM | vérin dans l'autre sens |
| 27 | `NSLEEP` | sortie | 1 | réveille le pont en H |
| 34 | `N_FAULT` | entrée | 0 | défaut signalé par le pont |
| 36 | `I_SENSE` | entrée | mesure | courant du vérin |

Une résistance tient `NSLEEP` à 0 : sans programme, le vérin ne bouge pas. Sur accus, la PWM doit limiter le vérin à 6 V en moyenne.

**La charge et la mesure des accus**

| GPIO | Nom | Sens | Actif à | Rôle |
|---|---|---|---|---|
| 17 | `CHG_EN` | sortie | 1 | première autorisation de charge |
| 2 | `CHG_EN2` | sortie | 1 | seconde autorisation de charge |
| 21 | `CHG_STAT` | entrée | 0 | charge en cours |
| 39 | `VBAT_SENSE` | entrée | mesure | tension des deux accus |
| 32 | `CELL_SENSE` | entrée | mesure | tension de l'accu du bas (`BT2`) |

Des résistances tiennent les deux autorisations à 0 au démarrage.

**L'état de l'alimentation**

| GPIO | Nom | Sens | Actif à | Rôle |
|---|---|---|---|---|
| 35 | `MUX_ST` | entrée | 1 | 1 = sur USB, 0 = sur accus |
| 16 | `EFUSE_FLT` | entrée | 0 | la coupure électronique a sauté |

**Des mesures aux volts et aux ampères**

| Grandeur | Calcul | Exemple |
|---|---|---|
| Les deux accus | V(IO39) × 5,545 | 1,40 V → 7,76 V |
| Accu du bas | V(IO32) × 2 | 1,90 V → 3,80 V |
| Accu du haut | total − accu du bas | 7,76 − 3,80 = 3,96 V |
| Courant du vérin | V(IO36) ÷ 2,2 | 1,10 V → 0,50 A |

Ces trois broches sont sur le convertisseur ADC1 : elles restent utilisables avec le Wi-Fi allumé, ce qui n'est pas le cas de l'ADC2. La tension des accus se lit charge arrêtée et vérin à l'arrêt. Chaque carte doit être étalonnée une fois au multimètre : sans cela, l'erreur peut atteindre 0,3 V sur l'accu du haut.

</details>

<details>
<summary><b>Les boutons, les détecteurs, les LED et la programmation</b></summary>

<br>

**Les boutons**

| GPIO | Nom | Sens | Actif à | Rôle |
|---|---|---|---|---|
| 4 | `BTN_TOGGLE` | entrée | 0 | bouton `SWITCH` de la carte |
| 18 | `BTN_A` | entrée | 0 | borne `A` de `BUTTONS` |
| 19 | `BTN_B` | entrée | 0 | borne `B` de `BUTTONS` |

**Les détecteurs**

| GPIO | Nom | Sens | Actif à | Rôle |
|---|---|---|---|---|
| 14 | `DET1` | entrée | 0 | borne `S` de `SENSOR 1` |
| 5 | `DET2` | entrée | 0 | borne `S` de `SENSOR 2` |

Chaque entrée a déjà sa résistance vers 3,3 V et son filtre sur la carte. Un fil de détecteur supporte jusqu'à 8,4 V par erreur.

**Les LED**

| GPIO | Nom | Sens | Actif à | Rôle |
|---|---|---|---|---|
| 22 | `LED_WIFI` | sortie | 0 | verte |
| 23 | `LED_TRAIN` | sortie | 0 | blanche |
| 15 | `LED_ERR` | sortie | 0 | rouge |
| 13 | `LED_LEFT` | sortie | 0 | verte |
| 33 | `LED_RIGHT` | sortie | 0 | jaune |

Logique inversée : 0 allume, 1 éteint. Sur le schéma, `LED_LEFT` s'appelle `LED_A` et `LED_RIGHT` s'appelle `LED_B`.

**La programmation**

| Broche | Nom | Sens | Actif à | Rôle |
|---|---|---|---|---|
| 1 | `TXD` | sortie | | envoie vers le port USB |
| 3 | `RXD` | entrée | | reçoit du port USB |
| 0 | `BOOT` | entrée | 0 | bouton `BOOT` |
| `EN` | `EN` | entrée | 0 | bouton `RESET` |

</details>

<details>
<summary><b>Les broches lues au démarrage, et celles à ne pas utiliser</b></summary>

<br>

L'ESP32 regarde cinq broches à la mise sous tension pour choisir comment il démarre. La carte leur donne le bon niveau.

| GPIO | Niveau au démarrage | Imposé par |
|---|---|---|
| 0 | 1 : démarrage normal | résistance de 10 kΩ vers 3,3 V |
| 2 | 0 : charge bloquée | résistance de 100 kΩ vers la masse |
| 5 | 1, ou 0 si `SENSOR 2` voit un train | résistance de 47 kΩ vers 3,3 V |
| 12 | 0 : mémoire en 3,3 V | l'ESP32 lui-même, broche laissée libre |
| 15 | 1 : LED `ERR` éteinte | la LED et sa résistance, vers 3,3 V |

Les broches à ne pas utiliser :

| GPIO | Pourquoi |
|---|---|
| 6 à 11 | prises par la mémoire du module |
| 12 | à 1 au démarrage, elle empêche l'ESP32 de démarrer |
| 34, 35, 36, 39 | entrées seulement : jamais de sortie, pas de résistance interne |
| 16 et 17 | jamais `Serial2` ni PSRAM, qui s'en servent d'office |
| 2 | jamais `LED_BUILTIN` : ici, c'est une autorisation de charge |

</details>

<a id="firmware"></a>
<img src="docs/sections/s06.png?v=2" alt="06 Le firmware" width="100%">

Le programme en est à la version `1.0.0-dev.12`. Il tourne sur un ESP32 nu, une simple carte de développement. Tout ce qui ne dépend pas de la carte v1.0 est écrit.

> [!WARNING]
> Ne pas téléverser ce programme sur la carte v1.0. Il allume des voyants sur les broches 2, 26 et 27. Sur la carte, ces broches servent à la charge des accus et au vérin. L'ancien programme (version 2.0.0), retiré de ce dépôt, ne lui convient pas non plus.

| | Ce que cela couvre |
|---|---|
| **Tourne sur un ESP32 nu** | Wi-Fi et ordres, comptage des trains, mode automatique, second détecteur, arrêt d'urgence, mise en route par Bluetooth, mise à jour à distance. |
| **Simulé** | Le mouvement de la table : 1,2 seconde, toujours réussi. |
| **Pas encore écrit** | Tout ce qui touche la carte : le vérin et sa fin de course, les accus et la charge, les LED, les boutons `SWITCH`, A et B. |
| **Jamais essayé** | Un vrai train, un vrai détecteur, la carte v1.0. |

La logique de circuit passe 355 vérifications sur PC. Le programme en passe 140 sur un ESP32 nu. Le détail de ce qui est essayé, et de ce qui ne l'est pas, est dans [`docs/essais.md`](docs/essais.md).

### Ce qu'il fait

- **Changer de voie.** Sur un ordre reçu par le réseau, ou par un appui sur le bouton `BOOT` de l'ESP32. Le bouton marche aussi sans Wi-Fi.
- **Compter les trains.** Un détecteur voit passer l'aimant du train. La table reste verrouillée le temps que le train dégage.
- **Enchaîner tout seul.** En mode automatique, il change de voie derrière le train, puis remet la table en place.
- **S'arrêter.** L'arrêt d'urgence coupe le mouvement et bloque la table jusqu'au réarmement, même après une coupure de courant.
- **Se mettre à jour.** Le nouveau programme arrive par Wi-Fi. S'il n'arrive pas à se relier au serveur, le module reprend l'ancien.

Le mode automatique se règle avec deux nombres : les passages avant le changement de voie, et les passages après.

| Situation | Avant | Après | Ce qui se passe |
|---|:---:|:---:|---|
| **Passage puis marche arrière** | 1 | 1 | Le train passe et s'arrête plus loin. La table change derrière lui. Il revient par l'autre voie. |
| **Spike derrière le train** | 1 | 2 | La table change derrière le train. Il recule dans le spike, puis repart en avant. |
| **Va-et-vient puis sortie** | 2 à 9 | 1 | Le train passe plusieurs fois sur la même voie, puis la table lui ouvre la sortie. |
| **Alternance** | 1 | 0 | La table change de voie après chaque train. |

### Ses règles

- **Il refuse un ordre de voie** si un train est sur l'aiguillage, si la table bouge déjà, pendant une séquence, pendant une mise à jour, ou si l'arrêt d'urgence est enclenché. Sa réponse dit pourquoi.
- **Rien ne repart au réarmement.** Le premier passage après un arrêt d'urgence est compté, mais ne lance pas de séquence.
- **Un train qui ne revient pas** ne bloque pas le module : la séquence est abandonnée après un délai réglable.
- **Courant coupé pendant un mouvement** : au retour, la position est donnée comme inconnue. Aucune séquence ne part avant un nouvel ordre.
- **Il ne voit qu'un aimant qui passe**, pas un train arrêté. Un passage manqué, il ne peut pas le savoir.

> [!IMPORTANT]
> Un arrêt d'urgence envoyé par le réseau peut se perdre, si le Wi-Fi tombe par exemple. Il ne doit jamais être le seul moyen d'arrêter le module.

<details>
<summary><b>Le second détecteur, le bouton et les broches de l'ESP32 nu</b></summary>

<br>

Le détecteur 1 fait partie du module. Le second est facultatif, et son rôle dépend de l'endroit où on le pose :

| Réglage | Où il est posé | Ce qu'il apporte |
|---|---|---|
| `off` | Pas de second détecteur | Le module compte les passages, sans connaître leur sens. |
| `zone` | De l'autre côté de la table | Le module sait quand le train entre et quand il est sorti. |
| `direction` | Sur la même voie que le premier, juste à côté | Le sens du passage. |
| `release` | Loin sur le circuit | Le train est parti pour de bon : la table peut revenir. |

Le bouton `BOOT` :

| Appui | Effet |
|---|---|
| Court | Change de voie. |
| 2 à 5 s | Réarme après un arrêt d'urgence. Sinon, déclare la voie libre. |
| 5 à 10 s | Rallume le Bluetooth 2 minutes, pour changer de Wi-Fi. |
| 10 s | Efface les réglages. Le code du module est gardé. |

Les broches, sur un ESP32 nu seulement :

| Broche | Rôle |
|---|---|
| `IO0` | Bouton `BOOT` |
| `IO2` | LED bleue. Clignote lentement : attend ses réglages. Clignote vite : Wi-Fi ou serveur absent. Fixe : relié. |
| `IO14` | Détecteur 1, actif quand il est relié à la masse |
| `IO5` | Détecteur 2, actif quand il est relié à la masse |
| `IO26`, `IO27` | Voyants `LEFT` et `RIGHT`, facultatifs |

</details>

<details>
<summary><b>Ce que la carte v1.0 imposera au programme</b></summary>

<br>

Six règles viennent directement de son électronique. Elles ne sont pas encore dans le programme.

| | Règle |
|---|---|
| **Au démarrage** | Les deux autorisations de charge à 0 avant toute autre chose, et le chien de garde activé. |
| **Charger** | Seulement si chaque accu est à 3,00 V ou plus. Arrêt à 4,20 V au repos, reprise sous 4,15 V, douze heures au plus. |
| **Bouger** | Le pont n'est réveillé que pendant un mouvement, et le vérin reçoit 6 V en moyenne au plus. |
| **Fin de course** | Courant du vérin sous 50 mA pendant 50 ms, avec une durée maximale par mouvement. |
| **Sur accus** | Aucun mouvement sous 7,0 V au total. |
| **Défaut** | Arrêt immédiat et signalement si le pont ou la coupure électronique se plaint. |

</details>

### Comment il communique

Le module se connecte en Wi-Fi à un serveur de messages MQTT. Chaque message est un petit texte JSON, rangé sous un sujet. Tous les sujets d'un module commencent par `mc/v1/` et son identifiant, par exemple `mc/v1/MC-ST-A1B2C3/`.

| Sujet | Sens | Contenu |
|---|---|---|
| `status` | module → serveur | Le module est là, son type, sa version. |
| `state` | module → serveur | Son état complet, à chaque changement et toutes les 30 secondes. |
| `config` | module → serveur | Ses réglages. |
| `event` | module → serveur | Un fait : un train est passé, une séquence a commencé. |
| `cmd` | serveur → module | Un ordre. |
| `ack` | module → serveur | La réponse à un ordre. |

Un ordre porte un numéro :

```json
{"id": "a41", "cmd": "set_position", "position": "right"}
```

Le module répond deux fois : quand il commence, puis quand il a fini.

```json
{"id": "a41", "status": "accepted", "position": "left"}
{"id": "a41", "status": "done", "position": "right"}
```

<details>
<summary><b>L'état complet et la liste des ordres</b></summary>

<br>

Un message `state` :

```json
{
  "position": "left",
  "moving": false,
  "train": false,
  "trainCount": 12,
  "lock": "none",
  "rssi": -58,
  "uptime": 3605
}
```

| Ordre | Effet |
|---|---|
| `set_position` | Change de voie : `left`, `right` ou `toggle`. |
| `get_state` | Renvoie l'état. |
| `set_config` | Change les réglages : mode, passages, second détecteur, délais. |
| `stop` | Arrêt d'urgence. Accepté à tout moment. |
| `release_stop` | Réarme après un arrêt d'urgence. |
| `reset_sequence` | Déclare la voie libre : abandonne la séquence et oublie le train. |
| `update` | Installe un nouveau programme. |
| `set_wifi` | Change de Wi-Fi. Demande le code du module. |
| `forget` | Efface les réglages. Demande le code du module. |
| `restart` | Redémarre le module. |

</details>

Tous les champs, les raisons de refus et les limites de chaque réglage sont dans [`docs/protocole.md`](docs/protocole.md).

La liaison n'est pas encore chiffrée : le code du module et le mot de passe du Wi-Fi y passent en clair. À n'utiliser que sur le réseau de la maison.

<a id="essayer"></a>
<img src="docs/sections/s07.png?v=2" alt="07 Essayer sur un PC" width="100%">

Le module s'essaie sur un PC, sans carte et même sans ESP32. Un petit serveur, le banc d'essai, remplace le vrai serveur. Il faut [Node.js](https://nodejs.org) 22.19 ou plus récent.

```bash
cd tools/banc
npm ci --ignore-scripts    # une seule fois
npm start
```

Dans une seconde fenêtre, toujours dans `tools/banc`, un faux module remplace l'ESP32 :

```bash
npm run faux-module
```

Il apparaît sous le numéro `MC-ST-FA0001`. Un train y passe toutes les 20 secondes, et il reste toujours en manuel.

Le même serveur donne trois pages, à l'adresse `http://localhost:8080` :

| Page | Adresse | À quoi elle sert |
|---|---|---|
| **Le banc d'essai** | `/` | Voir les messages en direct, envoyer des ordres, ajouter un module, le mettre à jour. |
| **Le poste de conduite** | `/poste/` | Conduire le circuit. Ce qui demande un geste vient en premier. |
| **Le pupitre 3D** | `/pupitre/` | Un module vu de dessus, en 3D : la table coulisse en direct. |

Les modèles du pupitre 3D sont trop lourds pour ce dépôt : sans eux, il montre une image fixe. Le reste est dans le [guide du banc](tools/banc/README.md).

### Le poste de conduite

Chaque module y a son boîtier, comme sur un vrai pupitre. La page `/poste/boitiers.html` les montre tous :

<p align="center"><img src="docs/schemas/poste-liste.png" alt="Le poste de conduite, page des boîtiers, en démonstration : dix modules fictifs, Switch 1 à Switch 10. Chaque boîtier montre l'aiguillage vu de dessus et deux voyants, LEFT et RIGHT, dont un seul est allumé." width="91%"></p>

Un clic ouvre le boîtier d'un module. `LEFT` et `RIGHT` choisissent la voie, `MODE` passe de manuel à automatique. `VOIE LIBRE`, maintenu une seconde, dit au module que le train est parti. Le gros bouton rouge est l'arrêt d'urgence.

<p align="center"><img src="docs/schemas/poste-boitier.png" alt="Le boîtier d'un module fictif, Switch 2. À gauche, une fenêtre montre l'aiguillage vu de dessus, table sur la voie directe, avec l'afficheur « Prêt ». À droite, les commandes : LEFT allumé en vert, RIGHT éteint, le sélecteur MODE sur MANU, VOIE LIBRE et l'arrêt d'urgence. Sur le bord droit, le loquet de la porte." width="91%"></p>

Le loquet, à droite, ouvre la porte sur les réglages : le mode automatique, le second détecteur, le nom, le Wi-Fi et la mise à jour. Son dessin est encore en cours de finition.

Pour voir ces pages sans aucun module, lancer le banc et ouvrir `http://localhost:8080/poste/boitiers.html?demo=1`. Les dix modules sont inventés, et aucun ordre ne part.

### Avec un ESP32

Il faut [PlatformIO](https://platformio.org). À la racine du dépôt, `pio run -t upload` installe le programme sur l'ESP32. La mise en route se fait ensuite en Bluetooth, depuis un PC avec Chrome ou Edge :

1. Ouvrir la page du banc d'essai et choisir **Ajouter un module**.
2. Choisir le module dans la liste. Il s'appelle `Switch Track`, suivi de la fin de son identifiant.
3. Taper son code à huit chiffres. Le module le tire au hasard à son premier démarrage. Pour l'instant, il se lit sur le port série : `pio device monitor`.
4. Choisir son Wi-Fi et donner le mot de passe.
5. Le module se relie. Sa LED bleue reste allumée, et le Bluetooth s'éteint tout seul.

Sans Bluetooth, sur un iPhone par exemple, un module qui n'a pas encore de Wi-Fi crée son propre réseau, avec une page de réglage.

<a id="fichiers"></a>
<img src="docs/sections/s08.png" alt="08 Fichiers et mise en service" width="100%">

Tout ce qu'il faut pour comprendre la carte, la modifier ou la faire fabriquer est dans [`hardware/`](hardware/).

- **Le manuel** : [`Manuel_SwitchTrack_v1.0.pdf`](hardware/Manuel_SwitchTrack_v1.0.pdf), et sa version anglaise [`Manual_SwitchTrack_v1.0_EN.pdf`](hardware/Manual_SwitchTrack_v1.0_EN.pdf).
- **Le schéma** : [`Schema_SwitchTrack_v1.0.pdf`](hardware/schema/Schema_SwitchTrack_v1.0.pdf), deux pages, la carte puis les accus et leur chargeur.
- **La fabrication** : dans [`fabrication_v1/`](hardware/fabrication_v1/), les Gerber, la nomenclature avec les numéros LCSC, le fichier de placement, la liste des liaisons et le plan de la carte.
- **Le projet** : [`MicroCoaster-SwitchTrack.eprj2`](hardware/easyeda/MicroCoaster-SwitchTrack.eprj2), à ouvrir avec EasyEDA Pro.
- **La vue 3D de la carte** : [`SwitchTrack_3D.html`](hardware/vue3d/SwitchTrack_3D.html), à télécharger et à ouvrir dans un navigateur.
- **Les essais** : la [fiche de tests](hardware/FICHE_TESTS_SwitchTrack_v1.0.md) et son [programme d'essai](hardware/tests/SwitchTrack_test/).
- **Le rapport** : [`RAPPORT_SwitchTrack_v1.0.md`](hardware/RAPPORT_SwitchTrack_v1.0.md), toutes les décisions et toutes les vérifications.
- **Le logiciel** : le firmware dans [`src/`](src/), ses essais sur PC dans [`test/`](test/), le [banc d'essai](tools/banc/README.md), le [poste de conduite](tools/poste/README.md) et le [pupitre 3D](tools/pupitre/README.md).

**Faire fabriquer la carte.** Les fichiers de `fabrication_v1/` sont au format attendu par JLCPCB : l'archive Gerber pour le circuit, la nomenclature (`BOM`) et le placement (`CPL`) pour le montage. Avant de valider une commande, comparer l'image de placement du fabricant avec le plan de la carte : c'est là que se vérifie l'orientation de chaque composant polarisé, pas après. Les accus et le vérin ne font pas partie de la commande.

**Mettre la carte en service.** Une carte tout juste fabriquée se vérifie étape par étape, avec la [fiche de tests](hardware/FICHE_TESTS_SwitchTrack_v1.0.md) et son [programme d'essai](hardware/tests/SwitchTrack_test/). C'est aujourd'hui le seul programme fait pour elle.

<a id="methode"></a>
<img src="docs/sections/s09.png" alt="09 Méthode, licences et auteur" width="100%">

Une carte juste plutôt qu'une carte vite faite : elle a été relue, corrigée, puis relue encore.

1. **Relire le schéma.** Chaque circuit comparé à la notice de son fabricant, puis corrigé dans une copie du projet.
2. **Décider.** Quatre couches, USB-C et deux accus, chargeur embarqué, interrupteur général : chaque choix est tranché par l'auteur.
3. **Placer et router.** Par scripts dans EasyEDA Pro, avec son routeur puis des tracés calculés un par un.
4. **Faire relire.** Deux passes à dix relecteurs indépendants : charge, brochages, nomenclature, routage, thermique, mécanique.
5. **Tout corriger.** Un problème bloquant, une dizaine de sérieux, une vingtaine de mineurs, tous corrigés puis relus.
6. **Vérifier les fichiers.** Chaque liaison reconstruite à partir du cuivre des Gerber, puis comparée au schéma.

Le résultat : zéro erreur au contrôle du schéma, zéro erreur au contrôle du tracé, et 113 liaisons sur 113 identiques entre le schéma et les fichiers de fabrication. Le détail est dans le [rapport de conception](hardware/RAPPORT_SwitchTrack_v1.0.md).

Cette méthode ne remplace pas une carte sur l'établi. Tant qu'aucun exemplaire n'a été fabriqué et mesuré, la carte n'est vérifiée que sur le papier.

**Autour du module.** La [WebApp](https://github.com/Microcoaster/MicroCoasterWebApp) MicroCoaster doit piloter le module. Pour l'instant, ce firmware n'a été essayé qu'avec le banc d'essai. Le [Banc LED](https://github.com/Microcoaster/ESP-32-led) est la version d'essai sans mécanique.

**Deux licences.** Les fichiers de la carte, dans [`hardware/`](hardware/), sont du matériel libre, sous [CERN-OHL-S v2](hardware/LICENSE). Le reste du dépôt suit la [licence du dépôt](LICENCE).

**Les images.** Les vues 3D sont des rendus de la maquette, pas des photos. Les planches sont dessinées par des scripts, à partir de la maquette et des fichiers de fabrication. Tout est dans [`docs/tools/`](docs/tools/).

---

<sub>MicroCoaster · Auteur : Cybertrist</sub>
