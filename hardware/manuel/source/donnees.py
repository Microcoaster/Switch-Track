"""Les données communes au manuel, à la fiche de mise en service et au schéma complété.

Elles ne sont écrites qu'ici. Ce qui peut être relu dans les fichiers de fabrication l'est à
chaque construction : broches de l'ESP32, points de test, compte des composants. Une différence
arrête la construction.
"""
import csv
import io
import json
import re
import zipfile
from functools import cache
from pathlib import Path

FAB = Path(__file__).resolve().parents[2] / "fabrication"

# ───────────── les broches de l'ESP32 : broche, signal, liaison de la netlist, sens, rôle, remarque ─────────────
S, E, M = ("sortie", "output"), ("entrée", "input"), ("mesure", "analog")
R0 = ("1 = {}. Tenu à 0 par une résistance.", "1 = {}. Held at 0 by a resistor.")
BROCHES = [
    (("Vérin", "Actuator"),),
    ("IO25", "IN1", "IO25_IN1", S, ("Un sens", "One way"), ("PWM", "PWM")),
    ("IO26", "IN2", "IO26_IN2", S, ("L'autre sens", "The other way"), ("PWM", "PWM")),
    ("IO27", "NSLEEP", "NSLEEP", S, ("Réveil du pont en H", "Wakes the H-bridge"), (R0[0].format("réveillé"), R0[1].format("awake"))),
    ("IO34", "N_FAULT", "N_FAULT", E, ("Défaut du pont en H", "H-bridge fault"), ("0 = défaut", "0 = fault")),
    ("IO36", "I_SENSE", "I_SENSE", M, ("Courant du vérin", "Actuator current"), ("2,2 V par ampère", "2.2 V per ampere")),
    (("Alimentation et charge", "Power and charging"),),
    ("IO39", "VBAT_SENSE", "VBAT_SENSE", M, ("Tension des deux accus", "Voltage of both cells"), ("tension réelle ÷ 5,545", "actual voltage ÷ 5.545")),
    ("IO32", "CELL_SENSE", "CELL_SENSE", M, ("Tension de l'accu du bas", "Voltage of the lower cell"), ("tension réelle ÷ 2", "actual voltage ÷ 2")),
    ("IO35", "MUX_ST", "MUX_ST", E, ("Source d'alimentation", "Power source"), ("1 = USB, 0 = accus", "1 = USB, 0 = cells")),
    ("IO16", "EFUSE_FLT", "EFUSE_FLT", E, ("Défaut du fusible électronique", "Electronic fuse fault"), ("0 = défaut", "0 = fault")),
    ("IO17", "CHG_EN", "CHG_EN", S, ("Charge, autorisation 1", "Charge, permission 1"), (R0[0].format("permise"), R0[1].format("allowed"))),
    ("IO2 ◆", "CHG_EN2", "CHG_EN2", S, ("Charge, autorisation 2", "Charge, permission 2"), (R0[0].format("permise"), R0[1].format("allowed"))),
    ("IO21", "CHG_STAT", "CHG_STAT_IO", E, ("Charge en cours", "Charge in progress"), ("0 = en charge", "0 = charging")),
    (("Détecteurs et boutons", "Detectors and buttons"),),
    ("IO14", "DET1", "DET1", E, ("`SENSOR 1`, borne `S`", "`SENSOR 1`, terminal `S`"), ("0 = train détecté", "0 = train detected")),
    ("IO5 ◆", "DET2", "DET2", E, ("`SENSOR 2`, borne `S`", "`SENSOR 2`, terminal `S`"), ("0 = train détecté", "0 = train detected")),
    ("IO4", "BTN_TOGGLE", "BTN_TOGGLE", E, ("Bouton `SWITCH`", "`SWITCH` button"), ("0 = appuyé", "0 = pressed")),
    ("IO18", "BTN_A", "BTN_A", E, ("`BUTTONS`, contact `A`", "`BUTTONS`, contact `A`"), ("0 = appuyé", "0 = pressed")),
    ("IO19", "BTN_B", "BTN_B", E, ("`BUTTONS`, contact `B`", "`BUTTONS`, contact `B`"), ("0 = appuyé", "0 = pressed")),
    (("LED", "LEDs"),),
    ("IO22", "LED_WIFI", "IO22", S, ("`WIFI`, verte", "`WIFI`, green"), ("0 = allumée", "0 = on")),
    ("IO23", "LED_TRAIN", "IO23", S, ("`TRAIN`, blanche", "`TRAIN`, white"), ("0 = allumée", "0 = on")),
    ("IO15 ◆", "LED_ERR", "IO15", S, ("`ERR`, rouge", "`ERR`, red"), ("0 = allumée", "0 = on")),
    ("IO13", "LED_LEFT", "LED_A", S, ("`LEFT`, verte", "`LEFT`, green"), ("0 = allumée. `LED_A` sur le schéma.", "0 = on. `LED_A` on the schematic.")),
    ("IO33", "LED_RIGHT", "LED_B", S, ("`RIGHT`, jaune", "`RIGHT`, yellow"), ("0 = allumée. `LED_B` sur le schéma.", "0 = on. `LED_B` on the schematic.")),
    (("Programmation", "Programming"),),
    ("IO1", "TXD", "TXD", S, ("Vers l'ordinateur", "To the computer"), ("par le convertisseur `CP2102N`", "through the `CP2102N` converter")),
    ("IO3", "RXD", "RXD", E, ("Depuis l'ordinateur", "From the computer"), ("par le convertisseur `CP2102N`", "through the `CP2102N` converter")),
    ("IO0 ◆", "", None, E, ("Bouton `BOOT`", "`BOOT` button"), ("0 au démarrage = programmation", "0 at start-up = programming")),
    ("EN", "", "EN", E, ("Bouton `RESET`", "`RESET` button"), ("0 = ESP32 à l'arrêt", "0 = ESP32 halted")),
    ("IO12 ◆", "", "", ("", ""), ("Libre exprès", "Left free on purpose"), ("À 1 au démarrage, elle empêche l'ESP32 de démarrer.", "At 1 during start-up, it stops the ESP32 from starting.")),
]
PASTILLES = {"IO36": "4", "IO39": "5", "IO34": "6", "IO35": "7", "IO32": "8", "IO33": "9", "IO25": "10", "IO26": "11", "IO27": "12", "IO14": "13", "IO12": "14",
             "IO13": "16", "IO15": "23", "IO2": "24", "IO0": "25", "IO4": "26", "IO16": "27", "IO17": "28", "IO5": "29", "IO18": "30", "IO19": "31", "IO21": "33",
             "IO3": "34", "IO1": "35", "IO22": "36", "IO23": "37", "EN": "3"}

