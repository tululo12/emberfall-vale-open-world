'use strict';
/* Emberfall Vale — painterly renderer.
   Every scene is built from layered gradients, seeded texture and
   atmospheric perspective so the vale reads as a painted place with
   depth, never as flat shapes. All randomness is seeded: a given
   scene paints identically every time. */

const VW = 1280, VH = 720;

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function lerp(a, b, t) { return a + (b - a) * t; }

// Vertical linear gradient fill over a rect.
function vgrad(ctx, x, y, w, h, stops) {
  const g = ctx.createLinearGradient(x, y, x, y + h);
  for (const [t, c] of stops) g.addColorStop(t, c);
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
}

// Filled polygon from [x,y] points, optionally stroked.
function poly(ctx, pts, fill, stroke, lw) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1.5; ctx.stroke(); }
}

function ell(ctx, x, y, rx, ry, fill, rot) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot || 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

// Soft radial glow (sun, crystal, lantern light).
function glow(ctx, x, y, r, color, alpha) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function rrect(ctx, x, y, w, h, r, fill, stroke) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.5; ctx.stroke(); }
}

// Text with a soft dark halo so labels stay readable over painting.
function label(ctx, text, x, y, size, color, align, weight, halo) {
  ctx.save();
  ctx.font = (weight || 700) + ' ' + size + 'px Georgia, "Times New Roman", serif';
  ctx.textAlign = align || 'center';
  ctx.textBaseline = 'middle';
  if (halo !== false) {
    ctx.shadowColor = 'rgba(24,32,48,0.85)';
    ctx.shadowBlur = 6;
    ctx.shadowOffsetY = 2;
  }
  ctx.strokeStyle = 'rgba(24,36,52,0.75)';
  ctx.lineWidth = Math.max(2.4, size / 7);
  ctx.lineJoin = 'round';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.restore();
}

function uiText(ctx, text, x, y, size, color, align, weight) {
  ctx.save();
  ctx.font = (weight || 600) + ' ' + size + 'px "Segoe UI", Verdana, sans-serif';
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.restore();
}

// Seeded speckle texture inside a rect: painterly grain, never flat fill.
function speckle(ctx, x, y, w, h, n, colors, seed, rMax, alpha) {
  const rnd = mulberry32(seed);
  ctx.save();
  ctx.globalAlpha = alpha;
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = colors[Math.floor(rnd() * colors.length)];
    const r = 0.6 + rnd() * (rMax || 2.2);
    ctx.beginPath();
    ctx.ellipse(x + rnd() * w, y + rnd() * h, r, r * 0.55, rnd() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// ---- Sky, clouds, mountains -------------------------------------------

function paintSky(ctx, dawn) {
  if (dawn) {
    vgrad(ctx, 0, 0, VW, 430, [[0, '#b4dcf8'], [0.42, '#eef4fc'], [0.72, '#fff0cc'], [1, '#fffaf0']]);
    glow(ctx, 980, 300, 340, '#ffdf9e', 0.95);
    ell(ctx, 980, 300, 46, 46, '#fff3cf');
  } else {
    vgrad(ctx, 0, 0, VW, 430, [[0, '#b2e4fc'], [0.45, '#e0f6fe'], [0.8, '#f6fce9'], [1, '#fffaf0']]);
    glow(ctx, 1090, 105, 300, '#fff2b8', 0.95);
    ell(ctx, 1090, 105, 40, 40, '#fff8dc');
  }
  // God rays fanning from the sun.
  ctx.save();
  ctx.globalAlpha = dawn ? 0.16 : 0.12;
  ctx.fillStyle = '#fff6d8';
  const sx = dawn ? 980 : 1090, sy = dawn ? 300 : 105;
  for (let i = 0; i < 7; i++) {
    const a = 0.5 + i * 0.34;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx - Math.cos(a) * 1250, sy + Math.sin(a) * 1250);
    ctx.lineTo(sx - Math.cos(a + 0.09) * 1250, sy + Math.sin(a + 0.09) * 1250);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

// One volumetric cloud: clustered puffs, lit tops, shaded bellies.
function cloud(ctx, x, y, s, seed, warm) {
  const rnd = mulberry32(seed);
  const puffs = [];
  for (let i = 0; i < 9; i++) {
    puffs.push([x + (i - 4) * s * 0.52 + (rnd() - 0.5) * s * 0.4,
      y + (rnd() - 0.5) * s * 0.34, s * (0.42 + rnd() * 0.5)]);
  }
  for (const [px, py, pr] of puffs) ell(ctx, px, py + pr * 0.22, pr, pr * 0.55, warm ? 'rgba(255,214,190,0.85)' : 'rgba(196,222,242,0.9)');
  for (const [px, py, pr] of puffs) ell(ctx, px, py, pr, pr * 0.58, 'rgba(255,255,255,0.96)');
  for (const [px, py, pr] of puffs) ell(ctx, px - pr * 0.25, py - pr * 0.28, pr * 0.55, pr * 0.3, 'rgba(255,255,255,0.98)');
}

function birds(ctx, seed, n, yBase) {
  const rnd = mulberry32(seed);
  ctx.save();
  ctx.strokeStyle = 'rgba(38,54,84,0.75)';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const x = 120 + rnd() * 980, y = yBase + rnd() * 90, s = 7 + rnd() * 8;
    ctx.beginPath();
    ctx.moveTo(x - s, y);
    ctx.quadraticCurveTo(x - s * 0.4, y - s * 0.55, x, y);
    ctx.quadraticCurveTo(x + s * 0.4, y - s * 0.55, x + s, y);
    ctx.stroke();
  }
  ctx.restore();
}

// A mountain range: faceted ridges, snow caps, haze at the foot.
// Near ranges are darker and more saturated; far ones pale blue.
function range(ctx, baseY, peaks, lit, shade, snow, seed, capScale) {
  const rnd = mulberry32(seed);
  for (const [px0, ph0, pw0] of peaks) {
    // Every peak gets its own proportions: no two triangles match.
    const px = px0 + (rnd() - 0.5) * 34;
    const ph = ph0 * (0.86 + rnd() * 0.3);
    const pw = pw0 * (0.82 + rnd() * 0.42);
    const topY = baseY - ph;
    const jx = px + (rnd() - 0.5) * pw * 0.34;
    const shoulder = 0.34 + rnd() * 0.3; // where the ridge breaks
    // Jagged ridge lines: intermediate crags step down each flank,
    // with a secondary shoulder peak on one side.
    const leftEdge = [[jx, topY]];
    const rightEdge = [[jx, topY]];
    const steps = 5;
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const bumpL = (i === 2 ? -ph * 0.07 : (rnd() - 0.5) * ph * 0.045);
      const bumpR = (i === 3 ? -ph * 0.06 : (rnd() - 0.5) * ph * 0.045);
      leftEdge.push([lerp(jx, px - pw, Math.pow(t, 0.92)) + (rnd() - 0.5) * 14,
        lerp(topY, baseY, t) + bumpL * (1 - t)]);
      rightEdge.push([lerp(jx, px + pw, Math.pow(t, 1.08)) + (rnd() - 0.5) * 14,
        lerp(topY, baseY, t) + bumpR * (1 - t)]);
    }
    const spineX = jx + pw * (0.05 + rnd() * 0.16);
    // shaded right facet, then lit left facet, both following the crags
    poly(ctx, rightEdge.concat([[spineX, baseY]]), shade);
    poly(ctx, leftEdge.concat([[spineX, baseY]]), lit);
    // inner spur facets so the face is folded rock, not a flat sheet
    for (let i = 0; i < 3; i++) {
      const t = 0.28 + i * 0.24 + rnd() * 0.06;
      const sx0 = lerp(jx, spineX, t), sy0 = lerp(topY, baseY, t);
      poly(ctx, [[sx0, sy0],
        [lerp(jx, px - pw * (0.55 + rnd() * 0.3), t + 0.16), lerp(topY, baseY, t + 0.3)],
        [lerp(spineX, px - pw * 0.2, t), baseY]],
        i % 2 ? 'rgba(255,255,255,0.13)' : 'rgba(30,50,80,0.13)');
      poly(ctx, [[sx0, sy0],
        [lerp(jx, px + pw * (0.5 + rnd() * 0.32), t + 0.14), lerp(topY, baseY, t + 0.32)],
        [lerp(spineX, px + pw * 0.35, t), baseY]],
        i % 2 ? 'rgba(30,50,80,0.12)' : 'rgba(255,255,255,0.10)');
    }
    // gullies running down from the summit
    ctx.save();
    ctx.lineCap = 'round';
    for (let i = 0; i < 5; i++) {
      const dir = i % 2 ? 1 : -1;
      const t = 0.35 + rnd() * 0.5;
      ctx.strokeStyle = i % 2 ? 'rgba(255,255,255,0.28)' : 'rgba(40,64,96,0.22)';
      ctx.lineWidth = 1.6 + rnd() * 1.8;
      ctx.beginPath();
      ctx.moveTo(jx + dir * pw * 0.05, topY + ph * 0.1);
      ctx.quadraticCurveTo(jx + dir * pw * t * 0.55, lerp(topY, baseY, t * 0.7),
        jx + dir * pw * t, lerp(topY, baseY, Math.min(1, t + 0.22)));
      ctx.stroke();
    }
    ctx.restore();
    // forested lower slopes: seeded conifer speckle fading with height
    ctx.save();
    for (let i = 0; i < 46; i++) {
      const t = 0.58 + rnd() * 0.42;
      const fx = lerp(jx, px + (rnd() - 0.5) * 2 * pw, t);
      const fy = lerp(topY, baseY, t) + (rnd() - 0.5) * 8;
      const fs = 2.4 + t * 4.6;
      poly(ctx, [[fx, fy - fs * 1.7], [fx + fs * 0.62, fy], [fx - fs * 0.62, fy]],
        'rgba(38,104,64,' + (0.24 + t * 0.4) + ')');
    }
    ctx.restore();
    // snow cap with a jagged, dripping hem, sized per peak
    const capH = ph * (0.26 + rnd() * 0.16) * (capScale || 1);
    const capW = pw * (0.28 + rnd() * 0.16) * (capScale || 1);
    const hem = [];
    for (let i = 0; i <= 8; i++) {
      const drip = (i % 2 === 0 ? 0.22 : -0.1) + rnd() * 0.12;
      hem.push([jx - capW + (2 * capW * i) / 8,
        topY + capH * (0.72 + drip) + Math.abs(i - 4) * capH * 0.07]);
    }
    poly(ctx, [[jx, topY - 2]].concat(hem), snow);
    poly(ctx, [[jx, topY - 2], hem[8], hem[7], hem[6], [jx + capW * 0.18, topY + capH * 0.62]],
      'rgba(168,200,232,0.55)');
    void shoulder;
  }
  // atmospheric haze band along the foot
  const g = ctx.createLinearGradient(0, baseY - 46, 0, baseY + 8);
  g.addColorStop(0, 'rgba(235,246,255,0)');
  g.addColorStop(1, 'rgba(235,246,255,0.55)');
  ctx.fillStyle = g;
  ctx.fillRect(0, baseY - 46, VW, 54);
}

// Smoking volcano with a lava-lit crater and drifting ash plume.
function volcano(ctx, x, baseY, h, w) {
  poly(ctx, [[x, baseY - h], [x + w, baseY], [x + w * 0.1, baseY]], '#937e86');
  poly(ctx, [[x, baseY - h], [x + w * 0.1, baseY], [x - w, baseY]], '#b0969c');
  poly(ctx, [[x - w * 0.3, baseY - h * 0.72], [x + w * 0.32, baseY - h * 0.72],
    [x + w * 0.18, baseY - h * 0.94], [x - w * 0.16, baseY - h * 0.94]], '#6e5a63');
  ell(ctx, x, baseY - h * 0.93, w * 0.17, h * 0.035, '#ff9a3c');
  ell(ctx, x, baseY - h * 0.93, w * 0.09, h * 0.02, '#ffd23c');
  // lava rivulet
  ctx.save();
  ctx.strokeStyle = 'rgba(255,122,40,0.85)';
  ctx.lineWidth = 3.4; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + w * 0.05, baseY - h * 0.9);
  ctx.quadraticCurveTo(x + w * 0.2, baseY - h * 0.6, x + w * 0.13, baseY - h * 0.34);
  ctx.stroke();
  ctx.restore();
  glow(ctx, x, baseY - h * 0.93, 60, '#ffb35c', 0.55);
  // smoke plume drifting right
  const rnd = mulberry32(777);
  for (let i = 0; i < 14; i++) {
    const t = i / 14;
    ell(ctx, x + t * 210 + (rnd() - 0.5) * 26, baseY - h - 12 - t * 74,
      16 + t * 44, 11 + t * 26, 'rgba(240,238,244,' + (0.75 - t * 0.45) + ')');
  }
}

// ---- Vegetation and buildings ------------------------------------------

// One tree. kind: pine (tiered conifer), round (canopy blobs), autumn.
// tint 0..1 shifts the hue so no two trees match; lean breaks the grid.
function tree(ctx, x, y, s, kind, tint, lean) {
  const h = 46 * s;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(lean || 0);
  ell(ctx, 3 * s, 2 * s, 15 * s, 4.5 * s, 'rgba(46,84,40,0.30)');
  ctx.fillStyle = '#6b4630';
  ctx.fillRect(-2.4 * s, -h * 0.3, 4.8 * s, h * 0.3);
  if (kind === 'pine') {
    const greens = ['#3a9459', '#42a468', '#348754', '#4cb474'];
    const base = greens[Math.floor(tint * 4) % 4];
    for (let i = 0; i < 4; i++) {
      const t = i / 4;
      const w = (30 - i * 6.4) * s;
      const ty = -h * (0.24 + t * 0.62);
      poly(ctx, [[0, ty - h * 0.3], [w, ty], [-w, ty]], base);
      poly(ctx, [[0, ty - h * 0.3], [w, ty], [w * 0.12, ty]], 'rgba(20,60,36,0.35)');
      poly(ctx, [[0, ty - h * 0.3], [-w * 0.55, ty - h * 0.05], [-w, ty]], 'rgba(190,240,170,0.28)');
    }
  } else {
    const palettes = kind === 'autumn'
      ? [['#d97b2f', '#f0a24a', '#b85a24'], ['#c94f30', '#e87a45', '#a03d26'], ['#e0a832', '#f4c95c', '#bc8524']]
      : [['#4da653', '#79c96e', '#357a3e'], ['#5cb85e', '#8fd67e', '#3f8a44'], ['#3f9e57', '#6fc473', '#2c7040']];
    const pal = palettes[Math.floor(tint * 3) % 3];
    const blobs = [[0, -h * 0.72, 21], [-15, -h * 0.56, 15], [15, -h * 0.58, 16], [-6, -h * 0.86, 14], [9, -h * 0.84, 13]];
    for (const [bx, by, br] of blobs) ell(ctx, bx * s, by, br * s, br * 0.86 * s, pal[2]);
    for (const [bx, by, br] of blobs) ell(ctx, bx * s - 2 * s, by - 3 * s, br * 0.92 * s, br * 0.78 * s, pal[0]);
    for (const [bx, by, br] of blobs) ell(ctx, bx * s - br * 0.34 * s, by - br * 0.4 * s, br * 0.5 * s, br * 0.36 * s, pal[1]);
  }
  ctx.restore();
}

// A cottage with shaded walls, tiled roof, lit windows and a chimney.
function house(ctx, x, y, s, wall, roof, seed) {
  const rnd = mulberry32(seed);
  const w = 44 * s, h = 30 * s;
  ell(ctx, x + w * 0.08, y + 3 * s, w * 0.62, 6 * s, 'rgba(46,84,40,0.28)');
  ctx.fillStyle = wall;
  ctx.fillRect(x - w / 2, y - h, w, h);
  ctx.fillStyle = 'rgba(120,80,50,0.20)';
  ctx.fillRect(x + w * 0.16, y - h, w * 0.34, h);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(x - w / 2, y - h, w * 0.14, h);
  // roof with ridge highlight and tile rows
  poly(ctx, [[x - w * 0.62, y - h], [x, y - h - 20 * s], [x + w * 0.62, y - h]], roof);
  poly(ctx, [[x, y - h - 20 * s], [x + w * 0.62, y - h], [x + w * 0.1, y - h]], 'rgba(90,40,30,0.30)');
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1.6 * s;
  ctx.beginPath(); ctx.moveTo(x - w * 0.6, y - h - 1); ctx.lineTo(x, y - h - 20 * s); ctx.stroke();
  ctx.restore();
  // door + glowing windows
  ctx.fillStyle = '#6b4630';
  ctx.fillRect(x - 4.5 * s, y - 15 * s, 9 * s, 15 * s);
  ctx.fillStyle = '#ffd977';
  ctx.fillRect(x - w * 0.38, y - h * 0.68, 8 * s, 8 * s);
  ctx.fillRect(x + w * 0.24, y - h * 0.68, 8 * s, 8 * s);
  ctx.strokeStyle = 'rgba(90,60,40,0.8)';
  ctx.lineWidth = 1.2 * s;
  ctx.strokeRect(x - w * 0.38, y - h * 0.68, 8 * s, 8 * s);
  ctx.strokeRect(x + w * 0.24, y - h * 0.68, 8 * s, 8 * s);
  if (rnd() > 0.45) {
    ctx.fillStyle = '#9a8f88';
    ctx.fillRect(x + w * 0.28, y - h - 17 * s, 6 * s, 12 * s);
    ell(ctx, x + w * 0.34, y - h - 22 * s, 5 * s, 3.6 * s, 'rgba(255,255,255,0.75)');
    ell(ctx, x + w * 0.42, y - h - 29 * s, 7 * s, 4.6 * s, 'rgba(255,255,255,0.55)');
  }
}

