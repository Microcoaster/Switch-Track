<div id="haut"></div>

# Commissioning the board

<a href="../../README.en.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/projet-dark.svg"><img src="img/boutons/projet.svg" alt="Project page" height="40"></picture></a>&nbsp; <a href="../mise-en-service.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/francais-dark.svg"><img src="img/boutons/francais.svg" alt="Français" height="40"></picture></a>&nbsp; <a href="commissioning.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/english-actif-dark.svg"><img src="img/boutons/english-actif.svg" alt="English" height="40"></picture></a>

The steps to follow for the first board, from the order to the first move. **No step has been done yet**: the board has never been manufactured.

> [!CAUTION]
> **No cells in a board that has not been checked.** Between the cells and their first fuse, a bad solder joint makes a short that nothing stops: it can start a fire. The ohmmeter first, the cells afterwards.

## The steps

1. **Order the board.** The settings and the remarks that go with the order are in the board folder.

   <a href="../../hardware/en/README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/carte-dark.svg"><img src="img/boutons/carte.svg" alt="Board folder" height="40"></picture></a>

2. **Check the placement before paying.** This is where the direction of every polarised part is checked. Compare the manufacturer's picture with the "Orientation of the parts" table of the manual, section 4.2, then go through the list in the report (in French). The drawing `PCB_SwitchTrack_v1.0.pdf` shows neither pin 1 nor the polarities: it is no use for this check.

   <a href="../../hardware/RAPPORT_SwitchTrack_v1.0.md#6-contrôles-avant-de-payer-chez-jlcpcb"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/rapport-controles-dark.svg"><img src="img/boutons/rapport-controles.svg" alt="Checks before paying" height="40"></picture></a>

3. **Check the bare board, then commission it**, lying on a table, with the commissioning sheet, to read here or to print. It starts with the ohmmeter, with nothing plugged in. Then come USB, the cells, charging, and the actuator last. Its test program does nothing by itself: it serves to check the board, not to run it.

   <a href="../../hardware/en/TEST_SHEET_SwitchTrack_v1.0.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/fiche-dark.svg"><img src="img/boutons/fiche.svg" alt="Commissioning sheet" height="40"></picture></a>&nbsp; <a href="../../hardware/manuel/Commissioning_sheet_SwitchTrack_v1.0_EN.pdf"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/fiche-pdf-dark.svg"><img src="img/boutons/fiche-pdf.svg" alt="Printable sheet (PDF)" height="40"></picture></a>&nbsp; <a href="../../hardware/tests/SwitchTrack_test/SwitchTrack_test.ino"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/programme-test-dark.svg"><img src="img/boutons/programme-test.svg" alt="Test program" height="40"></picture></a>

4. **Load the real program**, `carte-v1`, once the whole sheet has passed. First switch off, remove the cells and disconnect the actuator, then flash it, as in **Working on the firmware**.

   <a href="firmware.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/firmware-dark.svg"><img src="img/boutons/firmware.svg" alt="Working on the firmware" height="40"></picture></a>

5. **Start the first tests of the program**, still on the table, parts 1 to 3: the board without cells or actuator, on a 3 A adapter, then the guards, then the calibration, with the cells put back while the board is off. The server must be running in test mode (`npm run start:essais` instead of `npm start`) and the module added, as in **Running the web app**: the commands go through it.

   <a href="board-tests-v1.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/essais-carte-dark.svg"><img src="img/boutons/essais-carte.svg" alt="First tests on the board" height="40"></picture></a>

6. **Switch off: USB unplugged, power switch on `OFF`.** Remove the cells, screw the board onto its support, put the cells back. Then mount the support under the track, and wire the actuator and the detector, as in **The mechanism and its assembly**, on the project page. All of this is done with the board off.
7. **Switch on again, track clear, and finish the first tests**, parts 4 to 6: the actuator, then a first full charge, under supervision. Clear the track before every power-up: the table moves by itself, 15 s later at the earliest, until self-tuning has been done.

The details of each step are in the manual.

<a href="../../hardware/manuel/Manual_SwitchTrack_v1.0_EN.pdf"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/manuel-dark.svg"><img src="img/boutons/manuel.svg" alt="Manual (PDF)" height="40"></picture></a>

## The parts around the board

| Part | What is needed |
|---|---|
| **Board support** | A printed frame, held to the chassis by three legs. Its dimensioned drawing is in the manual, section 7.1. |
| **Actuator** | 6 V, two wires, 30 mm stroke, about 30 mm/s, internal limit switches, 1.1 A at most. |
| **Detector** | A reed switch, or a Hall-effect sensor with an open collector that works from 2.7 V. It pulls its output to 0 V when the train passes. |
| **Magnet** | Under the train, in line with the detector. It must trigger it for at least 20 ms at every pass: below that, the program ignores it. |

<a href="../../README.en.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/projet-dark.svg"><img src="img/boutons/projet.svg" alt="Project page" height="40"></picture></a>&nbsp; <a href="#haut"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/haut-dark.svg"><img src="img/boutons/haut.svg" alt="Back to top" height="40"></picture></a>
