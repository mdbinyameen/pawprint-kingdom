import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import * as R from './rules.js';
import { World, EDGE } from './world.js';
import { hero, animateHero, animateMove, enemyModels, heart, banana, dung, leafBall, spike, stones, berry, fruits, feather, star, soap, cheeseBall } from './models.js';
import { Particles, Markers, Vines, planet, tunnel } from './fx.js';
import { creatures, sting } from './creatures.js';
import { newcomers } from './newcomers.js';
import { moonfolk } from './moonfolk.js';
import { growers, GROWTH, RAINBOW, egg } from './growers.js';
import * as audio from './audio.js';
import { buildCutscene } from './cutscenes.js';
import { showIndex } from './gallery.js';
import { flag, ship, space, galaxy, warp, route, rescue } from './space.js';

const $ = id => document.getElementById(id);
const query = new URLSearchParams(location.search), demo = query.get('demo');
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

// ---- Storage and settings
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { if (demo) return; try { localStorage.setItem(k, v); } catch { /* storage full or off */ } } };
const settings = { quality: 'medium', theme: 'night', track: 'meadow', musicLevel: .35, volume: .7, sens: 1, shake: !matchMedia('(prefers-reduced-motion: reduce)').matches };
try { const s = JSON.parse(store.get('heartpaw.settings')) || {}; if (['night','day'].includes(s.theme)) settings.theme = s.theme;
  if (['meadow','world','off'].includes(s.track)) settings.track = s.track;
  if (s.volume === 0 && s.musicLevel == null) settings.musicLevel = 0;
  if (['low', 'medium', 'high'].includes(s.quality)) settings.quality = s.quality; for (const [k, a, b] of [['musicLevel', 0, 1], ['volume', 0, 1], ['sens', .4, 2]]) if (Number.isFinite(s[k])) settings[k] = clamp(s[k], a, b); if (typeof s.shake === 'boolean') settings.shake = s.shake; } catch { /* defaults */ }
function applyMix() {
  document.body.dataset.theme = settings.theme;
  audio.setVolume(settings.volume);
  audio.soundtrack(settings.track, settings.musicLevel);
}
applyMix();
if (demo && query.get('quality')) settings.quality = query.get('quality');
const QUALITY = { low: { shadow: 0, grass: 3500, ratio: 1, bloom: false }, medium: { shadow: 1024, grass: 9000, ratio: 1.4, bloom: true }, high: { shadow: 2048, grass: 17000, ratio: 2, bloom: true } };

// ---- Renderer
const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: settings.quality !== 'low', powerPreference: 'high-performance', preserveDrawingBuffer: !!demo });
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(58, 1, .1, 900);
const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: settings.quality === 'high' ? 4 : 2 });
const composer = new EffectComposer(renderer, target), bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), .42, .55, .92);
composer.addPass(new RenderPass(scene, camera)); composer.addPass(bloom); composer.addPass(new OutputPass());
const glow = new Particles(1500, true), dust = new Particles(900, false), markers = new Markers(scene), vines = new Vines(scene);
scene.add(glow.points, dust.points);
let ratioCut = 1, plain = false, leaving = false;
function resize() {
  const w = innerWidth || 1, h = innerHeight || 1, q = QUALITY[settings.quality], r = Math.min(devicePixelRatio || 1, q.ratio) * ratioCut;
  renderer.setPixelRatio(r); renderer.setSize(w, h, false); composer.setPixelRatio(r); composer.setSize(w, h); camera.aspect = w / h; camera.fov = w < h ? 72 : 58; camera.updateProjectionMatrix(); glow.scale.value = dust.scale.value = h * r * .9;
}
addEventListener('resize', resize);

// ---- Game state
// The gorilla took a place in the middle of the heroes. Saves from before that move up once, so nobody loses a level.
if (!demo && store.get('heartpaw.order') === '2') { // The gorilla stood before the desert fox for a while.
  const g = R.GORILLA, [ape, fox] = [g - 1, g].map(i => moveOld(store.get(`heartpaw.animal.${i}`), R.swapSave)); store.set('heartpaw.save', moveOld(store.get('heartpaw.save'), R.swapSave)); store.set(`heartpaw.animal.${g}`, ape); store.set(`heartpaw.animal.${g - 1}`, fox);
  store.set('heartpaw.galaxy.2', moveOld(store.get('heartpaw.galaxy.2'), v => (Number.isInteger(+v) ? String(R.swapped(+v)) : v))); if (+store.get('heartpaw.unlocked') === g - 1) store.set('heartpaw.unlocked', String(g)); // Whoever had the gorilla keeps it, and gets the fox too.
  store.set('heartpaw.order', '3');
} else if (!demo && store.get('heartpaw.order') !== '3') {
  store.set('heartpaw.save', moveOld(store.get('heartpaw.save'), R.moveSave)); for (let i = R.RUNS.length - 1; i >= R.GORILLA; i--) store.set(`heartpaw.animal.${i}`, i > R.GORILLA ? moveOld(store.get(`heartpaw.animal.${i - 1}`), R.moveSave) : '');
  for (const k of ['heartpaw.unlocked', 'heartpaw.galaxy.2']) store.set(k, moveOld(store.get(k), v => (Number.isInteger(+v) ? String(R.movedUp(+v)) : v)));
  const old = R.parseIndex(store.get('heartpaw.index')); if (old) store.set('heartpaw.index', JSON.stringify([...old].filter(id => !/^(hero|pal):unicorn/.test(id)))); // The unicorns are new ones, still to be found.
  store.set('heartpaw.order', '3');
}
function moveOld(text, fn) { return text ? fn(text) : ''; }
let nest = null, luckyGorilla = store.get('heartpaw.rainbow') === '1';
let save = R.parseSave(store.get('heartpaw.save')) || R.newSave(), mode = 'menu', world = null, me = null, pal = null, t = 0, cut = null, set = null;
let enemies = [], shots = [], berries = [], jobs = [], labels = [];
const P = { pos: V(), vel: V(), yaw: 0, air: false, hp: 100, cd: 0, small: 0, move: 0, attack: 0, safe: 0, heart: 2, calm: 9, burn: 0, burnSafe: 0, down: 0, size: 1 };
const palPos = V(), cam = { yaw: Math.PI, pitch: .34, shake: 0, at: V() }, look = V();
const persist = () => store.set('heartpaw.save', JSON.stringify(save));
const later = (s, fn) => jobs.push({ s, fn });
const mouth = () => V(Math.sin(P.yaw) * .9 * P.size, me.mouth * P.size, Math.cos(P.yaw) * .9 * P.size).add(P.pos);

function enterWorld(id, planet = R.planetOf(save)) {
  if (world?.id === id && world.planet === planet) return;
  clearFoes(); world?.dispose();
  const q = QUALITY[settings.quality]; renderer.shadowMap.enabled = !!q.shadow; const last = R.RUNS.findLastIndex(r => r.world === planet), claimed = (unlocked > last || (save.finished && planet === R.planetOf(save))) && ['fire', 'jungle', 'icy', 'canopy', 'rainbow', 'cheese', 'peaks', 'ring', 'mirror', 'meteor', 'starsea'].includes(id); world = new World(id, q, planet, claimed); scene.add(world.group); scene.fog = world.fog; scene.background = null;
  renderer.toneMappingExposure = world.theme.exposure; document.body.dataset.world = id; audio.setWorld(id);
}
function dress(animal, form, stage = save.phase) {
  for (const m of [me, pal]) m?.root.removeFromParent();
  const grower = growers[animal]; P.size = grower ? GROWTH[animal][stage] : 1;
  const family = R.EGGS[animal], who = { ...(R.runOf(save).animal === animal ? save : { run: R.RUNS.findIndex(r => r.animal === animal) }), phase: stage }, baby = family && R.babyOf(who);
  me = family ? grower(stage, { look: R.lookOf(who) }) : grower ? grower(stage) : hero(animal, form); pal = family ? grower(0, { look: baby ?? R.BABIES[animal]?.[0] ?? 'black' }) : grower ? grower(0, { pink: true }) : hero(animal, 'pink', { grass: 0, water: .35, fire: .15 }[form]); pal.root.scale.setScalar(.5); me.root.scale.setScalar(grower ? P.size : animal === 'elephant' ? 1.18 : 1); scene.add(me.root, pal.root);
  pal.rider = !!family; pal.away = pal.rider && !baby; pal.look = baby; pal.root.visible = !pal.away; if (pal.rider) pal.root.rotation.order = 'YXZ';
}
/** The baby lies on its belly on top of the hero's head. */
function seat() {
  if (pal.away) { pal.root.visible = false; return; } pal.root.visible = true; me.root.updateMatrixWorld(true); const s = pal.root.scale.x; animateHero(pal, t + 1, 0, false, clamp(P.throw * 3, 0, 1));
  const yaw = me.root.rotation.y, top = me.head.localToWorld(V(0, me.top, -.12)), back = 1.3 * s;
  if (pal.flat) { pal.root.position.set(top.x, top.y - .62 * s, top.z); pal.root.rotation.set(Math.sin(t * 1.7) * .05, yaw, 0); return; } // A whale lies there as it is.
  pal.root.position.set(top.x - Math.sin(yaw) * back, top.y + .3 * s, top.z - Math.cos(yaw) * back); pal.root.rotation.set(1.57, yaw, 0);
  pal.head.rotation.x = -1.1 + Math.sin(t * 1.7) * .06; pal.armL.rotation.set(-2.7, 0, -.35); pal.armR.rotation.set(-2.7, 0, .35); pal.legL.rotation.x = Math.sin(t * 5) * .25; pal.legR.rotation.x = -Math.sin(t * 5) * .25;
}
function clearFoes() { for (const e of enemies) drop(e); for (const s of shots) s.obj?.removeFromParent(); for (const b of berries) b.obj.removeFromParent(); enemies = []; shots = []; berries = []; jobs = []; markers.clear(); dropNest(); }
// ---- The hidden egg
function dropNest() { if (!nest) return; for (const o of [nest.egg, nest.beam]) o.removeFromParent(); nest.beam.geometry.dispose(); nest.beam.material.dispose(); nest = null; }
function placeNest() {
  R.layEgg(save, Math.random()); persist(); let best = null;
  for (let i = 0; i < 90 && !(best && best.bad < .6); i++) {
    const a = Math.random() * 6.283, d = 42 + Math.random() * 34, x = P.pos.x + Math.cos(a) * d, z = P.pos.z + Math.sin(a) * d; if (Math.hypot(x, z) > EDGE - 28) continue;
    const h = world.height(x, z), wet = world.liquid != null && h < world.liquid + 1, slope = Math.max(...[[3, 0], [-3, 0], [0, 3], [0, -3]].map(([p, q]) => Math.abs(world.height(x + p, z + q) - h))), tight = world.colliders.some(o => Math.hypot(o.x - x, o.z - z) < o.r + 4.5);
    const bad = slope * .5 + (wet ? 60 : 0) + (tight ? 20 : 0); if (!best || bad < best.bad) best = { x, z, h, bad };
  }
  const kind = R.eggKind(save), o = egg(kind), color = { rainbow: 0xff2f9a, purple: 0x7a2cff, black: 0xffc21e, silver: 0x8fc4ff, starry: 0xffd24a }[kind], beam = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.7, 90, 14, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .6, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false }));
  o.position.set(best.x, best.h, best.z); beam.position.set(best.x, best.h + 45, best.z); scene.add(o, beam); nest = { egg: o, beam, pos: o.position.clone(), kind, color };
}
function updateNest() {
  nest.egg.rotation.z = Math.sin(t * 20) * .12 * Math.max(0, Math.sin(t * 2.4)); nest.beam.material.opacity = .48 + Math.sin(t * 3) * .12;
  if (Math.random() < .4) { const a = Math.random() * 6.283; dust.emit(nest.pos.x + Math.cos(a) * 1.6, nest.pos.y + .2, nest.pos.z + Math.sin(a) * 1.6, 0, 2.4, 0, nest.color, .5, 1.2); }
  if (P.down <= 0 && Math.hypot(P.pos.x - nest.pos.x, P.pos.z - nest.pos.z) < 1.6 + P.size) foundEgg();
}
function foundEgg() { const before = { ...save }, at = nest.pos.clone(); find(R.eggId(nest.kind)); R.hatchEgg(save); persist(); playCut('egg', before, at); }
/** Points from the camera to the egg, with the number of steps. */
function nestWay() { const x = nest.pos.x - P.pos.x, z = nest.pos.z - P.pos.z, s = Math.sin(cam.yaw), c = Math.cos(cam.yaw), a = Math.atan2(x * c - z * s, -x * s - z * c); return `${'↑↗→↘↓↙←↖'[(Math.round(a / .7854) + 8) % 8]} ${Math.max(1, Math.round(Math.hypot(x, z)))} steps`; }
function drop(e) { e.model.root.removeFromParent(); e.bar?.remove(); }
function begin(at = [0, 0]) {
  leaving = false;
  const w = R.worldOf(save); set?.group.removeFromParent(); set = null; enterWorld(w.id); world.group.visible = true; world.over = false; world.open.value = 0; clearFoes(); dress(R.runOf(save).animal, w.id);
  P.pos.set(at[0], world.height(...at), at[1]); P.vel.set(0, 0, 0); P.hp = R.playerHp(save); P.boost = P.slam = P.cd = P.small = P.move = P.burn = P.burnSafe = P.down = 0; P.safe = 2; P.heart = 3; P.air = false; palPos.copy(P.pos).add(V(-1.6, 0, -1.2)); me.root.rotation.set(0, 0, 0); cam.yaw = P.yaw + Math.PI; cam.at.copy(P.pos);
  P.since = P.throw = 0; if (R.hunting(save)) placeNest(); else if (R.bossDue(save)) spawnBoss(); else if (R.fruitOf(save)?.gift === 'start' && !save.finished && save.phase === 0 && save.level === R.startOf(save)) dropFruit(R.fruitOf(save), P.pos.clone().add(V(Math.sin(P.yaw) * 4.5, 0, Math.cos(P.yaw) * 4.5)), 9999);
  hud();
}
function dropFruit(f, at, life = 20) { const o = f ? fruits[f.look]() : berry(); o.position.copy(at); scene.add(o); berries.push({ obj: o, life, fruit: f }); }

