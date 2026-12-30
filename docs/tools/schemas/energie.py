"""Le chemin de l'énergie, des deux sources jusqu'à ce qui consomme.

En haut, la chaîne de puissance : l'USB, le chargeur, le fusible électronique, le BUS, le vérin. Les accus sont
sur le chargeur, qui les remplit ou les laisse alimenter la carte. En dessous, le 3,3 V et ce qu'il fait vivre.
Trait plein : la puissance. Tirets verts : les deux autorisations de charge que l'ESP32 donne au chargeur.

D'où vient chaque valeur. R = hardware/RAPPORT_SwitchTrack_v1.0.md, « Les choix principaux » et « Limites d'emploi »,
N = hardware/fabrication/Netlist_SwitchTrack_v1.0.net, B = la BOM à côté. Tout est calculé.

  0,5 à 2,5 A depuis l'USB          R ; limite choisie par U22 d'après la prise (R101, R161 à R163 dans N)
  charge à 0,5 A environ            R (R102 = 3,9 kΩ dans N)
  6,0 à 8,4 V                       deux fois 3,00 V (règles de charge) et deux fois 4,20 V
  6,2 à 8,5 V à la sortie du chargeur   R ; N : CHG_SYS, puis R191 et R192, puis EFUSE_IN
  U20, coupure de sécurité          N : U20 commande Q20 et Q21, entre CELL_NEG et GND
  U21, arrêt de surcharge           N : U21 commande Q13, qui commande Q10, qui coupe CHG_EN_G
  U102 et U103, équilibrage         N : U102 sur BT1, U103 sur BT2
  Q3 à Q6, anti-inversion           N : Q3 entre BATT_F et BATT_BUS
  F2 5 A, F1 3 A (maintien)         B et N : 0452005.MRL et BSMD1812-300-12V, « Hold Current:3A »
  fusible électronique, 2 A         N : U7 (TPS259571) d'EFUSE_IN vers MAIN_BUS, sur toutes les sources
  1,1 A au plus, vérin 6 V          R (DRV8876, U10)
  capteurs 2,9 V, 60 mA             R ; N : D6 puis R143 vers 3V3_EXT
  LED : six sur le 3,3 V            N : LED3 à LED8 ; la septième, CHARGE, vient du chargeur
  IO17 et IO2                       N : CHG_EN et CHG_EN2

Avant de dessiner, controle() relit dans la netlist chaque liaison tracée et chaque composant nommé.
"""
import json

import style
from moteur import DOCS, Schema, SchemaRefuse, t

