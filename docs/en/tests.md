<div id="haut"></div>

# What has been tested, and what has not

<a href="../../README.en.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/projet-dark.svg"><img src="img/boutons/projet.svg" alt="Project page" height="40"></picture></a>&nbsp; <a href="../essais.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/francais-dark.svg"><img src="img/boutons/francais.svg" alt="Français" height="40"></picture></a>&nbsp; <a href="tests.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/english-actif-dark.svg"><img src="img/boutons/english-actif.svg" alt="English" height="40"></picture></a>

Each behaviour of the module, with the test that covers it.

> [!IMPORTANT]
> Nothing here has been tested with the v1.0 board, a real actuator, a real detector or a real train. The board has never been built: its program runs on a PC, against a **simulated** board, actuator and cells. The "ESP32" tests run on a bare ESP32, where the move of the table is simulated.

## The test suites

| Suite | What it tests | Result | To run it again |
|---|---|---|---|
| **Circuit logic** | Sequences, detectors, emergency stop and sorting of commands, on a PC, with simulated time. | 355 checks, 0 failures. Run again at each pull request. | `test/`, see **Tests on a PC** |
| **Simulated v1.0 board** | The `carte-v1` program on a PC: actuator, supply, self-tuning, cells, charging, pins, buttons, LEDs. | 166 tests passed, on `1.0.0-dev.14`. Run again at each pull request. | `python -m platformio test -e native` |
| **Server** | Rights, wrong codes, damaged messages, rate limits. No hardware. | 311 checks, 0 failures. | `node tools/banc/securite.js` |
| **Station rules** | What the page shows depending on the state of the modules. | 29 tests passed. | `node tools/poste/regles.test.js` |
| **Station gestures** | Hold, stop, by keyboard and by touch. | 12 tests passed. | `node tools/poste/gestes.test.js` |
| **ESP32, main suite** | The real program on a bare ESP32, through the server. | 140 checks, 0 failures, on `1.0.0-dev.12`. | `tools/banc/`, see **Testing an ESP32** |
| **ESP32, maintenance** | Button, Bluetooth, Wi-Fi, forgetting a module. | 19 checks, 0 failures, on `1.0.0-dev.10`. | same |
| **ESP32, update** | An update over the network. | 7 checks, 0 failures, on `1.0.0-dev.10`. | same |

In the tables below, **PC** means the circuit logic and **ESP32** the last three suites. An empty cell means: not covered by that suite. The ESP32 suites have not been run again with `1.0.0-dev.14`.

## Commands and messages

| Behaviour | PC | ESP32 |
|---|---|---|
| Module details and full state on connection | | yes |
| Command in two steps (`accepted` then `done`), acted on in less than 300 ms | | yes |
| Already in position: `done` at once, no move | | yes |
| Command during a move: refused (`moving`) | yes | yes |
| Command with a train on the switch: refused (`train`), then accepted once the track is clear | yes | yes |
| Command during a sequence: refused (`sequence`), even towards the track in place | yes | yes |
| Unknown command, unknown or missing position: refused | | yes |
| Damaged messages (not JSON, wrong types, too large): no crash, no move | | yes |
| Command received twice: handled once | yes | yes |
| Restart without a number, or replayed with the same number: ignored | | yes |
| Restart with a train on the switch: refused | | yes |

## Settings

| Behaviour | PC | ESP32 |
|---|---|---|
| Each limit, low and high, of each setting | yes | yes |
| Wrong type (text instead of a number, decimal number, huge number): refused, nothing changes | | yes |
| Partial setting: only the given field changes | | yes |
| During a move, a sequence, or with a train on the switch: refused | yes | yes |
| Settings kept after a restart | | yes |

## Emergency stop

| Behaviour | PC | ESP32 |
|---|---|---|
| Commands refused, move cut, position unknown | yes | yes |
| Executed even if its number was already used | yes | yes |
| Sequence abandoned, even while counting | yes | yes |
| Train present never forgotten, even if the stop lasts | yes | yes |
| Nothing moves at the re-arm; the first pass starts no sequence | yes | yes |
| Only the mode can change during the stop | yes | yes |
| Stop kept after a restart | | yes |

