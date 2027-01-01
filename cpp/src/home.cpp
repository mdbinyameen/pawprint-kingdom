// Kingdom route, hero selection and game preferences.
#include "view.h"
static const Color PAPER{255, 248, 236, 255}, INK{20, 36, 43, 255}, ROSE{255, 194, 59, 255}, EDGE{20, 36, 43, 140}, DEEP{8, 26, 33, 199}, SUN{255, 216, 77, 255};
static constexpr float EM = 1.27f; // The font counts its size from top to bottom, not by the letter size.

float View::boldWide(const std::string &t, float size) const { return MeasureTextEx(font, t.c_str(), size * EM * unit(), size * .035f * unit()).x; }
/** The font has one weight, so thick letters are drawn a few times, slightly apart. */
void View::bold(const std::string &t, float x, float y, float size, Color c) const {
  float u = unit(), s = size * EM * u, o = size * .032f * u; for (int i = 0; i < 8; i++) DrawTextEx(font, t.c_str(), {x + std::cos(i * PI / 4) * o, y - s / 2 + std::sin(i * PI / 4) * o * .6f}, s, size * .035f * u, c); DrawTextEx(font, t.c_str(), {x, y - s / 2}, s, size * .035f * u, c);
}
/** Everything that can be pressed now, in the order of the arrow keys. */
std::vector<View::Item> View::homeItems(const Settings &s, const Game &g, bool going) const {
  std::vector<Item> all; const float u = unit(), W = float(GetScreenWidth()), H = float(GetScreenHeight()); auto wide = [&](const std::string &t, float size, float pad) { return boldWide(t, size) + pad * 2 * u; };
  if (panel == SETTINGS) { const char *t[] = {"Effects", "Screen shake", "Shadows", "Glow", "Controller rumble", "Music", "Moonlit map"}; const bool on[] = {s.sound, s.shake, s.shadows, s.glow, s.rumble, s.music, s.night}; Rectangle p = homePanel(); for (int i = 0; i < 7; i++) all.push_back({SET + i, {p.x + 24 * u, p.y + (68 + i * 46) * u, p.width - 48 * u, 40 * u}, t[i], on[i] ? TICKED : TICK}); float y = p.y + p.height - 70 * u, w = wide("Done", 16, 21); all.push_back({DONE, {p.x + 24 * u, y, w, 43 * u}, "Done", PRIMARY}); all.push_back({HOW, {p.x + 36 * u + w, y, wide("How to play", 16, 21), 43 * u}, "How to play", SOFT_ONE}); all.push_back({TEACH, {p.x + 48 * u + w + wide("How to play", 16, 21), y, wide("Tutorial", 16, 21), 43 * u}, "Tutorial", SOFT_ONE}); return all; }
  if (panel == SETUP) { const char *t[] = {"Effects", "Music", "Screen shake", "Controller rumble"}; const bool on[] = {s.sound, s.music, s.shake, s.rumble}; const int id[] = {0, 5, 1, 4}; Rectangle p = homePanel(); for (int i = 0; i < 4; i++) all.push_back({SET + id[i], {p.x + 24 * u, p.y + (100 + i * 46) * u, p.width - 48 * u, 40 * u}, t[i], on[i] ? TICKED : TICK}); float y = p.y + p.height - 70 * u, w = wide("Show me how to play", 16, 21); all.push_back({TEACH, {p.x + 24 * u, y, w, 43 * u}, "Show me how to play", PRIMARY}); all.push_back({NOTEACH, {p.x + 36 * u + w, y, wide("Just play", 16, 21), 43 * u}, "Just play", SOFT_ONE}); return all; }
  if (panel == ASK) { Rectangle p = homePanel(); float y = p.y + p.height - 70 * u, w = wide("Play right now", 16, 21); all.push_back({NOW, {p.x + 24 * u, y, w, 43 * u}, "Play right now", PRIMARY}); all.push_back({LATER, {p.x + 36 * u + w, y, wide("Save and play later", 16, 21), 43 * u}, "Save and play later", PLAIN}); return all; }
  if (panel == SURE) { Rectangle p = homePanel(); float y = p.y + p.height - 70 * u, w = wide("Keep my progress", 16, 21); all.push_back({KEEP, {p.x + 24 * u, y, w, 43 * u}, "Keep my progress", PLAIN}); all.push_back({ERASE, {p.x + 34 * u + w, y, wide("Start over", 16, 21), 43 * u}, "Start over", DANGER}); return all; }
  const bool far = g.who > rules::OLD_LAST;
  const float pad = 26 * u;
  auto button = [&](int id, std::string label, float right, float y, Style style = PLAIN) {
    float w = wide(label, 16, 20);
    all.push_back({id, {right - w, y, w, 50 * u}, label, style});
    return right - w - 12 * u;
  };
  all.push_back({PLAY, {W - 232*u, H - 91*u, 204*u, 64*u}, going ? "Resume" : "Play", PRIMARY});
  float right = button(EXIT, "Quit", W - pad, pad);
  right = button(SETTINGS_, "Settings", right, pad);
  right = button(INDEX, "Index", right, pad);
  if (g.unlocked > rules::OLD_LAST) button(GALAXY_, far ? "First galaxy" : "New galaxy", right, pad);
  if (going || known.size() > 2) button(OVER, "Start over", W - 250*u, H - 84*u);
  const int start = far ? rules::OLD_LAST+1 : 0;
  const int end = far ? int(rules::ANIMALS) : rules::OLD_LAST+1;
  const int count = end-start + (far ? 0 : 1);
  float width = std::min(175*u, (W - 2*pad + 12*u)/count);
  const Vector2 stops[] = {{.295f,.53f},{.415f,.50f},{.53f,.48f},{.63f,.43f},
                           {.56f,.36f},{.66f,.30f},{.77f,.255f}};
  auto card = [&](int n, int id, std::string label, Style style) {
    float x = (W - width*count)/2 + n*width + 6*u;
    all.push_back({id, {x,H-302*u,width-12*u,178*u}, label, style, {stops[n].x*W,stops[n].y*H}});
  };
  for (int i = start; i < end; ++i) {
    bool locked = i > g.unlocked;
    card(i-start, locked ? int(LOCK) : int(CHIP)+i, rules::HEROES[i].name,
         locked ? LOCKED : i == g.who ? PRIMARY : PLAIN);
  }
  if (!far) card(count-1, g.finale ? FINALE : LOCK, "Finals", g.finale ? PRIMARY : LOCKED);
  return all;
}
Rectangle View::homePanel() const { float u = unit(), w = 460 * u, h = (panel == SETTINGS ? 478 : panel == SETUP ? 372 : panel == ASK ? 222 : 190) * u; return {panel == ASK ? GetScreenWidth() * .07f : (GetScreenWidth() - w) / 2, (GetScreenHeight() - h) / 2, w, h}; /* The new hero stands on the right. */ }
void View::home(const Settings &s, const Game &g, bool going) {
  const float u = unit(), W = float(GetScreenWidth()), H = float(GetScreenHeight()); const Panel now = panel; auto draw = [&](const std::vector<Item> &all, bool live) { int n = -1; for (auto &i : all) { n++; const Rectangle r = i.at; const bool over = live && i.style != LOCKED && (pick >= 0 ? pick == n : (CheckCollisionPointRec(GetMousePosition(), r) || (i.pin.x && CheckCollisionPointCircle(GetMousePosition(), i.pin, 26*u)))); const float curve = std::min(1.f, 28 * u / r.height), size = i.id == PLAY ? 23.f : i.id >= CHIP && i.id <= LOCK ? 15.f : 16.f, mid = r.y + r.height / 2;
      if (i.style == TICK || i.style == TICKED) { bold(i.text, r.x, mid, 16, INK); Rectangle b{r.x + r.width - 28 * u, mid - 13 * u, 26 * u, 26 * u}; DrawRectangleRounded(b, .25f, 6, i.style == TICKED ? ROSE : Color{190, 196, 196, 255}); if (i.style == TICKED) { DrawLineEx({b.x + 6 * u, b.y + 13 * u}, {b.x + 11 * u, b.y + 19 * u}, 3.5f * u, WHITE); DrawLineEx({b.x + 11 * u, b.y + 19 * u}, {b.x + 20 * u, b.y + 7 * u}, 3.5f * u, WHITE); } if (over) DrawRectangleRoundedLinesEx({b.x - 4 * u, b.y - 4 * u, b.width + 8 * u, b.height + 8 * u}, .3f, 6, 2.5f * u, SUN); continue; }
      if (i.id == LOCK || i.id == FINALE || (i.id >= CHIP && i.id < LOCK)) {
        const bool far = g.who > rules::OLD_LAST, locked = i.style == LOCKED;
        const int count = far ? 7 : 6, slot = n - int(all.size()) + count;
        const int hero = slot + (far ? rules::OLD_LAST+1 : 0);
        const bool finalsCard = !far && slot == count-1;
        const float x = r.x + r.width/2;
        const Color cyan{88,244,246,255}, accent = over ? PAPER : locked ? Color{157,178,204,255} : SUN;
        const Color bg = i.style == PRIMARY ? Color{14,69,85,251} : Color{10,21,44,237};
        DrawRectangleRounded(r,.12f,8,bg);
        DrawRectangleRoundedLinesEx(r,.12f,8,(over || i.style == PRIMARY ? 3 : 1)*u,over ? PAPER : i.style == PRIMARY ? cyan : accent);
        bold(TextFormat("%02i",slot+1),r.x+10*u,r.y+17*u,13,accent);
        if (locked) {
          const Vector2 lock{r.x+r.width-17*u,r.y+19*u};
          DrawRing({lock.x,lock.y-4*u},4*u,6*u,180,360,12,SUN);
          DrawRectangleRounded({lock.x-7*u,lock.y-4*u,14*u,11*u},.4f,6,SUN);
        }
        if (finalsCard) {
          DrawPoly({x,r.y+69*u},6,38*u,0,SUN);
          bold("VS",x-boldWide("VS",25)/2,r.y+69*u,25,INK);
        } else if (portraits.id) {
          constexpr int atlas[] = {0,1,2,3,6,9,7,8,10,4,5,11};
          int k = atlas[hero];
          DrawTexturePro(portraits,{float(k%6*192),float(k/6*192),192,192},
                         {x-57*u,r.y+7*u,114*u,114*u},{0,0},0,locked ? Color{186,199,220,255} : WHITE);
        }
        const std::string detail = locked ? std::string("Beat ") + rules::HEROES[hero-1].name :
          finalsCard ? "Battle" : TextFormat("Level %i", hero == g.who ? g.level : g.levels[hero]);
        bold(i.text,x-boldWide(i.text,17)/2,r.y+129*u,17,PAPER);
        text(detail.c_str(),x,r.y+155*u,18,locked ? accent : cyan);
        continue;
      }
      const Color c = i.style == PRIMARY ? ROSE : i.style == DANGER ? Color{179, 38, 30, 255} : i.style == SOFT_ONE ? Color{225, 230, 226, 255} : PAPER, ink = i.style == PRIMARY ? Color{58, 4, 24, 255} : i.style == DANGER ? WHITE : INK; if (i.style == ROUND) { Vector2 m{r.x + r.width / 2, mid}; DrawCircleV({m.x, m.y + 4 * u}, r.width / 2, EDGE); DrawCircleV(m, r.width / 2, c); if (over) DrawRing(m, r.width / 2 + 2 * u, r.width / 2 + 5 * u, 0, 360, 40, SUN); bold(i.text, m.x - boldWide(i.text, 20) / 2, m.y, 20, ink); continue; }
      DrawRectangleRounded({r.x, r.y + 4 * u, r.width, r.height}, curve, 8, EDGE); DrawRectangleRounded(r, curve, 8, c); if (over) DrawRectangleRoundedLinesEx({r.x - 2 * u, r.y - 2 * u, r.width + 4 * u, r.height + 4 * u}, curve, 8, 3 * u, SUN); bold(i.text, r.x + (r.width - boldWide(i.text, size)) / 2, mid, size, ink); } };
  if (now == ASK) { // Nothing but the new hero in its world and the question.
    const Rectangle p = homePanel(); DrawRectangleRounded({p.x, p.y + 6 * u, p.width, p.height}, 40 * u / std::min(p.width, p.height), 10, EDGE); DrawRectangleRounded(p, 40 * u / std::min(p.width, p.height), 10, PAPER); std::string old = rules::HEROES[std::max(0, int(g.who) - 1)].name; if (g.who != rules::DRAGONET) old[0] = char(std::tolower(old[0])); /* The T-Rex keeps its capital letters. */ bold(finals ? "The finals are open!" : TextFormat("%s unlocked!", g.me().name), p.x + 24 * u, p.y + 40 * u, 30, INK); DrawTextEx(font, finals ? "The rabbit beat the last boss. Your progress is saved." : g.who == rules::OLD_LAST + 1 ? "You won the finals and reached the new galaxy!" : TextFormat("The %s beat the last boss. Your progress is saved.", old.c_str()), {p.x + 24 * u, p.y + 72 * u}, 19 * u, 0, INK); DrawTextEx(font, finals ? "All your heroes together against every enemy so far!" : g.who == rules::GORILLA ? "A new planet! Find your egg there. It may be a rainbow one." : g.who == rules::PENGUIN ? "Brrr! It is waiting on the Frozen Star." : g.who == rules::FOX ? "So warm! It is waiting on the Desert Planet." : g.who == rules::TRICERA ? "The Fossil Planet! It grows with every boss." : g.who == rules::UNICORN ? "The Rainbow Cloud! Mom unicorn is waiting. Find her egg." : g.who == rules::TREX ? "Dino Valley! It starts as a baby and grows with every boss." : g.who == rules::DRAGONET ? "High above the clouds. It grows with every boss." : g.who == rules::RABBIT ? "Off to Clover Moon! Everyone starts small again there." : "Everyone is twice as strong now, you included.", {p.x + 24 * u, p.y + 97 * u}, 19 * u, 0, INK); draw(homeItems(s, g, going), true); return; }
  Texture2D map = s.night && moonlit.id ? moonlit : kingdom;
  if (map.id) DrawTexturePro(map, {0,0,float(map.width),float(map.height)}, {0,0,W,H}, {0,0}, 0, WHITE);
  DrawRectangleGradientV(0, 0, int(W), int(180*u), {6,29,40,210}, BLANK);
  bold("Pawprint Kingdom", 28*u, 48*u, 36, PAPER);
  const int limit = g.who > rules::OLD_LAST ? int(rules::ANIMALS)-1 : rules::OLD_LAST;
  const std::string hint = g.unlocked < limit ?
    TextFormat("Finish with %s to unlock %s", rules::HEROES[g.unlocked].name, rules::HEROES[g.unlocked+1].name)
    : g.finale && limit == rules::OLD_LAST ? "Finals unlocked" : "Choose a hero on the map";
  text(hint.c_str(), 31*u, 94*u, 23, SUN, false);
  DrawRectangleRounded({18*u,H-108*u,W-36*u,98*u}, .44f, 10, {10,37,48,242});
  bold(g.title(), 43*u, H-77*u, 24, PAPER);
  text(TextFormat("Level %i   /   %s", g.level, g.world.names[0]), 43*u, H-41*u, 22, SUN, false);
  panel = NO_PANEL;
  const auto route = homeItems(s, g, going);
  const int count = limit == rules::OLD_LAST ? 6 : 7;
  const int active = g.who - (count == 6 ? 0 : rules::OLD_LAST+1);
  for (int i = 0; i < count; ++i) {
    const Vector2 at = route[route.size()-count+i].pin;
    const float radius = (i == active ? 24 : 18)*u;
    DrawCircleV(at,radius+3*u,i == active ? SUN : PAPER);
    DrawCircleV(at,radius,INK);
    text(TextFormat("%02i",i+1),at.x,at.y,21,i == active ? SUN : PAPER);
  }
  draw(route, now == NO_PANEL);
  panel = now; if (panel == NO_PANEL) return; DrawRectangle(0, 0, int(W), int(H), {6, 18, 25, 184}); const Rectangle p = homePanel(); DrawRectangleRounded(p, 40 * u / std::min(p.width, p.height), 10, PAPER); if (panel == SETUP) DrawTextEx(font, "Choose what you like. You can change it later in Settings.", {p.x + 24 * u, p.y + 64 * u}, 18 * u, 0, INK); bold(panel == SETTINGS ? "Settings" : panel == SETUP ? "Before you start" : "Are you sure?", p.x + 24 * u, p.y + 38 * u, 28, INK); if (panel == SURE) DrawTextEx(font, "Start over erases your progress and empties your index.", {p.x + 24 * u, p.y + 70 * u}, 18 * u, 0, INK); draw(homeItems(s, g, going), true);
}
