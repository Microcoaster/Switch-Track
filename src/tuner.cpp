#include "tuner.h"

namespace {
uint16_t between(uint32_t v, uint16_t low, uint16_t high) { return (uint16_t)(v < low ? low : v > high ? high : v); }
bool spread(uint32_t a, uint32_t b, uint8_t pct) {
  uint32_t low = a < b ? a : b, high = a < b ? b : a;
  return high * 100 > low * (100 + pct);
}
}  // namespace

const char *tuneStateName(TuneState s) {
  switch (s) {
    case TuneState::Done: return "done";
    case TuneState::Refused: return "refused";
    case TuneState::Manual: return "manual";
    default: return "none";
  }
}

const char *tuneRefusal(const TuneConditions &c) {
  if (c.stopped) return "stopped";
  if (c.train) return "train";
  if (c.sequence) return "sequence";
  return c.power;
}

const char *tuneDecide(const MoveReport *m, uint8_t n, ActuatorConfig &cfg, TuneResult &out) {
  TuneResult r;
  uint16_t shortest = 0xFFFF, startMax = 0;
  uint32_t mean = 0;
  uint8_t faint = 0;
  r.startMa = 0xFFFF;
  r.limitMv = m[0].limitMv;
  for (uint8_t i = 0; i < n; i++) {
    if (m[i].limitMv != r.limitMv || m[i].shed) return "source_changed";
    if (m[i].startMa < r.startMa) r.startMa = m[i].startMa;
    if (m[i].startMa > startMax) startMax = m[i].startMa;
    if (m[i].peakMa > r.peakMa) r.peakMa = m[i].peakMa;
    if (m[i].runMs > r.runMs) r.runMs = m[i].runMs;
    if (m[i].runMs < shortest) shortest = m[i].runMs;
    if (m[i].meanMa) mean = m[i].meanMa > mean ? m[i].meanMa : mean;
    else faint++;
  }
  // Un courant tantôt mesurable, tantôt non, est au ras du plancher : on le dit trop faible.
  r.meanMa = faint ? 0 : (uint16_t)mean;
  out = r;
  if (r.startMa < Tune::START_MIN_MA || startMax > Tune::START_MAX_MA) return "current_range";
  if ((uint32_t)mean * 100 > (uint32_t)r.startMa * Tune::LOAD_MAX_PCT) return "overload";
  if (shortest < Tune::RUN_MIN_MS || r.runMs > Tune::RUN_MAX_MS) return "duration_range";
  // Deux courses du même sens doivent se ressembler ; les deux sens, un peu moins.
  for (uint8_t i = 0; i + 2 < n; i++)
    if (spread(m[i].runMs, m[i + 2].runMs, Tune::SPREAD_SAME_PCT) || spread(m[i].startMa, m[i + 2].startMa, Tune::SPREAD_SAME_PCT + 25)) return "unsteady";
  if (spread(shortest, r.runMs, Tune::SPREAD_BOTH_PCT)) return "unsteady";

  ActuatorConfig c;   // part des valeurs sûres
  c.invert = cfg.invert;
  // Une impulsion doit dépasser le quart du courant d'un moteur arrêté.
  c.riseMa = between(r.startMa / 4, c.riseMa, 250);
  // « Peut-être arrivé » sous la moitié du courant de déplacement. Se tromper ici ne
  // coûte qu'une vérification de plus : l'arrivée est toujours confirmée.
  c.endMa = between(r.meanMa / 2, c.endMa, 100);
  if (c.riseMa < c.endMa + 30) c.riseMa = (uint16_t)(c.endMa + 30);
  // Bloqué : à mi-chemin entre « avance » et « arrêté », avec un plancher.
  c.stallPct = between(50 + mean * 50 / r.startMa, 70, 85);
  // Une course entière : jamais moins de la moitié de la plus courte, à 6 V. Mesuré sous une
  // tension plus faible, le vérin ira plus vite une fois à 6 V : la part baisse d'autant.
  c.minTravelMs = (uint16_t)((uint32_t)shortest * 50 / 100 * r.limitMv / Supply::LIMIT_BATTERY_MV);
  c.maxRunMs = between((uint32_t)r.runMs * 3 + 500, 3000, 8000);
  if (!c.valid()) return "bad_config";
  cfg = c;
  return nullptr;
}

