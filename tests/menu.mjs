// A real browser checks the map, fresh and returning saves, and the transition into combat.
import assert from 'node:assert/strict';
import { open } from '../tools/chrome.mjs';

const page = await open(1280, 720);
try {
  await page.go('');
  assert.equal(await page.run("return document.querySelectorAll('#runs button:disabled').length"), 5);
  for (const [width, height] of [[1280,720],[740,360],[390,844]]) {
    await page.size(width,height);
    const blocked = await page.run(`
      const controls = document.querySelectorAll('#menu button');
      return [...controls].filter(b => {
        const r = b.getBoundingClientRect();
        return r.width && !b.contains(document.elementFromPoint(r.x + r.width/2,r.y + r.height/2));
      }).map(b => b.textContent);
    `);
    assert.deepEqual(blocked, [], 'Obstructed map controls at ' + width);
  }
  await page.run(`
    document.getElementById('setBtn').click();
    document.getElementById('theme').value = 'day';
    const track = document.getElementById('track');
    track.value = 'off';
    track.dispatchEvent(new Event('change',{bubbles:true}));
    document.getElementById('closeSettings').click();
    localStorage.setItem('heartpaw.unlocked','1');
  `);
  await page.go('?returning=1');
  assert.equal(await page.run("return document.body.dataset.theme"),'day');
  assert.equal(await page.run("return JSON.parse(localStorage.getItem('heartpaw.settings')).track"),'off');
  assert.equal(await page.run(`
    document.querySelectorAll('#runs button')[1].click();
    return document.querySelector('#runs [aria-pressed=true] b').textContent;
  `),'Dog');
  assert.equal(await page.run(`
    document.getElementById('playBtn').click();
    return document.getElementById('hud').hidden;
  `),false);
  assert.deepEqual(page.errors, []);
  console.log('Kingdom menu passed');
} finally { page.close(); }
