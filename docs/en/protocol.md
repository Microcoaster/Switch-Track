# The MicroCoaster protocol

<a href="../../README.en.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/projet-dark.svg"><img src="img/boutons/projet.svg" alt="Project page" height="40"></picture></a>&nbsp; <a href="../protocole.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/francais-dark.svg"><img src="img/boutons/francais.svg" alt="Français" height="40"></picture></a>&nbsp; <a href="protocol.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/english-actif-dark.svg"><img src="img/boutons/english-actif.svg" alt="English" height="40"></picture></a>

How a module talks to the system: its messages, its commands, its first setup, its updates. This is version 1 of the protocol, the one spoken by the `1.0.0-dev.14` program in this repository.

The envelope is the same for every MicroCoaster module: topics, answers, pairing, Wi-Fi, updates. The content of `state` and `config`, and some of the commands, are specific to the track switch.

Two programs speak it: `devkit`, for a bare ESP32, and `carte-v1`, for the v1.0 board. Whatever exists only on the v1.0 board is marked as such. A server that ignores these fields still works with it.

> [!NOTE]
> The messages shown here were recorded, not written from memory. They come from the real bare ESP32 program (`src/`, version `1.0.0-dev.12`), compiled for a PC and connected to the server in this repository. Wi-Fi, Bluetooth and the writing of an update are simulated there. Network names, addresses and codes are examples.
>
> Only the messages specific to the v1.0 board are not recorded: they are written from the code, with example values. That board has never been built; its program has only run on a PC, against a simulated board.

<a href="#the-principle"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/section-principe-dark.svg"><img src="img/boutons/section-principe.svg" alt="The principle" height="40"></picture></a>&nbsp; <a href="#the-topics"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/section-sujets-dark.svg"><img src="img/boutons/section-sujets.svg" alt="The topics" height="40"></picture></a>&nbsp; <a href="#the-commands"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/section-ordres-dark.svg"><img src="img/boutons/section-ordres.svg" alt="The commands" height="40"></picture></a>&nbsp; <a href="#refusals-and-failures"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/section-refus-dark.svg"><img src="img/boutons/section-refus.svg" alt="Refusals and failures" height="40"></picture></a>&nbsp; <a href="#the-events"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/section-faits-dark.svg"><img src="img/boutons/section-faits.svg" alt="The events" height="40"></picture></a>&nbsp; <a href="#the-emergency-stop"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/section-arret-dark.svg"><img src="img/boutons/section-arret.svg" alt="The emergency stop" height="40"></picture></a>&nbsp; <a href="#train-passes"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/section-passages-dark.svg"><img src="img/boutons/section-passages.svg" alt="Train passes" height="40"></picture></a>&nbsp; <a href="#first-setup"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/section-demarrage-dark.svg"><img src="img/boutons/section-demarrage.svg" alt="First setup" height="40"></picture></a>&nbsp; <a href="#changing-wi-fi-forgetting-a-module"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/section-wifi-dark.svg"><img src="img/boutons/section-wifi.svg" alt="Changing Wi-Fi, forgetting a module" height="40"></picture></a>&nbsp; <a href="#updates"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/section-maj-dark.svg"><img src="img/boutons/section-maj.svg" alt="Updates" height="40"></picture></a>&nbsp; <a href="#the-server-in-this-repository"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/section-serveur-dark.svg"><img src="img/boutons/section-serveur.svg" alt="The server in this repository" height="40"></picture></a>&nbsp; <a href="#limits"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/section-limites-dark.svg"><img src="img/boutons/section-limites.svg" alt="Limits" height="40"></picture></a>

## The principle

- The module connects over Wi-Fi to an **MQTT message server**.
- Each message is a **JSON** text in UTF-8, published on a **topic**. Whoever subscribes to a topic receives its messages.
- The module does not depend on the link. Without Wi-Fi or without a server, its button, its detectors and its sequences keep working, and it reconnects on its own.

Each module has two numbers.

| Number | Example | Where it comes from | What it is for |
|---|---|---|---|
| **Identifier** | `MC-ST-A1B2C3` | `MC-ST-`, then the end of the ESP32 hardware address. | Sorts the messages. Nobody has to type it. |
| **Pairing code** | `1234 5678` | Eight digits drawn at random at first start-up, kept in the module. | Proves that you have the module in hand. It is also its password for the server. |

The pairing code is read on the serial port, when the module starts. It is written nowhere else.

## The topics

All the topics of a module start with `mc/v1/<identifier>/`.

| Topic | Direction | QoS | Retained | Role |
|---|---|---|---|---|
| `status` | module to system | 0 | yes | Is the module there, which type, which version. |
| `state` | module to system | 0 | yes | Its full state, at each change and every 30 s. |
| `config` | module to system | 0 | yes | Its settings, on connection and at each change. |
| `cmd` | system to module | 1 | no | A command. |
| `ack` | module to system | 0 | no | The answer to a command. |
| `event` | module to system | 0 | no | A one-off fact: a train passed, a sequence started. |

A **retained** message is kept by the server, which gives it at once to whoever subscribes. A page therefore shows the state of a module as soon as it opens.

The module subscribes to its `cmd` at QoS 1, and the server publishes there at QoS 1. A command can therefore arrive twice: the command number keeps it from being executed twice.

### `status`

```json
{"online": true, "type": "switch-track", "name": "Switch Track", "fw": "1.0.0-dev.12", "hw": "devkit", "ip": "192.168.1.42"}
```

| Field | Type | Meaning |
|---|---|---|
| `online` | boolean | The module is connected. |
| `type` | text | The kind of module. Here, `switch-track`. |
| `name` | text | Its original name. |
| `fw` | text | The version of its program. |
| `trial` | boolean | Present, as `true`, only while the program is on trial after an update. |
| `hw` | text | The board: `devkit` for a bare ESP32, `v1.0r2` for the v1.0 board. This is the internal name of its pinout: `v1.0` alone meant a first pinout, never built. |
| `ip` | text | Its address on the network. |

An absent module comes down to this:

```json
{"online": false}
```

- **Link lost** (power, Wi-Fi): the server itself publishes this message, which the module left with it when connecting (the MQTT "last will", at QoS 1). The module gives a sign of life every 4 s; the server declares it absent after about 6 s of silence.
- **Planned departure** (restart, forget, change of Wi-Fi): the module publishes it at once, before leaving.

