// The heroes of the moon. The same rig as hero() in models.js, so animateHero moves them too.
import * as THREE from 'three';
import { box, ball, cone, pivot, eyes, mat, special } from './models.js';

const SIDES = [-1, 1], PINK = { fur: 0xf58fb8, belly: 0xffe3ee, dark: 0xd95f93, trim: 0xffc1d9 };
const pinked = c => Object.fromEntries(Object.entries(c).map(([k, v]) => [k, mat(v, { glow: 0xff5c93, power: .22 })]));
const torus = (p, r, w, arc, m, x, y, z) => { const o = new THREE.Mesh(new THREE.TorusGeometry(r, w, 7, 18, arc), m); o.position.set(x, y, z); p.add(o); return o; };
const bow = (head, x, y, z) => { for (const s of SIDES) box(head, .3, .24, .12, 0xff4f8c, x + s * .15, y, z).rotation.z = s * .35; ball(head, .08, 0xffe36e, x, y, z + .06); };
const limb = (body, c, x, y, w, h, z = 0) => { const p = pivot(body, x, y, z); box(p, w, h, w * 1.1, c.fur, 0, -h / 2 + .06, 0); box(p, w * 1.12, .24, w * 1.35, c.dark, 0, -h + .08, .05); return p; };
/** A five-pointed star that lies flat against +z. */
const sticker = (p, r, m, x, y, z) => { const g = pivot(p, x, y, z); ball(g, r * .5, m).scale.z = .3; for (let i = 0; i < 5; i++) { const a = i * 1.257, c = cone(g, r * .36, r * .85, m, Math.sin(a) * r * .55, Math.cos(a) * r * .55, 0, 4); c.rotation.z = -a; c.scale.z = .35; } return g; };
const GOLD = () => mat(0xffe27a, { rough: .3, glow: 0xffb52e, power: .8 });

function bear(form) {
  const pink = form === 'pink', gem = form === 'crystal', cheese = form === 'cheese', c = pink ? pinked(PINK) : cheese ? { fur: 0xffdc8a, dark: 0xc8841c, belly: 0xfff8dc, trim: 0xff9a2a } : gem ? { fur: 0xa8b4ff, dark: 0x5a5ac8, belly: 0xf0f4ff, trim: 0x7ff0ff } : { fur: 0xd4dcf4, dark: 0x6a78b4, belly: 0xffffff, trim: 0xffe27a };
  const root = new THREE.Group(), body = pivot(root, 0, .78, 0), glow = pink ? c.trim : gem ? mat(c.trim, { rough: .15, glow: 0x2ac0ff, power: .9 }) : GOLD();
  box(body, 1.18, 1.04, .86, c.fur, 0, .5, 0); box(body, .84, .74, .12, c.belly, 0, .42, .4); torus(body, .2, .065, 3.9, glow, 0, .72, .48).rotation.z = 1.9; // A crescent moon on the chest.
  const head = pivot(body, 0, 1.06, .06); box(head, 1.18, .94, .96, c.fur, 0, .44, .02); box(head, .62, .42, .4, c.belly, 0, .26, .58); box(head, .24, .16, .12, 0x2a2438, 0, .42, .8); eyes(head, .31, .56, .5, .115);
  for (const s of SIDES) { ball(head, .25, c.fur, s * .46, .94, -.06).scale.z = .6; ball(head, .15, pink ? c.belly : 0xffc4d8, s * .46, .94, .06).scale.z = .5; }
  const jaw = pivot(head, 0, .1, .4); box(jaw, .4, .1, .36, c.dark, 0, -.04, .18);
  const armL = limb(body, c, -.74, .94, .42, .9), armR = limb(body, c, .74, .94, .42, .9), legL = limb(body, c, -.33, .06, .46, .84), legR = limb(body, c, .33, .06, .46, .84), tail = pivot(body, 0, .16, -.42); ball(tail, .23, c.fur, 0, 0, -.06);
  for (const a of [armL, armR]) for (let i = 0; i < 3; i++) cone(a, .05, .2, 0xffffff, (i - 1) * .13, -.92, .24, 5).rotation.x = 2;
  if (cheese) { const hat = pivot(head, 0, 1.02, -.04); box(hat, .8, .4, .6, 0xffc83a, 0, .1, 0); for (const [x, y, z, r] of [[.2, .1, .3, .1], [-.18, .18, .3, .08], [-.05, .02, .3, .06]]) ball(hat, r, 0xc8841c, x, y, z).scale.z = .3; for (const s of SIDES) ball(body, .13, 0xe0a02a, s * .6, .7, .1).scale.x = .3; }
  if (pink) bow(head, .4, .96, .3); else if (gem) { for (let i = 0; i < 5; i++) { const q = i - 2; cone(head, .13, .56 - Math.abs(q) * .1, glow, q * .19, 1.08 - Math.abs(q) * .04, -.08, 5).rotation.z = -q * .2; } for (const s of SIDES) for (let i = 0; i < 2; i++) cone(body, .13, .46, glow, s * (.56 + i * .1), 1.06 - i * .1, -.2 - i * .14, 5).rotation.z = -s * .7; }
  return { root, body, head, jaw, armL, armR, legL, legR, tail, flames: [], trunk: null, neck: 1.8, mouth: 1.75 };
}

