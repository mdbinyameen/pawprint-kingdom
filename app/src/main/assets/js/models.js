// Original blocky characters built from code. Every model faces +z and stands on y = 0.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const geo = new Map(), mats = new Map();
const cached = (map, key, make) => { if (!map.has(key)) map.set(key, make()); return map.get(key); };
export const mat = (color, o = {}) => cached(mats, JSON.stringify([color, o]), () =>
  new THREE.MeshStandardMaterial({ color, roughness: o.rough ?? .62, metalness: o.metal ?? 0, emissive: o.glow ?? 0, emissiveIntensity: o.power ?? 1, transparent: o.alpha != null, opacity: o.alpha ?? 1, side: o.double ? THREE.DoubleSide : THREE.FrontSide }));

function add(parent, g, m, x, y, z) {
  const mesh = new THREE.Mesh(g, typeof m === 'object' ? m : mat(m));
  mesh.position.set(x, y, z); mesh.castShadow = true; mesh.receiveShadow = true;
  parent.add(mesh); return mesh;
}
export const box = (p, w, h, d, m, x = 0, y = 0, z = 0) => add(p, cached(geo, `b${w},${h},${d}`, () => new RoundedBoxGeometry(w, h, d, 3, Math.min(w, h, d) * .24)), m, x, y, z);
export const ball = (p, r, m, x = 0, y = 0, z = 0) => add(p, cached(geo, `s${r}`, () => new THREE.SphereGeometry(r, 20, 14)), m, x, y, z);
export const rock = (p, r, m, x = 0, y = 0, z = 0, d = 1) => add(p, cached(geo, `r${r},${d}`, () => new THREE.IcosahedronGeometry(r, d)), m, x, y, z);
export const cone = (p, r, h, m, x = 0, y = 0, z = 0, n = 10) => add(p, cached(geo, `c${r},${h},${n}`, () => new THREE.ConeGeometry(r, h, n)), m, x, y, z);
export const pivot = (p, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };

export function eyes(p, x, y, z, r = .11, look = 0x18222a) {
  for (const s of [-1, 1]) {
    const e = ball(p, r, mat(look, { rough: .15 }), s * x, y, z); e.scale.set(1, 1.3, .5);
    ball(p, r * .36, mat(0xffffff, { glow: 0xffffff, power: .7 }), s * x + r * .3, y + r * .5, z + r * .45);
  }
}

const FORMS = {
  grass: { fur: 0x4fae45, belly: 0xd9efb0, dark: 0x2c7a37, trim: 0x8ed84f },
  water: { fur: 0x2f8fd8, belly: 0xcff1ff, dark: 0x1c5fa6, trim: 0x66e0ee },
  fire: { fur: 0xe8562a, belly: 0xffe0a3, dark: 0x8f2a1c, trim: 0xffb02e },
  clover: { fur: 0xc9a27a, belly: 0xfff4e2, dark: 0x8a6446, trim: 0x5fc24a },
  frozen: { fur: 0x2f3f66, belly: 0xffffff, dark: 0x1c2744, trim: 0x8fe4ff },
  icy: { fur: 0x3f5fa8, belly: 0xf0fbff, dark: 0x263c78, trim: 0xc6b4ff },
  desert: { fur: 0xe6b873, belly: 0xfff3da, dark: 0xa8703a, trim: 0x2fb0a8 },
  equator: { fur: 0xe2894a, belly: 0xffeccb, dark: 0x8a4424, trim: 0xffd23e },
  pink: { fur: 0xf58fb8, belly: 0xffe3ee, dark: 0xd95f93, trim: 0xffc1d9 },
};