// ---- Enemies. reload is the time from one attack to the next.
const KIND = {
  beetle: { act: 'shot', keep: 8, range: 15, speed: 3.4, windup: .8, reload: 3.4, r: 1, h: 1.9 },
  coral: { act: 'charge', keep: 6, range: 11, speed: 3, windup: .85, reload: 3.6, dash: 14, dashT: 1, r: 1, h: 2.3 },
  lava: { act: 'charge', keep: 13, range: 22, speed: 4, windup: .7, reload: 3.4, dash: 14, dashT: 2.1, r: 1, h: 2.5, dodge: true, burn: true },
  snake: { act: 'charge', keep: 5, range: 10, speed: 5, windup: .75, reload: 2.8, dash: 20, dashT: .5, r: 1.3, h: 3.4, size: 1.25 },
  dragonfly: { act: 'gust', keep: 9, range: 17, speed: 6, windup: .85, reload: 3, r: 1.4, h: 4.6, size: 1.25 },
  golem: { act: 'quake', keep: 6, range: 17, speed: 2.8, windup: .7, reload: 2, r: 2.1, h: 6.6 },
  clownfish: { act: 'charge', keep: 7, range: 15, speed: 5.5, windup: .8, reload: 3, dash: 19, dashT: .9, r: 1.4, h: 3.9, size: 1.2 },
  shark: { act: 'charge', keep: 13, range: 24, speed: 6, windup: 1.4, reload: 10, dash: 27, dashT: 1.1, r: 2, h: 5.2 },
  seaweed: { act: 'erupt', keep: 8, range: 34, speed: 2.4, windup: .7, reload: 3.4, r: 2.4, h: 7 },
  biglava: { act: 'charge', keep: 12, range: 28, speed: 4, windup: 1, reload: 5.5, dash: 18, dashT: 1.7, r: 2, h: 4.8, armor: true },
  dragon: { act: 'breath', keep: 9, range: 17, speed: 3.6, windup: 1.2, reload: 5, r: 2.4, h: 7.4, size: 1.1 },
};
Object.assign(KIND, {
  compy: { act: 'leap', keep: 8, range: 13, speed: 4.6, windup: .8, reload: 3.4, r: .8 },
  raptor: { act: 'charge', keep: 7, range: 13, speed: 4.8, windup: .8, reload: 3.2, dash: 15, dashT: .9, r: 1 },
  ptero: { act: 'sting', keep: 10, range: 17, speed: 4, windup: .8, reload: 3.4, r: 1.1, shot: 0xffe9b0 },
  trike: { act: 'charge', keep: 8, range: 16, speed: 4.4, windup: 1, reload: 4, dash: 19, dashT: 1, r: 1.7, size: 1.2 },
  trikemom: { act: 'charge', keep: 10, range: 19, speed: 4.6, windup: 1.1, reload: 4, dash: 21, dashT: 1.1, r: 2.4, size: 1.8 },
  rival: { act: 'charge', keep: 7, range: 14, speed: 5, windup: .9, reload: 4, dash: 22, dashT: .6, r: 1.6, size: GROWTH.trex[2] },
  wisp: { act: 'sting', keep: 9, range: 16, speed: 4, windup: .8, reload: 3.4, r: .8, shot: 0xb48aff },
  gargoyle: { act: 'charge', keep: 7, range: 14, speed: 4.6, windup: .85, reload: 3.3, dash: 16, dashT: .9, r: 1.1 },
  crystalbug: { act: 'leap', keep: 8, range: 14, speed: 4, windup: .8, reload: 3.4, r: 1 },
  griffin: { act: 'gust', keep: 9, range: 17, speed: 6, windup: .85, reload: 3.4, r: 1.7, size: 1.35 },
  hydra: { act: 'erupt', keep: 9, range: 30, speed: 3.4, windup: .8, reload: 3.8, r: 2.4, size: 1.6 },
  shadow: { act: 'breath', keep: 9, range: 17, speed: 5, windup: 1.2, reload: 4, r: 1.7, size: GROWTH.dragon[2] },
});
// The new galaxy. hop: how high it jumps while it circles around you.
const rubble = () => stones(0x8a6a48, 0x6a4e34), sand = () => stones(0xe0b070, 0xb87a40);
Object.assign(KIND, {
  caterpillar: { act: 'shot', keep: 8, range: 15, speed: 3.2, windup: .8, reload: 3.4, r: 1, ball: leafBall, tint: 0x7ccf3e },
  mole: { act: 'erupt', keep: 7, range: 24, speed: 3.6, windup: .8, reload: 3.4, r: 1.7, size: 1.9, spike: rubble },
  weasel: { act: 'charge', keep: 7, range: 15, speed: 6, windup: .75, reload: 2.8, dash: 22, dashT: .7, r: 1.3, size: 1.4 },
  hedgehog: { act: 'charge', keep: 9, range: 20, speed: 3.6, windup: .9, reload: 3.4, dash: 17, dashT: 1.4, r: 1.9, size: 1.45 },
  snowball: { act: 'leap', keep: 8, range: 14, speed: 4.6, windup: .8, reload: 3.4, r: 1, hop: 1.7 },
  iceseal: { act: 'charge', keep: 7, range: 14, speed: 4.2, windup: .85, reload: 3.4, dash: 16, dashT: 1, r: 1 },
  lemming: { act: 'charge', keep: 8, range: 17, speed: 4.4, windup: .9, reload: 3.4, dash: 19, dashT: 1, r: 1.8, size: 1.7 },
  frostfish: { act: 'gust', keep: 9, range: 18, speed: 5.4, windup: .85, reload: 3, r: 1.6, size: 1.3 },
  icemoth: { act: 'breath', keep: 9, range: 17, speed: 4.4, windup: 1.2, reload: 4.6, r: 1.9, size: 1.2, cold: true },
  gecko: { act: 'sting', keep: 8, range: 14, speed: 4.2, windup: .8, reload: 3.4, r: .9, shot: 0xff6a8a },
  meerkat: { act: 'charge', keep: 7, range: 15, speed: 5.2, windup: .8, reload: 3, dash: 20, dashT: .8, r: 1.3, size: 1.35 },
  treefrog: { act: 'leap', keep: 8, range: 14, speed: 4.8, windup: .8, reload: 3.4, r: .9, hop: 1.5 },
  parrot: { act: 'sting', keep: 9, range: 16, speed: 4.4, windup: .8, reload: 3.4, r: .9, shot: 0xffb03a },
  anteater: { act: 'charge', keep: 7, range: 14, speed: 4, windup: .85, reload: 3.4, dash: 15, dashT: .9, r: 1.1 },
  jaguar: { act: 'charge', keep: 7, range: 16, speed: 6, windup: .8, reload: 2.9, dash: 23, dashT: .7, r: 1.5, size: 1.4 },
  harpy: { act: 'gust', keep: 9, range: 18, speed: 6, windup: .85, reload: 2.8, r: 1.6, size: 1.3, tint: 0xd8f0ff },
  cobra: { act: 'breath', keep: 9, range: 17, speed: 4, windup: 1.2, reload: 4.2, r: 2.1, size: 1.2, cold: true, tones: [0x5fe04a, 0xb8f03a, 0x2f9a5a], voice: 'sand' },
  cactus: { act: 'spines', keep: 8, range: 26, speed: 2.8, windup: .8, reload: 3.4, r: 1.5, size: 1.15 },
  dustdevil: { act: 'gust', keep: 9, range: 19, speed: 5, windup: .85, reload: 2.8, r: 1.9, size: 1.2, tint: 0xf0c880 },
  kangaroo: { act: 'leap', keep: 8, range: 15, speed: 6, windup: .75, reload: 3.2, r: 1, hop: 2.3 },
  camel: { act: 'charge', keep: 9, range: 19, speed: 4.6, windup: 1, reload: 3.8, dash: 21, dashT: 1, r: 1.9, size: 1.25 },
  vulture: { act: 'gust', keep: 9, range: 18, speed: 6, windup: .85, reload: 2.8, r: 1.6, size: 1.25, tint: 0xffd0a0 },
  sandworm: { act: 'erupt', keep: 9, range: 32, speed: 3, windup: .8, reload: 3, r: 2.1, size: 1.05, spike: sand },
  trilobite: { act: 'charge', keep: 6, range: 12, speed: 3.6, windup: .8, reload: 3.4, dash: 14, dashT: .9, r: 1 },
  dimetrodon: { act: 'leap', keep: 8, range: 14, speed: 4.2, windup: .8, reload: 3.4, r: 1.1 },
  woolrhino: { act: 'charge', keep: 8, range: 15, speed: 4.2, windup: .9, reload: 3.4, dash: 16, dashT: .9, r: 1.3 },
  dodo: { act: 'leap', keep: 8, range: 16, speed: 5.4, windup: .8, reload: 2.8, r: 1.5, size: 1.35 },
  saber: { act: 'charge', keep: 7, range: 16, speed: 6, windup: .8, reload: 3, dash: 24, dashT: .7, r: 1.6, size: 1.5 },
  mammoth: { act: 'quake', keep: 7, range: 18, speed: 3.4, windup: .8, reload: 2.6, r: 2.5, size: 1.45 },
  cloudlamb: { act: 'leap', keep: 8, range: 14, speed: 4.6, windup: .8, reload: 3.4, r: 1, hop: 1.3 },
  butterfly: { act: 'sting', keep: 9, range: 16, speed: 4.2, windup: .8, reload: 3.4, r: .9, shot: 0xff8fd0 },
  jackalope: { act: 'leap', keep: 8, range: 16, speed: 6, windup: .75, reload: 2.7, r: 1.5, size: 1.45, hop: 1.4 },
  pegasus: { act: 'gust', keep: 9, range: 18, speed: 6, windup: .85, reload: 2.8, r: 1.7, size: 1.4, tint: 0xffe04a },
  stormunicorn: { act: 'breath', keep: 9, range: 17, speed: 5, windup: 1.2, reload: 4, r: 1.6, size: GROWTH.unicorn[2], cold: true, tones: [0x7a3aff, 0x3fb8ff, 0xc08aff] },
});
// The moon. acts: a boss that changes its attack every time.
const dustRock = () => stones(0xc8cdea, 0x8f94b8), cheesy = () => stones(0xffd24a, 0xc88a1c), vine = () => stones(0x3fae6a, 0xff5a8a), night = () => stones(0x5a2ab0, 0x15102c), icePin = () => stones(0x8ff0ff, 0xc8a0ff);
Object.assign(KIND, {
  moonmouse: { act: 'charge', keep: 7, range: 14, speed: 4.8, windup: .8, reload: 3.3, dash: 16, dashT: .9, r: 1 },
  starmoth: { act: 'sting', keep: 9, range: 16, speed: 4.2, windup: .8, reload: 3.4, r: .9, shot: 0xffe27a },
  cratercrab: { act: 'charge', keep: 8, range: 16, speed: 4.6, windup: .9, reload: 3.4, dash: 19, dashT: 1, r: 2.1 },
  moonworm: { act: 'erupt', keep: 9, range: 30, speed: 3, windup: .8, reload: 3.2, r: 1.8, spike: dustRock },
  eclipsewolf: { act: 'charge', keep: 7, range: 17, speed: 6, windup: .8, reload: 2.9, dash: 24, dashT: .8, r: 1.6, size: 1.3 },
  glowbug: { act: 'sting', keep: 8, range: 15, speed: 4, windup: .8, reload: 3.4, r: .9, shot: 0x5affb0 },
  gemlizard: { act: 'charge', keep: 7, range: 14, speed: 4.8, windup: .8, reload: 3.3, dash: 16, dashT: .9, r: 1 },
  gemscorpion: { act: 'spines', keep: 8, range: 24, speed: 4, windup: .8, reload: 3.4, r: 2, shot: 0xa8f4ff },
  mirrorstag: { act: 'charge', keep: 8, range: 18, speed: 5.4, windup: .9, reload: 3.2, dash: 24, dashT: .9, r: 1.7, size: 1.2 },
  gemmantis: { act: 'gust', keep: 8, range: 18, speed: 5.4, windup: .85, reload: 2.7, r: 1.8, size: 1.15, tint: 0x9af0ff },
  cheesemite: { act: 'leap', keep: 8, range: 14, speed: 4.4, windup: .8, reload: 3.4, r: .9, hop: .8 },
  moonant: { act: 'charge', keep: 7, range: 14, speed: 4.8, windup: .8, reload: 3.3, dash: 16, dashT: .9, r: 1 },
  cheeseboar: { act: 'charge', keep: 8, range: 18, speed: 5, windup: .9, reload: 3.2, dash: 22, dashT: 1, r: 1.8, size: 1.3 },
  ratqueen: { act: 'shot', keep: 9, range: 19, speed: 4.4, windup: .75, reload: 2.1, r: 1.6, size: 1.25, ball: cheeseBall, tint: 0xffd24a },
  cheesegolem: { act: 'quake', keep: 7, range: 18, speed: 3.4, windup: .8, reload: 2.5, r: 2.4, tones: [0xffd24a, 0xc88a1c] },
  moongecko: { act: 'sting', keep: 8, range: 14, speed: 4.4, windup: .8, reload: 3.4, r: .9, shot: 0x8a6aff },
  spacesnail: { act: 'charge', keep: 8, range: 16, speed: 3.6, windup: .9, reload: 3.4, dash: 17, dashT: 1, r: 1 },
  cometfox: { act: 'charge', keep: 7, range: 17, speed: 6, windup: .75, reload: 2.7, dash: 25, dashT: .75, r: 1.5, size: 1.45 },
  rockgiant: { act: 'quake', keep: 7, range: 18, speed: 3.2, windup: .8, reload: 2.5, r: 2.5, tones: [0xf4f8ff, 0x8f94b8] },
  nightpanther: { act: 'leap', keep: 8, range: 17, speed: 6, windup: .7, reload: 2.4, r: 1.6, size: 1.4 },
  dustbunny: { act: 'leap', keep: 8, range: 15, speed: 5, windup: .8, reload: 3.4, r: .9, hop: 1.8 },
  cometfish: { act: 'charge', keep: 8, range: 16, speed: 5, windup: .8, reload: 3.3, dash: 19, dashT: .8, r: .9 },
  moontoad: { act: 'leap', keep: 8, range: 17, speed: 4.6, windup: .8, reload: 2.5, r: 2, size: 1.15, hop: 1.4 },
  ringray: { act: 'gust', keep: 9, range: 19, speed: 6, windup: .85, reload: 2.7, r: 1.9, tint: 0xffd88a },
  satspider: { act: 'spines', keep: 9, range: 25, speed: 4.2, windup: .8, reload: 3, r: 2, size: 1.1, shot: 0xff4a6a },
  starbud: { act: 'sting', keep: 8, range: 15, speed: 4, windup: .8, reload: 3.4, r: .8, shot: 0xff8fd0 },
  orbitbee: { act: 'sting', keep: 9, range: 16, speed: 4.6, windup: .8, reload: 3.4, r: .9, shot: 0xffd23e },
  flytrap: { act: 'erupt', keep: 8, range: 30, speed: 2.8, windup: .8, reload: 3, r: 1.9, spike: vine },
  cometcrane: { act: 'gust', keep: 9, range: 19, speed: 6, windup: .85, reload: 2.7, r: 1.7, size: 1.1, tint: 0x9ac8ff },
  titanbeetle: { act: 'charge', keep: 8, range: 19, speed: 4.8, windup: .95, reload: 3, dash: 23, dashT: 1, r: 2.2, size: 1.1 },
  bubblefish: { act: 'sting', keep: 8, range: 15, speed: 4.4, windup: .8, reload: 3.4, r: 1, shot: 0x9fe8ff },
  moonshrimp: { act: 'charge', keep: 7, range: 14, speed: 4.6, windup: .8, reload: 3.3, dash: 16, dashT: .9, r: .9 },
  walrus: { act: 'charge', keep: 8, range: 18, speed: 4.4, windup: 1, reload: 3.2, dash: 21, dashT: 1.1, r: 2.1, size: 1.15 },
  starlobster: { act: 'leap', keep: 8, range: 17, speed: 5, windup: .8, reload: 2.5, r: 2 },
  octoking: { act: 'breath', keep: 9, range: 17, speed: 4, windup: 1.2, reload: 4, r: 2.2, cold: true, tones: [0x2a1a5a, 0x5a3ab0, 0x3ac8c0], voice: 'water' },
  glassfrog: { act: 'leap', keep: 8, range: 14, speed: 5, windup: .8, reload: 3.4, r: .9, hop: 1.6 },
  moonduck: { act: 'charge', keep: 7, range: 15, speed: 5, windup: .8, reload: 3.3, dash: 17, dashT: .9, r: .9 },
  giantswan: { act: 'gust', keep: 9, range: 19, speed: 6, windup: .85, reload: 2.7, r: 2, tint: 0xd8f0ff },
  thundereel: { act: 'charge', keep: 8, range: 19, speed: 5.4, windup: .85, reload: 2.9, dash: 25, dashT: .9, r: 1.7 },
  lakemonster: { act: 'breath', keep: 9, range: 17, speed: 4.2, windup: 1.2, reload: 4, r: 2.4, cold: true, tones: [0x3a8ae0, 0x9ae8ff, 0x20c8c0], voice: 'water' },
  shadowblob: { act: 'leap', keep: 8, range: 15, speed: 4.8, windup: .8, reload: 3.3, r: .9, hop: .9 },
  nightcricket: { act: 'leap', keep: 8, range: 15, speed: 5.4, windup: .75, reload: 3.2, r: .9, hop: 2 },
  shadowhound: { act: 'charge', keep: 8, range: 18, speed: 6, windup: .8, reload: 2.8, dash: 25, dashT: .85, r: 1.8, size: 1.3 },
  shadowraven: { act: 'gust', keep: 9, range: 19, speed: 6, windup: .85, reload: 2.6, r: 1.7, tint: 0xb06aff },
  shadowserpent: { act: 'erupt', keep: 9, range: 30, speed: 5, windup: .8, reload: 2.9, r: 1.8, spike: night },
  sparksprite: { act: 'sting', keep: 9, range: 16, speed: 4.6, windup: .75, reload: 3.2, r: .8, shot: 0xffe04a },
  rocketrat: { act: 'charge', keep: 8, range: 17, speed: 5, windup: .8, reload: 3.2, dash: 21, dashT: .8, r: .9 },
  meteorbull: { act: 'charge', keep: 9, range: 20, speed: 5, windup: .95, reload: 2.9, dash: 25, dashT: 1, r: 2.1, size: 1.2 },
  thunderroc: { act: 'gust', keep: 9, range: 19, speed: 6.4, windup: .8, reload: 2.5, r: 1.9, tint: 0xfff06a },
  meteordragon: { act: 'breath', keep: 9, range: 17, speed: 5, windup: 1.15, reload: 3.8, r: 1.8, size: GROWTH.dragon[2] },
  spacejelly: { act: 'sting', keep: 9, range: 16, speed: 4.2, windup: .8, reload: 3.3, r: .9, shot: 0xb8a0ff },
  meteorbug: { act: 'charge', keep: 7, range: 15, speed: 4.6, windup: .8, reload: 3.2, dash: 18, dashT: .9, r: 1 },
  meteorshark: { act: 'charge', keep: 9, range: 20, speed: 6, windup: .95, reload: 3, dash: 26, dashT: 1, r: 2 },
  spacesquid: { act: 'erupt', keep: 9, range: 30, speed: 4.6, windup: .8, reload: 2.8, r: 2.1, spike: icePin },
  shadowking: { act: 'breath', acts: ['breath', 'erupt', 'quake', 'gust'], keep: 9, range: 17, speed: 5, windup: 1.1, reload: 3.3, r: 2.3, size: 1.1, cold: true, tones: [0x5a1fb0, 0xb06aff, 0x2a0f5a], spike: night, tint: 0xb06aff },
});
// What differs from the part above. No entry means the same moves with another body.
const LOOK = {
  ladybug: { act: 'charge', keep: 6, range: 11, dash: 13, dashT: .9 }, bee: { act: 'sting', keep: 9, range: 16, shot: 0xffd23e }, grasshopper: { act: 'leap', keep: 9, range: 14 },
  jelly: { act: 'sting', keep: 8, range: 14, shot: 0x9ff6ff }, starfish: { act: 'leap', keep: 8, range: 13 },
  boar: { size: 1.35 }, wolf: { size: 1.4 }, bear: { size: 1.3 }, hawk: { size: 1.25 }, bat: { size: 1.25 }, owl: { size: 1.25 }, ram: { size: 1.75 }, rhino: { size: 1.55 }, tortoise: { size: 1.8 },
  puffer: { size: 1.2 }, swordfish: { size: 1.3 }, angler: { size: 1.25 }, croc: { size: 1.35 }, orca: { size: 1.1 }, armadillo: { size: 1.5 }, lion: { size: 1.5 }, phoenix: { size: 1.2 }, dino: { size: 1.4 },
};
const MODELS = { ...enemyModels, ...creatures, ...newcomers, ...moonfolk }, LEAP = .7, bounds = new THREE.Box3();
function spawn(which, x, z) {
  const st = R.enemyStats(save, which), crowd = which === 'minion' && R.worldOf(save).crowd; if (crowd) st.key = st.look = crowd[Math.random() * crowd.length | 0]; // A family meets the same small enemies at every age.
  const own = st.look === st.key, c = own ? { ...KIND[st.key] } : { ...KIND[st.key], size: 0, ...LOOK[st.look] }, tier = which === 'minion' ? save.phase : 0, model = MODELS[st.look](tier); if (c.size) model.root.scale.setScalar(c.size); if (!own || !c.h) c.h = bounds.setFromObject(model.root).max.y;
  const e = { ...st, max: st.hp, c, model, boss: which === 'boss', pos: V(x, world.height(x, z), z), yaw: Math.random() * 6, state: 'move', time: 0, cd: 1 + Math.random() * 2, dir: V(), hit: false, open: 0, punch: 0, hop: 0, awake: false, base: model.root.scale.x, grow: 0, seed: Math.random() * 9 };
  scene.add(model.root); enemies.push(e); if (!e.boss) { e.bar = label('life', ''); e.bar.append(document.createElement('i')); } return e;
}
/** Bosses come to the player: they appear a few steps ahead, on dry and fairly level ground. */
function spawnBoss() {
  world.over = world.clouds && save.phase === 2; // The last dragon is fought in the open sky, above the three worlds.
  const g = world.height(P.pos.x, P.pos.z); let best = null;
  for (let i = 0; i < 16; i++) {
    const a = P.yaw + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .39, x = P.pos.x + Math.sin(a) * 13, z = P.pos.z + Math.cos(a) * 13, h = world.height(x, z), wet = world.liquid != null && h < world.liquid + .6;
    const bad = i * .15 + Math.abs(h - g) + (wet ? 50 : 0) + (Math.hypot(x, z) > EDGE - 6 ? 100 : 0); if (!best || bad < best.bad) best = { x, z, bad };
  }
  const e = spawn('boss', best.x, best.z); e.awake = true; e.cd = 2.4; e.yaw = Math.atan2(P.pos.x - e.pos.x, P.pos.z - e.pos.z);
  dust.burst(40, e.pos, 9, [0xffffff, 0xd8c8a0], 1.4, 1); shake(.6); audio.sfx('roar'); toast(world.over ? `${e.name} is here! Fight above the three worlds!` : `${e.name} is here!`); return e;
}
// Later tries look further out, so enemies also come to a player in the middle of a wide lake.
function spawnMinion() {
  for (let i = 0; i < 24; i++) { const a = Math.random() * 6.283, d = 15 + Math.random() * 15 + i, x = P.pos.x + Math.cos(a) * d, z = P.pos.z + Math.sin(a) * d; if (Math.hypot(x, z) > EDGE - 14 || (world.liquid != null && world.height(x, z) < world.liquid + .5)) continue; return spawn('minion', x, z); }
}
function lowOver(r, height) { return P.pos.y - world.height(P.pos.x, P.pos.z) < height && r; }
function updateEnemy(e, dt) {
  const c = e.c, dx = P.pos.x - e.pos.x, dz = P.pos.z - e.pos.z, d = Math.hypot(dx, dz) || 1; let mv = 0, w = 0, dash = false;
  e.cd -= dt; e.open -= dt; e.grow = Math.min(1, e.grow + dt * 2.5); e.punch = Math.max(0, e.punch - dt * 5);
  e.awake = true; if (d < 18) find(R.foeId(e.look));
  const go = (x, z, s) => { e.pos.x += x * s * dt; e.pos.z += z * s * dt; mv = 1; };
  if (e.state === 'move') {
    e.yaw = turn(e.yaw, Math.atan2(dx, dz), Math.min(1, dt * 5));
    if (e.awake && P.down <= 0) {
      if (d > c.keep + 1) go(dx / d, dz / d, e.boss && d > 20 ? 12 : c.speed); else if (d < c.keep - 2 && c.speed) go(-dx / d, -dz / d, c.speed * .6);
      else if (c.speed) go(-dz / d * Math.sign(Math.sin(e.seed)), dx / d * Math.sign(Math.sin(e.seed)), c.speed * (c.hop ? 1 : .35));
      if (c.hop) e.hop = Math.abs(Math.sin(t * 4.2 + e.seed)) * c.hop;
      const busy = enemies.filter(o => !o.boss && o.state !== 'move').length;
      if (e.cd <= 0 && d < c.range && P.safe < 1 && (e.boss || busy < 2)) {
        if (c.acts) c.act = c.acts[(e.turn = (e.turn ?? -1) + 1) % c.acts.length]; e.state = 'wind'; e.time = c.windup; e.dir.set(dx / d, 0, dz / d); e.yaw = Math.atan2(dx, dz); const y = e.pos.y;
        if (c.act === 'charge') markers.show('lane', e.pos.x, y, e.pos.z, c.r * 2, Math.min(c.dash * c.dashT, 26), e.yaw, c.windup);
        if (c.act === 'leap') { e.land = P.pos.clone(); markers.show('circle', e.land.x, world.height(e.land.x, e.land.z), e.land.z, 1.9, 1.9, 0, c.windup + LEAP); }
        if (c.act === 'breath') markers.show('cone', e.pos.x, y, e.pos.z, 17, 17, e.yaw, c.windup);
        if (c.act === 'gust' && c.acts) markers.show('lane', e.pos.x, y, e.pos.z, 7, 20, e.yaw, c.windup);
        if (c.act === 'quake') markers.show('circle', e.pos.x, y, e.pos.z, 4, 4, 0, c.windup);
      }
    }
  } else if (e.state === 'wind') {
    e.time -= dt; if (c.hop) e.hop *= Math.max(0, 1 - dt * 14); w = 1 - Math.max(0, e.time) / c.windup;
    if (e.time <= 0) { e.cd = c.reload - c.windup; e.hit = false; act(e); }
  } else if (e.state === 'dash') {
    dash = true; e.time -= dt; go(e.dir.x, e.dir.z, c.dash); const near = Math.hypot(P.pos.x - e.pos.x, P.pos.z - e.pos.z);
    if (!e.hit && near < c.r + .75) { if (lowOver(1, Math.min(1.35, c.r * 1.3))) { e.hit = true; c.burn ? burn(e.pos) : hurt(e.dmg, e.pos); } else if (c.dodge) { e.hit = true; e.time = Math.min(e.time, .5); say('Dodged!', P.pos, 'info', 2.6); later(.35, () => { if (enemies.includes(e) && P.down <= 0) defeat(e); }); } }
    if (c.act === 'charge' && Math.random() < .7) (world.underwater ? glow : dust).emit(e.pos.x, e.pos.y + .3, e.pos.z, Math.random() - .5, 1.5, Math.random() - .5, world.underwater ? 0x9fefff : c.burn || c.armor ? 0xff8a2a : 0xb49a6a, .5, .7);
    if (e.time <= 0) { e.state = 'move'; if (c.armor) { e.open = 3.4; say('Its crust cracked. Hit it now!', e.pos, 'info', 5); } }
  } else if (e.state === 'leap') {
    dash = true; e.time -= dt; const k = 1 - Math.max(0, e.time) / LEAP; e.pos.x = e.from.x + (e.land.x - e.from.x) * k; e.pos.z = e.from.z + (e.land.z - e.from.z) * k; e.hop = Math.sin(k * Math.PI) * 3.4;
    if (e.time <= 0) { e.state = 'move'; e.hop = 0; dash = false; (world.underwater ? glow : dust).burst(14, e.pos, 5, [0xd8c8a0, 0xffffff], .8, .5); if (Math.hypot(P.pos.x - e.pos.x, P.pos.z - e.pos.z) < 2 && lowOver(1, .9)) hurt(e.dmg, e.pos); }
  } else if (e.state === 'breath') {
    dash = true; w = .3; e.time -= dt; e.yaw = turn(e.yaw, Math.atan2(dx, dz), dt * .55); const fx = Math.sin(e.yaw), fz = Math.cos(e.yaw), ox = e.pos.x + fx * (c.cold ? 2 : 4.5), oz = e.pos.z + fz * (c.cold ? 2 : 4.5);
    for (let i = 0; i < 9; i++) { const a = e.yaw + (Math.random() - .5) * .62, s = 15 + Math.random() * 7; (c.tones ? dust : glow).emit(ox, e.pos.y + 4.4, oz, Math.sin(a) * s, -4.6 - Math.random() * 2, Math.cos(a) * s, c.tones ? c.tones[i % 3] : c.cold ? (i % 3 ? 0x7fd8ff : 0xffffff) : i % 3 ? 0xff6a14 : 0xffc84a, 1.3 + Math.random(), .75, 0, 1.6); }
    const off = Math.abs(Math.atan2(Math.sin(Math.atan2(dx, dz) - e.yaw), Math.cos(Math.atan2(dx, dz) - e.yaw))); if (!e.hit && d < 16 && off < .36) { e.hit = true; hurt(e.dmg, e.pos); }
    if (e.time <= 0) e.state = 'move';
  }
  for (const o of enemies) if (o !== e && !dash) { const x = e.pos.x - o.pos.x, z = e.pos.z - o.pos.z, q = Math.hypot(x, z), m = c.r + o.c.r; if (q < m && q > .01) { e.pos.x += x / q * (m - q) * .5; e.pos.z += z / q * (m - q) * .5; } }
  if (e.boss) { const q = Math.hypot(e.pos.x, e.pos.z); if (q > EDGE) { e.pos.x *= EDGE / q; e.pos.z *= EDGE / q; } }
  e.pos.y = Math.max(world.height(e.pos.x, e.pos.z), world.liquid ?? -99); if (world.over && e.state !== 'leap') e.hop = .7 + Math.sin(t * 2.2 + e.seed) * .3; const r = e.model.root; r.position.copy(e.pos); r.position.y += e.hop; r.rotation.y = e.yaw; r.scale.setScalar(e.base * e.grow * (1 + e.punch * .18)); e.model.tick(t + e.seed, mv, w, dash, dt);
  if (e.model.core && c.armor) e.model.core.visible = true;
  if (c.armor && e.open > 0 && Math.random() < .5) dust.emit(e.pos.x + (Math.random() - .5) * 3, e.pos.y + 3, e.pos.z + (Math.random() - .5) * 3, 0, 2, 0, 0xd8d0cc, 1.1, .9);
}
function act(e) {
  const c = e.c; e.state = 'move';
  if (c.act === 'charge') { e.state = 'dash'; e.time = c.dashT; if (e.boss) audio.sfx('roar'); }
  else if (c.act === 'leap') { e.state = 'leap'; e.time = LEAP; e.from = e.pos.clone(); audio.sfx('jump'); }
  else if (c.act === 'sting') { const o = sting(c.shot); o.rotation.y = Math.atan2(e.dir.x, e.dir.z); scene.add(o); shots.push({ type: 'sting', obj: o, pos: e.pos.clone().addScaledVector(e.dir, 1.2), dir: e.dir.clone(), v: 14, life: 1.8, dmg: e.dmg }); }
  else if (c.act === 'breath') { e.state = 'breath'; e.time = 1.5; audio.sfx(c.voice ? c.voice : c.tones ? 'rainbow' : c.cold ? 'ice' : 'fire'); audio.sfx('roar'); }
  else if (c.act === 'shot') { const o = (c.ball ?? dung)(); scene.add(o); shots.push({ type: 'dung', tint: c.tint, obj: o, pos: e.pos.clone().addScaledVector(e.dir, 1.4), dir: e.dir.clone(), v: 11, life: 2.2, dmg: e.dmg }); }
  else if (c.act === 'spines') { // Spikes fly out of its own body, with nothing on the ground to show where they land. Most go for the player.
    audio.sfx('hoof kick'); for (let i = 0; i < 7; i++) later(i * .11, () => {
      if (!enemies.includes(e)) return; const at = Math.random() < .7, r = Math.random() * (at ? 1.3 : 9), a = Math.random() * 6.283, x = P.pos.x + Math.cos(a) * r, z = P.pos.z + Math.sin(a) * r, o = sting(c.shot ?? 0xfff0c0), side = Math.random() * 6.283; o.scale.setScalar(1.5); scene.add(o);
      const from = e.pos.clone().add(V(Math.sin(side) * 1.1, 1.4 + Math.random() * 2.8, Math.cos(side) * 1.1)); shots.push({ type: 'spine', obj: o, from, pos: from.clone(), to: V(x, world.height(x, z) + .25, z), k: 0, time: .75, life: 1.7, dmg: e.dmg }); dust.burst(3, from, 3, [0xfff6df, 0x5fae58], .4, .4); audio.sfx('jump');
    });
  }
  else if (c.act === 'gust') { audio.sfx('water'); for (const a of [-.32, 0, .32]) shots.push({ type: 'gust', tint: c.tint, pos: e.pos.clone(), dir: e.dir.clone().applyAxisAngle(V(0, 1, 0), a), v: 15, life: 1.4, dmg: e.dmg }); }
  else if (c.act === 'quake') { audio.sfx('quake'); shake(.5); shots.push({ type: 'quake', tones: c.tones, pos: e.pos.clone(), rad: 1.5, life: 1.15, dmg: e.dmg }); }
  else if (c.act === 'erupt') { const spots = [P.pos.clone(), P.pos.clone().addScaledVector(P.vel, .7)]; for (let i = 0; i < 3; i++) spots.push(P.pos.clone().add(V((Math.random() - .5) * 13, 0, (Math.random() - .5) * 13))); for (const s of spots) { s.y = world.height(s.x, s.z); markers.show('circle', s.x, s.y, s.z, 1.7, 1.7, 0, .85); shots.push({ type: 'erupt', make: c.spike, pos: s, wait: .85, life: 1.7, dmg: e.dmg }); } }
}
function updateShot(s, dt) {
  s.life -= dt; const reach = Math.hypot(P.pos.x - s.pos.x, P.pos.z - s.pos.z);
  if (s.type === 'dung') { s.pos.addScaledVector(s.dir, s.v * dt); s.pos.y = world.height(s.pos.x, s.pos.z) + .5; s.obj.position.copy(s.pos); s.obj.rotateOnWorldAxis(V(s.dir.z, 0, -s.dir.x), s.v * dt * 1.8); if (Math.random() < .4) dust.emit(s.pos.x, s.pos.y - .3, s.pos.z, 0, .6, 0, s.tint ?? 0x7a5a36, .5, .5); if (!s.hit && reach < 1.15 && lowOver(1, 1)) { s.hit = true; s.life = 0; hurt(s.dmg, s.pos); } }
  else if (s.type === 'sting') { s.pos.addScaledVector(s.dir, s.v * dt); s.pos.y = world.height(s.pos.x, s.pos.z) + 1; s.obj.position.copy(s.pos); if (!s.hit && reach < 1.05 && lowOver(1, 1.2)) { s.hit = true; s.life = 0; hurt(s.dmg, s.pos); } }
  else if (s.type === 'gust') { s.pos.addScaledVector(s.dir, s.v * dt); const y = world.height(s.pos.x, s.pos.z); for (let i = 0; i < 3; i++) { const a = t * 16 + i * 2.1; glow.emit(s.pos.x + Math.cos(a) * 1.3, y + 1.3 + Math.sin(a) * 1.1, s.pos.z + Math.sin(a) * 1.3, s.dir.x * 5, .5, s.dir.z * 5, s.tint ?? 0xaef5ff, .55, .4, 0, .8); } if (!s.hit && reach < 1.6 && lowOver(1, 2)) { s.hit = true; hurt(s.dmg, s.pos); } }
  else if (s.type === 'quake') { s.rad += 15 * dt; for (let i = 0; i < 22; i++) { const a = Math.random() * 6.283, x = s.pos.x + Math.cos(a) * s.rad, z = s.pos.z + Math.sin(a) * s.rad; dust.emit(x, world.height(x, z) + .2, z, 0, 3 + Math.random() * 2, 0, i % 3 ? s.tones?.[0] ?? 0x8a7350 : s.tones?.[1] ?? 0x6f9a3a, .8, .4, 9); } if (!s.hit && Math.abs(reach - s.rad) < .9 && lowOver(1, .55)) { s.hit = true; hurt(s.dmg, s.pos); } }
  else if (s.type === 'erupt') { s.wait -= dt; if (s.wait <= 0) { if (!s.obj) { s.obj = (s.make ?? spike)(); s.obj.position.copy(s.pos); scene.add(s.obj); } const k = clamp(-s.wait * 7, 0, 1) * clamp(s.life * 4, 0, 1); s.obj.scale.set(1, Math.max(.01, k), 1); if (!s.hit && s.wait > -.25 && reach < 1.7 && lowOver(1, 3)) { s.hit = true; hurt(s.dmg, s.pos); } } }
  else if (s.type === 'spine') {
    if (s.k < 1) { s.k = Math.min(1, s.k + dt / s.time); const old = s.pos.clone(); s.pos.lerpVectors(s.from, s.to, s.k).y += Math.sin(s.k * Math.PI) * 2.4; s.obj.position.copy(s.pos); s.obj.lookAt(s.pos.clone().multiplyScalar(2).sub(old)); if (s.k >= 1) { dust.burst(5, s.pos, 3, [0xf0cf90, 0xffffff], .5, .4); if (Math.hypot(P.pos.x - s.pos.x, P.pos.z - s.pos.z) < 1.25 && lowOver(1, 1.2)) hurt(s.dmg, s.pos); } }
  }
  else if (s.type === 'toss') { s.k = Math.min(1, s.k + dt / .26); const q = Math.max(0, s.k); s.obj.visible = s.k > 0; s.pos.lerpVectors(s.from, s.to, q).y += Math.sin(q * Math.PI) * (s.arc ?? 1.6); s.obj.position.copy(s.pos); if (s.aim) s.obj.lookAt(s.to); else s.obj.rotation.set(t * 9, 0, t * 15); if (s.grow) s.obj.scale.setScalar(.4 + s.k * s.grow); if (s.k >= 1) { s.life = 0; (s.col ? dust : glow).burst(s.col ? 5 : 14, s.pos, 6, s.col ?? [0xffe04a, 0xffffff], .5, .5); } }
  else if (s.type === 'heart') {
    if (!enemies.includes(s.foe)) { s.life = 0; } else { const to = s.foe.pos.clone().add(V(0, s.foe.c.h * .4, 0)), q = to.distanceTo(s.pos); s.pos.addScaledVector(to.sub(s.pos).normalize(), Math.min(q, 17 * dt)); s.obj.position.copy(s.pos); s.obj.rotation.y += dt * 7; glow.emit(s.pos.x, s.pos.y, s.pos.z, 0, .4, 0, s.tint ?? 0xff5c9a, .45, .5); if (q < 1.1) { s.life = 0; damage(s.foe, R.heartDamage(save), 'love'); glow.burst(12, s.pos, 4, [s.tint ?? 0xff5c9a, 0xffc1d9], .5, .6); } }
  }
  if (s.life <= 0) s.obj?.removeFromParent();
}

