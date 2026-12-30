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
//
//  La carte vit sur la sortie du chargeur : le BUS vaut 6,2 a 8,5 V, jamais 5 V.
//  Le programme le mesure, lit le courant annonce par la prise USB, et regle la
//  tension du verin AVANT chaque depart : 6 V avec des accus bons, 5 V sur une prise
//  de 3 A, 4 V sur une prise de 1,5 A, refus sur une prise de 0,5 A.
//
//  Chaque essai se lance en tapant une lettre dans le moniteur serie.
//  Toute action "a risque" (charge, verin) s'arrete seule au bout de quelques
//  secondes, sauf S (10 min). Une touche arrete la charge (en 1 s au plus) et le verin.
//
//  CE N'EST PAS le programme final : il ne surveille pas la charge dans la
//  duree. Ne jamais laisser la carte en charge sans surveillance avec lui.
// ============================================================================

#include <Arduino.h>
#include <esp_task_wdt.h>

// ---------------------------------------------------------------- broches ---
const int PIN_I_SENSE    = 36;  // courant verin : 2,2 V par ampere
const int PIN_VBAT_SENSE = 39;  // tension totale des accus / 5,545
const int PIN_BUS_SENSE  = 34;  // tension du verin (BUS) / 5,545
const int PIN_USB_SENSE  = 35;  // 1 = USB branche
const int PIN_CELL_SENSE = 32;  // tension de l'accu du bas / 2
const int PIN_CC_SENSE   = 33;  // courant annonce par la prise USB. JAMAIS en sortie
const int PIN_IN1        = 25;  // verin sens 1
const int PIN_IN2        = 26;  // verin sens 2
const int PIN_NSLEEP     = 27;  // 1 = pilote de verin reveille
const int PIN_N_FAULT    = 16;  // 0 = defaut du pilote de verin
const int PIN_DET1       = 14;  // detecteur 1, actif a 0
const int PIN_DET2       = 5;   // detecteur 2, actif a 0
const int PIN_CHG_EN     = 17;  // 1re autorisation de charge : 1 = permise
const int PIN_CHG_EN2    = 2;   // 2e autorisation de charge : 1 = permise
const int PIN_CHG_STAT   = 21;  // 0 = le chargeur charge
const int PIN_BTN_TOGGLE = 4;   // bouton SWITCH, actif a 0
const int PIN_BTN_A      = 18;  // bouton externe A, actif a 0
const int PIN_BTN_B      = 19;  // bouton externe B, actif a 0
const int PIN_POS_LEFT   = 22;  // contact de position gauche, 0 = ferme
const int PIN_POS_RIGHT  = 23;  // contact de position droit, 0 = ferme
// LED. IO12 est lue au demarrage de l'ESP32 et doit alors etre basse : sortie LED
// seulement, jamais de rappel haut. Les autres vont par paires, une broche pour deux.
const int PIN_LED_WIFI   = 12;  // LED WIFI (verte), allumee a 1
const int PIN_LED_DIR    = 13;  // 0 = LEFT (verte), 1 = RIGHT (jaune), en l'air = eteintes
const int PIN_LED_STAT   = 15;  // 0 = ERR (rouge), 1 = TRAIN (blanche), en l'air = eteintes
// Plus aucune broche libre. IO0 : bouton BOOT.

