const status = document.getElementById('loadMessage');
const progress = document.getElementById('loadProgress');
const retry = document.getElementById('retry');
retry.onclick = () => location.reload();
try {
  await import('three');
  progress.value = 2;
  status.textContent = 'Building the world…';
  await import('./main.js');
  progress.value = 3;
  status.textContent = 'Opening the map…';
  await Promise.all(['heroes.png', document.body.dataset.theme === 'day' ? 'kingdom.jpg' : 'night.jpg'].map(src => {
    const art = new Image();
    art.src = src;
    return art.decode().catch(() => {});
  }));
  progress.value = 4;
  document.getElementById('loading').hidden = true;
  document.body.dataset.ready = '1';
} catch (error) {
  console.error(error);
  status.textContent = 'The game could not start. Check that WebGL 2 is available, then try again.';
  progress.hidden = true;
  retry.hidden = false;
}
