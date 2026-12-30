"""Le chemin de l'énergie, des deux sources jusqu'à ce qui consomme.

Trois rangs : en haut ce qui vient des accus et va au vérin, au milieu l'USB et le 3,3 V, en bas la charge.
Trait plein : la puissance. Vert : la charge. Tirets : les deux autorisations que l'ESP32 donne au chargeur.

D'où vient chaque valeur. R = hardware/RAPPORT_SwitchTrack_v1.0.md,
N = hardware/fabrication/Netlist_SwitchTrack_v1.0.net, B = la BOM à côté.

  USB-C 5 V, adaptateur 2 A         R §3 et « Ce qui reste, et pourquoi »
  0,93 A au plus pour la charge     R même tableau (R101 = 1,2 kΩ dans N)
  charge à 0,5 A environ            R §8 étape 9 (R102 = 3,9 kΩ dans N)
  6,0 à 8,4 V                       deux fois 3,00 V (R, règles de charge) et deux fois 4,20 V
  HY2120, coupure de sécurité       R §3 ; N : U20 commande Q20 et Q21, entre CELL_NEG et GND
  2 x HY2213, équilibrage           R §3 ; N : U102 sur BT1, U103 sur BT2
  Q3 à Q6, anti-inversion           R première relecture ; N : Q3 entre BATT_F et BATT_BUS
  F2 5 A, F1 3 A (maintien)         B et N : 0452005.MRL et BSMD1812-300-12V, « Hold Current:3A »
  le chargeur est après ces protections   N : U101 broches 13 et 14 sur BATT_BUS
  fusible électronique, 2 A         R §3 ; N : U7 (TPS259571) de BATT_BUS vers VBUS_BATT
  sélecteur 2,2 A                   R §3 et deuxième passe (R87 = 51 kΩ) ; N : U3, VBUS_C et VBUS_BATT
  USB en priorité                   R, IO35 : 1 = sur USB ; N : R86 et R36 polarisent MUX_PR1 depuis l'USB
  BUS : 4,8 V environ sur USB       R §8 étape 4 et §9 ; sinon la tension des accus ; N : MAIN_BUS
  1,1 A au plus, vérin 6 V          R §3 (DRV8876, U10)
  3,3 V                             R §3 (TPS62130, U4)
  capteurs 2,9 V, 60 mA             R §9 ; N : D6 puis R143 vers 3V3_EXT
  LED : six sur le 3,3 V            N : LED3 à LED8 ; la septième, CHARGE, vient du chargeur
  IO17 et IO2                       R dixième passe ; N : CHG_EN et CHG_EN2

Avant de dessiner, controle() relit dans la netlist chaque liaison tracée et chaque composant nommé.
"""
import json

import style
from moteur import DOCS, Schema, SchemaRefuse, t

# composant : (référence, {broche: signal})
PIECES = {
    "USB1": ("TYPE-C-31-M-12", {"B4A9": "VBUS_C", "A4B9": "VBUS_C"}),
    "U3": ("TPS2121", {"7": "VBUS_C", "2": "VBUS_BATT", "1": "MAIN_BUS", "8": "MAIN_BUS"}),
    "U7": ("TPS259571", {"3": "BATT_BUS", "4": "BATT_BUS", "5": "VBUS_BATT"}),
    "U10": ("DRV8876", {"11": "MAIN_BUS", "8": "OUT1", "10": "OUT2"}),
    "J1": ("KF301-5.0-2P", {"1": "OUT1", "2": "OUT2"}),
    "U4": ("TPS62130", {"10": "MAIN_BUS", "11": "MAIN_BUS", "12": "MAIN_BUS", "14": "3.3V"}),
    "U1": ("ESP32-WROOM-32E", {"2": "3.3V", "28": "CHG_EN", "24": "CHG_EN2"}),
    "U101": ("BQ25886", {"23": "VBUS_C", "13": "BATT_BUS", "14": "BATT_BUS"}),
    "Q7": ("2N7002", {"1": "CHG_EN", "3": "CHG_CE"}),
    "Q9": ("2N7002", {"1": "CHG_EN2", "3": "CHG_INH"}),
    "Q8": ("2N7002", {"1": "CHG_INH", "3": "CHG_TS"}),
    "BT1": ("BH-18650", {"2": "BATT_RAW", "1": "BATT_MID"}),
    "BT2": ("BH-18650", {"2": "BATT_MID", "1": "CELL_NEG"}),
    "F2": ("0452005.MRL", {"1": "BATT_RAW", "2": "BATT_FUSE"}),
    "F1": ("BSMD1812-300-12V", {"1": "BATT_FUSE", "2": "BATT_F"}),
    "Q3": ("AO3407A", {"3": "BATT_F", "2": "BATT_BUS"}),
    "Q4": ("AO3400A", {"2": "CELL_NEG"}), "Q5": ("AO3401A", {"2": "BATT_F"}), "Q6": ("2N7002", {"3": "Q3_G"}),
    "U20": ("HY2120", {"6": "CELL_NEG"}),
    "Q20": ("AO3400A", {"2": "CELL_NEG", "3": "PROT_D"}), "Q21": ("AO3400A", {"3": "PROT_D", "2": "GND"}),
    "U102": ("HY2213", {"3": "BATT_MID"}), "U103": ("HY2213", {"3": "CELL_NEG"}),
    "D6": ("B5819W", {"2": "3.3V", "1": "3V3_D"}), "R143": ("nSMD010", {"1": "3V3_D", "2": "3V3_EXT"}),
    "R87": ("51kΩ", {}), "R101": ("1.2kΩ", {"1": "CHG_ILIM"}), "R102": ("3.9kΩ", {"1": "CHG_ICHG"}),
    **{f"LED{i}": ("KT-", {}) for i in range(3, 9)},
}


