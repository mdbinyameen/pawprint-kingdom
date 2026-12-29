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
#else
#include "raylib.h"
std::string assetFile(const char *name) { return std::string(GetApplicationDirectory()) + "assets/" + name; }
std::string keptFile(const char *name) { return std::string(GetApplicationDirectory()) + name; }
bool battleAsked() { return false; }
void leave() {}
#endif
