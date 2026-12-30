<!-- Cette page est aussi la source du PDF à imprimer : python hardware/manuel/source/construire.py fiche -->

# Mise en service de la carte Switch Track v1.0

<!--github-->
<a href="../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../docs/img/boutons/projet-dark.svg"><img src="../docs/img/boutons/projet.svg" alt="Page du projet" height="40"></picture></a>&nbsp; <a href="FICHE_TESTS_SwitchTrack_v1.0.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../docs/img/boutons/francais-actif-dark.svg"><img src="../docs/img/boutons/francais-actif.svg" alt="Français" height="40"></picture></a>&nbsp; <a href="en/TEST_SHEET_SwitchTrack_v1.0.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../docs/img/boutons/english-dark.svg"><img src="../docs/img/boutons/english.svg" alt="English" height="40"></picture></a>&nbsp; <a href="manuel/Fiche_mise_en_service_SwitchTrack_v1.0.pdf"><picture><source media="(prefers-color-scheme: dark)" srcset="../docs/img/boutons/fiche-pdf-dark.svg"><img src="../docs/img/boutons/fiche-pdf.svg" alt="Fiche à imprimer (PDF)" height="40"></picture></a>
<!--fin-->

La vérification d'une carte neuve, sortie de l'assemblage. À suivre **dans l'ordre**, une fiche par carte. Compter environ 45 minutes, d'après une estimation.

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

<!--github-->
<a href="#partie-1--carte-seule"><picture><source media="(prefers-color-scheme: dark)" srcset="../docs/img/boutons/numero-1-dark.svg"><img src="../docs/img/boutons/numero-1.svg" alt="1" height="40"></picture></a>&nbsp; <a href="#partie-2--sur-usb-sans-accus-ni-vérin"><picture><source media="(prefers-color-scheme: dark)" srcset="../docs/img/boutons/numero-2-dark.svg"><img src="../docs/img/boutons/numero-2.svg" alt="2" height="40"></picture></a>&nbsp; <a href="#partie-3--programme-de-test"><picture><source media="(prefers-color-scheme: dark)" srcset="../docs/img/boutons/numero-3-dark.svg"><img src="../docs/img/boutons/numero-3.svg" alt="3" height="40"></picture></a>&nbsp; <a href="#partie-4--avec-les-accus"><picture><source media="(prefers-color-scheme: dark)" srcset="../docs/img/boutons/numero-4-dark.svg"><img src="../docs/img/boutons/numero-4.svg" alt="4" height="40"></picture></a>&nbsp; <a href="#partie-5--les-deux-blocages-de-charge"><picture><source media="(prefers-color-scheme: dark)" srcset="../docs/img/boutons/numero-5-dark.svg"><img src="../docs/img/boutons/numero-5.svg" alt="5" height="40"></picture></a>&nbsp; <a href="#partie-6--vraie-charge-10-secondes"><picture><source media="(prefers-color-scheme: dark)" srcset="../docs/img/boutons/numero-6-dark.svg"><img src="../docs/img/boutons/numero-6.svg" alt="6" height="40"></picture></a>&nbsp; <a href="#partie-7--fonctionnement-sur-accus"><picture><source media="(prefers-color-scheme: dark)" srcset="../docs/img/boutons/numero-7-dark.svg"><img src="../docs/img/boutons/numero-7.svg" alt="7" height="40"></picture></a>&nbsp; <a href="#partie-8--le-vérin"><picture><source media="(prefers-color-scheme: dark)" srcset="../docs/img/boutons/numero-8-dark.svg"><img src="../docs/img/boutons/numero-8.svg" alt="8" height="40"></picture></a>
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

- Un multimètre : tension continue et ohmmètre.
- Un câble USB-C **qui transmet les données**, pas un câble « charge seule ».
- Une alimentation 5 V pour la première mise sous tension (étapes 2.1 à 2.7). Au mieux, une alimentation de laboratoire réglée sur **5,0 V et limitée à 0,5 A**, reliée à la prise USB-C : la limite réduit les dégâts en cas de court-circuit. À défaut, un chargeur USB 5 V / 2 A.
- Pour relier l'alimentation de laboratoire à la prise USB-C : un câble USB-C **à fils nus**, ou un adaptateur USB-C à bornes à vis. Le + va sur `VBUS`, le − sur la masse (`GND`). Les couleurs des fils ne sont pas une garantie : vérifier le sens au multimètre **avant** de brancher la carte.
- Un ordinateur avec l'IDE Arduino, préparé comme plus bas. À partir de l'étape 2.8, la carte s'y branche directement, sans multiprise USB, sur une prise USB 3 (bleue) ou USB-C.
- Deux accus 18650 **sans protection intégrée**, du même modèle, chacun entre **3,6 et 3,9 V**.
- Un fil ou un trombone, pour simuler un bouton ou un détecteur.
- Le vérin, à la dernière partie seulement.

