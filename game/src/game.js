// Emberfall Vale: cross one living valley on foot or by Ember Skiff,
// choose your route between five districts, and light every beacon.
// Controls: WASD / arrows walk, E board or leave the skiff, click sets a
// waypoint, M opens the valley map, Shift hurries on foot.

import { WORLD, DISTRICTS, BEACONS, LANDMARKS, SHARDS, NPCS, seedValleyScatter, districtAt, nearestBeacon } from "./world.js";
import { INK, blob, outline, drawSkyAndSea, drawValleyFloor, drawAllLandmarks, drawAllBeacons, drawHero, drawEmberSkiff, drawVillager, drawRouteLine } from "./render.js";

const canvas = document.getElementById("stage");
const ctx = canvas.getContext("2d");
const VIEW = { w: 1280, h: 720 };

seedValleyScatter();

const state = {
  time: 0,
  hero: { x: 880, y: 1760, facing: 1, stride: 0, speed: 0 },
  skiff: { x: 1120, y: 1860, facing: 1 },
  aboard: false,
  lit: new Set(),
  shards: 0,
  waypoint: null,
  mapOpen: false,
  won: false,
  message: "",
  messageUntil: 0,
  keys: new Set(),
  shot: new URLSearchParams(location.search).get("shot") || "",
};

export function currentTask() {
  const target = nearestBeacon(state.hero.x, state.hero.y, state.lit);
  if (!target) return { title: "The valley is lit!", detail: "Every beacon burns. Emberfall Vale is whole again.", target: null };
  return {
    title: `Light the ${target.district} beacon`,
    detail: `${state.lit.size} of 5 beacons lit · follow the gold route`,
    target,
  };
}

export function boardOrLeaveSkiff() {
  if (state.aboard) {
    state.aboard = false;
    state.hero.x = state.skiff.x + 150;
    state.hero.y = state.skiff.y + 90;
    say("On foot again. The vale is yours to wander.");
    return;
  }
  const near = Math.hypot(state.hero.x - state.skiff.x, state.hero.y - state.skiff.y) < 300;
  if (near) {
    state.aboard = true;
    say("Aboard the Ember Skiff! Cross the valley at full sail.");
  } else {
    say("The Ember Skiff waits where you left it — follow the sail on the minimap.");
  }
}

export function say(text) {
  state.message = text;
  state.messageUntil = state.time + 4.2;
}

export function lightBeaconIfClose() {
  const task = currentTask();
  if (!task.target) return;
  const dist = Math.hypot(state.hero.x - task.target.x, state.hero.y - task.target.y);
  if (dist < 190) {
    state.lit.add(task.target.id);
    if (state.lit.size >= BEACONS.length) {
      state.won = true;
      say("All five beacons burn! Emberfall Vale is lit end to end.");
    } else {
      say(`${task.target.district} beacon lit! ${state.lit.size} of 5.`);
    }
  }
}

export function collectShardsIfClose() {
  for (const shard of SHARDS) {
    if (shard.taken) continue;
    if (Math.hypot(state.hero.x - shard.x, state.hero.y - shard.y) < 90) {
      shard.taken = true;
      state.shards += 1;
      say(`Sun shard gathered (${state.shards}). The lantern burns brighter.`);
    }
  }
}

export function stepWorld(dt) {
  state.time += dt;
  let dx = 0;
  let dy = 0;
  if (state.keys.has("a") || state.keys.has("arrowleft")) dx -= 1;
  if (state.keys.has("d") || state.keys.has("arrowright")) dx += 1;
  if (state.keys.has("w") || state.keys.has("arrowup")) dy -= 1;
  if (state.keys.has("s") || state.keys.has("arrowdown")) dy += 1;
  if ((dx || dy) && state.waypoint) state.waypoint = null;
  if (!dx && !dy && state.waypoint) {
    const wx = state.waypoint.x - state.hero.x;
    const wy = state.waypoint.y - state.hero.y;
    const len = Math.hypot(wx, wy);
    if (len < 40) state.waypoint = null;
    else { dx = wx / len; dy = wy / len; }
  }
  const hurry = state.keys.has("shift") ? 1.55 : 1;
  const speed = (state.aboard ? 640 : 300) * hurry;
  const len = Math.hypot(dx, dy) || 1;
  if (dx || dy) {
    state.hero.x += (dx / len) * speed * dt;
    state.hero.y += (dy / len) * speed * dt;
    state.hero.stride += dt * (state.aboard ? 2 : 11);
    if (dx) state.hero.facing = dx > 0 ? 1 : -1;
    state.hero.speed = speed;
  } else {
    state.hero.speed = 0;
  }
  state.hero.x = Math.max(90, Math.min(WORLD.width - 90, state.hero.x));
  state.hero.y = Math.max(150, Math.min(WORLD.height - 110, state.hero.y));
  if (state.aboard) {
    state.skiff.x = state.hero.x;
    state.skiff.y = state.hero.y;
    state.skiff.facing = state.hero.facing;
  }
  lightBeaconIfClose();
  collectShardsIfClose();
}