/** The moon heroes, which mooners.js adds here. */
export const special = {};
/** Upright hero or companion. form: grass | water | fire | pink. light makes the pink one paler. */
export function hero(animal, form, light = 0) {
  if (special[animal]) return special[animal](form);
  const c = { ...FORMS[form] };
  if (light) for (const k of ['fur', 'dark', 'trim']) c[k] = new THREE.Color(c[k]).lerp(new THREE.Color(0xffffff), light).getHex();
  const el = animal === 'elephant'; if (el && form !== 'pink') c.fur = new THREE.Color(c.fur).lerp(new THREE.Color(0x8d98a5), .45).getHex();
  const tall = animal === 'giraffe'; if (tall && form !== 'pink') c.fur = new THREE.Color(c.fur).lerp(new THREE.Color(0xf0c060), .4).getHex();
  if (form === 'pink') for (const k in c) c[k] = mat(c[k], { glow: 0xff5c93, power: .22 });
  const bird = animal === 'penguin', root = new THREE.Group(), body = pivot(root, 0, .78, 0); let trunk = null;
  box(body, .92, .98, .6, c.fur, 0, .5, 0);
  box(body, .6, .7, .1, c.belly, 0, .46, .29);
  // The giraffe's neck, mane and head hang on a joint at its shoulders, so the whole neck can swing.
  const hinge = tall ? pivot(body, 0, .95, .05) : null, up = tall ? pivot(hinge, 0, -.95, -.05) : body;
  const head = pivot(up, 0, tall ? 2.2 : 1.02, tall ? .1 : 0);
  if (tall) {
    head.scale.setScalar(.74); box(up, .46, 1.45, .46, c.fur, 0, 1.6, .05);
    for (const [x, y, z, s] of [[.22, 1.3, .1, .2], [-.22, 1.62, 0, .24], [.22, 1.95, .02, .2], [.1, 1.5, .27, .18], [-.1, 1.98, .27, .16], [.46, .75, .05, .28], [-.46, .4, -.08, .3], [.46, .25, -.1, .22], [.2, .5, -.3, .3], [-.24, .8, -.3, .24]]) box(y > 1.2 ? up : body, s, s, s * .4, c.dark, x, y, z).rotation.y = Math.abs(x) > .2 && Math.abs(z) < .2 ? Math.PI / 2 : 0;
  }
  box(head, 1.22, 1.02, 1.0, c.fur, 0, .5, .04);
  if (el) { trunk = pivot(head, 0, .42, .55); let p = trunk; for (let i = 0; i < 5; i++) { box(p, .36 - i * .035, .3, .34 - i * .035, i === 4 ? c.belly : c.fur, 0, -.1, .06); p = pivot(p, 0, -.22, .07); p.rotation.x = -.16; } }
  else if (bird) { box(head, .96, .66, .12, c.belly, 0, .5, .5); const beak = cone(head, .2, .46, form === 'pink' ? c.dark : 0xffa62e, 0, .36, .74, 4); beak.rotation.x = Math.PI / 2; beak.scale.x = 1.35; }
  else { box(head, .62, .4, .3, c.belly, 0, .28, .56); box(head, .2, .13, .1, 0x3a2530, 0, .42, .73); }
  eyes(head, .31, .6, .54, .125);
  for (const s of [-1, 1]) {
    if (el) { const ear = box(head, .82, .95, .14, c.fur, s * .92, .55, -.08), inner = box(head, .58, .7, .06, c.belly, s * .92, .53, .02); ear.rotation.y = inner.rotation.y = -s * .3; const tusk = cone(head, .09, .5, 0xfff6df, s * .34, .1, .72, 8); tusk.rotation.x = 1.9; }
    else if (tall) { const ear = box(head, .5, .26, .12, c.fur, s * .82, .78, -.05); ear.rotation.z = -s * .35; box(head, .1, .42, .1, c.fur, s * .26, 1.18, -.05); ball(head, .13, c.dark, s * .26, 1.42, -.05); }
    else if (animal === 'rabbit') { const ear = pivot(head, s * .3, 1, -.05); ear.rotation.z = -s * .16; box(ear, .28, 1.15, .18, c.fur, 0, .5, 0); box(ear, .15, .85, .06, form === 'pink' ? c.belly : 0xffb8c8, 0, .5, .09); box(head, .13, .2, .06, 0xffffff, s * .075, .1, .7); }
    else if (animal === 'fox') { const ear = cone(head, .4, 1.05, c.dark, s * .52, 1.35, 0, 4); ear.rotation.set(0, Math.PI / 4, -s * .3, 'ZYX'); ear.scale.z = .6; const inner = cone(head, .26, .75, c.belly, s * .52, 1.3, .13, 4); inner.rotation.set(0, Math.PI / 4, -s * .3, 'ZYX'); inner.scale.z = .5; }
    else if (bird) { if (form !== 'pink') ball(head, .11, 0xffb0b8, s * .42, .36, .52).scale.z = .4; }
    else if (animal === 'dog') { const ear = box(head, .24, .72, .4, c.dark, s * .69, .56, 0); ear.rotation.z = s * .2; }
    else {
      const ear = cone(head, .27, .52, c.dark, s * .38, 1.2, 0, 4); ear.rotation.y = Math.PI / 4;
      const inner = cone(head, .16, .34, c.belly, s * .38, 1.15, .1, 4); inner.rotation.y = Math.PI / 4;
      for (const k of [0, 1]) { const w = box(head, .36, .025, .025, 0xffffff, s * .55, .32 - k * .1, .62); w.rotation.z = s * (k ? -.12 : .12); }
    }
  }
  const limb = (x, y, w, h) => { const p = pivot(body, x, y, 0); box(p, w, h, w * 1.1, c.fur, 0, -h / 2 + .06, 0); box(p, w * 1.12, .24, w * 1.3, c.dark, 0, -h + .08, .04); return p; };
  const wing = x => { const p = pivot(body, x, .92, 0); box(p, .16, .92, .46, c.fur, 0, -.38, 0); return p; }, foot = x => { const p = pivot(body, x, .06, 0); box(p, .34, .6, .34, c.fur, 0, -.24, 0); box(p, .42, .18, .62, form === 'pink' ? c.dark : 0xffa62e, 0, -.7, .1); return p; };
  const armL = bird ? wing(-.56) : limb(-.63, .9, .32, .84), armR = bird ? wing(.56) : limb(.63, .9, .32, .84), legL = bird ? foot(-.25) : limb(-.25, .06, .38, .82), legR = bird ? foot(.25) : limb(.25, .06, .38, .82);
  const tail = pivot(body, 0, .18, -.3);
  if (animal === 'rabbit') ball(tail, .24, c.belly, 0, 0, -.12); else if (bird) box(tail, .4, .14, .34, c.dark, 0, -.1, -.1);
  else if (animal === 'fox') for (let i = 0; i < 4; i++) box(tail, .3 + Math.sin(i + .6) * .16, .3 + Math.sin(i + .6) * .16, .4, i === 3 ? c.belly : c.fur, 0, .08 + i * .12, -.14 - i * .26).rotation.x = .4;
  else for (let i = 0; i < 4; i++) box(tail, .22, .22, .34, i === 3 ? c.trim : c.fur, 0, .08 + i * .15, -.12 - i * .2).rotation.x = .5;

  const flames = [];
  // The giraffe's hair runs down its neck. In the fire world it glows and flickers.
  if (tall) for (let i = 0; i < 8; i++) {
    if (form === 'fire') { const f = cone(up, .2, .58, mat(i % 2 ? 0xffc23a : 0xff6a1a, { glow: i % 2 ? 0xffa51f : 0xff4a10, power: 2.1 }), 0, .98 + i * .19, -.32, 6); f.rotation.x = -1; flames.push(f); }
    else box(up, .14, .24, .24, c.dark, 0, .98 + i * .19, -.27);
  }
  if (form === 'grass') {
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, l = cone(body, .15, .5, i % 2 ? c.trim : c.dark, Math.sin(a) * .54, 1.02, Math.cos(a) * .42, 4); l.rotation.set(Math.cos(a) * 1.9, 0, -Math.sin(a) * 1.9); l.scale.z = .4; }
    const sprout = pivot(head, 0, 1.02, 0); box(sprout, .06, .3, .06, c.dark, 0, .12, 0);
    for (const s of [-1, 1]) { const l = ball(sprout, .17, c.trim, s * .16, .3, 0); l.scale.set(1.25, .35, .7); l.rotation.z = s * .4; }
  } else if (form === 'water') {
    const fin = cone(head, .3, .72, mat(c.trim, { rough: .25 }), 0, 1.22, -.12, 4); fin.scale.x = .28;
    for (const s of [-1, 1]) { const f = cone(body, .24, .6, mat(c.trim, { rough: .25 }), s * .6, 1.0, -.26, 4); f.rotation.z = -s * 1.1; f.scale.z = .3; }
    const gem = ball(body, .14, mat(0x9ff6ff, { glow: 0x3fd8ff, power: 1.6 }), 0, .92, .34); gem.scale.y = 1.4;
  } else if (form === 'fire') {
    for (let i = 0; i < 9; i++) { const f = cone(i < 5 ? head : tail, i < 5 ? .2 : .13, i < 5 ? .62 : .42, mat(i % 2 ? 0xffc23a : 0xff6a1a, { glow: i % 2 ? 0xffa51f : 0xff4a10, power: 1.7 }), i < 5 ? (i - 2) * .2 : (i - 6.5) * .1, i < 5 ? 1.24 - Math.abs(i - 2) * .07 : .72, i < 5 ? -.2 : -.8, 6); flames.push(f); }
  } else if (form === 'clover') {
    for (let i = 0; i < 8; i++) { const n = i / 8 * 6.283, l = ball(body, .17, i % 2 ? c.trim : 0x3a9a3a, Math.sin(n) * .54, 1.0, Math.cos(n) * .4); l.scale.set(1, .4, 1); }
    const sprout = pivot(head, 0, 1.0, .12); box(sprout, .06, .34, .06, 0x3a9a3a, 0, .14, 0); for (let i = 0; i < 4; i++) { const n = i * 1.571 + .785, l = ball(sprout, .17, c.trim, Math.sin(n) * .19, .34, Math.cos(n) * .19); l.scale.y = .35; }
  } else if (form === 'frozen' || form === 'icy') {
    const ice = mat(c.trim, { rough: .15, glow: form === 'icy' ? 0x6a5aff : 0x2a90d0, power: .7 }), n = form === 'icy' ? 7 : 5;
    for (let i = 0; i < n; i++) { const q = i - (n - 1) / 2; cone(head, .13, .5 - Math.abs(q) * .07 + (form === 'icy' ? .16 : 0), ice, q * .2, 1.18 - Math.abs(q) * .03, 0, 5).rotation.z = -q * .16; }
    box(body, .98, .2, .68, form === 'icy' ? 0x8a6aff : 0xe8465a, 0, .96, 0); box(body, .2, .5, .1, form === 'icy' ? 0x8a6aff : 0xe8465a, .26, .72, .36);
  } else if (form === 'desert' || form === 'equator') {
    box(body, 1.0, .22, .7, c.trim, 0, .96, 0); cone(body, .36, .5, c.trim, 0, .74, .34, 3).rotation.set(Math.PI, 0, 0);
    if (form === 'equator') { const sun = mat(0xffd23e, { glow: 0xffa51f, power: 1.1 }); ball(head, .17, sun, 0, .98, .5).scale.z = .5; for (let i = 0; i < 7; i++) { const n = (i - 3) * .42; const r = cone(head, .06, .22, sun, Math.sin(n) * .32, .98 + Math.cos(n) * .32, .48, 4); r.rotation.z = -n; } }
  } else {
    for (const s of [-1, 1]) { const b = box(head, .3, .24, .12, 0xff4f8c, .36 + s * .15, 1.03, .3); b.rotation.z = s * .35; }
    ball(head, .08, 0xffe36e, .36, 1.03, .36);
  }
  return { root, body, head, hinge, armL, armR, legL, legR, tail, flames, trunk, neck: tall ? 2.7 : 1.75, mouth: tall ? 3.15 : 1.65 };
}