# ───────────── les points de test : nom gravé, x, y, liaison, ce que c'est, où, valeur attendue ─────────────
POINTS = [
    ("GND", 90.60, 48.46, "GND", ("La masse, référence des mesures.", "Ground, the reference for every reading."), ("À droite, sous le bornier `ACTUATOR`.", "On the right, below the `ACTUATOR` terminal."), ("0 V", "0 V")),
    ("USB", 9.05, 54.35, "VBUS_C", ("L'arrivée 5 V de la prise USB-C.", "The 5 V input from the USB-C socket."), ("En haut à gauche, zone BATTERY CHARGER.", "Top left, BATTERY CHARGER zone."), ("4,75 à 5,25 V", "4.75 to 5.25 V")),
    ("BUS", 86.98, 30.45, "MAIN_BUS", ("L'alimentation générale de la carte.", "The board's main supply."), ("À droite, près du gros condensateur.", "On the right, next to the large capacitor."), ("≈ 4,8 V sur USB, tension des accus sinon", "≈ 4.8 V on USB, cell voltage otherwise")),
    ("3V3", 15.85, 12.10, "3.3V", ("L'alimentation de l'ESP32.", "The ESP32 supply."), ("En bas à gauche, zone 3.3V SUPPLY.", "Bottom left, 3.3V SUPPLY zone."), ("3,2 à 3,45 V", "3.2 to 3.45 V")),
    ("VBAT", 34.15, 22.95, "BATT_BUS", ("Les accus, après les fusibles et l'anti-inversion.", "The cells, after the fuses and reverse protection."), ("Zone INPUT PROTECTION.", "INPUT PROTECTION zone."), ("6,0 à 8,4 V", "6.0 to 8.4 V")),
    ("SYS", 16.20, 45.40, "CHG_SYS", ("La sortie du chargeur. Ne sert pas à la mise en service.", "The charger output. Not used during commissioning."), ("Zone BATTERY CHARGER.", "BATTERY CHARGER zone."), ("", "")),
    ("EN", 28.01, 39.20, "EN", ("La remise à zéro de l'ESP32. Ne sert pas à la mise en service.", "The ESP32 reset line. Not used during commissioning."), ("Juste à droite de l'ESP32.", "Just right of the ESP32."), ("3,3 V en marche", "3.3 V when running")),
    ("B+", 55.96, 20.01, "BATT_RAW", ("Le plus de l'accu du haut. **Sans fusible.**", "Positive end of the upper cell. **No fuse.**"), ("En bas du cadre POWER SELECT, à gauche du bouton BOOT.", "At the bottom of the POWER SELECT frame, left of the BOOT button."), ("total des accus", "total of both cells")),
    ("MID", 98.20, 20.22, "BATT_MID", ("Le point milieu des deux accus. **Sans fusible.**", "The midpoint between the two cells. **No fuse.**"), ("Au bord droit de la carte, à droite du cadre BALANCER 1, juste au-dessus de la patte d'accu.", "At the right edge of the board, right of the BALANCER 1 frame, just above the cell pad."), ("un accu, environ la moitié du total", "one cell, about half the total")),
    ("B-", 26.19, 17.50, "CELL_NEG", ("Le moins de l'accu du bas. **Sans fusible.**", "Negative end of the lower cell. **No fuse.**"), ("À gauche, au coin du cadre CELL PROTECTION.", "On the left, at the corner of the CELL PROTECTION frame."), ("≈ 0 V, protection fermée", "≈ 0 V, protection closed")),
]

VOYANTS = [
    ("POWER", ("blanche", "white"), ("le 3,3 V", "the 3.3 V rail"), ("La carte est alimentée, interrupteur sur ON.", "The board is powered, switch on ON.")),
    ("CHARGE", ("rouge", "red"), ("le chargeur", "the charger"), ("Fixe : charge en cours. Clignote ou éteinte : charge non autorisée, finie, ou défaut (accu absent, température, durée).", "Steady: charging. Blinking or off: charge not allowed, finished, or a fault (missing cell, temperature, time-out).")),
    ("WIFI", ("verte", "green"), ("l'ESP32, IO22", "the ESP32, IO22"), ("La liaison avec le serveur.", "The link to the server.")),
    ("TRAIN", ("blanche", "white"), ("l'ESP32, IO23", "the ESP32, IO23"), ("Le passage d'un train.", "A train passing.")),
    ("ERR", ("rouge", "red"), ("l'ESP32, IO15", "the ESP32, IO15"), ("Un défaut : vérin, accus ou charge.", "A fault: actuator, cells or charging.")),
    ("LEFT", ("verte", "green"), ("l'ESP32, IO13", "the ESP32, IO13"), ("La table est à gauche, voie directe.", "The table is on the left, straight track.")),
    ("RIGHT", ("jaune", "yellow"), ("l'ESP32, IO33", "the ESP32, IO33"), ("La table est à droite, voie déviée.", "The table is on the right, diverging track.")),
]

COMMANDES = [
    ("OFF / ON", "SW3", ("Interrupteur général. Sur OFF, le 3,3 V est coupé : l'ESP32 est arrêté, l'ordinateur ne voit pas la carte et aucune charge n'est possible.", "Main switch. On OFF the 3.3 V rail is cut: the ESP32 is stopped, the computer cannot see the board and no charging is possible.")),
    ("SWITCH", "SW4", ("Change de voie sur place. Appuis longs : réarmer, Bluetooth, tout effacer. Lu sur IO4.", "Changes track on the spot. Long presses: re-arm, Bluetooth, erase everything. Read on IO4.")),
    ("BOOT", "SW2", ("Maintenu au démarrage, il met l'ESP32 en programmation. Inutile en temps normal : l'ordinateur le fait seul.", "Held at start-up, it puts the ESP32 in programming mode. Rarely needed: the computer does it by itself.")),
    ("RESET", "SW1", ("Redémarre l'ESP32.", "Restarts the ESP32.")),
]

