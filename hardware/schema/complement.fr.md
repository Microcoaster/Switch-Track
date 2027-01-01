---
classe: schema
---
!html
<section class="feuille"><div class="garde"><div>
<img class="logo" src="{{logo-noir}}" alt="MicroCoaster">
!fin

# Switch Track v1.0 {#garde nu}

!html
<p class="sous">Schéma électrique de la carte de commande</p>
!fin

| | |
|---|---|
| Carte | 100 × 60 mm, 4 couches, 1,6 mm |
| Contenu | 232 composants, 86 références, 130 liaisons |
| Révision | v1.0, avant première fabrication |
| Date | 30 décembre 2026 |
| Outil | EasyEDA Pro, projet dans [hardware/easyeda](hardware/easyeda/MicroCoaster-SwitchTrack.eprj2) |
| Licence | CERN-OHL-S v2 |

| Feuille | Contenu |
|---|---|
| 2 | [Schéma : commande, alimentation, vérin](#feuille-2) |
| 3 | [Schéma : accus, chargeur, détecteurs](#feuille-3) |
| 4 | [Schéma : limite USB, surveillant de charge](#feuille-4) |
| 5 | [Chemin de l'énergie et valeurs de conception](#feuille-5) |
| 6 | [Brochage de l'ESP32](#feuille-6) |
| 7 | [Prises, LED et boutons](#feuille-7) |
| 8 | [Charge et protections](#feuille-8) |
| 9 | [Points de test](#feuille-9) |
| 10 | [Composants, couches et révisions](#feuille-10) |

Toutes les valeurs sont des valeurs de conception, tirées du schéma et des notices. Aucune n'est une mesure : la carte n'a jamais été fabriquée.

!html
</div>
!fin

!figure fig-carte | docs/img/3d/carte-dessus.jpg | Le dessus de la carte v1.0, dans son modèle 3D : prises en haut, ESP32 à gauche, LED et boutons en bas.

!html
</div>
{{cartouche Page de garde}}
</section>
<section class="feuille nue">
!fin

# Schéma : commande, alimentation, vérin {#feuille-2 nu}

!html
{{cartouche-schema Schéma : commande, alimentation, vérin}}
</section>
<section class="feuille nue">
!fin

# Schéma : accus, chargeur, détecteurs {#feuille-3 nu}

!html
{{cartouche-schema Schéma : accus, chargeur, détecteurs}}
</section>
<section class="feuille nue">
!fin

# Schéma : limite USB, surveillant de charge {#feuille-4 nu}

!html
{{cartouche-schema Schéma : limite USB, surveillant}}
</section>
<section class="feuille">
!fin

# Chemin de l'énergie et valeurs de conception {#feuille-5 nu}

!html
<div class="colonnes c32"><div>
!fin

!figure fig-energie | docs/img/schemas/energie.svg | Le chemin de l'énergie. L'USB nourrit le chargeur ; les accus s'y remplissent, ou prennent le relais. En tirets verts, les deux autorisations de charge que donne l'ESP32, `IO17` et `IO2`. Six des sept LED sont sur le 3,3 V ; `CHARGE` est alimentée par le chargeur. Tensions et courants sont des valeurs calculées.

!html
<div class="colonnes c2"><div>
!fin

## Vérin

!tableau valeurs-verin

!html
</div><div>
!fin

## Entrées

!tableau valeurs-entrees

!html
</div></div></div><div>
!fin

## Alimentation

!tableau valeurs-alimentation

!figure fig-sources | docs/img/schemas/sources-energie.svg | Ce que permet chaque source. Un contour vide montre ce que la prise annonce, ou les 6 V du vérin ; la partie pleine, ce que la carte en prend ou en donne. Valeurs typiques, calculées.

!html
</div></div>
{{cartouche Chemin de l'énergie et valeurs de conception}}
</section>
<section class="feuille">
!fin

# Brochage de l'ESP32 {#feuille-6 nu}

!html
<div class="colonnes c2"><div>
!fin

!figure fig-brochage | docs/img/schemas/brochage.svg | Les 39 pastilles de l'ESP32 (`U1`), vu de dessus, antenne en haut. La flèche donne le sens du signal ; un losange marque les broches lues au démarrage, un rond celles qui ne peuvent être que des entrées. `NC` : non reliée. La pastille 39, en pointillé, est sous le module.

- ◆ : broche lue par l'ESP32 à la mise sous tension.
- IO34, IO35, IO36 et IO39 n'ont pas de résistance interne : tout est sur la carte.
- IO6 à IO11 servent à la mémoire du module et n'en sortent pas.
- Deux programmes suivent ce brochage : le programme de test et le firmware `carte-v1`. Le firmware `devkit` vise un ESP32 nu : **ne pas le mettre sur cette carte**.

!html
</div><div>
!fin

!tableau broches

!html
</div></div>
{{cartouche Brochage de l'ESP32}}
</section>
<section class="feuille">
!fin

# Prises, LED et boutons {#feuille-7 nu}

!html
<div class="colonnes c2"><div>
!fin

!figure fig-ports | docs/img/schemas/ports.svg | Les cinq prises, broche par broche, dans l'ordre où elles sont sur la carte ; les tensions et les courants sont ceux du calcul, et `OUT1` et `OUT2` ne sont pas imprimés sur le circuit. Les fils de `BUTTONS` sont gris parce que leur couleur est libre.

!tableau connecteurs

!html
</div><div>
!fin

## Boutons

!tableau commandes

## LED

!tableau voyants

`POWER` et `CHARGE` ne dépendent d'aucun programme. Les cinq autres sont allumées par l'ESP32 : `WIFI` a sa broche, les quatre autres en partagent une pour deux ; le tableau dit ce qu'elles montrent avec le firmware `carte-v1`.

!html
</div></div>
{{cartouche Prises, LED et boutons}}
</section>
<section class="feuille">
!fin

# Charge et protections {#feuille-8 nu}

!html
<div class="colonnes c23"><div>
!fin

!figure fig-charge | docs/img/schemas/charge.svg | Le déroulement d'une charge, accu par accu. Pendant la charge, `IO2` retombe 1,2 s à chaque mesure au repos. Un point marque une mesure qui décide. Séquence calculée ; en haut, l'axe du temps n'est pas à l'échelle.

## Charge

!tableau valeurs-charge

!html
</div><div>
!fin

## Les deux autorisations

| IO17 | IO2 | Charge | LED `CHARGE` attendue |
|---|---|---|---|
| 0 | 0 | bloquée | éteinte ou clignotante, jamais fixe |
| 1 | 0 | suspendue | clignotante |
| 0 | 1 | bloquée, chargeur arrêté | éteinte |
| 1 | 1 | permise | fixe pendant la charge |

## Protections

!tableau protections

!html
</div></div>
{{cartouche Charge et protections}}
</section>
<section class="feuille">
!fin

# Points de test {#feuille-9 nu}

!html
<div class="colonnes c32"><div>
!fin

!figure fig-points | docs/img/schemas/points-de-test.svg | Les dix points de test, à leur place sur la carte vue de dessus, et la valeur attendue. En rouge plein, les trois points des accus, à travers 1 kΩ.

!html
</div><div>
!fin

!tableau points-liaisons

Positions en millimètres, depuis le coin bas gauche de la carte vue de dessus. Pastilles rondes de 1,3 mm.

> [!CAUTION]
> Les pattes des supports d'accus n'ont **aucun fusible**. Mesurer sur `B+`, `MID` et `B-`, derrière 1 kΩ chacun : s'ils se touchent, 4 mA environ, pas plus.

!html
</div></div>
{{cartouche Points de test}}
</section>
<section class="feuille">
!fin

# Composants, couches et révisions {#feuille-10 nu}

!html
<div class="colonnes c23"><div>
!fin

!figure fig-couches | docs/img/schemas/couches.svg | La carte ouverte, dans l'ordre réel de ses étages : composants, vernis, quatre couches de cuivre tirées des Gerber, supports et accus. L'écart est agrandi, le circuit ne fait que 1,6 mm.

!html
</div><div>
!fin

## Composants par fonction

!tableau fonctions

## Révisions

!tableau revisions

!html
</div></div>
{{cartouche Composants, couches et révisions}}
</section>
!fin
