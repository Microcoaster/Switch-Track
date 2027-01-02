<div id="haut"></div>

<h1 align="center">Switch Track</h1>

<p align="center">
  The motorised track switch of MicroCoaster, a miniature roller coaster.<br>
  The mechanism, the control board, the firmware and the web app.
</p>

<p align="center"><a href="README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/en/img/boutons/francais-dark.svg"><img src="docs/en/img/boutons/francais.svg" alt="Français" height="40"></picture></a>&nbsp; <a href="README.en.md"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/en/img/boutons/english-actif-dark.svg"><img src="docs/en/img/boutons/english-actif.svg" alt="English" height="40"></picture></a></p>

<p align="center"><a href="docs/img/3d/module-large.jpg?raw=true"><img src="docs/img/web/3d/module-large.webp" alt="The switch in a layout: a small white train runs on the curved track, the green board is under the track" width="100%"></a></p>
<p align="center"><em>Figure 1. The Switch Track in its layout: a train takes the diverging track, above the control board.</em></p>

A small electric actuator slides a section of track by 30 mm, and the train goes straight on or takes the other branch. An ESP32 board drives the move, watches the trains and answers a web page open on a computer at home.

<p align="center"><a href="docs/anim/bascule-4k.mp4?raw=true"><picture><source type="image/avif" srcset="docs/anim/bascule.avif"><img src="docs/anim/bascule.webp" alt="The table slides from one side to the other and changes the track in line with the rails" width="100%"></picture></a></p>
<p align="center"><em>Figure 2. The table slides from <code>LEFT</code> to <code>RIGHT</code> and back, driven by the actuator rod. One track change takes 1.2 s here, the duration simulated by the bare ESP32 program.</em></p>

| In short | |
|---|---|
| **What it is** | A track switch that changes track on command, or on its own behind the train. |
| **How it works** | A 6 V actuator pushes a table carrying two pieces of track, one straight and one curved. A detector set between the rails counts the trains and locks the table while one goes by. |
| **What is in this repository** | The files of a personal project: the board, the firmware, the web app, the 3D model and the manual. |
| **Where the project stands** | Designed and simulated from end to end. The details are at the bottom of the page, in **Project status**. |

## What it is for

MicroCoaster is a miniature roller coaster, with printed rails and small trains. The Switch Track is where the track splits in two. In the layout below, the straight track climbs a *spike*, a vertical dead-end track: the train goes up it backwards, rolls down and leaves forwards.

<p align="center"><a href="docs/img/3d/circuit.jpg?raw=true"><img src="docs/img/web/3d/circuit.webp" alt="A miniature layout: the switch in the middle, a vertical track behind it and a loop to the side" width="100%"></a></p>
<p align="center"><em>Figure 3. The module in a layout: the straight track climbs the spike, the other branch leaves to the side.</em></p>

That is why the switch is needed. Once the train has gone by, the table changes track behind it, and it does not return the way it came. The module knows four patterns. For each one, you set how many times the train goes by before the table changes track, then how many times after:

| Situation | Passes before, then after | What happens |
|---|:---:|---|
| **Pass, then reverse** | 1 then 1 | The train goes by and stops further on. The table changes behind it. It returns by the other track. |
| **Spike behind the train** | 1 then 2 | The table changes behind the train. It backs up into the spike, then leaves forwards. |
| **Back and forth, then exit** | 2 to 9 then 1 | The train runs several times on the same track, then the table opens the exit. |
| **Alternating** | 1 then 0 | The table changes track after every train. |

## How it switches

The table carries two tracks side by side. The actuator pushes or pulls it, and one of the two ends up in line with the rails. The project calls these positions `LEFT` and `RIGHT` everywhere: on the board, in the firmware and on screen.

<p align="center">
  <a href="docs/img/3d/table-left.jpg?raw=true"><img src="docs/img/web/3d/table-left.webp" alt="The switch from above, table to the left, straight track in line" width="49%"></a>
  <a href="docs/img/3d/table-right.jpg?raw=true"><img src="docs/img/web/3d/table-right.webp" alt="The switch from above, table to the right, curved track in line" width="49%"></a>
