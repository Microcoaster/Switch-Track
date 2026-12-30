// La puissance de la carte v1.0 : le pont, les accus et la charge, ensemble.
//
// C'est ici que se tiennent les règles qui les lient : jamais de charge pendant
// un mouvement, tout au repos pendant un arrêt d'urgence, pas de mouvement que
// l'alimentation ne pourrait pas suivre. « L'USB est branché » ne garantit rien : une
// prise peut ne donner que 0,5 A (supply.h). Sans Arduino : la même logique tourne sur la carte (une
// tâche à part, voir power_v1.cpp) et dans les essais sur PC.
#pragma once
#include "actuator.h"
#include "battery.h"
#include "charger.h"
#include "position.h"
#include "power_io.h"
#include "supply.h"

namespace PowerRules {
const uint16_t CHARGE_OFF_MS = 20;       // charge coupée depuis ce temps avant de réveiller le pont
const uint16_t MISMATCH_MV = 400;        // sans USB, le vérin et les accus sont à la même tension
const uint32_t MISMATCH_MS = 5000;
}  // namespace PowerRules

// Une photo de l'état, à lire par le reste du programme.
struct PowerStatus {
  bool onUsb = false;
  UsbPort port = UsbPort::None;  // ce que la prise USB annonce
  bool usableBattery = false;    // les accus peuvent aider le vérin
  uint16_t busMv = 0;            // tension du vérin, lissée
  uint16_t limitMv = 0;          // tension moyenne permise au vérin ; 0 = mouvement refusé
  bool sourceWeak = false;       // refusé parce que la prise est trop faible et que les accus n'aident pas
  bool mismatch = false;         // mesures des accus et du vérin en désaccord
  bool sensors = false;          // capteurs de position déclarés présents
  Contact contact = Contact::Unknown;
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
  bool sleepNow = false;         // accus trop bas : se mettre en veille
};

// D'où vient le courant, en un mot : « battery », ou « usb_ » et ce que la prise annonce.
template <class T> const char *sourceName(const T &s) {
  if (!s.onUsb) return "battery";
  return s.port == UsbPort::Strong ? "usb_strong" : s.port == UsbPort::Medium ? "usb_medium" : "usb_weak";
}

class Power {
 public:
  void begin(PowerIo &io, uint32_t chargedS = 0);
  // Toutes les millisecondes pendant un mouvement, toutes les 10 ms sinon.
  void tick(uint32_t now);
  bool busy() const { return actuator_.active() || confirming_; }

  // Pourquoi un mouvement serait refusé maintenant, ou nullptr.
  const char *refusal() const;
  bool startMove(Side target, bool fromOtherEnd, uint32_t now);
  bool takeFinished(bool &ok);
  ActuatorFault fault() const { return fault_; }
  const MoveReport &report() const { return actuator_.report(); }

  // Capteurs de position : présents ou non.
  void setSensors(bool present);
  // Table au repos, crue de ce côté : ce que les capteurs en disent. None = rien à redire.
  ActuatorFault positionFault(Side believed) const;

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
  uint16_t limitMv() const { return driveLimitMv(battery_.usable(), meter_.port()); }
  void collect(uint32_t now);
  void end(ActuatorFault why);
  void compare(uint32_t now, uint16_t busMv, uint16_t packMv);
  PowerIo *io_ = nullptr;
  Actuator actuator_;
  Battery battery_;
  Charger charger_;
  PowerReadings in_;
  BridgeCommand bridge_;
  bool en1_ = false, en2_ = false;
  bool stopped_ = false, updating_ = false;
  uint32_t now_ = 0, cutAt_ = 0;     // cutAt_ : IO17 est à 0 depuis cet instant
  bool cut_ = false;                 // et depuis assez longtemps
  PortMeter meter_;
  float bus_ = 0;
  bool apart_ = false, mismatch_ = false;
  uint32_t apartSince_ = 0;
  // Fin d'un mouvement : le courant d'abord, puis le contact s'il y en a un.
  PositionContacts contacts_;
  bool sensors_ = false, confirming_ = false, finished_ = false;
  uint32_t confirmSince_ = 0;
  Side target_ = Side::None;
  ActuatorFault fault_ = ActuatorFault::None;
};
