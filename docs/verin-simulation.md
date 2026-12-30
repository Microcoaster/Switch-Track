# Le vérin simulé, et les seuils qui en sortent

<a href="../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/projet-dark.svg"><img src="img/boutons/projet.svg" alt="Page du projet" height="40"></picture></a>&nbsp; <a href="verin-simulation.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/francais-actif-dark.svg"><img src="img/boutons/francais-actif.svg" alt="Français" height="40"></picture></a>&nbsp; <a href="en/actuator-simulation.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/english-dark.svg"><img src="img/boutons/english.svg" alt="English" height="40"></picture></a>

> [!IMPORTANT]
> Tout ce qui suit est **simulé** ou lu sur des fiches de vendeurs. Rien n'a été mesuré sur un vrai vérin, et la carte v1.0 n'a jamais été fabriquée.

Le vérin du projet : 6 V, course de 30 mm, 30 mm/s, deux fils, fins de course internes. Ce modèle est vendu sous de nombreuses marques. Le programme de la carte ne le voit que par le **courant** : il n'y a pas de capteur de position. Il fallait donc savoir quels courants attendre, et avec quelle marge.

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
| Alimentation | | USB de 4,55 à 5,1 V, accus de 7,0 à 8,4 V | En dessous de 4,2 à 4,5 V le pont se coupe ; sous 7,0 V le programme refuse de bouger |

Le modèle (`test/pc/verin.h`) calcule le moteur toutes les 2,5 microsecondes. Il contient :

