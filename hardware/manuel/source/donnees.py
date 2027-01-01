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
    ("IO16", "N_FAULT", "N_FAULT", E, ("Défaut du pont en H", "H-bridge fault"), ("0 = défaut", "0 = fault")),
    ("IO36", "I_SENSE", "I_SENSE", M, ("Courant du vérin", "Actuator current"), ("2,2 V par ampère", "2.2 V per ampere")),
    (("Alimentation et charge", "Power and charging"),),
    ("IO39", "VBAT_SENSE", "VBAT_SENSE", M, ("Tension des deux accus", "Voltage of both cells"), ("tension réelle ÷ 5,545", "actual voltage ÷ 5.545")),
    ("IO32", "CELL_SENSE", "CELL_SENSE", M, ("Tension de l'accu du bas", "Voltage of the lower cell"), ("tension réelle ÷ 2", "actual voltage ÷ 2")),
    ("IO34", "BUS_SENSE", "BUS_SENSE", M, ("Tension du `BUS`, celle du vérin", "`BUS` voltage, the actuator's"), ("tension réelle ÷ 5,545", "actual voltage ÷ 5.545")),
    ("IO35", "USB_SENSE", "USB_SENSE", E, ("Câble USB branché", "USB cable plugged in"), ("1 = branché", "1 = plugged in")),
    ("IO33", "CC_SENSE", "CC_SENSE", M, ("Courant annoncé par la prise USB", "Current the USB port announces"), ("moyenne des deux broches `CC`", "average of the two `CC` pins")),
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
    ("IO12 ◆", "LED_WIFI", "LED_WIFI", S, ("`WIFI`, verte", "`WIFI`, green"), ("1 = allumée. Doit rester à 0 au démarrage.", "1 = on. Must stay at 0 during start-up.")),
    ("IO13", "LED_DIR", "LED_DIR", S, ("`LEFT`, verte, et `RIGHT`, jaune", "`LEFT`, green, and `RIGHT`, yellow"), ("0 = `LEFT`, 1 = `RIGHT`, en l'air = éteintes", "0 = `LEFT`, 1 = `RIGHT`, floating = both off")),
    ("IO15 ◆", "LED_STAT", "LED_STAT", S, ("`ERR`, rouge, et `TRAIN`, blanche", "`ERR`, red, and `TRAIN`, white"), ("0 = `ERR`, 1 = `TRAIN`, en l'air = éteintes", "0 = `ERR`, 1 = `TRAIN`, floating = both off")),
    (("Programmation", "Programming"),),
    ("IO1", "TXD", "TXD", S, ("Vers l'ordinateur", "To the computer"), ("par le convertisseur `CP2102N`", "through the `CP2102N` converter")),
    ("IO3", "RXD", "RXD", E, ("Depuis l'ordinateur", "From the computer"), ("par le convertisseur `CP2102N`", "through the `CP2102N` converter")),
    ("IO0 ◆", "", None, E, ("Bouton `BOOT`", "`BOOT` button"), ("0 au démarrage = programmation", "0 at start-up = programming")),
    ("EN", "", "EN", E, ("Bouton `RESET`", "`RESET` button"), ("0 = ESP32 à l'arrêt", "0 = ESP32 halted")),
    ("IO22", "", "", ("", ""), ("Libre, non reliée", "Free, not connected"), ("", "")),
    ("IO23", "", "", ("", ""), ("Libre, non reliée", "Free, not connected"), ("", "")),
]
PASTILLES = {"IO36": "4", "IO39": "5", "IO34": "6", "IO35": "7", "IO32": "8", "IO33": "9", "IO25": "10", "IO26": "11", "IO27": "12", "IO14": "13", "IO12": "14",
             "IO13": "16", "IO15": "23", "IO2": "24", "IO0": "25", "IO4": "26", "IO16": "27", "IO17": "28", "IO5": "29", "IO18": "30", "IO19": "31", "IO21": "33",
             "IO3": "34", "IO1": "35", "IO22": "36", "IO23": "37", "EN": "3"}

