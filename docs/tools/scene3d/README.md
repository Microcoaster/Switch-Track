<div id="haut"></div>

# La scène 3D

<a href="../../../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../../img/boutons/projet-dark.svg"><img src="../../img/boutons/projet.svg" alt="Page du projet" height="40"></picture></a>&nbsp; <a href="../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../../img/boutons/outils-dark.svg"><img src="../../img/boutons/outils.svg" alt="Outils des images" height="40"></picture></a>

Toutes les images et animations 3D du dépôt viennent d'ici. La maquette est construite par `tools/pupitre/maquette.js`, le même fichier que celui du pupitre : une correction s'y fait une seule fois.

```
cd tools/banc && npm ci --ignore-scripts && cd ../..
python docs/tools/scene3d/rendre.py --liste
python docs/tools/scene3d/rendre.py --vue module --largeur 2560 --sortie module.png
python docs/tools/scene3d/rendre.py --vue module cablage --largeur 2560 --sortie dossier/
python docs/tools/scene3d/rendre.py --film cycle --images 200 --largeur 1600 --sortie dossier/
python docs/tools/scene3d/rendre.py --film cycle --instant 4.8 --sortie essai.png
```

Il faut Python avec Pillow, et Edge ou Chrome. Le rendu passe par un serveur local, sur un port libre entre 8460 et 8499 (8420 à 8429 pour `couches.py`), fermé à la fin.

## Refaire les images du dépôt

```
python docs/tools/scene3d/images.py               les 33 images de docs/img/3d, 3840 pixels de large
python docs/tools/scene3d/images.py module circuit  seulement celles-là
python docs/tools/scene3d/images.py pupitre       les quatre images de tools/pupitre/images
python docs/tools/scene3d/images.py poste         les 204 images de tools/poste/images
```

Chaque image de `docs/img/3d` est la vue du même nom dans `vues.json`. Celles de la carte seule (`carte-dessus`, `carte-dessous`, `carte-prises`, `carte-detail`, `commandes`) viennent de `docs/tools/atelier/photos.py`. À relancer après une retouche de la maquette.

## Une vue

Une ligne de `vues.json`. Les longueurs sont en millimètres, les angles en degrés, z vers le haut.

| Réglage | Sens |
| --- | --- |
| `decor` | `module` seul, ou `circuit` entier avec le spike. |
| `orbite` | `[tour, hauteur, distance]` autour de `cible`. Ou `position`, `[x, y, z]`. |
| `cible` | Le point regardé. |
| `focale` | De 35 à 50 mm. |
| `format` | `16:9`, `3:2` ou `21:9`. |
| `table` | De 0 (LEFT) à 1 (RIGHT). |
| `train` | `{"voie": "directe" ou "deviee", "x": …}`, ou rien. Sur la voie directe, le train monte dans le spike quand x descend sous -110. |
| `cache` | Les pièces à cacher. Les boulons d'un pied, les vis du support et celles de la passerelle suivent leur pièce. |
| `ecarte` | Les pièces à éloigner : `{"carte": [0, 0, -60]}`. |
| `seulement` | Les pièces à montrer, toutes les autres étant cachées. Charge aussi celles de `impression-3d/` : voir `impression.js`. |
| `voyants`, `brille` | Les LED allumées, et leur éclat `[force, halo, taille]`. Sans `voyants`, la carte est hors tension : tout est éteint et l'interrupteur est sur OFF. |
| `lumiere`, `reflets`, `cle` | `[lampe, ciel]`, reflets de 0 à 1, direction de la lampe. |
| `ombre`, `ombre_centre`, `mat`, `decentre`, `passes` | Réglages fins, voir `studio.js`. |

Les pièces : `chassis`, `passerelle`, `pieds_droite`, `pieds_gauche`, `socle`, `table`, `tige`, `verin`, `vis`, `boulons_gauche`, `boulons_droite`, `vis_table`, `voies_fixes`, `carte`, `support`, `vis_carte`, `vis_support`, `vis_passerelle`, `fils_verin`, `fils_detecteur`, `detecteur`.

`--vues autre.json` ajoute d'autres vues ; `--avec '{"table": 1}'` change un réglage le temps d'un essai. La caméra ne passe jamais sous le sol.

