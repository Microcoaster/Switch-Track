<h1 align="center" id="switch-track">Switch Track</h1>

<p align="center">
  The motorised track switch of MicroCoaster, a miniature roller coaster.<br>
  The mechanism, the control board, the firmware and the web app.
</p>

<p align="center"><a href="README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/en/img/boutons/francais-dark.svg"><img src="docs/en/img/boutons/francais.svg" alt="Français" height="40"></picture></a>&nbsp; <a href="README.en.md"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/en/img/boutons/english-actif-dark.svg"><img src="docs/en/img/boutons/english-actif.svg" alt="English" height="40"></picture></a></p>

<p align="center"><img src="docs/img/3d/module-large.jpg" alt="The switch in a layout: a small white train runs on the curved track, the green board is under the track" width="100%"></p>
<p align="center"><em>Figure 1. The Switch Track in its layout: a train takes the diverging track, above the control board.</em></p>

A small electric actuator slides a section of track by 30 mm, and the train goes straight on or takes the other branch. An ESP32 board drives the move, watches the trains and answers a web page open on a computer at home.

<p align="center"><a href="docs/anim/bascule-4k.mp4?raw=true"><picture><source type="image/avif" srcset="docs/anim/bascule.avif"><img src="docs/anim/bascule.webp" alt="The table slides from one side to the other and changes the track in line with the rails" width="100%"></picture></a></p>
<p align="center"><em>Figure 2. The table slides from <code>LEFT</code> to <code>RIGHT</code> and back, driven by the actuator rod. One track change takes 1.2 s here, the duration simulated by the bare ESP32 program.</em></p>

Clicking an animation on this page downloads its 4K version, at 60 frames per second (MP4, H.265).

| In short | |
|---|---|
| **What it is** | A track switch that changes track on command, or on its own behind the train. |
| **How it works** | A 6 V actuator pushes a table carrying two pieces of track, one straight and one curved. A detector set between the rails counts the trains and locks the table while one goes by. |
| **What is in this repository** | The v1.0 board, ready to manufacture, the ESP32 firmware, the server and its pages, the 3D model, the manual and the tools that draw every picture. |
| **Where the project stands** | Designed and simulated from end to end. The details are at the bottom of the page, in **Project status**. |

<table align="center">
<tr><th>The module</th></tr>
<tr><td align="center"><a href="#what-it-is-for"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/en/img/boutons/section-utilite-dark.svg"><img src="docs/en/img/boutons/section-utilite.svg" alt="What it is for" height="40"></picture></a>&nbsp; <a href="#how-it-switches"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/en/img/boutons/section-bascule-dark.svg"><img src="docs/en/img/boutons/section-bascule.svg" alt="How it switches" height="40"></picture></a>&nbsp; <a href="#the-mechanism-and-its-assembly"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/en/img/boutons/section-mecanisme-dark.svg"><img src="docs/en/img/boutons/section-mecanisme.svg" alt="The mechanism and its assembly" height="40"></picture></a></td></tr>
<tr><th>The board</th></tr>
<tr><td align="center"><a href="#the-control-board"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/en/img/boutons/section-carte-dark.svg"><img src="docs/en/img/boutons/section-carte.svg" alt="The control board" height="40"></picture></a>&nbsp; <a href="#power"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/en/img/boutons/section-energie-dark.svg"><img src="docs/en/img/boutons/section-energie.svg" alt="Power" height="40"></picture></a>&nbsp; <a href="#charging"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/en/img/boutons/section-charge-dark.svg"><img src="docs/en/img/boutons/section-charge.svg" alt="Charging" height="40"></picture></a>&nbsp; <a href="#connectors-leds-and-buttons"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/en/img/boutons/section-prises-dark.svg"><img src="docs/en/img/boutons/section-prises.svg" alt="Connectors, LEDs and buttons" height="40"></picture></a>&nbsp; <a href="#the-esp32-pinout"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/en/img/boutons/section-brochage-dark.svg"><img src="docs/en/img/boutons/section-brochage.svg" alt="The pinout" height="40"></picture></a></td></tr>
<tr><th>The software</th></tr>
<tr><td align="center"><a href="#the-firmware"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/en/img/boutons/section-firmware-dark.svg"><img src="docs/en/img/boutons/section-firmware.svg" alt="The firmware" height="40"></picture></a>&nbsp; <a href="#the-web-app"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/en/img/boutons/section-web-dark.svg"><img src="docs/en/img/boutons/section-web.svg" alt="The web app" height="40"></picture></a>&nbsp; <a href="#the-protocol"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/en/img/boutons/section-protocole-dark.svg"><img src="docs/en/img/boutons/section-protocole.svg" alt="The protocol" height="40"></picture></a>&nbsp; <a href="#security"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/en/img/boutons/section-securite-dark.svg"><img src="docs/en/img/boutons/section-securite.svg" alt="Security" height="40"></picture></a></td></tr>
<tr><th>The repository</th></tr>
<tr><td align="center"><a href="#build-your-own"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/en/img/boutons/section-construire-dark.svg"><img src="docs/en/img/boutons/section-construire.svg" alt="Build your own" height="40"></picture></a>&nbsp; <a href="#what-is-in-the-repository"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/en/img/boutons/section-depot-dark.svg"><img src="docs/en/img/boutons/section-depot.svg" alt="Repository contents" height="40"></picture></a>&nbsp; <a href="#making-the-pictures-again"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/en/img/boutons/section-images-dark.svg"><img src="docs/en/img/boutons/section-images.svg" alt="Making the pictures" height="40"></picture></a>&nbsp; <a href="#project-status"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/en/img/boutons/section-etat-dark.svg"><img src="docs/en/img/boutons/section-etat.svg" alt="Project status" height="40"></picture></a>&nbsp; <a href="#licences"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/en/img/boutons/section-licences-dark.svg"><img src="docs/en/img/boutons/section-licences.svg" alt="Licences" height="40"></picture></a></td></tr>
</table>

## What it is for

MicroCoaster is a miniature roller coaster, with printed rails and small trains. The Switch Track is where the track splits in two. In the layout below, the straight track climbs a *spike*, a vertical dead-end track: the train goes up it backwards, rolls down and leaves forwards.

<p align="center"><img src="docs/img/3d/circuit.jpg" alt="A miniature layout: the switch in the middle, a vertical track behind it and a loop to the side" width="100%"></p>
<p align="center"><em>Figure 3. The module in a layout: the straight track climbs the spike, the other branch leaves to the side.</em></p>

That is why the switch is needed. Once the train has gone by, the table changes track behind it, and it does not return the way it came. The module knows four patterns, set by two numbers:

| Situation | Passes before, then after | What happens |
|---|:---:|---|
| **Pass, then reverse** | 1 then 1 | The train goes by and stops further on. The table changes behind it. It returns by the other track. |
| **Spike behind the train** | 1 then 2 | The table changes behind the train. It backs up into the spike, then leaves forwards. |
| **Back and forth, then exit** | 2 to 9 then 1 | The train runs several times on the same track, then the table opens the exit. |
| **Alternating** | 1 then 0 | The table changes track after every train. |

## How it switches

The table carries two tracks side by side. The actuator pushes or pulls it, and one of the two ends up in line with the rails. The project calls these positions `LEFT` and `RIGHT` everywhere: on the board, in the firmware and on screen.

<p align="center">
  <img src="docs/img/3d/table-left.jpg" alt="The switch from above, table to the left, straight track in line" width="49%">
  <img src="docs/img/3d/table-right.jpg" alt="The switch from above, table to the right, curved track in line" width="49%">
</p>
<p align="center"><em>Figure 4. The table slides 30 mm. On the left, table at <code>LEFT</code>: the train goes straight on. On the right, table at <code>RIGHT</code>: the curved track joins the diverging branch. A train can run either way. The detector, a small light plate between the rails, sits on the common side.</em></p>

In **manual** mode, the module changes track on command, then reports back. In **automatic** mode, it counts the passes and runs its sequence alone. Either way, it refuses to move while a train is on the switch.

The animation follows the "spike behind the train" sequence. The train arrives by the diverging track and leaves on the common side. The table moves to `LEFT`, the train backs up into the spike, rolls down and leaves. The table then returns to `RIGHT`.

