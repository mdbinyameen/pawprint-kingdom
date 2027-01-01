// Balance numbers and progress. No drawing here, so it can be tested alone. Health and damage are the same as in the first version of the game.
#pragma once
#include <algorithm>
#include <cmath>

namespace rules {
constexpr float HERO_MORE = 1.03f; // Every hero has 3% more health and damage in every attack, and the pink friends' hearts too. Enemies and bosses do not.
constexpr float HEART_EVERY = 5, JUMP_DAMAGE = 10 * HERO_MORE, BERRY_HEAL = .5f;
/** Both normal attacks do the same damage for every hero. */
constexpr float NORMAL_DAMAGE = 5 * HERO_MORE;

/** In the order they are played. Every one is locked until the one before has saved all its worlds. */
enum Animal { CAT, DOG, ELEPHANT, GIRAFFE, RABBIT, GORILLA, PENGUIN, FOX, TRICERA, TREX, DRAGONET, UNICORN, ANIMALS }; // DRAGONET: the dragon you play. DRAGON is an enemy.
constexpr int OLD_LAST = RABBIT; // The last hero of the old galaxy. After it come the finals, and only then the new galaxy.
constexpr int WORLDLY = 4; // The first four heroes each go through grass, water and fire. The others have one or two worlds of their own.
/** One attack: how long it takes, how long until it is ready again, and how far it reaches. */
struct Attack { const char *name, *label; float time, wait, reach; };
/** scale: every hero after the cat doubles all health and damage, for itself and for its enemies. Each hero also has 60 health on top. dmg: the signature move. */
struct HeroInfo { const char *name; float scale, hp, dmg, heart; Attack first, second, sign; float speed = 1; };
constexpr HeroInfo HEROES[ANIMALS] = {
  {"Cat", 1, 100 + 60, 25, 20, {"Claws", "Claws", .36f, .4f, 2.9f}, {"Purr", "Purr", .7f, 1.2f, 4.6f}, {"Vine whip", "Whip", .78f, 3, 7.8f}},
  {"Dog", 2, 200 + 60, 50, 40, {"Bite", "Bite", .4f, .44f, 2.9f}, {"Growl", "Growl", .74f, 1.2f, 4.6f}, {"Fang rush", "Rush", .85f, 3, 4.2f}},
  {"Elephant", 4, 400 + 60, 100, 80, {"Trunk swing", "Trunk", .44f, .48f, 3.1f}, {"Stomp", "Stomp", .76f, 1.2f, 4.8f}, {"Boulder slam", "Boulder", 1.0f, 3, 4.6f}},
  {"Giraffe", 8, 800 + 60, 200, 160, {"High kick", "Kick", .46f, .5f, 3.1f}, {"Neck swing", "Neck", .8f, 1.2f, 5}, {"Sky hammer", "Hammer", 1.0f, 3, 4.3f}, .82f},
  {"Rabbit", 1, 170, 35, 20, {"Double kick", "Kick", .4f, .44f, 3}, {"Thump", "Thump", .7f, 1.2f, 4.7f}, {"Clover hop", "Hop", 1.15f, 3, 3.7f}},
  {"Gorilla", 1, 870, 190, 75, {"Knuckle punch", "Punch", .42f, .46f, 3.1f}, {"Chest beat", "Beat", .9f, 1.2f, 5}, {"Banana throw", "Banana", .9f, 3, 13}}, // Starts small again, with its own numbers.
  {"Penguin", 1, 670, 140, 50, {"Flipper slap", "Slap", .4f, .44f, 3}, {"Belly slide", "Slide", .85f, 1.2f, 4.6f}, {"Ice breath", "Ice", 1.1f, 3, 9}},
  {"Desert fox", 1, 1070, 250, 200, {"Pounce", "Pounce", .44f, .48f, 3.1f}, {"Yip", "Yip", .8f, 1.2f, 5}, {"Sand blast", "Sand", 1.15f, 3, 11}, 1.04f},
  {"Triceratops", 1, 770, 510, 100, {"Horn poke", "Horns", .46f, .5f, 3.2f}, {"Frill flash", "Frill", .9f, 1.2f, 5.2f}, {"Horn charge", "Charge", 1.2f, 3, 4.2f}, .98f},
  {"T-Rex", 1, 700 + 60, 500, 100, {"Tail swipe", "Tail", .5f, .54f, 3.4f}, {"Roar", "Roar", .95f, 1.2f, 5.2f}, {"Mega bite", "Bite", 1.15f, 3, 4.4f}},
  {"Dragon", 2, 1400 + 60, 1000, 200, {"Horn toss", "Horns", .46f, .5f, 3.2f}, {"Wing gust", "Gust", .9f, 1.2f, 5.4f}, {"Star fire", "Stars", 1.2f, 3, 14}, 1.05f},
  {"Unicorn", 1, 1470, 1010, 200, {"Hoof kick", "Hoof", .44f, .48f, 3.1f}, {"Mane whirl", "Mane", .85f, 1.2f, 5.2f}, {"Rainbow beam", "Rainbow", 1.3f, 3, 14}, 1.06f}};

/** Everyone starts with only the signature move and the jump. The other three moves are hidden, and every hero finds them in its own way. The game never says how: that is the surprise. */
enum Skill { FIRST, SECOND, DODGE, SKILLS };
enum Way { BERRIES, BOSS, STONES, LEADERS, STOMPS };
/** What has to be done, and how many times. */
struct Secret { Way way; int count; };
constexpr Secret SECRETS[ANIMALS][SKILLS] = {
  {{BERRIES, 3}, {BOSS, 1}, {STONES, 1}},
  {{LEADERS, 1}, {BERRIES, 6}, {STOMPS, 10}},
  {{STOMPS, 5}, {BOSS, 1}, {BERRIES, 8}},
  {{LEADERS, 2}, {STONES, 2}, {BOSS, 1}},
  {{STONES, 1}, {STOMPS, 8}, {LEADERS, 1}},
  {{STOMPS, 6}, {LEADERS, 1}, {BERRIES, 5}},
  {{STOMPS, 7}, {BERRIES, 4}, {BOSS, 1}},
  {{STONES, 1}, {LEADERS, 2}, {STOMPS, 9}},
  {{BOSS, 1}, {STOMPS, 7}, {STONES, 2}},
  {{BERRIES, 4}, {STONES, 1}, {LEADERS, 2}},
  {{STOMPS, 9}, {BOSS, 1}, {STONES, 2}},
  {{LEADERS, 2}, {BERRIES, 5}, {STONES, 2}}};

struct Stats { float hp, dmg; };
constexpr float eased(float n) { return n * .9f; }
constexpr float FOE_LESS = .95f; // Every enemy and boss has 5% less health and damage, also in the final battle. The heroes keep theirs.
/** One part of a world, up to its boss. dmg: the signature move, and fight: during the boss fight. */
struct Phase { int bossLevel; Stats minion, boss; float dmg, fight; };
/** Every hero grows from grass to water to fire, each in a world of its own. hp, dmg and heart are before the doubling of each hero. */
enum Element { GRASS, WATER, FIRE, ELEMENTS };
struct Stage { const char *name; float hp, heart, berry; const char *fruit; int count; Phase parts[3]; int start = 0; }; // start: the level it begins at
constexpr Stage STAGES[ELEMENTS] = {
  {"grass", 100, 20, .8f, "Meadowberry", 3, {{20, {10, 5}, {50, 30}, 25, 25}, {70, {20, 10}, {100, 60}, 40, 70}, {100, {50, 50}, {150, 80}, 70, 70}}},
  {"water", 250, 50, .7f, "Coralberry", 3, {{20, {40, 30}, {70, 50}, 60, 60}, {50, {60, 35}, {100, 100}, 60, 60}, {100, {60, 40}, {200, 100}, 60, 60}}},
  {"fire", 600, 50, .4f, "Fireberry", 2, {{50, {100, 50}, {125, 130}, 130, 130}, {100, {100, 50}, {460, 250}, 130, 130}, {}}}};
/** The last boss of the grass worlds has this much less health. */
constexpr float MEADOW_BOSS_LESS = 20;
constexpr const char *SIGNS[ELEMENTS][WORLDLY] = {{"Vine whip", "Fang rush", "Boulder slam", "Sky hammer"}, {"Wave whip", "Tide rush", "Tidal slam", "Storm hammer"}, {"Flame whip", "Blaze rush", "Lava slam", "Meteor hammer"}};
/** The gorilla has one world in three ages: the mom, the grown baby, and the great gorilla. The enemies' health is written 50 lower here, because enemy() adds 50. */
constexpr Stage JUNGLE = {"the jungle", 810, 75, .5f, "Banana", 3, {{20, {180, 80}, {370, 180}, 190, 190}, {60, {210, 95}, {590, 260}, 210, 210}, {100, {270, 110}, {850, 330}, 240, 240}}};
/** Clover Moon has numbers of its own, which are the final ones: own() takes back what enemy() adds. */
constexpr Stats own(float hp, float dmg) { return {(hp + 5) / .9f - 50, dmg / .9f}; }
constexpr Stage CLOVER_MOON = {"Clover Moon", 110, 20, .8f, "Clover", 3, {{20, own(59, 14.5f), own(95, 37), 35, 35}, {55, own(68, 19), own(140, 64), 50, 80}, {101, own(95, 55), own(165, 82), 80, 80}}};
constexpr float OLDER = 100; // More health in every age.
/** The T-Rex and the dragon hatch as babies and grow up after each of the first two bosses. The dragon has twice these numbers. The enemies' health is written 50 lower, because enemy() adds 50, but the last boss starts from the hero's own health. */
constexpr float AGE_HP[3] = {700, 1400, 2800};
constexpr Stage grower(const char *name) { return {name, 700, 100, .5f, "Berry", 3, {{20, {250, 60}, {450, 250}, 500, 500}, {60, {450, 120}, {950, 500}, 500, 500}, {100, {950, 250}, {2800, 1000}, 1000, 1000}}}; }
constexpr Stage DINO_VALLEY = grower("Dino Valley"), DRAGON_SKY = grower("Dragon Sky");
/** The new galaxy. The penguin has two stars and the desert fox two halves of its planet. The Icy Star goes on where the Frozen Star ends. */
constexpr Stage STARS[2] = {{"the Frozen Star", 670, 50, .5f, "Frozen fruit", 1, {{32, own(140, 55), own(163, 127), 140, 140}, {}, {}}}, {"the Icy Star", 670, 50, .5f, "Icy fruit", 2, {{50, own(140, 55), own(310, 180), 140, 140}, {99, own(140, 55), own(464, 235), 140, 140}, {}}, 32}};
constexpr Stage DESERTS[2] = {{"the Desert Planet", 1070, 200, .5f, "Desert fruit", 3, {{20, own(329, 118), own(437, 190), 250, 250}, {50, own(401, 136), own(545, 370), 250, 250}, {100, own(401, 154), own(905, 370), 250, 250}}}, {"the Equator Line", 2470, 200, .5f, "Equator fruit", 3, {{35, own(545, 190), own(635, 478), 530, 530}, {70, own(545, 190), own(1235, 690), 530, 530}, {100, own(545, 190), own(1841, 910), 530, 530}}}};
/** These two grow up as well. Their first two bosses hit half as hard as in the first version, like those of the T-Rex and the dragon. */
constexpr Stage FOSSIL_PLANET = {"the Fossil Planet", 770, 100, .5f, "Berry", 3, {{20, own(275, 64), own(740, 230), 510, 510}, {63, own(455, 118), own(905, 455), 510, 510}, {100, own(905, 235), own(2570, 910), 1010, 1010}}};
constexpr Stage RAINBOW_CLOUD = {"the Rainbow Cloud", 1470, 200, .5f, "Berry", 3, {{20, own(545, 118), own(1460, 455), 1010, 1010}, {60, own(905, 226), own(1805, 905), 1010, 1010}, {100, own(1805, 460), own(5090, 1810), 2010, 2010}}};
constexpr bool grows(int who) { return who == TREX || who == DRAGONET || who == TRICERA || who == UNICORN; }
/** Their story is about a mom, her egg, and the baby that takes her place. */
constexpr bool family(int who) { return who == GORILLA || who == UNICORN; }
/** Health in every age. */
constexpr float ageHp(int who, int age) { constexpr float T[3] = {770, 1470, 2870}, U[3] = {1470, 2870, 5670}; return who == TRICERA ? T[age] : who == UNICORN ? U[age] : AGE_HP[age] * HEROES[who].scale + 60; }
/** How big each age is next to the other heroes. */
constexpr float sizeOf(int who, int age) { return !grows(who) ? 1 : who == UNICORN && age == 0 ? 1.35f : age == 0 ? .85f : age == 1 ? 1.2f : 1.6f; }
constexpr int worldsOf(int who) { return who < WORLDLY ? int(ELEMENTS) : who == PENGUIN || who == FOX ? 2 : 1; }
constexpr const Stage &stageOf(int who, int e) { return who == GORILLA ? JUNGLE : who == RABBIT ? CLOVER_MOON : who == TREX ? DINO_VALLEY : who == DRAGONET ? DRAGON_SKY : who == PENGUIN ? STARS[e & 1] : who == FOX ? DESERTS[e & 1] : who == TRICERA ? FOSSIL_PLANET : who == UNICORN ? RAINBOW_CLOUD : STAGES[e]; }
/** Its egg: black or rainbow, half and half. A rainbow one comes at most once in this many games, and its gorilla has this many times the health and damage. */
enum Egg { NO_EGG, BLACK_EGG, RAINBOW_EGG };
constexpr float RAINBOW_CHANCE = .5f, RAINBOW_TIMES = 2; constexpr int RAINBOW_EVERY = 5;
inline HeroInfo heroOf(Animal a, int e) { HeroInfo h = HEROES[a]; if (a == PENGUIN || a == FOX) { const Stage &s = stageOf(a, e); h.hp = s.hp; h.dmg = s.parts[0].dmg; h.heart = s.heart; } if (a >= WORLDLY) { h.hp *= HERO_MORE; h.dmg *= HERO_MORE; h.heart *= HERO_MORE; return h; } h.hp = (STAGES[e].hp * h.scale + 60) * HERO_MORE; h.dmg = STAGES[e].parts[0].dmg * h.scale * HERO_MORE; h.heart = STAGES[e].heart * h.scale * HERO_MORE; h.sign.name = SIGNS[e][a]; return h; }
/** Lava throws the hero up and burns for a while. */
constexpr float LAVA_BURN = 50, BURN_SECONDS = 2, BURN_SAFE = 5;
inline Stats enemy(Stats s, float scale) { return {std::round(eased((s.hp + 50) * scale)) - 5, eased(s.dmg * scale)}; }

/** The way through the game, counted in levels: 100 for each world, 300 for each hero. */
constexpr int climbed(int who, int stage, int level) { return who * 300 + stage * 100 + level; }
/** The first levels are for getting used to the game. Enemies start with less than half their damage and half their health, and get 3 and 2.5 percent more with every level until the first boss, who has all of it. */
constexpr int LEARNING = 20;
inline float gentleDamage(int climb) { return std::min(1.f, .4f + .6f * climb / LEARNING); }
constexpr float gentleHealth(int climb) { return std::min(1.f, .5f + .5f * climb / LEARNING); }
/** After a boss the small enemies start where the last part ended, and get a few percent stronger with every level until the next boss. */
inline Stats between(const Stage &s, int part, int level) {
  const Stats own = s.parts[part].minion; if (part < 1) return own; const Stats old = s.parts[part - 1].minion; const int from = s.parts[part - 1].bossLevel; const float t = std::clamp(float(level - from) / float(s.parts[part].bossLevel - from), 0.f, 1.f); return {old.hp * std::pow(own.hp / old.hp, t), old.dmg * std::pow(own.dmg / old.dmg, t)};
}
/** How long enemies wait and aim. Much longer at the start, normal from level 40 on, and then a little shorter all the way to the end of the game. */
constexpr float patience(int climb) { return climb < 40 ? 1.6f - .015f * climb : std::max(.85f, 1 - .15f * (climb - 40) / 1160); }
/** How enemies fight. The numbers that make dodging harder are all here. */
constexpr int CROWD = 9, ATTACKERS = 4;
constexpr float WINDUP = .7f, RELOAD = .55f, HURRY = 1.18f, HOMING = 1.2f, LEAD = .36f, CHAIN = .38f, BOSS_CHAIN = .6f, ANGRY_AT = .5f, ANGRY = .72f;
/** Enemies watch the hero. When it swings, some jump aside and some block, more of them at higher levels. The signature move breaks a block. */
inline float alertChance(int climb, int level, bool alpha) { return (climb < 100 ? std::min(.45f, level * .018f) : std::min(.45f, .14f + level * .013f)) + (alpha ? .2f : 0); }
/** How many small enemies come, and how many of them attack at the same time. */
constexpr int crowdAt(int climb, int level) { return std::min(CROWD, climb < 100 ? 3 + level / 5 : 5 + level / 3); }
constexpr int attackersAt(int climb, int level) { return std::min(ATTACKERS, climb < 100 ? 1 + level / 8 : 2 + level / 5); }
/** Every so often a pack leader comes: larger, quicker, always attacks more than once, and does not flinch. */
constexpr int ALPHA_EVERY = 6;
/** Between its attacks a boss is on guard and takes half. Right after an attack it is tired and takes everything. */
constexpr float BOSS_GUARD = .5f, BOSS_DIVE = .8f; // The dive comes after this part of a signature move's damage.
/** Out of a fight for this long, health slowly comes back. */
constexpr float CALM = 5, CALM_HEAL = .04f, KILL_HEAL = .03f;
}
