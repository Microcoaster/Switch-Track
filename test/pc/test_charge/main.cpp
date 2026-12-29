// La charge : elle part seule, s'arrête à temps, et se bloque au moindre doute.
#include "../essai.h"
#include "../simulation.h"

// Laisse le temps de la mesure et de l'essai des blocages.
static std::unique_ptr<Banc> branche(double low, double high, bool calibrated = true) {
  auto b = std::make_unique<Banc>(true, calibrated);
  b->carte.cells(low, high);
  b->run(12000);
  return b;
}

ESSAI("USB branche, accus a moitie : la charge part toute seule") {
  auto b = branche(3.8, 3.8);
  CHECK_TEXTE(b->charge(), "charging");
  CHECK(b->charging());
  CHECK(b->carte.chargeAmps > 0.5);
  CHECK(b->carte.sain());
}
ESSAI("sans USB, les deux autorisations restent a 0") {
  Banc b;
  for (int i = 0; i < 100; i++) { b.run(100); CHECK(!b.carte.en1 && !b.carte.en2); }
  CHECK_TEXTE(b.charge(), "off");
}
ESSAI("USB debranche pendant la charge : tout a 0 au tour suivant") {
  auto b = branche(3.8, 3.8);
  b->carte.usb = false;
  b->run(10);
  CHECK(!b->carte.en1 && !b->carte.en2);
  CHECK_TEXTE(b->charge(), "off");
}
ESSAI("une charge complete : aucun accu ne depasse 4,20 V au repos, puis arret") {
  auto b = branche(3.6, 3.6);
  double top = 0;
  for (int i = 0; i < 9 * 360 && b->charge() != "full"; i++) {
    b->run(10000);
    top = std::max(top, std::max(CarteSimulee::ocv(b->carte.soc[0]), CarteSimulee::ocv(b->carte.soc[1])));
  }
  CHECK_TEXTE(b->charge(), "full");
  CHECK(!b->charging());
  CHECK(top <= 4.215);
  CHECK(top >= 4.10);
  CHECK(b->carte.sain());
}
ESSAI("accus desequilibres : c'est le plus plein qui arrete la charge") {
  auto b = branche(4.05, 3.75);
  double top = 0;
  for (int i = 0; i < 9 * 360 && b->charge() != "full"; i++) { b->run(10000); top = std::max(top, CarteSimulee::ocv(b->carte.soc[0])); }
  CHECK_TEXTE(b->charge(), "full");
  CHECK(top <= 4.22);
  CHECK(b->carte.sain());
}
ESSAI("deja pleins (4,17 V) : pas de charge") {
  auto b = branche(4.17, 4.17);
  CHECK_TEXTE(b->charge(), "full");
  CHECK(b->carte.pulsesOn == 0);
}
ESSAI("apres une charge, reprise sous 4,15 V, mais pas avant dix minutes") {
  auto b = branche(4.17, 4.17);
  b->carte.cells(4.05, 4.05);
  b->run(500000);
  CHECK_TEXTE(b->charge(), "full");
  b->run(130000);
  CHECK_TEXTE(b->charge(), "charging");
}
ESSAI("la charge s'arrete pour mesurer, et repart") {
  auto b = branche(3.8, 3.8);
  uint32_t pauses = 0;
  bool was = true;
  for (int i = 0; i < 3000; i++) { b->run(100); if (was && !b->carte.en2) { pauses++; CHECK(b->carte.en1); } was = b->carte.en2; }
  CHECK(pauses >= 4 && pauses <= 6);
  CHECK(b->charging() || b->carte.en1);
}
ESSAI("jamais de charge pendant un mouvement ; elle reprend apres") {
  auto b = branche(3.8, 3.8);
  CHECK(b->charging());
  CHECK_TEXTE(b->move(Side::Right, true), "ok");
  CHECK(!b->charging());
  CHECK(b->carte.en1);                 // la minuterie du chargeur continue
  b->run(3000);
  CHECK(b->charging());
  CHECK(b->carte.sain());
}
ESSAI("la charge est coupee des l'ordre, avant le reveil du pont") {
  auto b = branche(3.8, 3.8);
  b->power.startMove(Side::Right, true, b->carte.now);
  CHECK(!b->charging());
  CHECK(b->atRest());
  CHECK_TEXTE(b->finish(), "ok");
  CHECK(b->carte.sain());
}
ESSAI("un mouvement pendant l'essai des blocages : l'essai recommence") {
  Banc b(true);
  b.carte.cells(3.8, 3.8);
  b.run(4500);
  CHECK_TEXTE(b.charge(), "testing");
  CHECK_TEXTE(b.move(Side::Right, true), "ok");
  b.run(9000);
  CHECK_TEXTE(b.charge(), "charging");
  CHECK(b.carte.sain());
}
ESSAI("carte jamais etalonnee : pas de charge") {
  auto b = branche(3.8, 3.8, false);
  CHECK_TEXTE(b->charge(), "blocked:not_calibrated");
  CHECK(b->carte.pulsesOn == 0);
  Calibration c;
  CHECK(b->power.calibrate((uint16_t)(b->carte.packVolts() * 1000), (uint16_t)(b->carte.cell(0) * 1000), c) == nullptr);
  b->run(10000);
  CHECK_TEXTE(b->charge(), "charging");
}
ESSAI("un accu sous 3,00 V : pas de charge") {
  for (int which : {0, 1}) {
    auto b = which ? branche(3.6, 2.9) : branche(2.9, 3.6);
    CHECK_TEXTE(b->charge(), "blocked:cell_low");
    b->run(60000);
    CHECK(b->carte.pulsesOn == 0);
  }
}
ESSAI("un accu abime (2,3 V) : pas de charge") {
  auto b = branche(3.6, 2.3);
  CHECK_TEXTE(b->charge(), "blocked:cell_bad");
  CHECK(b->carte.pulsesOn == 0);
}
ESSAI("pas d'accus : pas de charge") {
  Banc b(true);
  b.carte.packPresent = false;
  b.run(60000);
  CHECK_TEXTE(b.charge(), "blocked:no_battery");
  CHECK(b.carte.pulsesOn == 0);
}
ESSAI("protection coupee : reveil seulement sur ordre, deux secondes, une fois par branchement") {
  Banc b(true);
  b.carte.cells(3.4, 3.4);
  b.carte.protectionCut = true;
  b.run(60000);
  CHECK(b.carte.pulsesOn == 0);
  CHECK(b.power.wakeBattery() == nullptr);
  uint32_t on = 0;
  for (int i = 0; i < 400; i++) { b.run(10); on += b.charging() ? 10 : 0; }
  CHECK(on >= 1900 && on <= 2100);
  CHECK(!b.carte.protectionCut);
  b.run(12000);
  CHECK_TEXTE(b.charge(), "charging");
  CHECK_TEXTE(b.power.wakeBattery(), "not_needed");
}
ESSAI("reveil sans succes : refuse la seconde fois, jusqu'au prochain branchement") {
  Banc b(true);
  b.carte.packPresent = false;
  b.run(5000);
  CHECK(b.power.wakeBattery() == nullptr);
  b.run(6000);
  CHECK_TEXTE(b.power.wakeBattery(), "already_tried");
  b.carte.usb = false; b.carte.packPresent = true; b.run(100);
  b.carte.packPresent = false; b.carte.usb = true; b.run(5000);
  CHECK(b.power.wakeBattery() == nullptr);
}
ESSAI("un blocage de charge en panne est detecte avant la premiere charge") {
  for (int which : {1, 2}) {
    Banc b(true);
    b.carte.cells(3.8, 3.8);
    (which == 1 ? b.carte.en1Ignored : b.carte.en2Ignored) = true;
    b.run(15000);
    CHECK_TEXTE(b.charge(), "fault:interlock");
    CHECK(!b.carte.en1 && !b.carte.en2);
    CHECK(b.carte.pulsesOn == 0);
    b.run(600000);
    CHECK_TEXTE(b.charge(), "fault:interlock");   // garde
  }
}
ESSAI("le chargeur suspend (temperature) : arret, nouvel essai cinq minutes plus tard") {
  auto b = branche(3.8, 3.8);
  b->carte.hot = true;
  b->run(12000);
  CHECK_TEXTE(b->charge(), "waiting:suspended");
  CHECK(!b->carte.en1 && !b->carte.en2);
  b->carte.hot = false;
  b->run(320000);
  CHECK_TEXTE(b->charge(), "charging");
}
ESSAI("le chargeur reste muet : signale, pas d'insistance") {
  Banc b(true);
  b.carte.cells(3.8, 3.8);
  b.carte.chargerDead = true;
  b.run(20000);
  CHECK_TEXTE(b.charge(), "waiting:not_charging");
  uint32_t before = b.carte.pulsesOn;
  b.run(600000);
  CHECK(b.carte.pulsesOn - before <= 2);
}
ESSAI("douze heures au plus, pauses et mouvements compris") {
  auto b = branche(3.8, 3.8);
  b->carte.neverFull = true;
  uint32_t start = b->carte.now;
  for (int i = 0; i < 13 * 60 && b->charge() != "fault:timeout"; i++) {
    b->run(60000);
    if (i % 30 == 0) b->move(b->carte.verin.position > 0.5 ? Side::Left : Side::Right, true);
  }
  CHECK_TEXTE(b->charge(), "fault:timeout");
  double hours = (b->carte.now - start) / 3600000.0;
  CHECK(hours > 11.8 && hours < 12.1);
  b->run(3600000);
  CHECK(!b->carte.en1 && !b->carte.en2);
  CHECK(b->carte.sain());
}
ESSAI("un redemarrage du programme ne remet pas les douze heures a zero") {
  Banc b(true);
  b.carte.cells(3.8, 3.8);
  b.carte.neverFull = true;
  b.start(12 * 3600 - 300);
  b.run(200000);
  CHECK_TEXTE(b.charge(), "charging");
  b.run(200000);
  CHECK_TEXTE(b.charge(), "fault:timeout");
}
ESSAI("tension qui monte trop vite pendant la charge : pause immediate") {
  auto b = branche(3.9, 3.9);
  b->carte.cells(4.29, 3.9);
  b->run(1500);
  CHECK(!b->charging());
  b->run(3000);
  CHECK_TEXTE(b->charge(), "full");
}
ESSAI("arret d'urgence : charge coupee aussitot, reprise seulement apres rearmement") {
  auto b = branche(3.8, 3.8);
  b->power.setStopped(true, b->carte.now);
  CHECK(!b->carte.en1 && !b->carte.en2);
  b->run(60000);
  CHECK_TEXTE(b->charge(), "blocked:stopped");
  CHECK(!b->carte.en1 && !b->carte.en2);
  b->power.setStopped(false, b->carte.now);
  b->run(12000);
  CHECK_TEXTE(b->charge(), "charging");
}
ESSAI("mise a jour en cours : pas de charge, pas de mouvement") {
  auto b = branche(3.8, 3.8);
  b->power.setUpdating(true);
  b->run(20);
  CHECK(!b->carte.en1 && !b->carte.en2);
  CHECK_TEXTE(b->move(Side::Right), "refus: updating");
  b->power.setUpdating(false);
  b->run(12000);
  CHECK_TEXTE(b->charge(), "charging");
}
ESSAI("fusible electronique en defaut : pas de charge") {
  auto b = branche(3.8, 3.8);
  b->carte.efuseFault = true;
  b->run(50);
  CHECK(!b->carte.en1 && !b->carte.en2);
  CHECK_TEXTE(b->charge(), "blocked:efuse");
  b->carte.efuseFault = false;
  b->run(12000);
  CHECK_TEXTE(b->charge(), "charging");
}
ESSAI("cable USB qui bouge : rien ne part avant deux secondes de calme") {
  Banc b(true);
  b.carte.cells(3.8, 3.8);
  for (int i = 0; i < 40; i++) { b.carte.usb = i % 2 == 0; b.run(700); CHECK(!b.carte.en1 && !b.carte.en2); }
  CHECK(b.carte.pulsesOn == 0);
}
ESSAI("cable debranche un instant : les douze heures ne repartent pas de zero") {
  Banc b(true);
  b.carte.cells(3.8, 3.8);
  b.carte.neverFull = true;
  b.start(12 * 3600 - 300);
  b.run(100000);
  CHECK_TEXTE(b.charge(), "charging");
  b.carte.usb = false; b.run(30000);
  CHECK_TEXTE(b.charge(), "off");
  b.carte.usb = true; b.run(400000);
  CHECK_TEXTE(b.charge(), "fault:timeout");
  b.carte.usb = false; b.run(700000);     // dix minutes sur accus : une nouvelle charge
  b.carte.usb = true; b.run(15000);
  CHECK_TEXTE(b.charge(), "charging");
  CHECK(b.power.chargedS() < 60);
}
ESSAI("un blocage qui lache apres l'essai : vu par le temoin, accus pleins ou non") {
  for (int which : {0, 1}) {
    auto b = branche(which ? 4.17 : 3.8, which ? 4.17 : 3.8);
    CHECK_TEXTE(b->charge(), which ? "full" : "charging");
    if (!which) { b->power.setStopped(true, b->carte.now); b->run(2000); CHECK_TEXTE(b->charge(), "blocked:stopped"); }
    b->carte.cells(3.9, 3.9);               // le chargeur aurait de quoi charger
    b->carte.en1Ignored = b->carte.en2Ignored = true;
    b->run(4000);
    CHECK_TEXTE(b->charge(), "fault:interlock");
    CHECK(!b->carte.en1 && !b->carte.en2);
  }
}