## Passes and lock

| Behaviour | PC | ESP32 |
|---|---|---|
| A pass locks for `clearMs`, then hands control back | yes | yes |
| Bounces: they do not count, but extend the lock | yes | yes |
| Bounces for several seconds: a single pass | yes | |
| Glitches of 5 and 12 ms on the pin: ignored; 40 ms pulse: counted | | yes |
| Detector staying active: locked, reported after `timeoutS`, "track clear" overrides it once | yes | yes |
| Detector active from power-up | yes | |
| Train passing while the program is busy for 3 s: counted, in the right direction | | yes |
| A month without a train, then a train: counted | yes | |
| Time counter rolling over to zero (49 days) | yes | |
| Several passes between two readings: none lost | yes | |

## Automatic sequence

| Behaviour | PC | ESP32 |
|---|---|---|
| Pass then reverse, spike behind the train, back and forth, alternation | yes | yes |
| Without return to the starting position | yes | yes |
| Train coming from the wrong side: no sequence | yes | yes |
| The table waits for the train to clear, and again if it comes back | yes | yes |
| Pass while the table moves: counted, nothing breaks | yes | |
| Train arriving during a manual move: no sequence | yes | |
| Train that does not come back: abandoned after `timeoutS`, control handed back | yes | yes |
| Train stopped on the detector: not abandoned while it is there | yes | |
| Abandon requested at each stage | yes | one stage |
| Move refused, or table that never arrives: abandoned, control handed back | yes | |
| Sequence forgotten after a restart | | yes |

## Second detector

| Behaviour | PC | ESP32 |
|---|---|---|
| `off`: its pulses are ignored | yes | yes |
| `zone`: entry, exit, direction, lock while the train is on it | yes | yes |
| `zone`: train turning back; train that never leaves, lock kept | yes | yes |
| `zone`: used with the table on its track, ignored otherwise | yes | yes |
| `zone`: missed exit then second train; exit just as the wait expires | yes | |
| `zone`: complete sequence | yes, both directions | yes, one direction |
| `direction`: forward and backward | yes | yes |
| `direction`: one detector out of order, the pass still counts | yes | yes |
| `direction`: slow train counted once; half-seen train, locked | yes | |
| `release`: the table comes back when it sees the train, not before | yes | yes |
| `release`: fast train; no pass expected afterwards; no return; never reached | yes | |

## Link and first setup

| Behaviour | Test |
|---|---|
| Lost module noticed by the server in 4 to 6 s | measured on ESP32 |
| Command acted on in about twenty milliseconds, Bluetooth off | measured on ESP32, local network |
| Planned departure announced at once; back after a restart in about 2 s | ESP32 |
| Server cut then restored: the module reconnects on its own | ESP32, by hand, several times |
| First setup over Bluetooth, end to end | ESP32, by hand, once |
| Short, 3 s and 6 s press on the button | ESP32, button driven by the program |
| Bluetooth going off by itself after 2 minutes | ESP32 |
| Wi-Fi change or forget without a code, or with a wrong code: refused | ESP32 |
| Wi-Fi that does not exist: the module goes back to the old one and says so, settings intact | ESP32 |
| Module that is off removed: no trace left on the server | ESP32 |
| Wait and lock-out after wrong codes over Bluetooth | PC |

## Updates

| Behaviour | Test |
|---|---|
| Installation, restart on trial, confirmation after 10 s online | ESP32 |
| 1.2 MB downloaded and installed in 6 to 7 s, then a 1.3 s restart | measured on ESP32 |
| Update during a sequence: refused | ESP32 |
| File with the wrong fingerprint: refused, the module still works | ESP32 |
| Commands during the download: refused | ESP32 |
| Program that never connects: back to the old one in 90 s | ESP32, once |

## The v1.0 board, simulated

