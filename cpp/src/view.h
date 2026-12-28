// Turns the state of the game into pictures: camera, animals, effects, buttons and bars.
#pragma once
#include "album.h"
#include "game.h"
#include <array>
#include <map>
#include <memory>
#include <set>
#include <unordered_map>

struct Settings { bool shake = true, sound = true, rumble = true, shadows = true, glow = true; };
class View {
public:
  Camera3D cam{}; float yaw = PI, pitch = .34f; void open(Font f, Gfx &gfx); void draw(Game &g, Gfx &gfx, float dt, const Settings &s, bool touch); 
  struct Button { float x, y, r; const char *label; const char *key; float wait, of; Color color; bool ready; }; /** First attack, second attack, signature move, jump, roll. */
  static constexpr int BUTTONS = 5; std::array<Button, BUTTONS> buttons(const Game &g) const; Vector2 stickAt{0, 0}, stick{0, 0}; bool stickOn = false; /** Who a finger or the mouse belongs to until it is lifted. Only the buttons attack: everywhere else you look around. */ enum Hand { NOTHING, MOVE, ANGLE, BUTTON, LOOK } hand = NOTHING; Hand take(Vector2 p, bool fresh, bool down, const Game &g); void pull(Vector2 p); void turnBy(float dx, float dy); Vector2 stickHome() const { float u = unit(); return {130 * u, GetScreenHeight() - 130 * u}; } Vector2 angleHome() const { float u = unit(); return {GetScreenWidth() - 436 * u, GetScreenHeight() - 92 * u}; }
  float shine[BUTTONS] = {}; bool loaded[BUTTONS] = {true, true, true, true, true}; enum Angle { BEHIND, CLOSE, FAR_AWAY, ABOVE, POV, ANGLES }; int angle = BEHIND; void nextAngle(int step = 1); void hud(Game &g, bool touch);
  void text(const char *t, float x, float y, float size, Color c, bool middle = true) const; Rectangle menuRow(int i) const; void menu(const Settings &s, const Game &g) const; void help(const Game &g) const; int pick = -1; /** The starting screen. plain: the picture without buttons and bars, the camera in front of the hero. */ enum Style { PLAIN, PRIMARY, SOFT_ONE, LOCKED, DANGER, ROUND, TICK, TICKED }; enum HomeId { PLAY, OVER, INDEX, SETTINGS_, EXIT, CHIP = 10, LOCK = 20, SET = 30, HOW = 35, DONE, KEEP, ERASE }; struct Item { int id; Rectangle at; std::string text; Style style; }; enum Panel { NO_PANEL, SETTINGS, SURE } panel = NO_PANEL; std::vector<Item> homeItems(const Settings &s, const Game &g, bool going) const; Rectangle homePanel() const; void home(const Settings &s, const Game &g, bool going); void bold(const std::string &t, float x, float y, float size, Color c) const; float boldWide(const std::string &t, float size) const; Vector2 pauseHome() const { float u = unit(); return {GetScreenWidth() - 196 * u, 40 * u}; } bool plain = false; Rectangle indexBack() const { return tab(3); } static constexpr int ROWS = 11; float zoom = 0;
  /** Which controller is in use, so the right button names are shown. */
  enum Pad { NO_PAD, XBOX, SWITCH, PLAYSTATION } pad = NO_PAD; const char *name(int button) const;
  float unit() const { return std::min(GetScreenHeight() / 720.f, GetScreenWidth() / 1000.f); }
  /** The index. meet() adds an animal, forget() empties it, which Start over does. record: off in tests. all: shows everything, for pictures. */
  bool record = true, all = false; int galaxy = 1, big = -1; void openIndex(); void index(Gfx &gfx, float t, float dt); bool indexInput(int padId, float dt); void notice(const Game &g); void forget(); float scroll = 0; std::vector<Figure> figures; std::set<std::string> known;
private:
  struct Box { int figure; Rectangle at; }; std::vector<int> own; std::string fresh; float freshT = 0, smoothScroll = 0, most = 0, step = 0, steps[16] = {}; Vector2 held{0, 0}; bool dragged = false; std::map<int, std::vector<Rig::Joint>> shown; void meet(const std::string &id); void keep() const; void layout(std::vector<Box> &boxes, std::vector<std::pair<float, std::string>> &titles, float &whole) const; float listTop() const; Rectangle tab(int i) const; void show(Gfx &x, int i, V3 at, float room, float t, bool hidden);
  Font font{}; float dist = 9; Texture2D mapT{}; int mapOf = 0; /** Grass, water and fire heroes, four of each, then the four pink friends. */ std::vector<std::unique_ptr<HeroBody>> bodies; HeroBody &heroOf(int who, int stage) { return *bodies[size_t(stage * 4 + who)]; } HeroBody &palOf(int who) { return *bodies[size_t(12 + who)]; } /** Which figure draws a kind of enemy. */ int film[KINDS] = {}; void beast(Gfx &x, Kind k, const Xf &t, float when, float white, float glow, Figure::Past *past, float quick); std::vector<Rig::Joint> heroShown, palShown; int shownAs = -1; struct Seen { std::vector<Rig::Joint> pose; float at; Figure::Past past; }; std::unordered_map<int, Seen> seen; float frame = 0; Creature animals[KINDS]; void scene(Game &g, Gfx &gfx); void effects(Game &g, Gfx &gfx);
};