## Un film

`cycle` (13,2 s, le train traverse, monte dans le spike et revient), `bascule` (4,2 s, la table), `carte` (6 s, la carte seule, un tour complet). Ils sont décrits dans `films.js`. L'image ne dépend que de l'instant demandé, jamais de l'horloge.

`monter.py` en fait les animations de `docs/anim` :

```
python docs/tools/scene3d/monter.py tout                                les quatre (environ une heure et quart)
python docs/tools/scene3d/monter.py bascule --brouillon --sortie dossier/
```

Le quatrième, `montage`, assemble les pièces de `impression-3d/` une par une. Les étapes, les trajets et la caméra sont dans `montage.js`. Il est rendu à 30 images par seconde et 240 passes, et donne `montage.avif`, `montage-4k.mp4`, et dans `docs/anim/montage` une boucle de 960 pixels et une image fixe par étape.

Pour les trois autres, chaque image est rendue en 3840 × 2560, moyenne de 400 passes. Un film donne trois fichiers, comme la carte ouverte plus bas :

| Fichier | Définition | Pour |
| --- | --- | --- |
| `<film>.avif` | 1680 × 1120, 60 images par seconde, 10 bits, couleurs 4:4:4 | le README |
| `<film>.webp` | 1680 × 1120, 30 images par seconde | les navigateurs sans AVIF |
| `<film>-4k.mp4` | 3840 × 2560, 60 images par seconde, H.265 10 bits | à télécharger, d'un clic sur l'image du README |

Images réellement affichées par seconde, dans Edge, image large de 880 : 58 pour `carte`, où tout bouge sans arrêt ; 56 avec quatre cœurs, 55 sur un écran à double densité. Dans `cycle` et `bascule`, 97 % et 91 % des images rendues ont été affichées.

## La carte ouverte

`couches.py` ouvre la carte en étages : composants, vernis et sérigraphie, quatre couches de cuivre, vernis du dessous, supports et accus. Tout se referme ensuite par le chemin inverse, sur la carte finie.

```
python docs/tools/scene3d/couches.py film        les six fichiers du film (environ 25 minutes)
python docs/tools/scene3d/couches.py fixe        le fond du schéma, puis lancer schemas/tout.py couches
python docs/tools/scene3d/couches.py film --brouillon --sortie dossier/
python docs/tools/scene3d/couches.py --instant 4.4 --sortie dossier/
```

`--images dossier/` garde les images du film : une seconde commande avec le même dossier ne refait que les noms et les fichiers.

Il n'y a rien à choisir : le cuivre a la couleur du cuivre, l'isolant celle de la fibre de verre, le vernis est vert et les pastilles sont dorées. Le motif de chaque couche vient des Gerber. L'écart de chaque étage (`ECARTS`), le cadre et le rythme (`REPOS`, `OUVRE`, `TIENT`, `FERME`) se règlent en tête de `couches.py`. Les noms, en français et en anglais, sont dans `../schemas/sources/etages.py` : le schéma et le film disent la même chose.

Le film dure 14,7 s à 60 images par seconde. Chaque image est rendue en 3072 × 3840, moyenne de 400 passes, sans flou de mouvement. Les noms sont posés ensuite, en vectoriel. Les anglais vont dans `docs/en/anim`.

| Fichier | Définition | Pour |
| --- | --- | --- |
| `couches.avif` | 1080 × 1350, 60 images par seconde, 10 bits, couleurs 4:4:4 | le README, affiché à 540 de large |
| `couches.webp` | 1080 × 1350, 30 images par seconde | les navigateurs sans AVIF, par `<picture>` |
| `couches-4k.mp4` | 3072 × 3840, 60 images par seconde, H.265 10 bits | à télécharger, d'un clic sur l'image du README |

Pourquoi le README ne montre pas la 4K : GitHub n'affiche pas de vidéo du dépôt, et un navigateur décode une image animée sans l'aide de la carte graphique. Images réellement affichées par seconde pendant le mouvement, dans Edge, image large de 540 (une animation de contrôle, sans décodage, donne 59,6) :

