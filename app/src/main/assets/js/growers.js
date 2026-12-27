// The heroes that grow up: T-Rex, dragon, triceratops and unicorn. Same rig as hero() in models.js, so animateHero moves them too.
import * as THREE from 'three';
import { box, ball, rock, cone, pivot, eyes, mat } from './models.js';
import { owl, whale } from './mooners.js';

const SIDES = [-1, 1];
/** Height of each life stage: baby, middle-aged, full-grown. */
export const GROWTH = { trex: [.85, 1.25, 1.8], dragon: [.8, 1.25, 1.8], tricera: [.85, 1.25, 1.75], unicorn: [1.5, 1.25, 1.75], gorilla: [1.4, 1.15, 1.6], owl: [1.4, 1.15, 1.6], whale: [1.35, 1.1, 1.55] };
export const RAINBOW = [0xff4a62, 0xff9a3c, 0xffe04a, 0x55d468, 0x46a8ff, 0xa26cff];
const COLORS = {
  trex: [{ fur: 0x9ccf62, dark: 0x55873a, belly: 0xf6edb8 }, { fur: 0x76a84c, dark: 0x3f6a2c, belly: 0xeadb9a }, { fur: 0x5c8240, dark: 0x2f4a22, belly: 0xdcc98a }],
  dragon: [{ fur: 0x8f8bff, dark: 0x5a4fd0, belly: 0xffe9a8 }, { fur: 0x6a62ee, dark: 0x3d34a8, belly: 0xffdf8a }, { fur: 0x4a3fd0, dark: 0x2a2280, belly: 0xffcf5a }],
  tricera: [{ fur: 0x74cdbf, dark: 0x3a8f8a, belly: 0xfff0cc }, { fur: 0x46a69e, dark: 0x256c6e, belly: 0xf4e2b4 }, { fur: 0x2f8286, dark: 0x1a5058, belly: 0xe8d2a0 }],
  pink: { fur: 0xf58fb8, dark: 0xd95f93, belly: 0xffe3ee },
};
const paint = (kind, stage, pink) => { const c = { ...(pink ? COLORS.pink : COLORS[kind][stage]) }; if (pink) for (const k in c) c[k] = mat(c[k], { glow: 0xff5c93, power: .22 }); return c; };
const limb = (body, c, x, y, z, w, h) => { const p = pivot(body, x, y, z); box(p, w, h, w * 1.15, c.fur, 0, -h / 2 + .06, 0); box(p, w * 1.1, .22, w * 1.5, c.dark, 0, -h + .07, .08); return p; };
const bow = head => { for (const s of SIDES) box(head, .3, .24, .12, 0xff4f8c, .36 + s * .15, .95, .1).rotation.z = s * .35; ball(head, .08, 0xffe36e, .36, .95, .16); };
/** A jagged piece of egg on a baby's head. */
const shell = (head, y, color) => { for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; cone(head, .2, .3, color, Math.sin(a) * .3, y - .06, Math.cos(a) * .3, 4).rotation.x = Math.PI; } const d = ball(head, .42, color, 0, y + .04, 0); d.scale.y = .55; };