CONNECTEURS = [
    (("USB-C (`USB1`)", "USB-C (`USB1`)"),),
    ("", ("5 V", "5 V"), ("Alimentation, charge des accus, programmation. Adaptateur ou port de 2 A conseillé.", "Power, cell charging, programming. A 2 A adapter or port is recommended.")),
    (("`BUTTONS` (`J2`) : JST XH, 4 contacts, pas de 2,5 mm", "`BUTTONS` (`J2`): JST XH, 4 contacts, 2.5 mm pitch"),),
    ("B", ("bouton externe B", "external button B"), ("Contact vers `G`. Lu sur IO19.", "Contact to `G`. Read on IO19.")),
    ("A", ("bouton externe A", "external button A"), ("Contact vers `G`. Lu sur IO18.", "Contact to `G`. Read on IO18.")),
    ("3V", ("≈ 2,9 V", "≈ 2.9 V"), ("Pour un voyant de bouton. 60 mA en tout, avec les deux `SENSOR`.", "For a button light. 60 mA in total, shared with both `SENSOR` terminals.")),
    ("G", ("masse", "ground"), ("Retour commun des boutons.", "Common return for the buttons.")),
    (("`SENSOR 1` (`J3`) et `SENSOR 2` (`J4`) : borniers à vis, pas de 3,5 mm", "`SENSOR 1` (`J3`) and `SENSOR 2` (`J4`): screw terminals, 3.5 mm pitch"),),
    ("S", ("signal, fil jaune", "signal, yellow wire"), ("0 V quand un train passe. Lu sur IO14 (`SENSOR 1`) et IO5 (`SENSOR 2`).", "0 V when a train passes. Read on IO14 (`SENSOR 1`) and IO5 (`SENSOR 2`).")),
    ("3V", ("≈ 2,9 V, fil rouge", "≈ 2.9 V, red wire"), ("Alimentation du détecteur.", "Detector supply.")),
    ("G", ("masse, fil noir", "ground, black wire"), ("Masse du détecteur.", "Detector ground.")),
    (("`ACTUATOR` (`J1`) : bornier à vis, pas de 5 mm", "`ACTUATOR` (`J1`): screw terminal, 5 mm pitch"),),
    ("OUT2", ("à gauche, fil rouge", "left, red wire"), ("Vérin. `OUT1` et `OUT2` ne sont pas gravés sur la carte.", "Actuator. `OUT1` and `OUT2` are not printed on the board.")),
    ("OUT1", ("à droite, fil noir", "right, black wire"), ("Vérin 6 V, 1,1 A au plus. Croiser les deux fils inverse le sens.", "6 V actuator, 1.1 A at most. Swapping the two wires reverses the direction.")),
]

VALEURS = {
    "alimentation": [
        (("Entrée USB-C", "USB-C input"), ("4,75 à 5,25 V", "4.75 to 5.25 V"), ("5 V simple, sans négociation de puissance", "Plain 5 V, no power negotiation")),
        (("Deux accus en série", "Two cells in series"), ("6,0 à 8,4 V", "6.0 to 8.4 V"), ("7,4 V nominal", "7.4 V nominal")),
        (("Démarrage sur accus", "Start-up on cells"), ("6,3 à 7,0 V", "6.3 to 7.0 V"), ("Seuil du fusible électronique `U7`, selon les cartes", "Threshold of electronic fuse `U7`, varies from board to board")),
        (("`BUS` sur USB", "`BUS` on USB"), ("≈ 4,8 V", "≈ 4.8 V"), ("Le pont en H demande au moins 4,5 V", "The H-bridge needs at least 4.5 V")),
        (("`BUS` sur accus", "`BUS` on cells"), ("6,0 à 8,4 V", "6.0 to 8.4 V"), ("Tension des accus", "Cell voltage")),
        (("Limite du sélecteur de source", "Power selector limit"), ("2,2 A", "2.2 A"), ("`U3`, réglée par `R87` (51 kΩ)", "`U3`, set by `R87` (51 kΩ)")),
        (("Fusible électronique, côté accus", "Electronic fuse, cell side"), ("2 A", "2 A"), ("`U7`", "`U7`")),
        (("Fusible, côté accus", "Fuse, cell side"), ("5 A", "5 A"), ("`F2`, non réarmable", "`F2`, one-shot")),
        (("Alimentation de l'ESP32", "ESP32 supply"), ("3,3 V", "3.3 V"), ("Accepté de 3,2 à 3,45 V à la mise en service", "3.2 to 3.45 V accepted during commissioning")),
        (("Consommation sur OFF", "Drain on OFF"), ("50 à 70 µA", "50 to 70 µA"), ("Prise sur les accus, environ 40 mAh par mois", "Drawn from the cells, about 40 mAh a month")),
    ],
    "verin": [
        (("Tension de sortie", "Output voltage"), ("celle du `BUS`", "`BUS` voltage"), ("Sur accus, le programme découpe pour rester à 6 V en moyenne", "On cells, the program pulses it to average 6 V")),
        (("Courant maximal", "Maximum current"), ("1,1 A", "1.1 A"), ("Limite réglée sur le pont `U10` par `R50`, `R51` et `R76`", "Limit set on bridge `U10` by `R50`, `R51` and `R76`")),
        (("Mesure du courant", "Current reading"), ("2,2 V/A", "2.2 V/A"), ("Sur IO36", "On IO36")),
        (("Réserve d'énergie", "Energy reserve"), ("470 µF", "470 µF"), ("`C88`", "`C88`")),
    ],
    "entrees": [
        (("Type d'entrée", "Input type"), ("contact à la masse", "contact to ground"), ("Rappel de 47 kΩ au 3,3 V, active à 0", "47 kΩ pull-up to 3.3 V, active at 0")),
        (("Filtre des détecteurs", "Detector filter"), ("≈ 0,5 ms", "≈ 0.5 ms"), ("47 kΩ et 10 nF", "47 kΩ and 10 nF")),
        (("Alimentation des détecteurs", "Detector supply"), ("≈ 2,9 V, 60 mA en tout", "≈ 2.9 V, 60 mA in total"), ("Diode `D6`, puis fusible réarmable `R143`", "Diode `D6`, then resettable fuse `R143`")),
        (("Erreur de câblage supportée", "Wiring mistake tolerated"), ("jusqu'à 8,4 V", "up to 8.4 V"), ("Sur un fil de signal seulement", "On a signal wire only")),
    ],
    "charge": [
        (("Fin de charge", "End of charge"), ("8,4 V", "8.4 V"), ("4,2 V par accu", "4.2 V per cell")),
        (("Courant de charge", "Charging current"), ("≈ 0,5 A", "≈ 0.5 A"), ("Borné par l'entrée, 0,93 A au plus pris à l'USB", "Bounded by the input, 0.93 A at most from USB")),
        (("Durée d'une charge complète", "Full charge time"), ("5 à 6 h", "5 to 6 h"), ("Estimation", "Estimate")),
        (("Température admise", "Allowed temperature"), ("2 à 45 °C", "2 to 45 °C"), ("Sonde `RT101`, sous la carte ; 47 °C au pire", "Sensor `RT101`, under the board; 47 °C worst case")),
        (("Courant réduit", "Reduced current"), ("sous 8 °C", "below 8 °C"), ("", "")),
        (("Tension limitée à 4,0 V par accu", "Voltage limited to 4.0 V per cell"), ("au-dessus de 33 °C", "above 33 °C"), ("", "")),
        (("Équilibrage", "Balancing"), ("4,20 V par accu", "4.20 V per cell"), ("`U102` et `U103`, environ 38 mA", "`U102` and `U103`, about 38 mA")),
    ],
}

