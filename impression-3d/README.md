<div id="haut"></div>

# Imprimer le Switch Track

<a href="../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../docs/img/boutons/projet-dark.svg"><img src="../docs/img/boutons/projet.svg" alt="Page du projet" height="40"></picture></a>&nbsp; <a href="README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../docs/img/boutons/francais-actif-dark.svg"><img src="../docs/img/boutons/francais-actif.svg" alt="Français" height="40"></picture></a>&nbsp; <a href="en/README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../docs/img/boutons/english-dark.svg"><img src="../docs/img/boutons/english.svg" alt="English" height="40"></picture></a>

Les pièces du module, prêtes pour une imprimante 3D : le châssis, la table qui glisse, les rails, le socle, la passerelle, le support de la carte et le logement du capteur.

<p align="center"><a href="../docs/img/3d/impression.jpg?raw=true"><img src="../docs/img/web/3d/impression.webp" alt="Le module monté : voies noires, rails blancs, carte verte dans son support sous la voie" width="100%"></a></p>
<p align="center"><em>Figure 1. Le module avec les pièces de ce dossier, sans la passerelle. Les pieds viennent du kit.</em></p>

> [!IMPORTANT]
> **Ces pièces n'ont jamais été imprimées.** Elles sont contrôlées par logiciel : maillages fermés, aucune pièce qui en traverse une autre, table libre sur toute sa course. Les sept plateaux passent dans Creality Print 7.3 sans alerte. Il reste à vérifier les ajustements sur de vraies pièces.

## Ce qui change par rapport au kit

- **Plus de piles.** Leurs logements sous la voie ont disparu, et les poutres sont refaites proprement à cet endroit.
- **Un support pour la carte v1.0**, tenu par trois pattes sous le châssis.
- **Un logement pour le capteur**, caché dans le fond de la voie sous un petit couvercle vissé.
- **Une course de 30,00 mm.** Le fichier de départ donnait 30,26 mm, et les rails ne tombaient pas tout à fait en face.

## Les plateaux

Un clic sur une image télécharge le plateau. Chaque fichier 3MF s'ouvre dans Creality Print, pièces déjà posées et réglages déjà faits, pour une **Creality K1C** avec une buse de 0,4 mm.

<table>
<tr>
<td width="33%" align="center" valign="top"><a href="plateaux/1_chassis-arriere.3mf?raw=true"><img src="../docs/img/vignettes/plateau-1.webp" alt="Plateau 1" width="100%"></a><br><b>1. Châssis arrière</b><br><sub>Noir, 4 h 11, 33 g</sub></td>
<td width="33%" align="center" valign="top"><a href="plateaux/2_chassis-avant-et-voie-deviee.3mf?raw=true"><img src="../docs/img/vignettes/plateau-2.webp" alt="Plateau 2" width="100%"></a><br><b>2. Châssis avant et voie déviée</b><br><sub>Noir, 4 h 39, 37 g</sub></td>
<td width="33%" align="center" valign="top"><a href="plateaux/3_table-mobile.3mf?raw=true"><img src="../docs/img/vignettes/plateau-3.webp" alt="Plateau 3" width="100%"></a><br><b>3. Table mobile</b><br><sub>Noir, 3 h 09, 32 g</sub></td>
</tr>
<tr>
<td width="33%" align="center" valign="top"><a href="plateaux/4_support-capteur-petites-pieces.3mf?raw=true"><img src="../docs/img/vignettes/plateau-4.webp" alt="Plateau 4" width="100%"></a><br><b>4. Support, capteur, petites pièces</b><br><sub>Noir, 2 h 46, 22 g</sub></td>
<td width="33%" align="center" valign="top"><a href="plateaux/5_socle.3mf?raw=true"><img src="../docs/img/vignettes/plateau-5.webp" alt="Plateau 5" width="100%"></a><br><b>5. Socle</b><br><sub>Noir, 4 h 48, 43 g</sub></td>
<td width="33%" align="center" valign="top"><a href="plateaux/6_passerelle.3mf?raw=true"><img src="../docs/img/vignettes/plateau-6.webp" alt="Plateau 6" width="100%"></a><br><b>6. Passerelle</b><br><sub>Noir, 1 h 21, 7 g</sub></td>
</tr>
<tr>
<td width="33%" align="center" valign="top"><a href="plateaux/7_rails-blancs.3mf?raw=true"><img src="../docs/img/vignettes/plateau-7.webp" alt="Plateau 7" width="100%"></a><br><b>7. Rails</b><br><sub><b>Blanc</b>, 0 h 28, 5 g</sub></td>
</tr>
</table>

