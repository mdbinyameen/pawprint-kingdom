// Builds the web page: the front page with downloads, the playable game and the privacy policy. Run "npm run vendor" first.
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
const out = 'out/site', { version } = JSON.parse(readFileSync('package.json', 'utf8'));
const swap = (text, from, to) => { if (text.split(from).length !== 2) throw new Error(`Expected once: ${from}`); return text.replace(from, () => to); };
rmSync(out, { recursive: true, force: true }); mkdirSync(`${out}/privacy`, { recursive: true });
cpSync('web/site', out, { recursive: true });
cpSync('store/icon.svg', `${out}/icon.svg`);
const landing = swap(readFileSync('web/site/index.html', 'utf8'), '{{build}}', `Version ${version}, build ${process.env.VERSION_CODE || 'local'}`);
writeFileSync(`${out}/index.html`, swap(landing, '{{edition}}', process.env.SIGNING === 'on' ? 'Android' : 'test'));
cpSync('docs/index.html', `${out}/privacy/index.html`);
cpSync('app/src/main/assets', `${out}/play`, { recursive: true });
let game = readFileSync(`${out}/play/index.html`, 'utf8');
game = swap(game, '</head>', '<link rel="icon" type="image/svg+xml" href="../icon.svg">\n</head>');
game = swap(game, 'accounts, purchases or internet access. Progress is saved only on this device. Uninstalling the game erases it.', 'accounts or purchases. Progress is saved only in this browser.');
writeFileSync(`${out}/play/index.html`, swap(game, 'included with the app.', 'included with the game.'));
console.log(`built ${out}`);