</p>
<p align="center"><em>Figure 4. The table slides 30 mm. On the left, table at <code>LEFT</code>: the train goes straight on. On the right, table at <code>RIGHT</code>: the curved track joins the diverging branch. A train can run either way. The detector, a small light plate between the rails, sits on the common side.</em></p>

In **manual** mode, the module changes track on command, then reports back. In **automatic** mode, it counts the passes and runs its sequence alone. Either way, it refuses to move while a train is on the switch.

The animation follows the "spike behind the train" sequence. The train arrives by the diverging track and leaves on the common side. The table moves to `LEFT`, the train backs up into the spike, rolls down and leaves. The table then returns to `RIGHT`.

<p align="center"><a href="docs/anim/cycle-4k.mp4?raw=true"><picture><source type="image/avif" srcset="docs/anim/cycle.avif"><img src="docs/anim/cycle.webp" alt="A train crosses the switch, the table changes track, the train backs up the vertical track then leaves" width="100%"></picture></a></p>
<p align="center"><em>Figure 5. One full cycle: the train crosses the switch, the table changes track behind it, it backs up into the spike, rolls down and leaves, then the table returns. This is an animation: the train's speed is not a measurement.</em></p>

## The mechanism and its assembly

The 3D model uses the parts of the MicroCoaster kit: rails, legs, ground plates, switch block and actuator. The board is placed in it part by part, from its manufacturing files.

**The table** is the only part that moves, with the actuator rod. It carries the two tracks and slides on a fixed frame, held by four legs on a base. The walkway, behind the track, does not move. This is what figure 2 shows.

**All these parts can be printed**, except the legs, which come from the kit. The files are in the repository, with the settings and a part-by-part assembly animation.

<a href="impression-3d/en/README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/en/img/boutons/impression-dark.svg"><img src="docs/en/img/boutons/impression.svg" alt="Printing the parts" height="40"></picture></a>

**The board** hangs under the track, in a printed support that three legs screw to the chassis. Four M3 screws hold it. A cover and a tray, open to the air, protect and hide it. Its two cells are underneath, over empty space, and its connectors open towards the rear of the module. The ESP32 antenna points towards the actuator: keep the wires away from it, they shorten the Wi-Fi range.

<p align="center"><a href="docs/img/3d/carte-montee.jpg?raw=true"><img src="docs/img/web/3d/carte-montee.webp" alt="The rear of the module, the board housed in its support under the track" width="100%"></a></p>
<p align="center"><em>Figure 6. Rear of the module: the board and its cells sit in the support under the frame, connectors facing out.</em></p>

**The actuator** has two wires and its own end stops: at the end of its travel, it cuts out by itself. Its wires make a soft loop behind the board, up to the `ACTUATOR` terminal.

<p align="center">
  <a href="docs/img/3d/verin.jpg?raw=true"><img src="docs/img/web/3d/verin.webp" alt="The electric actuator under the table, rod extended" width="49%"></a>
  <a href="docs/img/3d/verin-right.jpg?raw=true"><img src="docs/img/web/3d/verin-right.webp" alt="The electric actuator under the table, rod retracted" width="49%"></a>
</p>
<p align="center"><em>Figure 7. The actuator from the side, with legs, base and board hidden. On the left, rod extended, table at <code>LEFT</code>; on the right, rod retracted, table at <code>RIGHT</code>.</em></p>

**The detector** sits flush at the bottom of the track, between the rails, on the common side: every train goes past it, whichever branch it uses. It sees the magnet fixed under the train. Its three wires run down behind the board, to the `SENSOR 1` terminal. In the printed version, it hides under a small screwed cover.

<p align="center"><a href="docs/img/3d/detecteur.jpg?raw=true"><img src="docs/img/web/3d/detecteur.webp" alt="The module from behind, a small detector between the rails and its three wires down to the board" width="100%"></a></p>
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

<p align="center"><a href="docs/img/3d/carte-dessus.jpg?raw=true"><img src="docs/img/web/3d/carte-dessus.webp" alt="The control board from above, with all its parts" width="100%"></a></p>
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
| **Solder mask** | green in the pictures; the colour makes no difference to the circuit |

Each function has its own area, framed and named on the circuit. On a phone, tap a diagram to open it full size.

