// The game itself: the hero, the enemies, the boss and every attack. It does not draw, so it can also be played by the computer for testing.
#pragma once
#include "core.h"
#include "physics.h"
#include "rig.h"
#include "rules.h"
#include "world.h"
#include <string>
#include <vector>

struct Input { float x = 0, z = 0; bool jump = false, attack = false, wave = false, big = false, roll = false; };
enum Snd { S_SWISH, S_HIT, S_BIGHIT, S_PURR, S_WHIP, S_BOOM, S_JUMP, S_SPLASH, S_OUCH, S_BERRY, S_WIND, S_ROAR, S_SPIT, S_STORM, S_WIN, S_LOSE, S_WOOD, SOUNDS };
/** Every animal has its own signature attack. */
enum Act { A_ROLL, A_LEAP, A_FEATHERS, A_HORNS, A_BOMBS, A_BOSS, A_BOAR, A_DEEP };
/** What an animal does when it sees a swing coming. */
struct KindInfo { const char *name, *sign; Act act; bool nimble; float keep, range, speed, windup, reload, dash, dashT, r, h; Tint tint; };
extern const KindInfo KIND[KINDS];

struct Enemy {
  enum State { ROAM, WIND, ACT, REST } state = ROAM; Kind kind; V3 pos, vel{0, 0, 0}, knock{0, 0, 0}; float yaw = 0, hp, maxHp, dmg, t = 0, wind = 0, reload = 1, clock = 0, side = 1, white = 0, dashLeft = 0, moving = 0, up = 1, upWant = 1, bank = 0, hurtWait = 0, stun = 0, sink = 0, hop = 0, sore = 0, walk = 0, sq = 0, sqV = 0; int id = 0; V3 aim{0, 0, 0}; int combo = 0, pattern = 0, shots = 0; bool touched = false, angry = false, gone = false;
  float dodge = 0, guard = 0, alert = 0; bool alpha = false; float way = 0, swell = 0, leaving = 0; /* over 0: a boss has come, so it runs away */ V3 from{0, 0, 0}; int camp = -1; int foe = -1; float foeFor = 0; // alert: how long until it can dodge or block again. camp: the camp it guards
  bool boss() const { return isBoss(kind); } float r() const { return KIND[kind].r * (alpha ? 1.25f : 1); } float lift() const { return (kind == MAGPIE ? up * 1.7f : hover(kind)) + hop - sink * (boss() ? 5.5f : 2.2f); } bool hidden() const { return sink > .6f || hop > 4.5f; }
};
constexpr int BANANA = 5; // The look of the gorilla's own shot.
struct Shot { V3 pos, vel; float r, dmg, life, gravity; int look; bool mine; Tint tint; bool gone = false; };
/** A marked spot on the ground that something is about to come out of. */
struct Spot { V3 pos; float r, t, time, dmg; int look; Tint tint; };
struct Ring { V3 pos; float r, speed, max, dmg; Tint tint; bool hit = false; };
struct Spike { V3 pos, lean; float t, life, h, w; Tint tint; int look; };
struct Slash { V3 pos, turn; float size, t, life; Tint tint; bool follow, flip; int by = 0; }; // by: which hero swings, in the final battle
struct Berry { V3 pos, vel; float t; };
/** Something to find in the world. Some are guarded by a camp of enemies. */
struct PawStone { V3 pos; int camp; bool found = false, open = true; float t = 0; };
struct CampState { int left = 0; bool awake = false, beaten = false; };
struct Bit { V3 pos, vel; float life, max, size, spin, gravity; Tint tint; int look; bool bright; }; // look: 0 puff, 1 leaf, 2 spark, 3 chip, 4 feather
struct Note { V3 pos; std::string text; float t; Color color; float size; };

/** The hero that acts: where it is and what it is doing. */
struct Hero { V3 pos{0, 0, 0}, vel{0, 0, 0}, push{0, 0, 0}; float yaw = 0, hp = 1, safe = 0, calm = 0, speed = 0, air = 0; bool ground = true, swim = false; Move move = NONE; float walk = 0, lean = 0, sq = 0, sqV = 0; float t = 0, time = 1; int done = 0; bool left = false; float wait = 0, wave = 0, big = 0, roll = 0; Move next = NONE; float nextFor = 0; /* a press that waits for its turn */ float burn = 0, burnSafe = 0; V3 target{0, 0, 0}; int id = 0; float down = 0; /* the final battle: which of the thirteen, and how long it still lies on the ground */ };
/** Another hero in the final battle. */
struct Fighter { Hero hero; rules::Animal who = rules::CAT; int stage = 0; rules::HeroInfo mine = rules::HEROES[0]; Tint leaf; };
/** The final battle. */
struct War { static constexpr int WAVES = 7; bool on = false, over = false, done = false, cleared = false; int wave = 0; float wait = 0, cheer = 0, stone = 5, rally = 16, flash = 0; /** Light from the sky when all heroes strike together. */ struct Bolt { V3 pos; float t; int look; }; std::vector<Bolt> bolts; rules::Animal who = rules::CAT; std::vector<Kind> line; const char *name() const; static V3 gate(int element) { return {(element - 1) * 44.f, 0, -66}; } };