export function animateHero(m, t, speed, air, attack = 0, swim = false) {
  const run = Math.min(1, speed / 7), ph = t * (swim ? 7 : 11), sw = Math.sin(ph) * .95 * run;
  m.body.position.y = .78 + Math.abs(Math.cos(ph)) * .1 * run + Math.sin(t * 2.2) * .02;
  m.body.rotation.x = run * (swim ? .5 : .16) - attack * .15; m.body.rotation.z = Math.sin(ph) * .04 * run;
  m.legL.rotation.x = air ? -.7 : sw; m.legR.rotation.x = air ? .45 : -sw;
  m.armL.rotation.x = attack ? -1.5 * attack : air ? -2.3 : -sw; m.armR.rotation.x = attack ? -1.5 * attack : air ? -2.3 : sw;
  m.armL.rotation.z = -.12 - (air ? .5 : 0); m.armR.rotation.z = .12 + (air ? .5 : 0);
  m.head.rotation.x = -m.body.rotation.x * .7 + Math.sin(t * 1.7) * .03; m.head.rotation.z = Math.sin(t * 1.1) * .03;
  m.tail.rotation.y = Math.sin(t * (4 + run * 6)) * .45;
  if (m.trunk) { m.trunk.rotation.x = Math.sin(t * 2) * .12 - attack * 1.1; m.trunk.rotation.z = Math.sin(t * 1.3) * .1; }
  if (m.jaw) m.jaw.rotation.x = attack * .75 + Math.max(0, Math.sin(t * 1.3) - .9);
  if (m.beam && attack) { m.body.rotation.x += attack * .3; m.head.rotation.x += attack * .55; m.jaw.rotation.x = 0; }
  if (m.horns && attack) { m.body.rotation.x += attack * .75; m.head.rotation.x += attack * .25; m.jaw.rotation.x = 0; }
  if (m.swims) { m.body.position.y += Math.sin(t * 1.8) * .13; m.body.rotation.x = run * .08 - attack * .35 + Math.sin(t * 1.4) * .05; m.head.rotation.x = 0; m.tail.rotation.set(Math.sin(t * (3 + run * 6)) * .38, 0, 0); }
  m.wings?.forEach(([w, s]) => { w.rotation.z = s * (.3 + Math.sin(t * (air ? 15 : 3)) * (air ? .65 : .12) + attack * .5); w.rotation.y = s * (air ? 0 : .35); });
  m.flames.forEach((f, i) => { f.scale.y = 1 + Math.sin(t * 13 + i * 2) * .25; });
  m.body.rotation.y = m.spins && attack ? (1 - attack) * 18.85 : 0; m.hinge?.rotation.set(0, 0, 0);
  if (attack > 0 && !m.spins && !m.swims && !m.beam && !m.horns) {
    // The attack lands immediately. Turn through it, then settle into the running pose.
    const follow = Math.sin((1-attack)*Math.PI) * attack;
    m.body.rotation.y += .48 * follow;
    m.body.rotation.x += .42 * follow;
    m.body.position.y -= .12 * follow;
    m.head.rotation.y = -.28 * follow;
    m.armL.rotation.z -= follow * .55;
    m.armR.rotation.x -= follow * .65;
  } else m.head.rotation.y = 0;
}