<a href="docs/en/img/schemas/reperes.png?raw=true">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/en/img/web/schemas/reperes-dark.webp">
  <img src="docs/en/img/web/schemas/reperes.webp" alt="Top view of the board, each functional area linked to its name" width="100%">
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

<p align="center"><a href="docs/img/3d/carte-detail.jpg?raw=true"><img src="docs/img/web/3d/carte-detail.webp" alt="Close-up of the board, the ESP32 in the foreground" width="100%"></a></p>
<p align="center"><em>Figure 11. The board up close: the ESP32 in the foreground; at the back, the H-bridge, next to the 470 µF capacitor and the <code>ACTUATOR</code> terminal.</em></p>

### Dimensions

The board is about 32 mm high with its cells, and its antenna overhangs the edge. The cells, under the board, account for most of the thickness.

<a href="docs/en/img/schemas/cotes.svg?raw=true">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/en/img/schemas/cotes-dark.svg">
  <img src="docs/en/img/schemas/cotes.svg" alt="Dimensioned drawing of the board, top view and end view" width="100%">
</picture>
</a>
<p align="center"><em>Figure 12. Board dimensions in millimetres: from above on the left, from its right-hand end on the right, cells on the right. Connector and control positions are counted from the left edge; the holes sit 4 mm and 3.5 mm from the edges, and the corners have a 2 mm radius. Dotted lines show the cell holders, under the board. Heights marked ≈ come from the 3D model, with the cells fitted.</em></p>

<p align="center"><a href="docs/img/3d/carte-dessous.jpg?raw=true"><img src="docs/img/web/3d/carte-dessous.webp" alt="The underside of the board, with two cylindrical cells in their holders" width="100%"></a></p>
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

The board was reviewed several times, then its files were checked: 0 errors in the electrical check of the schematic, 0 errors in the check of the layout, and 130 nets out of 130 found again in the copper of the Gerber files. Every choice and every correction is in the design report (in French). The board can also be viewed in 3D in the browser: rotate it, zoom in and read the part names.

<a href="hardware/RAPPORT_SwitchTrack_v1.0.md"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/en/img/boutons/rapport-dark.svg"><img src="docs/en/img/boutons/rapport.svg" alt="Design report" height="40"></picture></a>&nbsp; <a href="https://microcoaster.github.io/Switch-Track/carte-3d.html"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/en/img/boutons/vue3d-dark.svg"><img src="docs/en/img/boutons/vue3d.svg" alt="Board in 3D" height="40"></picture></a>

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

The board reads by itself what the USB-C port announces, and never asks for more. A charger with a USB-A socket counts as 0.5 A, whatever its power. To run **without cells**, it needs a 3 A USB-C adapter.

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
> This charging has only been tested on a PC, with **simulated** cells and charger. The first real charge will be done under supervision, multimeter in hand.

## Connectors, LEDs and buttons

The connector edge, seen from the front as when plugging in a cable: the order is reversed compared with the top view.

<p align="center"><a href="docs/img/3d/carte-prises.jpg?raw=true"><img src="docs/img/web/3d/carte-prises.webp" alt="The edge of the board that carries the five connectors" width="100%"></a></p>
<p align="center"><em>Figure 19. The connector edge, from left to right: <code>ACTUATOR</code>, <code>SENSOR 2</code>, <code>SENSOR 1</code>, <code>BUTTONS</code> and USB-C.</em></p>

<a href="docs/en/img/schemas/ports.svg?raw=true">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/en/img/schemas/ports-dark.svg">
  <img src="docs/en/img/schemas/ports.svg" alt="The five connectors of the board and the role of each of their pins" width="100%">
</picture>
</a>
<p align="center"><em>Figure 20. The five connectors, pin by pin, in the order of the top view. <code>BUTTONS</code> is a JST XH connector with a 2.5 mm pitch; both <code>SENSOR</code> connectors are 3.5 mm screw terminals, <code>ACTUATOR</code> a 5 mm one. A sensor pulls <code>S</code> to 0 V when a train passes. Voltages and currents are calculated; <code>OUT1</code> and <code>OUT2</code> are not printed on the circuit. The <code>BUTTONS</code> wires are grey because their colour is up to you.</em></p>

