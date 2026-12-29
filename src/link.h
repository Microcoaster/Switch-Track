// La liaison du module : Wi-Fi, puis serveur de messages (MQTT).
// Si le Wi-Fi ou le serveur disparaît, le module continue de marcher seul et
// la liaison se refait d'elle-même, sans limite de temps. Un essai de
// connexion au serveur peut occuper le programme jusqu'à 3 secondes : c'est
// pourquoi les détecteurs sont lus par interruption (voir switch_track.cpp).
#pragma once
#include <Arduino.h>
#include <functional>
#include "config.h"

enum class LinkState : uint8_t { Setup, WifiLost, ServerLost, Online };
enum class JoinResult : uint8_t { None, Pending, Ok, BadPassword, NotFound, Timeout };
enum class WifiChange : uint8_t { None, Trying, Reverting, Ok, Failed };

class Link {
 public:
  using CommandHandler = std::function<void(const char *json, size_t len)>;

  void begin(Settings &settings, CommandHandler onCommand);
  void loop(uint32_t now);

  LinkState state() const { return state_; }
  bool online() const { return state_ == LinkState::Online; }
  // Vrai une seule fois après chaque (re)connexion au serveur.
  bool takeJustConnected();

  // Publie sur mc/v1/<module>/<sujet>. Sans effet hors ligne.
  bool publish(const char *subject, const String &json, bool retained = false);
  // Rejoint un Wi-Fi donné par la mise en route Bluetooth. Le résultat se lit
  // ensuite avec joinResult().
  void joinWifi(const String &ssid, const String &password, uint32_t now);
  JoinResult joinResult() const { return join_; }
  void setServer(const String &host, uint16_t port);
  // Change de Wi-Fi à distance. Si le module ne retrouve pas son serveur par le
  // nouveau Wi-Fi en 30 secondes, il revient à l'ancien : on ne le perd pas.
  void changeWifi(const String &ssid, const String &password, uint32_t now);
  bool changingWifi() const { return change_ == WifiChange::Trying || change_ == WifiChange::Reverting; }
  // Rend une seule fois Ok ou Failed, une fois le module de nouveau relié.
  WifiChange takeWifiChange();

  // Annonce « hors ligne » avant un arrêt voulu (redémarrage, remise à zéro).
  void goodbye();
  // Efface le Wi-Fi et le serveur, puis redémarre en mode réglage.
  void factoryReset();

 private:
  void connectServer(uint32_t now);
  Settings *settings_ = nullptr;
  CommandHandler onCommand_;
  LinkState state_ = LinkState::Setup;
  bool justConnected_ = false;
  JoinResult join_ = JoinResult::None;
  uint32_t joinStart_ = 0;
  String apName_;
  uint8_t hostIndex_ = 0;   // plusieurs adresses possibles : on les essaie tour à tour
  uint32_t nextTry_ = 0, retryDelay_ = 1000;
  String ssid_, pass_;      // le Wi-Fi connu du module
  uint32_t wifiTry_ = 0;
  WifiChange change_ = WifiChange::None;
  String prevSsid_, prevPass_;
  uint32_t changeStart_ = 0;
  String base_;
};
