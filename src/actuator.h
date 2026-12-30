// Le vérin : un mouvement complet, du réveil du pont à l'arrivée en butée.
//
// Ce fichier ne dépend ni de l'ESP32 ni d'Arduino : il se teste sur un PC avec
// un vérin simulé (test/pc/verin.h).
//
// Le vérin (6 V, deux fils) porte ses propres fins de course : en butée il se
// coupe tout seul dans ce sens, et une diode le laisse repartir dans l'autre. Ce
// fichier ne voit le vérin que par son courant. Un courant nul ne suffit pas à dire
// « arrivé », car un fil coupé donne la même chose. (Des capteurs de position peuvent
// confirmer l'arrivée ensuite : voir position.h.)
//
// D'où la VÉRIFICATION, faite au départ et à chaque arrivée : deux impulsions de
// quelques millièmes de seconde, moteur arrêté, trop courtes pour déplacer la table.
//
//   vers la cible   sens inverse   conclusion
//   courant         -              pas en butée : la course part, ou continue
//   rien            courant        en butée du bon côté : arrivé
//   rien            rien           vérin débranché, ou fil coupé en route
//
// La première impulsion mesure aussi le courant que prendrait le moteur bloqué, à
// cet instant : même tension, même température. Le blocage se juge par rapport à
// elle, et non par rapport à un nombre fixe : ces vérins vont de 0,45 à 1,6 A.
//
// La TENSION du vérin est fixée avant le départ, d'après le BUS mesuré au repos et ce
// que la source peut fournir (supply.h). La part du temps ne remonte jamais pendant le
// mouvement. Si le BUS baisse malgré tout, elle est réduite, puis le mouvement est coupé.
#pragma once
#include <stdint.h>
#include "power_io.h"
#include "supply.h"

enum class Side : uint8_t { None = 0, Left = 1, Right = 2 };

enum class ActuatorFault : uint8_t {
  None,
  NoCurrent,     // pas de courant, ni dans un sens ni dans l'autre : débranché
  WireLost,      // le même constat, mais en pleine course : un fil vient de lâcher
  Stalled,       // courant de moteur bloqué, trop longtemps : la table est coincée
  Timeout,       // toujours en mouvement au bout de la durée maximale
  TooFast,       // en butée bien trop tôt pour une course entière
  Driver,        // le pont signale un défaut (tension trop basse, surintensité, température)
  LowSupply,     // accus trop bas pendant le mouvement
  SupplyLow,     // BUS trop bas, ou prise USB devenue plus faible en route
  SupplyLost,    // la carte s'est éteinte pendant un mouvement sans accus
  CurrentSense,  // du courant lu alors que le pont est au repos : mesure en panne
  Stopped,       // arrêt d'urgence
  Watchdog,      // le programme n'a pas suivi : sorties coupées par la surveillance
  // Avec des capteurs de position (position.h) :
  NotReached,    // le courant dit « arrivé », le contact visé ne s'est pas fermé
  SensorFault,   // les deux contacts fermés à la fois
  PositionLost,  // la table a quitté sa place sans ordre
};
const char *actuatorFaultName(ActuatorFault f);

// Les seuils. Ces valeurs sont celles d'un vérin INCONNU : elles viennent du modèle
// (docs/verin-simulation.md), pas d'une mesure, et tiennent pour toute la famille de
// vérins étudiée. L'auto-réglage (tuner.h) les resserre autour du vrai vérin.
struct ActuatorConfig {
  uint16_t riseMa = 80;        // une impulsion au-dessus : le courant passe
  uint16_t endMa = 50;         // en dessous pendant la course : à vérifier, peut-être arrivé
  uint16_t stallPct = 80;      // bloqué au-dessus de cette part du courant de l'impulsion de départ
  uint16_t stallMs = 500;      // pendant ce temps-là
  uint16_t minTravelMs = 250;  // course entière plus courte que cela : anormale
  uint16_t maxRunMs = 8000;    // course la plus longue
  bool invert = false;         // vrai si IN1 pousse vers la droite

