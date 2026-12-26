// Emberfall Vale v4 — the four composed scenes behind ?shot=cover|route|
// map|victory. Each is a full golden-hour frame of the same living valley:
// a named open world the hero crosses on foot and by skiff, lighting five
// beacons district by district. All painting is seeded and deterministic.

import { makeRng, clamp, lerp, mix, rgba, shade } from './rng.js';
import {
  W, H, brush, strokeField, blobPath, sky, clouds, birds, mountains,
  hillLayer, conifer, broadleaf, forest, lake, sea, house, town,
  beaconTower, road, heroBack, fox, skiff, roundPanel, text, textWidth,
  label, questHud, minimap, bottomBar, titleBlock, routeTrail, motes,
  foregroundFrame, grade,
} from './paint.js';

const SKY = { top: [112, 222, 234], mid: [200, 252, 240], low: [255, 232, 162] };

// ------------------------------------------------------------- 1 · cover

function cover(ctx, seed) {
  const rng = makeRng(seed * 7919 + 11);
  sky(ctx, rng, { ...SKY, horizon: 438, sunX: 968, sunY: 232, sunR: 44 });
  clouds(ctx, rng, 9, { yLo: 30, yHi: 210 });
  birds(ctx, rng, 16, 80, 250);

  // Far range washed in haze, then the great Sunspire in front of it.
  mountains(ctx, rng, 438, [
    { x: 120, h: 218, w: 520 },
    { x: 560, h: 262, w: 580 },
    { x: 1010, h: 226, w: 560 },
    { x: 1300, h: 196, w: 460 },
  ], { lit: [212, 238, 246], shadow: [112, 154, 212], haze: [206, 238, 228], hazeAlpha: 0.3 });
  mountains(ctx, rng, 452, [
    { x: 308, h: 332, w: 620 },
    { x: 742, h: 238, w: 500 },
  ], { lit: [216, 240, 248], shadow: [104, 146, 210], snowDepth: 0.48 });

  hillLayer(ctx, rng, 458, {
    amp: 34, top: [240, 254, 172], bottom: [170, 240, 134], warm: [250, 214, 104], strokes: 3400,
  });

  // Mirror Lake catching the sun, town on its western shore.
  lake(ctx, rng, 892, 552, 302, 84, { glitterX: 982 });
  // Patchwork farm fields between town and lake shore.
  for (const [fx, fy, fw, fh, fc] of [
    [640, 596, 150, 34, [246, 206, 96]], [806, 622, 170, 36, [150, 220, 104]],
    [470, 618, 140, 32, [170, 228, 110]], [1010, 600, 150, 32, [240, 196, 92]],
  ]) {
    ctx.save();
    ctx.translate(fx, fy);
    ctx.rotate(-0.04);
    ctx.fillStyle = rgba(fc, 0.5);
    ctx.beginPath();
    ctx.roundRect(-fw / 2, -fh / 2, fw, fh, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(120,140,60,0.55)';
    ctx.lineWidth = 2;
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(-fw / 2 + 6, i * fh / 7);
      ctx.lineTo(fw / 2 - 6, i * fh / 7);
      ctx.stroke();
    }
    ctx.restore();
  }
  town(ctx, rng, 428, 534, 214, 50, 42, 34, 72);
  beaconTower(ctx, rng, 588, 514, 132, true, { beam: false });
  forest(ctx, rng, { x: -30, y: 434, w: 310, h: 146 }, 78, 28, 80);
  forest(ctx, rng, { x: 1020, y: 432, w: 290, h: 92 }, 52, 24, 62);
  forest(ctx, rng, { x: 596, y: 466, w: 190, h: 64 }, 30, 20, 46);
  forest(ctx, rng, { x: 240, y: 560, w: 220, h: 80 }, 26, 26, 58);
  // Dock reaching into Mirror Lake with two moored skiffs.
  ctx.fillStyle = rgba([128, 92, 60]);
  ctx.beginPath();
  ctx.moveTo(612, 560);
  ctx.lineTo(726, 582);
  ctx.lineTo(722, 596);
  ctx.lineTo(608, 574);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(84,58,38,0.85)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 7; i++) {
    const t = i / 6;
    ctx.beginPath();
    ctx.moveTo(lerp(618, 720, t), lerp(562, 584, t));
    ctx.lineTo(lerp(618, 720, t), lerp(580, 600, t));
    ctx.stroke();
  }
  skiff(ctx, rng, 756, 600, 52, { dir: 1, wake: false });
  skiff(ctx, rng, 676, 626, 40, { dir: -1, wake: false });

  // ONE winding road from the viewer's feet to the beacon, gentle S-curve.
  road(ctx, rng, [
    [700, 742, 54], [648, 664, 38], [574, 602, 26], [526, 556, 17], [548, 522, 11], [584, 504, 7],
  ]);
  routeTrail(ctx, [[700, 724], [648, 664], [574, 602], [526, 556], [548, 522]], { phase: 4, glowWidth: 11, width: 3.6 });
  // Signpost where the road bends toward town.
  ctx.strokeStyle = rgba([96, 66, 42]);
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(486, 612);
  ctx.lineTo(486, 552);
  ctx.stroke();
  ctx.fillStyle = rgba([150, 104, 62]);
  ctx.beginPath();
  ctx.moveTo(486, 556);
  ctx.lineTo(540, 562);
  ctx.lineTo(552, 570);
  ctx.lineTo(540, 578);
  ctx.lineTo(486, 572);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = rgba([38, 128, 140]);
  ctx.beginPath();
  ctx.moveTo(486, 580);
  ctx.lineTo(442, 586);
  ctx.lineTo(432, 594);
  ctx.lineTo(442, 602);
  ctx.lineTo(486, 596);
  ctx.closePath();
  ctx.fill();

  // A second, distant beacon on the eastern shore.
  beaconTower(ctx, rng, 1152, 512, 104, true, { beam: false, banner: [38, 116, 122] });

  foregroundFrame(ctx, rng, { shoulderY: 624, leftReach: 372, rightReach: 196 });
  heroBack(ctx, rng, 218, 706, 336, { sway: 1 });
  fox(ctx, rng, 352, 708, 94, 1);
  motes(ctx, rng, 42, { x: 60, y: 380, w: 1160, h: 300 });

  titleBlock(ctx, 24, 22, 'EMBERFALL VALE', 'Light the five beacons of the vale');
  questHud(ctx, 948, 22, 'Light the Five Beacons', 'Next: Emberfall Beacon · 180 m', 1);
  label(ctx, 478, 138, 'Sunspire Peak', 'the high pass', { stem: 26 });
  label(ctx, 892, 470, 'Mirror Lake', 'skiff crossing', {});
  label(ctx, 404, 446, 'Emberfall Town', 'market & docks', {});
  label(ctx, 112, 376, 'Whisperwood', '', { size: 17 });
  minimap(ctx, rng, 1174, 588, 72, {});
  bottomBar(ctx, 'WASD walk · E board skiff · Click set waypoint · M map · Shift hurry',
    'Beacons 1/5 · Sun shards 12');
  grade(ctx, { vignette: 0.07 });
}

