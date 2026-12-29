#include "sensors.h"
#include <Arduino.h>
#include <Ticker.h>
#include <driver/gpio.h>
#include "board.h"

// Les détecteurs sont lus par interruption : chaque front est daté à l'instant
// où il arrive, puis traité au tour de boucle suivant. Un train qui passe
// pendant que le programme est occupé ailleurs (réseau lent) n'est pas perdu.
namespace {
const int PIN_SENSOR[2] = {Board::SENSOR_1, Board::SENSOR_2};
volatile SensorEdge edges[32];
volatile uint8_t edgeHead = 0, edgeTail = 0;

void ARDUINO_ISR_ATTR onEdge(void *arg) {
  uint8_t i = (uint8_t)(uintptr_t)arg;
  uint8_t next = (edgeHead + 1) & 31;
  if (next == edgeTail) return;  // file pleine : l'état sera recalé sur la broche
  edges[edgeHead].at = millis();
  edges[edgeHead].sensor = i;
  edges[edgeHead].low = digitalRead(PIN_SENSOR[i]) == LOW;
  edgeHead = next;
}
}  // namespace

void sensorsBegin() {
  for (uint8_t i = 0; i < 2; i++) {
    pinMode(PIN_SENSOR[i], Board::INPUT_PULLUPS ? INPUT_PULLUP : INPUT);
    attachInterruptArg(PIN_SENSOR[i], onEdge, (void *)(uintptr_t)i, CHANGE);
  }
}

bool sensorsNext(SensorEdge &e) {
  if (edgeTail == edgeHead) return false;
  e.at = edges[edgeTail].at;
  e.sensor = edges[edgeTail].sensor;
  e.low = edges[edgeTail].low;
  edgeTail = (edgeTail + 1) & 31;
  return true;
}

bool sensorsPending() { return edgeTail != edgeHead; }

bool sensorLow(uint8_t sensor) { return digitalRead(PIN_SENSOR[sensor]) == LOW; }

#ifdef MC_BOARD_DEVKIT
void sensorsSimulateWire(uint8_t sensor, uint32_t afterMs, uint32_t lowMs) {
  if (sensor != 1 && sensor != 2) return;
  static Ticker down[2], up[2];
  uint8_t i = sensor - 1;
  // La broche se tire elle-même à la masse (sortie à collecteur ouvert, comme
  // un détecteur) puis se relâche : un vrai front électrique, sans fil.
  down[i].once_ms(afterMs ? afterMs : 1, +[](int pin) {
    gpio_set_level((gpio_num_t)pin, 0);
    gpio_set_direction((gpio_num_t)pin, GPIO_MODE_INPUT_OUTPUT_OD);
  }, PIN_SENSOR[i]);
  up[i].once_ms((afterMs ? afterMs : 1) + lowMs, +[](int pin) { gpio_set_direction((gpio_num_t)pin, GPIO_MODE_INPUT); }, PIN_SENSOR[i]);
}
#endif
