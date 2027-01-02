# Journal des modifications

Les changements notables du projet, du plus récent au plus ancien. Ce qui a été essayé, et ce qui ne l'a pas été, est dans `docs/essais.md`.

Les parties ont leur propre version : la carte est en v1.0, le programme en `1.0.0-dev.14`.

## Non publié

### Impression 3D

- **2 janvier 2027, les pièces à imprimer.** Le dossier `impression-3d/` réunit huit plateaux prêts pour une Creality K1C, les 34 pièces en STL, le châssis et la table d'un seul tenant, et un guide en français et en anglais. Les logements de piles sont retirés, la carte a son support, le capteur son logement dans la voie, et la table glisse de 30,00 mm au lieu de 30,26. La carte a aussi un capot et un bac aérés, le symbole MicroCoaster est sur le socle, et les 30 vis sont listées avec leur place et leur longueur. Une animation montre tout le montage, pièce par pièce. Rien n'a encore été imprimé.

### Pages du dépôt

- **31 décembre 2026, plaques de sol refaites.** Elles suivent maintenant la pièce d'origine : encoches carrées à angles droits où entre la languette des pieds, douilles rondes, bouts arrondis, anneau glissé sous la plaque voisine. Les images du circuit, l'animation du cycle complet et le manuel sont refaits.
- **31 décembre 2026, une page qui présente.** La page du projet ne garde que la présentation technique et visuelle. Les modes d'emploi ont leurs propres documents : `docs/firmware.md`, `docs/application.md` et `docs/mise-en-service.md`, en français et en anglais. Les fichiers s'ouvrent en cliquant sur leur image, faite par `docs/tools/vignettes.py`. La démonstration du poste de conduite remarche, et la carte en 3D s'ouvre dans le navigateur.
- **30 décembre 2026, des boutons à la place des liens bleus.** Le choix de la langue, les sommaires, les documents et les téléchargements sont des images à cliquer, en clair et en sombre, en français et en anglais. Les renvois dans le texte sont écrits en toutes lettres. Les boutons sont décrits dans `docs/tools/boutons.py` et se refont avec les autres images.

### Carte v1.0

- **30 décembre 2026, l'alimentation refaite.** C'est le plus gros changement de la carte. Elle garde sa taille, ses trous, ses prises, ses boutons et ses LED, et passe de 189 à 232 composants.
  - **6 V au vérin dès que les accus sont bons**, USB branché ou non. Avant, il recevait moins de 5 V sur USB. Le chargeur alimente maintenant toute la carte, et les accus aident l'USB quand un effort le demande.
  - **La carte prend ce que la prise USB peut donner**, et pas plus : 0,5 A, 1,3 A ou 2,45 A. Avant, elle demandait la même chose à toutes.
  - **Sans accus**, le vérin reçoit 5 V sur une prise de 3 A et 4 V sur 1,5 A. Sur 0,5 A, le mouvement est refusé.
  - **Un second surveillant coupe la charge** vers 4,25 V par accu, même si le programme se trompe.
  - **Les points de test des accus ne peuvent plus faire de court-circuit** : 1 kΩ dans chacun.
  - **Nouveau brochage de l'ESP32** : l'ancien programme ne convient plus. Le nouveau est `1.0.0-dev.14`.
  - **Pistes de puissance élargies** à 1,20 mm, et textes imprimés replacés : aucun n'est plus percé par un trou.
  - **Retiré** : le sélecteur de source et ses 11 pièces. Étudiés puis écartés : les capteurs de position et une sonde de température à fils.
  - **Rien n'est mesuré** : la carte n'a jamais été fabriquée. Le premier point à essayer est le courant pris sur une prise de 3 A sans accus (fiche, étape 2.9). Le détail est dans la douzième passe du rapport de conception.
  - Le manuel (édition C), la fiche de mise en service, le schéma complété (10 feuilles) et les images suivent. Un schéma nouveau montre ce que permet chaque source.
