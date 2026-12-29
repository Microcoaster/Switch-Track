#include "power_v1.h"
#ifdef MC_BOARD_V1
#include <Arduino.h>
#include <driver/adc.h>
#include <driver/gpio.h>
#include <esp_adc_cal.h>
#include <esp_rom_gpio.h>
#include <esp_sleep.h>
#include <esp_system.h>
#include <esp_task_wdt.h>
#include <esp_timer.h>
#include <soc/gpio_reg.h>
#include <soc/gpio_sig_map.h>

// ---------- Sorties sûres ----------
namespace {
constexpr uint32_t mask(int pin) { return 1UL << pin; }
constexpr uint32_t POWER_PINS = mask(Board::BRIDGE_IN1) | mask(Board::BRIDGE_IN2) | mask(Board::BRIDGE_NSLEEP) |
                                mask(Board::CHARGE_EN1) | mask(Board::CHARGE_EN2);
static_assert(Board::BRIDGE_IN1 < 32 && Board::BRIDGE_IN2 < 32 && Board::BRIDGE_NSLEEP < 32 && Board::CHARGE_EN1 < 32 && Board::CHARGE_EN2 < 32,
              "safeOutputs() n'ecrit que les broches 0 a 31");
}  // namespace

// Pont endormi, charge bloquée. En mémoire rapide et par les registres : marche
// même pendant un plantage, et même si le programme en flash n'est plus lisible.
extern "C" void IRAM_ATTR safeOutputs() {
  REG_WRITE(GPIO_OUT_W1TC_REG, POWER_PINS);      // les cinq à 0
  // IN1 et IN2 sont reliées au découpage : on les rend à la commande directe.
  // (Fonctions en mémoire morte.)
  esp_rom_gpio_connect_out_signal(Board::BRIDGE_IN1, SIG_GPIO_OUT_IDX, false, false);
  esp_rom_gpio_connect_out_signal(Board::BRIDGE_IN2, SIG_GPIO_OUT_IDX, false, false);
  REG_WRITE(GPIO_ENABLE_W1TS_REG, POWER_PINS);   // et tenues en sortie
}

// Avant setup(), avant même Arduino. Un redémarrage du programme laisse les
// broches comme elles étaient : c'est la première chose à corriger.
__attribute__((constructor(101))) static void safeOutputsAtBoot() { safeOutputs(); }

// Passage obligé de tous les redémarrages et de tous les plantages, y compris le
// chien de garde et la baisse de tension (option --wrap dans platformio.ini).
extern "C" {
void __real_esp_panic_handler(void *info);
void IRAM_ATTR __wrap_esp_panic_handler(void *info) {
  safeOutputs();
  __real_esp_panic_handler(info);
}
void __real_esp_restart_noos() __attribute__((noreturn));
void __wrap_esp_restart_noos() __attribute__((noreturn));
void IRAM_ATTR __wrap_esp_restart_noos() {
  safeOutputs();
  __real_esp_restart_noos();
}
}

namespace {
const uint32_t PWM_HZ = 20000;       // inaudible ; le pont accepte jusqu'à 100 kHz
const uint8_t PWM_BITS = 10;
const uint8_t CH_IN1 = 0, CH_IN2 = 1;   // même minuterie : les deux découpages partent ensemble
const uint8_t CURRENT_SAMPLES = 8;
const uint32_t STALE_MS = 500;       // plus long qu'un effacement de mémoire flash, qui fige tout le programme
const uint32_t WATCHDOG_S = 30;      // plus long que la connexion la plus lente (recherche de nom 15 s, puis 6 s)
const uint32_t IDLE_PERIOD_MS = 10;

// ---------- Broches ----------
class BoardIo : public PowerIo {
 public:
  void begin() {
    safeOutputs();
    for (int pin : {Board::BRIDGE_NSLEEP, Board::CHARGE_EN1, Board::CHARGE_EN2, Board::BRIDGE_IN1, Board::BRIDGE_IN2}) {
      digitalWrite(pin, LOW);
      pinMode(pin, OUTPUT);
      digitalWrite(pin, LOW);
    }
    // La carte a ses propres rappels sur toutes ces entrées.
    for (int pin : {Board::BRIDGE_N_FAULT, Board::EFUSE_N_FAULT, Board::CHARGE_STAT, Board::ON_USB}) pinMode(pin, INPUT);
    ledcSetup(CH_IN1, PWM_HZ, PWM_BITS);
    ledcSetup(CH_IN2, PWM_HZ, PWM_BITS);
    adc1_config_width(ADC_WIDTH_BIT_12);
    for (adc1_channel_t ch : {CURRENT, VBAT, CELL}) adc1_config_channel_atten(ch, ADC_ATTEN_DB_12);
    // Étalonnage gravé en usine dans l'ESP32 ; 1100 mV seulement s'il manque.
    esp_adc_cal_characterize(ADC_UNIT_1, ADC_ATTEN_DB_12, ADC_WIDTH_BIT_12, 1100, &adc_);
  }

