# Les schémas

Chaque schéma du dépôt est un petit fichier Python. Le moteur en tire deux images à fond transparent, une pour chaque thème de GitHub, et les mêmes en anglais.

## Tout refaire

Depuis la racine du dépôt :

    python docs/tools/schemas/tout.py

| Pour | Commande |
|---|---|
| un ou plusieurs schémas | `python docs/tools/schemas/tout.py energie charge` |
| les voir sur fond blanc et sur fond sombre | `python docs/tools/schemas/tout.py --apercu <dossier>` |
| choisir le navigateur | la variable `NAVIGATEUR`, avec le chemin d'Edge ou de Chrome |

Il faut Python 3.10 ou plus, Pillow (`pip install pillow`), et Edge ou Chrome. Rien n'est téléchargé. Les polices sont celles du système : les images de référence sont faites sous Windows, avec Segoe UI et Consolas.

| Fichier produit | Où il sert |
|---|---|
| `docs/img/schemas/<nom>.png` | français, thème clair |
| `docs/img/schemas/<nom>-dark.png` | français, thème sombre |
| `docs/en/img/schemas/<nom>.png` et `<nom>-dark.png` | anglais |

| Schéma | Ce qu'il montre | Ce qu'il relit à chaque rendu |
|---|---|---|
| `reperes` | où est chaque fonction sur la carte | placement, sérigraphie |
| `ports` | les cinq prises, broche par broche | placement, netlist |
| `cotes` | la carte et ses dimensions | contour, perçages, placement, sérigraphie |
| `couches` | la carte ouverte : composants, vernis, quatre couches de cuivre, accus | `sources/couches.png` et `couches.json` |
| `brochage` | les 38 pastilles de l'ESP32 | netlist, programme de test |
| `energie` | le chemin de l'énergie | rien : valeurs écrites, source en tête du fichier |
| `charge` | le déroulement d'une charge | rien : valeurs écrites, source en tête du fichier |
| `mouvement` | la table sur `LEFT` et sur `RIGHT` | `tools/pupitre/geometrie.js` et `maquette.js` |

Un schéma est refusé quand ce qu'il écrit n'est plus ce que disent ces fichiers.

## Les fonds tirés de la carte

`sources/` contient les images posées dans les schémas et ce qui lit les fichiers de fabrication. Elles ne changent que si la carte change :

    python docs/tools/schemas/sources/refaire.py

| Fichier | Ce que c'est |
|---|---|
| `cuivre-1.png` à `cuivre-4.png` | le cuivre de chaque couche, tiré des Gerber, trous percés (`refaire.py cuivre`, demande `pygerber`) |
| `couches.png`, `couches.json` | la carte ouverte en étages, en 3D, et la place de leurs repères (`refaire.py couches`, passe par `../scene3d/couches.py`) |
| `carte-dessus.png`, `carte-prises.png` | la carte en 3D, vue sans perspective (`refaire.py carte`, passe par `../atelier/photos.py`) |
| `fabrication.py` | contour, perçages, placement, netlist et sérigraphie de `hardware/fabrication`, en millimètres |

## L'animation des couches

`docs/anim/couches.webp` montre la même carte qui s'ouvre et se referme, sans aucun texte :

    python docs/tools/scene3d/couches.py film

Elle part des mêmes `cuivre-1.png` à `cuivre-4.png` : si la carte change, lancer `refaire.py` d'abord. `--brouillon --sortie <dossier>` donne un essai en quelques secondes. Il faut ce que demande `../scene3d/rendre.py`, et `pygerber` au premier passage.

Pour changer de couleurs, donner la même palette aux deux, puis refaire le schéma. Les palettes sont décrites dans `../scene3d/README.md`.

    python docs/tools/scene3d/couches.py --palette teintes
    python docs/tools/schemas/tout.py couches

## Ajouter un schéma

1. Créer `docs/tools/schemas/<nom>.py`. `tout.py` le trouve tout seul.
2. Écrire en tête d'où vient chaque valeur : rapport, netlist ou nomenclature.
3. Le rendre avec `--apercu`, et regarder les quatre images.

```python
"""Ce que montre le schéma, et la source de chaque valeur."""
from moteur import Schema, t

def dessin(s):
    usb = s.boite(1, 1, 180, 52, "USB-C", ["5 V"])
    chargeur = s.boite(300, 1, 180, 52, t("Chargeur", "Charger"), ["`BQ25886` · `U101`"])
    s.lien([usb.d(), chargeur.g()], "puissance")
    s.texte(240, 19, t("0,93 A max", "0.93 A max"), ancre="m")

SCHEMA = Schema("exemple", hauteur=54, dessin=dessin)
```

