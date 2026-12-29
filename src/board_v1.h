// Brochage de la CARTE Switch Track v1.0. Le seul endroit où il est écrit.
// Source : hardware/fabrication_v1/Netlist_SwitchTrack_v1.0.net.
// Ne jamais utiliser : IO12 (démarrage), IO6 à IO11 (mémoire), Serial2 et la
// PSRAM (elles prennent IO16 et IO17).
#pragma once
#define MC_BOARD_NAME "v1.0"

namespace Board {
constexpr const char *HW = MC_BOARD_NAME;

// Pont en H du vérin (DRV8876, PMODE à 1).
constexpr int BRIDGE_IN1 = 25;
constexpr int BRIDGE_IN2 = 26;
constexpr int BRIDGE_NSLEEP = 27;   // 1 = réveillé ; rappel à 0 sur la carte (R61)
constexpr int BRIDGE_N_FAULT = 34;  // 0 = défaut
constexpr int BRIDGE_CURRENT = 36;  // 2,2 V par ampère (R76 = 2,2 k, 1 mA par ampère)

// Accus et charge. Il faut les deux autorisations pour charger.
constexpr int CHARGE_EN1 = 17;      // rappel à 0 sur la carte (R146)
constexpr int CHARGE_EN2 = 2;       // rappel à 0 sur la carte (R147)
constexpr int CHARGE_STAT = 21;     // 0 = charge en cours
constexpr int VBAT_SENSE = 39;      // les deux accus, par R53 = 1 M et R54 = 220 k
constexpr int CELL_SENSE = 32;      // l'accu du bas, par R144 = R145 = 1 M
constexpr int EFUSE_N_FAULT = 16;   // 0 = le fusible électronique a coupé
constexpr int ON_USB = 35;          // 1 = la carte vit sur l'USB, 0 = sur ses accus

constexpr int BTN_SWITCH = 4;       // bouton de la carte
constexpr int BTN_LEFT = 18;        // bouton déporté A
constexpr int BTN_RIGHT = 19;       // bouton déporté B
constexpr int SENSOR_1 = 14;
constexpr int SENSOR_2 = 5;
constexpr bool INPUT_PULLUPS = false;  // la carte a ses propres rappels à 3,3 V

constexpr int LED_LINK = 22;
constexpr int LED_TRAIN = 23;
constexpr int LED_ERR = 15;
constexpr int LED_LEFT = 13;
constexpr int LED_RIGHT = 33;
constexpr bool LED_ON_LEVEL = false;   // allumées à 0
}  // namespace Board