export function cameraFor(focus, zoom) {
  const w = VIEW.w / zoom;
  const h = VIEW.h / zoom;
  return {
    x: Math.max(-260, Math.min(WORLD.width - w + 260, focus.x - w / 2)),
    y: Math.max(-320, Math.min(WORLD.height - h + 200, focus.y - h / 2)),
    zoom,
  };
}

export function drawWorldScene(cam) {
  drawSkyAndSea(ctx, VIEW);
  ctx.save();
  ctx.scale(cam.zoom, cam.zoom);
  drawValleyFloor(ctx, cam);
  drawAllLandmarks(ctx, cam, state.time);
  const task = currentTask();
  ctx.save();
  ctx.translate(-cam.x, -cam.y);
  if (task.target) drawRouteLine(ctx, state.hero, task.target, state.time);
  if (state.waypoint) {
    blob(ctx, state.waypoint.x, state.waypoint.y, 26, 26, "#ffd60a", 6);
    blob(ctx, state.waypoint.x, state.waypoint.y, 10, 10, "#e63946", 0);
  }
  for (const npc of NPCS) drawVillager(ctx, npc, state.time);
  ctx.restore();
  drawAllBeacons(ctx, cam, state.lit, state.time, task.target ? task.target.id : "");
  ctx.save();
  ctx.translate(-cam.x, -cam.y);
  if (state.aboard) {
    drawEmberSkiff(ctx, state.skiff.x, state.skiff.y, state.skiff.facing, state.time, 1.05, true);
  } else {
    drawEmberSkiff(ctx, state.skiff.x, state.skiff.y, state.skiff.facing, state.time, 0.92, false);
    drawHero(ctx, state.hero.x, state.hero.y, state.hero.facing, state.hero.stride, 1.0);
  }
  ctx.restore();
  ctx.restore();
}

// HUD: quest tracker, district name, travel mode, shards and the minimap.
// Panels are deep navy with gold trim so text stays readable over the
// brightest meadow, snowfield or sand.
export function panel(x, y, w, h, radius) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fillStyle = "rgba(16,32,64,0.88)";
  ctx.fill();
  ctx.strokeStyle = "#ffd60a";
  ctx.lineWidth = 4;
  ctx.stroke();
}

