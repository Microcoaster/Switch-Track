#include "battery.h"

const char *batteryLevelName(BatteryLevel l) {
  switch (l) {
    case BatteryLevel::Normal: return "ok";
    case BatteryLevel::Low: return "low";
    case BatteryLevel::TooLow: return "too_low";
    case BatteryLevel::Critical: return "critical";
    default: return "unknown";
  }
}

uint16_t packFromPin(uint16_t pinMv, const Calibration &c) {
  return (uint16_t)((uint64_t)pinMv * 1220 * c.pack / (220 * 1000));
}
uint16_t cellFromPin(uint16_t pinMv, const Calibration &c) { return (uint16_t)((uint32_t)pinMv * 2 * c.cell / 1000); }

void Battery::setCalibration(const Calibration &c) {
  cal_ = c;
  started_ = false;   // les moyennes repartent des nouvelles valeurs
  disturb();
}

uint16_t Battery::liveMaxCellMv() const {
  float upper = livePack_ - liveLower_;
  return (uint16_t)(upper > liveLower_ ? upper : liveLower_);
}

void Battery::sample(uint32_t now, uint16_t vbatMv, uint16_t cellMv, bool quiet, bool onUsb) {
  float pack = packFromPin(vbatMv, cal_), lower = cellFromPin(cellMv, cal_);
  uint32_t dt = now - last_;
  last_ = now;
  if (!started_ || dt > 1000) {
    livePack_ = pack;
    liveLower_ = lower;
    started_ = true;
  } else {
    // Lissage de 100 ms. Le filtre de la carte en ajoute 50 au plus.
    float k = (float)dt / (float)(dt + 100);
    livePack_ += (pack - livePack_) * k;
    liveLower_ += (lower - liveLower_) * k;
  }
  if (quiet && !quiet_) quietSince_ = now;
  quiet_ = quiet;
  rested_ = quiet && now - quietSince_ >= Cells::REST_MS;
  if (rested_) judge(now, onUsb);
}

void Battery::judge(uint32_t now, bool onUsb) {
  pack_ = (uint16_t)(livePack_ + 0.5f);
  lower_ = (uint16_t)(liveLower_ + 0.5f);
  if (lower_ < Cells::ABSENT_MV) health_ = CellHealth::Absent;
  else if (minCellMv() < Cells::MIN_MV || maxCellMv() > Cells::MAX_MV) health_ = CellHealth::Bad;
  else health_ = CellHealth::Ok;

  if (health_ == CellHealth::Absent) {
    level_ = BatteryLevel::Unknown;
  } else {
    // On remonte d'un cran seulement avec un peu de marge : pas de battement.
    uint16_t cell = minCellMv();
    uint16_t h = Cells::HYSTERESIS_MV;
    BatteryLevel was = level_;
    bool worse = was >= BatteryLevel::Low;
    if (pack_ < Cells::SLEEP_PACK_MV + (was == BatteryLevel::Critical ? h : 0) || cell < Cells::SLEEP_CELL_MV + (was == BatteryLevel::Critical ? h / 2 : 0)) level_ = BatteryLevel::Critical;
    else if (pack_ < Cells::MOVE_PACK_MV + (was >= BatteryLevel::TooLow ? h : 0) || cell < Cells::MOVE_CELL_MV + (was >= BatteryLevel::TooLow ? h / 2 : 0)) level_ = BatteryLevel::TooLow;
    else if (pack_ < Cells::WARN_PACK_MV + (worse ? h : 0) || cell < Cells::WARN_CELL_MV + (worse ? h / 2 : 0)) level_ = BatteryLevel::Low;
    else level_ = BatteryLevel::Normal;
  }

  // Sur USB, rien ne presse. Sur accus, un creux passager ne met pas en veille.
  bool critical = !onUsb && level_ == BatteryLevel::Critical;
  if (critical && !critical_) criticalSince_ = now;
  critical_ = critical;
  sleep_ = critical && now - criticalSince_ >= Cells::SLEEP_AFTER_MS;
}

int Battery::percent() const {
  if (health_ != CellHealth::Ok) return -1;
  // Allure d'un accu 18650 au repos. Indicatif : dépend du modèle d'accu.
  static const struct { uint16_t mv; uint8_t pc; } CURVE[] = {
      {3000, 0}, {3300, 3}, {3500, 9}, {3600, 18}, {3700, 38}, {3800, 55}, {3900, 69}, {4000, 80}, {4100, 91}, {4180, 100}};
  const int n = sizeof(CURVE) / sizeof(CURVE[0]);
  uint16_t mv = minCellMv();
  if (mv <= CURVE[0].mv) return 0;
  for (int i = 1; i < n; i++)
    if (mv < CURVE[i].mv)
      return CURVE[i - 1].pc + (int)(CURVE[i].pc - CURVE[i - 1].pc) * (mv - CURVE[i - 1].mv) / (CURVE[i].mv - CURVE[i - 1].mv);
  return 100;
}