// ------------------------------------------------------------- 2 · route

function route(ctx, seed) {
  const rng = makeRng(seed * 104729 + 23);
  sky(ctx, rng, { ...SKY, horizon: 372, sunX: 1012, sunY: 198, sunR: 42 });
  clouds(ctx, rng, 8, { yLo: 28, yHi: 190 });
  birds(ctx, rng, 15, 72, 230);
  mountains(ctx, rng, 376, [
    { x: 220, h: 252, w: 560 },
    { x: 640, h: 196, w: 520 },
    { x: 1240, h: 168, w: 440 },
  ], { lit: [214, 238, 246], shadow: [108, 150, 212], haze: [208, 240, 230], hazeAlpha: 0.28 });
  hillLayer(ctx, rng, 384, {
    amp: 22, top: [238, 254, 170], bottom: [168, 238, 132], warm: [250, 214, 104], strokes: 1100,
  });

  sea(ctx, rng, 398, { glitterX: 1012 });
  // Mirrored peaks and the Gull tower shimmering in the strait.
  for (const [mx, mw, mh] of [[220, 420, 96], [640, 380, 72], [1240, 330, 62]]) {
    ctx.beginPath();
    ctx.moveTo(mx - mw / 2, 400);
    ctx.lineTo(mx, 400 + mh);
    ctx.lineTo(mx + mw / 2, 400);
    ctx.closePath();
    ctx.fillStyle = 'rgba(84,140,196,0.26)';
    ctx.fill();
  }
  for (let i = 0; i < 130; i++) {
    const t = rng.next();
    brush(ctx, 1006 + rng.range(-26, 26) * (0.4 + t), 520 + t * 150,
      rng.range(14, 44) * (0.5 + t), rng.range(2.6, 5), 0,
      rng.chance(0.5) ? [255, 224, 150] : [240, 236, 214], rng.range(0.3, 0.75) * (1 - t * 0.4));
  }

  // Emberfall headland on the left, town above its dock.
  ctx.save();
  blobPath(ctx, 128, 448, 300, 78, rng, 0.1);
  ctx.clip();
  const hg = ctx.createLinearGradient(0, 376, 0, 530);
  hg.addColorStop(0, rgba([168, 226, 108]));
  hg.addColorStop(1, rgba([74, 172, 88]));
  ctx.fillStyle = hg;
  ctx.fillRect(-180, 366, 620, 170);
  strokeField(ctx, rng, { x: -170, y: 376, w: 600, h: 150 }, 2400, (x, y, r) =>
    shade(mix([168, 226, 108], [74, 172, 88], clamp((y - 376) / 150, 0, 1)), r.range(-0.1, 0.15)),
  { lenLo: 12, lenHi: 36, widLo: 3.5, widHi: 8, angle: -0.1, spread: 0.3, alphaLo: 0.2, alphaHi: 0.5 });
  ctx.restore();
  blobPath(ctx, 128, 448, 300, 78, rng, 0.1);
  ctx.strokeStyle = 'rgba(248,228,170,0.9)';
  ctx.lineWidth = 5;
  ctx.stroke();
  forest(ctx, rng, { x: -20, y: 388, w: 190, h: 72 }, 40, 22, 58);
  forest(ctx, rng, { x: 250, y: 404, w: 130, h: 52 }, 18, 20, 44);
  town(ctx, rng, 196, 442, 162, 34, 30, 26, 54);
  // Wooden dock reaching into the strait.
  ctx.fillStyle = rgba([128, 92, 60]);
  ctx.beginPath();
  ctx.moveTo(330, 478);
  ctx.lineTo(452, 500);
  ctx.lineTo(446, 516);
  ctx.lineTo(326, 494);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(84,58,38,0.8)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 6; i++) {
    const t = i / 5;
    ctx.beginPath();
    ctx.moveTo(lerp(336, 448, t), lerp(480, 502, t));
    ctx.lineTo(lerp(336, 448, t), lerp(498, 520, t));
    ctx.stroke();
  }

  skiff(ctx, rng, 486, 540, 46, { dir: 1, wake: false });
  skiff(ctx, rng, 392, 556, 36, { dir: -1, wake: false });
  // Crates and barrels stacked on the dock.
  for (const [cx2, cy2] of [[356, 482], [382, 488], [368, 468]]) {
    ctx.fillStyle = rgba([164, 120, 78]);
    ctx.fillRect(cx2 - 11, cy2 - 11, 22, 22);
    ctx.strokeStyle = 'rgba(90,60,38,0.85)';
    ctx.lineWidth = 2;
    ctx.strokeRect(cx2 - 11, cy2 - 11, 22, 22);
  }

  // Gull Beacon on its rocky islet, beam lit, banner flying.
  ctx.save();
  blobPath(ctx, 992, 496, 196, 52, rng, 0.16);
  ctx.clip();
  const rg = ctx.createLinearGradient(0, 440, 0, 552);
  rg.addColorStop(0, rgba([176, 168, 146]));
  rg.addColorStop(1, rgba([84, 100, 104]));
  ctx.fillStyle = rg;
  ctx.fillRect(790, 436, 410, 124);
  strokeField(ctx, rng, { x: 796, y: 440, w: 396, h: 112 }, 1700, (x, y, r) =>
    shade(r.chance(0.3) ? [104, 128, 122] : [158, 152, 134], r.range(-0.26, 0.22)),
  { lenLo: 14, lenHi: 46, widLo: 5, widHi: 10, angle: 0.5, spread: 0.6, alphaLo: 0.24, alphaHi: 0.56 });
  // Grassy crown over the rock, wildflowers in it.
  strokeField(ctx, rng, { x: 820, y: 442, w: 350, h: 44 }, 900, (x, y, r) =>
    shade(mix([150, 222, 104], [76, 172, 88], clamp((y - 442) / 44, 0, 1)), r.range(-0.1, 0.16)),
  { lenLo: 11, lenHi: 32, widLo: 3.5, widHi: 7, angle: -0.15, spread: 0.35, alphaLo: 0.3, alphaHi: 0.62 });
  for (let i = 0; i < 60; i++) {
    ctx.fillStyle = rgba(rng.pick([[255, 214, 92], [255, 150, 130], [255, 252, 240]]), 0.95);
    ctx.beginPath();
    ctx.arc(992 + rng.range(-170, 170), 462 + rng.range(-14, 18), rng.range(1.8, 3.2), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  for (let i = 0; i < 26; i++) {
    brush(ctx, 992 + rng.range(-196, 196), 532 + rng.range(-8, 14), rng.range(18, 52),
      rng.range(4, 8), 0, [250, 252, 248], rng.range(0.4, 0.85));
  }
  forest(ctx, rng, { x: 830, y: 448, w: 140, h: 40 }, 22, 24, 54);
  forest(ctx, rng, { x: 1060, y: 452, w: 110, h: 36 }, 14, 22, 46);
  beaconTower(ctx, rng, 1006, 494, 238, true, { beam: true, beamTop: 6 });
  house(ctx, rng, 884, 492, 56, {});
  house(ctx, rng, 1128, 498, 50, {});
  house(ctx, rng, 940, 506, 38, {});

  // The hero's skiff under full sail, fox at the bow, wake astern.
  skiff(ctx, rng, 452, 592, 152, { dir: 1 });
  heroBack(ctx, rng, 512, 566, 158, { sway: 1 });
  fox(ctx, rng, 596, 566, 50, 1);

  // Glowing route across the water to the beacon islet.
  routeTrail(ctx, [[628, 618], [728, 592], [822, 556], [902, 522]], { phase: 8, glowWidth: 17 });
  motes(ctx, rng, 30, { x: 80, y: 330, w: 1120, h: 330 });

  // Foreground rocks and spray at the frame foot.
  for (const [rx, ry, rs] of [[60, 712, 150], [170, 726, 110], [1218, 714, 160]]) {
    blobPath(ctx, rx, ry, rs, rs * 0.42, rng, 0.2);
    ctx.fillStyle = rgba([62, 92, 92]);
    ctx.fill();
    for (let i = 0; i < 22; i++) {
      brush(ctx, rx + rng.range(-rs, rs), ry + rng.range(-rs * 0.3, rs * 0.2),
        rng.range(16, 48), rng.range(5, 10), rng.range(-0.4, 0.4),
        shade([92, 124, 118], rng.range(-0.2, 0.3)), rng.range(0.3, 0.65));
    }
    for (let i = 0; i < 14; i++) {
      brush(ctx, rx + rng.range(-rs * 0.9, rs * 0.9), ry - rs * rng.range(0.3, 0.44),
        rng.range(14, 40), rng.range(3.5, 7), 0, [250, 252, 248], rng.range(0.45, 0.9));
    }
  }

  titleBlock(ctx, 24, 22, 'THE BEACON STRAIT', 'Sail east to Gull Beacon');
  questHud(ctx, 948, 22, 'Light the Five Beacons', 'Gull Beacon ahead · 240 m', 2);
  label(ctx, 786, 240, 'Gull Beacon', '240 m · Beacon Coast', { stem: 30 });
  label(ctx, 196, 336, 'Emberfall Town', 'you sailed from here', {});
  label(ctx, 700, 438, 'Beacon Strait', '', { size: 16, alpha: 0.55 });
  minimap(ctx, rng, 106, 590, 72, {
    route: [[-0.62, 0.3], [-0.24, 0.42], [0.2, 0.3], [0.58, -0.05], [0.74, -0.4]],
    player: [-0.24, 0.42], heading: 1.1,
  });
  bottomBar(ctx, 'E step ashore · WASD steer the skiff · Click set waypoint · M map',
    'Beacons 2/5 · Wind fair · 240 m');
  grade(ctx, { vignette: 0.07 });
}

// --------------------------------------------------------------- 3 · map

// A small faceted peak for the parchment map, snow cap and all.
function miniPeak(ctx, rng, x, y, s) {
  ctx.beginPath();
  ctx.moveTo(x - s * 0.62, y);
  ctx.lineTo(x, y - s);
  ctx.lineTo(x + s * 0.62, y);
  ctx.closePath();
  ctx.fillStyle = rgba([140, 176, 218]);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x, y - s);
  ctx.lineTo(x + s * 0.62, y);
  ctx.lineTo(x + s * 0.08, y);
  ctx.closePath();
  ctx.fillStyle = rgba([206, 232, 242]);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - s * 0.24, y - s * 0.62);
  ctx.lineTo(x, y - s);
  ctx.lineTo(x + s * 0.24, y - s * 0.62);
  ctx.lineTo(x + s * 0.1, y - s * 0.52);
  ctx.lineTo(x, y - s * 0.62);
  ctx.lineTo(x - s * 0.12, y - s * 0.5);
  ctx.closePath();
  ctx.fillStyle = rgba([252, 253, 255]);
  ctx.fill();
  for (let i = 0; i < 18; i++) {
    brush(ctx, x + rng.range(-s * 0.4, s * 0.4), y - rng.range(0, s * 0.55),
      rng.range(8, 22), 3.4, rng.range(0.5, 1.1), shade([86, 118, 168], rng.range(-0.16, 0.2)), 0.55);
  }
  for (let i = 0; i < 10; i++) {
    brush(ctx, x + rng.range(-s * 0.55, s * 0.55), y - rng.range(0, s * 0.18),
      rng.range(7, 14), 4.5, rng.range(-0.4, 0.4), shade([52, 140, 92], rng.range(-0.1, 0.28)), 0.8);
  }
}