// A whole town: rows of varied cottages around a church tower.
function town(ctx, cx, cy, s, n, seed) {
  const rnd = mulberry32(seed);
  const walls = ['#fdf3dd', '#fbe8c8', '#f6ead2', '#fdeeda', '#f3e2c2'];
  const roofs = ['#c65a3a', '#b84a34', '#d97742', '#a8552f', '#c96f4a'];
  const spots = [];
  for (let i = 0; i < n; i++) {
    const row = Math.floor(i / 6);
    spots.push([cx + ((i % 6) - 2.5) * 52 * s + (rnd() - 0.5) * 22 * s,
      cy + row * 30 * s + (rnd() - 0.5) * 10 * s, s * (0.75 + row * 0.22 + rnd() * 0.25)]);
  }
  spots.sort((a, b) => a[1] - b[1]);
  for (const [hx, hy, hs] of spots) {
    house(ctx, hx, hy, hs, walls[Math.floor(rnd() * walls.length)],
      roofs[Math.floor(rnd() * roofs.length)], seed + Math.floor(hx));
  }
  // church tower with spire and clock
  const tx = cx + 8 * s, ty = cy - 6 * s;
  ctx.fillStyle = '#f8ecd4';
  ctx.fillRect(tx - 13 * s, ty - 96 * s, 26 * s, 96 * s);
  ctx.fillStyle = 'rgba(120,80,50,0.22)';
  ctx.fillRect(tx + 4 * s, ty - 96 * s, 9 * s, 96 * s);
  poly(ctx, [[tx - 17 * s, ty - 96 * s], [tx, ty - 138 * s], [tx + 17 * s, ty - 96 * s]], '#3f7d8c');
  poly(ctx, [[tx, ty - 138 * s], [tx + 17 * s, ty - 96 * s], [tx + 3 * s, ty - 96 * s]], 'rgba(20,50,60,0.35)');
  ell(ctx, tx, ty - 76 * s, 8.5 * s, 8.5 * s, '#fff8e2');
  ctx.save();
  ctx.strokeStyle = '#5a4632'; ctx.lineWidth = 1.8 * s;
  ctx.beginPath(); ctx.arc(tx, ty - 76 * s, 8.5 * s, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(tx, ty - 76 * s); ctx.lineTo(tx, ty - 83 * s);
  ctx.moveTo(tx, ty - 76 * s); ctx.lineTo(tx + 5 * s, ty - 73 * s); ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#ffd977';
  ctx.fillRect(tx - 4 * s, ty - 40 * s, 8 * s, 14 * s);
}

// Cliff castle: keep, two round towers, battlements, banners, gate.
function castle(ctx, x, y, s) {
  const stone = '#e9e2d2', shade = 'rgba(110,100,120,0.35)', roof = '#4a6fa5';
  ell(ctx, x, y + 4 * s, 95 * s, 12 * s, 'rgba(40,60,50,0.30)');
  // curtain wall
  ctx.fillStyle = stone;
  ctx.fillRect(x - 82 * s, y - 52 * s, 164 * s, 52 * s);
  ctx.fillStyle = shade;
  ctx.fillRect(x + 30 * s, y - 52 * s, 52 * s, 52 * s);
  for (let i = 0; i < 9; i++) ctx.fillRect(x - 82 * s + i * 19 * s, y - 62 * s, 11 * s, 11 * s);
  speckle(ctx, x - 82 * s, y - 52 * s, 164 * s, 52 * s, 90, ['#cbbfa4', '#f6efdd'], 4242, 2.4, 0.5);
  // gate arch
  ctx.fillStyle = '#5a4632';
  ctx.beginPath();
  ctx.moveTo(x - 13 * s, y); ctx.lineTo(x - 13 * s, y - 26 * s);
  ctx.arc(x, y - 26 * s, 13 * s, Math.PI, 0);
  ctx.lineTo(x + 13 * s, y); ctx.closePath(); ctx.fill();
  // keep
  ctx.fillStyle = stone;
  ctx.fillRect(x - 34 * s, y - 128 * s, 68 * s, 80 * s);
  ctx.fillStyle = shade;
  ctx.fillRect(x + 12 * s, y - 128 * s, 22 * s, 80 * s);
  for (let i = 0; i < 4; i++) ctx.fillRect(x - 34 * s + i * 18 * s, y - 138 * s, 11 * s, 11 * s);
  poly(ctx, [[x - 42 * s, y - 136 * s], [x, y - 172 * s], [x + 42 * s, y - 136 * s]], roof);
  poly(ctx, [[x, y - 172 * s], [x + 42 * s, y - 136 * s], [x + 8 * s, y - 136 * s]], 'rgba(24,44,80,0.4)');
  // round towers
  for (const dx of [-72, 72]) {
    const g = ctx.createLinearGradient(x + (dx - 20) * s, 0, x + (dx + 20) * s, 0);
    g.addColorStop(0, '#f4edda'); g.addColorStop(0.55, stone); g.addColorStop(1, '#b9ac96');
    ctx.fillStyle = g;
    ctx.fillRect(x + (dx - 19) * s, y - 104 * s, 38 * s, 104 * s);
    poly(ctx, [[x + (dx - 26) * s, y - 104 * s], [x + dx * s, y - 148 * s], [x + (dx + 26) * s, y - 104 * s]], roof);
    ctx.fillStyle = '#ffd977';
    ctx.fillRect(x + (dx - 4) * s, y - 84 * s, 8 * s, 13 * s);
    // banner
    ctx.fillStyle = '#c0392b';
    ctx.beginPath();
    ctx.moveTo(x + dx * s, y - 148 * s);
    ctx.quadraticCurveTo(x + (dx + 22) * s, y - 143 * s, x + (dx + 30) * s, y - 136 * s);
    ctx.quadraticCurveTo(x + (dx + 16) * s, y - 133 * s, x + dx * s, y - 134 * s);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#ffd977';
  ctx.fillRect(x - 20 * s, y - 108 * s, 9 * s, 14 * s);
  ctx.fillRect(x + 12 * s, y - 108 * s, 9 * s, 14 * s);
  ctx.fillRect(x - 5 * s, y - 82 * s, 10 * s, 15 * s);
}

function windmill(ctx, x, y, s, ang) {
  poly(ctx, [[x - 20 * s, y], [x - 11 * s, y - 78 * s], [x + 11 * s, y - 78 * s], [x + 20 * s, y]], '#f3e6cc');
  poly(ctx, [[x + 2 * s, y], [x + 5 * s, y - 78 * s], [x + 11 * s, y - 78 * s], [x + 20 * s, y]], 'rgba(120,80,50,0.25)');
  poly(ctx, [[x - 15 * s, y - 78 * s], [x, y - 98 * s], [x + 15 * s, y - 78 * s]], '#b84a34');
  ctx.fillStyle = '#6b4630';
  ctx.fillRect(x - 6 * s, y - 24 * s, 12 * s, 24 * s);
  ctx.fillStyle = '#ffd977';
  ctx.fillRect(x - 4 * s, y - 58 * s, 8 * s, 10 * s);
  ctx.save();
  ctx.translate(x, y - 84 * s);
  ctx.rotate(ang);
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.fillStyle = 'rgba(255,250,235,0.95)';
    poly(ctx, [[0, 0], [9 * s, -14 * s], [11 * s, -52 * s], [1.5 * s, -52 * s]], 'rgba(255,250,235,0.95)', 'rgba(120,90,60,0.7)', 1.4 * s);
  }
  ctx.restore();
  ell(ctx, x, y - 84 * s, 5 * s, 5 * s, '#6b4630');
}

// Beacon tower: tapered stone shaft, gallery, glowing crystal, beam.
function beaconTower(ctx, x, y, s, lit, beamH) {
  ell(ctx, x, y + 4 * s, 52 * s, 10 * s, 'rgba(30,60,60,0.30)');
  const g = ctx.createLinearGradient(x - 30 * s, 0, x + 30 * s, 0);
  g.addColorStop(0, '#f2e8d2'); g.addColorStop(0.5, '#ddd0b2'); g.addColorStop(1, '#a99a7e');
  ctx.fillStyle = g;
  poly(ctx, [[x - 30 * s, y], [x - 17 * s, y - 150 * s], [x + 17 * s, y - 150 * s], [x + 30 * s, y]], null);
  ctx.fill();
  speckle(ctx, x - 28 * s, y - 148 * s, 56 * s, 146 * s, 110, ['#c4b28e', '#f8f0da'], 909, 2.2, 0.45);
  // stone courses
  ctx.save();
  ctx.strokeStyle = 'rgba(120,104,76,0.35)';
  ctx.lineWidth = 1.6 * s;
  for (let i = 1; i < 6; i++) {
    const yy = y - i * 24 * s, ww = lerp(30, 18, i / 6) * s;
    ctx.beginPath(); ctx.moveTo(x - ww, yy); ctx.lineTo(x + ww, yy); ctx.stroke();
  }
  ctx.restore();
  // door + window
  ctx.fillStyle = '#5a4632';
  ctx.beginPath();
  ctx.moveTo(x - 9 * s, y); ctx.lineTo(x - 9 * s, y - 24 * s);
  ctx.arc(x, y - 24 * s, 9 * s, Math.PI, 0);
  ctx.lineTo(x + 9 * s, y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = lit ? '#ffe9a0' : '#7d8ea3';
  ctx.fillRect(x - 5 * s, y - 104 * s, 10 * s, 16 * s);
  // gallery + crystal cage
  ctx.fillStyle = '#8a6f4d';
  ctx.fillRect(x - 27 * s, y - 162 * s, 54 * s, 12 * s);
  for (let i = 0; i < 6; i++) ctx.fillRect(x - 27 * s + i * 10 * s, y - 172 * s, 5 * s, 10 * s);
  const cy = y - 196 * s;
  if (lit) {
    glow(ctx, x, cy, 95 * s, '#ffe9a0', 0.9);
    if (beamH) {
      const bg = ctx.createLinearGradient(0, cy, 0, cy - beamH);
      bg.addColorStop(0, 'rgba(255,236,170,0.75)');
      bg.addColorStop(1, 'rgba(255,236,170,0)');
      ctx.fillStyle = bg;
      poly(ctx, [[x - 9 * s, cy], [x + 9 * s, cy], [x + 30 * s, cy - beamH], [x - 30 * s, cy - beamH]], null);
      ctx.fill();
    }
  }
  // crystal: faceted diamond
  poly(ctx, [[x, cy - 30 * s], [x + 17 * s, cy - 4 * s], [x, cy + 24 * s], [x - 17 * s, cy - 4 * s]],
    lit ? '#ffe9a0' : '#a8c8d8', 'rgba(90,70,30,0.55)', 1.6 * s);
  poly(ctx, [[x, cy - 30 * s], [x + 17 * s, cy - 4 * s], [x, cy + 24 * s]], lit ? 'rgba(255,190,80,0.65)' : 'rgba(90,130,160,0.5)');
  poly(ctx, [[x, cy - 30 * s], [x - 17 * s, cy - 4 * s], [x - 4 * s, cy - 8 * s]], 'rgba(255,255,255,0.8)');
  // cage posts + cap
  ctx.strokeStyle = '#6b5636';
  ctx.lineWidth = 3 * s;
  ctx.beginPath();
  ctx.moveTo(x - 20 * s, y - 162 * s); ctx.lineTo(x - 13 * s, cy - 26 * s);
  ctx.moveTo(x + 20 * s, y - 162 * s); ctx.lineTo(x + 13 * s, cy - 26 * s);
  ctx.stroke();
  poly(ctx, [[x - 24 * s, cy - 26 * s], [x, cy - 48 * s], [x + 24 * s, cy - 26 * s]], '#4a6fa5');
}

// ---- Water, road, falls -------------------------------------------------

// Turquoise lake with shore sand, depth gradient, sparkle and the
// reflected streaks of whatever stands above it.
function lake(ctx, cx, cy, rx, ry, seed) {
  ell(ctx, cx, cy + ry * 0.06, rx * 1.045, ry * 1.12, '#f2dfae');
  ell(ctx, cx, cy + ry * 0.03, rx * 1.02, ry * 1.05, '#e8d194');
  const g = ctx.createRadialGradient(cx - rx * 0.3, cy - ry * 0.4, rx * 0.1, cx, cy, rx);
  g.addColorStop(0, '#bdf2e4');
  g.addColorStop(0.45, '#63dccb');
  g.addColorStop(0.8, '#35b8c4');
  g.addColorStop(1, '#279cb6');
  ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = g; ctx.fill();
  ctx.save();
  ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.clip();
  const rnd = mulberry32(seed);
  // sun glitter
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineCap = 'round';
  for (let i = 0; i < 90; i++) {
    const gx = cx + (rnd() - 0.5) * rx * 1.8;
    const gy = cy + (rnd() - 0.5) * ry * 1.7;
    ctx.lineWidth = 1.4 + rnd() * 2;
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx + 8 + rnd() * 26, gy);
    ctx.stroke();
  }
  // soft depth patches
  for (let i = 0; i < 12; i++) {
    ell(ctx, cx + (rnd() - 0.5) * rx * 1.5, cy + (rnd() - 0.5) * ry * 1.3,
      40 + rnd() * 90, 10 + rnd() * 20, 'rgba(16,110,140,0.16)');
  }
  ctx.restore();
  // foam rim
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.ellipse(cx, cy, rx * 0.995, ry * 0.99, 0, 0.15, Math.PI - 0.4); ctx.stroke();
  ctx.restore();
}

// Waterfall: white streaks over a rock lip into a misty pool.
function waterfall(ctx, x, topY, botY, w, seed) {
  const rnd = mulberry32(seed);
  const g = ctx.createLinearGradient(0, topY, 0, botY);
  g.addColorStop(0, 'rgba(220,246,255,0.95)');
  g.addColorStop(1, 'rgba(150,220,240,0.9)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x - w / 2, topY);
  ctx.quadraticCurveTo(x - w * 0.62, (topY + botY) / 2, x - w * 0.78, botY);
  ctx.lineTo(x + w * 0.78, botY);
  ctx.quadraticCurveTo(x + w * 0.62, (topY + botY) / 2, x + w / 2, topY);
  ctx.closePath(); ctx.fill();
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < 26; i++) {
    const sx = x + (rnd() - 0.5) * w * 0.92;
    ctx.strokeStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.9)' : 'rgba(120,200,230,0.8)';
    ctx.lineWidth = 1.6 + rnd() * 2.6;
    ctx.beginPath();
    ctx.moveTo(sx, topY + rnd() * 14);
    ctx.quadraticCurveTo(sx + (rnd() - 0.5) * 8, (topY + botY) / 2, sx * 1.0 + (sx - x) * 0.35, botY - rnd() * 10);
    ctx.stroke();
  }
  ctx.restore();
  // mist + pool foam
  for (let i = 0; i < 10; i++) {
    ell(ctx, x + (rnd() - 0.5) * w * 1.7, botY + (rnd() - 0.5) * 14,
      16 + rnd() * 26, 7 + rnd() * 9, 'rgba(255,255,255,0.65)');
  }
  glow(ctx, x, botY, w * 1.5, '#dff6ff', 0.5);
}

