// Le vérin : un mouvement complet, du réveil du pont à l'arrivée en butée.
//
// Ce fichier ne dépend ni de l'ESP32 ni d'Arduino : il se teste sur un PC avec
// un vérin simulé (test/pc/test_verin).
//
// Le vérin (6 V, deux fils) porte ses propres fins de course : en butée il se
// coupe tout seul et le courant tombe à zéro. La carte n'a pas de capteur de
// position. L'arrivée se reconnaît donc au courant, en deux temps : il est
// MONTÉ (le vérin a vraiment bougé), PUIS il est retombé. Un vérin débranché ne
// passe jamais la première étape : il n'est plus confondu avec un vérin arrivé.
//
// Si le courant ne monte pas, il reste deux cas : vérin débranché, ou déjà en
// butée de ce côté. Le module fait alors un court à-coup dans l'autre sens. Le
// courant monte : le vérin est là, on repart vers la cible et on vérifie
// l'arrivée. Il ne monte pas non plus : débranché.
#pragma once
#include <stdint.h>
#include "power_io.h"

enum class Side : uint8_t { None = 0, Left = 1, Right = 2 };

enum class ActuatorFault : uint8_t {
  None,
  NoCurrent,     // pas de courant, ni dans un sens ni dans l'autre : débranché
  Stalled,       // courant à la limite trop longtemps : la table est coincée
  Timeout,       // toujours en mouvement au bout de la durée maximale
  TooFast,       // courant retombé bien avant la fin de la course : fil qui lâche ?
  Driver,        // le pont signale un défaut (tension trop basse, surintensité, température)
  Efuse,         // le fusible électronique a coupé
  LowSupply,     // accus trop bas pendant le mouvement
  CurrentSense,  // du courant lu alors que le pont est au repos : mesure en panne
  Stopped,       // arrêt d'urgence
  Watchdog,      // le programme n'a pas suivi : sorties coupées par la surveillance
};
const char *actuatorFaultName(ActuatorFault f);

// VALEURS DE CONCEPTION. Aucune n'a été mesurée sur un vrai vérin ni sur une
// vraie carte. Celles marquées [E] sont à étalonner (docs/essais-carte-v1.md).
struct ActuatorConfig {
  uint16_t riseMa = 150;       // [E] au-dessus : le vérin bouge vraiment
  uint16_t endMa = 100;        // [E] en dessous, après être monté : fin de course
  uint16_t stallMa = 950;      // [E] au-dessus, trop longtemps : bloqué (la carte limite à 1095 mA)
  uint16_t stallMs = 500;      // [E] durée de blocage tolérée ; plus long que l'appel de courant du départ
  uint16_t minTravelMs = 300;  // [E] course complète plus courte que cela : suspecte
  uint16_t maxRunMs = 8000;    // [E] course la plus longue
  bool invert = false;         // [E] vrai si IN1 pousse vers la droite

  // Bornes : 80 mA est juste au-dessus du plancher de mesure de l'ESP32 (142 mV,
  // soit 65 mA) ; 1050 mA reste sous la limite de courant de la carte.
  bool valid() const {
    return endMa >= 80 && endMa <= 500 && riseMa >= endMa + 30 && riseMa <= 800 && stallMa >= riseMa + 100 &&
           stallMa <= 1050 && stallMs >= 200 && stallMs <= 2000 && minTravelMs <= 5000 && maxRunMs >= 1000 &&
           maxRunMs <= 9000 && maxRunMs > minTravelMs;
  }
};

namespace Drive {
const uint16_t VERIN_MAX_MV = 6000;   // tension moyenne maximale du vérin
const uint16_t PACK_FULL_MV = 8400;   // deux accus pleins
const uint16_t RAMP_MS = 150;         // montée progressive au départ
const uint16_t RAMP_START = 300;      // en millièmes
const uint16_t WAKE_MS = 5;           // réveil du pont : 1 ms au plus d'après la notice, plus une marge
const uint16_t WAKE_FAULT_MS = 20;    // un défaut encore présent après cela est réel
const uint16_t RISE_HOLD_MS = 15;     // la montée doit tenir ce temps-là
const uint16_t END_HOLD_MS = 50;      // la retombée aussi (règle du rapport de conception)
const uint8_t END_SAMPLES = 20;       // et reposer sur assez de mesures, si le programme a été ralenti
const uint16_t NO_RISE_MS = 400;      // pas de courant au bout de ce temps : on cherche pourquoi
const uint16_t PROBE_MS = 250;        // durée de l'à-coup dans l'autre sens
const uint16_t REST_MS = 300;         // repos entre deux mouvements
const uint16_t FAULT_REST_MS = 3000;  // repos après un défaut : le pont et le vérin refroidissent
const uint16_t MOVE_MAX_MS = 12500;   // tout compris ; sous les 15 s que la séquence accorde (circuit.cpp)
const uint16_t RUN_MIN_PACK_MV = 6200;  // accus sous charge ; plus bas, la carte va se couper toute seule
const uint16_t SUPPLY_HOLD_MS = 30;
const uint8_t FAULT_COUNT = 4;        // lectures de défaut avant d'y croire
const uint16_t IDLE_MAX_MA = 150;     // courant lu pont au repos : au-dessus, la mesure ment
const uint16_t FILTER_MS = 4;         // lissage du courant
}  // namespace Drive

