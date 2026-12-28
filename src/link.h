// La liaison du module : Wi-Fi, puis serveur de messages (MQTT).
// Elle ne bloque jamais le reste du programme : si le Wi-Fi ou le serveur
// disparaît, les boutons continuent de marcher et la liaison se refait seule.
#pragma once
#include <Arduino.h>
#include <functional>
#include "config.h"

enum class LinkState : uint8_t { Setup, WifiLost, ServerLost, Online };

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
  // Efface le Wi-Fi et le serveur, puis redémarre en mode réglage.
  void factoryReset();

 private:
  void connectServer(uint32_t now);
  Settings *settings_ = nullptr;
  CommandHandler onCommand_;
  LinkState state_ = LinkState::Setup;
  bool justConnected_ = false;
  uint32_t nextTry_ = 0, retryDelay_ = 1000;
  String base_;
};