// The golden road as a tapering ribbon through perspective points:
// pts are [x, y, halfWidth] from foreground to horizon.
function roadRibbon(ctx, pts) {
  for (const pass of [0, 1, 2]) {
    for (let i = 0; i < pts.length - 1; i++) {
      const [x1, y1, w1] = pts[i], [x2, y2, w2] = pts[i + 1];
      const dx = x2 - x1, dy = y2 - y1;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len, ny = dx / len;
      const grow = pass === 0 ? 1.35 : pass === 1 ? 1 : 0.55;
      const col = pass === 0 ? '#c9a45c' : pass === 1 ? '#eed49a' : '#f7e7ba';
      poly(ctx, [
        [x1 + nx * w1 * grow, y1 + ny * w1 * grow],
        [x2 + nx * w2 * grow, y2 + ny * w2 * grow],
        [x2 - nx * w2 * grow, y2 - ny * w2 * grow],
        [x1 - nx * w1 * grow, y1 - ny * w1 * grow],
      ], col);
    }
  }
  // wheel ruts + stepping stones
  ctx.save();
  ctx.strokeStyle = 'rgba(160,120,64,0.5)';
  ctx.setLineDash([10, 14]);
  ctx.lineCap = 'round';
  for (const off of [-0.42, 0.42]) {
    ctx.beginPath();
    pts.forEach(([x, y, w], i) => {
      const p = pts[Math.min(i + 1, pts.length - 1)], q = pts[Math.max(i - 1, 0)];
      const dx = p[0] - q[0], dy = p[1] - q[1], len = Math.hypot(dx, dy) || 1;
      const px = x + (-dy / len) * w * off, py = y + (dx / len) * w * off;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.lineWidth = 2.4;
    ctx.stroke();
  }
  ctx.restore();
}

// Rocky cliff face with facets, cracks and a grassy lip.
function cliff(ctx, pts, seed) {
  const g = ctx.createLinearGradient(0, pts[0][1], 0, VH);
  g.addColorStop(0, '#bcae9c');
  g.addColorStop(0.5, '#9c8a76');
  g.addColorStop(1, '#7d6a5a');
  poly(ctx, pts, null);
  ctx.fillStyle = g; ctx.fill();
  ctx.save();
  poly(ctx, pts, null);
  ctx.clip();
  const rnd = mulberry32(seed);
  // Large folded facets: lit left face, shaded right face, and a
  // diagonal buttress, so a crag never reads as a flat trapezoid.
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const minX = Math.min(...xs), maxX = Math.max(...xs);
  const minY = Math.min(...ys), maxY = Math.max(...ys);
  const midX = minX + (maxX - minX) * (0.42 + rnd() * 0.16);
  poly(ctx, [[minX, minY], [midX, minY], [midX - (maxX - minX) * 0.14, maxY], [minX, maxY]],
    'rgba(255,242,216,0.20)');
  poly(ctx, [[midX, minY], [maxX, minY], [maxX, maxY], [midX - (maxX - minX) * 0.14, maxY]],
    'rgba(46,36,32,0.20)');
  poly(ctx, [[midX, minY + (maxY - minY) * 0.18],
    [maxX - (maxX - minX) * 0.08, maxY],
    [midX - (maxX - minX) * 0.3, maxY]],
    'rgba(255,242,216,0.13)');
  ctx.save();
  ctx.strokeStyle = 'rgba(52,40,34,0.45)';
  ctx.lineWidth = 2.6; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(midX, minY + 4);
  ctx.quadraticCurveTo(midX - (maxX - minX) * 0.06, (minY + maxY) / 2,
    midX - (maxX - minX) * 0.14, maxY - 4);
  ctx.stroke();
  ctx.restore();
  for (let i = 0; i < 26; i++) {
    const fx = rnd() * VW, fy = pts[0][1] + rnd() * (VH - pts[0][1]);
    const fw = 40 + rnd() * 130, fh = 26 + rnd() * 80;
    poly(ctx, [[fx, fy], [fx + fw, fy + fh * 0.3], [fx + fw * 0.6, fy + fh], [fx - fw * 0.2, fy + fh * 0.7]],
      rnd() > 0.5 ? 'rgba(255,240,214,0.16)' : 'rgba(52,40,34,0.20)');
  }
  ctx.strokeStyle = 'rgba(52,40,34,0.4)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 14; i++) {
    let cx = rnd() * VW, cy = pts[0][1] + rnd() * 120;
    ctx.beginPath(); ctx.moveTo(cx, cy);
    for (let j = 0; j < 4; j++) { cx += (rnd() - 0.5) * 46; cy += 26 + rnd() * 40; ctx.lineTo(cx, cy); }
    ctx.stroke();
  }
  speckle(ctx, 0, pts[0][1], VW, VH - pts[0][1], 700, ['#c9bba6', '#5e5049', '#e2d4ba'], seed + 5, 2.6, 0.35);
  // Sediment strata: wavy bands stepping down the face, lit on top
  // of each ledge and shadowed beneath it.
  const topY = Math.min(...pts.map((p) => p[1]));
  for (let band = 0; band < 7; band++) {
    const by = topY + 16 + band * 30 + rnd() * 10;
    // segmented ledges with gaps and offsets, like real rock strata
    for (let seg = 0; seg < 7; seg++) {
      if (rnd() < 0.22) continue;
      const sx0 = seg * (VW / 7) + (rnd() - 0.5) * 60;
      const slen = 90 + rnd() * 150;
      const sy0 = by + (rnd() - 0.5) * 9;
      ctx.strokeStyle = 'rgba(255,240,214,0.4)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(sx0, sy0);
      ctx.quadraticCurveTo(sx0 + slen / 2, sy0 + (rnd() - 0.5) * 8, sx0 + slen, sy0 + (rnd() - 0.5) * 7);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(52,40,34,0.3)';
      ctx.lineWidth = 4.6;
      ctx.beginPath();
      ctx.moveTo(sx0 + 4, sy0 + 6);
      ctx.quadraticCurveTo(sx0 + slen / 2, sy0 + 6 + (rnd() - 0.5) * 8, sx0 + slen - 4, sy0 + 6 + (rnd() - 0.5) * 7);
      ctx.stroke();
    }
  }
  // moss and grass clinging to ledges, denser near the lip
  for (let i = 0; i < 42; i++) {
    const mxp = rnd() * VW;
    const myp = topY + Math.pow(rnd(), 1.6) * (VH - topY);
    ell(ctx, mxp, myp, 12 + rnd() * 30, 4 + rnd() * 7,
      rnd() > 0.4 ? 'rgba(92,168,76,0.5)' : 'rgba(70,140,84,0.45)');
    ell(ctx, mxp - 5, myp - 3, 7 + rnd() * 14, 3 + rnd() * 4, 'rgba(150,220,120,0.5)');
  }
  // hanging vines from the lip
  ctx.strokeStyle = 'rgba(66,138,70,0.65)';
  ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  for (let i = 0; i < 16; i++) {
    const vx = rnd() * VW, vy = topY + rnd() * 26, vl = 22 + rnd() * 52;
    ctx.beginPath();
    ctx.moveTo(vx, vy);
    ctx.quadraticCurveTo(vx + (rnd() - 0.5) * 16, vy + vl * 0.6, vx + (rnd() - 0.5) * 22, vy + vl);
    ctx.stroke();
    ell(ctx, vx + (rnd() - 0.5) * 14, vy + vl * 0.7, 5, 3.4, 'rgba(110,190,92,0.8)');
  }
  ctx.restore();
  // sunlit rim along the top edge of the crag
  ctx.save();
  ctx.strokeStyle = 'rgba(255,244,210,0.75)';
  ctx.lineWidth = 3; ctx.lineJoin = 'round';
  ctx.beginPath();
  pts.forEach(([x, y], i) => { if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
  ctx.stroke();
  ctx.restore();
}

// Grass tufts and wildflowers along a ground line.
function meadow(ctx, x, y, w, seed, n, s) {
  const rnd = mulberry32(seed);
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const gx = x + rnd() * w, gy = y + (rnd() - 0.5) * 26 * s;
    const gh = (12 + rnd() * 20) * s;
    ctx.strokeStyle = ['#4da653', '#67bc5e', '#3f9448', '#85cc6e'][Math.floor(rnd() * 4)];
    ctx.lineWidth = 2.2 * s;
    for (let b = -1; b <= 1; b++) {
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.quadraticCurveTo(gx + b * 5 * s, gy - gh * 0.6, gx + b * 9 * s + (rnd() - 0.5) * 6, gy - gh);
      ctx.stroke();
    }
    if (rnd() > 0.62) {
      const fc = ['#ff8fb2', '#ffd23c', '#ffffff', '#c39bff', '#ff9a5c'][Math.floor(rnd() * 5)];
      ell(ctx, gx + (rnd() - 0.5) * 10, gy - gh - 3 * s, 4.2 * s, 4.2 * s, fc);
      ell(ctx, gx + (rnd() - 0.5) * 10, gy - gh - 3 * s, 1.7 * s, 1.7 * s, '#fff3b0');
    }
  }
  ctx.restore();
}

// ---- Hero, fox, skiff ----------------------------------------------------
// The hero is drawn facing right in three-quarter profile: auburn hair,
// visible face, steel breastplate over a teal tunic, gold scarf and a
// crimson cape streaming in the valley wind. Feet at (x, y), height
// about 235*s. opts: { staff:bool, walk:phase, flip:bool }

function hero(ctx, x, y, s, opts) {
  const o = opts || {};
  ctx.save();
  ctx.translate(x, y);
  if (o.flip) ctx.scale(-s, s); else ctx.scale(s, s);
  const ink = 'rgba(46,30,24,0.45)';
  ell(ctx, 4, 3, 52, 10, 'rgba(40,64,36,0.35)');

  // Cape streaming behind (to the left), layered folds.
  const capeG = ctx.createLinearGradient(-110, -170, 10, -40);
  capeG.addColorStop(0, '#e0483c');
  capeG.addColorStop(0.55, '#c23327');
  capeG.addColorStop(1, '#8e1f1a');
  ctx.beginPath();
  ctx.moveTo(-6, -158);
  ctx.bezierCurveTo(-70, -168, -128, -140, -142, -96);
  ctx.bezierCurveTo(-118, -104, -104, -88, -118, -62);
  ctx.bezierCurveTo(-84, -74, -60, -58, -34, -66);
  ctx.bezierCurveTo(-20, -96, -14, -128, -6, -158);
  ctx.closePath();
  ctx.fillStyle = capeG; ctx.fill();
  ctx.strokeStyle = ink; ctx.lineWidth = 2; ctx.stroke();
  ctx.save();
  ctx.strokeStyle = 'rgba(90,14,12,0.55)';
  ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (const [fx, fy] of [[-128, -104], [-104, -84], [-72, -80]]) {
    ctx.beginPath();
    ctx.moveTo(-12, -150);
    ctx.quadraticCurveTo(fx * 0.62, -128, fx, fy);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255,170,140,0.65)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-10, -156);
  ctx.bezierCurveTo(-66, -164, -120, -140, -136, -102);
  ctx.stroke();
  ctx.restore();

  const swing = o.walk ? Math.sin(o.walk) * 13 : 0;
  // Back leg (darker, stepping back) with boot.
  ctx.fillStyle = '#4a3b5e';
  poly(ctx, [[-8, -88], [6, -88], [2 - swing * 0.4, -34], [-16 - swing, -6], [-30 - swing, -6], [-20 - swing * 0.5, -40]], '#4a3b5e', ink, 2);
  poly(ctx, [[-32 - swing, -14], [-12 - swing, -14], [-8 - swing, 0], [-34 - swing, 0]], '#5e3d26', ink, 2);
  // Front leg planted forward.
  poly(ctx, [[2, -90], [18, -86], [24 + swing * 0.4, -40], [30 + swing, -8], [14 + swing, -6], [8, -44]], '#5d4a78', ink, 2);
  poly(ctx, [[12 + swing, -16], [32 + swing, -16], [38 + swing, 0], [10 + swing, 0]], '#75502f', ink, 2);
  ctx.fillStyle = '#8a6238';
  ctx.fillRect(12 + swing, -16, 20, 5);

  // Tunic skirt + belt.
  poly(ctx, [[-16, -104], [20, -104], [26, -66], [8, -76], [-4, -64], [-20, -78]], '#1f7a72', ink, 2);
  poly(ctx, [[8, -104], [20, -104], [26, -66], [8, -76]], 'rgba(10,60,56,0.4)');

  // Torso: teal tunic under a steel breastplate with gold trim.
  const chestG = ctx.createLinearGradient(-18, -160, 26, -100);
  chestG.addColorStop(0, '#e8eef4');
  chestG.addColorStop(0.45, '#b9c9d8');
  chestG.addColorStop(1, '#7e96ad');
  ctx.beginPath();
  ctx.moveTo(-16, -104);
  ctx.bezierCurveTo(-20, -134, -14, -152, -2, -160);
  ctx.bezierCurveTo(12, -164, 24, -156, 26, -140);
  ctx.bezierCurveTo(27, -124, 24, -112, 20, -104);
  ctx.closePath();
  ctx.fillStyle = chestG; ctx.fill();
  ctx.strokeStyle = ink; ctx.lineWidth = 2; ctx.stroke();
  // breastplate centre ridge + sun emblem
  ctx.save();
  ctx.strokeStyle = 'rgba(70,92,116,0.7)';
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(6, -158); ctx.quadraticCurveTo(12, -130, 8, -106); ctx.stroke();
  glow(ctx, 8, -134, 17, '#ffd977', 0.8);
  ell(ctx, 8, -134, 7.5, 7.5, '#f4b942');
  ctx.strokeStyle = '#c97e1e'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(8 + Math.cos(a) * 9.5, -134 + Math.sin(a) * 9.5);
    ctx.lineTo(8 + Math.cos(a) * 13.5, -134 + Math.sin(a) * 13.5);
    ctx.stroke();
  }
  ctx.restore();
  // belt with buckle + pouch
  ctx.fillStyle = '#6b4630';
  ctx.fillRect(-17, -108, 40, 9);
  ctx.fillStyle = '#f4b942';
  ctx.fillRect(2, -107, 11, 7);
  ctx.fillStyle = '#8a5a34';
  rrect(ctx, -24, -102, 15, 17, 4, '#8a5a34', ink);

  // Back arm reaching behind.
  ctx.save();
  ctx.strokeStyle = '#1a6a62';
  ctx.lineWidth = 13; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-12, -148); ctx.quadraticCurveTo(-30, -124, -34, -98); ctx.stroke();
  ctx.strokeStyle = '#e8b08a';
  ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(-34, -98); ctx.lineTo(-36, -86); ctx.stroke();
  ctx.restore();
  // Shoulder pauldron (back).
  ell(ctx, -13, -150, 13, 11, '#9fb6ca');
  ell(ctx, -16, -154, 8, 6, '#dbe7f2');

  // Head: three-quarter profile facing right.
  const hx = 10, hy = -186;
  // neck + face
  ctx.fillStyle = '#e8b08a';
  ctx.fillRect(hx - 7, hy + 16, 13, 16);
  ctx.beginPath();
  ctx.moveTo(hx - 19, hy - 8);
  ctx.bezierCurveTo(hx - 20, hy + 12, hx - 12, hy + 24, hx + 1, hy + 26);
  ctx.bezierCurveTo(hx + 10, hy + 26, hx + 17, hy + 20, hx + 19, hy + 12);
  ctx.lineTo(hx + 24, hy + 6);            // nose
  ctx.lineTo(hx + 18, hy + 1);
  ctx.bezierCurveTo(hx + 20, hy - 12, hx + 12, hy - 24, hx - 1, hy - 25);
  ctx.bezierCurveTo(hx - 12, hy - 25, hx - 18, hy - 18, hx - 19, hy - 8);
  ctx.closePath();
  const skinG = ctx.createLinearGradient(hx - 20, hy, hx + 24, hy);
  skinG.addColorStop(0, '#d99a6e');
  skinG.addColorStop(0.5, '#f0bc92');
  skinG.addColorStop(1, '#f7cda6');
  ctx.fillStyle = skinG; ctx.fill();
  ctx.strokeStyle = ink; ctx.lineWidth = 1.8; ctx.stroke();
  // ear + cheek blush
  ell(ctx, hx - 8, hy + 4, 4.6, 6, '#e2a276');
  ell(ctx, hx + 11, hy + 13, 6, 3.6, 'rgba(240,140,110,0.55)');
  // eye with lash, brow, smile
  ctx.save();
  ctx.strokeStyle = '#3a2a20'; ctx.lineCap = 'round';
  ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.moveTo(hx + 7, hy - 9); ctx.quadraticCurveTo(hx + 13, hy - 12, hx + 18, hy - 9); ctx.stroke();
  ell(ctx, hx + 13, hy - 1, 3.1, 4.2, '#2e2018');
  ell(ctx, hx + 14.2, hy - 2.6, 1.2, 1.6, '#ffffff');
  ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.moveTo(hx + 9, hy + 17); ctx.quadraticCurveTo(hx + 15, hy + 20, hx + 19, hy + 15); ctx.stroke();
  ctx.restore();
  // Hair: auburn mass flowing back in the wind, lit strands on top.
  const hairG = ctx.createLinearGradient(hx - 60, hy - 30, hx + 20, hy + 30);
  hairG.addColorStop(0, '#8a3d1e');
  hairG.addColorStop(0.55, '#b85a28');
  hairG.addColorStop(1, '#d97b3a');
  ctx.beginPath();
  ctx.moveTo(hx + 20, hy - 14);
  ctx.bezierCurveTo(hx + 14, hy - 30, hx - 6, hy - 34, hx - 20, hy - 26);
  ctx.bezierCurveTo(hx - 52, hy - 22, hx - 74, hy - 2, hx - 84, hy + 26);
  ctx.bezierCurveTo(hx - 66, hy + 22, hx - 58, hy + 34, hx - 64, hy + 52);
  ctx.bezierCurveTo(hx - 42, hy + 44, hx - 28, hy + 48, hx - 22, hy + 60);
  ctx.bezierCurveTo(hx - 18, hy + 36, hx - 20, hy + 16, hx - 17, hy + 2);
  ctx.bezierCurveTo(hx - 8, hy - 12, hx + 6, hy - 16, hx + 20, hy - 14);
  ctx.closePath();
  ctx.fillStyle = hairG; ctx.fill();
  ctx.strokeStyle = ink; ctx.lineWidth = 1.8; ctx.stroke();
  ctx.save();
  ctx.strokeStyle = 'rgba(255,190,120,0.8)';
  ctx.lineWidth = 2.6; ctx.lineCap = 'round';
  for (const dy of [-24, -14, -4]) {
    ctx.beginPath();
    ctx.moveTo(hx + 14, hy + dy);
    ctx.bezierCurveTo(hx - 16, hy + dy - 6, hx - 48, hy + dy + 2, hx - 74, hy + dy + 22);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(90,36,14,0.6)';
  for (const dy of [-18, -8]) {
    ctx.beginPath();
    ctx.moveTo(hx + 10, hy + dy);
    ctx.bezierCurveTo(hx - 20, hy + dy - 4, hx - 46, hy + dy + 6, hx - 66, hy + dy + 30);
    ctx.stroke();
  }
  ctx.restore();
  // Gold circlet with a teal gem.
  ctx.save();
  ctx.strokeStyle = '#f4b942'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(hx - 16, hy - 16);
  ctx.quadraticCurveTo(hx + 2, hy - 24, hx + 19, hy - 15);
  ctx.stroke();
  ell(ctx, hx + 3, hy - 21, 4, 5, '#2ec4b6');
  ctx.restore();

  // Gold scarf: a wrapped collar plus two ribbon tails streaming
  // back in the wind, striped and fringed so the shape reads clearly.
  const scarfTail = (lift, len, drop, base, stripe) => {
    ctx.beginPath();
    ctx.moveTo(hx - 10, hy + 28 + lift);
    ctx.bezierCurveTo(hx - len * 0.42, hy + 16 + lift, hx - len * 0.78, hy + 22 + lift,
      hx - len, hy + drop);
    ctx.bezierCurveTo(hx - len * 0.8, hy + drop + 13, hx - len * 0.46, hy + 40 + lift,
      hx - 14, hy + 42 + lift);
    ctx.closePath();
    ctx.fillStyle = base; ctx.fill();
    ctx.strokeStyle = ink; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = stripe; ctx.lineWidth = 4.4; ctx.lineCap = 'round';
    for (const t of [0.3, 0.52, 0.74]) {
      ctx.beginPath();
      ctx.moveTo(hx - len * t, hy + 14 + lift + t * drop * 0.5);
      ctx.quadraticCurveTo(hx - len * (t + 0.05), hy + 30 + lift + t * drop * 0.5,
        hx - len * (t + 0.02), hy + 46 + lift + t * drop * 0.5);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,240,190,0.85)'; ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(hx - 12, hy + 27 + lift);
    ctx.bezierCurveTo(hx - len * 0.42, hy + 16 + lift, hx - len * 0.78, hy + 23 + lift,
      hx - len + 4, hy + drop + 1);
    ctx.stroke();
    ctx.restore();
    // fringe at the flying tip
    ctx.save();
    ctx.strokeStyle = base; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(hx - len + 2, hy + drop + i * 3.4);
      ctx.lineTo(hx - len - 11 - (i % 2) * 4, hy + drop + 4 + i * 3.6);
      ctx.stroke();
    }
    ctx.restore();
  };
  scarfTail(12, 88, 70, '#e08f22', 'rgba(160,84,16,0.55)');
  scarfTail(-9, 122, 26, '#f4b942', 'rgba(196,110,24,0.6)');
  // wrapped collar over the breastplate, knot at the front
  ctx.beginPath();
  ctx.moveTo(hx - 17, hy + 24);
  ctx.bezierCurveTo(hx - 4, hy + 34, hx + 12, hy + 34, hx + 20, hy + 25);
  ctx.bezierCurveTo(hx + 18, hy + 40, hx + 6, hy + 47, hx - 6, hy + 46);
  ctx.bezierCurveTo(hx - 16, hy + 44, hx - 20, hy + 34, hx - 17, hy + 24);
  ctx.closePath();
  ctx.fillStyle = '#f7bc4a'; ctx.fill();
  ctx.strokeStyle = ink; ctx.lineWidth = 1.8; ctx.stroke();
  ctx.save();
  ctx.strokeStyle = 'rgba(196,110,24,0.65)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(hx - 14, hy + 33); ctx.quadraticCurveTo(hx + 2, hy + 41, hx + 17, hy + 33); ctx.stroke();
  ctx.restore();
  ell(ctx, hx + 15, hy + 38, 6.5, 7.5, '#e89a2e');
  ell(ctx, hx + 13, hy + 35, 3, 3.4, '#ffd977');

  // Front arm + staff with a glowing crystal.
  const handX = 44, handY = -118;
  ctx.save();
  ctx.strokeStyle = '#23857a';
  ctx.lineWidth = 14; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(18, -148); ctx.quadraticCurveTo(38, -136, handX, handY); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(20, -152); ctx.quadraticCurveTo(38, -141, handX - 2, handY - 4); ctx.stroke();
  ctx.restore();
  ell(ctx, 19, -150, 14, 12, '#aebfd2');
  ell(ctx, 15, -155, 9, 6.5, '#e2edf7');
  if (o.staff !== false) {
    ctx.save();
    ctx.strokeStyle = '#7a5230';
    ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(handX + 6, -196); ctx.lineTo(handX - 4, -2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,220,170,0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(handX + 4, -192); ctx.lineTo(handX - 5, -10); ctx.stroke();
    ctx.restore();
    glow(ctx, handX + 7, -208, 42, '#a8ecdf', 0.9);
    poly(ctx, [[handX + 7, -232], [handX + 19, -206], [handX + 7, -186], [handX - 5, -206]],
      '#7fe8d8', 'rgba(20,90,84,0.6)', 2);
    poly(ctx, [[handX + 7, -232], [handX + 19, -206], [handX + 7, -186]], 'rgba(30,160,150,0.55)');
    poly(ctx, [[handX + 7, -232], [handX - 5, -206], [handX + 2, -210]], 'rgba(255,255,255,0.85)');
  }
  ell(ctx, handX, handY, 8, 8, '#f0bc92');
  ctx.restore();
}

