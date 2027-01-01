#include "skin.h"
#include <array>
#include <thread>

Xf inverse(const Xf &t) {
  V3 a = Vector3CrossProduct(t.y, t.z), b = Vector3CrossProduct(t.z, t.x), c = Vector3CrossProduct(t.x, t.y); float d = 1 / Vector3DotProduct(t.x, a); a = a * d; b = b * d; c = c * d;
  return {{a.x, b.x, c.x}, {a.y, b.y, c.y}, {a.z, b.z, c.z}, {-Vector3DotProduct(a, t.p), -Vector3DotProduct(b, t.p), -Vector3DotProduct(c, t.p)}};
}

void Sculpt::blob(int j, V3 p, V3 r, Tint c, V3 rot, float k) { lumps.push_back({Lump::ADD, j, layer, euler(rot, p), r, {}, {}, 0, 0, false, k, c, gloss}); }
void Sculpt::chunk(int j, V3 p, V3 r, float corner, Tint c, V3 rot, float k) { lumps.push_back({Lump::ADD, j, layer, euler(rot, p), r, {}, {}, 0, 0, false, k, c, gloss, corner}); }
void Sculpt::limb(int j, V3 a, V3 b, float ra, float rb, Tint c, float k) { lumps.push_back({Lump::ADD, j, layer, {}, {}, a, b, ra, rb, true, k, c, gloss}); }
void Sculpt::carve(int j, V3 p, V3 r, V3 rot, float k) { lumps.push_back({Lump::CARVE, j, layer, euler(rot, p), r, {}, {}, 0, 0, false, k, {}, 0}); }
void Sculpt::paint(int j, V3 p, V3 r, Tint c, V3 rot, float soft) { lumps.push_back({Lump::PAINT, j, layer, euler(rot, p), r, {}, {}, 0, 0, false, soft, c, gloss}); }

namespace {
struct Ready { const Lump *l; Xf back; V3 a, b; float invLen; V3 mid; float reach; };
float away(const Ready &q, V3 p) {
  if (q.l->limb) { V3 pa = p - q.a, ba = q.b - q.a; float h = clamp01(Vector3DotProduct(pa, ba) * q.invLen); return Vector3Length(pa - ba * h) - mixf(q.l->ra, q.l->rb, h); }
  V3 s = at(q.back, p), r = q.l->r; if (float c = q.l->corner; c > 0) { V3 w{std::fabs(s.x) - r.x + c, std::fabs(s.y) - r.y + c, std::fabs(s.z) - r.z + c}; return Vector3Length({std::max(w.x, 0.f), std::max(w.y, 0.f), std::max(w.z, 0.f)}) + std::min(std::max({w.x, w.y, w.z}), 0.f) - c; }
  V3 u{s.x / r.x, s.y / r.y, s.z / r.z}, w{u.x / r.x, u.y / r.y, u.z / r.z}; float k0 = Vector3Length(u), k1 = Vector3Length(w); return k1 < 1e-6f ? -std::min({r.x, r.y, r.z}) : k0 * (k0 - 1) / k1;
}
float melt(float a, float b, float k) { float h = std::max(k - std::fabs(a - b), 0.f) / k; return std::min(a, b) - h * h * k * .25f; }
struct Field {
  std::vector<Ready> shapes, paints;
  float operator()(V3 p) const { float d = 1e3f; for (auto &q : shapes) { if (q.l->mode == Lump::ADD) { float far = Vector3Distance(p, q.mid) - q.reach; if (far > d + q.l->k) continue; d = melt(d, away(q, p), q.l->k); } else d = -melt(-d, away(q, p), q.l->k); } return d; }
  V3 slope(V3 p, float e) const { const Field &f = *this; V3 n{f(p + V3{e, 0, 0}) - f(p - V3{e, 0, 0}), f(p + V3{0, e, 0}) - f(p - V3{0, e, 0}), f(p + V3{0, 0, e}) - f(p - V3{0, 0, e})}; float l = Vector3Length(n); return l > 1e-9f ? n / l : V3{0, 1, 0}; }
};
template <class F> void share(int n, F work) {
#if defined(__EMSCRIPTEN__)
  for (int i = 0; i < n; i++) work(i); return; // A browser gives the game one thread.
#endif
  int many = std::clamp(int(std::thread::hardware_concurrency()), 1, 8); std::vector<std::thread> all; for (int t = 0; t < many; t++) all.emplace_back([=] { for (int i = t; i < n; i += many) work(i); }); for (auto &t : all) t.join(); }
}