# composant : (référence, {broche: signal})
PIECES = {
    "USB1": ("TYPE-C-31-M-12", {"B4A9": "VBUS_C", "A4B9": "VBUS_C"}),
    "U7": ("TPS259571", {"3": "EFUSE_IN", "4": "EFUSE_IN", "5": "MAIN_BUS"}),
    "R191": ("0Ω", {"1": "CHG_SYS", "2": "EFUSE_IN"}), "R192": ("0Ω", {"1": "CHG_SYS", "2": "EFUSE_IN"}),
    "U10": ("DRV8876", {"11": "MAIN_BUS", "8": "OUT1", "10": "OUT2"}),
    "J1": ("KF301-5.0-2P", {"1": "OUT1", "2": "OUT2"}),
    "U4": ("TPS62130", {"10": "MAIN_BUS", "11": "MAIN_BUS", "12": "MAIN_BUS", "14": "3.3V"}),
    "U1": ("ESP32-WROOM-32E", {"2": "3.3V", "28": "CHG_EN", "24": "CHG_EN2"}),
    "U101": ("BQ25886", {"23": "VBUS_C", "13": "BATT_BUS", "14": "BATT_BUS", "15": "CHG_SYS", "16": "CHG_SYS", "8": "CHG_ILIM"}),
    "Q7": ("2N7002", {"1": "CHG_EN_G", "3": "CHG_CE"}),
    "Q9": ("2N7002", {"1": "CHG_EN2", "3": "CHG_INH"}),
    "Q8": ("2N7002", {"1": "CHG_INH", "3": "CHG_TS"}),
    "BT1": ("BH-18650", {"2": "BATT_RAW", "1": "BATT_MID"}),
    "BT2": ("BH-18650", {"2": "BATT_MID", "1": "CELL_NEG"}),
    "F2": ("0452005.MRL", {"1": "BATT_RAW", "2": "BATT_FUSE"}),
    "F1": ("BSMD1812-300-12V", {"1": "BATT_FUSE", "2": "BATT_F"}),
    "Q3": ("AO3407A", {"3": "BATT_F", "2": "BATT_BUS"}),
    "Q4": ("AO3400A", {"2": "CELL_NEG"}), "Q5": ("AO3401A", {"2": "BATT_F"}), "Q6": ("2N7002", {"3": "Q3_G"}),
    "U20": ("HY2120-CB", {"6": "CELL_NEG"}),
    "U21": ("HY2120-LB", {"6": "CELL_NEG", "2": "CHG_SUP"}), "Q13": ("MMBT3906", {"2": "BATT_RAW", "3": "SUP_CUT"}),
    "Q10": ("2N7002", {"1": "SUP_CUT", "3": "CHG_EN_G"}), "U22": ("LM393", {"3": "CC_SENSE", "1": "ILIM_15", "7": "ILIM_30"}),
    "Q20": ("AO3400A", {"2": "CELL_NEG", "3": "PROT_D"}), "Q21": ("AO3400A", {"3": "PROT_D", "2": "GND"}),
    "U102": ("HY2213", {"3": "BATT_MID"}), "U103": ("HY2213", {"3": "CELL_NEG"}),
    "D6": ("B5819W", {"2": "3.3V", "1": "3V3_D"}), "R143": ("nSMD010", {"1": "3V3_D", "2": "3V3_EXT"}),
    "R101": ("2.2kΩ", {"1": "CHG_ILIM"}), "R102": ("3.9kΩ", {"1": "CHG_ICHG"}),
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
PRISE, CHARGEUR, FUSIBLE, ETAGE, USAGE = (14, 84), (182, 128), (394, 128), (570, 122), (736, 130)
HAUT, MILIEU, BAS = 60, 210, 322
H = 56                          # une boîte de deux lignes
ACCUS = (14, 208, 146)          # bord gauche, largeur, haut


def accus(s):
    """Les deux accus en série et ce qui les protège."""
    x, l, haut_boite = ACCUS
    b = s.boite(x, haut_boite, l, 200)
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
            (t("Coupure de sécurité", "Safety cut-off"), "`U20`"),
            (t("Arrêt de surcharge", "Overcharge stop"), "`U21`"),
            (t("Équilibrage", "Balancing"), "`U102` `U103`"),
            (t("Anti-inversion", "Reverse polarity"), t("`Q3` à `Q6`", "`Q3` to `Q6`")),
            (t("Fusibles", "Fuses"), t("5 A et 3 A", "5 A and 3 A")))):
        s.texte(g, b.y + 97 + i * 21, role, couleur="second")
        s.texte(d, b.y + 97 + i * 21, piece, couleur="second", ancre="d")
    return b


