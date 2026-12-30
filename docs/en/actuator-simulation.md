# The simulated actuator, and the thresholds it gives

<a href="../../README.en.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/projet-dark.svg"><img src="img/boutons/projet.svg" alt="Project page" height="40"></picture></a>&nbsp; <a href="../verin-simulation.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/francais-dark.svg"><img src="img/boutons/francais.svg" alt="Français" height="40"></picture></a>&nbsp; <a href="actuator-simulation.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/english-actif-dark.svg"><img src="img/boutons/english-actif.svg" alt="English" height="40"></picture></a>

> [!IMPORTANT]
> Everything below is **simulated** or read from seller data sheets. Nothing was measured on a real actuator, and the v1.0 board has never been built.

The actuator of the project: 6 V, 30 mm stroke, 30 mm/s, two wires, internal limit switches. This model is sold under many brands. The board program only sees it through its **current**: there is no position sensor. So it was necessary to know what currents to expect, and with what margin.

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
| Supply | | USB from 4.55 to 5.1 V, cells from 7.0 to 8.4 V | Below 4.2 to 4.5 V the bridge cuts off; below 7.0 V the program refuses to move |

The model (`test/pc/verin.h`) computes the motor every 2.5 microseconds. It contains:

- the motor: resistance, inductance, voltage produced by rotation, inertia, friction at rest and when running;
- the limit switches that open the circuit, their diode, and the small move back before they close again;
- the DRV8876 bridge: switching at 20 kHz, braking between pulses, current limit at 1.095 A;
- the reading: 2.2 V per ampere, error of the bridge (5% and 7.5 mA, from its data sheet), filter of the board, then the ESP32 with its noise, its error of 3% and 15 mV, and its blind zone.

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

### Figures, over 1,875 actuators drawn at random

| | Smallest | 5% | Middle | 95% | Largest |
|---|---|---|---|---|---|
| Starting pulse | 209 mA | 318 mA | 631 mA | 981 mA | 1,083 mA |
| Peak during the stroke | 67 mA | 160 mA | 354 mA | 648 mA | 911 mA |
| The same, as a share of the pulse | 19% | 34% | 59% | 84% | 100% |
| Travel current | 50 mA | 73 mA | 186 mA | 384 mA | 566 mA |
| Length of the stroke | 0.86 s | 1.07 s | 1.51 s | 2.22 s | 3.45 s |

Shape of a stroke, average actuator on full cells: an 8 ms pulse around 740 mA; a gradual rise of 150 ms with a peak near 270 mA; a plateau near 140 mA; a drop to zero near 1.2 s; then 0.1 s of checking.

For 27 actuators out of 1,875, the travel current is too small to be measured. The program then checks several times on the way: the stroke advances with short stops, but the arrival stays right.

A table stuck from the start is cut off in 0.58 to 0.63 s.

## The starting thresholds

They serve for an unknown actuator, before self-tuning. They hold for the whole family.

| Setting | Value | Reason |
|---|---|---|
| `riseMa` | 80 mA | A pulse above it: current flows. The weakest simulated gives 209 mA (margin × 2.6); a cut wire reads 35 mA, the floor |
| `endMa` | 50 mA | Below it: may have arrived. 15 mA above the floor. Being wrong only costs one check |
| `stallPct` | 80% | Share of the starting pulse above which the motor is stalled |
| `stallMs` | 500 ms | The starting peak can exceed 80%, but only for a few tens of thousandths of a second |
| `minTravelMs` | 250 ms | Less than a third of the fastest simulated stroke (0.86 s) |
| `maxRunMs` | 8,000 ms | More than twice the slowest (3.45 s) |

## Self-tuning

At the first start-up, then on request (`tune_actuator`), the program goes left, makes two round trips and comes back to the side the table started from. It waits 3 seconds between two moves, because these actuators cannot stand continuous duty. The whole lasts about half a minute.

It refuses, with a clear reason, and goes back to the starting values if:

| Reason | Condition |
|---|---|
| `current_range` | Starting pulse below 180 mA or above 1,200 mA |
| `overload` | Travel takes more than 65% of the stalled motor current: the table is straining |
| `duration_range` | Stroke of less than 0.35 s or more than 6 s |
| `unsteady` | Two strokes in the same direction differ by more than 25%, or the two directions by more than 80% |
| `source_changed` | USB plugged in or out during the measurements |
| `stalled`, `timeout`, `too_fast` | One of the moves failed |

Otherwise it sets:

| Setting | Calculation | Values obtained in simulation |
|---|---|---|
| `riseMa` | A quarter of the weakest pulse | 80 to 250 mA |
| `endMa` | Half of the travel current | 50 to 100 mA |
| `stallPct` | Halfway between "moving" and "stalled" | 70 to 81% |
| `minTravelMs` | Half of the shortest stroke; 30% if measured on USB, because the actuator goes faster on the cells | 0.3 to 1.1 s |
| `maxRunMs` | Three times the longest, plus 0.5 s | 3.2 to 8 s |

Its main benefit: a limit switch that cuts at 30% of the travel goes unnoticed with the starting values. After tuning, it is reported (`too_fast`).

## What is proven, on this model

`test/pc/test_tolerances` and `test/pc/test_reglage`, always with the same draws:

- **250 actuators**: arrival recognised, no false stall at the start, table stuck at the start or in the middle, failed limit switch, actuator unplugged, wire cut at 10% and at 95% of the stroke. No error in the promised range.
- **72 tuned actuators**, then tried in three other conditions (hot, cold, USB, cells): 615 moves, no error.

## The limits

- **Overloaded actuator.** If it needs more than 70% of its force to break away, it may be declared stalled, often rightly: it does not start. 6% of the draws are in this case and are counted apart, not as successes.
- **Wire that comes off after the arrival**: seen only at the next move.
- **Limit switch that cuts slightly too early** (beyond about half of the stroke): not seen.
- **An actuator without internal diodes** could not leave an end stop. It would be declared unplugged. All the data sheets read mention internal limit switches; only one mentions the diodes.
- **An actuator with internal limit switches is assumed.** A model without them would strain at the end stop: the move would end in `stalled`.

## Comparing with your actuator

Note `startMa`, `peakMa`, `meanMa` and `runMs` in the `move_report` events, and compare them with the table of figures. If they fall outside the range tried, the simulation does not describe your actuator: the results on this page no longer apply to it. The values of the model are in `VerinType` and `tirage()`, file `test/pc/verin.h`.

<a href="board-tests-v1.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/essais-carte-dark.svg"><img src="img/boutons/essais-carte.svg" alt="First tests on the board" height="40"></picture></a>

<a href="../../README.en.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/projet-dark.svg"><img src="img/boutons/projet.svg" alt="Project page" height="40"></picture></a>&nbsp; <a href="#the-simulated-actuator-and-the-thresholds-it-gives"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/haut-dark.svg"><img src="img/boutons/haut.svg" alt="Back to top" height="40"></picture></a>
