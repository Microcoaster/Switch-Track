<div id="haut"></div>

# Les outils des images

<a href="../../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../img/boutons/projet-dark.svg"><img src="../img/boutons/projet.svg" alt="Page du projet" height="40"></picture></a>

Tout ce qui fabrique les images du dépôt. Aucune n'est dessinée à la main : quand la maquette, la carte ou une page change, une commande les refait.

```sh
python docs/tools/tout.py
```

| Pour | Commande |
|---|---|
| Voir les familles d'images et leur durée | `python docs/tools/tout.py --liste` |
| Une ou plusieurs familles | `python docs/tools/tout.py schemas ecrans` |
| Tout, sauf les animations | `python docs/tools/tout.py --sauf animations` |
| Contrôler ce qui est installé, sans rien écrire | `python docs/tools/tout.py --a-blanc` |

Regarder les images avant de les publier : un script qui se termine bien peut donner une image mal cadrée.

## Ce qu'il faut

- **Python 3.10** ou plus, avec `pip install pillow numpy pygerber pymupdf fonttools brotli`. `numpy` sert aux animations et aux fonds des schémas, `pygerber` à lire les fichiers Gerber, `pymupdf` aux documents PDF et aux noms de l'animation des couches, `fonttools` et `brotli` aux lettres des schémas.
- **Node.js 22.19** ou plus, et les modules du serveur : `npm ci --ignore-scripts` dans `tools/banc`.
- **ffmpeg**, avec `libaom`, `libwebp` et `libx265`, pour les animations.
- **Edge ou Chrome**. Les images 3D demandent une carte graphique ; sans elle, elles prennent bien plus longtemps. `CHROME` donne le chemin du programme s'il n'est pas à sa place habituelle.

Rien n'est envoyé ni téléchargé. Les scripts ouvrent des serveurs locaux sur les ports 8420 à 8499 et les referment. Un banc ouvert sur 8080 et 1883 n'est pas dérangé.

## Les familles

Les durées sont celles d'un PC avec carte graphique.

| Famille | Script | Ce qu'il écrit | Durée |
|---|---|---|---|
| `fonds` | `schemas/sources/refaire.py` | La carte ouverte et la carte à plat, dans `schemas/sources/`. Elles servent aux schémas. | 1 min |
| `schemas` | `schemas/tout.py` | Les douze schémas, dans `docs/img/schemas/` et `docs/en/img/schemas/`. | 2 min |
| `boutons` | `boutons.py`, `pastilles.py` | Les boutons des pages, dans `docs/img/boutons/` et `docs/en/img/boutons/`, et les pastilles des LED, dans `docs/img/led/`. | 5 s |
| `module` | `scene3d/images.py` | Dix vues du module et vingt-trois des pièces à imprimer, dans `docs/img/3d/`. | 2 min |
| `carte` | `atelier/photos.py` | Les cinq images de la carte seule, `carte-*` et `commandes`, dans `docs/img/3d/`. | 1 min |
| `pupitre` | `scene3d/images.py pupitre` | Les images fixes de `tools/pupitre/images/`. | 1 min |
| `poste` | `scene3d/images.py poste` | L'aiguillage vu de dessus, 201 vues, et trois images fixes, dans `tools/poste/images/`. | 1 min |
| `ecrans` | `captures.py` | Les écrans de l'application, dans `docs/img/interface/`. | 2 min |
| `apercus` | `apercus.py`, `vignettes.py` | Les copies légères affichées par la page d'accueil, dans `docs/img/web/`, et les images à cliquer de ses documents, dans `docs/img/vignettes/` ; de même dans `docs/en/`. À relancer quand une image ou un PDF change. | 40 s |
| `vue3d` | `atelier/vue3d.py` | `hardware/vue3d/SwitchTrack_3D.html`, un seul fichier. | 1 min |
| `animations` | `scene3d/monter.py`, `scene3d/couches.py film` | Les cinq animations, dans `docs/anim/` et `docs/en/anim/`. Celle du montage donne aussi une boucle par étape. | 1 h 30 |
| `documents` | `hardware/manuel/source/construire.py` | Le manuel, la fiche de mise en service et le schéma complété, en PDF. Ils reprennent les images de `docs/`. | 1 à 2 min |

<a href="schemas/README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../img/boutons/outils-schemas-dark.svg"><img src="../img/boutons/outils-schemas.svg" alt="Outils des schémas" height="40"></picture></a>&nbsp; <a href="scene3d/README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../img/boutons/outils-3d-dark.svg"><img src="../img/boutons/outils-3d.svg" alt="Outils de la 3D" height="40"></picture></a>&nbsp; <a href="../../hardware/manuel/README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../img/boutons/refaire-documents-dark.svg"><img src="../img/boutons/refaire-documents.svg" alt="Refaire les documents" height="40"></picture></a>

