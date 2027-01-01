#include "touch.h"
#include <algorithm>
static std::vector<Finger> all; static bool playing = false;
const std::vector<Finger> &fingers() { return all; }
void fingerEvent(int id, FingerEvent what, float x, float y) {
  auto it = std::find_if(all.begin(), all.end(), [&](const Finger &f) { return f.id == id && !f.lifted; });
  if (what == FINGER_DOWN) { if (it == all.end()) all.push_back({id, x, y, true}); } else if (it != all.end()) { it->x = x; it->y = y; if (what == FINGER_UP) it->lifted = true; }
}
#if defined(_WIN32)
#define WIN32_LEAN_AND_MEAN
#undef _WIN32_WINNT
#define _WIN32_WINNT 0x0A00
#include <windows.h>
#include <windowsx.h>
static WNDPROC before = nullptr; static HWND window = nullptr; static UINT32 mouseFinger = 0; static bool letGo = false, noticed = false; static LPARAM lastAt = 0;
void touchRoute(int id, FingerEvent what, float x, float y) {
  const LPARAM at = MAKELPARAM(int(x), int(y)); // A finger that began in a menu stays the mouse until it is lifted, even when the menu has closed.
  if (mouseFinger && id == int(mouseFinger) && !letGo) { if (what == FINGER_UP) letGo = true; else { lastAt = at; CallWindowProcW(before, window, WM_MOUSEMOVE, MK_LBUTTON, at); } }
  else if (playing || std::any_of(all.begin(), all.end(), [&](const Finger &f) { return f.id == id; })) fingerEvent(id, what, x, y);
  else if (what == FINGER_DOWN && !mouseFinger) { mouseFinger = UINT32(id); noticed = false; lastAt = at; CallWindowProcW(before, window, WM_MOUSEMOVE, 0, at); CallWindowProcW(before, window, WM_LBUTTONDOWN, MK_LBUTTON, at); }
}
static LRESULT CALLBACK listen(HWND w, UINT m, WPARAM a, LPARAM b) {
  if (m == WM_POINTERDOWN || m == WM_POINTERUPDATE || m == WM_POINTERUP || m == WM_POINTERCAPTURECHANGED) {
    UINT32 id = GET_POINTERID_WPARAM(a); POINTER_INPUT_TYPE type = PT_POINTER;
    if (GetPointerType(id, &type) && type == PT_TOUCH) {
      bool up = m == WM_POINTERUP || m == WM_POINTERCAPTURECHANGED; POINT p{GET_X_LPARAM(b), GET_Y_LPARAM(b)}; ScreenToClient(w, &p); if (m == WM_POINTERCAPTURECHANGED) for (auto &f : all) if (f.id == int(id)) p = {LONG(f.x), LONG(f.y)};
      touchRoute(int(id), up ? FINGER_UP : m == WM_POINTERDOWN ? FINGER_DOWN : FINGER_MOVE, float(p.x), float(p.y));
      return 0;
    }
  }
  return CallWindowProcW(before, w, m, a, b);
}
void touchOpen(void *handle) { window = static_cast<HWND>(handle); before = reinterpret_cast<WNDPROC>(SetWindowLongPtrW(window, GWLP_WNDPROC, reinterpret_cast<LONG_PTR>(listen))); }
// The press is seen for one whole picture before it is let go.
void touchBegin() { if (letGo && noticed) { letGo = false; mouseFinger = 0; CallWindowProcW(before, window, WM_LBUTTONUP, 0, lastAt); } noticed = mouseFinger != 0; }
#elif defined(__ANDROID__)
#include <android_native_app_glue.h>
extern "C" struct android_app *GetAndroidApp(void);
static int32_t (*before)(android_app *, AInputEvent *) = nullptr;
/** Every report about every finger goes to the game, so a tap that is shorter than one picture still counts. In menus the engine makes a mouse of the first finger. */
static int32_t listen(android_app *app, AInputEvent *e) {
  if (AInputEvent_getType(e) == AINPUT_EVENT_TYPE_MOTION && AInputEvent_getSource(e) == AINPUT_SOURCE_TOUCHSCREEN) {
    const int32_t action = AMotionEvent_getAction(e), what = action & AMOTION_EVENT_ACTION_MASK; const size_t which = size_t(action & AMOTION_EVENT_ACTION_POINTER_INDEX_MASK) >> AMOTION_EVENT_ACTION_POINTER_INDEX_SHIFT; auto tell = [&](size_t i, FingerEvent f) { touchRoute(AMotionEvent_getPointerId(e, i), f, AMotionEvent_getX(e, i), AMotionEvent_getY(e, i)); };
    if (what == AMOTION_EVENT_ACTION_DOWN || what == AMOTION_EVENT_ACTION_POINTER_DOWN) tell(which, FINGER_DOWN); else if (what == AMOTION_EVENT_ACTION_UP || what == AMOTION_EVENT_ACTION_POINTER_UP) tell(which, FINGER_UP); else if (what == AMOTION_EVENT_ACTION_MOVE || what == AMOTION_EVENT_ACTION_CANCEL) for (size_t i = 0; i < AMotionEvent_getPointerCount(e); i++) tell(i, what == AMOTION_EVENT_ACTION_MOVE ? FINGER_MOVE : FINGER_UP);
  }
  return before(app, e);
}
void touchOpen(void *) { android_app *app = GetAndroidApp(); before = app->onInputEvent; app->onInputEvent = listen; }
void touchBegin() {}
void touchRoute(int id, FingerEvent what, float x, float y) { if (playing || what != FINGER_DOWN) fingerEvent(id, what, x, y); }
#elif defined(__EMSCRIPTEN__)
#include <emscripten.h>
// The page reports every finger. In a menu the first finger is turned into mouse events, and the press is seen for one whole picture before it is let go.
static int mouseFinger = 0; static bool letGo = false, noticed = false; static float lastX = 0, lastY = 0;
EM_JS(void, mouse, (int what, float x, float y), { const c = Module.canvas, b = c.getBoundingClientRect(), at = { clientX: b.left + x * b.width / c.width, clientY: b.top + y * b.height / c.height, button: 0, bubbles: true }; c.dispatchEvent(new MouseEvent(['mousedown', 'mousemove', 'mouseup'][what], at)); });
void touchRoute(int id, FingerEvent what, float x, float y) {
  if (mouseFinger && id == mouseFinger && !letGo) { if (what == FINGER_UP) letGo = true; else { lastX = x; lastY = y; mouse(1, x, y); } }
  else if (playing || std::any_of(all.begin(), all.end(), [&](const Finger &f) { return f.id == id; })) fingerEvent(id, what, x, y);
  else if (what == FINGER_DOWN && !mouseFinger) { mouseFinger = id; noticed = false; lastX = x; lastY = y; mouse(1, x, y); mouse(0, x, y); }
}
void touchOpen(void *) {}
void touchBegin() { if (letGo && noticed) { letGo = false; mouseFinger = 0; mouse(2, lastX, lastY); } noticed = mouseFinger != 0; }
extern "C" EMSCRIPTEN_KEEPALIVE void webFinger(int id, int what, float x, float y) { touchRoute(id, FingerEvent(what), x, y); }
#else
void touchOpen(void *) {}
void touchBegin() {}
void touchRoute(int id, FingerEvent what, float x, float y) { fingerEvent(id, what, x, y); }
#endif
void touchPlay(bool play) { playing = play; if (!play) for (auto &f : all) f.lifted = true; }
void touchNext() { std::erase_if(all, [](const Finger &f) { return f.lifted; }); for (auto &f : all) f.fresh = false; }
