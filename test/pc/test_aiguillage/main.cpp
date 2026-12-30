// L'aiguillage complet : ordres, vérin simulé, détecteurs, séquence, arrêt.
#include "../essai.h"
#include "../simulation.h"
#include "../../../src/switch_track.cpp"

// Faux détecteurs : une file de fronts datés et l'état des broches.
static std::vector<SensorEdge> fronts;
static bool broche[2];
void sensorsBegin() {}
bool sensorsPending() { return !fronts.empty(); }
bool sensorsNext(SensorEdge &e) { if (fronts.empty()) return false; e = fronts.front(); fronts.erase(fronts.begin()); return true; }
bool sensorLow(uint8_t i) { return broche[i]; }

// Le vérin de la carte, sans la tâche de l'ESP32.
struct CarteMover : Mover {
  Banc banc;
  uint32_t zero = 0;
  void to(uint32_t now) { while ((int32_t)(now - zero - banc.carte.now) > 0) banc.run(1); }
  const char *refusal() override { return banc.power.refusal(); }
  bool start(bool left, bool other, uint32_t) override { return banc.power.startMove(left ? Side::Left : Side::Right, other, banc.carte.now); }
  MoveState poll(uint32_t) override { bool ok; return !banc.power.takeFinished(ok) ? MoveState::Running : ok ? MoveState::Arrived : MoveState::Failed; }
  void setStopped(bool s, uint32_t) override { banc.power.setStopped(s, banc.carte.now); }
  const char *positionFault(bool left) override {
    ActuatorFault f = banc.power.positionFault(left ? Side::Left : Side::Right);
    return f == ActuatorFault::None ? nullptr : actuatorFaultName(f);
  }
  const char *fault() const override { return actuatorFaultName(banc.power.fault()); }
};

struct Module {
  CarteMover m;
  SwitchTrack t;
  uint32_t now = 0;
  int started = 0, ok = 0, failed = 0;
  int saved = -1;           // ce qui est en mémoire permanente
  explicit Module(Position p, CircuitConfig c = CircuitConfig(), bool stopped = false) {
    fronts.clear(); broche[0] = broche[1] = false;
    m.banc.carte.verin.position = p == Position::Right ? 1 : 0;
    m.banc.run(1500);
    now = m.banc.carte.now;
    saved = (int)p;
    t.begin(m, p, c, stopped);
  }
  void run(uint32_t ms) {
    for (uint32_t end = now + ms; now < end; now += 5) {
      m.to(now);
      t.loop(now);
      if (t.takeMoveStarted()) { started++; CHECK(m.banc.atRest()); saved = 0; }
      bool good;
      if (t.takeMoveFinished(good)) { (good ? ok : failed)++; saved = (int)t.position(); }
    }
  }
  void magnet(uint8_t i, uint32_t ms) {
    fronts.push_back({now, i, true}); broche[i] = true; run(ms);
    fronts.push_back({now, i, false}); broche[i] = false; run(5);
  }
};

