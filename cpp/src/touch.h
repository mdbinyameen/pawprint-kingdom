#pragma once
#include <vector>
/** The engine only knows one finger on a computer, so on Windows the game asks Windows directly. Every finger stays in the list for at least one picture, so a very quick tap is never lost. */
struct Finger { int id; float x, y; bool fresh; bool lifted = false; };
enum FingerEvent { FINGER_DOWN, FINGER_MOVE, FINGER_UP };
/** window: what GetWindowHandle() gives. */
void touchOpen(void *window);
/** play: every finger counts by itself. Otherwise, in menus, the first finger works like the mouse. */
void touchPlay(bool play);
const std::vector<Finger> &fingers();
/** Before every picture, after Windows has reported. */
void touchBegin();
/** One report about a finger, sent to the game or, in a menu, to the mouse. Tests use it too. */
void touchRoute(int id, FingerEvent what, float x, float y);
/** After every picture. */
void touchNext();
/** What Windows reports, and what the tests pretend. */
void fingerEvent(int id, FingerEvent what, float x, float y);
