#include "link.h"
#include <PubSubClient.h>
#include <WiFi.h>
#include <WiFiManager.h>

namespace {
WiFiClient net;
PubSubClient mqtt(net);
WiFiManager wm;
WiFiManagerParameter *pHost, *pPort;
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
  wm.addParameter(pHost);
  wm.addParameter(pPort);
  wm.setSaveParamsCallback([]() { mustSave = true; });
  // Ce Wi-Fi de réglage est ouvert à qui passe : sa page ne montre pas le code
  // d'appairage, et la page d'envoi de programme de la bibliothèque est fermée
  // (le premier gestionnaire déclaré pour une adresse est celui qui répond).
  wm.setWebServerCallback([]() {
    auto closed = []() { wm.server->send(404, "text/plain", "not available"); };
    wm.server->on("/update", closed);
    wm.server->on("/u", closed);
  });
  wm.setConfigPortalBlocking(false);
  wm.setTitle("MicroCoaster");
  wm.setHostname(settings.moduleId.c_str());
  WiFi.mode(WIFI_STA);
  WiFi.setAutoReconnect(true);

  WiFi.onEvent([](WiFiEvent_t, WiFiEventInfo_t info) { lastReason = info.wifi_sta_disconnected.reason; },
               ARDUINO_EVENT_WIFI_STA_DISCONNECTED);
  apName_ = "MicroCoaster-SwitchTrack-" + settings.publicSuffix();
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
    ssid_ = wm.getWiFiSSID(true);
    pass_ = wm.getWiFiPass(true);
    // Le canal et la borne imposés ne valent que pour cet essai : ils ne sont
    // pas écrits dans la mémoire du Wi-Fi, qui garde seulement nom et mot de passe.
    WiFi.persistent(false);
    for (int attempt = 1; known && ssid_.length() && !connected && attempt <= 3; attempt++) {
      WiFi.begin(ssid_.c_str(), pass_.c_str(), channel, bssid, true);
      for (uint32_t t = millis(); WiFi.status() != WL_CONNECTED && millis() - t < 1000;) delay(5);
      connected = WiFi.status() == WL_CONNECTED;
      Serial.printf("[link] fast wifi, attempt %d : %s\n", attempt, connected ? "ok" : "no");
      if (!connected) WiFi.disconnect();
    }
  }
  if (connected) {
    state_ = LinkState::ServerLost;
  } else if (ssid_.length()) {
    // Le module connaît un Wi-Fi mais ne le trouve pas (box pas encore
    // rallumée après une coupure de courant, par exemple). Il ne retourne pas
    // en mode réglage : il réessaie sans fin, voir loop().
    WiFi.begin(ssid_.c_str(), pass_.c_str());
    wifiTry_ = millis();
    state_ = LinkState::WifiLost;
  } else {
    // Aucun Wi-Fi connu : mode réglage.
    WiFi.persistent(true);
    state_ = wm.autoConnect(apName_.c_str()) ? LinkState::ServerLost : LinkState::Setup;
  }

  mqtt.setCallback(onMessage);
  // Le serveur déclare le module disparu après 1,5 fois ce délai, soit 6 s.
  mqtt.setKeepAlive(4);
  mqtt.setSocketTimeout(3);
  mqtt.setBufferSize(1536);   // l'état de la carte v1.0, tous champs présents, dépasse 1 Ko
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

  // Changement de Wi-Fi à l'essai : sans serveur au bout de 30 s, retour à l'ancien.
  if (change_ == WifiChange::Trying && now - changeStart_ > 30000) {
    Serial.println("[link] new wifi did not work, back to the previous one");
    change_ = WifiChange::Reverting;
    ssid_ = prevSsid_;
    pass_ = prevPass_;
    mqtt.disconnect();
    WiFi.persistent(true);
    WiFi.disconnect();
    WiFi.begin(ssid_.c_str(), pass_.c_str());
    wifiTry_ = now;
    state_ = LinkState::WifiLost;
  }

  if (join_ == JoinResult::Pending) {
    uint8_t r = lastReason;
    if (WiFi.status() == WL_CONNECTED) join_ = JoinResult::Ok;
    else if (r == 201) join_ = JoinResult::NotFound;
    else if (r == 15 || r == 202 || r == 204) join_ = JoinResult::BadPassword;
    else if (now - joinStart_ > 20000) join_ = JoinResult::Timeout;
    if (join_ != JoinResult::Pending && join_ != JoinResult::Ok) {
      // Échec : on oublie ce Wi-Fi et on rouvre le mode réglage.
      WiFi.disconnect(true, true);
      ssid_ = "";
      pass_ = "";
      wm.startConfigPortal(apName_.c_str());
      state_ = LinkState::Setup;
    }
  }

  if (WiFi.status() != WL_CONNECTED) {
    if (state_ == LinkState::Online) mqtt.disconnect();
    if (wm.getConfigPortalActive()) {
      state_ = LinkState::Setup;
    } else {
      state_ = LinkState::WifiLost;
      // Wi-Fi connu mais absent : nouvel essai toutes les 15 s, sans borne ni
      // canal imposés (la box a pu être remplacée par une autre du même nom).
      if (join_ != JoinResult::Pending && ssid_.length() && now - wifiTry_ > 15000) {
        wifiTry_ = now;
        Serial.println("[link] wifi still absent, trying again");
        WiFi.disconnect();
        WiFi.begin(ssid_.c_str(), pass_.c_str());
      }
    }
    return;
  }
  if (ssid_.isEmpty()) {  // Wi-Fi donné par la page de réglage : on le retient pour les nouveaux essais
    ssid_ = WiFi.SSID();
    pass_ = WiFi.psk();
  }

  if (mqtt.connected()) {
    mqtt.loop();
    state_ = LinkState::Online;
    return;
  }
  if (state_ != LinkState::ServerLost) {
    // La liaison vient de tomber, ou le Wi-Fi de revenir : nouvel essai tout de suite.
    if (state_ == LinkState::Online) Serial.println("[link] server lost");
    nextTry_ = now;
    retryDelay_ = 1000;
  }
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
  if (change_ == WifiChange::Trying) change_ = WifiChange::Ok;
  else if (change_ == WifiChange::Reverting) change_ = WifiChange::Failed;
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
  WiFi.persistent(true);  // ce Wi-Fi-là est à retenir
  ssid_ = ssid;
  pass_ = password;
  WiFi.begin(ssid.c_str(), password.c_str());
  join_ = JoinResult::Pending;
  joinStart_ = now;
  state_ = LinkState::WifiLost;
}