<p align="center"><a href="docs/anim/cycle-4k.mp4?raw=true"><picture><source type="image/avif" srcset="docs/anim/cycle.avif"><img src="docs/anim/cycle.webp" alt="A train crosses the switch, the table changes track, the train backs up the vertical track then leaves" width="100%"></picture></a></p>
<p align="center"><em>Figure 5. One full cycle: the train crosses the switch, the table changes track behind it, it backs up into the spike, rolls down and leaves, then the table returns. This is an animation: the train's speed is not a measurement.</em></p>

## The mechanism and its assembly

The 3D model uses the parts of the MicroCoaster kit: rails, legs, ground plates, switch block and actuator. The board is placed in it part by part, from its manufacturing files.

**The table** is the only part that moves, with the actuator rod. It carries the two tracks and slides on a fixed frame, held by four legs on a base. The walkway, behind the track, does not move. This is what figure 2 shows.

**The board** hangs under the track, in a printed support that three lugs screw to the frame. Four M3 screws hold it. Its two cells are underneath, over empty space, and its connectors open towards the rear of the module. The ESP32 antenna points towards the actuator: keep the wires away from it, they shorten the Wi-Fi range.

<p align="center"><img src="docs/img/3d/carte-montee.jpg" alt="The rear of the module, the board housed in its support under the track" width="100%"></p>
<p align="center"><em>Figure 6. Rear of the module: the board and its cells sit in the support under the frame, connectors facing out.</em></p>

**The actuator** has two wires and its own end stops: at the end of its travel, it cuts out by itself. Its wires make a soft loop behind the board, up to the `ACTUATOR` terminal.

<p align="center">
  <img src="docs/img/3d/verin.jpg" alt="The electric actuator under the table, rod extended" width="49%">
  <img src="docs/img/3d/verin-right.jpg" alt="The electric actuator under the table, rod retracted" width="49%">
</p>
<p align="center"><em>Figure 7. The actuator from the side, with legs, base and board hidden. On the left, rod extended, table at <code>LEFT</code>; on the right, rod retracted, table at <code>RIGHT</code>.</em></p>

**The detector** sits flush at the bottom of the track, between the rails, on the common side: every train goes past it, whichever branch it uses. It sees the magnet fixed under the train. Its three wires run down behind the board, to the `SENSOR 1` terminal.

<p align="center"><img src="docs/img/3d/detecteur.jpg" alt="The module from behind, a small detector between the rails and its three wires down to the board" width="100%"></p>
<p align="center"><em>Figure 8. The train detector sits between the rails, at the entrance of the switch. Its three wires go to the green terminal; the two actuator wires, to the blue one. The walkway is hidden to show it.</em></p>

**The wiring** comes down to five wires:

| Wire | Connector | Terminal |
|---|---|---|
| Actuator, red | `ACTUATOR` | `OUT2`, on the left with the connectors at the top |
| Actuator, black | `ACTUATOR` | `OUT1`, on the right |
| Detector, yellow | `SENSOR 1` | `S`, the signal |
| Detector, red | `SENSOR 1` | `3V`, the supply |
| Detector, black | `SENSOR 1` | `G`, ground |

## The control board

A single board does everything: it powers the actuator, charges and protects the cells, reads the detectors and the buttons, and carries the ESP32. The connectors are on one edge, the LEDs and the controls on the other.

<p align="center"><img src="docs/img/3d/carte-dessus.jpg" alt="The control board from above, with all its parts" width="100%"></p>
<p align="center"><em>Figure 9. The v1.0 control board from above: ESP32 on the left, connectors along the top, LEDs and power switch along the bottom.</em></p>

| | The board in figures |
|---|---|
| **Size** | 100 × 60 mm, 1.6 mm thick, about 32 mm high with the cells |
| **Mounting** | 4 holes of 3.2 mm, 92 × 53 mm between centres |
| **Circuit** | 4 copper layers, 726 vias, 130 nets |
| **Parts** | 232: 205 on top and 27 underneath (the two cell holders, the temperature probe and 24 small parts) |
| **Microcontroller** | ESP32-WROOM-32E, 8 MB of memory, Wi-Fi and Bluetooth |
| **Power supply** | 5 V USB-C, or two 18650 cells in series, 6.0 to 8.4 V |
| **Actuator** | 6 V, current limited to 1.1 A |
| **Solder mask** | any colour the manufacturer offers; the green in the pictures is only an example |

Each function has its own area, framed and named on the circuit. On a phone, tap a diagram to open it full size.

<a href="docs/en/img/schemas/reperes.png?raw=true">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/en/img/schemas/reperes-dark.png">
  <img src="docs/en/img/schemas/reperes.png" alt="Top view of the board, each functional area linked to its name" width="100%">
</picture>
</a>
<p align="center"><em>Figure 10. The functions of the board, each with its part reference. The named parts are lit, the rest is dimmed. The ESP32 antenna overhangs on the left; both cells are underneath.</em></p>

<details>
<summary><b>The main chips</b></summary>

<br>

| Reference | Chip | What it does |
|---|---|---|
| `U1` | ESP32-WROOM-32E | Runs the program. |
| `U10` | DRV8876 | H-bridge: powers the actuator both ways and measures its current. |
| `U101` | BQ25886 | Charges the two cells from USB, and powers the whole board. |
| `U4` | TPS62130 | Makes the 3.3 V. |
| `U7` | TPS259571 | Electronic fuse, 2 A, for the whole board. |
| `U20` | HY2120 | Cuts the cells off on overcharge, deep discharge or short circuit. |
| `U21` | HY2120 | Second supervisor: stops the charge if a cell climbs too high, without the ESP32. |
| `U22` | LM393 | Reads what the USB port can give, and sets the charger to it. |
| `U102`, `U103` | HY2213 | Balance the two cells. |
| `U9` | CP2102N | Connects the USB port to the ESP32. |

</details>

<p align="center"><img src="docs/img/3d/carte-detail.jpg" alt="Close-up of the board, the ESP32 in the foreground" width="100%"></p>
<p align="center"><em>Figure 11. The board up close: the ESP32 in the foreground; at the back, the H-bridge, next to the 470 µF capacitor and the <code>ACTUATOR</code> terminal.</em></p>

### Dimensions

To design an enclosure, allow 32 mm in height and leave the antenna clear: it overhangs the edge. The cells, under the board, account for most of the thickness.

<a href="docs/en/img/schemas/cotes.svg?raw=true">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/en/img/schemas/cotes-dark.svg">
  <img src="docs/en/img/schemas/cotes.svg" alt="Dimensioned drawing of the board, top view and end view" width="100%">
</picture>
</a>
<p align="center"><em>Figure 12. Board dimensions in millimetres: from above on the left, from its right-hand end on the right, cells on the right. Connector and control positions are counted from the left edge; the holes sit 4 mm and 3.5 mm from the edges, and the corners have a 2 mm radius. Dotted lines show the cell holders, under the board. Heights marked ≈ come from the 3D model, with the cells fitted.</em></p>

<p align="center"><img src="docs/img/3d/carte-dessous.jpg" alt="The underside of the board, with two cylindrical cells in their holders" width="100%"></p>
<p align="center"><em>Figure 13. The underside of the board carries the two 18650 holders and their cells, fitted head to tail.</em></p>

<p align="center"><a href="docs/anim/carte-4k.mp4?raw=true"><picture><source type="image/avif" srcset="docs/anim/carte.avif"><img src="docs/anim/carte.webp" alt="The board turns around and shows both sides" width="100%"></picture></a></p>
<p align="center"><em>Figure 14. The control board in 3D, through one full turn: components and connectors on one side, the two cells on the other.</em></p>

### The four layers

The copper is spread over four sheets. Power tracks are 1.2 mm wide almost everywhere; the finest ones are 0.15 mm.

| Layer | What it carries |
|---|---|
| **1**, top | The components, power and signals |
| **2**, inner | One unbroken ground plane |
| **3**, inner | Signals and part of the 3.3 V |
| **4**, bottom | The power from the cells and USB, and signals |

