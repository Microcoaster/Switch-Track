#include "circuit.h"

namespace {
const int32_t MOVE_MAX_MS = 15000;  // un changement de voie plus long est un échec
}

const char *circuitModeName(CircuitMode m) {
  return m == CircuitMode::Auto ? "auto" : "manual";
}

const char *sensor2Name(Sensor2Role r) {
  return r == Sensor2Role::Zone ? "zone" : r == Sensor2Role::Direction ? "direction" : r == Sensor2Role::Release ? "release" : "off";
}

const char *directionName(Direction d) {
  return d == Direction::Forward ? "forward" : d == Direction::Backward ? "backward" : "unknown";
}

const char *stageName(Stage s) {
  switch (s) {
    case Stage::Counting: return "counting";
    case Stage::Clearing: return "clearing";
    case Stage::Switching: return "switching";
    case Stage::Leaving: return "leaving";
    case Stage::Homing: return "homing";
    case Stage::Returning: return "returning";
    default: return "idle";
  }
}

const char *seqEventName(SeqEvent e) {
  switch (e) {
    case SeqEvent::Started: return "sequence_started";
    case SeqEvent::Switched: return "sequence_switched";
    case SeqEvent::Done: return "sequence_done";
    case SeqEvent::Timeout: return "sequence_timeout";
    case SeqEvent::MoveFailed: return "sequence_failed";
    case SeqEvent::Cancelled: return "sequence_cancelled";
    case SeqEvent::TurnedBack: return "train_turned_back";
    case SeqEvent::Stuck: return "train_stuck";
    case SeqEvent::SensorMissing: return "sensor_missing";
    case SeqEvent::Released: return "train_released";
    case SeqEvent::SensorStuck: return "sensor_stuck";
    default: return "";
  }
}

void Sequencer::configure(const CircuitConfig &c) {
  inside_ = 0;
  half_ = 0;
  absorb_ = 0;
  if (inSequence()) stop(SeqEvent::Cancelled);
  cfg_ = c;
}

void Sequencer::push(SeqEvent e) {
  if (queued_ < sizeof(queue_) / sizeof(queue_[0])) queue_[queued_++] = e;
}

SeqEvent Sequencer::takeEvent() {
  if (!queued_) return SeqEvent::None;
  SeqEvent e = queue_[0];
  for (uint8_t i = 1; i < queued_; i++) queue_[i - 1] = queue_[i];
  queued_--;
  return e;
}

bool Sequencer::takeMove(uint8_t &target) {
  if (!wantMove_) return false;
  wantMove_ = false;
  target = moveTarget_;
  return true;
}

void Sequencer::stop(SeqEvent why) {
  stage_ = Stage::Idle;
  seen_ = 0;
  left_ = 0;
  wantMove_ = false;
  push(why);
}

void Sequencer::moveFailed() {
  if (inSequence()) stop(SeqEvent::MoveFailed);
}

void Sequencer::cancel() {
  inside_ = 0;
  half_ = 0;
  absorb_ = 0;
  present_ = false;
  override_ = true;
  rearm_ = Rearm::No;
  if (inSequence()) stop(SeqEvent::Cancelled);
}

void Sequencer::halt(bool on) {
  if (on == halted_) return;
  halted_ = on;
  if (!on) {
    rearm_ = Rearm::Fresh;
  } else if (inSequence()) {
    stop(SeqEvent::Cancelled);
  }
}

void Sequencer::setMode(CircuitMode m) {
  if (m == CircuitMode::Manual && inSequence()) stop(SeqEvent::Cancelled);
  cfg_.mode = m;
}

// Les échéances proches se comparent en signé : c'est juste quand le compteur
// de millisecondes repasse par zéro (tous les 49 jours). L'anti-rebond, lui,
// mesure un âge qui peut dépasser 24 jours : il se calcule en non signé.
bool Sequencer::expired(uint32_t now) const {
  return (int32_t)(now - waitFrom_) >= (int32_t)(cfg_.timeoutS * 1000UL);
}

bool Sequencer::pass(uint32_t now) {
  uint32_t before = count_;
  pulse(1, now);
  return count_ != before;
}

bool Sequencer::takePass(Direction &direction) {
  if (!passesPending_) return false;
  passesPending_--;
  direction = lastDirection_;
  return true;
}

