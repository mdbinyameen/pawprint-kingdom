// Every balance number and all progression logic. No rendering here, so it can be tested alone.
export const ATTACK_COOLDOWN = 3;
export const HEART_EVERY = 5;
export const SMALL_COOLDOWN = 1.2;
/** Landing on an enemy. The same for every hero. */
export const JUMP_DAMAGE = 10;
/** The small attack, on every enemy it reaches. The same for every hero. */
export const SMALL_DAMAGE = 5;
/** After a game with auto mode, this many games are played by hand before it is ready again. */
export const AUTO_WAIT = 5;

// Four animals cross three places, and everything doubles each time. Then two heroes grow up in a place of their own.
// world: the cat and dog live on world 1, the elephant and giraffe on world 2, the T-Rex on world 3, and the dragon in the sky above them (4).
export const RUNS = [
  { animal: 'cat', name: 'Cat', small: 'Purr', speed: 9, world: 1 },
  { animal: 'dog', name: 'Dog', small: 'Growl', speed: 9, world: 1 },
  { animal: 'elephant', name: 'Elephant', small: 'Stomp', speed: 9, world: 2 },
  { animal: 'giraffe', name: 'Giraffe', small: 'Neck swing', speed: 7.4, world: 2 },
  { animal: 'trex', name: 'T-Rex', called: 'T-Rex', small: 'Roar', speed: 9, scale: 1, valley: 0, world: 3 },
  { animal: 'dragon', name: 'Dragon', small: 'Wing gust', speed: 9.5, scale: 2, valley: 1, world: 4 },
  // The new galaxy. Clover Moon, the two ice stars, then the Desert Planet with its Equator Line.
  { animal: 'rabbit', name: 'Rabbit', small: 'Thump', speed: 9.4, scale: 1, star: 0, world: 5 },
  { animal: 'penguin', name: 'Penguin', small: 'Wing slap', speed: 9, scale: 1, star: 1, world: 6 },
  { animal: 'fox', name: 'Desert fox', called: 'desert fox', small: 'Yip', speed: 9.4, scale: 1, star: 2, world: 7 },
  { animal: 'gorilla', name: 'Gorilla', small: 'Chest beat', speed: 9, scale: 1, star: 5, world: 10 },
  { animal: 'tricera', name: 'Triceratops', small: 'Horn poke', speed: 8.8, scale: 1, star: 3, world: 8 },
  { animal: 'unicorn', name: 'Unicorn', small: 'Hoof kick', speed: 9.5, scale: 1, star: 4, world: 9 },
  // The moon, which the Shadow King has covered in darkness. It has an index of its own.
  { animal: 'bear', name: 'Moon bear', called: 'moon bear', small: 'Paw swipe', speed: 9, scale: 1, star: 6, world: 11, moon: true },
  { animal: 'owl', name: 'Snowy owl', called: 'snowy owl', small: 'Hoot', speed: 9.4, scale: 1, star: 7, world: 12, moon: true },
  { animal: 'turtle', name: 'Space turtle', called: 'space turtle', small: 'Shell bump', speed: 8.4, scale: 1, star: 8, world: 13, moon: true },
  { animal: 'otter', name: 'Space otter', called: 'space otter', small: 'Belly slide', speed: 9.6, scale: 1, star: 11, world: 14, moon: true },
  { animal: 'cheetah', name: 'Comet cheetah', called: 'comet cheetah', small: 'Tail whip', speed: 11, scale: 1, star: 9, world: 15, moon: true },
  { animal: 'whale', name: 'Star whale', called: 'star whale', small: 'Fin slap', speed: 9.4, scale: 1, star: 10, world: 16, moon: true },
];
export const BURN = { total: 50, seconds: 2, immunity: 5 };

const phase = (bossLevel, dmg, minion, boss, bossFightDmg = dmg) => ({ bossLevel, dmg, minion, boss, bossFightDmg });

export const WORLDS = [
  {
    id: 'grass', name: 'Mossway Meadow', power: 'Vine whip', hp: 100, heart: 20,
    phases: [
      phase(20, 25, { key: 'beetle', hp: 10, dmg: 5 }, { key: 'snake', name: 'Fang Snake', hp: 50, dmg: 30 }),
      phase(70, 40, { key: 'beetle', hp: 20, dmg: 10 }, { key: 'dragonfly', name: 'Gale Dragonfly', hp: 100, dmg: 60 }, 70),
      phase(100, 70, { key: 'beetle', hp: 50, dmg: 50 }, { key: 'golem', name: 'Moss Golem', hp: 150, dmg: 80 }),
    ],
  },
  {
    id: 'water', name: 'Coral Deep', power: 'Water blast', hp: 250, heart: 50,
    phases: [
      phase(20, 60, { key: 'coral', hp: 40, dmg: 30 }, { key: 'clownfish', name: 'Clownfish Captain', hp: 70, dmg: 50 }),
      phase(50, 60, { key: 'coral', hp: 60, dmg: 35 }, { key: 'shark', name: 'Prehistoric Shark', hp: 100, dmg: 100 }),
      phase(100, 60, { key: 'coral', hp: 60, dmg: 40 }, { key: 'seaweed', name: 'Seaweed Monster', hp: 200, dmg: 100 }),
    ],
  },
  {
    id: 'fire', name: 'Ember Hollow', power: 'Fire breath', hp: 600, heart: 50,
    phases: [
      phase(50, 130, { key: 'lava', hp: 100, dmg: 50 }, { key: 'biglava', name: 'Great Lava Ball', hp: 125, dmg: 130 }),
      phase(100, 130, { key: 'lava', hp: 100, dmg: 50 }, { key: 'dragon', name: 'Ember Dragon', hp: 460, dmg: 250 }),
    ],
  },
];

