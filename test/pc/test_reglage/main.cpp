// L'auto-réglage contre toute la famille de vérins, puis les seuils obtenus dans
// d'autres conditions que celles du réglage : chaud, froid, USB, accus.
#include <map>
#include "../essai.h"
#include "../simulation.h"
#include "../../../src/tuner.h"

struct Reglage {
  Banc b;
  Tuner t;
  TuneConditions c;
  Side last = Side::None;
  int moves = 0;
  std::function<void(int)> avant = [](int) {};   // appelé avant chaque mouvement
  const char *start(Side home = Side::Left) {
    b.run(1500);
    c.power = b.power.refusal();
    const char *why = t.start(home, b.power.config(), c, b.carte.now);
    if (!why) CHECK(b.power.configure(t.measureConfig()));
    return why;
  }
  std::string run() {
    while (t.active()) {
      c.power = b.power.refusal();
      Side s = t.next(c, b.carte.now);
      if (s != Side::None) {
        avant(++moves);
        b.power.startMove(s, last != Side::None && last != s, b.carte.now);
        bool ok = b.finish() == "ok";
        t.moved(ok, b.power.fault(), b.power.report(), b.carte.now);
        last = s;
      }
      b.run(50);
    }
    CHECK(t.takeFinished() && !t.takeFinished());
    CHECK(b.power.configure(t.config()));
    return t.reason() ? t.reason() : "ok";
  }
};
static bool surs(const ActuatorConfig &c) {
  ActuatorConfig d;
  return c.riseMa == d.riseMa && c.endMa == d.endMa && c.stallPct == d.stallPct && c.minTravelMs == d.minTravelMs && c.maxRunMs == d.maxRunMs;
}

