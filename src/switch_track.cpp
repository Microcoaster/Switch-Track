#include "switch_track.h"
#include <Ticker.h>
#include <driver/gpio.h>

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

void SwitchTrack::begin(Position remembered, const CircuitConfig &circuit, bool stopped) {
  stopped_ = stopped;
  seq_.configure(circuit);
  seq_.halt(stopped);
  pinMode(PIN_SENSOR[0], INPUT_PULLUP);
  pinMode(PIN_SENSOR[1], INPUT_PULLUP);
  pinMode(PIN_LED_LEFT, OUTPUT);
  pinMode(PIN_LED_RIGHT, OUTPUT);
  attachSensors();
  position_ = remembered;
  target_ = remembered;
}

MoveAnswer SwitchTrack::request(Position target, uint32_t now) {
  if (stopped_) return MoveAnswer::Stopped;
  if (moving_) return MoveAnswer::Busy;
  // Pendant une séquence, même « déjà en position » est refusé : la table va bouger seule.
  if (seq_.inSequence()) return MoveAnswer::Sequence;
  if (target == position_) return MoveAnswer::AlreadyThere;
  if (seq_.trainPresent()) return MoveAnswer::TrainPresent;
  start(target, now);
  return MoveAnswer::Accepted;
}

void SwitchTrack::emergencyStop() {
  stopped_ = true;
  // La table s'arrête là où elle est : sa position n'est plus connue.
  if (moving_) finish(false);
  seq_.halt(true);
  changed_ = true;
}

void SwitchTrack::releaseStop() {
  if (!stopped_) return;
  stopped_ = false;
  seq_.halt(false);
  changed_ = true;
}

void SwitchTrack::start(Position target, uint32_t now) {
  target_ = target;
  moving_ = true;
  moveStart_ = now;
  started_ = true;
}

bool SwitchTrack::takeMoveStarted() {
  bool s = started_;
  started_ = false;
  return s;
}

void SwitchTrack::simulateWire(uint8_t sensor, uint32_t afterMs, uint32_t lowMs) {
  if (sensor != 1 && sensor != 2) return;
  static Ticker down[2], up[2];
  uint8_t i = sensor - 1;
  // La broche se tire elle-même à la masse (sortie à collecteur ouvert, comme
  // un détecteur) puis se relâche : un vrai front électrique, sans fil.
  down[i].once_ms(afterMs ? afterMs : 1, +[](int pin) {
    gpio_set_level((gpio_num_t)pin, 0);
    gpio_set_direction((gpio_num_t)pin, GPIO_MODE_INPUT_OUTPUT_OD);
  }, PIN_SENSOR[i]);
  up[i].once_ms((afterMs ? afterMs : 1) + lowMs, +[](int pin) { gpio_set_direction((gpio_num_t)pin, GPIO_MODE_INPUT); }, PIN_SENSOR[i]);
}

// Les détecteurs sont lus par interruption : chaque front est daté à l'instant
// où il arrive, puis traité au tour de boucle suivant. Un train qui passe
// pendant que le programme est occupé ailleurs (réseau lent) n'est pas perdu.
namespace {
struct Edge {
  uint32_t at;
  uint8_t sensor;
  bool low;
};
volatile Edge edges[32];
volatile uint8_t edgeHead = 0, edgeTail = 0;

void ARDUINO_ISR_ATTR onEdge(void *arg) {
  uint8_t i = (uint8_t)(uintptr_t)arg;
  uint8_t next = (edgeHead + 1) & 31;
  if (next == edgeTail) return;  // file pleine : l'état sera recalé sur la broche
  edges[edgeHead].at = millis();
  edges[edgeHead].sensor = i;
  edges[edgeHead].low = digitalRead(PIN_SENSOR[i]) == LOW;
  edgeHead = next;
}
}  // namespace

void SwitchTrack::attachSensors() {
  for (uint8_t i = 0; i < 2; i++) attachInterruptArg(PIN_SENSOR[i], onEdge, (void *)(uintptr_t)i, CHANGE);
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
  seq_.observe((uint8_t)position_, moving_);
  while (edgeTail != edgeHead) {
    Edge e;
    e.at = edges[edgeTail].at;
    e.sensor = edges[edgeTail].sensor;
    e.low = edges[edgeTail].low;
    edgeTail = (edgeTail + 1) & 31;
    edge(e.sensor, e.low, e.at);
  }
  bool raw = false;
  for (uint8_t i = 0; i < 2; i++) {
    // Recalage : si un front a été manqué, la broche fait foi.
    if (edgeTail == edgeHead) edge(i, digitalRead(PIN_SENSOR[i]) == LOW, now);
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
    if (stopped_ || moving_ || wanted == (uint8_t)position_) seq_.moveFailed();
    else start((Position)wanted, now);
  }
  if (seq_.inside() != lastInside_ || seq_.trainPresent() != lastTrain_ || seq_.stage() != lastStage_ || seq_.seen() != lastSeen_ || seq_.waitingFirstPass() != lastWaiting_) {
    lastTrain_ = seq_.trainPresent();
    lastInside_ = seq_.inside();
    lastStage_ = seq_.stage();
    lastSeen_ = seq_.seen();
    lastWaiting_ = seq_.waitingFirstPass();
    changed_ = true;
  }

  // Comparaison signée : l'ordre peut être daté un peu après le « now » de ce tour de boucle.
  if (moving_ && (int32_t)(now - moveStart_) >= (int32_t)MOVE_MS) finish(true);

  bool blink = (now / 150) % 2;
  if (stopped_) {  // arrêt d'urgence : les deux voyants clignotent ensemble
    digitalWrite(PIN_LED_LEFT, blink);
    digitalWrite(PIN_LED_RIGHT, blink);
    return;
  }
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

