// Animals made of simple shapes on joints, and how each one moves.
#pragma once
#include "gfx.h"
#include <vector>

/** Everyone from the first version of the game, plus the magpie and the goat of the first meadow. From BEE on they are drawn from the designs in animals.bin. */
enum Kind { BEETLE, MAGPIE, GOAT, LADYBUG, SNAKE, BOAR, BEE, GRASSHOPPER, CORAL, CRAB, JELLY, STARFISH, LAVABALL, SALAMANDER, SCORPION, FIREANT, WOLF, BEAR, DRAGONFLY, HAWK, BAT, OWL, GOLEM, RAM, RHINO, TORTOISE, CLOWNFISH, PUFFER, SWORDFISH, ANGLER, SHARK, CROC, ORCA, SERPENT, SEAWEED, KRAKEN, KINGCRAB, JELLYQUEEN, BIGLAVA, ARMADILLO, CINDERCRAB, LAVASNAIL, DRAGON, LION, PHOENIX, DINO, TREEFROG, PARROT, ANTEATER, JAGUAR, HARPY, COBRA, CATERPILLAR, MOLE, WEASEL, HEDGEHOG, COMPY, RAPTOR, PTERO, WISP, GARGOYLE, CRYSTALBUG, TRIKE, TRIKEMOM, RIVAL, GRIFFIN, HYDRA, SHADOW,
  /* The new galaxy: first the small ones, then the bosses. */ SNOWBALL, ICESEAL, GECKO, KANGAROO, TRILOBITE, DIMETRODON, WOOLRHINO, CLOUDLAMB, BUTTERFLY, LEMMING, FROSTFISH, ICEMOTH, MEERKAT, CACTUS, DUSTDEVIL, CAMEL, VULTURE, SANDWORM, DODO, SABER, MAMMOTH, JACKALOPE, PEGASUS, STORMUNICORN, KINDS };
/** The first kind that is drawn from a figure. */
constexpr int FILMED = BEE;
inline bool isBoss(Kind k) { return k == SNAKE || k == BOAR || (k >= WOLF && k <= DINO) || k >= LEMMING || (k >= JAGUAR && k <= SHADOW && k != CATERPILLAR && !(k >= COMPY && k <= CRYSTALBUG)); }
/** How high above the ground it always flies. */
inline float hover(Kind k) { return k == BEE ? .9f : k == DRAGONFLY || k == BAT ? 1.1f : k == HAWK || k == OWL || k == PHOENIX || k == HARPY || k == PARROT || k == PTERO || k == GARGOYLE ? .8f : k == WISP || k == FROSTFISH ? .5f : k == BUTTERFLY ? 1 : k == ICEMOTH || k == VULTURE || k == PEGASUS ? .8f : k == DUSTDEVIL ? .2f : 0; }

struct Rig {
  struct Joint { int parent; V3 pos, rot, size; };
  struct Part { int joint; Shape shape; Xf local; Tint tint; float glow, gloss; };
  std::vector<Joint> rest, now; std::vector<Part> parts;
  /** The sculpted body. bend: joints held differently while the skin is wrapped around them, such as arms held away from the chest. */
  Sculpt skin; std::vector<std::pair<int, V3>> bend; float fine = .034f; void wrap(); mutable int mesh = -1; mutable SkinMesh made; std::vector<Xf> back;
  /** Eyes that sit in the head: a wet eyeball, iris, pupil and light, with a lid in the colour of the fur. round: a round pupil instead of a slit. */
  void gaze(int j, float x, float y, float z, float r, Tint iris, Tint lid, bool round = true, float out = .35f);
  /** The big shiny dark eyes from the first version of the game. */
  void bright(int j, float x, float y, float z, float r, float out = .12f, Tint look = Tint(0x10161d));
  Rig() { rest.push_back({-1, {0, 0, 0}, {0, 0, 0}, {1, 1, 1}}); }
  int joint(int parent, float x, float y, float z, V3 rot = {0, 0, 0}) { rest.push_back({parent, {x, y, z}, rot, {1, 1, 1}}); return int(rest.size()) - 1; }
  void add(int j, Shape s, V3 size, Tint c, V3 p, V3 rot = {0, 0, 0}, float glow = 0, float gloss = .12f) { parts.push_back({j, s, sized(euler(rot, p), size), c, glow, gloss}); }
  void box(int j, float w, float h, float d, Tint c, float x = 0, float y = 0, float z = 0, V3 rot = {0, 0, 0}) { add(j, BOX, {w, h, d}, c, {x, y, z}, rot); }
  void ball(int j, float r, Tint c, float x = 0, float y = 0, float z = 0, V3 s = {1, 1, 1}) { add(j, BALL, s * r, c, {x, y, z}); }
  void cone(int j, float r, float h, Tint c, float x, float y, float z, V3 rot = {0, 0, 0}, Shape s = CONE) { add(j, s, {r, h, r}, c, {x, y, z}, rot); }
  void eyes(int j, float x, float y, float z, float r, Tint c = Tint(0x18222a));
  void reset() { now = rest; }
  Joint &operator[](int j) { return now[j]; }
  /** Moves smoothly from the pose shown last time to the new one, so no move ever starts or ends with a jump. */
  void ease(std::vector<Joint> &shown, float k);
  void draw(Gfx &g, const Xf &root, float white = 0, float glow = 0) const; /** Sends the body to the graphics chip, so the first time it is seen does not make the picture wait. */ void load(Gfx &g) const { if (!made.v.empty()) { mesh = g.addSkin(made); made = {}; } }
};

