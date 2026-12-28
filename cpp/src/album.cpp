#include "album.h"
#include <cstring>

namespace {
constexpr int MAGIC = 0x31574150; enum Role { NO_ROLE, BODY, HEAD, JAW, ARM_L, ARM_R, LEG_L, LEG_R };
/** Reads numbers one after the other and never past the end. */
struct Reader {
  const unsigned char *d; size_t n, at = 0; bool bad = false;
  template <class T> T get() { T v{}; if (at + sizeof(T) > n) { bad = true; return v; } std::memcpy(&v, d + at, sizeof(T)); at += sizeof(T); return v; }
  std::string text() { size_t l = get<uint8_t>(); if (at + l > n) { bad = true; return ""; } std::string s(reinterpret_cast<const char *>(d + at), l); at += l; return s; }
  V3 v3() { float x = get<float>(), y = get<float>(), z = get<float>(); return {x, y, z}; }
  V3 small(float k) { float x = get<int16_t>() / k, y = get<int16_t>() / k, z = get<int16_t>() / k; return {x, y, z}; }
};
float bent(Quaternion q) { return 2 * std::atan2(q.x, q.w); }
}

std::vector<Figure> loadFigures(const std::string &file) {
  int size = 0; unsigned char *data = LoadFileData(file.c_str(), &size); std::vector<Figure> all; if (!data) return all; Reader r{data, size_t(size)};
  if (r.get<uint32_t>() == MAGIC) {
    unsigned count = r.get<uint32_t>(), frames = r.get<uint32_t>(); if (frames != Figure::FRAMES) count = 0;
    for (unsigned i = 0; i < count && !r.bad; i++) {
      Figure f; f.id = r.text(); f.name = r.text(); f.where = r.text(); f.kind = std::min<int>(r.get<uint8_t>(), Figure::FRUIT); f.galaxy = r.get<uint8_t>(); f.animal = r.text(); int joints = r.get<uint8_t>();
      for (int j = 0; j < joints && !r.bad; j++) { Figure::Joint q; q.parent = r.get<int16_t>(); if (q.parent >= j || q.parent < -1) r.bad = true; q.role = r.get<uint8_t>(); int flags = r.get<uint8_t>(); q.p = r.v3(); q.q.x = r.get<float>(); q.q.y = r.get<float>(); q.q.z = r.get<float>(); q.q.w = r.get<float>(); q.s = r.v3();
        for (unsigned k = 0; k < frames && !r.bad; k++) { if (flags & 1) q.ps.push_back(r.small(1500)); if (flags & 2) { Quaternion t; t.x = r.get<int16_t>() / 32000.f; t.y = r.get<int16_t>() / 32000.f; t.z = r.get<int16_t>() / 32000.f; t.w = r.get<int16_t>() / 32000.f; q.qs.push_back(QuaternionNormalize(t)); } if (flags & 4) q.ss.push_back(r.small(3000)); } f.joints.push_back(std::move(q)); }
      int parts = r.get<int16_t>(); for (int p = 0; p < parts && !r.bad; p++) { Figure::Part q; q.joint = r.get<uint8_t>(); int shape = r.get<uint8_t>(); if (q.joint >= joints || shape > TUBE) { r.bad = true; break; } q.shape = Shape(shape); q.tint = Tint(r.get<uint32_t>()); q.glow = r.get<float>(); q.gloss = std::max(.22f, r.get<float>()); q.at.x = r.v3(); q.at.y = r.v3(); q.at.z = r.v3(); q.at.p = r.v3(); q.size = {Vector3Length(q.at.x), Vector3Length(q.at.y), Vector3Length(q.at.z)}; q.mid = q.at.p; f.parts.push_back(q); }
      if (!r.bad) { f.refine(); all.push_back(std::move(f)); }
    }
  }
  UnloadFileData(data); if (r.bad) { TraceLog(LOG_WARNING, "animals.bin is broken"); all.clear(); } return all;
}

