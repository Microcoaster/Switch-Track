# Fiche de tests – Switch Track v1.0

À suivre **dans l'ordre**, à la réception de chaque carte assemblée. Si une étape échoue : **s'arrêter, débrancher, noter ce qui a été vu**, et ne pas passer à la suivante.

Durée : environ 45 minutes par carte.

## Matériel

- Un multimètre (tension continue et ohmmètre).
- Un câble USB-C **qui transmet les données** (pas un câble « charge seule »).
- Un chargeur USB 5 V / 2 A : seulement pour la première mise sous tension (étapes 2.1 à 2.7).
- Un ordinateur avec l'IDE Arduino (carte « ESP32 Dev Module ») et le programme [SwitchTrack_test.ino](tests/SwitchTrack_test/SwitchTrack_test.ino). À partir de l'étape 2.8, la carte se branche sur l'ordinateur : prise USB 3 (bleue) ou USB-C, directement, sans multiprise USB.
- 2 accus 18650 **sans protection intégrée**, même modèle, chacun entre **3,6 et 3,9 V**.
- Un fil ou un trombone (pour simuler un bouton ou un détecteur).
- Le vérin, seulement à la dernière partie.

## Où mesurer

Sauf indication contraire, fil **noir** du multimètre sur le point **GND**, fil rouge sur le point à mesurer. Les points de test sont des pastilles rondes, avec leur nom gravé à côté. Tous les textes gravés sur la carte sont en anglais :

| Nom gravé | Ce que c'est | Où |
|---|---|---|
| GND | masse | à droite, sous le bornier ACTUATOR |
| USB | arrivée 5 V de la prise USB-C | zone BATTERY CHARGER, en haut à gauche |
| BUS | alimentation générale de la carte | à droite, près du gros condensateur |
| 3V3 | alimentation de l'ESP32 | en bas à gauche, zone 3.3V SUPPLY |
| VBAT | accus, après protection | zone INPUT PROTECTION |
| B+ | plus de l'accu du haut | zone POWER SELECT |
| MID | point milieu entre les deux accus | juste à gauche du cadre CELL PROTECTION |
| B- | moins de l'accu du bas | juste à gauche du cadre CELL PROTECTION, à 4 mm de MID |

(Les points SYS et EN existent aussi sur la carte ; ils ne servent pas dans cette fiche.)

## Partie 1 – Carte seule, sans accus, sans rien brancher

Pour 1.3 à 1.6 : fil **noir sur GND**, rouge sur l'autre point (à l'envers, la mesure est fausse).

