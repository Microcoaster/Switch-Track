<!-- This page is also the source of the printable PDF: python hardware/manuel/source/construire.py fiche -->

# Commissioning the Switch Track v1.0 board

<!--github-->
<a href="../../README.en.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/en/img/boutons/projet-dark.svg"><img src="../../docs/en/img/boutons/projet.svg" alt="Project page" height="40"></picture></a>&nbsp; <a href="../FICHE_TESTS_SwitchTrack_v1.0.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/en/img/boutons/francais-dark.svg"><img src="../../docs/en/img/boutons/francais.svg" alt="Français" height="40"></picture></a>&nbsp; <a href="TEST_SHEET_SwitchTrack_v1.0.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/en/img/boutons/english-actif-dark.svg"><img src="../../docs/en/img/boutons/english-actif.svg" alt="English" height="40"></picture></a>&nbsp; <a href="../manuel/Commissioning_sheet_SwitchTrack_v1.0_EN.pdf"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/en/img/boutons/fiche-pdf-dark.svg"><img src="../../docs/en/img/boutons/fiche-pdf.svg" alt="Printable sheet (PDF)" height="40"></picture></a>
<!--fin-->

How to check a new board, fresh from assembly. Follow it **in order**, one sheet per board. Allow about 45 minutes, as an estimate.

> [!IMPORTANT]
> The board has never been manufactured: none has been through this sheet. The expected values are **design values**: they come from the schematic and the datasheets, not from a measurement. The "Reading" columns are there for the real ones.

| Board no. | Date | Tested by | Result |
|---|---|---|---|
| ______ | ______ | ______ | ☐ good ☐ to review, step ____ |

**The rule.** If a step fails: unplug the USB, remove the cells if they are in, write down what was seen, and do not go on before finding the cause.

The order goes from the least to the most risky: the board alone, then USB, then the cells, then charging, and the actuator last.

| Part | The board is connected to | What is checked |
|---|---|---|
| 1 | Nothing | Solder joints, shorts |
| 2 | USB | Voltages, heat, serial port |
| 3 | USB | LEDs, buttons, detectors |
| 4 | USB and cells | Cell polarity, protection, readings |
| 5 | USB and cells | The board refuses to charge without permission |
| 6 | USB and cells | The board charges when it is allowed to |
| 7 | Cells | Switching from USB to the cells |
| 8 | USB, cells and actuator | Both directions, the end of travel |

<!--github-->
<a href="#part-1-board-alone"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/en/img/boutons/numero-1-dark.svg"><img src="../../docs/en/img/boutons/numero-1.svg" alt="1" height="40"></picture></a>&nbsp; <a href="#part-2-on-usb-without-cells-or-actuator"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/en/img/boutons/numero-2-dark.svg"><img src="../../docs/en/img/boutons/numero-2.svg" alt="2" height="40"></picture></a>&nbsp; <a href="#part-3-test-program"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/en/img/boutons/numero-3-dark.svg"><img src="../../docs/en/img/boutons/numero-3.svg" alt="3" height="40"></picture></a>&nbsp; <a href="#part-4-with-the-cells"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/en/img/boutons/numero-4-dark.svg"><img src="../../docs/en/img/boutons/numero-4.svg" alt="4" height="40"></picture></a>&nbsp; <a href="#part-5-the-two-charge-locks"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/en/img/boutons/numero-5-dark.svg"><img src="../../docs/en/img/boutons/numero-5.svg" alt="5" height="40"></picture></a>&nbsp; <a href="#part-6-real-charge-10-seconds"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/en/img/boutons/numero-6-dark.svg"><img src="../../docs/en/img/boutons/numero-6.svg" alt="6" height="40"></picture></a>&nbsp; <a href="#part-7-running-on-cells"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/en/img/boutons/numero-7-dark.svg"><img src="../../docs/en/img/boutons/numero-7.svg" alt="7" height="40"></picture></a>&nbsp; <a href="#part-8-the-actuator"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/en/img/boutons/numero-8-dark.svg"><img src="../../docs/en/img/boutons/numero-8.svg" alt="8" height="40"></picture></a>
<!--fin-->

