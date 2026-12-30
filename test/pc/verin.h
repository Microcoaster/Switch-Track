// Le modèle physique du vérin, du pont et de la mesure de courant.
//
// C'est un moteur à courant continu calculé toutes les 2,5 microsecondes : chaque
// période du découpage (50 microsecondes) est donc vraiment simulée, freinage
// compris. Hypothèses, sources et chiffres : docs/verin-simulation.md.
//
// Rien ici n'a été MESURÉ sur le vrai vérin. Les valeurs viennent de fiches de
// vendeurs, et les essais les font varier largement (voir tirage()).
#pragma once
#include <algorithm>
#include <cmath>
#include <cstdint>
#include "../../src/current_sense.h"
#include "../../src/supply.h"

// Un exemplaire de vérin. Courants, vitesse et force s'entendent sous 6 V, à 20 °C.
struct VerinType {
  double course = 30;        // mm
  double vitesse = 30;       // mm/s, à vide
  double force = 40;         // N, moteur bloqué
  double bloque = 1.1;       // A, moteur bloqué
  double vide = 0.06;        // A, à vide
  double tau = 0.010;        // s, temps que met le moteur à prendre sa vitesse
  double henrys = 0.0008;
  double cuivre = 1.0;       // résistance du bobinage : 0,94 à 5 °C, 1,25 moteur chaud
  double graisse = 1.0;      // frottement interne : jusqu'à 2 à froid
  double collage = 1.4;      // effort pour décoller, par rapport à l'effort pour glisser
  double diode = 0.7;        // V, diode d'une fin de course ouverte
  double jeu = 0.3;          // mm de recul avant que la fin de course se referme
};

// Un exemplaire de la chaîne de mesure.
struct MesureType {
  double gainPont = 1, offsetPont = 0;     // DRV8876 : 5 % au plus, 7,5 mA au plus
  double gainAdc = 1, offsetAdc = 0;       // ESP32 étalonné : 30 mV au plus sur la petite plage
  double bruit = 4;                        // mV, écart maximal d'une lecture
  double pas = 37;                         // us entre deux lectures ; 50 = toujours au même instant du découpage
};

class Verin {
 public:
  VerinType type;
  MesureType mesure;
  double position = 0;          // 0 = butée gauche, 1 = butée droite
  bool connected = true;
  double stuckAt = -1;          // table coincée à cette position
  double cutAt = -1;            // un fil lâche quand la table passe là
  double endRight = 1;          // la fin de course de droite coupe ici ; moins de 1 : trop tôt
  bool limitSwitchDead = false; // la fin de course ne coupe pas : le vérin force en butée
  double load = 3;              // N, effort demandé par la table

  double amps = 0;              // en ce moment
  double busAmps = 0;           // pris au BUS, moyenne de la dernière milliseconde
  double speed = 0;             // en courses par seconde

  bool still() const { return speed == 0 && amps == 0; }
  double ohms() const { return 6 / type.bloque * type.cuivre + 0.7; }   // avec les deux transistors du pont
  double loadAmps() const { return type.vide * type.graisse + load * (type.bloque - type.vide) / type.force; }
  double stallAmps(double volts) const { return std::min(1.095, volts / ohms()); }
  // Part de sa force que le vérin emploie : au-delà de 0,6 environ, il est
  // chargé bien plus que ce que ses vendeurs permettent.
  double effort(double volts) const { return loadAmps() / (volts / ohms()); }

  // in1 et in2 : parts du temps à 1, comme BridgeCommand.
  void run(double seconds, double bus, bool awake, double in1, double in2) {
    const double DT = 2.5e-6;
    int steps = (int)(seconds / DT + 0.5);
    double taken = 0;
    for (int k = 0; k < steps; k++) {
      phase_ += DT;
      if (phase_ >= 50e-6) phase_ -= 50e-6;
      bool a = phase_ / 50e-6 < in1 / 1000, b = phase_ / 50e-6 < in2 / 1000;
      if (chop_ > 0) { chop_ -= DT; a = b = true; }   // limite de courant : 25 us de freinage
      // IN1 pousse vers la gauche. Les deux à 1 : freiné. Les deux à 0 : roue libre.
      bool drive = awake && a != b, coast = !awake || (!a && !b);
      double volts = drive ? (b ? bus : -bus) : 0;
      step(DT, volts, coast);
      if (drive) taken += b ? amps : -amps;
      // Le pont ne mesure que le courant qui descend dans un transistor du bas.
      double seen = coast ? 0 : drive ? std::max(0.0, b ? amps : -amps) : std::fabs(amps);
      if (drive && seen * mesure.gainPont > 1.095) chop_ = 25e-6;
      double mv = coast ? 0 : std::max(0.0, (seen * mesure.gainPont + mesure.offsetPont) * 2200);
      filtered_ += (mv - filtered_) * DT / (10e-6 + DT);   // 1 kohm et 10 nF
      since_ += DT;
      if (since_ >= mesure.pas * 1e-6) { since_ = 0; ring_[next_++ % CURRENT_SAMPLES] = filtered_; }
    }
    if (steps) busAmps = std::max(0.0, taken / steps);
  }

