#include "power.h"

namespace {
const uint16_t UNBALANCE_MV = 300, UNBALANCE_TOP_MV = 4100;
// 2,2 V par ampère sur IO36.
uint16_t milliamps(uint16_t mv) { return (uint16_t)((uint32_t)mv * 10 / 22); }
}  // namespace

void Power::begin(PowerIo &io, uint32_t chargedS) {
  io_ = &io;
  io_->bridge(bridge_);
  io_->charge(false, false);
  charger_.begin(chargedS);
  in_ = io_->read();
}

void Power::applyCharge(bool en1, bool en2) {
  if (en1 == en1_ && en2 == en2_) return;
  en1_ = en1;
  en2_ = en2;
  io_->charge(en1, en2);
}

void Power::apply() {
  // Couper d'abord, autoriser ensuite : à aucun instant le pont et la charge ne
  // sont actifs ensemble. Cette règle est tenue ici, en plus de celles du chargeur.
  bool bridgeOn = actuator_.command().awake;
  bool en1 = charger_.enable1() && !stopped_, en2 = charger_.enable2() && !stopped_ && !actuator_.active();
  if (!en1 || !en2) applyCharge(en1, en2);
  BridgeCommand want = stopped_ ? BridgeCommand() : actuator_.command();
  if (want != bridge_) {
    bridge_ = want;
    io_->bridge(bridge_);
  }
  if (en1 && en2 && !bridgeOn) applyCharge(en1, en2);
}

void Power::tick(uint32_t now) {
  in_ = io_->read();
  uint16_t live = packFromPin(in_.vbatMv, battery_.calibration());

  // Le fusible ne concerne que le chemin des accus, mais tout défaut arrête tout
  // (rapport de conception). On laisse passer une lecture isolée.
  if (in_.efuseFault) {
    if (efuseCount_ < 255) efuseCount_++;
  } else {
    efuseCount_ = 0;
  }

  battery_.sample(now, in_.vbatMv, in_.cellMv, !(en1_ && en2_) && !actuator_.active(), in_.onUsb);

  ChargeInput c;
  c.now = now;
  c.usb = in_.onUsb;
  c.efuseFault = efuseCount_ >= 3;
  c.statLow = in_.charging;
  c.moving = actuator_.active();
  c.stopped = stopped_;
  c.updating = updating_;
  charger_.tick(c, battery_);

  ActuatorInput a;
  a.now = now;
  a.currentMa = milliamps(in_.currentMv);
  a.driverFault = in_.driverFault;
  a.efuseFault = in_.efuseFault;
  a.onUsb = in_.onUsb;
  a.packMv = live;
  a.chargeOff = !(en1_ && en2_) && !charger_.enable2();
  actuator_.tick(a);
  apply();
}

const char *Power::refusal() const {
  if (stopped_) return "stopped";
  if (updating_) return "updating";
  if (in_.onUsb) return nullptr;
  // La carte vit sur ses accus et n'en voit pas : la mesure est en panne.
  if (battery_.health() == CellHealth::Absent) return "battery_fault";
  // Sur accus. Pas encore mesurés (première seconde après l'allumage) : on attend.
  if (battery_.level() == BatteryLevel::Unknown) return "busy";
  return battery_.level() >= BatteryLevel::TooLow ? "battery_low" : nullptr;
}

bool Power::startMove(Side target, bool fromOtherEnd, uint32_t now) {
  if (refusal() || !actuator_.start(target, fromOtherEnd, now)) return false;
  // La charge est coupée tout de suite ; le pont ne se réveillera qu'après.
  if (en2_) applyCharge(en1_, false);
  return true;
}

void Power::allOff(ActuatorFault why, uint32_t now) {
  actuator_.cancel(why, now);
  charger_.cut();
  bridge_ = BridgeCommand();
  en1_ = en2_ = false;
  io_->bridge(bridge_);   // toujours réécrit, même si on le croit déjà au repos
  io_->charge(false, false);
}

void Power::setStopped(bool stopped, uint32_t now) {
  stopped_ = stopped;
  if (stopped) allOff(ActuatorFault::Stopped, now);
}

const char *Power::calibrate(uint16_t packMv, uint16_t midMv, Calibration &out) {
  if (!battery_.rested()) return "busy";
  if (battery_.health() == CellHealth::Absent) return "no_battery";
  if (packMv < 5000 || packMv > 8700 || midMv < 2500 || midMv > 4350 || midMv >= packMv) return "bad_request";
  const Calibration &old = battery_.calibration();
  Calibration c;
  c.pack = (uint16_t)((uint32_t)packMv * old.pack / battery_.packMv());
  c.cell = (uint16_t)((uint32_t)midMv * old.cell / battery_.lowerMv());
  c.done = true;
  if (!c.valid()) return "bad_request";   // trop d'écart : faute de frappe, ou carte en panne
  battery_.setCalibration(c);
  out = c;
  return nullptr;
}

const char *Power::wakeBattery() {
  if (stopped_) return "stopped";
  if (busy()) return "moving";
  return charger_.wakeBattery(battery_);
}

PowerStatus Power::status() const {
  PowerStatus s;
  s.onUsb = in_.onUsb;
  s.moving = actuator_.active();
  s.health = battery_.health();
  s.level = battery_.level();
  s.percent = battery_.percent();
  s.packMv = battery_.packMv();
  s.lowerMv = battery_.lowerMv();
  s.upperMv = battery_.upperMv();
  s.calibrated = battery_.calibration().done;
  s.unbalanced = s.health == CellHealth::Ok && battery_.maxCellMv() >= UNBALANCE_TOP_MV &&
                 battery_.maxCellMv() - battery_.minCellMv() > UNBALANCE_MV;
  s.charge = charger_.state();
  s.chargeReason = charger_.reason();
  s.chargeS = charger_.elapsedS();
  s.efuseFault = efuseCount_ >= 3;
  s.sleepNow = battery_.sleepNow() && !actuator_.active();
  return s;
}
