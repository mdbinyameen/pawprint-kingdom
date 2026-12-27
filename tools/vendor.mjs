// Copies three.js, its licence and only the add-ons the game imports into the app.
import { copyFileSync, mkdirSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';
const from = 'node_modules/three', assets = 'app/src/main/assets', to = `${assets}/vendor`, done = new Set();
rmSync(to, { recursive: true, force: true });
function take(file) {
  file = normalize(file); if (done.has(file)) return; done.add(file);
  mkdirSync(dirname(join(to, file)), { recursive: true }); copyFileSync(join(from, file), join(to, file));
  if (!file.endsWith('.js')) return;
  for (const [, spec] of readFileSync(join(from, file), 'utf8').matchAll(/(?:from|import)\s*["'](\.[^"']+)["']/g)) take(join(dirname(file), spec));
}
take('LICENSE'); take('build/three.module.min.js');
for (const f of readdirSync(`${assets}/js`)) for (const [, spec] of readFileSync(`${assets}/js/${f}`, 'utf8').matchAll(/from 'three\/addons\/([^']+)'/g)) take(`examples/jsm/${spec}`);
console.log(`vendored ${done.size} files`);
