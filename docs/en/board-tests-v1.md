# First tests of the program on the v1.0 board

<a href="../../README.en.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/projet-dark.svg"><img src="img/boutons/projet.svg" alt="Project page" height="40"></picture></a>&nbsp; <a href="../essais-carte-v1.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/francais-dark.svg"><img src="img/boutons/francais.svg" alt="Français" height="40"></picture></a>&nbsp; <a href="board-tests-v1.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/english-actif-dark.svg"><img src="img/boutons/english-actif.svg" alt="English" height="40"></picture></a>

To be done **after** the commissioning sheet, board by board, with every part passed. The sheet uses a test program, which powers the board part by part. Here, the real program, `carte-v1`, is loaded in its place, and you check that it uses the board well.

<a href="../../hardware/en/TEST_SHEET_SwitchTrack_v1.0.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/fiche-dark.svg"><img src="img/boutons/fiche.svg" alt="Commissioning sheet" height="40"></picture></a>

> [!IMPORTANT]
> The board has never been built. Everything below is a **proposed** procedure, never followed. The thresholds of the program come from a simulation, not from measurements.

**What has no automatic test.** The rules (actuator, cells, charging, self-tuning) are tested on a PC. The file `src/power_v1.cpp` is not: it talks directly to the ESP32. It contains the cut-off of the outputs through the registers, the 500 ms guard, the watchdog, the current reading on two ranges, that of the BUS and of the USB port, the paired LEDs and the sleep mode. As long as part 2 below has not been done, **nothing proves that these guards work**.

Rules: only fit cells, connect or wire with the board off, USB unplugged and switch on OFF. Always charge under supervision, on a surface that does not burn. Keep the power switch of the board within reach: a stop sent over the network can get lost. If a step fails: stop, write it down, do not go on to the next one.

Commands are sent with `tools/banc/ordre.js` (its guide is in French). On Windows, type them in Git Bash. The fields quoted (`power`, `actuator`, `fault`…) are not shown in the pages: read them on `http://localhost:8080/flux`, with the server running. Their meaning is in the protocol.

<a href="../../tools/banc/README.md#envoyer-un-ordre-à-la-main"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/ordre-main-dark.svg"><img src="img/boutons/ordre-main.svg" alt="Sending a command by hand" height="40"></picture></a>&nbsp; <a href="protocol.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/protocole-dark.svg"><img src="img/boutons/protocole.svg" alt="Full protocol" height="40"></picture></a>

Equipment: a multimeter for every part; a 3 A USB-C charger and a 0.5 A port (USB-A charger or port) for parts 1, 2 and 4; an oscilloscope and a 47 ohm resistor, 2 W or more, for part 2; an ammeter for at least 2 A for part 4 (the 10 A range of a multimeter will do). PlatformIO installs with `pip install platformio`.

> [!CAUTION]
> **Only the `1.0.0-dev.14` program, or a newer one, fits this board.** An upload over the cable checks nothing: delete any older `firmware.bin` file compiled for `carte-v1`.
>
> **Before the first upload: switch the board off (USB unplugged, switch on OFF), remove the cells and disconnect the actuator.** The cells come back in part 3, the actuator after it. Once the actuator is connected, and until it has been tuned, the table moves by itself, 15 seconds after power-up at the earliest: keep the track clear.

## 1. Without cells or actuator, on USB

| Action | Expected |
|---|---|
| `python -m platformio run -e carte-v1 -t upload` (never `-e devkit`) | The serial port shows `(v1.0)` and the pairing code: write it down |
| Do the first setup, open `/flux` | `hw`: `v1.0r2`, `battery`: `absent`, charge `blocked`, `position_sensors`: `absent` |
| Compare `power.bus_mv` with the multimeter, on the **BUS** point | 6.2 to 6.6 V, less than 3% apart |
| Plug in the 0.5 A port, then the 3 A charger, plug both ways round | `source`: `usb_weak` and `limit_mv`: 0, then `usb_strong` and 5000. Turning the plug over changes nothing |
| On the 0.5 A port, ask for a change of track | `rejected`, `source_weak`. Nothing moves |
| On the 3 A charger, wait at least 15 seconds after power-up | Self-tuning tries and gives up: `actuator_tune_failed`, `no_current`. Normal, the actuator is not there |
| Still on 3 A, ask for a change of track | `failed`, `no_current`, `position`: `unknown`. Nothing gets hot |
| Oscilloscope or multimeter on the ACTUATOR terminal, during a restart and an upload | 0 V, no spike |
| Emergency stop, then re-arm | `LEFT` and `RIGHT` flash together, with no glow between two flashes |

