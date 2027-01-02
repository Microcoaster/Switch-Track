<div id="haut"></div>

# Imprimer le Switch Track

<a href="../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../docs/img/boutons/projet-dark.svg"><img src="../docs/img/boutons/projet.svg" alt="Page du projet" height="40"></picture></a>&nbsp; <a href="README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../docs/img/boutons/francais-actif-dark.svg"><img src="../docs/img/boutons/francais-actif.svg" alt="Français" height="40"></picture></a>&nbsp; <a href="en/README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../docs/img/boutons/english-dark.svg"><img src="../docs/img/boutons/english.svg" alt="English" height="40"></picture></a>

Les pièces du module, prêtes pour une imprimante 3D : le châssis, la table qui glisse, le socle, la passerelle, le boîtier de la carte et le logement du capteur.

<p align="center"><a href="../docs/img/3d/impression.jpg?raw=true"><img src="../docs/img/web/3d/impression.webp" alt="Le module monté, avec la passerelle et la carte dans son boîtier" width="100%"></a></p>
<p align="center"><em>Figure 1. Le module avec les pièces de ce dossier. Les pieds viennent du kit.</em></p>

> [!IMPORTANT]
> **Ces pièces n'ont jamais été imprimées.** Elles sont contrôlées par logiciel : maillages fermés, aucune pièce qui en traverse une autre, table libre sur toute sa course, 30 vis vérifiées une par une. Les huit plateaux passent dans Creality Print 7.3 sans alerte. Il reste à vérifier les ajustements sur de vraies pièces.
>
> **Attendre pour les plateaux 4, 5 et 7.** La carte de commande est en train d'être redessinée : l'ESP32 change de côté pour éloigner son antenne du vérin. Son support, son boîtier et le socle vont changer avec elle. Les six vis qui tiennent le support sous le châssis sont aussi à revoir : sur la version actuelle, leur tête ne passe pas par les trous prévus pour le tournevis.

## Ce qui change par rapport au kit

- **Plus de piles.** Leurs logements sous la voie ont disparu, et les poutres sont refaites proprement à cet endroit.
- **Un boîtier pour la carte v1.0** : un support, un capot et un bac, sous le châssis.
- **Un logement pour le capteur**, caché dans le fond de la voie sous un petit couvercle vissé.
- **Une course de 30,00 mm.** Le fichier de départ donnait 30,26 mm, et les rails ne tombaient pas tout à fait en face.

## Les plateaux

Un clic sur une image télécharge le plateau. Chaque fichier 3MF s'ouvre dans Creality Print, pièces déjà posées et réglages déjà faits, pour une **Creality K1C** avec une buse de 0,4 mm.

<table>
<tr>
<td width="33%" align="center" valign="top"><a href="plateaux/1_chassis-arriere.3mf?raw=true"><img src="../docs/img/vignettes/plateau-1.webp" alt="Châssis arrière" width="100%"></a><br><b>1. Châssis arrière</b><br><sub>Noir, 4 h 11, 33 g</sub></td>
<td width="33%" align="center" valign="top"><a href="plateaux/2_chassis-avant-et-voie-deviee.3mf?raw=true"><img src="../docs/img/vignettes/plateau-2.webp" alt="Châssis avant et voie déviée" width="100%"></a><br><b>2. Châssis avant et voie déviée</b><br><sub>Noir, 4 h 39, 37 g</sub></td>
<td width="33%" align="center" valign="top"><a href="plateaux/3_table-mobile.3mf?raw=true"><img src="../docs/img/vignettes/plateau-3.webp" alt="Table mobile" width="100%"></a><br><b>3. Table mobile</b><br><sub>Noir, 3 h 09, 32 g</sub></td>
</tr>
<tr>
<td width="33%" align="center" valign="top"><a href="plateaux/4_support-capteur-petites-pieces.3mf?raw=true"><img src="../docs/img/vignettes/plateau-4.webp" alt="Support, capteur, petites pièces" width="100%"></a><br><b>4. Support, capteur, petites pièces</b><br><sub>Noir, 2 h 46, 21 g</sub></td>
<td width="33%" align="center" valign="top"><a href="plateaux/5_socle.3mf?raw=true"><img src="../docs/img/vignettes/plateau-5.webp" alt="Socle" width="100%"></a><br><b>5. Socle</b><br><sub>Noir, 4 h 49, 43 g</sub></td>
<td width="33%" align="center" valign="top"><a href="plateaux/6_passerelle.3mf?raw=true"><img src="../docs/img/vignettes/plateau-6.webp" alt="Passerelle" width="100%"></a><br><b>6. Passerelle</b><br><sub>Noir, 1 h 19, 7 g</sub></td>
</tr>
<tr>
<td width="33%" align="center" valign="top"><a href="plateaux/7_boitier.3mf?raw=true"><img src="../docs/img/vignettes/plateau-7.webp" alt="Boîtier de la carte" width="100%"></a><br><b>7. Boîtier de la carte</b><br><sub>Noir, 2 h 45, 28 g, sans aucun support</sub></td>
<td width="33%" align="center" valign="top"><a href="plateaux/8_rails-option.3mf?raw=true"><img src="../docs/img/vignettes/plateau-8.webp" alt="Rails, en option" width="100%"></a><br><b>8. Rails, en option</b><br><sub><b>Blanc</b>, 0 h 28, 5 g</sub></td>
</tr>
</table>

