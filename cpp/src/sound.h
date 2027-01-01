// Every sound is made from numbers when the game starts, so there are no sound files.
#pragma once
#include "game.h"
class Sounds { Sound all[SOUNDS]{}; float last[SOUNDS]{}; public: void open(); void play(Snd s, float now); void close(); };
