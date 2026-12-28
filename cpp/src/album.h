// Everyone there is to find: the shapes, colours and movements of every animal, read from assets/animals.bin (made by tools/export-animals.js).
#pragma once
#include "gfx.h"
#include <string>
#include <vector>

struct Figure {
  enum Kind { HERO, PAL, EGG, MINION, BOSS, FRUIT, FIGURES };
  struct Joint { int parent, role; V3 p, s; Quaternion q; std::vector<V3> ps, ss; std::vector<Quaternion> qs; };
  struct Part { int joint; Shape shape; Tint tint; float glow, gloss; Xf at; V3 size; V3 mid; };
  /** A straight leg or arm of the first version, now with a knee or elbow, and toes or fingers. */
  struct Limb { int joint; bool arm; V3 top, size, end, foot; Tint upper, lower, paw; float side; std::vector<Part> extra; };
  std::string id, name, where, animal; int kind = 0, galaxy = 1; std::vector<Joint> joints; std::vector<Part> parts; std::vector<Limb> limbs; V3 lo{0, 0, 0}, hi{0, 0, 0};
  /** t: seconds. It walks, gets ready, attacks and starts again. hidden: only a dark outline. */
  struct Past { std::vector<Xf> w; std::vector<float> swing, rate; }; /** past, k: glides from the pose drawn last time to this one. */ void draw(Gfx &g, const Xf &root, float t, bool hidden, float flash = 0, float shine = 0, Past *past = nullptr, float k = 1) const;
  void refine(); bool still() const { return kind == EGG || kind == FRUIT; }
  static constexpr int FRAMES = 72; static constexpr float SECONDS = 3;
private:
  void pose(float t, std::vector<Xf> &w, std::vector<float> *swing, std::vector<float> *rate) const;
};
/** Empty when the file is missing or broken. */
std::vector<Figure> loadFigures(const std::string &file);
