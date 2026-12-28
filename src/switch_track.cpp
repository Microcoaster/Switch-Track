#include "switch_track.h"

// Sur un ESP32 nu, il n'y a ni vérin ni carte : le mouvement est simulé.
//   IO14 relié à la masse = le détecteur voit un train.
//   IO26 / IO27 = voyants LEFT / RIGHT (facultatifs, allumés à 1).
// Sur la carte v1.0, cette partie pilotera le DRV8876 et lira le courant.
namespace {
const int PIN_SENSOR = 14;
const int PIN_LED_LEFT = 26;
const int PIN_LED_RIGHT = 27;
const uint32_t MOVE_MS = 1200;        // durée simulée d'un changement de voie
const uint32_t SENSOR_FILTER_MS = 20; // anti-rebond du détecteur
}

const char *positionName(Position p) {
  switch (p) {
    case Position::Left: return "left";
    case Position::Right: return "right";
    default: return "unknown";
  }
}

void SwitchTrack::begin(Position remembered, const CircuitConfig &circuit) {
  seq_.configure(circuit);
  pinMode(PIN_SENSOR, INPUT_PULLUP);
  pinMode(PIN_LED_LEFT, OUTPUT);
  pinMode(PIN_LED_RIGHT, OUTPUT);
  position_ = remembered;
  target_ = remembered;
}

MoveAnswer SwitchTrack::request(Position target, uint32_t now) {
  if (moving_) return MoveAnswer::Busy;
  if (target == position_) return MoveAnswer::AlreadyThere;
  if (seq_.inSequence()) return MoveAnswer::Sequence;
  if (seq_.trainPresent()) return MoveAnswer::TrainPresent;
  start(target, now);
  return MoveAnswer::Accepted;
}

void SwitchTrack::start(Position target, uint32_t now) {
  target_ = target;
  moving_ = true;
  moveStart_ = now;
}

void SwitchTrack::simulatePass(uint32_t now) {
  if (seq_.pass(now)) trainPass_ = true;
}

void SwitchTrack::loop(uint32_t now) {
  // Détecteur : un passage = le signal reste présent plus longtemps que le filtre.
  bool raw = digitalRead(PIN_SENSOR) == LOW;
  if (raw != sensorLast_) {
    sensorLast_ = raw;
    sensorSince_ = now;
  } else if (raw && sensorSince_ && now - sensorSince_ >= SENSOR_FILTER_MS) {
    sensorSince_ = 0;  // une impulsion par front
    if (seq_.pass(now)) trainPass_ = true;
  }

  // La logique de circuit décide seule des changements de voie de la séquence.
  seq_.tick(now, (uint8_t)position_, moving_, raw);
  uint8_t wanted;
  if (seq_.takeMove(wanted)) {
    if (moving_ || wanted == (uint8_t)position_) seq_.moveFailed();
    else start((Position)wanted, now);
  }
  if (seq_.trainPresent() != lastTrain_ || seq_.stage() != lastStage_ || seq_.seen() != lastSeen_) {
    lastTrain_ = seq_.trainPresent();
    lastStage_ = seq_.stage();
    lastSeen_ = seq_.seen();
    changed_ = true;
  }

  // Comparaison signée : l'ordre peut être daté un peu après le « now » de ce tour de boucle.
  if (moving_ && (int32_t)(now - moveStart_) >= (int32_t)MOVE_MS) {
    moving_ = false;
    position_ = target_;
    finished_ = true;
    finishedOk_ = true;
  }

  bool blink = (now / 150) % 2;
  digitalWrite(PIN_LED_LEFT, moving_ ? (target_ == Position::Left && blink) : position_ == Position::Left);
  digitalWrite(PIN_LED_RIGHT, moving_ ? (target_ == Position::Right && blink) : position_ == Position::Right);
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

bool SwitchTrack::takeTrainPass() {
  bool c = trainPass_;
  trainPass_ = false;
  return c;
}