## Où mesurer

Sauf indication contraire, fil **noir** du multimètre sur **GND**, fil rouge sur le point à mesurer. Les points de test sont des pastilles rondes, avec leur nom gravé à côté.

| Nom gravé | Ce que c'est | Où |
|---|---|---|
| GND | La masse. | À droite, sous le bornier ACTUATOR. |
| USB | L'arrivée 5 V de la prise USB-C. | En haut à gauche, zone BATTERY CHARGER. |
| BUS | L'alimentation générale de la carte. | À droite, près du gros condensateur. |
| 3V3 | L'alimentation de l'ESP32. | En bas à gauche, zone 3.3V SUPPLY. |
| VBAT | Les accus, après la protection. | Zone INPUT PROTECTION. |
| B+ | Le plus de l'accu du haut. | En bas du cadre POWER SELECT, à gauche du bouton BOOT. |
| MID | Le point milieu entre les deux accus. | Au bord droit de la carte, à droite du cadre BALANCER 1, juste au-dessus de la patte d'accu. |
| B- | Le moins de l'accu du bas. | À gauche, au coin du cadre CELL PROTECTION. |

Les points SYS et EN existent aussi ; ils ne servent pas ici.

<!--!figure points | docs/img/schemas/points-de-test.svg | Les dix points de test, à leur place sur la carte vue de dessus, et la valeur attendue. En rouge plein, les trois points reliés aux accus sans fusible.-->
<p align="center"><picture><source media="(prefers-color-scheme: dark)" srcset="../docs/img/schemas/points-de-test-dark.svg"><img src="../docs/img/schemas/points-de-test.svg" alt="Carte vue de dessus. GND et BUS sont à droite, MID au bord droit, B+ au centre, B- et 3V3 à gauche, VBAT et EN à gauche du centre, USB et SYS en haut à gauche." width="100%"></picture></p>
<p align="center"><em>Les dix points de test, à leur place sur la carte vue de dessus, et la valeur attendue. En rouge plein, les trois points reliés aux accus sans fusible.</em></p>

> [!CAUTION]
> **B+, MID et B- sont reliés aux accus sans aucun fusible.** Accus en place, ne jamais les relier entre eux, ni par un fil, ni par une pointe, ni par l'ohmmètre. Relier **B-** et **MID** met un accu en court-circuit direct.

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
| `e` | État général : source, défauts, accus, charge |
| `l` | Les cinq LED de l'ESP32, une par une |
| `b` | Boutons et détecteurs, en direct ; une touche pour sortir |
| `m` | Tensions des accus |
| `1` `2` `3` | Les blocages de charge, l'un après l'autre |
| `W` | Réveil de la protection des accus, 2 s |
| `C` | Vraie charge, 10 s |
| `a` `z` | Un à-coup du vérin de 0,3 s, dans un sens puis dans l'autre |
| `x` | **Tout arrêter** |
| `?` | Le menu |

## Partie 1 : carte seule

Aucun accu, aucun câble. Pour les étapes 1.3 à 1.6, le fil **noir est sur GND** : à l'envers, la mesure est fausse.

| N° | Geste | Valeur attendue | Relevé | Fait |
|---|---|---|---|---|
| 1.1 | Regarder la carte à la loupe : prise USB-C, ESP32, puces carrées, supports d'accus. | Aucun pont de soudure, aucune pièce manquante ou de travers. | | ☐ |
| 1.2 | Mettre l'interrupteur OFF / ON sur OFF. | | | ☐ |
| 1.3 | Ohmmètre entre GND et **3V3**. | Plus de 500 Ω. La valeur monte pendant la mesure, c'est normal. | ____ Ω | ☐ |
| 1.4 | Ohmmètre entre GND et **BUS**. | Plus de 500 Ω, au bout d'une minute au plus : le gros condensateur part de 0 Ω et monte lentement. | ____ Ω | ☐ |
| 1.5 | Ohmmètre entre GND et **USB**. | Plus de 500 Ω. | ____ Ω | ☐ |
| 1.6 | Ohmmètre entre GND et **VBAT**. | Plus de 500 Ω. | ____ Ω | ☐ |
| 1.7 | Ohmmètre, trois mesures : rouge **B+** / noir **MID** ; rouge **MID** / noir **B-** ; rouge **B+** / noir **B-**. | Plus de 500 Ω chaque fois. Sinon, **ne jamais mettre d'accus** : aucun fusible ne protège ces points. | ____ Ω, ____ Ω, ____ Ω | ☐ |
| 1.8 | Ohmmètre entre les contacts des logements d'accus (dessous) et les points de test. | Dans chaque logement, un contact est relié à **MID** (moins de 2 Ω). L'autre est relié à **B+** dans un logement, côté gravé +, et à **B-** dans l'autre, côté gravé −. | | ☐ |

