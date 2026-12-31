<div id="haut"></div>

# Les schémas

<a href="../../../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../../img/boutons/projet-dark.svg"><img src="../../img/boutons/projet.svg" alt="Page du projet" height="40"></picture></a>&nbsp; <a href="../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../../img/boutons/outils-dark.svg"><img src="../../img/boutons/outils.svg" alt="Outils des images" height="40"></picture></a>

Chaque schéma du dépôt est un petit fichier Python. Le moteur en tire un dessin vectoriel et une image de 4400 pixels de large, à fond transparent, pour chacun des deux thèmes de GitHub, en français et en anglais.

## Tout refaire

Depuis la racine du dépôt :

    python docs/tools/schemas/tout.py

| Pour | Commande |
|---|---|
| un ou plusieurs schémas | `python docs/tools/schemas/tout.py energie charge` |
| les voir sur fond blanc et sur fond sombre | `python docs/tools/schemas/tout.py --apercu <dossier>` |
| essayer sans toucher à `docs/` | `python docs/tools/schemas/tout.py --sortie <dossier>` |
| choisir le navigateur | la variable `NAVIGATEUR`, avec le chemin d'Edge ou de Chrome |

Il faut Python 3.10 ou plus, `pip install pillow fonttools brotli`, et Edge ou Chrome. Rien n'est téléchargé. Les deux polices, Instrument Sans et JetBrains Mono, sont libres ; elles sont dans `hardware/manuel/source/polices`, avec leur licence. Les textes sortent en tracés : le dessin est le même sur toutes les machines.

| Fichier produit | Où il sert |
|---|---|
| `docs/img/schemas/<nom>.svg` et `<nom>-dark.svg` | français, thème clair et thème sombre, vectoriel |
| `docs/img/schemas/<nom>.png` et `<nom>-dark.png` | les mêmes en image, 4400 pixels de large, sans perte |
| `docs/en/img/schemas/…` | les quatre mêmes, en anglais |

`--apercu` écrit trois images par variante : entière sur le fond de GitHub, à la taille d'un ordinateur (880 pixels) et à celle d'un téléphone (360).

| Schéma | Ce qu'il montre | Ce qu'il relit à chaque rendu |
|---|---|---|
| `reperes` | où est chaque fonction sur la carte | placement, sérigraphie |
| `ports` | les cinq prises, broche par broche | placement, netlist |
| `cotes` | la carte et ses dimensions | contour, perçages, placement, sérigraphie |
| `couches` | la carte ouverte : composants, vernis, quatre couches de cuivre, accus | `sources/couches.png` et `couches.json` |
| `brochage` | les 39 pastilles de l'ESP32 | netlist, `src/board_v1.h`, programme de test, positions des pastilles |
| `energie` | le chemin de l'énergie | netlist |
| `sources-energie` | ce que permet chaque source | netlist, `src/supply.h` |
| `charge` | le déroulement d'une charge | `src/charger.h`, `src/charger.cpp`, `src/battery.h` |
| `points-de-test` | les dix points de test et la valeur attendue | pastilles et sérigraphie, liste des points du manuel |
| `support` | le support imprimé et ses cotes | `tools/pupitre/maquette.js` |
| `sequence` | la séquence automatique, étape par étape | `src/circuit.cpp` |
| `mise-en-route` | les messages entre la page, le module et le serveur | `src/pairing.cpp`, `src/link.cpp` |

Un schéma est refusé quand ce qu'il écrit n'est plus ce que disent ces fichiers.

## Les fonds tirés de la carte

`sources/` contient les images posées dans les schémas et ce qui lit les fichiers de fabrication. Elles ne changent que si la carte change :

    python docs/tools/schemas/sources/refaire.py

| Fichier | Ce que c'est |
|---|---|
| `couches.png`, `couches.json` | la carte ouverte en étages, en 3D, et la place de leurs repères (`refaire.py couches`, passe par `../scene3d/couches.py`) |
| `carte-dessus.png` | la carte en 3D, vue sans perspective (`refaire.py carte`, passe par `../atelier/photos.py`) |
| `etages.py` | le nom de chaque étage, en français et en anglais, pour le schéma et le film |
| `fabrication.py` | contour, perçages, placement, netlist et sérigraphie de `hardware/fabrication`, en millimètres |