// ---- Fighting
function damage(e, n, kind = 'hit') {
  if (!enemies.includes(e) || P.down > 0) return;
  if (e.c.armor && e.open <= 0) { say('Too hot. Wait for its crust to crack.', e.pos, 'info', e.c.h); return; }
  e.awake = true; e.hp -= n; e.punch = 1; say(String(n), e.pos, kind, e.c.h * .8); audio.sfx('hit'); if (e.hp <= 0) defeat(e);
}
function defeat(e) {
  enemies.splice(enemies.indexOf(e), 1); drop(e); const at = e.pos.clone().add(V(0, 1, 0)); glow.burst(e.boss ? 120 : 26, at, e.boss ? 13 : 6, [0xffe27a, 0xff8fbd, 0xffffff], e.boss ? 1.1 : .6, e.boss ? 1.6 : .8, 5); dust.burst(14, at, 4, [0xffffff, 0xd8d0c0], .9, .7);
  const gift = e.boss && R.fruitOf(save)?.gift === 'boss' && save.phase === R.worldOf(save).phases.length - 1; // This boss throws its fruit in the scene that follows.
  if (!gift && (e.boss || Math.random() < R.dropChance(save))) dropFruit(R.dropOf(save), e.pos);
  if (e.boss) return bossDown(e);
  const r = R.minionDefeated(save); if (r === 'none') return; persist(); audio.sfx('kill'); P.hp = Math.min(R.playerHp(save), P.hp + R.playerHp(save) * .05);
  if (r === 'boss') { audio.sfx('level'); for (const o of enemies) { dust.burst(10, o.pos, 3, [0xffffff], .8, .6); drop(o); } enemies = []; shots.forEach(s => s.obj?.removeFromParent()); shots = []; spawnBoss(); } else if (save.level % 10 === 0) { audio.sfx('level'); toast(`Level ${save.level}`); }
}
function bossDown(e) {
  audio.sfx('win'); shake(.8); const before = { ...save }, r = R.bossDefeated(save); if (r === 'run') unlock(); persist(); if (R.runOf(before).animal === 'gorilla' && r === 'run') { luckyGorilla = !!before.lucky; store.set('heartpaw.rainbow', luckyGorilla ? '1' : '0'); }
  shots.forEach(s => s.obj?.removeFromParent()); shots = []; P.safe = 5; P.hp = R.playerHp(before);
  if (r === 'world' && R.fruitOf(before)?.gift === 'boss') find(R.fruitId(R.fruitOf(before).look));
  if (r === 'grow') { leaving = true; toast(`${e.name} defeated!`); later(2, () => playCut('grow', before)); return; }
  if (r === 'phase') { toast(`${e.name} defeated! Stronger enemies are coming.`); return; }
  leaving = true; const up = R.levelAfter(before) - before.level, far = R.farAway(before); toast(`${e.name} defeated!${up ? ` ${up} levels up!` : ''}`); if (up) { text('lvText', `Level ${R.levelAfter(before)}`); $('lv').style.transform = 'scaleX(1)'; audio.sfx('level'); }
  const kind = r === 'finish' ? 'last' : r === 'world' ? (far ? 'hop' : 'world') : R.runOf(before).animal === 'dragon' ? 'finish' : far ? 'depart' : R.leavesWorld(before.run) ? (R.worldOf(before).grows ? 'evolve' : 'voyage') : null;
  later(r === 'run' && !far ? 1.2 : 2.2, () => (kind ? playCut(kind, before) : nextAnimal()));
}
function hurt(n, from) {
  if (P.safe > 0 || P.down > 0 || mode !== 'play') return; P.hp -= n; P.safe = .9; P.calm = 0; say(`-${n}`, P.pos, 'ouch', 2.6); audio.sfx('hurt'); shake(.35); $('hurt').style.opacity = .7;
  if (from) { const a = P.pos.clone().sub(from).setY(0).normalize(); P.vel.x += a.x * 11; P.vel.z += a.z * 11; }
  if (P.hp <= 0) faint();
}
function burn(from) { if (P.burnSafe > 0 || P.safe > 0) return; P.burnSafe = R.BURN.immunity; P.burn = R.BURN.seconds; P.burnByEnemy = !!from; say('Burning!', P.pos, 'ouch', 3); audio.sfx('hurt'); if (from) { const a = P.pos.clone().sub(from).setY(0).normalize(); P.vel.x += a.x * 8; P.vel.z += a.z * 8; } }
function faint() {
  P.hp = 0; P.down = 2.4; P.burn = 0; hud(); leaving = true; R.fainted(save); persist(); audio.sfx('faint'); toast(`You lost all your health. ${R.worldOf(save).name} starts again at level ${save.level}.`); later(2.3, () => begin()); }
