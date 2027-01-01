// Essais de la logique de circuit et du tri des ordres, sur PC. Voir test/README.md pour les lancer.
// Un faux aiguillage (1,2 s par mouvement) remplace la carte ; le temps est simulé.
#include <cstdio>
#include <string>
#include "../src/circuit.h"
#include "../src/guard.h"

static int failures = 0, checks = 0;
#define CHECK(cond) do { checks++; if (!(cond)) { failures++; printf("    ECHEC ligne %d : %s\n", __LINE__, #cond); } } while (0)

struct Bench {
  Sequencer seq;
  uint32_t now;
  uint8_t position;
  bool moving = false, failNextMove = false;
  bool held = false;         // un détecteur reste actif (aimant arrêté dessus)
  bool neverArrives = false; // la table part mais n'arrive jamais
  bool stopped = false;      // arrêt d'urgence, comme SwitchTrack
  uint8_t target = 0;
  uint32_t moveStart = 0;
  int moves = 0;
  std::string events, passes;

  Bench(CircuitConfig c, uint8_t pos, uint32_t start = 1000) : now(start), position(pos) { seq.configure(c); step(0); }

  void step(uint32_t ms) {
    for (uint32_t end = now + ms;; now += 5) {
      if (moving && !neverArrives && (int32_t)(now - moveStart) >= 1200) { moving = false; position = target; }
      seq.tick(now, position, moving, held);
      uint8_t t;
      if (seq.takeMove(t)) {
        if (stopped) seq.moveFailed();
        else if (failNextMove) { failNextMove = false; seq.moveFailed(); }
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
  bool pass() { seq.observe(position, moving); bool c = seq.pass(now); step(0); return c; }
  void pulse(uint8_t sensor) { seq.observe(position, moving); seq.pulse(sensor, now); step(0); }
  // Arrêt d'urgence et réarmement, comme SwitchTrack::emergencyStop() et releaseStop().
  void stop() {
    stopped = true;
    if (moving) { moving = false; position = 0; seq.moveFailed(); }
    seq.halt(true); step(0);
  }
  void release() { stopped = false; seq.halt(false); step(0); }
  // Un ordre manuel : accepté seulement si rien ne l'interdit.
  bool manual(uint8_t t) {
    if (stopped || moving || seq.locked()) return false;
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

static void longIdle() {
  printf("Un mois sans train\n");
  Bench b(automatic(1), 2);
  b.pass(); b.step(40000);                   // un passage, la séquence s'éteint
  b.events.clear();
  b.now += 2200000000u;                      // plus de 25 jours sans rien
  b.step(10);
  CHECK(b.pass());                           // le train suivant compte bien
  CHECK(b.seq.locked() && b.seq.count() == 2);

  Bench c(with2(Sensor2Role::Release, automatic(1)), 2);
  c.pulse(2); c.now += 2200000000u; c.step(10);
  c.pulse(1); c.step(3400); c.pulse(2); c.step(1400);
  CHECK(c.position == 2 && c.moves == 2);    // le détecteur de sortie aussi
}

static void heldSensor() {
  printf("Detecteur qui reste actif\n");
  Bench b(CircuitConfig(), 1);
  b.held = true; b.pass(); b.step(20000);
  CHECK(b.seq.locked() && !b.manual(2) && b.events.empty());   // aimant arrêté dessus : verrouillé
  b.step(11000);
  CHECK(b.events == "sensor_stuck ");        // signalé après le délai
  b.step(60000); CHECK(b.seq.locked() && b.events == "sensor_stuck ");
  b.seq.cancel(); b.step(100);               // « la voie est libre » : on passe outre
  CHECK(!b.seq.locked() && b.manual(2));
  b.step(1300);
  b.held = false; b.step(100); b.held = true; b.step(100);     // relâché puis de nouveau actif
  CHECK(b.seq.locked());                     // le passe-droit ne vaut qu'une fois
  b.held = false; b.step(1900); CHECK(b.seq.locked());
  b.step(200); CHECK(!b.seq.locked());

  Bench c(CircuitConfig(), 1);               // actif dès l'allumage, sans impulsion
  c.held = true; c.step(100);
  CHECK(c.seq.locked());

  Bench d(automatic(1), 2);                  // pendant une séquence : la table attend
  d.pass(); d.held = true; d.step(10000);
  CHECK(d.moves == 0 && d.seq.stage() == Stage::Clearing);
  d.held = false; d.step(1900); CHECK(d.moves == 0);
  d.step(200); CHECK(d.moves == 1);
  d.step(1300); d.pass(); d.held = true; d.step(8000);
  CHECK(d.moves == 1 && d.seq.stage() == Stage::Homing);       // pareil avant le retour
  d.held = false; d.step(2200); CHECK(d.moves == 2);

  Bench e(automatic(2), 2);                  // un train arrêté sur le détecteur n'est pas « perdu »
  e.pass(); e.held = true; e.step(40000);
  CHECK(e.seq.inSequence());
  e.held = false; e.step(33000);
  CHECK(!e.seq.inSequence());
}

static void pulsesWhileMoving() {
  printf("Passages pendant que la table bouge\n");
  Bench b(automatic(1), 2);
  b.pass(); b.step(2100); CHECK(b.moving);
  b.pass(); b.step(1300);                    // pendant le changement de voie
  CHECK(b.position == 1 && b.seq.stage() == Stage::Leaving && b.seq.count() == 2);
  b.step(3000); b.pass(); b.step(2100); CHECK(b.moving && b.seq.stage() == Stage::Returning);
  b.pass(); b.step(1300);                    // pendant le retour
  CHECK(b.position == 2 && b.events == "started switched done " && b.seq.count() == 4);
  CHECK(b.seq.locked()); b.step(2100); CHECK(!b.seq.locked());

  Bench c(automatic(1), 2);                  // train qui arrive pendant un mouvement manuel
  c.step(3000); CHECK(c.manual(1)); c.step(300);
  c.pass();
  CHECK(!c.seq.inSequence() && c.seq.locked());   // compté, mais aucune séquence
  c.step(4000); CHECK(c.moves == 0 && c.position == 1);
}

static void cancelEverywhere() {
  printf("Abandon a chaque etape\n");
  { Bench b(automatic(1), 2); b.pass(); b.step(500);           // Clearing
    b.seq.cancel(); b.step(5000);
    CHECK(b.moves == 0 && !b.seq.locked() && b.events == "started cancelled "); }
  { Bench b(automatic(1), 2); b.pass(); b.step(2500);          // Switching : la table finit son mouvement
    b.seq.cancel(); b.step(2000);
    CHECK(b.position == 1 && !b.seq.inSequence() && b.events == "started cancelled "); }
  { Bench b(automatic(1), 2); b.pass(); b.step(4000);          // Leaving
    b.seq.cancel(); b.step(100); CHECK(!b.seq.locked() && b.manual(2)); }
  { Bench b(automatic(1), 2); b.pass(); b.step(4000); b.pass(); b.step(500);   // Homing
    b.seq.cancel(); b.step(5000);
    CHECK(b.moves == 1 && b.position == 1 && b.events == "started switched cancelled "); }
  { Bench b(automatic(1), 2); b.pass(); b.step(4000); b.pass(); b.step(2500);  // Returning
    b.seq.cancel(); b.step(2000);
    CHECK(b.position == 2 && !b.seq.inSequence() && b.events == "started switched cancelled "); }
  { Bench b(automatic(3), 2); b.pass(); b.step(1000);          // nouveaux réglages pendant une séquence
    b.seq.configure(automatic(2)); b.step(0);
    CHECK(!b.seq.inSequence() && b.events == "started cancelled ");
    CHECK(b.seq.locked());                   // mais le train vu à l'instant garde le verrou
    b.step(2100); CHECK(!b.seq.locked()); }
  { Bench b(CircuitConfig(), 1); b.seq.cancel(); b.step(0);    // rien à abandonner : rien à dire
    CHECK(b.events.empty()); }
}

static void moveTrouble() {
  printf("Table qui n'arrive pas\n");
  Bench b(automatic(1), 2);
  b.pass(); b.step(4000); b.pass();
  b.failNextMove = true; b.step(2500);       // le retour est refusé
  CHECK(!b.seq.inSequence() && b.position == 1 && b.events == "started switched failed ");

  Bench c(automatic(1), 2);
  c.neverArrives = true;
  c.pass(); c.step(16000);
  CHECK(c.seq.inSequence());
  c.step(1500);                              // 15 s après la demande : échec, la main est rendue
  CHECK(!c.seq.inSequence() && c.events == "started failed ");

  Bench d(automatic(1), 2);
  d.pass(); d.step(4000); d.pass(); d.neverArrives = true; d.step(18000);
  CHECK(!d.seq.inSequence() && d.events == "started switched failed ");
}

static void zoneHard() {
  printf("Deux cotes : cas difficiles\n");
  // Le train revient et traverse juste au moment où l'attente expire.
  Bench b(with2(Sensor2Role::Zone, automatic(1)), 2);
  b.pulse(1); b.step(500); b.pulse(2); b.step(3400);
  CHECK(b.seq.stage() == Stage::Leaving);
  b.step(28000); b.pulse(2); b.step(4000);   // entré à 28 s, toujours dessus à 32 s
  CHECK(b.seq.inSequence() && b.moves == 1);
  b.pulse(1); b.step(3400);
  CHECK(b.position == 2 && b.events == "started switched done ");

  // Sortie manquée, puis un second train : on ne déverrouille pas.
  Bench c(with2(Sensor2Role::Zone), 1);
  c.pulse(1); c.step(31000); CHECK(c.events == "train_stuck ");
  c.pulse(1); c.step(5000);
  CHECK(c.seq.inside() && c.seq.locked() && c.events == "train_stuck ");
  c.step(26000); CHECK(c.events == "train_stuck train_stuck ");   // redit après un nouveau délai
  c.pulse(2); c.step(2100);
  CHECK(!c.seq.locked() && c.seq.count() == 1);

  // Séquence complète en arrivant par le détecteur 2.
  Bench d(with2(Sensor2Role::Zone, automatic(1)), 2);
  d.pulse(2); d.step(400); d.pulse(1); d.step(3400);
  d.pulse(1); d.step(400); d.pulse(2); d.step(3400);
  CHECK(d.position == 2 && d.events == "started switched done " && d.passes == "bf");

  // Un train entre pendant l'attente de dégagement : la table ne bouge pas sous lui.
  Bench e(with2(Sensor2Role::Zone, automatic(1)), 2);
  e.pulse(1); e.step(400); e.pulse(2); e.step(1500);
  e.pulse(2); e.step(9000);
  CHECK(e.moves == 0 && e.seq.stage() == Stage::Clearing);
  e.pulse(1); e.step(2200); CHECK(e.moves == 1);

  // Demi-tour pendant l'attente du retour : pas un passage.
  Bench f(with2(Sensor2Role::Zone, automatic(1)), 2);
  f.pulse(1); f.step(400); f.pulse(2); f.step(3400);
  f.pulse(2); f.step(1000); f.pulse(2); f.step(3000);
  CHECK(f.seq.stage() == Stage::Leaving && f.moves == 1 && f.events == "started switched train_turned_back ");

  // Abandon avec le train encore dessus, qui sort ensuite : le module se reverrouille, c'est voulu.
  Bench g(with2(Sensor2Role::Zone), 1);
  g.pulse(1); g.step(1000); g.seq.cancel(); g.step(100);
  CHECK(!g.seq.locked());
  g.pulse(2); CHECK(g.seq.inside() && g.seq.locked());

  // Blocage signalé même quand le compteur de temps repasse par zéro.
  Bench h(with2(Sensor2Role::Zone), 1, 0xFFFFFFFFu - 10000);
  h.pulse(1); h.step(29000); CHECK(h.events.empty());
  h.step(1100); CHECK(h.events == "train_stuck " && h.seq.locked());
}

static void directionHard() {
  printf("Cote a cote : cas difficiles\n");
  Bench b(with2(Sensor2Role::Direction, automatic(1)), 2);     // séquence complète, deux détecteurs
  b.pulse(1); b.step(60); b.pulse(2); b.step(3400);
  CHECK(b.position == 1);
  b.pulse(2); b.step(60); b.pulse(1); b.step(3400);
  CHECK(b.position == 2 && b.events == "started switched done " && b.passes == "fb");

  Bench c(with2(Sensor2Role::Direction, automatic(2)), 2);     // train lent : un seul passage
  c.pulse(1); c.step(1200); c.pulse(2); c.step(1500);
  CHECK(c.seq.count() == 1 && c.seq.seen() == 1 && c.moves == 0);
  c.step(3000); c.pulse(2); c.step(1200); c.pulse(1); c.step(1500);
  CHECK(c.seq.count() == 2);

  CircuitConfig k = with2(Sensor2Role::Direction);             // train vu à moitié : verrouillé
  k.pairMs = 5000; k.clearMs = 500;
  Bench d(k, 1);
  d.pulse(1); d.step(3000);
  CHECK(d.seq.locked() && !d.manual(2));
  d.step(2100); CHECK(d.seq.count() == 1 && d.seq.locked());
  d.step(600); CHECK(!d.seq.locked());

  Bench e(with2(Sensor2Role::Direction), 1, 0xFFFFFFFFu - 400);  // paire à cheval sur le zéro
  e.pulse(1); e.step(1100);
  CHECK(e.seq.count() == 1 && e.events == "sensor_missing ");
}

static void releaseHard() {
  printf("Detecteur de sortie : cas difficiles\n");
  Bench b(with2(Sensor2Role::Release, automatic(1)), 2);       // train rapide : sortie vue avant la fin du changement
  b.pulse(1); b.step(2500); CHECK(b.moving);
  b.pulse(2); b.step(1000);
  CHECK(b.position == 1 && b.moves == 2);    // arrivée, et déjà repartie : la sortie était vue
  b.step(1500);
  CHECK(b.position == 2 && b.events == "started train_released switched done ");

  Bench c(with2(Sensor2Role::Release, automatic(1, 0)), 2);    // « 0 passage ensuite » : on attend quand même la sortie
  c.pulse(1); c.step(3400);
  CHECK(c.seq.waitingRelease());
  c.pulse(2); c.step(1400);
  CHECK(c.position == 2 && c.events == "started switched train_released done ");

  CircuitConfig k = with2(Sensor2Role::Release, automatic(1)); // sans retour : la sortie termine la séquence
  k.returnHome = false;
  Bench d(k, 2);
  d.pulse(1); d.step(3400); d.pulse(2); d.step(2100);
  CHECK(d.position == 1 && d.moves == 1 && !d.seq.inSequence() && d.events == "started switched train_released done ");

  Bench e(with2(Sensor2Role::Release, automatic(1)), 2);       // aimant arrêté sur la sortie : n'empêche rien
  e.pulse(2); e.step(100); e.pulse(1); e.step(3400);
  CHECK(e.position == 1);
}

static void entries() {
  printf("Cote d'arrivee\n");
  CircuitConfig k = automatic(1); k.entry = 1;                 // séquence seulement depuis LEFT
  Bench b(k, 2);
  b.pass(); b.step(4000); CHECK(b.moves == 0 && !b.seq.inSequence());
  CHECK(b.manual(1)); b.step(1300);
  b.pass(); b.step(3400); CHECK(b.position == 2 && b.seq.stage() == Stage::Leaving);

  CircuitConfig a = automatic(1); a.entry = 0;                 // côté libre, train en retard
  Bench c(a, 2);
  c.pass(); c.step(3400); c.step(31000);
  CHECK(c.position == 1 && c.events == "started switched timeout ");
  c.events.clear();
  c.pass(); c.step(3400);                    // il repart de la position où la table est restée
  CHECK(c.position == 2 && c.events == "started switched ");
}

static void queues() {
  printf("Files de messages\n");
  Sequencer s;
  CircuitConfig k = with2(Sensor2Role::Release);
  s.configure(k);
  for (uint32_t t = 1000; t < 20000; t += 1000) s.pulse(2, t);   // 19 faits sans jamais les lire
  int n = 0;
  while (s.takeEvent() != SeqEvent::None) n++;
  CHECK(n == 6);                             // la file garde les 6 premiers, sans déborder
  s.pulse(2, 30000);
  CHECK(s.takeEvent() == SeqEvent::Released && s.takeEvent() == SeqEvent::None);

  Sequencer p;
  p.configure(CircuitConfig());
  p.pulse(1, 1000); p.pulse(1, 2000); p.pulse(1, 3000);
  Direction d; n = 0;
  while (p.takePass(d)) n++;
  CHECK(n == 3 && p.count() == 3);           // aucun passage perdu entre deux lectures
  p.pulse(3, 4000); p.pulse(0, 5000);
  CHECK(p.count() == 3);                     // numéro de détecteur inconnu : ignoré
}

static void longChatter() {
  printf("Rebonds qui durent\n");
  Bench b(CircuitConfig(), 1);
  b.pass();
  for (int i = 0; i < 30; i++) { b.step(100); b.pass(); }      // 3 s de rebonds
  CHECK(b.seq.count() == 1 && b.seq.locked());
  b.step(1900); CHECK(b.seq.locked());       // le verrou court depuis le dernier rebond
  b.step(200); CHECK(!b.seq.locked());
}

static void zoneBranch() {
  printf("Second detecteur sur une seule branche du Y\n");
  CircuitConfig k = with2(Sensor2Role::Zone);
  k.branch = 2;                              // second détecteur sur la voie déviée (RIGHT)
  Bench b(k, 2);                             // table sur RIGHT : il est sur le trajet
  b.pulse(1); b.step(8000);
  CHECK(b.seq.inside() && b.seq.locked() && b.seq.count() == 0);
  b.pulse(2);
  CHECK(!b.seq.inside() && b.seq.count() == 1 && b.passes == "f");
  b.step(2100); CHECK(b.manual(1)); b.step(1300);

  b.pulse(1);                                // table sur LEFT : le train part sur l'autre branche
  CHECK(!b.seq.inside() && b.seq.count() == 2 && b.passes == "fu");   // compté tout de suite, sens inconnu
  b.step(1900); CHECK(b.seq.locked());
  b.step(200);  CHECK(!b.seq.locked());      // dégagé après le délai, comme avec un seul détecteur
  b.step(40000); CHECK(b.events.empty());    // et jamais de « train bloqué »
  b.pulse(2); b.step(100);                   // un train sur l'autre branche touche le détecteur : rien
  CHECK(!b.seq.locked() && !b.seq.inside() && b.seq.count() == 2);

  // Séquence « passage puis marche arrière » : le train arrive table sur RIGHT,
  // monte dans le spike, la table passe sur LEFT, il repart par l'autre branche.
  Bench c(with2(Sensor2Role::Zone, [] { CircuitConfig a = automatic(1); a.branch = 2; return a; }()), 2);
  c.pulse(1); c.step(600); c.pulse(2);       // traversée vers RIGHT, vue par les deux détecteurs
  CHECK(c.seq.stage() == Stage::Clearing && c.passes == "f");
  c.step(3400); CHECK(c.position == 1 && c.seq.stage() == Stage::Leaving);
  c.pulse(2); c.step(200);                   // il redescend devant le détecteur de RIGHT : table ailleurs, ignoré
  CHECK(!c.seq.inside() && c.seq.stage() == Stage::Leaving);
  c.step(800); c.pulse(1);                   // il repasse sur la voie commune : le passage attendu
  c.step(3400);
  CHECK(c.position == 2 && c.events == "started switched done " && c.passes == "fu");

  // Pendant que la table bouge, le second détecteur n'est sur aucun trajet.
  Bench d(k, 2);
  CHECK(d.manual(1)); d.step(300); d.pulse(2); d.step(100);
  CHECK(!d.seq.inside() && d.seq.count() == 0);
  CircuitConfig bad = k; bad.branch = 3; CHECK(!bad.valid());
}

static void emergencyStop() {
  printf("Arret d'urgence pendant une sequence\n");
  // Pendant le comptage : la séquence est abandonnée, le train garde le verrou.
  Bench b(automatic(2), 2);
  b.pass(); b.step(500);
  CHECK(b.seq.stage() == Stage::Counting);
  b.stop();
  CHECK(!b.seq.inSequence() && b.seq.trainPresent() && b.seq.locked());
  CHECK(b.events == "started cancelled ");
  b.release();
  CHECK(b.seq.locked() && !b.manual(1));     // réarmé : le train est toujours là
  b.step(60000);
  CHECK(b.moves == 0 && b.position == 2 && !b.seq.locked());   // la table n'a jamais bougé seule
  CHECK(b.seq.waitingFirstPass());
  b.pass(); b.step(3000);                                      // premier passage après le réarmement : pour rien
  CHECK(!b.seq.inSequence() && !b.seq.waitingFirstPass());
  b.pass(); b.step(3000); b.pass(); b.step(3400);              // ensuite, une séquence normale
  CHECK(b.position == 1 && b.moves == 1);

  // Le train repasse juste après le réarmement : il était déjà là, il ne lance rien.
  Bench c(automatic(1), 2);
  c.pass(); c.step(300); c.stop(); c.step(300); c.release(); c.step(300);
  CHECK(c.pass() && !c.seq.inSequence() && c.seq.locked());
  c.step(10000); CHECK(c.moves == 0 && !c.seq.locked());
  c.pass(); CHECK(c.seq.inSequence());       // la voie s'est libérée entre-temps : train suivant

  // Un train passe pendant l'arrêt : compté, verrouillé, mais aucune séquence, même après.
  Bench d(automatic(1), 2);
  d.stop(); d.step(5000);
  CHECK(d.pass() && d.seq.count() == 1 && d.seq.locked() && !d.seq.inSequence());
  d.release(); d.step(20000);
  CHECK(d.moves == 0 && d.events.empty());

  // Train entre les deux détecteurs : le verrou tient tout l'arrêt, et sa sortie ne lance rien.
  Bench e(with2(Sensor2Role::Zone, automatic(1)), 2);
  e.pulse(1); e.step(500); e.stop(); e.step(60000);
  CHECK(e.seq.inside() && e.seq.locked());
  e.release(); e.step(1000);
  CHECK(e.seq.inside() && e.seq.locked() && !e.manual(1));
  e.pulse(2); e.step(20000);
  CHECK(e.seq.count() == 1 && e.moves == 0 && !e.seq.locked());

  // Train vu à moitié : son passage est compté après le réarmement, sans lancer de séquence.
  Bench f(with2(Sensor2Role::Direction, automatic(1)), 2);
  f.pulse(1); f.step(100); f.stop(); f.step(100); f.release(); f.step(20000);
  CHECK(f.seq.count() == 1 && f.moves == 0 && !f.seq.inSequence());

  // À chaque étape suivante : abandon, et plus un mouvement après le réarmement.
  for (uint32_t at : {500u, 2500u, 4000u}) {                   // dégagement, changement de voie, attente du retour
    Bench g(automatic(1), 2);
    g.pass(); g.step(at); g.stop();
    int before = g.moves;
    CHECK(!g.seq.inSequence());
    g.step(3000); g.release(); g.step(60000);
    CHECK(g.moves == before && !g.seq.locked());
  }

  // Deux arrêts de suite, ou un arrêt sans séquence : rien de plus à dire.
  Bench h(automatic(1), 2);
  h.stop(); h.stop(); h.release(); h.step(100);
  CHECK(h.events.empty() && h.manual(1));

  // « La voie est libre » après le réarmement : la main est rendue.
  Bench i(with2(Sensor2Role::Zone, automatic(1)), 2);
  i.pulse(1); i.stop(); i.release(); i.seq.cancel(); i.step(10);
  CHECK(!i.seq.locked() && i.manual(1));
}

// Le train est là au réarmement, vu ou non : son départ ne lance jamais rien.
static void rearm() {
  printf("Rearmement : le train deja la ne lance rien\n");
  CircuitConfig any = automatic(1, 0); any.entry = 0;

  // Bouton de 2 à 5 s, train arrêté sur le détecteur : ce geste réarme seulement
  // (main.cpp n'appelle plus cancel). Le train repart, un second aimant passe.
  Bench a(any, 1);
  a.stop(); a.step(100); a.held = true; a.pass(); a.step(3000);
  a.release(); a.step(3000);
  CHECK(a.seq.trainPresent() && a.seq.waitingFirstPass() && !a.manual(2));
  a.held = false; a.step(600); a.held = true; a.pass(); a.step(100); a.held = false; a.step(4000);
  CHECK(a.moves == 0 && a.position == 1 && !a.seq.locked());
  a.pass(); a.step(3400); CHECK(a.moves == 1 && a.position == 2);   // le train suivant, lui, compte

  // Un second appui, une fois réarmé, déclare la voie libre : le passage suivant compte.
  Bench b(any, 1);
  b.pass(); b.stop(); b.step(3000); b.release(); b.step(100);
  CHECK(b.seq.locked());
  b.seq.cancel(); b.step(0);
  CHECK(!b.seq.locked() && !b.seq.waitingFirstPass());
  b.step(500); b.pass(); b.step(3400); CHECK(b.moves == 1);

  // Un seul détecteur, arrêt bien plus long que clearMs : le train n'est pas oublié.
  Bench c(automatic(1), 2);
  c.pass(); c.step(500); c.stop(); c.step(60000);
  CHECK(c.seq.trainPresent());
  c.release(); c.step(500);
  CHECK(c.seq.trainPresent() && !c.manual(1));                 // encore clearMs après le réarmement
  c.step(30000); CHECK(!c.seq.locked() && c.seq.waitingFirstPass());
  CHECK(c.pass() && !c.seq.inSequence());                      // il repart longtemps après : rien
  c.step(10000); CHECK(c.moves == 0 && c.position == 2 && !c.seq.waitingFirstPass());
  c.pass(); CHECK(c.seq.inSequence());

  // Train passé longtemps avant l'arrêt, donc invisible, mais arrêté sur la table : pareil.
  Bench d(any, 1);
  d.seq.setMode(CircuitMode::Manual); d.pass(); d.step(10000); d.seq.setMode(CircuitMode::Auto);
  CHECK(!d.seq.locked());
  d.stop(); d.step(5000); d.release(); d.step(5000);
  d.pass(); d.step(10000); CHECK(d.moves == 0);
  d.pass(); d.step(3400); CHECK(d.moves == 1);

  // Une impulsion datant de l'arrêt mais lue juste après le réarmement n'est pas « le premier passage ».
  Bench e(any, 1);
  e.stop(); e.step(1000);
  e.stopped = false; e.seq.halt(false); e.seq.pulse(1, e.now - 1); e.step(10000);
  CHECK(!e.seq.locked() && e.seq.waitingFirstPass());
  e.pass(); e.step(10000); CHECK(e.moves == 0);

  // Voie déclarée libre pendant l'arrêt : le réarmement remet l'attente.
  Bench f(any, 1);
  f.pass(); f.stop(); f.seq.cancel(); f.step(100); f.release(); f.step(100);
  CHECK(!f.seq.locked() && f.seq.waitingFirstPass());
  f.pass(); f.step(10000); CHECK(f.moves == 0);

  // Un ordre manuel passe pendant l'attente, et ne la lève pas.
  Bench g(any, 1);
  g.stop(); g.release(); g.step(100);
  CHECK(g.manual(2)); g.step(2000); CHECK(g.position == 2 && g.seq.waitingFirstPass());
  g.pass(); g.step(10000); CHECK(g.moves == 0 && g.position == 2);

  // Second arrêt pendant le premier passage : on repart de zéro.
  Bench h(any, 1);
  h.stop(); h.release(); h.step(100); h.pass(); h.step(100); h.stop(); h.step(5000); h.release(); h.step(10000);
  CHECK(h.seq.waitingFirstPass());
  h.pass(); h.step(10000); CHECK(h.moves == 0);

  // En manuel, rien n'est annoncé ; repassé en automatique, l'attente tient toujours.
  Bench i(any, 1);
  i.stop(); i.seq.setMode(CircuitMode::Manual); i.release(); i.step(100);
  CHECK(!i.seq.waitingFirstPass());
  i.seq.configure(any); i.step(100); CHECK(i.seq.waitingFirstPass());
  i.pass(); i.step(10000); CHECK(i.moves == 0);

  // Sans arrêt d'urgence, rien ne change : le premier passage compte.
  Bench j(any, 1);
  CHECK(!j.seq.waitingFirstPass()); j.pass(); j.step(3400); CHECK(j.moves == 1);

  // Côte à côte : le train vu à moitié à l'arrêt, compté au réarmement, n'est pas le premier passage.
  Bench k(with2(Sensor2Role::Direction, any), 1);
  k.pulse(1); k.step(100); k.stop(); k.step(100); k.release(); k.step(10000);
  CHECK(k.seq.count() == 1 && k.seq.waitingFirstPass());
  k.pulse(2); k.step(60); k.pulse(1); k.step(10000); CHECK(k.moves == 0);
}

static void modeWhileStopped() {
  printf("Changer de mode pendant un arret d'urgence\n");
  CHECK(configRefusal(false, false, false) == nullptr);        // hors arrêt : comme avant
  CHECK(!strcmp(configRefusal(false, true, true), "busy"));
  CHECK(configRefusal(true, false, true) == nullptr);          // arrêté : le mode seul
  CHECK(configRefusal(true, true, true) == nullptr);           // même avec un train sur l'aiguillage
  CHECK(!strcmp(configRefusal(true, false, false), "stopped"));
  CHECK(!strcmp(configRefusal(true, true, false), "stopped"));

  Bench b(with2(Sensor2Role::Zone, automatic(1)), 2);
  b.pulse(1); b.step(200); b.stop();
  b.seq.setMode(CircuitMode::Manual); b.step(10000);
  CHECK(b.seq.config().mode == CircuitMode::Manual && b.seq.config().before == 1);
  CHECK(b.seq.inside() && b.seq.locked());   // le train n'est pas oublié
  b.seq.setMode(CircuitMode::Auto); b.release(); b.step(5000);
  CHECK(b.seq.config().mode == CircuitMode::Auto && b.seq.locked() && b.moves == 0);
  b.pulse(2); b.step(10000);
  CHECK(b.moves == 0 && !b.seq.locked());
}

static void admission() {
  printf("Tri des ordres\n");
  SeenIds seen;
  CHECK(admit(seen, "x", "get_state") == Admission::Execute);
  CHECK(admit(seen, "x", "get_state") == Admission::Duplicate);
  CHECK(admit(seen, "x", "stop") == Admission::Stop);          // l'arrêt passe avec un numéro déjà vu
  CHECK(admit(seen, "x", "stop") == Admission::Stop);          // et autant de fois qu'on le demande
  CHECK(admit(seen, "x", "release_stop") == Admission::Duplicate);
  CHECK(admit(seen, "y", "stop") == Admission::Stop);
  std::string id40(40, 'a'), id41(41, 'a');
  CHECK(admit(seen, id40.c_str(), "get_state") == Admission::Execute);
  CHECK(admit(seen, id40.c_str(), "get_state") == Admission::Duplicate);
  CHECK(admit(seen, id41.c_str(), "get_state") == Admission::TooLong);
  CHECK(admit(seen, id41.c_str(), "stop") == Admission::Stop);
  CHECK(admit(seen, "", "get_state") == Admission::Execute && admit(seen, "", "get_state") == Admission::Execute);
  CHECK(admit(seen, "z", "stopper") == Admission::Execute);
  for (char c = '0'; c < '8'; c++) { char s[2] = {c, 0}; seen.seen(s); }
  CHECK(admit(seen, "x", "get_state") == Admission::Execute);  // la mémoire garde les huit derniers
}

static void codeGuard() {
  printf("Essais de code d'appairage\n");
  CodeGuard g;
  uint32_t now = 0xFFFFFFFFu - 9000;         // le compteur de temps repasse par zéro pendant l'essai
  CHECK(!g.waiting() && !g.locked());
  g.wrong(now); CHECK(g.waiting() && !g.locked());
  g.tick(now + 1999); CHECK(g.waiting());
  g.tick(now + 2000); CHECK(!g.waiting());
  g.right();
  for (int i = 1; i <= 9; i++) { g.wrong(now); CHECK(g.waiting() && !g.locked()); now += 2000; g.tick(now); CHECK(!g.waiting()); }
  g.wrong(now);
  CHECK(g.locked() && g.secondsLeft(now) == 300);
  g.tick(now + 299999); CHECK(g.locked() && g.secondsLeft(now + 299999) == 1);
  g.tick(now + 300000); CHECK(!g.locked() && !g.waiting() && g.secondsLeft(now + 300000) == 0);
  now += 300000;
  g.wrong(now); CHECK(g.waiting() && !g.locked());             // dix nouveaux essais
  g.right(); CHECK(!g.waiting());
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
  c.sensor2 = (Sensor2Role)4; CHECK(!c.valid()); c.sensor2 = Sensor2Role::Off;
  c.clearMs = 299; CHECK(!c.valid()); c.clearMs = 300; c.minGapMs = 300; CHECK(c.valid());
  c.clearMs = 15000; CHECK(c.valid()); c.clearMs = 15001; CHECK(!c.valid()); c.clearMs = 2000;
  c.minGapMs = 49; CHECK(!c.valid()); c.minGapMs = 50; CHECK(c.valid());
  c.minGapMs = 5000; CHECK(!c.valid());      // plus long que le dégagement : refusé
  c.clearMs = 5000; CHECK(c.valid()); c.minGapMs = 5001; CHECK(!c.valid()); c.minGapMs = 400; c.clearMs = 2000;
  c.timeoutS = 4; CHECK(!c.valid()); c.timeoutS = 5; CHECK(c.valid()); c.timeoutS = 600; CHECK(c.valid()); c.timeoutS = 601; CHECK(!c.valid()); c.timeoutS = 30;
  c.pairMs = 99; CHECK(!c.valid()); c.pairMs = 100; CHECK(c.valid()); c.pairMs = 5000; CHECK(c.valid()); c.pairMs = 5001; CHECK(!c.valid()); c.pairMs = 1000;
  c.before = 1; CHECK(c.valid()); c.before = 9; CHECK(c.valid()); c.after = 9; CHECK(c.valid());
  c.mode = (CircuitMode)7; CHECK(!c.valid());
}

int main() {
  classic(); rollback(); rollbackNoReturn(); wrongSide(); swing(); spikeBehind(); alternate();
  secondSensorOff(); zone(); zoneTurnedBack(); zoneStuck(); zoneSequence(); direction(); directionOneSensorDead(); release();
  bounce();
  latePass(); timeouts(); failAndCancel(); wraparound();
  longIdle(); heldSensor(); pulsesWhileMoving(); cancelEverywhere(); moveTrouble();
  zoneBranch(); zoneHard(); directionHard(); releaseHard(); entries(); queues(); longChatter(); limits();
  emergencyStop(); rearm(); modeWhileStopped(); admission(); codeGuard();
  printf("\n%d verifications, %d echec(s)\n", checks, failures);
  return failures ? 1 : 0;
}