SkinMesh Sculpt::build(const std::vector<Xf> &bind, const std::vector<int> &parent, float body) const {
  SkinMesh out; int layers = 0; for (auto &l : lumps) layers = std::max(layers, l.layer + 1);
  for (int layer = 0; layer < layers; layer++) {
    const float cell = layer < 2 ? body : body * .7f; // Leaves, bows and horns are thin, so they get a finer skin.
    Field f; V3 lo{1e9f, 1e9f, 1e9f}, hi{-1e9f, -1e9f, -1e9f};
    for (auto &l : lumps) if (l.layer == layer) {
      const Xf &j = bind[l.joint]; Ready q{&l, inverse(j * l.local), at(j, l.a), at(j, l.b), 0, {}, 0}; if (l.limb) { q.invLen = 1 / std::max(1e-8f, Vector3LengthSqr(q.b - q.a)); q.mid = (q.a + q.b) * .5f; q.reach = Vector3Distance(q.a, q.b) * .5f + std::max(l.ra, l.rb); } else { q.mid = at(j, l.local.p); q.reach = l.corner > 0 ? Vector3Length(l.r) : std::max({l.r.x, l.r.y, l.r.z}); }
      if (l.mode == Lump::PAINT) { f.paints.push_back(q); continue; } f.shapes.push_back(q); if (l.mode == Lump::ADD) { V3 m{q.reach, q.reach, q.reach}; lo = Vector3Min(lo, q.mid - m); hi = Vector3Max(hi, q.mid + m); }
    }
    if (f.shapes.empty()) continue; V3 edge{cell * 2, cell * 2, cell * 2}; lo = lo - edge; hi = hi + edge; const int X = int((hi.x - lo.x) / cell) + 2, Y = int((hi.y - lo.y) / cell) + 2, Z = int((hi.z - lo.z) / cell) + 2;
    std::vector<float> g(size_t(X) * Y * Z); auto id = [=](int x, int y, int z) { return (size_t(z) * Y + y) * X + x; }; auto place = [=](int x, int y, int z) { return V3{lo.x + x * cell, lo.y + y * cell, lo.z + z * cell}; };
    share(Z, [&](int z) { for (int y = 0; y < Y; y++) for (int x = 0; x < X;) { float d = f(place(x, y, z)); g[id(x, y, z)] = d; int skip = d > cell * 3 ? int(d / cell * .6f) : 1; for (int s = 1; s < skip && x + s < X; s++) g[id(x + s, y, z)] = d; x += std::max(1, skip); } });
    // One point in every cell the skin passes through, then a square across every edge that crosses it.
    std::vector<int> point(g.size(), -1); int first = int(out.v.size()); std::vector<V3> spots;
    for (int z = 0; z + 1 < Z; z++) for (int y = 0; y + 1 < Y; y++) for (int x = 0; x + 1 < X; x++) {
      float c[8]; int in = 0; for (int i = 0; i < 8; i++) { c[i] = g[id(x + (i & 1), y + (i >> 1 & 1), z + (i >> 2))]; in += c[i] < 0; } if (in == 0 || in == 8) continue; V3 sum{0, 0, 0}; int n = 0;
      for (int i = 0; i < 8; i++) for (int bit : {1, 2, 4}) if (!(i & bit) && (c[i] < 0) != (c[i | bit] < 0)) { float t = c[i] / (c[i] - c[i | bit]); V3 p{float(i & 1), float(i >> 1 & 1), float(i >> 2)}; (bit == 1 ? p.x : bit == 2 ? p.y : p.z) += t; sum = sum + p; n++; }
      point[id(x, y, z)] = int(spots.size()); spots.push_back(place(x, y, z) + sum * (cell / n));
    }
    out.v.resize(first + spots.size());
    share(int(spots.size()), [&](int i) {
      V3 p = spots[i]; for (int k = 0; k < 2; k++) p = p - f.slope(p, cell * .3f) * std::clamp(f(p), -cell * .5f, cell * .5f); SkinVertex &v = out.v[first + i]; v.p = p; v.n = f.slope(p, cell * .5f);
      // Colour and joints from the shapes close by. Only joints that are next to each other share the skin.
      std::vector<float> near(bind.size(), 1e3f); float total = 0; Tint c{0, 0, 0}; v.gloss = 0; float best = 1e3f; for (auto &q : f.shapes) if (q.l->mode == Lump::ADD) { float d = away(q, p); near[q.l->joint] = std::min(near[q.l->joint], d); best = std::min(best, d); }
      for (auto &q : f.shapes) if (q.l->mode == Lump::ADD) { float w = std::exp(-(away(q, p) - best) * 34); total += w; c = {c.r + q.l->c.r * w, c.g + q.l->c.g * w, c.b + q.l->c.b * w}; v.gloss += q.l->gloss * w; } c = {c.r / total, c.g / total, c.b / total}; v.gloss /= total;
      for (auto &q : f.paints) { float t = 1 - smooth(-q.l->k * .5f, q.l->k * .5f, away(q, p)); c = blend(c, q.l->c, t); }
      float open = 1; for (float h : {.05f, .12f, .24f}) open -= std::max(0.f, h - f(p + v.n * h)) * (h < .1f ? 3.2f : h < .2f ? 1.6f : .9f); v.col[0] = c.r; v.col[1] = c.g; v.col[2] = c.b; v.col[3] = std::clamp(open, .25f, 1.f);
      int main = 0; for (size_t j = 1; j < near.size(); j++) if (near[j] < near[main]) main = int(j); std::array<std::pair<float, int>, 4> top{}; top.fill({0, main});
      for (size_t j = 0; j < near.size(); j++) { if (near[j] > 900 || (int(j) != main && parent[j] != main && parent[main] != int(j))) continue; float w = std::exp(-(near[j] - near[main]) * 24); auto &least = *std::min_element(top.begin(), top.end()); if (w > least.first) least = {w, int(j)}; }
      float sum = 0; for (auto &t : top) sum += t.first; for (int k = 0; k < 4; k++) { v.joint[k] = float(top[k].second); v.weight[k] = top[k].first / sum; }
    });
    auto quad = [&](int a, int b, int c, int d, bool turn) { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (turn) std::swap(b, d); for (int q : {a, b, c, a, c, d}) out.i.push_back((unsigned short)(first + q)); };
    for (int z = 1; z + 1 < Z; z++) for (int y = 1; y + 1 < Y; y++) for (int x = 1; x + 1 < X; x++) { bool in = g[id(x, y, z)] < 0; auto P = [&](int a, int b, int c) { return point[id(a, b, c)]; };
      if (in != (g[id(x + 1, y, z)] < 0)) quad(P(x, y - 1, z - 1), P(x, y, z - 1), P(x, y, z), P(x, y - 1, z), !in); if (in != (g[id(x, y + 1, z)] < 0)) quad(P(x - 1, y, z - 1), P(x - 1, y, z), P(x, y, z), P(x, y, z - 1), !in); if (in != (g[id(x, y, z + 1)] < 0)) quad(P(x - 1, y - 1, z), P(x, y - 1, z), P(x, y, z), P(x - 1, y, z), !in); }
  }
  if (out.v.size() > 65000) TraceLog(LOG_WARNING, "A body has too many points: %i", int(out.v.size())); return out;
}

