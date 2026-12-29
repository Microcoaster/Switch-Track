#include "actuator.h"

const char *actuatorFaultName(ActuatorFault f) {
  switch (f) {
    case ActuatorFault::NoCurrent: return "no_current";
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
  rose_ = high_ = low_ = hot_ = sagging_ = false;
  lowSamples_ = driverCount_ = efuseCount_ = 0;
  ma_ = 0;
  if (p == Phase::Idle || p == Phase::Waiting) out_ = BridgeCommand();
  if (p == Phase::Waking) {
    out_ = BridgeCommand();
    out_.awake = true;   // réveillé, les deux entrées à 0 : rien ne bouge encore
  }
}

bool Actuator::start(Side target, bool fromOtherEnd, uint32_t now) {
  if (active() || target == Side::None) return false;
  target_ = target;
  fromOtherEnd_ = fromOtherEnd;
  probed_ = false;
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
  // Arrivé : la course s'arrête quand le courant est retombé, pas à la fin de la vérification.
  if (phase_ == Phase::Running) report_.runMs = (uint16_t)((why == ActuatorFault::None ? lowSince_ : now) - since_);
  report_.meanMa = samples_ ? (uint16_t)(sum_ / samples_) : 0;
  report_.probed = probed_;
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

void Actuator::sample(const ActuatorInput &in) {
  uint32_t dt = in.now - lastTick_;
  if (dt > 100) dt = 100;
  ma_ += ((float)in.currentMa - ma_) * (float)dt / (float)(dt + Drive::FILTER_MS);
  if (in.currentMa > report_.peakMa) report_.peakMa = in.currentMa;

  // « Monté » doit tenir un peu : un parasite au départ ne compte pas.
  if (ma_ >= cfg_.riseMa) {
    if (!high_) highSince_ = in.now;
    high_ = true;
    if ((int32_t)(in.now - highSince_) >= Drive::RISE_HOLD_MS) rose_ = true;
  } else {
    high_ = false;
  }
}

void Actuator::drive(Side side, const ActuatorInput &in, uint32_t t) {
  // Recalculé à chaque tour : si l'USB est débranché en plein mouvement, le BUS
  // passe de 5 V à la tension des accus, et le découpage suit aussitôt.
  uint32_t duty = dutyLimit(in.onUsb, in.packMv);
  if (t < Drive::RAMP_MS && duty > Drive::RAMP_START) duty = Drive::RAMP_START + (duty - Drive::RAMP_START) * t / Drive::RAMP_MS;
  out_ = bridgeDrive((side == Side::Left) != cfg_.invert, (uint16_t)duty);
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
      if (in.currentMa > Drive::IDLE_MAX_MA) {
        if (t >= Drive::WAKE_FAULT_MS) finish(ActuatorFault::CurrentSense, now);
        break;
      }
      enter(Phase::Running, now);
      report_.onUsb = in.onUsb;
      report_.peakMa = 0;
      sum_ = samples_ = 0;
      drive(target_, in, 0);
      break;

    case Phase::Running: {
      if (faulty(in, now)) return;
      sample(in);
      if (rose_) {
        if (ma_ >= cfg_.endMa) {
          sum_ += (uint32_t)ma_;
          samples_++;
        }
        // Bloqué : le courant reste à la limite.
        if (ma_ >= cfg_.stallMa) {
          if (!hot_) hotSince_ = now;
          hot_ = true;
          if ((int32_t)(now - hotSince_) >= cfg_.stallMs) return finish(ActuatorFault::Stalled, now);
        } else {
          hot_ = false;
        }
        // Arrivé : le courant est retombé, et il le reste.
        if (ma_ < cfg_.endMa) {
          if (!low_) {
            lowSince_ = now;
            lowSamples_ = 0;
          }
          low_ = true;
          if (lowSamples_ < 255) lowSamples_++;
          if ((int32_t)(now - lowSince_) >= Drive::END_HOLD_MS && lowSamples_ >= Drive::END_SAMPLES) {
            // Partie d'une butée connue, la table a une course entière à faire. Un
            // courant qui disparaît tout de suite, c'est plutôt un fil qui lâche.
            bool early = fromOtherEnd_ && !probed_ && lowSince_ - since_ < cfg_.minTravelMs;
            return finish(early ? ActuatorFault::TooFast : ActuatorFault::None, now);
          }
        } else {
          low_ = false;
        }
      } else if (t >= Drive::NO_RISE_MS) {
        if (probed_) return finish(ActuatorFault::NoCurrent, now);
        // Débranché, ou déjà en butée ? Un à-coup dans l'autre sens le dira.
        probed_ = true;
        resting_ = true;
        readyAt_ = now + Drive::REST_MS;
        enter(Phase::Waiting, now);   // pont au repos
        phase_ = Phase::Probing;
        break;
      }
      if (t >= cfg_.maxRunMs) return finish(ActuatorFault::Timeout, now);
      drive(target_, in, t);
      break;
    }

    case Phase::Probing: {
      // Trois temps : repos, réveil, à-coup.
      if (resting_) {
        since_ = now;
        break;
      }
      if (!in.chargeOff) return finish(ActuatorFault::Stopped, now);
      if (t < Drive::WAKE_MS) {
        out_ = BridgeCommand();
        out_.awake = true;
        break;
      }
      if (faulty(in, now)) return;
      sample(in);
      if (rose_) {
        // Le vérin est bien là : retour vers la cible, avec preuve d'arrivée.
        resting_ = true;
        readyAt_ = now + Drive::REST_MS;
        enter(Phase::Waiting, now);
        break;
      }
      if (t >= Drive::WAKE_MS + Drive::PROBE_MS) return finish(ActuatorFault::NoCurrent, now);
      drive(target_ == Side::Left ? Side::Right : Side::Left, in, t - Drive::WAKE_MS);
      break;
    }

    default: break;
  }
  lastTick_ = now;
}