PROTECTIONS = [
    (("Surcharge, décharge profonde, court-circuit des accus", "Overcharge, deep discharge, shorted cells"), "`U20`, `Q20`, `Q21`", ("Ouvre le fil négatif des accus.", "Opens the negative side of the cells.")),
    (("Un accu plus chargé que l'autre", "One cell fuller than the other"), "`U102`, `U103`", ("Dérive une partie du courant de l'accu qui dépasse 4,20 V.", "Diverts part of the current of the cell above 4.20 V.")),
    (("Accu monté à l'envers", "Cell inserted backwards"), "`Q3` `Q4` `Q5` `Q6`", ("Ne relie les accus à la carte que si chacun est dans le bon sens.", "Connects the cells to the board only if both are the right way round.")),
    (("Accus trop froids ou trop chauds", "Cells too cold or too hot"), "`RT101`, `U101`", ("Réduit, puis suspend la charge.", "Reduces, then suspends the charge.")),
    (("Programme absent, bloqué ou en cours de téléversement", "Program missing, stuck or being uploaded"), "`Q7`, `Q8`, `Q9`", ("Les deux blocages de charge tiennent.", "Both charge locks hold.")),
    (("Trop de courant côté carte", "Too much current on the board side"), "`F2`, `F1`, `U7`, `U3`", ("Fusible 5 A, fusible réarmable, coupure électronique à 2 A, limite à 2,2 A.", "5 A fuse, resettable fuse, electronic cut-off at 2 A, limit at 2.2 A.")),
    (("Vérin bloqué ou en court-circuit", "Stalled or shorted actuator"), "`U10`", ("Limite le courant à 1,1 A, coupe et signale un défaut.", "Limits the current to 1.1 A, cuts off and reports a fault.")),
    (("Surtension et électricité statique", "Surge and static electricity"), "`D2` à `D5`, `D7`", ("Écrête sur l'alimentation, l'USB et les entrées.", "Clamps the supply, the USB and the inputs.")),
    (("Mauvais fil sur une entrée", "Wrong wire on an input"), "`R62` `R63` `R70` `R71`", ("4,7 kΩ en série : 8,4 V n'y font passer que 1 mA environ.", "4.7 kΩ in series: 8.4 V only drives about 1 mA through.")),
]

FONCTIONS = [
    (("Commande", "Control"), ("ESP32-WROOM-32E-N8 (`U1`), boutons `BOOT` et `RESET`", "ESP32-WROOM-32E-N8 (`U1`), `BOOT` and `RESET` buttons"), "U1 C46 C47 R2 SW1 SW2 R1 C4 R60"),
    (("USB et liaison série", "USB and serial link"), ("Prise USB-C (`USB1`), CP2102N (`U9`), protection USBLC6 (`D3`)", "USB-C socket (`USB1`), CP2102N (`U9`), USBLC6 protection (`D3`)"), "USB1 D3 R31 R32 U9 R26 R27 R77 R90 C41 C42 Q1 Q2 R24 R25"),
    (("Chargeur des accus", "Cell charger"), ("BQ25886 (`U101`), sonde 10 kΩ (`RT101`), blocages `Q7` à `Q9`, LED `CHARGE`", "BQ25886 (`U101`), 10 kΩ sensor (`RT101`), locks `Q7` to `Q9`, `CHARGE` LED"), "U101 L101 C101 C102 C103 C104 C105 C106 C107 C108 C109 C114 C130 R101 R102 R103 R104 R105 R106 R107 R108 RT101 LED9 D101 Q7 Q8 Q9 R146 R147 R148"),
    (("Accus et leur protection", "Cells and their protection"), ("Supports 18650 (`BT1`, `BT2`), HY2120-CB (`U20`)", "18650 holders (`BT1`, `BT2`), HY2120-CB (`U20`)"), "BT1 BT2 U20 Q20 Q21 R120 R121 R122 C120 C121 D20 D21"),
    (("Équilibrage", "Balancing"), ("Deux HY2213-BB3A (`U102`, `U103`)", "Two HY2213-BB3A (`U102`, `U103`)"), "U102 U103 Q110 Q112 R110 R111 R112 R113 C110 C112 D110 D111 D112 D113"),
    (("Protection d'entrée", "Input protection"), ("Fusibles (`F1`, `F2`), anti-inversion (`Q3` à `Q6`), TPS259571 (`U7`), interrupteur (`SW3`)", "Fuses (`F1`, `F2`), reverse protection (`Q3` to `Q6`), TPS259571 (`U7`), switch (`SW3`)"), "F1 F2 Q3 Q4 Q5 Q6 R37 R38 R40 R140 R141 D2 U7 R19 R85 R17 C38 C39 C40 C131 R59 SW3"),
    (("Choix de la source", "Power selection"), ("TPS2121 (`U3`)", "TPS2121 (`U3`)"), "U3 C11 C12 C13 C14 C15 C16 C50 C51 C52 C53 C62 C63 R36 R86 R87 R55 R56 R57 R58"),
    (("Alimentation 3,3 V", "3.3 V supply"), ("TPS62130 (`U4`)", "TPS62130 (`U4`)"), "U4 C18 C21 C22 C26 C27 L3 R12 R13 R14 R69"),
    (("Vérin", "Actuator"), ("DRV8876 (`U10`), réserve de 470 µF (`C88`), bornier `J1`", "DRV8876 (`U10`), 470 µF reserve (`C88`), terminal `J1`"), "U10 C88 C89 C90 C91 C92 R50 R51 R52 R61 R73 R76 R83 C60 J1"),
    (("Boutons et détecteurs", "Buttons and detectors"), ("Prises `J2` à `J4`, bouton `SWITCH` (`SW4`), protections (`D4` à `D7`, `R143`)", "Connectors `J2` to `J4`, `SWITCH` button (`SW4`), protections (`D4` to `D7`, `R143`)"), "J2 J3 J4 D4 D5 D6 D7 R143 R62 R63 R64 R65 R70 R71 R72 R74 C64 C65 C67 C68 SW4 R66 C66"),
    (("LED", "LEDs"), ("Six LED et leurs résistances ; `CHARGE` est avec le chargeur", "Six LEDs and their resistors; `CHARGE` is counted with the charger"), "LED3 LED4 LED5 LED6 LED7 LED8 R39 R42 R43 R67 R68 R84"),
    (("Mesure des accus", "Cell measurement"), ("Ponts diviseurs vers IO39 et IO32", "Voltage dividers to IO39 and IO32"), "R53 R54 C61 R144 R145 C132"),
]

