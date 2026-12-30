#include "lights.h"
#include <Arduino.h>
#include "board.h"

// Seules les broches LED_... de board_*.h passent ici, et board.h refuse de
// compiler si l'une d'elles commande le vérin ou la charge, ou est une mesure.
#ifdef MC_BOARD_V1
namespace {
// L'alternance est faite par le matériel : elle ne se fige pas quand la boucle est occupée.
// Le pont emploie les canaux 0 et 1, donc la minuterie 0 (power_v1.cpp). Ici : la minuterie 1.
const uint8_t CH_DIR = 2, CH_STAT = 3;
const uint32_t BLEND_HZ = 1000;
const uint8_t BLEND_BITS = 8;

struct Pair {
  int pin;
  uint8_t channel;
  PairDrive now;
  void show(PairDrive want) {
    if (want == now) return;
    if (now == PairDrive::Both) ledcDetachPin(pin);
    now = want;
    if (want == PairDrive::Both) {
      ledcWrite(channel, 1 << (BLEND_BITS - 1));
      ledcAttachPin(pin, channel);
    } else if (want == PairDrive::Off) {
      pinMode(pin, INPUT);
    } else {
      digitalWrite(pin, want == PairDrive::High ? HIGH : LOW);   // le niveau d'abord
      pinMode(pin, OUTPUT);
      digitalWrite(pin, want == PairDrive::High ? HIGH : LOW);
    }
  }
};
Pair dirPair = {Board::LED_DIR, CH_DIR, PairDrive::Off};
Pair statPair = {Board::LED_STAT, CH_STAT, PairDrive::Off};
}  // namespace

void lightsBegin() {
  digitalWrite(Board::LED_LINK, LOW);
  pinMode(Board::LED_LINK, OUTPUT);
  digitalWrite(Board::LED_LINK, LOW);
  for (int pin : {Board::LED_DIR, Board::LED_STAT}) pinMode(pin, INPUT);
  ledcSetup(CH_DIR, BLEND_HZ, BLEND_BITS);
  ledcSetup(CH_STAT, BLEND_HZ, BLEND_BITS);
}

void lightsShow(const Lights &l) {
  digitalWrite(Board::LED_LINK, l.link ? HIGH : LOW);
  dirPair.show(pairDrive(l.left, l.right));
  statPair.show(pairDrive(l.err, l.train));
}

#else
void lightsBegin() {
  for (int pin : {Board::LED_LINK, Board::LED_LEFT, Board::LED_RIGHT}) {
    digitalWrite(pin, LOW);   // le niveau d'abord : pas d'éclair à l'allumage
    pinMode(pin, OUTPUT);
    digitalWrite(pin, LOW);
  }
}

void lightsShow(const Lights &l) {
  digitalWrite(Board::LED_LINK, l.link ? HIGH : LOW);
  digitalWrite(Board::LED_LEFT, l.left ? HIGH : LOW);
  digitalWrite(Board::LED_RIGHT, l.right ? HIGH : LOW);
}
#endif
