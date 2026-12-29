// The index: every hero, friend, enemy, boss, egg and fruit in a small box, with its name above and where it lives below.
#include "view.h"
#include "place.h"
#include <algorithm>
#include <fstream>

namespace {
/** Where the animals of the C++ game stand in the index, one for every Kind. */
const char *const FOE[KINDS] = {"foe:beetle", "wild:magpie", "wild:goat", "foe:ladybug", "foe:snake", "foe:boar", "foe:bee", "foe:grasshopper", "foe:coral", "foe:crab", "foe:jelly", "foe:starfish", "foe:lava", "foe:salamander", "foe:scorpion", "foe:fireant", "foe:wolf", "foe:bear", "foe:dragonfly", "foe:hawk", "foe:bat", "foe:owl", "foe:golem", "foe:ram", "foe:rhino", "foe:tortoise", "foe:clownfish", "foe:puffer", "foe:swordfish", "foe:angler", "foe:shark", "foe:croc", "foe:orca", "foe:serpent", "foe:seaweed", "foe:kraken", "foe:kingcrab", "foe:jellyqueen", "foe:biglava", "foe:armadillo", "foe:magmacrab", "foe:snail", "foe:dragon", "foe:lion", "foe:phoenix", "foe:dino", "foe:treefrog", "foe:parrot", "foe:anteater", "foe:jaguar", "foe:harpy", "foe:cobra", "foe:caterpillar", "foe:mole", "foe:weasel", "foe:hedgehog"};
const char *const ANIMAL[rules::ANIMALS] = {"cat", "dog", "elephant", "giraffe", "rabbit", "gorilla"}, *const BERRY[rules::ELEMENTS] = {"fruit:peckerberry", "fruit:coralberry", "fruit:fireberry"};
std::string heroName(int who, int stage) { return std::string("hero:") + ANIMAL[who] + ":" + rules::STAGES[stage].name; } std::string palName(int who) { return std::string("pal:") + ANIMAL[who]; }
/** How much room an animal of the C++ game needs: height and length. */
constexpr float ROOM[FILMED][2] = {{1.7f, 2.1f}, {1.5f, 1.9f}, {2.0f, 1.9f}, {1.3f, 2.0f}, {4.4f, 7.2f}, {2.6f, 3.0f}};
const V3 AWAY{3000, 1000, 3000}; // Far from the meadow, so nothing of it is in the picture.
constexpr float TALL = 14, FAR = 39.7f, DOWN = .24f; const Color CREAM{255, 248, 234, 255}, INK{38, 52, 58, 255}, FAINT{96, 112, 116, 255};
const char *const GALAXY[3] = {"Old galaxy", "New galaxy", "The moon"}, *const GROUP[Figure::FIGURES] = {"Heroes", "Pink friends", "Eggs", "Small enemies", "Bosses", "Fruits"}; constexpr int ORDER[Figure::FIGURES] = {Figure::HERO, Figure::PAL, Figure::EGG, Figure::MINION, Figure::BOSS, Figure::FRUIT};
}

