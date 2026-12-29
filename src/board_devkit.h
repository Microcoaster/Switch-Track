// Brochage du KIT DE DÉVELOPPEMENT : un ESP32 nu, sans vérin ni accus.
// Le mouvement y est simulé. Ce programme ne doit pas aller sur la carte v1.0 :
// IO26 et IO27 y commandent le vérin.
#pragma once
#define MC_BOARD_NAME "devkit"

namespace Board {
constexpr const char *HW = MC_BOARD_NAME;

constexpr int BTN_SWITCH = 0;    // bouton BOOT du kit
constexpr int BTN_LEFT = -1;     // -1 = n'existe pas
constexpr int BTN_RIGHT = -1;
constexpr int SENSOR_1 = 14;     // relié à la masse = le détecteur voit un train
constexpr int SENSOR_2 = 5;
constexpr bool INPUT_PULLUPS = true;   // rien sur le kit : l'ESP32 tire lui-même ses entrées à 1

constexpr int LED_LINK = 2;      // LED bleue du kit
constexpr int LED_TRAIN = -1;
constexpr int LED_ERR = -1;
constexpr int LED_LEFT = 26;     // facultatifs
constexpr int LED_RIGHT = 27;
constexpr bool LED_ON_LEVEL = true;    // allumées à 1
}  // namespace Board