<p align="center"><a href="docs/en/anim/couches-4k.mp4?raw=true"><picture><source type="image/avif" srcset="docs/en/anim/couches.avif"><img src="docs/en/anim/couches.webp" alt="The board opens level by level, from the components to the cells, then closes again" width="540"></picture></a></p>
<p align="center"><em>Figure 15. The board opens level by level, then goes back together, in the real order: components, green solder mask and silkscreen, four copper layers, bottom solder mask, holders and cells. The gaps are enlarged, the circuit board itself is only 1.6 mm thick.</em></p>

<p align="center"><a href="docs/en/img/schemas/couches.png"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/en/img/boutons/couches-image-dark.svg"><img src="docs/en/img/boutons/couches-image.svg" alt="Exploded view, still" height="40"></picture></a>&nbsp; <a href="docs/en/anim/couches-4k.mp4?raw=true"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/en/img/boutons/couches-video-dark.svg"><img src="docs/en/img/boutons/couches-video.svg" alt="4K video, to download" height="40"></picture></a></p>

The board was reviewed several times, then its files were checked: 0 errors in the electrical check of the schematic, 0 errors in the check of the layout, and 130 nets out of 130 found again in the copper of the Gerber files. Every choice and every correction is in the design report (in French). The board can also be viewed in 3D in a browser, once the file is downloaded: rotate it, zoom in and read the part names.

<a href="hardware/RAPPORT_SwitchTrack_v1.0.md"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/en/img/boutons/rapport-dark.svg"><img src="docs/en/img/boutons/rapport.svg" alt="Design report" height="40"></picture></a>&nbsp; <a href="hardware/vue3d/SwitchTrack_3D.html"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/en/img/boutons/vue3d-dark.svg"><img src="docs/en/img/boutons/vue3d.svg" alt="Board in 3D, to download" height="40"></picture></a>

## Power

The board has two sources, USB-C and the cells, joined by the charger. It powers everything else through a single line, the `BUS`. If the cable is unplugged, the board carries on with its cells, without a break.

<a href="docs/en/img/schemas/energie.svg?raw=true">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/en/img/schemas/energie-dark.svg">
  <img src="docs/en/img/schemas/energie.svg" alt="Diagram of the power path, from USB and the cells to the actuator, the sensors and the ESP32" width="100%">
</picture>
</a>
<p align="center"><em>Figure 16. The power path. USB feeds the charger; the cells fill up there, or take over. Dashed green, the two charging permissions given by the ESP32, <code>IO17</code> and <code>IO2</code>. Six of the seven LEDs run on the 3.3 V; <code>CHARGE</code> is powered by the charger. Voltages and currents are calculated values.</em></p>

The actuator is a 6 V model, and the `BUS` always sits above that. The program therefore pulses this voltage to give it **6 V on average**, on USB as well as on cells. Without cells, the USB port sets the limit: the actuator gets less, or the move is refused.

<a href="docs/en/img/schemas/sources-energie.svg?raw=true">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/en/img/schemas/sources-energie-dark.svg">
  <img src="docs/en/img/schemas/sources-energie.svg" alt="Bar table: for each USB port, the current drawn and the average voltage of the actuator, with and without cells" width="100%">
</picture>
</a>
<p align="center"><em>Figure 17. What each source allows. An empty outline shows what the port announces, or the 6 V of the actuator; the filled part, what the board draws or gives. "With cells": at least 7.0 V together and 3.4 V each. Typical calculated values.</em></p>

The board reads by itself what the USB-C port announces, and never asks for more. A charger with a USB-A socket counts as 0.5 A, whatever its power. To run **without cells**, use a 3 A USB-C adapter.

Six protections surround the cells. None depends on the firmware:

- **Overcharge, deep discharge, short circuit**: the HY2120 cuts the negative wire of the cells.
- **Second supervisor**: another circuit, `U21`, stops the charge if a cell reaches about 4.25 V.
- **Balancing**: one HY2213 per cell diverts the current above 4.20 V.
- **Reversed cell**: charging only opens if each cell is the right way round.
- **Temperature**: a probe on the board, between the two holders, reduces the charge, then suspends it. Charging is allowed from 2 to 45 °C.
- **Overcurrent**: a 5 A fuse, a resettable fuse, then the 2 A electronic fuse.

## Charging

Charging two lithium cells in series without watching each of them is dangerous. The board therefore starts from the opposite rule: **by default, it does not charge**. It takes two separate permissions, `IO17` and `IO2`, given by a program that measures each cell.

<a href="docs/en/img/schemas/charge.svg?raw=true">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/en/img/schemas/charge-dark.svg">
  <img src="docs/en/img/schemas/charge.svg" alt="How a charge runs over time: voltage of a cell, USB and the two permissions, with two close-ups of the reading at rest" width="100%">
</picture>
</a>
<p align="center"><em>Figure 18. How a charge runs, cell by cell. Each time USB is plugged in, the program tries each permission alone, then charges if each cell is at 3.00 V or more. While charging, <code>IO2</code> drops for 1.2 s at each reading at rest. Charging stops at 4.20 V and resumes below 4.15 V. A dot marks a reading that decides. Calculated sequence; in the upper part, the time axis is not to scale and the number of readings is symbolic.</em></p>

The board's own program, `carte-v1`, applies these rules. Before the first charge, it requires the cell reading to be calibrated with a multimeter. Each time USB is plugged in, it tries the two permissions one after the other: if a lock lets current through, it allows nothing. It cuts the charge during a move, an emergency stop or an update.

A full charge takes 5 to 6 hours, by calculation. It stops in any case after 12 hours, or 24 on a 0.5 A port. Above about 33 °C, it ends at 8.0 V instead of 8.4 V: this is intended, a warm cell wears less that way.

When the cells run low, the module gives a warning below 7.2 V, refuses to move below 7.0 V, then goes to sleep near 6.6 V. Only USB wakes it.

> [!IMPORTANT]
> This charging has only been tested on a PC, with **simulated** cells and charger. The first real charge is done under supervision, multimeter in hand, following the first tests of the program, part 5.
>
> <a href="docs/en/board-tests-v1.md#5-charging"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/en/img/boutons/essais-carte-dark.svg"><img src="docs/en/img/boutons/essais-carte.svg" alt="First tests on the board" height="40"></picture></a>

## Connectors, LEDs and buttons

The connector edge, seen from the front as when plugging in a cable: the order is reversed compared with the top view.

<p align="center"><img src="docs/img/3d/carte-prises.jpg" alt="The edge of the board that carries the five connectors" width="100%"></p>
<p align="center"><em>Figure 19. The connector edge, from left to right: <code>ACTUATOR</code>, <code>SENSOR 2</code>, <code>SENSOR 1</code>, <code>BUTTONS</code> and USB-C.</em></p>

<a href="docs/en/img/schemas/ports.svg?raw=true">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/en/img/schemas/ports-dark.svg">
  <img src="docs/en/img/schemas/ports.svg" alt="The five connectors of the board and the role of each of their pins" width="100%">
</picture>
</a>
<p align="center"><em>Figure 20. The five connectors, pin by pin, in the order of the top view. <code>BUTTONS</code> is a JST XH connector with a 2.5 mm pitch; both <code>SENSOR</code> connectors are 3.5 mm screw terminals, <code>ACTUATOR</code> a 5 mm one. A sensor pulls <code>S</code> to 0 V when a train passes. Voltages and currents are calculated; <code>OUT1</code> and <code>OUT2</code> are not printed on the circuit. The <code>BUTTONS</code> wires are grey because their colour is up to you.</em></p>

| Connector | What to plug in |
|---|---|
| **USB-C** | A 3 A USB-C adapter, or a computer. |
| **`BUTTONS`** | One button between `A` and `G`, another between `B` and `G`. |
| **`SENSOR 1`** | The module's train detector. |
| **`SENSOR 2`** | A second detector, optional, to know the direction or the exit of the train. |
| **`ACTUATOR`** | The two wires of the actuator. It has no plus or minus: if left and right are swapped, cross the wires. |

<details>
<summary><b>Choosing a detector, fitting the cells</b></summary>

<br>

**The detector** can be a reed switch or a Hall-effect sensor.

