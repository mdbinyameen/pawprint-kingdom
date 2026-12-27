// Lists the newest releases from GitHub, each with its own APK.
const list = document.getElementById('releases'), repo = 'mdbinyameen/pawprint-kingdom';
const link = (text, href) => Object.assign(document.createElement('a'), { textContent: text, href });
const row = (...parts) => { const li = document.createElement('li'); li.append(...parts); return li; };
try {
  const reply = await fetch(`https://api.github.com/repos/${repo}/releases?per_page=10`);
  if (!reply.ok) throw new Error(reply.status);
  const rows = (await reply.json()).map(r => {
    const apk = r.assets.find(a => a.name.endsWith('.apk')), day = new Date(r.published_at).toLocaleDateString(undefined, { dateStyle: 'medium' });
    return row(link(r.name, r.html_url), `, ${day} `, ...(apk ? [link('Download APK', apk.browser_download_url)] : []));
  });
  list.replaceChildren(...(rows.length ? rows : [row('No releases yet.')]));
} catch { list.replaceChildren(row('The list could not load. ', link('See all releases on GitHub', `https://github.com/${repo}/releases`))); }
