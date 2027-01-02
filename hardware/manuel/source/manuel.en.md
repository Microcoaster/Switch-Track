---
pied: MicroCoaster Switch Track v1.0, manual
---
!html
<section class="couverture">
<img class="vue" src="{{image docs/img/3d/module.jpg 210}}" alt="">
<div class="bas">
<img class="logo" src="{{logo-blanc}}" alt="MicroCoaster">
<h1>Switch Track</h1>
<p class="sous">Manual: build, wire, program and operate the motorised track switch</p>
<dl><div><dt>Board</dt><dd>v1.0</dd></div><div><dt>Program</dt><dd>1.0.0-dev.14</dd></div><div><dt>Edition</dt><dd>C, 30 December 2026</dd></div><div><dt>Hardware licence</dt><dd>CERN-OHL-S v2</dd></div></dl>
</div>
</section>
!fin

# Contents {#sommaire nu}

!html
<div class="deux">
!fin

!sommaire detail

!html
</div>
!fin

# The module {#module}

Switch Track is the motorised track switch of MicroCoaster, a miniature roller coaster. An electric actuator slides a section of track sideways, and the train takes the chosen track.

!figure fig-module l104 | docs/img/3d/module.jpg | The Switch Track on its own, table on the left: the straight track is in place and the board hangs under the chassis.

!html
<div class="cles">
<div><b>30 mm</b>of table travel, two positions</div>
<div><b>6 V, 1.1 A</b>at most for the two-wire actuator</div>
<div><b>1 or 2</b>train detectors</div>
<div><b>USB-C</b>or two 18650 cells, recharged on board</div>
</div>
!fin

## How it changes track {#principe}

The table carries two pieces of track, one straight and one curved. The actuator pushes or pulls it, and one of the two lines up with the rails.

- **`LEFT`**: the straight track is open, the train goes straight on.
- **`RIGHT`**: the table has moved, the train takes the diverging track.

!figure fig-mouvement rang l128 | docs/img/3d/table-left.jpg docs/img/3d/table-right.jpg | The table slides 30 mm. On the left, table at `LEFT`: the straight track is in line. On the right, table at `RIGHT`: the curved track joins the diverging branch. A train can run either way. The detector, a small light plate between the rails, sits on the common side.

The actuator has its own limit switches: at the end of its travel it cuts off by itself and holds its place without current. The module therefore has no position sensor.

A detector, at the bottom of the track, sees the magnet glued under the train go by. The module uses it to refuse to move under a train. In automatic mode, this pass is what triggers the change of track.

## Its parts {#pieces}

They can be seen on the whole module (figure [[fig-module]]) and, for the board and its support, from the rear (figure [[fig-montee]]).

| Part | What it does |
|---|---|
| **The table** | The moving block, with its two tracks. Only the table, its fasteners and the actuator rod move. |
| **The chassis** | The fixed frame, carried by four legs on a base. The table slides on it. |
| **The actuator** | A 6 V motor with a rod, fixed to the chassis. |
| **The walkway** | The fixed service path, behind the track. |
| **The v1.0 board** | All the electronics: ESP32, actuator drive, charger, cells. |
| **The support** | The part that hangs the board under the chassis. |

## Project status {#etat}

> [!IMPORTANT]
> **The v1.0 board has never been manufactured, and its support has never been printed.** The voltages, currents and times in this manual are design values, taken from the schematic and the datasheets, not measurements. The views of the module are computer renders.

The repository contains three programs. The rest of the manual always says which one it means.

| Program | For | What it does | In this manual |
|---|---|---|---|
| **Test program** `SwitchTrack_test` | A new v1.0 board | Checks the board part by part: voltages, LEDs, buttons, charging, actuator. Does nothing by itself. | Section [[service]] |
| **Firmware** `carte-v1` | The v1.0 board, once checked | The whole module: actuator, cells, charging, trains, Bluetooth, Wi-Fi, operating pages. | Sections [[firmware]], then [[serveur]] to [[conduire]] |
| **Firmware** `devkit` | A bare ESP32, a small off-the-shelf board, "ESP32 Dev Module" | The same without the board's electronics: the table movement is simulated. | Sections [[firmware]], [[commandes-esp32]], then [[serveur]] to [[conduire]] |

The `carte-v1` firmware has only run on a PC, against a **simulated** board, actuator and cells.

> [!CAUTION]
> **Each board has its own firmware. Never put `devkit` on the v1.0 board**: it would announce moves the actuator does not make, and would not watch the cells.

# Safety {#securite}

> [!CAUTION]
> **The board carries two lithium cells.** A shorted cell delivers several amperes and can catch fire. The legs of the cell holders have **no fuse at all**: never connect them together, nor to ground. To measure, use the `B+`, `MID` and `B-` points, each protected by 1 kΩ.

**The order to follow**

**No cells in a board that has not been checked.** On a new board, a shorted solder joint cannot always be seen.

**Only fit cells, mount or wire with the board off**: USB unplugged, power switch on `OFF`.

1. **Check the bare board**, lying on a table, without USB or cells: part 1 of the sheet (section [[service]]). With the ohmmeter, more than 2.5 kΩ between `B+` and `MID`, between `MID` and `B-`, and between `B+` and `B-`. Below that, never put cells in it.
2. **Follow the sheet to the end**, in order, with the test program. The cells only come in part 4, the actuator in part 8.
3. **Switch off, remove the cells and disconnect the actuator.** Install the firmware and do parts 1 and 2 of its first tests, without cells or actuator (section [[firmware]]).
4. **Switch off and put the cells back**, then switch on again for part 3, the calibration (section [[etalonner]]).
5. **Switch off and remove the cells.** Screw the board onto its support, put the cells back, then mount the support under the track and wire it (sections [[monter]] and [[cabler]]).
6. **Switch on again, track clear**, and finish the first tests: the actuator, then a full charge, under supervision.

**The cells**

- Two 18650 cells **without a built-in protection circuit**, same model, same state of charge.
- For the first fitting: each one between 3.6 and 3.9 V, less than 0.1 V apart. After that, never put back a cell that has dropped below 3.0 V: the firmware refuses to charge it.
- Follow the + and − marks printed on the back of the board, at both ends of each holder. The two cells sit **head to tail**. A reversed cell does not damage the board, but it slowly drains.
- If a cell heats up, swells or smells: unplug the USB, remove the cells with an insulated tool, and put them outside on a surface that cannot burn.

**The board**

- Nothing metallic under the board: the cell holders are underneath.
- Cells in place: no more ohmmeter, and never one probe tip on two legs of the holders at once.
- Do not leave the board charging unattended. The test program does not supervise charging over time; the firmware does, but has only been tested in simulation.
- **`JP1` stays open.** It is a pair of bare pads in the middle of the board. Joining them puts the charger output straight onto the cells: they would fill up with no control. It is a fallback for debugging, only to be used once `R191` and `R192` have been removed.
- The `ACTUATOR` terminal outputs up to 8.5 V and 1.1 A. Connect only the actuator to it, and never connect the actuator to `SENSOR`.

