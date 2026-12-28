#include "link.h"
#include <PubSubClient.h>
#include <WiFi.h>
#include <WiFiManager.h>

namespace {
WiFiClient net;
PubSubClient mqtt(net);
WiFiManager wm;
WiFiManagerParameter *pHost, *pPort, *pCode;
Link::CommandHandler *handler = nullptr;
bool mustSave = false;
volatile uint8_t lastReason = 0;   // pourquoi le Wi-Fi a refusé, d'après l'ESP32

void onMessage(char *topic, byte *payload, unsigned int len) {
  if (handler && *handler) (*handler)((const char *)payload, len);
}
}  // namespace

void Link::begin(Settings &settings, CommandHandler onCommand) {
  settings_ = &settings;
  onCommand_ = onCommand;
  handler = &onCommand_;
  base_ = "mc/v1/" + settings.moduleId + "/";

  // Page de réglage : le module crée son propre Wi-Fi tant qu'il n'en connaît pas.
  static char port[6];
  snprintf(port, sizeof(port), "%u", settings.serverPort);
  pHost = new WiFiManagerParameter("host", "Server address", settings.serverHost.c_str(), 63);
  pPort = new WiFiManagerParameter("port", "Server port", port, 5);
  static String codeHtml;
  codeHtml = "<p>Switch Track &middot; pairing code <b style='font-size:1.3em;letter-spacing:.08em'>" + settings.pairCodeSpaced() + "</b></p>";
  pCode = new WiFiManagerParameter(codeHtml.c_str());
  wm.addParameter(pHost);
  wm.addParameter(pPort);
  wm.addParameter(pCode);
  wm.setSaveParamsCallback([]() { mustSave = true; });
  wm.setConfigPortalBlocking(false);
  wm.setTitle("MicroCoaster");
  wm.setHostname(settings.moduleId.c_str());
  WiFi.mode(WIFI_STA);
  WiFi.setAutoReconnect(true);

  WiFi.onEvent([](WiFiEvent_t, WiFiEventInfo_t info) { lastReason = info.wifi_sta_disconnected.reason; },
               ARDUINO_EVENT_WIFI_STA_DISCONNECTED);
  apName_ = "MicroCoaster-SwitchTrack-" + settings.pairCode.substring(4);
  // Retour rapide : le module a retenu le canal et la borne de son dernier Wi-Fi
  // et s'y présente directement. Une tentative qui cale est relancée au bout
  // d'une seconde plutôt qu'attendue : mesuré sur ESP32, la suivante passe vite.
  // Si rien ne marche (box changée de canal, signal absent), méthode normale.
  bool connected = false;
  {
    Preferences p;
    p.begin("mc", true);
    uint8_t channel = p.getUChar("ch", 0), bssid[6];
    bool known = channel && p.getBytes("bssid", bssid, 6) == 6;
    p.end();
    String ssid = wm.getWiFiSSID(true), pass = wm.getWiFiPass(true);
    for (int attempt = 1; known && ssid.length() && !connected && attempt <= 3; attempt++) {
      WiFi.begin(ssid.c_str(), pass.c_str(), channel, bssid, true);
      for (uint32_t t = millis(); WiFi.status() != WL_CONNECTED && millis() - t < 1000;) delay(5);
      connected = WiFi.status() == WL_CONNECTED;
      Serial.printf("[link] fast wifi, attempt %d : %s\n", attempt, connected ? "ok" : "no");
      if (!connected) WiFi.disconnect();
    }
  }
  if (!connected) connected = wm.autoConnect(apName_.c_str());
  state_ = connected ? LinkState::ServerLost : LinkState::Setup;

  mqtt.setCallback(onMessage);
  // Le serveur déclare le module disparu après 1,5 fois ce délai, soit 6 s.
  mqtt.setKeepAlive(4);
  mqtt.setSocketTimeout(3);
  mqtt.setBufferSize(1024);
}

void Link::loop(uint32_t now) {
  wm.process();
  if (mustSave) {
    mustSave = false;
    settings_->serverHost = pHost->getValue();
    settings_->serverPort = (uint16_t)atoi(pPort->getValue());
    if (!settings_->serverPort) settings_->serverPort = 1883;
    settings_->saveServer();
    Serial.printf("[link] server saved: %s:%u\n", settings_->serverHost.c_str(), settings_->serverPort);
  }

  if (join_ == JoinResult::Pending) {
    uint8_t r = lastReason;
    if (WiFi.status() == WL_CONNECTED) join_ = JoinResult::Ok;
    else if (r == 201) join_ = JoinResult::NotFound;
    else if (r == 2 || r == 15 || r == 202 || r == 204) join_ = JoinResult::BadPassword;
    else if (now - joinStart_ > 20000) join_ = JoinResult::Timeout;
    if (join_ != JoinResult::Pending && join_ != JoinResult::Ok) {
      // Échec : on oublie ce Wi-Fi et on rouvre le mode réglage.
      WiFi.disconnect(true, true);
      wm.startConfigPortal(apName_.c_str());
      state_ = LinkState::Setup;
    }
  }

  if (WiFi.status() != WL_CONNECTED) {
    if (state_ != LinkState::Setup || !wm.getConfigPortalActive()) {
      if (state_ == LinkState::Online) mqtt.disconnect();
      state_ = wm.getConfigPortalActive() ? LinkState::Setup : LinkState::WifiLost;
    }
    return;
  }

  if (mqtt.connected()) {
    mqtt.loop();
    state_ = LinkState::Online;
    return;
  }
  if (state_ == LinkState::Online) Serial.println("[link] server lost");
  state_ = LinkState::ServerLost;
  if ((int32_t)(now - nextTry_) >= 0) connectServer(now);
}