| N° | Geste | Résultat attendu | Fait |
|---|---|---|---|
| 1.1 | Regarder la carte à la loupe : prise USB-C, ESP32, puces carrées | Pas de boule ni de pont de soudure entre deux pattes, aucune pièce de travers ou manquante | ☐ |
| 1.2 | Interrupteur OFF / ON sur OFF | – | ☐ |
| 1.3 | Ohmmètre entre GND et **3V3** | Plus de 500 Ω (la valeur monte pendant la mesure, c'est normal) | ☐ |
| 1.4 | Ohmmètre entre GND et **BUS** | Peut partir de 0 Ω et monter lentement (gros condensateur) : attendre jusqu'à 1 minute, puis plus de 500 Ω | ☐ |
| 1.5 | Ohmmètre entre GND et **USB** | Plus de 500 Ω | ☐ |
| 1.6 | Ohmmètre entre GND et **VBAT** | Plus de 500 Ω | ☐ |
| 1.7 | Ohmmètre, trois mesures : rouge sur **B+** / noir sur **MID** ; rouge sur **MID** / noir sur **B-** ; rouge sur **B+** / noir sur **B-** | Chaque fois plus de 500 Ω. Sinon **ne jamais mettre d'accus** (ces points ne sont protégés par aucun fusible) | ☐ |
| 1.8 | Ohmmètre entre les contacts des logements d'accus (dessous) et les points de test | Dans chaque logement, un contact est relié à **MID** (moins de 2 Ω). L'autre contact est relié à **B+** dans un logement (c'est son côté gravé +) et à **B-** dans l'autre (c'est son côté gravé −) | ☐ |

Une valeur qui reste proche de 0 Ω = court-circuit : ne pas brancher la carte.

## Partie 2 – Sur USB, sans accus, sans vérin

| N° | Geste | Résultat attendu | Fait |
|---|---|---|---|
| 2.1 | Brancher l'USB (chargeur 2 A), interrupteur sur **OFF** | LED POWER éteinte. La LED CHARGE peut clignoter (charge non autorisée, pas d'accus) : normal | ☐ |
| 2.2 | Mesurer **USB** | 4,75 à 5,25 V | ☐ |
| 2.3 | Mesurer **3V3** | Moins de 0,5 V (carte à l'arrêt). Le point BUS, lui, reste vers 5 V tant que l'USB est branché : normal | ☐ |
| 2.4 | Interrupteur sur **ON** | LED POWER allumée (blanche) | ☐ |
| 2.5 | Mesurer **BUS** | 4,5 à 5,25 V | ☐ |
| 2.6 | Mesurer **3V3** | **3,2 à 3,45 V**. Sinon débrancher tout de suite | ☐ |
| 2.7 | Attendre 1 minute, toucher les puces du bout du doigt | Rien de chaud | ☐ |
| 2.8 | Débrancher du chargeur, brancher sur l'ordinateur, **interrupteur sur ON** (sur OFF, l'ordinateur ne voit rien : ce n'est pas une panne) | Un nouveau port série apparaît (CP2102N). S'il n'apparaît pas : essayer un autre câble, puis installer le pilote « CP210x » de Silicon Labs | ☐ |

## Partie 3 – Programme de test

| N° | Geste | Résultat attendu | Fait |
|---|---|---|---|
| 3.1 | Téléverser `SwitchTrack_test.ino` | Téléversement réussi sans toucher aux boutons. S'il échoue : maintenir BOOT pendant « Connecting… » et réessayer avant de conclure à une panne | ☐ |
| 3.2 | Ouvrir le moniteur série à 115200 bauds | Le menu s'affiche, puis l'état général. Si rien ne s'affiche : taper `?` | ☐ |
| 3.3 | Lire l'état général (touche `e`) | Source : USB. Fusible : OK. Pilote du vérin : OK ou DEFAUT (il dort, les deux sont acceptables). Commandes de charge : IO17=0, IO2=0. « Accu du bas lu à presque 0 : accus absents ». Témoin de charge : clignote ou fixe à 1 | ☐ |
| 3.4 | Touche `l` | Les LED WIFI, TRAIN, ERR, LEFT, RIGHT s'allument une par une, dans cet ordre de gauche à droite, avec les bonnes couleurs (verte, blanche, rouge, verte, jaune) | ☐ |
| 3.5 | Touche `b`, puis appuyer sur le bouton SWITCH | « SWITCH : ACTIF » puis « relâché » | ☐ |
| 3.6 | Toujours dans `b` : relier avec un fil **S** et **G** du bornier SENSOR 1, puis SENSOR 2 | « SENSOR 1 : ACTIF », puis « SENSOR 2 : ACTIF » | ☐ |
| 3.7 | Toujours dans `b` : sur le connecteur BUTTONS, relier **A** et **G**, puis **B** et **G** | « BOUTON A : ACTIF », puis « BOUTON B : ACTIF » | ☐ |
| 3.8 | Mesurer entre **3V** et **G** d'un bornier SENSOR (aucun détecteur branché) | 3,1 à 3,45 V | ☐ |
| 3.9 | Appuyer sur RESET | Le menu se réaffiche (sinon taper `?`) | ☐ |

## Partie 4 – Avec les accus

**Avant d'insérer**, mesurer chaque accu au multimètre : chacun entre **3,6 et 3,9 V**, et moins de **0,1 V d'écart** entre les deux. Noter : accu 1 = ____ V, accu 2 = ____ V.

**Une fois les accus en place** : plus jamais d'ohmmètre sur la carte, et ne jamais toucher deux points de test avec la même pointe. Surtout **B-** et **MID**, qui sont à 4 mm l'un de l'autre : les relier met un accu en court-circuit direct, sans fusible.

| N° | Geste | Résultat attendu | Fait |
|---|---|---|---|
| 4.1 | USB débranché, interrupteur sur OFF. Insérer les deux accus **dans le sens des repères + / −** gravés dans les logements (les deux accus sont tête-bêche) | Rien ne chauffe, rien ne s'allume | ☐ |
| 4.2 | Mesurer : noir sur **B-** / rouge sur **MID**, puis noir sur **MID** / rouge sur **B+** | Deux valeurs **positives**, égales à celles notées plus haut (à 0,02 V près). Une valeur négative = accu à l'envers : le retirer | ☐ |
| 4.3 | Interrupteur sur ON (toujours sans USB) | Soit la carte démarre (LED POWER), soit rien : les deux sont normaux juste après insertion | ☐ |
| 4.4 | Brancher sur l'ordinateur, interrupteur sur ON, moniteur série, touche `m` | Soit les deux accus s'affichent avec leurs vraies tensions, soit « accu du bas lu à presque 0 : … protection coupée » | ☐ |
| 4.5 | **Seulement si** « protection coupée » : touche `W`, puis `O` pour confirmer | « Protection réveillée » et les deux tensions s'affichent. Si elle reste coupée : ne pas insister, retirer les accus | ☐ |
| 4.6 | Touche `m`. Comparer avec le multimètre (noir sur GND) : **VBAT** et **MID** | Total affiché = VBAT à 0,5 V près ; accu du bas affiché = MID à 0,2 V près. Noter les 4 valeurs (elles serviront à l'étalonnage du programme final) | ☐ |

Tant que la protection est coupée (avant 4.5), les mesures par rapport à GND paraissent fausses (VBAT vers 0, MID négatif) : c'est normal, seules les mesures de 4.2 comptent.

Valeurs pour l'étalonnage : VBAT multimètre ____ V / affiché ____ V ; MID multimètre ____ V / affiché ____ V.

## Partie 5 – Les deux blocages de charge (le test le plus important)

USB branché sur **l'ordinateur**, accus en place, interrupteur sur ON, moniteur série ouvert.

| N° | Geste | Résultat attendu | Fait |
|---|---|---|---|
| 5.1 | Touche `1` (les deux commandes à 0) | « BON : pas de charge ». LED CHARGE : clignote ou éteinte, **jamais allumée fixe** | ☐ |
| 5.2 | Touche `2` (première commande seule) | « BON : pas de charge ». Le témoin doit **clignoter**. S'il reste fixe à 1 : le noter et ne pas faire la Partie 6 avant de m'en parler | ☐ |
| 5.3 | Touche `3` (seconde commande seule) | « BON : pas de charge ». Le témoin doit rester **fixe à 1** | ☐ |
| 5.4 | Interrupteur sur OFF, USB toujours branché, attendre 10 s | LED CHARGE : clignote ou éteinte, **jamais allumée fixe** | ☐ |
| 5.5 | Interrupteur sur ON, maintenir le bouton RESET enfoncé 10 s | Même chose : jamais allumée fixe. Ensuite, rouvrir le moniteur série | ☐ |

Si un seul de ces essais affiche « ÉCHEC », ou si la LED CHARGE reste allumée fixe : **débrancher l'USB, retirer les accus, ne pas utiliser la carte** et me le signaler.

Le programme refuse ces essais (« l'essai ne prouverait rien ») si l'USB ou les accus manquent, ou si la protection est encore coupée : faire d'abord l'étape 4.5.

Noter ce que fait vraiment la LED CHARGE en 5.1 et 5.4 (clignote / éteinte) : la notice du chargeur ne le dit pas clairement.

## Partie 6 – Vraie charge, 10 secondes

| N° | Geste | Résultat attendu | Fait |
|---|---|---|---|
| 6.1 | Touche `C`, vérifier les tensions affichées, puis `O` pour confirmer | LED CHARGE **allumée fixe** ; le moniteur affiche « CHARGE EN COURS » | ☐ |
| 6.2 | Pendant ces 10 s, mesurer **VBAT** | Un peu plus haut qu'au repos (quelques dixièmes de volt au plus), jamais au-dessus de 8,5 V | ☐ |
| 6.3 | À la fin des 10 s | Le programme coupe seul. LED CHARGE : plus allumée fixe. Les tensions affichées reviennent près des valeurs de départ | ☐ |
| 6.4 | Toucher la puce du chargeur et la bobine à côté (zone BATTERY CHARGER) | Tiède au plus | ☐ |
| 6.5 | Refaire les touches `2` puis `3` | Toujours « BON : pas de charge ». C'est maintenant que ce résultat a toute sa valeur, puisqu'on vient de voir que la charge fonctionne quand elle est autorisée | ☐ |

Le programme refuse l'essai si un accu est sous 3,00 V ou au-dessus de 4,15 V : c'est voulu. Si la carte redémarre ou si le port série disparaît pendant la charge, le port USB de l'ordinateur est trop faible : essayer une autre prise.

## Partie 7 – Fonctionnement sur accus

| N° | Geste | Résultat attendu | Fait |
|---|---|---|---|
| 7.1 | Débrancher l'USB (interrupteur sur ON) | La LED POWER reste allumée | ☐ |
| 7.2 | Mesurer **BUS** | 7,0 à 7,8 V, égal au total des accus à 0,1 V près | ☐ |
| 7.3 | Mesurer **3V3** | 3,2 à 3,45 V | ☐ |
| 7.4 | Rebrancher l'USB, rouvrir le moniteur série, touche `e` | Source : USB | ☐ |
| 7.5 | Interrupteur sur OFF, USB débranché | Tout s'éteint | ☐ |

À savoir : sur accus, la carte ne démarre que si le total dépasse environ 6,3 à 7,0 V selon les cartes (soit 3,5 V par accu dans le pire cas). Des accus plus bas doivent d'abord être rechargés.

## Partie 8 – Le vérin (en dernier)

Brancher le vérin sur le bornier ACTUATOR, carte éteinte. Rien ne doit gêner sa course. USB branché sur l'ordinateur, interrupteur sur ON.

| N° | Geste | Résultat attendu | Fait |
|---|---|---|---|
| 8.1 | Touche `a` | Le vérin bouge 0,3 s. S'il ne bouge pas et que le courant affiché est presque nul, il est déjà en butée de ce côté : passer à 8.2. Courant affiché : 1,15 A au plus | ☐ |
| 8.2 | Touche `z` | Il bouge 0,3 s dans l'autre sens. Il doit bouger dans au moins un des deux sens | ☐ |
| 8.3 | Répéter la même touche jusqu'à la butée | En butée, le vérin s'arrête de lui-même (fin de course interne) et le programme affiche « courant presque nul » | ☐ |
| 8.4 | Après quelques à-coups, toucher la puce du pilote (zone H-BRIDGE) | Tiède au plus | ☐ |

Sur USB seul, le vérin ne reçoit qu'environ 4,8 V : il est plus lent que sur accus, c'est normal.

Si le sens 1 doit correspondre à « gauche » et que c'est l'inverse : inverser les deux fils du vérin sur le bornier, ou on l'inversera dans le programme.

## Ce que cette fiche ne vérifie pas

- La charge complète jusqu'à 4,2 V par accu, l'équilibrage, l'arrêt en fin de charge et les coupures de sécurité (accu trop bas, trop chaud) : cela demande le programme final et plusieurs heures sous surveillance.
- Le Wi-Fi et sa portée.
- L'autonomie réelle et la consommation à l'arrêt.
- Le vérin sur accus avec la limitation à 6 V : le moniteur série ne fonctionne pas sans USB, ce sera fait avec le programme final.
- Les protections contre les erreurs de branchement (on ne les provoque pas volontairement).

## Règles de sécurité pendant les tests

- Ne jamais laisser la carte en charge sans surveillance avec ce programme de test.
- Travailler sur une surface qui ne brûle pas, sans rien de métallique sous la carte (les supports d'accus sont dessous).
- Un accu qui chauffe, gonfle ou sent : débrancher l'USB, retirer les accus avec un outil isolant, les poser dehors sur une surface non inflammable.
- Touche `x` du moniteur série : arrête tout.