void View::openIndex() {
  figures = loadFigures(assetFile("animals.bin")); size_t after = figures.size(); for (size_t i = 0; i < figures.size(); i++) if (figures[i].kind == Figure::MINION && figures[i].galaxy == 1) after = i + 1;
  std::vector<Figure> wild; for (int k = 0; k < KINDS; k++) if (std::string(FOE[k]).starts_with("wild:")) { Figure f; f.id = FOE[k]; f.name = KIND[k].name; f.where = "Mossway Meadow"; f.kind = Figure::MINION; wild.push_back(f); } figures.insert(figures.begin() + long(after), wild.begin(), wild.end());
  // The rabbit and the gorilla have moved to the old galaxy, and the T-Rex and the dragon to the new one, each with their friends, eggs and enemies.
  for (auto &f : figures) { static const std::set<std::string> OLD{"foe:caterpillar", "foe:mole", "foe:weasel", "foe:hedgehog", "fruit:clover", "egg:black", "egg:rainbow", "foe:treefrog", "foe:jaguar", "foe:parrot", "foe:harpy", "foe:anteater", "foe:cobra"}, NEW{"foe:compy", "foe:trike", "foe:raptor", "foe:trikemom", "foe:ptero", "foe:rival", "foe:wisp", "foe:griffin", "foe:gargoyle", "foe:hydra", "foe:crystalbug", "foe:shadow"}; auto of = [&](const char *who) { return f.id.starts_with(std::string("hero:") + who) || f.id.starts_with(std::string("pal:") + who); }; if (of("gorilla") || of("rabbit") || OLD.count(f.id)) f.galaxy = 1; else if (of("trex") || of("dragon") || NEW.count(f.id)) f.galaxy = 2; if (f.id == "egg:rainbow") f.where = "Jungle Planet"; }
  own.assign(figures.size(), -1); for (size_t i = 0; i < figures.size(); i++) { for (int k = 0; k < FILMED; k++) if (figures[i].id == FOE[k]) own[i] = CREATURES + k; { const std::string &id = figures[i].id; if (id.starts_with("hero:gorilla:")) own[i] = id.ends_with("rainbow") ? 18 : id == "hero:gorilla:0" ? 16 : 17; if (id.starts_with("pal:gorilla")) own[i] = id.ends_with("rainbow") ? 20 : 19; if (id == "hero:rabbit:clover") own[i] = 21; if (id == "pal:rabbit") own[i] = 22; } for (int k = 0; k < rules::WORLDLY; k++) { for (int e = 0; e < rules::ELEMENTS; e++) if (figures[i].id == heroName(k, e)) own[i] = e * 4 + k; if (figures[i].id == palName(k)) own[i] = 12 + k; } } // Below CREATURES are the bodies of the heroes themselves.
  for (int k = 0; k < KINDS; k++) { film[k] = -1; for (size_t i = 0; i < figures.size(); i++) if (figures[i].id == FOE[k]) film[k] = int(i); }
  std::ifstream in(keptFile("index.txt")); for (std::string line; std::getline(in, line);) for (auto &f : figures) if (f.id == line) known.insert(line);
}
void View::keep() const { if (!record) return; std::string all; for (auto &id : known) all += id + "\n"; std::ofstream(keptFile("index.txt"), std::ios::trunc) << all; }
void View::forget() { known.clear(); fresh.clear(); keep(); }
void View::meet(const std::string &id) { if (!known.insert(id).second) return; for (auto &f : figures) if (f.id == id) fresh = f.name; freshT = 3.5f; keep(); }
void View::notice(const Game &g) {
  if (g.war.on && !g.finale) return; // Only trying the battle out.
  const bool ape = g.who == rules::GORILLA; if (ape) { const int age = g.war.on ? 2 : g.phase; meet("hero:gorilla:" + std::to_string(age) + (g.lucky && age ? ":rainbow" : "")); if (g.egg) { const bool rare = g.egg == rules::RAINBOW_EGG; meet(rare ? "egg:rainbow" : "egg:black"); meet(rare ? "pal:gorilla:rainbow" : "pal:gorilla"); } } else { meet(g.who == rules::RABBIT ? "hero:rabbit:clover" : heroName(g.who, g.stage)); meet(palName(g.who)); } for (auto &e : g.enemies) if (!e.gone && !e.hidden() && flat(e.pos, g.hero.pos) < 16) meet(FOE[e.kind]); if (!ape) for (auto &b : g.berries) if (flat(b.pos, g.hero.pos) < 1.7f) meet(g.who == rules::RABBIT ? "fruit:clover" : BERRY[g.stage]);
}
/** Where every box goes. y counts from the top of the list. */
void View::layout(std::vector<Box> &boxes, std::vector<std::pair<float, std::string>> &titles, float &whole) const {
  float u = unit(), W = float(GetScreenWidth()), side = 30 * u, gap = 14 * u; int across = std::max(2, int((W - side * 2 + gap) / (176 * u + gap))); float w = (W - side * 2 + gap) / across - gap, h = 218 * u, y = 8 * u;
  for (int kind : ORDER) {
    int n = 0, got = 0; for (auto &f : figures) if (f.galaxy == galaxy && f.kind == kind) { n++; got += known.count(f.id) > 0; } if (!n) continue; titles.push_back({y + 16 * u, TextFormat("%s: %i of %i", kind == Figure::PAL ? "Little friends" : GROUP[kind], got, n)}); y += 40 * u; int i = 0;
    for (size_t f = 0; f < figures.size(); f++) if (figures[f].galaxy == galaxy && figures[f].kind == kind) { boxes.push_back({int(f), {side + (i % across) * (w + gap), y + float(i / across) * (h + gap), w, h}}); i++; } y += float((n + across - 1) / across) * (h + gap) + 10 * u;
  }
  whole = y;
}
float View::listTop() const { return 104 * unit(); }
/** One animal, made to fit a box that is `room` wide and high in the picture. */
void View::show(Gfx &x, int i, V3 at, float room, float t, bool hidden) {
  const Figure &f = figures[i]; int mine = own[i]; float yaw = std::sin(t * .5f) * .35f + .45f; const float white = hidden ? -1.f : 0; auto place = [&](float s, float height) { return sized(euler({-.08f, 0, 0}, at) * euler({0, yaw, 0}) * euler({0, 0, 0}, {0, -height * s * .5f, 0}), {s, s, s}); };
  if (mine >= 0 && mine < CREATURES) { // The very same body as in the game. It stands, walks, runs and shows its attacks.
    const bool pal = (mine >= 12 && mine < 16) || (mine > 18 && mine != 21); HeroBody &b = *bodies[size_t(mine)]; const float tall = b.kind == rules::GIRAFFE ? 4.0f : b.kind == 5 ? 3.75f : 3.1f; float q = std::fmod(t + mine * 1.7f, 9.f), speed = q < 2.4f ? 0 : q < 4.6f ? 2.4f : q < 6.2f ? 8 : 0; Move m = pal ? NONE : q > 6.4f && q < 6.9f ? HIT_R : q > 7.2f && q < 8.2f ? WAVE : NONE; float k = m == HIT_R ? (q - 6.4f) * 2 : q - 7.2f; auto &s = steps[mine]; s += speed * step * TAU / strideOf(std::max(speed, .1f)); b.rise = 0; b.pose(t, s, speed, 0, m != NONE ? 1.f : 0.f, false, false, m, m == NONE ? 0 : k); b.rig.ease(shown[mine], 1 - std::exp(-step * 14)); b.rig.draw(x, place(room / (tall + .25f), tall), white);
  } else if (mine >= CREATURES) {
    int k = mine - CREATURES; Creature &c = animals[k]; float q = std::fmod(t + k * .9f, 6.f), wind = q > 4 && q < 4.8f ? (q - 4) / .8f : 0; bool dash = q >= 4.8f && q < 5.3f; float moving = q < 4 ? 1.f : 0.f, up = k == MAGPIE ? smooth(1.4f, 1.9f, q) * (1 - smooth(5.5f, 6, q)) : 1; c.under.clear(); c.walk = t * 6; if (k == MAGPIE) moving = 1 - up; c.pose(Kind(k), t, moving, wind, dash, up); c.rig.ease(shown[mine], 1 - std::exp(-step * 14)); float s = std::min(room / ROOM[k][0], room / ROOM[k][1]) * .92f; Xf p = place(s, ROOM[k][0]); if (k == SNAKE) p = p * euler({0, .5f, 0}, {0, 0, 1.2f}); c.rig.draw(x, p, white);
  } else {
    V3 size = f.hi - f.lo; float s = room * .92f / std::max({size.y, size.x, size.z * .8f, .1f}); if (f.still()) yaw = t * .7f; Xf p = place(s, size.y) * euler({0, 0, 0}, V3{(f.lo.x + f.hi.x) * -.5f, -f.lo.y, (f.lo.z + f.hi.z) * -.5f}); f.draw(x, p, t + i * .37f, hidden);
  }
}
void View::index(Gfx &x, float t, float dt) {
  float u = unit(), W = float(GetScreenWidth()), H = float(GetScreenHeight()), per = TALL / H; step = dt; std::vector<Box> boxes; std::vector<std::pair<float, std::string>> titles; float whole = 0; layout(boxes, titles, whole); float top = listTop(); most = std::max(0.f, whole - (H - top) + 20 * u); scroll = std::clamp(scroll, 0.f, most); smoothScroll += (scroll - smoothScroll) * std::min(1.f, dt > 0 ? dt * 16 : 1);
  Camera3D c{}; c.position = AWAY; c.fovy = float(2 * std::atan(TALL * .5f / FAR) * RAD2DEG); V3 fwd{0, -std::sin(DOWN), -std::cos(DOWN)}, up{0, std::cos(DOWN), -std::sin(DOWN)}; c.target = AWAY + fwd; c.up = {0, 1, 0};
  auto spot = [&](float px, float py, float nearer) { V3 p = AWAY + fwd * FAR + V3{1, 0, 0} * ((px - W / 2) * per) + up * ((H / 2 - py) * per); return p + Vector3Normalize(AWAY - p) * nearer; }; const Tint card(0xcfe4e2), blank(0xdfe6e0);
  if (big >= 0) { show(x, big, spot(W / 2, H * .52f, 3), TALL * .56f, t, !known.count(figures[big].id) && !all); }
  else for (auto &b : boxes) { float y = b.at.y - smoothScroll + top; if (y + b.at.height < top - 20 * u || y > H + 10) continue; bool has = all || known.count(figures[b.figure].id); float face = b.at.height - 74 * u, cy = y + 34 * u + face / 2; x.put(BOX, makeInst(sized(euler({-DOWN, 0, 0}, spot(b.at.x + b.at.width / 2, cy, -2.2f)), {b.at.width * per * 1.055f, face * per * 1.055f, .25f}), has ? card : blank, .1f, 0)); show(x, b.figure, spot(b.at.x + b.at.width / 2, cy, 0), std::min(face, b.at.width) * per * .8f, t, !has); }
  Light l{}; l.sunDir = Vector3Normalize({.45f, .75f, .8f}); l.sun = Tint(1.45f, 1.36f, 1.22f); l.sky = Tint(.42f, .46f, .5f); l.ground = Tint(.3f, .28f, .25f); const Tint back(1.0f, .93f, .8f); l.fog = l.top = l.mid = l.low = back; l.fogDensity = 0; l.exposure = 1; l.dark = 0; x.render(c, l, t, AWAY + fwd * FAR, AWAY, true, false);
  // Words
  auto plain = [&](const std::string &s, float px, float y, float size, Color ink, float room, bool middle = true) { size *= u; Vector2 m = MeasureTextEx(font, s.c_str(), size, 0); if (m.x > room) { size *= room / m.x; m = MeasureTextEx(font, s.c_str(), size, 0); } DrawTextEx(font, s.c_str(), {middle ? px - m.x / 2 : px, y - m.y / 2}, size, 0, ink); };
  if (big >= 0) { const Figure &f = figures[big]; plain(f.name, W / 2, H * .13f, 50, INK, W * .8f); plain(f.where, W / 2, H * .91f, 26, FAINT, W * .8f); plain("Back to the index", W / 2, H * .965f, 18, FAINT, W * .5f); return; }
  for (auto &b : boxes) { float y = b.at.y - smoothScroll + top; if (y + b.at.height < top || y > H) continue; const Figure &f = figures[b.figure]; bool has = all || known.count(f.id); float mid = b.at.x + b.at.width / 2; plain(has ? f.name : "???", mid, y + 17 * u, 20, INK, b.at.width); size_t cut = f.where.size() > 34 ? f.where.find(' ', f.where.size() / 2) : std::string::npos; float foot = y + b.at.height - 22 * u; if (cut == std::string::npos) plain(f.where, mid, foot, 15.5f, FAINT, b.at.width); else { plain(f.where.substr(0, cut), mid, foot - 4 * u, 14, FAINT, b.at.width); plain(f.where.substr(cut + 1), mid, foot + 11 * u, 14, FAINT, b.at.width); } }
  for (auto &[y, s] : titles) { float py = y - smoothScroll + top; if (py > top - 30 * u && py < H + 30) plain(s, 30 * u, py, 25, INK, W, false); }
  DrawRectangle(0, 0, int(W), int(top), CREAM); DrawRectangle(0, int(top) - 2, int(W), 2, {214, 206, 188, 255}); int n = 0, got = 0; for (auto &f : figures) if (f.galaxy == galaxy) { n++; got += known.count(f.id) > 0; } plain("Index", 30 * u, 34 * u, 40, INK, W, false); plain(TextFormat("%i of %i found", got, n), 150 * u, 38 * u, 21, FAINT, W, false);
  for (int i = 0; i < 4; i++) { Rectangle r = tab(i); bool on = i + 1 == galaxy; DrawRectangleRounded(r, .3f, 8, i == 3 ? Color{206, 92, 70, 255} : on ? Color{58, 124, 118, 255} : Color{222, 230, 224, 255}); plain(i == 3 ? "Close" : GALAXY[i], r.x + r.width / 2, r.y + r.height / 2, 20, on || i == 3 ? WHITE : INK, r.width * .92f); }
  if (most > 0) { float room = H - top - 16 * u, part = std::max(40 * u, room * (H - top) / whole); DrawRectangleRounded({W - 12 * u, top + 8 * u + (room - part) * smoothScroll / most, 6 * u, part}, 1, 6, {150, 164, 160, 255}); }
}
Rectangle View::tab(int i) const { float u = unit(), W = float(GetScreenWidth()); if (i == 3) return {W - 130 * u, 14 * u, 100 * u, 38 * u}; return {30 * u + i * 142 * u, 58 * u, 132 * u, 36 * u}; }
/** Mouse, finger, keys and controller. False when the index should close. */
bool View::indexInput(int padId, float dt) {
  float u = unit(); auto pressed = [&](int b) { return padId >= 0 && IsGamepadButtonPressed(padId, b); }; if (IsKeyPressed(KEY_ESCAPE) || IsKeyPressed(KEY_I) || pressed(GAMEPAD_BUTTON_RIGHT_FACE_RIGHT)) { if (big < 0) return false; big = -1; return true; }
  auto go = [&](int g) { galaxy = (g + 2) % 3 + 1; scroll = smoothScroll = 0; big = -1; }; if (IsKeyPressed(KEY_RIGHT) || pressed(GAMEPAD_BUTTON_RIGHT_TRIGGER_1)) go(galaxy + 1); if (IsKeyPressed(KEY_LEFT) || pressed(GAMEPAD_BUTTON_LEFT_TRIGGER_1)) go(galaxy - 1);
  float push = float(IsKeyDown(KEY_DOWN) || IsKeyDown(KEY_S)) - float(IsKeyDown(KEY_UP) || IsKeyDown(KEY_W)); if (padId >= 0) { push += float(IsGamepadButtonDown(padId, GAMEPAD_BUTTON_LEFT_FACE_DOWN)) - float(IsGamepadButtonDown(padId, GAMEPAD_BUTTON_LEFT_FACE_UP)); for (int a : {GAMEPAD_AXIS_LEFT_Y, GAMEPAD_AXIS_RIGHT_Y}) { float v = GetGamepadAxisMovement(padId, a); if (std::fabs(v) > .2f) push += v; } } scroll += push * dt * 900 * u - GetMouseWheelMove() * 90 * u;
  Vector2 m = GetMousePosition(); if (IsMouseButtonPressed(MOUSE_BUTTON_LEFT)) { held = m; dragged = false; } if (IsMouseButtonDown(MOUSE_BUTTON_LEFT) && big < 0) { if (Vector2Distance(m, held) > 9 * u) dragged = true; if (dragged) { scroll -= GetMouseDelta().y; smoothScroll = scroll; } }
  if (IsMouseButtonReleased(MOUSE_BUTTON_LEFT) && !dragged) { if (big >= 0) { big = -1; return true; } if (CheckCollisionPointRec(m, tab(3))) return false; for (int i = 0; i < 3; i++) if (CheckCollisionPointRec(m, tab(i))) { go(i + 1); return true; } std::vector<Box> boxes; std::vector<std::pair<float, std::string>> titles; float whole; layout(boxes, titles, whole); if (m.y > listTop()) for (auto &b : boxes) { Rectangle r = b.at; r.y += listTop() - smoothScroll; if (known.count(figures[b.figure].id) && CheckCollisionPointRec(m, r)) big = b.figure; } }
  scroll = std::clamp(scroll, 0.f, most); return true;
}
