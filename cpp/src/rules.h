// Balance numbers and progress. No drawing here, so it can be tested alone. Health and damage are the same as in the first version of the game.
#pragma once
#include <algorithm>
#include <cmath>

namespace rules {
constexpr float HEART_EVERY = 5, JUMP_DAMAGE = 10, BERRY_HEAL = .5f;
/** Both normal attacks do the same damage for every hero. */
constexpr float NORMAL_DAMAGE = 5;

enum Animal { CAT, DOG, ELEPHANT, GIRAFFE, ANIMALS };
/** One attack: how long it takes, how long until it is ready again, and how far it reaches. */
struct Attack { const char *name, *label; float time, wait, reach; };
/** scale: every hero after the cat doubles all health and damage, for itself and for its enemies. Each hero also has 60 health on top. dmg: the signature move. */
struct HeroInfo { const char *name; float scale, hp, dmg, heart; Attack first, second, sign; float speed = 1; };
constexpr HeroInfo HEROES[ANIMALS] = {
  {"Cat", 1, 100 + 60, 25, 20, {"Claws", "Claws", .36f, .4f, 2.9f}, {"Purr", "Purr", .7f, 1.2f, 4.6f}, {"Vine whip", "Whip", .78f, 3, 7.8f}},
  {"Dog", 2, 200 + 60, 50, 40, {"Bite", "Bite", .4f, .44f, 2.9f}, {"Growl", "Growl", .74f, 1.2f, 4.6f}, {"Fang rush", "Rush", .85f, 3, 4.2f}},
  {"Elephant", 4, 400 + 60, 100, 80, {"Trunk swing", "Trunk", .44f, .48f, 3.1f}, {"Stomp", "Stomp", .76f, 1.2f, 4.8f}, {"Boulder slam", "Boulder", 1.0f, 3, 4.6f}},
  {"Giraffe", 8, 800 + 60, 200, 160, {"High kick", "Kick", .46f, .5f, 3.1f}, {"Neck swing", "Neck", .8f, 1.2f, 5}, {"Sky hammer", "Hammer", 1.0f, 3, 4.3f}, .82f}};

struct Stats { float hp, dmg; };
constexpr float eased(float n) { return n * .9f; }
struct Phase { int bossLevel; Stats minion, boss; };
/** Mossway Meadow, first part. */
constexpr Phase MEADOW{20, {10, 5}, {50, 30}};
/** Every hero grows from grass to water to fire, each in a world of its own. hp, dmg and heart are before the doubling of each hero. */
enum Element { GRASS, WATER, FIRE, ELEMENTS };
struct Stage { const char *name; float hp, dmg, heart, berry; const char *fruit; Phase part; };
constexpr Stage STAGES[ELEMENTS] = {{"grass", 100, 25, 20, .8f, "Meadowberry", MEADOW}, {"water", 250, 60, 50, .7f, "Coralberry", {20, {40, 30}, {70, 50}}}, {"fire", 600, 130, 50, .4f, "Fireberry", {50, {100, 50}, {125, 130}}}};
constexpr const char *SIGNS[ELEMENTS][ANIMALS] = {{"Vine whip", "Fang rush", "Boulder slam", "Sky hammer"}, {"Wave whip", "Tide rush", "Tidal slam", "Storm hammer"}, {"Flame whip", "Blaze rush", "Lava slam", "Meteor hammer"}};
inline HeroInfo heroOf(Animal a, int e) { HeroInfo h = HEROES[a]; h.hp = STAGES[e].hp * h.scale + 60; h.dmg = STAGES[e].dmg * h.scale; h.heart = STAGES[e].heart * h.scale; h.sign.name = SIGNS[e][a]; return h; }
/** Lava throws the hero up and burns for a while. */
constexpr float LAVA_BURN = 50, BURN_SECONDS = 2, BURN_SAFE = 5;
inline Stats enemy(Stats s, float scale) { return {std::round(eased((s.hp + 50) * scale)) - 5, eased(s.dmg * scale)}; }

/** How enemies fight. The numbers that make dodging harder are all here. Health and damage never change. */
constexpr int CROWD = 9, ATTACKERS = 4;
constexpr float WINDUP = .7f, RELOAD = .55f, HURRY = 1.18f, HOMING = 1.2f, LEAD = .36f, CHAIN = .38f, BOSS_CHAIN = .6f, ANGRY_AT = .5f, ANGRY = .72f;
/** Enemies watch the hero. When it swings, some jump aside and some block, more of them at higher levels. The signature move breaks a block. */
inline float alertChance(int level, bool alpha) { return std::min(.45f, .14f + level * .013f) + (alpha ? .2f : 0); }
/** Every so often a pack leader comes: larger, quicker, always attacks more than once, and does not flinch. */
constexpr int ALPHA_EVERY = 6;
/** Between its attacks a boss is on guard and takes half. Right after an attack it is tired and takes everything. */
constexpr float BOSS_GUARD = .5f, BOSS_DIVE = .8f; // The dive comes after this part of a signature move's damage.
/** Out of a fight for this long, health slowly comes back. */
constexpr float CALM = 5, CALM_HEAL = .04f, KILL_HEAL = .03f;
}
