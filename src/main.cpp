// MicroCoaster Switch Track : premier jalon du firmware.
//
// Ce programme tourne sur un ESP32 nu. Il fait tout ce qui ne dépend pas de la
// carte : réglage du Wi-Fi, liaison avec le serveur, ordres, comptes rendus.
// Le changement de voie et le détecteur sont simulés (voir switch_track.cpp).
//
//   Bouton BOOT (IO0)  appui court : change de voie, comme le bouton SWITCH
//                      appui de 2 à 5 s : « la voie est libre », rend la main après un blocage
//                      appui de 5 s : efface les réglages, retour au mode réglage
//   LED bleue (IO2)    clignote lent : mode réglage, connecte-toi à « MicroCoaster-SwitchTrack-XXXX »
//                      clignote vite : Wi-Fi ou serveur absent
//                      fixe          : relié au serveur
//
// Les messages échangés sont décrits dans docs/protocole.md.
#include <Arduino.h>
#include <ArduinoJson.h>
#include "config.h"
#include "link.h"
#include "pairing.h"
#include "switch_track.h"
#include "updater.h"

namespace {
const int PIN_BUTTON = 0;
const int PIN_LED = 2;
const uint32_t STATE_EVERY_MS = 30000;

Settings settings;
Link link_;
SwitchTrack track;
Pairing pairing;
Updater updater;

// Une mise à jour demandée, à lancer hors du traitement des messages.
struct {
  bool waiting = false, running = false;
  String id, url, sha256;
  size_t size = 0;
} update_;

String pendingId;        // numéro de l'ordre en cours, pour le compte rendu d'arrivée
uint32_t lastState = 0;
const char *pendingOutcome = nullptr;   // résultat de la dernière mise à jour, à annoncer une fois relié
bool stateDirty = true;
bool configDirty = true;

void sendAck(const String &id, const char *status, const char *reason = nullptr) {
  if (id.isEmpty()) return;
  JsonDocument d;
  d["id"] = id;
  d["status"] = status;
  if (reason) d["reason"] = reason;
  d["position"] = positionName(track.position());
  String out;
  serializeJson(d, out);
  link_.publish("ack", out);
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
  d["hw"] = "devkit";
  d["ip"] = WiFi.localIP().toString();
  String out;
  serializeJson(d, out);
  link_.publish("status", out, true);
}

void sendState(uint32_t now) {
  JsonDocument d;
  d["position"] = positionName(track.position());
  d["moving"] = track.moving();
  if (track.moving()) d["target"] = positionName(track.target());
  d["train"] = track.trainPresent();
  if (track.sequence().config().sensor2 == Sensor2Role::Zone) d["inside"] = track.sequence().inside();
  d["trainCount"] = track.trainCount();
  const Sequencer &s = track.sequence();
  d["lock"] = s.inSequence() ? "sequence" : s.trainPresent() ? "train" : "none";
  if (s.inSequence()) {
    JsonObject q = d["sequence"].to<JsonObject>();
    q["stage"] = stageName(s.stage());
    q["seen"] = s.seen();
    q["needed"] = s.needed();
    q["phase"] = s.afterSwitch() ? "after" : "before";
    if (s.waitingRelease()) q["waiting"] = "release";
  }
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
  String out;
  serializeJson(d, out);
  if (link_.publish("config", out, true)) configDirty = false;
}

// Change les réglages du circuit. Seuls les champs présents sont modifiés.
// Rend la raison du refus, ou nullptr si tout est bon.
const char *applyConfig(JsonDocument &d) {
  if (track.sequence().inSequence() || track.moving()) return "busy";
  CircuitConfig c = track.sequence().config();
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
  track.setCircuit(c);
  configDirty = true;
  return nullptr;
}

// Le seul endroit où un ordre de mouvement est traité, d'où qu'il vienne.
void order(Position target, const String &id, const char *source) {
  uint32_t now = millis();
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
  }
  stateDirty = true;
}

