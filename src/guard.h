// Les décisions de sécurité du module : quel ordre passe, quel ordre est
// ignoré, et combien d'essais de code sont permis.
//
// Ce fichier ne dépend ni de l'ESP32 ni d'Arduino : il se teste sur un PC, avec
// la logique de circuit (voir test/test_circuit.cpp).
#pragma once
#include <stdint.h>
#include <string.h>

const size_t ID_MAX = 40;   // longueur maximale d'un numéro d'ordre

// Les derniers ordres traités. Un ordre déjà vu (renvoi du serveur, message
// « retenu » par erreur) n'est pas exécuté une seconde fois.
class SeenIds {
 public:
  // Vrai si ce numéro a déjà servi. Sinon il est retenu.
  bool seen(const char *id) {
    if (!*id) return false;
    for (const char *s : ids_)
      if (!strcmp(s, id)) return true;
    strncpy(ids_[next_], id, ID_MAX);
    ids_[next_][ID_MAX] = 0;
    next_ = (next_ + 1) % 8;
    return false;
  }

 private:
  char ids_[8][ID_MAX + 1] = {};
  uint8_t next_ = 0;
};

enum class Admission : uint8_t { Execute, Stop, TooLong, Duplicate };

// Le tri des ordres, avant toute exécution. L'arrêt d'urgence passe avant tout,
// même avec un numéro déjà vu ou trop long : l'exécuter deux fois est sans
// danger, l'ignorer ne l'est pas.
inline Admission admit(SeenIds &seen, const char *id, const char *cmd) {
  if (!strcmp(cmd, "stop")) return Admission::Stop;
  if (strlen(id) > ID_MAX) return Admission::TooLong;
  return seen.seen(id) ? Admission::Duplicate : Admission::Execute;
}

// Un changement de réglages est-il permis maintenant ? Rend la raison du refus,
// ou nullptr. Pendant un arrêt d'urgence, seul le mode (manuel ou automatique)
// peut changer : l'opérateur choisit comment le module repartira.
inline const char *configRefusal(bool stopped, bool busy, bool onlyMode) {
  if (stopped) return onlyMode ? nullptr : "stopped";
  return busy ? "busy" : nullptr;
}

// Les essais de code d'appairage : une pause après chaque erreur, et un blocage
// au bout de dix.
class CodeGuard {
 public:
  static const uint32_t WAIT_MS = 2000;
  static const uint32_t LOCK_MS = 300000;
  static const uint8_t MAX_WRONG = 10;

  // À appeler à chaque tour de boucle : fait finir la pause et le blocage.
  void tick(uint32_t now) {
    if (waiting_ && (int32_t)(now - until_) >= 0) {
      waiting_ = false;
      if (wrong_ >= MAX_WRONG) wrong_ = 0;
    }
  }
  // Pause en cours : la demande suivante attend son tour.
  bool waiting() const { return waiting_ && wrong_ < MAX_WRONG; }
  // Bloqué : toute demande est refusée, même avec le bon code.
  bool locked() const { return waiting_ && wrong_ >= MAX_WRONG; }
  uint32_t secondsLeft(uint32_t now) const { return waiting_ ? (until_ - now + 999) / 1000 : 0; }

  void wrong(uint32_t now) {
    wrong_++;
    waiting_ = true;
    until_ = now + (wrong_ >= MAX_WRONG ? LOCK_MS : WAIT_MS);
  }
  void right() {
    wrong_ = 0;
    waiting_ = false;
  }

 private:
  uint8_t wrong_ = 0;
  bool waiting_ = false;
  uint32_t until_ = 0;
};
