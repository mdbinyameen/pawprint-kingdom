// Stream the score separately from the synthesized action sounds.
#pragma once
#include "game.h"
class Sounds { unsigned char *musicData = nullptr; Music score{}; bool playing = false; Sound all[SOUNDS]{}; float last[SOUNDS]{}; public: void open(); void updateMusic(bool enabled, bool menu); void play(Snd s, float now); void close(); };
