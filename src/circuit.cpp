#include "circuit.h"

const char *circuitModeName(CircuitMode m) {
  switch (m) {
    case CircuitMode::Rollback: return "rollback";
    case CircuitMode::Swing: return "swing";
    default: return "classic";
  }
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
      // Une séquence ne démarre que si le train arrive par la voie d'entrée,
      // table immobile. Sinon le passage est traité comme sur un aiguillage simple.
      if (cfg_.passesBeforeSwitch() && position_ == cfg_.entry && !moving_) {
        seen_ = 1;
        push(SeqEvent::Started);
        stage_ = seen_ >= cfg_.passesBeforeSwitch() ? Stage::Clearing : Stage::Counting;
      }
      break;
    case Stage::Counting:
      if (++seen_ >= cfg_.passesBeforeSwitch()) stage_ = Stage::Clearing;
      break;
    case Stage::Leaving:
      stage_ = Stage::Homing;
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
        moveTarget_ = cfg_.exit();
        stage_ = Stage::Switching;
      }
      break;
    case Stage::Switching:
      if (!wantMove_ && !moving && position == cfg_.exit()) {
        waitFrom_ = now;  // l'attente du départ commence maintenant
        stage_ = Stage::Leaving;
        push(SeqEvent::Switched);
      }
      break;
    case Stage::Homing:
      if (!present_) {
        if (cfg_.returnHome) {
          wantMove_ = true;
          moveTarget_ = cfg_.entry;
          stage_ = Stage::Returning;
        } else {
          stop(SeqEvent::Done);
        }
      }
      break;
    case Stage::Returning:
      if (!wantMove_ && !moving && position == cfg_.entry) stop(SeqEvent::Done);
      break;
  }
}
