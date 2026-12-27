// The enemies of the new galaxy. Every model faces +z and stands on y = 0.
import * as THREE from 'three';
import { box, ball, rock, cone, pivot, eyes, mat } from './models.js';
import { SIDES, beast, flyer, fish, insect, ears, feelers, grow, rigged } from './creatures.js';
import { unicorn, RAINBOW } from './growers.js';

const ICE = (color = 0xbfeaff, power = .45) => mat(color, { rough: .12, glow: 0x2a90d0, power });
/** Spikes over the back, pointing up and backwards. */
const spines = (b, n, color, w, h, l, size) => { for (let i = 0; i < n; i++) { const a = (i % 7 - 3) * .42, z = l / 2 - (i / n) * l; cone(b, size * .22, size, i % 2 ? color : 0xf0dfc0, Math.sin(a) * w * .55, h * .35 + Math.cos(a) * h * .35, z, 5).rotation.set(-.6, 0, -a); } };

export const newcomers = {
  // ---- Clover Moon
  caterpillar(tier) {
    const root = new THREE.Group(), g = [0x7ccf3e, 0xe0a32e, 0xc2559a][tier] ?? 0xc2559a, parts = [];
    for (let i = 5; i >= 0; i--) { const p = pivot(root, 0, .5, .5 - i * .5); ball(p, .46 - i * .025, i % 2 ? g : 0xf2f0a0); for (const k of SIDES) box(p, .14, .3, .16, 0x3a2a1c, k * .24, -.36, 0); if (i) ball(p, .09, 0xff6f9f, 0, .42, 0); parts.unshift(p); }
    const head = pivot(parts[0], 0, .1, .35); ball(head, .52, g); eyes(head, .22, .12, .42, .14); ball(head, .12, 0xff6f9f, 0, -.05, .5); feelers(head, 0x3a2a1c, .16, .6, .1);
    return grow({ root, tick(t, mv, wind) { parts.forEach((p, i) => { p.position.y = .5 + Math.max(0, Math.sin(t * 7 - i * .9)) * .22 * (.3 + mv); }); head.rotation.x = -wind * .6; parts[0].position.y += wind * .5; parts[1].position.y += wind * .25; } }, tier);
  },
  mole() {
    const m = beast({ w: 1.5, h: 1.15, l: 2.0, leg: .3, fur: 0x4a4250, dark: 0x2c2632, belly: 0x8a7a88, head: 1.0, neck: .1, snout: .7, tail: 1, extra(b, h) {
      ball(h, .24, mat(0xff7fa0, { rough: .3 }), 0, .1, 1.35); for (const k of SIDES) { ball(h, .27, mat(0x18222a, { rough: .1 }), k * .28, .32, .72); const ring = ball(h, .33, 0xffd23e, k * .28, .32, .66); ring.scale.z = .5; }
      const paws = SIDES.map(k => { const p = pivot(b, k * .85, -.2, .9); box(p, .6, .2, .6, 0xffb0b8, 0, 0, .2); for (let i = 0; i < 4; i++) cone(p, .07, .4, 0xfff6df, -.22 + i * .15, 0, .65, 5).rotation.x = Math.PI / 2; return p; });
      return (t, wind) => paws.forEach((p, i) => { p.rotation.x = Math.sin(t * 9 + i * 3) * .3 - wind * 1.1; });
    } });
    return m;
  },
  weasel: () => beast({ w: .8, h: .75, l: 2.9, leg: .55, fur: 0xb0683a, dark: 0x6a3a20, belly: 0xfff0d8, eye: 0xd8281c, head: .85, neck: .6, snout: .5, tail: 6, extra(b, h, { s }) { ears(h, s, 0x6a3a20, .24, .26, .38); box(b, .7, 1, .5, 0xb0683a, 0, .4, 1.3).rotation.x = .3; for (const k of SIDES) cone(h, .05, .2, 0xffffff, k * .14, -.24, 1.0, 4).rotation.x = Math.PI; } }),
  hedgehog() {
    const root = new THREE.Group(), b = pivot(root, 0, 1.25, 0), roll = pivot(b), shell = ball(roll, 1.25, 0x6a4a34); shell.scale.z = 1.1;
    for (let i = 0; i < 46; i++) { const y = 1 - 2 * (i + .5) / 46, r = Math.sqrt(1 - y * y), v = new THREE.Vector3(Math.sin(i * 2.4) * r, y, Math.cos(i * 2.4) * r); if (v.z > .55 || y < -.65) continue; cone(roll, .16, .95, i % 2 ? 0x3e2a1e : 0xe8d4a8, v.x * 1.4, v.y * 1.4, v.z * 1.45, 5).quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v); }
    const face = pivot(b, 0, -.15, 1.0); ball(face, .72, 0xe8c79a); const nose = cone(face, .36, .8, 0xe8c79a, 0, -.08, .75, 8); nose.rotation.x = Math.PI / 2; ball(face, .16, 0x18222a, 0, -.06, 1.15); eyes(face, .28, .2, .6, .13); for (const k of SIDES) ball(face, .2, 0x6a4a34, k * .5, .55, .1);
    const legs = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([x, z]) => box(root, .4, .5, .55, 0xe8c79a, x * .6, .25, z * .6));
    return { root, tick(t, mv, wind, dash, dt) { if (dash) roll.rotation.x += dt * 13; else roll.rotation.x *= .85; face.visible = !dash; face.position.z = 1 - wind * .7; legs.forEach((l, i) => { l.visible = !dash; l.position.y = .25 + Math.max(0, Math.sin(t * 9 + (i % 3 ? 3.1 : 0))) * .15 * mv; }); b.position.y = 1.25 - wind * .25 + Math.sin(t * 2) * .03; } };
  },

  // ---- Frozen Star and Icy Star
  snowball(tier) {
    const root = new THREE.Group(), b = pivot(root, 0, .85, 0), snow = mat(0xffffff, { rough: .85, glow: 0x9fd0ff, power: .12 }); rock(b, .85, snow, 0, 0, 0, 2);
    for (let i = 0; i < 13; i++) { const y = 1 - 2 * (i + .5) / 13, r = Math.sqrt(1 - y * y), v = new THREE.Vector3(Math.sin(i * 2.4) * r, y, Math.cos(i * 2.4) * r); if (v.z > .6) continue; cone(b, .14, .5, ICE(), v.x * .88, v.y * .88, v.z * .88, 5).quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v); }
    eyes(b, .27, .12, .76, .15); for (const k of SIDES) { const w = box(b, .32, .08, .08, 0x3a5a8a, k * .27, .42, .78); w.rotation.z = -k * .35; } cone(b, .1, .42, 0xff8a2a, 0, -.08, .98, 6).rotation.x = Math.PI / 2;
    return grow({ root, tick(t, mv, wind, dash, dt) { const q = 1 - wind * .3; b.scale.set(1 + wind * .18, q, 1 + wind * .18); b.position.y = .85 * q; b.rotation.y = dash ? b.rotation.y + dt * 14 : 0; b.rotation.z = Math.sin(t * 6) * .12; } }, tier);
  },
  iceseal(tier) { // Hops along on its flippers, and slides on its belly to attack.
    const root = new THREE.Group(), b = pivot(root, 0, .6, 0), fur = [0x8fb4e8, 0xa99cf0][tier] ?? 0xa99cf0, pale = 0xf4f8ff, dark = 0x3a4a8a; ball(b, .72, fur).scale.set(.95, .82, 1.35); ball(b, .56, pale, 0, -.16, .2).scale.set(.95, .75, 1.3);
    const neck = pivot(b, 0, .2, .62), head = pivot(neck, 0, .42, .2); ball(neck, .46, fur, 0, .1, .05); ball(head, .48, fur); for (const k of SIDES) { ball(head, .19, pale, k * .13, -.1, .4); for (let i = 0; i < 2; i++) box(head, .34, .025, .025, dark, k * .34, -.06 - i * .08, .5).rotation.z = k * (.12 - i * .25); } ball(head, .09, 0x18222a, 0, .02, .56); eyes(head, .22, .15, .4, .11);
    for (let i = 0; i < 5; i++) cone(b, .15, .62 - Math.abs(i - 1) * .1, ICE(0x9ff0ff, .7), 0, .7 - Math.max(0, i - 2) * .1, .25 - i * .26, 5).rotation.x = -.35; cone(head, .1, .34, ICE(0x9ff0ff, .7), 0, .54, .05, 5);
    const flips = SIDES.map(k => { const p = pivot(b, k * .58, -.25, .35); box(p, .62, .13, .36, dark, k * .26, -.08, 0); return [p, k]; }), tail = pivot(b, 0, -.12, -.9); for (const k of SIDES) box(tail, .28, .12, .6, dark, k * .16, 0, -.2).rotation.y = -k * .4;
    return grow({ root, tick(t, mv, wind, dash) { const hop = Math.abs(Math.sin(t * 7)) * mv; b.position.y = dash ? .52 : .6 + hop * .22; b.rotation.x = dash ? .06 : -.16 - wind * .35 + Math.sin(t * 7) * .1 * mv; neck.rotation.x = dash ? .35 : -wind * .25; flips.forEach(([p, k]) => { p.rotation.z = -k * (dash ? -.1 : .35 - hop * .6); p.rotation.y = k * (dash ? .8 : 0); }); tail.rotation.x = Math.sin(t * (dash ? 18 : 5)) * .3; } }, tier);
  },
  lemming: () => beast({ w: 1.6, h: 1.3, l: 2.0, leg: .4, fur: 0xd8a45a, dark: 0x5a3a24, belly: 0xfff4de, head: 1.15, neck: .25, snout: .35, tail: 1, extra(b, h) { for (const k of SIDES) { ball(h, .22, 0x5a3a24, k * .42, .62, 0); ball(h, .24, 0xfff4de, k * .42, -.05, .65); box(h, .15, .32, .08, 0xffffff, k * .08, -.3, 1.08); } box(b, .7, .3, 1.9, 0x5a3a24, 0, .62, 0); box(b, 1.68, .28, .5, 0x3a7ad0, 0, .1, 1.0); for (let i = 0; i < 6; i++) rock(b, .26, 0xffffff, Math.sin(i * 2.4) * .5, .7, .7 - i * .28).scale.y = .5; } }),
  frostfish: () => fish({ y: 1.9, blocks: [[1.6, .9], [2.1, .1], [1.8, -.8], [1.1, -1.7]], wide: .62, main: 0x6fc4f0, stripe: 0xa8e6ff, belly: 0xffffff, fin: ICE(0xcdf2ff, .6), eye: 0x1a3a7a, extra(b) { for (let i = 0; i < 7; i++) cone(b, .2, 1.15 - Math.abs(i - 2) * .14, ICE(), 0, 1.35 - i * .06, .9 - i * .42, 5).rotation.x = -.3; for (const k of SIDES) for (let i = 0; i < 3; i++) cone(b, .1, .6, ICE(), k * .55, -.55, .6 - i * .5, 5).rotation.x = Math.PI; box(b, .55, .12, .14, 0x2a5a9a, 0, -.35, 1.4); } }),
  icemoth: () => flyer({ y: 3.2, size: 1.3, span: 4.8, body: 0xf4f8ff, dark: ICE(0x8fd8ff, .6), belly: 0xd8ecff, wing: ICE(0xd8c8ff, .5), eye: 0x4a5aff, beak: 0, extra(b, h, tail) { for (const k of SIDES) { for (let i = 0; i < 5; i++) box(h, .3 - i * .03, .07, .08, 0x9fc8f0, k * (.3 + i * .12), .75 + i * .18, .1).rotation.z = k * .5; box(h, .07, 1.1, .07, 0x9fc8f0, k * .5, 1.05, .05).rotation.z = -k * .5; } for (let i = 0; i < 12; i++) ball(b, .3, 0xffffff, Math.sin(i * 2.4) * .55, .5 + Math.cos(i) * .12, .75 - i * .06); for (let i = 0; i < 3; i++) cone(tail, .16, 1.3, ICE(), (i - 1) * .35, 0, -1.4, 5).rotation.x = -Math.PI / 2; } }),

  // ---- Desert Planet
  gecko: tier => grow(beast({ w: .8, h: .45, l: 1.7, leg: .32, fur: [0xf0a03a, 0xe86a4a, 0x9a6ad0][tier] ?? 0x9a6ad0, dark: 0x7a3a1c, belly: 0xfff0c8, eye: 0x1a4a2a, head: .85, neck: .15, snout: .25, tail: 5, extra(b, h) { for (const k of SIDES) ball(h, .2, 0xfff0c8, k * .3, .42, .5); for (let i = 0; i < 7; i++) ball(b, .11, 0x7a3a1c, Math.sin(i * 2.4) * .26, .22, .7 - i * .22).scale.y = .5; const tongue = pivot(h, 0, -.05, .9); box(tongue, .13, .06, 1, 0xff5a7a, 0, 0, .5); return (t, wind, dash) => { tongue.scale.z = .05 + Math.max(wind * 1.4, dash ? 1.4 : 0); }; } }), tier),
  meerkat() {
    const root = new THREE.Group(), b = pivot(root, 0, .9, 0), fur = 0xd2a066, dark = 0x5a3a24; box(b, 1.1, 1.9, .9, fur, 0, .6, 0); box(b, .75, 1.5, .12, 0xfff0d8, 0, .55, .44); for (let i = 0; i < 3; i++) box(b, 1.13, .13, .5, dark, 0, .9 - i * .4, -.24);
    const head = pivot(b, 0, 1.7, .05); box(head, .95, .8, .85, fur, 0, .35, 0); const nose = cone(head, .28, .55, 0xfff0d8, 0, .22, .6, 6); nose.rotation.x = Math.PI / 2; ball(head, .1, 0x18222a, 0, .24, .88); for (const k of SIDES) { ball(head, .22, dark, k * .27, .45, .36).scale.z = .5; ball(head, .18, dark, k * .5, .72, -.1); } eyes(head, .27, .46, .46, .12, 0xffd23e);
    const legs = SIDES.map(k => { const p = pivot(b, k * .32, -.3, 0); box(p, .38, .65, .5, fur, 0, -.28, 0); box(p, .42, .16, .75, dark, 0, -.52, .14); return p; }), arms = SIDES.map(k => { const p = pivot(b, k * .58, 1.1, .2); box(p, .24, .85, .26, fur, 0, -.36, .05); box(p, .26, .18, .32, dark, 0, -.75, .1); return p; });
    const tail = pivot(b, 0, -.1, -.45); for (let i = 0; i < 4; i++) box(tail, .2, .2, .5, i === 3 ? dark : fur, 0, i * .05, -.2 - i * .4);
    return { root, tick(t, mv, wind, dash) { const q = dash ? 1.4 : mv; legs.forEach((l, i) => { l.rotation.x = Math.sin(t * (dash ? 20 : 11) + i * Math.PI) * .7 * q; }); arms.forEach((a, i) => { a.rotation.x = -.5 - wind * 1.8 + Math.sin(t * 3 + i) * .1; }); b.rotation.x = dash ? .55 : -wind * .2; head.rotation.y = Math.sin(t * 1.3) * .4 * (1 - wind); head.rotation.x = dash ? -.4 : 0; tail.rotation.y = Math.sin(t * 4) * .3; } };
  },
  cactus() {
    const root = new THREE.Group(), b = pivot(root), g = 0x4f9a4a, d = 0x377a3a, trunk = [];
    let p = pivot(b, 0, .1, 0); for (let i = 0; i < 4; i++) { box(p, 1.7 - i * .12, 1.1, 1.5 - i * .1, i % 2 ? d : g, 0, .55, 0); for (let k = 0; k < 10; k++) { const a = k / 10 * 6.283; cone(p, .05, .36, 0xfff6df, Math.sin(a) * .9, .25 + (k % 3) * .3, Math.cos(a) * .8, 4).rotation.set(Math.cos(a) * 1.5, 0, -Math.sin(a) * 1.5); } trunk.push(p); p = pivot(p, 0, 1, 0); }
    const face = trunk[2]; eyes(face, .36, .65, .7, .17); for (const k of SIDES) { const w = box(face, .45, .12, .1, 0x1f4a24, k * .36, .98, .72); w.rotation.z = -k * .4; } box(face, .7, .2, .12, 0x1f3a20, 0, .15, .74);
    for (let i = 0; i < 6; i++) { const a = i * 1.047; ball(p, .24, i % 2 ? 0xff5a9a : 0xff9ac0, Math.sin(a) * .28, .18, Math.cos(a) * .28).scale.y = .6; } ball(p, .18, 0xffe27a, 0, .28, 0);
    const arms = SIDES.map(k => { const q = pivot(trunk[1], k * .8, .7, 0); box(q, .9, .6, .6, g, k * .4, 0, 0); box(q, .62, 1.3, .62, d, k * .85, .55, 0); cone(q, .06, .4, 0xfff6df, k * .85, 1.4, 0, 4); return [q, k]; });
    return { root, tick(t, mv, wind) { trunk.forEach((q, i) => { q.rotation.z = Math.sin(t * 2.2 - i * .5) * .06 * (1 + mv); q.rotation.x = i ? -wind * .1 : 0; }); arms.forEach(([q, k]) => { q.rotation.z = k * (wind * .7 + Math.sin(t * 3) * .1); }); b.position.y = Math.abs(Math.sin(t * 6)) * .18 * mv; } };
  },
  dustdevil() {
    const root = new THREE.Group(), b = pivot(root), rings = [];
    for (let i = 0; i < 9; i++) { const r = .45 + i * .2, p = pivot(b, 0, .3 + i * .5, 0), m = mat(i % 2 ? 0xd8a860 : 0xf0cf90, { rough: 1, alpha: .82 }); for (let k = 0; k < 7; k++) { const a = k / 7 * 6.283; box(p, r * .85, .36, .22, m, Math.sin(a) * r, 0, Math.cos(a) * r).rotation.y = a; } rings.push(p); }
    const face = pivot(b, 0, 3.4, 2.2), hot = mat(0xffe27a, { glow: 0xffa51f, power: 2 }); for (const k of SIDES) { const e = box(face, .55, .3, .16, hot, k * .5, .3, 0); e.rotation.z = k * .4; cone(face, .22, 1, 0x8a4a24, k * .85, 1.35, -1.2, 5).rotation.z = -k * .4; } for (let i = 0; i < 5; i++) cone(face, .13, .34, 0xfff6df, -.5 + i * .25, -.35, 0, 4).rotation.x = Math.PI;
    for (let i = 0; i < 8; i++) rock(rings[2 + i % 6], .2, 0x9a6a3a, Math.sin(i * 2.4) * (1.3 + i * .1), 0, Math.cos(i * 2.4) * (1.3 + i * .1), 0);
    return { root, tick(t, mv, wind) { rings.forEach((p, i) => { p.rotation.y = t * (7 - i * .35) * (1 + wind); p.position.x = Math.sin(t * 2.4 - i * .5) * .05 * i; p.scale.setScalar(1 + wind * .18); }); face.position.x = rings[6].position.x; face.position.y = 3.4 + Math.sin(t * 3) * .1; } };
  },

  // ---- Fossil Planet
  trilobite: tier => grow(insect({ y: .42, legs: 0x3a2a20, extra(b) {
    for (let i = 0; i < 6; i++) { const w = 1.35 - i * .14; box(b, w, .34 - i * .02, .32, i % 2 ? 0x8a5a3a : 0xb07a4a, 0, .05, .3 - i * .27); box(b, w * .3, .42 - i * .03, .3, 0xd8a86a, 0, .08, .3 - i * .27); }
    const h = ball(b, .74, 0x8a5a3a, 0, .02, .55); h.scale.set(1.05, .42, .62); eyes(b, .32, .3, .82, .13, 0xffd23e); for (const k of SIDES) cone(b, .1, .9, 0x6a4028, k * .72, 0, .05, 5).rotation.x = -1.6; feelers(b, 0x3a2a20, .2, .25, 1.05);
  } }), tier),
  dimetrodon: () => beast({ w: .9, h: .7, l: 2.1, leg: .42, fur: 0x9a5a3a, dark: 0x5a3020, belly: 0xf0d0a0, eye: 0xffd23e, head: .85, neck: .2, snout: .6, tail: 5, extra(b, h) {
    for (let i = 0; i < 9; i++) { const q = 1 - ((i - 4) / 5) ** 2, tall = .35 + q * 1.35, z = .95 - i * .24; box(b, .09, tall, .25, i % 2 ? 0xe85a3a : 0xffa04a, 0, .3 + tall / 2, z); cone(b, .06, .3, 0x5a3020, 0, .42 + tall, z, 4); }
    for (let i = 0; i < 3; i++) for (const k of SIDES) cone(h, .05, .22, 0xffffff, k * .2, -.2, .75 + i * .16, 4).rotation.x = Math.PI;
  } }),
  woolrhino: () => beast({ w: 1.35, h: 1.25, l: 2.1, leg: .6, fur: 0x8a6448, dark: 0x4a3020, belly: 0xc09a70, head: .95, neck: .15, snout: .65, tail: 1, extra(b, h, { s }) {
    ears(h, s, 0x4a3020, .2, .28); cone(h, .17, 1.25, 0xe9dfc0, 0, .7, 1.15, 7).rotation.x = .3; cone(h, .12, .5, 0xe9dfc0, 0, .6, .7, 7);
    for (let i = 0; i < 20; i++) { const k = i % 2 ? 1 : -1; cone(b, .2, .75, i % 3 ? 0x6e4c34 : 0x8a6448, k * .66, -.4, .95 - (i >> 1) * .21, 4).rotation.x = Math.PI; } for (let i = 0; i < 6; i++) rock(b, .34, 0x6e4c34, Math.sin(i * 2.4) * .3, .62, .8 - i * .3).scale.y = .6;
  } }),
  dodo() {
    const root = new THREE.Group(), b = pivot(root, 0, 1.3, 0), grey = 0x8a94a4, dark = 0x5a6474, down = 0xe8ecf0, gold = 0xf0c040; ball(b, 1.0, grey).scale.set(1, .95, 1.15); ball(b, .78, down, 0, -.1, .42).scale.set(.95, 1, .9);
    const neck = pivot(b, 0, .6, .6); box(neck, .5, .9, .5, grey, 0, .3, .08); const head = pivot(neck, 0, .95, .15); ball(head, .5, grey); ball(head, .36, down, 0, -.02, .26); eyes(head, .28, .14, .4, .12, 0xd8281c);
    const top = pivot(head, 0, 0, .42); box(top, .36, .3, .6, gold, 0, .02, .22); cone(top, .2, .46, dark, 0, -.1, .56, 5).rotation.x = Math.PI; const jaw = pivot(head, 0, -.16, .4); box(jaw, .28, .12, .5, 0xd89a2a, 0, 0, .2); for (let i = 0; i < 3; i++) cone(head, .09, .4, dark, (i - 1) * .14, .55, -.1, 4).rotation.x = -.4;
    const wings = SIDES.map(k => { const p = pivot(b, k * .9, .2, .1); for (let i = 0; i < 3; i++) box(p, .14, .55 - i * .1, .3, i % 2 ? down : dark, k * .05, -.2, -.24 * i); return [p, k]; }), legs = SIDES.map(k => { const p = pivot(b, k * .42, -.75, 0); box(p, .2, .55, .2, gold, 0, -.18, 0); box(p, .46, .14, .62, gold, 0, -.48, .14); return p; });
    const tail = pivot(b, 0, .35, -1.05); for (let i = 0; i < 5; i++) { const a = i * 1.257; ball(tail, .26, down, Math.sin(a) * .2, .1 + Math.cos(a) * .2, -.1); }
    return { root, tick(t, mv, wind, dash) { legs.forEach((l, i) => { l.rotation.x = dash ? -.6 : Math.sin(t * 11 + i * Math.PI) * .7 * mv; }); wings.forEach(([p, k]) => { p.rotation.z = k * (.15 + (dash || wind > .1 ? Math.abs(Math.sin(t * 22)) * 1.3 : Math.sin(t * 4) * .1)); }); b.position.y = 1.3 - wind * .3; b.rotation.z = Math.sin(t * 11) * .08 * mv; neck.rotation.x = -wind * .5 + (dash ? .5 : Math.sin(t * 5) * .08); jaw.rotation.x = Math.max(wind, dash ? 1 : 0) * .55; } };
  },
  saber: () => beast({ w: 1.15, h: 1.1, l: 2.3, leg: .9, fur: 0xd89a4a, dark: 0x6a4020, belly: 0xfff0d4, eye: 0x3ad06a, head: 1.05, neck: .5, snout: .5, tail: 2, extra(b, h, { s }) {
    ears(h, s, 0x6a4020, .26, .3, .38); for (const k of SIDES) { cone(h, .12, 1.0, 0xfffbe8, k * .22, -.6, 1.1, 7).rotation.x = Math.PI + .12; box(h, .3, .5, .35, 0xfff0d4, k * .5, -.1, .35); }
    for (let i = 0; i < 5; i++) for (const k of SIDES) box(b, .08, .65, .15, 0x6a4020, k * .56, .22, .9 - i * .42).rotation.x = .2; box(b, 1.35, 1.0, .75, 0xd89a4a, 0, .28, .85); for (let i = 0; i < 3; i++) box(h, .5 - i * .1, .08, .1, 0x6a4020, 0, .55, .5 - i * .22);
  } }),
  mammoth: () => beast({ w: 2.0, h: 1.9, l: 2.8, leg: 1.25, fur: 0x7a4a2e, dark: 0x4a2a1a, belly: 0x9a6a44, eye: 0xffb52e, head: 1.5, neck: .75, snout: .2, tail: 2, extra(b, h) {
    ball(h, .78, 0x5e3822, 0, .85, .2).scale.y = .8; ball(b, 1.05, 0x6a4028, 0, .75, .55).scale.set(.9, .8, 1);
    for (let i = 0; i < 26; i++) { const k = i % 2 ? 1 : -1; cone(b, .3, 1.3, i % 3 ? 0x5e3822 : 0x7a4a2e, k * .98, -.65, 1.3 - (i >> 1) * .22, 4).rotation.x = Math.PI; } for (const k of SIDES) box(h, .2, .85, .75, 0x5e3822, k * .92, .1, 0).rotation.z = k * .15;
    for (const k of SIDES) { let q = pivot(h, k * .5, -.35, .85); q.rotation.set(.75, k * .35, 0); for (let i = 0; i < 9; i++) { box(q, .28 - i * .02, .28 - i * .02, .4, 0xfff6df, 0, 0, .14); q = pivot(q, 0, 0, .27); q.rotation.set(-.22, -k * .11, 0); } } // Long tusks that curve down, forward and up.
    const links = []; let p = pivot(h, 0, -.1, 1.05); for (let i = 0; i < 7; i++) { box(p, .52 - i * .045, .42, .48 - i * .04, i % 2 ? 0x5e3822 : 0x7a4a2e, 0, -.18, 0); links.push(p); p = pivot(p, 0, -.34, 0); }
    return (t, wind, dash) => links.forEach((q, i) => { q.rotation.x = (i ? -.1 : -.05) - wind * .42 - (dash ? .2 : 0) + Math.sin(t * 2 - i * .5) * .07; });
  } }),

  // ---- Jungle Planet
  treefrog(tier) {
    const root = new THREE.Group(), b = pivot(root, 0, .55, 0), c = [0x4fd048, 0x3fb8f0, 0xff7a3a][tier] ?? 0xff7a3a, belly = 0xfff6c8, foot = 0xff8a2a; ball(b, .62, c).scale.set(1.05, .8, 1.15); ball(b, .5, belly, 0, -.14, .14).scale.set(1, .75, 1.05);
    const head = pivot(b, 0, .28, .42); ball(head, .5, c).scale.set(1.15, .75, .9); box(head, .74, .05, .06, 0x2a4a24, 0, -.1, .42); const lids = SIDES.map(k => { ball(head, .21, c, k * .33, .34, .08); const e = ball(head, .17, 0xff3a3a, k * .35, .36, .17); ball(head, .08, 0x18222a, k * .37, .37, .3).scale.y = 1.6; return e; }); for (const k of SIDES) box(b, .1, .1, 1, 0x2f6ae0, k * .6, -.05, 0);
    const legs = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([x, z]) => { const p = pivot(b, x * .55, -.18, z * .42); box(p, .2, .4, z < 0 ? .5 : .22, c, x * .06, -.12, 0); for (let i = 0; i < 3; i++) ball(p, .1, foot, x * .1 + (i - 1) * .14, -.32, .16); return p; });
    return grow({ root, tick(t, mv, wind, dash) { b.scale.set(1 + wind * .15, 1 - wind * .3, 1 + wind * .1); b.position.y = .55 - wind * .14; legs.forEach((l, i) => { l.rotation.x = dash ? (i < 2 ? -.9 : 1.1) : Math.sin(t * 9 + i * 2) * .3 * mv; }); lids.forEach(e => { e.scale.y = Math.sin(t * 1.7) > .97 ? .2 : 1; }); head.rotation.x = -wind * .3; } }, tier);
  },
  parrot: tier => grow(flyer({ y: 1.9, size: .62, span: 1.7, body: [0xe8343a, 0x2f8af0, 0x3fb84a][tier] ?? 0x3fb84a, dark: 0xffd23e, belly: [0xff8a4a, 0xffe04a, 0xd8f06a][tier] ?? 0xd8f06a, wing: [0x2f6ae0, 0x1f4ac0, 0xe8343a][tier] ?? 0xe8343a, eye: 0x18222a, beak: 0, extra(b, h, tail) {
    for (const k of SIDES) ball(h, .15, 0xffffff, k * .22, .16, .22).scale.x = .5; const top = cone(h, .16, .4, 0x2a2630, 0, .1, .42, 5); top.rotation.x = 2.2; for (let i = 0; i < 3; i++) cone(h, .06, .34, 0xffd23e, 0, .55, .1 - i * .13, 4).rotation.x = -.5; for (let i = 0; i < 3; i++) box(tail, .12, .06, 1.1, RAINBOW[i * 2], (i - 1) * .13, 0, -.8);
  } }), tier),
  anteater: tier => grow(beast({ w: .85, h: .8, l: 1.7, leg: .5, fur: 0x8a7a70, dark: 0x3a322e, belly: 0xe8dcc8, head: .62, neck: .1, snout: 1.05, tail: 0, extra(b, h, { s }) {
    ears(h, s, 0x3a322e, .16, .18, .42); for (const k of SIDES) { const q = box(b, .06, .3, 1.3, 0x2a2422, k * .44, .08, .3); q.rotation.x = -.35; box(b, .05, .1, 1.3, 0xffffff, k * .45, .27, .34).rotation.x = -.35; } const tongue = box(h, .07, .05, .9, 0xff6a9a, 0, -.02, 1.7);
    const tails = []; let p = pivot(b, 0, .2, -.8); for (let i = 0; i < 4; i++) { box(p, .26, .7 - Math.abs(i - 1.5) * .12, .46, i % 2 ? 0x5a4c44 : 0x3a322e, 0, 0, -.2); tails.push(p); p = pivot(p, 0, .03, -.38); }
    return (t, wind, dash) => { tongue.position.z = 1.35 + Math.max(wind, dash ? 1 : 0) * .55; tails.forEach((q, i) => { q.rotation.y = Math.sin(t * 4 - i * .6) * .2; }); };
  } }), tier),
  jaguar: () => beast({ w: 1.15, h: 1.0, l: 2.4, leg: .85, fur: 0xf0a838, dark: 0x3a2618, belly: 0xfff0d0, eye: 0x4fe06a, head: 1.05, neck: .45, snout: .42, tail: 6, extra(b, h, { s }) {
    ears(h, s, 0x3a2618, .26, .26, .38); for (const k of SIDES) cone(h, .07, .34, 0xffffff, k * .2, -.3, 1.0, 5).rotation.x = Math.PI;
    for (let i = 0; i < 16; i++) { const k = i % 2 ? 1 : -1; ball(b, .15, 0x3a2618, k * .56, .3 - ((i >> 1) % 3) * .28, 1.0 - (i >> 1) * .29).scale.x = .3; } for (let i = 0; i < 9; i++) ball(b, .14, 0x3a2618, ((i % 3) - 1) * .32, .49, .9 - i * .23).scale.y = .3; for (let i = 0; i < 3; i++) ball(h, .1, 0x3a2618, (i - 1) * .24, .52, .3).scale.y = .3;
  } }),
  harpy: () => flyer({ y: 3.1, size: 1.3, span: 4.5, body: 0x5a6272, dark: 0x2a2e3a, belly: 0xf4f6fa, wing: 0x76808f, eye: 0xffa01c, beak: 0x2a2630, extra(b, h) {
    box(h, 1.16, .84, .6, 0xd4dae4, 0, .2, .02); for (let i = 0; i < 7; i++) { const a = (i - 3) * .32; cone(h, .14, 1.0, i % 2 ? 0x2a2e3a : 0x9aa4b4, Math.sin(a) * .5, .75 + Math.cos(a) * .25, -.25, 4).rotation.set(-.35, 0, -a); } box(b, 1.36, .3, .7, 0x2a2e3a, 0, .45, .55); for (const k of SIDES) for (let i = 0; i < 3; i++) cone(b, .09, .5, 0xffc93c, k * .32 + (i - 1) * .16, -1.3, .1, 4).rotation.x = Math.PI;
  } }),
  cobra() {
    const root = new THREE.Group(), g = [0x2f9a5a, 0x1f6a44], gold = mat(0xffd23e, { rough: .3, glow: 0xffa51f, power: .4 }), segs = [];
    for (let i = 0; i < 26; i++) { const a = i * .5, r = 1.75 - i * .035; ball(root, .52 - (i < 5 ? (5 - i) * .08 : 0), g[i % 2], Math.sin(a) * r, .4 + i * .035, Math.cos(a) * r - .4).scale.y = .8; }
    for (let i = 0; i < 7; i++) { const p = pivot(root, 0, 1 + i * .5, 0); ball(p, .58 - i * .02, g[i % 2]).scale.y = .7; box(p, .5, .3, .14, i % 2 ? 0xf0e4a0 : 0xd8c070, 0, 0, .5); segs.push(p); }
    const hood = pivot(root, 0, 4, .1); const back = ball(hood, 1.15, g[1], 0, 0, -.1); back.scale.set(1.15, 1.2, .24); const front = ball(hood, .95, 0xf0e4a0, 0, -.02, .02); front.scale.set(1.12, 1.2, .24); for (let i = 0; i < 4; i++) box(hood, .9 - i * .14, .09, .1, g[1], 0, .4 - i * .32, .27); for (const k of SIDES) ball(hood, .2, gold, k * .82, .3, .14).scale.z = .4;
    const head = pivot(hood, 0, .82, .3); box(head, .92, .5, 1.1, g[0], 0, .12, .25); eyes(head, .32, .28, .66, .13, 0xff3a2a); for (let i = 0; i < 5; i++) cone(head, .1, .42, gold, (i - 2) * .19, .52, .1 - Math.abs(i - 2) * .03, 4); const jaw = pivot(head, 0, -.12, -.1); box(jaw, .76, .16, .95, 0xf0e4a0, 0, -.06, .42); for (const k of SIDES) cone(head, .07, .42, 0xffffff, k * .26, -.28, .7, 6).rotation.x = Math.PI; const tongue = box(jaw, .08, .04, .7, 0xe23b5a, 0, .06, .95);
    return { root, tick(t, mv, wind, dash) { segs.forEach((p, i) => { p.position.x = Math.sin(t * 2 - i * .4) * .05 * i; p.position.z = Math.sin(i * .9) * .18 - wind * i * .1; }); hood.position.x = segs[6].position.x; hood.position.z = .1 - wind * .6 + (dash ? .5 : 0); hood.scale.x = 1 + Math.max(wind, dash ? 1 : 0) * .25; hood.rotation.x = -wind * .25 + (dash ? .3 : 0); jaw.rotation.x = Math.max(wind, dash ? 1.2 : 0) * .55; tongue.position.z = .8 + Math.sin(t * 9) * .2; } };
  },

  // ---- Rainbow Cloud
  cloudlamb: tier => grow(beast({ w: 1.0, h: .85, l: 1.4, leg: .45, fur: 0xffffff, dark: 0x7a6aa8, belly: 0xf0e4ff, head: .75, neck: .3, snout: .3, tail: 0, extra(b, h, { s }) {
    const wool = [0xffffff, 0xffe0f0, 0xe0f0ff][tier] ?? 0xe0f0ff; for (let i = 0; i < 20; i++) { const y = 1 - 2 * (i + .5) / 20, r = Math.sqrt(1 - y * y); ball(b, .36, i % 3 ? wool : 0xffffff, Math.sin(i * 2.4) * r * .55, y * .48 + .05, Math.cos(i * 2.4) * r * .7); }
    for (let i = 0; i < 3; i++) ball(h, .24, wool, (i - 1) * .24, .46, .08); ears(h, s, 0xffb8d8, .3, .16, .62); ball(b, .26, wool, 0, .2, -.9);
  } }), tier),
  butterfly: tier => grow(flyer({ y: 1.9, size: .5, span: .4, body: 0x5a4a8a, dark: 0x5a4a8a, belly: 0xffe9a8, wing: 0x5a4a8a, eye: 0x18222a, beak: 0, extra(b, h) {
    feelers(h, 0x3a2a5a, .1, .6, .05); const [c, d] = [[0xff7ac0, 0xffd23e], [0x4fc4ff, 0xff8fd0], [0xa26cff, 0x7affc8]][tier] ?? [0xa26cff, 0x7affc8], m = mat(c, { glow: c, power: .4 }), e = mat(d, { glow: d, power: .6 });
    const wings = SIDES.map(k => { const p = pivot(b, k * .22, .15, 0); for (const [x, z, r] of [[.85, .35, .85], [.65, -.6, .6]]) { ball(p, r, m, k * x, 0, z).scale.y = .07; ball(p, r * .45, e, k * x * 1.1, .03, z).scale.y = .12; } return [p, k]; });
    return (t, wind, dash) => wings.forEach(([p, k]) => { p.rotation.z = k * (.35 + Math.sin(t * (dash ? 20 : 10)) * .75 + wind * .3); });
  } }), tier),
  jackalope: () => beast({ w: 1.3, h: 1.15, l: 1.7, leg: .65, fur: 0xb88ae0, dark: 0x6a4aa0, belly: 0xfff0fa, eye: 0xffd23e, head: 1.05, neck: .55, snout: .35, tail: 0, extra(b, h) {
    const gold = mat(0xffd23e, { rough: .3, glow: 0xffa51f, power: .5 }); ball(b, .38, 0xffffff, 0, .3, -1.0); ball(h, .13, 0xff7ab0, 0, .12, 1.15); for (const k of SIDES) { box(h, .1, .24, .08, 0xffffff, k * .06, -.24, 1.05); for (const z of [.9, -.75]) ball(b, .4, 0xb88ae0, k * .55, -.3, z * .8); }
    const long = SIDES.map(k => { const p = pivot(h, k * .3, .5, -.1); box(p, .3, 1.35, .16, 0xb88ae0, 0, .6, 0); box(p, .17, 1.05, .05, 0xffb0d4, 0, .6, .09); return [p, k]; });
    for (const k of SIDES) { const a = pivot(h, k * .16, .5, .22); a.rotation.z = -k * .5; box(a, .13, 1.3, .13, gold, 0, .6, 0); for (let i = 0; i < 3; i++) { const q = pivot(a, 0, .4 + i * .36, 0); q.rotation.z = k * (i % 2 ? 1.0 : -1.0); cone(q, .08, .55, gold, 0, .27, 0, 5); } cone(a, .09, .35, gold, 0, 1.38, 0, 5); }
    return (t, wind, dash) => long.forEach(([p, k]) => { p.rotation.z = -k * (.55 + Math.sin(t * 3) * .06); p.rotation.x = -.35 - wind * .5 - (dash ? .9 : 0); });
  } }),
  pegasus: () => beast({ w: 1.15, h: 1.15, l: 2.3, leg: 1.25, fur: 0xdfeaff, dark: 0x3f5ab8, belly: 0xffffff, eye: 0xffd23e, head: .9, neck: 1.25, snout: .65, tail: 0, extra(b, h, { s }) {
    const bolt = mat(0xffe04a, { glow: 0xffb51f, power: 1 }); box(b, .62, 1.4, .7, 0xdfeaff, 0, .75, .95).rotation.x = .3; ears(h, s, 0xdfeaff, .2, .38, .3);
    for (let i = 0; i < 8; i++) box(h, .26, .34, .42, i % 2 ? 0x3f5ab8 : 0x6f9aff, 0, .55 - i * .24, -.3 - i * .06); const tail = pivot(b, 0, .35, -1.15); for (let i = 0; i < 5; i++) box(tail, .34 - i * .03, .42, .3, i % 2 ? 0x3f5ab8 : 0x6f9aff, 0, -i * .32, -.15 - i * .1);
    for (const k of SIDES) for (let i = 0; i < 3; i++) box(b, .06, .42, .16, bolt, k * .6, .3 - i * .3, -.55 + (i % 2) * .16).rotation.x = i % 2 ? -.6 : .6;
    const wings = SIDES.map(k => { const p = pivot(b, k * .5, .5, .2); for (let i = 0; i < 6; i++) box(p, .52, .1, 1.35 - i * .14, i % 2 ? 0xffffff : 0x9fc0ff, k * (.26 + i * .46), 0, -i * .16); for (let i = 0; i < 5; i++) cone(p, .1, .5, bolt, k * (.5 + i * .46), 0, -.85 - i * .08, 4).rotation.x = -Math.PI / 2; return [p, k]; });
    return (t, wind, dash) => { wings.forEach(([p, k]) => { p.rotation.z = k * (.5 + Math.sin(t * (wind > .1 || dash ? 11 : 4)) * .45 + wind * .35); }); tail.rotation.x = Math.sin(t * 3) * .15 - (dash ? .7 : 0); };
  } }),
  stormunicorn: () => rigged(unicorn(2, { colors: { fur: 0x3a3560, dark: 0x1a1634, belly: 0x5a5490 }, mane: [0x7a4aff, 0x4fc4ff, 0xb48aff], glow: 0x6fe3ff })),

  // ---- Equator Line
  kangaroo() {
    const root = new THREE.Group(), b = pivot(root, 0, 1.0, 0), fur = 0xc47a48, dark = 0x6a3a20, belly = 0xffe6c4; box(b, .9, 1.1, .85, fur, 0, .1, -.05); box(b, .7, .9, .65, fur, 0, .85, .15); box(b, .6, .75, .12, belly, 0, .15, .4); box(b, .66, .1, .16, dark, 0, .38, .42);
    const joey = pivot(b, 0, .5, .45); ball(joey, .2, fur); for (const k of SIDES) cone(joey, .07, .24, fur, k * .1, .24, 0, 4); eyes(joey, .08, .03, .17, .04);
    const head = pivot(b, 0, 1.45, .3); box(head, .6, .55, .6, fur, 0, 0, 0); box(head, .4, .34, .45, belly, 0, -.06, .42); ball(head, .09, 0x18222a, 0, .04, .66); eyes(head, .22, .1, .3, .1); for (const k of SIDES) { const e = box(head, .18, .62, .1, fur, k * .24, .55, -.08); e.rotation.z = -k * .28; }
    const legs = SIDES.map(k => { const p = pivot(b, k * .42, -.2, -.05); box(p, .34, .75, .6, fur, 0, -.15, 0); box(p, .26, .22, 1.15, dark, 0, -.68, .25); return p; }), arms = SIDES.map(k => { const p = pivot(b, k * .4, 1.0, .35); box(p, .18, .55, .2, fur, 0, -.22, .05); ball(p, .2, 0xe8365a, 0, -.55, .1); return p; });
    const tails = []; let p = pivot(b, 0, -.25, -.45); for (let i = 0; i < 4; i++) { box(p, .4 - i * .07, .38 - i * .07, .55, fur, 0, 0, -.22); tails.push(p); p = pivot(p, 0, -.06, -.45); }
    return { root, tick(t, mv, wind, dash) { const up = dash ? 1 : 0; b.rotation.x = up * .35 - wind * .15; b.position.y = 1 - wind * .3; legs.forEach(l => { l.rotation.x = up * .9 - wind * .3; }); arms.forEach((a, i) => { a.rotation.x = -.9 + Math.sin(t * 9 + i * 3) * .35; }); tails.forEach((q, i) => { q.rotation.x = (i ? .05 : .15) - up * .15; q.rotation.y = Math.sin(t * 3 - i * .5) * .1; }); joey.position.y = .5 + Math.sin(t * 5) * .04; } };
  },
  camel: () => beast({ w: 1.5, h: 1.4, l: 2.7, leg: 1.5, fur: 0xd8a868, dark: 0x8a5a34, belly: 0xf4dcb0, head: .95, neck: 1.7, snout: .7, tail: 2, extra(b, h, { s }) { for (const z of [.55, -.6]) { const p = ball(b, .75, 0xd8a868, 0, .75, z); p.scale.set(.85, 1.15, .75); rock(b, .32, 0x8a5a34, 0, 1.55, z).scale.y = .6; } for (let i = 0; i < 4; i++) box(b, .6, .55, .62, 0xd8a868, 0, .45 + i * .36, 1.0 + i * .1); box(b, 1.62, .9, .6, 0xc2305a, 0, .18, 0); box(b, 1.66, .16, .64, 0xffd23e, 0, -.22, 0); ears(h, s, 0x8a5a34, .18, .24, .45); box(h, .9, .3, .8, 0x2a4a8a, 0, .72, .3); box(h, .95, .08, .55, 0x18222a, 0, .6, .85); ball(h, .13, 0xffd23e, 0, .76, .74); } }),
  vulture: () => flyer({ y: 3.1, size: 1.25, span: 4.4, body: 0x3e3440, dark: 0x241c28, belly: 0x6a5a68, wing: 0x54465a, eye: 0xffc21c, beak: 0xf0c060, extra(b, h) { for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; ball(h, .26, 0xf4ece0, Math.sin(a) * .5, -.35 + Math.cos(a) * .12, -.1 + Math.cos(a) * .4); } box(h, 1.0, .5, .9, 0xf08a8a, 0, .42, .05); for (let i = 0; i < 5; i++) cone(h, .12, .5, mat(0xffd23e, { glow: 0xffa51f, power: .6 }), (i - 2) * .2, 1.0 - Math.abs(i - 2) * .04, 0, 4); ball(h, .1, 0xff4a7a, 0, .82, .42); } }),
  sandworm() {
    const root = new THREE.Group(), segs = [], c = [0xd8a05a, 0xb87a40];
    for (let i = 0; i < 9; i++) { const r = 1.35 - i * .02, p = pivot(root, 0, .3 + i * .72, 0); ball(p, r, c[i % 2]).scale.y = .52; if (i % 2) for (let k = 0; k < 6; k++) { const a = k * 1.047 + i; cone(p, .16, .6, 0x7a4424, Math.sin(a) * r * .95, 0, Math.cos(a) * r * .95, 4).rotation.set(Math.cos(a) * 1.3, 0, -Math.sin(a) * 1.3); } segs.push(p); }
    const head = pivot(root, 0, 6.6, 0); ball(head, 1.4, c[0]).scale.z = 1.15; ball(head, 1.02, 0x5a1424, 0, 0, .78); for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + ring * .26, r = 1.0 - ring * .34; cone(head, .13, .55, 0xfff6df, Math.sin(a) * r, Math.cos(a) * r, 1.45 + ring * .15, 4).rotation.set(-Math.cos(a) * .7 + Math.PI / 2, 0, Math.sin(a) * .7); }
    const jaws = [0, 1, 2].map(i => { const a = i * 2.094, p = pivot(head, Math.sin(a) * 1.05, Math.cos(a) * 1.05, .9); p.rotation.z = -a; box(p, .9, .5, 1.3, c[1], 0, .1, .5); cone(p, .2, .7, 0xfff6df, 0, 0, 1.3, 5).rotation.x = Math.PI / 2; return p; }); eyes(head, .95, .75, .75, .2, 0xff4a3a);
    for (let i = 0; i < 12; i++) rock(root, .55, i % 2 ? 0xe8c07a : 0xd0a05a, Math.sin(i * .524) * 1.7, .1, Math.cos(i * .524) * 1.7, 0);
    return { root, tick(t, mv, wind) { segs.forEach((p, i) => { p.position.x = Math.sin(t * 1.8 - i * .45) * .09 * i; p.position.z = Math.max(0, i - 3) ** 2 * .06 - wind * i * .12; }); const s = segs[8]; head.position.set(s.position.x, 6.5 - wind * .2, s.position.z + .5); head.rotation.x = .15 - wind * .5 + Math.sin(t * 2) * .08; jaws.forEach(p => { p.rotation.x = -.25 - wind * .6 - Math.max(0, Math.sin(t * 3)) * .15; }); } };
  },
};
