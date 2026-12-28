// ============================================================================
//  MicroCoaster - Switch Track v1.0 - PROGRAMME DE TEST DE LA CARTE
// ============================================================================
//  A charger avec l'IDE Arduino : carte "ESP32 Dev Module", port du CP2102N.
//  Moniteur serie : 115200 bauds, fin de ligne "Nouvelle ligne" ou aucune.
//
//  Ce programme ne fait RIEN tout seul. Au demarrage :
//    - la charge est bloquee (IO17 = 0 et IO2 = 0),
//    - le pilote du verin dort (IO27 = 0),
//    - toutes les LED de l'ESP32 sont eteintes.
//  Chaque essai se lance en tapant une lettre dans le moniteur serie.
//  Toute action "a risque" (charge, verin) s'arrete seule au bout de quelques
//  secondes. Une touche arrete la charge (en 1 s au plus) et le verin.
//
//  CE N'EST PAS le programme final : il ne surveille pas la charge dans la
//  duree. Ne jamais laisser la carte en charge sans surveillance avec lui.
// ============================================================================

#include <Arduino.h>
#include <esp_task_wdt.h>

// ---------------------------------------------------------------- broches ---
const int PIN_I_SENSE    = 36;  // courant verin : 2,2 V par ampere
const int PIN_VBAT_SENSE = 39;  // tension totale des accus / 5,545
const int PIN_N_FAULT    = 34;  // 0 = defaut du pilote de verin
const int PIN_MUX_ST     = 35;  // 1 = alimente par l'USB, 0 = par les accus
const int PIN_CELL_SENSE = 32;  // tension de l'accu du bas / 2
const int PIN_LED_RIGHT  = 33;  // LED RIGHT (jaune), allumee a 0
const int PIN_IN1        = 25;  // verin sens 1
const int PIN_IN2        = 26;  // verin sens 2
const int PIN_NSLEEP     = 27;  // 1 = pilote de verin reveille
const int PIN_DET1       = 14;  // detecteur 1, actif a 0
const int PIN_LED_LEFT   = 13;  // LED LEFT (verte), allumee a 0
const int PIN_LED_ERR    = 15;  // LED ERR (rouge), allumee a 0
const int PIN_CHG_EN2    = 2;   // 2e autorisation de charge : 1 = permise
const int PIN_BTN_TOGGLE = 4;   // bouton SWITCH, actif a 0
const int PIN_EFUSE_FLT  = 16;  // 0 = defaut du fusible electronique
const int PIN_CHG_EN     = 17;  // 1re autorisation de charge : 1 = permise
const int PIN_DET2       = 5;   // detecteur 2, actif a 0
const int PIN_BTN_A      = 18;  // bouton externe A, actif a 0
const int PIN_BTN_B      = 19;  // bouton externe B, actif a 0
const int PIN_CHG_STAT   = 21;  // 0 = le chargeur charge
const int PIN_LED_WIFI   = 22;  // LED WIFI (verte), allumee a 0
const int PIN_LED_TRAIN  = 23;  // LED TRAIN (blanche), allumee a 0
// IO12 : ne jamais utiliser. IO0 : bouton BOOT.

// ------------------------------------------------------------- constantes ---
const float K_VBAT   = 5.545f;  // (1 M + 220 k) / 220 k
const float K_CELL   = 2.0f;    // (1 M + 1 M) / 1 M
const float V_PER_A  = 2.2f;    // 2,2 kOhm x 1000 uA/A
const float CELL_MIN_CHARGE = 3.00f;  // en dessous : pas d'essai de charge
const float CELL_MAX_CHARGE = 4.15f;  // au dessus : pas d'essai de charge
const float PACK_MIN_VERIN  = 7.00f;  // sur accus, pas de verin en dessous
const float VERIN_V_MAX     = 6.0f;   // tension moyenne maxi du verin
const uint32_t CHARGE_TEST_MS = 10000;  // duree maxi de l'essai de charge
const uint32_t WAKE_PULSE_MS  = 2000;   // impulsion de reveil de la protection
const uint32_t VERIN_JOG_MS   = 300;    // duree d'un a-coup de verin
const int PWM_FREQ = 20000;
const int PWM_BITS = 8;

