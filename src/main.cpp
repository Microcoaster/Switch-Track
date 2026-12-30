// MicroCoaster Switch Track : le programme du module.
//
// Deux cibles (platformio.ini) :
//   devkit    un ESP32 nu. Le changement de voie est simulé : c'est le banc d'essai.
//   carte-v1  la carte Switch Track v1.0 : vrai vérin, accus et charge (power.h).
//             Jamais essayée sur une vraie carte : aucune n'a encore été fabriquée.
//
//   Bouton SWITCH      appui court : change de voie
//   (kit : BOOT, IO0)  appui de 2 à 5 s : arrêt d'urgence enclenché : le réarme, rien d'autre
//                                         sinon : « la voie est libre », rend la main après un blocage
//                      appui de 5 à 10 s : rallume le Bluetooth 2 minutes, pour changer de Wi-Fi
//                      appui de 10 s : efface les réglages, retour au mode réglage
//   Boutons déportés   A : voie de gauche, B : voie de droite (carte v1.0)
//   LED de liaison     clignote lent : mode réglage, connecte-toi à « MicroCoaster-SwitchTrack-XXXX » (fin de l'identifiant)
//   (kit : bleue)      clignote vite : Wi-Fi ou serveur absent
//                      fixe          : relié au serveur
//   LED TRAIN, ERR, LEFT, RIGHT : voir lights.h
//
// Les messages échangés sont décrits dans docs/protocole.md.
#include <Arduino.h>
#include <ArduinoJson.h>
#include "board.h"
#include "button.h"
#include "config.h"
#include "guard.h"
#include "lights.h"
#include "link.h"
#include "pairing.h"
#include "power_v1.h"
#include "sensors.h"
#include "switch_track.h"
#include "tuner.h"
#include "updater.h"
#include <Ticker.h>
#include <driver/gpio.h>

