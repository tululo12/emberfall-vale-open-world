// Emberfall Vale v4 — the playable open world behind the screenshots.
// One continuous painterly valley, 2560x1440, crossed on foot and by skiff:
// five beacons to light in order, sun shards to gather, townsfolk to meet,
// a waypoint you can drop anywhere, and the full chart on M.

import { makeRng, clamp, lerp, mix, rgba, shade, dist } from './rng.js';
import {
  W, H, brush, strokeField, blobPath, conifer, broadleaf, forest, lake,
  town, beaconTower, heroBack, fox, skiff, roundPanel, text, label,
  questHud, minimap, bottomBar, grade,
} from './paint.js';
import { drawScene } from './scenes.js';

export const WORLD_W = 2560;
export const WORLD_H = 1440;

export const BEACONS = [
  { name: 'Whisperwood Beacon', district: 'Whisperwood', x: 360, y: 1000 },
  { name: 'Emberfall Beacon', district: 'Emberfall Town', x: 920, y: 860 },
  { name: 'Sunspire Beacon', district: 'Sunspire Peaks', x: 1040, y: 330 },
  { name: 'Mirror Lake Beacon', district: 'Mirror Lake', x: 1930, y: 500 },
  { name: 'Gull Beacon', district: 'Beacon Coast', x: 2310, y: 960 },
];

const LAKE = { x: 1760, y: 720, rx: 430, ry: 250 };

export function inWater(x, y) {
  const dx = (x - LAKE.x) / LAKE.rx;
  const dy = (y - LAKE.y) / LAKE.ry;
  if (dx * dx + dy * dy < 1) return true;
  const coast = 2330 + Math.sin(y / 190) * 70;
  return x > coast;
}

