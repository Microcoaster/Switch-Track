<div align="center">

<p>
  <a href="README.md"><img src="docs/langues/fr-off.png" alt="Lire cette page en français" width="150" /></a>
  <img src="docs/langues/en-on.png" alt="English, current page" width="150" />
</p>

<img src="docs/en/banniere.png?v=4" alt="MicroCoaster Switch Track: the track switch module, its board, its 3D model and its firmware. ESP32, USB-C, two 18650 cells, four layers, 189 components, open hardware, version 1.0." width="100%">

**The complete MicroCoaster track switch module:**<br>
**its circuit board, its 3D model, its firmware.**

</div>

<img src="docs/schemas/cycle.webp" alt="3D animation of a full cycle of the track switch. A wide view shows the layout: the train arrives, crosses the switch, climbs the spike, stops and rolls back; meanwhile the table has slid sideways and the train leaves on the other track. Three close-ups follow the same instant: the switch itself, the board and its LEDs, and the spike." width="100%">

Switch Track is the MicroCoaster track switch module: an electric actuator slides the movable section of track sideways, and the train takes the selected route. The animation above shows one full cycle in 3D, built from the real parts of the kit: the train comes in, runs up the spike, rolls back, and leaves on the other track because the switch moved in the meantime.

This repository holds the whole module, in three parts:

