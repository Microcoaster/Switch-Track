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
// Un détecteur donne une impulsion quand l'aimant du train passe devant lui.
// La carte a deux entrées. Le rôle de la seconde se règle (`sensor2`) :
//
//   Off        Un seul détecteur. Une impulsion = un passage, sens inconnu.
//              Le train est supposé dégagé `clearMs` après son passage.
//   Zone       Un détecteur de chaque côté de l'aiguillage. La première
//              impulsion dit « le train entre », celle de l'autre détecteur
//              « il est sorti » : le module sait quand le train est vraiment
//              sur l'aiguillage, et dans quel sens il l'a traversé.
//   Direction  Deux détecteurs côte à côte sur la même voie. L'ordre des deux
//              impulsions donne le sens de chaque passage.
//   Release    Le second détecteur est plus loin sur le circuit, par exemple
//              après un top hat. Son impulsion dit « le train est parti pour
//              de bon » : en mode automatique, c'est elle qui fait revenir
//              la table, au lieu d'un nombre de passages.
//
// Dans tous les cas la logique suppose que les détecteurs voient chaque
// traversée de l'aiguillage, dans les deux positions de la table.
#pragma once
#include <stdint.h>

enum class CircuitMode : uint8_t { Manual = 0, Auto = 1 };
enum class Sensor2Role : uint8_t { Off = 0, Zone = 1, Direction = 2, Release = 3 };
// Sens d'un passage : Forward = du détecteur 1 vers le détecteur 2.
enum class Direction : uint8_t { Unknown = 0, Forward = 1, Backward = 2 };

struct CircuitConfig {
  CircuitMode mode = CircuitMode::Manual;
  uint8_t entry = 2;          // position de départ exigée : 1 gauche, 2 droite, 0 peu importe
  uint8_t before = 1;         // passages avant de changer de voie (1 à 9)
  uint8_t after = 1;          // passages attendus ensuite sur la nouvelle voie (0 à 9)
  bool returnHome = true;     // revenir en position de départ à la fin
  uint16_t clearMs = 2000;    // temps laissé au train pour dégager après un passage
  uint16_t minGapMs = 400;    // deux impulsions plus rapprochées comptent pour un seul passage
  uint16_t timeoutS = 30;     // attente maximale du passage suivant
  Sensor2Role sensor2 = Sensor2Role::Off;
  uint16_t pairMs = 1000;     // Direction : délai maximal entre les deux détecteurs
  // Zone : branche du Y où se trouve le second détecteur (1 = LEFT, 2 = RIGHT).
  // Il n'est sur le trajet du train que si la table est sur cette branche ;
  // sinon le module fait comme s'il n'y avait qu'un détecteur. 0 = il voit tous les trains.
  uint8_t branch = 0;

