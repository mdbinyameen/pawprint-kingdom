// Signature attacks of the ladybug, hedgehog, heron and Thorn Boar, and what there is to find in the world.
#include "game.h"
using namespace rules;

static float yawTo(V3 a, V3 b) { return std::atan2(b.x - a.x, b.z - a.z); }
static float gapOf(float a, float b) { return std::atan2(std::sin(a - b), std::cos(a - b)); }

void Game::strikeMore(Enemy &e, float dt) {
  const KindInfo &k = KIND[e.kind]; V3 lead = hero.pos + V3{hero.vel.x, 0, hero.vel.z} * LEAD;
  if (e.kind == LADYBUG) { // Opens its shell, flies over the hero and drops a row of seeds.
    float up = smooth(0, .25f, e.t) * (1 - smooth(k.dashT - .2f, k.dashT, e.t)); e.hop = up * 2.6f; e.yaw += std::clamp(gapOf(yawTo(e.pos, hero.pos), e.yaw), -.9f * dt, .9f * dt); e.vel = ahead(e.yaw, k.dash * up); e.pos += e.vel * dt;
    if (e.t < .03f) say(S_WIND); if (e.shots < 6 && e.t > .22f + e.shots * .15f) { e.shots++; spots.push_back({onGround(e.pos + ahead(e.yaw, 1.4f)), 1.6f, 0, .55f, e.dmg, 0, k.tint}); say(S_SPIT); } if (e.t >= k.dashT) rest(e, .7f);
  } else if (e.kind == HEDGEHOG) { // Rolls up and shoots its spines all around, twice. Jump over them, or roll between them.
    for (int wave = 0; wave < (e.alpha ? 3 : 2); wave++) if (e.shots == wave && e.t > .05f + wave * .32f) { e.shots++; e.sqV += 6; say(S_SWISH); float off = yawTo(e.pos, lead) + wave * TAU / 24; for (int i = 0; i < 12; i++) { V3 d = ahead(off + i * TAU / 12); shots.push_back({e.pos + V3{0, .75f, 0} + d * .6f, d * 12.5f, .22f, e.dmg, .85f, 0, 3, false, Tint(0xe0c8a0)}); } burst(e.pos + V3{0, .7f, 0}, k.tint, 10, 6, 3, .12f); } if (e.t > (e.alpha ? 1.05f : k.dashT)) rest(e, .7f);
  } else { // Climbs high above the hero, waits a moment, then dives like a spear. A miss leaves its beak in the ground.
    if (e.t < .85f) { e.hop = smooth(0, .75f, e.t) * 7.5f; float d = flat(e.pos, lead); e.yaw = yawTo(e.pos, hero.pos); if (d > .4f) e.pos += ahead(yawTo(e.pos, lead), std::min(d / std::max(dt, .001f), 15.f) * dt * smooth(.1f, .4f, e.t)); }
    else if (e.shots == 0) { e.shots = 1; e.aim = onGround(e.pos); spots.push_back({e.aim, 1.7f, 0, .5f, 0, -1, k.tint}); say(S_SPIT); }
    else if (e.t > 1.12f && e.t < 1.35f) e.hop = 7.5f * (1 - smooth(1.12f, 1.35f, e.t)) - e.up * 1.2f; else if (e.t >= 1.35f) { say(S_BOOM); shake(.2f); burst(e.pos, Tint(0xb89a6a), 16, 8, 3, .2f); rings.push_back({onGround(e.pos, .1f), .3f, 10, 2.6f, 0, k.tint}); bool struck = flat(e.pos, hero.pos) < 1.9f && hero.pos.y < e.pos.y + 1.6f; if (struck) hurt(e.dmg, e.pos, 11); rest(e, struck ? .6f : 1.3f); e.stun = struck ? 0 : 1.3f; }
  }
}
/** The Thorn Boar: a raking wave of thorns, long charges that end at the trees, a volley of spines, a stamp that shakes the ground, and a great leap. */
void Game::strikeBoar(Enemy &e, float dt) {
  const KindInfo &k = KIND[e.kind]; float gap = yawTo(e.pos, hero.pos); bool close = flat(e.pos, hero.pos) < e.r() + .8f && hero.pos.y < e.pos.y + e.hop + k.h * .8f; V3 lead = hero.pos + V3{hero.vel.x, 0, hero.vel.z} * LEAD; auto done = [&](int most) { if (e.combo < most && rnd() < BOSS_CHAIN + (e.angry ? .3f : 0)) { e.vel = {0, 0, 0}; e.combo++; e.state = Enemy::WIND; e.t = 0; } else rest(e, e.angry ? 1.1f : 1.45f); };
  if (e.pattern == 1) { // Charge. Thorns grow behind it, so the way back is closed.
    if (e.t < .02f) say(S_ROAR); e.yaw += std::clamp(gapOf(gap, e.yaw), -HOMING * dt, HOMING * dt); float q = clamp01(e.t / k.dashT); e.vel = ahead(e.yaw, k.dash * (e.angry ? 1.15f : 1) * std::sin(q * 2.8f + .2f)); e.pos += e.vel * dt; burst(e.pos + V3{0, .2f, 0}, Tint(0xb89a6a), 2, 3, 0, .8f); if (e.t > e.shots * .16f) { e.shots++; spots.push_back({onGround(e.pos - ahead(e.yaw, 2.2f)), 1.2f, 0, .4f, e.dmg * .4f, 1, Tint(0x9ad85a)}); } if (close && !e.touched) { e.touched = true; hurt(e.dmg, e.pos, 17); } for (Body &b : props.all) if (flat(b.pos, e.pos) < b.r + e.r() && b.hitWait <= 0) { b.hitWait = .4f; props.push(b, ahead(e.yaw, 20 * b.mass) + V3{0, 6 * b.mass, 0}); }
    for (auto &w : world.walls) if (std::hypot(e.pos.x - w.x, e.pos.z - w.z) < w.r + e.r() + .1f && q > .2f) { shake(.6f); say(S_BOOM); burst({w.x, e.pos.y + 2, w.z}, Tint(0x8fbf5a), 30, 8, 1, .26f); rest(e, 2.1f); e.stun = 2.1f; e.pos = e.pos - ahead(e.yaw, .6f); return; } if (q >= 1) done(e.angry ? 3 : 2);
  } else if (e.pattern == 2) { // Shakes its back: spines fly up and come down around the hero.
    int n = e.angry ? 11 : 7; if (e.shots < n && e.t > e.shots * .08f) { e.shots++; float a = rnd(0, TAU), d = e.shots % 3 ? rnd(0, 4.5f) : 0, air = 1.05f; V3 to = lead + ahead(a, d), w = (to - e.pos) * (1 / air); shots.push_back({e.pos + V3{0, 2.4f, 0}, {w.x, .5f * 20 * air - 2.4f / air, w.z}, .4f, e.dmg * .45f, 3, 20, 1, false, Tint(0x9ad85a)}); if (e.shots % 2) say(S_SPIT); } if (e.t > n * .08f + .35f) done(0);
  } else if (e.pattern == 3) { // Rears up and stamps. Jump over every ring.
    float beat = .55f; int n = e.angry ? 3 : 2; e.hop = std::fabs(std::sin(e.t / beat * PI)) * .9f; if (e.shots < n && e.t > (e.shots + 1) * beat) { e.shots++; say(S_BOOM); shake(.5f); rings.push_back({onGround(e.pos, .1f), 1, 13, 18, e.dmg * .55f, Tint(0xffb43a)}); burst(e.pos, Tint(0xb89a6a), 28, 11, 0, .9f); if (close) hurt(e.dmg * .5f, e.pos, 14); } if (e.shots >= n) { e.hop = 0; done(0); }
  } else if (e.pattern == 4) { // Leaps out of sight and comes down on the hero.
    if (e.t < .4f) { e.hop = smooth(0, .4f, e.t) * 16; if (e.shots == 0) { e.shots = 1; say(S_JUMP); burst(e.pos, Tint(0xb89a6a), 30, 10, 0, .9f); } } else if (e.t < 1.5f + (e.angry ? 0 : .3f)) { e.hop = 16; e.pos.x = hero.pos.x; e.pos.z = hero.pos.z; } else if (e.shots == 1) { e.shots = 2; e.t = 5; e.aim = onGround(lead); e.pos = e.aim; spots.push_back({e.aim, 3.6f, 0, .6f, 0, -1, Tint(0xffa03a)}); } else if (e.t < 5.6f) e.hop = 16 * (1 - smooth(5.35f, 5.6f, e.t));
    else { e.hop = 0; say(S_BOOM); say(S_ROAR); shake(.9f); burst(e.pos, Tint(0x8a6a44), 50, 14, 3, .4f); burst(e.pos, Tint(0xb89a6a), 26, 10, 0, 1.1f); if (flat(e.pos, hero.pos) < 3.7f && hero.pos.y < e.pos.y + 2) hurt(e.dmg * .8f, e.pos, 16); rings.push_back({onGround(e.pos, .1f), 1.5f, 13, e.angry ? 17.f : 10.f, e.dmg * .5f, Tint(0xffb43a)}); e.sore = 0; rest(e, 1.6f); }
  } else { // Rakes the ground: three lines of thorns run out like a fan.
    int n = e.angry ? 9 : 7; if (e.shots < n && e.t > e.shots * .085f) { float d = 2.6f + e.shots * 2.1f, a = yawTo(e.pos, e.aim); for (float s : {-.42f, 0.f, .42f}) spots.push_back({onGround(e.pos + ahead(a + s, d)), 1.35f, 0, .5f, e.dmg * .6f, 1, Tint(0x9ad85a)}); e.shots++; say(S_WOOD); } if (e.t > n * .085f + .3f) done(1);
  }
}

