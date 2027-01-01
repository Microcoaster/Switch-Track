// Mise à jour à distance du programme du module.
//
// Le module télécharge le nouveau programme, vérifie son empreinte, l'écrit à
// côté de l'ancien, puis redémarre dessus. Le nouveau programme n'est gardé
// que s'il réussit à se relier au serveur. S'il plante, ou s'il n'y arrive
// pas en 90 secondes, le module redémarre sur l'ancien, resté intact.
#pragma once
#include <Arduino.h>
#include <functional>

enum class UpdateOutcome : uint8_t { None, Done, RolledBack };

class Updater {
 public:
  // À appeler au démarrage : regarde si l'on sort d'une mise à jour.
  void begin();
  // À appeler à chaque tour de boucle. `online` : le module est relié au serveur.
  void loop(uint32_t now, bool online);
  // Le nouveau programme tourne mais n'est pas encore confirmé.
  bool onTrial() const { return trial_; }
  // Rend une seule fois le résultat de la dernière mise à jour.
  UpdateOutcome takeOutcome();

  // Télécharge et installe. Bloque le temps du téléchargement ; `keepAlive` est
  // appelé souvent pour garder la liaison en vie, `progress` tous les 10 %.
  // Rend nullptr si tout est prêt (il reste à redémarrer), sinon la raison de l'échec.
  const char *install(const String &url, const String &sha256, size_t size,
                      std::function<void()> keepAlive, std::function<void(int)> progress);

 private:
  bool trial_ = false;
  uint32_t onlineSince_ = 0;
  UpdateOutcome outcome_ = UpdateOutcome::None;
};
