# Switch Track v1.0 : rapport de conception

<a href="../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../docs/img/boutons/projet-dark.svg"><img src="../docs/img/boutons/projet.svg" alt="Page du projet" height="40"></picture></a>&nbsp; <a href="README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../docs/img/boutons/carte-dark.svg"><img src="../docs/img/boutons/carte.svg" alt="Dossier de la carte" height="40"></picture></a>

Ce rapport garde la trace des choix faits pendant la conception de la carte, de chaque défaut trouvé et de sa correction.

> [!IMPORTANT]
> **La carte n'a jamais été fabriquée.** Toutes les valeurs de ce rapport viennent des notices, du calcul ou des fichiers de fabrication. Aucune n'est une mesure.

Carte 100 × 60 mm, 4 couches, 232 composants, 86 références, 130 liaisons. État au 30/12/2026 : contrôle électrique du schéma (ERC) 0 erreur et 0 avertissement, contrôle de fabrication du circuit (DRC) 0 erreur, 0 liaison manquante.

Pour construire, câbler et utiliser le module, le document à lire est le manuel. Ce rapport dit pourquoi la carte est faite ainsi.

<a href="manuel/Manuel_SwitchTrack_v1.0.pdf"><picture><source media="(prefers-color-scheme: dark)" srcset="../docs/img/boutons/manuel-dark.svg"><img src="../docs/img/boutons/manuel.svg" alt="Manuel (PDF)" height="40"></picture></a>

| Section | Contenu |
|---|---|
| <a href="#1-fichiers-à-utiliser"><picture><source media="(prefers-color-scheme: dark)" srcset="../docs/img/boutons/numero-1-dark.svg"><img src="../docs/img/boutons/numero-1.svg" alt="1" height="40"></picture></a> | Les fichiers |
| <a href="#2-ce-qui-a-été-vérifié-et-comment"><picture><source media="(prefers-color-scheme: dark)" srcset="../docs/img/boutons/numero-2-dark.svg"><img src="../docs/img/boutons/numero-2.svg" alt="2" height="40"></picture></a> | Ce qui a été vérifié, et comment |
| <a href="#3-les-choix-principaux"><picture><source media="(prefers-color-scheme: dark)" srcset="../docs/img/boutons/numero-3-dark.svg"><img src="../docs/img/boutons/numero-3.svg" alt="3" height="40"></picture></a> | Les choix principaux |
| <a href="#4-problèmes-trouvés-et-corrections"><picture><source media="(prefers-color-scheme: dark)" srcset="../docs/img/boutons/numero-4-dark.svg"><img src="../docs/img/boutons/numero-4.svg" alt="4" height="40"></picture></a> | Les problèmes trouvés, passe par passe, et ce que le logiciel doit respecter |
| <a href="#5-composants--extended--32-types-3--de-frais-chacun"><picture><source media="(prefers-color-scheme: dark)" srcset="../docs/img/boutons/numero-5-dark.svg"><img src="../docs/img/boutons/numero-5.svg" alt="5" height="40"></picture></a> | Les composants à frais de chargement |
| <a href="#6-contrôles-avant-de-payer-chez-jlcpcb"><picture><source media="(prefers-color-scheme: dark)" srcset="../docs/img/boutons/numero-6-dark.svg"><img src="../docs/img/boutons/numero-6.svg" alt="6" height="40"></picture></a> | Les contrôles avant de commander |
| <a href="#7-coût--un-devis-à-refaire"><picture><source media="(prefers-color-scheme: dark)" srcset="../docs/img/boutons/numero-7-dark.svg"><img src="../docs/img/boutons/numero-7.svg" alt="7" height="40"></picture></a> | Le coût |
| <a href="#8-première-mise-sous-tension"><picture><source media="(prefers-color-scheme: dark)" srcset="../docs/img/boutons/numero-8-dark.svg"><img src="../docs/img/boutons/numero-8.svg" alt="8" height="40"></picture></a> | La première mise sous tension |
| <a href="#9-limites-demploi-à-connaître"><picture><source media="(prefers-color-scheme: dark)" srcset="../docs/img/boutons/numero-9-dark.svg"><img src="../docs/img/boutons/numero-9.svg" alt="9" height="40"></picture></a> | Les limites d'emploi |

<a href="#ce-que-le-logiciel-doit-respecter"><picture><source media="(prefers-color-scheme: dark)" srcset="../docs/img/boutons/logiciel-exige-dark.svg"><img src="../docs/img/boutons/logiciel-exige.svg" alt="Ce que le logiciel doit respecter" height="40"></picture></a>

Les comptes de composants et de liaisons cités dans une passe sont ceux de cette passe. Seuls ceux donnés ci-dessus sont définitifs.

> [!NOTE]
> **Les passes 1 à 11 racontent la carte d'avant le 30 décembre 2026.** Son alimentation a été refaite ensuite : le sélecteur de source dont elles parlent n'existe plus, et plusieurs broches de l'ESP32 ont changé de rôle. La carte d'aujourd'hui est décrite par les sections 1 à 3, la **douzième passe** et la suite.

## 1. Fichiers à utiliser

| Fichier | Rôle |
|---|---|
| `easyeda/MicroCoaster-SwitchTrack.eprj2` | Projet EasyEDA Pro (schéma + circuit) |
| `schema/Schema_SwitchTrack_v1.0.pdf` | Schéma complété, 10 feuilles A3 : le schéma, puis brochage, prises, valeurs, protections, points de test, composants |
| `schema/Schema_SwitchTrack_v1.0_brut.pdf` | Les 3 pages du schéma, telles qu'EasyEDA les exporte |
| `fabrication/PCB_SwitchTrack_v1.0.pdf` | Plans de placement et de perçage, nomenclature |
| `fabrication/Gerber_SwitchTrack_v1.0.zip` | Fichiers de fabrication du circuit imprimé |
| `fabrication/BOM_SwitchTrack_v1.0.csv` | Liste des composants avec numéros LCSC |
| `fabrication/CPL_SwitchTrack_v1.0.csv` | Positions et rotations pour la pose automatique |
| `fabrication/Netlist_SwitchTrack_v1.0.net` | Liste des connexions (archive) |
| `manuel/` | Manuel et fiche de mise en service, en PDF, en français et en anglais |
| `vue3d/SwitchTrack_3D.html` | Vue 3D de la carte, à ouvrir dans un navigateur |

Le plus simple pour commander : ouvrir le projet dans EasyEDA Pro, puis « Commander PCB/SMT chez JLCPCB » ; EasyEDA envoie lui-même les trois fichiers de fabrication : Gerber, BOM et CPL.

## 2. Ce qui a été vérifié, et comment

Sur la carte d'aujourd'hui, le 30 décembre 2026 :

1. **Schéma** : relu composant par composant contre les notices des fabricants (brochages, tensions maximales, valeurs). ERC à 0 erreur et 0 avertissement.
2. **La nouvelle alimentation, avant de la tracer** : une étude, puis une contre-expertise indépendante. Un défaut bloquant et une vingtaine de remarques, tous traités dans le schéma.
3. **La carte tracée** : une relecture indépendante, avec un lecteur de Gerbers et un calcul de résistance écrits pour l'occasion. Aucun défaut bloquant. Ses remarques ont été corrigées, et un point reste à essayer en premier sur la vraie carte (**Ce qui reste, et pourquoi**).
4. **Fichiers de fabrication relus par programme** : 130 liaisons sur 130 d'un seul tenant dans le cuivre, aucun court-circuit. Les mêmes 232 composants dans la nomenclature, le fichier de placement et la netlist. Perçages conformes (plus petit 0,30 mm), piste la plus fine 0,15 mm, cuivre à plus de 0,25 mm du bord.
5. **Tout ce qui se visse, se branche ou se touche** : prises, boutons, LED, ESP32, supports d'accus, trous et contour sont exactement à la même place que dans les fichiers précédents.
6. **Stock** : 4 références nouvelles, relevées chez JLCPCB le 30/12/2026. La moins fournie est `U21` (HY2120-LB), 3 282 pièces. Les autres ont été relevées le 26/12/2026.

