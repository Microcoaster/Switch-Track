// Un bouton : anti-rebond, et le geste reconnu quand on le relâche.
// Sans Arduino : se teste sur un PC.
//
//   appui court        changer de voie
//   2 à 5 s            réarmer, ou « la voie est libre »
//   5 à 10 s           rallumer le Bluetooth
//   10 s (maintenu)    tout effacer
//
// Un bouton déjà appuyé à l'allumage (coincé, fil en court-circuit) ne fait rien
// tant qu'il n'a pas été relâché : sinon, dix secondes après chaque démarrage, il
// effacerait les réglages.
#pragma once
#include <stdint.h>

enum class Press : uint8_t { None, Short, Clear, Setup, Erase };

class Button {
 public:
  // down : la broche dit « appuyé ». À appeler à chaque tour de boucle.
  Press update(bool down, uint32_t now) {
    // Le programme vient d'être occupé ailleurs : la durée de cet appui n'est
    // pas connue. On l'ignore plutôt que de le prendre pour un appui long.
    bool blind = !started_ || now - lastLook_ > 250;
    lastLook_ = now;
    started_ = true;
    if (blind) {
      raw_ = down;
      rawSince_ = now;
      if (down || down_) ignore_ = true;
      down_ = down;
      return Press::None;
    }
    if (down != raw_) {
      raw_ = down;
      rawSince_ = now;
    }
    if (raw_ != down_ && now - rawSince_ >= DEBOUNCE_MS) {
      down_ = raw_;
      if (down_) {
        since_ = rawSince_;
        ignore_ = false;
      } else if (!ignore_) {
        uint32_t held = rawSince_ - since_;
        return held > 5000 ? Press::Setup : held > 2000 ? Press::Clear : Press::Short;
      }
    }
    if (down_ && !ignore_ && now - since_ > 10000) {
      ignore_ = true;
      return Press::Erase;
    }
    return Press::None;
  }
  // Durée de l'appui en cours, pour le voyant ; 0 s'il ne compte pas.
  uint32_t heldMs(uint32_t now) const { return down_ && !ignore_ ? now - since_ : 0; }

 private:
  static const uint32_t DEBOUNCE_MS = 30;
  bool started_ = false, raw_ = false, down_ = false, ignore_ = false;
  uint32_t rawSince_ = 0, since_ = 0, lastLook_ = 0;
};
