<div align="center">

<p>
  <img src="docs/langues/fr-on.png" alt="Français, page affichée" width="150" />
  <a href="README.en.md"><img src="docs/langues/en-off.png" alt="Read this page in English" width="150" /></a>
</p>

<img src="docs/banniere.png?v=6" alt="MicroCoaster Switch Track : le module d'aiguillage, sa carte, sa maquette 3D et son firmware. ESP32, USB-C, deux accus 18650, quatre couches, 189 composants, matériel libre, version 1.0." width="100%">

[Le module](#module) · [Comment il bascule](#principe) · [La maquette 3D](#maquette) · [La carte électronique](#carte) · [Le firmware](#firmware) · [Fichiers et mise en service](#fichiers) · [Méthode, licences et auteur](#methode)

</div>

<img src="docs/schemas/cycle.webp" alt="Animation 3D d'un cycle complet de l'aiguillage. Une vue large montre le circuit : le train arrive, traverse l'aiguillage, monte dans le spike, s'arrête et redescend en arrière ; entre-temps la table a glissé sur le côté et le train repart par l'autre voie. Trois plans rapprochés suivent le même instant : l'aiguillage, la carte et ses LED, et le spike." width="100%">

<a id="module"></a>
<img src="docs/sections/s01.png" alt="01 Le module" width="100%">

Switch Track est le module d'aiguillage de MicroCoaster. Un vérin électrique fait glisser une portion de voie sur le côté, et le train prend la voie choisie : la voie directe, ou la voie déviée. L'animation ci-dessus montre un cycle complet, construit en 3D avec les vraies pièces du kit.

Ce dépôt contient le module entier. Il est fait de trois parties, qui n'en sont pas au même point :

| Partie | Ce que c'est | Où elle en est |
|---|---|---|
| **La maquette 3D** | Le module sur son circuit : la voie, le bloc d'aiguillage, le vérin, le support de la carte, le câblage, le train. | Faite. Le support et le câblage sont dessinés, pas encore imprimés. |
| **La carte électronique** | La carte v1.0, avec tous les fichiers pour la fabriquer. | Conçue et relue à fond. **Pas encore fabriquée** : aucun exemplaire n'a été mis sous tension. |
| **Le firmware** | Le programme de l'ESP32 : il pilote le vérin, surveille les accus et parle à la WebApp. | **Pas encore écrit** pour la carte v1.0. Ce qu'il fera est décrit [plus bas](#firmware). |

<img src="docs/schemas/module-3d.jpg" alt="Vue large de la maquette 3D : le circuit sur ses plaques de sol, l'aiguillage et sa passerelle au milieu, et le train en haut du spike vertical tenu par son treillis de poutres." width="100%">

| | Le module en chiffres |
|---|---|
| **Mouvement** | Un vérin linéaire 6 V à deux fils, qui s'arrête seul sur ses butées. 1,1 A au plus. |
| **Commande** | Le bouton `SWITCH` de la carte, deux boutons déportés, ou la WebApp par Wi-Fi. |
| **Détection** | Un détecteur de train à la sortie de l'aiguillage. Une seconde entrée est en réserve. |
| **Énergie** | L'USB-C, ou deux accus 18650 que la carte recharge elle-même. Elle fonctionne pendant la charge. |
| **Carte** | ESP32, 100 × 60 mm, quatre couches, 189 composants, tous avec leur numéro LCSC. |
| **Licence** | Matériel libre, CERN-OHL-S v2. |

<a id="principe"></a>
<img src="docs/sections/s02.png" alt="02 Comment il bascule" width="100%">

<img src="docs/schemas/bascule.webp" alt="Animation 3D en boucle, vue de dessus : la table de l'aiguillage glisse sur le côté et met la voie courbe en face des rails, puis revient et remet la voie droite." width="100%">

La table porte deux morceaux de voie, un droit et un courbe. Le vérin la pousse ou la tire, et c'est l'un ou l'autre qui se retrouve en face des rails. La position `LEFT` donne la voie directe, la position `RIGHT` la voie déviée. Sur la maquette, c'est la voie directe qui mène au spike.

Le module ne décide rien. Il reçoit un ordre, déplace la table, vérifie qu'elle est arrivée, et rend compte. Il refuse seulement de bouger quand un train est sur l'aiguillage.

<img src="docs/schemas/mouvement.png" alt="Figure 1. Le courant du vérin pendant un changement de voie, allure attendue. Ordre reçu : par le bouton SWITCH, un bouton déporté ou le contrôleur. Le pont se réveille : le DRV8876 alimente le vérin, le courant monte puis se stabilise pendant que la voie glisse. Fin de course : le vérin se coupe seul sur sa butée, le courant passe sous 50 mA pendant 50 ms. Repos : le pont se rendort, la LED LEFT ou RIGHT reste allumée." width="100%">

Le vérin possède ses propres butées : arrivé au bout, il se coupe tout seul. La carte n'a donc pas besoin de capteur de position. Elle mesure le courant du vérin, et quand il retombe, elle sait que la table est arrivée. Cette courbe est l'allure attendue : elle sera mesurée sur la première carte fabriquée.

<a id="maquette"></a>
<img src="docs/sections/s03.png" alt="03 La maquette 3D" width="100%">

Le module entier est modélisé avec les vraies pièces MicroCoaster : les rails, les supports et leurs joints, les plaques de sol, le train, et le bloc d'aiguillage avec son vérin. La carte v1.0 y est posée telle qu'elle a été conçue, composant par composant.

<img src="docs/schemas/plans-3d.jpg" alt="Quatre plans de la maquette 3D : le train qui s'engage sur l'aiguillage, le train dans le spike, une vue en coupe qui montre la carte sur son support sous la voie, et une vue de dessus, voie retirée, avec la carte, les deux fils du vérin et les trois fils du détecteur." width="100%">

La carte est logée sous la voie, sur un support imprimé qui se serre sur les deux barres du bloc d'aiguillage. Quatre vis tiennent la carte, les deux accus pendent dessous, et les LED et les boutons regardent vers l'extérieur. Deux fils, rouge et noir, sortent à l'arrière du vérin et longent la carte jusqu'au bornier `ACTUATOR`. Le détecteur est encastré dans le fond de la voie, entre les deux rails, au milieu du tronçon fixe de sortie. Ses trois fils filent sous le rail, descendent tout droit le long d'une tige fixée au support de la carte, passent sous la carte en contournant les accus, et arrivent au bornier `SENSOR 1`.

> [!NOTE]
> Le support, le câblage et la place du détecteur sont une proposition dessinée dans la maquette : ils n'ont pas encore été imprimés ni montés sur un vrai module.

<a id="carte"></a>
<img src="docs/sections/s04.png" alt="04 La carte électronique" width="100%">

Une seule carte fait tout : elle alimente le vérin, recharge et protège les accus, lit le détecteur et les boutons, et porte l'ESP32. Les prises sont toutes sur le même bord, les boutons et les LED sur le bord opposé.

<img src="docs/schemas/reperes.png" alt="Figure 2. La carte vue de dessus, avec un trait vers chaque élément. En haut, les prises : USB-C, BUTTONS pour deux boutons déportés, SENSOR 1 pour le détecteur de train, SENSOR 2 en réserve, ACTUATOR pour le vérin 6 V. À gauche : le chargeur BQ25886, l'ESP32, la protection d'entrée. À droite : le pont en H DRV8876, le sélecteur de source TPS2121, les boutons BOOT et RESET, les deux équilibreurs HY2213. En bas : le régulateur 3,3 V TPS62130, la protection des accus HY2120, les sept LED, l'interrupteur général et le bouton SWITCH." width="100%">

<img src="docs/schemas/rotation.webp" alt="La carte en 3D, qui tourne en continu sur elle-même et bascule pour montrer son dessous : les composants, l'antenne de l'ESP32 qui dépasse du bord, les borniers, puis les deux accus 18650 dans leurs logements." width="100%">

<img src="docs/schemas/cotes.png" alt="Figure 3. Encombrement. Vue de chant : carte de 100 mm de long, antenne qui dépasse de 6 mm, 10 mm de composants au-dessus, 20 mm de logements d'accus dessous, 31,8 mm en tout. Vue de dessous : 100 × 60 mm, deux accus 18650 côte à côte, quatre trous pour vis M3 à 92 × 52 mm d'entraxe." width="100%">

### Quatre couches

La carte est un empilement de quatre feuilles de cuivre, 1,6 mm d'épaisseur en tout. La voici ouverte, avec le vrai cuivre de chaque couche.

<img src="docs/schemas/couches.png" alt="Figure 4. La carte ouverte, de haut en bas : les 189 composants sur le dessus ; la couche 1 en rouge, 73 % de cuivre, pastilles, puissance et signaux ; la couche 2 en jaune, 91 % de cuivre, un plan de masse d'un seul tenant ; la couche 3 en vert, 8 % de cuivre, des signaux ; la couche 4 en bleu, 84 % de cuivre, puissance des accus et signaux ; et les deux accus 18650 dessous." width="100%">

Les pistes qui portent le courant du vérin et des accus font 1 mm de large. Le reste est fin : 0,15 mm au plus serré, et 653 traversées relient les couches entre elles.

### L'énergie

Deux sources, l'USB-C et les deux accus, et un sélecteur qui passe de l'une à l'autre sans coupure. La carte fonctionne pendant la charge, et continue quand on débranche le câble.

<img src="docs/schemas/energie.png" alt="Figure 5. Le chemin de l'énergie. L'USB-C, 5 V, va au sélecteur TPS2121, qui alimente le BUS : 5 V sur USB, 5 à 8,4 V sur accus. Le BUS alimente le pont en H DRV8876 puis le vérin, et le régulateur 3,3 V TPS62130 puis l'ESP32 et les capteurs. L'USB-C alimente aussi le chargeur BQ25886, qui charge les deux accus 18650 en série ; les accus passent par les protections, HY2120 et fusibles, avant de rejoindre le sélecteur. Un trait de commande va de l'ESP32 au chargeur : IO17 et IO2, les deux autorisations de charge." width="100%">

Entre les accus et le reste de la carte, les protections s'enchaînent. Chacune couvre une panne différente, et aucune ne dépend du firmware :

- **Surcharge, décharge profonde, court-circuit** : le HY2120 coupe le fil négatif des accus.
- **Équilibrage** : un HY2213 par accu dérive le courant au-dessus de 4,20 V.
- **Accu monté à l'envers** : la liaison ne se ferme que si chaque accu est dans le bon sens.
- **Température** : une sonde entre les deux logements réduit puis suspend la charge.
- **Surintensité** : un fusible 5 A, un fusible réarmable, puis une coupure électronique à 2 A.

### La charge

Charger deux accus lithium en série sans les surveiller est dangereux. La carte part donc du principe inverse : **par défaut, elle ne charge pas**. Il faut deux autorisations distinctes, données par un firmware en marche qui mesure chaque accu.

<img src="docs/schemas/charge.png" alt="Figure 6. À gauche, une porte ET : IO17 (CHG_EN) et IO2 (CHG_EN2) doivent être tous les deux à 1 pour autoriser la charge. À droite, la table : 0 et 0, chargeur bloqué, c'est l'état par défaut ; 1 et 0, suspendu ; 0 et 1, arrêté ; 1 et 1, en charge, le seul cas où elle démarre. En bas, la tension de chaque accu : sous 3,00 V, pas de charge ; de 3,00 à 4,20 V, charge permise, douze heures au plus ; arrêt à 4,20 V au repos, reprise sous 4,15 V." width="100%">

<details>
<summary><b>Le brochage de l'ESP32</b></summary>

<br>

| GPIO | Nom | Sens | Rôle |
|---|---|---|---|
| 25 | `IN1` | sortie | vérin dans un sens |
| 26 | `IN2` | sortie | vérin dans l'autre sens |
| 27 | `NSLEEP` | sortie | réveil du pont, à 0 au repos |
| 17 | `CHG_EN` | sortie | première autorisation de charge |
| 2 | `CHG_EN2` | sortie | seconde autorisation de charge |
| 22 | `LED WIFI` | sortie | verte, allumée à 0 |
| 23 | `LED TRAIN` | sortie | blanche, allumée à 0 |
| 15 | `LED ERR` | sortie | rouge, allumée à 0 |
| 13 | `LED LEFT` | sortie | verte, allumée à 0 |
| 33 | `LED RIGHT` | sortie | jaune, allumée à 0 |
| 36 | `I_SENSE` | entrée | courant du vérin, 2,2 V par ampère |
| 34 | `N_FAULT` | entrée | défaut du pont, 0 = défaut |
| 21 | `CHG_STAT` | entrée | témoin du chargeur, 0 = en charge |
| 39 | `VBAT_SENSE` | entrée | tension des deux accus, divisée par 5,545 |
| 32 | `CELL_SENSE` | entrée | tension de l'accu du bas, divisée par 2 |
| 35 | `MUX_ST` | entrée | source utilisée, 1 = USB |
| 16 | `EFUSE_FLT` | entrée | coupure électronique, 0 = défaut |
| 4 | `BTN_TOGGLE` | entrée | bouton SWITCH, actif à 0 |
| 18 | `BTN_A` | entrée | bouton déporté A, actif à 0 |
| 19 | `BTN_B` | entrée | bouton déporté B, actif à 0 |
| 14 | `DET1` | entrée | détecteur SENSOR 1, actif à 0 |
| 5 | `DET2` | entrée | détecteur SENSOR 2, actif à 0 |

Les LED `POWER` et `CHARGE` ne passent pas par l'ESP32 : elles s'allument toutes seules. La broche `IO12` ne doit pas être utilisée.

</details>

<a id="firmware"></a>
<img src="docs/sections/s05.png" alt="05 Le firmware" width="100%">

> [!NOTE]
> Le firmware de la carte v1.0 n'est pas encore écrit. L'ancien programme (version 2.0.0, fait pour le montage précédent) a été retiré de ce dépôt : il ne doit pas être téléversé sur cette carte. Il reste dans l'historique.

Ce qu'il fera, vu de l'utilisateur :

- **Boutons.** `SWITCH` sur la carte fait basculer la voie ; sur la télécommande, le bouton A choisit la gauche, le bouton B la droite. Ils marchent toujours, même sans Wi-Fi.
- **Train sur l'aiguillage.** Le détecteur allume la LED `TRAIN`, prévient la WebApp, et interdit tout mouvement tant qu'un train est sur l'aiguillage.
- **Charge.** Elle démarre toute seule dès que l'USB-C est branché, et le niveau des accus est envoyé à la WebApp.
- **Réglage du Wi-Fi.** Par Bluetooth ou par USB depuis un navigateur, sans rien installer.
- **Mises à jour.** Par Wi-Fi depuis la WebApp, avec retour automatique à la version précédente si la nouvelle ne démarre pas.

La carte lui impose aussi six règles, qui viennent directement de son électronique :

| | Règle |
|---|---|
| **Au démarrage** | Les deux autorisations de charge à 0 avant toute autre chose, et le chien de garde activé. |
| **Charger** | Seulement si chaque accu est à 3,00 V ou plus. Arrêt à 4,20 V au repos, reprise sous 4,15 V, douze heures au plus. |
| **Bouger** | Le pont n'est réveillé que pendant un mouvement, et le vérin reçoit 6 V en moyenne au plus. |
| **Fin de course** | Courant du vérin sous 50 mA pendant 50 ms, avec une durée maximale par mouvement. |
| **Sur accus** | Aucun mouvement sous 7,0 V au total. |
| **Défaut** | Arrêt immédiat et signalement si le pont ou la coupure électronique se plaint. |

<details>
<summary><b>Le protocole avec la WebApp</b></summary>

<br>

La liaison avec le contrôleur ne change pas : le module s'authentifie à la connexion, puis échange en JSON, par WebSocket.

**Identification, module vers serveur**

```json
{
  "type": "module_identify",
  "moduleId": "MC-0001-ST",
  "password": "<secret du module>",
  "moduleType": "switch-track",
  "uptime": 12345,
  "position": "left"
}
```

**Commande, serveur vers module**

```json
{
  "type": "command",
  "data": { "command": "switch_left" }
}
```

| Commande | Effet | Accepte aussi |
|---|---|---|
| `switch_left` | Bascule la voie vers la gauche. | `left`, `switch_to_A` |
| `switch_right` | Bascule la voie vers la droite. | `right`, `switch_to_B` |
| `get_position` | Retourne la position courante sans actionner le vérin. | |

Le module répond à chaque commande et envoie régulièrement sa position et son temps de fonctionnement. La position est aussi remontée à chaque connexion, pour que le serveur ne se désynchronise jamais de la réalité du circuit.

En production, ou dès que le serveur est joignable au-delà du réseau domestique, la liaison doit passer en `wss` : sans chiffrement, le secret du module circule en clair.

</details>

<a id="fichiers"></a>
<img src="docs/sections/s06.png" alt="06 Fichiers et mise en service" width="100%">

Tout ce qu'il faut pour comprendre la carte, la modifier ou la faire fabriquer est dans [`hardware/`](hardware/).

- **Le manuel** : [`Manuel_SwitchTrack_v1.0.pdf`](hardware/Manuel_SwitchTrack_v1.0.pdf), et sa version anglaise [`Manual_SwitchTrack_v1.0_EN.pdf`](hardware/Manual_SwitchTrack_v1.0_EN.pdf).
- **Le schéma** : [`Schema_SwitchTrack_v1.0.pdf`](hardware/schema/Schema_SwitchTrack_v1.0.pdf), deux pages, la carte puis les accus et leur chargeur.
- **La fabrication** : dans [`fabrication_v1/`](hardware/fabrication_v1/), les Gerber, la nomenclature avec les numéros LCSC, le fichier de placement, la liste des liaisons et le plan de la carte.
- **Le projet** : [`MicroCoaster-SwitchTrack.eprj2`](hardware/easyeda/MicroCoaster-SwitchTrack.eprj2), à ouvrir avec EasyEDA Pro.
- **La vue 3D de la carte** : [`SwitchTrack_3D.html`](hardware/vue3d/SwitchTrack_3D.html), à télécharger et à ouvrir dans un navigateur.
- **Les essais** : la [fiche de tests](hardware/FICHE_TESTS_SwitchTrack_v1.0.md) et son [programme d'essai](hardware/tests/SwitchTrack_test/).
- **Le rapport** : [`RAPPORT_SwitchTrack_v1.0.md`](hardware/RAPPORT_SwitchTrack_v1.0.md), toutes les décisions et toutes les vérifications.

**Faire fabriquer la carte.** Les fichiers de `fabrication_v1/` sont au format attendu par JLCPCB : l'archive Gerber pour le circuit, la nomenclature (`BOM`) et le placement (`CPL`) pour le montage. Avant de valider une commande, comparer l'image de placement que montre le fabricant avec le plan de la carte : l'orientation de chaque composant polarisé se vérifie à ce moment-là, pas après. Les deux accus 18650 et le vérin ne font pas partie de la commande.

**Mise en service.** Une carte tout juste fabriquée se met en service avec la [fiche de tests](hardware/FICHE_TESTS_SwitchTrack_v1.0.md) et son [programme d'essai](hardware/tests/SwitchTrack_test/), qui vérifient la carte étape par étape avant de charger le moindre firmware. La suite (premier réglage, ce que montrent les LED) sera écrite avec le firmware.

<a id="methode"></a>
<img src="docs/sections/s07.png" alt="07 Méthode, licences et auteur" width="100%">

Une carte juste plutôt qu'une carte vite faite. Elle n'a pas été dessinée une fois puis envoyée : elle a été relue, corrigée, puis relue encore.

1. **Relire le schéma.** Chaque circuit comparé à la notice de son fabricant, puis corrigé dans une copie du projet.
2. **Décider.** Quatre couches, USB-C et deux accus, chargeur embarqué, interrupteur général : chaque choix est tranché par l'auteur.
3. **Placer et router.** Par scripts dans EasyEDA Pro, avec son routeur puis des tracés calculés un par un.
4. **Faire relire.** Deux passes à dix relecteurs indépendants : charge, brochages, nomenclature, routage, thermique, mécanique.
5. **Tout corriger.** Un problème bloquant, une dizaine de sérieux, une vingtaine de mineurs, tous corrigés puis relus.
6. **Vérifier les fichiers.** Chaque liaison reconstruite à partir du cuivre des Gerber, puis comparée au schéma.

Le résultat : zéro erreur au contrôle du schéma, zéro erreur au contrôle du tracé, et 113 liaisons sur 113 identiques entre le schéma et le cuivre réellement gravé. Le détail est dans le [rapport de conception](hardware/RAPPORT_SwitchTrack_v1.0.md).

Ce que cette méthode ne remplace pas : une carte sur l'établi. Tant qu'aucun exemplaire n'a été fabriqué et mesuré, la carte reste une carte vérifiée sur le papier.

**Écosystème.** Le pilotage se fait depuis la [WebApp](https://github.com/Microcoaster/MicroCoasterWebApp). Le [Banc LED](https://github.com/Microcoaster/ESP-32-led) est la version d'essai sans mécanique.

**Deux licences.** Les fichiers de la carte, dans [`hardware/`](hardware/), sont du matériel libre, sous [CERN-OHL-S v2](hardware/LICENSE). Le reste du dépôt suit la [licence du dépôt](LICENCE).

**Les images.** Les vues 3D sortent de la maquette du module, les planches techniques sont dessinées par des scripts à partir de la maquette et des fichiers de fabrication. Tout est dans [`docs/tools/`](docs/tools/).

---

<sub>MicroCoaster · Auteur : Cybertrist</sub>
