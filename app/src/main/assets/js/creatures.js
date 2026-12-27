// The enemies that the dog, elephant and giraffe meet. The cat's are in models.js. Every model faces +z and stands on y = 0.
import * as THREE from 'three';
import { box, ball, rock, cone, pivot, eyes, mat, animateHero } from './models.js';
import { trex, dragon } from './growers.js';

export const SIDES = [-1, 1];
const pick = (list, tier) => list[tier] ?? list[list.length - 1];
const hot = (color = 0xff7a1a, power = 1.2) => mat(color, { glow: 0xff4a08, power });

/** Four legs. extra adds what makes the animal itself. */
export function beast({ w = 1.3, h = 1.2, l = 2.2, leg = .9, fur, dark, belly, eye = 0x18222a, head: s = 1, neck = .5, snout = .6, tail = 4, extra }) {
  const root = new THREE.Group(), b = pivot(root, 0, leg + h / 2, 0), head = pivot(b, 0, neck, l / 2), jaw = pivot(head, 0, -s * .2, s * .5);
  box(b, w, h, l, fur); box(b, w * .8, h * .25, l * .9, belly, 0, -h * .45, 0);
  box(head, s, s * .85, s * .9, fur, 0, .1, s * .3); box(head, s * .62, s * .4, snout, belly, 0, 0, s * .7 + snout / 2); box(head, s * .26, s * .16, .12, 0x2a1a1c, 0, s * .15, s * .7 + snout);
  box(jaw, s * .55, s * .16, snout, dark, 0, -s * .08, s * .2 + snout / 2); eyes(head, s * .3, s * .32, s * .75, s * .11, eye);
  const legs = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([x, z]) => { const p = pivot(b, x * (w / 2 - .12), -h * .35, z * (l / 2 - .32)), n = leg + h * .15; box(p, .42, n, .46, fur, 0, -n / 2, 0); box(p, .48, .24, .58, dark, 0, -n + .12, .06); return p; });
  const tails = []; let p = pivot(b, 0, h * .2, -l / 2); for (let i = 0; i < tail; i++) { box(p, .26, .26, .5, i === tail - 1 ? dark : fur, 0, 0, -.2); tails.push(p); p = pivot(p, 0, .05, -.4); }
  const more = extra?.(b, head, { w, h, l, s });
  return { root, tick(t, mv, wind, dash, dt) {
    const run = dash ? 1.6 : mv; legs.forEach((q, i) => { q.rotation.x = Math.sin(t * (dash ? 18 : 9) + (i % 3 ? Math.PI : 0)) * .55 * run; }); tails.forEach((q, i) => { q.rotation.y = Math.sin(t * 4 - i * .6) * .22; });
    head.rotation.x = -wind * .45 + (dash ? .3 : 0) + Math.sin(t * 2) * .04; jaw.rotation.x = Math.max(wind, dash ? .8 : 0) * .55; b.rotation.x = -wind * .12; b.position.z = -wind * .5; more?.(t, wind, dash, dt);
  } };
}
export const ears = (head, s, color, w = .3, h = .4, x = .4) => { for (const k of SIDES) box(head, w, h, .14, color, k * s * x, s * .62, .1).rotation.z = -k * .25; };
/** Curled horns made of shrinking blocks. */
const curls = (head, s, color) => { for (const k of SIDES) for (let i = 0; i < 7; i++) { const a = i * .75; box(head, .34 - i * .025, .34 - i * .025, .3, color, k * (s * .5 + .12 + i * .03), s * .4 + Math.cos(a) * .42, -.1 - Math.sin(a) * .42).rotation.x = -a; } };

/** Wings, beak and feet. */
export function flyer({ y = 3, body, dark, belly, wing, eye = 0xffd23e, size = 1, span = 3, beak = 0xffb52e, extra }) {
  const root = new THREE.Group(), b = pivot(root, 0, y, 0); box(b, size, size * 1.1, size * 1.6, body); box(b, size * .75, size * .8, .2, belly, 0, -.1, size * .78);
  const head = pivot(b, 0, size * .65, size * .75); box(head, size * .85, size * .8, size * .8, body, 0, .15, .05); eyes(head, size * .26, size * .25, size * .46, size * .13, eye);
  if (beak) cone(head, size * .16, size * .5, beak, 0, .08, size * .62, 4).rotation.x = Math.PI / 2;
  const wings = SIDES.map(k => { const p = pivot(b, k * size * .45, size * .3, 0); for (let i = 0; i < 4; i++) box(p, span / 4 + .08, .1, size * (1.5 - i * .22), i % 2 ? dark : wing, k * (span / 8 + i * span / 4), 0, -i * .14); return [p, k]; });
  const tail = pivot(b, 0, 0, -size * .75); for (let i = -1; i < 2; i++) box(tail, size * .3, .1, size * 1.1, i ? dark : wing, i * size * .28, 0, -size * .5).rotation.y = -i * .25;
  for (const k of SIDES) box(b, .14, .5, .14, beak || dark, k * size * .25, -size * .75, 0);
  const more = extra?.(b, head, tail);
  return { root, tick(t, mv, wind, dash) { wings.forEach(([p, k]) => { p.rotation.z = k * (Math.sin(t * (wind ? 6 : 9)) * .5 + wind * .5); }); b.position.y = y + Math.sin(t * 2.4) * .3; b.rotation.x = -wind * .5 + (dash ? .2 : 0); tail.rotation.x = Math.sin(t * 3) * .15; head.rotation.x = wind * .3; more?.(t, wind, dash); } };
}

