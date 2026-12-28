// L'aiguillage vu par le reste du programme.
// Un ordre est traité de la même façon, qu'il vienne du bouton, de la WebApp
// ou plus tard du panneau de contrôle : tout passe par request().
#pragma once
#include <Arduino.h>

enum class Position : uint8_t { Unknown = 0, Left = 1, Right = 2 };
enum class MoveAnswer : uint8_t { Accepted, AlreadyThere, Busy, TrainPresent };

const char *positionName(Position p);

class SwitchTrack {
 public:
  void begin(Position remembered);
  void loop(uint32_t now);

  // Demande un changement de voie. Répond tout de suite ; l'arrivée est
  // signalée plus tard par takeMoveFinished().
  MoveAnswer request(Position target, uint32_t now);
  Position toggleTarget() const { return position_ == Position::Left ? Position::Right : Position::Left; }

  Position position() const { return position_; }
  Position target() const { return target_; }
  bool moving() const { return moving_; }
  bool trainPresent() const { return train_; }
  uint32_t trainCount() const { return trainCount_; }

  // Vrai une seule fois après la fin d'un mouvement ; ok dit s'il a réussi.
  bool takeMoveFinished(bool &ok);
  // Vrai une seule fois quand l'état « train sur l'aiguillage » change.
  bool takeTrainChanged();
  // Vrai une seule fois à chaque passage détecté.
  bool takeTrainPass();

 private:
  Position position_ = Position::Unknown;
  Position target_ = Position::Unknown;
  bool moving_ = false;
  uint32_t moveStart_ = 0;
  bool finished_ = false, finishedOk_ = false;

  bool train_ = false, trainChanged_ = false, trainPass_ = false;
  bool sensorLast_ = false;
  uint32_t sensorSince_ = 0, trainUntil_ = 0, trainCount_ = 0;
};
