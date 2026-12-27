// The open places of every world: terrain, sky, plants, water or lava, and lighting. All generated, nothing downloaded.
import * as THREE from 'three';
import { globe, flag } from './space.js';

export const EDGE = 158;
export const ARENAS = [[66, -72], [-92, -38], [24, 108]];
const ARENA_R = 20;

const hash = (x, y, s) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 144269); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
function noise(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y), f = t => t * t * (3 - 2 * t), u = f(x - xi), v = f(y - yi);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x, y, s) => (noise(x, y, s) * .55 + noise(x * 2.1, y * 2.1, s + 1) * .28 + noise(x * 4.3, y * 4.3, s + 2) * .17) * 2 - 1;
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function random(seed) { let s = seed; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export const THEMES = {
  grass: { seed: 11, amp: 9, liquid: -2.4, fog: 0xa9d9ee, fogD: .0062, top: 0x1f74d0, mid: 0x86ccf2, low: 0xf6e6bd, sun: 0xfff0cf, sunI: 3.1, sky: 0xbfe4ff, ground: 0x8a9a5a, hemi: 2.3, a: 0x4f8f34, b: 0x86b84a, steep: 0x8a7a5a, shore: 0xd8c78e, blade: 0x6fb53f, tip: 0xb4dc55, exposure: 1.12 },
  water: { seed: 47, amp: 11, liquid: null, fog: 0x1c7fa6, fogD: .017, top: 0x9ff2ff, mid: 0x2a9cc4, low: 0x0c4a74, sun: 0xc9fbff, sunI: 2.3, sky: 0x8feaff, ground: 0x3f8a9a, hemi: 2.5, a: 0xd8c48c, b: 0xbfae86, steep: 0x4d7683, shore: 0xe8d8a4, blade: 0x2f9a6a, tip: 0x8ff0a0, exposure: 1.05 },
  fire: { seed: 83, amp: 12, liquid: -2.6, fog: 0x8a3c28, fogD: .008, top: 0x2a1430, mid: 0xa8402a, low: 0xff8a35, sun: 0xffb27a, sunI: 3.4, sky: 0xffb890, ground: 0x9a4a34, hemi: 2.6, a: 0x6a5450, b: 0x86685c, steep: 0x2c2326, shore: 0x7a2c16, blade: 0x6a4a34, tip: 0xff8a2a, exposure: 1.2 },
  jungle: { seed: 29, amp: 10, liquid: -2.5, fog: 0xc9e2b8, fogD: .0075, top: 0x2f8fb8, mid: 0x9fd6c4, low: 0xffe2a6, sun: 0xffe6b0, sunI: 3.2, sky: 0xd2f0d8, ground: 0x7a8a4a, hemi: 2.3, a: 0x3f7a2c, b: 0x7a9a3a, steep: 0x8a6a4a, shore: 0xcdb27a, blade: 0x4fa03a, tip: 0xc8d850, exposure: 1.1 },
  // Clouds high above the three worlds.
  sky: { seed: 61, amp: 3.4, liquid: null, fog: 0xb9b4f4, fogD: .0032, top: 0x16185e, mid: 0x5a5cd0, low: 0xffc2dc, deep: 0x0c0d38, sun: 0xffe6f4, sunI: 2.2, sky: 0xe0d4ff, ground: 0x8a7ab0, hemi: 1.9, a: 0xb4b9ea, b: 0xe2cdf2, steep: 0x8f8fd0, shore: 0xc0b0e0, blade: 0x7a8af0, tip: 0xffb8e8, exposure: 1 },
  // World 2: a golden savanna, a violet sea and a crimson crater.
  grass2: { seed: 23, amp: 7.5, liquid: -2.2, fog: 0xe8b878, fogD: .005, top: 0x1f6fb8, mid: 0x7fbcd8, low: 0xffb060, sun: 0xffd490, sunI: 2.9, sky: 0xffe4c0, ground: 0x9a7a3a, hemi: 1.7, a: 0x8a6a20, b: 0xb4862c, steep: 0x9a4a28, shore: 0xd0b070, blade: 0x9a7420, tip: 0xdcb040, exposure: 1 },
  water2: { seed: 59, amp: 11, liquid: null, fog: 0x64409f, fogD: .016, top: 0xffc9f2, mid: 0x9a5ccc, low: 0x2c1a5c, sun: 0xffe0fb, sunI: 2.3, sky: 0xf0c0ff, ground: 0x6a4a9a, hemi: 2.4, a: 0xd2acd0, b: 0xa98fc4, steep: 0x5c4a86, shore: 0xf0d0e8, blade: 0xb84f9a, tip: 0xffb0e4, exposure: 1.05 },
  fire2: { seed: 97, amp: 12, liquid: -2.6, fog: 0x64203c, fogD: .008, top: 0x0c0718, mid: 0x74183c, low: 0xff5a5a, sun: 0xffa0a0, sunI: 3.3, sky: 0xffa8c0, ground: 0x7a3a5a, hemi: 2.6, a: 0x554058, b: 0x71536a, steep: 0x241a2c, shore: 0x8a2030, blade: 0x5a3a5a, tip: 0xff5a8a, exposure: 1.2 },
  // The new galaxy. stars: they show in the sky. floor: a frozen lake at this height. flag: which colour is planted here.
  clover: { seed: 131, cap: 14, amp: 8, liquid: -2.4, fog: 0x7fb8c8, fogD: .0055, top: 0x141a52, mid: 0x3f6ab8, low: 0xb4f0c8, deep: 0x141a52, stars: true, sun: 0xf4ffe0, sunI: 2.8, sky: 0xc4ecff, ground: 0x5a8a5a, hemi: 2.1, a: 0x3f9a48, b: 0x74c45a, steep: 0x7a7a9a, shore: 0xc8d8a0, blade: 0x4fb84a, tip: 0xa8f07a, exposure: 1.08, flag: 3 },
  frozen: { seed: 151, cap: 14, amp: 9, liquid: null, floor: -1.8, fog: 0xc8e4f4, fogD: .0075, top: 0x3f86d0, mid: 0xa4d4f0, low: 0xf4f0ff, sun: 0xfff4e4, sunI: 2.5, sky: 0xd8f0ff, ground: 0x8fb0d0, hemi: 1.8, a: 0xdce8f4, b: 0xf4f8ff, steep: 0x7f9ec0, shore: 0x7fcdf0, blade: 0xb8d0e8, tip: 0xffffff, exposure: 1.06 },
  icy: { seed: 173, cap: 14, amp: 11, liquid: null, floor: -1.8, fog: 0x3f4f9a, fogD: .0075, top: 0x0c0a34, mid: 0x2f3f9a, low: 0x5fe0d0, deep: 0x0c0a34, stars: true, sun: 0xd4d8ff, sunI: 2.5, sky: 0xb0c8ff, ground: 0x5a5ab0, hemi: 2, a: 0x9fb4e8, b: 0xc8d4ff, steep: 0x5a5aa8, shore: 0x6fd8f0, blade: 0x8f9af0, tip: 0xd8f0ff, exposure: 1.05, flag: 5 },
  desert: { seed: 191, cap: 14, amp: 10, liquid: null, fog: 0xf0cf98, fogD: .0058, top: 0x2f7fc8, mid: 0x9fd0e0, low: 0xffe0a4, sun: 0xfff0c8, sunI: 3, sky: 0xffeccc, ground: 0xb08a50, hemi: 1.6, a: 0xd8a458, b: 0xecc47c, steep: 0xb06a3a, shore: 0xe8c890, blade: 0xa89048, tip: 0xd8c478, exposure: .98 },
  equator: { seed: 211, amp: 7, liquid: -2.2, cap: 15, fog: 0xf0a070, fogD: .0055, top: 0x3a5ab8, mid: 0xf0a070, low: 0xffd860, sun: 0xffd090, sunI: 3, sky: 0xffdcb0, ground: 0xa07038, hemi: 1.7, a: 0xa8702c, b: 0xc89038, steep: 0xa84a28, shore: 0xe0b870, blade: 0x7a9030, tip: 0xd8c040, exposure: 1, flag: 7, line: 0xfff4dc, props: 'grass2' },
  // The triceratops' planet: ferns, giant bones and standing stones between snowy mountains and a volcano.
  primal: { seed: 241, cap: 14, amp: 9, liquid: -2.4, fog: 0xd8c8a8, fogD: .0062, top: 0x2f6a9a, mid: 0x9ac4c0, low: 0xffcf98, sun: 0xffe4b8, sunI: 3, sky: 0xe4ecd8, ground: 0x8a7a4a, hemi: 1.9, a: 0x6f7f34, b: 0xa89a4c, steep: 0x86684a, shore: 0xc8ae7c, blade: 0x8a9a3a, tip: 0xd8c860, exposure: 1.03, flag: 8 },
  // The gorilla's place: a deep green jungle with banana palms, giant flowers and old stone steps.
  canopy: { seed: 283, cap: 14, amp: 9, liquid: -2.4, fog: 0x9fd8b4, fogD: .0072, top: 0x1f78b0, mid: 0x86d0c0, low: 0xf6f0a8, sun: 0xfff2c0, sunI: 3, sky: 0xd0ffe0, ground: 0x4f8a4a, hemi: 2.1, a: 0x2f8a34, b: 0x6fb43a, steep: 0x6a5a3e, shore: 0xd8c88a, blade: 0x2fa03f, tip: 0xa8e04a, exposure: 1.06, flag: 10 },
  // The unicorn's place: soft pink clouds to walk on, rainbows, and trees of candy floss.
  rainbow: { seed: 263, cap: 14, amp: 8, liquid: -2.4, fog: 0xd8c0f0, fogD: .0055, top: 0x3a68d8, mid: 0x94c4f8, low: 0xffc4e2, sun: 0xfff0dc, sunI: 2.5, sky: 0xeee2ff, ground: 0xa888c8, hemi: 1.4, a: 0xcbb2e6, b: 0xf0cce2, steep: 0x9c80d4, shore: 0xfff0c0, blade: 0x74c8b4, tip: 0xffa8d8, exposure: .98, flag: 9 },
  // The moon. moon: you jump far here. pits: craters in the ground. wave: the colour of the water. A dark sky with stars, and the home world in it.
  crater: { moon: true, pits: true, seed: 311, cap: 14, amp: 6, liquid: null, fog: 0x4a5488, fogD: .0052, top: 0x080a26, mid: 0x1c2458, low: 0x7a88c8, deep: 0x080a26, stars: true, sun: 0xeef2ff, sunI: 2.9, sky: 0xc4d0ff, ground: 0x6a6e90, hemi: 1.7, a: 0x9a9ebc, b: 0xc4c8dc, steep: 0x6a6e92, shore: 0xc0c4dc, blade: 0x7f8ad0, tip: 0xffe9a0, exposure: 1.05 },
  crystal: { moon: true, seed: 331, cap: 14, amp: 13, liquid: null, fog: 0x4a3f9a, fogD: .0062, top: 0x0c0630, mid: 0x33267a, low: 0x5fb8e0, deep: 0x0c0630, stars: true, sun: 0xe4e0ff, sunI: 2.6, sky: 0xb8c4ff, ground: 0x6a5aa8, hemi: 1.8, a: 0x7468b4, b: 0x9a90d4, steep: 0x453a86, shore: 0x9a90d4, blade: 0x5fa8e8, tip: 0xd0a0ff, exposure: 1.06 },
  cheese: { moon: true, pits: true, seed: 353, cap: 14, amp: 8, liquid: null, fog: 0x8a6a5a, fogD: .0052, top: 0x140c34, mid: 0x4a2f6a, low: 0xffb85a, deep: 0x140c34, stars: true, sun: 0xfff0cc, sunI: 2.8, sky: 0xffe8c0, ground: 0xa87a30, hemi: 1.6, a: 0xe0a832, b: 0xf8d060, steep: 0xc07a1c, shore: 0xf8d060, blade: 0xe8a83a, tip: 0xfff0b0, exposure: 1, flag: 11 },
  peaks: { moon: true, seed: 373, cap: 14, amp: 13, liquid: null, fog: 0x5f78b8, fogD: .006, top: 0x0a1238, mid: 0x2a4690, low: 0xb0ccf4, deep: 0x0a1238, stars: true, sun: 0xf0f6ff, sunI: 2.7, sky: 0xd0e0ff, ground: 0x7084b8, hemi: 1.7, a: 0xb8c8e8, b: 0xe4ecfc, steep: 0x6a7cb0, shore: 0xe4ecfc, blade: 0x9ab4ec, tip: 0xffffff, exposure: 1.02, flag: 12 },
  stardust: { moon: true, seed: 397, cap: 14, amp: 8, liquid: -2.2, wave: [.22, .1, .46], fog: 0x5a3f9a, fogD: .006, top: 0x100630, mid: 0x3f2480, low: 0xf09ad8, deep: 0x100630, stars: true, sun: 0xffe8fa, sunI: 2.7, sky: 0xdcc8ff, ground: 0x7a5aa0, hemi: 1.7, a: 0xa080c8, b: 0xccb0e4, steep: 0x6a4a98, shore: 0xffe2a8, blade: 0x8a6ae0, tip: 0xffb8ec, exposure: 1.04 },
  ring: { moon: true, seed: 419, cap: 14, amp: 7, liquid: null, fog: 0x4a7a88, fogD: .0052, top: 0x081430, mid: 0x235878, low: 0xf0a8c8, deep: 0x081430, stars: true, sun: 0xfff4e4, sunI: 2.8, sky: 0xd0f4e8, ground: 0x4a8a78, hemi: 1.8, a: 0x2f8a6a, b: 0x5fb87a, steep: 0x7a5a88, shore: 0x5fb87a, blade: 0x3fb08a, tip: 0xffa8d0, exposure: 1.05, flag: 13 },
  bubble: { moon: true, seed: 443, cap: 14, amp: 8, liquid: -2, wave: [.02, .34, .48], fog: 0x3f88a8, fogD: .0055, top: 0x061838, mid: 0x1f5a90, low: 0xa8f0e8, deep: 0x061838, stars: true, sun: 0xfff6e4, sunI: 2.8, sky: 0xccf4ff, ground: 0x6a9a98, hemi: 1.7, a: 0xe0c8a0, b: 0xf4e4c4, steep: 0x8a7aa0, shore: 0xfff2d4, blade: 0x3ab0a0, tip: 0xa8ffe0, exposure: 1.02 },
  mirror: { moon: true, seed: 467, cap: 14, amp: 9, liquid: -1.4, wave: [.3, .42, .62], fog: 0x7090c0, fogD: .0055, top: 0x0c1440, mid: 0x4060a8, low: 0xffd0e8, deep: 0x0c1440, stars: true, sun: 0xfff0f6, sunI: 2.7, sky: 0xe0ecff, ground: 0x6a80a8, hemi: 1.7, a: 0x6a9ab0, b: 0x9ac8cc, steep: 0x6a6aa8, shore: 0xe4f0ff, blade: 0x5fb0b8, tip: 0xe4fff8, exposure: 1.03, flag: 14 },
  darkside: { moon: true, pits: true, seed: 491, cap: 14, amp: 10, liquid: null, fog: 0x2f2258, fogD: .0066, top: 0x040212, mid: 0x1c1040, low: 0x6a3ab8, deep: 0x040212, stars: true, sun: 0xc8b8ff, sunI: 2.6, sky: 0xa898f0, ground: 0x4a3a78, hemi: 2.1, a: 0x4f447c, b: 0x6a5c9c, steep: 0x2f2654, shore: 0x6a5c9c, blade: 0x6a3ad0, tip: 0x5ae0ff, exposure: 1.18 },
  meteor: { moon: true, pits: true, seed: 521, cap: 14, amp: 9, liquid: null, fog: 0x6a3438, fogD: .0058, top: 0x100618, mid: 0x4a1c38, low: 0xff8a4a, deep: 0x100618, stars: true, sun: 0xffd8b8, sunI: 2.9, sky: 0xffc8b0, ground: 0x7a4a48, hemi: 1.8, a: 0x7a5a60, b: 0x9a7870, steep: 0x46303c, shore: 0x9a7870, blade: 0xa85a3a, tip: 0xffb83a, exposure: 1.1, flag: 15 },
  starsea: { moon: true, seed: 547, cap: 14, amp: 6, liquid: null, fog: 0x3444a0, fogD: .0048, top: 0x04062a, mid: 0x1c2c88, low: 0x9a8af4, deep: 0x04062a, stars: true, sun: 0xf0ecff, sunI: 2.6, sky: 0xc0ccff, ground: 0x4a5ac0, hemi: 1.8, a: 0x4a5cc8, b: 0x7a8cf0, steep: 0x2f3a98, shore: 0x7a8cf0, blade: 0x7a9aff, tip: 0xffe27a, exposure: 1.06, flag: 16 },
};

function grainTexture() {
  const n = 256, c = document.createElement('canvas'); c.width = c.height = n;
  const g = c.getContext('2d'), im = g.createImageData(n, n);
  // Wrapped noise so the texture tiles without seams.
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let v = 0; for (const [k, w] of [[8, .4], [32, .35], [128, .25]]) { const fx = x / n * k, fy = y / n * k, xi = Math.floor(fx), yi = Math.floor(fy), u = fx - xi, q = fy - yi, h = (a, b) => hash(a % k, b % k, k); v += w * ((h(xi, yi) * (1 - u) + h(xi + 1, yi) * u) * (1 - q) + (h(xi, yi + 1) * (1 - u) + h(xi + 1, yi + 1) * u) * q); }
    const i = (y * n + x) * 4, p = 165 + v * 90; im.data[i] = im.data[i + 1] = im.data[i + 2] = p; im.data[i + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(70, 70); t.anisotropy = 4; return t;
}

const NOISE_GLSL = `
float h2(vec2 p){uvec2 q=uvec2(ivec2(p))*uvec2(1597334673u,3812015801u);uint n=(q.x^q.y)*1597334673u;return float(n>>8)/16777215.;}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm2(vec2 p){return n2(p)*.5+n2(p*2.03)*.27+n2(p*4.1)*.15+n2(p*8.2)*.08;}`;

export class World {
  constructor(id, quality, planet = 1, claimed = false) {
    const T = this.theme = (planet === 2 && THEMES[id + 2]) || THEMES[id]; this.id = id; this.planet = planet; this.clouds = id === 'sky'; this.open = { value: 0 }; this.over = false; this.group = new THREE.Group(); this.time = { value: 0 }; this.colliders = []; this.blockers = []; this.peek = { value: 2.8 };
    this.liquid = T.liquid; this.moon = !!T.moon; this.underwater = id === 'water';
    const g = this.group;
    this.fog = new THREE.FogExp2(T.fog, T.fogD);
    g.add(new THREE.HemisphereLight(T.sky, T.ground, T.hemi));
    this.sun = new THREE.DirectionalLight(T.sun, T.sunI); this.sunDir = new THREE.Vector3(.55, id === 'water' ? 1.5 : .8, .4).normalize();
    if (quality.shadow) { this.sun.castShadow = true; this.sun.shadow.mapSize.set(quality.shadow, quality.shadow); const c = this.sun.shadow.camera; c.left = c.bottom = -34; c.right = c.top = 34; c.near = 1; c.far = 130; this.sun.shadow.bias = -.0006; this.sun.shadow.normalBias = .05; }
    g.add(this.sun, this.sun.target);
    this.#sky(T); this.#terrain(T); if (T.liquid != null) this.#liquid(T);
    const had = g.children.length; this.#props(T.props ?? (planet === 2 ? id + 2 : id)); this.scenery = g.children.slice(had); this.#carpet(T, this.clouds ? 0 : quality.grass); if (this.underwater) this.#rays();
    if (T.line) this.#equator(); if (this.clouds) this.#worldsBelow(); this.solid = [this.colliders, this.blockers];
    if (T.moon) { this.home = globe(0, false); this.home.root.scale.setScalar(30); this.home.root.traverse(o => { o.castShadow = false; }); g.add(this.home.root); } // The old galaxy's first world, up in the sky.
    if (claimed) { this.flag = flag(T.flag ?? planet - 1); this.flag.root.position.set(5, this.height(5, -6) - .1, -6); g.add(this.flag.root); }
  }

  height(x, z) {
    const T = this.theme, r = Math.hypot(x, z);
    let h = fbm(x * .017 + 7, z * .017 + 3, T.seed) * T.amp + fbm(x * .06, z * .06, T.seed + 9) * 1.1;
    let flat = 1 - smooth(12, 34, r);
    for (const [ax, az] of ARENAS) flat = Math.max(flat, 1 - smooth(ARENA_R, ARENA_R + 16, Math.hypot(x - ax, z - az)));
    if (T.pits) { // One crater at most in every square of 38 steps.
      const cx = Math.floor(x / 38), cz = Math.floor(z / 38), q = hash(cx, cz, T.seed); if (q > .28) { const R = 6 + q * 6, d = Math.hypot(x - (cx + .5) * 38 - (hash(cx, cz, 7) - .5) * 9, z - (cz + .5) * 38 - (hash(cx, cz, 8) - .5) * 9) / R; if (d < 1.5) h += (d < 1 ? -R * .26 * (1 - d * d) : 0) + R * .12 * Math.exp(-(((d - 1) / .2) ** 2)); }
    }
    h = h * (1 - flat) + .8 * flat; if (T.floor != null) h = Math.max(h, T.floor);
    if (r > 140 && !this.clouds) h += Math.min(T.cap ?? (this.planet === 2 && !this.underwater ? 15 : 999), Math.pow(r - 140, 1.75) * .09) * (.7 + noise(x * .05, z * .05, 5) * .6);
    return h;
  }

  /** How thick the cloud is here, 0 to 1. Thin parts show the worlds below. */
  cloud(x, z) {
    const r = Math.hypot(x, z); let d = noise(x * .05 + 40, z * .05 + 11, 77) * .75 + noise(x * .13, z * .13, 78) * .25; d = Math.max(d, (1 - smooth(3, 10, r)) * .78);
    for (const [ax, az] of ARENAS) d = Math.max(d, (1 - smooth(5, 14, Math.hypot(x - ax, z - az))) * .72);
    return d * (1 - smooth(150, 186, r));
  }

  #sky(T) {
    const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { t: this.time, top: { value: new THREE.Color(T.top) }, mid: { value: new THREE.Color(T.mid) }, low: { value: new THREE.Color(T.low) }, sun: { value: this.sunDir }, sc: { value: new THREE.Color(T.sun) }, wet: { value: +this.underwater }, deep: { value: new THREE.Color(T.deep ?? 0) }, high: { value: +(this.clouds || !!T.stars) }, calm: { value: T.moon ? .22 : 1 } },
      vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform vec3 top,mid,low,sun,sc;uniform vec3 deep;uniform float t,wet,high,calm;varying vec3 d;${NOISE_GLSL}
      void main(){vec3 n=normalize(d);float y=n.y;vec3 c=mix(low,mid,smoothstep(-.08,.16,y));c=mix(c,top,smoothstep(.12,.75,y));
      float s=max(dot(n,sun),0.);c+=sc*(pow(s,900.)*6.*(1.-wet)+pow(s,14.)*.32);
      if(high>.5){c=mix(c,deep,smoothstep(.02,-.3,y));vec3 q=floor(n*150.);float st=step(.9975,h2(q.xy+q.z*37.+400.));c+=vec3(.8,.85,1.)*st*(smoothstep(-.05,-.35,y)+smoothstep(.2,.6,y));}
      if(y>.02){vec2 p=n.xz/(y+.12);float cl=smoothstep(.5,.78,fbm2(p*1.1+t*.012));c=mix(c,mix(low,sc,.6),calm*cl*.75*smoothstep(.02,.22,y)*(1.-wet));
      c+=vec3(.5,.9,1.)*pow(n2(p*5.+t*.5)*n2(p*4.-t*.4),2.)*wet*smoothstep(.3,.9,y)*2.;}
      gl_FragColor=vec4(c,1.);#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`.replace('gl_FragColor=vec4(c,1.);', 'gl_FragColor=vec4(c,1.);\n') });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(420, 32, 20), m); this.sky.frustumCulled = false; this.sky.renderOrder = 1; this.group.add(this.sky);
  }

  #terrain(T) {
    const size = 380, seg = 190, g = new THREE.PlaneGeometry(size, size, seg, seg); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color(), a = new THREE.Color(T.a), b = new THREE.Color(T.b), st = new THREE.Color(T.steep), sh = new THREE.Color(T.shore);
    for (let i = 0; i < p.count; i++) p.setY(i, this.height(p.getX(i), p.getZ(i)));
    g.computeVertexNormals(); const n = g.attributes.normal, rgba = this.clouds ? new Float32Array(p.count * 4) : null;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      if (this.clouds) { c.copy(a).lerp(b, noise(x * .07, z * .07, 3)); rgba.set([c.r, c.g, c.b, this.cloud(x, z)], i * 4); continue; }
      c.copy(a).lerp(b, noise(x * .07, z * .07, 3)); c.lerp(st, smooth(.88, .7, n.getY(i)) || 0); c.lerp(st, 1 - smooth(.7, .88, n.getY(i)));
      if (T.liquid != null) c.lerp(sh, 1 - smooth(T.liquid + .3, T.liquid + 1.7, y));
      if (T.floor != null) c.lerp(sh, 1 - smooth(T.floor + .02, T.floor + .5, y));
      for (const [ax, az] of ARENAS) { const d = Math.hypot(x - ax, z - az); c.lerp(st, (1 - smooth(ARENA_R - 5, ARENA_R + 1, d)) * .55); }
      col.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute('color', rgba ? new THREE.BufferAttribute(rgba, 4) : new THREE.BufferAttribute(col, 3));
    this.grain = grainTexture();
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .96, map: this.grain, bumpMap: this.grain, bumpScale: 1.4 });
    if (this.underwater) m.onBeforeCompile = s => {
      s.uniforms.uT = this.time;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW;uniform float uT;${NOISE_GLSL}`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        vec2 q=vW.xz*.42;float k=abs(n2(q+uT*.35)-n2(q*1.13-uT*.3+9.));totalEmissiveRadiance+=vec3(.45,.95,1.)*pow(1.-clamp(k*2.6,0.,1.),7.)*.42;`);
    };
    if (this.clouds) {
      m.transparent = true; m.map = m.bumpMap = null; m.emissive.set(0x8f8fd8); m.emissiveIntensity = .16;
      m.onBeforeCompile = s => {
        s.uniforms.uT = this.time; s.uniforms.uOpen = this.open;
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW;uniform float uT,uOpen;${NOISE_GLSL}`).replace('#include <color_fragment>', `#include <color_fragment>
          float puff=fbm2(vW.xz*.32+300.+uT*.03),q=vColor.a+(puff-.5)*.5;diffuseColor.rgb*=.82+puff*.34;diffuseColor.a=smoothstep(.55+uOpen*.21,.72+uOpen*.34,q)*.95;`);
      };
    }
    const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true; this.group.add(mesh);
  }

  #liquid(T) {
    const lava = this.id === 'fire';
    const m = new THREE.ShaderMaterial({ transparent: !lava, fog: true, uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { sun: { value: this.sunDir }, sky: { value: new THREE.Color(T.mid) } }]),
      vertexShader: 'varying vec3 w;\n#include <fog_pars_vertex>\nvoid main(){vec4 a=modelMatrix*vec4(position,1.);w=a.xyz;vec4 mvPosition=viewMatrix*a;gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}',
      fragmentShader: `uniform float t;uniform vec3 sun,sky;varying vec3 w;${NOISE_GLSL}\n#include <fog_pars_fragment>\nvoid main(){vec2 p=w.xz;
      ${lava ? `float n=fbm2(p*.16+vec2(t*.05,-t*.03)+fbm2(p*.3-t*.04));vec3 c=mix(vec3(1.5,.42,.04),vec3(.16,.03,.02),smoothstep(.34,.56,n));gl_FragColor=vec4(c,1.);`
        : `float e=.12;vec2 q=p*.55;float a=fbm2(q+t*.22),b=fbm2(q+vec2(e,0.)+t*.22),c2=fbm2(q+vec2(0.,e)+t*.22);vec3 n=normalize(vec3((a-b)*1.6,1.,(a-c2)*1.6));vec3 v=normalize(cameraPosition-w);
        float f=pow(1.-max(dot(n,v),0.),3.);vec3 c=mix(vec3(${(T.wave ?? [.03, .3, .36]).map(n => n.toFixed(2)).join()}),sky,f*.85+.08);c+=vec3(1.,.93,.75)*pow(max(dot(reflect(-sun,n),v),0.),120.)*2.;gl_FragColor=vec4(c,.72+f*.25);`}
      #include <tonemapping_fragment>\n#include <colorspace_fragment>\n#include <fog_fragment>\n}` });
    m.uniforms.t = this.time;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), m); mesh.position.y = T.liquid; this.group.add(mesh);
  }

  #scatter(count, parts, { r = .7, min = .7, max = 1.4, seed = 1, near = 9, sink = .1, solid = true, block = null } = {}) {
    const rnd = random(seed * 977 + this.theme.seed), list = [], o = new THREE.Object3D(); let guard = 0;
    while (list.length < count && guard++ < count * 20) {
      const a = rnd() * Math.PI * 2, d = near + Math.sqrt(rnd()) * (EDGE + 6 - near), x = Math.cos(a) * d, z = Math.sin(a) * d, y = this.height(x, z);
      if (this.liquid != null && y < this.liquid + .7) continue;
      if (this.clouds && this.cloud(x, z) < .64) continue;
      if (ARENAS.some(([ax, az]) => Math.hypot(x - ax, z - az) < ARENA_R)) continue;
      const s = min + rnd() * (max - min); o.position.set(x, y - sink * s, z); o.rotation.y = rnd() * 6.3; o.scale.setScalar(s); o.updateMatrix(); list.push(o.matrix.clone());
      if (solid) this.colliders.push({ x, z, r: r * s });
      if (block) this.blockers.push({ x, z, r: block[0] * s + .5, lo: y + block[1] * s - .4, hi: y + block[2] * s + .4 });
    }
    for (const [geometry, material, tint] of parts) {
      if (block) this.#fadeNear(material);
      const m = new THREE.InstancedMesh(geometry, material, list.length), c = new THREE.Color(); m.castShadow = true; m.receiveShadow = true;
      list.forEach((q, i) => { m.setMatrixAt(i, q); if (tint) m.setColorAt(i, c.setHSL(tint[0] + (rnd() - .5) * tint[3], tint[1], tint[2] + (rnd() - .5) * .1)); });
      m.computeBoundingSphere(); this.group.add(m);
    }
  }

  #props(id) {
    const S = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .9, flatShading: true, ...o });
    const cyl = (a, b, h, y, n = 7) => new THREE.CylinderGeometry(a, b, h, n).translate(0, y, 0), ico = (r, x, y, z, d = 1) => new THREE.IcosahedronGeometry(r, d).translate(x, y, z);
    const stone = new THREE.DodecahedronGeometry(1, 0).scale(1.2, .8, 1);
    if (this.moon) { this.#moonProps(id, S, cyl, ico, stone); return; }
    if (id === 'grass') {
      const leaf = this.#sway(S(0xffffff));
      this.#scatter(170, [[cyl(.28, .5, 4.4, 2), S(0x6e4a2e)], [ico(1.9, 0, 5.2, 0), leaf, [.27, .5, .36, .06]], [ico(1.35, 1.2, 4.3, .5), leaf, [.25, .5, .4, .06]], [ico(1.25, -1.0, 4.5, -.7), leaf, [.29, .5, .33, .06]]], { r: .6, seed: 1, block: [2.5, 2.7, 7.2] });
      this.#scatter(90, [[cyl(.2, .34, 2.4, 1), S(0x5a3c28)], ...[0, 1, 2].map(i => [new THREE.ConeGeometry(1.8 - i * .45, 2.4, 8).translate(0, 2.6 + i * 1.35, 0), leaf, [.36, .42, .26, .04]])], { r: .5, seed: 2, max: 1.7, block: [1.8, 1.3, 6.6] });
      this.#scatter(80, [[stone, S(0x8d9088)]], { r: 1, seed: 3, min: .4, max: 1.7 });
      const petal = S(0xffffff, { side: THREE.DoubleSide }); this.#scatter(420, [[cyl(.03, .03, .6, .3, 4), S(0x4d8a35)], [new THREE.OctahedronGeometry(.17).scale(1, .5, 1).translate(0, .64, 0), petal, [.95, .8, .68, .5]]], { solid: false, seed: 4, near: 4 });
    } else if (id === 'water') {
      const kelp = this.#sway(S(0xffffff, { side: THREE.DoubleSide }), .16);
      this.#scatter(230, [[new THREE.BoxGeometry(.5, 9, .08, 1, 10).translate(0, 4.4, 0), kelp, [.38, .55, .3, .08]], [new THREE.BoxGeometry(.4, 7, .08, 1, 8).rotateY(1.2).translate(.5, 3.4, .3), kelp, [.33, .5, .36, .08]]], { r: .4, seed: 5, max: 1.5 });
      const fan = S(0xffffff), branch = []; for (let i = 0; i < 7; i++) branch.push([cyl(.12, .2, 1.7, .8, 6).rotateZ(Math.sin(i * 2.4) * .7).rotateX(Math.cos(i * 2.4) * .7), fan, [.96, .75, .62, .3]]);
      this.#scatter(130, branch, { r: .7, seed: 6, max: 2 });
      this.#scatter(90, [[stone, S(0x55707a)]], { r: 1, seed: 7, min: .6, max: 2.6 });
      this.#scatter(110, [[new THREE.SphereGeometry(.7, 12, 8, 0, 6.3, 0, 1.6), S(0xffffff, { flatShading: false, roughness: .4 }), [.8, .6, .6, .5]]], { r: .6, seed: 8, max: 1.8 });
    } else if (id === 'grass2') {
      const leaf = this.#sway(S(0xffffff)), crown = (r, x, y, z) => new THREE.IcosahedronGeometry(r, 1).scale(1, .3, 1).translate(x, y, z), bark = S(0x7a5636);
      this.#scatter(130, [[cyl(.2, .4, 4.6, 2.1), bark], [cyl(.1, .17, 2.2, 0, 5).rotateZ(-.8).translate(.8, 4, 0), bark], [cyl(.1, .17, 2, 0, 5).rotateZ(.8).translate(-.7, 4.1, .2), bark], [crown(3, 0, 5.4, 0), leaf, [.2, .5, .34, .05]], [crown(1.9, 1.5, 4.8, .5), leaf, [.18, .52, .38, .05]], [crown(1.7, -1.4, 4.9, -.4), leaf, [.21, .5, .31, .05]]], { r: .55, seed: 1, max: 1.5, block: [3, 4, 6.4] });
      this.#scatter(26, [[cyl(.9, 1.35, 5, 2.4, 9), S(0x9a7a5c)], ...[0, 1, 2, 3, 4].map(i => [cyl(.1, .3, 2.2, 1, 5).rotateZ(.75).rotateY(i * 1.257).translate(0, 4.6, 0), S(0x9a7a5c)]), ...[0, 1, 2, 3, 4].map(i => [ico(.8, Math.cos(i * 1.257 + 3.14) * 1.7, 6.3, -Math.sin(i * 1.257 + 3.14) * 1.7), leaf, [.22, .45, .33, .05]])], { r: 1.5, seed: 2, max: 1.5, near: 26, block: [1.6, 0, 7] });
      this.#scatter(70, [[new THREE.ConeGeometry(.8, 2.6, 6).translate(0, 1.2, 0), S(0xb0683a)], [new THREE.ConeGeometry(.5, 1.6, 6).translate(.7, .7, .2), S(0xa05c34)]], { r: .8, seed: 3 });
      this.#scatter(80, [[stone, S(0xb87a50)]], { r: 1, seed: 4, min: .4, max: 1.8 });
      this.#scatter(300, [[cyl(.03, .03, .7, .35, 4), S(0x9a8a3a)], [new THREE.OctahedronGeometry(.18).scale(1, .5, 1).translate(0, .74, 0), S(0xffffff), [.07, .9, .58, .1]]], { solid: false, seed: 5, near: 4 });
      for (let i = 0; i < 7; i++) { const n = i * .9 + .3, h = 34 + (i % 3) * 16, w = 24 + (i % 4) * 8, m = new THREE.Mesh(new THREE.CylinderGeometry(w * .8, w, h, 9), S(i % 2 ? 0xb8603a : 0xa6502f)), cap = new THREE.Mesh(new THREE.CylinderGeometry(w * .82, w * .84, 4, 9), S(0xd8915a)); m.position.set(Math.cos(n) * 245, h / 2 + 4, Math.sin(n) * 245); cap.position.copy(m.position).y += h / 2; this.group.add(m, cap); }
    } else if (id === 'water2') {
      const kelp = this.#sway(S(0xffffff, { side: THREE.DoubleSide }), .14), tube = S(0xffffff);
      this.#scatter(170, [[new THREE.BoxGeometry(.6, 7, .08, 1, 8).translate(0, 3.4, 0), kelp, [.48, .6, .4, .08]], [new THREE.BoxGeometry(.5, 5, .08, 1, 8).rotateY(1.3).translate(.5, 2.4, .3), kelp, [.52, .55, .45, .08]]], { r: .4, seed: 5, max: 1.5 });
      this.#scatter(120, [[0, 0, 2.6], [.7, .3, 1.8], [-.5, .5, 2.1], [.1, -.7, 1.4]].map(([x, z, h]) => [new THREE.CylinderGeometry(.42, .3, h, 9, 1, true).translate(x, h / 2, z), S(0xffffff, { side: THREE.DoubleSide }), [.1, .8, .62, .12]]), { r: 1, seed: 6, max: 1.9 });
      this.#scatter(90, [[new THREE.CylinderGeometry(1.6, .3, .35, 12).translate(0, 1.9, 0), tube, [.9, .6, .7, .12]], [new THREE.CylinderGeometry(1.1, .3, .3, 12).translate(.6, 1.1, .4), tube, [.86, .6, .66, .12]], [cyl(.16, .3, 1.9, .9, 6), S(0x8a6aa8)]], { r: .7, seed: 7, max: 1.9 });
      this.#scatter(60, [[new THREE.SphereGeometry(1, 12, 6, 0, 6.3, 0, 1.6).scale(1, .5, 1).rotateX(Math.PI).translate(0, .5, 0), S(0xf0c8e0)], [new THREE.SphereGeometry(1, 12, 6, 0, 6.3, 0, 1.6).scale(1, .5, 1).rotateX(-.8).translate(0, .8, -.5), S(0xf0c8e0)], [ico(.42, 0, .85, .15, 2), S(0xfffaf4, { flatShading: false, roughness: .15, emissive: 0xffe0f4, emissiveIntensity: .35 })]], { r: 1, seed: 8, max: 1.8 });
      this.#scatter(80, [[stone, S(0x6a5a90)]], { r: 1, seed: 9, min: .6, max: 2.4 });
    } else if (id === 'fire2') {
      const glass = S(0x2a1c38, { roughness: .18, metalness: .3 }), hot = S(0xff4a7a, { emissive: 0xff1a50, emissiveIntensity: 1.5 }), spike = (w, h, x, z, tilt) => new THREE.OctahedronGeometry(1).scale(w, h, w).rotateZ(tilt).translate(x, h * .65, z);
      this.#scatter(120, [[spike(.9, 3.6, 0, 0, .08), glass], [spike(.6, 2.3, 1, .2, -.35), glass], [spike(.5, 1.9, -.8, .4, .45), glass]], { r: 1.2, seed: 9, max: 1.6, block: [1.4, 0, 5.8] });
      this.#scatter(34, [[new THREE.TorusGeometry(2.6, .5, 5, 10, Math.PI), S(0x4a3548)]], { r: .8, seed: 10, max: 1.6, sink: .3, near: 24, solid: false });
      this.#scatter(150, [[spike(.24, .9, 0, 0, 0), hot], [spike(.18, .65, .35, .1, -.5), hot]], { r: .4, seed: 11, max: 1.9 });
      this.#scatter(80, [[cyl(.9, 1.3, 1.3, .5, 8), S(0x3a2a3a)], [cyl(.6, .75, .2, 1.18, 8), hot]], { r: 1.2, seed: 12, max: 1.6 });
      this.#scatter(80, [[stone, S(0x3c2c40)]], { r: 1, seed: 13, min: .5, max: 2 });
      const rim = S(0x2e1c30); for (let i = 0; i < 16; i++) { const n = i / 16 * 6.283, h = 40 + (i * 7 % 5) * 11, m = new THREE.Mesh(new THREE.ConeGeometry(34, h, 6), rim); m.position.set(Math.cos(n) * 235, h / 2 + 2, Math.sin(n) * 235); this.group.add(m); }
    } else if (id === 'jungle') {
      const leaf = this.#sway(S(0xffffff, { side: THREE.DoubleSide })), frond = (n, len, y, drop) => Array.from({ length: n }, (_, i) => [new THREE.ConeGeometry(.42, len, 4).scale(1, 1, .16).translate(0, len / 2, 0).rotateX(Math.PI / 2 + drop).rotateY(i / n * 6.283).translate(0, y, 0), leaf, [.29, .55, .33, .06]]);
      this.#scatter(150, [[cyl(.22, .42, 6.4, 3), S(0x7a5a38)], ...frond(7, 3.3, 6.1, .35)], { r: .55, seed: 1, block: [2.6, 4.6, 6.6] });
      this.#scatter(170, frond(6, 1.7, .25, -.5), { solid: false, seed: 2, near: 5 });
      this.#scatter(90, [[stone, S(0x8a8272)]], { r: 1, seed: 3, min: .5, max: 2 });
      this.#scatter(14, [0, 1, 2, 3].map(i => [new THREE.TorusGeometry(1.6 - i * .16, .13, 5, 12, Math.PI).translate(0, 0, i * .9 - 1.4), S(0xf0e6cc)]), { r: 1.3, seed: 4, sink: 0, near: 24 });
      const v = new THREE.Mesh(new THREE.CylinderGeometry(14, 90, 95, 26, 6, true), S(0x6a7a5a)); v.position.set(-130, 28, -230); this.group.add(v);
      const glow = new THREE.Mesh(new THREE.CylinderGeometry(13, 15, 4, 26), S(0xff8a3a, { emissive: 0xff5a10, emissiveIntensity: 1.4 })); glow.position.set(-130, 75, -230); this.group.add(glow);
    } else if (id === 'clover') {
      const leaf = this.#sway(S(0xffffff)), stem = S(0x3a8a44), heart = (k, r, y) => [-1, 1].map(s => new THREE.SphereGeometry(r * .62, 10, 6).scale(1, .16, 1.15).translate(s * r * .42, 0, r * .95).rotateY(k).translate(0, y, 0));
      const big = n => Array.from({ length: n }, (_, i) => heart(i / n * 6.283, 2, 5.2 + (i % 2) * .12)).flat().map(g => [g, leaf, [.34, .5, .36, .07]]);
      this.#scatter(100, [[cyl(.16, .3, 5.3, 2.6), stem], ...big(3)], { r: .5, seed: 1, max: 1.7, block: [3.2, 4.4, 5.9] });
      this.#scatter(26, [[cyl(.16, .3, 5.3, 2.6), stem], ...big(4)], { r: .5, seed: 2, max: 2, block: [3.2, 4.4, 5.9] });
      this.#scatter(320, [[cyl(.03, .04, .5, .25, 4), stem], ...[0, 1, 2].flatMap(i => heart(i * 2.094, .28, .52)).map(g => [g, leaf, [.33, .55, .42, .08]])], { solid: false, seed: 3, near: 4 });
      this.#scatter(60, [[cyl(.3, .4, 1.5, .7, 9), S(0xfff4e2)], [new THREE.SphereGeometry(1.1, 12, 6, 0, 6.3, 0, 1.6).scale(1, .75, 1).translate(0, 1.3, 0), S(0xffffff), [.9, .6, .66, .25]]], { r: .7, seed: 4, max: 1.9 });
      this.#scatter(70, [[stone, S(0x9a98b8)]], { r: 1, seed: 5, min: .4, max: 1.9 });
    } else if (id === 'frozen' || id === 'icy') {
      const icy = id === 'icy', snow = S(0xffffff, { emissive: 0x9fc0ff, emissiveIntensity: .12 }), gem = (c, e, p = .4) => S(c, { emissive: e, emissiveIntensity: p, roughness: .12 }), g1 = icy ? gem(0xb0a0ff, 0x5a3af0, .9) : gem(0xa8e4ff, 0x2a80c0), g2 = icy ? gem(0x8ff0ff, 0x20a0d0, .9) : gem(0xe0f8ff, 0x4a90d0), shard = (w, h, x, z, tilt) => new THREE.OctahedronGeometry(1).scale(w, h, w).rotateZ(tilt).translate(x, h * .7, z);
      this.#scatter(icy ? 40 : 150, [[cyl(.2, .34, 2.2, .9), S(0x5a4438)], ...[0, 1, 2].flatMap(i => [[new THREE.ConeGeometry(1.8 - i * .45, 2.2, 8).translate(0, 2.4 + i * 1.3, 0), S(icy ? 0x3a4a8a : 0x3f7a78)], [new THREE.ConeGeometry(1.5 - i * .4, 1.3, 8).translate(0, 2.95 + i * 1.3, 0), snow]])], { r: .5, seed: 1, max: 1.7, block: [1.8, 1.3, 6.2] });
      this.#scatter(icy ? 170 : 70, [[shard(.7, 3, 0, 0, .06), g1], [shard(.45, 1.9, .8, .2, -.35), g2], [shard(.4, 1.5, -.7, .3, .4), g1]], { r: 1, seed: 2, max: icy ? 2 : 1.3, block: [1.1, 0, 4.9] });
      if (icy) this.#scatter(30, [[new THREE.TorusGeometry(2.8, .5, 6, 12, Math.PI), g2]], { solid: false, seed: 3, max: 1.7, sink: .3, near: 24 });
      else this.#scatter(24, [[new THREE.SphereGeometry(1, 12, 8).translate(0, .8, 0), snow], [new THREE.SphereGeometry(.7, 12, 8).translate(0, 2.1, 0), snow], [new THREE.SphereGeometry(.48, 12, 8).translate(0, 3.05, 0), snow], [new THREE.ConeGeometry(.1, .5, 6).rotateX(Math.PI / 2).translate(0, 3.05, .6), S(0xff8a2a)], [new THREE.SphereGeometry(.07, 6, 5).translate(-.17, 3.2, .43), S(0x18222a)], [new THREE.SphereGeometry(.07, 6, 5).translate(.17, 3.2, .43), S(0x18222a)]], { r: 1, seed: 3, max: 1.3, near: 14 });
      this.#scatter(110, [[new THREE.SphereGeometry(1.4, 10, 6, 0, 6.3, 0, 1.6).scale(1.3, .5, 1), snow]], { solid: false, seed: 4, max: 2.2, near: 6 });
      this.#scatter(70, [[stone, S(icy ? 0x5a62a0 : 0x8aa0b8)]], { r: 1, seed: 5, min: .5, max: 1.9 });
      for (let i = 0; i < 14; i++) { const n = i / 14 * 6.283, h = 60 + (i * 7 % 5) * 14, m = new THREE.Mesh(new THREE.ConeGeometry(38, h, 6), S(icy ? 0x4a52a0 : 0x8fb0d4)), top = new THREE.Mesh(new THREE.ConeGeometry(17, h * .45, 6), snow); m.position.set(Math.cos(n) * 240, h / 2 - 4, Math.sin(n) * 240); top.position.copy(m.position).y += h * .285; this.group.add(m, top); }
    } else if (id === 'primal') {
      const leaf = this.#sway(S(0xffffff, { side: THREE.DoubleSide })), bone = S(0xf0e4c8), frond = (n, len, y, drop) => Array.from({ length: n }, (_, i) => [new THREE.ConeGeometry(.5, len, 4).scale(1, 1, .16).translate(0, len / 2, 0).rotateX(Math.PI / 2 + drop).rotateY(i / n * 6.283).translate(0, y, 0), leaf, [.2, .5, .32, .07]]);
      this.#scatter(110, [[cyl(.42, .62, 3.2, 1.5, 9), S(0x6a4e34)], ...frond(8, 2.7, 3.1, .15), ...frond(5, 1.8, 3.2, -.6)], { r: .7, seed: 1, max: 1.8, block: [2.3, 2.3, 4.3] });
      this.#scatter(170, frond(6, 1.6, .25, -.5), { solid: false, seed: 2, near: 5 });
      this.#scatter(26, [0, 1, 2, 3, 4].map(i => [new THREE.TorusGeometry(2.1 - Math.abs(i - 1.5) * .22, .17, 5, 12, Math.PI).translate(0, 0, i * 1.1 - 2.2), bone]), { solid: false, seed: 3, sink: 0, near: 20, max: 1.6 });
      this.#scatter(40, [-1, 1].map(s => [new THREE.TorusGeometry(1.9, .2, 6, 12, 2.1).rotateY(Math.PI / 2).translate(s * .8, .2, 0), bone]), { r: 1, seed: 4, near: 16, max: 1.5 });
      this.#scatter(34, [[new THREE.BoxGeometry(1, 4.2, .8).translate(-1.5, 2, 0), S(0x8f8a7c)], [new THREE.BoxGeometry(1, 4.2, .8).translate(1.5, 2, 0), S(0x857f70)], [new THREE.BoxGeometry(4.6, .8, 1).translate(0, 4.4, 0), S(0x9a9484)]], { r: 1.9, seed: 5, near: 28, max: 1.4, block: [2.2, 0, 4.9] });
      this.#scatter(90, [[stone, S(0x948a78)]], { r: 1, seed: 6, min: .4, max: 1.9 });
      const snow = S(0xffffff); for (let i = 0; i < 12; i++) { const n = i / 12 * 6.283, h = 62 + (i * 7 % 5) * 13, m = new THREE.Mesh(new THREE.ConeGeometry(40, h, 6), S(0x7a7468)), top = new THREE.Mesh(new THREE.ConeGeometry(17, h * .42, 6), snow); m.position.set(Math.cos(n) * 242, h / 2 - 4, Math.sin(n) * 242); top.position.copy(m.position).y += h * .3; this.group.add(m, top); }
      const v = new THREE.Mesh(new THREE.CylinderGeometry(13, 80, 100, 24, 5, true), S(0x5a463c)), fire = new THREE.Mesh(new THREE.CylinderGeometry(12, 14, 4, 24), S(0xff8a3a, { emissive: 0xff5a10, emissiveIntensity: 1.4 })); v.position.set(-110, 38, -225); fire.position.set(-110, 88, -225); this.group.add(v, fire);
    } else if (id === 'canopy') {
      const leaf = this.#sway(S(0xffffff, { side: THREE.DoubleSide })), frond = (n, len, y, drop, w = .55) => Array.from({ length: n }, (_, i) => [new THREE.ConeGeometry(w, len, 4).scale(1, 1, .14).translate(0, len / 2, 0).rotateX(Math.PI / 2 + drop).rotateY(i / n * 6.283).translate(0, y, 0), leaf, [.33, .6, .3, .07]]);
      const fruit = S(0xffd83a, { emissive: 0x8a6a00, emissiveIntensity: .35 }), bunch = [0, 1, 2, 3, 4].map(i => [new THREE.ConeGeometry(.13, .75, 5).rotateZ(Math.cos(i * 1.257) * .5).rotateX(-Math.sin(i * 1.257) * .5).translate(.45 + Math.cos(i * 1.257) * .2, 4.2, Math.sin(i * 1.257) * .2), fruit]);
      this.#scatter(120, [[cyl(.24, .42, 5.2, 2.5, 8), S(0x7a8a3a)], ...frond(8, 3.2, 5.1, .28), ...bunch], { r: .55, seed: 1, max: 1.5, block: [2.6, 3.4, 5.8] });
      this.#scatter(60, [[cyl(.45, .95, 8, 3.9, 8), S(0x5e4630)], [ico(3, 0, 8.8, 0).scale(1, .75, 1).translate(0, 2.2, 0), leaf, [.36, .55, .24, .05]], [ico(2, 2.1, 7.6, .6), leaf, [.33, .55, .28, .05]], [ico(1.9, -1.9, 7.8, -.8), leaf, [.38, .55, .22, .05]], [cyl(.05, .05, 3.6, 5.2, 4).translate(2, 0, .8), S(0x4f8a34)], [cyl(.05, .05, 2.8, 5.6, 4).translate(-1.8, 0, -.4), S(0x4f8a34)]], { r: 1, seed: 2, max: 1.3, near: 14, block: [3.2, 5.4, 11] });
      this.#scatter(170, frond(6, 1.8, .25, -.5), { solid: false, seed: 3, near: 5 });
      this.#scatter(70, [[cyl(.07, .1, 1.7, .8, 5), S(0x3f8a3a)], ...[0, 1, 2, 3, 4].map(i => [new THREE.SphereGeometry(.5, 8, 5).scale(.55, .2, 1).translate(0, 0, .5).rotateX(-.35).rotateY(i * 1.257).translate(0, 1.7, 0), S(0xffffff), [.98, .85, .58, .25]]), [ico(.24, 0, 1.78, 0), S(0xffe04a)]], { r: .4, seed: 4, max: 1.9 });
      this.#scatter(16, [0, 1, 2, 3].map(i => [new THREE.BoxGeometry(5 - i * 1.2, .8, 5 - i * 1.2).translate(0, .4 + i * .8, 0), S(i % 2 ? 0x8f9a7c : 0x7c876c)]), { r: 3.3, seed: 5, near: 34, max: 1.3, block: [2.6, 0, 3.4] });
      this.#scatter(80, [[stone, S(0x7a8a72)]], { r: 1, seed: 6, min: .4, max: 1.8 });
      for (let i = 0; i < 12; i++) { const n = i / 12 * 6.283, h = 46 + (i * 7 % 5) * 11, m = new THREE.Mesh(new THREE.SphereGeometry(1, 9, 7), S(i % 2 ? 0x3a7a4a : 0x4a8a50)); m.scale.set(38, h, 38); m.position.set(Math.cos(n) * 240, 0, Math.sin(n) * 240); this.group.add(m); }
    } else if (id === 'rainbow') {
      const puff = this.#sway(S(0xffffff)), cloud = S(0xffffff, { emissive: 0xc8b0ff, emissiveIntensity: .14 }), HUES = [0xff4a62, 0xff9a3c, 0xffe04a, 0x55d468, 0x46a8ff, 0xa26cff];
      const bands = (r, w, seg, o) => HUES.map((c, i) => [new THREE.TorusGeometry(r - i * w * 1.7, w, 6, seg, Math.PI), S(c, { emissive: c, emissiveIntensity: .25, ...o })]);
      this.#scatter(120, [[cyl(.2, .36, 3.6, 1.7, 8), S(0xfff2e4)], [new THREE.TorusGeometry(.34, .07, 5, 10).rotateX(1.3).translate(0, 1.1, 0), S(0xff7ab0)], [new THREE.TorusGeometry(.3, .07, 5, 10).rotateX(1.3).translate(0, 2, 0), S(0xff7ab0)], [ico(1.7, 0, 4.7, 0), puff, [.9, .75, .76, .3]], [ico(1.25, 1.1, 4, .4), puff, [.9, .75, .82, .3]], [ico(1.15, -1, 4.1, -.4), puff, [.9, .75, .72, .3]]], { r: .55, seed: 1, max: 1.6, block: [2.4, 2.6, 6.4] });
      this.#scatter(20, bands(3.6, .17, 18), { solid: false, seed: 2, sink: .3, near: 20, max: 2 });
      this.#scatter(80, [[ico(1.1, 0, .45, 0), cloud], [ico(.85, 1.05, .3, .2), cloud], [ico(.8, -1, .28, -.1), cloud], [ico(.7, .2, .3, .85), cloud]], { solid: false, seed: 3, max: 2, near: 8 });
      this.#scatter(320, [[cyl(.03, .03, .6, .3, 4), S(0x5ab89a)], [new THREE.OctahedronGeometry(.18).scale(1, .5, 1).translate(0, .64, 0), S(0xffffff), [.5, .9, .66, 1]]], { solid: false, seed: 4, near: 4 });
      this.#scatter(60, [[new THREE.OctahedronGeometry(1).scale(.55, 2.2, .55).translate(0, 1.5, 0), S(0xffffff, { roughness: .15 }), [.7, .8, .74, .5]], [new THREE.OctahedronGeometry(1).scale(.35, 1.3, .35).rotateZ(-.4).translate(.7, .8, .2), S(0xffffff, { roughness: .15 }), [.55, .8, .74, .5]]], { r: .9, seed: 5, max: 1.5, block: [.9, 0, 3.8] });
      // One huge rainbow over everything, between banks of cloud.
      for (const [g, m] of bands(190, 4, 48, { fog: false, emissiveIntensity: .4 })) { const o = new THREE.Mesh(g, m); o.position.set(0, -14, -235); this.group.add(o); }
      for (let i = 0; i < 16; i++) { const n = i / 16 * 6.283, s = 26 + (i * 7 % 5) * 6, o = new THREE.Group(); for (const [x, y, r] of [[0, .4, 1], [1, .1, .75], [-1, .1, .8], [.4, .9, .6]]) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 2), cloud); b.position.set(x, y, 0); o.add(b); } o.scale.setScalar(s); o.position.set(Math.cos(n) * 232, 4, Math.sin(n) * 232); o.rotation.y = Math.PI / 2 - n; this.group.add(o); }
    } else if (id === 'desert') {
      const green = S(0x4f9a4c), arm = (s, y, h) => [cyl(.26, .26, .9, 0, 8).rotateZ(Math.PI / 2).translate(s * .6, y, 0), cyl(.26, .26, h, h / 2, 8).translate(s * 1.02, y - .1, 0)].map(g => [g, green]);
      this.#scatter(130, [[cyl(.4, .46, 4.4, 2.1, 9), green], [new THREE.SphereGeometry(.4, 9, 6).translate(0, 4.3, 0), green], ...arm(-1, 1.7, 1.7), ...arm(1, 2.4, 1.3), [ico(.2, 0, 4.75, 0), S(0xff6fa8)]], { r: .6, seed: 1, max: 1.5, block: [.7, 0, 4.8] });
      this.#scatter(120, [[new THREE.SphereGeometry(.6, 9, 7).scale(1, .85, 1).translate(0, .4, 0), green], [ico(.18, 0, .95, 0), S(0xffffff), [.95, .85, .66, .3]]], { r: .6, seed: 2, max: 1.7 });
      this.#scatter(60, [[stone.clone().scale(1.6, 1.3, 1.5), S(0xc07a48)], [stone.clone().scale(1.1, .9, 1.1).translate(.2, 1.4, 0), S(0xd08e58)]], { r: 1.7, seed: 3, min: .6, max: 1.7 });
      this.#scatter(16, [0, 1, 2, 3].map(i => [new THREE.TorusGeometry(1.5 - i * .16, .13, 5, 12, Math.PI).translate(0, 0, i * .9 - 1.4), S(0xf4ead0)]), { r: 1.3, seed: 4, sink: 0, near: 24 });
      this.#scatter(140, [[new THREE.IcosahedronGeometry(.4, 0).scale(1.2, .7, 1).translate(0, .15, 0), S(0xb8924a)], [cyl(.02, .04, .8, .4, 4).rotateZ(.4), S(0x9a7a3a)], [cyl(.02, .04, .8, .4, 4).rotateZ(-.4), S(0x9a7a3a)]], { solid: false, seed: 5 });
      for (let i = 0; i < 3; i++) { const h = 78 - i * 14, m = new THREE.Mesh(new THREE.ConeGeometry(h * .85, h, 4), S(0xd8a860)); m.position.set(-150 + i * 95, h / 2 - 2, -245 - i * 16); m.rotation.y = .6; this.group.add(m); }
    } else if (id === 'sky') {      const gem = (c, e) => S(c, { emissive: e, emissiveIntensity: .7, roughness: .25 }), g1 = gem(0xb48aff, 0x6a3ae0), g2 = gem(0x8af0ff, 0x2a90d0), shard = (w, h, x, z, tilt) => new THREE.OctahedronGeometry(1).scale(w, h, w).rotateZ(tilt).translate(x, h * .7, z), puff = this.#sway(S(0xffffff));
      this.#scatter(110, [[shard(.6, 2.6, 0, 0, 0), g1], [shard(.4, 1.6, .7, .2, -.35), g2], [shard(.35, 1.3, -.6, .3, .4), g1]], { r: .9, seed: 1, max: 1.7, block: [.9, 0, 4.2] });
      this.#scatter(130, [[cyl(.24, .42, 3.6, 1.7), S(0x6a5a8a)], [ico(1.7, 0, 4.6, 0), puff, [.88, .6, .78, .08]], [ico(1.2, 1.1, 3.9, .4), puff, [.92, .6, .82, .08]]], { r: .55, seed: 2, block: [2.3, 2.7, 6.3] });
      this.#scatter(80, [[stone, S(0x8a84a8)]], { r: 1, seed: 3, min: .5, max: 2 });
      const isle = new THREE.ConeGeometry(1, 1.4, 7).rotateX(Math.PI), top = new THREE.CylinderGeometry(1.02, 1, .25, 7); for (let i = 0; i < 9; i++) { const o = new THREE.Group(), a = i * 2.4, d = 60 + i * 13, s = 6 + (i % 4) * 3; o.add(new THREE.Mesh(isle, S(0x6a6090)), new THREE.Mesh(top, S(0x9a9af0))); o.children[1].position.y = .8; o.scale.setScalar(s); o.position.set(Math.cos(a) * d, 34 + (i % 3) * 13, Math.sin(a) * d); this.group.add(o); }
    } else {
      const basalt = S(0x75646a), hot = S(0xff7a2a, { emissive: 0xff4a08, emissiveIntensity: 1.8 });
      this.#scatter(110, [0, 1, 2, 3].map(i => [cyl(.62, .7, 2.4 + i * 1.3, 1 + i * .6, 6).translate(Math.sin(i * 1.7) * .95, 0, Math.cos(i * 1.7) * .95), basalt]), { r: 1.5, seed: 9, max: 1.6, block: [1.7, 0, 6.1] });
      this.#scatter(100, [[cyl(.16, .46, 4.6, 2, 6), S(0x4a3634)], [cyl(.07, .15, 2.2, 0, 5).rotateZ(.9).translate(.9, 3.6, 0), S(0x4a3634)], [cyl(.06, .13, 1.8, 0, 5).rotateZ(-.8).translate(-.7, 3.0, .2), S(0x4a3634)]], { r: .45, seed: 10 });
      this.#scatter(150, [[new THREE.OctahedronGeometry(.5).scale(.5, 1.6, .5).translate(0, .5, 0), hot], [new THREE.OctahedronGeometry(.4).scale(.5, 1.4, .5).rotateZ(.5).translate(.35, .3, 0), hot]], { r: .4, seed: 11, max: 1.8 });
      this.#scatter(90, [[stone, S(0x40353a)]], { r: 1, seed: 12, min: .5, max: 2 });
      const v = new THREE.Mesh(new THREE.CylinderGeometry(16, 95, 105, 28, 6, true), S(0x33262a)); v.position.set(-120, 32, -235); this.group.add(v);
      const glow = new THREE.Mesh(new THREE.CylinderGeometry(15, 17, 5, 28), hot); glow.position.set(-120, 84, -235); this.group.add(glow);
    }
  }

  /** What grows and stands on the moon. */
  #moonProps(id, S, cyl, ico, stone) {
    const lit = (c, e = c, p = .8, o = {}) => S(c, { emissive: e, emissiveIntensity: p, roughness: .3, ...o }), shard = (w, h, x, z, tilt) => new THREE.OctahedronGeometry(1).scale(w, h, w).rotateZ(tilt).translate(x, h * .7, z), dome = (r, y, sy = .6) => new THREE.SphereGeometry(r, 12, 6, 0, 6.3, 0, 1.6).scale(1, sy, 1).translate(0, y, 0), orb = (r, x, y, z) => new THREE.SphereGeometry(r, 12, 9).translate(x, y, z), loop = (r, w, y, tilt = 1.3) => new THREE.TorusGeometry(r, w, 5, 18).rotateX(tilt).translate(0, y, 0);
    const starAt = (r, y) => [0, 1, 2, 3, 4].map(i => new THREE.ConeGeometry(r * .42, r * 1.1, 4).scale(1, 1, .5).translate(0, r * .72, 0).rotateZ(i * 1.257).translate(0, y, 0)).concat(new THREE.SphereGeometry(r * .5, 8, 6).translate(0, y, 0));
    /** Big shapes all around, behind the edge of the land. */
    const rim = (n, make) => { for (let i = 0; i < n; i++) { const a = i / n * 6.283, o = new THREE.Group(); for (const [g, m, y = 0] of make(i, 50 + (i * 7 % 5) * 13)) { const q = new THREE.Mesh(g, m); q.position.y = y; o.add(q); } o.position.set(Math.cos(a) * 240, 0, Math.sin(a) * 240); o.rotation.y = -a; this.group.add(o); } };
    const mountains = (color, top, n = 14) => { const m = S(color), t = top && S(top); rim(n, (i, h) => [[new THREE.ConeGeometry(38, h, 6), m, h / 2 - 4], ...(t ? [[new THREE.ConeGeometry(17, h * .45, 6), t, h * .785 - 4]] : [])]); };
    const rocks = (color, n = 90, max = 1.9) => this.#scatter(n, [[stone, S(color)]], { r: 1, seed: 90, min: .4, max });
    if (id === 'crater') {
      this.#scatter(80, [[new THREE.ConeGeometry(1.5, 5.4, 6).translate(0, 2.5, 0), S(0x8a8fb4)], [new THREE.ConeGeometry(1, 3.4, 6).translate(1.3, 1.5, .4), S(0xa4a8c8)], [new THREE.ConeGeometry(.8, 2.4, 6).translate(-1.1, 1, -.5), S(0x9a9ec0)]], { r: 1.5, seed: 1, max: 1.6, block: [1.4, 0, 4.4] });
      this.#scatter(150, [[cyl(.05, .08, 1.3, .6, 5), S(0x7a86c8)], [orb(.26, 0, 1.4, 0), lit(0xffe9a0, 0xffc040, .9)], [new THREE.ConeGeometry(.4, .5, 7, 1, true).translate(0, 1.6, 0), S(0xb8c4ff, { side: THREE.DoubleSide })]], { solid: false, seed: 2, near: 5, max: 1.6 });
      this.#scatter(30, starAt(.8, 3).map(g => [g, lit(0xffe27a, 0xffa51f, .7)]).concat([[cyl(.12, .2, 2.8, 1.3, 6), S(0xd8dcf0)]]), { r: .4, seed: 3, max: 1.4, near: 14 }); rocks(0xa8acc8, 130, 2.3); mountains(0x7a80aa, 0xe4e8f8);
    } else if (id === 'crystal') {
      const g1 = lit(0x8fe8ff, 0x2090d8, .7, { roughness: .1 }), g2 = lit(0xe8a8ff, 0xa040e0, .6, { roughness: .1 }), g3 = lit(0xa8b0ff, 0x4048e0, .7, { roughness: .1 });
      for (const [seed, a, b] of [[1, g1, g2], [2, g2, g3], [3, g3, g1]]) this.#scatter(60, [[shard(.95, 4.2, 0, 0, .05), a], [shard(.6, 2.7, 1.1, .2, -.32), b], [shard(.5, 2.1, -.9, .4, .4), a], [shard(.4, 1.5, .1, -.9, .1), b]], { r: 1.2, seed, max: 1.8, block: [1.4, 0, 7] });
      this.#scatter(22, [[new THREE.TorusGeometry(3, .55, 5, 11, Math.PI), g3]], { solid: false, seed: 4, max: 1.8, sink: .3, near: 24 }); this.#scatter(180, [[shard(.16, .6, 0, 0, 0), g1], [shard(.12, .4, .22, .1, -.5), g2]], { solid: false, seed: 5, near: 5, max: 1.8 }); rocks(0x5a4f98); rim(20, (i, h) => [[new THREE.OctahedronGeometry(1).scale(20, h * .9, 20), [g1, g2, g3][i % 3], h * .35]]);
    } else if (id === 'cheese') {
      const c = S(0xffcf4a), rind = S(0xe88a2a), hole = S(0xc47f18), wedge = new THREE.CylinderGeometry(2.6, 2.6, 1.7, 9, 1, false, 0, 1.05).translate(0, .8, -1);
      this.#scatter(90, [[wedge, c], [new THREE.CylinderGeometry(2.68, 2.68, 1.76, 9, 1, true, 0, 1.05).translate(0, .8, -1), rind], [orb(.34, .5, 1.62, .2).scale(1, 1, 1), hole], [orb(.24, 1.1, 1.62, .1), hole], [orb(.3, .1, .9, .1), hole]], { r: 1.3, seed: 1, max: 1.7 });
      this.#scatter(60, [[cyl(1.7, 1.7, 1.1, .5, 16), rind], [cyl(1.5, 1.5, 1.14, .52, 16), c], [cyl(1.4, 1.4, 1, 1.5, 16).translate(.2, 0, .1), rind], [cyl(1.2, 1.2, 1.04, 1.52, 16).translate(.2, 0, .1), c], [orb(.3, .5, 2, .4), hole], [orb(.2, -.3, 2, -.3), hole]], { r: 1.7, seed: 2, max: 1.5, block: [1.5, 0, 2.2] });
      this.#scatter(70, [[cyl(.28, .42, 2.6, 1.2, 8), S(0xfff0cc)], [dome(1.7, 2.3), S(0xffffff), [.09, .85, .6, .06]], [orb(.24, .7, 2.95, .8), hole], [orb(.3, -.8, 2.9, .3), hole], [orb(.2, .1, 3.2, -.4), hole]], { r: .6, seed: 3, max: 1.8, block: [1.7, 2, 3.4] });
      this.#scatter(170, [[new THREE.BoxGeometry(.4, .3, .35).translate(0, .12, 0), c]], { solid: false, seed: 4, near: 4 }); rocks(0xd89a3a, 60); const h1 = S(0xe8b040), h2 = S(0xd89428); rim(13, (i, h) => [[new THREE.SphereGeometry(1, 10, 8).scale(40, h, 40), i % 2 ? h1 : h2], [new THREE.SphereGeometry(10, 8, 6).translate(-30, h * .55, 6), hole]]);
    } else if (id === 'peaks') {
      const snow = S(0xffffff, { emissive: 0x9fb8ff, emissiveIntensity: .14 }), silver = S(0x8fa4d8, { roughness: .4, metalness: .3 });
      this.#scatter(170, [[cyl(.18, .32, 2.2, .9), S(0x4a5488)], ...[0, 1, 2].flatMap(i => [[new THREE.ConeGeometry(1.8 - i * .45, 2.2, 8).translate(0, 2.4 + i * 1.3, 0), silver], [new THREE.ConeGeometry(1.45 - i * .4, 1.3, 8).translate(0, 2.98 + i * 1.3, 0), snow]]), ...starAt(.3, 6.2).map(g => [g, lit(0xffe9a0, 0xffb52e, .9)])], { r: .5, seed: 1, max: 1.7, block: [1.8, 1.3, 6.2] });
      this.#scatter(50, [[new THREE.ConeGeometry(2, 6.5, 5).translate(0, 2.8, 0), S(0x7a8cc0)], [new THREE.ConeGeometry(.95, 2.9, 5).translate(0, 4.75, 0), snow]], { r: 1.8, seed: 2, max: 1.7, near: 20, block: [1.8, 0, 6] }); this.#scatter(110, [[dome(1.4, 0, .5), snow]], { solid: false, seed: 3, max: 2.2, near: 6 });
      this.#scatter(26, [[cyl(.6, .75, .5, 1.6, 9), S(0x6a5a50)], [loop(.72, .16, 1.85, 1.571), S(0x8a7460)], [orb(.3, .15, 1.95, 0), lit(0xd8e4ff, 0x7a9aff, .5)], [cyl(.16, .24, 1.5, .7, 6), S(0x5a4a44)]], { r: .7, seed: 4, near: 12, max: 1.5 }); rocks(0x8a98c4); mountains(0x5f74b4, 0xffffff, 18);
    } else if (id === 'stardust') {
      const glow = lit(0xffb8ec, 0xe050b8, .5), blue = lit(0x9ab8ff, 0x3a5af0, .6);
      this.#scatter(110, [[cyl(.18, .34, 3.4, 1.6, 7), S(0xe0d0f4)], [dome(1.9, 3.1), S(0xffffff, { emissive: 0x7a3ac0, emissiveIntensity: .35 }), [.8, .7, .66, .16]], [dome(1.1, 1.9).translate(1, 0, .4), glow], [orb(.2, .8, 3.9, .9), S(0xfff2c0)], [orb(.26, -.8, 3.95, .4), S(0xfff2c0)]], { r: .5, seed: 1, max: 1.8, block: [2, 2.8, 4.4] });
      const branch = []; for (let i = 0; i < 6; i++) { const a = i * 2.4; branch.push([cyl(.1, .18, 1.9, .9, 5).rotateZ(Math.sin(a) * .75).rotateX(Math.cos(a) * .75), blue], [orb(.24, -Math.sin(a) * 1.3, 1.4, Math.cos(a) * 1.3), glow]); } this.#scatter(110, branch, { r: .7, seed: 2, max: 1.7 });
      this.#scatter(60, starAt(.6, .5).map(g => [g.rotateX(-.9), lit(0xffe27a, 0xffa51f, .6)]), { solid: false, seed: 3, near: 6, max: 1.8 }); this.#scatter(120, [[orb(.16, 0, 2.6, 0), lit(0xffffff, 0xffd0ff, 1)], [orb(.1, .7, 1.7, .3), lit(0xffe27a, 0xffc040, 1)]], { solid: false, seed: 4 }); rocks(0x8a6ab0); mountains(0x5a3f98, 0xe0a8f0);
    } else if (id === 'ring') {
      const stem = S(0x2f9a70), petals = n => Array.from({ length: n }, (_, i) => [new THREE.SphereGeometry(.85, 8, 5).scale(.55, .16, 1).translate(0, 0, .95).rotateX(-.35).rotateY(i / n * 6.283).translate(0, 4.2, 0), S(0xffffff, { emissive: 0xc03a80, emissiveIntensity: .12 }), [.92, .8, .7, .3]]);
      this.#scatter(110, [[cyl(.13, .22, 4.2, 2, 6), stem], ...petals(6), [orb(.5, 0, 4.35, 0), lit(0xffe27a, 0xffa51f, .5)], [orb(.6, .5, 1.5, 0).scale(1, 1, 1), S(0x5fd08a)]], { r: .45, seed: 1, max: 1.6, block: [1.8, 3.6, 4.9] });
      this.#scatter(80, [[cyl(.12, .3, 2.6, 1.2, 6), S(0x7a5a9a)], [orb(1, 0, 3.2, 0), S(0xffffff), [.6, .7, .66, .8]], [loop(1.6, .13, 3.2), lit(0xffe9b0, 0xffb040, .45)], [loop(1.95, .07, 3.2), lit(0xffb0dc, 0xe050a0, .45)]], { r: .5, seed: 2, max: 1.6, block: [1.9, 2.4, 4.2] });
      this.#scatter(24, [[new THREE.TorusGeometry(3.2, .28, 6, 16, Math.PI), stem], ...[.5, 1.1, 1.57, 2.05, 2.65].map((a, i) => [orb(.42, Math.cos(a) * 3.2, Math.sin(a) * 3.2, 0), S(i % 2 ? 0xffd24a : 0xff7ab8)])], { solid: false, seed: 3, near: 18, max: 1.6, sink: .1 });
      this.#scatter(320, [[cyl(.03, .03, .6, .3, 4), stem], [new THREE.OctahedronGeometry(.18).scale(1, .5, 1).translate(0, .64, 0), S(0xffffff), [.9, .9, .72, .5]]], { solid: false, seed: 4, near: 4 }); rocks(0x7a6a98, 60); const hill = [S(0x2f7a6a), S(0x3f8a74)]; rim(13, (i, h) => [[new THREE.SphereGeometry(1, 9, 7).scale(38, h * .8, 38), hill[i % 2]], ...(i % 3 ? [] : [[loop(56, 2.4, h * .75, 1.4), lit(0xffc8e0, 0xe06aa8, .4)]])]);
    } else if (id === 'bubble') {
      const film = S(0xd0f8ff, { transparent: true, opacity: .4, roughness: .05, emissive: 0x3ab0e0, emissiveIntensity: .35, flatShading: false, depthWrite: false });
      this.#scatter(110, [[orb(1, 0, 1.5, 0), film], [orb(.5, 1.2, 2.7, .3), film], [orb(.35, -.9, 3.1, -.2), film]], { solid: false, seed: 1, near: 8, max: 1.7 });
      this.#scatter(110, [[0, 0, 3.2], [.8, .3, 2.1], [-.6, .6, 2.6], [.1, -.8, 1.6]].map(([x, z, h]) => [new THREE.CylinderGeometry(.5, .32, h, 9, 1, true).translate(x, h / 2, z), S(0xffffff, { side: THREE.DoubleSide }), [.02, .85, .68, .22]]), { r: 1, seed: 2, max: 1.8 });
      this.#scatter(70, [[dome(1.3, 0, .8), S(0xffffff), [.95, .7, .8, .2]], ...[-2, -1, 0, 1, 2].map(i => [new THREE.TorusGeometry(1.32, .07, 4, 12, Math.PI).rotateY(i * .5).scale(1, .8, 1), S(0xffffff)]), [orb(.28, 0, .3, 1.35), lit(0xffffff, 0xffd8f0, .4)]], { r: 1.2, seed: 3, max: 1.8 });
      const leaf = this.#sway(S(0xffffff, { side: THREE.DoubleSide }), .1); this.#scatter(100, [[new THREE.BoxGeometry(.5, 6, .08, 1, 8).translate(0, 2.9, 0), leaf, [.45, .6, .42, .08]], [new THREE.BoxGeometry(.42, 4.4, .08, 1, 7).rotateY(1.2).translate(.5, 2.1, .3), leaf, [.42, .6, .5, .08]]], { r: .4, seed: 4, max: 1.5 }); rocks(0x9a88b0, 70); mountains(0x3f7aa8, 0xc8f8f0);
    } else if (id === 'mirror') {
      const glass = S(0xe8f8ff, { roughness: .02, metalness: .7, emissive: 0x7ab0e8, emissiveIntensity: .35, flatShading: false }), reed = this.#sway(S(0x4fa0a0));
      this.#scatter(90, [[orb(1.2, 0, 1.4, 0), glass], [cyl(.9, 1.1, .4, .15, 10), S(0x7a80b8)]], { r: 1.2, seed: 1, max: 1.7 });
      this.#scatter(80, [[new THREE.BoxGeometry(2, 4.4, .25).translate(0, 2.6, 0), glass], [new THREE.BoxGeometry(2.4, .3, .4).translate(0, 4.9, 0), S(0xffd88a, { metalness: .3 })], [new THREE.BoxGeometry(2.4, .5, .5).translate(0, .3, 0), S(0xffd88a, { metalness: .3 })], [new THREE.BoxGeometry(.22, 4.6, .36).translate(-1.1, 2.6, 0), S(0xffd88a, { metalness: .3 })], [new THREE.BoxGeometry(.22, 4.6, .36).translate(1.1, 2.6, 0), S(0xffd88a, { metalness: .3 })]], { r: 1.1, seed: 2, max: 1.4, near: 14, block: [1.3, 0, 5.2] });
      this.#scatter(170, [[cyl(.05, .07, 2.8, 1.4, 4), reed], [cyl(.15, .15, .8, 2.8, 6), S(0xd8a0c8)], [cyl(.04, .06, 2.1, 1, 4).translate(.35, 0, .2), reed], [cyl(.13, .13, .6, 2.1, 6).translate(.35, 0, .2), S(0xd8a0c8)]], { solid: false, seed: 3, near: 6, max: 1.5 });
      this.#scatter(70, [[cyl(.05, .07, .9, .4, 4), reed], ...[0, 1, 2, 3, 4, 5].map(i => [new THREE.SphereGeometry(.42, 7, 4).scale(.5, .2, 1).translate(0, 0, .42).rotateX(-.6).rotateY(i * 1.047).translate(0, .9, 0), S(0xffffff), [.93, .8, .84, .1]]), [orb(.16, 0, 1.05, 0), lit(0xffe27a, 0xffb52e, .7)]], { solid: false, seed: 4, max: 1.8 }); rocks(0x7a88b0, 60); mountains(0x5a74b0, 0xffe0f0);
    } else if (id === 'darkside') {
      const spire = S(0x352a5c, { roughness: .4 }), vio = lit(0xb87aff, 0x8a2aff, 1.1), cyan = lit(0x7af0ff, 0x1ab8f0, 1);
      this.#scatter(130, [[new THREE.ConeGeometry(1, 6.4, 5).rotateZ(.08).translate(0, 3, 0), spire], [new THREE.ConeGeometry(.7, 4.2, 5).rotateZ(-.25).translate(1.1, 1.9, .3), spire], [shard(.3, 1.1, -.9, .6, .3), vio]], { r: 1.1, seed: 1, max: 1.7, block: [1.2, 0, 6] });
      this.#scatter(130, [[cyl(.1, .18, 1.6, .75, 6), S(0x8a7ac0)], [dome(.85, 1.4), vio], [cyl(.07, .12, 1, .5, 5).translate(.7, 0, .3), S(0x8a7ac0)], [dome(.5, .9).translate(.7, 0, .3), cyan]], { r: .4, seed: 2, max: 1.9 });
      this.#scatter(150, [[shard(.16, .6, 0, 0, .1), cyan], [shard(.12, .4, .24, .1, -.5), vio]], { solid: false, seed: 3, near: 5, max: 1.8 }); this.#scatter(24, [[new THREE.TorusGeometry(2.8, .5, 5, 10, Math.PI * 1.25).rotateZ(-.4), spire]], { solid: false, seed: 4, near: 24, max: 1.8, sink: .3 }); rocks(0x453a70, 100, 2.1); mountains(0x2a2050, 0x5a3aa0, 18);
    } else if (id === 'meteor') {
      const crust = S(0x46343e), hot = lit(0xff9a3a, 0xff4a08, 1.4);
      this.#scatter(110, [[ico(1.7, 0, 1.1, 0), crust], [ico(1.52, .3, 1.35, .3, 0), hot], [ico(.7, 1.9, .3, .5), crust], [ico(.4, -1.7, .2, .9, 0), hot]], { r: 1.7, seed: 1, max: 1.7, block: [1.6, 0, 2.8] });
      this.#scatter(70, [[cyl(.5, 1.2, 4.6, 2.1, 6), S(0x5f4650)], [cyl(.52, .62, .4, 4.4, 6), hot], [cyl(.3, .7, 2.6, 1.2, 6).translate(1.3, 0, .3), S(0x6a5058)]], { r: 1.1, seed: 2, max: 1.6, block: [1.2, 0, 4.8] });
      this.#scatter(170, [[shard(.2, .7, 0, 0, .1), hot], [shard(.14, .5, .3, .1, -.4), lit(0xffe27a, 0xffa51f, 1)]], { r: .3, seed: 3, max: 1.7, near: 6 }); rocks(0x5a4650, 110, 2.2); mountains(0x4a2c38, 0xff8a3a, 16);
      // Falling stars that hang in the sky with their tails.
      for (let i = 0; i < 9; i++) { const a = i * 2.4, o = new THREE.Group(), tail = new THREE.Mesh(new THREE.ConeGeometry(2.6, 26, 8, 1, true), new THREE.MeshBasicMaterial({ color: 0xff9a4a, transparent: true, opacity: .45, depthWrite: false, fog: false, side: THREE.DoubleSide })); tail.position.y = 14; o.add(new THREE.Mesh(new THREE.IcosahedronGeometry(3, 1), hot), tail); o.position.set(Math.cos(a) * (120 + i * 9), 62 + (i % 4) * 16, Math.sin(a) * (120 + i * 9)); o.rotation.z = -.9; o.rotation.y = .4; this.group.add(o); }
    } else {
      const gold = lit(0xffe27a, 0xffa51f, .8), cloud = S(0x9ab0ff, { emissive: 0x4a6aff, emissiveIntensity: .3 });
      this.#scatter(100, [[cyl(.12, .2, 4, 1.9, 6), S(0xd8e0ff)], ...starAt(.95, 4.7).map(g => [g, gold]), [loop(.4, .08, 3.6, 1.571), S(0x7a8cf0)]], { r: .4, seed: 1, max: 1.6, block: [1, 3.6, 5.8] });
      this.#scatter(120, [[ico(1.1, 0, .45, 0), cloud], [ico(.85, 1.05, .3, .2), cloud], [ico(.8, -1, .28, -.1), cloud], [ico(.7, .2, .3, .85), cloud]], { solid: false, seed: 2, max: 2.2, near: 8 });
      this.#scatter(70, [[orb(1, 0, 2.6, 0), S(0xffffff, { emissive: 0x3a4ac0, emissiveIntensity: .25 }), [.6, .75, .7, .9]], [loop(1.6, .12, 2.6), lit(0xffe9b0, 0xffb040, .5)], [cyl(.1, .24, 1.8, .8, 6), S(0x6a7ae0)]], { r: .5, seed: 3, max: 1.8, block: [1.7, 1.6, 3.7] });
      this.#scatter(140, [[orb(.15, 0, 3, 0), gold], [orb(.1, .8, 2, .4), lit(0xbfe8ff, 0x5ac8ff, 1)], [orb(.09, -.6, 3.8, -.5), gold]], { solid: false, seed: 4 }); rocks(0x5a6ad8, 50);
      rim(16, (i, h) => [[new THREE.IcosahedronGeometry(1, 2).scale(34, h * .5, 34), cloud], [new THREE.IcosahedronGeometry(22, 2).translate(0, h * .3, 26), cloud], ...(i % 2 ? [] : starAt(9, 0).map(g => [g.rotateY(Math.PI / 2), gold, h * .5 + 26]))]);
    }
  }

  /** The line itself: a pale stripe across the whole land, with striped posts beside it. */
  #equator() {
    const n = 316, v = [], ix = []; for (let i = 0; i <= n; i++) { const x = i - n / 2; for (const z of [-.45, .45]) v.push(x, this.height(x, z) + .1, z); if (i < n) { const k = i * 2; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: this.theme.line, emissive: 0xffc860, emissiveIntensity: .35, roughness: .8, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 })); m.receiveShadow = true; this.group.add(m);
    const red = new THREE.MeshStandardMaterial({ color: 0xe8483a, flatShading: true }), white = new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true }), piece = new THREE.CylinderGeometry(.16, .16, .5, 7);
    for (let x = -144; x <= 144; x += 18) for (const z of [-1.6, 1.6]) { const y = this.height(x, z); if (y < this.liquid) continue; for (let i = 0; i < 4; i++) { const p = new THREE.Mesh(piece, i % 2 ? white : red); p.position.set(x, y + .2 + i * .5, z); p.castShadow = true; this.group.add(p); } }
  }

  /** Dragon Sky: the three worlds, each with the flag its heroes planted. They follow the camera and slowly turn around it. */
  #worldsBelow() {
    this.worlds = new THREE.Group(); this.globes = [0, 1, 2].map(i => { const b = globe(i, true, .085), a = i * 2.094 + 2.2; b.root.position.set(Math.cos(a) * 205, -98, Math.sin(a) * 205); b.root.scale.setScalar(78); this.worlds.add(b.root); return b; }); this.group.add(this.worlds);
  }

  #sway(m, amount = .05, upright = false) {
    // Blades are lit from above on both faces, so none of them turn black.
    m.onBeforeCompile = s => { s.uniforms.uT = this.time; if (upright) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);'); s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\nfloat ph=instanceMatrix[3].x*.3+instanceMatrix[3].z*.2;transformed.x+=sin(uT*1.4+ph+position.y*.35)*position.y*${amount.toFixed(3)};transformed.z+=cos(uT*1.1+ph)*position.y*${(amount * .6).toFixed(3)};`); };
    m.customProgramCacheKey = () => 'sway' + amount + upright; return m;
  }

  // Ground cover that follows the player, so the whole map looks dense without drawing it all.
  #carpet(T, count) {
    const g = new THREE.BufferGeometry(), v = [], c = [], a = new THREE.Color(T.blade), b = new THREE.Color(T.tip), n = [];
    for (let i = 0; i < 4; i++) { const r = i * 1.9, x = Math.cos(r) * .16, z = Math.sin(r) * .16, w = .055, h = .62 + (i % 3) * .18, dx = Math.cos(r + 1.5) * w, dz = Math.sin(r + 1.5) * w; v.push(x - dx, 0, z - dz, x + dx, 0, z + dz, x + Math.cos(r) * .22, h, z + Math.sin(r) * .22); for (const k of [a, a, b]) c.push(k.r * (k === a ? .7 : 1), k.g * (k === a ? .7 : 1), k.b * (k === a ? .7 : 1)); for (let k = 0; k < 3; k++) n.push(0, 1, 0); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
    const m = this.#sway(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .8 }), .22, true);
    this.grass = new THREE.InstancedMesh(g, m, count); this.grass.frustumCulled = false; this.grass.receiveShadow = true; this.span = 84;
    const rnd = random(5); this.blades = new Float32Array(count * 4); for (let i = 0; i < count; i++) this.blades.set([rnd() * this.span, rnd() * this.span, rnd() * 6.3, .7 + rnd() * .8], i * 4);
    this.group.add(this.grass); this.carpetAt = null;
  }
  #layCarpet(x, z) {
    if (this.carpetAt && Math.hypot(x - this.carpetAt[0], z - this.carpetAt[1]) < 5) return;
    const old = this.carpetAt; this.carpetAt = [x, z]; const S = this.span, o = new THREE.Object3D(), wrap = (b, c) => b + Math.floor((c - b) / S + .5) * S;
    for (let i = 0; i < this.grass.count; i++) {
      const bx = this.blades[i * 4], bz = this.blades[i * 4 + 1], X = wrap(bx, x), Z = wrap(bz, z);
      if (old && X === wrap(bx, old[0]) && Z === wrap(bz, old[1])) continue;
      const y = this.height(X, Z), ok = (this.liquid == null || y > this.liquid + .8) && (this.theme.floor == null || y > this.theme.floor + .3) && noise(X * .09, Z * .09, 21) > (['grass', 'jungle', 'clover', 'primal', 'rainbow', 'canopy', 'ring'].includes(this.id) ? .22 : ['crater', 'cheese', 'darkside', 'meteor', 'crystal'].includes(this.id) ? .62 : this.id === 'desert' ? .72 : .5) && !ARENAS.some(([ax, az]) => Math.hypot(X - ax, Z - az) < ARENA_R - 3);
      o.position.set(X, y - .04, Z); o.rotation.y = this.blades[i * 4 + 2]; o.scale.setScalar(ok ? this.blades[i * 4 + 3] : 0); o.updateMatrix(); this.grass.setMatrixAt(i, o.matrix);
    }
    this.grass.instanceMatrix.needsUpdate = true;
  }

  #glowMaterial(color, power) { return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: this.time, c: { value: new THREE.Color(color) }, p: { value: power } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 c;uniform float p,t;varying vec2 u;void main(){float a=pow(1.-u.y,1.6)*(.75+.25*sin(u.y*30.-t*5.));gl_FragColor=vec4(c*p*a,a);}' }); }
  #rays() { this.rays = new THREE.Group(); const m = this.#glowMaterial(0x8fefff, .13); for (let i = 0; i < 9; i++) { const r = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 4.5, 46, 12, 1, true), m); r.rotation.x = Math.PI; r.position.set(Math.sin(i * 2.4) * (8 + i * 4), 20, Math.cos(i * 2.4) * (8 + i * 4)); r.rotation.z = .25; this.rays.add(r); } this.group.add(this.rays); }

  update(dt, focus, camera) {
    this.time.value += dt; if (!this.clouds) this.#layCarpet(focus.x, focus.z); this.flag?.wave(this.time.value);
    if (this.clouds) {
      // For the last dragon the clouds part, the crystals sink away and the worlds swing past below.
      const o = this.open.value += Math.sign(this.over - this.open.value) * Math.min(Math.abs(this.over - this.open.value), dt * .5); [this.colliders, this.blockers] = this.over ? [[], []] : this.solid;
      for (const s of this.scenery) if (s.isInstancedMesh) { s.position.y = -o * 16; s.visible = o < .98; }
      this.worlds.position.set(camera.position.x - focus.x * .2, camera.position.y, camera.position.z - focus.z * .2); this.worlds.rotation.y += dt * (.012 + o * .1); this.worlds.scale.setScalar(1 + o * .12); for (const b of this.globes) b.tick(this.time.value, dt);
    }
    this.sky.position.copy(camera.position); if (this.home) { this.home.root.position.copy(camera.position).add(this.homeAt ??= new THREE.Vector3(-190, 128, -210)); this.home.tick(this.time.value, dt); } if (this.rays) this.rays.position.set(focus.x, 0, focus.z);
    const s = Math.round(focus.x), q = Math.round(focus.z); this.sun.target.position.set(s, focus.y, q); this.sun.position.copy(this.sunDir).multiplyScalar(60).add(this.sun.target.position);
  }
  // Parts of trees and columns right in front of the camera dissolve, so they never fill the screen.
  #fadeNear(m) {
    if (m.userData.fades) return; m.userData.fades = true; const before = m.onBeforeCompile, key = m.customProgramCacheKey();
    m.onBeforeCompile = (s, r) => { before.call(m, s, r); s.uniforms.uPeek = this.peek; s.fragmentShader = ('uniform float uPeek;\n' + s.fragmentShader).replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif(length(vViewPosition)<uPeek+.8*fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584)))))discard;'); };
    m.customProgramCacheKey = () => key + 'fade';
  }
  /** How far the camera can sit from `from` along `dir` before a tree or rock column hides the view. */
  clear(from, dir, dist) {
    const near = this.blockers.filter(b => Math.hypot(b.x - from.x, b.z - from.z) < dist + b.r);
    for (let d = 2.5; d < dist; d += .3) { const x = from.x + dir.x * d, y = from.y + dir.y * d, z = from.z + dir.z * d; if (near.some(b => y > b.lo && y < b.hi && Math.hypot(x - b.x, z - b.z) < b.r)) return Math.max(6, d - .3); }
    return dist;
  }
  dispose() { this.group.traverse(o => { o.geometry?.dispose(); if (o.isInstancedMesh) o.dispose(); if (o.material) o.material.dispose(); }); this.grain.dispose(); this.sun.shadow.map?.dispose(); this.group.removeFromParent(); }
}
