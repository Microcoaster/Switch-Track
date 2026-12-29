// Les broches de la carte v1.0 qui portent de la puissance. Pas d'Arduino ici :
// la règle s'essaie sur un PC (test/pc/test_securites).
//
// Elle vaut pour LES DEUX programmes : si celui du kit est mis par erreur, par USB,
// sur une carte v1.0, il ne doit ni secouer le vérin ni lancer la charge.
#pragma once

constexpr bool v1PowerPin(int pin) {
  return pin == 25 || pin == 26 || pin == 27   // pont en H : IN1, IN2, réveil
         || pin == 2 || pin == 17;             // les deux autorisations de charge
}

// Ce que le programme du kit a le droit de piloter. IO2 est la LED bleue soudée sur
// le kit, et la seule exception : sur la carte v1.0, IO2 seule n'autorise pas la
// charge. Il faut aussi IO17 à 1, qu'une résistance (R146) tient à 0 et que le kit
// ne pilote jamais. `link` : cette sortie est la LED de liaison.
constexpr bool kitOutputOk(int pin, bool link) { return !v1PowerPin(pin) || (link && pin == 2); }