- **30 décembre 2026, schéma rangé.** Les textes du schéma ne se chevauchent plus, les titres des blocs sont tous en anglais avec un cadre par fonction, et la deuxième feuille s'appelle « Battery & Charger ». Rien d'électrique ne change : mêmes 113 liaisons et 584 broches, mêmes composants, tracé et fichiers de fabrication inchangés.
- **30 décembre 2026.** Le projet EasyEDA ne contient plus que le Switch Track, son schéma et son tracé. La carte n'a pas changé.
- **29 décembre 2026.** Fiche de tests complétée : valeurs de conception, colonnes de relevé, marge du BUS pour le vérin (environ 4,8 V sur USB).
- **29 décembre 2026, retouches.** La carte garde le nom v1.0 jusqu'à sa première fabrication.
  - Ouvertures du vernis resserrées autour de `USB1`, `U4`, `U7`, `U9` et `U101`. La bande de vernis la plus fine fait 0,149 mm : toutes les couleurs peuvent être commandées. La remarque « Solder mask bridge is required » est à joindre à la commande.
  - Point de test `MID` déplacé au bord droit de la carte, à côté de la pastille d'accu de la même liaison. Il était trop près de `B-` : les relier met un accu en court-circuit.
  - Sérigraphie : le cadre H-BRIDGE ne passe plus sur `C92`.
  - Schéma, première page : textes périmés retirés, titres ERROR LED et TRAIN LED.
  - Rien d'autre ne change : perçages, contour, nomenclature, placement et liaisons sont les mêmes (113 liaisons, 584 broches). 0 erreur aux contrôles du tracé et du schéma.
- **28 décembre 2026.** Fichiers publiés dans `hardware/` : schéma, fabrication, projet EasyEDA, manuel en français et en anglais, programme et fiche de tests. La carte n'a jamais été fabriquée.

### Programme du module

Deux programmes, faits des mêmes sources : `devkit` pour un ESP32 nu, où le mouvement de la table est simulé, et `carte-v1` pour la carte v1.0.

- **`1.0.0-dev.14`** : le programme de la carte v1.0 à l'alimentation refaite, où le vérin, l'ESP32 et le pont vivent sur la sortie du chargeur (6,2 à 8,5 V). Il n'a tourné que sur PC, avec une carte simulée.
  - **6 V au vérin, même sur USB** : la tension est réglée avant chaque départ. Avec des accus bons, 6 V quelle que soit la prise. Sans accus, 5 V sur une prise de 3 A et 4 V sur une prise de 1,5 A. Sur 0,5 A, le mouvement est refusé (`source_weak`).
  - **USB branché ne veut plus dire « tout va bien »** : la tension est surveillée aussi sur USB. Elle baisse : le vérin ralentit, puis s'arrête (`supply_low`).
  - **La charge** : 24 heures au plus sur une prise de 0,5 A, 12 sinon. L'arrêt à 8,0 V par temps chaud et la coupure du surveillant d'accus sont des fins normales.
  - **Les LED** `LEFT` et `RIGHT`, `ERR` et `TRAIN` partagent une broche par paire.
  - **Nouveau brochage, nouveau nom interne `v1.0r2`** : la carte refuse par le réseau le programme `1.0.0-dev.13`, et inversement. L'ancien brochage, jamais fabriqué, n'est plus pris en charge.
  - **ESP32 nu** : la LED facultative `RIGHT` passe de IO33 à IO15.
  - **Le programme de test** de la carte suit le nouveau brochage et couvre les nouveaux essais.
- **`1.0.0-dev.13`** : le programme de la carte v1.0, à côté de celui de l'ESP32 nu. Il n'a tourné que sur PC, avec une carte, un vérin et des accus simulés.
  - **Le vérin** : pont en H, arrivée vérifiée par deux impulsions de courant, arrêt sur blocage, fil coupé ou durée dépassée.
  - **L'auto-réglage** : le module mesure son vérin à la première mise en service et en tire ses seuils. Les seuils de départ viennent d'un modèle calculé (`docs/verin-simulation.md`).
  - **Les accus et la charge** : chaque accu mesuré au repos, charge derrière ses deux blocages, mouvement refusé puis veille quand les accus faiblissent.
  - **Les gardes** : sorties remises au repos si le programme plante ou se fige.
  - **Chaque carte a son programme** : le module de la carte v1.0 refuse, par le réseau, celui de l'ESP32 nu.
  - **ESP32 nu** : les LED facultatives `LEFT` et `RIGHT` passent de IO26 et IO27 à IO13 et IO33. Sur la carte v1.0, IO26 et IO27 commandent le vérin. La compilation s'arrête si une LED revient sur une broche du vérin ou de la charge.