Avant cela, de nombreuses relectures avaient porté sur les versions précédentes : leur trace est à la section 4.

Ce qui n'a **pas** pu être vérifié : le comportement réel sous tension (aucune carte physique), le prix, l'aperçu de pose et le stock du jour chez JLCPCB (à contrôler à la commande, section 6).

## 3. Les choix principaux

- **Alimentation** : USB-C 5 V simple et 2 accus 18650 en série, soudés sous la carte. Le chargeur intégré (BQ25886, `U101`) alimente **toute la carte** par sa sortie : 6,2 à 6,6 V sur USB sans accus, la tension des accus sinon. Si l'USB est débranché, les accus prennent le relais dans la puce, sans coupure. Si un effort dépasse ce que l'USB donne, ils ajoutent ce qui manque.
- **6 V au vérin, sur USB comme sur accus.** Cette ligne, le `BUS`, est au-dessus de 6 V en marche normale. Le programme la découpe pour donner 6 V en moyenne.
- **Courant USB réglé par la carte elle-même.** Un comparateur (LM393B, `U22`) lit ce que la prise annonce et règle le chargeur. Aucun programme n'y participe : sans 3,3 V, la limite est la plus basse.

| La prise annonce | Courant pris, typique | Entre |
|---|---|---|
| 0,5 A | 0,505 A | 0,457 et 0,553 A |
| 1,5 A | 1,34 A | 1,23 et 1,45 A |
| 3 A | 2,45 A | 2,25 et 2,65 A |

- **Tension du vérin selon la source.** Elle est fixée avant chaque départ et ne remonte jamais en route. Accus bons veut dire : au moins 7,0 V au total et 3,4 V chacun.

| Source | Accus bons | Sans accus |
|---|---|---|
| USB 3 A | 6 V | 5 V |
| USB 1,5 A | 6 V | 4 V |
| USB 0,5 A | 6 V | mouvement refusé |
| Pas d'USB | 6 V | carte éteinte |

