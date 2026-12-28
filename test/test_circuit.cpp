// Essais de la logique de circuit, sur PC. Voir test/README.md pour les lancer.
// Un faux aiguillage (1,2 s par mouvement) remplace la carte ; le temps est simulé.
#include <cstdio>
#include <string>
#include "../src/circuit.h"

static int failures = 0, checks = 0;
#define CHECK(cond) do { checks++; if (!(cond)) { failures++; printf("    ECHEC ligne %d : %s\n", __LINE__, #cond); } } while (0)

struct Bench {
  Sequencer seq;
  uint32_t now;
  uint8_t position;
  bool moving = false, failNextMove = false;
  uint8_t target = 0;
  uint32_t moveStart = 0;
  int moves = 0;
  std::string events, passes;

  Bench(CircuitConfig c, uint8_t pos, uint32_t start = 1000) : now(start), position(pos) { seq.configure(c); step(0); }

  void step(uint32_t ms) {
    for (uint32_t end = now + ms;; now += 5) {
      if (moving && (int32_t)(now - moveStart) >= 1200) { moving = false; position = target; }
      seq.tick(now, position, moving, false);
      uint8_t t;
      if (seq.takeMove(t)) {
        if (failNextMove) { failNextMove = false; seq.moveFailed(); }
        else { moving = true; target = t; moveStart = now; moves++; }
      }
      for (SeqEvent e; (e = seq.takeEvent()) != SeqEvent::None;) {
        std::string n = seqEventName(e);
        events += (n.rfind("sequence_", 0) == 0 ? n.substr(9) : n) + " ";
      }
      for (Direction d; seq.takePass(d);) passes += directionName(d)[0];   // f, b ou u
      if ((int32_t)(now - end) >= 0) break;
    }
  }
  bool pass() { bool c = seq.pass(now); step(0); return c; }
  void pulse(uint8_t sensor) { seq.pulse(sensor, now); step(0); }
  // Un ordre manuel : accepté seulement si rien ne l'interdit.
  bool manual(uint8_t t) {
    if (moving || seq.locked()) return false;
    moving = true; target = t; moveStart = now; return true;
  }
};

// Mode automatique : `before` passages, changement de voie, `after` passages.
static CircuitConfig automatic(uint8_t before, uint8_t after = 1) {
  CircuitConfig c;
  c.mode = CircuitMode::Auto;
  c.before = before;
  c.after = after;
  return c;
}

static void classic() {
  printf("Aiguillage simple\n");
  Bench b(CircuitConfig(), 2);
  CHECK(b.manual(1)); b.step(1300); CHECK(b.position == 1);
  CHECK(b.pass());
  CHECK(b.seq.trainPresent() && !b.seq.inSequence());
  CHECK(!b.manual(2));                       // refusé : le train dégage
  b.step(1900); CHECK(!b.manual(2));
  b.step(200);  CHECK(!b.seq.locked());
  CHECK(b.manual(2)); b.step(1300);
  CHECK(b.position == 2 && b.moves == 0 && b.events.empty());   // jamais de mouvement tout seul
  CHECK(b.seq.count() == 1);
}

static void rollback() {
  printf("Aller-retour dans le spike\n");
  Bench b(automatic(1), 2);
  CHECK(b.pass());                           // le train entre et monte dans le spike
  CHECK(b.seq.stage() == Stage::Clearing && b.events == "started ");
  b.step(1900); CHECK(b.moves == 0);         // pas avant que le train ait dégagé
  b.step(200);  CHECK(b.moves == 1 && b.moving && b.target == 1);
  CHECK(!b.manual(2));                       // aucun ordre manuel pendant la séquence
  b.step(1300); CHECK(b.position == 1 && b.seq.stage() == Stage::Leaving);
  CHECK(!b.manual(2));
  b.step(4000);
  CHECK(b.pass());                           // le train redescend et repart
  CHECK(b.seq.stage() == Stage::Homing);
  b.step(2100); CHECK(b.moves == 2 && b.target == 2);
  b.step(1300);
  CHECK(b.position == 2 && !b.seq.locked());
  CHECK(b.events == "started switched done ");
  CHECK(b.seq.count() == 2);
  // Le train suivant relance une séquence complète.
  CHECK(b.pass()); b.step(3500); CHECK(b.position == 1);
}

static void rollbackNoReturn() {
  printf("Aller-retour, sans retour en position d'entrée\n");
  CircuitConfig c = automatic(1);
  c.returnHome = false;
  Bench b(c, 2);
  b.pass(); b.step(3500); b.pass(); b.step(2100);
  CHECK(b.position == 1 && b.moves == 1 && !b.seq.locked());
  CHECK(b.events == "started switched done ");
  // La table n'est plus en position d'entrée : le passage suivant ne lance rien.
  b.pass(); b.step(3000);
  CHECK(b.moves == 1 && b.events == "started switched done ");
}

