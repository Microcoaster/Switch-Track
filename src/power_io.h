// Ce que la logique de puissance demande au matériel, et rien de plus.
//
// Deux versions : power_v1.cpp pour la vraie carte, test/pc/simulation.h pour
// les essais sur PC (vérin, accus et chargeur simulés). La logique est la même.
#pragma once
#include <stdint.h>

// Une lecture de la carte. Les tensions sont celles des broches, en millivolts,
// après l'étalonnage d'usine de l'ESP32.
struct PowerReadings {
  uint16_t currentMv = 0;     // IO36, moyenne de plusieurs mesures
  uint16_t vbatMv = 0;        // IO39
  uint16_t cellMv = 0;        // IO32
  uint16_t busMv = 0;         // IO34
  uint16_t ccMv = 0;          // IO33
  bool driverFault = false;   // IO16 à 0
  bool onUsb = false;         // IO35 à 1
  bool charging = false;      // IO21 à 0
  bool posLeft = false, posRight = false;   // IO22, IO23 à 0 : contact fermé
};

// Commande du pont. in1 et in2 : part du temps à 1, en millièmes. Les deux
// découpages partent ensemble : quand in1 et in2 sont à 1, le vérin est freiné.
struct BridgeCommand {
  bool awake = false;
  uint16_t in1 = 0, in2 = 0;
  bool operator==(const BridgeCommand &o) const { return awake == o.awake && in1 == o.in1 && in2 == o.in2; }
  bool operator!=(const BridgeCommand &o) const { return !(*this == o); }
};

class PowerIo {
 public:
  virtual ~PowerIo() {}
  virtual PowerReadings read() = 0;
  virtual void bridge(const BridgeCommand &c) = 0;
  virtual void charge(bool en1, bool en2) = 0;
};
