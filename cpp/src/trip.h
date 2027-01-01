// The scenes between two worlds: up over the lake and under water, and down through the rock into the fire.
#pragma once
#include "view.h"
#include <functional>

class Trip {
public:
  bool on = false; /** Starts when the last boss of the grass or water is beaten. */ void begin(Game &g, View &v, bool toNewGalaxy = false); /** The rabbit has just reached the new galaxy. */ bool crossed = false; void update(float dt); void skip(); /** Only for tests: where it is. */ int step() const { return int(at) + (arrived ? 100 : 0); }
private:
  /** One shot. k runs from 0 to 1. */
  struct Step { float time; std::string text; std::function<void(float k, float dt)> run; };
  Game *game = nullptr; View *view = nullptr; std::vector<Step> steps; size_t at = 0; float t = 0; bool arrived = false, fresh = true, crossing = false; void cross(); V3 base{0, 0, 0}, lake{0, 0, 0}; float out = 0, shore = 0; void findLake(); void leave(); void arrive(); void finish(); void turn();
};
