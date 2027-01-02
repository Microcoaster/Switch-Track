<div id="haut"></div>

# Printing the Switch Track

<a href="../../README.en.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/en/img/boutons/projet-dark.svg"><img src="../../docs/en/img/boutons/projet.svg" alt="Project page" height="40"></picture></a>&nbsp; <a href="../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/en/img/boutons/francais-dark.svg"><img src="../../docs/en/img/boutons/francais.svg" alt="Français" height="40"></picture></a>&nbsp; <a href="README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/en/img/boutons/english-actif-dark.svg"><img src="../../docs/en/img/boutons/english-actif.svg" alt="English" height="40"></picture></a>

The parts of the module, ready for a 3D printer: the chassis, the sliding table, the base, the walkway, the board enclosure and the sensor housing.

<p align="center"><a href="../../docs/img/3d/impression.jpg?raw=true"><img src="../../docs/img/web/3d/impression.webp" alt="The assembled module, with the walkway and the board in its enclosure" width="100%"></a></p>
<p align="center"><em>Figure 1. The module with the parts from this folder. The legs come from the kit.</em></p>

> [!IMPORTANT]
> **These parts have never been printed.** They are checked by software: closed meshes, no part running through another, table free over its whole travel, 30 screws checked one by one. All eight plates go through Creality Print 7.3 without a warning. The fits still have to be checked on real parts.
>
> **Wait before printing plates 4, 5 and 7.** The control board is being redrawn: the ESP32 moves to the other side, to take its antenna away from the actuator. Its support, its enclosure and the base will change with it. The six screws that hold the support under the chassis will change too: on the current version, their heads do not fit through the screwdriver holes.

## What changes from the kit

- **No more batteries.** Their housings under the track are gone, and the beams are cleanly rebuilt there.
- **An enclosure for the v1.0 board**: a support, a cover and a tray, under the chassis.
- **A housing for the sensor**, hidden in the track floor under a small screwed cover.
- **A travel of 30.00 mm.** The original file gave 30.26 mm, and the rails did not quite line up.

## The plates

Click an image to download the plate. Each 3MF file opens in Creality Print with the parts already placed and the settings already made, for a **Creality K1C** with a 0.4 mm nozzle.

<table>
<tr>
<td width="33%" align="center" valign="top"><a href="../plateaux/1_chassis-arriere.3mf?raw=true"><img src="../../docs/img/vignettes/plateau-1.webp" alt="Rear chassis" width="100%"></a><br><b>1. Rear chassis</b><br><sub>Black, 4 h 11, 33 g</sub></td>
<td width="33%" align="center" valign="top"><a href="../plateaux/2_chassis-avant-et-voie-deviee.3mf?raw=true"><img src="../../docs/img/vignettes/plateau-2.webp" alt="Front chassis and diverging track" width="100%"></a><br><b>2. Front chassis and diverging track</b><br><sub>Black, 4 h 39, 37 g</sub></td>
<td width="33%" align="center" valign="top"><a href="../plateaux/3_table-mobile.3mf?raw=true"><img src="../../docs/img/vignettes/plateau-3.webp" alt="Moving table" width="100%"></a><br><b>3. Moving table</b><br><sub>Black, 3 h 09, 32 g</sub></td>
</tr>
<tr>
<td width="33%" align="center" valign="top"><a href="../plateaux/4_support-capteur-petites-pieces.3mf?raw=true"><img src="../../docs/img/vignettes/plateau-4.webp" alt="Support, sensor, small parts" width="100%"></a><br><b>4. Support, sensor, small parts</b><br><sub>Black, 2 h 46, 21 g</sub></td>
<td width="33%" align="center" valign="top"><a href="../plateaux/5_socle.3mf?raw=true"><img src="../../docs/img/vignettes/plateau-5.webp" alt="Base" width="100%"></a><br><b>5. Base</b><br><sub>Black, 4 h 49, 43 g</sub></td>
<td width="33%" align="center" valign="top"><a href="../plateaux/6_passerelle.3mf?raw=true"><img src="../../docs/img/vignettes/plateau-6.webp" alt="Walkway" width="100%"></a><br><b>6. Walkway</b><br><sub>Black, 1 h 19, 7 g</sub></td>
</tr>
<tr>
<td width="33%" align="center" valign="top"><a href="../plateaux/7_boitier.3mf?raw=true"><img src="../../docs/img/vignettes/plateau-7.webp" alt="Board enclosure" width="100%"></a><br><b>7. Board enclosure</b><br><sub>Black, 2 h 45, 28 g, no support at all</sub></td>
<td width="33%" align="center" valign="top"><a href="../plateaux/8_rails-option.3mf?raw=true"><img src="../../docs/img/vignettes/plateau-8.webp" alt="Rails, optional" width="100%"></a><br><b>8. Rails, optional</b><br><sub><b>White</b>, 0 h 28, 5 g</sub></td>
</tr>
</table>

