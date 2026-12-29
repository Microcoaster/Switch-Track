# Journal des modifications

Les changements notables du projet, du plus récent au plus ancien. Ce qui a été essayé, et ce qui ne l'a pas été, est dans [docs/essais.md](docs/essais.md).

Les parties ont leur propre version : la carte est en v1.0, le programme en `1.0.0-dev.12`.

## [Non publié]

### Carte v1.0

- **28 décembre 2026.** Fichiers publiés dans `hardware/` : schéma, fabrication, projet EasyEDA, manuel en français et en anglais, programme et fiche de tests. La carte n'a jamais été fabriquée.
- **29 décembre 2026.** Fiche de tests complétée : valeurs de conception, colonnes de relevé, marge du BUS pour le vérin.

### Programme du module

Écrit pour un ESP32 nu, où le mouvement de la table est simulé. Il ne pilote pas la carte v1.0.

- **Le socle** : liaison MQTT qui se refait seule, ordres numérotés avec réponse en deux temps, code d'appairage à huit chiffres, mise en route par Bluetooth sans adresse à taper.
- **Les passages de train** : comptage, mode manuel, mode automatique (passage puis marche arrière, spike derrière le train, va-et-vient, alternance).
- **Le second détecteur**, facultatif, au rôle réglable selon son emplacement.
- **La robustesse** : détecteurs lus par interruption, ordres rejoués ignorés, détecteur resté actif signalé, réglages refusés avec un train sur l'aiguillage.
- **Le Wi-Fi** : changement à distance avec retour automatique à l'ancien réseau, oubli d'un module à distance. Ces deux ordres exigent le code d'appairage.
- **La mise à jour par le réseau**, avec empreinte vérifiée, période d'essai et retour automatique à l'ancienne version.
- **L'arrêt d'urgence**, qui reste enclenché après une coupure de courant.
- **`1.0.0-dev.11`** : l'arrêt s'exécute même si son numéro d'ordre a déjà servi, et abandonne une séquence en cours de comptage sans oublier le train. Le mode reste réglable pendant l'arrêt. Dix codes faux en Bluetooth bloquent le module 5 minutes.
- **`1.0.0-dev.12`** : après un réarmement, le premier passage ne lance jamais de séquence. Le bouton tenu de 2 à 5 s pendant l'arrêt réarme seulement. Les noms Bluetooth et Wi-Fi de réglage portent la fin de l'identifiant, plus celle du code.

### Serveur et pages

- **Le serveur** (`tools/banc`) : messages, pages et mises à jour. Pages ouvertes sur cet ordinateur seulement, ordres limités à une liste, codes faux comptés, nouveaux modules freinés, module éteint retiré sans son code. Essais de sécurité dans `securite.js`.
- **Le pupitre** (`tools/pupitre`) : première page de conduite, avec l'aiguillage en 3D.
- **Le poste** (`tools/poste`) : la page de conduite actuelle. Ce qui demande un geste vient en premier ; chaque module a son boîtier, dont la porte s'ouvre sur les réglages.

### Dépôt

- Page refaite autour du module : maquette 3D, animations, schémas, version anglaise.
- Documents relus d'après le code : [protocole](docs/protocole.md) complet, avec des messages relevés, et traduit en anglais ; guides de chaque dossier.
- À chaque pull request, la logique de circuit est essayée et le programme compilé.

### Retiré

- **L'ancien programme 2.0.0**, le 28 décembre 2026. Il était fait pour un montage à pont DRV8871 et ne convient pas à la carte v1.0.

## 2.0.0 - 4 octobre 2025

La première version de ce dépôt, commencée le 1er octobre 2025. Elle porte l'étiquette [v0.0.0], la seule du dépôt, mais son programme se déclarait déjà en 2.0.0.

- Pilotage du vérin par DRV8871 sur les GPIO 21 et 22, en remplacement de la commande directe.
- Signalisation de position par deux LED, sur les GPIO 2 et 4.
- Remontée de la position à chaque connexion et à chaque changement, pour que le serveur ne se désynchronise pas.
- Page de réglage du Wi-Fi, et liaison chiffrée avec le serveur en option.

[Non publié]: https://github.com/Microcoaster/Switch-Track/compare/v0.0.0...HEAD
[v0.0.0]: https://github.com/Microcoaster/Switch-Track/releases/tag/v0.0.0
