# The Switch Track v1.0 board

Everything needed to understand, order, check or modify the track switch control board: 100 × 60 mm, 4 layers, 189 parts.

*En français : [le guide du dossier](../README.md).*

> [!IMPORTANT]
> **This board has never been manufactured.** Its schematic and layout are checked by software and reviewed, not tested. All values in this folder are design values.

## What this folder contains

| To | File | Contents |
|---|---|---|
| **Build and use** | [Manual_SwitchTrack_v1.0_EN.pdf](../manuel/Manual_SwitchTrack_v1.0_EN.pdf) | The manual: mount, wire, program, commission, operate, troubleshoot. |
| **Understand** | [Schematic_SwitchTrack_v1.0_EN.pdf](../schema/Schematic_SwitchTrack_v1.0_EN.pdf) | The completed schematic, 9 A3 sheets: schematic, power, pinout, connectors, charging, test points, parts. |
| | [RAPPORT_SwitchTrack_v1.0.md](../RAPPORT_SwitchTrack_v1.0.md) | The design report, in French: every choice, every fault found and how it was fixed. |
| | [vue3d/](../vue3d/) | The board in 3D, to download and open in a browser. |
| **Manufacture** | [fabrication/](../fabrication/) | The files to send to the manufacturer, detailed below. |
| **Check** | [TEST_SHEET_SwitchTrack_v1.0.md](TEST_SHEET_SwitchTrack_v1.0.md) | Commissioning a new board, step by step. [To print](../manuel/Commissioning_sheet_SwitchTrack_v1.0_EN.pdf). |
| | [tests/](../tests/) | The test program, to load during commissioning. |
| **Modify** | [easyeda/](../easyeda/) | The EasyEDA Pro project of the Switch Track: schematic and layout. |
| | [manuel/source/](../manuel/source/) | The sources of the manual and the sheet. [How to rebuild them](../manuel/README.md), in French. |

## Having the board made

The files are ready for JLCPCB.

| File in `fabrication/` | What it contains |
|---|---|
| `Gerber_SwitchTrack_v1.0.zip` | The printed circuit: layers and drills. |
| `BOM_SwitchTrack_v1.0.csv` | The list of the 189 parts, 87 part numbers, with their LCSC codes. |
| `CPL_SwitchTrack_v1.0.csv` | The position and orientation of each part. |
| `PCB_SwitchTrack_v1.0.pdf` | The placement and drill drawings, and the parts list. Neither pin 1 nor polarities. |
| `Netlist_SwitchTrack_v1.0.net` | The list of connections, for checking. |

1. Upload the Gerber file and choose: **4 layers**, 1.6 mm, **ENIG** finish. **Any solder-mask colour.**
2. Ask for **"Standard" assembly, on both sides**. "Economic" assembly does not fit the ESP32.
3. Upload the parts list (BOM), then the placement file (CPL).
4. Set **"Confirm Parts Placement" to Yes**, without automatic approval.
5. Add these two remarks:

   ```
   Solder mask bridge is required.
   ESP32 antenna overhangs the board edge on purpose.
   ```

6. Before paying, check the orientation of the parts on the placement image, with the table in section 4.2 of the [manual](../manuel/Manual_SwitchTrack_v1.0_EN.pdf) and the [list in the report](../RAPPORT_SwitchTrack_v1.0.md#6-contrôles-avant-de-payer-chez-jlcpcb) (in French).

The thinnest mask bridge on the board is 0.149 mm. JLCPCB asks for at least 0.13 mm in black and white, 0.10 mm in the other colours: the first remark asks them to keep these bridges. The second keeps the antenna, which overhangs by 6 mm, from being taken for a mistake.

A shorter way: open the project in EasyEDA Pro and order the PCB and its assembly from JLCPCB there. The editor sends these three files itself.

Quote of 27 December 2026 for 5 green circuits, 2 of them assembled: €283.02 without shipping. Prices and stock change.

Plan for two 18650 cells of the same model, **without built-in protection**.

## Before using it

- **Follow the test sheet at the first power-up.** It starts without cells or actuator. Never connect the `B+`, `MID` and `B-` points together: they are wired to the cells with no fuse.
- **Charging is locked by default.** The board only charges its cells if a program allows it through two signals at once, IO17 and IO2.
- **Two programs are made for this board, one after the other.**
  1. The [test program](../tests/), for the first power-up. It checks the board part by part, does nothing by itself, and does not supervise charging over time.
  2. The real program, `carte-v1`, once the whole sheet has passed. It drives the actuator, watches the cells and manages charging. It is built at the root of the repository: `python -m platformio run -e carte-v1 -t upload`. **First switch the board off, remove the cells and disconnect the actuator**: this program moves the table by itself, 15 s after power-up at the earliest, until the actuator has been tuned. It has only run on a PC, against a simulated board: follow its [first tests](../../docs/en/board-tests-v1.md).

> [!CAUTION]
> **Never put the bare ESP32 program (`-e devkit`) on this board.** It would announce moves the actuator does not make, and would not watch the cells. Over the network, `carte-v1` refuses it; over the cable, nothing stops it.

## Licence

This folder is open hardware, under the **CERN-OHL-S v2** licence: [LICENSE](../LICENSE). It only covers `hardware/`. The rest of the repository follows the [LICENCE](../../LICENCE) file at the root. The MicroCoaster name and logo are not covered.