function targets(reach, max) {
  return enemies.map(e => { const x = e.pos.x - P.pos.x, z = e.pos.z - P.pos.z; return { e, d: Math.hypot(x, z) - e.c.r, a: Math.atan2(x, z) }; }).filter(o => o.d < reach).sort((a, b) => a.d - b.d).slice(0, 12).filter((o, i, all) => Math.cos(o.a - all[0].a) > .25).slice(0, max);
}
function attack() {
  if (leaving || P.cd > 0 || P.down > 0 || mode !== 'play') return; P.cd = R.ATTACK_COOLDOWN; P.attack = 1; const id = R.worldOf(save).id, form = { clover: 'grass', frozen: 'ice', icy: 'ice', desert: 'sand', equator: 'sand', primal: 'horn', crater: 'slam', crystal: 'slam', cheese: 'slam', peaks: 'feathers', stardust: 'spin', ring: 'spin', bubble: 'bubbles', mirror: 'bubbles', darkside: 'comet', meteor: 'comet', starsea: 'stars' }[id] ?? id, list = targets(14, 3), n = R.playerDamage(save); audio.sfx(id === 'clover' ? id : form); if (list.length) P.yaw = list[0].a; const yaw = P.yaw;
  if (form === 'horn') { // Run at the nearest enemy with the horns down.
    const v = list.length ? clamp(list[0].d * 3.2, 0, 26) : 14; P.vel.x += Math.sin(yaw) * v; P.vel.z += Math.cos(yaw) * v;
    for (let i = 0; i < 12; i++) later(i * .022, () => { for (const k of [-1, 1]) glow.emit(P.pos.x + (Math.sin(yaw) * 1.3 + Math.cos(yaw) * k * .4) * P.size, P.pos.y + 1.6 * P.size, P.pos.z + (Math.cos(yaw) * 1.3 - Math.sin(yaw) * k * .4) * P.size, 0, 0, 0, i % 2 ? 0xffffff : 0xff9a4a, .8, .35, 0, 1.2); dust.emit(P.pos.x, P.pos.y + .3, P.pos.z, (Math.random() - .5) * 4, 2, (Math.random() - .5) * 4, 0xc8ae7c, 1, .6); });
    later(.26, () => { shake(.35); for (const o of list) glow.burst(18, o.e.pos.clone().add(V(0, o.e.c.h * .5, 0)), 8, [0xffffff, 0xff9a4a], .7, .5); });
  }
  else if (form === 'slam') { // Leap at the nearest enemy and land hard: a ring of dust and stars.
    const v = list.length ? clamp(list[0].d * 3.2, 0, 26) : 12; P.vel.x += Math.sin(yaw) * v; P.vel.z += Math.cos(yaw) * v; P.slam = .26;
    later(.26, () => { shake(.55); const tones = { crystal: [0x7ff0ff, 0xc8a0ff], cheese: [0xffd24a, 0xffffff] }[id] ?? [0xd8dcf4, 0xffe27a]; for (let i = 0; i < 70; i++) { const a = i / 70 * 6.283; dust.emit(P.pos.x + Math.cos(a), P.pos.y + .3, P.pos.z + Math.sin(a), Math.cos(a) * 21, 2 + (i % 3) * 2, Math.sin(a) * 21, tones[i % 2], .9, .45, 7); } for (const o of list) glow.burst(14, o.e.pos.clone().add(V(0, o.e.c.h * .5, 0)), 7, tones, .6, .5); });
  }
  else if (form === 'feathers' || form === 'bubbles' || form === 'stars') { // Things that fly to every enemy in reach, or straight ahead.
    me.root.updateMatrixWorld(true); const kind = { feathers: { make: feather, arc: .5, aim: true, size: 1.25, col: [0xe8f0ff, 0x9fb8ff] }, bubbles: { make: soap, arc: .9, grow: 1.1, size: .5, col: [0x9fe8ff, 0xffffff] }, stars: { make: star, arc: 5, size: 1.5, col: [0xffe27a, 0xffffff] } }[form];
    const hands = form === 'feathers' ? [me.armL, me.armR].map(a => a.localToWorld(V(0, -.6, 0))) : [form === 'stars' ? me.spout.localToWorld(V(0, .3, 0)) : mouth()], ends = list.length ? list.map(o => o.e.pos.clone().add(V(0, o.e.c.h * .5, 0))) : [-.35, 0, .35].map(a => V(Math.sin(yaw + a) * 11, .6, Math.cos(yaw + a) * 11).add(P.pos)), n2 = list.length ? Math.ceil(9 / list.length) : 3;
    if (form === 'stars') for (let i = 0; i < 26; i++) dust.emit(hands[0].x, hands[0].y, hands[0].z, (Math.random() - .5) * 5, 9 + Math.random() * 7, (Math.random() - .5) * 5, i % 2 ? 0x9fe0ff : 0xffffff, .5, .6, 18);
    ends.forEach((end, k) => { for (let i = 0; i < n2; i++) { const o = kind.make(), from = hands[(i + k) % hands.length].clone(), to = end.clone().add(V((Math.random() - .5) * 1.6, (Math.random() - .5) * 1.2, (Math.random() - .5) * 1.6)); o.scale.setScalar(kind.size); scene.add(o); shots.push({ type: 'toss', arc: kind.arc + (i % 3) * .5, aim: kind.aim, grow: kind.grow, col: kind.col, obj: o, from, pos: from.clone(), to, k: -(i % 3) * .12, life: 1 }); } });
  }
  else if (form === 'spin' || form === 'comet') { // Rush at the nearest enemy: spinning inside the shell, or as a comet with a tail of light.
    const v = list.length ? clamp(list[0].d * 3.2, 0, 26) : form === 'comet' ? 20 : 14, tones = { stardust: [0x8f7af0, 0xffe27a], ring: [0xff9ac8, 0x8fe08a], darkside: [0x46d8ff, 0xffffff], meteor: [0xff8a2a, 0xffe27a] }[id]; P.vel.x += Math.sin(yaw) * v; P.vel.z += Math.cos(yaw) * v;
    for (let i = 0; i < 16; i++) later(i * .022, () => { if (form === 'spin') for (let k = 0; k < 5; k++) { const a = i * .9 + k * 1.257; dust.emit(P.pos.x + Math.cos(a) * 1.3, P.pos.y + .6 + (k % 3) * .4, P.pos.z + Math.sin(a) * 1.3, -Math.sin(a) * 9, .6, Math.cos(a) * 9, tones[k % 2], .5, .35); } else for (let k = 0; k < 6; k++) (k % 2 ? glow : dust).emit(P.pos.x + (Math.random() - .5) * .9, P.pos.y + .4 + Math.random() * 1.6, P.pos.z + (Math.random() - .5) * .9, -Math.sin(yaw) * 6, .4, -Math.cos(yaw) * 6, tones[k >> 1 & 1], .9, .6); });
    later(.26, () => { shake(.35); for (const o of list) glow.burst(18, o.e.pos.clone().add(V(0, o.e.c.h * .5, 0)), 8, tones, .7, .5); });
  }
  else if (form === 'canopy') { // One big banana for every enemy in reach.
    me.root.updateMatrixWorld(true); const hand = me.armR.localToWorld(V(0, -1, .2)), ends = list.length ? list.map(o => o.e.pos.clone().add(V(0, o.e.c.h * .5, 0))) : [V(Math.sin(yaw) * 11, .5, Math.cos(yaw) * 11).add(P.pos)];
    ends.forEach((to, i) => { const o = banana(save.lucky ? RAINBOW[(i * 2 + (t * 3 | 0)) % 6] : undefined); o.scale.setScalar(1.7); scene.add(o); shots.push({ type: 'toss', obj: o, from: hand.clone(), pos: hand.clone(), to, k: 0, life: 1 }); });
  }
  else if (form === 'rainbow') { // Six colours side by side, straight out of the horn.
    for (let i = 0; i < 26; i++) later(i * .018, () => {
      if (!me.beam) return; me.root.updateMatrixWorld(true); const m = me.beam.getWorldPosition(V()), foe = list[i % Math.max(1, list.length)], to = foe ? foe.e.pos.clone().add(V(0, foe.e.c.h * .5, 0)) : V(Math.sin(yaw) * 13, 1.5, Math.cos(yaw) * 13).add(P.pos), way = to.sub(m), far = way.length() || 1; way.multiplyScalar(34 / far);
      // Solid colours: glowing ones turn white in front of the pale clouds.
      RAINBOW.forEach((c, k) => { for (const q of [0, .009]) dust.emit(m.x + way.x * q, m.y + way.y * q + (2.5 - k) * .2, m.z + way.z * q, way.x, way.y, way.z, c, .55, far / 34, 0, 1.1); });
    });
    later(.26, () => { for (const o of list) glow.burst(24, o.e.pos.clone().add(V(0, o.e.c.h * .5, 0)), 8, RAINBOW, .6, .6); });
  }
  else if (form === 'jungle') { if (list.length) { const o = list[0], v = clamp(o.d * 3.2, 0, 26); P.vel.x += Math.sin(o.a) * v; P.vel.z += Math.cos(o.a) * v; } later(.24, () => { for (const o of list) { const at = o.e.pos.clone().add(V(0, o.e.c.h * .5, 0)); for (let i = 0; i < 14; i++) for (const k of [-1, 1]) glow.emit(at.x + (i - 6.5) * .16 * Math.cos(yaw), at.y + k * 1.5, at.z - (i - 6.5) * .16 * Math.sin(yaw), 0, -k * 9, 0, i % 2 ? 0xffffff : 0xffe9b0, .5, .22, 0, 1.2); } shake(.3); }); }
  else if (form === 'grass') { const ends = list.length ? list.map(o => () => o.e.pos.clone().add(V(0, o.e.c.h * .4, 0))) : [-.3, .3].map(a => { const q = V(Math.sin(yaw + a) * 9, 1, Math.cos(yaw + a) * 9).add(P.pos); return () => q; }); if (ends.length === 1) ends.push(ends[0]); ends.forEach((to, i) => vines.whip(() => V(0, me.neck * P.size, 0).add(P.pos), to, i % 2 ? 1 : -1)); }
  else for (let i = 0; i < 26; i++) later(i * .018, () => { const m = mouth(), foe = list[i % Math.max(1, list.length)], a = foe ? Math.atan2(foe.e.pos.x - m.x, foe.e.pos.z - m.z) : yaw, dist = foe ? foe.d + 2 : 12, wet = form === 'water', s = wet ? 34 : 24; for (let k = 0; k < 4; k++) { const b = a + (Math.random() - .5) * (wet ? .07 : .42); glow.emit(m.x, m.y, m.z, Math.sin(b) * s, (Math.random() - .5) * (wet ? 1 : 5), Math.cos(b) * s, wet ? [0x6fe3ff, 0xd8fbff][k % 2] : form === 'sky' ? [0x8a5aff, 0x8af0ff][k % 2] : form === 'ice' ? [0x5fc8ff, 0xf0fbff][k % 2] : form === 'sand' ? [0xe8a23a, 0xffe0a0][k % 2] : [0xff5a10, 0xffb52e][k % 2], wet ? .55 : 1.2, dist / s, 0, wet ? 1.1 : 1.7); } });
  later(.26, () => list.forEach(o => damage(o.e, n)));
}
// Small attacks. time: how long the move takes. hit: when it lands. fx: what it throws up.
const SMALL = {
  purr: { time: .6, hit: .15, fx: 'ring', col: [0xff9cc4, 0xffe0ee] }, growl: { time: .6, hit: .15, fx: 'ring', col: [0xffd84d, 0xfff3b0] }, yip: { time: .5, hit: .12, fx: 'ring', col: [0xffc85a, 0xfff0c0] },
  stomp: { time: .7, hit: .4, fx: 'ground', late: true, shake: .4, col: [0xb49a6a, 0xe0cfa8] }, thump: { time: .55, hit: .17, fx: 'ground', late: true, col: [0x9be06a, 0xf0ffd0] },
  'neck swing': { time: .75, hit: .33, trail: m => m.head.localToWorld(V(0, .5, .3)), col: [0xffe08a, 0xfff6d0] }, 'wing slap': { time: .55, hit: .22, trail: m => m.armR.localToWorld(V(0, -.75, 0)), col: [0x8fe0ff, 0xffffff] },
  'horn poke': { time: .55, hit: .24, trail: m => m.head.localToWorld(V(0, 1, 1)), col: [0xffb066, 0xffffff] },
  'chest beat': { time: .7, hit: .2, fx: 'ring', col: [0xffe04a, 0xd8ffb0] },
  'hoof kick': { time: .6, hit: .24, trail: m => m.legR.localToWorld(V(0, -.8, .1)), col: [0xffa8e0, 0xffffff] },
  'paw swipe': { time: .6, hit: .26, trail: m => m.armR.localToWorld(V(0, -.9, .2)), col: [0xd8e0ff, 0xffffff] }, hoot: { time: .7, hit: .2, fx: 'ring', col: [0xd8e8ff, 0xffe27a] }, 'shell bump': { time: .65, hit: .26, fx: 'ground', late: true, col: [0x9a86ff, 0xffe27a] },
  'belly slide': { time: .7, hit: .3, fx: 'ground', slide: 12, col: [0x9fe8ff, 0xffffff] }, 'tail whip': { time: .5, hit: .2, trail: m => m.tail.localToWorld(V(0, .6, -1.5)), col: [0x46d8ff, 0xffffff] }, 'fin slap': { time: .65, hit: .28, trail: m => m.armR.localToWorld(V(.8, 0, 0)), late: true, shake: .2, col: [0x9fb8ff, 0xffe27a] },
  roar: { time: .8, hit: .32, fx: 'cone', late: true, shake: .25, col: [0xffb52e, 0xfff3b0] }, 'wing gust': { time: .8, hit: .2, fx: 'cone', col: [0xb48aff, 0xd8fbff] },
};
const smallMove = () => R.runOf(save).small.toLowerCase();
function small() {
  if (leaving || P.small > 0 || P.down > 0 || mode !== 'play') return; const name = smallMove(), s = SMALL[name], near = targets(4.6, 1)[0]; P.small = R.SMALL_COOLDOWN; P.move = s.time; if (near) P.yaw = near.a; if (s.slide) { P.vel.x += Math.sin(P.yaw) * s.slide; P.vel.z += Math.cos(P.yaw) * s.slide; } if (!s.late) audio.sfx(name);
  later(s.hit, () => {
    if (P.down > 0) return; if (s.late) audio.sfx(name); if (s.shake) shake(s.shake);
    if (s.fx === 'cone') for (let i = 0; i < 40; i++) { const a = P.yaw + (Math.random() - .5) * 1.3, v = 9 + Math.random() * 9; glow.emit(P.pos.x + Math.sin(a), P.pos.y + (1.2 + Math.random() * .8) * P.size, P.pos.z + Math.cos(a), Math.sin(a) * v, (Math.random() - .5) * 2, Math.cos(a) * v, s.col[i % 2], .4, .4); }
    else if (s.fx) for (let i = 0; i < 48; i++) { const a = i / 48 * 6.283, low = s.fx === 'ground'; (low ? dust : glow).emit(P.pos.x, P.pos.y + (low ? .2 : 1.2), P.pos.z, Math.cos(a) * 13, low ? 2 : 0, Math.sin(a) * 13, s.col[i % 2], .55, .36, low ? 8 : 0); }
    for (const o of targets(4.6, 5)) damage(o.e, R.SMALL_DAMAGE);
  });
}
function drawMove() {
  if (P.move <= 0 || P.down > 0) return; const name = smallMove(), s = SMALL[name], k = 1 - P.move / s.time; animateMove(me, name, k);
  if (s.trail && k > .2 && k < .7) { me.root.updateMatrixWorld(true); const p = s.trail(me); glow.emit(p.x, p.y, p.z, 0, .2, 0, s.col[0], .3, .26, 0, .7); }
}
/** On the moon everyone jumps far and floats down. A starfruit makes any jump higher for a little while. */
const pull = () => (world.moon ? 11 : world.underwater ? 17 : 26);
const jump = () => { if (!P.air && P.down <= 0 && mode === 'play') { P.vel.y = (world.moon ? 10.5 : world.underwater ? 9.5 : 11) * (P.boost > 0 ? 1.45 : 1); P.air = true; audio.sfx('jump'); if (P.boost > 0) dust.burst(16, P.pos, 5, [0xffe27a, 0xffffff], .5, .7); } };

