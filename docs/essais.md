# Ce qui est essayé, et ce qui ne l'est pas

Chaque comportement du module, avec l'essai qui le couvre. Trois niveaux :

- **PC** : la logique de circuit seule, temps simulé (`test/test_circuit.cpp`, 355 vérifications). Tourne à chaque pull request.
- **ESP32** : le vrai programme sur un ESP32 nu, à travers le banc (`tools/banc/essais.js` : 140 vérifications pour la série courante, repassées sur `1.0.0-dev.12` ; plus 19 pour le Wi-Fi et le bouton et 7 pour la mise à jour, passées sur `dev.10` et pas encore repassées depuis). Le vérin est simulé (1,2 s par mouvement).
- **Non essayé** : dit clairement, avec la raison.

Rien ici n'a encore été essayé avec un vrai train, un vrai détecteur ou la carte v1.0.

## Ordres et messages

| Comportement | PC | ESP32 |
|---|---|---|
| Fiche du module et état complets à la connexion | | oui |
| Ordre en deux temps (`accepted` puis `done`), pris en compte en moins de 300 ms | | oui |
| Déjà en position : `done` tout de suite, sans mouvement | | oui |
| Ordre pendant un mouvement refusé (`moving`) | oui | oui |
| Ordre refusé avec un train sur l'aiguillage (`train`), puis accepté une fois dégagé | oui | oui |
| Ordre refusé pendant une séquence (`sequence`), même vers la position en place | oui | oui |
| Ordre inconnu, position inconnue ou absente : refusés | | oui |
| Messages abîmés (pas du JSON, mauvais types, trop gros) : ni plantage ni mouvement | | oui |
| Ordre reçu deux fois : traité une seule fois | | oui |
| Redémarrage sans numéro, ou rejoué avec le même numéro : ignoré | | oui |
| Redémarrage refusé avec un train sur l'aiguillage | | oui |
| Bouton : appui court, 2 à 5 s (voie libre ; pendant un arrêt, il réarme seulement), 5 à 10 s | | oui, bouton actionné à distance |
| Appui « à l'aveugle » pendant que le programme est occupé : ignoré | | non, lu dans le code seulement |

## Réglages

