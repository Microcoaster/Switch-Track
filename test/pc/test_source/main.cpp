// D'où vient le courant, et ce que le vérin peut en prendre : la table source -> tension,
// les refus, le délestage, et une prise USB qui ne suit pas.
#include "../essai.h"
#include "../simulation.h"

static const UsbPort PRISES[] = {UsbPort::None, UsbPort::Weak, UsbPort::Medium, UsbPort::Strong};

// ---- Lecture du courant annoncé ----
static UsbPort lu(uint16_t mv, uint32_t ms = 3000, PortMeter *garde = nullptr) {
  PortMeter p, &m = garde ? *garde : p;
  static uint32_t t = 0;
  for (uint32_t i = 0; i < ms; i += 10) m.sample(t += 10, true, mv);
  return m.port();
}
ESSAI("CC_SENSE : chaque prise a sa classe, dans toute la plage du circuit") {
  for (uint16_t mv : {0, 78, 205, 300, 339, 355}) CHECK(lu(mv) == UsbPort::Weak);
  for (uint16_t mv : {375, 460, 600, 622, 640}) CHECK(lu(mv) == UsbPort::Medium);
  for (uint16_t mv : {665, 700, 840, 1000, 1100}) CHECK(lu(mv) == UsbPort::Strong);
}
ESSAI("CC_SENSE : une lecture impossible vaut la prise la plus faible") {
  for (uint16_t mv : {1200, 1250, 2000, 3300, 65535}) CHECK(lu(mv) == UsbPort::Weak);
}
ESSAI("CC_SENSE : autour d'un seuil, la classe ne bat pas") {
  PortMeter m;
  lu(840, 3000, &m);
  int changes = 0;
  UsbPort last = m.port();
  for (int i = 0; i < 400; i++) { UsbPort p = lu(i % 2 ? 646 : 656, 50, &m); if (p != last) { changes++; last = p; } }
  CHECK(changes <= 1);
}
ESSAI("CC_SENSE : la classe n'est sure qu'une seconde apres le branchement, et part du bas") {
  PortMeter m;
  uint32_t t = 5000;
  m.sample(t, false, 78);
  CHECK(m.port() == UsbPort::None && !m.settled());
  m.sample(t += 10, true, 840);
  CHECK(m.port() == UsbPort::Weak && !m.settled());
  for (int i = 0; i < 110; i++) m.sample(t += 10, true, 840);
  CHECK(m.port() == UsbPort::Strong && m.settled());
  m.sample(t += 10, false, 840);
  CHECK(m.port() == UsbPort::None && !m.settled());
}

// ---- La table, ses douze cas : accus bons / trop bas / absents, par quatre sources ----
ESSAI("table source -> tension, part du temps et refus : les douze cas") {
  struct { int accus; uint16_t limite[4]; const char *refus[4]; } cas[] = {
      // sans USB, 0,5 A, 1,5 A, 3 A
      {2, {6000, 6000, 6000, 6000}, {"", "", "", ""}},
      {1, {0, 0, 4000, 5000}, {"battery_low", "source_weak", "", ""}},
      {0, {0, 0, 4000, 5000}, {"battery_fault", "source_weak", "", ""}}};
  for (auto &c : cas) for (int i = 0; i < 4; i++) {
    Banc b(PRISES[i] != UsbPort::None);
    b.carte.port = PRISES[i];
    if (c.accus == 2) b.carte.cells(3.9, 3.9);
    if (c.accus == 1) b.carte.cells(3.45, 3.45);
    // La carte ne peut pas tourner sans rien : sans USB ni accus, c'est leur mesure qui est en panne.
    if (c.accus == 0) { if (i) b.carte.packPresent = false; else b.carte.gainCell = 0.05; }
    b.run(2500);
    CHECK(b.power.status().limitMv == c.limite[i]);
    CHECK_TEXTE(b.power.refusal() ? b.power.refusal() : "", c.refus[i]);
    CHECK(b.power.status().sourceWeak == (i && !c.limite[i]));
    std::string got = b.move(Side::Right, true);
    CHECK_TEXTE(got, *c.refus[i] ? std::string("refus: ") + c.refus[i] : "ok");
    if (got == "ok") {
      const MoveReport &r = b.power.report();
      double bus = c.accus == 2 ? (i ? 7.85 : 7.79) : c.accus == 1 ? 6.95 : 6.4;
      CHECK(r.limitMv == c.limite[i] && r.port == PRISES[i]);
      CHECK(std::fabs(r.duty - c.limite[i] / bus) < 15);
      CHECK(r.duty < 1000 && !r.shed && !r.sourceChanged);
      CHECK(b.carte.maxMeanVolts * 1000 < c.limite[i] + 150);
    }
    CHECK(b.carte.sain());
  }
}
ESSAI("les noms publies") {
  PowerStatus s;
  CHECK_TEXTE(sourceName(s), "battery");
  s.onUsb = true;
  const char *noms[] = {"usb_weak", "usb_weak", "usb_medium", "usb_strong"};
  for (int i = 0; i < 4; i++) { s.port = PRISES[i]; CHECK_TEXTE(sourceName(s), noms[i]); }
}
ESSAI("juste apres le branchement, sans accus : on attend de connaitre la prise") {
  Banc b(true);
  b.carte.packPresent = false;
  b.run(300);
  CHECK_TEXTE(b.power.refusal(), "busy");
  b.run(1500);
  CHECK(b.power.refusal() == nullptr);
}

