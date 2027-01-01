"""La mise en route d'un module : les messages entre la page, le module et le serveur, de haut en bas.

Bleu : les demandes de la page, en Bluetooth. Gris : les réponses du module, en Bluetooth. Tirets : le Wi-Fi.

D'où vient chaque chose :
  scan, wifi, le code dans chaque demande   Pairing::handle(), src/pairing.cpp
  un réseau par message, 12 au plus, la fin Pairing::loop()
  Wi-Fi rejoint, serveur trouvé, 15 s       Pairing::loop()
  20 s pour rejoindre le Wi-Fi              src/link.cpp
  identifiant et code donnés au serveur     mqtt.connect(), src/link.cpp
Avant de dessiner, controle() y relit chaque message et chaque durée.
"""
import re

import style
from moteur import DOCS, Schema, SchemaRefuse, t

PREUVES = {
    "pairing.cpp": ('if (code != settings_->pairCode)', '!strcmp(op, "scan")', '!strcmp(op, "wifi")', "sent < 12", r'say("{\"scan\":\"done\"}")', r'say("{\"wifi\":\"connecting\"}")',
                    r'say("{\"wifi\":\"ok\"', r'say("{\"server\":\"ok\"}")', "now - serverSince_ > 15000"),
    "link.cpp": ("now - joinStart_ > 20000", "mqtt.connect(settings_->moduleId.c_str(), settings_->moduleId.c_str(), settings_->pairCode.c_str()"),
}
PAGE, MODULE, SERVEUR = 92, 474, 788         # le milieu de chaque colonne
L, H = 156, 58                               # une tête de colonne
Y0, PAS = 116, 40                            # le premier message, et l'écart de l'un au suivant
BARRE = 5                                    # la demi-largeur d'une ligne de vie active


def controle():
    fautes = []
    for f, preuves in PREUVES.items():
        code = re.sub(r"\s+", " ", (DOCS.parent / "src" / f).read_text(encoding="utf-8"))
        fautes += [f"{f} : {p}" for p in preuves if p not in code]
    if fautes:
        raise SchemaRefuse("mise-en-route : le programme a changé\n  - " + "\n  - ".join(fautes))


def dessin(s):
    controle()
    y = lambda i: Y0 + i * PAS
    fin = y(8) + 24
    for x, nom, ou in ((PAGE, "Page", t("Chrome ou Edge", "Chrome or Edge")), (MODULE, "Module", "ESP32"), (SERVEUR, t("Serveur", "Server"), "MQTT")):
        b = s.boite(x - L / 2, style.BORDURE, L, H, nom, [ou], aligne="m")
        s.filet(x, b.y2 + 2, x, fin, couleur="bord", tirets=True, libre=True)
    for x, a, b in ((PAGE, 0, 8), (MODULE, 0, 8), (SERVEUR, 7, 7)):      # quand chacun agit
        s.objet(x - BARRE, y(a) - 10, 2 * BARRE, (b - a) * PAS + 20, "creux", "bord", rayon=3, ombre=False, nom=f"vie {x}")

    def message(i, de, vers, texte, couleur, wifi=False):
        sens = 1 if vers > de else -1
        s.lien([(de + sens * BARRE, y(i)), (vers - sens * BARRE, y(i))], couleur, tirets=wifi)
        s.texte((de + vers) / 2, y(i) - 9, texte, ancre="m")

    message(0, PAGE, MODULE, t("`scan` et code : chercher les réseaux", "`scan` and code: look for networks"), "signal")
    message(1, MODULE, PAGE, t("un message par réseau, 12 au plus", "one message per network, 12 at most"), "second")
    message(2, MODULE, PAGE, t("liste complète", "list complete"), "second")
    # ce que chacun fait entre deux messages ; les deux attentes sont bornées par le programme
    for x, i, texte in ((PAGE, 3, t("choix du réseau, mot de passe", "network choice, password")), (MODULE, 5, t("Wi-Fi : 20 s au plus", "Wi-Fi: 20 s at most")),
                        (MODULE, 8, t("serveur : 15 s au plus", "server: 15 s at most"))):
        s.texte(x + 20, y(i), texte, couleur="second", autour=True)
        s.brut(f'<circle cx="{x}" cy="{y(i)}" r="{style.POINT}" fill="var(--second)"/>')
    message(4, PAGE, MODULE, t("`wifi` et code : réseau, mot de passe, serveur", "`wifi` and code: network, password, server"), "signal")
    message(5, MODULE, PAGE, t("connexion en cours", "connecting"), "second")
    message(6, MODULE, PAGE, t("Wi-Fi rejoint", "Wi-Fi joined"), "second")
    message(7, MODULE, SERVEUR, t("identifiant et code", "identifier and code"), "signal", wifi=True)
    message(8, MODULE, PAGE, t("serveur trouvé", "server found"), "second")
    # la liaison entre deux colonnes
    for a, b, nom in ((PAGE, MODULE, "Bluetooth"), (MODULE, SERVEUR, "Wi-Fi")):
        s.texte((a + b) / 2, style.BORDURE + H / 2, nom, couleur="second", gras=True, ancre="m", autour=True)


SCHEMA = Schema("mise-en-route", hauteur=Y0 + 8 * PAS + 28, dessin=dessin)
