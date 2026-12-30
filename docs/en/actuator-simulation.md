# The simulated actuator, and the thresholds it gives

<a href="../../README.en.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/projet-dark.svg"><img src="img/boutons/projet.svg" alt="Project page" height="40"></picture></a>&nbsp; <a href="../verin-simulation.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/francais-dark.svg"><img src="img/boutons/francais.svg" alt="Français" height="40"></picture></a>&nbsp; <a href="actuator-simulation.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/english-actif-dark.svg"><img src="img/boutons/english-actif.svg" alt="English" height="40"></picture></a>

> [!IMPORTANT]
> Everything below is **simulated** or read from seller data sheets. Nothing was measured on a real actuator, and the v1.0 board has never been built.

The actuator of the project: 6 V, 30 mm stroke, 30 mm/s, two wires, internal limit switches. This model is sold under many brands. The board program follows it through its **current**; the two position sensors are optional and only confirm the arrival. So it was necessary to know what currents to expect, and with what margin.

## What the data sheets say

| Actuator | Speed | Force | No-load current | Stall current |
|---|---|---|---|---|
| CaryMart 30 mm, 6 V, the closest to the intended actuator | 30 ± 5 mm/s | 32 N | 0.04 to 0.08 A | not given (0.4 to 0.6 A at full load) |
| Maiqi LA-M (12 V table) | 30 mm/s | 30 N, stalled beyond 40 N | not given | not given |
| Actuonix L12, 6 V, 50:1 | 25 mm/s | 22 N | not given | 0.46 A |
| Hitec HLS12, 6 V, 100:1 | 13 mm/s | | 0.10 A | 0.50 A |
| Precision Microdrives LA12, 6 V, 30 mm | 20.7 mm/s | 8 N | 0.22 A | 1.1 A |
| N20 motors alone (Pololu), 6 V | | | 0.04 to 0.15 A (± 50%) | 0.36 to 1.6 A |

The seller data sheets, in the order of the table:

<a href="https://www.carymart.com/30mm-6v-12v-24v-micro-electric-linear-actuator-max-thrust-42-lbs-188n-19kgs-p-2492.html"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/vendeur-carymart-dark.svg"><img src="img/boutons/vendeur-carymart.svg" alt="CaryMart" height="40"></picture></a>&nbsp; <a href="https://maiqiactuator.en.made-in-china.com/product/OXLJMoeyLhYg/China-6V-DC-Micro-Linear-Actuator-Motor.html"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/vendeur-maiqi-dark.svg"><img src="img/boutons/vendeur-maiqi.svg" alt="Maiqi" height="40"></picture></a>&nbsp; <a href="https://s3.amazonaws.com/actuonix/Actuonix+L12+Datasheet.pdf"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/vendeur-actuonix-dark.svg"><img src="img/boutons/vendeur-actuonix.svg" alt="Actuonix" height="40"></picture></a>&nbsp; <a href="https://hitecrcd.com/products/servos/linear-series/hls12-30100-6v-1001-gear-ratio-30mm-stroke-5mm-lead-linear-servo-6v/product"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/vendeur-hitec-dark.svg"><img src="img/boutons/vendeur-hitec.svg" alt="Hitec" height="40"></picture></a>&nbsp; <a href="https://precisionmicrodrives.com/products/6323c77a-c464-4619-bd13-d6d8033f3280/LA12-V06-S030-G010-linear-actuator-6v-30mm-stroke-8n"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/vendeur-precision-dark.svg"><img src="img/boutons/vendeur-precision.svg" alt="Precision Microdrives" height="40"></picture></a>&nbsp; <a href="https://www.pololu.com/file/0J1487/pololu-micro-metal-gearmotors.pdf"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/vendeur-pololu-dark.svg"><img src="img/boutons/vendeur-pololu.svg" alt="Pololu" height="40"></picture></a>