## Safety

- Work on a surface that cannot burn, with nothing metallic under the board: the cell holders are underneath.
- Never leave the board charging unattended with the test program.
- If a cell heats up, swells or smells: unplug the USB, remove the cells with an insulated tool, and put them outside on a surface that cannot burn.
- `x` key in the serial monitor: stops everything.

> [!CAUTION]
> For the whole sheet, a single program: `SwitchTrack_test.ino`. The board's real program, `carte-v1`, comes afterwards, as the end of the sheet explains. The bare ESP32 program, `devkit`, never goes on the board: it watches neither the actuator nor the cells.

<!--github-->
<a href="../tests/SwitchTrack_test/SwitchTrack_test.ino"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/en/img/boutons/programme-test-dark.svg"><img src="../../docs/en/img/boutons/programme-test.svg" alt="Test program" height="40"></picture></a>
<!--fin-->

## Equipment

- A multimeter: DC voltage and ohmmeter.
- A USB-C cable **that carries data**, not a charge-only cable.
- A 5 V supply for the first power-up (steps 2.1 to 2.7). Ideally, a bench supply set to **5.0 V and limited to 0.5 A**, connected to the USB-C socket: the limit reduces the damage in case of a short. Failing that, a 5 V / 2 A USB charger.
- To connect the bench supply to the USB-C socket: a USB-C cable **with bare wires**, or a USB-C adapter with screw terminals. The + goes to `VBUS`, the − to ground (`GND`). The wire colours are no guarantee: check the polarity with the multimeter **before** plugging in the board.
- A computer with the Arduino IDE, prepared as described below. From step 2.8 on, the board plugs directly into it, without a USB hub, into a USB 3 (blue) or USB-C port.
- Two 18650 cells **without built-in protection**, same model, each between **3.6 and 3.9 V**.
- A wire or a paper clip, to simulate a button or a detector.
- The actuator, for the last part only.

## Where to measure

Unless stated otherwise, **black** multimeter lead on **GND**, red lead on the point to measure. The test points are round pads, with their name printed next to them.

| Printed name | What it is | Where |
|---|---|---|
| GND | Ground. | On the right, below the ACTUATOR terminal. |
| USB | The 5 V input from the USB-C socket. | Top left, BATTERY CHARGER zone. |
| BUS | The board's main supply. | On the right, next to the large capacitor. |
| 3V3 | The ESP32 supply. | Bottom left, 3.3V SUPPLY zone. |
| VBAT | The cells, after the protection. | INPUT PROTECTION zone. |
| B+ | Positive end of the upper cell. | At the bottom of the POWER SELECT frame, left of the BOOT button. |
| MID | The midpoint between the two cells. | At the right edge of the board, right of the BALANCER 1 frame, just above the cell pad. |
| B- | Negative end of the lower cell. | On the left, at the corner of the CELL PROTECTION frame. |

The SYS and EN points also exist; they are not used here.

<!--!figure points | docs/img/schemas/points-de-test.svg | The ten test points, where they are on the board seen from above, with the expected reading. In solid red, the three points wired to the cells with no fuse.-->
<p align="center"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/en/img/schemas/points-de-test-dark.svg"><img src="../../docs/en/img/schemas/points-de-test.svg" alt="Board seen from above. GND and BUS are on the right, MID at the right edge, B+ in the centre, B- and 3V3 on the left, VBAT and EN left of centre, USB and SYS at the top left." width="100%"></picture></p>
<p align="center"><em>The ten test points, where they are on the board seen from above, with the expected reading. In solid red, the three points wired to the cells with no fuse.</em></p>

> [!CAUTION]
> **B+, MID and B- are wired to the cells with no fuse at all.** With the cells in place, never connect them together, not with a wire, not with a probe tip, not with the ohmmeter. Connecting **B-** to **MID** is a direct short across a cell.

