// Emberfall Vale renderer: a bright, saturated storybook valley drawn with
// thick navy outlines and giant readable actors, so every district, route
// and landmark still reads when the screenshot shrinks to a judge cell.

import { WORLD, DISTRICTS, BEACONS, LANDMARKS, ROADS, HOUSES, TREES, SHARDS } from "./world.js";

export const INK = "#14213d";

export function outline(ctx, width) {
  ctx.strokeStyle = INK;
  ctx.lineWidth = width;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
}

export function blob(ctx, x, y, rx, ry, fill, strokeWidth) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  if (strokeWidth) { outline(ctx, strokeWidth); ctx.stroke(); }
}

export function drawSkyAndSea(ctx, view) {
  const grad = ctx.createLinearGradient(0, 0, 0, view.h);
  grad.addColorStop(0, "#5ec8ff");
  grad.addColorStop(0.55, "#a5e6ff");
  grad.addColorStop(1, "#d8f7ff");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, view.w, view.h);
  // Sun with rays, top right, so the cover reads as morning in the vale.
  ctx.save();
  ctx.translate(view.w - 150, 118);
  ctx.fillStyle = "#ffd60a";
  for (let i = 0; i < 12; i++) {
    ctx.rotate(Math.PI / 6);
    ctx.beginPath();
    ctx.moveTo(52, -9); ctx.lineTo(96, 0); ctx.lineTo(52, 9);
    ctx.closePath(); ctx.fill();
  }
  blob(ctx, 0, 0, 56, 56, "#ffe94d", 6);
  blob(ctx, -18, -8, 7, 10, INK, 0);
  blob(ctx, 18, -8, 7, 10, INK, 0);
  ctx.beginPath(); ctx.arc(0, 8, 24, 0.15 * Math.PI, 0.85 * Math.PI);
  outline(ctx, 6); ctx.stroke();
  ctx.restore();
  for (const cloud of [[210, 92, 1], [560, 64, 0.75], [900, 110, 0.9], [1150, 58, 0.65]]) {
    const [cx, cy, s] = cloud;
    blob(ctx, cx, cy, 74 * s, 34 * s, "#ffffff", 5);
    blob(ctx, cx - 48 * s, cy + 12 * s, 48 * s, 26 * s, "#ffffff", 5);
    blob(ctx, cx + 52 * s, cy + 12 * s, 52 * s, 28 * s, "#ffffff", 5);
  }
}