### `state`

```json
{"position": "left", "moving": true, "target": "right", "train": false, "trainCount": 0, "stopped": false, "lock": "none", "rssi": -58, "uptime": 3}
```

| Field | Type | Meaning |
|---|---|---|
| `position` | `left`, `right`, `unknown` | The track in place. `left`: straight track. `right`: diverging track. During a move, it is still the track the table came from. |
| `moving` | boolean | The table is moving. |
| `target` | `left`, `right` | The track aimed for. Present only during a move. |
| `train` | boolean | A train is on the switch, or has just passed. |
| `inside` | boolean | Present only when the second detector is set to `zone`. True when the train has entered and not left yet. |
| `trainCount` | integer | Passes counted since power-up. |
| `stopped` | boolean | The emergency stop is engaged. |
| `lock` | `none`, `train`, `sequence`, `stopped` | What keeps the table from moving. |
| `waitingFirstPass` | boolean | Present, as `true`, only in automatic mode after a re-arm: the next pass will not start a sequence (see **The emergency stop**). |
| `sequence` | object | Present only during a sequence. |
| `fault` | text | The last actuator fault. Absent when there is none, so always absent on a bare ESP32. |
| `position_sensors` | text | v1.0 board only. `absent`: sensors not declared, the factory setting. Otherwise, what they see: `left`, `right`, `between`, `fault` (both closed at once), `unknown` (not read yet). |
| `train_allowed` | boolean | Present only with declared sensors. True when the table is still, on a known track, and the sensor of that side confirms it. When `false`, **no train must pass**. |
| `power`, `actuator` | objects | v1.0 board only: the power supply and the actuator, described below. |
| `rssi` | integer, dBm | Wi-Fi strength. Closer to 0 is better. |
| `uptime` | integer, seconds | Time since power-up. |

The position is `unknown` at the very first start-up, after an emergency stop in the middle of a move, after a failed move, and if the power is cut during a move. With position sensors, it also becomes `unknown` when they contradict the module. It stays so until the next completed move.

#### `power`, the v1.0 board

```json
{"source": "usb_strong", "bus_mv": 7980, "limit_mv": 6000, "battery": "ok", "level": 62, "cells": [3.84, 3.86], "charge": "charging"}
```

| Field | Type | Meaning |
|---|---|---|
| `source` | `battery`, `usb_weak`, `usb_medium`, `usb_strong` | What powers the board. For USB, the current announced by the port: 0.5 A, 1.5 A or 3 A. A port not read yet, or unreadable, counts as `usb_weak`. |
| `bus_mv` | integer, mV | The voltage that feeds the actuator: 6.2 to 8.5 V normally. |
| `limit_mv` | integer, mV | The average voltage the actuator may receive now (next table). 0: move refused. |
| `measure_mismatch` | boolean | Present, as `true`, only when `bus_mv` and the cells contradict each other with USB unplugged: one of the two readings is wrong. Charging is forbidden. |
| `battery` | text | `ok`; `low`: to be recharged; `too_low`: no more moves on the cells; `critical`: about to go to sleep; `unknown`: not measured yet; `absent`; `bad`: a damaged cell. |
| `level` | integer, 0 to 100 | The level, from the weaker cell. It is an estimate. Absent when unknown. |
| `cells` | two numbers, in volts | The lower cell, then the upper one. Present only with measured cells. |
| `unbalanced` | boolean | Present, as `true`, only when the two cells differ too much. |
| `calibrated` | boolean | Present, as `false`, only while the reading is not calibrated. Charging then stays forbidden. |
| `charge` | text | `off`: no USB; `checking`: reading before the charge; `testing`: test of the two locks; `charging`; `paused`: for the time of a move; `full`; `blocked`: forbidden; `waiting`: the charger does not charge, new attempt 5 min later; `fault`: stopped until USB is plugged in again; `waking`: waking the cell protection. |
| `chargeReason` | text | Why it is not charging, or why it ended early (second table). Absent otherwise. |

| Cells | Source | `limit_mv` |
|---|---|---|
| Good: at least 7.0 V, 3.4 V each | Any, or none | 6000 |
| Absent or too low | USB 3 A | 5000 |
| Absent or too low | USB 1.5 A | 4000 |
| Absent or too low | USB 0.5 A, or no USB | 0 |

The voltage is set before the start and never rises on the way. With 4 or 5 V, the stroke is slower.

| `chargeReason` | Meaning |
|---|---|
| `stopped` | Emergency stop engaged. |
| `updating` | Update in progress. |
| `not_calibrated` | The cell reading is not calibrated. |
| `no_battery` | No cells, or their protection is open. |
| `cell_low` | A cell below 3.00 V. |
| `cell_bad` | A damaged cell. |
| `measure_mismatch` | Two readings contradict each other (see above). |
| `interlock` | One of the two charge locks does not work. **Unplug USB.** |
| `timeout` | Longest time reached: twelve hours, or twenty-four when the port only gave 0.5 A. |
| `suspended` | The charger is waiting: cells too hot or too cold, or temperature probe unplugged. |
| `not_charging` | The charger does not start or stays silent. |
| `replug` | The same, three times in a row: unplug the USB port, then plug it in again. |
| `warm` | With `full`. Cells above 32 °C: the charge stops at 8.0 V instead of 8.4 V. **This is not a fault.** |
| `supervisor` | With `full`. One cell is full before the other, and the board supervisor cut the charge. **This is not a fault.** |

#### `actuator`, the v1.0 board

The actuator thresholds, and where they come from.

```json
{"tune": "done", "runMs": 1240, "startMa": 740, "peakMa": 270, "meanMa": 140, "limit_mv": 6000, "riseMa": 185, "endMa": 70, "stallPct": 70, "minTravelMs": 600, "maxRunMs": 4220}
```

