// Mise en route par Bluetooth.
// La page « Ajouter un module » se connecte au module, lui demande la liste
// des Wi-Fi qu'il voit, puis lui envoie le Wi-Fi choisi et l'adresse du serveur.
// Rien n'est accepté sans le code d'appairage à huit chiffres du module. Après
// un mauvais code, la demande suivante attend 2 secondes ; au bout de dix, le
// module refuse tout pendant 5 minutes.
// Le dialogue est décrit dans docs/protocole.md.
#pragma once
#include <Arduino.h>
#include "config.h"
#include "guard.h"
#include "link.h"

class Pairing {
 public:
  void begin(Settings &settings, Link &link);
  void loop(uint32_t now);
  bool active() const { return active_; }
  // Rallume le Bluetooth pour 2 minutes, sans rien effacer (geste sur le bouton).
  void open(uint32_t now);
  // Vrai une seule fois à chaque allumage ou extinction du Bluetooth.
  bool takeChanged();

 private:
  void handle(const String &json, uint32_t now);
  void say(const String &json);
  Settings *settings_ = nullptr;
  Link *link_ = nullptr;
  void start();
  bool active_ = false, changed_ = false;
  uint32_t keepUntil_ = 0;   // 0 = pas de fenêtre ouverte à la main
  uint32_t onlineSince_ = 0;
  bool scanning_ = false;
  bool watchingJoin_ = false, watchingServer_ = false;
  uint32_t serverSince_ = 0;
  CodeGuard guard_;
};