Chaque script accepte des noms, pour ne refaire qu'une image, et `--sortie`, pour l'écrire ailleurs. Son mode d'emploi est en tête du fichier.

```sh
python docs/tools/schemas/tout.py energie charge
python docs/tools/scene3d/images.py module verin
python docs/tools/atelier/photos.py carte-detail
python docs/tools/captures.py boitier circuit
python docs/tools/scene3d/monter.py bascule --brouillon --sortie essais/
```

## Quoi refaire, et quand

| Ce qui a changé | À relancer |
|---|---|
| Les pages web (`tools/poste`, `tools/pupitre`, `tools/banc`) | `ecrans` |
| La maquette (`tools/pupitre/maquette.js`, `geometrie.js`) | `node --import ./docs/tools/scene3d/trois.mjs docs/tools/scene3d/verifier.mjs`, puis `module`, `schemas`, `pupitre`, `poste`, `ecrans`, `animations` et `documents` |
| La carte (`hardware/fabrication`) | Son modèle 3D d'abord, `scene3d/modeles/carte.*`, puis tout |
| Une valeur écrite dans un schéma | `schemas` |
| Le libellé d'un bouton, ou un bouton en plus | `boutons`, puis `python docs/tools/boutons.py --poser` |

## Où sont les choses

| Dossier | Rôle |
|---|---|
| `scene3d/` | Le studio 3D : le module, le circuit, le train, les animations. Les modèles sont dans `scene3d/modeles/`. |
| `atelier/` | La carte seule, et sa vue 3D à ouvrir dans un navigateur. |
| `schemas/` | Le moteur des schémas, et un fichier par schéma. |
| `captures.py` | Les écrans, avec des modules simulés. |
| `boutons.py` | Les boutons des pages : leur liste, leur dessin, leur pose. |
| `html/` | Le cuivre tiré des Gerber, gardé pour aller plus vite. Ignoré par git, refait au besoin. |

## Les boutons des pages

Rien ne se clique en texte bleu : tout ce qui se clique est une image. Un bouton est décrit une seule fois, dans la liste `BOUTONS` de `boutons.py` : son nom, ses deux libellés et son genre. Il n'a ni flèche ni pictogramme : il se reconnaît à sa forme, et son libellé dit ce que fait le clic. Il sort en vectoriel, clair et sombre, en français et en anglais.

| Genre | Pour |
|---|---|
| `plein` | la langue de la page, et le document à ouvrir en premier |
| `contour` | tout le reste : documents, dossiers, pages, sections |
| `numero` | une partie d'une fiche ou d'un rapport |

Pour poser un bouton, écrire `{{manuel hardware/manuel/Manuel_SwitchTrack_v1.0.pdf}}` à sa place dans la page, puis lancer :

```sh
python docs/tools/boutons.py --poser README.md   # le HTML complet remplace la marque
python docs/tools/boutons.py --controle          # aucun lien en texte, aucun bouton manquant
```

Un bouton va sous le paragraphe ou la figure qui en parle, seul sur sa ligne ou avec d'autres, jamais au milieu d'une phrase ni dans un tableau : GitHub l'y réduit jusqu'à l'illisible sur un téléphone. Seuls les numéros y tiennent. Un renvoi à une autre partie de la page s'écrit en gras, sans lien. Une adresse s'écrit en `code`, sinon GitHub la colore. Aucun bouton ne dépasse 330 pixels de large, pour tenir sur un téléphone.

## La règle des images

Pas de texte explicatif dans une image : il va dans la légende, sous elle. Un schéma ne porte que des noms et des valeurs courtes, dans le style commun de `schemas/style.py`. Le fond est neutre pour les vues 3D, transparent pour les schémas, avec une version claire et une version sombre.

Un schéma est livré en vectoriel, et en image de 4400 pixels de large. Une vue 3D ou une capture fait au moins 3840 pixels de large, en JPEG de qualité 97 ou en PNG. Une animation est rendue en 4K, à 60 images par seconde.

<a href="../../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../img/boutons/projet-dark.svg"><img src="../img/boutons/projet.svg" alt="Page du projet" height="40"></picture></a>&nbsp; <a href="#haut"><picture><source media="(prefers-color-scheme: dark)" srcset="../img/boutons/haut-dark.svg"><img src="../img/boutons/haut.svg" alt="Haut de page" height="40"></picture></a>
