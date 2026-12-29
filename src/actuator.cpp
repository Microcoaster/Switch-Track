#include "actuator.h"

const char *actuatorFaultName(ActuatorFault f) {
  switch (f) {
    case ActuatorFault::NoCurrent: return "no_current";
    case ActuatorFault::WireLost: return "wire_lost";
    case ActuatorFault::Stalled: return "stalled";
    case ActuatorFault::Timeout: return "timeout";
    case ActuatorFault::TooFast: return "too_fast";
    case ActuatorFault::Driver: return "driver";
    case ActuatorFault::Efuse: return "efuse";
    case ActuatorFault::LowSupply: return "low_supply";
    case ActuatorFault::CurrentSense: return "current_sense";
    case ActuatorFault::Stopped: return "stopped";
    case ActuatorFault::Watchdog: return "watchdog";
    default: return "";
  }
}

uint16_t dutyLimit(bool onUsb, uint16_t packMv) {
  if (onUsb) return 1000;
  // Une tension d'accus impossible ne prouve rien : on suppose des accus pleins.
  if (packMv < 5000 || packMv > 9000) packMv = Drive::PACK_FULL_MV;
  if (packMv <= Drive::VERIN_MAX_MV) return 1000;
  return (uint16_t)((uint32_t)Drive::VERIN_MAX_MV * 1000 / packMv);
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
  sagging_ = false;
  driverCount_ = efuseCount_ = 0;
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

bool Actuator::faulty(const ActuatorInput &in, uint32_t now) {
  if (counted(efuseCount_, in.efuseFault)) {
    finish(ActuatorFault::Efuse, now);
    return true;
  }
  if (counted(driverCount_, in.driverFault)) {
    finish(ActuatorFault::Driver, now);
    return true;
  }
  // Sur USB, la carte ne sait pas mesurer le BUS : une chute sous 4,2 à 4,5 V
  // se voit seulement au défaut du pont.
  if (!in.onUsb && in.packMv < Drive::RUN_MIN_PACK_MV) {
    if (!sagging_) sagSince_ = now;
    sagging_ = true;
    if ((int32_t)(now - sagSince_) >= Drive::SUPPLY_HOLD_MS) {
      finish(ActuatorFault::LowSupply, now);
      return true;
    }
  } else {
    sagging_ = false;
  }
  return false;
}

// La tension moyenne que reçoit le vérin à pleine commande.
static uint16_t meanMv(const ActuatorInput &in) {
  if (in.onUsb) return Drive::USB_MV;
  return in.packMv >= 5000 && in.packMv < Drive::VERIN_MAX_MV ? in.packMv : Drive::VERIN_MAX_MV;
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
  drive(side, dutyLimit(in.onUsb, in.packMv));
  return false;
}

void Actuator::run(const ActuatorInput &in, uint32_t t) {
  uint32_t now = in.now, dt = now - lastTick_;
  if (dt > 100) dt = 100;
  ma_ += ((float)in.currentMa - ma_) * (float)dt / (float)(dt + Drive::FILTER_MS);
  if (in.currentMa > report_.peakMa) report_.peakMa = in.currentMa;
  if (in.onUsb != report_.onUsb) report_.sourceChanged = true;

  // Bloqué : le courant reste près de celui d'un moteur qui ne tourne pas. Ce
  // courant suit la tension : USB et accus n'ont pas la même.
  uint32_t stallMa = (uint32_t)report_.startMa * cfg_.stallPct / 100 * meanMv(in) / startMv_;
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

  // Recalculé à chaque tour : si l'USB est débranché en plein mouvement, le BUS
  // passe de 5 V à la tension des accus, et le découpage suit aussitôt.
  uint32_t duty = dutyLimit(in.onUsb, in.packMv);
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
  if (phase_ != Phase::Waiting && phase_ != Phase::Waking && faulty(in, now)) return;

  switch (phase_) {
    case Phase::Waiting:
      if (!resting_ && in.chargeOff) enter(Phase::Waking, now);
      break;

    case Phase::Waking:
      if (counted(efuseCount_, in.efuseFault)) return finish(ActuatorFault::Efuse, now);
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
      report_.onUsb = in.onUsb;
      startMv_ = meanMv(in);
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
      drive(target_, Drive::RAMP_START);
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