## Preparing the test program

Once, before starting. This is **the** program for a new board: it does nothing by itself, charging is locked and the actuator sleeps until a key asks for it. Its messages are in French; this sheet quotes them as they appear.

1. Download the repository: "Code" button, then "Download ZIP", or `git clone https://github.com/Microcoaster/Switch-Track.git`.
2. Install the Arduino IDE 2 (`arduino.cc/en/software`).
3. In its boards manager, install "esp32" by Espressif Systems.
4. Open `hardware/tests/SwitchTrack_test/SwitchTrack_test.ino`. Keep the file in its folder.
5. Choose the "ESP32 Dev Module" board. The port is chosen at step 3.1, with the board plugged in.
6. Click "Verify": the program must build without errors.

| Key | What it starts |
|---|---|
| `e` | General status: source, faults, cells, charging |
| `l` | The five ESP32 LEDs, one by one |
| `b` | Buttons and detectors, live; any key to leave |
| `m` | Cell voltages |
| `1` `2` `3` | The charge locks, one after the other |
| `W` | Wakes the cell protection, 2 s |
| `C` | Real charge, 10 s |
| `a` `z` | A 0.3 s actuator pulse, one way then the other |
| `x` | **Stop everything** |
| `?` | The menu |

## Part 1: board alone

No cells, no cable. For steps 1.3 to 1.6, the **black lead is on GND**: the other way round, the reading is wrong.

| No. | Action | Expected | Reading | Done |
|---|---|---|---|---|
| 1.1 | Look at the board through a magnifier: USB-C socket, ESP32, square chips, cell holders. | No solder bridge, no part missing or askew. | | ☐ |
| 1.2 | Set the OFF / ON switch to OFF. | | | ☐ |
| 1.3 | Ohmmeter between GND and **3V3**. | More than 500 Ω. The value climbs during the reading, which is normal. | ____ Ω | ☐ |
| 1.4 | Ohmmeter between GND and **BUS**. | More than 500 Ω, within a minute at most: the large capacitor starts from 0 Ω and climbs slowly. | ____ Ω | ☐ |
| 1.5 | Ohmmeter between GND and **USB**. | More than 500 Ω. | ____ Ω | ☐ |
| 1.6 | Ohmmeter between GND and **VBAT**. | More than 500 Ω. | ____ Ω | ☐ |
| 1.7 | Ohmmeter, three readings: red **B+** / black **MID**; red **MID** / black **B-**; red **B+** / black **B-**. | More than 500 Ω each time. Otherwise, **never fit any cells**: no fuse protects these points. | ____ Ω, ____ Ω, ____ Ω | ☐ |
| 1.8 | Ohmmeter between the contacts of the cell holders (underneath) and the test points. | In each holder, one contact goes to **MID** (less than 2 Ω). The other goes to **B+** in one holder, on the side marked +, and to **B-** in the other, on the side marked −. | | ☐ |

A value that stays close to 0 Ω is a short: do not power the board.

## Part 2: on USB, without cells or actuator

| No. | Action | Expected | Reading | Done |
|---|---|---|---|---|
| 2.1 | Switch on **OFF**. Connect the 5 V supply. | POWER LED off. The CHARGE LED may blink: charging not allowed, which is normal. A bench supply does not stay in current limit. | | ☐ |
| 2.2 | Measure **USB**. | 4.75 to 5.25 V. | ____ V | ☐ |
| 2.3 | Measure **3V3**. | Less than 0.5 V: the board is off. BUS stays at about 4.8 V as long as USB is plugged in. | ____ V | ☐ |
| 2.4 | Switch on **ON**. | POWER LED on, white. | | ☐ |
| 2.5 | Measure **BUS**. | About **4.8 V**. 4.5 to 5.25 V is accepted to go on; see the note on the actuator. | ____ V | ☐ |
| 2.6 | Measure **3V3**. | **3.2 to 3.45 V**. Otherwise, unplug at once. | ____ V | ☐ |
| 2.7 | Wait a minute, then touch the chips with a fingertip. | Nothing hot. | | ☐ |
| 2.8 | Unplug. Connect the board to the computer, switch on **ON**. On OFF, the computer sees nothing. | A new serial port appears (CP2102N). Otherwise, try another cable, then install the "CP210x" driver from Silicon Labs. | port ______ | ☐ |