The same CaryMart actuator exists from 5 mm/s (188 N) to 150 mm/s (6 N): only the gearbox changes. The Actuonix data sheet confirms the internal diodes, which let the actuator leave again when a limit switch is open. Several sellers limit the duty cycle to 10 or 25% of the time.

What the data sheets do **not** give for this precise model: the stall current, the inertia, the friction at start. They are therefore taken wide.

## The values kept

| Quantity (6 V, 20 °C) | Average actuator | Range tried | Why |
|---|---|---|---|
| Stall current | 1.1 A | 0.45 to 1.6 A | From the weakest to the strongest of the N20 motors above. In the middle: ± 45 to 60% |
| No-load current | 60 mA | 4 to 13% of the stall current, that is 18 to 208 mA | Middle of the CaryMart data sheet; the range covers all the others |
| No-load speed | 30 mm/s | 22 to 38 mm/s | ± 25% |
| Force, motor stalled | 40 N | 24 to 56 N | ± 40% |
| Spin-up time | 10 ms | 4 to 30 ms | Assumption: inertia is never given |
| Inductance | 0.8 mH | 0.3 to 2 mH | 0.6 mH at Precision Microdrives |
| Motor resistance | × 1 | × 0.94 (around 5 °C) to × 1.25 (hot motor) | Copper varies by 0.39% per degree |
| Internal friction | × 1 | × 0.8 (hot) to × 2 (cold) | Assumption: grease hardens in the cold |
| Effort to break away | × 1.4 | × 1.1 to × 2 | Assumption |
| Effort asked by the table | 3 N | 0 to 8 N | Assumption: plastic slides |
| Limit switch diode | 0.7 V | 0.4 to 1.1 V | Common diodes |
| Supply | Cells | Cells from 7.0 to 8.4 V, USB from 4.55 to 5.1 V announcing 0.5, 1.5 or 3 A | Below 7.0 V, the program does without the cells |
| Average voltage at the actuator | 6 V | 6 V with cells; without cells, 5 V (3 A port) or 4 V (1.5 A) | The table of the program (`src/supply.h`) |

The model (`test/pc/verin.h`) computes the motor every 2.5 microseconds. It contains:

- the motor: resistance, inductance, voltage produced by rotation, inertia, friction at rest and when running;
- the limit switches that open the circuit, their diode, and the small move back before they close again;
- the DRV8876 bridge: switching at 20 kHz, braking between pulses, current limit at 1.095 A;
- the reading: 2.2 V per ampere, error of the bridge (5% and 7.5 mA, from its data sheet), filter of the board, then the ESP32 with its noise, its error of 3% and 15 mV, and its blind zone.

Around the actuator, `test/pc/simulation.h` computes the rest of the board:

- **the BUS**, the voltage that feeds the actuator: 6.2 to 6.6 V on USB without cells, otherwise that of the cells. Each port has its own power; the cells add what is missing, and without them the BUS collapses if the actuator asks for too much;
- **the position sensors**: closed at the end stop, with their bounces, and the failures given to them (always open, always closed);
- **the charge**, the cell supervisor and the stop at 8.0 V when the cells are warm.

<a href="https://www.ti.com/lit/ds/symlink/drv8876.pdf"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/notice-pont-dark.svg"><img src="img/boutons/notice-pont.svg" alt="DRV8876 data sheet" height="40"></picture></a>

It is the **real** driver code (`src/actuator.cpp`, `src/power.cpp`, `src/tuner.cpp`) that runs against this model.

## What the simulation showed

**The old thresholds did not fit.** The program expected more than 150 mA to believe the actuator was connected, and less than 100 mA to believe it had arrived. With no load, this actuator draws 40 to 80 mA: it would have been declared unplugged. The stall threshold, 950 mA, would never have been reached by a 0.5 A motor.

**The ESP32 is blind to small currents.** On its wide measuring range, it sees nothing below 142 mV, that is 65 mA (value from the Espressif calibration code). The current is therefore read first on a finer range, whose floor is 35 mA (`src/current_sense.h`).

