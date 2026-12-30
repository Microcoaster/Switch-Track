<!-- Cette page est aussi la source du PDF à imprimer : python hardware/manuel/source/construire.py fiche -->

# Mise en service de la carte Switch Track v1.0

<!--github-->
<a href="../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../docs/img/boutons/projet-dark.svg"><img src="../docs/img/boutons/projet.svg" alt="Page du projet" height="40"></picture></a>&nbsp; <a href="FICHE_TESTS_SwitchTrack_v1.0.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../docs/img/boutons/francais-actif-dark.svg"><img src="../docs/img/boutons/francais-actif.svg" alt="Français" height="40"></picture></a>&nbsp; <a href="en/TEST_SHEET_SwitchTrack_v1.0.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../docs/img/boutons/english-dark.svg"><img src="../docs/img/boutons/english.svg" alt="English" height="40"></picture></a>&nbsp; <a href="manuel/Fiche_mise_en_service_SwitchTrack_v1.0.pdf"><picture><source media="(prefers-color-scheme: dark)" srcset="../docs/img/boutons/fiche-pdf-dark.svg"><img src="../docs/img/boutons/fiche-pdf.svg" alt="Fiche à imprimer (PDF)" height="40"></picture></a>
<!--fin-->

La vérification d'une carte neuve, sortie de l'assemblage. À suivre **dans l'ordre**, une fiche par carte. Compter environ une heure, d'après une estimation. La toute première carte d'une fabrication a en plus une partie 9, avec du matériel de laboratoire.

> [!IMPORTANT]
> La carte n'a jamais été fabriquée : aucune n'a suivi cette fiche. Les valeurs attendues sont des **valeurs de conception** : elles viennent du schéma et des notices, pas d'une mesure. Les colonnes « Relevé » sont là pour les vraies.

| Carte n° | Date | Essayée par | Résultat |
|---|---|---|---|
| ______ | ______ | ______ | ☐ bonne ☐ à revoir, étape ____ |

**La règle.** Si une étape échoue : débrancher l'USB, retirer les accus s'ils sont en place, noter ce qui a été vu, et ne pas passer à la suivante avant d'en avoir trouvé la cause.

L'ordre va du moins risqué au plus risqué : la carte seule, puis l'USB, puis les accus, puis la charge, et le vérin en dernier.

| Partie | La carte est reliée à | Ce qui est vérifié |
|---|---|---|
| 1 | Rien | Soudures, courts-circuits |
| 2 | USB | Tensions, échauffement, port série |
| 3 | USB | LED, boutons, détecteurs |
| 4 | USB et accus | Sens des accus, protection, mesures |
| 5 | USB et accus | La carte refuse de charger sans autorisation |
| 6 | USB et accus | La carte charge quand elle y est autorisée |
| 7 | Accus | Passage de l'USB aux accus |
| 8 | USB, accus et vérin | Les deux sens, la butée |
| 9 | Selon l'essai | Une seule carte par fabrication : les limites, les défauts provoqués |

<!--github-->
<a href="#partie-1--carte-seule"><picture><source media="(prefers-color-scheme: dark)" srcset="../docs/img/boutons/numero-1-dark.svg"><img src="../docs/img/boutons/numero-1.svg" alt="1" height="40"></picture></a>&nbsp; <a href="#partie-2--sur-usb-sans-accus-ni-vérin"><picture><source media="(prefers-color-scheme: dark)" srcset="../docs/img/boutons/numero-2-dark.svg"><img src="../docs/img/boutons/numero-2.svg" alt="2" height="40"></picture></a>&nbsp; <a href="#partie-3--programme-de-test"><picture><source media="(prefers-color-scheme: dark)" srcset="../docs/img/boutons/numero-3-dark.svg"><img src="../docs/img/boutons/numero-3.svg" alt="3" height="40"></picture></a>&nbsp; <a href="#partie-4--avec-les-accus"><picture><source media="(prefers-color-scheme: dark)" srcset="../docs/img/boutons/numero-4-dark.svg"><img src="../docs/img/boutons/numero-4.svg" alt="4" height="40"></picture></a>&nbsp; <a href="#partie-5--les-deux-blocages-de-charge"><picture><source media="(prefers-color-scheme: dark)" srcset="../docs/img/boutons/numero-5-dark.svg"><img src="../docs/img/boutons/numero-5.svg" alt="5" height="40"></picture></a>&nbsp; <a href="#partie-6--vraie-charge-10-secondes"><picture><source media="(prefers-color-scheme: dark)" srcset="../docs/img/boutons/numero-6-dark.svg"><img src="../docs/img/boutons/numero-6.svg" alt="6" height="40"></picture></a>&nbsp; <a href="#partie-7--fonctionnement-sur-accus"><picture><source media="(prefers-color-scheme: dark)" srcset="../docs/img/boutons/numero-7-dark.svg"><img src="../docs/img/boutons/numero-7.svg" alt="7" height="40"></picture></a>&nbsp; <a href="#partie-8--le-vérin"><picture><source media="(prefers-color-scheme: dark)" srcset="../docs/img/boutons/numero-8-dark.svg"><img src="../docs/img/boutons/numero-8.svg" alt="8" height="40"></picture></a>&nbsp; <a href="#partie-9--la-première-carte-seulement"><picture><source media="(prefers-color-scheme: dark)" srcset="../docs/img/boutons/numero-9-dark.svg"><img src="../docs/img/boutons/numero-9.svg" alt="9" height="40"></picture></a>
<!--fin-->