- **Protection des accus** (HY2120-CB, `U20` : surcharge, décharge profonde, court-circuit) et équilibrage (2 × HY2213). **L'ESP32 mesure chaque accu** et c'est lui qui autorise la charge, par deux commandes indépendantes, toutes deux bloquées par défaut : sans programme qui tourne, la carte ne charge pas.
- **Un second surveillant de charge** (HY2120-LB, `U21`) arrête le chargeur si un accu atteint 4,225 à 4,275 V, même si le programme se trompe. Il relâche vers 4,05 V. `U20` reste derrière, à 4,28 V.
- **Fusible électronique** (TPS259571, `U7`, 2 A) pour toute la carte, fusible classique 5 A et fusible réarmable côté accus.
- **3,3 V** par régulateur à découpage (TPS62130) : l'ESP32 ne voit jamais plus de 3,3 V.
- **Vérin** : pont en H DRV8876, courant limité à 1,1 A, mesure du courant vers l'ESP32. Le logiciel doit limiter la tension moyenne à 6 V.
- **L'ESP32 mesure aussi le `BUS`** et lit l'annonce de la prise USB. Il peut donc ralentir ou refuser un mouvement avant que la tension s'effondre.
- **Entrées extérieures** (boutons, 2 détecteurs de passage) : résistance série 4,7 kΩ puis protection contre l'électricité statique, et l'alimentation 3,3 V qui sort vers les capteurs passe par une diode et un fusible réarmable (une erreur de câblage ne remonte pas vers l'ESP32).
- **Points de test des accus** (`B+`, `MID`, `B-`) derrière 1 kΩ chacun : les relier par erreur ne fait passer que 4,2 mA.
- **4 couches** : dessus et dessous pour la puissance et les signaux, une couche interne entièrement à la masse.

Toutes ces valeurs sont calculées. Celles du chargeur au-delà de 1,5 A ne sont pas garanties par sa notice : elles se mesurent à la mise en service.

## 4. Problèmes trouvés et corrections

**Textes de la carte en anglais (27/12/2026).** Tous les textes gravés sont passés en anglais et la signature au dos a été retirée (il ne reste au dos que les repères + / − et « 18650 » des logements). Les passes de relecture ci-dessous citent encore les anciens noms français.

| Ancien texte | Nouveau texte |
|---|---|
| CHARGEUR ACCUS | BATTERY CHARGER |
| ALIM 3.3V | 3.3V SUPPLY |
| USB - SERIE | USB - UART |
| PROTECTION ENTREE | INPUT PROTECTION |
| CHOIX SOURCE | POWER SELECT |
| PROTECTION ACCUS | CELL PROTECTION |
| PILOTE VERIN | H-BRIDGE (« MOTOR DRIVER » ne tenait pas dans la place) |
| EQUILIBRAGE 1 / 2 | BALANCER 1 / 2 |
| PROGRAMMATION | PROGRAMMING |
| LED ALIM | POWER |
| ARRET / MARCHE | OFF / ON |
| AIGUILLAGE (bouton) | SWITCH |
| VERIN (bornier) | ACTUATOR |
| BOUTONS | BUTTONS |
| DETECTEUR 1 / 2 | SENSOR 1 / 2 |

Inchangés : MicroCoaster, Switch Track v1.0, CHARGE, WIFI, TRAIN, ERR, LEFT, RIGHT, BOOT, RESET, les repères de broches et les noms des points de test. Contrôle refait après la modification : 0 erreur, aucun texte sur une pastille, un cadre ou un autre texte. Seule la couche de marquage a changé : nomenclature et placement des composants identiques.

### Première relecture
| Problème | Correction |
|---|---|
| **Bloquant** : un accu monté à l'envers pouvait être chargé à l'envers | Ajout d'une vérification accu par accu (Q4, Q5, Q6) : la charge n'est autorisée que si les deux sont dans le bon sens |
| Condensateur C107 non relié | Relié à la sortie accus du chargeur |
| Un accu à l'envers se vidait par les circuits d'équilibrage | R110, R112 passées à 1 kΩ |
| 8 V sur un fil de capteur remontait dans le 3,3 V | Protections reliées autrement + résistances série plus fortes |
| Pistes de puissance sur couche fine, vias uniques | Reroutage complet : puissance en 1 mm sur les couches externes, vias doublés |
| Retour de masse des accus par un seul via | 3 vias + cuivre large ; 337 vias de masse au total |
| Condensateurs trop loin de leurs puces | Rapprochés (chargeur, pilote du vérin, sélecteur) |
| LED trop faibles | Résistances réduites |
| Vias dans de petites pastilles (USB) | Retirés |
| Sérigraphie sur des pastilles, points de test sans nom | Corrigé ; 10 points de test |
| 5 condensateurs « Extended » remplaçables | Remplacés par des « Basic » (économie 15 $) |

### Deuxième passe (contre-relecture)
| Problème | Correction |
|---|---|
| Bouton appuyé lu à 1,05 V par l'ESP32 (limite 0,83 V) : appui pas garanti | Résistances de rappel passées de 10 kΩ à 47 kΩ → 0,30 V |
| Seuil trop juste du transistor qui vérifie l'accu du bas | Q4 remplacé par AO3400A (seuil plus bas), Q5 par AO3401A, R38 à 100 kΩ |
| Résistance R37 trop forte (sensible aux résidus de soudure) | 10 MΩ → 1 MΩ |
| R87 : la première relecture s'était trompée de formule | Remise à 51 kΩ (limite 2,2 A) |
| Sortie 3,3 V capteurs : 100 Ω faisait chuter la tension | 22 Ω + diode D6 |
| Un seul via pour tout le courant des accus près du fusible ; un seul via côté USB | Deuxième via ajouté aux deux endroits |
| Condensateur du pilote du vérin loin « en longueur de piste » | Déplacé juste au-dessus de la broche, chemin raccourci |
| Masse du pilote du vérin par une piste fine | Reliée directement à la grande pastille centrale |

### Troisième passe : les imperfections restantes, corrigées
| Imperfection | Correction |
|---|---|
| Résistance R141 pas câblée comme conseillé (pas de place) | Passée en boîtier plus petit et posée contre le transistor Q6 ; câblage conseillé appliqué |
| 8 V par erreur sur un fil de capteur pouvait griller la protection | La résistance série 4,7 kΩ est maintenant placée avant la protection : le courant est limité à 1 mA, plus rien ne grille |
| Condensateur C109 du chargeur à 12 mm de ses broches | Déplacé sous la carte, juste sous la puce : liaison d'environ 5 mm |
| Condensateurs d'entrée du régulateur 3,3 V reliés à la masse par une piste fine | Liaison élargie (0,2 → 0,5 mm) et un via de masse ajouté |
| Piste des accus à 0,16 mm de la pastille d'un support | Écartée à 0,36 mm |
| LED bleue peu lumineuse (et composant « Extended ») | Remplacée par une LED blanche « Basic », bien visible en 3,3 V |
| Trois LED rouges (ALIM, CHARGE, ERR) | ALIM passe en blanc ; luminosités harmonisées |
| Pâte à braser sur les points de test | Retirée |
| 4 points de test sans nom | Les 10 points de test sont nommés |

### Quatrième passe : relecture complète par 10 relecteurs indépendants (26/12/2026)
Dix relecteurs ont repris la carte de zéro, chacun sur un thème : schéma, alimentation et charge, brochages, nomenclature, placement, fabrication, routage, thermique, sécurité des accus, mécanique et sérigraphie.
**Résultat : aucun problème bloquant.** La partie accus est jugée sûre à construire. Les brochages et le sens de toutes les pièces sont confirmés d'après les fiches techniques.

Corrections faites à la suite de cette relecture :

| Problème signalé | Gravité | Correction |
|---|---|---|
| Résistance de l'alimentation des capteurs (R143) : chaufferait à 160 % de sa limite si un fil de capteur touche la masse | Sérieux | Remplacée par un fusible réarmable 50 mA (même empreinte). Il coupe tout seul et se réarme ; en prime les capteurs reçoivent environ 3,0 V au lieu de 2,85 V |
| LED blanches et vertes trop faibles et inégales (0,2 à 2 mA) | Mineur | Résistances réduites : ALIM 220 Ω, WIFI / TRAIN / LEFT 100 Ω |
| Charge bridée à 4,0 V par accu dès 32 °C (réglage de la sonde de température trop étroit) | Mineur | Résistances de la sonde changées (6,8 kΩ / 56 kΩ) : pleine charge jusqu'à 38 °C, arrêt à 52 °C, arrêt sous 0 °C inchangé. Revenu à 45 °C au plus en sixième passe |
| Détecteurs de passage : filtre trop lent (6 ms), deux aimants rapprochés comptés pour un | Mineur | Condensateurs passés de 100 nF à 10 nF (0,5 ms) |
| Réserve d'énergie du chargeur inférieure à la recommandation | Mineur | Deux condensateurs passés de 10 à 22 µF |
| Passages étroits (0,4 mm) sur la piste USB | Mineur | Élargis à 0,5–0,8 mm partout où la place existe |
| Un via des accus qui ne servait à rien, broche de masse du pilote moteur reliée par une piste fine | Mineur | Via raccordé (3 vias en parallèle), liaison de masse élargie à 0,5 mm |
| Pistes des accus à 0,16 mm l'une de l'autre avant le fusible | Mineur | Écartées à 0,3 mm minimum |
| 3 bouts de piste morts | Cosmétique | Supprimés |
| Textes de sérigraphie petits | Mineur | Agrandis de 15 % (environ 1 mm de haut trait compris) |
| 5 noms de composants imprimés par erreur, cadres trop près du bord | Cosmétique | Masqués ; cadres ramenés à 0,6 mm du bord |
| Étiquettes de points de test ambiguës | Mineur | Replacées contre leur pastille ; « BAT » renommé « VBAT » |
| Deux références pour le même condensateur 100 nF | Cosmétique | Fusionnées |

Après ces corrections : ERC 0 erreur, DRC 0 erreur, toutes les liaisons faites, fichiers réexportés.

### Cinquième passe : reprise complète des limites (zones reroutées)
Les points laissés « faute de place » ont été repris en déplaçant et en retraçant ce qui gênait. La carte garde sa taille (100 × 60 mm) : il n'a pas été nécessaire de l'agrandir.

| Limite | Ce qui a été fait |
|---|---|
| Résistances d'entrée fragiles face à l'électricité statique | **Corrigé** : passées en boîtier plus gros (0603), toute la zone des entrées a été retracée |
| Un seul via sur la piste USB | **Corrigé** : second passage ajouté, pistes élargies jusqu'à 1 mm (un via voisin déplacé) |
| Passage de 0,4 mm sur la piste des accus | **Corrigé** : 1 mm (deux vias voisins déplacés) |
| Autre passage de 0,4 mm entre fusible électronique et sélecteur | **Corrigé** : 0,8 mm (un condensateur et deux vias déplacés) |
| Piste entre les deux transistors de protection | Élargie à 0,7 mm |
| Condensateurs du régulateur, du chargeur et du pilote moteur mal reliés à la masse | **Corrigé** : un via de masse au plus près de chacun (une piste interne déplacée pour le régulateur) |
| Boutons BOOT et RESET trop proches | **Corrigé** : BOOT décalé de 0,3 mm |
| Parasites possibles sur la commande du fusible électronique | **Corrigé** : condensateur C131 |

### Sixième passe : relecture par 5 relecteurs (26/12/2026)
Aucun problème bloquant. Un point important et des retouches, tous traités :

| Remarque | Gravité | Correction |
|---|---|---|
| Charge autorisée jusqu'à 52 °C : trop pour des accus (maximum habituel 45 °C) | Important | Résistances R103 / R104 changées : charge entre 2 et 45 °C, réduite au-dessus de 33 °C |
| Fusible réarmable des capteurs trop résistant : les capteurs pouvaient ne recevoir que 2,5 V | Mineur | Remplacé par un modèle moins résistant (100 mA) : environ 2,9 V |
| Prise capteurs sans protection contre l'électricité statique sur son fil d'alimentation | Mineur | Diode de protection D7 ajoutée (1 composant de plus : 180) |
| Écarts entre pistes des accus avant fusible inférieurs à 0,3 mm à deux endroits | Mineur | Deux vias en double supprimés |
| Trois paires de vias trop proches | Mineur | Écartés ou fusionnés |
| Marquage : cadre passant dans un trou de fixation, textes trop près de leur cadre | Cosmétique | Cadre à coin coupé, textes décalés |

### Septième passe : nouvelle relecture par 5 relecteurs (26/12/2026)
Aucun problème bloquant. Deux erreurs introduites par les retouches de la passe précédente ont été trouvées et corrigées :

| Remarque | Gravité | Correction |
|---|---|---|
| Un via déplacé était tombé à moitié dans la pastille de la résistance R55 (risque de mauvaise soudure) | Important | Via déplacé à 0,16 mm de la pastille |
| Écart de 0,14 mm entre deux pistes côté protection des accus, après élargissement d'une piste | Mineur | Piste remise à 0,61 mm, écart revenu à 0,19 mm |
| Un via trop près du petit condensateur C131 | Mineur | Condensateur décalé de 0,25 mm |
| Cadre « PROGRAMMATION » trop près des pastilles du bouton BOOT | Cosmétique | Cadre décalé |
| Deux lignes de nomenclature pour la même LED verte | Cosmétique | Fusionnées (un avertissement du schéma disparaît) |

Confirmé par les relecteurs : toutes les liaisons sont faites sur les fichiers de fabrication, aucun court-circuit, coupure de charge entre 2 et 45 °C (47 °C au pire), références JLCPCB conformes et en stock, sens de toutes les pièces polarisées correct.

Laissé tel quel (cosmétique) : quelques lettres du marquage passent sur de petits vias recouverts de vernis et peuvent être légèrement interrompues ; deux traits fins dans le dessin de deux empreintes peuvent ne pas s'imprimer.

**Point qui restait ouvert** : un accu très déchargé à côté d'un accu plein n'était pas vu par le chargeur (il ne mesure que la somme des deux) et aurait été rechargé au courant normal. Le choix a été d'ajouter une surveillance : c'est la passe suivante.

### Huitième passe : surveillance de chaque accu par l'ESP32 (26/12/2026)

Ce qui a été ajouté sur la carte (5 petites pièces, aucune nouvelle référence : toujours 87 lignes de nomenclature, donc pas de frais en plus) :

| Ajout | Pièces | À quoi ça sert |
|---|---|---|
| Mesure de l'accu du bas | R144, R145 (1 MΩ), C132 | L'ESP32 lit la tension du point milieu sur IO32 (la moitié de la tension réelle) |
| Mesure de la tension totale des accus | R53 (1 MΩ), R54 (220 kΩ), C61 | L'ancienne mesure du « bus » est déplacée sur les accus, lue sur IO39. Accu du haut = total − accu du bas |
| Charge bloquée par défaut | Q7, R146, R105 recâblée | Tant que l'ESP32 ne met pas IO17 à 1, le chargeur est à l'arrêt. ESP32 éteint, planté ou en cours de programmation = pas de charge |
| LED ERR déplacée | – | Elle passe de IO32 à IO15 pour libérer une entrée de mesure |

Conséquence à connaître : **la charge ne se fait plus qu'interrupteur sur ON** et avec un programme dans l'ESP32 (avant, elle se faisait toute seule).

Relecture de cette modification par 4 relecteurs (logique de charge, sécurité des accus, tracé, fichiers de fabrication). **Aucun problème bloquant, la partie matérielle est jugée correcte et sûre par défaut.** Corrections faites après leurs remarques :

| Remarque | Gravité | Correction |
|---|---|---|
| R53 à 0,21 mm du gros condensateur C105 : un pont de soudure aurait envoyé la tension des accus sur une broche de l'ESP32 | Important | R53 décalée, écart 0,31 mm |
| C131 (déplacé à la passe précédente) à 0,17 mm de R19 : un pont aurait empêché le démarrage sur accus | Important | C131 tourné et déplacé ; il n'y a plus aucune paire de pastilles voisines de signaux différents à moins de 0,3 mm sur toute la carte |
| Un trou de liaison de masse mordait sur une pastille de R145 (peut aspirer la soudure) | Important | Trou déplacé à 0,09 mm de la pastille |
| Un trou de liaison devenu inutile sur la piste de la LED ERR | Mineur | Supprimé |
| Le texte « SYS » passait sur R53 | Cosmétique | Texte déplacé |
| Deux trous de masse dont le bord frôlait une ouverture de vernis (R54, Q7) | Cosmétique | R54 décalée, un trou supprimé |

Vérifié par les relecteurs : les 111 liaisons sont chacune d'un seul tenant sur les fichiers de fabrication, aucun contact entre deux liaisons, aucun bout de piste oublié ; les 6 références touchées sont les bonnes, « Basic » et en stock ; sens du transistor Q7 conforme à sa notice ; la broche d'arrêt du chargeur reçoit 4,2 à 4,6 V (limite 6 V) et l'arrêt est acquis dans tous les états (ESP32 éteint, en redémarrage, en programmation, interrupteur sur OFF).

**Ce que les relecteurs demandent pour le logiciel** (rien à changer sur la carte) : les premières règles de charge étaient trop simples. La version corrigée est dans **Ce que le logiciel doit respecter**. Sans un programme écrit et essayé sur ces règles, **ne pas laisser charger sans surveillance**.

### Neuvième passe : relecture de la version corrigée, puis second arrêt de charge (26/12/2026)

**Relecture de la version corrigée par 3 relecteurs** qui ne connaissaient rien des passes précédentes :
- **Tracé** : aucun problème bloquant ni sérieux. Les 111 liaisons sont chacune d'un seul tenant, aucun contact entre liaisons, aucun bout de piste oublié. Plus aucune paire de pastilles voisines de signaux différents à moins de 0,3 mm (la plus serrée : 0,308 mm).
- **Fichiers de fabrication** : jugés prêts à envoyer. Mêmes pièces dans tous les fichiers, positions et sens corrects, 57 références « Basic » et 30 « Extended », tout en stock.
- **Sécurité des accus** : carte sûre à commander. Une recommandation matérielle : ajouter un second moyen, indépendant, d'arrêter la charge. Les règles de charge du logiciel, elles, gardent deux points ouverts (voir plus bas).

**Second arrêt de charge ajouté** (2 petites pièces déjà dans la nomenclature : transistor Q8 et résistance R147, toujours 87 références). L'ESP32 peut maintenant couper la charge de deux façons indépendantes : par la broche d'arrêt du chargeur (IO17, comme avant) et en faisant croire au chargeur que les accus sont trop chauds (IO2 à 1 = charge suspendue). Si la première commande tombe en panne, la seconde fonctionne encore.

Cet ajout a été relu par 2 relecteurs : aucun problème bloquant, fichiers jugés prêts. Retouches faites : titre « CHARGEUR ACCUS » décalé vers le bord pour laisser la place à Q8, texte « SYS » et cadre de la zone décalés de 0,1 mm, C131 décalé de 0,08 mm.

### Dixième passe : second arrêt de charge bloqué par défaut (26/12/2026)

Le second arrêt n'agissait que si l'ESP32 était en marche. Il a été rendu lui aussi « bloqué par défaut » : 2 pièces ajoutées (transistor Q9, résistance R148), références déjà utilisées sur la carte (toujours 87 lignes de nomenclature).

Fonctionnement : dès que l'USB est branché, la carte fait croire au chargeur que les accus sont trop chauds, ce qui suspend la charge. L'ESP32 lève ce blocage en mettant IO2 à 1. **Pour charger, il faut donc maintenant IO17 à 1 ET IO2 à 1.** ESP32 éteint, en redémarrage ou en programmation : les deux blocages tiennent.

Ce qui se voit : **USB branché sans autorisation du programme (par exemple interrupteur sur OFF), la LED CHARGE clignote**. Ce n'est pas une panne, cela veut dire « branché, charge non autorisée ». (À confirmer sur la première carte : la notice du chargeur ne dit pas clairement si elle clignote ou reste éteinte dans ce cas.)

Relecture par 2 relecteurs :

| Remarque | Gravité | Correction |
|---|---|---|
| Un ancien trou de masse se retrouvait sous une pastille du nouveau transistor Q9 (il aurait aspiré la soudure) | Important | Trou supprimé. Recherche faite sur toute la carte : aucun autre cas, hors les trous voulus sous les puces et dans les grandes pastilles de D2 et F2 |
| R148 à 1 MΩ laissait peu de marge face aux fuites (une trace de flux aurait pu neutraliser ce blocage, l'autre restant actif) | Mineur | R148 passée à 100 kΩ |
| Trou de masse de Q9 très près de sa pastille | Mineur | Trou écarté de 0,2 mm |

Vérifié par les relecteurs : circuit correct et sûr à commander ; **aucune panne unique ne permet plus une charge non surveillée, ESP32 éteint** ; le programme peut tester chaque blocage séparément grâce au témoin de charge ; les 113 liaisons sont chacune d'un seul tenant sans contact entre elles ; 189 pièces identiques dans tous les fichiers ; sens de Q9 conforme ; le nouveau cadre de la zone chargeur est bien dessiné et dégagé du trou de fixation.

Laissé tel quel (cosmétique) : quelques traits du dessin des empreintes touchent une pastille voisine (JLCPCB les rogne automatiquement) ; le cadre et quelques lettres passent sur de petits trous recouverts de vernis (minuscules coupures dans le trait).

État final : ERC 0 erreur, DRC 0 erreur, 0 liaison manquante, 189 composants, fichiers et vue 3D réexportés. Les trois corrections de cette passe (trou supprimé, trou écarté, valeur de R148) n'ont été vérifiées que par les contrôles automatiques.

### Onzième passe : vernis, point de test MID, textes (29/12/2026)

La carte garde le nom **v1.0** : elle le gardera jusqu'à sa première fabrication.

| Sujet | Changement |
|---|---|
| Bandes de vernis trop fines pour certaines couleurs | Ouvertures du vernis resserrées sur `USB1`, `U101`, `U9`, `U4` et `U7`. La bande la plus fine de la carte passe de 0,10 à **0,149 mm**. JLCPCB demande 0,13 mm en noir et en blanc, 0,10 mm dans les autres couleurs, en cuivre 1 oz : **toutes les couleurs conviennent** |
| Point de test `MID` à 4 mm de `B-`, tous deux reliés aux accus sans fusible | `MID` déplacé **au bord droit de la carte**, à droite du cadre BALANCER 1, juste au-dessus de la patte d'accu : de (26,14 ; 13,30) à (98,20 ; 20,22) mm. La pastille nue la plus proche d'une autre liaison est à 5,6 mm |
| Le cadre H-BRIDGE passait sur le condensateur C92 | Cadre redessiné |
| Textes périmés sur la page 1 du schéma (R39, R42, R43, LED4, LED5) | Retirés. Les deux LED concernées ont leur vrai titre : « ERROR LED » et « TRAIN LED » |

Composants, liaisons, perçages et contour : inchangés. DRC : 0 erreur. ERC : 0 erreur et 7 avertissements, tous attendus : 6 liaisons portent plusieurs noms sur un même fil, et le dernier regroupe les 26 broches laissées libres exprès. La netlist compte 42 broches sans liaison : les 16 autres sont les broches inutilisées de la puce USB (U9).

La remarque « Solder mask bridge is required » est à joindre à la commande, pour que le fabricant garde ces bandes de vernis.

### Douzième passe : l'alimentation refaite (30/12/2026)

Les limites de la carte précédente tenaient à son alimentation. Elle a été repensée, et non retouchée. La carte garde sa forme, ses trous, ses prises, ses boutons et ses LED.

| Limite d'avant | Ce qui change |
|---|---|
| Sur USB seul, le vérin ne recevait qu'un peu moins de 5 V, et le pont en H était à la limite de sa tension minimale | La carte vit sur la sortie du chargeur, au-dessus de 6 V. Le sélecteur de source et ses 11 pièces disparaissent |
| Le même courant était demandé à toutes les prises USB, même à un port d'ordinateur trop faible | `U22` lit la prise et règle le chargeur : 0,5, 1,3 ou 2,45 A |
| Un seul circuit autonome contre la surcharge, à 4,28 V | Second surveillant, `U21`, vers 4,25 V, qui arrête le chargeur sans passer par le programme |
| « USB branché » était pris pour « tout va bien » | L'ESP32 mesure le `BUS` et connaît le courant de la prise |
| `B+`, `MID` et `B-` allaient droit aux accus : les relier mettait un accu en court-circuit | 1 kΩ dans chaque point (`R172` à `R174`) |
| Un accu trop vide faisait redémarrer la carte en boucle | Mise en route de `U7` recalculée : départ vers 6,6 V, coupure vers 6,0 V |

En chiffres : 12 pièces retirées, 3 valeurs changées, 55 pièces ajoutées, de 189 à 232. Quatre références sont nouvelles et cinq disparaissent : 86 au lieu de 87.

**Le brochage de l'ESP32 change.** Deux mesures nouvelles demandaient deux broches.

| Broche | Avant | Maintenant |
|---|---|---|
| `IO34` | défaut du pont en H | tension du `BUS` |
| `IO16` | défaut du fusible électronique, plus lu | défaut du pont en H |
| `IO35` | source choisie | câble USB branché |
| `IO33` | LED `RIGHT` | courant annoncé par la prise USB |
| `IO12` | libre | LED `WIFI`, allumée à 1 |
| `IO13` | LED `LEFT` | LED `LEFT` (à 0) et `RIGHT` (à 1) |
| `IO15` | LED `ERR` | LED `ERR` (à 0) et `TRAIN` (à 1) |
| `IO22`, `IO23` | LED `WIFI` et `TRAIN` | non reliées |

Un programme écrit pour l'ancien brochage ne doit pas aller sur cette carte. Le sien porte donc un nom interne à part, `v1.0r2`, que la mise à jour par le réseau vérifie. La carte, elle, s'appelle toujours v1.0.

**Un pont de secours, `JP1`.** Ce sont deux pastilles de cuivre nues, marquées « OPEN » sur la carte, livrées ouvertes. Il sert à alimenter la carte directement par les accus si la sortie du chargeur se révélait inutilisable. **Ne le fermer qu'après avoir retiré `R191` et `R192`** : avec les trois, le chargeur remplirait les accus sans aucun contrôle.

**Étudiés, puis écartés** : une prise pour deux capteurs de position, et une sonde de température à fils à coller sur un accu. La position reste déduite du courant du vérin, et la température mesurée sur la carte.

**Le tracé, repris une dernière fois.** Les pistes de puissance passent à 1,20 mm : `BUS`, accus et vérin. Pour cela, 9 pièces ont bougé de 0,8 mm au plus. Les textes imprimés ont été replacés : plus aucun n'est percé par un trou ou posé sur une pastille. Au dos, de grands repères + et − et « 18650 » sont imprimés à côté des supports d'accus : ils se lisent une fois les pièces soudées. Dans le module, le support imprimé en 3D couvre à moitié les deux repères du côté de la prise ACTUATOR.

État final : ERC 0 erreur et 0 avertissement, DRC 0 erreur, 130 liaisons sur 130 dans les Gerbers, 232 pièces identiques dans tous les fichiers. Plus petites cotes : piste 0,152 mm, isolement 0,150 mm, vernis 0,149 mm, anneau 0,152 mm, cuivre au bord 0,257 mm, trou à trou 0,306 mm. Le plan de masse couvre 93,58 % de sa couche.

### Ce qui reste, et pourquoi

**À essayer en premier sur la première carte : le courant USB sans accus.** À l'allumage, le 3,3 V n'existe pas encore, donc le chargeur commence limité à 0,5 A. Sa notice ne dit pas s'il suit ensuite la nouvelle limite, ou s'il garde la première jusqu'au prochain branchement. S'il la gardait, un mouvement sans accus ferait s'effondrer l'alimentation, même sur une prise de 3 A. Avec des accus, ce point ne gêne pas.

- **L'essai** : sans accus, prise de 3 A, attendre 10 s, tirer 1 A sur le point `SYS`, lire le courant USB. C'est l'étape 2.9 de la fiche.
- **Si l'essai échoue** : interdire le vérin sans accus dans le programme, ou passer `R101` à 820 Ω, soit 1,35 A fixes, trop pour une prise de 0,5 A.

Les autres points tiennent aux composants choisis, à la place ou à l'usage.

| Point | Pourquoi | Conséquence |
|---|---|---|
| Sans accus, un mouvement est refusé sur une prise de 0,5 A | Elle donne 1,9 W à la carte ; le vérin et l'ESP32 en demandent plus du double | Mettre des accus, ou un adaptateur USB-C de 3 A |
| Sans accus sur 1,5 A, le vérin tourne à 4 V avec peu de marge | 4,9 W disponibles, 4,3 W nécessaires en moyenne et 5,1 W pendant quelques millisecondes, couvertes par le condensateur `C88` | À prouver sur la vraie carte. Un vérin dur peut manquer de force |
| La sonde de température est soudée sur la carte, entre les deux supports, sans toucher les accus | Les supports laissent un vide entre accu et carte | Elle mesure la carte près des accus, pas les accus. Un accu qui chauffe est vu tard ; une carte tiède peut finir la charge à 8,0 V plus tôt que nécessaire. `U20` et `U21` n'en dépendent pas |
| La position de la table est déduite du courant du vérin | Le vérin n'a que deux fils, et aucun capteur ne la confirme | Un fil qui lâche après l'arrivée n'est vu qu'au mouvement suivant |
| Le second surveillant peut tomber en panne sans signe | Quatre pannes simples le neutralisent : `Q10` ou `Q13` coupé, `R187` coupée, `R188` en court-circuit | `U20` reste. L'étape 9.6 de la fiche le vérifie |
| Quelques pistes de puissance passent sous 1,2 mm au contact des puces et de la prise | Les pattes voisines ne laissent pas plus de place | Passages courts, chiffrés plus bas |
| `R175`, `R178` et `R189` n'ont pas de repère imprimé | Aucune place lisible autour d'elles | Les trouver sur le plan de placement |
| Les lettres des repères font 0,71 mm de haut, pour 1,0 mm conseillé par JLCPCB | Plus grandes, elles ne tiendraient pas dans les zones denses | Elles peuvent sortir un peu floues. Rien d'électrique |
| Au pire des tolérances, la carte ne démarre sur accus qu'à 7,05 V | Seuil de `U7` | Accus entre 6,2 et 7,1 V : la carte peut attendre l'USB pour démarrer |
| Après coupure pour accus vides, les circuits de surveillance tirent encore quelques dizaines de microampères | Ils vivent sur les accus | Ne pas laisser des mois une carte « morte » sans recharger |
| Accu monté à l'envers : rien ne casse, mais il se vide lentement | Limite du montage | Regarder les repères + / − avant d'insérer |
| Après insertion des accus, la carte peut ne pas démarrer | Comportement normal de la puce de protection | Brancher l'USB une fois |
| Pastilles du fusible F2 un peu longues | Empreinte de bibliothèque | Sans effet attendu sur la soudure |

**Les passages étroits, en chiffres.** Échauffements calculés avec la formule IPC-2221, pour du cuivre de 35 µm. Rien n'est mesuré. Cette formule vaut pour une piste longue : sur un passage aussi court, entre deux zones plus larges, elle exagère.

| Endroit | Largeur | Échauffement calculé |
|---|---|---|
| Pistes de puissance, cas général | 1,20 mm | + 5 °C à 2 A |
| `BUS`, à la patte 11 de `U10` | 0,53 à 0,60 mm sur 1 mm | + 17 °C |
| `OUT2`, aux deux pattes de `U10` | 0,45 mm, et 0,61 mm sur 0,2 mm | + 11 °C pour 0,61 mm |
| 5 V de l'USB, à la patte 23 de `U101` | 0,38 mm sur 0,7 mm | + 62 °C, théorique |
| 5 V de l'USB, juste avant | 0,65 mm sur 0,85 mm | + 26 °C |
| `SYS`, aux pattes 15 et 16 de `U101` | 0,38 à 0,87 mm | + 11 °C au plus |
| 5 V, à la prise USB-C | 0,68 mm | + 9 °C |

Le plus chaud est donc à l'entrée du chargeur, et seulement quand la prise donne son maximum, 2,65 A. L'étape 9.8 de la fiche y relève la température.

### Ce que le logiciel doit respecter

Ces règles, écrites avec la carte, sont le cahier des charges de son programme. Le dépôt en contient un, `carte-v1` (`src/`), qui les suit. Il s'en écarte par endroits, toujours vers plus de prudence :

| Règle ci-dessous | Ce que fait `carte-v1` |
|---|---|
| Fin de course : moins de 50 mA pendant 50 ms | Ce n'est qu'un indice. L'arrivée est ensuite vérifiée par deux impulsions, pour ne pas la confondre avec un fil coupé. |
| Charge douce entre 2,5 et 3,0 V | Absente : sous 3,00 V, il ne charge pas. |
| Réveil de la protection des accus à chaque branchement de l'USB | Seulement sur ordre, une fois par branchement. |

Ce programme n'a tourné que sur PC, contre une carte simulée.

<a href="../docs/essais.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../docs/img/boutons/essais-dark.svg"><img src="../docs/img/boutons/essais.svg" alt="Ce qui est essayé" height="40"></picture></a>

Vérin et entrées :
- Vérin : IO27 à 1 seulement pendant un mouvement ; IO25 / IO26 en PWM limité à 6 V moyens ; fin de course = courant (IO36) sous 50 mA pendant 50 ms ; durée maximale par mouvement.
- **La tension du vérin dépend de la source**, d'après le tableau de la section 3. Les accus ne comptent que s'ils sont sains, à 7,0 V au moins au total et 3,4 V chacun, mesurés au repos sur IO39 et IO32. « USB branché » ne suffit jamais à autoriser un mouvement.
- Source USB : moyenne filtrée de IO33. Moins de 0,36 V : prise de 0,5 A ; jusqu'à 0,65 V : 1,5 A ; au-dessus : 3 A. Illisible : 0,5 A.
- Part du temps = tension visée ÷ `BUS` mesuré (5,55 × la tension lue sur IO34) juste avant le départ. Elle ne remonte jamais en route. Un `BUS` hors de 5,5 à 8,8 V est une mesure en panne.
- Sans accus, si le `BUS` perd 0,25 V en route : baisser la commande de 30 %. S'il perd 0,45 V : arrêt.
- IO16 à 0 = défaut du pont : arrêt. IO35 : 1 = câble USB branché. IO21 à 0 = charge en cours.
- Entrées (boutons, détecteurs) actives à 0. Le filtre matériel (47 kΩ et 10 nF) n'arrête que les parasites de moins de 1 ms : le programme doit filtrer plus longtemps. `carte-v1` exige 20 ms sur un détecteur (`SENSOR_FILTER_MS`, `src/switch_track.cpp`).
- LED : une paire par broche. IO13 à 0 allume `LEFT`, à 1 `RIGHT` ; IO15 à 0 allume `ERR`, à 1 `TRAIN` ; en entrée, aucune des deux. Pour les deux ensemble, alterner à 200 Hz ou plus, sans utiliser les canaux du pont. IO12 à 1 allume `WIFI`.
- **IO33 ne doit jamais devenir une sortie** : elle fausserait la limite de courant du chargeur.

Charge (**il faut IO17 à 1 ET IO2 à 1 pour charger** ; l'un des deux à 0 = pas de charge) :
- Mettre IO17 à 0 dès le démarrage. Activer le « chien de garde » de l'ESP32 : s'il plante, il redémarre et la charge s'arrête. Ne jamais utiliser le deuxième port série (Serial2) ni la mémoire PSRAM : ils se servent de IO17.
- Mesures : accu du bas = 2 × tension lue sur IO32 ; total = 5,55 × tension lue sur IO39 ; accu du haut = total − bas. Une mesure n'est valable que charge arrêtée depuis 1 s et vérin à l'arrêt.
- **Étalonnage obligatoire une fois par carte** (multimètre sur les points de test MID et VBAT, valeurs gardées en mémoire) : sans cela l'erreur atteint 0,3 V sur l'accu du haut.
- Les deux accus à 3,0 V ou plus : charge autorisée. Un écart entre les deux ne bloque pas la charge (sinon l'équilibrage ne se ferait jamais) ; écart de plus de 0,3 V accus presque pleins = LED ERR.
- Un accu entre 2,5 et 3,0 V : charge douce seulement (autoriser par courtes périodes, 10 à 15 % du temps), 2 h au maximum.
- Un accu sous 2,5 V, ou une mesure incohérente : pas de charge, LED ERR.
- Protection des accus coupée (l'accu du bas lit presque 0) : une seule impulsion de charge de 2 s par branchement USB pour la réveiller, mesure pendant l'impulsion (retirer 0,8 V à l'accu du bas) ; on ne continue que si chaque accu dépasse 2,5 V. Pas de nouvel essai automatique.
- Arrêt quand un accu atteint 4,20 V mesuré au repos, reprise sous 4,15 V. Durées maximales tenues par le programme : 2 h en charge douce, 12 h au total, 24 h si la prise n'a donné que 0,5 A (chaque pause remet à zéro les minuteries du chargeur).
- **Fins normales, à ne pas prendre pour des défauts** : la tension stable à 8,0 V par temps chaud, car le chargeur ne coupe alors plus de lui-même ; et la coupure par le surveillant `U21`, quand un accu est plein avant l'autre.
- Charge en pause pendant que le vérin tourne : mettre **IO17 à 0 et laisser IO2 à 1**, puis attendre 20 ms avant de réveiller le pont. La notice ne dit pas si les accus peuvent encore aider quand IO2 est à 0.
- Sans USB, si le `BUS` et les accus diffèrent de plus de 0,4 V pendant 5 s : une des deux mesures est fausse, ne pas charger.
- **IO2 : 1 = charge permise, 0 = charge suspendue** (la LED CHARGE clignote alors). Toujours piloter IO2 en sortie ; ne pas utiliser « LED_BUILTIN » (souvent câblée sur IO2 dans les exemples). Pour une mesure au repos, mettre IO2 à 0 plutôt que IO17 : cela ne remet pas à zéro les minuteries du chargeur.
- Garder IO17 et IO2 à 0 tant que l'USB est absent, et ne jamais les maintenir à 1 en veille.
- Autotest des deux blocages (USB branché, accus non pleins, lecture de IO21 pendant 2 s) : IO17=1 et IO2=0 → le témoin doit clignoter ; IO17=0 et IO2=1 → il doit rester à 1 fixe. Sinon : tout remettre à 0 et allumer LED ERR.
- IO12 : jamais de résistance vers le 3,3 V. À 1 au démarrage, elle empêche l'ESP32 de démarrer.

**Deux points restent ouverts**, d'après la dernière relecture :

- **La protection des accus coupée.** Les mesures ne sont alors pas fiables, et la correction de 0,8 V peut tromper dans les deux sens.
- **La « charge douce » par courtes périodes.** Le chargeur redémarre à plein courant à chaque période.

Le programme `carte-v1` contourne le second en ne chargeant pas sous 3,00 V. Le premier reste à voir sur une vraie carte. Rien de cela ne change le matériel.

### Les LED (bord bas de la carte, de gauche à droite)
| Nom gravé | Couleur | Commandée par | Signification |
|---|---|---|---|
| POWER | blanc | le 3,3 V directement | allumée dès que la carte est alimentée |
| CHARGE | rouge | la puce de charge | allumée = charge en cours ; éteinte = charge finie, pas d'USB ou charge non autorisée ; clignote = charge non autorisée par l'ESP32 (cas normal USB branché, interrupteur sur OFF) ou défaut (accu absent, température, durée dépassée) |
| WIFI | vert | l'ESP32 (IO12 à 1) | la liaison : clignote = recherche, fixe = relié |
| TRAIN | blanc | l'ESP32 (IO15 à 1) | allumée tant qu'un train est sur l'aiguillage |
| ERR | rouge | l'ESP32 (IO15 à 0) | défaut : accu trop bas ou mesure incohérente, défaut vérin |
| LEFT | vert | l'ESP32 (IO13 à 0) | aiguillage à gauche |
| RIGHT | jaune | l'ESP32 (IO13 à 1) | aiguillage à droite |

`TRAIN` et `ERR` partagent une broche, `LEFT` et `RIGHT` une autre. Broche en entrée, les deux sont éteintes ; pour les allumer ensemble, le programme alterne très vite.

## 5. Composants « Extended » (32 types, 3 $ de frais chacun)

Tous sont nécessaires car il n'existe pas d'équivalent « Basic » : les 10 circuits intégrés (ESP32, chargeur, protection des accus, second surveillant, équilibrage, comparateur, régulateur, fusible électronique, USB-série, pilote moteur), les connecteurs (USB-C, borniers, JST, supports d'accus), les protections (fusibles, dont le fusible réarmable des capteurs, diodes de protection), les 2 bobines, le condensateur 470 µF, la sonde de température, 2 boutons, une résistance de forte puissance et deux transistors.

L'assemblage sur une seule face n'est plus possible : 25 petites pièces, dont le comparateur `U22`, sont au dos avec les supports d'accus.

## 6. Contrôles avant de payer chez JLCPCB

1. **Quantité** : 5 circuits, **2 assemblés**.
2. **Assemblage double face** (`U22`, la sonde RT101 et 23 autres petites pièces sont dessous), type « Standard ». Finition de surface **ENIG** (dorée). « Confirmer le placement des pièces » sur **Oui**, sans validation automatique.
3. Le **point de la broche 1** de chaque puce posé sur le repère de l'empreinte : U1 (ESP32), U4, U7, U9, U10, U20, U21, U101, U102, U103, D3, D4, D5, et U22 au dos.
4. **Sens des pièces polarisées** : LED, diodes D2, D6, D8, D9, D20, D21, D101, D110–D113, condensateur C88 (bande côté « − »), transistors à 3 pattes bien alignés sur leurs 3 pastilles, dont Q11 et Q12 au dos.
5. **USB-C et borniers** : ouverture vers l'extérieur de la carte.
6. **Couleur du vernis au choix** (voir la onzième passe) ; marquage blanc, ou noir sur un vernis blanc. L'écrire en remarque de commande : « Solder mask bridge is required ». Si JLCPCB questionne le bouchage des vias, répondre : « plug where possible, tent the others, leave the thermal-pad vias as drawn ».
7. L'**antenne de l'ESP32 dépasse du bord** de 6 mm : c'est voulu. L'écrire en remarque de commande : « ESP32 antenna overhangs the board edge on purpose ».
8. Les **supports d'accus sont dessous** ; JLCPCB les soude à la main (pièces traversantes), comme les borniers.
9. **Rien ne doit être posé sur `JP1`** : ce sont deux pastilles nues, absentes de la nomenclature et du placement.
10. **Les trois pièces de la sonde vont ensemble** : RT101 = C525660 (10 kΩ), R103 = 9,1 kΩ, R104 = 470 kΩ. Avec une autre valeur, la carte refuserait de charger. Le stock de RT101 n'a pas été relu depuis le 26/12/2026.
11. Si JLCPCB signale qu'une référence manque au moment de la commande, ne pas valider un remplacement sans relire sa notice : brochage, tensions maximales, boîtier.

## 7. Coût : un devis à refaire

Le seul devis relevé date du 27/12/2026, avec les fichiers d'avant la douzième passe : 189 pièces et 87 références. **Il ne vaut plus que comme ordre de grandeur.** La carte a maintenant 86 références, donc des frais de chargement proches, mais 43 pièces de plus, dont 23 au dos.

| Poste, pour 5 circuits dont 2 assemblés | Prix au 27/12/2026 |
|---|---|
| 5 circuits 4 couches, verts, finition ENIG | 23,71 € |
| Frais de chargement de 87 références (assemblage Standard) | 120,08 € |
| Mise en route de l'assemblage | 48,07 € |
| Composants pour 2 cartes | 47,34 € |
| Pochoir + gabarit | 30,88 € |
| Pose, soudure manuelle, rayons X, emballage, confirmation du placement | 12,93 € |
| **Total hors port** | **283,02 €** |
| Port (DHL Express DDP conseillé, taxes comprises) | 23,80 € |

En « Standard », les frais de chargement portent sur toutes les références, pas seulement sur les « Extended ».

## 8. Première mise sous tension

**La procédure détaillée, à suivre à la place de ce résumé, est dans la fiche de mise en service, avec le programme `SwitchTrack_test.ino`.** Le programme compile pour l'ESP32 ; il n'a pas été essayé sur une vraie carte.

<a href="FICHE_TESTS_SwitchTrack_v1.0.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../docs/img/boutons/fiche-dark.svg"><img src="../docs/img/boutons/fiche.svg" alt="Fiche de mise en service" height="40"></picture></a>&nbsp; <a href="manuel/Fiche_mise_en_service_SwitchTrack_v1.0.pdf"><picture><source media="(prefers-color-scheme: dark)" srcset="../docs/img/boutons/fiche-pdf-dark.svg"><img src="../docs/img/boutons/fiche-pdf.svg" alt="Fiche à imprimer (PDF)" height="40"></picture></a>&nbsp; <a href="tests/SwitchTrack_test/SwitchTrack_test.ino"><picture><source media="(prefers-color-scheme: dark)" srcset="../docs/img/boutons/programme-test-dark.svg"><img src="../docs/img/boutons/programme-test.svg" alt="Programme de test" height="40"></picture></a>

Résumé : à faire **sans accus et sans vérin** d'abord, avec un multimètre.

1. Inspection visuelle : pas de pont de soudure, surtout autour de l'USB-C, des supports d'accus et de l'ESP32.
2. Mesurer à l'ohmmètre entre GND et les points BUS, SYS, 3V3, VBAT : pas de court-circuit (plus de quelques centaines d'ohms). Mesurer aussi entre B+ et MID, MID et B-, B+ et B- : plus de 2,5 kΩ, sinon ne jamais mettre d'accus sur cette carte. Ces points ont chacun 1 kΩ en série.
3. Brancher l'USB-C sur une alimentation limitée si possible (0,5 A). Interrupteur sur ON.
4. Mesurer : point **USB** ≈ 5 V ; **SYS** et **BUS** entre 6,2 et 6,6 V ; **3V3** = 3,2 à 3,45 V. Si le 3,3 V est faux, débrancher tout de suite.
5. Rien ne doit chauffer au doigt après une minute.
6. L'ordinateur doit voir un port série (CP2102N). Charger un programme de test dans l'ESP32. **Mesurer le courant USB sans accus sur une prise de 3 A** : c'est le premier point incertain de la carte.
7. Débrancher. Insérer **les deux accus dans le bon sens** (repères + / − dans les logements), chargés entre 3,6 et 3,9 V (sur accus, la carte ne démarre qu'au-dessus de 6,2 à 7,1 V au total).
8. Brancher l'USB, interrupteur sur ON, programme de test avec **IO17 à 0 et IO2 à 0** : la LED CHARGE ne doit **jamais rester allumée fixe** (elle clignote ou reste éteinte : la charge est bloquée). Essayer aussi IO17=1 / IO2=0, puis IO17=0 / IO2=1 : toujours pas de charge. Si elle s'allume fixe, arrêter : c'est une panne.
9. Passer IO17 et IO2 à 1 quelques secondes : la protection se réveille, la LED CHARGE s'allume, le courant de charge est d'environ 0,5 A. Mesurer **VBAT** ≈ somme des deux accus (6,6 à 8,4 V), **MID** ≈ la moitié, et noter ces valeurs pour l'étalonnage des mesures de l'ESP32.
10. Débrancher l'USB : la carte doit continuer à fonctionner sur accus (BUS ≈ tension accus).
11. Brancher le vérin en dernier, et le tester d'abord par à-coups courts.

## 9. Limites d'emploi à connaître

- **Rien n'est mesuré.** Les tensions, courants, seuils et échauffements de ce rapport sont calculés.
- **Sans accus, prendre un adaptateur USB-C de 3 A.** Sur une prise de 0,5 A, dont tout chargeur à prise USB-A, le module refuse de bouger.
- **Orientations à contrôler sur l'image de placement de JLCPCB** (carte vue de dessus, USB en haut, ESP32 à gauche) : U4, U7, U9, U101 broche 1 en haut à gauche ; U10, D3, D4, D5 en bas à gauche ; U20, U21, U102, U103 en bas à droite ; transistors et petites diodes à 3 pattes : patte seule à gauche (Q7 et D8 à droite, Q8 en bas) ; au dos, broche 1 de U22 vers les prises côté antenne, patte seule de Q11 et Q12 vers les prises ; D2 bague en bas ; D6 bague à gauche ; toutes les LED cathode vers le bord du bas ; C88 + à gauche ; antenne de l'ESP32 hors de la carte à gauche ; USB-C et borniers ouverts vers le haut.
- **Interrupteur sur ON pour programmer** : sur OFF, le 3,3 V est coupé et l'ordinateur ne voit aucun port USB.
- **Sur accus seuls, la carte reste éteinte tant que la protection n'a pas été réveillée** par le programme (impulsion de charge de 2 s, touche `W` du programme de test). C'est normal après l'insertion des accus ou après une coupure de sécurité.
- **Détecteurs alimentés en 3 V environ** (2,9 à 3,1 V sous quelques mA) : contact à lame (ILS) ou capteur Hall prévu pour 3 V ; pas de capteur Hall 5 V.
- **Rangement** : interrupteur sur OFF, les accus fournissent encore 56 à 76 µA (environ 50 mAh par mois). Retirer les accus pour un long rangement.
- **Entretoises** : les logements d'accus dépassent de 14,9 mm sous la carte ; prévoir des entretoises plus hautes que logement + accu.
- Accus **sans protection intégrée**, de même modèle et de même charge au départ, chacun à plus de 3,0 V à l'insertion. Un accu descendu sous 2,5 V n'est plus rechargé par la carte (sécurité, décidée par le programme).
- Vérin : 1,1 A maximum. Sans accus, il reçoit 5 V sur une prise de 3 A et 4 V sur 1,5 A : la course est plus lente.
- **La charge ne fonctionne qu'interrupteur sur ON**, avec le programme en marche : c'est l'ESP32 qui l'autorise (broches IO17 et IO2) après avoir mesuré chaque accu. USB branché sans cette autorisation, la LED CHARGE clignote. Il la met en pause pendant que le vérin tourne.
- Charge autorisée entre 2 et 45 °C, mesurés sur la carte et non sur les accus ; courant réduit sous 8 °C, charge finie à 8,0 V au lieu de 8,4 V au-dessus de 33 °C.
- **`JP1` reste ouvert.** Il n'est à fermer que si `R191` et `R192` sont retirées.
- Un fil de capteur supporte une erreur de branchement jusqu'à 8,4 V sans dégât, mais le vérin ne doit jamais être branché sur ces borniers.
- Capteurs de passage : interrupteur à lame souple « ILS », ou capteur à effet Hall acceptant 2,7 V à sortie collecteur ouvert (par exemple DRV5013, DRV5023, DRV5032). Les modèles courants « 3144 » / KY-003 (4,5 V mini) ne fonctionneront pas. Ils reçoivent environ 2,9 V, 60 mA au total au maximum.
- Demander si possible un nettoyage de la carte après soudure (résidus de flux).

<a href="../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../docs/img/boutons/projet-dark.svg"><img src="../docs/img/boutons/projet.svg" alt="Page du projet" height="40"></picture></a>&nbsp; <a href="#switch-track-v10--rapport-de-conception"><picture><source media="(prefers-color-scheme: dark)" srcset="../docs/img/boutons/haut-dark.svg"><img src="../docs/img/boutons/haut.svg" alt="Haut de page" height="40"></picture></a>
