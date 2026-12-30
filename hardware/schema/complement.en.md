---
classe: schema
---
!html
<section class="feuille"><div class="garde"><div>
<img class="logo" src="{{logo-noir}}" alt="MicroCoaster">
!fin

# Switch Track v1.0 {#garde nu}

!html
<p class="sous">Electrical schematic of the control board</p>
!fin

| | |
|---|---|
| Board | 100 × 60 mm, 4 layers, 1.6 mm |
| Contents | 189 parts, 87 part numbers, 113 nets |
| Revision | v1.0, before first manufacture |
| Date | 29 December 2026 |
| Tool | EasyEDA Pro, project in [hardware/easyeda](hardware/easyeda/MicroCoaster-SwitchTrack.eprj2) |
| Licence | CERN-OHL-S v2 |

| Sheet | Contents |
|---|---|
| 2 | [Schematic: control, power, actuator](#feuille-2) |
| 3 | [Schematic: cells, charger, detectors](#feuille-3) |
| 4 | [Power path and design values](#feuille-4) |
| 5 | [ESP32 pinout](#feuille-5) |
| 6 | [Connectors, LEDs and buttons](#feuille-6) |
| 7 | [Charging and protections](#feuille-7) |
| 8 | [Test points](#feuille-8) |
| 9 | [Parts, layers and revisions](#feuille-9) |

All values are design values, taken from the schematic and the datasheets. None is a measurement: the board has never been manufactured. The two schematic pages keep the texts of the EasyEDA project, partly in French.

!html
</div>
!fin

!figure fig-carte | docs/img/3d/carte-dessus.jpg | The top of the v1.0 board, in its 3D model: connectors at the top, ESP32 on the left, LEDs and buttons at the bottom.

!html
</div>
{{cartouche Cover}}
</section>
<section class="feuille nue">
!fin

# Schematic: control, power, actuator {#feuille-2 nu}

!html
{{cartouche-schema Schematic: control, power, actuator}}
</section>
<section class="feuille nue">
!fin

# Schematic: cells, charger, detectors {#feuille-3 nu}

!html
{{cartouche-schema Schematic: cells, charger, detectors}}
</section>
<section class="feuille">
!fin

# Power path and design values {#feuille-4 nu}

!html
<div class="colonnes c32"><div>
!fin

!figure fig-energie | docs/img/schemas/energie.svg | The power path. USB takes priority. In green, the charge: the charger only runs when the ESP32 gives both permissions, `IO17` and `IO2` (dashed). Six of the seven LEDs run on the 3.3 V; `CHARGE` is powered by the charger. Current limits are calculated values.

!html
<div class="colonnes c2"><div>
!fin

## Actuator

!tableau valeurs-verin

!html
</div><div>
!fin

## Inputs

!tableau valeurs-entrees

!html
</div></div></div><div>
!fin

## Power

!tableau valeurs-alimentation

!html
</div></div>
{{cartouche Power path and design values}}
</section>
<section class="feuille">
!fin

# ESP32 pinout {#feuille-5 nu}

!html
<div class="colonnes c2"><div>
!fin

!figure fig-brochage | docs/img/schemas/brochage.svg | The 39 pads of the ESP32 (`U1`), seen from above, antenna at the top. The arrow gives the signal direction; a diamond marks the pins read at start-up, a circle the input-only ones. `NC`: not connected. Pad 39, dotted, is under the module.

- ◆: pin read by the ESP32 at power-up.
- IO34, IO35, IO36 and IO39 have no internal resistor: everything is on the board.
- IO6 to IO11 serve the module's memory and are not brought out.
- Two programs follow this pinout: the test program and the `carte-v1` firmware. The `devkit` firmware targets a bare ESP32: **do not put it on this board**.

!html
</div><div>
!fin

!tableau broches

!html
</div></div>
{{cartouche ESP32 pinout}}
</section>
<section class="feuille">
!fin

# Connectors, LEDs and buttons {#feuille-6 nu}

!html
<div class="colonnes c2"><div>
!fin

!figure fig-ports | docs/img/schemas/ports.svg | The five connectors, pin by pin, in the order they sit on the board; voltages and currents are calculated, and `OUT1` and `OUT2` are not printed on the circuit. The `BUTTONS` wires are grey because their colour is up to you.

!tableau connecteurs

!html
</div><div>
!fin

## Buttons

!tableau commandes

## LEDs

!tableau voyants

`POWER` and `CHARGE` do not depend on any program. The other five are lit by the ESP32, at 0; the table gives what they show with the `carte-v1` firmware.

!html
</div></div>
{{cartouche Connectors, LEDs and buttons}}
</section>
<section class="feuille">
!fin

# Charging and protections {#feuille-7 nu}

!html
<div class="colonnes c2"><div>
!fin

!figure fig-charge | docs/img/schemas/charge.svg | How a charge runs, cell by cell. Each time USB is plugged in, the program tries each permission alone, then charges if each cell is at 3.00 V or more. While charging, `IO2` drops for 1.2 s at each reading at rest. Charging stops at 4.20 V and resumes below 4.15 V. A dot marks a reading that decides. Calculated sequence; in the upper part, the time axis is not to scale and the number of readings is symbolic.

## The two permissions

| IO17 | IO2 | Charging | Expected `CHARGE` LED |
|---|---|---|---|
| 0 | 0 | locked | off or blinking, never steady |
| 1 | 0 | suspended | blinking |
| 0 | 1 | locked, charger stopped | off |
| 1 | 1 | allowed | steady while charging |

!html
</div><div>
!fin

## Charging

!tableau valeurs-charge

## Protections

!tableau protections

!html
</div></div>
{{cartouche Charging and protections}}
</section>
<section class="feuille">
!fin

# Test points {#feuille-8 nu}

!html
<div class="colonnes c32"><div>
!fin

!figure fig-points | docs/img/schemas/points-de-test.svg | The ten test points, where they are on the board seen from above, with the expected reading. In solid red, the three points wired to the cells with no fuse.

!html
</div><div>
!fin

!tableau points-liaisons

Positions in millimetres, from the bottom left corner of the board seen from above. Round pads, 1.3 mm.

> [!CAUTION]
> `B+`, `MID` and `B-` are wired to the cells **with no fuse at all**. Never connect them together.

!html
</div></div>
{{cartouche Test points}}
</section>
<section class="feuille">
!fin

# Parts, layers and revisions {#feuille-9 nu}

!html
<div class="colonnes c23"><div>
!fin

!figure fig-couches | docs/img/schemas/couches.svg | The board opened up, with its levels in their real order: components, solder mask, four copper layers drawn from the Gerber files, holders and cells. The gaps are enlarged; the circuit board is only 1.6 mm thick.

!html
</div><div>
!fin

## Parts by function

!tableau fonctions

## Revisions

!tableau revisions

!html
</div></div>
{{cartouche Parts, layers and revisions}}
</section>
!fin
