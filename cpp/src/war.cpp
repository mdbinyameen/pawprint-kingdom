// The final battle: all heroes against every enemy and every boss, on one giant battlefield.
// The other heroes use the very same moves as the player. trade() puts one of them in the player's place for a moment, so every rule works for everyone.
#include "game.h"
using namespace rules;

namespace {
constexpr float FIELD = 112, HERO_HP = 1500 * HERO_MORE, HERO_DMG = 150 * HERO_MORE, HERO_HEART = 60 * HERO_MORE, RALLY_EVERY = 24;
constexpr Stats SMALL_ONE{240, 170}, BIG_ONE{3000, 380}, LAST_ONE{11000, 460};
float yawTo(V3 a, V3 b) { return std::atan2(b.x - a.x, b.z - a.z); }
}

int Game::ownerOf(Kind k) {
  if (k >= TREEFROG && k <= COBRA) return GORILLA; if (k >= CATERPILLAR && k <= HEDGEHOG) return RABBIT; if (k == GRIFFIN || k == HYDRA || k == SHADOW || (k >= WISP && k <= CRYSTALBUG)) return DRAGONET; if (k >= COMPY && k <= RIVAL) return TREX;
  if (k == SNOWBALL || k == ICESEAL || (k >= LEMMING && k <= ICEMOTH)) return PENGUIN; if (k == GECKO || k == KANGAROO || (k >= MEERKAT && k <= SANDWORM)) return FOX; if ((k >= TRILOBITE && k <= WOOLRHINO) || (k >= DODO && k <= MAMMOTH)) return TRICERA; return k >= SNOWBALL ? UNICORN : CAT;
}
/** Who comes in every wave: the small ones of a world, then all its bosses. The four strongest come last, together. */
constexpr int RABBIT_ID = WORLDLY * ELEMENTS, FIGHTERS = RABBIT_ID + ANIMALS - WORLDLY; // Four heroes in three worlds, then one each of the later heroes.
static std::vector<Kind> lineOf(int wave, int upTo) {
  std::vector<Kind> small[ELEMENTS] = {{BEETLE, MAGPIE, GOAT, LADYBUG, BEE, GRASSHOPPER, CATERPILLAR, TREEFROG, PARROT, ANTEATER, COMPY, RAPTOR, PTERO, WISP, GARGOYLE, CRYSTALBUG, TRILOBITE, DIMETRODON, WOOLRHINO, CLOUDLAMB, BUTTERFLY}, {CORAL, CRAB, JELLY, STARFISH, SNOWBALL, ICESEAL}, {LAVABALL, SALAMANDER, SCORPION, FIREANT, GECKO, KANGAROO}}; // The ice comes with the water, the desert with the fire.
  std::vector<Kind> all; if (wave == War::WAVES - 1) return {DRAGON, LION, PHOENIX, DINO}; const int e = wave / 2;
  std::erase_if(small[e], [&](Kind k) { return Game::ownerOf(k) > upTo; });
  if (wave % 2 == 0) for (int i = 0; i < 46 + e * 3; i++) all.push_back(small[e][size_t(i) % small[e].size()]);
  else if (e == GRASS) { all = {SNAKE, BOAR}; for (int k = WOLF; k <= TORTOISE; k++) all.push_back(Kind(k)); for (Kind k : {MOLE, WEASEL, HEDGEHOG, JAGUAR, HARPY, COBRA, TRIKE, TRIKEMOM, GRIFFIN, HYDRA, RIVAL, SHADOW}) all.push_back(k); for (int k = DODO; k <= STORMUNICORN; k++) all.push_back(Kind(k)); } else { for (int k = e == WATER ? CLOWNFISH : BIGLAVA; k <= (e == WATER ? JELLYQUEEN : LAVASNAIL); k++) all.push_back(Kind(k)); for (int k = e == WATER ? LEMMING : MEERKAT; k <= (e == WATER ? ICEMOTH : SANDWORM); k++) all.push_back(Kind(k)); } std::erase_if(all, [&](Kind k) { return Game::ownerOf(k) > upTo; }); return all;
}
const char *War::name() const { static const char *N[WAVES] = {"The meadow army", "The bosses of the grass", "The army from the deep", "The bosses of the water", "The burning army", "The bosses of the fire", "The last four"}; return N[wave]; }