ORIENTATIONS = [
    ("`U4` `U7` `U9` `U101`", ("Broche 1 en haut à gauche", "Pin 1 at top left")),
    ("`U3` `U10` `D3` `D4` `D5`", ("Broche 1 en bas à gauche", "Pin 1 at bottom left")),
    ("`U20` `U102` `U103`", ("Broche 1 en bas à droite", "Pin 1 at bottom right")),
    (("Transistors et diodes à 3 pattes", "3-leg transistors and diodes"), ("Patte seule à gauche ; `Q7` à droite ; `Q8` en bas", "Single leg on the left; `Q7` on the right; `Q8` at the bottom")),
    ("`D2`, `D6`", ("Bague de `D2` en bas, bague de `D6` à gauche", "Band of `D2` at the bottom, band of `D6` on the left")),
    (("Toutes les LED", "All LEDs"), ("Cathode vers le bord du bas", "Cathode towards the bottom edge")),
    (("`C88`, le gros condensateur", "`C88`, the large capacitor"), ("Plus à gauche", "Positive on the left")),
    (("`U1`, l'ESP32", "`U1`, the ESP32"), ("Antenne hors de la carte, à gauche", "Antenna off the board, on the left")),
    (("USB-C et borniers", "USB-C and terminals"), ("Ouverture vers le haut", "Opening towards the top")),
]

REVISIONS = [
    (("26 décembre 2026", "26 December 2026"), ("Schéma et tracé complets : 189 composants, 113 liaisons. Double blocage de la charge.", "Complete schematic and layout: 189 parts, 113 nets. Double charge lock.")),
    (("27 décembre 2026", "27 December 2026"), ("Marquage de la carte en anglais. Fichiers de fabrication. Aucun changement électrique.", "Board markings in English. Manufacturing files. No electrical change.")),
    (("29 décembre 2026", "29 December 2026"), ("Ouvertures du vernis resserrées sur `USB1`, `U4`, `U7`, `U9` et `U101` : la bande la plus fine passe à 0,149 mm et toutes les couleurs de vernis conviennent. Point de test `MID` déplacé au bord droit, loin de `B-`. Marquage et textes du schéma nettoyés. Cuivre, perçages, contour, composants et liaisons inchangés ailleurs.", "Solder-mask openings tightened on `USB1`, `U4`, `U7`, `U9` and `U101`: the thinnest bridge is now 0.149 mm and any mask colour can be used. `MID` test point moved to the right edge, away from `B-`. Board markings and schematic texts cleaned up. Copper elsewhere, drills, outline, parts and nets unchanged.")),
]

SUPPORT = [
    (("Plateau", "Frame"), ("105,8 × 66 mm, 3 mm d'épaisseur", "105.8 × 66 mm, 3 mm thick"), ("Ouvert au centre, pour laisser passer les accus. À droite, sa largeur descend à 61,2 mm, pour tenir entre les deux pieds.", "Open in the middle to clear the cells. On the right it narrows to 61.2 mm, to fit between the two legs.")),
    (("Rebord", "Rim"), ("sur trois côtés, au ras de la carte", "on three sides, flush with the board"), ("Cale la carte. Le côté des prises est libre au-delà de 24 mm.", "Locates the board. The connector side is open beyond 24 mm.")),
    (("Trous de la carte", "Board holes"), ("4 × Ø 3,2 mm, entraxe 92 × 53 mm", "4 × Ø 3.2 mm, 92 × 53 mm centres"), ("Vis M3.", "M3 screws.")),
    (("Deux pattes larges, à gauche", "Two wide legs, on the left"), ("14 mm de large, 22 mm de haut", "14 mm wide, 22 mm high"), ("Une devant, une derrière, à 5,2 mm du bord gauche de la carte. Deux vis chacune.", "One in front, one behind, 5.2 mm from the left edge of the board. Two screws each.")),
    (("Une patte fine, devant à droite", "One thin leg, front right"), ("3,2 mm de large, 22 mm de haut", "3.2 mm wide, 22 mm high"), ("Entre l'interrupteur et le bouton `SWITCH`. Deux vis dans sa semelle de 9,2 mm.", "Between the power switch and the `SWITCH` button. Two screws in its 9.2 mm foot.")),
]


