# Essais sur PC

`test_circuit.cpp` essaie la logique de circuit (`src/circuit.cpp`) sans carte : le temps et l'aiguillage sont simulés. Il couvre le mode manuel et les cas du mode automatique (passage puis marche arrière, spike derrière le train, va-et-vient, alternance), les trois emplacements du second détecteur, les impulsions parasites, le détecteur resté actif, l'abandon à chaque étape, le train qui ne revient pas, la table qui n'arrive pas, un mois sans train et le compteur de temps qui repasse par zéro. Le tableau complet est dans [`docs/essais.md`](../docs/essais.md).

Il essaie aussi l'arrêt d'urgence (séquence abandonnée, train jamais oublié, aucun départ au réarmement) et les règles de `src/guard.h` : l'arrêt exécuté même si son numéro a déjà servi, les réglages refusés pendant l'arrêt, l'attente et le blocage après des codes faux.

Les essais de sécurité du serveur sont à part : [`tools/banc/securite.js`](../tools/banc/README.md).

Avec n'importe quel compilateur C++, depuis la racine du dépôt :

```
g++ -std=c++17 -Wall -Wextra -o test_circuit test/test_circuit.cpp src/circuit.cpp
./test_circuit
```

Ces essais tournent aussi à chaque pull request.

## La carte v1.0 simulée

`test/pc/` essaie le vérin, les accus, la charge et les garde-fous sur une carte **simulée** (`simulation.h`) : un moteur avec son inertie et ses fins de course, deux accus, un chargeur, l'USB qu'on branche et débranche. C'est le même code que sur la carte ; seules les broches sont remplacées. À chaque pas, la simulation vérifie aussi ce qui ne doit jamais arriver, par exemple le pont et la charge actifs ensemble.

```
pio test -e native
```

Chaque essai porte un nom en clair. Sans g++ sur le PC (Windows), `pip install ziglang` suffit : `compilateur.py` s'en sert tout seul.

> [!IMPORTANT]
> Ces essais valident la logique, pas le matériel. Les valeurs du vérin simulé sont plausibles, pas mesurées. Aucune carte v1.0 n'a encore été fabriquée.
