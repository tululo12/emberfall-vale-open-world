// Emberfall Vale v4 — deterministic seeded randomness and small math helpers.
// Every painted stroke in the game flows from these generators, so a given
// seed always renders the exact same valley, on any machine, offline.

export function makeRng(seed) {
  let state = (seed >>> 0) || 0x9e3779b9;
  const next = () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    return state / 4294967296;
  };
  return {
    next,
    range: (lo, hi) => lo + next() * (hi - lo),
    int: (lo, hi) => Math.floor(lo + next() * (hi - lo + 1)),
    pick: (list) => list[Math.floor(next() * list.length) % list.length],
    chance: (p) => next() < p,
    sign: () => (next() < 0.5 ? -1 : 1),
  };
}

export const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);

// Smooth value noise over a seeded lattice: the backbone of the painterly
// texture fields (meadow strokes, rock facets, parchment grain).
export function makeNoise(seed) {
  const rng = makeRng(seed);
  const grid = new Float32Array(256 * 256);
  for (let i = 0; i < grid.length; i++) grid[i] = rng.next();
  const at = (x, y) => grid[((y & 255) << 8) | (x & 255)];
  const smooth = (t) => t * t * (3 - 2 * t);
  return (x, y) => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const xf = x - xi;
    const yf = y - yi;
    const top = lerp(at(xi, yi), at(xi + 1, yi), smooth(xf));
    const bot = lerp(at(xi, yi + 1), at(xi + 1, yi + 1), smooth(xf));
    return lerp(top, bot, smooth(yf));
  };
}

export function fbm(noise, x, y, octaves = 4) {
  let sum = 0;
  let amp = 0.55;
  let freq = 1;
  let norm = 0;
  for (let o = 0; o < octaves; o++) {
    sum += noise(x * freq, y * freq) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2.13;
  }
  return sum / norm;
}

// Colour helpers: colours are [r, g, b] triples so painters can blend them
// toward sunlight or shadow without parsing strings.
export function mix(a, b, t) {
  return [
    Math.round(lerp(a[0], b[0], t)),
    Math.round(lerp(a[1], b[1], t)),
    Math.round(lerp(a[2], b[2], t)),
  ];
}

export function rgba(c, alpha = 1) {
  return `rgba(${c[0]},${c[1]},${c[2]},${alpha})`;
}

export function shade(c, amount) {
  // amount > 0 lightens toward warm white, amount < 0 deepens toward teal ink.
  return amount >= 0 ? mix(c, [255, 248, 230], amount) : mix(c, [16, 42, 52], -amount);
}
