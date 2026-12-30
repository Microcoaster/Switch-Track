// D'où vient le courant, et la tension que le vérin peut en recevoir.
//
// Toute la carte vit sur la sortie SYS du chargeur : 6,2 à 6,6 V sur USB sans accus,
// la tension des accus sinon. Le chargeur limite lui-même ce qu'il prend à la prise
// USB, d'après le courant qu'elle annonce sur ses broches CC. Le programme lit la même
// annonce : quand les accus ne peuvent pas aider, il demande moins au vérin AVANT de
// partir. Réagir après serait trop tard : le BUS s'effondre en une milliseconde.
//
// Sans Arduino : se teste sur un PC (test/pc/test_source).
#pragma once
#include <stdint.h>

// Ce que la prise USB annonce : 0,5 A, 1,5 A ou 3 A.
enum class UsbPort : uint8_t { None, Weak, Medium, Strong };
inline const char *usbPortName(UsbPort p) {
  switch (p) {
    case UsbPort::Weak: return "weak";
    case UsbPort::Medium: return "medium";
    case UsbPort::Strong: return "strong";
    default: return "none";
  }
}

namespace Supply {
// Seuils sur CC_SENSE, la moyenne de CC1 et CC2. Plus hauts que ceux du circuit qui
// règle le chargeur (340 et 622 mV) : dans le doute, le programme voit la prise plus faible.
const uint16_t CC_MEDIUM_MV = 360, CC_STRONG_MV = 650;
const uint16_t CC_HYSTERESIS_MV = 10;
const uint16_t CC_MAX_MV = 1150;        // au-dessus : aucune prise ne donne cela
const uint16_t CC_FILTER_MS = 200;
const uint16_t CC_SETTLE_MS = 1000;     // USB branché depuis ce temps : la lecture est sûre

// Tension moyenne la plus forte au vérin.
const uint16_t LIMIT_BATTERY_MV = 6000; // les accus fournissent ce que l'USB ne donne pas
const uint16_t LIMIT_STRONG_MV = 5000;  // sans accus, prise de 3 A
const uint16_t LIMIT_MEDIUM_MV = 4000;  // sans accus, prise de 1,5 A ; 4500 seulement si l'essai E3 réussit

// Un BUS hors de ces bornes est une mesure en panne : on suppose alors le pire.
const uint16_t BUS_MIN_MV = 5500, BUS_MAX_MV = 8800, BUS_WORST_MV = 8500;
}  // namespace Supply

// Diviseur de la carte : BUS = broche x (R181 + R182) / R182 = x 1220 / 220.
inline uint16_t busFromPin(uint16_t pinMv) { return (uint16_t)((uint32_t)pinMv * 1220 / 220); }
inline bool busPlausible(uint16_t busMv) { return busMv >= Supply::BUS_MIN_MV && busMv <= Supply::BUS_MAX_MV; }

// La table source -> tension. 0 : le mouvement est refusé.
// `battery` : accus présents, sains et assez chargés, que l'USB soit branché ou non.
inline uint16_t driveLimitMv(bool battery, UsbPort port) {
  if (battery) return Supply::LIMIT_BATTERY_MV;
  if (port == UsbPort::Strong) return Supply::LIMIT_STRONG_MV;
  if (port == UsbPort::Medium) return Supply::LIMIT_MEDIUM_MV;
  return 0;
}

// Classe la prise USB. Part de « faible » à chaque branchement et ne monte que si la
// lecture tient. Illisible ou impossible : faible.
class PortMeter {
 public:
  void sample(uint32_t now, bool usb, uint16_t ccMv) {
    uint32_t dt = now - last_;
    last_ = now;
    if (!usb) {
      port_ = UsbPort::None;
      return;
    }
    if (port_ == UsbPort::None) {
      port_ = UsbPort::Weak;
      since_ = now;
      settled_ = false;
      cc_ = 0;
      return;
    }
    if (now - since_ >= Supply::CC_SETTLE_MS) settled_ = true;
    if (dt > 100) dt = 100;
    float seen = ccMv > Supply::CC_MAX_MV ? 0 : ccMv;
    cc_ += (seen - cc_) * (float)dt / (float)(dt + Supply::CC_FILTER_MS);
    // Il faut un peu plus pour monter d'une classe que pour y rester.
    uint16_t strong = Supply::CC_STRONG_MV + (port_ == UsbPort::Strong ? 0 : Supply::CC_HYSTERESIS_MV);
    uint16_t medium = Supply::CC_MEDIUM_MV + (port_ == UsbPort::Weak ? Supply::CC_HYSTERESIS_MV : 0);
    port_ = cc_ >= strong ? UsbPort::Strong : cc_ >= medium ? UsbPort::Medium : UsbPort::Weak;
  }
  UsbPort port() const { return port_; }
  // Faux juste après un branchement : la classe n'est pas encore connue.
  bool settled() const { return port_ != UsbPort::None && settled_; }

 private:
  UsbPort port_ = UsbPort::None;
  bool settled_ = false;
  uint32_t last_ = 0, since_ = 0;
  float cc_ = 0;
};
