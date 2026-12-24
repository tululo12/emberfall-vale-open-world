// Emberfall Vale v2 — world data: five districts, five beacons, one valley
// seen from behind the hero. Everything the vista, the route and the
// isometric map draw comes from these tables, so the map never lies.
window.EV = window.EV || {};

EV.W = 1280;
EV.H = 720;
EV.HORIZON = 408; // where sky hands over to land in the vista shots

// Districts run west to east. `hue` paints the diorama map patch and the
// banner colour in the HUD; `beacon` is the tower the quest lights.
EV.DISTRICTS = [
  { id: "sunharbor", name: "Sunharbor", hue: "#ffb347", deep: "#c96a1e",
    beacon: "Sunharbor Beacon", landmark: "Harbor Lighthouse",
    task: "Light the Sunharbor beacon" },
  { id: "emberwood", name: "Emberwood", hue: "#58c472", deep: "#1e7a3c",
    beacon: "Emberwood Beacon", landmark: "The Emberwood Giant",
    task: "Light the Emberwood beacon" },
  { id: "goldmarket", name: "Goldmarket", hue: "#ffd94d", deep: "#b8860b",
    beacon: "Goldmarket Beacon", landmark: "Goldmarket Windmill",
    task: "Light the Goldmarket beacon" },
  { id: "frostpeak", name: "Frostpeak", hue: "#a8dcff", deep: "#3a7ca5",
    beacon: "Frostpeak Beacon", landmark: "Frostpeak Keep",
    task: "Light the Frostpeak beacon" },
  { id: "crystal", name: "Crystal Lake", hue: "#4fe3d0", deep: "#0e7d74",
    beacon: "Crystal Lake Beacon", landmark: "Crystal Falls",
    task: "Light the Crystal Lake beacon" },
];

// Landmarks placed in vista depth: x is screen-space at camera 0,
// `depth` 0 = horizon, 1 = foreground. The map reuses the same order.
EV.LANDMARKS = [
  { kind: "lighthouse", name: "Harbor Lighthouse", x: 118, depth: 0.30 },
  { kind: "gianttree", name: "Emberwood Giant", x: 300, depth: 0.42 },
  { kind: "windmill", name: "Goldmarket Windmill", x: 905, depth: 0.38 },
  { kind: "keep", name: "Frostpeak Keep", x: 1085, depth: 0.24 },
  { kind: "falls", name: "Crystal Falls", x: 660, depth: 0.34 },
  { kind: "bridge", name: "Lantern Bridge", x: 520, depth: 0.55 },
  { kind: "volcano", name: "Mount Emberfall", x: 470, depth: 0.10 },
  { kind: "observatory", name: "Star Observatory", x: 770, depth: 0.20 },
];

// Sun shards scattered along the golden route; collecting them is the
// optional thread beside the beacon quest.
EV.SHARDS = [];
(function seedShards() {
  let s = 20261224;
  const rnd = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (let i = 0; i < 40; i++) {
    EV.SHARDS.push({ t: i / 40 + rnd() * 0.012, side: (rnd() - 0.5) * 2, got: false });
  }
})();

// Valley folk who wave from the roadside and name the next landmark.
EV.FOLK = [
  { name: "Mira the Ferryman", line: "The skiff crosses faster than boots." },
  { name: "Old Bram", line: "Follow the gold route to the beacon." },
  { name: "Sister Wren", line: "Five beacons, one valley, no shortcuts." },
  { name: "Tomas of Goldmarket", line: "Shards sing near the water." },
];

EV.newState = function newState() {
  return {
    mode: "cover",          // cover | play | route | map | victory
    cam: 0,                 // world scroll, px; parallax reads this
    heroX: 430,             // screen-space anchor of the hero
    heroLift: 0,            // bob while walking / sailing
    aboard: false,          // true once the hero boards the Ember Skiff
    beacons: 1,             // beacons already lit (quest progress)
    shards: 0,
    waypoint: null,         // {x} clicked destination, hero walks to it
    time: 0,                // seconds, drives water, beams, birds
    won: false,
    message: "",
    messageUntil: 0,
  };
};

// The quest line the HUD always shows: current task, never hidden.
// The count is beacons already lit, matching the HUD pips one-for-one:
// cover reads "2 of 5 lit" with two pips gold, the route "4 of 5 lit"
// with four, so text and dots can never disagree.
EV.questText = function questText(st) {
  if (st.won) return "All five beacons lit — valley saved!";
  const d = EV.DISTRICTS[Math.min(st.beacons, 4)];
  return d.task + "  ·  " + st.beacons + " of 5 lit";
};

// Deterministic painter's RNG so every screenshot renders identically.
EV.rng = function rng(seed) {
  let s = seed >>> 0;
  return function next() {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
};