def controle():
    net = json.loads((DOCS.parent / "hardware/fabrication/Netlist_SwitchTrack_v1.0.net").read_text(encoding="utf-8"))
    pieces = {c["props"].get("Designator"): c for c in net["components"].values()}
    fautes = []
    for repere, (nom, broches) in PIECES.items():
        c = pieces.get(repere)
        noms = [c["props"].get(k, "") for k in ("Name", "Manufacturer Part")] if c else []
        if not any(m.startswith(nom) for m in noms):
            fautes.append(f"{repere} : « {' / '.join(noms)} » dans la netlist, « {nom} » ici")
            continue
        fautes += [f"{repere} broche {b} : « {c['pinInfoMap'][b]['net']} » dans la netlist, « {signal} » ici"
                   for b, signal in broches.items() if c["pinInfoMap"][b]["net"] != signal]
    if fautes:
        raise SchemaRefuse("energie : la carte a changé\n  - " + "\n  - ".join(fautes))


# Les colonnes (bord gauche, largeur) et les rangs (milieu).
SOURCE, CHOIX, ETAGE, USAGE = (14, 208), (302, 128), (532, 122), (730, 136)
HAUT, MILIEU, BAS = 52, 234, 346
H = 56                          # une boîte de deux lignes


def accus(s):
    """Les deux accus en série et ce qui les protège."""
    x, l = SOURCE
    b = s.boite(x, style.BORDURE, l, 164)
    g, d = x + style.MARGE, x + l - style.MARGE
    s.texte(g, b.y + 27, t("Deux accus 18650", "Two 18650 cells"), "titre", gras=True)
    # deux cylindres de 65 x 18 mm, à l'échelle, bout à bout : plus vers moins
    long, haut, y = 72, 20, b.y + 40
    metal = s.degrade("métal1", "métal2")
    s.brut(f'<path d="M{g + long} {y + haut / 2} H{d}" stroke="var(--arête)" stroke-width="{style.LIAISON}"/>')
    for i, a in enumerate((g, d - long - 4)):
        s.objet(a + long, y + 6, 4, haut - 12, "arête", "arête", rayon=1, ombre=False, nom=f"borne {i + 1}", controle=False)
        s.objet(a, y, long, haut, metal, "arête", rayon=3, ombre=False, nom=f"accu {i + 1}", controle=False)
        for signe, cx in (("−", a + 11), ("+", a + long - 11)):
            s.texte(cx, y + haut / 2, signe, couleur="second", gras=True, ancre="m", autour=True)
    s.filet(g, b.y + 74, d, b.y + 74)
    for i, (role, piece) in enumerate((
            (t("Coupure de sécurité", "Safety cut-off"), "`HY2120`"),
            (t("Équilibrage", "Balancing"), "2 × `HY2213`"),
            (t("Anti-inversion", "Reverse polarity"), t("`Q3` à `Q6`", "`Q3` to `Q6`")),
            (t("Fusibles", "Fuses"), t("5 A et 3 A", "5 A and 3 A")))):
        s.texte(g, b.y + 94 + i * 18, role, couleur="second")
        s.texte(d, b.y + 94 + i * 18, piece, couleur="second", ancre="d")
    return b


