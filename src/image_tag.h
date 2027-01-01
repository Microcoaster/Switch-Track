// À quelle carte est destiné un programme ?
//
// Chaque programme porte son étiquette, « MC-BOARD=v1.0r2; » par exemple. Pendant une
// mise à jour à distance, on la cherche au passage. Un programme écrit pour un autre
// brochage est refusé : sur la carte v1.0, il donnerait 8,4 V au vérin et tirerait
// trop de courant d'une prise USB faible.
// Sans Arduino : se teste sur un PC.
#pragma once
#include <stddef.h>
#include <stdint.h>
#include <string.h>

#define MC_IMAGE_TAG(board) "MC-BOARD=" board ";"

// Les seuls caractères que la lecture ci-dessous reconnaît dans un nom de carte. Un nom
// avec un tiret passerait pour un programme sans étiquette, que le kit accepte. board.h
// refuse de compiler avec un nom illisible.
constexpr bool tagChar(char c) { return (c >= 'a' && c <= 'z') || (c >= '0' && c <= '9') || c == '.'; }
constexpr bool tagNameOk(const char *name, int n = 0) {
  return name[n] ? n < 15 && tagChar(name[n]) && tagNameOk(name, n + 1) : n > 0;
}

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
      if (tagChar(c) && length_ < sizeof(board_) - 1) {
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
