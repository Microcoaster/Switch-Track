// Choix de la carte, et garde-fou de compilation.
//
// Chaque cible de platformio.ini définit une seule des deux constantes. Le
// brochage n'est écrit que dans board_devkit.h et board_v1.h.
#pragma once
#include "image_tag.h"
#include "pin_rules.h"

#if defined(MC_BOARD_DEVKIT) && defined(MC_BOARD_V1)
#error "Deux cartes choisies à la fois : garder MC_BOARD_DEVKIT ou MC_BOARD_V1."
#elif defined(MC_BOARD_DEVKIT)
#include "board_devkit.h"
#elif defined(MC_BOARD_V1)
#include "board_v1.h"
#else
#error "Aucune carte choisie : compiler avec -DMC_BOARD_DEVKIT ou -DMC_BOARD_V1 (voir platformio.ini)."
#endif

static_assert(tagNameOk(MC_BOARD_NAME), "Identifiant de carte illisible par image_tag.h : a-z, 0-9 et point, 15 caracteres au plus");

#ifdef MC_BOARD_V1
// Sur la carte, IO25, IO26 et IO27 commandent le vérin, IO2 et IO17 autorisent
// la charge des accus. Un voyant sur l'une de ces broches ferait bouger le
// vérin ou chargerait les accus sans surveillance : cela ne compile pas. Un voyant
// sur une entrée de mesure non plus.
static_assert(v1LedOk(Board::LED_LINK), "Carte v1.0 : LED_LINK est sur une broche du verin, de la charge ou d'une mesure");
static_assert(v1LedOk(Board::LED_DIR), "Carte v1.0 : LED_DIR est sur une broche du verin, de la charge ou d'une mesure");
static_assert(v1LedOk(Board::LED_STAT), "Carte v1.0 : LED_STAT est sur une broche du verin, de la charge ou d'une mesure");
static_assert(!v1PowerPin(Board::BTN_SWITCH) && !v1PowerPin(Board::BTN_LEFT) && !v1PowerPin(Board::BTN_RIGHT) &&
              !v1PowerPin(Board::SENSOR_1) && !v1PowerPin(Board::SENSOR_2),
              "Carte v1.0 : une entree est sur une broche du verin ou de la charge");
// Et l'inverse : ces cinq broches gardent le rôle que leur donne le circuit.
static_assert(Board::BRIDGE_IN1 == 25 && Board::BRIDGE_IN2 == 26 && Board::BRIDGE_NSLEEP == 27,
              "Carte v1.0 : le pont est sur IO25, IO26 et IO27 (schema)");
static_assert(Board::CHARGE_EN1 == 17 && Board::CHARGE_EN2 == 2, "Carte v1.0 : la charge est sur IO17 et IO2 (schema)");
static_assert(v1InputPin(Board::BRIDGE_N_FAULT) && v1InputPin(Board::BUS_SENSE) && v1InputPin(Board::USB_SENSE) &&
              v1InputPin(Board::CC_SENSE) && v1InputPin(Board::POS_LEFT) && v1InputPin(Board::POS_RIGHT) &&
              v1InputPin(Board::CHARGE_STAT) && v1InputPin(Board::VBAT_SENSE) && v1InputPin(Board::CELL_SENSE) &&
              v1InputPin(Board::BRIDGE_CURRENT),
              "Carte v1.0 : une mesure manque dans pin_rules.h");
#endif

#ifdef MC_BOARD_DEVKIT
// Le programme du kit, mis par erreur sur une carte v1.0, ne doit rien faire bouger,
// ni charger, ni fausser une mesure (pin_rules.h).
static_assert(kitOutputOk(Board::LED_LINK, true) && kitOutputOk(Board::LED_LEFT, false) && kitOutputOk(Board::LED_RIGHT, false),
              "Kit : un voyant est sur une broche du verin, de la charge ou d'une mesure de la carte v1.0");
static_assert(!v1PowerPin(Board::BTN_SWITCH) && !v1PowerPin(Board::BTN_LEFT) && !v1PowerPin(Board::BTN_RIGHT) &&
              !v1PowerPin(Board::SENSOR_1) && !v1PowerPin(Board::SENSOR_2),
              "Kit : une entree est sur une broche du verin ou de la charge de la carte v1.0");
#endif