export function trex(stage, { pink = false, colors } = {}) {
  const c = colors ?? paint('trex', stage, pink), root = new THREE.Group(), body = pivot(root, 0, .78, 0);
  box(body, .95, .95, 1.1, c.fur, 0, .48, -.05); box(body, .66, .7, .1, c.belly, 0, .42, .5); box(body, .7, .6, .6, c.fur, 0, .95, .22);
  const head = pivot(body, 0, 1.12, .32), big = [1.12, 1, 1][stage]; head.scale.setScalar(big);
  box(head, .98, .72, .85, c.fur, 0, .3, .1); box(head, .8, .4, .75, c.fur, 0, .24, .72); for (const s of SIDES) ball(head, .05, 0x2a1a1c, s * .18, .42, 1.09);
  const jaw = pivot(head, 0, .02, .25); box(jaw, .72, .18, .95, c.belly, 0, -.06, .35);
  for (let i = 0; i < 4; i++) for (const s of SIDES) cone(head, .05, .16, 0xffffff, s * .34, .02, .5 + i * .16, 4).rotation.x = Math.PI;
  eyes(head, .36, .5, .5, [.15, .12, .1][stage]);
  if (stage) for (const s of SIDES) box(head, .26, .12, .4, c.dark, s * .32, .7, .36).rotation.z = -s * .25;
  for (let i = 0; i < 4; i++) cone(body, .1 + stage * .05, .22 + stage * .13, c.dark, 0, 1.12 - i * .1, -.2 - i * .22, 4);
  for (let i = 0; i < 3; i++) for (const s of SIDES) box(body, .06, .5 - i * .08, .14, c.dark, s * .47, .6, .2 - i * .3);
  const armL = limb(body, c, -.5, .62, .45, .17, .38), armR = limb(body, c, .5, .62, .45, .17, .38), legL = limb(body, c, -.34, .08, -.05, .44, .84), legR = limb(body, c, .34, .08, -.05, .44, .84);
  const tail = pivot(body, 0, .4, -.55); let p = tail; for (let i = 0; i < 5; i++) { const s = .62 - i * .1; box(p, s, s, .5, i % 2 ? c.dark : c.fur, 0, 0, -.2); p = pivot(p, 0, .02, -.38); }
  if (pink) bow(head); else if (!stage && !colors) shell(head, .72, 0xfff6e0);
  return { root, body, head, jaw, armL, armR, legL, legR, tail, flames: [], trunk: null, neck: 1.8, mouth: 2.15 };
}

export function dragon(stage, { pink = false, colors, glow } = {}) {
  const c = colors ?? paint('dragon', stage, pink), root = new THREE.Group(), body = pivot(root, 0, .78, 0), up = stage * .26, gold = pink ? c.belly : 0xffd23e;
  box(body, .92, 1.0, .82, c.fur, 0, .5, 0); for (let i = 0; i < 4; i++) box(body, .62, .2, .12, c.belly, 0, .16 + i * .23, .4);
  for (let i = 0; i <= stage; i++) box(body, .56 - i * .04, .46, .54 - i * .04, c.fur, 0, 1.0 + i * .28, .08 + i * .1);
  const head = pivot(body, 0, 1.08 + up, .16 + stage * .1); head.scale.setScalar([1.08, .95, .92][stage]);
  box(head, 1.0, .82, .85, c.fur, 0, .4, .05); box(head, .7, .4, .6, c.belly, 0, .24, .62); for (const s of SIDES) ball(head, .055, 0x2a1a1c, s * .16, .4, .92); eyes(head, .3, .56, .46, [.15, .12, .11][stage], glow ?? 0x18222a);
  const jaw = pivot(head, 0, .02, .2); box(jaw, .6, .14, .75, c.dark, 0, -.04, .3); for (const s of SIDES) cone(head, .05, .18, 0xffffff, s * .25, .0, .82, 4).rotation.x = Math.PI;
  for (const s of SIDES) { const h = cone(head, .1 + stage * .03, .32 + stage * .3, gold, s * .32, .92 + stage * .1, -.2 - stage * .08, 6); h.rotation.set(-.5, 0, -s * .3); box(head, .1, .34, .3, c.dark, s * .54, .42, -.2).rotation.z = -s * .5; }
  for (let i = 0; i < 4 + stage; i++) cone(body, .12 + stage * .02, .28 + stage * .06, gold, 0, 1.15 + up - i * .24, -.34 - (i > 1 ? .1 : 0), 4).rotation.x = -.9;
  const span = [.75, 1.45, 2.2][stage], wings = SIDES.map(s => { const w = pivot(body, s * .4, .88, -.28); box(w, span, .11, .13, c.dark, s * span / 2, .06, .1); for (let i = 0; i < 4; i++) box(w, span / 4 + .03, .05, span * (.75 - i * .12), i % 2 ? c.belly : c.fur, s * (span / 8 + i * span / 4), 0, -span * (.34 - i * .05)); return [w, s]; });
  const armL = limb(body, c, -.55, .85, .12, .24, .62), armR = limb(body, c, .55, .85, .12, .24, .62), legL = limb(body, c, -.28, .06, 0, .42, .82), legR = limb(body, c, .28, .06, 0, .42, .82);
  const tail = pivot(body, 0, .22, -.4); let p = tail; for (let i = 0; i < 5; i++) { const s = .46 - i * .07; box(p, s, s, .46, c.fur, 0, 0, -.18); p = pivot(p, 0, .05, -.36); } const tip = cone(p, .26, .5, gold, 0, 0, -.12, 4); tip.rotation.x = -Math.PI / 2; tip.scale.z = .4;
  if (pink) bow(head); else if (!stage && !colors) shell(head, .84, 0xe6e2ff);
  return { root, body, head, jaw, wings, armL, armR, legL, legR, tail, flames: [], trunk: null, neck: 1.8 + up, mouth: 2.05 + up };
}

