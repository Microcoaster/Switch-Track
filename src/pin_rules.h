// Les broches de la carte v1.0 qui portent de la puissance. Pas d'Arduino ici :
// la règle s'essaie sur un PC (test/pc/test_securites).
#pragma once

constexpr bool v1PowerPin(int pin) {
  return pin == 25 || pin == 26 || pin == 27   // pont en H : IN1, IN2, réveil
         || pin == 2 || pin == 17;             // les deux autorisations de charge
}