| Terminal | Reed switch | Hall-effect sensor |
|---|---|---|
| `S` | one wire | output |
| `3V` | nothing | supply |
| `G` | the other wire | ground |

A Hall sensor must accept 2.7 V and have an open-collector output. The common 5 V parts, `3144` or `KY-003`, are not suitable.

**The cells** are fitted head to tail. Use two of the same model, without built-in protection, each between 3.6 and 3.9 V the first time they are fitted, and less than 0.1 V apart. **No cells in a board that has not been checked**: the order to follow is in **Build your own**, further down.

| Holder | Antenna side | Opposite side |
|---|:---:|:---:|
| `BT1`, connector side | **+** | **−** |
| `BT2`, LED side | **−** | **+** |

</details>

> [!IMPORTANT]
> The three `3V` terminals share the same output: about 2.9 V and 60 mA in all. It powers the detectors, or the LED of an external button, nothing hungrier.

The opposite edge carries seven LEDs, the main switch and the `SWITCH` button:

<p align="center"><img src="docs/img/3d/commandes.jpg" alt="Close-up of the LEDs, the switch and the buttons of the board" width="100%"></p>
<p align="center"><em>Figure 21. The front edge of the board: seven LEDs, the <code>OFF</code> / <code>ON</code> switch and the <code>SWITCH</code> button; above, <code>BOOT</code> and <code>RESET</code>. The lit LEDs are an illustration.</em></p>

| LED | Colour | On | Blinking |
|---|---|---|---|
| `POWER` | white | the board is powered | |
| `CHARGE` | red | charging | charge not allowed, or fault |
| `WIFI` | green | connected to the server | slowly: waiting for its first setup; fast: no Wi-Fi or no server |
| `TRAIN` | white | train detected | |
| `ERR` | red | actuator, cell or charging fault | one flash every 2 s: weak cells |
| `LEFT` | green | straight track in line | the table is on its way |
| `RIGHT` | yellow | diverging track in line | the table is on its way |

`POWER` and `CHARGE` are driven by the circuit. The other five are driven by the `carte-v1` program. During an emergency stop, `LEFT` and `RIGHT` blink together.

| Control | Effect |
|---|---|
| `OFF` / `ON` | Turns the board on or off. On `OFF`, it does not charge and cannot be programmed. |
| `SWITCH` | Short press: changes track. Long presses are those of the bare ESP32 button, described in **The firmware**. |
| `RESET` | Restarts the ESP32. |
| `BOOT` | Held during a restart, it opens the programming mode. It erases nothing. |

## The ESP32 pinout

Every ESP32 pin used by the board, with its name, its direction and its role:

<a href="docs/en/img/schemas/brochage.svg?raw=true">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/en/img/schemas/brochage-dark.svg">
  <img src="docs/en/img/schemas/brochage.svg" alt="The ESP32 from above, each pin linked to the signal it drives or reads" width="100%">
</picture>
</a>
<p align="center"><em>Figure 22. The 39 pads of the ESP32 on the v1.0 board, seen from above, antenna at the top. The arrow gives the signal direction; a diamond marks the pins read at start-up, a circle the input-only ones. <code>NC</code>: not connected. Pad 39, dotted, is under the module.</em></p>

<details>
<summary><b>The pin table</b></summary>

<br>

| GPIO | Signal | Direction | Role | Note |
|---|---|---|---|---|
| `IO25` | `IN1` | output | Actuator, one way | PWM |
| `IO26` | `IN2` | output | Actuator, the other way | PWM |
| `IO27` | `NSLEEP` | output | Wakes the H-bridge | 1 = awake. Held at 0 by a resistor. |
| `IO16` | `N_FAULT` | input | H-bridge fault | 0 = fault |
| `IO36` | `I_SENSE` | analog | Actuator current | 2.2 V per ampere |
| `IO39` | `VBAT_SENSE` | analog | Voltage of both cells | actual voltage ÷ 5.545 |
| `IO32` | `CELL_SENSE` | analog | Voltage of the lower cell | actual voltage ÷ 2 |
| `IO34` | `BUS_SENSE` | analog | `BUS` voltage, the actuator's | actual voltage ÷ 5.545 |
| `IO35` | `USB_SENSE` | input | USB cable plugged in | 1 = plugged in |
| `IO33` | `CC_SENSE` | analog | Current the USB port announces | average of the two `CC` pins |
| `IO17` | `CHG_EN` | output | Charge, permission 1 | 1 = allowed. Held at 0 by a resistor. |
| `IO2`&nbsp;◆ | `CHG_EN2` | output | Charge, permission 2 | 1 = allowed. Held at 0 by a resistor. |
| `IO21` | `CHG_STAT` | input | Charge in progress | 0 = charging |
| `IO14` | `DET1` | input | `SENSOR 1` socket, terminal `S` | 0 = train detected |
| `IO5`&nbsp;◆ | `DET2` | input | `SENSOR 2` socket, terminal `S` | 0 = train detected |
| `IO4` | `BTN_TOGGLE` | input | `SWITCH` button | 0 = pressed |
| `IO18` | `BTN_A` | input | `BUTTONS` socket, terminal `A` | 0 = pressed |
| `IO19` | `BTN_B` | input | `BUTTONS` socket, terminal `B` | 0 = pressed |
| `IO12`&nbsp;◆ | `LED_WIFI` | output | `WIFI` LED, green | 1 = on. Must stay at 0 during start-up. |
| `IO13` | `LED_DIR` | output | `LEFT` LED, green, and `RIGHT` LED, yellow | 0 = `LEFT`, 1 = `RIGHT`, floating = both off |
| `IO15`&nbsp;◆ | `LED_STAT` | output | `ERR` LED, red, and `TRAIN` LED, white | 0 = `ERR`, 1 = `TRAIN`, floating = both off |
| `IO1` | `TXD` | output | Sends to the USB port | through the `CP2102N` converter |
| `IO3` | `RXD` | input | Receives from the USB port | through the `CP2102N` converter |
| `IO0`&nbsp;◆ | | input | `BOOT` button | 0 at start-up = programming |
| `EN` | | input | `RESET` button | 0 = ESP32 halted |
| `IO22`, `IO23` | | | Free | Not connected. |

◆ Pin the ESP32 reads at power-up. Two LEDs share each of `IO13` and `IO15`: to light both together, the program alternates very fast. `IO34`, `IO35`, `IO36` and `IO39` are inputs only, with no internal resistor. `IO6` to `IO11` serve the module's own flash and are not brought out.

</details>

<details>
<summary><b>Converting the measurements, and the pins to leave alone</b></summary>

<br>

| Quantity | Calculation | Example |
|---|---|---|
| Both cells | V(`IO39`) × 5.545 | 1.40 V → 7.76 V |
| Lower cell, `BT2` | V(`IO32`) × 2 | 1.90 V → 3.80 V |
| Upper cell, `BT1` | total − lower cell | 7.76 − 3.80 = 3.96 V |
| `BUS` voltage | V(`IO34`) × 5.545 | 1.16 V → 6.43 V |
| Actuator current | V(`IO36`) ÷ 2.2 | 1.10 V → 0.50 A |
| USB port current | V(`IO33`) | below 0.36 V: 0.5 A; up to 0.65 V: 1.5 A; above: 3 A |

Read the cell voltages with the charge stopped and the actuator at rest. Each board must be calibrated once with a multimeter, using the `calibrate` command: without that, the error can reach 0.3 V on the upper cell, and the program refuses to charge.

<a href="docs/en/protocol.md#the-commands-of-the-v10-board"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/en/img/boutons/ordres-carte-dark.svg"><img src="docs/en/img/boutons/ordres-carte.svg" alt="v1.0 board commands" height="40"></picture></a>

| Pin | What to avoid |
|---|---|
| `IO12` | No resistor to 3.3 V: at 1 during start-up, it stops the ESP32 from starting. |
| `IO33` | Never as an output: it would upset the charger's current limit. |
| `IO16`, `IO17` | No `Serial2` and no PSRAM, which use them by default. |
| `IO2` | No `LED_BUILTIN`: here, it is a charging permission. |

</details>

## The firmware

