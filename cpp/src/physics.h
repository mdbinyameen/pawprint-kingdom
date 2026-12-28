// A small rigid-body simulation for things that roll, bounce, float and get knocked about. Balls and cubes only.
#pragma once
#include "core.h"
#include <functional>
#include <vector>

struct Wall { float x, z, r; };
struct Ground { std::function<float(float, float)> height; float gravity = 26, liquid = -99; const std::vector<Wall> *walls = nullptr; float edge = 158; };
struct Body {
  V3 pos, vel{0, 0, 0}, spin{0, 0, 0}; Quaternion turn{0, 0, 0, 1}; V3 old{0, 0, 0}; Quaternion oldTurn{0, 0, 0, 0}; // old: one step ago, to draw smoothly between steps
  float r = .5f, mass = 1, bounce = .35f, grip = .6f, life = 1e9f, still = 0; bool cube = false;
  int look = 0; float hitWait = 0, size = 1; bool gone = false;
  float inertia() const { return (cube ? .667f : .4f) * mass * r * r; }
  float wide() const { return cube ? r * 1.25f : r; }
  bool asleep() const { return still > .6f; }
};
class Physics {
public:
  std::vector<Body> all;
  float between() const { return left * 60; }
  void push(Body &b, V3 force);
  /** Throws everything near a point away from it. */
  void blast(V3 from, float reach, float force, float up = .6f);
  void update(float dt, const Ground &g);
private:
  float left = 0;
  void step(const Ground &g);
  void touch(Body &b, float h, const Ground &g);
};