static void wrongSide() {
  printf("Train qui arrive alors que la table n'est pas en position d'entrée\n");
  Bench b(automatic(1), 1);    // entrée = droite, table à gauche
  CHECK(b.pass());
  CHECK(!b.seq.inSequence() && b.seq.trainPresent());
  b.step(2100);
  CHECK(b.moves == 0 && !b.seq.locked() && b.events.empty());
}

static void swing() {
  printf("Swing launch, trois passages\n");
  Bench b(automatic(3), 2);
  CHECK(b.pass()); CHECK(b.seq.stage() == Stage::Counting && b.seq.seen() == 1);
  b.step(5000); CHECK(b.moves == 0);         // dégagé, mais il manque des passages
  CHECK(!b.manual(1));
  CHECK(b.pass()); CHECK(b.seq.seen() == 2);
  b.step(5000); CHECK(b.moves == 0);
  CHECK(b.pass()); CHECK(b.seq.stage() == Stage::Clearing);
  b.step(2100); CHECK(b.moves == 1 && b.target == 1);
  b.step(1300); b.pass(); b.step(3500);
  CHECK(b.position == 2 && b.moves == 2 && b.events == "started switched done ");
  CHECK(b.seq.count() == 4);
}

static void spikeBehind() {
  printf("Spike derriere le train : un passage, changement, deux passages\n");
  Bench b(automatic(1, 2), 2);
  b.pass(); b.step(3500);
  CHECK(b.position == 1 && b.seq.stage() == Stage::Leaving && b.seq.needed() == 2);
  b.step(3000); CHECK(b.pass());             // le train recule dans le spike
  CHECK(b.seq.stage() == Stage::Leaving && b.seq.seen() == 1);
  b.step(5000); CHECK(b.moves == 1);         // dégagé, mais il doit encore repasser
  CHECK(!b.manual(2));
  CHECK(b.pass());                           // il repart en avant
  CHECK(b.seq.stage() == Stage::Homing);
  b.step(3500);
  CHECK(b.position == 2 && b.moves == 2 && b.events == "started switched done ");
}

static void alternate() {
  printf("Alternance : la table change apres chaque train\n");
  CircuitConfig c = automatic(1, 0);
  c.entry = 0;
  Bench b(c, 1);
  b.pass(); b.step(1900); CHECK(b.moves == 0);
  b.step(1500);
  CHECK(b.position == 2 && !b.seq.locked() && b.events == "started switched done ");
  b.pass(); b.step(3500);
  CHECK(b.position == 1 && b.moves == 2);
  b.pass(); b.step(3500);
  CHECK(b.position == 2 && b.moves == 3);
  // Position inconnue (jamais bougé depuis l'usine) : rien ne démarre.
  Bench u(c, 0);
  u.pass(); u.step(3500);
  CHECK(u.moves == 0 && u.events.empty());
}

static CircuitConfig with2(Sensor2Role r, CircuitConfig c = CircuitConfig()) {
  c.sensor2 = r;
  return c;
}

static void secondSensorOff() {
  printf("Second detecteur non utilise\n");
  Bench b(CircuitConfig(), 1);
  b.pulse(2); b.step(100);
  CHECK(!b.seq.locked() && b.seq.count() == 0);      // ignoré
  b.pulse(1);
  CHECK(b.seq.count() == 1 && b.passes == "u");      // sens inconnu avec un seul détecteur
}

static void zone() {
  printf("Deux detecteurs, un de chaque cote\n");
  Bench b(with2(Sensor2Role::Zone), 1);
  b.pulse(1);                                // le train entre
  CHECK(b.seq.inside() && b.seq.trainPresent() && b.seq.count() == 0);
  b.step(10000);
  CHECK(b.seq.locked() && !b.manual(2));     // toujours dessus, bien après le délai de dégagement
  b.pulse(2);                                // il sort de l'autre côté
  CHECK(!b.seq.inside() && b.seq.count() == 1 && b.passes == "f");
  CHECK(b.seq.locked());
  b.step(2100); CHECK(!b.seq.locked());      // dégagé
  b.pulse(2); b.step(800); b.pulse(1);       // traversée dans l'autre sens
  CHECK(b.seq.count() == 2 && b.passes == "fb" && b.seq.lastDirection() == Direction::Backward);
  b.step(2100); CHECK(b.manual(2));
}