// One life stage per phase: hp is the player's health at that age. The dragon has twice these numbers. A twin boss starts from the player's health.
const life = (bossLevel, title, hp, dmg, minion, boss) => ({ bossLevel, title, hp, dmg, bossFightDmg: dmg, minion, boss });
const stages = (id, name, power, titles, minions, bosses) => [{
  id, name, power, hp: 700, heart: 100, grows: true,
  phases: [
    life(20, titles[0], 700, 500, { key: minions[0], hp: 300, dmg: 60 }, { key: bosses[0][0], name: bosses[0][1], hp: 500, dmg: 500 }),
    life(60, titles[1], 1400, 500, { key: minions[1], hp: 500, dmg: 120 }, { key: bosses[1][0], name: bosses[1][1], hp: 1000, dmg: 1000 }),
    life(100, titles[2], 2800, 1000, { key: minions[2], hp: 1000, dmg: 250 }, { key: bosses[2][0], name: bosses[2][1], hp: 2800, dmg: 1000, twin: true }),
  ],
}];
export const VALLEYS = [
  stages('jungle', 'Dino Valley', 'Mega bite', ['Baby T-Rex', 'Middle-aged T-Rex', 'Tyrannosaurus Rex'], ['compy', 'raptor', 'ptero'], [['trike', 'Triceratops'], ['trikemom', 'Mother Triceratops'], ['rival', 'Rival T-Rex']]),
  stages('sky', 'Dragon Sky', 'Star fire', ['Baby dragon', 'Middle-aged dragon', 'Great dragon'], ['wisp', 'gargoyle', 'crystalbug'], [['griffin', 'Griffin'], ['hydra', 'Hydra'], ['shadow', 'Shadow Dragon']]),
];
// The new galaxy. These numbers are final: nothing is doubled or taken off. Clover Moon has the cat's meadow numbers, the ice stars
// the cat's fire numbers, the desert and the equator the elephant's water and fire numbers, each with 10 more health and 10 more damage.
const foe = (key, name, hp, dmg) => ({ key, name, hp, dmg });
/** start: the level a place begins at. bonus: levels gained for beating its last boss. */
const place = (id, name, of, power, hp, heart, phases, more) => ({ id, name, of, power, hp, heart, final: true, phases, ...more });
const age = (bossLevel, title, hp, dmg, minion, boss) => ({ ...phase(bossLevel, dmg, minion, boss), title, hp });
export const STARS = [
  [place('clover', 'Clover Moon', 'Clover Moon', 'Clover whip', 170, 20, [
    phase(20, 35, foe('caterpillar', undefined, 59, 14.5), foe('mole', 'Mole', 95, 37)),
    phase(55, 50, foe('caterpillar', undefined, 68, 19), foe('weasel', 'Weasel', 140, 64), 80),
    phase(101, 80, foe('caterpillar', undefined, 95, 55), foe('hedgehog', 'Hedgehog', 165, 82)),
  ])],
  [place('frozen', 'Frozen Star', 'the Frozen Star', 'Ice breath', 670, 50, [
    phase(32, 140, foe('snowball', undefined, 140, 55), foe('lemming', 'Lemming', 163, 127)),
  ]), place('icy', 'Icy Star', 'the Icy Star', 'Ice breath', 670, 50, [
    phase(50, 140, foe('iceseal', undefined, 140, 55), foe('frostfish', 'Frost Fish', 310, 180)),
    phase(99, 140, foe('iceseal', undefined, 140, 55), foe('icemoth', 'Ice Moth', 464, 235)),
  ], { start: 32, bonus: 2 })],
  [place('desert', 'Desert Planet', 'the Desert Planet', 'Sand blast', 1070, 200, [
    phase(20, 250, foe('gecko', undefined, 329, 118), foe('meerkat', 'Meerkat', 437, 190)),
    phase(50, 250, foe('gecko', undefined, 401, 136), foe('cactus', 'Cactus', 545, 370)),
    phase(100, 250, foe('gecko', undefined, 401, 154), foe('dustdevil', 'Dust Devil', 905, 370)),
  ]), place('equator', 'Equator Line', 'the Equator Line', 'Sand blast', 2470, 200, [
    phase(35, 530, foe('kangaroo', undefined, 545, 190), foe('camel', 'Camel Captain', 635, 478)),
    phase(70, 530, foe('kangaroo', undefined, 545, 190), foe('vulture', 'Vulture Queen', 1235, 690)),
    phase(100, 530, foe('kangaroo', undefined, 545, 190), foe('sandworm', 'Giant Sandworm', 1841, 910)),
  ])],
  // The triceratops grows up like the T-Rex and has its numbers, with 10 more health and 10 more damage for everyone. Only the dodo has more health, so one Horn charge cannot beat it.
  [place('primal', 'Fossil Planet', 'the Fossil Planet', 'Horn charge', 770, 100, [
    age(20, 'Baby triceratops', 770, 510, foe('trilobite', undefined, 275, 64), foe('dodo', 'Dodo Bird', 740, 460)),
    age(63, 'Middle-aged triceratops', 1470, 510, foe('dimetrodon', undefined, 455, 118), foe('saber', 'Saber-tooth Tiger', 905, 910)),
    age(100, 'Great triceratops', 2870, 1010, foe('woolrhino', undefined, 905, 235), foe('mammoth', 'Mammoth', 2570, 910)),
  ], { grows: true })],
  // The unicorn grows up like the dragon and has its numbers, with 10 more health and 10 more damage for everyone. Only the first boss has more health, so one Rainbow beam cannot beat it.
  [place('rainbow', 'Rainbow Cloud', 'the Rainbow Cloud', 'Rainbow beam', 1470, 200, [
    age(20, 'Mom unicorn', 1470, 1010, foe('cloudlamb', undefined, 545, 118), foe('jackalope', 'Jackalope', 1460, 910)),
    age(60, 'Middle-aged pink unicorn', 2870, 1010, foe('butterfly', undefined, 905, 226), foe('pegasus', 'Thunder Pegasus', 1805, 1810)),
    age(100, 'Great pink unicorn', 5670, 2010, foe('butterfly', undefined, 1805, 460), foe('stormunicorn', 'Storm Unicorn', 5090, 1810)),
  ], { grows: true, crowd: ['cloudlamb', 'butterfly', 'butterfly'] })],
  // The gorilla starts small again after the desert fox: its numbers lie between the penguin's and the fox's.
  [place('canopy', 'Jungle Planet', 'the Jungle Planet', 'Banana throw', 870, 75, [
    age(20, 'Mom gorilla', 870, 190, foe('treefrog', undefined, 230, 80), foe('jaguar', 'Jaguar', 420, 180)),
    age(60, 'Middle-aged gorilla', 970, 210, foe('parrot', undefined, 260, 95), foe('harpy', 'Harpy Eagle', 640, 260)),
    age(100, 'Great gorilla', 1070, 240, foe('anteater', undefined, 320, 110), foe('cobra', 'King Cobra', 900, 330)),
  ], { grows: true, crowd: ['treefrog', 'parrot', 'anteater'] })],
  // The moon. Its numbers start between the desert fox's and the triceratops', and end just above the unicorn's enemies.
  [place('crater', 'Crater Valley', 'Crater Valley', 'Moon slam', 1500, 120, [
    phase(20, 350, foe('moonmouse', undefined, 320, 110), foe('cratercrab', 'Crater Crab', 980, 310)),
    phase(60, 350, foe('starmoth', undefined, 345, 125), foe('moonworm', 'Moon Worm', 1300, 380)),
    phase(100, 350, foe('moonmouse', undefined, 345, 140), foe('eclipsewolf', 'Eclipse Wolf', 1620, 450)),
  ]), place('crystal', 'Crystal Canyon', 'Crystal Canyon', 'Moon slam', 2200, 150, [
    phase(30, 480, foe('glowbug', undefined, 440, 150), foe('gemscorpion', 'Crystal Scorpion', 1500, 520)),
    phase(65, 480, foe('gemlizard', undefined, 470, 170), foe('mirrorstag', 'Mirror Stag', 1900, 600)),
    phase(100, 480, foe('glowbug', undefined, 475, 190), foe('gemmantis', 'Diamond Mantis', 2350, 680)),
  ]), place('cheese', 'Cheese Hills', 'the Cheese Hills', 'Moon slam', 2400, 160, [
    phase(20, 520, foe('cheesemite', undefined, 480, 170), foe('cheeseboar', 'Cheese Boar', 1650, 560)),
    phase(60, 520, foe('moonant', undefined, 500, 190), foe('ratqueen', 'Rat Queen', 2050, 640)),
    phase(100, 520, foe('cheesemite', undefined, 515, 210), foe('cheesegolem', 'Cheese Golem', 2550, 720)),
  ])],
  [place('peaks', 'Silver Peaks', 'the Silver Peaks', 'Feather storm', 1800, 150, [
    age(20, 'Mom snowy owl', 1800, 400, foe('moongecko', undefined, 390, 130), foe('cometfox', 'Comet Fox', 1250, 400)),
    age(60, 'Middle-aged silver owl', 2000, 440, foe('spacesnail', undefined, 430, 155), foe('rockgiant', 'Rock Giant', 1750, 520)),
    age(100, 'Great silver owl', 2300, 500, foe('moongecko', undefined, 490, 180), foe('nightpanther', 'Night Panther', 2250, 640)),
  ], { grows: true, crowd: ['moongecko', 'spacesnail'] })],
  [place('stardust', 'Stardust Sea', 'the Stardust Sea', 'Shell spin', 2600, 160, [
    phase(20, 520, foe('dustbunny', undefined, 500, 170), foe('moontoad', 'Moon Toad', 1600, 560)),
    phase(60, 520, foe('cometfish', undefined, 510, 190), foe('ringray', 'Ring Ray', 2100, 650)),
    phase(100, 520, foe('dustbunny', undefined, 515, 210), foe('satspider', 'Satellite Spider', 2600, 760)),
  ]), place('ring', 'Ring Garden', 'the Ring Garden', 'Shell spin', 2700, 165, [
    phase(20, 540, foe('starbud', undefined, 520, 180), foe('flytrap', 'Moon Flytrap', 1700, 580)),
    phase(60, 540, foe('orbitbee', undefined, 530, 200), foe('cometcrane', 'Comet Crane', 2200, 670)),
    phase(100, 540, foe('starbud', undefined, 535, 220), foe('titanbeetle', 'Titan Beetle', 2700, 780)),
  ])],
  [place('darkside', 'Dark Side', 'the Dark Side', 'Comet dash', 2500, 170, [
    phase(20, 560, foe('shadowblob', undefined, 545, 190), foe('shadowhound', 'Shadow Hound', 1750, 600)),
    phase(60, 560, foe('nightcricket', undefined, 550, 210), foe('shadowraven', 'Shadow Raven', 2300, 700)),
    phase(100, 560, foe('shadowblob', undefined, 555, 230), foe('shadowserpent', 'Shadow Serpent', 2850, 800)),
  ]), place('meteor', 'Meteor Fields', 'the Meteor Fields', 'Comet dash', 2900, 190, [
    phase(20, 620, foe('sparksprite', undefined, 600, 210), foe('meteorbull', 'Meteor Bull', 1950, 660)),
    phase(60, 620, foe('rocketrat', undefined, 610, 230), foe('thunderroc', 'Thunder Roc', 2500, 760)),
    phase(100, 620, foe('sparksprite', undefined, 615, 250), foe('meteordragon', 'Meteor Dragon', 3100, 860)),
  ])],
  [place('starsea', 'Starlight Sky', 'the Starlight Sky', 'Star splash', 2800, 220, [
    age(20, 'Mom star whale', 2800, 600, foe('spacejelly', undefined, 590, 200), foe('meteorshark', 'Meteor Shark', 1900, 650)),
    age(60, 'Middle-aged starry whale', 3200, 660, foe('meteorbug', undefined, 650, 230), foe('spacesquid', 'Space Squid', 2700, 800)),
    age(100, 'Great starry whale', 3800, 760, foe('spacejelly', undefined, 750, 260), foe('shadowking', 'Shadow King', 5200, 950)),
  ], { grows: true, crowd: ['spacejelly', 'meteorbug'] })],
  [place('bubble', 'Bubble Bay', 'Bubble Bay', 'Bubble cannon', 2400, 165, [
    phase(20, 540, foe('bubblefish', undefined, 520, 180), foe('walrus', 'Walrus Captain', 1650, 570)),
    phase(60, 540, foe('moonshrimp', undefined, 530, 200), foe('starlobster', 'Starlight Lobster', 2150, 660)),
    phase(100, 540, foe('bubblefish', undefined, 535, 220), foe('octoking', 'Octopus King', 2650, 760)),
  ]), place('mirror', 'Mirror Lake', 'the Mirror Lake', 'Bubble cannon', 2600, 170, [
    phase(20, 555, foe('glassfrog', undefined, 540, 185), foe('giantswan', 'Giant Swan', 1750, 590)),
    phase(60, 555, foe('moonduck', undefined, 545, 205), foe('thundereel', 'Thunder Eel', 2250, 690)),
    phase(100, 555, foe('glassfrog', undefined, 550, 225), foe('lakemonster', 'Lake Monster', 2800, 790)),
  ])],
];
// Two families. You start as the mom and look for an egg. Its baby rides on her head, and grows up when she leaves. Later it finds an egg too.
/** Which eggs can lie there in each phase. The second one is the rare one. */
export const EGGS = { unicorn: { 0: ['rainbow'], 2: ['purple'] }, gorilla: { 0: ['black', 'rainbow'], 2: ['black', 'rainbow'] }, owl: { 0: ['silver'], 2: ['silver'] }, whale: { 0: ['starry'], 2: ['starry'] } };
/** Which baby hatches in each phase. The first one is who you play after that. The gorilla's baby has the colour of its egg. */
export const BABIES = { unicorn: { 0: 'pink', 2: 'purple' }, owl: { 0: 'silver', 2: 'pink' }, whale: { 0: 'starry', 2: 'pink' } };
/** How often the gorilla's egg is a rainbow one. */
export const RAINBOW_CHANCE = .2;
/** A rainbow gorilla has this many times the health and damage. */
export const RAINBOW_TIMES = 2;
/** Seconds between a baby's shots: two shots with enemies around, one when they are far away. */
export const BABY_SHOTS = { 0: { near: 3, far: 4 }, 2: { near: 2, far: 3 } };
export const eggsOf = s => (s.finished ? null : EGGS[RUNS[s.run].animal]?.[s.phase] ?? null);
// egg: 1 or 2 is the baby from that egg. The same number below zero means the egg still has to be found.
export const hunting = s => !!eggsOf(s) && !(s.egg > 0);
export const eggKind = s => EGGS[RUNS[s.run].animal]?.[s.phase]?.[Math.abs(s.egg ?? 1) - 1];
/** Chooses the egg that is hidden. roll: a random number from 0 to 1. */
export function layEgg(s, roll) { if (hunting(s) && !s.egg) s.egg = eggsOf(s).length > 1 && roll < RAINBOW_CHANCE ? -2 : -1; }
export function hatchEgg(s) { if (hunting(s)) s.egg = Math.abs(s.egg ?? 1); }
/** The baby on the hero's head, or null. */
export const babyOf = s => (s.egg > 0 ? BABIES[RUNS[s.run].animal]?.[s.phase] ?? eggKind(s) : null);
/** Which member of the family you play. */
export const lookOf = s => (!s.phase ? 'mom' : BABIES[RUNS[s.run].animal]?.[0] ?? (s.lucky ? 'rainbow' : 'black'));
/** True in the new galaxy and on the moon. */
export const farAway = s => RUNS[s.run].star != null;
/** 1: the old galaxy, 2: the new galaxy, 3: the moon. */
export const galaxyOf = s => (RUNS[s.run].moon ? 3 : farAway(s) ? 2 : 1);
/** World 2 has its own places. The numbers are the same as on world 1. */
const SECOND = ['Golden Savanna', 'Pearl Reef', 'Crimson Crater'].map((name, i) => ({ ...WORLDS[i], name }));
export const planetOf = s => RUNS[s.run].world;
/** True when beating this animal means leaving for another world. */
export const leavesWorld = run => run < RUNS.length - 1 && RUNS[run].world !== RUNS[run + 1].world;
export const worldsOf = s => STARS[RUNS[s.run].star] ?? VALLEYS[RUNS[s.run].valley] ?? (planetOf(s) === 2 ? SECOND : WORLDS);
export const titleOf = s => (s.lucky ? phaseOf(s).title?.replace('gorilla', 'rainbow gorilla') : phaseOf(s).title) ?? `${runOf(s).name} of ${worldOf(s).of ?? worldOf(s).id}`;

