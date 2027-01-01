# Pawprint Kingdom

An offline 3D action game for Android. Travel with a pink companion, choose heroes on the kingdom map and unlock new worlds. Beat the last boss to see what comes next.

**[Play in the browser or download the APK](https://mdbinyameen.github.io/pawprint-kingdom/)**

- Controls: WASD or arrows to move, Space to jump, B to attack, N for the small attack. Touch buttons do the same.
- Browser balance: every health, damage and level number is in `app/src/main/assets/js/rules.js`.
- Preview on Windows without Node: `powershell -ExecutionPolicy Bypass -File tools/serve.ps1`, then open `http://localhost:8123`.
- Test: `npm ci && npm run vendor && npm test && node tests/menu.mjs && node tests/smoke.mjs` (needs Chrome).
- Build: `gradle assembleDebug` with JDK 21, Gradle 8.13 and Android SDK 36.
- Release: see [docs/releasing.md](docs/releasing.md).

The app has no permissions, no internet access, no ads and no tracking. The offline game bundles original map illustrations and a Sound-generated score alongside its procedural effects and world music. three.js is used under the MIT License.

## Native game

The C++ edition in `cpp/` has its own progression, controls and saves. Its Android test package installs alongside the browser-based Android edition. The primary Android download is the [native 2.0 test APK](https://github.com/mdbinyameen/pawprint-kingdom/releases/tag/phone-test-4). The browser and classic Android download use the 1.0 edition. The native build includes a seven-wave battle, a second galaxy and optional locally rendered boost mini-games.

Build with CMake 3.24 or newer and a C++20 compiler. The first configure downloads pinned raylib sources.

```sh
cmake -S cpp -B cpp/build
cmake --build cpp/build --parallel
cpp/build/pawprint --home cpp/build/screens
cpp/build/pawprint --home cpp/build/tutorial first
cpp/build/pawprint --simwar 4
cpp/build/pawprint --simwar 11
```

The Phone version workflow checks the native Android test build on an emulator. It produces a test-signed APK and screenshots. Production signing and store distribution are separate steps.