# ───────────── relectures ─────────────
@cache
def nomenclature():
    lignes = list(csv.DictReader(io.StringIO((FAB / "BOM_SwitchTrack_v1.0.csv").read_text(encoding="utf-16")), delimiter="\t"))
    return {d.strip(): l for l in lignes for d in l["Designator"].split(",") if d.strip()}, len([l for l in lignes if l["Designator"]])


@cache
def gerber(nom):
    with zipfile.ZipFile(FAB / "Gerber_SwitchTrack_v1.0.zip") as z:
        return z.read(nom).decode("utf-8", "replace")


@cache
def verifie():
    net = json.loads((FAB / "Netlist_SwitchTrack_v1.0.net").read_text(encoding="utf-8"))["components"].values()
    u1 = next({n: b["net"] for n, b in c["pinInfoMap"].items()} for c in net if c["props"]["Designator"] == "U1")
    for b in BROCHES:
        if len(b) > 1 and b[2] is not None:
            pin = PASTILLES[b[0].split()[0]]
            assert (u1[pin] or "") == b[2], f"{b[0]} : la netlist dit {u1[pin]}, le tableau {b[2]}"
    reperes, refs = nomenclature()
    comptes = [r for f in FONCTIONS for r in f[2].split()]
    assert sorted(comptes) == sorted(reperes) and len(comptes) == 189 and refs == 87, \
        (set(reperes) ^ set(comptes), len(comptes), refs)
    vernis = gerber("Gerber_TopSolderMaskLayer.GTS")
    bloc = re.search(r"G54D11\*(.*?)G54D12\*", vernis, re.S)[1]
    trous = [(int(x) / 1e5, int(y) / 1e5) for x, y in re.findall(r"X(\d+)Y(\d+)D03", bloc)]
    assert len(trous) == len(POINTS) == 10
    for nom, x, y, *_ in POINTS:
        assert any(abs(x - a) < .02 and abs(y - b) < .02 for a, b in trous), f"{nom} n'est pas en ({x} ; {y})"
    return True


# ───────────── les tableaux ─────────────
def tableau(nom, doc):
    verifie()
    k = 0 if doc.l == "fr" else 1
    t = lambda x: x if isinstance(x, str) else x[k]
    v = lambda s: s if k else s
    nb = lambda x: f"{x:.1f}".replace(".", "," if k == 0 else ".")
    T = doc.tableau
    if nom == "broches":
        return T([t(("Broche", "Pin")), t(("Signal", "Signal")), t(("Sens", "Direction")), t(("Rôle", "Role")), t(("Remarque", "Note"))],
                 [[t(b[0])] if len(b) == 1 else [f"`{b[0].split()[0]}`" + (" ◆" if "◆" in b[0] else ""), f"`{b[1]}`" if b[1] else "", t(b[3]), t(b[4]), t(b[5])] for b in BROCHES], "broches")
    if nom == "points":
        return T([t(("Gravure", "Marking")), "x ; y (mm)" if not k else "x, y (mm)", t(("Ce que c'est", "What it is")), t(("Où", "Where")), t(("Valeur attendue", "Expected"))],
                 [[f"`{p[0]}`", f"{nb(p[1])} ; {nb(p[2])}" if not k else f"{nb(p[1])}, {nb(p[2])}", t(p[4]), t(p[5]), t(p[6])] for p in POINTS], "points")
    if nom == "points-liaisons":
        return T([t(("Gravure", "Marking")), "x ; y (mm)" if not k else "x, y (mm)", t(("Liaison", "Net")), t(("Ce que c'est", "What it is")), t(("Valeur attendue", "Expected"))],
                 [[f"`{p[0]}`", f"{nb(p[1])} ; {nb(p[2])}" if not k else f"{nb(p[1])}, {nb(p[2])}", f"`{p[3]}`", t(p[4]), t(p[6])] for p in POINTS], "points")
    if nom == "voyants":
        return T(["LED", t(("Couleur", "Colour")), t(("Commandée par", "Driven by")), t(("Ce qu'elle dit", "What it says"))],
                 [[f"`{a}`", t(b), t(c), t(d)] for a, b, c, d in VOYANTS], "voyants")
    if nom == "commandes":
        return T([t(("Gravure", "Marking")), t(("Repère", "Part")), t(("Rôle", "Role"))], [[f"`{a}`", f"`{b}`", t(c)] for a, b, c in COMMANDES])
    if nom == "connecteurs":
        return T([t(("Borne", "Terminal")), t(("Signal", "Signal")), t(("Usage", "Use"))],
                 [[t(c[0])] if len(c) == 1 else [f"`{c[0]}`" if c[0] else "", t(c[1]), t(c[2])] for c in CONNECTEURS], "connecteurs")
    if nom.startswith("valeurs-"):
        return T([t(("Grandeur", "Quantity")), t(("Valeur", "Value")), t(("Remarque", "Note"))], [[t(x) for x in r] for r in VALEURS[nom[8:]]], "valeurs")
    if nom == "valeurs":
        titres = {"alimentation": ("Alimentation", "Power"), "verin": ("Vérin", "Actuator"), "entrees": ("Entrées", "Inputs"), "charge": ("Charge", "Charging")}
        return T([t(("Grandeur", "Quantity")), t(("Valeur", "Value")), t(("Remarque", "Note"))],
                 [r for n, l in VALEURS.items() for r in [[t(titres[n])]] + [[t(x) for x in r] for r in l]], "valeurs")
    if nom == "protections":
        return T([t(("Contre", "Against")), t(("Organe", "Part")), t(("Action", "Action"))], [[t(a), b.replace(" à ", " to ") if k else b, t(c)] for a, b, c in PROTECTIONS])
    if nom == "fonctions":
        return T([t(("Fonction", "Function")), t(("Pièces principales", "Main parts")), t(("Composants", "Parts"))],
                 [[t(a), t(b), str(len(c.split()))] for a, b, c in FONCTIONS] + [[t(("**Total**", "**Total**")), t(("87 références, 185 composants dessus et 4 dessous", "87 part numbers, 185 parts on top and 4 underneath")), "**189**"]], "fonctions")
    if nom == "orientations":
        return T([t(("Pièces", "Parts")), t(("Sens attendu", "Expected orientation"))], [[t(a), t(b)] for a, b in ORIENTATIONS])
    if nom == "revisions":
        return T([t(("Date", "Date")), t(("Ce qui a changé", "What changed"))], [[t(a), t(b)] for a, b in REVISIONS], "revisions")
    if nom == "support":
        return T([t(("Partie", "Part")), t(("Cotes", "Dimensions")), t(("Détail", "Detail"))], [[t(x) for x in r] for r in SUPPORT])
    raise KeyError(nom)


