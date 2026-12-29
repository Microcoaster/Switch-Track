"""Le chemin de l'énergie, des deux sources jusqu'à ce qui consomme.

D'où vient chaque valeur. R = hardware/RAPPORT_SwitchTrack_v1.0.md,
N = hardware/fabrication_v1/Netlist_SwitchTrack_v1.0.net, B = la BOM à côté.

  USB-C 5 V, adaptateur 2 A         R §3 et « Ce qui reste, et pourquoi »
  0,93 A au plus pour la charge     R même tableau (R101 = 1,2 kΩ dans B)
  charge à 0,5 A environ            R §8 étape 9 (R102 = 3,9 kΩ dans B)
  6,0 à 8,4 V                       deux fois 3,00 V (R, règles de charge) et deux fois 4,20 V
  HY2120, coupure de sécurité       R §3 ; N : U20 commande Q20 et Q21, entre CELL_NEG et GND
  2 x HY2213, équilibrage           R §3 ; N : U102 sur BT1, U103 sur BT2
  Q3 à Q6, anti-inversion           R première relecture ; N : Q3 entre BATT_F et BATT_BUS
  F2 5 A, F1 3 A (maintien)         B et N : 0452005.MRL et BSMD1812-300-12V, « Hold Current:3A »
  le chargeur est après ces protections   N : U101 broches 13 et 14 sur BATT_BUS
  fusible électronique, 2 A         R §3 ; N : U7 (TPS259571) de BATT_BUS vers VBUS_BATT
  sélecteur 2,2 A                   R §3 et deuxième passe (R87 = 51 kΩ) ; N : U3, VBUS_C et VBUS_BATT
  USB en priorité                   R, IO35 : 1 = sur USB ; N : R86 et R36 polarisent MUX_PR1 depuis l'USB
  BUS : 5 V environ sur USB         R §8 étape 4 (4,8 à 5 V) ; sinon la tension des accus
  1,1 A au plus, vérin 6 V          R §3 (DRV8876, U10)
  3,3 V                             R §3 (TPS62130, U4)
  capteurs 2,9 V, 60 mA             R §9 ; N : D6 puis R143 vers 3V3_EXT
  LED : six sur le 3,3 V            N : LED3 à LED8 ; la septième, CHARGE, vient du chargeur
  IO17 et IO2                       R dixième passe ; N : CHG_EN et CHG_EN2
"""
from moteur import Schema, t