| Connector | What plugs in |
|---|---|
| **USB-C** | A 3 A USB-C adapter, or a computer. |
| **`BUTTONS`** | One button between `A` and `G`, another between `B` and `G`. |
| **`SENSOR 1`** | The module's train detector. |
| **`SENSOR 2`** | A second detector, optional, to know the direction or the exit of the train. |
| **`ACTUATOR`** | The two wires of the actuator. It has no plus or minus: if left and right are swapped, crossing the wires puts them right. |

<details>
<summary><b>The detector and the cells</b></summary>

<br>

**The detector** can be a reed switch or a Hall-effect sensor.

| Terminal | Reed switch | Hall-effect sensor |
|---|---|---|
| `S` | one wire | output |
| `3V` | nothing | supply |
| `G` | the other wire | ground |

A Hall sensor must accept 2.7 V and have an open-collector output. The common 5 V parts, `3144` or `KY-003`, are not suitable.

**The cells** are fitted head to tail. They are two cells of the same model, without built-in protection, each between 3.6 and 3.9 V the first time they are fitted, and less than 0.1 V apart. **No cells in a board that has not been checked**: between the cells and their first fuse, nothing stops a short circuit.

| Holder | Antenna side | Opposite side |
|---|:---:|:---:|
| `BT1`, connector side | **+** | **−** |
| `BT2`, LED side | **−** | **+** |

</details>

> [!IMPORTANT]
> The three `3V` terminals share the same output: about 2.9 V and 60 mA in all. It powers the detectors, or the LED of an external button, nothing hungrier.

The opposite edge carries seven LEDs, the main switch and the `SWITCH` button:

<p align="center"><a href="docs/img/3d/commandes.jpg?raw=true"><img src="docs/img/web/3d/commandes.webp" alt="Close-up of the LEDs, the switch and the buttons of the board" width="100%"></a></p>
<p align="center"><em>Figure 21. The front edge of the board: seven LEDs, the <code>OFF</code> / <code>ON</code> switch and the <code>SWITCH</code> button; above, <code>BOOT</code> and <code>RESET</code>. The lit LEDs are an illustration.</em></p>

| LED | Colour | On | Blinking |
|---|---|---|---|
| `POWER` | <img src="docs/img/led/blanche.svg" width="16" height="16" align="absmiddle" alt="">&nbsp;white | the board is powered | |
| `CHARGE` | <img src="docs/img/led/rouge.svg" width="16" height="16" align="absmiddle" alt="">&nbsp;red | charging | <img src="docs/img/led/rouge-clignote.svg" width="16" height="16" align="absmiddle" alt="blinking">&nbsp;charge not allowed, or fault |
| `WIFI` | <img src="docs/img/led/verte.svg" width="16" height="16" align="absmiddle" alt="">&nbsp;green | connected to the server | <img src="docs/img/led/verte-lente.svg" width="16" height="16" align="absmiddle" alt="blinking">&nbsp;slowly: waiting for its first setup<br><img src="docs/img/led/verte-rapide.svg" width="16" height="16" align="absmiddle" alt="blinking">&nbsp;fast: no Wi-Fi or no server |
| `TRAIN` | <img src="docs/img/led/blanche.svg" width="16" height="16" align="absmiddle" alt="">&nbsp;white | train detected | |
| `ERR` | <img src="docs/img/led/rouge.svg" width="16" height="16" align="absmiddle" alt="">&nbsp;red | actuator, cell or charging fault | <img src="docs/img/led/rouge-eclair.svg" width="16" height="16" align="absmiddle" alt="blinking">&nbsp;one flash every 2 s: weak cells |
| `LEFT` | <img src="docs/img/led/verte.svg" width="16" height="16" align="absmiddle" alt="">&nbsp;green | straight track in line | <img src="docs/img/led/verte-rapide.svg" width="16" height="16" align="absmiddle" alt="blinking">&nbsp;the table is on its way |
| `RIGHT` | <img src="docs/img/led/jaune.svg" width="16" height="16" align="absmiddle" alt="">&nbsp;yellow | diverging track in line | <img src="docs/img/led/jaune-rapide.svg" width="16" height="16" align="absmiddle" alt="blinking">&nbsp;the table is on its way |