  // 35 mA est le plancher de mesure de l'ESP32 (current_sense.h).
  bool valid() const {
    return endMa >= 45 && endMa <= 200 && riseMa >= endMa + 20 && riseMa <= 400 && stallPct >= 60 && stallPct <= 90 &&
           stallMs >= 200 && stallMs <= 2000 && minTravelMs <= 5000 && maxRunMs >= 1000 && maxRunMs <= 9000 &&
           maxRunMs > minTravelMs;
  }
};

namespace Drive {
const uint16_t RAMP_MS = 150;         // montée progressive au départ
const uint16_t RAMP_START = 300;      // en millièmes
const uint16_t WAKE_MS = 5;           // réveil du pont : 1 ms au plus d'après la notice, plus une marge
const uint16_t WAKE_FAULT_MS = 20;    // un défaut encore présent après cela est réel
const uint16_t PULSE_MS = 8;          // une impulsion de vérification
const uint8_t PULSE_SAMPLES = 3;      // et au moins autant de mesures, si le programme a été ralenti
const uint16_t PULSE_GAP_MS = 25;     // freiné entre les deux impulsions
const uint16_t SETTLE_MS = 80;        // freiné avant de vérifier : le temps que le moteur s'arrête
const uint16_t END_HOLD_MS = 50;      // courant tombé pendant ce temps : on vérifie (règle du rapport de conception)
const uint8_t END_SAMPLES = 20;       // et sur assez de mesures
const uint16_t QUIET_HOLD_MS = 300;   // vérin si peu gourmand qu'on ne voit pas son courant : on vérifie moins souvent
const uint16_t REST_MS = 300;         // repos entre deux mouvements
const uint16_t FAULT_REST_MS = 3000;  // repos après un défaut : le pont et le vérin refroidissent
const uint16_t MOVE_MAX_MS = 12500;   // tout compris ; sous les 15 s que la séquence accorde (circuit.cpp)
const uint16_t RUN_MIN_PACK_MV = 6200;  // accus sous charge ; plus bas, la carte va se couper toute seule
const uint16_t SUPPLY_HOLD_MS = 30;
// Le BUS pendant le mouvement. Sans accus, une petite baisse dit déjà que la prise ne
// suit pas : on la juge par rapport au BUS d'avant le départ, ce qui ôte l'erreur de la
// mesure. Sur accus une baisse est normale (leur résistance) : seule compte la valeur
// où la carte se coupe, 6,0 V environ.
const uint16_t SHED_DROP_MV = 250, STOP_DROP_MV = 450;          // sans accus
const uint16_t SHED_BATTERY_MV = 6400, STOP_BATTERY_MV = 6000;  // avec accus
const uint16_t SHED_HOLD_MS = 3;      // au-delà : la commande est réduite, une fois
const uint8_t SHED_KEEP_PCT = 70;
const uint8_t STOP_COUNT = 2;         // lectures de suite avant de couper : une seule peut être un parasite
const uint8_t FAULT_COUNT = 4;        // lectures de défaut avant d'y croire
const uint16_t FILTER_MS = 4;         // lissage du courant
}  // namespace Drive

// Part du temps, en millièmes, qui donne cette tension moyenne au vérin, pour ce BUS.
// Un BUS impossible ne prouve rien : on suppose le plus haut.
uint16_t dutyLimit(uint16_t busMv, uint16_t limitMv);
// Les deux entrées du pont pour ce sens et cette part du temps. Pendant les
// temps morts les deux sont à 1 : le vérin est FREINÉ, jamais en roue libre. En
// roue libre le pont ne peut pas mesurer le courant, et la tension moyenne serait fausse.
BridgeCommand bridgeDrive(bool in1Side, uint16_t duty);