An ESP32 watches the detectors, changes the track and talks to a server on the home network. **The module decides, the server asks**: a command can be refused, and the answer always says why. Without Wi-Fi, the button, the detectors, the sequences and the lock keep working; the module reconnects on its own.

Version `1.0.0-dev.14` gives **two programs**, made from the same sources.

| Program | For | The move |
|---|---|---|
| `devkit` | A bare ESP32, a plain development kit | Simulated: it takes 1.2 s and always succeeds. |
| `carte-v1` | The v1.0 board | The real actuator, with the cells and charging. |

The `carte-v1` program has never run on a board. Its logic is tested on a PC, against a **simulated** board, actuator and cells.

> [!CAUTION]
> **Each board has its own program**: `-e devkit` for a bare ESP32, `-e carte-v1` for the board. Never put the bare ESP32 program on the board: it would announce moves the actuator does not make, and would not watch the cells.

Two safeguards limit the consequences of a mistake. The build stops if an LED or a button is placed on an actuator or charging pin. Over the network, the v1.0 board refuses a program that is not its own: its own carries the internal name of its pinout, `v1.0r2`. The cable checks nothing.

### How the board senses its actuator

The actuator has only two wires, and no position sensor. The program follows it through its **current**.

- **The arrival is checked.** At the end of its travel, the actuator cuts itself off and the current drops to zero. A cut wire would give the same thing. So the program sends two very short pulses, one each way: once arrived, the actuator only answers the other way; unplugged, it answers neither.
- **Faults stop the move**: table blocked, wire cut, stroke too long or too short, collapsing voltage, chip fault. The position becomes `unknown`, and the answer says why.
- **Self-tuning adapts the thresholds to the real actuator.** Until it has been done, and in manual mode, the table makes five or six moves by itself, in half a minute, 15 s after power-up at the earliest. The program measures the current and the duration, then works out its thresholds. If the measurements do not agree, it keeps the starting values and says so. The `tune_actuator` command runs it again.

The starting values come from a **computed model**, based on seller data sheets.

<a href="docs/en/actuator-simulation.md"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/en/img/boutons/verin-dark.svg"><img src="docs/en/img/boutons/verin.svg" alt="The simulated actuator" height="40"></picture></a>

> [!WARNING]
> Self-tuning moves the table without being asked. Until it is done, the track must be clear at every power-up. A detected train or an emergency stop delays it without cancelling it: the table then moves as soon as the track is clear, or as soon as the stop is reset.

### How the table decides to move

The module is always in one of these four states. It starts **free**, unless an emergency stop was engaged before the power cut.

| State | The table | What ends it |
|---|---|---|
| **Free** | may move | a command, the button or the sequence → **moving**<br>a pass is detected → **locked by a train**<br>a stop → **emergency stop** |
| **Moving** | is on its way, and refuses another command | the table has arrived, or a fault has stopped it → **free**<br>a stop → **emergency stop** |
| **Locked by a train** | does not start | the track is clear → **free**<br>a stop → **emergency stop** |
| **Emergency stop** | no longer moves, actuator cut off | the reset → **free**, or **locked** if the train is still there |

In automatic mode, a pass starts the sequence: count, wait for the track to clear, change track, count again, wait, return.

### What protects the trains

- **A train locks the table** until it has cleared.
- **The emergency stop comes first.** It cuts the move, survives a power cut, and nothing starts again by itself at the reset: the first pass is counted, but does not start a sequence.
- **A doubtful position is reported.** Power cut or stop in the middle of a move: the position becomes `unknown`, and no sequence starts before a new command.
- **A command received twice** is executed only once.
- **A train that does not return** does not block the module: the sequence is dropped after an adjustable delay.
- **A failed update** brings the old program back.

> [!WARNING]
> The module sees a magnet going by, not a train standing still. And an emergency stop sent over the network can get lost, if the Wi-Fi drops for instance: it must never be the only way to stop the module.

### Build, test, flash

Python (`python.org`) is needed, and PlatformIO (`platformio.org`), which installs with it:

```sh
pip install platformio
```

Then, from the root of the repository:

```sh
# build both programs
python -m platformio run -e devkit -e carte-v1

# flash a bare ESP32
python -m platformio run -e devkit -t upload

# read the serial port: the module code is shown there at start-up
python -m platformio device monitor
```

> [!CAUTION]
> **Before flashing `carte-v1` to the v1.0 board: switch the board off, remove the cells and disconnect the actuator.** Once an actuator is connected, the table will move by itself, 15 s after power-up at the earliest, for its self-tuning. The full order is in **Build your own**, further down.

Once the cells are out and the actuator is disconnected:

```sh
# flash the v1.0 board
python -m platformio run -e carte-v1 -t upload
```

The logic does not depend on the ESP32. It is tested on a PC, with nothing plugged in:

```sh
# 166 tests of the simulated board, 355 checks of the circuit
python -m platformio test -e native
```

A C++ compiler is needed. On Windows, without `g++`, `pip install ziglang` is enough: the tests use it by themselves. With it, the first build sometimes fails. That is not a failed test: run the same command again.

With `g++`, the 355 checks of the circuit also run alone, without PlatformIO:

```sh
g++ -std=c++17 -Wall -Wextra -o test_circuit test/test_circuit.cpp src/circuit.cpp
./test_circuit
```

| Program | Room taken in its slot | RAM |
|---|---|---|
| `devkit` | 61.7% | 18.5% |
| `carte-v1` | 37.4% | 18.8% |

On every pull request, GitHub runs these tests and both builds again.

<details>
<summary><b>The files of <code>src/</code></b></summary>

<br>

| File | Role | Common to all modules |
|---|---|---|
| `main.cpp` | The conductor: receives commands, answers, publishes the state, reads the button. | partly |
| `guard.h` | Who gets through: sorting of command numbers, settings allowed during a stop, wrong codes. | yes |
| `config.h` | What is kept in memory: identifier, code, settings, position. | partly |
| `link.cpp` | Wi-Fi, MQTT link, setup network. | yes |
| `pairing.cpp` | First setup over Bluetooth. | yes |
| `updater.cpp` | Update over the network, trial, rollback. | yes |
| `circuit.cpp` | The circuit logic: passes, sequence, lock. | no |
| `switch_track.cpp` | The switch: commands, move, train present, emergency stop. | no |
| `button.h`, `lights.h` | The gestures of the button, what the LEDs show. | partly |
| `sensors.cpp` | The two detectors, read by interrupt. | no |
| `board.h`, `board_devkit.h`, `board_v1.h`, `pin_rules.h` | The pins of each board, and the rule that protects those of the actuator and charging. | no |
| `image_tag.h` | The tag that says which board a program is for. | yes |
| `mover.h` | What moves the table: the real actuator, or the simulated move. | no |
| `actuator.cpp`, `current_sense.h`, `tuner.cpp` | v1.0 board: the actuator, the reading of its current, self-tuning. | no |
| `battery.cpp`, `charger.cpp` | v1.0 board: the cells and their charge. | no |
| `supply.h` | v1.0 board: what the USB port gives, and the voltage allowed to the actuator. | no |
| `power.cpp`, `power_v1.cpp` | v1.0 board: the rules that link actuator, cells and charge, then the pins and the guards. | no |

</details>

<details>
<summary><b>The button, and the pins of the bare ESP32</b></summary>

<br>

The button is `BOOT` on a bare ESP32, `SWITCH` on the v1.0 board. The blue LED, or the `WIFI` LED, goes off at 2 s and flickers at 5 s: that is when to release.

| Press | Effect |
|---|---|
| Short | Changes track. |
| 2 to 5 s | Resets after an emergency stop. Otherwise, declares the track clear. |
| 5 to 10 s | Turns Bluetooth back on for 2 minutes, to change the Wi-Fi. |
| 10 s | Erases the settings. The module code is kept, and so are the cell calibration and the actuator thresholds. |

On the v1.0 board, the external buttons `A` and `B` ask for the left track and the right one.

The pins of the bare ESP32:

