# Pawprint Kingdom

An offline 3D action game for Android. Travel with a pink companion, choose heroes on the kingdom map and unlock new worlds. Beat the last boss to see what comes next.

**[Play in the browser or download the APK](https://mdbinyameen.github.io/pawprint-kingdom/)**

- Controls: WASD or arrows to move, Space to jump, J, K and L for attacks, Shift to roll. Touch buttons do the same.
- Classic balance: every health, damage and level number is in `app/src/main/assets/js/rules.js`.
- Preview the classic WebView edition on Windows without Node: `powershell -ExecutionPolicy Bypass -File tools/serve.ps1`, then open `http://localhost:8123`.
- Test: `npm ci && npm run vendor && npm test && node tests/menu.mjs && node tests/smoke.mjs` (needs Chrome).
- Build: `gradle assembleDebug` with JDK 21, Gradle 9.6.0 and Android SDK 36.
- Release: see [docs/releasing.md](docs/releasing.md).

The app has no permissions, no internet access, no ads and no tracking. The offline game bundles original map illustrations and a Sound-generated score alongside its procedural effects and world music. three.js is used under the MIT License.

## Native game

The C++ edition in `cpp/` has its own progression, controls and saves. Its Android test package installs alongside the classic Android edition. The primary Android download is the [native 2.0 test APK](https://github.com/mdbinyameen/pawprint-kingdom/releases/tag/phone-test-4). The public browser link uses the C++ game compiled to WebAssembly. Only the separate classic Android APK uses the 1.0 WebView game. The native build includes a seven-wave battle, a second galaxy and optional locally rendered boost mini-games.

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


To build the 2.0 website, activate Emscripten 7.0.5, run `emcmake cmake -S cpp -B out/web -DCMAKE_BUILD_TYPE=Release`, then `cmake --build out/web --target pawprint` and `node tools/site.mjs`. Serve `out/site` over HTTP. The game under `play/` loads the compiled WebAssembly and compressed assets. The JavaScript smoke suite still covers the classic Android game.