ActuatorConfig Tuner::measureConfig() const {
  ActuatorConfig c;
  c.invert = before_.invert;
  return c;
}

const char *Tuner::start(Side home, const ActuatorConfig &current, const TuneConditions &c, uint32_t now) {
  if (active()) return "busy";
  if (const char *why = tuneRefusal(c)) return why;
  home_ = home;
  before_ = current;
  count_ = 0;
  waiting_ = finished_ = false;
  result_ = TuneResult();
  startedAt_ = readyAt_ = now;
  stage_ = Stage::Home;
  return nullptr;
}

void Tuner::end(const char *why, TuneState state, const ActuatorConfig &cfg) {
  stage_ = Stage::Idle;
  waiting_ = false;
  reason_ = why;
  state_ = state;
  cfg_ = cfg;
  finished_ = true;
}

void Tuner::abort(const char *why) {
  if (active()) end(why, TuneState::None, before_);   // rien appris : on garde les réglages d'avant
}

bool Tuner::takeFinished() {
  bool f = finished_;
  finished_ = false;
  return f;
}

void Tuner::already(uint32_t now) {
  // Attendu seulement au tout début, quand la table est déjà à gauche.
  if (stage_ == Stage::Home) advance(now);
  else abort("busy");
}

Side Tuner::next(const TuneConditions &c, uint32_t now) {
  if (!active()) return Side::None;
  // Un train ou un arrêt d'urgence arrête l'auto-réglage tout de suite. Un mouvement
  // déjà parti suit les règles de tout mouvement : l'arrêt d'urgence l'a coupé ; un
  // train le laisse finir, car une table à mi-course serait pire.
  if (c.stopped || c.train || c.sequence) {
    abort(tuneRefusal(c));
    return Side::None;
  }
  if (now - startedAt_ > Tune::MAX_MS) {
    abort("timeout");
    return Side::None;
  }
  if (waiting_ || (int32_t)(now - readyAt_) < 0) return Side::None;
  if (c.power) {
    abort(c.power);
    return Side::None;
  }
  waiting_ = true;
  if (stage_ == Stage::Home) return Side::Left;
  if (stage_ == Stage::Back) return Side::Right;
  return count_ % 2 ? Side::Left : Side::Right;
}

void Tuner::advance(uint32_t now) {
  waiting_ = false;
  readyAt_ = now + Tune::PAUSE_MS;
  if (stage_ == Stage::Home) {
    stage_ = Stage::Measure;
    return;
  }
  if (stage_ == Stage::Measure) {
    if (count_ < Tune::MEASURES) return;
    // La table est à gauche. Décider maintenant, puis revenir à droite s'il le faut.
    ActuatorConfig c = before_;
    if (const char *why = tuneDecide(reports_, count_, c, result_)) return end(why, TuneState::Refused, measureConfig());
    cfg_ = c;
    if (home_ != Side::Right) return end(nullptr, TuneState::Done, c);
    stage_ = Stage::Back;
    return;
  }
  end(nullptr, TuneState::Done, cfg_);
}

void Tuner::moved(bool ok, ActuatorFault fault, const MoveReport &r, uint32_t now) {
  if (!active() || !waiting_) return;
  if (!ok) {
    // Débranché, arrêté, mal alimenté : on ne sait rien du vérin, on réessaiera.
    // Bloqué ou trop long : il est là, mais il ne va pas bien.
    bool about = fault == ActuatorFault::Stalled || fault == ActuatorFault::Timeout || fault == ActuatorFault::TooFast;
    if (about) return end(actuatorFaultName(fault), TuneState::Refused, measureConfig());
    return abort(actuatorFaultName(fault));
  }
  if (stage_ == Stage::Measure && count_ < Tune::MEASURES) reports_[count_++] = r;
  advance(now);
}
