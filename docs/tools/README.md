# Les outils qui dessinent ce README

Aucune image de ce dépôt ne sort d'un logiciel de dessin. Les vues 3D sont des
rendus de la maquette. Les planches techniques sont des pages HTML écrites par
un script, puis capturées par Chrome ou Edge, deux fois plus denses que leur
taille à l'écran. Changer un texte, c'est changer une ligne.

Toutes les commandes se lancent dans Git Bash, depuis la racine du dépôt.

## Refaire les images fixes

    bash docs/tools/figures.sh                  # tout : bannière, titres, brochage, planches
    bash docs/tools/atelier/planches.sh ports   # une seule planche de la carte, dans les deux langues
    python docs/tools/vues3d.py --planches      # seulement les planches de la maquette
    bash docs/tools/pastilles.sh                # les pastilles FRANÇAIS et ENGLISH
    bash docs/tools/poste.sh                    # les deux captures du poste de conduite

Le français va dans `docs/`, l'anglais dans `docs/en/`. Une image sans texte sert
aux deux langues et n'existe que dans `docs/`. `figures.sh` ne rend rien en 3D : il
repart des vues déjà faites, dans `src/`.

## Refaire les vues 3D

    python docs/tools/vues3d.py            # la maquette du module, 2 à 3 minutes
    python docs/tools/atelier/photos.py    # la carte seule, 2 à 3 minutes

Il faut les modèles, trop lourds pour ce dépôt : `switch.glb`, `carte.json` et
`carte.bin`, cherchés dans `tools/pupitre`. S'ils sont ailleurs, `MODELES` donne leur
dossier à `vues3d.py`, et `MODELE` à `photos.py`. `vues3d.py` prend three.js dans
`tools/banc/node_modules` (`npm ci --ignore-scripts` dans `tools/banc`), ou dans le
dossier donné par `THREE`.

## Quel script fait quelle image

| Image | Script |
|---|---|
| `banniere.png`, `sections/*.png` | `figures.sh` |
| `module-3d`, `vue-table`, `vue-ouvert`, `plans-3d` | `vues3d.py`, `vues3d.html` |
| `carte-face`, `carte-accus` | `atelier/photos.py`, `atelier/studio.html` |
| `carte-prises`, `mouvement`, `reperes`, `ports`, `cotes`, `couches`, `energie`, `charge` | `planches.py`, `atelier/planches.sh` |
| `brochage` | `brochage.py` |
| `poste-liste`, `poste-boitier` | `poste.sh` |
| `langues/*.png` | `pastilles.sh` |

L'animation `cycle.webp` n'a pas de script ici. Elle montre une version précédente de
la maquette. `bascule.webp` et `rotation.webp` ne sont plus sur la page.

## Ce que fait chaque fichier

- `rendu.sh` : le moteur commun. La page écrit sa hauteur réelle dans son
  `<title>` une fois les polices chargées, la capture suit à cette hauteur.
- `figures.sh` : la bannière et les titres de section, puis l'appel des autres planches.
- `planches.py` : les planches de la carte, avec tous leurs textes dans les deux
  langues, `t(français, anglais)`. Traits de rappel et cotes sont placés au millimètre.
- `brochage.py` : les 38 broches de l'ESP32, d'après la liste des liaisons.
- `vues3d.py` et `vues3d.html` : la scène du pupitre (`tools/pupitre/scene.js`) sous
  un éclairage de studio. Si `scene.js` change trop, le script s'arrête et le dit.
- `poste.sh` : lance le banc d'essai sur des ports à part, capture les pages en
  démonstration, puis l'arrête. À relancer quand le poste de conduite change.
- `atelier/` : ce qui produit les images de la carte seule. `studio.html` est sa
  maquette 3D, `photos.py` en tire les vues, `cuivre.py` rend le cuivre des quatre
  couches à partir des Gerber, `tour.py` assemblait l'ancien tour complet.
- `src/` : les images de départ. Les rendus de la carte (`carte-*`), ceux de la
  maquette du module (`3d-*.jpg`), le logo.

## Ce dont ils dépendent

Chrome, sinon Edge ; la variable `CHROME` prend le dessus. `pastilles.sh` ne connaît
que Chrome. Python avec Pillow, plus numpy et pygerber pour `atelier/`. Une connexion :
les polices (Syne, Space Grotesk, JetBrains Mono) viennent de Google Fonts, et le
studio de la carte charge three.js depuis jsdelivr. Node.js pour `poste.sh`.