ESSAI("un ordre deplace vraiment la table, puis la position est retenue") {
  Module m(Position::Left);
  CHECK(m.t.request(Position::Right, m.now) == MoveAnswer::Accepted);
  m.run(4000);
  CHECK(m.ok == 1 && m.t.position() == Position::Right && m.saved == 2);
  CHECK(m.m.banc.carte.verin.position > 0.99);
}
ESSAI("position inconnue ecrite en memoire AVANT que le verin parte") {
  Module m(Position::Left);
  m.t.request(Position::Right, m.now);
  m.run(5);                          // le CHECK est dans run() : pont encore au repos
  CHECK(m.started == 1 && m.saved == 0);
  m.run(100);
  CHECK(!m.m.banc.atRest());
}
ESSAI("si l'appelant n'a pas encore ecrit la position, le verin attend") {
  Module m(Position::Left);
  m.t.request(Position::Right, m.now);
  for (int i = 0; i < 100; i++) { m.now += 5; m.m.to(m.now); m.t.loop(m.now); }
  CHECK(m.m.banc.atRest());
}
ESSAI("verin debranche : echec annonce, position inconnue, cause connue") {
  Module m(Position::Left);
  m.m.banc.carte.verin.connected = false;
  m.t.request(Position::Right, m.now);
  m.run(4000);
  CHECK(m.failed == 1 && m.t.position() == Position::Unknown);
  CHECK_TEXTE(m.m.fault(), "no_current");
}
ESSAI("accus trop bas : ordre refuse avec sa raison, position gardee") {
  Module m(Position::Left);
  m.m.banc.carte.cells(3.4, 3.4);
  m.run(1500);
  CHECK(m.t.request(Position::Right, m.now) == MoveAnswer::NotReady);
  CHECK_TEXTE(m.t.refusal(), "battery_low");
  CHECK(m.t.position() == Position::Left && !m.t.moving());
}
ESSAI("arret d'urgence en plein mouvement : pont au repos avant de rendre la main") {
  Module m(Position::Left);
  m.t.request(Position::Right, m.now);
  m.run(700);
  CHECK(!m.m.banc.atRest());
  m.t.emergencyStop(m.now);
  CHECK(m.m.banc.atRest());
  m.run(50);
  CHECK(m.failed == 1 && m.t.position() == Position::Unknown);
  CHECK(m.t.request(Position::Right, m.now) == MoveAnswer::Stopped);
  m.t.releaseStop(m.now);
  m.run(3000);
  CHECK(m.m.banc.atRest() && !m.t.moving());
}
ESSAI("arret entre l'ordre et le depart du verin : il ne part pas") {
  Module m(Position::Left);
  m.t.request(Position::Right, m.now);
  m.t.emergencyStop(m.now);
  m.run(2000);
  CHECK(m.m.banc.atRest());
  CHECK(m.m.banc.carte.verin.position == 0);
}
ESSAI("rallume avec l'arret enclenche : rien ne bouge, rien ne charge") {
  Module m(Position::Left, CircuitConfig(), true);
  m.m.banc.carte.usb = true;
  m.run(20000);
  CHECK(!m.m.banc.carte.en1 && !m.m.banc.carte.en2);
  CHECK(m.t.request(Position::Right, m.now) == MoveAnswer::Stopped);
}
ESSAI("un aimant pendant le mouvement ne l'arrete pas") {
  Module m(Position::Left);
  m.t.request(Position::Right, m.now);
  m.run(400);
  m.magnet(0, 60);
  m.run(4000);
  CHECK(m.ok == 1);
}
ESSAI("train present : ordre refuse, puis accepte une fois la voie degagee") {
  Module m(Position::Left);
  m.magnet(0, 60);
  CHECK(m.t.request(Position::Right, m.now) == MoveAnswer::TrainPresent);
  m.run(10000);
  CHECK(m.t.request(Position::Right, m.now) == MoveAnswer::Accepted);
}
ESSAI("mode automatique avec le vrai pilote : passage, changement de voie, retour") {
  CircuitConfig c;
  c.mode = CircuitMode::Auto;
  Module m(Position::Right, c);        // position de depart par defaut : droite
  m.magnet(0, 60);                     // le train entre
  m.run(6000);
  CHECK(m.ok == 1 && m.t.position() == Position::Left);
  CHECK(m.m.banc.carte.verin.position < 0.01);
  m.magnet(0, 60);                     // il repart
  m.run(6000);
  CHECK(m.ok == 2 && m.t.position() == Position::Right);
  CHECK(m.m.banc.carte.verin.position > 0.99);
  CHECK(m.failed == 0);
  CHECK(m.m.banc.carte.sain());
}
ESSAI("table deplacee a la main : position oubliee, raison rendue une seule fois") {
  Module m(Position::Left);
  m.m.banc.power.setSensors(true);
  m.run(2000);
  CHECK(m.t.position() == Position::Left && !m.t.takePositionFault());
  m.m.banc.carte.verin.position = 0.4;
  m.run(1000);
  CHECK(m.t.position() == Position::Unknown);
  const char *why = m.t.takePositionFault();
  CHECK_TEXTE(why ? why : "", "position_lost");
  CHECK(!m.t.takePositionFault());
  CHECK(m.t.request(Position::Left, m.now) == MoveAnswer::Accepted);   // un ordre remet tout en place
  m.run(4000);
  CHECK(m.ok == 1 && m.t.position() == Position::Left);
}
ESSAI("mode automatique, contact en desaccord : sequence abandonnee, position inconnue") {
  CircuitConfig c;
  c.mode = CircuitMode::Auto;
  Module m(Position::Right, c);
  m.m.banc.power.setSensors(true);
  m.run(1000);
  m.m.banc.carte.contact[0] = 0;       // le contact de gauche est casse
  m.magnet(0, 60);
  m.run(8000);
  CHECK(m.failed == 1 && m.t.position() == Position::Unknown);
  CHECK(!m.t.sequence().inSequence());
  CHECK_TEXTE(m.m.fault(), "position_not_reached");
}
ESSAI("prise USB trop faible et accus vides : ordre refuse avec sa raison") {
  Module m(Position::Left);
  m.m.banc.carte.usb = true;
  m.m.banc.carte.port = UsbPort::Weak;
  m.m.banc.carte.cells(3.3, 3.3);
  m.run(3000);
  CHECK(m.t.request(Position::Right, m.now) == MoveAnswer::NotReady);
  CHECK_TEXTE(m.t.refusal(), "source_weak");
}
ESSAI("mouvement simule du kit : 1,2 s, comme avant") {
  fronts.clear(); broche[0] = broche[1] = false;
  SimulatedMover sim;
  SwitchTrack t;
  t.begin(sim, Position::Left, CircuitConfig());
  t.loop(1000);
  CHECK(t.request(Position::Right, 1000) == MoveAnswer::Accepted);
  bool good = false;
  uint32_t end = 0;
  for (uint32_t n = 1000; n < 4000 && !end; n += 5) { t.loop(n); t.takeMoveStarted(); if (t.takeMoveFinished(good)) end = n; }
  CHECK(good && end >= 2200 && end <= 2220);
}
