#include "circuit.h"

const char *circuitModeName(CircuitMode m) {
  return m == CircuitMode::Auto ? "auto" : "manual";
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
    default: return "";
  }
}

void Sequencer::configure(const CircuitConfig &c) {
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
  if (inSequence()) stop(SeqEvent::Cancelled);
}

// Toutes les comparaisons de temps sont signées : elles restent justes quand
// le compteur de millisecondes repasse par zéro (tous les 49 jours).
bool Sequencer::expired(uint32_t now) const {
  return (int32_t)(now - waitFrom_) >= (int32_t)(cfg_.timeoutS * 1000UL);
}

bool Sequencer::pass(uint32_t now) {
  if (anyPass_ && (int32_t)(now - lastPass_) < (int32_t)cfg_.minGapMs) {
    clearAt_ = now + cfg_.clearMs;  // le train est toujours là
    return false;
  }
  anyPass_ = true;
  lastPass_ = now;
  waitFrom_ = now;
  count_++;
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
      if (++left_ >= cfg_.after) stage_ = Stage::Homing;
      break;
    default:
      // Clearing, Homing : un passage de plus que prévu repousse simplement le
      // mouvement (clearAt_ vient d'être repoussé). Switching, Returning : la
      // table bouge déjà, il n'y a plus rien à décider.
      break;
  }
  return true;
}

void Sequencer::tick(uint32_t now, uint8_t position, bool moving, bool sensorActive) {
  position_ = position;
  moving_ = moving;
  if (sensorActive) clearAt_ = now + cfg_.clearMs;
  if (present_ && !sensorActive && (int32_t)(now - clearAt_) >= 0) present_ = false;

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