export function tricera(stage, { pink = false } = {}) {
  const c = paint('tricera', stage, pink), root = new THREE.Group(), body = pivot(root, 0, .78, 0), horn = pink ? c.belly : 0xfff2d0, trim = pink ? c.dark : 0xff9a4a;
  box(body, 1.05, .98, 1.0, c.fur, 0, .48, -.02); box(body, .72, .72, .1, c.belly, 0, .42, .48); for (let i = 0; i < 3; i++) for (const s of SIDES) box(body, .06, .5 - i * .08, .15, c.dark, s * .52, .6, .22 - i * .28);
  const head = pivot(body, 0, 1.06, .28); head.scale.setScalar([1.12, 1, 1][stage]);
  box(head, 1.0, .74, .8, c.fur, 0, .34, .08); box(head, .7, .42, .5, c.fur, 0, .24, .62); const beak = cone(head, .27, .42, c.dark, 0, .2, .98, 4); beak.rotation.x = Math.PI / 2; for (const s of SIDES) ball(head, .045, 0x2a1a1c, s * .17, .38, .87);
  const jaw = pivot(head, 0, .04, .2); box(jaw, .58, .16, .72, c.belly, 0, -.05, .3); eyes(head, .36, .5, .46, [.15, .12, .1][stage]);
  // The frill is a flat round shield behind the head, with small points around its edge.
  const r = .78 + stage * .12, frill = pivot(head, 0, .5, -.26); frill.rotation.x = -.25; const back = ball(frill, r, c.dark); back.scale.z = .16; const front = ball(frill, r * .76, trim, 0, .03, .09); front.scale.z = .16;
  for (let i = 0; i < 9; i++) { const a = (i - 4) * .42; cone(frill, .1, .26, horn, Math.sin(a) * r, Math.cos(a) * r, 0, 5).rotation.z = -a; }
  const long = .4 + stage * .32; for (const s of SIDES) { const h = pivot(head, s * .3, .68, .36); h.rotation.x = .95; cone(h, .1 + stage * .015, long, horn, 0, long / 2, 0, 7); } const nose = cone(head, .1, .22 + stage * .1, horn, 0, .54, .76, 7); nose.rotation.x = .4;
  const armL = limb(body, c, -.6, .8, .2, .28, .66), armR = limb(body, c, .6, .8, .2, .28, .66), legL = limb(body, c, -.32, .08, -.02, .46, .84), legR = limb(body, c, .32, .08, -.02, .46, .84);
  const tail = pivot(body, 0, .3, -.48); let p = tail; for (let i = 0; i < 4; i++) { const s = .56 - i * .11; box(p, s, s, .46, i % 2 ? c.dark : c.fur, 0, 0, -.18); p = pivot(p, 0, .02, -.36); }
  if (pink) for (const s of SIDES) box(head, .3, .24, .12, 0xff4f8c, .5 + s * .15, .86, .1).rotation.z = s * .35;
  return { root, body, head, jaw, armL, armR, legL, legR, tail, flames: [], trunk: null, horns: true, neck: 1.8, mouth: 2.0 };
}

