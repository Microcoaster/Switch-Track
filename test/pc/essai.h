// Petit outil d'essai : ESSAI("ce qui doit se passer") { ... CHECK(...); }
#pragma once
#include <cstdio>
#include <functional>
#include <vector>

struct Essai { const char *name; std::function<void()> run; };
inline std::vector<Essai> &essais() { static std::vector<Essai> v; return v; }
inline int &echecs() { static int n = 0; return n; }
inline int &verifications() { static int n = 0; return n; }
struct Ajout { Ajout(const char *n, std::function<void()> f) { essais().push_back({n, f}); } };

#define JOINDRE2(a, b) a##b
#define JOINDRE(a, b) JOINDRE2(a, b)
#define ESSAI(nom) \
  static void JOINDRE(essai, __LINE__)(); \
  static Ajout JOINDRE(ajout, __LINE__)(nom, JOINDRE(essai, __LINE__)); \
  static void JOINDRE(essai, __LINE__)()

#define CHECK(cond) \
  do { verifications()++; if (!(cond)) { echecs()++; printf("- ligne %d : %s\n", __LINE__, #cond); } } while (0)
// Compare deux textes et montre les deux en cas d'écart.
#define CHECK_TEXTE(a, b) \
  do { std::string x = (a), y = (b); verifications()++; \
    if (x != y) { echecs()++; printf("- ligne %d : %s vaut \"%s\", attendu \"%s\"\n", __LINE__, #a, x.c_str(), y.c_str()); } } while (0)

int main() {
  int bad = 0;
  for (auto &e : essais()) {
    int before = echecs();
    e.run();
    bool ok = echecs() == before;
    if (!ok) bad++;
    printf("%s %s\n", ok ? "ok   " : "ECHEC", e.name);
    fflush(stdout);
  }
  printf("%d essais, %d verifications, %d essais en echec\n", (int)essais().size(), verifications(), bad);
  return bad ? 1 : 0;
}