void Game::trade(Fighter &f) { std::swap(hero, f.hero); std::swap(who, f.who); std::swap(stage, f.stage); std::swap(mine, f.mine); std::swap(LEAF, f.leaf); }
void Game::beginWar() {
  keepEggs(); war = {}; war.on = true; war.who = who; war.upTo = std::max({unlocked, int(who), OLD_LAST}); stage = who >= WORLDLY ? GRASS : FIRE; settle(true); army.clear();
  for (int id = 0; id < FIGHTERS; id++) { const Animal a = id >= RABBIT_ID ? Animal(RABBIT + id - RABBIT_ID) : Animal(id % WORLDLY); if (a > war.upTo) continue; const int e = id >= RABBIT_ID ? 0 : id / WORLDLY; HeroInfo m = heroOf(a, e); m.hp = HERO_HP; m.dmg = HERO_DMG; m.heart = HERO_HEART; if (grows(a)) for (float *far : {&m.first.reach, &m.second.reach, &m.sign.reach}) *far *= (a == DRAGONET || a == UNICORN) && far == &m.sign.reach ? 1.f : .55f + .45f * sizeOf(a, 2); if (a == who && e == stage) { mine = m; hero.id = id; hero.hp = m.hp; continue; } Fighter f; f.who = a; f.stage = e; f.mine = m; f.leaf = leafOf(a, e); f.hero.id = id; f.hero.hp = m.hp; army.push_back(f); }
  lineUp(); nextWave(0);
}
/** Everyone stands in a long line, the player in front. */
void Game::lineUp() { hero.pos = onGround({0, 0, 32}); hero.yaw = PI; pal.pos = onGround({3, 0, 34}); int n = 0; for (auto &f : army) { const int side = n % 2 ? 1 : -1, far = n / 2 + 1; f.hero.pos = onGround({side * far * 4.2f, 0, 34 + far * .9f}); f.hero.yaw = PI; n++; } }
void Game::nextWave(int n) { war.wave = n; war.line = lineOf(n, war.upTo); war.wait = n ? 2.5f : 3.5f; war.cleared = false; banner = std::string(TextFormat("Wave %i: ", n + 1)) + war.name(); bannerT = 4; say(S_ROAR); }
/** Back to where the player was before the battle. Nothing of that is changed by it. */
void Game::endWar() { if (!war.on) return; war.on = false; army.clear(); who = war.who; stage = stages[who]; const int had = egg, kind = coming, count = games; const bool luck_ = lucky; settle(true); level = levels[who]; phase = std::min(phases[who], now().count - 1); if (family(who)) { egg = had; coming = kind; if (who == GORILLA) { lucky = luck_; games = count; } } tune(); hero.hp = me().hp; }
/** The player takes the place of another hero that still stands. */
bool Game::nextFighter() {
  Fighter *best = nullptr; int least = 99; for (auto &f : army) { const int step = (f.hero.id - hero.id + FIGHTERS) % FIGHTERS; if (f.hero.down <= 0 && step < least) { least = step; best = &f; } } if (!best) return false;
  trade(*best); hero.next = NONE; lock = 0; banner = std::string("You are the ") + title() + "!"; bannerT = 2.5f; for (int i = 0; i < 2; i++) rings.push_back({onGround(hero.pos, .15f), .4f - i * .9f, 13, 6, 0, Tint(0xffd24a)}); return true;
}
Fighter *Game::fighter(int id) { for (auto &f : army) if (f.hero.id == id) return &f; return nullptr; }
/** Lets another hero do something in the player's place. Its shaking, slow motion and numbers stay out of the picture. */
template <class F> void Game::as(Fighter &f, F what) {
  const float shaken = trauma, held = stop, heldWait = stopWait; const size_t said = notes.size(), swung = slashes.size(), loud = sounds.size(), sparks = bits.size(); const int picked = lock; const bool look = aim; const float away = flat(hero.pos, f.hero.pos); lock = 0; aim = false; trade(f); helper = true; what(); helper = false; for (size_t i = swung; i < slashes.size(); i++) slashes[i].by = hero.id, slashes[i].tint = slashes[i].tint * .6f; trade(f); lock = picked; aim = look;
  if (bits.size() > sparks) { const size_t keep = away > 12 ? 4 : 2; size_t to = sparks; for (size_t i = sparks; i < bits.size(); i++) if ((i - sparks) % keep == 0) { bits[to] = bits[i]; if (bits[to].bright) bits[to].tint = bits[to].tint * .55f; to++; } bits.resize(to); } // So many heroes at once would fill the picture with white light.
  trauma = std::min(1.f, shaken + std::max(0.f, trauma - shaken) * (away < 12 ? .25f : .05f)); stop = held; stopWait = heldWait; if (notes.size() > said) notes.erase(notes.begin() + long(said), notes.end()); if (away > 22 && sounds.size() > loud) sounds.resize(loud);
}
void Game::splash(V3 p, float r, float dmg) { for (auto &f : army) if (f.hero.down <= 0 && flat(p, f.hero.pos) < r && f.hero.pos.y < p.y + 1.9f) as(f, [&] { hurt(dmg, p, 6); }); }