The first seven plates take about **23 h 40** and **200 g** of black PLA, supports included. These are the estimates of the software.

**Start with plate 4.** It is short, and shows whether the screws and the sensor fit before the large parts are started.

**The rails are optional.** The kit comes with a flexible rail, which clips into the same grooves. Plate 8 is there to make a new one. In both cases the rail stops cleanly at both ends of the table, otherwise it cannot slide.

**The settings, if you prepare the parts yourself**: 0.12 mm layers, 3 walls, Arachne, 25% gyroid infill, and 60 mm/s on visible faces. Small parts under load have 4 walls and are solid. Supports are tree supports that come off from the outside; the enclosure and the rails have none. Check the plate type before starting: it depends on the machine.

## The screws

**30 screws and 15 pins.** Every hole was counted and checked with its screw: it passes freely through the first part, bites into the second, and does not reach the bottom.

<table>
<tr>
<td width="33%" align="center" valign="top"><a href="../../docs/img/3d/vis-m2x4.jpg?raw=true"><img src="../../docs/img/web/3d/vis-m2x4.webp" alt="8 M2 × 4 screws" width="100%"></a><br><b>8 M2 × 4 screws</b><br><sub>4 hold the brackets to the chassis, 4 hold the walkway from below.</sub></td>
<td width="33%" align="center" valign="top"><a href="../../docs/img/3d/vis-m2x5.jpg?raw=true"><img src="../../docs/img/web/3d/vis-m2x5.webp" alt="16 M2 × 5 screws" width="100%"></a><br><b>16 M2 × 5 screws</b><br><sub>6 for the support under the chassis, 4 for the tray, 4 for the stops, 2 for the actuator fork.</sub></td>
<td width="33%" align="center" valign="top"><a href="../../docs/img/3d/vis-m2x6.jpg?raw=true"><img src="../../docs/img/web/3d/vis-m2x6.webp" alt="2 M2 × 6 countersunk screws" width="100%"></a><br><b>2 M2 × 6 countersunk screws</b><br><sub>The sensor cover. Head 3.8 mm at most.</sub></td>
</tr>
<tr>
<td width="33%" align="center" valign="top"><a href="../../docs/img/3d/vis-m3x8.jpg?raw=true"><img src="../../docs/img/web/3d/vis-m3x8.webp" alt="4 M3 × 8 screws" width="100%"></a><br><b>4 M3 × 8 screws</b><br><sub>They go through the cover and the board, and bite into the support. Without the cover: M3 × 6.</sub></td>
<td width="33%" align="center" valign="top"><a href="../../docs/img/3d/vis-goupille.jpg?raw=true"><img src="../../docs/img/web/3d/vis-goupille.webp" alt="15 pins" width="100%"></a><br><b>15 pins</b><br><sub>Lengths of 1.75 mm filament, 6 to 7 mm long. They align the halves to be glued.</sub></td>
</tr>
</table>

The holes are smooth: the screw cuts its own thread in the plastic. Drive it straight, without forcing, and stop as soon as the head touches. You also need **cyanoacrylate glue** for the halves.

This folder contains neither the legs of the kit, nor their screws, nor the actuator.