// ---- Input
const keys = new Set(), stick = { x: 0, y: 0 }, MOVE = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
addEventListener('keydown', e => { if (e.repeat || document.querySelector('dialog[open]')) return; if (e.code === 'Escape' && (mode === 'play' || mode === 'pause')) { pause(mode === 'play'); return; } if (mode !== 'play') return; if (MOVE[e.code] || e.code === 'Space') e.preventDefault(); keys.add(e.code); if (e.code === 'Space') jump(); if (e.code === 'KeyB') attack(); if (e.code === 'KeyN') small(); if (e.code === 'KeyU') toggleAuto(); });
addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => { keys.clear(); stick.x = stick.y = 0; });
const press = (id, fn) => { $(id).addEventListener('pointerdown', e => { e.preventDefault(); fn(); }); $(id).addEventListener('click', e => { if (e.detail === 0) fn(); }); $(id).addEventListener('keydown', e => { if (e.code === 'Space') e.preventDefault(); }); };
press('attackBtn', attack); press('smallBtn', small); press('jumpBtn', jump);
{ const el = $('stick'), nub = el.firstElementChild; let id = null; const put = e => { const b = el.getBoundingClientRect(), r = b.width / 2, x = (e.clientX - b.left - r) / (r * .75), y = (e.clientY - b.top - r) / (r * .75), l = Math.max(1, Math.hypot(x, y)); stick.x = x / l; stick.y = y / l; nub.style.transform = `translate(${stick.x * r * .6}px,${stick.y * r * .6}px)`; }, end = e => { if (e.pointerId !== id) return; id = null; stick.x = stick.y = 0; nub.style.transform = ''; };
  el.addEventListener('pointerdown', e => { id = e.pointerId; el.setPointerCapture(id); put(e); }); el.addEventListener('pointermove', e => { if (e.pointerId === id) put(e); }); el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end); }
{ let id = null, x = 0, y = 0; const c = $('view'); c.addEventListener('pointerdown', e => { id = e.pointerId; x = e.clientX; y = e.clientY; c.setPointerCapture(id); }); c.addEventListener('pointermove', e => { if (e.pointerId !== id) return; cam.yaw -= (e.clientX - x) * .0055 * settings.sens; cam.pitch = clamp(cam.pitch + (e.clientY - y) * .004 * settings.sens, .06, 1.2); x = e.clientX; y = e.clientY; }); const end = () => { id = null; }; c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end); }