/** Small attacks, drawn on top of animateHero. k runs from 0 to 1. Each one looks like its name. */
const MOVES = {
  'neck swing'(m, k, ramp) { // Drop the neck to one side, sweep it across the front, then stand tall again.
    const low = ramp(0, .25) * (1 - ramp(.72, 1)), sweep = ramp(.22, .66) * 2 - 1;
    m.hinge.rotation.set(1.3 * low, 1.75 * sweep * low, 0, 'YXZ'); m.body.rotation.y = .45 * sweep * low; m.body.rotation.x += .12 * low; m.head.rotation.x -= .95 * low; m.head.rotation.z += .25 * sweep * low; m.armL.rotation.x = m.armR.rotation.x = .5 * low;
  },
  stomp(m, k, ramp) {
    const high = ramp(0, .42) * (1 - ramp(.46, .58)), squash = ramp(.55, .62) * (1 - ramp(.65, 1));
    m.body.position.y += .6 * high - .16 * squash; m.body.rotation.x += .2 * squash - .45 * high; m.legR.rotation.x = -1.35 * high; m.legL.rotation.x = .2 * high; m.armL.rotation.x = m.armR.rotation.x = -2.3 * high; m.trunk.rotation.x -= 1.5 * high;
  },
  thump(m, k, ramp) {
    const lift = ramp(0, .18) * (1 - ramp(.22, .32)) + ramp(.4, .52) * (1 - ramp(.56, .66)), lean = ramp(0, .15) * (1 - ramp(.8, 1));
    m.legR.rotation.x = -1.3 * lift; m.body.rotation.z += .14 * lean; m.body.rotation.x += .12 * lean; m.body.position.y += .06 * lift; m.armL.rotation.x = m.armR.rotation.x = -.7 * lean;
  },
  'wing slap'(m, k, ramp) { // Hold one wing straight out and turn, so it slaps everyone in front.
    const out = ramp(0, .25) * (1 - ramp(.75, 1)), sweep = ramp(.25, .55);
    m.body.rotation.y = (.9 - 2.4 * sweep) * out; m.armR.rotation.set(0, 0, .12 + 1.45 * out); m.armL.rotation.z = -.12 - .7 * out; m.head.rotation.y = 0;
  },
  'wing gust'(m, k, ramp) { // Two big flaps to the front.
    const on = ramp(0, .12) * (1 - ramp(.85, 1)), flap = Math.cos(k * Math.PI * 4);
    m.wings.forEach(([w, s]) => { w.rotation.z = s * (.3 + .95 * flap * on); w.rotation.y = s * (.35 - .95 * on); }); m.body.position.y += (.3 - .16 * flap) * on; m.body.rotation.x -= .22 * on;
  },
  roar(m, k, ramp) { // Breathe in with the head back, then throw it forward with the mouth wide open.
    const back = ramp(0, .28) * (1 - ramp(.3, .42)), out = ramp(.3, .42) * (1 - ramp(.8, 1)), shiver = Math.sin(k * 95) * out;
    m.head.rotation.x += .1 * out - .6 * back; m.body.rotation.x += .28 * out - .28 * back; m.jaw.rotation.x = 1.05 * out; m.head.rotation.z += .07 * shiver; m.armL.rotation.z -= .6 * out; m.armR.rotation.z += .6 * out;
  },
  'horn poke'(m, k, ramp) { // Put the horns down, then throw them up and forward.
    const low = ramp(0, .3) * (1 - ramp(.34, .5)), up = ramp(.36, .52) * (1 - ramp(.65, 1));
    m.body.rotation.x += .5 * low - .2 * up; m.head.rotation.x += .55 * low - .75 * up; m.body.position.y += .18 * up - .08 * low; m.armL.rotation.x = m.armR.rotation.x = .5 * low - .7 * up;
  },
  'chest beat'(m, k, ramp) { // Both fists drum on the chest, one after the other.
    const on = ramp(0, .15) * (1 - ramp(.85, 1)), beat = Math.sin(k * 34);
    m.body.rotation.x -= .16 * on; m.head.rotation.x -= .25 * on; m.jaw.rotation.x = .7 * on; m.body.position.y += .06 * on; m.armL.rotation.set((-1.35 - .35 * beat) * on, 0, .95 * on); m.armR.rotation.set((-1.35 + .35 * beat) * on, 0, -.95 * on);
  },
  'hoof kick'(m, k, ramp) { // Lean back, then kick one leg high to the front.
    const back = ramp(0, .28) * (1 - ramp(.7, 1)), kick = ramp(.24, .42) * (1 - ramp(.6, .95));
    m.body.rotation.x -= .38 * back; m.head.rotation.x += .3 * back; m.legR.rotation.x = .5 * back * (1 - kick) - 1.75 * kick; m.legL.rotation.x = .25 * back; m.armL.rotation.x = .7 * back; m.armR.rotation.x = -.5 * back; m.body.position.y += .1 * kick;
  },
  'paw swipe'(m, k, ramp) { // Rear up, then rake one big paw across the front.
    const up = ramp(0, .28) * (1 - ramp(.75, 1)), sweep = ramp(.26, .55);
    m.body.position.y += .12 * up; m.body.rotation.x -= .22 * up; m.body.rotation.y = (.8 - 1.7 * sweep) * up; m.armR.rotation.set((-2.5 + 1.5 * sweep) * up, 0, .5 * up); m.armL.rotation.x = -.8 * up; if (m.jaw) m.jaw.rotation.x = .6 * up;
  },
  hoot(m, k, ramp) { // Spread the wings, puff up and call twice.
    const on = ramp(0, .15) * (1 - ramp(.85, 1)), puff = Math.abs(Math.sin(k * Math.PI * 2)) * on;
    m.armL.rotation.set(0, 0, -1.3 * on); m.armR.rotation.set(0, 0, 1.3 * on); m.body.position.y += .12 * puff; m.head.rotation.x -= .4 * puff; if (m.jaw) m.jaw.rotation.x = .7 * puff;
  },
  'shell bump'(m, k, ramp) { // Turn around and shove with the shell.
    const turn = ramp(0, .3) * (1 - ramp(.72, 1)), push = ramp(.3, .42) * (1 - ramp(.5, .72));
    m.body.rotation.y = Math.PI * turn; m.body.rotation.x += .35 * push * turn; m.body.position.y += .15 * push; m.head.rotation.x += .5 * turn;
  },
  'belly slide'(m, k, ramp) { // Drop on the belly, slide forward, and get up again.
    const on = ramp(0, .25) * (1 - ramp(.72, 1)); m.body.rotation.x += 1.35 * on; m.body.position.y -= .45 * on; m.head.rotation.x -= 1.1 * on; m.armL.rotation.set(-2.7 * on, 0, -.3 * on); m.armR.rotation.set(-2.7 * on, 0, .3 * on); m.legL.rotation.x = .3 * on; m.legR.rotation.x = .3 * on;
  },
  'tail whip'(m, k, ramp) { // One quick spin with the tail stretched out.
    const on = ramp(0, .12) * (1 - ramp(.88, 1)); m.body.rotation.y = Math.PI * 2 * ramp(.08, .85); m.body.position.y -= .12 * on; m.body.rotation.x += .2 * on; m.tail.rotation.y = -.5 * on; m.armL.rotation.x = m.armR.rotation.x = -.9 * on;
  },
  'fin slap'(m, k, ramp) { // Roll to one side and slap down with the fin.
    const up = ramp(0, .3) * (1 - ramp(.34, .48)), down = ramp(.36, .5) * (1 - ramp(.7, 1));
    m.body.rotation.z += .7 * up - .55 * down; m.body.position.y += .25 * up; m.armR.rotation.z = 1.1 * up - .5 * down; m.armL.rotation.z = -.5 * up;
  },
  purr(m, k, ramp) { const on = ramp(0, .2) * (1 - ramp(.8, 1)); m.body.position.y -= .1 * on; m.body.rotation.z += Math.sin(k * 75) * .04 * on; m.head.rotation.z += .28 * on; m.head.rotation.x += .1 * on; },
  growl(m, k, ramp) { const on = ramp(0, .2) * (1 - ramp(.8, 1)); m.body.position.y -= .14 * on; m.body.rotation.x += .38 * on; m.head.rotation.x -= .2 * on; m.head.rotation.z += Math.sin(k * 85) * .06 * on; m.armL.rotation.x = m.armR.rotation.x = -.6 * on; },
  yip(m, k) { const hop = Math.abs(Math.sin(k * Math.PI * 2)); m.body.position.y += .28 * hop; m.head.rotation.x -= .6 * hop; m.armL.rotation.x = m.armR.rotation.x = -.6 * hop; },
};
export function animateMove(m, name, k) { MOVES[name](m, k, (a, b) => THREE.MathUtils.smoothstep(k, a, b)); }

