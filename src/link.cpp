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

  String ap = "MicroCoaster-SwitchTrack-" + settings.pairCode.substring(4);
  bool connected = wm.autoConnect(ap.c_str());
  state_ = connected ? LinkState::ServerLost : LinkState::Setup;

  mqtt.setCallback(onMessage);
  mqtt.setKeepAlive(10);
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
  mqtt.setServer(settings_->serverHost.c_str(), settings_->serverPort);
  String status = base_ + "status";
  // « Dernière volonté » : si le module disparaît, le serveur publie lui-même
  // qu'il est hors ligne. La WebApp le sait sans attendre.
  bool ok = mqtt.connect(settings_->moduleId.c_str(), settings_->moduleId.c_str(), settings_->pairCode.c_str(),
                         status.c_str(), 1, true, "{\"online\":false}");
  if (!ok) {
    Serial.printf("[link] server refused (code %d), retry in %lu ms\n", mqtt.state(), (unsigned long)retryDelay_);
    nextTry_ = now + retryDelay_;
    retryDelay_ = min<uint32_t>(retryDelay_ * 2, 15000);
    return;
  }
  retryDelay_ = 1000;
  mqtt.subscribe((base_ + "cmd").c_str(), 1);
  state_ = LinkState::Online;
  justConnected_ = true;
  Serial.println("[link] online");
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

void Link::factoryReset() {
  Serial.println("[link] factory reset");
  mqtt.disconnect();
  wm.resetSettings();
  Preferences p;
  p.begin("mc", false);
  p.remove("host");
  p.remove("port");
  p.remove("pos");
  p.end();   // le code d'appairage est gardé : c'est celui de l'étiquette
  delay(300);
  ESP.restart();
}
