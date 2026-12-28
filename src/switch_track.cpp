#include "switch_track.h"

// Sur un ESP32 nu, il n'y a ni vérin ni carte : le mouvement est simulé.
//   IO14 relié à la masse = le détecteur 1 voit un train ; IO5 = le détecteur 2
//   (les mêmes broches que sur la carte v1.0).
//   IO26 / IO27 = voyants LEFT / RIGHT (facultatifs, allumés à 1).
// Sur la carte v1.0, cette partie pilotera le DRV8876 et lira le courant.
namespace {
const int PIN_SENSOR[2] = {14, 5};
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
  pinMode(PIN_SENSOR[0], INPUT_PULLUP);
  pinMode(PIN_SENSOR[1], INPUT_PULLUP);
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

void SwitchTrack::loop(uint32_t now) {
  // Détecteurs : une impulsion = le signal reste présent plus longtemps que le filtre.
  bool raw = false;
  for (uint8_t i = 0; i < 2; i++) {
    bool on = digitalRead(PIN_SENSOR[i]) == LOW;
    if (on != sensorLast_[i]) {
      sensorLast_[i] = on;
      sensorSince_[i] = now | 1;
    } else if (on && sensorSince_[i] && (int32_t)(now - sensorSince_[i]) >= (int32_t)SENSOR_FILTER_MS) {
      sensorSince_[i] = 0;  // une impulsion par front
      seq_.pulse(i + 1, now);
    }
    // Le second détecteur ne compte que s'il est utilisé.
    if (on && (i == 0 || seq_.config().sensor2 != Sensor2Role::Off)) raw = true;
  }

  // La logique de circuit décide seule des changements de voie de la séquence.
  seq_.tick(now, (uint8_t)position_, moving_, raw);
  uint8_t wanted;
  if (seq_.takeMove(wanted)) {
    if (moving_ || wanted == (uint8_t)position_) seq_.moveFailed();
    else start((Position)wanted, now);
  }
  if (seq_.inside() != lastInside_ || seq_.trainPresent() != lastTrain_ || seq_.stage() != lastStage_ || seq_.seen() != lastSeen_) {
    lastTrain_ = seq_.trainPresent();
    lastInside_ = seq_.inside();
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