## Sécurité

- Travailler sur une surface qui ne brûle pas, sans rien de métallique sous la carte : les supports d'accus sont dessous.
- Ne jamais laisser la carte en charge sans surveillance avec le programme de test.
- Un accu qui chauffe, gonfle ou sent : débrancher l'USB, retirer les accus avec un outil isolant, les poser dehors sur une surface qui ne brûle pas.
- Touche `x` du moniteur série : arrête tout.

> [!CAUTION]
> Pendant toute la fiche, un seul programme : `SwitchTrack_test.ino`. Le vrai programme de la carte, `carte-v1`, vient après, comme le dit la fin de la fiche. Celui de l'ESP32 nu, `devkit`, ne va jamais sur la carte : il ne surveille ni le vérin ni les accus.

<!--github-->
<a href="tests/SwitchTrack_test/SwitchTrack_test.ino"><picture><source media="(prefers-color-scheme: dark)" srcset="../docs/img/boutons/programme-test-dark.svg"><img src="../docs/img/boutons/programme-test.svg" alt="Programme de test" height="40"></picture></a>
<!--fin-->

## Matériel

- Un multimètre numérique : tension continue et ohmmètre. Son entrée doit faire **10 MΩ** (la plupart des modèles numériques) ; ne jamais employer un mode basse impédance, souvent noté « LoZ » : il fausserait la mesure des accus.
- Un câble USB-C **qui transmet les données**, pas un câble « charge seule ».
- Une alimentation 5 V pour la première mise sous tension (étapes 2.1 à 2.7). Au mieux, une alimentation de laboratoire réglée sur **5,0 V et limitée à 0,5 A**, reliée à la prise USB-C : la limite réduit les dégâts en cas de court-circuit. À défaut, un chargeur USB.
- Pour relier l'alimentation de laboratoire à la prise USB-C : un câble USB-C **à fils nus**, ou un adaptateur USB-C à bornes à vis. Le + va sur `VBUS`, le − sur la masse (`GND`). Les couleurs des fils ne sont pas une garantie : vérifier le sens au multimètre **avant** de brancher la carte.
- Pour l'étape 2.9 : un adaptateur **USB-C de 3 A**, un testeur USB-C qui affiche le courant, une résistance de **6,8 Ω, 10 W** ou plus et deux pinces.
- Un ordinateur avec l'IDE Arduino, préparé comme plus bas. À partir de l'étape 2.8, la carte s'y branche directement, sans multiprise USB, sur une prise USB 3 (bleue) ou USB-C.
- Deux accus 18650 **sans protection intégrée**, du même modèle, chacun entre **3,6 et 3,9 V**.
- Un fil ou un trombone, pour simuler un bouton ou un détecteur.
- Le vérin, à partir de la partie 8 seulement.

## Où mesurer

Sauf indication contraire, fil **noir** du multimètre sur **GND**, fil rouge sur le point à mesurer. Les points de test sont des pastilles rondes, avec leur nom gravé à côté.

