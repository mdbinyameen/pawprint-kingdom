#include "lesson.h"

void Lesson::begin(Game &g) { on = true; step = WALK; t = sum = 0; done = -1; used = false; at = g.hero.pos; g.calmMeadow = true; g.enemies.clear(); g.shots.clear(); g.spots.clear(); g.rings.clear(); g.hint = 99; }
void Lesson::end(Game &g) { on = false; g.calmMeadow = false; g.pal.wait = 5; g.enemies.clear(); g.hero.hp = g.me().hp; }
void Lesson::update(Game &g, const View &v, float dt) {
  if (!on) return; t += dt; g.bannerT = 0; g.pal.wait = 9; /* The pink friend lets the player do it. */ const float turned = std::fabs(std::remainder(v.yaw - yaw, TAU)) + std::fabs(v.pitch - pitch); yaw = v.yaw; pitch = v.pitch; bool ok = false;
  if (done < 0) switch (step) {
    case WALK: sum += std::min(1.f, flat(g.hero.pos, at)); at = g.hero.pos; ok = sum > 6; break;
    case LOOK: if (t > .3f && (g.hero.speed < 1 || v.hand == View::LOOK)) sum += turned; ok = sum > .9f; break; // While walking the camera turns by itself. That does not count.
    case JUMP: ok = !g.hero.ground && g.hero.vel.y > 1; break;
    case SIGNATURE: used |= g.hero.move == SIGN; if (g.kills > kills) { g.level = std::max(0, g.level - (g.kills - kills)); kills = g.kills; ok = used; } if (!ok && g.enemies.empty()) { V3 p = g.hero.pos; for (int i = 0; i < 8; i++) { p = g.hero.pos + ahead(v.yaw + PI + i * .8f, 6); if (g.world.height(p.x, p.z) > World::LIQUID + .3f) break; } Enemy &e = g.spawn(g.bug(), p); e.hp = e.maxHp = 1; e.dmg = 0; } for (auto &e : g.enemies) e.reload = 99; break;
    default: ok = t > 7; }
  if (ok) { done = 0; if (step != HIDDEN) { g.sounds.push_back(S_BERRY); g.burst(g.hero.pos + V3{0, 1.5f, 0}, Tint(.6f, 2, .6f), 18, 6, 2, .12f, true); } }
  if (done >= 0 && (done += dt) > (step == HIDDEN ? 0.f : .9f)) { if (step == HIDDEN) { end(g); return; } step = Step(step + 1); t = sum = 0; done = -1; used = false; kills = g.kills; at = g.hero.pos; }
}
Rectangle Lesson::skipHome() const { const float u = std::min(GetScreenHeight() / 720.f, GetScreenWidth() / 1000.f); return {GetScreenWidth() / 2.f - 80 * u, 222 * u, 160 * u, 38 * u}; }
void Lesson::draw(const Game &g, const View &v, bool touch) const {
  if (!on) return; const float u = v.unit(), W = float(GetScreenWidth()), mid = W / 2; const bool pad = v.pad != View::NO_PAD; const int how = pad ? 1 : touch ? 0 : 2; const auto all = v.buttons(g); const std::string foe = KIND[g.bug()].name, sign = g.me().sign.name;
  const std::string head[STEPS] = {"Walk around", "Look around", "Jump", "Your signature move: " + sign, "Hidden moves"};
  const std::string say[STEPS][3] = {{"Drag the round pad on the left", "Push the left stick", "Press W A S D, or drag the round pad"}, {"Drag anywhere else on the screen", "Push the right stick", "Drag with the mouse, or press Q and E"}, {"Tap Jump", std::string("Press ") + all[3].key, "Press Space"},
    {"Tap " + std::string(all[2].label) + " to hit the " + foe, "Press " + std::string(all[2].key) + " to hit the " + foe, "Press L to hit the " + foe}, {"The ? buttons are secret moves. Play and find them!", "The ? buttons are secret moves. Play and find them!", "The ? buttons are secret moves. Play and find them!"}};
  const float in = std::min(1.f, t * 4), y = (108 - 14 * (1 - in)) * u; Rectangle r{mid - 290 * u, y, 580 * u, 104 * u}; DrawRectangleRounded(r, .28f, 10, {10, 24, 28, (unsigned char)(215 * in)}); DrawRectangleRoundedLinesEx(r, .28f, 10, 2 * u, done >= 0 && step != HIDDEN ? Color{130, 220, 110, 255} : Color{236, 214, 160, 150});
  v.text(done >= 0 && step != HIDDEN ? "Good!" : head[step].c_str(), mid, y + 28 * u, 29, done >= 0 && step != HIDDEN ? Color{160, 255, 140, 255} : Color{255, 236, 140, 255}); v.text(say[step][how].c_str(), mid, y + 60 * u, 21, WHITE); for (int i = 0; i < STEPS; i++) DrawCircleV({mid + (i - 2) * 20 * u, y + 88 * u}, 5 * u, i < step || (i == step && done >= 0) ? Color{130, 220, 110, 255} : i == step ? Color{255, 236, 140, 255} : Color{255, 255, 255, 70});
  const Rectangle s = skipHome(); const bool over = CheckCollisionPointRec(GetMousePosition(), s); DrawRectangleRounded(s, .9f, 10, over ? Color{255, 216, 77, 255} : Color{255, 248, 236, 235}); const char *skip = pad ? (v.pad == View::SWITCH ? "Skip (Minus)" : "Skip (Back)") : touch ? "Skip tutorial" : "Skip (Enter)"; v.bold(skip, mid - v.boldWide(skip, 15) / 2, s.y + s.height / 2, 15, {20, 36, 43, 255});
  // A bright ring round the button it is about.
  auto ring = [&](float x, float yy, float rad) { const float q = (10 + 4 * std::sin(g.time * 7)) * u; DrawRing({x, yy}, rad + 3 * u, rad + q, 0, 360, 60, {255, 226, 110, 235}); }; if (done >= 0) return; if (step == WALK && !pad) { const Vector2 h = v.stickHome(); ring(h.x, h.y, 66 * u); } if (step == JUMP) ring(all[3].x, all[3].y, all[3].r); if (step == SIGNATURE) ring(all[2].x, all[2].y, all[2].r); if (step == HIDDEN) for (int i : {0, 1, 4}) if (all[i].label[0] == '?') ring(all[i].x, all[i].y, all[i].r);
}
