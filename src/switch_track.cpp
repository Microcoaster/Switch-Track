#include "switch_track.h"
#include "sensors.h"

namespace {
const uint32_t SENSOR_FILTER_MS = 20; // anti-rebond du détecteur
}

const char *positionName(Position p) {
  switch (p) {
    case Position::Left: return "left";
    case Position::Right: return "right";
    default: return "unknown";
  }
}

void SwitchTrack::begin(Mover &mover, Position remembered, const CircuitConfig &circuit, bool stopped) {
  mover_ = &mover;
  stopped_ = stopped;
  if (stopped) mover.setStopped(true, 0);
  seq_.configure(circuit);
  seq_.halt(stopped);
  sensorsBegin();
  position_ = remembered;
  target_ = remembered;
}

MoveAnswer SwitchTrack::request(Position target, uint32_t) {
  if (stopped_) return MoveAnswer::Stopped;
  if (moving_) return MoveAnswer::Busy;
  // Pendant une séquence, même « déjà en position » est refusé : la table va bouger seule.
  if (seq_.inSequence()) return MoveAnswer::Sequence;
  if (target == position_) return MoveAnswer::AlreadyThere;
  if (seq_.trainPresent()) return MoveAnswer::TrainPresent;
  if (const char *why = mover_->refusal()) {
    refusal_ = why;
    return MoveAnswer::NotReady;
  }
  start(target);
  return MoveAnswer::Accepted;
}

void SwitchTrack::emergencyStop(uint32_t now) {
  // Le vérin d'abord, sans condition : même si la table est crue immobile.
  mover_->setStopped(true, now);
  stopped_ = true;
  // La table s'arrête là où elle est : sa position n'est plus connue.
  if (moving_) finish(false);
  seq_.halt(true);
  changed_ = true;
}

void SwitchTrack::releaseStop(uint32_t now) {
  if (!stopped_) return;
  mover_->setStopped(false, now);
  stopped_ = false;
  seq_.halt(false);
  changed_ = true;
}

void SwitchTrack::start(Position target) {
  fromOtherEnd_ = position_ != Position::Unknown && position_ != target;
  target_ = target;
  moving_ = true;
  launch_ = true;
  started_ = true;
}

bool SwitchTrack::takeMoveStarted() {
  bool s = started_;
  started_ = false;
  return s;
}

// Un front daté. Une impulsion = le signal est resté actif plus longtemps que
// le filtre ; elle est datée de l'instant où le filtre a été franchi.
void SwitchTrack::edge(uint8_t i, bool low, uint32_t at) {
  if (low == low_[i]) return;
  if (!low && !pulsed_[i] && (int32_t)(at - lowSince_[i]) >= (int32_t)SENSOR_FILTER_MS) {
    seq_.pulse(i + 1, lowSince_[i] + SENSOR_FILTER_MS);  // vu trop tard, mais bien réel
  }
  low_[i] = low;
  lowSince_[i] = at;
  pulsed_[i] = false;
}

void SwitchTrack::finish(bool ok) {
  moving_ = false;
  launch_ = false;
  if (ok) {
    position_ = target_;
  } else {
    position_ = Position::Unknown;  // la table s'est arrêtée on ne sait où
    seq_.moveFailed();
  }
  finished_ = true;
  finishedOk_ = ok;
}

void SwitchTrack::loop(uint32_t now) {
  // La table a quitté sa place sans ordre : un train ne doit plus compter dessus.
  if (!moving_ && position_ != Position::Unknown) {
    if (const char *why = mover_->positionFault(position_ == Position::Left)) {
      position_ = Position::Unknown;
      positionFault_ = why;
      changed_ = true;
      seq_.moveFailed();
    }
  }
  seq_.observe((uint8_t)position_, moving_);
  for (SensorEdge e; sensorsNext(e);) edge(e.sensor, e.low, e.at);
  bool raw = false;
  for (uint8_t i = 0; i < 2; i++) {
    // Recalage : si un front a été manqué, la broche fait foi.
    if (!sensorsPending()) edge(i, sensorLow(i), now);
    if (low_[i] && !pulsed_[i] && (int32_t)(now - lowSince_[i]) >= (int32_t)SENSOR_FILTER_MS) {
      pulsed_[i] = true;  // une impulsion par front
      seq_.pulse(i + 1, lowSince_[i] + SENSOR_FILTER_MS);
    }
    // Un détecteur resté actif garde le verrou, s'il est sur l'aiguillage :
    // le second seulement quand il est utilisé, et jamais le détecteur de sortie.
    Sensor2Role role = seq_.config().sensor2;
    if (low_[i] && pulsed_[i] && (i == 0 || role == Sensor2Role::Zone || role == Sensor2Role::Direction)) raw = true;
  }

  // La logique de circuit décide seule des changements de voie de la séquence.
  seq_.tick(now, (uint8_t)position_, moving_, raw);
  uint8_t wanted;
  if (seq_.takeMove(wanted)) {
    if (stopped_ || moving_ || wanted == (uint8_t)position_ || mover_->refusal()) seq_.moveFailed();
    else start((Position)wanted);
  }
  if (seq_.inside() != lastInside_ || seq_.trainPresent() != lastTrain_ || seq_.stage() != lastStage_ || seq_.seen() != lastSeen_ || seq_.waitingFirstPass() != lastWaiting_) {
    lastTrain_ = seq_.trainPresent();
    lastInside_ = seq_.inside();
    lastStage_ = seq_.stage();
    lastSeen_ = seq_.seen();
    lastWaiting_ = seq_.waitingFirstPass();
    changed_ = true;
  }

  // Tant que takeMoveStarted() n'a pas été lu, la position « inconnue » n'est
  // peut-être pas encore écrite en mémoire : le vérin attend.
  if (!moving_ || started_) return;
  if (launch_) {
    launch_ = false;
    if (!mover_->start(target_ == Position::Left, fromOtherEnd_, now)) finish(false);
    return;
  }
  MoveState m = mover_->poll(now);
  if (m != MoveState::Running) finish(m == MoveState::Arrived);
}

bool SwitchTrack::takeMoveFinished(bool &ok) {
  if (!finished_) return false;
  finished_ = false;
  ok = finishedOk_;
  return true;
}

bool SwitchTrack::takeChanged() {
  bool c = changed_;
  changed_ = false;
  return c;
}

