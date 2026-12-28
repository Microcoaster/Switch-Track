# Les outils qui dessinent ce README

Aucune image de ce dépôt ne sort d'un logiciel de dessin. Les figures fixes
sont des pages HTML que Chrome capture sans affichage, deux fois plus denses
que leur taille à l'écran ; les schémas animés sont des SVG écrits par un
script. Changer un texte, c'est changer une ligne. Le moteur et le style
viennent du dépôt AESTHETICS : noir, gris et blanc, la couleur ne sert qu'à
dire quelque chose.

## Refaire les images

    bash docs/tools/figures.sh     # bannière, bandeaux, sommaire, grilles, brochage, carte, couches
    python docs/tools/anime.py     # les deux schémas animés
    bash docs/tools/pastilles.sh   # les pastilles FRANÇAIS et ENGLISH, dans docs/langues
    python docs/tools/vues.py <dossier>   # la carte qui tourne

Chaque commande fait la version française, puis l'anglaise dans `docs/en/`.

## Ce que fait chaque fichier

- `rendu.sh` : le moteur commun. La page écrit sa hauteur réelle dans son
  `<title>` une fois les polices chargées, la capture suit à cette hauteur.
- `figures.sh` : tout le texte des figures fixes, dans les deux langues,
  `t <français> <anglais>`. C'est le seul fichier à ouvrir pour corriger
  une phrase.
- `anime.py` : l'aiguillage et l'énergie, en SVG animé. Pas de police
  externe : un SVG affiché en `<img>` n'a pas le droit d'aller la chercher.
- `vues.py` : assemble la carte qui tourne à partir des images d'un tour de
  la vue 3D (`hardware/vue3d/SwitchTrack_3D.html`).
- `src/` : les images de départ. Le cuivre des quatre couches, tiré des
  Gerber (`top`, `in1`, `in2`, `bottom`), la carte vue de dessus, quatre
  vues de la maquette 3D et le symbole MicroCoaster.

## Ce dont ils dépendent

Chrome, cherché dans `C:\Program Files\Google\Chrome\Application` ; la
variable `CHROME` prend le dessus. Python avec Pillow. Les polices, Syne,
Space Grotesk, JetBrains Mono et Material Symbols, viennent de Google Fonts
au moment du rendu : il faut une connexion.
