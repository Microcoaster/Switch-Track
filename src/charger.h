// La charge des accus. Sans Arduino : se teste sur un PC (test/pc/test_charge).
//
// La carte part bloquée : elle ne charge que si le programme donne DEUX
// autorisations (IO17 et IO2). Règles appliquées, celles du rapport de conception :
//
//   - carte étalonnée, USB branché, pas d'arrêt d'urgence, pas de mise à jour ;
//   - chaque accu à 3,00 V ou plus, mesuré au repos ;
//   - départ si aucun accu ne dépasse 4,15 V ; arrêt dès qu'un accu atteint
//     4,20 V au repos ; reprise quand ils sont repassés sous 4,15 V ;
//   - douze heures au plus pour une charge, pauses et débranchements courts compris ;
//   - jamais pendant un mouvement du vérin ;
//   - une pause régulière pour mesurer chaque accu au repos ;
//   - avant la première charge de chaque branchement, essai des deux blocages ; ensuite
//     le témoin du chargeur (IO21) reste surveillé.
//
// Dans tous les autres cas, les deux autorisations sont à 0.
//
// Pendant une pause courte (mesure, mouvement), seul IO2 passe à 0 : la charge
// est suspendue, et la minuterie de douze heures du chargeur continue de compter.
// Couper IO17 la remettrait à zéro à chaque pause.
#pragma once
#include <stdint.h>
#include "battery.h"

enum class ChargeState : uint8_t {
  Off,        // pas d'USB
  Checking,   // mesure au repos avant de décider
  Testing,    // essai des deux blocages
  Charging,
  Measuring,  // courte pause : mesure de chaque accu
  Paused,     // le vérin bouge
  Full,
  Blocked,    // une condition manque ; la charge partira toute seule si elle revient
  Waiting,    // le chargeur a refusé : nouvel essai dans quelques minutes
  Fault,      // défaut gardé jusqu'au prochain branchement de l'USB
  Waking,     // impulsion de réveil de la protection des accus
};
enum class ChargeReason : uint8_t {
  None,
  Stopped,        // arrêt d'urgence
  Updating,       // mise à jour en cours
  NotCalibrated,  // mesures pas encore étalonnées
  NoBattery,      // pas d'accus, ou leur protection a coupé
  CellLow,        // un accu sous 3,00 V
  CellBad,        // mesure impossible ou dangereuse
  Efuse,          // le fusible électronique a coupé
  Interlock,      // un blocage de charge ne bloque pas : carte en panne
  Timeout,        // douze heures atteintes
  Suspended,      // le chargeur clignote : température, ou défaut
  NotCharging,    // le chargeur reste à l'arrêt sans raison visible
};
const char *chargeStateName(ChargeState s);
const char *chargeReasonName(ChargeReason r);

namespace Charge {
const uint16_t CELL_MIN_MV = 3000;       // en dessous : pas de charge
const uint16_t CELL_STOP_MV = 4200;      // au repos : arrêt
const uint16_t CELL_RESUME_MV = 4150;    // au repos : reprise en dessous
const uint16_t CELL_LIVE_MV = 4280;      // pendant la charge : pause et mesure tout de suite
const uint16_t CELL_DONE_MV = 4100;      // le chargeur dit « fini » : crédible au-dessus
const uint32_t TOTAL_MAX_S = 12UL * 3600;
const uint32_t NEW_CHARGE_MS = 600000;   // débranché depuis ce temps : les douze heures repartent de zéro
const uint32_t USB_STEADY_MS = 2000;     // USB présent depuis ce temps avant toute chose
const uint32_t MEASURE_EVERY_MS = 60000; // entre deux mesures au repos
const uint32_t MEASURE_NEAR_MS = 20000;  // plus souvent près de la fin
const uint16_t NEAR_FULL_MV = 4100;
const uint32_t TEST_MS = 2500;           // chaque essai de blocage
const uint32_t STAT_LOW_MS = 1500;       // témoin à 0 en continu : ça charge vraiment (il clignote à 1 Hz sinon)
const uint32_t STAT_SETTLE_MS = 3000;    // après le départ, le temps que le témoin se stabilise
const uint32_t STAT_HIGH_MS = 3000;      // témoin à 1 en continu : fini, ou à l'arrêt
const uint32_t STAT_WINDOW_MS = 5000;
const uint8_t BLINK_EDGES = 6;           // changements par tranche : il clignote
const uint32_t RETRY_MS = 300000;        // attente après un refus du chargeur
const uint32_t RECHARGE_GAP_MS = 600000; // entre la fin d'une charge et la suivante
const uint32_t WAKE_PULSE_MS = 2000;     // réveil de la protection : une fois par branchement, sur ordre
}  // namespace Charge

struct ChargeInput {
  uint32_t now = 0;
  bool usb = false, efuseFault = false;
  bool statLow = false;      // témoin du chargeur à 0
  bool moving = false;       // le vérin bouge ou va bouger
  bool stopped = false, updating = false;
};

class Charger {
 public:
  // Reprend le temps de charge déjà compté, après un redémarrage du programme.
  void begin(uint32_t elapsedS) { elapsedMs_ = (uint64_t)elapsedS * 1000; }
  void tick(const ChargeInput &in, const Battery &battery);

  bool enable1() const { return en1_; }
  bool enable2() const { return en2_; }
  // Coupe tout de suite ; tick() décidera de la suite.
  void cut();
  // Une seule impulsion par branchement, et seulement si l'accu du bas est lu à
  // presque 0. Rend la raison du refus, ou nullptr.
  const char *wakeBattery(const Battery &battery);

  ChargeState state() const { return state_; }
  ChargeReason reason() const { return reason_; }
  uint32_t elapsedS() const { return (uint32_t)(elapsedMs_ / 1000); }

 private:
  void go(ChargeState s, uint32_t now, ChargeReason r = ChargeReason::None);
  void decide(const ChargeInput &in, const Battery &battery);
  void watchStat(const ChargeInput &in);
  bool blinking() const { return edges_ >= Charge::BLINK_EDGES; }

  ChargeState state_ = ChargeState::Off;
  ChargeReason reason_ = ChargeReason::None;
  bool en1_ = false, en2_ = false;
  uint32_t last_ = 0, since_ = 0;
  bool usb_ = false, unplugged_ = false;
  uint32_t unpluggedSince_ = 0;
  uint32_t usbSince_ = 0;
  bool tested_ = false, wakeUsed_ = false, wakeAsked_ = false;
  bool full_ = false, chargerDone_ = false;
  uint32_t fullAt_ = 0;
  uint64_t elapsedMs_ = 0;
  uint8_t testStep_ = 0;
  // Témoin du chargeur.
  bool stat_ = false;
  uint32_t statSince_ = 0, windowStart_ = 0;
  uint32_t longestLow_ = 0, allowedAt_ = 0;   // allowedAt_ : dernière fois où la charge était permise
  uint8_t edges_ = 0;
};