| Comportement | PC | ESP32 |
|---|---|---|
| Chaque limite, basse et haute, de chaque réglage | oui | oui |
| Mauvais type (texte au lieu d'un nombre, nombre à virgule, nombre énorme) : refusé, rien n'est changé | | oui |
| Réglage partiel : seul le champ donné change | | oui |
| Refusé pendant un mouvement, une séquence, ou avec un train sur l'aiguillage | oui | oui |
| Nouveaux réglages pendant une séquence : elle est abandonnée, le verrou reste | oui | |
| Réglages gardés après un redémarrage | | oui |

## Passages et verrou

| Comportement | PC | ESP32 |
|---|---|---|
| Un passage verrouille pendant `clearMs`, puis rend la main | oui | oui |
| Rebonds : ne comptent pas, mais prolongent le verrou | oui | oui |
| Rebonds qui durent plusieurs secondes : un seul passage | oui | |
| Parasites de 5 et 12 ms sur la broche : ignorés ; impulsion de 40 ms : comptée | | oui |
| Détecteur resté actif : verrouillé, signalé après `timeoutS`, « voie libre » passe outre une fois | oui | oui |
| Détecteur actif dès l'allumage | oui | |
| Train qui passe pendant que le programme est occupé 3 s : compté, dans le bon sens | | oui |
| Un mois sans train, puis un train : compté | oui | |
| Compteur de temps qui repasse par zéro (49 jours) : séquence, verrou, blocage, paire de détecteurs | oui | |
| Plusieurs passages entre deux lectures : aucun perdu ; file de messages pleine : pas de débordement | oui | |

## Séquence automatique

| Comportement | PC | ESP32 |
|---|---|---|
| Passage puis marche arrière ; spike derrière le train ; va-et-vient puis sortie ; alternance | oui | oui |
| Sans retour en position de départ | oui | oui |
| Train arrivé du mauvais côté : pas de séquence | oui | oui |
| La table attend que le train ait dégagé, et encore s'il repasse | oui | oui |
| Passage pendant que la table bouge : compté, sans rien casser | oui | |
| Train qui arrive pendant un mouvement manuel : pas de séquence | oui | |
| Train qui ne revient pas : abandon après `timeoutS`, main rendue | oui | oui |
| Train arrêté sur le détecteur : pas d'abandon tant qu'il est là | oui | |
| Abandon demandé à chaque étape (attente, changement, retour) | oui | une étape |
| Mouvement refusé, ou table qui n'arrive jamais (15 s) : abandon, main rendue | oui | non : le vérin simulé réussit toujours |
| Séquence remise à zéro par un redémarrage | | oui |

## Second détecteur

| Comportement | PC | ESP32 |
|---|---|---|
| Coupé : ses impulsions sont ignorées | oui | oui, sur la broche |
| De chaque côté : entrée, sortie, sens, verrou tant que le train est dessus | oui | oui |
| De chaque côté : demi-tour ; train jamais ressorti (`train_stuck`, verrou gardé) | oui | oui |
| Arrêt d'urgence : ordres refusés, mouvement coupé (position inconnue), gardé après redémarrage, réarmement | | oui |
| Second détecteur sur une seule voie : utilisé quand la table est sur cette voie, ignoré sinon (pas de faux « train bloqué ») | oui | oui |
| De chaque côté : sortie manquée puis second train : reste verrouillé | oui | |
| De chaque côté : train qui traverse juste quand l'attente expire ; entrée pendant le dégagement | oui | |
| De chaque côté : séquence complète, dans les deux sens d'arrivée | oui | oui, un sens |
| Collés : sens avant et arrière | oui | oui, sur les deux broches |
| Collés : un détecteur en panne (`sensor_missing`), le passage compte quand même | oui | oui |
| Collés : train lent, compté une seule fois ; train vu à moitié, verrouillé | oui | |
| En sortie : la table revient quand il voit le train, pas avant | oui | oui |
| En sortie : train rapide (sortie vue pendant le changement de voie) ; « 0 passage ensuite » ; sans retour | oui | |
| En sortie : jamais atteint : abandon | oui | |

## Liaison

| Comportement | Essai |
|---|---|
| Module disparu vu par le serveur en 4 à 6 s | mesuré sur ESP32 |
| Arrêt voulu annoncé tout de suite | ESP32 |
| Retour en ligne après redémarrage (environ 2 s) | ESP32 |
| Mise en route par Bluetooth, de bout en bout | à la main, une fois |
| Serveur coupé puis revenu : le module se relie seul | à la main (banc relancé plusieurs fois) |
| Wi-Fi coupé puis revenu ; box absente à l'allumage ; box remplacée | **non essayé** : il faudrait couper le Wi-Fi de la maison |
| Module allumé plus de 25 jours, puis serveur relancé | **non essayé**, corrigé à la lecture du code |

## Wi-Fi, Bluetooth, oubli

| Comportement | Essai |
|---|---|
| Appui court, appui de 3 s (« voie libre »), appui de 6 s (Bluetooth rallumé sans rien effacer) | ESP32, bouton actionné à distance |
| Bluetooth éteint seul 2 minutes après, ordres de nouveau rapides | ESP32 |
| Changement de Wi-Fi ou oubli sans code, ou avec un faux code : refusés | ESP32 |
| Changement de Wi-Fi refusé avec un train sur l'aiguillage | ESP32 |
| Wi-Fi inexistant : le module revient seul à l'ancien et le dit, réglages intacts | ESP32 |
| Module éteint oublié : plus aucune trace sur le serveur | ESP32 |
| Changement de Wi-Fi réussi | **non essayé** par le programme d'essai : il faut le mot de passe du Wi-Fi |
| Oubli d'un module en ligne ; appui de 10 s | **non essayé** par le programme d'essai : cela efface le module |

## Mise à jour à distance

| Comportement | Essai |
|---|---|
| Installation, redémarrage à l'essai, confirmation après 10 s en ligne | ESP32 |
| Refusée pendant une séquence | ESP32 |
| Fichier à la mauvaise empreinte : refusé, le module marche toujours | ESP32 |
| Ordres refusés pendant le téléchargement | ESP32 |
| Programme qui ne se relie jamais : retour à l'ancien en 90 s | ESP32, une fois |
| Programme qui plante au démarrage ; programme qui se fige | **non essayé** : il faudrait installer exprès un programme cassé |
| Téléchargement qui traîne (3 minutes au plus) | **non essayé** |
| Coupure de courant pendant l'écriture | **non essayé** |

## Ce qui attend la carte v1.0

Sa logique est essayée sur PC, avec un vérin et des accus **simulés** ([`test/README.md`](../test/README.md)). La procédure pour la vraie carte est dans [`essais-carte-v1.md`](essais-carte-v1.md). Restent à voir en vrai :

Vérin réel (fin de course par le courant, limite à 1,1 A, arrêt en cas de défaut), accus et charge, voyants, vrais détecteurs sur les borniers, vrai train.
