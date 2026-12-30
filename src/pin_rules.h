// Les broches de la carte v1.0 qu'un programme ne doit pas piloter à la légère. Pas
// d'Arduino ici : la règle s'essaie sur un PC (test/pc/test_securites).
//
// Elle vaut pour LES DEUX programmes : si celui du kit est mis par erreur, par USB,
// sur une carte v1.0, il ne doit ni secouer le vérin, ni lancer la charge, ni fausser
// une mesure.
#pragma once

// Celles qui portent de la puissance.
constexpr bool v1PowerPin(int pin) {
  return pin == 25 || pin == 26 || pin == 27   // pont en H : IN1, IN2, réveil
         || pin == 2 || pin == 17;             // les deux autorisations de charge
}

// Celles qui sont des entrées sur la carte, et jamais des sorties. IO33 surtout : la
// tenir à 1 ferait croire à une prise USB de 3 A, et tirer 2,45 A d'un port de 0,5 A.
constexpr bool v1InputPin(int pin) {
  return pin == 16 || pin == 21                // défaut du pont, témoin du chargeur
         || pin == 22 || pin == 23             // contacts de position
         || pin == 32 || pin == 33             // accu du bas, courant annoncé par l'USB
         || (pin >= 34 && pin <= 39);          // BUS, présence USB, courant, accus
}

// Ce qu'un voyant peut piloter sur la carte v1.0.
constexpr bool v1LedOk(int pin) { return !v1PowerPin(pin) && !v1InputPin(pin); }

// Ce que le programme du kit a le droit de piloter. IO2 est la LED bleue soudée sur
// le kit, et la seule exception : sur la carte v1.0, IO2 seule n'autorise pas la
// charge. Il faut aussi IO17 à 1, qu'une résistance (R146) tient à 0 et que le kit
// ne pilote jamais. `link` : cette sortie est la LED de liaison.
constexpr bool kitOutputOk(int pin, bool link) { return v1LedOk(pin) || (link && pin == 2); }