function turtle(form) {
  const pink = form === 'pink', leafy = form === 'ring', c = pink ? pinked(PINK) : leafy ? { fur: 0xa8e06a, dark: 0x5a9a3a, belly: 0xfffad0, trim: 0xe0508a } : { fur: 0x5fd0b0, dark: 0x2f8f86, belly: 0xfff4cc, trim: 0x4a3ab8 }, root = new THREE.Group(), body = pivot(root, 0, .78, 0), plate = pink ? c.dark : leafy ? 0xc23a7a : 0x4a3ab8, rim = pink ? c.belly : leafy ? 0xff9ac8 : 0x8f7af0, glow = pink ? c.belly : GOLD();
  box(body, .92, .98, .56, c.fur, 0, .48, .1); box(body, .74, .84, .12, c.belly, 0, .46, .38); for (let i = 0; i < 3; i++) box(body, .76, .035, .02, c.dark, 0, .26 + i * .22, .445);
  // The shell: a dome on the back, ringed, with a sky full of stars on it.
  const shell = pivot(body, 0, .52, -.16), dome = ball(shell, .86, plate, 0, 0, -.06); dome.scale.set(1, 1.08, .62); const edge = ball(shell, .92, rim, 0, 0, .02); edge.scale.set(1, 1.08, .22);
  for (const [x, y, z, r, ry, rx] of [[0, .1, -.6, .3, 0, 0], [.48, .42, -.42, .17, -.8, .5], [-.5, .36, -.42, .15, .8, .45], [.46, -.38, -.43, .15, -.8, -.5], [-.42, -.42, -.43, .18, .7, -.5]]) { const s = sticker(shell, r, glow, x, y, z); s.rotation.set(-rx, Math.PI - ry, 0); }
  const head = pivot(body, 0, 1.02, .16); ball(head, .56, c.fur, 0, .42, .02).scale.set(1.05, .92, 1); ball(head, .36, c.belly, 0, .24, .32).scale.set(1.1, .6, .75); eyes(head, .26, .52, .48, .13); for (const s of SIDES) { ball(head, .035, 0x2a2438, s * .07, .33, .59); ball(head, .1, 0xffa8b8, s * .4, .32, .36).scale.z = .4; }
  const jaw = pivot(head, 0, .14, .2); box(jaw, .34, .08, .3, c.dark, 0, 0, .18);
  const armL = limb(body, c, -.62, .86, .32, .74, .08), armR = limb(body, c, .62, .86, .32, .74, .08), legL = limb(body, c, -.27, .06, .4, .82, .06), legR = limb(body, c, .27, .06, .4, .82, .06), tail = pivot(body, 0, -.06, -.5); cone(tail, .14, .46, c.fur, 0, 0, -.14, 6).rotation.x = -1.7;
  if (pink) bow(head, .34, .94, .1); else { const ring = torus(head, .66, .05, 6.283, mat(0xbfefff, { rough: .1, glow: 0x4fc4ff, power: .6 }), 0, .98, 0); ring.rotation.x = 1.75; } // A small planet ring over its head.
  return { root, body, head, jaw, armL, armR, legL, legR, tail, flames: [], trunk: null, spins: true, neck: 1.8, mouth: 1.7 };
}

