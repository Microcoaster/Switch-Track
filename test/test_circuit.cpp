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
  std::string events;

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
      for (SeqEvent e; (e = seq.takeEvent()) != SeqEvent::None;) events += std::string(seqEventName(e) + 9) + " ";
      if ((int32_t)(now - end) >= 0) break;
    }
  }
  bool pass() { bool c = seq.pass(now); step(0); return c; }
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
  c.timeoutS = 2; CHECK(!c.valid());
}

int main() {
  classic(); rollback(); rollbackNoReturn(); wrongSide(); swing(); spikeBehind(); alternate(); bounce();
  latePass(); timeouts(); failAndCancel(); wraparound(); limits();
  printf("\n%d verifications, %d echec(s)\n", checks, failures);
  return failures ? 1 : 0;
}
