// La logique de circuit de l'aiguillage : ce que le module fait tout seul
// quand un train passe, selon le type de circuit.
//
// Ce fichier ne dépend ni de l'ESP32 ni d'Arduino : il se compile et se teste
// sur un PC (voir test/test_circuit.cpp).
//
// Trois types de circuit :
//
//   Classic   Aiguillage simple. Le module ne bouge que sur ordre. Après un
//             passage, il refuse de bouger le temps que le train dégage.
//
//   Rollback  Aller-retour dans le spike. Le train arrive par la voie d'entrée
//             et monte dans le spike. Pendant qu'il y est, la table change de
//             voie ; le train redescend et repart par l'autre voie. La table
//             revient ensuite en position d'entrée pour le train suivant.
//
//   Swing     Swing launch. Le train passe plusieurs fois, d'avant en arrière,
//             sur la même voie. La table ne change qu'après le nombre de
//             passages réglé, puis tout se termine comme pour Rollback.
//
// Le détecteur donne une impulsion par passage, sans dire le sens : la logique
// compte donc des passages. Elle suppose que le détecteur voit chaque
// traversée de l'aiguillage, dans les deux positions.
#pragma once
#include <stdint.h>

enum class CircuitMode : uint8_t { Classic = 0, Rollback = 1, Swing = 2 };

struct CircuitConfig {
  CircuitMode mode = CircuitMode::Classic;
  uint8_t entry = 2;          // position par laquelle le train arrive : 1 gauche, 2 droite
  uint8_t passes = 3;         // Swing : passages avant de changer de voie (2 à 9)
  bool returnHome = true;     // revenir en position d'entrée une fois le train reparti
  uint16_t clearMs = 2000;    // temps laissé au train pour dégager après un passage
  uint16_t minGapMs = 400;    // deux impulsions plus rapprochées comptent pour un seul passage
  uint16_t timeoutS = 30;     // attente maximale du passage suivant

  bool valid() const {
    return (uint8_t)mode <= 2 && (entry == 1 || entry == 2) && passes >= 2 && passes <= 9 &&
           clearMs >= 300 && clearMs <= 15000 && minGapMs >= 50 && minGapMs <= 5000 &&
           timeoutS >= 5 && timeoutS <= 600;
  }
  uint8_t exit() const { return entry == 1 ? 2 : 1; }
  // Passages attendus avant de changer de voie ; 0 = le module ne bouge jamais seul.
  uint8_t passesBeforeSwitch() const {
    return mode == CircuitMode::Rollback ? 1 : mode == CircuitMode::Swing ? passes : 0;
  }
};

enum class Stage : uint8_t {
  Idle,       // rien en cours
  Counting,   // le train est arrivé, on compte ses passages
  Clearing,   // dernier passage vu, on attend que le train ait dégagé
  Switching,  // la table change de voie
  Leaving,    // on attend que le train reparte
  Homing,     // le train est reparti, on attend qu'il ait dégagé
  Returning,  // la table revient en position d'entrée
};

enum class SeqEvent : uint8_t { None, Started, Switched, Done, Timeout, MoveFailed, Cancelled };

const char *circuitModeName(CircuitMode m);
const char *stageName(Stage s);
const char *seqEventName(SeqEvent e);

class Sequencer {
 public:
  // Change les réglages. Annule ce qui était en cours.
  void configure(const CircuitConfig &c);
  const CircuitConfig &config() const { return cfg_; }

  // Une impulsion du détecteur. Rend vrai si elle compte pour un passage.
  bool pass(uint32_t now);
  // À appeler à chaque tour de boucle, avec l'état réel de l'aiguillage.
  void tick(uint32_t now, uint8_t position, bool moving, bool sensorActive);
  // Le mouvement demandé par takeMove() a été refusé ou a échoué.
  void moveFailed();
  // Abandon demandé par l'utilisateur.
  void cancel();

  // Vrai une seule fois quand la logique veut changer de voie.
  bool takeMove(uint8_t &target);
  SeqEvent takeEvent();

  bool trainPresent() const { return present_; }
  bool inSequence() const { return stage_ != Stage::Idle; }
  bool locked() const { return present_ || inSequence(); }
  Stage stage() const { return stage_; }
  uint8_t seen() const { return seen_; }
  uint8_t needed() const { return cfg_.passesBeforeSwitch(); }
  uint32_t count() const { return count_; }

 private:
  void push(SeqEvent e);
  void stop(SeqEvent why);
  bool expired(uint32_t now) const;

  CircuitConfig cfg_;
  Stage stage_ = Stage::Idle;
  uint8_t seen_ = 0;
  uint32_t count_ = 0;
  uint8_t position_ = 0;
  bool moving_ = false;

  bool present_ = false;
  uint32_t clearAt_ = 0;      // instant où le train est considéré comme dégagé
  bool anyPass_ = false;
  uint32_t lastPass_ = 0;
  uint32_t waitFrom_ = 0;     // début de l'attente du passage suivant

  bool wantMove_ = false;
  uint8_t moveTarget_ = 0;
  SeqEvent queue_[4] = {};
  uint8_t queued_ = 0;
};