void Sequencer::pulse(uint8_t sensor, uint32_t now) {
  if (sensor != 1 && sensor != 2) return;
  if (sensor == 2 && cfg_.sensor2 == Sensor2Role::Off) return;
  uint8_t i = sensor - 1;
  // Second détecteur sur une branche où la table n'est pas : aucun train ne
  // peut l'atteindre par l'aiguillage. Son impulsion ne dit rien, on l'ignore.
  if (sensor == 2 && cfg_.sensor2 == Sensor2Role::Zone && !inside_ && !zoneOnPath()) return;
  if (sensor == 2 && cfg_.sensor2 == Sensor2Role::Release) {
    // Le détecteur de sortie est loin de l'aiguillage : il ne dit rien sur la
    // présence d'un train dessus. Il termine seulement l'attente du départ.
    if (anyPulse_[i] && (uint32_t)(now - lastPulse_[i]) < cfg_.minGapMs) return;
    anyPulse_[i] = true;
    lastPulse_[i] = now;
    push(SeqEvent::Released);
    if (stage_ == Stage::Leaving) stage_ = Stage::Homing;
    // Train rapide : il atteint la sortie avant la fin du changement de voie.
    else if (stage_ == Stage::Clearing || stage_ == Stage::Switching) released_ = true;
    return;
  }
  // Anti-rebond : une impulsion trop proche de la précédente, sur le même
  // détecteur, ne compte pas. Elle prouve seulement que le train est encore là.
  if (anyPulse_[i] && (uint32_t)(now - lastPulse_[i]) < cfg_.minGapMs) {
    lastPulse_[i] = now;  // le délai repart du dernier rebond
    present_ = true;
    clearAt_ = now + cfg_.clearMs;
    return;
  }
  anyPulse_[i] = true;
  lastPulse_[i] = now;
  present_ = true;
  clearAt_ = now + cfg_.clearMs;
  if (!halted_ && rearm_ == Rearm::WaitPass) rearm_ = Rearm::WaitClear;

  switch (cfg_.sensor2) {
    case Sensor2Role::Off:
    case Sensor2Role::Release:  // seul le détecteur 1 arrive ici
      countPass(now, Direction::Unknown);
      break;
    case Sensor2Role::Zone:
      if (!inside_ && !zoneOnPath()) {
        countPass(now, Direction::Unknown);  // table sur l'autre branche : un seul détecteur utile
        break;
      }
      if (!inside_) {
        inside_ = sensor;  // le train entre
        insideSince_ = now;
        stuckSaid_ = false;
      } else if (sensor != inside_) {
        Direction d = inside_ == 1 ? Direction::Forward : Direction::Backward;
        inside_ = 0;       // il est sorti de l'autre côté : une traversée
        countPass(now, d);
      } else if (stuckSaid_) {
        // Le train précédent n'a jamais été vu ressortir. Impossible de savoir
        // s'il recule ou si un autre train arrive : on reste verrouillé.
        insideSince_ = now;
        stuckSaid_ = false;
      } else {
        inside_ = 0;       // il est ressorti par où il était entré : pas une traversée
        push(SeqEvent::TurnedBack);
      }
      break;
    case Sensor2Role::Direction:
      if (absorb_ == sensor && (int32_t)(now - absorbUntil_) < 0) {
        absorb_ = 0;  // train lent : la seconde moitié d'un passage déjà compté
        break;
      }
      absorb_ = 0;
      if (!half_) {
        half_ = sensor;
        halfAt_ = now;
      } else if (sensor != half_) {
        Direction d = half_ == 1 ? Direction::Forward : Direction::Backward;
        half_ = 0;
        countPass(now, d);
      } else {
        // Deux fois le même détecteur : l'autre a manqué le passage précédent.
        push(SeqEvent::SensorMissing);
        countPass(now, Direction::Unknown);
        halfAt_ = now;
      }
      break;
  }
}

void Sequencer::countPass(uint32_t now, Direction d) {
  waitFrom_ = now;
  count_++;
  lastDirection_ = d;
  if (passesPending_ < 255) passesPending_++;
  present_ = true;
  clearAt_ = now + cfg_.clearMs;

  switch (stage_) {
    case Stage::Idle:
      // Une séquence ne démarre que table immobile, dans une position connue et,
      // si une position de départ est exigée, dans celle-là. Sinon le passage
      // est traité comme en mode manuel. Jamais pendant un arrêt d'urgence, ni
      // au premier passage après le réarmement : ce train était peut-être déjà là.
      if (!halted_ && rearm_ == Rearm::No && cfg_.passesBeforeSwitch() && (position_ == 1 || position_ == 2) && (cfg_.entry == 0 || position_ == cfg_.entry) && !moving_) {
        home_ = position_;
        seen_ = 1;
        left_ = 0;
        released_ = false;
        push(SeqEvent::Started);
        stage_ = seen_ >= cfg_.passesBeforeSwitch() ? Stage::Clearing : Stage::Counting;
      }
      break;
    case Stage::Counting:
      if (++seen_ >= cfg_.passesBeforeSwitch()) stage_ = Stage::Clearing;
      break;
    case Stage::Leaving:
      // Avec un détecteur de sortie, c'est lui qui décide : on compte sans conclure.
      if (++left_ >= cfg_.after && cfg_.sensor2 != Sensor2Role::Release) stage_ = Stage::Homing;
      break;
    default:
      // Clearing, Homing : un passage de plus que prévu repousse simplement le
      // mouvement (clearAt_ vient d'être repoussé). Switching, Returning : la
      // table bouge déjà, il n'y a plus rien à décider.
      break;
  }
}


