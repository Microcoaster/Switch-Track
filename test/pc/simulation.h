// Une carte v1.0 simulée : vérin, accus, chargeur, USB. Remplace power_v1.cpp.
//
// Modèle simple mais physique. Il sert à essayer la LOGIQUE et ses défauts ; il ne
// dit rien des vraies valeurs. Les constantes du vérin sont plausibles, PAS mesurées.
//
// À chaque pas, la carte simulée vérifie aussi ce qui ne doit jamais arriver
// (voir watch()). Chaque essai finit par CHECK(carte.sain()).
#pragma once
#include <cmath>
#include <string>
#include "../../src/power.h"

class CarteSimulee : public PowerIo {
 public:
  // ---- Ce qu'un essai peut régler ----
  bool usb = false;
  double position = 0;          // 0 = butée gauche, 1 = butée droite
  bool connected = true;        // vérin branché
  double stuckAt = -1;          // table coincée à cette position
  double cutAt = -1;            // un fil du vérin lâche à cette position
  bool limitSwitchDead = false; // la fin de course ne coupe pas : le vérin force en butée
  double load = 0.25;           // courant que demande le frottement, en ampères
  double usbVolts = 4.8;
  double soc[2] = {0.6, 0.6};   // charge de chaque accu, de 0 à 1 : bas, haut
  double cellR = 0.06;          // résistance interne de chaque accu
  double capacityAh = 2.6;
  bool packPresent = true, protectionCut = false;
  double gainPack = 1, gainCell = 1;   // erreurs des diviseurs de cette carte
  bool driverFault = false, efuseFault = false;
  double senseOffsetMv = 0;     // défaut de la mesure de courant
  bool hot = false;             // le chargeur suspend : température
  bool en1Ignored = false, en2Ignored = false;   // blocage de charge en panne
  bool chargerDead = false;     // le chargeur ne démarre jamais
  bool neverFull = false;       // le chargeur ne s'arrête pas seul, et les accus ne montent pas

  // ---- Ce qui en résulte ----
  double amps = 0, chargeAmps = 0;
  BridgeCommand cmd;
  bool en1 = false, en2 = false;
  uint32_t now = 0;
  uint32_t pulsesOn = 0;        // nombre de fois où la charge a été autorisée
  std::string trouble;          // première règle violée
  double maxMeanVolts = 0;
  bool sain() const { if (!trouble.empty()) printf("- regle violee : %s\n", trouble.c_str()); return trouble.empty(); }

  static double ocv(double s) {
    static const double X[] = {0, 0.03, 0.1, 0.2, 0.4, 0.6, 0.8, 0.9, 1.0}, Y[] = {2.5, 3.2, 3.5, 3.6, 3.72, 3.85, 4.02, 4.1, 4.2};
    if (s <= 0) return 2.5 + s;
    for (int i = 1; i < 9; i++) if (s <= X[i]) return Y[i - 1] + (Y[i] - Y[i - 1]) * (s - X[i - 1]) / (X[i] - X[i - 1]);
    return 4.2 + (s - 1) * 3;   // surcharge
  }
  static double socFor(double v) {
    double a = -1, b = 1.5;
    for (int i = 0; i < 60; i++) { double m = (a + b) / 2; (ocv(m) < v ? a : b) = m; }
    return a;
  }
  void cells(double low, double high) { soc[0] = socFor(low); soc[1] = socFor(high); }
  double packCurrent() const { return chargeAmps - (usb ? 0 : std::fabs(amps) * drive() + 0.12); }   // + = charge
  double cell(int i) const { return ocv(soc[i]) + packCurrent() * cellR; }
  double packVolts() const { return cell(0) + cell(1); }
  double bus() const { return usb ? usbVolts : packPresent && !protectionCut ? packVolts() : 0; }