/** Finds the arms and legs, which were one long block and a paw, and measures the whole animal. */
void Figure::refine() {
  std::vector<int> kids(joints.size(), 0); for (auto &j : joints) if (j.parent >= 0) kids[j.parent]++; std::vector<char> gone(parts.size(), 0);
  std::vector<Xf> w; lo = {1e9f, 1e9f, 1e9f}; hi = lo * -1.f; for (int q = 0; q < 6; q++) { pose(q * .5f, w, nullptr, nullptr); for (auto &p : parts) { Xf t = w[p.joint] * p.at; float half = p.shape == BOX || p.shape == CONE || p.shape == SPIKE || p.shape == TUBE ? .5f : 1; float side = p.shape == BOX ? .5f : 1; V3 e{std::fabs(t.x.x) * side + std::fabs(t.y.x) * half + std::fabs(t.z.x) * side, std::fabs(t.x.y) * side + std::fabs(t.y.y) * half + std::fabs(t.z.y) * side, std::fabs(t.x.z) * side + std::fabs(t.y.z) * half + std::fabs(t.z.z) * side}; lo = Vector3Min(lo, t.p - e); hi = Vector3Max(hi, t.p + e); } }
  for (size_t j = 0; j < joints.size(); j++) {
    if (kids[j]) continue; std::vector<int> mine; for (size_t p = 0; p < parts.size(); p++) if (parts[p].joint == int(j)) mine.push_back(int(p)); if (mine.size() < 2) continue;
    auto upright = [&](const Part &p) { return p.shape == BOX && p.at.y.y > p.size.y * .995f; }; const Part *a = &parts[mine[0]], *b = &parts[mine[1]]; bool arm = joints[j].role == ARM_L || joints[j].role == ARM_R; if (!upright(*a) || !upright(*b)) continue;
    Limb l; l.joint = int(j); l.arm = arm; l.upper = l.lower = a->tint; float top = a->mid.y + a->size.y / 2, low = a->mid.y - a->size.y / 2; size_t used = 2; V3 size = a->size;
    if (arm && mine.size() == 4 && upright(parts[mine[2]]) && upright(parts[mine[3]])) { const Part &c = parts[mine[2]]; b = &parts[mine[3]]; l.lower = c.tint; low = c.mid.y - c.size.y / 2; size = {c.size.x, top - low, c.size.z}; used = 4; } // The gorilla's arms are made of three blocks.
    if (size.y < size.x * 1.25f || size.y < .3f || top > .35f || top < -.35f || std::fabs(b->mid.y - low) > .2f + size.x * .4f || b->size.y > size.y * .55f || std::fabs(b->mid.x - a->mid.x) > size.x * .5f) continue;
    l.top = {a->mid.x, top, a->mid.z}; l.size = size; l.foot = b->size; l.end = {b->mid.x, std::min(b->mid.y - b->size.y / 2, low), b->mid.z}; l.paw = b->tint; l.side = joints[j].role == ARM_L ? -1.f : joints[j].role == ARM_R ? 1.f : joints[j].p.x < 0 ? -1.f : 1.f;
    for (size_t k = 0; k < mine.size(); k++) { gone[mine[k]] = 1; if (k >= used) l.extra.push_back(parts[mine[k]]); } limbs.push_back(std::move(l));
  }
  std::vector<Part> left; for (size_t p = 0; p < parts.size(); p++) if (!gone[p]) left.push_back(parts[p]); parts = std::move(left);
}
void Figure::pose(float t, std::vector<Xf> &w, std::vector<float> *swing, std::vector<float> *rate) const {
  float f = std::fmod(t, SECONDS) / SECONDS * FRAMES; if (f < 0) f += FRAMES; int a = int(f) % FRAMES, b = (a + 1) % FRAMES, before = (a + FRAMES - 1) % FRAMES; float k = f - std::floor(f); w.resize(joints.size()); if (swing) { swing->assign(joints.size(), 0); rate->assign(joints.size(), 0); }
  for (size_t i = 0; i < joints.size(); i++) {
    const Joint &j = joints[i]; V3 p = j.ps.empty() ? j.p : Vector3Lerp(j.ps[a], j.ps[b], k), s = j.ss.empty() ? j.s : Vector3Lerp(j.ss[a], j.ss[b], k); Quaternion q = j.qs.empty() ? j.q : QuaternionSlerp(j.qs[a], j.qs[b], k); Xf l = sized(fromQuat(q, p), s); w[i] = j.parent < 0 ? l : w[j.parent] * l;
    if (swing) { (*swing)[i] = bent(q); if (!j.qs.empty()) { int c = (b + 1) % FRAMES; float r0 = std::remainder(bent(j.qs[b]) - bent(j.qs[before]), TAU), r1 = std::remainder(bent(j.qs[c]) - bent(j.qs[a]), TAU); (*rate)[i] = mixf(r0, r1, k) * (FRAMES / SECONDS / 2); } }
  }
}
void Figure::draw(Gfx &g, const Xf &root, float t, bool hidden, float flash, float shine, Past *past, float k) const {
  static std::vector<Xf> w; static std::vector<float> swing, rate; pose(t, w, &swing, &rate); const float white = hidden ? -1.f : flash;
  if (past) { if (past->w.size() == w.size()) for (size_t i = 0; i < w.size(); i++) { Xf &a = past->w[i], &b = w[i]; b = {Vector3Lerp(a.x, b.x, k), Vector3Lerp(a.y, b.y, k), Vector3Lerp(a.z, b.z, k), Vector3Lerp(a.p, b.p, k)}; swing[i] = mixf(past->swing[i], swing[i], k); rate[i] = mixf(past->rate[i], rate[i], k); } *past = {w, swing, rate}; } auto put = [&](Shape s, const Xf &at, Tint c, float glow = 0, float gloss = .3f) { g.put(s, makeInst(at, c, hidden ? 0 : glow + shine, gloss, 0, white, s == BOX ? -.4f : 0)); };
  for (auto &p : parts) put(p.shape, root * w[p.joint] * p.at, p.tint, p.glow, p.gloss);
  for (auto &l : limbs) {
    // The knee folds while the leg swings forward, so the foot is lifted over the ground. The foot itself stays level.
    float turn = std::clamp(swing[l.joint], -1.6f, 1.6f), fast = std::clamp(-rate[l.joint] * .17f, 0.f, 1.15f), fold = l.arm ? -(.22f + std::max(0.f, -turn) * .55f + std::fabs(rate[l.joint]) * .03f) : .06f + fast, h = l.size.y, up = h * .5f, down = h - up, pw = l.size.x, pd = l.size.z; V3 half{pw, up + pw * .3f, pd};
    Xf j = root * w[l.joint] * euler({l.arm ? 0 : -fold * .42f, 0, 0}, l.top); put(BOX, j * sized(euler({0, 0, 0}, {0, -up * .5f, 0}), half), l.upper); Xf knee = j * euler({fold, 0, 0}, {0, -up, 0}); put(BOX, knee * sized(euler({0, 0, 0}, {0, -down * .5f, 0}), {pw * .97f, down + pw * .2f, pd * .97f}), l.lower);
    float total = turn + fold * (l.arm ? 1 : .58f), level = l.arm ? 0 : -std::clamp(total, -1.f, 1.f) * .7f; float tall = l.foot.y, drop = -(l.end.y - l.top.y) - up - tall * .5f; Xf end = knee * euler({level, 0, 0}, {l.end.x - l.top.x, -drop, 0}); float ahead = l.end.z - l.top.z, fw = l.foot.x, fd = l.foot.z;
    if (l.arm) { // A palm, three fingers and a thumb. They close a little more when the arm swings up.
      put(BOX, end * sized(euler({0, 0, 0}, {0, tall * .12f, ahead}), {fw, tall * .9f, fd}), l.paw); float curl = .3f + std::clamp(-turn, 0.f, 1.5f) * .35f, r = fw * .29f, len = std::max(tall * .5f, fw * .32f);
      for (int f = 0; f < 4; f++) { bool thumb = f == 3; Xf one = end * (thumb ? euler({-.6f, 0, -l.side * .7f}, {-l.side * fw * .46f, tall * .1f, ahead + fd * .25f}) : euler({-curl, 0, (f - 1) * .1f}, {(f - 1) * fw * .33f, -tall * .28f, ahead})); put(BOX, one * sized(euler({0, 0, 0}, {0, -len * .4f, 0}), {r, len, r * 1.25f}), l.paw); Xf two = one * euler({-curl * 1.2f, 0, 0}, {0, -len * .8f, 0}); put(BOX, two * sized(euler({0, 0, 0}, {0, -len * .28f, 0}), {r * .94f, len * .75f, r * 1.15f}), l.paw); }
    } else { // Three toes that bend when the heel comes up.
      put(BOX, end * sized(euler({0, 0, 0}, {0, 0, ahead - fd * .08f}), {fw, tall, fd * .84f}), l.paw); Xf ball = end * euler({-std::clamp(turn, 0.f, .8f) * .6f, 0, 0}, {0, -tall * .12f, ahead + fd * .3f}); for (int f = -1; f < 2; f++) put(BOX, ball * sized(euler({0, 0, 0}, {f * fw * .33f, 0, fd * .16f}), {fw * .32f, tall * .74f, fd * .4f}), l.paw);
    }
    Xf rest = end * euler({0, 0, 0}, V3{0, tall * .5f, 0} - V3{l.end.x, l.end.y + tall, l.end.z - ahead}); for (auto &p : l.extra) put(p.shape, p.mid.y < l.top.y - h * .5f ? rest * p.at : root * w[l.joint] * p.at, p.tint, p.glow, p.gloss);
  }
}