## The moving table: what is glued, what slides

<table>
<tr>
<td width="50%" align="center" valign="top"><a href="../../docs/img/3d/montage-2.jpg?raw=true"><img src="../../docs/img/web/3d/montage-2.webp" alt="The table is glued together" width="100%"></a><br><b>The table is glued together</b><br><sub>The two halves of each track, aligned by their pins, then both tracks on their two beams. It becomes a single block.</sub></td>
<td width="50%" align="center" valign="top"><a href="../../docs/img/3d/montage-3.jpg?raw=true"><img src="../../docs/img/web/3d/montage-3.webp" alt="The table is not glued to the chassis" width="100%"></a><br><b>The table is not glued to the chassis</b><br><sub>This block slides in the chassis, pushed by the actuator. Four screwed stops hold it back.</sub></td>
</tr>
</table>

The tracks are split lengthwise so that their visible faces print cleanly. The one-piece version is in `entier/`: nothing to glue, but supports to remove and rougher faces.

## Assembly

<p align="center"><a href="../../docs/anim/montage-4k.mp4?raw=true"><picture><source type="image/avif" srcset="../../docs/anim/montage.avif"><img src="../../docs/anim/montage/pieds.webp" alt="The module is assembled part by part, from the bare chassis to the module on its legs" width="100%"></picture></a></p>
<p align="center"><em>Figure 2. The whole assembly, part by part. Each part arrives in a light colour and darkens once in place.</em></p>

<table>
<tr>
<td width="50%" align="center" valign="top"><a href="../../docs/anim/montage/chassis.avif?raw=true"><picture><source type="image/avif" srcset="../../docs/anim/montage/chassis.avif"><img src="../../docs/anim/montage/chassis.webp" alt="Glue the chassis" width="100%"></picture></a><br><b>1. Glue the chassis</b><br><sub>The two large halves, then the diverging track. The orange pins align them. Dry-fit first: if everything lines up, glue.</sub></td>
<td width="50%" align="center" valign="top"><a href="../../docs/anim/montage/table.avif?raw=true"><picture><source type="image/avif" srcset="../../docs/anim/montage/table.avif"><img src="../../docs/anim/montage/table.webp" alt="Glue the table" width="100%"></picture></a><br><b>2. Glue the table</b><br><sub>The halves together, then both tracks on the two beams. Let it dry flat.</sub></td>
</tr>
<tr>
<td width="50%" align="center" valign="top"><a href="../../docs/anim/montage/butees.avif?raw=true"><picture><source type="image/avif" srcset="../../docs/anim/montage/butees.avif"><img src="../../docs/anim/montage/butees.webp" alt="Slide the table in, screw the stops" width="100%"></picture></a><br><b>3. Slide the table in, screw the stops</b><br><sub><b>The stops hold the table back.</b> Without them it would go too far and leave its slides. One M2 × 5 holds each of them, and comes out if the table has to be removed. Travel to measure: <b>30.00 mm</b>.</sub></td>
<td width="50%" align="center" valign="top"><a href="../../docs/anim/montage/capteur.avif?raw=true"><picture><source type="image/avif" srcset="../../docs/anim/montage/capteur.avif"><img src="../../docs/anim/montage/capteur.webp" alt="Fit the sensor" width="100%"></picture></a><br><b>4. Fit the sensor</b><br><sub>It sits in the track floor, its wires leave at the back. Two countersunk M2 × 6 hold the cover.</sub></td>
</tr>
<tr>
<td width="50%" align="center" valign="top"><a href="../../docs/anim/montage/carte.avif?raw=true"><picture><source type="image/avif" srcset="../../docs/anim/montage/carte.avif"><img src="../../docs/anim/montage/carte.webp" alt="Dress the board, on the bench" width="100%"></picture></a><br><b>5. Dress the board, on the bench</b><br><sub>The board on its support, the cover on top, four M3 × 8. Then the cells and the tray, with four M2 × 5.</sub></td>
<td width="50%" align="center" valign="top"><a href="../../docs/anim/montage/support.avif?raw=true"><picture><source type="image/avif" srcset="../../docs/anim/montage/support.avif"><img src="../../docs/anim/montage/support.webp" alt="Screw the block under the chassis" width="100%"></picture></a><br><b>6. Screw the block under the chassis</b><br><sub>First tighten the wires in the green terminal blocks: some of their screws then sit under the chassis. Then six M2 × 5, from below. The board screws are out of reach afterwards.</sub></td>
</tr>
<tr>
<td width="50%" align="center" valign="top"><a href="../../docs/anim/montage/verin.avif?raw=true"><picture><source type="image/avif" srcset="../../docs/anim/montage/verin.avif"><img src="../../docs/anim/montage/verin.webp" alt="Fit the actuator and its fork" width="100%"></picture></a><br><b>7. Fit the actuator and its fork</b><br><sub>The actuator clips in, without screws. The fork links it to the table, with two M2 × 5: it is what pushes the table.</sub></td>
<td width="50%" align="center" valign="top"><a href="../../docs/anim/montage/passerelle.avif?raw=true"><picture><source type="image/avif" srcset="../../docs/anim/montage/passerelle.avif"><img src="../../docs/anim/montage/passerelle.webp" alt="Fit the walkway" width="100%"></picture></a><br><b>8. Fit the walkway</b><br><sub>Both brackets on the chassis, the walkway on top: eight M2 × 4, hidden underneath. The guardrail is glued.</sub></td>
</tr>
<tr>
<td width="50%" align="center" valign="top"><a href="../../docs/anim/montage/rails.avif?raw=true"><picture><source type="image/avif" srcset="../../docs/anim/montage/rails.avif"><img src="../../docs/anim/montage/rails.webp" alt="Clip the rails in" width="100%"></picture></a><br><b>9. Clip the rails in</b><br><sub>The flexible rail of the kit, or the rails of plate 8. It stops cleanly at both ends of the table.</sub></td>
<td width="50%" align="center" valign="top"><a href="../../docs/anim/montage/pieds.avif?raw=true"><picture><source type="image/avif" srcset="../../docs/anim/montage/pieds.avif"><img src="../../docs/anim/montage/pieds.webp" alt="Set the module on its legs" width="100%"></picture></a><br><b>10. Set the module on its legs</b><br><sub>The legs and their screws come from the kit. The table moves back and forth freely: the assembly is done.</sub></td>
</tr>
</table>