// ------------------------------------------------------------- constantes ---
const float K_VBAT   = 5.545f;  // (1 M + 220 k) / 220 k
const float K_CELL   = 2.0f;    // (1 M + 1 M) / 1 M
const float V_PER_A  = 2.2f;    // 2,2 kOhm x 1000 uA/A
const float CELL_MIN_CHARGE = 3.00f;  // en dessous : pas d'essai de charge
const float CELL_MAX_CHARGE = 4.15f;  // au dessus : pas d'essai de charge
// Accus assez bons pour aider le verin. Sinon, on fait comme s'il n'y en avait pas.
const float PACK_MIN_VERIN  = 7.00f;
const float CELL_MIN_VERIN  = 3.40f;
const float CELL_MAX        = 4.35f;
// Tension moyenne maxi du verin, selon la source.
const float V_ACCUS  = 6.0f;
const float V_USB_3A = 5.0f;
float       vUsb15   = 4.0f;          // 4,5 V possible, par la touche v, pour l'essai E3 seulement
// Seuils sur CC_SENSE.
const float CC_MOYEN = 0.36f, CC_FORT = 0.65f, CC_ABSURDE = 1.15f;
const float BUS_MIN  = 5.5f, BUS_MAX = 8.8f;
const float BUS_CHUTE_MAX = 0.45f;    // sans accus : arret si le BUS baisse d'autant
const float BUS_MIN_ACCUS = 6.0f;     // avec accus : arret en dessous
const uint32_t CHARGE_TEST_MS = 10000;  // duree maxi de l'essai de charge
const uint32_t WAKE_PULSE_MS  = 2000;   // impulsion de reveil de la protection
const uint32_t VERIN_JOG_MS   = 300;    // duree d'un a-coup de verin
const uint32_t VERIN_COURSE_MS = 6000;  // duree maxi d'une course entiere
const uint32_t VERIN_BLOQUE_MS = 1000;  // duree d'un essai verin bloque
const uint32_t SURVEILLANT_MS  = 600000;  // duree maxi de l'essai du surveillant
const uint32_t RAMPE_MS        = 150;
const int PWM_FREQ = 20000;
const int PWM_BITS = 8;

// IO17 seul coupe la charge pendant un mouvement ; IO2 reste a 1. Mais on ne met IO2
// a 1 que si l'essai C (touche 3) a prouve que IO17 suffit, depuis l'allumage.
bool io17Prouve = false;
bool io2Mouvement = true;     // touche i : essai 8, meme mouvement avec IO2 = 0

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

// Une paire de LED tete-beche : 'x' rien, '0' la premiere, '1' la seconde, '2' les deux.
void paire(int pin, char quoi) {
#if ESP_ARDUINO_VERSION_MAJOR >= 3
  static bool pwm[40] = {false};
  if (pwm[pin]) { ledcDetach(pin); pwm[pin] = false; }
#else
  const int canal = pin == PIN_LED_DIR ? 2 : 3;   // minuterie 1 ; le verin a la 0
  ledcDetachPin(pin);
#endif
  if (quoi == 'x') { pinMode(pin, INPUT); return; }
  if (quoi == '2') {
#if ESP_ARDUINO_VERSION_MAJOR >= 3
    pwm[pin] = ledcAttach(pin, 1000, 8);
    ledcWrite(pin, 128);
#else
    ledcSetup(canal, 1000, 8);
    ledcWrite(canal, 128);
    ledcAttachPin(pin, canal);
#endif
    return;
  }
  digitalWrite(pin, quoi == '1' ? HIGH : LOW);
  pinMode(pin, OUTPUT);
  digitalWrite(pin, quoi == '1' ? HIGH : LOW);
}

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

bool usbLa() { return digitalRead(PIN_USB_SENSE) == HIGH; }
float lireBus() { return lireV(PIN_BUS_SENSE) * K_VBAT; }

// 0 = pas d'USB, 1 = 0,5 A, 2 = 1,5 A, 3 = 3 A. Illisible : la plus faible.
int classePrise(float cc) {
  if (!usbLa()) return 0;
  if (cc > CC_ABSURDE) return 1;
  return cc > CC_FORT ? 3 : cc >= CC_MOYEN ? 2 : 1;
}
const char *nomPrise(int c) {
  return c == 3 ? "USB 3 A" : c == 2 ? "USB 1,5 A" : c == 1 ? "USB 0,5 A" : "pas d'USB";
}

bool accusBons(const Accus &a) {
  return a.pack >= PACK_MIN_VERIN && a.bas >= CELL_MIN_VERIN && a.haut >= CELL_MIN_VERIN && a.bas <= CELL_MAX && a.haut <= CELL_MAX;
}

// La tension moyenne permise au verin, 0 = mouvement refuse.
float tensionPermise(bool bons, int prise) {
  return bons ? V_ACCUS : prise == 3 ? V_USB_3A : prise == 2 ? vUsb15 : 0.0f;
}