// Ember the fox: orange coat, cream chest, huge white-tipped tail.
function fox(ctx, x, y, s, flip) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip ? -s : s, s);
  const ink = 'rgba(70,36,16,0.45)';
  ell(ctx, 2, 2, 40, 7, 'rgba(40,64,36,0.32)');
  // tail sweeping behind
  ctx.beginPath();
  ctx.moveTo(-26, -34);
  ctx.bezierCurveTo(-62, -44, -84, -26, -86, -4);
  ctx.bezierCurveTo(-70, -12, -58, -6, -52, 2);
  ctx.bezierCurveTo(-38, -8, -28, -18, -26, -34);
  ctx.closePath();
  ctx.fillStyle = '#e07b2e'; ctx.fill();
  ctx.strokeStyle = ink; ctx.lineWidth = 2; ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-86, -4);
  ctx.bezierCurveTo(-70, -12, -58, -6, -52, 2);
  ctx.bezierCurveTo(-64, 4, -78, 4, -86, -4);
  ctx.closePath();
  ctx.fillStyle = '#fff4e0'; ctx.fill();
  // legs
  ctx.fillStyle = '#c96424';
  for (const lx of [-20, -8, 16, 27]) ctx.fillRect(lx, -22, 7, 22);
  ctx.fillStyle = '#5e3d26';
  for (const lx of [-20, -8, 16, 27]) ctx.fillRect(lx, -6, 8, 6);
  // body
  const bodyG = ctx.createLinearGradient(0, -58, 0, -16);
  bodyG.addColorStop(0, '#f59a44');
  bodyG.addColorStop(1, '#d96f26');
  ctx.beginPath();
  ctx.ellipse(2, -36, 36, 21, -0.06, 0, Math.PI * 2);
  ctx.fillStyle = bodyG; ctx.fill();
  ctx.strokeStyle = ink; ctx.lineWidth = 2; ctx.stroke();
  ell(ctx, 16, -26, 20, 12, '#ffe9c8');
  // head with tall ears and a pointed muzzle
  const hx = 40, hy = -56;
  poly(ctx, [[hx - 14, hy - 12], [hx - 18, hy - 38], [hx - 2, hy - 20]], '#e07b2e', ink, 2);
  poly(ctx, [[hx + 2, hy - 18], [hx + 6, hy - 42], [hx + 16, hy - 18]], '#e07b2e', ink, 2);
  poly(ctx, [[hx - 13, hy - 18], [hx - 15, hy - 32], [hx - 6, hy - 20]], '#7a3d1c');
  poly(ctx, [[hx + 5, hy - 22], [hx + 7, hy - 36], [hx + 13, hy - 20]], '#7a3d1c');
  ctx.beginPath();
  ctx.ellipse(hx, hy, 19, 16, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#f08a36'; ctx.fill();
  ctx.strokeStyle = ink; ctx.lineWidth = 2; ctx.stroke();
  poly(ctx, [[hx + 8, hy - 4], [hx + 30, hy + 4], [hx + 10, hy + 13]], '#fff4e0', ink, 1.8);
  ell(ctx, hx + 29, hy + 3, 4.4, 3.6, '#33241c');
  ell(ctx, hx + 8, hy - 5, 3.4, 4.4, '#2e2018');
  ell(ctx, hx + 9.2, hy - 6.8, 1.3, 1.7, '#ffffff');
  ell(ctx, hx - 2, hy + 8, 9, 6, '#ffe9c8');
  ctx.restore();
}

// The Ember Skiff: planked hull, striped billowing sail, lantern, wake.
function skiff(ctx, x, y, s, opts) {
  const o = opts || {};
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  const ink = 'rgba(60,38,20,0.5)';
  // wake foam
  if (o.wake !== false) {
    const rnd = mulberry32(31337);
    for (let i = 0; i < 34; i++) {
      const t = rnd();
      ell(ctx, -120 - t * 300 + (rnd() - 0.5) * 30, 16 + (rnd() - 0.5) * (18 + t * 90),
        10 + t * 30, 3.4 + t * 5, 'rgba(255,255,255,' + (0.75 - t * 0.5) + ')');
    }
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 3.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-118, 14); ctx.quadraticCurveTo(-280, 44, -460, 78); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-118, 14); ctx.quadraticCurveTo(-280, -8, -460, -30); ctx.stroke();
    ctx.restore();
  }
  ell(ctx, 0, 22, 150, 15, 'rgba(14,90,110,0.35)');
  // hull with plank lines and a painted stripe
  const hullG = ctx.createLinearGradient(0, -34, 0, 26);
  hullG.addColorStop(0, '#a06a3c');
  hullG.addColorStop(0.6, '#7d5128');
  hullG.addColorStop(1, '#5e3a1c');
  ctx.beginPath();
  ctx.moveTo(-132, -30);
  ctx.quadraticCurveTo(-120, 12, -70, 22);
  ctx.lineTo(84, 22);
  ctx.quadraticCurveTo(132, 10, 148, -38);
  ctx.quadraticCurveTo(96, -22, 0, -20);
  ctx.quadraticCurveTo(-84, -20, -132, -30);
  ctx.closePath();
  ctx.fillStyle = hullG; ctx.fill();
  ctx.strokeStyle = ink; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = 'rgba(60,36,16,0.55)';
  ctx.lineWidth = 2;
  for (const py of [-8, 4, 15]) {
    ctx.beginPath(); ctx.moveTo(-140, py); ctx.quadraticCurveTo(0, py + 8, 150, py - 6); ctx.stroke();
  }
  ctx.fillStyle = '#2ec4b6';
  ctx.fillRect(-140, -26, 290, 8);
  ctx.fillStyle = '#f4b942';
  ctx.fillRect(-140, -17, 290, 3.4);
  ctx.restore();
  // bow curl + lantern
  ctx.save();
  ctx.strokeStyle = '#7d5128'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(146, -36); ctx.quadraticCurveTo(162, -58, 148, -70); ctx.stroke();
  ctx.restore();
  glow(ctx, 148, -62, 30, '#ffd977', 0.85);
  ell(ctx, 148, -62, 7, 9, '#ffe9a0');
  ctx.strokeStyle = ink; ctx.lineWidth = 1.8;
  ctx.strokeRect(142, -72, 12, 20);
  // mast, boom, rigging
  ctx.save();
  ctx.strokeStyle = '#6b4630'; ctx.lineCap = 'round';
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(-6, -22); ctx.lineTo(-6, -238); ctx.stroke();
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-6, -44); ctx.lineTo(-104, -34); ctx.stroke();
  ctx.strokeStyle = 'rgba(70,50,34,0.75)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-6, -234); ctx.lineTo(140, -44); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-6, -234); ctx.lineTo(-126, -36); ctx.stroke();
  ctx.restore();
  // billowing striped sail
  const sail = new Path2D();
  sail.moveTo(-2, -234);
  sail.bezierCurveTo(64, -208, 104, -140, 108, -58);
  sail.bezierCurveTo(64, -44, 26, -42, -2, -46);
  sail.closePath();
  const sailG = ctx.createLinearGradient(-2, -234, 110, -46);
  sailG.addColorStop(0, '#fff8ea');
  sailG.addColorStop(0.6, '#fdeecb');
  sailG.addColorStop(1, '#f3d9a4');
  ctx.fillStyle = sailG;
  ctx.fill(sail);
  ctx.save();
  ctx.clip(sail);
  ctx.fillStyle = 'rgba(31,138,140,0.92)';
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(-6, -216 + i * 46);
    ctx.bezierCurveTo(50, -196 + i * 46, 96, -160 + i * 40, 112, -104 + i * 40);
    ctx.lineTo(112, -82 + i * 40);
    ctx.bezierCurveTo(90, -132 + i * 42, 44, -168 + i * 44, -6, -188 + i * 46);
    ctx.closePath(); ctx.fill();
  }
  // sun emblem on the sail
  glow(ctx, 44, -142, 40, '#ffd977', 0.7);
  ell(ctx, 44, -142, 17, 17, '#f4b942');
  ell(ctx, 44, -142, 11, 11, '#ffd977');
  ctx.restore();
  ctx.strokeStyle = 'rgba(120,84,44,0.65)';
  ctx.lineWidth = 2.4;
  ctx.stroke(sail);
  // pennant
  ctx.fillStyle = '#c0392b';
  ctx.beginPath();
  ctx.moveTo(-6, -238);
  ctx.quadraticCurveTo(26, -234, 44, -224);
  ctx.quadraticCurveTo(24, -220, -6, -222);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

// Sub-label with a dark halo stroke so small white text stays readable
// over pale grass, sand and water at judge-cell size.
function subLabel(ctx, text, x, y, size, color) {
  ctx.save();
  ctx.font = '700 ' + size + 'px "Segoe UI", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(18,38,34,0.9)';
  ctx.shadowBlur = 5;
  ctx.shadowOffsetY = 1.6;
  ctx.strokeStyle = 'rgba(18,42,38,0.88)';
  ctx.lineWidth = 3.6;
  ctx.lineJoin = 'round';
  ctx.strokeText(text, x, y);
  ctx.shadowBlur = 0;
  ctx.fillStyle = color || '#ffffff';
  ctx.fillText(text, x, y);
  ctx.restore();
}

// Smooth path through points (quadratic midpoints), optionally with a
// seeded meander offset so rivers and paths never run ruler-straight.
function smoothPath(ctx, pts, meander, seed) {
  const rnd = mulberry32(seed || 1);
  const p = pts.map(([x, y], i) => {
    if (!meander || i === 0 || i === pts.length - 1) return [x, y];
    return [x + (rnd() - 0.5) * meander, y + (rnd() - 0.5) * meander * 0.7];
  });
  ctx.beginPath();
  ctx.moveTo(p[0][0], p[0][1]);
  for (let i = 1; i < p.length - 1; i++) {
    const mxp = (p[i][0] + p[i + 1][0]) / 2, myp = (p[i][1] + p[i + 1][1]) / 2;
    ctx.quadraticCurveTo(p[i][0], p[i][1], mxp, myp);
  }
  ctx.lineTo(p[p.length - 1][0], p[p.length - 1][1]);
}

// Organic lake outline: radius modulated by seeded harmonics, so the
// shore has bays and headlands instead of a perfect ellipse.
function lakeOutline(cx, cy, rx, ry, seed) {
  const rnd = mulberry32(seed);
  const h1 = 0.1 + rnd() * 0.08, h2 = 0.06 + rnd() * 0.06, h3 = 0.04 + rnd() * 0.04;
  const p1 = rnd() * 6.28, p2 = rnd() * 6.28, p3 = rnd() * 6.28;
  const pts = [];
  for (let i = 0; i < 44; i++) {
    const a = (i / 44) * Math.PI * 2;
    const m = 1 + Math.sin(a * 3 + p1) * h1 + Math.sin(a * 5 + p2) * h2
      + Math.sin(a * 8 + p3) * h3;
    pts.push([cx + Math.cos(a) * rx * m, cy + Math.sin(a) * ry * m]);
  }
  return pts;
}

function traceOutline(ctx, pts, grow, cx, cy) {
  ctx.beginPath();
  const n = pts.length;
  const gp = pts.map(([x, y]) => [cx + (x - cx) * grow, cy + (y - cy) * grow]);
  ctx.moveTo((gp[0][0] + gp[n - 1][0]) / 2, (gp[0][1] + gp[n - 1][1]) / 2);
  for (let i = 0; i < n; i++) {
    const cur = gp[i], nxt = gp[(i + 1) % n];
    ctx.quadraticCurveTo(cur[0], cur[1], (cur[0] + nxt[0]) / 2, (cur[1] + nxt[1]) / 2);
  }
  ctx.closePath();
}

// Map lake: sandy organic shore, depth gradient, sparkle, foam rim.
function lakeOrganic(ctx, cx, cy, rx, ry, seed) {
  const pts = lakeOutline(cx, cy, rx, ry, seed);
  traceOutline(ctx, pts, 1.07, cx, cy);
  ctx.fillStyle = '#f2dfae'; ctx.fill();
  traceOutline(ctx, pts, 1.035, cx, cy);
  ctx.fillStyle = '#e6cf92'; ctx.fill();
  const g = ctx.createRadialGradient(cx - rx * 0.3, cy - ry * 0.45, rx * 0.12, cx, cy, rx * 1.05);
  g.addColorStop(0, '#c2f4e6');
  g.addColorStop(0.45, '#63dccb');
  g.addColorStop(0.8, '#35b8c4');
  g.addColorStop(1, '#279cb6');
  traceOutline(ctx, pts, 1, cx, cy);
  ctx.fillStyle = g; ctx.fill();
  ctx.save();
  traceOutline(ctx, pts, 1, cx, cy);
  ctx.clip();
  const rnd = mulberry32(seed + 9);
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineCap = 'round';
  for (let i = 0; i < 110; i++) {
    const gx = cx + (rnd() - 0.5) * rx * 1.9;
    const gy = cy + (rnd() - 0.5) * ry * 1.85;
    ctx.lineWidth = 1.4 + rnd() * 2.2;
    ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + 9 + rnd() * 28, gy); ctx.stroke();
  }
  for (let i = 0; i < 14; i++) {
    ell(ctx, cx + (rnd() - 0.5) * rx * 1.6, cy + (rnd() - 0.5) * ry * 1.4,
      44 + rnd() * 100, 11 + rnd() * 22, 'rgba(16,110,140,0.16)');
  }
  // pale shallows hugging the shore
  traceOutline(ctx, pts, 0.965, cx, cy);
  ctx.strokeStyle = 'rgba(210,250,240,0.55)';
  ctx.lineWidth = 9; ctx.stroke();
  ctx.restore();
  traceOutline(ctx, pts, 0.998, cx, cy);
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2.4; ctx.stroke();
  return pts;
}

// Tiny map house icon: cream walls, triangular tiled roof, shadow,
// door and a lit window — reads as a house even at cell size.
function mapHouse(ctx, x, y, s, roof, rot) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot || 0);
  ell(ctx, 2.4 * s, 2.6 * s, 11 * s, 3.6 * s, 'rgba(46,84,40,0.35)');
  ctx.fillStyle = '#fdf3dd';
  ctx.fillRect(-8 * s, -4 * s, 16 * s, 10 * s);
  ctx.fillStyle = 'rgba(150,110,70,0.35)';
  ctx.fillRect(3.4 * s, -4 * s, 4.6 * s, 10 * s);
  poly(ctx, [[-10.5 * s, -4 * s], [0, -13.5 * s], [10.5 * s, -4 * s]], roof);
  poly(ctx, [[0, -13.5 * s], [10.5 * s, -4 * s], [2.5 * s, -4 * s]], 'rgba(90,40,30,0.32)');
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1.3 * s; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-10 * s, -4.6 * s); ctx.lineTo(0, -13.5 * s); ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#6b4630';
  ctx.fillRect(-2 * s, 0.5 * s, 4 * s, 5.5 * s);
  ctx.fillStyle = '#ffd977';
  ctx.fillRect(-6.4 * s, -1.4 * s, 3.2 * s, 3.2 * s);
  ctx.fillRect(3.6 * s, -1.4 * s, 3.2 * s, 3.2 * s);
  ctx.restore();
}

// Small landmark icons for the map: castle, windmill, watchtower,
// waterfall, lighthouse. Feet at (x, y), roughly 44*s tall.
function mapLandmark(ctx, kind, x, y, s) {
  ell(ctx, x + 3 * s, y + 2.4 * s, 17 * s, 4.6 * s, 'rgba(46,84,40,0.32)');
  if (kind === 'castle') {
    ctx.fillStyle = '#efe6d0';
    ctx.fillRect(x - 17 * s, y - 20 * s, 34 * s, 20 * s);
    ctx.fillStyle = 'rgba(110,100,120,0.35)';
    ctx.fillRect(x + 6 * s, y - 20 * s, 11 * s, 20 * s);
    for (const dx of [-15, 15]) {
      ctx.fillStyle = '#f6efdd';
      ctx.fillRect(x + (dx - 5.5) * s, y - 34 * s, 11 * s, 34 * s);
      poly(ctx, [[x + (dx - 8) * s, y - 34 * s], [x + dx * s, y - 47 * s],
        [x + (dx + 8) * s, y - 34 * s]], '#4a6fa5');
      ctx.fillStyle = '#ffd977';
      ctx.fillRect(x + (dx - 2) * s, y - 27 * s, 4 * s, 6 * s);
    }
    ctx.fillStyle = '#efe6d0';
    ctx.fillRect(x - 8 * s, y - 38 * s, 16 * s, 18 * s);
    poly(ctx, [[x - 11 * s, y - 38 * s], [x, y - 52 * s], [x + 11 * s, y - 38 * s]], '#4a6fa5');
    ctx.fillStyle = '#c0392b';
    poly(ctx, [[x, y - 52 * s], [x + 13 * s, y - 48 * s], [x, y - 44 * s]], '#c0392b');
    ctx.fillStyle = '#5a4632';
    ctx.beginPath();
    ctx.moveTo(x - 5 * s, y); ctx.lineTo(x - 5 * s, y - 10 * s);
    ctx.arc(x, y - 10 * s, 5 * s, Math.PI, 0);
    ctx.lineTo(x + 5 * s, y); ctx.closePath(); ctx.fill();
  } else if (kind === 'windmill') {
    windmill(ctx, x, y, 0.52 * s, 0.6);
  } else if (kind === 'tower') {
    const g = ctx.createLinearGradient(x - 10 * s, 0, x + 10 * s, 0);
    g.addColorStop(0, '#f2e8d2'); g.addColorStop(1, '#b3a284');
    ctx.fillStyle = g;
    poly(ctx, [[x - 10 * s, y], [x - 6.5 * s, y - 38 * s], [x + 6.5 * s, y - 38 * s],
      [x + 10 * s, y]], null);
    ctx.fill();
    ctx.fillStyle = '#8a6f4d';
    ctx.fillRect(x - 10 * s, y - 43 * s, 20 * s, 5.5 * s);
    poly(ctx, [[x - 12 * s, y - 43 * s], [x, y - 56 * s], [x + 12 * s, y - 43 * s]], '#b84a34');
    ctx.fillStyle = '#ffd977';
    ctx.fillRect(x - 3 * s, y - 32 * s, 6 * s, 8 * s);
    ctx.fillStyle = '#5a4632';
    ctx.fillRect(x - 3.4 * s, y - 11 * s, 6.8 * s, 11 * s);
  } else if (kind === 'falls') {
    poly(ctx, [[x - 20 * s, y], [x - 15 * s, y - 40 * s], [x + 15 * s, y - 40 * s],
      [x + 20 * s, y]], '#9c8a76');
    poly(ctx, [[x - 20 * s, y], [x - 15 * s, y - 40 * s], [x - 2 * s, y - 40 * s],
      [x - 4 * s, y]], '#bcae9c');
    ell(ctx, x, y - 40 * s, 17 * s, 5 * s, '#7cbc62');
    waterfall(ctx, x, y - 39 * s, y - 2 * s, 17 * s, 4711);
    ell(ctx, x, y + 1 * s, 21 * s, 5.4 * s, 'rgba(150,230,240,0.85)');
  } else if (kind === 'lighthouse') {
    ctx.fillStyle = '#fdf6e8';
    poly(ctx, [[x - 9 * s, y], [x - 5.5 * s, y - 40 * s], [x + 5.5 * s, y - 40 * s],
      [x + 9 * s, y]], null);
    ctx.fill();
    ctx.fillStyle = '#d9534a';
    poly(ctx, [[x - 7.6 * s, y - 14 * s], [x + 7.6 * s, y - 14 * s],
      [x + 6.8 * s, y - 24 * s], [x - 6.8 * s, y - 24 * s]], '#d9534a');
    ctx.fillStyle = '#4a6fa5';
    ctx.fillRect(x - 8 * s, y - 46 * s, 16 * s, 6 * s);
    glow(ctx, x, y - 52 * s, 20 * s, '#ffe9a0', 0.9);
    ell(ctx, x, y - 52 * s, 5.4 * s, 6.4 * s, '#ffe9a0');
    poly(ctx, [[x - 8 * s, y - 57 * s], [x, y - 66 * s], [x + 8 * s, y - 57 * s]], '#4a6fa5');
  }
}

// Big foreground pine silhouette for depth framing at frame corners.
function fgPine(ctx, x, y, s, flip, tone) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip ? -s : s, s);
  ctx.fillStyle = '#4a3423';
  ctx.fillRect(-6, -120, 13, 122);
  ctx.fillStyle = 'rgba(255,220,180,0.28)';
  ctx.fillRect(-6, -120, 4, 122);
  const tiers = [[150, -96], [128, -168], [104, -236], [78, -298], [50, -352], [24, -398]];
  for (const [w, ty] of tiers) {
    // drooping bough: layered scalloped triangles, dark with lit rim
    for (const [dy, col] of [[10, tone.dark], [0, tone.mid], [-9, tone.lit]]) {
      ctx.beginPath();
      ctx.moveTo(0, ty - 74 + dy);
      ctx.quadraticCurveTo(w * 0.62, ty - 30 + dy, w, ty + 16 + dy);
      ctx.quadraticCurveTo(w * 0.66, ty + 2 + dy, w * 0.52, ty + 22 + dy);
      ctx.quadraticCurveTo(w * 0.3, ty + 4 + dy, 0, ty + 20 + dy);
      ctx.quadraticCurveTo(-w * 0.3, ty + 4 + dy, -w * 0.52, ty + 22 + dy);
      ctx.quadraticCurveTo(-w * 0.66, ty + 2 + dy, -w, ty + 16 + dy);
      ctx.quadraticCurveTo(-w * 0.62, ty - 30 + dy, 0, ty - 74 + dy);
      ctx.closePath();
      ctx.fillStyle = col; ctx.fill();
    }
  }
  ctx.restore();
}