| Field | Type | Meaning |
|---|---|---|
| `tune` | text | `none`: never tuned, safe values; `running`: self-tuning in progress; `done`: set from the measurements; `refused`: inconsistent measurements, safe values; `manual`: set by `set_actuator`. |
| `tuneReason` | text | Why the last self-tuning did not succeed. Forgotten at restart. |
| `runMs`, `startMa`, `peakMa`, `meanMa`, `limit_mv` | | With `done` only, what was measured: length of a stroke, current with the motor stopped, peak, average current, average voltage during these measurements. `meanMa` at 0: too small to be measured. |
| `riseMa` | integer, mA | Above it, current flows: the actuator is there. |
| `endMa` | integer, mA | Below it, it may have arrived: the program checks. |
| `stallPct` | integer, % | Share of the starting current above which the actuator is considered stalled. |
| `minTravelMs`, `maxRunMs` | integers, ms | A shorter, or longer, stroke is a fault. |

### `config`

```json
{"mode": "manual", "entry": "right", "before": 1, "after": 1, "returnHome": true, "clearMs": 2000, "minGapMs": 400, "timeoutS": 30, "sensor2": "off", "pairMs": 1000, "sensor2Branch": "any"}
```

These are the factory settings. Each field is described in **The settings**.

## The commands

A command carries a **number**, `id`, chosen by the sender. The answer repeats this number.

```json
{"id": "c3", "cmd": "set_position", "position": "right"}
```

A command that takes time gets two answers: the agreement, then the result.

```json
{"id": "c3", "status": "accepted", "position": "left"}
{"id": "c3", "status": "done", "position": "right"}
```

| `ack` field | Type | Meaning |
|---|---|---|
| `id` | text | The number of the command. |
| `status` | `accepted`, `done`, `rejected`, `failed` | Started, finished, refused, or started then failed. |
| `reason` | text | Present only with `rejected` and `failed`: the reason. |
| `detail` | text | v1.0 board, with a failed move: what happened to the actuator. |
| `position` | `left`, `right`, `unknown` | The track at the time of the answer. |

The rules of the number:

- **It is never used again.** The module remembers the last eight numbers and ignores, without answering, a command it has already seen. `stop` is the exception: it is executed every time, because stopping twice is harmless.
- **40 characters at most.** Beyond that, the command is ignored.
- **Without a number**, the command is executed but the module does not answer. `update`, `forget` and `restart` are then ignored.
- It must not be guessable: the server in this repository draws a UUID.

An unreadable message is ignored. A packet of more than 1536 bytes, topic included, does not reach the program.

### All the commands

| Command | Fields | Effect |
|---|---|---|
| `set_position` | `position`: `left`, `right` or `toggle` | Changes track. |
| `stop` | | Emergency stop. |
| `release_stop` | | Re-arms after an emergency stop, and nothing else. |
| `reset_sequence` | | "The track is clear": abandons the sequence, forgets the train and hands control back. |
| `set_config` | One or more settings | Changes these settings and keeps them. |
| `get_state` | | Has `state` published again. |
| `set_wifi` | `ssid`, `pass`, `code` | Changes Wi-Fi. |
| `forget` | `code` | Erases everything and restarts in setup mode. |
| `update` | `url`, `size`, `sha256` | Installs a program. |
| `restart` | | Restarts the module. |

Three commands exist only on a bare ESP32 (`hw`: `devkit`). They are for testing.

| Command | Fields | Effect |
|---|---|---|
| `sim_pass` | `sensor`: 1 or 2 (1 by default) | Acts as if this detector saw the train. |
| `sim_wire` | `sensor`; `lowMs` (60 by default) and `afterMs`, 60000 at most; `blockMs`, 4000 at most | The detector pin pulls itself to ground for `lowMs`, after `afterMs`. `blockMs` keeps the program busy meanwhile. |
| `sim_button` | `ms`: 200 by default, 8000 at most | Presses the button for `ms`. The 10 s press, which erases everything, cannot be simulated. |

### The commands of the v1.0 board

They all require the pairing code, in `code`. A bare ESP32 answers `unknown_command`. The pages offer none of them; they are sent by hand (guide in French).

<a href="../../tools/banc/README.md#envoyer-un-ordre-à-la-main"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/ordre-main-dark.svg"><img src="img/boutons/ordre-main.svg" alt="Sending a command by hand" height="40"></picture></a>

| Command | Fields | Effect |
|---|---|---|
| `tune_actuator` | | Starts the self-tuning. **The table moves: the track must be clear.** |
| `set_actuator` | `riseMa`, `endMa`, `stallPct`, `stallMs`, `minTravelMs`, `maxRunMs`, `invert`, `position_sensors` | Sets the actuator by hand. `invert` swaps left and right; changing it makes the position `unknown`. `position_sensors`: `true` if the two position contacts are fitted, `false` otherwise. |
| `calibrate` | `vbat`, `mid`, in volts | Calibrates the cell reading, with the two voltages read by multimeter on the `VBAT` and `MID` points. |
| `wake_battery` | | Wakes the cell protection after a cut-off, with a 2 s charging pulse. Only once each time USB is plugged in. `done` says the pulse is starting; the result is read in `power`. |

```text
> {"id":"v1","cmd":"calibrate","vbat":7.62,"mid":3.81,"code":"12345678"}
< {"id":"v1","status":"done","position":"left"}
> {"id":"v2","cmd":"tune_actuator","code":"12345678"}
< {"id":"v2","status":"accepted","position":"left"}
< {"id":"v2","status":"done","position":"left"}
> {"id":"v3","cmd":"set_position","position":"right"}
< {"id":"v3","status":"accepted","position":"left"}
< {"id":"v3","status":"failed","reason":"actuator","detail":"stalled","position":"unknown"}
```

### The position sensors

They are optional. They are two contacts, one per side, closed when the table is in place. Without them, the module recognises the arrival from the actuator current. Once declared (`{"cmd":"set_actuator","position_sensors":true}`), they must **confirm** it:

- after a move, the contact aimed for must close within half a second. Otherwise, the move has failed (`position_not_reached`);
- both contacts closed at once: `position_sensor_fault`;
- at rest, a contact that opens for half a second: the table moved without a command (`position_lost`).

In all three cases, `position` becomes `unknown` and `train_allowed` becomes `false`. A successful move puts everything right.

### Self-tuning of the actuator

The v1.0 board program measures the connected actuator and works out its thresholds. The table goes left, makes two round trips, then comes back to the side it started from: five or six moves, about half a minute.