**The module**

- Keep fingers, wires and the train clear of the table while it moves. Until the actuator has been tuned, it moves by itself after power-up (section [[auto-reglage]]).
- A stop sent over the network can be lost. To stop for certain: cut the power.
- This board is a hobby prototype. It has not been through any electrical safety or electromagnetic compatibility test.

# What you need {#materiel suite}

## For the module {#materiel-module}

| What | How many | Details |
|---|---|---|
| MicroCoaster Switch Track mechanical kit | 1 | Table, chassis, legs, base, walkway, fasteners. |
| Electric linear actuator | 1 | 6 V, two wires, internal limit switches, 1.1 A at most, 30 mm stroke. |
| Switch Track v1.0 board | 1 | Ordered assembled: section [[commander]]. |
| Printed board support | 1 | Dimensions in section [[support]]. |
| M3 × 6 screws | 4 | To hold the board on its support. M3 × 8 with the cover. |
| M2 × 5 screws | 6 | For the three legs of the support. Four more with the tray. |
| 18650 cells | 2 | Same model, no built-in protection. |
| Train detector | 1 or 2 | Reed switch, or Hall effect sensor that works from 2.7 V, with an open-collector output: DRV5013, DRV5023 or DRV5032, for example. |
| Magnet | 1 per train | Under the train, in line with the detector. It must trigger it for at least 20 ms at every pass: below that, the firmware ignores it. |
| Flexible wire | a few tens of cm | Red and black for the actuator; yellow, red and black for each detector. |
| USB-C power supply | 1 | 5 V, 3 A, with a **USB-C socket**: essential to run without cells. |

> [!WARNING]
> Hall effect sensors made for 5 V, such as the "3144" or the KY-003 module, **do not work** here: the board powers its detectors at about 2.9 V.

External buttons, optional: two simple contact buttons and a 4-way JST XH connector, 2.5 mm pitch.

## For checking and programming {#materiel-outils}

| What | For |
|---|---|
| Digital multimeter, 10 MΩ input | Commissioning the board (section [[service]]) and calibrating the cell reading (section [[etalonner]]). No low-impedance mode ("LoZ"): it spoils the reading. |
| USB-C cable **that carries data** | Programming. A charge-only cable will not do. |
| Bench power supply, if possible | The first power-up, set to 5.0 V and limited to 0.5 A (sheet, part 2). |
| USB-C cable with bare wires, or USB-C adapter with screw terminals | Connecting this supply to the USB-C socket: + to `VBUS`, − to ground. Check the polarity with the multimeter before plugging in the board: the wire colours are no guarantee. |
| USB-C tester and 6.8 Ω, 10 W resistor | Checking that the board really takes the current of a 3 A port (sheet, step 2.9). |
| Oscilloscope | Checking that the firmware really cuts the actuator when something fails ([first tests](docs/en/board-tests-v1.md), part 2). A multimeter is too slow for this part. |
| 47 Ω resistor, 2 W or more | The same part: it takes the place of the actuator on `ACTUATOR`. It can get hot. |
| Ammeter, 2 A at least | Comparing the actuator current with the firmware's reading (first tests, part 4). The 10 A range of a multimeter will do. |
| Computer | The Arduino IDE for the test program; Python and Node.js for the firmware and the pages. |
| Bare ESP32, "ESP32 Dev Module" | Trying the firmware and the pages without the board. |

## Getting the files {#fichiers}