## L'animation des couches

`docs/anim/couches.avif` montre la même carte qui s'ouvre et se referme, avec les mêmes noms ; la version anglaise est dans `docs/en/anim`. Elle part directement des Gerber et du modèle 3D :

    python docs/tools/scene3d/couches.py film

Les réglages, les formats et les mesures de fluidité sont dans le guide de la 3D.

<a href="../scene3d/README.md#la-carte-ouverte"><picture><source media="(prefers-color-scheme: dark)" srcset="../../img/boutons/outils-3d-dark.svg"><img src="../../img/boutons/outils-3d.svg" alt="Outils de la 3D" height="40"></picture></a>

## Ajouter un schéma

1. Créer `docs/tools/schemas/<nom>.py`. `tout.py` le trouve tout seul.
2. Écrire en tête d'où vient chaque valeur : rapport, netlist, nomenclature ou programme. Quand c'est possible, la relire à chaque rendu, comme `controle()` dans `brochage.py`.
3. Le rendre avec `--apercu`, et regarder les images, en entier puis de près.

```python
"""Ce que montre le schéma, et la source de chaque valeur."""
from moteur import Schema, t

def dessin(s):
    usb = s.boite(14, 14, 200, 64, "USB-C", ["5 V"])
    chargeur = s.boite(400, 14, 200, 64, t("Chargeur", "Charger"), ["`BQ25886` · `U101`"])
    s.lien([usb.d(), chargeur.g()], "puissance")
    s.texte(307, 37, t("2,45 A max", "2.45 A max"), ancre="m")

SCHEMA = Schema("exemple", hauteur=96, dessin=dessin)
```

La feuille fait 880 unités de large, la colonne du README : une unité est un pixel à l'écran, et cinq pixels dans l'image. `t(français, anglais)` donne le texte dans la bonne langue. Dans un texte, `` `U101` `` passe en chasse fixe et `**mot**` en gras. Un schéma sans aucun mot s'écrit avec `langues=("fr",)`.

| Méthode | Ce qu'elle pose |
|---|---|
| `boite(x, y, l, h, titre, lignes)` | une carte et son texte ; rend une boîte avec ses accroches `.g()` `.d()` `.h()` `.b()`, au milieu du côté ou à la cote donnée |
| `objet(x, y, l, h, fond, bord, rayon, ombre)` | un rectangle nu, pour figurer un objet réel |
| `degrade(haut, bas)` | un dégradé entre deux couleurs, à donner comme `fond` |
| `etiquette(x, y, mot, couleur, cote, plein)` | un nom de broche ou de signal dans sa pastille ; rend une boîte |
| `lien(points, couleur, fleche="fin", tirets=False)` | une liaison à angles droits, coudes arrondis ; `fleche` vaut `fin`, `debut`, `deux` ou `None` |
| `noeud(x, y, couleur)` | une jonction, le seul endroit où deux liaisons se touchent |
| `ancre(x, y)` | un point où une flèche a le droit d'arriver, quand ce n'est ni une boîte ni un nœud |
| `rappel(points, image, bout)` | une ligne de rappel, du point désigné vers son nom ; `image=True` sur un rendu 3D |
| `cote(a, b, texte, decalage)` | une cote horizontale ou verticale, son nombre dans le trait |
| `texte(x, y, mot, taille, couleur, gras, mono, ancre)`, `lignes(...)` | du texte ; `ancre` vaut `g`, `m` ou `d` ; `autour=True` le centre en hauteur |
| `mesure(mot, taille, gras, mono)` | la largeur exacte d'un texte |
| `filet(x1, y1, x2, y2)`, `aplat(x, y, l, h, couleur, force, rayon)` | un trait fin, un fond plein |
| `image(clair, x, y, l, h, sombre)` | une image déjà faite, une par thème au besoin, réduite à sa taille exacte ; il lui faut cinq pixels par unité |
| `brut(svg)` | du SVG libre, avec `var(--puissance)` et les autres couleurs ; pas de `<text>` |

## Les règles

Les couleurs, les tailles, les traits et les ombres sont dans `style.py`. Un schéma les prend par leur nom et n'en écrit aucun.