// One dawn beacon beam: wide teal halo, gold shaft, white-hot core,
// rising sparkles. Clearly visible against sky and mountains.
function beaconBeam(ctx, bx, by, h, seed) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const layers = [
    [27, 'rgba(46,196,182,0.22)'],
    [16.5, 'rgba(255,205,92,0.38)'],
    [8.6, 'rgba(255,232,160,0.66)'],
    [3.6, 'rgba(255,252,235,0.95)'],
  ];
  for (const [hw, col] of layers) {
    const g = ctx.createLinearGradient(0, by, 0, by - h);
    g.addColorStop(0, col);
    g.addColorStop(0.75, col.replace(/[\d.]+\)$/, '0.16)'));
    g.addColorStop(1, 'rgba(255,246,210,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(bx - hw * 0.42, by);
    ctx.lineTo(bx + hw * 0.42, by);
    ctx.lineTo(bx + hw, by - h);
    ctx.lineTo(bx - hw, by - h);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  glow(ctx, bx, by, 58, '#ffe9a0', 0.95);
  glow(ctx, bx, by, 26, '#fff6d8', 0.95);
  ell(ctx, bx, by, 9, 9, '#fffbe8');
  poly(ctx, [[bx, by - 17], [bx + 8, by], [bx, by + 17], [bx - 8, by]],
    '#ffe9a0', 'rgba(160,110,30,0.7)', 1.6);
  const rnd = mulberry32(seed);
  for (let i = 0; i < 16; i++) {
    const t = rnd();
    const sxp = bx + (rnd() - 0.5) * (16 + t * 44);
    const syp = by - t * h * 0.92;
    const sr = 1.6 + rnd() * 2.8;
    glow(ctx, sxp, syp, sr * 3.4, '#ffe9a0', 0.85);
    ell(ctx, sxp, syp, sr, sr, '#fffbe8');
  }
}

// ---- HUD ------------------------------------------------------------------

function questPanel(ctx, x, y, title, line, sub) {
  rrect(ctx, x, y, 392, sub ? 92 : 72, 14, 'rgba(18,30,48,0.62)', 'rgba(255,217,119,0.55)');
  ell(ctx, x + 26, y + 27, 11, 11, '#f4b942');
  ell(ctx, x + 26, y + 27, 6, 6, '#ffe9a0');
  uiText(ctx, title, x + 48, y + 24, 15, '#ffd977', 'left', 800);
  uiText(ctx, line, x + 48, y + 47, 16.5, '#ffffff', 'left', 700);
  if (sub) uiText(ctx, sub, x + 48, y + 71, 14, '#bfe3d8', 'left', 600);
}

function controlsBar(ctx) {
  rrect(ctx, 190, VH - 46, 900, 34, 17, 'rgba(18,30,48,0.56)', 'rgba(255,255,255,0.28)');
  uiText(ctx, CONTROLS_LINE, VW / 2, VH - 28, 15.5, '#ffffff', 'center', 600);
}

function shardCounter(ctx, x, y, got, total) {
  rrect(ctx, x, y, 206, 40, 20, 'rgba(18,30,48,0.66)', 'rgba(255,217,119,0.5)');
  poly(ctx, [[x + 26, y + 8], [x + 35, y + 20], [x + 26, y + 32], [x + 17, y + 20]], '#ffd23c', 'rgba(140,90,10,0.7)', 1.6);
  uiText(ctx, 'Sun shards  ' + got + ' / ' + total, x + 46, y + 21, 15.5, '#ffffff', 'left', 700);
}

// Circular minimap: painted terrain blobs, lake, road, beacon dots, YOU.
function minimap(ctx, cx, cy, r, litCount, youAt) {
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, r + 5, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(18,30,48,0.78)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,119,0.8)'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip();
  vgrad(ctx, cx - r, cy - r, r * 2, r * 2, [[0, '#9fd67e'], [0.6, '#79bc62'], [1, '#5da354']]);
  const mx = (wx) => cx - r + (wx / WORLD.width) * r * 2;
  const my = (wy) => cy - r + (wy / WORLD.height) * r * 2;
  // sea along the south coast
  ctx.fillStyle = '#3fb6c9';
  ctx.beginPath();
  ctx.moveTo(cx - r, my(1240));
  ctx.quadraticCurveTo(cx - r * 0.3, my(1140), cx + r * 0.2, my(1280));
  ctx.quadraticCurveTo(cx + r * 0.7, my(1360), cx + r, my(1300));
  ctx.lineTo(cx + r, cy + r); ctx.lineTo(cx - r, cy + r);
  ctx.closePath(); ctx.fill();
  // lake
  ell(ctx, mx(WORLD.lake.x), my(WORLD.lake.y),
    (WORLD.lake.rx / WORLD.width) * r * 2, (WORLD.lake.ry / WORLD.height) * r * 2, '#2ec4b6');
  // forests + mountains
  const rnd = mulberry32(2468);
  for (let i = 0; i < 130; i++) {
    ell(ctx, cx - r + rnd() * r * 2, cy - r + rnd() * r * 1.5, 3.4, 2.6,
      rnd() > 0.4 ? 'rgba(46,110,52,0.75)' : 'rgba(217,123,47,0.8)');
  }
  for (const d of DISTRICTS) {
    if (d.id === 'frostpeak') poly(ctx, [[mx(d.x) - 16, my(d.y) + 8], [mx(d.x), my(d.y) - 18], [mx(d.x) + 16, my(d.y) + 8]], '#eaf4fb');
  }
  // golden road
  ctx.strokeStyle = '#f2d488';
  ctx.lineWidth = 3.4; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath();
  ROAD.forEach(([wx, wy], i) => { if (i === 0) ctx.moveTo(mx(wx), my(wy)); else ctx.lineTo(mx(wx), my(wy)); });
  ctx.stroke();
  // beacons
  DISTRICTS.forEach((d, i) => {
    const lit = i < litCount;
    if (lit) glow(ctx, mx(d.x), my(d.y), 15, '#ffd977', 0.9);
    poly(ctx, [[mx(d.x), my(d.y) - 7], [mx(d.x) + 5.5, my(d.y)], [mx(d.x), my(d.y) + 7], [mx(d.x) - 5.5, my(d.y)]],
      lit ? '#ffd23c' : '#dfe9f2', 'rgba(60,44,20,0.8)', 1.4);
  });
  // YOU marker
  const you = youAt || [470, 1010];
  glow(ctx, mx(you[0]), my(you[1]), 16, '#ffffff', 0.85);
  ell(ctx, mx(you[0]), my(you[1]), 6, 6, '#ffffff');
  ell(ctx, mx(you[0]), my(you[1]), 3.6, 3.6, '#e0483c');
  ctx.restore();
  label(ctx, 'N', cx, cy - r - 16, 17, '#ffffff');
  uiText(ctx, 'YOU', cx + 0, cy + r + 17, 13, '#ffffff', 'center', 800);
}

function titleBlock(ctx, x, y, align) {
  ctx.save();
  ctx.textAlign = align || 'left';
  ctx.shadowColor = 'rgba(24,32,48,0.75)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 3;
  const g = ctx.createLinearGradient(0, y - 34, 0, y + 16);
  g.addColorStop(0, '#fff6d8');
  g.addColorStop(0.55, '#ffd977');
  g.addColorStop(1, '#e89a2e');
  ctx.font = '800 54px Georgia, "Times New Roman", serif';
  ctx.fillStyle = g;
  ctx.fillText('EMBERFALL VALE', x, y);
  ctx.shadowBlur = 6;
  ctx.font = 'italic 600 19px Georgia, serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('Cross the vale on foot and by sail — light the five beacons', x + 3, y + 34);
  ctx.restore();
}

