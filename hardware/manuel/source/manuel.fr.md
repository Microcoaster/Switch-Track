---
pied: MicroCoaster Switch Track v1.0, manuel
---
!html
<section class="couverture">
<img class="vue" src="{{image docs/img/3d/module.jpg 210}}" alt="">
<div class="bas">
<img class="logo" src="{{logo-blanc}}" alt="MicroCoaster">
<h1>Switch Track</h1>
<p class="sous">Manuel : construire, câbler, programmer et conduire l'aiguillage motorisé</p>
<dl><div><dt>Carte</dt><dd>v1.0</dd></div><div><dt>Programme</dt><dd>1.0.0-dev.14</dd></div><div><dt>Édition</dt><dd>C, 30 décembre 2026</dd></div><div><dt>Licence du matériel</dt><dd>CERN-OHL-S v2</dd></div></dl>
</div>
</section>
!fin

# Sommaire {#sommaire nu}

!html
<div class="deux">
!fin

!sommaire detail

!html
</div>
!fin

# Le module {#module}

Switch Track est l'aiguillage motorisé de MicroCoaster, un circuit de montagnes russes miniatures. Un vérin électrique fait glisser une portion de voie sur le côté, et le train prend la voie choisie.

!figure fig-module l104 | docs/img/3d/module.jpg | Le Switch Track seul, table à gauche : la voie droite est en place et la carte est suspendue sous le châssis.

!html
<div class="cles">
<div><b>30 mm</b>de course pour la table, deux positions</div>
<div><b>6 V, 1,1 A</b>au plus pour le vérin, à deux fils</div>
<div><b>1 ou 2</b>détecteurs de train</div>
<div><b>USB-C</b>ou deux accus 18650, rechargés sur place</div>
</div>
!fin

## Comment il change de voie {#principe}

La table porte deux morceaux de voie, un droit et un courbe. Le vérin la pousse ou la tire, et l'un des deux se retrouve en face des rails.

- **`LEFT`** : la voie directe est ouverte, le train va tout droit.
- **`RIGHT`** : la table a glissé, le train part sur la voie déviée.

!figure fig-mouvement rang l128 | docs/img/3d/table-left.jpg docs/img/3d/table-right.jpg | La table glisse de 30 mm. À gauche, table sur `LEFT` : la voie droite est en place. À droite, table sur `RIGHT` : la voie courbe relie la branche déviée. Un train peut passer dans les deux sens. Le détecteur, petite plaque claire entre les rails, est du côté commun.

Le vérin a ses propres fins de course : arrivé au bout, il se coupe tout seul et garde sa place sans courant. Le module n'a donc pas de capteur de position.

Un détecteur, au fond de la voie, voit passer l'aimant collé sous le train. Le module s'en sert pour refuser de bouger sous un train. En mode automatique, c'est ce passage qui lance le changement de voie.

## Ses pièces {#pieces}

Elles se voient sur le module entier (figure [[fig-module]]) et, pour la carte et son support, vues de l'arrière (figure [[fig-montee]]).

| Pièce | Son rôle |
|---|---|
| **La table** | Le bloc mobile, avec ses deux voies. Seuls la table, sa visserie et la tige du vérin bougent. |
| **Le châssis** | Le cadre fixe, porté par quatre pieds sur un socle. La table glisse dessus. |
| **Le vérin** | Un moteur 6 V à tige, fixé au châssis. |
| **La passerelle** | Le chemin de service, fixe, derrière la voie. |
| **La carte v1.0** | Tout l'électronique : ESP32, commande du vérin, chargeur, accus. |
| **Le support** | La pièce qui suspend la carte sous le châssis. |

## Où en est le projet {#etat}

> [!IMPORTANT]
> **La carte v1.0 n'a jamais été fabriquée, et son support n'a jamais été imprimé.** Les tensions, les courants et les durées de ce manuel sont des valeurs de conception, tirées du schéma et des notices, pas des mesures. Les vues du module sont des images de synthèse.

Le dépôt contient trois programmes. Le reste du manuel dit toujours duquel il parle.

| Programme | Pour | Ce qu'il fait | Dans ce manuel |
|---|---|---|---|
| **Programme de test** `SwitchTrack_test` | La carte v1.0 neuve | Vérifie la carte partie par partie : tensions, LED, boutons, charge, vérin. Ne fait rien tout seul. | Section [[service]] |
| **Firmware** `carte-v1` | La carte v1.0, une fois vérifiée | Tout le module : vérin, accus, charge, trains, Bluetooth, Wi-Fi, pages de conduite. | Sections [[firmware]], puis [[serveur]] à [[conduire]] |
| **Firmware** `devkit` | Un ESP32 nu, petite carte du commerce « ESP32 Dev Module » | La même chose sans l'électronique de la carte : le mouvement de la table est simulé. | Sections [[firmware]], [[commandes-esp32]], puis [[serveur]] à [[conduire]] |

Le firmware `carte-v1` n'a tourné que sur PC, contre une carte, un vérin et des accus **simulés**.

> [!CAUTION]
> **Chaque carte a son firmware. Ne jamais mettre `devkit` sur la carte v1.0** : il annoncerait des mouvements que le vérin ne fait pas, et ne surveillerait pas les accus.

# Sécurité {#securite}

> [!CAUTION]
> **La carte porte deux accus au lithium.** Un accu en court-circuit débite plusieurs ampères et peut prendre feu. Les pattes des supports d'accus n'ont **aucun fusible** : ne jamais les relier entre elles, ni à la masse. Pour mesurer, employer les points `B+`, `MID` et `B-`, protégés par 1 kΩ chacun.

**L'ordre à suivre**

**Pas d'accus sur une carte qui n'a pas été contrôlée.** Une soudure en court-circuit, sur une carte neuve, ne se voit pas toujours.

**On ne pose les accus, on ne monte et on ne câble que carte éteinte** : USB débranché, interrupteur sur `OFF`.

1. **Contrôler la carte nue**, posée sur une table, sans USB ni accus : la partie 1 de la fiche (section [[service]]). À l'ohmmètre, plus de 2,5 kΩ entre `B+` et `MID`, entre `MID` et `B-`, et entre `B+` et `B-`. En dessous, ne jamais y mettre d'accus.
2. **Suivre la fiche jusqu'au bout**, dans l'ordre, avec le programme de test. Les accus n'arrivent qu'à la partie 4, le vérin à la partie 8.
3. **Éteindre, retirer les accus et débrancher le vérin.** Installer le firmware et faire les parties 1 et 2 de ses premiers essais, sans accus ni vérin (section [[firmware]]).
4. **Éteindre et remettre les accus**, puis rallumer pour la partie 3, l'étalonnage (section [[etalonner]]).
5. **Éteindre et retirer les accus.** Visser la carte sur son support, remettre les accus, puis monter le support sous la voie et câbler (sections [[monter]] et [[cabler]]).
6. **Rallumer, voie libre**, et finir les premiers essais : le vérin, puis une charge complète, sous surveillance.

**Les accus**

- Deux accus 18650 **sans circuit de protection intégré**, du même modèle, au même niveau de charge.
- Pour la première mise en place : chacun entre 3,6 et 3,9 V, avec moins de 0,1 V d'écart. Ensuite, ne jamais remettre un accu descendu sous 3,0 V : le firmware refuse de le charger.
- Suivre les repères + et − imprimés au dos de la carte, aux deux bouts de chaque logement. Les deux accus sont **tête-bêche**. Un accu à l'envers n'abîme pas la carte, mais il se vide lentement.
- Un accu qui chauffe, gonfle ou sent : débrancher l'USB, retirer les accus avec un outil isolant, les poser dehors sur une surface qui ne brûle pas.

**La carte**

- Rien de métallique sous la carte : les supports d'accus sont dessous.
- Accus en place : plus d'ohmmètre, et jamais une pointe de mesure sur deux pattes des supports à la fois.
- Ne pas laisser la carte charger sans surveillance. Le programme de test ne surveille pas la charge dans la durée ; le firmware la surveille, mais n'a été essayé qu'en simulation.
- **`JP1` reste ouvert.** Ce sont deux pastilles nues, au centre de la carte. Les relier met la sortie du chargeur droit sur les accus : ils se rempliraient sans contrôle. C'est un secours de mise au point, à n'employer qu'après avoir retiré `R191` et `R192`.
- Le bornier `ACTUATOR` sort jusqu'à 8,5 V et 1,1 A. N'y brancher que le vérin, et ne jamais mettre le vérin sur `SENSOR`.

