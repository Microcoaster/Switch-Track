<div align="center">

<p>
  <img src="docs/langues/fr-on.png" alt="Français, page affichée" width="150" />
  <a href="README.en.md"><img src="docs/langues/en-off.png" alt="Read this page in English" width="150" /></a>
</p>

<img src="docs/banniere.png?v=4" alt="MicroCoaster Switch Track : le module d'aiguillage, sa carte, sa maquette 3D et son firmware. ESP32, USB-C, deux accus 18650, quatre couches, 189 composants, matériel libre, version 1.0." width="100%">

**Le module d'aiguillage de MicroCoaster au complet :**<br>
**sa carte électronique, sa maquette 3D, son firmware.**

</div>

<img src="docs/schemas/cycle.webp" alt="Animation 3D d'un cycle complet de l'aiguillage. Une vue large montre le circuit : le train arrive, traverse l'aiguillage, monte dans le spike, s'arrête et redescend en arrière ; entre-temps la table a glissé sur le côté et le train repart par l'autre voie. Trois plans rapprochés suivent le même instant : l'aiguillage, la carte et ses LED, et le spike." width="100%">

Switch Track est le module d'aiguillage de MicroCoaster : un vérin électrique fait glisser la portion de voie mobile sur le côté, et le train prend la voie choisie. L'animation ci-dessus montre un cycle complet en 3D, construit avec les vraies pièces du kit : le train arrive, monte dans le spike, redescend en arrière, et repart par l'autre voie parce que l'aiguillage a bougé entre-temps.

Ce dépôt contient le module entier, en trois parties :