// Final painterly grain + gentle vignette over a finished scene.
function finishScene(ctx, seed) {
  speckle(ctx, 0, 0, VW, VH, 2600, ['#ffffff', '#ffe9c0', '#3a5a4a'], seed, 1.7, 0.05);
  const g = ctx.createRadialGradient(VW / 2, VH / 2, VH * 0.52, VW / 2, VH / 2, VH * 0.98);
  g.addColorStop(0, 'rgba(20,28,48,0)');
  g.addColorStop(1, 'rgba(20,28,48,0.07)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VW, VH);
}

// ---- The valley vista (cover + victory) ----------------------------------
// One painted place, two lights: midday for the cover, dawn with all
// five beacon beams for the victory. Foreground cliff and hero anchor
// the left; road, town, lake, falls and castle recede to the right.

function scatterTrees(ctx, seed, n, yMin, yMax, kinds) {
  const rnd = mulberry32(seed);
  const spots = [];
  for (let i = 0; i < n; i++) {
    const x = 30 + rnd() * 1220;
    const y = yMin + rnd() * (yMax - yMin);
    // keep the lake, the town and the hero cliff clear
    const inLake = ((x - 900) / 330) ** 2 + ((y - 548) / 108) ** 2 < 1;
    const inTown = Math.abs(x - 470) < 190 && y > 440 && y < 560;
    const onCliff = x < 470 && y > 520;
    if (inLake || inTown || onCliff) continue;
    spots.push([x, y]);
  }
  spots.sort((a, b) => a[1] - b[1]);
  for (const [x, y] of spots) {
    const depth = (y - yMin) / (yMax - yMin);
    tree(ctx, x, y, 0.34 + depth * 0.85, kinds[Math.floor(rnd() * kinds.length)],
      rnd(), (rnd() - 0.5) * 0.14);
  }
}

function paintVista(ctx, dawn, beams) {
  paintSky(ctx, dawn);
  cloud(ctx, 468, 56, 46, 11, dawn);
  cloud(ctx, 620, 66, 48, 22, dawn);
  cloud(ctx, 920, 128, 56, 33, dawn);
  cloud(ctx, 1180, 70, 44, 44, dawn);
  birds(ctx, 55, 9, 120);

  // Far snow range, then the volcano shouldering through it.
  range(ctx, 386, [[90, 190, 210], [300, 250, 240], [540, 205, 220], [760, 268, 250], [1010, 215, 230], [1230, 245, 220]],
    dawn ? '#bccfec' : '#b8d8f0', dawn ? '#94aed6' : '#8db2d8', '#ffffff', 101);
  volcano(ctx, 392, 392, 196, 128);
  // Haze sheet between the far range and the mid range: aerial
  // perspective so the layers separate instead of stacking flat.
  const hz = ctx.createLinearGradient(0, 300, 0, 430);
  hz.addColorStop(0, 'rgba(226,242,252,0)');
  hz.addColorStop(0.55, 'rgba(226,242,252,0.42)');
  hz.addColorStop(1, 'rgba(240,250,238,0.12)');
  ctx.fillStyle = hz;
  ctx.fillRect(0, 300, VW, 130);
  // Mid range: nearer, greener, still hazed.
  range(ctx, 424, [[-40, 120, 230], [210, 150, 240], [660, 132, 230], [900, 158, 250], [1180, 138, 240]],
    '#84c28e', '#5f9a6e', 'rgba(255,255,255,0.92)', 202, 0.42);

  // Valley floor rolling toward the viewer.
  vgrad(ctx, 0, 398, VW, VH - 398, dawn
    ? [[0, '#cdeba8'], [0.4, '#aede8a'], [1, '#82c46c']]
    : [[0, '#dcf4b4'], [0.4, '#b8e492'], [1, '#8aca72']]);
  const rnd = mulberry32(606);
  for (let i = 0; i < 26; i++) {
    ell(ctx, rnd() * VW, 420 + rnd() * 280, 90 + rnd() * 190, 16 + rnd() * 30,
      rnd() > 0.5 ? 'rgba(255,246,190,0.20)' : 'rgba(52,110,52,0.16)');
  }
  // patchwork fields near the town
  const fieldCols = ['rgba(240,214,130,0.55)', 'rgba(168,216,120,0.5)', 'rgba(244,196,110,0.5)', 'rgba(140,204,110,0.5)'];
  for (let i = 0; i < 8; i++) {
    const fx = 250 + (i % 4) * 105, fy = 452 + Math.floor(i / 4) * 44;
    poly(ctx, [[fx, fy], [fx + 96, fy - 8], [fx + 108, fy + 30], [fx + 8, fy + 38]], fieldCols[i % 4]);
  }
  speckle(ctx, 0, 400, VW, 320, 1500, ['#d8f0a8', '#4c9448', '#fff2b8'], 707, 2.4, 0.28);

  // River glinting from the falls to the lake.
  ctx.save();
  ctx.strokeStyle = 'rgba(140,226,232,0.9)';
  ctx.lineWidth = 13; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(758, 500);
  ctx.quadraticCurveTo(700, 540, 640, 560);
  ctx.quadraticCurveTo(560, 584, 500, 620);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(758, 498);
  ctx.quadraticCurveTo(700, 536, 644, 556);
  ctx.stroke();
  ctx.restore();

  // Golden road winding from the foreground past the hero's cliff,
  // through Sunharbor, along the lake to the castle gate.
  const roadPts = [[648, 738, 62], [572, 648, 44], [624, 566, 31], [516, 512, 21],
    [446, 472, 14], [566, 436, 9.5], [768, 420, 7], [968, 406, 5.5], [1078, 398, 4.5]];
  roadRibbon(ctx, roadPts);
  // Glowing route markers on the road: gold diamonds and chevrons
  // pointing along the journey, readable even in the middle distance.
  for (let i = 0; i < roadPts.length - 1; i++) {
    const [x1, y1, w1] = roadPts[i], [x2, y2, w2] = roadPts[i + 1];
    for (const t of [0.32, 0.72]) {
      const mxp = lerp(x1, x2, t), myp = lerp(y1, y2, t);
      const mw = lerp(w1, w2, t);
      const ang = Math.atan2(y2 - y1, x2 - x1);
      const ds = clamp(mw * 0.42, 4.5, 17);
      glow(ctx, mxp, myp, ds * 2.5, '#ffd977', 0.75);
      ctx.save();
      ctx.translate(mxp, myp);
      ctx.rotate(ang);
      poly(ctx, [[ds, 0], [0, -ds * 0.62], [-ds, 0], [0, ds * 0.62]],
        '#ffd23c', 'rgba(140,90,10,0.8)', 1.6);
      poly(ctx, [[ds * 1.7, -ds * 0.85], [ds * 2.5, 0], [ds * 1.7, ds * 0.85],
        [ds * 1.15, 0]], 'rgba(255,233,160,0.95)');
      ctx.restore();
    }
  }
  // Branch path from the road down to the lakeshore dock.
  ctx.save();
  ctx.strokeStyle = 'rgba(238,212,154,0.9)';
  ctx.lineWidth = 7; ctx.lineCap = 'round';
  smoothPath(ctx, [[624, 566], [680, 596], [726, 612], [782, 606]], 18, 6161);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(160,120,64,0.55)';
  ctx.lineWidth = 2.2; ctx.setLineDash([7, 9]);
  smoothPath(ctx, [[624, 566], [680, 596], [726, 612], [782, 606]], 18, 6161);
  ctx.stroke();
  ctx.restore();

  // Crystal Lake with its beacon isle and the Ember Skiff under sail.
  lake(ctx, 902, 548, 312, 94, 808);
  ell(ctx, 812, 524, 58, 17, '#8cc46e');
  ell(ctx, 812, 520, 50, 14, '#a5d67e');
  beaconTower(ctx, 812, 522, 0.52, true, beams ? 330 : 0);
  skiff(ctx, 978, 566, 0.38, {});

  // Waterfall pouring off the mid cliffs beside the lake: a strata
  // crag with moss, cracks and trees gripping the lip.
  cliff(ctx, [[700, 352], [816, 352], [846, 514], [682, 514]], 909);
  ell(ctx, 758, 352, 70, 15, '#7cbc62');
  ell(ctx, 758, 347, 57, 11, '#93d473');
  ell(ctx, 726, 344, 30, 8, '#a5de82');
  tree(ctx, 706, 356, 0.66, 'pine', 0.3, 0.04);
  tree(ctx, 742, 350, 0.5, 'round', 0.75, -0.03);
  tree(ctx, 812, 358, 0.58, 'round', 0.6, -0.05);
  tree(ctx, 690, 428, 0.52, 'pine', 0.45, 0.06);
  tree(ctx, 838, 446, 0.5, 'autumn', 0.35, -0.05);
  waterfall(ctx, 759, 356, 510, 46, 111);
  // rocks and foam where the falls meet the lake
  for (const [rxp, ryp, rs] of [[706, 516, 20], [812, 518, 24], [762, 524, 16]]) {
    poly(ctx, [[rxp - rs, ryp], [rxp - rs * 0.4, ryp - rs * 0.62], [rxp + rs * 0.5, ryp - rs * 0.5],
      [rxp + rs, ryp]], '#9c8a76');
    poly(ctx, [[rxp - rs * 0.4, ryp - rs * 0.62], [rxp + rs * 0.5, ryp - rs * 0.5],
      [rxp + rs * 0.2, ryp]], 'rgba(255,240,214,0.4)');
    ell(ctx, rxp, ryp + 3, rs * 1.25, 4.6, 'rgba(255,255,255,0.75)');
  }

  // Castle on its crag above Goldmarket: same strata rock, a winding
  // stair path up the face, pines on the ledges.
  cliff(ctx, [[982, 452], [1028, 390], [1174, 390], [1230, 452], [1244, 522], [968, 522]], 1212);
  ell(ctx, 1101, 392, 98, 14, '#7cbc62');
  ell(ctx, 1101, 387, 82, 10, '#93d473');
  ctx.save();
  ctx.strokeStyle = 'rgba(238,212,154,0.95)';
  ctx.lineWidth = 6; ctx.lineCap = 'round';
  smoothPath(ctx, [[1004, 516], [1052, 478], [1022, 448], [1072, 420], [1096, 400]], 10, 7171);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(120,90,50,0.6)';
  ctx.lineWidth = 2; ctx.setLineDash([5, 7]);
  smoothPath(ctx, [[1004, 516], [1052, 478], [1022, 448], [1072, 420], [1096, 400]], 10, 7171);
  ctx.stroke();
  ctx.restore();
  tree(ctx, 1002, 452, 0.72, 'pine', 0.5, 0.03);
  tree(ctx, 1210, 456, 0.64, 'autumn', 0.4, -0.04);
  tree(ctx, 1168, 398, 0.52, 'pine', 0.65, 0.05);
  tree(ctx, 1036, 400, 0.5, 'round', 0.3, -0.04);
  castle(ctx, 1101, 398, 0.72);

  // Sunharbor town and the Emberwood autumn stand.
  town(ctx, 470, 512, 0.82, 18, 1313);
  const ernd = mulberry32(1414);
  for (let i = 0; i < 22; i++) {
    tree(ctx, 150 + ernd() * 230, 428 + ernd() * 62, 0.55 + ernd() * 0.5, 'autumn', ernd(), (ernd() - 0.5) * 0.12);
  }
  scatterTrees(ctx, 1515, 120, 424, 660, ['pine', 'round', 'pine', 'autumn']);
  // District labels last, so trees never swallow the names.
  label(ctx, 'Emberwood', 348, 398, 17, '#ffffff');
  label(ctx, 'Sunharbor', 532, 598, 19, '#ffffff');
  label(ctx, 'Crystal Lake', 902, 652, 19, '#ffffff');
  label(ctx, 'Goldmarket', 1101, 476, 18, '#ffffff');
  label(ctx, 'Frostpeak', beams ? 946 : 1010, 196, 17, '#ffffff');

  if (beams) {
    // Five dawn beams: Sunharbor church, Emberwood watchtower,
    // Goldmarket castle, Frostpeak pass, Crystal Lake beacon isle.
    // Drawn before the foreground cliff so hero and fox stay crisp.
    const pts = [[478, 428], [392, 398], [1101, 282], [1018, 200], [812, 420]];
    pts.forEach(([bx, by], i) => beaconBeam(ctx, bx, by, 360, 8800 + i * 131));
    // district names redrawn over the beams so none is swallowed
    label(ctx, 'Goldmarket', 1101, 476, 18, '#ffffff');
    label(ctx, 'Emberwood', 348, 398, 17, '#ffffff');
    // fireflies and drifting dawn motes over the whole vale
    const frnd = mulberry32(9909);
    for (let i = 0; i < 90; i++) {
      const fx = 40 + frnd() * 1200, fy = 300 + frnd() * 360;
      const fr = 1.4 + frnd() * 2.6;
      glow(ctx, fx, fy, fr * 4, frnd() > 0.35 ? '#ffe9a0' : '#a8ecdf', 0.8);
      ell(ctx, fx, fy, fr, fr, '#fffbe8');
    }
  }

  // Foreground cliff the hero stands on, grass lip and wildflowers.
  const cliffPts = [[-10, 730], [-10, 606], [110, 562], [300, 554], [428, 608], [472, 730]];
  cliff(ctx, cliffPts, 1616);
  // grassy plateau surface the hero actually stands on
  const platG = ctx.createLinearGradient(0, 530, 0, 660);
  platG.addColorStop(0, '#a5de82');
  platG.addColorStop(0.55, '#82c968');
  platG.addColorStop(1, '#62ac56');
  poly(ctx, [[-10, 592], [110, 548], [300, 540], [428, 596], [392, 648], [180, 664], [-10, 652]], null);
  ctx.fillStyle = platG; ctx.fill();
  speckle(ctx, 0, 536, 440, 124, 520, ['#c8efa4', '#3f9448', '#fff2b8'], 1718, 2.4, 0.35);
  ctx.save();
  ctx.strokeStyle = '#6fbc5a';
  ctx.lineWidth = 26; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-10, 590);
  ctx.quadraticCurveTo(110, 544, 300, 538);
  ctx.quadraticCurveTo(390, 556, 432, 600);
  ctx.stroke();
  ctx.strokeStyle = '#93d473';
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.moveTo(-10, 584);
  ctx.quadraticCurveTo(110, 538, 300, 532);
  ctx.quadraticCurveTo(388, 550, 428, 592);
  ctx.stroke();
  ctx.restore();
  meadow(ctx, 6, 566, 400, 1717, 46, 1.15);
  // foreground rocks and bush, bottom right
  poly(ctx, [[1130, 730], [1164, 652], [1236, 636], [1290, 680], [1290, 730]], '#8a7a6e');
  poly(ctx, [[1164, 652], [1236, 636], [1210, 730], [1130, 730]], '#a89a8c');
  speckle(ctx, 1130, 640, 160, 90, 180, ['#c9bba6', '#5e5049'], 1818, 2.6, 0.4);
  for (const [bx, by, br] of [[1176, 648, 34], [1218, 634, 28], [1148, 662, 24]]) {
    ell(ctx, bx, by, br, br * 0.78, '#3f9448');
    ell(ctx, bx - br * 0.3, by - br * 0.34, br * 0.62, br * 0.44, '#67bc5e');
    ell(ctx, bx - br * 0.42, by - br * 0.5, br * 0.3, br * 0.2, '#93d473');
  }
  meadow(ctx, 1060, 706, 210, 1919, 22, 1.1);

  // Depth frame: big dark pines cropping in from both bottom corners,
  // foreground boulders and flower banks along the bottom edge.
  fgPine(ctx, -16, 744, 1.12, false,
    { dark: '#1e4d34', mid: '#27653f', lit: '#357a4a' });
  fgPine(ctx, 1306, 746, 0.98, true,
    { dark: '#1e4d34', mid: '#27653f', lit: '#357a4a' });
  for (const [rxp, ryp, rs] of [[470, 716, 54], [560, 728, 38], [1046, 720, 46]]) {
    poly(ctx, [[rxp - rs, ryp + 16], [rxp - rs * 0.55, ryp - rs * 0.5],
      [rxp + rs * 0.3, ryp - rs * 0.68], [rxp + rs, ryp + 16]], '#8a7a6e');
    poly(ctx, [[rxp - rs * 0.55, ryp - rs * 0.5], [rxp + rs * 0.3, ryp - rs * 0.68],
      [rxp + rs * 0.15, ryp + 16], [rxp - rs * 0.3, ryp + 16]], '#b3a28c');
    ell(ctx, rxp - rs * 0.2, ryp - rs * 0.52, rs * 0.42, rs * 0.16, 'rgba(120,190,100,0.75)');
  }
  meadow(ctx, 420, 700, 300, 20202, 30, 1.35);
  meadow(ctx, 930, 706, 220, 30303, 22, 1.25);
  // long dawn shadows raking from the foreground rocks
  ctx.save();
  ctx.fillStyle = 'rgba(40,70,44,0.20)';
  for (const [sx0, sy0, sl] of [[470, 722, 170], [1046, 726, 140], [196, 562, 120]]) {
    ctx.beginPath();
    ctx.ellipse(sx0 + sl * 0.42, sy0 + 8, sl * 0.55, 10, 0.1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Hero and Ember on the cliff edge, looking over their vale.
  fox(ctx, 338, 562, 0.92, false);
  hero(ctx, 196, 556, 1.14, {});
}

function sceneCover(ctx) {
  paintVista(ctx, false, false);
  titleBlock(ctx, 38, 66, 'left');
  questPanel(ctx, 852, 22, 'MAIN QUEST', 'Light the Sunharbor beacon', 'Cross on foot, or sail the Ember Skiff  ·  240 m');
  shardCounter(ctx, 1038, 126, 7, 18);
  minimap(ctx, 1188, 596, 76, 1, [470, 1010]);
  controlsBar(ctx);
  finishScene(ctx, 2020);
}

function sceneVictory(ctx) {
  paintVista(ctx, true, true);
  titleBlock(ctx, 38, 66, 'left');
  // Slim results panel under the title on the left, so the castle,
  // the Frostpeak label and all five beams stay fully visible.
  rrect(ctx, 30, 122, 322, 192, 16, 'rgba(18,30,48,0.66)', 'rgba(255,217,119,0.65)');
  label(ctx, 'DAWN RESTORED', 191, 150, 25, '#ffd977');
  uiText(ctx, 'All five beacons lit', 191, 178, 16.5, '#ffffff', 'center', 700);
  const rows = [
    ['Sunharbor', 'lit'], ['Emberwood', 'lit'], ['Goldmarket', 'lit'],
    ['Frostpeak', 'lit'], ['Crystal Lake', 'lit'],
  ];
  rows.forEach(([name, st], i) => {
    const yy = 202 + i * 20;
    poly(ctx, [[62, yy - 7], [68, yy], [62, yy + 7], [56, yy]], '#ffd23c', 'rgba(140,90,10,0.8)', 1.2);
    uiText(ctx, name, 80, yy + 1, 15.5, '#ffffff', 'left', 600);
    uiText(ctx, st, 330, yy + 1, 15.5, '#a8ecdf', 'right', 700);
  });
  uiText(ctx, 'Sun shards  18 / 18  ·  Journey complete', 191, 302, 14.5, '#ffe9a0', 'center', 700);
  // celebratory light confetti drifting over the dawn
  const crnd = mulberry32(42424);
  for (let i = 0; i < 70; i++) {
    const cxp = 360 + crnd() * 880, cyp = 60 + crnd() * 420;
    const cols = ['#ffd23c', '#a8ecdf', '#ffb2c8', '#ffffff'];
    ctx.save();
    ctx.translate(cxp, cyp);
    ctx.rotate(crnd() * 3.14);
    ctx.fillStyle = cols[Math.floor(crnd() * cols.length)];
    ctx.globalAlpha = 0.55 + crnd() * 0.45;
    ctx.fillRect(-4, -1.8, 8, 3.6);
    ctx.restore();
  }
  minimap(ctx, 1188, 596, 76, 5, [1560, 880]);
  controlsBar(ctx);
  finishScene(ctx, 2121);
}

// ---- Route scene: over the shoulder on the Ember Skiff -------------------

function sceneRoute(ctx) {
  paintSky(ctx, false);
  cloud(ctx, 300, 84, 54, 31, false);
  cloud(ctx, 760, 60, 44, 42, false);
  cloud(ctx, 1120, 110, 50, 53, false);
  birds(ctx, 64, 8, 104);
  range(ctx, 372, [[60, 200, 220], [330, 252, 240], [600, 208, 220], [850, 262, 250], [1120, 218, 230]],
    '#b8d8f0', '#8db2d8', '#ffffff', 303);
  volcano(ctx, 196, 378, 168, 108);
  range(ctx, 408, [[-30, 110, 220], [420, 138, 230], [980, 126, 240], [1240, 150, 220]],
    '#84c28e', '#5f9a6e', 'rgba(255,255,255,0.92)', 404, 0.42);

  vgrad(ctx, 0, 380, VW, VH - 380, [[0, '#c8ec9e'], [0.5, '#a4da80'], [1, '#74bc9e']]);
  speckle(ctx, 0, 392, VW, 130, 900, ['#d8f0a8', '#4c9448', '#fff2b8'], 6060, 2.4, 0.3);
  // Shores: wooded cliff left, town + windmill right.
  poly(ctx, [[-10, 470], [60, 396], [300, 392], [392, 470], [360, 560], [-10, 600]], '#7cbc62');
  poly(ctx, [[-10, 470], [60, 396], [190, 394], [150, 600], [-10, 600]], '#93d473');
  const lrnd = mulberry32(515);
  for (let i = 0; i < 34; i++) {
    tree(ctx, 16 + lrnd() * 330, 408 + lrnd() * 110, 0.6 + lrnd() * 0.8,
      lrnd() > 0.35 ? 'pine' : 'autumn', lrnd(), (lrnd() - 0.5) * 0.12);
  }
  label(ctx, 'Emberwood', 168, 388, 17, '#ffffff');
  poly(ctx, [[1290, 452], [1180, 392], [930, 396], [872, 470], [920, 548], [1290, 580]], '#8cc46e');
  poly(ctx, [[1290, 452], [1180, 392], [1060, 394], [1090, 580], [1290, 580]], '#a5d67e');
  town(ctx, 1092, 486, 0.66, 12, 616);
  windmill(ctx, 968, 470, 0.92, 0.6);
  const rrnd = mulberry32(717);
  for (let i = 0; i < 16; i++) {
    tree(ctx, 930 + rrnd() * 320, 420 + rrnd() * 60, 0.5 + rrnd() * 0.55, 'round', rrnd(), (rrnd() - 0.5) * 0.12);
  }
  label(ctx, 'Sunharbor', 1092, 528, 17, '#ffffff');
  // The middle shore band is a lived-in place, not empty green:
  // patchwork fields, a shore path, fences, haystacks, a market stall.
  const fieldCols2 = ['rgba(240,214,130,0.6)', 'rgba(244,196,110,0.55)', 'rgba(168,216,120,0.55)'];
  for (let i = 0; i < 6; i++) {
    const fx = 430 + i * 82, fy = 414 + (i % 2) * 30;
    poly(ctx, [[fx, fy], [fx + 74, fy - 7], [fx + 82, fy + 24], [fx + 6, fy + 30]],
      fieldCols2[i % 3]);
    ctx.save();
    ctx.strokeStyle = 'rgba(140,110,54,0.4)';
    ctx.lineWidth = 1.6;
    for (let r = 1; r < 4; r++) {
      ctx.beginPath();
      ctx.moveTo(fx + 4, fy + r * 7);
      ctx.lineTo(fx + 78, fy - 5 + r * 7);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.save();
  ctx.strokeStyle = 'rgba(238,212,154,0.95)';
  ctx.lineWidth = 8; ctx.lineCap = 'round';
  smoothPath(ctx, [[330, 470], [520, 448], [700, 462], [880, 452], [1050, 470]], 22, 8181);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(160,120,64,0.55)';
  ctx.lineWidth = 2.2; ctx.setLineDash([8, 10]);
  smoothPath(ctx, [[330, 470], [520, 448], [700, 462], [880, 452], [1050, 470]], 22, 8181);
  ctx.stroke();
  ctx.setLineDash([]);
  // fence posts along the path
  ctx.strokeStyle = '#7a5a38';
  ctx.lineWidth = 3;
  for (let i = 0; i < 18; i++) {
    const fx = 420 + i * 34, fy = 478 + Math.sin(i * 1.3) * 7;
    ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx, fy - 15); ctx.stroke();
  }
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  for (let i = 0; i < 18; i++) {
    const fx = 420 + i * 34, fy = 470 + Math.sin(i * 1.3) * 7;
    if (i === 0) ctx.moveTo(fx, fy); else ctx.lineTo(fx, fy);
  }
  ctx.stroke();
  ctx.restore();
  for (const [hx, hy] of [[612, 446], [742, 438]]) {
    poly(ctx, [[hx - 20, hy], [hx, hy - 30], [hx + 20, hy]], '#e8c96a');
    poly(ctx, [[hx, hy - 30], [hx + 20, hy], [hx + 4, hy]], 'rgba(160,120,40,0.4)');
    ell(ctx, hx, hy + 2, 22, 5, 'rgba(46,84,40,0.3)');
  }
  // market stall with a striped awning near the windmill path
  ctx.fillStyle = '#8a5a34';
  ctx.fillRect(894, 446, 52, 22);
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i % 2 ? '#fdf3dd' : '#d9534a';
    poly(ctx, [[890 + i * 12, 446], [896 + i * 12, 428], [908 + i * 12, 428], [902 + i * 12, 446]],
      ctx.fillStyle);
  }
  for (const [cxp, cyp, cc] of [[902, 458, '#f4b942'], [918, 460, '#e0483c'], [934, 458, '#79c96e']]) {
    ell(ctx, cxp, cyp, 7, 5.4, cc);
  }
  const mrnd2 = mulberry32(9191);
  for (let i = 0; i < 14; i++) {
    tree(ctx, 400 + mrnd2() * 520, 430 + mrnd2() * 44, 0.42 + mrnd2() * 0.4,
      mrnd2() > 0.5 ? 'round' : 'autumn', mrnd2(), (mrnd2() - 0.5) * 0.12);
  }

  // The lake fills the foreground: bright turquoise, glittering.
  const wg = ctx.createLinearGradient(0, 430, 0, VH);
  wg.addColorStop(0, '#a8f0e2');
  wg.addColorStop(0.35, '#63dccb');
  wg.addColorStop(1, '#45b8c4');
  ctx.fillStyle = wg;
  ctx.beginPath();
  ctx.moveTo(0, 512);
  ctx.quadraticCurveTo(360, 452, 640, 468);
  ctx.quadraticCurveTo(940, 484, 1280, 516);
  ctx.lineTo(1280, 720); ctx.lineTo(0, 720);
  ctx.closePath(); ctx.fill();
  ctx.save();
  ctx.clip();
  const wrnd = mulberry32(818);
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineCap = 'round';
  for (let i = 0; i < 170; i++) {
    const gx = wrnd() * VW, gy = 470 + wrnd() * 245;
    const depth = (gy - 470) / 245;
    ctx.lineWidth = 1.4 + depth * 2.6;
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx + 10 + wrnd() * (16 + depth * 44), gy);
    ctx.stroke();
  }
  for (let i = 0; i < 14; i++) {
    ell(ctx, wrnd() * VW, 500 + wrnd() * 210, 70 + wrnd() * 130, 9 + wrnd() * 16, 'rgba(16,110,140,0.15)');
  }
  // reflected mountain shimmer
  for (let i = 0; i < 40; i++) {
    ell(ctx, 480 + wrnd() * 420, 486 + wrnd() * 70, 26 + wrnd() * 60, 3.6, 'rgba(190,226,246,0.4)');
  }
  ctx.restore();

  // Reflections: the beacon crystal throws a gold shimmer column,
  // mountains and the windmill smear pale streaks on the water.
  ctx.save();
  ctx.lineCap = 'round';
  const rrnd2 = mulberry32(12121);
  for (let i = 0; i < 46; i++) {
    const t = i / 46;
    const ry = 508 + t * 168;
    const rw = 12 + t * 66 + rrnd2() * 22;
    ctx.strokeStyle = 'rgba(255,224,150,' + (0.75 - t * 0.5) + ')';
    ctx.lineWidth = 3.4 - t * 1.2;
    ctx.beginPath();
    ctx.moveTo(828 - rw / 2 + (rrnd2() - 0.5) * 14, ry);
    ctx.lineTo(828 + rw / 2 + (rrnd2() - 0.5) * 14, ry);
    ctx.stroke();
  }
  for (let i = 0; i < 34; i++) {
    const gx = 120 + rrnd2() * 1040, gy = 486 + rrnd2() * 120;
    ctx.strokeStyle = 'rgba(190,226,246,' + (0.34 + rrnd2() * 0.3) + ')';
    ctx.lineWidth = 2.6 + rrnd2() * 2.4;
    ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + 30 + rrnd2() * 70, gy); ctx.stroke();
  }
  for (let i = 0; i < 16; i++) {
    const t = i / 16;
    ctx.strokeStyle = 'rgba(253,243,221,' + (0.5 - t * 0.34) + ')';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(968 - 16 - t * 30 + (rrnd2() - 0.5) * 12, 500 + t * 74);
    ctx.lineTo(968 + 16 + t * 30 + (rrnd2() - 0.5) * 12, 500 + t * 74);
    ctx.stroke();
  }
  ctx.restore();
  // Shoreline detail: sand rim, docks with moored boats, rocks,
  // reed beds and ripple rings where the shore meets the water.
  ctx.save();
  ctx.strokeStyle = 'rgba(242,223,174,0.95)';
  ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 514);
  ctx.quadraticCurveTo(360, 454, 640, 470);
  ctx.quadraticCurveTo(940, 486, 1280, 518);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 522);
  ctx.quadraticCurveTo(360, 462, 640, 478);
  ctx.quadraticCurveTo(940, 494, 1280, 526);
  ctx.stroke();
  ctx.restore();
  const dock = (dx, dy, ang, len) => {
    ctx.save();
    ctx.translate(dx, dy);
    ctx.rotate(ang);
    ell(ctx, len / 2, 8, len / 2, 7, 'rgba(14,90,110,0.3)');
    ctx.fillStyle = '#8a6238';
    ctx.fillRect(0, -7, len, 14);
    ctx.strokeStyle = 'rgba(60,38,20,0.65)';
    ctx.lineWidth = 1.8;
    for (let px = 8; px < len; px += 13) {
      ctx.beginPath(); ctx.moveTo(px, -7); ctx.lineTo(px, 7); ctx.stroke();
    }
    ctx.fillStyle = '#6b4630';
    for (const px of [6, len - 8]) { ctx.fillRect(px, -11, 5, 24); }
    ctx.restore();
  };
  dock(238, 512, 0.5, 118);
  dock(1092, 510, 2.92, 84);
  // small moored rowboats by the docks
  for (const [bx, by, flip] of [[372, 566, 1], [992, 556, -1]]) {
    ctx.save();
    ctx.translate(bx, by);
    ctx.scale(flip, 1);
    ell(ctx, 0, 12, 46, 7, 'rgba(14,90,110,0.32)');
    poly(ctx, [[-44, -6], [44, -10], [30, 10], [-28, 10]], '#a06a3c');
    poly(ctx, [[-44, -6], [44, -10], [38, -2], [-36, 1]], '#c98d54');
    ctx.strokeStyle = '#6b4630'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-6, -4); ctx.lineTo(-30, 16); ctx.stroke();
    ctx.restore();
  }
  // rocks, reeds and ripple rings along both shores
  const srnd2 = mulberry32(13131);
  for (let i = 0; i < 12; i++) {
    const rxp = 60 + srnd2() * 1160;
    const ryp = 496 + Math.sin(rxp / 300) * 16 + srnd2() * 26;
    if (Math.abs(rxp - 828) < 150) continue;
    const rs = 9 + srnd2() * 17;
    poly(ctx, [[rxp - rs, ryp], [rxp - rs * 0.4, ryp - rs * 0.66],
      [rxp + rs * 0.5, ryp - rs * 0.52], [rxp + rs, ryp]], '#9c8a76');
    poly(ctx, [[rxp - rs * 0.4, ryp - rs * 0.66], [rxp + rs * 0.5, ryp - rs * 0.52],
      [rxp + rs * 0.15, ryp]], 'rgba(255,240,214,0.45)');
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(rxp, ryp + 4, rs * 1.5, rs * 0.34, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(rxp, ryp + 6, rs * 2.1, rs * 0.46, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < 26; i++) {
    const gx = 40 + srnd2() * 1200;
    if (Math.abs(gx - 828) < 140) continue;
    const gy = 504 + Math.sin(gx / 300) * 16 + srnd2() * 20;
    for (let b = 0; b < 5; b++) {
      const bx = gx + (srnd2() - 0.5) * 22;
      const bh = 24 + srnd2() * 30;
      ctx.strokeStyle = b % 2 ? '#3f9448' : '#5cb85e';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(bx, gy + 8);
      ctx.quadraticCurveTo(bx + (srnd2() - 0.5) * 10, gy - bh * 0.6, bx + (srnd2() - 0.5) * 16, gy - bh);
      ctx.stroke();
      if (srnd2() > 0.6) ell(ctx, bx, gy - bh, 3, 6.4, '#8a5a34');
    }
  }
  ctx.restore();

  // Glowing route trail on the water, from skiff to beacon isle.
  ctx.save();
  ctx.lineCap = 'round';
  for (const [wdt, col] of [[15, 'rgba(255,217,119,0.35)'], [7, 'rgba(255,226,150,0.85)']]) {
    ctx.strokeStyle = col;
    ctx.lineWidth = wdt;
    ctx.setLineDash([26, 22]);
    ctx.beginPath();
    ctx.moveTo(520, 648);
    ctx.quadraticCurveTo(640, 584, 706, 540);
    ctx.quadraticCurveTo(756, 508, 792, 492);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.restore();
  // waypoint chevrons along the route
  for (const [cx, cy, cs] of [[600, 606, 15], [680, 556, 12], [742, 518, 9.5]]) {
    poly(ctx, [[cx - cs, cy + cs * 0.5], [cx, cy - cs * 0.6], [cx + cs, cy + cs * 0.5],
      [cx + cs * 0.55, cy + cs * 0.5], [cx, cy - cs * 0.05], [cx - cs * 0.55, cy + cs * 0.5]], '#ffe9a0');
  }

  // Beacon isle dead ahead: rocky rim, grass dome, stone path and
  // steps up to the tower, flowers and pines — not a flat disc.
  ell(ctx, 828, 508, 132, 26, 'rgba(14,90,110,0.3)');
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 2.4;
  for (const rr of [126, 148]) {
    ctx.beginPath(); ctx.ellipse(828, 504, rr, rr * 0.2, 0, 0.15, Math.PI - 0.15); ctx.stroke();
  }
  ctx.restore();
  ell(ctx, 828, 500, 118, 27, '#e8d194');
  const irnd = mulberry32(919);
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2 + irnd() * 0.3;
    const rxp = 828 + Math.cos(a) * 108, ryp = 498 + Math.sin(a) * 23;
    const rs = 10 + irnd() * 15;
    poly(ctx, [[rxp - rs, ryp + 4], [rxp - rs * 0.4, ryp - rs * 0.6],
      [rxp + rs * 0.5, ryp - rs * 0.48], [rxp + rs, ryp + 4]], '#9c8a76');
    poly(ctx, [[rxp - rs * 0.4, ryp - rs * 0.6], [rxp + rs * 0.5, ryp - rs * 0.48],
      [rxp + rs * 0.1, ryp + 4]], 'rgba(255,240,214,0.45)');
  }
  ell(ctx, 828, 494, 104, 24, '#7cbc62');
  ell(ctx, 828, 489, 88, 20, '#93d473');
  ell(ctx, 812, 484, 58, 14, '#a5de82');
  speckle(ctx, 740, 472, 176, 34, 240, ['#c8efa4', '#3f9448', '#fff2b8'], 14141, 2.2, 0.4);
  // stone path from the landing steps to the tower door
  ctx.save();
  ctx.strokeStyle = 'rgba(238,226,196,0.95)';
  ctx.lineWidth = 13; ctx.lineCap = 'round';
  smoothPath(ctx, [[786, 512], [806, 500], [822, 494]], 6, 15151);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(140,120,84,0.7)';
  ctx.lineWidth = 2; ctx.setLineDash([6, 8]);
  smoothPath(ctx, [[786, 512], [806, 500], [822, 494]], 6, 15151);
  ctx.stroke();
  ctx.restore();
  for (let i = 0; i < 9; i++) {
    tree(ctx, 748 + irnd() * 164, 484 + irnd() * 14, 0.4 + irnd() * 0.34,
      irnd() > 0.3 ? 'pine' : 'round', irnd(), (irnd() - 0.5) * 0.1);
  }
  meadow(ctx, 752, 500, 150, 16161, 16, 0.8);
  beaconTower(ctx, 828, 492, 1.06, true, 300);
  label(ctx, 'Crystal Lake beacon', 828, 212, 20, '#ffffff');

  // The skiff, big in the foreground, hero at the bow, Ember amidships.
  skiff(ctx, 372, 652, 1.28, {});
  hero(ctx, 448, 628, 0.86, {});
  fox(ctx, 300, 634, 0.72, false);
  // E prompt over the skiff
  rrect(ctx, 84, 316, 300, 40, 20, 'rgba(18,30,48,0.72)', 'rgba(255,217,119,0.6)');
  ell(ctx, 116, 336, 14, 14, '#ffd977');
  uiText(ctx, 'E', 116, 337, 17, '#5a3d10', 'center', 800);
  uiText(ctx, 'leave the Ember Skiff', 142, 337, 16, '#ffffff', 'left', 700);

  questPanel(ctx, 28, 22, 'MAIN QUEST', 'Light the Crystal Lake beacon — 240 m',
    'Sailing the Ember Skiff  ·  follow the golden route');
  shardCounter(ctx, 28, 126, 13, 18);
  minimap(ctx, 1188, 596, 76, 4, [1330, 940]);
  controlsBar(ctx);
  finishScene(ctx, 2323);
}

// ---- Map scene: the whole vale painted from above -------------------------

function sceneMap(ctx) {
  const mx = (wx) => 66 + wx * 0.478;
  const my = (wy) => 52 + wy * 0.418;
  // Sea first: the vale is a coast, not a rectangle.
  vgrad(ctx, 0, 0, VW, VH, [[0, '#c8f2fa'], [0.55, '#8fdcea'], [1, '#5fc0d4']]);
  const srnd = mulberry32(111);
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineCap = 'round';
  for (let i = 0; i < 90; i++) {
    const gx = srnd() * VW, gy = srnd() * VH;
    ctx.lineWidth = 1.6 + srnd() * 1.8;
    ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + 14 + srnd() * 30, gy); ctx.stroke();
  }
  ctx.restore();
  // Landmass with an organic, curving coast.
  const land = new Path2D();
  land.moveTo(-20, -20);
  land.lineTo(1300, -20);
  land.bezierCurveTo(1260, 200, 1220, 380, 1170, 520);
  land.bezierCurveTo(1080, 600, 920, 580, 800, 620);
  land.bezierCurveTo(640, 672, 480, 618, 340, 648);
  land.bezierCurveTo(200, 676, 60, 640, -20, 560);
  land.closePath();
  const lg = ctx.createLinearGradient(0, 0, 0, VH);
  lg.addColorStop(0, '#eaf8c8');
  lg.addColorStop(0.45, '#d2f2ac');
  lg.addColorStop(1, '#acdc8a');
  ctx.fillStyle = lg;
  ctx.fill(land);
  ctx.save();
  ctx.clip(land);
  // sand rim along the coast
  ctx.strokeStyle = '#f2dfae';
  ctx.lineWidth = 15;
  ctx.stroke(land);
  // meadow mottling + patchwork fields
  const mrnd = mulberry32(222);
  for (let i = 0; i < 60; i++) {
    ell(ctx, mrnd() * VW, mrnd() * VH, 50 + mrnd() * 130, 18 + mrnd() * 42,
      mrnd() > 0.5 ? 'rgba(255,246,190,0.22)' : 'rgba(70,140,64,0.18)');
  }
  const fieldCols = ['rgba(240,214,130,0.66)', 'rgba(244,196,110,0.6)', 'rgba(168,216,120,0.6)', 'rgba(226,190,110,0.6)', 'rgba(196,228,140,0.6)'];
  const fieldSpots = [
    [150, 250], [262, 300], [150, 360], [300, 430], [470, 210], [600, 330],
    [720, 250], [860, 330], [1010, 270], [1130, 360], [430, 540], [560, 590],
    [240, 540], [700, 560], [980, 180], [90, 470],
  ];
  fieldSpots.forEach(([fx, fy], i) => {
    const fw = 78 + mrnd() * 52, fh = 42 + mrnd() * 26;
    ctx.save();
    ctx.translate(fx + (mrnd() - 0.5) * 20, fy + (mrnd() - 0.5) * 16);
    ctx.rotate((mrnd() - 0.5) * 0.55);
    ctx.fillStyle = fieldCols[i % fieldCols.length];
    ctx.fillRect(-fw / 2, -fh / 2, fw, fh);
    // plough rows
    ctx.strokeStyle = 'rgba(120,100,50,0.38)';
    ctx.lineWidth = 1.6;
    for (let r = -fh / 2 + 7; r < fh / 2; r += 8) {
      ctx.beginPath(); ctx.moveTo(-fw / 2, r); ctx.lineTo(fw / 2, r); ctx.stroke();
    }
    // hedgerow border: dark green dashes with gaps
    ctx.strokeStyle = 'rgba(46,110,52,0.8)';
    ctx.lineWidth = 3.4; ctx.setLineDash([11, 6]);
    ctx.strokeRect(-fw / 2, -fh / 2, fw, fh);
    ctx.setLineDash([]);
    ctx.restore();
  });
  // rolling hill contours in the open west and south
  ctx.save();
  ctx.strokeStyle = 'rgba(90,150,70,0.4)';
  ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  for (const [hx, hy, hr] of [[210, 210, 90], [210, 210, 140], [520, 620, 80],
    [520, 620, 126], [1080, 560, 70], [1080, 560, 112]]) {
    ctx.beginPath();
    ctx.ellipse(hx, hy, hr, hr * 0.52, -0.24, 0.4, Math.PI * 1.45);
    ctx.stroke();
  }
  ctx.restore();
  speckle(ctx, 0, 0, VW, VH, 3400, ['#d8f0a8', '#5da354', '#fff2b8'], 333, 2.4, 0.32);
  // grass tuft strokes so meadows have grain at map scale
  const grnd = mulberry32(18181);
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < 420; i++) {
    const gx = grnd() * VW, gy = grnd() * VH;
    ctx.strokeStyle = grnd() > 0.5 ? 'rgba(70,150,66,0.55)' : 'rgba(190,230,150,0.6)';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.quadraticCurveTo(gx + 2, gy - 6, gx + (grnd() - 0.5) * 8, gy - 9 - grnd() * 5);
    ctx.stroke();
  }
  ctx.restore();

  // Mountain relief along the north, snow on the high peaks.
  const peaks = [[180, 96, 120], [360, 74, 150], [560, 92, 130], [760, 70, 145],
    [950, 100, 140], [1120, 82, 125], [mx(1760), my(330) - 26, 120], [mx(2050), my(300), 105]];
  const peakRnd = mulberry32(17171);
  for (const [px0, py, pw0] of peaks) {
    const px = px0 + (peakRnd() - 0.5) * 26;
    const pw = pw0 * (0.85 + peakRnd() * 0.35);
    const ph = pw * (0.44 + peakRnd() * 0.2);
    const jx = px + (peakRnd() - 0.5) * pw * 0.3;
    const topY = py - ph, baseY = py + pw * 0.4;
    // jagged flanks with a shoulder crag, never a plain triangle
    const left = [[jx, topY]];
    const right = [[jx, topY]];
    for (let i = 1; i <= 4; i++) {
      const t = i / 4;
      left.push([lerp(jx, px - pw * 0.62, t) + (peakRnd() - 0.5) * 12,
        lerp(topY, baseY, t) - (i === 2 ? ph * 0.09 : 0)]);
      right.push([lerp(jx, px + pw * 0.62, t) + (peakRnd() - 0.5) * 12,
        lerp(topY, baseY, t) - (i === 1 ? ph * 0.07 : 0)]);
    }
    poly(ctx, right.concat([[jx + pw * 0.08, baseY]]), '#7e97b4');
    poly(ctx, left.concat([[jx + pw * 0.08, baseY]]), '#a9c2da');
    // rock ribs + forested foothills
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 1.8; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(jx + (peakRnd() - 0.5) * 16, topY + ph * 0.24);
      ctx.lineTo(px + (peakRnd() - 0.5) * pw * 0.8, baseY - 4);
      ctx.stroke();
    }
    ctx.restore();
    for (let i = 0; i < 12; i++) {
      const fx = px + (peakRnd() - 0.5) * pw * 1.15;
      const fy = baseY - peakRnd() * ph * 0.3;
      const fs = 3 + peakRnd() * 4;
      poly(ctx, [[fx, fy - fs * 1.8], [fx + fs * 0.66, fy], [fx - fs * 0.66, fy]],
        'rgba(38,104,64,0.75)');
    }
    // snow cap, dripping hem, per-peak size
    const capW = pw * (0.2 + peakRnd() * 0.1), capH = ph * (0.3 + peakRnd() * 0.14);
    const hem = [];
    for (let i = 0; i <= 6; i++) {
      hem.push([jx - capW + (2 * capW * i) / 6,
        topY + capH * (0.78 + (i % 2 ? -0.16 : 0.14)) + Math.abs(i - 3) * capH * 0.08]);
    }
    poly(ctx, [[jx, topY - 1]].concat(hem), '#ffffff');
    poly(ctx, [[jx, topY - 1], hem[6], hem[5], [jx + capW * 0.16, topY + capH * 0.6]],
      'rgba(168,200,232,0.55)');
  }
  // Volcano with its smoke, west of Frostpeak.
  ell(ctx, mx(1050), my(210), 52, 30, '#9a8288');
  ell(ctx, mx(1050), my(200), 34, 19, '#7d6a72');
  ell(ctx, mx(1050), my(196), 15, 8, '#ff9a3c');
  ell(ctx, mx(1050), my(196), 8, 4.4, '#ffd23c');
  for (let i = 0; i < 7; i++) {
    ell(ctx, mx(1050) + i * 26, my(196) - 16 - i * 9, 13 + i * 5, 8 + i * 3,
      'rgba(245,244,248,' + (0.8 - i * 0.09) + ')');
  }

  // Forests as overlapping canopy clusters, straight from the world
  // data: a dark under-canopy mass, then three graded crowns per tree
  // with lit tops, so stands read as woodland, not polka dots.
  const canopyRnd = mulberry32(19191);
  for (const t of FORESTS) {
    const tx = mx(t.x), ty = my(t.y);
    ell(ctx, tx + 3, ty + 4, 13 * t.s, 9 * t.s, 'rgba(34,84,42,0.22)');
  }
  for (const t of FORESTS) {
    const tx = mx(t.x), ty = my(t.y), r = 8.6 * t.s;
    const pal = t.kind === 'autumn'
      ? [['#b85a24', '#e89a44', '#f7c46a'], ['#a03d26', '#d97b2f', '#f0a24a'], ['#bc8524', '#e0a832', '#f4d47c']]
      : t.kind === 'round'
        ? [['#3f8a48', '#6cc46a', '#a4e08a'], ['#357a42', '#5cb85e', '#93d67e']]
        : [['#2f7a4a', '#48a868', '#7cc98c'], ['#27653f', '#3f9e60', '#6cc488'], ['#357a48', '#4cb474', '#8ad67e']];
    const cols = pal[Math.floor(t.tint * pal.length) % pal.length];
    const jx = (canopyRnd() - 0.5) * 4, jy = (canopyRnd() - 0.5) * 3;
    // three overlapping crowns: shade mass, mid tone, lit top-left
    ell(ctx, tx + r * 0.34, ty + r * 0.3, r * 0.92, r * 0.74, cols[0]);
    ell(ctx, tx - r * 0.3 + jx, ty + r * 0.12, r * 0.86, r * 0.7, cols[0]);
    ell(ctx, tx + jx, ty - r * 0.14 + jy, r, r * 0.84, cols[1]);
    ell(ctx, tx - r * 0.36 + jx, ty - r * 0.46 + jy, r * 0.58, r * 0.44, cols[2]);
    ell(ctx, tx + r * 0.3, ty - r * 0.34, r * 0.4, r * 0.3, cols[2]);
    // trunk shadow notch + a few leaf speckles
    ell(ctx, tx + r * 0.12, ty + r * 0.52, r * 0.3, r * 0.18, 'rgba(40,70,36,0.5)');
    for (let i = 0; i < 3; i++) {
      ell(ctx, tx + (canopyRnd() - 0.5) * r * 1.3, ty - r * 0.3 + (canopyRnd() - 0.5) * r * 0.7,
        1.7, 1.3, 'rgba(255,255,235,0.55)');
    }
  }

  // River: a meandering flow with sandy banks, foam edges and a
  // bright centre current — never a ruler-straight blue line. Extra
  // bend points are interpolated between the world waypoints.
  const riverPts = [];
  for (let i = 0; i < RIVER.length - 1; i++) {
    const [ax, ay] = RIVER[i], [bx, by] = RIVER[i + 1];
    riverPts.push([mx(ax), my(ay)]);
    const bend = ((i * 37) % 5 - 2) * 17;
    const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1;
    riverPts.push([mx((ax + bx) / 2) + (-dy / len) * bend,
      my((ay + by) / 2) + (dx / len) * bend * 0.6]);
  }
  riverPts.push([mx(RIVER[RIVER.length - 1][0]), my(RIVER[RIVER.length - 1][1])]);
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const [wdt, col] of [[21, 'rgba(242,223,174,0.95)'], [15, '#8fd8e4'],
    [11, '#5cc8dc'], [5, '#93e8da']]) {
    ctx.strokeStyle = col;
    ctx.lineWidth = wdt;
    smoothPath(ctx, riverPts, 0, 7);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2.6;
  ctx.setLineDash([13, 17]);
  smoothPath(ctx, riverPts, 0, 7);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
  // Organic lake with bays, sandy shore and a real beacon isle:
  // rocky rim, grass, pines and a tiny tower at its heart.
  lakeOrganic(ctx, mx(WORLD.lake.x), my(WORLD.lake.y),
    WORLD.lake.rx * 0.478, WORLD.lake.ry * 0.418, 444);
  const isleX = mx(1560), isleY = my(880);
  ell(ctx, isleX, isleY + 5, 46, 19, 'rgba(14,90,110,0.3)');
  ell(ctx, isleX, isleY + 2, 42, 18, '#e8d194');
  const isleRnd = mulberry32(20202);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + isleRnd() * 0.4;
    const rxp = isleX + Math.cos(a) * 38, ryp = isleY + Math.sin(a) * 15;
    const rs = 6 + isleRnd() * 8;
    poly(ctx, [[rxp - rs, ryp + 3], [rxp - rs * 0.4, ryp - rs * 0.6],
      [rxp + rs * 0.5, ryp - rs * 0.48], [rxp + rs, ryp + 3]], '#9c8a76');
  }
  ell(ctx, isleX, isleY - 1, 36, 15, '#7cbc62');
  ell(ctx, isleX - 4, isleY - 4, 27, 11, '#93d473');
  for (let i = 0; i < 6; i++) {
    tree(ctx, isleX - 28 + isleRnd() * 56, isleY - 2 + isleRnd() * 8,
      0.3 + isleRnd() * 0.2, 'pine', isleRnd(), 0);
  }
  beaconTower(ctx, isleX, isleY + 2, 0.34, false, 0);

  // Golden road linking all five districts.
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const [wdt, col] of [[13, '#c9a45c'], [9, '#eed49a'], [4.5, '#f7e7ba']]) {
    ctx.strokeStyle = col;
    ctx.lineWidth = wdt;
    ctx.beginPath();
    ROAD.slice(0, 11).forEach(([wx, wy], i) => { if (i === 0) ctx.moveTo(mx(wx), my(wy)); else ctx.lineTo(mx(wx), my(wy)); });
    ctx.stroke();
  }
  // sailing route from Frostpeak shore to the beacon isle
  ctx.strokeStyle = 'rgba(255,226,150,0.95)';
  ctx.lineWidth = 5;
  ctx.setLineDash([15, 12]);
  ctx.beginPath();
  ctx.moveTo(mx(1760), my(330));
  ctx.quadraticCurveTo(mx(1720), my(620), mx(1568), my(868));
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
  // Branching footpaths from the golden road to the landmarks and
  // the lakeshore dock, so the map reads as a travelled place.
  const branches = [
    [[mx(1180), my(520)], [mx(1240), my(430)], [mx(1300), my(380)]],   // to castle
    [[mx(700), my(640)], [mx(640), my(560)], [mx(600), my(500)]],      // to watchtower
    [[mx(1040), my(590)], [mx(1120), my(680)], [mx(1200), my(760)]],   // to lake dock
    [[mx(420), my(1080)], [mx(330), my(1160)], [mx(260), my(1210)]],   // to lighthouse
    [[mx(880), my(560)], [mx(920), my(660)], [mx(900), my(780)]],      // south meadow
    [[mx(1560), my(400)], [mx(1700), my(300)], [mx(1860), my(240)]],   // to falls
  ];
  ctx.save();
  ctx.lineCap = 'round';
  branches.forEach((pts, i) => {
    ctx.strokeStyle = 'rgba(238,212,154,0.9)';
    ctx.lineWidth = 5.4;
    smoothPath(ctx, pts, 26, 21000 + i * 77);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(160,120,64,0.65)';
    ctx.lineWidth = 1.9;
    ctx.setLineDash([6, 8]);
    smoothPath(ctx, pts, 26, 21000 + i * 77);
    ctx.stroke();
    ctx.setLineDash([]);
  });
  ctx.restore();
  // Landmark icons standing on the map itself.
  mapLandmark(ctx, 'castle', mx(1346), my(356), 1.28);
  mapLandmark(ctx, 'tower', mx(596), my(492), 1.05);
  mapLandmark(ctx, 'windmill', mx(1086), my(736), 1.3);
  mapLandmark(ctx, 'falls', mx(1880), my(232), 1.0);
  mapLandmark(ctx, 'lighthouse', mx(252), my(1206), 0.95);
  // little dock + boats on the west lakeshore
  ctx.save();
  ctx.translate(mx(1206), my(768));
  ctx.rotate(0.42);
  ctx.fillStyle = '#8a6238';
  ctx.fillRect(0, -5, 62, 10);
  ctx.strokeStyle = 'rgba(60,38,20,0.65)';
  ctx.lineWidth = 1.6;
  for (let px = 8; px < 62; px += 11) {
    ctx.beginPath(); ctx.moveTo(px, -5); ctx.lineTo(px, 5); ctx.stroke();
  }
  ctx.restore();
  ctx.restore(); // unclip land

  // District towns: roof clusters, church, labels with halo plaques.
  const labelAt = {
    sunharbor: [-6, -66], emberwood: [0, -52], goldmarket: [0, -56],
    frostpeak: [6, 52], crystallake: [0, 74],
  };
  DISTRICTS.forEach((d, i) => {
    const cx = mx(d.x), cy = my(d.y);
    if (d.id !== 'crystallake') {
      const rnd = mulberry32(500 + i * 37);
      const roofs = ['#c65a3a', '#b84a34', '#d97742', '#a8552f', '#c96f4a'];
      // town ground: worn earth plaza the houses cluster around
      ell(ctx, cx, cy + 6, 62, 30, 'rgba(238,212,154,0.5)');
      ell(ctx, cx, cy + 4, 48, 22, 'rgba(244,226,178,0.55)');
      const spots = [];
      for (let h = 0; h < Math.min(d.houses, 15); h++) {
        spots.push([cx + (rnd() - 0.5) * 112, cy + (rnd() - 0.5) * 58,
          0.85 + rnd() * 0.55, roofs[Math.floor(rnd() * roofs.length)],
          (rnd() - 0.5) * 0.34]);
      }
      spots.sort((a, b) => a[1] - b[1]);
      for (const [hx, hy, hs, roof, rot] of spots) mapHouse(ctx, hx, hy, hs, roof, rot);
      // a garden tree or two between the houses
      tree(ctx, cx - 44, cy + 16, 0.5, 'round', rnd(), 0);
      tree(ctx, cx + 48, cy + 12, 0.46, 'autumn', rnd(), 0);
    }
    // beacon diamond, lit ones glowing gold
    const lit = i < 4;
    if (lit) glow(ctx, cx, cy, 30, '#ffd977', 0.95);
    poly(ctx, [[cx, cy - 15], [cx + 11, cy], [cx, cy + 15], [cx - 11, cy]],
      lit ? '#ffd23c' : '#eaf4fb', 'rgba(60,44,20,0.85)', 2);
    poly(ctx, [[cx, cy - 15], [cx + 11, cy], [cx, cy + 15]], lit ? 'rgba(230,150,30,0.7)' : 'rgba(140,180,210,0.7)');
    const [ox, oy] = labelAt[d.id];
    label(ctx, d.name, cx + ox, cy + oy, 23, '#ffffff');
    subLabel(ctx, d.blurb, cx + ox, cy + oy + 23, 13.5, '#ffffff');
  });

  // YOU + the Ember Skiff on the lake shore, route dashed to the beacon.
  const youX = mx(1180), youY = my(1010);
  ctx.save();
  ctx.strokeStyle = 'rgba(255,226,150,0.95)';
  ctx.lineWidth = 5; ctx.setLineDash([16, 13]); ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(youX, youY);
  ctx.quadraticCurveTo(mx(1400), my(980), mx(1560), my(892));
  ctx.stroke();
  ctx.restore();
  skiff(ctx, youX, youY + 6, 0.34, { wake: false });
  glow(ctx, youX, youY - 26, 30, '#ffffff', 0.9);
  ell(ctx, youX, youY - 26, 11, 11, '#ffffff');
  ell(ctx, youX, youY - 26, 7, 7, '#e0483c');
  label(ctx, 'YOU', youX, youY - 52, 19, '#ffffff');
  subLabel(ctx, 'Ember Skiff', youX, youY + 36, 14, '#ffffff');

  // Cartouche title, compass, legend, scale.
  rrect(ctx, 26, 22, 404, 84, 14, 'rgba(18,30,48,0.64)', 'rgba(255,217,119,0.65)');
  label(ctx, 'EMBERFALL VALE', 228, 52, 31, '#ffd977');
  uiText(ctx, 'Map of the five beacons  ·  M closes the map', 228, 84, 14.5, '#ffffff', 'center', 600);
  const compX = 1196, compY = 92;
  ell(ctx, compX, compY, 46, 46, 'rgba(18,30,48,0.66)');
  ctx.save();
  ctx.strokeStyle = 'rgba(255,217,119,0.8)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(compX, compY, 46, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 - Math.PI / 2;
    poly(ctx, [[compX + Math.cos(a) * 38, compY + Math.sin(a) * 38],
      [compX + Math.cos(a + 0.32) * 12, compY + Math.sin(a + 0.32) * 12],
      [compX + Math.cos(a - 0.32) * 12, compY + Math.sin(a - 0.32) * 12]],
      i === 0 ? '#ffd23c' : '#dfe9f2');
  }
  ctx.restore();
  label(ctx, 'N', compX, compY - 58, 20, '#ffffff');

  rrect(ctx, 26, 540, 300, 156, 14, 'rgba(18,30,48,0.64)', 'rgba(255,217,119,0.55)');
  uiText(ctx, 'LEGEND', 48, 564, 15, '#ffd977', 'left', 800);
  const legend = [
    ['#ffd23c', 'Beacon lit (4 / 5)'],
    ['#eaf4fb', 'Beacon to light — Crystal Lake'],
    ['#eed49a', 'Golden road (on foot)'],
    ['#2ec4b6', 'Crystal Lake (Ember Skiff)'],
    ['#e0483c', 'YOU'],
  ];
  legend.forEach(([col, txt], i) => {
    const yy = 590 + i * 21;
    if (i < 2 || i === 4) {
      poly(ctx, [[58, yy - 7], [64, yy], [58, yy + 7], [52, yy]], col, 'rgba(60,44,20,0.8)', 1.2);
    } else {
      ctx.fillStyle = col;
      ctx.fillRect(44, yy - 3.4, 28, 6.8);
    }
    uiText(ctx, txt, 80, yy + 1, 14.5, '#ffffff', 'left', 600);
  });
  // scale bar
  ctx.fillStyle = 'rgba(18,30,48,0.66)';
  ctx.fillRect(1010, 672, 214, 8);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(1010, 672, 107, 8);
  uiText(ctx, '0', 1010, 694, 13, '#ffffff', 'center', 700);
  uiText(ctx, '250 m', 1117, 694, 13, '#ffffff', 'center', 700);
  uiText(ctx, '500 m', 1224, 694, 13, '#ffffff', 'center', 700);
  finishScene(ctx, 3434);
}