// Shared pieces for building animals.
void hand(Rig &r, int j, float y, float w, Tint fur, Tint dark, Tint pad, float side);
void foot(Rig &r, int j, float y, float w, Tint c, Tint toe);
void feather(Rig &r, int j, V3 at, float way, float len, float wide, Tint c, Tint tip);


/** What the hero is doing with its body. HIT_R and HIT_L are the first normal attack, right and left. WAVE is the second one, SIGN the signature move. The cat has claws, purr and vine whip, the dog bite, growl and fang rush. */
enum Move { NONE, HIT_R, HIT_L, WAVE, SIGN, ROLL };
/** How much ground two steps cover at this speed. The feet use the same number, so they never slide. */
inline float strideOf(float speed) { return mixf(1.75f, 3.6f, smooth(1.5f, 8, speed)); }
struct HeroBody {
  Rig rig; int kind; bool dog; int neck[3] = {}, atlas = 0, trunk[5] = {}, body, chest, head, arm[2], fore[2], wrist[2], finger[2][4][2], leg[2], shin[2], ankle[2], toe[2], ear[2], tail[5], sprout, eye, brow, mouth; int element = 0; /** which: 0 cat, 1 dog, 2 elephant, 3 giraffe, 4 gorilla, 5 rabbit, 6 T-Rex, 7 dragon, 8 penguin, 9 desert fox, 10 triceratops, 11 unicorn. form: 0 grass, 1 water, 2 fire; for the gorilla 0 mom, 1 black, 2 rainbow; for the T-Rex and the dragon the age. */ explicit HeroBody(int which = 0, bool pink = false, int form = 0);
  float rise = 0; /** How fast it moves up or down, for the jump. */ private: void catMove(float t, Move m, float k); void dogMove(float t, Move m, float k); void elephantMove(float t, Move m, float k); void giraffeMove(float t, Move m, float k); void gorillaMove(float t, Move m, float k); void rabbitMove(float t, Move m, float k); void trexMove(float t, Move m, float k); void dragonMove(float t, Move m, float k); void buildGorilla(bool baby, int look); void buildTrex(bool pink, int age); void buildDragon(bool pink, int age); void buildPenguin(bool pink, int star); void buildFox(bool pink, int half); void buildTricera(bool pink, int age); /** look: 0 to 2 the ages, 3 the pink baby, 4 the purple one. */ void buildUnicorn(int look); /** Arms with hands and legs with feet for the heroes of the new galaxy. */ enum Tips { SOFT, CLAWS, HOOVES }; void limbs(float shoulder, float high, float thickArm, float thickLeg, Tint fur, Tint dark, Tips tips, Tint claw); void bowTie(V3 at); void penguinMove(float t, Move m, float k); void foxMove(float t, Move m, float k); void triceraMove(float t, Move m, float k); void unicornMove(float t, Move m, float k); /** The dragon's wings: shoulder and elbow. */ int wing[2][2] = {};
  void stride(float walk, float run, float lean); /** Bends hip and knee so the ankle is at this place, measured from the ground under the hero. */ void reach(int side, V3 at, float pitch); void plant(); void grip(int side, float curl, float spread, float bend = 0); void swing(float t);
  struct Spring { V3 at{0, 0, 0}, v{0, 0, 0}; } springs[13]; float last = -1; public:
  /** walk: grows with every step taken. lean: into a turn. mood: 0 calm, 1 fierce. k: how far the move is, 0 to 1. */
  void pose(float t, float walk, float speed, float lean, float mood, bool air, bool swim, Move m, float k);
};
struct Creature {
  Rig rig; float walk = 0; /** For long bodies: how high the ground is under every piece. */ std::vector<float> under; static constexpr float PIECE = .56f;
  int body = 0, chest = 0, neck[3] = {}, head = 0, jaw = 0, eye = 0, leg[6] = {}, low[6] = {}, foot[6] = {}, tail[4] = {}, ear[2] = {}, wing[2][3] = {}, fan[2][2] = {}, claw[2] = {}, cap = 0; std::vector<int> piece; float upper = .3f, lower = .3f, sole = .08f, high = .6f; V3 hip[6];
  void build(Kind k); /** wind: getting ready, 0 to 1. dash: in the middle of its attack. */
  void pose(Kind k, float t, float moving, float wind, bool dash, float up = 1); // up: for birds, 1 flying, 0 standing
private: void reach(int i, V3 at, float pitch, float knee); void trot(float ph, float run, float bound, float lift); void fly(float t, float moving, float wind, bool dash, float up); struct Beast; void beast(const Beast &b); void wings(Tint arm, Tint long1, Tint long2, Tint cover, Tint tip, float span);
};