// ---- Finished bodies for the browser. Neighbours are alike, so only the differences are kept, and bytes of one kind stand together: that packs about ten times smaller. The way the skin faces is worked out again from its triangles.
#include <cstdio>
#include <cstring>
namespace skins {
struct Stamp { int lumps, joints, points, corners; double sum; V3 lo, size; float top, none; };
static_assert(sizeof(Stamp) == 56);
static const char NAME[8] = {'P', 'A', 'W', 'S', 'K', 'I', 'N', '2'}; enum { PLANES = 18 };
static bool writing = false; static std::vector<unsigned char> book; static size_t at = 0;
static Stamp stampOf(const Sculpt &s, const std::vector<Xf> &bind, float fine) {
  Stamp q{}; q.lumps = int(s.lumps.size()); q.joints = int(bind.size()); q.sum = fine * 1000; int i = 1;
  for (auto &l : s.lumps) { const float all[] = {float(l.mode), float(l.joint), float(l.layer), l.local.x.x, l.local.x.y, l.local.y.z, l.local.z.x, l.local.p.x, l.local.p.y, l.local.p.z, l.r.x, l.r.y, l.r.z, l.a.x, l.a.y, l.a.z, l.b.x, l.b.y, l.b.z, l.ra, l.rb, l.k, l.c.r, l.c.g, l.c.b, l.gloss, l.corner}; for (float v : all) q.sum += double(v) * (1 + i++ % 97); }
  for (auto &b : bind) for (float v : {b.p.x, b.p.y, b.p.z, b.x.x, b.y.z, b.z.x}) q.sum += double(v) * (1 + i++ % 97); // Where the joints are counts too.
  return q;
}
void record() { writing = true; book.assign(NAME, NAME + 8); }
bool recording() { return writing; }
static size_t bytesOf(const Stamp &q) { return size_t(q.points) * PLANES + size_t(q.corners) * 2; }
/** Three numbers for where, one for how shiny, four for the colour, four joints and three weights. The fourth weight is what is left. */
void keep(const Sculpt &s, const std::vector<Xf> &bind, float fine, const SkinMesh &m) {
  if (!writing) return; Stamp q = stampOf(s, bind, fine); q.points = int(m.v.size()); q.corners = int(m.i.size()); V3 lo{1e9f, 1e9f, 1e9f}, hi{-1e9f, -1e9f, -1e9f}; q.top = .01f; for (auto &v : m.v) { lo = Vector3Min(lo, v.p); hi = Vector3Max(hi, v.p); for (float c : v.col) q.top = std::max(q.top, c); } q.lo = lo; q.size = Vector3Max(hi - lo, {1e-4f, 1e-4f, 1e-4f});
  const size_t n = m.v.size(); std::vector<unsigned char> out(bytesOf(q)); int was[3] = {}, tint[4] = {}; auto byte = [](float v) { return int(std::lround(clamp01(v) * 255)); };
  for (size_t i = 0; i < n; i++) { const SkinVertex &v = m.v[i]; const float p[] = {(v.p.x - lo.x) / q.size.x, (v.p.y - lo.y) / q.size.y, (v.p.z - lo.z) / q.size.z}; size_t k = 0; auto put = [&](int b) { out[k++ * n + i] = (unsigned char)b; };
    for (int a = 0; a < 3; a++) { const int now = int(std::lround(clamp01(p[a]) * 4095)), d = now - was[a], z = d < 0 ? -d * 2 - 1 : d * 2; was[a] = now; put(z); put(z >> 8); } put(byte(v.gloss)); for (int a = 0; a < 4; a++) { const int now = byte(std::sqrt(std::max(0.f, v.col[a]) / q.top)); put(now - tint[a]); tint[a] = now; } for (float j : v.joint) put(int(j)); for (int a = 0; a < 3; a++) put(byte(v.weight[a])); }
  int last = 0; const size_t c = m.i.size(), from = n * PLANES; for (size_t i = 0; i < c; i++) { const int d = int(m.i[i]) - last, z = d < 0 ? -d * 2 - 1 : d * 2; last = m.i[i]; if (z > 65535) { TraceLog(LOG_WARNING, "This body is too big to keep"); return; } out[from + i] = (unsigned char)z; out[from + c + i] = (unsigned char)(z >> 8); }
  const auto *b = reinterpret_cast<const unsigned char *>(&q); book.insert(book.end(), b, b + sizeof q); book.insert(book.end(), out.begin(), out.end());
}
bool save(const char *file) { writing = false; FILE *f = std::fopen(file, "wb"); if (!f) return false; const bool ok = std::fwrite(book.data(), 1, book.size(), f) == book.size(); std::printf("%i bytes of finished bodies\n", int(book.size())); return std::fclose(f) == 0 && ok; }
bool open(const char *file) {
  FILE *f = std::fopen(file, "rb"); if (!f) return false; std::fseek(f, 0, SEEK_END); const long n = std::ftell(f); std::rewind(f); book.resize(size_t(std::max(0l, n))); const bool ok = std::fread(book.data(), 1, book.size(), f) == book.size() && n > 8 && !std::memcmp(book.data(), NAME, 8); std::fclose(f); at = 8; if (!ok) book.clear(); return ok;
}
bool take(const Sculpt &s, const std::vector<Xf> &bind, float fine, SkinMesh &to) {
  if (writing || at + sizeof(Stamp) > book.size()) return false; Stamp q; std::memcpy(&q, &book[at], sizeof q); if (q.points < 0 || q.corners < 0 || q.points > 65535) return false; const unsigned char *b = &book[at] + sizeof q; if (bytesOf(q) > book.size() - at - sizeof q) return false; at += sizeof q + bytesOf(q);
  const Stamp want = stampOf(s, bind, fine); if (want.lumps != q.lumps || want.joints != q.joints || std::fabs(want.sum - q.sum) > .05) { TraceLog(LOG_WARNING, "A finished body is out of date, so it is made again (%.4f, not %.4f). Run --bake.", want.sum, q.sum); return false; }
  const size_t n = size_t(q.points), c = size_t(q.corners), from = n * PLANES; to.v.assign(n, SkinVertex{}); to.i.resize(c); int was[3] = {}; unsigned char tint[4] = {}; auto un = [](int z) { return z & 1 ? -(z + 1) / 2 : z / 2; };
  for (size_t i = 0; i < n; i++) { SkinVertex &v = to.v[i]; size_t k = 0; auto get = [&] { return int(b[k++ * n + i]); }; float p[3]; for (int a = 0; a < 3; a++) { const int low = get(); was[a] += un(low | get() << 8); p[a] = was[a] / 4095.f; } v.p = {q.lo.x + p[0] * q.size.x, q.lo.y + p[1] * q.size.y, q.lo.z + p[2] * q.size.z}; v.gloss = get() / 255.f; for (int a = 0; a < 4; a++) { tint[a] = (unsigned char)(tint[a] + get()); const float t = tint[a] / 255.f; v.col[a] = t * t * q.top; } for (float &j : v.joint) j = float(get()); /* The weights must add up to exactly one, or a body far from the middle of the world is torn apart. */ int part[4] = {}, all = 0; for (int a = 0; a < 3; a++) all += part[a] = get(); part[3] = 255 - all; if (part[3] <= 2) part[3] = 0; else all = 255; for (int a = 0; a < 4; a++) v.weight[a] = all > 0 ? float(part[a]) / float(all) : a == 0 ? 1.f : 0.f; }
  int last = 0; for (size_t i = 0; i < c; i++) { last += un(b[from + i] | b[from + c + i] << 8); if (last < 0 || last >= q.points) { to = {}; return false; } to.i[i] = (unsigned short)last; }
  for (size_t i = 0; i + 2 < c; i += 3) { SkinVertex &x = to.v[to.i[i]], &y = to.v[to.i[i + 1]], &z = to.v[to.i[i + 2]]; const V3 f = Vector3CrossProduct(y.p - x.p, z.p - x.p); x.n = x.n + f; y.n = y.n + f; z.n = z.n + f; } for (auto &v : to.v) { const float l = Vector3Length(v.n); v.n = l > 1e-12f ? v.n / l : V3{0, 1, 0}; }
  return true;
}
}
