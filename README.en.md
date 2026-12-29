<div align="center">

<p>
  <a href="README.md"><img src="docs/langues/fr-off.png" alt="Lire cette page en français" width="150" /></a>
  <img src="docs/langues/en-on.png" alt="English, current page" width="150" />
</p>

<p><img src="docs/en/banniere.png?v=6" alt="MicroCoaster Switch Track: the track switch module, its board, its 3D model and its firmware. ESP32, USB-C, two 18650 cells, four layers, 189 components, open hardware, version 1.0." width="100%"></p>

[The module](#module) · [How it switches](#principe) · [The 3D model](#maquette) · [The board](#carte) · [Sockets and pins](#broches)<br>[The firmware](#firmware) · [Trying it on a PC](#essayer) · [Files](#fichiers) · [Method and licences](#methode)

</div>

<a id="module"></a>
<img src="docs/en/sections/s01.png?v=2" alt="01 The module" width="100%">

Switch Track is the motorised track switch of MicroCoaster, a miniature roller coaster layout. An electric actuator slides a section of track sideways, and the train takes the chosen track: the straight one, or the diverging one.

This repository holds the whole module. Its parts are not at the same stage:

| Part | Today | What is missing |
|---|---|---|
| [**3D&nbsp;model**](#maquette) | Done, with the real kit parts. | Printing and fitting the board mount and the wiring. |
| [**Board&nbsp;v1.0**](#carte) | Designed and reviewed, fabrication files ready. | **Never built**, so never powered up. |
| [**Firmware**](#firmware) | Runs on a bare ESP32, with a simulated actuator. | **The whole part specific to the board**: actuator, cells, charging, LEDs, buttons. |
| [**PC&nbsp;tools**](#essayer) | A test bench and pages to drive the module. | An encrypted link, before any use outside the home. |

<p><img src="docs/schemas/module-3d.jpg?v=2" alt="The track switch module in three-quarter view: the table with its two tracks, the walkway behind, the actuator on the left, and the board under the track with its cells." width="100%"></p>

| | The module in figures |
|---|---|
| **Motion** | A two-wire 6 V actuator that stops by itself on its end stops. 1.1 A at most. |
| **Control** | Over Wi-Fi, with the `SWITCH` button on the board, or with two remote buttons. The board buttons are waiting for its firmware. |
| **Detection** | One train detector at the exit of the switch. A second one is possible, to know the direction or the exit of the train. |
| **Power** | USB-C, or two 18650 cells recharged on the board. |
| **Board** | ESP32, 100 × 60 mm, four layers, 189 components. |
| **Licence** | Open hardware, CERN-OHL-S v2. |

<a id="principe"></a>
<img src="docs/en/sections/s02.png?v=2" alt="02 How it switches" width="100%">

The table carries two pieces of track, one straight and one curved. The actuator pushes or pulls it, and one of the two ends up in line with the rails.

<p><img src="docs/schemas/vue-table.jpg" alt="The table from above in its two positions. Left image, LEFT position: the straight track lines up with the rails. Right image, RIGHT position: the table has slid across and the curved track connects the diverging track." width="100%"></p>

On the left, the `LEFT` position: the straight track is open. On the right, the `RIGHT` position: the table has slid across, and the train leaves on the diverging track.

The module has two modes. In manual, it changes track on an order, then reports. In automatic, it counts the train passes and changes track by itself. In both cases, it refuses to move while a train is on the switch.

The animation follows a full cycle. The train goes through and stops, the table slides, the train rolls back up the spike, the vertical track, then sets off forwards again.

<p align="center"><img src="docs/schemas/cycle.webp" alt="3D animation of a full cycle of the switch. At the top, the whole layout: the train crosses the switch, the table slides, the train climbs backwards up the spike, a vertical track, then comes back down. At the bottom, three close-ups of the same instant: the table, the board and its LEDs, the spike." width="91%"></p>

<sub>The animation dates from an earlier version of the model: the board and its wires are placed differently there than in the other views.</sub>

The actuator has its own end stops: when it reaches the end, it cuts out by itself. So the board needs no position sensor. It measures the actuator current, and when it drops, the table has arrived.

<p><img src="docs/en/schemas/mouvement.png?v=2" alt="Figure 1. The actuator current during one track change, expected shape, not measured yet. Order received; the bridge wakes up and drives the actuator; the track slides; end of travel, under 50 mA for 50 ms; rest, LEFT or RIGHT stays lit. Limit: 1.1 A." width="100%"></p>

This is how the board is meant to work. The current firmware does not drive an actuator yet, and this curve will be measured on the first board built.

<a id="maquette"></a>
<img src="docs/en/sections/s03.png?v=2" alt="03 The 3D model" width="100%">

The module is modelled with the real MicroCoaster parts: the rails, the legs and their joints, the ground plates, the train, the switch block and its actuator. The v1.0 board sits in it exactly as designed, component by component.

Opened up layer by layer, it shows what holds what:

<p><img src="docs/schemas/vue-ouvert.jpg" alt="Three views of the model. On the left, the module opened up layer by layer: the walkway, the table with its two tracks, the chassis and the actuator, the board and its mount, the base and its legs. On the right, the board on its mount under the track, with the actuator and detector wires, then the module from below with its two 18650 cells." width="100%"></p>

- **The board** sits under the track. Its mount hangs from the chassis by three screwed tabs. Four screws hold the board, and the two cells are underneath.
- **The actuator** has two wires, one red and one black. They make a soft loop behind the board, to the `ACTUATOR` terminal.
- **The detector** is set into the bed of the track, between the two rails, at the exit of the switch. Its three wires come down behind the board, to the `SENSOR 1` terminal.

In place on the layout, then close up, the actuator and the detector with their wires:

<p><img src="docs/schemas/plans-3d.jpg?v=2" alt="Four views of the model: the train on the switch, on the diverging route; the whole layout, with the train up the spike; the actuator and its two wires, red and black, to the ACTUATOR terminal; the detector in the bed of the track and its three wires to the SENSOR 1 terminal." width="100%"></p>

> [!NOTE]
> The mount, the wiring and the detector position are a proposal: they have not been printed or fitted on a real module yet.

<a id="carte"></a>
<img src="docs/en/sections/s04.png?v=2" alt="04 The electronics board" width="100%">

A single board does everything. It powers the actuator, charges and protects the cells, reads the detectors and the buttons, and carries the ESP32, the microcontroller that runs the program.

<p><img src="docs/schemas/carte-face.jpg" alt="The Switch Track board in 3D, three-quarter view: the ESP32 and its antenna on the left, the connectors along the back edge, the LEDs, the power switch and the SWITCH button along the front edge." width="100%"></p>

The sockets are all on one edge. The LEDs, the power switch and the `SWITCH` button are on the opposite edge. In between, each function has its own area, framed and named on the board:

<p><img src="docs/en/schemas/reperes.png?v=2" alt="Figure 2. The board from above. Top, the connectors: USB-C, BUTTONS, SENSOR 1, SENSOR 2 (spare), ACTUATOR. Left: charger, USB link, ESP32, input protection, cell protection, 3.3 V supply. Right: H-bridge, 470 µF capacitor, balancers, mounting holes. Bottom: seven LEDs, source selection, power switch, BOOT and RESET buttons, SWITCH button." width="100%"></p>

<details>
<summary><b>The main chips, with their reference on the schematic</b></summary>

<br>

| Reference | Chip | Its role |
|---|---|---|
| U1 | ESP32-WROOM-32E | Runs the program. Wi-Fi and Bluetooth. |
| U10 | DRV8876 | H-bridge: drives the actuator both ways and measures its current. |
| U101 | BQ25886 | Charges the two cells from USB. |
| U3 | TPS2121 | Chooses between USB and the cells. |
| U4 | TPS62130 | Makes the 3.3 V. |
| U7 | TPS2595 | Electronic cut-off at 2 A, on the cell side. |
| U20 | HY2120 | Cuts the cells off on overcharge, deep discharge or short circuit. |
| U102, U103 | HY2213 | Balance the two cells. |
| U9 | CP2102N | Links the USB port to the ESP32, to program it. |

</details>

### The sockets

Each socket is enlarged below, with the role of each pin. The letters are those printed on the board. What to plug in is detailed [further down](#broches).

<p><img src="docs/en/schemas/ports.png" alt="Figure 3. The connectors, pin by pin, left to right on the board. USB-C: 5 V, 2 A charger advised. BUTTONS: B, A, 3V, G. SENSOR 1 and SENSOR 2: S, 3V, G; 0 V on S means train detected. ACTUATOR: OUT2 and OUT1, 6 V actuator, 1.1 A at most, no fixed polarity. Cells: two 18650 without built-in protection, BT1 with + on the antenna side, BT2 with + on the opposite side. The three 3V outputs give about 2.9 V and share 60 mA." width="100%"></p>

### Dimensions

The two 18650 cells are under the board, in soldered holders. They make up most of the thickness.

<p><img src="docs/schemas/carte-accus.jpg" alt="The underside of the board: two 18650 cells side by side in their holders, facing opposite ways." width="100%"></p>

<p><img src="docs/en/schemas/cotes.png?v=2" alt="Figure 4. Overall size: board 100 × 60 mm, 1.6 mm thick, antenna sticking out by 6 mm, four 3.2 mm holes spaced 92 × 53 mm. About 10 mm above, 20 mm below with the cells, 32 mm in total." width="100%"></p>

To design an enclosure, allow 32 mm in height and leave room for the antenna, which sticks out over the edge. The heights come from the 3D model: to be checked on the first board.

### Four layers

The board is a stack of four copper sheets, 1.6 mm thick in all. Here it is opened up, with the real copper of each layer.

<p><img src="docs/en/schemas/couches.png?v=2" alt="Figure 5. The board opened up, top to bottom: 189 components, 4 of them underneath; layer 1, 75% copper; layer 2, 93%, ground plane; layer 3, 8%, signals; layer 4, 86%; the two 18650 cells." width="100%"></p>

The traces carrying the actuator and cell current are 1 mm wide. The rest is fine: 0.15 mm at the tightest. In all, 653 vias connect the layers together.

### Power

Two sources, USB-C and the cells. A selector switches from one to the other by itself: if the cable is unplugged, the board carries on from its cells.

<p><img src="docs/en/schemas/energie.png?v=2" alt="Figure 6. The power path. USB-C feeds the BQ25886 charger and the TPS2121 selector. The charger charges the two cells through the protections; the cells discharge the same way, then go through the 2 A cut-off and the selector. The BUS feeds the H-bridge and actuator, and the 3.3 V supply. The ESP32 allows charging through IO17 and IO2." width="100%"></p>

Between the cells and the rest of the board, five protections. None depends on the firmware:

- **Overcharge, deep discharge, short circuit**: the HY2120 cuts the negative lead of the cells.
- **Balancing**: one HY2213 per cell diverts the current above 4.20 V.
- **Reversed cell**: the link only closes if each cell is the right way round.
- **Temperature**: a sensor between the two holders reduces then suspends charging.
- **Overcurrent**: a 5 A fuse, a resettable fuse, then an electronic cut-off at 2 A.

### Charging

Charging two lithium cells in series without watching them is dangerous. So the board starts from the opposite principle: **by default, it does not charge**. It takes two separate permissions, given by a running program that measures each cell.

<p><img src="docs/en/schemas/charge.png?v=2" alt="Figure 7. Charging is allowed only when IO17 and IO2 are both at 1; in the other three cases it is blocked, suspended or stopped. Voltage of each cell: no normal charging below 3.00 V, stop at 4.20 V, resume below 4.15 V, twelve hours at most." width="100%"></p>

So plugging in the cable is not enough: the power switch must be on `ON`, and the program must be running. These rules are a starting point: they will be revised and tested on the real board, with its firmware.

<a id="broches"></a>
<img src="docs/en/sections/s05.png?v=2" alt="05 Sockets and pins" width="100%">

Here is the socket edge, seen from the front, as when plugging in a cable. The order is therefore reversed compared with the view from above.

<p><img src="docs/schemas/carte-prises.jpg" alt="The connector edge seen from the front, left to right: ACTUATOR, SENSOR 2, SENSOR 1, BUTTONS, USB-C." width="100%"></p>

### What to plug in

Pins are listed from left to right, board seen from above, sockets at the top.

| Socket | Pins | What to connect |
|---|---|---|
| **USB-C** | standard socket | A 5 V USB charger, 2 A advised, or a computer. |
| **`BUTTONS`** | `B` `A` `3V` `G` | One button between `A` and `G`, another between `B` and `G`. JST XH socket. |
| **`SENSOR 1`** | `S` `3V` `G` | The train detector. Screw terminal. |
| **`SENSOR 2`** | `S` `3V` `G` | A second detector, optional. Screw terminal. |
| **`ACTUATOR`** | `OUT2` `OUT1` | The two wires of the 6 V actuator, 1.1 A at most. Screw terminal. |

The actuator has no plus or minus: the board reverses the current to change direction. If left and right are swapped, just cross the two wires.

**The detector** can be of two types:

| Pin | Reed switch | Hall effect sensor |
|---|---|---|
| `S` | one wire | output |
| `3V` | nothing | supply |
| `G` | the other wire | ground |

A Hall sensor must accept 2.7 V and have an open-collector output. The common 5 V models, `3144` or `KY-003`, do not work here.

**The two cells** are fitted head to tail:

| Holder | Antenna side | Opposite side |
|---|---|---|
| `BT1`, socket side | **+** | **−** |
| `BT2`, LED side | **−** | **+** |

Two 18650 of the same model, without built-in protection, each above 3.0 V when inserted.

> [!IMPORTANT]
> The three `3V` terminals share the same output: about 2.9 V, 60 mA in total. It powers the sensors, nothing else. The actuator only goes on `ACTUATOR`.

### LEDs and buttons

Seven LEDs, on the edge opposite the sockets, from left to right:

| Printed | Colour | On | Blinking |
|---|---|---|---|
| `POWER` | white | the board is powered | |
| `CHARGE` | red | charging | charging not permitted, or fault |
| `WIFI` | green | connected to the server | slow: waiting for its settings<br>fast: Wi-Fi or server missing |
| `TRAIN` | white | train detected | |
| `ERR` | red | cell or actuator fault | |
| `LEFT` | green | straight track open | the table is moving there |
| `RIGHT` | yellow | diverging track open | the table is moving there |

`LEFT` and `RIGHT` blinking together: emergency stop. Both off: position unknown.

`POWER` and `CHARGE` do not depend on the program. The other five show what is planned, because the firmware does not know this board yet. The blinking of `CHARGE` is still to be confirmed on the first board.

| Printed | Effect |
|---|---|
| `OFF`&nbsp;/&nbsp;`ON` | Turns the board on or off. On `OFF`, no charging and no programming. |
| `SWITCH` | Changes track. Waiting for the board firmware. |
| `RESET` | Restarts the ESP32. |
| `BOOT` | Held during a restart: programming mode. Not needed normally, the USB port does it by itself. |

### ESP32 pinout

Each pin in use carries its GPIO number, its name and its role. The colour gives the family, the arrow gives the direction.

<p><img src="docs/en/schemas/brochage.png" alt="Figure 8. The ESP32-WROOM-32E module seen from above, antenna at the top, with its 38 pins. Each pin in use carries its GPIO number, its name and its role, in the colour of its family: actuator in blue, cells and power in pale yellow, buttons and detectors in blue-green, LEDs in white, programming in pink. Reserved pins are grey: the grounds, the 3.3 V supply, IO12 left free, and IO6 to IO11, taken by the module's own flash. An arrow gives the direction of each pin, a diamond marks the ones the ESP32 reads at power-up: 0, 2, 5, 12 and 15." width="100%"></p>

The names are those of the board's [test program](hardware/tests/SwitchTrack_test/). "0" means 0 V, "1" means 3.3 V.

<details>
<summary><b>The actuator, the cells and the power supply</b></summary>

<br>

**Actuator**

| GPIO | Name | Direction | Active at | Role |
|---|---|---|---|---|
| 25 | `IN1` | output | PWM | actuator one way |
| 26 | `IN2` | output | PWM | actuator the other way |
| 27 | `NSLEEP` | output | 1 | wakes the H-bridge |
| 34 | `N_FAULT` | input | 0 | fault reported by the bridge |
| 36 | `I_SENSE` | input | measurement | actuator current |

A resistor holds `NSLEEP` at 0: without a program, the actuator does not move. On cells, the PWM must limit the actuator to 6 V on average.

**Charging and cell measurement**

| GPIO | Name | Direction | Active at | Role |
|---|---|---|---|---|
| 17 | `CHG_EN` | output | 1 | first charge permission |
| 2 | `CHG_EN2` | output | 1 | second charge permission |
| 21 | `CHG_STAT` | input | 0 | charging |
| 39 | `VBAT_SENSE` | input | measurement | voltage of both cells |
| 32 | `CELL_SENSE` | input | measurement | voltage of the lower cell (`BT2`) |

Resistors hold both permissions at 0 at start-up.

**Power status**

| GPIO | Name | Direction | Active at | Role |
|---|---|---|---|---|
| 35 | `MUX_ST` | input | 1 | 1 = on USB, 0 = on cells |
| 16 | `EFUSE_FLT` | input | 0 | the electronic cut-off has tripped |

**From measurements to volts and amps**

| Quantity | Formula | Example |
|---|---|---|
| Both cells | V(IO39) × 5.545 | 1.40 V → 7.76 V |
| Lower cell | V(IO32) × 2 | 1.90 V → 3.80 V |
| Upper cell | total − lower cell | 7.76 − 3.80 = 3.96 V |
| Actuator current | V(IO36) ÷ 2.2 | 1.10 V → 0.50 A |

These three pins are on the ADC1 converter: they still work with Wi-Fi on, unlike ADC2. Cell voltage is read with charging stopped and the actuator at rest. Each board must be calibrated once with a multimeter: without that, the error can reach 0.3 V on the upper cell.

</details>

<details>
<summary><b>The buttons, the detectors, the LEDs and programming</b></summary>

<br>

**Buttons**

| GPIO | Name | Direction | Active at | Role |
|---|---|---|---|---|
| 4 | `BTN_TOGGLE` | input | 0 | `SWITCH` button on the board |
| 18 | `BTN_A` | input | 0 | terminal `A` of `BUTTONS` |
| 19 | `BTN_B` | input | 0 | terminal `B` of `BUTTONS` |

**Detectors**

| GPIO | Name | Direction | Active at | Role |
|---|---|---|---|---|
| 14 | `DET1` | input | 0 | terminal `S` of `SENSOR 1` |
| 5 | `DET2` | input | 0 | terminal `S` of `SENSOR 2` |

Each input already has its resistor to 3.3 V and its filter on the board. A detector wire withstands up to 8.4 V by mistake.

**LEDs**

| GPIO | Name | Direction | Active at | Role |
|---|---|---|---|---|
| 22 | `LED_WIFI` | output | 0 | green |
| 23 | `LED_TRAIN` | output | 0 | white |
| 15 | `LED_ERR` | output | 0 | red |
| 13 | `LED_LEFT` | output | 0 | green |
| 33 | `LED_RIGHT` | output | 0 | yellow |

Inverted logic: 0 turns the LED on, 1 turns it off. On the schematic, `LED_LEFT` is called `LED_A` and `LED_RIGHT` is called `LED_B`.

**Programming**

| Pin | Name | Direction | Active at | Role |
|---|---|---|---|---|
| 1 | `TXD` | output | | sends to the USB port |
| 3 | `RXD` | input | | receives from the USB port |
| 0 | `BOOT` | input | 0 | `BOOT` button |
| `EN` | `EN` | input | 0 | `RESET` button |

</details>

<details>
<summary><b>The pins read at start-up, and those not to use</b></summary>

<br>

The ESP32 looks at five pins at power-up to choose how it starts. The board gives them the right level.

| GPIO | Level at start-up | Set by |
|---|---|---|
| 0 | 1: normal start | 10 kΩ resistor to 3.3 V |
| 2 | 0: charging blocked | 100 kΩ resistor to ground |
| 5 | 1, or 0 if `SENSOR 2` sees a train | 47 kΩ resistor to 3.3 V |
| 12 | 0: 3.3 V flash | the ESP32 itself, pin left free |
| 15 | 1: `ERR` LED off | the LED and its resistor, to 3.3 V |

The pins not to use:

| GPIO | Why |
|---|---|
| 6 to 11 | taken by the module's own flash |
| 12 | at 1 during start-up, it stops the ESP32 from starting |
| 34, 35, 36, 39 | inputs only: never an output, no internal resistor |
| 16 and 17 | never `Serial2` or PSRAM, which claim them by default |
| 2 | never `LED_BUILTIN`: here it is a charge permission |

</details>

<a id="firmware"></a>
<img src="docs/en/sections/s06.png?v=2" alt="06 The firmware" width="100%">

The program is at version `1.0.0-dev.12`. It runs on a bare ESP32, a plain development board. Everything that does not depend on the v1.0 board is written.

> [!WARNING]
> Do not flash this program to the v1.0 board. It lights LEDs on pins 2, 26 and 27. On the board, those pins are used for charging the cells and for the actuator. The old program (version 2.0.0), removed from this repository, does not suit it either.

| | What it covers |
|---|---|
| **Runs on a bare ESP32** | Wi-Fi and orders, train counting, automatic mode, second detector, emergency stop, Bluetooth setup, remote update. |
| **Simulated** | The table movement: 1.2 seconds, always successful. |
| **Not written yet** | Everything that touches the board: the actuator and its end of travel, the cells and charging, the LEDs, the `SWITCH`, A and B buttons. |
| **Never tried** | A real train, a real detector, the v1.0 board. |

The circuit logic passes 355 checks on a PC. The program passes 140 on a bare ESP32. The details of what has been tried, and what has not, are in [`docs/essais.md`](docs/essais.md) (in French).

### What it does

- **Change track.** On an order received over the network, or with a press on the ESP32 `BOOT` button. The button also works without Wi-Fi.
- **Count trains.** A detector sees the train's magnet go by. The table stays locked while the train clears.
- **Run by itself.** In automatic mode, it changes track behind the train, then puts the table back.
- **Stop.** The emergency stop cuts the movement and locks the table until it is rearmed, even after a power cut.
- **Update itself.** The new program arrives over Wi-Fi. If it cannot reach the server, the module goes back to the old one.

Automatic mode is set with two numbers: the passes before the track change, and the passes after it.

| Situation | Before | After | What happens |
|---|:---:|:---:|---|
| **Pass, then reverse** | 1 | 1 | The train goes through and stops further on. The table changes behind it. It comes back by the other track. |
| **Spike behind the train** | 1 | 2 | The table changes behind the train. It rolls back into the spike, then sets off forwards again. |
| **Back and forth, then exit** | 2 to 9 | 1 | The train passes several times on the same track, then the table opens the exit for it. |
| **Alternation** | 1 | 0 | The table changes track after each train. |

### Its rules

- **It refuses a track order** if a train is on the switch, if the table is already moving, during a sequence, during an update, or if the emergency stop is engaged. Its answer says why.
- **Nothing restarts when it is rearmed.** The first pass after an emergency stop is counted, but does not start a sequence.
- **A train that does not come back** does not block the module: the sequence is dropped after an adjustable delay.
- **Power cut during a movement**: when it comes back, the position is reported as unknown. No sequence starts before a new order.
- **It only sees a magnet go by**, not a stopped train. It cannot know that it missed a pass.

> [!IMPORTANT]
> An emergency stop sent over the network can get lost, for instance if the Wi-Fi drops. It must never be the only way to stop the module.

<details>
<summary><b>The second detector, the button and the pins of the bare ESP32</b></summary>

<br>

Detector 1 is part of the module. The second one is optional, and its role depends on where it is placed:

| Setting | Where it is placed | What it brings |
|---|---|---|
| `off` | No second detector | The module counts passes, without knowing their direction. |
| `zone` | On the other side of the table | The module knows when the train enters and when it has left. |
| `direction` | On the same track as the first, right next to it | The direction of the pass. |
| `release` | Far away on the layout | The train has gone for good: the table can go back. |

The `BOOT` button:

| Press | Effect |
|---|---|
| Short | Changes track. |
| 2 to 5 s | Rearms after an emergency stop. Otherwise, declares the track clear. |
| 5 to 10 s | Turns Bluetooth back on for 2 minutes, to change Wi-Fi. |
| 10 s | Erases the settings. The module code is kept. |

The pins, on a bare ESP32 only:

| Pin | Role |
|---|---|
| `IO0` | `BOOT` button |
| `IO2` | Blue LED. Slow blink: waiting for its settings. Fast blink: no Wi-Fi or no server. Steady: connected. |
| `IO14` | Detector 1, active when connected to ground |
| `IO5` | Detector 2, active when connected to ground |
| `IO26`, `IO27` | `LEFT` and `RIGHT` LEDs, optional |

</details>

<details>
<summary><b>What the v1.0 board will require from the program</b></summary>

<br>

Six rules come straight from its electronics. They are not in the program yet.

| | Rule |
|---|---|
| **At start-up** | Both charge permissions low before anything else, and the watchdog enabled. |
| **Charging** | Only if each cell is at 3.00 V or more. Stop at 4.20 V at rest, resume below 4.15 V, twelve hours at most. |
| **Moving** | The bridge is only awake during a move, and the actuator gets 6 V on average at most. |
| **End of travel** | Actuator current under 50 mA for 50 ms, with a maximum duration per move. |
| **On cells** | No move below 7.0 V in total. |
| **Fault** | Immediate stop and report if the bridge or the electronic cut-off complains. |

</details>

### How it communicates

The module connects over Wi-Fi to an MQTT message server. Each message is a short JSON text, filed under a topic. All the topics of a module start with `mc/v1/` and its identifier, for example `mc/v1/MC-ST-A1B2C3/`.

| Topic | Direction | Content |
|---|---|---|
| `status` | module → server | The module is there, its type, its version. |
| `state` | module → server | Its full state, on each change and every 30 seconds. |
| `config` | module → server | Its settings. |
| `event` | module → server | A fact: a train went by, a sequence started. |
| `cmd` | server → module | An order. |
| `ack` | module → server | The answer to an order. |

An order carries a number:

```json
{"id": "a41", "cmd": "set_position", "position": "right"}
```

The module answers twice: when it starts, then when it has finished.

```json
{"id": "a41", "status": "accepted", "position": "left"}
{"id": "a41", "status": "done", "position": "right"}
```

<details>
<summary><b>The full state and the list of orders</b></summary>

<br>

A `state` message:

```json
{
  "position": "left",
  "moving": false,
  "train": false,
  "trainCount": 12,
  "lock": "none",
  "rssi": -58,
  "uptime": 3605
}
```

| Order | Effect |
|---|---|
| `set_position` | Changes track: `left`, `right` or `toggle`. |
| `get_state` | Sends the state again. |
| `set_config` | Changes the settings: mode, passes, second detector, delays. |
| `stop` | Emergency stop. Accepted at any time. |
| `release_stop` | Rearms after an emergency stop. |
| `reset_sequence` | Declares the track clear: drops the sequence and forgets the train. |
| `update` | Installs a new program. |
| `set_wifi` | Changes Wi-Fi. Asks for the module code. |
| `forget` | Erases the settings. Asks for the module code. |
| `restart` | Restarts the module. |

</details>

All the fields, the reasons for a refusal and the limits of each setting are in [`docs/protocole.md`](docs/protocole.md) (in French).

The link is not encrypted yet: the module code and the Wi-Fi password travel in the clear. Only use it on a home network.

<a id="essayer"></a>
<img src="docs/en/sections/s07.png?v=2" alt="07 Trying it on a PC" width="100%">

The module can be tried on a PC, with no board and even no ESP32. A small server, the test bench, stands in for the real server. It needs [Node.js](https://nodejs.org) 22.19 or later. The pages are in French.

```bash
cd tools/banc
npm ci --ignore-scripts    # once
npm start
```

In a second window, still in `tools/banc`, a fake module stands in for the ESP32:

```bash
npm run faux-module
```

It appears under the number `MC-ST-FA0001`. A train goes by every 20 seconds, and it always stays in manual.

The same server gives three pages, at the address `http://localhost:8080`:

| Page | Address | What it is for |
|---|---|---|
| **The test bench** | `/` | See the messages live, send orders, add a module, update it. |
| **The operator station** | `/poste/` | Run the layout. What needs your action comes first. |
| **The 3D console** | `/pupitre/` | One module seen from above, in 3D: the table slides live. |

The models of the 3D console are too heavy for this repository: without them, it shows a still image. The rest is in the [bench guide](tools/banc/README.md) (in French).

### The operator station

Each module has its own box there, as on a real control desk. The page `/poste/boitiers.html` shows them all:

<p align="center"><img src="docs/schemas/poste-liste.png" alt="The operator station, boxes page, in demonstration: ten fictitious modules, Switch 1 to Switch 10. Each box shows the switch seen from above and two lights, LEFT and RIGHT, only one of which is lit." width="91%"></p>

A click opens the box of one module. `LEFT` and `RIGHT` choose the track, `MODE` goes from manual to automatic. `VOIE LIBRE` (track clear), held for one second, tells the module that the train has gone. The big red button is the emergency stop.

<p align="center"><img src="docs/schemas/poste-boitier.png" alt="The box of a fictitious module, Switch 2. On the left, a window shows the switch seen from above, table on the straight track, with the display reading Prêt (ready). On the right, the controls: LEFT lit in green, RIGHT off, the MODE selector on MANU, VOIE LIBRE and the emergency stop. On the right edge, the door latch." width="91%"></p>

The latch, on the right, opens the door onto the settings: the automatic mode, the second detector, the name, the Wi-Fi and the update. Its design is still being finished.

To see these pages with no module at all, start the bench and open `http://localhost:8080/poste/boitiers.html?demo=1`. The ten modules are made up, and no order is sent.

### With an ESP32

It needs [PlatformIO](https://platformio.org). At the root of the repository, `pio run -t upload` installs the program on the ESP32. Setup is then done over Bluetooth, from a PC with Chrome or Edge:

1. Open the test bench page and choose **Ajouter un module** (add a module).
2. Pick the module in the list. It is called `Switch Track`, followed by the end of its identifier.
3. Type its eight-digit code. The module draws it at random on its first start. For now, it is read on the serial port: `pio device monitor`.
4. Choose your Wi-Fi and give the password.
5. The module connects. Its blue LED stays on, and Bluetooth turns itself off.

Without Bluetooth, on an iPhone for example, a module that has no Wi-Fi yet creates its own network, with a setup page.

<a id="fichiers"></a>
<img src="docs/en/sections/s08.png" alt="08 Files and bring-up" width="100%">

Everything needed to understand the board, modify it or have it built is in [`hardware/`](hardware/).

- **The manual**: [`Manual_SwitchTrack_v1.0_EN.pdf`](hardware/Manual_SwitchTrack_v1.0_EN.pdf), and its French version [`Manuel_SwitchTrack_v1.0.pdf`](hardware/Manuel_SwitchTrack_v1.0.pdf).
- **The schematic**: [`Schema_SwitchTrack_v1.0.pdf`](hardware/schema/Schema_SwitchTrack_v1.0.pdf), two pages, the board then the cells and their charger.
- **Fabrication**: in [`fabrication_v1/`](hardware/fabrication_v1/), the Gerbers, the bill of materials with LCSC numbers, the placement file, the netlist and the board drawing.
- **The project**: [`MicroCoaster-SwitchTrack.eprj2`](hardware/easyeda/MicroCoaster-SwitchTrack.eprj2), to open with EasyEDA Pro.
- **The 3D view of the board**: [`SwitchTrack_3D.html`](hardware/vue3d/SwitchTrack_3D.html), to download and open in a browser.
- **Testing**: the [test sheet](hardware/FICHE_TESTS_SwitchTrack_v1.0.md) (in French) and its [test program](hardware/tests/SwitchTrack_test/).
- **The report**: [`RAPPORT_SwitchTrack_v1.0.md`](hardware/RAPPORT_SwitchTrack_v1.0.md) (in French), every decision and every check.
- **The software**: the firmware in [`src/`](src/), its PC tests in [`test/`](test/), the [test bench](tools/banc/README.md), the [operator station](tools/poste/README.md) and the [3D console](tools/pupitre/README.md).

**Having the board built.** The files in `fabrication_v1/` are in the format JLCPCB expects: the Gerber archive for the circuit, the bill of materials (`BOM`) and the placement (`CPL`) for assembly. Before confirming an order, compare the manufacturer's placement image with the board drawing: that is when the orientation of each polarised component is checked, not afterwards. The cells and the actuator are not part of the order.

**Bringing the board up.** A freshly built board is checked step by step, with the [test sheet](hardware/FICHE_TESTS_SwitchTrack_v1.0.md) (in French) and its [test program](hardware/tests/SwitchTrack_test/). Today, it is the only program made for it.

<a id="methode"></a>
<img src="docs/en/sections/s09.png" alt="09 Method, licences and author" width="100%">

A board that is right rather than a board done fast: it was reviewed, corrected, then reviewed again.

1. **Review the schematic.** Each circuit compared with its manufacturer's datasheet, then corrected in a copy of the project.
2. **Decide.** Four layers, USB-C and two cells, on-board charger, power switch: each choice is settled by the author.
3. **Place and route.** By scripts in EasyEDA Pro, with its router then traces computed one by one.
4. **Have it reviewed.** Two passes with ten independent reviewers: charging, pinouts, bill of materials, routing, thermal, mechanical.
5. **Fix everything.** One blocking problem, about ten serious ones, about twenty minor ones, all fixed then reviewed again.
6. **Check the files.** Each net rebuilt from the copper in the Gerbers, then compared with the schematic.

The result: zero errors in the schematic check, zero errors in the layout check, and 113 nets out of 113 identical between the schematic and the fabrication files. The details are in the [design report](hardware/RAPPORT_SwitchTrack_v1.0.md) (in French).

This method does not replace a board on the bench. Until one has been built and measured, the board is only verified on paper.

**Around the module.** The MicroCoaster [WebApp](https://github.com/Microcoaster/MicroCoasterWebApp) is meant to drive the module. For now, this firmware has only been tried with the test bench. The [LED Bench](https://github.com/Microcoaster/ESP-32-led) is the test version without mechanics.

**Two licences.** The board files, in [`hardware/`](hardware/), are open hardware, under [CERN-OHL-S v2](hardware/LICENSE). The rest of the repository follows the [repository licence](LICENCE).

**The images.** The 3D views are renders of the model, not photos. The plates are drawn by scripts, from the model and the fabrication files. Everything is in [`docs/tools/`](docs/tools/).

---

<sub>MicroCoaster · Author: Cybertrist</sub>
