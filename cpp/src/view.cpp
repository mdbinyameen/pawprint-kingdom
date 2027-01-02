#include "view.h"
#include <future>
#include "place.h"

void View::open(Font f, Gfx &x) { const auto making = WEB || skins::recording() ? std::launch::deferred : std::launch::async; /* A browser gives the game one thread, so there the animals are made one by one. */ font = f; cam.up = {0, 1, 0}; cam.fovy = 58; std::vector<std::future<void>> work; bodies.resize(BODIES); for (int i = 0; i < BODIES; i++) work.push_back(std::async(making, [this, i] { bodies[size_t(i)] = i < 16 ? std::make_unique<HeroBody>(i % 4, i >= 12, i < 12 ? i / 4 : 0) : i > 40 ? std::make_unique<HeroBody>(11, false, i - 41) : i > 36 ? std::make_unique<HeroBody>(10, i == 40, i == 40 ? 0 : i - 37) : i > 33 ? std::make_unique<HeroBody>(9, i == 36, i == 36 ? 0 : i - 34) : i > 30 ? std::make_unique<HeroBody>(8, i == 33, i == 33 ? 0 : i - 31) : i > 22 ? std::make_unique<HeroBody>(i < 27 ? 6 : 7, friendly(i), friendly(i) ? 0 : (i - 23) % 4) : i > 20 ? std::make_unique<HeroBody>(5, i == 22, 0) : std::make_unique<HeroBody>(4, i > 18, i > 18 ? i - 18 : i - 16); })); for (int i = 0; i < FILMED; i++) work.push_back(std::async(making, [this, i] { animals[i].build(Kind(i)); })); { int n = 0; for (auto &w : work) { w.get(); if (n++ % 2 == 0) ::loaded(.98f * n / work.size()); } } for (int i = 0; i < FILMED; i++) animals[i].rig.load(x); for (auto &h : bodies) h->rig.load(x); openIndex(); }
/** An enemy of the water and fire worlds, as tall as its numbers say. */
void View::beast(Gfx &x, Kind k, const Xf &t, float when, float white, float glow, Figure::Past *past, float quick) {
  if (film[k] < 0) { x.put(BALL, makeInst(sized(t * euler({0, 0, 0}, {0, KIND[k].h * .5f, 0}), {KIND[k].r, KIND[k].h * .5f, KIND[k].r}), KIND[k].tint, glow, .4f, 0, white)); return; } const Figure &f = figures[size_t(film[k])]; const float s = KIND[k].h / std::max(.1f, f.hi.y - f.lo.y) * (k >= CLOWNFISH && k <= ANGLER ? 1.6f : k == SHARK ? 2.3f : k == ORCA ? 1.9f : k == DRAGONFLY || k == LION || k == SERPENT ? 1.5f : k == WOLF ? 1.35f : k == DRAGON || k == HAWK || k == OWL || k == BAT ? 1.25f : 1); /* Fish swim up and down in their film, which made them look small. */ f.draw(x, t * sized(euler({0, 0, 0}, {0, -f.lo.y * s, 0}), {s, s, s}), when, false, white, glow, past, quick);
}
Xf View::weight(rules::Animal who, Move m, float k) {
  if (m == NONE || m == ROLL) return {}; const float big = who == rules::ELEPHANT ? .75f : who == rules::GIRAFFE ? .7f : who == rules::GORILLA ? .85f : who == rules::DRAGONET ? .6f : who == rules::TRICERA ? .5f : who == rules::UNICORN ? .5f : 1, back = smooth(0, .18f, k) * (1 - smooth(.2f, .38f, k)), in = smooth(.2f, .38f, k) * (1 - smooth(.5f, 1, k)); const float side = m == HIT_L ? -1.f : 1.f;
  if (who == rules::TREX) { if (m != SIGN) return {}; const float in = smooth(.26f, .4f, k) * (1 - smooth(.5f, .62f, k)), slam = smooth(.64f, .7f, k) * (1 - smooth(.8f, 1, k)); return sized(euler({0, 0, 0}, {0, 0, .55f * in + .3f * slam}), {1 + .06f * slam, 1 - .08f * slam, 1 + .06f * slam}); } // Its body does the whole attack by itself.
  if ((who == rules::TRICERA && m > HIT_L) || (who == rules::UNICORN && m > HIT_L) || (who == rules::PENGUIN && m == WAVE)) return {}; if (who == rules::FOX && m <= HIT_L) return euler({0, 0, 0}, {0, std::sin(clamp01((k - .1f) / .34f) * PI) * .9f, .3f * in});
  if (who == rules::DRAGONET && m == SIGN) { const float up = smooth(.04f, .26f, k) * (1 - smooth(.8f, .96f, k)); return euler({0, 0, 0}, {0, (2.2f + std::sin(k * 34) * .12f) * up, 0}); }
  if (m <= HIT_L) {
    // Load the back foot, transfer weight through the shoulder, settle after contact.
    const float strike = smooth(.17f,.36f,k) * (1-smooth(.46f,.84f,k));
    const float recoil = smooth(.44f,.65f,k) * (1-smooth(.65f,1,k));
    const float twist = side * (.46f*back - .62f*strike + .13f*recoil);
    const float compression = big * (.07f*back - .035f*strike + .04f*recoil);
    return sized(euler({big*(-.16f*back + .26f*strike), big*twist, -side*.11f*strike*big},
                       V3{side*.08f*strike,0,-.24f*back + .58f*strike + .12f*recoil}*big),
                 {1+.5f*compression,1-compression,1+.5f*compression});
  }
  if (who == rules::RABBIT && m == SIGN) { for (int i = 0; i < 3; i++) { const float q = (k - .08f - i * .27f) / .25f; if (q > 0 && q < 1) return euler({-.25f * std::cos(q * PI), 0, 0}, {0, std::sin(q * PI) * (1.9f + i * .7f), 0}); } return {}; }
  if (m == WAVE) { const float hop = std::sin(clamp01((k - .16f) / .24f) * PI); return sized(euler({-.2f * back + .16f * in, 0, 0}, {0, hop * .5f * big, 0}), {1 + .13f * back + .1f * in, 1 - .2f * back + .1f * hop - .09f * in, 1 + .13f * back + .1f * in}); }
  const float ready = smooth(0, .22f, k) * (1 - smooth(.3f, .46f, k)), slam = smooth(.38f, .5f, k) * (1 - smooth(.62f, 1, k)); return sized(euler(V3{-.26f * ready + .3f * slam, who == rules::CAT ? .6f * ready - .7f * slam : 0, 0} * big, V3{0, 0, -.35f * ready + .45f * slam} * big), {1 + .08f * ready + .1f * slam, 1 - .14f * ready - .06f * slam, 1 + .08f * ready + .1f * slam});
}
/** The other heroes of the final battle, and the three gates the enemies come out of. */
void View::battle(Game &g, Gfx &x, float quick) {
  for (auto &f : g.army) { const auto &h = f.hero; const float big = rules::sizeOf(f.who, 2); HeroBody &b = heroOf(f.who, f.stage, rules::grows(f.who) || g.lucky ? 2 : 1); auto &shown = armyShown[size_t(h.id)]; const bool down = h.down > 0; b.rise = h.vel.y; b.pose(g.time + h.id * .7f, h.walk, down ? 0 : h.speed / big, h.lean, down ? 0.f : 1.f, !h.ground && h.move != SIGN, false, h.move, clamp01(h.t / h.time)); b.rig.ease(shown, quick); Xf t = euler({0, h.yaw, 0}, h.pos); if (down) t = euler({0, h.yaw, 0}, h.pos + V3{0, .45f, 0}) * euler({-PI / 2, 0, 0}); else t = t * weight(f.who, h.move, clamp01(h.t / h.time)); const bool blink = h.safe > 0 && h.move != SIGN && std::sin(g.time * 40) > .3f; b.rig.draw(x, sized(t, V3{1 - h.sq * .55f, 1 + h.sq, 1 - h.sq * .55f} * big), down ? 0 : blink ? .45f : 0, h.move == SIGN ? .2f : 0); if (down) x.puff(h.pos + V3{0, 1.2f, 0}, .9f, Tint(1.6f, 1.4f, .6f), .3f + .2f * std::sin(g.time * 4), true); }
  const Tint light[3] = {{.6f, 2, .5f}, {.35f, 1.2f, 2.4f}, {2.6f, .7f, .15f}}; for (int i = 0; i < 3; i++) { if (!i) for (auto &b : g.war.bolts) if (b.t > 0) { const float on = smooth(0, .3f, b.t) * (1 - smooth(.35f, .8f, b.t)); x.fx(WALL, PILLAR, sized(euler({0, g.time * 3, 0}, b.pos), {.6f * on + .05f, 30, .6f * on + .05f}), Tint(1.7f, 1.1f, .3f), .5f * on, 0, true); x.puff(b.pos + V3{0, 1, 0}, 2.4f * on, Tint(1.8f, 1.2f, .35f), .35f * on, true); } V3 c = War::gate(i); c.y = g.world.height(c.x, c.z) + 5.2f; const bool open = !g.war.over && (g.war.wave / 2 == i || g.war.wave == War::WAVES - 1); for (int q = 0; q < 14; q++) { const float a = q * 2.4f + g.time * (open ? 1.6f : .4f), r = 4.2f * std::sqrt((q + .5f) / 14); x.puff(c + V3{std::sin(a) * r, std::cos(a) * r, 0}, 2.6f, light[i], (open ? .34f : .1f) * smooth(8, 45, flat(c, cam.position)) + .03f, true); } }
}
/** The egg in its light, and the mom who waves goodbye. */
void View::eggs(Game &g, Gfx &x) {
  const bool horse = g.who == rules::UNICORN; if (g.hunting() && g.nest.on) { const bool rare = horse ? g.phase == 0 : g.coming == rules::RAINBOW_EGG; const float wob = std::sin(g.time * 20) * .1f * std::max(0.f, std::sin(g.time * 2.4f)); for (auto &f : figures) if (f.id == (rare ? "egg:rainbow" : horse ? "egg:purple" : "egg:black")) f.draw(x, sized(euler({0, .4f, wob}, g.nest.pos), {.75f, .75f, .75f}), 0, false, 0, .15f); static const Tint BOW[6] = {{2.2f, .5f, .5f}, {2.2f, 1.2f, .3f}, {2, 1.9f, .4f}, {.5f, 2, .6f}, {.4f, 1, 2.2f}, {1.4f, .6f, 2.2f}}; const int k = int(g.time * 3) % 6; const Tint c = rare ? blend(BOW[k], BOW[(k + 1) % 6], g.time * 3 - std::floor(g.time * 3)) : horse ? Tint(1.5f, .7f, 2.4f) : Tint(1.5f, 1.4f, 2); x.fx(WALL, PILLAR, sized(euler({0, g.time, 0}, g.nest.pos), {1.7f, 60, 1.7f}), c, .42f, 0, true); }
  if (g.waved > 0) { HeroBody &b = heroOf(g.who, 0, 0); const bool walks = g.waved < 5; b.rise = 0; b.pose(g.time, walks ? g.time * 6 : 0, walks ? 3.4f : 0, 0, 0, false, false, walks ? NONE : WAVE, clamp01((7 - g.waved) / 2)); const float yaw = std::atan2(g.mom.x - g.hero.pos.x, g.mom.z - g.hero.pos.z) + (walks ? 0 : PI), s = std::min(1.f, g.waved) * rules::sizeOf(g.who, 0); b.rig.draw(x, sized(euler({0, yaw, 0}, g.mom), {s, s, s})); }
}
void View::scene(Game &g, Gfx &x) {
  if (!trip.on) for (auto &e : g.enemies) if (e.kind == TREEFROG && e.state == Enemy::ACT && e.t < .6f) { const float len = e.from.x * smooth(.02f, .3f, e.t) * (1 - smooth(.5f, .6f, e.t)); const V3 a = e.pos + V3{0, .75f, 0} + ahead(e.yaw, .6f); V3 b = e.pos + ahead(e.way, .6f + len); b.y = g.world.height(b.x, b.z) + .35f; const V3 d = b - a; const float l = Vector3Length(d); if (l > .3f) { x.put(TUBE, makeInst(sized(facing(d, (a + b) * .5f) * euler({PI / 2, 0, 0}), {.11f, l, .11f}), Tint(0xff6a8c), .1f, .8f)); x.put(BALL, makeInst(sized(euler({0, 0, 0}, b), {.26f, .2f, .26f}), Tint(0xff5a80), .1f, .8f)); } }
  const auto &h = g.hero; float k = clamp01(h.t / h.time); bool blink = h.safe > 0 && h.move != SIGN && std::sin(g.time * 40) > .3f, danger = h.move != NONE || g.nearest(h.pos, 9); float quick = 1 - std::exp(-frame * 26); auto squash = [](float s) { return V3{1 - s * .55f, 1 + s, 1 - s * .55f}; }; if (const int now = bodyAt(g.who, g.stage, g.look()); shownAs != now) { heroShown.clear(); palShown.clear(); shownAs = now; } if (rules::family(g.who)) eggs(g, x);
  HeroBody &me = heroOf(g.who, g.stage, g.look()), &pal = palOf(g.who, g.egg, g.look()); const float grown = g.size(); me.rise = h.vel.y; me.pose(g.time, h.walk, h.speed / grown, h.lean, danger ? 1.f : 0.f, !h.ground && h.move != SIGN, h.swim, h.move, k); // Preserve the snap of short strikes even on slower phones.
  me.rig.ease(heroShown, h.move != NONE && k < .48f ? 1-std::exp(-frame*45) : quick); if (angle == POV && !plain && !trip.on) me.rig[me.head].size = {.01f, .01f, .01f}; /* Seen from its own eyes: only the body and the hands. */ float air = !h.ground && h.move != SIGN ? std::clamp(std::fabs(h.vel.y) * .009f, 0.f, .1f) : 0; Xf stand = euler({0, h.yaw, 0}, h.pos); if (trip.on) { const float mid = g.who == rules::GIRAFFE ? 1.7f : 1.15f; stand = euler({0, h.yaw, 0}, h.pos + V3{0, mid, 0}) * euler(trip.tilt) * euler({0, 0, 0}, {0, -mid, 0}); shaft(g, x); } if (!trip.on && angle != POV) stand = stand * weight(g.who, h.move, k); me.rig.draw(x, sized(stand, squash(h.sq + air) * grown), blink ? .45f : 0, h.move == SIGN ? .2f : 0);
  if (g.war.on) battle(g, x, quick);
  const bool riding = rules::family(g.who) && !g.war.on; const float small = g.who == rules::UNICORN ? .42f * grown : .42f; if (g.friendHere() && !(riding && angle == POV && !plain)) { pal.pose(g.time + 1.3f, g.pal.walk, g.pal.speed, 0, 0, false, false, g.pal.k > 0 ? WAVE : NONE, 1 - g.pal.k); pal.rig.ease(palShown, quick); pal.rig.draw(x, sized(euler({0, g.pal.yaw, 0}, riding ? g.pal.pos + V3{0, g.who == rules::UNICORN ? .46f * grown : me.rig[me.head].pos.y, 0} - ahead(h.yaw, g.who == rules::UNICORN ? .16f * grown : 0) : g.pal.pos), riding ? V3{small, small, small} : V3{.8f, .8f, .8f})); }
  // Enemies lean back before an attack, throw themselves into it, and are knocked back when they are hit.
  auto heave = [](const Enemy &e) { const float in = e.state == Enemy::ACT ? smooth(0, .1f, e.t) * (1 - smooth(.16f, .5f, e.t)) : 0, wind = e.state == Enemy::WIND ? e.wind : 0, r = e.r(); return euler({-.2f * wind + .26f * in - .24f * e.white, 0, 0}, {0, 0, (-.35f * wind + .4f * in - .22f * e.white) * r}); };
  for (auto &e : g.enemies) if (e.kind >= FILMED) { // Walks to and fro through its film, holds the wind-up, then attacks.
    auto &past = seen[e.id]; past.at = g.time; auto swingBetween = [](float from, float to, float t) { return from + (to - from) * std::fabs(std::remainder(t, 2.f)); }; float when = e.state == Enemy::WIND ? 1.92f + .41f * e.wind : e.state == Enemy::ACT ? (e.t < .3f ? 2.33f + e.t : swingBetween(2.63f, 2.4f, (e.t - .3f) * 3)) : swingBetween(.5f, 1.8f, e.walk * .13f + e.clock * .16f);
    const float s = (e.alpha ? 1.25f : 1) * (1 + e.swell); V3 sq = squash(e.sq); float wob = e.stun > 0 ? std::sin(g.time * 18) * .2f : 0; Xf t = euler({0, e.yaw, 0}, e.pos + V3{0, e.lift(), 0}) * euler({0, 0, wob}) * heave(e); const float mid = KIND[e.kind].h * .5f; const bool roll = e.state == Enemy::ACT && ((e.kind == ARMADILLO && e.pattern == 0) || (e.kind == BIGLAVA && e.pattern == 1) || (e.kind == LAVABALL && e.hop > .1f) || e.kind == SNOWBALL); if (roll) t = t * euler({e.t * 13, 0, 0}, {0, mid, 0}) * euler({0, 0, 0}, {0, -mid, 0});
    if (!e.hidden() || e.hop > 4.5f) beast(x, e.kind, sized(t, sq * s), when, std::max(e.white * .8f, e.guard > 0 ? .3f : 0), e.alpha ? .12f : e.angry ? .22f + .12f * std::sin(g.time * 9) : 0, &past.past, roll ? 1 : quick); if (e.stun > 0) for (int i = 0; i < 4; i++) { float q = g.time * 5 + i * 1.57f; x.put(ROCK, makeInst(sized(euler({q, q, 0}, e.pos + V3{std::sin(q) * .7f, KIND[e.kind].h + .7f, std::cos(q) * .7f}), {.13f, .13f, .13f}), Tint(0xffe14d), 1.2f)); } if (e.guard > 0) x.fx(WALL, SHOCK, sized(euler({0, 0, 0}, e.pos), {e.r() + .5f, KIND[e.kind].h, e.r() + .5f}), Tint(.4f, .7f, 1.4f), .7f, .2f, true);
  } else { auto &a = animals[e.kind]; a.walk = e.walk; const float s = (e.boss() ? 1.25f : 1) * (e.alpha ? 1.25f : 1); a.under.clear(); for (size_t i = 0; i < a.piece.size(); i++) { V3 w = e.pos - ahead(e.yaw, float(i) * Creature::PIECE * s); a.under.push_back((g.world.height(w.x, w.z) - e.pos.y) / s); } a.pose(e.kind, e.clock, e.moving, e.wind, e.state == Enemy::ACT, e.up); auto &past = seen[e.id]; past.at = g.time; a.rig.ease(past.pose, quick); float wob = e.stun > 0 ? std::sin(g.time * 18) * .2f : 0; Xf t = euler({0, e.yaw, 0}, e.pos + V3{0, e.lift(), 0}) * euler({0, 0, wob + e.bank}); if (e.kind != SNAKE && !(e.kind == BEETLE && e.state == Enemy::ACT)) t = t * heave(e); if (e.kind == BEETLE && e.state == Enemy::ACT) t = t * euler({e.t * 17, 0, 0}, {0, .8f, 0}) * euler({0, 0, 0}, {0, -.7f, 0}); if (e.sink > .6f) { V3 g0{e.pos.x, g.world.height(e.pos.x, e.pos.z), e.pos.z}; for (int i = 0; i < 6; i++) { V3 o = ahead(e.yaw + PI + std::sin(i * 2.4f) * .5f, i * .42f); x.put(ROCK, makeInst(sized(euler({i * 1.f, g.time + i, 0}, g0 + o), V3{.62f, .42f, .62f} * (1 - i * .12f)), i % 2 ? Tint(0x7a5a38) : Tint(0x94713f))); } } V3 sq = squash(e.sq); a.rig.draw(x, sized(t, sq * s), std::max(e.white * .8f, e.guard > 0 ? .3f : 0), e.alpha ? .12f : e.angry ? .22f + .12f * std::sin(g.time * 9) : 0); if (e.stun > 0) for (int i = 0; i < 4; i++) { float q = g.time * 5 + i * 1.57f; x.put(ROCK, makeInst(sized(euler({q, q, 0}, e.pos + V3{std::sin(q) * .7f, KIND[e.kind].h + .7f, std::cos(q) * .7f}), {.13f, .13f, .13f}), Tint(0xffe14d), 1.2f)); } if (e.guard > 0) x.fx(WALL, SHOCK, sized(euler({0, 0, 0}, e.pos), {e.r() + .5f, KIND[e.kind].h, e.r() + .5f}), Tint(.4f, .7f, 1.4f), .7f, .2f, true); }
  if (seen.size() > 60) std::erase_if(seen, [&](auto &q) { return q.second.at < g.time - 1; });
  for (Body &b : g.props.all) {
    bool known = b.oldTurn.w * b.oldTurn.w + b.oldTurn.x * b.oldTurn.x + b.oldTurn.y * b.oldTurn.y + b.oldTurn.z * b.oldTurn.z > .5f; Xf t = known ? fromQuat(QuaternionSlerp(b.oldTurn, b.turn, g.props.between()), Vector3Lerp(b.old, b.pos, g.props.between())) : fromQuat(b.turn, b.pos); float s = b.size; if (b.look >= 10 + FILMED) beast(x, Kind(b.look - 10), sized(t, {s, s, s}) * Xf{{1, 0, 0}, {0, 1, 0}, {0, 0, 1}, {0, -.75f, 0}}, 0, .15f, 0, nullptr, 1); else if (b.look >= 10) { auto &a = animals[b.look - 10]; a.pose(Kind(b.look - 10), 0, 0, 0, false, 0); a.rig.draw(x, sized(t, {s, s, s}) * Xf{{1, 0, 0}, {0, 1, 0}, {0, 0, 1}, {0, -.75f, 0}}, .15f); }
    else if (b.look == 0) { float r = b.r; const Tint wood(0xb98246), dark(0x7a5230); x.put(BOX, makeInst(sized(t, V3{1.84f, 1.84f, 1.84f} * r), wood)); for (int ax = 0; ax < 3; ax++) for (int q = 0; q < 4; q++) { V3 p{0, 0, 0}, z{.26f, .26f, .26f}; float u = q & 1 ? .9f : -.9f, v = q & 2 ? .9f : -.9f; (&p.x)[(ax + 1) % 3] = u; (&p.x)[(ax + 2) % 3] = v; (&z.x)[ax] = 2.05f; Xf w = t; w.p = at(t, p * r); x.put(BOX, makeInst(sized(w, z * r), dark)); } }
    else { x.put(ROCK, makeInst(sized(t, {b.r * 1.04f, b.r * .98f, b.r}), g.world.stone)); Xf m = t; m.p = at(t, {0, b.r * .5f, 0}); x.put(BALL, makeInst(sized(m, {b.r * .7f, b.r * .55f, b.r * .7f}), g.world.moss)); }
  }
  for (auto &b : g.berries) { float s = std::min(1.f, b.t * 4) * (1 + std::sin(g.time * 5) * .06f); Xf t = sized(euler({0, g.time * 1.8f, 0}, b.pos + V3{0, .2f + std::sin(g.time * 3) * .1f, 0}), {s, s, s});
    if (g.who == rules::RABBIT && !g.war.on) { for (int i = 0; i < 4; i++) for (float q : {-1.f, 1.f}) { const float a = i * PI / 2 + PI / 4; x.put(BALL, makeInst(sized(t * euler({0, 0, a}, {std::sin(-a) * .27f + std::cos(a) * q * .1f, std::cos(a) * .27f + std::sin(a) * q * .1f + .1f, 0}), {.16f, .19f, .08f}), Tint(0x4fc040), .3f, .7f)); } x.put(TUBE, makeInst(sized(t * euler({0, 0, 0}, {0, -.3f, 0}), {.035f, .5f, .035f}), Tint(0x2f8a34), .1f)); x.puff(b.pos + V3{0, .2f, 0}, .9f, Tint(.3f, .8f, .25f), .3f, true); continue; } // A four-leaf clover on Clover Moon.
    if (const char *id = g.war.on ? nullptr : fruitOf(g.who, g.stage)) { for (auto &f : figures) if (f.id == id) { const float big = 1.05f / std::max(.1f, f.hi.y - f.lo.y); f.draw(x, sized(t * euler({0, 0, 0}, {0, -.4f, 0}), {big, big, big}), g.time, false, 0, .15f); } x.puff(b.pos + V3{0, .2f, 0}, .9f, g.aura(), .22f, true); continue; }
    if (g.element()) { const bool hot = g.element() == rules::FIRE; auto bit = [&](Shape q, V3 p, V3 size, Tint c, float glow, V3 rot = {0, 0, 0}) { x.put(q, makeInst(sized(t * euler(rot, p), size), c, glow, .7f)); }; bit(BALL, {0, 0, 0}, {.34f, .34f, .34f}, hot ? Tint(0xff6a1a) : Tint(0xff8a70), hot ? .8f : .25f); // Fireberry: a glowing ball with flames. Coralberry: pink with pale dots and three small leaves.
      if (hot) { for (int i = 0; i < 6; i++) { float a = i / 6.f * TAU; bit(CONE, {std::sin(a) * .15f, .38f, std::cos(a) * .15f}, {.1f, .42f, .1f}, i % 2 ? Tint(0xffd24a) : Tint(0xff8a2a), 1, {std::cos(a) * .3f, 0, -std::sin(a) * .3f}); } bit(CONE, {0, .48f, 0}, {.11f, .6f, .11f}, Tint(0xffe27a), 1.2f); } else { for (int i = 0; i < 12; i++) { float y = 1 - 2 * (i + .5f) / 12, r = std::sqrt(1 - y * y); bit(BEAD, {std::sin(i * 2.4f) * r * .33f, y * .33f, std::cos(i * 2.4f) * r * .33f}, {.07f, .07f, .07f}, Tint(0xffe6da), .1f); } for (int q = -1; q < 2; q++) bit(BALL, {q * .14f, .42f - std::abs(q) * .05f, 0}, {.06f, .16f, .05f}, Tint(0x3fc7c0), .1f, {0, 0, -q * .6f}); } x.puff(b.pos + V3{0, .2f, 0}, .9f, hot ? Tint(.9f, .35f, .08f) : Tint(.9f, .35f, .4f), .3f, true); continue; }
    for (int i = 0; i < 7; i++) { float a = i * 2.4f, y = i / 7.f; x.put(BALL, makeInst(sized(t * euler({0, 0, 0}, {std::sin(a) * .2f * (1.2f - y), y * .4f - .2f, std::cos(a) * .2f * (1.2f - y)}), {.17f, .17f, .17f}), rules::grows(g.who) ? (i % 2 ? Tint(0xe8405a) : Tint(0xc02a48)) : i % 2 ? Tint(0x8a4ae0) : Tint(0x6a35c0), .25f, .8f)); } for (float q : {-1.f, 1.f}) x.put(BALL, makeInst(sized(t * euler({0, 0, q * .5f}, {q * .15f, .36f, 0}), {.17f, .04f, .09f}), Tint(0x6fcf4a))); x.puff(b.pos + V3{0, .2f, 0}, .9f, rules::grows(g.who) ? Tint(.9f, .25f, .3f) : Tint(.5f, .25f, .9f), .3f, true); }
  for (auto &s : g.shots) { if (s.look == STAR) { const Xf t = facing(s.vel, s.pos) * euler({0, 0, g.time * 11}); for (int i = 0; i < 5; i++) { const float a = i * TAU / 5; x.put(SPIKE, makeInst(sized(t * euler({0, 0, -a}, {std::sin(a) * .42f, std::cos(a) * .42f, 0}), {.3f, .95f, .2f}), s.tint, .6f, .6f)); } x.put(BALL, makeInst(sized(t, {.36f, .36f, .3f}), Tint(0xf4e8ff), .5f)); x.puff(s.pos, 1.3f, s.tint, .25f, true); x.puff(s.pos - s.vel * .025f, 1, s.tint, .2f, true); } else if (s.look == BANANA) { const Xf t = sized(euler({g.time * 13, std::atan2(s.vel.x, s.vel.z), 0}, s.pos), {1.7f, 1.7f, 1.7f}); for (int i = 0; i < 5; i++) { const float a = (i - 2) * .42f, w = .3f - std::abs(i - 2) * .045f; x.put(BALL, makeInst(sized(t * euler({0, 0, a}, {std::sin(a) * .55f, .5f - std::cos(a) * .55f, 0}), {.21f, w * .62f, w * .62f}), s.tint, .35f, .6f)); } x.put(BOX, makeInst(sized(t * euler({0, 0, .9f}, {.5f, .24f, 0}), {.1f, .18f, .1f}), Tint(0x6e4a2e))); } else if (s.look == 2) { Xf t = sized(euler({0, g.time * 4, 0}, s.pos), {1.2f, 1.2f, 1.2f}); for (float q : {-1.f, 1.f}) x.put(BALL, makeInst(sized(t * euler({0, 0, 0}, {q * .13f, .08f, 0}), {.2f, .2f, .16f}), Tint(0xff4f8c), 1.2f, .5f)); x.put(SPIKE, makeInst(sized(t * euler({PI, 0, 0}, {0, -.16f, 0}), {.29f, .36f, .16f}), Tint(0xff4f8c), 1.2f)); } else if (s.look == 1) { x.put(BALL, makeInst(sized(facing(s.vel, s.pos), {s.r * .75f, s.r * .75f, s.r * 1.1f}), s.tint, .7f, .9f)); } else if (s.look == 3) x.put(CONE, makeInst(sized(facing(s.vel, s.pos) * euler({PI / 2, 0, 0}), {.09f, .95f, .09f}), s.tint, .35f, .4f)); else { Xf t = facing(s.vel, s.pos) * euler({0, 0, g.time * 12}); x.put(BALL, makeInst(sized(t, {.17f, .025f, .62f}), s.tint, .5f, .5f)); x.put(BALL, makeInst(sized(t * euler({0, 0, 0}, {0, 0, -.42f}), {.14f, .03f, .2f}), Tint(0x1f2a3a))); x.put(BOX, makeInst(sized(t, {.03f, .07f, 1.3f}), Tint(0xffffff), .6f)); x.puff(s.pos, .55f, Tint(0x5ab0d8), .5f, true); } }
  for (auto &s : g.spikes) { if (s.t < 0) continue; float q = s.t / s.life; if (s.look == 1) { float fall = 1 - smooth(0, .16f, q), a = 1 - smooth(.6f, 1, q); Xf t = euler({s.lean.z, 0, -s.lean.x}, s.pos + V3{0, s.h * .42f + fall * 16, 0}); x.put(SPIKE, makeInst(sized(t * euler({PI, 0, 0}), {s.w * a, s.h, s.w * a}), s.tint, 1.0f)); for (float side : {-1.f, 1.f}) x.put(BALL, makeInst(sized(t * euler({0, 0, side * .7f}, {side * .3f, s.h * .4f, 0}), V3{.42f, .07f, .2f} * a), Tint(0xc8f07a), .6f)); } else { float up = smooth(0, .12f, q) * (1 - smooth(.7f, 1, q)); if (up <= .01f) continue; V3 n = Vector3Normalize(s.lean + V3{0, 1, 0}); Xf t = euler({std::atan2(n.z, n.y), 0, -std::asin(n.x)}, s.pos + n * (s.h * up * .5f - .1f)); x.put(s.look >= 2 ? CONE : SPIKE, makeInst(sized(t, {s.w, s.h * up, s.w}), s.tint, s.look == 4 ? 1.6f : s.look >= 2 ? .4f : .05f, s.look == 3 ? .9f : .15f)); if (s.look == 3) x.put(BALL, makeInst(sized(euler({0, 0, 0}, s.pos + n * (s.h * up)), {s.w * .5f, s.w * .4f, s.w * .5f}), Tint(0xf4feff), .6f)); } }
  for (auto &b : g.bits) { float q = b.life / b.max; if (b.look == 0) x.puff(b.pos, b.size * (1.6f - q * .6f), b.tint, q * .5f, b.bright); else if (b.look == 2) x.puff(b.pos, b.size * q * 1.6f, b.tint, q, true); else { float s = b.size * std::min(1.f, q * 2.5f); x.put(b.look == 3 ? BOX : BEAD, makeInst(sized(euler({b.spin, b.spin * .7f, b.spin * .4f}, b.pos), b.look == 3 ? V3{s, s, s} : b.look == 4 ? V3{s * .28f, .012f, s} : V3{s * .5f, .02f, s}), b.tint, b.look == 1 ? .15f : 0)); } }
  // Paw stones: a grey stone with a paw that shines when it can be taken.
  for (auto &s : g.stones) { float d = flat(s.pos, h.pos); if (d > 110) continue; bool live = s.open && !s.found; float lift = live ? std::sin(g.time * 2) * .08f + .1f : 0; Xf t = euler({0, live ? g.time * .9f : .4f, 0}, s.pos + V3{0, lift, 0}); x.put(ROCK, makeInst(sized(euler({0, .6f, 0}, s.pos), {1.3f, .35f, 1.3f}), Tint(0x7d7a70))); x.put(BOX, makeInst(sized(t * euler({0, 0, 0}, {0, 1.35f, 0}), {1.5f, 1.8f, .42f}), Tint(0x9a968a))); Tint paw = live ? Tint(0xffc23a) : s.found ? Tint(0x8a6a2a) : Tint(0x55544c); float glow = live ? 1.1f : 0; for (float q : {-1.f, 1.f}) { x.put(BALL, makeInst(sized(t * euler({0, 0, 0}, {0, 1.12f, q * .2f}), {.36f, .3f, .08f}), paw, glow)); for (int i = 0; i < 4; i++) { float a = (i - 1.5f) * .52f; x.put(BALL, makeInst(sized(t * euler({0, 0, 0}, {std::sin(a) * .5f, 1.16f + std::cos(a) * .5f, q * .2f}), {.12f, .15f, .07f}), paw, glow)); } }
    if (live) x.fx(WALL, PILLAR, sized(euler({0, g.time, 0}, s.pos), {.9f, 22, .9f}), Tint(1.6f, 1.1f, .3f), .3f * (1 - smooth(70, 110, d)), 0, true); }
  if (!g.world.theme) { Xf hub = euler({0, PI / 4, 0}, g.world.mill); if (flat(g.world.mill, h.pos) < 330) { x.put(TUBE, makeInst(sized(hub * euler({PI / 2, 0, 0}, {0, 0, .6f}), {.45f, 2.2f, .45f}), Tint(0x5a3c28))); for (int i = 0; i < 4; i++) { Xf arm = hub * euler({0, 0, g.time * .55f + i * PI / 2}, {0, 0, 1.4f}); x.put(BOX, makeInst(sized(arm * euler({0, 0, 0}, {0, 4.2f, 0}), {.3f, 8.4f, .25f}), Tint(0x6a4428))); x.put(BOX, makeInst(sized(arm * euler({0, .22f, 0}, {.85f, 4.9f, 0}), {1.6f, 6.4f, .1f}), Tint(0xe8dcc0))); } } }
  for (V3 l : g.world.lamps) if (flat(l, h.pos) < 330) x.puff(l, 4.5f, g.world.wet ? Tint(1.3f, 1.4f, 1.6f) : Tint(1.6f, 1.2f, .6f), .5f, true);
}
static const char *const ANGLE_NAME[View::ANGLES] = {"Behind", "Close", "Far", "Above", "POV"};
View::Hand View::take(Vector2 p, bool fresh, bool down, const Game &g) {
  float u = unit(); if (!down) { if (hand == MOVE) { stickOn = false; stick = {0, 0}; } return hand = NOTHING; } if (!fresh) { if (hand == MOVE) pull(p); return hand; }
  if (CheckCollisionPointCircle(p, stickHome(), 92 * u)) { stickOn = true; stickAt = stickHome(); pull(p); return hand = MOVE; } if (CheckCollisionPointCircle(p, angleHome(), 42 * u)) { nextAngle(); return hand = ANGLE; } for (auto &b : buttons(g)) if (CheckCollisionPointCircle(p, {b.x, b.y}, b.r * 1.15f)) return hand = BUTTON; return hand = LOOK;
}
void View::pull(Vector2 p) { Vector2 d{(p.x - stickAt.x) / (56 * unit()), (p.y - stickAt.y) / (56 * unit())}; float m = std::max(1.f, std::hypot(d.x, d.y)); stick = {d.x / m, d.y / m}; }
/** Below .08 the camera is on the ground and looks up. */
void View::turnBy(float dx, float dy) { yaw -= dx; pitch = std::clamp(pitch + dy, angle == POV ? -.9f : -.24f, 1.25f); }
void View::nextAngle(int step) { angle = (angle + step + ANGLES) % ANGLES; pitch = std::array<float, ANGLES>{.34f, .2f, .42f, 1.05f, .3f}[angle]; zoom = 0; cam.position.y = 0; }
/** The fruit of each new land. */
const char *View::fruitOf(int who, int stage) { return who == rules::PENGUIN ? stage ? "fruit:icyfruit" : "fruit:frozenfruit" : who == rules::FOX ? stage ? "fruit:equatorfruit" : "fruit:desertfruit" : nullptr; }
void View::effects(Game &g, Gfx &x) {
  const auto &h = g.hero; auto flatAt = [&](V3 p, float r) { return sized(euler({0, 0, 0}, {p.x, p.y + .12f, p.z}), {r, 1, r}); };
  if (g.war.on && !g.war.over && angle != POV) {
    const float radius = 1.45f*g.size();
    x.fx(DISC, RING, flatAt({h.pos.x,g.world.height(h.pos.x,h.pos.z)+.04f,h.pos.z},radius), Tint(.1f,2.f,2.3f),.95f,0);
  }
  for (auto &s : g.spots) { if (s.look == 2) continue; /* The cactus: its spikes come up without a mark. */ float r = s.r; V3 n = Vector3Normalize({g.world.height(s.pos.x - .6f, s.pos.z) - g.world.height(s.pos.x + .6f, s.pos.z), 1.2f, g.world.height(s.pos.x, s.pos.z - .6f) - g.world.height(s.pos.x, s.pos.z + .6f)}); x.fx(DISC, RING, sized(euler({std::atan2(n.z, n.y), 0, -std::asin(n.x)}, s.pos + V3{0, .12f, 0}), {r, 1, r}), Tint(1.9f, .28f, .12f), .9f, s.t / s.time); }
  for (auto &e : g.enemies) if (e.state == Enemy::WIND) { const auto &k = KIND[e.kind]; if (k.act == A_HORNS || (e.boss() && e.pattern == 1)) { float len = k.dash * k.dashT * .8f, w = e.r() * 1.8f; x.fx(LANE, STRIP, sized(euler({0, e.yaw, 0}, e.pos + V3{0, .25f, 0}), {w, 1, len}), Tint(1.9f, .3f, .12f), e.wind * .7f, e.wind); } else if (e.boss() && e.pattern == 3) x.fx(DISC, RING, flatAt(e.pos, 4), Tint(1.9f, .4f, .1f), .8f, e.wind); V3 eye = e.pos + V3{0, k.h * .8f + e.lift(), 0}; x.puff(eye, .5f + e.wind * .7f, Tint(2, .5f, .15f), e.wind * .5f, true); }
  if (Enemy *t = g.target(); t && !t->hidden()) { float r = t->r() * 1.5f + .3f + std::sin(g.time * 6) * .08f; x.fx(DISC, RING, sized(euler({0, 0, 0}, t->pos + V3{0, .15f, 0}), {r, 1, r}), Tint(2, 1.6f, .3f), .9f, 0); V3 top = t->pos + V3{0, KIND[t->kind].h * (t->boss() ? 1.35f : 1) + t->lift() + 1.1f + std::sin(g.time * 6) * .1f, 0}; x.put(SPIKE, makeInst(sized(euler({PI, g.time * 3, 0}, top), {.2f, .4f, .2f}), Tint(0xffd23e), 1)); }
  for (auto &r : g.rings) { if (r.r <= .05f) continue; float q = clamp01(r.r / r.max), hgt = r.dmg > 0 ? .9f : .7f + r.max * .05f; Xf t = euler({0, 0, 0}, r.pos - V3{0, .1f, 0}); x.fx(WALL, SHOCK, sized(t, {r.r, hgt, r.r}), r.tint, 1, q * .8f, false, 1.5f); x.fx(WALL, SHOCK, sized(t, {r.r * .86f, hgt * .5f, r.r * .86f}), r.tint, .5f, q, true, .5f); }
  for (auto &s : g.slashes) { if (s.t < 0) continue; const Fighter *by = g.war.on && s.by != h.id ? g.fighter(s.by) : nullptr; const auto &o = by ? by->hero : h; Xf t = euler({0, o.yaw, 0}, o.pos) * euler(s.turn, s.pos); x.fx(ARC, SLASH, sized(t, {s.flip ? -s.size : s.size, 1, s.size}), s.tint, by ? .45f : angle == POV ? .3f : 1.f, s.t / s.life, false, 1.5f);
    if (!by && angle != POV && s.t < s.life*.7f) {
      float q = s.t/s.life, r = s.size*(.8f+.22f*q);
      Xf echo = t * euler({0,(s.flip ? 1.f : -1.f)*.24f,0},{0,.08f,0});
      x.fx(ARC,SLASH,sized(echo,{s.flip ? -r : r,.55f,r}),Tint(.4f,1.6f,2.2f),.55f*(1-q),q,false,1);
    } }
  flourish(g, x); for (auto &f : g.army) { g.trade(f); flourish(g, x); g.trade(f); }
}
/** What a signature move looks like around the hero that does it. */
void View::flourish(Game &g, Gfx &x) {
  const auto &h = g.hero;
  if (h.move == SIGN && g.who == rules::CAT) { // A thick vine with leaves and thorns that swings right round the cat.
    float k = h.t / h.time, reach = smooth(.22f, .44f, k) * (1 - smooth(.78f, 1, k)), sweep = mixf(-1.9f, 1.7f, smooth(.3f, .64f, k)); V3 from = h.pos + V3{0, 1.35f, 0} + ahead(h.yaw + sweep * .8f, .8f), last = from; constexpr int N = 26; if (reach > .02f) for (int i = 1; i <= N; i++) { float q = float(i) / N, a = h.yaw + sweep - (1 - smooth(.6f, .8f, k)) * q * q * 1.1f, d = q * 7.6f * reach; V3 p = from + ahead(a, d) + V3{0, std::sin(q * 7 - k * 16) * .32f * q + q * .3f, 0}; float w = mixf(.27f, .1f, q); Xf t = facing(p - last, (p + last) * .5f); float len = Vector3Distance(p, last); x.put(BOX, makeInst(sized(t, {w, w, len * 1.35f}), g.stage == rules::WATER ? (i % 2 ? Tint(0x2a8fd0) : Tint(0x6fdcf4)) : g.stage == rules::FIRE ? (i % 2 ? Tint(0xff6a1a) : Tint(0xffc23a)) : i % 2 ? Tint(0x3f8a35) : Tint(0x57a83f), g.stage == rules::FIRE ? 1.2f : .12f, g.stage == rules::WATER ? .9f : .15f)); if (i % 2 == 0) { float s = i % 4 ? 1.f : -1.f; x.put(BALL, makeInst(sized(t * euler({0, s * .9f, s * .3f}, {s * .3f, .05f, 0}), {.13f, .03f, .34f}), g.LEAF, .3f)); x.put(SPIKE, makeInst(sized(t * euler({0, 0, 0}, {0, w * .7f + .08f, 0}), {.05f, .24f, .05f}), Tint(0xe9ffb0), .3f)); } last = p; } if (reach > .3f) { x.put(ROCK, makeInst(sized(euler({k * 9, k * 7, 0}, last), {.34f, .34f, .34f}), Tint(0xc8f07a), 1.1f)); x.puff(last, 1.2f, g.LEAF, .7f, true); }
  }
  if (h.move == SIGN && g.who == rules::ELEPHANT) { // The boulder: out of the ground, over the head, down.
    float k = h.t / h.time, a = smooth(.2f, .45f, k), b = smooth(.52f, .61f, k); if (k > .12f && k < .615f) { V3 p = Vector3Lerp(Vector3Lerp({0, -.5f + smooth(.12f, .2f, k) * .6f, 1.9f}, {0, 4.35f, .35f}, a), {0, .7f, 3.4f}, b * b); p.y += std::sin(a * PI) * .3f; p.z += std::sin(a * PI) * .8f + std::sin(b * PI) * .7f; V3 w = h.pos + ahead(h.yaw, p.z) + V3{0, p.y, 0}; Xf t = euler({a * 1.4f + b * 1.6f, h.yaw, 0}, w); x.put(ROCK, makeInst(sized(t, {1.15f, 1.0f, 1.1f}), g.stage == rules::WATER ? Tint(0x3a9ad8) : g.stage == rules::FIRE ? Tint(0xff5a1a) : Tint(0x8f9188), g.stage == rules::FIRE ? .9f : 0, g.stage == rules::WATER ? .9f : .15f)); for (int i = 0; i < 3; i++) x.put(ROCK, makeInst(sized(t * euler({i * 2.f, i * 1.3f, 0}, {std::sin(i * 2.1f) * .7f, .35f - i * .3f, std::cos(i * 2.1f) * .7f}), {.5f, .42f, .5f}), i % 2 ? Tint(0x7a5a38) : Tint(0xa3a59b))); x.put(BALL, makeInst(sized(t * euler({0, 0, 0}, {0, .55f, 0}), {.8f, .5f, .75f}), g.stage == rules::WATER ? Tint(0xd8fbff) : g.stage == rules::FIRE ? Tint(0xffc23a) : Tint(0x6fa344), g.stage == rules::FIRE ? 1.2f : 0)); }
  }
  if (h.move == SIGN && g.who == rules::DOG) { // Two rows of golden teeth run ahead of the dog and snap shut.
    float k = h.t / h.time, on = smooth(.18f, .34f, k) * (1 - smooth(.78f, 1, k)), shut = smooth(.5f, .58f, k), wide = mixf(1.05f, .06f, shut); V3 at0 = h.pos + V3{0, 1.45f, 0} + ahead(h.yaw, 1.5f); for (float q : {-1.f, 1.f}) { Xf jaw = euler({0, h.yaw, 0}, at0) * euler({-q * wide * .55f, 0, 0}, {0, 0, -1}); for (int i = 0; i < 11; i++) { float a = (i - 5) * .27f, big = i == 2 || i == 8 ? 1.5f : 1; V3 p{std::sin(a) * 1.75f, q * .5f * big * .5f, std::cos(a) * 2.5f}; x.put(CONE, makeInst(sized(jaw * euler({q > 0 ? PI : 0, 0, 0}, p), V3{.24f, 1.0f * big, .24f} * on), g.stage == rules::WATER ? (i % 2 ? Tint(0x7ae8ff) : Tint(0xe4fbff)) : i % 2 ? Tint(0xffd24a) : Tint(0xffeaa8), .75f, .6f)); if (i < 10) { float b = a + .135f; x.put(BALL, makeInst(sized(jaw * euler({0, b, 0}, {std::sin(b) * 1.75f, q * .72f, std::cos(b) * 2.5f}), V3{.34f, .2f, .24f} * on), Tint(0xd9822a), .45f, .6f)); } } }
    x.puff(at0 + ahead(h.yaw, .8f), 2.6f * on, g.aura(), .4f, true);
  }
  if (h.move == SIGN && g.who == rules::DRAGONET) { // The star grows between its hands until it is hurled.
    const float k = h.t / h.time, on = smooth(.14f, .44f, k) * (1 - smooth(.47f, .5f, k)), z = g.size(); if (on > .02f) { const V3 c = h.pos + ahead(h.yaw, 1.15f * z) + V3{0, 2.2f + 2.1f * z, 0}; const Xf t = euler({0, h.yaw, 0}, c) * euler({0, 0, k * 26}); for (int i = 0; i < 5; i++) { const float a = i * TAU / 5; x.put(SPIKE, makeInst(sized(t * euler({0, 0, -a}, V3{std::sin(a), std::cos(a), 0} * (.55f * on * z)), V3{.36f, 1.25f, .26f} * (on * z)), i % 2 ? Tint(0x5ad0f0) : Tint(0x9a62ff), .55f, .6f)); } x.put(BALL, makeInst(sized(t, V3{.42f, .42f, .4f} * (on * z)), Tint(0xf4e8ff), .5f)); x.puff(c, 1.9f * on * z, Tint(.5f, .25f, 1.2f), .3f, true); }
  }
  if (h.move == SIGN && g.who == rules::UNICORN) { // The rainbow: six bands side by side, as wide as a road, in one great arch from the tip of the horn.
    static const Tint BOW[6] = {0xff4a62, 0xff9a3c, 0xffe04a, 0x55d468, 0x46a8ff, 0xa26cff}; const float k = h.t / h.time, z = g.size(), reach = smooth(.42f, .54f, k), on = smooth(.42f, .46f, k) * (1 - smooth(.82f, .92f, k)); constexpr int N = 20;
    if (on > .02f) { const V3 from = h.pos + ahead(h.yaw, .9f * z) + V3{0, 3 * z, 0}, side = ahead(h.yaw + PI / 2, 1); V3 end = h.pos + ahead(h.yaw, g.me().sign.reach); end.y = g.world.height(end.x, end.z) + .15f; auto way = [&](float q, float c) { const float wide = (.25f + .75f * smooth(0, .3f, q)) * .58f * on; return Vector3Lerp(from, end, q) + V3{0, std::sin(q * PI) * 2.2f + std::sin(q * 12 - g.time * 22 + c) * .06f, 0} + side * ((c - 2.5f) * wide); }; for (int i = 0; i < N; i++) { const float q0 = float(i) / N * reach, q1 = float(i + 1) / N * reach; for (int c = 0; c < 6; c++) { const V3 a = way(q0, float(c)), b = way(q1, float(c)); x.put(BOX, makeInst(sized(facing(b - a, (a + b) * .5f), {(.25f + .75f * smooth(0, .3f, q0)) * .6f * on, .14f, Vector3Distance(a, b) * 1.12f}), BOW[c], .75f + .25f * std::sin(q0 * 18 - g.time * 26), .6f)); } } x.puff(from, 1.3f * on, Tint(2.2f, 2, 1.8f), .5f, true); x.puff(way(reach, 2.5f), 2.6f * on, Tint(1.8f, 1.4f, 2.2f), .4f, true); }
  }
  if (h.move == SIGN) { float k = h.t / h.time, on = smooth(0, .15f, k) * (1 - smooth(.8f, 1, k)); x.puff(h.pos + V3{0, 1.2f, 0}, 2.4f * on, g.aura(), .3f, true); }
}
/** What belongs to a scene between two worlds: the hole, the shaft through the rock, and the fire dog. */
void View::shaft(Game &g, Gfx &x) {
  if (trip.hole > .02f) { const V3 c = trip.holeAt; const float r = 1.5f * trip.hole; x.put(BALL, makeInst(sized(euler({0, 0, 0}, c + V3{0, .02f, 0}), {r, .07f, r}), Tint(0x120a08))); x.puff(c + V3{0, .2f, 0}, r * 1.5f, Tint(2.2f, .7f, .15f), .45f, true); for (int i = 0; i < 13; i++) { const float a = i * TAU / 13, q = .34f + (i * 7 % 5) * .07f; V3 p = c + ahead(a, r + .15f); p.y = g.world.height(p.x, p.z) + .05f; x.put(ROCK, makeInst(sized(euler({a, i * 1.3f, 0}, p), V3{q * 1.3f, q, q} * std::min(1.f, trip.hole * 1.6f)), i % 2 ? Tint(0x7a5a3c) : Tint(0x9a7a52))); } }
  if (trip.ballR > 0) { // Close enough to walk on, so it is made of many pieces.
    const float R = trip.ballR; x.put(BALL, makeInst(sized(euler({0, 0, 0}, trip.ball), {R, R, R}), trip.hot ? Tint(1.0f, .42f, .06f) : Tint(0xb9bcc8), trip.hot ? 1.5f : .12f, .02f));
    for (int i = 0; i < 70; i++) { const float up = 1 - 2 * (i + .5f) / 70, a = i * 2.39996f, flatR = std::sqrt(1 - up * up), big = R * (.05f + .09f * std::fabs(std::sin(i * 12.9f))); const V3 n{flatR * std::sin(a), up, flatR * std::cos(a)}; const Xf at = euler({std::acos(up), 0, 0}, {0, 0, 0}); const Xf lie = euler({0, a, 0}, trip.ball + n * (R * .997f)) * at; if (trip.hot) { const float beat = 1 + .25f * std::sin(g.time * 3 + i); x.put(BALL, makeInst(sized(lie, {big * 1.5f * beat, R * .012f, big * beat}), i % 2 ? Tint(1.0f, .75f, .2f) : Tint(.95f, .22f, .03f), 1.6f)); } else { x.put(BALL, makeInst(sized(lie, {big, R * .012f, big}), Tint(0xd6d8e0), .12f)); x.put(BALL, makeInst(sized(lie, {big * .78f, R * .017f, big * .78f}), Tint(0x8a8d9c), .08f)); } }
    if (trip.hot) for (int i = 0; i < 3; i++) x.puff(trip.ball, R * (2.5f + i * .5f), Tint(1.5f, .6f, .15f), .16f, true);
  }
  if (trip.rival > 0) { HeroBody &b = heroOf(rules::DOG, rules::FIRE, 0); b.pose(g.time, 0, 0, 0, 1, false, false, WAVE, std::fmod(g.time * .7f, 1.f)); b.rig.draw(x, euler({0, trip.rivalYaw, 0}, trip.rivalAt), 0, .12f); }
  if (!trip.tunnel) return; const V3 c = g.hero.pos; constexpr float GAP = 2.7f; constexpr int ROWS_ = 18, ROUND_ = 11; const float whole = GAP * ROWS_; for (int k = 0; k < ROWS_; k++) { const float y = std::fmod(k * GAP + trip.rush, whole) - whole * .62f; for (int i = 0; i < ROUND_; i++) { const int n = k * 31 + i * 17; const float a = (i + (k % 2) * .5f) * TAU / ROUND_, far = 10.2f + (n % 5) * .22f, hot = clamp01(.2f + trip.depth * .8f - (y + 8) * .03f); const Tint rock = blend(Tint(n % 3 ? 0x7a5a44 : 0x8f7058), Tint(0x8a3a22), hot * .7f); x.put(ROCK, makeInst(sized(euler({n * .7f, n * 1.3f, n * .4f}, c + ahead(a, far) + V3{0, y, 0}), {3.3f, 2.5f + (n % 4) * .3f, 3.1f}), rock)); if (n % 7 == 0) { const V3 p = c + ahead(a + .25f, 7.9f) + V3{0, y + .8f, 0}; x.put(SPIKE, makeInst(sized(euler({n * 1.f, a, 1.2f}, p), {.5f, 1.5f, .5f}), Tint(0xff7a2a), 1.1f)); x.puff(p, 1.8f, Tint(2.2f, .7f, .15f), .5f, true); } } }
  for (int i = 0; i < 6; i++) x.puff(c - V3{std::sin(i * 1.1f) * 3, 15.f, std::cos(i * 1.1f) * 3}, 8, Tint(2.4f, .8f, .15f), .35f + trip.depth * .4f, true);
}
/** The words of a scene, the dark between two pictures, and the button to skip it. */
void View::caption() const {
  const float u = unit(), W = float(GetScreenWidth()), H = float(GetScreenHeight()); if (trip.fade > 0) DrawRectangle(0, 0, int(W) + 1, int(H) + 1, Fade({5, 10, 14, 255}, clamp01(trip.fade))); if (!trip.text.empty()) { if (trip.big) text(trip.text.c_str(), W / 2, H * .2f, 54, {255, 236, 140, 255}); else { const float w = boldWide(trip.text, 22) + 56 * u, y = H - 96 * u; DrawRectangleRounded({W / 2 - w / 2, y - 25 * u, w, 50 * u}, 1, 12, {8, 26, 33, 190}); bold(trip.text, W / 2 - w / 2 + 28 * u, y, 22, {255, 248, 236, 255}); } }
  const Rectangle r = skipHome(); const bool over = CheckCollisionPointRec(GetMousePosition(), r); DrawRectangleRounded({r.x, r.y + 4 * u, r.width, r.height}, 1, 10, {20, 36, 43, 140}); DrawRectangleRounded(r, 1, 10, over ? Color{255, 216, 77, 255} : Color{255, 248, 236, 255}); bold("Skip", r.x + (r.width - boldWide("Skip", 18)) / 2, r.y + r.height / 2, 18, {20, 36, 43, 255});
}
void View::draw(Game &g, Gfx &x, float dt, const Settings &s, bool touch, bool hideHud) {
  if (dt > 0) notice(g);
  g.pal.side = ahead(yaw - PI / 2, 2.3f) + ahead(yaw + PI, .9f); const auto &h = g.hero; Enemy *b = g.boss(); float want = std::array<float, ANGLES>{g.war.on ? 15.f : b ? 12.5f : 9.5f, 5.2f, 17, 17, 9.5f}[angle]; const float grown = g.size(), more = std::max(0.f, grown - 1); want = std::max(3.5f, want * (1 + more * .45f) + zoom); const float tilt = std::max(0.f, .08f - pitch); dist += (want - dist) * std::min(1.f, dt * 4); V3 look = h.pos + V3{0, 1.7f + more * 1.5f, 0}; // The chase view looks down over the squad while keeping the manual angles intact.
  const float elevation = pitch + (g.war.on && angle == BEHIND ? .19f*(1-smooth(.5f,1.f,pitch)) : 0.f);
  V3 off{std::sin(yaw)*std::cos(elevation), std::sin(elevation), std::cos(yaw)*std::cos(elevation)}; float d = g.world.clear(look, off, dist); const V3 eyes = h.pos + V3{0, (g.who == rules::GIRAFFE ? 3.3f : g.who == rules::TREX ? 2.35f * grown : g.who == rules::DRAGONET ? (2.3f + g.age() * .2f) * grown : g.who == rules::TRICERA ? 2.25f * grown : g.who == rules::UNICORN ? 2.4f * grown : 2.3f) + (h.swim ? .25f : 0.f), 0} + ahead(yaw + PI, g.who == rules::ELEPHANT ? .45f : rules::grows(g.who) ? .55f * grown : .3f); V3 p = look + off * d; if (angle == CLOSE) { V3 side = ahead(yaw + PI / 2, .85f); p += side; look += side; } look.y += tilt * d * 1.15f; p.y = std::max(p.y, std::max(g.world.height(p.x, p.z), World::LIQUID) + .7f);
  if (plain) { const float a = h.yaw - .5f + .08f * std::sin(g.time * .2f), far = rules::grows(g.who) ? std::max(1.05f, grown * 1.2f) : g.who == rules::GIRAFFE ? 1.25f : g.who == rules::ELEPHANT ? 1.1f : 1.f; const V3 side = ahead(a + PI / 2, 1); g.pal.pos = h.pos - side * (1.9f * far) + ahead(a, .7f); g.pal.pos.y = std::max(g.world.height(g.pal.pos.x, g.pal.pos.z), World::LIQUID - .75f); g.pal.yaw = a + .2f; if (rules::family(g.who) && !g.war.on) { g.pal.pos = h.pos + V3{0, 2.2f * grown, 0}; g.pal.yaw = h.yaw; } look = h.pos + V3{0, 1.75f * far, 0} - side * (2.5f * far); p = look + ahead(a, 7 * far) + V3{0, .5f, 0}; p.y = std::max(p.y, std::max(g.world.height(p.x, p.z), World::LIQUID) + .7f); }
  cam.fovy = angle == POV && !plain ? 74.f : 58.f; if (angle == POV && !plain) { float a = pitch - .3f; p = eyes; look = p + V3{-std::sin(yaw) * std::cos(a), -std::sin(a), -std::cos(yaw) * std::cos(a)} * 6.f; cam.position.y = 0; } if (cam.position.y == 0) { cam.position = p; cam.target = look; dist = want; } if (trip.on) { cam.fovy = 58; p = cam.position = trip.from; look = cam.target = trip.look; dist = want; } if (g.war.over && g.war.on && !plain && !trip.on && s.shake && angle == BEHIND) {
    // Ease up and around the whole party for the victory fireworks.
    float amount = smooth(0,3,g.war.cheer);
    float sweep = yaw + 1.8f*smooth(0,11,g.war.cheer);
    V3 end = look + ahead(sweep, 16 + 4*amount) + V3{0,10,0};
    p = Vector3Lerp(p,end,amount);
  }
  float q = 1 - std::exp(-dt * 13); cam.position = Vector3Lerp(cam.position, p, q); cam.target = Vector3Lerp(cam.target, look, 1 - std::exp(-dt * 18)); Camera3D c = cam;
  if (s.shake && !trip.on && !plain && angle == BEHIND) {
    float phase = clamp01(h.t/h.time);
    if (h.move == SIGN) c.fovy += 4*smooth(.14f,.44f,phase)*(1-smooth(.44f,.96f,phase));
    if (g.war.on) c.fovy += 3*smooth(0,1.6f,g.war.flash);
  }
  if (s.shake) { float a = g.trauma * g.trauma; c.position += V3{std::sin(g.time * 71), std::sin(g.time * 83 + 1), std::sin(g.time * 77 + 2)} * (a * .55f); c.target += V3{std::sin(g.time * 67 + 3), std::sin(g.time * 91), 0} * (a * .3f); }
  frame = dt > 0 ? dt : 1 / 240.f; scene(g, x); effects(g, x); for (int i = 0; i < 46; i++) { auto wrap = [](float a) { return a - std::floor(a); }; V3 o{wrap(i * .618f + g.time * .012f + std::sin(g.time * .3f + i) * .01f - h.pos.x / 34) - .5f, wrap(i * .377f + g.time * .015f) * .22f, wrap(i * .739f - h.pos.z / 34) - .5f}; if (g.element()) o.y = wrap(i * .377f + g.time * (.09f + (i % 4) * .02f)) * .3f - .02f; V3 q = V3{h.pos.x, h.pos.y, h.pos.z} + o * 34.f; /* Bubbles and embers rise. */ x.puff(q, .05f + (i % 3) * (g.element() ? .04f : .015f), g.world.wet ? Tint(.9f, 1.5f, 1.7f) : g.world.hot ? Tint(2.6f, .8f, .15f) : Tint(1.6f, 1.25f, .7f), .35f + .3f * std::sin(g.time * 1.3f + i * 2), true); } Light l = g.world.lightAt(h.pos); l.dark = g.dark; if (g.war.flash > 0) { const float q = std::min(1.f, g.war.flash) * .5f; l.sky = Tint(l.sky.r * (1 + q), l.sky.g * (1 + q * .8f), l.sky.b * (1 + q * .4f)); } if (trip.space) { l.top = Tint(0x04031c); l.mid = Tint(0x120f48); l.low = l.fog = Tint(0x2a2478); l.sun = Tint(1.1f, 1.15f, 1.5f); l.sky = Tint(.5f, .55f, .95f); } if (trip.tunnel) { l.sky = Tint(1.5f, 1.0f, .72f); l.ground = Tint(1.9f, .7f, .25f); l.fog = blend(Tint(0x3a2018), Tint(0xb04a1c), trip.depth); l.fogDensity = .022f; l.wet = 0; } x.render(c, l, g.time, h.pos, h.pos, s.shadows, s.glow); if (trip.on) { caption(); return; }
  if (plain || hideHud) return;
  if (g.war.on && g.war.over) {
    float u = unit(), mid = GetScreenWidth()*.5f;
    float alpha = smooth(0,.8f,g.war.cheer);
    DrawRectangleGradientV(0,0,GetScreenWidth(),int(205*u),Fade({6,15,40,255},alpha),BLANK);
    text("VICTORY",mid,53*u,58,Fade({255,218,98,255},alpha));
    text("All seven waves cleared",mid,105*u,27,Fade(WHITE,alpha));
    return;
  }
  for (auto &e : g.enemies) if (!e.boss() && e.hp < e.maxHp) { V3 t = e.pos + V3{0, KIND[e.kind].h + e.lift() + .55f, 0}; if (Vector3DotProduct(t - c.position, c.target - c.position) < 0) continue; Vector2 v = GetWorldToScreen(t, c); float w = 54 * unit(); DrawRectangleRounded({v.x - w / 2 - 2, v.y - 2, w + 4, 9 * unit() + 4}, 1, 6, {10, 20, 14, 170}); DrawRectangleRounded({v.x - w / 2, v.y, w * clamp01(e.hp / e.maxHp), 9 * unit()}, 1, 6, {255, 96, 80, 255}); }
  for (auto &f : g.army) { if (f.hero.hp >= .65f*f.mine.hp || f.hero.down > 0) continue; V3 t = f.hero.pos + V3{0, rules::grows(f.who) ? 5.6f : f.who == rules::GIRAFFE ? 4.6f : 3.5f, 0}; if (flat(t, h.pos) > 45 || Vector3DotProduct(t - c.position, c.target - c.position) < 0) continue; Vector2 v = GetWorldToScreen(t, c); const float w = 46 * unit(), part = clamp01(f.hero.hp / f.mine.hp); DrawRectangleRounded({v.x - w / 2 - 2, v.y - 2, w + 4, 6 * unit() + 4}, 1, 6, {10, 20, 14, 150}); if (part > .02f) DrawRectangleRounded({v.x - w / 2, v.y, w * part, 6 * unit()}, 1, 6, {120, 220, 110, 235}); }
  for (auto &n : g.notes) { V3 t = n.pos + V3{0, n.t * 1.6f, 0}; if (Vector3DotProduct(t - c.position, c.target - c.position) < 0) continue; Vector2 v = GetWorldToScreen(t, c); float pop = 1 + .7f * (1 - smooth(0, .15f, n.t)); text(n.text.c_str(), v.x, v.y, 30 * n.size * pop, Fade(n.color, 1 - smooth(.6f, 1, n.t))); }
  if (g.war.on && angle != POV) {
    float u = unit();
    Vector2 v = GetWorldToScreen(h.pos + V3{0,eyes.y-h.pos.y+1.15f,0},c);
    for (float r : {14.f,10.f}) {
      float top = v.y - r*u;
      DrawTriangle({v.x-r*u,top},{v.x,v.y+r*u*.3f},{v.x+r*u,top},
                   r > 10 ? Color{6,24,40,255} : Color{76,255,250,255});
    }
  }
  hud(g, touch);
}

