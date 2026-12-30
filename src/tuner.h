// L'auto-réglage du vérin : quelques allers-retours pour connaître le vrai vérin,
// puis des seuils resserrés autour de lui.
//
// Déroulé : aller à gauche (position de départ sûre), puis deux allers-retours
// mesurés, puis retour du côté d'où la table est partie. Chaque mouvement passe
// par le même chemin qu'un ordre normal, avec les mêmes protections.
//
// Règles :
//   - rien ne bouge si un train est présent, si l'arrêt d'urgence est enclenché,
//     pendant une séquence, ou si les accus sont trop bas (tuneRefusal) ;
//   - cela est revérifié avant CHAQUE mouvement ; au moindre changement on
//     abandonne, et les réglages d'avant sont gardés ;
//   - des mesures incohérentes sont refusées : retour aux valeurs sûres ;
//   - les quatre mesures se font à la même tension moyenne, sinon elles ne se comparent pas.
//
// Sans Arduino : essayé contre le vérin simulé (test/pc/test_reglage).
#pragma once
#include <stdint.h>
#include "actuator.h"

namespace Tune {
const uint8_t MEASURES = 4;            // deux allers-retours
const uint16_t PAUSE_MS = 3000;        // ces petits vérins ne supportent pas un service continu
const uint32_t MAX_MS = 120000;        // tout l'auto-réglage
// Ce qu'un vérin de cette famille peut donner, marges comprises (docs/verin-simulation.md).
const uint16_t START_MIN_MA = 180, START_MAX_MA = 1200;
const uint16_t RUN_MIN_MS = 350, RUN_MAX_MS = 6000;
const uint8_t LOAD_MAX_PCT = 65;       // au-delà, il force trop pour être fiable
const uint8_t SPREAD_SAME_PCT = 25;    // écart permis entre deux courses du même sens
const uint8_t SPREAD_BOTH_PCT = 80;    // et entre les deux sens
}  // namespace Tune

// Ce qui a été mesuré. Gardé en mémoire et publié avec les seuils.
struct TuneResult {
  uint16_t startMa = 0;   // courant moteur arrêté, le plus faible des mesures
  uint16_t peakMa = 0;    // pic de démarrage, le plus fort
  uint16_t meanMa = 0;    // courant de déplacement ; 0 = trop faible pour être mesuré
  uint16_t runMs = 0;     // la course la plus longue
  uint16_t limitMv = 0;   // tension moyenne du vérin pendant les mesures
};

enum class TuneState : uint8_t {
  None = 0,      // jamais fait : valeurs sûres
  Done = 1,      // seuils tirés des mesures
  Refused = 2,   // mesures incohérentes : valeurs sûres, ne recommence pas tout seul
  Manual = 3,    // seuils choisis à la main (set_actuator)
};
const char *tuneStateName(TuneState s);

// Ce que l'auto-réglage doit savoir avant de bouger quoi que ce soit.
struct TuneConditions {
  bool stopped = false, train = false, sequence = false;
  const char *power = nullptr;   // Power::refusal()
};
const char *tuneRefusal(const TuneConditions &c);

// Tire les seuils de quatre mesures. Rend la raison du refus, ou nullptr.
const char *tuneDecide(const MoveReport *m, uint8_t n, ActuatorConfig &cfg, TuneResult &out);

class Tuner {
 public:
  // `home` : côté où finir. `current` : réglages actuels ; seul le sens (invert) sert aux mesures.
  // Rend la raison du refus, ou nullptr si l'auto-réglage commence.
  const char *start(Side home, const ActuatorConfig &current, const TuneConditions &c, uint32_t now);
  bool active() const { return stage_ != Stage::Idle; }
  // Réglages à employer pendant les mesures : les valeurs sûres.
  ActuatorConfig measureConfig() const;

  // À appeler souvent. Rend le mouvement à lancer maintenant, ou Side::None.
  // Après un mouvement rendu, appeler moved(), ou already() si la table y était déjà.
  Side next(const TuneConditions &c, uint32_t now);
  void already(uint32_t now);
  void moved(bool ok, ActuatorFault fault, const MoveReport &r, uint32_t now);
  void abort(const char *why);

  // Vrai une seule fois, à la fin.
  bool takeFinished();
  const char *reason() const { return reason_; }      // nullptr = réussi
  TuneState state() const { return state_; }          // à enregistrer ; None = rien à changer dans la mémoire
  const ActuatorConfig &config() const { return cfg_; }  // réglages à appliquer
  const TuneResult &result() const { return result_; }

 private:
  enum class Stage : uint8_t { Idle, Home, Measure, Back };
  void advance(uint32_t now);
  void end(const char *why, TuneState state, const ActuatorConfig &cfg);
  Stage stage_ = Stage::Idle;
  Side home_ = Side::None;
  ActuatorConfig before_, cfg_;
  MoveReport reports_[Tune::MEASURES];
  uint8_t count_ = 0;
  bool waiting_ = false, finished_ = false;
  uint32_t startedAt_ = 0, readyAt_ = 0;
  const char *reason_ = nullptr;
  TuneState state_ = TuneState::None;
  TuneResult result_;
};