/** Body blocks along z: [size, z]. */
export function fish({ y = 2, blocks, main, stripe = main, belly, wide = .62, fin = main, eye = 0x18222a, extra }) {
  const root = new THREE.Group(), b = pivot(root, 0, y, 0), parts = [];
  blocks.forEach(([s, z], i) => { const d = i < blocks.length - 1 ? z - blocks[i + 1][1] + .12 : .9, g = pivot(b, 0, 0, z); box(g, s * wide, s, d, i % 2 ? stripe : main); if (belly) box(g, s * wide * .8, s * .3, d * .95, belly, 0, -s * .38, 0); parts.push(g); });
  const [s0, z0] = blocks[0], [, z1] = blocks[blocks.length - 1], tail = pivot(b, 0, 0, z1 - .4); box(tail, .16, s0 * 1.15, .8, fin, 0, 0, -.35); const top = cone(b, s0 * .4, s0 * .8, fin, 0, s0 * .85, blocks[1][1], 4); top.scale.x = .3;
  const fins = SIDES.map(k => { const p = pivot(b, k * s0 * wide * .5, -s0 * .15, blocks[1][1]); box(p, s0 * .7, .12, .6, fin, k * s0 * .4, 0, 0); return p; });
  eyes(b, s0 * wide * .38, s0 * .2, z0 + .5, s0 * .13, eye); const more = extra?.(b, s0, z0);
  return { root, tick(t, mv, wind, dash, dt) { tail.rotation.y = Math.sin(t * (dash ? 22 : 7)) * .6; fins.forEach((f, i) => { f.rotation.z = Math.sin(t * 6) * (i ? .4 : -.4); }); parts.forEach((p, i) => { p.position.x = Math.sin(t * (dash ? 14 : 4) - i * .7) * .07 * i; }); b.position.y = y + Math.sin(t * 2) * .2 - (dash ? y * .3 : 0); b.position.z = -wind * 1.1; more?.(t, wind, dash, dt); } };
}

/** Claws, stalk eyes and side legs. */
export function crusty({ shell, dark, claw = shell, w = 1.5, extra }) {
  const root = new THREE.Group(), b = pivot(root, 0, w * .42, 0); box(b, w, w * .5, w * .8, shell); box(b, w * .85, w * .16, w * .7, dark, 0, -w * .25, 0);
  for (const k of SIDES) { box(b, w * .07, w * .28, w * .07, dark, k * w * .2, w * .36, w * .32); ball(b, w * .1, 0xffffff, k * w * .2, w * .54, w * .34); ball(b, w * .055, 0x18222a, k * w * .2, w * .54, w * .42); }
  const claws = SIDES.map(k => { const p = pivot(b, k * w * .52, 0, w * .35); box(p, w * .16, w * .16, w * .45, dark, 0, 0, w * .15); const top = pivot(p, 0, .02, w * .36); box(top, w * .36, w * .2, w * .42, claw, 0, w * .1, w * .16); box(p, w * .3, w * .12, w * .38, claw, 0, -w * .08, w * .5); return [p, top, k]; });
  const legs = []; for (let i = 0; i < 6; i++) { const k = i % 2 ? 1 : -1, p = pivot(b, k * w * .48, -w * .08, (-.3 + (i >> 1) * .28) * w); box(p, w * .42, w * .1, w * .1, dark, k * w * .17, -w * .13, 0).rotation.z = -k * .75; legs.push(p); }
  const more = extra?.(b, w);
  return { root, tick(t, mv, wind, dash, dt) { legs.forEach((p, i) => { p.rotation.y = Math.sin(t * (dash ? 24 : 13) + i * 2.1) * .45 * (dash ? 1 : mv); }); claws.forEach(([p, top, k]) => { p.rotation.x = -wind * .9; p.rotation.y = k * wind * .4; top.rotation.x = -.15 - Math.max(wind, dash ? 1 : 0) * .6 - Math.max(0, Math.sin(t * 3)) * .15; }); b.position.y = w * .42 + Math.sin(t * 12) * .03 * mv; more?.(t, wind, dash, dt); } };
}

/** A see-through dome with trailing arms. */
export function jellyfish({ y, r, color, arms }) {
  const root = new THREE.Group(), b = pivot(root, 0, y, 0), skin = mat(color, { rough: .15, alpha: .82, glow: color, power: .35 }), dome = ball(b, r, skin); dome.scale.y = .72; ball(b, r * .5, mat(0xffffff, { glow: color, power: 1.1 }), 0, -r * .05, 0); eyes(b, r * .34, r * .05, r * .9, r * .13);
  const trail = []; for (let i = 0; i < arms; i++) { const a = i / arms * 6.283; let p = pivot(b, Math.sin(a) * r * .65, -r * .4, Math.cos(a) * r * .65); for (let k = 0; k < 3; k++) { box(p, r * .16, r * .5, r * .16, color, 0, -r * .22, 0); trail.push([p, i + k]); p = pivot(p, 0, -r * .45, 0); } }
  return { root, tick(t, mv, wind) { const q = Math.sin(t * 3); dome.scale.set(1 + q * .05 + wind * .15, .72 - q * .06, 1 + q * .05 + wind * .15); trail.forEach(([p, i]) => { p.rotation.x = Math.sin(t * 2.4 + i) * .18; p.rotation.z = Math.cos(t * 2 + i) * .18; }); b.position.y = y + Math.sin(t * 1.8) * .2 + wind * .3; } };
}

/** Six legs and feelers, body off the ground at y. */
export function insect({ y = .55, legs: color, extra }) {
  const root = new THREE.Group(), b = pivot(root, 0, y, 0), legs = [];
  for (let i = 0; i < 6; i++) { const k = i % 2 ? 1 : -1, p = pivot(b, k * .45, -.1, -.45 + (i >> 1) * .42); box(p, .5, .1, .1, color, k * .2, -.2, 0).rotation.z = -k * .85; legs.push(p); }
  const more = extra(b);
  return { root, tick(t, mv, wind, dash, dt) { legs.forEach((p, i) => { p.rotation.y = Math.sin(t * 14 + i * 2.1) * .5 * mv; }); b.rotation.x = -wind * .4; b.position.y = y; more?.(t, wind, dash, dt); } };
}
export const feelers = (p, color, x, y, z) => { for (const k of SIDES) { const f = box(p, .06, .55, .06, color, k * x, y, z); f.rotation.set(.6, 0, -k * .35); ball(p, .08, color, k * (x + .1), y + .24, z + .18); } };
export const grow = (m, tier) => { m.root.scale.setScalar(1 + tier * .15); return m; };

