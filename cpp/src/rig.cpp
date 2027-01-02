#include "rig.h"
#include "place.h"

/** Watchful animal eyes: a dark rim, a coloured iris, a slit pupil, one light, and a heavy upper lid. */
void Rig::eyes(int j, float x, float y, float z, float r, Tint c) {
  for (float s : {-1.f, 1.f}) { add(j, BALL, {r * 1.2f, r * 1.05f, r * .5f}, 0x0c0f12, {s * x, y, z}, {0, s * .3f, s * .22f}, 0, .5f); add(j, BALL, {r * .92f, r * .84f, r * .42f}, c, {s * x, y, z + r * .2f}, {0, s * .3f, s * .22f}, .22f, .9f); add(j, BALL, {r * .24f, r * .74f, r * .2f}, 0x06080a, {s * x * .98f, y, z + r * .5f}, {0, s * .2f, 0}, 0, 1); ball(j, r * .17f, Tint(1.f, 1.f, 1.f), s * x + r * .26f, y + r * .36f, z + r * .56f); parts.back().glow = .8f; add(j, BALL, {r * 1.36f, r * .42f, r * .62f}, 0x1a1f1c, {s * x, y + r * .82f, z + r * .06f}, {.2f, s * .3f, s * .34f}); }
}
void Rig::ease(std::vector<Joint> &shown, float k) {
  if (shown.size() != now.size()) shown = now; auto turnBy = [&](float a, float b) { return a + std::remainder(b - a, TAU) * k; };
  for (size_t i = 0; i < now.size(); i++) { Joint &a = shown[i]; const Joint &b = now[i]; a.pos = Vector3Lerp(a.pos, b.pos, k); a.size = Vector3Lerp(a.size, b.size, k); a.rot = {turnBy(a.rot.x, b.rot.x), turnBy(a.rot.y, b.rot.y), turnBy(a.rot.z, b.rot.z)}; } now = shown;
}
void Rig::wrap() {
  std::vector<Joint> held = rest; for (auto &b : bend) held[b.first].rot = b.second; std::vector<Xf> w(rest.size()); std::vector<int> parent; back.resize(rest.size());
  for (size_t i = 0; i < held.size(); i++) { const Joint &q = held[i]; w[i] = q.parent < 0 ? Xf{} : w[q.parent] * euler(q.rot, q.pos); back[i] = inverse(w[i]); parent.push_back(q.parent); } if (!skins::take(skin, w, fine, made)) made = skin.build(w, parent, WEB || skins::recording() ? fine * 1.35f : fine); skins::keep(skin, w, fine, made);
}
void Rig::bright(int j, float x, float y, float z, float r, float out, Tint look) {
  for (float s : {-1.f, 1.f}) { Xf face = euler({0, s * out, 0}, {s * x, y, z}); auto put = [&](V3 p, V3 size, Tint c, float glow, float gloss) { parts.push_back({j, BALL, sized(face * euler({0, 0, 0}, p), size), c, glow, gloss}); }; put({0, 0, 0}, {r, r * 1.3f, r * .5f}, look, 0, 1); put({r * .3f, r * .5f, r * .42f}, {r * .34f, r * .36f, r * .14f}, Tint(1.f, 1.f, 1.f), .9f, 0); put({-r * .34f, -r * .52f, r * .4f}, {r * .16f, r * .16f, r * .08f}, Tint(.7f, .85f, .9f), .35f, 0); }
}
void Rig::gaze(int j, float x, float y, float z, float r, Tint iris, Tint lid, bool round, float out) {
  for (float s : {-1.f, 1.f}) { Xf face = euler({-.05f, s * out, 0}, {s * x, y, z}); auto put = [&](Shape shape, V3 p, V3 size, Tint c, float glow, float gloss, V3 rot = {0, 0, 0}) { parts.push_back({j, shape, sized(face * euler(rot, p), size), c, glow, gloss}); };
    put(BALL, {0, 0, 0}, {r, r, r}, 0x0d0d10, 0, .9f); put(BALL, {0, 0, r * .3f}, {r * .84f, r * .84f, r * .74f}, iris, .1f, .95f); put(BALL, {0, 0, r * .72f}, {r * (round ? .46f : .2f), r * (round ? .46f : .62f), r * .35f}, 0x050506, 0, 1); put(BALL, {r * .28f * -1.f, r * .34f, r * .98f}, {r * .15f, r * .15f, r * .1f}, Tint(1.f, 1.f, 1.f), 1, 0);
    put(BALL, {0, r * .42f, r * .02f}, {r * 1.16f, r * .72f, r * 1.1f}, lid, 0, .1f, {.35f, 0, s * -.2f}); put(BALL, {0, -r * .74f, 0}, {r * 1.1f, r * .42f, r * 1.02f}, lid, 0, .1f, {-.2f, 0, 0}); }
}
static float widest(const Xf &t) { return std::max({Vector3Length(t.x), Vector3Length(t.y), Vector3Length(t.z)}); }
void Rig::draw(Gfx &g, const Xf &root, float white, float glow) const {
  static std::vector<Xf> w; w.resize(now.size()); for (size_t i = 0; i < now.size(); i++) { const Joint &q = now[i]; w[i] = (q.parent < 0 ? root : w[q.parent]) * sized(euler(q.rot, q.pos), q.size); }
  load(g); if (mesh >= 0) { static std::vector<Xf> b; b.resize(w.size()); for (size_t i = 0; i < w.size(); i++) b[i] = w[i] * back[i]; g.skin(mesh, b, white, glow); }
  for (const Part &p : parts) g.put(p.shape == BALL && widest(p.local) < .05f ? BEAD : p.shape, makeInst(w[p.joint] * p.local, p.tint, p.glow + glow, p.gloss, 0, white, p.gloss < .2f && p.shape != BOX ? 1.f : 0.f));
}