namespace {
const uint32_t STATE_EVERY_MS = 30000;
#ifdef MC_BOARD_V1
#define BOARD_LABEL " (" MC_BOARD_PUBLIC ")"
const uint32_t FIRST_TUNE_MS = 15000;   // premier auto-réglage : après l'allumage, jamais aussitôt
#else
#define BOARD_LABEL ""
#endif

Settings settings;
Link link_;
SwitchTrack track;
#ifdef MC_BOARD_V1
PowerV1 mover;            // le vrai vérin, avec les accus et la charge
PowerStatus power_;       // dernière photo de leur état
Tuner tuner;              // auto-réglage du vérin
bool tuneTried = false;   // déjà tenté tout seul depuis l'allumage
String tuneId;            // ordre qui l'a demandé
String tuneReason;        // pourquoi le dernier a échoué
bool supplyLost = false;  // la carte s'est éteinte pendant un mouvement : à annoncer une fois relié
#else
SimulatedMover mover;
#endif
Button mainButton;
Pairing pairing;
Updater updater;

// Une mise à jour demandée, à lancer hors du traitement des messages.
struct {
  bool waiting = false, running = false;
  String id, url, sha256;
  size_t size = 0;
} update_;

String pendingId;        // numéro de l'ordre en cours, pour le compte rendu d'arrivée
// Compte rendu d'une mise à jour qui n'a pas pu partir (liaison coupée) : envoyé au retour.
struct {
  String id;
  const char *status = nullptr, *reason = nullptr;
} lateAck;
String wifiChangeId;      // ordre de changement de Wi-Fi en attente de son résultat
String lastFault;         // défaut du dernier mouvement, vide s'il a réussi
uint32_t simBlockMs = 0;  // ESP32 nu : durée pendant laquelle faire semblant d'être occupé

SeenIds seenIds;          // les derniers ordres traités (voir guard.h)
uint32_t lastState = 0;
const char *pendingOutcome = nullptr;   // résultat de la dernière mise à jour, à annoncer une fois relié
bool stateDirty = true;
bool configDirty = true;

bool sendAck(const String &id, const char *status, const char *reason = nullptr, const char *detail = nullptr) {
  if (id.isEmpty()) return true;
  JsonDocument d;
  d["id"] = id;
  d["status"] = status;
  if (reason) d["reason"] = reason;
  if (detail && *detail) d["detail"] = detail;
  d["position"] = positionName(track.position());
  String out;
  serializeJson(d, out);
  return link_.publish("ack", out);
}

void sendEvent(const char *name, int percent = -1, Direction direction = Direction::Unknown) {
  JsonDocument d;
  d["event"] = name;
  if (percent >= 0) d["percent"] = percent;
  if (direction != Direction::Unknown) d["direction"] = directionName(direction);
  d["trainCount"] = track.trainCount();
  d["uptime"] = millis() / 1000;
  String out;
  serializeJson(d, out);
  link_.publish("event", out);
}

void sendStatus() {
  JsonDocument d;
  d["online"] = true;
  d["type"] = "switch-track";
  d["name"] = "Switch Track";
  d["fw"] = MC_FW_VERSION;
  if (updater.onTrial()) d["trial"] = true;
  d["hw"] = Board::HW;
  d["ip"] = WiFi.localIP().toString();
  String out;
  serializeJson(d, out);
  link_.publish("status", out, true);
}

#ifdef MC_BOARD_V1
const char *batteryName(const PowerStatus &p) {
  if (p.health == CellHealth::Absent) return "absent";
  if (p.health == CellHealth::Bad) return "bad";
  return batteryLevelName(p.level);
}

double volts(uint16_t mv) { return ((mv + 5) / 10) / 100.0; }

// Un fait lié à la puissance, avec sa raison.
void sendPowerEvent(const char *name, const char *key = nullptr, const char *value = nullptr) {
  JsonDocument d;
  d["event"] = name;
  if (key && value && *value) d[key] = value;
  d["trainCount"] = track.trainCount();
  d["uptime"] = millis() / 1000;
  String out;
  serializeJson(d, out);
  link_.publish("event", out);
  Serial.printf("[power] %s %s\n", name, value ? value : "");
}

// Ce qu'a donné le mouvement : sert à suivre la santé du vérin et ses seuils.
void sendMoveReport(bool ok) {
  MoveReport r = mover.report();
  JsonDocument d;
  d["event"] = "move_report";
  d["ok"] = ok;
  if (!ok) d["fault"] = mover.fault();
  d["runMs"] = r.runMs;
  d["startMa"] = r.startMa;
  d["peakMa"] = r.peakMa;
  d["meanMa"] = r.meanMa;
  d["checks"] = r.checks;
  d["source"] = sourceName(r);
  d["limit_mv"] = r.limitMv;
  d["duty"] = r.duty;
  d["bus_min_mv"] = r.busMinMv;
  if (r.shed) d["shed"] = true;
  if (r.sourceChanged) d["source_changed"] = true;
  d["trainCount"] = track.trainCount();
  d["uptime"] = millis() / 1000;
  String out;
  serializeJson(d, out);
  link_.publish("event", out);
  Serial.printf("[power] move %s, %u ms, start %u mA, peak %u mA, mean %u mA, %u checks\n", ok ? "ok" : mover.fault(), r.runMs, r.startMa, r.peakMa, r.meanMa, r.checks);
}

// Compare la nouvelle photo à la précédente : chaque changement est annoncé une fois.
void watchPower() {
  PowerStatus p = mover.status();
  const PowerStatus &old = power_;
  if (p.onUsb != old.onUsb || p.port != old.port || p.limitMv != old.limitMv || p.mismatch != old.mismatch || p.contact != old.contact) stateDirty = true;
  if (p.level != old.level || p.health != old.health) {
    stateDirty = true;
    if (!p.onUsb && p.level > old.level && p.level >= BatteryLevel::Low) sendPowerEvent("battery_low", "battery", batteryName(p));
  }
  if (p.percent / 5 != old.percent / 5 || p.unbalanced != old.unbalanced) stateDirty = true;
  bool same = !strcmp(chargeStateName(p.charge), chargeStateName(old.charge)) && p.chargeReason == old.chargeReason;
  if (!same) {
    stateDirty = true;
    if (p.charge == ChargeState::Fault) sendPowerEvent("charge_fault", "reason", chargeReasonName(p.chargeReason));
    else if (p.charge == ChargeState::Full) sendPowerEvent("charge_done");
  }
  if (p.sourceWeak && !old.sourceWeak) sendPowerEvent("source_weak");
  if (p.mismatch && !old.mismatch) sendPowerEvent("measure_mismatch");
  power_ = p;
  if (p.sleepNow && !track.moving()) {
    // Accus presque vides : mieux vaut s'éteindre proprement qu'être coupé. La
    // position est déjà en mémoire. Le module revient quand l'USB est branché.
    sendPowerEvent("battery_critical");
    delay(100);
    link_.goodbye();
    mover.sleepUntilUsb();
  }
}
#endif

#ifdef MC_BOARD_V1
// Avec des capteurs de position seulement : sans eux, le module ne peut rien promettre de plus que « position ».
bool trainAllowed() {
  if (track.moving() || track.position() == Position::Unknown) return false;
  return power_.contact == (track.position() == Position::Left ? Contact::Left : Contact::Right);
}
#endif

void sendState(uint32_t now) {
  JsonDocument d;
  d["position"] = positionName(track.position());
  d["moving"] = track.moving();
  if (track.moving()) d["target"] = positionName(track.target());
  d["train"] = track.trainPresent();
  if (track.sequence().config().sensor2 == Sensor2Role::Zone) d["inside"] = track.sequence().inside();
  d["trainCount"] = track.trainCount();
  const Sequencer &s = track.sequence();
  d["stopped"] = track.stopped();
  d["lock"] = track.stopped() ? "stopped" : s.inSequence() ? "sequence" : s.trainPresent() ? "train" : "none";
  if (s.inSequence()) {
    JsonObject q = d["sequence"].to<JsonObject>();
    q["stage"] = stageName(s.stage());
    q["seen"] = s.seen();
    q["needed"] = s.needed();
    q["phase"] = s.afterSwitch() ? "after" : "before";
    if (s.waitingRelease()) q["waiting"] = "release";
  }
  if (s.waitingFirstPass()) d["waitingFirstPass"] = true;
  if (lastFault.length()) d["fault"] = lastFault;
#ifdef MC_BOARD_V1
  d["position_sensors"] = power_.sensors ? contactName(power_.contact) : "absent";
  // Un train peut passer : la table est à sa place, et les contacts le confirment.
  if (power_.sensors) d["train_allowed"] = trainAllowed();
  JsonObject p = d["power"].to<JsonObject>();
  p["source"] = sourceName(power_);
  p["bus_mv"] = power_.busMv;
  p["limit_mv"] = power_.limitMv;
  if (power_.mismatch) p["measure_mismatch"] = true;
  p["battery"] = batteryName(power_);
  if (power_.percent >= 0) p["level"] = power_.percent;
  if (power_.health == CellHealth::Ok || power_.health == CellHealth::Bad) {
    JsonArray cells = p["cells"].to<JsonArray>();
    cells.add(volts(power_.lowerMv));
    cells.add(volts(power_.upperMv));
  }
  if (power_.unbalanced) p["unbalanced"] = true;
  if (!power_.calibrated) p["calibrated"] = false;
  p["charge"] = chargeStateName(power_.charge);
  if (power_.chargeReason != ChargeReason::None) p["chargeReason"] = chargeReasonName(power_.chargeReason);
  // Les seuils du vérin, et ce qui les justifie.
  JsonObject a = d["actuator"].to<JsonObject>();
  ActuatorConfig ac = mover.config();
  a["tune"] = tuner.active() ? "running" : tuneStateName(settings.tuned);
  if (tuneReason.length()) a["tuneReason"] = tuneReason;
  if (settings.tuned == TuneState::Done) {
    const TuneResult &r = settings.tuneResult;
    a["runMs"] = r.runMs;
    a["startMa"] = r.startMa;
    a["peakMa"] = r.peakMa;
    a["meanMa"] = r.meanMa;
    a["limit_mv"] = r.limitMv;
  }
  a["riseMa"] = ac.riseMa;
  a["endMa"] = ac.endMa;
  a["stallPct"] = ac.stallPct;
  a["minTravelMs"] = ac.minTravelMs;
  a["maxRunMs"] = ac.maxRunMs;
#endif
  d["rssi"] = WiFi.RSSI();
  d["uptime"] = now / 1000;
  String out;
  serializeJson(d, out);
  if (link_.publish("state", out, true)) {
    lastState = now;
    stateDirty = false;
  }
}

void sendConfig() {
  const CircuitConfig &c = track.sequence().config();
  JsonDocument d;
  d["mode"] = circuitModeName(c.mode);
  d["entry"] = c.entry ? positionName((Position)c.entry) : "any";
  d["before"] = c.before;
  d["after"] = c.after;
  d["returnHome"] = c.returnHome;
  d["clearMs"] = c.clearMs;
  d["minGapMs"] = c.minGapMs;
  d["timeoutS"] = c.timeoutS;
  d["sensor2"] = sensor2Name(c.sensor2);
  d["pairMs"] = c.pairMs;
  d["sensor2Branch"] = c.branch ? positionName((Position)c.branch) : "any";
  String out;
  serializeJson(d, out);
  if (link_.publish("config", out, true)) configDirty = false;
}

// Change les réglages du circuit. Seuls les champs présents sont modifiés.
// Rend la raison du refus, ou nullptr si tout est bon.
const char *applyConfig(JsonDocument &d) {
  // Jamais pendant un mouvement, une séquence, ou avec un train sur l'aiguillage :
  // changer les réglages ferait oublier ce train. Pendant un arrêt d'urgence,
  // seul le mode peut changer.
  bool onlyMode = !d["mode"].isNull();
  for (const char *k : {"entry", "before", "after", "returnHome", "clearMs", "minGapMs", "timeoutS", "sensor2", "pairMs", "sensor2Branch"})
    if (!d[k].isNull()) onlyMode = false;
  if (const char *why = configRefusal(track.stopped(), track.busy(), onlyMode)) return why;
  CircuitConfig c = track.sequence().config();
  // Un champ présent mais du mauvais type est une erreur, pas un champ ignoré.
  for (const char *k : {"mode", "entry", "sensor2", "sensor2Branch"})
    if (!d[k].isNull() && !d[k].is<const char *>()) return "bad_config";
  if (!d["returnHome"].isNull() && !d["returnHome"].is<bool>()) return "bad_config";
  for (const char *k : {"before", "after", "clearMs", "minGapMs", "timeoutS", "pairMs"})
    if (!d[k].isNull() && !d[k].is<long>()) return "bad_config";
  if (d["mode"].is<const char *>()) {
    const char *m = d["mode"];
    if (!strcmp(m, "manual")) c.mode = CircuitMode::Manual;
    else if (!strcmp(m, "auto")) c.mode = CircuitMode::Auto;
    else return "bad_config";
  }
  if (d["entry"].is<const char *>()) {
    const char *e = d["entry"];
    if (!strcmp(e, "left")) c.entry = 1;
    else if (!strcmp(e, "right")) c.entry = 2;
    else if (!strcmp(e, "any")) c.entry = 0;
    else return "bad_config";
  }
  if (d["sensor2"].is<const char *>()) {
    const char *r = d["sensor2"];
    if (!strcmp(r, "off")) c.sensor2 = Sensor2Role::Off;
    else if (!strcmp(r, "zone")) c.sensor2 = Sensor2Role::Zone;
    else if (!strcmp(r, "direction")) c.sensor2 = Sensor2Role::Direction;
    else if (!strcmp(r, "release")) c.sensor2 = Sensor2Role::Release;
    else return "bad_config";
  }
  if (d["sensor2Branch"].is<const char *>()) {
    const char *b = d["sensor2Branch"];
    if (!strcmp(b, "left")) c.branch = 1;
    else if (!strcmp(b, "right")) c.branch = 2;
    else if (!strcmp(b, "any")) c.branch = 0;
    else return "bad_config";
  }
  long pairMs = d["pairMs"] | (long)c.pairMs;
  if (pairMs < 0 || pairMs > 65535) return "bad_config";
  c.pairMs = pairMs;
  // Les nombres passent par un entier large : une valeur hors limites est refusée, pas tronquée.
  long before = d["before"] | (long)c.before, after = d["after"] | (long)c.after, clearMs = d["clearMs"] | (long)c.clearMs;
  long minGapMs = d["minGapMs"] | (long)c.minGapMs, timeoutS = d["timeoutS"] | (long)c.timeoutS;
  if (before < 0 || before > 255 || after < 0 || after > 255 || clearMs < 0 || clearMs > 65535 || minGapMs < 0 || minGapMs > 65535 || timeoutS < 0 || timeoutS > 65535) return "bad_config";
  c.before = before;
  c.after = after;
  c.clearMs = clearMs;
  c.minGapMs = minGapMs;
  c.timeoutS = timeoutS;
  if (d["returnHome"].is<bool>()) c.returnHome = d["returnHome"];
  if (!c.valid()) return "bad_config";
  settings.saveCircuit(c);
  if (track.stopped()) track.setMode(c.mode);  // un train présent garde le verrou
  else track.setCircuit(c);
  configDirty = true;
  return nullptr;
}

// Les ordres qui touchent à l'identité du module (son Wi-Fi, tout effacer)
// exigent son code d'appairage, celui de l'étiquette.
bool codeOk(JsonDocument &d) {
  String code = d["code"] | "";
  code.replace(" ", "");
  return code.length() && code == settings.pairCode;
}

// Le seul endroit où un ordre de mouvement est traité, d'où qu'il vienne.
bool stopAbort = false;  // le mouvement en cours vient d'être coupé par un arrêt d'urgence

void emergencyStop(const char *source) {
  bool was = track.stopped();
  if (track.moving()) stopAbort = true;
  track.emergencyStop(millis());   // le vérin et la charge sont coupés avant tout le reste
#ifdef MC_BOARD_V1
  tuner.abort("stopped");
#endif
  settings.saveStopped(true);
  Serial.printf("[stop] emergency stop (%s)\n", source);
  if (!was) sendEvent("emergency_stop");
  stateDirty = true;
}

void releaseStop(const char *source) {
  if (!track.stopped()) return;
  track.releaseStop(millis());
  settings.saveStopped(false);
  Serial.printf("[stop] released (%s)\n", source);
  sendEvent("stop_released");
  stateDirty = true;
}

void order(Position target, const String &id, const char *source) {
  uint32_t now = millis();
#ifdef MC_BOARD_V1
  if (tuner.active()) return void(sendAck(id, "rejected", "tuning"));
#endif
  MoveAnswer a = track.request(target, now);
  Serial.printf("[order] %s -> %s : %d\n", source, positionName(target), (int)a);
  switch (a) {
    case MoveAnswer::Accepted:
      pendingId = id;
      sendAck(id, "accepted");
      break;
    case MoveAnswer::AlreadyThere:
      sendAck(id, "done");
      break;
    case MoveAnswer::Busy:
      sendAck(id, "rejected", "moving");
      break;
    case MoveAnswer::TrainPresent:
      sendAck(id, "rejected", "train");
      break;
    case MoveAnswer::Sequence:
      sendAck(id, "rejected", "sequence");
      break;
    case MoveAnswer::Stopped:
      sendAck(id, "rejected", "stopped");
      break;
    case MoveAnswer::NotReady:
      Serial.printf("[order] refused: %s\n", track.refusal());
      sendAck(id, "rejected", track.refusal());
      break;
  }
  stateDirty = true;
}

#ifdef MC_BOARD_V1
TuneConditions tuneConditions() {
  TuneConditions c;
  c.stopped = track.stopped();
  c.train = track.trainPresent();
  c.sequence = track.sequence().inSequence();
  c.power = track.moving() ? "moving" : mover.refusal();
  return c;
}

// Lance l'auto-réglage. Rend la raison du refus, ou nullptr.
const char *startTuning() {
  if (const char *why = tuner.start(track.position() == Position::Right ? Side::Right : Side::Left, mover.config(), tuneConditions(), millis())) return why;
  mover.configure(tuner.measureConfig());
  tuneTried = true;
  tuneReason = "";
  stateDirty = true;
  Serial.println("[tune] started");
  return nullptr;
}

// Un pas de l'auto-réglage, à chaque tour de boucle. Chaque mouvement passe par
// track.request(), comme n'importe quel ordre : les mêmes refus s'appliquent.
void runTuner(uint32_t now) {
  // Première mise en service : tout seul, une fois par allumage, tant que ce n'est
  // pas fait. En manuel seulement : en automatique, un train peut arriver tout seul.
  if (!tuneTried && settings.tuned == TuneState::None && now > FIRST_TUNE_MS && !tuner.active() && !update_.waiting && !updater.onTrial() &&
      track.sequence().config().mode == CircuitMode::Manual && !tuneRefusal(tuneConditions())) startTuning();
  TuneConditions c = tuneConditions();
  if (track.moving()) c.power = nullptr;   // c'est son propre mouvement
  Side side = tuner.next(c, now);
  if (side != Side::None) {
    MoveAnswer a = track.request(side == Side::Left ? Position::Left : Position::Right, now);
    if (a == MoveAnswer::AlreadyThere) tuner.already(now);
    else if (a != MoveAnswer::Accepted) tuner.abort("busy");
  }
  if (track.moving() || !tuner.takeFinished()) return;
  // Réussi : ses seuils. Mesures refusées : valeurs sûres. Interrompu : ceux d'avant.
  mover.configure(tuner.config());
  if (tuner.state() != TuneState::None) {
    settings.saveActuator(tuner.config());
    settings.saveTuning(tuner.state(), tuner.result());
  }
  const char *why = tuner.reason();
  tuneReason = why ? why : "";
  sendAck(tuneId, why ? "failed" : "done", why);
  tuneId = "";
  sendPowerEvent(why ? "actuator_tune_failed" : "actuator_tuned", "reason", why);
  stateDirty = true;
}

// Les ordres de mise au point de la carte. Ils touchent à la sécurité des accus
// ou du vérin : tous exigent le code d'appairage.
void onPowerCommand(const char *cmd, JsonDocument &d, const String &id) {
  if (!codeOk(d)) {
    sendAck(id, "rejected", "code");
  } else if (!strcmp(cmd, "calibrate")) {
    // Tensions lues au multimètre sur les points de test VBAT et MID, en volts.
    double vbat = d["vbat"] | 0.0, mid = d["mid"] | 0.0;
    Calibration c;
    const char *why = vbat > 0 && vbat < 10 && mid > 0 && mid < 10 ? mover.calibrate((uint16_t)(vbat * 1000 + 0.5), (uint16_t)(mid * 1000 + 0.5), c) : "bad_request";
    if (!why) settings.saveCalibration(c);
    sendAck(id, why ? "rejected" : "done", why);
  } else if (!strcmp(cmd, "wake_battery")) {
    const char *why = mover.wakeBattery();
    sendAck(id, why ? "rejected" : "done", why);
  } else if (!strcmp(cmd, "tune_actuator")) {
    // La réponse finale (done ou failed) part à la fin, une demi-minute plus tard.
    const char *why = track.moving() ? "moving" : startTuning();
    if (!why) tuneId = id;
    sendAck(id, why ? "rejected" : "accepted", why);
  } else {
    ActuatorConfig a = mover.config();
    bool byHand = false;
    for (const char *k : {"riseMa", "endMa", "stallPct", "stallMs", "minTravelMs", "maxRunMs"}) {
      if (d[k].isNull()) continue;
      if (!d[k].is<uint16_t>()) return void(sendAck(id, "rejected", "bad_config"));
      byHand = true;
    }
    for (const char *k : {"invert", "position_sensors"})
      if (!d[k].isNull() && !d[k].is<bool>()) return void(sendAck(id, "rejected", "bad_config"));
    a.riseMa = d["riseMa"] | a.riseMa;
    a.endMa = d["endMa"] | a.endMa;
    a.stallPct = d["stallPct"] | a.stallPct;
    a.stallMs = d["stallMs"] | a.stallMs;
    a.minTravelMs = d["minTravelMs"] | a.minTravelMs;
    a.maxRunMs = d["maxRunMs"] | a.maxRunMs;
    bool turned = a.invert;
    a.invert = d["invert"] | a.invert;
    if (track.busy()) return void(sendAck(id, "rejected", "busy"));
    if (!mover.configure(a)) return void(sendAck(id, "rejected", "bad_config"));
    settings.saveActuator(a);
    if (byHand) settings.saveTuning(TuneState::Manual, TuneResult());   // l'auto-réglage n'y touchera pas de lui-même
    if (d["position_sensors"].is<bool>()) {
      settings.savePositionSensors(d["position_sensors"]);
      mover.setSensors(settings.positionSensors);
    }
    // Gauche et droite échangées : la position retenue ne veut plus rien dire.
    if (turned != a.invert) track.forgetPosition();
    sendAck(id, "done");
  }
  stateDirty = true;
}
#endif

void onCommand(const char *json, size_t len) {
  JsonDocument d;
  if (deserializeJson(d, json, len)) {
    Serial.println("[cmd] unreadable message ignored");
    return;
  }
  String id = d["id"] | "";
  const char *cmd = d["cmd"] | "";
  switch (admit(seenIds, id.c_str(), cmd)) {
    case Admission::Stop:
      // L'arrêt d'urgence passe avant tout, même pendant une mise à jour et
      // même si son numéro a déjà servi.
      emergencyStop("server");
      if (id.length() <= ID_MAX) sendAck(id, "done");
      return;
    case Admission::TooLong:
      Serial.println("[cmd] id too long, message ignored");
      return;
    case Admission::Duplicate:
      Serial.printf("[cmd] %s already handled, ignored\n", id.c_str());
      return;
    case Admission::Execute:
      break;
  }
  if (update_.waiting || update_.running) {
    sendAck(id, "rejected", "updating");
    return;
  }
#ifdef MC_BOARD_V1
  // Pendant l'auto-réglage, rien ne doit changer sous lui. L'arrêt d'urgence, lui, est déjà passé.
  if (tuner.active() && strcmp(cmd, "get_state")) {
    sendAck(id, "rejected", "tuning");
    return;
  }
#endif
  if (!strcmp(cmd, "release_stop")) {
    releaseStop("server");
    sendAck(id, "done");
  } else if (!strcmp(cmd, "set_position")) {
    const char *p = d["position"] | "";
    if (!strcmp(p, "left")) order(Position::Left, id, "server");
    else if (!strcmp(p, "right")) order(Position::Right, id, "server");
    else if (!strcmp(p, "toggle")) order(track.toggleTarget(), id, "server");
    else sendAck(id, "rejected", "bad_position");
  } else if (!strcmp(cmd, "get_state")) {
    stateDirty = true;
    sendAck(id, "done");
  } else if (!strcmp(cmd, "set_config")) {
    const char *why = applyConfig(d);
    sendAck(id, why ? "rejected" : "done", why);
  } else if (!strcmp(cmd, "reset_sequence")) {
    track.cancelSequence();
    sendAck(id, "done");
#ifdef MC_BOARD_DEVKIT
  } else if (!strcmp(cmd, "sim_pass")) {
    // Sur un ESP32 nu seulement : remplace le fil sur la broche du détecteur.
    track.simulatePulse(d["sensor"] | 1, millis());
    sendAck(id, "done");
  } else if (!strcmp(cmd, "sim_wire")) {
    // Fait lire « actif » à la vraie broche du détecteur, et peut occuper le
    // programme pendant ce temps, comme le ferait un réseau lent.
    uint32_t lowMs = d["lowMs"] | 60, afterMs = d["afterMs"] | 0, blockMs = d["blockMs"] | 0;
    if (lowMs > 60000 || afterMs > 60000 || blockMs > 4000) {
      sendAck(id, "rejected", "bad_request");
    } else {
      sensorsSimulateWire(d["sensor"] | 1, afterMs, lowMs);
      simBlockMs = blockMs;
      sendAck(id, "done");
    }
#endif
#ifdef MC_BOARD_V1
  } else if (!strcmp(cmd, "calibrate") || !strcmp(cmd, "wake_battery") || !strcmp(cmd, "set_actuator") || !strcmp(cmd, "tune_actuator")) {
    onPowerCommand(cmd, d, id);
#endif
  } else if (!strcmp(cmd, "update")) {
    if (id.isEmpty() || settings.lastRebootId == id) {
      Serial.println("[cmd] update without a new id, ignored");
    } else if (track.busy() || updater.onTrial()) {
      sendAck(id, "rejected", "busy");
    } else {
      update_.id = id;
      update_.url = d["url"] | "";
      update_.sha256 = d["sha256"] | "";
      update_.size = d["size"] | 0;
      update_.waiting = true;
    }
  } else if (!strcmp(cmd, "set_wifi")) {
    String ssid = d["ssid"] | "", pass = d["pass"] | "";
    if (!codeOk(d)) {
      sendAck(id, "rejected", "code");
    } else if (id.isEmpty() || ssid.isEmpty() || ssid.length() > 32 || pass.length() > 64) {
      sendAck(id, "rejected", "bad_request");
    } else if (track.busy() || updater.onTrial() || link_.changingWifi()) {
      sendAck(id, "rejected", "busy");
    } else {
      // Le résultat (done, ou failed si le module a dû revenir à l'ancien Wi-Fi)
      // part quand le module est de nouveau relié.
      sendAck(id, "accepted");
      wifiChangeId = id;
      link_.changeWifi(ssid, pass, millis());
    }
  } else if (!strcmp(cmd, "forget")) {
    // Efface le Wi-Fi, le serveur et les réglages, comme l'appui de 10 s sur le bouton.
    if (!codeOk(d)) {
      sendAck(id, "rejected", "code");
    } else if (id.isEmpty() || settings.lastRebootId == id) {
      Serial.println("[cmd] forget without a new id, ignored");
    } else if (track.busy() || updater.onTrial()) {
      sendAck(id, "rejected", "busy");
    } else {
      settings.saveRebootId(id);
      sendAck(id, "done");
      delay(100);
      link_.factoryReset();
    }
#ifdef MC_BOARD_DEVKIT
  } else if (!strcmp(cmd, "sim_button")) {
    // Appuie sur le bouton sans le toucher : la broche se met elle-même à la masse.
    // Limité à 8 s : l'appui de 10 s, qui efface tout, ne se déclenche pas à distance.
    uint32_t ms = d["ms"] | 200;
    if (ms > 8000) {
      sendAck(id, "rejected", "bad_request");
    } else {
      static Ticker down, up;
      down.once_ms(50, +[](int pin) {
        gpio_set_level((gpio_num_t)pin, 0);
        gpio_set_direction((gpio_num_t)pin, GPIO_MODE_INPUT_OUTPUT_OD);
      }, Board::BTN_SWITCH);
      up.once_ms(50 + ms, +[](int pin) { gpio_set_direction((gpio_num_t)pin, GPIO_MODE_INPUT); }, Board::BTN_SWITCH);
      sendAck(id, "done");
    }
#endif
  } else if (!strcmp(cmd, "restart")) {
    // Un redémarrage exige un numéro d'ordre jamais vu : un message rejoué ne
    // peut pas faire redémarrer le module en boucle.
    if (id.isEmpty() || settings.lastRebootId == id) {
      Serial.println("[cmd] restart without a new id, ignored");
      return;
    }
    // Pas pendant un mouvement ni avec un train sur l'aiguillage (le module
    // l'oublierait), ni avant qu'un nouveau programme soit confirmé.
    if (track.busy() || updater.onTrial()) {
      sendAck(id, "rejected", "busy");
      return;
    }
    settings.saveRebootId(id);
    sendAck(id, "done");
    delay(100);
    link_.goodbye();
    ESP.restart();
  } else {
    sendAck(id, "rejected", "unknown_command");
  }
}

// Télécharge et installe le nouveau programme. Pendant ce temps le module ne
// fait rien d'autre : il refuse les ordres et garde seulement sa liaison en vie.
void runUpdate() {
  update_.waiting = false;
  update_.running = true;
  sendAck(update_.id, "accepted");
#ifdef MC_BOARD_V1
  mover.setUpdating(true);   // pas de charge pendant qu'on remplace le programme qui la surveille
#endif
  const char *why = updater.install(
      update_.url, update_.sha256, update_.size,
      [] {
        link_.loop(millis());
#ifdef MC_BOARD_V1
        mover.feedLoop();
#endif
      },
      [](int percent) { sendEvent("update_progress", percent); });
  update_.running = false;
#ifdef MC_BOARD_V1
  mover.setUpdating(false);
#endif
  if (why) {
    // Si la liaison est tombée pendant l'essai, la réponse part à son retour.
    if (!sendAck(update_.id, "failed", why)) {
      lateAck.id = update_.id;
      lateAck.status = "failed";
      lateAck.reason = why;
    }
    return;
  }
  settings.saveRebootId(update_.id);
  sendAck(update_.id, "done");
  delay(100);
  link_.goodbye();
  ESP.restart();
}

bool pressed(int pin) { return pin >= 0 && digitalRead(pin) == LOW; }

void handleButtons() {
  uint32_t now = millis();
  switch (mainButton.update(pressed(Board::BTN_SWITCH), now)) {
    case Press::Short:
      order(track.toggleTarget(), "", "button");
      break;
    case Press::Clear:
      // Arrêt d'urgence enclenché : le réarme, et rien d'autre ; un train présent
      // n'est pas oublié. Sinon : « la voie est libre », abandonne la séquence et
      // oublie le train. Un geste ne fait jamais les deux.
      if (track.stopped()) {
        releaseStop("button");
      } else {
        Serial.println("[button] track declared clear");
        track.cancelSequence();
        stateDirty = true;
      }
      break;
    case Press::Setup:
      // Rallume le Bluetooth pour refaire la mise en route, sans rien effacer.
      Serial.println("[button] setup mode for 2 minutes");
      pairing.open(now);
      break;
    case Press::Erase:
      link_.factoryReset();
      break;
    default: break;
  }
#ifdef MC_BOARD_V1
  // Boutons déportés : chacun sa voie. Un appui long n'y fait rien.
  static Button leftButton, rightButton;
  if (leftButton.update(pressed(Board::BTN_LEFT), now) == Press::Short) order(Position::Left, "", "button A");
  if (rightButton.update(pressed(Board::BTN_RIGHT), now) == Press::Short) order(Position::Right, "", "button B");
#endif
}

void showLights(uint32_t now) {
  LightsInput i;
  i.now = now;
  i.heldMs = mainButton.heldMs(now);
  i.online = link_.state() == LinkState::Online;
  i.setup = link_.state() == LinkState::Setup;
  i.stopped = track.stopped();
  i.moving = track.moving();
  i.train = track.trainPresent();
  i.position = track.position();
  i.target = track.target();
  i.fault = lastFault.length() > 0;
#ifdef MC_BOARD_V1
  i.fault = i.fault || power_.mismatch || power_.contact == Contact::Both || power_.charge == ChargeState::Fault || power_.health == CellHealth::Bad ||
            power_.unbalanced || power_.chargeReason == ChargeReason::CellLow || power_.chargeReason == ChargeReason::Replug;
  i.batteryLow = !power_.onUsb && power_.level >= BatteryLevel::Low;
#endif
  lightsShow(lightsFor(i));
}
}  // namespace

