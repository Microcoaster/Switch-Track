# Rendu des revers du boîtier

<a href="../../../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../../../docs/img/boutons/projet-dark.svg"><img src="../../../docs/img/boutons/projet.svg" alt="Page du projet" height="40"></picture></a>&nbsp; <a href="../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../../../docs/img/boutons/poste-dark.svg"><img src="../../../docs/img/boutons/poste.svg" alt="Poste de conduite" height="40"></picture></a>

Scripts qui produisent les images de `tools/poste/images/porte/` : le dos des deux volets du boîtier, vus en perspective pendant qu'ils tournent. `porte.js` les pose sur les volets.

- `rendu.mjs` : les places des organes de chaque volet et les prises de vue ; lance le rendu et écrit les images.
- `rendu.js` : la scène en 3D (tôle, commandes vues de derrière, câblage, gaine, poignée, lumière).
- `geo.js` : la géométrie de la caméra, la même que dans `porte.js`.
- `cdp.mjs` : pilote un Chrome à part, sans fenêtre.

Les volets : `large`, `proche`, `haute` pour la porte, `volet-large` et `volet-haute` pour le second volet, celui de la séquence. `proche` est la même porte que `large`, vue d'un œil resté plus près : la page s'en sert quand la porte ouverte sort de l'écran.

La poignée est au bord libre de chaque volet, devant le dos du loquet. À la fin de chaque rendu, `left`, `top`, `width` et `height` donnent `--px`, `--py`, `--pl` et `--ph`, à reporter dans `terminal.css`.

Si une commande change de place sur la face, mesurer sa nouvelle position dans la page et la reporter dans `rendu.mjs`.

```
node rendu.mjs volet-large          # toutes ses images
node rendu.mjs volet-large fin 5    # seulement la dernière et la cinquième
```

Il faut une adresse qui sert `tools/` et, sous `/three/`, `banc/node_modules/three/` (le banc le fait) : `PAGE=http://localhost:8080/poste/boitier.html`. `SORTIE` change le dossier des images.

<a href="../../../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../../../docs/img/boutons/projet-dark.svg"><img src="../../../docs/img/boutons/projet.svg" alt="Page du projet" height="40"></picture></a>&nbsp; <a href="#rendu-des-revers-du-boîtier"><picture><source media="(prefers-color-scheme: dark)" srcset="../../../docs/img/boutons/haut-dark.svg"><img src="../../../docs/img/boutons/haut.svg" alt="Haut de page" height="40"></picture></a>