void Link::changeWifi(const String &ssid, const String &password, uint32_t now) {
  Serial.printf("[link] trying wifi '%s'\n", ssid.c_str());
  goodbye();
  prevSsid_ = ssid_;
  prevPass_ = pass_;
  ssid_ = ssid;
  pass_ = password;
  change_ = WifiChange::Trying;
  changeStart_ = now;
  join_ = JoinResult::None;
  WiFi.persistent(true);
  WiFi.disconnect();
  WiFi.begin(ssid_.c_str(), pass_.c_str());
  wifiTry_ = now;
  state_ = LinkState::WifiLost;
}

WifiChange Link::takeWifiChange() {
  if (change_ != WifiChange::Ok && change_ != WifiChange::Failed) return WifiChange::None;
  WifiChange c = change_;
  change_ = WifiChange::None;
  prevPass_ = "";
  return c;
}

void Link::setServer(const String &host, uint16_t port) {
  settings_->serverHost = host;
  settings_->serverPort = port ? port : 1883;
  settings_->saveServer();
  mqtt.disconnect();
  hostIndex_ = 0;
  nextTry_ = millis();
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
  for (const char *k : {"cmode", "centry", "cbef", "caft", "chome", "cclr", "cgap", "ctmo", "cs2", "cpair", "cs2b", "stop"}) p.remove(k);
  p.remove("bssid");
  p.end();   // le code d'appairage est gardé : c'est celui de l'étiquette
  delay(300);
  ESP.restart();
}
