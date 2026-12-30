<h1 align="center" id="switch-track">Switch Track</h1>

<p align="center">
  Le module d'aiguillage motorisé de MicroCoaster, un circuit de montagnes russes miniatures.<br>
  La mécanique, la carte de commande, le firmware et l'application web.
</p>

<p align="center"><a href="README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/boutons/francais-actif-dark.svg"><img src="docs/img/boutons/francais-actif.svg" alt="Français" height="40"></picture></a>&nbsp; <a href="README.en.md"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/boutons/english-dark.svg"><img src="docs/img/boutons/english.svg" alt="English" height="40"></picture></a></p>

<p align="center"><img src="docs/img/3d/module-large.jpg" alt="L'aiguillage dans un circuit : un petit train blanc passe sur la voie courbe, la carte verte est sous la voie" width="100%"></p>
<p align="center"><em>Figure 1. Le Switch Track dans son circuit : un train prend la voie déviée, au-dessus de la carte de commande.</em></p>

Un petit vérin électrique fait glisser une portion de voie de 30 mm, et le train part tout droit ou prend l'autre branche. Une carte ESP32 commande le mouvement, surveille les trains et répond à une page web ouverte sur un ordinateur de la maison.

<p align="center"><a href="docs/anim/bascule-4k.mp4?raw=true"><picture><source type="image/avif" srcset="docs/anim/bascule.avif"><img src="docs/anim/bascule.webp" alt="La table glisse d'un côté à l'autre et change la voie alignée avec les rails" width="100%"></picture></a></p>
<p align="center"><em>Figure 2. La table coulisse de <code>LEFT</code> à <code>RIGHT</code> puis revient, poussée par la tige du vérin. Un changement de voie dure ici 1,2 s, la durée que simule le programme de l'ESP32 nu.</em></p>

Un clic sur une animation de cette page télécharge sa version 4K, à 60 images par seconde (MP4, H.265).

| En bref | |
|---|---|
| **Ce que c'est** | Un aiguillage qui change de voie sur ordre, ou tout seul derrière le train. |
| **Comment ça marche** | Un vérin 6 V pousse une table qui porte deux morceaux de voie, un droit et un courbe. Un détecteur posé entre les rails compte les trains et verrouille la table quand il en passe un. |
| **Ce que contient ce dépôt** | La carte v1.0 prête à fabriquer, le firmware de l'ESP32, le serveur et ses pages, la maquette 3D, le manuel et les outils qui dessinent toutes les images. |
| **Où en est le projet** | Conçu et simulé de bout en bout. Le détail est en bas de page, dans **État du projet**. |

<table align="center">
<tr><th>Le module</th></tr>
<tr><td align="center"><a href="#à-quoi-il-sert"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/boutons/section-utilite-dark.svg"><img src="docs/img/boutons/section-utilite.svg" alt="À quoi il sert" height="40"></picture></a>&nbsp; <a href="#comment-il-bascule"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/boutons/section-bascule-dark.svg"><img src="docs/img/boutons/section-bascule.svg" alt="Comment il bascule" height="40"></picture></a>&nbsp; <a href="#le-mécanisme-et-le-montage"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/boutons/section-mecanisme-dark.svg"><img src="docs/img/boutons/section-mecanisme.svg" alt="Le mécanisme et le montage" height="40"></picture></a></td></tr>
<tr><th>La carte</th></tr>
<tr><td align="center"><a href="#la-carte-de-commande"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/boutons/section-carte-dark.svg"><img src="docs/img/boutons/section-carte.svg" alt="La carte de commande" height="40"></picture></a>&nbsp; <a href="#lénergie"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/boutons/section-energie-dark.svg"><img src="docs/img/boutons/section-energie.svg" alt="L'énergie" height="40"></picture></a>&nbsp; <a href="#la-charge"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/boutons/section-charge-dark.svg"><img src="docs/img/boutons/section-charge.svg" alt="La charge" height="40"></picture></a>&nbsp; <a href="#prises-led-et-boutons"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/boutons/section-prises-dark.svg"><img src="docs/img/boutons/section-prises.svg" alt="Prises, LED et boutons" height="40"></picture></a>&nbsp; <a href="#le-brochage-de-lesp32"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/boutons/section-brochage-dark.svg"><img src="docs/img/boutons/section-brochage.svg" alt="Le brochage" height="40"></picture></a></td></tr>
<tr><th>Le logiciel</th></tr>
<tr><td align="center"><a href="#le-firmware"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/boutons/section-firmware-dark.svg"><img src="docs/img/boutons/section-firmware.svg" alt="Le firmware" height="40"></picture></a>&nbsp; <a href="#lapplication-web"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/boutons/section-web-dark.svg"><img src="docs/img/boutons/section-web.svg" alt="L'application web" height="40"></picture></a>&nbsp; <a href="#le-protocole"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/boutons/section-protocole-dark.svg"><img src="docs/img/boutons/section-protocole.svg" alt="Le protocole" height="40"></picture></a>&nbsp; <a href="#la-sécurité"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/boutons/section-securite-dark.svg"><img src="docs/img/boutons/section-securite.svg" alt="La sécurité" height="40"></picture></a></td></tr>
<tr><th>Le dépôt</th></tr>
<tr><td align="center"><a href="#construire-le-sien"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/boutons/section-construire-dark.svg"><img src="docs/img/boutons/section-construire.svg" alt="Construire le sien" height="40"></picture></a>&nbsp; <a href="#ce-que-contient-le-dépôt"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/boutons/section-depot-dark.svg"><img src="docs/img/boutons/section-depot.svg" alt="Contenu du dépôt" height="40"></picture></a>&nbsp; <a href="#refaire-les-images"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/boutons/section-images-dark.svg"><img src="docs/img/boutons/section-images.svg" alt="Refaire les images" height="40"></picture></a>&nbsp; <a href="#état-du-projet"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/boutons/section-etat-dark.svg"><img src="docs/img/boutons/section-etat.svg" alt="État du projet" height="40"></picture></a>&nbsp; <a href="#licences"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/boutons/section-licences-dark.svg"><img src="docs/img/boutons/section-licences.svg" alt="Licences" height="40"></picture></a></td></tr>
</table>

## À quoi il sert

MicroCoaster est un circuit de montagnes russes miniatures, en rails imprimés et en petits trains. Le Switch Track est l'endroit où la voie se sépare en deux. Dans le circuit ci-dessous, la voie directe monte dans un *spike*, une voie verticale en cul-de-sac : le train y grimpe en marche arrière, redescend et repart en avant.

<p align="center"><img src="docs/img/3d/circuit.jpg" alt="Un circuit miniature : l'aiguillage au centre, une voie verticale derrière lui et une boucle sur le côté" width="100%"></p>
<p align="center"><em>Figure 3. Le module dans un circuit : la voie droite monte dans le spike, l'autre branche part sur le côté.</em></p>

C'est ce qui rend l'aiguillage nécessaire. Une fois le train passé, la table change de voie derrière lui, et il ne revient pas par où il est arrivé. Le module sait faire quatre enchaînements, réglables par deux nombres :

| Situation | Passages avant, puis après | Ce qui se passe |
|---|:---:|---|
| **Passage puis marche arrière** | 1 puis 1 | Le train passe et s'arrête plus loin. La table change derrière lui. Il revient par l'autre voie. |
| **Spike derrière le train** | 1 puis 2 | La table change derrière le train. Il recule dans le spike, puis repart en avant. |
| **Va-et-vient puis sortie** | 2 à 9 puis 1 | Le train passe plusieurs fois sur la même voie, puis la table lui ouvre la sortie. |
| **Alternance** | 1 puis 0 | La table change de voie après chaque train. |

## Comment il bascule

La table porte deux voies côte à côte. Le vérin la pousse ou la tire, et l'une des deux se retrouve en face des rails. Le projet appelle ces positions `LEFT` et `RIGHT`, partout : sur la carte, dans le firmware et à l'écran.

<p align="center">
  <img src="docs/img/3d/table-left.jpg" alt="Aiguillage vu de dessus, table à gauche, voie droite alignée" width="49%">
  <img src="docs/img/3d/table-right.jpg" alt="Aiguillage vu de dessus, table à droite, voie courbe alignée" width="49%">
</p>
<p align="center"><em>Figure 4. La table glisse de 30 mm. À gauche, table sur <code>LEFT</code> : le train passe tout droit. À droite, table sur <code>RIGHT</code> : la voie courbe relie la branche déviée. Un train peut passer dans les deux sens. Le détecteur, petite plaque claire entre les rails, est du côté commun.</em></p>

En mode **manuel**, le module change de voie sur ordre, puis rend compte. En mode **automatique**, il compte les passages et déroule sa séquence seul. Dans les deux cas, il refuse de bouger tant qu'un train est sur l'aiguillage.

L'animation suit la séquence « spike derrière le train ». Le train arrive par la voie déviée et sort du côté commun. La table passe sur `LEFT`, le train recule dans le spike, redescend et repart. La table revient alors sur `RIGHT`.

