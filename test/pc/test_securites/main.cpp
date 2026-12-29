// Les garde-fous : broches, boutons, voyants.
#include "../essai.h"
#include "../../../src/pin_rules.h"
#include "../../../src/button.h"
#include "../../../src/lights.h"
#include "../../../src/image_tag.h"
namespace kit {
#include "../../../src/board_devkit.h"
}
#undef MC_BOARD_NAME
namespace carte {
#include "../../../src/board_v1.h"
}
#include <algorithm>
#include <set>
#include <string>

// ---- Broches ----
ESSAI("carte v1.0 : aucun voyant sur une broche du verin ou de la charge") {
  using namespace carte::Board;
  for (int pin : {LED_LINK, LED_TRAIN, LED_ERR, LED_LEFT, LED_RIGHT, BTN_SWITCH, BTN_LEFT, BTN_RIGHT, SENSOR_1, SENSOR_2}) CHECK(!v1PowerPin(pin));
  for (int pin : {BRIDGE_IN1, BRIDGE_IN2, BRIDGE_NSLEEP, CHARGE_EN1, CHARGE_EN2}) CHECK(v1PowerPin(pin));
}
ESSAI("programme du kit mis par erreur sur une carte v1.0 : aucune sortie sur le verin, la charge reste bloquee") {
  using namespace kit::Board;
  for (int pin : {LED_TRAIN, LED_ERR, LED_LEFT, LED_RIGHT}) CHECK(kitOutputOk(pin, false));
  CHECK(kitOutputOk(LED_LINK, true));
  std::set<int> out{LED_LINK, LED_TRAIN, LED_ERR, LED_LEFT, LED_RIGHT};
  for (int pin : {carte::Board::BRIDGE_IN1, carte::Board::BRIDGE_IN2, carte::Board::BRIDGE_NSLEEP}) CHECK(!out.count(pin));
  CHECK(!out.count(carte::Board::CHARGE_EN1));   // sans IO17, IO2 seule n'autorise pas la charge
  // La regle refuse bien l'ancien brochage, et IO2 pour tout autre voyant.
  CHECK(!kitOutputOk(26, false) && !kitOutputOk(27, false) && !kitOutputOk(2, false) && !kitOutputOk(17, true));
}
ESSAI("kit : ses broches sont libres et sures au demarrage de l'ESP32") {
  using namespace kit::Board;
  std::set<int> used;
  for (int pin : {BTN_SWITCH, SENSOR_1, SENSOR_2, LED_LINK, LED_LEFT, LED_RIGHT}) { CHECK(used.insert(pin).second); CHECK(pin != 12 && !(pin >= 6 && pin <= 11)); }
}
ESSAI("carte v1.0 : chaque broche ne sert qu'une fois, et aucune n'est interdite") {
  using namespace carte::Board;
  std::set<int> used;
  for (int pin : {BRIDGE_IN1, BRIDGE_IN2, BRIDGE_NSLEEP, BRIDGE_N_FAULT, BRIDGE_CURRENT, CHARGE_EN1, CHARGE_EN2, CHARGE_STAT, VBAT_SENSE, CELL_SENSE,
                  EFUSE_N_FAULT, ON_USB, BTN_SWITCH, BTN_LEFT, BTN_RIGHT, SENSOR_1, SENSOR_2, LED_LINK, LED_TRAIN, LED_ERR, LED_LEFT, LED_RIGHT}) {
    CHECK(used.insert(pin).second);
    CHECK(pin != 12 && !(pin >= 6 && pin <= 11));
  }
}