**Le module**

- Garder les doigts, les fils et le train hors de la table quand elle bouge. Tant que le vérin n'a pas été réglé, elle bouge toute seule après l'allumage (section [[auto-reglage]]).
- Un arrêt envoyé par le réseau peut se perdre. Pour arrêter à coup sûr : couper l'alimentation.
- Cette carte est un prototype d'amateur. Elle n'a passé aucun essai de sécurité électrique ni de compatibilité électromagnétique.

# Ce qu'il faut {#materiel suite}

## Pour le module {#materiel-module}

| Quoi | Combien | Précisions |
|---|---|---|
| Kit mécanique Switch Track de MicroCoaster | 1 | Table, châssis, pieds, socle, passerelle, visserie. |
| Vérin électrique linéaire | 1 | 6 V, deux fils, fins de course internes, 1,1 A au plus, course de 30 mm. |
| Carte Switch Track v1.0 | 1 | Commandée montée : section [[commander]]. |
| Support de carte imprimé | 1 | Cotes à la section [[support]]. |
| Vis M3 × 6 | 4 | Pour tenir la carte sur son support. M3 × 8 avec le capot. |
| Vis M2 × 5 | 6 | Pour les trois pattes du support. Quatre de plus avec le bac. |
| Accus 18650 | 2 | Même modèle, sans protection intégrée. |
| Détecteur de passage | 1 ou 2 | Contact à lame (ILS) ou capteur à effet Hall fonctionnant dès 2,7 V, à sortie collecteur ouvert : DRV5013, DRV5023, DRV5032 par exemple. |
| Aimant | 1 par train | Sous le train, à l'aplomb du détecteur. Il doit le faire basculer pendant au moins 20 ms à chaque passage : en dessous, le firmware l'ignore. |
| Fil souple | quelques dizaines de cm | Rouge et noir pour le vérin ; jaune, rouge et noir pour chaque détecteur. |
| Alimentation USB-C | 1 | 5 V, 3 A, à **prise USB-C** : indispensable pour marcher sans accus. |

> [!WARNING]
> Les capteurs à effet Hall prévus pour 5 V, comme le « 3144 » ou le module KY-003, **ne marchent pas** ici : la carte alimente ses détecteurs en 2,9 V environ.

Boutons externes, facultatifs : deux boutons à contact simple et un connecteur JST XH à 4 contacts, au pas de 2,5 mm.

## Pour vérifier et programmer {#materiel-outils}

| Quoi | Pour |
|---|---|
| Multimètre numérique, entrée de 10 MΩ | La mise en service de la carte (section [[service]]) et l'étalonnage des accus (section [[etalonner]]). Pas de mode basse impédance (« LoZ ») : il fausse la mesure. |
| Câble USB-C **qui transmet les données** | Programmer. Un câble « charge seule » ne convient pas. |
| Alimentation de laboratoire, si possible | La première mise sous tension, réglée sur 5,0 V et limitée à 0,5 A (fiche, partie 2). |
| Câble USB-C à fils nus, ou adaptateur USB-C à bornes à vis | Relier cette alimentation à la prise USB-C : le + sur `VBUS`, le − sur la masse. Vérifier le sens au multimètre avant de brancher la carte : la couleur des fils n'est pas une garantie. |
| Testeur USB-C et résistance de 6,8 Ω, 10 W | Vérifier que la carte prend bien le courant d'une prise de 3 A (fiche, étape 2.9). |
| Oscilloscope | Vérifier que le firmware coupe bien le vérin en cas de panne ([premiers essais](docs/essais-carte-v1.md), partie 2). Un multimètre est trop lent pour cette partie. |
| Résistance de 47 Ω, 2 W ou plus | La même partie : elle prend la place du vérin sur `ACTUATOR`. Elle peut chauffer. |
| Ampèremètre, 2 A au moins | Comparer le courant du vérin à la mesure du firmware (premiers essais, partie 4). Le calibre 10 A d'un multimètre convient. |
| Ordinateur | L'IDE Arduino pour le programme de test ; Python et Node.js pour le firmware et les pages. |
| ESP32 nu, « ESP32 Dev Module » | Essayer le firmware et les pages sans la carte. |

## Récupérer les fichiers {#fichiers}

