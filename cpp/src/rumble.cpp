// Shakes the controller. The engine cannot do this on Windows, so it asks Windows directly. Kept apart because Windows and the engine use the same names for different things.
#include "rumble.h"
#if defined(_WIN32)
#define WIN32_LEAN_AND_MEAN
#include <windows.h>
#include <xinput.h>
void rumble(float low, float high) {
  using Set = DWORD(WINAPI *)(DWORD, XINPUT_VIBRATION *); static Set set = [] { HMODULE m = LoadLibraryExW(L"xinput1_4.dll", nullptr, LOAD_LIBRARY_SEARCH_SYSTEM32); return m ? reinterpret_cast<Set>(reinterpret_cast<void *>(GetProcAddress(m, "XInputSetState"))) : nullptr; }();
  static WORD was[2] = {}; WORD now[2] = {WORD(low * 65535), WORD(high * 65535)}; if (!set || (now[0] == was[0] && now[1] == was[1])) return; was[0] = now[0]; was[1] = now[1]; XINPUT_VIBRATION v{now[0], now[1]}; for (DWORD i = 0; i < 4; i++) set(i, &v);
}
#else
void rumble(float, float) {}
#endif