# ───────────── les points de test : nom gravé, x, y, liaison, ce que c'est, où, valeur attendue ─────────────
POINTS = [
    ("GND", 90.60, 48.46, "GND", ("La masse, référence des mesures.", "Ground, the reference for every reading."), ("À droite, sous le bornier `ACTUATOR`.", "On the right, below the `ACTUATOR` terminal."), ("0 V", "0 V")),
    ("USB", 9.05, 54.35, "VBUS_C", ("L'arrivée 5 V de la prise USB-C.", "The 5 V input from the USB-C socket."), ("En haut à gauche, zone BATTERY CHARGER.", "Top left, BATTERY CHARGER zone."), ("4,75 à 5,25 V", "4.75 to 5.25 V")),
    ("BUS", 86.98, 30.45, "MAIN_BUS", ("L'alimentation générale de la carte.", "The board's main supply."), ("À droite, près du gros condensateur.", "On the right, next to the large capacitor."), ("6,2 à 6,6 V sur USB sans accus, 6,0 à 8,5 V avec", "6.2 to 6.6 V on USB without cells, 6.0 to 8.5 V with them")),
    ("3V3", 15.85, 12.10, "3.3V", ("L'alimentation de l'ESP32.", "The ESP32 supply."), ("En bas à gauche, zone 3.3V SUPPLY.", "Bottom left, 3.3V SUPPLY zone."), ("3,2 à 3,45 V", "3.2 to 3.45 V")),
    ("VBAT", 34.15, 22.95, "BATT_BUS", ("Les accus, après les fusibles et l'anti-inversion.", "The cells, after the fuses and reverse protection."), ("Zone INPUT PROTECTION.", "INPUT PROTECTION zone."), ("6,0 à 8,4 V", "6.0 to 8.4 V")),
    ("SYS", 16.20, 45.40, "CHG_SYS", ("La sortie du chargeur, avant le fusible électronique : elle alimente toute la carte.", "The charger output, before the electronic fuse: it powers the whole board."), ("Zone BATTERY CHARGER.", "BATTERY CHARGER zone."), ("celle du `BUS`, à 0,1 V près", "same as `BUS`, within 0.1 V")),
    ("EN", 28.01, 39.20, "EN", ("La remise à zéro de l'ESP32. Ne sert pas à la mise en service.", "The ESP32 reset line. Not used during commissioning."), ("Juste à droite de l'ESP32.", "Just right of the ESP32."), ("3,3 V en marche", "3.3 V when running")),
    ("B+", 55.96, 20.01, "TP_B+", ("Le plus de l'accu du haut, à travers 1 kΩ.", "Positive end of the upper cell, through 1 kΩ."), ("À gauche du bouton BOOT, contre le cadre PROGRAMMING.", "Left of the BOOT button, next to the PROGRAMMING frame."), ("6,0 à 8,4 V, le total des accus", "6.0 to 8.4 V, the total of both cells")),
    ("MID", 98.20, 21.20, "TP_MID", ("Le point milieu des deux accus, à travers 1 kΩ.", "The midpoint between the two cells, through 1 kΩ."), ("Au bord droit de la carte, à droite du cadre BALANCER 1, juste au-dessus de la patte d'accu.", "At the right edge of the board, right of the BALANCER 1 frame, just above the cell pad."), ("3,0 à 4,2 V, l'accu du bas", "3.0 to 4.2 V, the lower cell")),
    ("B-", 31.55, 19.35, "TP_B-", ("Le moins de l'accu du bas, à travers 1 kΩ.", "Negative end of the lower cell, through 1 kΩ."), ("Sous `VBAT`, au bas du cadre INPUT PROTECTION.", "Below `VBAT`, at the bottom of the INPUT PROTECTION frame."), ("≈ 0 V, protection fermée", "≈ 0 V, protection closed")),
]