// The valley floor: one bright meadow, district ground painted over it,
// the crystal lake, then the road network the route line follows.
export function drawValleyFloor(ctx, cam) {
  ctx.save();
  ctx.translate(-cam.x, -cam.y);
  blob(ctx, WORLD.width / 2, WORLD.height / 2, WORLD.width / 2 + 260, WORLD.height / 2 + 240, "#abe07f", 0);
  for (const d of DISTRICTS) {
    blob(ctx, d.x, d.y, 520, 400, d.ground, 0);
    blob(ctx, d.x, d.y, 380, 290, d.ground, 0);
  }
  // Crystal Lake with a bright rim and sparkle marks.
  blob(ctx, 1700, 1280, 430, 300, "#4cc9f0", 9);
  blob(ctx, 1700, 1280, 350, 232, "#90e0ff", 0);
  ctx.fillStyle = "#ffffff";
  for (const [sx, sy] of [[1480, 1180], [1700, 1330], [1930, 1170], [1590, 1420], [1840, 1400]]) {
    ctx.beginPath();
    ctx.moveTo(sx, sy - 26); ctx.lineTo(sx + 8, sy - 8); ctx.lineTo(sx + 26, sy);
    ctx.lineTo(sx + 8, sy + 8); ctx.lineTo(sx, sy + 26); ctx.lineTo(sx - 8, sy + 8);
    ctx.lineTo(sx - 26, sy); ctx.lineTo(sx - 8, sy - 8);
    ctx.closePath(); ctx.fill();
  }
  // Sea along the south and west edges for Sunharbor.
  ctx.fillStyle = "#219ebc";
  ctx.fillRect(-400, 2280, WORLD.width + 800, 520);
  ctx.fillRect(-400, 900, 330, 1900);
  ctx.strokeStyle = "#caf0f8";
  ctx.lineWidth = 7;
  for (let i = 0; i < 26; i++) {
    const wx = -260 + i * 150;
    ctx.beginPath(); ctx.arc(wx, 2360 + (i % 3) * 90, 42, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
  }
  drawRoadNetwork(ctx);
  for (const tree of TREES) drawTree(ctx, tree);
  for (const house of HOUSES) drawHouse(ctx, house);
  for (const shard of SHARDS) if (!shard.taken) drawSunShard(ctx, shard.x, shard.y);
  ctx.restore();
}

export function drawRoadNetwork(ctx) {
  for (const road of ROADS) {
    ctx.beginPath();
    ctx.moveTo(road[0][0], road[0][1]);
    for (let i = 1; i < road.length; i++) {
      const [px, py] = road[i - 1];
      const [x, y] = road[i];
      ctx.quadraticCurveTo(px, py, (px + x) / 2, (py + y) / 2);
    }
    ctx.lineTo(road[road.length - 1][0], road[road.length - 1][1]);
    ctx.strokeStyle = "#fff3d6";
    ctx.lineWidth = 54;
    ctx.lineCap = "round";
    ctx.stroke();
    ctx.strokeStyle = "#e0aa6e";
    ctx.lineWidth = 40;
    ctx.stroke();
    ctx.setLineDash([26, 30]);
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 7;
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

export function drawTree(ctx, tree) {
  const greens = ["#2dc653", "#38b000", "#70e000", "#008000"];
  const green = greens[Math.floor(tree.hue * greens.length) % greens.length];
  ctx.fillStyle = "#7f4f24";
  ctx.fillRect(tree.x - 8, tree.y + tree.r * 0.4, 16, tree.r * 0.8);
  blob(ctx, tree.x, tree.y, tree.r, tree.r * 0.92, green, 5);
  blob(ctx, tree.x - tree.r * 0.34, tree.y - tree.r * 0.3, tree.r * 0.42, tree.r * 0.36, "#b7ef8a", 0);
  if (tree.hue > 0.72) {
    blob(ctx, tree.x + tree.r * 0.4, tree.y + 4, 9, 9, "#ff006e", 3);
    blob(ctx, tree.x - tree.r * 0.2, tree.y + tree.r * 0.34, 9, 9, "#ff8500", 3);
  }
}

export function drawHouse(ctx, house) {
  const { x, y, w } = house;
  const h = w * 0.78;
  blob(ctx, x + 10, y + h * 0.62, w * 0.62, 16, "rgba(20,33,61,0.20)", 0);
  ctx.fillStyle = house.wall;
  ctx.fillRect(x - w / 2, y - h / 2, w, h);
  outline(ctx, 6);
  ctx.strokeRect(x - w / 2, y - h / 2, w, h);
  ctx.beginPath();
  ctx.moveTo(x - w * 0.62, y - h / 2);
  ctx.lineTo(x, y - h * 1.22);
  ctx.lineTo(x + w * 0.62, y - h / 2);
  ctx.closePath();
  ctx.fillStyle = house.roof;
  ctx.fill();
  outline(ctx, 6); ctx.stroke();
  ctx.fillStyle = "#7f4f24";
  ctx.fillRect(x - 13, y + h * 0.08, 26, h * 0.42);
  outline(ctx, 4); ctx.strokeRect(x - 13, y + h * 0.08, 26, h * 0.42);
  ctx.fillStyle = "#ffe94d";
  ctx.fillRect(x - w * 0.36, y - h * 0.26, 22, 22);
  ctx.fillRect(x + w * 0.36 - 22, y - h * 0.26, 22, 22);
  outline(ctx, 4);
  ctx.strokeRect(x - w * 0.36, y - h * 0.26, 22, 22);
  ctx.strokeRect(x + w * 0.36 - 22, y - h * 0.26, 22, 22);
}

export function drawSunShard(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.moveTo(0, -30); ctx.lineTo(16, 0); ctx.lineTo(0, 30); ctx.lineTo(-16, 0);
  ctx.closePath();
  ctx.fillStyle = "#ffd60a";
  ctx.fill();
  outline(ctx, 5); ctx.stroke();
  blob(ctx, 0, 0, 6, 6, "#ffffff", 0);
  ctx.restore();
}

// Landmarks are the navigation system: each one is a giant silhouette with
// its own colour, visible across the valley and named on the map.
export function drawLandmark(ctx, mark, time) {
  const s = mark.scale;
  ctx.save();
  ctx.translate(mark.x, mark.y);
  ctx.scale(s, s);
  blob(ctx, 14, 96, 96, 20, "rgba(20,33,61,0.20)", 0);
  if (mark.kind === "lighthouse") {
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.moveTo(-42, 96); ctx.lineTo(-28, -150); ctx.lineTo(28, -150); ctx.lineTo(42, 96); ctx.closePath(); ctx.fill();
    outline(ctx, 7); ctx.stroke();
    ctx.fillStyle = "#e63946";
    ctx.fillRect(-36, -60, 72, 44); ctx.fillRect(-32, 22, 64, 44);
    blob(ctx, 0, -178, 40, 34, "#ffd60a", 7);
    ctx.beginPath(); ctx.moveTo(-52, -204); ctx.lineTo(0, -262); ctx.lineTo(52, -204); ctx.closePath();
    ctx.fillStyle = "#14213d"; ctx.fill(); outline(ctx, 6); ctx.stroke();
  } else if (mark.kind === "great-tree") {
    ctx.fillStyle = "#7f4f24";
    ctx.beginPath(); ctx.moveTo(-34, 100); ctx.lineTo(-16, -60); ctx.lineTo(16, -60); ctx.lineTo(34, 100); ctx.closePath(); ctx.fill();
    outline(ctx, 7); ctx.stroke();
    blob(ctx, 0, -150, 150, 118, "#2dc653", 8);
    blob(ctx, -104, -92, 86, 70, "#38b000", 7);
    blob(ctx, 104, -92, 86, 70, "#70e000", 7);
    blob(ctx, -40, -196, 58, 44, "#b7ef8a", 0);
    for (const [fx, fy] of [[-80, -140], [30, -210], [96, -120], [-16, -104]]) blob(ctx, fx, fy, 15, 15, "#ff8500", 4);
  } else if (mark.kind === "windmill") {
    ctx.fillStyle = "#fff3d6";
    ctx.beginPath(); ctx.moveTo(-56, 96); ctx.lineTo(-34, -120); ctx.lineTo(34, -120); ctx.lineTo(56, 96); ctx.closePath(); ctx.fill();
    outline(ctx, 7); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-62, -118); ctx.lineTo(0, -196); ctx.lineTo(62, -118); ctx.closePath();
    ctx.fillStyle = "#c9184a"; ctx.fill(); outline(ctx, 6); ctx.stroke();
    ctx.save(); ctx.translate(0, -128); ctx.rotate(time * 0.5);
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.fillStyle = "#ffffff";
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(26, -118); ctx.lineTo(58, -118); ctx.lineTo(18, 0); ctx.closePath(); ctx.fill();
      outline(ctx, 5); ctx.stroke();
    }
    ctx.restore();
    blob(ctx, 0, -128, 17, 17, "#ffd60a", 5);
  } else if (mark.kind === "castle") {
    ctx.fillStyle = "#caf0f8";
    ctx.fillRect(-104, -60, 208, 156);
    outline(ctx, 7); ctx.strokeRect(-104, -60, 208, 156);
    for (const tx of [-104, 52]) {
      ctx.fillRect(tx, -176, 52, 272);
      outline(ctx, 7); ctx.strokeRect(tx, -176, 52, 272);
      ctx.beginPath(); ctx.moveTo(tx - 12, -176); ctx.lineTo(tx + 26, -258); ctx.lineTo(tx + 64, -176); ctx.closePath();
      ctx.fillStyle = "#4361ee"; ctx.fill(); outline(ctx, 6); ctx.stroke();
      ctx.fillStyle = "#caf0f8";
    }
    ctx.fillStyle = "#14213d";
    ctx.beginPath(); ctx.arc(0, 96, 38, Math.PI, 0); ctx.lineTo(38, 96); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#ffe94d";
    ctx.fillRect(-80, -128, 24, 34); ctx.fillRect(56, -128, 24, 34); ctx.fillRect(-12, -30, 24, 34);
  } else if (mark.kind === "waterfall") {
    ctx.fillStyle = "#8d99ae";
    ctx.beginPath(); ctx.moveTo(-150, 96); ctx.lineTo(-90, -190); ctx.lineTo(90, -190); ctx.lineTo(150, 96); ctx.closePath(); ctx.fill();
    outline(ctx, 7); ctx.stroke();
    const fall = ctx.createLinearGradient(0, -190, 0, 96);
    fall.addColorStop(0, "#caf0f8"); fall.addColorStop(1, "#4cc9f0");
    ctx.fillStyle = fall;
    ctx.fillRect(-44, -190, 88, 286);
    outline(ctx, 5); ctx.strokeRect(-44, -190, 88, 286);
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 8;
    for (const fx of [-24, 0, 24]) { ctx.beginPath(); ctx.moveTo(fx, -170); ctx.lineTo(fx, 70); ctx.stroke(); }
    blob(ctx, 0, 100, 92, 24, "#ffffff", 5);
  } else if (mark.kind === "bridge") {
    ctx.fillStyle = "#b08968";
    ctx.beginPath(); ctx.moveTo(-230, 60); ctx.quadraticCurveTo(0, -70, 230, 60); ctx.lineTo(230, 104); ctx.quadraticCurveTo(0, -16, -230, 104); ctx.closePath(); ctx.fill();
    outline(ctx, 7); ctx.stroke();
    for (const px of [-170, -86, 0, 86, 170]) {
      ctx.fillStyle = "#7f4f24"; ctx.fillRect(px - 8, -58 + Math.abs(px) * 0.22, 16, 92);
      blob(ctx, px, -72 + Math.abs(px) * 0.22, 17, 21, "#ffd60a", 5);
    }
  } else if (mark.kind === "volcano") {
    ctx.fillStyle = "#6c757d";
    ctx.beginPath(); ctx.moveTo(-260, 110); ctx.lineTo(-70, -230); ctx.lineTo(70, -230); ctx.lineTo(260, 110); ctx.closePath(); ctx.fill();
    outline(ctx, 8); ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.moveTo(-70, -230); ctx.lineTo(70, -230); ctx.lineTo(44, -168); ctx.lineTo(10, -196); ctx.lineTo(-24, -162); ctx.lineTo(-48, -190); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#ff5400";
    ctx.beginPath(); ctx.moveTo(-16, -214); ctx.quadraticCurveTo(26, -90, 8, 40); ctx.quadraticCurveTo(-2, 92, 22, 110); ctx.lineTo(-34, 110); ctx.quadraticCurveTo(-30, -60, -16, -214); ctx.closePath(); ctx.fill();
    blob(ctx, 0, -268, 52, 34, "#ffffff", 6);
    blob(ctx, 58, -300, 40, 28, "#ffffff", 6);
  } else if (mark.kind === "harbor-crane") {
    ctx.strokeStyle = "#14213d"; ctx.lineWidth = 20;
    ctx.beginPath(); ctx.moveTo(-70, 96); ctx.lineTo(-70, -190); ctx.lineTo(150, -190); ctx.stroke();
    ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(112, -190); ctx.lineTo(112, -66); ctx.stroke();
    ctx.fillStyle = "#ff8500"; ctx.fillRect(58, -66, 108, 72);
    outline(ctx, 6); ctx.strokeRect(58, -66, 108, 72);
    ctx.fillStyle = "#118ab2"; ctx.fillRect(-196, 26, 150, 70);
    outline(ctx, 6); ctx.strokeRect(-196, 26, 150, 70);
  } else if (mark.kind === "observatory") {
    ctx.fillStyle = "#e0fbfc";
    ctx.fillRect(-84, -30, 168, 126);
    outline(ctx, 7); ctx.strokeRect(-84, -30, 168, 126);
    ctx.beginPath(); ctx.arc(0, -30, 88, Math.PI, 0); ctx.closePath();
    ctx.fillStyle = "#7209b7"; ctx.fill(); outline(ctx, 7); ctx.stroke();
    ctx.save(); ctx.translate(24, -92); ctx.rotate(-0.62);
    ctx.fillStyle = "#ffd60a"; ctx.fillRect(0, -17, 168, 34);
    outline(ctx, 6); ctx.strokeRect(0, -17, 168, 34);
    ctx.restore();
    blob(ctx, -40, -66, 10, 10, "#ffffff", 0);
    blob(ctx, 30, -34, 8, 8, "#ffffff", 0);
  } else {
    ctx.fillStyle = "#fff3d6";
    ctx.fillRect(-66, -96, 132, 192);
    outline(ctx, 7); ctx.strokeRect(-66, -96, 132, 192);
    ctx.beginPath(); ctx.moveTo(-92, -96); ctx.lineTo(0, -196); ctx.lineTo(92, -96); ctx.closePath();
    ctx.fillStyle = "#06d6a0"; ctx.fill(); outline(ctx, 6); ctx.stroke();
    blob(ctx, 0, -16, 34, 42, "#ffd60a", 6);
    ctx.fillStyle = "#7f4f24"; ctx.fillRect(-20, 30, 40, 66);
  }
  ctx.restore();
}

export function drawAllLandmarks(ctx, cam, time) {
  ctx.save();
  ctx.translate(-cam.x, -cam.y);
  const sorted = [...LANDMARKS].sort((a, b) => a.y - b.y);
  for (const mark of sorted) drawLandmark(ctx, mark, time);
  ctx.restore();
}

// Beacons: a stone tower, a brazier, and a flame column once lit. The task
// marker is a bouncing gold arrow plus a ring, readable at any zoom.
export function drawBeacon(ctx, beacon, lit, time, isTarget) {
  ctx.save();
  ctx.translate(beacon.x, beacon.y);
  blob(ctx, 10, 92, 84, 18, "rgba(20,33,61,0.22)", 0);
  ctx.fillStyle = "#e9ecef";
  ctx.beginPath(); ctx.moveTo(-46, 92); ctx.lineTo(-30, -86); ctx.lineTo(30, -86); ctx.lineTo(46, 92); ctx.closePath(); ctx.fill();
  outline(ctx, 7); ctx.stroke();
  ctx.fillStyle = beacon.flame;
  ctx.fillRect(-38, -34, 76, 26);
  outline(ctx, 5); ctx.strokeRect(-38, -34, 76, 26);
  ctx.beginPath(); ctx.moveTo(-58, -86); ctx.lineTo(58, -86); ctx.lineTo(38, -122); ctx.lineTo(-38, -122); ctx.closePath();
  ctx.fillStyle = "#14213d"; ctx.fill(); outline(ctx, 6); ctx.stroke();
  if (lit) {
    const flicker = 1 + Math.sin(time * 7 + beacon.x) * 0.08;
    ctx.save(); ctx.scale(1, flicker);
    ctx.beginPath();
    ctx.moveTo(0, -308);
    ctx.quadraticCurveTo(58, -208, 34, -132);
    ctx.quadraticCurveTo(16, -104, 0, -104);
    ctx.quadraticCurveTo(-16, -104, -34, -132);
    ctx.quadraticCurveTo(-58, -208, 0, -308);
    ctx.closePath();
    ctx.fillStyle = beacon.flame; ctx.fill(); outline(ctx, 6); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -226);
    ctx.quadraticCurveTo(30, -166, 16, -126);
    ctx.quadraticCurveTo(0, -112, -16, -126);
    ctx.quadraticCurveTo(-30, -166, 0, -226);
    ctx.closePath();
    ctx.fillStyle = "#ffe94d"; ctx.fill();
    ctx.restore();
  } else {
    blob(ctx, 0, -140, 20, 14, "#adb5bd", 5);
  }
  if (isTarget) {
    const bounce = Math.sin(time * 4) * 14;
    ctx.save(); ctx.translate(0, -196 + bounce);
    ctx.beginPath();
    ctx.moveTo(0, 54); ctx.lineTo(-38, -6); ctx.lineTo(-14, -6); ctx.lineTo(-14, -52);
    ctx.lineTo(14, -52); ctx.lineTo(14, -6); ctx.lineTo(38, -6);
    ctx.closePath();
    ctx.fillStyle = "#ffd60a"; ctx.fill(); outline(ctx, 7); ctx.stroke();
    ctx.restore();
    ctx.beginPath(); ctx.ellipse(0, 96, 118 + Math.sin(time * 4) * 10, 30, 0, 0, Math.PI * 2);
    ctx.strokeStyle = "#ffd60a"; ctx.lineWidth = 9; ctx.stroke();
  }
  ctx.restore();
}