- le moteur : résistance, inductance, tension produite par la rotation, inertie, frottement au repos et en marche ;
- les fins de course qui ouvrent le circuit, leur diode, et le petit recul avant qu'elles se referment ;
- le pont DRV8876 : découpage à 20 kHz, freinage entre les impulsions, limite de courant à 1,095 A ;
- la mesure : 2,2 V par ampère, erreur du pont (5 % et 7,5 mA, d'après sa notice), filtre de la carte, puis l'ESP32 avec son bruit, son erreur de 3 % et 15 mV, et sa zone aveugle.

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

### Chiffres, sur 1 875 vérins tirés au hasard

| | Plus petit | 5 % | Milieu | 95 % | Plus grand |
|---|---|---|---|---|---|
| Impulsion de départ | 209 mA | 318 mA | 631 mA | 981 mA | 1 083 mA |
| Pic pendant la course | 67 mA | 160 mA | 354 mA | 648 mA | 911 mA |
| Le même, en part de l'impulsion | 19 % | 34 % | 59 % | 84 % | 100 % |
| Courant de déplacement | 50 mA | 73 mA | 186 mA | 384 mA | 566 mA |
| Durée de la course | 0,86 s | 1,07 s | 1,51 s | 2,22 s | 3,45 s |

Allure d'une course, vérin moyen sur accus pleins : une impulsion de 8 ms autour de 740 mA ; une montée progressive de 150 ms avec un pic vers 270 mA ; un palier vers 140 mA ; une chute à zéro vers 1,2 s ; puis 0,1 s de vérification.

Pour 27 vérins sur 1 875, le courant de déplacement est trop faible pour être mesuré. Le programme vérifie alors plusieurs fois en route : la course avance par petits arrêts, mais l'arrivée reste juste.

Une table coincée dès le départ est coupée en 0,58 à 0,63 s.

## Les seuils de départ

Ils servent pour un vérin inconnu, avant l'auto-réglage. Ils tiennent pour toute la famille.

| Réglage | Valeur | Justification |
|---|---|---|
| `riseMa` | 80 mA | Une impulsion au-dessus : le courant passe. La plus faible simulée fait 209 mA (marge × 2,6) ; un fil coupé lit 35 mA, le plancher |
| `endMa` | 50 mA | En dessous : peut-être arrivé. 15 mA au-dessus du plancher. Se tromper ne coûte qu'une vérification |
| `stallPct` | 80 % | Part de l'impulsion de départ au-dessus de laquelle le moteur est bloqué |
| `stallMs` | 500 ms | Le pic de départ peut dépasser 80 %, mais quelques dizaines de millièmes de seconde seulement |
| `minTravelMs` | 250 ms | Moins du tiers de la course la plus rapide simulée (0,86 s) |
| `maxRunMs` | 8 000 ms | Plus du double de la plus lente (3,45 s) |

## L'auto-réglage

À la première mise en service, puis sur demande (`tune_actuator`), le programme va à gauche, fait deux allers-retours et revient du côté d'où la table est partie. Il attend 3 secondes entre deux mouvements, car ces vérins ne supportent pas un service continu. L'ensemble dure une demi-minute environ.

Il refuse, avec une raison claire, et reprend les valeurs de départ si :

| Raison | Condition |
|---|---|
| `current_range` | Impulsion de départ sous 180 mA ou au-dessus de 1 200 mA |
| `overload` | Le déplacement prend plus de 65 % du courant du moteur bloqué : la table force |
| `duration_range` | Course de moins de 0,35 s ou de plus de 6 s |
| `unsteady` | Deux courses du même sens diffèrent de plus de 25 %, ou les deux sens de plus de 80 % |
| `source_changed` | USB branché ou débranché pendant les mesures |
| `stalled`, `timeout`, `too_fast` | Un des mouvements a échoué |

Sinon il fixe :

| Réglage | Calcul | Valeurs obtenues en simulation |
|---|---|---|
| `riseMa` | Le quart de la plus faible impulsion | 80 à 250 mA |
| `endMa` | La moitié du courant de déplacement | 50 à 100 mA |
| `stallPct` | À mi-chemin entre « avance » et « bloqué » | 70 à 81 % |
| `minTravelMs` | La moitié de la plus courte course ; 30 % si mesurée sur USB, car le vérin va plus vite sur accus | 0,3 à 1,1 s |
| `maxRunMs` | Trois fois la plus longue, plus 0,5 s | 3,2 à 8 s |

Son principal apport : une fin de course qui coupe à 30 % du trajet passe inaperçue avec les valeurs de départ. Après réglage, elle est signalée (`too_fast`).

## Ce qui est prouvé, sur ce modèle

`test/pc/test_tolerances` et `test/pc/test_reglage`, tirages toujours identiques :

- **250 vérins** : arrivée reconnue, aucun faux blocage au départ, table coincée au départ ou au milieu, fin de course en panne, vérin débranché, fil coupé à 10 % et à 95 % de la course. Aucune erreur dans le domaine promis.
- **72 vérins réglés**, puis essayés dans trois autres conditions (chaud, froid, USB, accus) : 615 mouvements, aucune erreur.

## Les limites

- **Vérin trop chargé.** S'il lui faut plus de 70 % de sa force pour décoller, il peut être déclaré bloqué, souvent à raison : il ne part pas. 6 % des tirages sont dans ce cas et sont comptés à part, pas comme des réussites.
- **Fil qui lâche après l'arrivée** : vu seulement au mouvement suivant.
- **Fin de course qui coupe un peu trop tôt** (au-delà de la moitié de la course environ) : non vue.
- **Un vérin sans diodes internes** ne pourrait pas repartir d'une butée. Il serait déclaré débranché. Toutes les fiches lues parlent de fins de course internes ; une seule parle des diodes.
- **Un vérin à fins de course internes est supposé.** Un modèle sans elles forcerait en butée : le mouvement finirait en `stalled`.

## Comparer avec votre vérin

Relever `startMa`, `peakMa`, `meanMa` et `runMs` dans les `move_report`, et les comparer au tableau des chiffres. S'ils sortent de la plage essayée, la simulation ne décrit pas votre vérin : les résultats de cette page ne s'y appliquent plus. Les valeurs du modèle sont dans `VerinType` et `tirage()`, fichier `test/pc/verin.h`.

<a href="essais-carte-v1.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/essais-carte-dark.svg"><img src="img/boutons/essais-carte.svg" alt="Premiers essais sur la carte" height="40"></picture></a>

<a href="../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/projet-dark.svg"><img src="img/boutons/projet.svg" alt="Page du projet" height="40"></picture></a>&nbsp; <a href="#le-vérin-simulé-et-les-seuils-qui-en-sortent"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/haut-dark.svg"><img src="img/boutons/haut.svg" alt="Haut de page" height="40"></picture></a>