Tout est dans le dépôt [Microcoaster/Switch-Track](https://github.com/Microcoaster/Switch-Track). Avec Git :

```
git clone https://github.com/Microcoaster/Switch-Track.git
cd Switch-Track
```

Sans Git : bouton « Code », puis « Download ZIP ». Les chemins de ce manuel partent de ce dossier.

# Commander la carte {#commander suite}

Les fichiers sont dans [hardware/fabrication](hardware/fabrication), prêts pour JLCPCB, qui fabrique le circuit et pose les composants.

| Fichier | Ce qu'il contient |
|---|---|
| `Gerber_SwitchTrack_v1.0.zip` | Le circuit imprimé : quatre couches de cuivre, vernis, marquage, perçages. |
| `BOM_SwitchTrack_v1.0.csv` | La liste des 232 composants : 86 références, avec leur numéro LCSC. |
| `CPL_SwitchTrack_v1.0.csv` | La position et le sens de chaque composant. |
| `PCB_SwitchTrack_v1.0.pdf` | Les plans de placement et de perçage, et la nomenclature. Il ne montre ni la broche 1 ni les polarités : pour le sens des pièces, section [[sens]]. |
| `Netlist_SwitchTrack_v1.0.net` | La liste des liaisons, pour contrôle. |

## Les options {#options}

1. Déposer le Gerber, puis régler :

| Option | Valeur |
|---|---|
| Couches, épaisseur | 4 couches, 1,6 mm |
| Cuivre | 1 oz à l'extérieur, 0,5 oz à l'intérieur |
| Couleur du vernis | **Au choix.** Marquage blanc, ou noir sur un vernis blanc. |
| Finition | ENIG |
| Assemblage | **Standard, sur les deux faces.** L'assemblage « Économique » ne pose pas l'ESP32. |
| Confirmer le placement des pièces | Oui, sans validation automatique |

2. Déposer la BOM, puis le CPL.
3. Copier ces deux remarques dans la commande :

```
Solder mask bridge is required.
ESP32 antenna overhangs the board edge on purpose.
```

4. Contrôler le sens des pièces sur l'image de placement, avec le tableau qui suit. Payer ensuite.

Pourquoi toutes les couleurs conviennent : la bande de vernis la plus fine de la carte fait 0,149 mm. JLCPCB demande au moins 0,13 mm en noir et en blanc, et 0,10 mm dans les autres couleurs. La première remarque demande de garder ces bandes ; la seconde évite que l'antenne, qui dépasse de 6 mm, soit prise pour une erreur.

> [!TIP]
> Autre chemin, plus court : ouvrir [le projet EasyEDA](hardware/easyeda/MicroCoaster-SwitchTrack.eprj2) dans EasyEDA Pro, puis « Commander PCB/SMT chez JLCPCB ». L'éditeur envoie lui-même le Gerber, la BOM et le CPL.

## Le sens des pièces {#sens}

L'image de placement du fabricant est le seul contrôle possible avant la pose. Carte vue de dessus, prises en haut, ESP32 à gauche :

!tableau orientations

Si une question arrive sur les vias, répondre : *plug where possible, tent the others, leave the thermal-pad vias as drawn*. Si une référence manque, ne pas accepter un remplacement sans lire sa notice : brochage, tensions maximales, boîtier.

# Mettre la carte en service {#service suite}

Une carte neuve se vérifie **dans l'ordre de la fiche de mise en service**, une fiche par carte. Elle existe en version imprimable, avec les cases à remplir : [Fiche_mise_en_service_SwitchTrack_v1.0.pdf](hardware/manuel/Fiche_mise_en_service_SwitchTrack_v1.0.pdf). Compter environ une heure, d'après une estimation.

> [!CAUTION]
> **Pas d'accus avant la partie 4.** La fiche commence par la carte seule, à l'ohmmètre, sans USB ni accus. Si la mesure donne moins de 2,5 kΩ entre `B+` et `MID`, entre `MID` et `B-`, ou entre `B+` et `B-`, ne jamais mettre d'accus sur cette carte : aucun fusible ne protège cet endroit.

Laisser la carte sur une table : ne pas la monter sous la voie avant d'avoir réussi toute la fiche. Une fois sous le châssis, ses points de test sont difficiles à atteindre.

> [!WARNING]
> À partir de la partie 3, la carte porte le **programme de test**, `hardware/tests/SwitchTrack_test/SwitchTrack_test.ino`. Le firmware vient après, une fois toutes les parties réussies (section [[firmware]]).

## Charger le programme de test {#charger-test}

C'est la partie 3 de la fiche. Les parties 1 et 2, sans programme, viennent avant.

1. Installer l'[IDE Arduino](https://www.arduino.cc/en/software) 2.
2. Dans le gestionnaire de cartes, installer « esp32 » d'Espressif Systems.
3. Ouvrir `hardware/tests/SwitchTrack_test/SwitchTrack_test.ino`.
4. Brancher la carte par l'USB-C, interrupteur sur `ON`. Sur `OFF`, l'ordinateur ne voit rien.
5. Choisir la carte « ESP32 Dev Module » et le port série qui vient d'apparaître (CP2102N).
6. Téléverser. La carte passe seule en programmation ; sinon, maintenir `BOOT` pendant « Connecting… ».
7. Ouvrir le moniteur série à **115200 bauds**. Le menu s'affiche. Sinon, taper `?`.

Le programme ne fait rien tout seul : la charge est bloquée, le vérin dort. Chaque essai se lance par une touche, et les essais à risque s'arrêtent seuls.

| Touche | Essai |
|---|---|
| `e` | État général : source, `BUS`, défauts, accus, charge |
| `u` | En direct : USB, courant annoncé par la prise, `BUS` |
| `l` `L` | Les cinq LED de l'ESP32, une par une, puis par paires |
| `b` | Boutons et détecteurs, en direct |
| `m` | Tension des accus, à comparer au multimètre |
| `1` `2` `3` | Les blocages de charge, l'un après l'autre |
| `W` | Réveil de la protection des accus, 2 s |
| `C` | Vraie charge, 10 s |
| `a` `z` | Un à-coup du vérin de 0,3 s, dans un sens puis dans l'autre |
| `A` `Z` | Une course entière, 6 s au plus |
| `B` `S` `i` `v` | Partie 9 seulement : vérin bloqué, second surveillant, deux réglages |
| `x` | Tout arrêter |

## Les neuf parties de la fiche {#parties}

| Partie | La carte est reliée à | Ce qui est vérifié |
|---|---|---|
| **1. Carte seule** | rien | Soudures ; aucun court-circuit sur `3V3`, `BUS`, `USB`, `VBAT`, `SYS`, ni entre `B+`, `MID` et `B-`. |
| **2. Sur USB** | USB | 5 V, `BUS`, 3,3 V ; rien ne chauffe ; le port série apparaît ; le courant pris sur une prise de 3 A. |
| **3. Programme de test** | USB | Téléversement, LED, boutons, détecteurs. |
| **4. Avec les accus** | USB et accus | Sens et tension de chaque accu ; réveil de la protection ; relevé d'étalonnage. |
| **5. Les blocages de charge** | USB et accus | Aucune charge sans les deux autorisations. |
| **6. Vraie charge** | USB et accus | La carte charge pendant 10 s, puis s'arrête. |
| **7. Sur accus** | accus | Passage de l'USB aux accus. |
| **8. Le vérin** | USB, accus, vérin | Les deux sens, le courant, l'arrêt en butée. |
| **9. Première carte** | selon l'essai | Les limites et le second surveillant de charge. Une seule carte par fabrication, avec du matériel de laboratoire. |

Un seul échec dans la partie 5, ou une LED `CHARGE` qui reste fixe sans autorisation : débrancher l'USB, retirer les accus et ne plus utiliser la carte.

## Où mesurer {#points}

Chaque point est une pastille ronde, son nom gravé à côté. Valeurs et positions exactes : section [[donnees-points]].

!figure fig-points | docs/img/schemas/points-de-test.svg | Les dix points de test, à leur place sur la carte vue de dessus, et la valeur attendue. En rouge plein, les trois points des accus, à travers 1 kΩ.

> [!CAUTION]
> **Ne jamais mesurer sur les pattes des supports d'accus** : une pointe qui en relie deux est le court-circuit direct d'un accu, sans fusible. Les points `B+`, `MID` et `B-` sont là pour ça : s'ils se touchent, 4 mA environ, pas plus.

# Installer le firmware {#firmware suite}

Le firmware se met sur un **ESP32 nu**, pour essayer, ou sur la **carte v1.0** qui a réussi toute sa fiche. Sur un ESP32 nu, le changement de voie est simulé : il dure 1,2 s et réussit toujours.

> [!CAUTION]
> **Avant de téléverser `carte-v1` : éteindre la carte, retirer les accus et débrancher le vérin.** Ce firmware fait bouger la table sans qu'on le demande, au plus tôt 15 s après l'allumage, tant que le vérin n'a pas été réglé (section [[auto-reglage]]).

1. Installer [Python](https://www.python.org/downloads/), puis PlatformIO :

```
pip install platformio
```

2. Brancher l'ESP32 ou la carte en USB, et lancer **la** commande qui lui correspond, depuis la racine du dépôt :

```
python -m platformio run -e devkit -t upload       # un ESP32 nu
python -m platformio run -e carte-v1 -t upload     # la carte v1.0
```

3. Ouvrir le port série, appuyer sur le bouton de remise à zéro et noter ce qui s'affiche :

```
python -m platformio device monitor
```

```
MicroCoaster Switch Track 1.0.0-dev.14 (v1.0)
  pairing code : 1234 5678
  technical id  : MC-ST-A1B2C3
```

Sur la carte v1.0, la première ligne se termine par `(v1.0)`. Sur un ESP32 nu, il n'y a rien après la version.

> [!IMPORTANT]
> **Le code à huit chiffres est la clé du module.** Il est tiré au hasard au premier démarrage, et demandé pour le relier, changer son Wi-Fi ou l'effacer. Il ne s'affiche que là : le noter sur une étiquette collée au module. C'est « le code de l'étiquette » dont parlent les pages.

Pour simuler un train, relier un instant IO14 à `GND` : le détecteur 1 le voit passer. IO5 fait de même pour le détecteur 2.

## Sur la carte v1.0 : les premiers essais {#premiers-essais}

Avant de confier le vérin et les accus au firmware `carte-v1`, suivre [docs/essais-carte-v1.md](docs/essais-carte-v1.md), dans l'ordre : sans accus ni vérin, puis les gardes, l'étalonnage, le vérin et la charge.

Les parties 1 à 3 se font sur une table ; les accus reviennent à la partie 3, carte éteinte. Éteindre ensuite, monter et câbler la carte (sections [[monter]] et [[cabler]]), puis rallumer, voie libre, pour la partie 4, le vérin, et la partie 5, la charge. Il faut un module relié : lancer le serveur (section [[serveur]]), puis ajouter le module (section [[relier]]).

Les ordres qui suivent n'ont pas de bouton dans les pages. Ils s'envoient depuis `tools/banc`, le serveur étant lancé par `npm run start:essais` (section [[serveur]]). `CODE` est le code du module. Sous Windows, les taper dans Git Bash : PowerShell enlève les guillemets.

## Étalonner la mesure des accus {#etalonner}

Une fois par carte, accus entre 3,6 et 3,9 V, USB branché, vérin immobile. Mesurer `VBAT` et `MID` au multimètre, puis donner les deux valeurs, en volts :

```
CODE=12345678 node ordre.js MC-ST-A1B2C3 '{"cmd":"calibrate","vbat":7.62,"mid":3.81}'
```

**Sans étalonnage, le firmware ne charge pas.** Au-delà de 8 % d'écart, il refuse : le défaut est sur la carte.

Si la protection des accus reste ouverte, USB branché, l'ordre `{"cmd":"wake_battery"}` la réveille. Il ne marche qu'une fois par branchement.

## Régler le vérin {#auto-reglage}

> [!WARNING]
> **La table bouge toute seule**, au plus tôt 15 s après l'allumage, tant que le vérin n'a jamais été réglé. La voie doit être libre à chaque allumage.

Le réglage part en mode manuel, le mode d'usine, si aucun train n'est détecté, si aucun arrêt d'urgence n'est enclenché et si les accus ne sont pas trop bas. Sinon, il attend, et part dès que tout est réuni. Il est tenté une fois par allumage. Sans vérin branché, il échoue et recommence à l'allumage suivant.

Le vérin n'a pas de capteur de position : le firmware le suit par son courant. Il fait cinq ou six mouvements, en une demi-minute, mesure le courant et la durée, puis en tire ses seuils. Avant cela, il emploie des valeurs prudentes, tirées d'un [vérin simulé](docs/verin-simulation.md).

| Pour | Ordre |
|---|---|
| Recommencer, après un changement de vérin ou de montage | `{"cmd":"tune_actuator"}` |
| Échanger gauche et droite, sans toucher aux fils | `{"cmd":"set_actuator","invert":true}` |

# Monter la carte {#monter suite}

!figure fig-montee | docs/img/3d/carte-montee.jpg | L'arrière du module : la carte et ses accus tiennent dans le support, sous le châssis, prises vers l'extérieur.

La carte pend sous la voie, parallèle à elle. Les LED, l'interrupteur et le bouton `SWITCH` sont devant ; les prises sont derrière ; les accus sont dessous, dans le vide.

> [!CAUTION]
> **Ne monter qu'une carte qui a réussi toute sa fiche** (section [[service]]) et les parties 1 à 3 des premiers essais du firmware (section [[premiers-essais]]). Pendant tout le montage : USB débranché, interrupteur sur `OFF`. Rien de métallique ne doit toucher le dessous de la carte.

## Le support {#support}

C'est un cadre imprimé, posé sous les quatre bords de la carte, avec trois pattes qui se vissent sous les deux traverses du châssis. Rien n'est accroché aux pieds du kit, et rien ne passe devant les prises.

!figure fig-support | docs/img/schemas/support.svg | Le support vu de dessus, de face et du bout droit, en millimètres, puis en perspective. En pointillé, la carte. Le trait mixte est le dessous des traverses du châssis.

!tableau support

Ses cotes viennent de la maquette 3D (`tools/pupitre/maquette.js`). **Pour l'imprimer, prendre le fichier du dossier `impression-3d/`**, qui fait foi : son cadre est plus épais, et ses pattes sont un peu décalées. Le plateau doit laisser un passage pour le tournevis à l'aplomb des vis des pattes, qui se serrent par-dessous.

## Les étapes {#etapes-montage}

Les étapes 1 à 4 se font sur une table.

1. **Éteindre et retirer les accus** : USB débranché, interrupteur sur `OFF`. Une vis qui tombe sur la carte ne peut alors rien mettre en court-circuit.
2. **Poser la carte** dans le cadre, composants vers le haut. L'antenne de l'ESP32 dépasse à gauche.
3. **Visser** les quatre vis M3, sans forcer. Une rondelle de 7 mm passe dessus ; dessous, elle touche presque un support d'accu.
4. **Remettre les accus** dans leurs logements, comme à la section [[accus]], interrupteur toujours sur `OFF`. C'est le moment : une fois le module monté, il ne reste qu'environ 24 mm dessous.

   Le dossier `impression-3d/` contient aussi un **capot** et un **bac**, facultatifs, qui protègent la carte et la cachent. Le capot se pose à l'étape 3, sous les mêmes vis, en M3 × 8. Le bac se visse après les accus, avec quatre vis M2 × 5 ; il faut ensuite le retirer pour les changer.
5. **Présenter le support** sous le châssis, antenne vers le vérin, prises vers l'arrière. La partie étroite passe entre les deux pieds de la voie commune.
6. **Visser les trois pattes** à plat sous les traverses : les deux larges à gauche, la fine devant, entre l'interrupteur et le bouton.
7. **Vérifier** que la table coulisse à la main sans rien toucher, tige du vérin désaccouplée de la table. Même débranché, le vérin tient sa place : tant que sa tige est attachée, la table ne bouge pas. Raccoupler la tige ensuite.

!figure fig-commandes l98 | docs/img/3d/commandes.jpg | Le bord avant de la carte, vu de dessus : sept LED, l'interrupteur `OFF` / `ON` et le bouton `SWITCH`.

> [!WARNING]
> Garder les fils loin de l'antenne, à gauche de la carte. Le métal et les câbles proches réduisent la portée du Wi-Fi et du Bluetooth.

# Câbler {#cabler suite}

**Carte éteinte : USB débranché, interrupteur sur `OFF`.** Toutes les prises sont sur le bord arrière.

Les accus sont déjà en place. Sur `OFF`, le vérin et les détecteurs ne reçoivent plus rien, mais les pattes des supports, elles, restent reliées aux accus, sans fusible : ne pas en approcher un outil ni un fil dénudé.

!figure fig-cablage l132 | docs/img/3d/cablage.jpg | Le câblage : le vérin sur `ACTUATOR` (rouge et noir), le détecteur sur `SENSOR 1` (jaune, rouge et noir).

!figure fig-ports | docs/img/schemas/ports.svg | Les cinq prises, broche par broche, dans l'ordre où elles sont sur la carte ; les tensions et les courants sont ceux du calcul, et `OUT1` et `OUT2` ne sont pas imprimés sur le circuit. Les fils de `BUTTONS` sont gris parce que leur couleur est libre.

## Le vérin {#cabler-verin}

| Fil | Borne de `ACTUATOR` |
|---|---|
| Rouge | `OUT2`, à gauche quand on regarde la carte prises en haut |
| Noir | `OUT1`, à droite |

Les deux fils sortent de l'arrière du vérin et font une boucle souple derrière la carte. Laisser du mou, sans rien tendre au-dessus de la carte. Il n'y a pas de polarité imposée : si la table part du mauvais côté, échanger les deux fils.

## Le détecteur {#cabler-detecteur}

!figure fig-detecteur l84 | docs/img/3d/detecteur.jpg | Le détecteur, entre les rails, au bout de la voie commune ; ses trois fils descendent jusqu'à `SENSOR 1`.

| Fil | Borne de `SENSOR 1` |
|---|---|
| Jaune | `S`, le signal |
| Rouge | `3V`, l'alimentation |
| Noir | `G`, la masse |

Le détecteur se place au fond du petit rail fixe voisin de la table, **du côté où il n'y a qu'une voie** : tous les trains passent devant lui. Ses trois fils sortent par l'arrière de la voie, pendent derrière la carte et vont à `SENSOR 1` sans se croiser.

Un contact à lame n'a que deux fils : les mettre sur `S` et `G`, dans n'importe quel sens, et laisser `3V` libre.

`SENSOR 2` reçoit un second détecteur, facultatif. Sa place décide de ce qu'il apporte : section [[detecteur2]].

## Les boutons externes {#cabler-boutons}

Le connecteur `BUTTONS` reçoit deux boutons : l'un entre `A` et `G`, l'autre entre `B` et `G`. Les contacts sont dans l'ordre `B`, `A`, `3V`, `G`.

## Avant de remettre le courant {#avant-courant}

- Le vérin est sur `ACTUATOR`, jamais sur `SENSOR`.
- Aucun brin de fil ne dépasse d'un bornier.
- Tirer doucement sur chaque fil : aucun ne vient.
- Rien ne gêne la course de la table, et la voie est libre : si le vérin n'a pas encore été réglé, elle bougera seule (section [[auto-reglage]]).
- Rallumer sur l'USB d'abord : après la pose des accus, leur protection peut être restée ouverte (section [[accus]]).

# Alimenter {#alimenter suite}

Le chargeur alimente toute la carte. L'USB le nourrit quand il est branché, et les accus prennent le relais sinon, sans coupure. Si un effort dépasse ce que donne l'USB, les accus ajoutent ce qui manque.

| Source | Ce qui change |
|---|---|
| **Deux accus 18650**, avec ou sans USB | Le vérin reçoit ses 6 V, à condition d'avoir 7,0 V au moins au total et 3,4 V par accu. Sans USB, la carte ne démarre qu'au-dessus d'un total de 6,2 à 7,1 V, selon les cartes. |
| **USB-C de 3 A**, sans accus | Le vérin reçoit 5 V : il est un peu plus lent. |
| **USB-C de 1,5 A**, sans accus | Le vérin reçoit 4 V. La marge est mince : à essayer. |
| **Prise de 0,5 A**, sans accus | La carte marche, mais refuse de bouger. Tout chargeur à prise USB-A compte pour 0,5 A. |

!figure fig-sources | docs/img/schemas/sources-energie.svg | Ce que permet chaque source. Un contour vide montre ce que la prise annonce, ou les 6 V du vérin ; la partie pleine, ce que la carte en prend ou en donne. Valeurs typiques, calculées.

La carte lit elle-même ce que la prise annonce, et règle son courant dessus : environ 0,5 A, 1,3 A ou 2,45 A.

!figure fig-energie | docs/img/schemas/energie.svg | Le chemin de l'énergie. L'USB nourrit le chargeur ; les accus s'y remplissent, ou prennent le relais. En tirets verts, les deux autorisations de charge que donne l'ESP32, `IO17` et `IO2`. Six des sept LED sont sur le 3,3 V ; `CHARGE` est alimentée par le chargeur. Tensions et courants sont des valeurs calculées.

L'interrupteur `OFF` / `ON` coupe le `BUS` et le 3,3 V : ni ESP32, ni vérin, même USB branché. Sur `OFF`, les accus fournissent encore 56 à 76 µA, soit environ 50 mAh par mois. Pour un long rangement, les retirer.

## Mettre les accus {#accus}

!figure fig-dessous l88 | docs/img/3d/carte-dessous.jpg | Le dessous de la carte porte les deux supports et leurs accus 18650, montés tête-bêche.

> [!CAUTION]
> **Pas d'accus sur une carte qui n'a pas été contrôlée.** Il faut plus de 2,5 kΩ entre `B+` et `MID`, entre `MID` et `B-`, et entre `B+` et `B-` : partie 1 de la fiche (section [[service]]). Une fois les accus en place, plus d'ohmmètre.

Les accus se posent carte éteinte et sur la table : pour la partie 4 de la fiche, pour l'étalonnage, puis une fois la carte vissée sur son support (section [[etapes-montage]]).

1. Mesurer chaque accu : entre 3,6 et 3,9 V pour la première mise en place, et moins de 0,1 V d'écart entre les deux.
2. Interrupteur sur `OFF`, USB débranché.
3. Poser les accus dans le sens des repères imprimés. Prises en haut, vu de dessus : le + de `BT1` est du côté de l'antenne, celui de `BT2` à l'opposé.

**La carte peut rester éteinte sur accus juste après cette pose.** Sa protection attend un courant de charge pour se refermer. Brancher l'USB, interrupteur sur `ON`, et réveiller la protection avec la touche `W` du programme de test (section [[service]]), ou avec l'ordre `wake_battery` du firmware (section [[etalonner]]).

## Charger {#charger}

La charge se fait par l'USB-C. Elle a une règle : **la carte ne charge que si un programme le lui permet**, par deux autorisations à la fois, IO17 et IO2.

Le chargeur ne voit que la tension totale des deux accus. L'ESP32, lui, mesure chaque accu : c'est donc lui qui autorise. Les deux commandes sont tenues à 0 par des résistances. ESP32 éteint, en redémarrage ou en programmation, ou interrupteur sur `OFF` : pas de charge.

| IO17 | IO2 | Charge | LED `CHARGE` attendue |
|---|---|---|---|
| 0 | 0 | bloquée | éteinte ou clignotante, jamais fixe |
| 1 | 0 | suspendue | clignotante |
| 0 | 1 | bloquée, chargeur arrêté | éteinte |
| 1 | 1 | permise | fixe pendant la charge |

Règles à suivre :

- Préférer une prise USB-C de 1,5 ou 3 A. Sur 0,5 A, la charge marche aussi, mais elle est lente.
- Compter 5 à 6 heures pour une charge complète, d'après le calcul.
- Charger entre 2 et 45 °C. Le chargeur s'arrête seul hors de cette plage. Au-dessus de 33 °C environ, il finit à 8,0 V au lieu de 8,4 V : c'est voulu, un accu chaud s'use moins ainsi.
- Le programme de test ne fait qu'un essai de 10 secondes. Il ne remplace pas un chargeur.

!figure fig-charge l150 | docs/img/schemas/charge.svg | Le déroulement d'une charge, accu par accu. À chaque branchement, le programme essaie chaque autorisation seule, puis charge si chaque accu est à 3,00 V ou plus. Pendant la charge, `IO2` retombe 1,2 s à chaque mesure au repos. La charge s'arrête à 4,20 V et reprend sous 4,15 V. Un point marque une mesure qui décide. Séquence calculée ; en haut, l'axe du temps n'est pas à l'échelle et le nombre de mesures est symbolique.

**Avec le firmware `carte-v1`**, la charge se fait seule, USB branché et interrupteur sur `ON`. Il faut d'abord étalonner la mesure des accus (section [[etalonner]]).

- Il essaie les deux autorisations à chaque branchement, puis charge si chaque accu est à 3,00 V ou plus.
- Il s'arrête quand un accu atteint 4,20 V au repos, et au bout de 12 heures dans tous les cas, ou de 24 sur une prise de 0,5 A.
- Il coupe la charge pendant un mouvement, un arrêt d'urgence ou une mise à jour.
- Un second surveillant, le circuit `U21`, coupe la charge si un accu atteint environ 4,25 V, même si le programme se trompe.

**Sur accus**, il prévient sous 7,2 V au total, ne bouge plus sous 7,0 V, puis se met en veille vers 6,6 V. Seul l'USB le réveille : le bouton n'y fait rien.

# Boutons et LED {#commandes suite}

!figure fig-reperes | docs/img/schemas/reperes.svg | Les fonctions de la carte, chacune avec le repère de son composant. Les organes nommés sont éclairés, le reste est assombri. L'antenne de l'ESP32 dépasse à gauche ; les deux accus sont dessous.

## Sur la carte v1.0 {#commandes-carte}

!tableau commandes

!tableau voyants

`POWER` et `CHARGE` ne dépendent d'aucun programme. Les cinq autres LED sont commandées par le firmware `carte-v1` :

| LED | Fixe | Clignotante |
|---|---|---|
| `WIFI` | Relié au serveur. | Lentement : attend sa mise en route. Vite : Wi-Fi ou serveur absent. |
| `TRAIN` | Un train est sur l'aiguillage. | |
| `ERR` | Défaut du vérin, des accus ou de la charge. | Un éclair toutes les 2 s : accus faibles. |
| `LEFT`, `RIGHT` | Cette voie est en place. | La table y va. Les deux ensemble : arrêt d'urgence. |

Le bouton `SWITCH` a les mêmes appuis, courts et longs, que `BOOT` sur un ESP32 nu (tableau suivant) ; c'est la LED `WIFI` qui s'éteint, puis scintille. Les boutons externes demandent la voie de gauche (`A`) et celle de droite (`B`).

## Sur un ESP32 nu {#commandes-esp32}

Le firmware `devkit` se sert du seul bouton et de la seule LED d'un ESP32 du commerce. Le bouton `BOOT` y remplace le bouton `SWITCH`.

| Appui sur `BOOT` | LED bleue pendant l'appui | Effet |
|---|---|---|
| Court | | Change de voie. |
| 2 à 5 s | éteinte | Après un arrêt d'urgence : réarme, et rien d'autre. Sinon : déclare la voie libre. |
| 5 à 10 s | scintille | Rallume le Bluetooth 2 minutes, sans rien effacer. |
| 10 s | | Efface tout : Wi-Fi, serveur et réglages. Le code du module est gardé ; sur la carte v1.0, l'étalonnage et les seuils du vérin aussi. |

| LED bleue (IO2) | Sens |
|---|---|
| Clignote lentement | Le module attend sa mise en route. |
| Clignote vite | Le Wi-Fi ou le serveur est absent. |
| Fixe | Il est relié au serveur. |

Deux LED facultatives, avec chacune sa résistance de 330 Ω vers la masse, montrent la voie : IO13 pour `LEFT`, IO15 pour `RIGHT`. Celle de la voie visée clignote pendant le mouvement. Les deux clignotent ensemble pendant un arrêt d'urgence.

# Lancer le serveur {#serveur suite}

Un programme, sur un ordinateur de la maison, relie les modules aux pages de conduite, sans compte ni internet. Les pages ne s'ouvrent que sur cet ordinateur, et rien n'est chiffré : ce système est fait pour le réseau d'une maison. **Ne pas ouvrir ses ports sur internet.**

Installer [Node.js](https://nodejs.org) 22.19 ou plus récent, puis :

```
cd tools/banc
npm ci --ignore-scripts                  # la première fois seulement
npm start
```

Le serveur affiche ses adresses, puis « Banc prêt. ». Laisser la fenêtre ouverte. Si le pare-feu de l'ordinateur le demande, autoriser Node.js sur le réseau **privé** : les modules arrivent par le port 1883, et téléchargent leurs mises à jour par le port 8081.

| Adresse, sur cet ordinateur | Ce qu'on y trouve |
|---|---|
| `http://localhost:8080/poste/boitiers.html` | **Le circuit** : un boîtier par module. La page à garder en favori. |
| `http://localhost:8080/poste/boitiers.html?demo=1` | **La démonstration** : dix modules fictifs, sans rien brancher. |
| `http://localhost:8080/poste/` | **Ce qui demande un geste** : la liste des modules et des problèmes à régler. |
| `http://localhost:8080/` | **Le banc** : chaque message, pour la mise au point. |

!figure fig-circuit l136 | docs/img/interface/circuit.png | La page du circuit : chaque module y est un petit boîtier avec sa voie en place ; ici dix modules simulés, dont un hors ligne et un en arrêt d'urgence.

**Sans ESP32**, un module simulé se lance dans une seconde fenêtre. Il apparaît tout seul sur la page, avec le code `12345678` :

```
cd tools/banc
npm run faux-module
```

# Relier un module {#relier suite}

Sur l'ordinateur du serveur, avec **Chrome ou Edge** et le Bluetooth allumé. L'ESP32 est branché et sa LED bleue (`WIFI` sur la carte v1.0) clignote lentement. Sur la page du circuit, choisir **Ajouter un module**.

1. **Trouver le module.** « Rechercher », puis choisir « Switch Track XXXX » : ce sont les quatre derniers caractères de son identifiant.
2. **Taper son code**, les huit chiffres notés à l'installation.
3. **Choisir le Wi-Fi** dans la liste que donne le module, puis taper le mot de passe. L'ESP32 ne connaît que le Wi-Fi à 2,4 GHz.
4. **Donner un nom** au module. Il est relié : la même LED reste fixe.

!figure fig-ajouter rang | docs/img/interface/ajouter-code.png docs/img/interface/ajouter-wifi.png docs/img/interface/ajouter-pret.png | Les étapes 2, 3 et 4 : le code du module, le réseau Wi-Fi, puis le nom.

Le bouton « Ouvrir le module » mène à la liste des modules. Revenir à `poste/boitiers.html` pour trouver son boîtier.

Un code faux est refusé, et la demande suivante attend 2 secondes. Au bout de dix, le module refuse tout pendant 5 minutes.

## Sans Bluetooth {#sans-bluetooth}

Un module qui ne connaît aucun Wi-Fi ouvre aussi son propre réseau, `MicroCoaster-SwitchTrack-XXXX`, sans mot de passe. S'y relier depuis un téléphone : une page de réglage s'ouvre. Choisir le Wi-Fi de la maison, puis donner dans « Server address » l'adresse que le serveur affiche à la ligne « Adresse à donner au module », et 1883 dans « Server port ».

## Changer de Wi-Fi, ou tout effacer {#changer-wifi}

- **Depuis la page** : ouvrir la porte du boîtier, puis le second volet, et appuyer sur `CHANGER`. Si le nouveau réseau ne mène pas au serveur en 30 secondes, le module revient à l'ancien.
- **Sur place** : maintenir le bouton de 5 à 10 s. Le Bluetooth se rallume pour 2 minutes ; recommencer « Ajouter un module ».
- **Tout effacer** : maintenir le bouton 10 s. Le module redémarre comme neuf, avec le même code.

# Conduire l'aiguillage {#conduire suite}

!figure fig-boitier l150 | docs/img/interface/boitier.png | Le boîtier d'un module : l'aiguillage vu de dessus, les voies `LEFT` et `RIGHT`, le mode, `VOIE LIBRE` et l'arrêt d'urgence.

| Commande | Effet |
|---|---|
| `LEFT`, `RIGHT` | Change de voie. Le voyant s'allume quand le module a confirmé, jamais au clic. |
| `MODE` | `MANU` : la table ne bouge que sur ordre. `AUTO` : elle suit les passages du train. |
| `VOIE LIBRE` | Maintenir une seconde : fait oublier au module un train qu'il croit encore là. **Vérifier d'abord que la voie est vraiment libre.** |
| `URGENCE` | Arrête tout, dès l'appui. Maintenir une seconde pour réarmer. |

Le bouton du module change aussi de voie, même sans réseau. Dans tous les cas, **c'est le module qui décide** : il refuse de bouger quand un train est là, quand la table bouge déjà ou pendant un arrêt d'urgence, et l'écran dit pourquoi.

## L'arrêt d'urgence {#urgence}

- Le mouvement est coupé où que soit la table. Sa position devient inconnue jusqu'au mouvement suivant.
- L'arrêt est gardé en mémoire : couper le courant ne le lève pas.
- Au réarmement, rien ne repart seul. En mode automatique, le premier passage est compté mais ne lance rien. Déclarer `VOIE LIBRE` rend la main tout de suite.

!figure fig-arret l128 | docs/img/interface/boitier-arret.png | Arrêt d'urgence enclenché : les commandes de voie sont éteintes jusqu'au réarmement, bouton maintenu une seconde.

## Le mode automatique {#auto}

Le train passe devant le détecteur. Le module attend qu'il ait dégagé, change de voie derrière lui, compte ses passages suivants, puis remet la table en place.

Le boîtier s'ouvre en deux temps. Le loquet, à droite, ouvre la porte sur la séquence ; celui de la séquence ouvre un second volet sur le module. Un appui sur la partie ouverte, à gauche, ou la touche Échap, ramène d'un niveau. Dans la séquence, rien n'est envoyé avant `APPLIQUER`.

!figure fig-sequence | docs/img/interface/boitier-sequence.png | Porte ouverte, la séquence : la place du second détecteur et le programme du mode automatique.

| Réglage | D'usine | Sens |
|---|---|---|
| `DÉPART` | `RIGHT` | La voie où la table doit être pour commencer. Ailleurs, l'écran dit « Mauvais départ ». |
| `RETOUR AU DÉPART` | oui | Remettre la table en place à la fin. |
| `AVANT` | 1 | Passages à compter avant de changer de voie : de 1 à 9. |
| `APRÈS` | 1 | Passages à compter ensuite : de 0 à 9. |
| `ATTENTE` | 30 s | Sans train pendant ce temps, la séquence est abandonnée et la main est rendue. |

| Pour | `AVANT` | `APRÈS` |
|---|---|---|
| Un passage, puis une marche arrière par l'autre voie | 1 | 1 |
| Un recul dans le spike, la voie verticale, puis un nouveau départ | 1 | 2 |
| Plusieurs allers-retours, puis la sortie | 2 à 9 | 1 |

!figure fig-circuit3d l140 | docs/img/3d/circuit.jpg | Le module dans un circuit : la voie droite monte dans le spike, l'autre branche part sur le côté.

## Le second détecteur {#detecteur2}

| Place sur la page | Où le poser | Ce qu'il apporte |
|---|---|---|
| `LEFT` ou `RIGHT` | De l'autre côté de la table, sur cette voie | Le module sait quand le train est vraiment sur l'aiguillage. |
| `PRÈS` | À côté du premier, un peu plus loin de la table | Le sens de chaque passage. |
| `LOIN` | Plus loin sur le circuit | Le départ définitif du train : il fait revenir la table, à la place du nombre `APRÈS`. |
| `AUCUN` | | Réglage d'usine, un seul détecteur. |

## Mettre à jour un module {#maj}

Le serveur propose à chaque module le programme de sa carte, compilé sur le même ordinateur. Après `python -m platformio run -e devkit -e carte-v1`, un module d'une autre version affiche `INSTALLER` sous le second volet de son boîtier. Il télécharge le programme, le vérifie, redémarre, l'essaie 10 secondes, puis le garde. S'il n'y arrive pas, il revient seul à l'ancien. La carte v1.0 refuse par le réseau le programme d'un ESP32 nu ; par le câble, rien ne le vérifie.

!figure fig-boitier-module | docs/img/interface/boitier-module.png | Second volet ouvert, le module : la liaison au serveur, le nom, le Wi-Fi, la mise à jour et le retrait.

# Dépannage {#depannage suite}

## La carte v1.0 {#depannage-carte}

| Ce qui se passe | Cause probable | Que faire |
|---|---|---|
| L'ordinateur ne voit aucun port série | Interrupteur sur `OFF`, câble sans données, pilote absent | Passer sur `ON`, changer de câble, installer le pilote « CP210x » de Silicon Labs. |
| Le téléversement ne démarre pas | La mise en programmation automatique a échoué | Maintenir `BOOT` pendant « Connecting… ». |
| Rien ne s'allume sur accus | Protection ouverte après la pose, ou accus trop bas | USB branché, touche `W` du programme de test ou ordre `wake_battery`. Accus à 3,6 V chacun au moins. |
| `CHARGE` clignote, USB branché | Charge non autorisée | Normal avec le programme de test. Avec le firmware : étalonner la mesure des accus, puis vérifier l'arrêt d'urgence et la tension de chaque accu. |
| Le module s'éteint sur accus et le bouton n'y fait rien | Accus presque vides : il s'est mis en veille | Brancher l'USB. |
| `ERR` fixe | Défaut du vérin, des accus ou de la charge | Serveur lancé, ouvrir `http://localhost:8080/flux` : `fault`, `power` et `actuator` y donnent la cause. Leur sens est dans le [protocole](docs/protocole.md). |
| Un mouvement échoue, position inconnue | Vérin débranché, fil coupé ou table bloquée | Vérifier le bornier et la course, puis redemander une voie. |
| `CHARGE` reste **fixe** sans autorisation | Un blocage de charge est en panne | Débrancher l'USB, retirer les accus, ne plus utiliser la carte. |
| Le module refuse de bouger, raison `source_weak` | Pas d'accus, ou accus trop bas, sur une prise de 0,5 A | Mettre des accus chargés, ou un adaptateur USB-C de 3 A. |
| Le vérin ralentit puis s'arrête, raison `supply_low` | La prise ou les accus ne suivent pas | Changer de prise et de câble USB, recharger les accus. |
| « Defaut signale par le pilote du verin » | Court-circuit ou surchauffe au vérin | Vérifier le bornier et les fils, laisser refroidir, recommencer. |
| La charge finit à 8,0 V au lieu de 8,4 V | Carte à plus de 33 °C environ | Rien : c'est voulu. Charger dans une pièce plus fraîche pour finir le plein. |
| La table part du mauvais côté | Fils du vérin croisés | Les échanger sur `ACTUATOR`, ou envoyer l'ordre `invert`. |
| « Courant presque nul » | Vérin débranché, ou déjà en butée | Essayer l'autre sens, puis vérifier le bornier. |
| Un détecteur ne voit rien | Capteur prévu pour 5 V, aimant trop loin ou à l'envers, passage trop bref | Prendre un capteur qui marche dès 2,7 V ; retourner ou rapprocher l'aimant. Le firmware ignore un passage de moins de 20 ms : aimant plus long, ou train plus lent. |

## Le firmware et les pages {#depannage-pages}

| Ce qui se passe | Cause probable | Que faire |
|---|---|---|
| La page ne trouve aucun module | Navigateur sans Bluetooth, Bluetooth éteint | Chrome ou Edge, Bluetooth de l'ordinateur allumé. |
| Le module n'apparaît pas dans la liste Bluetooth | Il est déjà relié à un serveur | Maintenir le bouton de 5 à 10 s. |
| « Ce n'est pas le bon code » | Code mal recopié | Le relire sur le port série, au démarrage. |
| La LED bleue clignote vite | Wi-Fi ou serveur absent | Vérifier le serveur, puis le pare-feu : port 1883. Le module réessaie seul. |
| `HORS LIGNE` | Module éteint ou hors de portée | Vérifier son alimentation et son Wi-Fi. |
| Un ordre est refusé | Train présent, mouvement en cours ou arrêt d'urgence | Lire l'écran du boîtier, qui donne la raison. |
| La table reste bloquée après un train | Détecteur resté actif, ou train jamais ressorti | Vérifier la voie, puis `VOIE LIBRE`. |
| « Mauvais départ » en `AUTO` | La table n'est pas sur la voie de `DÉPART` | Repasser en `MANU`, changer de voie, revenir en `AUTO`. |
| Le serveur refuse un module dont la mémoire a été effacée | Il attend l'ancien code | Retirer ce module depuis sa page, puis le relier de nouveau. |

# Données techniques {#donnees suite}

Valeurs de conception à 25 °C, tirées du schéma et des notices des composants.

## Dimensions {#donnees-cotes}

!figure fig-cotes | docs/img/schemas/cotes.svg | Les cotes de la carte en millimètres : à gauche vue de dessus, à droite vue par son bout droit, accus à droite. Les positions des prises et des commandes sont comptées depuis le bord gauche ; les trous sont à 4 mm et 3,5 mm des bords, les coins ont un rayon de 2 mm. En pointillé, les logements des accus, sous la carte. Les hauteurs marquées ≈ viennent du modèle 3D, accus en place.

Les hauteurs exactes des supports d'accus et des borniers sont à relever sur la carte avant de dessiner un boîtier fermé.

## Valeurs électriques {#donnees-electriques}

### Alimentation

!tableau valeurs-alimentation

### Vérin

!tableau valeurs-verin

### Entrées

!tableau valeurs-entrees

### Charge

!tableau valeurs-charge

## Brochage de l'ESP32 {#donnees-broches}

!figure fig-brochage | docs/img/schemas/brochage.svg | Les 39 pastilles de l'ESP32 (`U1`), vu de dessus, antenne en haut. La flèche donne le sens du signal ; un losange marque les broches lues au démarrage, un rond celles qui ne peuvent être que des entrées. `NC` : non reliée. La pastille 39, en pointillé, est sous le module.

!tableau broches

◆ Broche lue par l'ESP32 à la mise sous tension. IO34, IO35, IO36 et IO39 sont des entrées seulement, sans résistance interne. IO6 à IO11 servent à la mémoire du module et n'en sortent pas.

## Prises {#donnees-prises}

!tableau connecteurs

## Points de test {#donnees-points}

Pastilles rondes sur le dessus, nom gravé à côté. Les positions partent du coin bas gauche de la carte vue de dessus, prises en haut (figure [[fig-points]]).

!tableau points

## Protections {#donnees-protections}

!tableau protections

## Composants par fonction {#donnees-composants}

La liste complète, avec les numéros LCSC, est dans [la BOM](hardware/fabrication/BOM_SwitchTrack_v1.0.csv).

!tableau fonctions

## Couches du circuit {#donnees-couches}

| Couche | Ce qu'elle porte |
|---|---|
| 1, dessus | Composants, puissance, signaux |
| 2, interne | Plan de masse, d'un seul tenant |
| 3, interne | Signaux, et une partie du 3,3 V |
| 4, dessous | Puissance des accus et de l'USB, signaux, supports d'accus |

!figure fig-couches l124 | docs/img/schemas/couches.svg | La carte ouverte, dans l'ordre réel de ses étages : composants, vernis, quatre couches de cuivre tirées des Gerber, supports et accus. L'écart est agrandi, le circuit ne fait que 1,6 mm.

# Écrire un programme pour la carte {#programme-carte suite}

Ce que le matériel impose à qui programme la carte v1.0. Le firmware `carte-v1` applique ces règles ; il sert d'exemple, dans `src`. Le programme de test n'en applique qu'une partie.

## Au démarrage {#prog-demarrage}

- Mettre IO17, IO2 et IO27 à 0, en sorties, avant toute autre chose. Activer le chien de garde.
- IO12 porte la LED `WIFI` : la laisser à 0 au démarrage, sans jamais la tirer vers le 3,3 V. Ne pas utiliser `LED_BUILTIN`, souvent placée sur IO2, ni le second port série et la mémoire PSRAM, qui prennent IO17.
- Les entrées sont actives à 0. Le circuit n'arrête que les parasites de moins de 1 ms : c'est le filtre matériel, 47 kΩ et 10 nF. Le programme doit filtrer plus longtemps : `carte-v1` n'accepte un détecteur qu'après 20 ms à 0.
- `WIFI` s'allume à 1. IO13 à 0 allume `LEFT`, à 1 `RIGHT` ; IO15 à 0 allume `ERR`, à 1 `TRAIN` ; en entrée, ni l'une ni l'autre. Pour les deux ensemble, alterner à 200 Hz au moins.
- **IO33 ne doit jamais devenir une sortie** : elle fausserait la limite de courant du chargeur.

## Le vérin {#prog-verin}

- IO27 à 1 seulement pendant un mouvement.
- Choisir la tension avant le départ, et ne jamais la remonter en route : 6 V avec des accus bons ; sinon 5 V sur une prise de 3 A, 4 V sur 1,5 A, refus sur 0,5 A. « USB branché » ne suffit pas.
- Prise USB : moyenne de IO33. Sous 0,36 V, 0,5 A ; jusqu'à 0,65 V, 1,5 A ; au-dessus, 3 A.
- Découper sur IO25 ou IO26. Part du temps = tension choisie ÷ `BUS`, soit 5,545 × la tension lue sur IO34. Sans accus, ralentir si le `BUS` perd 0,25 V, arrêter s'il perd 0,45 V.
- Pendant les temps morts du découpage, freiner (les deux entrées à 1) plutôt que laisser en roue libre : le pont ne mesure pas le courant en roue libre.
- Fin de course : le courant monte, puis retombe. **Un courant nul ne prouve pas l'arrivée** : un fil coupé donne la même chose. `carte-v1` vérifie par deux impulsions de 8 ms, moteur arrêté : arrivé, le vérin ne laisse passer le courant que dans l'autre sens.
- Un vérin de ce genre peut ne prendre que 40 à 80 mA à vide, d'après les fiches. La grande plage de mesure de l'ESP32 ne voit rien sous 65 mA ; une plage plus fine descend à 35 mA. `carte-v1` part de 80 mA pour « le courant passe » et de 50 mA pour « peut-être arrivé », deux seuils **tirés d'une simulation**, puis les règle sur le vrai vérin (section [[auto-reglage]]).
- Toujours une durée maximale. Les accus ne comptent qu'à 7,0 V au moins au total et 3,4 V chacun.
- IO16 à 0 : arrêt immédiat.

## La charge {#prog-charge}

- IO17 **et** IO2 à 1 pour charger. Les garder à 0 sans USB (IO35 à 0) et en veille.
- Accu du bas = 2 × tension lue sur IO32. Total = 5,545 × tension lue sur IO39. Accu du haut = total − accu du bas. Mesurer charge arrêtée depuis 1 s, vérin immobile.
- Étalonner une fois par carte, au multimètre, sur `VBAT` et `MID` : sans cela, l'erreur peut atteindre 0,3 V sur l'accu du haut.
- Charger seulement si chaque accu est à 3,0 V ou plus. Sous 2,5 V, ou devant une mesure incohérente : pas de charge, LED `ERR`.
- Arrêter quand un accu atteint 4,20 V au repos, reprendre sous 4,15 V, et ne jamais dépasser 12 h, ou 24 h si la prise n'a donné que 0,5 A : chaque pause par IO17 remet à zéro les minuteries du chargeur.
- Pendant un mouvement, couper la charge par IO17 seul, laisser IO2 à 1 et attendre 20 ms avant de réveiller le pont. Pour une mesure au repos, couper par IO2.
- Ne pas prendre pour des défauts la tension stable à 8,0 V par temps chaud, ni la coupure par `U21` quand un accu est plein avant l'autre.
- À chaque branchement, essayer les deux blocages : IO17 seul, le témoin IO21 clignote ; IO2 seul, il reste à 1.

> [!WARNING]
> Deux cas demandent un essai sur une carte réelle avant d'être automatisés : la charge quand la protection des accus est ouverte, car les mesures ne sont alors pas fiables, et la recharge d'un accu entre 2,5 et 3,0 V. `carte-v1` ne réveille la protection que sur ordre, et ne charge jamais sous 3,00 V.

## Verrouiller la carte {#prog-verrou}

L'ESP32 peut refuser un programme qui n'est pas signé (démarrage sécurisé), chiffrer sa mémoire et fermer sa programmation par l'USB. Ces verrous ont été étudiés et sont faisables. Ils brûlent des fusibles **irréversibles** dans la puce : ils ne sont pas activés sur ce projet. Ils seraient envisagés pour une production.

# Vérifications et limites {#limites suite}

## Ce qui a été vérifié {#verifie}

| Contrôle | Résultat |
|---|---|
| Schéma (ERC) | 0 erreur, 0 avertissement. |
| Circuit (DRC) | 0 erreur, aucune liaison manquante. |
| Cuivre des Gerber | Les 130 liaisons sont chacune d'un seul tenant, sans contact entre elles. |
| Trous et pastilles | Rien à moins de 0,25 mm d'un trou non métallisé, rien sous la tête des vis M3. |
| Fichiers de fabrication | Les mêmes 232 composants dans la BOM, le placement et la netlist. |
| Programme de test | Compile sans erreur pour l'ESP32. Il n'a tourné sur aucune carte. |
| Firmware `devkit` | Essayé sur PC et sur un ESP32 nu : [docs/essais.md](docs/essais.md). |
| Firmware `carte-v1` | 166 essais réussis sur PC, contre une carte, un vérin et des accus simulés. Il n'a tourné sur aucune carte. |

## Les limites connues {#limites-connues}

| Limite | Conséquence |
|---|---|
| L'antenne de l'ESP32 pointe vers le vérin | La portée du Wi-Fi dans le module monté est à mesurer. |
| La sonde de température est soudée sur la carte, entre les accus, sans les toucher | Elle mesure la carte, pas les accus. Un accu qui chauffe est vu tard. |
| Sans accus, aucun mouvement sur une prise de 0,5 A, et peu de marge sur 1,5 A | Mettre des accus, ou un adaptateur USB-C de 3 A. |
| Le courant pris sur une prise de 3 A sans accus n'est pas certain | La notice du chargeur ne le dit pas. À essayer en premier : étape 2.9 de la fiche. |
| Aucun capteur ne confirme la position de la table | Elle est déduite du courant du vérin. |
| Les seuils du vérin viennent d'une simulation | Ils sont à vérifier sur un vrai vérin, comme les courants et les durées. |
| Un détecteur voit un aimant passer, pas un train présent | Un train arrêté entre deux détecteurs est invisible. |
| Le réseau n'est ni chiffré ni protégé par un compte | À garder sur le réseau de la maison. |

# Documents et licences {#documents suite}

## Les autres documents {#autres-documents}

| Document | Contenu |
|---|---|
| [Schéma complété](hardware/schema/Schema_SwitchTrack_v1.0.pdf) | Le schéma électrique, avec le brochage, les prises, les valeurs et la nomenclature, en A3. |
| [Fiche de mise en service](hardware/manuel/Fiche_mise_en_service_SwitchTrack_v1.0.pdf) | Les neuf parties, à imprimer et à remplir. |
| [Rapport de conception](hardware/RAPPORT_SwitchTrack_v1.0.md) | Chaque choix, chaque défaut trouvé et sa correction. |
| [Vue 3D de la carte](hardware/vue3d/SwitchTrack_3D.html) | À télécharger et à ouvrir dans un navigateur. |
| [Protocole](docs/protocole.md) | Tous les messages entre un module et le serveur. |
| [Essais](docs/essais.md) | Ce qui est essayé, et ce qui ne l'est pas. |
| [Premiers essais du firmware](docs/essais-carte-v1.md) | Ce qu'il faut vérifier sur la carte v1.0, dans l'ordre. |
| [Vérin simulé](docs/verin-simulation.md) | D'où viennent les seuils du vérin. |
| [Serveur](tools/banc/README.md) | Ses réglages, ses ports, ses essais. |

## Les révisions de la carte {#revisions}

La carte garde le nom **v1.0** jusqu'à sa première fabrication.

!tableau revisions

## Les éditions de ce manuel {#editions}

| Édition | Date | Contenu |
|---|---|---|
| A | 27/12/2026 | Description de la carte. |
| B | 30/12/2026 | Montage, câblage, programmes, pages de conduite, dépannage. Carte à jour. Firmware `carte-v1` : charge, étalonnage, auto-réglage. |
| C | 30/12/2026 | Alimentation de la carte refaite : 6 V au vérin sur USB, courant réglé sur la prise, second surveillant de charge, nouveau brochage. |

## Licences {#licences}

- **Le matériel**, dossier `hardware` : matériel libre, [CERN-OHL-S v2](hardware/LICENSE). On peut l'étudier, le modifier, le fabriquer et le vendre, à condition de publier ses modifications sous la même licence.
- **Le programme, les pages et le reste du dépôt** : [LICENCE](LICENCE) à la racine. Il n'est pas libre. Le public peut consulter le code, l'étudier à des fins éducatives et signaler des bugs. Il lui est interdit de l'utiliser en production, même sans but commercial, de le copier, de le modifier, de le redistribuer ou de s'en servir dans d'autres projets. Seul le texte de ce fichier fait foi.
- Le nom et le logo MicroCoaster ne sont couverts par aucune des deux.

!html
<section class="a3">
!fin

# Schéma, page 1 : commande, alimentation, vérin {#schema-1 annexe}

!html
</section>
!fin

!html
<section class="a3">
!fin

# Schéma, page 2 : accus, chargeur, détecteurs {#schema-2 annexe}

!html
</section>
<section class="a3">
!fin

# Schéma, page 3 : limite USB, surveillant de charge {#schema-3 annexe}

!html
</section>
!fin
