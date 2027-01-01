// Renders the store images and the trailer from real gameplay. Usage: node tools/media.mjs images|trailer
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { open } from './chrome.mjs';
const what = process.argv[2]; mkdirSync('out', { recursive: true });
const set = (r, w, p, l) => `game.set({run:${r},world:${w},phase:${p},level:${l},finished:false});`;
const nearBoss = 'const e=game.enemies.find(e=>e.boss);game.cam.yaw=Math.atan2(game.P.pos.x-e.pos.x,game.P.pos.z-e.pos.z)+.5;';
const cut = (r, w) => `${set(r, w, w === 2 ? 1 : 2, 100)}const b={...game.save};game.playCut(game.R.bossDefeated(game.save),b);`;
const skip = s => `for(let i=0;i<${Math.round(s * 30)};i++)game.step(1/30);`;

if (what === 'images') {
  const page = await open(512, 512);
  await page.go('store/icon.svg'); writeFileSync('out/icon-512.png', await page.shot());
  await page.size(1920, 1080); await page.go('?demo=manual&quality=high');
  const shots = [set(0, 0, 1, 24) + skip(5), set(0, 0, 2, 100) + nearBoss + skip(3.4), set(1, 1, 1, 50) + nearBoss + skip(3), set(3, 0, 0, 6) + skip(5), set(2, 2, 1, 100) + nearBoss + skip(3.2), cut(2, 1) + skip(9.5)];
  for (const [i, code] of shots.entries()) { await page.run(`${code}document.getElementById('toast').hidden=true;game.draw();`); writeFileSync(`out/phone-${i + 1}.png`, await page.shot()); }
  await page.size(1024, 500); await page.go('?demo=menu&quality=high');
  await page.run("for(const e of document.querySelectorAll('#runs,.stack,.keys,#route,#menu footer,#exitBtn'))e.hidden=true;await new Promise(r=>setTimeout(r,2500))");
  writeFileSync('out/feature-graphic.png', await page.shot());
  const errors = page.errors; page.close(); if (errors.length) console.error(errors.join('\n')); process.exit(errors.length ? 1 : 0);
}

const FPS = 30, scenes = [
  ['Grow vines. Guard the meadow.', set(0, 0, 0, 5) + skip(3), 5], ['Every boss fights its own way.', set(0, 0, 2, 100) + nearBoss + skip(1), 5], ['', cut(0, 0) + skip(1.5), 5],
  ['Blast through the deep.', set(1, 1, 1, 50) + nearBoss + skip(1), 5], ['', cut(2, 1) + skip(8), 7], ['Breathe fire. Face the dragon.', set(2, 2, 1, 100) + nearBoss + skip(1), 6], ['Pawprint Kingdom', cut(3, 2) + skip(.5), 3]];
const total = scenes.reduce((s, x) => s + x[2], 0);
// Original music: a soft pentatonic line over a slow bass.
const rate = 44100, mix = new Float32Array(Math.ceil(total * rate)), pcm = Buffer.alloc(mix.length * 2), scale = [220, 261.6, 293.7, 329.6, 392, 440, 523.3];
let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const note = (at, f, len, v) => { for (let i = 0, o = Math.floor(at * rate); i < len * rate && o + i < mix.length; i++) { const t = i / rate; mix[o + i] += v * Math.min(1, t * 60) * Math.exp(-t * 3.2 / len) * (Math.sin(6.2832 * f * t) + .3 * Math.sin(12.566 * f * t)); } };
for (let i = 0, t = 0; t < total; i++, t += .25) { if (i % 16 === 0) note(t, [110, 130.8, 98, 146.8][(i / 16) % 4], 4, .22); if (i % 4 === 0) note(t, 55, .4, .25); if (rnd() < .7) note(t, scale[Math.floor(rnd() * 7)] * (rnd() < .3 ? 2 : 1), 1, .12); }
mix.forEach((v, i) => pcm.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v * Math.min(1, (total - i / rate) / 2))) * 32000), i * 2)); writeFileSync('out/music.pcm', pcm);

const page = await open(1280, 720); await page.go('?demo=manual&quality=medium');
await page.run("for(const e of document.querySelectorAll('#stick,#pauseBtn,#skip,.actions'))e.style.display='none';const c=document.createElement('div');c.id='cap';c.style.cssText='position:fixed;left:0;right:0;bottom:44px;text-align:center;font-size:46px;font-weight:900;text-shadow:0 4px 14px #000';document.body.append(c)");
const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(FPS), '-i', '-', '-f', 's16le', '-ar', String(rate), '-ac', '1', '-i', 'out/music.pcm', '-c:v', 'libx264', '-crf', '18', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', 'out/trailer.mp4'], { stdio: ['pipe', 'inherit', 'inherit'] });
const closed = new Promise(ok => ff.on('close', ok));
for (const [caption, code, seconds] of scenes) {
  await page.run(`${code}document.getElementById('cap').textContent=${JSON.stringify(caption)};document.getElementById('toast').hidden=true;`);
  for (let i = 0; i < seconds * FPS; i++) { await page.run(`game.step(1/${FPS});game.draw();`); if (!ff.stdin.write(await page.shot('jpeg', 92))) await new Promise(ok => ff.stdin.once('drain', ok)); }
  console.log(`rendered: ${caption || 'cutscene'}`);
}
ff.stdin.end(); const code = await closed; page.close(); process.exit(code || (page.errors.length ? 1 : 0));