`POWER` and `CHARGE` are driven by the circuit. The other five are driven by the `carte-v1` program. During an emergency stop, `LEFT` and `RIGHT` blink together.

| Control | Effect |
|---|---|
| `OFF` / `ON` | Turns the board on or off. On `OFF`, it does not charge and cannot be programmed. |
| `SWITCH` | Short press: changes track. Held 2 to 5 s: resets after a stop, otherwise declares the track clear. 5 to 10 s: turns Bluetooth back on. 10 s: erases the settings. |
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

Read the cell voltages with the charge stopped and the actuator at rest. Each board is calibrated once with a multimeter, using the `calibrate` command: without that, the error can reach 0.3 V on the upper cell, and the program refuses to charge.

<a href="docs/en/protocol.md#the-commands-of-the-v10-board"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/en/img/boutons/ordres-carte-dark.svg"><img src="docs/en/img/boutons/ordres-carte.svg" alt="v1.0 board commands" height="40"></picture></a>

| Pin | What to avoid |
|---|---|
| `IO12` | No resistor to 3.3 V: at 1 during start-up, it stops the ESP32 from starting. |
| `IO33` | Never as an output: it would upset the charger's current limit. |
| `IO16`, `IO17` | No `Serial2` and no PSRAM, which use them by default. |
| `IO2` | No `LED_BUILTIN`: here, it is a charging permission. |

</details>

## The firmware

An ESP32 watches the detectors, changes the track and talks to a server on the home network. **The module decides, the server asks**: a command can be refused, and the answer always says why. Without Wi-Fi, the button, the detectors, the sequences and the lock keep working.

The board's program, `carte-v1`, has only run on a PC, against a **simulated** board, actuator and cells. A version for a lone ESP32, `devkit`, is used to test the rest without the board: the move is simulated there.

### How the board senses its actuator

The actuator has only two wires, and no position sensor. The program follows it through its **current**.

- **The arrival is checked.** At the end of its travel, the actuator cuts itself off and the current drops to zero. A cut wire would give the same thing. So the program sends two very short pulses, one each way: once arrived, the actuator only answers the other way; unplugged, it answers neither.
- **Faults stop the move**: table blocked, wire cut, stroke too long or too short, collapsing voltage. The position becomes `unknown`, and the answer says why.
- **The board tunes itself to its actuator.** Until this tuning is done, and in manual mode, the table makes five or six moves by itself, 15 s after power-up at the earliest. A train or an emergency stop delays them without cancelling them. The program measures the current and the duration, then works out its thresholds. The track must stay clear until then.

### How the table decides to move

The module is always in one of these four states.

| State | The table | What ends it |
|---|---|---|
| **Free** | may move | a command, the button or the sequence → **moving**<br>a pass is detected → **locked by a train**<br>a stop → **emergency stop** |
| **Moving** | is on its way, and refuses another command | the table has arrived, or a fault has stopped it → **free**<br>a stop → **emergency stop** |
| **Locked by a train** | does not start | the track is clear → **free**<br>a stop → **emergency stop** |
| **Emergency stop** | no longer moves, actuator cut off | the reset → **free**, or **locked** if the train is still there |

In automatic mode, a pass starts the sequence: count, wait for the track to clear, change track, count again, wait, return. During a sequence, a command or a short press is refused.

### What protects the trains

- **A train locks the table** until it has cleared.
- **The emergency stop comes first.** It cuts the move, survives a power cut, and no sequence starts again by itself at the reset.
- **A doubtful position is reported**, and no sequence starts before a new command.
- **A train that does not return** does not block the module: the sequence is dropped after an adjustable delay.
- **A failed update** brings the old program back.

> [!WARNING]
> The module sees a magnet going by, not a train standing still. And an emergency stop sent over the network can get lost: it must never be the only way to stop the module.

## The web app

A small server, on a computer at home, links the modules to the driving pages. There is no account, and nothing goes through the internet. The pages are in French. The demo opens in the browser, with ten made-up modules:

<a href="https://microcoaster.github.io/Switch-Track/"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/en/img/boutons/demonstration-dark.svg"><img src="docs/en/img/boutons/demonstration.svg" alt="Try the demo" height="40"></picture></a>

Each module has its operator box. The circuit page shows them all; click one to open it.

