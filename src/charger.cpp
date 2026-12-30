#include "charger.h"

const char *chargeStateName(ChargeState s) {
  switch (s) {
    case ChargeState::Checking: return "checking";
    case ChargeState::Testing: return "testing";
    case ChargeState::Charging: return "charging";
    case ChargeState::Measuring: return "charging";   // pause d'une seconde : inutile à montrer
    case ChargeState::Paused: return "paused";
    case ChargeState::Full: return "full";
    case ChargeState::Blocked: return "blocked";
    case ChargeState::Waiting: return "waiting";
    case ChargeState::Fault: return "fault";
    case ChargeState::Waking: return "waking";
    default: return "off";
  }
}

const char *chargeReasonName(ChargeReason r) {
  switch (r) {
    case ChargeReason::Stopped: return "stopped";
    case ChargeReason::Updating: return "updating";
    case ChargeReason::NotCalibrated: return "not_calibrated";
    case ChargeReason::NoBattery: return "no_battery";
    case ChargeReason::CellLow: return "cell_low";
    case ChargeReason::CellBad: return "cell_bad";
    case ChargeReason::Mismatch: return "measure_mismatch";
    case ChargeReason::Interlock: return "interlock";
    case ChargeReason::Timeout: return "timeout";
    case ChargeReason::Suspended: return "suspended";
    case ChargeReason::NotCharging: return "not_charging";
    case ChargeReason::Replug: return "replug";
    case ChargeReason::Warm: return "warm";
    case ChargeReason::Supervisor: return "supervisor";
    default: return "";
  }
}

void Charger::cut() { en1_ = en2_ = false; }

void Charger::go(ChargeState s, uint32_t now, ChargeReason r) {
  state_ = s;
  reason_ = r;
  since_ = now;
  // Les deux autorisations sont décidées ici, et nulle part ailleurs.
  en1_ = s == ChargeState::Charging || s == ChargeState::Measuring || s == ChargeState::Waking || (s == ChargeState::Testing && testStep_ == 0);
  en2_ = s == ChargeState::Charging || s == ChargeState::Paused || s == ChargeState::Waking || (s == ChargeState::Testing && testStep_ == 1);
  if (s != ChargeState::Charging && s != ChargeState::Measuring && s != ChargeState::Paused) warm_ = false;
  // Le témoin se juge depuis ce changement.
  windowStart_ = now;
  statSince_ = now;
  longestLow_ = 0;
  edges_ = 0;
}

void Charger::watchStat(const ChargeInput &in) {
  // Un clignotement à 1 Hz donne dix changements en 5 s ; un ou deux, au départ
  // d'une charge, ne veulent rien dire. On compte donc par tranches.
  if (in.now - windowStart_ >= Charge::STAT_WINDOW_MS) {
    windowStart_ = in.now;
    edges_ = 0;
  }
  if (in.statLow != stat_) {
    stat_ = in.statLow;
    statSince_ = in.now;
    if (edges_ < 255) edges_++;
  }
  if (stat_ && in.now - statSince_ > longestLow_) longestLow_ = in.now - statSince_;
}

const char *Charger::wakeBattery(const Battery &battery) {
  if (state_ != ChargeState::Blocked || reason_ != ChargeReason::NoBattery || !battery.rested()) return "not_needed";
  if (wakeUsed_) return "already_tried";
  wakeAsked_ = true;
  return nullptr;
}

// Accus chauds : le total s'arrête de monter autour de 8,0 V, chargeur toujours en marche.
void Charger::watchWarm(uint32_t now, const Battery &battery) {
  uint16_t total = battery.livePackMv();
  if (!stat_ || total < Charge::WARM_MIN_MV || total > Charge::WARM_MAX_MV) {
    warm_ = false;
    return;
  }
  uint16_t off = total > warmRef_ ? total - warmRef_ : warmRef_ - total;
  if (warm_ && off <= Charge::WARM_FLAT_MV) return;
  warm_ = true;   // premier passage, ou la tension bouge encore : on repart d'ici
  warmSince_ = now;
  warmRef_ = total;
}