/** The two families: a mom, and the babies from the eggs, who keep their colour when they grow up. */
const FAMILY = {
  unicorn: { mom: [{ fur: 0xffffff, dark: 0x8468e0, belly: 0xffeec2 }, RAINBOW], pink: [{ fur: 0xff9ecb, dark: 0xd2488f, belly: 0xffe8f3 }, [0xff4f9c, 0xffd3e8, 0xffffff]], purple: [{ fur: 0xb18aff, dark: 0x6238c8, belly: 0xf1e6ff }, [0x6a2cf0, 0xdcc4ff, 0xff9ee0]] },
  gorilla: { mom: { fur: 0x5a5564, dark: 0x35313e, belly: 0xa49cae }, black: { fur: 0x35333d, dark: 0x1d1b23, belly: 0x7d7787 }, rainbow: { fur: 0xa26cff, dark: 0x5a2a9a, belly: 0xfff0d6 } },
};
export function unicorn(age, { pink = false, look = pink ? 'pink' : 'mom', colors, mane, glow } = {}) {
  const stage = look === 'mom' ? 2 : age, c = colors ?? FAMILY.unicorn[look][0], root = new THREE.Group(), body = pivot(root, 0, .78, 0), hue = mane ?? FAMILY.unicorn[look][1], gold = mat(glow ?? 0xffd23e, { rough: .3, glow: glow ?? 0xffa51f, power: .55 });
  box(body, .9, .95, .84, c.fur, 0, .48, 0); box(body, .62, .72, .1, c.belly, 0, .42, .4); box(body, .5, .5, .5, c.fur, 0, 1.0, .1);
  const head = pivot(body, 0, 1.14, .18); head.scale.setScalar([1.12, 1, 1][stage]);
  box(head, .86, .76, .78, c.fur, 0, .38, .04); box(head, .6, .44, .56, c.belly, 0, .24, .6); for (const s of SIDES) { ball(head, .045, 0x4a2a3c, s * .15, .32, .89); const ear = cone(head, .15, .42, c.fur, s * .32, .92, -.04, 4); ear.rotation.z = -s * .25; }
  const jaw = pivot(head, 0, .03, .28); box(jaw, .46, .12, .56, c.belly, 0, -.04, .3); eyes(head, .31, .5, .42, [.15, .12, .11][stage], glow ?? 0x18222a);
  // A golden horn with rings, longer at every age. tip is where the beam starts.
  const long = .5 + stage * .3, horn = pivot(head, 0, .74, .3); horn.rotation.x = .5; cone(horn, .13 + stage * .015, long, gold, 0, long / 2, 0, 8); for (let i = 0; i < 2 + stage; i++) { const q = (i + .5) / (3 + stage), ring = ball(horn, (.14 + stage * .015) * (1 - q) + .02, 0xfff6d8, 0, long * q, 0); ring.scale.y = .28; } const tip = pivot(horn, 0, long, 0);
  for (let i = 0; i < 5 + stage; i++) box(head, .34, .3, .3 + stage * .07, hue[i % hue.length], (i % 2 ? .05 : -.05), .84 - i * .23, -.42 - Math.min(i, 2) * .05).rotation.z = i % 2 ? .12 : -.12;
  for (let i = 0; i < 3; i++) box(head, .2, .3 - i * .04, .16, hue[(i * 2) % hue.length], (i - 1) * .2, .72, .4 - Math.abs(i - 1) * .02).rotation.z = (i - 1) * .3;
  const armL = limb(body, c, -.53, .8, .1, .25, .66), armR = limb(body, c, .53, .8, .1, .25, .66), legL = limb(body, c, -.27, .08, 0, .4, .84), legR = limb(body, c, .27, .08, 0, .4, .84);
  const tail = pivot(body, 0, .5, -.42); let p = tail; for (let i = 0; i < 5 + stage; i++) { const s = .22 + Math.sin((i + 1) / (6 + stage) * Math.PI) * .2; box(p, s, s, .3, hue[i % hue.length], 0, 0, -.12); p = pivot(p, 0, 0, -.22); p.rotation.x = i < 3 ? -.42 : .2; }
  if (look === 'pink') for (const s of SIDES) box(head, .28, .22, .12, 0xff2f7c, .46 + s * .14, .84, .12).rotation.z = s * .35;
  if (look === 'mom' && !colors) flower(head, -.44, .66, .16);
  return { root, body, head, jaw, armL, armR, legL, legR, tail, flames: [], trunk: null, beam: tip, top: .84, neck: 1.8, mouth: 2.0 };
}
const flower = (p, x, y, z) => { for (let i = 0; i < 5; i++) ball(p, .1, 0xff7ab8, x, y + Math.cos(i * 1.257) * .13, z + Math.sin(i * 1.257) * .13); ball(p, .09, 0xffe04a, x - .06, y, z); };