<p align="center"><a href="docs/anim/cycle-4k.mp4?raw=true"><picture><source type="image/avif" srcset="docs/anim/cycle.avif"><img src="docs/anim/cycle.webp" alt="Un train passe l'aiguillage, la table change de voie, le train recule dans la voie verticale puis repart" width="100%"></picture></a></p>
<p align="center"><em>Figure 5. Un cycle complet : le train franchit l'aiguillage, la table change de voie derrière lui, il recule dans le spike, redescend et repart, puis la table revient à sa place. C'est une animation : la vitesse du train n'est pas mesurée.</em></p>

## Le mécanisme et le montage

La maquette 3D reprend les pièces du kit MicroCoaster : rails, pieds, plaques de sol, bloc d'aiguillage et vérin. La carte y est placée composant par composant, d'après ses fichiers de fabrication.

**La table** est la seule partie qui bouge, avec la tige du vérin. Elle porte les deux voies et glisse sur un châssis fixe, tenu par quatre pieds sur un socle. La passerelle, derrière la voie, ne bouge pas. C'est ce que montre la figure 2.

**La carte** est suspendue sous la voie, dans un support imprimé que trois pattes vissent au châssis. Quatre vis M3 la tiennent. Ses deux accus sont dessous, au-dessus du vide, et ses prises s'ouvrent vers l'arrière du module. L'antenne de l'ESP32 pointe vers le vérin : garder les fils loin d'elle, ils réduisent la portée du Wi-Fi.

<p align="center"><img src="docs/img/3d/carte-montee.jpg" alt="L'arrière du module, la carte logée dans son support sous la voie" width="100%"></p>
<p align="center"><em>Figure 6. L'arrière du module : la carte et ses accus tiennent dans le support, sous le châssis, prises vers l'extérieur.</em></p>

**Le vérin** a deux fils et ses propres butées : arrivé au bout de sa course, il se coupe tout seul. Ses fils font une boucle souple derrière la carte, jusqu'au bornier `ACTUATOR`.

<p align="center">
  <img src="docs/img/3d/verin.jpg" alt="Le vérin électrique sous la table, tige sortie" width="49%">
  <img src="docs/img/3d/verin-right.jpg" alt="Le vérin électrique sous la table, tige rentrée" width="49%">
</p>
<p align="center"><em>Figure 7. Le vérin vu de côté, pieds, socle et carte masqués. À gauche, tige sortie, table sur <code>LEFT</code> ; à droite, tige rentrée, table sur <code>RIGHT</code>.</em></p>

**Le détecteur** affleure au fond de la voie, entre les rails, du côté commun : tous les trains passent devant lui, quelle que soit la branche. Il voit l'aimant fixé sous le train. Ses trois fils descendent derrière la carte, jusqu'au bornier `SENSOR 1`.

<p align="center"><img src="docs/img/3d/detecteur.jpg" alt="Le module vu de derrière, un petit détecteur entre les rails et ses trois fils jusqu'à la carte" width="100%"></p>
<p align="center"><em>Figure 8. Le détecteur de train est posé entre les rails, à l'entrée de l'aiguillage. Ses trois fils vont au bornier vert ; les deux fils du vérin, au bornier bleu. La passerelle est masquée pour le montrer.</em></p>

**Le câblage** tient en cinq fils :

| Fil | Prise | Borne |
|---|---|---|
| Vérin, rouge | `ACTUATOR` | `OUT2`, à gauche quand les prises sont en haut |
| Vérin, noir | `ACTUATOR` | `OUT1`, à droite |
| Détecteur, jaune | `SENSOR 1` | `S`, le signal |
| Détecteur, rouge | `SENSOR 1` | `3V`, l'alimentation |
| Détecteur, noir | `SENSOR 1` | `G`, la masse |

## La carte de commande

Une seule carte fait tout : elle alimente le vérin, charge et protège les accus, lit les détecteurs et les boutons, et porte l'ESP32. Les prises sont sur un bord, les LED et les commandes sur l'autre.

<p align="center"><img src="docs/img/3d/carte-dessus.jpg" alt="La carte de commande vue de dessus, avec tous ses composants" width="100%"></p>
<p align="center"><em>Figure 9. La carte de commande v1.0 vue de dessus : l'ESP32 à gauche, les prises en haut, les LED et l'interrupteur en bas.</em></p>