Une valeur qui reste proche de 0 Ω est un court-circuit : ne pas brancher la carte.

## Partie 2 : sur USB, sans accus ni vérin

| N° | Geste | Valeur attendue | Relevé | Fait |
|---|---|---|---|---|
| 2.1 | Interrupteur sur **OFF**. Brancher l'alimentation 5 V. | LED POWER éteinte. La LED CHARGE peut clignoter : charge non autorisée, c'est normal. Une alimentation de laboratoire ne reste pas en limite de courant. | | ☐ |
| 2.2 | Mesurer **USB**. | 4,75 à 5,25 V. | ____ V | ☐ |
| 2.3 | Mesurer **3V3**. | Moins de 0,5 V : la carte est à l'arrêt. BUS reste à environ 4,8 V tant que l'USB est branché. | ____ V | ☐ |
| 2.4 | Interrupteur sur **ON**. | LED POWER allumée, blanche. | | ☐ |
| 2.5 | Mesurer **BUS**. | Environ **4,8 V**. Accepté de 4,5 à 5,25 V pour la suite ; voir la note sur le vérin. | ____ V | ☐ |
| 2.6 | Mesurer **3V3**. | **3,2 à 3,45 V**. Sinon, débrancher tout de suite. | ____ V | ☐ |
| 2.7 | Attendre une minute, puis toucher les puces du bout du doigt. | Rien de chaud. | | ☐ |
| 2.8 | Débrancher. Brancher la carte sur l'ordinateur, interrupteur sur **ON**. Sur OFF, l'ordinateur ne voit rien. | Un nouveau port série apparaît (CP2102N). Sinon, essayer un autre câble, puis installer le pilote « CP210x » de Silicon Labs. | port ______ | ☐ |

> [!NOTE]
> **Le BUS et le vérin.** Le pont qui alimente le vérin (DRV8876) demande au moins 4,5 V. Un BUS à 4,5 V suffit donc à l'ESP32, qui vit en 3,3 V, mais ne laisse **aucune marge** au vérin : le BUS baisse encore pendant un mouvement. Même à la valeur prévue, 4,8 V, la marge n'est que de 0,3 V. Sous 4,8 V, les parties 3 à 7 restent valables ; avant la partie 8, changer de câble ou de prise USB et mesurer de nouveau.

## Partie 3 : programme de test

| N° | Geste | Valeur attendue | Relevé | Fait |
|---|---|---|---|---|
| 3.1 | Dans l'IDE, choisir le port apparu à l'étape 2.8, puis téléverser `SwitchTrack_test.ino`. | Téléversement réussi sans toucher aux boutons. Sinon, maintenir BOOT pendant « Connecting… » et réessayer avant de conclure à une panne. | | ☐ |
| 3.2 | Ouvrir le moniteur série à 115200 bauds. | Le menu s'affiche, puis l'état général. Sinon, taper `?`. | | ☐ |
| 3.3 | Lire l'état général (touche `e`). | Source : USB. Fusible électronique : OK. Pilote du vérin : OK ou DEFAUT, les deux conviennent, car il dort. Commandes de charge : IO17=0, IO2=0. « Accu du bas lu a presque 0 : accus absents ». Témoin de charge : clignote, ou fixe à 1. | | ☐ |
| 3.4 | Touche `l`. | De gauche à droite, une par une : WIFI verte, TRAIN blanche, ERR rouge, LEFT verte, RIGHT jaune. | | ☐ |
| 3.5 | Touche `b`, puis appuyer sur le bouton SWITCH. | SWITCH : « ACTIF », puis « relache ». | | ☐ |
| 3.6 | Toujours dans `b` : relier avec un fil **S** et **G** du bornier SENSOR 1, puis du bornier SENSOR 2. | SENSOR 1 : « ACTIF », puis SENSOR 2 : « ACTIF ». | | ☐ |
| 3.7 | Toujours dans `b` : sur le connecteur BUTTONS, relier **A** et **G**, puis **B** et **G**. | BOUTON A : « ACTIF », puis BOUTON B : « ACTIF ». | | ☐ |
| 3.8 | Mesurer entre **3V** et **G** d'un bornier SENSOR, sans détecteur branché. | 3,1 à 3,45 V. | ____ V | ☐ |
| 3.9 | Appuyer sur RESET. | Le menu se réaffiche. Sinon, taper `?`. | | ☐ |

