# Les outils qui dessinent ce README

Aucune image de ce dépôt ne sort d'un logiciel de dessin. Les vues 3D sortent
de la maquette, les planches techniques sont des pages HTML écrites par un
script puis capturées par Chrome, deux fois plus denses que leur taille à
l'écran. Changer un texte, c'est changer une ligne.

## Refaire les images

    bash docs/tools/figures.sh     # bannière, titres de section, plans 3D, planches
    bash docs/tools/pastilles.sh   # les pastilles FRANÇAIS et ENGLISH, dans docs/langues

Chaque commande fait la version française, puis l'anglaise dans `docs/en/`.

## Ce que fait chaque fichier

- `rendu.sh` : le moteur commun. La page écrit sa hauteur réelle dans son
  `<title>` une fois les polices chargées, la capture suit à cette hauteur.
- `figures.sh` : la bannière, les titres de section et les plans de la
  maquette 3D du module, puis l'appel des planches.
- `planches.py` : les six planches techniques (mouvement, repères, plan coté,
  couches, énergie, charge), avec tous leurs textes dans les deux langues,
  `t(français, anglais)`. Traits de rappel et cotes sont placés au millimètre.
- `atelier/` : ce qui produit les images de la carte seule.
  `cuivre.py` rend le cuivre des quatre couches à partir des Gerber, dans le
  cadre de la carte. `studio.html` est la maquette 3D de la carte (three.js) :
  vues à plat à l'échelle, carte ouverte couche par couche, tour complet.
  `tour.py` assemble les 96 images du tour en une boucle sans raccord.
  Le studio a besoin du modèle 3D de la carte (`carte.json`, `carte.bin`),
  qui n'est pas dans le dépôt.
- `src/` : les images de départ. Les rendus de la carte (`carte-*.png`), les
  plans de la maquette du module (`3d-*.jpg`), le logo.

## Ce dont ils dépendent

Chrome, cherché dans `C:\Program Files\Google\Chrome\Application` ; la
variable `CHROME` prend le dessus. Python avec Pillow (et pygerber pour
`cuivre.py`). Les polices, Syne, Space Grotesk et JetBrains Mono, viennent
de Google Fonts au moment du rendu : il faut une connexion.
