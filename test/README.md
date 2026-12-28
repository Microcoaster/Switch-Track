# Essais sur PC

`test_circuit.cpp` essaie la logique de circuit (`src/circuit.cpp`) sans carte : le temps et l'aiguillage sont simulés. Il couvre le mode manuel et les cas du mode automatique (passage puis marche arrière, spike derrière le train, va-et-vient, alternance), les trois emplacements du second détecteur, les impulsions parasites, le train qui ne revient pas, le mouvement en échec et le compteur de temps qui repasse par zéro.

Avec n'importe quel compilateur C++, depuis la racine du dépôt :

```
g++ -std=c++17 -Wall -Wextra -o test_circuit test/test_circuit.cpp src/circuit.cpp
./test_circuit
```

Ces essais tournent aussi à chaque pull request.