void View::text(const char *t, float x, float y, float size, Color c, bool middle) const { size *= unit(); Vector2 m = MeasureTextEx(font, t, size, 0), p{middle ? x - m.x / 2 : x, y - m.y / 2}; float o = std::max(1.f, size * .035f); for (int i = 0; i < 8; i++) DrawTextEx(font, t, {p.x + std::sin(i * .785f) * o, p.y + std::cos(i * .785f) * o}, size, 0, Fade({8, 12, 14, 255}, c.a / 255.f * .45f)); DrawTextEx(font, t, p, size, 0, c); }
std::array<View::Button, View::BUTTONS> View::buttons(const Game &g) const {
  float u = unit(), W = float(GetScreenWidth()), H = float(GetScreenHeight()); const auto &h = g.hero; const auto &m = g.me(); bool p = pad != NO_PAD; return {{{W - 105 * u, H - 105 * u, 62 * u, g.moveName(rules::FIRST, false), p ? name(2) : "J", h.wait, m.first.wait, {120, 200, 84, 255}, true}, {W - 228 * u, H - 176 * u, 48 * u, g.moveName(rules::SECOND, false), p ? name(3) : "K", h.wave, m.second.wait, {52, 170, 160, 255}, h.wave <= 0}, {W - 112 * u, H - 240 * u, 54 * u, m.sign.label, p ? name(5) : "L", h.big, m.sign.wait, {230, 170, 40, 255}, h.big <= 0}, {W - 236 * u, H - 66 * u, 46 * u, "Jump", p ? name(0) : "Space", 0, 1, {90, 140, 220, 255}, true}, {W - 332 * u, H - 104 * u, 36 * u, g.moveName(rules::DODGE, false), p ? name(1) : "Shift", h.roll, .85f, {150, 110, 210, 255}, h.roll <= 0}}};
}
/** Buttons by place: 0 bottom, 1 right, 2 left, 3 top, 4 and 5 shoulders, 6 and 7 triggers. */
const char *View::name(int b) const { static const char *N[3][8] = {{"A", "B", "X", "Y", "LB", "RB", "LT", "RT"}, {"B", "A", "Y", "X", "L", "R", "ZL", "ZR"}, {"Cross", "Circle", "Square", "Triangle", "L1", "R1", "L2", "R2"}}; return N[std::max(0, int(pad) - 1)][b]; }
void View::help(const Game &g) const {
  const auto &m = g.me(); const char *const first = g.moveName(rules::FIRST, true), *const second = g.moveName(rules::SECOND, true), *const roll = g.has(rules::DODGE) ? "Roll out of the way" : "???";
  float u = unit(), W = float(GetScreenWidth()), H = float(GetScreenHeight()); DrawRectangle(0, 0, int(W), int(H), {6, 16, 10, 190}); text(pad ? "Controller" : "Keyboard and mouse", W / 2, H * .12f, 46, {255, 236, 140, 255});
  const char *const keys[][2] = {{"W A S D", "Move, or drag the joystick"}, {"Drag, or Q and E", "Look around, up and down"}, {"V", "Camera angle, also from the eyes"}, {"Space", "Jump, and land on enemies"}, {"J or its button", first}, {"K or its button", second}, {"L or its button", TextFormat("%s, the signature move", m.sign.name)}, {"Shift", roll}, {"F", "Pick a target, or let go"}, {"B or its button", "Watch an ad for a boost, when one is offered"}, {"I", "Index"}, {"Tab", "This page"}, {"Esc", "Menu"}}; std::string p[][2] = {{"Left stick", "Move, a little push walks"}, {"Left stick press", "Keep running"}, {"Right stick", "Turn the camera"}, {"Right stick press", "Camera behind you"}, {name(0), "Jump, and land on enemies"}, {std::string(name(1)) + " or " + name(4), roll}, {name(2), first}, {name(3), second}, {std::string(name(5)) + " or " + name(7), std::string(m.sign.name) + ", the signature move"}, {name(6), "Hold to keep a target"}, {"D-pad left, right", "Other target"}, {"D-pad up", "Camera angle, also from the eyes"}, {"D-pad down", "Watch an ad for a boost, when one is offered"}, {pad == SWITCH ? "Minus" : "Back", "This page"}, {pad == SWITCH ? "Plus" : "Start", "Menu"}};
  int n = pad ? 15 : 13; for (int i = 0; i < n; i++) { float y = H * .2f + i * (pad ? 34 : 39) * u; text(pad ? p[i][0].c_str() : keys[i][0], W / 2 - 330 * u, y, 24, {170, 235, 130, 255}, false); text(pad ? p[i][1].c_str() : keys[i][1], W / 2 - 40 * u, y, 24, WHITE, false); }
  if (g.skills[g.who] != (1 << rules::SKILLS) - 1) text("??? are hidden moves. Play and find out how to get them.", W / 2, H * .95f, 21, {214, 190, 255, 255});
}
void View::hud(Game &g, bool touch) {
  { const Vector2 p = pauseHome(); const float u = unit(); DrawCircleV({p.x, p.y + 3 * u}, 24 * u, {20, 36, 43, 140}); DrawCircleV(p, 24 * u, {255, 248, 236, 255}); for (float q : {-7.f, 2.f}) DrawRectangleRec({p.x + q * u, p.y - 9 * u, 5 * u, 18 * u}, {20, 36, 43, 255}); }
  using namespace rules; const auto &h = g.hero; float u = unit(), W = float(GetScreenWidth()), H = float(GetScreenHeight()); auto bar = [&](float x, float y, float w, float t, float v, Color a, Color b) { DrawRectangleRounded({x - 3 * u, y - 3 * u, w + 6 * u, t + 6 * u}, 1, 10, {10, 24, 16, 190}); if (v > .01f) { DrawRectangleRounded({x, y, std::max(t, w * v), t}, 1, 10, a); DrawRectangleRounded({x + t * .3f, y + t * .16f, std::max(t, w * v) - t * .6f, t * .26f}, 1, 6, b); } };
  if (h.hp < g.me().hp * .3f) { float a = .25f + .15f * std::sin(g.time * 6); int e = int(H * .22f); DrawRectangleGradientV(0, 0, int(W), e, Fade(RED, a), Fade(RED, 0)); DrawRectangleGradientV(0, int(H) - e, int(W), e, Fade(RED, 0), Fade(RED, a)); }
  if (g.war.on) {
    DrawRectangleRounded({12*u,10*u,420*u,110*u},.2f,6,{7,19,37,209});
    for (int i = 0; i < War::WAVES; ++i)
      DrawRectangleRec({(24+i*56)*u,104*u,51*u,5*u},i < g.war.wave ? Color{70,231,216,255} : i == g.war.wave ? GOLD : Color{77,95,115,255});
  }
  float hp = clamp01(h.hp / g.me().hp); bar(24 * u, 24 * u, 300 * u, 15 * u, hp, hp > .3f ? Color{126, 176, 88, 255} : Color{206, 68, 58, 255}, {255, 255, 255, 50}); text(TextFormat("%.0f / %.0f", h.hp > 0 ? std::max(1.f, std::round(h.hp)) : 0.f, std::round(g.me().hp)), 372 * u, 31 * u, 19, WHITE); if (g.war.on) { int up = h.down <= 0; for (auto &f : g.army) up += f.hero.down <= 0; text(TextFormat("%s, wave %i of %i", g.title().c_str(), g.war.wave + 1, War::WAVES), 24 * u, 62 * u, 19, WHITE, false); text(TextFormat("Enemies left %i    Heroes standing %i of %i", int(g.enemies.size() + g.war.line.size()), up, int(g.army.size()) + 1), 24 * u, 86 * u, 17, {255, 214, 120, 255}, false); } else text(g.bossDone && g.lastPart() ? TextFormat("%s saved!", g.world.names[0]) : TextFormat("%s, level %i of %i", g.title().c_str(), g.level, g.part().bossLevel), 24 * u, 62 * u, 19, WHITE, false); if (!g.war.on) text(TextFormat("Paw stones %i of %i", g.found, int(g.stones.size())), 24 * u, 86 * u, 17, {255, 214, 120, 255}, false);
  { // The whole land in a small round map. North is up.
    if (mapOf != g.world.version) { mapOf = g.world.version; if (mapT.id) UnloadTexture(mapT); mapT = {}; } if (!mapT.id) { Image m{(void *)g.world.map.data(), World::MAP, World::MAP, 1, PIXELFORMAT_UNCOMPRESSED_R8G8B8A8}; mapT = LoadTextureFromImage(m); SetTextureFilter(mapT, TEXTURE_FILTER_BILINEAR); } float R = 72 * u, x = W - R - 20 * u, y = R + 20 * u; auto spot = [&](V3 p) { return Vector2{x + p.x / World::EDGE * R, y + p.z / World::EDGE * R}; };
    DrawCircleV({x, y}, R + 4 * u, {10, 24, 16, 190}); float in = World::MAP * (.5f - World::EDGE / 700); DrawTexturePro(mapT, {in, in, World::MAP - in * 2, World::MAP - in * 2}, {x - R, y - R, R * 2, R * 2}, {0, 0}, 0, WHITE); DrawRing({x, y}, R - 1 * u, R + 3 * u, 0, 360, 72, {236, 214, 160, 230});
    for (auto &s : g.stones) if (s.found || s.camp >= 0) { Vector2 p = spot(s.pos); DrawCircleV(p, 4.2f * u, {10, 14, 18, 200}); DrawCircleV(p, 3 * u, s.found ? Color{130, 220, 110, 255} : s.open ? Color{255, 214, 80, 255} : Color{236, 96, 72, 255}); } if (Enemy *b = g.boss()) DrawCircleV(spot(b->pos), 5 * u, {255, 60, 60, 255}); if (g.hunting() && g.nest.on) DrawCircleV(spot(g.nest.pos), (5 + std::sin(g.time * 6)) * u, {255, 226, 90, 255});
    if (g.war.on) { for (auto &e : g.enemies) DrawCircleV(spot(e.pos), (e.boss() ? 4 : 2.2f) * u, {255, 80, 60, 255}); for (auto &f : g.army) DrawCircleV(spot(f.hero.pos), 2.4f * u, f.hero.down > 0 ? Color{150, 150, 150, 255} : Color{130, 230, 120, 255}); }
    Vector2 p = spot(h.pos); float a = h.yaw; DrawTriangle({p.x + std::sin(a) * 8 * u, p.y + std::cos(a) * 8 * u}, {p.x + std::sin(a + 2.5f) * 7 * u, p.y + std::cos(a + 2.5f) * 7 * u}, {p.x + std::sin(a - 2.5f) * 7 * u, p.y + std::cos(a - 2.5f) * 7 * u}, WHITE); text(g.world.names[g.place], x, y + R + 18 * u, 16, WHITE); }
  if (Enemy *b = g.boss()) { float w = std::min(460 * u, W * .36f); float center = g.war.on ? (W + 190*u)/2 : W/2; bar(center - w / 2, 52 * u, w, 11 * u, clamp01(b->hp / b->maxHp), b->angry ? Color{255, 90, 40, 255} : Color{214, 62, 78, 255}, {255, 255, 255, 80}); text(KIND[b->kind].name, center, 28 * u, 26, WHITE); }
  const auto all = buttons(g); for (auto &b : all) { // Dark glass. While it loads, the button is dark, a bright part fills up like a clock, and the seconds are counted down. Then it flashes.
    const int nr = int(&b - &all[0]); if ((nr == 0 && !g.has(rules::FIRST)) || (nr == 1 && !g.has(rules::SECOND)) || (nr == 4 && !g.has(rules::DODGE))) { // A hidden move: a dark button with a question mark. It flashes when the move is found.
      const float r = b.r * .92f; loaded[nr] = false; shine[nr] = 0; DrawCircleV({b.x, b.y}, r, {12, 10, 20, 170}); for (int i = 0; i < 12; i++) DrawRing({b.x, b.y}, r - 3 * u, r, i * 30.f, i * 30.f + 17, 6, {200, 180, 240, 130}); text("?", b.x, b.y, r / u * 1.05f, {214, 190, 255, 215}); continue; }
    const bool loading = b.wait > .02f && b.of > .8f; if (!loading && !loaded[nr]) shine[nr] = 1; loaded[nr] = !loading; shine[nr] = std::max(0.f, shine[nr] - frame * 2);
    if (loading) { float r = b.r * .92f, done = 1 - clamp01(b.wait / b.of); DrawCircleV({b.x, b.y}, r, {8, 10, 14, 205}); DrawCircleSector({b.x, b.y}, r - 6 * u, -90, -90 + 360 * done, 60, Fade(b.color, .55f)); DrawRing({b.x, b.y}, r - 7 * u, r, 0, 360, 60, {0, 0, 0, 150}); DrawRing({b.x, b.y}, r - 7 * u, r, -90, -90 + 360 * done, 60, {255, 226, 110, 255}); if (b.of > 1) { text(TextFormat(b.wait < 1 ? "%.1f" : "%.0f", b.wait < 1 ? b.wait : std::ceil(b.wait)), b.x, b.y - 5 * u, r / u * .78f, WHITE); text(b.label, b.x, b.y + r * .56f, 13, Fade(WHITE, .85f)); } else text(b.label, b.x, b.y, 14, Fade(WHITE, .7f)); if ((nr == 1 && h.next == WAVE) || (nr == 2 && h.next == SIGN)) DrawRing({b.x, b.y}, r + 2 * u, r + 6 * u, 0, 360, 60, WHITE); continue; }
    if (shine[nr] > 0) { float q = 1 - shine[nr]; DrawCircleV({b.x, b.y}, b.r * .92f, Fade(WHITE, shine[nr] * .7f)); DrawRing({b.x, b.y}, b.r * (.92f + q * .5f), b.r * (1.02f + q * .5f), 0, 360, 60, Fade({255, 236, 150, 255}, shine[nr])); }
    bool on = b.ready, full = on && &b == &all[2]; float r = b.r * .92f, left = clamp01(b.wait / b.of); Color tint = b.color; DrawCircleV({b.x, b.y}, r, {10, 14, 18, 150}); DrawCircleGradient({b.x, b.y}, r, Fade(tint, on ? .42f : .12f), Fade(tint, .04f)); DrawRing({b.x, b.y}, r - 3 * u, r, 0, 360, 60, {255, 255, 255, 40}); DrawRing({b.x, b.y}, r - 3 * u, r, -90, -90 + 360 * (1 - left), 60, on ? Color{236, 214, 160, 255} : Color{170, 180, 186, 220}); if (full) DrawRing({b.x, b.y}, r + 2 * u, r + (5 + 2 * std::sin(g.time * 6)) * u, 0, 360, 60, {255, 200, 90, 170}); text(b.label, b.x, b.y - (touch ? 0 : 7 * u), std::min(20.f, r / u * .42f), Fade(WHITE, on ? 1 : .5f)); if (!touch) text(b.key, b.x, b.y + 13 * u, 14, {236, 214, 160, 220}); }
  if (pad == NO_PAD) { // The joystick, always in its place and brighter while it is held.
    Vector2 c = stickOn ? stickAt : stickHome(); float r = 66 * u; auto white = [&](int on, int off) { return Color{255, 255, 255, (unsigned char)(stickOn ? on : off)}; }; DrawCircleV(c, r, {10, 24, 16, (unsigned char)(stickOn ? 120 : 80)}); DrawRing(c, r * .94f, r, 0, 360, 48, white(170, 95)); for (int i = 0; i < 4; i++) { float a = i * PI / 2; Vector2 o{std::cos(a), std::sin(a)}; auto p = [&](float f, float w) { return Vector2{c.x + o.x * r * f - o.y * r * w, c.y + o.y * r * f + o.x * r * w}; }; DrawTriangle(p(.7f, -.12f), p(.7f, .12f), p(.86f, 0), white(150, 120)); DrawTriangle(p(.7f, .12f), p(.7f, -.12f), p(.86f, 0), white(150, 120)); } DrawCircleV({c.x + stick.x * r * .62f, c.y + stick.y * r * .62f}, r * .42f, white(215, 135));
    Vector2 e = angleHome(); DrawCircleV(e, 38 * u, {20, 44, 40, 190}); DrawRing(e, 35.5f * u, 38 * u, 0, 360, 48, {255, 240, 190, 170}); DrawEllipse(int(e.x), int(e.y - 7 * u), 14 * u, 8.5f * u, WHITE); DrawCircleV({e.x, e.y - 7 * u}, 5.5f * u, {24, 46, 40, 255}); text(ANGLE_NAME[angle], e.x, e.y + 16 * u, 15, WHITE);
  }
  if (g.bannerT > 0) { float a = std::min(1.f, g.bannerT * 2); text(g.banner.c_str(), W / 2, H * .2f, 46, Fade({255, 236, 140, 255}, a)); } if (!touch && g.hint < 14 && g.hint > 3) text(pad ? TextFormat("%s shows every button", pad == SWITCH ? "Minus" : "Back") : TextFormat("WASD move   Space jump   L %s   Tab shows all", g.me().sign.label), W / 2, H - 205 * u, 20, Fade(WHITE, std::min(1.f, 14 - g.hint)));
  if (g.learnT > 0 && g.learned >= 0) { const float a = std::min(1.f, g.learnT * 2), pop = 1 + .5f * std::max(0.f, g.learnT - 4.6f) / .4f; const auto &b = all[g.learned == rules::DODGE ? 4 : g.learned]; text(TextFormat("New move: %s!", g.moveName(rules::Skill(g.learned), true)), W / 2, H * .275f, 50 * pop, Fade({214, 190, 255, 255}, a)); text(touch ? "Its button is open now" : TextFormat("Press %s", b.key), W / 2, H * .33f, 24, Fade(WHITE, a)); DrawRing({b.x, b.y}, b.r + 3 * u, b.r + (8 + 3 * std::sin(g.time * 8)) * u, 0, 360, 60, Fade({214, 190, 255, 255}, a)); }
  if (freshT > 0 && !fresh.empty()) { freshT -= frame; float a = std::min(1.f, freshT * 2); std::string s = "New in the index: " + fresh; text(s.c_str(), W / 2, H - 58 * u, 22, Fade({170, 235, 130, 255}, a)); }
  if (g.hunting() && g.nest.on) { const float dx = g.nest.pos.x - h.pos.x, dz = g.nest.pos.z - h.pos.z, a = std::atan2(dx, dz) - (yaw + PI), y = 74 * u; text(TextFormat("Find the %s egg: %.0f steps", g.who == UNICORN ? g.phase ? "purple" : "rainbow" : g.coming == RAINBOW_EGG ? "rainbow" : "black", std::max(1.f, std::hypot(dx, dz))), W / 2 + 18 * u, y, 26, {255, 236, 140, 255}); const Vector2 c{W / 2 - 178 * u, y}, f{-std::sin(a), -std::cos(a)}; DrawTriangle({c.x + f.x * 17 * u, c.y + f.y * 17 * u}, {c.x - f.x * 11 * u + f.y * 12 * u, c.y - f.y * 11 * u - f.x * 12 * u}, {c.x - f.x * 11 * u - f.y * 12 * u, c.y - f.y * 11 * u + f.x * 12 * u}, {255, 214, 77, 255}); }
  if (g.won > .5f) text(g.lastPart() ? TextFormat("%s is safe!", g.world.names[0]) : TextFormat("The next boss comes at level %i", g.now().parts[g.phase + 1].bossLevel), W / 2, H * .385f, 24, WHITE);
}

