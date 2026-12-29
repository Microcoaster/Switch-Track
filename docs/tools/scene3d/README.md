# La scène 3D

Toutes les images et animations 3D du dépôt viennent d'ici. La maquette est construite par `tools/pupitre/maquette.js`, le même fichier que celui du pupitre : une correction s'y fait une seule fois.

```
cd tools/banc && npm ci --ignore-scripts && cd ../..
python docs/tools/scene3d/rendre.py --liste
python docs/tools/scene3d/rendre.py --vue module --largeur 2560 --sortie module.png
python docs/tools/scene3d/rendre.py --vue module cablage --largeur 2560 --sortie dossier/
python docs/tools/scene3d/rendre.py --film cycle --images 200 --largeur 1600 --sortie dossier/
python docs/tools/scene3d/rendre.py --film cycle --instant 4.8 --sortie essai.png
```

Il faut Python avec Pillow, et Edge ou Chrome. Le rendu passe par un serveur local, sur un port libre entre 8460 et 8499, fermé à la fin.

## Refaire les images du dépôt

```
python docs/tools/scene3d/images.py               les images de docs/img/3d
python docs/tools/scene3d/images.py module train  seulement celles-là
python docs/tools/scene3d/images.py pupitre       les quatre images de tools/pupitre/images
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
| `train` | `{"voie": "directe" ou "deviee", "x": …}`, ou rien. Sur la voie directe, le train monte dans le spike quand x descend sous -113. |
| `cache` | Les pièces à cacher. Les boulons d'un pied, les vis du support et celles de la passerelle suivent leur pièce. |
| `ecarte` | Les pièces à éloigner : `{"carte": [0, 0, -60]}`. |
| `voyants`, `brille` | Les voyants allumés, et leur éclat `[force, halo, taille]`. Sans `voyants`, la carte est hors tension : tout est éteint et l'interrupteur est sur OFF. |
| `lumiere`, `reflets`, `cle` | `[lampe, ciel]`, reflets de 0 à 1, direction de la lampe. |
| `ombre`, `ombre_centre`, `mat`, `decentre`, `passes` | Réglages fins, voir `studio.js`. |

Les pièces : `chassis`, `passerelle`, `pieds_droite`, `pieds_gauche`, `socle`, `table`, `tige`, `verin`, `vis`, `boulons_gauche`, `boulons_droite`, `vis_table`, `voies_fixes`, `carte`, `support`, `vis_carte`, `vis_support`, `vis_passerelle`, `fils_verin`, `fils_detecteur`, `detecteur`.

`--vues autre.json` ajoute d'autres vues ; `--avec '{"table": 1}'` change un réglage le temps d'un essai. La caméra ne passe jamais sous le sol.

## Un film

`cycle` (13,2 s, le train traverse, monte dans le spike et revient), `bascule` (4,2 s, la table), `carte` (6 s, la carte seule, un tour complet). Ils sont décrits dans `films.js`. L'image ne dépend que de l'instant demandé, jamais de l'horloge.

`monter.py` en fait les animations de `docs/anim` :

```
python docs/tools/scene3d/monter.py tout
```

## La carte ouverte

`couches.py` ouvre la carte en étages : composants, vernis et sérigraphie, quatre couches de cuivre, vernis du dessous, supports et accus. Tout se referme ensuite par le chemin inverse, sur la carte finie.

```
python docs/tools/scene3d/couches.py film                        docs/anim/couches.webp
python docs/tools/scene3d/couches.py fixe                        les fonds du schéma, puis lancer schemas/tout.py couches
python docs/tools/scene3d/couches.py film --brouillon --sortie dossier/
python docs/tools/scene3d/couches.py --instant 4.4 --sortie dossier/
```

`--palette` change les couleurs, pour le film comme pour l'image fixe :

| Palette | Cuivre | Isolant |
| --- | --- | --- |
| `logique`, par défaut | couleur cuivre | beige-vert, comme la fibre de verre |
| `actuelle` | couleur cuivre | vert sombre |
| `teintes` | une teinte par couche ; le schéma la rappelle par une pastille | gris sombre |
| `cuivre-uni` | couleur cuivre | brun |

Le vernis reste vert et les pastilles dorées. La palette par défaut est la ligne `PALETTE` de `couches.py`, où se règlent aussi l'écart de chaque étage (`ETAGES`) et le rythme (`REPOS`, `TRAJET`, `RETARD`, `TIENT`). En mouvement, chaque image est la moyenne de neuf poses : c'est le flou d'un film. La qualité du WebP baisse d'elle-même jusqu'à tenir sous 3,45 Mo.

## Fichiers

| Fichier | Rôle |
| --- | --- |
| `rendre.py`, `page.html` | La commande, et la page qu'elle ouvre. |
| `images.py` | Refait les images fixes du dépôt, sauf celles de la carte seule (`../atelier/photos.py`). |
| `monter.py` | Refait les animations du dépôt. |
| `couches.py`, `couches.html` | La carte ouverte en étages : l'animation et le fond du schéma. |
| `studio.js` | Lumière, fond, ombres, caméra. |
| `matieres.js` | Les matières de la carte et les accus. |
| `circuit.js`, `pieces/` | La voie, le spike, les supports, le train. |
| `films.js`, `vues.json` | Les films et les vues. |
| `modeles/` | `switch.glb` (le module), `carte.json` et `carte.bin` (la carte). `compacter.mjs` refait `switch.glb` depuis l'export de la CAO. |
| `verifier.mjs` | Cherche les pièces qui se traversent ou qui flottent, et compare la carte au fichier de placement. |

Après toute retouche de la maquette (une minute environ) :

```
node --import ./docs/tools/scene3d/trois.mjs docs/tools/scene3d/verifier.mjs
```
