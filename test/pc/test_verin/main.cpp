// Le vérin : départ, arrivée, et tous ses défauts, avec un vérin simulé.
#include "../essai.h"
#include "../simulation.h"

ESSAI("sur accus pleins, la table va de gauche a droite et l'arrivee est reconnue") {
  Banc b;
  b.carte.cells(4.18, 4.18);
  CHECK_TEXTE(b.move(Side::Right, true), "ok");
  CHECK(b.carte.verin.position > 0.99);
  CHECK(b.atRest());
  CHECK(b.power.report().peakMa > 200);
  CHECK(b.power.report().checks == 1);   // une seule verification, a l'arrivee
  CHECK(b.power.report().runMs > 900 && b.power.report().runMs < 1600);
  CHECK(b.carte.sain());
}
ESSAI("et de droite a gauche") {
  Banc b;
  b.carte.verin.position = 1;
  CHECK_TEXTE(b.move(Side::Left, true), "ok");
  CHECK(b.carte.verin.position < 0.01);
  CHECK(b.carte.sain());
}
ESSAI("USB branche avec des accus : 6 V aussi, quelle que soit la prise") {
  for (UsbPort p : {UsbPort::Weak, UsbPort::Medium, UsbPort::Strong}) {
    Banc b(true);
    b.carte.port = p;
    CHECK_TEXTE(b.move(Side::Right, true), "ok");
    CHECK(b.carte.verin.position > 0.99);
    CHECK(b.power.report().onUsb && b.power.report().port == p);
    CHECK(b.power.report().limitMv == 6000);
    CHECK(b.carte.maxMeanVolts > 5.7 && b.carte.maxMeanVolts < 6.2);
    CHECK(b.carte.sain());
  }
}
ESSAI("sur une prise de 3 A sans accus : 5 V, la table arrive") {
  Banc b(true);
  b.carte.packPresent = false;
  CHECK_TEXTE(b.move(Side::Right, true), "ok");
  CHECK(b.carte.verin.position > 0.99);
  CHECK(b.power.report().limitMv == 5000);
  CHECK(b.carte.maxMeanVolts < 5.15);
  CHECK(b.carte.sain());
}
ESSAI("cent allers-retours de suite") {
  Banc b;
  b.carte.cells(4.0, 4.0);
  int good = 0;
  for (int i = 0; i < 100; i++) good += b.move(i % 2 ? Side::Left : Side::Right, true) == "ok";
  CHECK(good == 100);
  CHECK(b.carte.sain());
}
ESSAI("le verin ne recoit jamais plus de 6 V en moyenne, meme accus pleins") {
  for (double v : {3.55, 3.8, 4.0, 4.2}) {
    Banc b;
    b.carte.cells(v, v);
    CHECK_TEXTE(b.move(Side::Right, true), "ok");
    CHECK(b.carte.maxMeanVolts < 6.1);
    CHECK(b.carte.sain());
  }
}
ESSAI("part du temps : tension visee sur BUS mesure, prudente si la mesure est folle") {
  CHECK(dutyLimit(8400, 6000) == 714);
  CHECK(dutyLimit(6400, 6000) == 937);
  CHECK(dutyLimit(6400, 5000) == 781);
  CHECK(dutyLimit(6400, 4000) == 625);
  CHECK(dutyLimit(5800, 6000) == 1000);      // un BUS sous 6 V : rien a reduire
  CHECK(dutyLimit(0, 6000) == 705);          // mesure impossible : 8,5 V supposes
  CHECK(dutyLimit(20000, 6000) == 705);
  // Jamais 100 % au-dessus de 6 V, quelle que soit la source.
  for (uint16_t bus = 6010; bus <= 8800; bus += 10) for (uint16_t v : {4000, 5000, 6000}) CHECK(dutyLimit(bus, v) < 1000 && (uint32_t)dutyLimit(bus, v) * bus / 1000 <= v);
}
ESSAI("pendant les temps morts le verin est freine, dans les deux sens") {
  BridgeCommand l = bridgeDrive(true, 700), r = bridgeDrive(false, 700);
  CHECK(l.in1 == 1000 && l.in2 == 300);
  CHECK(r.in1 == 300 && r.in2 == 1000);
  CHECK(bridgeDrive(true, 0).in1 == 1000 && bridgeDrive(true, 0).in2 == 1000);
  CHECK(bridgeDrive(true, 5000).in2 == 0);
}
ESSAI("le depart est progressif, apres le temps de reveil du pont") {
  Banc b;
  b.run(1500);
  b.power.startMove(Side::Left, false, b.carte.now);
  b.carte.verin.position = 1;
  b.run(3);
  CHECK(b.carte.cmd.awake && b.carte.cmd.in1 == 0 && b.carte.cmd.in2 == 0);
  b.run(14);      // l'impulsion de verification est passee, la montee commence
  int early = b.carte.cmd.in1 - b.carte.cmd.in2;
  b.run(200);
  int late = b.carte.cmd.in1 - b.carte.cmd.in2;
  CHECK(early >= 300 && early < 400);
  CHECK(late > 700);
}
ESSAI("le sens peut etre inverse par reglage") {
  Banc b;
  ActuatorConfig c;
  c.invert = true;
  CHECK(b.power.configure(c));
  b.carte.verin.position = 0;
  CHECK_TEXTE(b.move(Side::Left, true), "ok");   // cable a l'envers : la gauche est a l'autre bout
  CHECK(b.carte.verin.position > 0.99);
}
ESSAI("verin debranche : reconnu, jamais pris pour une arrivee") {
  Banc b;
  b.carte.verin.connected = false;
  CHECK_TEXTE(b.move(Side::Right, true), "no_current");
  CHECK(b.power.report().runMs == 0);
  CHECK(b.atRest());
  CHECK(b.carte.sain());
}
ESSAI("deja en butee du bon cote : deux impulsions le prouvent, la table ne bouge presque pas") {
  Banc b;
  b.carte.verin.position = 1;
  CHECK_TEXTE(b.move(Side::Right), "ok");
  CHECK(b.power.report().startMa == 0);
  CHECK(b.carte.verin.position > 0.98);
  CHECK(b.carte.sain());
}
ESSAI("arretee au milieu, position inconnue : la table finit sa course") {
  Banc b;
  b.carte.verin.position = 0.95;
  CHECK_TEXTE(b.move(Side::Right), "ok");
  CHECK(b.carte.verin.position > 0.99);
}
ESSAI("table coincee : coupee en moins d'une seconde et demie") {
  Banc b;
  b.carte.verin.stuckAt = 0.4;
  uint32_t t = 0;
  b.run(1500);
  t = b.carte.now;
  CHECK_TEXTE(b.move(Side::Right, true), "stalled");
  CHECK(b.carte.now - t < 2000);
  CHECK(b.atRest());
  CHECK(b.carte.sain());
}
ESSAI("coincee des le depart, sur USB aussi") {
  Banc b(true);
  b.carte.verin.position = 0.5;
  b.carte.verin.stuckAt = 0.5;
  CHECK_TEXTE(b.move(Side::Right), "stalled");
}
ESSAI("fin de course en panne : le verin qui force en butee est coupe") {
  Banc b;
  b.carte.verin.limitSwitchDead = true;
  CHECK_TEXTE(b.move(Side::Right, true), "stalled");
  CHECK(b.atRest());
}
ESSAI("vitesse trop faible : coupe a la duree maximale") {
  Banc b;
  ActuatorConfig c;
  c.maxRunMs = 1000;
  b.power.configure(c);
  CHECK_TEXTE(b.move(Side::Right, true), "timeout");
  CHECK(b.atRest());
}
ESSAI("fil qui lache en pleine course, n'importe ou : jamais pris pour une arrivee") {
  for (double at : {0.02, 0.05, 0.3, 0.5, 0.7, 0.9, 0.97}) {
    Banc b;
    b.carte.verin.cutAt = at;
    CHECK_TEXTE(b.move(Side::Right, true), "wire_lost");
    CHECK(b.atRest());
  }
}
ESSAI("limite connue : un fil qui lache apres l'arrivee se voit seulement au mouvement suivant") {
  Banc b;
  CHECK_TEXTE(b.move(Side::Right, true), "ok");
  b.carte.verin.connected = false;
  CHECK_TEXTE(b.move(Side::Left, true), "no_current");
}
ESSAI("fin de course qui coupe trop tot : arrivee refusee si la course est vraiment trop courte") {
  Banc b;
  b.carte.verin.endRight = 0.05;
  CHECK_TEXTE(b.move(Side::Right, true), "too_fast");
}
ESSAI("defaut du pont : arret") {
  Banc b;
  b.run(1500);
  b.power.startMove(Side::Right, true, b.carte.now);
  b.run(500);
  b.carte.driverFault = true;
  CHECK_TEXTE(b.finish(), "driver");
  CHECK(b.atRest());
}
ESSAI("une seule lecture de defaut est ignoree") {
  Banc b;
  b.run(1500);
  b.power.startMove(Side::Right, true, b.carte.now);
  b.run(500);
  b.carte.driverFault = true;
  b.run(1);
  b.carte.driverFault = false;
  CHECK_TEXTE(b.finish(), "ok");
}
ESSAI("pont en defaut des le reveil : aucune alimentation du verin") {
  Banc b;
  b.carte.driverFault = true;
  CHECK_TEXTE(b.move(Side::Right, true), "driver");
  CHECK(b.carte.verin.position == 0);
}
ESSAI("accus qui s'effondrent sous l'effort : arret, USB branche ou non") {
  Banc b;
  b.carte.cells(3.9, 3.9);
  b.carte.cellR = 2.0;   // accus uses : le BUS passe sous 6,0 V d'un coup
  b.carte.verin.load = 15;
  CHECK_TEXTE(b.move(Side::Right, true), "supply_low");
  CHECK(b.atRest());
  // Accus entre 6,0 et 6,2 V, pendant 30 ms.
  for (bool usb : {false, true}) {
    Banc c(usb);
    c.carte.port = UsbPort::Weak;
    c.run(1500);
    c.power.startMove(Side::Right, true, c.carte.now);
    c.run(300);
    c.carte.cells(3.07, 3.07);
    CHECK_TEXTE(c.finish(), "low_supply");
    CHECK(c.atRest());
  }
}
ESSAI("mesure de courant en panne : le verin n'est pas alimente") {
  Banc b;
  b.carte.senseOffsetMv = 900;
  CHECK_TEXTE(b.move(Side::Right, true), "current_sense");
  CHECK(b.carte.verin.position == 0);
}
ESSAI("USB debranche en plein mouvement : les accus prennent le relais, le decoupage ne remonte pas") {
  for (double v : {3.6, 4.18}) {
    Banc b(true);
    b.carte.cells(v, v);
    b.run(1500);
    b.power.startMove(Side::Right, true, b.carte.now);
    b.run(500);
    int before = b.carte.cmd.in2 - b.carte.cmd.in1;
    b.carte.usb = false;
    b.run(3);
    CHECK(b.carte.cmd.in2 - b.carte.cmd.in1 == before);
    CHECK_TEXTE(b.finish(), "ok");
    CHECK(b.power.report().sourceChanged);
    CHECK(b.carte.sain());
  }
}
ESSAI("USB branche en plein mouvement : jamais plus de 6 V") {
  Banc b;
  b.carte.cells(3.56, 3.56);
  b.run(1500);
  b.power.startMove(Side::Right, true, b.carte.now);
  b.run(500);
  b.carte.usb = true;
  CHECK_TEXTE(b.finish(), "ok");
  CHECK(b.power.report().sourceChanged);
  CHECK(b.carte.maxMeanVolts < 6.2);
  CHECK(b.carte.sain());
}
ESSAI("arret d'urgence : pont au repos avant meme le tour suivant") {
  Banc b;
  b.run(1500);
  b.power.startMove(Side::Right, true, b.carte.now);
  b.run(500);
  double at = b.carte.verin.position;
  CHECK(at > 0.05 && at < 0.95);
  b.power.setStopped(true, b.carte.now);
  CHECK(b.atRest());
  bool ok = true;
  CHECK(b.power.takeFinished(ok) && !ok);
  CHECK_TEXTE(actuatorFaultName(b.power.fault()), "stopped");
  b.run(5000);
  CHECK(b.atRest());
  CHECK_TEXTE(b.move(Side::Right), "refus: stopped");
  b.power.setStopped(false, b.carte.now);
  b.run(2000);
  CHECK(b.atRest());   // rearmer ne relance rien
  CHECK_TEXTE(b.move(Side::Right), "ok");
}
ESSAI("programme en retard : la surveillance coupe, et la logique le sait") {
  Banc b;
  b.run(1500);
  b.power.startMove(Side::Right, true, b.carte.now);
  b.run(300);
  b.power.allOff(ActuatorFault::Watchdog, b.carte.now);
  CHECK(b.atRest());
  CHECK_TEXTE(b.finish(), "watchdog");
}
ESSAI("repos entre deux mouvements, plus long apres un defaut") {
  Banc b;
  CHECK_TEXTE(b.move(Side::Right, true), "ok");
  b.power.startMove(Side::Left, true, b.carte.now);
  b.run(250);
  CHECK(b.atRest());
  b.run(100);
  CHECK(!b.atRest());
  b.finish();
  b.carte.verin.connected = false;
  b.move(Side::Right, true);
  b.carte.verin.connected = true;
  b.power.startMove(Side::Right, true, b.carte.now);
  b.run(2900);
  CHECK(b.atRest());
  CHECK_TEXTE(b.finish(), "ok");
}
ESSAI("le pire mouvement tient dans les quinze secondes de la sequence") {
  Banc b;
  b.carte.verin.connected = false;
  b.move(Side::Right, true);           // defaut : trois secondes de repos ensuite
  b.carte.verin.connected = true;
  b.carte.verin.position = 0;
  b.carte.verin.load = 20;                   // tres lent
  uint32_t t = b.carte.now;
  b.move(Side::Left);
  b.move(Side::Right, true);
  CHECK(b.carte.now - t < 2 * 13000u);
  CHECK(Drive::MOVE_MAX_MS < 15000);
}
ESSAI("programme ralenti a 10 ms par tour : l'arrivee est encore reconnue") {
  Actuator a;
  CarteSimulee c;
  a.start(Side::Right, true, 0);
  bool ok = false, done = false;
  for (int i = 0; i < 1500 && !done; i++) {
    c.advance(10);
    PowerReadings r = c.read();
    ActuatorInput in;
    in.now = c.now;
    in.currentMa = r.currentMv * 10 / 22;
    in.battery = true;
    in.limitMv = 6000;
    in.busMv = in.packMv = 7600;
    a.tick(in);
    c.bridge(a.command());
    done = a.takeFinished(ok);
  }
  CHECK(done && ok);
  CHECK(c.verin.position > 0.99);
}
ESSAI("le compteur de temps repasse par zero pendant un mouvement") {
  Actuator a;
  CarteSimulee c;
  c.now = 0xFFFFFFFFu - 700;
  a.start(Side::Right, true, c.now);
  bool ok = false, done = false;
  for (int i = 0; i < 9000 && !done; i++) {
    c.advance(1);
    PowerReadings r = c.read();
    ActuatorInput in;
    in.now = c.now;
    in.currentMa = r.currentMv * 10 / 22;
    in.battery = true;
    in.limitMv = 6000;
    in.busMv = in.packMv = 7600;
    a.tick(in);
    c.bridge(a.command());
    done = a.takeFinished(ok);
  }
  CHECK(done && ok);
}
ESSAI("reglages absurdes refuses, et rien ne change pendant un mouvement") {
  Banc b;
  ActuatorConfig c;
  c.endMa = 40;                       // au ras du plancher de mesure de l'ESP32
  CHECK(!b.power.configure(c));
  c = ActuatorConfig(); c.stallPct = 95;   // un moteur bloque qui chauffe passerait dessous
  CHECK(!b.power.configure(c));
  c = ActuatorConfig(); c.riseMa = 60;
  CHECK(!b.power.configure(c));
  c = ActuatorConfig(); c.maxRunMs = 20000;
  CHECK(!b.power.configure(c));
  CHECK(b.power.config().endMa == 50);
  b.run(1500);
  b.power.startMove(Side::Right, true, b.carte.now);
  CHECK(!b.power.configure(ActuatorConfig()));
}
ESSAI("un ordre pendant un mouvement est refuse") {
  Banc b;
  b.run(1500);
  CHECK(b.power.startMove(Side::Right, true, b.carte.now));
  b.run(100);
  CHECK(!b.power.startMove(Side::Left, true, b.carte.now));
  CHECK_TEXTE(b.finish(), "ok");
  CHECK(b.carte.verin.position > 0.99);
}