**Travel too short**: file the ends of the table beams very lightly. **Too long**: glue a thin shim on a stop.

## The board enclosure

<p align="center"><a href="../../docs/img/3d/boitier.jpg?raw=true"><img src="../../docs/img/web/3d/boitier.webp" alt="The board between its cover and its tray" width="100%"></a></p>
<p align="center"><em>Figure 3. The cover and the tray around the board. The LEDs, the switch and the button stay within reach.</em></p>

- **It is open on purpose.** The board warms up a little, and slows its charging above 33 °C. A closed box would hold that heat. Air comes in from the sides and leaves through the slots on top.
- **Wi-Fi.** The antenna sticks out of the cover, and ordinary plastic lets radio waves through. **Do not use carbon-filled or metal-filled filament**, which can block them. The range has not been measured with the enclosure.
- **The USB-C socket** stays within reach at the back, like the terminal blocks. A plug up to 9.5 mm thick fits.
- **The cells** are changed by removing the tray: four screws, from below, with the module upside down and the switch on `OFF`.
- **The cover and the tray are optional.** The support alone is enough to hold the board.

## The signature

<p align="center"><a href="../../docs/img/3d/signature.jpg?raw=true"><img src="../../docs/img/web/3d/signature.webp" alt="The raised MicroCoaster symbol on the base" width="100%"></a></p>
<p align="center"><em>Figure 4. The symbol on the disc of the base, as on the other models.</em></p>

The MicroCoaster name is also engraved on the cover and on the tray.

## The sensor

The housing is made for the **DRV5033AJQLPG** from Texas Instruments, a three-lead Hall-effect sensor. It works from 2.5 V, its output is open drain, and it reacts to both poles of a magnet. The `FA` version is more sensitive: too close, it may count the same pass twice.