| Pin | Role |
|---|---|
| `IO0` | `BOOT` button |
| `IO2` | Blue LED. Slow blink: waiting for its settings. Fast: no Wi-Fi or no server. Steady: connected. |
| `IO14`, `IO5` | Detectors 1 and 2, active when connected to ground |
| `IO13`, `IO15` | `LEFT` and `RIGHT` LEDs, optional, on at 1 |

</details>

<details>
<summary><b>The second detector</b></summary>

<br>

| Setting | Where it sits | What it adds |
|---|---|---|
| `off` | Nowhere | The module counts the passes, without knowing their direction. |
| `zone` | On the other side of the table | The module knows when the train enters and when it is out. |
| `direction` | On the same track as the first, right next to it | The direction of the pass. |
| `release` | Far along the layout | The train is gone for good: the table can return. |

</details>

<details>
<summary><b>Adding a function</b></summary>

<br>

An example followed end to end in a copy of the repository: `reset_count`, a command that resets the pass counter.

1. **The action.** In `src/circuit.h`, next to `count()`: `void clearCount() { count_ = 0; }`. In `src/switch_track.h`: `void clearCount() { seq_.clearCount(); }`.
2. **The command.** In `onCommand()` of `src/main.cpp`:

   ```cpp
   } else if (!strcmp(cmd, "reset_count")) {
     if (track.busy()) {
       sendAck(id, "rejected", "busy");
     } else {
       track.clearCount();
       stateDirty = true;          // publishes state again
       sendAck(id, "done");
     }
   ```

3. **The right to pass.** In `tools/banc/gardes.js`, add `'reset_count'` to `SANS_CHAMP`. Without this line, the server refuses the command. A command with fields is checked in `valideOrdre()`.
4. **The simulated module.** The same command in `tools/banc/faux-module.js`.
5. **The tests.** One case in `test/test_circuit.cpp`, another in `tools/banc/essais.js`.
6. **The button.** From a page of the web app: `commande(m, { cmd: 'reset_count' })`, from `tools/poste/ordres.js`.
7. **The document.** One line in `docs/protocole.md` and its twin in `docs/en/protocol.md`.

</details>

<details>
<summary><b>Adding a type of module</b></summary>

<br>

The common base (Wi-Fi, messages, first setup, updates) serves every MicroCoaster module. A new module changes the mechanics, not the link.

1. **Start from `src/`.** Keep `guard.h`, `link`, `pairing`, `updater`, `image_tag.h` and most of `config.h`. Replace `switch_track` and `circuit` with the mechanics of the new module. Another board needs its own `board_….h` file and its target in `platformio.ini`.
2. **Give it a two-letter prefix** in `config.h`: `MC-ST-…` becomes `MC-XX-…`. The server accepts any prefix of two capital letters.
3. **Say what it is**: `type` and `name` in `sendStatus()` (`main.cpp`), `type`, `name` and Bluetooth name in `pairing.cpp`, name of the setup network in `link.cpp`.
4. **Choose what `state` contains.** Keep `stopped`, `lock`, `rssi` and `uptime`: the pages use them.
5. **Declare its commands and settings** in `tools/banc/gardes.js`.
6. **Show it**: one line in `TYPES` (`tools/poste/regles.js`), then a view of its own.

A module of an unknown type already appears in the lists, with the emergency stop, the name, the Wi-Fi, the update and the removal.

</details>

## The web app

A single Node.js program runs on a computer at home. It receives the messages of the modules and serves the pages. There is no account and no internet. The pages are in French.

| Who | Talks to | For | Port |
|---|---|---|---|
| **The browser** | the server, both ways | the pages, the commands and the state of the modules | 8080 |
| **Each module** | the server, both ways | the MQTT messages: commands, answers, state | 1883 |
| **Each module** | the server | downloading an update | 8081 |

The modules do not talk to each other. The browser only talks directly to a module for its first setup, over Bluetooth or on the module's own settings page.

### Starting it

Node.js 22.19 or later is needed (`nodejs.org`).

```sh
cd tools/banc
npm ci --ignore-scripts      # once only
npm start
```

Without hardware, a simulated module starts in a second terminal. Its number is `MC-ST-FA0001` and its code `12345678`:

```sh
cd tools/banc
npm run faux-module
```

Then open this address in a browser:

```text
http://localhost:8080/poste/boitiers.html
```

With `?demo=1` added at the end, the page shows ten made-up modules, with nothing plugged in.

### Adding a module

First setup goes over Bluetooth, in Chrome or Edge, with **Ajouter un module** (add a module) at the top right. The page finds the module, then asks for three things: its eight-digit code, the Wi-Fi to join and a name.

**The code** is drawn at random the first time the module starts, then never changes. The module shows it at every start on its serial port (`python -m platformio device monitor`), and nowhere else. Write it on a label stuck to the module: this is the "code de l'étiquette" (code on the label) the page asks for.

<p align="center">
  <img src="docs/img/interface/ajouter-code.png" alt="Window for adding a module: entering the eight-digit code" width="32%">
  <img src="docs/img/interface/ajouter-wifi.png" alt="Window for adding a module: list of Wi-Fi networks" width="32%">
  <img src="docs/img/interface/ajouter-pret.png" alt="Window for adding a module: the module is ready, field for its name" width="32%">
</p>
<p align="center"><em>Figure 23. Adding a module: its eight-digit code, the Wi-Fi network picked among those it can hear, then its name once it is connected to the server.</em></p>

Without Bluetooth, on an iPhone for instance, a module that knows no Wi-Fi creates its own network, with a settings page.

### Driving

Each module has its operator box. The circuit page shows them all; a click opens the one of a module.

<p align="center"><img src="docs/img/interface/circuit.png" alt="Web page showing ten small operator boxes, one per module" width="100%"></p>
<p align="center"><em>Figure 24. The circuit page: each module is a miniature operator box showing its current track. Here, ten simulated modules, one offline and one in emergency stop.</em></p>

`LEFT` and `RIGHT` choose the track. A light changes when the module has confirmed, never on the click. `MODE` goes from manual to automatic. `VOIE LIBRE` (track clear), held for one second, tells the module that the train is gone.

<p align="center"><img src="docs/img/interface/boitier.png" alt="Operator box on screen: the switch from above, two track buttons, a selector and a red mushroom button" width="100%"></p>
<p align="center"><em>Figure 25. A module's operator box: the switch from above, the <code>LEFT</code> and <code>RIGHT</code> tracks, the mode, <code>VOIE LIBRE</code> (track clear) and the emergency stop.</em></p>

The red mushroom button acts as soon as it is pressed. Holding it for one second resets it.

<p align="center"><img src="docs/img/interface/boitier-arret.png" alt="The same box, emergency stop engaged, track buttons off" width="100%"></p>
<p align="center"><em>Figure 26. Emergency stop engaged: the track controls stay off until it is reset.</em></p>

### Setting it up

The box opens in two steps, like a book. The latch, on the right, opens the door on the sequence. A second latch, on the right of the sequence, opens a second panel on the module. At each opening, the view moves closer to the inside. Pressing the open part, on the left, or the Escape key, goes back one level.

In the sequence, nothing goes to the module before **APPLIQUER** (apply).

<p align="center"><img src="docs/img/interface/boitier-sequence.png" alt="The box, door open: the track drawing with the places of the second detector, the start, the passes and the wait" width="100%"></p>
<p align="center"><em>Figure 27. Door open, the sequence: where the second detector sits and how the automatic mode runs.</em></p>

<p align="center"><img src="docs/img/interface/boitier-module.png" alt="The box, second panel open: the server link, the Wi-Fi, the update, the name and the removal of the module" width="100%"></p>
<p align="center"><em>Figure 28. Second panel open, the module: server link, name, Wi-Fi, update and removal.</em></p>

With the factory settings, the automatic sequence starts with the table on `RIGHT`. In automatic mode with the table on `LEFT`, the display shows "Mauvais départ" (wrong start): change track, or change `DÉPART` (start).

<p align="center">
  <img src="docs/img/interface/circuit-telephone.png" alt="The circuit page on a phone screen" width="26%">
  <img src="docs/img/interface/boitier-telephone.png" alt="A module's operator box on a phone screen" width="42.4%">
</p>
<p align="center"><em>Figure 29. The same two pages at phone width.</em></p>

