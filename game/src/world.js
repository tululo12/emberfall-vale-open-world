'use strict';
/* Emberfall Vale — world data.
   One seeded valley shared by the painter, the map and the playable game,
   so every screenshot shows the same real place the player crosses. */

// Deterministic PRNG (mulberry32): the vale is identical on every load,
// which is what makes the screenshot scenes reproducible.
function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const WORLD = {
  name: 'Emberfall Vale',
  seed: 20261224,
  // Playable field in world units; the map and the game share it.
  width: 2400,
  height: 1500,
  lake: { x: 1560, y: 900, rx: 520, ry: 300 },
  coastY: 1180,
};

// The five districts, in quest order. x/y are world coordinates; the
// beacon of each district is kindled in this sequence.
const DISTRICTS = [
  { id: 'sunharbor', name: 'Sunharbor', x: 420, y: 1080, hue: '#e8a13c',
    blurb: 'Fishing town on the golden shore', houses: 26 },
  { id: 'emberwood', name: 'Emberwood', x: 700, y: 640, hue: '#c85a2e',
    blurb: 'Autumn forest and the old watchtower', houses: 14 },
  { id: 'goldmarket', name: 'Goldmarket', x: 1180, y: 520, hue: '#d9b23a',
    blurb: 'Trade crossroads under the castle cliff', houses: 32 },
  { id: 'frostpeak', name: 'Frostpeak', x: 1760, y: 330, hue: '#7fb6d9',
    blurb: 'Snow village below the high pass', houses: 12 },
  { id: 'crystallake', name: 'Crystal Lake', x: 1560, y: 880, hue: '#2ec4b6',
    blurb: 'Beacon isle in the turquoise lake', houses: 6 },
];

// The golden road: a chain of waypoints the painter strokes as one
// winding ribbon and the quest route follows from district to district.
const ROAD = [
  [300, 1240], [420, 1080], [520, 900], [640, 760], [700, 640],
  [880, 560], [1040, 590], [1180, 520], [1360, 450], [1560, 400],
  [1760, 330], [1660, 560], [1560, 760], [1560, 880],
];

// River from the Frostpeak falls, through Goldmarket, into Crystal Lake,
// then out to the sea past Sunharbor.
const RIVER = [
  [1880, 180], [1760, 330], [1500, 470], [1280, 560], [1180, 640],
  [1330, 760], [1480, 830], [1560, 900], [1240, 1080], [900, 1160],
  [560, 1200], [300, 1300],
];

// Sun shards scattered along the road and the lakeshore: 18 to gather.
const SHARDS = (() => {
  const rnd = mulberry32(WORLD.seed ^ 0x5eed);
  const out = [];
  for (let i = 0; i < 18; i++) {
    const seg = Math.floor(rnd() * (ROAD.length - 1));
    const t = rnd();
    const x = ROAD[seg][0] + (ROAD[seg + 1][0] - ROAD[seg][0]) * t + (rnd() - 0.5) * 190;
    const y = ROAD[seg][1] + (ROAD[seg + 1][1] - ROAD[seg][1]) * t + (rnd() - 0.5) * 150;
    out.push({ x: Math.round(x), y: Math.round(y), taken: false });
  }
  return out;
})();

// Forest stands: seeded clusters the painter expands into individual
// trees with per-tree size, tint and shape variation.
const FORESTS = (() => {
  const rnd = mulberry32(WORLD.seed ^ 0xf012);
  const stands = [
    { x: 620, y: 700, r: 300, kind: 'autumn', n: 90 },
    { x: 980, y: 820, r: 260, kind: 'pine', n: 80 },
    { x: 420, y: 420, r: 280, kind: 'pine', n: 85 },
    { x: 2050, y: 620, r: 240, kind: 'pine', n: 70 },
    { x: 900, y: 1180, r: 220, kind: 'round', n: 55 },
    { x: 1300, y: 240, r: 260, kind: 'pine', n: 75 },
  ];
  const trees = [];
  for (const s of stands) {
    for (let i = 0; i < s.n; i++) {
      const ang = rnd() * Math.PI * 2;
      const rad = Math.sqrt(rnd()) * s.r;
      trees.push({
        x: s.x + Math.cos(ang) * rad,
        y: s.y + Math.sin(ang) * rad * 0.72,
        s: 0.7 + rnd() * 0.9,
        kind: s.kind,
        tint: rnd(),
        lean: (rnd() - 0.5) * 0.16,
      });
    }
  }
  trees.sort((a, b) => a.y - b.y);
  return trees;
})();

// Quest script: one line per beacon, shown in the HUD tracker.
const QUESTS = [
  'Light the Sunharbor beacon — dawn starts at the shore',
  'Light the Emberwood beacon — follow the golden road north',
  'Light the Goldmarket beacon — beneath the castle cliff',
  'Light the Frostpeak beacon — climb to the snow village',
  'Light the Crystal Lake beacon — sail the Ember Skiff to the isle',
];

const CONTROLS_LINE =
  'WASD / arrows walk   ·   E board / leave Ember Skiff   ·   Click waypoint   ·   M map   ·   Shift hurry   ·   R restart';

// Is a world point on the lake (where the skiff sails and feet get wet)?
function onLake(x, y) {
  const dx = (x - WORLD.lake.x) / WORLD.lake.rx;
  const dy = (y - WORLD.lake.y) / WORLD.lake.ry;
  return dx * dx + dy * dy < 1;
}

// Distance in "metres" for the quest tracker (world unit ≈ 0.42 m here,
// tuned so cross-valley treks read as a few hundred metres).
function metresBetween(ax, ay, bx, by) {
  return Math.round(Math.hypot(bx - ax, by - ay) * 0.42);
}