static void zoneTurnedBack() {
  printf("Deux cotes : le train entre et ressort par ou il est venu\n");
  Bench b(with2(Sensor2Role::Zone), 1);
  b.pulse(1); b.step(100); b.pulse(1);       // rebond : ne veut pas dire « ressorti »
  CHECK(b.seq.inside() && b.events.empty());
  b.step(3000); b.pulse(1);                  // il repasse devant le même détecteur
  CHECK(!b.seq.inside() && b.seq.count() == 0 && b.events == "train_turned_back ");
  CHECK(b.seq.locked());
  b.step(2100); CHECK(!b.seq.locked());
}

static void zoneStuck() {
  printf("Deux cotes : le train ne ressort pas\n");
  Bench b(with2(Sensor2Role::Zone), 1);
  b.pulse(1); b.step(29000); CHECK(b.events.empty());
  b.step(1100); CHECK(b.events == "train_stuck ");
  b.step(60000);
  CHECK(b.seq.locked() && b.events == "train_stuck ");   // dit une fois, et toujours verrouillé
  b.seq.cancel(); b.step(2100);              // l'utilisateur confirme que la voie est libre
  CHECK(!b.seq.locked() && b.manual(2));
}

static void zoneSequence() {
  printf("Deux cotes, mode automatique : passage puis marche arriere\n");
  Bench b(with2(Sensor2Role::Zone, automatic(1)), 2);
  b.pulse(1);
  CHECK(!b.seq.inSequence());                // la séquence démarre à la sortie, pas à l'entrée
  b.step(6000); CHECK(b.moves == 0);         // train sur l'aiguillage : rien ne bouge
  b.pulse(2);
  CHECK(b.seq.stage() == Stage::Clearing);
  b.step(3400); CHECK(b.position == 1 && b.seq.stage() == Stage::Leaving);
  b.pulse(2); b.step(5000);                  // il revient et s'arrête sur l'aiguillage
  CHECK(b.moves == 1 && b.seq.stage() == Stage::Leaving);
  b.pulse(1); b.step(3400);
  CHECK(b.position == 2 && b.moves == 2 && b.events == "started switched done " && b.passes == "fb");
}

static void direction() {
  printf("Deux detecteurs cote a cote\n");
  Bench b(with2(Sensor2Role::Direction), 1);
  b.pulse(1); CHECK(b.seq.count() == 0 && b.seq.trainPresent());
  b.step(80); b.pulse(2);
  CHECK(b.seq.count() == 1 && b.passes == "f");
  b.step(3000); CHECK(!b.seq.locked());
  b.pulse(2); b.step(80); b.pulse(1);
  CHECK(b.seq.count() == 2 && b.passes == "fb");
  b.step(60); b.pulse(1);                    // rebond après le passage : ne lance rien
  b.step(1500);
  CHECK(b.seq.count() == 2 && b.events.empty());
}

static void directionOneSensorDead() {
  printf("Cote a cote : un des deux detecteurs ne voit rien\n");
  Bench b(with2(Sensor2Role::Direction, automatic(2)), 2);
  b.pulse(1); b.step(900); CHECK(b.seq.count() == 0);
  b.step(200);                               // délai dépassé : le passage compte, sens inconnu
  CHECK(b.seq.count() == 1 && b.passes == "u" && b.events == "sensor_missing started ");
  b.step(3000); b.pulse(1); b.step(500); b.pulse(1);   // deux passages rapprochés, même détecteur
  CHECK(b.seq.count() == 2);
  b.step(1100);
  CHECK(b.seq.count() == 3 && b.passes == "uuu");
  b.step(3500); CHECK(b.position == 1);      // la séquence continue malgré le détecteur en panne
}

static void release() {
  printf("Detecteur de sortie, apres un top hat\n");
  // Spike derrière le train, mais c'est le détecteur de sortie qui fait revenir la table.
  Bench b(with2(Sensor2Role::Release, automatic(1, 1)), 2);
  b.pulse(2); b.step(100);
  CHECK(!b.seq.locked() && b.seq.count() == 0 && b.events == "train_released ");   // hors séquence : simple information
  b.events.clear();
  b.pulse(1); b.step(3400);
  CHECK(b.position == 1 && b.seq.waitingRelease());
  b.pulse(1); b.step(4000); b.pulse(1); b.step(4000); b.pulse(1); b.step(4000);
  CHECK(b.moves == 1 && b.seq.stage() == Stage::Leaving);    // trois passages : la table attend toujours
  CHECK(!b.manual(2));
  b.pulse(2);                                // le train a franchi le top hat
  b.step(50); b.pulse(2);                    // rebond
  b.step(1400);
  CHECK(b.position == 2 && b.moves == 2);    // retour immédiat : l'aiguillage était déjà dégagé
  CHECK(b.events == "started switched train_released done " && b.seq.count() == 4);

  // Le train n'atteint jamais le détecteur de sortie.
  Bench c(with2(Sensor2Role::Release, automatic(1, 1)), 2);
  c.pulse(1); c.step(3400); c.step(31000);
  CHECK(!c.seq.inSequence() && c.position == 1 && c.events == "started switched timeout ");

  // Sortie vue alors que le train vient à peine de passer : on attend qu'il dégage.
  Bench d(with2(Sensor2Role::Release, automatic(1, 1)), 2);
  d.pulse(1); d.step(3400); d.pulse(1); d.step(500); d.pulse(2);
  d.step(1000); CHECK(d.moves == 1);
  d.step(700);  CHECK(d.moves == 2);
}