<details>
<summary><b>Other screens</b></summary>

<br>

<p align="center"><img src="docs/img/interface/boitier-hors-ligne.png" alt="The box of an offline module, grey picture and lights out" width="100%"></p>
<p align="center"><em>Figure 30. Module offline: the picture turns grey and the lights go out.</em></p>

<p align="center"><img src="docs/img/interface/boitier-mise-a-jour.png" alt="The second panel open during an update, progress shown on the display" width="100%"></p>
<p align="center"><em>Figure 31. An update in progress, in demo mode: the display shows how far it has got.</em></p>

<p align="center"><img src="docs/img/interface/pupitre.png" alt="The first console, with the 3D model of the switch and its buttons" width="100%"></p>
<p align="center"><em>Figure 32. The first console, with the live 3D model.</em></p>

<p align="center"><img src="docs/img/interface/banc.png" alt="The test bench page, with the list of messages exchanged" width="100%"></p>
<p align="center"><em>Figure 33. The test bench page: commands sent to a simulated module and its replies.</em></p>

</details>

The same server also provides the test bench, which shows every message, and the first console, in 3D. Their guides are in French.

<a href="tools/banc/README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/en/img/boutons/banc-dark.svg"><img src="docs/en/img/boutons/banc.svg" alt="Server and test bench" height="40"></picture></a>&nbsp; <a href="tools/poste/README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/en/img/boutons/poste-dark.svg"><img src="docs/en/img/boutons/poste.svg" alt="Driving console" height="40"></picture></a>&nbsp; <a href="tools/pupitre/README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/en/img/boutons/pupitre-dark.svg"><img src="docs/en/img/boutons/pupitre.svg" alt="First console" height="40"></picture></a>

The tests of the pages and of the server run from the root of the repository:

```sh
node tools/poste/regles.test.js     # 29 tests: what the page shows
node tools/poste/gestes.test.js     # 12 tests: holding, stopping
node tools/banc/securite.js         # 311 checks of the server
```

## The protocol

The modules and the server talk over **MQTT**, with small **JSON** messages. Each module has an identifier, taken from the address of its ESP32, and its own topics: `mc/v1/MC-ST-A1B2C3/…`

| Topic | Direction | Content |
|---|---|---|
| `status` | module → server | It is there, its type, its version. |
| `state` | module → server | Track, move, train, lock. At every change and every 30 s. |
| `config` | module → server | Its settings. |
| `cmd` | server → module | A command, with a number that is never used again. |
| `ack` | module → server | The answer: `accepted`, `done`, `rejected` or `failed`, with the reason. |
| `event` | module → server | A fact, for example a train going by. |

Changing track, from the command to the result, then the same command refused because a train is there:

```text
cmd  {"id":"c3","cmd":"set_position","position":"right"}
ack  {"id":"c3","status":"accepted","position":"left"}
ack  {"id":"c3","status":"done","position":"right"}

cmd  {"id":"c10","cmd":"set_position","position":"toggle"}
ack  {"id":"c10","status":"rejected","reason":"train","position":"left"}
```

The state of a module while it changes track:

```json
{
  "position": "left", "moving": true, "target": "right",
  "train": false, "trainCount": 0, "stopped": false, "lock": "none",
  "rssi": -58, "uptime": 3
}
```

A module that disappears is declared absent after about 6 s. All the commands, the settings, the Bluetooth dialogue and the updates are described in the full protocol.

<a href="docs/en/protocol.md"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/en/img/boutons/protocole-dark.svg"><img src="docs/en/img/boutons/protocole.svg" alt="Full protocol" height="40"></picture></a>

## Security

The end user is not meant to program the board. Protections come first in the software.

| What is protected | How |
|---|---|
| **Driving the modules** | By default, the pages only open on the server's own computer. No other site open in the browser can send them a command. |
| **Posing as a module** | Each module has an eight-digit code. The server keeps only a fingerprint of it and blocks after ten wrong codes. |
| **Writing to a module** | A module only publishes on its own topics. Only the server sends commands, rebuilt field by field. |
| **Changing its Wi-Fi, erasing it** | The module demands its code. Over Bluetooth, ten wrong codes block it for 5 minutes. |
| **Replacing its program over the network** | The update comes from the server. The module checks its SHA-256 fingerprint, tries it for 10 s, and goes back to the old program if it fails. It also refuses the program of another board: this prevents a mistake, not malice. |
| **Charging the cells** | Nothing charges without two separate permissions. The circuit itself enforces it. Calibrating, setting or waking this part requires the module code. |

The limits are known. Nothing is encrypted: the code and the Wi-Fi password travel in clear, and this protocol is made for a home network. The fingerprint of an update protects against a damaged file, not a malicious one, because it is not signed. Finally, the USB port stays open: whoever holds the board can put another program on it.

**Locking the board itself.** The ESP32 can do it, and these locks were studied:

| ESP32 lock | What it brings |
|---|---|
| **Secure Boot** | The ESP32 only starts a program signed with the right key. |
| **Flash encryption** | The program and the settings can no longer be read from outside. |
| **Closing the USB programming mode** | The cable no longer allows anything to be written. |

They are feasible on this board. They also burn fuses inside the ESP32, with no way back: one mistake or one lost key, and the board can never be programmed again. They are therefore **not enabled**. The question will come up if the module goes to production.

## Build your own

> [!CAUTION]
> **No cells in a board that has not been checked.** Between the cells and their first fuse, a bad solder joint makes a short that nothing stops: it can start a fire. The ohmmeter first, the cells afterwards.

1. **Read the manual**: the board, its limits, its commissioning and its assembly.

   <a href="hardware/manuel/Manual_SwitchTrack_v1.0_EN.pdf"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/en/img/boutons/manuel-dark.svg"><img src="docs/en/img/boutons/manuel.svg" alt="Manual (PDF)" height="40"></picture></a>

2. **Order the board.** The files in `hardware/fabrication/` are in JLCPCB format: the Gerber for the circuit, the parts list (`BOM`) and the placement (`CPL`) for assembly. Choose 4 layers, 1.6 mm, ENIG finish, "Standard" assembly on both sides, and any solder-mask colour. The thinnest strip of solder mask is 0.149 mm; JLCPCB asks for 0.13 mm in black or white, and 0.10 mm in the other colours. Add these remarks to the order:

   ```text
   Solder mask bridge is required.
   ESP32 antenna overhangs the board edge on purpose.
   ```

   <a href="hardware/fabrication/"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/en/img/boutons/fabrication-dark.svg"><img src="docs/en/img/boutons/fabrication.svg" alt="Manufacturing files" height="40"></picture></a>

3. **Check the placement before paying.** This is where the direction of every polarised part is checked. Compare the manufacturer's picture with the "Orientation of the parts" table of the manual, section 4.2, then go through the list in the report (in French). The drawing `PCB_SwitchTrack_v1.0.pdf` shows neither pin 1 nor the polarities: it is no use for this check.

   <a href="hardware/RAPPORT_SwitchTrack_v1.0.md#6-contrôles-avant-de-payer-chez-jlcpcb"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/en/img/boutons/rapport-controles-dark.svg"><img src="docs/en/img/boutons/rapport-controles.svg" alt="Checks before paying" height="40"></picture></a>

4. **Check the bare board, then commission it**, lying on a table, with the commissioning sheet, to read here or to print. It starts with the ohmmeter, with nothing plugged in. Then come USB, the cells, charging, and the actuator last. Its test program does nothing by itself: it serves to check the board, not to run it.

   <a href="hardware/en/TEST_SHEET_SwitchTrack_v1.0.md"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/en/img/boutons/fiche-dark.svg"><img src="docs/en/img/boutons/fiche.svg" alt="Commissioning sheet" height="40"></picture></a>&nbsp; <a href="hardware/manuel/Commissioning_sheet_SwitchTrack_v1.0_EN.pdf"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/en/img/boutons/fiche-pdf-dark.svg"><img src="docs/en/img/boutons/fiche-pdf.svg" alt="Printable sheet (PDF)" height="40"></picture></a>&nbsp; <a href="hardware/tests/SwitchTrack_test/SwitchTrack_test.ino"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/en/img/boutons/programme-test-dark.svg"><img src="docs/en/img/boutons/programme-test.svg" alt="Test program" height="40"></picture></a>