  // Ce que lit l'ESP32 sur IO36, avec le vrai choix de plage du programme.
  uint16_t currentMv(double extraMv = 0) {
    auto range = [&](double floor, double top) {
      return [this, floor, top, extraMv] {
        double sum = 0;
        for (double v : ring_) {
          double x = (v + extraMv) * mesure.gainAdc + mesure.offsetAdc + noise() * mesure.bruit;
          if (x > 2450) x -= (x - 2450) * 0.3;    // l'ESP32 s'écrase en haut de sa plage
          sum += std::min(top, std::max(floor, x));   // et ne voit rien sous le plancher
        }
        return (uint16_t)(sum / CURRENT_SAMPLES);
      };
    };
    return readCurrentMv(range(78, 1350), range(142, 3100));
  }

 private:
  double phase_ = 0, chop_ = 0, filtered_ = 0, since_ = 0, ring_[CURRENT_SAMPLES] = {0};
  unsigned next_ = 0;
  uint32_t seed_ = 1;
  bool openRight_ = false, openLeft_ = false;

  double noise() {   // de -1 à 1, toujours la même suite d'un essai à l'autre
    seed_ = seed_ * 1103515245u + 12345u;
    return ((seed_ >> 16) % 2001) / 1000.0 - 1;
  }

  void step(double dt, double volts, bool coast) {
    const VerinType &t = type;
    const double r20 = 6 / t.bloque, free = t.vitesse / t.course;      // courses par seconde
    const double ke = (6 - t.vide * r20) / free, accel = r20 / (t.tau * ke);
    const double r = ohms(), drag = loadAmps(), back = t.jeu / t.course;
    if (cutAt >= 0 && std::fabs(position - cutAt) < 0.01) connected = false;
    if (limitSwitchDead) {
      openRight_ = openLeft_ = false;
    } else {
      if (position >= endRight) openRight_ = true; else if (position < endRight - back) openRight_ = false;
      if (position <= 0) openLeft_ = true; else if (position > back) openLeft_ = false;
    }
    if (!connected || coast) {
      amps = 0;
    } else {
      // Fin de course ouverte : le courant ne passe plus que par sa diode, dans l'autre sens.
      double drop = openRight_ ? -t.diode : openLeft_ ? t.diode : 0;
      if (openRight_ && amps > 0) amps = 0;
      if (openLeft_ && amps < 0) amps = 0;
      double next = amps + (volts - r * amps - ke * speed - drop) / t.henrys * dt;
      if (openRight_) next = std::min(0.0, next);
      if (openLeft_) next = std::max(0.0, next);
      amps = next;
    }
    if (speed == 0) {
      if (std::fabs(amps) > drag * t.collage) speed = std::copysign(accel * (std::fabs(amps) - drag) * dt, amps);
    } else {
      double before = speed;
      speed += accel * (amps - std::copysign(drag, speed)) * dt;
      if (before * speed < 0) speed = 0;
    }
    double was = position;
    position += speed * dt;
    if (stuckAt >= 0 && ((was <= stuckAt && position > stuckAt) || (was >= stuckAt && position < stuckAt))) { position = stuckAt; speed = 0; }
    double over = limitSwitchDead ? 0 : 0.7 / t.course;   // la vis dépasse un peu la fin de course
    if (position > 1 + over) { position = 1 + over; speed = 0; }
    if (position < -over) { position = -over; speed = 0; }
  }
};

// ---- Tous les vérins et toutes les cartes que l'on peut recevoir ----
struct Hasard {
  uint32_t s;
  explicit Hasard(uint32_t n) : s(n * 2654435761u + 12345u) { next(); next(); }
  uint32_t next() { s ^= s << 13; s ^= s >> 17; s ^= s << 5; return s; }
  double entre(double a, double b) { return a + (b - a) * (next() % 100001) / 100000.0; }
  bool pile() { return next() >> 31; }
};

struct Tirage { VerinType verin; MesureType mesure; double load, usbVolts, cellVolts; bool usb; UsbPort port; };

// Tirage à graine fixe. Bornes et raisons : docs/verin-simulation.md.
inline Tirage tirage(uint32_t n) {
  Hasard h(n);
  Tirage t;
  t.verin.bloque = h.entre(0.45, 1.6);
  t.verin.vide = t.verin.bloque * h.entre(0.04, 0.13);
  t.verin.vitesse = h.entre(22, 38);
  t.verin.force = h.entre(24, 56);
  t.verin.tau = h.entre(0.004, 0.030);
  t.verin.henrys = h.entre(0.0003, 0.002);
  bool cold = h.pile();
  t.verin.cuivre = cold ? h.entre(0.94, 1.0) : h.entre(1.0, 1.25);
  t.verin.graisse = cold ? h.entre(1.0, 2.0) : h.entre(0.8, 1.0);
  t.verin.collage = h.entre(1.1, 2.0);
  t.verin.diode = h.entre(0.4, 1.1);
  t.verin.jeu = h.entre(0.1, 0.6);
  t.mesure.gainPont = h.entre(0.95, 1.05);
  t.mesure.offsetPont = h.entre(-0.0075, 0.0075);
  t.mesure.gainAdc = h.entre(0.97, 1.03);
  t.mesure.offsetAdc = h.entre(-15, 15);
  t.mesure.bruit = h.entre(2, 10);
  t.mesure.pas = n % 5 ? h.entre(25, 90) : 50;
  t.load = h.entre(0, 8);
  t.usb = h.pile();
  t.usbVolts = h.entre(4.55, 5.1);
  t.cellVolts = h.entre(3.5, 4.2);
  t.port = (UsbPort)(1 + h.next() % 3);
  return t;
}
