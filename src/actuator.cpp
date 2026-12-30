#include "actuator.h"

const char *actuatorFaultName(ActuatorFault f) {
  switch (f) {
    case ActuatorFault::NoCurrent: return "no_current";
    case ActuatorFault::WireLost: return "wire_lost";
    case ActuatorFault::Stalled: return "stalled";
    case ActuatorFault::Timeout: return "timeout";
    case ActuatorFault::TooFast: return "too_fast";
    case ActuatorFault::Driver: return "driver";
    case ActuatorFault::LowSupply: return "low_supply";
    case ActuatorFault::SupplyLow: return "supply_low";
    case ActuatorFault::SupplyLost: return "supply_lost";
    case ActuatorFault::CurrentSense: return "current_sense";
    case ActuatorFault::Stopped: return "stopped";
    case ActuatorFault::Watchdog: return "watchdog";
    case ActuatorFault::NotReached: return "position_not_reached";
    case ActuatorFault::SensorFault: return "position_sensor_fault";
    case ActuatorFault::PositionLost: return "position_lost";
    default: return "";
  }
}

uint16_t dutyLimit(uint16_t busMv, uint16_t limitMv) {
  if (!busPlausible(busMv)) busMv = Supply::BUS_WORST_MV;
  if (busMv <= limitMv) return 1000;
  return (uint16_t)((uint32_t)limitMv * 1000 / busMv);
}

BridgeCommand bridgeDrive(bool in1Side, uint16_t duty) {
  if (duty > 1000) duty = 1000;
  BridgeCommand c;
  c.awake = true;
  c.in1 = in1Side ? 1000 : 1000 - duty;
  c.in2 = in1Side ? 1000 - duty : 1000;
  return c;
}

bool Actuator::configure(const ActuatorConfig &c) {
  if (active() || !c.valid()) return false;
  cfg_ = c;
  return true;
}

void Actuator::enter(Phase p, uint32_t now) {
  phase_ = p;
  since_ = now;
  low_ = hot_ = false;
  lowSamples_ = count_ = 0;
  last_ = best_ = 0;
  ma_ = 0;
  if (p == Phase::Idle || p == Phase::Waiting || p == Phase::Waking) out_ = BridgeCommand();
  if (p == Phase::Waking) out_.awake = true;   // réveillé, les deux entrées à 0 : rien ne bouge encore
  if (p == Phase::Settling || p == Phase::Gap) out_ = bridgeDrive(true, 0);   // freiné
}

bool Actuator::start(Side target, bool fromOtherEnd, uint32_t now) {
  if (active() || target == Side::None) return false;
  target_ = target;
  fromOtherEnd_ = fromOtherEnd;
  departed_ = false;
  ran_ = held_ = 0;
  sagging_ = shedding_ = false;
  driverCount_ = stopCount_ = 0;
  busSamples_ = 0;
  busKnown_ = false;
  duty_ = 0;
  moveStart_ = now;
  lastTick_ = now;
  fault_ = ActuatorFault::None;
  finished_ = false;
  sum_ = samples_ = 0;
  report_ = MoveReport();
  if (!resting_) readyAt_ = now;
  enter(Phase::Waiting, now);
  return true;
}

void Actuator::finish(ActuatorFault why, uint32_t now) {
  report_.runMs = (uint16_t)runMs(now);
  report_.meanMa = samples_ ? (uint16_t)(sum_ / samples_) : 0;
  enter(Phase::Idle, now);
  fault_ = why;
  ok_ = why == ActuatorFault::None;
  finished_ = true;
  resting_ = true;
  readyAt_ = now + (ok_ || why == ActuatorFault::Stopped ? Drive::REST_MS : Drive::FAULT_REST_MS);
}

void Actuator::cancel(ActuatorFault why, uint32_t now) {
  if (active()) finish(why, now);
}

bool Actuator::takeFinished(bool &ok) {
  if (!finished_) return false;
  finished_ = false;
  ok = ok_;
  return true;
}

// Un défaut du pont peut battre au rythme de ses nouveaux essais (2 ms) : on
// compte les lectures au lieu d'exiger qu'elles se suivent.
static bool counted(uint8_t &count, bool bad) {
  if (bad) {
    if (count < 255) count++;
  } else if (count) {
    count--;
  }
  return count >= Drive::FAULT_COUNT;
}