- **It starts by itself once**, 15 s after power-up, as long as nothing is stored, and in manual mode only: in automatic mode, a train could arrive without warning. If it fails for a reason outside the actuator (actuator unplugged, train, emergency stop, supply too weak), it is tried again at the next power-up.
- **Refused** if a train is there, during an emergency stop, a sequence or a move, or if the supply does not allow it.
- **Abandoned** if one of these conditions appears on the way. The emergency stop cuts the actuator at once. A train lets the current move finish, then nothing moves any more: a table left halfway would be worse. The previous thresholds are kept.
- **Inconsistent measurements**: the module goes back to the safe values, and does not start again by itself.

Meanwhile, every command is refused (`tuning`), except `stop` and `get_state`. The safe values and the calculations come from a simulated actuator.

<a href="actuator-simulation.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/verin-dark.svg"><img src="img/boutons/verin.svg" alt="The simulated actuator" height="40"></picture></a>

### One example per command

`>`: the command received on `cmd`. `<`: the answer published on `ack`.

**`set_position`**, the full move, then the track already in place:

```text
> {"id":"c3","cmd":"set_position","position":"right"}
< {"id":"c3","status":"accepted","position":"left"}
< {"id":"c3","status":"done","position":"right"}

> {"id":"c5","cmd":"set_position","position":"right"}
< {"id":"c5","status":"done","position":"right"}
```

**`stop`**, while command `c25` was moving the table:

```text
> {"id":"c25","cmd":"set_position","position":"right"}
< {"id":"c25","status":"accepted","position":"left"}
> {"id":"c26","cmd":"stop"}
< {"id":"c26","status":"done","position":"unknown"}
< {"id":"c25","status":"failed","reason":"stopped","position":"unknown"}
```

**`release_stop`** and **`reset_sequence`**:

```text
> {"id":"c36","cmd":"release_stop"}
< {"id":"c36","status":"done","position":"left"}
> {"id":"c37","cmd":"reset_sequence"}
< {"id":"c37","status":"done","position":"left"}
```

**`set_config`**, accepted then refused (`before` goes from 1 to 9):

```text
> {"id":"c15","cmd":"set_config","mode":"auto","entry":"left","before":1,"after":1,"clearMs":600,"minGapMs":100,"timeoutS":5}
< {"id":"c15","status":"done","position":"left"}
> {"id":"c14","cmd":"set_config","before":12}
< {"id":"c14","status":"rejected","reason":"bad_config","position":"left"}
```

**`get_state`**:

```text
> {"id":"c1","cmd":"get_state"}
< {"id":"c1","status":"done","position":"unknown"}
```

**`set_wifi`**, to a network that works, then to a network that cannot be found:

```text
> {"id":"c69","cmd":"set_wifi","ssid":"MaBox2","pass":"x","code":"12345678"}
< {"id":"c69","status":"accepted","position":"right"}
< {"id":"c69","status":"done","position":"right"}

> {"id":"c68","cmd":"set_wifi","ssid":"Faux","pass":"x","code":"12345678"}
< {"id":"c68","status":"accepted","position":"right"}
< {"id":"c68","status":"failed","reason":"wifi","position":"right"}
```

**`forget`**, sent by the server, hence its number:

```text
> {"id":"e69b8db2-e633-4e4b-934e-a6e5e282a174","cmd":"forget","code":"12345678"}
< {"id":"e69b8db2-e633-4e4b-934e-a6e5e282a174","status":"done","position":"left"}
```

**`update`**, with a fingerprint that does not match the file:

```text
> {"id":"c71","cmd":"update","url":"http://192.168.1.10:8081/firmware.bin","size":1217312,"sha256":"0000000000000000000000000000000000000000000000000000000000000000"}
< {"id":"c71","status":"accepted","position":"right"}
< {"id":"c71","status":"failed","reason":"checksum","position":"right"}
```

**`restart`**:

```text
> {"id":"c73","cmd":"restart"}
< {"id":"c73","status":"done","position":"right"}
```

**`sim_pass`**, **`sim_wire`** and **`sim_button`**:

```text
> {"id":"c44","cmd":"sim_pass","sensor":1}
< {"id":"c44","status":"done","position":"left"}
> {"id":"c60","cmd":"sim_wire","sensor":1,"lowMs":6000}
< {"id":"c60","status":"done","position":"left"}
> {"id":"c63","cmd":"sim_button","ms":9000}
< {"id":"c63","status":"rejected","reason":"bad_request","position":"right"}
```

## Refusals and failures

A **refused** command (`rejected`) changed nothing.

| `reason` | Meaning | Commands concerned |
|---|---|---|
| `stopped` | The emergency stop is engaged. | `set_position`, `set_config` |
| `moving` | The table is already moving. | `set_position` |
| `sequence` | A sequence is running. | `set_position` |
| `train` | A train is on the switch. | `set_position` |
| `busy` | A move, a sequence or a train is in progress. Also, for the commands marked with an asterisk, a program still on trial. | `set_config`, `restart`\*, `update`\*, `set_wifi`\*, `forget`\* |
| `updating` | An update is in progress. | All, except `stop` |
| `code` | Pairing code missing or wrong. | `set_wifi`, `forget`, and the four commands of the v1.0 board |
| `bad_position` | Neither `left`, nor `right`, nor `toggle`. | `set_position` |
| `bad_config` | A value is out of range or has the wrong type. No setting is changed. | `set_config` |
| `bad_request` | A field is missing or exceeds its limit. | `set_wifi`, `sim_wire`, `sim_button` |
| `unknown_command` | The command does not exist, or not on this board. | |

The v1.0 board adds these:

| `reason` | Meaning | Commands concerned |
|---|---|---|
| `tuning` | Self-tuning in progress. | All, except `stop` and `get_state` |
| `source_weak` | The USB port only announces 0.5 A and the cells are absent or too low. Plug in a USB-C port of 1.5 A or 3 A, or charge the cells. | `set_position`, `tune_actuator` |
| `supply_low` | No cells to help, and the actuator voltage is unreadable or impossible. | `set_position`, `tune_actuator` |
| `battery_low` | No USB, and cells too weak to move. | `set_position`, `tune_actuator` |
| `battery_fault` | The board runs on its cells but does not see them: the reading has failed. | `set_position`, `tune_actuator` |
| `busy` | Cells or USB port not measured yet (first second), or cells not at rest. | `set_position`, `tune_actuator`, `calibrate` |
| `stopped`, `train`, `sequence`, `moving` | As above. | `tune_actuator` |
| `bad_request` | Voltage missing or impossible, or more than 8% off: the fault is then on the board. | `calibrate` |
| `no_battery` | No cells to measure. | `calibrate` |
| `not_needed`, `already_tried`, `moving`, `stopped` | Nothing to wake, already tried since USB was plugged in, move in progress, emergency stop. | `wake_battery` |
| `bad_config`, `busy` | Impossible setting, or module busy. | `set_actuator` |