VOYANTS = [
    ("POWER", ("blanche", "white"), ("le 3,3 V", "the 3.3 V rail"), ("La carte est alimentée, interrupteur sur ON.", "The board is powered, switch on ON.")),
    ("CHARGE", ("rouge", "red"), ("le chargeur", "the charger"), ("Fixe : charge en cours. Clignote ou éteinte : charge non autorisée, finie, ou défaut (accu absent, température, durée).", "Steady: charging. Blinking or off: charge not allowed, finished, or a fault (missing cell, temperature, time-out).")),
    ("WIFI", ("verte", "green"), ("l'ESP32, IO12", "the ESP32, IO12"), ("La liaison avec le serveur.", "The link to the server.")),
    ("TRAIN", ("blanche", "white"), ("l'ESP32, IO15 à 1", "the ESP32, IO15 at 1"), ("Le passage d'un train.", "A train passing.")),
    ("ERR", ("rouge", "red"), ("l'ESP32, IO15 à 0", "the ESP32, IO15 at 0"), ("Un défaut : vérin, accus ou charge.", "A fault: actuator, cells or charging.")),
    ("LEFT", ("verte", "green"), ("l'ESP32, IO13 à 0", "the ESP32, IO13 at 0"), ("La table est à gauche, voie directe.", "The table is on the left, straight track.")),
    ("RIGHT", ("jaune", "yellow"), ("l'ESP32, IO13 à 1", "the ESP32, IO13 at 1"), ("La table est à droite, voie déviée.", "The table is on the right, diverging track.")),
]

COMMANDES = [
    ("OFF / ON", "SW3", ("Interrupteur général. Sur OFF, le `BUS` et le 3,3 V sont coupés : l'ESP32 est arrêté, l'ordinateur ne voit pas la carte et aucune charge n'est possible.", "Main switch. On OFF, the `BUS` and the 3.3 V rail are cut: the ESP32 is stopped, the computer cannot see the board and no charging is possible.")),
    ("SWITCH", "SW4", ("Change de voie sur place. Appuis longs : réarmer, Bluetooth, tout effacer. Lu sur IO4.", "Changes track on the spot. Long presses: re-arm, Bluetooth, erase everything. Read on IO4.")),
    ("BOOT", "SW2", ("Maintenu au démarrage, il met l'ESP32 en programmation. Inutile en temps normal : l'ordinateur le fait seul.", "Held at start-up, it puts the ESP32 in programming mode. Rarely needed: the computer does it by itself.")),
    ("RESET", "SW1", ("Redémarre l'ESP32.", "Restarts the ESP32.")),
]