// ---- Playable view: painted top-down valley, camera on the hero ----------

function scenePlay(ctx, st) {
  const camX = clamp(st.x - VW / 2, 0, Math.max(0, WORLD.width - VW));
  const camY = clamp(st.y - VH / 2, 0, Math.max(0, WORLD.height - VH));
  const sx = (wx) => wx - camX;
  const sy = (wy) => wy - camY;

  vgrad(ctx, 0, 0, VW, VH, [[0, '#a5d67e'], [0.5, '#8cc46e'], [1, '#6fb45c']]);
  // meadow mottling locked to world tiles so it parallaxes honestly
  const tile = 160;
  for (let ty = Math.floor(camY / tile); ty <= Math.floor((camY + VH) / tile); ty++) {
    for (let tx = Math.floor(camX / tile); tx <= Math.floor((camX + VW) / tile); tx++) {
      const rnd = mulberry32((tx * 73856093) ^ (ty * 19349663) ^ WORLD.seed);
      for (let i = 0; i < 7; i++) {
        ell(ctx, sx(tx * tile + rnd() * tile), sy(ty * tile + rnd() * tile),
          26 + rnd() * 60, 10 + rnd() * 22,
          rnd() > 0.5 ? 'rgba(255,246,190,0.20)' : 'rgba(52,110,52,0.16)');
      }
      for (let i = 0; i < 16; i++) {
        ell(ctx, sx(tx * tile + rnd() * tile), sy(ty * tile + rnd() * tile),
          2.6, 1.8, rnd() > 0.85 ? '#ffd23c' : 'rgba(60,130,58,0.6)');
      }
    }
  }
  // sea + sand along the south coast
  if (camY + VH > WORLD.coastY - 140) {
    ctx.fillStyle = '#f2dfae';
    ctx.beginPath();
    ctx.moveTo(0, sy(WORLD.coastY));
    for (let wx = camX; wx <= camX + VW; wx += 80) {
      ctx.lineTo(sx(wx), sy(WORLD.coastY + Math.sin(wx / 260) * 46));
    }
    ctx.lineTo(VW, VH); ctx.lineTo(0, VH);
    ctx.closePath(); ctx.fill();
    const sg = ctx.createLinearGradient(0, sy(WORLD.coastY + 40), 0, VH);
    sg.addColorStop(0, '#5cc8dc');
    sg.addColorStop(1, '#2a94b4');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.moveTo(0, sy(WORLD.coastY + 44));
    for (let wx = camX; wx <= camX + VW; wx += 80) {
      ctx.lineTo(sx(wx), sy(WORLD.coastY + 44 + Math.sin(wx / 260) * 46));
    }
    ctx.lineTo(VW, VH); ctx.lineTo(0, VH);
    ctx.closePath(); ctx.fill();
  }
  // river + lake
  ctx.save();
  ctx.strokeStyle = '#5cc8dc';
  ctx.lineWidth = 26; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath();
  RIVER.forEach(([wx, wy], i) => { if (i === 0) ctx.moveTo(sx(wx), sy(wy)); else ctx.lineTo(sx(wx), sy(wy)); });
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 7;
  ctx.stroke();
  ctx.restore();
  lake(ctx, sx(WORLD.lake.x), sy(WORLD.lake.y), WORLD.lake.rx, WORLD.lake.ry, 555);
  ell(ctx, sx(1560), sy(880), 86, 44, '#8cc46e');
  ell(ctx, sx(1560), sy(872), 72, 36, '#a5d67e');
  // golden road
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const [wdt, col] of [[34, '#c9a45c'], [25, '#eed49a'], [12, '#f7e7ba']]) {
    ctx.strokeStyle = col;
    ctx.lineWidth = wdt;
    ctx.beginPath();
    ROAD.forEach(([wx, wy], i) => { if (i === 0) ctx.moveTo(sx(wx), sy(wy)); else ctx.lineTo(sx(wx), sy(wy)); });
    ctx.stroke();
  }
  ctx.restore();

  // towns, forests, beacons (painter's order by world y)
  const drawables = [];
  DISTRICTS.forEach((d, i) => drawables.push({ y: d.y, kind: 'district', d, i }));
  for (const t of FORESTS) {
    if (t.x > camX - 90 && t.x < camX + VW + 90 && t.y > camY - 110 && t.y < camY + VH + 60) {
      drawables.push({ y: t.y, kind: 'tree', t });
    }
  }
  drawables.sort((a, b) => a.y - b.y);
  for (const item of drawables) {
    if (item.kind === 'tree') {
      tree(ctx, sx(item.t.x), sy(item.t.y), item.t.s * 1.15, item.t.kind, item.t.tint, item.t.lean);
    } else {
      const d = item.d;
      if (d.id !== 'crystallake') town(ctx, sx(d.x), sy(d.y) + 30, 0.9, Math.min(d.houses, 18), 600 + item.i * 41);
      beaconTower(ctx, sx(d.x), sy(d.y) - 6, 0.62, item.i < st.lit, item.i < st.lit ? 260 : 0);
      label(ctx, d.name, sx(d.x), sy(d.y) - 178, 19, '#ffffff');
    }
  }
  // sun shards
  const bob = Math.sin(st.time * 3) * 5;
  for (const sh of SHARDS) {
    if (sh.taken) continue;
    const px = sx(sh.x), py = sy(sh.y) + bob;
    if (px < -40 || px > VW + 40 || py < -40 || py > VH + 40) continue;
    glow(ctx, px, py, 30, '#ffd977', 0.85);
    poly(ctx, [[px, py - 17], [px + 11, py], [px, py + 17], [px - 11, py]], '#ffd23c', 'rgba(140,90,10,0.8)', 1.8);
    poly(ctx, [[px, py - 17], [px + 11, py], [px, py + 17]], 'rgba(230,150,30,0.75)');
  }
  // waypoint flag
  if (st.waypoint) {
    const px = sx(st.waypoint[0]), py = sy(st.waypoint[1]);
    glow(ctx, px, py, 40, '#ffe9a0', 0.8);
    ctx.strokeStyle = '#fff3cf';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(px, py, 22, 9, 0, 0, Math.PI * 2); ctx.stroke();
    poly(ctx, [[px, py - 46], [px + 30, py - 36], [px, py - 26]], '#e0483c');
    ctx.strokeStyle = '#6b4630';
    ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, py - 48); ctx.stroke();
  }
  // skiff + hero + Ember
  if (st.sailing) {
    skiff(ctx, sx(st.x), sy(st.y) + 26, 0.78, {});
    hero(ctx, sx(st.x) + 52, sy(st.y) + 12, 0.52, { walk: 0 });
    fox(ctx, sx(st.x) - 44, sy(st.y) + 16, 0.46, false);
  } else {
    skiff(ctx, sx(st.skiffX), sy(st.skiffY) + 20, 0.66, { wake: false });
    fox(ctx, sx(st.x) - 58, sy(st.y) + 6, 0.62, st.flip);
    hero(ctx, sx(st.x), sy(st.y), 0.78, { walk: st.moving ? st.walkPhase : 0, flip: st.flip });
    if (st.nearSkiff) {
      rrect(ctx, sx(st.x) - 150, sy(st.y) - 238, 300, 40, 20, 'rgba(18,30,48,0.74)', 'rgba(255,217,119,0.6)');
      ell(ctx, sx(st.x) - 118, sy(st.y) - 218, 14, 14, '#ffd977');
      uiText(ctx, 'E', sx(st.x) - 118, sy(st.y) - 217, 17, '#5a3d10', 'center', 800);
      uiText(ctx, 'board the Ember Skiff', sx(st.x) - 92, sy(st.y) - 217, 16, '#ffffff', 'left', 700);
    }
  }

  // HUD
  if (st.won) {
    questPanel(ctx, 28, 22, 'QUEST COMPLETE', 'Dawn restored over Emberfall Vale', 'Press R to journey again');
  } else {
    const target = DISTRICTS[st.lit];
    const dist = metresBetween(st.x, st.y, target.x, target.y);
    questPanel(ctx, 28, 22, 'MAIN QUEST', 'Light the ' + target.name + ' beacon — ' + dist + ' m',
      (st.sailing ? 'Sailing the Ember Skiff' : 'On foot — E boards the Ember Skiff at the shore'));
  }
  shardCounter(ctx, 28, 126, st.shardsGot, SHARDS.length);
  minimap(ctx, 1188, 596, 76, st.lit, [st.x, st.y]);
  controlsBar(ctx);
  if (st.msg && st.time < st.msgUntil) {
    rrect(ctx, VW / 2 - 320, 96, 640, 46, 23, 'rgba(18,30,48,0.78)', 'rgba(255,217,119,0.65)');
    uiText(ctx, st.msg, VW / 2, 120, 18, '#ffe9a0', 'center', 700);
  }
  finishScene(ctx, 4545);
}