// ---- Boutons ----
struct Doigt {
  Button b;
  uint32_t now = 1000;
  std::string seen;
  void hold(bool down, uint32_t ms) {
    for (uint32_t end = now + ms; now < end; now += 5) {
      Press p = b.update(down, now);
      if (p != Press::None) seen += p == Press::Short ? "court " : p == Press::Clear ? "voie-libre " : p == Press::Setup ? "reglage " : "efface ";
    }
  }
};
ESSAI("bouton : chaque duree d'appui a son geste") {
  struct { uint32_t ms; const char *want; } cas[] = {{100, "court "}, {1500, "court "}, {3000, "voie-libre "}, {7000, "reglage "}, {12000, "efface "}};
  for (auto &c : cas) { Doigt d; d.hold(false, 100); d.hold(true, c.ms); d.hold(false, 200); CHECK_TEXTE(d.seen, c.want); }
}
ESSAI("bouton : les rebonds ne font qu'un appui, les parasites aucun") {
  Doigt d;
  d.hold(false, 100);
  for (int i = 0; i < 5; i++) { d.hold(true, 5); d.hold(false, 5); }
  d.hold(true, 200);
  for (int i = 0; i < 5; i++) { d.hold(false, 5); d.hold(true, 5); }
  d.hold(false, 200);
  CHECK_TEXTE(d.seen, "court ");
  Doigt p;
  p.hold(false, 100);
  for (int i = 0; i < 50; i++) { p.hold(true, 15); p.hold(false, 100); }
  CHECK_TEXTE(p.seen, "");
}
ESSAI("bouton coince a l'allumage : rien n'est jamais efface") {
  Doigt d;
  d.hold(true, 60000);
  CHECK_TEXTE(d.seen, "");
  d.hold(false, 200); d.hold(true, 100); d.hold(false, 100);
  CHECK_TEXTE(d.seen, "court ");
}
ESSAI("programme occupe ailleurs pendant l'appui : l'appui est ignore") {
  Doigt d;
  d.hold(false, 100); d.hold(true, 100);
  d.now += 11000;
  d.hold(true, 500); d.hold(false, 200);
  CHECK_TEXTE(d.seen, "");
}

// ---- Voyants ----
static LightsInput base() { LightsInput i; i.now = 160; i.online = true; i.position = Position::Left; return i; }
ESSAI("voyants : relie, voie de gauche") {
  Lights l = lightsFor(base());
  CHECK(l.link && l.left && !l.right && !l.err && !l.train);
}
ESSAI("voyants : arret d'urgence, gauche et droite clignotent ensemble") {
  LightsInput i = base(); i.stopped = true;
  Lights a = lightsFor(i); i.now += 150; Lights b = lightsFor(i);
  CHECK(a.left == a.right && b.left == b.right && a.left != b.left);
}
ESSAI("voyants : en mouvement, seule la voie visee clignote") {
  LightsInput i = base(); i.moving = true; i.position = Position::Unknown; i.target = Position::Right;
  Lights a = lightsFor(i); i.now += 150; Lights b = lightsFor(i);
  CHECK(!a.left && !b.left && a.right != b.right);
}
ESSAI("voyants : defaut fixe, accus faibles par eclairs, train present") {
  LightsInput i = base(); i.fault = true; i.train = true;
  CHECK(lightsFor(i).err && lightsFor(i).train);
  i = base(); i.batteryLow = true;
  int on = 0; for (i.now = 0; i.now < 2000; i.now += 10) on += lightsFor(i).err;
  CHECK(on == 10);
}

// ---- Chaque carte a son programme ----
static std::string carteDe(const std::string &programme, size_t morceau) {
  ImageTag t;
  for (size_t i = 0; i < programme.size(); i += morceau) t.feed((const uint8_t *)programme.data() + i, std::min(morceau, programme.size() - i));
  return t.board();
}
ESSAI("etiquette du programme : trouvee meme coupee entre deux morceaux") {
  // Comme un vrai programme : la marque seule y est aussi, dans le code qui la cherche.
  std::string p = std::string("\xE9MCMC-BO") + "MC-BOARD=" + std::string(1, '\0') + "xxMC-BOARD=;MC-BOARD=UN;MMC-BOARD=v1.0;zzMC-BOARD=devkit;";
  for (size_t n = 1; n < 40; n++) CHECK_TEXTE(carteDe(p, n), "v1.0");
  CHECK_TEXTE(carteDe("MC-BOARD=unnombeaucouptroplong;", 7), "");
  CHECK_TEXTE(carteDe("rien", 7), "");
}
ESSAI("mise a jour : jamais le programme d'une autre carte") {
  CHECK(imageFits("v1.0", "v1.0") && !imageFits("devkit", "v1.0"));
  CHECK(!imageFits("", "v1.0"));                                   // un vieux programme du kit
  CHECK(imageFits("devkit", "devkit") && imageFits("", "devkit") && !imageFits("v1.0", "devkit"));
}
