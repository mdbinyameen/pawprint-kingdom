// Small shared pieces: vectors, transforms, colours and random numbers.
#pragma once
#include "raylib.h"
#include "raymath.h"
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <random>

using V3 = Vector3;
constexpr float TAU = 6.2831853f;

inline float clamp01(float v) { return std::clamp(v, 0.f, 1.f); }
inline float smooth(float a, float b, float x) { float t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); }
inline float mixf(float a, float b, float k) { return a + (b - a) * k; }
inline float flat(V3 a, V3 b) { return std::hypot(a.x - b.x, a.z - b.z); }
inline V3 ahead(float yaw, float d = 1) { return {std::sin(yaw) * d, 0, std::cos(yaw) * d}; }
/** Turns angle a towards b, the short way round. */
inline float turnTo(float a, float b, float k) { return a + std::atan2(std::sin(b - a), std::cos(b - a)) * k; }

inline std::mt19937 &dice() { static std::mt19937 g{20261228u}; return g; }
inline float rnd(float a = 0, float b = 1) { return a + (b - a) * (dice()() / 4294967296.f); }

/** Position, rotation and size in one. x, y and z are the three axes. */
struct Xf { V3 x{1, 0, 0}, y{0, 1, 0}, z{0, 0, 1}, p{0, 0, 0}; };
inline V3 turn(const Xf &a, V3 v) { return a.x * v.x + a.y * v.y + a.z * v.z; }
inline V3 at(const Xf &a, V3 v) { return turn(a, v) + a.p; }
inline Xf operator*(const Xf &a, const Xf &b) { return {turn(a, b.x), turn(a, b.y), turn(a, b.z), at(a, b.p)}; }
inline Xf sized(Xf a, V3 s) { a.x = a.x * s.x; a.y = a.y * s.y; a.z = a.z * s.z; return a; }
/** Rotations are applied in the order x, y, z, as in the first version of the game. */
inline Xf euler(V3 r, V3 p = {0, 0, 0}) {
  float a = std::cos(r.x), b = std::sin(r.x), c = std::cos(r.y), d = std::sin(r.y), e = std::cos(r.z), f = std::sin(r.z);
  return {{c * e, a * f + b * e * d, b * f - a * e * d}, {-c * f, a * e - b * f * d, b * e + a * f * d}, {d, -b * c, a * c}, p};
}
inline Xf fromQuat(Quaternion q, V3 p) { return {Vector3RotateByQuaternion({1, 0, 0}, q), Vector3RotateByQuaternion({0, 1, 0}, q), Vector3RotateByQuaternion({0, 0, 1}, q), p}; }
/** Looks along `to` with the z axis. */
inline Xf facing(V3 to, V3 p) { V3 z = Vector3Normalize(to), x = Vector3Normalize(Vector3CrossProduct(std::fabs(z.y) > .99f ? V3{1, 0, 0} : V3{0, 1, 0}, z)); return {x, Vector3CrossProduct(z, x), z, p}; }

/** A colour as light, so shading and glow add up correctly. */
struct Tint { float r = 1, g = 1, b = 1; Tint() = default; Tint(float R, float G, float B) : r(R), g(G), b(B) {} Tint(uint32_t hex) : r(lin(hex >> 16)), g(lin(hex >> 8)), b(lin(hex)) {} static float lin(uint32_t c) { return std::pow((c & 255) / 255.f, 2.2f); } };
inline Tint operator*(Tint a, float k) { return {a.r * k, a.g * k, a.b * k}; }
inline Tint blend(Tint a, Tint b, float k) { return {mixf(a.r, b.r, k), mixf(a.g, b.g, k), mixf(a.b, b.b, k)}; }