# ───────────── les dessins ─────────────
@cache
def marquage():
    """Le marquage du dessus de la carte, tiré du Gerber : {largeur de trait: chemin SVG}, et ses aplats."""
    diam, chemins, aplats, d, dedans = {}, {}, [], None, False
    x = y = 0.0
    for l in gerber("Gerber_TopSilkscreenLayer.GTO").splitlines():
        if m := re.match(r"%ADD(\d+)C,([\d.]+)\*%", l):
            diam[m[1]] = float(m[2])
        elif m := re.match(r"G54D(\d+)\*", l):
            d = m[1]
        elif l == "G36*":
            dedans = True
            aplats.append("")
        elif l == "G37*":
            dedans = False
        elif m := re.match(r"G0([123])X(-?\d+)Y(-?\d+)(?:I(-?\d+)J(-?\d+))?D0([12])\*", l):
            a, b = int(m[2]) / 1e5, 60 - int(m[3]) / 1e5
            if m[6] == "2":
                bout = f"M{a:.2f} {b:.2f}"
            elif m[1] == "1":
                bout = f"L{a:.2f} {b:.2f}"
            else:
                i, j = int(m[4] or 0) / 1e5, int(m[5] or 0) / 1e5
                r = (i * i + j * j) ** .5
                if abs(a - x) < .005 and abs(b - y) < .005:  # un cercle entier : deux demi-arcs
                    bout = f"a{r:.2f} {r:.2f} 0 1 0 {2 * i:.2f} {-2 * j:.2f}a{r:.2f} {r:.2f} 0 1 0 {-2 * i:.2f} {2 * j:.2f}"
                else:
                    import math
                    cx, cy = x + i, y - j
                    a0, a1 = math.atan2(-(y - cy), x - cx), math.atan2(-(b - cy), a - cx)
                    tour = (a1 - a0) % (2 * math.pi) if m[1] == "3" else (a0 - a1) % (2 * math.pi)
                    bout = f"A{r:.2f} {r:.2f} 0 {int(tour > math.pi)} {0 if m[1] == '3' else 1} {a:.2f} {b:.2f}"
            if dedans:
                aplats[-1] += bout
            else:
                chemins[diam[d]] = chemins.get(diam[d], "") + bout
            x, y = a, b
    return chemins, aplats


@cache
def pastilles():
    f = json.loads(gerber("FlyingProbeTesting.json"))["pins"]
    c = {n: i for i, n in enumerate(f["fields"])}
    out = []
    for r in f["rows"]:
        if r[c["LAYER"]] != "T":
            continue
        w, h, a = r[c["PAD_SIZEX"]] * .0254, r[c["PAD_SIZEY"]] * .0254, r[c["PAD_ANGLE"]]
        out.append((r[c["PIN_X"]] * .0254, 60 - r[c["PIN_Y"]] * .0254, w, h, a, r[c["PAD_SHAPE"]]))
    return out


# où poser chaque étiquette : décalage en mm depuis le point, et ancrage du texte
ETIQUETTES = {"GND": (103.5, 48.46), "USB": (-9.5, 54.35), "BUS": (103.5, 30.45), "3V3": (-9.5, 12.10), "VBAT": (36.5, 64), "SYS": (-9.5, 45.40), "EN": (27, 64),
              "B+": (55.96, -4), "MID": (103.5, 20.22), "B-": (26.19, -4)}


def dessin(nom, doc):
    return {"points": points_de_test, "support": support}[nom](doc)


def points_de_test(doc):
    chemins, aplats = marquage()
    s = ['<svg viewBox="-19 -8.5 135 73" xmlns="http://www.w3.org/2000/svg" style="width:var(--l)" font-family="JetBrains Mono" font-size="3">']
    s.append('<rect x="0" y="0" width="100" height="60" rx="3" fill="#fff" stroke="#111" stroke-width=".35"/>')
    s.append('<g fill="#dcdcdc">')
    for x, y, w, h, a, f in pastilles():
        rx = min(w, h) / 2 if f in ("O", "C") else 0
        if w < 90:
            s.append(f'<rect x="{x - w / 2:.2f}" y="{y - h / 2:.2f}" width="{w:.2f}" height="{h:.2f}"' + (f' rx="{rx:.2f}"' if rx else "") + (f' transform="rotate({-a} {x:.2f} {y:.2f})"' if a % 180 else "") + "/>")
    s.append('</g><g fill="none" stroke="#8a8a8a" stroke-linecap="round" stroke-linejoin="round">')
    s += [f'<path stroke-width="{w:.2f}" d="{d}"/>' for w, d in chemins.items()]
    s.append('</g><g fill="#8a8a8a">' + "".join(f'<path d="{a}Z"/>' for a in aplats) + "</g>")
    s.append('<g fill="#fff" stroke="#111" stroke-width=".3">' + "".join(f'<circle cx="{x}" cy="{y}" r="1.6"/>' for x in (4, 96) for y in (3.5, 56.5)) + "</g>")
    for n, x, y, *_ in POINTS:
        ex, ey = ETIQUETTES[n]
        Y, EY = 60 - y, 60 - ey
        horizontal = abs(ey - y) < .01
        fort = n in ("B+", "MID", "B-")
        bout = (ex - .8 if ex > x else ex + 1) if horizontal else x
        s.append(f'<path d="M{x} {Y}L{bout} {EY + (0 if horizontal else (.9 if EY < Y else -3))}" stroke="#fff" stroke-width="1.1"/><path d="M{x} {Y}L{bout} {EY + (0 if horizontal else (.9 if EY < Y else -3))}" stroke="#111" stroke-width=".3"/>')
        s.append(f'<circle cx="{x}" cy="{Y}" r="1.15" fill="{"#111" if fort else "#fff"}" stroke="#111" stroke-width=".45"/>')
        anc = "middle" if not horizontal else "start" if ex > x else "end"
        s.append(f'<text x="{ex}" y="{EY + (1.05 if horizontal else 0)}" text-anchor="{anc}" font-weight="{700 if fort else 500}">{n}</text>')
    return "".join(s) + "</svg>"