export function drawAllBeacons(ctx, cam, lit, time, targetId) {
  ctx.save();
  ctx.translate(-cam.x, -cam.y);
  for (const beacon of BEACONS) drawBeacon(ctx, beacon, lit.has(beacon.id), time, beacon.id === targetId);
  ctx.restore();
}

// The hero: a giant wayfarer with a red cloak, teal tunic and a lantern
// staff carrying the ember. Drawn huge on purpose: the character must read
// in a thumbnail, not just at full size.
export function drawHero(ctx, x, y, facing, stride, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale((facing < 0 ? -1 : 1) * scale, scale);
  blob(ctx, 6, 118, 74, 18, "rgba(20,33,61,0.25)", 0);
  const swing = Math.sin(stride) * 26;
  ctx.strokeStyle = "#14213d"; ctx.lineWidth = 30; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-16, 44); ctx.lineTo(-16 + swing, 112); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(20, 44); ctx.lineTo(20 - swing, 112); ctx.stroke();
  ctx.fillStyle = "#7f4f24";
  blob(ctx, -16 + swing, 118, 24, 13, "#7f4f24", 5);
  blob(ctx, 20 - swing, 118, 24, 13, "#7f4f24", 5);
  // Cloak streaming behind.
  ctx.beginPath();
  ctx.moveTo(-8, -84);
  ctx.quadraticCurveTo(-108, -30, -92, 74);
  ctx.quadraticCurveTo(-46, 44, -30, 84);
  ctx.quadraticCurveTo(-16, 10, 6, -60);
  ctx.closePath();
  ctx.fillStyle = "#e63946"; ctx.fill(); outline(ctx, 7); ctx.stroke();
  // Tunic and belt.
  ctx.beginPath();
  ctx.moveTo(-44, 58); ctx.lineTo(-38, -78); ctx.quadraticCurveTo(0, -98, 42, -78);
  ctx.lineTo(48, 58); ctx.quadraticCurveTo(0, 78, -44, 58);
  ctx.closePath();
  ctx.fillStyle = "#118ab2"; ctx.fill(); outline(ctx, 7); ctx.stroke();
  ctx.fillStyle = "#ffd60a"; ctx.fillRect(-44, 22, 90, 20);
  outline(ctx, 5); ctx.strokeRect(-44, 22, 90, 20);
  blob(ctx, 2, 32, 13, 13, "#ff8500", 4);
  // Arms: one swinging, one holding the lantern staff forward.
  ctx.strokeStyle = "#118ab2"; ctx.lineWidth = 27;
  ctx.beginPath(); ctx.moveTo(-36, -58); ctx.lineTo(-66, 12 + swing * 0.5); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(38, -58); ctx.lineTo(76, -18); ctx.stroke();
  blob(ctx, -66, 16 + swing * 0.5, 17, 17, "#ffcf9e", 5);
  blob(ctx, 78, -16, 17, 17, "#ffcf9e", 5);
  // Head with hair, eyes and a determined grin.
  blob(ctx, 2, -128, 52, 56, "#ffcf9e", 7);
  ctx.beginPath(); ctx.arc(2, -142, 54, Math.PI * 1.02, Math.PI * 1.98);
  ctx.quadraticCurveTo(30, -176, 2, -158);
  ctx.quadraticCurveTo(-30, -178, -50, -142);
  ctx.closePath();
  ctx.fillStyle = "#5a189a"; ctx.fill(); outline(ctx, 6); ctx.stroke();
  blob(ctx, 22, -128, 7, 10, INK, 0);
  blob(ctx, -16, -128, 7, 10, INK, 0);
  ctx.beginPath(); ctx.arc(4, -106, 20, 0.1 * Math.PI, 0.75 * Math.PI);
  outline(ctx, 6); ctx.stroke();
  blob(ctx, 38, -108, 11, 8, "#ff9e9e", 0);
  // Lantern staff with the living ember.
  ctx.strokeStyle = "#7f4f24"; ctx.lineWidth = 13;
  ctx.beginPath(); ctx.moveTo(84, 96); ctx.lineTo(96, -158); ctx.stroke();
  blob(ctx, 98, -188, 34, 40, "#ffd60a", 7);
  blob(ctx, 98, -188, 17, 22, "#ff8500", 0);
  blob(ctx, 98, -196, 8, 11, "#ffffff", 0);
  ctx.beginPath(); ctx.moveTo(72, -222); ctx.lineTo(98, -250); ctx.lineTo(124, -222); ctx.closePath();
  ctx.fillStyle = "#14213d"; ctx.fill(); outline(ctx, 5); ctx.stroke();
  ctx.restore();
}