void Charger::full(uint32_t now, ChargeReason why) {
  if (!full_) fullAt_ = now;
  full_ = true;
  fullWhy_ = why;
  chargerDone_ = false;
  refused_ = 0;
  go(ChargeState::Full, now, why);
}

// Durée maximale atteinte. Des accus chauds et stables n'iront pas plus loin : c'est fini.
void Charger::expire(uint32_t now, const Battery &battery) {
  if (warm_ && battery.livePackMv() >= Charge::WARM_MIN_MV) full(now, ChargeReason::Warm);
  else go(ChargeState::Fault, now, ChargeReason::Timeout);
}

void Charger::decide(const ChargeInput &in, const Battery &battery) {
  uint32_t now = in.now;
  auto block = [&](ChargeReason r) {
    if (state_ != ChargeState::Blocked || reason_ != r) go(ChargeState::Blocked, now, r);
  };
  if (!full_ && timedOut()) return go(ChargeState::Fault, now, ChargeReason::Timeout);
  if (battery.health() == CellHealth::Absent) return block(ChargeReason::NoBattery);
  if (battery.health() != CellHealth::Ok) return block(ChargeReason::CellBad);
  if (!battery.calibration().done) return block(ChargeReason::NotCalibrated);
  if (in.mismatch) return block(ChargeReason::Mismatch);
  if (battery.minCellMv() < Charge::CELL_MIN_MV) return block(ChargeReason::CellLow);

  uint16_t top = battery.maxCellMv();
  bool session = state_ == ChargeState::Measuring;
  if (full_) {
    // Une nouvelle charge commence quand les accus ont assez baissé, avec sa propre durée maximale.
    uint16_t resume = fullWhy_ == ChargeReason::Warm ? Charge::WARM_RESUME_MV : fullWhy_ == ChargeReason::Supervisor ? Charge::SUPERVISOR_MV : Charge::CELL_RESUME_MV;
    if (state_ != ChargeState::Full) return full(now, fullWhy_);   // revient d'un blocage passager
    if (top >= resume || now - fullAt_ < Charge::RECHARGE_GAP_MS) return;
    full_ = false;
    elapsedMs_ = 0;
    weak_ = false;
  }
  // Le chargeur s'est arrêté avec un accu haut et un total trop bas : c'est le surveillant
  // de la carte (U21) qui a coupé, un accu étant plein avant l'autre.
  if (chargerDone_ && top >= Charge::SUPERVISOR_MV && battery.packMv() < Charge::PACK_FULL_MV) return full(now, ChargeReason::Supervisor);
  if (top >= Charge::CELL_STOP_MV || (chargerDone_ && top >= Charge::CELL_DONE_MV) || (!session && top >= Charge::CELL_RESUME_MV)) return full(now, ChargeReason::None);
  if (chargerDone_) {
    // Le chargeur s'est arrêté alors que les accus ne sont pas pleins.
    chargerDone_ = false;
    if (refused_ < 255) refused_++;
    return go(ChargeState::Waiting, now, refused_ >= Charge::REPLUG_AFTER ? ChargeReason::Replug : ChargeReason::NotCharging);
  }
  if (!tested_) {
    testStep_ = 0;
    return go(ChargeState::Testing, now);
  }
  go(ChargeState::Charging, now);
}