export function hudText(text, x, y, size, color, align, weight) {
  ctx.font = `${weight || 700} ${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = align || "left";
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

export function drawQuestTracker() {
  const task = currentTask();
  panel(24, 22, 520, 104, 18);
  hudText("✦ QUEST", 48, 50, 21, "#ffd60a");
  hudText(task.title, 48, 86, 31, "#ffffff");
  hudText(task.detail, 48, 114, 20, "#caf0f8", "left", 400);
  for (let i = 0; i < BEACONS.length; i++) {
    const lit = state.lit.has(BEACONS[i].id);
    blob(ctx, 452 + i * 20 - 40, 50, 8, 8, lit ? BEACONS[i].flame : "#5a6b8a", 2);
  }
}

export function drawStatusBar() {
  const district = districtAt(state.hero.x, state.hero.y);
  panel(24, VIEW.h - 92, 560, 68, 16);
  hudText(`⌂ ${district.name}`, 48, VIEW.h - 58, 27, "#ffffff");
  hudText(state.aboard ? "⛵ Ember Skiff · E to step ashore" : "🥾 On foot · E boards the skiff", 250, VIEW.h - 58, 22, "#ffd60a");
  panel(VIEW.w - 300, 22, 276, 62, 16);
  hudText(`☀ Sun shards  ${state.shards}`, VIEW.w - 162, 54, 26, "#ffffff", "center");
  if (state.message && state.time < state.messageUntil) {
    panel(290, VIEW.h - 168, 700, 56, 16);
    hudText(state.message, VIEW.w / 2, VIEW.h - 140, 24, "#ffffff", "center");
  }
}

export function drawMinimap() {
  const mw = 300;
  const mh = 220;
  const mx = VIEW.w - mw - 24;
  const my = VIEW.h - mh - 24;
  panel(mx - 8, my - 8, mw + 16, mh + 16, 18);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(mx, my, mw, mh, 12);
  ctx.clip();
  ctx.fillStyle = "#95e06c";
  ctx.fillRect(mx, my, mw, mh);
  const sx = (x) => mx + (x / WORLD.width) * mw;
  const sy = (y) => my + (y / WORLD.height) * mh;
  for (const d of DISTRICTS) blob(ctx, sx(d.x), sy(d.y), 42, 32, d.ground, 0);
  blob(ctx, sx(1700), sy(1280), 38, 26, "#4cc9f0", 3);
  ctx.fillStyle = "#219ebc";
  ctx.fillRect(mx, my + mh - 22, mw, 22);
  for (const beacon of BEACONS) {
    blob(ctx, sx(beacon.x), sy(beacon.y), 8, 8, state.lit.has(beacon.id) ? beacon.flame : "#ffffff", 3);
  }
  const task = currentTask();
  if (task.target) {
    ctx.setLineDash([7, 6]);
    ctx.strokeStyle = "#e63946";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(sx(state.hero.x), sy(state.hero.y));
    ctx.lineTo(sx(task.target.x), sy(task.target.y));
    ctx.stroke();
    ctx.setLineDash([]);
  }
  blob(ctx, sx(state.skiff.x), sy(state.skiff.y), 9, 9, "#9d4edd", 3);
  blob(ctx, sx(state.hero.x), sy(state.hero.y), 11, 11, "#e63946", 4);
  blob(ctx, sx(state.hero.x), sy(state.hero.y), 4, 4, "#ffffff", 0);
  ctx.restore();
  hudText("VALE MAP · M", mx + mw / 2, my + 20, 19, INK, "center");
}

// The full valley map: districts, landmarks, roads, the gold route and
// the hero, all labelled. Pressing M in game shows exactly this screen.
export function drawFullMap() {
  ctx.fillStyle = "#f7e8b0";
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const mx = 70;
  const my = 92;
  const mw = VIEW.w - 140;
  const mh = VIEW.h - 170;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(mx, my, mw, mh, 22);
  ctx.clip();
  ctx.fillStyle = "#95e06c";
  ctx.fillRect(mx, my, mw, mh);
  const sx = (x) => mx + (x / WORLD.width) * mw;
  const sy = (y) => my + (y / WORLD.height) * mh;
  for (const d of DISTRICTS) blob(ctx, sx(d.x), sy(d.y), 150, 104, d.ground, 0);
  blob(ctx, sx(1700), sy(1280), 142, 94, "#4cc9f0", 6);
  ctx.fillStyle = "#219ebc";
  ctx.fillRect(mx, my + mh - 52, mw, 52);
  ctx.fillRect(mx, my + 190, 76, mh - 190);
  ctx.strokeStyle = "#fff3d6";
  ctx.lineWidth = 13;
  ctx.lineCap = "round";
  for (const road of [[520, 1980, 1700, 1280], [560, 520, 1700, 1280], [2820, 1960, 1700, 1280], [2820, 500, 1700, 1280], [520, 1980, 2820, 1960], [560, 520, 2820, 500], [520, 1980, 560, 520], [2820, 1960, 2820, 500]]) {
    ctx.beginPath();
    ctx.moveTo(sx(road[0]), sy(road[1]));
    ctx.quadraticCurveTo(sx((road[0] + road[2]) / 2), sy(Math.min(road[1], road[3]) - 90), sx(road[2]), sy(road[3]));
    ctx.stroke();
  }
  for (const mark of LANDMARKS) {
    blob(ctx, sx(mark.x), sy(mark.y), 10, 10, "#7209b7", 3);
    hudText(mark.name, sx(mark.x), sy(mark.y) - 24, 17, INK, "center");
  }
  for (const d of DISTRICTS) {
    hudText(d.name.toUpperCase(), sx(d.x), sy(d.y) + (d.y > 1600 ? -92 : 78), 27, INK, "center");
  }
  for (const beacon of BEACONS) {
    const lit = state.lit.has(beacon.id);
    blob(ctx, sx(beacon.x), sy(beacon.y), 17, 17, lit ? beacon.flame : "#ffffff", 5);
    hudText(lit ? "🔥" : "☆", sx(beacon.x), sy(beacon.y) + 1, 20, INK, "center");
  }
  const task = currentTask();
  if (task.target) {
    ctx.setLineDash([16, 12]);
    ctx.strokeStyle = "#e63946";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(sx(state.hero.x), sy(state.hero.y));
    ctx.quadraticCurveTo(sx((state.hero.x + task.target.x) / 2), sy(Math.min(state.hero.y, task.target.y) - 160), sx(task.target.x), sy(task.target.y));
    ctx.stroke();
    ctx.setLineDash([]);
  }
  blob(ctx, sx(state.skiff.x), sy(state.skiff.y), 14, 14, "#9d4edd", 4);
  hudText("⛵ Ember Skiff", sx(state.skiff.x), sy(state.skiff.y) + 34, 19, INK, "center");
  blob(ctx, sx(state.hero.x), sy(state.hero.y), 19, 19, "#e63946", 5);
  hudText("YOU", sx(state.hero.x), sy(state.hero.y) - 36, 23, "#e63946", "center");
  ctx.restore();
  outline(ctx, 6);
  ctx.beginPath(); ctx.roundRect(mx, my, mw, mh, 22); ctx.stroke();
  hudText("EMBERFALL VALE — CHOOSE YOUR ROUTE", VIEW.w / 2, 46, 38, INK, "center");
  const task2 = currentTask();
  hudText(`✦ ${task2.title} · ${task2.detail} · red dashes mark your route`, VIEW.w / 2, VIEW.h - 38, 25, "#7a2e0e", "center");
}

export function drawCoverTitle() {
  ctx.save();
  ctx.textAlign = "center";
  ctx.font = "900 104px Georgia, 'Times New Roman', serif";
  ctx.lineWidth = 18;
  ctx.strokeStyle = INK;
  ctx.strokeText("EMBERFALL VALE", VIEW.w / 2, 118);
  const grad = ctx.createLinearGradient(0, 40, 0, 140);
  grad.addColorStop(0, "#ffe94d");
  grad.addColorStop(0.6, "#ff8500");
  grad.addColorStop(1, "#e63946");
  ctx.fillStyle = grad;
  ctx.fillText("EMBERFALL VALE", VIEW.w / 2, 118);
  ctx.font = "700 34px Georgia, serif";
  ctx.lineWidth = 9;
  ctx.strokeText("Cross the valley · Light the five beacons", VIEW.w / 2, 176);
  ctx.fillStyle = "#ffffff";
  ctx.fillText("Cross the valley · Light the five beacons", VIEW.w / 2, 176);
  ctx.restore();
  panel(250, VIEW.h - 86, 780, 58, 16);
  hudText("WASD walk · E board the Ember Skiff · M map · click sets a route", VIEW.w / 2, VIEW.h - 57, 22, "#ffffff", "center");
}

export function drawVictoryPanel() {
  ctx.fillStyle = "rgba(255,214,10,0.16)";
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.beginPath();
  ctx.roundRect(290, 128, 700, 430, 28);
  ctx.fillStyle = "#fff8dc";
  ctx.fill();
  ctx.strokeStyle = "#ff8500";
  ctx.lineWidth = 7;
  ctx.stroke();
  hudText("🔥 THE VALE IS LIT 🔥", VIEW.w / 2, 196, 54, "#c9184a", "center");
  hudText("All five beacons burn from Sunharbor to Frostpeak.", VIEW.w / 2, 252, 27, INK, "center", 400);
  BEACONS.forEach((beacon, i) => {
    const x = 430 + i * 108;
    blob(ctx, x, 336, 34, 34, beacon.flame, 5);
    hudText("🔥", x, 338, 34, "#ffffff", "center");
    hudText(beacon.district, x, 398, 19, INK, "center");
  });
  hudText(`☀ ${state.shards} sun shards · crossed on foot and by skiff`, VIEW.w / 2, 462, 25, INK, "center");
  hudText("Press R to wander the lit valley again", VIEW.w / 2, 512, 23, "#c9184a", "center");
  for (let i = 0; i < 70; i++) {
    const cx = (i * 173) % VIEW.w;
    const cy = ((i * 97 + state.time * 60) % (VIEW.h + 40)) - 20;
    ctx.fillStyle = ["#ff006e", "#ffd60a", "#4cc9f0", "#70e000", "#ff8500"][i % 5];
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(i + state.time * 2);
    ctx.fillRect(-9, -4, 18, 8);
    ctx.restore();
  }
}

export function renderFrame() {
  if (state.shot === "map" || state.mapOpen) {
    drawFullMap();
    return;
  }
  const zoom = state.shot === "cover" ? 0.40 : 0.78;
  const focus = state.shot === "cover" ? { x: 1700, y: 1240 } : state.hero;
  drawWorldScene(cameraFor(focus, zoom));
  if (state.shot === "cover") {
    drawHero(ctx, 218, 470, 1, 1.2, 1.35);
    drawEmberSkiff(ctx, 1040, 556, -1, state.time, 1.1, false);
    drawCoverTitle();
    return;
  }
  drawQuestTracker();
  drawStatusBar();
  drawMinimap();
  if (state.won || state.shot === "victory") drawVictoryPanel();
}

// Screenshot staging: ?shot=cover|route|map|victory places the hero, the
// skiff and the beacons in the exact states the screenshots promise, using
// the same renderer the played game uses. No compositing, no borrowed art.
export function stageShot(name) {
  state.time = 3.4;
  if (name === "cover") {
    state.hero = { x: 1320, y: 1660, facing: 1, stride: 1.2, speed: 0 };
    state.skiff = { x: 1120, y: 1860, facing: 1 };
    state.lit = new Set(["harbor-light", "lake-spire"]);
    state.shards = 7;
  } else if (name === "route") {
    state.aboard = true;
    state.hero = { x: 1140, y: 1840, facing: 1, stride: 0, speed: 640 };
    state.skiff = { x: 1140, y: 1840, facing: 1 };
    state.lit = new Set(["harbor-light"]);
    state.shards = 9;
    say("Aboard the Ember Skiff! Follow the gold route to Crystal Lake.");
  } else if (name === "map") {
    state.hero = { x: 1180, y: 1700, facing: 1, stride: 0, speed: 0 };
    state.skiff = { x: 1060, y: 1820, facing: 1 };
    state.lit = new Set(["harbor-light", "grove-heart"]);
    state.shards = 11;
  } else if (name === "victory") {
    state.aboard = true;
    state.hero = { x: 1700, y: 1420, facing: 1, stride: 0, speed: 0 };
    state.skiff = { x: 1700, y: 1420, facing: 1 };
    state.lit = new Set(BEACONS.map((b) => b.id));
    state.shards = 23;
    state.won = true;
  }
}

export function bindInput() {
  addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();
    state.keys.add(key);
    if (key === "e") boardOrLeaveSkiff();
    if (key === "m") state.mapOpen = !state.mapOpen;
    if (key === "r" && state.won) {
      state.won = false;
      state.lit = new Set();
      say("A new dawn. Five beacons wait for their ember.");
    }
    if (key.startsWith("arrow") || key === " ") event.preventDefault();
  });
  addEventListener("keyup", (event) => state.keys.delete(event.key.toLowerCase()));
  canvas.addEventListener("click", (event) => {
    const rect = canvas.getBoundingClientRect();
    const px = ((event.clientX - rect.left) / rect.width) * VIEW.w;
    const py = ((event.clientY - rect.top) / rect.height) * VIEW.h;
    const cam = cameraFor(state.hero, 0.78);
    state.waypoint = { x: cam.x + px / cam.zoom, y: cam.y + py / cam.zoom };
    say("Route set. The hero follows your mark.");
  });
}

export function startGame() {
  if (state.shot) stageShot(state.shot);
  bindInput();
  if (!state.shot) say("Welcome to Emberfall Vale. Light the five district beacons!");
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!state.shot) stepWorld(dt);
    else state.time += dt;
    renderFrame();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

startGame();