// Every enemy of the first four animals has this much health on top of the table, before each run doubles it.
export const EXTRA_HP = 50;
/** Every enemy and boss has this percentage of the health and damage worked out above. */
export const ENEMY_PERCENT = 90;
const eased = n => n * ENEMY_PERCENT / 100;
/** Every enemy and boss has this much less health in the end. It is not doubled. */
export const ENEMY_LESS_HP = 5;
/** The last boss of the grass places has this much less health in the end, whoever is playing. */
export const MEADOW_BOSS_LESS = 20;
/** Every hero has this much more health than the tables say. It is not doubled. */
export const HERO_EXTRA_HP = 60;
/** A twin boss was matched to the player when that number was 50, and stays there. */
const TWIN_EXTRA_HP = 50;
/** The part of full health that any berry gives back. */
export const BERRY_HEAL = .5;
// Who plays each part for the cat, dog, elephant and giraffe. A part keeps its health and damage.
export const CAST = {
  beetle: [['beetle'], ['ladybug'], ['bee'], ['grasshopper']],
  snake: [['snake', 'Fang Snake'], ['boar', 'Thorn Boar'], ['wolf', 'Bramble Wolf'], ['bear', 'Mossback Bear']],
  dragonfly: [['dragonfly', 'Gale Dragonfly'], ['hawk', 'Storm Hawk'], ['bat', 'Night Bat'], ['owl', 'Thunder Owl']],
  golem: [['golem', 'Moss Golem'], ['ram', 'Boulder Ram'], ['rhino', 'Granite Rhino'], ['tortoise', 'Mountain Tortoise']],
  coral: [['coral'], ['crab'], ['jelly'], ['starfish']],
  clownfish: [['clownfish', 'Clownfish Captain'], ['puffer', 'Pufferfish Chief'], ['swordfish', 'Swordfish Duke'], ['angler', 'Anglerfish Baron']],
  shark: [['shark', 'Prehistoric Shark'], ['croc', 'Ancient Crocodile'], ['orca', 'Orca King'], ['serpent', 'Sea Serpent']],
  seaweed: [['seaweed', 'Seaweed Monster'], ['kraken', 'Deep Kraken'], ['kingcrab', 'King Crab'], ['jellyqueen', 'Jellyfish Queen']],
  lava: [['lava'], ['salamander'], ['scorpion'], ['fireant']],
  biglava: [['biglava', 'Great Lava Ball'], ['armadillo', 'Magma Armadillo'], ['magmacrab', 'Cinder Crab'], ['snail', 'Lava Snail']],
  dragon: [['dragon', 'Ember Dragon'], ['lion', 'Inferno Lion'], ['phoenix', 'Blaze Phoenix'], ['dino', 'Volcano Dinosaur']],
};