<p align="center"><a href="docs/img/interface/circuit.png?raw=true"><img src="docs/img/web/interface/circuit.webp" alt="Web page showing ten small operator boxes, one per module" width="100%"></a></p>
<p align="center"><em>Figure 23. The circuit page: each module is a miniature operator box showing its current track. Here, ten simulated modules, one offline and one in emergency stop.</em></p>

`LEFT` and `RIGHT` choose the track. A light changes when the module has confirmed, never on the click. `MODE` goes from manual to automatic. `VOIE LIBRE` (track clear), held for one second, tells the module that the train is gone.

<p align="center"><a href="docs/img/interface/boitier.png?raw=true"><img src="docs/img/web/interface/boitier.webp" alt="Operator box on screen: the switch from above, two track buttons, a selector and a red mushroom button" width="100%"></a></p>
<p align="center"><em>Figure 24. A module's operator box: the switch from above, the <code>LEFT</code> and <code>RIGHT</code> tracks, the mode, <code>VOIE LIBRE</code> (track clear) and the emergency stop.</em></p>

The red mushroom button acts as soon as it is pressed. Holding it for one second resets it.

<p align="center"><a href="docs/img/interface/boitier-arret.png?raw=true"><img src="docs/img/web/interface/boitier-arret.webp" alt="The same box, emergency stop engaged, track buttons off" width="100%"></a></p>
<p align="center"><em>Figure 25. Emergency stop engaged: the track controls stay off until it is reset.</em></p>

The box opens in two steps, like a book. The latch, on the right, opens the door to reveal the sequence. A second latch, on the right of the sequence, opens a second panel to reveal the module. At each opening, the view moves closer to the inside. Pressing the open part, on the left, or the Escape key, goes back one level.

In the sequence, nothing goes to the module before **APPLIQUER** (apply).

<p align="center"><a href="docs/img/interface/boitier-sequence.png?raw=true"><img src="docs/img/web/interface/boitier-sequence.webp" alt="The box, door open: the track drawing with the places of the second detector, the start, the passes and the wait" width="100%"></a></p>
<p align="center"><em>Figure 26. Door open, the sequence: where the second detector sits and how the automatic mode runs.</em></p>

<p align="center"><a href="docs/img/interface/boitier-module.png?raw=true"><img src="docs/img/web/interface/boitier-module.webp" alt="The box, second panel open: the server link, the Wi-Fi, the update, the name and the removal of the module" width="100%"></a></p>
<p align="center"><em>Figure 27. Second panel open, the module: server link, name, Wi-Fi, update and removal.</em></p>

With the factory settings, the automatic sequence starts with the table on `RIGHT`. In automatic mode with the table on `LEFT`, the display shows "Mauvais départ" (wrong start): change track, or change `DÉPART` (start).

<p align="center">
  <a href="docs/img/interface/circuit-telephone.png?raw=true"><img src="docs/img/web/interface/circuit-telephone.webp" alt="The circuit page on a phone screen" width="26%"></a>
  <a href="docs/img/interface/boitier-telephone.png?raw=true"><img src="docs/img/web/interface/boitier-telephone.webp" alt="A module's operator box on a phone screen" width="42.4%"></a>
</p>
<p align="center"><em>Figure 28. The same two pages at phone width.</em></p>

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

A module that disappears is declared absent after about 6 s.

## Security

The protections are in the software and, for charging, in the circuit.

| What is protected | How |
|---|---|
| **Driving the modules** | By default, the pages only open on the server's own computer. No other site open in the browser can send them a command. |
| **Posing as a module** | Each module has an eight-digit code. The server keeps only a fingerprint of it and blocks after ten wrong codes. |
| **Writing to a module** | A module only publishes on its own topics. Only the server sends commands, rebuilt field by field. |
| **Changing its Wi-Fi, erasing it** | The module demands its code, except with the button, board in hand. Over Bluetooth, ten wrong codes block it for 5 minutes. |
| **Replacing its program over the network** | The update comes from the server. The module checks its SHA-256 fingerprint, tries it for 10 s, and goes back to the old program if it fails. It also refuses the program of another board: this prevents a mistake, not malice. |
| **Charging the cells** | Nothing charges without two separate permissions. The circuit itself enforces it. Calibrating, setting or waking this part requires the module code. |

