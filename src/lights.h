// Ce que montrent les voyants. Seulement la décision : les broches sont
// écrites par lights.cpp. Sans Arduino : se teste sur un PC.
#pragma once
#include <stdint.h>
#include "switch_track.h"

struct LightsInput {
  uint32_t now = 0;
  uint32_t heldMs = 0;          // appui en cours sur le bouton principal
  bool online = false, setup = false;
  bool stopped = false, moving = false, train = false;
  Position position = Position::Unknown, target = Position::Unknown;
  bool fault = false;           // défaut à regarder : vérin, accus ou charge
  bool batteryLow = false;
};

struct Lights {
  bool link = false, train = false, err = false, left = false, right = false;
};

inline Lights lightsFor(const LightsInput &i) {
  Lights l;
  // Pendant un appui long, le voyant dit quand relâcher : éteint de 2 à 5 s
  // (réarmement ou voie libre), scintille de 5 à 10 s (mise en route), puis tout s'efface.
  if (i.heldMs > 5000) l.link = (i.now / 60) % 2;
  else if (i.heldMs > 2000) l.link = false;
  else if (i.online) l.link = true;
  else l.link = i.setup ? (i.now / 800) % 2 : (i.now / 150) % 2;

  l.train = i.train;
  // Rouge : fixe = défaut ; un éclair toutes les 2 s = accus faibles.
  l.err = i.fault || (i.batteryLow && i.now % 2000 < 100);

  bool blink = (i.now / 150) % 2;
  if (i.stopped) {   // arrêt d'urgence : les deux voyants clignotent ensemble
    l.left = l.right = blink;
  } else {
    l.left = i.moving ? (i.target == Position::Left && blink) : i.position == Position::Left;
    l.right = i.moving ? (i.target == Position::Right && blink) : i.position == Position::Right;
  }
  return l;
}

// Sur la carte v1.0, deux LED tête-bêche partagent une broche : à 0 l'une s'allume, à 1
// l'autre, en haute impédance aucune. Pour les deux à la fois, la broche alterne
// trop vite pour l'œil.
enum class PairDrive : uint8_t { Off, Low, High, Both };
inline PairDrive pairDrive(bool lowLed, bool highLed) {
  return lowLed ? (highLed ? PairDrive::Both : PairDrive::Low) : highLed ? PairDrive::High : PairDrive::Off;
}

// Prépare les broches (éteintes), puis les écrit.
void lightsBegin();
void lightsShow(const Lights &l);