// --------------------------------------------------------------- outils -----
struct Accus {
  float vPinPack, vPinCell;  // tensions brutes sur les broches
  float pack, bas, haut;     // tensions calculees
};

void chargeOff() {
  digitalWrite(PIN_CHG_EN, LOW);
  digitalWrite(PIN_CHG_EN2, LOW);
}

void pwmWrite(int pin, int duty) {
#if ESP_ARDUINO_VERSION_MAJOR >= 3
  ledcWrite(pin, duty);
#else
  ledcWrite(pin == PIN_IN1 ? 0 : 1, duty);
#endif
}

void verinOff() {
  pwmWrite(PIN_IN1, 0);
  pwmWrite(PIN_IN2, 0);
  digitalWrite(PIN_NSLEEP, LOW);
}

void toutArreter() {
  chargeOff();
  verinOff();
}

void wdt() { esp_task_wdt_reset(); }

// attend "ms" millisecondes ; renvoie true si une touche a ete tapee
bool attendre(uint32_t ms) {
  uint32_t t0 = millis();
  while (millis() - t0 < ms) {
    wdt();
    if (Serial.available()) return true;
    delay(5);
  }
  return false;
}

void viderSerie() {
  delay(20);
  while (Serial.available()) Serial.read();
}

// moyenne de 32 lectures, en volts sur la broche
float lireV(int pin) {
  uint32_t s = 0;
  for (int i = 0; i < 32; i++) {
    s += analogReadMilliVolts(pin);
    delayMicroseconds(500);
  }
  return s / 32000.0f;
}

Accus mesurerAccus() {
  Accus a;
  a.vPinPack = lireV(PIN_VBAT_SENSE);
  a.vPinCell = lireV(PIN_CELL_SENSE);
  a.pack = a.vPinPack * K_VBAT;
  a.bas  = a.vPinCell * K_CELL;
  a.haut = a.pack - a.bas;
  return a;
}

void afficherAccus(const Accus &a) {
  Serial.printf("  Broche IO39 : %.3f V  -> total accus  : %.2f V  (comparer au point VBAT)\n", a.vPinPack, a.pack);
  Serial.printf("  Broche IO32 : %.3f V  -> accu du bas  : %.2f V  (comparer au point MID)\n", a.vPinCell, a.bas);
  Serial.printf("                           accu du haut : %.2f V  (total - bas)\n", a.haut);
  if (a.bas < 1.0f)
    Serial.println("  => Accu du bas lu a presque 0 : accus absents, OU protection des accus coupee (normal juste apres insertion : voir etape 4.5 de la fiche).");
}

bool accusOkPourCharge(const Accus &a) {
  return a.bas >= CELL_MIN_CHARGE && a.bas <= CELL_MAX_CHARGE &&
         a.haut >= CELL_MIN_CHARGE && a.haut <= CELL_MAX_CHARGE;
}

// observe le temoin de charge pendant "ms" : part du temps a 0, nombre de
// changements, et plus longue duree continue a 0 (un clignotement a 1 Hz donne
// des passages a 0 d'environ 0,5 s ; une vraie charge reste a 0)
void observerStat(uint32_t ms, int &pctBas, int &changements, uint32_t &basMax) {
  uint32_t t0 = millis(), n = 0, bas = 0, tBas = 0;
  bool enBas = false;
  int prec = digitalRead(PIN_CHG_STAT);
  changements = 0;
  basMax = 0;
  while (millis() - t0 < ms) {
    int v = digitalRead(PIN_CHG_STAT);
    if (v != prec) { changements++; prec = v; }
    if (!v) {
      bas++;
      if (!enBas) { enBas = true; tBas = millis(); }
      if (millis() - tBas > basMax) basMax = millis() - tBas;
    } else {
      enBas = false;
    }
    n++;
    wdt();
    delay(5);
  }
  pctBas = n ? (int)(100 * bas / n) : 0;
}

