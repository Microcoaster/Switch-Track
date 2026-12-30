// Qui déplace la table. L'aiguillage (switch_track.cpp) ne connaît que ceci :
// le vrai vérin de la carte v1.0 (power_v1.cpp) ou un mouvement simulé (kit).
#pragma once
#include <stdint.h>

enum class MoveState : uint8_t { Running, Arrived, Failed };

class Mover {
 public:
  virtual ~Mover() {}
  // Pourquoi un mouvement serait refusé maintenant, ou nullptr.
  virtual const char *refusal() { return nullptr; }
  // left : vers la gauche. fromOtherEnd : la table est connue pour être en butée
  // de l'autre côté. Faux si le mouvement ne peut pas partir.
  virtual bool start(bool left, bool fromOtherEnd, uint32_t now) = 0;
  // À appeler tant que le mouvement dure.
  virtual MoveState poll(uint32_t now) = 0;
  // Table au repos, crue à gauche ou à droite : pourquoi ce n'est plus vrai, ou nullptr.
  // Seuls des capteurs de position peuvent le dire.
  virtual const char *positionFault(bool) { return nullptr; }
  // Arrêt d'urgence, puis réarmement. Au retour de setStopped(true), plus rien n'est alimenté.
  virtual void setStopped(bool stopped, uint32_t now) = 0;
  // Pourquoi le dernier mouvement a échoué ; "" s'il a réussi.
  virtual const char *fault() const { return ""; }
};

// Kit de développement : ni vérin ni carte, chaque mouvement réussit en 1,2 s.
class SimulatedMover : public Mover {
 public:
  bool start(bool, bool, uint32_t now) override {
    since_ = now;
    return true;
  }
  MoveState poll(uint32_t now) override {
    // Comparaison signée : l'ordre peut être daté un peu après ce tour de boucle.
    return (int32_t)(now - since_) >= 1200 ? MoveState::Arrived : MoveState::Running;
  }
  void setStopped(bool, uint32_t) override {}

 private:
  uint32_t since_ = 0;
};