function mapScene(ctx, seed) {
  const rng = makeRng(seed * 15485863 + 37);
  // Parchment sheet with grain, stains and a double-ruled border.
  const pg = ctx.createLinearGradient(0, 0, W, H);
  pg.addColorStop(0, rgba([248, 232, 188]));
  pg.addColorStop(0.55, rgba([242, 216, 164]));
  pg.addColorStop(1, rgba([234, 200, 142]));
  ctx.fillStyle = pg;
  ctx.fillRect(0, 0, W, H);
  strokeField(ctx, rng, { x: 0, y: 0, w: W, h: H }, 5200, (x, y, r) =>
    shade(r.chance(0.2) ? [232, 198, 138] : [246, 224, 174], r.range(-0.08, 0.07)),
  { lenLo: 16, lenHi: 58, widLo: 4, widHi: 9, spread: 0.5, alphaLo: 0.16, alphaHi: 0.4 });
  for (let i = 0; i < 22; i++) {
    brush(ctx, rng.range(0, W), rng.range(0, H), rng.range(90, 260), rng.range(40, 110),
      rng.range(0, 3), [214, 176, 116], rng.range(0.08, 0.18));
  }

  ctx.save();
  ctx.beginPath();
  ctx.rect(34, 30, W - 68, H - 60);
  ctx.clip();

  // Land: golden-green terrain, textured, darker in the old forest.
  const lg = ctx.createLinearGradient(34, 30, W - 34, H - 30);
  lg.addColorStop(0, rgba([236, 252, 182]));
  lg.addColorStop(0.5, rgba([216, 248, 158]));
  lg.addColorStop(1, rgba([240, 218, 138]));
  ctx.fillStyle = lg;
  ctx.fillRect(34, 30, W - 68, H - 60);
  strokeField(ctx, rng, { x: 34, y: 30, w: W - 68, h: H - 60 }, 8200, (x, y, r) => {
    const forestT = clamp(1 - Math.hypot(x - 250, y - 520) / 330, 0, 1);
    const eastT = clamp(1 - Math.hypot(x - 820, y - 300) / 300, 0, 1);
    const base = mix(mix([224, 248, 162], [128, 214, 118], forestT * 0.85), [246, 214, 118], eastT * 0.45);
    return shade(r.chance(0.18) ? mix(base, [84, 184, 92], 0.55) : base, r.range(-0.09, 0.13));
  }, { lenLo: 11, lenHi: 38, widLo: 3.5, widHi: 8, angle: -0.15, spread: 0.4, alphaLo: 0.2, alphaHi: 0.5 });
  // Patchwork farm fields with furrow lines, south and centre of the vale.
  for (const [fx, fy, fw, fh, rot, fc] of [
    [420, 600, 170, 62, 0.06, [248, 210, 100]], [610, 618, 150, 56, -0.05, [158, 224, 104]],
    [330, 330, 130, 52, 0.1, [246, 200, 92]], [700, 470, 140, 54, 0.04, [172, 230, 110]],
    [860, 300, 110, 48, -0.08, [248, 214, 108]], [150, 640, 140, 50, -0.04, [166, 226, 106]],
    [560, 250, 120, 46, 0.07, [240, 204, 96]],
  ]) {
    ctx.save();
    ctx.translate(fx, fy);
    ctx.rotate(rot);
    ctx.fillStyle = rgba(fc, 0.45);
    ctx.beginPath();
    ctx.roundRect(-fw / 2, -fh / 2, fw, fh, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(122,138,58,0.6)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.lineWidth = 1.6;
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(-fw / 2 + 5, i * fh / 7.5);
      ctx.lineTo(fw / 2 - 5, i * fh / 7.5);
      ctx.stroke();
    }
    ctx.restore();
  }
  // Rolling hill arcs in the east so no quadrant sits empty.
  for (const [hx, hy, hr] of [[830, 210, 90], [760, 560, 80], [180, 250, 76], [660, 150, 70]]) {
    for (let i = 0; i < 4; i++) {
      ctx.strokeStyle = `rgba(110,168,84,${0.55 - i * 0.1})`;
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.arc(hx, hy + i * 13, hr - i * 16, Math.PI * 1.08, Math.PI * 1.92);
      ctx.stroke();
    }
    strokeField(ctx, rng, { x: hx - hr, y: hy - hr * 0.6, w: hr * 2, h: hr * 0.7 }, 260, (x, y, r) =>
      shade([150, 224, 110], r.range(-0.1, 0.16)),
    { lenLo: 10, lenHi: 28, widLo: 3, widHi: 6.5, angle: -0.2, spread: 0.4, alphaLo: 0.25, alphaHi: 0.55 });
  }

  // The sea along the east and south-east, wave-hatched.
  const seaShape = () => {
    ctx.beginPath();
    ctx.moveTo(896, 30);
    ctx.bezierCurveTo(1010, 170, 920, 300, 982, 430);
    ctx.bezierCurveTo(1030, 530, 1120, 590, 1246, 610);
    ctx.lineTo(1246, 690);
    ctx.lineTo(700, 690);
    ctx.bezierCurveTo(760, 620, 880, 600, 930, 520);
    ctx.bezierCurveTo(880, 420, 940, 300, 900, 180);
    ctx.bezierCurveTo(872, 110, 868, 60, 896, 30);
    ctx.closePath();
  };
  seaShape();
  const sg = ctx.createLinearGradient(860, 30, 1246, 690);
  sg.addColorStop(0, rgba([140, 244, 238]));
  sg.addColorStop(1, rgba([72, 216, 228]));
  ctx.fillStyle = sg;
  ctx.fill();
  ctx.save();
  seaShape();
  ctx.clip();
  strokeField(ctx, rng, { x: 840, y: 30, w: 406, h: 660 }, 3200, (x, y, r) =>
    shade(mix([140, 244, 238], [72, 216, 228], clamp((y - 30) / 660, 0, 1)), r.range(-0.05, 0.16)),
  { lenLo: 16, lenHi: 50, widLo: 3, widHi: 6.5, spread: 0.08, alphaLo: 0.22, alphaHi: 0.52 });
  ctx.strokeStyle = 'rgba(250,253,250,0.55)';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  for (let i = 0; i < 80; i++) {
    const wx = rng.range(940, 1220);
    const wy = rng.range(60, 660);
    ctx.beginPath();
    ctx.moveTo(wx - 13, wy);
    ctx.quadraticCurveTo(wx - 4, wy - 6, wx + 4, wy);
    ctx.quadraticCurveTo(wx + 11, wy + 5, wx + 18, wy - 1);
    ctx.stroke();
  }
  ctx.restore();
  seaShape();
  ctx.strokeStyle = 'rgba(238,214,150,0.95)';
  ctx.lineWidth = 7;
  ctx.stroke();
  seaShape();
  ctx.strokeStyle = 'rgba(122,92,58,0.65)';
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // Mirror Lake and the meandering river that feeds it from the peaks:
  // sandy bank under a turquoise ribbon, tight S-bends, foam flecks.
  const river = (pts, width) => {
    for (const [style, w] of [['rgba(238,214,150,0.95)', width + 7], ['rgba(52,200,218,0.95)', width], ['rgba(190,248,240,0.8)', width * 0.38]]) {
      ctx.strokeStyle = style;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = w;
      ctx.beginPath();
      pts.forEach(([x, y], i) => {
        if (i === 0) ctx.moveTo(x, y);
        else {
          const [px, py] = pts[i - 1];
          ctx.quadraticCurveTo(px, py, (px + x) / 2, (py + y) / 2);
        }
      });
      ctx.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]);
      ctx.stroke();
    }
  };
  river([[428, 204], [486, 226], [512, 258], [566, 262], [596, 292], [646, 300], [676, 322]], 9);
  river([[824, 352], [862, 392], [842, 438], [884, 478], [876, 522], [928, 556], [954, 570]], 8);
  river([[300, 196], [330, 248], [306, 300], [352, 344], [338, 396]], 6);
  lake(ctx, rng, 748, 336, 138, 54, { glitterX: 790, reflectPeaks: [[-0.3, 0.8], [0.3, 0.95]] });

  // Sunspire range across the north.
  const peaks = [
    [150, 196, 92], [252, 172, 118], [362, 188, 104], [468, 164, 128],
    [580, 184, 100], [682, 168, 112], [786, 190, 88],
  ];
  for (const [px, py, ps] of peaks) miniPeak(ctx, rng, px, py, ps);
  // Second, lower foothill row in front of the great range.
  for (const [px, py, ps] of [[196, 226, 62], [310, 214, 72], [420, 228, 60], [532, 212, 70], [640, 226, 58], [742, 218, 64], [836, 232, 54]]) {
    miniPeak(ctx, rng, px, py, ps);
  }

  // Whisperwood: dense painted forest in the south-west, plus clusters
  // filling the east, the lake shore and the southern meadow.
  forest(ctx, rng, { x: 60, y: 420, w: 350, h: 210 }, 240, 17, 38, { pineRatio: 0.6 });
  forest(ctx, rng, { x: 560, y: 448, w: 230, h: 130 }, 96, 15, 32, { pineRatio: 0.7 });
  forest(ctx, rng, { x: 110, y: 246, w: 220, h: 96 }, 80, 15, 30, { pineRatio: 0.8 });
  forest(ctx, rng, { x: 780, y: 120, w: 130, h: 110 }, 54, 15, 30, { pineRatio: 0.72 });
  forest(ctx, rng, { x: 880, y: 420, w: 120, h: 90 }, 44, 15, 30, { pineRatio: 0.65 });
  forest(ctx, rng, { x: 620, y: 360, w: 110, h: 60 }, 34, 14, 26, { pineRatio: 0.6 });
  forest(ctx, rng, { x: 380, y: 540, w: 180, h: 70 }, 48, 14, 28, { pineRatio: 0.55 });

  // Settlements as clusters of real little houses, east coast included.
  town(ctx, rng, 478, 452, 92, 38, 26, 22, 40);
  town(ctx, rng, 884, 540, 62, 28, 16, 20, 36);
  town(ctx, rng, 640, 252, 48, 18, 11, 17, 29);
  town(ctx, rng, 1010, 500, 46, 30, 12, 18, 32);
  town(ctx, rng, 250, 560, 56, 24, 12, 18, 32);
  town(ctx, rng, 800, 170, 40, 16, 8, 16, 26);

  // The five beacons.
  beaconTower(ctx, rng, 252, 486, 66, true, {});
  beaconTower(ctx, rng, 478, 398, 72, true, {});
  beaconTower(ctx, rng, 502, 146, 62, false, {});
  beaconTower(ctx, rng, 748, 262, 64, false, {});
  beaconTower(ctx, rng, 1046, 452, 84, false, { banner: [38, 116, 122] });

  // Gold route threading every district, ending at Gull Beacon.
  const routePts = [
    [252, 486], [360, 500], [478, 452], [540, 380], [640, 330],
    [700, 392], [800, 470], [884, 528], [962, 500], [1046, 452],
  ];
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(255,180,70,0.4)';
  ctx.lineWidth = 13;
  ctx.beginPath();
  routePts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.stroke();
  ctx.strokeStyle = 'rgba(196,84,44,0.95)';
  ctx.lineWidth = 4.4;
  ctx.setLineDash([13, 10]);
  ctx.beginPath();
  routePts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.stroke();
  ctx.setLineDash([]);
  for (const [x, y] of routePts) {
    ctx.fillStyle = '#fff3d0';
    ctx.strokeStyle = 'rgba(150,84,40,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  // YOU, standing by your skiff on the lake's west shore.
  skiff(ctx, rng, 648, 372, 44, { dir: 1, wake: false });
  heroBack(ctx, rng, 596, 396, 62, { spear: false });
  fox(ctx, rng, 634, 398, 30, 1);
  label(ctx, 612, 318, 'YOU', 'skiff moored here', { size: 17 });

  ctx.restore(); // un-clip the sheet interior

  // District labels with sublabels, kept clear of the route line.
  label(ctx, 612, 70, 'Sunspire Peaks', 'beacon 3 · the high pass', {});
  label(ctx, 232, 404, 'Whisperwood', 'beacon 1 · old forest', {});
  label(ctx, 478, 528, 'Emberfall Town', 'beacon 2 · market & docks', {});
  label(ctx, 748, 424, 'Mirror Lake', 'beacon 4 · skiff crossing', {});
  label(ctx, 1064, 352, 'Beacon Coast', 'beacon 5 · Gull Beacon', {});

  // Title cartouche, compass rose, legend and scale.
  titleBlock(ctx, 52, 48, 'EMBERFALL VALE', 'Chart of the five beacons');
  const compass = (cx, cy, r) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(248,236,200,0.88)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(122,92,58,0.9)';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const long = i % 2 === 0;
      const len = long ? r * 0.88 : r * 0.55;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a + 0.16) * r * 0.14, Math.sin(a + 0.16) * r * 0.14);
      ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
      ctx.lineTo(Math.cos(a - 0.16) * r * 0.14, Math.sin(a - 0.16) * r * 0.14);
      ctx.closePath();
      ctx.fillStyle = i === 0 ? 'rgba(196,64,52,0.95)' : 'rgba(70,96,104,0.9)';
      ctx.fill();
    }
    ctx.restore();
    text(ctx, 'N', cx, cy - r - 14, { size: 17, align: 'center', color: '#5a4028', shadow: false });
  };
  compass(1158, 118, 46);

  roundPanel(ctx, 52, 548, 252, 126, 12, 0.54);
  text(ctx, 'LEGEND', 72, 572, { size: 13, color: '#ffc456' });
  const legendRows = [
    ['#ffc456', 'Beacon (lit / unlit)'],
    ['#c4542c', 'Your route east'],
    ['#54bac6', 'Water — sail the skiff'],
    ['#5a9a58', 'Forest & meadow'],
  ];
  legendRows.forEach(([color, str], i) => {
    const ly = 596 + i * 21;
    ctx.save();
    ctx.translate(80, ly);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = color;
    ctx.fillRect(-5, -5, 10, 10);
    ctx.restore();
    text(ctx, str, 98, ly, { size: 14.5, weight: 400, color: '#eef4e2' });
  });

  // Scale bar.
  const sx = 980;
  const sy = 656;
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(70,52,36,0.92)' : 'rgba(248,236,200,0.95)';
    ctx.fillRect(sx + i * 52, sy, 52, 9);
    ctx.strokeStyle = 'rgba(70,52,36,0.9)';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(sx + i * 52, sy, 52, 9);
  }
  text(ctx, '0', sx, sy - 13, { size: 13, align: 'center', color: '#5a4028', shadow: false });
  text(ctx, '500 m', sx + 104, sy - 13, { size: 13, align: 'center', color: '#5a4028', shadow: false });
  text(ctx, '1 km', sx + 208, sy - 13, { size: 13, align: 'center', color: '#5a4028', shadow: false });

  // Aged parchment vignette darkening toward the sheet edges.
  const pv = ctx.createRadialGradient(W / 2, H / 2, H * 0.34, W / 2, H / 2, H * 0.92);
  pv.addColorStop(0, 'rgba(122,84,40,0)');
  pv.addColorStop(1, 'rgba(122,84,40,0.18)');
  ctx.fillStyle = pv;
  ctx.fillRect(0, 0, W, H);

  // Border rules and corner flourishes, drawn last so they sit on top.
  ctx.strokeStyle = 'rgba(122,92,58,0.95)';
  ctx.lineWidth = 3.4;
  ctx.strokeRect(34, 30, W - 68, H - 60);
  ctx.lineWidth = 1.4;
  ctx.strokeRect(44, 40, W - 88, H - 80);
  for (const [cx, cy] of [[34, 30], [W - 34, 30], [34, H - 30], [W - 34, H - 30]]) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = 'rgba(196,120,52,0.95)';
    ctx.fillRect(-7, -7, 14, 14);
    ctx.restore();
  }
  grade(ctx, { vignette: 0.07 });
}