5. **Load the real program**, `carte-v1`, once the whole sheet has passed. First switch off, remove the cells and disconnect the actuator, then flash it, as in **Build, test, flash**.
6. **Start the first tests of the program**, still on the table, parts 1 to 3: the board without cells or actuator, on a 3 A adapter, then the guards, then the calibration, with the cells put back while the board is off. The server must be running and the module added, as in **The web app**: the commands go through it.

   <a href="docs/en/board-tests-v1.md"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/en/img/boutons/essais-carte-dark.svg"><img src="docs/en/img/boutons/essais-carte.svg" alt="First tests on the board" height="40"></picture></a>

7. **Switch off: USB unplugged, power switch on `OFF`.** Remove the cells, screw the board onto its support, put the cells back. Then mount the support under the track, and wire the actuator and the detector, as in **The mechanism and its assembly**. All of this is done with the board off.
8. **Switch on again, track clear, and finish the first tests**, parts 4 to 6: the actuator, then a first full charge, under supervision. Clear the track before every power-up: the table moves by itself, 15 s later at the earliest, until self-tuning has been done.

To try the software without the board, a bare ESP32 with the `devkit` program is enough, or no hardware at all: see **The web app**, further up.

### The parts around the board

| Part | What is needed |
|---|---|
| **Board support** | A printed frame, held to the chassis by three legs. Its dimensioned drawing is in the manual, section 7.1. |
| **Actuator** | 6 V, two wires, 30 mm stroke, about 30 mm/s, internal limit switches, 1.1 A at most. |
| **Detector** | A reed switch, or a Hall-effect sensor with an open collector that works from 2.7 V. It pulls its output to 0 V when the train passes. |
| **Magnet** | Under the train, in line with the detector. It must trigger it for at least 20 ms at every pass: below that, the program ignores it. |

## What is in the repository

```text
Switch-Track/
├── src/                  the ESP32 firmware
├── test/                 its tests on a PC, with the simulated v1.0 board
├── platformio.ini        its two programs, devkit and carte-v1
├── tools/
│   ├── banc/             the server, the test bench and the simulated module
│   ├── poste/            the driving pages: the operator boxes
│   └── pupitre/          the 3D model and the first console
├── hardware/
│   ├── manuel/           the manual, in French and in English
│   ├── fabrication/      Gerber, parts list, placement, netlist, drawings
│   ├── schema/           the annotated electrical schematic, as PDF
│   ├── easyeda/          the EasyEDA Pro project of the Switch Track
│   ├── vue3d/            the board in 3D, to open in a browser
│   ├── tests/            the board test program
│   └── en/               the board guide and the commissioning sheet in English
├── docs/
│   ├── protocole.md      the messages, the commands, the first setup
│   ├── essais.md         what is tested, and what is not
│   ├── essais-carte-v1.md   the first tests of the program on the board
│   ├── verin-simulation.md  the simulated actuator and the thresholds it gives
│   ├── img/  anim/       the pictures and the animations
│   ├── en/               the documents and the diagrams in English
│   └── tools/            what makes every picture
└── CHANGELOG.md          the change log
```

**The board.** Manufacture, check or modify it; follow a signal and troubleshoot; understand a design choice (report in French).

<a href="hardware/en/README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/en/img/boutons/carte-dark.svg"><img src="docs/en/img/boutons/carte.svg" alt="Board folder" height="40"></picture></a>&nbsp; <a href="hardware/schema/Schematic_SwitchTrack_v1.0_EN.pdf"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/en/img/boutons/schema-dark.svg"><img src="docs/en/img/boutons/schema.svg" alt="Schematic (PDF)" height="40"></picture></a>&nbsp; <a href="hardware/RAPPORT_SwitchTrack_v1.0.md"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/en/img/boutons/rapport-dark.svg"><img src="docs/en/img/boutons/rapport.svg" alt="Design report" height="40"></picture></a>

**The program.** Write a client or a new module; know what has been tested; put the program on the board; understand the actuator thresholds.

<a href="docs/en/protocol.md"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/en/img/boutons/protocole-dark.svg"><img src="docs/en/img/boutons/protocole.svg" alt="Full protocol" height="40"></picture></a>&nbsp; <a href="docs/en/tests.md"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/en/img/boutons/essais-dark.svg"><img src="docs/en/img/boutons/essais.svg" alt="What is tested" height="40"></picture></a>&nbsp; <a href="docs/en/board-tests-v1.md"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/en/img/boutons/essais-carte-dark.svg"><img src="docs/en/img/boutons/essais-carte.svg" alt="First tests on the board" height="40"></picture></a>&nbsp; <a href="docs/en/actuator-simulation.md"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/en/img/boutons/verin-dark.svg"><img src="docs/en/img/boutons/verin.svg" alt="The simulated actuator" height="40"></picture></a>

**The server and the pages.** Install and set up the server; drive the modules. These two guides are in French.

<a href="tools/banc/README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/en/img/boutons/banc-dark.svg"><img src="docs/en/img/boutons/banc.svg" alt="Server and test bench" height="40"></picture></a>&nbsp; <a href="tools/poste/README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/en/img/boutons/poste-dark.svg"><img src="docs/en/img/boutons/poste.svg" alt="Driving console" height="40"></picture></a>

## Making the pictures again

No picture is drawn by hand. The 3D views and the animations come from the 3D model, the diagrams are written in Python from the manufacturing files, and the screens are those of the real pages. One command makes everything again:

```sh
python docs/tools/tout.py
```

`python docs/tools/tout.py --liste` gives the families of pictures and how long they take, to make only one of them again. The tools have their own guide, in French.

<a href="docs/tools/README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/en/img/boutons/outils-dark.svg"><img src="docs/en/img/boutons/outils.svg" alt="Picture tools" height="40"></picture></a>

## Project status

| Part | Status |
|---|---|
| **v1.0 board** | Designed, reviewed and checked by software. **It has never been manufactured**: its voltages, currents and durations are calculated, none is measured. Its power supply was redone on 30 December 2026, with a new ESP32 pinout. It keeps the name v1.0 until it is first manufactured, whatever the touch-ups. |
| **Support and wiring** | Modelled in 3D. The support has never been printed. |
| **Firmware** | `devkit` runs on a bare ESP32, with a simulated move. `carte-v1` drives the actuator, the cells and charging, but has only run on a PC, against a simulated board. |
| **Server and pages** | Work on a PC, with a bare ESP32 or a simulated module. |
| **Tests** | On a PC: 355 checks of the circuit, 166 tests of the simulated v1.0 board, 311 checks of the server. On a bare ESP32: 140 checks, with version `1.0.0-dev.12`. No test with the board, an actuator, a detector or a train. |

<a href="docs/en/tests.md"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/en/img/boutons/essais-dark.svg"><img src="docs/en/img/boutons/essais.svg" alt="What is tested" height="40"></picture></a>

All the views of the module and of the board are computer renders.

## Licences

- **The board**: the whole `hardware/` folder is open hardware, under the **CERN-OHL-S v2** licence. It can be manufactured, modified and redistributed under the terms of that licence.
- **The rest of the repository**, including the firmware and the web app, is not free software: it follows the repository licence (in French). The public may view the code, study it for educational purposes and report bugs. It is forbidden to use it in production, commercially or not, to copy it, modify it, redistribute it, use it in other projects or remove the copyright notices. Only the text of the licence is authoritative.

The MicroCoaster name and logo are not covered by either of these licences.

<a href="hardware/LICENSE"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/en/img/boutons/licence-carte-dark.svg"><img src="docs/en/img/boutons/licence-carte.svg" alt="Board licence" height="40"></picture></a>&nbsp; <a href="LICENCE"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/en/img/boutons/licence-depot-dark.svg"><img src="docs/en/img/boutons/licence-depot.svg" alt="Repository licence" height="40"></picture></a>

<p align="center"><a href="#switch-track"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/en/img/boutons/haut-dark.svg"><img src="docs/en/img/boutons/haut.svg" alt="Back to top" height="40"></picture></a></p>