Les sept premiers plateaux demandent environ **23 h 40** et **200 g** de PLA noir, supports compris. Ce sont les estimations du logiciel.

**Commencer par le plateau 4.** Il est court, et montre si les vis et le capteur s'ajustent bien avant de lancer les grandes pièces.

**Les rails sont en option.** Le kit est livré avec un rail souple, qui se clipse dans les mêmes gorges. Le plateau 8 sert à en refaire un. Dans les deux cas, le rail s'arrête net aux deux bouts de la table, sinon elle ne glisse pas.

**Les réglages, si l'on prépare soi-même les pièces** : couches de 0,12 mm, 3 parois, tracé Arachne, remplissage gyroïde à 25 %, et 60 mm/s sur les faces visibles. Les petites pièces qui forcent ont 4 parois et sont pleines. Les supports sont en arbre et se détachent par l'extérieur ; le boîtier et les rails n'en ont pas. Vérifier le type de plaque avant de lancer : il dépend de la machine.

## La visserie

**30 vis et 15 goupilles.** Chaque trou a été compté et contrôlé avec sa vis : elle passe librement dans la première pièce, mord dans la seconde, et ne touche pas le fond.

<table>
<tr>
<td width="33%" align="center" valign="top"><a href="../docs/img/3d/vis-m2x4.jpg?raw=true"><img src="../docs/img/web/3d/vis-m2x4.webp" alt="8 vis M2 × 4" width="100%"></a><br><b>8 vis M2 × 4</b><br><sub>4 tiennent les équerres au châssis, 4 tiennent la passerelle, par-dessous.</sub></td>
<td width="33%" align="center" valign="top"><a href="../docs/img/3d/vis-m2x5.jpg?raw=true"><img src="../docs/img/web/3d/vis-m2x5.webp" alt="16 vis M2 × 5" width="100%"></a><br><b>16 vis M2 × 5</b><br><sub>6 pour le support sous le châssis, 4 pour le bac, 4 pour les butées, 2 pour la fourche du vérin.</sub></td>
<td width="33%" align="center" valign="top"><a href="../docs/img/3d/vis-m2x6.jpg?raw=true"><img src="../docs/img/web/3d/vis-m2x6.webp" alt="2 vis M2 × 6 à tête fraisée" width="100%"></a><br><b>2 vis M2 × 6 à tête fraisée</b><br><sub>Le couvercle du capteur. Tête de 3,8 mm au plus.</sub></td>
</tr>
<tr>
<td width="33%" align="center" valign="top"><a href="../docs/img/3d/vis-m3x8.jpg?raw=true"><img src="../docs/img/web/3d/vis-m3x8.webp" alt="4 vis M3 × 8" width="100%"></a><br><b>4 vis M3 × 8</b><br><sub>Elles traversent le capot et la carte, et se vissent dans le support. Sans le capot : M3 × 6.</sub></td>
<td width="33%" align="center" valign="top"><a href="../docs/img/3d/vis-goupille.jpg?raw=true"><img src="../docs/img/web/3d/vis-goupille.webp" alt="15 goupilles" width="100%"></a><br><b>15 goupilles</b><br><sub>Des bouts de filament de 1,75 mm, longs de 6 à 7 mm. Ils alignent les moitiés à coller.</sub></td>
</tr>
</table>

Les trous sont lisses : la vis creuse son filet dans le plastique. Visser droit et sans forcer, et s'arrêter dès que la tête touche. Il faut aussi de la **colle cyanoacrylate** pour les moitiés.

Ce dossier ne contient ni les pieds du kit, ni leurs vis, ni le vérin.

## La table mobile : ce qui se colle, ce qui glisse

