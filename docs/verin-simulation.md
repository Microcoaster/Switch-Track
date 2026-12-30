# Le vérin simulé, et les seuils qui en sortent

<a href="../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/projet-dark.svg"><img src="img/boutons/projet.svg" alt="Page du projet" height="40"></picture></a>&nbsp; <a href="verin-simulation.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/francais-actif-dark.svg"><img src="img/boutons/francais-actif.svg" alt="Français" height="40"></picture></a>&nbsp; <a href="en/actuator-simulation.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/english-dark.svg"><img src="img/boutons/english.svg" alt="English" height="40"></picture></a>

> [!IMPORTANT]
> Tout ce qui suit est **simulé** ou lu sur des fiches de vendeurs. Rien n'a été mesuré sur un vrai vérin, et la carte v1.0 n'a jamais été fabriquée.

Le vérin du projet : 6 V, course de 30 mm, 30 mm/s, deux fils, fins de course internes. Ce modèle est vendu sous de nombreuses marques. Le programme de la carte le suit par son **courant** ; les deux capteurs de position sont facultatifs et ne font que confirmer l'arrivée. Il fallait donc savoir quels courants attendre, et avec quelle marge.

## Ce que disent les fiches

| Vérin | Vitesse | Force | Courant à vide | Courant bloqué |
|---|---|---|---|---|
| CaryMart 30 mm, 6 V, le plus proche du vérin visé | 30 ± 5 mm/s | 32 N | 0,04 à 0,08 A | non donné (0,4 à 0,6 A à pleine charge) |
| Maiqi LA-M (tableau en 12 V) | 30 mm/s | 30 N, bloqué au-delà de 40 N | non donné | non donné |
| Actuonix L12, 6 V, 50:1 | 25 mm/s | 22 N | non donné | 0,46 A |
| Hitec HLS12, 6 V, 100:1 | 13 mm/s | | 0,10 A | 0,50 A |
| Precision Microdrives LA12, 6 V, 30 mm | 20,7 mm/s | 8 N | 0,22 A | 1,1 A |
| Moteurs N20 seuls (Pololu), 6 V | | | 0,04 à 0,15 A (± 50 %) | 0,36 à 1,6 A |

Les fiches des vendeurs, dans l'ordre du tableau :

<a href="https://www.carymart.com/30mm-6v-12v-24v-micro-electric-linear-actuator-max-thrust-42-lbs-188n-19kgs-p-2492.html"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/vendeur-carymart-dark.svg"><img src="img/boutons/vendeur-carymart.svg" alt="CaryMart" height="40"></picture></a>&nbsp; <a href="https://maiqiactuator.en.made-in-china.com/product/OXLJMoeyLhYg/China-6V-DC-Micro-Linear-Actuator-Motor.html"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/vendeur-maiqi-dark.svg"><img src="img/boutons/vendeur-maiqi.svg" alt="Maiqi" height="40"></picture></a>&nbsp; <a href="https://s3.amazonaws.com/actuonix/Actuonix+L12+Datasheet.pdf"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/vendeur-actuonix-dark.svg"><img src="img/boutons/vendeur-actuonix.svg" alt="Actuonix" height="40"></picture></a>&nbsp; <a href="https://hitecrcd.com/products/servos/linear-series/hls12-30100-6v-1001-gear-ratio-30mm-stroke-5mm-lead-linear-servo-6v/product"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/vendeur-hitec-dark.svg"><img src="img/boutons/vendeur-hitec.svg" alt="Hitec" height="40"></picture></a>&nbsp; <a href="https://precisionmicrodrives.com/products/6323c77a-c464-4619-bd13-d6d8033f3280/LA12-V06-S030-G010-linear-actuator-6v-30mm-stroke-8n"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/vendeur-precision-dark.svg"><img src="img/boutons/vendeur-precision.svg" alt="Precision Microdrives" height="40"></picture></a>&nbsp; <a href="https://www.pololu.com/file/0J1487/pololu-micro-metal-gearmotors.pdf"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/vendeur-pololu-dark.svg"><img src="img/boutons/vendeur-pololu.svg" alt="Pololu" height="40"></picture></a>

Le même vérin CaryMart existe de 5 mm/s (188 N) à 150 mm/s (6 N) : seul le réducteur change. La fiche Actuonix confirme les diodes internes, qui laissent repartir le vérin quand une fin de course est ouverte. Plusieurs vendeurs limitent le service à 10 ou 25 % du temps.

Ce que les fiches ne donnent **pas** pour ce modèle précis : le courant bloqué, l'inertie, le frottement au décollage. Ils sont donc pris larges.