## Partie 4 : avec les accus

**Avant de les insérer**, mesurer chaque accu : entre **3,6 et 3,9 V**, et moins de **0,1 V d'écart** entre les deux.

| Accu 1 | Accu 2 | Écart |
|---|---|---|
| ____ V | ____ V | ____ V |

> [!WARNING]
> Une fois les accus en place, plus jamais d'ohmmètre sur la carte, et ne jamais toucher deux points de test avec la même pointe. Ne jamais relier **B-** et **MID**, ni **MID** et **B+** : c'est le court-circuit direct d'un accu, sans fusible.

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
| 7.2 | Mesurer **BUS**. | 7,0 à 7,8 V, égal au total des accus à 0,1 V près. | ____ V | ☐ |
| 7.3 | Mesurer **3V3**. | 3,2 à 3,45 V. | ____ V | ☐ |
| 7.4 | Rebrancher l'USB, rouvrir le moniteur série, touche `e`. | Source : USB. | | ☐ |
| 7.5 | Débrancher l'USB, interrupteur sur OFF. | Tout s'éteint. | | ☐ |

Sur accus, la carte ne démarre qu'au-dessus d'un total de 6,3 à 7,0 V selon les cartes, soit 3,5 V par accu dans le pire cas. Des accus plus bas doivent d'abord être rechargés.

## Partie 8 : le vérin

Carte éteinte, USB débranché et interrupteur sur OFF, brancher le vérin sur le bornier ACTUATOR. Rien ne doit gêner sa course. Puis USB sur l'ordinateur, interrupteur sur ON.

Avant de commencer, mesurer **BUS** : environ 4,8 V. Relevé : ____ V. En dessous, changer de câble ou de prise USB (la raison est dans la partie 2).

| N° | Geste | Valeur attendue | Relevé | Fait |
|---|---|---|---|---|
| 8.1 | Touche `a`. | Le vérin bouge 0,3 s. Courant affiché : 1,15 A au plus. S'il ne bouge pas et que le courant est presque nul, il est déjà en butée de ce côté : passer à 8.2. | ____ A | ☐ |
| 8.2 | Touche `z`. | Il bouge 0,3 s dans l'autre sens. Il doit bouger dans au moins un des deux sens. | ____ A | ☐ |
| 8.3 | Multimètre sur **BUS**, en mode MIN s'il en a un. Refaire `a` puis `z`. | **4,6 V au moins** pendant le mouvement. En dessous, changer de prise ou de câble USB : le pont demande au moins 4,5 V. | ____ V | ☐ |
| 8.4 | Répéter la même touche jusqu'à la butée. | Le vérin s'arrête de lui-même, par sa fin de course interne. Le programme affiche « Courant presque nul ». | | ☐ |
| 8.5 | Après quelques à-coups, toucher la puce du pilote, zone H-BRIDGE. | Tiède au plus. | | ☐ |

- **« Defaut signale par le pilote du verin »** peut venir d'un BUS trop bas pendant le mouvement, pas forcément d'une panne. Mesurer BUS, changer de prise USB, recommencer.
- **Sur USB, le vérin ne reçoit qu'environ 4,8 V** : il est plus lent que sur accus.
- **Sens inversé** : échanger les deux fils du vérin sur le bornier.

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
- Le vérin sur accus, avec la limitation à 6 V : le moniteur série ne marche pas sans USB.
- Les gardes du vrai programme : coupure du vérin s'il plante ou se fige.
- Le Wi-Fi et sa portée.
- L'autonomie et la consommation à l'arrêt.
- Les protections contre les erreurs de branchement : elles ne se provoquent pas volontairement.

<!--github-->
<a href="../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../docs/img/boutons/projet-dark.svg"><img src="../docs/img/boutons/projet.svg" alt="Page du projet" height="40"></picture></a>&nbsp; <a href="#mise-en-service-de-la-carte-switch-track-v10"><picture><source media="(prefers-color-scheme: dark)" srcset="../docs/img/boutons/haut-dark.svg"><img src="../docs/img/boutons/haut.svg" alt="Haut de page" height="40"></picture></a>
<!--fin-->
