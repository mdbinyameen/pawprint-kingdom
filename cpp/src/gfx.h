// Draws everything: thousands of small shapes in a few calls, sun shadows, glow and see-through effects.
#pragma once
#include "core.h"
#include "skin.h"
#include <vector>

enum Shape { BOX, BALL, ROCK, CONE, SPIKE, TUBE, BEAD, SHAPES }; // BEAD: a simple ball for tiny things, without a shadow
enum FxShape { QUAD, ARC, WALL, DISC, LANE, FXSHAPES };
enum FxLook { SOFT, SLASH, SHOCK, FUNNEL, PILLAR, RING, STRIP };

struct Inst { float m[12]; float r, g, b, glow; float gloss, sway, white, fur; };
Inst makeInst(const Xf &t, Tint c, float glow = 0, float gloss = .15f, float sway = 0, float white = 0, float fur = 0);
struct FxInst { float m[12]; float r, g, b, alpha; float look, k, a, c; };

struct Light { V3 sunDir; Tint sun, sky, ground, fog, top, mid, low; float fogDensity, exposure, dark, clouds = 1; /** Under water: moving lines of sunlight. */ float wet = 0; Tint blade{.17f, .25f, .05f}, tip{.46f, .34f, .11f}; };

class Gfx {
public:
  void open(int shadowSize); void close(); void resize(int w, int h, float sharp);
  // What to draw this frame.
  void put(Shape s, const Inst &i) { moving[s].push_back(i); }
  void fx(FxShape s, FxLook look, const Xf &t, Tint c, float alpha, float k, bool bright = false, float power = 1);
  void puff(V3 p, float size, Tint c, float alpha, bool bright);
  /** Sculpted bodies: sent once, then drawn with a transform for every joint. */
  int addSkin(const SkinMesh &m); void skin(int id, const std::vector<Xf> &bones, float white, float glow);
  // Things that never move are sent once.
  void still(Shape s, const std::vector<Inst> &list); void addGround(V3 centre, const std::vector<float> &v, const std::vector<unsigned short> &idx); void addGrass(V3 centre, const std::vector<float> &blades); void setWater(float y, Tint deep, bool lava = false); /** Takes the whole land away, so another one can be built. */ void clearLand();
  void render(const Camera3D &cam, const Light &l, float time, V3 focus, V3 feet, bool shadows, bool bloom);
  int shapesDrawn = 0;
private:
  struct Buf { unsigned vao = 0, vbo = 0, ibo = 0, inst = 0; int count = 0, room = 0, n = 0; };
  struct Patch { V3 c; Buf b; };
  Buf shape[SHAPES], fxs[FXSHAPES][2], blade; std::vector<Patch> ground, fixed[SHAPES]; std::vector<Patch> grass; std::vector<Inst> moving[SHAPES]; std::vector<FxInst> fxList[FXSHAPES][2];
  unsigned lit = 0, dirt = 0, blades = 0, depth = 0, skyP = 0, waterP = 0, fxP = 0, shadowFbo = 0, shadowTex = 0; int shadowSize = 0; Shader finish{}, blur{}, bright{}; RenderTexture2D sceneT{}, bloomT[2]{}; float waterY = -99; bool lava = false; Tint waterC; Buf waterB, skyB; int W = 0, H = 0;
  struct SkinDraw { int id; std::vector<float> bones; V3 at; float white, glow; }; std::vector<Buf> skins; std::vector<SkinDraw> skinList; unsigned skinP = 0, skinDepth = 0;
  void bindInstances(Buf &b, int floats); void upload(Buf &b, const void *data, int n, int stride); void drawBuf(const Buf &b, int n); void common(unsigned prog, const Matrix &vp, const Light &l, const Camera3D &cam, float time, V3 feet, const Matrix &lvp);
};