## Les valeurs retenues

| Grandeur (6 V, 20 °C) | Vérin moyen | Plage essayée | Pourquoi |
|---|---|---|---|
| Courant bloqué | 1,1 A | 0,45 à 1,6 A | Du plus faible au plus fort des moteurs N20 ci-dessus. Au milieu : ± 45 à 60 % |
| Courant à vide | 60 mA | 4 à 13 % du courant bloqué, soit 18 à 208 mA | Milieu de la fiche CaryMart ; la plage couvre toutes les autres |
| Vitesse à vide | 30 mm/s | 22 à 38 mm/s | ± 25 % |
| Force, moteur bloqué | 40 N | 24 à 56 N | ± 40 % |
| Temps de lancement | 10 ms | 4 à 30 ms | Hypothèse : inertie jamais donnée |
| Inductance | 0,8 mH | 0,3 à 2 mH | 0,6 mH chez Precision Microdrives |
| Résistance du moteur | × 1 | × 0,94 (vers 5 °C) à × 1,25 (moteur chaud) | Le cuivre varie de 0,39 % par degré |
| Frottement interne | × 1 | × 0,8 (chaud) à × 2 (froid) | Hypothèse : la graisse durcit au froid |
| Effort pour décoller | × 1,4 | × 1,1 à × 2 | Hypothèse |
| Effort demandé par la table | 3 N | 0 à 8 N | Hypothèse : glissières en plastique |
| Diode de fin de course | 0,7 V | 0,4 à 1,1 V | Diodes courantes |
| Alimentation | Accus | Accus de 7,0 à 8,4 V, USB de 4,55 à 5,1 V annonçant 0,5, 1,5 ou 3 A | Sous 7,0 V, le programme se passe des accus |
| Tension moyenne au vérin | 6 V | 6 V avec accus ; sans accus, 5 V (prise de 3 A) ou 4 V (1,5 A) | La table du programme (`src/supply.h`) |

Le modèle (`test/pc/verin.h`) calcule le moteur toutes les 2,5 microsecondes. Il contient :