The real driver code runs on a PC against a computed actuator. Nothing is measured: currents and durations come from seller data sheets, with wide margins.

<a href="actuator-simulation.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/verin-dark.svg"><img src="img/boutons/verin.svg" alt="The simulated actuator" height="40"></picture></a>

| Behaviour | Test |
|---|---|
| Arrival recognised in both directions, on USB and on cells; a hundred round trips in a row | simulated |
| 250 different actuators, cold, hot, cells from 7.0 to 8.4 V: arrival, stall, cut wire, actuator unplugged | simulated |
| Wire cut in the middle of a stroke: never announced as an arrival | simulated |
| Table stuck at the start: cut off in 0.59 to 0.66 s | simulated |
| Never more than 6 V on average on the actuator, even on full cells | simulated |
| Bridge fault, failed current reading: stop | simulated |
| Without cells: 5 V on a 3 A port, 4 V on 1.5 A, move refused on 0.5 A | simulated |
| Without cells, actuator free or stalled, 480 moves: the board never switches off | simulated |
| Voltage dropping on the way: the actuator slows down, then stops | simulated |
| USB plugged in or unplugged in the middle of a move, good cells: the table finishes its stroke | simulated |
| Emergency stop in the middle of a move: bridge at rest before the next program cycle | simulated |
| Self-tuning on 76 actuators, then 678 moves in other conditions | simulated |
| Self-tuning with a train, a stop or a sequence: nothing moves | simulated |
| Full charge: no cell above 4.20 V at rest, then stop | simulated |
| Bridge and charge never active together, over 200 random scenarios | simulated |
| Charge ending at 8.0 V in warm weather, or cut off by the cell supervisor: normal end, not a fault | simulated |
| Failed charge lock: seen before the first charge, or later through the indicator | simulated |
| Weak cells: warning, move refused, then sleep | simulated |
| Bare ESP32 program put on the board by mistake: no output on the actuator, charging locked | simulated |
| Update: never the program of another board | simulated |

`src/power_v1.cpp` has **no automatic test**: it talks directly to the ESP32. It contains the cut-off of the outputs, the 500 ms guard, the watchdog and the sleep mode. It is checked on the board, with the first tests of the program.

<a href="board-tests-v1.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/essais-carte-dark.svg"><img src="img/boutons/essais-carte.svg" alt="First tests on the board" height="40"></picture></a>

## Never tested

| What | Why |
|---|---|
| **The v1.0 board**: power, charging, actuator, LEDs, inputs | It has never been built. Its schematic and layout are checked by software and reviewed. The commissioning sheet describes its bring-up, then the first tests of the program take over. |
| **The `carte-v1` program on an ESP32** | It compiles, and its logic is tested on a PC. It has run on no board. |
| **The test program of the board** | It compiles. It has run on no board. |
| **A real actuator**: currents, durations, 1.1 A limit, stop on fault | Everything is simulated. The starting thresholds are to be compared with the real actuator. |
| **Real cells**: reading, charging, sleep | Everything is simulated. |
| **A real train, a real detector** | Passes are simulated, or made by the detector pin pulled to ground. |
| **The parts to print** | Checked and sliced by software. None has been printed. |
| Wi-Fi cut then restored, router absent at power-up, router replaced | The Wi-Fi in use would have had to be cut. |
| Successful Wi-Fi change, by the test program | It needs the password of a second network. |
| Forgetting an online module, 10 s press | The test erases the module. |
| Program crashing or freezing after an update | A broken program has to be installed on purpose. |
| Download dragging on, power cut while writing | No test written. |
| Module on for more than 25 days, then server restarted | Too long; fixed by reading the code. |
| Button pressed while the program is busy | The press is ignored: tested on a PC only. |

<a href="../../README.en.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/projet-dark.svg"><img src="img/boutons/projet.svg" alt="Project page" height="40"></picture></a>&nbsp; <a href="#haut"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/haut-dark.svg"><img src="img/boutons/haut.svg" alt="Back to top" height="40"></picture></a>
