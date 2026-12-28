<div align="center">

<p>
  <a href="README.md"><img src="docs/langues/fr-off.png" alt="Lire cette page en français" width="150" /></a>
  <img src="docs/langues/en-on.png" alt="English, current page" width="150" />
</p>

<img src="docs/en/banniere.png?v=6" alt="MicroCoaster Switch Track: the track switch module, its board, its 3D model and its firmware. ESP32, USB-C, two 18650 cells, four layers, 189 components, open hardware, version 1.0." width="100%">

[The module](#module) · [How it switches](#principe) · [The 3D model](#maquette) · [The electronics board](#carte) · [Firmware](#firmware) · [Files and bring-up](#fichiers) · [Method, licences and author](#methode)

</div>

<img src="docs/schemas/cycle.webp" alt="3D animation of a full cycle of the switch. A wide view shows the layout: the train arrives, crosses the switch, climbs the spike, stops and rolls back; meanwhile the table has slid sideways and the train leaves by the other track. Three close-ups follow the same instant: the switch, the board and its LEDs, and the spike." width="100%">

<a id="module"></a>
<img src="docs/en/sections/s01.png" alt="01 The module" width="100%">

Switch Track is the MicroCoaster track switch module. An electric actuator slides a section of track sideways, and the train takes the chosen track: the straight one, or the diverging one. The animation above shows a full cycle, built in 3D with the real kit parts.

This repository holds the whole module. It is made of three parts, which are not at the same stage:

| Part | What it is | Where it stands |
|---|---|---|
| **The 3D model** | The module on its layout: the track, the switch block, the actuator, the board mount, the wiring, the train. | Done. The mount and the wiring are drawn, not printed yet. |
| **The electronics board** | The v1.0 board, with every file needed to build it. | Designed and thoroughly reviewed. **Not built yet**: no board has been powered up. |
| **The firmware** | The ESP32 program: it drives the actuator, watches the cells and talks to the WebApp. | **Not written yet** for the v1.0 board. What it will do is described [below](#firmware). |

<img src="docs/en/schemas/module-3d.jpg" alt="Wide view of the 3D model: the layout on its ground plates, the switch and its walkway in the middle, and the train at the top of the vertical spike held by its truss of beams." width="100%">

| | The module in figures |
|---|---|
| **Motion** | A two-wire 6 V linear actuator that stops by itself on its end stops. 1.1 A at most. |
| **Control** | The `SWITCH` button on the board, two remote buttons, or the WebApp over Wi-Fi. |
| **Detection** | One train detector at the exit of the switch. A second input is kept spare. |
| **Power** | USB-C, or two 18650 cells that the board charges itself. It works while charging. |
| **Board** | ESP32, 100 × 60 mm, four layers, 189 components, each with its LCSC number. |
| **Licence** | Open hardware, CERN-OHL-S v2. |

<a id="principe"></a>
<img src="docs/en/sections/s02.png" alt="02 How it switches" width="100%">

<img src="docs/schemas/bascule.webp" alt="Looping 3D animation, seen from above: the switch table slides sideways and brings the curved track in line with the rails, then slides back and brings the straight track in line." width="100%">

The table carries two pieces of track, one straight and one curved. The actuator pushes or pulls it, and one or the other ends up in line with the rails. The `LEFT` position gives the straight track, the `RIGHT` position the diverging track. On the model, the straight track is the one that leads to the spike.

The module decides nothing. It receives an order, moves the table, checks that it has arrived, and reports. It only refuses to move while a train is on the switch.

<img src="docs/en/schemas/mouvement.png" alt="Figure 1. The actuator current during one track change, expected shape. Order received: from the SWITCH button, a remote button or the controller. The bridge wakes up: the DRV8876 drives the actuator, the current rises then settles while the track slides. End of travel: the actuator cuts out on its end stop, the current stays under 50 mA for 50 ms. Rest: the bridge goes back to sleep, the LEFT or RIGHT LED stays on." width="100%">

The actuator has its own end stops: when it reaches the end, it cuts out by itself. So the board needs no position sensor. It measures the actuator current, and when it drops, it knows the table has arrived. This curve is the expected shape: it will be measured on the first board built.

<a id="maquette"></a>
<img src="docs/en/sections/s03.png" alt="03 The 3D model" width="100%">

The whole module is modelled with the real MicroCoaster parts: the rails, the supports and their joints, the ground plates, the train, and the switch block with its actuator. The v1.0 board sits in it exactly as designed, component by component.

<img src="docs/en/schemas/plans-3d.jpg" alt="Four views of the 3D model: the train entering the switch, the train up the spike, a cutaway showing the board on its mount under the track, and a top view with the track removed, showing the board, the two actuator wires and the three detector wires." width="100%">

The board sits under the track, on a printed mount that clamps onto the two bars of the switch block. Four screws hold the board, the two cells hang underneath, and the LEDs and buttons face outwards. Two wires, red and black, leave the back of the actuator and run along the board to the `ACTUATOR` terminal. The detector is set into the floor of the track, between the two rails, in the middle of the fixed exit section. Its three wires run under the rail, drop straight down a rod fixed to the board mount, pass under the board around the cells, and reach the `SENSOR 1` terminal.

> [!NOTE]
> The mount, the wiring and the detector position are a proposal drawn in the model: they have not been printed or fitted on a real module yet.

<a id="carte"></a>
<img src="docs/en/sections/s04.png" alt="04 The electronics board" width="100%">

A single board does everything: it powers the actuator, charges and protects the cells, reads the detector and the buttons, and carries the ESP32. The sockets are all on the same edge, the buttons and LEDs on the opposite edge.

<img src="docs/en/schemas/reperes.png" alt="Figure 2. The board from above, with a line to each element. At the top, the sockets: USB-C, BUTTONS for two remote buttons, SENSOR 1 for the train detector, SENSOR 2 spare, ACTUATOR for the 6 V actuator. On the left: the BQ25886 charger, the ESP32, the input protection. On the right: the DRV8876 H-bridge, the TPS2121 source selector, the BOOT and RESET buttons, the two HY2213 balancers. At the bottom: the TPS62130 3.3 V regulator, the HY2120 cell protection, the seven LEDs, the master switch and the SWITCH button." width="100%">

<img src="docs/schemas/rotation.webp" alt="The board in 3D, turning continuously and tilting to show its underside: the components, the ESP32 antenna overhanging the edge, the terminal blocks, then the two 18650 cells in their holders." width="100%">

<img src="docs/en/schemas/cotes.png" alt="Figure 3. Overall size. Edge view: board 100 mm long, antenna overhanging by 6 mm, 10 mm of components above, 20 mm of cell holders below, 31.8 mm in all. Bottom view: 100 × 60 mm, two 18650 cells side by side, four holes for M3 screws 92 × 52 mm apart." width="100%">

### Four layers

The board is a stack of four copper sheets, 1.6 mm thick in all. Here it is opened up, with the real copper of each layer.

<img src="docs/en/schemas/couches.png" alt="Figure 4. The board opened up, top to bottom: the 189 components on top; layer 1 in red, 73 % copper, pads, power and signals; layer 2 in yellow, 91 % copper, one unbroken ground plane; layer 3 in green, 8 % copper, signals; layer 4 in blue, 84 % copper, cell power and signals; and the two 18650 cells underneath." width="100%">

The traces carrying the actuator and cell current are 1 mm wide. The rest is fine: 0.15 mm at the tightest, and 653 vias connect the layers together.

### Power

Two sources, USB-C and the two cells, and a selector that switches from one to the other without a break. The board works while charging, and carries on when the cable is unplugged.

<img src="docs/en/schemas/energie.png" alt="Figure 5. The power path. USB-C, 5 V, goes to the TPS2121 selector, which feeds the BUS: 5 V on USB, 5 to 8.4 V on cells. The BUS feeds the DRV8876 H-bridge then the actuator, and the TPS62130 3.3 V regulator then the ESP32 and the sensors. USB-C also feeds the BQ25886 charger, which charges the two 18650 cells in series; the cells go through the protections, HY2120 and fuses, before reaching the selector. A control line runs from the ESP32 to the charger: IO17 and IO2, the two charge permissions." width="100%">

Between the cells and the rest of the board, the protections follow one another. Each covers a different failure, and none depends on the firmware:

- **Overcharge, deep discharge, short circuit**: the HY2120 cuts the negative lead of the cells.
- **Balancing**: one HY2213 per cell diverts the current above 4.20 V.
- **Reversed cell**: the link only closes if each cell is the right way round.
- **Temperature**: a sensor between the two holders reduces then suspends charging.
- **Overcurrent**: a 5 A fuse, a resettable fuse, then an electronic cut-off at 2 A.

### Charging

Charging two lithium cells in series without watching them is dangerous. So the board starts from the opposite principle: **by default, it does not charge**. It takes two separate permissions, given by running firmware that measures each cell.

<img src="docs/en/schemas/charge.png" alt="Figure 6. On the left, an AND gate: IO17 (CHG_EN) and IO2 (CHG_EN2) must both be high to enable charging. On the right, the table: 0 and 0, charger blocked, the default state; 1 and 0, suspended; 0 and 1, stopped; 1 and 1, charging, the only case where it starts. At the bottom, the voltage of each cell: under 3.00 V, no charging; from 3.00 to 4.20 V, charging allowed, twelve hours at most; stop at 4.20 V at rest, resume below 4.15 V." width="100%">

<details>
<summary><b>ESP32 pinout</b></summary>

<br>

| GPIO | Name | Direction | Role |
|---|---|---|---|
| 25 | `IN1` | output | actuator one way |
| 26 | `IN2` | output | actuator the other way |
| 27 | `NSLEEP` | output | wakes the bridge, low at rest |
| 17 | `CHG_EN` | output | first charge permission |
| 2 | `CHG_EN2` | output | second charge permission |
| 22 | `LED WIFI` | output | green, on when low |
| 23 | `LED TRAIN` | output | white, on when low |
| 15 | `LED ERR` | output | red, on when low |
| 13 | `LED LEFT` | output | green, on when low |
| 33 | `LED RIGHT` | output | yellow, on when low |
| 36 | `I_SENSE` | input | actuator current, 2.2 V per amp |
| 34 | `N_FAULT` | input | bridge fault, 0 = fault |
| 21 | `CHG_STAT` | input | charger status, 0 = charging |
| 39 | `VBAT_SENSE` | input | voltage of both cells, divided by 5.545 |
| 32 | `CELL_SENSE` | input | voltage of the lower cell, divided by 2 |
| 35 | `MUX_ST` | input | source in use, 1 = USB |
| 16 | `EFUSE_FLT` | input | electronic cut-off, 0 = fault |
| 4 | `BTN_TOGGLE` | input | SWITCH button, active low |
| 18 | `BTN_A` | input | remote button A, active low |
| 19 | `BTN_B` | input | remote button B, active low |
| 14 | `DET1` | input | SENSOR 1 detector, active low |
| 5 | `DET2` | input | SENSOR 2 detector, active low |

The `POWER` and `CHARGE` LEDs do not go through the ESP32: they light up by themselves. Pin `IO12` must not be used.

</details>

<a id="firmware"></a>
<img src="docs/en/sections/s05.png" alt="05 Firmware" width="100%">

> [!NOTE]
> The firmware for the v1.0 board is not written yet. The old program (version 2.0.0, made for the previous build) has been removed from this repository: it must not be flashed to this board. It remains in the history.

What it will do, from the user's point of view:

- **Buttons.** `SWITCH` on the board toggles the track; on the remote, button A selects left, button B right. They always work, even without Wi-Fi.
- **Train on the switch.** The detector lights the `TRAIN` LED, tells the WebApp, and forbids any move while a train is on the switch.
- **Charging.** It starts by itself as soon as USB-C is plugged in, and the cell level is sent to the WebApp.
- **Wi-Fi setup.** Over Bluetooth or USB from a browser, with nothing to install.
- **Updates.** Over Wi-Fi from the WebApp, with an automatic return to the previous version if the new one fails to start.

The board also sets it six rules, which come straight from its electronics:

| | Rule |
|---|---|
| **At start-up** | Both charge permissions low before anything else, and the watchdog enabled. |
| **Charging** | Only if each cell is at 3.00 V or more. Stop at 4.20 V at rest, resume below 4.15 V, twelve hours at most. |
| **Moving** | The bridge is only awake during a move, and the actuator gets 6 V on average at most. |
| **End of travel** | Actuator current under 50 mA for 50 ms, with a maximum duration per move. |
| **On cells** | No move below 7.0 V in total. |
| **Fault** | Immediate stop and report if the bridge or the electronic cut-off complains. |

<details>
<summary><b>The protocol with the WebApp</b></summary>

<br>

The link with the controller does not change: the module authenticates on connection, then exchanges JSON over WebSocket.

**Identification, module to server**

```json
{
  "type": "module_identify",
  "moduleId": "MC-0001-ST",
  "password": "<module secret>",
  "moduleType": "switch-track",
  "uptime": 12345,
  "position": "left"
}
```

**Command, server to module**

```json
{
  "type": "command",
  "data": { "command": "switch_left" }
}
```

| Command | Effect | Also accepts |
|---|---|---|
| `switch_left` | Throws the track to the left. | `left`, `switch_to_A` |
| `switch_right` | Throws the track to the right. | `right`, `switch_to_B` |
| `get_position` | Returns the current position without driving the actuator. | |

The module answers each command and regularly sends its position and uptime. The position is also reported on each connection, so the server never drifts from the reality of the layout.

In production, or as soon as the server is reachable beyond the home network, the link must use `wss`: without encryption, the module secret travels in the clear.

</details>

<a id="fichiers"></a>
<img src="docs/en/sections/s06.png" alt="06 Files and bring-up" width="100%">

Everything needed to understand the board, modify it or have it built is in [`hardware/`](hardware/).

- **The manual**: [`Manual_SwitchTrack_v1.0_EN.pdf`](hardware/Manual_SwitchTrack_v1.0_EN.pdf), and its French version [`Manuel_SwitchTrack_v1.0.pdf`](hardware/Manuel_SwitchTrack_v1.0.pdf).
- **The schematic**: [`Schema_SwitchTrack_v1.0.pdf`](hardware/schema/Schema_SwitchTrack_v1.0.pdf), two pages, the board then the cells and their charger.
- **Fabrication**: in [`fabrication_v1/`](hardware/fabrication_v1/), the Gerbers, the bill of materials with LCSC numbers, the placement file, the netlist and the board drawing.
- **The project**: [`MicroCoaster-SwitchTrack.eprj2`](hardware/easyeda/MicroCoaster-SwitchTrack.eprj2), to open with EasyEDA Pro.
- **The 3D view of the board**: [`SwitchTrack_3D.html`](hardware/vue3d/SwitchTrack_3D.html), to download and open in a browser.
- **Testing**: the [test sheet](hardware/FICHE_TESTS_SwitchTrack_v1.0.md) (in French) and its [test program](hardware/tests/SwitchTrack_test/).
- **The report**: [`RAPPORT_SwitchTrack_v1.0.md`](hardware/RAPPORT_SwitchTrack_v1.0.md) (in French), every decision and every check.

**Having the board built.** The files in `fabrication_v1/` are in the format JLCPCB expects: the Gerber archive for the circuit, the bill of materials (`BOM`) and the placement (`CPL`) for assembly. Before confirming an order, compare the placement image shown by the manufacturer with the board drawing: the orientation of each polarised component is checked then, not afterwards. The two 18650 cells and the actuator are not part of the order.

**Bring-up.** A freshly built board is brought up with the [test sheet](hardware/FICHE_TESTS_SwitchTrack_v1.0.md) and its [test program](hardware/tests/SwitchTrack_test/), which check the board step by step before any firmware is loaded. The rest (first setup, what the LEDs show) will be written with the firmware.

<a id="methode"></a>
<img src="docs/en/sections/s07.png" alt="07 Method, licences and author" width="100%">

A board that is right rather than a board done fast. It was not drawn once then sent off: it was reviewed, corrected, then reviewed again.

1. **Review the schematic.** Each circuit compared with its manufacturer's datasheet, then corrected in a copy of the project.
2. **Decide.** Four layers, USB-C and two cells, on-board charger, master switch: each choice is settled by the author.
3. **Place and route.** By scripts in EasyEDA Pro, with its router then traces computed one by one.
4. **Have it reviewed.** Two passes with ten independent reviewers: charging, pinouts, bill of materials, routing, thermal, mechanical.
5. **Fix everything.** One blocking problem, about ten serious ones, about twenty minor ones, all fixed then reviewed again.
6. **Check the files.** Each net rebuilt from the copper in the Gerbers, then compared with the schematic.

The result: zero errors in the schematic check, zero errors in the layout check, and 113 nets out of 113 identical between the schematic and the copper actually etched. The details are in the [design report](hardware/RAPPORT_SwitchTrack_v1.0.md) (in French).

What this method does not replace: a board on the bench. Until one has been built and measured, the board remains a board verified on paper.

**Ecosystem.** The module is driven from the [WebApp](https://github.com/Microcoaster/MicroCoasterWebApp). The [LED Bench](https://github.com/Microcoaster/ESP-32-led) is the test version without mechanics.

**Two licences.** The board files, in [`hardware/`](hardware/), are open hardware, under [CERN-OHL-S v2](hardware/LICENSE). The rest of the repository follows the [repository licence](LICENCE).

**The images.** The 3D views come from the model of the module, the technical plates are drawn by scripts from the model and the fabrication files. Everything is in [`docs/tools/`](docs/tools/).

---

<sub>MicroCoaster · Author: Cybertrist</sub>
