// Stream the offline score or play the original synthesized world themes.
const score = new Audio();
score.loop = true;
score.preload = 'none';
score.src = new URL('../meadow.mp3', import.meta.url).href;
let track = 'meadow', level = .35, active = false;
let fighting = false, danger = 0;
export function combat(near, dt) {
  danger = near ? 8 : Math.max(0, danger-dt);
  if (fighting === (danger > 0)) return;
  fighting = danger > 0;
  score.src = new URL(fighting ? '../battle.mp3' : '../meadow.mp3', import.meta.url).href;
  mix();
}
function mix() {
  score.volume = level;
  if (musicGain) musicGain.gain.value = track === 'world' ? .4 * level : 0;
  if (active && track === 'meadow' && level > 0 && !document.hidden) {
    if (score.paused) score.play().catch(() => {});
  } else score.pause();
}
export function soundtrack(name, gain) { track = name; level = gain; mix(); }
let ctx, master, musicGain, noiseBuf, timer, step = 0, scaleName = 'grass', volume = .7;
const SCALES = { grass: [261.6, 293.7, 329.6, 392, 440, 523.3], water: [220, 261.6, 293.7, 329.6, 440, 493.9], fire: [146.8, 164.8, 174.6, 220, 233.1, 293.7], jungle: [196, 220, 261.6, 293.7, 329.6, 392], sky: [293.7, 349.2, 392, 440, 523.3, 587.3], clover: [329.6, 370, 415.3, 493.9, 554.4, 659.3], frozen: [349.2, 392, 440, 523.3, 587.3, 698.5], icy: [277.2, 329.6, 370, 415.3, 493.9, 554.4], desert: [220, 233.1, 277.2, 293.7, 329.6, 440], equator: [196, 246.9, 293.7, 329.6, 392, 440], primal: [174.6, 207.7, 233.1, 261.6, 311.1, 349.2], rainbow: [293.7, 370, 440, 493.9, 587.3, 740], canopy: [220, 261.6, 293.7, 349.2, 392, 440],
  crater: [220, 246.9, 329.6, 370, 440, 493.9], crystal: [329.6, 415.3, 493.9, 554.4, 659.3, 830.6], cheese: [261.6, 329.6, 349.2, 392, 493.9, 523.3], peaks: [246.9, 293.7, 370, 440, 493.9, 587.3], stardust: [207.7, 261.6, 311.1, 370, 415.3, 523.3], ring: [293.7, 329.6, 370, 440, 493.9, 587.3], bubble: [261.6, 311.1, 349.2, 392, 466.2, 523.3], mirror: [349.2, 440, 493.9, 523.3, 659.3, 698.5], darkside: [146.8, 174.6, 207.7, 220, 261.6, 293.7], meteor: [164.8, 196, 207.7, 246.9, 293.7, 329.6], starsea: [277.2, 349.2, 415.3, 466.2, 554.4, 698.5] };