<table>
<tr>
<td width="50%" align="center" valign="top"><a href="../docs/img/3d/montage-2.jpg?raw=true"><img src="../docs/img/web/3d/montage-2.webp" alt="On colle la table" width="100%"></a><br><b>On colle la table</b><br><sub>Les deux moitiés de chaque voie, alignées par leurs goupilles, puis les deux voies sur leurs deux poutres. Elle devient un seul bloc.</sub></td>
<td width="50%" align="center" valign="top"><a href="../docs/img/3d/montage-3.jpg?raw=true"><img src="../docs/img/web/3d/montage-3.webp" alt="On ne colle pas la table au châssis" width="100%"></a><br><b>On ne colle pas la table au châssis</b><br><sub>Ce bloc glisse dans le châssis, poussé par le vérin. Quatre butées vissées l'arrêtent.</sub></td>
</tr>
</table>

Les voies sont coupées en deux dans la longueur pour que leurs faces visibles s'impriment proprement. La version d'un seul tenant est dans `entier/` : rien à coller, mais des supports à retirer et des faces moins nettes.

## Le montage

<p align="center"><a href="../docs/anim/montage-4k.mp4?raw=true"><picture><source type="image/avif" srcset="../docs/anim/montage.avif"><img src="../docs/anim/montage/pieds.webp" alt="Le module se monte pièce par pièce, du châssis nu au module sur ses pieds" width="100%"></picture></a></p>
<p align="center"><em>Figure 2. Le montage complet, pièce par pièce. Chaque pièce arrive en clair et fonce une fois posée.</em></p>

<table>
<tr>
<td width="50%" align="center" valign="top"><a href="../docs/anim/montage/chassis.avif?raw=true"><picture><source type="image/avif" srcset="../docs/anim/montage/chassis.avif"><img src="../docs/anim/montage/chassis.webp" alt="Coller le châssis" width="100%"></picture></a><br><b>1. Coller le châssis</b><br><sub>Les deux grandes moitiés, puis la voie déviée. Les goupilles orange les alignent. D'abord sans colle : si tout tombe en face, coller.</sub></td>
<td width="50%" align="center" valign="top"><a href="../docs/anim/montage/table.avif?raw=true"><picture><source type="image/avif" srcset="../docs/anim/montage/table.avif"><img src="../docs/anim/montage/table.webp" alt="Coller la table" width="100%"></picture></a><br><b>2. Coller la table</b><br><sub>Les moitiés entre elles, puis les deux voies sur les deux poutres. Laisser sécher à plat.</sub></td>
</tr>
<tr>
<td width="50%" align="center" valign="top"><a href="../docs/anim/montage/butees.avif?raw=true"><picture><source type="image/avif" srcset="../docs/anim/montage/butees.avif"><img src="../docs/anim/montage/butees.webp" alt="Glisser la table, visser les butées" width="100%"></picture></a><br><b>3. Glisser la table, visser les butées</b><br><sub><b>Les butées arrêtent la table.</b> Sans elles, elle irait trop loin et sortirait de ses glissières. Une M2 × 5 tient chacune, et se retire si l'on veut ressortir la table. Course à mesurer : <b>30,00 mm</b>.</sub></td>
<td width="50%" align="center" valign="top"><a href="../docs/anim/montage/capteur.avif?raw=true"><picture><source type="image/avif" srcset="../docs/anim/montage/capteur.avif"><img src="../docs/anim/montage/capteur.webp" alt="Loger le capteur" width="100%"></picture></a><br><b>4. Loger le capteur</b><br><sub>Il se pose dans le fond de la voie, ses fils sortent à l'arrière. Deux M2 × 6 à tête fraisée tiennent le couvercle.</sub></td>
</tr>
<tr>
<td width="50%" align="center" valign="top"><a href="../docs/anim/montage/carte.avif?raw=true"><picture><source type="image/avif" srcset="../docs/anim/montage/carte.avif"><img src="../docs/anim/montage/carte.webp" alt="Habiller la carte, sur l'établi" width="100%"></picture></a><br><b>5. Habiller la carte, sur l'établi</b><br><sub>La carte sur son support, le capot dessus, quatre M3 × 8. Puis les accus et le bac, avec quatre M2 × 5.</sub></td>
<td width="50%" align="center" valign="top"><a href="../docs/anim/montage/support.avif?raw=true"><picture><source type="image/avif" srcset="../docs/anim/montage/support.avif"><img src="../docs/anim/montage/support.webp" alt="Visser le bloc sous le châssis" width="100%"></picture></a><br><b>6. Visser le bloc sous le châssis</b><br><sub>Serrer d'abord les fils dans les borniers verts : une partie de leurs vis passe ensuite sous le châssis. Puis six M2 × 5, par-dessous. Les vis de la carte ne sont plus accessibles après.</sub></td>
</tr>
<tr>
<td width="50%" align="center" valign="top"><a href="../docs/anim/montage/verin.avif?raw=true"><picture><source type="image/avif" srcset="../docs/anim/montage/verin.avif"><img src="../docs/anim/montage/verin.webp" alt="Poser le vérin et sa fourche" width="100%"></picture></a><br><b>7. Poser le vérin et sa fourche</b><br><sub>Le vérin se clipse, sans vis. La fourche le relie à la table, avec deux M2 × 5 : c'est elle qui la pousse.</sub></td>
<td width="50%" align="center" valign="top"><a href="../docs/anim/montage/passerelle.avif?raw=true"><picture><source type="image/avif" srcset="../docs/anim/montage/passerelle.avif"><img src="../docs/anim/montage/passerelle.webp" alt="Poser la passerelle" width="100%"></picture></a><br><b>8. Poser la passerelle</b><br><sub>Les deux équerres sur le châssis, la passerelle dessus : huit M2 × 4, cachées dessous. Le garde-corps se colle.</sub></td>
</tr>
<tr>
<td width="50%" align="center" valign="top"><a href="../docs/anim/montage/rails.avif?raw=true"><picture><source type="image/avif" srcset="../docs/anim/montage/rails.avif"><img src="../docs/anim/montage/rails.webp" alt="Clipser les rails" width="100%"></picture></a><br><b>9. Clipser les rails</b><br><sub>Le rail souple du kit, ou les rails du plateau 8. Il s'arrête net aux deux bouts de la table.</sub></td>
<td width="50%" align="center" valign="top"><a href="../docs/anim/montage/pieds.avif?raw=true"><picture><source type="image/avif" srcset="../docs/anim/montage/pieds.avif"><img src="../docs/anim/montage/pieds.webp" alt="Poser le module sur ses pieds" width="100%"></picture></a><br><b>10. Poser le module sur ses pieds</b><br><sub>Les pieds et leurs vis viennent du kit. La table va et vient librement : le montage est fini.</sub></td>
</tr>
</table>