ESSAI("cas courant : cinq mouvements, table revenue a gauche, seuils tires des mesures") {
  Reglage r;
  CHECK(r.start() == nullptr);
  CHECK_TEXTE(r.run(), "ok");
  CHECK(r.moves == 5);
  CHECK(r.b.carte.verin.position < 0.01);
  CHECK(r.t.state() == TuneState::Done);
  TuneResult m = r.t.result();
  CHECK(m.runMs > 900 && m.runMs < 1600);
  CHECK(m.startMa > 500 && m.startMa < 900);
  CHECK(m.meanMa > 80 && m.meanMa < 220);
  CHECK(m.peakMa > m.meanMa && m.peakMa < m.startMa);
  CHECK(r.t.config().valid() && !surs(r.t.config()));
  CHECK(r.t.config().minTravelMs > 400);
}
ESSAI("table partie de la droite : elle y revient") {
  Reglage r;
  r.b.carte.verin.position = 1;
  r.start(Side::Right);
  CHECK_TEXTE(r.run(), "ok");
  CHECK(r.moves == 6);
  CHECK(r.b.carte.verin.position > 0.99);
}
ESSAI("toute la plage : reglage reussi, puis arrivee, blocage et fil coupe reconnus a chaud, a froid, sur USB et sur accus") {
  int done = 0, refused = 0, hard = 0, good = 0, tries = 0;
  for (uint32_t n = 1; n <= 80; n++) {
    Reglage r;
    Tirage t = tirage(1000 + n);
    monte(r.b, t);
    if (r.start()) continue;
    double d = decollage(r.b);
    std::string got = r.run();
    if (d > 0.7) { hard++; if (got != "ok") CHECK(surs(r.t.config())); continue; }
    if (got != "ok") { refused++; printf("- tirage %u : reglage refuse, %s\n", 1000 + n, got.c_str()); continue; }
    done++;
    for (int k = 0; k < 3; k++) {
      Tirage o = t;                       // le même vérin, un autre jour
      if (k == 1) o.usb = !t.usb;
      o.usbVolts = k ? 4.55 : 5.1;
      o.cellVolts = k ? 3.6 : 4.2;
      o.verin.graisse = k == 0 ? 0.8 : k == 1 ? std::min(2.0, t.verin.graisse * 1.5) : 1;
      o.verin.cuivre = k == 2 ? 1.25 : 0.94;
      Verin &v = r.b.carte.verin;
      auto essaie = [&](const char *want) {
        v.position = 0;
        r.b.run(4000);
        std::string g = r.b.move(Side::Right, true);
        tries++;
        if (g == want) good++;
        else printf("- tirage %u, conditions %d : %s au lieu de %s\n", 1000 + n, k, g.c_str(), want);
      };
      monte(r.b, o);
      if (decollage(r.b) > 0.7) continue;
      essaie("ok");
      v.stuckAt = 0.5; essaie("stalled"); v.stuckAt = -1;
      v.cutAt = 0.6; essaie("wire_lost"); v.cutAt = -1; v.connected = true;
    }
  }
  printf("  (%d verins regles, %d refuses, %d hors domaine ; %d mouvements ensuite)\n", done, refused, hard, tries);
  CHECK(done > 60);
  CHECK(refused == 0);
  CHECK(good == tries && tries > 500);
}
ESSAI("apres reglage, une fin de course qui coupe a 30 % de la course est vue ; avant, non") {
  Reglage r;
  auto casse = [&] { r.b.carte.verin.position = 0; r.b.run(4000); r.b.carte.verin.endRight = 0.3; std::string g = r.b.move(Side::Right, true); r.b.carte.verin.endRight = 1; return g; };
  r.b.run(1500);
  CHECK_TEXTE(casse(), "ok");
  r.b.carte.verin.position = 0;
  r.start();
  CHECK_TEXTE(r.run(), "ok");
  CHECK_TEXTE(casse(), "too_fast");
}
ESSAI("train, arret d'urgence, sequence, accus : rien ne bouge") {
  struct { bool stopped, train, sequence; const char *power, *want; } cas[] = {
      {true, false, false, nullptr, "stopped"}, {false, true, false, nullptr, "train"}, {false, false, true, nullptr, "sequence"}, {false, false, false, "battery_low", "battery_low"}};
  for (auto &k : cas) {
    Tuner t;
    TuneConditions c;
    c.stopped = k.stopped; c.train = k.train; c.sequence = k.sequence; c.power = k.power;
    const char *why = t.start(Side::Left, ActuatorConfig(), c, 0);
    CHECK_TEXTE(why ? why : "", k.want);
    CHECK(!t.active() && t.next(c, 100) == Side::None);
  }
}
ESSAI("train ou arret d'urgence en cours de route : plus aucun mouvement, reglages d'avant gardes") {
  for (bool train : {true, false}) for (int at = 1; at <= 5; at++) {
    Reglage r;
    ActuatorConfig mine;
    mine.maxRunMs = 5000;
    r.b.power.configure(mine);
    r.start();
    r.avant = [&](int n) { if (n == at) (train ? r.c.train : r.c.stopped) = true; };
    // Le cinquième mouvement mesuré termine l'auto-réglage : plus rien à interrompre ensuite.
    std::string got = r.run();
    CHECK(r.moves == at);
    if (at < 5) {
      CHECK_TEXTE(got, train ? "train" : "stopped");
      CHECK(r.t.state() == TuneState::None);        // rien à enregistrer
      CHECK(r.b.power.config().maxRunMs == 5000);
    }
  }
}
ESSAI("verin debranche : abandon des le premier mouvement, sera refait plus tard") {
  Reglage r;
  r.b.carte.verin.connected = false;
  r.start();
  CHECK_TEXTE(r.run(), "no_current");
  CHECK(r.moves == 1 && r.t.state() == TuneState::None);
}
ESSAI("table coincee ou surchargee : refus clair, retour aux valeurs sures") {
  for (double load : {3.0, 20.0}) {
    Reglage r;
    ActuatorConfig odd;
    odd.maxRunMs = 1500; odd.invert = false;
    r.b.power.configure(odd);
    r.b.carte.verin.load = load;
    r.b.carte.verin.type.collage = 1.1;
    if (load < 5) r.avant = [&](int n) { if (n == 3) r.b.carte.verin.stuckAt = 0.5; };
    r.start();
    CHECK_TEXTE(r.run(), load < 5 ? "stalled" : "overload");
    CHECK(r.t.state() == TuneState::Refused);
    CHECK(surs(r.t.config()) && surs(r.b.power.config()));
  }
}
ESSAI("verin qui change d'allure entre deux allers : mesures refusees") {
  Reglage r;
  r.avant = [&](int n) { r.b.carte.verin.load = n >= 4 ? 12 : 1; };
  r.start();
  CHECK_TEXTE(r.run(), "unsteady");
  CHECK(surs(r.b.power.config()));
}
ESSAI("tension du verin qui change pendant l'auto-reglage : mesures refusees") {
  Reglage r;
  r.b.carte.usb = true;
  r.b.carte.packPresent = false;
  r.b.run(3000);
  r.avant = [&](int n) { if (n == 4) { r.b.carte.port = UsbPort::Medium; r.b.run(2000); } };
  r.start();
  CHECK_TEXTE(r.run(), "source_changed");
}
ESSAI("USB branche pendant l'auto-reglage, accus bons : meme tension, mesures valables") {
  Reglage r;
  r.avant = [&](int n) { if (n == 4) r.b.carte.usb = true; };
  r.start();
  CHECK_TEXTE(r.run(), "ok");
  CHECK(r.t.result().limitMv == 6000);
}
ESSAI("reglage fait sous 4 V : la course minimale est reduite d'autant") {
  MoveReport m[4];
  for (auto &x : m) { x.runMs = 1200; x.startMa = 700; x.peakMa = 300; x.meanMa = 120; }
  for (uint16_t v : {6000, 5000, 4000}) {
    for (auto &x : m) x.limitMv = v;
    ActuatorConfig c;
    TuneResult out;
    CHECK(tuneDecide(m, 4, c, out) == nullptr);
    CHECK(c.minTravelMs == 600u * v / 6000);
    CHECK(out.limitMv == v);
  }
}
ESSAI("mesures impossibles : chacune est refusee avec sa raison") {
  MoveReport good;
  good.runMs = 1200; good.startMa = 700; good.peakMa = 300; good.meanMa = 120; good.limitMv = 6000;
  auto juge = [&](std::function<void(MoveReport *)> f) {
    MoveReport m[4] = {good, good, good, good};
    f(m);
    ActuatorConfig c;
    TuneResult r;
    const char *why = tuneDecide(m, 4, c, r);
    if (why) CHECK(surs(c));
    return std::string(why ? why : "ok");
  };
  CHECK_TEXTE(juge([](MoveReport *) {}), "ok");
  CHECK_TEXTE(juge([](MoveReport *m) { m[2].startMa = 90; }), "current_range");
  CHECK_TEXTE(juge([](MoveReport *m) { m[1].startMa = 1400; }), "current_range");
  CHECK_TEXTE(juge([](MoveReport *m) { m[1].meanMa = 500; }), "overload");
  CHECK_TEXTE(juge([](MoveReport *m) { m[3].runMs = 100; }), "duration_range");
  CHECK_TEXTE(juge([](MoveReport *m) { m[0].runMs = 7000; }), "duration_range");
  CHECK_TEXTE(juge([](MoveReport *m) { m[2].runMs = 1700; }), "unsteady");
  CHECK_TEXTE(juge([](MoveReport *m) { m[1].runMs = m[3].runMs = 2400; }), "unsteady");
  CHECK_TEXTE(juge([](MoveReport *m) { m[3].limitMv = 5000; }), "source_changed");
  CHECK_TEXTE(juge([](MoveReport *m) { m[1].shed = true; }), "source_changed");
}
ESSAI("quelles que soient les mesures, les seuils rendus sont toujours valables") {
  Hasard h(7);
  for (int i = 0; i < 20000; i++) {
    MoveReport m[4];
    for (auto &x : m) { x.runMs = (uint16_t)h.entre(0, 9000); x.startMa = (uint16_t)h.entre(0, 1500); x.meanMa = (uint16_t)h.entre(0, 900); x.peakMa = (uint16_t)h.entre(0, 1200); }
    if (i % 2) m[1] = m[2] = m[3] = m[0];
    ActuatorConfig c;
    c.invert = i % 3 == 0;
    TuneResult r;
    tuneDecide(m, 4, c, r);
    if (!c.valid() || c.invert != (i % 3 == 0)) { CHECK(!"seuils invalides"); break; }
  }
}
ESSAI("le sens inverse est garde") {
  Reglage r;
  ActuatorConfig c;
  c.invert = true;
  r.b.power.configure(c);
  r.start();
  CHECK_TEXTE(r.run(), "ok");
  CHECK(r.t.config().invert);
}
