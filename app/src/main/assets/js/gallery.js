// The index screen: a still picture of every hero, pink friend, enemy, boss and fruit. Ones not found yet are dark outlines without a name.
import * as THREE from 'three';
import { INDEX, RUNS } from './rules.js';
import { hero, animateHero, enemyModels, fruits } from './models.js';
import { creatures } from './creatures.js';
import { newcomers } from './newcomers.js';
import { moonfolk } from './moonfolk.js';
import { growers, egg } from './growers.js';

const MODELS = { ...enemyModels, ...creatures, ...newcomers, ...moonfolk }, SIZE = 256, pictures = new Map();
const GROUPS = [['hero', 'Heroes'], ['pal', 'Pink friends'], ['egg', 'Eggs'], ['minion', 'Small enemies'], ['boss', 'Bosses'], ['fruit', 'Fruits']];
const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };

function model(entry) {
  if (entry.kind === 'fruit') return fruits[entry.look]();
  if (entry.kind === 'egg') return egg(entry.skin);
  const { animal } = RUNS[entry.run];
  if (entry.kind === 'hero' || entry.kind === 'pal') {
    const pink = entry.kind === 'pal', grow = growers[animal], m = grow ? grow(pink ? 0 : entry.phase, entry.skin ? { look: entry.skin } : { pink }) : hero(animal, pink ? 'pink' : entry.form);
    animateHero(m, 1, 0, false); return m.root;
  }
  const m = MODELS[entry.look](0); for (let i = 0; i < 12; i++) m.tick(1 + i / 30, .3, .15, false, 1 / 30); return m.root;
}

let turn = 0;
/** Draws the missing pictures a few at a time, with a small renderer that is let go afterwards. */
function drawPictures(jobs) {
  if (!jobs.length) return; const mine = ++turn;
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true }), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, .1, 200), dark = new THREE.MeshBasicMaterial({ color: 0x2b4650 }), box = new THREE.Box3(), at = new THREE.Vector3(), size = new THREE.Vector3();
  r.setSize(SIZE, SIZE, false); r.toneMapping = THREE.ACESFilmicToneMapping; const sun = new THREE.DirectionalLight(0xffffff, 2.4); sun.position.set(3, 6, 5); scene.add(new THREE.HemisphereLight(0xffffff, 0x8a9a80, 2.2), sun);
  const free = () => { dark.dispose(); r.dispose(); r.forceContextLoss(); };
  const some = () => {
    for (let i = 0; i < 4 && jobs.length && mine === turn; i++) {
      const { entry, has, key, canvas } = jobs.shift(), root = model(entry); scene.add(root); scene.overrideMaterial = has ? null : dark;
      box.setFromObject(root).getCenter(at); const z = box.getSize(size).length() * 1.66; cam.position.set(at.x + z * .5, at.y + z * .22, at.z + z * .84); cam.lookAt(at);
      r.render(scene, cam); canvas.getContext('2d').drawImage(r.domElement, 0, 0); pictures.set(key, canvas); root.removeFromParent();
    }
    if (jobs.length && mine === turn) setTimeout(some, 0); else free();
  };
  setTimeout(some, 0);
}

/** galaxy: 1, 2, or 3 for the moon. Each has an index of its own. */
export function showIndex(list, count, found, galaxy) {
  const here = INDEX.filter(e => e.galaxy === galaxy); count.textContent = `${here.filter(e => found.has(e.id)).length} of ${here.length} found`; const jobs = [], groups = [];
  for (const [kind, title] of GROUPS) {
    const all = here.filter(e => e.kind === kind), grid = make('ul', 'cards'); if (!all.length) continue;
    for (const entry of all) {
      const has = found.has(entry.id), key = entry.id + has, card = make('li', has ? '' : 'unknown'); let canvas = pictures.get(key);
      if (!canvas) { canvas = make('canvas'); canvas.width = canvas.height = SIZE; canvas.setAttribute('aria-hidden', 'true'); jobs.push({ entry, has, key, canvas }); }
      card.append(canvas, make('b', '', has ? entry.name : '???'), make('span', '', entry.where)); grid.append(card);
    }
    groups.push(make('h3', '', `${kind === 'pal' && galaxy > 1 ? 'Little friends' : title}: ${all.filter(e => found.has(e.id)).length} of ${all.length}`), grid);
  }
  list.replaceChildren(...groups); list.scrollTop = 0; drawPictures(jobs);
}
