// Brochage de la CARTE Switch Track v1.0. Le seul endroit où il est écrit.
//
// Toute la carte vit sur la sortie SYS de son chargeur (6,2 à 8,5 V), que le courant
// vienne de l'USB, des accus ou des deux. Le programme mesure donc cette tension
// (le BUS) et le courant que la prise USB annonce, au lieu de les supposer.
//
// Plus aucune broche n'est libre. Ne jamais utiliser : IO6 à IO11 (mémoire), Serial2
// et la PSRAM (elles prennent IO16 et IO17).
#pragma once
// Identifiant interne : il est publié dans « hw » et sépare ce programme de tout
// programme écrit pour un autre brochage (image_tag.h). Pas de tiret : l'étiquette ne
// serait plus lue. Le nom de la carte pour l'utilisateur reste « v1.0 ».
#define MC_BOARD_NAME "v1.0r2"
#define MC_BOARD_PUBLIC "v1.0"

namespace Board {
constexpr const char *HW = MC_BOARD_NAME;

// Pont en H du vérin (DRV8876, PMODE à 1).
constexpr int BRIDGE_IN1 = 25;
constexpr int BRIDGE_IN2 = 26;
constexpr int BRIDGE_NSLEEP = 27;   // 1 = réveillé ; rappel à 0 sur la carte (R61)
constexpr int BRIDGE_N_FAULT = 16;  // 0 = défaut (rappel à 1 : R83)
constexpr int BRIDGE_CURRENT = 36;  // 2,2 V par ampère (R76 = 2,2 k, 1 mA par ampère)

// Alimentation.
constexpr int BUS_SENSE = 34;       // tension du vérin, par R181 = 1 M et R182 = 220 k
constexpr int USB_SENSE = 35;       // 1 = l'USB est branché ; réveille de la veille
constexpr int CC_SENSE = 33;        // moyenne de CC1 et CC2 : le courant que la prise annonce

// Accus et charge. Il faut les deux autorisations pour charger.
constexpr int CHARGE_EN1 = 17;      // rappel à 0 sur la carte (R146)
constexpr int CHARGE_EN2 = 2;       // rappel à 0 sur la carte (R147)
constexpr int CHARGE_STAT = 21;     // 0 = charge en cours
constexpr int VBAT_SENSE = 39;      // les deux accus, par R53 = 1 M et R54 = 220 k
constexpr int CELL_SENSE = 32;      // l'accu du bas, par R144 = R145 = 1 M

// Position réelle de la table : deux contacts, facultatifs (connecteur J6).
constexpr int POS_LEFT = 22;        // 0 = fermé
constexpr int POS_RIGHT = 23;

constexpr int BTN_SWITCH = 4;       // bouton de la carte
constexpr int BTN_LEFT = 18;        // bouton déporté A
constexpr int BTN_RIGHT = 19;       // bouton déporté B
constexpr int SENSOR_1 = 14;
constexpr int SENSOR_2 = 5;
constexpr bool INPUT_PULLUPS = false;  // la carte a ses propres rappels à 3,3 V

// LED. IO12 est lue au démarrage de l'ESP32 et doit alors être à 0 : sortie LED
// seulement, jamais de rappel haut. Les quatre autres LED vont par paires tête-bêche,
// une broche par paire (lights.h).
constexpr int LED_LINK = 12;        // LED WIFI, allumée à 1
constexpr int LED_DIR = 13;         // 0 = LEFT, 1 = RIGHT, haute impédance = éteintes
constexpr int LED_STAT = 15;        // 0 = ERR, 1 = TRAIN, haute impédance = éteintes
}  // namespace Board