| | Partie | État |
|---|---|---|
| **Carte** | La carte électronique, version 1.0 : 100 × 60 mm, quatre couches, 189 composants, avec tous les fichiers pour la fabriquer. | Conçue et relue à fond. **Pas encore fabriquée** : aucun exemplaire n'a été mis sous tension. |
| **Maquette 3D** | Le module sur son circuit, avec la carte sur son support, le câblage, le train et le spike. | Faite. C'est elle que montrent l'animation et les images de cette page. |
| **Firmware** | Le programme de l'ESP32, qui pilote le vérin, surveille les accus et parle au contrôleur. | **En cours d'écriture** pour la carte v1.0. La section [Le logiciel](#logiciel) dit ce qu'il fera. |

<img src="docs/sections/s00.png" alt="00 Sommaire" width="100%">

<p align="center">
  <a href="#en-bref"><img src="docs/sommaire/01.png" alt="01 La carte en bref" width="31%"></a>
  <a href="#principe"><img src="docs/sommaire/02.png" alt="02 Le principe" width="31%"></a>
  <a href="#module-3d"><img src="docs/sommaire/03.png" alt="03 Le module en 3D" width="31%"></a>
  <a href="#tour"><img src="docs/sommaire/04.png" alt="04 Le tour de la carte" width="31%"></a>
  <a href="#vue-3d"><img src="docs/sommaire/05.png" alt="05 La carte en 3D" width="31%"></a>
  <a href="#energie"><img src="docs/sommaire/06.png" alt="06 L'énergie" width="31%"></a>
  <a href="#charge"><img src="docs/sommaire/07.png" alt="07 La charge" width="31%"></a>
  <a href="#couches"><img src="docs/sommaire/08.png" alt="08 Quatre couches" width="31%"></a>
  <a href="#brochage"><img src="docs/sommaire/09.png" alt="09 Le brochage" width="31%"></a>
  <a href="#methode"><img src="docs/sommaire/10.png" alt="10 La méthode" width="31%"></a>
  <a href="#fichiers"><img src="docs/sommaire/11.png" alt="11 Les fichiers" width="31%"></a>
  <a href="#logiciel"><img src="docs/sommaire/12.png" alt="12 Le logiciel" width="31%"></a>
  <a href="#protocole"><img src="docs/sommaire/13.png" alt="13 Le protocole" width="31%"></a>
  <a href="#mise-en-service"><img src="docs/sommaire/14.png" alt="14 Mise en service" width="31%"></a>
  <a href="#ecosysteme"><img src="docs/sommaire/15.png" alt="15 Écosystème et licences" width="31%"></a>
</p>

<a id="en-bref"></a>
<img src="docs/sections/s01.png" alt="01 La carte en bref" width="100%">

<img src="docs/schemas/en-bref.png" alt="Neuf points. Un aiguillage motorisé : un vérin linéaire 6 V déplace la voie mobile, la carte l'alimente dans un sens ou dans l'autre, jusqu'à 1,1 A. Trois façons de commander : le bouton SWITCH de la carte, deux boutons déportés, ou le contrôleur par Wi-Fi. Deux détecteurs de passage : lame souple ou capteur à effet Hall 3 V, sur deux borniers protégés contre les erreurs de câblage. Deux accus, un chargeur : deux accus 18650 en série sous la carte, rechargés par l'USB-C, et la carte fonctionne pendant la charge. Une charge sous double verrou : sans logiciel qui mesure chaque accu, la carte ne charge pas. Des protections en série : fusibles, accu monté à l'envers, surcharge, décharge profonde, court-circuit, température, équilibrage. Sept LED : alimentation, charge, Wi-Fi, train, défaut, gauche, droite. 100 × 60 mm : quatre couches, 189 composants, 87 références, toutes avec leur numéro LCSC. Relue, pas encore fabriquée : zéro erreur aux contrôles, 113 liaisons sur 113 identiques entre schéma et cuivre, aucune carte mise sous tension." width="100%">

<a id="principe"></a>
<img src="docs/sections/s02.png" alt="02 Le principe" width="100%">

Le module ne décide rien. Il reçoit un ordre de position, actionne le vérin, vérifie que la position est atteinte, et rend compte. C'est le contrôleur qui sait si la voie en aval est libre et si le changement est autorisé.

<img src="docs/schemas/aiguillage.svg" alt="Animation de principe. Une voie arrive par la gauche et se sépare en deux : une voie déviée qui monte et une voie directe. Une lame blanche, poussée par le vérin placé sous la voie, relie l'entrée à l'une des deux. Lame à gauche : la LED LEFT est allumée, un train passe et prend la voie déviée. Le vérin déplace la lame, son courant est mesuré. Lame à droite : la LED RIGHT est allumée, le train suivant prend la voie directe. Deux détecteurs, SENSOR 1 avant l'aiguillage et SENSOR 2 après, s'allument au passage du train." width="100%">

<img src="docs/schemas/principe.png" alt="Quatre étapes. Ordre reçu : le bouton SWITCH, un bouton déporté ou le contrôleur, par Wi-Fi, demande un changement de voie. Pont réveillé : le DRV8876 sort de veille et alimente le vérin dans le bon sens, courant limité. Fin de course : le vérin s'arrête seul sur sa butée, la carte voit son courant retomber, la position est atteinte. Repos : le pont se rendort, la LED LEFT ou RIGHT reste allumée, et sans ordre rien ne bouge." width="100%">

Le vérin possède ses propres butées : arrivé au bout, il se coupe tout seul. La carte n'a donc pas besoin de capteur de position. Elle mesure le courant du vérin, et quand il retombe, elle sait que la lame est arrivée.

<a id="module-3d"></a>
<img src="docs/sections/s03.png" alt="03 Le module en 3D" width="100%">

Le module entier est modélisé en 3D avec les vraies pièces MicroCoaster : les rails, les supports et leurs joints, les plaques de sol, le train, et le bloc d'aiguillage avec son vérin. La carte v1.0 y est posée telle qu'elle a été conçue, composant par composant.

<img src="docs/schemas/module-3d.jpg" alt="Vue large de la maquette 3D : le circuit sur ses plaques de sol, l'aiguillage et sa passerelle au milieu, et le train en haut du spike vertical tenu par son treillis de poutres." width="100%">

<img src="docs/schemas/plans-3d.jpg" alt="Six plans rapprochés de la maquette 3D : le train sur l'aiguillage, le train, le train dans le spike, la carte et ses LED allumées, la carte sur son support sous la voie, et les fils qui vont du vérin et du détecteur aux borniers de la carte." width="100%">

La carte est logée sous la voie, sur un support imprimé qui se serre sur les deux barres de la plateforme du bloc : quatre vis tiennent la carte, les deux accus pendent dessous, et les LED et les boutons regardent vers l'extérieur. Deux fils vont du vérin au bornier `ACTUATOR`, et un câble va du détecteur de passage, placé sous la voie à la sortie de l'aiguillage, au bornier `SENSOR 1`.

> [!NOTE]
> Le support, le câblage et la place du détecteur sont une proposition dessinée dans la maquette : ils n'ont pas encore été imprimés ni montés sur un vrai module.

<a id="tour"></a>
<img src="docs/sections/s04.png" alt="04 Le tour de la carte" width="100%">

Les prises sont toutes sur le même bord, les boutons et les LED sur le bord opposé, et l'antenne de l'ESP32 dépasse de la carte pour ne pas être gênée par le cuivre.

<img src="docs/schemas/carte.png" alt="La carte vue de dessus, avec quinze repères numérotés. Sur le bord du haut, de gauche à droite : 01 la prise USB-C, 02 le connecteur BUTTONS, 03 les deux borniers SENSOR, 04 le bornier ACTUATOR. À gauche : 06 le chargeur et 05 le module ESP32. Au centre : 07 la protection d'entrée, 08 le sélecteur de source, 15 les boutons BOOT et RESET. À droite : 09 le pont en H et 10 les équilibreurs. En bas : 11 le régulateur 3,3 V, 12 la rangée de sept LED, 13 l'interrupteur OFF/ON et 14 le bouton SWITCH." width="100%">

<img src="docs/schemas/reperes.png" alt="La légende des quinze repères. 01 Prise USB-C, USB1 : entrée 5 V, recharge les accus et programme l'ESP32. 02 BUTTONS, J2 : quatre contacts pour deux boutons déportés, A et B. 03 SENSOR 1 et 2, J3 et J4 : deux détecteurs de passage, lame souple ou effet Hall 3 V. 04 ACTUATOR, J1 : sortie vers le vérin linéaire 6 V à deux fils. 05 ESP32, U1 : commande, mesures et Wi-Fi. 06 Chargeur, U101 : BQ25886, élève le 5 V de l'USB pour charger les deux accus en série. 07 Protection d'entrée, F1, F2 et U7 : fusibles, transistors contre un accu à l'envers, fusible électronique 2 A. 08 Sélecteur de source, U3 : TPS2121, choisit seul entre l'USB et les accus, sans coupure. 09 Pont en H, U10 : DRV8876, alimente le vérin dans un sens ou dans l'autre et mesure son courant. 10 Équilibreurs, U102 et U103 : un par accu, dérive le courant de charge au-dessus de 4,20 V. 11 Régulateur 3,3 V, U4 : TPS62130. 12 Sept LED : POWER, CHARGE, WIFI, TRAIN, ERR, LEFT et RIGHT. 13 OFF/ON, SW3 : interrupteur général. 14 SWITCH, SW4 : commande locale de l'aiguillage. 15 BOOT et RESET, SW2 et SW1 : inutiles en usage normal." width="100%">

<a id="vue-3d"></a>
<img src="docs/sections/s05.png" alt="05 La carte en 3D" width="100%">

La carte existe en trois dimensions avant d'exister en vrai : chaque composant est modélisé à sa place, à sa taille, avec sa hauteur. L'animation ci-dessous fait tourner cette maquette.

<img src="docs/schemas/rotation.webp" alt="La carte Switch Track en 3D, qui fait un tour complet sur elle-même : le dessus avec ses composants, le module ESP32 dont l'antenne dépasse du bord, les borniers et la prise USB-C sur le bord arrière, puis le dessous avec les deux logements d'accus 18650." width="100%">

<img src="docs/schemas/vues.png" alt="Quatre vues de la maquette 3D. Dessus : la carte verte et tous ses composants. Dessous, accus en place : les deux accus 18650 bleus couchés côte à côte dans leurs logements. Les deux logements : la carte vue par en dessous, de trois quarts. De profil : la carte posée sur ses deux logements, les borniers et le condensateur qui dépassent au-dessus." width="100%">

Elle a servi à trois choses :

- **Vérifier l'encombrement.** Les deux logements d'accus tiennent sous la carte sans toucher les soudures des borniers, et rien ne dépasse du contour de 100 × 60 mm, sauf l'antenne, exprès.
- **Vérifier l'accès.** La prise USB-C, les borniers et le connecteur des boutons sont sur le même bord ; l'interrupteur et le bouton `SWITCH` restent accessibles au doigt.
- **Montrer la carte.** La vue se manipule à la souris : tourner, zoomer, afficher ou masquer les accus et les noms des composants.

Pour la manipuler soi-même, télécharger [`hardware/vue3d/SwitchTrack_3D.html`](hardware/vue3d/SwitchTrack_3D.html) et l'ouvrir dans un navigateur : c'est un seul fichier, sans installation.

<a id="energie"></a>
<img src="docs/sections/s06.png" alt="06 L'énergie" width="100%">

Deux sources, l'USB-C et les deux accus, et un sélecteur qui passe de l'une à l'autre sans coupure. La carte fonctionne pendant la charge, et continue quand on débranche le câble.

<img src="docs/schemas/energie.svg" alt="Animation de la circulation de l'énergie, en trois situations qui s'enchaînent. Sur USB : le courant va de la prise USB-C au sélecteur TPS2121, puis au BUS, qui alimente d'un côté le pont en H et le vérin, de l'autre le régulateur 3,3 V et l'ESP32 ; le chargeur est sous tension mais la charge reste bloquée. USB, charge autorisée : l'ESP32 a mesuré chaque accu et donne ses deux autorisations, IO17 et IO2, et le chargeur BQ25886 charge les accus. Sur accus : le courant part des accus, traverse la protection puis le sélecteur, et le BUS suit la tension des accus, de 5 à 8,4 V." width="100%">

Entre les accus et le reste de la carte, les protections s'enchaînent : chacune couvre une panne différente, et aucune ne dépend du logiciel.

<img src="docs/schemas/protections.png" alt="Six protections. Surcharge et décharge : le HY2120 coupe le fil négatif des accus en cas de surcharge, de décharge profonde ou de court-circuit. Équilibrage : un HY2213 par accu dérive le courant au-dessus de 4,20 V. Accu à l'envers : la liaison ne se ferme que si chaque accu est dans le bon sens. Température : une sonde entre les deux logements réduit puis suspend la charge. Fusibles : 5 A, puis réarmable, puis électronique 2 A, avec une limite à 2,2 A au sélecteur. Verrous de charge : aucune panne unique d'un composant ne permet une charge sans surveillance." width="100%">

<a id="charge"></a>
<img src="docs/sections/s07.png" alt="07 La charge" width="100%">

Charger deux accus lithium en série sans les surveiller est dangereux. La carte part donc du principe inverse : **par défaut, elle ne charge pas**. Il faut deux autorisations distinctes, données par un logiciel en marche, pour que le chargeur démarre.

<img src="docs/schemas/verrou.png" alt="Le double verrou. IO17, CHG_EN, à 1 : agit sur la broche d'arrêt du chargeur, par le transistor Q7. IO2, CHG_EN2, à 1 : agit sur l'entrée de la sonde de température, par Q8 et Q9. Les deux passent par une fonction ET : la charge n'est autorisée que si les deux sont données, par un logiciel en marche qui mesure chaque accu. Par défaut, les deux sont à 0 et la charge est bloquée." width="100%">

<img src="docs/schemas/charge.png" alt="Les quatre états. IO17 à 0 et IO2 à 0 : charge bloquée, c'est l'état par défaut, ESP32 éteint, en réinitialisation, en téléversement, ou interrupteur sur OFF. IO17 à 1 et IO2 à 0 : charge suspendue, le chargeur se croit hors température et garde ses minuteries. IO17 à 0 et IO2 à 1 : chargeur arrêté, ses minuteries sont remises à zéro. IO17 à 1 et IO2 à 1 : charge autorisée, le seul cas où elle démarre." width="100%">

Les deux verrous n'agissent pas au même endroit du chargeur. Si l'un des deux transistors tombe en panne, ou si une broche de l'ESP32 reste collée, l'autre verrou tient encore.

<a id="couches"></a>
<img src="docs/sections/s08.png" alt="08 Quatre couches" width="100%">

La carte est un empilement de quatre feuilles de cuivre, 1,6 mm d'épaisseur au total. Voici le vrai cuivre de chacune, tiré des fichiers de fabrication.

<img src="docs/schemas/couches-eclatees.png" alt="Vue éclatée des quatre couches de cuivre, écartées les unes des autres. 1, le dessus, en blanc : les pistes et les pastilles de tous les composants. 2, la première couche interne : un plan de masse presque plein, seulement percé par les traversées. 3, la seconde couche interne : quelques pistes de signaux. 4, le dessous : un plan de masse, des pistes de puissance et les pastilles des logements d'accus." width="100%">

<img src="docs/schemas/couches.png" alt="1 Dessus : composants, puissance, signaux, plan de masse de remplissage. 2 Interne 1 : plan de masse continu, d'un seul tenant. 3 Interne 2 : signaux. 4 Dessous : puissance, signaux, plan de masse, logements d'accus." width="100%">

- **Le plan de masse n'est jamais coupé.** La couche 2 est d'un seul tenant : chaque courant retrouve son chemin de retour juste sous sa piste.
- **La puissance a de la place.** Les pistes qui portent le courant du vérin et des accus font 1 mm de large.
- **Le reste est fin.** Piste et isolement de 0,15 mm au plus serré, 653 traversées.

<a id="brochage"></a>
<img src="docs/sections/s09.png" alt="09 Le brochage" width="100%">

Ce que l'ESP32 commande, et ce qu'il mesure. C'est la carte de référence pour écrire le logiciel.

<img src="docs/schemas/brochage.png" alt="Le brochage de l'ESP32. Sorties : GPIO 25, IN1 du DRV8876, vérin dans un sens ; GPIO 26, IN2, vérin dans l'autre sens ; GPIO 27, NSLEEP, réveil du pont, à 0 au repos ; GPIO 17, CHG_EN, première autorisation de charge ; GPIO 2, CHG_EN2, seconde autorisation de charge ; GPIO 22, LED WIFI verte ; GPIO 23, LED TRAIN blanche ; GPIO 15, LED ERR rouge ; GPIO 13, LED LEFT verte ; GPIO 33, LED RIGHT jaune ; toutes les LED s'allument à 0. Entrées : GPIO 36, courant du vérin, 2,2 V par ampère ; GPIO 34, défaut du pont, 0 = défaut ; GPIO 21, témoin du chargeur, 0 = en charge ; GPIO 39, tension des deux accus, divisée par 5,545 ; GPIO 32, tension de l'accu du bas, divisée par 2 ; GPIO 35, source utilisée, 1 = USB ; GPIO 16, fusible électronique, 0 = défaut ; GPIO 4, bouton SWITCH ; GPIO 18, bouton déporté A ; GPIO 19, bouton déporté B ; GPIO 14, détecteur 1 ; GPIO 5, détecteur 2 ; boutons et détecteurs sont actifs à 0." width="100%">

Les LED `POWER` et `CHARGE` ne passent pas par l'ESP32 : elles s'allument toutes seules. La broche `IO12` ne doit pas être utilisée.

<a id="methode"></a>
<img src="docs/sections/s10.png" alt="10 La méthode" width="100%">

Une carte juste plutôt qu'une carte vite faite. Elle n'a pas été dessinée une fois puis envoyée : elle a été relue, corrigée, puis relue encore.

<img src="docs/schemas/methode.png" alt="Six étapes. 01 Relire le schéma : chaque circuit comparé à la notice de son fabricant, puis corrigé dans une copie du projet. 02 Décider : quatre couches, USB-C et deux accus, chargeur embarqué, interrupteur général, chaque choix est tranché par l'auteur. 03 Placer et router : par scripts dans EasyEDA Pro, avec son routeur puis des tracés calculés un par un. 04 Faire relire : deux passes à dix relecteurs indépendants, charge, brochages, nomenclature, routage, thermique, mécanique. 05 Tout corriger : un problème bloquant, une dizaine de sérieux, une vingtaine de mineurs, tous corrigés puis relus. 06 Vérifier les fichiers : chaque liaison reconstruite à partir du cuivre des Gerber, puis comparée au schéma." width="100%">

Le résultat : zéro erreur au contrôle du schéma, zéro erreur au contrôle du tracé, et 113 liaisons sur 113 identiques entre le schéma et le cuivre réellement gravé. Le détail est dans le [rapport de conception](hardware/RAPPORT_SwitchTrack_v1.0.md).

Ce que cette méthode ne remplace pas : une carte sur l'établi. Tant qu'aucun exemplaire n'a été fabriqué et mesuré, la carte reste une carte vérifiée sur le papier. La [fiche de tests](hardware/FICHE_TESTS_SwitchTrack_v1.0.md) dit quoi mesurer, dans quel ordre, à la première mise sous tension.

<a id="fichiers"></a>
<img src="docs/sections/s11.png" alt="11 Les fichiers" width="100%">

Tout ce qu'il faut pour comprendre la carte, la modifier ou la faire fabriquer est dans [`hardware/`](hardware/).

- **Le manuel** : [`Manuel_SwitchTrack_v1.0.pdf`](hardware/Manuel_SwitchTrack_v1.0.pdf), et sa version anglaise [`Manual_SwitchTrack_v1.0_EN.pdf`](hardware/Manual_SwitchTrack_v1.0_EN.pdf).
- **Le schéma** : [`Schema_SwitchTrack_v1.0.pdf`](hardware/schema/Schema_SwitchTrack_v1.0.pdf), deux pages, la carte puis les accus et leur chargeur.
- **La fabrication** : dans [`fabrication_v1/`](hardware/fabrication_v1/), les Gerber, la nomenclature avec les numéros LCSC, le fichier de placement, la liste des liaisons et le plan de la carte.
- **Le projet** : [`MicroCoaster-SwitchTrack.eprj2`](hardware/easyeda/MicroCoaster-SwitchTrack.eprj2), à ouvrir avec EasyEDA Pro.
- **La vue 3D** : [`SwitchTrack_3D.html`](hardware/vue3d/SwitchTrack_3D.html), à télécharger et à ouvrir dans un navigateur.
- **Les essais** : la [fiche de tests](hardware/FICHE_TESTS_SwitchTrack_v1.0.md) et son [programme d'essai](hardware/tests/SwitchTrack_test/), à utiliser à la première mise sous tension.
- **Le rapport** : [`RAPPORT_SwitchTrack_v1.0.md`](hardware/RAPPORT_SwitchTrack_v1.0.md), toutes les décisions et toutes les vérifications.

<details>
<summary><b>Faire fabriquer la carte</b></summary>

<br>

Les fichiers de `fabrication_v1/` sont au format attendu par JLCPCB : l'archive Gerber pour le circuit, la nomenclature (`BOM`) et le placement (`CPL`) pour le montage des composants. Carte de 100 × 60 mm, quatre couches, 1,6 mm.

Avant de valider une commande, comparer l'image de placement que montre le fabricant avec le plan de la carte : l'orientation de chaque composant polarisé se vérifie à ce moment-là, pas après.

Les deux accus 18650 et le vérin ne font pas partie de la commande.

</details>

<a id="logiciel"></a>
<img src="docs/sections/s12.png" alt="12 Le logiciel" width="100%">

> [!WARNING]
> Le programme présent dans ce dépôt, en version 2.0.0, vise le montage précédent : un DRV8871 sur les broches 21 et 22, deux LED sur les broches 2 et 4. **Il ne doit pas être téléversé tel quel sur la carte v1.0**, dont les broches diffèrent : la broche 2, par exemple, y est une autorisation de charge.

Le firmware de la carte v1.0 est **en cours d'écriture**. Ce qu'il fera, vu de l'utilisateur :

- **Boutons.** `SWITCH` sur la carte fait basculer la voie ; sur la télécommande, le bouton A choisit la gauche, le bouton B la droite. Ils marchent toujours, même sans Wi-Fi et sans contrôleur.
- **Train sur l'aiguillage.** Le détecteur branché sur `SENSOR 1` allume la LED `TRAIN`, prévient le contrôleur, et interdit tout mouvement tant qu'un train est sur l'aiguillage.
- **Charge.** Elle démarre toute seule dès que l'USB-C est branché, et le niveau des accus est envoyé à la WebApp.
- **LED.** `WIFI`, `TRAIN`, `ERR`, `LEFT` et `RIGHT` montrent toujours l'état réel de la carte.

La carte lui impose aussi six règles, qui viennent directement de son électronique :

<img src="docs/schemas/exigences.png" alt="Six exigences. Au démarrage : les deux autorisations de charge à 0 avant toute autre chose, et le chien de garde activé. Charger : seulement si chaque accu est à 3,0 V ou plus, arrêt à 4,20 V au repos, reprise sous 4,15 V, douze heures au plus. Bouger : le pont réveillé uniquement pendant un mouvement, et 6 V en moyenne au plus sur le vérin. Fin de course : courant du vérin sous 50 mA pendant 50 ms, avec une durée maximale par mouvement. Sur accus : aucun mouvement sous 7,0 V au total. Défaut : arrêt immédiat et signalement si le pont ou le fusible électronique se plaint." width="100%">

Ce qui ne change pas : la configuration au premier démarrage par portail captif, la liaison avec le contrôleur, et les messages échangés. Les trois sections qui suivent décrivent le programme actuel, et ce protocole sera conservé.

<a id="protocole"></a>
<img src="docs/sections/s13.png" alt="13 Le protocole" width="100%">

Le module s'authentifie à la connexion, puis échange en JSON, par WebSocket.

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

<img src="docs/schemas/commandes.png" alt="Trois commandes. switch_left : bascule la voie vers la gauche, accepte aussi left et switch_to_A. switch_right : bascule la voie vers la droite, accepte aussi right et switch_to_B. get_position : retourne la position courante sans actionner le vérin." width="100%">

Le module répond à chaque commande et envoie une télémétrie périodique avec sa position et son temps de fonctionnement. La position est aussi remontée à chaque connexion, pour que le serveur ne se désynchronise jamais de la réalité du circuit.

`SERVER_USE_SSL` choisit entre `ws` et `wss`. Sur un réseau local de développement, `ws` suffit. En production, ou dès que le serveur est joignable au-delà du réseau domestique, passez en `wss` : sans chiffrement, le secret d'authentification du module circule en clair.

<a id="mise-en-service"></a>
<img src="docs/sections/s14.png" alt="14 Mise en service" width="100%">

Cette section concerne le programme actuel, sur le montage précédent.

Copiez d'abord [`include/env.h.example`](include/env.h.example) en `include/env.h` et renseignez-le : identifiants du portail de secours, identité du module et son secret. Ce fichier n'est pas versionné, et sans lui le programme ne compile pas.

Nécessite [PlatformIO](https://platformio.org/) dans Visual Studio Code.

```bash
pio run                  # compilation
pio run -t upload        # téléversement du programme
pio run -t uploadfs      # téléversement du portail vers LittleFS
pio device monitor       # console série, 115200 bauds
```

1. Alimenter le module. Il crée un point d'accès Wi-Fi.
2. S'y connecter et ouvrir `http://192.168.4.1`.
3. Renseigner le réseau de destination.
4. Le module redémarre, rejoint le réseau et s'annonce auprès du serveur.

Les identifiants Wi-Fi restent en mémoire du module, jamais dans le dépôt.

<a id="ecosysteme"></a>
<img src="docs/sections/s15.png" alt="15 Écosystème, licences et auteur" width="100%">

```ini
links2004/WebSockets        ; liaison avec le contrôleur
bblanchon/ArduinoJson       ; messages échangés
ayresnet/AyresWiFiManager   ; portail captif et reconnexion
```

Système de fichiers embarqué : **LittleFS**, il héberge les pages du portail. Le socle commun à tous les modules est le [WiFi Manager](https://github.com/Microcoaster/MicroCoaster_WifiManager), le [Banc LED](https://github.com/Microcoaster/ESP-32-led) en est la version d'essai sans mécanique, et le pilotage se fait depuis la [WebApp](https://github.com/Microcoaster/MicroCoasterWebApp).

**Deux licences.** Les fichiers de la carte, dans [`hardware/`](hardware/), sont du matériel libre, sous [CERN-OHL-S v2](hardware/LICENSE). Le reste du dépôt, dont le programme, suit la [licence du dépôt](LICENCE).

Les images de cette page ne sortent d'aucun logiciel de dessin : ce sont des pages HTML capturées par Chrome et des SVG écrits par un script, rangés dans [`docs/tools/`](docs/tools/). Changer un texte, c'est changer une ligne.

---

<sub>MicroCoaster · Auteur : Cybertrist</sub>