struct ActuatorInput {
  uint32_t now = 0;
  uint16_t currentMa = 0;
  bool driverFault = false, onUsb = false;
  uint16_t busMv = 0;       // tension du vérin, en ce moment
  bool busOk = true;        // faux : la mesure du BUS est en désaccord avec celle des accus
  bool battery = false;     // accus utilisables : ils aident, USB branché ou non
  uint16_t packMv = 0;      // leur tension ; sans objet si battery est faux
  UsbPort port = UsbPort::None;
  uint16_t limitMv = 0;     // tension moyenne permise en ce moment (driveLimitMv)
  bool chargeOff = true;    // la charge est coupée depuis assez longtemps : le pont peut se réveiller
};

// Ce qu'a donné le dernier mouvement : l'auto-réglage s'en sert.
struct MoveReport {
  uint16_t runMs = 0;      // durée de la course, vérifications non comprises
  uint16_t startMa = 0;    // impulsion de départ : courant du moteur encore arrêté
  uint16_t peakMa = 0;     // le plus fort pendant la course
  uint16_t meanMa = 0;     // moyen une fois lancé ; 0 = trop faible pour être mesuré
  uint8_t checks = 0;      // vérifications faites en route
  bool onUsb = false;
  UsbPort port = UsbPort::None;
  uint16_t limitMv = 0;    // tension moyenne visée
  uint16_t duty = 0;       // part du temps correspondante, en millièmes
  uint16_t busMinMv = 0;   // BUS le plus bas pendant le mouvement
  bool shed = false;       // le BUS a baissé : commande réduite en route
  bool sourceChanged = false;   // USB branché, débranché, ou d'une autre classe en route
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
  enum class Phase : uint8_t { Idle, Waiting, Waking, Settling, Forward, Gap, Backward, Running };
  void enter(Phase p, uint32_t now);
  void finish(ActuatorFault why, uint32_t now);
  void drive(Side side, uint32_t duty);
  bool pulse(const ActuatorInput &in, Side side, uint32_t t);
  void run(const ActuatorInput &in, uint32_t t);
  bool faulty(const ActuatorInput &in, uint32_t now);
  bool setSupply(const ActuatorInput &in, uint32_t now);
  uint32_t runMs(uint32_t now) const { return ran_ + (phase_ == Phase::Running ? now - since_ : 0); }

  ActuatorConfig cfg_;
  Phase phase_ = Phase::Idle;
  Side target_ = Side::None;
  bool fromOtherEnd_ = false;
  BridgeCommand out_;
  uint32_t since_ = 0;           // début de la phase
  uint32_t moveStart_ = 0;       // début du mouvement, attentes comprises
  uint32_t readyAt_ = 0;
  bool resting_ = false;
  uint32_t ran_ = 0;             // durée des tronçons de course déjà faits
  uint32_t held_ = 0;            // attente avant la dernière vérification
  bool departed_ = false;        // la course a commencé : une absence de courant n'a plus le même sens
  float ma_ = 0;                 // courant lissé
  uint32_t lastTick_ = 0;
  uint16_t last_ = 0, best_ = 0; // impulsion : mesure précédente, meilleure mesure confirmée
  uint8_t count_ = 0;
  float bus_ = 0;                // BUS au repos, lissé pendant les attentes ; figé au départ
  uint8_t busSamples_ = 0;
  bool busKnown_ = false;        // et crédible
  uint16_t duty_ = 0;            // part du temps permise : ne remonte jamais
  bool low_ = false, hot_ = false, sagging_ = false, shedding_ = false;
  uint32_t lowSince_ = 0, hotSince_ = 0, sagSince_ = 0, shedSince_ = 0;
  uint8_t lowSamples_ = 0;
  uint8_t driverCount_ = 0, stopCount_ = 0;
  uint32_t sum_ = 0, samples_ = 0;
  MoveReport report_;
  ActuatorFault fault_ = ActuatorFault::None;
  bool finished_ = false, ok_ = false;
};