  PowerReadings read() override {
    PowerReadings r;
    // Le vérin est freiné pendant les temps morts : la mesure est vraie à tout
    // moment du découpage. Il suffit d'une moyenne sur plusieurs périodes.
    uint32_t sum = 0;
    int n = awake_ ? CURRENT_SAMPLES : 1;
    for (int i = 0; i < n; i++) sum += adc1_get_raw(CURRENT);
    r.currentMv = esp_adc_cal_raw_to_voltage(sum / n, &adc_);
    r.vbatMv = esp_adc_cal_raw_to_voltage(adc1_get_raw(VBAT), &adc_);
    r.cellMv = esp_adc_cal_raw_to_voltage(adc1_get_raw(CELL), &adc_);
    r.driverFault = digitalRead(Board::BRIDGE_N_FAULT) == LOW;
    r.efuseFault = digitalRead(Board::EFUSE_N_FAULT) == LOW;
    r.onUsb = digitalRead(Board::ON_USB) == HIGH;
    r.charging = digitalRead(Board::CHARGE_STAT) == LOW;
    return r;
  }

  void bridge(const BridgeCommand &c) override {
    if (!c.awake) {
      digitalWrite(Board::BRIDGE_NSLEEP, LOW);
      if (awake_) detach();
      awake_ = false;
      return;
    }
    // Les entrées sont mises en place avant le réveil : le pont se réveille au repos.
    ledcWrite(CH_IN1, level(c.in1));
    ledcWrite(CH_IN2, level(c.in2));
    if (!awake_) {
      ledcAttachPin(Board::BRIDGE_IN1, CH_IN1);
      ledcAttachPin(Board::BRIDGE_IN2, CH_IN2);
      awake_ = true;
    }
    digitalWrite(Board::BRIDGE_NSLEEP, HIGH);
  }

  void charge(bool en1, bool en2) override {
    digitalWrite(Board::CHARGE_EN1, en1);
    digitalWrite(Board::CHARGE_EN2, en2);
  }

 private:
  static const adc1_channel_t CURRENT = ADC1_CHANNEL_0;   // IO36
  static const adc1_channel_t VBAT = ADC1_CHANNEL_3;      // IO39
  static const adc1_channel_t CELL = ADC1_CHANNEL_4;      // IO32
  static_assert(Board::BRIDGE_CURRENT == 36 && Board::VBAT_SENSE == 39 && Board::CELL_SENSE == 32, "voies de mesure a revoir");
  static uint32_t level(uint16_t permille) { return (uint32_t)permille * ((1 << PWM_BITS) - 1) / 1000; }
  void detach() {
    ledcWrite(CH_IN1, 0);
    ledcWrite(CH_IN2, 0);
    for (int pin : {Board::BRIDGE_IN1, Board::BRIDGE_IN2}) {
      ledcDetachPin(pin);
      digitalWrite(pin, LOW);
      pinMode(pin, OUTPUT);
      digitalWrite(pin, LOW);
    }
  }
  esp_adc_cal_characteristics_t adc_ = {};
  bool awake_ = false;
};

BoardIo io;
Power power;
SemaphoreHandle_t lock;
TaskHandle_t loopTask = nullptr;
volatile uint32_t lastTick = 0;      // dernière fois que la tâche a tourné
volatile bool tripped = false;       // la surveillance a coupé les sorties

// Temps de charge déjà compté : survit à un redémarrage du programme (sinon les
// douze heures repartiraient de zéro), pas à une coupure de courant.
RTC_NOINIT_ATTR uint32_t chargedS, chargedCheck;
const uint32_t CHECK = 0x5AC4A26E;

struct Locked {
  Locked() { xSemaphoreTake(lock, portMAX_DELAY); }
  ~Locked() { xSemaphoreGive(lock); }
};

void powerTask(void *) {
  esp_task_wdt_add(nullptr);
  TickType_t wake = xTaskGetTickCount();
  for (;;) {
    bool busy;
    {
      Locked l;
      uint32_t now = millis();
      if (tripped) {
        // Sorties déjà coupées par la surveillance : la logique doit le savoir.
        power.allOff(ActuatorFault::Watchdog, now);
        tripped = false;
        Serial.println("[power] task was late, outputs were cut");
      }
      power.tick(now);
      busy = power.busy();
      chargedS = power.chargedS();
      chargedCheck = chargedS ^ CHECK;
      lastTick = now;
    }
    esp_task_wdt_reset();
    // Jamais de retard à rattraper en rafale après un blocage.
    TickType_t period = pdMS_TO_TICKS(busy ? 1 : IDLE_PERIOD_MS);
    if (xTaskGetTickCount() - wake >= period) wake = xTaskGetTickCount();
    vTaskDelayUntil(&wake, period);
  }
}

// Tourne dans une autre tâche, sur l'autre cœur.
void guard(void *) {
  if (!tripped && millis() - lastTick > STALE_MS) {
    safeOutputs();
    tripped = true;
  }
}
}  // namespace