> [!NOTE]
> **The BUS and the actuator.** The bridge that powers the actuator (DRV8876) needs at least 4.5 V. A BUS at 4.5 V is enough for the ESP32, which runs on 3.3 V, but leaves **no margin** for the actuator: the BUS drops further during a move. Even at the expected value, 4.8 V, the margin is only 0.3 V. Below 4.8 V, parts 3 to 7 remain valid; before part 8, change the USB cable or port and measure again.

## Part 3: test program

| No. | Action | Expected | Reading | Done |
|---|---|---|---|---|
| 3.1 | In the IDE, choose the port that appeared at step 2.8, then upload `SwitchTrack_test.ino`. | The upload succeeds without touching the buttons. Otherwise, hold BOOT during "Connecting…" and try again before calling it a fault. | | ☐ |
| 3.2 | Open the serial monitor at 115200 baud. | The menu appears, then the general status. Otherwise, type `?`. | | ☐ |
| 3.3 | Read the general status (`e` key). | Source: USB. "Fusible electronique" (electronic fuse): OK. "Pilote du verin" (actuator driver): OK or DEFAUT, both are fine, as it sleeps. Charge signals: IO17=0, IO2=0. "Accu du bas lu a presque 0 : accus absents" (no cells). "Temoin de charge" (charge signal): blinking, or steady at 1. | | ☐ |
| 3.4 | `l` key. | From left to right, one by one: WIFI green, TRAIN white, ERR red, LEFT green, RIGHT yellow. | | ☐ |
| 3.5 | `b` key, then press the SWITCH button. | SWITCH: "ACTIF" (pressed), then "relache" (released). | | ☐ |
| 3.6 | Still in `b`: with a wire, connect **S** to **G** on the SENSOR 1 terminal, then on SENSOR 2. | SENSOR 1: "ACTIF", then SENSOR 2: "ACTIF". | | ☐ |
| 3.7 | Still in `b`: on the BUTTONS connector, connect **A** to **G**, then **B** to **G**. | BOUTON A: "ACTIF", then BOUTON B: "ACTIF". | | ☐ |
| 3.8 | Measure between **3V** and **G** on a SENSOR terminal, with no detector connected. | 3.1 to 3.45 V. | ____ V | ☐ |
| 3.9 | Press RESET. | The menu appears again. Otherwise, type `?`. | | ☐ |

## Part 4: with the cells

**Before fitting them**, measure each cell: between **3.6 and 3.9 V**, and less than **0.1 V apart**.

| Cell 1 | Cell 2 | Difference |
|---|---|---|
| ____ V | ____ V | ____ V |

> [!WARNING]
> Once the cells are in, no more ohmmeter on the board, and never touch two test points with the same probe tip. Never connect **B-** to **MID**, nor **MID** to **B+**: it is a direct short across a cell, with no fuse.

| No. | Action | Expected | Reading | Done |
|---|---|---|---|---|
| 4.1 | USB unplugged, switch on OFF. Fit both cells **following the + / − marks** of the holders; they sit head to tail. | Nothing gets hot, nothing lights up. | | ☐ |
| 4.2 | Measure black **B-** / red **MID**, then black **MID** / red **B+**. | Two **positive** values, equal to those in the table within 0.02 V. A negative value: reversed cell, remove it. | ____ V, ____ V | ☐ |
| 4.3 | Switch on ON, still without USB. | The board starts, or nothing happens: both are normal right after fitting the cells. | | ☐ |
| 4.4 | Connect the computer, switch on ON, serial monitor, `m` key. | Both voltages appear, or "Accu du bas lu a presque 0 : […] protection des accus coupee" (protection open). | | ☐ |
| 4.5 | **Only if** the protection is open: `W` key, then `O` to confirm. | "Protection reveillee" (awake), and both voltages appear. If it stays open, do not insist: remove the cells. | | ☐ |
| 4.6 | `m` key. Compare with the multimeter, black lead on GND: **VBAT** and **MID**. | Displayed total = VBAT within 0.5 V. Displayed lower cell ("accu du bas") = MID within 0.2 V. | next table | ☐ |