CONNECTEURS = [
    (("USB-C (`USB1`)", "USB-C (`USB1`)"),),
    ("", ("5 V", "5 V"), ("Alimentation, charge des accus, programmation. Adaptateur USB-C de 3 A conseillé.", "Power, cell charging, programming. A 3 A USB-C adapter is recommended.")),
    (("`BUTTONS` (`J2`) : JST XH, 4 contacts, pas de 2,5 mm", "`BUTTONS` (`J2`): JST XH, 4 contacts, 2.5 mm pitch"),),
    ("B", ("bouton externe B", "external button B"), ("Contact vers `G`. Lu sur IO19.", "Contact to `G`. Read on IO19.")),
    ("A", ("bouton externe A", "external button A"), ("Contact vers `G`. Lu sur IO18.", "Contact to `G`. Read on IO18.")),
    ("3V", ("≈ 2,9 V", "≈ 2.9 V"), ("Pour la LED d'un bouton. 60 mA en tout, avec les deux `SENSOR`.", "For a button's LED. 60 mA in total, shared with both `SENSOR` terminals.")),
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
        (("Limite de courant USB, typique", "USB current limit, typical"), ("0,5, 1,3 ou 2,45 A", "0.5, 1.3 or 2.45 A"), ("Selon la prise : 0,5, 1,5 ou 3 A annoncés. Lu par `U22`, sans programme", "Depending on the port: 0.5, 1.5 or 3 A announced. Read by `U22`, with no program")),
        (("Deux accus en série", "Two cells in series"), ("6,0 à 8,4 V", "6.0 to 8.4 V"), ("7,4 V nominal", "7.4 V nominal")),
        (("Démarrage sur accus", "Start-up on cells"), ("≈ 6,6 V", "≈ 6.6 V"), ("Entre 6,2 et 7,1 V selon les cartes. Seuil de `U7`, qui coupe ensuite vers 6,0 V", "Between 6.2 and 7.1 V from board to board. Threshold of `U7`, which then cuts off near 6.0 V")),
        (("`BUS` sur USB, sans accus", "`BUS` on USB, without cells"), ("6,2 à 6,6 V", "6.2 to 6.6 V"), ("Fabriqué par le chargeur `U101`", "Made by the charger `U101`")),
        (("`BUS` avec des accus", "`BUS` with cells"), ("6,0 à 8,5 V", "6.0 to 8.5 V"), ("Tension des accus, sur USB comme sans", "Cell voltage, on USB or not")),
        (("Fusible électronique, toute la carte", "Electronic fuse, whole board"), ("2 A", "2 A"), ("`U7`, réglé par `R17` (1 kΩ)", "`U7`, set by `R17` (1 kΩ)")),
        (("Fusible, côté accus", "Fuse, cell side"), ("5 A", "5 A"), ("`F2`, non réarmable", "`F2`, one-shot")),
        (("Alimentation de l'ESP32", "ESP32 supply"), ("3,3 V", "3.3 V"), ("Accepté de 3,2 à 3,45 V à la mise en service", "3.2 to 3.45 V accepted during commissioning")),
        (("Consommation sur OFF", "Drain on OFF"), ("56 à 76 µA", "56 to 76 µA"), ("Prise sur les accus, environ 50 mAh par mois", "Drawn from the cells, about 50 mAh a month")),
    ],
    "verin": [
        (("Tension moyenne, avec des accus bons", "Average voltage, with good cells"), ("6 V", "6 V"), ("Sur toute prise USB, ou sans. Le programme découpe le `BUS`", "On any USB port, or none. The program pulses the `BUS`")),
        (("Tension moyenne, sans accus", "Average voltage, without cells"), ("5 V ou 4 V", "5 V or 4 V"), ("5 V sur une prise de 3 A, 4 V sur 1,5 A, mouvement refusé sur 0,5 A", "5 V on a 3 A port, 4 V on 1.5 A, move refused on 0.5 A")),
        (("Courant maximal", "Maximum current"), ("1,1 A", "1.1 A"), ("Limite réglée sur le pont `U10` par `R50`, `R51` et `R76`", "Limit set on bridge `U10` by `R50`, `R51` and `R76`")),
        (("Mesure du courant", "Current reading"), ("2,2 V/A", "2.2 V/A"), ("Sur IO36", "On IO36")),
        (("Réserve d'énergie", "Energy reserve"), ("470 µF", "470 µF"), ("`C88`", "`C88`")),
    ],
    "entrees": [
        (("Type d'entrée", "Input type"), ("contact à la masse", "contact to ground"), ("Rappel de 47 kΩ au 3,3 V, active à 0", "47 kΩ pull-up to 3.3 V, active at 0")),
        (("Filtre des détecteurs", "Detector filter"), ("≈ 0,5 ms", "≈ 0.5 ms"), ("47 kΩ et 10 nF. `carte-v1` exige ensuite 20 ms.", "47 kΩ and 10 nF. `carte-v1` then requires 20 ms.")),
        (("Alimentation des détecteurs", "Detector supply"), ("≈ 2,9 V, 60 mA en tout", "≈ 2.9 V, 60 mA in total"), ("Diode `D6`, puis fusible réarmable `R143`", "Diode `D6`, then resettable fuse `R143`")),
        (("Erreur de câblage supportée", "Wiring mistake tolerated"), ("jusqu'à 8,4 V", "up to 8.4 V"), ("Sur un fil de signal seulement", "On a signal wire only")),
    ],
    "charge": [
        (("Fin de charge", "End of charge"), ("8,4 V", "8.4 V"), ("Le programme arrête dès qu'un accu atteint 4,20 V au repos", "The program stops as soon as one cell reaches 4.20 V at rest")),
        (("Arrêt par le surveillant `U21`", "Stop by supervisor `U21`"), ("≈ 4,25 V par accu", "≈ 4.25 V per cell"), ("Entre 4,225 et 4,275 V, sans programme", "Between 4.225 and 4.275 V, with no program")),
        (("Courant de charge", "Charging current"), ("≈ 0,5 A", "≈ 0.5 A"), ("Moins sur une prise de 0,5 A, qui nourrit aussi la carte", "Less on a 0.5 A port, which also feeds the board")),
        (("Durée d'une charge complète", "Full charge time"), ("5 à 6 h", "5 to 6 h"), ("Estimation. Le programme coupe à 12 h, 24 h sur une prise de 0,5 A", "Estimate. The program cuts off at 12 h, 24 h on a 0.5 A port")),
        (("Température admise", "Allowed temperature"), ("2 à 45 °C", "2 to 45 °C"), ("Sonde `RT101`, sous la carte ; 47 °C au pire", "Sensor `RT101`, under the board; 47 °C worst case")),
        (("Courant réduit", "Reduced current"), ("sous 8 °C", "below 8 °C"), ("", "")),
        (("Charge finie à 8,0 V", "Charge ending at 8.0 V"), ("au-dessus de 33 °C", "above 33 °C"), ("Soit 4,0 V par accu", "That is 4.0 V per cell")),
        (("Équilibrage", "Balancing"), ("4,20 V par accu", "4.20 V per cell"), ("`U102` et `U103`, environ 38 mA", "`U102` and `U103`, about 38 mA")),
    ],
}