Au total, environ **21 h 20** et **180 g** de PLA, supports compris. Ce sont les estimations du logiciel.

**Commencer par les plateaux 4 et 7.** Ils sont courts, et montrent si les vis, le capteur et les rails s'ajustent bien avant de lancer les grandes pièces.

| Réglage | Valeur |
|---|---|
| Couches | 0,12 mm, la première à 0,2 mm |
| Parois | 3, et 4 pour les petites pièces qui forcent ; tracé Arachne, nécessaire aux parois fines des rails |
| Remplissage | 25 % en gyroïde, 100 % pour les petites pièces qui forcent |
| Vitesse | 60 mm/s sur les faces visibles |
| Supports | En arbre, là où il en faut ; aucun sur les rails |

Le type de plaque est à vérifier avant de lancer : il dépend de la machine.

## Les pièces une par une

Le dossier `pieces/` contient les 32 pièces en STL, chacune posée dans le sens où elle s'imprime. Un clic sur un fichier l'affiche en 3D sur GitHub.

Le dossier `entier/` contient le châssis et la table d'un seul tenant, à leur place dans le module. Ils servent à une grande machine, à un service d'impression ou à une retouche.

<a href="pieces/"><picture><source media="(prefers-color-scheme: dark)" srcset="../docs/img/boutons/pieces-stl-dark.svg"><img src="../docs/img/boutons/pieces-stl.svg" alt="Pièces séparées (STL)" height="40"></picture></a>&nbsp; <a href="entier/"><picture><source media="(prefers-color-scheme: dark)" srcset="../docs/img/boutons/pieces-entieres-dark.svg"><img src="../docs/img/boutons/pieces-entieres.svg" alt="Pièces entières (STL)" height="40"></picture></a>

## La visserie

| Quantité | Pièce | Pour |
|:---:|---|---|
| 6 | Vis à plastique M2 × 8 | Le support sous le châssis |
| 4 | Vis M3 × 6 | La carte sur son support |
| 2 | Vis à plastique M2 × 6, tête fraisée de 3,8 mm au plus | Le couvercle du capteur |
| 15 | Bouts de filament de 1,75 mm, longs de 6 à 7 mm | Les goupilles qui alignent les moitiés collées |
| | Colle cyanoacrylate | Les moitiés du châssis, de la table et de la voie déviée |

Ce dossier ne contient ni les pieds du kit, ni le vérin, ni la visserie d'origine.

## Le capteur

Le logement est fait pour le **DRV5033AJQLPG** de Texas Instruments, un capteur à effet Hall à trois pattes. Il fonctionne dès 2,5 V, sa sortie est à drain ouvert, et il réagit aux deux pôles d'un aimant. La version `FA` est plus sensible : trop près, elle risque de compter deux fois le même passage.