class Game {
public:
  World world; Physics props; std::vector<Enemy> enemies; std::vector<Shot> shots; std::vector<Spot> spots; std::vector<Ring> rings; std::vector<Spike> spikes; std::vector<Slash> slashes; std::vector<Berry> berries; std::vector<Bit> bits; std::vector<Note> notes; std::vector<Snd> sounds; std::vector<PawStone> stones; std::vector<CampState> camps;
  rules::Animal who = rules::CAT; const rules::HeroInfo &me() const { return mine; } Tint aura() const { return stage ? LEAF : who == rules::DOG ? Tint(0xffb03a) : who == rules::ELEPHANT ? Tint(0xd9a566) : who == rules::GIRAFFE ? Tint(0xffd84a) : who == rules::GORILLA ? (lucky ? Tint(0xc88aff) : Tint(0xffe04a)) : LEAF; } /** The hero's own small enemy here, and the boss of this part. The same as in the first version of the game. */ Kind bug() const; Kind chief() const; /** A small enemy of this place. i: 0 to 4. */ Kind dweller(int i) const;
  /** 0 grass, 1 water, 2 fire. Every hero keeps its own stage and level. */
  int stage = 0, phase = 0, stages[rules::ANIMALS] = {}, levels[rules::ANIMALS] = {}, phases[rules::ANIMALS] = {}; /** The last hero that can be picked. The others stay locked until the one before has saved all its worlds. */ int unlocked = 0; const rules::Stage &now() const { return rules::stageOf(who, stage); } /** In the last world of this hero. */ bool lastWorld() const { return stage >= rules::worldsOf(who) - 1; } /** Every world has two or three parts, each with its own boss. */ const rules::Phase &part() const { return now().parts[phase]; } bool lastPart() const { return phase == now().count - 1; } /** How far through the whole game this is. Everything gets harder with it. */ int climb() const { return war.on ? 900 : rules::climbed(who, stage, level); } std::string title() const { static const char *const AGE[3] = {"Mom ", "Middle-aged ", "Great "}; const int age = war.on ? 2 : phase; return who == rules::GORILLA ? std::string(AGE[age]) + (lucky && age ? "rainbow gorilla" : "gorilla") : std::string(me().name) + " of " + now().name; }
  /** The gorilla's egg. You are the mom and look for it. The baby rides on her head, and after the first boss you are the baby, grown up. nest: where it lies, coming: its colour, egg: what has hatched in this age, lucky: you are the rainbow gorilla, games: how many games since the last rainbow. */
  struct Nest { V3 pos; bool on = false; } nest; int egg = 0, coming = 0, games = rules::RAINBOW_EVERY; bool lucky = false; float waved = 0; V3 mom{0, 0, 0}; bool hunting() const { return who == rules::GORILLA && !war.on && phase != 1 && !egg && !bossDone; } bool friendHere() const { return who != rules::GORILLA || war.on || (egg && phase != 1); } /** Which body the gorilla has: 0 mom, 1 black, 2 rainbow. */ int look() const { return who != rules::GORILLA ? 0 : !war.on && phase == 0 ? 0 : lucky ? 2 : 1; } void layEgg(); void hatch(); void grow(); Input toEgg() const;
  int theme() const { return war.on ? WAR : who == rules::GORILLA ? CANOPY : who == rules::RABBIT ? CLOVER : stage ? (who > rules::DOG ? PEARL : CORAL_DEEP) + stage - 1 : MEADOWS; }
  /** ready: the boss of this world is beaten and the hero can move on. next() takes it there. finished: it has been through all three. */ bool ready = false, finished = false; void next(); void eraseAll(); void go(int newStage); /** Only the effects go on, for the scenes between worlds. */ void drift(float dt) { time += dt; bannerT -= dt; trauma = std::max(0.f, trauma - dt * 1.5f); things(dt); }
  int place = 0, found = 0; /** Seen from its own eyes, the hero faces where the player looks. */ bool aim = false; float aimYaw = 0; /** Changes the hero. It goes on in the world where it was. */ void become(rules::Animal a);
  Hero hero; /** The final battle opens when the last hero, the dragon, has saved its last world. */ War war; bool finale = false; std::vector<Fighter> army; void beginWar(); void nextWave(int n); void endWar(); bool nextFighter(); Fighter *fighter(int id); void trade(Fighter &f);
  struct { V3 pos{-2, 0, -2}; float yaw = 0, speed = 0, wait = 3, k = 0, walk = 0; V3 side{2, 0, 0}; } pal; // side: where it walks, so it never blocks the view
  /** The hidden moves. skills: which ones each hero has found, one bit for each. luck: how far it is with the others. */
  int skills[rules::ANIMALS] = {}, luck[rules::ANIMALS][rules::SKILLS] = {}; bool has(rules::Skill s) const { return war.on || (skills[who] >> s & 1); } void learn(rules::Skill s); void learnAll() { for (int &s : skills) s = (1 << rules::SKILLS) - 1; } /** Something happened that may bring out a hidden move. */ void did(rules::Way w);
  /** The name of a move, or ??? while it is hidden. */ const char *moveName(rules::Skill s, bool full) const { return !has(s) ? "???" : s == rules::DODGE ? "Roll" : s == rules::FIRST ? (full ? me().first.name : me().first.label) : full ? me().second.name : me().second.label; } int learned = -1; float learnT = 0, lockedT = 0;
  int lock = 0; /** The enemy the player has picked out, if any. */ Enemy *target() { for (auto &e : enemies) if (e.id == lock && !e.gone) return &e; return nullptr; } void lockOn(int step);
  int level = 0, falls = 0, kills = 0, hits = 0; float time = 0, trauma = 0, stop = 0, stopWait = 0, dark = 0, won = -1, hint = 0; bool seen[KINDS] = {}, bossDone = false, calmMeadow = false; std::string banner; float bannerT = 0;
  void open(Gfx *g); /** fresh: also hides the paw stones again. */ void restart(bool fresh = false); void update(float dt, const Input &in); Enemy &spawn(Kind k, V3 at);
  Enemy *boss() { for (auto &e : enemies) if (e.boss()) return &e; return nullptr; } Enemy *nearest(V3 from, float reach, bool bossToo = true);
  void hurt(float dmg, V3 from, float force); bool start(Move m); /** A simple player for testing. */ Input bot(); /** Auto for the player: like bot, but it dodges. */ Input pilot(); struct { V3 dir{0, 0, 0}; float cost = 0, next = 0; } steer; void burst(V3 p, Tint c, int n, float speed, int look, float size = .16f, bool bright = false);
  Tint LEAF{0x8ed84f};
private:
  Gfx *gfx = nullptr; rules::HeroInfo mine = rules::HEROES[0]; void settle(bool fresh); void updateWar(float dt, const Input &in); void lineUp(); void splash(V3 p, float r, float dmg); void friendStep(float dt); template <class F> void as(Fighter &f, F what); /** The signature move grows with every part, and the second meadow boss brings out more. */ void tune() { mine.dmg = (boss() ? part().fight : part().dmg) * mine.scale * rules::HERO_MORE; if (who == rules::GORILLA) { const float twice = lucky ? rules::RAINBOW_TIMES : 1; mine.hp = (rules::HEROES[who].hp + phase * rules::OLDER) * rules::HERO_MORE * twice; mine.dmg *= twice; mine.heart = now().heart * rules::HERO_MORE * (egg == rules::RAINBOW_EGG ? rules::RAINBOW_TIMES : 1); } } void lose(); void strikeDeep(Enemy &e, float dt); void bloom(V3 p, float yaw, float wide); float spawnWait = 1, areaWait = 0; int nextId = 1, attackId = 0, spawned = 0; void explore(float dt); void alert(Move m); void strikeMore(Enemy &e, float dt); void strikeBoar(Enemy &e, float dt); void rest(Enemy &e, float seconds) { e.vel = {0, 0, 0}; e.hop = 0; e.state = Enemy::REST; e.t = seconds; }
  /** Hits everything around a point. half: how wide in front, in radians. Returns how many it hit. */
  int area(V3 at, float yaw, float reach, float half, float dmg, float force, float up); void hit(Enemy &e, float dmg, V3 push, bool heavy); void shake(float v) { trauma = std::min(1.f, trauma + v); } void say(Snd s) { sounds.push_back(s); }
  void note(V3 p, std::string s, Color c, float size = 1) { notes.push_back({p, std::move(s), 0, c, size}); } V3 onGround(V3 p, float up = 0) const { return {p.x, world.height(p.x, p.z) + up, p.z}; } void separate(Enemy &e);
  void punch(float seconds) { if (stopWait <= 0) { stop = seconds; stopWait = .5f; } } void fight(float dt); void moveHero(float dt, const Input &in); void think(Enemy &e, float dt); void strike(Enemy &e, float dt); void land(Spot &s); void things(float dt);
};