// Plays by itself for the trailer and for automated checks.
function autopilot() {
  const foe = targets(60, 1)[0]; let x = 0, z = 0;
  if (nest) { const a = Math.atan2(nest.pos.x - P.pos.x, nest.pos.z - P.pos.z) + Math.sin(t * 1.3) * .5; cam.yaw = turn(cam.yaw, a + Math.PI, .03); return [Math.sin(a), Math.cos(a)]; }
  if (foe) { const k = foe.d > 7 ? 1 : foe.d < 4 ? -1 : 0, s = Math.sin(t * .8) > 0 ? 1 : -1; x = Math.sin(foe.a) * k + Math.cos(foe.a) * .55 * s; z = Math.cos(foe.a) * k - Math.sin(foe.a) * .55 * s; if (foe.d < 12 && P.cd <= 0) attack(); if (foe.d < 4) small(); cam.yaw = turn(cam.yaw, foe.a + Math.PI + .5, .02); } else { const q = Math.hypot(P.pos.x, P.pos.z); if (q > 12) { x = -P.pos.x / q; z = -P.pos.z / q; } }
  if (shots.some(s => (s.type === 'quake' && Math.abs(Math.hypot(P.pos.x - s.pos.x, P.pos.z - s.pos.z) - s.rad) < 4.5) || ((s.type === 'dung' || s.type === 'sting') && s.pos.distanceTo(P.pos) < 3.8)) || enemies.some(e => e.state === 'leap' && e.time < .3 && e.land.distanceTo(P.pos) < 3) || enemies.some(e => e.state === 'dash' && e.pos.distanceTo(P.pos) < 5.5)) jump();
  return [x, z];
}

// Auto mode: the player can hand over the controls in one game, then plays the next few by hand.
const auto = { on: false, used: false, wait: clamp(parseInt(store.get('heartpaw.auto'), 10) || 0, 0, R.AUTO_WAIT + 1) };
const keepAuto = () => store.set('heartpaw.auto', String(auto.wait));
function autoButton() { const b = $('autoBtn'), shut = auto.wait > 0 && !auto.used; b.disabled = shut; b.setAttribute('aria-pressed', String(auto.on)); b.textContent = shut ? `Auto in ${auto.wait} game${auto.wait > 1 ? 's' : ''}` : auto.on ? 'Auto is on' : 'Auto'; }
function toggleAuto() { if (mode !== 'play' || (auto.wait > 0 && !auto.used)) return; auto.on = !auto.on; if (!auto.used) { auto.used = true; auto.wait = R.AUTO_WAIT + 1; keepAuto(); } autoButton(); toast(auto.on ? 'Auto is playing for you' : 'You are playing again'); }
/** Called at the start of every game. */
function newGame() { auto.on = auto.used = false; if (auto.wait > 0) { auto.wait--; keepAuto(); } autoButton(); }
press('autoBtn', toggleAuto);

// ---- Per-frame updates
function updatePlayer(dt) {
  let x = stick.x, y = stick.y; for (const k of keys) if (MOVE[k]) { x += MOVE[k][0]; y += MOVE[k][1]; }
  let l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; l = 1; } const s = Math.sin(cam.yaw), c = Math.cos(cam.yaw); let mx = x * c + y * s, mz = -x * s + y * c; if ((demo && !window.game?.still) || (auto.on && l < .1)) { [mx, mz] = autopilot(); l = Math.min(1, Math.hypot(mx, mz)); } if (P.down > 0) mx = mz = l = 0;
  const top = R.runOf(save).speed, k = Math.min(1, dt * (P.air ? 4 : 11)); P.vel.x += (mx * top - P.vel.x) * k; P.vel.z += (mz * top - P.vel.z) * k; if (l > .1) { if (P.attack < .3 && P.move <= 0) P.yaw = turn(P.yaw, Math.atan2(mx, mz), Math.min(1, dt * 12)); if (!demo) cam.yaw = turn(cam.yaw, P.yaw + Math.PI, dt * .55 * Math.abs(x)); }
  P.vel.y -= pull() * dt; P.pos.addScaledVector(P.vel, dt);
  for (const o of world.colliders) { const dx = P.pos.x - o.x, dz = P.pos.z - o.z, m = o.r + .45; if (Math.abs(dx) < m && Math.abs(dz) < m) { const q = Math.hypot(dx, dz) || .01; if (q < m) { P.pos.x += dx / q * (m - q); P.pos.z += dz / q * (m - q); } } }
  // Falling onto an enemy hurts it and bounces the player back up.
  if (P.air && P.vel.y < -1 && P.down <= 0 && !leaving) for (const e of enemies) { const over = P.pos.y - e.pos.y - e.hop, fast = e.state === 'dash' || e.state === 'leap'; if (over > (fast ? 1.35 : .6) && over < e.c.h + .3 && Math.hypot(P.pos.x - e.pos.x, P.pos.z - e.pos.z) < e.c.r + 1.3) { P.vel.y = world.underwater ? 7.5 : 8.5; dust.burst(12, P.pos, 4, [0xffffff, 0xffe27a], .6, .4); damage(e, R.JUMP_DAMAGE); break; } }
  for (const e of enemies) if (e.state !== 'dash' && e.state !== 'leap') { const dx = P.pos.x - e.pos.x, dz = P.pos.z - e.pos.z, q = Math.hypot(dx, dz) || .01, m = e.c.r + .5; if (q < m) { P.pos.x += dx / q * (m - q); P.pos.z += dz / q * (m - q); } }
  const r = Math.hypot(P.pos.x, P.pos.z); if (r > EDGE) { P.pos.x *= EDGE / r; P.pos.z *= EDGE / r; }
  let g = world.height(P.pos.x, P.pos.z); if (world.liquid != null && world.id !== 'fire') g = Math.max(g, world.liquid - .75);
  if (world.id === 'fire' && g < world.liquid + .1 && P.pos.y < world.liquid + .3) { P.pos.y = world.liquid + .3; P.vel.y = 13; P.air = true; burn(); glow.burst(16, P.pos, 6, [0xff6a14, 0xffc84a], .8, .8, 9, 1.5); }
  if (P.pos.y <= g || (!P.air && P.pos.y < g + .5 && P.vel.y <= 0)) { if (P.air && P.vel.y < -6) dust.burst(8, P.pos, 3, [0xcbb88a], .5, .4); P.pos.y = g; P.vel.y = 0; P.air = false; } else if (P.pos.y > g + .5) P.air = true;
  for (const n of ['cd', 'small', 'move', 'safe', 'burnSafe', 'down', 'boost', 'slam']) P[n] = Math.max(0, P[n] - dt); P.attack = Math.max(0, P.attack - dt * 2.4); P.calm += dt;
  const max = R.playerHp(save);
  if (P.burn > 0 && P.down <= 0) { const q = Math.min(dt, P.burn); P.burn -= q; P.hp -= R.burnDamage(save, P.burnByEnemy) / R.BURN.seconds * q; P.calm = 0; glow.emit(P.pos.x + Math.random() - .5, P.pos.y + 1, P.pos.z + Math.random() - .5, 0, 3, 0, 0xff7a1a, .8, .5, 0, 1.5); if (P.burn <= .001) P.burn = 0; if (P.hp <= 0) faint(); } else if (P.calm > 4 && P.down <= 0) P.hp = Math.min(max, P.hp + max * .05 * dt);
  const sp = Math.hypot(P.vel.x, P.vel.z); me.root.position.copy(P.pos); me.root.rotation.y = P.yaw; me.root.rotation.x = P.down > 0 ? -1.4 : 0; me.root.visible = P.down > 0 || P.safe <= 0 || P.safe > 1 || Math.sin(t * 45) > -.3; if (world.over && P.down <= 0) me.root.position.y += .7 + Math.sin(t * 2.6) * .25; animateHero(me, t, sp, P.air || (world.over && P.down <= 0), P.attack, world.underwater); drawMove(); if (P.slam > 0) me.root.position.y += Math.sin(P.slam / .26 * Math.PI) * 2.2; if (P.boost > 0 && Math.random() < .5) dust.emit(P.pos.x + Math.random() - .5, P.pos.y + .2, P.pos.z + Math.random() - .5, 0, 2, 0, 0xffe27a, .35, .6);
  if (sp > 5 && !P.air && !world.over && Math.random() < .3) (world.underwater ? glow : dust).emit(P.pos.x, P.pos.y + .15, P.pos.z, 0, .8, 0, world.underwater ? 0x9fefff : world.id === 'fire' ? 0x6a5a58 : 0xcbb88a, .35, .5);
}
/** A baby on a head shoots by itself: two shots with enemies around, one when they are far away. */
function updateBaby(dt) {
  P.throw = Math.max(0, P.throw - dt); seat(); if (pal.away) return; P.since += dt;
  const near = targets(12, 1)[0], foe = near ?? targets(48, 1)[0], wait = R.BABY_SHOTS[save.phase]?.[near ? 'near' : 'far']; if (!foe || !wait || P.down > 0 || P.since < wait) return;
  P.since = 0; const one = () => {
    const at = enemies.includes(foe.e) ? foe.e : targets(48, 1)[0]?.e; if (!at || P.down > 0) return; const look = pal.look, tint = { pink: 0xff5c9a, purple: 0xa05aff, black: 0xffdc3a, rainbow: RAINBOW[Math.random() * 6 | 0], silver: 0xb8d0ff, starry: 0xffd84a }[look], fruit = look === 'black' || look === 'rainbow';
    const o = look === 'silver' ? feather() : look === 'starry' ? star() : fruit ? banana(tint) : heart(tint, look === 'purple' ? 0x6a2cf0 : 0xff2f7d); scene.add(o); P.throw = .3; shots.push({ type: 'heart', tint, obj: o, pos: pal.root.position.clone().add(V(0, .5, 0)), foe: at, life: 6 }); audio.sfx('heart');
  };
  one(); if (near) later(.25, one);
}
function updatePal(dt) {
  if (pal.rider) return updateBaby(dt);
  const w = V(-Math.sin(P.yaw + .9) * 2, 0, -Math.cos(P.yaw + .9) * 2).add(P.pos), d = Math.hypot(w.x - palPos.x, w.z - palPos.z), v = Math.min(d * 4, 13); if (d > 30) palPos.copy(w); else if (d > .05) { palPos.x += (w.x - palPos.x) / d * v * dt; palPos.z += (w.z - palPos.z) / d * v * dt; }
  palPos.y = Math.max(world.height(palPos.x, palPos.z), world.liquid ?? -99) + Math.abs(Math.sin(t * 6)) * .14 * Math.min(1, v); P.heart -= dt; const foe = targets(24, 1)[0]; pal.root.position.copy(palPos); pal.root.rotation.y = turn(pal.root.rotation.y, d > .6 ? Math.atan2(w.x - palPos.x, w.z - palPos.z) : foe ? foe.a : P.yaw, Math.min(1, dt * 8)); animateHero(pal, t + 1, v, false, clamp(P.heart - R.HEART_EVERY + .5, 0, .5) * 2);
  if (P.heart <= 0 && foe && foe.e.awake && P.down <= 0) { P.heart = R.HEART_EVERY; const o = heart(); scene.add(o); shots.push({ type: 'heart', obj: o, pos: palPos.clone().add(V(0, 1, 0)), foe: foe.e, life: 5 }); audio.sfx('heart'); }
}
const MOTES = { crystal: [0x7ff0ff, 0xff9af0], cheese: [0xffd24a, 0xfff0b8], stardust: [0xc8a0ff, 0xffe27a], ring: [0xff9ac8, 0x9affa8], bubble: [0x9fe8ff, 0xffffff], mirror: [0xb8f0ff, 0xffffff], darkside: [0xb06aff, 0x5ad8ff], meteor: [0xff8a2a, 0xffd24a], starsea: [0xffe27a, 0x9fb8ff] };
function ambience(dt) {
  if (Math.random() > dt * 26) return; const a = Math.random() * 6.283, d = Math.random() * 20, x = look.x + Math.cos(a) * d, z = look.z + Math.sin(a) * d, y = world.height(x, z) + Math.random() * 6;
  if (world.id === 'frozen' || world.id === 'icy') { for (let i = 0; i < 3; i++) glow.emit(x + i * 3 - 3, y + 3 + i, z + i * 2, .8, -1.6, .4, world.id === 'icy' ? 0xc8d0ff : 0xffffff, .16, 4, 0, 1); } else if (world.id === 'desert' || world.id === 'equator') glow.emit(x, y * .6, z, 2.4, .2, 1, 0xffe0a0, .12, 3, 0, .8); else if (world.id === 'clover') glow.emit(x, y, z, .3, .4, .2, Math.random() < .5 ? 0xb8ff9a : 0xfff2a8, .16, 4, 0, 1.2);
  else if (world.moon) glow.emit(x, y, z, .3, ['bubble', 'starsea', 'mirror'].includes(world.id) ? .9 : .2, .2, (MOTES[world.id] ?? [0xdfe6ff, 0xffe27a])[Math.random() * 2 | 0], .17, 4, 0, 1.2);
  else if (world.id === 'rainbow') glow.emit(x, y, z, .3, .3, .2, RAINBOW[Math.random() * 6 | 0], .17, 4, 0, 1); else if (world.id === 'sky') glow.emit(x, y, z, .3, .35, .2, Math.random() < .5 ? 0xffc6f0 : 0xb8f4ff, .16, 4, 0, 1); else if (world.id === 'grass' || world.id === 'jungle' || world.id === 'primal') glow.emit(x, y, z, .5, .15, .3, 0xfff2a8, .13, 4, 0, .8); else if (world.underwater) glow.emit(x, y, z, 0, 1.3, 0, 0xbff6ff, .2, 4, -.2, .5); else glow.emit(x, y, z, .6, 1.6, .3, 0xff7a2a, .17, 3.4, -.3, 1.8);
}
function follow(dt) {
  cam.at.lerp(P.pos, 1 - Math.exp(-dt * 10)); const boss = enemies.find(e => e.boss && e.awake), dist = (boss ? 12.5 : 9) * (1 + (P.size - 1) * .6) * (camera.aspect < 1 ? 1.25 : 1), cp = Math.cos(cam.pitch); look.copy(cam.at).add(V(0, 1.9 * Math.max(1, P.size * .9), 0)); const dir = V(Math.sin(cam.yaw) * cp, Math.sin(cam.pitch), Math.cos(cam.yaw) * cp), free = world.clear(look, dir, dist);
  // Move in at once when something is in the way, and ease back out.
  cam.dist = Math.min(free, (cam.dist ?? dist) + (dist - (cam.dist ?? dist)) * Math.min(1, dt * 3)); world.peek.value = free < dist ? cam.dist - 1.6 : 2.8; const p = dir.multiplyScalar(cam.dist).add(look); p.y = Math.max(p.y, world.height(p.x, p.z) + .8, (world.liquid ?? -99) + .6); camera.position.copy(p); shakeCam(dt); camera.lookAt(look);
}
const shake = n => { if (settings.shake) cam.shake = Math.max(cam.shake, n); };
function shakeCam(dt) { cam.shake = Math.max(0, cam.shake - dt * 1.6); const s = cam.shake ** 2 * 1.6; if (settings.shake && s > 0) {
    camera.position.x += Math.sin(t*57)*s*.29;
    camera.position.y += Math.sin(t*71)*s*.32;
    camera.position.z += Math.sin(t*43)*s*.18;
  } }