export function start() {
  active = true; mix();
  if (ctx) { ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ctx = new AC(); const comp = ctx.createDynamicsCompressor(); master = ctx.createGain(); master.gain.value = volume; master.connect(comp).connect(ctx.destination);
  musicGain = ctx.createGain(); musicGain.connect(comp); mix();
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  timer = setInterval(music, 280);
}
export const setVolume = v => { volume = v; if (master) master.gain.value = v; };
export const setWorld = id => { scaleName = id; };
export const suspend = () => { active = false; mix(); ctx?.suspend(); };
export const resume = () => { active = true; mix(); ctx?.resume(); };

function tone(f, to, len, type, gain, out = master, delay = 0) {
  const t = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + len);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len + .02);
}
function hiss(len, from, to, gain, q = 1) {
  const t = ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseBuf; s.loop = true; f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(f).connect(g).connect(master); s.start(t); s.stop(t + len);
}
function music() {
  if (track !== 'world' || !level || !ctx || ctx.state !== 'running') return; const s = SCALES[scaleName], i = step++;
  if (i % 16 === 0) { tone(s[0] / 2, s[0] / 2, 4.2, 'triangle', .5, musicGain); tone(s[(i / 16) % 2 ? 3 : 2] / 2, s[(i / 16) % 2 ? 3 : 2] / 2, 4.2, 'sine', .4, musicGain); }
  if (Math.random() < (i % 4 === 0 ? .8 : .32)) tone(s[Math.floor(Math.random() * 6)] * (scaleName === 'fire' ? 1 : 2), s[0], .9, 'sine', .18, musicGain);
  if (scaleName === 'fire' && i % 4 === 0) tone(70, 40, .3, 'sine', .7, musicGain);
}
const SOUNDS = {
  grass: () => { hiss(.28, 900, 3800, .5); tone(300, 900, .16, 'triangle', .2); }, water: () => { hiss(.55, 700, 1900, .6, .7); tone(500, 170, .4, 'sine', .2); }, fire: () => { hiss(.75, 1100, 240, .9, .5); tone(120, 60, .6, 'sawtooth', .14); },
  jungle: () => { tone(130, 50, .4, 'sawtooth', .3); hiss(.12, 2600, 900, .6); tone(90, 40, .16, 'square', .3, master, .24); }, sky: () => { hiss(.8, 1600, 300, .8, .5); tone(330, 90, .7, 'sawtooth', .1); tone(990, 1480, .4, 'sine', .1); }, 'wing gust': () => { hiss(.4, 260, 900, .8, .7); hiss(.3, 700, 220, .4); }, crack: () => { hiss(.09, 3200, 1400, .7); tone(700, 240, .07, 'square', .15); },
  clover: () => { hiss(.28, 900, 3800, .5); tone(400, 1200, .16, 'triangle', .2); }, ice: () => { hiss(.8, 2400, 900, .7, .5); tone(1480, 740, .5, 'sine', .12); }, sand: () => { hiss(.8, 700, 1700, .9, .4); }, thump: () => { for (let i = 0; i < 2; i++) tone(150, 50, .16, 'sine', .8, master, i * .13); }, 'wing slap': () => { hiss(.14, 1200, 400, .8); tone(320, 180, .14, 'square', .14); }, yip: () => { tone(620, 1100, .12, 'triangle', .26); tone(760, 1300, .14, 'triangle', .22, master, .14); },
  purr: () => { for (let i = 0; i < 9; i++) tone(95, 70, .06, 'sawtooth', .22, master, i * .055); }, growl: () => { tone(150, 70, .45, 'sawtooth', .28); hiss(.4, 320, 160, .4, 2); }, stomp: () => { tone(110, 28, .45, 'sine', .9); hiss(.3, 260, 80, .8); },
  horn: () => { tone(110, 48, .5, 'sawtooth', .28); for (let i = 0; i < 4; i++) tone(95, 40, .1, 'sine', .8, master, i * .07); hiss(.3, 500, 160, .6); }, 'horn poke': () => { hiss(.16, 500, 1800, .5); tone(170, 380, .16, 'triangle', .26); },
  rainbow: () => { [523, 659, 784, 988, 1175, 1568].forEach((f, i) => tone(f, f * 1.2, .34, 'sine', .15, master, i * .05)); hiss(.6, 1800, 4200, .25, .6); }, 'hoof kick': () => { hiss(.12, 400, 1500, .5); tone(200, 60, .18, 'sine', .8, master, .1); tone(900, 500, .06, 'square', .08, master, .12); },
  canopy: () => { hiss(.24, 500, 2200, .5); tone(260, 620, .2, 'triangle', .26); tone(180, 70, .16, 'square', .16, master, .24); }, 'chest beat': () => { for (let i = 0; i < 6; i++) tone(i % 2 ? 120 : 145, 48, .1, 'sine', .8, master, i * .08); },
  'neck swing': () => { hiss(.32, 300, 1500, .6, .8); tone(190, 420, .22, 'triangle', .25); },
  slam: () => { tone(220, 520, .22, 'triangle', .22); tone(120, 26, .6, 'sine', 1, master, .24); }, feathers: () => { hiss(.5, 1400, 4200, .5, .6); for (let i = 0; i < 4; i++) tone(700 + i * 160, 1100 + i * 160, .1, 'triangle', .1, master, i * .05); }, spin: () => { for (let i = 0; i < 5; i++) tone(260 + i * 60, 520 + i * 60, .1, 'triangle', .16, master, i * .06); hiss(.4, 600, 1800, .5); },
  bubbles: () => { for (let i = 0; i < 7; i++) tone(320 + i * 70, 760 + i * 90, .09, 'sine', .22, master, i * .045); }, comet: () => { hiss(.55, 500, 4200, .7, .6); tone(240, 1400, .4, 'sawtooth', .1); }, stars: () => { [880, 1108, 1318, 1760, 2217].forEach((f, i) => tone(f, f * 1.1, .28, 'sine', .12, master, i * .05)); hiss(.4, 900, 2600, .4); },
  'paw swipe': () => { hiss(.18, 900, 2800, .5); tone(160, 80, .2, 'sawtooth', .16); }, hoot: () => { tone(440, 370, .2, 'sine', .32); tone(440, 330, .3, 'sine', .32, master, .28); }, 'shell bump': () => { tone(190, 60, .2, 'square', .2); hiss(.12, 800, 300, .5); }, 'belly slide': () => { hiss(.4, 700, 2000, .5, .7); tone(420, 640, .16, 'triangle', .14); }, 'tail whip': () => { hiss(.2, 1200, 4000, .5); tone(900, 300, .08, 'square', .1, master, .14); }, 'fin slap': () => { tone(150, 50, .22, 'sine', .7); hiss(.3, 1600, 400, .6); },
  heart: () => { tone(880, 1320, .16, 'sine', .14); tone(1175, 1760, .18, 'sine', .1, master, .08); }, hit: () => { tone(260, 90, .13, 'square', .15); hiss(.1, 2200, 700, .4); }, kill: () => { tone(420, 840, .14, 'triangle', .22); tone(630, 1260, .18, 'triangle', .18, master, .09); },
  hurt: () => { tone(210, 70, .28, 'sawtooth', .22); }, jump: () => tone(280, 560, .16, 'sine', .15), quake: () => { tone(75, 24, .8, 'sine', 1); hiss(.7, 200, 60, 1); }, roar: () => { tone(105, 45, 1.1, 'sawtooth', .35); hiss(1, 420, 140, .7, 1.2); }, splash: () => hiss(1.1, 2600, 320, .9, .5),
  level: () => [523, 659, 784].forEach((f, i) => tone(f, f, .22, 'triangle', .17, master, i * .07)), win: () => [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, f, .5, 'triangle', .24, master, i * .13)), faint: () => [440, 349, 262, 196].forEach((f, i) => tone(f, f * .95, .4, 'triangle', .2, master, i * .18)), berry: () => tone(660, 1320, .2, 'sine', .2),
};
export const sfx = n => { if (ctx?.state === 'running') SOUNDS[n]?.(); };
