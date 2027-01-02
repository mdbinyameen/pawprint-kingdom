// Builds the web page: the front page with downloads, the playable game and the privacy policy. Build the browser version of the game in cpp/ first and give its folder in WEB_GAME.
import { copyFileSync, cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
const out = 'out/site', { version } = JSON.parse(readFileSync('package.json', 'utf8'));
const swap = (text, from, to) => { if (text.split(from).length !== 2) throw new Error(`Expected once: ${from}`); return text.replace(from, () => to); };
rmSync(out, { recursive: true, force: true }); mkdirSync(`${out}/privacy`, { recursive: true });
cpSync('web/site', out, { recursive: true });
for (const image of ['night.jpg','kingdom.jpg']) copyFileSync(`app/src/main/assets/${image}`, `${out}/${image}`);
copyFileSync('cpp/assets/heroes.png', `${out}/heroes.png`);
cpSync('store/icon.svg', `${out}/icon.svg`);
const landing = swap(readFileSync('web/site/index.html', 'utf8'), '{{build}}', `Version ${version}, build ${process.env.VERSION_CODE || 'local'}`);
writeFileSync(`${out}/index.html`, swap(landing, '{{edition}}', process.env.SIGNING === 'on' ? 'Android' : 'test'));
cpSync('docs/index.html', `${out}/privacy/index.html`);
mkdirSync(`${out}/play`); const game = process.env.WEB_GAME || 'out/web';
for (const f of ['page.css', 'page.js', 'pawprint.js', 'pawprint.wasm', 'pawprint.data.gz']) copyFileSync(`${game}/${f}`, `${out}/play/${f}`);
writeFileSync(`${out}/play/index.html`, swap(readFileSync(`${game}/index.html`, 'utf8'), '</head>', '<link rel="icon" type="image/svg+xml" href="../icon.svg">\n</head>'));
copyFileSync('cpp/assets/meadow.mp3', `${out}/play/meadow.mp3`); // The music of the front page.
console.log(`built ${out}`);