A **failed** command (`failed`) had started.

| `reason` | Meaning | Command |
|---|---|---|
| `stopped` | An emergency stop cut the move. | `set_position` |
| `actuator` | The table did not arrive; `detail` says why. v1.0 board only: the simulated move of a bare ESP32 always succeeds. | `set_position` |
| `stopped`, `train`, `sequence`, `battery_low`, `battery_fault`, `source_weak`, `supply_low`, `busy` | Self-tuning abandoned on the way. The previous thresholds are kept. | `tune_actuator` |
| `current_range`, `overload`, `duration_range`, `unsteady`, `source_changed`, or an actuator fault | Inconsistent measurements: the exact conditions are in **The simulated actuator**. | `tune_actuator` |
| `wifi` | The new Wi-Fi did not lead to the server; the module went back to the old one. | `set_wifi` |
| `bad_request` | Address, size or fingerprint missing or malformed. | `update` |
| `download` | Download refused or interrupted. | `update` |
| `size` | The file does not have the announced size. | `update` |
| `checksum` | The fingerprint does not match. | `update` |
| `no_space` | The program is too large. | `update` |
| `flash` | Writing failed. | `update` |
| `board` | The program belongs to another board. | `update` |

The actuator faults, on the v1.0 board. They are read in `detail`, then in `fault` of `state`. The position becomes `unknown`.

| `detail` | Meaning |
|---|---|
| `no_current` | No current, in either direction: actuator unplugged. |
| `wire_lost` | The same finding in the middle of a stroke: a wire has just come off. |
| `stalled` | Stalled: too much current, for too long. |
| `timeout` | Stroke too long. |
| `too_fast` | At the end stop far too early for a full stroke. |
| `driver` | The actuator bridge reports a fault. |
| `low_supply` | Cells too weak under load. |
| `supply_low` | The actuator voltage was collapsing, or the USB port started to announce less. |
| `supply_lost` | Seen at restart: the board switched off during a move without cells. |
| `position_not_reached` | The actuator stopped, but the sensor aimed for did not close. |
| `position_sensor_fault` | Both sensors closed at once: a sensor or its cable has failed. |
| `position_lost` | The table left its place without a command. |
| `current_sense` | The current reading does not work. |
| `watchdog` | The program froze; the guard cut the actuator. |

## The events

```json
{"event": "train_pass", "direction": "forward", "trainCount": 9, "uptime": 41}
```

Every event carries `event`, `trainCount` and `uptime`. Two fields are added when relevant, `direction` and `percent`, and others on the v1.0 board.

| `event` | What happened |
|---|---|
| `train_pass` | A train passed. `direction` is `forward` (from detector 1 to detector 2) or `backward`, when the second detector makes it possible to know. |
| `sequence_started` | A sequence starts. |
| `sequence_switched` | The table has changed track. |
| `sequence_done` | The sequence is over. |
| `sequence_timeout` | The expected train did not come back: sequence abandoned. |
| `sequence_cancelled` | Sequence abandoned on request. |
| `sequence_failed` | The move of a sequence failed or was cut. |
| `sensor_stuck` | A detector has stayed active for `timeoutS`. |
| `sensor_missing` | `direction`: only one of the two detectors saw the train. |
| `train_turned_back` | `zone`: the train left the way it came in. This is not a pass. |
| `train_stuck` | `zone`: entered `timeoutS` ago, not out yet. |
| `train_released` | `release`: the train reached the exit detector. |
| `emergency_stop`, `stop_released` | Emergency stop engaged, re-armed. |
| `setup_open`, `setup_closed` | Bluetooth on, off. |
| `update_progress` | Download in progress. `percent`: from 0 to 100, in steps of 10. |
| `update_done` | The new program is confirmed. |
| `update_rolled_back` | The module went back to the old program. |

On the v1.0 board only:

| `event` | What happened | Extra fields |
|---|---|---|
| `move_report` | A move is over, successful or not. Used to follow the health of the actuator. | `ok`, `fault`, `runMs`, `startMa`, `peakMa`, `meanMa`, `checks` (checks on the way, 1 normally), `source`, `limit_mv`, `duty` (share of the time the actuator is powered, in thousandths), `bus_min_mv` (lowest voltage). Present, as `true`, only when it happened: `shed` (voltage dropping, actuator slowed down), `source_changed` (USB plugged in, unplugged or changed on the way) |
| `actuator_fault` | The actuator has a fault, or a position sensor contradicts the module. | `fault` |
| `actuator_tuned` | Self-tuning succeeded. | |
| `actuator_tune_failed` | Self-tuning failed. | `reason` |
| `battery_low` | The cells dropped by one step. | `battery` |
| `battery_critical` | Cells almost empty: the module goes to sleep. Only USB wakes it. | |
| `charge_done` | Charge finished, including at 8.0 V (`warm`) or by the supervisor (`supervisor`). | |
| `charge_fault` | Charge stopped on a fault. | `reason` |
| `source_weak` | The USB port is too weak to move without cells. | |
| `measure_mismatch` | Two voltage readings contradict each other. | |
| `supply_lost` | The board has just restarted after switching off in the middle of a move. | |

## The emergency stop

`stop` acts at once, even during an update.

1. The move is cut, wherever the table is. The position becomes `unknown` if it was moving. On the v1.0 board, the charge is cut too.
2. The running sequence is abandoned.
3. A train that is present **keeps the lock**. The `clearMs` delay does not run during the stop; it starts again at the re-arm.
4. Nothing moves any more until the re-arm: no command, no button, no sequence. Passes are still counted and published.

The stop is kept in memory: a power cut does not lift it. During the stop, only one setting can change, and alone: `mode`.

`release_stop` hands control back without moving anything. **Even in automatic mode, the table does not start again by itself.** The module does not know whether a train is still standing further along the track. The first pass after a re-arm is therefore counted, but never starts a sequence; `state` then carries `"waitingFirstPass": true`. Sequences resume:

- at the next pass, once the track is clear;
- or at once, if the operator declares the track clear **after** the re-arm (`reset_sequence`, or a second press of 2 to 5 s on the button).

`reset_sequence` overrides a train the module believes to be present. It is up to the operator to check that the track is really clear.

> [!WARNING]
> A stop sent over the network can be lost: Wi-Fi down, server off. A page must wait for the answer, and say so if it does not come. This command must never be the only way to stop a module.

## Train passes

A detector gives a pulse when the magnet of the train goes past it. The module counts the passes, and its settings tell it what to do with them. They are kept in the module: they also apply without Wi-Fi.

- **`manual`**: the table moves only on command. After a pass, it waits for the train to clear.
- **`auto`**: the module runs a sequence when a train passes.

### The automatic sequence

A sequence starts when a train passes, with the table still and in the `entry` position.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="img/schemas/sequence-dark.svg">
  <img src="img/schemas/sequence.svg" alt="The six stages of the automatic sequence: count, clear, change track, count, clear, return, then wait for the next train." width="100%">
</picture>
<p align="center"><em>The automatic sequence, stage by stage. In blue, a train passes the detector; in orange, the table gets there; in black or white, nothing has been seen for <code>clearMs</code>. In grey, the shortcuts given by the settings. The small switch shows the usual case: the train passes, stops further on, then comes back along the other track.</em></p>

During the sequence, `state` carries `"lock": "sequence"` and this object:

```json
{"stage": "counting", "seen": 1, "needed": 2, "phase": "before"}
```

| `sequence` field | Type | Meaning |
|---|---|---|
| `stage` | text | The current stage (next table). |
| `seen` | integer | The passes seen in this phase. |
| `needed` | integer | The passes expected in this phase. |
| `phase` | `before`, `after` | Before or after the change of track. |
| `waiting` | `release` | Present only with `sensor2` set to `release`: the exit detector is awaited, not a number of passes. |

| Stage | What happens | It ends when |
|---|---|---|
| `counting` | The module counts the passes. | `before` passes have been seen. |
| `clearing` | The train clears. | Nothing is seen for `clearMs`. |
| `switching` | The table changes track. | The move is finished: `sequence_switched`. |
| `leaving` | The module counts the passes on the new track. | `after` passes have been seen. |
| `homing` | The train clears. | Nothing is seen for `clearMs`. |
| `returning` | The table comes back. | The move is finished: `sequence_done`. |

Outside a sequence, the module waits for a train: this is the `idle` state of the diagram, and `state` then carries no `sequence`.

With `before` at 1, the `counting` stage is skipped. With `after` at 0, the sequence ends at the change of track. With `returnHome` false, the table stays on the new track.

Three safeguards:

- **The train does not come back**: without a pass for `timeoutS`, the sequence is abandoned (`sequence_timeout`) and control is handed back.
- **One pass too many** while the train clears postpones the move by as much.
- **Two pulses** less than `minGapMs` apart count as a single pass.

The cases it was designed for:

| Case | `before` | `after` | What happens |
|---|---|---|---|
| Pass, then reverse | 1 | 1 | The train passes and stops further on. The table changes behind it. It comes back in reverse by the other track, then the table returns to its place. |
| Spike behind the train | 1 | 2 | The train enters the launch track, the table changes behind it. It backs into the spike, then leaves forward: two passes. |
| Back and forth, then exit | 2 to 9 | 1 | The train passes several times on the same track before the table opens the exit. |
| Alternation | 1 | 0 | With `entry` set to `any`: the table changes track after each train. |

### The settings

| Setting | Type and limits | Factory | Meaning |
|---|---|---|---|
| `mode` | `manual`, `auto` | `manual` | On command only, or following the passes. |
| `entry` | `left`, `right`, `any` | `right` | The position required to start a sequence. |
| `before` | integer, 1 to 9 | 1 | Passes before the change of track. |
| `after` | integer, 0 to 9 | 1 | Passes expected afterwards. |
| `returnHome` | boolean | `true` | Return to the starting position at the end. |
| `clearMs` | integer, 300 to 15000 ms | 2000 | Time given to the train to clear. |
| `minGapMs` | integer, 50 to 5000 ms, not above `clearMs` | 400 | Minimum gap between two passes. |
| `timeoutS` | integer, 5 to 600 s | 30 | Longest wait for the next pass. |
| `sensor2` | `off`, `zone`, `direction`, `release` | `off` | The role of the second detector. |
| `pairMs` | integer, 100 to 5000 ms | 1000 | `direction`: longest delay between the two detectors. |
| `sensor2Branch` | `any`, `left`, `right` | `any` | `zone`: the track where the second detector sits. |

### The second detector

**Detector 1 is part of the module.** It sits in the small fixed rail next to the table, on the side with a single track: every train goes past it. On the other side start the straight track (`left`) and the diverging track (`right`).

The **second detector is an add-on**. Its role depends on its place.

| `sensor2` | Where it sits | What it brings |
|---|---|---|
| `off` | Nowhere. | One pulse, one pass. Direction unknown. The train is assumed clear after `clearMs`. |
| `zone` | On the other side of the table, on the `sensor2Branch` track. | The module knows when the train is really on the switch (`inside`) and which way it crossed. The pass is counted at the exit. With the table on the other track, this detector is not on the route: it is ignored. |
| `direction` | On the same track as the first, a little further from the table. | The order of the two pulses gives the direction. If only one detector sees the train within `pairMs`, the pass still counts, with `sensor_missing`. |
| `release` | Further along the circuit, after a top hat for example. | Its pulse says the train has left. In automatic mode, it brings the table back, in place of the `after` count. |

A detector that stays active keeps the module locked. With `zone`, a train that entered and never left locks it with no time limit. This is intended: `reset_sequence` hands control back.

> [!IMPORTANT]
> A detector sees a magnet going past, not a train standing there. A missed pass, or a train stopped between two detectors, is invisible to the module.

## First setup

It is done over **Bluetooth**, from the "Ajouter un module" (add a module) page, in Chrome or Edge. The user gives the code of the module, picks their Wi-Fi and types its password. There is no address to type.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="img/schemas/mise-en-route-dark.svg">
  <img src="img/schemas/mise-en-route.svg" alt="The exchanges between the page, the module and the server, from top to bottom: looking for networks, choosing the Wi-Fi, then connecting to the server." width="100%">