void setup() {
#ifdef MC_BOARD_V1
  // D'abord la puissance : pont au repos, charge bloquée, surveillance en marche.
  settings.loadPower();
  mover.begin(settings.calibration, settings.actuator, settings.positionSensors);
#endif
  Serial.begin(115200);
  lightsBegin();
  for (int pin : {Board::BTN_SWITCH, Board::BTN_LEFT, Board::BTN_RIGHT})
    if (pin >= 0) pinMode(pin, Board::INPUT_PULLUPS ? INPUT_PULLUP : INPUT);
  WiFi.mode(WIFI_STA);
  settings.load();
  Serial.printf("\nMicroCoaster Switch Track %s" BOARD_LABEL "\n  pairing code : %s\n  technical id  : %s\n", MC_FW_VERSION, settings.pairCodeSpaced().c_str(), settings.moduleId.c_str());
  track.begin(mover, (Position)(settings.lastPosition <= 2 ? settings.lastPosition : 0), settings.circuit, settings.stopped);
  updater.begin();  // en premier : c'est lui qui surveille un nouveau programme
  link_.begin(settings, onCommand);
  pairing.begin(settings, link_);
#ifdef MC_BOARD_V1
  if (settings.fragileMove) {
    // Le dernier mouvement, sans accus, a éteint la carte. La position est déjà « inconnue ».
    // L'auto-réglage ne repart pas tout seul : il recommencerait la même chose sans fin.
    Serial.println("[power] supply lost during the last move");
    settings.saveFragileMove(false);
    lastFault = actuatorFaultName(ActuatorFault::SupplyLost);
    supplyLost = tuneTried = true;
  }
  mover.watchLoop();
#endif
}