PROTECTIONS = [
    (("Surcharge, décharge profonde, court-circuit des accus", "Overcharge, deep discharge, shorted cells"), "`U20`, `Q20`, `Q21`", ("Ouvre le fil négatif des accus.", "Opens the negative side of the cells.")),
    (("Un accu trop chargé, programme en défaut", "One cell overcharged, program at fault"), "`U21`, `Q13`, `Q10`", ("Arrête le chargeur vers 4,25 V par accu, sans l'ESP32.", "Stops the charger near 4.25 V per cell, without the ESP32.")),
    (("Un accu plus chargé que l'autre", "One cell fuller than the other"), "`U102`, `U103`", ("Dérive une partie du courant de l'accu qui dépasse 4,20 V.", "Diverts part of the current of the cell above 4.20 V.")),
    (("Accu monté à l'envers", "Cell inserted backwards"), "`Q3` `Q4` `Q5` `Q6`", ("Ne relie les accus à la carte que si chacun est dans le bon sens.", "Connects the cells to the board only if both are the right way round.")),
    (("Accus trop froids ou trop chauds", "Cells too cold or too hot"), "`RT101`, `U101`", ("Réduit, puis suspend la charge.", "Reduces, then suspends the charge.")),
    (("Programme absent, bloqué ou en cours de téléversement", "Program missing, stuck or being uploaded"), "`Q7`, `Q8`, `Q9`", ("Les deux blocages de charge tiennent.", "Both charge locks hold.")),
    (("Trop de courant côté carte", "Too much current on the board side"), "`F2`, `F1`, `U7`", ("Fusible 5 A et fusible réarmable côté accus, fusible électronique de 2 A pour toute la carte.", "5 A fuse and resettable fuse on the cell side, 2 A electronic fuse for the whole board.")),
    (("Prise USB trop faible", "USB port too weak"), "`U22`, `Q11`, `Q12`", ("Ne demande jamais plus que ce que la prise annonce.", "Never draws more than the port announces.")),
    (("Points de test reliés par erreur", "Test points shorted by mistake"), "`R172` `R173` `R174`", ("1 kΩ en série : 4,2 mA au plus entre `B+`, `MID` et `B-`.", "1 kΩ in series: 4.2 mA at most between `B+`, `MID` and `B-`.")),
    (("Vérin bloqué ou en court-circuit", "Stalled or shorted actuator"), "`U10`", ("Limite le courant à 1,1 A, coupe et signale un défaut.", "Limits the current to 1.1 A, cuts off and reports a fault.")),
    (("Surtension et électricité statique", "Surge and static electricity"), "`D2` à `D5`, `D7`", ("Écrête sur l'alimentation, l'USB et les entrées.", "Clamps the supply, the USB and the inputs.")),
    (("Mauvais fil sur une entrée", "Wrong wire on an input"), "`R62` `R63` `R70` `R71`", ("4,7 kΩ en série : 8,4 V n'y font passer que 1 mA environ.", "4.7 kΩ in series: 8.4 V only drives about 1 mA through.")),
]

