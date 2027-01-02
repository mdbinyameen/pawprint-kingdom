const music = document.querySelector('audio'), listen = document.querySelector('#listen');
const day = document.querySelector('#day'), dialog = document.querySelector('dialog');
function mapTheme(sunlit) {
  document.body.classList.toggle('day',sunlit);
  day.setAttribute('aria-pressed',String(sunlit));
  day.textContent = sunlit ? 'Moonlit map' : 'Sunlit map';
}
try { mapTheme(JSON.parse(localStorage.getItem('heartpaw.settings'))?.theme !== 'night'); } catch {}
day.onclick = () => {
  mapTheme(!document.body.classList.contains('day'));
  try {
    const settings = JSON.parse(localStorage.getItem('heartpaw.settings')) || {};
    settings.theme = document.body.classList.contains('day') ? 'day' : 'night';
    localStorage.setItem('heartpaw.settings', JSON.stringify(settings));
  } catch {}
};
music.volume = .35;
listen.onclick = async () => {
  if (music.paused) {
    try { await music.play(); } catch { listen.textContent = 'Retry music'; return; }
  } else music.pause();
};
music.onplay = music.onpause = () => {
  listen.textContent = music.paused ? 'Music off' : 'Music on';
  listen.setAttribute('aria-pressed',String(!music.paused));
};
document.addEventListener('visibilitychange', () => { if (document.hidden) music.pause(); });
const stories = [
  document.querySelector('#story').textContent,
  'Finish the Cat adventure to unlock Dog and unleash a mighty growl.',
  'Clear Dog’s last world to unlock Elephant and its ground-shaking stomp.',
  'Finish with Elephant to unlock Giraffe and swing at nearby enemies.',
  'Finish with Giraffe to reach Clover Moon. Guide Rabbit past the last boss to open the finals.',
  'Bring your heroes together. Survive seven waves to reach the next galaxy.'
];
const pins = document.querySelectorAll('.trail button');
pins.forEach((pin,i) => {
  pin.onclick = () => {
    pins.forEach(p => p.setAttribute('aria-pressed',String(pin === p)));
    document.querySelector('#animal').textContent = pin.getAttribute('aria-label');
    document.querySelector('#chapter').textContent = 'KINGDOM ' + pin.textContent;
    document.querySelector('#story').textContent = stories[i];
    const portrait = document.querySelector('aside i');
    portrait.classList.toggle('finals',i === 5);
    portrait.textContent = i === 5 ? 'VS' : '';
    portrait.style.backgroundPosition = i === 4 ? '0 100%' : (i*20) + '% 0';
  };
});
document.querySelector('#download').onclick = () => {
  dialog.showModal();
  if (!dialog.dataset.loaded) { dialog.dataset.loaded = '1'; loadReleases(); }
};
async function loadReleases() {
  // Lists the newest releases from GitHub, each with its own APK.
  const list = document.getElementById('releases'), repo = 'mdbinyameen/pawprint-kingdom';
  const link = (text, href) => Object.assign(document.createElement('a'), { textContent: text, href });
  const row = (...parts) => { const li = document.createElement('li'); li.append(...parts); return li; };
  try {
    const reply = await fetch(`https://api.github.com/repos/${repo}/releases?per_page=10`);
    if (!reply.ok) throw new Error(reply.status);
    const rows = (await reply.json()).map(r => {
      const apk = r.assets.find(a => a.name.endsWith('.apk')), day = new Date(r.published_at).toLocaleDateString(undefined, { dateStyle: 'medium' });
      return row(link((r.prerelease ? 'Test · ' : '') + (r.name || r.tag_name), r.html_url), `, ${day} `, ...(apk ? [link('Download APK', apk.browser_download_url)] : []));
    });
    list.replaceChildren(...(rows.length ? rows : [row('No releases yet.')]));
  } catch { list.replaceChildren(row('The list could not load. ', link('See all releases on GitHub', `https://github.com/${repo}/releases`))); }
}
