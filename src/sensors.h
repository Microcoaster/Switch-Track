// Les deux détecteurs de passage : leurs broches, lues par interruption.
// L'aiguillage (switch_track.cpp) reçoit les fronts datés et en fait des impulsions.
#pragma once
#include <stdint.h>

struct SensorEdge {
  uint32_t at;       // instant du front
  uint8_t sensor;    // 0 ou 1
  bool low;          // actif = broche à 0
};

void sensorsBegin();
// Le front suivant, dans l'ordre. Faux s'il n'y en a plus.
bool sensorsNext(SensorEdge &e);
bool sensorsPending();
// L'état de la broche en ce moment.
bool sensorLow(uint8_t sensor);
// ESP32 nu : fait lire « actif » à la broche d'un détecteur, comme un fil
// relié à la masse, `afterMs` plus tard et pendant `lowMs`. Essaie la vraie entrée.
void sensorsSimulateWire(uint8_t sensor, uint32_t afterMs, uint32_t lowMs);