void loop() {
  uint32_t now = millis();
#ifdef MC_BOARD_V1
  mover.feedLoop();
#endif
#ifndef MC_TEST_NO_LINK
  link_.loop(now);
#endif
  pairing.loop(now);
  updater.loop(now, link_.online());
  if (update_.waiting && link_.online()) runUpdate();
  switch (link_.takeWifiChange()) {
    case WifiChange::Ok:
      lateAck.id = wifiChangeId;
      lateAck.status = "done";
      lateAck.reason = nullptr;
      wifiChangeId = "";
      break;
    case WifiChange::Failed:
      lateAck.id = wifiChangeId;
      lateAck.status = "failed";
      lateAck.reason = "wifi";
      wifiChangeId = "";
      break;
    default: break;
  }
  if (pairing.takeChanged()) sendEvent(pairing.active() ? "setup_open" : "setup_closed");
  if (lateAck.status && link_.online() && sendAck(lateAck.id, lateAck.status, lateAck.reason)) lateAck.status = nullptr;
#ifdef MC_BOARD_DEVKIT
  if (simBlockMs) {
    uint32_t ms = simBlockMs;
    simBlockMs = 0;
    delay(ms);
  }
#endif
  switch (updater.takeOutcome()) {
    case UpdateOutcome::Done: pendingOutcome = "update_done"; break;
    case UpdateOutcome::RolledBack: pendingOutcome = "update_rolled_back"; break;
    default: break;
  }

  now = millis();  // la liaison a pu prendre du temps
  track.loop(now);
  handleButtons();
  showLights(now);
#ifdef MC_BOARD_V1
  watchPower();
#endif

  // Au départ d'un mouvement, la position retenue devient « inconnue » : si le
  // courant est coupé en route, le module ne croira pas être resté en place. Le
  // vérin n'est lancé qu'au tour suivant, une fois cela écrit.
  if (track.takeMoveStarted()) {
    settings.savePosition(0);
#ifdef MC_BOARD_V1
    if (!mover.status().usableBattery) settings.saveFragileMove(true);
#endif
  }
  if (const char *why = track.takePositionFault()) {
    settings.savePosition(0);
    lastFault = why;
#ifdef MC_BOARD_V1
    sendPowerEvent("actuator_fault", "fault", why);
#endif
    stateDirty = true;
  }

  bool ok;
  if (track.takeMoveFinished(ok)) {
    settings.savePosition((uint8_t)track.position());
    // « actuator » reste la raison générale ; le détail dit ce qui s'est passé.
    const char *fault = ok || stopAbort ? "" : mover.fault();
    sendAck(pendingId, ok ? "done" : "failed", ok ? nullptr : stopAbort ? "stopped" : "actuator", fault);
    if (!stopAbort) lastFault = fault;
#ifdef MC_BOARD_V1
    settings.saveFragileMove(false);
    sendMoveReport(ok);
    tuner.moved(ok, mover.faultCode(), mover.report(), now);
    if (*fault) sendPowerEvent("actuator_fault", "fault", fault);
#endif
    stopAbort = false;
    pendingId = "";
    stateDirty = true;
  }
  for (Direction dir; track.takeTrainPass(dir);) {
    sendEvent("train_pass", -1, dir);
    stateDirty = true;  // le compteur de passages a changé
  }
  for (SeqEvent e; (e = track.takeSequenceEvent()) != SeqEvent::None;) {
    Serial.printf("[circuit] %s\n", seqEventName(e));
    sendEvent(seqEventName(e));
    stateDirty = true;
  }
  if (track.takeChanged()) stateDirty = true;
#ifdef MC_BOARD_V1
  runTuner(now);
#endif

  if (link_.takeJustConnected()) {
    sendStatus();
    stateDirty = true;
    configDirty = true;
  }
#ifdef MC_BOARD_V1
  if (supplyLost && link_.online()) {
    sendPowerEvent("supply_lost");
    supplyLost = false;
  }
#endif
  if (pendingOutcome && link_.online()) {
    sendStatus();  // la version annoncée n'est plus « à l'essai »
    sendEvent(pendingOutcome);
    pendingOutcome = nullptr;
  }
  if (link_.online() && configDirty) sendConfig();
  if (link_.online() && (stateDirty || now - lastState > STATE_EVERY_MS)) sendState(now);
  delay(2);
}