def dessin(s):
    controle()
    carte = lambda col, cy, titre, lignes, h=H: s.boite(col[0], cy - h / 2, col[1], h, titre, lignes)

    usb = carte(PRISE, HAUT, "USB-C", ["5 V"])
    pile = accus(s)
    chargeur = carte(CHARGEUR, HAUT, t("Chargeur", "Charger"), ["`BQ25886` · `U101`"])
    fusible = s.boite(FUSIBLE[0], HAUT - 46, FUSIBLE[1], 92)        # un nom sur deux lignes
    for y, mot, titre in ((-21, t("Fusible", "Electronic"), True), (-1, t("électronique", "fuse"), True),
                          (18, "2 A max", False), (36, "`TPS259571` · `U7`", False)):
        s.texte(fusible.x + style.MARGE, HAUT + y, mot, "titre" if titre else "texte", couleur="encre" if titre else "second", gras=titre)
    pont = carte(ETAGE, HAUT, t("Pont en H", "H-bridge"), ["`DRV8876` · `U10`"])
    regul = carte(ETAGE, MILIEU, t("Régulateur", "Regulator"), ["`TPS62130` · `U4`"])
    esp = carte(ETAGE, BAS, "ESP32", ["`U1`"])
    verin = carte(USAGE, HAUT, t("Vérin", "Actuator"), [t("6 V, 1,1 A max", "6 V, 1.1 A max")])
    capteurs = carte(USAGE, MILIEU, t("Capteurs", "Sensors"), [t("2,9 V, 60 mA", "2.9 V, 60 mA")])
    led = carte(USAGE, BAS, t("LED", "LEDs"), [t("six sur sept", "six of seven")])

    val = lambda x, y, fr, ancre="m": s.texte(x, y, t(fr, fr.replace(",", ".").replace(" à ", " to ")), ancre=ancre)

    # L'USB n'alimente que le chargeur ; les accus y sont reliés dans les deux sens
    s.lien([usb.d(), chargeur.g()], "puissance")
    val((usb.x2 + chargeur.x) / 2, HAUT - 9, "0,5 à 2,5 A")
    xa = chargeur.x + 22
    s.lien([pile.h(xa), chargeur.b(xa)], "puissance", fleche="deux")
    y = (chargeur.y2 + pile.y) / 2 + 5
    val(xa - 11, y - 9, "6,0 à 8,4 V", "d")
    s.texte(xa - 11, y + 9, t("charge ≈ 0,5 A", "charge ≈ 0.5 A"), couleur="second", ancre="d")

    # Le chargeur alimente toute la carte, à travers le fusible électronique
    s.lien([chargeur.d(), fusible.g()], "puissance")
    val((chargeur.x2 + fusible.x) / 2, HAUT - 9, "6,2 à 8,5 V")
    xb = ETAGE[0] - 24
    s.lien([fusible.d(), (xb, HAUT)], "puissance", fleche=None)
    s.lien([(xb, HAUT), pont.g()], "puissance")
    s.lien([(xb, HAUT), (xb, MILIEU), regul.g()], "puissance")
    s.noeud(xb, HAUT)
    y = (pont.y2 + regul.y) / 2
    s.texte(xb + 14, y - 13, "BUS", "titre", gras=True)
    s.lignes(xb + 14, y + 7, [t("6,2 à 6,6 V sur USB sans accus", "6.2 to 6.6 V on USB without cells"),
                              t("6,0 à 8,5 V avec accus", "6.0 to 8.5 V with cells")], couleur="second")
    s.lien([pont.d(), verin.g()], "vérin")

    # Le 3,3 V
    x3 = USAGE[0] - 22
    s.lien([regul.d(), (x3, MILIEU)], "puissance", fleche=None)
    s.lien([(x3, MILIEU), capteurs.g()], "puissance")
    s.lien([(x3, MILIEU), (x3, BAS), led.g()], "puissance")
    s.noeud(x3, MILIEU)
    s.lien([regul.b(), esp.h()], "puissance")
    val(regul.cx + 11, (regul.y2 + esp.y) / 2 + 5, "3,3 V", "g")

    # La charge : l'ESP32 l'autorise, par deux chemins
    for nom, y, xc in (("IO17", BAS - 12, chargeur.x2 - 18), ("IO2", BAS + 12, chargeur.x2 - 40)):
        p = s.etiquette(esp.x, y, nom, "charge", "g")
        s.lien([p.g(), (xc, y), chargeur.b(xc)], "charge", tirets=True)


SCHEMA = Schema("energie", hauteur=BAS + H / 2 + 18, dessin=dessin)
