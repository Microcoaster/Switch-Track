<div id="haut"></div>

# Printing the Switch Track

<a href="../../README.en.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/en/img/boutons/projet-dark.svg"><img src="../../docs/en/img/boutons/projet.svg" alt="Project page" height="40"></picture></a>&nbsp; <a href="../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/en/img/boutons/francais-dark.svg"><img src="../../docs/en/img/boutons/francais.svg" alt="Français" height="40"></picture></a>&nbsp; <a href="README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/en/img/boutons/english-actif-dark.svg"><img src="../../docs/en/img/boutons/english-actif.svg" alt="English" height="40"></picture></a>

The parts of the module, ready for a 3D printer: the frame, the sliding table, the rails, the base, the walkway, the board support and the sensor housing.

<p align="center"><a href="../../docs/img/3d/impression.jpg?raw=true"><img src="../../docs/img/web/3d/impression.webp" alt="The assembled module: black tracks, white rails, green board in its support under the track" width="100%"></a></p>
<p align="center"><em>Figure 1. The module with the parts in this folder, without the walkway. The legs come from the kit.</em></p>

> [!IMPORTANT]
> **These parts have never been printed.** They are checked by software: closed meshes, no part going through another, table free over its whole travel. The seven plates go through Creality Print 7.3 without a warning. The fits still have to be checked on real parts.

## What changes from the kit

- **No more batteries.** Their cradles under the track are gone, and the beams are rebuilt cleanly there.
- **A support for the v1.0 board**, held by three legs under the frame.
- **A housing for the sensor**, hidden at the bottom of the track under a small screwed cover.
- **A travel of 30.00 mm.** The original file gave 30.26 mm, and the rails did not quite line up.

## The plates

Click a picture to download the plate. Each 3MF file opens in Creality Print, with its parts in place and its settings ready, for a **Creality K1C** with a 0.4 mm nozzle.

<table>
<tr>
<td width="33%" align="center" valign="top"><a href="../plateaux/1_chassis-arriere.3mf?raw=true"><img src="../../docs/img/vignettes/plateau-1.webp" alt="Plate 1" width="100%"></a><br><b>1. Rear frame</b><br><sub>Black, 4 h 11, 33 g</sub></td>
<td width="33%" align="center" valign="top"><a href="../plateaux/2_chassis-avant-et-voie-deviee.3mf?raw=true"><img src="../../docs/img/vignettes/plateau-2.webp" alt="Plate 2" width="100%"></a><br><b>2. Front frame and diverging track</b><br><sub>Black, 4 h 39, 37 g</sub></td>
<td width="33%" align="center" valign="top"><a href="../plateaux/3_table-mobile.3mf?raw=true"><img src="../../docs/img/vignettes/plateau-3.webp" alt="Plate 3" width="100%"></a><br><b>3. Sliding table</b><br><sub>Black, 3 h 09, 32 g</sub></td>
</tr>
<tr>
<td width="33%" align="center" valign="top"><a href="../plateaux/4_support-capteur-petites-pieces.3mf?raw=true"><img src="../../docs/img/vignettes/plateau-4.webp" alt="Plate 4" width="100%"></a><br><b>4. Support, sensor, small parts</b><br><sub>Black, 2 h 46, 22 g</sub></td>
<td width="33%" align="center" valign="top"><a href="../plateaux/5_socle.3mf?raw=true"><img src="../../docs/img/vignettes/plateau-5.webp" alt="Plate 5" width="100%"></a><br><b>5. Base</b><br><sub>Black, 4 h 48, 43 g</sub></td>
<td width="33%" align="center" valign="top"><a href="../plateaux/6_passerelle.3mf?raw=true"><img src="../../docs/img/vignettes/plateau-6.webp" alt="Plate 6" width="100%"></a><br><b>6. Walkway</b><br><sub>Black, 1 h 21, 7 g</sub></td>
</tr>
<tr>
<td width="33%" align="center" valign="top"><a href="../plateaux/7_rails-blancs.3mf?raw=true"><img src="../../docs/img/vignettes/plateau-7.webp" alt="Plate 7" width="100%"></a><br><b>7. Rails</b><br><sub><b>White</b>, 0 h 28, 5 g</sub></td>
</tr>
</table>

In total, about **21 h 20** and **180 g** of PLA, supports included. These are the estimates of the software.

**Start with plates 4 and 7.** They are short, and show whether the screws, the sensor and the rails fit before the large parts are started.

| Setting | Value |
|---|---|
| Layers | 0.12 mm, the first one 0.2 mm |
| Walls | 3, and 4 for the small loaded parts; Arachne walls, needed for the thin rails |
| Infill | 25% gyroid, 100% for the small loaded parts |
| Speed | 60 mm/s on visible faces |
| Supports | Tree supports where needed; none on the rails |

Check the plate type before starting: it depends on the machine.

## The parts one by one

The `pieces/` folder holds the 32 parts as STL files, each one lying the way it prints. Click a file to see it in 3D on GitHub.

