#include "updater.h"
#include <HTTPClient.h>
#include <Preferences.h>
#include <Update.h>
#include <esp_ota_ops.h>
#include <esp_timer.h>
#include <mbedtls/sha256.h>
#include "board.h"
#include "image_tag.h"

namespace {
const uint32_t TRIAL_MAX_MS = 90000;    // temps laissé au nouveau programme pour se relier au serveur
const uint32_t TRIAL_STABLE_MS = 10000; // il doit rester relié ce temps-là pour être gardé
const uint32_t STALL_MS = 15000;        // téléchargement abandonné s'il n'avance plus
const uint32_t TOTAL_MS = 180000;       // et de toute façon au bout de 3 minutes
const uint32_t HANG_MS = 30000;         // programme à l'essai : figé s'il ne tourne plus depuis ce temps

// L'étiquette de ce programme, lue par le module qui l'installe (image_tag.h).
__attribute__((used)) const char BOARD_TAG[] = MC_IMAGE_TAG(MC_BOARD_NAME);

volatile uint32_t lastLoop = 0;
volatile bool watching = false;

// Tourne à part de la boucle principale : un nouveau programme qui se fige
// sans planter est renvoyé lui aussi.
void watchTrial(void *) {
  if (watching && millis() - lastLoop > HANG_MS) esp_ota_mark_app_invalid_rollback_and_reboot();
}

// Adresse de l'emplacement mémoire qui a reçu la dernière mise à jour ; 0 s'il n'y en a pas en cours.
uint32_t pendingAddress(bool clear = false) {
  Preferences p;
  p.begin("mc", !clear);
  uint32_t a = clear ? 0 : p.getUInt("upd", 0);
  if (clear) p.remove("upd");
  p.end();
  return a;
}
}  // namespace

// Par défaut, le socle Arduino confirme tout nouveau programme dès son
// démarrage. On lui dit d'attendre : c'est Updater::loop() qui décide.
extern "C" bool verifyRollbackLater() { return true; }

void Updater::begin() {
  uint32_t pending = pendingAddress();
  const esp_partition_t *running = esp_ota_get_running_partition();
  esp_ota_img_states_t state = ESP_OTA_IMG_UNDEFINED;
  esp_ota_get_state_partition(running, &state);
  trial_ = state == ESP_OTA_IMG_PENDING_VERIFY;
  asm volatile("" : : "r"(BOARD_TAG));   // sans cela, l'éditeur de liens retirerait l'étiquette
  Serial.printf("[update] running from 0x%x, state %d, expected 0x%x\n", (unsigned)running->address, (int)state, (unsigned)pending);
  if (trial_) {
    lastLoop = millis();
    watching = true;
    esp_timer_create_args_t args = {};
    args.callback = watchTrial;
    args.name = "trial";
    esp_timer_handle_t timer;
    if (esp_timer_create(&args, &timer) == ESP_OK) esp_timer_start_periodic(timer, 5000000);
  }
  if (!pending) return;
  if (running->address != pending) {
    // On attendait le nouveau programme et c'est l'ancien qui tourne.
    outcome_ = UpdateOutcome::RolledBack;
    pendingAddress(true);
    Serial.println("[update] new program was rejected, back on the previous one");
  } else if (!trial_) {
    outcome_ = UpdateOutcome::Done;
    pendingAddress(true);
  } else {
    Serial.println("[update] new program on trial");
  }
}

void Updater::loop(uint32_t now, bool online) {
  if (!trial_) return;
  lastLoop = millis();
  if (!online) onlineSince_ = 0;
  else if (!onlineSince_) onlineSince_ = now | 1;
  // Comparaison signée : onlineSince_ peut dépasser `now` d'une milliseconde.
  if (onlineSince_ && (int32_t)(now - onlineSince_) >= (int32_t)TRIAL_STABLE_MS) {
    esp_ota_mark_app_valid_cancel_rollback();
    pendingAddress(true);
    trial_ = false;
    watching = false;
    outcome_ = UpdateOutcome::Done;
    Serial.println("[update] new program confirmed");
  } else if (!onlineSince_ && now >= TRIAL_MAX_MS) {  // pas de retour en arrière s'il est relié
    Serial.println("[update] new program never reached the server, going back");
    Serial.flush();
    esp_ota_mark_app_invalid_rollback_and_reboot();
  }
}

UpdateOutcome Updater::takeOutcome() {
  UpdateOutcome o = outcome_;
  outcome_ = UpdateOutcome::None;
  return o;
}

const char *Updater::install(const String &url, const String &sha256, size_t size,
                             std::function<void()> keepAlive, std::function<void(int)> progress) {
  if (trial_) return "busy";  // le programme en place n'est pas encore confirmé
  if (!url.startsWith("http://") || sha256.length() != 64 || !size) return "bad_request";
  const esp_partition_t *target = esp_ota_get_next_update_partition(nullptr);
  if (!target || size > target->size) return "no_space";

  WiFiClient client;
  HTTPClient http;
  // Délais courts : au-delà, le serveur de messages croirait le module disparu.
  http.setConnectTimeout(2500);
  http.setTimeout(2500);
  if (!http.begin(client, url)) return "bad_request";
  int code = http.GET();
  if (code != 200) {
    Serial.printf("[update] download refused (%d)\n", code);
    http.end();
    return "download";
  }
  if ((size_t)http.getSize() != size) {
    http.end();
    return "size";
  }
  if (!Update.begin(size)) {
    http.end();
    return "no_space";
  }

  mbedtls_sha256_context sha;
  mbedtls_sha256_init(&sha);
  mbedtls_sha256_starts_ret(&sha, 0);
  static uint8_t buffer[2048];
  size_t done = 0;
  ImageTag tag;
  int lastStep = -1;
  uint32_t lastData = millis(), started = lastData;
  const char *error = nullptr;
  while (done < size && !error) {
    size_t want = size - done;
    if (want > sizeof(buffer)) want = sizeof(buffer);
    int n = client.available() ? client.read(buffer, want) : 0;
    if (n > 0) {
      lastData = millis();
      if (Update.write(buffer, n) != (size_t)n) error = "flash";
      mbedtls_sha256_update_ret(&sha, buffer, n);
      tag.feed(buffer, n);
      done += n;
      int step = done * 10 / size;
      if (step != lastStep) {
        lastStep = step;
        progress(step * 10);
      }
    } else if (millis() - lastData > STALL_MS || (!client.connected() && !client.available())) {
      error = "download";
    } else if (millis() - started > TOTAL_MS) {
      error = "download";
    } else {
      delay(1);
    }
    keepAlive();
  }
  http.end();

  uint8_t digest[32];
  mbedtls_sha256_finish_ret(&sha, digest);
  mbedtls_sha256_free(&sha);
  if (!error) {
    char hex[65];
    for (int i = 0; i < 32; i++) snprintf(hex + 2 * i, 3, "%02x", digest[i]);
    if (!sha256.equalsIgnoreCase(hex)) error = "checksum";
    else if (!imageFits(tag.board(), Board::HW)) error = "board";
  }
  if (error) {
    Update.abort();
    Serial.printf("[update] abandoned : %s\n", error);
    return error;
  }
  if (!Update.end(true)) {
    Serial.printf("[update] could not finish : %s\n", Update.errorString());
    return "flash";
  }
  Preferences p;
  p.begin("mc", false);
  p.putUInt("upd", target->address);
  p.end();
  Serial.println("[update] installed, restarting");
  return nullptr;
}
