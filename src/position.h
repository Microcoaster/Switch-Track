// La position réelle de la table : deux contacts facultatifs, un par côté (J6).
//
// Ils ne remplacent pas la méthode du courant (actuator.h), ils la confirment :
// après un mouvement, le contact du côté visé doit se fermer. À l'arrêt, ils disent
// si la table a quitté sa place sans ordre. Tant qu'ils sont déclarés absents, réglage
// d'usine, le programme ne les lit pas.
//
// Sans Arduino : se teste sur un PC (test/pc/test_position).
#pragma once
#include <stdint.h>

enum class Contact : uint8_t {
  Unknown,   // pas encore lus
  Between,   // aucun contact fermé : la table est entre les deux
  Left,
  Right,
  Both,      // les deux à la fois : impossible, contact ou câble en panne
};
inline const char *contactName(Contact c) {
  switch (c) {
    case Contact::Between: return "between";
    case Contact::Left: return "left";
    case Contact::Right: return "right";
    case Contact::Both: return "fault";
    default: return "unknown";
  }
}

namespace PositionCheck {
const uint16_t FILTER_MS = 20;     // anti-rebond
const uint16_t ARRIVAL_MS = 500;   // attente du contact visé, une fois le vérin arrêté
const uint16_t BOTH_MS = 200;      // les deux fermés pendant ce temps : panne
const uint16_t LOST_MS = 500;      // à l'arrêt, contact quitté pendant ce temps : la table a bougé
}  // namespace PositionCheck

class PositionContacts {
 public:
  void sample(uint32_t now, bool left, bool right) {
    now_ = now;
    Contact raw = left && right ? Contact::Both : left ? Contact::Left : right ? Contact::Right : Contact::Between;
    if (raw != seen_) {
      seen_ = raw;
      seenAt_ = now;
    }
    if (state_ != seen_ && now - seenAt_ >= PositionCheck::FILTER_MS) {
      state_ = seen_;
      since_ = now;
    }
  }
  void reset() { state_ = seen_ = Contact::Unknown; }
  Contact state() const { return state_; }
  uint32_t heldMs() const { return now_ - since_; }
  bool faulty() const { return state_ == Contact::Both && heldMs() >= PositionCheck::BOTH_MS; }

 private:
  Contact state_ = Contact::Unknown, seen_ = Contact::Unknown;
  uint32_t now_ = 0, seenAt_ = 0, since_ = 0;
};