| Nom gravé | Ce que c'est | Où |
|---|---|---|
| GND | La masse. | À droite, sous le bornier ACTUATOR. |
| USB | L'arrivée 5 V de la prise USB-C. | En haut à gauche, zone BATTERY CHARGER. |
| SYS | La sortie du chargeur, qui alimente toute la carte. | En haut à gauche, zone BATTERY CHARGER, sous la puce. |
| BUS | La même, après le fusible électronique et l'interrupteur. | À droite, près du gros condensateur. |
| 3V3 | L'alimentation de l'ESP32. | En bas à gauche, zone 3.3V SUPPLY. |
| VBAT | Les accus, après la protection. | Zone INPUT PROTECTION. |
| B+ | Le plus de l'accu du haut. | Au centre, à gauche du bouton BOOT. |
| MID | Le point milieu entre les deux accus. | Au bord droit de la carte, à droite du cadre BALANCER 1, juste au-dessus de la patte d'accu. |
| B- | Le moins de l'accu du bas. | À gauche, juste au-dessus du cadre CELL PROTECTION. |

Le point EN existe aussi ; il ne sert pas ici. B+, MID et B- ont chacun une résistance de 1 kΩ en série : un multimètre de 10 MΩ ne la voit pas, un ohmmètre si.

<!--!figure points | docs/img/schemas/points-de-test.svg | Les dix points de test, à leur place sur la carte vue de dessus, et la valeur attendue. En rouge plein, les trois points des accus, à travers 1 kΩ.-->
<p align="center"><picture><source media="(prefers-color-scheme: dark)" srcset="../docs/img/schemas/points-de-test-dark.svg"><img src="../docs/img/schemas/points-de-test.svg" alt="Carte vue de dessus. GND et BUS sont à droite, MID au bord droit, B+ au centre, B- et 3V3 à gauche, VBAT et EN à gauche du centre, USB et SYS en haut à gauche." width="100%"></picture></p>
<p align="center"><em>Les dix points de test, à leur place sur la carte vue de dessus, et la valeur attendue. En rouge plein, les trois points des accus, à travers 1 kΩ.</em></p>

> [!CAUTION]
> **Les pattes des supports d'accus n'ont aucun fusible.** Accus en place, une pointe qui relie deux de ces pattes, ou une patte et la masse, met un accu en court-circuit direct. Mesurer seulement sur les points B+, MID et B- : leur résistance limite le courant à 4 mA environ s'ils se touchent.

## Préparer le programme de test

À faire une fois, avant de commencer. C'est **le** programme d'une carte neuve : il ne fait rien tout seul, la charge est bloquée et le vérin dort tant qu'une touche ne le demande pas.

1. Télécharger le dépôt : bouton « Code », puis « Download ZIP », ou `git clone https://github.com/Microcoaster/Switch-Track.git`.
2. Installer l'IDE Arduino 2 (`arduino.cc/en/software`).
3. Dans son gestionnaire de cartes, installer « esp32 » d'Espressif Systems.
4. Ouvrir `hardware/tests/SwitchTrack_test/SwitchTrack_test.ino`. Garder le fichier dans son dossier.
5. Choisir la carte « ESP32 Dev Module ». Le port se choisit à l'étape 3.1, carte branchée.
6. Cliquer sur « Vérifier » : le programme doit compiler sans erreur.

| Touche | Ce qu'elle lance |
|---|---|
| `e` | État général : source, BUS, défauts, accus, charge |
| `u` | En direct : USB, courant annoncé par la prise, BUS |
| `l` `L` | Les cinq LED de l'ESP32, une par une, puis par paires |
| `b` | Boutons et détecteurs, en direct ; une touche pour sortir |
| `m` | Tensions des accus |
| `1` `2` `3` | Les blocages de charge, l'un après l'autre |
| `W` | Réveil de la protection des accus, 2 s |
| `C` | Vraie charge, 10 s |
| `a` `z` | Un à-coup du vérin de 0,3 s, dans un sens puis dans l'autre |
| `A` `Z` | Une course entière, 6 s au plus |
| `B` `i` `v` `S` | Partie 9 seulement |
| `x` | **Tout arrêter** |
| `?` | Le menu |

## Partie 1 : carte seule

Aucun accu, aucun câble. Pour les étapes 1.3 à 1.6 et 1.9, le fil **noir est sur GND** : à l'envers, la mesure est fausse.

