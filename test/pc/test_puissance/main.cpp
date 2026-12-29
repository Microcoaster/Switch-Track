// Tout ensemble : des centaines de scénarios au hasard. À chaque milliseconde la
// carte simulée vérifie ce qui ne doit jamais arriver (simulation.h, watch()).
#include "../essai.h"
#include "../simulation.h"

static uint32_t seed;
static uint32_t hasard(uint32_t n) { seed = seed * 1664525u + 1013904223u; return (seed >> 8) % n; }

ESSAI("deux cents scenarios au hasard : jamais pont et charge ensemble, jamais plus de 6 V") {
  int clean = 0, moves = 0, charges = 0;
  for (uint32_t s = 1; s <= 200; s++) {
    seed = s * 7919;
    Banc b(hasard(2));
    b.carte.cells(2.8 + hasard(140) / 100.0, 2.8 + hasard(140) / 100.0);
    b.carte.verin.position = hasard(101) / 100.0;
    b.carte.verin.load = hasard(100) / 10.0;
    b.start();
    for (int i = 0; i < 60; i++) {
      switch (hasard(12)) {
        case 0: b.carte.usb = !b.carte.usb; break;
        case 1: b.carte.verin.connected = !b.carte.verin.connected; break;
        case 2: b.carte.verin.stuckAt = hasard(2) ? 0.5 : -1; break;
        case 3: b.carte.driverFault = hasard(4) == 0; break;
        case 4: b.carte.efuseFault = hasard(4) == 0; break;
        case 5: b.power.setStopped(hasard(3) == 0, b.carte.now); break;
        case 6: b.carte.hot = hasard(3) == 0; break;
        case 7: b.power.setUpdating(hasard(5) == 0); break;
        default: if (b.power.startMove(hasard(2) ? Side::Left : Side::Right, hasard(2), b.carte.now)) moves++;
      }
      b.run(1 + hasard(6000));
      if (b.charging()) charges++;
    }
    // On calme tout : la carte doit finir au repos.
    b.run(20000);
    if (b.atRest() && b.carte.sain()) clean++;
  }
  printf("  (%d mouvements, charge en cours %d fois)\n", moves, charges);
  CHECK(clean == 200);
  CHECK(moves > 500);
  CHECK(charges > 100);
}
ESSAI("au demarrage, pont au repos et charge interdite avant toute decision") {
  Banc b(true);
  b.carte.en1 = b.carte.en2 = true;      // broches restees actives apres un redemarrage
  b.carte.cmd = bridgeDrive(true, 0);
  b.start();
  CHECK(b.atRest());
  CHECK(!b.carte.en1 && !b.carte.en2);
}
ESSAI("tout couper ecrit les broches meme si la logique les croit deja au repos") {
  Banc b(true);
  b.run(100);
  b.carte.en1 = b.carte.en2 = true;
  b.power.allOff(ActuatorFault::Watchdog, b.carte.now);
  CHECK(!b.carte.en1 && !b.carte.en2);
  CHECK(b.atRest());
}
ESSAI("defaut du fusible : signale dans l'etat, efface quand il disparait") {
  Banc b;
  b.run(1500);
  b.carte.efuseFault = true;
  b.run(100);
  CHECK(b.power.status().efuseFault);
  b.carte.efuseFault = false;
  b.run(100);
  CHECK(!b.power.status().efuseFault);
}
ESSAI("la carte vit sur ses accus mais n'en voit pas : mesure en panne, pas de mouvement") {
  Banc b;
  b.carte.gainCell = 0.05;
  b.run(1500);
  CHECK_TEXTE(b.power.refusal(), "battery_fault");
}
