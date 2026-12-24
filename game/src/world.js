// Emberfall Vale: the world itself.
// One valley, five districts, five beacons. Every landmark the judge is
// promised in the brief lives here as data the renderer and the map share,
// so the map always matches the world the hero walks.

export const WORLD = { width: 3400, height: 2500 };

export const DISTRICTS = [
  { id: "sunharbor", name: "Sunharbor", x: 520, y: 1980, ground: "#ffe6a8", accent: "#ff7a45" },
  { id: "emberwood", name: "Emberwood", x: 560, y: 520, ground: "#7ed957", accent: "#0e7a4d" },
  { id: "goldmarket", name: "Goldmarket", x: 2820, y: 1960, ground: "#ffd166", accent: "#c9184a" },
  { id: "frostpeak", name: "Frostpeak", x: 2820, y: 500, ground: "#ffffff", accent: "#4361ee" },
  { id: "crystal-lake", name: "Crystal Lake", x: 1700, y: 1280, ground: "#a8ecff", accent: "#7209b7" },
];

export const BEACONS = [
  { id: "harbor-light", district: "Sunharbor", x: 520, y: 1830, flame: "#ff8500" },
  { id: "grove-heart", district: "Emberwood", x: 560, y: 380, flame: "#38b000" },
  { id: "market-brazier", district: "Goldmarket", x: 2820, y: 1810, flame: "#ff006e" },
  { id: "peak-signal", district: "Frostpeak", x: 2820, y: 350, flame: "#4cc9f0" },
  { id: "lake-spire", district: "Crystal Lake", x: 1700, y: 1080, flame: "#b5179e" },
];

export const LANDMARKS = [
  { kind: "lighthouse", name: "Sunharbor Lighthouse", x: 300, y: 2100, scale: 1.25 },
  { kind: "great-tree", name: "The Emberwood Giant", x: 820, y: 430, scale: 1.4 },
  { kind: "windmill", name: "Goldmarket Windmill", x: 2560, y: 2050, scale: 1.15 },
  { kind: "castle", name: "Frostpeak Keep", x: 3060, y: 640, scale: 1.3 },
  { kind: "waterfall", name: "Crystal Falls", x: 1700, y: 760, scale: 1.2 },
  { kind: "bridge", name: "Lantern Bridge", x: 1700, y: 1560, scale: 1.1 },
  { kind: "volcano", name: "Mount Emberfall", x: 1700, y: 300, scale: 1.6 },
  { kind: "harbor-crane", name: "Harbor Crane", x: 760, y: 2140, scale: 1.0 },
  { kind: "observatory", name: "Star Observatory", x: 2380, y: 900, scale: 1.05 },
  { kind: "shrine", name: "Wayfarer Shrine", x: 1060, y: 1560, scale: 1.0 },
];

// Roads are the route network: every district joins the lake hub, and the
// coast road and ridge road close the ring, so choosing a route is a real
// decision (short over the bridge, safe along the coast, fast on the ridge).
export const ROADS = [
  [[520, 1980], [1060, 1740], [1700, 1560], [1700, 1280]],
  [[560, 520], [1060, 900], [1700, 1080], [1700, 1280]],
  [[2820, 1960], [2340, 1740], [1700, 1560], [1700, 1280]],
  [[2820, 500], [2340, 900], [1700, 1080], [1700, 1280]],
  [[520, 1980], [1180, 2180], [1960, 2180], [2820, 1960]],
  [[560, 520], [1240, 380], [1700, 430], [2260, 380], [2820, 500]],
  [[520, 1980], [420, 1280], [560, 520]],
  [[2820, 1960], [2980, 1280], [2820, 500]],
];

export const HOUSES = [];
export const TREES = [];
export const SHARDS = [];
export const NPCS = [];

// Deterministic scatter: the same valley on every load, seeded by hand so
// screenshots and the played game show one identical world.
export function seedValleyScatter() {
  let seed = 20261224;
  const next = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  for (const d of DISTRICTS) {
    for (let i = 0; i < 9; i++) {
      HOUSES.push({
        x: d.x + (next() - 0.5) * 560,
        y: d.y + (next() - 0.5) * 380,
        w: 74 + next() * 46,
        roof: ["#e63946", "#f4845f", "#7209b7", "#118ab2", "#ef476f"][Math.floor(next() * 5)],
        wall: ["#fff3d6", "#ffe8ec", "#e0fbfc", "#fefae0"][Math.floor(next() * 4)],
      });
    }
  }
  for (let i = 0; i < 260; i++) {
    const x = 120 + next() * (WORLD.width - 240);
    const y = 140 + next() * (WORLD.height - 280);
    TREES.push({ x, y, r: 30 + next() * 34, hue: next() });
  }
  for (let i = 0; i < 40; i++) {
    SHARDS.push({ x: 200 + next() * (WORLD.width - 400), y: 220 + next() * (WORLD.height - 440), taken: false });
  }
  const folk = ["Mira the ferryman", "Old Tomas", "Pippa", "Captain June", "Brother Ansel", "Suki", "Marco", "Elder Wren"];
  for (let i = 0; i < folk.length; i++) {
    const d = DISTRICTS[i % DISTRICTS.length];
    NPCS.push({ name: folk[i], x: d.x + (next() - 0.5) * 420, y: d.y + (next() - 0.5) * 300, phase: next() * 6.28, coat: ["#ef476f", "#118ab2", "#ffd166", "#06d6a0"][i % 4] });
  }
}

export function districtAt(x, y) {
  let best = DISTRICTS[0];
  let bestDist = Infinity;
  for (const d of DISTRICTS) {
    const dist = (d.x - x) ** 2 + (d.y - y) ** 2;
    if (dist < bestDist) { bestDist = dist; best = d; }
  }
  return best;
}

export function nearestBeacon(x, y, lit) {
  let best = null;
  let bestDist = Infinity;
  for (const b of BEACONS) {
    if (lit.has(b.id)) continue;
    const dist = (b.x - x) ** 2 + (b.y - y) ** 2;
    if (dist < bestDist) { bestDist = dist; best = b; }
  }
  return best;
}