FONCTIONS = [
    (("Commande", "Control"), ("ESP32-WROOM-32E-N8 (`U1`), boutons `BOOT` et `RESET`", "ESP32-WROOM-32E-N8 (`U1`), `BOOT` and `RESET` buttons"), "U1 C46 C47 R2 SW1 SW2 R1 C4 R60"),
    (("USB et liaison série", "USB and serial link"), ("Prise USB-C (`USB1`), CP2102N (`U9`), protection USBLC6 (`D3`)", "USB-C socket (`USB1`), CP2102N (`U9`), USBLC6 protection (`D3`)"), "USB1 D3 R31 R32 U9 R26 R27 R77 R90 C41 C42 Q1 Q2 R24 R25"),
    (("Chargeur des accus", "Cell charger"), ("BQ25886 (`U101`), sonde 10 kΩ (`RT101`), blocages `Q7` à `Q9`, LED `CHARGE`", "BQ25886 (`U101`), 10 kΩ sensor (`RT101`), locks `Q7` to `Q9`, `CHARGE` LED"), "U101 L101 C101 C102 C103 C104 C105 C106 C107 C108 C109 C114 C11 C14 C161 C162 C163 R185 R190 R101 R102 R103 R104 R105 R106 R107 R108 RT101 LED9 D101 Q7 Q8 Q9 R146 R147 R148"),
    (("Limite du courant USB", "USB current limit"), ("LM393B (`U22`), qui lit ce que la prise annonce", "LM393B (`U22`), which reads what the port announces"), "U22 Q11 Q12 C150 C151 C159 C160 R150 R151 R152 R153 R154 R155 R157 R158 R159 R160 R161 R162 R163"),
    (("Surveillant de charge", "Charge supervisor"), ("HY2120-LB (`U21`)", "HY2120-LB (`U21`)"), "U21 D8 D9 Q10 Q13 C152 C153 C158 R164 R165 R166 R167 R187 R188 R189"),
    (("Accus et leur protection", "Cells and their protection"), ("Supports 18650 (`BT1`, `BT2`), HY2120-CB (`U20`)", "18650 holders (`BT1`, `BT2`), HY2120-CB (`U20`)"), "BT1 BT2 U20 Q20 Q21 R120 R121 R122 C120 C121 D20 D21 R172 R173 R174"),
    (("Équilibrage", "Balancing"), ("Deux HY2213-BB3A (`U102`, `U103`)", "Two HY2213-BB3A (`U102`, `U103`)"), "U102 U103 Q110 Q112 R110 R111 R112 R113 C110 C112 D110 D111 D112 D113"),
    (("Protection d'entrée et `BUS`", "Input protection and `BUS`"), ("Fusibles (`F1`, `F2`), anti-inversion (`Q3` à `Q6`), fusible électronique TPS259571 (`U7`), interrupteur (`SW3`)", "Fuses (`F1`, `F2`), reverse protection (`Q3` to `Q6`), electronic fuse TPS259571 (`U7`), switch (`SW3`)"), "F1 F2 Q3 Q4 Q5 Q6 R37 R38 R40 R140 R141 D2 U7 R19 R85 R17 R175 R176 R177 R178 R191 R192 C38 C39 C40 C131 SW3 C12 C13 C50 C51 C52 C53 C62 C63"),
    (("Alimentation 3,3 V", "3.3 V supply"), ("TPS62130 (`U4`)", "TPS62130 (`U4`)"), "U4 C18 C21 C22 C26 C27 L3 R12 R13 R14 R69"),
    (("Vérin", "Actuator"), ("DRV8876 (`U10`), réserve de 470 µF (`C88`), bornier `J1`", "DRV8876 (`U10`), 470 µF reserve (`C88`), terminal `J1`"), "U10 C88 C89 C90 C91 C92 R50 R51 R52 R61 R73 R76 R83 C60 J1"),
    (("Boutons et détecteurs", "Buttons and detectors"), ("Prises `J2` à `J4`, bouton `SWITCH` (`SW4`), protections (`D4` à `D7`, `R143`)", "Connectors `J2` to `J4`, `SWITCH` button (`SW4`), protections (`D4` to `D7`, `R143`)"), "J2 J3 J4 D4 D5 D6 D7 R143 R62 R63 R64 R65 R70 R71 R72 R74 C64 C65 C67 C68 SW4 R66 C66"),
    (("LED", "LEDs"), ("Six LED et leurs résistances ; `CHARGE` est avec le chargeur", "Six LEDs and their resistors; `CHARGE` is counted with the charger"), "LED3 LED4 LED5 LED6 LED7 LED8 R39 R42 R43 R67 R68 R84"),
    (("Mesures", "Measurements"), ("Ponts diviseurs : accus, `BUS`, USB", "Voltage dividers: cells, `BUS`, USB"), "R53 R54 C61 R144 R145 C132 R181 R182 C157 R179 R180 C156"),
]