void Sequencer::tick(uint32_t now, uint8_t position, bool moving, bool sensorActive) {
  position_ = position;
  moving_ = moving;

  // Un détecteur resté actif garde le verrou. Au-delà de timeoutS, le module
  // le signale ; l'utilisateur peut passer outre avec cancel().
  if (!sensorActive) {
    activeSince_ = 0;
    activeSaid_ = false;
    override_ = false;
  } else {
    if (!activeSince_) activeSince_ = now | 1;
    if (!activeSaid_ && (int32_t)(now - activeSince_) >= (int32_t)(cfg_.timeoutS * 1000UL)) {
      activeSaid_ = true;
      push(SeqEvent::SensorStuck);
    }
  }
  bool active = sensorActive && !override_;
  if (active) {
    present_ = true;
    clearAt_ = now + cfg_.clearMs;
  }

  // Direction : le second détecteur n'a rien vu à temps. Le passage compte quand même.
  if (half_ && (int32_t)(now - halfAt_) >= (int32_t)cfg_.pairMs) {
    absorb_ = 3 - half_;
    absorbUntil_ = now + cfg_.clearMs;
    half_ = 0;
    push(SeqEvent::SensorMissing);
    countPass(now, Direction::Unknown);
  }
  if (half_) clearAt_ = now + cfg_.clearMs;  // train vu à moitié : il est là
  // Zone : tant que le train est entre les deux détecteurs, il est sur l'aiguillage.
  if (inside_) {
    clearAt_ = now + cfg_.clearMs;
    if (!stuckSaid_ && (int32_t)(now - insideSince_) >= (int32_t)(cfg_.timeoutS * 1000UL)) {
      stuckSaid_ = true;
      push(SeqEvent::Stuck);
    }
  }
  // Pendant un arrêt d'urgence, rien ne dit que le train avance : il reste là.
  if (halted_ && present_) clearAt_ = now + cfg_.clearMs;
  if (present_ && !active && !inside_ && !half_ && (int32_t)(now - clearAt_) >= 0) present_ = false;
  if (!halted_) {
    if (rearm_ == Rearm::Fresh) rearm_ = Rearm::WaitPass;
    else if (rearm_ == Rearm::WaitClear && !present_) rearm_ = Rearm::No;
  }

  switch (stage_) {
    case Stage::Idle:
      break;
    case Stage::Counting:
    case Stage::Leaving:
      // Pas d'abandon tant qu'un train est sur l'aiguillage : il va passer.
      if (!present_ && !half_ && expired(now)) stop(SeqEvent::Timeout);
      break;
    case Stage::Clearing:
      if (!present_) {
        wantMove_ = true;
        moveTarget_ = away();
        moveAskedAt_ = now;
        stage_ = Stage::Switching;
      }
      break;
    case Stage::Switching:
      if (!wantMove_ && !moving && position == away()) {
        push(SeqEvent::Switched);
        if (cfg_.after == 0 && cfg_.sensor2 != Sensor2Role::Release) {
          stop(SeqEvent::Done);  // rien à attendre : la table reste sur la nouvelle voie
        } else {
          waitFrom_ = now;  // l'attente du passage suivant commence maintenant
          stage_ = released_ ? Stage::Homing : Stage::Leaving;
        }
      } else if ((int32_t)(now - moveAskedAt_) >= MOVE_MAX_MS) {
        stop(SeqEvent::MoveFailed);  // la table n'est jamais arrivée
      }
      break;
    case Stage::Homing:
      if (!present_) {
        if (cfg_.returnHome) {
          wantMove_ = true;
          moveTarget_ = home_;
          moveAskedAt_ = now;
          stage_ = Stage::Returning;
        } else {
          stop(SeqEvent::Done);
        }
      }
      break;
    case Stage::Returning:
      if (!wantMove_ && !moving && position == home_) stop(SeqEvent::Done);
      else if ((int32_t)(now - moveAskedAt_) >= MOVE_MAX_MS) stop(SeqEvent::MoveFailed);
      break;
  }
}
