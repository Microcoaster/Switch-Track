# The Switch Track v1.0 board

<a href="../../README.en.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/en/img/boutons/projet-dark.svg"><img src="../../docs/en/img/boutons/projet.svg" alt="Project page" height="40"></picture></a>&nbsp; <a href="../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/en/img/boutons/francais-dark.svg"><img src="../../docs/en/img/boutons/francais.svg" alt="Français" height="40"></picture></a>&nbsp; <a href="README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/en/img/boutons/english-actif-dark.svg"><img src="../../docs/en/img/boutons/english-actif.svg" alt="English" height="40"></picture></a>

Everything needed to understand, order, check or modify the track switch control board: 100 × 60 mm, 4 layers, 232 parts.

> [!IMPORTANT]
> **This board has never been manufactured.** Its schematic and layout are checked by software and reviewed, not tested. All values in this folder are design values.

## What this folder contains

**Build and use.** The manual: mount, wire, program, commission, operate, troubleshoot.

<a href="../manuel/Manual_SwitchTrack_v1.0_EN.pdf"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/en/img/boutons/manuel-dark.svg"><img src="../../docs/en/img/boutons/manuel.svg" alt="Manual (PDF)" height="40"></picture></a>

**Understand.** The completed schematic takes 10 A3 sheets: schematic, power, pinout, connectors, charging, test points, parts. The design report, in French, gives every choice, every fault found and how it was fixed. The board in 3D is downloaded, then opened in a browser.

<a href="../schema/Schematic_SwitchTrack_v1.0_EN.pdf"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/en/img/boutons/schema-dark.svg"><img src="../../docs/en/img/boutons/schema.svg" alt="Schematic (PDF)" height="40"></picture></a>&nbsp; <a href="../RAPPORT_SwitchTrack_v1.0.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/en/img/boutons/rapport-dark.svg"><img src="../../docs/en/img/boutons/rapport.svg" alt="Design report" height="40"></picture></a>&nbsp; <a href="../vue3d/SwitchTrack_3D.html"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/en/img/boutons/vue3d-dark.svg"><img src="../../docs/en/img/boutons/vue3d.svg" alt="Board in 3D, to download" height="40"></picture></a>

**Manufacture.** The files to send to the manufacturer, detailed below.

<a href="../fabrication/"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/en/img/boutons/fabrication-dark.svg"><img src="../../docs/en/img/boutons/fabrication.svg" alt="Manufacturing files" height="40"></picture></a>

**Check.** Commissioning a new board, step by step; the same sheet to print, with boxes to fill in; the test program to load during commissioning.

<a href="TEST_SHEET_SwitchTrack_v1.0.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/en/img/boutons/fiche-dark.svg"><img src="../../docs/en/img/boutons/fiche.svg" alt="Commissioning sheet" height="40"></picture></a>&nbsp; <a href="../manuel/Commissioning_sheet_SwitchTrack_v1.0_EN.pdf"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/en/img/boutons/fiche-pdf-dark.svg"><img src="../../docs/en/img/boutons/fiche-pdf.svg" alt="Printable sheet (PDF)" height="40"></picture></a>&nbsp; <a href="../tests/SwitchTrack_test/SwitchTrack_test.ino"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/en/img/boutons/programme-test-dark.svg"><img src="../../docs/en/img/boutons/programme-test.svg" alt="Test program" height="40"></picture></a>

**Modify.** The EasyEDA Pro project of the Switch Track, with its schematic and layout; the sources of the manual and the sheet; how to rebuild the PDFs, in French.

<a href="../easyeda/"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/en/img/boutons/easyeda-dark.svg"><img src="../../docs/en/img/boutons/easyeda.svg" alt="EasyEDA Pro project" height="40"></picture></a>&nbsp; <a href="../manuel/source/"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/en/img/boutons/sources-manuel-dark.svg"><img src="../../docs/en/img/boutons/sources-manuel.svg" alt="Manual sources" height="40"></picture></a>&nbsp; <a href="../manuel/README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/en/img/boutons/refaire-documents-dark.svg"><img src="../../docs/en/img/boutons/refaire-documents.svg" alt="Rebuilding the documents" height="40"></picture></a>

