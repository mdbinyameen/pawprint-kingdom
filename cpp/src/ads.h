// A button that offers help now and then. Whoever presses it and watches the whole ad gets a boost for two rounds.
// The ads in here are little made-up games that can be played while waiting. The game draws them itself: nothing comes from the internet and nothing is sent.
// The boost comes after the whole ad, however well the little game goes.
#pragma once
#include "view.h"

class Ads {
public:
  static constexpr float SECONDS = 15; static constexpr int GAMES = 5;
  bool on = false; int kind = 0, which = 0; float t = 0;
  /** tap: pressed just now. key: with a key or a controller, so without a place. */ struct Press { bool tap = false, key = false; Vector2 at{-1, -1}; float move = 0; };
  int score = 0; void begin(int boost); /** The little game from its beginning. */ void start(); void play(float dt, const View &v, const Press &in);
  /** True when the whole ad has been watched. */ bool update(float dt, const View &v, const Press &in) { if (!on) return false; t += dt; play(dt, v, in); if (t < SECONDS) return false; on = false; return true; }
  void close() { on = false; }
  Rectangle closeHome(const View &v) const { const float u = v.unit(); return {GetScreenWidth() - 74 * u, 20 * u, 54 * u, 54 * u}; }
  static Rectangle offerHome(const View &v) { const float u = v.unit(); return {24 * u, 122 * u, 318 * u, 78 * u}; }
  static Rectangle noHome(const View &v) { const Rectangle r = offerHome(v); const float u = v.unit(); return {r.x + r.width - 40 * u, r.y, 40 * u, 40 * u}; }
  /** The button in the game. */ static void offer(const Game &g, const View &v);
  void draw(const Game &g, const View &v) const; /** What a careful player would press now, for the tests. */ Press careful(const View &v) const;
private:
  struct Thing { float x, y, v; int look; float r = 0, gone = 0; }; std::vector<Thing> things; float x = 0, y = 0, v = 0, clock = 0, flash = 0, rival[2] = {}; int hops = 0; std::string note; float v_speed() const { return std::min(1.f, v / 300); }
};