  // Fait passer le temps.
  void advance(uint32_t ms) {
    for (int i = 0, n = cmd.awake || std::fabs(amps) > 0.001 ? (int)ms * 20 : 1; i < n; i++) motor(cmd.awake || std::fabs(amps) > 0.001 ? 0.00005 : ms / 1000.0);
    charger(ms);
    double hours = ms / 3600000.0;
    if (packPresent && !protectionCut) for (double &s : soc) if (!(neverFull && chargeAmps > 0)) s += packCurrent() * hours / capacityAh;
    now += ms;
    meanVolts += (bus() * drive() - meanVolts) * std::min(1.0, ms / 20.0);
    watch();
  }

  // ---- PowerIo ----
  PowerReadings read() override {
    PowerReadings r;
    // L'ESP32 ne sait pas lire sous 142 mV. Un petit bruit, toujours le même d'un essai à l'autre.
    noise = noise * 1103515245u + 12345u;
    double jitter = ((noise >> 16) % 21) - 10.0;
    r.currentMv = pin(std::fabs(amps) * 2200 * (cmd.awake ? 1 : 0) + senseOffsetMv + jitter);
    double low = packPresent && !protectionCut ? cell(0) : 0.2;
    double all = packPresent && !protectionCut ? packVolts() : usb ? 8.0 : 0;
    r.vbatMv = pin(all * 1000 * 220 / 1220 * gainPack);
    r.cellMv = pin(low * 500 * gainCell);
    r.driverFault = driverFault || (cmd.awake && bus() < 4.35) || (cmd.awake && now - wokeAt < 1);
    r.efuseFault = efuseFault;
    r.onUsb = usb;
    r.charging = stat;
    return r;
  }
  void bridge(const BridgeCommand &c) override {
    if (c.awake && !cmd.awake) wokeAt = now;
    cmd = c;
    watch();
  }
  void charge(bool a, bool b) override {
    if (a && b && !(en1 && en2)) pulsesOn++;
    if (!a) done = false;       // couper IO17 remet le chargeur à zéro
    en1 = a;
    en2 = b;
    watch();
  }

 private:
  uint32_t noise = 1, wokeAt = 0, reviving = 0;
  double speed = 0, meanVolts = 0;
  bool stat = false, done = false;

  static uint16_t pin(double mv) { return (uint16_t)(mv < 142 ? 142 : mv > 3100 ? 3100 : mv); }
  double drive() const { return std::fabs(cmd.in1 - (double)cmd.in2) / 1000; }

  // Moteur à courant continu : 4 ohms, 2 mH, inertie, frottement. IN1 pousse vers la gauche.
  void motor(double dt) {
    const double R = 4, L = 0.002, KE = 6.86, ACCEL = 14.6;
    double volts = cmd.awake ? bus() * ((double)cmd.in2 - cmd.in1) / 1000 : 0;
    if (cutAt >= 0 && std::fabs(position - cutAt) < 0.02) connected = false;
    // Fins de course : elles coupent vers la butée, et laissent repartir dans l'autre sens.
    bool end = !limitSwitchDead && ((position >= 1 && volts > 0) || (position <= 0 && volts < 0));
    if (!connected || end || !cmd.awake) amps = 0;
    else amps += (volts - R * amps - KE * speed) / L * dt;
    if (amps > 1.095) amps = 1.095;     // limite de courant de la carte
    if (amps < -1.095) amps = -1.095;
    double push = amps;
    if (std::fabs(speed) < 0.01 && std::fabs(push) < load) { speed = 0; }
    else speed += (push - (speed ? std::copysign(load, speed) : std::copysign(load, push))) * ACCEL * dt;
    if (!cmd.awake || end || !connected) speed *= 0.99;
    position += speed * dt;
    if (stuckAt >= 0 && ((speed > 0 && position >= stuckAt && position < stuckAt + 0.05) || (speed < 0 && position <= stuckAt && position > stuckAt - 0.05))) { position = stuckAt; speed = 0; }
    if (position > 1) { position = 1; speed = 0; }
    if (position < 0) { position = 0; speed = 0; }
  }