def support(doc):
    """Vue de dessus et vue de face du support, aux cotes de tools/pupitre/maquette.js (repère de la carte)."""
    v = (lambda s: s) if doc.l == "fr" else (lambda s: s.replace(",", "."))
    s = ['<svg viewBox="-22 -14 154 118" xmlns="http://www.w3.org/2000/svg" style="width:var(--l)" font-family="Instrument Sans" font-size="3.1" fill="none" stroke="#111" stroke-width=".35">']
    Y = lambda y: 60 - y
    pts = lambda l: "M" + "L".join(f"{x} {Y(y):.2f}" for x, y in l) + "Z"
    ext = [(-2.6, -3), (91, -3), (91, -.4), (103.2, -.4), (103.2, 60.8), (91, 60.8), (91, 63), (-2.6, 63)]
    trou = [(8, 3.2), (8, 58.8), (91.6, 58.8), (91.6, 52.7), (100.2, 52.7), (100.2, 6.7), (91.6, 6.7), (91.6, 3.2)]
    s.append(f'<path d="{pts(ext)}{pts(trou)}" fill="#e6e6e6" fill-rule="evenodd"/>')
    for x0, x1, y0, y1 in [(184.5, 198.5, 361.9, 367.7), (184.5, 198.5, 426.4, 432.2), (238.7, 247.9, 361.9, 367.7)]:
        a, b, c, d = x0 - 179.3, x1 - 179.3, y0 - 367.05, y1 - 367.05
        s.append(f'<rect x="{a:.2f}" y="{Y(d):.2f}" width="{b - a:.2f}" height="{d - c:.2f}" fill="#bdbdbd"/>')
    for x in (4, 96):
        for y in (3.5, 56.5):
            s.append(f'<circle cx="{x}" cy="{Y(y)}" r="1.6" fill="#fff"/>')
    s.append(f'<rect x="0" y="0" width="100" height="60" rx="3" stroke-dasharray="1.6 1.2" stroke="#777" stroke-width=".25"/>')
    fl = "stroke-width='.22' marker-start='url(#f)' marker-end='url(#f)'"
    s.insert(1, '<defs><marker id="f" viewBox="0 0 6 6" refX="6" refY="3" markerWidth="9" markerHeight="9" orient="auto-start-reverse"><path d="M0 1L6 3L0 5Z" fill="#111" stroke="none"/></marker></defs>')

    def h(x0, x1, y, txt, de):  # une cote horizontale, ses deux rappels partant de y = de
        s.append(f"<path d='M{x0} {de}V{y - .8 if y < de else y + .8}M{x1} {de}V{y - .8 if y < de else y + .8}' stroke-width='.15' stroke='#777'/><path d='M{x0} {y}H{x1}' {fl}/>"
                 f"<text x='{(x0 + x1) / 2}' y='{y - .9}' text-anchor='middle' fill='#111' stroke='none'>{v(txt)}</text>")

    def vv(y0, y1, x, txt, de):
        s.append(f"<path d='M{de} {y0}H{x + .8 if x > de else x - .8}M{de} {y1}H{x + .8 if x > de else x - .8}' stroke-width='.15' stroke='#777'/><path d='M{x} {y0}V{y1}' {fl}/>"
                 f"<text x='{x + 1.2 if x > de else x - 1.2}' y='{(y0 + y1) / 2 + 1}' text-anchor='{'start' if x > de else 'end'}' fill='#111' stroke='none'>{v(txt)}</text>")
    h(4, 96, -6.5, "92", 3.5)
    h(-2.6, 103.2, -11, "105,8", 0)
    vv(3.5, 56.5, 109, "53", 96)
    vv(-.8, 60.4, 118, "61,2", 103.2)
    vv(-3, 63, -8, "66", -2.6)
    # vue de face : z vers le haut, 0 = dessus de la carte, devant (y = -3) face à nous
    Z = lambda z: 90 - z
    s.append(f'<rect x="-2.6" y="{Z(-1.86):.2f}" width="105.8" height="3" fill="#e6e6e6"/>')
    s.append(f'<rect x="0" y="{Z(0)}" width="100" height="1.6" fill="#fff" stroke-dasharray="1.6 1.2" stroke="#777" stroke-width=".25"/>')
    s.append(f'<rect x="-2.6" y="{Z(-.15):.2f}" width="93.6" height="1.75" fill="#e6e6e6"/>')
    for x0, x1, a, b in [(5.2, 19.2, 5.2, 19.2), (62.4, 65.6, 59.4, 68.6)]:
        s.append(f'<rect x="{x0}" y="{Z(16.7):.2f}" width="{x1 - x0:.2f}" height="21.56" fill="#e6e6e6"/><rect x="{a}" y="{Z(17.2):.2f}" width="{b - a:.2f}" height="1.8" fill="#bdbdbd"/>')
    s.append(f'<path d="M-6 {Z(17.2):.2f}H108" stroke="#777" stroke-width=".2" stroke-dasharray="4 1 1 1"/>')
    vv(round(Z(17.2), 2), round(Z(-4.86), 2), 112, "22", 103.2)
    vv(round(Z(17.2), 2), round(Z(0), 2), -8, "17,2", -2.6)
    h(5.2, 19.2, round(Z(-4.86) + 5.5, 2), "14", round(Z(-4.86), 2))
    y = round(Z(-4.86) + 5.5, 2)  # trop étroite pour porter son nombre entre ses flèches
    s.append(f"<path d='M62.4 {y - 5.5}V{y + .8}M65.6 {y - 5.5}V{y + .8}' stroke-width='.15' stroke='#777'/><path d='M57.4 {y}H62.4' stroke-width='.22' marker-end='url(#f)'/><path d='M76 {y}H65.6' stroke-width='.22' marker-end='url(#f)'/>"
             f"<text x='70' y='{y - .9}' fill='#111' stroke='none'>{v('3,2')}</text>")
    return "".join(s) + "</svg>"
