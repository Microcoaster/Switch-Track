#include "lights.h"
#include <Arduino.h>
#include "board.h"

// Seules les broches LED_... de board_*.h passent ici, et board.h refuse de
// compiler si l'une d'elles commande le vérin ou la charge.
static void write(int pin, bool on) {
  if (pin >= 0) digitalWrite(pin, on == Board::LED_ON_LEVEL ? HIGH : LOW);
}

void lightsBegin() {
  for (int pin : {Board::LED_LINK, Board::LED_TRAIN, Board::LED_ERR, Board::LED_LEFT, Board::LED_RIGHT}) {
    if (pin < 0) continue;
    write(pin, false);   // le niveau d'abord : pas d'éclair à l'allumage
    pinMode(pin, OUTPUT);
    write(pin, false);
  }
}

void lightsShow(const Lights &l) {
  write(Board::LED_LINK, l.link);
  write(Board::LED_TRAIN, l.train);
  write(Board::LED_ERR, l.err);
  write(Board::LED_LEFT, l.left);
  write(Board::LED_RIGHT, l.right);
}