function cheetah(form) {
  const pink = form === 'pink', hot = form === 'meteor', c = pink ? pinked(PINK) : hot ? { fur: 0xff9a5a, dark: 0x5a1f2a, belly: 0xffeccc, trim: 0xff5a1a } : { fur: 0xffc55a, dark: 0x4a2f6a, belly: 0xfff4dc, trim: 0x46d8ff }, root = new THREE.Group(), body = pivot(root, 0, .78, 0), spot = pink ? c.dark : hot ? 0x5a1f2a : 0x4a2f6a, blue = pink ? c.trim : hot ? mat(0xff8a2a, { rough: .3, glow: 0xff4a08, power: 1.2 }) : mat(0x46d8ff, { rough: .3, glow: 0x1a9aff, power: 1 });
  box(body, .82, 1.0, .58, c.fur, 0, .5, 0); box(body, .54, .76, .1, c.belly, 0, .48, .27); for (let i = 0; i < 14; i++) { const s = i % 2 ? 1 : -1, back = i > 7; ball(body, .085, spot, back ? ((i % 3) - 1) * .26 : s * .41, .2 + (i % 4) * .22, back ? -.29 : -.12 + (i % 3) * .12).scale[back ? 'z' : 'x'] = .3; }
  const head = pivot(body, 0, 1.03, .05); box(head, 1.02, .88, .86, c.fur, 0, .42, .02); box(head, .52, .36, .3, c.belly, 0, .22, .5); box(head, .18, .12, .1, 0x2a2438, 0, .36, .66); eyes(head, .28, .52, .45, .12);
  for (const s of SIDES) { box(head, .05, .34, .05, spot, s * .27, .22, .47).rotation.z = s * .18; ball(head, .19, c.fur, s * .38, .92, -.04).scale.z = .55; ball(head, .11, spot, s * .38, .93, .05).scale.z = .5; ball(head, .07, spot, s * .2, .86, .2).scale.y = .4; ball(head, .07, spot, s * .51, .6, -.1).scale.x = .4; }
  const jaw = pivot(head, 0, .06, .36); box(jaw, .34, .08, .28, c.dark, 0, -.02, .14);
  const armL = limb(body, c, -.56, .9, .27, .86), armR = limb(body, c, .56, .9, .27, .86), legL = limb(body, c, -.23, .06, .33, .84), legR = limb(body, c, .23, .06, .33, .84);
  const tail = pivot(body, 0, .2, -.28); let p = tail; p.rotation.x = .5; for (let i = 0; i < 6; i++) { box(p, .19, .19, .34, i === 5 ? blue : i % 2 ? spot : c.fur, 0, 0, -.14); p = pivot(p, 0, .05, -.28); }
  const flames = []; if (pink) bow(head, .38, .94, .22); else { box(body, .9, .2, .66, blue, 0, .98, 0); for (let i = 0; i < 4; i++) flames.push(cone(p, .16 - i * .02, .5 - i * .06, i % 2 ? mat(0xffffff, { glow: 0x9fe8ff, power: 1 }) : blue, (i - 1.5) * .07, .16 + i * .04, .02, 5)); for (let i = 0; i < 3; i++) cone(head, .1, .42, blue, 0, .92 - i * .04, .16 - i * .22, 5).rotation.x = -.8; }
  return { root, body, head, jaw, armL, armR, legL, legR, tail, flames, trunk: null, neck: 1.75, mouth: 1.65 };
}
function otter(form) {
  const pink = form === 'pink', glass = form === 'mirror', c = pink ? pinked(PINK) : glass ? { fur: 0x7a8ad0, dark: 0x3f4a8a, belly: 0xf0f8ff, trim: 0xb8f0ff } : { fur: 0xa87a5a, dark: 0x5f4030, belly: 0xffecd0, trim: 0x5ad8f0 }, root = new THREE.Group(), body = pivot(root, 0, .78, 0), air = mat(0xc8f4ff, { rough: .05, alpha: .28, glow: 0x5ac8ff, power: .3 });
  box(body, .86, 1.04, .66, c.fur, 0, .5, 0); box(body, .6, .84, .1, c.belly, 0, .48, .31); const shell = pivot(body, 0, .5, .4); for (let i = -2; i < 3; i++) { const q = cone(shell, .11, .42, pink ? c.trim : i % 2 ? 0xffffff : 0xffb8d0, i * .085, .02, 0, 5); q.rotation.set(Math.PI, 0, i * .32); q.scale.z = .4; } // The otter's favourite shell.
  const head = pivot(body, 0, 1.04, .05); ball(head, .62, c.fur, 0, .4, 0).scale.set(1.08, .86, .95); for (const s of SIDES) { ball(head, .23, c.belly, s * .14, .24, .5); ball(head, .13, c.dark, s * .52, .72, -.05); for (let i = 0; i < 3; i++) box(head, .4, .02, .02, pink ? c.dark : 0xffffff, s * .46, .28 - i * .08, .5).rotation.z = s * (.18 - i * .18); } ball(head, .13, 0x2a2438, 0, .38, .64).scale.y = .7; eyes(head, .28, .52, .5, .12);
  const jaw = pivot(head, 0, .1, .4); box(jaw, .24, .07, .2, c.dark, 0, 0, .1); if (!pink) { const helmet = ball(head, .86, air, 0, .42, .06); helmet.castShadow = false; torus(head, .56, .08, 6.283, mat(c.trim, { rough: .3, glow: 0x20a8d8, power: .4 }), 0, -.06, .04).rotation.x = 1.571; } else bow(head, .32, .92, .2);
  const armL = limb(body, c, -.56, .86, .27, .7, .04), armR = limb(body, c, .56, .86, .27, .7, .04), legL = limb(body, c, -.25, .06, .36, .82), legR = limb(body, c, .25, .06, .36, .82), tail = pivot(body, 0, .1, -.32); let p = tail; for (let i = 0; i < 4; i++) { box(p, .36 - i * .03, .2, .38, i % 2 ? c.dark : c.fur, 0, 0, -.14); p = pivot(p, 0, .03, -.28); }
  if (!pink) for (const s of SIDES) { box(body, .24, .62, .22, 0xf0f4ff, s * .2, .6, -.42); ball(body, .11, mat(c.trim, { glow: 0x20a8d8, power: .9 }), s * .2, .95, -.42); }
  return { root, body, head, jaw, armL, armR, legL, legR, tail, flames: [], trunk: null, neck: 1.75, mouth: 1.6 };
}
Object.assign(special, { bear, turtle, cheetah, otter });

