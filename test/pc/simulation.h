// Une carte v1.0 simulée : vérin, accus, chargeur, USB. Remplace power_v1.cpp.
//
// Toute la carte vit sur la sortie du chargeur (le BUS). Sur USB, il y maintient 6,4 V,
// ou la tension des accus si elle est plus haute, tant que la prise donne assez de
// puissance. Au-delà, les accus complètent ; sans eux, le BUS s'effondre et la carte s'éteint.
//
// Le vérin et la mesure de courant ont leur modèle physique (verin.h). Accus et
// chargeur sont plus simples : ils servent à essayer la LOGIQUE. Rien n'est mesuré.
//
// À chaque pas, la carte simulée vérifie aussi ce qui ne doit jamais arriver
// (voir watch()). Une règle violée fait échouer l'essai en cours, même s'il ne la
// demande pas : la carte le dit elle-même en disparaissant. (Un essai qui provoque
// la violation exprès l'annonce avec `violationVoulue`.)
#pragma once
#include <cmath>
#include <memory>
#include <string>
#include "essai.h"
#include "../../src/power.h"
#include "verin.h"

class CarteSimulee : public PowerIo {
 public:
  // ---- Ce qu'un essai peut régler ----
  bool usb = false;
  UsbPort port = UsbPort::Strong;   // ce que la prise annonce, et donne vraiment
  Verin verin;                  // table, vérin et mesure de courant
  bool violationVoulue = false;
  double usbVolts = 4.8;
  double sysVolts = 6.4;        // BUS au repos sur USB sans accus : 6,2 à 6,6 V
  double boardWatts = 1.1;      // ESP32, Wi-Fi compris
  double soc[2] = {0.6, 0.6};   // charge de chaque accu, de 0 à 1 : bas, haut
  double cellR = 0.06;          // résistance interne de chaque accu
  double capacityAh = 2.6;
  bool packPresent = true, protectionCut = false;
  double gainPack = 1, gainCell = 1, gainBus = 1;   // erreurs des diviseurs de cette carte
  int ccMv = -1;                // force la lecture du courant annoncé ; -1 = selon la prise
  bool driverFault = false;
  double senseOffsetMv = 0;     // défaut de la mesure de courant
  bool hot = false;             // le chargeur suspend : température
  bool warm = false;            // au-dessus de 32 °C : 8,0 V au lieu de 8,4, et jamais « fini »
  bool supervisorTripped = false;   // U21 : un accu a dépassé 4,25 V, relâché sous 4,05 V
  int contact[2] = {-1, -1};    // contacts de position, gauche et droite : -1 = normal, 0 = toujours ouvert, 1 = toujours fermé
  bool en1Ignored = false, en2Ignored = false;   // blocage de charge en panne
  bool chargerDead = false;     // le chargeur ne démarre jamais
  bool neverFull = false;       // le chargeur ne s'arrête pas seul, et les accus ne montent pas

  // ---- Ce qui en résulte ----
  double chargeAmps = 0;
  BridgeCommand cmd;
  bool en1 = false, en2 = false;
  uint32_t now = 0;
  uint32_t pulsesOn = 0;        // nombre de fois où la charge a été autorisée
  std::string trouble;          // première règle violée
  double maxMeanVolts = 0, minBus = 99;
  double supplement = 0;        // ce que les accus ajoutent à la prise USB
  ~CarteSimulee() {
    if (violationVoulue) return;
    verifications()++;
    if (!trouble.empty()) { echecs()++; printf("- regle violee : %s\n", trouble.c_str()); }
  }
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
  bool pack() const { return packPresent && !protectionCut; }
  double packCurrent() const { return usb ? chargeAmps - supplement : -(verin.busAmps + 0.12); }   // + = charge
  double cell(int i) const { return ocv(soc[i]) + packCurrent() * cellR; }
  double packVolts() const { return cell(0) + cell(1); }
  // Limites d'entrée du chargeur, au plus bas de leur tolérance ; rendement 0,9.
  double usbWatts() const { return 0.9 * usbVolts * (port == UsbPort::Strong ? 2.25 : port == UsbPort::Medium ? 1.23 : 0.457); }
  double bus() const { return bus_; }
  // Le BUS après `s` secondes. 200 uF en tout : un manque de puissance se voit en une milliseconde.
  void supply(double s) {
    supplement = 0;
    if (!usb) { bus_ = pack() ? packVolts() : 0; return; }
    double open = pack() ? ocv(soc[0]) + ocv(soc[1]) : 0, rest = std::max(sysVolts, open + 0.05);
    double need = verin.busAmps * std::max(bus_, 5.0) + boardWatts, give = usbWatts();
    if (need <= give || collapsed) { bus_ = collapsed ? usbVolts : rest; return; }
    double fallen = std::sqrt(std::max(0.0, bus_ * bus_ - 2 * (need - give) * s / 200e-6));
    if (pack()) {
      supplement = (need - give) / open;
      bus_ = std::max(fallen, open - supplement * 2 * cellR - 0.03);
    } else {
      bus_ = fallen;
      if (bus_ < usbVolts + 0.25) collapsed = true;
    }
  }
  bool collapsed = false;       // le convertisseur du chargeur s'est arrêté : la vraie carte redémarre

