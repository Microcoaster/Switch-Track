#include "circuit.h"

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
    default: return "";
  }
}

void Sequencer::configure(const CircuitConfig &c) {
  cancel();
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
  if (inSequence()) stop(SeqEvent::Cancelled);
}

// Toutes les comparaisons de temps sont signées : elles restent justes quand
// le compteur de millisecondes repasse par zéro (tous les 49 jours).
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
  if (sensor == 2 && cfg_.sensor2 == Sensor2Role::Release) {
    // Le détecteur de sortie est loin de l'aiguillage : il ne dit rien sur la
    // présence d'un train dessus. Il termine seulement l'attente du départ.
    if (anyPulse_[i] && (int32_t)(now - lastPulse_[i]) < (int32_t)cfg_.minGapMs) return;
    anyPulse_[i] = true;
    lastPulse_[i] = now;
    push(SeqEvent::Released);
    if (stage_ == Stage::Leaving) stage_ = Stage::Homing;
    return;
  }
  // Anti-rebond : une impulsion trop proche de la précédente, sur le même
  // détecteur, ne compte pas. Elle prouve seulement que le train est encore là.
  if (anyPulse_[i] && (int32_t)(now - lastPulse_[i]) < (int32_t)cfg_.minGapMs) {
    clearAt_ = now + cfg_.clearMs;
    return;
  }
  anyPulse_[i] = true;
  lastPulse_[i] = now;
  present_ = true;
  clearAt_ = now + cfg_.clearMs;

  switch (cfg_.sensor2) {
    case Sensor2Role::Off:
    case Sensor2Role::Release:  // seul le détecteur 1 arrive ici
      countPass(now, Direction::Unknown);
      break;
    case Sensor2Role::Zone:
      if (!inside_) {
        inside_ = sensor;  // le train entre
        insideSince_ = now;
        stuckSaid_ = false;
      } else if (sensor != inside_) {
        Direction d = inside_ == 1 ? Direction::Forward : Direction::Backward;
        inside_ = 0;       // il est sorti de l'autre côté : une traversée
        countPass(now, d);
      } else {
        inside_ = 0;       // il est ressorti par où il était entré : pas une traversée
        push(SeqEvent::TurnedBack);
      }
      break;
    case Sensor2Role::Direction:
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
      // est traité comme en mode manuel.
      if (cfg_.passesBeforeSwitch() && (position_ == 1 || position_ == 2) && (cfg_.entry == 0 || position_ == cfg_.entry) && !moving_) {
        home_ = position_;
        seen_ = 1;
        left_ = 0;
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
  if (sensorActive) clearAt_ = now + cfg_.clearMs;

  // Direction : le second détecteur n'a rien vu à temps. Le passage compte quand même.
  if (half_ && (int32_t)(now - halfAt_) >= (int32_t)cfg_.pairMs) {
    half_ = 0;
    push(SeqEvent::SensorMissing);
    countPass(now, Direction::Unknown);
  }
  // Zone : tant que le train est entre les deux détecteurs, il est sur l'aiguillage.
  if (inside_) {
    clearAt_ = now + cfg_.clearMs;
    if (!stuckSaid_ && (int32_t)(now - insideSince_) >= (int32_t)(cfg_.timeoutS * 1000UL)) {
      stuckSaid_ = true;
      push(SeqEvent::Stuck);
    }
  }
  if (present_ && !sensorActive && !inside_ && (int32_t)(now - clearAt_) >= 0) present_ = false;

  switch (stage_) {
    case Stage::Idle:
      break;
    case Stage::Counting:
    case Stage::Leaving:
      if (expired(now)) stop(SeqEvent::Timeout);
      break;
    case Stage::Clearing:
      if (!present_) {
        wantMove_ = true;
        moveTarget_ = away();
        stage_ = Stage::Switching;
      }
      break;
    case Stage::Switching:
      if (!wantMove_ && !moving && position == away()) {
        push(SeqEvent::Switched);
        if (cfg_.after == 0) {
          stop(SeqEvent::Done);  // rien à attendre : la table reste sur la nouvelle voie
        } else {
          waitFrom_ = now;  // l'attente du passage suivant commence maintenant
          stage_ = Stage::Leaving;
        }
      }
      break;
    case Stage::Homing:
      if (!present_) {
        if (cfg_.returnHome) {
          wantMove_ = true;
          moveTarget_ = home_;
          stage_ = Stage::Returning;
        } else {
          stop(SeqEvent::Done);
        }
      }
      break;
    case Stage::Returning:
      if (!wantMove_ && !moving && position == home_) stop(SeqEvent::Done);
      break;
  }
}
