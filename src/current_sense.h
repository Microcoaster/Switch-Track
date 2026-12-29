// Choix de la plage de mesure du courant (IO36, 2,2 V par ampère).
//
// L'ESP32 ne voit rien sous un certain plancher : 142 mV sur sa grande plage, soit
// 65 mA. Or un vérin de cette taille prend 40 à 80 mA à vide. On lit donc d'abord
// sur une plage plus fine (plancher de 78 mV, soit 35 mA, mais 1,25 V au plus), et
// sur la grande seulement quand le courant est fort. Ces planchers sont ceux de
// l'étalonnage d'Espressif (esp_adc_cal). Sans Arduino : essayé avec le vrai choix.
#pragma once
#include <stdint.h>

const uint16_t FINE_RANGE_MAX_MV = 1150;
const uint8_t CURRENT_SAMPLES = 6;   // mesures moyennées, sur plusieurs périodes du découpage

template <class Fine, class Wide>
uint16_t readCurrentMv(Fine fine, Wide wide) {
  uint16_t mv = fine();
  return mv < FINE_RANGE_MAX_MV ? mv : (uint16_t)wide();
}
