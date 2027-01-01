// Stream the score separately from the synthesized action sounds.
#pragma once
#include "game.h"

class Sounds {
  struct Track {
    unsigned char *data = nullptr;
    Music stream{};
    float gain = 0;
    void load(const char *file);
    void mix(float target, float dt);
    void close();
  } meadow, battle;
  float danger = 0;
  Sound all[SOUNDS]{};
  float last[SOUNDS]{};
public:
  void open();
  void updateMusic(bool enabled, bool menu, bool fighting, float dt);
  void play(Snd s, float now);
  void close();
};