## 2. The guards, actuator unplugged

To be done **before** connecting the actuator. In its place, on the ACTUATOR terminal, fit with the board off a resistor of **47 ohms, 2 W or more**. Power the board from a **3 A** source: the port of the PC is enough to upload, but if it is weaker, the move is refused or too gentle for this test. The resistor lets about 100 mA through: the program believes it sees a stalled motor, and powers the bridge for half a second. It can get hot. Oscilloscope on ACTUATOR.

Two test programs cause a fault on purpose, 0.3 seconds after the start of a move. In PowerShell:

```
$env:MC_EXTRA_FLAGS="-DMC_TEST_CRASH_MS=300"; python -m platformio run -e carte-v1 -t upload
$env:MC_EXTRA_FLAGS="-DMC_TEST_HANG_MS=300";  python -m platformio run -e carte-v1 -t upload
Remove-Item Env:MC_EXTRA_FLAGS;               python -m platformio run -e carte-v1 -t upload
```

| Action | Expected |
|---|---|
| Normal program, a `left` command | Voltage on ACTUATOR for about half a second, then `stalled` |
| **Deliberate crash** (first program), a `left` command | The voltage drops to 0 at the moment of the crash. The ESP32 restarts, nothing starts again: 0 V |
| **Frozen task** (second program), a `left` command | The voltage drops to 0 at most 0.6 seconds after the freeze. The ESP32 restarts by itself after about 30 seconds. 0 V all along |
| RESET button during a move (normal program) | 0 V at once, and at restart |

With the test programs, self-tuning also starts 15 seconds after power-up: send the command before, or let self-tuning cause the fault itself.

**Put the normal program back** (third line) before going on, then switch the board off and remove the resistor. If the voltage does not drop to 0 in any one of these cases, do not connect the actuator.

## 3. Calibrate the cell reading

With the board off, fit the cells, each between 3.6 and 3.9 V. Switch on again: USB plugged in, switch on ON. If `power.battery` is `absent`, wake their protection with the `wake_battery` command. Wait 10 seconds with no move. Measure **VBAT** and **MID** with a multimeter (black on GND), then, with these values:

```
CODE=12345678 node ordre.js MC-ST-XXXXXX '{"cmd":"calibrate","vbat":7.62,"mid":3.81}'
```

Expected: `done`, and `power.cells` equal to the multimeter within 0.02 V. Then unplug USB: `source` becomes `battery`, `limit_mv` stays at 6000, and `measure_mismatch` must not appear. Beyond 8% of difference, the program refuses: the fault is on the board. **Charging stays forbidden before this step.**

**Before part 4**, switch the board off, mount it under the track, and wire the actuator and the detector: step 7 of **Build your own**, on the project page, and sections 7 and 8 of the manual.

<a href="../../README.en.md#build-your-own"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/construire-dark.svg"><img src="img/boutons/construire.svg" alt="Build your own" height="40"></picture></a>&nbsp; <a href="../../hardware/manuel/Manual_SwitchTrack_v1.0_EN.pdf"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/manuel-dark.svg"><img src="img/boutons/manuel.svg" alt="Manual (PDF)" height="40"></picture></a>

## 4. The actuator

The module is now **mounted and wired**, board under the track, actuator attached to the table.

> [!WARNING]
> **Self-tuning may start by itself**, 15 seconds after power-up at the earliest: the table makes five or six moves, in half a minute. Track clear and fingers away from the table **before** switching on.

