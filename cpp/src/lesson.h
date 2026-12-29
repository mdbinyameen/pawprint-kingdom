// The tutorial: one small step at a time, in the real game, with a button to skip it. Nothing attacks until it is over.
#pragma once
#include "view.h"

class Lesson {
public:
  enum Step { WALK, LOOK, JUMP, SIGNATURE, HIDDEN, STEPS };
  bool on = false; Step step = WALK; void begin(Game &g); /** Also ends it when skipped. */ void end(Game &g); void update(Game &g, const View &v, float dt); void draw(const Game &g, const View &v, bool touch) const; Rectangle skipHome() const;
private:
  float t = 0, done = -1, sum = 0, yaw = 0, pitch = 0; bool used = false; int kills = 0; V3 at{0, 0, 0};
};