The `entier/` folder holds the frame and the table in one piece, in their place in the module. They suit a large machine, a printing service or a change to the design.

<a href="../pieces/"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/en/img/boutons/pieces-stl-dark.svg"><img src="../../docs/en/img/boutons/pieces-stl.svg" alt="Separate parts (STL)" height="40"></picture></a>&nbsp; <a href="../entier/"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/en/img/boutons/pieces-entieres-dark.svg"><img src="../../docs/en/img/boutons/pieces-entieres.svg" alt="One-piece parts (STL)" height="40"></picture></a>

## The screws

| Quantity | Part | For |
|:---:|---|---|
| 6 | M2 × 8 screws for plastic | The support under the frame |
| 4 | M3 × 6 screws | The board on its support |
| 2 | M2 × 6 screws for plastic, countersunk, head of 3.8 mm at most | The sensor cover |
| 15 | Bits of 1.75 mm filament, 6 to 7 mm long | The pins that line up the glued halves |
| | Cyanoacrylate glue | The halves of the frame, the table and the diverging track |

This folder does not contain the legs of the kit, the actuator or the original screws.

## The sensor

The housing is made for the **DRV5033AJQLPG** from Texas Instruments, a Hall-effect sensor with three leads. It works from 2.5 V, its output is open-drain, and it reacts to both poles of a magnet. The `FA` version is more sensitive: too close, it may count the same pass twice.

<table>
<tr>
<td width="50%" align="center" valign="top"><a href="../../docs/img/3d/capteur-1.jpg?raw=true"><img src="../../docs/img/web/3d/capteur-1.webp" alt="The sensor in its pocket, marked side up. The wires leave through the back of the track." width="100%"></a><br><sub><b>1.</b> The sensor in its pocket, marked side up. The wires leave through the back of the track.</sub></td>
<td width="50%" align="center" valign="top"><a href="../../docs/img/3d/capteur-2.jpg?raw=true"><img src="../../docs/img/web/3d/capteur-2.webp" alt="The cover goes on top. It has the shape of the bottom of the track." width="100%"></a><br><sub><b>2.</b> The cover goes on top. It has the shape of the bottom of the track.</sub></td>
</tr>
<tr>
<td width="50%" align="center" valign="top"><a href="../../docs/img/3d/capteur-3.jpg?raw=true"><img src="../../docs/img/web/3d/capteur-3.webp" alt="Two M2 screws hold it." width="100%"></a><br><sub><b>3.</b> Two M2 screws hold it.</sub></td>
<td width="50%" align="center" valign="top"><a href="../../docs/img/3d/capteur-4.jpg?raw=true"><img src="../../docs/img/web/3d/capteur-4.webp" alt="Nothing sticks out. The magnet is detected through the plastic." width="100%"></a><br><sub><b>4.</b> Nothing sticks out. The magnet is detected through the plastic.</sub></td>
</tr>
</table>

1. Pass the three wires through the slot at the back of the track. They are 1.2 mm in diameter at most.
2. Cut the leads to about 5 mm, solder the wires, insulate each joint. Solder a 100 nF capacitor between leads 1 and 2.
3. Place the sensor, then the cover, and tighten the screws gently.

| Lead | Wire | `SENSOR 1` terminal |
|:---:|---|---|
| 1 | Red | `3V` |
| 2 | Black | `G` |
| 3 | Yellow | `S` |

Lead 1 is on the left with the marked side facing you and the leads down.

**The magnet**: an 8 × 3 mm neodymium disc, glued flat in the middle under the train, 3 to 6 mm from the centre rib of the track. By calculation, detection is then reliable up to about 0.5 m/s. A faster train needs a longer magnet: the program ignores a pass shorter than 20 ms.

## Assembly

1. Put the halves of the frame, the diverging track and the table together with their pins, without glue. If everything lines up, glue them.
2. Screw the board support under the frame.
3. Clip on the white rails.
4. Fit the table, then the four stops.
5. Measure the table travel, from one stop to the other: **30.00 mm**. Too short, file the ends of the table beams very slightly. Too long, glue a thin shim on a stop.
6. Fit the sensor, then the board, and wire them as in the manual.

<a href="../../docs/en/commissioning.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/en/img/boutons/mise-en-service-dark.svg"><img src="../../docs/en/img/boutons/mise-en-service.svg" alt="Commissioning the board" height="40"></picture></a>&nbsp; <a href="../../hardware/manuel/Manual_SwitchTrack_v1.0_EN.pdf"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/en/img/boutons/manuel-dark.svg"><img src="../../docs/en/img/boutons/manuel.svg" alt="Manual (PDF)" height="40"></picture></a>

## Licence

This folder follows the licence of the repository, not the one of the board.

<a href="../../LICENCE"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/en/img/boutons/licence-depot-dark.svg"><img src="../../docs/en/img/boutons/licence-depot.svg" alt="Repository licence" height="40"></picture></a>

<p align="center"><a href="#haut"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/en/img/boutons/haut-dark.svg"><img src="../../docs/en/img/boutons/haut.svg" alt="Back to top" height="40"></picture></a></p>