  // BQ25886 : courant constant, puis tension constante, puis arrêt à un dixième.
  void charger(uint32_t ms) {
    bool a = en1 || en1Ignored, b = en2 || en2Ignored;
    chargeAmps = 0;
    stat = false;
    if (!usb || !a || chargerDead) return;
    if (!b || hot) { stat = (now / 500) % 2; return; }   // suspendu : le témoin clignote à 1 Hz
    if (protectionCut) { reviving += ms; if (reviving > 500) protectionCut = false; stat = true; return; }
    if (!packPresent) { stat = (now / 500) % 2; return; }
    if (done) return;
    double open = ocv(soc[0]) + ocv(soc[1]);
    chargeAmps = std::min(1.0, std::max(0.0, (8.4 - open) / (2 * cellR + 0.05)));
    if (neverFull) chargeAmps = 1.0;
    if (chargeAmps < 0.1) { done = true; chargeAmps = 0; return; }
    stat = true;
  }

  // Ce qui ne doit jamais arriver, vérifié à chaque pas de chaque essai.
  void watch() {
    auto no = [&](const char *why) { if (trouble.empty()) trouble = std::string(why) + " (t = " + std::to_string(now) + " ms)"; };
    if (cmd.awake && en1 && en2) no("pont reveille et charge autorisee en meme temps");
    if (cmd.awake && cmd.in1 != cmd.in2 && cmd.in1 != 1000 && cmd.in2 != 1000) no("verin en roue libre pendant les temps morts");
    if (!cmd.awake && (cmd.in1 || cmd.in2)) no("entrees du pont actives pendant son sommeil");
    // Quelques instants pour réagir à un débranchement de l'USB.
    if (!usb) sinceUsb++; else sinceUsb = 0;
    if (!usb && (en1 || en2) && sinceUsb > 5) no("charge autorisee sans USB");
    if (meanVolts > maxMeanVolts) maxMeanVolts = meanVolts;
    if (meanVolts > 6.3) no("plus de 6 V en moyenne sur le verin");
  }
  int sinceUsb = 0;
};

// La carte et sa logique, comme la tâche « power » les fait tourner.
struct Banc {
  CarteSimulee carte;
  Power power;
  explicit Banc(bool usb = false, bool calibrated = true) {
    carte.usb = usb;
    Calibration c;
    c.done = calibrated;
    power.setCalibration(c);
  }
  void start(uint32_t chargedS = 0) { power.begin(carte, chargedS); started = true; }
  void run(uint32_t ms) {
    if (!started) start();
    for (uint32_t end = carte.now + ms; carte.now < end;) {
      uint32_t left = end - carte.now, dt = power.busy() ? 1 : left < 10 ? left : 10;
      carte.advance(dt);
      power.tick(carte.now);
    }
  }
  // Rend "ok", le nom du défaut, ou "refus: raison".
  std::string move(Side target, bool fromOtherEnd = false) {
    if (!started) run(1500);
    if (const char *why = power.refusal()) return std::string("refus: ") + why;
    if (!power.startMove(target, fromOtherEnd, carte.now)) return "refus";
    return finish();
  }
  std::string finish() {
    bool ok;
    for (int i = 0; i < 20000; i++) {
      run(1);
      if (power.takeFinished(ok)) return ok ? "ok" : actuatorFaultName(power.fault());
    }
    return "jamais fini";
  }
  std::string charge() const {
    PowerStatus s = power.status();
    std::string r = chargeStateName(s.charge);
    if (s.chargeReason != ChargeReason::None) r += std::string(":") + chargeReasonName(s.chargeReason);
    return r;
  }
  bool charging() const { return carte.en1 && carte.en2; }
  bool atRest() const { return !carte.cmd.awake && !carte.cmd.in1 && !carte.cmd.in2; }
  bool started = false;
};