bool confirmer() {
  Serial.println("  Tape O (lettre O majuscule) dans les 10 s pour confirmer, autre chose pour annuler.");
  viderSerie();
  uint32_t t0 = millis();
  while (!Serial.available() && millis() - t0 < 10000) { wdt(); delay(10); }
  bool oui = Serial.available() && Serial.read() == 'O';
  viderSerie();
  if (!oui) Serial.println("  Annule.");
  return oui;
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
  else if (changements >= 2) Serial.printf("  Temoin de charge : CLIGNOTE (%d changements) = charge suspendue : temperature, ou sonde debranchee\n", changements);
  else if (pctBas < 10)      Serial.println("  Temoin de charge : fixe a 1 = pas de charge");
  else                       Serial.printf("  Temoin de charge : indetermine (%d %% du temps a 0)\n", pctBas);
}

// ---------------------------------------------------------------- essais ----
void aide() {
  Serial.println();
  Serial.println("=========== MicroCoaster Switch Track v1.0 - TEST ===========");
  Serial.println(" e : etat general (alimentation, defauts, accus, charge)");
  Serial.println(" u : source en direct : USB, courant annonce, BUS (une touche pour sortir)");
  Serial.println(" l : chenillard des 5 LED de l'ESP32");
  Serial.println(" L : LED par paires, les deux a la fois, programme fige 1 s");
  Serial.println(" b : boutons, detecteurs et contacts de position en direct (une touche pour sortir)");
  Serial.println(" m : mesure des accus (pour comparer au multimetre)");
  Serial.println(" 1 : blocages de charge - essai A : IO17=0, IO2=0");
  Serial.println(" 2 : blocages de charge - essai B : IO17=1, IO2=0");
  Serial.println(" 3 : blocages de charge - essai C : IO17=0, IO2=1");
  Serial.println(" C : VRAIE charge pendant 10 s (IO17=1, IO2=1) - verifie les accus avant");
  Serial.println(" W : impulsion de reveil de la protection (2 s) - lire la fiche avant");
  Serial.println(" a : a-coup du verin sens 1 (0,3 s)     z : a-coup sens 2 (0,3 s)");
  Serial.println(" A : course entiere sens 1 (6 s maxi)   Z : course entiere sens 2");
  Serial.println(" B : verin BLOQUE a la main, sens 1, 1 s : le BUS doit tenir");
  Serial.printf (" i : IO2 pendant le verin, 1 ou 0 (maintenant %d)\n", io2Mouvement ? 1 : 0);
  Serial.printf (" v : verin sur prise 1,5 A sans accus, 4,0 ou 4,5 V (maintenant %.1f V)\n", vUsb15);
  Serial.println(" S : surveillant de charge - ALIMENTATIONS DE LABORATOIRE SEULEMENT, jamais d'accus");
  Serial.println(" x : TOUT ARRETER          ? : cette aide");
  Serial.println("=============================================================");
}

void etat() {
  Serial.println("--- ETAT GENERAL ---");
  float cc = lireV(PIN_CC_SENSE), bus = lireBus();
  int prise = classePrise(cc);
  Serial.printf("  Source d'alimentation (IO35) : %s\n", usbLa() ? "USB" : "ACCUS");
  Serial.printf("  Courant annonce (IO33)       : %.3f V -> %s\n", cc, nomPrise(prise));
  Serial.printf("  BUS, tension du verin (IO34) : %.2f V%s\n", bus, bus < BUS_MIN || bus > BUS_MAX ? "  >>> IMPOSSIBLE" : "");
  Serial.printf("  Pilote du verin (IO16)       : %s\n", digitalRead(PIN_N_FAULT) ? "OK" : "DEFAUT (0)");
  Serial.printf("  Commandes de charge          : IO17=%d  IO2=%d\n", digitalRead(PIN_CHG_EN), digitalRead(PIN_CHG_EN2));
  Accus a = mesurerAccus();
  afficherAccus(a);
  if (!usbLa() && fabsf(bus - a.pack) > 0.4f) Serial.println("  >>> BUS et accus en desaccord de plus de 0,4 V : une mesure est fausse.");
  float v = tensionPermise(accusBons(a), prise);
  if (v > 0) Serial.printf("  Verin : %.1f V permis (%s)\n", v, accusBons(a) ? "accus bons" : "sans accus");
  else       Serial.println("  Verin : REFUSE, prise trop faible et accus absents ou trop bas");
  int pct, chg;
  uint32_t bm;
  observerStat(2500, pct, chg, bm);
  decrireStat(pct, chg, bm);
}