| N° | Geste | Valeur attendue | Relevé | Fait |
|---|---|---|---|---|
| 1.1 | Regarder la carte à la loupe : prise USB-C, ESP32, puces carrées, supports d'accus. | Aucun pont de soudure, aucune pièce manquante ou de travers. Les deux pastilles nues **JP1** ne sont pas reliées. | | ☐ |
| 1.2 | Mettre l'interrupteur OFF / ON sur OFF. | | | ☐ |
| 1.3 | Ohmmètre entre GND et **3V3**. | Plus de 500 Ω. La valeur monte pendant la mesure, c'est normal. | ____ Ω | ☐ |
| 1.4 | Ohmmètre entre GND et **BUS**. | Plus de 500 Ω, au bout d'une minute au plus : le gros condensateur part de 0 Ω et monte lentement. | ____ Ω | ☐ |
| 1.5 | Ohmmètre entre GND et **USB**. | Plus de 500 Ω. | ____ Ω | ☐ |
| 1.6 | Ohmmètre entre GND et **VBAT**. | Plus de 500 Ω. | ____ Ω | ☐ |
| 1.7 | Ohmmètre, trois mesures : rouge **B+** / noir **MID** ; rouge **MID** / noir **B-** ; rouge **B+** / noir **B-**. | **Plus de 2,5 kΩ** chaque fois : les deux résistances de 1 kΩ comptent dans la mesure. Vers 2 kΩ, c'est un court-circuit : **ne jamais mettre d'accus**, aucun fusible ne protège cet endroit. | ____ Ω, ____ Ω, ____ Ω | ☐ |
| 1.8 | Ohmmètre entre les contacts des logements d'accus (dessous) et les points de test. | Dans chaque logement, un contact est relié à **MID**, par **1 kΩ à 5 % près**. L'autre est relié à **B+** dans un logement, côté gravé +, et à **B-** dans l'autre, côté gravé −, par 1 kΩ aussi. | | ☐ |
| 1.9 | Ohmmètre entre GND et **SYS**. | Plus de 500 Ω, au bout d'une minute au plus. | ____ Ω | ☐ |
| 1.10 | Ohmmètre entre **SYS** et **VBAT**, dans les deux sens. | Plus de 500 Ω dans un sens au moins : une diode peut se voir dans l'autre. Sinon, regarder JP1. | ____ Ω, ____ Ω | ☐ |

Une valeur qui reste proche de 0 Ω, ou de 2 kΩ en 1.7, est un court-circuit : ne pas brancher la carte.

## Partie 2 : sur USB, sans accus ni vérin

| N° | Geste | Valeur attendue | Relevé | Fait |
|---|---|---|---|---|
| 2.1 | Interrupteur sur **OFF**. Brancher l'alimentation 5 V. | LED POWER éteinte. La LED CHARGE peut clignoter : charge non autorisée, c'est normal. Une alimentation de laboratoire ne reste pas en limite de courant. | | ☐ |
| 2.2 | Mesurer **USB**. | 4,75 à 5,25 V. | ____ V | ☐ |
| 2.3 | Mesurer **3V3**. | Moins de 0,5 V : la carte est à l'arrêt. **BUS** aussi, une fois le gros condensateur vidé. **SYS**, lui, est déjà entre 6,2 et 6,6 V. | ____ V | ☐ |
| 2.4 | Interrupteur sur **ON**. | LED POWER allumée, blanche. | | ☐ |
| 2.5 | Mesurer **BUS**. | **6,2 à 6,6 V**, comme SYS à 0,1 V près. Vers 5 V ou moins, débrancher : le chargeur n'alimente pas la carte. | ____ V | ☐ |
| 2.6 | Mesurer **3V3**. | **3,2 à 3,45 V**. Sinon, débrancher tout de suite. | ____ V | ☐ |
| 2.7 | Attendre une minute, puis toucher les puces du bout du doigt. | Rien de chaud. | | ☐ |
| 2.8 | Débrancher. Brancher la carte sur l'ordinateur, interrupteur sur **ON**. Sur OFF, l'ordinateur ne voit rien. | Un nouveau port série apparaît (CP2102N). Sinon, essayer un autre câble, puis installer le pilote « CP210x » de Silicon Labs. | port ______ | ☐ |
| 2.9 | Brancher la carte sur l'adaptateur de 3 A, à travers le testeur USB. Interrupteur sur ON, attendre 10 s. Relier la résistance de 6,8 Ω entre **SYS** et **GND**, 5 s au plus : elle chauffe vite. | Le testeur monte vers 1,3 à 1,6 A. SYS reste au-dessus de 5,8 V, la LED POWER ne s'éteint pas. | ____ A, ____ V | ☐ |

