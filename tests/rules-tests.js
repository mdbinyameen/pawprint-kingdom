// Runs in Node (tests/run.mjs) and in a browser. Expected numbers are written out from the game brief.
export function run(R) {
  const fails = []; let count = 0;
  const eq = (a, b, what) => { count++; if (JSON.stringify(a) !== JSON.stringify(b)) fails.push(`${what}: got ${JSON.stringify(a)}, want ${JSON.stringify(b)}`); };

  const table = R.WORLDS.map(w => [w.id, w.hp, w.heart, w.phases.map(p => [p.bossLevel, p.minion.key, p.minion.hp, p.minion.dmg, p.boss.key, p.boss.hp, p.boss.dmg])]);
  eq(table, [
    ['grass', 100, 20, [[20, 'beetle', 10, 5, 'snake', 50, 30], [70, 'beetle', 20, 10, 'dragonfly', 100, 60], [100, 'beetle', 50, 50, 'golem', 150, 80]]],
    ['water', 250, 50, [[20, 'coral', 40, 30, 'clownfish', 70, 50], [50, 'coral', 60, 35, 'shark', 100, 100], [100, 'coral', 60, 40, 'seaweed', 200, 100]]],
    ['fire', 600, 50, [[50, 'lava', 100, 50, 'biglava', 125, 130], [100, 'lava', 100, 50, 'dragon', 460, 250]]],
  ], 'balance table');
  eq([R.ATTACK_COOLDOWN, R.HEART_EVERY], [3, 5], 'cooldowns');

  // Play the whole game through the rules.
  const s = R.newSave(); const bosses = [], order = [], dragons = []; let kills = 0, guard = 0;
  const sorted = o => o && Object.fromEntries(Object.entries(o).sort(([a], [b]) => (a < b ? -1 : 1)));
  while (!s.finished && guard++ < 5000) {
    if (R.hunting(s)) { eq(R.minionDefeated(s), 'none', 'no levels before the egg is found'); R.layEgg(s, guard % 2 ? .1 : .9); eq(sorted(R.parseSave(JSON.stringify(s))), sorted(s), 'a hidden egg is saved'); R.hatchEgg(s); }
    else if (R.bossDue(s)) {
      if (s.run === 0) bosses.push([s.world, s.level, R.phaseOf(s).boss.key, R.playerDamage(s)]);
      order.push(R.runOf(s).animal); if (R.phaseOf(s).boss.key === 'dragon') dragons.push([R.runOf(s).animal, R.playerHp(s), R.playerDamage(s), R.enemyStats(s, 'boss').hp, R.enemyStats(s, 'boss').dmg, R.heartDamage(s)]);
      eq(R.minionDefeated(s), 'none', 'minions give no level while a boss waits');
      R.bossDefeated(s);
    } else { eq(R.bossDefeated(s), 'none', 'no boss credit early'); R.minionDefeated(s); kills++; }
    eq(sorted(R.parseSave(JSON.stringify(s))), sorted(s), 'every reachable save loads');
  }
  eq(bosses, [[0, 20, 'snake', 25], [0, 70, 'dragonfly', 70], [0, 100, 'golem', 70], [1, 20, 'clownfish', 60], [1, 50, 'shark', 60], [1, 100, 'seaweed', 60], [2, 50, 'biglava', 130], [2, 100, 'dragon', 130]], 'boss order');
  eq([kills, s.finished, [...new Set(order)]], [3200, true, ['cat', 'dog', 'elephant', 'giraffe', 'trex', 'dragon', 'rabbit', 'penguin', 'fox', 'gorilla', 'tricera', 'unicorn', 'bear', 'owl', 'turtle', 'otter', 'cheetah', 'whale']], 'finish');
  eq(dragons, [['cat', 660, 130, 454, 225, 50], ['dog', 1260, 260, 913, 450, 100], ['elephant', 2460, 520, 1831, 900, 200], ['giraffe', 4860, 1040, 3667, 1800, 400]], 'each animal doubles everything');

  const ages = run => [0, 1, 2].map(phase => { const d = { v: 1, run, world: 0, phase, level: [20, 60, 100][phase], finished: false }, b = R.enemyStats(d, 'boss'); return [R.phaseOf(d).bossLevel, R.titleOf(d), R.playerHp(d), R.playerDamage(d), b.name, b.hp, b.dmg]; });
  eq(ages(4), [[20, 'Baby T-Rex', 760, 500, 'Triceratops', 445, 450], [60, 'Middle-aged T-Rex', 1460, 500, 'Mother Triceratops', 895, 900], [100, 'Tyrannosaurus Rex', 2860, 1000, 'Rival T-Rex', 2560, 900]], 'T-Rex life');
  eq(ages(5), [[20, 'Baby dragon', 1460, 1000, 'Griffin', 895, 900], [60, 'Middle-aged dragon', 2860, 1000, 'Hydra', 1795, 1800], [100, 'Great dragon', 5660, 2000, 'Shadow Dragon', 5080, 1800]], 'dragon life');
  eq(R.parseSave('{"v":1,"run":3,"world":2,"phase":1,"level":100,"finished":true}')?.run, 4, 'a finished giraffe save starts the T-Rex');
  eq(R.parseSave('{"v":1,"run":4,"world":1,"phase":0,"level":1}'), null, 'the T-Rex has one world');
  eq([0, 1, 2, 3, 4, 5].map(run => [R.planetOf({ run }), R.leavesWorld(run), R.worldsOf({ run }).map(w => w.name).join()]), [[1, false, 'Mossway Meadow,Coral Deep,Ember Hollow'], [1, true, 'Mossway Meadow,Coral Deep,Ember Hollow'], [2, false, 'Golden Savanna,Pearl Reef,Crimson Crater'], [2, true, 'Golden Savanna,Pearl Reef,Crimson Crater'], [3, true, 'Dino Valley'], [4, true, 'Dragon Sky']], 'who lives where');
  // The new galaxy: level, boss, its health and damage, the small enemy's health and damage, the hero's health and big attack.
  const far = (run, world) => R.worldsOf({ run })[world].phases.map((p, phase) => { const d = { v: 1, run, world, phase, level: p.bossLevel, finished: false }, m = R.enemyStats(d, 'minion'), b = R.enemyStats(d, 'boss'); return [p.bossLevel, b.name, b.hp, b.dmg, m.look, m.hp, m.dmg, R.playerHp(d), R.playerDamage(d)]; });
  eq(far(6, 0), [[20, 'Mole', 95, 37, 'caterpillar', 59, 14.5, 170, 35], [55, 'Weasel', 140, 64, 'caterpillar', 68, 19, 170, 80], [101, 'Hedgehog', 165, 82, 'caterpillar', 95, 55, 170, 80]], 'Clover Moon');
  eq([...far(7, 0), ...far(7, 1)], [[32, 'Lemming', 163, 127, 'snowball', 140, 55, 670, 140], [50, 'Frost Fish', 310, 180, 'iceseal', 140, 55, 670, 140], [99, 'Ice Moth', 464, 235, 'iceseal', 140, 55, 670, 140]], 'ice stars');
  eq(far(9, 0), [[20, 'Jaguar', 420, 180, 'treefrog', 230, 80, 870, 190], [60, 'Harpy Eagle', 640, 260, 'parrot', 260, 95, 970, 210], [100, 'King Cobra', 900, 330, 'anteater', 320, 110, 1070, 240]], 'Jungle Planet');
  // The gorilla's eggs: 20 in 100 are rainbow, and that gorilla has twice the health and damage.
  const ape = (more = {}) => ({ v: 1, run: 9, world: 0, phase: 0, level: 0, finished: false, ...more }), lay = roll => { const d = ape(); R.layEgg(d, roll); return R.eggKind(d); };
  eq([lay(0), lay(.1999), lay(.2), lay(.99)], ['rainbow', 'rainbow', 'black', 'black'], 'rainbow egg chance');
  for (const [egg, look, times] of [[1, 'black', 1], [2, 'rainbow', 2]]) { const d = ape({ level: 20, egg }); eq([R.babyOf(d), R.heartDamage(d), R.lookOf(d), R.playerHp(d)], [look, 75 * times, 'mom', 870], 'baby gorilla'); R.bossDefeated(d); eq([d.phase, d.egg, R.lookOf(d), R.playerHp(d), R.playerDamage(d), R.hunting(d)], [1, undefined, look, 970 * times, 210 * times, false], 'the baby takes over'); d.level = 60; R.bossDefeated(d); eq([R.playerHp(d), R.playerDamage(d), R.hunting(d), R.titleOf(d)], [1070 * times, 240 * times, true, times === 2 ? 'Great rainbow gorilla' : 'Great gorilla'], 'grown, and looking for an egg'); R.fainted(d); eq(d, ape(), 'fainting starts the family again'); }
  const horse = phase => { const d = { v: 1, run: 11, world: 0, phase, level: [0, 20, 60][phase], finished: false }; R.layEgg(d, 0); const kind = R.hunting(d) ? R.eggKind(d) : null; R.hatchEgg(d); return [kind, R.babyOf(d), R.lookOf(d)]; };
  eq([0, 1, 2].map(horse), [['rainbow', 'pink', 'mom'], [null, null, 'pink'], ['purple', 'purple', 'pink']], 'unicorn eggs');
  eq(R.BABY_SHOTS, { 0: { near: 3, far: 4 }, 2: { near: 2, far: 3 } }, 'how often babies shoot');
  eq([5, 7, 8, 10].map(R.movedUp), [5, 7, 8, 11], 'older saves make room for the gorilla'); eq([7, 8, 9, 10].map(R.swapped), [7, 9, 8, 10], 'the gorilla and the desert fox change places'); eq(JSON.parse(R.swapSave('{"v":1,"run":8,"level":7,"egg":2}')), { v: 1, run: 9, level: 7, egg: 2 }, 'a gorilla save stays a gorilla save'); eq(JSON.parse(R.moveSave('{"v":1,"run":9,"level":7}')), { v: 1, run: 10, level: 7 }, 'an older triceratops save keeps its level');
  eq(sorted(R.parseSave('{"v":1,"run":9,"world":0,"phase":0,"level":3,"egg":7,"lucky":true}')), sorted(ape({ level: 3 })), 'made-up eggs are dropped');
  eq([...far(8, 0), ...far(8, 1)].map(l => l.slice(0, 5)), [[20, 'Meerkat', 437, 190, 'gecko'], [50, 'Cactus', 545, 370, 'gecko'], [100, 'Dust Devil', 905, 370, 'gecko'], [35, 'Camel Captain', 635, 478, 'kangaroo'], [70, 'Vulture Queen', 1235, 690, 'kangaroo'], [100, 'Giant Sandworm', 1841, 910, 'kangaroo']], 'desert and equator');
  for (const which of ['minion', 'boss']) for (let phase = 0; phase < 3; phase++) { const a = R.enemyStats({ run: 0, world: 0, phase }, which), b = R.enemyStats({ run: 6, world: 0, phase }, which); eq([b.hp - a.hp, b.dmg - a.dmg], [10, 10], 'the Clover Moon is the first meadow plus 10'); }
  const moth = { v: 1, run: 7, world: 1, phase: 1, level: 99, finished: false }; eq(R.levelAfter(moth), 101, 'the Ice Moth gives two levels'); eq([R.bossDefeated(moth), moth.run, moth.level], ['run', 8, 0], 'then the jungle');
  const lem = { v: 1, run: 7, world: 0, phase: 0, level: 32, finished: false }; eq([R.bossDefeated(lem), lem.world, lem.level], ['world', 1, 32], 'the Icy Star carries on at level 32'); lem.level = 40; R.fainted(lem); eq([lem.level, R.parseSave(JSON.stringify(lem))?.level], [32, 32], 'fainting there goes back to 32'); eq(R.parseSave('{"v":1,"run":7,"world":1,"phase":0,"level":5}'), null, 'no Icy Star below 32');
  eq(R.parseSave('{"v":1,"run":5,"world":0,"phase":2,"level":100,"finished":true}')?.run, 6, 'a finished dragon save starts the rabbit');
  eq(R.INDEX.filter(e => e.kind === 'fruit').map(e => e.name).join(), 'Clover,Meadowberry,Coralberry,Fireberry,Frozen fruit,Icy fruit,Desert fruit,Equator fruit,Moonberry,Cheese fruit,Starfruit,Bubbleberry,Cometberry', 'the clover is the first fruit');
  eq([[7, 0], [7, 1], [8, 0], [8, 1]].map(([run, world]) => { const d = { run, world, phase: 0 }; return [R.dropOf(d)?.look ?? 'plain', R.dropChance(d)]; }), [['frozenfruit', .4], ['icyfruit', .4], ['plain', .3], ['equatorfruit', .3]], 'fruits of the new galaxy');
  eq(far(10, 0), [[20, 'Dodo Bird', 740, 460, 'trilobite', 275, 64, 770, 510], [63, 'Saber-tooth Tiger', 905, 910, 'dimetrodon', 455, 118, 1470, 510], [100, 'Mammoth', 2570, 910, 'woolrhino', 905, 235, 2870, 1010]], 'Fossil Planet');
  eq([0, 1, 2].map(phase => R.titleOf({ run: 10, world: 0, phase })), ['Baby triceratops', 'Middle-aged triceratops', 'Great triceratops'], 'triceratops life');
  for (const which of ['minion', 'boss']) for (let phase = 0; phase < 3; phase++) { const a = R.enemyStats({ run: 4, world: 0, phase }, which), b = R.enemyStats({ run: 10, world: 0, phase }, which); eq([b.hp - a.hp, b.dmg - a.dmg], [b.key === 'dodo' ? 295 : 10, 10], 'the Fossil Planet is Dino Valley plus 10, with a tougher dodo'); }
  const dodo = { v: 1, run: 10, world: 0, phase: 0, level: 20, finished: false }; eq([R.bossDefeated(dodo), dodo.phase, dodo.level], ['grow', 1, 20], 'the dodo makes it grow');
  eq(R.parseSave('{"v":1,"run":8,"world":1,"phase":2,"level":100,"finished":true}')?.run, 9, 'a finished desert fox save starts the gorilla');
  eq(far(11, 0), [[20, 'Jackalope', 1460, 910, 'cloudlamb', 545, 118, 1470, 1010], [60, 'Thunder Pegasus', 1805, 1810, 'butterfly', 905, 226, 2870, 1010], [100, 'Storm Unicorn', 5090, 1810, 'butterfly', 1805, 460, 5670, 2010]], 'Rainbow Cloud');
  eq([0, 1, 2].map(phase => R.titleOf({ run: 11, world: 0, phase })), ['Mom unicorn', 'Middle-aged pink unicorn', 'Great pink unicorn'], 'unicorn life');
  for (const which of ['minion', 'boss']) for (let phase = 0; phase < 3; phase++) { const a = R.enemyStats({ run: 5, world: 0, phase }, which), b = R.enemyStats({ run: 11, world: 0, phase }, which); eq([b.hp - a.hp, b.dmg - a.dmg], [b.key === 'jackalope' ? 565 : 10, 10], 'the Rainbow Cloud is Dragon Sky plus 10, with a tougher first boss'); }
  eq(R.parseSave('{"v":1,"run":10,"world":0,"phase":2,"level":100,"finished":true}')?.run, 11, 'a finished triceratops save starts the unicorn');
  const kinds = k => R.INDEX.filter(e => e.kind === k).length;
  eq([kinds('hero'), kinds('pal'), kinds('minion'), kinds('boss'), R.INDEX.every(e => e.name && e.where)], [49, 22, 53, 92, true], 'index entries');
  // The moon.
  eq(R.parseSave('{"v":1,"run":11,"world":0,"phase":2,"level":100,"finished":true}'), { v: 1, run: 12, world: 0, level: 0, phase: 0, finished: false }, 'a finished unicorn save starts the moon bear');
  eq(R.RUNS.slice(12).map((r, i) => [r.animal, r.moon, R.worldsOf({ run: 12 + i }).map(w => w.id).join()]), [['bear', true, 'crater,crystal,cheese'], ['owl', true, 'peaks'], ['turtle', true, 'stardust,ring'], ['otter', true, 'bubble,mirror'], ['cheetah', true, 'darkside,meteor'], ['whale', true, 'starsea']], 'who lives where on the moon');
  eq([0, 11, 12, 17].map(run => R.galaxyOf({ run })), [1, 2, 3, 3], 'three galaxies');
  const kin = (run, phase) => { const d = { v: 1, run, world: 0, phase, level: [0, 20, 60][phase], finished: false }; R.layEgg(d, 0); const kind = R.hunting(d) ? R.eggKind(d) : null; R.hatchEgg(d); return [kind, R.babyOf(d), R.lookOf(d)]; };
  eq([0, 1, 2].map(p => kin(13, p)), [['silver', 'silver', 'mom'], [null, null, 'silver'], ['silver', 'pink', 'silver']], 'owl eggs'); eq([0, 1, 2].map(p => kin(17, p)), [['starry', 'starry', 'mom'], [null, null, 'starry'], ['starry', 'pink', 'starry']], 'whale eggs');
  const onMoon = R.INDEX.filter(e => e.galaxy === 3); eq([onMoon.length, onMoon.length >= 80, ['hero', 'pal', 'egg', 'minion', 'boss', 'fruit'].map(k => onMoon.filter(e => e.kind === k).length)], [85, true, [15, 8, 2, 22, 33, 5]], 'at least 80 new things on the moon');
  R.RUNS.slice(12).forEach((r, i) => R.worldsOf({ run: 12 + i }).forEach((w, world) => w.phases.forEach((p, phase) => { const d = { v: 1, run: 12 + i, world, phase, level: p.bossLevel, finished: false }, m = R.enemyStats(d, 'minion'), b = R.enemyStats(d, 'boss'), hp = R.playerHp(d), hit = R.playerDamage(d); eq([m.hp < hit, b.hp > hit * 2, b.dmg < hp / 2, m.dmg < hp / 6, !!R.fruitOf(d)], [true, true, true, true, true], `fair fight in ${w.name} ${phase}`); })));
  eq([1, 2].map(g => ['hero', 'pal', 'minion', 'boss', 'fruit'].map(k => R.INDEX.filter(e => e.galaxy === g && e.kind === k).length)), [[18, 6, 18, 38, 3], [16, 8, 13, 21, 5]], 'each galaxy has its own index'); eq(R.INDEX.filter(e => e.kind === 'egg').map(e => e.name).sort(), ['Black egg', 'Purple egg', 'Rainbow egg', 'Silver egg', 'Starry egg'], 'eggs in the index');
  const seen = s => R.INDEX.filter(e => R.met(e, { v: 1, run: 0, world: 0, phase: 0, level: 0, finished: false, ...s })).map(e => e.id);
  eq(seen({}), [], 'a new save has met nobody'); eq(seen({ level: 5 }), ['hero:cat:grass', 'pal:cat', 'foe:beetle'], 'met after five levels');
  eq(seen({ run: 5, phase: 2, level: 100, finished: true }).length, 10, 'a finished dragon has met its whole world');
  eq([...R.parseIndex('["foe:bee","nope",3]')], ['foe:bee'], 'unknown index entries are dropped'); eq(R.parseIndex('{'), null, 'broken index'); eq(R.JUMP_DAMAGE, 10, 'jump damage'); eq(R.SMALL_DAMAGE, 5, 'small attack damage'); eq([R.burnDamage({ run: 0 }), R.burnDamage({ run: 0 }, true)], [50, 45], 'burning');
  eq([0, 1, 2, 3].map(run => [0, 1, 2].map(world => R.fruitOf({ run, world, phase: 0 })?.look ?? '-').join()), ['peckerberry,coralberry,-', 'peckerberry,coralberry,-', 'peckerberry,coralberry,fireberry', 'peckerberry,coralberry,-'], 'where fruits grow');
  eq([0, 1, 2, 3].map(run => [0, 1, 2].map(world => R.dropChance({ run, world, phase: 0 }))), [[.8, .7, .3], [.8, .7, .3], [.8, .7, .4], [.8, .7, .3]], 'berry chances'); eq([4, 5].map(run => R.dropChance({ run, world: 0, phase: 0 })), [.3, .3], 'plain berry chance');
  eq([4, 5].map(run => R.fruitOf({ run, world: 0, phase: 0 })), [null, null], 'no index fruit for the T-Rex and dragon'); eq([kinds('fruit'), R.INDEX.length], [13, 234], 'fruits in the index');
  eq([0, 1, 2, 3].map(run => R.WORLDS.map((w, world) => R.playerHp({ run, world, phase: 0 }))), [[160, 310, 660], [260, 560, 1260], [460, 1060, 2460], [860, 2060, 4860]], '60 more health for every hero'); eq(R.BERRY_HEAL, .5, 'berries give back half');
  eq([0, 1, 2, 3].map(run => R.enemyStats({ run, world: 0, phase: 2 }, 'boss').hp), [155, 335, 695, 1415], 'last Meadow boss health');
  const looks = []; for (const run of [0, 1, 2, 3]) R.WORLDS.forEach((w, world) => w.phases.forEach((p, phase) => { for (const which of ['minion', 'boss']) { const e = R.enemyStats({ run, world, phase }, which); eq([e.hp, e.dmg], [Math.round((p[which].hp + 50) * 2 ** run * 90 / 100) - (p[which].key === 'golem' ? 20 : 0) - 5, p[which].dmg * 2 ** run * 90 / 100], '50 more health, doubled, then 10% less, 5 less for all, and 20 less for the last Meadow boss'); looks.push(e.look); if (which === 'boss') eq(typeof e.name, 'string', 'boss name'); } }));
  eq(new Set(looks).size, 44, 'every animal meets its own enemies');
  eq(R.parseSave('{"v":1,"run":2,"world":2,"phase":1,"level":100,"finished":true}'), { v: 1, run: 3, world: 0, level: 0, phase: 0, finished: false }, 'an old finished save starts the giraffe');
  for (const run of [0, 1, 2, 3]) for (const world of [0, 1, 2]) { const d = { v: 1, run, world, level: 60, phase: 1, finished: false }; R.fainted(d); eq(d, { v: 1, run, world, level: 0, phase: 0, finished: false }, 'fainting restarts only this world'); eq(R.parseSave(JSON.stringify(d)), d, 'a restarted save loads'); }
  for (const bad of ['', 'null', '{}', '[]', '{"v":1,"run":18,"world":0,"phase":0,"level":1}', '{"v":1,"run":0,"world":9,"phase":0,"level":1}', '{"v":1,"run":0,"world":0,"phase":0,"level":99}', '{"v":1,"run":0,"world":0,"phase":2,"level":3}', '{"v":1,"run":0,"world":"__proto__","phase":0,"level":1}'])
    eq(R.parseSave(bad), null, `rejects ${bad}`);
  return { count, fails };
}