static void bounce() {
  printf("Impulsions parasites\n");
  Bench b(automatic(3), 2);
  CHECK(b.pass());
  b.step(50);  CHECK(!b.pass());             // rebond : pas un passage de plus
  b.step(300); CHECK(!b.pass());
  CHECK(b.seq.seen() == 1 && b.seq.count() == 1);
  b.step(450); CHECK(b.pass());              // assez tard : vrai passage
  CHECK(b.seq.seen() == 2);
}

static void latePass() {
  printf("Passage de trop pendant l'attente de dégagement\n");
  Bench b(automatic(1), 2);
  b.pass(); b.step(1500);
  CHECK(b.pass());                           // le train repasse : on repousse le mouvement
  b.step(1500); CHECK(b.moves == 0);
  b.step(600);  CHECK(b.moves == 1);
}

static void timeouts() {
  printf("Train qui ne revient pas\n");
  Bench b(automatic(3), 2);
  b.pass(); b.step(5000); b.pass();
  b.step(29000); CHECK(b.seq.inSequence());
  b.step(1100);
  CHECK(!b.seq.inSequence() && b.moves == 0 && b.events == "started timeout ");
  CHECK(b.manual(1));                        // la main est rendue à l'utilisateur

  Bench c(automatic(1), 2);
  c.pass(); c.step(3500);
  CHECK(c.seq.stage() == Stage::Leaving);
  c.step(31000);
  CHECK(!c.seq.locked() && c.position == 1 && c.moves == 1);   // pas de retour automatique
  CHECK(c.events == "started switched timeout ");
}

static void failAndCancel() {
  printf("Mouvement en échec, puis abandon demandé\n");
  Bench b(automatic(1), 2);
  b.failNextMove = true;
  b.pass(); b.step(2200);
  CHECK(!b.seq.inSequence() && b.position == 2 && b.events == "started failed ");

  Bench c(automatic(3), 2);
  c.pass(); c.step(3000);
  c.seq.cancel(); c.step(0);
  CHECK(!c.seq.locked() && c.events == "started cancelled ");
  CHECK(c.manual(1));
}

static void wraparound() {
  printf("Compteur de temps qui repasse par zéro\n");
  Bench b(automatic(1), 2, 0xFFFFFFFFu - 2500);   // le zéro tombe au milieu de la séquence
  b.pass(); b.step(3500);
  CHECK(b.position == 1 && b.seq.stage() == Stage::Leaving);
  b.step(2000); b.pass(); b.step(3500);
  CHECK(b.position == 2 && b.events == "started switched done ");

  Bench c(CircuitConfig(), 1, 0xFFFFFFFFu - 1000);
  c.pass(); c.step(1500); CHECK(c.seq.locked());
  c.step(600); CHECK(!c.seq.locked());
}

static void limits() {
  printf("Réglages refusés\n");
  CircuitConfig c;
  CHECK(c.valid());
  c.before = 0; CHECK(!c.valid()); c.before = 10; CHECK(!c.valid()); c.before = 3;
  c.after = 10; CHECK(!c.valid()); c.after = 0; CHECK(c.valid());
  c.entry = 3; CHECK(!c.valid()); c.entry = 0; CHECK(c.valid());
  c.clearMs = 100; CHECK(!c.valid()); c.clearMs = 2000;
  c.timeoutS = 2; CHECK(!c.valid()); c.timeoutS = 30;
  c.pairMs = 50; CHECK(!c.valid()); c.pairMs = 1000;
  c.sensor2 = (Sensor2Role)4; CHECK(!c.valid());
}

int main() {
  classic(); rollback(); rollbackNoReturn(); wrongSide(); swing(); spikeBehind(); alternate();
  secondSensorOff(); zone(); zoneTurnedBack(); zoneStuck(); zoneSequence(); direction(); directionOneSensorDead(); release();
  bounce();
  latePass(); timeouts(); failAndCancel(); wraparound(); limits();
  printf("\n%d verifications, %d echec(s)\n", checks, failures);
  return failures ? 1 : 0;
}