> [!IMPORTANT]
> **L'étape 2.9 est le premier point incertain de la carte.** À l'allumage, le chargeur commence limité à 0,5 A, et sa notice ne dit pas s'il suit ensuite la vraie limite de la prise. Si le testeur reste vers 0,5 A et que SYS s'effondre, la carte reste bonne **avec des accus**, et la suite de la fiche est valable. Sans accus, le vérin ne doit alors pas être utilisé : le noter sur la carte. Le remède est dans le rapport de conception, **Ce qui reste, et pourquoi**.

## Partie 3 : programme de test

| N° | Geste | Valeur attendue | Relevé | Fait |
|---|---|---|---|---|
| 3.1 | Dans l'IDE, choisir le port apparu à l'étape 2.8, puis téléverser `SwitchTrack_test.ino`. | Téléversement réussi sans toucher aux boutons. Sinon, maintenir BOOT pendant « Connecting… » et réessayer avant de conclure à une panne. | | ☐ |
| 3.2 | Ouvrir le moniteur série à 115200 bauds. | Le menu s'affiche, puis l'état général. Sinon, taper `?`. | | ☐ |
| 3.3 | Lire l'état général (touche `e`). | Source : USB. BUS : 6,2 à 6,6 V, à 3 % près de la mesure au multimètre. Pilote du vérin : OK ou DEFAUT, les deux conviennent, car il dort. Commandes de charge : IO17=0, IO2=0. « Accu du bas lu a presque 0 : accus absents ». Témoin de charge : clignote, ou fixe à 1. | | ☐ |
| 3.4 | Touche `l`. | De gauche à droite, une par une : WIFI verte, TRAIN blanche, ERR rouge, LEFT verte, RIGHT jaune. | | ☐ |
| 3.5 | Touche `L`. | LEFT et RIGHT ensemble, puis ERR et TRAIN ensemble, même programme figé. À la fin, les quatre sont éteintes, sans lueur. | | ☐ |
| 3.6 | Touche `u`. Débrancher, retourner la fiche USB-C, rebrancher, puis `u` de nouveau. | Le même courant annoncé dans les deux sens : 0,5, 1,5 ou 3 A selon l'ordinateur. | ____ V, ____ V | ☐ |
| 3.7 | Touche `b`, puis appuyer sur le bouton SWITCH. | SWITCH : « ACTIF », puis « relache ». | | ☐ |
| 3.8 | Toujours dans `b` : relier avec un fil **S** et **G** du bornier SENSOR 1, puis du bornier SENSOR 2. | SENSOR 1 : « ACTIF », puis SENSOR 2 : « ACTIF ». | | ☐ |
| 3.9 | Toujours dans `b` : sur le connecteur BUTTONS, relier **A** et **G**, puis **B** et **G**. | BOUTON A : « ACTIF », puis BOUTON B : « ACTIF ». | | ☐ |
| 3.10 | Mesurer entre **3V** et **G** d'un bornier SENSOR, sans détecteur branché. | 3,1 à 3,45 V. | ____ V | ☐ |
| 3.11 | Appuyer sur RESET. | Le menu se réaffiche. Sinon, taper `?`. | | ☐ |

## Partie 4 : avec les accus

**Avant de les insérer**, mesurer chaque accu : entre **3,6 et 3,9 V**, et moins de **0,1 V d'écart** entre les deux.

| Accu 1 | Accu 2 | Écart |
|---|---|---|
| ____ V | ____ V | ____ V |

> [!WARNING]
> Une fois les accus en place, plus jamais d'ohmmètre sur la carte, et ne jamais toucher deux pattes des supports d'accus avec la même pointe : c'est le court-circuit direct d'un accu, sans fusible.

| N° | Geste | Valeur attendue | Relevé | Fait |
|---|---|---|---|---|
| 4.1 | USB débranché, interrupteur sur OFF. Insérer les deux accus **dans le sens des repères + / −** des logements ; ils sont tête-bêche. | Rien ne chauffe, rien ne s'allume. | | ☐ |
| 4.2 | Mesurer noir **B-** / rouge **MID**, puis noir **MID** / rouge **B+**. | Deux valeurs **positives**, égales à celles du tableau à 0,02 V près. Une valeur négative : accu à l'envers, le retirer. | ____ V, ____ V | ☐ |
| 4.3 | Interrupteur sur ON, toujours sans USB. | La carte démarre, ou rien ne se passe : les deux sont normaux juste après l'insertion. | | ☐ |
| 4.4 | Brancher l'ordinateur, interrupteur sur ON, moniteur série, touche `m`. | Les deux tensions s'affichent, ou « Accu du bas lu a presque 0 : […] protection des accus coupee ». | | ☐ |
| 4.5 | **Seulement si** la protection est coupée : touche `W`, puis `O` pour confirmer. | « Protection reveillee », et les deux tensions s'affichent. Si elle reste coupée, ne pas insister : retirer les accus. | | ☐ |
| 4.6 | Touche `m`. Comparer avec le multimètre, fil noir sur GND : **VBAT** et **MID**. | Total affiché = VBAT à 0,5 V près. Accu du bas affiché = MID à 0,2 V près. | tableau suivant | ☐ |