export const newSave = () => ({ v: 1, run: 0, world: 0, level: 0, phase: 0, finished: false });

export const runOf = s => RUNS[s.run];
export const scale = s => runOf(s).scale ?? 2 ** s.run;
const luck = s => (s.lucky ? RAINBOW_TIMES : 1);
export const playerHp = s => (phaseOf(s).hp ?? worldOf(s).hp) * scale(s) * luck(s) + (worldOf(s).final ? 0 : HERO_EXTRA_HP);
export const heartDamage = s => worldOf(s).heart * scale(s) * (babyOf(s) === 'rainbow' ? RAINBOW_TIMES : 1);
/** Enemies burn a little less than lava on the ground does. */
export const burnDamage = (s, byEnemy) => (byEnemy ? eased(BURN.total) : BURN.total) * scale(s);
/** which: 'minion' | 'boss' */
export const enemyStats = (s, which) => { const e = phaseOf(s)[which]; if (worldOf(s).final) return { ...e, look: e.key }; const [look, name] = CAST[e.key]?.[s.run] ?? [e.key, e.name]; return { ...e, look, name, hp: Math.round(eased(e.twin ? playerHp(s) - HERO_EXTRA_HP + TWIN_EXTRA_HP : (e.hp + (CAST[e.key] ? EXTRA_HP : 0)) * scale(s))) - (e.key === 'golem' ? MEADOW_BOSS_LESS : 0) - ENEMY_LESS_HP, dmg: eased(e.dmg * scale(s)) }; };