  bool valid() const {
    return (uint8_t)mode <= 1 && entry <= 2 && before >= 1 && before <= 9 && after <= 9 &&
           clearMs >= 300 && clearMs <= 15000 && minGapMs >= 50 && minGapMs <= 5000 &&
           minGapMs <= clearMs &&   // sinon un rebond pourrait arriver après la fin du verrou
           timeoutS >= 5 && timeoutS <= 600 && (uint8_t)sensor2 <= 3 && pairMs >= 100 && pairMs <= 5000 && branch <= 2;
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

enum class SeqEvent : uint8_t {
  None, Started, Switched, Done, Timeout, MoveFailed, Cancelled,
  TurnedBack,     // Zone : le train est ressorti par où il était entré
  Stuck,          // Zone : le train est entré et n'est pas ressorti à temps
  SensorMissing,  // Direction : un seul des deux détecteurs a vu le train
  Released,       // Release : le détecteur de sortie a vu le train partir
  SensorStuck,    // un détecteur reste actif depuis longtemps (aimant posé dessus, fil à la masse)
};

const char *circuitModeName(CircuitMode m);
const char *sensor2Name(Sensor2Role r);
const char *directionName(Direction d);
const char *stageName(Stage s);
const char *seqEventName(SeqEvent e);

class Sequencer {
 public:
  // Change les réglages. Annule ce qui était en cours.
  void configure(const CircuitConfig &c);
  const CircuitConfig &config() const { return cfg_; }

  // Une impulsion du détecteur 1 ou 2.
  void pulse(uint8_t sensor, uint32_t now);
  // Raccourci : une impulsion du détecteur 1. Rend vrai si un passage a été compté.
  bool pass(uint32_t now);
  // Vrai une seule fois par passage compté, avec son sens.
  bool takePass(Direction &direction);
  // L'état réel de l'aiguillage, à donner avant les impulsions du tour de boucle.
  void observe(uint8_t position, bool moving) { position_ = position; moving_ = moving; }
  // À appeler à chaque tour de boucle, avec l'état réel de l'aiguillage.
  void tick(uint32_t now, uint8_t position, bool moving, bool sensorActive);
  // Le mouvement demandé par takeMove() a été refusé ou a échoué.
  void moveFailed();
  // « La voie est libre », dit par l'utilisateur : arrête la séquence, oublie le
  // train que le module croyait sur l'aiguillage, et ignore un détecteur resté
  // actif jusqu'à ce qu'il se relâche. Après un réarmement, lève aussi l'attente
  // du premier passage.
  void cancel();
  // Arrêt d'urgence (vrai) puis réarmement (faux). La séquence en cours est
  // abandonnée, quelle que soit son étape, et aucune autre ne démarre. Un train
  // présent n'est pas oublié, même si l'arrêt dure : il garde le verrou, et ses
  // passages sont comptés.
  // Un train arrêté plus loin que le détecteur est invisible. Après le
  // réarmement, le premier passage ne lance donc jamais rien, quel que soit le
  // train : la table ne repart que sur ordre, au passage suivant une fois la
  // voie dégagée, ou tout de suite si l'utilisateur la déclare libre (cancel).
  void halt(bool on);
  // Change seulement le mode, sans rien oublier de ce que voient les détecteurs.
  void setMode(CircuitMode m);
  // Réarmé en mode automatique : le prochain passage ne lancera pas de séquence.
  bool waitingFirstPass() const { return !halted_ && rearm_ != Rearm::No && cfg_.mode == CircuitMode::Auto; }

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
  // La séquence attend le détecteur de sortie, pas un nombre de passages.
  bool waitingRelease() const { return stage_ == Stage::Leaving && cfg_.sensor2 == Sensor2Role::Release; }
  uint32_t count() const { return count_; }
  Direction lastDirection() const { return lastDirection_; }
  // Zone : le train est entre les deux détecteurs.
  bool inside() const { return inside_ != 0; }

 private:
  void push(SeqEvent e);
  void stop(SeqEvent why);
  bool expired(uint32_t now) const;
  void countPass(uint32_t now, Direction d);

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
  bool anyPulse_[2] = {false, false};
  uint32_t lastPulse_[2] = {0, 0};   // anti-rebond, par détecteur
  // Zone : le second détecteur est-il sur le trajet du train en ce moment ?
  bool zoneOnPath() const { return cfg_.branch == 0 || (position_ == cfg_.branch && !moving_); }
  uint8_t inside_ = 0;        // Zone : détecteur par lequel le train est entré, 0 si personne
  uint32_t insideSince_ = 0;
  bool stuckSaid_ = false;
  uint8_t half_ = 0;          // Direction : détecteur qui a vu le train en premier, 0 si aucun
  uint32_t halfAt_ = 0;
  uint8_t absorb_ = 0;        // Direction : détecteur dont une impulsion tardive est attendue
  uint32_t absorbUntil_ = 0;
  bool released_ = false;     // Release : sortie vue avant la fin du changement de voie
  uint32_t activeSince_ = 0;  // détecteur resté actif : depuis quand
  bool activeSaid_ = false, override_ = false;
  uint32_t moveAskedAt_ = 0;
  Direction lastDirection_ = Direction::Unknown;
  uint8_t passesPending_ = 0;
  bool halted_ = false;       // arrêt d'urgence en cours
  // Après un réarmement, aucune séquence avant : un passage, puis la voie dégagée.
  enum class Rearm : uint8_t {
    No,
    Fresh,      // réarmé à l'instant : une impulsion encore en file date peut-être de l'arrêt
    WaitPass,   // attend le premier passage
    WaitClear,  // il a commencé : attend que ce train ait dégagé
  };
  Rearm rearm_ = Rearm::No;
  uint32_t waitFrom_ = 0;     // début de l'attente du passage suivant

  bool wantMove_ = false;
  uint8_t moveTarget_ = 0;
  SeqEvent queue_[6] = {};
  uint8_t queued_ = 0;
};