  // Fait passer le temps.
  void advance(uint32_t ms) {
    // Au repos et arrêté, le vérin n'a rien à calculer.
    if (cmd.awake || !verin.still()) verin.run(ms / 1000.0, bus(), cmd.awake, cmd.in1, cmd.in2);
    else verin.busAmps = 0;
    supply(ms / 1000.0);
    minBus = std::min(minBus, bus_);
    charger(ms);
    double hours = ms / 3600000.0;
    if (pack()) for (double &s : soc) if (!(neverFull && chargeAmps > 0)) s += packCurrent() * hours / capacityAh;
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
    r.currentMv = verin.currentMv(senseOffsetMv);
    double low = pack() ? cell(0) : 0.2;
    double all = pack() ? packVolts() : usb ? 8.0 : 0;
    r.vbatMv = pin(all * 1000 * 220 / 1220 * gainPack + jitter / 10);
    r.cellMv = pin(low * 500 * gainCell);
    r.driverFault = driverFault || (cmd.awake && bus() < 4.35) || (cmd.awake && now - wokeAt < 1);
    r.busMv = pin(bus() * 1000 * 220 / 1220 * gainBus + jitter / 10);
    r.ccMv = ccMv >= 0 ? ccMv : !usb ? 78 : port == UsbPort::Strong ? 840 : port == UsbPort::Medium ? 460 : 205;
    r.onUsb = usb;
    r.posLeft = closed(0, verin.position < 0.015);
    r.posRight = closed(1, verin.position > 0.985);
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
    if (en1 && en2 && !(a && b)) cutAt = now;
    if (!a) done = false;       // couper IO17 remet le chargeur à zéro
    en1 = a;
    en2 = b;
    watch();
  }

 private:
  uint32_t noise = 1, wokeAt = 0, reviving = 0, cutAt = 0;
  double bus_ = 6.4;
  bool wasClosed[2] = {false, false};
  uint32_t touchedAt[2] = {0, 0};
  double meanVolts = 0;
  bool stat = false, done = false;

  static uint16_t pin(double mv) { return (uint16_t)(mv < 142 ? 142 : mv > 3100 ? 3100 : mv); }
  // Un contact mécanique : il rebondit 8 ms.
  bool closed(int i, bool at) {
    if (contact[i] >= 0) return contact[i];
    if (at != wasClosed[i]) { wasClosed[i] = at; touchedAt[i] = now; }
    return now - touchedAt[i] < 8 && touchedAt[i] ? (now % 3 == 0) != at : at;
  }
  double drive() const { return std::fabs(cmd.in1 - (double)cmd.in2) / 1000; }

  // BQ25886 : courant constant, puis tension constante, puis arrêt à un dixième.
  void charger(uint32_t ms) {
    bool a = en1 || en1Ignored, b = en2 || en2Ignored;
    if (pack() && std::max(cell(0), cell(1)) > 4.25) supervisorTripped = true;   // charge en cours comprise
    chargeAmps = 0;
    stat = false;
    if (supervisorTripped && std::max(ocv(soc[0]), ocv(soc[1])) < 4.05) supervisorTripped = false;
    if (!usb || !a || chargerDead) return;
    if (!b || hot) { stat = (now / 500) % 2; return; }   // suspendu : le témoin clignote à 1 Hz
    if (protectionCut) { reviving += ms; if (reviving > 500) protectionCut = false; stat = true; return; }
    if (!packPresent) { stat = (now / 500) % 2; return; }
    if (done || supervisorTripped) return;
    double open = ocv(soc[0]) + ocv(soc[1]);
    double most = std::min(1.0, std::max(0.05, (usbWatts() - boardWatts) / open));
    chargeAmps = std::min(most, std::max(0.0, ((warm ? 8.0 : 8.4) - open) / (2 * cellR + 0.05)));
    if (neverFull) chargeAmps = most;
    if (chargeAmps < std::min(0.1, most / 2) && !warm) { done = true; chargeAmps = 0; return; }
    stat = true;
  }

  // Ce qui ne doit jamais arriver, vérifié à chaque pas de chaque essai.
  void watch() {
    auto no = [&](const char *why) { if (trouble.empty()) trouble = std::string(why) + " (t = " + std::to_string(now) + " ms)"; };
    if (cmd.awake && en1) no("pont reveille et charge autorisee en meme temps");
    if (cmd.awake && cutAt && now - cutAt < 20) no("pont reveille moins de 20 ms apres la coupure de la charge");
    if (collapsed) no("trop de puissance demandee a la prise USB : la carte s'eteint");
    if (cmd.awake && cmd.in1 != cmd.in2 && cmd.in1 != 1000 && cmd.in2 != 1000) no("verin en roue libre pendant les temps morts");
    if (!cmd.awake && (cmd.in1 || cmd.in2)) no("entrees du pont actives pendant son sommeil");
    // Quelques instants pour réagir à un débranchement de l'USB.
    if (!usb) sinceUsb++; else sinceUsb = 0;
    if (!usb && (en1 || en2) && sinceUsb > 5) no("charge autorisee sans USB");
    if (meanVolts > maxMeanVolts) maxMeanVolts = meanVolts;
    if (cmd.awake && !pack() && bus() > 6.05 && drive() > 0.97) no("rapport cyclique de 100 % sur un BUS au-dessus de 6 V");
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

// Monte sur la carte un vérin et une chaîne de mesure tirés au hasard (verin.h).
inline void monte(Banc &b, const Tirage &t) {
  b.carte.usb = t.usb;
  b.carte.usbVolts = t.usbVolts;
  b.carte.port = t.port;
  b.carte.cells(t.cellVolts, t.cellVolts);
  b.carte.verin.type = t.verin;
  b.carte.verin.mesure = t.mesure;
  b.carte.verin.load = t.load;
}
// Part de la force du vérin nécessaire pour DÉCOLLER sous l'alimentation présente.
// Près de 1, il ne peut pas partir : ce n'est plus un faux blocage mais un vrai.
inline double decollage(const Banc &b) {
  uint16_t mv = b.power.status().limitMv;
  return b.carte.verin.effort((mv ? mv : 6000) / 1000.0) * b.carte.verin.type.collage;
}
