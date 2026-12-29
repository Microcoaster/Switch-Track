// Réglages gardés dans la mémoire du module (NVS).
// Rien n'est écrit dans le programme : le même fichier sert pour tous les modules.
#pragma once
#include <Arduino.h>
#include <Preferences.h>
#include <WiFi.h>
#include "circuit.h"

struct Settings {
  String moduleId;      // identifiant technique, tiré de l'adresse du module ; l'utilisateur ne le tape jamais
  String pairCode;      // code d'appairage à 8 chiffres, tiré au hasard au premier démarrage
  String serverHost;    // adresse du serveur de messages (MQTT)
  uint16_t serverPort = 1883;
  uint8_t lastPosition = 0;   // 0 inconnue, 1 gauche, 2 droite
  CircuitConfig circuit;      // type de circuit et ses réglages

  void load() {
    Preferences p;
    p.begin("mc", true);
    pairCode = p.getString("code", "");
    serverHost = p.getString("host", "");
    serverPort = p.getUShort("port", 1883);
    lastPosition = p.getUChar("pos", 0);
    lastRebootId = p.getString("rid", "");
    stopped = p.getBool("stop", false);
    CircuitConfig c;
    c.mode = (CircuitMode)p.getUChar("cmode", 0);
    c.entry = p.getUChar("centry", c.entry);
    c.before = p.getUChar("cbef", c.before);
    c.after = p.getUChar("caft", c.after);
    c.returnHome = p.getBool("chome", c.returnHome);
    c.clearMs = p.getUShort("cclr", c.clearMs);
    c.minGapMs = p.getUShort("cgap", c.minGapMs);
    c.timeoutS = p.getUShort("ctmo", c.timeoutS);
    c.sensor2 = (Sensor2Role)p.getUChar("cs2", 0);
    c.pairMs = p.getUShort("cpair", c.pairMs);
    c.branch = p.getUChar("cs2b", 0);
    if (c.valid()) circuit = c;  // des réglages abîmés laissent les valeurs d'usine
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

  void saveCircuit(const CircuitConfig &c) {
    circuit = c;
    Preferences p;
    p.begin("mc", false);
    p.putUChar("cmode", (uint8_t)c.mode);
    p.putUChar("centry", c.entry);
    p.putUChar("cbef", c.before);
    p.putUChar("caft", c.after);
    p.putBool("chome", c.returnHome);
    p.putUShort("cclr", c.clearMs);
    p.putUShort("cgap", c.minGapMs);
    p.putUShort("ctmo", c.timeoutS);
    p.putUChar("cs2", (uint8_t)c.sensor2);
    p.putUShort("cpair", c.pairMs);
    p.putUChar("cs2b", c.branch);
    p.end();
  }

  // Le code tel qu'on le lit : « 1234 5678 ».
  String pairCodeSpaced() const { return pairCode.substring(0, 4) + " " + pairCode.substring(4); }

  // Ce qui distingue ce module d'un autre dans une liste : « B2C3 » pour
  // MC-ST-A1B2C3. Les noms visibles de tous (Bluetooth, Wi-Fi de réglage) sont
  // faits avec, jamais avec le code d'appairage, même en partie.
  String publicSuffix() const { return moduleId.substring(moduleId.length() - 4); }

  // Numéro du dernier ordre qui a fait redémarrer le module.
  String lastRebootId;
  void saveRebootId(const String &id) {
    lastRebootId = id;
    Preferences p;
    p.begin("mc", false);
    p.putString("rid", id);
    p.end();
  }

  // Arrêt d'urgence enclenché : retenu, pour qu'une coupure de courant ne le lève pas.
  bool stopped = false;
  void saveStopped(bool s) {
    if (s == stopped) return;
    stopped = s;
    Preferences p;
    p.begin("mc", false);
    p.putBool("stop", s);
    p.end();
  }

  void savePosition(uint8_t pos) {
    if (pos == lastPosition) return;
    lastPosition = pos;
    Preferences p;
    p.begin("mc", false);
    p.putUChar("pos", pos);
    p.end();
  }
};
