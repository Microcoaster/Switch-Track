#include "pairing.h"
#include <ArduinoJson.h>
#include <NimBLEDevice.h>
#include <WiFi.h>

namespace {
// Identifiants Bluetooth du service de mise en route MicroCoaster.
const char *SVC = "6d630001-7377-4d43-8f1a-0c0a57e20001";
const char *CH_INFO = "6d630002-7377-4d43-8f1a-0c0a57e20001";   // lecture : qui est ce module
const char *CH_RX = "6d630003-7377-4d43-8f1a-0c0a57e20001";     // écriture : demandes de la page
const char *CH_TX = "6d630004-7377-4d43-8f1a-0c0a57e20001";     // notification : réponses du module

NimBLECharacteristic *tx = nullptr;
SemaphoreHandle_t lock;
String inbox;        // dernière demande reçue, lue par la boucle principale
bool hasInbox = false;

// Les demandes arrivent dans la tâche Bluetooth : on les range, la boucle
// principale les traite. Le Wi-Fi n'est jamais touché depuis cette tâche.
class RxCallbacks : public NimBLECharacteristicCallbacks {
  void onWrite(NimBLECharacteristic *c) override {
    std::string v = c->getValue();
    if (v.empty() || v.size() > 400) return;
    xSemaphoreTake(lock, portMAX_DELAY);
    inbox = String(v.c_str());
    hasInbox = true;
    xSemaphoreGive(lock);
  }
};
class ServerCallbacks : public NimBLEServerCallbacks {
  void onConnect(NimBLEServer *s, ble_gap_conn_desc *desc) override {
    Serial.printf("[pairing] bluetooth connected (interval %u)\n", desc->conn_itvl);
  }
  void onDisconnect(NimBLEServer *s) override { Serial.println("[pairing] bluetooth disconnected"); }
};
NimBLEServer *bleServer = nullptr;
}  // namespace

void Pairing::begin(Settings &settings, Link &link) {
  settings_ = &settings;
  link_ = &link;
  lock = xSemaphoreCreateMutex();
  start();
}

void Pairing::open(uint32_t now) {
  keepUntil_ = (now + 120000) | 1;
  onlineSince_ = 0;
  changed_ = true;  // annoncé même s'il était déjà allumé : la fenêtre de 2 minutes repart
  if (active_) return;
  // Le Wi-Fi doit pouvoir se reposer pour partager l'antenne avec le Bluetooth.
  WiFi.setSleep(true);
  start();
}

bool Pairing::takeChanged() {
  bool c = changed_;
  changed_ = false;
  return c;
}

void Pairing::start() {
  Settings &settings = *settings_;
  String name = "Switch Track " + settings.pairCode.substring(4);
  NimBLEDevice::init(name.c_str());
  NimBLEDevice::setMTU(247);
  NimBLEServer *server = NimBLEDevice::createServer();
  bleServer = server;
  server->advertiseOnDisconnect(true);
  server->setCallbacks(new ServerCallbacks());
  NimBLEService *svc = server->createService(SVC);

  JsonDocument d;
  d["name"] = "Switch Track";
  d["type"] = "switch-track";
  d["fw"] = MC_FW_VERSION;
  d["id"] = settings.moduleId;
  String info;
  serializeJson(d, info);
  svc->createCharacteristic(CH_INFO, NIMBLE_PROPERTY::READ)->setValue(std::string(info.c_str()));
  svc->createCharacteristic(CH_RX, NIMBLE_PROPERTY::WRITE)->setCallbacks(new RxCallbacks());
  tx = svc->createCharacteristic(CH_TX, NIMBLE_PROPERTY::NOTIFY);
  svc->start();

  NimBLEAdvertising *adv = NimBLEDevice::getAdvertising();
  adv->addServiceUUID(SVC);
  adv->setScanResponse(true);
  adv->start();
  active_ = true;
  changed_ = true;
  Serial.printf("[pairing] bluetooth ready as '%s'\n", name.c_str());
}

void Pairing::say(const String &json) {
  if (!tx) return;
  tx->setValue(std::string(json.c_str()));
  tx->notify();
  delay(15);   // laisse partir la notification avant la suivante
}