**Course trop courte** : limer très légèrement le bout des poutres de la table. **Trop longue** : coller une cale fine sur une butée.

## Le boîtier de la carte

<p align="center"><a href="../docs/img/3d/boitier.jpg?raw=true"><img src="../docs/img/web/3d/boitier.webp" alt="La carte entre son capot et son bac" width="100%"></a></p>
<p align="center"><em>Figure 3. Le capot et le bac autour de la carte. Les voyants, l'interrupteur et le bouton restent accessibles.</em></p>

- **Il est ouvert exprès.** La carte chauffe un peu, et elle ralentit sa charge au-dessus de 33 °C. Une boîte fermée garderait cette chaleur. L'air entre par les côtés et sort par les fentes du dessus.
- **Le Wi-Fi.** L'antenne dépasse du capot, et le plastique ordinaire laisse passer les ondes. **Ne pas utiliser de filament chargé en carbone ou en métal**, qui peut les bloquer. La portée n'a pas été mesurée avec le boîtier.
- **La prise USB-C** reste accessible par l'arrière, comme les borniers. Une fiche jusqu'à 9,5 mm d'épaisseur passe.
- **Les accus** se changent en retirant le bac : quatre vis, par-dessous, module retourné et interrupteur sur `OFF`.
- **Le capot et le bac sont facultatifs.** Le support seul suffit à tenir la carte.

## La signature

<p align="center"><a href="../docs/img/3d/signature.jpg?raw=true"><img src="../docs/img/web/3d/signature.webp" alt="Le symbole MicroCoaster en relief sur le socle" width="100%"></a></p>
<p align="center"><em>Figure 4. Le symbole sur le disque du socle, comme sur les autres modèles.</em></p>

Le nom MicroCoaster est aussi gravé sur le capot et sur le bac.

## Le capteur

Le logement est fait pour le **DRV5033AJQLPG** de Texas Instruments, un capteur à effet Hall à trois pattes. Il fonctionne dès 2,5 V, sa sortie est à drain ouvert, et il réagit aux deux pôles d'un aimant. La version `FA` est plus sensible : trop près, elle risque de compter deux fois le même passage.