ORIENTATIONS = [
    ("`U4` `U7` `U9` `U101`", ("Broche 1 en haut à gauche", "Pin 1 at top left")),
    ("`U10` `D3` `D4` `D5`", ("Broche 1 en bas à gauche", "Pin 1 at bottom left")),
    ("`U20` `U21` `U102` `U103`", ("Broche 1 en bas à droite", "Pin 1 at bottom right")),
    (("Transistors et diodes à 3 pattes", "3-leg transistors and diodes"), ("Patte seule à gauche ; `Q7` et `D8` à droite ; `Q8` en bas", "Single leg on the left; `Q7` and `D8` on the right; `Q8` at the bottom")),
    (("Au dos : `U22`, `Q11`, `Q12`", "Underneath: `U22`, `Q11`, `Q12`"), ("Broche 1 de `U22` vers les prises, côté antenne ; patte seule de `Q11` et `Q12` vers les prises", "Pin 1 of `U22` towards the connectors, antenna side; single leg of `Q11` and `Q12` towards the connectors")),
    ("`D2`, `D6`", ("Bague de `D2` en bas, bague de `D6` à gauche", "Band of `D2` at the bottom, band of `D6` on the left")),
    (("Toutes les LED", "All LEDs"), ("Cathode vers le bord du bas", "Cathode towards the bottom edge")),
    (("`C88`, le gros condensateur", "`C88`, the large capacitor"), ("Plus à gauche", "Positive on the left")),
    (("`U1`, l'ESP32", "`U1`, the ESP32"), ("Antenne hors de la carte, à gauche", "Antenna off the board, on the left")),
    (("USB-C et borniers", "USB-C and terminals"), ("Ouverture vers le haut", "Opening towards the top")),
]

