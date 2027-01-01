// Mossway Meadow and the land around it: a pine forest, a lake, old ruins and high plains. All generated.
#pragma once
#include "gfx.h"
#include "physics.h"
#include "rig.h"

enum Area { MOSSWAY, PINES, LAKE, RUINS, HEIGHTS, AREAS };
/** WAR is the land of the final battle: one wide field. Grass for everyone. The cat and dog go on to Coral Deep and Ember Hollow, the elephant and giraffe to Pearl Reef and Crimson Crater. */
enum Theme { MEADOWS, CORAL_DEEP, EMBER, PEARL, CRIMSON, WAR, CANOPY, CLOVER, VALLEY, SKYLAND, FROZEN, ICY, DESERT, EQUATOR, PRIMAL, RAINBOW, THEMES }; // CANOPY: the gorilla's Jungle Planet. CLOVER: the rabbit's Clover Moon. VALLEY: the T-Rex's Dino Valley. SKYLAND: the dragon's Dragon Sky.
/** A place with guards. Beating them opens its paw stone. BEETLE stands for the hero's own small enemy, and in the water and fire everyone is that. */
struct Camp { const char *name; V3 pos; Kind guards[3]; };

class World {
public:
  static constexpr float EDGE = 300; static inline float LIQUID = -2.4f; int theme = -1, version = 0; /** wet: all of it is under water. hot: the lakes are lava. */ bool wet = false, hot = false; const char *names[AREAS] = {}; Tint moss, dust, stone;
  std::vector<Wall> walls; struct Blocker { float x, z, r, lo, hi; }; std::vector<Blocker> blockers; std::vector<Camp> camps; std::vector<V3> secrets; V3 mill{-34, 0, 214}; std::vector<V3> lamps; /** A small picture of the whole land from above. */ std::vector<Color> map; static constexpr int MAP = 128;
  void build(Gfx *g, int theme); static const char *nameOf(int theme);
  float height(float x, float z) const; int areaAt(float x, float z) const; /** The light changes slowly from one area to the next. */ Light lightAt(V3 p) const;
  /** How far the camera can sit from a point before a tree hides the view. */
  float clear(V3 from, V3 dir, float dist) const;
private:
  static constexpr int N = 350, TILE = 35; static constexpr float SIZE = 700, CELL = SIZE / N; std::vector<float> grid; Light lights[AREAS];
  static inline bool WIDE = false; static float shape(float x, float z); /** How much of each area is in this place. Together 1. */ static void mix(float x, float z, float out[AREAS]);
};