As long as the protection is open, before 4.5, readings against GND look wrong: VBAT near 0, MID negative. Only the readings of 4.2 count.

Note both differences. The real program will correct them, with two new readings on the same points; beyond 8%, it refuses, and the fault is on the board.

| Point | Multimeter | Displayed |
|---|---|---|
| VBAT | ____ V | ____ V |
| MID | ____ V | ____ V |

## Part 5: the two charge locks

**The most important part.** The board must never charge without both permissions from the program. USB connected to the computer, cells in place, switch on ON, serial monitor open.

> [!CAUTION]
> A single "ECHEC" (failure), or a CHARGE LED that stays steady: **unplug the USB, remove the cells and stop using the board.** One of the charge locks has failed. Note the step, and do not fit cells again before finding the fault.

| No. | Action | Expected | Reading | Done |
|---|---|---|---|---|
| 5.1 | `1` key: both signals at 0. | "BON : pas de charge" (good, no charging). CHARGE LED: blinking or off, **never steady**. | LED: ______ | ☐ |
| 5.2 | `2` key: first signal alone. | "BON : pas de charge". The charge signal **blinks** ("CLIGNOTE"). If it stays at 1, note it and **skip part 6**: nothing then proves that the second lock works. | signal: ______ | ☐ |
| 5.3 | `3` key: second signal alone. | "BON : pas de charge". The charge signal stays **steady at 1**. | signal: ______ | ☐ |
| 5.4 | Switch on OFF, USB still connected, wait 10 s. | CHARGE LED: blinking or off, **never steady**. | LED: ______ | ☐ |
| 5.5 | Switch on ON, hold RESET for 10 s. | Same as 5.4. Then reopen the serial monitor. | LED: ______ | ☐ |

The program refuses these tests ("l'essai ne prouverait rien": the test would prove nothing) if the USB or the cells are missing, or if the protection is open: do step 4.5 first.

At 5.1 and 5.4, note whether the LED blinks or stays off: the charger's datasheet is not clear about it.

## Part 6: real charge, 10 seconds

Only if all of part 5 is good.

| No. | Action | Expected | Reading | Done |
|---|---|---|---|---|
| 6.1 | `C` key, check the voltages shown, then `O` to confirm. | CHARGE LED **steady**. The monitor shows "CHARGE EN COURS" (charging). | | ☐ |
| 6.2 | During these 10 s, measure **VBAT**. | A few tenths of a volt at most above the value at rest, never more than 8.5 V. | ____ V | ☐ |
| 6.3 | Wait for the 10 s to end. | The program stops by itself. CHARGE LED no longer steady. The voltages come back close to the starting ones. | ____ V | ☐ |
| 6.4 | Touch the charger chip and the coil next to it, BATTERY CHARGER zone. | Lukewarm at most. | | ☐ |
| 6.5 | Do the `2` then `3` keys again. | Still "BON : pas de charge". The result now has its full value: charging has just worked. | | ☐ |

The program refuses the test if a cell is below 3.00 V or above 4.15 V. If the board restarts or the serial port disappears during the charge, the computer's USB port is too weak: try another one.

## Part 7: running on cells

| No. | Action | Expected | Reading | Done |
|---|---|---|---|---|
| 7.1 | Unplug the USB, switch on ON. | The POWER LED stays on. | | ☐ |
| 7.2 | Measure **BUS**. | 7.0 to 7.8 V, equal to the total of the cells within 0.1 V. | ____ V | ☐ |
| 7.3 | Measure **3V3**. | 3.2 to 3.45 V. | ____ V | ☐ |
| 7.4 | Plug the USB back in, reopen the serial monitor, `e` key. | Source: USB. | | ☐ |
| 7.5 | Unplug the USB, switch on OFF. | Everything goes off. | | ☐ |