// ---------- Vu du reste du programme ----------
void PowerV1::begin(const Calibration &cal, const ActuatorConfig &cfg) {
  io.begin();
  lock = xSemaphoreCreateMutex();
  uint32_t already = 0;
  // Allumage, ou réveil par l'USB : c'est un nouveau branchement, le compte repart de zéro.
  esp_reset_reason_t why = esp_reset_reason();
  if (why != ESP_RST_POWERON && why != ESP_RST_DEEPSLEEP && (chargedS ^ CHECK) == chargedCheck) already = chargedS;
  power.begin(io, already);
  power.setCalibration(cal);
  power.configure(cfg);
  esp_task_wdt_init(WATCHDOG_S, true);
  lastTick = millis();
  // Même cœur que la boucle principale, mais prioritaire sur elle.
  if (xTaskCreatePinnedToCore(powerTask, "power", 4096, nullptr, 10, nullptr, 1) != pdPASS) {
    Serial.println("[power] could not start, restarting");
    ESP.restart();
  }
  esp_timer_create_args_t args = {};
  args.callback = guard;
  args.name = "power-guard";
  esp_timer_handle_t timer;
  // Sans surveillance, pas de puissance : mieux vaut redémarrer.
  if (esp_timer_create(&args, &timer) != ESP_OK || esp_timer_start_periodic(timer, 100000) != ESP_OK) ESP.restart();
}

void PowerV1::watchLoop() {
  loopTask = xTaskGetCurrentTaskHandle();
  esp_task_wdt_add(nullptr);
}

void PowerV1::feedLoop() {
  if (loopTask && xTaskGetCurrentTaskHandle() == loopTask) esp_task_wdt_reset();
}

const char *PowerV1::refusal() {
  Locked l;
  return power.refusal();
}

bool PowerV1::start(bool left, bool fromOtherEnd, uint32_t) {
  Locked l;
  fault_ = ActuatorFault::None;
  // Daté ici : l'heure du tour de boucle peut être plus ancienne que la tâche.
  return power.startMove(left ? Side::Left : Side::Right, fromOtherEnd, millis());
}

MoveState PowerV1::poll(uint32_t) {
  Locked l;
  bool ok;
  if (!power.takeFinished(ok)) return MoveState::Running;
  fault_ = power.fault();
  return ok ? MoveState::Arrived : MoveState::Failed;
}

void PowerV1::setStopped(bool stopped, uint32_t) {
  // Avant même d'attendre le verrou. NSLEEP à 0 suffit à couper le vérin.
  if (stopped) safeOutputs();
  Locked l;
  power.setStopped(stopped, millis());
  if (stopped) fault_ = ActuatorFault::Stopped;
}

PowerStatus PowerV1::status() {
  Locked l;
  return power.status();
}
MoveReport PowerV1::report() {
  Locked l;
  return power.report();
}
void PowerV1::setUpdating(bool on) {
  Locked l;
  power.setUpdating(on);
}
const char *PowerV1::calibrate(uint16_t packMv, uint16_t midMv, Calibration &out) {
  Locked l;
  return power.calibrate(packMv, midMv, out);
}
const char *PowerV1::wakeBattery() {
  Locked l;
  return power.wakeBattery();
}
bool PowerV1::configure(const ActuatorConfig &c) {
  Locked l;
  return power.configure(c);
}
ActuatorConfig PowerV1::config() {
  Locked l;
  return power.config();
}

void PowerV1::sleepUntilUsb() {
  setStopped(true, 0);
  // En veille les broches sont relâchées : les rappels de la carte tiennent le
  // pont endormi et la charge bloquée.
  esp_sleep_enable_ext0_wakeup((gpio_num_t)Board::ON_USB, 1);
  Serial.println("[power] batteries too low, sleeping until usb is plugged in");
  Serial.flush();
  esp_deep_sleep_start();
}
#endif
