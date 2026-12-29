// Le vrai code du pilote contre toute la famille de vérins : courants, vitesse,
// tension, froid, chaud, erreurs de mesure. Tirages à graine fixe : le même numéro
// redonne toujours le même vérin. Bornes : docs/verin-simulation.md.
#include "../essai.h"
#include "../simulation.h"

static const uint32_t TIRAGES = 250;
// Au-delà, le vérin manque de force pour partir à coup sûr : hors du domaine promis.
static const double FORCE_MAX = 0.7;

struct Bilan { int faits = 0, bons = 0, forces = 0; };
// Joue la même scène avec chaque vérin. `attendu` : le résultat exigé.
static Bilan balaye(const char *attendu, bool deLAutreBout, void (*scene)(Verin &)) {
  Bilan r;
  for (uint32_t n = 1; n <= TIRAGES; n++) {
    Banc b;
    monte(b, tirage(n));
    scene(b.carte.verin);
    b.run(1500);
    if (b.power.refusal()) continue;          // accus trop bas pour bouger : refus normal
    double d = decollage(b);
    std::string got = b.move(Side::Right, deLAutreBout);
    if (d > FORCE_MAX) { r.forces++; continue; }
    r.faits++;
    if (got == attendu && b.atRest()) r.bons++;
    else printf("- tirage %u : %s au lieu de %s (decollage %.2f)\n", n, got.c_str(), attendu, d);
  }
  return r;
}
static void tous(const Bilan &r) {
  printf("  (%d verins, plus %d hors domaine)\n", r.faits, r.forces);
  CHECK(r.bons == r.faits);
  CHECK(r.faits > (int)TIRAGES * 8 / 10);
}

ESSAI("le modele redonne les chiffres des fiches : vitesse, courant a vide, courant bloque") {
  for (double volts : {6.0, 4.8}) {
    Verin v;
    v.load = 0;
    v.run(0.3, volts, true, 0, 1000);
    double from = v.position;
    v.run(0.3, volts, true, 0, 1000);
    double mms = (v.position - from) * v.type.course / 0.3;
    if (volts == 6.0) { CHECK(mms > 24 && mms < 31); CHECK(v.amps > 0.05 && v.amps < 0.07); }
    else CHECK(mms > 18 && mms < 25);
    v.stuckAt = v.position + 0.01;
    v.run(0.3, volts, true, 0, 1000);
    CHECK(std::fabs(v.amps - v.stallAmps(volts)) < 0.02);
  }
}
ESSAI("le modele : en butee le verin se coupe seul, et sa diode le laisse repartir") {
  Verin v;
  v.run(2, 6, true, 0, 1000);
  CHECK(v.position >= 1 && v.amps == 0);
  v.run(0.005, 6, true, 1000, 0);
  CHECK(v.amps < -0.1);
  v.run(2, 6, true, 1000, 0);
  CHECK(v.position <= 0 && v.amps == 0);
}
ESSAI("la limite de courant de la carte tient : jamais plus de 1,2 A") {
  Verin v;
  v.type.bloque = 1.6; v.type.henrys = 0.0003; v.stuckAt = 0.0001;
  double top = 0;
  for (int i = 0; i < 2000; i++) { v.run(50e-6, 8.4, true, 290, 1000); top = std::max(top, std::fabs(v.amps)); }
  CHECK(top > 0.9 && top < 1.2);
}
ESSAI("arrivee detectee, aucun faux blocage au pic de demarrage") { tous(balaye("ok", true, [](Verin &) {})); }
ESSAI("deja en butee : reconnu") { tous(balaye("ok", false, [](Verin &v) { v.position = 1; })); }
ESSAI("table coincee des le depart : detectee") { tous(balaye("stalled", true, [](Verin &v) { v.stuckAt = 0.0001; })); }
ESSAI("table coincee au milieu : detectee") { tous(balaye("stalled", true, [](Verin &v) { v.stuckAt = 0.5; })); }
ESSAI("fin de course en panne, le verin force en butee : detecte") { tous(balaye("stalled", true, [](Verin &v) { v.limitSwitchDead = true; })); }
ESSAI("fil debranche avant le depart : detecte") { tous(balaye("no_current", true, [](Verin &v) { v.connected = false; })); }
ESSAI("fil coupe au debut de la course : jamais une arrivee") { tous(balaye("wire_lost", true, [](Verin &v) { v.cutAt = 0.1; })); }
ESSAI("fil coupe pres de la fin : jamais une arrivee") { tous(balaye("wire_lost", true, [](Verin &v) { v.cutAt = 0.95; })); }