void Game::updateWar(float dt, const Input &in) {
  time += dt; bannerT -= dt; learnT = 0; hint = 99; trauma = std::max(0.f, trauma - dt * 1.5f); stopWait -= dt; if (stop > 0) { stop -= dt; dt *= .2f; }
  auto stay = [&](V3 &p, float far) { const float d = std::hypot(p.x, p.z); if (d > far) { p.x *= far / d; p.z *= far / d; } };
  auto rise = [&](Hero &h, float part) { h.down = 0; h.hp = std::max(h.hp, HERO_HP * part); h.move = NONE; h.safe = 1.5f; burst(h.pos + V3{0, 1, 0}, Tint(2.2f, 1.7f, .5f), 24, 8, 2, .14f, true); };
  if (hero.down > 0) { const std::string old = title(); if (nextFighter()) banner = "The " + old + " falls! You are the " + title(); else { falls++; stuck++; roundOver(); say(S_LOSE); enemies.clear(); shots.clear(); spots.clear(); rings.clear(); hero.down = 0; for (auto &f : army) rise(f.hero, 1); rise(hero, 1); lineUp(); nextWave(war.wave); banner = "All heroes fell. Try this wave again!"; } }
  const size_t swung = slashes.size(); moveHero(dt, in); fight(dt); for (size_t i = swung; i < slashes.size(); i++) slashes[i].by = hero.id; stay(hero.pos, FIELD);
  const V3 lead = hero.pos; // The others stay around the player, so the battle is always where the player is.
  for (auto &f : army) {
    if (f.hero.down > 0) { if ((f.hero.down -= dt) <= 0) rise(f.hero, .5f); continue; }
    as(f, [&] { Input go = bot(); const Enemy *near = nearest(hero.pos, 24); if (!near || flat(near->pos, lead) > 40) { const V3 home = lead + V3{std::sin(hero.id * 2.4f) * (5 + hero.id * .8f), 0, std::cos(hero.id * 2.4f) * (5 + hero.id * .5f)}; const float d = flat(hero.pos, home); const V3 to = ahead(yawTo(hero.pos, home), d > 2 ? 1.f : 0.f); go = {}; go.x = to.x; go.z = to.z; } moveHero(dt, go); fight(dt); stay(hero.pos, FIELD); });
    // Keep allies from standing directly inside the controlled hero.
    const float gap = flat(f.hero.pos,lead);
    if (gap < 2.35f && gap > .001f) {
      const float step = (2.35f-gap)*(1-std::exp(-dt*9))/gap;
      f.hero.pos.x += (f.hero.pos.x-lead.x)*step;
      f.hero.pos.z += (f.hero.pos.z-lead.z)*step;
      stay(f.hero.pos,FIELD);
    }
    for (auto &o : army) if (&o != &f && o.hero.down <= 0) { const float d = flat(f.hero.pos, o.hero.pos); if (d < 1.7f && d > .01f) { const float k = (1.7f - d) * .25f; f.hero.pos.x += (f.hero.pos.x - o.hero.pos.x) / d * k; f.hero.pos.z += (f.hero.pos.z - o.hero.pos.z) / d * k; } }
  }
  // Every enemy has picked one hero, and changes its mind now and then.
  for (size_t i = 0; i < enemies.size(); i++) {
    if (enemies[i].gone) continue; { Enemy &e = enemies[i]; e.foeFor -= dt; Fighter *f = fighter(e.foe); const bool gone = e.foe != hero.id && (!f || f->hero.down > 0); if (gone || (e.foeFor <= 0 && (e.state == Enemy::ROAM || e.state == Enemy::REST))) { e.foeFor = rnd(2.5f, 5); float best = flat(e.pos, hero.pos) * rnd(.6f, 1.2f); e.foe = hero.id; for (auto &q : army) if (q.hero.down <= 0) if (float d = flat(e.pos, q.hero.pos) * rnd(.8f, 1.5f); d < best) { best = d; e.foe = q.hero.id; } } }
    Fighter *f = fighter(enemies[i].foe); if (f) as(*f, [&] { think(enemies[i], dt); }); else think(enemies[i], dt); { Enemy &e = enemies[i]; const float d = flat(e.pos, lead); if (e.state == Enemy::ROAM && d > 20) { e.pos += ahead(yawTo(e.pos, lead), std::min(11.f, d * .3f) * dt); e.walk += dt * 9; } } stay(enemies[i].pos, FIELD + 4);
  }
  if (!war.over && !enemies.empty()) { // The catapults behind the line, and every so often all heroes strike together.
    if ((war.stone -= dt) <= 0) { war.stone = 2.6f; const V3 from = onGround({(int(rnd(0, 3.99f)) - 1.5f) * 30, 0, 63}, 5); const Enemy &e = enemies[size_t(rnd(0, float(enemies.size()) - .01f))]; const float air = 1.9f; const V3 w = (e.pos + e.vel * .6f - from) * (1 / air); Body b; b.pos = from; b.r = .95f; b.mass = 3; b.bounce = .3f; b.look = 1; b.life = 7; b.vel = {w.x, .5f * 20 * air + w.y, w.z}; b.spin = {5, 2, 3}; props.all.push_back(b); burst(from, Tint(0xc8b890), 14, 6, 0, .8f); if (flat(from, hero.pos) < 45) say(S_WHIP); }
    if ((war.rally -= dt) <= 0) { war.rally = RALLY_EVERY; war.flash = 1.6f; banner = "All together!"; bannerT = 2; say(S_ROAR); say(S_WIN); shake(.5f); for (auto &f : army) if (f.hero.down <= 0) { rings.push_back({onGround(f.hero.pos, .15f), .4f, 15, 5, 0, f.leaf}); burst(f.hero.pos + V3{0, 1.4f, 0}, f.leaf, 26, 9, 2, .16f, true); as(f, [&] { hero.big = 0; hero.move = NONE; start(SIGN); }); } hero.big = 0; int hitBy = 0; for (auto &e : enemies) if (hitBy < 14 && !e.gone) { war.bolts.push_back({onGround(e.pos), -.12f * hitBy, 0}); hitBy++; } }
  }
  war.flash = std::max(0.f, war.flash - dt); for (auto &b : war.bolts) { const float was = b.t; b.t += dt; if (was < .3f && b.t >= .3f) { say(S_BOOM); rings.push_back({b.pos + V3{0, .1f, 0}, .5f, 20, 6, 0, Tint(0xffd24a)}); burst(b.pos + V3{0, .6f, 0}, Tint(2.4f, 1.8f, .6f), 34, 14, 2, .2f, true); burst(b.pos, Tint(0x8a6a44), 14, 11, 3, .35f); area(b.pos, 0, 4, 9, 170, 12, 6); if (flat(b.pos, hero.pos) < 30) shake(.22f); } } std::erase_if(war.bolts, [](auto &b) { return b.t > .8f; });
  for (auto &s : shots) if (!s.mine) for (auto &f : army) if (f.hero.down <= 0 && Vector3Distance(s.pos, f.hero.pos + V3{0, 1.1f, 0}) < s.r + .65f) { as(f, [&] { hurt(s.dmg, s.pos - s.vel * .1f, 6); }); s.gone = true; break; }
  things(dt); std::erase_if(enemies, [](auto &e) { return e.gone; }); friendStep(dt);
  if (war.over) { war.cheer += dt; if (int(war.cheer * 2.5f) != int((war.cheer - dt) * 2.5f)) { static const Tint C[4] = {{2.2f, 1.7f, .5f}, {.6f, 2, .6f}, {.5f, 1.4f, 2.4f}, {2.4f, .6f, 1.2f}}; burst(hero.pos + V3{rnd(-14, 14), rnd(7, 13), rnd(-14, 14)}, C[int(rnd(0, 3.99f))], 60, 13, 2, .2f, true); say(S_BOOM); } war.done = war.cheer > 11; return; }
  int living = int(enemies.size()); war.wait -= dt; const bool bosses = war.wave % 2 == 1 || war.wave == War::WAVES - 1; const int most = bosses ? 5 : 24;
  if (war.cleared) { if (war.wait <= 0) nextWave(war.wave + 1); return; }
  while (war.wait <= 0 && !war.line.empty() && living < most) { // Out of the gate of their own world.
    const Kind k = war.line.front(); war.line.erase(war.line.begin()); const int gate = war.wave == War::WAVES - 1 ? living % 3 : war.wave / 2; const V3 from = war.gate(gate); Enemy &e = spawn(k, from + V3{rnd(-7, 7), 0, rnd(2, 8)}); const Stats s = war.wave == War::WAVES - 1 ? LAST_ONE : e.boss() ? BIG_ONE : SMALL_ONE; e.hp = e.maxHp = s.hp * FOE_LESS; e.dmg = s.dmg * FOE_LESS; e.alpha = !e.boss() && living % 6 == 5; e.reload = rnd(.5f, 2); e.foe = -1; living++; burst(e.pos + V3{0, 1.5f, 0}, gate == 0 ? Tint(.6f, 2, .5f) : gate == 1 ? Tint(.4f, 1.3f, 2.4f) : Tint(2.6f, .8f, .2f), e.boss() ? 50 : 14, e.boss() ? 11 : 6, 2, .18f, true); if (e.boss()) { say(S_ROAR); say(S_BOOM); shake(.6f); banner = KIND[k].name; bannerT = 2; e.sqV = 9; e.knock = {0, 0, 34}; for (int i = 0; i < 3; i++) rings.push_back({onGround(e.pos, .1f), .4f - i * 1.4f, 20, 13, 0, KIND[k].tint}); for (int i = 0; i < 16; i++) { const float a = i * TAU / 16; spikes.push_back({onGround(e.pos + ahead(a, 3.4f)), ahead(a, .5f), i % 4 * -.05f, 1.1f, 2.4f, .5f, KIND[k].tint, 0}); } burst(e.pos, Tint(0xb89a6a), 30, 12, 0, 1.3f); war.wait = war.wave == War::WAVES - 1 ? .5f : 1.6f; } else war.wait = .16f; }
  if (war.line.empty() && enemies.empty()) { shots.clear(); if (war.wave == War::WAVES - 1) { war.over = true; banner = "You saved the whole kingdom!"; bannerT = 11; say(S_WIN); for (auto &f : army) rise(f.hero, 1); rise(hero, 1); } else { war.cleared = true; stuck = 0; roundOver(); war.wait = 5; banner = std::string(war.name()) + ": beaten!"; bannerT = 4; say(S_WIN); for (auto &f : army) { if (f.hero.down > 0) rise(f.hero, .6f); f.hero.hp = std::min(HERO_HP, f.hero.hp + HERO_HP * .5f); } hero.hp = std::min(HERO_HP, hero.hp + HERO_HP * .5f); } }
}