def dessin(s):
    # Trois lignes communes à toutes les colonnes, puis celle de la charge.
    USB, BUS, ACCU, CHARGE = 27, 103, 179, 307
    # Une boîte de deux lignes fait 52 de haut, une boîte de trois lignes 68.
    usb = s.boite(24, USB - 26, 222, 52, "USB-C", [t("5 V, adaptateur 2 A conseillé", "5 V, 2 A adapter advised")])
    accu = s.boite(24, 77, 222, 152)
    chargeur = s.boite(24, CHARGE - 34, 222, 68, t("Chargeur", "Charger"),
                       ["`BQ25886` · `U101`", t("prend 0,93 A max à l’USB", "draws 0.93 A max from USB")])
    fusible = s.boite(322, ACCU - 34, 122, 68, t("Fusible", "eFuse"),
                      [t("électronique", "electronic fuse"), "`TPS259571` · `U7`"])
    choix = s.boite(498, 1, 112, ACCU + 33, t("Sélecteur", "Selector"),
                    [t("USB en priorité", "USB first"), "`TPS2121` · `U3`"])
    pont = s.boite(700, USB - 26, 114, 52, t("Pont en H", "H-bridge"), ["`DRV8876` · `U10`"])
    regul = s.boite(700, ACCU - 26, 114, 52, t("Régulateur", "Regulator"), ["`TPS62130` · `U4`"])
    verin = s.boite(884, USB - 26, 127, 52, t("Vérin", "Actuator"), ["6 V"])
    capteurs = s.boite(884, BUS - 26, 127, 52, t("Capteurs", "Sensors"), [t("2,9 V, 60 mA max", "2.9 V, 60 mA max")])
    led = s.boite(884, ACCU - 26, 127, 52, t("LED", "LEDs"), [t("six voyants", "six indicators")])
    esp = s.boite(884, 229, 127, 112, "ESP32", ["`U1`"])

    # Les accus et ce qui les protège
    s.texte(38, accu.y + 24, t("Deux accus 18650", "Two 18650 cells"), 14, gras=True)
    s.texte(38, accu.y + 42, t("en série, sous la carte", "in series, under the board"), couleur="second")
    s.filet(38, accu.y + 56, 232, accu.y + 56)
    for i, (role, piece) in enumerate((
            (t("Coupure de sécurité", "Safety cut-off"), "`HY2120`"),
            (t("Équilibrage", "Balancing"), "2 × `HY2213`"),
            (t("Anti-inversion", "Reverse polarity"), t("`Q3` à `Q6`", "`Q3` to `Q6`")),
            (t("Fusibles", "Fuses"), t("5 A et 3 A", "5 A and 3 A")))):
        y = accu.y + 77 + i * 20
        s.texte(38, y, role, couleur="second")
        s.texte(232, y, piece, couleur="second", ancre="d")

    # De gauche à droite : les sources, le BUS, ce qui consomme
    s.lien([usb.d(), choix.g(USB)], "puissance")
    s.texte((246 + 489) / 2, USB - 8, "5 V", ancre="m")
    s.lien([accu.d(ACCU), fusible.g()], "puissance")
    s.texte((246 + 322) / 2, ACCU - 8, t("6,0 à 8,4 V", "6.0 to 8.4 V"), ancre="m")
    s.lien([fusible.d(), choix.g(ACCU)], "puissance")
    s.texte((444 + 496) / 2, ACCU - 8, "2 A max", ancre="m")
    XB = 674
    s.lien([choix.d(BUS), (XB, BUS)], "puissance", fleche=None)
    s.texte((610 + XB - 4) / 2, BUS - 8, t("2,2 A max", "2.2 A max"), ancre="m")
    s.lien([(XB, BUS), (XB, USB), pont.g()], "puissance")
    s.lien([(XB, BUS), (XB, ACCU), regul.g()], "puissance")
    s.noeud(XB, BUS)
    s.texte(XB + 14, BUS - 13, "BUS", 14, gras=True)
    s.lignes(XB + 14, BUS + 5, [t("5 V environ sur USB", "about 5 V on USB"),
                                t("6,0 à 8,4 V sur accus", "6.0 to 8.4 V on cells")], couleur="second")

    s.lien([pont.d(), verin.g()], "vérin")
    s.texte((814 + 875) / 2, USB - 8, t("1,1 A max", "1.1 A max"), ancre="m")
    XT = 849
    s.lien([regul.d(), (XT, ACCU)], "puissance", fleche=None)
    s.lien([(XT, ACCU), led.g()], "puissance")
    s.lien([(XT, ACCU), (XT, BUS), capteurs.g()], "puissance")
    s.lien([(XT, ACCU), (XT, 253), esp.g(253)], "puissance")
    s.noeud(XT, ACCU)
    s.texte(XT - 10, 234, t("3,3 V", "3.3 V"), ancre="d")

    # La charge : de l'USB au chargeur, du chargeur aux accus, sur ordre de l'ESP32
    s.lien([usb.g(), (2, USB), (2, CHARGE), chargeur.g()], "puissance")
    s.lien([chargeur.h(), accu.b()], "charge")
    s.texte(147, 255, t("charge, 0,5 A environ", "charge, about 0.5 A"))
    s.lien([esp.g(293), chargeur.d(293)], "signal", tirets=True)
    s.lien([esp.g(321), chargeur.d(321)], "signal", tirets=True)
    s.texte(554, 285, t("`IO17`, première autorisation de charge", "`IO17`, first charge permission"), ancre="m")
    s.texte(554, 313, t("`IO2`, seconde autorisation : il faut les deux", "`IO2`, second permission: both are needed"), ancre="m")


SCHEMA = Schema("energie", hauteur=342, dessin=dessin)