**A zero current does not prove an arrival.** A cut wire gives exactly the same thing. So the program asks the question differently, at the start and at each arrival: two pulses of 8 thousandths of a second, motor stopped.

| Towards the target | The other way | Conclusion |
|---|---|---|
| current | | not at the end stop: the stroke starts, or goes on |
| nothing | current (through the diode) | at the right end stop: **arrived** |
| nothing | nothing | actuator unplugged, or **wire cut on the way** |

A wire cut in the middle of a stroke is therefore no longer announced as "arrived", wherever it happens. During these pulses, the table moves back by 0.11 mm at most in the simulation.

**The first pulse also measures the current of the stalled motor**, with the voltage and temperature of the moment. A stall is judged in proportion to this measurement, and no longer by a fixed number.

### Figures, over 1,949 actuators drawn at random

With cells, so 6 V on average at the actuator.

| | Smallest | 5% | Middle | 95% | Largest |
|---|---|---|---|---|---|
| Starting pulse | 261 mA | 358 mA | 700 mA | 1,017 mA | 1,086 mA |
| Peak during the stroke | 67 mA | 160 mA | 361 mA | 666 mA | 965 mA |
| The same, as a share of the pulse | 18% | 32% | 54% | 79% | 96% |
| Travel current | 50 mA | 74 mA | 192 mA | 397 mA | 584 mA |
| Length of the stroke | 0.86 s | 1.03 s | 1.35 s | 1.89 s | 2.40 s |

Shape of a stroke, average actuator on full cells: an 8 ms pulse around 740 mA; a gradual rise of 150 ms with a peak near 270 mA; a plateau near 140 mA; a drop to zero near 1.2 s; then 0.1 s of checking.

**Without cells**, the same actuator is slower and has less force. The same 2,000 draws:

| | With cells, 6 V | USB 3 A, 5 V | USB 1.5 A, 4 V |
|---|---|---|---|
| Starting pulse, smallest | 261 mA | 209 mA | 150 mA |
| Length of the stroke, middle | 1.35 s | 1.71 s | 2.23 s |
| Length of the stroke, longest | 2.40 s | 3.32 s | 5.12 s |
| Actuators too loaded to start for certain | 1.7% | 7% | **22%** |

On a 1.5 A port without cells, about one simulated actuator in five therefore lacks a margin of force. If it does not start, it is stopped and reported (`stalled`), but the table stays where it is. Among the 1,556 others, 7 were also stopped at the start, wrongly.

**The board does not switch off.** 480 moves without cells, on 1.5 and 3 A ports (USB at 4.75 V or more), actuator free or blocked: the BUS always stays at least 1.1 V above USB, when 0.25 V is enough for the charger. At 6 V on a 1.5 A port, it would collapse: this is the reason for the limit.

For 18 actuators out of 1,949, the travel current is too small to be measured. The program then checks several times on the way: the stroke advances with short stops, but the arrival stays right.

A table stuck from the start is cut off in 0.59 to 0.66 s.

## The starting thresholds

They serve for an unknown actuator, before self-tuning. They hold for the whole family.

| Setting | Value | Reason |
|---|---|---|
| `riseMa` | 80 mA | A pulse above it: current flows. The weakest simulated gives 150 mA (at 4 V, margin × 1.9); a cut wire reads 35 mA, the floor |
| `endMa` | 50 mA | Below it: may have arrived. 15 mA above the floor. Being wrong only costs one check |
| `stallPct` | 80% | Share of the starting pulse above which the motor is stalled |
| `stallMs` | 500 ms | The starting peak can exceed 80%, but only for a few tens of thousandths of a second |
| `minTravelMs` | 250 ms | Less than a third of the fastest simulated stroke (0.86 s) |
| `maxRunMs` | 8,000 ms | One and a half times the slowest (5.12 s, at 4 V) |

