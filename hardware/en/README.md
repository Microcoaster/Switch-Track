# The Switch Track v1.0 board

<a href="../../README.en.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/en/img/boutons/projet-dark.svg"><img src="../../docs/en/img/boutons/projet.svg" alt="Project page" height="44"></picture></a> <a href="../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/en/img/boutons/francais-dark.svg"><img src="../../docs/en/img/boutons/francais.svg" alt="Français" height="44"></picture></a> <a href="README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/en/img/boutons/english-actif-dark.svg"><img src="../../docs/en/img/boutons/english-actif.svg" alt="English" height="44"></picture></a>

Everything needed to understand, order, check or modify the track switch control board: 100 × 60 mm, 4 layers, 189 parts.

> [!IMPORTANT]
> **This board has never been manufactured.** Its schematic and layout are checked by software and reviewed, not tested. All values in this folder are design values.

## What this folder contains

| To | File | Contents |
|---|---|---|
| **Build and use** | <a href="../manuel/Manual_SwitchTrack_v1.0_EN.pdf"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/en/img/boutons/manuel-dark.svg"><img src="../../docs/en/img/boutons/manuel.svg" alt="Manual (PDF)" height="44"></picture></a> | The manual: mount, wire, program, commission, operate, troubleshoot. |
| **Understand** | <a href="../schema/Schematic_SwitchTrack_v1.0_EN.pdf"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/en/img/boutons/schema-dark.svg"><img src="../../docs/en/img/boutons/schema.svg" alt="Schematic (PDF)" height="44"></picture></a> | The completed schematic, 9 A3 sheets: schematic, power, pinout, connectors, charging, test points, parts. |
| | <a href="../RAPPORT_SwitchTrack_v1.0.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/en/img/boutons/rapport-dark.svg"><img src="../../docs/en/img/boutons/rapport.svg" alt="Design report" height="44"></picture></a> | The design report, in French: every choice, every fault found and how it was fixed. |
| | <a href="../vue3d/SwitchTrack_3D.html"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/en/img/boutons/vue3d-dark.svg"><img src="../../docs/en/img/boutons/vue3d.svg" alt="Board in 3D, to download" height="44"></picture></a> | The board in 3D, to download and open in a browser. |
| **Manufacture** | <a href="../fabrication/"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/en/img/boutons/fabrication-dark.svg"><img src="../../docs/en/img/boutons/fabrication.svg" alt="Manufacturing files" height="44"></picture></a> | The files to send to the manufacturer, detailed below. |
| **Check** | <a href="TEST_SHEET_SwitchTrack_v1.0.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/en/img/boutons/fiche-dark.svg"><img src="../../docs/en/img/boutons/fiche.svg" alt="Commissioning sheet" height="44"></picture></a> | Commissioning a new board, step by step. |
| | <a href="../manuel/Commissioning_sheet_SwitchTrack_v1.0_EN.pdf"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/en/img/boutons/fiche-pdf-dark.svg"><img src="../../docs/en/img/boutons/fiche-pdf.svg" alt="Printable sheet (PDF)" height="44"></picture></a> | The same one, with boxes to fill in. |
| | <a href="../tests/SwitchTrack_test/SwitchTrack_test.ino"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/en/img/boutons/programme-test-dark.svg"><img src="../../docs/en/img/boutons/programme-test.svg" alt="Test program" height="44"></picture></a> | The test program, to load during commissioning. |
| **Modify** | <a href="../easyeda/"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/en/img/boutons/easyeda-dark.svg"><img src="../../docs/en/img/boutons/easyeda.svg" alt="EasyEDA Pro project" height="44"></picture></a> | The EasyEDA Pro project of the Switch Track: schematic and layout. |
| | <a href="../manuel/source/"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/en/img/boutons/sources-manuel-dark.svg"><img src="../../docs/en/img/boutons/sources-manuel.svg" alt="Manual sources" height="44"></picture></a> | The sources of the manual and the sheet. |
| | <a href="../manuel/README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/en/img/boutons/refaire-documents-dark.svg"><img src="../../docs/en/img/boutons/refaire-documents.svg" alt="Rebuilding the documents" height="44"></picture></a> | How to rebuild the PDFs, in French. |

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

6. Before paying, check the orientation of the parts on the placement image, with the table in section 4.2 of the manual and the list in the report (in French).

   <a href="../RAPPORT_SwitchTrack_v1.0.md#6-contrôles-avant-de-payer-chez-jlcpcb"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/en/img/boutons/rapport-controles-dark.svg"><img src="../../docs/en/img/boutons/rapport-controles.svg" alt="Checks before paying" height="44"></picture></a>

The thinnest mask bridge on the board is 0.149 mm. JLCPCB asks for at least 0.13 mm in black and white, 0.10 mm in the other colours: the first remark asks them to keep these bridges. The second keeps the antenna, which overhangs by 6 mm, from being taken for a mistake.

A shorter way: open the project in EasyEDA Pro and order the PCB and its assembly from JLCPCB there. The editor sends these three files itself.

Quote of 27 December 2026 for 5 green circuits, 2 of them assembled: €283.02 without shipping. Prices and stock change.

Plan for two 18650 cells of the same model, **without built-in protection**.

## Before using it

- **Follow the test sheet at the first power-up.** It starts without cells or actuator. Never connect the `B+`, `MID` and `B-` points together: they are wired to the cells with no fuse.
- **Charging is locked by default.** The board only charges its cells if a program allows it through two signals at once, IO17 and IO2.
- **Two programs are made for this board, one after the other.**
  1. The test program, for the first power-up. It checks the board part by part, does nothing by itself, and does not supervise charging over time.
  2. The real program, `carte-v1`, once the whole sheet has passed. It drives the actuator, watches the cells and manages charging. It is built at the root of the repository: `python -m platformio run -e carte-v1 -t upload`. **First switch the board off, remove the cells and disconnect the actuator**: this program moves the table by itself, 15 s after power-up at the earliest, until the actuator has been tuned. It has only run on a PC, against a simulated board: follow its first tests.

<a href="../../docs/en/board-tests-v1.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/en/img/boutons/essais-carte-dark.svg"><img src="../../docs/en/img/boutons/essais-carte.svg" alt="First tests on the board" height="44"></picture></a>

> [!CAUTION]
> **Never put the bare ESP32 program (`-e devkit`) on this board.** It would announce moves the actuator does not make, and would not watch the cells. Over the network, `carte-v1` refuses it; over the cable, nothing stops it.

## Licence

This folder is open hardware, under the **CERN-OHL-S v2** licence. It only covers `hardware/`. The rest of the repository follows the licence at the root. The MicroCoaster name and logo are not covered.

<a href="../LICENSE"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/en/img/boutons/licence-carte-dark.svg"><img src="../../docs/en/img/boutons/licence-carte.svg" alt="Board licence" height="44"></picture></a> <a href="../../LICENCE"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/en/img/boutons/licence-depot-dark.svg"><img src="../../docs/en/img/boutons/licence-depot.svg" alt="Repository licence" height="44"></picture></a>

<a href="../../README.en.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/en/img/boutons/projet-dark.svg"><img src="../../docs/en/img/boutons/projet.svg" alt="Project page" height="44"></picture></a> <a href="#the-switch-track-v10-board"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/en/img/boutons/haut-dark.svg"><img src="../../docs/en/img/boutons/haut.svg" alt="Back to top" height="44"></picture></a>
