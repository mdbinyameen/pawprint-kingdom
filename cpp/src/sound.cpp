#include "sound.h"
#include "place.h"

/** from, to: pitch at the start and end. noise: how much hiss. soft: how dull the hiss is. rough: wobble. */
struct Recipe { float len, from, to, noise, soft, rough, volume; };
static constexpr Recipe R[SOUNDS] = {{.2f, 500, 180, .95f, .35f, 0, .35f}, {.13f, 260, 90, .55f, .5f, 0, .6f}, {.26f, 190, 45, .5f, .3f, 0, .85f}, {.7f, 95, 70, .15f, .1f, 24, .8f}, {.34f, 900, 120, .8f, .7f, 0, .55f}, {.9f, 95, 28, .55f, .12f, 0, 1}, {.2f, 280, 560, .05f, .5f, 0, .35f}, {.4f, 400, 160, .95f, .4f, 0, .4f}, {.28f, 420, 170, .2f, .3f, 18, .5f}, {.4f, 660, 1320, 0, .5f, 0, .4f}, {1.1f, 160, 320, .95f, .18f, 5, .6f}, {1.1f, 120, 60, .5f, .22f, 31, .9f}, {.18f, 700, 240, .5f, .5f, 0, .35f}, {1.6f, 70, 190, .5f, .15f, 7, .7f}, {1.3f, 523, 1046, 0, .5f, 0, .5f}, {.9f, 330, 110, .05f, .5f, 6, .5f}, {.12f, 320, 150, .5f, .6f, 0, .45f}};
void Sounds::open() {
  if (!IsAudioDeviceReady()) return;
  meadow.load("meadow.mp3");
  battle.load("battle.mp3");
  constexpr int RATE = 22050; for (int i = 0; i < SOUNDS; i++) { const Recipe &r = R[i]; int n = int(r.len * RATE); std::vector<short> v(n); double ph = 0; float low = 0; for (int k = 0; k < n; k++) { float q = float(k) / n, t = float(k) / RATE, f = r.from * std::pow(r.to / r.from, q); if (i == S_WIN || i == S_BERRY) f = r.from * std::pow(2.f, std::floor(q * 4) / 3); ph += f / RATE; low += (rnd(-1, 1) - low) * r.soft; float tone = std::sin(float(ph - std::floor(ph)) * TAU); tone = tone * .8f + tone * tone * tone * .3f; float env = std::min(1.f, t / .006f) * std::pow(1 - q, 1.7f); if (i == S_WIND || i == S_STORM || i == S_PURR || i == S_ROAR) env = std::sin(std::pow(q, .5f) * PI); float wob = r.rough > 0 ? .55f + .45f * std::sin(t * r.rough * TAU) : 1; v[k] = short(std::clamp((tone * (1 - r.noise) + low * r.noise * 1.7f) * env * wob * r.volume, -1.f, 1.f) * 30000); } Wave w{(unsigned)n, RATE, 16, 1, v.data()}; all[i] = LoadSoundFromWave(w); }
}
void Sounds::play(Snd s, float now) { if (!all[s].stream.buffer || now - last[s] < .06f) return; last[s] = now; SetSoundPitch(all[s], rnd(.92f, 1.08f)); PlaySound(all[s]); }

void Sounds::Track::load(const char *file) {
  // Android reads assets from the APK. Keep compressed bytes alive for the decoder.
  int bytes = 0;
  data = LoadFileData(assetFile(file).c_str(), &bytes);
  if (data) stream = LoadMusicStreamFromMemory(".mp3", data, bytes);
  stream.looping = true;
}

void Sounds::Track::mix(float target, float dt) {
  if (!IsMusicValid(stream) || (gain == 0 && target == 0)) return;
  const bool starting = gain == 0;
  gain += std::clamp(target-gain, -dt*.8f, dt*.65f);
  if (gain <= 0) {
    gain = 0;
    StopMusicStream(stream);
    return;
  }
  SetMusicVolume(stream, gain);
  if (starting) PlayMusicStream(stream);
  UpdateMusicStream(stream);
}

void Sounds::updateMusic(bool enabled, bool menu, bool fighting, float dt) {
  // Bridge short gaps between enemies so the score doesn't restart on every hit.
  danger = menu ? 0 : fighting ? 8.f : std::max(0.f, danger-dt);
  const bool combat = danger > 0 && IsMusicValid(battle.stream);
  meadow.mix(enabled && !combat ? (menu ? .37f : .17f) : 0, enabled ? dt : 1);
  battle.mix(enabled && combat ? .27f : 0, enabled ? dt : 1);
}

void Sounds::Track::close() {
  if (IsMusicValid(stream)) UnloadMusicStream(stream);
  if (data) UnloadFileData(data);
}
void Sounds::close() {
  meadow.close();
  battle.close();
  for (auto &s : all) if (s.stream.buffer) UnloadSound(s);
}