- le moteur : résistance, inductance, tension produite par la rotation, inertie, frottement au repos et en marche ;
- les fins de course qui ouvrent le circuit, leur diode, et le petit recul avant qu'elles se referment ;
- le pont DRV8876 : découpage à 20 kHz, freinage entre les impulsions, limite de courant à 1,095 A ;
- la mesure : 2,2 V par ampère, erreur du pont (5 % et 7,5 mA, d'après sa notice), filtre de la carte, puis l'ESP32 avec son bruit, son erreur de 3 % et 15 mV, et sa zone aveugle.

Autour du vérin, `test/pc/simulation.h` calcule le reste de la carte :

- **le BUS**, la tension qui alimente le vérin : 6,2 à 6,6 V sur USB sans accus, sinon celle des accus. Chaque prise a sa puissance ; les accus ajoutent ce qui manque, et sans eux le BUS s'effondre si le vérin en demande trop ;
- **les capteurs de position** : fermés en butée, avec leurs rebonds, et les pannes qu'on leur donne (toujours ouvert, toujours fermé) ;
- **la charge**, le surveillant des accus et l'arrêt à 8,0 V quand ils ont chaud.

<a href="https://www.ti.com/lit/ds/symlink/drv8876.pdf"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/notice-pont-dark.svg"><img src="img/boutons/notice-pont.svg" alt="Notice du DRV8876" height="40"></picture></a>

C'est le **vrai** code du pilote (`src/actuator.cpp`, `src/power.cpp`, `src/tuner.cpp`) qui tourne contre ce modèle.

## Ce que la simulation a montré

**Les anciens seuils ne convenaient pas.** Le programme attendait plus de 150 mA pour croire le vérin branché, et moins de 100 mA pour le croire arrivé. À vide, ce vérin prend 40 à 80 mA : il aurait été déclaré débranché. Le seuil de blocage, 950 mA, n'aurait jamais été atteint par un moteur de 0,5 A.

**L'ESP32 est aveugle aux petits courants.** Sur sa grande plage de mesure, il ne voit rien sous 142 mV, soit 65 mA (valeur du code d'étalonnage d'Espressif). Le courant est donc lu d'abord sur une plage plus fine, dont le plancher est de 35 mA (`src/current_sense.h`).

**Un courant nul ne prouve pas une arrivée.** Un fil coupé donne exactement la même chose. Le programme pose donc la question autrement, au départ et à chaque arrivée : deux impulsions de 8 millièmes de seconde, moteur arrêté.

| Vers la cible | Dans l'autre sens | Conclusion |
|---|---|---|
| du courant | | pas en butée : la course part, ou continue |
| rien | du courant (par la diode) | en butée du bon côté : **arrivé** |
| rien | rien | vérin débranché, ou **fil coupé en route** |

Un fil coupé en pleine course n'est donc plus annoncé « arrivé », où que ce soit. Pendant ces impulsions, la table recule de 0,11 mm au plus dans la simulation.

**La première impulsion mesure aussi le courant du moteur bloqué**, avec la tension et la température du moment. Le blocage est jugé en proportion de cette mesure, et non plus par un nombre fixe.

### Chiffres, sur 1 949 vérins tirés au hasard

Avec des accus, donc 6 V en moyenne au vérin.

| | Plus petit | 5 % | Milieu | 95 % | Plus grand |
|---|---|---|---|---|---|
| Impulsion de départ | 261 mA | 358 mA | 700 mA | 1 017 mA | 1 086 mA |
| Pic pendant la course | 67 mA | 160 mA | 361 mA | 666 mA | 965 mA |
| Le même, en part de l'impulsion | 18 % | 32 % | 54 % | 79 % | 96 % |
| Courant de déplacement | 50 mA | 74 mA | 192 mA | 397 mA | 584 mA |
| Durée de la course | 0,86 s | 1,03 s | 1,35 s | 1,89 s | 2,40 s |

Allure d'une course, vérin moyen sur accus pleins : une impulsion de 8 ms autour de 740 mA ; une montée progressive de 150 ms avec un pic vers 270 mA ; un palier vers 140 mA ; une chute à zéro vers 1,2 s ; puis 0,1 s de vérification.

**Sans accus**, le même vérin est plus lent et a moins de force. Les mêmes 2 000 tirages :

| | Avec accus, 6 V | USB 3 A, 5 V | USB 1,5 A, 4 V |
|---|---|---|---|
| Impulsion de départ, la plus petite | 261 mA | 209 mA | 150 mA |
| Durée de la course, au milieu | 1,35 s | 1,71 s | 2,23 s |
| Durée de la course, la plus longue | 2,40 s | 3,32 s | 5,12 s |
| Vérins trop chargés pour partir à coup sûr | 1,7 % | 7 % | **22 %** |

Sur une prise de 1,5 A sans accus, un vérin simulé sur cinq environ n'a donc pas assez de marge de force. S'il ne part pas, il est arrêté et signalé (`stalled`), mais la table reste où elle est. Parmi les 1 556 autres, 7 ont aussi été arrêtés au départ, à tort.

**La carte ne s'éteint pas.** 480 mouvements sans accus, sur prises de 1,5 et 3 A (USB à 4,75 V au moins), vérin libre ou bloqué : le BUS reste toujours au moins 1,1 V au-dessus de l'USB, quand 0,25 V suffit au chargeur. À 6 V sur une prise de 1,5 A, il s'effondrerait : c'est la raison de la limite.

Pour 18 vérins sur 1 949, le courant de déplacement est trop faible pour être mesuré. Le programme vérifie alors plusieurs fois en route : la course avance par petits arrêts, mais l'arrivée reste juste.

Une table coincée dès le départ est coupée en 0,59 à 0,66 s.

## Les seuils de départ

Ils servent pour un vérin inconnu, avant l'auto-réglage. Ils tiennent pour toute la famille.

| Réglage | Valeur | Justification |
|---|---|---|
| `riseMa` | 80 mA | Une impulsion au-dessus : le courant passe. La plus faible simulée fait 150 mA (à 4 V, marge × 1,9) ; un fil coupé lit 35 mA, le plancher |
| `endMa` | 50 mA | En dessous : peut-être arrivé. 15 mA au-dessus du plancher. Se tromper ne coûte qu'une vérification |
| `stallPct` | 80 % | Part de l'impulsion de départ au-dessus de laquelle le moteur est bloqué |
| `stallMs` | 500 ms | Le pic de départ peut dépasser 80 %, mais quelques dizaines de millièmes de seconde seulement |
| `minTravelMs` | 250 ms | Moins du tiers de la course la plus rapide simulée (0,86 s) |
| `maxRunMs` | 8 000 ms | Une fois et demie la plus lente (5,12 s, à 4 V) |

## L'auto-réglage

À la première mise en service, puis sur demande (`tune_actuator`), le programme va à gauche, fait deux allers-retours et revient du côté d'où la table est partie. Il attend 3 secondes entre deux mouvements, car ces vérins ne supportent pas un service continu. L'ensemble dure une demi-minute environ.

Il refuse, avec une raison claire, et reprend les valeurs de départ si :

| Raison | Condition |
|---|---|
| `current_range` | Impulsion de départ sous 180 mA ou au-dessus de 1 200 mA |
| `overload` | Le déplacement prend plus de 65 % du courant du moteur bloqué : la table force |
| `duration_range` | Course de moins de 0,35 s ou de plus de 6 s |
| `unsteady` | Deux courses du même sens diffèrent de plus de 25 %, ou les deux sens de plus de 80 % |
| `source_changed` | La tension moyenne permise a changé pendant les mesures, ou le BUS a baissé |
| `stalled`, `timeout`, `too_fast` | Un des mouvements a échoué |

Sinon il fixe :

| Réglage | Calcul | Valeurs obtenues en simulation |
|---|---|---|
| `riseMa` | Le quart de la plus faible impulsion | 80 à 250 mA |
| `endMa` | La moitié du courant de déplacement | 50 à 100 mA |
| `stallPct` | À mi-chemin entre « avance » et « bloqué » | 70 à 74 % |
| `minTravelMs` | La moitié de la plus courte course à 6 V ; moins si elle est mesurée à 4 ou 5 V, car le vérin ira plus vite à 6 V | 0,5 à 1,1 s |
| `maxRunMs` | Trois fois la plus longue, plus 0,5 s | 3,4 à 7,1 s |

Son principal apport : une fin de course qui coupe à 30 % du trajet passe inaperçue avec les valeurs de départ. Après réglage, elle est signalée (`too_fast`).

Un vérin réglé à 4 ou 5 V garde ces seuils avec des accus. Refaire l'auto-réglage une fois les accus posés les resserre.

## Ce qui est prouvé, sur ce modèle

`test/pc/test_tolerances`, `test_reglage`, `test_source` et `test_position`, tirages toujours identiques :

- **250 vérins, avec accus** : arrivée reconnue, aucun faux blocage au départ, table coincée au départ ou au milieu, fin de course en panne, vérin débranché, fil coupé à 10 % et à 95 % de la course. Aucune erreur dans le domaine promis.
- **76 vérins réglés**, puis essayés dans trois autres conditions (chaud, froid, USB, accus) : 678 mouvements, aucune erreur.
- **Sans accus** : les 480 mouvements ci-dessus, dont 74 avec un vérin trop chargé, comptés à part.
- **Les capteurs de position** : arrivée confirmée, contact qui manque, contacts échangés, les deux fermés, table poussée à la main, rebonds.

## Les limites

- **Vérin trop chargé.** S'il lui faut plus de 70 % de sa force pour décoller, il peut être déclaré bloqué, souvent à raison : il ne part pas. Moins de 2 % des tirages avec accus sont dans ce cas, mais 22 % sur une prise de 1,5 A sans accus. Ils sont comptés à part, pas comme des réussites.
- **Fil qui lâche après l'arrivée** : vu seulement au mouvement suivant.
- **Fin de course qui coupe un peu trop tôt** (au-delà de la moitié de la course environ) : non vue par le courant. Des capteurs de position la voient.
- **Un vérin sans diodes internes** ne pourrait pas repartir d'une butée. Il serait déclaré débranché. Toutes les fiches lues parlent de fins de course internes ; une seule parle des diodes.
- **Un vérin à fins de course internes est supposé.** Un modèle sans elles forcerait en butée : le mouvement finirait en `stalled`.

## Comparer avec votre vérin

Relever `startMa`, `peakMa`, `meanMa` et `runMs` dans les `move_report` dont `limit_mv` vaut 6000, et les comparer au tableau des chiffres. S'ils sortent de la plage essayée, la simulation ne décrit pas votre vérin : les résultats de cette page ne s'y appliquent plus. Les valeurs du modèle sont dans `VerinType` et `tirage()`, fichier `test/pc/verin.h`.

<a href="essais-carte-v1.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/essais-carte-dark.svg"><img src="img/boutons/essais-carte.svg" alt="Premiers essais sur la carte" height="40"></picture></a>

<a href="../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/projet-dark.svg"><img src="img/boutons/projet.svg" alt="Page du projet" height="40"></picture></a>&nbsp; <a href="#le-vérin-simulé-et-les-seuils-qui-en-sortent"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/haut-dark.svg"><img src="img/boutons/haut.svg" alt="Haut de page" height="40"></picture></a>
