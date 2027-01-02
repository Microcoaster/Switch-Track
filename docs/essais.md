<div id="haut"></div>

# Ce qui est essayé, et ce qui ne l'est pas

<a href="../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/projet-dark.svg"><img src="img/boutons/projet.svg" alt="Page du projet" height="40"></picture></a>&nbsp; <a href="essais.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/francais-actif-dark.svg"><img src="img/boutons/francais-actif.svg" alt="Français" height="40"></picture></a>&nbsp; <a href="en/tests.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/english-dark.svg"><img src="img/boutons/english.svg" alt="English" height="40"></picture></a>

Chaque comportement du module, avec l'essai qui le couvre.

> [!IMPORTANT]
> Rien ici n'a été essayé avec la carte v1.0, un vrai vérin, un vrai détecteur ou un vrai train. La carte n'a jamais été fabriquée : son programme tourne sur PC, contre une carte, un vérin et des accus **simulés**. Les essais « ESP32 » portent sur un ESP32 nu, où le mouvement de la table est simulé.

## Les séries d'essais

| Série | Ce qu'elle essaie | Résultat | Pour la relancer |
|---|---|---|---|
| **Logique de circuit** | Les séquences, les détecteurs, l'arrêt d'urgence et le tri des ordres, sur PC, avec un temps simulé. | 355 vérifications, 0 échec. Refaite à chaque pull request. | `test/`, voir **Essais sur PC** |
| **Carte v1.0 simulée** | Le programme `carte-v1` sur PC : vérin, alimentation, auto-réglage, accus, charge, broches, boutons, LED. | 166 essais réussis, sur `1.0.0-dev.14`. Refaite à chaque pull request. | `python -m platformio test -e native` |
| **Serveur** | Les droits, les codes faux, les messages abîmés, la cadence. Sans matériel. | 311 vérifications, 0 échec. | `node tools/banc/securite.js` |
| **Règles du poste** | Ce que la page affiche selon l'état des modules. | 29 essais réussis. | `node tools/poste/regles.test.js` |
| **Gestes du poste** | Maintenir, arrêter, au clavier et au doigt. | 12 essais réussis. | `node tools/poste/gestes.test.js` |
| **ESP32, série courante** | Le vrai programme sur un ESP32 nu, à travers le serveur. | 140 vérifications, 0 échec, sur `1.0.0-dev.12`. | `tools/banc/`, voir **Essayer un ESP32** |
| **ESP32, entretien** | Le bouton, le Bluetooth, le Wi-Fi, l'oubli. | 19 vérifications, 0 échec, sur `1.0.0-dev.10`. | idem |
| **ESP32, mise à jour** | Une mise à jour par le réseau. | 7 vérifications, 0 échec, sur `1.0.0-dev.10`. | idem |

<a href="../test/README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/essais-pc-dark.svg"><img src="img/boutons/essais-pc.svg" alt="Essais sur PC" height="40"></picture></a>&nbsp; <a href="../tools/banc/README.md#essayer-un-esp32"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/essais-esp32-dark.svg"><img src="img/boutons/essais-esp32.svg" alt="Essayer un ESP32" height="40"></picture></a>

Dans les tableaux qui suivent, **PC** désigne la logique de circuit et **ESP32** les trois dernières séries. Une case vide veut dire : pas couvert par cette série. Les séries ESP32 n'ont pas été refaites avec `1.0.0-dev.14`.

## Les ordres et les messages

| Comportement | PC | ESP32 |
|---|---|---|
| Fiche du module et état complets à la connexion | | oui |
| Ordre en deux temps (`accepted` puis `done`), pris en compte en moins de 300 ms | | oui |
| Déjà en position : `done` tout de suite, sans mouvement | | oui |
| Ordre pendant un mouvement : refusé (`moving`) | oui | oui |
| Ordre avec un train sur l'aiguillage : refusé (`train`), puis accepté une fois la voie dégagée | oui | oui |
| Ordre pendant une séquence : refusé (`sequence`), même vers la voie en place | oui | oui |
| Ordre inconnu, position inconnue ou absente : refusés | | oui |
| Messages abîmés (pas du JSON, mauvais types, trop gros) : ni plantage ni mouvement | | oui |
| Ordre reçu deux fois : traité une seule fois | oui | oui |
| Redémarrage sans numéro, ou rejoué avec le même numéro : ignoré | | oui |
| Redémarrage avec un train sur l'aiguillage : refusé | | oui |

## Les réglages

