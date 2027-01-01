// Les accus : conversions, étalonnage, niveau, seuils bas, veille.
#include "../essai.h"
#include "../simulation.h"

static uint16_t v(double x) { return (uint16_t)(x * 1000 + 0.5); }
static bool near(int a, int b, int by) { return a > b ? a - b <= by : b - a <= by; }

ESSAI("les diviseurs de la carte : total x 5,545, accu du bas x 2") {
  Calibration c;
  CHECK(near(packFromPin(1515, c), 8401, 2));
  CHECK(cellFromPin(2100, c) == 4200);
}
ESSAI("deux accus differents : chacun est mesure") {
  Banc b;
  b.carte.cells(3.70, 3.95);
  b.run(1500);
  PowerStatus s = b.power.status();
  CHECK(near(s.lowerMv, 3700, 25));
  CHECK(near(s.upperMv, 3950, 40));
}
ESSAI("rien n'est annonce avant une vraie mesure au repos") {
  Banc b;
  b.run(1000);
  CHECK(b.power.status().level == BatteryLevel::Unknown);
  CHECK(b.power.status().percent == -1);
  CHECK_TEXTE(b.power.refusal(), "busy");
  b.run(500);
  CHECK(b.power.status().level == BatteryLevel::Normal);
  CHECK(b.power.refusal() == nullptr);
}
ESSAI("la mesure prise pendant un mouvement ne compte pas") {
  Banc b;
  b.carte.cells(3.75, 3.75);
  b.carte.cellR = 0.8;       // forte chute sous l'effort
  b.carte.verin.load = 0.5;
  b.run(1500);
  uint16_t before = b.power.status().packMv;
  b.power.startMove(Side::Right, true, b.carte.now);
  b.run(700);
  CHECK(b.power.status().packMv == before);
  CHECK(b.power.status().level == BatteryLevel::Normal);
}
ESSAI("niveaux : normal, avertissement sous 7,2 V, plus de mouvement sous 7,0 V") {
  struct { double cell; const char *level; const char *move; } cas[] = {
      {3.90, "ok", "ok"}, {3.65, "ok", "ok"}, {3.57, "low", "ok"}, {3.47, "too_low", "refus: battery_low"}, {3.10, "critical", "refus: battery_low"}};
  for (auto &c : cas) {
    Banc b;
    b.carte.cells(c.cell, c.cell);
    b.run(1500);
    CHECK_TEXTE(batteryLevelName(b.power.status().level), c.level);
    CHECK_TEXTE(b.move(Side::Right, true), c.move);
    CHECK(b.carte.sain());
  }
}
ESSAI("accus trop bas et USB branche : comme sans accus, d'apres la prise") {
  struct { UsbPort port; const char *want; uint16_t limit; } cas[] = {
      {UsbPort::Strong, "ok", 5000}, {UsbPort::Medium, "ok", 4000}, {UsbPort::Weak, "refus: source_weak", 0}};
  for (auto &c : cas) {
    Banc b(true);
    b.carte.port = c.port;
    b.carte.cells(3.3, 3.3);
    b.run(2000);
    CHECK_TEXTE(b.move(Side::Right, true), c.want);
    CHECK(b.power.status().limitMv == c.limit);
    CHECK(!b.power.status().usableBattery);
    CHECK(b.carte.sain());
  }
}
ESSAI("le niveau des accus se mesure aussi sur USB") {
  Banc b(true);
  b.carte.cells(3.57, 3.57);
  b.run(1500);
  CHECK_TEXTE(batteryLevelName(b.power.status().level), "low");
  CHECK(b.power.status().usableBattery);
}
ESSAI("accus retires sur USB : comptes tout de suite, sans attendre la mesure suivante") {
  Banc b(true);
  b.run(15000);
  CHECK(b.power.status().limitMv == 6000);
  b.carte.packPresent = false;
  b.run(400);
  CHECK(b.power.status().limitMv == 5000);
}
ESSAI("sans USB, le BUS et les accus doivent concorder : sinon pas de charge") {
  for (double gain : {0.93, 1.07}) {
    Banc b;
    b.carte.cells(3.9, 3.9);
    b.carte.gainBus = gain;
    b.run(4000);
    CHECK(!b.power.status().mismatch);
    b.run(3000);
    CHECK(b.power.status().mismatch);
    // Avec des accus, la table bouge encore : la tension est choisie d'apres la plus haute supposition.
    CHECK_TEXTE(b.move(Side::Right, true), "ok");
    CHECK(b.carte.maxMeanVolts < 6.05);
    b.carte.usb = true;
    b.run(20000);
    CHECK_TEXTE(b.charge(), "blocked:measure_mismatch");
    CHECK(b.carte.pulsesOn == 0);
    b.carte.gainBus = 1;
    b.carte.usb = false;
    b.run(7000);
    CHECK(!b.power.status().mismatch);
  }
}
ESSAI("mesures justes : aucun desaccord, meme pendant et apres des mouvements") {
  Banc b;
  b.carte.gainBus = 1.03;
  for (int i = 0; i < 6; i++) { CHECK_TEXTE(b.move(i % 2 ? Side::Left : Side::Right, true), "ok"); b.run(7000); CHECK(!b.power.status().mismatch); }
}
ESSAI("un seul accu faible suffit a refuser le mouvement") {
  Banc b;
  b.carte.cells(4.0, 3.3);
  CHECK_TEXTE(b.move(Side::Right, true), "refus: battery_low");
}
ESSAI("autour d'un seuil, le niveau ne bat pas") {
  Battery b;
  int changes = 0;
  BatteryLevel last = BatteryLevel::Unknown;
  for (uint32_t t = 0; t < 60000; t += 10) {
    uint16_t pack = (t / 2000) % 2 ? 6980 : 7020;
    b.sample(t, (uint16_t)(pack * 220 / 1220), pack / 4, true, false);
    if (b.level() != last) { changes++; last = b.level(); }
  }
  CHECK(changes <= 2);
}
ESSAI("mise en veille : seulement apres trente secondes, et jamais sur USB") {
  Banc b;
  b.carte.cells(3.10, 3.10);
  b.run(20000);
  CHECK(!b.power.status().sleepNow);
  b.run(15000);
  CHECK(b.power.status().sleepNow);
  Banc u(true);
  u.carte.cells(3.10, 3.10);
  u.run(60000);
  CHECK(!u.power.status().sleepNow);
}
ESSAI("la veille arrive avant la coupure de la protection des accus (2,9 V)") {
  CHECK(Cells::SLEEP_CELL_MV > 2900 + 200);
}
ESSAI("etalonnage au multimetre : les vraies tensions sont retrouvees") {
  Banc b(false, false);
  b.carte.gainPack = 1.025;
  b.carte.gainCell = 0.985;
  b.carte.cells(3.80, 3.90);
  b.run(1500);
  CHECK(!near(b.power.status().upperMv, 3900, 60));   // fausse avant
  CHECK(!b.power.status().calibrated);
  Calibration c;
  CHECK(b.power.calibrate(v(b.carte.packVolts()), v(b.carte.cell(0)), c) == nullptr);
  b.run(1500);
  CHECK(b.power.status().calibrated);
  CHECK(near(b.power.status().lowerMv, 3800, 20));
  CHECK(near(b.power.status().upperMv, 3900, 30));
}
ESSAI("etalonnage refait : il ne s'ajoute pas au precedent") {
  Banc b;
  b.carte.gainPack = 1.03;
  Calibration c;
  for (int i = 0; i < 3; i++) {
    b.run(1500);
    CHECK(b.power.calibrate(v(b.carte.packVolts()), v(b.carte.cell(0)), c) == nullptr);
  }
  CHECK(near(c.pack, 971, 4));
}
ESSAI("etalonnage refuse : valeurs absurdes, sans accus, ou mesure pas au repos") {
  Banc b;
  Calibration c;
  b.run(500);
  CHECK_TEXTE(b.power.calibrate(7700, 3850, c), "busy");
  b.run(1000);
  CHECK_TEXTE(b.power.calibrate(3850, 7700, c), "bad_request");    // inverses
  CHECK_TEXTE(b.power.calibrate(6000, 3000, c), "bad_request");    // trop loin de la mesure
  CHECK_TEXTE(b.power.calibrate(0, 0, c), "bad_request");
  Banc e(true);
  e.carte.packPresent = false;
  e.run(1500);
  CHECK_TEXTE(e.power.calibrate(7700, 3850, c), "no_battery");
}
ESSAI("accus presque pleins mais ecartes de plus de 0,3 V : signale") {
  Banc b;
  b.carte.cells(4.15, 3.75);
  b.run(1500);
  CHECK(b.power.status().unbalanced);
  Banc c;
  c.carte.cells(4.15, 4.05);
  c.run(1500);
  CHECK(!c.power.status().unbalanced);
}
ESSAI("niveau en pour cent : croissant, borne, d'apres l'accu le plus faible") {
  int last = -1;
  for (double x = 3.0; x <= 4.2; x += 0.02) {
    Banc b;
    b.carte.cells(x, 4.2);
    b.run(1500);
    int p = b.power.status().percent;
    CHECK(p >= last - 1 && p >= 0 && p <= 100);
    last = p;
  }
  CHECK(last >= 98);
}