<table>
<tr>
<td width="50%" align="center" valign="top"><a href="../docs/img/3d/capteur-1.jpg?raw=true"><img src="../docs/img/web/3d/capteur-1.webp" alt="Le capteur dans son creux, face marquée vers le haut. Les fils sortent par l'arrière de la voie." width="100%"></a><br><sub><b>1.</b> Le capteur dans son creux, face marquée vers le haut. Les fils sortent par l'arrière de la voie.</sub></td>
<td width="50%" align="center" valign="top"><a href="../docs/img/3d/capteur-2.jpg?raw=true"><img src="../docs/img/web/3d/capteur-2.webp" alt="Le couvercle se pose dessus. Il a la forme du fond de la voie." width="100%"></a><br><sub><b>2.</b> Le couvercle se pose dessus. Il a la forme du fond de la voie.</sub></td>
</tr>
<tr>
<td width="50%" align="center" valign="top"><a href="../docs/img/3d/capteur-3.jpg?raw=true"><img src="../docs/img/web/3d/capteur-3.webp" alt="Deux vis M2 × 6 à tête fraisée le tiennent." width="100%"></a><br><sub><b>3.</b> Deux vis M2 × 6 à tête fraisée le tiennent.</sub></td>
<td width="50%" align="center" valign="top"><a href="../docs/img/3d/capteur-4.jpg?raw=true"><img src="../docs/img/web/3d/capteur-4.webp" alt="Rien ne dépasse. L'aimant se détecte à travers le plastique." width="100%"></a><br><sub><b>4.</b> Rien ne dépasse. L'aimant se détecte à travers le plastique.</sub></td>
</tr>
</table>

1. Passer les trois fils par la fente à l'arrière de la voie. Ils font 1,2 mm de diamètre au plus.
2. Couper les pattes à 5 mm environ, souder les fils, isoler chaque soudure. Souder un condensateur de 100 nF entre les pattes 1 et 2.
3. Poser le capteur, puis le couvercle, et visser sans forcer.

**Les fils vont sur le bornier `SENSOR 1`**, face marquée devant soi et pattes en bas, de gauche à droite : patte 1, rouge, sur `3V` ; patte 2, noir, sur `G` ; patte 3, jaune, sur `S`.

**L'aimant** : un disque néodyme de 8 × 3 mm, collé à plat au milieu, sous le train, à une distance de 3 à 6 mm de la nervure centrale de la voie. Le calcul donne alors une détection sûre jusqu'à 0,5 m/s environ. Pour un train plus rapide, il faut un aimant plus long : le programme ignore un passage de moins de 20 ms.

<a href="../docs/mise-en-service.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../docs/img/boutons/mise-en-service-dark.svg"><img src="../docs/img/boutons/mise-en-service.svg" alt="Mise en service de la carte" height="40"></picture></a>&nbsp; <a href="../hardware/manuel/Manuel_SwitchTrack_v1.0.pdf"><picture><source media="(prefers-color-scheme: dark)" srcset="../docs/img/boutons/manuel-dark.svg"><img src="../docs/img/boutons/manuel.svg" alt="Manuel (PDF)" height="40"></picture></a>

## Les pièces une par une

Le dossier `pieces/` contient les 34 pièces en STL, chacune posée dans le sens où elle s'imprime. Un clic sur un fichier l'affiche en 3D sur GitHub. Le dossier `entier/` contient les pièces d'un seul tenant, à leur place dans le module, pour une grande machine, un service d'impression ou une retouche.

<a href="pieces/"><picture><source media="(prefers-color-scheme: dark)" srcset="../docs/img/boutons/pieces-stl-dark.svg"><img src="../docs/img/boutons/pieces-stl.svg" alt="Pièces séparées (STL)" height="40"></picture></a>&nbsp; <a href="entier/"><picture><source media="(prefers-color-scheme: dark)" srcset="../docs/img/boutons/pieces-entieres-dark.svg"><img src="../docs/img/boutons/pieces-entieres.svg" alt="Pièces entières (STL)" height="40"></picture></a>

## Licence

Ce dossier suit la licence du dépôt, et non celle de la carte.

<a href="../LICENCE"><picture><source media="(prefers-color-scheme: dark)" srcset="../docs/img/boutons/licence-depot-dark.svg"><img src="../docs/img/boutons/licence-depot.svg" alt="Licence du dépôt" height="40"></picture></a>

<p align="center"><a href="#haut"><picture><source media="(prefers-color-scheme: dark)" srcset="../docs/img/boutons/haut-dark.svg"><img src="../docs/img/boutons/haut.svg" alt="Haut de page" height="40"></picture></a></p>