void decrireStat(int pctBas, int changements, uint32_t basMax) {
  if (basMax > 1500)         Serial.println("  Temoin de charge : RESTE A 0 = CHARGE EN COURS");
  else if (changements >= 2) Serial.printf("  Temoin de charge : CLIGNOTE (%d changements) = charge suspendue\n", changements);
  else if (pctBas < 10)      Serial.println("  Temoin de charge : fixe a 1 = pas de charge");
  else                       Serial.printf("  Temoin de charge : indetermine (%d %% du temps a 0)\n", pctBas);
}

// ---------------------------------------------------------------- essais ----
void aide() {
  Serial.println();
  Serial.println("=========== MicroCoaster Switch Track v1.0 - TEST ===========");
  Serial.println(" e : etat general (alimentation, defauts, accus, charge)");
  Serial.println(" l : chenillard des 5 LED de l'ESP32");
  Serial.println(" b : boutons et detecteurs en direct (une touche pour sortir)");
  Serial.println(" m : mesure des accus (pour comparer au multimetre)");
  Serial.println(" 1 : blocages de charge - essai A : IO17=0, IO2=0");
  Serial.println(" 2 : blocages de charge - essai B : IO17=1, IO2=0");
  Serial.println(" 3 : blocages de charge - essai C : IO17=0, IO2=1");
  Serial.println(" C : VRAIE charge pendant 10 s (IO17=1, IO2=1) - verifie les accus avant");
  Serial.println(" W : impulsion de reveil de la protection (2 s) - lire la fiche avant");
  Serial.println(" a : a-coup du verin sens 1 (0,3 s)     z : a-coup sens 2 (0,3 s)");
  Serial.println(" x : TOUT ARRETER          ? : cette aide");
  Serial.println("=============================================================");
}

void etat() {
  Serial.println("--- ETAT GENERAL ---");
  Serial.printf("  Source d'alimentation (IO35) : %s\n", digitalRead(PIN_MUX_ST) ? "USB" : "ACCUS");
  Serial.printf("  Fusible electronique (IO16)  : %s\n", digitalRead(PIN_EFUSE_FLT) ? "OK" : "DEFAUT (0)");
  Serial.printf("  Pilote du verin (IO34)       : %s\n", digitalRead(PIN_N_FAULT) ? "OK" : "DEFAUT (0)");
  Serial.printf("  Commandes de charge          : IO17=%d  IO2=%d\n", digitalRead(PIN_CHG_EN), digitalRead(PIN_CHG_EN2));
  afficherAccus(mesurerAccus());
  int pct, chg;
  uint32_t bm;
  observerStat(2500, pct, chg, bm);
  decrireStat(pct, chg, bm);
}

void chenillard() {
  const int leds[] = {PIN_LED_WIFI, PIN_LED_TRAIN, PIN_LED_ERR, PIN_LED_LEFT, PIN_LED_RIGHT};
  const char *noms[] = {"WIFI (verte)", "TRAIN (blanche)", "ERR (rouge)", "LEFT (verte)", "RIGHT (jaune)"};
  Serial.println("--- LED : chacune s'allume 1 s, dans l'ordre de la carte ---");
  for (int i = 0; i < 5; i++) {
    Serial.printf("  %s\n", noms[i]);
    digitalWrite(leds[i], LOW);
    attendre(1000);
    digitalWrite(leds[i], HIGH);
  }
  viderSerie();
  Serial.println("  Fini. POWER (blanche) doit etre allumee en permanence.");
}

void entreesDirect() {
  Serial.println("--- ENTREES : appuie sur chaque bouton / ferme chaque detecteur. Une touche pour sortir. ---");
  const int pins[] = {PIN_BTN_TOGGLE, PIN_BTN_A, PIN_BTN_B, PIN_DET1, PIN_DET2, 0};
  const char *noms[] = {"SWITCH", "BOUTON A", "BOUTON B", "SENSOR 1", "SENSOR 2", "BOOT"};
  int prec[6];
  for (int i = 0; i < 6; i++) prec[i] = -1;
  viderSerie();
  while (!Serial.available()) {
    for (int i = 0; i < 6; i++) {
      int v = digitalRead(pins[i]);
      if (v != prec[i]) {
        Serial.printf("  %-12s : %s\n", noms[i], v ? "relache (1)" : "ACTIF (0)");
        prec[i] = v;
      }
    }
    wdt();
    delay(20);
  }
  viderSerie();
  Serial.println("  Sortie.");
}

