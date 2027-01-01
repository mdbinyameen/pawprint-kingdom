// How the test player plays, only for checking the game: no player can switch it on. It looks a second ahead, walks where nothing will hit it, and strikes a boss while the boss is resting.
#include "game.h"
using namespace rules;

Input Game::pilot() {
  Input in = bot(); if (hunting()) return in; Hero &h = hero; Enemy *b = boss(); if (war.on) return in;
  const float v = 9 * me().speed * (h.swim ? .72f : 1); const V3 wish{in.x, 0, in.z}; const float d = b ? flat(b->pos, h.pos) - b->r() : 99;
  // Healthy and unbraced: go close. Otherwise keep away until the next chance. After a while without being hit the hero heals.
  const bool open = b && !b->hidden() && (b->state == Enemy::REST || b->stun > 0), weak = h.hp < me().hp * .35f; const bool berry = h.hp < me().hp * .75f && !berries.empty(); const bool leap = b && b->pattern == 4 && b->state == Enemy::ACT, rush = b && ((b->pattern == 1 && (b->state == Enemy::WIND || b->state == Enemy::ACT)) || (b->pattern == 0 && b->state == Enemy::ROAM)); const float want = leap ? 18.f : open ? (weak ? 5.f : 1.2f) : weak ? 14.f : rush ? 11.f : 7.f;
  V3 &best = steer.dir; float &least = steer.cost; const bool look = time >= steer.next || time < steer.next - 1; std::vector<Vector3> trees; // A new decision 20 times a second is enough.
  if (look) { steer.next = time + .05f; least = 1e9f; for (auto &w : world.walls) if (std::hypot(h.pos.x - w.x, h.pos.z - w.z) < v + 4) trees.push_back({w.x, w.r, w.z}); }
  if (look) for (int i = 0; i <= 16; i++) {
    const V3 dir = i ? ahead((i - 1) * TAU / 16, 1) : V3{0, 0, 0}; float cost = 0; V3 p = h.pos;
    for (int n = 1; n <= 10; n++) {
      const float t = n * .1f; p = h.pos + dir * (v * std::max(0.f, t - .05f)); const float fade = 1.3f - t * .6f;
      for (auto &s : spots) if (s.dmg > 0 && std::fabs(s.time - s.t - t) < .055f && flat(s.pos, p) < s.r + .8f) cost += 12 * fade;
      if (leap && b->shots >= 2 && flat(b->aim, p) < 4.6f) cost += 3 * fade; // Where the great leap comes down.
      for (auto &s : shots) if (!s.mine && s.life > t) { const V3 q = s.pos + s.vel * t - V3{0, s.gravity * t * t / 2, 0}; if (q.y > h.pos.y - 2 && q.y < h.pos.y + 2.8f && flat(q, p) < s.r + (s.look == 1 && s.gravity > 0 ? 1.7f : 1.f)) cost += 5 * fade; }
      for (auto &e : enemies) if (!e.gone && e.leaving <= 0 && !e.hidden()) { const V3 q = e.state == Enemy::ACT ? e.pos + V3{e.vel.x, 0, e.vel.z} * std::min(t, .6f) : e.pos; if (e.state == Enemy::ACT && flat(q, p) < e.r() + 1.6f) cost += 6 * fade; else if (e.boss() && e.state == Enemy::WIND) { const V3 o = p - e.pos, f = ahead(e.yaw, 1); const float along = o.x * f.x + o.z * f.z, side = std::fabs(o.x * f.z - o.z * f.x); if (along > -1 && along < 16 && side < e.r() + 2) cost += (e.pattern == 1 ? 1.6f : .4f) * (e.r() + 2.4f - side) / (e.r() + 2); } }
      if (world.hot && world.height(p.x, p.z) < World::LIQUID + .3f) cost += 4; if (std::hypot(p.x, p.z) > World::EDGE - 18) cost += 1.5f; for (auto &w : trees) if (std::hypot(p.x - w.x, p.z - w.z) < w.y + .5f) cost += .8f;
    }
    if (b && !berry) cost += std::fabs(std::max(0.f, flat(b->pos, p) - b->r()) - want) * .35f; else cost += 1.5f - (dir.x * wish.x + dir.z * wish.z) * 1.5f;
    if (cost < least) { least = cost; best = dir; }
  }
  in.x = best.x; in.z = best.z; in.jump = false; in.roll = h.roll <= 0 && (least > 7 || (rush && b->state == Enemy::ACT && d < 3.5f));
  for (auto &r : rings) if (r.dmg > 0 && !r.hit) { const float gap = flat(r.pos, h.pos) - r.r; if (gap > 0 && gap < r.speed * .2f + .5f) in.jump = true; } if (least > 9) in.jump = true;
  if (b) { const bool calm = b->state == Enemy::ACT && !rush && !leap && least < 4; in.big = (open || calm) && !b->hidden() && d < 9; in.attack = in.wave = open && d < 2.4f; }
  return in;
}
