# Switch Track v1.0 – fichiers de la carte

Tout ce qu'il faut pour comprendre, faire fabriquer ou modifier la carte de commande d'aiguillage.
Présentation de la carte, schémas animés et vues 3D : le [README du dépôt](../README.md).

*English: everything needed to understand, manufacture or modify the track switch control board. Animated overview, board tour and 3D view at the address above. The manual exists in English; the design report and the test sheet are in French.*

| Fichier | Contenu |
|---|---|
| [Manuel_SwitchTrack_v1.0.pdf](Manuel_SwitchTrack_v1.0.pdf) | Manuel technique, 25 pages |
| [Manual_SwitchTrack_v1.0_EN.pdf](Manual_SwitchTrack_v1.0_EN.pdf) | Technical manual, 25 pages |
| [schema/](schema/) | Schéma électrique en PDF et en images (2 pages) |
| [fabrication_v1/](fabrication_v1/) | Gerber, nomenclature (BOM), placement (CPL), liste des liaisons, plans d'assemblage |
| [easyeda/](easyeda/) | Projet EasyEDA Pro : schéma et circuit |
| [tests/](tests/) | Programme de test de la carte, pour la mise en service |
| [RAPPORT_SwitchTrack_v1.0.md](RAPPORT_SwitchTrack_v1.0.md) | Rapport de conception : ce qui a été trouvé, corrigé, vérifié |
| [FICHE_TESTS_SwitchTrack_v1.0.md](FICHE_TESTS_SwitchTrack_v1.0.md) | Procédure de réception, pas à pas |

## À savoir avant de s'en servir

- **Aucune carte n'a encore été fabriquée.** Le schéma et le circuit ont été contrôlés et relus, pas essayés. Suivre la fiche de tests à la première mise sous tension.
- La carte contient **deux accus au lithium**. Sans logiciel qui surveille chaque accu, elle ne les charge pas : c'est voulu.
- **Le firmware de cette carte n'est pas encore écrit.** L'ancien programme (v2.0.0), fait pour le montage précédent (pont DRV8871, GPIO 21, 22, 2 et 4), a été retiré du dépôt : il ne doit pas être téléversé sur cette carte, où IO2 est l'une des deux autorisations de charge. Seul le [programme de test](tests/) lui est destiné. Les exigences du futur firmware sont dans le manuel, section 11.

## Licence

Les fichiers de ce dossier `hardware/` sont du matériel libre, sous licence **CERN-OHL-S v2** (texte dans [LICENSE](LICENSE)).
Cette licence ne couvre que ce dossier : le logiciel du dépôt garde sa propre licence, décrite dans le fichier `LICENCE` à la racine. Le nom et le logo MicroCoaster ne sont pas couverts.