</picture>
<p align="center"><em>First setup when all goes well, from top to bottom. Between the page and the module, everything goes over Bluetooth; dashed, the Wi-Fi. In blue, the requests; in grey, the answers. Each request of the page carries the code of the module.</em></p>

The module announces itself as `Switch Track B2C3`: the end of its identifier, never its code. Bluetooth stays on as long as the module is connected to no server, and goes off 30 s after that.

### The Bluetooth dialogue

Service `6d630001-7377-4d43-8f1a-0c0a57e20001`. Its three characteristics differ only by the start of the identifier.

| Characteristic | Access | Content |
|---|---|---|
| `6d630002-…` | read | The identity of the module. |
| `6d630003-…` | write, 400 bytes at most | The requests of the page. |
| `6d630004-…` | notification | The answers of the module. |

The identity:

```json
{"name": "Switch Track", "type": "switch-track", "fw": "1.0.0-dev.12", "id": "MC-ST-A1B2C3"}
```

**Looking for networks.** One answer per network, 12 at most, then the end.

```text
> {"op":"scan","code":"12345678"}
< {"net":"MaBox","rssi":-61,"lock":true}
< {"net":"Voisin","rssi":-82,"lock":false}
< {"scan":"done"}
```

**Joining a network.**

```text
> {"op":"wifi","code":"12345678","ssid":"MaBox","pass":"…","host":"192.168.1.10","port":1883}
< {"wifi":"connecting"}
< {"wifi":"ok","ip":"192.168.1.42"}
< {"server":"ok"}
```

`host` accepts several addresses separated by commas, 200 characters at most. The module tries them in turn and keeps the one that answers.

| Answer | Meaning |
|---|---|
| `{"scan":"failed"}` | The search for networks failed. |
| `{"wifi":"bad_password"}` | Password refused. |
| `{"wifi":"not_found"}` | Network not found. |
| `{"wifi":"timeout"}` | No Wi-Fi after 20 s. |
| `{"server":"unreachable"}` | Wi-Fi joined, but no server after 15 s. |
| `{"err":"unreadable"}` | The request is not JSON. |
| `{"err":"op"}` | Unknown request. |
| `{"err":"ssid"}` | Network name missing or too long. |
| `{"err":"server"}` | Server address or port incorrect. |
| `{"err":"code"}` | Pairing code missing or wrong. The next request will wait 2 s. |
| `{"err":"locked","s":300}` | Ten wrong codes: everything is refused, even the right code, for 5 min. `s`: the seconds left. |

### Without Bluetooth

A module that knows no Wi-Fi also creates a `MicroCoaster-SwitchTrack-B2C3` network, with a setup page. It is meant for devices whose browser has no Bluetooth, such as an iPhone. This network has no password: its page does not show the pairing code and accepts no program.

A module that knows a Wi-Fi never goes back to setup mode on its own. If that Wi-Fi is absent, it tries again every 15 s, with no limit.

## Changing Wi-Fi, forgetting a module

`set_wifi` and `forget` require the pairing code.

**Changing Wi-Fi remotely.** `ssid` has 32 characters at most, `pass` 64.

1. The module answers `accepted`, announces itself absent, then joins the new network.
2. If it finds the server there, it answers `done` and keeps this network.
3. Otherwise, after 30 s, it **goes back to the old one** and answers `failed`, reason `wifi`.

**Changing Wi-Fi on the spot.** A press of 5 to 10 s on the button turns Bluetooth back on for 2 minutes, without erasing anything. "Ajouter un module" is then done again. This is also the way to change server.

**Forgetting a module.** `forget` erases the Wi-Fi, the server address, the position and the settings, then restarts in setup mode. The pairing code is kept. The server erases the retained messages of the module on its side, by publishing an empty retained message on `status`, `state` and `config`.

### The button

It is `BOOT` on a bare ESP32, `SWITCH` on the v1.0 board.

| Press | LED during the press | Effect |
|---|---|---|
| Short | | Changes track. |
| 2 to 5 s | off | Emergency stop engaged: re-arms, and nothing else. Otherwise: "the track is clear". |
| 5 to 10 s | flickers | Turns Bluetooth back on for 2 minutes. |
| 10 s | | Erases everything. |

A button already pressed at power-up does nothing until it is released. The v1.0 board also has two external buttons: `A` asks for the left track, `B` for the right one. A long press on them does nothing.

### What the module remembers

| Kept after a power cut | Forgotten |
|---|---|
| Wi-Fi, server address, pairing code | Pass counter |
| Settings, emergency stop | Running sequence |
| Position of the table | Train present on the switch |
| v1.0 board: cell calibration, actuator thresholds, position sensors declared | Reason of the last failed self-tuning |

The calibration, the actuator thresholds and the presence of the sensors belong to the hardware: they stay even after `forget` or a 10 s erase.

## Updates

The program of the module is replaced over the network, without a cable.

```json
{"id": "695a3645-17bf-48ce-883e-0adf0ea69754", "cmd": "update", "url": "http://192.168.1.10:8081/firmware.bin", "size": 1217312, "sha256": "d958fcbbcac2ce66ced1d75690ca55a1067c1abc7517e97bb7cf3fe4fa87a90d"}
```

`url` starts with `http://`, `size` is in bytes, `sha256` has 64 hexadecimal digits. The module ignores any other field.

1. The module answers `accepted`, then downloads while publishing `update_progress`. It refuses the other commands (`updating`), except `stop`.
2. It compares the SHA-256 fingerprint with the announced one. If it differs, it answers `failed` and keeps its program.
3. Otherwise, it answers `done` and restarts on the new program, written **next to** the old one.
4. The new program is **on trial**: `status` carries `"trial": true`. It is confirmed after 10 s of connection to the server (`update_done`).
5. If it crashes, if it freezes for more than 30 s, or if it is still not connected after 90 s, the module goes back to the old program (`update_rolled_back`).

```text
{"event":"update_progress","percent":40,"trainCount":0,"uptime":3}
{"id":"695a3645-17bf-48ce-883e-0adf0ea69754","status":"done","position":"unknown"}
{"online":false}
{"online":true,"type":"switch-track","name":"Switch Track","fw":"1.0.0-dev.12","trial":true,"hw":"devkit","ip":"192.168.1.42"}
{"event":"update_done","trainCount":0,"uptime":10}
```