| | Part | Status |
|---|---|---|
| **Board** | The circuit board, version 1.0: 100 × 60 mm, four layers, 189 components, with every file needed to build it. | Designed and reviewed thoroughly. **Not built yet**: no unit has ever been powered. |
| **3D model** | The module on its layout, with the board on its mount, the wiring, the train and the spike. | Done. It is what the animation and the pictures on this page show. |
| **Firmware** | The program of the ESP32, which drives the actuator, watches the cells and talks to the controller. | **Being written** for the v1.0 board. The [Firmware](#firmware) section says what it will do. |

<img src="docs/en/sections/s00.png" alt="00 Contents" width="100%">

<p align="center">
  <a href="#at-a-glance"><img src="docs/en/sommaire/01.png" alt="01 At a glance" width="31%"></a>
  <a href="#how-it-works"><img src="docs/en/sommaire/02.png" alt="02 How it works" width="31%"></a>
  <a href="#module-3d"><img src="docs/en/sommaire/03.png" alt="03 The module in 3D" width="31%"></a>
  <a href="#tour"><img src="docs/en/sommaire/04.png" alt="04 A tour of the board" width="31%"></a>
  <a href="#in-3d"><img src="docs/en/sommaire/05.png" alt="05 The board in 3D" width="31%"></a>
  <a href="#power"><img src="docs/en/sommaire/06.png" alt="06 Power" width="31%"></a>
  <a href="#charging"><img src="docs/en/sommaire/07.png" alt="07 Charging" width="31%"></a>
  <a href="#layers"><img src="docs/en/sommaire/08.png" alt="08 Four layers" width="31%"></a>
  <a href="#pinout"><img src="docs/en/sommaire/09.png" alt="09 Pinout" width="31%"></a>
  <a href="#method"><img src="docs/en/sommaire/10.png" alt="10 Method" width="31%"></a>
  <a href="#files"><img src="docs/en/sommaire/11.png" alt="11 Files" width="31%"></a>
  <a href="#firmware"><img src="docs/en/sommaire/12.png" alt="12 Firmware" width="31%"></a>
  <a href="#protocol"><img src="docs/en/sommaire/13.png" alt="13 Protocol" width="31%"></a>
  <a href="#bringing-it-up"><img src="docs/en/sommaire/14.png" alt="14 Bringing it up" width="31%"></a>
  <a href="#ecosystem"><img src="docs/en/sommaire/15.png" alt="15 Ecosystem and licences" width="31%"></a>
</p>

<a id="at-a-glance"></a>
<img src="docs/en/sections/s01.png" alt="01 The board at a glance" width="100%">

<img src="docs/en/schemas/en-bref.png" alt="Nine points. A motorised switch: a 6 V linear actuator moves the switch blade, the board feeds it one way or the other, up to 1.1 A. Three ways to control it: the on-board SWITCH button, two remote buttons, or the controller over Wi-Fi. Two train detectors: reed switch or 3 V Hall-effect sensor, on two terminals protected against wiring mistakes. Two cells, one charger: two 18650 cells in series under the board, recharged over USB-C, and the board keeps working while charging. Charging behind two locks: without firmware measuring each cell, the board does not charge. Protection in depth: fuses, reversed cell, overcharge, deep discharge, short circuit, temperature, balancing. Seven LEDs: power, charging, Wi-Fi, train, fault, left, right. 100 × 60 mm: four layers, 189 components, 87 part numbers, each with its LCSC number. Reviewed, not yet built: zero errors in the checks, 113 nets out of 113 identical between schematic and copper, no board powered yet." width="100%">

<a id="how-it-works"></a>
<img src="docs/en/sections/s02.png" alt="02 How it works" width="100%">

The module decides nothing. It receives a position order, drives the actuator, checks that the position is reached, and reports back. It is the controller that knows whether the track downstream is clear and whether the change is allowed.

<img src="docs/en/schemas/aiguillage.svg" alt="Illustrative animation. A track comes in from the left and splits in two: a diverging route going up and a straight route. A white blade, pushed by the actuator placed under the track, joins the entry to one of the two. Blade to the left: the LEFT LED is lit, a train passes and takes the diverging route. The actuator moves the blade, its current is measured. Blade to the right: the RIGHT LED is lit, the next train takes the straight route. Two detectors, SENSOR 1 before the switch and SENSOR 2 after it, light up as the train passes." width="100%">

<img src="docs/en/schemas/principe.png" alt="Four steps. Order received: the SWITCH button, a remote button or the controller, over Wi-Fi, asks for a change of route. Bridge woken: the DRV8876 wakes up and feeds the actuator the right way round, current limited. End of travel: the actuator stops by itself on its limit switch, the board sees its current drop, the position is reached. At rest: the bridge goes back to sleep, the LEFT or RIGHT LED stays lit, and with no order nothing moves." width="100%">

The actuator has its own limit switches: at the end of its travel, it cuts out by itself. So the board needs no position sensor. It measures the actuator current, and when that drops, it knows the blade has arrived.

<a id="module-3d"></a>
<img src="docs/en/sections/s03.png" alt="03 The module in 3D" width="100%">

The whole module is modelled in 3D with the real MicroCoaster parts: the rails, the supports and their joints, the ground plates, the train, and the switch block with its actuator. The v1.0 board sits in it exactly as designed, component by component.

<img src="docs/en/schemas/module-3d.jpg" alt="Wide view of the 3D model: the layout on its ground plates, the switch with its catwalk in the middle, and the train at the top of the vertical spike held by its lattice of beams." width="100%">

<img src="docs/en/schemas/plans-3d.jpg" alt="Six close-ups of the 3D model: the train on the switch, the train, the train up the spike, the board and its lit LEDs, the board on its mount under the track, and the wires going from the actuator and the sensor to the board terminals." width="100%">

The board sits under the track on a printed mount that clamps onto the two bars of the block's platform: four screws hold the board, the two cells hang underneath, and the LEDs and buttons face outwards. Two wires run from the actuator to the `ACTUATOR` terminal, and one cable runs from the train sensor, placed under the track right at the exit of the switch, to the `SENSOR 1` terminal.

> [!NOTE]
> The mount, the wiring and the place of the sensor are a proposal drawn in the model: they have not been printed or fitted on a real module yet.

<a id="tour"></a>
<img src="docs/en/sections/s04.png" alt="04 A tour of the board" width="100%">

The connectors all sit along the same edge, the buttons and LEDs along the opposite one, and the ESP32 antenna overhangs the board so the copper does not get in its way.

<img src="docs/en/schemas/carte.png" alt="The board seen from above, with fifteen numbered markers. Along the top edge, left to right: 01 the USB-C socket, 02 the BUTTONS connector, 03 the two SENSOR terminals, 04 the ACTUATOR terminal. On the left: 06 the charger and 05 the ESP32 module. In the centre: 07 the input protection, 08 the source selector, 15 the BOOT and RESET buttons. On the right: 09 the H-bridge and 10 the balancers. At the bottom: 11 the 3.3 V regulator, 12 the row of seven LEDs, 13 the OFF/ON switch and 14 the SWITCH button." width="100%">

<img src="docs/en/schemas/reperes.png" alt="The key to the fifteen markers. 01 USB-C socket, USB1: the 5 V input, recharges the cells and programs the ESP32. 02 BUTTONS, J2: four contacts for two remote buttons, A and B. 03 SENSOR 1 and 2, J3 and J4: two train detectors, reed switch or 3 V Hall effect. 04 ACTUATOR, J1: output to the two-wire 6 V linear actuator. 05 ESP32, U1: control, measurements and Wi-Fi. 06 Charger, U101: BQ25886, boosts the USB 5 V to charge the two cells in series. 07 Input protection, F1, F2 and U7: fuses, transistors against a reversed cell, 2 A electronic fuse. 08 Source selector, U3: TPS2121, picks between USB and the cells by itself, with no dropout. 09 H-bridge, U10: DRV8876, feeds the actuator one way or the other and measures its current. 10 Balancers, U102 and U103: one per cell, diverts the charge current above 4.20 V. 11 3.3 V regulator, U4: TPS62130. 12 Seven LEDs: POWER, CHARGE, WIFI, TRAIN, ERR, LEFT and RIGHT. 13 OFF/ON, SW3: master switch. 14 SWITCH, SW4: local control of the switch. 15 BOOT and RESET, SW2 and SW1: not needed in normal use." width="100%">

<a id="in-3d"></a>
<img src="docs/en/sections/s05.png" alt="05 The board in 3D" width="100%">

The board exists in three dimensions before it exists for real: every component is modelled in its place, at its size, with its height. The animation below turns that model around.

<img src="docs/schemas/rotation.webp" alt="The Switch Track board in 3D, making a full turn: the top side with its components, the ESP32 module whose antenna overhangs the edge, the terminals and the USB-C socket along the back edge, then the bottom side with the two 18650 cell holders." width="100%">

<img src="docs/en/schemas/vues.png" alt="Four views of the 3D model. Top: the green board and all its components. Bottom, cells fitted: the two blue 18650 cells lying side by side in their holders. The two holders: the board seen from underneath, at three quarters. Side view: the board resting on its two holders, the terminals and the capacitor standing above it." width="100%">

It served three purposes:

- **Checking the fit.** The two cell holders sit under the board without touching the terminal solder joints, and nothing sticks out of the 100 × 60 mm outline, except the antenna, on purpose.
- **Checking the access.** The USB-C socket, the terminals and the button connector are on the same edge; the switch and the `SWITCH` button stay within reach of a finger.
- **Showing the board.** The view is handled with the mouse: turn, zoom, show or hide the cells and the component names.

To handle it yourself, download [`hardware/vue3d/SwitchTrack_3D.html`](hardware/vue3d/SwitchTrack_3D.html) and open it in a browser: it is a single file, with nothing to install. Its labels are in French.

<a id="power"></a>
<img src="docs/en/sections/s06.png" alt="06 Power" width="100%">

Two sources, USB-C and the two cells, and a selector that goes from one to the other with no dropout. The board works while charging, and carries on when the cable is unplugged.

<img src="docs/en/schemas/energie.svg" alt="Animation of the power flow, in three situations that follow one another. On USB: current goes from the USB-C socket to the TPS2121 selector, then to the BUS, which feeds the H-bridge and the actuator on one side, the 3.3 V regulator and the ESP32 on the other; the charger is powered but charging stays blocked. USB, charging enabled: the ESP32 has measured each cell and gives both enables, IO17 and IO2, and the BQ25886 charger charges the cells. On cells: current leaves the cells, goes through the protection then the selector, and the BUS follows the cell voltage, from 5 to 8.4 V." width="100%">

Between the cells and the rest of the board, the protections follow one another: each covers a different failure, and none depends on the firmware.

<img src="docs/en/schemas/protections.png" alt="Six protections. Overcharge and discharge: the HY2120 opens the negative lead of the cells on overcharge, deep discharge or short circuit. Balancing: one HY2213 per cell diverts current above 4.20 V. Reversed cell: the link only closes if each cell is the right way round. Temperature: a sensor between the two holders reduces then suspends charging. Fuses: 5 A, then resettable, then 2 A electronic, with a 2.2 A limit at the selector. Charge locks: no single component failure allows unmonitored charging." width="100%">

<a id="charging"></a>
<img src="docs/en/sections/s07.png" alt="07 Charging" width="100%">

Charging two lithium cells in series without watching them is dangerous. So the board starts from the opposite assumption: **by default, it does not charge**. Two separate enables, given by running firmware, are needed for the charger to start.

<img src="docs/en/schemas/verrou.png" alt="The two locks. IO17, CHG_EN, high: acts on the charger disable pin, through transistor Q7. IO2, CHG_EN2, high: acts on the temperature sensor input, through Q8 and Q9. Both go through an AND function: charging is enabled only if both are given, by running firmware that measures each cell. By default both are low and charging is blocked." width="100%">

<img src="docs/en/schemas/charge.png" alt="The four states. IO17 low and IO2 low: charging blocked, the default state, ESP32 off, in reset, being uploaded to, or switch OFF. IO17 high and IO2 low: charging suspended, the charger believes it is out of temperature range and keeps its timers. IO17 low and IO2 high: charger stopped, its timers are reset. IO17 high and IO2 high: charging enabled, the only case where it starts." width="100%">

The two locks do not act on the same part of the charger. If one of the transistors fails, or if an ESP32 pin gets stuck, the other lock still holds.

<a id="layers"></a>
<img src="docs/en/sections/s08.png" alt="08 Four layers" width="100%">

The board is a stack of four sheets of copper, 1.6 mm thick in total. Here is the real copper of each one, taken from the manufacturing files.

<img src="docs/en/schemas/couches-eclatees.png" alt="Exploded view of the four copper layers, pulled apart from one another. 1, the top, in white: the tracks and pads of every component. 2, the first inner layer: an almost solid ground plane, only pierced by the vias. 3, the second inner layer: a few signal tracks. 4, the bottom: a ground plane, power tracks and the pads of the cell holders." width="100%">

<img src="docs/en/schemas/couches.png" alt="1 Top: components, power, signals, ground fill. 2 Inner 1: a continuous, one-piece ground plane. 3 Inner 2: signals. 4 Bottom: power, signals, ground fill, cell holders." width="100%">

- **The ground plane is never cut.** Layer 2 is in one piece: every current finds its return path right under its track.
- **Power has room.** The tracks carrying the actuator and cell current are 1 mm wide.
- **The rest is fine.** 0.15 mm track and clearance at the tightest, 653 vias.

<a id="pinout"></a>
<img src="docs/en/sections/s09.png" alt="09 Pinout" width="100%">

What the ESP32 drives, and what it reads. This is the reference map for writing the firmware.

<img src="docs/en/schemas/brochage.png" alt="The ESP32 pinout. Outputs: GPIO 25, DRV8876 IN1, actuator one way; GPIO 26, IN2, actuator the other way; GPIO 27, NSLEEP, bridge wake-up, low at rest; GPIO 17, CHG_EN, first charge enable; GPIO 2, CHG_EN2, second charge enable; GPIO 22, green WIFI LED; GPIO 23, white TRAIN LED; GPIO 15, red ERR LED; GPIO 13, green LEFT LED; GPIO 33, yellow RIGHT LED; every LED is lit when its pin is low. Inputs: GPIO 36, actuator current, 2.2 V per amp; GPIO 34, bridge fault, low = fault; GPIO 21, charger status, low = charging; GPIO 39, voltage of both cells, divided by 5.545; GPIO 32, lower cell voltage, divided by 2; GPIO 35, source in use, high = USB; GPIO 16, electronic fuse, low = fault; GPIO 4, SWITCH button; GPIO 18, remote button A; GPIO 19, remote button B; GPIO 14, detector 1; GPIO 5, detector 2; buttons and detectors are active low." width="100%">

The `POWER` and `CHARGE` LEDs do not go through the ESP32: they light up by themselves. Pin `IO12` must not be used.

<a id="method"></a>
<img src="docs/en/sections/s10.png" alt="10 Method" width="100%">

A board that is right rather than a board done fast. It was not drawn once and sent off: it was reviewed, fixed, then reviewed again.

<img src="docs/en/schemas/methode.png" alt="Six steps. 01 Review the schematic: every circuit checked against its manufacturer's datasheet, then fixed in a copy of the project. 02 Decide: four layers, USB-C and two cells, on-board charger, master switch, every choice is made by the author. 03 Place and route: by scripts in EasyEDA Pro, with its router then tracks computed one by one. 04 Have it reviewed: two passes by ten independent reviewers, charging, pinouts, bill of materials, routing, thermal, mechanical. 05 Fix everything: one blocking issue, about ten serious, about twenty minor, all fixed then reviewed again. 06 Check the files: every net rebuilt from the Gerber copper, then compared with the schematic." width="100%">

The result: zero errors in the schematic check, zero errors in the layout check, and 113 nets out of 113 identical between the schematic and the copper actually etched. The details are in the [design report](hardware/RAPPORT_SwitchTrack_v1.0.md) (in French).

What this method does not replace: a board on the bench. As long as no unit has been built and measured, the board remains a board verified on paper. The [test sheet](hardware/FICHE_TESTS_SwitchTrack_v1.0.md) (in French) says what to measure, in which order, at first power-up.

<a id="files"></a>
<img src="docs/en/sections/s11.png" alt="11 Files" width="100%">

Everything needed to understand the board, modify it or have it made is in [`hardware/`](hardware/).

- **The manual**: [`Manual_SwitchTrack_v1.0_EN.pdf`](hardware/Manual_SwitchTrack_v1.0_EN.pdf), and its French version [`Manuel_SwitchTrack_v1.0.pdf`](hardware/Manuel_SwitchTrack_v1.0.pdf).
- **The schematic**: [`Schema_SwitchTrack_v1.0.pdf`](hardware/schema/Schema_SwitchTrack_v1.0.pdf), two pages, the board then the cells and their charger.
- **Manufacturing**: in [`fabrication_v1/`](hardware/fabrication_v1/), the Gerber files, the bill of materials with LCSC numbers, the placement file, the netlist and the board drawing.
- **The project**: [`MicroCoaster-SwitchTrack.eprj2`](hardware/easyeda/MicroCoaster-SwitchTrack.eprj2), to open with EasyEDA Pro.
- **The 3D view**: [`SwitchTrack_3D.html`](hardware/vue3d/SwitchTrack_3D.html), to download and open in a browser.
- **Testing**: the [test sheet](hardware/FICHE_TESTS_SwitchTrack_v1.0.md) and its [test sketch](hardware/tests/SwitchTrack_test/), for the first power-up.
- **The report**: [`RAPPORT_SwitchTrack_v1.0.md`](hardware/RAPPORT_SwitchTrack_v1.0.md), every decision and every check.

<details>
<summary><b>Having the board made</b></summary>

<br>

The files in `fabrication_v1/` are in the format JLCPCB expects: the Gerber archive for the bare board, the bill of materials (`BOM`) and the placement file (`CPL`) for component assembly. A 100 × 60 mm board, four layers, 1.6 mm.

Before confirming an order, compare the placement picture shown by the manufacturer with the board drawing: the orientation of every polarised component is checked at that moment, not afterwards.

The two 18650 cells and the actuator are not part of the order.

</details>

<a id="firmware"></a>
<img src="docs/en/sections/s12.png" alt="12 Firmware" width="100%">

> [!WARNING]
> The firmware in this repository, version 2.0.0, targets the previous assembly: a DRV8871 on pins 21 and 22, two LEDs on pins 2 and 4. **It must not be uploaded as is to the v1.0 board**, whose pins differ: pin 2, for instance, is a charge enable there.

The firmware of the v1.0 board is **being written**. What it will do, seen from the user:

- **Buttons.** `SWITCH` on the board toggles the track; on the remote, button A selects the left, button B the right. They always work, even with no Wi-Fi and no controller.
- **Train on the switch.** The sensor wired to `SENSOR 1` lights the `TRAIN` LED, tells the controller, and forbids any move while a train is on the switch.
- **Charging.** It starts by itself when USB-C is plugged in, and the level of the cells is sent to the WebApp.
- **LEDs.** `WIFI`, `TRAIN`, `ERR`, `LEFT` and `RIGHT` always show the real state of the board.

The board also imposes six rules on it, which come straight from its electronics:

<img src="docs/en/schemas/exigences.png" alt="Six requirements. At start-up: both charge enables low before anything else, and the watchdog enabled. Charging: only if each cell is at 3.0 V or more, stop at 4.20 V at rest, resume below 4.15 V, twelve hours at most. Moving: the bridge awake only during a move, and 6 V on average at most across the actuator. End of travel: actuator current below 50 mA for 50 ms, with a maximum duration per move. On cells: no move below 7.0 V in total. Fault: immediate stop and report if the bridge or the electronic fuse complains." width="100%">

What does not change: configuration on first boot through a captive portal, the link to the controller, and the messages exchanged. The three sections that follow describe the current firmware, and that protocol will be kept.

<a id="protocol"></a>
<img src="docs/en/sections/s13.png" alt="13 Protocol" width="100%">

The module authenticates on connection, then talks JSON, over WebSocket.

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

<img src="docs/en/schemas/commandes.png" alt="Three commands. switch_left: throws the track to the left, also accepts left and switch_to_A. switch_right: throws the track to the right, also accepts right and switch_to_B. get_position: returns the current position without driving the actuator." width="100%">

The module answers every command and sends periodic telemetry with its position and its uptime. The position is also reported on every connection, so the server never drifts out of step with what the layout is actually doing.

`SERVER_USE_SSL` chooses between `ws` and `wss`. On a local development network, `ws` is enough. In production, or as soon as the server is reachable beyond the home network, switch to `wss`: without encryption, the module's authentication secret travels in the clear.

<a id="bringing-it-up"></a>
<img src="docs/en/sections/s14.png" alt="14 Bringing it up" width="100%">

This section is about the current firmware, on the previous assembly.

First copy [`include/env.h.example`](include/env.h.example) to `include/env.h` and fill it in: fallback portal credentials, the module identity and its secret. That file is not in git, and without it the firmware does not compile.

Requires [PlatformIO](https://platformio.org/) inside Visual Studio Code.

```bash
pio run                  # build
pio run -t upload        # upload the firmware
pio run -t uploadfs      # upload the portal to LittleFS
pio device monitor       # serial console, 115200 baud
```

1. Power the module. It creates a Wi-Fi access point.
2. Connect to it and open `http://192.168.4.1`.
3. Enter the target network.
4. The module reboots, joins the network and announces itself to the server.

The Wi-Fi credentials stay in the module's memory, never in the repository.

<a id="ecosystem"></a>
<img src="docs/en/sections/s15.png" alt="15 Ecosystem, licences and author" width="100%">

```ini
links2004/WebSockets        ; link to the controller
bblanchon/ArduinoJson       ; the messages exchanged
ayresnet/AyresWiFiManager   ; captive portal and reconnection
```

Embedded filesystem: **LittleFS**, which holds the portal pages. The common base for every module is the [WiFi Manager](https://github.com/Microcoaster/MicroCoaster_WifiManager/blob/main/README.en.md), the [LED bench](https://github.com/Microcoaster/ESP-32-led/blob/main/README.en.md) is its test version without the mechanics, and the driving is done from the [WebApp](https://github.com/Microcoaster/MicroCoasterWebApp/blob/main/README.en.md).

**Two licences.** The board files, in [`hardware/`](hardware/), are open hardware, under [CERN-OHL-S v2](hardware/LICENSE). The rest of the repository, firmware included, follows the [repository licence](LICENCE).

The pictures on this page come from no drawing software: they are HTML pages captured by Chrome and SVGs written by a script, kept in [`docs/tools/`](docs/tools/). Changing a text means changing one line.

---

<sub>MicroCoaster · Author: Cybertrist</sub>