namespace {
struct PauseSlot { int col, row, up, down, across; };
constexpr PauseSlot slots[] = {
#include "pause.inc"
};
static_assert(sizeof(slots) / sizeof(*slots) == View::ROWS);
struct PauseLayout {
  float w = float(GetScreenWidth()), h = float(GetScreenHeight());
  bool tall = h > w * 1.18f;
  float width = tall ? 404 : 784, height = tall ? 948 : 572;
  float u = tall ? std::min(w / 424,h / 972) : std::min(w / 840, h / 640);
  float x = w / 2 - width*u/2, y = h / 2 - height*u/2;
  Rectangle box(float left, float top, float width, float height) const {
    return {x + left*u, y + top*u, width*u, height*u};
  }
};
}

int View::menuNext(int vertical, bool across) const {
  if (pick < 0 || pick >= ROWS) return 0;
  auto item = slots[pick];
  if (PauseLayout{}.tall && !across && ((vertical > 0 && item.row == 6) || (vertical < 0 && item.row == 0)))
    item = slots[item.across];
  return across ? item.across : vertical > 0 ? item.down : item.up;
}
Rectangle View::menuRow(int i) const {
  auto item = slots[i];
  PauseLayout p;
  if (p.tall) return p.box(32, 162 + item.col*394 + item.row*50, 340, 44);
  return p.box(32 + item.col*380, 162 + item.row*55, 340, 48);
}
void View::menu(const Settings &s, const Game &g) const {
  PauseLayout p;
  const float u = p.u, scale = u / unit();
  const Color ink{42,56,39,255}, paper{255,248,229,255}, forest{47,91,64,255};
  const Color muted{97,92,68,255}, edge{210,193,157,255}, rust{155,63,35,255};
  DrawRectangle(0,0,int(p.w),int(p.h),{35,31,17,133});
  auto panel = p.box(0,0,p.width,p.height);
  DrawRectangleRounded(p.box(-3,5,p.width+6,p.height+3),.05f,12,{45,29,12,95});
  DrawRectangleRounded(panel,.05f,12,paper);
  DrawRectangleRoundedLinesEx(p.box(6,6,p.width-12,p.height-12),.04f,12,u,edge);
  if (kingdom.id && !p.tall) {
    // A small print of the two friends at the start of the trail.
    const float w = float(kingdom.width), h = float(kingdom.height);
    DrawTexturePro(kingdom,{0,h*.60f,w*.215f,h*.365f},p.box(647,16,92,88),{0,0},0,WHITE);
    DrawRectangleLinesEx(p.box(644,13,98,94),u,edge);
  }
  if (portraits.id) {
    constexpr int atlas[] = {0,1,2,3,6,9,7,8,10,4,5,11};
    int k = atlas[g.who];
    DrawTexturePro(portraits,{float(k%6*192),float(k/6*192),192,192},p.box(26,15,88,88),{0,0},0,WHITE);
  }
  auto label = [&](const char *t,float x,float y,float size,Color c) {
    bold(t,p.x+x*u,p.y+y*u,size*scale,c);
  };
  label("Taking a break",130,p.tall ? 29 : 41,p.tall ? 27 : 34,ink);
  if (p.tall) {
    label(g.war.on ? TextFormat("%s   /   Wave %i",g.me().name,g.war.wave+1) :
          TextFormat("%s   /   Level %i",g.me().name,g.level),131,64,16,muted);
    label(g.world.names[g.place],131,89,16,muted);
  } else
    label(g.war.on ? TextFormat("%s   /   Battle wave %i",g.me().name,g.war.wave+1)
                 : TextFormat("%s   /   Level %i   /   %s",g.me().name,g.level,g.world.names[g.place]),131,82,17,muted);
  DrawRectangleRec(p.box(32,116,p.width-64,1),edge);
  label("ADVENTURE",34,139,14,rust);
  label("QUICK SETTINGS",p.tall ? 34 : 414,p.tall ? 533 : 139,14,rust);
  const char *names[ROWS] = {"Resume",g.war.on ? "Restart battle" : "Start over","Animal index",
    g.war.on || g.unlocked ? "Switch hero" : "Heroes locked","Screen shake","Sound effects","Shadows","Glow",
    "Rumble","Controls","Kingdom map","Music","Quit game","HD graphics"};
  const bool enabled[ROWS] = {false,false,false,false,s.shake,s.sound,s.shadows,s.glow,s.rumble,false,false,s.music,false,s.hd};
  for (int i=0;i<ROWS;i++) {
    Rectangle r=menuRow(i);
    const float x=r.x+18*u, y=r.y+r.height/2, end=r.x+r.width-18*u;
    bool active=pick>=0 ? pick==i : CheckCollisionPointRec(GetMousePosition(),r);
    const bool toggle=slots[i].col, danger=i==1 || i==12;
    if (!i || active || !toggle) {
      Color fill = !i ? forest : active ? Color{235,215,171,255} : Color{244,233,205,255};
      DrawRectangleRounded(r,.34f,8,fill);
    }
    if (toggle && slots[i].row < 6) DrawRectangleRec({r.x+16*u,r.y+r.height+2*u,r.width-32*u,u},edge);
    if (active) DrawRectangleRoundedLinesEx(r,.34f,8,2*u,i ? forest : rust);
    Color color = !i ? paper : danger ? rust : ink;
    if (i==3 && !g.war.on && !g.unlocked) color=muted;
    bold(names[i],x,y,(!i ? 23 : 18)*scale,color);
    if (toggle) {
      const bool on=enabled[i];
      DrawRectangleRounded({end-46*u,y-12*u,46*u,24*u},1,12,on ? forest : Color{154,143,115,255});
      DrawCircleV({end-(on ? 12 : 34)*u,y},9*u,paper);
    } else if (!i) {
      DrawTriangle({end-12*u,y-9*u},{end-12*u,y+9*u},{end+2*u,y},paper);
    } else if (i==3 && !g.war.on && !g.unlocked) {
      DrawRing({end-7*u,y-3*u},4*u,6*u,180,360,16,muted);
      DrawRectangleRounded({end-15*u,y-2*u,16*u,12*u},.3f,8,muted);
    } else {
      for (int d : {-1,1}) DrawLineEx({end-8*u,y+d*6*u},{end-2*u,y},2.5f*u,color);
    }
  }
}
