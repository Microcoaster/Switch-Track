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
const uint32_t CLEAR_MS = 2000;       // temps laissé au train pour dégager
}

const char *positionName(Position p) {
  switch (p) {
    case Position::Left: return "left";
    case Position::Right: return "right";
    default: return "unknown";
  }
}

void SwitchTrack::begin(Position remembered) {
  pinMode(PIN_SENSOR, INPUT_PULLUP);
  pinMode(PIN_LED_LEFT, OUTPUT);
  pinMode(PIN_LED_RIGHT, OUTPUT);
  position_ = remembered;
  target_ = remembered;
}

MoveAnswer SwitchTrack::request(Position target, uint32_t now) {
  if (moving_) return MoveAnswer::Busy;
  if (target == position_) return MoveAnswer::AlreadyThere;
  if (train_) return MoveAnswer::TrainPresent;
  target_ = target;
  moving_ = true;
  moveStart_ = now;
  return MoveAnswer::Accepted;
}

void SwitchTrack::loop(uint32_t now) {
  // Détecteur : un passage = le signal reste présent plus longtemps que le filtre.
  bool raw = digitalRead(PIN_SENSOR) == LOW;
  if (raw != sensorLast_) {
    sensorLast_ = raw;
    sensorSince_ = now;
  } else if (raw && sensorSince_ && now - sensorSince_ >= SENSOR_FILTER_MS) {
    sensorSince_ = 0;  // compté une fois par front
    trainCount_++;
    trainPass_ = true;
  }
  if (raw) trainUntil_ = now + CLEAR_MS;
  bool train = raw || (int32_t)(trainUntil_ - now) > 0;
  if (train != train_) {
    train_ = train;
    trainChanged_ = true;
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

bool SwitchTrack::takeTrainChanged() {
  bool c = trainChanged_;
  trainChanged_ = false;
  return c;
}

bool SwitchTrack::takeTrainPass() {
  bool c = trainPass_;
  trainPass_ = false;
  return c;
}