void onCommand(const char *json, size_t len) {
  JsonDocument d;
  if (deserializeJson(d, json, len)) {
    Serial.println("[cmd] unreadable message ignored");
    return;
  }
  String id = d["id"] | "";
  const char *cmd = d["cmd"] | "";
  if (update_.waiting || update_.running) {
    sendAck(id, "rejected", "updating");
    return;
  }
  if (!strcmp(cmd, "set_position")) {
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
#endif
  } else if (!strcmp(cmd, "update")) {
    if (track.moving() || track.sequence().locked()) {
      sendAck(id, "rejected", "busy");
    } else {
      update_.id = id;
      update_.url = d["url"] | "";
      update_.sha256 = d["sha256"] | "";
      update_.size = d["size"] | 0;
      update_.waiting = true;
    }
  } else if (!strcmp(cmd, "restart")) {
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
  const char *why = updater.install(
      update_.url, update_.sha256, update_.size, [] { link_.loop(millis()); },
      [](int percent) { sendEvent("update_progress", percent); });
  update_.running = false;
  if (why) {
    sendAck(update_.id, "failed", why);
    return;
  }
  sendAck(update_.id, "done");
  delay(100);
  link_.goodbye();
  ESP.restart();
}

void handleButton(uint32_t now) {
  static bool last = false, longDone = false;
  static uint32_t since = 0;
  bool down = digitalRead(PIN_BUTTON) == LOW;
  if (down && !last) {
    since = now;
    longDone = false;
  }
  if (down && !longDone && now - since > 5000) {
    longDone = true;
    link_.factoryReset();
  }
  if (!down && last && !longDone) {
    if (now - since > 2000) {
      // Appui de 2 à 5 s : « la voie est libre ». Abandonne la séquence et oublie le train.
      Serial.println("[button] track declared clear");
      track.cancelSequence();
      stateDirty = true;
    } else if (now - since > 30) {
      order(track.toggleTarget(), "", "button");
    }
  }
  last = down;
}

void handleLed(uint32_t now) {
  bool on;
  switch (link_.state()) {
    case LinkState::Online: on = true; break;
    case LinkState::Setup: on = (now / 800) % 2; break;
    default: on = (now / 150) % 2; break;
  }
  digitalWrite(PIN_LED, on);
}
}  // namespace

void setup() {
  Serial.begin(115200);
  pinMode(PIN_BUTTON, INPUT_PULLUP);
  pinMode(PIN_LED, OUTPUT);
  WiFi.mode(WIFI_STA);
  settings.load();
  Serial.printf("\nMicroCoaster Switch Track %s\n  pairing code : %s\n  technical id  : %s\n", MC_FW_VERSION, settings.pairCodeSpaced().c_str(), settings.moduleId.c_str());
  track.begin((Position)settings.lastPosition, settings.circuit);
  link_.begin(settings, onCommand);
  pairing.begin(settings, link_);
  updater.begin();
}

void loop() {
  uint32_t now = millis();
#ifndef MC_TEST_NO_LINK
  link_.loop(now);
#endif
  pairing.loop(now);
  updater.loop(now, link_.online());
  if (update_.waiting && link_.online()) runUpdate();
  switch (updater.takeOutcome()) {
    case UpdateOutcome::Done: pendingOutcome = "update_done"; break;
    case UpdateOutcome::RolledBack: pendingOutcome = "update_rolled_back"; break;
    default: break;
  }

  track.loop(now);
  handleButton(now);
  handleLed(now);

  bool ok;
  if (track.takeMoveFinished(ok)) {
    settings.savePosition((uint8_t)track.position());
    sendAck(pendingId, ok ? "done" : "failed", ok ? nullptr : "actuator");
    pendingId = "";
    stateDirty = true;
  }
  for (Direction dir; track.takeTrainPass(dir);) sendEvent("train_pass", -1, dir);
  for (SeqEvent e; (e = track.takeSequenceEvent()) != SeqEvent::None;) {
    Serial.printf("[circuit] %s\n", seqEventName(e));
    sendEvent(seqEventName(e));
    stateDirty = true;
  }
  if (track.takeChanged()) stateDirty = true;

  if (link_.takeJustConnected()) {
    sendStatus();
    stateDirty = true;
    configDirty = true;
  }
  if (pendingOutcome && link_.online()) {
    sendStatus();  // la version annoncée n'est plus « à l'essai »
    sendEvent(pendingOutcome);
    pendingOutcome = nullptr;
  }
  if (link_.online() && configDirty) sendConfig();
  if (link_.online() && (stateDirty || now - lastState > STATE_EVERY_MS)) sendState(now);
  delay(2);
}
