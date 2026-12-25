'use strict';
/* Emberfall Vale — game loop.
   Walk the golden road, board the Ember Skiff to cross Crystal Lake,
   and kindle the five district beacons in quest order. Screenshot
   scenes (?shot=cover|route|map|victory) paint one deterministic
   frame of the same world; without the parameter the game runs live. */

const canvas = document.getElementById('cv');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const state = {
  x: 330, y: 950,           // hero world position (west of Sunharbor)
  skiffX: 560, skiffY: 1060, // moored Ember Skiff
  sailing: false,
  nearSkiff: false,
  flip: false,
  moving: false,
  walkPhase: 0,
  lit: 0,                    // beacons kindled so far
  shardsGot: 0,
  waypoint: null,
  mapOpen: false,
  won: false,
  msg: '',
  msgUntil: 0,
  time: 0,
};

function say(text, seconds) {
  state.msg = text;
  state.msgUntil = state.time + (seconds || 3.2);
}

function resetJourney() {
  state.x = 330; state.y = 950;
  state.skiffX = 560; state.skiffY = 1060;
  state.sailing = false;
  state.lit = 0;
  state.shardsGot = 0;
  state.waypoint = null;
  state.won = false;
  for (const sh of SHARDS) sh.taken = false;
  say('Dawn rite begins — light the Sunharbor beacon', 4);
}

const keys = new Set();
addEventListener('keydown', (ev) => {
  const k = ev.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) ev.preventDefault();
  keys.add(k);
  if (k === 'm') state.mapOpen = !state.mapOpen;
  if (k === 'r') resetJourney();
  if (k === 'e') toggleSkiff();
});
addEventListener('keyup', (ev) => keys.delete(ev.key.toLowerCase()));

canvas.addEventListener('click', (ev) => {
  const rect = canvas.getBoundingClientRect();
  const px = ((ev.clientX - rect.left) / rect.width) * VW;
  const py = ((ev.clientY - rect.top) / rect.height) * VH;
  const camX = clamp(state.x - VW / 2, 0, Math.max(0, WORLD.width - VW));
  const camY = clamp(state.y - VH / 2, 0, Math.max(0, WORLD.height - VH));
  state.waypoint = [clamp(px + camX, 30, WORLD.width - 30),
    clamp(py + camY, 30, WORLD.height - 30)];
  say('Waypoint set — ' + metresBetween(state.x, state.y,
    state.waypoint[0], state.waypoint[1]) + ' m', 2.2);
});

function toggleSkiff() {
  if (state.sailing) {
    // Step ashore beside the hull wherever she floats.
    state.sailing = false;
    state.skiffX = state.x;
    state.skiffY = state.y;
    state.x = clamp(state.x + 70, 30, WORLD.width - 30);
    say('You leave the Ember Skiff', 2.4);
  } else if (state.nearSkiff) {
    state.sailing = true;
    state.x = state.skiffX;
    state.y = state.skiffY;
    say('Aboard the Ember Skiff — sail with WASD, E to land', 3.4);
  } else {
    say('The Ember Skiff is moored at the shore — walk to her first', 2.8);
  }
}

function update(dt) {
  state.time += dt;
  let dx = 0, dy = 0;
  if (keys.has('a') || keys.has('arrowleft')) dx -= 1;
  if (keys.has('d') || keys.has('arrowright')) dx += 1;
  if (keys.has('w') || keys.has('arrowup')) dy -= 1;
  if (keys.has('s') || keys.has('arrowdown')) dy += 1;

  // Clicked waypoint: travel toward it until a key takes over.
  if (dx === 0 && dy === 0 && state.waypoint) {
    const wx = state.waypoint[0] - state.x;
    const wy = state.waypoint[1] - state.y;
    const d = Math.hypot(wx, wy);
    if (d < 26) {
      state.waypoint = null;
      say('Waypoint reached', 2);
    } else {
      dx = wx / d; dy = wy / d;
    }
  } else if (dx !== 0 || dy !== 0) {
    state.waypoint = null;
  }

  const hurry = keys.has('shift') ? 1.65 : 1;
  const speed = (state.sailing ? 430 : 235) * hurry;
  state.moving = dx !== 0 || dy !== 0;
  if (state.moving) {
    const len = Math.hypot(dx, dy) || 1;
    const nx = clamp(state.x + (dx / len) * speed * dt, 30, WORLD.width - 30);
    const ny = clamp(state.y + (dy / len) * speed * dt, 30, WORLD.height - 30);
    // Feet stay out of deep water; the skiff stays on it (lake + coast).
    const wet = onLake(nx, ny) || ny > WORLD.coastY + 90;
    if (state.sailing ? wet || onLake(nx, ny) || ny > WORLD.coastY : !onLake(nx, ny)) {
      state.x = nx; state.y = ny;
    } else if (!state.sailing) {
      state.x = nx; // slide along the shore
    }
    if (dx !== 0) state.flip = dx < 0;
    state.walkPhase += dt * (state.sailing ? 0 : 9);
    if (state.sailing) { state.skiffX = state.x; state.skiffY = state.y; }
  }
  state.nearSkiff = !state.sailing &&
    Math.hypot(state.x - state.skiffX, state.y - state.skiffY) < 150;

  // Sun shards
  for (const sh of SHARDS) {
    if (!sh.taken && Math.hypot(state.x - sh.x, state.y - sh.y) < 56) {
      sh.taken = true;
      state.shardsGot += 1;
      say('Sun shard gathered — ' + state.shardsGot + ' / ' + SHARDS.length, 2.4);
    }
  }
  // Next beacon in quest order
  if (!state.won && state.lit < DISTRICTS.length) {
    const target = DISTRICTS[state.lit];
    if (Math.hypot(state.x - target.x, state.y - target.y) < 120) {
      state.lit += 1;
      if (state.lit >= DISTRICTS.length) {
        state.won = true;
        say('All five beacons lit — dawn restored over Emberfall Vale!', 6);
      } else {
        say(target.name + ' beacon lit! Next: ' + DISTRICTS[state.lit].name, 4);
      }
    }
  }
}

function draw() {
  if (state.mapOpen) sceneMap(ctx);
  else scenePlay(ctx, state);
}

if (shot === 'cover') sceneCover(ctx);
else if (shot === 'route') sceneRoute(ctx);
else if (shot === 'map') sceneMap(ctx);
else if (shot === 'victory') sceneVictory(ctx);
else {
  say('Dawn rite begins — light the Sunharbor beacon', 4.5);
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!state.mapOpen) update(dt);
    draw();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
