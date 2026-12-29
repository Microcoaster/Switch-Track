# Journal des modifications

Tous les changements notables de ce projet sont consignés ici.

## [Unreleased]

- Firmware, premier jalon : réglage du Wi-Fi sur le module, liaison MQTT, ordres avec compte rendu en deux temps, code d'appairage à huit chiffres, mise en route par Bluetooth sans adresse à taper. Tourne sur un ESP32 nu, mouvement simulé. Protocole décrit dans `docs/protocole.md`, banc d'essai dans `tools/banc/`.
- Firmware : comptage des passages et mode automatique (passage puis marche arrière, spike derrière le train, va-et-vient, alternance), réglables à distance et gardés dans le module. Logique essayée sur PC (`test/`) et sur ESP32.
- Firmware : second détecteur, au rôle réglable selon son emplacement autour du module (même voie que le premier, voie directe ou voie déviée de l'autre côté de la table, ou loin après un top hat). Le détecteur 1, lui, fait partie du module.
- Firmware : revue complète. Détecteurs lus par interruption (aucun train perdu quand le réseau occupe le programme), réglages et redémarrage refusés avec un train sur l'aiguillage, détecteur resté actif signalé, ordres rejoués ignorés, Wi-Fi connu réessayé sans fin, programme à l'essai renvoyé aussi s'il se fige. Tableau des essais dans `docs/essais.md`.
- Firmware : changement de Wi-Fi à distance avec retour automatique à l'ancien, oubli d'un module à distance, Bluetooth rallumé par un appui de 5 à 10 s. Ces ordres exigent le code d'appairage. L'effacement complet passe de 5 à 10 s d'appui.
- Firmware : arrêt d'urgence (`stop`, `release_stop`). Coupe le mouvement en cours, bloque la table jusqu'au réarmement, et reste enclenché après une coupure de courant.
- Firmware `1.0.0-dev.13` : programme pour la carte v1.0 (`pio run -e carte-v1`), à côté de celui du kit (`pio run -e devkit`). Pont en H, arrivée vérifiée par deux impulsions de courant, blocage, fil coupé, accus, charge et ses deux blocages, gardes contre un programme figé. Auto-réglage du vérin à la première mise en service. Essayé sur PC avec une carte et un vérin simulés (`docs/verin-simulation.md`) ; aucune carte n'existe encore.
- Kit de développement : les voyants facultatifs `LEFT` et `RIGHT` passent des broches 26 et 27 aux broches 13 et 33. Sur la carte v1.0, 26 et 27 commandent le vérin.
- Banc : chaque carte se voit proposer son propre programme. Le module de la carte v1.0 refuse celui du kit.
- Pupitre (`tools/pupitre`) : une page « Modules » qui liste tous les modules, avec leurs voies et leur arrêt, puis un pupitre par module qui tient sur un écran. Le module y est vu de dessus en 3D, en direct ; commandes de voie, sélecteur manuel / automatique, voie libre, arrêt d'urgence ; réglages du second détecteur, de la séquence, et onglet d'essai. Style de la documentation MicroCoaster.
- Pupitre refait d'après une revue d'experts : la vue du module au centre, les commandes sur une seule rangée basse, les réglages dans une colonne sans onglets. L'arrêt part dès l'appui, le réarmement et la voie libre demandent un appui maintenu d'une seconde. Page « Modules » qui s'adapte au nombre de modules, bouton « Tout arrêter », ajout d'un module par Bluetooth.
- Banc : serveur durci. Pages ouvertes sur ce PC seulement, ordres limités à une liste, code d'appairage jamais renvoyé, chaque module ne peut écrire que sur ses propres sujets, protections contre les pages piégées et les messages malformés. Essais de sécurité automatiques dans `tools/banc/securite.js` (247 vérifications).
- Firmware `1.0.0-dev.11` : l'arrêt d'urgence s'exécute même si son numéro d'ordre a déjà servi, il abandonne une séquence en cours de comptage sans oublier le train, et rien ne bouge au réarmement. Le mode manuel / automatique reste réglable pendant l'arrêt. Après dix codes faux en Bluetooth, le module attend cinq minutes.
- Firmware `1.0.0-dev.12` : après un réarmement, le premier passage ne lance jamais de séquence, et un train vu avant ou pendant l'arrêt n'est plus oublié quand l'arrêt dure. Le bouton tenu 2 à 5 s pendant l'arrêt réarme seulement ; il faut un second appui pour déclarer la voie libre. Les noms Bluetooth et Wi-Fi de réglage portent la fin de l'identifiant, plus celle du code.
- Banc : codes faux comptés aussi par module, toutes adresses confondues, sans pouvoir bloquer le vrai module. Nouveaux modules limités à trois par minute, et un module éteint se retire sans son code (`/module/retirer`, `/module/connus`).
- Firmware : mise à jour à distance avec empreinte vérifiée, période d'essai et retour automatique à l'ancienne version (essayé sur ESP32).
- Firmware : ordre pris en compte en 20 ms, module disparu vu en 4 à 6 s, retour en ligne en 2 s (mesures sur ESP32).
- Retrait du programme 2.0.0 (montage DRV8871) : il ne convient pas à la carte v1.0. Le firmware v1.0 est en cours d'écriture.
- Page du dépôt refaite autour du module : film et plans 3D, planches techniques de la carte v1.0, comportement prévu du firmware.
- Maquette 3D : support de carte sous la voie, câblage du vérin et du détecteur, détecteur encastré dans la voie de sortie.
- Fichiers de la carte v1.0 publiés dans `hardware/` : schéma, fabrication, projet EasyEDA, manuel en français et en anglais, fiche de tests.

## 2.0.0 - 04-10-2025

- Pilotage du vérin par DRV8871 sur les GPIO 21 et 22, en remplacement de la commande directe.
- Signalisation de position par deux LED, sur les GPIO 2 et 4.
- Remontée de la position à chaque connexion et à chaque changement, pour que le serveur ne se désynchronise pas.

## [0.0.0]

- Première version du module d'aiguillage.

[unreleased]: https://github.com/Microcoaster/Switch-Track/compare/v0.0.0...HEAD
[0.0.0]: https://github.com/Microcoaster/Switch-Track/releases/tag/v0.0.0