void sourceDirect() {
  Serial.println("--- SOURCE en direct. Attendu sur IO33 : moins de 0,34 V = 0,5 A ; 0,34 a 0,62 V = 1,5 A ; plus = 3 A.");
  Serial.println("    Retourner la fiche USB-C : la lecture ne doit pas changer. Une touche pour sortir. ---");
  viderSerie();
  while (!Serial.available()) {
    float cc = lireV(PIN_CC_SENSE);
    Serial.printf("  USB %d   CC %.3f V   %-9s   BUS %.2f V   accus %.2f V\n", usbLa(), cc, nomPrise(classePrise(cc)), lireBus(), lireV(PIN_VBAT_SENSE) * K_VBAT);
    attendre(1000);
  }
  viderSerie();
  Serial.println("  Sortie.");
}

void chenillard() {
  const int broches[] = {PIN_LED_WIFI, PIN_LED_STAT, PIN_LED_STAT, PIN_LED_DIR, PIN_LED_DIR};
  const char niveaux[] = {'1', '1', '0', '0', '1'};
  const char *noms[] = {"WIFI (verte)", "TRAIN (blanche)", "ERR (rouge)", "LEFT (verte)", "RIGHT (jaune)"};
  Serial.println("--- LED : chacune s'allume 1 s, dans l'ordre de la carte. Une seule a la fois. ---");
  for (int i = 0; i < 5; i++) {
    Serial.printf("  %s\n", noms[i]);
    if (i == 0) digitalWrite(PIN_LED_WIFI, HIGH); else paire(broches[i], niveaux[i]);
    attendre(1000);
    if (i == 0) digitalWrite(PIN_LED_WIFI, LOW); else paire(broches[i], 'x');
  }
  viderSerie();
  Serial.println("  Fini. POWER (blanche) doit etre allumee en permanence.");
}

void ledParPaires() {
  Serial.println("--- LED PAR PAIRES : LEFT et RIGHT ensemble, puis ERR et TRAIN ensemble ---");
  for (int pin : {PIN_LED_DIR, PIN_LED_STAT}) {
    paire(pin, '2');
    attendre(1000);
    Serial.println("  Programme fige pendant 1 s : les deux LED doivent rester allumees.");
    Serial.flush();
    uint32_t t0 = millis();
    while (millis() - t0 < 1000) {}
    paire(pin, 'x');
    attendre(500);
  }
  viderSerie();
  Serial.println("  Fini : les quatre doivent etre completement eteintes, sans lueur.");
}

