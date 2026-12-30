// Les capteurs de position : le courant et le contact doivent dire la même chose.
#include "../essai.h"
#include "../simulation.h"

static std::unique_ptr<Banc> avec(bool presents = true) {
  auto b = std::make_unique<Banc>();
  b->power.setSensors(presents);
  b->run(1500);
  return b;
}
static const char *vu(const Banc &b, Side s) { return actuatorFaultName(b.power.positionFault(s)); }

ESSAI("contacts presents et justes : arrivee confirmee, dans les deux sens, sans perdre de temps") {
  auto b = avec();
  for (int i = 0; i < 10; i++) {
    uint32_t t = b->carte.now;
    CHECK_TEXTE(b->move(i % 2 ? Side::Left : Side::Right, true), "ok");
    CHECK(b->carte.now - t < 2500);
    CHECK(b->power.status().contact == (i % 2 ? Contact::Left : Contact::Right));
    b->run(1000);
    CHECK_TEXTE(vu(*b, i % 2 ? Side::Left : Side::Right), "");
  }
  CHECK(b->carte.sain());
}
ESSAI("capteurs absents (reglage d'usine) : les contacts ne sont pas lus") {
  auto b = avec(false);
  b->carte.contact[0] = b->carte.contact[1] = 1;
  CHECK_TEXTE(b->move(Side::Right, true), "ok");
  b->run(2000);
  CHECK_TEXTE(vu(*b, Side::Left), "");
  CHECK(b->power.status().contact == Contact::Unknown && !b->power.status().sensors);
}
ESSAI("le courant dit arrive, le contact ne se ferme pas : defaut apres une demi-seconde") {
  auto b = avec();
  b->carte.contact[1] = 0;
  CHECK_TEXTE(b->move(Side::Right, true), "position_not_reached");
  CHECK(b->carte.verin.position > 0.98 && b->atRest());
  CHECK(b->power.status().contact == Contact::Between);
}
ESSAI("table arretee trop tot par une fin de course deplacee : le contact le voit, pas le courant") {
  auto sans = avec(false), vrai = avec();
  sans->carte.verin.endRight = vrai->carte.verin.endRight = 0.5;
  CHECK_TEXTE(sans->move(Side::Right, true), "ok");
  CHECK_TEXTE(vrai->move(Side::Right, true), "position_not_reached");
}
ESSAI("contacts echanges, ou table restee de l'autre cote : defaut") {
  auto b = avec();
  b->carte.contact[0] = 1;          // le contact de gauche reste ferme
  b->carte.contact[1] = 0;
  CHECK_TEXTE(b->move(Side::Right, true), "position_not_reached");
}
ESSAI("les deux contacts fermes : panne de capteur") {
  auto b = avec();
  b->carte.contact[0] = 1;
  CHECK_TEXTE(b->move(Side::Right, true), "position_sensor_fault");
  CHECK_TEXTE(contactName(b->power.status().contact), "fault");
  CHECK_TEXTE(vu(*b, Side::Right), "position_sensor_fault");
}
ESSAI("un defaut du verin reste celui du verin, meme si le contact est ferme") {
  auto b = avec();
  b->carte.verin.connected = false;
  b->carte.contact[1] = 1; b->carte.contact[0] = 0;
  CHECK_TEXTE(b->move(Side::Right, true), "no_current");
}
ESSAI("table deplacee a la main, au repos : signale apres une demi-seconde, pas avant") {
  auto b = avec();
  CHECK_TEXTE(b->move(Side::Right, true), "ok");
  b->run(1000);
  b->carte.verin.position = 0.5;
  b->run(400);
  CHECK_TEXTE(vu(*b, Side::Right), "");
  b->run(200);
  CHECK_TEXTE(vu(*b, Side::Right), "position_lost");
}
ESSAI("un contact qui rebondit ou un parasite court ne disent rien") {
  auto b = avec();
  CHECK_TEXTE(b->move(Side::Right, true), "ok");
  b->run(1000);
  for (int i = 0; i < 40; i++) {
    b->carte.contact[1] = 0; b->run(10);
    b->carte.contact[1] = -1; b->run(100);
    CHECK_TEXTE(vu(*b, Side::Right), "");
  }
}
ESSAI("arret d'urgence pendant l'attente du contact : le mouvement finit en « stopped »") {
  auto b = avec();
  b->carte.contact[1] = 0;
  b->power.startMove(Side::Right, true, b->carte.now);
  while (b->carte.verin.position < 0.99 || !b->atRest()) b->run(1);
  b->run(20);
  CHECK(b->power.busy());
  b->power.setStopped(true, b->carte.now);
  bool ok = true;
  CHECK(!b->power.busy() && b->power.takeFinished(ok) && !ok);
  CHECK_TEXTE(actuatorFaultName(b->power.fault()), "stopped");
}
ESSAI("sur USB, la charge ne reprend qu'une fois l'arrivee confirmee") {
  Banc b(true);
  b.carte.cells(3.8, 3.8);
  b.power.setSensors(true);
  b.run(12000);
  CHECK(b.charging());
  CHECK_TEXTE(b.move(Side::Right, true), "ok");
  b.run(3000);
  CHECK(b.charging());
  CHECK(b.carte.sain());
}
