// L'aiguillage vu par le reste du programme.
// Un ordre est traité de la même façon, qu'il vienne du bouton, de la WebApp
// ou plus tard du panneau de contrôle : tout passe par request().
#pragma once
#include <Arduino.h>
#include "circuit.h"

enum class Position : uint8_t { Unknown = 0, Left = 1, Right = 2 };
enum class MoveAnswer : uint8_t { Accepted, AlreadyThere, Busy, TrainPresent, Sequence, Stopped };

const char *positionName(Position p);

class SwitchTrack {
 public:
  void begin(Position remembered, const CircuitConfig &circuit, bool stopped = false);
  void loop(uint32_t now);

  // Demande un changement de voie. Répond tout de suite ; l'arrivée est
  // signalée plus tard par takeMoveFinished().
  MoveAnswer request(Position target, uint32_t now);
  Position toggleTarget() const { return position_ == Position::Left ? Position::Right : Position::Left; }

  Position position() const { return position_; }
  Position target() const { return target_; }
  bool moving() const { return moving_; }

  // Arrêt d'urgence : coupe le vérin tout de suite, où que soit la table, et
  // refuse tout mouvement (ordre, bouton ou séquence) jusqu'au réarmement. Une
  // séquence en cours est abandonnée ; un train présent garde le verrou. Après le
  // réarmement, le premier passage ne lance pas de séquence (voir circuit.h).
  void emergencyStop();
  void releaseStop();
  bool stopped() const { return stopped_; }
  bool trainPresent() const { return seq_.trainPresent(); }
  uint32_t trainCount() const { return seq_.count(); }

  // La logique de circuit : ce que le module fait seul quand un train passe.
  const Sequencer &sequence() const { return seq_; }
  void setCircuit(const CircuitConfig &c) { seq_.configure(c); }
  // Manuel ou automatique, seul réglage permis pendant un arrêt d'urgence.
  void setMode(CircuitMode m) { seq_.setMode(m); }
  // Vrai tant qu'un changement de réglages ou un redémarrage serait dangereux.
  bool busy() const { return moving_ || seq_.locked(); }
  void cancelSequence() { seq_.cancel(); }
  SeqEvent takeSequenceEvent() { return seq_.takeEvent(); }
  // Fait comme si le détecteur venait de voir un train (essais sans détecteur).
  void simulatePulse(uint8_t sensor, uint32_t now) {
    seq_.observe((uint8_t)position_, moving_);
    seq_.pulse(sensor, now);
  }
  // ESP32 nu : fait lire « actif » à la broche d'un détecteur, comme un fil
  // relié à la masse, `afterMs` plus tard et pendant `lowMs`. Essaie la vraie entrée.
  void simulateWire(uint8_t sensor, uint32_t afterMs, uint32_t lowMs);
  // Vrai une seule fois au départ de chaque mouvement.
  bool takeMoveStarted();

  // Vrai une seule fois après la fin d'un mouvement ; ok dit s'il a réussi.
  bool takeMoveFinished(bool &ok);
  // Vrai une seule fois quand quelque chose a changé : train présent, étape de la séquence.
  bool takeChanged();
  // Vrai une seule fois à chaque passage détecté.
  bool takeTrainPass(Direction &direction) { return seq_.takePass(direction); }

 private:
  Position position_ = Position::Unknown;
  Position target_ = Position::Unknown;
  bool moving_ = false;
  bool stopped_ = false;
  uint32_t moveStart_ = 0;
  bool finished_ = false, finishedOk_ = false, started_ = false;
  void finish(bool ok);
  void attachSensors();

  void start(Position target, uint32_t now);

  Sequencer seq_;
  bool changed_ = false;
  bool lastInside_ = false;
  bool lastTrain_ = false;
  bool lastWaiting_ = false;
  Stage lastStage_ = Stage::Idle;
  uint8_t lastSeen_ = 0;
  // État filtré de chaque détecteur, reconstruit à partir des fronts datés.
  bool low_[2] = {false, false}, pulsed_[2] = {false, false};
  uint32_t lowSince_[2] = {0, 0};
  void edge(uint8_t i, bool low, uint32_t at);
};