export const worldOf = s => worldsOf(s)[s.world];
export const phaseOf = s => worldOf(s).phases[s.phase];
export const bossDue = s => !s.finished && s.level >= phaseOf(s).bossLevel;
export const playerDamage = s => (bossDue(s) ? phaseOf(s).bossFightDmg : phaseOf(s).dmg) * scale(s) * luck(s);

/** The Icy Star carries on at the level where the Frozen Star ended. */
export const startOf = s => worldOf(s).start ?? 0;
/** The level shown right after the last boss of a place. */
export const levelAfter = s => s.level + (worldOf(s).bonus ?? 0);
/** One defeated animal is one level, up to the next boss. Returns 'level' or 'boss'. */
export function minionDefeated(s) {
  if (s.finished || bossDue(s) || hunting(s)) return 'none';
  s.level++;
  return bossDue(s) ? 'boss' : 'level';
}

/** Returns 'phase' (stronger enemies), 'grow' (next life stage), 'world' (next form), 'run' (next animal) or 'finish'. */
export function bossDefeated(s) {
  if (!bossDue(s)) return 'none';
  if (s.phase < worldOf(s).phases.length - 1) { if (!s.phase && babyOf(s) === 'rainbow') s.lucky = true; delete s.egg; s.phase++; return worldOf(s).grows ? 'grow' : 'phase'; }
  if (s.world < worldsOf(s).length - 1) { s.world++; s.phase = 0; s.level = startOf(s); return 'world'; }
  if (s.run < RUNS.length - 1) { delete s.egg; delete s.lucky; s.run++; s.world = 0; s.phase = 0; s.level = 0; return 'run'; }
  s.finished = true;
  return 'finish';
}

