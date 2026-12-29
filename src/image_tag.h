// À quelle carte est destiné un programme ?
//
// Chaque programme porte son étiquette, « MC-BOARD=v1.0; » par exemple. Pendant une
// mise à jour à distance, on la cherche au passage : un banc plus ancien ne connaît
// qu'un seul programme, celui du kit, et le proposerait aussi à une carte v1.0.
// Sans Arduino : se teste sur un PC.
#pragma once
#include <stddef.h>
#include <stdint.h>
#include <string.h>

#define MC_IMAGE_TAG(board) "MC-BOARD=" board ";"

// Lit le programme morceau par morceau, coupures comprises.
class ImageTag {
 public:
  void feed(const uint8_t *data, size_t n) {
    static const char MARK[] = "MC-BOARD=";
    for (size_t i = 0; i < n && !found_; i++) {
      char c = (char)data[i];
      if (matched_ < sizeof(MARK) - 1) {
        matched_ = c == MARK[matched_] ? matched_ + 1 : c == MARK[0] ? 1 : 0;
        continue;
      }
      bool plain = (c >= 'a' && c <= 'z') || (c >= '0' && c <= '9') || c == '.';
      if (plain && length_ < sizeof(board_) - 1) {
        board_[length_++] = c;
        continue;
      }
      board_[length_] = 0;
      if (c == ';' && length_) {
        found_ = true;
      } else {   // la marque seule, sans nom : ce fichier-ci la contient aussi
        length_ = 0;
        matched_ = c == MARK[0] ? 1 : 0;
      }
    }
  }
  const char *board() const { return found_ ? board_ : ""; }

 private:
  size_t matched_ = 0, length_ = 0;
  char board_[16] = {};
  bool found_ = false;
};

// Ce programme peut-il aller sur cette carte ? Les programmes du kit d'avant la
// carte v1.0 n'ont pas d'étiquette : le kit les accepte encore, la carte non.
inline bool imageFits(const char *found, const char *mine) {
  return *found ? !strcmp(found, mine) : !strcmp(mine, "devkit");
}