// essais A, B, C : aucun ne doit charger
void essaiBlocage(char nom, int en1, int en2) {
  Serial.printf("--- BLOCAGE DE CHARGE, essai %c : IO17=%d, IO2=%d (6 s) ---\n", nom, en1, en2);
  if (!digitalRead(PIN_MUX_ST)) { Serial.println("  Refuse : USB non branche, l'essai ne prouverait rien."); return; }
  Accus a = mesurerAccus();
  if (a.bas < 2.5f || a.haut < 2.5f) {
    afficherAccus(a);
    Serial.println("  Refuse : accus absents ou protection coupee, l'essai ne prouverait rien.");
    return;
  }
  digitalWrite(PIN_CHG_EN, en1);
  digitalWrite(PIN_CHG_EN2, en2);
  delay(500);
  int pct, chg;
  uint32_t bm;
  observerStat(6000, pct, chg, bm);
  chargeOff();
  decrireStat(pct, chg, bm);
  if (bm > 1500)
    Serial.println("  >>> ECHEC : la carte charge alors qu'un blocage est actif. ARRETER, debrancher l'USB, ne pas utiliser.");
  else
    Serial.println("  >>> BON : pas de charge.");
  Serial.println("  (commandes remises a 0)");
}

void vraieCharge() {
  Serial.println("--- VRAIE CHARGE pendant 10 s (IO17=1 et IO2=1) ---");
  if (!digitalRead(PIN_MUX_ST)) { Serial.println("  Refuse : l'USB n'est pas branche."); return; }
  Accus a = mesurerAccus();
  afficherAccus(a);
  if (!accusOkPourCharge(a)) {
    Serial.printf("  Refuse : chaque accu doit etre entre %.2f et %.2f V.\n", CELL_MIN_CHARGE, CELL_MAX_CHARGE);
    return;
  }
  Serial.println("  Tape O (lettre O majuscule) dans les 10 s pour confirmer, autre chose pour annuler.");
  viderSerie();
  uint32_t t0 = millis();
  while (!Serial.available() && millis() - t0 < 10000) { wdt(); delay(10); }
  if (!Serial.available() || Serial.read() != 'O') { viderSerie(); Serial.println("  Annule."); return; }
  viderSerie();
  digitalWrite(PIN_CHG_EN, HIGH);
  digitalWrite(PIN_CHG_EN2, HIGH);
  Serial.println("  Charge autorisee. La LED CHARGE doit s'allumer FIXE. Une touche = arret.");
  delay(1000);
  int pct, chg;
  uint32_t bm;
  bool stop = false;
  t0 = millis();
  while (millis() - t0 < CHARGE_TEST_MS - 1000 && !stop) {
    observerStat(1000, pct, chg, bm);
    if (bm > 900)        Serial.println("  Temoin de charge : a 0 = CHARGE EN COURS");
    else if (pct < 10)   Serial.println("  Temoin de charge : a 1 = PAS de charge");
    else                 Serial.printf("  Temoin de charge : instable (%d %% du temps a 0)\n", pct);
    if (Serial.available()) stop = true;
    if (!digitalRead(PIN_EFUSE_FLT)) { Serial.println("  Defaut fusible electronique : arret."); stop = true; }
  }
  chargeOff();
  viderSerie();
  Serial.println("  Charge arretee (commandes a 0). Mesure apres 1,5 s de repos :");
  attendre(1500);
  viderSerie();
  afficherAccus(mesurerAccus());
}

