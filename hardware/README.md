# La carte Switch Track v1.0

Tout ce qu'il faut pour comprendre, faire fabriquer, vérifier ou modifier la carte de commande d'aiguillage : 100 × 60 mm, 4 couches, 189 composants.

*In English: [this page](en/README.md), the [manual](manuel/Manual_SwitchTrack_v1.0_EN.pdf), the [schematic](schema/Schematic_SwitchTrack_v1.0_EN.pdf) and the [commissioning sheet](en/TEST_SHEET_SwitchTrack_v1.0.md). The design report is in French.*

> [!IMPORTANT]
> **Cette carte n'a jamais été fabriquée.** Son schéma et son tracé sont contrôlés par logiciel et relus, pas essayés. Toutes les valeurs de ce dossier sont des valeurs de conception.

## Ce que contient ce dossier

| Pour | Fichier | Contenu |
|---|---|---|
| **Construire et utiliser** | [Manuel_SwitchTrack_v1.0.pdf](manuel/Manuel_SwitchTrack_v1.0.pdf) | Le manuel : monter, câbler, programmer, mettre en service, conduire, dépanner. |
| **Comprendre** | [Schema_SwitchTrack_v1.0.pdf](schema/Schema_SwitchTrack_v1.0.pdf) | Le schéma complété, 9 feuilles A3 : schéma, énergie, brochage, prises, charge, points de test, composants. |
| | [RAPPORT_SwitchTrack_v1.0.md](RAPPORT_SwitchTrack_v1.0.md) | Le rapport de conception : chaque choix, chaque défaut trouvé et sa correction. |
| | [vue3d/](vue3d/) | La carte en 3D, à télécharger et à ouvrir dans un navigateur. |
| **Fabriquer** | [fabrication/](fabrication/) | Les fichiers à envoyer au fabricant, détaillés plus bas. |
| **Vérifier** | [FICHE_TESTS_SwitchTrack_v1.0.md](FICHE_TESTS_SwitchTrack_v1.0.md) | La mise en service d'une carte neuve, pas à pas. [À imprimer](manuel/Fiche_mise_en_service_SwitchTrack_v1.0.pdf). |
| | [tests/](tests/) | Le programme de test, à charger pendant la mise en service. |
| **Modifier** | [easyeda/](easyeda/) | Le projet EasyEDA Pro du Switch Track : schéma et tracé. |
| | [manuel/source/](manuel/source/) | Les sources du manuel et de la fiche. [Comment les refaire](manuel/README.md). |

## Faire fabriquer la carte

Les fichiers sont prêts pour JLCPCB.

| Fichier de `fabrication/` | Ce qu'il contient |
|---|---|
| `Gerber_SwitchTrack_v1.0.zip` | Le circuit imprimé : couches et perçages. |
| `BOM_SwitchTrack_v1.0.csv` | La liste des 189 composants, 87 références, avec leurs numéros LCSC. |
| `CPL_SwitchTrack_v1.0.csv` | La position et le sens de chaque composant. |
| `PCB_SwitchTrack_v1.0.pdf` | Les plans de placement et de perçage, et la nomenclature. Ni broche 1, ni polarités. |
| `Netlist_SwitchTrack_v1.0.net` | La liste des liaisons, pour contrôle. |

1. Déposer le Gerber et choisir : **4 couches**, 1,6 mm, finition **ENIG**. **Couleur du vernis au choix.**
2. Demander l'assemblage **« Standard », sur les deux faces**. L'assemblage « Économique » ne pose pas l'ESP32.
3. Déposer la nomenclature (BOM), puis le fichier de placement (CPL).
4. Mettre **« Confirmer le placement des pièces » sur Oui**, sans validation automatique.
5. Ajouter ces deux remarques :

   ```
   Solder mask bridge is required.
   ESP32 antenna overhangs the board edge on purpose.
   ```

6. Avant de payer, contrôler le sens des pièces sur l'image de placement, avec le tableau de la section 4.2 du [manuel](manuel/Manuel_SwitchTrack_v1.0.pdf) et la [liste du rapport](RAPPORT_SwitchTrack_v1.0.md#6-contrôles-avant-de-payer-chez-jlcpcb).

La bande de vernis la plus fine de la carte fait 0,149 mm. JLCPCB en demande au moins 0,13 mm en noir et en blanc, 0,10 mm dans les autres couleurs : la première remarque demande de les garder. La seconde évite que l'antenne, qui dépasse de 6 mm, soit prise pour une erreur.

Autre chemin, plus court : ouvrir le projet dans EasyEDA Pro et choisir « Commander PCB/SMT chez JLCPCB ». L'éditeur envoie lui-même ces trois fichiers.

Devis relevé le 27 décembre 2026 pour 5 circuits verts, dont 2 assemblés : 283,02 € hors port. Les prix et le stock changent.

Les deux accus 18650 ne sont pas fournis. Il en faut deux du même modèle, **sans protection intégrée**.

## À savoir avant de s'en servir

- **Suivre la fiche de tests à la première mise sous tension.** Elle commence sans accus et sans vérin. Ne jamais relier entre eux les points `B+`, `MID` et `B-` : ils sont branchés aux accus sans fusible.
- **La charge est bloquée par défaut.** La carte ne charge ses accus que si un programme l'autorise par deux commandes à la fois, IO17 et IO2.
- **Deux programmes sont faits pour cette carte, l'un après l'autre.**
  1. Le [programme de test](tests/), pour la première mise sous tension. Il vérifie la carte partie par partie, ne fait rien tout seul, et ne surveille pas la charge dans la durée.
  2. Le vrai programme, `carte-v1`, une fois toute la fiche réussie. Il pilote le vérin, surveille les accus et gère la charge. Il se compile à la racine du dépôt : `python -m platformio run -e carte-v1 -t upload`. **Avant, retirer les accus et débrancher le vérin** : ce programme fait bouger la table tout seul, au plus tôt 15 s après l'allumage, tant que le vérin n'a pas été réglé. Il n'a tourné que sur PC, contre une carte simulée : suivre ses [premiers essais](../docs/essais-carte-v1.md).

> [!CAUTION]
> **Ne jamais mettre sur cette carte le programme de l'ESP32 nu (`-e devkit`).** Il annoncerait des mouvements que le vérin ne fait pas, et ne surveillerait pas les accus. Par le réseau, `carte-v1` le refuse ; par le câble, rien ne l'arrête.

## Licence

Ce dossier est du matériel libre, sous licence **CERN-OHL-S v2** : [LICENSE](LICENSE). Elle ne couvre que `hardware/`. Le reste du dépôt suit le fichier [LICENCE](../LICENCE) de la racine. Le nom et le logo MicroCoaster ne sont pas couverts.