/** Losing all health restarts the current world at its first level. The animal and the world stay. */
export function fainted(s) { delete s.egg; delete s.lucky; s.phase = 0; s.level = startOf(s); }

// ---- The index: everyone there is to find
const SMALL = { beetle: 'Dung Beetle', ladybug: 'Ladybug', bee: 'Bumblebee', grasshopper: 'Grasshopper', coral: 'Coral', crab: 'Crab', jelly: 'Jellyfish', starfish: 'Starfish', lava: 'Lava Ball', salamander: 'Salamander', scorpion: 'Scorpion', fireant: 'Fire Ant', compy: 'Compy', raptor: 'Raptor', ptero: 'Pterosaur', wisp: 'Wisp', gargoyle: 'Gargoyle', crystalbug: 'Crystal Bug', caterpillar: 'Caterpillar', snowball: 'Ice Snowball', iceseal: 'Ice Seal', gecko: 'Gecko', kangaroo: 'Kangaroo', trilobite: 'Trilobite', dimetrodon: 'Dimetrodon', woolrhino: 'Woolly Rhino', cloudlamb: 'Cloud Lamb', butterfly: 'Glow Butterfly', treefrog: 'Tree Frog', parrot: 'Parrot', anteater: 'Anteater', moonmouse: 'Moon Mouse', starmoth: 'Star Moth', glowbug: 'Glow Bug', gemlizard: 'Gem Lizard', moongecko: 'Moon Gecko', spacesnail: 'Space Snail', dustbunny: 'Dust Bunny', cometfish: 'Comet Fish', shadowblob: 'Shadow Blob', nightcricket: 'Night Cricket', spacejelly: 'Space Jellyfish', meteorbug: 'Meteor Bug', cheesemite: 'Cheese Mite', moonant: 'Moon Ant', starbud: 'Star Bud', orbitbee: 'Orbit Bee', bubblefish: 'Bubble Fish', moonshrimp: 'Moon Shrimp', glassfrog: 'Glass Frog', moonduck: 'Moon Duck', sparksprite: 'Spark Sprite', rocketrat: 'Rocket Rat' };
export const heroId = s => (worldOf(s).grows ? `hero:${runOf(s).animal}:${s.phase}${s.lucky ? ':rainbow' : ''}` : `hero:${runOf(s).animal}:${worldOf(s).id}`);
export const palId = s => { const { animal } = runOf(s), baby = babyOf(s); return !EGGS[animal] ? `pal:${animal}` : !baby ? null : ['pink', 'black'].includes(baby) ? `pal:${animal}` : `pal:${animal}:${baby}`; };
export const eggId = kind => `egg:${kind}`;
export const foeId = look => `foe:${look}`;
export const INDEX = [];
RUNS.forEach((r, run) => worldsOf({ run }).forEach((w, world) => w.phases.forEach((p, phase) => {
  const s = { run, world, phase }, put = e => { if (!INDEX.some(o => o.id === e.id)) INDEX.push({ ...s, galaxy: galaxyOf(s), form: w.id, where: `${r.name}, ${w.name}`, ...e }); };
  const eggs = EGGS[r.animal];
  if (eggs) {
    for (const o of r.animal === 'gorilla' && phase ? [s, { ...s, lucky: true }] : [s]) put({ id: heroId(o), kind: 'hero', skin: lookOf(o), rare: !!o.lucky, name: titleOf(o), where: w.name });
    (eggs[phase] ?? []).forEach((kind, i) => { const o = { ...s, egg: i + 1 }, baby = babyOf(o); put({ id: palId(o), kind: 'pal', skin: baby, rare: i > 0, name: `Baby ${baby === 'black' ? '' : `${baby} `}${r.animal}`, where: w.name }); put({ id: eggId(kind), kind: 'egg', skin: kind, name: `${kind[0].toUpperCase()}${kind.slice(1)} egg`, where: kind === 'rainbow' ? 'Unicorns, and some gorillas' : w.name }); });
  } else put({ id: heroId(s), kind: 'hero', name: titleOf(s), where: w.name });
  if (!eggs) put({ id: palId(s), kind: 'pal', name: `Pink ${r.called ?? r.name.toLowerCase()}`, where: `The ${r.called ?? r.name.toLowerCase()}'s friend` });
  for (const kind of ['minion', 'boss']) { const { look, name } = enemyStats(s, kind); put({ id: foeId(look), kind, look, name: name ?? SMALL[look] }); }
})));
// Fruits join the index when they are picked up. chance: how often a small enemy drops one. Other places drop a plain berry.
// gift: 'boss' comes bouncing from the last boss only, 'start' lies next to you when you arrive.
export const FRUITS = [
  { look: 'clover', name: 'Clover', world: 'clover', chance: .8, where: 'Clover Moon' },
  { look: 'peckerberry', name: 'Meadowberry', world: 'grass', chance: .8, where: 'Grass worlds' },
  { look: 'coralberry', name: 'Coralberry', world: 'water', chance: .7, where: 'Water worlds' },
  { look: 'fireberry', name: 'Fireberry', world: 'fire', chance: .4, only: 'elephant', where: 'The elephant\'s fire world' },
  { look: 'frozenfruit', name: 'Frozen fruit', world: 'frozen', chance: .4, where: 'Frozen Star' },
  { look: 'icyfruit', name: 'Icy fruit', world: 'icy', chance: .4, where: 'Icy Star' },
  { look: 'desertfruit', name: 'Desert fruit', world: 'desert', gift: 'boss', where: 'The last boss of the Desert Planet' },
  { look: 'equatorfruit', name: 'Equator fruit', world: 'equator', gift: 'start', where: 'Equator Line' },
  { look: 'moonberry', name: 'Moonberry', world: 'crater', also: ['crystal'], chance: .5, where: 'Crater Valley and Crystal Canyon' },
  { look: 'cheesefruit', name: 'Cheese fruit', world: 'cheese', chance: .5, where: 'Cheese Hills' },
  { look: 'starfruit', name: 'Starfruit', world: 'peaks', also: ['stardust', 'ring', 'starsea'], chance: .4, where: 'Silver Peaks, Stardust Sea, Ring Garden and Starlight Sky' },
  { look: 'bubbleberry', name: 'Bubbleberry', world: 'bubble', also: ['mirror'], chance: .5, where: 'Bubble Bay and Mirror Lake' },
  { look: 'cometberry', name: 'Cometberry', world: 'darkside', also: ['meteor'], chance: .5, where: 'Dark Side and Meteor Fields' },
];
/** Seconds of extra high jumps after a starfruit. */
export const STAR_JUMP = 12;
export const fruitOf = s => FRUITS.find(f => (f.world === worldOf(s).id || f.also?.includes(worldOf(s).id)) && (!f.only || f.only === runOf(s).animal)) ?? null;
/** What enemies drop here. The desert keeps its fruit for the end. */
export const dropOf = s => (fruitOf(s)?.gift === 'boss' ? null : fruitOf(s));
/** Bosses always drop one. */
export const dropChance = s => fruitOf(s)?.chance ?? .3;
export const fruitId = look => `fruit:${look}`;
for (const f of FRUITS) INDEX.push({ id: fruitId(f.look), galaxy: galaxyOf({ run: RUNS.findIndex((r, run) => worldsOf({ run }).some(w => w.id === f.world)) }), kind: 'fruit', look: f.look, name: f.name, where: f.where });
/** Whether a save has already met an entry. Fills the index for someone who played before it existed. */
export function met(e, s) {
  const started = s.world + s.level + s.phase > 0 || s.finished === true; if (e.kind === 'fruit' || e.kind === 'egg' || e.rare || e.run !== s.run || !started) return false; if (s.finished || e.kind === 'pal' || e.world < s.world) return true; if (e.world > s.world) return false;
  if (e.kind === 'hero') return e.phase <= s.phase; if (e.phase !== s.phase) return e.phase < s.phase;
  return e.kind === 'boss' ? bossDue(s) : s.level > (s.phase ? worldOf(s).phases[s.phase - 1].bossLevel : startOf(s));
}
export function parseIndex(text) { try { const a = JSON.parse(text); return Array.isArray(a) ? new Set(INDEX.map(e => e.id).filter(id => a.includes(id))) : null; } catch { return null; } }