// ---- Cutscenes
let props = [];
function playCut(kind, before, spot = null) {
  props.forEach(o => o.removeFromParent()); props = []; $('toast').classList.remove('on'); mode = 'cut'; $('exitBtn').hidden = true; keys.clear(); clearFoes(); $('hud').hidden = true; $('cinema').hidden = false; $('hurt').style.opacity = 0;
  const api = { P, V, t: () => t, camera, look, glow, dust, vines, scene, shake, sfx: audio.sfx, egg, flag, ship, space, galaxy, warp, route, rescue, trex: () => growers.trex(0), dragon: () => { const m = growers.dragon(2); m.size = GROWTH.dragon[2]; return m; }, foe: look => MODELS[look](0), fruit: look => fruits[look](), bubble, stars: g => { const s = space(0); s.group.children.filter(o => o.isGroup).forEach(o => o.removeFromParent()); s.group.add(g.root); return { group: s.group, tick: (now, dt) => g.tick(dt) }; }, place: i => R.worldsOf(kind === 'voyage' ? save : before)[i]?.name, home: R.worldOf(before), size: () => P.size, prop: o => { props.push(o); scene.add(o); return o; }, me: () => me, pal: () => pal, palPos, spot, save, seat, eggKind: R.EGGS[R.runOf(before).animal] ? R.eggKind(before) : null, baby: R.babyOf(save), luckyGorilla, world: () => world, enterWorld, dress, animateHero, hero: (animal, form) => (R.EGGS[animal] ? growers[animal](form === 'pink' ? 0 : 2, { look: form === 'mom' ? 'mom' : R.BABIES[animal]?.[form === 'pink' ? 2 : 0] ?? (luckyGorilla ? 'rainbow' : 'black') }) : growers[animal] ? growers[animal](form === 'pink' ? 0 : 2, { pink: form === 'pink' }) : hero(animal, form)), fade: v => { $('fade').style.opacity = clamp(v, 0, 1); }, caption: s => { $('caption').textContent = s; },
    stage(s) { set?.group.removeFromParent(); set = s; world.group.visible = !s; scene.fog = s ? null : world.fog; if (s) scene.add(s.group); scene.background = s ? new THREE.Color(0x03040a) : null; }, planet, tunnel };
  cut = { steps: buildCutscene(kind, before, api), i: -1, time: 0, api, kind }; nextStep();
}
/** Speech bubbles stay over whoever talks until the next step of a scene. */
const bubbles = new Map(), hush = () => { bubbles.forEach(b => b.el.remove()); bubbles.clear(); };
function bubble(who, words, at) { let b = bubbles.get(who); if (!b) { b = { el: label('bubble', words), at: V() }; bubbles.set(who, b); audio.sfx('heart'); } b.at.copy(at); }
function nextStep() { hush(); cut.i++; cut.time = 0; const s = cut.steps[cut.i]; if (!s) return endCut(); if (s.text != null) cut.api.caption(s.text); s.on?.(); }
function endCut() {
  hush();
  const kind = cut.kind; cut.api.stage(null); cut = null; props.forEach(o => o.removeFromParent()); props = []; $('exitBtn').hidden = false; $('cinema').hidden = true; $('fade').style.opacity = 0; $('caption').textContent = '';
  if (kind === 'last' || kind === 'moon') { $('toast').classList.remove('on'); begin(); menu(); return; }
  if (['evolve', 'voyage', 'finish', 'depart'].includes(kind)) { nextAnimal(); return; }
  if (kind === 'egg') begin([P.pos.x, P.pos.z]); else begin(); mode = 'play'; $('hud').hidden = false; toast(nest ? `Find the ${nest.kind} egg! Follow the light.` : `${R.titleOf(save)}: ${R.worldOf(save).name}`);
}
$('skip').addEventListener('click', () => cut && endCut());

// ---- Interface
function label(cls, text) { const d = document.createElement('div'); d.className = 'lab ' + cls; d.textContent = text; $('labels').append(d); return d; }
function say(text, at, cls, up = 2) { if (labels.length > 24) labels.shift().el.remove(); labels.push({ el: label(cls, text), pos: at.clone().add(V((Math.random() - .5) * .8, up, 0)), life: cls === 'info' ? 1.8 : 1 }); }
const proj = V();
function place(el, p) { proj.copy(p).project(camera); const on = proj.z < 1 && Math.abs(proj.x) < 1.2; el.style.visibility = on ? '' : 'hidden'; if (on) el.style.transform = `translate(${(proj.x + 1) / 2 * innerWidth}px,${(1 - proj.y) / 2 * innerHeight}px) translate(-50%,-50%)`; }
let toastTimer; function toast(s) { const e = $('toast'); e.textContent = s; e.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => e.classList.remove('on'), 2800); }
const text = (id, s) => { const e = $(id); if (e.textContent !== s) e.textContent = s; };
function hud() {
  if (leaving) return;
  const w = R.worldOf(save), run = R.runOf(save), max = R.playerHp(save), ph = R.phaseOf(save), foe = enemies.find(e => e.boss);
  text('who', R.titleOf(save)); text('where', w.name); $('hp').style.transform = `scaleX(${clamp(P.hp / max, 0, 1)})`; text('hpText', `${Math.max(0, Math.ceil(P.hp))} / ${max} HP`); $('lv').style.transform = `scaleX(${Math.min(1, save.level / 100)})`; text('lvText', `Level ${save.level}`);
  text('goal', save.finished ? 'You finished the game' : nest ? `Find the ${nest.kind} egg ${nestWay()}` : foe ? `Defeat the ${foe.name}` : `Next boss at level ${ph.bossLevel}`);
  $('boss').hidden = !foe; $('goal').hidden = !!foe; if (foe) { text('bossName', foe.name); $('bossHp').style.transform = `scaleX(${clamp(foe.hp / foe.max, 0, 1)})`; text('bossText', `${Math.max(0, foe.hp)} / ${foe.max}`); }
  text2($('attackBtn'), w.power); text2($('smallBtn'), run.small); $('attackBtn').firstElementChild.style.transform = `scaleY(${P.cd / R.ATTACK_COOLDOWN})`; $('smallBtn').firstElementChild.style.transform = `scaleY(${P.small / R.SMALL_COOLDOWN})`;
}
const text2 = (b, s) => { const e = b.querySelector('b'); if (e.textContent !== s) e.textContent = s; };
// Every unlocked animal keeps its own save and can be picked on the start screen. Beating the dragon unlocks the next one.
const slot = i => `heartpaw.animal.${i}`, stored = i => { const s = demo ? null : R.parseSave(store.get(slot(i))); return s && s.run === i && !s.finished ? s : null; };
let unlocked = parseInt(store.get('heartpaw.unlocked'), 10);
if (!(unlocked >= 0 && unlocked < R.RUNS.length)) {
  // An early test copy opened all animals at once. Its later animals lock again and keep their levels.
  const cat = save.run > 0 && stored(0); if (cat) { store.set(slot(save.run), JSON.stringify(save)); save = cat; persist(); }
  unlocked = save.run; store.set('heartpaw.unlocked', String(unlocked));
}
// Someone who had already finished the giraffe moves straight on to the T-Rex, which then stays open.
if (save.run > unlocked) { unlocked = save.run; persist(); store.set('heartpaw.unlocked', String(unlocked)); }
const called = r => r.called ?? r.name.toLowerCase(), kept = i => (i === save.run && !save.finished ? save : stored(i)) || { ...R.newSave(), run: i };
// The index keeps everyone found so far, also after Start over.
const readIndex = () => { const f = R.parseIndex(store.get('heartpaw.index')); if (f) return f; const n = new Set(R.INDEX.filter(e => e.run < unlocked || (e.run <= Math.max(unlocked, save.run) && R.met(e, e.run === save.run ? save : kept(e.run)))).map(e => e.id)); store.set('heartpaw.index', JSON.stringify([...n])); return n; };
const found = readIndex(), news = []; let newsTime = 0;
function find(id) { if (found.has(id)) return; const e = R.INDEX.find(o => o.id === id); if (!e) return; found.add(id); store.set('heartpaw.index', JSON.stringify([...found])); news.push(e.name); }
function tellNews(dt) { newsTime -= dt; if (newsTime > 0) return; if (news.length) { $('found').textContent = `New in your index: ${news.shift()}`; $('found').classList.add('on'); newsTime = 2.2; } else $('found').classList.remove('on'); }
/** Each galaxy shows only its own index and heroes. The new one stays a secret until the dragon has left for it. */
for (const b of ['indexBtn', 'indexBtn2']) $(b).onclick = () => { $('index').showModal(); showIndex($('indexList'), $('indexCount'), found, R.galaxyOf(save)); };
const galaxyAt = run => R.galaxyOf({ run }), lastHero = g => `heartpaw.galaxy.${g}`, TRIP = { 1: 'Go back to old galaxy', 2: 'Go to new galaxy', 3: 'Go to the moon' };
/** The other two of: old galaxy, new galaxy, moon. */
const elsewhere = () => [1, 2, 3].filter(g => g !== R.galaxyOf(save)), openTo = g => galaxyAt(Math.max(unlocked, save.run)) >= g;
/** Moves between the galaxies and the moon. Every hero and level is kept, and you come back to the hero you left. */
function travel(to) {
  if (!openTo(to)) return; const top = Math.max(unlocked, save.run);
  store.set(slot(save.run), JSON.stringify(save)); store.set(lastHero(R.galaxyOf(save)), String(save.run));
  let i = parseInt(store.get(lastHero(to)), 10); if (!(i >= 0 && i <= top && galaxyAt(i) === to)) i = R.RUNS.findLastIndex((r, n) => n <= top && galaxyAt(n) === to);
  save = kept(i); persist(); begin(); menu();
}
$('galaxyBtn').onclick = () => travel(elsewhere()[0]); $('moonBtn').onclick = () => travel(elsewhere()[1]);
$('closeIndex').onclick = () => $('index').close();
function pick(i) { if (i > Math.max(unlocked, save.run)) return; const next = kept(i); if (i !== save.run) store.set(slot(save.run), JSON.stringify(save)); save = next; persist(); begin(); menu(); }
/** The save has just moved on to the next animal: unlock it, and bring back any level it already had. */
function unlock() { unlocked = Math.max(unlocked, save.run); store.set('heartpaw.unlocked', String(unlocked)); store.set(slot(save.run - 1), ''); save = stored(save.run) || save; }
function menu() {
  audio.combat(false, Infinity);
  mode = 'menu';
  P.yaw = .55;
  $('toast').classList.remove('on');
  $('menu').hidden = false;
  $('hud').hidden = $('pause').hidden = $('next').hidden = true;
  const started = save.run + save.world + save.phase + save.level > 0;
  $('playBtn').textContent = save.finished ? 'Replay ending' : started ? 'Resume' : 'Play';
  $('newBtn').hidden = !started;
  $('selectedHero').textContent = R.titleOf(save);
  $('destination').textContent = R.worldOf(save).name + ' · Level ' + save.level;
  const region = R.galaxyOf(save);
  const ids = R.RUNS.map((_,i) => i).filter(i => galaxyAt(i) === region);
  const top = Math.max(unlocked, save.run);
  document.querySelector('#menu .lead').textContent = save.finished ? 'You saved the wilds!' :
    ids.includes(top + 1) ? 'Finish with ' + R.RUNS[top].name + ' to unlock ' + R.RUNS[top+1].name : 'Choose an animal kingdom';
  $('runs').replaceChildren();
  $('route').replaceChildren();
  ids.forEach((i, n) => {
    const li = document.createElement('li'), card = document.createElement('button');
    const label = document.createElement('b'), status = document.createElement('small');
    const art = document.createElement('i'), pin = document.createElement('button');
    const locked = i > top, selected = i === save.run;
    label.textContent = R.RUNS[i].name;
    status.textContent = locked ? 'Beat ' + R.RUNS[i-1].name : 'Level ' + (selected ? save : kept(i)).level;
    art.style.backgroundPosition = (i%6*20) + '% ' + Math.floor(i/6)*50 + '%';
    pin.textContent = card.dataset.number = String(n+1).padStart(2,'0');
    pin.tabIndex = -1;
    pin.onmousedown = e => e.preventDefault();
    pin.title = label.textContent;
    card.append(art,label,status);
    for (const button of [card,pin]) {
      button.disabled = locked;
      button.setAttribute('aria-pressed', String(selected));
      button.onclick = () => {
        if (selected) return;
        pick(i);
        $('runs').children[n].firstChild.focus({preventScroll:true});
      };
    }
    li.append(card);
    $('runs').append(li);
    $('route').append(pin);
  });
  elsewhere().forEach((g, i) => { const b = $(i ? 'moonBtn' : 'galaxyBtn'); b.hidden = !openTo(g); b.textContent = TRIP[g]; });
}
function play() {
  if (save.finished) { audio.start(); audio.setVolume(settings.volume); $('menu').hidden = true; playCut('moon', { ...save }); return; }
  newGame(); audio.start(); audio.setVolume(settings.volume); begin(); mode = 'play'; $('menu').hidden = $('pause').hidden = $('next').hidden = true; $('hud').hidden = false; cam.pitch = .34; toast(nest ? `Find the ${nest.kind} egg! Follow the light.` : `${R.titleOf(save)}: ${R.worldOf(save).name}`); }