// ---- Enemies. Each returns { root, tick(t, moving, windup) }.
const SHELL = [0x4b3426, 0x2d4a63, 0x5a2447];
export const enemyModels = {
  beetle(tier) {
    const root = new THREE.Group(), b = pivot(root, 0, .55, 0), shell = mat(SHELL[tier] ?? SHELL[2], { rough: .22, metal: .45 });
    const s = ball(b, .8, shell, 0, .12, -.15); s.scale.set(.95, .72, 1.12);
    box(b, .03, .1, 1.5, 0x17110f, 0, .66, -.15);
    box(b, .8, .55, .5, 0x2a201c, 0, .05, .78); eyes(b, .24, .16, 1.02, .12, 0xffc93c);
    const horn = cone(b, .12, .55 + tier * .2, shell, 0, .5, 1.0, 6); horn.rotation.x = .6;
    const legs = []; for (let i = 0; i < 6; i++) { const l = pivot(b, (i % 2 ? 1 : -1) * .6, -.1, -.55 + (i >> 1) * .5); const k = box(l, .5, .12, .12, 0x1d1613, (i % 2 ? 1 : -1) * .22, -.18, 0); k.rotation.z = (i % 2 ? -1 : 1) * .8; legs.push(l); }
    root.scale.setScalar(1 + tier * .18);
    return { root, tick(t, mv, w) { legs.forEach((l, i) => { l.rotation.y = Math.sin(t * 14 + i * 2.1) * .5 * mv; }); b.rotation.x = -w * .45; b.position.y = .55 + Math.sin(t * 14) * .03 * mv; } };
  },
  coral(tier) {
    const root = new THREE.Group(), b = pivot(root, 0, .9, 0), col = [0xff7a6b, 0xffa04a, 0xb45cff][tier] ?? 0xb45cff;
    rock(b, .72, col, 0, 0, 0, 2);
    for (let i = 0; i < 16; i++) { const v = new THREE.Vector3().setFromSphericalCoords(1, Math.acos(1 - 2 * (i + .5) / 16), i * 2.4); if (v.z > .72) continue; const a = pivot(b, v.x * .62, v.y * .62, v.z * .62); a.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v); box(a, .2, .62, .2, col, 0, .2, 0); ball(a, .16, mat(0xffe6d8, { glow: col, power: .5 }), 0, .54, 0); }
    eyes(b, .24, .12, .68, .14);
    root.scale.setScalar(1 + tier * .12);
    return { root, tick(t, mv, w, dash) { if (dash) b.rotation.x += .4; else b.rotation.x = -w * .5 + Math.sin(t * 3) * .08; b.scale.setScalar(1 + w * .15); } };
  },
  lava(tier, big = false) {
    const root = new THREE.Group(), r = big ? 2 : 1, b = pivot(root, 0, r, 0);
    const core = rock(b, .9 * r, mat(0xff7a1a, { glow: 0xff4206, power: 1.0, rough: .9 }), 0, 0, 0, 2);
    for (let i = 0; i < 22; i++) { const v = new THREE.Vector3().setFromSphericalCoords(.8 * r, Math.acos(1 - 2 * (i + .5) / 22), i * 2.4); const p = rock(b, .3 * r, mat(0x2b1a18, { rough: .95 }), v.x, v.y, v.z, 0); p.lookAt(0, 0, 0); p.scale.z = .5; }
    core.castShadow = false;
    return { root, core, tick(t, mv, w, dash, dt) { b.rotation.x += (dash ? 9 : mv * 6) * dt / r; core.scale.setScalar(1 + Math.sin(t * 6) * .04 + w * .12); } };
  },
  biglava: () => enemyModels.lava(0, true),
  snake() {
    const root = new THREE.Group(), segs = [], g = [0x7a9c2e, 0x55741f];
    for (let i = 0; i < 15; i++) { const s = 1 - i * .052, m = box(root, .95, .8, .8, g[i % 2], 0, .5 * s, -i * .62); m.scale.setScalar(s); segs.push(m); }
    const head = pivot(root, 0, 1.9, .5); const neck = box(root, .8, 1.7, .7, g[0], 0, 1.0, .25);
    box(head, 1.35, .62, 1.5, g[0], 0, .1, .35); const jaw = pivot(head, 0, -.18, -.2); box(jaw, 1.15, .22, 1.35, 0xe9d9a0, 0, -.06, .55);
    eyes(head, .46, .38, .85, .17, 0xd8281c);
    for (const s of [-1, 1]) { const f = cone(head, .11, .62, 0xfffbe8, s * .38, -.42, .98, 8); f.rotation.x = Math.PI; }
    const tongue = box(jaw, .1, .04, .8, 0xe23b5a, 0, .08, 1.2);
    return { root, tick(t, mv, w, dash) { segs.forEach((m, i) => { m.position.x = Math.sin(t * 5 - i * .55) * .5 * Math.min(1, i / 4); }); jaw.rotation.x = dash ? .8 : w * .8; head.position.z = .5 + (dash ? 1 : -w * .8); neck.rotation.x = (dash ? .5 : -w * .3); head.position.y = 1.9 + Math.sin(t * 2) * .12; tongue.position.z = 1.1 + Math.sin(t * 9) * .2; } };
  },
  dragonfly() {
    const root = new THREE.Group(), b = pivot(root, 0, 3, 0), body = mat(0x1fa58a, { rough: .2, metal: .5 });
    ball(b, .8, body, 0, 0, 0); for (let i = 0; i < 7; i++) ball(b, .4 - i * .025, i % 2 ? body : 0x145b66, 0, -i * .05, -.9 - i * .55);
    const h = pivot(b, 0, .1, 1); ball(h, .55, body); for (const s of [-1, 1]) ball(h, .42, mat(0xff4664, { rough: .08, glow: 0x7a1020 }), s * .4, .16, .2);
    const wings = []; for (const s of [-1, 1]) for (const k of [0, 1]) { const p = pivot(b, s * .4, .5, .25 - k * .8), w = ball(p, 1, mat(0xbdf7ff, { rough: .05, alpha: .5, double: true, glow: 0x2a8f9a, power: .4 }), s * 1.9, 0, 0); w.scale.set(1.9, .04, .5); w.castShadow = false; wings.push([p, s]); }
    return { root, tick(t, mv, w) { wings.forEach(([p, s], i) => { p.rotation.z = s * Math.sin(t * (w ? 16 : 38) + (i % 2)) * (w ? 1 : .4); }); b.position.y = 3 + Math.sin(t * 2.4) * .35; b.rotation.x = -w * .5; } };
  },
  golem() {
    const root = new THREE.Group(), st = mat(0x77786f, { rough: .95 }), dk = mat(0x55584f, { rough: .95 }), moss = mat(0x5c9a2f, { rough: 1 });
    const b = pivot(root, 0, 1.9, 0); rock(b, 1.75, st, 0, 1.2, 0, 1).scale.set(1.15, 1, .85); rock(b, 1.2, dk, 0, -.1, 0, 1);
    for (let i = 0; i < 16; i++) { const a = i * 2.4; const m = rock(b, .5, moss, Math.sin(a) * 1.6, 1.0 + (i % 5) * .38, Math.cos(a) * 1.15, 1); m.scale.y = .6; }
    const h = pivot(b, 0, 2.9, .3); box(h, 1.25, 1.0, 1.1, st); box(h, 1.4, .35, 1.2, moss, 0, .52, 0); for (const s of [-1, 1]) ball(h, .15, mat(0xffe14d, { glow: 0xffc400, power: 3 }), s * .3, .02, .56);
    const arm = s => { const p = pivot(b, s * 2.05, 1.9, 0); rock(p, .72, st, 0, 0, 0, 1); rock(p, .6, dk, s * .15, -1.0, .1, 1); rock(p, .95, st, s * .2, -2.1, .2, 1); rock(p, .6, moss, s * .2, .5, 0, 1).scale.y = .5; return p; };
    const leg = s => { const p = pivot(root, s * .8, 1.6, 0); rock(p, .62, dk, 0, -.3, 0, 1); box(p, 1.05, .8, 1.3, st, 0, -1.2, .12); return p; };
    const aL = arm(-1), aR = arm(1), lL = leg(-1), lR = leg(1);
    return { root, tick(t, mv, w) { aL.rotation.x = aR.rotation.x = -w * 2.7; aL.rotation.x += Math.sin(t * 4) * .35 * mv; aR.rotation.x -= Math.sin(t * 4) * .35 * mv; lL.rotation.x = -Math.sin(t * 4) * .4 * mv; lR.rotation.x = Math.sin(t * 4) * .4 * mv; b.position.y = 1.9 + Math.sin(t * 1.6) * .06; } };
  },
  clownfish() {
    const root = new THREE.Group(), b = pivot(root, 0, 1.9, 0), or = mat(0xff7a1c, { rough: .35 }), wh = mat(0xffffff, { rough: .35 });
    [[1.0, .9], [1.7, .35], [1.95, -.35], [1.6, -1.0], [.95, -1.55]].forEach(([s, z], i) => box(b, s * .62, s, .74, i % 2 ? wh : or, 0, 0, z));
    const tail = pivot(b, 0, 0, -1.9); box(tail, .14, 1.5, .8, or, 0, 0, -.35); box(b, .14, .8, 1.5, or, 0, 1.15, -.3);
    const fins = [-1, 1].map(s => { const p = pivot(b, s * .55, -.2, .2); box(p, .9, .12, .6, or, s * .42, 0, 0); return p; });
    eyes(b, .34, .2, 1.24, .2); box(b, .5, .1, .12, 0x7a2410, 0, -.26, 1.28); cone(b, .5, .6, 0xffd23e, 0, 1.35, .45, 5);
    return { root, tick(t, mv, w, dash) { tail.rotation.y = Math.sin(t * (dash ? 26 : 8)) * .6; fins.forEach((f, i) => { f.rotation.z = Math.sin(t * 8) * (i ? .5 : -.5); }); b.position.y = 1.9 + Math.sin(t * 2) * .2 - (dash ? .7 : 0); b.position.z = -w * 1.1; } };
  },
  shark() {
    const root = new THREE.Group(), b = pivot(root, 0, 2.3, 0), sk = mat(0x51626f, { rough: .5 }), bl = mat(0xd8dfe0), bone = mat(0xe9dfc0);
    [[1.5, 1.8], [2.2, .6], [2.5, -.7], [2.0, -2.0], [1.3, -3.2], [.7, -4.3]].forEach(([s, z]) => { box(b, s, s * .92, 1.5, sk, 0, 0, z); box(b, s * .8, s * .3, 1.4, bl, 0, -s * .36, z); });
    const jaw = pivot(b, 0, -.4, 1.6); box(jaw, 1.3, .3, 1.5, bl, 0, -.2, .8); box(b, 1.4, .8, 1.3, sk, 0, .25, 2.9);
    for (let i = 0; i < 7; i++) { cone(b, .11, .34, bone, -.54 + i * .18, -.28, 3.45, 4).rotation.x = Math.PI; cone(jaw, .1, .3, bone, -.54 + i * .18, .08, 1.45, 4); }
    eyes(b, .68, .55, 3.1, .16, 0xffc21c); const f = cone(b, .75, 1.7, sk, 0, 1.75, -.8, 4); f.scale.x = .25; f.rotation.x = -.35;
    for (let i = 0; i < 4; i++) box(b, .3, .3, .7, bone, 0, 1.24 - i * .12, .5 - i * 1.3);
    const tail = pivot(b, 0, 0, -4.8); const tf = box(tail, .2, 2.6, .9, sk, 0, .3, -.4); tf.rotation.x = -.2; for (const s of [-1, 1]) { const w = box(b, 1.9, .18, .9, sk, s * 1.8, -.5, 0); w.rotation.set(0, s * .4, -s * .3); }
    return { root, tick(t, mv, w, dash) { tail.rotation.y = Math.sin(t * (dash ? 18 : 4)) * .55; jaw.rotation.x = Math.max(w, dash ? .9 : .12) * .7; b.position.y = 2.3 + Math.sin(t * 1.3) * .25 - (dash ? .8 : 0); b.position.z = -w * 1.6; } };
  },
  seaweed() {
    const root = new THREE.Group(), g = [mat(0x2f7d4a), mat(0x1f5c40), mat(0x55a04e)], b = pivot(root, 0, 0, 0), fr = [];
    rock(b, 2.1, g[1], 0, 2.4, 0, 2).scale.y = 1.35;
    for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 1.5 + (i % 3) * .35, p = pivot(b, Math.sin(a) * r, .2 + (i % 4) * .9, Math.cos(a) * r); for (let k = 0; k < 5; k++) box(p, .42 - k * .06, .85, .14, g[i % 3], 0, .4 + k * .7, k * k * .03).rotation.y = a; p.rotation.set(Math.cos(a) * .3, 0, -Math.sin(a) * .3); fr.push(p); }
    for (const s of [-1, 1]) ball(b, .34, mat(0xd8ff5a, { glow: 0xb7ff2a, power: 2.4 }), s * .75, 3.6, 2.15); box(b, 1.6, .5, .4, 0x0c2a20, 0, 2.5, 2.3);
    return { root, tick(t, mv, w) { fr.forEach((p, i) => { p.rotation.y = Math.sin(t * 1.4 + i) * .25; p.scale.y = 1 + w * .35 + Math.sin(t * 1.8 + i) * .05; }); b.scale.set(1, 1 + Math.sin(t * 1.5) * .02 + w * .06, 1); } };
  },
  dragon() {
    const root = new THREE.Group(), b = pivot(root, 0, 2.5, 0), rd = mat(0xa8261e, { rough: .45 }), dk = mat(0x5a1418), be = mat(0xf0b45a);
    box(b, 2.4, 2.1, 3.4, rd); box(b, 1.8, .4, 3.0, be, 0, -.95, 0);
    const neck = pivot(b, 0, .7, 1.5); for (let i = 0; i < 4; i++) box(neck, 1.2 - i * .08, 1.0, 1.0, rd, 0, .3 + i * .62, .2 + i * .32);
    const h = pivot(neck, 0, 2.8, 1.5); box(h, 1.5, 1.0, 1.5, rd); box(h, 1.1, .5, 1.3, rd, 0, -.05, 1.2); const jaw = pivot(h, 0, -.35, .3); box(jaw, 1.0, .24, 1.8, dk, 0, -.1, .8);
    const mouth = ball(h, .32, mat(0xffd34a, { glow: 0xff7a10, power: 4 }), 0, -.25, 1.3); eyes(h, .52, .28, .76, .17, 0xffe23a);
    for (const s of [-1, 1]) { cone(h, .2, 1.3, be, s * .5, .8, -.6, 6).rotation.x = -.8; for (let i = 0; i < 4; i++) cone(h, .06, .24, 0xffffff, s * .45, -.38, 1.0 + i * .24, 4).rotation.x = Math.PI; }
    const wings = [-1, 1].map(s => { const p = pivot(b, s * 1.1, .9, .3); box(p, 3.6, .22, .25, dk, s * 1.8, .3, .5); for (let i = 0; i < 4; i++) box(p, .85, .07, 2.9 - i * .45, mat(0xd8502a, { double: true }), s * (.6 + i * .85), .22, -.9 + i * .2); return [p, s]; });
    const tail = []; let tp = pivot(b, 0, 0, -1.7); for (let i = 0; i < 6; i++) { box(tp, 1.3 - i * .19, 1.1 - i * .15, 1.1, rd, 0, 0, -.4); cone(tp, .2, .5, be, 0, .7 - i * .06, -.4, 4); tail.push(tp); tp = pivot(tp, 0, -.05, -.9); }
    const legs = [[-1, 1.1], [1, 1.1], [-1, -1.1], [1, -1.1]].map(([s, z]) => { const p = pivot(b, s * 1.05, -.6, z); box(p, .85, 1.7, .95, rd, 0, -.7, 0); box(p, .95, .4, 1.3, dk, 0, -1.65, .2); return p; });
    for (let i = 0; i < 4; i++) cone(b, .28, .7, be, 0, 1.3, 1.1 - i * .8, 4);
    return { root, tick(t, mv, w, dash) { wings.forEach(([p, s]) => { p.rotation.z = s * (.35 + Math.sin(t * 2.4) * .3 + w * .4); }); tail.forEach((p, i) => { p.rotation.y = Math.sin(t * 2 - i * .6) * .2; }); legs.forEach((p, i) => { p.rotation.x = Math.sin(t * 5 + (i % 3 ? Math.PI : 0)) * .4 * mv; }); neck.rotation.x = -w * .4 + (dash ? .55 : 0); jaw.rotation.x = Math.max(w * .4, dash ? .6 : 0); mouth.scale.setScalar(.4 + w * 1.4 + (dash ? 1 : 0)); }, mouthHeight: 4.2 };
  },
};