void Pairing::handle(const String &json, uint32_t now) {
  if (guard_.locked()) return say("{\"err\":\"locked\",\"s\":" + String(guard_.secondsLeft(now)) + "}");
  JsonDocument d;
  if (deserializeJson(d, json)) return say("{\"err\":\"unreadable\"}");
  String code = d["code"] | "";
  code.replace(" ", "");
  if (code != settings_->pairCode) {
    guard_.wrong(now);
    Serial.println(guard_.locked() ? "[pairing] wrong code, locked for 5 minutes" : "[pairing] wrong code");
    if (guard_.locked()) return say("{\"err\":\"locked\",\"s\":" + String(guard_.secondsLeft(now)) + "}");
    return say("{\"err\":\"code\"}");
  }
  guard_.right();
  const char *op = d["op"] | "";
  if (!strcmp(op, "scan")) {
    WiFi.scanDelete();
    WiFi.scanNetworks(true);
    scanning_ = true;
  } else if (!strcmp(op, "wifi")) {
    String ssid = d["ssid"] | "";
    if (ssid.isEmpty()) return say("{\"err\":\"ssid\"}");
    String host = d["host"] | "";
    long port = d["port"] | 1883L;
    if (host.length() > 200 || port < 1 || port > 65535) return say("{\"err\":\"server\"}");
    if (!host.isEmpty()) link_->setServer(host, (uint16_t)port);
    link_->joinWifi(ssid, d["pass"] | "", now);
    watchingJoin_ = true;
    watchingServer_ = false;
    say("{\"wifi\":\"connecting\"}");
  } else {
    say("{\"err\":\"op\"}");
  }
}

void Pairing::loop(uint32_t now) {
  guard_.tick(now);
  if (!active_) return;

  // Le Bluetooth ne sert qu'à la mise en route. Une fois le module relié au
  // serveur depuis 30 s et la page partie, on l'éteint : le Wi-Fi peut alors
  // rester éveillé en permanence, et les ordres arrivent sans retard.
  // Il revient au prochain démarrage si le module n'est pas relié.
  if (!link_->online()) onlineSince_ = 0;
  else if (!onlineSince_) onlineSince_ = now | 1;
  if (keepUntil_ && (int32_t)(now - keepUntil_) >= 0) keepUntil_ = 0;
  if (!keepUntil_ && onlineSince_ && (int32_t)(now - onlineSince_) > 30000 && !watchingJoin_ && !watchingServer_ && !scanning_ &&
      bleServer->getConnectedCount() == 0) {
    NimBLEDevice::deinit(true);
    tx = nullptr;
    active_ = false;
    changed_ = true;
    WiFi.setSleep(false);
    Serial.println("[pairing] bluetooth off, wifi fully awake");
    return;
  }

  String msg;
  xSemaphoreTake(lock, portMAX_DELAY);
  if (hasInbox && !guard_.waiting()) {  // après un mauvais code, la demande attend
    msg = inbox;
    hasInbox = false;
  }
  xSemaphoreGive(lock);
  if (msg.length()) handle(msg, now);

  if (scanning_) {
    int n = WiFi.scanComplete();
    if (n >= 0) {
      scanning_ = false;
      // Les réseaux arrivent du plus fort au plus faible ; un même nom n'est donné qu'une fois.
      String seen = "\n";
      int sent = 0;
      for (int i = 0; i < n && sent < 12; i++) {
        String ssid = WiFi.SSID(i);
        if (ssid.isEmpty() || seen.indexOf("\n" + ssid + "\n") >= 0) continue;
        seen += ssid + "\n";
        JsonDocument d;
        d["net"] = ssid;
        d["rssi"] = WiFi.RSSI(i);
        d["lock"] = WiFi.encryptionType(i) != WIFI_AUTH_OPEN;
        String out;
        serializeJson(d, out);
        say(out);
        sent++;
      }
      WiFi.scanDelete();
      say("{\"scan\":\"done\"}");
    } else if (n == WIFI_SCAN_FAILED) {
      scanning_ = false;
      say("{\"scan\":\"failed\"}");
    }
  }

  if (watchingJoin_) {
    JoinResult r = link_->joinResult();
    if (r == JoinResult::Ok) {
      watchingJoin_ = false;
      watchingServer_ = true;
      serverSince_ = now;
      say("{\"wifi\":\"ok\",\"ip\":\"" + WiFi.localIP().toString() + "\"}");
    } else if (r != JoinResult::Pending) {
      watchingJoin_ = false;
      say(r == JoinResult::BadPassword ? "{\"wifi\":\"bad_password\"}" : r == JoinResult::NotFound ? "{\"wifi\":\"not_found\"}" : "{\"wifi\":\"timeout\"}");
    }
  }
  if (watchingServer_) {
    if (link_->online()) {
      watchingServer_ = false;
      say("{\"server\":\"ok\"}");
    } else if (now - serverSince_ > 15000) {
      watchingServer_ = false;
      say("{\"server\":\"unreachable\"}");
    }
  }
}