The limits are known. Nothing is encrypted: the code and the Wi-Fi password travel in clear, and this protocol is made for a home network. The fingerprint of an update protects against a damaged file, not a malicious one, because it is not signed. Finally, the USB port stays open: whoever holds the board can put another program on it.

## The documents

Click a picture to open the document.

**The board**

<table>
<tr>
<td width="33%" align="center" valign="top"><a href="hardware/manuel/Manual_SwitchTrack_v1.0_EN.pdf"><img src="docs/en/img/vignettes/manuel.webp" alt="Manual" width="100%"></a><br><b>Manual</b><br><sub>The board, its wiring and its use. PDF, 46 pages.</sub></td>
<td width="33%" align="center" valign="top"><a href="hardware/schema/Schematic_SwitchTrack_v1.0_EN.pdf"><img src="docs/en/img/vignettes/schema.webp" alt="Schematic" width="100%"></a><br><b>Schematic</b><br><sub>The schematic, explained. PDF, 10 sheets.</sub></td>
<td width="33%" align="center" valign="top"><a href="https://microcoaster.github.io/Switch-Track/carte-3d.html"><img src="docs/img/vignettes/carte-3d.webp" alt="Board in 3D" width="100%"></a><br><b>Board in 3D</b><br><sub>Turn it around in the browser.</sub></td>
</tr>
<tr>
<td width="33%" align="center" valign="top"><a href="hardware/fabrication/Gerber_SwitchTrack_v1.0.zip?raw=true"><img src="docs/img/vignettes/gerber.webp" alt="Gerber" width="100%"></a><br><b>Gerber</b><br><sub>The printed circuit: layers and drills. ZIP.</sub></td>
<td width="33%" align="center" valign="top"><a href="hardware/fabrication/BOM_SwitchTrack_v1.0.csv"><img src="docs/img/vignettes/nomenclature.webp" alt="Parts list" width="100%"></a><br><b>Parts list</b><br><sub>The 232 parts and their references. CSV.</sub></td>
<td width="33%" align="center" valign="top"><a href="hardware/fabrication/CPL_SwitchTrack_v1.0.csv"><img src="docs/img/vignettes/placement.webp" alt="Placement" width="100%"></a><br><b>Placement</b><br><sub>The position and orientation of each part. CSV.</sub></td>
</tr>
<tr>
<td width="33%" align="center" valign="top"><a href="hardware/easyeda/"><img src="docs/img/vignettes/easyeda.webp" alt="EasyEDA Pro project" width="100%"></a><br><b>EasyEDA Pro project</b><br><sub>The original schematic and layout.</sub></td>
<td width="33%" align="center" valign="top"><a href="hardware/RAPPORT_SwitchTrack_v1.0.md"><img src="docs/en/img/vignettes/rapport.webp" alt="Design report" width="100%"></a><br><b>Design report</b><br><sub>Every choice, every fault found and its fix. In French.</sub></td>
<td width="33%" align="center" valign="top"><a href="docs/en/commissioning.md"><img src="docs/en/img/vignettes/mise-en-service.webp" alt="Commissioning" width="100%"></a><br><b>Commissioning</b><br><sub>The order of the checks, up to the first move.</sub></td>
</tr>
</table>

**3D printing**

<table>
<tr>
<td width="33%" align="center" valign="top"><a href="impression-3d/en/README.md"><img src="docs/img/vignettes/impression.webp" alt="Printing guide" width="100%"></a><br><b>Printing guide</b><br><sub>The plates, the sensor, the assembly.</sub></td>
<td width="33%" align="center" valign="top"><a href="impression-3d/plateaux/"><img src="docs/img/vignettes/plateaux.webp" alt="Eight plates" width="100%"></a><br><b>Eight plates</b><br><sub>Ready for a Creality K1C. 3MF.</sub></td>
<td width="33%" align="center" valign="top"><a href="impression-3d/pieces/"><img src="docs/img/vignettes/pieces.webp" alt="Separate parts" width="100%"></a><br><b>Separate parts</b><br><sub>The 34 parts, viewable in 3D. STL.</sub></td>
</tr>
</table>

**The software**