void entreesDirect() {
  Serial.println("--- ENTREES : appuie sur chaque bouton, ferme chaque detecteur et chaque contact. Une touche pour sortir. ---");
  const int pins[] = {PIN_BTN_TOGGLE, PIN_BTN_A, PIN_BTN_B, PIN_DET1, PIN_DET2, 0, PIN_POS_LEFT, PIN_POS_RIGHT};
  const char *noms[] = {"SWITCH", "BOUTON A", "BOUTON B", "SENSOR 1", "SENSOR 2", "BOOT", "POS LEFT", "POS RIGHT"};
  const int N = sizeof(pins) / sizeof(pins[0]);
  int prec[N];
  for (int i = 0; i < N; i++) prec[i] = -1;
  viderSerie();
  while (!Serial.available()) {
    for (int i = 0; i < N; i++) {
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
  if (!usbLa()) { Serial.println("  Refuse : USB non branche, l'essai ne prouverait rien."); return; }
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
  if (!en1 && en2) io17Prouve = bm <= 1500;
  if (bm > 1500)
    Serial.println("  >>> ECHEC : la carte charge alors qu'un blocage est actif. ARRETER, debrancher l'USB, ne pas utiliser.");
  else
    Serial.println("  >>> BON : pas de charge.");
  Serial.println("  (commandes remises a 0)");
}

void vraieCharge() {
  Serial.println("--- VRAIE CHARGE pendant 10 s (IO17=1 et IO2=1) ---");
  if (!usbLa()) { Serial.println("  Refuse : l'USB n'est pas branche."); return; }
  Accus a = mesurerAccus();
  afficherAccus(a);
  if (!accusOkPourCharge(a)) {
    Serial.printf("  Refuse : chaque accu doit etre entre %.2f et %.2f V.\n", CELL_MIN_CHARGE, CELL_MAX_CHARGE);
    return;
  }
  if (!confirmer()) return;
  digitalWrite(PIN_CHG_EN, HIGH);
  digitalWrite(PIN_CHG_EN2, HIGH);
  Serial.println("  Charge autorisee. La LED CHARGE doit s'allumer FIXE. Une touche = arret.");
  delay(1000);
  int pct, chg;
  uint32_t bm;
  bool stop = false;
  uint32_t t0 = millis();
  while (millis() - t0 < CHARGE_TEST_MS - 1000 && !stop) {
    observerStat(1000, pct, chg, bm);
    if (bm > 900)        Serial.println("  Temoin de charge : a 0 = CHARGE EN COURS");
    else if (pct < 10)   Serial.println("  Temoin de charge : a 1 = PAS de charge");
    else                 Serial.printf("  Temoin de charge : CLIGNOTE (%d %% du temps a 0) = temperature, ou sonde debranchee\n", pct);
    if (Serial.available()) stop = true;
    if (!usbLa()) { Serial.println("  USB debranche : arret."); stop = true; }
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
  if (!usbLa()) { Serial.println("  Refuse : l'USB n'est pas branche."); return; }
  Accus a = mesurerAccus();
  afficherAccus(a);
  if (a.bas > 1.0f) { Serial.println("  Refuse : la protection n'est pas coupee, inutile."); return; }
  if (!confirmer()) return;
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

// Essai 12 : deux alimentations de laboratoire remplacent les accus. Charge permise de
// force, pour voir le surveillant (U21) couper seul quand l'une depasse 4,25 V.
void essaiSurveillant() {
  Serial.println("--- SURVEILLANT DE CHARGE (10 min maxi) ---");
  Serial.println("  DANGER avec de vrais accus : la charge y serait forcee sans limite de tension.");
  Serial.println("  Seulement avec deux alimentations de laboratoire a la place des accus, 3,8 V chacune au depart.");
  if (!usbLa()) { Serial.println("  Refuse : l'USB n'est pas branche."); return; }
  Accus a = mesurerAccus();
  afficherAccus(a);
  if (a.bas < CELL_MIN_CHARGE || a.haut < CELL_MIN_CHARGE || a.bas > 4.0f || a.haut > 4.0f) { Serial.println("  Refuse : regler d'abord chaque alimentation entre 3,0 et 4,0 V."); return; }
  if (!confirmer()) return;
  digitalWrite(PIN_CHG_EN, HIGH);
  digitalWrite(PIN_CHG_EN2, HIGH);
  Serial.println("  Monter lentement UNE alimentation : coupure attendue entre 4,225 et 4,275 V, retour vers 4,05 V. Une touche = arret.");
  uint32_t t0 = millis();
  while (millis() - t0 < SURVEILLANT_MS && !Serial.available() && usbLa()) {
    int pct, chg;
    uint32_t bm;
    observerStat(1000, pct, chg, bm);
    a = mesurerAccus();
    Serial.printf("  bas %.3f V   haut %.3f V   temoin : %s\n", a.bas, a.haut, bm > 900 ? "charge permise" : pct < 10 ? "COUPE" : "clignote");
    if (a.bas > 4.40f || a.haut > 4.40f) { Serial.println("  >>> Plus de 4,40 V : arret. Si le temoin n'a pas dit COUPE, le surveillant ne marche pas."); break; }
  }
  chargeOff();
  viderSerie();
  Serial.println("  Arrete (commandes a 0).");
}

// Un mouvement. `course` : jusqu'a la butee. Sinon il dure `ms`.
void verin(int sens, uint32_t ms, bool course) {
  Accus a = mesurerAccus();
  bool bons = accusBons(a);
  float cc = lireV(PIN_CC_SENSE);
  int prise = classePrise(cc);
  float permis = tensionPermise(bons, prise);
  Serial.printf("  Source : %s, accus %s.\n", nomPrise(prise), bons ? "bons" : "absents ou trop bas");
  if (permis <= 0) { Serial.println("  Refuse : prise trop faible et pas d'accus pour l'aider. Il faut une prise USB-C de 1,5 A ou 3 A, ou des accus a 7,0 V au moins."); return; }
  // Jamais de charge pendant un mouvement : IO17 a 0, puis 20 ms.
  chargeOff();
  bool io2 = io2Mouvement && io17Prouve && usbLa();
  if (io2) digitalWrite(PIN_CHG_EN2, HIGH);
  else if (io2Mouvement && usbLa()) Serial.println("  IO2 reste a 0 : faire d'abord l'essai C (touche 3).");
  delay(20);
  float bus0 = lireBus(), base = bus0;
  if (bus0 < BUS_MIN || bus0 > BUS_MAX) {
    if (!bons) { toutArreter(); Serial.printf("  Refuse : BUS lu a %.2f V, impossible.\n", bus0); return; }
    base = 8.5f;   // mesure fausse : on suppose le plus haut
  }
  const float seuil = base != bus0 ? 0 : bons ? BUS_MIN_ACCUS : bus0 - BUS_CHUTE_MAX;
  if (bons && a.pack > base) base = a.pack;
  // Fixe pour tout le mouvement. Le verin est freine pendant les temps morts : sa tension
  // moyenne et la mesure de courant sont alors justes.
  const int plein = 1 << PWM_BITS;
  int duty = base <= permis ? plein : (int)(plein * permis / base);
  Serial.printf("  BUS : %.2f V. Verin : %.1f V en moyenne, rapport cyclique %d %%. IO17=0, IO2=%d.\n", bus0, permis, 100 * duty / plein, io2);
  digitalWrite(PIN_NSLEEP, HIGH);
  delay(5);
  if (!digitalRead(PIN_N_FAULT)) { toutArreter(); Serial.println("  >>> Defaut du pilote au reveil : arret."); return; }
  int freine = sens == 1 ? PIN_IN1 : PIN_IN2, module = sens == 1 ? PIN_IN2 : PIN_IN1;
  pwmWrite(freine, plein);
  float iMax = 0, iSomme = 0, busMin = bus0;
  int n = 0, bas = 0;
  bool touche = false, fPilote = false, fBus = false;
  uint32_t t0 = millis(), faible = 0, duree = 0;
  while ((duree = millis() - t0) < ms) {
    int d = duree < RAMPE_MS ? (int)(duty * (0.3f + 0.7f * duree / RAMPE_MS)) : duty;
    pwmWrite(module, plein - d);
    float i = 0;
    for (int k = 0; k < 6; k++) i += analogReadMilliVolts(PIN_I_SENSE) / 6000.0f / V_PER_A;
    float bus = analogReadMilliVolts(PIN_BUS_SENSE) / 1000.0f * K_VBAT;
    if (bus < busMin) busMin = bus;
    if (i > iMax) iMax = i;
    iSomme += i; n++;
    bas = bus < seuil ? bas + 1 : 0;
    if (bas >= 2) { fBus = true; break; }
    if (!digitalRead(PIN_N_FAULT)) { fPilote = true; break; }
    if (Serial.available()) { touche = true; break; }
    // Butee : le verin coupe seul son courant.
    if (i >= 0.075f || duree < 250) faible = millis();
    else if (course && millis() - faible > 100) { duree = faible - t0; break; }
    wdt();
    delay(1);
  }
  toutArreter();
  viderSerie();
  Serial.printf("  Duree : %lu ms. Courant moyen : %.2f A, maximum : %.2f A (limite de la carte : 1,1 A)\n", (unsigned long)duree, n ? iSomme / n : 0.0f, iMax);
  Serial.printf("  BUS le plus bas : %.2f V (baisse de %.2f V)\n", busMin, bus0 - busMin);
  if (fPilote) Serial.println("  >>> Defaut signale par le pilote du verin.");
  if (fBus)    Serial.println("  >>> Le BUS s'effondrait : arret. La prise, le cable USB ou les accus ne suivent pas.");
  if (touche)  Serial.println("  Arrete par une touche.");
  if (course && !touche && !fPilote && !fBus && duree >= ms) Serial.println("  >>> Pas de butee trouvee dans le temps prevu.");
  if (iMax < 0.10f) Serial.println("  Courant presque nul (moins de 0,1 A ; l'affichage ne descend pas sous 0,06 A) : verin non branche, ou deja en butee de ce cote.");
}

void aCoupVerin(int sens) {
  Serial.printf("--- A-COUP DU VERIN, sens %d (0,3 s) ---\n", sens);
  verin(sens, VERIN_JOG_MS, false);
}
void courseVerin(int sens) {
  Serial.printf("--- COURSE ENTIERE, sens %d ---\n", sens);
  verin(sens, VERIN_COURSE_MS, true);
}
void verinBloque() {
  Serial.println("--- VERIN BLOQUE, sens 1, 1 s ---");
  Serial.println("  Caler la table a mi-course avant de confirmer. Les doigts dehors.");
  if (!confirmer()) return;
  verin(1, VERIN_BLOQUE_MS, false);
  Serial.println("  Attendu : la carte n'a pas redemarre, et le BUS est reste 0,5 V au-dessus de l'USB (5,6 V environ).");
}

// ------------------------------------------------------------ demarrage -----
void setup() {
  // Securite d'abord : charge bloquee, verin endormi.
  pinMode(PIN_CHG_EN, OUTPUT);   digitalWrite(PIN_CHG_EN, LOW);
  pinMode(PIN_CHG_EN2, OUTPUT);  digitalWrite(PIN_CHG_EN2, LOW);
  pinMode(PIN_NSLEEP, OUTPUT);   digitalWrite(PIN_NSLEEP, LOW);

  digitalWrite(PIN_LED_WIFI, LOW); pinMode(PIN_LED_WIFI, OUTPUT); digitalWrite(PIN_LED_WIFI, LOW);
  pinMode(PIN_LED_DIR, INPUT);
  pinMode(PIN_LED_STAT, INPUT);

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
  pinMode(PIN_USB_SENSE, INPUT);
  pinMode(PIN_POS_LEFT, INPUT);
  pinMode(PIN_POS_RIGHT, INPUT);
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
  analogSetPinAttenuation(PIN_BUS_SENSE, ADC_11db);
  analogSetPinAttenuation(PIN_CC_SENSE, ADC_2_5db);   // 0 a 1,25 V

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
    case 'u': sourceDirect(); break;
    case 'l': chenillard(); break;
    case 'L': ledParPaires(); break;
    case 'b': entreesDirect(); break;
    case 'm': Serial.println("--- MESURE DES ACCUS ---"); afficherAccus(mesurerAccus()); break;
    case '1': essaiBlocage('A', 0, 0); break;
    case '2': essaiBlocage('B', 1, 0); break;
    case '3': essaiBlocage('C', 0, 1); break;
    case 'C': vraieCharge(); break;
    case 'W': reveilProtection(); break;
    case 'a': aCoupVerin(1); break;
    case 'z': aCoupVerin(2); break;
    case 'A': courseVerin(1); break;
    case 'Z': courseVerin(2); break;
    case 'B': verinBloque(); break;
    case 'S': essaiSurveillant(); break;
    case 'i': io2Mouvement = !io2Mouvement; Serial.printf("  IO2 pendant le verin : %d\n", io2Mouvement ? 1 : 0); break;
    case 'v': vUsb15 = vUsb15 < 4.2f ? 4.5f : 4.0f; Serial.printf("  Verin sur prise 1,5 A sans accus : %.1f V. Revenir a 4,0 V apres l'essai E3.\n", vUsb15); break;
    case 'x': toutArreter(); Serial.println("Tout est arrete."); break;
    default: aide(); break;
  }
  toutArreter();
}