function paintWorld(seed) {
  const rng = makeRng(seed * 99991 + 7);
  const canvas = document.createElement('canvas');
  canvas.width = WORLD_W;
  canvas.height = WORLD_H;
  const ctx = canvas.getContext('2d');

  const g = ctx.createLinearGradient(0, 0, WORLD_W, WORLD_H);
  g.addColorStop(0, rgba([186, 218, 140]));
  g.addColorStop(0.5, rgba([168, 210, 124]));
  g.addColorStop(1, rgba([224, 208, 136]));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  strokeField(ctx, rng, { x: 0, y: 0, w: WORLD_W, h: WORLD_H }, 15000, (x, y, r) => {
    const forestT = clamp(1 - Math.hypot(x - 420, y - 1050) / 620, 0, 1);
    const northT = clamp(1 - y / 520, 0, 1);
    let base = mix([184, 216, 138], [102, 162, 94], forestT * 0.85);
    base = mix(base, [150, 178, 150], northT * 0.45);
    return shade(base, r.range(-0.08, 0.13));
  }, { lenLo: 14, lenHi: 44, widLo: 4, widHi: 9, angle: -0.14, spread: 0.4, alphaLo: 0.18, alphaHi: 0.46 });
  for (let i = 0; i < 90; i++) {
    brush(ctx, rng.range(0, WORLD_W), rng.range(0, WORLD_H), rng.range(120, 340),
      rng.range(24, 64), rng.range(-0.16, 0.16), [240, 214, 118], rng.range(0.08, 0.2));
  }

  // Northern range: faceted peaks with snow, painted peak by peak.
  for (let i = 0; i < 15; i++) {
    const px = 120 + i * 168 + rng.range(-30, 30);
    const py = rng.range(240, 330);
    const ps = rng.range(190, 300);
    ctx.beginPath();
    ctx.moveTo(px - ps * 0.66, py);
    ctx.lineTo(px, py - ps);
    ctx.lineTo(px + ps * 0.66, py);
    ctx.closePath();
    ctx.fillStyle = rgba([104, 136, 156]);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(px, py - ps);
    ctx.lineTo(px + ps * 0.66, py);
    ctx.lineTo(px + ps * 0.1, py);
    ctx.closePath();
    ctx.fillStyle = rgba([148, 176, 190]);
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(px - ps * 0.66, py);
    ctx.lineTo(px, py - ps);
    ctx.lineTo(px + ps * 0.66, py);
    ctx.closePath();
    ctx.clip();
    strokeField(ctx, rng, { x: px - ps * 0.66, y: py - ps, w: ps * 1.32, h: ps }, 260,
      (x, y, r) => shade([126, 154, 170], r.range(-0.18, 0.18)),
      { lenLo: 16, lenHi: 48, widLo: 5, widHi: 10, angle: 0.9, spread: 0.5, alphaLo: 0.16, alphaHi: 0.4 });
    ctx.restore();
    ctx.beginPath();
    ctx.moveTo(px - ps * 0.27, py - ps * 0.6);
    ctx.lineTo(px, py - ps);
    ctx.lineTo(px + ps * 0.27, py - ps * 0.6);
    ctx.lineTo(px + ps * 0.11, py - ps * 0.48);
    ctx.lineTo(px, py - ps * 0.6);
    ctx.lineTo(px - ps * 0.13, py - ps * 0.46);
    ctx.closePath();
    ctx.fillStyle = rgba([251, 252, 255]);
    ctx.fill();
  }

  // Sea along the east coast with a sandy shore.
  ctx.beginPath();
  ctx.moveTo(2400, 0);
  for (let y = 0; y <= WORLD_H; y += 60) ctx.lineTo(2330 + Math.sin(y / 190) * 70, y);
  ctx.lineTo(WORLD_W, WORLD_H);
  ctx.lineTo(WORLD_W, 0);
  ctx.closePath();
  const sg = ctx.createLinearGradient(2260, 0, WORLD_W, WORLD_H);
  sg.addColorStop(0, rgba([104, 200, 202]));
  sg.addColorStop(1, rgba([48, 154, 178]));
  ctx.fillStyle = sg;
  ctx.fill();
  ctx.save();
  ctx.clip();
  strokeField(ctx, rng, { x: 2240, y: 0, w: 320, h: WORLD_H }, 2600, (x, y, r) =>
    shade(mix([104, 200, 202], [48, 154, 178], clamp((x - 2260) / 300, 0, 1)), r.range(-0.04, 0.15)),
  { lenLo: 20, lenHi: 64, widLo: 3.5, widHi: 7, spread: 0.07, alphaLo: 0.18, alphaHi: 0.44 });
  ctx.restore();
  ctx.strokeStyle = 'rgba(244,222,162,0.95)';
  ctx.lineWidth = 16;
  ctx.beginPath();
  for (let y = 0; y <= WORLD_H; y += 60) {
    const x = 2330 + Math.sin(y / 190) * 70;
    if (y === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  lake(ctx, rng, LAKE.x, LAKE.y, LAKE.rx, LAKE.ry, { glitterX: LAKE.x + 150 });

  // Dirt road threading the districts.
  const roadPts = [
    [360, 1040], [620, 980], [920, 910], [990, 640], [1040, 390],
    [1300, 520], [1420, 760], [1760, 980], [2080, 1020], [2310, 1010],
  ];
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(226,198,146,0.95)';
  ctx.lineWidth = 44;
  ctx.beginPath();
  roadPts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.stroke();
  ctx.strokeStyle = 'rgba(196,164,112,0.8)';
  ctx.lineWidth = 30;
  ctx.stroke();
  strokeField(ctx, rng, { x: 300, y: 340, w: 2100, h: 760 }, 1600, (x, y, r) => {
    let near = false;
    for (let i = 0; i < roadPts.length - 1 && !near; i++) {
      const [ax, ay] = roadPts[i];
      const [bx, by] = roadPts[i + 1];
      const t = clamp(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2), 0, 1);
      if (dist(x, y, ax + (bx - ax) * t, ay + (by - ay) * t) < 24) near = true;
    }
    return near ? shade([222, 194, 140], r.range(-0.12, 0.14)) : null;
  }, { lenLo: 12, lenHi: 38, widLo: 4, widHi: 8, spread: 0.6, alphaLo: 0.2, alphaHi: 0.45 });

  forest(ctx, rng, { x: 60, y: 760, w: 620, h: 560 }, 210, 44, 96, { pineRatio: 0.62 });
  forest(ctx, rng, { x: 1120, y: 940, w: 520, h: 380 }, 110, 40, 84, { pineRatio: 0.7 });
  forest(ctx, rng, { x: 180, y: 360, w: 560, h: 300 }, 90, 38, 78, { pineRatio: 0.8 });
  forest(ctx, rng, { x: 1980, y: 180, w: 380, h: 300 }, 70, 38, 76, { pineRatio: 0.75 });

  town(ctx, rng, 920, 930, 210, 90, 34, 44, 84);
  town(ctx, rng, 2160, 1080, 130, 60, 16, 40, 72);
  town(ctx, rng, 1300, 470, 100, 44, 10, 34, 58);

  // Wildflower meadows.
  for (let i = 0; i < 700; i++) {
    const x = rng.range(60, 2300);
    const y = rng.range(360, 1380);
    if (inWater(x, y)) continue;
    ctx.fillStyle = rgba(rng.pick([[255, 214, 110], [255, 164, 150], [255, 250, 240], [196, 164, 240]]), 0.9);
    ctx.beginPath();
    ctx.arc(x, y, rng.range(2.2, 4.2), 0, Math.PI * 2);
    ctx.fill();
  }
  return canvas;
}

export function createGame(ctx, seed = 7) {
  const rng = makeRng(seed * 31337 + 5);
  const world = paintWorld(seed);
  const mapCanvas = document.createElement('canvas');
  mapCanvas.width = W;
  mapCanvas.height = H;
  drawScene(mapCanvas.getContext('2d'), 'map', seed);

  const state = {
    t: 0,
    player: { x: 700, y: 1100, vx: 0, vy: 0, moving: false },
    foxPos: { x: 640, y: 1140 },
    skiffPos: { x: 1408, y: 770 },
    aboard: false,
    lit: 0,
    shards: [],
    shardsGot: 0,
    waypoint: null,
    showMap: false,
    message: 'Light the Whisperwood Beacon, west in the old forest.',
    messageT: 6,
    won: false,
    npcs: [],
  };
  for (let i = 0; i < 24; i++) {
    let x = 0;
    let y = 0;
    do {
      x = rng.range(140, 2380);
      y = rng.range(380, 1340);
    } while (inWater(x, y));
    state.shards.push({ x, y, got: false, phase: rng.range(0, 6.28) });
  }
  const npcNames = ['Mira the fisher', 'Old Tam', 'Wren', 'Bram the smith', 'Sella'];
  npcNames.forEach((name, i) => {
    state.npcs.push({
      name,
      homeX: 840 + rng.range(-160, 220),
      homeY: 930 + rng.range(-80, 110),
      phase: rng.range(0, 6.28),
      cloak: [[64, 120, 124], [150, 104, 58], [96, 140, 84], [120, 84, 96], [72, 96, 150]][i],
    });
  });

  function reset() {
    state.player.x = 700;
    state.player.y = 1100;
    state.skiffPos = { x: 1408, y: 770 };
    state.aboard = false;
    state.lit = 0;
    state.shardsGot = 0;
    state.shards.forEach((s) => { s.got = false; });
    state.waypoint = null;
    state.won = false;
    state.message = 'Light the Whisperwood Beacon, west in the old forest.';
    state.messageT = 6;
  }

  function update(dt, input) {
    state.t += dt;
    if (state.messageT > 0) state.messageT -= dt;
    if (input.restart) { reset(); input.restart = false; }
    if (input.toggleMap) { state.showMap = !state.showMap; input.toggleMap = false; }

    const p = state.player;
    let mx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    let my = (input.down ? 1 : 0) - (input.up ? 1 : 0);
    const mag = Math.hypot(mx, my) || 1;
    mx /= mag;
    my /= mag;
    p.moving = mx !== 0 || my !== 0;

    if (input.interact) {
      input.interact = false;
      if (!state.aboard && dist(p.x, p.y, state.skiffPos.x, state.skiffPos.y) < 120) {
        state.aboard = true;
        p.x = state.skiffPos.x;
        p.y = state.skiffPos.y;
        state.message = 'Aboard the skiff — WASD to sail, E to step ashore.';
        state.messageT = 4;
      } else if (state.aboard) {
        state.aboard = false;
        p.x += 56;
        state.message = 'Ashore. The fox shakes lake water everywhere.';
        state.messageT = 3.5;
      }
    }

    const hurry = input.hurry ? 1.65 : 1;
    let speed = 235 * hurry;
    if (state.aboard) speed = 395 * hurry;
    else if (inWater(p.x, p.y)) speed = 105 * hurry;
    if (p.moving) {
      const nx = clamp(p.x + mx * speed * dt, 50, WORLD_W - 40);
      const ny = clamp(p.y + my * speed * dt, 90, WORLD_H - 40);
      // The skiff stays afloat: it will not sail onto dry land.
      if (!state.aboard || inWater(nx, ny) || dist(nx, ny, p.x, p.y) === 0) {
        p.x = nx;
        p.y = ny;
      } else if (inWater(nx, p.y)) p.x = nx;
      else if (inWater(p.x, ny)) p.y = ny;
      if (state.aboard) {
        state.skiffPos.x = p.x;
        state.skiffPos.y = p.y;
      }
    }

    // Fox trots after the hero, keeping a companion's distance.
    const fd = dist(state.foxPos.x, state.foxPos.y, p.x, p.y);
    if (fd > 92) {
      const fs = Math.min(fd - 80, 320 * dt);
      state.foxPos.x += ((p.x - state.foxPos.x) / fd) * fs;
      state.foxPos.y += ((p.y - state.foxPos.y) / fd) * fs;
    }

    for (const shard of state.shards) {
      if (!shard.got && dist(p.x, p.y, shard.x, shard.y) < 46) {
        shard.got = true;
        state.shardsGot++;
        state.message = `Sun shard gathered — ${state.shardsGot} of 24.`;
        state.messageT = 2.6;
      }
    }

    if (state.lit < BEACONS.length) {
      const target = BEACONS[state.lit];
      if (dist(p.x, p.y, target.x, target.y) < 105) {
        state.lit++;
        if (state.lit >= BEACONS.length) {
          state.won = true;
          state.message = 'All five beacons burn — the vale is restored!';
        } else {
          state.message = `${target.name} lit! Next: ${BEACONS[state.lit].name}.`;
        }
        state.messageT = 5;
      }
    }
  }

  function camera() {
    const p = state.player;
    return {
      x: clamp(p.x - W / 2, 0, WORLD_W - W),
      y: clamp(p.y - H / 2, 0, WORLD_H - H),
    };
  }

  function draw() {
    const cam = camera();
    const p = state.player;
    const frameRng = makeRng(seed * 17 + 3);
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(world, cam.x, cam.y, W, H, 0, 0, W, H);

    const toScreen = (x, y) => [x - cam.x, y - cam.y];

    // Sun shards, bobbing and glowing.
    for (const shard of state.shards) {
      if (shard.got) continue;
      const [sx, sy] = toScreen(shard.x, shard.y + Math.sin(state.t * 2.4 + shard.phase) * 5);
      if (sx < -40 || sx > W + 40 || sy < -40 || sy > H + 40) continue;
      const glow = ctx.createRadialGradient(sx, sy, 0, sx, sy, 26);
      glow.addColorStop(0, 'rgba(255,226,150,0.9)');
      glow.addColorStop(1, 'rgba(255,226,150,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(sx - 26, sy - 26, 52, 52);
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(Math.PI / 4 + Math.sin(state.t * 2 + shard.phase) * 0.3);
      ctx.fillStyle = '#ffd76a';
      ctx.fillRect(-7, -7, 14, 14);
      ctx.fillStyle = '#fff3d0';
      ctx.fillRect(-3.5, -3.5, 7, 7);
      ctx.restore();
    }

    // Beacons, lit ones beaming; the current target pulses a gold ring.
    BEACONS.forEach((beacon, i) => {
      const [sx, sy] = toScreen(beacon.x, beacon.y);
      if (sx < -220 || sx > W + 220 || sy < -420 || sy > H + 120) return;
      if (i === state.lit) {
        ctx.strokeStyle = `rgba(255,210,110,${0.65 + Math.sin(state.t * 3.2) * 0.3})`;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(sx, sy + 6, 86 + Math.sin(state.t * 3.2) * 8, 26, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      beaconTower(ctx, frameRng, sx, sy, 196, i < state.lit, { beam: i < state.lit, beamTop: sy - 560 });
      label(ctx, sx, sy - 238, beacon.name, beacon.district, { size: 16, alpha: 0.66 });
    });

    // Townsfolk wandering Emberfall.
    for (const npc of state.npcs) {
      const nx = npc.homeX + Math.sin(state.t * 0.24 + npc.phase) * 92;
      const ny = npc.homeY + Math.cos(state.t * 0.19 + npc.phase * 1.7) * 46;
      const [sx, sy] = toScreen(nx, ny);
      if (sx < -80 || sx > W + 80 || sy < -140 || sy > H + 60) continue;
      heroBack(ctx, frameRng, sx, sy, 66, { cloak: npc.cloak, spear: false });
      text(ctx, npc.name, sx, sy - 84, { size: 13.5, align: 'center', color: '#fff6e0' });
    }

    // The skiff, then fox and hero.
    const [boatX, boatY] = toScreen(state.skiffPos.x, state.skiffPos.y);
    if (boatX > -340 && boatX < W + 340 && boatY > -420 && boatY < H + 160) {
      skiff(ctx, frameRng, boatX, boatY, 92, { dir: 1, wake: state.aboard && p.moving });
    }
    const [foxX, foxY] = toScreen(state.foxPos.x, state.foxPos.y);
    fox(ctx, frameRng, foxX, foxY, 52, p.x >= state.foxPos.x ? 1 : -1);
    const bob = p.moving ? Math.abs(Math.sin(state.t * 9)) * 5 : Math.sin(state.t * 2) * 1.6;
    const [heroX, heroY] = toScreen(p.x, p.y);
    heroBack(ctx, frameRng, heroX, heroY - bob, state.aboard ? 104 : 96, { sway: p.moving ? 1 : 0.3 });

    // Waypoint marker and guide arrow.
    if (state.waypoint) {
      const [wx, wy] = toScreen(state.waypoint.x, state.waypoint.y);
      ctx.strokeStyle = 'rgba(255,220,140,0.95)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(wx, wy, 22 + Math.sin(state.t * 4) * 4, 10, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ffc456';
      ctx.beginPath();
      ctx.moveTo(wx, wy - 34);
      ctx.lineTo(wx - 9, wy - 52);
      ctx.lineTo(wx + 9, wy - 52);
      ctx.closePath();
      ctx.fill();
    }

    // HUD.
    const target = BEACONS[Math.min(state.lit, BEACONS.length - 1)];
    const targetDist = Math.round(dist(p.x, p.y, target.x, target.y) / 4);
    questHud(ctx, 948, 22, 'Light the Five Beacons',
      state.won ? 'The vale is restored' : `${target.name} · ${targetDist} m`, state.lit);
    minimap(ctx, frameRng, 1174, 588, 72, {
      route: BEACONS.map((b) => [(b.x / WORLD_W) * 1.7 - 0.85, (b.y / WORLD_H) * 1.7 - 0.85]),
      player: [(p.x / WORLD_W) * 1.7 - 0.85, (p.y / WORLD_H) * 1.7 - 0.85],
      heading: -0.6,
    });
    if (state.messageT > 0 && state.message) {
      const w = Math.min(760, 60 + state.message.length * 9.4);
      roundPanel(ctx, (W - w) / 2, 26, w, 52, 14, 0.8);
      text(ctx, state.message, W / 2, 52, { size: 19, align: 'center', color: '#fff6e0' });
    }
    if (!state.aboard && dist(p.x, p.y, state.skiffPos.x, state.skiffPos.y) < 120) {
      label(ctx, heroX, heroY - 150, 'E — board the skiff', 'sail Mirror Lake & the strait', { size: 17 });
    }
    bottomBar(ctx, 'WASD / arrows walk · E skiff · Click waypoint · M chart · Shift hurry · R restart',
      `Beacons ${state.lit}/5 · Sun shards ${state.shardsGot}/24`);
    grade(ctx, { vignette: 0.2 });

    if (state.showMap) {
      ctx.drawImage(mapCanvas, 0, 0);
      const mx = 90 + (p.x / WORLD_W) * 1100;
      const my = 90 + (p.y / WORLD_H) * 540;
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = 'rgba(14,38,46,0.95)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(mx, my, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      label(ctx, mx, my - 34, 'YOU', '', { size: 15 });
      bottomBar(ctx, 'M — close the chart', `Beacons ${state.lit}/5`);
    }
  }

  return { state, update, draw, camera };
}