def dessin(s):
    controle()
    carte = lambda col, cy, titre, lignes, h=H: s.boite(col[0], cy - h / 2, col[1], h, titre, lignes)

    pile = accus(s)
    usb = s.boite(62, MILIEU - H / 2, SOURCE[0] + SOURCE[1] - 62, H, "USB-C", ["5 V, 2 A"])
    chargeur = carte(SOURCE, BAS, t("Chargeur", "Charger"), ["`BQ25886` · `U101`"])
    fusible = s.boite(CHOIX[0], HAUT - 38, CHOIX[1], 76)        # un nom sur deux lignes
    for y, mot, titre in ((-13, t("Fusible", "Electronic"), True), (7, t("électronique", "fuse"), True), (26, "`TPS259571` · `U7`", False)):
        s.texte(fusible.x + style.MARGE, HAUT + y, mot, "titre" if titre else "texte", couleur="encre" if titre else "second", gras=titre)
    choix = carte(CHOIX, MILIEU, t("Sélecteur", "Selector"), [t("USB en priorité", "USB first"), "`TPS2121` · `U3`"], 76)
    pont = carte(ETAGE, HAUT, t("Pont en H", "H-bridge"), ["`DRV8876` · `U10`"])
    regul = carte(ETAGE, MILIEU, t("Régulateur", "Regulator"), ["`TPS62130` · `U4`"])
    verin = carte(USAGE, HAUT, t("Vérin", "Actuator"), ["6 V"])
    capteurs = carte(USAGE, MILIEU, t("Capteurs", "Sensors"), [t("2,9 V, 60 mA max", "2.9 V, 60 mA max")])
    led = carte(USAGE, BAS, t("LED", "LEDs"), [t("six sur sept", "six of seven")])
    esp = carte(ETAGE, BAS, "ESP32", ["`U1`"])

    # Les deux sources, jusqu'au sélecteur
    val = lambda x, y, fr, ancre="m": s.texte(x, y, t(fr, fr.replace(",", ".").replace(" à ", " to ")), ancre=ancre)
    s.lien([usb.d(), choix.g()], "puissance")
    val((usb.x2 + choix.x) / 2, MILIEU - 9, "5 V")
    s.lien([pile.d(HAUT), fusible.g()], "puissance")
    val((pile.x2 + fusible.x) / 2, HAUT - 9, "6,0 à 8,4 V")
    s.lien([fusible.b(), choix.h()], "puissance")
    val(fusible.cx + 11, (fusible.y2 + choix.y) / 2 + 5, "2 A max", "g")

    # Le BUS, et ses deux usages
    xb = ETAGE[0] - 24
    s.lien([choix.d(), (xb, MILIEU)], "puissance", fleche=None)
    s.lien([(xb, MILIEU), regul.g()], "puissance")
    s.lien([(xb, MILIEU), (xb, HAUT), pont.g()], "puissance")
    s.noeud(xb, MILIEU)
    val((choix.x2 + xb - 3) / 2, MILIEU - 9, "2,2 A max")
    y = (pont.y2 + regul.y) / 2
    s.texte(xb + 14, y - 13, "BUS", "titre", gras=True)
    s.lignes(xb + 14, y + 7, [t("≈ 4,8 V sur USB", "≈ 4.8 V on USB"), t("6,0 à 8,4 V sur accus", "6.0 to 8.4 V on cells")], couleur="second")
    s.lien([pont.d(), verin.g()], "vérin")
    val((pont.x2 + verin.x) / 2, HAUT - 9, "1,1 A max")

    # Le 3,3 V
    x3 = USAGE[0] - 24
    s.lien([regul.d(), (x3, MILIEU)], "puissance", fleche=None)
    s.lien([(x3, MILIEU), capteurs.g()], "puissance")
    s.lien([(x3, MILIEU), (x3, BAS), led.g()], "puissance")
    s.noeud(x3, MILIEU)
    val((regul.x2 + x3) / 2, MILIEU - 9, "3,3 V")
    s.lien([regul.b(), esp.h()], "puissance")
    val(regul.cx + 11, (regul.y2 + esp.y) / 2 + 5, "3,3 V", "g")

    # La charge : l'USB alimente le chargeur, le chargeur remplit les accus, l'ESP32 l'autorise
    s.lien([usb.b(), chargeur.h(usb.cx)], "puissance")
    y = (usb.y2 + chargeur.y) / 2 + 5
    val(usb.cx + 11, y, "0,93 A max", "g")
    s.lien([chargeur.h(38), pile.b(38)], "charge")
    val(49, y, "≈ 0,5 A", "g")
    for nom, y in (("IO17", BAS - 12), ("IO2", BAS + 12)):
        p = s.etiquette(esp.x, y, nom, "charge", "g")
        s.lien([p.g(), chargeur.d(y)], "charge", tirets=True)


SCHEMA = Schema("energie", hauteur=BAS + H / 2 + 18, dessin=dessin)
