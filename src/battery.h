// Les deux accus : conversion des mesures, état de chacun, niveau, seuils bas.
// Sans Arduino : se teste sur un PC (test/pc/test_accus).
//
// La carte mesure le total (IO39) et l'accu du bas (IO32). L'accu du haut est la
// différence des deux : une petite erreur sur le total y pèse deux fois. C'est
// pourquoi la charge exige un étalonnage au multimètre, une fois par carte.
//
// Une tension ne dit la vérité qu'au repos : charge coupée et vérin arrêté
// depuis plus d'une seconde. Toutes les décisions se prennent sur cette valeur.
#pragma once
#include <stdint.h>

enum class CellHealth : uint8_t {
  Unknown,  // pas encore mesurés au repos
  Absent,   // accu du bas lu à presque 0 : pas d'accus, ou leur protection a coupé
  Bad,      // valeur impossible ou dangereuse
  Ok,
};
// Ce que les accus permettent, USB branché ou non.
enum class BatteryLevel : uint8_t { Unknown, Normal, Low, TooLow, Critical };
const char *batteryLevelName(BatteryLevel l);

// Corrections relevées au multimètre, en millièmes. 1000 = aucune.
struct Calibration {
  uint16_t pack = 1000, cell = 1000;
  bool done = false;
  // Les résistances sont à 1 % et l'ESP32 est étalonné en usine : plus de 8 %
  // d'écart, c'est une erreur de mesure ou une carte en panne.
  bool valid() const { return pack >= 920 && pack <= 1080 && cell >= 920 && cell <= 1080; }
};

namespace Cells {
const uint16_t REST_MS = 1200;         // repos avant de croire une mesure (règle : 1 s)
const uint16_t ABSENT_MV = 1000;
const uint16_t MIN_MV = 2500;          // en dessous : accu abîmé
const uint16_t MAX_MV = 4350;          // au-dessus : la protection coupe déjà à 4,28 V
// Seuils bas. 7,0 V vient du rapport de conception.
const uint16_t WARN_PACK_MV = 7200, WARN_CELL_MV = 3550;
const uint16_t MOVE_PACK_MV = 7000, MOVE_CELL_MV = 3400;   // plus de mouvement
const uint16_t SLEEP_PACK_MV = 6600, SLEEP_CELL_MV = 3150; // mise en veille, avant la coupure à 2,9 V
const uint16_t HYSTERESIS_MV = 100;
const uint32_t SLEEP_AFTER_MS = 30000;
}  // namespace Cells

// Tensions vraies, d'après celles des broches. Diviseurs de la carte :
// total = broche x (R53 + R54) / R54 = x 1220 / 220 ; accu du bas = broche x 2.
uint16_t packFromPin(uint16_t pinMv, const Calibration &c);
uint16_t cellFromPin(uint16_t pinMv, const Calibration &c);

class Battery {
 public:
  void setCalibration(const Calibration &c);
  const Calibration &calibration() const { return cal_; }

  // quiet : ni charge ni vérin en ce moment.
  void sample(uint32_t now, uint16_t vbatMv, uint16_t cellMv, bool quiet, bool onUsb);
  // Vrai si les valeurs au repos sont à jour, à l'instant même.
  bool rested() const { return rested_; }
  // Oublie la mesure de repos : la suivante sera prise après un nouveau repos.
  void disturb() { rested_ = false; quiet_ = false; }

  // Au repos.
  uint16_t packMv() const { return pack_; }
  uint16_t lowerMv() const { return lower_; }
  uint16_t upperMv() const { return pack_ > lower_ ? pack_ - lower_ : 0; }
  uint16_t minCellMv() const { return lower_ < upperMv() ? lower_ : upperMv(); }
  uint16_t maxCellMv() const { return lower_ > upperMv() ? lower_ : upperMv(); }
  // En ce moment, même en charge ou en mouvement : pour les sécurités immédiates.
  uint16_t livePackMv() const { return (uint16_t)livePack_; }
  uint16_t liveMaxCellMv() const;

  CellHealth health() const { return health_; }
  BatteryLevel level() const { return level_; }
  // Assez bons pour aider le vérin. Sinon la carte fait comme s'il n'y en avait pas.
  // L'accu du bas est relu en direct : des accus retirés comptent tout de suite.
  bool usable() const { return health_ == CellHealth::Ok && liveLower_ >= Cells::ABSENT_MV && level_ != BatteryLevel::Unknown && level_ < BatteryLevel::TooLow; }
  // 0 à 100, d'après l'accu le plus faible. -1 : inconnu.
  int percent() const;
  // Accus trop bas depuis assez longtemps : il faut se mettre en veille.
  bool sleepNow() const { return sleep_; }

 private:
  void judge(uint32_t now, bool onUsb);
  Calibration cal_;
  float livePack_ = 0, liveLower_ = 0;
  bool started_ = false, quiet_ = false, rested_ = false;
  uint32_t last_ = 0, quietSince_ = 0;
  uint16_t pack_ = 0, lower_ = 0;
  CellHealth health_ = CellHealth::Unknown;
  BatteryLevel level_ = BatteryLevel::Unknown;
  bool critical_ = false, sleep_ = false;
  uint32_t criticalSince_ = 0;
};
