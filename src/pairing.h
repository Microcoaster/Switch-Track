// Mise en route par Bluetooth.
// La page « Ajouter un module » se connecte au module, lui demande la liste
// des Wi-Fi qu'il voit, puis lui envoie le Wi-Fi choisi et l'adresse du serveur.
// Rien n'est accepté sans le code d'appairage à huit chiffres du module.
// Le dialogue est décrit dans docs/protocole.md.
#pragma once
#include <Arduino.h>
#include "config.h"
#include "link.h"

class Pairing {
 public:
  void begin(Settings &settings, Link &link);
  void loop(uint32_t now);
  bool active() const { return active_; }

 private:
  void handle(const String &json, uint32_t now);
  void say(const String &json);
  Settings *settings_ = nullptr;
  Link *link_ = nullptr;
  bool active_ = false;
  uint32_t onlineSince_ = 0;
  bool scanning_ = false;
  bool watchingJoin_ = false, watchingServer_ = false;
  uint32_t serverSince_ = 0;
};
