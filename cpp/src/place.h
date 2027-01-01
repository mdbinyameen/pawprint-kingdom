#pragma once
#include <string>
/** Where the game finds its own files and where it may write. On a computer both are next to the game. On a phone the files are inside the app, and saves go to the app's private folder. */
std::string assetFile(const char *name);
std::string keptFile(const char *name);
/** Only in phone test versions: opened with the icon that goes straight to the final battle. */
bool battleAsked();
/** True when the player closes the window. In a browser it also waits for the next picture. */
bool closing();
/** Shows how far the loading is, from 0 to 1. Only a browser needs it: it makes the animals one by one. */
void loaded(float part);
/** How big the picture should be in a browser. Does nothing anywhere else. */
void fitWindow();
/** Ends the app on a phone. On a computer nothing is needed. */
void leave();
#if defined(__ANDROID__)
constexpr bool PHONE = true;
#else
constexpr bool PHONE = false;
#endif
#if defined(__EMSCRIPTEN__)
constexpr bool WEB = true;
#else
constexpr bool WEB = false;
#endif