| Comportement | PC | ESP32 |
|---|---|---|
| Chaque limite, basse et haute, de chaque réglage | oui | oui |
| Mauvais type (texte au lieu d'un nombre, nombre à virgule, nombre énorme) : refusé, rien n'est changé | | oui |
| Réglage partiel : seul le champ donné change | | oui |
| Pendant un mouvement, une séquence, ou avec un train sur l'aiguillage : refusé | oui | oui |
| Réglages gardés après un redémarrage | | oui |

## L'arrêt d'urgence

| Comportement | PC | ESP32 |
|---|---|---|
| Ordres refusés, mouvement coupé, position inconnue | oui | oui |
| Exécuté même si son numéro a déjà servi | oui | oui |
| Séquence abandonnée, même pendant le comptage | oui | oui |
| Train présent jamais oublié, même si l'arrêt dure | oui | oui |
| Rien ne bouge au réarmement ; le premier passage ne lance pas de séquence | oui | oui |
| Seul le mode peut changer pendant l'arrêt | oui | oui |
| Arrêt gardé après un redémarrage | | oui |

## Les passages et le verrou

| Comportement | PC | ESP32 |
|---|---|---|
| Un passage verrouille pendant `clearMs`, puis rend la main | oui | oui |
| Rebonds : ils ne comptent pas, mais prolongent le verrou | oui | oui |
| Rebonds pendant plusieurs secondes : un seul passage | oui | |
| Parasites de 5 et 12 ms sur la broche : ignorés ; impulsion de 40 ms : comptée | | oui |
| Détecteur resté actif : verrouillé, signalé après `timeoutS`, « voie libre » passe outre une fois | oui | oui |
| Détecteur actif dès l'allumage | oui | |
| Train qui passe pendant que le programme est occupé 3 s : compté, dans le bon sens | | oui |
| Un mois sans train, puis un train : compté | oui | |
| Compteur de temps qui repasse par zéro (49 jours) | oui | |
| Plusieurs passages entre deux lectures : aucun perdu | oui | |

## La séquence automatique

| Comportement | PC | ESP32 |
|---|---|---|
| Passage puis marche arrière, spike derrière le train, va-et-vient, alternance | oui | oui |
| Sans retour en position de départ | oui | oui |
| Train arrivé du mauvais côté : pas de séquence | oui | oui |
| La table attend que le train ait dégagé, et encore s'il repasse | oui | oui |
| Passage pendant que la table bouge : compté, sans rien casser | oui | |
| Train qui arrive pendant un mouvement manuel : pas de séquence | oui | |
| Train qui ne revient pas : abandon après `timeoutS`, main rendue | oui | oui |
| Train arrêté sur le détecteur : pas d'abandon tant qu'il est là | oui | |
| Abandon demandé à chaque étape | oui | une étape |
| Mouvement refusé, ou table qui n'arrive jamais : abandon, main rendue | oui | |
| Séquence oubliée après un redémarrage | | oui |

## Le second détecteur

| Comportement | PC | ESP32 |
|---|---|---|
| `off` : ses impulsions sont ignorées | oui | oui |
| `zone` : entrée, sortie, sens, verrou tant que le train est dessus | oui | oui |
| `zone` : demi-tour ; train jamais ressorti, verrou gardé | oui | oui |
| `zone` : utilisé table sur sa voie, ignoré sinon | oui | oui |
| `zone` : sortie manquée puis second train ; sortie juste quand l'attente expire | oui | |
| `zone` : séquence complète | oui, deux sens | oui, un sens |
| `direction` : sens avant et arrière | oui | oui |
| `direction` : un détecteur en panne, le passage compte quand même | oui | oui |
| `direction` : train lent compté une fois ; train vu à moitié, verrouillé | oui | |
| `release` : la table revient quand il voit le train, pas avant | oui | oui |
| `release` : train rapide ; aucun passage attendu ensuite ; sans retour ; jamais atteint | oui | |

## La liaison et la mise en route

| Comportement | Essai |
|---|---|
| Module disparu vu par le serveur en 4 à 6 s | mesuré sur ESP32 |
| Ordre pris en compte en une vingtaine de millisecondes, Bluetooth éteint | mesuré sur ESP32, réseau local |
| Départ voulu annoncé tout de suite ; retour après un redémarrage en 2 s environ | ESP32 |
| Serveur coupé puis revenu : le module se relie seul | ESP32, à la main, plusieurs fois |
| Mise en route par Bluetooth, de bout en bout | ESP32, à la main, une fois |
| Appui court, de 3 s, de 6 s sur le bouton | ESP32, bouton actionné par le programme |
| Bluetooth éteint seul après 2 minutes | ESP32 |
| Changement de Wi-Fi ou oubli sans code, ou avec un faux code : refusés | ESP32 |
| Wi-Fi inexistant : le module revient seul à l'ancien et le dit, réglages intacts | ESP32 |
| Module éteint retiré : plus aucune trace sur le serveur | ESP32 |
| Attente et blocage après des codes faux en Bluetooth | PC |

## Les mises à jour

| Comportement | Essai |
|---|---|
| Installation, redémarrage à l'essai, confirmation après 10 s en ligne | ESP32 |
| 1,2 Mo téléchargés et installés en 6 à 7 s, puis 1,3 s de redémarrage | mesuré sur ESP32 |
| Mise à jour pendant une séquence : refusée | ESP32 |
| Fichier à la mauvaise empreinte : refusé, le module marche toujours | ESP32 |
| Ordres pendant le téléchargement : refusés | ESP32 |
| Programme qui ne se relie jamais : retour à l'ancien en 90 s | ESP32, une fois |

## La carte v1.0, simulée

Le vrai code du pilote tourne sur PC contre un vérin calculé. Rien n'est mesuré : les courants et les durées viennent des fiches de vendeurs, avec de larges marges.

<a href="verin-simulation.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/verin-dark.svg"><img src="img/boutons/verin.svg" alt="Le vérin simulé" height="40"></picture></a>

| Comportement | Essai |
|---|---|
| Arrivée reconnue dans les deux sens, sur USB et sur accus ; cent allers-retours de suite | simulé |
| 250 vérins différents, à froid, à chaud, accus de 7,0 à 8,4 V : arrivée, blocage, fil coupé, vérin débranché | simulé |
| Fil coupé en pleine course : jamais annoncé comme une arrivée | simulé |
| Table coincée au départ : coupée en 0,59 à 0,66 s | simulé |
| Jamais plus de 6 V en moyenne sur le vérin, accus pleins compris | simulé |
| Défaut du pont, mesure de courant en panne : arrêt | simulé |
| Sans accus : 5 V sur une prise de 3 A, 4 V sur 1,5 A, mouvement refusé sur 0,5 A | simulé |
| Sans accus, vérin libre ou bloqué, 480 mouvements : la carte ne s'éteint jamais | simulé |
| Tension qui baisse en route : le vérin ralentit, puis s'arrête | simulé |
| USB branché ou débranché en plein mouvement, accus bons : la table finit sa course | simulé |
| Arrêt d'urgence en plein mouvement : pont au repos avant le tour de programme suivant | simulé |
| Auto-réglage sur 76 vérins, puis 678 mouvements dans d'autres conditions | simulé |
| Auto-réglage avec un train, un arrêt ou une séquence : rien ne bouge | simulé |
| Charge complète : aucun accu au-dessus de 4,20 V au repos, puis arrêt | simulé |
| Jamais le pont et la charge actifs ensemble, sur 200 scénarios au hasard | simulé |
| Fin de charge à 8,0 V par temps chaud, ou coupée par le surveillant des accus : fin normale, pas un défaut | simulé |
| Blocage de charge en panne : vu avant la première charge, ou plus tard par le témoin | simulé |
| Accus faibles : avertissement, mouvement refusé, puis veille | simulé |
| Programme de l'ESP32 nu mis par erreur sur la carte : aucune sortie sur le vérin, charge bloquée | simulé |
| Mise à jour : jamais le programme d'une autre carte | simulé |

`src/power_v1.cpp` n'a **aucun essai automatique** : il parle directement à l'ESP32. Il contient la coupure des sorties, la garde de 500 ms, le chien de garde et la veille. Il se vérifie sur la carte, avec les premiers essais du programme.

<a href="essais-carte-v1.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/essais-carte-dark.svg"><img src="img/boutons/essais-carte.svg" alt="Premiers essais sur la carte" height="40"></picture></a>

## Jamais essayé

| Quoi | Pourquoi |
|---|---|
| **La carte v1.0** : alimentation, charge, vérin, LED, entrées | Elle n'a jamais été fabriquée. Son schéma et son tracé sont contrôlés par logiciel et relus. La fiche de mise en service décrit ses premiers pas, puis les premiers essais du programme prennent la suite. |
| **Le programme `carte-v1` sur un ESP32** | Il compile, et sa logique est essayée sur PC. Il n'a tourné sur aucune carte. |
| **Le programme de test de la carte** | Il compile. Il n'a tourné sur aucune carte. |
| **Un vrai vérin** : courants, durées, limite à 1,1 A, arrêt sur défaut | Tout est simulé. Les seuils de départ sont à comparer au vrai vérin. |
| **De vrais accus** : mesure, charge, veille | Tout est simulé. |
| **Un vrai train, un vrai détecteur** | Les passages sont simulés, ou faits par la broche du détecteur mise à la masse. |
| **Les pièces à imprimer** | Contrôlées et tranchées par logiciel. Aucune n'a été imprimée. |
| Wi-Fi coupé puis revenu, box absente à l'allumage, box remplacée | Il aurait fallu couper le Wi-Fi en service. |
| Changement de Wi-Fi réussi, par le programme d'essai | Il faut le mot de passe d'un second réseau. |
| Oubli d'un module en ligne, appui de 10 s | L'essai efface le module. |
| Programme qui plante ou se fige après une mise à jour | Il faut installer exprès un programme cassé. |
| Téléchargement qui traîne, courant coupé pendant l'écriture | Pas d'essai écrit. |
| Module allumé plus de 25 jours, puis serveur relancé | Trop long ; corrigé à la lecture du code. |
| Appui sur le bouton pendant que le programme est occupé | L'appui est ignoré : essayé sur PC seulement. |

<a href="../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/projet-dark.svg"><img src="img/boutons/projet.svg" alt="Page du projet" height="40"></picture></a>&nbsp; <a href="#haut"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/haut-dark.svg"><img src="img/boutons/haut.svg" alt="Haut de page" height="40"></picture></a>