Tant que la protection est coupée, avant 4.5, les mesures par rapport à GND paraissent fausses : VBAT vers 0, MID négatif. Seules les mesures de 4.2 comptent.

Noter les deux écarts. Le vrai programme les corrigera, avec deux nouvelles mesures aux mêmes points ; au-delà de 8 %, il refuse, et le défaut est sur la carte.

| Point | Multimètre | Affiché |
|---|---|---|
| VBAT | ____ V | ____ V |
| MID | ____ V | ____ V |

## Partie 5 : les deux blocages de charge

**La partie la plus importante.** La carte ne doit jamais charger sans les deux autorisations du programme. USB branché sur l'ordinateur, accus en place, interrupteur sur ON, moniteur série ouvert.

> [!CAUTION]
> Un seul « ECHEC », ou une LED CHARGE qui reste allumée fixe : **débrancher l'USB, retirer les accus et ne plus utiliser la carte.** Un des blocages de charge est en panne. Noter l'étape, et ne pas remettre d'accus avant d'avoir trouvé le défaut.

| N° | Geste | Valeur attendue | Relevé | Fait |
|---|---|---|---|---|
| 5.1 | Touche `1` : les deux commandes à 0. | « BON : pas de charge ». LED CHARGE : clignote ou éteinte, **jamais allumée fixe**. | LED : ______ | ☐ |
| 5.2 | Touche `2` : première commande seule. | « BON : pas de charge ». Le témoin **clignote**. S'il reste fixe à 1, le noter et **ne pas faire la partie 6** : rien ne prouve alors que le second blocage agit. | témoin : ______ | ☐ |
| 5.3 | Touche `3` : seconde commande seule. | « BON : pas de charge ». Le témoin reste **fixe à 1**. | témoin : ______ | ☐ |
| 5.4 | Interrupteur sur OFF, USB toujours branché, attendre 10 s. | LED CHARGE : clignote ou éteinte, **jamais allumée fixe**. | LED : ______ | ☐ |
| 5.5 | Interrupteur sur ON, maintenir RESET 10 s. | Comme en 5.4. Rouvrir ensuite le moniteur série. | LED : ______ | ☐ |

