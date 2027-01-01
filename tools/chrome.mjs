// Minimal headless Chrome driver, so tests and trailers need no extra packages.
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join, normalize } from 'node:path';

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.png': 'image/png', '.mp3': 'audio/mpeg' };
const pause = ms => new Promise(ok => setTimeout(ok, ms));

export async function open(width, height) {
  const server = createServer((q, r) => {
    const path = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)).replaceAll('\\', '/');
    try {
      const body = readFileSync(join(path.startsWith('/store/') ? '.' : 'app/src/main/assets', path === '/' ? 'index.html' : path));
      r.writeHead(200, { 'content-type': types[extname(path)] || 'text/html' }).end(body);
    } catch { r.writeHead(path === '/favicon.ico' ? 204 : 404).end(); }
  }).listen(0, '127.0.0.1');
  await new Promise(ok => server.once('listening', ok));
  const chrome = spawn(process.env.CHROME || 'google-chrome', ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${mkdtempSync(join(tmpdir(), 'pawprint-'))}`, '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--hide-scrollbars', '--no-first-run', `--window-size=${width},${height}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  const port = await new Promise((ok, no) => {
    let s = ''; const t = setTimeout(() => no(new Error('Chrome did not start: ' + s)), 30000);
    chrome.on('error', no); chrome.stderr.on('data', d => { s += d; const m = s.match(/ws:\/\/127\.0\.0\.1:(\d+)/); if (m) { clearTimeout(t); ok(m[1]); } });
  });
  let page; for (let i = 0; !page && i < 50; i++) { page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(p => p.type === 'page'); if (!page) await pause(100); }
  const ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise(ok => ws.addEventListener('open', ok));
  let id = 0; const wait = new Map(), errors = [];
  ws.addEventListener('message', e => {
    const m = JSON.parse(e.data), p = m.params;
    if (m.id) { const w = wait.get(m.id); wait.delete(m.id); if (m.error) w.no(new Error(m.error.message)); else w.ok(m.result); }
    else if (m.method === 'Runtime.exceptionThrown') errors.push(p.exceptionDetails.exception?.description || p.exceptionDetails.text);
    else if (m.method === 'Log.entryAdded' && p.entry.level === 'error') errors.push(`${p.entry.text} ${p.entry.url || ''}`);
    else if (m.method === 'Runtime.consoleAPICalled' && p.type === 'error') errors.push(p.args.map(a => a.value).join(' '));
  });
  const send = (method, params = {}) => new Promise((ok, no) => { wait.set(++id, { ok, no }); ws.send(JSON.stringify({ id, method, params })); });
  await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
  const size = (w, h) => send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
  await size(width, height);
  const run = async code => {
    const r = await send('Runtime.evaluate', { expression: `(async()=>{${code}})()`, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  };
  return {
    errors, run, size,
    async go(path) {
      await send('Page.navigate', { url: `http://127.0.0.1:${server.address().port}/${path}` });
      for (let i = 0; i < 300; i++) { await pause(200); if (await run("return document.readyState==='complete'&&location.port!==''&&(!document.getElementById('view')||document.body.dataset.ready==='1')").catch(() => false)) return; }
      throw new Error(`${path} did not load: ${errors.join('; ')}`);
    },
    async shot(format = 'png', quality) { return Buffer.from((await send('Page.captureScreenshot', { format, quality })).data, 'base64'); },
    close() { ws.close(); chrome.kill(); server.close(); },
  };
}
