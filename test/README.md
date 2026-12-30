# Essais sur PC

<a href="../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../docs/img/boutons/projet-dark.svg"><img src="../docs/img/boutons/projet.svg" alt="Page du projet" height="40"></picture></a>

`test_circuit.cpp` essaie la logique de circuit (`src/circuit.cpp`) sans carte : le temps et l'aiguillage sont simulés. Il couvre le mode manuel et les cas du mode automatique (passage puis marche arrière, spike derrière le train, va-et-vient, alternance), les trois emplacements du second détecteur, les impulsions parasites, le détecteur resté actif, l'abandon à chaque étape, le train qui ne revient pas, la table qui n'arrive pas, un mois sans train et le compteur de temps qui repasse par zéro. Le tableau complet est dans `docs/essais.md`.

<a href="../docs/essais.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../docs/img/boutons/essais-dark.svg"><img src="../docs/img/boutons/essais.svg" alt="Ce qui est essayé" height="40"></picture></a>

Il essaie aussi l'arrêt d'urgence (séquence abandonnée, train jamais oublié, aucun départ au réarmement) et les règles de `src/guard.h` : l'arrêt exécuté même si son numéro a déjà servi, les réglages refusés pendant l'arrêt, l'attente et le blocage après des codes faux.

Les essais de sécurité du serveur sont à part, dans `tools/banc/securite.js`.

<a href="../tools/banc/README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../docs/img/boutons/banc-dark.svg"><img src="../docs/img/boutons/banc.svg" alt="Serveur et banc d'essai" height="40"></picture></a>

Avec n'importe quel compilateur C++, depuis la racine du dépôt :

```
g++ -std=c++17 -Wall -Wextra -o test_circuit test/test_circuit.cpp src/circuit.cpp
./test_circuit
```

Ces essais tournent aussi à chaque pull request.

## La carte v1.0 simulée

`test/pc/` essaie le vérin, les accus, la charge et les garde-fous sur une carte **simulée** (`simulation.h`) : un vérin calculé d'après les fiches des vendeurs (`verin.h`), deux accus, un chargeur, une prise USB de 0,5, 1,5 ou 3 A qu'on branche et débranche, des capteurs de position. C'est le même code que sur la carte ; seules les broches sont remplacées. À chaque pas, la simulation vérifie aussi ce qui ne doit jamais arriver, par exemple le pont et la charge actifs ensemble. Une règle violée fait échouer l'essai en cours, même s'il porte sur autre chose.

```
python -m platformio test -e native
```

| Dossier | Ce qu'il essaie |
|---|---|
| `test_circuit` | La logique de circuit, la même que ci-dessus |
| `test_aiguillage` | Ordres, position retenue, arrêt d'urgence, séquence |
| `test_verin` | Un vérin moyen et tous ses défauts |
| `test_tolerances` | Le même code contre 250 vérins différents, à froid, à chaud, sur accus et sur USB |
| `test_reglage` | L'auto-réglage, puis les seuils obtenus dans d'autres conditions |
| `test_source` | Ce que chaque source permet au vérin, les refus, une prise USB trop faible |
| `test_position` | Les capteurs de position, justes ou en panne |
| `test_accus`, `test_charge` | Mesure des accus, charge, blocages |
| `test_puissance` | Des centaines de scénarios au hasard |
| `test_securites` | Broches, boutons, LED, programme d'une autre carte |

Chaque essai porte un nom en clair. Sans g++ sur le PC (Windows), `pip install ziglang` suffit : `compilateur.py` s'en sert tout seul.

**Échec de compilation de temps en temps sous Windows.** Environ une fois sur dix, `zig` n'arrive pas à ouvrir un de ses propres fichiers, et un dossier d'essai ne compile pas. Ce n'est pas un essai raté : aucune ligne `ECHEC` n'apparaît. Relancer la commande suffit. Avec g++ (sur GitHub), cela n'arrive pas.

> [!IMPORTANT]
> Ces essais valident la logique, pas le matériel. Le vérin est **simulé**, d'après des fiches de vendeurs. Rien n'a été mesuré. `src/power_v1.cpp` (broches, coupure par registres, garde de 500 ms, chien de garde) n'a **aucun essai automatique** : il se vérifie sur la carte, avec les premiers essais du programme. La carte v1.0 n'a jamais été fabriquée.

<a href="../docs/verin-simulation.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../docs/img/boutons/verin-dark.svg"><img src="../docs/img/boutons/verin.svg" alt="Le vérin simulé" height="40"></picture></a>&nbsp; <a href="../docs/essais-carte-v1.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../docs/img/boutons/essais-carte-dark.svg"><img src="../docs/img/boutons/essais-carte.svg" alt="Premiers essais sur la carte" height="40"></picture></a>

<a href="../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../docs/img/boutons/projet-dark.svg"><img src="../docs/img/boutons/projet.svg" alt="Page du projet" height="40"></picture></a>&nbsp; <a href="#essais-sur-pc"><picture><source media="(prefers-color-scheme: dark)" srcset="../docs/img/boutons/haut-dark.svg"><img src="../docs/img/boutons/haut.svg" alt="Haut de page" height="40"></picture></a>
