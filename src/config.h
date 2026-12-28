// Réglages gardés dans la mémoire du module (NVS).
// Rien n'est écrit dans le programme : le même fichier sert pour tous les modules.
#pragma once
#include <Arduino.h>
#include <Preferences.h>
#include <WiFi.h>

struct Settings {
  String moduleId;      // identifiant technique, tiré de l'adresse du module ; l'utilisateur ne le tape jamais
  String pairCode;      // code d'appairage à 8 chiffres, tiré au hasard au premier démarrage
  String serverHost;    // adresse du serveur de messages (MQTT)
  uint16_t serverPort = 1883;
  uint8_t lastPosition = 0;   // 0 inconnue, 1 gauche, 2 droite

  void load() {
    Preferences p;
    p.begin("mc", true);
    pairCode = p.getString("code", "");
    serverHost = p.getString("host", "");
    serverPort = p.getUShort("port", 1883);
    lastPosition = p.getUChar("pos", 0);
    p.end();
    if (pairCode.length() != 8) {
      char c[9];
      snprintf(c, sizeof(c), "%08lu", (unsigned long)(esp_random() % 100000000UL));
      pairCode = c;
      Preferences w;
      w.begin("mc", false);
      w.putString("code", pairCode);
      w.end();
    }
    uint8_t mac[6];
    WiFi.macAddress(mac);
    char id[16];
    snprintf(id, sizeof(id), "MC-ST-%02X%02X%02X", mac[3], mac[4], mac[5]);
    moduleId = id;
  }

  void saveServer() {
    Preferences p;
    p.begin("mc", false);
    p.putString("host", serverHost);
    p.putUShort("port", serverPort);
    p.end();
  }

  // Le code tel qu'on le lit : « 1234 5678 ».
  String pairCodeSpaced() const { return pairCode.substring(0, 4) + " " + pairCode.substring(4); }

  void savePosition(uint8_t pos) {
    if (pos == lastPosition) return;
    lastPosition = pos;
    Preferences p;
    p.begin("mc", false);
    p.putUChar("pos", pos);
    p.end();
  }
};