<table>
<tr>
<td width="50%" align="center" valign="top"><a href="../docs/img/3d/capteur-1.jpg?raw=true"><img src="../docs/img/web/3d/capteur-1.webp" alt="Le capteur dans son creux, face marquée vers le haut. Les fils sortent par l'arrière de la voie." width="100%"></a><br><sub><b>1.</b> Le capteur dans son creux, face marquée vers le haut. Les fils sortent par l'arrière de la voie.</sub></td>
<td width="50%" align="center" valign="top"><a href="../docs/img/3d/capteur-2.jpg?raw=true"><img src="../docs/img/web/3d/capteur-2.webp" alt="Le couvercle se pose dessus. Il a la forme du fond de la voie." width="100%"></a><br><sub><b>2.</b> Le couvercle se pose dessus. Il a la forme du fond de la voie.</sub></td>
</tr>
<tr>
<td width="50%" align="center" valign="top"><a href="../docs/img/3d/capteur-3.jpg?raw=true"><img src="../docs/img/web/3d/capteur-3.webp" alt="Deux vis M2 le tiennent." width="100%"></a><br><sub><b>3.</b> Deux vis M2 le tiennent.</sub></td>
<td width="50%" align="center" valign="top"><a href="../docs/img/3d/capteur-4.jpg?raw=true"><img src="../docs/img/web/3d/capteur-4.webp" alt="Rien ne dépasse. L'aimant se détecte à travers le plastique." width="100%"></a><br><sub><b>4.</b> Rien ne dépasse. L'aimant se détecte à travers le plastique.</sub></td>
</tr>
</table>

1. Passer les trois fils par la fente à l'arrière de la voie. Ils font 1,2 mm de diamètre au plus.
2. Couper les pattes à 5 mm environ, souder les fils, isoler chaque soudure. Souder un condensateur de 100 nF entre les pattes 1 et 2.
3. Poser le capteur, puis le couvercle, et visser sans forcer.

| Patte | Fil | Borne de `SENSOR 1` |
|:---:|---|---|
| 1 | Rouge | `3V` |
| 2 | Noir | `G` |
| 3 | Jaune | `S` |

La patte 1 est à gauche quand la face marquée est devant soi, pattes en bas.

**L'aimant** : un disque néodyme de 8 × 3 mm, collé à plat au milieu, sous le train, à une distance de 3 à 6 mm de la nervure centrale de la voie. Le calcul donne alors une détection sûre jusqu'à 0,5 m/s environ. Pour un train plus rapide, il faut un aimant plus long : le programme ignore un passage de moins de 20 ms.

## Le montage

1. Assembler sans colle les moitiés du châssis, de la voie déviée et de la table avec leurs goupilles. Si tout tombe en face, coller.
2. Visser le support de la carte sous le châssis.
3. Clipser les rails blancs.
4. Poser la table, puis les quatre butées.
5. Mesurer la course de la table, d'une butée à l'autre : **30,00 mm**. Trop courte, limer très légèrement le bout des poutres de la table. Trop longue, coller une cale fine sur une butée.
6. Monter le capteur, puis la carte, et câbler comme dans le manuel.

<a href="../docs/mise-en-service.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../docs/img/boutons/mise-en-service-dark.svg"><img src="../docs/img/boutons/mise-en-service.svg" alt="Mise en service de la carte" height="40"></picture></a>&nbsp; <a href="../hardware/manuel/Manuel_SwitchTrack_v1.0.pdf"><picture><source media="(prefers-color-scheme: dark)" srcset="../docs/img/boutons/manuel-dark.svg"><img src="../docs/img/boutons/manuel.svg" alt="Manuel (PDF)" height="40"></picture></a>

## Licence

Ce dossier suit la licence du dépôt, et non celle de la carte.

<a href="../LICENCE"><picture><source media="(prefers-color-scheme: dark)" srcset="../docs/img/boutons/licence-depot-dark.svg"><img src="../docs/img/boutons/licence-depot.svg" alt="Licence du dépôt" height="40"></picture></a>

<p align="center"><a href="#haut"><picture><source media="(prefers-color-scheme: dark)" srcset="../docs/img/boutons/haut-dark.svg"><img src="../docs/img/boutons/haut.svg" alt="Haut de page" height="40"></picture></a></p>