1. Switch on again: USB plugged in, then switch on ON. Let self-tuning run to the end. Expected: the `actuator_tuned` event, and `tune`: `done` in `state.actuator`, with the measurements and the thresholds. If it did not start or if it failed, start it: `{"cmd":"tune_actuator"}`.
2. A `left` command, a `right` command. If left and right are swapped: `{"cmd":"set_actuator","invert":true}`.
3. Compare `startMa`, `peakMa`, `meanMa` and `runMs` with the simulated figures. Check `startMa` (at 6 V) with an ammeter, fitted in series with the board off, table blocked for a short moment. Write these measurements down: the simulated figures have never been compared with a real actuator.
4. Twenty strokes in each direction, on USB with cells, then on cells alone. To be done again after part 5, on full cells, then on almost empty ones. Expected: always `ok`, `checks` at 1, `limit_mv` at 6000, `runMs` within 5% in both cases, never `shed`.
5. With the board off, remove the cells. Twenty strokes on the 3 A charger, then on a 1.5 A USB-C port if you have one. Expected: `limit_mv` at 5000, then 4000; a slower but complete stroke; no restart; `bus_min_mv` above 5800. If the actuator lacks force at 4 V (`stalled`), write down that this board needs cells or a 3 A port. Fit the cells again, with the board off.
6. If the two position sensors are fitted: `{"cmd":"set_actuator","position_sensors":true}`. Expected: `position_sensors` follows the table (`left`, `between`, `right`) and `train_allowed` becomes `true` at each arrival.
7. Cause each fault, once. Each time the actuator stops and the position becomes `unknown`:

| Action | Expected |
|---|---|
| Actuator unplugged with the board off, then a command | `no_current` |
| A wire cut in the middle of a stroke, by a small switch fitted in series with the board off | `wire_lost`, never `done` |
| Table blocked by a wooden wedge | `stalled` in less than a second |
| Emergency stop in the middle of a stroke | Stops at once |
| USB unplugged in the middle of a stroke, good cells | The table finishes its stroke, `source_changed` |
| Without cells, USB unplugged in the middle of a stroke | The board switches off. When it comes back: `supply_lost`, `position`: `unknown`, nothing moves |
| With sensors: one sensor unplugged, then a command to that side | `position_not_reached`, `train_allowed`: `false` |
| With sensors: table pushed by hand, at rest | `position_lost` within about a second |
| Self-tuning with a train on the detector | Refused, `train`, nothing moves |
| Emergency stop during self-tuning | Stops at once, `failed`, `stopped`, previous settings kept |

## 5. Charging

Only after part 3. With a multimeter during the whole first cycle.

| Action | Expected |
|---|---|
| Plug in USB, emergency stop released | `checking`, `testing` (test of the two locks), then `charging`, CHARGE LED steady |
| Ask for a move during the charge | The charge is cut first, then resumes |
| Unplug the temperature probe | CHARGE LED flashing, `waiting`, `suspended`. Once plugged back in, the charge resumes after about five minutes |
| Unplug and plug USB back in | The charge stops, then starts again by itself |
| Let it finish | `full`, no cell above 4.20 V on the multimeter (4.25 V: unplug everything). With `supervisor`, one cell was full before the other: normal |
| Let a charge finish above 32 °C | `full`, `warm`, near 8.0 V in total. This is not a fault |
| USB unplugged, drain to the warning, then to sleep | `battery_low` near 7.2 V, moves refused near 7.0 V, sleep near 6.6 V |
| Module asleep: press SWITCH, then plug in USB | The button does **nothing**. Only USB wakes it |

The charge stops after twelve hours, twenty-four when the port only gave 0.5 A. This count survives a cable unplugged for less than ten minutes and a restart of the program. **Known limit**: the RESET button and a cut of the cells set it back to zero. Do not use them to prolong a charge that never ends; the voltage limit stays active in every case.

After the test of the two locks, the charger indicator stays monitored: if it shows a charge the program did not allow, the state becomes `fault`, `interlock`. The program can then no longer cut anything itself: **unplug USB**.

## 6. The rest

| Action | Expected |
|---|---|
| Turn off the switch in the middle of a stroke | When it comes back, `position`: `unknown`, nothing moves |
| Remote update from the bench page, with both programs compiled | The v1.0 board program is offered, installed, confirmed |
| The same, with the bare ESP32 program sent by hand (`update`) | `failed`, `board`: the module keeps its program |

Keep these measurements with the board's sheet. To compare them with the model that gave the starting thresholds:

<a href="actuator-simulation.md#comparing-with-your-actuator"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/verin-dark.svg"><img src="img/boutons/verin.svg" alt="The simulated actuator" height="40"></picture></a>

<a href="../../README.en.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/projet-dark.svg"><img src="img/boutons/projet.svg" alt="Project page" height="40"></picture></a>&nbsp; <a href="#first-tests-of-the-program-on-the-v10-board"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/haut-dark.svg"><img src="img/boutons/haut.svg" alt="Back to top" height="40"></picture></a>