/** Areas, camps and paw stones. */
void Game::explore(float dt) {
  areaWait -= dt; int now = world.areaAt(hero.pos.x, hero.pos.z); if (now == place) areaWait = std::max(areaWait, 1.f); else if (areaWait < 0) { place = now; areaWait = 2; if (bannerT <= 0) { banner = world.names[place]; bannerT = 2.6f; } }
  for (size_t i = 0; i < camps.size(); i++) {
    CampState &c = camps[i]; const Camp &w = world.camps[i]; float d = flat(hero.pos, w.pos); if (c.beaten) continue;
    if (!c.awake && d < 24 && !boss() && !calmMeadow) { c.awake = true; c.left = 0; banner = std::string("Camp: ") + w.name; bannerT = 2.5f; say(S_ROAR); for (int n = 0; n < 5; n++) { Kind k = n < 2 ? w.guards[0] : n < 4 ? w.guards[1] : w.guards[2]; Enemy &e = spawn(k, w.pos + ahead(n * TAU / 5, n == 4 ? 0.f : 5.f)); e.camp = int(i); e.alpha = n == 4; e.reload = 1 + n * .4f; c.left++; } }
    else if (c.awake && d > 58) { c.awake = false; for (auto &e : enemies) if (e.camp == int(i)) e.gone = true; }
  }
  for (auto &s : stones) { s.t += dt; if (s.found || !s.open || flat(s.pos, hero.pos) > 1.8f || std::fabs(s.pos.y - hero.pos.y) > 3) continue; s.found = true; s.t = 0; found++; hero.hp = me().hp; hero.big = 0; say(S_BERRY); say(S_WIN); burst(s.pos + V3{0, 1.5f, 0}, Tint(2.2f, 1.7f, .5f), 60, 12, 2, .16f, true); rings.push_back({s.pos + V3{0, .2f, 0}, .4f, 14, 8, 0, Tint(0xffd24a)}); banner = found == int(stones.size()) ? "All paw stones found!" : TextFormat("Paw stone %i of %i", found, int(stones.size())); bannerT = 3; }
}