// Fixe la tension du vérin pour tout le mouvement, d'après le BUS au repos.
bool Actuator::setSupply(const ActuatorInput &in, uint32_t now) {
  busKnown_ = in.busOk && busPlausible((uint16_t)bus_);
  report_.onUsb = in.onUsb;
  report_.port = in.port;
  report_.limitMv = in.limitMv;
  report_.busMinMv = (uint16_t)bus_;
  // Sans accus, un BUS mal mesuré interdit de partir : rien d'autre ne dirait qu'il s'effondre.
  if (!in.limitMv || (!in.battery && !busKnown_)) {
    finish(ActuatorFault::SupplyLow, now);
    return false;
  }
  // Avec accus, la plus haute des deux mesures : se tromper vers le haut ne fait que ralentir.
  uint16_t high = busKnown_ ? (uint16_t)bus_ : Supply::BUS_WORST_MV;
  if (busKnown_ && in.battery && in.packMv > high && busPlausible(in.packMv)) high = in.packMv;
  duty_ = report_.duty = dutyLimit(high, in.limitMv);
  return true;
}

bool Actuator::faulty(const ActuatorInput &in, uint32_t now) {
  if (counted(driverCount_, in.driverFault)) {
    finish(ActuatorFault::Driver, now);
    return true;
  }
  if (in.onUsb != report_.onUsb || in.port != report_.port) report_.sourceChanged = true;
  // Sans accus, la prise annonce maintenant moins qu'au départ : elle ne suivra pas.
  if (!in.battery && in.limitMv < report_.limitMv) {
    finish(ActuatorFault::SupplyLow, now);
    return true;
  }
  if (in.battery && in.packMv < Drive::RUN_MIN_PACK_MV) {
    if (!sagging_) sagSince_ = now;
    sagging_ = true;
    if ((int32_t)(now - sagSince_) >= Drive::SUPPLY_HOLD_MS) {
      finish(ActuatorFault::LowSupply, now);
      return true;
    }
  } else {
    sagging_ = false;
  }
  // Le BUS baisse. En secours seulement : la tension a été choisie pour que cela n'arrive pas.
  if (!busKnown_) return false;
  if (in.busMv < report_.busMinMv) report_.busMinMv = in.busMv;
  uint16_t rest = (uint16_t)bus_;
  uint16_t stop = in.battery ? Drive::STOP_BATTERY_MV : rest - Drive::STOP_DROP_MV;
  uint16_t shed = in.battery ? Drive::SHED_BATTERY_MV : rest - Drive::SHED_DROP_MV;
  stopCount_ = in.busMv < stop ? stopCount_ + 1 : 0;
  if (stopCount_ >= Drive::STOP_COUNT) {
    finish(ActuatorFault::SupplyLow, now);
    return true;
  }
  if (in.busMv < shed && !report_.shed) {
    if (!shedding_) shedSince_ = now;
    shedding_ = true;
    if ((int32_t)(now - shedSince_) >= Drive::SHED_HOLD_MS) {
      report_.shed = true;
      duty_ = (uint16_t)((uint32_t)duty_ * Drive::SHED_KEEP_PCT / 100);
    }
  } else {
    shedding_ = false;
  }
  return false;
}

void Actuator::drive(Side side, uint32_t duty) {
  out_ = bridgeDrive((side == Side::Left) != cfg_.invert, (uint16_t)duty);
}

// Une impulsion, moteur arrêté. Vrai quand elle est finie ; best_ dit alors le
// courant qui a passé. Il faut deux mesures de suite : un parasite seul ne compte pas.
bool Actuator::pulse(const ActuatorInput &in, Side side, uint32_t t) {
  if (t) {   // la toute première lecture date d'avant l'impulsion
    uint16_t both = in.currentMa < last_ ? in.currentMa : last_;
    if (count_ && both > best_) best_ = both;
    last_ = in.currentMa;
    if (count_ < 255) count_++;
  }
  if (t >= Drive::PULSE_MS && count_ >= Drive::PULSE_SAMPLES) return true;
  drive(side, duty_);
  return false;
}