**One program per board.** The v1.0 board program contains a tag, `v1.0r2`, checked after the fingerprint. The v1.0 board refuses any program without it (`failed`, reason `board`), including those written for the first pinout (`1.0.0-dev.13`). The bare ESP32 refuses the v1.0 board program, but accepts older programs, which have no tag. This protects against a mistake, not against a malicious person, and does not apply to an upload over the cable.

The download is abandoned if it makes no progress for 15 s, and in any case after 3 min.

## The server in this repository

This part describes `tools/banc/serveur.js`, the message and page server of this repository. It has its own guide, in French.

<a href="../../tools/banc/README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/banc-dark.svg"><img src="img/boutons/banc.svg" alt="Server and test bench" height="40"></picture></a>

### Recognising a module

The module gives its identifier as client name and as user name, and its pairing code as password. The server keeps a fingerprint of the code **at the first visit**, then requires it. It forgets it along with the module.

- **Wrong codes.** Ten in 5 minutes from one address, and that address can no longer present itself as this module. Ten in total for this module, and only the last address from which it gave the right code still can.
- **New modules.** Three at once, then one every 20 s, and 200 kept at most. A known module is never slowed down.
- **Rights.** A module publishes only on its own topics, never on `cmd`, and subscribes only to its own `cmd`. Only the server sends commands. A module message has 2048 bytes at most.

### What the pages can ask

The pages receive everything through an event stream (`GET /flux`) and make requests with `POST`, in JSON. Paths and field names are in French, as in the code.

| Request | Body | Answer |
|---|---|---|
| `POST /ordre` | `id`, `ordre` (the command) | `{"id":"<number>"}`. The answer of the module comes through the stream. |
| `POST /module/nom` | `id`, `nom` (name, 32 characters at most) | `{"nom":"Gare"}`. Empty: the original name. |
| `POST /module/wifi` | `id`, `ssid`, `pass`, `code` | `{"id":"<number>"}` |
| `POST /oublier` | `id`, `code` | `{"enLigne":true,"id":"<number>"}` |
| `POST /module/retirer` | `id` | `{"retire":"MC-ST-A1B2C3"}`. Module that is off only, no code. Nothing is erased in the module. |
| `POST /maj` | `id` | `{"id":"<number>"}`. The address and the fingerprint come from the server, which picks the program from the `hw` of the module: `/firmware.bin` for a bare ESP32, `/firmware-v1.0r2.bin` for the v1.0 board. |
| `GET /module/connus` | | `{"max":200,"modules":[{"id":"MC-ST-A1B2C3","nom":"","enLigne":false}]}` |
| `GET /infos` | | The addresses of the server, the MQTT port and the program on offer for bare ESP32s. |

`/ordre` accepts `stop`, `release_stop`, `reset_sequence`, `get_state`, `set_position`, `set_config`, and `sim_pass` on a bare ESP32. The server rebuilds the command with the known fields only and chooses its number. It accepts five commands per second and per module, one of them a change of settings. **`stop` is never slowed down.**

A refusal is an HTTP code and a word: `{"erreur": "hors_ligne"}`.

| Code | `erreur` | Meaning |
|---|---|---|
| 400 | `json`, `identifiant`, `ordre`, `valeur`, `nom`, `code`, `adresse` | The request is malformed or the command is not allowed. |
| 403 | `origine`, `local`, `code`, `simulation` | Another site, another computer, wrong code, or simulation on a module that is not a bare ESP32. |
| 404 | `inconnu`, `programme`, `introuvable` | Unknown module, no program for this board, unknown page. |
| 405, 413, 415, 421 | `methode`, `taille`, `type`, `hote` | Wrong method, body of more than 2048 bytes, something other than JSON, unexpected server name. |
| 409 | `hors_ligne`, `en_ligne` | The module is absent, or on the contrary connected. |
| 429 | `debit`, `bloque` | Too many requests, or too many wrong codes. |
| 500, 503 | `interne`, `sature` | Server error, or too many pages open. |

## Limits

This protocol is made for a home network.

- **Nothing is encrypted.** The pairing code, and the Wi-Fi password during a `set_wifi` or a Bluetooth setup, travel in clear.
- **The first visit is taken at its word.** Whoever shows up before the real module, with its identifier, takes its place until it is removed from the server.
- **There are no accounts.** Whoever opens the pages on the server computer commands every module.
- **An update is not signed.** The fingerprint protects against a damaged file, not against a malicious one.
- **The setup Wi-Fi is open.** Within range, anyone can choose the network of a module that has none.
- **The code has eight digits.** At ten attempts every 5 minutes, trying them all would take about 95 years. Before version `1.0.0-dev.12`, the last four were visible in the Bluetooth name: the code of a module set up with an older version has to be changed, by erasing its whole memory over the cable, then removing it from the server.
- **The direction of the train is measured, not used.** A sequence does not refuse a pass in the wrong direction.
- **Two passes of the same train** more than `clearMs` apart count as two trains.
- **A bare ESP32 simulates the move**: 1.2 s, always successful. It says nothing about a real actuator.
- **The thresholds of the v1.0 board come from a simulation.** Currents, durations and voltages are to be checked on the board, with the first tests of the program.
- **The pages do not show what is specific to the v1.0 board.** The module publishes its cells, its charge and its thresholds; neither the station nor the bench page displays them. For a refusal such as `source_weak` or `battery_low`, the station gives a general message, and the bench page the raw word. The rest is read on `http://localhost:8080/flux`, which gives every message as is.

What was tested, and what is still to be tested on the board:

<a href="tests.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/essais-dark.svg"><img src="img/boutons/essais.svg" alt="What is tested" height="40"></picture></a>&nbsp; <a href="board-tests-v1.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/essais-carte-dark.svg"><img src="img/boutons/essais-carte.svg" alt="First tests on the board" height="40"></picture></a>

<a href="../../README.en.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/projet-dark.svg"><img src="img/boutons/projet.svg" alt="Project page" height="40"></picture></a>&nbsp; <a href="#the-microcoaster-protocol"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/haut-dark.svg"><img src="img/boutons/haut.svg" alt="Back to top" height="40"></picture></a>
