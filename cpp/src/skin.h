// Sculpts one smooth body out of soft shapes, like clay. The shapes melt into each other, so there are no seams, and the skin bends at the joints.
#pragma once
#include "core.h"
#include <vector>

/** The clean, softly shining surface of bodies. Above .6 it is hard and shiny, like shells and noses. */
constexpr float SMOOTH = .3f;
struct Lump {
  enum Mode { ADD, CARVE, PAINT } mode; int joint, layer; Xf local; V3 r, a, b; float ra, rb; bool limb; float k; Tint c; float gloss, corner = 0; // corner: above 0 for a block with round corners
};
struct SkinVertex { V3 p, n; float col[4]; float joint[4], weight[4]; float gloss; }; // col: colour, then how open to the sky this spot is
struct SkinMesh { std::vector<SkinVertex> v; std::vector<unsigned short> i; };

Xf inverse(const Xf &t);

/** Finished bodies in a file, so a browser does not have to sculpt them. They are kept in the order in which they are made, and each one carries a stamp of its shapes: after a change that body is simply sculpted again. */
class Sculpt;
namespace skins {
  void record(); bool recording(); bool save(const char *file); bool open(const char *file);
  /** The next finished body if it fits these shapes. */ bool take(const Sculpt &s, const std::vector<Xf> &bind, float fine, SkinMesh &to); void keep(const Sculpt &s, const std::vector<Xf> &bind, float fine, const SkinMesh &m);
}

class Sculpt {
public:
  std::vector<Lump> lumps;
  /** Shapes in different layers do not melt together: 0 for the body, 1 and up for clothes, horns and shells. */
  int layer = 0; float gloss = SMOOTH;
  void on(int newLayer, float newGloss) { layer = newLayer; gloss = newGloss; }
  void blob(int j, V3 centre, V3 radius, Tint c, V3 rot = {0, 0, 0}, float melt = .1f);
  /** A block with round corners. half: half its size. */
  void chunk(int j, V3 centre, V3 half, float corner, Tint c, V3 rot = {0, 0, 0}, float melt = .08f);
  void limb(int j, V3 from, V3 to, float thickFrom, float thickTo, Tint c, float melt = .07f);
  void carve(int j, V3 centre, V3 radius, V3 rot = {0, 0, 0}, float melt = .04f);
  /** Colours the skin without changing its shape. */
  void paint(int j, V3 centre, V3 radius, Tint c, V3 rot = {0, 0, 0}, float soft = .05f);
  /** bind: where every joint is while the skin is wrapped around it. body: how fine the skin of the body is. */
  SkinMesh build(const std::vector<Xf> &bind, const std::vector<int> &parent, float body) const;
};
