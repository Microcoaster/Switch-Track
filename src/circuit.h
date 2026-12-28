// La logique de circuit de l'aiguillage : ce que le module fait tout seul
// quand un train passe, selon le type de circuit.
//
// Ce fichier ne dépend ni de l'ESP32 ni d'Arduino : il se compile et se teste
// sur un PC (voir test/test_circuit.cpp).
//
// Deux modes :
//
//   Manual  Le module ne bouge que sur ordre. Après un passage, il refuse de
//           bouger le temps que le train dégage. C'est le cas d'une voie de
//           garage ou d'un aiguillage commandé par une timeline.
//
//   Auto    Le module déroule une séquence tout seul :
//             1. il compte `before` passages, table en position de départ ;
//             2. il change de voie dès que le train a dégagé ;
//             3. il compte `after` passages sur la nouvelle voie ;
//             4. il revient en position de départ si `returnHome` est vrai.
//
// Ces quatre réglages couvrent les aiguillages des vraies attractions :
//
//   Passage puis marche arrière (1, 1)  Le train passe, s'arrête plus loin, la
//           table change derrière lui, il revient en arrière par l'autre voie.
//   Spike derrière le train (1, 2)      Le train entre sur la voie de
//           lancement, la table change derrière lui, il recule dans le spike
//           puis repart en avant : deux passages sur la nouvelle voie.
//   Va-et-vient puis sortie (N, 1)      Le train passe N fois sur la même voie
//           avant que la table ne lui ouvre la sortie.
//   Alternance (1, 0, entry = any)      La table change de voie après chaque
//           train : deux quais, deux voies de garage servis tour à tour.
//
// Le détecteur donne une impulsion par passage, sans dire le sens : la logique
// compte donc des passages. Elle suppose que le détecteur voit chaque
// traversée de l'aiguillage, dans les deux positions.
#pragma once
#include <stdint.h>

enum class CircuitMode : uint8_t { Manual = 0, Auto = 1 };

struct CircuitConfig {
  CircuitMode mode = CircuitMode::Manual;
  uint8_t entry = 2;          // position de départ exigée : 1 gauche, 2 droite, 0 peu importe
  uint8_t before = 1;         // passages avant de changer de voie (1 à 9)
  uint8_t after = 1;          // passages attendus ensuite sur la nouvelle voie (0 à 9)
  bool returnHome = true;     // revenir en position de départ à la fin
  uint16_t clearMs = 2000;    // temps laissé au train pour dégager après un passage
  uint16_t minGapMs = 400;    // deux impulsions plus rapprochées comptent pour un seul passage
  uint16_t timeoutS = 30;     // attente maximale du passage suivant

  bool valid() const {
    return (uint8_t)mode <= 1 && entry <= 2 && before >= 1 && before <= 9 && after <= 9 &&
           clearMs >= 300 && clearMs <= 15000 && minGapMs >= 50 && minGapMs <= 5000 &&
           timeoutS >= 5 && timeoutS <= 600;
  }
  // Passages attendus avant de changer de voie ; 0 = le module ne bouge jamais seul.
  uint8_t passesBeforeSwitch() const { return mode == CircuitMode::Auto ? before : 0; }
};

enum class Stage : uint8_t {
  Idle,       // rien en cours
  Counting,   // le train est arrivé, on compte ses passages avant le changement
  Clearing,   // dernier passage vu, on attend que le train ait dégagé
  Switching,  // la table change de voie
  Leaving,    // voie changée, on compte les passages sur la nouvelle voie
  Homing,     // le train est reparti, on attend qu'il ait dégagé
  Returning,  // la table revient en position de départ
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
  // Passages vus et attendus dans la phase en cours : avant le changement de
  // voie, puis après.
  bool afterSwitch() const { return stage_ >= Stage::Leaving; }
  uint8_t seen() const { return afterSwitch() ? left_ : seen_; }
  uint8_t needed() const { return afterSwitch() ? cfg_.after : cfg_.passesBeforeSwitch(); }
  uint32_t count() const { return count_; }

 private:
  void push(SeqEvent e);
  void stop(SeqEvent why);
  bool expired(uint32_t now) const;

  CircuitConfig cfg_;
  Stage stage_ = Stage::Idle;
  uint8_t seen_ = 0;          // passages avant le changement de voie
  uint8_t left_ = 0;          // passages après
  uint8_t home_ = 0;          // position de départ de la séquence en cours
  uint8_t away() const { return home_ == 1 ? 2 : 1; }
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