void Charger::tick(const ChargeInput &in, const Battery &battery) {
  uint32_t now = in.now, dt = now - last_;
  last_ = now;
  watchStat(in);

  // Pas d'USB : tout à 0, et tout recommence au prochain branchement.
  if (!in.usb) {
    if (usb_ || !unplugged_) unpluggedSince_ = now;
    unplugged_ = true;
    usb_ = false;
    tested_ = wakeUsed_ = wakeAsked_ = full_ = chargerDone_ = false;
    refused_ = 0;
    // Sauf le temps de charge : un câble qui bouge ne doit pas redonner douze heures.
    if (now - unpluggedSince_ >= Charge::NEW_CHARGE_MS) {
      elapsedMs_ = 0;
      weak_ = false;
    }
    if (state_ != ChargeState::Off) go(ChargeState::Off, now);
    cut();
    return;
  }
  if (!usb_) {
    usb_ = true;
    unplugged_ = false;
    usbSince_ = now;
  }
  if (state_ == ChargeState::Fault) return cut();
  // Le témoin reste surveillé après l'essai des blocages : s'il dit « en charge » alors
  // qu'une autorisation manque, un blocage vient de tomber en panne.
  if (en1_ && en2_) allowedAt_ = now;
  else if (state_ != ChargeState::Testing && stat_ && now - statSince_ >= Charge::STAT_LOW_MS && now - allowedAt_ >= Charge::STAT_LOW_MS)
    return go(ChargeState::Fault, now, ChargeReason::Interlock);
  if (in.stopped || in.updating) {
    ChargeReason r = in.stopped ? ChargeReason::Stopped : ChargeReason::Updating;
    if (state_ != ChargeState::Blocked || reason_ != r) go(ChargeState::Blocked, now, r);
    wakeAsked_ = false;
    return;
  }
  if (now - usbSince_ < Charge::USB_STEADY_MS) return cut();

  // Le temps compté couvre toute la charge, pauses comprises.
  bool session = state_ == ChargeState::Charging || state_ == ChargeState::Measuring || state_ == ChargeState::Paused;
  if (session || state_ == ChargeState::Testing || state_ == ChargeState::Waking) elapsedMs_ += dt;
  if (session && in.weakPort) weak_ = true;
  if (session && timedOut()) return expire(now, battery);

  if (in.moving) {
    if (session) {
      if (state_ != ChargeState::Paused) go(ChargeState::Paused, now);
    } else if (en1_ || en2_) {
      go(ChargeState::Checking, now);   // un essai interrompu recommencera
    }
    return;
  }

  switch (state_) {
    case ChargeState::Off:
      go(ChargeState::Checking, now);
      break;

    case ChargeState::Paused:
      go(ChargeState::Measuring, now);
      break;

    case ChargeState::Checking:
    case ChargeState::Measuring:
    case ChargeState::Blocked:
    case ChargeState::Full:
      if (wakeAsked_) {
        wakeAsked_ = false;
        wakeUsed_ = true;
        go(ChargeState::Waking, now);
        break;
      }
      if (battery.rested()) decide(in, battery);
      break;

    case ChargeState::Waking:
      if (now - since_ >= Charge::WAKE_PULSE_MS) go(ChargeState::Checking, now);
      break;

    case ChargeState::Testing:
      // Une seule autorisation à la fois : le chargeur ne doit pas charger.
      if (longestLow_ >= Charge::STAT_LOW_MS) {
        go(ChargeState::Fault, now, ChargeReason::Interlock);
      } else if (now - since_ >= Charge::TEST_MS) {
        if (testStep_ == 0) {
          testStep_ = 1;
          go(ChargeState::Testing, now);
        } else {
          tested_ = true;
          go(ChargeState::Checking, now);
        }
      }
      break;

    case ChargeState::Charging: {
      uint32_t t = now - since_;
      if (battery.liveMaxCellMv() >= Charge::CELL_LIVE_MV) {
        go(ChargeState::Measuring, now);
        break;
      }
      if (t >= Charge::STAT_SETTLE_MS) {
        if (blinking()) {
          go(ChargeState::Waiting, now, ChargeReason::Suspended);
          break;
        }
        if (!stat_ && now - statSince_ >= Charge::STAT_HIGH_MS) {
          chargerDone_ = true;
          go(ChargeState::Measuring, now);
          break;
        }
      }
      if (t >= Charge::WARM_SETTLE_MS) {
        watchWarm(now, battery);
        if (warm_ && now - warmSince_ >= (weak_ ? 2 : 1) * Charge::WARM_HOLD_MS) {
          full(now, ChargeReason::Warm);
          break;
        }
      }
      if (t >= (battery.maxCellMv() >= Charge::NEAR_FULL_MV ? Charge::MEASURE_NEAR_MS : Charge::MEASURE_EVERY_MS)) {
        refused_ = 0;   // il charge vraiment
        go(ChargeState::Measuring, now);
      }
      break;
    }

    case ChargeState::Waiting:
      if (now - since_ >= Charge::RETRY_MS) go(ChargeState::Checking, now);
      break;

    default: break;
  }
}
