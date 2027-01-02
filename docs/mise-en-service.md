<div id="haut"></div>

# Mise en service de la carte

<a href="../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/projet-dark.svg"><img src="img/boutons/projet.svg" alt="Page du projet" height="40"></picture></a>&nbsp; <a href="mise-en-service.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/francais-actif-dark.svg"><img src="img/boutons/francais-actif.svg" alt="Français" height="40"></picture></a>&nbsp; <a href="en/commissioning.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/english-dark.svg"><img src="img/boutons/english.svg" alt="English" height="40"></picture></a>

L'ordre à suivre pour la première carte, de la commande au premier mouvement. **Aucune étape n'a encore été faite** : la carte n'a jamais été fabriquée.

> [!CAUTION]
> **Pas d'accus sur une carte qui n'a pas été contrôlée.** Entre les accus et leur premier fusible, une soudure ratée fait un court-circuit que rien n'arrête : il peut mettre le feu. L'ohmmètre d'abord, les accus ensuite.

## Les étapes

1. **Commander la carte.** Les réglages et les remarques à joindre à la commande sont dans le dossier de la carte.

   <a href="../hardware/README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/carte-dark.svg"><img src="img/boutons/carte.svg" alt="Dossier de la carte" height="40"></picture></a>

2. **Contrôler le placement avant de payer.** C'est là que se vérifie le sens de chaque pièce polarisée. Comparer l'image du fabricant avec le tableau « Le sens des pièces » du manuel, section 4.2, puis suivre la liste du rapport. Le plan `PCB_SwitchTrack_v1.0.pdf` ne montre ni la broche 1 ni les polarités : il ne sert pas à ce contrôle.

   <a href="../hardware/RAPPORT_SwitchTrack_v1.0.md#6-contrôles-avant-de-payer-chez-jlcpcb"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/rapport-controles-dark.svg"><img src="img/boutons/rapport-controles.svg" alt="Contrôles avant de payer" height="40"></picture></a>

3. **Contrôler la carte nue, puis la mettre en service**, posée sur une table, avec la fiche de mise en service, à lire ici ou à imprimer. Elle commence à l'ohmmètre, sans rien brancher. Viennent ensuite l'USB, les accus, la charge, et le vérin en dernier. Son programme de test ne fait rien tout seul : il sert à vérifier la carte, pas à la faire marcher.

   <a href="../hardware/FICHE_TESTS_SwitchTrack_v1.0.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/fiche-dark.svg"><img src="img/boutons/fiche.svg" alt="Fiche de mise en service" height="40"></picture></a>&nbsp; <a href="../hardware/manuel/Fiche_mise_en_service_SwitchTrack_v1.0.pdf"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/fiche-pdf-dark.svg"><img src="img/boutons/fiche-pdf.svg" alt="Fiche à imprimer (PDF)" height="40"></picture></a>&nbsp; <a href="../hardware/tests/SwitchTrack_test/SwitchTrack_test.ino"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/programme-test-dark.svg"><img src="img/boutons/programme-test.svg" alt="Programme de test" height="40"></picture></a>

4. **Charger le vrai programme**, `carte-v1`, une fois toute la fiche réussie. D'abord éteindre, retirer les accus et débrancher le vérin, puis téléverser, comme dans **Travailler sur le firmware**.

   <a href="firmware.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/firmware-dark.svg"><img src="img/boutons/firmware.svg" alt="Travailler sur le firmware" height="40"></picture></a>

5. **Commencer les premiers essais du programme**, toujours sur la table, parties 1 à 3 : la carte sans accus ni vérin, sur un adaptateur de 3 A, puis les gardes, puis l'étalonnage, accus remis carte éteinte. Le serveur doit être lancé en mode essais (`npm run start:essais` au lieu de `npm start`) et le module ajouté, comme dans **Lancer l'application web** : les ordres passent par lui.

   <a href="essais-carte-v1.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/essais-carte-dark.svg"><img src="img/boutons/essais-carte.svg" alt="Premiers essais sur la carte" height="40"></picture></a>

6. **Éteindre : USB débranché, interrupteur sur `OFF`.** Retirer les accus, visser la carte sur son support, remettre les accus. Monter alors le support sous la voie, puis câbler le vérin et le détecteur, comme dans **Le mécanisme et le montage**, sur la page du projet. Tout se fait carte éteinte.
7. **Rallumer, voie libre, et finir les premiers essais**, parties 4 à 6 : le vérin, puis une première charge complète, sous surveillance. Dégager la voie avant chaque allumage : la table bouge seule, au plus tôt 15 s après, tant que l'auto-réglage n'est pas fait.

Le détail de chaque étape est dans le manuel.

<a href="../hardware/manuel/Manuel_SwitchTrack_v1.0.pdf"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/manuel-dark.svg"><img src="img/boutons/manuel.svg" alt="Manuel (PDF)" height="40"></picture></a>

## Les pièces autour de la carte

| Pièce | Ce qu'il faut |
|---|---|
| **Support de carte** | Un cadre imprimé, tenu au châssis par trois pattes. Le fichier à imprimer est dans `impression-3d/`, sur le plateau 4. |
| **Vérin** | 6 V, deux fils, course de 30 mm, environ 30 mm/s, fins de course internes, 1,1 A au plus. |
| **Détecteur** | Un contact à lame, ou un capteur à effet Hall à collecteur ouvert qui marche dès 2,7 V. Il met sa sortie à 0 V au passage du train. |
| **Aimant** | Sous le train, à l'aplomb du détecteur. Il doit le faire basculer pendant au moins 20 ms à chaque passage : en dessous, le programme l'ignore. |

<a href="../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/projet-dark.svg"><img src="img/boutons/projet.svg" alt="Page du projet" height="40"></picture></a>&nbsp; <a href="#haut"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/haut-dark.svg"><img src="img/boutons/haut.svg" alt="Haut de page" height="40"></picture></a>
