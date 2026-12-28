#include "physics.h"

static constexpr float STEP = 1 / 60.f, TOP_SPEED = 45, TOP_SPIN = 25;

void Physics::push(Body &b, V3 f) {
  b.still = 0; b.vel += f * (1 / b.mass); float k = .5f / (b.mass * b.r); b.spin.x += f.z * k; b.spin.z -= f.x * k;
}
void Physics::blast(V3 from, float reach, float force, float up) {
  for (Body &b : all) {
    float d = flat(b.pos, from), far = reach + b.r; if (d > far || std::fabs(b.pos.y - from.y) > reach) continue;
    float k = force * (1 - .6f * d / far) * std::sqrt(b.mass), s = d > .01f ? d : 1; push(b, {(b.pos.x - from.x) / s * k, k * up, (b.pos.z - from.z) / s * k});
  }
}
/** The same small steps on every phone, whatever its frame rate. */
void Physics::update(float dt, const Ground &g) {
  left = std::min(left + dt, .1f); while (left >= STEP) { left -= STEP; step(g); }
  for (Body &b : all) { b.life -= dt; b.hitWait -= dt; if (b.life <= 0) b.gone = true; b.size = clamp01(b.life / .3f); }
  std::erase_if(all, [](const Body &b) { return b.gone; });
}
void Physics::step(const Ground &g) {
  for (Body &b : all) {
    b.old = b.pos; b.oldTurn = b.turn; if (b.asleep()) continue;
    b.vel.y -= g.gravity * STEP; float deep = clamp01((g.liquid + b.r * .4f - b.pos.y) / b.r); if (deep > 0) b.vel.y += g.gravity * 1.7f * deep * STEP;
    b.vel = b.vel * (1 - (deep > 0 ? 2.2f : .12f) * STEP); b.spin = b.spin * (1 - .5f * STEP); float s = Vector3Length(b.vel); if (s > TOP_SPEED) b.vel = b.vel * (TOP_SPEED / s);
    b.pos += b.vel * STEP; float a = Vector3Length(b.spin); if (a > TOP_SPIN) { b.spin = b.spin * (TOP_SPIN / a); a = TOP_SPIN; } if (a > .001f) b.turn = QuaternionNormalize(QuaternionMultiply(QuaternionFromAxisAngle(b.spin * (1 / a), a * STEP), b.turn));
    float h = g.height(b.pos.x, b.pos.z); if (b.pos.y - h < b.r * 2.6f) touch(b, h, g);
    if (g.walls) for (const Wall &o : *g.walls) {
      float dx = b.pos.x - o.x, dz = b.pos.z - o.z, m = o.r + b.r; if (std::fabs(dx) >= m || std::fabs(dz) >= m) continue; float d = std::max(.01f, std::hypot(dx, dz)); if (d >= m) continue;
      dx /= d; dz /= d; float into = b.vel.x * dx + b.vel.z * dz; b.pos.x += dx * (m - d); b.pos.z += dz * (m - d); if (into < 0) { b.vel.x -= dx * into * (1 + b.bounce); b.vel.z -= dz * into * (1 + b.bounce); }
    }
    float far = std::hypot(b.pos.x, b.pos.z); if (far > g.edge) { b.pos.x *= g.edge / far; b.pos.z *= g.edge / far; b.vel.x *= -.3f; b.vel.z *= -.3f; }
    b.still = Vector3LengthSqr(b.vel) < .05f && Vector3LengthSqr(b.spin) < .08f ? b.still + STEP : 0;
  }
  for (size_t i = 0; i < all.size(); i++) for (size_t k = i + 1; k < all.size(); k++) { // Two things that touch.
    Body &a = all[i], &b = all[k]; if (a.asleep() && b.asleep()) continue; V3 n = b.pos - a.pos; float m = a.wide() + b.wide(), d = Vector3Length(n); if (d >= m || d < .001f) continue;
    n = n * (1 / d); float both = a.mass + b.mass; a.pos -= n * ((m - d) * b.mass / both * .6f); b.pos += n * ((m - d) * a.mass / both * .6f); float into = Vector3DotProduct(b.vel - a.vel, n); if (into >= 0) continue;
    float j = -1.35f * into / (1 / a.mass + 1 / b.mass); a.vel -= n * (j / a.mass); b.vel += n * (j / b.mass); if (into < -.3f) a.still = b.still = 0;
  }
}
/** The ground under a body is treated as a slope. Each corner that is below it is pushed out, with friction. */
void Physics::touch(Body &b, float h, const Ground &g) {
  constexpr float e = .35f; V3 n = Vector3Normalize({h - g.height(b.pos.x + e, b.pos.z), e, h - g.height(b.pos.x, b.pos.z + e)}); float above = (b.pos.y - h) * n.y, deepest = 0, I = b.inertia(); int touching = 0;
  auto point = [&](V3 r) {
    float depth = -(above + Vector3DotProduct(r, n)); if (depth <= 0) return; deepest = std::max(deepest, depth); touching++;
    V3 v = Vector3CrossProduct(b.spin, r) + b.vel; float into = Vector3DotProduct(v, n); if (into >= 0) return;
    V3 arm = Vector3CrossProduct(r, n); float j = -(1 + (into < -1.2f ? b.bounce : 0)) * into / (1 / b.mass + Vector3LengthSqr(arm) / I); b.vel += n * (j / b.mass); b.spin += arm * (j / I);
    v = Vector3CrossProduct(b.spin, r) + b.vel; v -= n * Vector3DotProduct(v, n); float slip = Vector3Length(v); if (slip < .001f) return; v = v * (1 / slip); V3 side = Vector3CrossProduct(r, v);
    float f = std::min(b.grip * j, slip / (1 / b.mass + Vector3LengthSqr(side) / I)); b.vel -= v * (f / b.mass); b.spin -= side * (f / I);
  };
  if (b.cube) { Xf q = fromQuat(b.turn, {0, 0, 0}); for (int i = 0; i < 8; i++) point(turn(q, {i & 1 ? b.r : -b.r, i & 2 ? b.r : -b.r, i & 4 ? b.r : -b.r})); } else point(n * -b.r);
  if (touching) { b.pos += n * deepest; b.spin = b.spin * (b.cube ? .97f : .992f); b.vel = b.vel * (b.cube ? .985f : .997f); }
}