/** Saves come from device storage, so never trust their shape. */
export function parseSave(text) {
  try {
    const s = JSON.parse(text);
    if (!s || s.v !== 1) return null;
    const int = (n, lo, hi) => Number.isInteger(n) && n >= lo && n <= hi;
    if (!int(s.run, 0, RUNS.length - 1)) return null;
    if (!int(s.world, 0, worldsOf(s).length - 1)) return null;
    const phases = worldOf(s).phases;
    if (!int(s.phase, 0, phases.length - 1)) return null;
    const floor = s.phase ? phases[s.phase - 1].bossLevel : startOf(s);
    if (!int(s.level, floor, phases[s.phase].bossLevel)) return null;
    // A save that finished an earlier version carries on with the animal added since.
    if (s.finished === true && s.run < RUNS.length - 1) return { ...newSave(), run: s.run + 1 };
    const out = { v: 1, run: s.run, world: s.world, level: s.level, phase: s.phase, finished: s.finished === true }, eggs = EGGS[RUNS[s.run].animal]?.[s.phase];
    if (s.lucky === true && RUNS[s.run].animal === 'gorilla' && s.phase) out.lucky = true;
    if (eggs && s.egg !== 0 && int(s.egg, -eggs.length, eggs.length)) out.egg = s.egg;
    return out;
  } catch { return null; }
}
/** The gorilla came in after the desert fox. Everyone from there on has moved up one place in older saves. */
export const GORILLA = RUNS.findIndex(r => r.animal === 'gorilla');
export const movedUp = n => (n >= GORILLA ? n + 1 : n);
/** For a short while the gorilla stood before the desert fox. Saves from then swap the two. */
export const swapped = n => (n === GORILLA ? n - 1 : n === GORILLA - 1 ? n + 1 : n);
const moving = to => text => { try { const s = JSON.parse(text); return s && Number.isInteger(s.run) ? JSON.stringify({ ...s, run: to(s.run) }) : text; } catch { return text; } };
export const moveSave = moving(movedUp), swapSave = moving(swapped);
