// Plays every world of every animal in real Chrome with the autopilot, cutscenes included.
// "node tests/smoke.mjs 2/3" plays only the second of three equal parts.
import { open } from '../tools/chrome.mjs';
const [part, parts] = (process.argv[2] ?? '1/1').split('/').map(Number); if (!(part >= 1 && part <= parts)) throw new Error('Use it like this: node tests/smoke.mjs 2/3');
let turn = 0, played = 0; const page = await open(640, 360); let failed = false;
try {
  await page.go('?demo=manual&quality=low');
  const drawn = await page.run('for(let i=0;i<20;i++)game.step(1/30);game.draw();const g=game.renderer.getContext(),w=g.drawingBufferWidth,h=g.drawingBufferHeight,p=new Uint8Array(4*w*h);g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,p);const s=new Set();for(let i=0;i<p.length;i+=64)s.add(p[i]<<16|p[i+1]<<8|p[i+2]);return s.size');
  if (drawn < 50) throw new Error(`The scene looks blank: ${drawn} colours`);
  const worlds = await page.run('return game.R.RUNS.map((r,run)=>game.R.worldsOf({run}).map(w=>w.start??1))');
  for (let run = 0; run < worlds.length; run++) for (let world = 0; world < worlds[run].length; world++) {
    if (turn++ % parts !== part - 1) continue; played++;
    const r = await page.run(`game.still=false;game.set({run:${run},world:${world},phase:0,level:${worlds[run][world]},finished:false});let T=0;const left=()=>{const s=game.save;return s.run!==${run}||s.world!==${world}||s.finished};while(T<3000){game.step(1/30);T+=1/30;if(left()&&!game.cut)break;}return {T:Math.round(T),save:{...game.save}}`);
    const want = world < worlds[run].length - 1 ? [run, world + 1, false] : run < worlds.length - 1 ? [run + 1, 0, false] : [run, world, true];
    if (r.T >= 3000 || JSON.stringify([r.save.run, r.save.world, !!r.save.finished]) !== JSON.stringify(want)) throw new Error(`Stuck at ${JSON.stringify(r)}`);
    console.log(`animal ${run + 1}, world ${world + 1}: cleared in ${r.T}s of game time`);
  }
  if (!played) throw new Error('No world was played');
  if (page.errors.length) throw new Error(page.errors.join('\n'));
  console.log(`Smoke test passed: ${played} of ${turn} worlds in part ${part} of ${parts}`);
} catch (e) { console.error(e); failed = true; } finally { page.close(); }
process.exit(failed ? 1 : 0);
