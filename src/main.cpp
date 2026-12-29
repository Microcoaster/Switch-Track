// MicroCoaster Switch Track : premier jalon du firmware.
//
// Ce programme tourne sur un ESP32 nu. Il fait tout ce qui ne dépend pas de la
// carte : réglage du Wi-Fi, liaison avec le serveur, ordres, comptes rendus.
// Le changement de voie et le détecteur sont simulés (voir switch_track.cpp).
//
//   Bouton BOOT (IO0)  appui court : change de voie, comme le bouton SWITCH
//                      appui de 2 à 5 s : arrêt d'urgence enclenché : le réarme, rien d'autre
//                                         sinon : « la voie est libre », rend la main après un blocage
//                      appui de 5 à 10 s : rallume le Bluetooth 2 minutes, pour changer de Wi-Fi
//                      appui de 10 s : efface les réglages, retour au mode réglage
//   LED bleue (IO2)    clignote lent : mode réglage, connecte-toi à « MicroCoaster-SwitchTrack-XXXX » (fin de l'identifiant)
//                      clignote vite : Wi-Fi ou serveur absent
//                      fixe          : relié au serveur
//
// Les messages échangés sont décrits dans docs/protocole.md.
#include <Arduino.h>
#include <ArduinoJson.h>
#include "config.h"
#include "guard.h"
#include "link.h"
#include "pairing.h"
#include "switch_track.h"
#include "updater.h"
#include <Ticker.h>
#include <driver/gpio.h>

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
// Compte rendu d'une mise à jour qui n'a pas pu partir (liaison coupée) : envoyé au retour.
struct {
  String id;
  const char *status = nullptr, *reason = nullptr;
} lateAck;
String wifiChangeId;      // ordre de changement de Wi-Fi en attente de son résultat
uint32_t heldMs = 0;      // durée de l'appui en cours sur le bouton, pour le voyant
uint32_t simBlockMs = 0;  // ESP32 nu : durée pendant laquelle faire semblant d'être occupé

SeenIds seenIds;          // les derniers ordres traités (voir guard.h)
uint32_t lastState = 0;
const char *pendingOutcome = nullptr;   // résultat de la dernière mise à jour, à annoncer une fois relié
bool stateDirty = true;
bool configDirty = true;

bool sendAck(const String &id, const char *status, const char *reason = nullptr) {
  if (id.isEmpty()) return true;
  JsonDocument d;
  d["id"] = id;
  d["status"] = status;
  if (reason) d["reason"] = reason;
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
  track.emergencyStop();
  settings.saveStopped(true);
  Serial.printf("[stop] emergency stop (%s)\n", source);
  if (!was) sendEvent("emergency_stop");
  stateDirty = true;
}

void releaseStop(const char *source) {
  if (!track.stopped()) return;
  track.releaseStop();
  settings.saveStopped(false);
  Serial.printf("[stop] released (%s)\n", source);
  sendEvent("stop_released");
  stateDirty = true;
}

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
    case MoveAnswer::Stopped:
      sendAck(id, "rejected", "stopped");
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
      track.simulateWire(d["sensor"] | 1, afterMs, lowMs);
      simBlockMs = blockMs;
      sendAck(id, "done");
    }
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
      }, PIN_BUTTON);
      up.once_ms(50 + ms, +[](int pin) { gpio_set_direction((gpio_num_t)pin, GPIO_MODE_INPUT); }, PIN_BUTTON);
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
  const char *why = updater.install(
      update_.url, update_.sha256, update_.size, [] { link_.loop(millis()); },
      [](int percent) { sendEvent("update_progress", percent); });
  update_.running = false;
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

void handleButton() {
  static bool last = false, longDone = false;
  static uint32_t since = 0, lastLook = 0;
  uint32_t now = millis();
  bool down = digitalRead(PIN_BUTTON) == LOW;
  // Le programme vient d'être occupé ailleurs : la durée de cet appui n'est
  // pas connue. On l'ignore plutôt que de le prendre pour un appui long.
  bool blind = now - lastLook > 250;
  lastLook = now;
  if (blind && (down || last)) {
    longDone = true;
    last = down;
    return;
  }
  if (down && !last) {
    since = now;
    longDone = false;
  }
  heldMs = down && !longDone ? now - since : 0;
  if (down && !longDone && now - since > 10000) {
    longDone = true;
    link_.factoryReset();
  }
  if (!down && last && !longDone) {
    if (now - since > 5000) {
      // Appui de 5 à 10 s : rallume le Bluetooth pour refaire la mise en route, sans rien effacer.
      Serial.println("[button] setup mode for 2 minutes");
      pairing.open(now);
    } else if (now - since > 2000) {
      // Appui de 2 à 5 s. Arrêt d'urgence enclenché : le réarme, et rien d'autre ;
      // un train présent n'est pas oublié. Sinon : « la voie est libre »,
      // abandonne la séquence et oublie le train. Un geste ne fait jamais les deux.
      if (track.stopped()) {
        releaseStop("button");
      } else {
        Serial.println("[button] track declared clear");
        track.cancelSequence();
        stateDirty = true;
      }
    } else if (now - since > 30) {
      order(track.toggleTarget(), "", "button");
    }
  }
  last = down;
}

void handleLed(uint32_t now) {
  bool on;
  // Pendant un appui long, le voyant dit quand relâcher : éteint de 2 à 5 s
  // (réarmement ou voie libre), scintille de 5 à 10 s (mise en route), puis tout s'efface.
  if (heldMs > 5000) {
    digitalWrite(PIN_LED, (now / 60) % 2);
    return;
  }
  if (heldMs > 2000) {
    digitalWrite(PIN_LED, LOW);
    return;
  }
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
  track.begin((Position)(settings.lastPosition <= 2 ? settings.lastPosition : 0), settings.circuit, settings.stopped);
  updater.begin();  // en premier : c'est lui qui surveille un nouveau programme
  link_.begin(settings, onCommand);
  pairing.begin(settings, link_);
}

void loop() {
  uint32_t now = millis();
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
  handleButton();
  handleLed(now);

  // Au départ d'un mouvement, la position retenue devient « inconnue » : si le
  // courant est coupé en route, le module ne croira pas être resté en place.
  if (track.takeMoveStarted()) settings.savePosition(0);

  bool ok;
  if (track.takeMoveFinished(ok)) {
    settings.savePosition((uint8_t)track.position());
    sendAck(pendingId, ok ? "done" : "failed", ok ? nullptr : stopAbort ? "stopped" : "actuator");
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