const heartGeo = (() => {
  const s = new THREE.Shape(); s.moveTo(0, -.45); s.bezierCurveTo(-.9, .15, -.45, .75, 0, .32); s.bezierCurveTo(.45, .75, .9, .15, 0, -.45);
  const g = new THREE.ExtrudeGeometry(s, { depth: .16, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, bevelSegments: 2, curveSegments: 10 }); g.center(); return g;
})();
export const heart = (color = 0xff5c9a, glow = 0xff2f7d) => { const g = new THREE.Group(); add(g, heartGeo, mat(color, { glow, power: 1.3, rough: .3 }), 0, 0, 0); return g; };
export const banana = (color = 0xffdc3a) => { const g = new THREE.Group(), m = mat(color, { rough: .4, glow: color, power: .3 }); for (let i = 0; i < 5; i++) { const a = (i - 2) * .42, s = .24 - Math.abs(i - 2) * .04; box(g, .3, s, s, m, Math.sin(a) * .55, .5 - Math.cos(a) * .55, 0).rotation.z = a; } box(g, .1, .16, .1, 0x6e4a2e, .47, .24, 0); return g; };
/** The space otter's bubbles. */
export const soap = () => { const g = new THREE.Group(), b = ball(g, .5, mat(0xaef0ff, { rough: .05, alpha: .55, glow: 0x3ab8ff, power: .7 }), 0, 0, 0); b.castShadow = false; ball(g, .1, 0xffffff, .2, .24, .3); return g; };
/** A wheel of cheese that rolls. */
export const cheeseBall = () => { const g = new THREE.Group(), b = rock(g, .55, mat(0xffd24a, { rough: .6 }), 0, 0, 0, 1); for (let i = 0; i < 7; i++) ball(b, .15, 0xc88a1c, Math.sin(i * 2.4) * .46, (i / 6 - .5) * .7, Math.cos(i * 2.4) * .46); return g; };
/** What the moon babies throw. */
export const feather = (color = 0xe8f0ff) => { const g = new THREE.Group(), m = mat(color, { rough: .4, glow: 0x7f9fff, power: .5 }); for (let i = 0; i < 5; i++) box(g, .34 - Math.abs(i - 1.5) * .07, .09, .24, m, 0, 0, .45 - i * .22); box(g, .05, .06, 1.35, 0x8fa4e0, 0, .05, -.08); return g; };
export const star = (color = 0xffe04a, glow = 0xffa51f) => { const g = new THREE.Group(), m = mat(color, { rough: .3, glow, power: .9 }); ball(g, .2, m, 0, 0, 0).scale.z = .7; for (let i = 0; i < 5; i++) { const a = i * 1.257, c = cone(g, .17, .4, m, Math.sin(a) * .27, Math.cos(a) * .27, 0, 4); c.rotation.z = -a; c.scale.z = .6; } return g; };
export const dung = () => { const g = new THREE.Group(), b = rock(g, .55, mat(0x5a3b20, { rough: 1 }), 0, 0, 0, 1); for (let i = 0; i < 6; i++) rock(b, .16, mat(0x7a5530, { rough: 1 }), Math.sin(i * 2.4) * .45, (i / 5 - .5) * .7, Math.cos(i * 2.4) * .45, 0); return g; };
/** Rolled-up leaves, for the caterpillar. */
export const leafBall = () => { const g = new THREE.Group(), b = rock(g, .5, mat(0x5fb53c, { rough: .8 }), 0, 0, 0, 1); for (let i = 0; i < 7; i++) { const l = ball(b, .2, i % 2 ? 0x9be04e : 0x3a8a34, Math.sin(i * 2.4) * .4, (i / 6 - .5) * .7, Math.cos(i * 2.4) * .4); l.scale.set(1, .4, 1); } return g; };
/** Pointed stones that shoot up. */
export const stones = (a, b) => { const g = new THREE.Group(); for (let i = 0; i < 5; i++) cone(g, .5 - i * .04, 3.2 - i * .45, i % 2 ? a : b, Math.sin(i * 2.4) * .55 * (i ? 1 : 0), 1.3 - i * .2, Math.cos(i * 2.4) * .55 * (i ? 1 : 0), 5).rotation.set(Math.cos(i * 2.4) * .2, 0, -Math.sin(i * 2.4) * .2); return g; };
export const spike = () => { const g = new THREE.Group(); for (let i = 0; i < 6; i++) { const m = box(g, .62 - i * .09, .75, .3, i % 2 ? 0x2f7d4a : 0x55a04e, Math.sin(i) * .15, .3 + i * .62, 0); m.rotation.y = i * .7; } return g; };
/** The fruits of the index. */
export const fruits = {
  peckerberry() { const g = new THREE.Group(), m = mat(0x7a4be0, { rough: .2, glow: 0x2a1080 }); for (const [x, y, z] of [[-.17, 0, .1], [.17, 0, .1], [0, 0, -.18], [0, .24, 0], [0, -.2, .02]]) ball(g, .2, m, x, y, z); cone(g, .05, .2, 0x6e4a2e, 0, .5, 0, 5); for (const s of [-1, 1]) { const l = ball(g, .16, 0x76d06a, s * .17, .44, 0); l.scale.set(1.3, .3, .7); } return g; },
  coralberry() { const g = new THREE.Group(); ball(g, .32, mat(0xff8a70, { rough: .2, glow: 0x7a2010 }), 0, 0, 0); for (let i = 0; i < 12; i++) { const y = 1 - 2 * (i + .5) / 12, r = Math.sqrt(1 - y * y); ball(g, .07, 0xffe6da, Math.sin(i * 2.4) * r * .32, y * .32, Math.cos(i * 2.4) * r * .32); } for (const s of [-1, 0, 1]) { const l = ball(g, .1, 0x3fc7c0, s * .14, .42 - Math.abs(s) * .05, 0); l.scale.set(.6, 1.6, .5); l.rotation.z = -s * .6; } return g; },
  fireberry() { const g = new THREE.Group(); ball(g, .32, mat(0xff6a1a, { rough: .25, glow: 0xff3a00, power: .8 }), 0, 0, 0); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283, c = cone(g, .1, .42, mat(i % 2 ? 0xffd24a : 0xff8a2a, { glow: 0xff7a10, power: 1 }), Math.sin(a) * .15, .36, Math.cos(a) * .15, 5); c.rotation.set(Math.cos(a) * .3, 0, -Math.sin(a) * .3); } cone(g, .11, .6, mat(0xffe27a, { glow: 0xffb020, power: 1 }), 0, .46, 0, 5); return g; },
  clover() { const g = new THREE.Group(), m = mat(0x4fc040, { rough: .4, glow: 0x0f5a10, power: .6 }); box(g, .07, .55, .07, 0x2f8a34, 0, -.2, 0); for (let i = 0; i < 4; i++) { const p = pivot(g, 0, .12, 0); p.rotation.z = i * 1.571 + .785; for (const s of [-1, 1]) { const l = ball(p, .17, m, s * .1, .28, 0); l.scale.set(1, 1.1, .4); } ball(p, .13, m, 0, .14, 0).scale.z = .4; box(p, .03, .26, .13, 0xc8f0a0, 0, .2, 0); } return g; },
  frozenfruit() { const g = new THREE.Group(); ball(g, .32, mat(0x7fd4ff, { rough: .1, glow: 0x1a6ab0, power: .7 }), 0, 0, 0); for (let i = 0; i < 9; i++) { const n = i * 2.4, r = .1 + i * .02; ball(g, .1, 0xffffff, Math.sin(n) * r, .27 - i * .006, Math.cos(n) * r); } for (let i = 0; i < 4; i++) cone(g, .05, .22, 0xffffff, Math.sin(i * 1.571) * .24, .04, Math.cos(i * 1.571) * .24, 5).rotation.x = Math.PI; box(g, .05, .2, .05, 0x6e4a2e, 0, .42, 0); return g; },
  icyfruit() { const g = new THREE.Group(), m = mat(0xc6b4ff, { rough: .08, glow: 0x5a3aff, power: .8 }); for (let i = 0; i < 9; i++) { const y = 1 - 2 * (i + .5) / 9, r = Math.sqrt(1 - y * y), v = new THREE.Vector3(Math.sin(i * 2.4) * r, y, Math.cos(i * 2.4) * r); cone(g, .13, .46, m, v.x * .22, v.y * .22, v.z * .22, 5).quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v); } ball(g, .2, mat(0xffffff, { glow: 0x9f8aff, power: 1.2 }), 0, 0, 0); return g; },
  desertfruit() { const g = new THREE.Group(), b = ball(g, .3, mat(0xe8407a, { rough: .35, glow: 0x7a0a30, power: .6 }), 0, 0, 0); b.scale.y = 1.25; for (let i = 0; i < 12; i++) { const y = .8 - i * .14, r = Math.sqrt(Math.max(.1, 1 - y * y)); cone(g, .035, .14, 0xfff0c8, Math.sin(i * 2.4) * r * .31, y * .36, Math.cos(i * 2.4) * r * .31, 4).rotation.set(Math.cos(i * 2.4) * 1.4, 0, -Math.sin(i * 2.4) * 1.4); } for (let i = 0; i < 5; i++) cone(g, .07, .24, 0x5ab04a, Math.sin(i * 1.257) * .11, .44, Math.cos(i * 1.257) * .11, 4); return g; },
  moonberry() { const g = new THREE.Group(), m = mat(0xdfe6ff, { rough: .25, glow: 0x6a86ff, power: .55 }); ball(g, .33, m, 0, 0, 0); for (const [x, y, z, r] of [[.14, .1, .26, .1], [-.16, -.06, .25, .08], [.02, -.2, .24, .06], [-.2, .18, .16, .07], [.28, -.08, .1, .08]]) ball(g, r, 0x9fb0e8, x, y, z).scale.z = .5; box(g, .05, .2, .05, 0x5a6aa8, 0, .4, 0); for (const s of [-1, 1]) { const l = ball(g, .15, 0x7fd8c8, s * .16, .42, 0); l.scale.set(1.3, .3, .7); l.rotation.z = s * .3; } return g; },
  cheesefruit() { const g = new THREE.Group(), b = ball(g, .33, mat(0xffcc3a, { rough: .4, glow: 0x9a5a00, power: .4 }), 0, 0, 0); b.scale.y = .9; for (const [x, y, z, r] of [[.12, .1, .27, .09], [-.15, .02, .26, .07], [.03, -.16, .26, .06], [-.28, .1, .1, .08], [.29, -.04, .1, .09], [.1, .27, .08, .07]]) ball(g, r, 0xc8841c, x, y, z).scale.setScalar(.7); box(g, .05, .18, .05, 0x6e4a2e, 0, .38, 0); for (const s of [-1, 1]) { const l = ball(g, .14, 0x8fd05a, s * .15, .4, 0); l.scale.set(1.3, .3, .7); } return g; },
  bubbleberry() { const g = new THREE.Group(), m = mat(0x8fe8ff, { rough: .05, alpha: .6, glow: 0x20b8ff, power: .6 }); for (const [x, y, z, r] of [[0, 0, 0, .25], [.24, .1, .06, .16], [-.23, .06, .08, .18], [.06, .27, .02, .15], [-.08, -.25, .06, .14], [.18, -.2, -.05, .12]]) { ball(g, r, m, x, y, z); ball(g, r * .24, 0xffffff, x + r * .4, y + r * .45, z + r * .7); } ball(g, .09, 0xff7ac0, 0, 0, 0); return g; },
  cometberry() { const g = new THREE.Group(); ball(g, .27, mat(0xff6a3a, { rough: .25, glow: 0xff3a00, power: .7 }), 0, -.05, .05); for (let i = 0; i < 6; i++) { const a = i * 1.047; ball(g, .06, 0xffe88a, Math.sin(a) * .2, -.05 + Math.cos(a) * .2, .22); } for (let i = 0; i < 5; i++) { const c = cone(g, .13 - i * .012, .62 - Math.abs(i - 2) * .12, mat(i % 2 ? 0xffe27a : 0x6fe8ff, { glow: i % 2 ? 0xffa51f : 0x20a8ff, power: .9 }), (i - 2) * .11, .36, -.06, 5); c.rotation.z = -(i - 2) * .22; } return g; },
  starfruit() { const g = new THREE.Group(), m = mat(0xffdc3a, { rough: .25, glow: 0xffa51f, power: .7 }); ball(g, .2, m, 0, 0, 0).scale.z = .8; for (let i = 0; i < 5; i++) { const a = i * 1.257, c = cone(g, .17, .42, m, Math.sin(a) * .26, Math.cos(a) * .26, 0, 5); c.rotation.z = -a; c.scale.z = .8; } for (const s of [-1, 1]) ball(g, .035, 0x3a2a10, s * .08, .03, .17); const l = ball(g, .13, 0x6fd06a, .1, .5, 0); l.scale.set(1.2, .35, .6); l.rotation.z = .4; return g; },
  equatorfruit() { const g = new THREE.Group(), m = mat(0xffa52e, { rough: .3, glow: 0xb04a00, power: .6 }); ball(g, .34, m, 0, 0, 0); const line = ball(g, .345, mat(0xffffff, { glow: 0xffe27a, power: .6 }), 0, 0, 0); line.scale.set(1.02, .16, 1.02); for (const s of [-1, 0, 1]) { const l = ball(g, .14, 0x4fb04a, s * .14, .42, 0); l.scale.set(.5, 1.3, .3); l.rotation.z = -s * .8; } return g; },
};
export const berry = () => { const g = new THREE.Group(); ball(g, .32, mat(0xff5277, { rough: .2, glow: 0x8a1230 }), 0, 0, 0); for (const s of [-1, 1]) { const l = ball(g, .16, 0x76d06a, s * .13, .32, 0); l.scale.set(1.2, .35, .7); } return g; };