void Actuator::run(const ActuatorInput &in, uint32_t t) {
  uint32_t now = in.now, dt = now - lastTick_;
  if (dt > 100) dt = 100;
  ma_ += ((float)in.currentMa - ma_) * (float)dt / (float)(dt + Drive::FILTER_MS);
  if (in.currentMa > report_.peakMa) report_.peakMa = in.currentMa;

  // Bloqué : le courant reste près de celui d'un moteur qui ne tourne pas. Ce
  // courant suit la tension : BUS qui baisse, commande réduite.
  uint32_t stallMa = (uint32_t)report_.startMa * cfg_.stallPct / 100 * duty_ / report_.duty;
  if (busKnown_ && busPlausible(in.busMv)) stallMa = stallMa * in.busMv / (uint16_t)bus_;
  if (ma_ >= stallMa) {
    if (!hot_) hotSince_ = now;
    hot_ = true;
    if ((int32_t)(now - hotSince_) >= cfg_.stallMs) return finish(ActuatorFault::Stalled, now);
  } else {
    hot_ = false;
  }

  if (ma_ < cfg_.endMa) {
    if (!low_) {
      lowSince_ = now;
      lowSamples_ = 0;
    }
    low_ = true;
    if (lowSamples_ < 255) lowSamples_++;
    uint16_t hold = report_.checks ? Drive::QUIET_HOLD_MS : Drive::END_HOLD_MS;
    if (t > Drive::RAMP_MS && (int32_t)(now - lowSince_) >= hold && lowSamples_ >= Drive::END_SAMPLES) {
      ran_ += lowSince_ - since_;   // si c'est l'arrivée, la course s'est arrêtée quand le courant est retombé
      held_ = now - lowSince_;
      if (report_.checks < 255) report_.checks++;
      return enter(Phase::Settling, now);
    }
  } else {
    low_ = false;
    if (t > Drive::RAMP_MS + 100u) {   // le départ est passé
      sum_ += (uint32_t)ma_;
      samples_++;
    }
  }
  if (runMs(now) >= cfg_.maxRunMs) return finish(ActuatorFault::Timeout, now);

  uint32_t duty = duty_;
  if (t < Drive::RAMP_MS && duty > Drive::RAMP_START) duty = Drive::RAMP_START + (duty - Drive::RAMP_START) * t / Drive::RAMP_MS;
  drive(target_, duty);
}

void Actuator::tick(const ActuatorInput &in) {
  uint32_t now = in.now;
  if (resting_ && (int32_t)(now - readyAt_) >= 0) resting_ = false;
  if (phase_ == Phase::Idle) {
    lastTick_ = now;
    return;
  }
  if ((int32_t)(now - moveStart_) >= Drive::MOVE_MAX_MS) return finish(ActuatorFault::Timeout, now);
  uint32_t t = now - since_;
  if (phase_ == Phase::Waiting || phase_ == Phase::Waking) {
    // Rien ne tourne encore : c'est le moment de mesurer le BUS.
    bus_ = busSamples_ ? bus_ + ((float)in.busMv - bus_) / 4 : in.busMv;
    if (busSamples_ < 255) busSamples_++;
  } else if (faulty(in, now)) {
    return;
  }

  switch (phase_) {
    case Phase::Waiting:
      if (!resting_ && in.chargeOff) enter(Phase::Waking, now);
      break;

    case Phase::Waking:
      if (t < Drive::WAKE_MS) break;
      if (in.driverFault) {
        if (t >= Drive::WAKE_FAULT_MS) finish(ActuatorFault::Driver, now);
        break;
      }
      // Pont réveillé, vérin non alimenté : la mesure doit dire zéro. Sinon elle
      // est en panne et la fin de course ne se verrait pas.
      if (in.currentMa >= cfg_.endMa) {
        if (t >= Drive::WAKE_FAULT_MS) finish(ActuatorFault::CurrentSense, now);
        break;
      }
      if (!setSupply(in, now)) return;
      enter(Phase::Forward, now);
      pulse(in, target_, 0);
      break;

    case Phase::Settling:
      if (t < Drive::SETTLE_MS) break;
      enter(Phase::Forward, now);
      pulse(in, target_, 0);
      break;

    case Phase::Forward:
      if (!pulse(in, target_, t)) break;
      if (best_ < cfg_.riseMa) {
        enter(Phase::Gap, now);
        break;
      }
      // Le courant passe : la table n'est pas en butée. La course part, ou reprend.
      if (!departed_) report_.startMa = best_;
      departed_ = true;
      ran_ += held_;   // ce n'était pas l'arrivée : la table avançait encore pendant l'attente
      held_ = 0;
      enter(Phase::Running, now);
      drive(target_, duty_ < Drive::RAMP_START ? duty_ : Drive::RAMP_START);
      break;

    case Phase::Gap:
      if (t < Drive::PULSE_GAP_MS) break;
      enter(Phase::Backward, now);
      pulse(in, target_ == Side::Left ? Side::Right : Side::Left, 0);
      break;

    case Phase::Backward:
      if (!pulse(in, target_ == Side::Left ? Side::Right : Side::Left, t)) break;
      if (best_ < cfg_.riseMa) return finish(departed_ ? ActuatorFault::WireLost : ActuatorFault::NoCurrent, now);
      // En butée, et le vérin est bien relié. Partie de l'autre butée, la table avait
      // une course entière à faire : arrivée trop tôt, quelque chose ne va pas. Un vérin au
      // courant trop faible a pu arriver pendant l'attente (held_) : on lui laisse le doute.
      return finish(departed_ && fromOtherEnd_ && ran_ + held_ < cfg_.minTravelMs ? ActuatorFault::TooFast : ActuatorFault::None, now);

    case Phase::Running: run(in, t); break;
    default: break;
  }
  lastTick_ = now;
}