Dans l'image, seulement des étiquettes de quelques mots, posées sur ce qu'elles nomment : broche, repère, tension, cote, unité. Ni titre, ni phrase, ni légende, ni numéro de figure : l'explication va dans le texte, sous l'image.

| Taille | Points | Pour |
|---|---|---|
| `titre` | 16 | le nom d'une boîte |
| `texte` | 13 | tout le reste |
| `petit` | 11,5 | un numéro de pastille, une graduation |
| `bouton` | 14 | les boutons des pages, faits par `../boutons.py` ; jamais dans un schéma |

| Couleur | Clair | Sombre | Sens |
|---|---|---|---|
| `encre` | `#1b1f24` | `#f0f3f6` | texte principal |
| `second` | `#57606a` | `#a3adb8` | texte secondaire, rappels, cotes |
| `bord` | `#8c959f` | `#6b747e` | contour d'une boîte |
| `filet` | `#d0d7de` | `#3d444d` | séparateurs et axes |
| `surface` | `#f6f8fa` | `#161b22` | intérieur d'une boîte |
| `creux` | `#eaeef2` | `#21262d` | zone dans une boîte, état inactif |
| `puissance` | `#bf1f28` | `#ff8a80` | alimentation |
| `masse` | `#57606a` | `#a3adb8` | 0 V |
| `signal` | `#0b62d0` | `#6cb0ff` | commandes et bus de données |
| `analogique` | `#7a45d1` | `#bd9bff` | mesures |
| `vérin` | `#a04600` | `#f5a35c` | puissance du vérin |
| `charge` | `#146c35` | `#56cf7f` | charge, état correct |

`fond` ne sert qu'au texte posé sur un aplat de couleur. Les autres noms de `style.py` figurent des matières : circuit, cuivre, métal, ombre.

Le moteur mesure les textes, puis regarde l'image rendue. Il **refuse d'écrire** quand :

- deux textes se touchent, ou un texte sort de la feuille ;
- un texte est coupé par une liaison, un filet, une cote ou le bord d'une boîte ;
- un texte a un contraste de moins de 4,5 avec ce qui est dessous, sur un des fonds de GitHub, ou un trait passe sous lui ;
- deux liaisons se croisent sans nœud, se superposent, ou traversent une boîte ;
- une flèche n'arrive sur rien ;
- deux boîtes se chevauchent ;
- une image posée n'a pas assez de pixels ;
- une couleur ou une taille n'est pas dans `style.py` ;
- le fond n'est pas transparent, ou le dessin touche le bord de l'image.

Il signale aussi une marge vide de plus de 16 unités. Le SVG passé à `brut()` échappe aux contrôles de géométrie. Le regarder d'autant mieux.

## Mettre un schéma dans le README

```html
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/img/schemas/brochage-dark.svg">
  <img src="docs/img/schemas/brochage.svg" alt="Ce que montre le schéma, en une ou deux phrases." width="100%">
</picture>
<p align="center"><em>Les 39 pastilles de l'ESP32.</em></p>
```

- **Le SVG pour un schéma tout en traits** : net à tout agrandissement, et trois fois plus léger. **Le PNG pour un schéma posé sur un rendu 3D** : le SVG contiendrait la même image, en plus lourd.
- Dans `README.en.md`, les deux chemins commencent par `docs/en/img/schemas/`.
- Garder une ligne vide avant `<picture>` et après `</p>`, et aucune ligne vide entre les deux.
- Dans la légende, le Markdown n'est pas lu : écrire `<code>IO17</code>`, pas des accents graves.
- GitHub garde `<picture>`, `<source media srcset>`, `<img width>` et `<p align>`. Il retire `style` et `class`.
- `<img>` porte la version claire : c'est elle qui s'affiche là où `<picture>` n'est pas compris.

<a href="../../../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../../img/boutons/projet-dark.svg"><img src="../../img/boutons/projet.svg" alt="Page du projet" height="40"></picture></a>&nbsp; <a href="#haut"><picture><source media="(prefers-color-scheme: dark)" srcset="../../img/boutons/haut-dark.svg"><img src="../../img/boutons/haut.svg" alt="Haut de page" height="40"></picture></a>