<table>
<tr>
<td width="50%" align="center" valign="top"><a href="../../docs/img/3d/capteur-1.jpg?raw=true"><img src="../../docs/img/web/3d/capteur-1.webp" alt="The sensor in its recess, marked face up. The wires leave through the back of the track." width="100%"></a><br><sub><b>1.</b> The sensor in its recess, marked face up. The wires leave through the back of the track.</sub></td>
<td width="50%" align="center" valign="top"><a href="../../docs/img/3d/capteur-2.jpg?raw=true"><img src="../../docs/img/web/3d/capteur-2.webp" alt="The cover goes on top. It has the shape of the track floor." width="100%"></a><br><sub><b>2.</b> The cover goes on top. It has the shape of the track floor.</sub></td>
</tr>
<tr>
<td width="50%" align="center" valign="top"><a href="../../docs/img/3d/capteur-3.jpg?raw=true"><img src="../../docs/img/web/3d/capteur-3.webp" alt="Two countersunk M2 × 6 screws hold it." width="100%"></a><br><sub><b>3.</b> Two countersunk M2 × 6 screws hold it.</sub></td>
<td width="50%" align="center" valign="top"><a href="../../docs/img/3d/capteur-4.jpg?raw=true"><img src="../../docs/img/web/3d/capteur-4.webp" alt="Nothing sticks out. The magnet is detected through the plastic." width="100%"></a><br><sub><b>4.</b> Nothing sticks out. The magnet is detected through the plastic.</sub></td>
</tr>
</table>

1. Run the three wires through the slot at the back of the track. They are 1.2 mm in diameter at most.
2. Cut the leads to about 5 mm, solder the wires, insulate each joint. Solder a 100 nF capacitor between leads 1 and 2.
3. Put the sensor in, then the cover, and screw without forcing.

**The wires go to the `SENSOR 1` terminal block**, marked face towards you and leads down, from left to right: lead 1, red, to `3V`; lead 2, black, to `G`; lead 3, yellow, to `S`.

**The magnet**: an 8 × 3 mm neodymium disc, glued flat in the middle, under the train, 3 to 6 mm from the centre rib of the track. By calculation, detection is then reliable up to about 0.5 m/s. A faster train needs a longer magnet: the program ignores a pass shorter than 20 ms.

<a href="../../docs/en/commissioning.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/en/img/boutons/mise-en-service-dark.svg"><img src="../../docs/en/img/boutons/mise-en-service.svg" alt="Commissioning the board" height="40"></picture></a>&nbsp; <a href="../../hardware/manuel/Manual_SwitchTrack_v1.0_EN.pdf"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/en/img/boutons/manuel-dark.svg"><img src="../../docs/en/img/boutons/manuel.svg" alt="Manual (PDF)" height="40"></picture></a>

## The parts one by one

The `pieces/` folder contains the 34 parts as STL, each in the orientation it prints in. Clicking a file shows it in 3D on GitHub. The `entier/` folder contains the one-piece parts, at their place in the module, for a large machine, a printing service or a rework.

<a href="../pieces/"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/en/img/boutons/pieces-stl-dark.svg"><img src="../../docs/en/img/boutons/pieces-stl.svg" alt="Separate parts (STL)" height="40"></picture></a>&nbsp; <a href="../entier/"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/en/img/boutons/pieces-entieres-dark.svg"><img src="../../docs/en/img/boutons/pieces-entieres.svg" alt="One-piece parts (STL)" height="40"></picture></a>

## Licence

This folder follows the licence of the repository, not that of the board.

<a href="../../LICENCE"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/en/img/boutons/licence-depot-dark.svg"><img src="../../docs/en/img/boutons/licence-depot.svg" alt="Repository licence" height="40"></picture></a>

<p align="center"><a href="#haut"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/en/img/boutons/haut-dark.svg"><img src="../../docs/en/img/boutons/haut.svg" alt="Back to top" height="40"></picture></a></p>
