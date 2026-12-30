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
  bus_ = busFromPin(in_.busMv);
}

void Power::applyCharge(bool en1, bool en2) {
  if (en1 == en1_ && en2 == en2_) return;
  if (en1_ && !en1) {
    cutAt_ = now_;
    cut_ = false;
  }
  en1_ = en1;
  en2_ = en2;
  io_->charge(en1, en2);
}

void Power::apply() {
  // Couper d'abord, autoriser ensuite : à aucun instant le pont et la charge ne
  // sont actifs ensemble. Cette règle est tenue ici, en plus de celles du chargeur.
  // Pendant un mouvement IO17 seul coupe la charge ; IO2 reste à 1 (charger.h), mais
  // seulement si l'essai a montré que IO17 suffit.
  bool bridgeOn = actuator_.command().awake;
  bool en1 = charger_.enable1() && !stopped_ && !busy();
  bool en2 = (charger_.enable2() || (busy() && charger_.interlocksOk())) && !stopped_;
  if (!en1 || !en2) applyCharge(en1, en2);
  BridgeCommand want = stopped_ ? BridgeCommand() : actuator_.command();
  if (want != bridge_) {
    bridge_ = want;
    io_->bridge(bridge_);
  }
  if (en1 && en2 && !bridgeOn) applyCharge(en1, en2);
}

// Sans USB, le vérin et les accus sont reliés : deux tensions différentes disent
// qu'une des deux mesures est fausse. Retenu jusqu'à ce qu'elles concordent de nouveau.
void Power::compare(uint32_t now, uint16_t busMv, uint16_t packMv) {
  if (in_.onUsb || busy() || battery_.health() == CellHealth::Unknown || battery_.health() == CellHealth::Absent) {
    apartSince_ = now;
    return;
  }
  bool apart = (busMv > packMv ? busMv - packMv : packMv - busMv) > PowerRules::MISMATCH_MV;
  if (apart != apart_) apartSince_ = now;
  apart_ = apart;
  if (now - apartSince_ >= PowerRules::MISMATCH_MS) mismatch_ = apart;
}

void Power::tick(uint32_t now) {
  uint32_t dt = now - now_;
  now_ = now;
  in_ = io_->read();
  uint16_t live = packFromPin(in_.vbatMv, battery_.calibration());
  uint16_t busNow = busFromPin(in_.busMv);
  bus_ += ((float)busNow - bus_) * (float)dt / (float)(dt + 100);

  meter_.sample(now, in_.onUsb, in_.ccMv);
  battery_.sample(now, in_.vbatMv, in_.cellMv, !(en1_ && en2_) && !busy(), in_.onUsb);
  compare(now, (uint16_t)bus_, battery_.livePackMv());
  if (sensors_) contacts_.sample(now, in_.posLeft, in_.posRight);

  ChargeInput c;
  c.now = now;
  c.usb = in_.onUsb;
  c.weakPort = meter_.settled() && meter_.port() == UsbPort::Weak;
  c.mismatch = mismatch_;
  c.statLow = in_.charging;
  c.moving = busy();
  c.stopped = stopped_;
  c.updating = updating_;
  charger_.tick(c, battery_);

  if (!en1_ && now - cutAt_ >= PowerRules::CHARGE_OFF_MS) cut_ = true;
  ActuatorInput a;
  a.now = now;
  a.currentMa = milliamps(in_.currentMv);
  a.driverFault = in_.driverFault;
  a.onUsb = in_.onUsb;
  a.busMv = busNow;
  a.busOk = !mismatch_;
  a.battery = battery_.usable();
  a.packMv = live;
  a.port = meter_.port();
  a.limitMv = limitMv();
  a.chargeOff = !en1_ && cut_ && !charger_.enable1();
  actuator_.tick(a);
  collect(now);
  apply();
}

void Power::end(ActuatorFault why) {
  confirming_ = false;
  finished_ = true;
  fault_ = why;
}