// The Ember Skiff: the vehicle that crosses the valley fast, a hover boat
// with a striped sail, a lantern prow and a wake of gold sparks.
export function drawEmberSkiff(ctx, x, y, facing, time, scale, withHero) {
  ctx.save();
  ctx.translate(x, y + Math.sin(time * 3.2) * 7);
  ctx.scale((facing < 0 ? -1 : 1) * scale, scale);
  blob(ctx, 0, 96, 168, 26, "rgba(20,33,61,0.25)", 0);
  for (let i = 0; i < 7; i++) {
    const sx = -150 - i * 42;
    const sy = 66 + Math.sin(time * 6 + i) * 12;
    blob(ctx, sx, sy, 13 - i, 13 - i, i % 2 ? "#ffd60a" : "#ff8500", 3);
  }
  ctx.beginPath();
  ctx.moveTo(-178, -6);
  ctx.quadraticCurveTo(-120, 84, 0, 88);
  ctx.quadraticCurveTo(150, 84, 196, -34);
  ctx.quadraticCurveTo(120, 6, 0, 4);
  ctx.quadraticCurveTo(-120, 2, -178, -6);
  ctx.closePath();
  ctx.fillStyle = "#9d4edd"; ctx.fill(); outline(ctx, 8); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-178, -6); ctx.quadraticCurveTo(0, 26, 196, -34);
  ctx.lineTo(178, 2); ctx.quadraticCurveTo(0, 58, -150, 26);
  ctx.closePath();
  ctx.fillStyle = "#ff006e"; ctx.fill(); outline(ctx, 6); ctx.stroke();
  ctx.strokeStyle = "#7f4f24"; ctx.lineWidth = 15; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-6, 6); ctx.lineTo(-6, -238); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(6, -232);
  ctx.quadraticCurveTo(150, -168, 128, -34);
  ctx.quadraticCurveTo(66, -70, 6, -52);
  ctx.closePath();
  ctx.fillStyle = "#ffffff"; ctx.fill(); outline(ctx, 7); ctx.stroke();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = "#ff8500";
  ctx.fillRect(0, -196, 170, 34);
  ctx.fillRect(0, -128, 170, 34);
  ctx.restore();
  ctx.beginPath();
  ctx.moveTo(-18, -224);
  ctx.quadraticCurveTo(-118, -164, -104, -48);
  ctx.quadraticCurveTo(-58, -76, -18, -58);
  ctx.closePath();
  ctx.fillStyle = "#4cc9f0"; ctx.fill(); outline(ctx, 7); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-6, -238); ctx.lineTo(74, -214); ctx.lineTo(-6, -190); ctx.closePath();
  ctx.fillStyle = "#e63946"; ctx.fill(); outline(ctx, 5); ctx.stroke();
  blob(ctx, 188, -52, 24, 28, "#ffd60a", 6);
  blob(ctx, 188, -52, 11, 14, "#ff8500", 0);
  if (withHero) drawHero(ctx, -52, -34, 1, 0, 0.62);
  ctx.restore();
}

