// La puissance de la carte v1.0 : le pont, les accus et la charge, ensemble.
//
// C'est ici que se tiennent les règles qui les lient : jamais de charge pendant
// un mouvement, tout au repos pendant un arrêt d'urgence, pas de mouvement sur
// des accus trop bas. Sans Arduino : la même logique tourne sur la carte (une
// tâche à part, voir power_v1.cpp) et dans les essais sur PC.
#pragma once
#include "actuator.h"
#include "battery.h"
#include "charger.h"
#include "power_io.h"

// Une photo de l'état, à lire par le reste du programme.
struct PowerStatus {
  bool onUsb = false;
  bool moving = false;
  CellHealth health = CellHealth::Unknown;
  BatteryLevel level = BatteryLevel::Unknown;
  int percent = -1;
  uint16_t packMv = 0, lowerMv = 0, upperMv = 0;   // au repos ; 0 = pas encore mesurés
  bool calibrated = false;
  bool unbalanced = false;       // accus presque pleins et écartés de plus de 0,3 V
  ChargeState charge = ChargeState::Off;
  ChargeReason chargeReason = ChargeReason::None;
  uint32_t chargeS = 0;
  bool efuseFault = false;
  bool sleepNow = false;         // accus trop bas : se mettre en veille
};

class Power {
 public:
  void begin(PowerIo &io, uint32_t chargedS = 0);
  // Toutes les millisecondes pendant un mouvement, toutes les 10 ms sinon.
  void tick(uint32_t now);
  bool busy() const { return actuator_.active(); }

  // Pourquoi un mouvement serait refusé maintenant, ou nullptr.
  const char *refusal() const;
  bool startMove(Side target, bool fromOtherEnd, uint32_t now);
  bool takeFinished(bool &ok) { return actuator_.takeFinished(ok); }
  ActuatorFault fault() const { return actuator_.fault(); }
  const MoveReport &report() const { return actuator_.report(); }

  // Arrêt d'urgence : coupe le pont et la charge avant de rendre la main.
  void setStopped(bool stopped, uint32_t now);
  void setUpdating(bool updating) { updating_ = updating; }
  // Pont au repos et charge interdite, quoi qu'il se passe.
  void allOff(ActuatorFault why, uint32_t now);

  void setCalibration(const Calibration &c) { battery_.setCalibration(c); }
  // Étalonne d'après deux tensions lues au multimètre (points VBAT et MID). Rend
  // la raison du refus, ou nullptr ; `out` reçoit alors les corrections à garder.
  const char *calibrate(uint16_t packMv, uint16_t midMv, Calibration &out);
  const char *wakeBattery();
  bool configure(const ActuatorConfig &c) { return actuator_.configure(c); }
  const ActuatorConfig &config() const { return actuator_.config(); }

  PowerStatus status() const;
  uint32_t chargedS() const { return charger_.elapsedS(); }

 private:
  void apply();
  void applyCharge(bool en1, bool en2);
  PowerIo *io_ = nullptr;
  Actuator actuator_;
  Battery battery_;
  Charger charger_;
  PowerReadings in_;
  BridgeCommand bridge_;
  bool en1_ = false, en2_ = false;
  bool stopped_ = false, updating_ = false;
  uint8_t efuseCount_ = 0;
};