## Self-tuning

At the first start-up, then on request (`tune_actuator`), the program goes left, makes two round trips and comes back to the side the table started from. It waits 3 seconds between two moves, because these actuators cannot stand continuous duty. The whole lasts about half a minute.

It refuses, with a clear reason, and goes back to the starting values if:

| Reason | Condition |
|---|---|
| `current_range` | Starting pulse below 180 mA or above 1,200 mA |
| `overload` | Travel takes more than 65% of the stalled motor current: the table is straining |
| `duration_range` | Stroke of less than 0.35 s or more than 6 s |
| `unsteady` | Two strokes in the same direction differ by more than 25%, or the two directions by more than 80% |
| `source_changed` | The average voltage allowed changed during the measurements, or the BUS dropped |
| `stalled`, `timeout`, `too_fast` | One of the moves failed |

Otherwise it sets:

| Setting | Calculation | Values obtained in simulation |
|---|---|---|
| `riseMa` | A quarter of the weakest pulse | 80 to 250 mA |
| `endMa` | Half of the travel current | 50 to 100 mA |
| `stallPct` | Halfway between "moving" and "stalled" | 70 to 74% |
| `minTravelMs` | Half of the shortest stroke at 6 V; less if measured at 4 or 5 V, because the actuator will go faster at 6 V | 0.5 to 1.1 s |
| `maxRunMs` | Three times the longest, plus 0.5 s | 3.4 to 7.1 s |

Its main benefit: a limit switch that cuts at 30% of the travel goes unnoticed with the starting values. After tuning, it is reported (`too_fast`).

An actuator tuned at 4 or 5 V keeps these thresholds with cells. Tuning it again once the cells are fitted tightens them.

## What is proven, on this model

`test/pc/test_tolerances`, `test_reglage`, `test_source` and `test_position`, always with the same draws:

- **250 actuators, with cells**: arrival recognised, no false stall at the start, table stuck at the start or in the middle, failed limit switch, actuator unplugged, wire cut at 10% and at 95% of the stroke. No error in the promised range.
- **76 tuned actuators**, then tried in three other conditions (hot, cold, USB, cells): 678 moves, no error.
- **Without cells**: the 480 moves above, 74 of them with an overloaded actuator, counted apart.
- **The position sensors**: arrival confirmed, missing contact, swapped contacts, both closed, table pushed by hand, bounces.

## The limits

- **Overloaded actuator.** If it needs more than 70% of its force to break away, it may be declared stalled, often rightly: it does not start. Less than 2% of the draws with cells are in this case, but 22% on a 1.5 A port without cells. They are counted apart, not as successes.
- **Wire that comes off after the arrival**: seen only at the next move.
- **Limit switch that cuts slightly too early** (beyond about half of the stroke): not seen from the current. Position sensors see it.
- **An actuator without internal diodes** could not leave an end stop. It would be declared unplugged. All the data sheets read mention internal limit switches; only one mentions the diodes.
- **An actuator with internal limit switches is assumed.** A model without them would strain at the end stop: the move would end in `stalled`.

## Comparing with your actuator

Note `startMa`, `peakMa`, `meanMa` and `runMs` in the `move_report` events whose `limit_mv` is 6000, and compare them with the table of figures. If they fall outside the range tried, the simulation does not describe your actuator: the results on this page no longer apply to it. The values of the model are in `VerinType` and `tirage()`, file `test/pc/verin.h`.

<a href="board-tests-v1.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/essais-carte-dark.svg"><img src="img/boutons/essais-carte.svg" alt="First tests on the board" height="40"></picture></a>

<a href="../../README.en.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/projet-dark.svg"><img src="img/boutons/projet.svg" alt="Project page" height="40"></picture></a>&nbsp; <a href="#the-simulated-actuator-and-the-thresholds-it-gives"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/haut-dark.svg"><img src="img/boutons/haut.svg" alt="Back to top" height="40"></picture></a>