// Le vérin s'est arrêté. Sans capteurs, c'est fini. Avec, le contact du côté visé
// doit le confirmer : le courant et le contact doivent dire la même chose.
void Power::collect(uint32_t now) {
  bool ok;
  if (actuator_.takeFinished(ok)) {
    if (!ok || !sensors_) return end(actuator_.fault());
    confirming_ = true;
    confirmSince_ = now;
  }
  if (!confirming_) return;
  if (contacts_.faulty()) return end(ActuatorFault::SensorFault);
  if (contacts_.state() == (target_ == Side::Left ? Contact::Left : Contact::Right)) return end(ActuatorFault::None);
  if (now - confirmSince_ >= PositionCheck::ARRIVAL_MS) end(contacts_.state() == Contact::Both ? ActuatorFault::SensorFault : ActuatorFault::NotReached);
}

bool Power::takeFinished(bool &ok) {
  if (!finished_) return false;
  finished_ = false;
  ok = fault_ == ActuatorFault::None;
  return true;
}

void Power::setSensors(bool present) {
  if (present != sensors_) contacts_.reset();
  sensors_ = present;
}

ActuatorFault Power::positionFault(Side believed) const {
  if (!sensors_ || busy() || contacts_.state() == Contact::Unknown) return ActuatorFault::None;
  if (contacts_.faulty()) return ActuatorFault::SensorFault;
  if (contacts_.state() == Contact::Both || contacts_.state() == (believed == Side::Left ? Contact::Left : Contact::Right)) return ActuatorFault::None;
  return contacts_.heldMs() >= PositionCheck::LOST_MS ? ActuatorFault::PositionLost : ActuatorFault::None;
}

const char *Power::refusal() const {
  if (stopped_) return "stopped";
  if (updating_) return "updating";
  // Accus pas encore mesurés (première seconde après l'allumage) : on attend.
  if (battery_.health() == CellHealth::Unknown) return "busy";
  if (battery_.usable()) return nullptr;
  if (!in_.onUsb) {
    // La carte vit sur ses accus et n'en voit pas, ou les voit abîmés : la mesure est en panne.
    if (battery_.health() == CellHealth::Absent) return "battery_fault";
    return battery_.level() >= BatteryLevel::TooLow ? "battery_low" : "battery_fault";
  }
  // La prise USB seule. Elle doit fournir assez, et le BUS doit être lisible : rien
  // d'autre ne dirait qu'il s'effondre.
  if (!meter_.settled()) return "busy";
  if (!limitMv()) return "source_weak";
  if (mismatch_ || !busPlausible((uint16_t)bus_)) return "supply_low";
  return nullptr;
}

bool Power::startMove(Side target, bool fromOtherEnd, uint32_t now) {
  if (refusal() || confirming_ || !actuator_.start(target, fromOtherEnd, now)) return false;
  target_ = target;
  finished_ = false;
  fault_ = ActuatorFault::None;
  now_ = now;
  // La charge est coupée tout de suite ; le pont ne se réveillera qu'après.
  if (en1_) applyCharge(false, en2_);
  return true;
}

void Power::allOff(ActuatorFault why, uint32_t now) {
  actuator_.cancel(why, now);
  if (confirming_) end(why);
  collect(now);
  charger_.cut();
  bridge_ = BridgeCommand();
  if (en1_) {
    cutAt_ = now;
    cut_ = false;
  }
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
  // Un désaccord vu avec l'ancien étalonnage ne prouve plus rien.
  apart_ = mismatch_ = false;
  apartSince_ = now_;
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
  s.port = meter_.port();
  s.usableBattery = battery_.usable();
  s.busMv = (uint16_t)bus_;
  s.limitMv = limitMv();
  s.sourceWeak = in_.onUsb && meter_.settled() && !s.limitMv && battery_.health() != CellHealth::Unknown;
  s.mismatch = mismatch_;
  s.sensors = sensors_;
  s.contact = contacts_.faulty() || contacts_.state() != Contact::Both ? contacts_.state() : Contact::Between;
  s.moving = busy();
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
  s.sleepNow = battery_.sleepNow() && !busy();
  return s;
}