// ---- Two more families. look: mom, the colour of her first baby, or pink.
const OWL = { mom: { fur: 0xffffff, dark: 0x8f9fd0, belly: 0xeaf0ff }, silver: { fur: 0xb4c2ea, dark: 0x5a6cb4, belly: 0xf4f7ff }, pink: { fur: 0xff9ecb, dark: 0xd2488f, belly: 0xffe8f3 } };
export function owl(age, { pink = false, look = pink ? 'pink' : 'mom' } = {}) {
  const stage = look === 'mom' ? 2 : age, c = OWL[look], root = new THREE.Group(), body = pivot(root, 0, .78, 0), gold = GOLD();
  box(body, .98, 1.02, .8, c.fur, 0, .5, 0); box(body, .72, .84, .12, c.belly, 0, .46, .38); for (let r = 0; r < 3; r++) for (let i = 0; i < 4 - r % 2; i++) { const f = cone(body, .085, .17, c.dark, (i - (3 - r % 2) / 2) * .19, .72 - r * .22, .45, 4); f.rotation.x = Math.PI; f.scale.z = .3; }
  const head = pivot(body, 0, 1.06, .04); head.scale.setScalar([1.14, 1, .98][stage]); ball(head, .66, c.fur, 0, .4, 0).scale.set(1.05, .88, .92);
  for (const s of SIDES) { const disc = ball(head, .34, c.belly, s * .25, .42, .4); disc.scale.z = .5; ball(head, .19, gold, s * .25, .45, .52).scale.z = .5; ball(head, .11, mat(0x18203a, { rough: .1 }), s * .25, .45, .6).scale.z = .5; ball(head, .035, 0xffffff, s * .25 + .04, .5, .655); const tuft = cone(head, .15, .34 + stage * .08, c.dark, s * .42, .92, .02, 4); tuft.rotation.z = -s * .5; }
  const top = cone(head, .1, .26, 0xffb23a, 0, .3, .64, 4); top.rotation.x = 2.7; const jaw = pivot(head, 0, .24, .5); cone(jaw, .07, .14, 0xe0902a, 0, 0, .08, 4).rotation.x = 2.2;
  if (stage) sticker(head, .15 + stage * .03, gold, 0, .82, .5).rotation.x = -.5;
  const wing = s => { const p = pivot(body, s * .52, .94, 0); for (let i = 0; i < 4; i++) box(p, .16, .5 + i * .14, .26, i % 2 ? c.dark : c.fur, s * .03, -.26 - i * .1, .26 - i * .2); return p; }, foot = s => { const p = pivot(body, s * .24, .04, 0); box(p, .3, .52, .34, c.fur, 0, -.2, 0); for (let i = -1; i < 2; i++) box(p, .1, .12, .34, 0xffb23a, i * .13, -.72, .14); box(p, .14, .3, .14, 0xffb23a, 0, -.56, 0); return p; };
  const armL = wing(-1), armR = wing(1), legL = foot(-1), legR = foot(1), tail = pivot(body, 0, .08, -.38); for (let i = -1; i < 2; i++) box(tail, .24, .09, .6, i ? c.dark : c.fur, i * .2, -.04, -.22).rotation.y = -i * .25;
  if (look === 'pink') bow(head, .4, .9, .28); if (look === 'mom') { const f = pivot(head, -.44, .74, .34); for (let i = 0; i < 5; i++) ball(f, .1, 0x9fc0ff, Math.sin(i * 1.257) * .13, Math.cos(i * 1.257) * .13, 0).scale.z = .5; ball(f, .08, 0xffe04a, 0, 0, .05); }
  return { root, body, head, jaw, armL, armR, legL, legR, tail, flames: [], trunk: null, top: .94, neck: 1.8, mouth: 1.7 };
}