void Link::connectServer(uint32_t now) {
  if (settings_->serverHost.isEmpty()) {
    nextTry_ = now + 5000;
    return;
  }
  // La mise en route peut donner plusieurs adresses, séparées par des virgules
  // (un PC en a souvent plusieurs). On les essaie tour à tour et on garde la bonne.
  static String host;
  {
    const String &all = settings_->serverHost;
    int count = 1;
    for (char c : all) count += c == ',';
    int want = hostIndex_ % count, start = 0;
    for (int i = 0; i < want; i++) start = all.indexOf(',', start) + 1;
    int end = all.indexOf(',', start);
    host = all.substring(start, end < 0 ? all.length() : end);
    host.trim();
  }
  mqtt.setServer(host.c_str(), settings_->serverPort);
  String status = base_ + "status";
  // « Dernière volonté » : si le module disparaît, le serveur publie lui-même
  // qu'il est hors ligne. La WebApp le sait sans attendre.
  bool ok = mqtt.connect(settings_->moduleId.c_str(), settings_->moduleId.c_str(), settings_->pairCode.c_str(),
                         status.c_str(), 1, true, "{\"online\":false}");
  if (!ok) {
    Serial.printf("[link] server refused (code %d), retry in %lu ms\n", mqtt.state(), (unsigned long)retryDelay_);
    hostIndex_++;
    nextTry_ = now + retryDelay_;
    retryDelay_ = min<uint32_t>(retryDelay_ * 2, 15000);
    return;
  }
  retryDelay_ = 1000;
  if (host != settings_->serverHost) {
    settings_->serverHost = host;
    settings_->saveServer();
  }
  {
    // Retient le canal et la borne pour le prochain démarrage.
    Preferences p;
    p.begin("mc", false);
    uint8_t old[6] = {0};
    p.getBytes("bssid", old, 6);
    if (p.getUChar("ch", 0) != WiFi.channel() || memcmp(old, WiFi.BSSID(), 6)) {
      p.putUChar("ch", WiFi.channel());
      p.putBytes("bssid", WiFi.BSSID(), 6);
    }
    p.end();
  }
  mqtt.subscribe((base_ + "cmd").c_str(), 1);
  state_ = LinkState::Online;
  justConnected_ = true;
  Serial.println("[link] online");
}

void Link::joinWifi(const String &ssid, const String &password, uint32_t now) {
  Serial.printf("[link] joining wifi '%s'\n", ssid.c_str());
  if (wm.getConfigPortalActive()) wm.stopConfigPortal();
  mqtt.disconnect();
  WiFi.mode(WIFI_STA);
  lastReason = 0;
  WiFi.begin(ssid.c_str(), password.c_str());
  join_ = JoinResult::Pending;
  joinStart_ = now;
  state_ = LinkState::WifiLost;
}

void Link::setServer(const String &host, uint16_t port) {
  settings_->serverHost = host;
  settings_->serverPort = port ? port : 1883;
  settings_->saveServer();
  mqtt.disconnect();
  hostIndex_ = 0;
  nextTry_ = 0;
  retryDelay_ = 1000;
}

bool Link::takeJustConnected() {
  bool c = justConnected_;
  justConnected_ = false;
  return c;
}

bool Link::publish(const char *subject, const String &json, bool retained) {
  if (!mqtt.connected()) return false;
  return mqtt.publish((base_ + subject).c_str(), json.c_str(), retained);
}

void Link::goodbye() {
  // Arrêt voulu : on le dit tout de suite, sans attendre que le serveur s'en aperçoive.
  if (!mqtt.connected()) return;
  mqtt.publish((base_ + "status").c_str(), "{\"online\":false}", true);
  mqtt.loop();
  delay(100);
  mqtt.disconnect();
}

void Link::factoryReset() {
  Serial.println("[link] factory reset");
  goodbye();
  wm.resetSettings();
  Preferences p;
  p.begin("mc", false);
  p.remove("host");
  p.remove("port");
  p.remove("pos");
  p.remove("ch");
  for (const char *k : {"cmode", "centry", "cbef", "caft", "chome", "cclr", "cgap", "ctmo", "cs2", "cpair"}) p.remove(k);
  p.remove("bssid");
  p.end();   // le code d'appairage est gardé : c'est celui de l'étiquette
  delay(300);
  ESP.restart();
}
