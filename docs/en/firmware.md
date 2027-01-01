<div id="haut"></div>

# Working on the firmware

<a href="../../README.en.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/projet-dark.svg"><img src="img/boutons/projet.svg" alt="Project page" height="40"></picture></a>&nbsp; <a href="../firmware.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/francais-dark.svg"><img src="img/boutons/francais.svg" alt="Français" height="40"></picture></a>&nbsp; <a href="firmware.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/english-actif-dark.svg"><img src="img/boutons/english-actif.svg" alt="English" height="40"></picture></a>

How the ESP32 program is built, tested and organised. What it does is presented on the project page.

## The two programs

| Program | For | The move |
|---|---|---|
| `devkit` | A bare ESP32, a plain development kit | Simulated: it takes 1.2 s and always succeeds. |
| `carte-v1` | The v1.0 board | The real actuator, with the cells and charging. |

> [!CAUTION]
> **Each board has its own program**: `-e devkit` for a bare ESP32, `-e carte-v1` for the board. Never put the bare ESP32 program on the board: it would announce moves the actuator does not make, and would not watch the cells.

Two safeguards limit the consequences of a mistake. The build stops if an LED or a button is placed on an actuator or charging pin. Over the network, the v1.0 board refuses a program that is not its own: its own carries the internal name of its pinout, `v1.0r2`. The cable checks nothing.

## Build, test, flash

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
> **Before flashing `carte-v1` to the v1.0 board: switch the board off, remove the cells and disconnect the actuator.** Once an actuator is connected, the table will move by itself, 15 s after power-up at the earliest, for its self-tuning. The full order is in **Commissioning the board**.
>
> <a href="commissioning.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/mise-en-service-dark.svg"><img src="img/boutons/mise-en-service.svg" alt="Commissioning the board" height="40"></picture></a>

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

## The files of `src/`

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

## The self-tuning of the actuator

**Self-tuning adapts the thresholds to the real actuator.** Until it has been done, and in manual mode, the table makes five or six moves by itself, in half a minute, 15 s after power-up at the earliest. The program measures the current and the duration, then works out its thresholds. If the measurements do not agree, it keeps the starting values and says so. The `tune_actuator` command runs it again. The starting values come from a computed model.

<a href="actuator-simulation.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/verin-dark.svg"><img src="img/boutons/verin.svg" alt="The simulated actuator" height="40"></picture></a>

> [!WARNING]
> Self-tuning moves the table without being asked. Until it is done, the track must be clear at every power-up. A detected train or an emergency stop delays it without cancelling it: the table then moves as soon as the track is clear, or as soon as the stop is reset.

## The button, and the pins of the bare ESP32

The button is `BOOT` on a bare ESP32, `SWITCH` on the v1.0 board. The blue LED, or the `WIFI` LED, goes off at 2 s and flickers at 5 s: that is when to release.

| Press | Effect |
|---|---|
| Short | Changes track. |
| 2 to 5 s | Resets after an emergency stop. Otherwise, declares the track clear. |
| 5 to 10 s | Turns Bluetooth back on for 2 minutes, to change the Wi-Fi. |
| 10 s | Erases the settings. The module code is kept, and so are the cell calibration and the actuator thresholds. An engaged emergency stop is forgotten. |

On the v1.0 board, the external buttons `A` and `B` ask for the left track and the right one.

The pins of the bare ESP32:

| Pin | Role |
|---|---|
| `IO0` | `BOOT` button |
| `IO2` | Blue LED. Slow blink: waiting for its settings. Fast: no Wi-Fi or no server. Steady: connected. |
| `IO14`, `IO5` | Detectors 1 and 2, active when connected to ground |
| `IO13`, `IO15` | `LEFT` and `RIGHT` LEDs, optional, on at 1 |

## The second detector

| Setting | Where it sits | What it adds |
|---|---|---|
| `off` | Nowhere | The module counts the passes, without knowing their direction. |
| `zone` | On the other side of the table | The module knows when the train enters and when it is out. |
| `direction` | On the same track as the first, right next to it | The direction of the pass. |
| `release` | Far along the layout | The train is gone for good: the table can return. |

## Adding a function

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

## Adding a type of module

The common base (Wi-Fi, messages, first setup, updates) serves every MicroCoaster module. A new module changes the mechanics, not the link.

1. **Start from `src/`.** Keep `guard.h`, `link`, `pairing`, `updater`, `image_tag.h` and most of `config.h`. Replace `switch_track` and `circuit` with the mechanics of the new module. Another board needs its own `board_….h` file and its target in `platformio.ini`.
2. **Give it a two-letter prefix** in `config.h`: `MC-ST-…` becomes `MC-XX-…`. The server accepts any prefix of two capital letters.
3. **Say what it is**: `type` and `name` in `sendStatus()` (`main.cpp`), `type`, `name` and Bluetooth name in `pairing.cpp`, name of the setup network in `link.cpp`.
4. **Choose what `state` contains.** Keep `stopped`, `lock`, `rssi` and `uptime`: the pages use them.
5. **Declare its commands and settings** in `tools/banc/gardes.js`.
6. **Show it**: one line in `TYPES` (`tools/poste/regles.js`), then a view of its own.

A module of an unknown type already appears in the lists, with the emergency stop, the name, the Wi-Fi, the update and the removal.

## The locks of the ESP32

The ESP32 can be locked against reading or replacing its program. These locks were studied:

| ESP32 lock | What it brings |
|---|---|
| **Secure Boot** | The ESP32 only starts a program signed with the right key. |
| **Flash encryption** | The program and the settings can no longer be read from outside. |
| **Closing the USB programming mode** | The cable no longer allows anything to be written. |

They are feasible on this board. They also burn fuses inside the ESP32, with no way back: one mistake or one lost key, and the board can never be programmed again. They are therefore **not enabled**. The question will come up if the module goes to production.

<a href="../../README.en.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/projet-dark.svg"><img src="img/boutons/projet.svg" alt="Project page" height="40"></picture></a>&nbsp; <a href="#haut"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/haut-dark.svg"><img src="img/boutons/haut.svg" alt="Back to top" height="40"></picture></a>