// ----------------------------------------------------------- 4 · victory

function victory(ctx, seed) {
  const rng = makeRng(seed * 32452843 + 53);
  sky(ctx, rng, {
    top: [118, 224, 236], mid: [206, 252, 242], low: [255, 228, 152],
    horizon: 478, sunX: 640, sunY: 336, sunR: 56,
  });
  clouds(ctx, rng, 8, { yLo: 30, yHi: 210, warm: [255, 228, 196], cool: [168, 202, 210] });
  birds(ctx, rng, 11, 70, 250);
  mountains(ctx, rng, 474, [
    { x: 170, h: 252, w: 560 },
    { x: 640, h: 206, w: 640 },
    { x: 1110, h: 246, w: 560 },
  ], { lit: [216, 240, 248], shadow: [106, 148, 210], haze: [214, 242, 232], hazeAlpha: 0.26 });
  hillLayer(ctx, rng, 478, {
    amp: 30, top: [242, 254, 174], bottom: [172, 242, 136], warm: [252, 218, 108], strokes: 3200,
  });

  town(ctx, rng, 292, 556, 168, 40, 36, 26, 56);
  town(ctx, rng, 992, 556, 168, 40, 36, 26, 56);
  town(ctx, rng, 640, 540, 200, 30, 18, 22, 44);
  forest(ctx, rng, { x: -20, y: 464, w: 210, h: 122 }, 64, 24, 66);
  forest(ctx, rng, { x: 1090, y: 464, w: 210, h: 122 }, 64, 24, 66);
  forest(ctx, rng, { x: 420, y: 478, w: 180, h: 70 }, 34, 20, 48);
  forest(ctx, rng, { x: 700, y: 478, w: 180, h: 70 }, 34, 20, 48);
  lake(ctx, rng, 640, 624, 420, 76, { glitterX: 640 });
  // Tower reflections shimmering down the lake surface.
  for (const tx of [148, 372, 640, 908, 1132]) {
    for (let i = 0; i < 46; i++) {
      const t = rng.next();
      brush(ctx, tx + rng.range(-20, 20) * (0.4 + t), 592 + t * 96,
        rng.range(12, 40) * (0.5 + t), rng.range(2.4, 4.6), 0,
        rng.chance(0.55) ? [255, 226, 152] : [244, 238, 216], rng.range(0.3, 0.72) * (1 - t * 0.35));
    }
  }

  // All five beacons lit, each its own height, girth and banner colour,
  // beams spearing into the dawn with ember particles.
  const towers = [
    [148, 572, 158, 0.82, [38, 128, 140]], [372, 596, 208, 1.14, [214, 72, 44]],
    [640, 602, 238, 0.96, [240, 178, 64]], [908, 592, 192, 1.26, [148, 70, 110]],
    [1132, 568, 146, 0.88, [196, 64, 52]],
  ];
  for (const [tx, ty, ts, wm, banner] of towers) {
    beaconTower(ctx, rng, tx, ty, ts, true, { beam: true, beamTop: -30, wMul: wm, banner });
  }

  foregroundFrame(ctx, rng, { shoulderY: 640, leftReach: 250, rightReach: 250 });
  heroBack(ctx, rng, 640, 714, 318, { armUp: true, sway: 1 });
  fox(ctx, rng, 768, 712, 88, -1);
  motes(ctx, rng, 70, { x: 40, y: 260, w: 1200, h: 420 });

  titleBlock(ctx, 24, 22, 'EMBERFALL VALE', 'Dawn after the fifth beacon');
  // Results panel: slim, dark, readable — never washed white.
  const px = 872;
  const py = 22;
  const pw = 384;
  const ph = 212;
  roundPanel(ctx, px, py, pw, ph, 16, 0.6);
  text(ctx, 'VALE RESTORED', px + 26, py + 38, { size: 32, color: '#ffffff' });
  ctx.fillStyle = 'rgba(255,196,86,0.92)';
  ctx.fillRect(px + 27, py + 60, 196, 3);
  const rows = [
    ['Beacons lit', '5 / 5'],
    ['Sun shards gathered', '24 / 24'],
    ['Crossing', 'on foot + by skiff'],
    ['Vale time', '18:42 · Rank S'],
  ];
  rows.forEach(([k, v], i) => {
    const ry = py + 92 + i * 30;
    text(ctx, k, px + 26, ry, { size: 16.5, weight: 400, color: '#cfe8e2' });
    text(ctx, v, px + pw - 26, ry, { size: 17.5, align: 'right', color: '#ffd98f' });
  });

  const districtLabels = [
    [148, 392, 'Whisperwood'], [372, 362, 'Emberfall'], [640, 338, 'Sunspire'],
    [908, 374, 'Mirror Lake'], [1132, 396, 'Beacon Coast'],
  ];
  for (const [lx, ly, name] of districtLabels) label(ctx, lx, ly, name, '', { size: 16, alpha: 0.62 });

  bottomBar(ctx, 'R walk the vale again · M chart · WASD explore the restored vale',
    'Beacons 5/5 · The vale is lit');
  grade(ctx, { vignette: 0.07 });
}

// ------------------------------------------------------------------ entry

export const SHOT_NAMES = ['cover', 'route', 'map', 'victory'];

export function drawScene(ctx, name, seed = 7) {
  ctx.clearRect(0, 0, W, H);
  if (name === 'route') route(ctx, seed);
  else if (name === 'map') mapScene(ctx, seed);
  else if (name === 'victory') victory(ctx, seed);
  else cover(ctx, seed);
}