On cells, the board only starts above a total of 6.3 to 7.0 V depending on the board, or 3.5 V per cell in the worst case. Lower cells must be recharged first.

## Part 8: the actuator

Board off, USB unplugged and switch on OFF, connect the actuator to the ACTUATOR terminal. Nothing must be in its way. Then USB to the computer, switch on ON.

Before starting, measure **BUS**: about 4.8 V. Reading: ____ V. Below that, change the USB cable or port (part 2 says why).

| No. | Action | Expected | Reading | Done |
|---|---|---|---|---|
| 8.1 | `a` key. | The actuator moves for 0.3 s. Current shown: 1.15 A at most. If it does not move and the current is almost zero, it is already at the end of its travel on that side: go to 8.2. | ____ A | ☐ |
| 8.2 | `z` key. | It moves for 0.3 s the other way. It must move in at least one of the two directions. | ____ A | ☐ |
| 8.3 | Multimeter on **BUS**, in MIN mode if it has one. Do `a` then `z` again. | **At least 4.6 V** during the move. Below that, change the USB port or cable: the bridge needs at least 4.5 V. | ____ V | ☐ |
| 8.4 | Repeat the same key until the end of travel. | The actuator stops by itself, through its internal limit switch. The program shows "Courant presque nul" (almost no current). | | ☐ |
| 8.5 | After a few pulses, touch the driver chip, H-BRIDGE zone. | Lukewarm at most. | | ☐ |

- **"Defaut signale par le pilote du verin"** (fault reported by the actuator driver) may come from a BUS too low during the move, not necessarily from a failure. Measure BUS, change the USB port, try again.
- **On USB, the actuator only gets about 4.8 V**: it is slower than on cells.
- **Wrong direction**: swap the two actuator wires on the terminal.

## After this sheet

Every part is good: switch the board off (USB unplugged, switch on OFF), remove the cells and disconnect the actuator. Then load the real program from the root of the repository, with Python (`python.org`) and PlatformIO (`platformio.org`):

```sh
pip install platformio
python -m platformio run -e carte-v1 -t upload
```

> [!CAUTION]
> **With this program, the table moves by itself**, 15 s after power-up at the earliest, in manual mode, until the actuator has been tuned. Once the actuator is connected again, keep the track clear at every power-up.

Then follow the first tests of the program, in `docs/en/board-tests-v1.md`. On the table, they check its guards, without cells or actuator, then calibrate the cell reading. The board is then mounted and wired, switched off. Last come the tuning of the actuator and a first full charge, under supervision.

<!--github-->
<a href="../../docs/en/board-tests-v1.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/en/img/boutons/essais-carte-dark.svg"><img src="../../docs/en/img/boutons/essais-carte.svg" alt="First tests on the board" height="40"></picture></a>
<!--fin-->

## What this sheet does not check

- A full charge up to 4.2 V per cell, balancing, the end of the charge and the safety cut-offs (cell too low, too hot). This is done with the real program, over several hours and under supervision.
- The actuator on cells, limited to 6 V: the serial monitor does not work without USB.
- The guards of the real program: actuator cut off if it crashes or freezes.
- The Wi-Fi and its range.
- The battery life and the drain when switched off.
- The protections against wiring mistakes: they are not triggered on purpose.

<!--github-->
<a href="../../README.en.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/en/img/boutons/projet-dark.svg"><img src="../../docs/en/img/boutons/projet.svg" alt="Project page" height="40"></picture></a>&nbsp; <a href="#commissioning-the-switch-track-v10-board"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/en/img/boutons/haut-dark.svg"><img src="../../docs/en/img/boutons/haut.svg" alt="Back to top" height="40"></picture></a>
<!--fin-->