| Image animée | Images par seconde |
| --- | --- |
| AVIF 1080 × 1350, 10 bits, 4:4:4 (retenue) | 50 à 53 ; 57 sur un écran à double densité ou de téléphone ; 54 avec quatre cœurs |
| la même en 8 bits | 54 à 56, mais de fines lignes horizontales dans le fond |
| AVIF 1440 × 1800, 8 bits | 39 à 44 |
| AVIF 1728 × 2160, 8 bits | 28 |
| AVIF 3072 × 3840, 8 bits | 9 |
| WebP 1728 × 2160, qualité 90 | 7 |
| WebP 1080 × 1350 à 30 images par seconde (secours) | 30 |

Mesures du 30 décembre 2026, sur un seul ordinateur, puissant. Rien n'a été mesuré dans Safari ni sur un vrai téléphone.

## Fichiers

| Fichier | Rôle |
| --- | --- |
| `rendre.py`, `page.html` | La commande, et la page qu'elle ouvre. |
| `images.py` | Refait les images fixes du dépôt, sauf celles de la carte seule (`../atelier/photos.py`). |
| `monter.py` | Refait les animations du dépôt. |
| `couches.py`, `couches.html` | La carte ouverte en étages : le film et le fond du schéma. |
| `studio.js` | Lumière, fond, ombres, caméra. |
| `matieres.js` | Les matières de la carte et les accus. |
| `circuit.js` | Le décor autour du module : il assemble la voie, les supports, le spike et le train. |
| `pieces/voie/` | La voie et ses supports, pièce par pièce. `voie.js` : rail fendu, épine, traverses. `supports.js` : tubes, articulations, colliers, têtes, pieds, et leur assemblage. Le pas des traverses est `PAS_TRAVERSE`. Sous la voie à plat, un chevalet en A monté comme dans la notice du Legacy Kit ; il met les rails 2 mm plus haut que ceux du module, et la voie prend cette hauteur en pente douce avant le premier. |
| `pieces/train/` | Le train, pièce par pièce : `cotes.js` (toutes les cotes), `catalogue.js` (les 24 pièces et leur rôle), `assemblage.js` (qui s'accroche à quoi), `matieres.js`, `outils.js` (le modelage). |
| `train.py`, `train.html`, `vues_train.json` | Le train seul, ou une de ses pièces, dans le même studio. |
| `exporter_train.mjs` | Range les pièces déjà calculées dans `tools/train/pieces.bin`, pour la page du train. |
| `films.js`, `montage.js`, `vues.json` | Les films, celui du montage, et les vues. |
| `modeles/` | `switch.glb` (le module), `carte.json` et `carte.bin` (la carte), refaits par `carte.js` et `carte.py` depuis le projet EasyEDA. `compacter.mjs` refait `switch.glb` depuis l'export de la CAO. |
| `verifier.mjs` | Cherche les pièces qui se traversent ou qui flottent, et compare la carte au fichier de placement. |
| `verifier_voie.mjs` | Fait pareil pour la voie du circuit et ses supports, contrôle leur raccord avec le module et le passage du train. |

Après toute retouche de la maquette (une minute environ) :

```
node --import ./docs/tools/scene3d/trois.mjs docs/tools/scene3d/verifier.mjs
```

Après toute retouche d'une pièce du train ou de la voie :

```
node --import ./docs/tools/scene3d/trois.mjs docs/tools/scene3d/exporter_train.mjs
node --import ./docs/tools/scene3d/trois.mjs docs/tools/scene3d/verifier_train.mjs
node --import ./docs/tools/scene3d/trois.mjs docs/tools/scene3d/verifier_voie.mjs
```

La page du train (le tourner, le faire rouler, l'ouvrir en pièces) se sert depuis la racine du dépôt, une fois `npm ci --ignore-scripts` passé dans `tools/banc` : `python -m http.server 8470 --bind 127.0.0.1`, puis `http://localhost:8470/tools/train/`.

<a href="../../../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../../img/boutons/projet-dark.svg"><img src="../../img/boutons/projet.svg" alt="Page du projet" height="40"></picture></a>&nbsp; <a href="#haut"><picture><source media="(prefers-color-scheme: dark)" srcset="../../img/boutons/haut-dark.svg"><img src="../../img/boutons/haut.svg" alt="Haut de page" height="40"></picture></a>
