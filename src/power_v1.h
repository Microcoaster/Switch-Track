// La puissance sur la vraie carte v1.0 : broches, tâche à part, surveillance.
// La logique est dans power.cpp ; ici, seulement ce qui touche à l'ESP32.
//
// Quatre barrières, de la plus rapide à la plus lente :
//   1. la tâche « power » (1 ms pendant un mouvement) applique les règles ;
//   2. une minuterie à part coupe les sorties si cette tâche ne tourne plus
//      depuis une demi-seconde ;
//   3. un plantage ou un redémarrage coupe les sorties avant toute autre chose :
//      sur l'ESP32 un redémarrage du programme ne remet pas les broches à zéro ;
//   4. le chien de garde redémarre l'ESP32 si le programme se fige.
// Et sans programme du tout, les résistances de rappel de la carte tiennent le
// pont endormi et la charge bloquée.
#pragma once
#include "board.h"
#ifdef MC_BOARD_V1
#include "mover.h"
#include "power.h"

class PowerV1 : public Mover {
 public:
  // À appeler en premier dans setup().
  void begin(const Calibration &cal, const ActuatorConfig &cfg, bool sensors);
  // Surveille aussi la boucle principale, à partir de maintenant.
  void watchLoop();
  void feedLoop();

  const char *refusal() override;
  bool start(bool left, bool fromOtherEnd, uint32_t now) override;
  MoveState poll(uint32_t now) override;
  void setStopped(bool stopped, uint32_t now) override;
  const char *positionFault(bool left) override;
  const char *fault() const override { return actuatorFaultName(fault_); }

  ActuatorFault faultCode() const { return fault_; }

  PowerStatus status();
  MoveReport report();
  void setUpdating(bool on);
  const char *calibrate(uint16_t packMv, uint16_t midMv, Calibration &out);
  const char *wakeBattery();
  bool configure(const ActuatorConfig &c);
  ActuatorConfig config();
  void setSensors(bool present);

  // Accus trop bas : tout au repos, puis veille profonde. Le module se réveille
  // quand l'USB est branché. Ne rend pas la main.
  void sleepUntilUsb();

 private:
  ActuatorFault fault_ = ActuatorFault::None;
};
#endif
