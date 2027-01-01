#include "place.h"
#if defined(__ANDROID__)
#include <android_native_app_glue.h>
#include <cstdio>
#include <unistd.h>
extern "C" struct android_app *GetAndroidApp(void);
std::string assetFile(const char *name) { return name; }
std::string keptFile(const char *name) { return std::string(GetAndroidApp()->activity->internalDataPath) + "/" + name; }
bool battleAsked() { return access(keptFile("final-battle").c_str(), F_OK) == 0; }
/** The next start has to be a fresh one, so the whole program ends once Android has closed the picture. */
void leave() {
  android_app *app = GetAndroidApp(); ANativeActivity_finish(app->activity);
  for (int i = 0; i < 300 && !app->destroyRequested; i++) { int events = 0; android_poll_source *from = nullptr; if (ALooper_pollOnce(10, nullptr, &events, reinterpret_cast<void **>(&from)) >= 0 && from) from->process(app, from); }
  _exit(0);
}
#elif defined(__EMSCRIPTEN__)
#include "raylib.h"
#include <emscripten.h>
// The page (web/page.js) copies what is in /save into the browser's own storage.
EM_ASYNC_JS(void, nextPicture, (), { await new Promise(go => requestAnimationFrame(go)); Module.pictures = (Module.pictures || 0) + 1; });
EM_JS(void, showLoaded, (float part), { Module.ready(part); });
EM_JS(void, showOver, (), { Module.over(); });
/** Sharp on good screens, but never more dots than the graphics chip can fill. */
EM_JS(int, pageSize, (int high), { const w = innerWidth, h = innerHeight, k = Math.min(devicePixelRatio || 1, Math.sqrt(1500000 / Math.max(1, w * h))); return Math.max(64, Math.round((high ? h : w) * k)); });
std::string assetFile(const char *name) { return std::string("/assets/") + name; }
std::string keptFile(const char *name) { return std::string("/save/") + name; }
bool battleAsked() { return false; }
void fitWindow() { const int w = pageSize(0), h = pageSize(1); if (w != GetScreenWidth() || h != GetScreenHeight()) SetWindowSize(w, h); }
bool closing() { nextPicture(); fitWindow(); return false; }
void loaded(float part) { showLoaded(part); nextPicture(); }
void leave() { showOver(); }
#else
#include "raylib.h"
std::string assetFile(const char *name) { return std::string(GetApplicationDirectory()) + "assets/" + name; }
std::string keptFile(const char *name) { return std::string(GetApplicationDirectory()) + name; }
bool battleAsked() { return false; }
bool closing() { return WindowShouldClose(); }
void loaded(float) {}
void fitWindow() {}
void leave() {}
#endif