/** A quick two-legged dinosaur that leans forward. */
function runner({ fur, dark, belly, size, crest }) {
  const root = new THREE.Group(), all = pivot(root), b = pivot(all, 0, 1.0, 0); all.scale.setScalar(size); box(b, .6, .62, 1.2, fur); box(b, .44, .2, 1.0, belly, 0, -.26, .05); for (let i = 0; i < 3; i++) box(b, .63, .3, .12, dark, 0, .18, .35 - i * .34);
  const neck = pivot(b, 0, .2, .55); box(neck, .36, .7, .36, fur, 0, .3, .1).rotation.x = .25; const head = pivot(neck, 0, .72, .2); box(head, .48, .4, .55, fur, 0, 0, .05); box(head, .34, .22, .5, belly, 0, -.05, .5); eyes(head, .2, .1, .28, .09, 0xffe23a); const jaw = pivot(head, 0, -.16, .2); box(jaw, .3, .08, .5, dark, 0, 0, .28);
  if (crest) for (let i = 0; i < 4; i++) cone(head, .1, .5, dark, 0, .32 - i * .06, -.1 - i * .12, 4).rotation.x = -.7;
  const legs = SIDES.map(k => { const p = pivot(b, k * .3, -.1, -.05); box(p, .24, .85, .3, fur, 0, -.38, 0); box(p, .26, .14, .45, dark, 0, -.83, .1); return p; }), arms = SIDES.map(k => { const p = pivot(b, k * .28, -.05, .5); box(p, .12, .4, .14, dark, 0, -.15, .08); return p; });
  const tails = []; let p = pivot(b, 0, .1, -.6); for (let i = 0; i < 5; i++) { const s = .4 - i * .065; box(p, s, s, .44, i % 2 ? dark : fur, 0, 0, -.18); tails.push(p); p = pivot(p, 0, .03, -.35); }
  return { root, tick(t, mv, wind, dash) { const q = dash ? 1.3 : mv; legs.forEach((l, i) => { l.rotation.x = Math.sin(t * (dash ? 22 : 13) + i * Math.PI) * .75 * q; }); arms.forEach(a => { a.rotation.x = -.5 - wind; }); tails.forEach((s, i) => { s.rotation.y = Math.sin(t * 5 - i * .6) * .16; }); neck.rotation.x = wind * -.5 + (dash ? .5 : 0); jaw.rotation.x = Math.max(wind, dash ? 1 : 0) * .5; b.position.y = 1 - wind * .2 + Math.abs(Math.sin(t * 13)) * .06 * mv; } };
}
const triceratops = (fur, dark, frill) => beast({ w: 1.8, h: 1.5, l: 2.7, leg: .8, fur, dark, belly: 0xe8dcae, head: 1.1, neck: .25, snout: .6, tail: 4, extra(b, h) {
  const f = ball(h, 1.2, dark, 0, .5, -.15); f.scale.z = .18; const g = ball(h, .9, frill, 0, .55, -.02); g.scale.z = .18; for (let i = 0; i < 9; i++) { const a = (i - 4) * .38; cone(h, .13, .36, 0xfff2d0, Math.sin(a) * 1.2, .5 + Math.cos(a) * 1.2, -.15, 5).rotation.z = -a; }
  for (const k of SIDES) cone(h, .15, 1.25, 0xfff2d0, k * .36, .85, 1.0, 7).rotation.x = .9; cone(h, .13, .5, 0xfff2d0, 0, .42, 1.3, 7).rotation.x = .4; cone(h, .24, .4, dark, 0, -.02, 1.45, 4).rotation.x = Math.PI / 2;
} });
/** An enemy that uses a hero's body. */
export const rigged = m => ({ root: m.root, tick(t, mv, wind, dash) { animateHero(m, t, dash ? 9 : mv * 5, false, dash ? 1 : wind); } });