// ---- Arms, legs and feathers
constexpr V3 UPSIDE{PI, 0, 0};
/** A paw with four fingers, a thumb, pads underneath and claws. side: where the thumb is. */
void hand(Rig &r, int j, float y, float w, Tint fur, Tint dark, Tint pad, float side) {
  r.add(j, BALL, {w * .62f, w * .5f, w * .6f}, dark, {0, y, 0}); r.add(j, BALL, {w * .34f, w * .16f, w * .3f}, pad, {0, y - w * .38f, w * .06f});
  for (int i = 0; i < 4; i++) { float x = (i - 1.5f) * w * .3f, z = w * (.12f - std::fabs(i - 1.5f) * .08f); r.add(j, BALL, {w * .17f, w * .32f, w * .19f}, fur, {x, y - w * .5f, z}, {-.2f, 0, x * .9f}); r.ball(j, w * .1f, pad, x, y - w * .68f, z + w * .1f); r.cone(j, w * .06f, w * .36f, 0xfffbe8, x * 1.1f, y - w * .9f, z + w * .08f, UPSIDE); }
  r.add(j, BALL, {w * .17f, w * .3f, w * .18f}, fur, {side * w * .58f, y - w * .18f, w * .2f}, {-.3f, 0, side * .7f}); r.cone(j, w * .05f, w * .24f, 0xfffbe8, side * w * .74f, y - w * .5f, w * .28f, {PI, 0, side * .5f});
}
/** A foot that points forward, with three toes and claws. */
void foot(Rig &r, int j, float y, float w, Tint c, Tint toe) {
  r.add(j, BALL, {w * .52f, w * .34f, w * .8f}, c, {0, y, w * .28f}); for (int i = -1; i < 2; i++) { r.add(j, BALL, {w * .2f, w * .2f, w * .3f}, toe, {i * w * .32f, y - w * .06f, w * (.95f - std::abs(i) * .1f)}); r.cone(j, w * .055f, w * .22f, 0xfffbe8, i * w * .33f, y - w * .1f, w * (1.24f - std::abs(i) * .1f), {PI / 2, 0, 0}); }
}
/** One feather lying flat. at: its root, way: the direction it points in, seen from above (0 is backwards). */
void feather(Rig &r, int j, V3 at, float way, float len, float wide, Tint c, Tint tip) {
  V3 d{std::sin(way), 0, -std::cos(way)}; V3 rot{0, std::atan2(d.x, d.z), 0}; r.add(j, BALL, {wide, .018f, len * .5f}, c, at + d * (len * .5f), rot); r.add(j, BALL, {wide * .8f, .021f, len * .16f}, tip, at + d * (len * .82f), rot); r.add(j, BOX, {.018f, .05f, len * .8f}, blend(c, Tint(0xffffff), .35f), at + d * (len * .45f), rot);
}

