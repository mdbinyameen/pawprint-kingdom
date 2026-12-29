#pragma once
#include <string>
/** Where the game finds its own files and where it may write. On a computer both are next to the game. On a phone the files are inside the app, and saves go to the app's private folder. */
std::string assetFile(const char *name);
std::string keptFile(const char *name);
/** Only in phone test versions: opened with the icon that goes straight to the final battle. */
bool battleAsked();
/** Ends the app on a phone. On a computer nothing is needed. */
void leave();
#if defined(__ANDROID__)
constexpr bool PHONE = true;
#else
constexpr bool PHONE = false;
#endif