## Having the board made

The files are ready for JLCPCB.

| File in `fabrication/` | What it contains |
|---|---|
| `Gerber_SwitchTrack_v1.0.zip` | The printed circuit: layers and drills. |
| `BOM_SwitchTrack_v1.0.csv` | The list of the 232 parts, 86 part numbers, with their LCSC codes. |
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

   <a href="../RAPPORT_SwitchTrack_v1.0.md#6-contrôles-avant-de-payer-chez-jlcpcb"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/en/img/boutons/rapport-controles-dark.svg"><img src="../../docs/en/img/boutons/rapport-controles.svg" alt="Checks before paying" height="40"></picture></a>

The thinnest mask bridge on the board is 0.149 mm. JLCPCB asks for at least 0.13 mm in black and white, 0.10 mm in the other colours: the first remark asks them to keep these bridges. The second keeps the antenna, which overhangs by 6 mm, from being taken for a mistake.

A shorter way: open the project in EasyEDA Pro and order the PCB and its assembly from JLCPCB there. The editor sends these three files itself.

Only one quote was taken, on 27 December 2026, before the board's power supply was redone: €283.02 without shipping for 5 green circuits, 2 of them assembled. The board now has 43 more parts: a new quote is needed.

Plan for two 18650 cells of the same model, **without built-in protection**.

## Before using it

- **Follow the test sheet at the first power-up.** It starts without cells or actuator. The legs of the cell holders have no fuse at all: measure only on the `B+`, `MID` and `B-` points, each protected by 1 kΩ.
- **Without cells, a 3 A USB-C adapter is needed.** On a 0.5 A port, the board runs but refuses to move. With charged cells, any port will do.
- **`JP1` stays open**: it is a pair of bare pads, a fallback for debugging. Joining them without removing `R191` and `R192` would charge the cells with no control.
- **Charging is locked by default.** The board only charges its cells if a program allows it through two signals at once, IO17 and IO2.
- **Two programs are made for this board, one after the other.**
  1. The test program, for the first power-up. It checks the board part by part, does nothing by itself, and does not supervise charging over time.
  2. The real program, `carte-v1`, once the whole sheet has passed. It drives the actuator, watches the cells and manages charging. It is built at the root of the repository: `python -m platformio run -e carte-v1 -t upload`. **First switch the board off, remove the cells and disconnect the actuator**: this program moves the table by itself, 15 s after power-up at the earliest, until the actuator has been tuned. It has only run on a PC, against a simulated board: follow its first tests.

<a href="../../docs/en/board-tests-v1.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/en/img/boutons/essais-carte-dark.svg"><img src="../../docs/en/img/boutons/essais-carte.svg" alt="First tests on the board" height="40"></picture></a>

> [!CAUTION]
> **Never put the bare ESP32 program (`-e devkit`) on this board.** It would announce moves the actuator does not make, and would not watch the cells. Over the network, `carte-v1` refuses it; over the cable, nothing stops it.

## Licence

This folder is open hardware, under the **CERN-OHL-S v2** licence. It only covers `hardware/`. The rest of the repository follows the licence at the root. The MicroCoaster name and logo are not covered.

<a href="../LICENSE"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/en/img/boutons/licence-carte-dark.svg"><img src="../../docs/en/img/boutons/licence-carte.svg" alt="Board licence" height="40"></picture></a>&nbsp; <a href="../../LICENCE"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/en/img/boutons/licence-depot-dark.svg"><img src="../../docs/en/img/boutons/licence-depot.svg" alt="Repository licence" height="40"></picture></a>

<a href="../../README.en.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/en/img/boutons/projet-dark.svg"><img src="../../docs/en/img/boutons/projet.svg" alt="Project page" height="40"></picture></a>&nbsp; <a href="#the-switch-track-v10-board"><picture><source media="(prefers-color-scheme: dark)" srcset="../../docs/en/img/boutons/haut-dark.svg"><img src="../../docs/en/img/boutons/haut.svg" alt="Back to top" height="40"></picture></a>