// ---- La prise ne doit jamais s'effondrer ----
ESSAI("sans accus, verin bloque ou non, toute la famille : la carte ne s'eteint jamais") {
  int faits = 0, forces = 0;
  double plusBas = 99;
  for (UsbPort p : {UsbPort::Medium, UsbPort::Strong}) for (int bloque : {0, 1}) for (uint32_t n = 1; n <= 120; n++) {
    Banc b;
    Tirage t = tirage(2000 + n);
    t.usb = true;
    t.usbVolts = std::max(t.usbVolts, 4.75);   // ce que la specification demande de tenir
    t.port = p;
    monte(b, t);
    b.carte.packPresent = false;
    b.carte.sysVolts = 6.2;
    if (bloque) b.carte.verin.stuckAt = 0.0001;
    b.run(2500);
    double d = decollage(b);
    std::string got = b.move(Side::Right, true);
    CHECK(!b.carte.collapsed && !b.power.report().shed);
    CHECK(b.carte.minBus > b.carte.usbVolts + 0.25);
    plusBas = std::min(plusBas, b.carte.minBus - b.carte.usbVolts);
    if (d > 0.7) { forces++; continue; }
    faits++;
    CHECK_TEXTE(got, bloque ? "stalled" : "ok");
  }
  printf("  (%d mouvements, plus %d hors domaine ; BUS toujours %.2f V au-dessus de l'USB)\n", faits, forces, plusBas);
  CHECK(faits > 300);
}
ESSAI("pourquoi ces limites : 6 V sans accus sur une prise de 1,5 A eteindrait la carte") {
  CarteSimulee c;
  c.violationVoulue = true;
  c.usb = true;
  c.port = UsbPort::Medium;
  c.packPresent = false;
  c.verin.type.bloque = 1.6;
  c.verin.stuckAt = 0.0001;
  c.bridge(bridgeDrive(false, dutyLimit(6400, 6000)));
  for (int i = 0; i < 200; i++) c.advance(1);
  CHECK(c.collapsed);
}

// ---- En secours ----
static std::unique_ptr<Banc> enRoute(UsbPort p) {
  auto b = std::make_unique<Banc>(true);
  b->carte.port = p;
  b->carte.packPresent = false;
  b->run(2500);
  b->power.startMove(Side::Right, true, b->carte.now);
  b->run(500);
  CHECK(!b->atRest());
  return b;
}
static int part(const Banc &b) { return std::abs(b.carte.cmd.in1 - b.carte.cmd.in2); }
ESSAI("delestage : BUS 0,25 V trop bas pendant 3 ms, la commande baisse de 30 % et ne remonte pas") {
  auto b = enRoute(UsbPort::Strong);
  int before = part(*b);
  b->carte.sysVolts = 6.05;
  b->run(2);
  CHECK(part(*b) == before);
  b->run(5);
  CHECK(std::abs(part(*b) - before * 70 / 100) <= 1);
  b->carte.sysVolts = 6.4;
  b->run(50);
  CHECK(std::abs(part(*b) - before * 70 / 100) <= 1);
  CHECK_TEXTE(b->finish(), "ok");
  CHECK(b->power.report().shed);
  CHECK(b->power.report().busMinMv < 6100);
}
ESSAI("BUS 0,45 V trop bas : arret aussitot, defaut supply_low") {
  auto b = enRoute(UsbPort::Strong);
  b->carte.sysVolts = 5.85;
  b->run(4);
  CHECK(b->atRest());
  CHECK_TEXTE(b->finish(), "supply_low");
}
ESSAI("une seule lecture basse du BUS est ignoree") {
  auto b = enRoute(UsbPort::Strong);
  double g = b->carte.gainBus;
  b->carte.gainBus = 0.5; b->run(1); b->carte.gainBus = g;
  CHECK_TEXTE(b->finish(), "ok");
  CHECK(!b->power.report().shed);
}
ESSAI("la prise annonce moins en cours de route, sans accus : arret") {
  auto b = enRoute(UsbPort::Strong);
  b->carte.ccMv = 460;            // le courant annonce baisse
  b->run(400);
  CHECK(b->atRest());
  CHECK_TEXTE(b->finish(), "supply_low");
  CHECK(b->power.report().sourceChanged);
}
ESSAI("la prise annonce moins en cours de route, accus bons : la table finit sa course") {
  Banc b(true);
  b.run(2500);
  b.power.startMove(Side::Right, true, b.carte.now);
  b.run(300);
  b.carte.port = UsbPort::Weak;
  CHECK_TEXTE(b.finish(), "ok");
  CHECK(b.power.report().sourceChanged);
  CHECK(b.carte.sain());
}
ESSAI("mesure du BUS fausse : refus sans accus, prudence avec") {
  for (double gain : {0.8, 1.45}) {
    Banc s(true);
    s.carte.packPresent = false;
    s.carte.gainBus = gain;
    s.run(2500);
    CHECK_TEXTE(s.move(Side::Right, true), "refus: supply_low");
    Banc a(true);
    a.carte.gainBus = gain == 1.45 ? 1.45 : 0.5;
    a.run(2500);
    CHECK_TEXTE(a.move(Side::Right, true), "ok");
    CHECK(a.power.report().duty == 705);        // 6 V sur 8,5 V supposes
    CHECK(a.carte.maxMeanVolts < 6);
  }
}
ESSAI("le pont attend 20 ms apres la coupure de la charge") {
  Banc b(true);
  b.carte.cells(3.8, 3.8);
  b.run(12000);
  CHECK(b.charging());
  uint32_t t = b.carte.now;
  b.power.startMove(Side::Right, true, t);
  while (!b.carte.cmd.awake && b.carte.now - t < 1000) b.run(1);
  CHECK(b.carte.now - t >= 20 && b.carte.now - t <= 25);
  CHECK_TEXTE(b.finish(), "ok");
  CHECK(b.carte.sain());
}