- **`1.0.0-dev.12`** : après un réarmement, le premier passage ne lance jamais de séquence. Le bouton tenu de 2 à 5 s pendant l'arrêt réarme seulement. Les noms Bluetooth et Wi-Fi de réglage portent la fin de l'identifiant, plus celle du code.
- **`1.0.0-dev.11`** : l'arrêt s'exécute même si son numéro d'ordre a déjà servi, et abandonne une séquence en cours de comptage sans oublier le train. Le mode reste réglable pendant l'arrêt. Dix codes faux en Bluetooth bloquent le module 5 minutes.
- **Le socle** : liaison MQTT qui se refait seule, ordres numérotés avec réponse en deux temps, code d'appairage à huit chiffres, mise en route par Bluetooth sans adresse à taper.
- **Les passages de train** : comptage, mode manuel, mode automatique (passage puis marche arrière, spike derrière le train, va-et-vient, alternance).
- **Le second détecteur**, facultatif, au rôle réglable selon son emplacement.
- **La robustesse** : détecteurs lus par interruption, ordres rejoués ignorés, détecteur resté actif signalé, réglages refusés avec un train sur l'aiguillage.
- **Le Wi-Fi** : changement à distance avec retour automatique à l'ancien réseau, oubli d'un module à distance. Ces deux ordres exigent le code d'appairage.
- **La mise à jour par le réseau**, avec empreinte vérifiée, période d'essai et retour automatique à l'ancienne version.
- **L'arrêt d'urgence**, qui reste enclenché après une coupure de courant.

### Serveur et pages

- **30 décembre 2026, les poignées du boîtier.** Celles des deux volets sont au bord libre, devant le loquet, et sortent de l'écran avec lui quand la vue s'approche. Toute la partie ouverte, à gauche de la page, referme d'un niveau.
- **Le boîtier à deux volets** : la porte pivote sur ses gonds et découvre la séquence, un second volet découvre le module. La vue s'approche de l'intérieur ; la partie ouverte, sa poignée ou Échap ramènent d'un niveau.
- **Le poste** (`tools/poste`) : la page de conduite actuelle. Ce qui demande un geste vient en premier ; chaque module a son boîtier. Thème sombre sur le téléphone, arrêt d'urgence en couronne.
- **Le pupitre** (`tools/pupitre`) : première page de conduite, avec l'aiguillage en 3D.
- **Le serveur** (`tools/banc`) : messages, pages et mises à jour. Pages ouvertes sur cet ordinateur seulement, ordres limités à une liste, codes faux comptés, nouveaux modules freinés, module éteint retiré sans son code. Essais de sécurité dans `securite.js`. Il propose à chaque carte son propre programme. `ordre.js` envoie un ordre à la main, en mode essais.

### Dépôt

- **30 décembre 2026, relecture.** Un seul ordre pour la carte, les accus et le montage, le même dans la page d'accueil, le manuel, la fiche et les premiers essais : on ne pose les accus, on ne monte et on ne câble que carte éteinte. Durée minimale de passage, 20 ms, écrite dans le manuel.
- Page d'accueil réécrite, en français et en anglais : le module, la carte, le logiciel, la sécurité, la construction.
- **Schémas redessinés** dans un style commun : onze schémas, en français et en anglais, clairs et sombres, en vectoriel et en image de 4400 pixels de large. Chacun relit dans les fichiers de la carte ou du programme les valeurs qu'il montre.
- **Animations refaites** : changement de voie, cycle complet, carte en 3D, carte ouverte en étages. Elles sont rendues en 4K à 60 images par seconde. La page les montre en AVIF, avec un WebP de secours ; la vidéo 4K se télécharge d'un clic.
- **Vues 3D et écrans** refaits, au moins 3840 pixels de large. Les textes explicatifs sont dans les légendes, plus dans les images.
- Une seule commande refait toutes les images : `python docs/tools/tout.py`. Les modèles 3D dont elle part sont dans le dépôt.
- Fichiers de fabrication réunis dans `hardware/fabrication/`.
- Manuel réécrit et réordonné, fiche de mise en service à imprimer et schéma complété, en français et en anglais, avec leurs sources.
- Verrous matériels de l'ESP32 étudiés (démarrage sécurisé, chiffrement de la mémoire, fermeture de la programmation USB). Ils sont irréversibles et ne sont pas activés.
- Documents relus d'après le code : **protocole** (`docs/protocole.md`) complet, avec des messages relevés, et traduit en anglais ; guides de chaque dossier.
- À chaque pull request, la logique est essayée et les deux programmes sont compilés.

### Retiré

- **Le schéma du mouvement et la vue éclatée du mécanisme**, remplacés par des vues 3D.
- **L'ancien programme 2.0.0**, le 28 décembre 2026. Il était fait pour un montage à pont DRV8871 et ne convient pas à la carte v1.0.

## 2.0.0 - 4 octobre 2025

La première version de ce dépôt, commencée le 1er octobre 2025. Son programme se déclarait en 2.0.0 ; il reste consultable dans l'historique du dépôt.

- Pilotage du vérin par DRV8871 sur les GPIO 21 et 22, en remplacement de la commande directe.
- Signalisation de position par deux LED, sur les GPIO 2 et 4.
- Remontée de la position à chaque connexion et à chaque changement, pour que le serveur ne se désynchronise pas.
- Page de réglage du Wi-Fi, et liaison chiffrée avec le serveur en option.