export function gorilla(age, { pink = false, look = pink ? 'black' : 'mom' } = {}) {
  const stage = look === 'mom' ? 1 : age, c = FAMILY.gorilla[look], wild = look === 'rainbow', hue = i => (wild ? RAINBOW[i % 6] : c.fur), root = new THREE.Group(), body = pivot(root, 0, .78, 0);
  // Wide shoulders, a pale chest and a silver back when grown.
  for (let i = 0; i < 4; i++) box(body, 1.02 + i * .1, .34, .84 + i * .04, hue(i), 0, .14 + i * .29, 0); for (const s of SIDES) box(body, .44, .44, .6, hue(4), s * .56, 1.0, 0);
  for (const s of SIDES) box(body, .42, .4, .12, c.belly, s * .23, .82, .46); box(body, .6, .44, .1, c.belly, 0, .4, .43); if (stage) box(body, .84, .62, .1, wild ? 0xffffff : 0xb9bcc8, 0, .78, -.46);
  const head = pivot(body, 0, 1.2, .16); head.scale.setScalar([1.12, 1, .98][stage]);
  box(head, .86, .78, .76, hue(5), 0, .36, 0); box(head, .5, .26 + stage * .07, .56, hue(0), 0, .8, -.06); box(head, .74, .5, .16, c.belly, 0, .3, .38); box(head, .62, .34, .34, c.belly, 0, .14, .46); box(head, .8, .13, .2, c.dark, 0, .58, .42);
  for (const s of SIDES) { ball(head, .06, 0x16141b, s * .1, .27, .62); ball(head, .15, c.belly, s * .47, .36, 0).scale.x = .5; } eyes(head, .2, .43, .46, [.13, .11, .1][stage]);
  const jaw = pivot(head, 0, .04, .2); box(jaw, .5, .12, .4, c.dark, 0, -.03, .24);
  const arm = s => { const p = pivot(body, s * .72, 1.02, .04); for (let i = 0; i < 3; i++) box(p, .36 + i * .03, .42, .4 + i * .02, hue(i + 1), 0, -.12 - i * .35, 0); box(p, .42, .26, .48, c.dark, 0, -1.08, .06); return p; };
  const armL = arm(-1), armR = arm(1), legL = limb(body, { fur: hue(2), dark: c.dark }, -.32, .08, 0, .46, .84), legR = limb(body, { fur: hue(3), dark: c.dark }, .32, .08, 0, .46, .84), tail = pivot(body, 0, .2, -.4);
  if (look === 'mom') flower(head, -.46, .68, .14);
  return { root, body, head, jaw, armL, armR, legL, legR, tail, flames: [], trunk: null, top: .96 + stage * .035, neck: 1.8, mouth: 1.9 };
}

/** An egg that stands on y = 0. */
export function egg(kind) {
  const root = new THREE.Group(), [a, b] = { dragon: [0xe6e2ff, 0x6a62ee], tricera: [0xe4f8f0, 0xff9a4a], rainbow: [0xffffff, 0xffffff], purple: [0xa67aff, 0xf0dcff], black: [0x2c2a35, 0x8d879b], silver: [0xdfe6f6, 0x8fa4e0], starry: [0x2a2f7a, 0xffe04a] }[kind] ?? [0xfff6e0, 0x76a84c], s = ball(root, .85, mat(a, { rough: .35 }), 0, 1.05, 0); s.scale.y = 1.28;
  for (let i = 0; i < 12; i++) { const y = 1 - 2 * (i + .5) / 12, r = Math.sqrt(1 - y * y), d = rock(root, .17, b, Math.sin(i * 2.4) * r * .8, 1.05 + y * 1.02, Math.cos(i * 2.4) * r * .8, 1); d.scale.setScalar(.7 + (i % 3) * .25); }
  if (kind === 'rainbow') RAINBOW.forEach((color, i) => { const y = .8 - i * .32, r = .915 * Math.sqrt(1 - (y / 1.13) ** 2); ball(root, 1, mat(color, { rough: .3, glow: color, power: .18 }), 0, 1.05 + y, 0).scale.set(r, .34, r); });
  return root;
}
export const growers = { trex, dragon, tricera, unicorn, gorilla, owl, whale };