export const creatures = {  // ---- Dino Valley
  compy: () => runner({ fur: 0x5ac8a0, dark: 0x2a7a68, belly: 0xf0f0c0, size: .8 }),
  raptor: () => runner({ fur: 0xd8783a, dark: 0x2f4a8a, belly: 0xffe2b0, size: 1.15, crest: true }),
  ptero: () => flyer({ y: 2.6, body: 0xa8785a, dark: 0x6a4434, belly: 0xf0d8b0, wing: 0xd09a70, size: .8, span: 2.6, beak: 0xf0c060, extra(b, h) { cone(h, .14, .9, 0xe85a3a, 0, .6, -.45, 5).rotation.x = -1.1; cone(h, .12, .7, 0xf0c060, 0, .08, .85, 4).rotation.x = Math.PI / 2; } }),
  trike: () => triceratops(0x7a9a6a, 0x46603e, 0xe8a04a),
  trikemom: () => triceratops(0x8a6a9a, 0x4e3a5e, 0xff6a8a),
  rival: () => rigged(trex(2, { colors: { fur: 0x9a4a38, dark: 0x4e1f1a, belly: 0xe0b890 } })),

  // ---- Dragon Peaks
  wisp() {
    const root = new THREE.Group(), b = pivot(root, 0, 1.6, 0), m = mat(0xb48aff, { glow: 0x7a3aff, power: 1.1 }); ball(b, .55, m); eyes(b, .2, .08, .48, .12); const f = []; for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; f.push(cone(b, .2, .8, i % 2 ? m : mat(0x8af0ff, { glow: 0x2a90d0, power: 1 }), Math.sin(a) * .32, .55, Math.cos(a) * .32 - .1, 5)); }
    return { root, tick(t, mv, wind) { b.position.y = 1.6 + Math.sin(t * 3) * .2; b.scale.setScalar(1 + wind * .3); f.forEach((c, i) => { c.scale.y = 1 + Math.sin(t * 10 + i * 2) * .3; }); } };
  },
  gargoyle: () => flyer({ y: 2.1, body: 0x6a6880, dark: 0x3e3c52, belly: 0x9a98b0, wing: 0x7a7896, eye: 0xff5ad0, size: .85, span: 2, beak: 0, extra(b, h) { for (const k of SIDES) { cone(h, .1, .55, 0xe0d8f0, k * .3, .7, -.05, 5).rotation.z = -k * .5; cone(h, .05, .22, 0xffffff, k * .14, -.15, .38, 4); } } }),
  crystalbug: () => insect({ y: .6, legs: 0x3a2f6a, extra(b) { const s = ball(b, .8, mat(0x5a4aa0, { rough: .25 }), 0, .1, -.15); s.scale.set(1, .7, 1.1); for (let i = 0; i < 8; i++) { const c = cone(b, .2, .7 + (i % 3) * .3, mat(i % 2 ? 0x8af0ff : 0xff9af0, { rough: .15, glow: i % 2 ? 0x2a90d0 : 0xb03aa0, power: .8 }), Math.sin(i * 2.4) * .4, .8, -.2 + Math.cos(i * 2.4) * .5, 5); c.rotation.set(Math.cos(i * 2.4) * .4, 0, -Math.sin(i * 2.4) * .4); } box(b, .75, .5, .45, 0x3a2f6a, 0, .05, .75); eyes(b, .22, .16, .98, .12, 0xffe27a); } }),
  griffin: () => beast({ w: 1.3, h: 1.25, l: 2.3, leg: 1.1, fur: 0xd8a24a, dark: 0x7a5228, belly: 0xffffff, head: 1.05, neck: .95, snout: .3, tail: 5, extra(b, h) { const beak = cone(h, .26, .7, 0xffb52e, 0, .05, 1.2, 4); beak.rotation.x = Math.PI / 2 + .2; for (let i = 0; i < 9; i++) { const a = i * .7 - 2.8; cone(h, .24, .7, 0xffffff, Math.sin(a) * .55, .1 + Math.cos(a) * .5, -.2, 4).rotation.z = -a; } const wings = SIDES.map(k => { const p = pivot(b, k * .6, .6, .4); for (let i = 0; i < 5; i++) box(p, .62, .1, 1.6 - i * .2, i % 2 ? 0x7a5228 : 0xffffff, k * (.3 + i * .55), 0, -.2 - i * .12); return [p, k]; }); return (t, wind) => wings.forEach(([p, k]) => { p.rotation.z = k * (.45 + Math.sin(t * (wind ? 14 : 5)) * .4); }); } }),
  hydra: () => beast({ w: 1.9, h: 1.4, l: 2.5, leg: .7, fur: 0x2a8a7a, dark: 0x145048, belly: 0xc8e8a0, eye: 0xffe23a, head: .95, neck: 1.7, snout: .7, tail: 6, extra(b) { for (let i = 0; i < 4; i++) box(b, .62, .5, .6, 0x2a8a7a, 0, .5 + i * .36, 1.0 + i * .08); const more = SIDES.map(k => { const p = pivot(b, k * .65, .5, 1); for (let i = 0; i < 4; i++) box(p, .52, .5, .5, i % 2 ? 0x145048 : 0x2a8a7a, k * i * .24, i * .36, i * .08); const h = pivot(p, k * 1.0, 1.5, .4); box(h, .8, .65, .75, 0x2a8a7a); box(h, .5, .34, .6, 0xc8e8a0, 0, -.08, .6); eyes(h, .24, .16, .38, .1, 0xffe23a); for (const q of SIDES) cone(h, .08, .4, 0xffd23e, q * .25, .5, -.1, 5); return [p, k]; }); return (t, wind) => more.forEach(([p, k]) => { p.rotation.x = Math.sin(t * 2 + k) * .12 - wind * .35; p.rotation.z = Math.sin(t * 1.6 + k * 2) * .1; }); } }),
  shadow: () => rigged(dragon(2, { colors: { fur: 0x2a2438, dark: 0x15111f, belly: mat(0xb03aff, { glow: 0x7a10e0, power: 1 }) }, glow: 0xff3a6a })),  ladybug: tier => grow(insect({ y: .5, legs: 0x17110f, extra(b) {
    const shell = ball(b, .85, mat(pick([0xe2322b, 0xf08a1c, 0xb3203f], tier), { rough: .2 }), 0, .12, -.15); shell.scale.set(1, .75, 1.05); box(b, .05, .08, 1.5, 0x17110f, 0, .73, -.15);
    for (const [x, y, z] of [[.42, .6, .15], [-.42, .6, .15], [.5, .5, -.5], [-.5, .5, -.5], [.3, .66, -.75], [-.3, .66, -.75]]) ball(b, .15, 0x17110f, x, y, z).scale.y = .5;
    const h = box(b, .75, .5, .45, 0x17110f, 0, .05, .75); eyes(b, .22, .16, .98, .12, 0xffffff); feelers(b, 0x17110f, .15, .45, .9);
    return (t, wind, dash) => { shell.position.y = .12 + (dash ? Math.abs(Math.sin(t * 20)) * .1 : 0); h.position.z = .75 - wind * .15; };
  } }), tier),
  bee: tier => grow(insect({ y: 1.5, legs: 0x2a201c, extra(b) {
    const y = pick([0xffc928, 0xff9a1c, 0xf2e24a], tier); [[.62, .35], [.72, -.05], [.66, -.45], [.48, -.8]].forEach(([r, z], i) => ball(b, r, i % 2 ? 0x2a201c : y, 0, .1, z)); cone(b, .12, .5, 0x17110f, 0, .05, -1.35, 6).rotation.x = -Math.PI / 2;
    ball(b, .42, 0x2a201c, 0, .2, .85); eyes(b, .2, .28, 1.18, .14, 0xffffff); feelers(b, 0x17110f, .12, .65, .95);
    const wings = SIDES.map(k => { const p = pivot(b, k * .3, .65, -.1), w = ball(p, .6, mat(0xe8fbff, { rough: .05, alpha: .6, double: true }), k * .55, 0, 0); w.scale.set(1, .06, .55); w.castShadow = false; return [p, k]; });
    return (t, wind) => { wings.forEach(([p, k]) => { p.rotation.z = k * Math.sin(t * 40) * .55; }); b.position.y = 1.5 + Math.sin(t * 4) * .15; b.rotation.x = -wind * .7; };
  } }), tier),
  grasshopper: tier => grow(insect({ y: .7, legs: 0x3f6b1e, extra(b) {
    const g = pick([0x8ccf3a, 0xc7b13a, 0x4fae8a], tier), d = 0x3f6b1e; for (let i = 0; i < 4; i++) box(b, .62 - i * .08, .58 - i * .08, .55, i % 2 ? d : g, 0, .1 + i * .06, .3 - i * .48); box(b, .5, .1, 1.7, d, 0, .5, -.5).rotation.x = .08;
    box(b, .62, .72, .5, g, 0, .25, .75); eyes(b, .28, .42, 1.0, .15, 0x7a1f1f); feelers(b, d, .14, .8, .85);
    const legs = SIDES.map(k => { const p = pivot(b, k * .42, .1, -.3); box(p, .2, 1.1, .28, g, k * .08, .4, -.25).rotation.x = -.6; box(p, .12, 1.2, .12, d, k * .1, .15, -.68).rotation.x = .25; return p; });
    return (t, wind, dash) => { legs.forEach(p => { p.rotation.x = wind * .4 - (dash ? .9 : 0); }); b.position.y = .7 - wind * .25; };
  } }), tier),
  boar: () => beast({ w: 1.5, h: 1.35, l: 2.3, leg: .6, fur: 0x6b4a32, dark: 0x35241a, belly: 0xb08a66, eye: 0xd8281c, neck: .1, snout: .7, tail: 2, extra(b, h, { s }) { ears(h, s, 0x35241a); for (const k of SIDES) { const t = cone(h, .1, .6, 0xfff6df, k * .36, .02, 1.25, 6); t.rotation.x = .5; } for (let i = 0; i < 6; i++) cone(b, .2, .55, i % 2 ? 0x5c9a2f : 0x35241a, 0, .85, .9 - i * .36, 4); } }),
  wolf: () => beast({ w: 1.05, h: 1.05, l: 2.2, leg: 1.05, fur: 0x7d8a96, dark: 0x3d4752, belly: 0xe4e8ea, eye: 0xffc21c, neck: .65, snout: .75, tail: 4, extra(b, h, { s }) { for (const k of SIDES) cone(h, .2, .55, 0x3d4752, k * .32, .75, .1, 4); for (let i = 0; i < 4; i++) box(b, 1.2 - i * .1, .4, .35, 0x3d4752, 0, .5, .9 - i * .28); for (let i = 0; i < 5; i++) ball(b, .16, 0x5c9a2f, Math.sin(i * 2) * .5, .6, .7 - i * .4); } }),
  bear: () => beast({ w: 1.7, h: 1.6, l: 2.3, leg: .75, fur: 0x5b3a24, dark: 0x2f1d12, belly: 0xb98d5e, head: 1.15, neck: .7, snout: .45, tail: 1, extra(b, h) { for (const k of SIDES) ball(h, .24, 0x2f1d12, k * .45, .72, .15); for (let i = 0; i < 9; i++) rock(b, .3, 0x5c9a2f, Math.sin(i * 2.4) * .65, .8, 1 - i * .25).scale.y = .5; } }),
  hawk: () => flyer({ body: 0x8a5a30, dark: 0x4a2e18, belly: 0xf2e3c2, wing: 0xb57a40, span: 3.4 }),
  bat: () => flyer({ body: 0x4a3560, dark: 0x2a1c3a, belly: 0x8a6aa8, wing: 0x6a4a8a, eye: 0xff4664, beak: 0, span: 3.6, extra(b, h) { for (const k of SIDES) { cone(h, .24, .75, 0x2a1c3a, k * .28, .8, 0, 4); cone(h, .06, .26, 0xffffff, k * .14, -.18, .45, 5).rotation.x = Math.PI; } } }),
  owl: () => flyer({ body: 0xd8cdb8, dark: 0x7a6a58, belly: 0xffffff, wing: 0xb0a088, size: 1.15, span: 3.2, extra(b, h) { for (const k of SIDES) { const d = ball(h, .3, 0xffffff, k * .28, .28, .4); d.scale.z = .3; ball(h, .17, mat(0xffc21c, { glow: 0xffa000, power: .7 }), k * .28, .28, .5); ball(h, .09, 0x18222a, k * .28, .28, .64); cone(h, .15, .4, 0x7a6a58, k * .38, .75, 0, 4); } } }),
  ram: () => beast({ w: 1.7, h: 1.6, l: 2.4, leg: .9, fur: 0x8b8c82, dark: 0x55584f, belly: 0xb9b8aa, eye: 0xffc400, head: 1.1, neck: .7, snout: .5, tail: 1, extra(b, h, { s }) { curls(h, s, 0xd9c79a); for (let i = 0; i < 14; i++) rock(b, .42, i % 3 ? 0x77786f : 0x5c9a2f, Math.sin(i * 2.4) * .7, .55 + (i % 3) * .2, 1 - i * .16); } }),
  rhino: () => beast({ w: 1.9, h: 1.7, l: 2.9, leg: .8, fur: 0x77808a, dark: 0x4a5058, belly: 0x9aa2aa, eye: 0xffc400, head: 1.2, neck: .3, snout: .9, tail: 2, extra(b, h, { s }) { ears(h, s, 0x4a5058, .26, .4, .35); cone(h, .24, 1.2, 0xe9dfc0, 0, .75, 1.6, 8).rotation.x = .25; cone(h, .16, .55, 0xe9dfc0, 0, .65, 1.05, 8); for (let i = 0; i < 3; i++) box(b, 2.05, 1.2, .55, i % 2 ? 0x4a5058 : 0x5c9a2f, 0, .4, .9 - i * .85); } }),
  tortoise: () => beast({ w: 2.0, h: .9, l: 2.4, leg: .6, fur: 0x7f9a4a, dark: 0x46582a, belly: 0xd9d2a0, eye: 0xffc400, head: .95, neck: .35, snout: .35, tail: 2, extra(b) { const s = ball(b, 1.6, mat(0x6b5a44, { rough: .9 }), 0, .4, -.1); s.scale.set(1, .8, 1.1); for (let i = 0; i < 13; i++) { const a = i * 2.4, r = .3 + i * .09; rock(b, .42, i % 3 ? 0x8a7a5c : 0x5c9a2f, Math.sin(a) * r, .4 + Math.sqrt(Math.max(.1, 1.6 - r * r)) * .85, -.1 + Math.cos(a) * r).scale.y = .6; } } }),

  // ---- Sea
  crab: tier => grow(crusty({ shell: pick([0xff6a4a, 0xffa04a, 0xb45cff], tier), dark: 0x8f3324, w: 1.3 }), tier),
  jelly: tier => grow(jellyfish({ y: 1.7, r: .8, color: pick([0xff8fd0, 0x8fa8ff, 0xc98fff], tier), arms: 6 }), tier),
  starfish(tier) {
    const root = new THREE.Group(), b = pivot(root, 0, 1.05, 0), c = pick([0xffb03a, 0xff7a6b, 0xb45cff], tier);
    ball(b, .5, c).scale.z = .6; for (let i = 0; i < 5; i++) { const p = pivot(b); p.rotation.z = i * 1.2566; const a = cone(p, .36, 1.0, c, 0, .7, 0, 6); a.scale.z = .6; for (let k = 0; k < 3; k++) ball(p, .08, 0xffe9c8, 0, .4 + k * .22, .2 - k * .04); } eyes(b, .18, .08, .3, .13); root.scale.setScalar(1 + tier * .15);
    return { root, tick(t, mv, wind, dash, dt) { if (dash) b.rotation.z += dt * 12; else b.rotation.z = Math.sin(t * 5) * .15 * (1 + mv); b.position.y = 1.05 - wind * .25; } };
  },
  puffer: () => fish({ blocks: [[1.5, .6], [2.2, -.2], [1.3, -1.1]], wide: .95, main: 0xf2c53a, stripe: 0xf2c53a, belly: 0xfff6df, fin: 0xd8902a, extra(b) { const all = []; for (let i = 0; i < 26; i++) { const v = new THREE.Vector3().setFromSphericalCoords(1.1, Math.acos(1 - 2 * (i + .5) / 26), i * 2.4); if (v.z > .8) continue; const c = cone(b, .13, .5, 0x9a6a1c, v.x * 1.1, v.y * 1.1, v.z - .2, 5); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize()); all.push(c); } box(b, .5, .16, .14, 0x9a4a2a, 0, -.2, 1.05); return (t, wind) => all.forEach(c => c.scale.setScalar(1 + wind * .8)); } }),
  swordfish: () => fish({ blocks: [[1.2, .9], [1.6, .1], [1.4, -.8], [.9, -1.7]], wide: .55, main: 0x2f5fa8, belly: 0xe4eef6, fin: 0x1b3a70, extra(b) { const s = cone(b, .14, 2.4, 0xc8d4de, 0, .05, 2.5, 6); s.rotation.x = Math.PI / 2; const f = box(b, .12, 1.3, 1.5, 0x4fc3e0, 0, 1.2, -.1); f.rotation.x = -.15; } }),
  angler: () => fish({ blocks: [[1.9, .4], [2.1, -.3], [1.2, -1.2]], wide: .8, main: 0x4a3f5a, stripe: 0x3a3048, belly: 0x6a5a78, fin: 0x2a2236, eye: 0xd8ff5a, extra(b) { box(b, 1.2, .5, .4, 0x140e1a, 0, -.45, .9); for (let i = 0; i < 6; i++) { cone(b, .08, .36, 0xf4f0dc, -.5 + i * .2, -.3, 1.12, 4).rotation.x = Math.PI; cone(b, .08, .3, 0xf4f0dc, -.4 + i * .16, -.68, 1.12, 4); } box(b, .08, 1.2, .08, 0x2a2236, 0, 1.4, .7).rotation.x = .7; const l = ball(b, .24, mat(0xd8fff0, { glow: 0x5affc8, power: 2.6 }), 0, 1.75, 1.3); return (t, wind) => l.scale.setScalar(1 + Math.sin(t * 5) * .1 + wind); } }),
  croc: () => beast({ w: 1.7, h: .85, l: 3.6, leg: .5, fur: 0x4f7a4a, dark: 0x2c4a30, belly: 0xd9d8a4, eye: 0xffc21c, head: 1.1, neck: .15, snout: 1.7, tail: 6, extra(b, h) { for (let i = 0; i < 10; i++) for (const k of SIDES) cone(b, .16, .36, 0x2c4a30, k * .4, .55, 1.5 - i * .34, 4); for (let i = 0; i < 6; i++) for (const k of SIDES) cone(h, .07, .24, 0xffffff, k * .3, -.24, 1.0 + i * .25, 4).rotation.x = Math.PI; } }),
  orca: () => fish({ y: 2.2, blocks: [[1.7, 1.7], [2.4, .6], [2.5, -.7], [1.8, -2], [1.0, -3.2]], wide: .85, main: 0x1a2028, belly: 0xffffff, eye: 0x4fc3e0, extra(b) { for (const k of SIDES) { const p = box(b, .1, .5, .9, 0xffffff, k * 1.02, .5, .8); p.rotation.x = .2; } for (let i = 0; i < 6; i++) cone(b, .1, .3, 0xffffff, -.5 + i * .2, -.55, 2.3, 4).rotation.x = Math.PI; } }),
  serpent: () => fish({ y: 1.8, blocks: [[1.6, 2.2], [1.5, 1.2], [1.6, .2], [1.5, -.8], [1.4, -1.8], [1.2, -2.8], [1.0, -3.8], [.7, -4.7]], wide: .8, main: 0x2aa39a, stripe: 0x1c6f86, belly: 0xe6d9a0, fin: 0xff8a4a, eye: 0xffe23a, extra(b) { for (const k of SIDES) { const h = cone(b, .14, .9, 0xff8a4a, k * .4, 1.1, 2.1, 5); h.rotation.x = -.6; const f = cone(b, .12, .5, 0xffffff, k * .4, -.7, 2.6, 5); f.rotation.x = Math.PI; } for (let i = 0; i < 7; i++) cone(b, .26, .6, 0xff8a4a, 0, .95 - i * .06, 1.4 - i * .9, 4); } }),
  kraken() {
    const root = new THREE.Group(), b = pivot(root, 0, 0, 0), m = mat(0x8a3f8f, { rough: .4 }), d = 0x5a2466, arms = [];
    const h = ball(b, 1.7, m, 0, 3.6, -.2); h.scale.set(1, 1.35, 1); box(b, 2.2, 1.2, 2, m, 0, 1.7, 0); for (const k of SIDES) { ball(b, .42, 0xfff2c0, k * .75, 2.8, 1.3); ball(b, .22, 0x18222a, k * .75, 2.8, 1.62); }
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + .39, root8 = pivot(b, Math.sin(a) * 1.1, 1.2, Math.cos(a) * 1.1); root8.rotation.y = a; let p = root8; for (let k = 0; k < 5; k++) { const s = .7 - k * .11; box(p, s, s, .85, k % 2 ? d : m, 0, 0, .35); ball(p, s * .28, 0xf0b8e0, 0, -s * .45, .35); arms.push([p, i, k]); p = pivot(p, 0, 0, .72); } }
    return { root, tick(t, mv, wind) { arms.forEach(([p, i, k]) => { p.rotation.x = (k ? -.12 : .35) + Math.sin(t * 2 + i + k * .6) * .16 - wind * .28; }); h.scale.y = 1.35 + Math.sin(t * 2) * .04 + wind * .15; } };
  },
  kingcrab: () => crusty({ shell: 0xc23a3a, dark: 0x6a1c24, claw: 0xe8604a, w: 3.6, extra(b, w) { for (let i = 0; i < 12; i++) cone(b, .22, .7, 0xffc9a0, Math.sin(i * 2.4) * 1.3, w * .32, Math.cos(i * 2.4) * .9, 5); for (let i = 0; i < 5; i++) cone(b, .28, 1.0, 0xffd23e, (i - 2) * .5, w * .42, -.6, 4); } }),
  jellyqueen: () => jellyfish({ y: 4.2, r: 2.4, color: 0xb46aff, arms: 9 }),

  // ---- Volcano
  salamander: () => beast({ w: .85, h: .55, l: 1.8, leg: .4, fur: 0x2b1a18, dark: hot(), belly: 0xffb02e, eye: 0xffe23a, head: .85, neck: .15, snout: .3, tail: 4, extra(b) { for (let i = 0; i < 6; i++) ball(b, .16, hot(), Math.sin(i * 2.4) * .28, .28, .7 - i * .28).scale.y = .5; } }),
  scorpion: () => crusty({ shell: 0x3a2422, dark: 0x201412, claw: hot(0xff6a1a, .7), w: 1.35, extra(b, w) { let p = pivot(b, 0, .1, -.5); const seg = []; for (let i = 0; i < 5; i++) { box(p, .34 - i * .03, .34, .42, i % 2 ? 0x3a2422 : 0x201412, 0, 0, -.18); seg.push(p); p = pivot(p, 0, .02, -.36); p.rotation.x = .75; } cone(p, .15, .5, hot(0xffc23a, 2), 0, 0, -.2, 6).rotation.x = -Math.PI / 2; return (t, wind) => seg.forEach((q, i) => { q.rotation.x = (i ? .62 : .5) + wind * .12 + Math.sin(t * 3 + i) * .03; }); } }),
  fireant: () => insect({ y: .65, legs: 0x5a1a10, extra(b) { ball(b, .62, hot(0xff5a1a, .8), 0, .15, -.85).scale.z = 1.25; ball(b, .34, 0x8f2a1c, 0, .1, -.05); ball(b, .3, 0x8f2a1c, 0, .12, .35); box(b, .8, .65, .6, 0xc23a1c, 0, .25, .85); eyes(b, .27, .32, 1.16, .13, 0xffe23a); feelers(b, 0x5a1a10, .18, .75, .95); const jaws = SIDES.map(k => { const p = pivot(b, k * .22, .02, 1.12); box(p, .12, .14, .45, 0x2b1a18, 0, 0, .16); return [p, k]; }); return (t, wind, dash) => jaws.forEach(([p, k]) => { p.rotation.y = k * (.1 + Math.abs(Math.sin(t * 6)) * .2 + (dash ? .5 : wind * .5)); }); } }),
  armadillo: () => beast({ w: 1.5, h: 1.0, l: 2.4, leg: .5, fur: 0x4a2f28, dark: 0x2b1a18, belly: 0xb06a3a, eye: 0xffe23a, head: .85, neck: .1, snout: .75, tail: 5, extra(b, h, { s }) { ears(h, s, 0x2b1a18, .2, .5); for (let i = 0; i < 7; i++) { const z = 1.0 - i * .34, r = 1.0 - Math.abs(i - 3) * .09; box(b, r * 1.9, r * 1.2, .3, i % 2 ? hot() : 0x2b1a18, 0, .38, z); } } }),
  magmacrab: () => crusty({ shell: 0x2b1a18, dark: 0x4a2f28, claw: hot(0xff6a1a, .8), w: 2.7, extra(b, w) { for (let i = 0; i < 12; i++) rock(b, .42, i % 3 ? 0x2b1a18 : hot(), Math.sin(i * 2.4) * .9, w * .3, Math.cos(i * 2.4) * .65, 0); } }),
  snail() {
    const root = new THREE.Group(), b = pivot(root, 0, 0, 0), skin = 0xc2622a; for (let i = 0; i < 6; i++) box(b, 1.3 - i * .13, .6, .8, skin, 0, .35, 1.4 - i * .62); const head = pivot(b, 0, .6, 1.6); box(head, 1.0, 1.0, .8, skin, 0, .4, .1); eyes(head, .28, .4, .52, .13);
    for (const k of SIDES) { box(head, .12, .8, .12, skin, k * .3, 1.2, .1); ball(head, .17, hot(0xffc23a, 2), k * .3, 1.65, .1); } const shell = pivot(b, 0, 1.9, -.3); const disc = ball(shell, 1.5, mat(0x2b1a18, { rough: .9 })); disc.scale.x = .72; for (let i = 0; i < 22; i++) { const a = i * .55, r = 1.42 - i * .062; for (const k of SIDES) ball(shell, .15, hot(), k * (.35 + (1.42 - r) * .52), Math.cos(a) * r, Math.sin(a) * r); }
    return { root, tick(t, mv, wind, dash, dt) { head.rotation.x = -wind * .4 + Math.sin(t * 2) * .06; if (dash) shell.rotation.x += dt * 9; else shell.rotation.x *= .9; b.scale.z = 1 + Math.sin(t * 5) * .04 * mv - wind * .1; } };
  },
  lion: () => beast({ w: 1.5, h: 1.4, l: 2.7, leg: 1.2, fur: 0xd88a2e, dark: 0x8f3a1c, belly: 0xffe0a3, eye: 0xffe23a, head: 1.2, neck: 1.0, snout: .6, tail: 5, extra(b, h) { const f = []; for (let r = 0; r < 2; r++) for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, c = cone(h, .3, 1.0 + r * .3, hot((i + r) % 2 ? 0xffb02e : 0xff5a1a, 1.4), Math.sin(a) * (.8 + r * .15), .1 + Math.cos(a) * (.8 + r * .15), -.05 - r * .35, 6); c.rotation.z = -a; f.push(c); } return t => f.forEach((c, i) => { c.scale.y = 1 + Math.sin(t * 11 + i * 2) * .18; }); } }),
  phoenix: () => flyer({ y: 3.4, size: 1.5, span: 4.6, body: 0xe8461a, dark: hot(0xff6a1a, 1), belly: 0xffd23e, wing: hot(0xffb02e, .9), extra(b, h, tail) { const f = []; for (let i = 0; i < 5; i++) f.push(cone(h, .16, .9, hot(0xffc23a, 2), (i - 2) * .16, .95 - Math.abs(i - 2) * .1, -.1, 5)); for (let i = 0; i < 5; i++) { const c = cone(tail, .24, 2.6, hot(i % 2 ? 0xffc23a : 0xff5a1a, 1.6), (i - 2) * .35, 0, -2.2, 5); c.rotation.x = -Math.PI / 2; } return t => f.forEach((c, i) => { c.scale.y = 1 + Math.sin(t * 12 + i) * .2; }); } }),
  dino: () => beast({ w: 2.0, h: 1.7, l: 3.0, leg: 1.1, fur: 0x7a2f2a, dark: 0x3a1614, belly: 0xf0b45a, eye: 0xffe23a, head: 1.3, neck: .8, snout: .7, tail: 5, extra(b, h) { const d = ball(h, 1.35, 0x5a1f1c, 0, .55, -.2); d.scale.z = .18; for (let i = 0; i < 9; i++) { const a = (i - 4) * .36; cone(h, .16, .5, hot(0xffb02e, 1.6), Math.sin(a) * 1.35, .55 + Math.cos(a) * 1.35, -.2, 5).rotation.z = -a; } for (const k of SIDES) cone(h, .17, 1.3, 0xfff2d0, k * .42, 1.0, 1.1, 7).rotation.x = .8; cone(h, .15, .6, 0xfff2d0, 0, .5, 1.75, 7).rotation.x = .4; for (let i = 0; i < 5; i++) cone(b, .28, .7, hot(), 0, 1.1, 1.1 - i * .55, 4); } }),
};
export const sting = color => { const g = new THREE.Group(); cone(g, .2, 1.1, mat(color, { glow: color, power: .9 }), 0, 0, 0, 8).rotation.x = Math.PI / 2; return g; };