Everything is in the [Microcoaster/Switch-Track](https://github.com/Microcoaster/Switch-Track) repository. With Git:

```
git clone https://github.com/Microcoaster/Switch-Track.git
cd Switch-Track
```

Without Git: "Code" button, then "Download ZIP". Paths in this manual start from that folder.

# Ordering the board {#commander suite}

The files are in [hardware/fabrication](hardware/fabrication), ready for JLCPCB, which makes the circuit and fits the parts.

| File | What it contains |
|---|---|
| `Gerber_SwitchTrack_v1.0.zip` | The printed circuit: four copper layers, solder mask, markings, drills. |
| `BOM_SwitchTrack_v1.0.csv` | The list of the 232 parts: 86 part numbers, with their LCSC codes. |
| `CPL_SwitchTrack_v1.0.csv` | The position and orientation of each part. |
| `PCB_SwitchTrack_v1.0.pdf` | The placement and drill drawings, and the parts list. It shows neither pin 1 nor the polarities: for the orientation of the parts, section [[sens]]. |
| `Netlist_SwitchTrack_v1.0.net` | The list of connections, for checking. |

## The options {#options}

1. Upload the Gerber file, then set:

| Option | Value |
|---|---|
| Layers, thickness | 4 layers, 1.6 mm |
| Copper | 1 oz outside, 0.5 oz inside |
| Solder-mask colour | **Any.** White markings, or black on a white mask. |
| Finish | ENIG |
| Assembly | **Standard, both sides.** "Economic" assembly does not fit the ESP32. |
| Confirm parts placement | Yes, without automatic approval |

2. Upload the BOM, then the CPL.
3. Copy these two remarks into the order:

```
Solder mask bridge is required.
ESP32 antenna overhangs the board edge on purpose.
```

4. Check the orientation of the parts on the placement image, with the table below. Then pay.

Why any colour works: the thinnest mask bridge on the board is 0.149 mm. JLCPCB asks for at least 0.13 mm in black and white, and 0.10 mm in the other colours. The first remark asks them to keep these bridges; the second keeps the antenna, which overhangs by 6 mm, from being taken for a mistake.

> [!TIP]
> A shorter way: open [the EasyEDA project](hardware/easyeda/MicroCoaster-SwitchTrack.eprj2) in EasyEDA Pro, then choose to order the PCB and its assembly from JLCPCB. The editor sends the Gerber, BOM and CPL files itself.

## Orientation of the parts {#sens}

The manufacturer's placement image is the only possible check before assembly. Board seen from above, connectors at the top, ESP32 on the left:

!tableau orientations

If a question comes up about the vias, answer: *plug where possible, tent the others, leave the thermal-pad vias as drawn*. If a part is out of stock, do not accept a substitute without reading its datasheet: pinout, maximum voltages, package.

# Commissioning the board {#service suite}

A new board is checked **in the order of the commissioning sheet**, one sheet per board. A printable version, with boxes to fill in, is available: [Commissioning_sheet_SwitchTrack_v1.0_EN.pdf](hardware/manuel/Commissioning_sheet_SwitchTrack_v1.0_EN.pdf). Allow about an hour, as an estimate.

> [!CAUTION]
> **No cells before part 4.** The sheet starts with the board alone, with the ohmmeter, without USB or cells. If the reading is below 2.5 kΩ between `B+` and `MID`, between `MID` and `B-`, or between `B+` and `B-`, never put cells in this board: no fuse protects this place.

Leave the board on a table: do not mount it under the track before the whole sheet has passed. Once it is under the chassis, its test points are hard to reach.

> [!WARNING]
> From part 3 on, the board carries the **test program**, `hardware/tests/SwitchTrack_test/SwitchTrack_test.ino`. The firmware comes afterwards, once every part has passed (section [[firmware]]).

## Loading the test program {#charger-test}

This is part 3 of the sheet. Parts 1 and 2, with no program, come before it.

1. Install the [Arduino IDE](https://www.arduino.cc/en/software) 2.
2. In the boards manager, install "esp32" by Espressif Systems.
3. Open `hardware/tests/SwitchTrack_test/SwitchTrack_test.ino`.
4. Plug the board in through USB-C, power switch on `ON`. On `OFF`, the computer sees nothing.
5. Choose the "ESP32 Dev Module" board and the serial port that has just appeared (CP2102N).
6. Upload. The board enters programming mode by itself; if not, hold `BOOT` during "Connecting…".
7. Open the serial monitor at **115200 baud**. The menu appears. If not, type `?`.

The program does nothing by itself: charging is locked, the actuator sleeps. Each test is started by a key, and the risky ones stop on their own. Its messages are in French.

| Key | Test |
|---|---|
| `e` | General status: source, `BUS`, faults, cells, charging |
| `u` | Live: USB, current advertised by the port, `BUS` |
| `l` `L` | The five ESP32 LEDs, one by one, then in pairs |
| `b` | Buttons and detectors, live |
| `m` | Cell voltages, to compare with the multimeter |
| `1` `2` `3` | The charge locks, one after the other |
| `W` | Wakes the cell protection, 2 s |
| `C` | Real charge, 10 s |
| `a` `z` | A 0.3 s actuator pulse, one way then the other |
| `A` `Z` | A full stroke, 6 s at most |
| `B` `S` `i` `v` | Part 9 only: blocked actuator, second supervisor, two settings |
| `x` | Stop everything |

## The nine parts of the sheet {#parties}

| Part | The board is connected to | What is checked |
|---|---|---|
| **1. Board alone** | nothing | Solder joints; no short on `3V3`, `BUS`, `USB`, `VBAT`, `SYS`, nor between `B+`, `MID` and `B-`. |
| **2. On USB** | USB | 5 V, `BUS`, 3.3 V; nothing gets hot; the serial port appears; the current taken from a 3 A port. |
| **3. Test program** | USB | Upload, LEDs, buttons, detectors. |
| **4. With the cells** | USB and cells | Polarity and voltage of each cell; waking the protection; calibration readings. |
| **5. The charge locks** | USB and cells | No charging without both permissions. |
| **6. Real charge** | USB and cells | The board charges for 10 s, then stops. |
| **7. On cells** | cells | Switching from USB to the cells. |
| **8. The actuator** | USB, cells, actuator | Both directions, the current, the stop at the end of travel. |
| **9. First board** | depends on the test | The limits and the second charge supervisor. One board per production run, with laboratory equipment. |

A single failure in part 5, or a `CHARGE` LED that stays steady without permission: unplug the USB, remove the cells and stop using the board.

## Where to measure {#points}

Each point is a round pad with its name printed next to it. Exact values and positions: section [[donnees-points]].

!figure fig-points | docs/img/schemas/points-de-test.svg | The ten test points, where they are on the board seen from above, with the expected reading. In solid red, the three cell points, through 1 kΩ.

> [!CAUTION]
> **Never measure on the legs of the cell holders**: a probe tip that bridges two of them is a direct short across a cell, with no fuse. The `B+`, `MID` and `B-` points are there for that: if they touch, about 4 mA, no more.

# Installing the firmware {#firmware suite}

The firmware goes on a **bare ESP32**, to try it, or on the **v1.0 board** that has passed its whole sheet. On a bare ESP32, the change of track is simulated: it takes 1.2 s and always succeeds.

> [!CAUTION]
> **Before flashing `carte-v1`: switch the board off, remove the cells and disconnect the actuator.** This firmware moves the table without being asked, 15 s after power-up at the earliest, until the actuator has been tuned (section [[auto-reglage]]).

1. Install [Python](https://www.python.org/downloads/), then PlatformIO:

```
pip install platformio
```

2. Plug in the ESP32 or the board through USB, and run **the** command that matches it, from the root of the repository:

```
python -m platformio run -e devkit -t upload       # a bare ESP32
python -m platformio run -e carte-v1 -t upload     # the v1.0 board
```

3. Open the serial port, press the reset button and note what appears:

```
python -m platformio device monitor
```

```
MicroCoaster Switch Track 1.0.0-dev.14 (v1.0)
  pairing code : 1234 5678
  technical id  : MC-ST-A1B2C3
```

On the v1.0 board, the first line ends with `(v1.0)`. On a bare ESP32, there is nothing after the version.

> [!IMPORTANT]
> **The eight-digit code is the key to the module.** It is drawn at random on the first start, and asked for to pair the module, change its Wi-Fi or erase it. It only appears here: write it on a label stuck to the module. This is the "code de l'étiquette" (code on the label) that the pages mention.

To simulate a train, connect IO14 to `GND` for a moment: detector 1 sees it pass. IO5 does the same for detector 2.

## On the v1.0 board: the first tests {#premiers-essais}

Before trusting the `carte-v1` firmware with the actuator and the cells, follow [docs/en/board-tests-v1.md](docs/en/board-tests-v1.md), in order: without cells or actuator, then the guards, the calibration, the actuator and charging.

Parts 1 to 3 are done on a table; the cells come back in part 3, board off. Then switch off, mount and wire the board (sections [[monter]] and [[cabler]]), and switch on again, track clear, for part 4, the actuator, and part 5, charging. A paired module is needed: start the server (section [[serveur]]), then add the module (section [[relier]]).

The following commands have no button in the pages. They are sent from `tools/banc`, with the server started by `npm run start:essais` (section [[serveur]]). `CODE` is the module code. On Windows, type them in Git Bash: PowerShell removes the quotes.

## Calibrating the cell reading {#etalonner}

Once per board, cells between 3.6 and 3.9 V, USB plugged in, actuator still. Measure `VBAT` and `MID` with a multimeter, then give both values, in volts:

```
CODE=12345678 node ordre.js MC-ST-A1B2C3 '{"cmd":"calibrate","vbat":7.62,"mid":3.81}'
```

**Without calibration, the firmware does not charge.** Beyond 8% of difference, it refuses: the fault is on the board.

If the cell protection stays open with USB plugged in, the `{"cmd":"wake_battery"}` command wakes it. It only works once per plug-in.

## Tuning the actuator {#auto-reglage}

> [!WARNING]
> **The table moves by itself**, 15 s after power-up at the earliest, as long as the actuator has never been tuned. The track must be clear at every power-up.

Tuning starts in manual mode, the factory mode, if no train is detected, if no emergency stop is engaged and if the cells are not too low. Otherwise it waits, and starts as soon as everything is in place. It is tried once per power-up. With no actuator connected, it fails and tries again at the next power-up.

The actuator has no position sensor: the firmware follows it through its current. It makes five or six moves, in half a minute, measures the current and the duration, then works out its thresholds. Before that, it uses cautious values, taken from a [simulated actuator](docs/en/actuator-simulation.md).

| To | Command |
|---|---|
| Start again, after a change of actuator or assembly | `{"cmd":"tune_actuator"}` |
| Swap left and right, without touching the wires | `{"cmd":"set_actuator","invert":true}` |

# Mounting the board {#monter suite}

!figure fig-montee | docs/img/3d/carte-montee.jpg | The back of the module: the board and its cells sit in the support, under the chassis, connectors facing outwards.

The board hangs under the track, parallel to it. The LEDs, the power switch and the `SWITCH` button are at the front; the connectors are at the back; the cells are underneath, in free space.

> [!CAUTION]
> **Only mount a board that has passed its whole sheet** (section [[service]]) and parts 1 to 3 of the first firmware tests (section [[premiers-essais]]). During the whole assembly: USB unplugged, power switch on `OFF`. Nothing metallic may touch the underside of the board.

## The support {#support}

It is a printed frame that sits under the four edges of the board, with three legs that screw under the two cross-beams of the chassis. Nothing is attached to the legs of the kit, and nothing blocks the connectors.

!figure fig-support | docs/img/schemas/support.svg | The support from above, from the front and from the right end, in millimetres, then in perspective. The dotted outline is the board. The dash-dot line is the underside of the chassis cross-beams.

!tableau support

Its dimensions come from the 3D mock-up (`tools/pupitre/maquette.js`). **To print it, use the file in the `impression-3d/` folder**, which prevails: its frame is thicker, and its legs are slightly shifted. The frame must leave a passage for the screwdriver below the leg screws, which are tightened from underneath.

## The steps {#etapes-montage}

Steps 1 to 4 are done on a table.

1. **Switch off and remove the cells**: USB unplugged, power switch on `OFF`. A screw dropped on the board then cannot short anything.
2. **Place the board** in the frame, components up. The ESP32 antenna overhangs on the left.
3. **Fit** the four M3 screws, without forcing. A 7 mm washer fits on top; underneath, it almost touches a cell holder.
4. **Put the cells back** in their holders, as in section [[accus]], power switch still on `OFF`. This is the moment: once the module is assembled, only about 24 mm remain underneath.

   The `impression-3d/` folder also contains a **cover** and a **tray**, both optional, which protect and hide the board. The cover goes on at step 3, under the same screws, as M3 × 8. The tray is screwed on after the cells, with four M2 × 5 screws; it then has to be removed to change them.
5. **Offer up the support** under the chassis, antenna towards the actuator, connectors to the back. The narrow part goes between the two legs of the common track.
6. **Screw the three legs** flat under the cross-beams: the two wide ones on the left, the thin one at the front, between the power switch and the button.
7. **Check** that the table slides by hand without touching anything, with the actuator rod uncoupled from the table. Even unplugged, the actuator holds its place: as long as its rod is attached, the table does not move. Couple the rod again afterwards.

!figure fig-commandes l98 | docs/img/3d/commandes.jpg | The front edge of the board, seen from above: seven LEDs, the `OFF` / `ON` switch and the `SWITCH` button.

> [!WARNING]
> Keep the wires away from the antenna, on the left of the board. Nearby metal and cables shorten the Wi-Fi and Bluetooth range.

# Wiring {#cabler suite}

**Board off: USB unplugged, power switch on `OFF`.** All the connectors are on the back edge.

The cells are already in place. On `OFF`, the actuator and the detectors get nothing, but the legs of the holders stay connected to the cells, with no fuse: keep tools and bare wires away from them.

!figure fig-cablage l132 | docs/img/3d/cablage.jpg | The wiring: the actuator on `ACTUATOR` (red and black), the detector on `SENSOR 1` (yellow, red and black).

!figure fig-ports | docs/img/schemas/ports.svg | The five connectors, pin by pin, in the order they sit on the board; voltages and currents are calculated, and `OUT1` and `OUT2` are not printed on the circuit. The `BUTTONS` wires are grey because their colour is up to you.

## The actuator {#cabler-verin}

| Wire | `ACTUATOR` terminal |
|---|---|
| Red | `OUT2`, on the left when the board is seen connectors up |
| Black | `OUT1`, on the right |

Both wires leave the back of the actuator and make a loose loop behind the board. Leave some slack, with nothing stretched over the board. There is no fixed polarity: if the table moves the wrong way, swap the two wires.

## The detector {#cabler-detecteur}

!figure fig-detecteur l84 | docs/img/3d/detecteur.jpg | The detector, between the rails, at the end of the common track; its three wires run down to `SENSOR 1`.

| Wire | `SENSOR 1` terminal |
|---|---|
| Yellow | `S`, the signal |
| Red | `3V`, the supply |
| Black | `G`, ground |

The detector goes at the bottom of the short fixed rail next to the table, **on the side where there is only one track**: every train passes over it. Its three wires leave by the back of the track, hang behind the board and reach `SENSOR 1` without crossing.

A reed switch has only two wires: connect them to `S` and `G`, either way round, and leave `3V` empty.

`SENSOR 2` takes a second, optional detector. Its place decides what it adds: section [[detecteur2]].

## External buttons {#cabler-boutons}

The `BUTTONS` connector takes two buttons: one between `A` and `G`, the other between `B` and `G`. The contacts are in the order `B`, `A`, `3V`, `G`.

## Before turning the power back on {#avant-courant}

- The actuator is on `ACTUATOR`, never on `SENSOR`.
- No wire strand sticks out of a terminal.
- Pull each wire gently: none comes out.
- Nothing is in the way of the table, and the track is clear: if the actuator has not been tuned yet, the table will move by itself (section [[auto-reglage]]).
- Switch on again on USB first: once cells have been fitted, their protection may still be open (section [[accus]]).

# Powering {#alimenter suite}

The charger powers the whole board. USB feeds it when plugged in, and the cells take over otherwise, without interruption. If an effort exceeds what USB gives, the cells add what is missing.

| Source | What changes |
|---|---|
| **Two 18650 cells**, with or without USB | The actuator gets its full 6 V, as long as the cells total at least 7.0 V, with 3.4 V each. Without USB, the board only starts above a total of 6.2 to 7.1 V, depending on the board. |
| **3 A USB-C**, no cells | The actuator gets 5 V: it is a little slower. |
| **1.5 A USB-C**, no cells | The actuator gets 4 V. The margin is thin: to be tested. |
| **0.5 A port**, no cells | The board runs, but refuses to move. Any charger with a USB-A socket counts as 0.5 A. |

!figure fig-sources | docs/img/schemas/sources-energie.svg | What each source allows. An empty outline shows what the port advertises, or the actuator's 6 V; the filled part, what the board takes or gives. Typical calculated values.

The board reads by itself what the port advertises, and sets its current accordingly: about 0.5 A, 1.3 A or 2.45 A.

!figure fig-energie | docs/img/schemas/energie.svg | The power path. USB feeds the charger; the cells fill up from it, or take over. Dashed in green, the two charging permissions given by the ESP32, `IO17` and `IO2`. Six of the seven LEDs run on the 3.3 V; `CHARGE` is powered by the charger. Voltages and currents are calculated values.

The `OFF` / `ON` switch cuts the `BUS` and the 3.3 V: no ESP32, no actuator, even with USB plugged in. On `OFF`, the cells still supply 56 to 76 µA, about 50 mAh a month. Remove them before storing the module for long.

## Fitting the cells {#accus}

!figure fig-dessous l88 | docs/img/3d/carte-dessous.jpg | The underside of the board carries the two holders and their 18650 cells, fitted head to tail.

> [!CAUTION]
> **No cells in a board that has not been checked.** There must be more than 2.5 kΩ between `B+` and `MID`, between `MID` and `B-`, and between `B+` and `B-`: part 1 of the sheet (section [[service]]). Once the cells are in place, no more ohmmeter.

The cells are fitted with the board off and on the table: for part 4 of the sheet, for the calibration, then once the board is screwed onto its support (section [[etapes-montage]]).

1. Measure each cell: between 3.6 and 3.9 V for the first fitting, and less than 0.1 V between the two.
2. Power switch on `OFF`, USB unplugged.
3. Fit the cells following the marks. Connectors at the top, seen from above: the + of `BT1` is on the antenna side, the + of `BT2` on the opposite side.

**The board may stay off on cells right after this.** Its protection waits for a charging current before it closes. Plug in the USB, set the switch to `ON`, and wake the protection with the `W` key of the test program (section [[service]]), or with the `wake_battery` command of the firmware (section [[etalonner]]).

## Charging {#charger}

Charging goes through USB-C. It has one rule: **the board only charges if a program allows it**, with two permissions at once, IO17 and IO2.

The charger only sees the total voltage of the two cells. The ESP32 measures each cell, so it is the one that gives permission. Both signals are held at 0 by resistors. ESP32 off, restarting or being programmed, or power switch on `OFF`: no charging.

| IO17 | IO2 | Charging | Expected `CHARGE` LED |
|---|---|---|---|
| 0 | 0 | locked | off or blinking, never steady |
| 1 | 0 | suspended | blinking |
| 0 | 1 | locked, charger stopped | off |
| 1 | 1 | allowed | steady while charging |

Rules to follow:

- Prefer a 1.5 or 3 A USB-C port. Charging also works on 0.5 A, but slowly.
- Allow 5 to 6 hours for a full charge, by calculation.
- Charge between 2 and 45 °C. The charger stops by itself outside this range. Above about 33 °C, it finishes at 8.0 V instead of 8.4 V: this is intended, a warm cell wears less that way.
- The test program only runs a 10-second trial. It does not replace a charger.

!figure fig-charge l150 | docs/img/schemas/charge.svg | How a charge runs, cell by cell. Each time USB is plugged in, the program tries each permission alone, then charges if each cell is at 3.00 V or more. While charging, `IO2` drops for 1.2 s at each reading at rest. Charging stops at 4.20 V and resumes below 4.15 V. A dot marks a reading that decides. Calculated sequence; in the upper part, the time axis is not to scale and the number of readings is symbolic.

**With the `carte-v1` firmware**, charging runs by itself, with USB plugged in and the switch on `ON`. The cell reading must first be calibrated (section [[etalonner]]).

- It tests both permissions at every plug-in, then charges if each cell is at 3.00 V or more.
- It stops when a cell reaches 4.20 V at rest, and after 12 hours in any case, or 24 on a 0.5 A port.
- It cuts the charge during a move, an emergency stop or an update.
- A second supervisor, the `U21` circuit, cuts the charge if a cell reaches about 4.25 V, even if the program is wrong.

**On cells**, it gives a warning below 7.2 V in total, no longer moves below 7.0 V, then goes to sleep near 6.6 V. Only USB wakes it: the button does nothing.

# Buttons and LEDs {#commandes suite}

!figure fig-reperes | docs/img/schemas/reperes.svg | The functions of the board, each with its part reference. The named parts are lit, the rest is dimmed. The ESP32 antenna overhangs on the left; both cells are underneath.

## On the v1.0 board {#commandes-carte}

!tableau commandes

!tableau voyants

`POWER` and `CHARGE` do not depend on any program. The other five LEDs are driven by the `carte-v1` firmware:

| LED | Steady | Blinking |
|---|---|---|
| `WIFI` | Connected to the server. | Slowly: waiting to be set up. Fast: no Wi-Fi or no server. |
| `TRAIN` | A train is on the switch. | |
| `ERR` | Actuator, cell or charging fault. | One flash every 2 s: weak cells. |
| `LEFT`, `RIGHT` | This track is in line. | The table is on its way there. Both together: emergency stop. |

The `SWITCH` button has the same presses, short and long, as `BOOT` on a bare ESP32 (next table); it is the `WIFI` LED that goes off, then flickers. The external buttons ask for the left track (`A`) and the right one (`B`).

## On a bare ESP32 {#commandes-esp32}

The `devkit` firmware uses the only button and the only LED of an off-the-shelf ESP32. Its `BOOT` button stands in for the `SWITCH` button.

| Press on `BOOT` | Blue LED while pressed | Effect |
|---|---|---|
| Short | | Changes track. |
| 2 to 5 s | off | After an emergency stop: re-arms, and nothing else. Otherwise: declares the track clear. |
| 5 to 10 s | flickers | Turns Bluetooth back on for 2 minutes, without erasing anything. |
| 10 s | | Erases everything: Wi-Fi, server and settings. The module keeps its code; on the v1.0 board, its calibration and actuator thresholds too. |

| Blue LED (IO2) | Meaning |
|---|---|
| Blinks slowly | The module is waiting to be set up. |
| Blinks fast | The Wi-Fi or the server is missing. |
| Steady | It is connected to the server. |

Two optional LEDs, each with its 330 Ω resistor to ground, show the track: IO13 for `LEFT`, IO15 for `RIGHT`. The one for the target track blinks during the move. Both blink together during an emergency stop.

# Starting the server {#serveur suite}

A program, on a computer at home, links the modules to the operating pages, with no account and no internet. The pages only open on that computer, and nothing is encrypted: this system is made for a home network. **Do not open its ports to the internet.** The pages are in French.

Install [Node.js](https://nodejs.org) 22.19 or later, then:

```
cd tools/banc
npm ci --ignore-scripts                  # the first time only
npm start
```

The server shows its addresses, then "Banc prêt." (ready). Leave the window open. If the computer's firewall asks, allow Node.js on the **private** network: modules connect through port 1883, and download their updates through port 8081.

| Address, on this computer | What it shows |
|---|---|
| `http://localhost:8080/poste/boitiers.html` | **The circuit**: one control box per module. The page to bookmark. |
| `http://localhost:8080/poste/boitiers.html?demo=1` | **The demonstration**: ten made-up modules, with nothing plugged in. |
| `http://localhost:8080/poste/` | **What needs attention**: the list of modules and problems to solve. |
| `http://localhost:8080/` | **The test bench**: every message, for debugging. |

!figure fig-circuit l136 | docs/img/interface/circuit.png | The circuit page: each module is a small control box showing its current track; here, ten simulated modules, one offline and one in emergency stop.

**Without an ESP32**, a simulated module runs in a second window. It appears on the page by itself, with the code `12345678`:

```
cd tools/banc
npm run faux-module
```

# Pairing a module {#relier suite}

On the server computer, with **Chrome or Edge** and Bluetooth turned on. The ESP32 is plugged in and its blue LED (`WIFI` on the v1.0 board) blinks slowly. On the circuit page, choose **Ajouter un module** (add a module).

1. **Find the module.** "Rechercher" (search), then choose "Switch Track XXXX": the last four characters of its identifier.
2. **Type its code**, the eight digits noted during installation.
3. **Choose the Wi-Fi** in the list given by the module, then type the password. The ESP32 only knows 2.4 GHz Wi-Fi.
4. **Give the module a name.** It is paired: the same LED stays on.

!figure fig-ajouter rang | docs/img/interface/ajouter-code.png docs/img/interface/ajouter-wifi.png docs/img/interface/ajouter-pret.png | Steps 2, 3 and 4: the module's code, the Wi-Fi network, then the name.

The "Ouvrir le module" button leads to the list of modules. Go back to `poste/boitiers.html` to find its control box.

A wrong code is refused, and the next attempt has to wait 2 seconds. After ten, the module refuses everything for 5 minutes.

## Without Bluetooth {#sans-bluetooth}

A module that knows no Wi-Fi also opens its own network, `MicroCoaster-SwitchTrack-XXXX`, without a password. Connect to it from a phone: a setup page opens. Choose the home Wi-Fi, then enter in "Server address" the address the server shows on the line "Adresse à donner au module", and 1883 in "Server port".

## Changing the Wi-Fi, or erasing everything {#changer-wifi}

- **From the page**: open the door of the control box, then the second panel, and press `CHANGER` (change). If the new network does not lead to the server within 30 seconds, the module goes back to the old one.
- **On the spot**: hold the button for 5 to 10 s. Bluetooth comes back for 2 minutes; start "Ajouter un module" again.
- **Erase everything**: hold the button for 10 s. The module restarts as new, with the same code.

# Operating the switch {#conduire suite}

!figure fig-boitier l150 | docs/img/interface/boitier.png | The control box of a module: the switch seen from above, the `LEFT` and `RIGHT` tracks, the mode, `VOIE LIBRE` (track clear) and the emergency stop.

| Control | Effect |
|---|---|
| `LEFT`, `RIGHT` | Changes track. The light comes on when the module has confirmed, never on the click. |
| `MODE` | `MANU`: the table only moves on command. `AUTO`: it follows the passes of the train. |
| `VOIE LIBRE` | Track clear. Hold for one second: makes the module forget a train it still believes is there. **First check that the track really is clear.** |
| `URGENCE` | Emergency stop: stops everything as soon as it is pressed. Hold for one second to re-arm. |

The button on the module also changes track, even without a network. In every case, **the module decides**: it refuses to move when a train is there, when the table is already moving or during an emergency stop, and the display says why.

## The emergency stop {#urgence}

- The move is cut wherever the table is. Its position becomes unknown until the next move.
- The stop is kept in memory: cutting the power does not lift it.
- On re-arming, nothing restarts by itself. In automatic mode, the first pass is counted but triggers nothing. Declaring `VOIE LIBRE` gives control back at once.

!figure fig-arret l128 | docs/img/interface/boitier-arret.png | Emergency stop engaged: the track controls stay off until it is re-armed, by holding the button for one second.

## Automatic mode {#auto}

The train passes the detector. The module waits until it has cleared, changes track behind it, counts its next passes, then puts the table back.

The box opens in two steps. The latch, on the right, opens the door on the sequence; the one on the sequence opens a second panel on the module. Pressing the open part, on the left, or the Escape key, goes back one level. In the sequence, nothing is sent before `APPLIQUER` (apply).

!figure fig-sequence | docs/img/interface/boitier-sequence.png | Door open, the sequence: the place of the second detector and the program of the automatic mode.

| Setting | Factory | Meaning |
|---|---|---|
| `DÉPART` | `RIGHT` | Start: the track where the table must be to begin. Elsewhere, the display says "Mauvais départ" (wrong start). |
| `RETOUR AU DÉPART` | yes | Back to start: put the table back at the end. |
| `AVANT` | 1 | Before: passes to count before changing track, from 1 to 9. |
| `APRÈS` | 1 | After: passes to count next, from 0 to 9. |
| `ATTENTE` | 30 s | Wait: without a train for this long, the sequence is dropped and control is given back. |

| For | `AVANT` | `APRÈS` |
|---|---|---|
| One pass, then reversing through the other track | 1 | 1 |
| Rolling back in the spike, the vertical track, then leaving again | 1 | 2 |
| Several runs back and forth, then the exit | 2 to 9 | 1 |

!figure fig-circuit3d l140 | docs/img/3d/circuit.jpg | The module in a circuit: the straight track climbs the spike, the other branch leaves to the side.

## The second detector {#detecteur2}

| Place on the page | Where to put it | What it adds |
|---|---|---|
| `LEFT` or `RIGHT` | On the other side of the table, on that track | The module knows when the train really is on the switch. |
| `PRÈS` (near) | Next to the first one, a little further from the table | The direction of each pass. |
| `LOIN` (far) | Further along the circuit | The train leaving for good: it brings the table back, instead of the `APRÈS` count. |
| `AUCUN` (none) | | Factory setting, a single detector. |

## Updating a module {#maj}

The server offers each module the program of its board, built on the same computer. After `python -m platformio run -e devkit -e carte-v1`, a module with another version shows `INSTALLER` (install) behind the second panel of its box. It downloads the program, checks it, restarts, tries it for 10 seconds, then keeps it. If that fails, it goes back to the old one by itself. Over the network, the v1.0 board refuses the program of a bare ESP32; over the cable, nothing checks it.

!figure fig-boitier-module | docs/img/interface/boitier-module.png | Second panel open, the module: the link to the server, the name, the Wi-Fi, updating and removal.

# Troubleshooting {#depannage suite}

## The v1.0 board {#depannage-carte}

| What happens | Likely cause | What to do |
|---|---|---|
| The computer sees no serial port | Power switch on `OFF`, cable without data, missing driver | Switch to `ON`, change the cable, install the "CP210x" driver from Silicon Labs. |
| The upload does not start | Automatic programming mode failed | Hold `BOOT` during "Connecting…". |
| Nothing lights up on cells | Protection open after fitting the cells, or cells too low | USB plugged in, `W` key of the test program or `wake_battery` command. Cells at 3.6 V each at least. |
| `CHARGE` blinks, USB plugged in | Charging not allowed | Normal with the test program. With the firmware: calibrate the cell reading, then check the emergency stop and the voltage of each cell. |
| The module goes off on cells and the button does nothing | Cells almost empty: it has gone to sleep | Plug in USB. |
| `ERR` steady | Actuator, cell or charging fault | With the server running, open `http://localhost:8080/flux`: `fault`, `power` and `actuator` give the cause there. Their meaning is in the [protocol](docs/en/protocol.md). |
| A move fails, position unknown | Actuator unplugged, wire cut or table blocked | Check the terminal and the travel, then ask for a track again. |
| `CHARGE` stays **steady** without permission | A charge lock has failed | Unplug the USB, remove the cells, stop using the board. |
| The module refuses to move, reason `source_weak` | No cells, or cells too low, on a 0.5 A port | Fit charged cells, or use a 3 A USB-C adapter. |
| The actuator slows down then stops, reason `supply_low` | The port or the cells cannot keep up | Change the USB port and cable, recharge the cells. |
| "Defaut signale par le pilote du verin" (actuator driver fault) | Short circuit or overheating at the actuator | Check the terminal and the wires, let it cool down, try again. |
| Charging ends at 8.0 V instead of 8.4 V | Board above about 33 °C | Nothing: this is intended. Charge in a cooler room to fill up completely. |
| The table moves the wrong way | Actuator wires crossed | Swap them on `ACTUATOR`, or send the `invert` command. |
| "Courant presque nul" (almost no current) | Actuator unplugged, or already at the end of its travel | Try the other direction, then check the terminal. |
| A detector sees nothing | Sensor made for 5 V, magnet too far or upside down, pass too short | Use a sensor that works from 2.7 V; flip the magnet or bring it closer. The firmware ignores a pass shorter than 20 ms: longer magnet, or slower train. |

## The firmware and the pages {#depannage-pages}

| What happens | Likely cause | What to do |
|---|---|---|
| The page finds no module | Browser without Bluetooth, Bluetooth off | Chrome or Edge, computer Bluetooth on. |
| The module is not in the Bluetooth list | It is already paired with a server | Hold the button for 5 to 10 s. |
| "Ce n'est pas le bon code" (wrong code) | Code copied wrongly | Read it again on the serial port, at start-up. |
| The blue LED blinks fast | Wi-Fi or server missing | Check the server, then the firewall: port 1883. The module retries by itself. |
| `HORS LIGNE` (offline) | Module off or out of range | Check its power and its Wi-Fi. |
| A command is refused | Train present, move in progress or emergency stop | Read the display of the control box, which gives the reason. |
| The table stays locked after a train | Detector still active, or train that never came out | Check the track, then `VOIE LIBRE`. |
| "Mauvais départ" in `AUTO` | The table is not on the `DÉPART` track | Go back to `MANU`, change track, return to `AUTO`. |
| The server refuses a module whose memory was erased | It expects the old code | Remove this module from its page, then pair it again. |

# Technical data {#donnees suite}

Design values at 25 °C, taken from the schematic and the component datasheets.

## Dimensions {#donnees-cotes}

!figure fig-cotes | docs/img/schemas/cotes.svg | Board dimensions in millimetres: from above on the left, from its right-hand end on the right, cells on the right. Connector and control positions are counted from the left edge; the holes sit 4 mm and 3.5 mm from the edges, and the corners have a 2 mm radius. Dotted lines show the cell holders, under the board. Heights marked ≈ come from the 3D model, with the cells fitted.

Measure the exact heights of the cell holders and terminals on the board before designing a closed enclosure.

## Electrical values {#donnees-electriques}

### Power

!tableau valeurs-alimentation

### Actuator

!tableau valeurs-verin

### Inputs

!tableau valeurs-entrees

### Charging

!tableau valeurs-charge

## ESP32 pinout {#donnees-broches}

!figure fig-brochage | docs/img/schemas/brochage.svg | The 39 pads of the ESP32 (`U1`), seen from above, antenna at the top. The arrow gives the signal direction; a diamond marks the pins read at start-up, a circle the input-only ones. `NC`: not connected. Pad 39, dotted, is under the module.

!tableau broches

◆ Pin read by the ESP32 at power-up. IO34, IO35, IO36 and IO39 are inputs only, without internal resistors. IO6 to IO11 serve the module's memory and are not brought out.

## Connectors {#donnees-prises}

!tableau connecteurs

## Test points {#donnees-points}

Round pads on the top side, name printed next to them. Positions start from the bottom left corner of the board seen from above, connectors at the top (figure [[fig-points]]).

!tableau points

## Protections {#donnees-protections}

!tableau protections

## Parts by function {#donnees-composants}

The full list, with LCSC part numbers, is in [the BOM](hardware/fabrication/BOM_SwitchTrack_v1.0.csv).

!tableau fonctions

## Circuit layers {#donnees-couches}

| Layer | What it carries |
|---|---|
| 1, top | Components, power, signals |
| 2, inner | Ground plane, in one piece |
| 3, inner | Signals, and part of the 3.3 V |
| 4, bottom | Power from the cells and USB, signals, cell holders |

!figure fig-couches l124 | docs/img/schemas/couches.svg | The board opened up, with its levels in their real order: components, solder mask, four copper layers drawn from the Gerber files, holders and cells. The gaps are enlarged; the circuit board is only 1.6 mm thick.

# Writing a program for the board {#programme-carte suite}

What the hardware requires from anyone programming the v1.0 board. The `carte-v1` firmware applies these rules; it serves as an example, in `src`. The test program only applies part of them.

## At start-up {#prog-demarrage}

- Set IO17, IO2 and IO27 to 0, as outputs, before anything else. Enable the watchdog.
- IO12 drives the `WIFI` LED: leave it at 0 at start-up, and never pull it up to 3.3 V. Do not use `LED_BUILTIN`, often mapped to IO2, nor the second serial port and the PSRAM, which take IO17.
- Inputs are active at 0. The circuit only stops glitches shorter than 1 ms: that is the hardware filter, 47 kΩ and 10 nF. The program must filter for longer: `carte-v1` only accepts a detector after 20 ms at 0.
- `WIFI` lights at 1. IO13 at 0 lights `LEFT`, at 1 `RIGHT`; IO15 at 0 lights `ERR`, at 1 `TRAIN`; as an input, neither. For both at once, alternate at 200 Hz at least.
- **IO33 must never become an output**: it would upset the current limit of the charger.

## The actuator {#prog-verin}

- IO27 at 1 only during a move.
- Choose the voltage before starting, and never raise it on the way: 6 V with good cells; otherwise 5 V on a 3 A port, 4 V on 1.5 A, refusal on 0.5 A. "USB plugged in" is not enough.
- USB port: average of IO33. Below 0.36 V, 0.5 A; up to 0.65 V, 1.5 A; above, 3 A.
- Use PWM on IO25 or IO26. Duty cycle = chosen voltage ÷ `BUS`, which is 5.545 × the voltage read on IO34. Without cells, slow down if the `BUS` loses 0.25 V, stop if it loses 0.45 V.
- During the PWM off-time, brake (both inputs at 1) rather than coast: the bridge does not measure the current while coasting.
- End of travel: the current rises, then falls. **A zero current does not prove the arrival**: a cut wire gives the same thing. `carte-v1` checks with two 8 ms pulses, motor stopped: once arrived, the actuator only lets current through the other way.
- An actuator of this kind may draw only 40 to 80 mA with no load, according to the data sheets. The wide measuring range of the ESP32 sees nothing below 65 mA; a finer range goes down to 35 mA. `carte-v1` starts from 80 mA for "current flows" and 50 mA for "may have arrived", two thresholds **taken from a simulation**, then tunes them on the real actuator (section [[auto-reglage]]).
- Always set a maximum time. The cells only count at 7.0 V or more in total and 3.4 V each.
- IO16 at 0: stop at once.

## Charging {#prog-charge}

- IO17 **and** IO2 at 1 to charge. Keep them at 0 without USB (IO35 at 0) and in sleep.
- Lower cell = 2 × voltage read on IO32. Total = 5.545 × voltage read on IO39. Upper cell = total − lower cell. Measure with charging stopped for 1 s and the actuator still.
- Calibrate once per board, with a multimeter, on `VBAT` and `MID`: without it, the error can reach 0.3 V on the upper cell.
- Charge only if each cell is at 3.0 V or more. Below 2.5 V, or with an inconsistent reading: no charging, `ERR` LED.
- Stop when a cell reaches 4.20 V at rest, resume below 4.15 V, and never exceed 12 h, or 24 h if the port only gave 0.5 A: each pause through IO17 resets the charger's timers.
- During a move, cut the charge through IO17 alone, leave IO2 at 1 and wait 20 ms before waking the bridge. For a reading at rest, cut through IO2.
- Do not take for faults the voltage staying at 8.0 V in warm weather, nor the cut by `U21` when one cell is full before the other.
- At every plug-in, test both locks: with IO17 alone, the IO21 signal blinks; with IO2 alone, it stays at 1.

> [!WARNING]
> Two cases need a test on a real board before being automated: charging while the cell protection is open, because readings are then not reliable, and recharging a cell between 2.5 and 3.0 V. `carte-v1` only wakes the protection on command, and never charges below 3.00 V.

## Locking the board {#prog-verrou}

The ESP32 can refuse a program that is not signed (secure boot), encrypt its memory and close programming through USB. These locks have been studied and are feasible. They burn **irreversible** fuses in the chip: they are not enabled in this project. They would be considered for production.

# Checks and limits {#limites suite}

## What has been checked {#verifie}

| Check | Result |
|---|---|
| Schematic (ERC) | 0 errors, 0 warnings. |
| Circuit (DRC) | 0 errors, no missing connection. |
| Gerber copper | Each of the 130 nets is in one piece, with no contact between them. |
| Holes and pads | Nothing within 0.25 mm of a non-plated hole, nothing under the heads of the M3 screws. |
| Manufacturing files | The same 232 parts in the BOM, the placement and the netlist. |
| Test program | Builds without errors for the ESP32. It has not run on any board. |
| `devkit` firmware | Tested on a PC and on a bare ESP32: [docs/en/tests.md](docs/en/tests.md). |
| `carte-v1` firmware | 166 tests passed on a PC, against a simulated board, actuator and cells. It has not run on any board. |

## Known limits {#limites-connues}

| Limit | Consequence |
|---|---|
| The ESP32 antenna points towards the actuator | The Wi-Fi range inside the assembled module has to be measured. |
| The temperature sensor is soldered on the board, between the cells, without touching them | It measures the board, not the cells. A cell that heats up is seen late. |
| Without cells, no move on a 0.5 A port, and little margin on 1.5 A | Fit cells, or use a 3 A USB-C adapter. |
| The current taken from a 3 A port without cells is not certain | The charger datasheet does not say. To be tested first: step 2.9 of the sheet. |
| No sensor confirms the position of the table | It is deduced from the actuator current. |
| The actuator thresholds come from a simulation | They are to be checked on a real actuator, like the currents and the durations. |
| A detector sees a magnet pass, not a train standing | A train stopped between two detectors is invisible. |
| The network is neither encrypted nor protected by an account | Keep it on the home network. |

# Documents and licences {#documents suite}

## The other documents {#autres-documents}

| Document | Contents |
|---|---|
| [Completed schematic](hardware/schema/Schematic_SwitchTrack_v1.0_EN.pdf) | The electrical schematic, with the pinout, connectors, values and parts list, in A3. |
| [Commissioning sheet](hardware/manuel/Commissioning_sheet_SwitchTrack_v1.0_EN.pdf) | The nine parts, to print and fill in. |
| [Design report](hardware/RAPPORT_SwitchTrack_v1.0.md), in French | Every choice, every fault found and how it was fixed. |
| [3D view of the board](hardware/vue3d/SwitchTrack_3D.html) | To download and open in a browser. |
| [Protocol](docs/en/protocol.md) | Every message between a module and the server. |
| [Tests](docs/en/tests.md) | What is tested, and what is not. |
| [First tests of the firmware](docs/en/board-tests-v1.md) | What to check on the v1.0 board, in order. |
| [Simulated actuator](docs/en/actuator-simulation.md) | Where the actuator thresholds come from. |
| [Server](tools/banc/README.md), in French | Its settings, its ports, its tests. |

## Board revisions {#revisions}

The board keeps the name **v1.0** until it is first manufactured.

!tableau revisions

## Editions of this manual {#editions}

| Edition | Date | Contents |
|---|---|---|
| A | 27&nbsp;Dec&nbsp;2026 | Description of the board. |
| B | 30&nbsp;Dec&nbsp;2026 | Mounting, wiring, programs, operating pages, troubleshooting. Board up to date. `carte-v1` firmware: charging, calibration, self-tuning. |
| C | 30&nbsp;Dec&nbsp;2026 | Board power supply redone: 6 V for the actuator on USB, current set by the port, second charge supervisor, new pinout. |

## Licences {#licences}

- **The hardware**, `hardware` folder: open hardware, [CERN-OHL-S v2](hardware/LICENSE). You may study, modify, make and sell it, provided you publish your changes under the same licence.
- **The program, the pages and the rest of the repository**: [LICENCE](LICENCE) at the root. It is not free software. The public may view the code, study it for educational purposes and report bugs. The public may not use it in production, even non-commercially, copy it, modify it, redistribute it or use it in other projects. Only the text of that file (in French) is authoritative.
- The MicroCoaster name and logo are covered by neither.

!html
<section class="a3">
!fin

# Schematic, page 1: control, power, actuator {#schema-1 annexe}

!html
</section>
<section class="a3">
!fin

# Schematic, page 2: cells, charger, detectors {#schema-2 annexe}

!html
</section>
<section class="a3">
!fin

# Schematic, page 3: USB limit, charge supervisor {#schema-3 annexe}

!html
</section>
!fin