Les unités sont des pixels à l'écran. La feuille fait 1012 de large, la colonne du README ; l'image en a deux fois plus. `t(français, anglais)` donne le texte dans la bonne langue. Dans un texte, `` `U101` `` passe en chasse fixe et `**mot**` en demi-gras. Un schéma sans aucun mot s'écrit avec `langues=("fr",)`.

| Méthode | Ce qu'elle pose |
|---|---|
| `boite(x, y, l, h, titre, lignes)` | un rectangle et son texte ; rend une boîte avec ses accroches `.g()` `.d()` `.h()` `.b()`, au milieu du côté ou à la cote donnée |
| `lien(points, couleur, fleche="fin", tirets=False)` | une liaison à angles droits ; `fleche` vaut `fin`, `debut`, `deux` ou `None` |
| `noeud(x, y, couleur)` | une jonction, le seul endroit où deux liaisons se touchent |
| `broche(x, y, nom, cote, couleur, plein)` | une étiquette de broche ; rend une boîte |
| `cote(a, b, texte, decalage)` | une cote horizontale ou verticale |
| `legende(x, y, [(couleur, texte, tirets)])` | une ligne de légende |
| `texte(x, y, mot, taille, couleur, gras, mono, ancre)`, `lignes(...)` | du texte ; `ancre` vaut `g`, `m` ou `d` |
| `filet(x1, y1, x2, y2)`, `aplat(x, y, l, h, couleur, force)` | un trait fin, un fond plein |
| `image(clair, x, y, l, h, sombre)` | une image déjà faite, une par thème au besoin : un chemin, ou une image Pillow, alors réduite à sa taille exacte |
| `brut(svg)` | du SVG libre, avec `var(--puissance)` et les autres couleurs |

## Les règles

Le texte a deux tailles : 14 pour un titre, 12 pour le reste. Les traits font 2 pour une liaison et 1 pour un filet ou un bord. Dans l'image, seulement des étiquettes de quelques mots, posées sur ce qu'elles nomment : broche, repère, tension, cote, unité. Ni titre, ni phrase, ni numéro de figure : l'explication va dans la légende, sous l'image.

| Couleur | Clair | Sombre | Sens |
|---|---|---|---|
| `encre` | `#1f2328` | `#f0f6fc` | texte principal |
| `second` | `#59636e` | `#9198a1` | texte secondaire, bords des boîtes |
| `filet` | `#d1d9e0` | `#3d444d` | filets et axes |
| `puissance` | `#d1242f` | `#ff7b72` | alimentation |
| `masse` | `#59636e` | `#9198a1` | 0 V |
| `signal` | `#0969da` | `#4493f8` | commandes et bus de données |
| `analogique` | `#8250df` | `#ab7df8` | mesures |
| `vérin` | `#bc4c00` | `#f0883e` | sortie du vérin |
| `charge` | `#1a7f37` | `#3fb950` | charge, état correct |

`fond` (`#ffffff` ou `#0d1117`) ne sert qu'au texte posé sur un aplat de couleur.

Le moteur mesure les textes dans la page et **refuse d'écrire** l'image quand :

- deux textes se touchent, ou un texte sort de la feuille ;
- un texte est coupé par une liaison, un filet ou le bord d'une boîte ;
- deux liaisons se croisent sans nœud, se superposent, ou traversent une boîte ;
- deux boîtes se chevauchent ;
- une couleur ou une taille n'est pas dans les tableaux ci-dessus ;
- le fond n'est pas transparent, ou le dessin touche le bord de l'image.

Le SVG passé à `brut()` échappe à ces contrôles, sauf ses textes. Le regarder d'autant mieux.

## Mettre un schéma dans le README

```html
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/img/schemas/energie-dark.png">
  <img src="docs/img/schemas/energie.png" alt="Ce que montre le schéma, en une ou deux phrases." width="100%">
</picture>
<p align="center"><em>Le chemin de l'énergie.</em></p>
```

Dans `README.en.md`, les deux chemins commencent par `docs/en/img/schemas/`.

- Garder une ligne vide avant `<picture>` et après `</p>`, et aucune ligne vide entre les deux.
- Dans la légende, le Markdown n'est pas lu : écrire `<code>IO17</code>`, pas des accents graves.
- GitHub garde `<picture>`, `<source media srcset>`, `<img width>` et `<p align>`. Il retire `style` et `class`.
- `<img>` porte la version claire : c'est elle qui s'affiche là où `<picture>` n'est pas compris.