function pause(on) { if (on && mode === 'play') { mode = 'pause'; $('pause').hidden = false; audio.suspend(); $('resumeBtn').focus(); } else if (!on && mode === 'pause') { mode = 'play'; $('pause').hidden = true; audio.resume(); document.activeElement?.blur(); } keys.clear(); }
$('playBtn').onclick = play; $('newBtn').onclick = $('closedNew').onclick = () => $('confirm').showModal(); $('confirmNo').onclick = () => $('confirm').close(); $('confirmYes').onclick = () => { $('confirm').close(); $('closed').hidden = true; save = R.newSave(); persist(); unlocked = 0; store.set('heartpaw.unlocked', '0'); R.RUNS.forEach((r, i) => store.set(slot(i), '')); for (const g of [1, 2, 3]) store.set(lastHero(g), ''); play(); };
/** A new animal starts at once: its world is ready behind the question, and the save is already written. */
function nextAnimal() {
  begin(); mode = 'menu'; P.yaw = .55; audio.sfx('win'); $('hud').hidden = true; $('toast').classList.remove('on'); $('hurt').style.opacity = 0;
  const now = R.runOf(save), old = R.RUNS[save.run - 1]; $('nextTitle').textContent = `${now.name} unlocked!`;
  const news = { rabbit: 'Welcome to Clover Moon, in the new galaxy. Here everyone starts small again.', penguin: 'Welcome to the Frozen Star. Bosses come at levels 32, 50 and 99.', gorilla: 'Welcome to the Jungle Planet. You are the mom. Find your egg! If you are lucky, it is a rainbow one.', fox: 'Welcome to the Desert Planet. Watch out for what the last boss throws!', tricera: 'Welcome to the Fossil Planet. You start as a baby and grow up when you beat a boss.', unicorn: 'Welcome to the Rainbow Cloud. You are the mom. Find your rainbow egg!', bear: 'Welcome to the moon! It is dark here, because the Shadow King took its light. You can jump very far on the moon.', owl: 'Welcome to the Silver Peaks. You are the mom. Find your silver egg!', turtle: 'Welcome to the Stardust Sea. Spin inside your shell!', otter: 'Welcome to Bubble Bay. Shoot big bubbles!', cheetah: 'Welcome to the Dark Side of the moon. You are the fastest hero of all.', whale: 'Welcome to the Starlight Sky. You are the mom. Find your starry egg, and stop the Shadow King!' }[now.animal];
  $('nextText').textContent = news ? `The ${called(old)} beat the last boss. Your progress is saved. ${news}` : `The ${called(old)} beat the last boss. Your progress is saved. ${R.leavesWorld(save.run - 1) ? (R.planetOf(save) < 4 ? `Welcome to world ${R.planetOf(save)}. ` : 'Welcome to the sky above the three worlds. ') : ''}${R.worldOf(save).grows ? 'You start as a baby and grow up when you beat a boss.' : 'Everyone is twice as strong now, you included.'}`; $('nextNow').textContent = `Play the ${called(now)} now`; $('next').hidden = false; $('nextNow').focus();
}
$('nextNow').onclick = play; $('nextLater').onclick = menu;

/** Closes the game. Android closes the app; a browser tab cannot close itself, so it shows a closed screen. */
function exitGame() {
  persist(); keys.clear();
  if (location.hostname === 'appassets.androidplatform.net') { location.href = 'https://appassets.androidplatform.net/exit'; return; }
  begin(); menu(); audio.suspend(); $('closed').hidden = false; $('openBtn').focus();
}
$('exitBtn').onclick = exitGame; $('openBtn').onclick = () => { $('closed').hidden = true; audio.resume(); };
$('pauseBtn').onclick = () => pause(true); $('resumeBtn').onclick = () => pause(false); $('quitBtn').onclick = () => { audio.resume(); begin(); menu(); };
for (const b of ['setBtn', 'setBtn2']) $(b).onclick = () => {
  if (mode === 'menu') audio.start();
  for (const key of ['track','musicLevel','theme']) $(key).value = settings[key];
  $('quality').value = settings.quality; $('volume').value = settings.volume; $('sens').value = settings.sens; $('shake').checked = settings.shake; $('settings').showModal(); };
$('settings').addEventListener('change', () => { const q = $('quality').value, changed = q !== settings.quality; Object.assign(settings, { theme: $('theme').value, track: $('track').value, musicLevel: +$('musicLevel').value, quality: q, volume: +$('volume').value, sens: +$('sens').value, shake: $('shake').checked }); store.set('heartpaw.settings', JSON.stringify(settings)); applyMix(); if (changed) { ratioCut = 1; plain = false; const at = P.pos.clone(), hp = P.hp; world.dispose(); world = null; begin([at.x, at.z]); P.hp = hp; resize(); } });
$('closeSettings').onclick = () => $('settings').close();
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(true); audio.suspend(); } else if (mode !== 'pause' && $('closed').hidden) audio.resume(); });
/** Called by the Android back button. Returns true when the game used it. */
window.gameBack = () => { const d = document.querySelector('dialog[open]'); if (d) { d.close(); return true; } if (cut) { endCut(); return true; } if (mode === 'play') { pause(true); return true; } if (mode === 'pause') { pause(false); return true; } return false; };

// ---- Main loop
function step(dt) {
  if (mode === 'pause') return; t += dt;
  if (mode === 'play') {
    if (!demo) audio.combat(enemies.some(e => e.boss || e.pos.distanceToSquared(P.pos) < 169), dt);
    find(R.heroId(save)); find(R.palId(save)); tellNews(dt);
    const due = jobs.filter(j => (j.s -= dt) <= 0); jobs = jobs.filter(j => j.s > 0); for (const j of due) j.fn();
    if (mode === 'play') {
      updatePlayer(dt); updatePal(dt); for (const e of [...enemies]) updateEnemy(e, dt); for (const s of [...shots]) updateShot(s, dt); shots = shots.filter(s => s.life > 0);
      enemies = enemies.filter(e => { if (!e.boss && e.pos.distanceTo(P.pos) > 55) { drop(e); return false; } return true; });
      if (nest) { updateNest(); if (mode !== 'play') return; }
      if (!nest && !R.bossDue(save) && !save.finished && P.down <= 0 && P.safe < 1.5 && enemies.length < 7 && Math.random() < dt * 1.8) spawnMinion();
      berries = berries.filter(b => { b.life -= dt; b.obj.rotation.y += dt * 2; b.obj.position.y = world.height(b.obj.position.x, b.obj.position.z) + .7 + Math.sin(t * 3) * .15; const got = b.obj.position.distanceTo(P.pos) < 1.8; if (got) { const n = Math.round(R.playerHp(save) * R.BERRY_HEAL); P.hp = Math.min(R.playerHp(save), P.hp + n); say(`+${n}`, P.pos, 'love', 2.5); audio.sfx('berry'); if (b.fruit) find(R.fruitId(b.fruit.look)); if (b.fruit?.look === 'starfruit') { P.boost = R.STAR_JUMP; toast('Star jump! You jump extra high now.'); } } if (got || b.life <= 0) b.obj.removeFromParent(); return !got && b.life > 0; });
      follow(dt); hud(); $('hurt').style.opacity = Math.max(P.hp < R.playerHp(save) * .25 ? .35 : 0, +$('hurt').style.opacity - dt * 1.6);
    }
  } else if (mode === 'cut') { const s = cut.steps[cut.i]; cut.time += dt; s.tick?.(clamp(cut.time / s.d, 0, 1), dt); shakeCam(dt); camera.lookAt(look); camera.updateMatrixWorld(); for (const b of bubbles.values()) place(b.el, b.at); if (cut.time >= s.d) nextStep(); }
  else if (mode === 'menu') { P.yaw = turn(P.yaw, .55, .05); me.root.position.copy(P.pos); me.root.rotation.y = P.yaw; animateHero(me, t, 0, false); if (pal.rider) seat(); else { pal.root.position.set(P.pos.x - 1.5, world.height(P.pos.x - 1.5, P.pos.z + .7), P.pos.z + .7); pal.root.rotation.y = .7; animateHero(pal, t + 1, 0, false); } const far = 1 + (P.size - 1) * .8; look.copy(P.pos).add(V(-2.4 * far, 1.5 * Math.max(1, P.size), 0)); camera.position.copy(P.pos).add(V((-1.4 + Math.sin(t * .2) * .5) * far, 2.1 * far, 6.6 * far)); camera.lookAt(look); }
  if (world.group.visible) { world.update(dt, mode === 'cut' ? look : P.pos, camera); ambience(dt); } else { if (set?.u) set.u.t.value += dt; set?.tick?.(t, dt); }
  glow.update(dt); dust.update(dt); markers.update(dt); vines.update(dt);
  labels = labels.filter(l => { l.life -= dt; l.pos.y += dt * 1.3; place(l.el, l.pos); if (l.life <= 0) l.el.remove(); return l.life > 0; });
  for (const e of enemies) if (e.bar) { place(e.bar, proj.copy(e.pos).setY(e.pos.y + e.c.h)); e.bar.firstElementChild.style.transform = `scaleX(${clamp(e.hp / e.max, 0, 1)})`; }
}
const draw = () => (QUALITY[settings.quality].bloom && !plain ? composer.render() : renderer.render(scene, camera));
let last = 0, slow = 0, frames = 0, since = 0;
function frame(now) {
  const raw = (now - last) / 1000; last = now; requestAnimationFrame(frame); if ($('index').open || (!$('menu').hidden && !demo)) return; step(Math.min(.05, raw)); draw(); // The index covers the game.
  // Lower the drawing resolution on phones that cannot keep up.
  if (raw < .5) { frames++; since += raw; if (since > 2) { slow = frames / since < 34 ? slow + 1 : 0; frames = since = 0; if (slow >= 2 && !demo) { slow = 0; if (ratioCut > .7) { ratioCut *= .82; resize(); } else plain = true; } } }
}
renderer.domElement.addEventListener('webglcontextlost', e => e.preventDefault());
renderer.domElement.addEventListener('webglcontextrestored', () => location.reload());

resize(); $('volume').value = settings.volume;
if (demo) { save = { ...R.newSave(), run: +query.get('run') || 0, world: +query.get('world') || 0, phase: +query.get('phase') || 0, level: +query.get('level') || 1 }; save = R.parseSave(JSON.stringify(save)) || R.newSave(); }
begin(); menu();
if (demo) { window.game = { get nest() { return nest; }, get pal() { return pal; }, get me() { return me; }, foundEgg, found, auto, toggleAuto, step, draw, R, P, renderer, get save() { return save; }, get mode() { return mode; }, get enemies() { return enemies; }, get shots() { return shots; }, get berries() { return berries; }, get cut() { return cut; }, get world() { return world; }, set(o) { Object.assign(save, o); cut = null; $('cinema').hidden = $('menu').hidden = $('next').hidden = true; $('hud').hidden = false; $('fade').style.opacity = 0; begin(); mode = 'play'; }, cam, attack, small, jump, playCut, hurt, defeat, camera, scene }; if (demo !== 'menu') play(); }

if (demo !== 'manual') requestAnimationFrame(n => { last = n; frame(n); });