<table>
<tr>
<td width="33%" align="center" valign="top"><a href="docs/en/firmware.md"><img src="docs/en/img/vignettes/firmware.webp" alt="Firmware" width="100%"></a><br><b>Firmware</b><br><sub>The two programs, their files, their tests.</sub></td>
<td width="33%" align="center" valign="top"><a href="docs/en/application.md"><img src="docs/img/vignettes/application.webp" alt="Web app" width="100%"></a><br><b>Web app</b><br><sub>The server, the exchanges, the other screens.</sub></td>
<td width="33%" align="center" valign="top"><a href="docs/en/protocol.md"><img src="docs/en/img/vignettes/protocole.webp" alt="Protocol" width="100%"></a><br><b>Protocol</b><br><sub>Every message, command and setting.</sub></td>
</tr>
<tr>
<td width="33%" align="center" valign="top"><a href="docs/en/actuator-simulation.md"><img src="docs/img/vignettes/verin.webp" alt="Simulated actuator" width="100%"></a><br><b>Simulated actuator</b><br><sub>The computed model and the thresholds it gives.</sub></td>
<td width="33%" align="center" valign="top"><a href="docs/en/tests.md"><img src="docs/img/vignettes/essais.webp" alt="Tests" width="100%"></a><br><b>Tests</b><br><sub>What is tested, and what is not.</sub></td>
<td width="33%" align="center" valign="top"><a href="docs/tools/README.md"><img src="docs/img/vignettes/images.webp" alt="Pictures" width="100%"></a><br><b>Pictures</b><br><sub>The tools that draw every view on this page. In French.</sub></td>
</tr>
</table>

**The folders**

| Folder | Content |
|---|---|
| `src/` | The ESP32 firmware. |
| `test/` | Its tests on a PC, with the simulated board. |
| `tools/` | The server, the driving pages and the 3D model. |
| `hardware/` | The board: schematic, layout, manufacturing files, manual. |
| `impression-3d/` | The parts to print: plates, separate parts, guide. |
| `docs/` | The documents, the pictures and the tools that draw them. |
| `CHANGELOG.md` | The change log, in French. |

## Project status

| Part | Status |
|---|---|
| **v1.0 board** | Designed, reviewed and checked by software. **It has never been manufactured**: its voltages, currents and durations are calculated, none is measured. Its power supply was redone on 30 December 2026, with a new ESP32 pinout. It keeps the name v1.0 until it is first manufactured, whatever the touch-ups. |
| **Parts and wiring** | Modelled in 3D. The print files are checked by software, but **nothing has been printed yet**. |
| **Firmware** | `devkit` runs on a bare ESP32, with a simulated move. `carte-v1` drives the actuator, the cells and charging, but has only run on a PC, against a simulated board. |
| **Server and pages** | Work on a PC, with a bare ESP32 or a simulated module. |
| **Tests** | On a PC: 355 checks of the circuit, 166 tests of the simulated v1.0 board, 311 checks of the server. On a bare ESP32: 140 checks, with version `1.0.0-dev.12`. No test with the board, an actuator, a detector or a train. |

All the views of the module and of the board are computer renders.

## Licences

- **The board**: the whole `hardware/` folder is open hardware, under the **CERN-OHL-S v2** licence. It can be manufactured, modified and redistributed under the terms of that licence.
- **The rest of the repository**, including the firmware and the web app, is not free software: it follows the repository licence (in French). The public may view the code, study it for educational purposes and report bugs. It is forbidden to use it in production, commercially or not, to copy it, modify it, redistribute it, use it in other projects or remove the copyright notices. Only the text of the licence is authoritative.

The MicroCoaster name and logo are not covered by either of these licences.

<a href="hardware/LICENSE"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/en/img/boutons/licence-carte-dark.svg"><img src="docs/en/img/boutons/licence-carte.svg" alt="Board licence" height="40"></picture></a>&nbsp; <a href="LICENCE"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/en/img/boutons/licence-depot-dark.svg"><img src="docs/en/img/boutons/licence-depot.svg" alt="Repository licence" height="40"></picture></a>

<p align="center"><a href="#haut"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/en/img/boutons/haut-dark.svg"><img src="docs/en/img/boutons/haut.svg" alt="Back to top" height="40"></picture></a></p>