void reveilProtection() {
  Serial.println("--- IMPULSION DE REVEIL DE LA PROTECTION (2 s) ---");
  Serial.println("  A n'utiliser QUE si les deux accus ont ete mesures au multimetre AVANT insertion");
  Serial.println("  (chacun entre 3,6 et 3,9 V) et que l'accu du bas est lu a presque 0 par la carte.");
  if (!digitalRead(PIN_MUX_ST)) { Serial.println("  Refuse : l'USB n'est pas branche."); return; }
  Accus a = mesurerAccus();
  afficherAccus(a);
  if (a.bas > 1.0f) { Serial.println("  Refuse : la protection n'est pas coupee, inutile."); return; }
  Serial.println("  Tape O (lettre O majuscule) dans les 10 s pour confirmer.");
  viderSerie();
  uint32_t t0 = millis();
  while (!Serial.available() && millis() - t0 < 10000) { wdt(); delay(10); }
  if (!Serial.available() || Serial.read() != 'O') { viderSerie(); Serial.println("  Annule."); return; }
  viderSerie();
  digitalWrite(PIN_CHG_EN, HIGH);
  digitalWrite(PIN_CHG_EN2, HIGH);
  attendre(WAKE_PULSE_MS);
  chargeOff();
  viderSerie();
  Serial.println("  Impulsion terminee (commandes a 0). Mesure apres 1,5 s de repos :");
  attendre(1500);
  viderSerie();
  a = mesurerAccus();
  afficherAccus(a);
  if (a.bas > 2.5f) Serial.println("  >>> Protection reveillee.");
  else              Serial.println("  >>> Toujours coupee : ne pas insister, retirer les accus et les mesurer.");
}

void aCoupVerin(int sens) {
  Serial.printf("--- A-COUP DU VERIN, sens %d (0,3 s) ---\n", sens);
  if (!digitalRead(PIN_N_FAULT)) Serial.println("  Remarque : defaut pilote lu avant reveil (normal quand il dort).");
  bool surUsb = digitalRead(PIN_MUX_ST);
  float vbus = 4.8f;
  if (!surUsb) {
    Accus a = mesurerAccus();
    if (a.pack < PACK_MIN_VERIN) { Serial.printf("  Refuse : accus a %.2f V, il faut au moins %.2f V.\n", a.pack, PACK_MIN_VERIN); return; }
    vbus = a.pack;
  }
  chargeOff();  // jamais de charge pendant un mouvement
  int dutyMax = (1 << PWM_BITS) - 1;
  int duty = vbus <= VERIN_V_MAX ? dutyMax : (int)(dutyMax * VERIN_V_MAX / vbus);
  Serial.printf("  Alimentation : %s, environ %.1f V. Rapport cyclique : %d %%.\n", surUsb ? "USB" : "accus", vbus, 100 * duty / dutyMax);
  digitalWrite(PIN_NSLEEP, HIGH);
  delay(5);
  if (!digitalRead(PIN_N_FAULT)) { verinOff(); Serial.println("  >>> Defaut du pilote au reveil : arret."); return; }
  float iMax = 0, iSomme = 0;
  int n = 0;
  bool defaut = false;
  pwmWrite(sens == 1 ? PIN_IN1 : PIN_IN2, duty);
  uint32_t t0 = millis();
  while (millis() - t0 < VERIN_JOG_MS) {
    float i = (analogReadMilliVolts(PIN_I_SENSE) / 1000.0f) / V_PER_A;
    if (i > iMax) iMax = i;
    iSomme += i; n++;
    if (!digitalRead(PIN_N_FAULT) || !digitalRead(PIN_EFUSE_FLT) || Serial.available()) { defaut = true; break; }
    wdt();
    delay(2);
  }
  bool fPilote = !digitalRead(PIN_N_FAULT), fFusible = !digitalRead(PIN_EFUSE_FLT);
  verinOff();
  viderSerie();
  Serial.printf("  Courant moyen : %.2f A, maximum : %.2f A (limite de la carte : 1,1 A)\n", n ? iSomme / n : 0.0f, iMax);
  if (fPilote)  Serial.println("  >>> Defaut signale par le pilote du verin.");
  if (fFusible) Serial.println("  >>> Defaut signale par le fusible electronique.");
  if (defaut && !fPilote && !fFusible) Serial.println("  Arrete par une touche.");
  if (iMax < 0.10f) Serial.println("  Courant presque nul (moins de 0,1 A ; l'affichage ne descend pas sous 0,06 A) : verin non branche, ou deja en butee de ce cote.");
}