| | La carte en chiffres |
|---|---|
| **Taille** | 100 × 60 mm, 1,6 mm d'épaisseur, environ 32 mm de haut avec les accus |
| **Fixation** | 4 trous de 3,2 mm, entraxes 92 × 53 mm |
| **Circuit** | 4 couches de cuivre, 726 traversées, 130 liaisons |
| **Composants** | 232 : 205 dessus et 27 dessous (les deux supports d'accus, la sonde de température et 24 petites pièces) |
| **Microcontrôleur** | ESP32-WROOM-32E, 8 Mo de mémoire, Wi-Fi et Bluetooth |
| **Alimentation** | USB-C 5 V, ou deux accus 18650 en série, de 6,0 à 8,4 V |
| **Vérin** | 6 V, courant limité à 1,1 A |
| **Vernis** | n'importe quelle couleur du fabricant ; le vert des images n'est qu'un exemple |

Chaque fonction a sa zone, encadrée et nommée sur le circuit. Sur un téléphone, toucher un schéma l'ouvre en grand.

<a href="docs/img/schemas/reperes.png?raw=true">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/img/schemas/reperes-dark.png">
  <img src="docs/img/schemas/reperes.png" alt="Vue de dessus de la carte, chaque zone fonctionnelle reliée à son nom" width="100%">
</picture>
</a>
<p align="center"><em>Figure 10. Les fonctions de la carte, chacune avec le repère de son composant. Les organes nommés sont éclairés, le reste est assombri. L'antenne de l'ESP32 dépasse à gauche ; les deux accus sont dessous.</em></p>

<details>
<summary><b>Les puces principales</b></summary>

<br>

| Repère | Puce | Son rôle |
|---|---|---|
| `U1` | ESP32-WROOM-32E | Exécute le programme. |
| `U10` | DRV8876 | Pont en H : alimente le vérin dans les deux sens et mesure son courant. |
| `U101` | BQ25886 | Charge les deux accus depuis l'USB, et alimente toute la carte. |
| `U4` | TPS62130 | Fabrique le 3,3 V. |
| `U7` | TPS259571 | Fusible électronique de 2 A, pour toute la carte. |
| `U20` | HY2120 | Coupe les accus en cas de surcharge, de décharge profonde ou de court-circuit. |
| `U21` | HY2120 | Second surveillant : arrête la charge si un accu monte trop haut, sans l'ESP32. |
| `U22` | LM393 | Lit ce que la prise USB peut donner, et règle le chargeur dessus. |
| `U102`, `U103` | HY2213 | Équilibrent les deux accus. |
| `U9` | CP2102N | Relie le port USB à l'ESP32. |

</details>

<p align="center"><img src="docs/img/3d/carte-detail.jpg" alt="Gros plan sur la carte, l'ESP32 au premier plan" width="100%"></p>
<p align="center"><em>Figure 11. La carte de près : l'ESP32 au premier plan ; au fond, le pont en H, près du condensateur de 470 µF et du bornier <code>ACTUATOR</code>.</em></p>

### Les dimensions

Pour dessiner un boîtier, compter 32 mm de haut et laisser libre l'antenne, qui dépasse du bord. Ce sont les accus, sous la carte, qui font l'épaisseur.

<a href="docs/img/schemas/cotes.svg?raw=true">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/img/schemas/cotes-dark.svg">
  <img src="docs/img/schemas/cotes.svg" alt="Dessin coté de la carte, vue de dessus et vue par le bout" width="100%">
</picture>
</a>
<p align="center"><em>Figure 12. Les cotes de la carte en millimètres : à gauche vue de dessus, à droite vue par son bout droit, accus à droite. Les positions des prises et des commandes sont comptées depuis le bord gauche ; les trous sont à 4 mm et 3,5 mm des bords, les coins ont un rayon de 2 mm. En pointillé, les logements des accus, sous la carte. Les hauteurs marquées ≈ viennent du modèle 3D, accus en place.</em></p>

<p align="center"><img src="docs/img/3d/carte-dessous.jpg" alt="Le dessous de la carte, avec deux accus cylindriques dans leurs supports" width="100%"></p>
<p align="center"><em>Figure 13. Le dessous de la carte porte les deux supports et leurs accus 18650, montés tête-bêche.</em></p>

<p align="center"><a href="docs/anim/carte-4k.mp4?raw=true"><picture><source type="image/avif" srcset="docs/anim/carte.avif"><img src="docs/anim/carte.webp" alt="La carte tourne sur elle-même et montre ses deux faces" width="100%"></picture></a></p>
<p align="center"><em>Figure 14. La carte de commande en 3D, sur un tour complet : les composants et les prises d'un côté, les deux accus de l'autre.</em></p>

### Les quatre couches

Le cuivre est réparti sur quatre feuilles. Les pistes de puissance font 1,2 mm de large presque partout ; les plus fines font 0,15 mm.

| Couche | Ce qu'elle porte |
|---|---|
| **1**, dessus | Les composants, la puissance et des signaux |
| **2**, interne | Un plan de masse d'un seul tenant |
| **3**, interne | Des signaux et une partie du 3,3 V |
| **4**, dessous | La puissance des accus et de l'USB, et des signaux |

<p align="center"><a href="docs/anim/couches-4k.mp4?raw=true"><picture><source type="image/avif" srcset="docs/anim/couches.avif"><img src="docs/anim/couches.webp" alt="La carte s'ouvre en étages, des composants aux accus, puis se referme" width="540"></picture></a></p>
<p align="center"><em>Figure 15. La carte s'ouvre étage par étage, puis se remonte, dans l'ordre réel : composants, vernis vert et sérigraphie, quatre couches de cuivre, vernis du dessous, supports et accus. L'écart est agrandi, le circuit ne fait que 1,6 mm d'épaisseur.</em></p>

<p align="center"><a href="docs/img/schemas/couches.png"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/boutons/couches-image-dark.svg"><img src="docs/img/boutons/couches-image.svg" alt="Vue éclatée, en image" height="40"></picture></a>&nbsp; <a href="docs/anim/couches-4k.mp4?raw=true"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/boutons/couches-video-dark.svg"><img src="docs/img/boutons/couches-video.svg" alt="Vidéo 4K, à télécharger" height="40"></picture></a></p>

La carte a été relue plusieurs fois, puis ses fichiers contrôlés : 0 erreur au contrôle électrique du schéma, 0 erreur au contrôle du tracé, et 130 liaisons sur 130 retrouvées dans le cuivre des Gerber. Chaque choix et chaque correction sont dans le rapport de conception. La carte se regarde aussi en 3D dans un navigateur, une fois le fichier téléchargé : elle tourne, zoome et nomme ses composants.

<a href="hardware/RAPPORT_SwitchTrack_v1.0.md"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/boutons/rapport-dark.svg"><img src="docs/img/boutons/rapport.svg" alt="Rapport de conception" height="40"></picture></a>&nbsp; <a href="hardware/vue3d/SwitchTrack_3D.html"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/boutons/vue3d-dark.svg"><img src="docs/img/boutons/vue3d.svg" alt="Carte en 3D, à télécharger" height="40"></picture></a>

## L'énergie

La carte a deux sources, l'USB-C et les accus, réunies par le chargeur. Il alimente tout le reste, par une seule ligne, le `BUS`. Si le câble est débranché, la carte continue sur ses accus, sans coupure.

<a href="docs/img/schemas/energie.svg?raw=true">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/img/schemas/energie-dark.svg">
  <img src="docs/img/schemas/energie.svg" alt="Schéma du chemin de l'énergie, de l'USB et des accus vers le vérin, les capteurs et l'ESP32" width="100%">
</picture>
</a>
<p align="center"><em>Figure 16. Le chemin de l'énergie. L'USB nourrit le chargeur ; les accus s'y remplissent, ou prennent le relais. En tirets verts, les deux autorisations de charge que donne l'ESP32, <code>IO17</code> et <code>IO2</code>. Six des sept LED sont sur le 3,3 V ; <code>CHARGE</code> est alimentée par le chargeur. Les tensions et les courants sont des valeurs calculées.</em></p>

Le vérin est un modèle de 6 V, et le `BUS` est toujours au-dessus. Le programme découpe donc cette tension pour lui donner **6 V en moyenne**, sur USB comme sur accus. Sans accus, c'est la prise USB qui limite : le vérin reçoit moins, ou le mouvement est refusé.

<a href="docs/img/schemas/sources-energie.svg?raw=true">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/img/schemas/sources-energie-dark.svg">
  <img src="docs/img/schemas/sources-energie.svg" alt="Tableau en barres : pour chaque prise USB, le courant pris et la tension moyenne du vérin, avec et sans accus" width="100%">
</picture>
</a>
<p align="center"><em>Figure 17. Ce que permet chaque source. Un contour vide montre ce que la prise annonce, ou les 6 V du vérin ; la partie pleine, ce que la carte en prend ou en donne. « Avec des accus » : au moins 7,0 V à deux et 3,4 V chacun. Valeurs typiques, calculées.</em></p>

La carte lit elle-même ce que la prise USB-C annonce, et n'en demande jamais plus. Un chargeur à prise USB-A compte pour 0,5 A, quelle que soit sa puissance. Pour marcher **sans accus**, prendre un adaptateur USB-C de 3 A.

Six protections entourent les accus. Aucune ne dépend du firmware :

- **Surcharge, décharge profonde, court-circuit** : le HY2120 coupe le fil négatif des accus.
- **Second surveillant** : un autre circuit, `U21`, arrête la charge si un accu atteint environ 4,25 V.
- **Équilibrage** : un HY2213 par accu dérive le courant au-dessus de 4,20 V.
- **Accu à l'envers** : la charge ne s'ouvre que si chaque accu est dans le bon sens.
- **Température** : une sonde sur la carte, entre les deux logements, réduit la charge, puis la suspend. La charge est permise de 2 à 45 °C.
- **Surintensité** : un fusible de 5 A, un fusible réarmable, puis le fusible électronique de 2 A.

## La charge

Charger deux accus lithium en série sans surveiller chacun d'eux est dangereux. La carte part donc du principe inverse : **par défaut, elle ne charge pas**. Il faut deux autorisations distinctes, `IO17` et `IO2`, données par un programme qui mesure chaque accu.

<a href="docs/img/schemas/charge.svg?raw=true">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/img/schemas/charge-dark.svg">
  <img src="docs/img/schemas/charge.svg" alt="Déroulement d'une charge dans le temps : tension d'un accu, USB et les deux autorisations, avec deux loupes sur la mesure au repos" width="100%">
</picture>
</a>
<p align="center"><em>Figure 18. Le déroulement d'une charge, accu par accu. À chaque branchement, le programme essaie chaque autorisation seule, puis charge si chaque accu est à 3,00 V ou plus. Pendant la charge, <code>IO2</code> retombe 1,2 s à chaque mesure au repos. La charge s'arrête à 4,20 V et reprend sous 4,15 V. Un point marque une mesure qui décide. Séquence calculée ; en haut, l'axe du temps n'est pas à l'échelle et le nombre de mesures est symbolique.</em></p>

Le programme de la carte, `carte-v1`, applique ces règles. Avant la première charge, il exige que la mesure des accus soit étalonnée au multimètre. À chaque branchement de l'USB, il essaie les deux autorisations l'une après l'autre : si un blocage laisse passer du courant, il n'autorise rien. Il coupe la charge pendant un mouvement, un arrêt d'urgence ou une mise à jour.

Une charge complète demande 5 à 6 heures, d'après le calcul. Elle s'arrête d'office au bout de 12 heures, ou de 24 sur une prise de 0,5 A. Au-dessus de 33 °C environ, elle se termine à 8,0 V au lieu de 8,4 V : c'est voulu, un accu chaud s'use moins ainsi.

Quand les accus faiblissent, le module prévient sous 7,2 V, refuse de bouger sous 7,0 V, puis se met en veille vers 6,6 V. Seul l'USB le réveille.

> [!IMPORTANT]
> Cette charge n'a été essayée que sur PC, avec des accus et un chargeur **simulés**. La première vraie charge se fait sous surveillance, multimètre en main, en suivant les premiers essais du programme, partie 5.
>
> <a href="docs/essais-carte-v1.md#5-la-charge"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/boutons/essais-carte-dark.svg"><img src="docs/img/boutons/essais-carte.svg" alt="Premiers essais sur la carte" height="40"></picture></a>

## Prises, LED et boutons

Le bord des prises, vu de face comme au moment de brancher un câble : l'ordre est inversé par rapport à la vue de dessus.

<p align="center"><img src="docs/img/3d/carte-prises.jpg" alt="Le bord de la carte qui porte les cinq prises" width="100%"></p>
<p align="center"><em>Figure 19. Le bord des prises, de gauche à droite : <code>ACTUATOR</code>, <code>SENSOR 2</code>, <code>SENSOR 1</code>, <code>BUTTONS</code> et USB-C.</em></p>

<a href="docs/img/schemas/ports.svg?raw=true">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/img/schemas/ports-dark.svg">
  <img src="docs/img/schemas/ports.svg" alt="Les cinq prises de la carte et le rôle de chacune de leurs broches" width="100%">
</picture>
</a>
<p align="center"><em>Figure 20. Les cinq prises, broche par broche, dans l'ordre de la vue de dessus. <code>BUTTONS</code> est un connecteur JST XH au pas de 2,5 mm ; les deux <code>SENSOR</code> sont des borniers à vis au pas de 3,5 mm, <code>ACTUATOR</code> au pas de 5 mm. Un capteur met <code>S</code> à 0 V quand un train passe. Tensions et courants sont calculés ; <code>OUT1</code> et <code>OUT2</code> ne sont pas imprimés sur le circuit. Les fils de <code>BUTTONS</code> sont gris parce que leur couleur est libre.</em></p>

| Prise | À brancher |
|---|---|
| **USB-C** | Un adaptateur USB-C de 3 A, ou un ordinateur. |
| **`BUTTONS`** | Un bouton entre `A` et `G`, un autre entre `B` et `G`. |
| **`SENSOR 1`** | Le détecteur de train du module. |
| **`SENSOR 2`** | Un second détecteur, facultatif, pour connaître le sens ou la sortie du train. |
| **`ACTUATOR`** | Les deux fils du vérin. Il n'a ni plus ni moins : si gauche et droite sont échangées, croiser les fils. |

<details>
<summary><b>Choisir un détecteur, placer les accus</b></summary>

<br>

**Le détecteur** peut être un contact à lame (ILS) ou un capteur à effet Hall.

| Borne | Contact à lame | Capteur à effet Hall |
|---|---|---|
| `S` | un fil | sortie |
| `3V` | rien | alimentation |
| `G` | l'autre fil | masse |

Un capteur Hall doit accepter 2,7 V et avoir une sortie à collecteur ouvert. Les modèles 5 V courants, `3144` ou `KY-003`, ne conviennent pas.

**Les accus** se montent tête-bêche. Il en faut deux du même modèle, sans protection intégrée, chacun entre 3,6 et 3,9 V pour la première mise en place, avec moins de 0,1 V d'écart. **Pas d'accus sur une carte qui n'a pas été contrôlée** : l'ordre à suivre est dans **Construire le sien**, plus bas.

| Logement | Côté antenne | Côté opposé |
|---|:---:|:---:|
| `BT1`, côté prises | **+** | **−** |
| `BT2`, côté LED | **−** | **+** |

</details>

> [!IMPORTANT]
> Les trois bornes `3V` partagent la même sortie : environ 2,9 V et 60 mA en tout. Elle alimente les détecteurs, ou la LED d'un bouton externe, rien de plus gourmand.

Le bord opposé porte sept LED, l'interrupteur général et le bouton `SWITCH` :

<p align="center"><img src="docs/img/3d/commandes.jpg" alt="Gros plan sur les LED, l'interrupteur et les boutons de la carte" width="100%"></p>
<p align="center"><em>Figure 21. Le bord avant de la carte : sept LED, l'interrupteur <code>OFF</code> / <code>ON</code> et le bouton <code>SWITCH</code> ; plus haut, <code>BOOT</code> et <code>RESET</code>. Les LED allumées sont une illustration.</em></p>

| LED | Couleur | Allumée | Clignotante |
|---|---|---|---|
| `POWER` | blanche | la carte est alimentée | |
| `CHARGE` | rouge | charge en cours | charge non autorisée, ou défaut |
| `WIFI` | verte | relié au serveur | lentement : attend sa mise en route ; vite : Wi-Fi ou serveur absent |
| `TRAIN` | blanche | train détecté | |
| `ERR` | rouge | défaut du vérin, des accus ou de la charge | un éclair toutes les 2 s : accus faibles |
| `LEFT` | verte | voie directe en place | la table y va |
| `RIGHT` | jaune | voie déviée en place | la table y va |

`POWER` et `CHARGE` sont commandées par le circuit. Les cinq autres le sont par le programme `carte-v1`. Pendant un arrêt d'urgence, `LEFT` et `RIGHT` clignotent ensemble.

| Commande | Effet |
|---|---|
| `OFF` / `ON` | Allume ou éteint la carte. Sur `OFF`, elle ne charge pas et ne se programme pas. |
| `SWITCH` | Appui court : change de voie. Les appuis longs sont ceux du bouton de l'ESP32 nu, décrits dans **Le firmware**. |
| `RESET` | Redémarre l'ESP32. |
| `BOOT` | Tenu pendant un redémarrage, il ouvre le mode de programmation. Il n'efface rien. |

## Le brochage de l'ESP32

Chaque broche de l'ESP32 utilisée par la carte, avec son nom, son sens et son rôle :

<a href="docs/img/schemas/brochage.svg?raw=true">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/img/schemas/brochage-dark.svg">
  <img src="docs/img/schemas/brochage.svg" alt="L'ESP32 vu de dessus, chaque broche reliée au signal qu'elle commande ou qu'elle lit" width="100%">
</picture>
</a>
<p align="center"><em>Figure 22. Les 39 pastilles de l'ESP32 de la carte v1.0, vu de dessus, antenne en haut. La flèche donne le sens du signal ; un losange marque les broches lues au démarrage, un rond celles qui ne peuvent être que des entrées. <code>NC</code> : non reliée. La pastille 39, en pointillé, est sous le module.</em></p>

<details>
<summary><b>Le tableau des broches</b></summary>

<br>

| GPIO | Signal | Sens | Rôle | Remarque |
|---|---|---|---|---|
| `IO25` | `IN1` | sortie | Vérin, un sens | PWM |
| `IO26` | `IN2` | sortie | Vérin, l'autre sens | PWM |
| `IO27` | `NSLEEP` | sortie | Réveil du pont en H | 1 = réveillé. Tenu à 0 par une résistance. |
| `IO16` | `N_FAULT` | entrée | Défaut du pont en H | 0 = défaut |
| `IO36` | `I_SENSE` | mesure | Courant du vérin | 2,2 V par ampère |
| `IO39` | `VBAT_SENSE` | mesure | Tension des deux accus | tension réelle ÷ 5,545 |
| `IO32` | `CELL_SENSE` | mesure | Tension de l'accu du bas | tension réelle ÷ 2 |
| `IO34` | `BUS_SENSE` | mesure | Tension du `BUS`, celle du vérin | tension réelle ÷ 5,545 |
| `IO35` | `USB_SENSE` | entrée | Câble USB branché | 1 = branché |
| `IO33` | `CC_SENSE` | mesure | Courant annoncé par la prise USB | moyenne des deux broches `CC` |
| `IO17` | `CHG_EN` | sortie | Charge, autorisation 1 | 1 = permise. Tenu à 0 par une résistance. |
| `IO2`&nbsp;◆ | `CHG_EN2` | sortie | Charge, autorisation 2 | 1 = permise. Tenu à 0 par une résistance. |
| `IO21` | `CHG_STAT` | entrée | Charge en cours | 0 = en charge |
| `IO14` | `DET1` | entrée | Prise `SENSOR 1`, borne `S` | 0 = train détecté |
| `IO5`&nbsp;◆ | `DET2` | entrée | Prise `SENSOR 2`, borne `S` | 0 = train détecté |
| `IO4` | `BTN_TOGGLE` | entrée | Bouton `SWITCH` | 0 = appuyé |
| `IO18` | `BTN_A` | entrée | Prise `BUTTONS`, borne `A` | 0 = appuyé |
| `IO19` | `BTN_B` | entrée | Prise `BUTTONS`, borne `B` | 0 = appuyé |
| `IO12`&nbsp;◆ | `LED_WIFI` | sortie | LED `WIFI`, verte | 1 = allumée. Doit rester à 0 au démarrage. |
| `IO13` | `LED_DIR` | sortie | LED `LEFT`, verte, et `RIGHT`, jaune | 0 = `LEFT`, 1 = `RIGHT`, en l'air = éteintes |
| `IO15`&nbsp;◆ | `LED_STAT` | sortie | LED `ERR`, rouge, et `TRAIN`, blanche | 0 = `ERR`, 1 = `TRAIN`, en l'air = éteintes |
| `IO1` | `TXD` | sortie | Envoie vers le port USB | à travers le convertisseur `CP2102N` |
| `IO3` | `RXD` | entrée | Reçoit du port USB | à travers le convertisseur `CP2102N` |
| `IO0`&nbsp;◆ | | entrée | Bouton `BOOT` | 0 au démarrage = programmation |
| `EN` | | entrée | Bouton `RESET` | 0 = ESP32 à l'arrêt |
| `IO22`, `IO23` | | | Libres | Non reliées. |

◆ Broche lue par l'ESP32 à la mise sous tension. Deux LED par broche, `IO13` et `IO15` : pour les allumer ensemble, le programme alterne très vite. `IO34`, `IO35`, `IO36` et `IO39` sont des entrées seulement, sans résistance interne. `IO6` à `IO11` servent à la mémoire du module et n'en sortent pas.

</details>

<details>
<summary><b>Convertir les mesures, et les broches à ne pas utiliser</b></summary>

<br>

| Grandeur | Calcul | Exemple |
|---|---|---|
| Les deux accus | V(`IO39`) × 5,545 | 1,40 V → 7,76 V |
| Accu du bas, `BT2` | V(`IO32`) × 2 | 1,90 V → 3,80 V |
| Accu du haut, `BT1` | total − accu du bas | 7,76 − 3,80 = 3,96 V |
| Tension du `BUS` | V(`IO34`) × 5,545 | 1,16 V → 6,43 V |
| Courant du vérin | V(`IO36`) ÷ 2,2 | 1,10 V → 0,50 A |
| Courant de la prise USB | V(`IO33`) | sous 0,36 V : 0,5 A ; jusqu'à 0,65 V : 1,5 A ; au-dessus : 3 A |

La tension des accus se lit charge arrêtée et vérin à l'arrêt. Chaque carte doit être étalonnée une fois au multimètre, avec l'ordre `calibrate` : sans cela, l'erreur peut atteindre 0,3 V sur l'accu du haut, et le programme refuse de charger.

<a href="docs/protocole.md#les-ordres-de-la-carte-v10"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/boutons/ordres-carte-dark.svg"><img src="docs/img/boutons/ordres-carte.svg" alt="Ordres de la carte v1.0" height="40"></picture></a>

| Broche | À éviter |
|---|---|
| `IO12` | Aucune résistance vers le 3,3 V : à 1 au démarrage, elle empêche l'ESP32 de démarrer. |
| `IO33` | Jamais en sortie : elle fausserait la limite de courant du chargeur. |
| `IO16`, `IO17` | Pas de `Serial2` ni de PSRAM, qui s'en servent d'office. |
| `IO2` | Pas de `LED_BUILTIN` : ici, c'est une autorisation de charge. |

</details>

## Le firmware

Un ESP32 surveille les détecteurs, change la voie et parle à un serveur sur le réseau de la maison. **Le module décide, le serveur demande** : un ordre peut être refusé, et la réponse dit toujours pourquoi. Sans Wi-Fi, le bouton, les détecteurs, les séquences et le verrou marchent quand même ; le module se reconnecte seul.

La version `1.0.0-dev.14` donne **deux programmes**, faits des mêmes sources.

| Programme | Pour | Le mouvement |
|---|---|---|
| `devkit` | Un ESP32 nu, une simple carte de développement | Simulé : il dure 1,2 s et réussit toujours. |
| `carte-v1` | La carte v1.0 | Le vrai vérin, avec les accus et la charge. |

Le programme `carte-v1` n'a jamais tourné sur une carte. Sa logique est essayée sur PC, contre une carte, un vérin et des accus **simulés**.

> [!CAUTION]
> **Chaque carte a son programme** : `-e devkit` pour un ESP32 nu, `-e carte-v1` pour la carte. Ne jamais mettre celui de l'ESP32 nu sur la carte : il annoncerait des mouvements que le vérin ne fait pas, et ne surveillerait pas les accus.

Deux garde-fous limitent les conséquences d'une erreur. La compilation s'arrête si une LED ou un bouton est placé sur une broche du vérin ou de la charge. Par le réseau, la carte v1.0 refuse un programme qui n'est pas le sien : le sien porte le nom interne de son brochage, `v1.0r2`. Le câble, lui, ne vérifie rien.

### Comment la carte sent son vérin

Le vérin n'a que deux fils, et aucun capteur de position. Le programme le suit par son **courant**.

- **L'arrivée est vérifiée.** Au bout de sa course, le vérin se coupe seul et le courant tombe à zéro. Un fil coupé donnerait la même chose. Le programme envoie donc deux impulsions très courtes, une dans chaque sens : arrivé, le vérin ne répond que dans l'autre sens ; débranché, il ne répond dans aucun.
- **Les défauts arrêtent le mouvement** : table bloquée, fil coupé, course trop longue ou trop courte, tension qui s'effondre, puce en défaut. La position devient `unknown`, et la réponse dit pourquoi.
- **L'auto-réglage adapte les seuils au vrai vérin.** Tant qu'il n'a pas été fait, et en mode manuel, la table fait seule cinq ou six mouvements, en une demi-minute, au plus tôt 15 s après l'allumage. Le programme mesure le courant et la durée, puis en tire ses seuils. Si les mesures ne se ressemblent pas, il garde les valeurs de départ et le dit. L'ordre `tune_actuator` le relance.

Les valeurs de départ viennent d'un **modèle calculé**, d'après des fiches de vendeurs.

<a href="docs/verin-simulation.md"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/boutons/verin-dark.svg"><img src="docs/img/boutons/verin.svg" alt="Le vérin simulé" height="40"></picture></a>

> [!WARNING]
> L'auto-réglage fait bouger la table sans qu'on le demande. Tant qu'il n'est pas fait, la voie doit être libre à chaque allumage. Un train détecté ou un arrêt d'urgence le retarde sans l'annuler : la table part alors dès que la voie est dégagée, ou dès le réarmement.

### Comment la table décide de bouger

Le module est toujours dans un de ces quatre états. Il démarre **libre**, sauf si un arrêt d'urgence était enclenché avant la coupure.

| État | La table | Ce qui l'en fait sortir |
|---|---|---|
| **Libre** | peut bouger | un ordre, le bouton ou la séquence → **en mouvement**<br>un passage détecté → **verrouillée par un train**<br>un arrêt → **arrêt d'urgence** |
| **En mouvement** | se déplace, et refuse un autre ordre | la table est arrivée, ou un défaut l'a arrêtée → **libre**<br>un arrêt → **arrêt d'urgence** |
| **Verrouillée par un train** | ne part pas | la voie est dégagée → **libre**<br>un arrêt → **arrêt d'urgence** |
| **Arrêt d'urgence** | ne bouge plus, vérin coupé | le réarmement → **libre**, ou **verrouillée** si le train est encore là |

En mode automatique, un passage déclenche la séquence : compter, attendre que la voie soit dégagée, changer de voie, compter encore, attendre, revenir.

### Ce qui protège les trains

- **Un train verrouille la table** jusqu'à ce qu'il ait dégagé.
- **L'arrêt d'urgence passe avant tout.** Il coupe le mouvement, survit à une coupure de courant, et rien ne repart seul au réarmement : le premier passage est compté, mais ne lance pas de séquence.
- **Une position douteuse est annoncée.** Courant coupé ou arrêt en plein mouvement : la position devient `unknown`, et aucune séquence ne démarre avant un nouvel ordre.
- **Un ordre reçu deux fois** n'est exécuté qu'une fois.
- **Un train qui ne revient pas** ne bloque pas le module : la séquence est abandonnée après un délai réglable.
- **Une mise à jour ratée** ramène l'ancien programme.

> [!WARNING]
> Le module voit un aimant qui passe, pas un train arrêté. Et un arrêt d'urgence envoyé par le réseau peut se perdre, si le Wi-Fi tombe par exemple : il ne doit jamais être le seul moyen d'arrêter le module.

### Compiler, essayer, téléverser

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
> **Avant de téléverser `carte-v1` dans la carte v1.0 : éteindre la carte, retirer les accus et débrancher le vérin.** Dès qu'un vérin sera branché, la table bougera seule, au plus tôt 15 s après l'allumage, pour son auto-réglage. L'ordre complet est dans **Construire le sien**, plus bas.

Une fois les accus retirés et le vérin débranché :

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

<details>
<summary><b>Les fichiers de <code>src/</code></b></summary>

<br>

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

</details>

<details>
<summary><b>Le bouton, et les broches de l'ESP32 nu</b></summary>

<br>

Le bouton est `BOOT` sur un ESP32 nu, `SWITCH` sur la carte v1.0. La LED bleue, ou la LED `WIFI`, s'éteint à 2 s et scintille à 5 s : c'est le moment de relâcher.

| Appui | Effet |
|---|---|
| Court | Change de voie. |
| 2 à 5 s | Réarme après un arrêt d'urgence. Sinon, déclare la voie libre. |
| 5 à 10 s | Rallume le Bluetooth 2 minutes, pour changer de Wi-Fi. |
| 10 s | Efface les réglages. Le code du module est gardé, ainsi que l'étalonnage des accus et les seuils du vérin. |

Sur la carte v1.0, les boutons externes `A` et `B` demandent la voie de gauche et celle de droite.

Les broches de l'ESP32 nu :

| Broche | Rôle |
|---|---|
| `IO0` | Bouton `BOOT` |
| `IO2` | LED bleue. Clignote lentement : attend ses réglages. Vite : Wi-Fi ou serveur absent. Fixe : relié. |
| `IO14`, `IO5` | Détecteurs 1 et 2, actifs quand ils sont reliés à la masse |
| `IO13`, `IO15` | LED `LEFT` et `RIGHT`, facultatives, allumées à 1 |

</details>

<details>
<summary><b>Le second détecteur</b></summary>

<br>

| Réglage | Où il est posé | Ce qu'il apporte |
|---|---|---|
| `off` | Nulle part | Le module compte les passages, sans connaître leur sens. |
| `zone` | De l'autre côté de la table | Le module sait quand le train entre et quand il est sorti. |
| `direction` | Sur la même voie que le premier, juste à côté | Le sens du passage. |
| `release` | Loin sur le circuit | Le train est parti pour de bon : la table peut revenir. |

</details>

<details>
<summary><b>Ajouter une fonction</b></summary>

<br>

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

</details>

<details>
<summary><b>Ajouter un type de module</b></summary>

<br>

Le socle (Wi-Fi, messages, mise en route, mises à jour) sert à tous les modules MicroCoaster. Un nouveau module change la mécanique, pas la liaison.

1. **Partir de `src/`.** Garder `guard.h`, `link`, `pairing`, `updater`, `image_tag.h` et l'essentiel de `config.h`. Remplacer `switch_track` et `circuit` par la mécanique du nouveau module. Une autre carte demande son fichier `board_….h` et sa cible dans `platformio.ini`.
2. **Lui donner un préfixe de deux lettres** dans `config.h` : `MC-ST-…` devient `MC-XX-…`. Le serveur accepte tout préfixe de deux majuscules.
3. **Dire ce qu'il est** : `type` et `name` dans `sendStatus()` (`main.cpp`), `type`, `name` et nom Bluetooth dans `pairing.cpp`, nom du réseau de réglage dans `link.cpp`.
4. **Choisir ce que contient `state`.** Garder `stopped`, `lock`, `rssi` et `uptime` : les pages s'en servent.
5. **Déclarer ses ordres et ses réglages** dans `tools/banc/gardes.js`.
6. **Le montrer** : une ligne dans `TYPES` (`tools/poste/regles.js`), puis une vue à lui.

Un module d'un type inconnu apparaît déjà dans les listes, avec l'arrêt d'urgence, le nom, le Wi-Fi, la mise à jour et le retrait.

</details>

## L'application web

Un seul programme Node.js tourne sur un ordinateur de la maison. Il reçoit les messages des modules et sert les pages. Il n'y a ni compte, ni internet.

| Qui | Parle à | Pour | Port |
|---|---|---|---|
| **Le navigateur** | le serveur, dans les deux sens | les pages, les ordres et l'état des modules | 8080 |
| **Chaque module** | le serveur, dans les deux sens | les messages MQTT : ordres, réponses, état | 1883 |
| **Chaque module** | le serveur | télécharger une mise à jour | 8081 |

Les modules ne se parlent pas entre eux. Le navigateur ne parle directement à un module que pour sa mise en route, en Bluetooth ou sur la page de réglage du module.

### Démarrer

Il faut Node.js 22.19 ou plus récent (`nodejs.org`).

```sh
cd tools/banc
npm ci --ignore-scripts      # une seule fois
npm start
```

Sans matériel, un module simulé se lance dans un second terminal. Il porte le numéro `MC-ST-FA0001` et le code `12345678` :

```sh
cd tools/banc
npm run faux-module
```

Ouvrir ensuite cette adresse dans un navigateur :

```text
http://localhost:8080/poste/boitiers.html
```

En ajoutant `?demo=1` à la fin, la page montre dix modules fictifs, sans rien brancher.

### Ajouter un module

La mise en route se fait en Bluetooth, dans Chrome ou Edge, avec **Ajouter un module** en haut à droite. La page trouve le module, puis demande trois choses : son code à huit chiffres, le Wi-Fi à rejoindre et un nom.

**Le code** est tiré au hasard au premier démarrage du module, puis ne change plus. Le module l'affiche à chaque démarrage sur son port série (`python -m platformio device monitor`), et nulle part ailleurs. Le noter sur une étiquette collée au module : c'est « le code de l'étiquette » que la page demande.

<p align="center">
  <img src="docs/img/interface/ajouter-code.png" alt="Fenêtre d'ajout d'un module : saisie du code à huit chiffres" width="32%">
  <img src="docs/img/interface/ajouter-wifi.png" alt="Fenêtre d'ajout d'un module : liste des réseaux Wi-Fi" width="32%">
  <img src="docs/img/interface/ajouter-pret.png" alt="Fenêtre d'ajout d'un module : le module est prêt, champ pour son nom" width="32%">
</p>
<p align="center"><em>Figure 23. Ajouter un module : son code à huit chiffres, le réseau Wi-Fi choisi parmi ceux qu'il capte, puis son nom une fois relié au serveur.</em></p>

Sans Bluetooth, sur un iPhone par exemple, un module qui ne connaît aucun Wi-Fi crée son propre réseau, avec une page de réglage.

### Conduire

Chaque module a son boîtier. La page du circuit les montre tous ; un clic ouvre celui d'un module.

<p align="center"><img src="docs/img/interface/circuit.png" alt="Page web montrant dix petits boîtiers de commande, un par module" width="100%"></p>
<p align="center"><em>Figure 24. La page du circuit : chaque module y est un petit boîtier avec sa voie en place. Ici dix modules simulés, dont un hors ligne et un en arrêt d'urgence.</em></p>

`LEFT` et `RIGHT` choisissent la voie. Un voyant change quand le module a confirmé, jamais au clic. `MODE` passe de manuel à automatique. `VOIE LIBRE`, maintenu une seconde, dit au module que le train est parti.

<p align="center"><img src="docs/img/interface/boitier.png" alt="Boîtier de commande à l'écran : l'aiguillage vu de dessus, deux boutons de voie, un sélecteur et un champignon rouge" width="100%"></p>
<p align="center"><em>Figure 25. Le boîtier d'un module : l'aiguillage vu de dessus, les voies <code>LEFT</code> et <code>RIGHT</code>, le mode, <code>VOIE LIBRE</code> et l'arrêt d'urgence.</em></p>

Le champignon rouge part dès l'appui. Le maintenir une seconde réarme.

<p align="center"><img src="docs/img/interface/boitier-arret.png" alt="Le même boîtier, arrêt d'urgence enclenché, boutons de voie éteints" width="100%"></p>
<p align="center"><em>Figure 26. Arrêt d'urgence enclenché : les commandes de voie sont éteintes jusqu'au réarmement.</em></p>

### Régler

Le boîtier s'ouvre en deux temps, comme un livre. Le loquet, à droite, ouvre la porte sur la séquence. Un second loquet, à droite de la séquence, ouvre un second volet sur le module. À chaque ouverture, la vue s'approche de l'intérieur. Un appui sur la partie ouverte, à gauche, ou la touche Échap, ramène d'un niveau.

Dans la séquence, rien ne part vers le module avant **APPLIQUER**.

<p align="center"><img src="docs/img/interface/boitier-sequence.png" alt="Le boîtier, porte ouverte : le tracé de la voie avec les places du second détecteur, le départ, les passages et l'attente" width="100%"></p>
<p align="center"><em>Figure 27. Porte ouverte, la séquence : la place du second détecteur et le programme du mode automatique.</em></p>

<p align="center"><img src="docs/img/interface/boitier-module.png" alt="Le boîtier, second volet ouvert : la liaison au serveur, le Wi-Fi, la mise à jour, le nom et le retrait du module" width="100%"></p>
<p align="center"><em>Figure 28. Second volet ouvert, le module : la liaison au serveur, le nom, le Wi-Fi, la mise à jour et le retrait.</em></p>

Avec les réglages d'usine, la séquence automatique démarre table sur `RIGHT`. En mode automatique avec la table sur `LEFT`, l'écran affiche « Mauvais départ » : il suffit de changer de voie, ou de changer `DÉPART`.

<p align="center">
  <img src="docs/img/interface/circuit-telephone.png" alt="La page du circuit sur un écran de téléphone" width="26%">
  <img src="docs/img/interface/boitier-telephone.png" alt="Le boîtier d'un module sur un écran de téléphone" width="42.4%">
</p>
<p align="center"><em>Figure 29. Les deux mêmes pages à la largeur d'un téléphone.</em></p>

<details>
<summary><b>D'autres écrans</b></summary>

<br>

<p align="center"><img src="docs/img/interface/boitier-hors-ligne.png" alt="Le boîtier d'un module hors ligne, image grise et voyants éteints" width="100%"></p>
<p align="center"><em>Figure 30. Module hors ligne : l'image passe en gris et les voyants s'éteignent.</em></p>

<p align="center"><img src="docs/img/interface/boitier-mise-a-jour.png" alt="Le second volet ouvert pendant une mise à jour, avancement affiché à l'écran" width="100%"></p>
<p align="center"><em>Figure 31. Une mise à jour en cours, en démonstration : l'écran donne l'avancement.</em></p>

<p align="center"><img src="docs/img/interface/pupitre.png" alt="Le premier pupitre, avec la maquette 3D de l'aiguillage et ses boutons" width="100%"></p>
<p align="center"><em>Figure 32. Le premier pupitre, avec la maquette 3D en direct.</em></p>

<p align="center"><img src="docs/img/interface/banc.png" alt="La page du banc d'essai, avec la liste des messages échangés" width="100%"></p>
<p align="center"><em>Figure 33. La page du banc d'essai : les ordres envoyés à un module simulé et ses réponses.</em></p>

</details>

Le même serveur donne aussi le banc d'essai, qui montre chaque message, et le premier pupitre, en 3D.

<a href="tools/banc/README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/boutons/banc-dark.svg"><img src="docs/img/boutons/banc.svg" alt="Serveur et banc d'essai" height="40"></picture></a>&nbsp; <a href="tools/poste/README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/boutons/poste-dark.svg"><img src="docs/img/boutons/poste.svg" alt="Poste de conduite" height="40"></picture></a>&nbsp; <a href="tools/pupitre/README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/boutons/pupitre-dark.svg"><img src="docs/img/boutons/pupitre.svg" alt="Premier pupitre" height="40"></picture></a>

Les essais des pages et du serveur se lancent depuis la racine du dépôt :

```sh
node tools/poste/regles.test.js     # 29 essais : ce que la page affiche
node tools/poste/gestes.test.js     # 12 essais : maintenir, arrêter
node tools/banc/securite.js         # 311 vérifications du serveur
```

## Le protocole

Les modules et le serveur se parlent en **MQTT**, avec de petits messages **JSON**. Chaque module a un identifiant, tiré de l'adresse de son ESP32, et ses propres sujets : `mc/v1/MC-ST-A1B2C3/…`

| Sujet | Sens | Contenu |
|---|---|---|
| `status` | module → serveur | Il est là, son type, sa version. |
| `state` | module → serveur | Voie, mouvement, train, verrou. À chaque changement et toutes les 30 s. |
| `config` | module → serveur | Ses réglages. |
| `cmd` | serveur → module | Un ordre, avec un numéro qui ne ressert jamais. |
| `ack` | module → serveur | La réponse : `accepted`, `done`, `rejected` ou `failed`, avec la raison. |
| `event` | module → serveur | Un fait, par exemple un train qui passe. |

Changer de voie, de l'ordre au résultat, puis le même ordre refusé parce qu'un train est là :

```text
cmd  {"id":"c3","cmd":"set_position","position":"right"}
ack  {"id":"c3","status":"accepted","position":"left"}
ack  {"id":"c3","status":"done","position":"right"}

cmd  {"id":"c10","cmd":"set_position","position":"toggle"}
ack  {"id":"c10","status":"rejected","reason":"train","position":"left"}
```

L'état d'un module pendant qu'il change de voie :

```json
{
  "position": "left", "moving": true, "target": "right",
  "train": false, "trainCount": 0, "stopped": false, "lock": "none",
  "rssi": -58, "uptime": 3
}
```

Un module qui disparaît est déclaré absent après 6 s environ. Tous les ordres, les réglages, le dialogue Bluetooth et les mises à jour sont décrits dans le protocole complet.

<a href="docs/protocole.md"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/boutons/protocole-dark.svg"><img src="docs/img/boutons/protocole.svg" alt="Protocole complet" height="40"></picture></a>

## La sécurité

L'utilisateur final n'a pas à programmer la carte. Les protections sont d'abord dans le logiciel.

| Ce qui est protégé | Comment |
|---|---|
| **Conduire les modules** | Par défaut, les pages ne s'ouvrent que sur l'ordinateur du serveur. Aucun autre site ouvert dans le navigateur ne peut leur envoyer d'ordre. |
| **Se faire passer pour un module** | Chaque module a un code à huit chiffres. Le serveur n'en garde qu'une empreinte et bloque après dix codes faux. |
| **Écrire à un module** | Un module ne publie que sur ses propres sujets. Seul le serveur envoie des ordres, reconstruits champ par champ. |
| **Changer son Wi-Fi, l'effacer** | Le module exige son code. En Bluetooth, dix codes faux le bloquent 5 minutes. |
| **Remplacer son programme par le réseau** | La mise à jour part du serveur. Le module vérifie son empreinte SHA-256, l'essaie 10 s, et revient à l'ancien programme si elle échoue. Il refuse aussi le programme d'une autre carte : cela évite une erreur, pas une malveillance. |
| **Charger les accus** | Rien ne charge sans deux autorisations distinctes. C'est le circuit qui l'impose. Étalonner, régler ou réveiller cette partie exige le code du module. |

Les limites sont connues. Rien n'est chiffré : le code et le mot de passe du Wi-Fi passent en clair, et ce protocole est fait pour le réseau d'une maison. L'empreinte d'une mise à jour protège d'un fichier abîmé, pas d'un fichier malveillant, car elle n'est pas signée. Enfin, le port USB reste ouvert : qui a la carte en main peut y mettre un autre programme.

**Verrouiller la carte elle-même.** L'ESP32 sait le faire, et ces verrous ont été étudiés :

| Verrou de l'ESP32 | Ce qu'il apporte |
|---|---|
| **Démarrage sécurisé** (*Secure Boot*) | L'ESP32 ne lance qu'un programme signé avec la bonne clé. |
| **Chiffrement de la mémoire** (*flash encryption*) | Le programme et les réglages ne se lisent plus depuis l'extérieur. |
| **Fermeture du mode de programmation USB** | Le câble ne permet plus d'écrire quoi que ce soit. |

Ils sont réalisables sur cette carte. Ils grillent aussi des fusibles internes à l'ESP32, sans retour possible : une erreur ou une clé perdue, et la carte ne se programme plus jamais. Ils ne sont donc **pas activés**. La question se posera si le module part en production.

## Construire le sien

> [!CAUTION]
> **Pas d'accus sur une carte qui n'a pas été contrôlée.** Entre les accus et leur premier fusible, une soudure ratée fait un court-circuit que rien n'arrête : il peut mettre le feu. L'ohmmètre d'abord, les accus ensuite.

1. **Lire le manuel** : la carte, ses limites, sa mise en service et son montage.

   <a href="hardware/manuel/Manuel_SwitchTrack_v1.0.pdf"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/boutons/manuel-dark.svg"><img src="docs/img/boutons/manuel.svg" alt="Manuel (PDF)" height="40"></picture></a>

2. **Commander la carte.** Les fichiers de `hardware/fabrication/` sont au format de JLCPCB : le Gerber pour le circuit, la nomenclature (`BOM`) et le placement (`CPL`) pour l'assemblage. Choisir 4 couches, 1,6 mm, finition ENIG, assemblage « Standard » sur les deux faces, et n'importe quelle couleur de vernis. La bande de vernis la plus fine fait 0,149 mm ; JLCPCB en demande 0,13 mm en noir ou en blanc, et 0,10 mm dans les autres couleurs. Ajouter ces remarques à la commande :

   ```text
   Solder mask bridge is required.
   ESP32 antenna overhangs the board edge on purpose.
   ```

   <a href="hardware/fabrication/"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/boutons/fabrication-dark.svg"><img src="docs/img/boutons/fabrication.svg" alt="Fichiers de fabrication" height="40"></picture></a>

3. **Contrôler le placement avant de payer.** C'est là que se vérifie le sens de chaque pièce polarisée. Comparer l'image du fabricant avec le tableau « Le sens des pièces » du manuel, section 4.2, puis suivre la liste du rapport. Le plan `PCB_SwitchTrack_v1.0.pdf` ne montre ni la broche 1 ni les polarités : il ne sert pas à ce contrôle.

   <a href="hardware/RAPPORT_SwitchTrack_v1.0.md#6-contrôles-avant-de-payer-chez-jlcpcb"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/boutons/rapport-controles-dark.svg"><img src="docs/img/boutons/rapport-controles.svg" alt="Contrôles avant de payer" height="40"></picture></a>

4. **Contrôler la carte nue, puis la mettre en service**, posée sur une table, avec la fiche de mise en service, à lire ici ou à imprimer. Elle commence à l'ohmmètre, sans rien brancher. Viennent ensuite l'USB, les accus, la charge, et le vérin en dernier. Son programme de test ne fait rien tout seul : il sert à vérifier la carte, pas à la faire marcher.

   <a href="hardware/FICHE_TESTS_SwitchTrack_v1.0.md"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/boutons/fiche-dark.svg"><img src="docs/img/boutons/fiche.svg" alt="Fiche de mise en service" height="40"></picture></a>&nbsp; <a href="hardware/manuel/Fiche_mise_en_service_SwitchTrack_v1.0.pdf"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/boutons/fiche-pdf-dark.svg"><img src="docs/img/boutons/fiche-pdf.svg" alt="Fiche à imprimer (PDF)" height="40"></picture></a>&nbsp; <a href="hardware/tests/SwitchTrack_test/SwitchTrack_test.ino"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/boutons/programme-test-dark.svg"><img src="docs/img/boutons/programme-test.svg" alt="Programme de test" height="40"></picture></a>

5. **Charger le vrai programme**, `carte-v1`, une fois toute la fiche réussie. D'abord éteindre, retirer les accus et débrancher le vérin, puis téléverser, comme dans **Compiler, essayer, téléverser**.
6. **Commencer les premiers essais du programme**, toujours sur la table, parties 1 à 3 : la carte sans accus ni vérin, sur un adaptateur de 3 A, puis les gardes, puis l'étalonnage, accus remis carte éteinte. Le serveur doit être lancé et le module ajouté, comme dans **L'application web** : les ordres passent par lui.

   <a href="docs/essais-carte-v1.md"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/boutons/essais-carte-dark.svg"><img src="docs/img/boutons/essais-carte.svg" alt="Premiers essais sur la carte" height="40"></picture></a>

7. **Éteindre : USB débranché, interrupteur sur `OFF`.** Retirer les accus, visser la carte sur son support, remettre les accus. Monter alors le support sous la voie, puis câbler le vérin et le détecteur, comme dans **Le mécanisme et le montage**. Tout se fait carte éteinte.
8. **Rallumer, voie libre, et finir les premiers essais**, parties 4 à 6 : le vérin, puis une première charge complète, sous surveillance. Dégager la voie avant chaque allumage : la table bouge seule, au plus tôt 15 s après, tant que l'auto-réglage n'est pas fait.

Pour essayer le logiciel sans la carte, un ESP32 nu avec le programme `devkit` suffit, ou aucun matériel : voir **L'application web**, plus haut.

### Les pièces autour de la carte

| Pièce | Ce qu'il faut |
|---|---|
| **Support de carte** | Un cadre imprimé, tenu au châssis par trois pattes. Son dessin coté est dans le manuel, section 7.1. |
| **Vérin** | 6 V, deux fils, course de 30 mm, environ 30 mm/s, fins de course internes, 1,1 A au plus. |
| **Détecteur** | Un contact à lame, ou un capteur à effet Hall à collecteur ouvert qui marche dès 2,7 V. Il met sa sortie à 0 V au passage du train. |
| **Aimant** | Sous le train, à l'aplomb du détecteur. Il doit le faire basculer pendant au moins 20 ms à chaque passage : en dessous, le programme l'ignore. |

## Ce que contient le dépôt

```text
Switch-Track/
├── src/                  le firmware de l'ESP32
├── test/                 ses essais sur PC, avec la carte v1.0 simulée
├── platformio.ini        ses deux programmes, devkit et carte-v1
├── tools/
│   ├── banc/             le serveur, le banc d'essai et le module simulé
│   ├── poste/            les pages de conduite : les boîtiers
│   └── pupitre/          la maquette 3D et le premier pupitre
├── hardware/
│   ├── manuel/           le manuel, en français et en anglais
│   ├── fabrication/      Gerber, nomenclature, placement, liaisons, plans
│   ├── schema/           le schéma électrique complété, en PDF
│   ├── easyeda/          le projet EasyEDA Pro du Switch Track
│   ├── vue3d/            la carte en 3D, à ouvrir dans un navigateur
│   ├── tests/            le programme de test de la carte
│   └── en/               le guide et la fiche de mise en service en anglais
├── docs/
│   ├── protocole.md      les messages, les ordres, la mise en route
│   ├── essais.md         ce qui est essayé, et ce qui ne l'est pas
│   ├── essais-carte-v1.md   les premiers essais du programme sur la carte
│   ├── verin-simulation.md  le vérin simulé et les seuils qui en sortent
│   ├── img/  anim/       les images et les animations
│   ├── en/               les documents et les schémas en anglais
│   └── tools/            ce qui fabrique toutes les images
└── CHANGELOG.md          le journal des modifications
```

**La carte.** La fabriquer, la vérifier ou la modifier ; suivre un signal et dépanner ; comprendre un choix de conception.

<a href="hardware/README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/boutons/carte-dark.svg"><img src="docs/img/boutons/carte.svg" alt="Dossier de la carte" height="40"></picture></a>&nbsp; <a href="hardware/schema/Schema_SwitchTrack_v1.0.pdf"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/boutons/schema-dark.svg"><img src="docs/img/boutons/schema.svg" alt="Schéma électrique (PDF)" height="40"></picture></a>&nbsp; <a href="hardware/RAPPORT_SwitchTrack_v1.0.md"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/boutons/rapport-dark.svg"><img src="docs/img/boutons/rapport.svg" alt="Rapport de conception" height="40"></picture></a>

**Le programme.** Écrire un client ou un nouveau module ; savoir ce qui a été essayé ; mettre le programme sur la carte ; comprendre les seuils du vérin.

<a href="docs/protocole.md"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/boutons/protocole-dark.svg"><img src="docs/img/boutons/protocole.svg" alt="Protocole complet" height="40"></picture></a>&nbsp; <a href="docs/essais.md"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/boutons/essais-dark.svg"><img src="docs/img/boutons/essais.svg" alt="Ce qui est essayé" height="40"></picture></a>&nbsp; <a href="docs/essais-carte-v1.md"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/boutons/essais-carte-dark.svg"><img src="docs/img/boutons/essais-carte.svg" alt="Premiers essais sur la carte" height="40"></picture></a>&nbsp; <a href="docs/verin-simulation.md"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/boutons/verin-dark.svg"><img src="docs/img/boutons/verin.svg" alt="Le vérin simulé" height="40"></picture></a>

**Le serveur et les pages.** Installer et régler le serveur ; conduire les modules.

<a href="tools/banc/README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/boutons/banc-dark.svg"><img src="docs/img/boutons/banc.svg" alt="Serveur et banc d'essai" height="40"></picture></a>&nbsp; <a href="tools/poste/README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/boutons/poste-dark.svg"><img src="docs/img/boutons/poste.svg" alt="Poste de conduite" height="40"></picture></a>

## Refaire les images

Aucune image n'est dessinée à la main. Les vues 3D et les animations sortent de la maquette, les schémas sont écrits en Python à partir des fichiers de fabrication, et les écrans sont ceux des vraies pages. Une commande refait tout :

```sh
python docs/tools/tout.py
```

`python docs/tools/tout.py --liste` donne les familles d'images et leur durée, pour n'en refaire qu'une. Les outils ont leur propre guide.

<a href="docs/tools/README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/boutons/outils-dark.svg"><img src="docs/img/boutons/outils.svg" alt="Outils des images" height="40"></picture></a>

## État du projet

| Partie | État |
|---|---|
| **Carte v1.0** | Conçue, relue et contrôlée par logiciel. **Elle n'a jamais été fabriquée** : ses tensions, ses courants et ses durées sont calculés, aucun n'est mesuré. Son alimentation a été refaite le 30 décembre 2026, avec un nouveau brochage de l'ESP32. Elle garde le nom v1.0 jusqu'à sa première fabrication, quelles que soient les retouches. |
| **Support et câblage** | Modélisés en 3D. Le support n'a jamais été imprimé. |
| **Firmware** | `devkit` tourne sur un ESP32 nu, mouvement simulé. `carte-v1` pilote le vérin, les accus et la charge, mais n'a tourné que sur PC, contre une carte simulée. |
| **Serveur et pages** | Fonctionnent sur un PC, avec un ESP32 nu ou un module simulé. |
| **Essais** | Sur PC : 355 vérifications du circuit, 166 essais de la carte v1.0 simulée, 311 vérifications du serveur. Sur un ESP32 nu : 140 vérifications, avec la version `1.0.0-dev.12`. Aucun essai avec la carte, un vérin, un détecteur ou un train. |

<a href="docs/essais.md"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/boutons/essais-dark.svg"><img src="docs/img/boutons/essais.svg" alt="Ce qui est essayé" height="40"></picture></a>

Toutes les vues du module et de la carte sont des images de synthèse.

## Licences

- **La carte** : tout le dossier `hardware/` est du matériel libre, sous licence **CERN-OHL-S v2**. Il peut être fabriqué, modifié et redistribué dans les conditions de cette licence.
- **Le reste du dépôt**, dont le firmware et l'application web, n'est pas libre : il suit la licence du dépôt. Le public peut consulter le code, l'étudier à des fins éducatives et signaler des bugs. Il est interdit de l'utiliser en production, dans un but commercial ou non, de le copier, de le modifier, de le redistribuer, de s'en servir dans d'autres projets et de retirer les mentions de copyright. Seul le texte de la licence fait foi.

Le nom et le logo MicroCoaster ne sont couverts par aucune de ces deux licences.

<a href="hardware/LICENSE"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/boutons/licence-carte-dark.svg"><img src="docs/img/boutons/licence-carte.svg" alt="Licence de la carte" height="40"></picture></a>&nbsp; <a href="LICENCE"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/boutons/licence-depot-dark.svg"><img src="docs/img/boutons/licence-depot.svg" alt="Licence du dépôt" height="40"></picture></a>

<p align="center"><a href="#switch-track"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/boutons/haut-dark.svg"><img src="docs/img/boutons/haut.svg" alt="Haut de page" height="40"></picture></a></p>