REVISIONS = [
    (("26 décembre 2026", "26 December 2026"), ("Schéma et tracé complets : 189 composants, 113 liaisons. Double blocage de la charge.", "Complete schematic and layout: 189 parts, 113 nets. Double charge lock.")),
    (("27 décembre 2026", "27 December 2026"), ("Marquage de la carte en anglais. Fichiers de fabrication. Aucun changement électrique.", "Board markings in English. Manufacturing files. No electrical change.")),
    (("29 décembre 2026", "29 December 2026"), ("Ouvertures du vernis resserrées sur `USB1`, `U4`, `U7`, `U9` et `U101` : la bande la plus fine passe à 0,149 mm et toutes les couleurs de vernis conviennent. Point de test `MID` déplacé au bord droit, loin de `B-`. Marquage et textes du schéma nettoyés. Ailleurs, rien ne change : cuivre, perçages, contour, composants, liaisons.", "Solder-mask openings tightened on `USB1`, `U4`, `U7`, `U9` and `U101`: the thinnest bridge is now 0.149 mm and any mask colour can be used. `MID` test point moved to the right edge, away from `B-`. Board markings and schematic texts cleaned up. Elsewhere, nothing changes: copper, drills, outline, parts, nets.")),
    (("30 décembre 2026", "30 December 2026"), ("Alimentation refaite : le chargeur nourrit toute la carte, le vérin reçoit 6 V dès que les accus sont bons, même sur USB. Le sélecteur de source disparaît. Le courant USB suit ce que la prise annonce, un second surveillant arrête la charge, les points d'accus passent par 1 kΩ. Nouveau brochage de l'ESP32 : 232 composants, 130 liaisons. Forme, trous, prises, boutons et LED ne bougent pas.", "Power supply redone: the charger feeds the whole board, and the actuator gets 6 V whenever the cells are good, even on USB. The power selector is gone. The USB current follows what the port announces, a second supervisor stops the charge, the cell test points go through 1 kΩ. New ESP32 pinout: 232 parts, 130 nets. Outline, holes, connectors, buttons and LEDs do not move.")),
]

SUPPORT = [
    (("Plateau", "Frame"), ("105,8 × 66 mm, 3 mm d'épaisseur", "105.8 × 66 mm, 3 mm thick"), ("Ouvert au centre, pour laisser passer les accus. À droite, sa largeur descend à 61,2 mm, pour tenir entre les deux pieds.", "Open in the middle to clear the cells. On the right it narrows to 61.2 mm, to fit between the two legs.")),
    (("Rebord", "Rim"), ("sur trois côtés, au ras de la carte", "on three sides, flush with the board"), ("Cale la carte. Le côté des prises est libre au-delà de 24 mm.", "Locates the board. The connector side is open beyond 24 mm.")),
    (("Trous de la carte", "Board holes"), ("4 × Ø 3,2 mm, entraxe 92 × 53 mm", "4 × Ø 3.2 mm, 92 × 53 mm centres"), ("Vis M3.", "M3 screws.")),
    (("Deux pattes larges, à gauche", "Two wide legs, on the left"), ("14 mm de large, 22 mm de haut", "14 mm wide, 22 mm high"), ("Une devant, une derrière, à 5,2 mm du bord gauche de la carte. Deux vis chacune. Deux équerres de 6 mm dehors : 82,3 mm hors tout.", "One in front, one behind, 5.2 mm from the left edge of the board. Two screws each. Two 6 mm gussets outside: 82.3 mm overall.")),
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
    assert sorted(comptes) == sorted(reperes) and len(comptes) == 232 and refs == 86, \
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
                 [[t(a), t(b), str(len(c.split()))] for a, b, c in FONCTIONS] + [[t(("**Total**", "**Total**")), t(("86 références, 205 composants dessus et 27 dessous", "86 part numbers, 205 parts on top and 27 underneath")), "**232**"]], "fonctions")
    if nom == "orientations":
        return T([t(("Pièces", "Parts")), t(("Sens attendu", "Expected orientation"))], [[t(a), t(b)] for a, b in ORIENTATIONS])
    if nom == "revisions":
        return T([t(("Date", "Date")), t(("Ce qui a changé", "What changed"))], [[t(a), t(b)] for a, b in REVISIONS], "revisions")
    if nom == "support":
        return T([t(("Partie", "Part")), t(("Cotes", "Dimensions")), t(("Détail", "Detail"))], [[t(x) for x in r] for r in SUPPORT])
    raise KeyError(nom)


# ───────────── la carte, pour le schéma des points de test (docs/tools/schemas) ─────────────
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