// Part du temps, en millièmes, où le vérin peut être alimenté sans dépasser 6 V
// en moyenne. La carte ne mesure pas le BUS : sur accus il suit leur tension,
// sur USB il vaut 4,8 V environ et n'a pas besoin d'être réduit.
uint16_t dutyLimit(bool onUsb, uint16_t packMv);
// Les deux entrées du pont pour ce sens et cette part du temps. Pendant les
// temps morts les deux sont à 1 : le vérin est FREINÉ, jamais en roue libre. En
// roue libre le pont ne peut pas mesurer le courant, et la tension moyenne serait fausse.
BridgeCommand bridgeDrive(bool in1Side, uint16_t duty);

struct ActuatorInput {
  uint32_t now = 0;
  uint16_t currentMa = 0;
  bool driverFault = false, efuseFault = false, onUsb = false;
  uint16_t packMv = 0;
  bool chargeOff = true;    // la charge est coupée : le pont peut se réveiller
};

// Ce qu'a donné le dernier mouvement : sert à étalonner les seuils.
struct MoveReport {
  uint16_t runMs = 0, peakMa = 0, meanMa = 0;
  bool probed = false, onUsb = false;
};

class Actuator {
 public:
  bool configure(const ActuatorConfig &c);
  const ActuatorConfig &config() const { return cfg_; }

  // Lance un mouvement. fromOtherEnd : la table est connue pour être en butée de
  // l'autre côté, la course doit donc être complète.
  bool start(Side target, bool fromOtherEnd, uint32_t now);
  // Coupe tout de suite. Sans effet au repos.
  void cancel(ActuatorFault why, uint32_t now);
  // À appeler souvent : toutes les millisecondes pendant un mouvement.
  void tick(const ActuatorInput &in);

  const BridgeCommand &command() const { return out_; }
  bool active() const { return phase_ != Phase::Idle; }
  ActuatorFault fault() const { return fault_; }   // du dernier mouvement fini
  const MoveReport &report() const { return report_; }
  // Vrai une seule fois à la fin d'un mouvement.
  bool takeFinished(bool &ok);

 private:
  enum class Phase : uint8_t { Idle, Waiting, Waking, Running, Probing };
  void enter(Phase p, uint32_t now);
  void finish(ActuatorFault why, uint32_t now);
  void drive(Side side, const ActuatorInput &in, uint32_t t);
  void sample(const ActuatorInput &in);
  bool faulty(const ActuatorInput &in, uint32_t now);

  ActuatorConfig cfg_;
  Phase phase_ = Phase::Idle;
  Side target_ = Side::None;
  bool fromOtherEnd_ = false, probed_ = false;
  BridgeCommand out_;
  uint32_t since_ = 0;           // début de la phase
  uint32_t moveStart_ = 0;       // début du mouvement, attentes comprises
  uint32_t readyAt_ = 0;
  bool resting_ = false;
  float ma_ = 0;                 // courant lissé
  uint32_t lastTick_ = 0;
  bool rose_ = false;
  bool high_ = false, low_ = false, hot_ = false, sagging_ = false;
  uint32_t highSince_ = 0, lowSince_ = 0, hotSince_ = 0, sagSince_ = 0;
  uint8_t lowSamples_ = 0;
  uint8_t driverCount_ = 0, efuseCount_ = 0;
  uint32_t sum_ = 0, samples_ = 0;
  MoveReport report_;
  ActuatorFault fault_ = ActuatorFault::None;
  bool finished_ = false, ok_ = false;
};
