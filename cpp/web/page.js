// The page around the game: the loading bar, the save in this browser, and the fingers. Nothing is sent anywhere.
const find = id => document.getElementById(id), canvas = find('canvas'), FILES = ['progress.txt', 'index.txt', 'settings.txt'], HOME = '/save/', NAME = 'pawprint-kingdom-2/';
const cover = (say, again) => { find('say').textContent = say; find('bar').hidden = true; find('again').hidden = !again; find('cover').hidden = false; };
const far = part => { find('done').style.width = `${Math.round(part * 100)}%`; };
let started = false, ended = false;
const last = {};
/** The game writes small files. Whatever changed is copied into this browser's storage. */
function keep() {
  if (!started) return;
  for (const f of FILES) try { const now = Module.FS.readFile(HOME + f, { encoding: 'utf8' }); if (now && now !== last[f]) { localStorage.setItem(NAME + f, now); last[f] = now; } } catch { /* Not written yet, or this browser keeps nothing. */ }
}
function broken(why) { if (ended) return; ended = true; keep(); console.error(why); cover(started ? 'The game has stopped. Your progress is saved in this browser.' : 'The game could not start. Please try again.', true); }
var Module = {
  canvas,
  arguments: ['localhost', '127.0.0.1'].includes(location.hostname) ? new URLSearchParams(location.search).getAll('with') : [], // Only for testing on this computer.
  preRun: [() => {
    Module.FS.mkdir(HOME.slice(0, -1));
    for (const f of FILES) try { const was = localStorage.getItem(NAME + f); if (was) { Module.FS.writeFile(HOME + f, was); last[f] = was; } } catch { /* Private window: it plays without saving. */ }
  }],
  getPreloadedPackage: () => files,
  /** Called by the game while it builds the animals, and with 1 when it can be played. */
  ready: part => { far(.8 + part * .2); if (part > 0) find('say').textContent = 'Waking up the animals'; if (part >= 1) { find('cover').hidden = true; started = true; canvas.focus(); } },
  over: () => { if (ended) return; ended = true; keep(); cover('Your progress is saved in this browser.', true); },
  onAbort: broken,
};
addEventListener('error', e => { if (e.error) broken(e.error); });
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); broken('The graphics were taken away'); });
let files;
/** The files of the game come packed. They are unpacked here, then the game itself is loaded. */
async function load() {
  const r = await fetch('pawprint.data.gz'); if (!r.ok) throw new Error(`The files of the game: ${r.status}`);
  const size = Number(r.headers.get('content-length')) || 11e6; let got = 0;
  const counted = r.body.pipeThrough(new TransformStream({ transform(piece, next) { got += piece.length; far(Math.min(1, got / size) * .75); next.enqueue(piece); } }));
  files = await new Response(counted.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const s = document.createElement('script'); s.src = 'pawprint.js'; s.onerror = () => late('pawprint.js'); document.body.append(s);
}
function late(why) { if (ended) return; ended = true; console.error(why); cover('The game could not be loaded. Check your internet and try again.', true); }
if (!document.createElement('canvas').getContext('webgl2') || !window.DecompressionStream) { ended = true; cover('This browser cannot show the game. Try a newer Chrome, Edge, Firefox or Safari.', false); } else load().catch(late);
find('again').addEventListener('click', () => location.reload());
setInterval(keep, 1000); addEventListener('pagehide', keep); document.addEventListener('visibilitychange', keep);
// A click or a key that is let go within one picture would be missed, so letting go waits until the game has seen it.
for (const [down, up, name] of [['mousedown', 'mouseup', e => `mouse ${e.button}`], ['keydown', 'keyup', e => e.code]]) {
  const since = {};
  addEventListener(down, e => { if (e.repeat) return; since[name(e)] = Module.pictures; if (down === 'mousedown' && started && !ended) e.target.dispatchEvent(new MouseEvent('mousemove', e)); }, true); // The game only learns from moves where the mouse is.
  addEventListener(up, e => {
    const at = since[name(e)]; if (!started || ended || at === undefined || Module.pictures >= at + 2) return; e.stopImmediatePropagation(); const copy = new e.constructor(e.type, e), target = e.target;
    const wait = () => { if (since[name(e)] !== at) return; if (Module.pictures >= at + 2) { target.dispatchEvent(copy); delete since[name(e)]; } else requestAnimationFrame(wait); }; requestAnimationFrame(wait);
  }, true);
}
canvas.addEventListener('contextmenu', e => e.preventDefault());
// Every finger goes straight to the game, so a quick tap is never lost and two thumbs work at once.
for (const [type, what] of [['touchstart', 0], ['touchmove', 1], ['touchend', 2], ['touchcancel', 2]]) canvas.addEventListener(type, e => {
  e.preventDefault(); e.stopImmediatePropagation(); if (!started || ended) return; const box = canvas.getBoundingClientRect();
  for (const f of e.changedTouches) Module._webFinger((f.identifier & 0xffffff) + 1, what, (f.clientX - box.left) * canvas.width / box.width, (f.clientY - box.top) * canvas.height / box.height);
}, { capture: true, passive: false });