// ------------------------------------------------------------ demarrage -----
void setup() {
  // Securite d'abord : charge bloquee, verin endormi.
  pinMode(PIN_CHG_EN, OUTPUT);   digitalWrite(PIN_CHG_EN, LOW);
  pinMode(PIN_CHG_EN2, OUTPUT);  digitalWrite(PIN_CHG_EN2, LOW);
  pinMode(PIN_NSLEEP, OUTPUT);   digitalWrite(PIN_NSLEEP, LOW);

  const int leds[] = {PIN_LED_WIFI, PIN_LED_TRAIN, PIN_LED_ERR, PIN_LED_LEFT, PIN_LED_RIGHT};
  for (int i = 0; i < 5; i++) { pinMode(leds[i], OUTPUT); digitalWrite(leds[i], HIGH); }

#if ESP_ARDUINO_VERSION_MAJOR >= 3
  ledcAttach(PIN_IN1, PWM_FREQ, PWM_BITS);
  ledcAttach(PIN_IN2, PWM_FREQ, PWM_BITS);
#else
  ledcSetup(0, PWM_FREQ, PWM_BITS);  ledcAttachPin(PIN_IN1, 0);
  ledcSetup(1, PWM_FREQ, PWM_BITS);  ledcAttachPin(PIN_IN2, 1);
#endif
  pwmWrite(PIN_IN1, 0);
  pwmWrite(PIN_IN2, 0);

  pinMode(PIN_N_FAULT, INPUT);
  pinMode(PIN_MUX_ST, INPUT);
  pinMode(PIN_EFUSE_FLT, INPUT);
  pinMode(PIN_CHG_STAT, INPUT);
  pinMode(PIN_BTN_TOGGLE, INPUT);
  pinMode(PIN_BTN_A, INPUT);
  pinMode(PIN_BTN_B, INPUT);
  pinMode(PIN_DET1, INPUT);
  pinMode(PIN_DET2, INPUT);
  pinMode(0, INPUT);
  analogSetPinAttenuation(PIN_I_SENSE, ADC_11db);
  analogSetPinAttenuation(PIN_VBAT_SENSE, ADC_11db);
  analogSetPinAttenuation(PIN_CELL_SENSE, ADC_11db);

  // Chien de garde 5 s : si le programme se bloque, l'ESP32 redemarre,
  // et au redemarrage la charge et le verin sont coupes.
#if ESP_ARDUINO_VERSION_MAJOR >= 3
  esp_task_wdt_config_t cfg = {.timeout_ms = 5000, .idle_core_mask = 0, .trigger_panic = true};
  if (esp_task_wdt_reconfigure(&cfg) != ESP_OK) esp_task_wdt_init(&cfg);
#else
  esp_task_wdt_init(5, true);
#endif
  esp_task_wdt_add(NULL);

  Serial.begin(115200);
  delay(300);
  aide();
  etat();
}

void loop() {
  wdt();
  // Filet de securite : hors d'un essai, tout doit etre a l'arret.
  toutArreter();
  if (!Serial.available()) { delay(10); return; }
  char c = Serial.read();
  if (c == '\n' || c == '\r' || c == ' ') return;
  viderSerie();
  switch (c) {
    case 'e': etat(); break;
    case 'l': chenillard(); break;
    case 'b': entreesDirect(); break;
    case 'm': Serial.println("--- MESURE DES ACCUS ---"); afficherAccus(mesurerAccus()); break;
    case '1': essaiBlocage('A', 0, 0); break;
    case '2': essaiBlocage('B', 1, 0); break;
    case '3': essaiBlocage('C', 0, 1); break;
    case 'C': vraieCharge(); break;
    case 'W': reveilProtection(); break;
    case 'a': aCoupVerin(1); break;
    case 'z': aCoupVerin(2); break;
    case 'x': toutArreter(); Serial.println("Tout est arrete."); break;
    default: aide(); break;
  }
  toutArreter();
}