Le programme refuse ces essais (« l'essai ne prouverait rien ») si l'USB ou les accus manquent, ou si la protection est coupée : faire d'abord l'étape 4.5.

En 5.1 et 5.4, noter si la LED clignote ou reste éteinte : la notice du chargeur ne le dit pas clairement.

## Partie 6 : vraie charge, 10 secondes

Seulement si toute la partie 5 est bonne.

| N° | Geste | Valeur attendue | Relevé | Fait |
|---|---|---|---|---|
| 6.1 | Touche `C`, vérifier les tensions affichées, puis `O` pour confirmer. | LED CHARGE **allumée fixe**. Le moniteur affiche « CHARGE EN COURS ». | | ☐ |
| 6.2 | Pendant ces 10 s, mesurer **VBAT**. | Quelques dixièmes de volt au plus au-dessus du repos, jamais plus de 8,5 V. | ____ V | ☐ |
| 6.3 | Attendre la fin des 10 s. | Le programme coupe seul. LED CHARGE plus allumée fixe. Les tensions reviennent près de celles du départ. | ____ V | ☐ |
| 6.4 | Toucher la puce du chargeur et la bobine voisine, zone BATTERY CHARGER. | Tiède au plus. | | ☐ |
| 6.5 | Refaire les touches `2` puis `3`. | Toujours « BON : pas de charge ». Le résultat a maintenant toute sa valeur : la charge vient de marcher. | | ☐ |

Le programme refuse l'essai si un accu est sous 3,00 V ou au-dessus de 4,15 V. Si la carte redémarre ou si le port série disparaît pendant la charge, la prise USB de l'ordinateur est trop faible : en essayer une autre.

## Partie 7 : fonctionnement sur accus

| N° | Geste | Valeur attendue | Relevé | Fait |
|---|---|---|---|---|
| 7.1 | Débrancher l'USB, interrupteur sur ON. | La LED POWER reste allumée. | | ☐ |
| 7.2 | Mesurer **BUS**. | 7,0 à 7,8 V, égal au total des accus à 0,2 V près. | ____ V | ☐ |
| 7.3 | Mesurer **3V3**. | 3,2 à 3,45 V. | ____ V | ☐ |
| 7.4 | Rebrancher l'USB, rouvrir le moniteur série, touche `e`. | Source : USB. La carte n'a pas redémarré : le menu ne s'est pas réaffiché. | | ☐ |
| 7.5 | Débrancher l'USB, interrupteur sur OFF. | Tout s'éteint. | | ☐ |

Sur accus, la carte ne démarre qu'au-dessus d'un total de 6,2 à 7,1 V selon les cartes, soit un peu plus de 3,5 V par accu dans le pire cas. Des accus plus bas doivent d'abord être rechargés.

## Partie 8 : le vérin

Carte éteinte, USB débranché et interrupteur sur OFF, brancher le vérin sur le bornier ACTUATOR. Rien ne doit gêner sa course. Puis USB sur l'ordinateur, interrupteur sur ON.

Avant de commencer, touche `e` : la ligne « Verin » doit dire « 6.0 V permis (accus bons) ». Il faut pour cela 7,0 V au moins au total, et 3,4 V par accu. Refaire ensuite l'essai de la touche `3` : le programme en a besoin pour laisser les accus aider le vérin.

| N° | Geste | Valeur attendue | Relevé | Fait |
|---|---|---|---|---|
| 8.1 | Touche `a`. | Le vérin bouge 0,3 s. Courant affiché : 1,15 A au plus. S'il ne bouge pas et que le courant est presque nul, il est déjà en butée de ce côté : passer à 8.2. | ____ A | ☐ |
| 8.2 | Touche `z`. | Il bouge 0,3 s dans l'autre sens. Il doit bouger dans au moins un des deux sens. | ____ A | ☐ |
| 8.3 | Multimètre sur **BUS**, en mode MIN s'il en a un. Refaire `a` puis `z`. | **6,0 V au moins** pendant le mouvement, au multimètre comme à l'écran. | ____ V | ☐ |
| 8.4 | Touche `A`, puis `Z`. | Une course entière dans chaque sens. Le vérin s'arrête de lui-même, par sa fin de course interne, et le programme donne la durée. | | ☐ |
| 8.5 | Après quelques à-coups, toucher la puce du pilote, zone H-BRIDGE. | Tiède au plus. | | ☐ |

- **« Defaut signale par le pilote du verin »** : un court-circuit ou une surchauffe côté vérin. Vérifier le bornier et les fils, laisser refroidir, recommencer.
- **« Refuse : prise trop faible… »** : les accus sont absents ou trop bas, et la prise ne donne que 0,5 A. Recharger les accus, ou changer de prise.
- **Sens inversé** : échanger les deux fils du vérin sur le bornier.

## Partie 9 : la première carte seulement

Ces essais vérifient la conception, pas la soudure : **une carte suffit** par fabrication. Ils demandent une alimentation de laboratoire à deux sorties, un oscilloscope et l'habitude de s'en servir. Sans ce matériel, laisser cette partie de côté et le noter ; la carte reste utilisable avec des accus, sous surveillance.

> [!CAUTION]
> **Jamais de vrais accus aux étapes 9.4, 9.6 et 9.7.** Des sorties d'alimentation isolées, en série, prennent leur place : la première entre **B-** et **MID**, la seconde entre **MID** et **B+**, sur les pattes des supports et non sur les points de test. Limiter chacune à 1 A, et poser à ses bornes une résistance de 10 Ω, 5 W : une alimentation ne sait pas recevoir le courant de charge. En 9.7, l'ampèremètre va entre cette résistance et la carte. Au premier branchement, réveiller la protection comme à l'étape 4.5.

| N° | Geste | Valeur attendue | Relevé | Fait |
|---|---|---|---|---|
| 9.1 | **Avant la partie 2** : dessouder R191 et R192. Oscilloscope sur **SYS**, brancher l'USB. Les ressouder ensuite. | Une seule montée, sans retour. SYS se pose entre 6,2 et 6,6 V. | ____ V | ☐ |
| 9.2 | Prise de 0,5 A, sans accus, interrupteur sur ON : brancher vingt fois. | La carte démarre vingt fois, sans redémarrer en boucle. | ____ / 20 | ☐ |
| 9.3 | Prises de 0,5 A, 1,5 A et 3 A, sans accus. Charger **SYS** peu à peu, lire le courant USB quand SYS commence à baisser. | 0,46 à 0,55 A ; 1,23 à 1,45 A ; 2,25 à 2,65 A. | ____ A, ____ A, ____ A | ☐ |
| 9.4 | Sans USB, alimentations à la place des accus : monter lentement le total, puis le baisser. | Démarrage entre 6,2 et 7,1 V. Coupure entre 5,6 et 6,4 V. | ____ V, ____ V | ☐ |
| 9.5 | Vérin branché, table calée à mi-course, touche `B`. D'abord avec les accus sur une prise de 0,5 A ; puis sans accus sur 1,5 A et sur 3 A. Accus et prises se changent carte éteinte. | Aucun redémarrage. SYS reste 0,5 V au-dessus de l'USB. Avec les accus, refaire après la touche `i` et noter la différence. | ____ V, ____ V, ____ V | ☐ |
| 9.6 | **Second surveillant.** USB branché, chaque alimentation à 3,8 V, touche `S`. Monter lentement la première ; recommencer avec l'autre. | Le témoin passe à « COUPE » entre **4,225 et 4,275 V**, et revient vers 4,05 V. | ____ V, ____ V | ☐ |
| 9.7 | Interrupteur sur OFF, sans USB, ampèremètre en série avec les alimentations, à 7,4 V au total. | 56 à 76 µA. | ____ µA | ☐ |
| 9.8 | Accus à moitié vides, prise de 3 A, le vrai programme en charge pendant 30 min. Température de la puce du chargeur. | Moins de 90 °C en surface. | ____ °C | ☐ |

En 9.6, si le témoin ne dit jamais « COUPE » à 4,30 V, arrêter : **le second surveillant ne marche pas**, et rien d'autre ne le signalerait. En 9.5, si la table ne va pas au bout à 4 V, la touche `v` essaie 4,5 V sur une prise de 1,5 A ; la remettre à 4,0 V ensuite.

## Après cette fiche

Toutes les parties sont bonnes : éteindre la carte (USB débranché, interrupteur sur OFF), retirer les accus et débrancher le vérin. Charger ensuite le vrai programme depuis la racine du dépôt, avec Python (`python.org`) et PlatformIO (`platformio.org`) :

```sh
pip install platformio
python -m platformio run -e carte-v1 -t upload
```

> [!CAUTION]
> **Avec ce programme, la table bouge toute seule**, au plus tôt 15 s après l'allumage, en mode manuel, tant que le vérin n'a pas été réglé. Une fois le vérin rebranché, garder la voie libre à chaque allumage.

Suivre alors les premiers essais du programme, dans `docs/essais-carte-v1.md`. Sur la table, ils vérifient ses gardes, sans accus ni vérin, puis étalonnent la mesure des accus. La carte est ensuite montée et câblée, éteinte. Viennent enfin le réglage du vérin et une première charge complète, sous surveillance.

<!--github-->
<a href="../docs/essais-carte-v1.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../docs/img/boutons/essais-carte-dark.svg"><img src="../docs/img/boutons/essais-carte.svg" alt="Premiers essais sur la carte" height="40"></picture></a>
<!--fin-->

## Ce que cette fiche ne vérifie pas

- La charge complète jusqu'à 4,2 V par accu, l'équilibrage, l'arrêt en fin de charge et les coupures de sécurité (accu trop bas, trop chaud). Cela se fait avec le vrai programme, en plusieurs heures et sous surveillance.
- Le vérin sur accus seuls : le moniteur série ne marche pas sans USB.
- Les gardes du vrai programme : coupure du vérin s'il plante ou se fige.
- Le Wi-Fi et sa portée.
- L'autonomie.
- Les protections contre les erreurs de branchement : elles ne se provoquent pas volontairement.

<!--github-->
<a href="../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../docs/img/boutons/projet-dark.svg"><img src="../docs/img/boutons/projet.svg" alt="Page du projet" height="40"></picture></a>&nbsp; <a href="#mise-en-service-de-la-carte-switch-track-v10"><picture><source media="(prefers-color-scheme: dark)" srcset="../docs/img/boutons/haut-dark.svg"><img src="../docs/img/boutons/haut.svg" alt="Haut de page" height="40"></picture></a>
<!--fin-->