const WHALE = { mom: { fur: 0x4a6ae0, dark: 0x2c3f9c, belly: 0xe4ecff }, starry: { fur: 0x3a3a9c, dark: 0x22205e, belly: 0xc8d4ff }, pink: { fur: 0xff9ecb, dark: 0xd2488f, belly: 0xffe8f3 } };
/** It swims through the sky, so there are no legs, and its body lies along z. */
export function whale(age, { pink = false, look = pink ? 'pink' : 'mom' } = {}) {
  const stage = look === 'mom' ? 2 : age, c = WHALE[look], root = new THREE.Group(), body = pivot(root, 0, .78, 0), gold = GOLD(), head = pivot(body, 0, .75, .35);
  const lump = (p, r, m, x, y, z, a, b, d) => { ball(p, r, m, x, y, z).scale.set(a, b, d); };
  lump(head, .86, c.fur, 0, 0, .1, 1, .86, 1.12); lump(head, .8, c.belly, 0, -.22, .2, .98, .68, 1.08); lump(body, .78, c.fur, 0, .74, -.45, .95, .84, 1.25); lump(body, .66, c.belly, 0, .52, -.4, .95, .7, 1.2);
  for (let i = -2; i < 3; i++) box(head, .035, .035, .7, c.dark, i * .17, -.68 + Math.abs(i) * .05, .42).rotation.x = -.32; eyes(head, .62, .02, .72, [.15, .13, .12][stage]); for (const s of SIDES) ball(head, .11, 0xff9ab8, s * .7, -.18, .56).scale.x = .4;
  const jaw = pivot(head, 0, -.3, .5); box(jaw, .8, .05, .05, c.dark, 0, .1, .56);
  for (let i = 0; i < 6 + stage * 3; i++) { const a = -1.15 + (i * .618 % 1) * 2.3, z = .5 - (i / (6 + stage * 3)) * 1.7, r = z > -.1 ? .87 : .76, s = sticker(body, .08 + (i % 3) * .035, gold, Math.sin(a) * r * .97, .76 + Math.cos(a) * r * .84, z); s.rotation.set(-Math.PI / 2 * Math.cos(a), Math.sin(a) * 1.4, 0); }
  const fin = s => { const p = pivot(body, s * .7, .5, .15); for (let i = 0; i < 3; i++) box(p, .46, .12, .56 - i * .13, i === 2 ? c.dark : c.fur, s * (.18 + i * .36), -.04 - i * .05, -i * .13); return p; }, armL = fin(-1), armR = fin(1), legL = pivot(body), legR = pivot(body);
  const tail = pivot(body, 0, .76, -1.25); ball(tail, .46, c.fur, 0, 0, -.05).scale.set(.85, .75, 1.2); box(tail, .4, .32, .6, c.fur, 0, .03, -.55); for (const s of SIDES) { const f = box(tail, .8, .12, .46, c.dark, s * .38, .08, -.98); f.rotation.y = s * .5; }
  const spout = pivot(head, 0, .74, -.2); ball(spout, .13, c.dark, 0, 0, 0).scale.y = .4; if (stage) for (let i = 0; i < 3; i++) { const a = (i - 1) * .7; sticker(spout, .11, gold, Math.sin(a) * .26, .3 + Math.cos(a) * .12, 0); }
  if (look === 'pink') bow(head, .36, .74, .4); if (look === 'mom') { const f = pivot(head, -.44, .66, .4); for (let i = 0; i < 5; i++) ball(f, .11, 0xff9ad0, Math.sin(i * 1.257) * .14, .02, Math.cos(i * 1.257) * .14).scale.y = .5; ball(f, .09, 0xffe04a, 0, .06, 0); }
  return { root, body, head, jaw, armL, armR, legL, legR, tail, flames: [], trunk: null, swims: true, flat: true, spout, top: .8, neck: 1.9, mouth: 1.6 };
}