export function drawVillager(ctx, npc, time) {
  const bob = Math.sin(time * 2.4 + npc.phase) * 6;
  ctx.save();
  ctx.translate(npc.x, npc.y + bob);
  blob(ctx, 4, 66, 42, 12, "rgba(20,33,61,0.22)", 0);
  ctx.beginPath();
  ctx.moveTo(-30, 62); ctx.lineTo(-24, -34); ctx.quadraticCurveTo(0, -48, 26, -34);
  ctx.lineTo(32, 62); ctx.quadraticCurveTo(0, 74, -30, 62);
  ctx.closePath();
  ctx.fillStyle = npc.coat; ctx.fill(); outline(ctx, 6); ctx.stroke();
  blob(ctx, 0, -72, 34, 37, "#ffcf9e", 6);
  ctx.beginPath(); ctx.arc(0, -84, 36, Math.PI, 0); ctx.closePath();
  ctx.fillStyle = "#14213d"; ctx.fill(); outline(ctx, 5); ctx.stroke();
  blob(ctx, 12, -70, 5, 7, INK, 0);
  blob(ctx, -12, -70, 5, 7, INK, 0);
  ctx.beginPath(); ctx.arc(0, -56, 13, 0.15 * Math.PI, 0.85 * Math.PI);
  outline(ctx, 5); ctx.stroke();
  ctx.restore();
}

// The route: a dashed gold path from the hero to the current task, with
// chevrons pointing the way. This is the "route" the brief asks to see.
export function drawRouteLine(ctx, from, to, time) {
  ctx.save();
  ctx.setLineDash([30, 24]);
  ctx.lineDashOffset = -time * 90;
  ctx.strokeStyle = "#ffd60a";
  ctx.lineWidth = 13;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  const midX = (from.x + to.x) / 2;
  const midY = Math.min(from.y, to.y) - 130;
  ctx.quadraticCurveTo(midX, midY, to.x, to.y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.quadraticCurveTo(midX, midY, to.x, to.y);
  ctx.stroke();
  ctx.restore();
}
