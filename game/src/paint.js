// Emberfall Vale v4 — cinematic painterly painters.
// No flat vector shapes: every surface is built from seeded brushstrokes,
// faceted shading, atmospheric haze and a teal-and-gold colour grade, so a
// still frame reads like golden-hour key art rather than clipart.

import { clamp, lerp, mix, rgba, shade } from './rng.js';

export const W = 1280;
export const H = 720;

export const INK = [18, 44, 54];
export const GOLD = [255, 196, 86];
export const CREAM = [255, 244, 214];

// One tapered brushstroke: a rotated ellipse with soft ends.
export function brush(ctx, x, y, len, wid, angle, color, alpha = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = rgba(color, alpha);
  ctx.beginPath();
  ctx.ellipse(0, 0, len / 2, wid / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// Thousands of short strokes sampled inside the current clip. `colorAt`
// receives (x, y, rng) and returns [r,g,b]; that is how meadows, rock and
// parchment get their broken, hand-painted colour instead of a flat fill.
export function strokeField(ctx, rng, box, count, colorAt, opt = {}) {
  const lenLo = opt.lenLo ?? 10;
  const lenHi = opt.lenHi ?? 30;
  const widLo = opt.widLo ?? 3;
  const widHi = opt.widHi ?? 7;
  const angle = opt.angle ?? 0;
  const spread = opt.spread ?? 0.35;
  const alphaLo = opt.alphaLo ?? 0.25;
  const alphaHi = opt.alphaHi ?? 0.6;
  for (let i = 0; i < count; i++) {
    const x = box.x + rng.next() * box.w;
    const y = box.y + rng.next() * box.h;
    const c = colorAt(x, y, rng);
    if (!c) continue;
    brush(
      ctx, x, y,
      rng.range(lenLo, lenHi), rng.range(widLo, widHi),
      angle + rng.range(-spread, spread),
      c, rng.range(alphaLo, alphaHi),
    );
  }
}

export function blobPath(ctx, cx, cy, rx, ry, rng, wobble = 0.14, steps = 26) {
  const pts = [];
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const r = 1 + rng.range(-wobble, wobble);
    pts.push([cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r]);
  }
  ctx.beginPath();
  for (let i = 0; i < steps; i++) {
    const p = pts[i];
    const q = pts[(i + 1) % steps];
    const mx = (p[0] + q[0]) / 2;
    const my = (p[1] + q[1]) / 2;
    if (i === 0) ctx.moveTo(mx, my);
    else ctx.quadraticCurveTo(p[0], p[1], mx, my);
  }
  ctx.closePath();
  return pts;
}

// ------------------------------------------------------------------- sky

export function sky(ctx, rng, opt = {}) {
  const top = opt.top ?? [92, 184, 204];
  const mid = opt.mid ?? [176, 232, 222];
  const low = opt.low ?? [255, 234, 170];
  const horizon = opt.horizon ?? 400;
  const g = ctx.createLinearGradient(0, 0, 0, horizon);
  g.addColorStop(0, rgba(top));
  g.addColorStop(0.45, rgba(mid));
  g.addColorStop(0.82, rgba(mix(mid, low, 0.65)));
  g.addColorStop(1, rgba(low));
  ctx.fillStyle = rgba(low);
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, horizon + 2);

  // Broken horizontal brushwork so the gradient never looks like a CSS ramp.
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, W, horizon);
  ctx.clip();
  strokeField(ctx, rng, { x: -40, y: 0, w: W + 80, h: horizon }, 1900, (x, y, r) => {
    const t = y / horizon;
    const base = t < 0.45 ? mix(top, mid, t / 0.45) : mix(mid, low, (t - 0.45) / 0.55);
    return shade(base, r.range(-0.09, 0.13));
  }, { lenLo: 46, lenHi: 150, widLo: 5, widHi: 13, spread: 0.06, alphaLo: 0.14, alphaHi: 0.36 });
  // Saturated teal zenith band and a molten gold band hugging the horizon:
  // chroma at the two ends of the sky, luminance kept by the bright mid.
  strokeField(ctx, rng, { x: -40, y: 0, w: W + 80, h: horizon * 0.34 }, 520, (x, y, r) =>
    shade(mix(top, [62, 186, 208], 0.55), r.range(-0.06, 0.16)),
  { lenLo: 60, lenHi: 170, widLo: 6, widHi: 14, spread: 0.04, alphaLo: 0.16, alphaHi: 0.38 });
  strokeField(ctx, rng, { x: -40, y: horizon * 0.74, w: W + 80, h: horizon * 0.26 }, 620, (x, y, r) =>
    shade(mix(low, [255, 196, 96], 0.6), r.range(-0.04, 0.14)),
  { lenLo: 50, lenHi: 150, widLo: 5, widHi: 12, spread: 0.04, alphaLo: 0.18, alphaHi: 0.42 });

  const sunX = opt.sunX ?? 940;
  const sunY = opt.sunY ?? 250;
  const sunR = opt.sunR ?? 46;

  // God rays fanning from the low sun, alternating warm wedges.
  if (opt.rays !== false) {
    ctx.save();
    ctx.translate(sunX, sunY);
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + rng.range(-0.05, 0.05);
      const half = rng.range(0.03, 0.075);
      const len = rng.range(520, 980);
      const grad = ctx.createLinearGradient(0, 0, Math.cos(a) * len, Math.sin(a) * len);
      grad.addColorStop(0, 'rgba(255,224,150,0.20)');
      grad.addColorStop(1, 'rgba(255,224,150,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a - half) * len, Math.sin(a - half) * len);
      ctx.lineTo(Math.cos(a + half) * len, Math.sin(a + half) * len);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // Sun disc with a fat warm halo.
  const halo = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, sunR * 6.5);
  halo.addColorStop(0, 'rgba(255,240,190,0.95)');
  halo.addColorStop(0.18, 'rgba(255,214,130,0.55)');
  halo.addColorStop(0.55, 'rgba(255,180,90,0.16)');
  halo.addColorStop(1, 'rgba(255,180,90,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - sunR * 7, sunY - sunR * 7, sunR * 14, sunR * 14);
  ctx.fillStyle = 'rgba(255,250,224,0.98)';
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,226,150,0.85)';
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunR * 0.82, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// Painterly cumulus: stacked warm-lit ellipses over a cool shadow belly.
export function clouds(ctx, rng, count, opt = {}) {
  const yLo = opt.yLo ?? 36;
  const yHi = opt.yHi ?? 210;
  const warm = opt.warm ?? [255, 232, 192];
  const cool = opt.cool ?? [142, 202, 218];
  for (let i = 0; i < count; i++) {
    const cx = rng.range(-60, W + 60);
    const cy = rng.range(yLo, yHi);
    const s = rng.range(0.6, 1.5) * (opt.scale ?? 1);
    const puffs = rng.int(7, 13);
    for (let p = 0; p < puffs; p++) {
      const px = cx + rng.range(-95, 95) * s;
      const py = cy + rng.range(-14, 16) * s;
      const pr = rng.range(22, 52) * s;
      brush(ctx, px, py + pr * 0.34, pr * 2.5, pr * 0.95, 0, shade(cool, rng.range(-0.1, 0.12)), rng.range(0.32, 0.52));
    }
    for (let p = 0; p < puffs; p++) {
      const px = cx + rng.range(-95, 95) * s;
      const py = cy + rng.range(-20, 6) * s;
      const pr = rng.range(20, 48) * s;
      brush(ctx, px, py, pr * 2.4, pr * 0.92, rng.range(-0.06, 0.06), shade(warm, rng.range(-0.03, 0.07)), rng.range(0.4, 0.72));
    }
    for (let p = 0; p < 5; p++) {
      const px = cx + rng.range(-70, 70) * s;
      brush(ctx, px, cy - rng.range(8, 26) * s, rng.range(50, 110) * s, rng.range(12, 22) * s, 0, [255, 252, 240], rng.range(0.35, 0.6));
    }
  }
}

// Distant birds: two curved wing strokes each, tiny but alive.
export function birds(ctx, rng, count, yLo = 90, yHi = 260) {
  ctx.strokeStyle = 'rgba(24,52,64,0.75)';
  ctx.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    const x = rng.range(60, W - 60);
    const y = rng.range(yLo, yHi);
    const s = rng.range(5, 11);
    const flap = rng.range(-0.35, 0.35);
    ctx.lineWidth = Math.max(1.4, s * 0.22);
    ctx.beginPath();
    ctx.moveTo(x - s, y + flap * s);
    ctx.quadraticCurveTo(x - s * 0.35, y - s * 0.55, x, y);
    ctx.quadraticCurveTo(x + s * 0.35, y - s * 0.55, x + s, y + flap * s);
    ctx.stroke();
  }
}

// -------------------------------------------------------------- mountains

// A faceted range: every peak is split into sunlit and shadow facets along
// jittered ridge lines, capped with jagged snow and speckle texture, then
// washed with atmospheric haze so nearer layers sit in front of it.
export function mountains(ctx, rng, baseY, peaks, opt = {}) {
  const lit = opt.lit ?? [216, 234, 240];
  const shadow = opt.shadow ?? [162, 196, 210];
  const snow = opt.snow ?? [250, 252, 255];
  const snowShade = opt.snowShade ?? [196, 220, 238];
  const sorted = [...peaks].sort((a, b) => b.h - a.h);
  for (const peak of sorted) {
    const apexX = peak.x;
    const apexY = baseY - peak.h;
    const leftX = peak.x - peak.w / 2;
    const rightX = peak.x + peak.w / 2;
    const ridge = [];
    const steps = 7;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      ridge.push([
        lerp(apexX, apexX + peak.w * 0.06, t) + rng.range(-peak.w * 0.03, peak.w * 0.03),
        lerp(apexY, baseY, t),
      ]);
    }
    // Shadow face (left) and sunlit face (right of the ridge).
    const face = (edgeX, colorA, colorB) => {
      ctx.beginPath();
      ctx.moveTo(apexX, apexY);
      for (const [rx, ry] of ridge) ctx.lineTo(rx, ry);
      ctx.lineTo(edgeX, baseY);
      ctx.closePath();
      const g = ctx.createLinearGradient(apexX, apexY, edgeX, baseY);
      g.addColorStop(0, rgba(colorA));
      g.addColorStop(1, rgba(colorB));
      ctx.fillStyle = g;
      ctx.fill();
    };
    face(leftX, shade(shadow, 0.14), shadow);
    face(rightX, shade(lit, 0.16), lit);

    // Rock facet strokes clipped to the whole silhouette.
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(leftX, baseY);
    ctx.lineTo(apexX, apexY);
    ctx.lineTo(rightX, baseY);
    ctx.closePath();
    ctx.clip();
    strokeField(ctx, rng, { x: leftX, y: apexY, w: peak.w, h: peak.h }, Math.round(peak.w * 2.3), (x, y, r) => {
      const t = (y - apexY) / peak.h;
      const base = x < apexX ? mix(shadow, lit, 0.18) : lit;
      return shade(mix(base, [64, 110, 96], t * 0.42), r.range(-0.18, 0.18));
    }, { lenLo: 14, lenHi: 48, widLo: 4, widHi: 10, angle: 0.9, spread: 0.5, alphaLo: 0.26, alphaHi: 0.58 });
    // Hard triangular rock facets fanning from the apex: alternating
    // blue-violet shadow planes and warm sun planes, so the peak reads as
    // carved stone rather than a pale paper triangle.
    for (let i = 0; i < 11; i++) {
      const t0 = i / 11;
      const t1 = (i + 1) / 11;
      const bx0 = lerp(leftX, rightX, t0) + rng.range(-14, 14);
      const bx1 = lerp(leftX, rightX, t1) + rng.range(-14, 14);
      const midY = apexY + peak.h * rng.range(0.42, 0.72);
      const sunSide = (bx0 + bx1) / 2 > apexX;
      ctx.beginPath();
      ctx.moveTo(apexX + rng.range(-8, 8), apexY + peak.h * rng.range(0.1, 0.24));
      ctx.lineTo(bx0, baseY);
      ctx.lineTo((bx0 + bx1) / 2, midY);
      ctx.lineTo(bx1, baseY);
      ctx.closePath();
      ctx.fillStyle = rgba(sunSide
        ? shade(mix(lit, [255, 206, 140], 0.4), rng.range(-0.08, 0.1))
        : shade(mix(shadow, [84, 104, 196], 0.55), rng.range(-0.12, 0.06)), rng.range(0.32, 0.52));
      ctx.fill();
    }
    // Dark pine speckle climbing the lower slopes.
    for (let i = 0; i < Math.round(peak.w * 0.55); i++) {
      const t = Math.pow(rng.next(), 0.6);
      const sx = apexX + rng.range(-1, 1) * (peak.w / 2) * (0.35 + t * 0.62);
      const sy = apexY + peak.h * (0.52 + t * 0.46);
      brush(ctx, sx, sy, rng.range(7, 16), rng.range(4, 8), rng.range(-0.4, 0.4),
        shade([52, 128, 92], rng.range(-0.14, 0.26)), rng.range(0.4, 0.8));
    }
    // Scree gullies running down from the ridge.
    ctx.strokeStyle = 'rgba(52,88,128,0.48)';
    ctx.lineCap = 'round';
    for (let i = 0; i < 15; i++) {
      const gx = apexX + rng.range(-peak.w * 0.34, peak.w * 0.34);
      const gy = apexY + rng.range(peak.h * 0.18, peak.h * 0.4);
      ctx.lineWidth = rng.range(2, 5);
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.quadraticCurveTo(gx + rng.range(-16, 16), gy + peak.h * 0.3, gx + rng.range(-30, 30), baseY);
      ctx.stroke();
    }
    ctx.restore();

    // Snow cap with a torn lower edge, warm on the sun side.
    const snowDepth = peak.h * (opt.snowDepth ?? 0.34);
    const capEdge = (dir) => {
      const pts = [];
      const n = 9;
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        pts.push([
          apexX + dir * (peak.w / 2) * (snowDepth / peak.h) * t,
          apexY + snowDepth * t + rng.range(-snowDepth * 0.16, snowDepth * 0.2) * Math.sin(t * Math.PI),
        ]);
      }
      return pts;
    };
    const leftCap = capEdge(-1);
    const rightCap = capEdge(1);
    const drawCap = (pts, color) => {
      ctx.beginPath();
      ctx.moveTo(apexX, apexY - 2);
      for (const [px, py] of pts) ctx.lineTo(px, py);
      for (let i = pts.length - 1; i >= 0; i--) {
        ctx.lineTo(lerp(pts[i][0], apexX, 0.12), pts[i][1] + rng.range(2, 9));
      }
      ctx.closePath();
      ctx.fillStyle = rgba(color, 0.97);
      ctx.fill();
    };
    drawCap(leftCap, snowShade);
    drawCap(rightCap, snow);
    // Snow sparkle and wind-scoured streaks.
    for (let i = 0; i < 30; i++) {
      const t = rng.next();
      const sx = apexX + rng.range(-1, 1) * (peak.w / 2) * (snowDepth / peak.h) * t;
      const sy = apexY + snowDepth * t * rng.range(0.3, 1);
      brush(ctx, sx, sy, rng.range(7, 18), rng.range(2.5, 4.5), rng.range(-0.4, 0.4),
        rng.chance(0.6) ? [255, 255, 255] : [255, 232, 196], rng.range(0.35, 0.8));
    }
  }
  if (opt.haze) {
    const g = ctx.createLinearGradient(0, baseY - 190, 0, baseY + 30);
    g.addColorStop(0, `rgba(${opt.haze[0]},${opt.haze[1]},${opt.haze[2]},0)`);
    g.addColorStop(1, `rgba(${opt.haze[0]},${opt.haze[1]},${opt.haze[2]},${opt.hazeAlpha ?? 0.42})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, baseY - 190, W, 220);
  }
}

// ------------------------------------------------------------------ land

// A rolling hill layer: smooth silhouette, gradient body, thousands of
// grass strokes that follow the slope, and a warm rim along the crest.
export function hillLayer(ctx, rng, crestY, opt = {}) {
  const amp = opt.amp ?? 46;
  const top = opt.top ?? [220, 250, 170];
  const bottom = opt.bottom ?? [164, 224, 140];
  const warm = opt.warm ?? [236, 206, 110];
  const pts = [];
  const n = 17;
  let phase = rng.range(0, 9);
  for (let i = 0; i <= n; i++) {
    const x = (i / n) * (W + 160) - 80;
    const y = crestY
      + Math.sin(phase + i * 0.9) * amp * 0.55
      + Math.sin(phase * 2 + i * 0.37) * amp * 0.45
      + (opt.slope ?? 0) * (x / W - 0.5);
    pts.push([x, y]);
  }
  const trace = () => {
    ctx.beginPath();
    ctx.moveTo(-80, H + 40);
    ctx.lineTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length - 1; i++) {
      const mx = (pts[i][0] + pts[i + 1][0]) / 2;
      const my = (pts[i][1] + pts[i + 1][1]) / 2;
      ctx.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
    }
    ctx.lineTo(W + 80, pts[pts.length - 1][1]);
    ctx.lineTo(W + 80, H + 40);
    ctx.closePath();
  };
  trace();
  const g = ctx.createLinearGradient(0, crestY - amp, 0, H);
  g.addColorStop(0, rgba(top));
  g.addColorStop(0.55, rgba(mix(top, bottom, 0.55)));
  g.addColorStop(1, rgba(bottom));
  ctx.fillStyle = g;
  ctx.fill();

  ctx.save();
  trace();
  ctx.clip();
  strokeField(ctx, rng, { x: -40, y: crestY - amp - 10, w: W + 80, h: H - crestY + amp + 40 },
    (opt.strokes ?? 2600) * 2.2, (x, y, r) => {
      const t = clamp((y - crestY) / (H - crestY + 1), 0, 1);
      const base = mix(mix(top, warm, 0.42), bottom, t);
      const deep = r.chance(0.24) ? mix(base, [66, 158, 82], 0.55) : base;
      return shade(deep, r.range(-0.1, 0.15));
    }, { lenLo: 11, lenHi: 40, widLo: 3.5, widHi: 8.5, angle: -0.12, spread: 0.32, alphaLo: 0.24, alphaHi: 0.58 });
  // Sunlit meadow patches, saturated gold against the green.
  for (let i = 0; i < 46; i++) {
    brush(ctx, rng.range(0, W), rng.range(crestY, H), rng.range(90, 280), rng.range(18, 50),
      rng.range(-0.14, 0.14), rng.chance(0.6) ? warm : [150, 216, 96], rng.range(0.14, 0.32));
  }
  // Wildflower drifts and grass tuft highlights in the near meadow.
  for (let i = 0; i < 340; i++) {
    const fx = rng.range(0, W);
    const fy = crestY + Math.pow(rng.next(), 0.7) * (H - crestY);
    brush(ctx, fx, fy, rng.range(9, 22), rng.range(2.6, 5), rng.range(-1.1, -0.45),
      shade([92, 190, 92], rng.range(-0.12, 0.3)), rng.range(0.4, 0.8));
    if (rng.chance(0.34)) {
      ctx.fillStyle = rgba(rng.pick([[255, 214, 92], [255, 150, 130], [255, 252, 240], [255, 176, 220]]), 0.95);
      ctx.beginPath();
      ctx.arc(fx + rng.range(-7, 7), fy - rng.range(2, 8), rng.range(1.8, 3.4), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // Golden crest rim-light.
  ctx.save();
  ctx.strokeStyle = 'rgba(255,226,150,0.65)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i][0] + pts[i + 1][0]) / 2;
    const my = (pts[i][1] + pts[i + 1][1]) / 2;
    ctx.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
  }
  ctx.stroke();
  ctx.restore();
  return pts;
}

// One conifer, painted: trunk, four ragged needle layers, sunlit right edge.
export function conifer(ctx, rng, x, y, s, opt = {}) {
  const dark = opt.dark ?? [62, 162, 108];
  const mid = opt.mid ?? [96, 200, 120];
  const lit = opt.lit ?? [194, 242, 134];
  ctx.fillStyle = 'rgba(20,50,44,0.35)';
  ctx.beginPath();
  ctx.ellipse(x + s * 0.22, y + 2, s * 0.42, s * 0.1, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = rgba([92, 62, 40]);
  ctx.lineWidth = Math.max(2, s * 0.07);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + rng.range(-2, 2), y - s * 0.34);
  ctx.stroke();
  const layers = 4;
  for (let i = 0; i < layers; i++) {
    const t = i / layers;
    const ly = y - s * (0.22 + t * 0.62);
    const half = s * (0.46 - t * 0.3);
    const lh = s * 0.34;
    const base = mix(dark, mid, t);
    ctx.beginPath();
    ctx.moveTo(x - half, ly);
    const teeth = 7;
    for (let k = 1; k <= teeth; k++) {
      const tx = x - half + (2 * half * k) / teeth;
      const ty = ly - lh * (1 - Math.abs(k / teeth - 0.5) * 2) + rng.range(-s * 0.03, s * 0.03);
      ctx.lineTo(tx - half / teeth, ly + rng.range(0, s * 0.05));
      ctx.lineTo(tx, ty);
    }
    ctx.lineTo(x + half, ly);
    ctx.closePath();
    ctx.fillStyle = rgba(base);
    ctx.fill();
    // Needle strokes, brighter toward the sun side.
    for (let k = 0; k < 16; k++) {
      const nx = x + rng.range(-half, half);
      const ny = ly - rng.range(0, lh * 0.8);
      brush(ctx, nx, ny, rng.range(s * 0.14, s * 0.3), Math.max(2, s * 0.045),
        rng.range(-0.5, 0.1), nx > x ? lit : shade(base, 0.12), rng.range(0.3, 0.65));
    }
  }
  brush(ctx, x + s * 0.05, y - s * 0.94, s * 0.3, s * 0.1, -0.5, [255, 214, 130], 0.55);
}

// One broadleaf tree: gnarled trunk, cloud canopy of warm-green dabs.
export function broadleaf(ctx, rng, x, y, s, opt = {}) {
  const dark = opt.dark ?? [92, 196, 104];
  const lit = opt.lit ?? [214, 248, 138];
  const warm = opt.warm ?? [244, 176, 62];
  ctx.fillStyle = 'rgba(20,50,44,0.32)';
  ctx.beginPath();
  ctx.ellipse(x + s * 0.26, y + 2, s * 0.5, s * 0.11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = rgba([96, 66, 42]);
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(2.5, s * 0.09);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + s * 0.05, y - s * 0.3, x - s * 0.04, y - s * 0.52);
  ctx.stroke();
  ctx.lineWidth = Math.max(1.6, s * 0.05);
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(x - s * 0.02, y - s * 0.44);
    ctx.quadraticCurveTo(x + dir * s * 0.22, y - s * 0.6, x + dir * s * 0.34, y - s * 0.78);
    ctx.stroke();
  }
  const cx = x;
  const cy = y - s * 0.78;
  for (let i = 0; i < 68; i++) {
    const a = rng.range(0, Math.PI * 2);
    const r = Math.sqrt(rng.next());
    const px = cx + Math.cos(a) * r * s * 0.52;
    const py = cy + Math.sin(a) * r * s * 0.36;
    const sun = clamp(0.5 + (px - cx) / s - (py - cy) / s, 0, 1);
    const c = sun > 0.72 && rng.chance(0.4) ? warm : mix(dark, lit, sun);
    brush(ctx, px, py, rng.range(s * 0.2, s * 0.42), rng.range(s * 0.1, s * 0.2),
      rng.range(-0.5, 0.5), shade(c, rng.range(-0.06, 0.1)), rng.range(0.5, 0.9));
  }
}

export function forest(ctx, rng, box, count, sLo, sHi, opt = {}) {
  const trees = [];
  for (let i = 0; i < count; i++) {
    trees.push({
      x: box.x + rng.next() * box.w,
      y: box.y + Math.pow(rng.next(), 0.8) * box.h,
      pine: rng.chance(opt.pineRatio ?? 0.72),
      jitter: rng.range(0.8, 1.25),
    });
  }
  trees.sort((a, b) => a.y - b.y);
  for (const t of trees) {
    const depth = box.h > 0 ? (t.y - box.y) / box.h : 0.5;
    const s = lerp(sLo, sHi, depth) * t.jitter;
    if (t.pine) conifer(ctx, rng, t.x, t.y, s, opt);
    else broadleaf(ctx, rng, t.x, t.y, s, opt);
  }
}

// ----------------------------------------------------------------- water

// A reflective lake: turquoise gradient, mirrored peaks, sun glitter path,
// sandy shore ring and soft foam edge.
export function lake(ctx, rng, cx, cy, rx, ry, opt = {}) {
  // Shore sand first, slightly larger than the water.
  blobPath(ctx, cx, cy + ry * 0.05, rx * 1.07, ry * 1.16, rng, 0.08);
  ctx.fillStyle = rgba(opt.sand ?? [238, 214, 150]);
  ctx.fill();
  ctx.save();
  blobPath(ctx, cx, cy, rx, ry, rng, 0.07);
  ctx.clip();
  const g = ctx.createLinearGradient(cx - rx, cy - ry, cx + rx * 0.4, cy + ry);
  g.addColorStop(0, rgba(opt.deep ?? [72, 212, 222]));
  g.addColorStop(0.5, rgba(opt.mid ?? [124, 242, 236]));
  g.addColorStop(1, rgba(opt.shallow ?? [200, 252, 238]));
  ctx.fillStyle = g;
  ctx.fillRect(cx - rx - 10, cy - ry - 10, rx * 2 + 20, ry * 2 + 20);

  // Mirrored mountain silhouettes, broken by horizontal strokes.
  if (opt.reflect !== false) {
    const peaks = opt.reflectPeaks ?? [[-0.55, 0.9], [-0.1, 1.25], [0.42, 0.95]];
    for (const [off, hs] of peaks) {
      const px = cx + off * rx;
      const pw = rx * 0.52;
      const ph = ry * hs;
      ctx.beginPath();
      ctx.moveTo(px - pw / 2, cy - ry * 0.72);
      ctx.lineTo(px, cy - ry * 0.72 + ph);
      ctx.lineTo(px + pw / 2, cy - ry * 0.72);
      ctx.closePath();
      ctx.fillStyle = 'rgba(72,128,186,0.34)';
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(px - pw * 0.16, cy - ry * 0.72 + ph * 0.62);
      ctx.lineTo(px, cy - ry * 0.72 + ph);
      ctx.lineTo(px + pw * 0.16, cy - ry * 0.72 + ph * 0.62);
      ctx.closePath();
      ctx.fillStyle = 'rgba(245,250,255,0.26)';
      ctx.fill();
    }
  }
  // Ripple strokes.
  strokeField(ctx, rng, { x: cx - rx, y: cy - ry, w: rx * 2, h: ry * 2 }, 1900, (x, y, r) => {
    const t = (y - (cy - ry)) / (ry * 2);
    const base = mix(opt.deep ?? [72, 212, 222], opt.shallow ?? [200, 252, 238], t);
    return shade(r.chance(0.2) ? mix(base, [30, 140, 190], 0.5) : base, r.range(-0.05, 0.18));
  }, { lenLo: 16, lenHi: 62, widLo: 2.5, widHi: 5.5, spread: 0.04, alphaLo: 0.22, alphaHi: 0.52 });
  // Dark wave-crest arcs and white foam flecks across the surface.
  ctx.strokeStyle = 'rgba(24,120,160,0.4)';
  ctx.lineCap = 'round';
  for (let i = 0; i < 90; i++) {
    const wx = cx + rng.range(-rx, rx);
    const wy = cy + rng.range(-ry, ry);
    const wl = rng.range(14, 44);
    ctx.lineWidth = rng.range(1.6, 3);
    ctx.beginPath();
    ctx.moveTo(wx - wl / 2, wy);
    ctx.quadraticCurveTo(wx, wy - wl * 0.16, wx + wl / 2, wy);
    ctx.stroke();
    if (rng.chance(0.55)) brush(ctx, wx + rng.range(-8, 8), wy - 3, rng.range(8, 22), 3, 0, [252, 254, 250], rng.range(0.5, 0.9));
  }
  // Sun glitter column.
  const gx = opt.glitterX ?? cx + rx * 0.42;
  for (let i = 0; i < 420; i++) {
    const t = rng.next();
    const y = cy - ry * 0.8 + t * ry * 1.7;
    const spreadX = 12 + t * rx * 0.34;
    brush(ctx, gx + rng.range(-spreadX, spreadX), y, rng.range(8, 34) * (0.5 + t),
      rng.range(2, 4.5), 0, rng.chance(0.55) ? [255, 238, 180] : [255, 255, 255], rng.range(0.35, 0.9));
  }
  ctx.restore();
  // Foam rim.
  ctx.save();
  blobPath(ctx, cx, cy, rx, ry, rng, 0.07);
  ctx.strokeStyle = 'rgba(255,252,238,0.75)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
}

// Open sea for the route scene: full-bleed water with swell bands.
export function sea(ctx, rng, topY, opt = {}) {
  const g = ctx.createLinearGradient(0, topY, 0, H);
  g.addColorStop(0, rgba(opt.far ?? [172, 250, 242]));
  g.addColorStop(0.45, rgba(opt.mid ?? [100, 236, 236]));
  g.addColorStop(1, rgba(opt.near ?? [62, 210, 224]));
  ctx.fillStyle = g;
  ctx.fillRect(0, topY, W, H - topY);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, topY, W, H - topY);
  ctx.clip();
  strokeField(ctx, rng, { x: -30, y: topY, w: W + 60, h: H - topY }, 4600, (x, y, r) => {
    const t = (y - topY) / (H - topY);
    const base = mix(opt.far ?? [172, 250, 242], opt.near ?? [62, 210, 224], t);
    return shade(r.chance(0.22) ? mix(base, [22, 128, 186], 0.55) : base, r.range(-0.04, 0.17));
  }, { lenLo: 22, lenHi: 88, widLo: 3, widHi: 7.5, spread: 0.05, alphaLo: 0.2, alphaHi: 0.5 });
  // Swell crest arcs with foam flecks, larger toward the viewer.
  ctx.strokeStyle = 'rgba(20,116,164,0.42)';
  ctx.lineCap = 'round';
  for (let i = 0; i < 150; i++) {
    const t = Math.pow(rng.next(), 0.75);
    const wx = rng.range(-20, W + 20);
    const wy = topY + t * (H - topY);
    const wl = rng.range(20, 54) * (0.5 + t);
    ctx.lineWidth = rng.range(1.8, 3.4) * (0.6 + t);
    ctx.beginPath();
    ctx.moveTo(wx - wl / 2, wy);
    ctx.quadraticCurveTo(wx, wy - wl * 0.15, wx + wl / 2, wy);
    ctx.stroke();
    if (rng.chance(0.6)) brush(ctx, wx + rng.range(-10, 10), wy - 3, rng.range(10, 30) * (0.5 + t), 3.4, 0, [252, 254, 250], rng.range(0.45, 0.9));
  }
  const gx = opt.glitterX ?? 900;
  for (let i = 0; i < 700; i++) {
    const t = Math.pow(rng.next(), 0.8);
    const y = topY + t * (H - topY);
    const spreadX = 16 + t * 240;
    brush(ctx, gx + rng.range(-spreadX, spreadX), y, rng.range(10, 46) * (0.4 + t),
      rng.range(2, 5), 0, rng.chance(0.6) ? [255, 236, 172] : [255, 255, 255], rng.range(0.3, 0.9));
  }
  ctx.restore();
}

// ------------------------------------------------------------------ town

const ROOFS = [[214, 72, 44], [188, 54, 48], [28, 128, 140], [232, 124, 52], [148, 70, 110], [206, 96, 40]];
const WALLS = [[252, 238, 200], [250, 222, 168], [244, 206, 150], [254, 246, 224], [240, 200, 160], [248, 228, 188]];

// One detailed house: shaded walls, tiled roof with ridge highlight, glowing
// windows, door, chimney with a curl of smoke, cast shadow.
export function house(ctx, rng, x, y, s, opt = {}) {
  const w = s * rng.range(0.9, 1.25);
  const wallH = s * rng.range(0.52, 0.72);
  const roofH = s * rng.range(0.4, 0.58);
  const wall = opt.wall ?? rng.pick(WALLS);
  const roof = opt.roof ?? rng.pick(ROOFS);
  ctx.fillStyle = 'rgba(24,54,50,0.32)';
  ctx.beginPath();
  ctx.ellipse(x + w * 0.24, y + 2, w * 0.62, s * 0.1, 0, 0, Math.PI * 2);
  ctx.fill();
  // Side wall (shadow) then front wall (sunlit).
  ctx.fillStyle = rgba(shade(wall, -0.22));
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y - wallH);
  ctx.lineTo(x + w / 2 + s * 0.22, y - wallH - s * 0.12);
  ctx.lineTo(x + w / 2 + s * 0.22, y - s * 0.12);
  ctx.lineTo(x + w / 2, y);
  ctx.closePath();
  ctx.fill();
  const wg = ctx.createLinearGradient(x - w / 2, y - wallH, x + w / 2, y);
  wg.addColorStop(0, rgba(shade(wall, 0.05)));
  wg.addColorStop(1, rgba(shade(wall, -0.1)));
  ctx.fillStyle = wg;
  ctx.fillRect(x - w / 2, y - wallH, w, wallH);
  // Timber beams.
  ctx.strokeStyle = 'rgba(112,76,48,0.55)';
  ctx.lineWidth = Math.max(1.2, s * 0.028);
  ctx.beginPath();
  ctx.moveTo(x - w / 2, y - wallH * 0.52);
  ctx.lineTo(x + w / 2, y - wallH * 0.52);
  ctx.moveTo(x - w / 2, y - wallH + 1);
  ctx.lineTo(x + w / 2, y - wallH + 1);
  ctx.stroke();
  // Roof: two slopes with tile strokes and a bright ridge.
  const ridgeY = y - wallH - roofH;
  const eave = s * 0.14;
  ctx.beginPath();
  ctx.moveTo(x - w / 2 - eave, y - wallH + s * 0.04);
  ctx.lineTo(x, ridgeY);
  ctx.lineTo(x + w / 2 + eave + s * 0.22, y - wallH - s * 0.08);
  ctx.lineTo(x + w / 2 + eave, y - wallH + s * 0.04);
  ctx.closePath();
  const rg = ctx.createLinearGradient(x - w / 2, ridgeY, x + w / 2, y - wallH);
  rg.addColorStop(0, rgba(shade(roof, 0.18)));
  rg.addColorStop(0.55, rgba(roof));
  rg.addColorStop(1, rgba(shade(roof, -0.2)));
  ctx.fillStyle = rg;
  ctx.fill();
  ctx.save();
  ctx.clip();
  for (let i = 0; i < Math.round(s * 0.9); i++) {
    const tx = x + rng.range(-w / 2 - eave, w / 2 + eave);
    const ty = rng.range(ridgeY, y - wallH + s * 0.04);
    brush(ctx, tx, ty, rng.range(s * 0.14, s * 0.3), Math.max(1.6, s * 0.035),
      rng.range(0.2, 0.6), shade(roof, rng.range(-0.16, 0.22)), rng.range(0.3, 0.6));
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,224,160,0.8)';
  ctx.lineWidth = Math.max(1.6, s * 0.04);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - w / 2 - eave, y - wallH + s * 0.04);
  ctx.lineTo(x, ridgeY);
  ctx.stroke();
  // Chimney + smoke curls.
  if (rng.chance(0.72)) {
    const chx = x + w * rng.range(0.14, 0.34);
    const chy = ridgeY + roofH * rng.range(0.16, 0.3);
    ctx.fillStyle = rgba([150, 104, 88]);
    ctx.fillRect(chx - s * 0.055, chy - s * 0.24, s * 0.11, s * 0.26);
    for (let i = 0; i < 6; i++) {
      const t = i / 6;
      brush(ctx, chx + t * s * 0.34 + Math.sin(t * 6) * s * 0.05, chy - s * 0.3 - t * s * 0.52,
        s * (0.16 + t * 0.3), s * (0.1 + t * 0.16), -0.3, [250, 248, 244], 0.4 - t * 0.24);
    }
  }
  // Door and glowing windows.
  ctx.fillStyle = rgba([104, 66, 42]);
  const doorW = s * 0.17;
  ctx.beginPath();
  ctx.moveTo(x - doorW / 2, y);
  ctx.lineTo(x - doorW / 2, y - wallH * 0.52);
  ctx.quadraticCurveTo(x, y - wallH * 0.66, x + doorW / 2, y - wallH * 0.52);
  ctx.lineTo(x + doorW / 2, y);
  ctx.closePath();
  ctx.fill();
  const win = (wx, wy) => {
    const ww = s * 0.15;
    const wh = s * 0.18;
    ctx.fillStyle = 'rgba(255,196,92,0.28)';
    ctx.beginPath();
    ctx.arc(wx, wy, ww * 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = rgba([255, 206, 106]);
    ctx.fillRect(wx - ww / 2, wy - wh / 2, ww, wh);
    ctx.strokeStyle = 'rgba(96,62,40,0.9)';
    ctx.lineWidth = Math.max(1, s * 0.024);
    ctx.strokeRect(wx - ww / 2, wy - wh / 2, ww, wh);
    ctx.beginPath();
    ctx.moveTo(wx, wy - wh / 2);
    ctx.lineTo(wx, wy + wh / 2);
    ctx.moveTo(wx - ww / 2, wy);
    ctx.lineTo(wx + ww / 2, wy);
    ctx.stroke();
  };
  win(x - w * 0.3, y - wallH * 0.62);
  if (w > s * 0.95) win(x + w * 0.3, y - wallH * 0.62);
  if (wallH > s * 0.62) win(x, y - wallH * 0.84);
  // Striped market awning over the door and flower boxes under windows.
  if (rng.chance(0.55)) {
    const aw = w * 0.52;
    const ay = y - wallH * 0.7;
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = rgba(i % 2 ? [252, 244, 224] : shade(roof, 0.08));
      ctx.beginPath();
      const ax0 = x - aw / 2 + (aw * i) / 6;
      ctx.moveTo(ax0, ay);
      ctx.lineTo(ax0 + aw / 6, ay);
      ctx.lineTo(ax0 + aw / 6 + s * 0.05, ay + s * 0.13);
      ctx.lineTo(ax0 + s * 0.05, ay + s * 0.13);
      ctx.closePath();
      ctx.fill();
    }
  }
  for (const fx of [x - w * 0.3, x + w * 0.3]) {
    ctx.fillStyle = rgba([104, 66, 42]);
    ctx.fillRect(fx - s * 0.1, y - wallH * 0.5, s * 0.2, s * 0.045);
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = rgba(rng.pick([[255, 120, 110], [255, 196, 80], [255, 250, 238]]), 0.95);
      ctx.beginPath();
      ctx.arc(fx - s * 0.08 + i * s * 0.04, y - wallH * 0.52, Math.max(1.4, s * 0.026), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Climbing vine up one corner.
  for (let i = 0; i < 12; i++) {
    const t = i / 12;
    brush(ctx, x - w / 2 + Math.sin(t * 9) * s * 0.05, y - t * wallH * 0.92,
      s * rng.range(0.1, 0.2), s * 0.06, rng.range(-0.6, 0.6),
      shade([64, 164, 84], rng.range(-0.1, 0.3)), rng.range(0.5, 0.9));
  }
}

export function town(ctx, rng, cx, cy, spreadX, spreadY, count, sLo, sHi, opt = {}) {
  const spots = [];
  for (let i = 0; i < count; i++) {
    const a = rng.range(0, Math.PI * 2);
    const r = Math.sqrt(rng.next());
    spots.push({ x: cx + Math.cos(a) * r * spreadX, y: cy + Math.sin(a) * r * spreadY, j: rng.range(0.82, 1.2) });
  }
  spots.sort((a, b) => a.y - b.y);
  for (const spot of spots) {
    const depth = spreadY > 0 ? clamp((spot.y - (cy - spreadY)) / (spreadY * 2), 0, 1) : 0.5;
    house(ctx, rng, spot.x, spot.y, lerp(sLo, sHi, depth) * spot.j, opt);
  }
}

// A stone beacon tower with a brazier; lit towers throw a beam to the sky.
export function beaconTower(ctx, rng, x, y, s, lit = true, opt = {}) {
  const wMul = opt.wMul ?? 1;
  const wTop = s * 0.27 * wMul;
  const wBot = s * 0.4 * wMul;
  const topY = y - s;
  ctx.fillStyle = 'rgba(20,50,48,0.35)';
  ctx.beginPath();
  ctx.ellipse(x + s * 0.2, y + 3, wBot * 0.85, s * 0.07, 0, 0, Math.PI * 2);
  ctx.fill();
  const g = ctx.createLinearGradient(x - wBot / 2, 0, x + wBot / 2, 0);
  g.addColorStop(0, rgba([206, 184, 154]));
  g.addColorStop(0.55, rgba([250, 236, 206]));
  g.addColorStop(1, rgba([158, 142, 122]));
  ctx.beginPath();
  ctx.moveTo(x - wBot / 2, y);
  ctx.lineTo(x - wTop / 2, topY);
  ctx.lineTo(x + wTop / 2, topY);
  ctx.lineTo(x + wBot / 2, y);
  ctx.closePath();
  ctx.fillStyle = g;
  ctx.fill();
  ctx.save();
  ctx.clip();
  // Stone courses and weathering.
  ctx.strokeStyle = 'rgba(110,98,84,0.5)';
  ctx.lineWidth = Math.max(1, s * 0.012);
  for (let i = 1; i < 9; i++) {
    const yy = y - (s * i) / 9;
    ctx.beginPath();
    ctx.moveTo(x - wBot / 2, yy);
    ctx.lineTo(x + wBot / 2, yy + rng.range(-2, 2));
    ctx.stroke();
  }
  strokeField(ctx, rng, { x: x - wBot / 2, y: topY, w: wBot, h: s }, Math.round(s * 0.8),
    (px, py, r) => shade([214, 200, 174], r.range(-0.18, 0.12)),
    { lenLo: 8, lenHi: 24, widLo: 3, widHi: 6, spread: 0.4, alphaLo: 0.2, alphaHi: 0.45 });
  // Arched window slits, warm when lit.
  for (let i = 0; i < 3; i++) {
    const wy = y - s * (0.3 + i * 0.24);
    ctx.fillStyle = lit ? rgba([255, 204, 104]) : rgba([52, 66, 74]);
    ctx.beginPath();
    ctx.moveTo(x - s * 0.045, wy);
    ctx.lineTo(x - s * 0.045, wy - s * 0.09);
    ctx.quadraticCurveTo(x, wy - s * 0.14, x + s * 0.045, wy - s * 0.09);
    ctx.lineTo(x + s * 0.045, wy);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  // Crenellated crown and brazier bowl.
  ctx.fillStyle = rgba([222, 206, 180]);
  ctx.fillRect(x - wTop / 2 - s * 0.05, topY - s * 0.07, wTop + s * 0.1, s * 0.08);
  for (let i = 0; i < 5; i++) {
    ctx.fillRect(x - wTop / 2 - s * 0.05 + i * (wTop + s * 0.1) / 5, topY - s * 0.13, s * 0.07, s * 0.07);
  }
  ctx.fillStyle = rgba([84, 58, 44]);
  ctx.beginPath();
  ctx.moveTo(x - s * 0.16, topY - s * 0.13);
  ctx.quadraticCurveTo(x, topY - s * 0.02, x + s * 0.16, topY - s * 0.13);
  ctx.closePath();
  ctx.fill();
  if (lit) {
    const fy = topY - s * 0.13;
    const halo = ctx.createRadialGradient(x, fy - s * 0.1, 0, x, fy - s * 0.1, s * 0.85);
    halo.addColorStop(0, 'rgba(255,220,140,0.85)');
    halo.addColorStop(0.4, 'rgba(255,170,80,0.32)');
    halo.addColorStop(1, 'rgba(255,170,80,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(x - s, fy - s * 1.1, s * 2, s * 2);
    // Flame tongues.
    for (let i = 0; i < 9; i++) {
      const fx = x + rng.range(-s * 0.09, s * 0.09);
      const fh = s * rng.range(0.16, 0.34);
      ctx.beginPath();
      ctx.moveTo(fx - s * 0.045, fy);
      ctx.quadraticCurveTo(fx - s * 0.05, fy - fh * 0.6, fx + rng.range(-s * 0.04, s * 0.06), fy - fh);
      ctx.quadraticCurveTo(fx + s * 0.05, fy - fh * 0.55, fx + s * 0.045, fy);
      ctx.closePath();
      ctx.fillStyle = rgba(rng.pick([[255, 214, 110], [255, 168, 72], [255, 238, 170]]), rng.range(0.75, 0.98));
      ctx.fill();
    }
    if (opt.beam) {
      const beamTop = opt.beamTop ?? -40;
      const bg = ctx.createLinearGradient(0, fy, 0, beamTop);
      bg.addColorStop(0, 'rgba(255,226,150,0.55)');
      bg.addColorStop(1, 'rgba(255,226,150,0)');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.moveTo(x - s * 0.07, fy - s * 0.1);
      ctx.lineTo(x - s * 0.3, beamTop);
      ctx.lineTo(x + s * 0.3, beamTop);
      ctx.lineTo(x + s * 0.07, fy - s * 0.1);
      ctx.closePath();
      ctx.fill();
      // Bright core and rising ember particles inside the beam.
      const core = ctx.createLinearGradient(0, fy, 0, beamTop);
      core.addColorStop(0, 'rgba(255,248,214,0.75)');
      core.addColorStop(1, 'rgba(255,248,214,0)');
      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.moveTo(x - s * 0.028, fy - s * 0.1);
      ctx.lineTo(x - s * 0.1, beamTop);
      ctx.lineTo(x + s * 0.1, beamTop);
      ctx.lineTo(x + s * 0.028, fy - s * 0.1);
      ctx.closePath();
      ctx.fill();
      for (let i = 0; i < 34; i++) {
        const t = Math.pow(rng.next(), 0.7);
        const py = fy - t * (fy - beamTop);
        const spread = s * (0.05 + t * 0.24);
        const pr = rng.range(1.4, 3.6) * (1 - t * 0.4);
        const pg = ctx.createRadialGradient(x, py, 0, x, py, pr * 4);
        pg.addColorStop(0, 'rgba(255,240,190,0.95)');
        pg.addColorStop(1, 'rgba(255,240,190,0)');
        ctx.fillStyle = pg;
        const px = x + rng.range(-spread, spread);
        ctx.fillRect(px - pr * 4, py - pr * 4, pr * 8, pr * 8);
      }
    }
  }
  // Banner hanging from the crown.
  ctx.fillStyle = rgba(opt.banner ?? [196, 64, 52]);
  ctx.beginPath();
  ctx.moveTo(x + wTop / 2, topY - s * 0.06);
  ctx.quadraticCurveTo(x + wTop / 2 + s * 0.13, topY + s * 0.01, x + wTop / 2 + s * 0.19, topY + s * 0.1);
  ctx.quadraticCurveTo(x + wTop / 2 + s * 0.08, topY + s * 0.09, x + wTop / 2, topY + s * 0.16);
  ctx.closePath();
  ctx.fill();
}

// A winding perspective road: ribbon through `points` ([x, y, halfWidth]),
// sandy body, darker wheel ruts, pale edge stones.
export function road(ctx, rng, points, opt = {}) {
  const left = [];
  const right = [];
  for (let i = 0; i < points.length; i++) {
    const [x, y, hw] = points[i];
    const prev = points[Math.max(0, i - 1)];
    const next = points[Math.min(points.length - 1, i + 1)];
    let dx = next[0] - prev[0];
    let dy = next[1] - prev[1];
    const len = Math.hypot(dx, dy) || 1;
    dx /= len;
    dy /= len;
    left.push([x - dy * hw, y + dx * hw]);
    right.push([x + dy * hw, y - dx * hw]);
  }
  const trace = (pts, reverse, move = true) => {
    const list = reverse ? [...pts].reverse() : pts;
    // The return edge must LINE to its first point, not move: a moveTo
    // splits the ribbon into two separate edge polygons (double wedge).
    if (move) ctx.moveTo(list[0][0], list[0][1]);
    else ctx.lineTo(list[0][0], list[0][1]);
    for (let i = 1; i < list.length - 1; i++) {
      const mx = (list[i][0] + list[i + 1][0]) / 2;
      const my = (list[i][1] + list[i + 1][1]) / 2;
      ctx.quadraticCurveTo(list[i][0], list[i][1], mx, my);
    }
    ctx.lineTo(list[list.length - 1][0], list[list.length - 1][1]);
  };
  ctx.beginPath();
  trace(left, false);
  trace(right, true, false);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, points[points.length - 1][1], 0, points[0][1]);
  g.addColorStop(0, rgba(opt.far ?? [240, 206, 140]));
  g.addColorStop(1, rgba(opt.near ?? [226, 182, 110]));
  ctx.fillStyle = g;
  ctx.fill();
  ctx.save();
  ctx.clip();
  const minY = Math.min(...points.map((p) => p[1]));
  const maxY = Math.max(...points.map((p) => p[1]));
  strokeField(ctx, rng, { x: 0, y: minY - 20, w: W, h: maxY - minY + 40 }, 2000,
    (x, y, r) => shade(r.chance(0.25) ? [198, 152, 92] : [232, 196, 132], r.range(-0.12, 0.14)),
    { lenLo: 10, lenHi: 36, widLo: 3, widHi: 7, spread: 0.5, alphaLo: 0.24, alphaHi: 0.52 });
  ctx.restore();
  // Dark earthen edges and twin wheel ruts so the road reads as ONE
  // winding ribbon, never a pale double wedge.
  for (const pts of [left, right]) {
    ctx.strokeStyle = 'rgba(146,104,58,0.85)';
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    trace(pts, false);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,232,170,0.7)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    trace(pts, false);
    ctx.stroke();
  }
  for (const f of [0.3, 0.7]) {
    ctx.strokeStyle = 'rgba(164,120,70,0.55)';
    ctx.lineWidth = 3;
    ctx.setLineDash([16, 13]);
    ctx.beginPath();
    points.forEach(([x, y, hw], i) => {
      const px = lerp(left[i][0], right[i][0], f);
      const py = lerp(left[i][1], right[i][1], f);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
      void x; void y; void hw;
    });
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // Edge stones.
  for (const pts of [left, right]) {
    for (let i = 0; i < pts.length; i++) {
      for (let k = 0; k < 7; k++) {
        const t = rng.next();
        const a = pts[i];
        const b = pts[Math.min(pts.length - 1, i + 1)];
        const sx = lerp(a[0], b[0], t) + rng.range(-4, 4);
        const sy = lerp(a[1], b[1], t) + rng.range(-3, 3);
        brush(ctx, sx, sy, rng.range(6, 15), rng.range(4, 8), rng.range(0, 3),
          shade([206, 196, 178], rng.range(-0.14, 0.1)), rng.range(0.6, 0.95));
      }
    }
  }
}

// ------------------------------------------------------------- characters

// The hero from behind, large in the foreground: wind-blown crimson cloak
// with fold shading and a gold rim light, dark hair, backpack, spear.
// `s` is the figure height in pixels; (x, y) is the ground under the boots.
export function heroBack(ctx, rng, x, y, s, opt = {}) {
  const cloak = opt.cloak ?? [248, 112, 72];
  const cloakDark = shade(cloak, -0.34);
  const cloakLit = shade(cloak, 0.2);
  const sway = opt.sway ?? 0;
  ctx.fillStyle = 'rgba(16,40,40,0.4)';
  ctx.beginPath();
  ctx.ellipse(x + s * 0.06, y + s * 0.012, s * 0.3, s * 0.045, 0, 0, Math.PI * 2);
  ctx.fill();

  // Spear held diagonally, steel tip catching the sun.
  if (opt.spear !== false) {
    const handX = x + s * 0.21;
    const handY = y - s * 0.52;
    const tipX = x + s * (opt.armUp ? 0.34 : 0.3);
    const tipY = y - s * (opt.armUp ? 1.24 : 1.08);
    ctx.strokeStyle = rgba([110, 76, 48]);
    ctx.lineWidth = Math.max(2.4, s * 0.02);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + s * 0.13, y - s * 0.16);
    ctx.lineTo(tipX, tipY + s * 0.09);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(tipX, tipY);
    ctx.lineTo(tipX - s * 0.035, tipY + s * 0.11);
    ctx.lineTo(tipX + s * 0.04, tipY + s * 0.1);
    ctx.closePath();
    ctx.fillStyle = rgba([226, 236, 242]);
    ctx.fill();
    brush(ctx, tipX, tipY + s * 0.04, s * 0.1, s * 0.03, 0.8, [255, 244, 200], 0.9);
    // Pennant under the tip.
    ctx.fillStyle = rgba([240, 178, 64]);
    ctx.beginPath();
    ctx.moveTo(tipX - s * 0.01, tipY + s * 0.12);
    ctx.quadraticCurveTo(tipX - s * 0.11, tipY + s * 0.14, tipX - s * 0.16, tipY + s * 0.21);
    ctx.quadraticCurveTo(tipX - s * 0.07, tipY + s * 0.2, tipX - s * 0.02, tipY + s * 0.23);
    ctx.closePath();
    ctx.fill();
    void handX;
    void handY;
  }

  // Legs and boots below the cloak hem.
  ctx.strokeStyle = rgba([58, 52, 58]);
  ctx.lineWidth = s * 0.085;
  ctx.lineCap = 'round';
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(x + dir * s * 0.085, y - s * 0.3);
    ctx.lineTo(x + dir * s * 0.11, y - s * 0.05);
    ctx.stroke();
    ctx.fillStyle = rgba([74, 50, 36]);
    ctx.beginPath();
    ctx.ellipse(x + dir * s * 0.12, y - s * 0.02, s * 0.075, s * 0.035, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Cloak body: broad shoulders tapering to a wind-torn hem that streams
  // toward the viewer's left, away from the sun.
  const shoulderY = y - s * 0.8;
  const hemY = y - s * 0.16;
  const billow = s * (0.16 + sway * 0.05);
  ctx.beginPath();
  ctx.moveTo(x - s * 0.2, shoulderY);
  ctx.quadraticCurveTo(x - s * 0.3, y - s * 0.55, x - s * 0.26 - billow, hemY - s * 0.06);
  ctx.quadraticCurveTo(x - s * 0.34 - billow, hemY + s * 0.05, x - s * 0.14, hemY);
  ctx.quadraticCurveTo(x - s * 0.04, hemY + s * 0.07, x + s * 0.05, hemY - s * 0.01);
  ctx.quadraticCurveTo(x + s * 0.16, hemY + s * 0.06, x + s * 0.24, hemY - s * 0.08);
  ctx.quadraticCurveTo(x + s * 0.27, y - s * 0.55, x + s * 0.2, shoulderY);
  ctx.quadraticCurveTo(x, shoulderY - s * 0.07, x - s * 0.2, shoulderY);
  ctx.closePath();
  const cg = ctx.createLinearGradient(x - s * 0.35, 0, x + s * 0.3, 0);
  cg.addColorStop(0, rgba(cloakDark));
  cg.addColorStop(0.45, rgba(cloak));
  cg.addColorStop(0.82, rgba(cloakLit));
  cg.addColorStop(1, rgba(shade(cloak, 0.3)));
  ctx.fillStyle = cg;
  ctx.fill();
  ctx.save();
  ctx.clip();
  // Fold shading: long vertical strokes, dark in the valleys, lit on ridges.
  for (let i = 0; i < 130; i++) {
    const fx = x + rng.range(-s * 0.32, s * 0.27);
    const sun = clamp(0.5 + (fx - x) / (s * 0.55), 0, 1);
    brush(ctx, fx, y - s * rng.range(0.22, 0.7), s * rng.range(0.18, 0.4), s * rng.range(0.026, 0.062),
      Math.PI / 2 + rng.range(-0.3, 0.3),
      shade(cloak, lerp(-0.42, 0.34, sun) + rng.range(-0.1, 0.1)), rng.range(0.34, 0.68));
  }
  // Deep fold valley lines running shoulder to hem, each with a lit ridge
  // stroke beside it — the cloak is cloth, not a blob.
  for (let i = 0; i < 7; i++) {
    const fx = x - s * 0.24 + i * s * 0.08 + rng.range(-s * 0.012, s * 0.012);
    ctx.strokeStyle = `rgba(120,34,26,${0.5 - Math.abs(i - 3) * 0.05})`;
    ctx.lineWidth = Math.max(2, s * 0.016);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(fx, shoulderY + s * 0.06);
    ctx.quadraticCurveTo(fx - s * 0.05 - billow * 0.3, y - s * 0.48, fx - s * 0.03 - billow * 0.45, hemY - s * 0.02);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,176,120,0.55)';
    ctx.lineWidth = Math.max(1.4, s * 0.011);
    ctx.beginPath();
    ctx.moveTo(fx + s * 0.022, shoulderY + s * 0.07);
    ctx.quadraticCurveTo(fx - s * 0.028 - billow * 0.3, y - s * 0.48, fx - s * 0.008 - billow * 0.45, hemY - s * 0.02);
    ctx.stroke();
  }
  // Woven diamond embroidery band above the hem.
  for (let i = 0; i < 9; i++) {
    const ex = x - s * 0.22 + i * s * 0.055;
    const ey = hemY - s * 0.085 + Math.sin(i * 1.1) * s * 0.008;
    ctx.save();
    ctx.translate(ex, ey);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = 'rgba(255,214,110,0.9)';
    const d = Math.max(2.2, s * 0.013);
    ctx.fillRect(-d, -d, d * 2, d * 2);
    ctx.restore();
  }
  // Gold embroidery along the hem.
  ctx.strokeStyle = 'rgba(255,206,110,0.85)';
  ctx.lineWidth = Math.max(1.6, s * 0.014);
  ctx.beginPath();
  ctx.moveTo(x - s * 0.24 - billow * 0.8, hemY - s * 0.045);
  ctx.quadraticCurveTo(x, hemY + s * 0.045, x + s * 0.22, hemY - s * 0.06);
  ctx.stroke();
  ctx.restore();
  // Rim light down the sun side.
  ctx.strokeStyle = 'rgba(255,220,150,0.9)';
  ctx.lineWidth = Math.max(2, s * 0.018);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + s * 0.2, shoulderY + s * 0.02);
  ctx.quadraticCurveTo(x + s * 0.28, y - s * 0.55, x + s * 0.24, hemY - s * 0.07);
  ctx.stroke();

  // Left arm bent at the hip, sleeve cuff and hand visible against the
  // cloak's shadow side, so the figure has two arms, not a silhouette.
  ctx.strokeStyle = rgba(shade(cloak, -0.3));
  ctx.lineWidth = s * 0.082;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - s * 0.18, shoulderY + s * 0.05);
  ctx.quadraticCurveTo(x - s * 0.3, y - s * 0.62, x - s * 0.24, y - s * 0.44);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,206,110,0.9)';
  ctx.lineWidth = Math.max(2, s * 0.02);
  ctx.beginPath();
  ctx.moveTo(x - s * 0.27, y - s * 0.48);
  ctx.lineTo(x - s * 0.21, y - s * 0.42);
  ctx.stroke();
  ctx.fillStyle = rgba([232, 184, 148]);
  ctx.beginPath();
  ctx.arc(x - s * 0.235, y - s * 0.415, s * 0.032, 0, Math.PI * 2);
  ctx.fill();
  // Bronze shoulder clasp where the cloak pins.
  ctx.fillStyle = rgba([232, 172, 78]);
  ctx.beginPath();
  ctx.arc(x + s * 0.17, shoulderY + s * 0.045, s * 0.032, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = rgba([196, 64, 52]);
  ctx.beginPath();
  ctx.arc(x + s * 0.17, shoulderY + s * 0.045, s * 0.016, 0, Math.PI * 2);
  ctx.fill();

  // Arm reaching to the spear (or raised in triumph).
  ctx.strokeStyle = rgba(shade(cloak, -0.08));
  ctx.lineWidth = s * 0.085;
  ctx.beginPath();
  ctx.moveTo(x + s * 0.18, shoulderY + s * 0.05);
  if (opt.armUp) ctx.quadraticCurveTo(x + s * 0.3, y - s * 0.86, x + s * 0.32, y - s * 1.0);
  else ctx.quadraticCurveTo(x + s * 0.27, y - s * 0.64, x + s * 0.21, y - s * 0.52);
  ctx.stroke();
  ctx.fillStyle = rgba([232, 184, 148]);
  ctx.beginPath();
  ctx.arc(opt.armUp ? x + s * 0.32 : x + s * 0.21, opt.armUp ? y - s * 1.0 : y - s * 0.52, s * 0.03, 0, Math.PI * 2);
  ctx.fill();

  // Backpack with bedroll and a dangling lantern.
  const bx = x - s * 0.02;
  const by = y - s * 0.7;
  ctx.fillStyle = rgba([122, 88, 56]);
  ctx.beginPath();
  ctx.roundRect(bx - s * 0.105, by, s * 0.21, s * 0.24, s * 0.045);
  ctx.fill();
  ctx.fillStyle = rgba([96, 68, 44]);
  ctx.beginPath();
  ctx.roundRect(bx - s * 0.105, by, s * 0.21, s * 0.08, s * 0.045);
  ctx.fill();
  ctx.fillStyle = rgba([64, 120, 124]);
  ctx.beginPath();
  ctx.roundRect(bx - s * 0.12, by - s * 0.075, s * 0.24, s * 0.085, s * 0.04);
  ctx.fill();
  ctx.strokeStyle = 'rgba(70,48,32,0.8)';
  ctx.lineWidth = Math.max(1.4, s * 0.016);
  ctx.beginPath();
  ctx.moveTo(bx - s * 0.06, by);
  ctx.lineTo(bx - s * 0.06, by + s * 0.24);
  ctx.moveTo(bx + s * 0.06, by);
  ctx.lineTo(bx + s * 0.06, by + s * 0.24);
  ctx.stroke();
  // Flap stitching, brass buckles, a patched corner and a rolled map tube
  // lashed to the side — gear with construction, nothing floating.
  ctx.strokeStyle = 'rgba(255,226,170,0.75)';
  ctx.lineWidth = Math.max(1.1, s * 0.01);
  ctx.setLineDash([s * 0.018, s * 0.014]);
  ctx.beginPath();
  ctx.roundRect(bx - s * 0.09, by + s * 0.012, s * 0.18, s * 0.06, s * 0.03);
  ctx.stroke();
  ctx.setLineDash([]);
  for (const buckleX of [bx - s * 0.06, bx + s * 0.06]) {
    ctx.fillStyle = rgba([232, 184, 92]);
    ctx.fillRect(buckleX - s * 0.02, by + s * 0.1, s * 0.04, s * 0.032);
    ctx.fillStyle = rgba([96, 68, 44]);
    ctx.fillRect(buckleX - s * 0.011, by + s * 0.108, s * 0.022, s * 0.016);
  }
  ctx.fillStyle = rgba([38, 128, 132]);
  ctx.beginPath();
  ctx.roundRect(bx + s * 0.028, by + s * 0.16, s * 0.062, s * 0.062, s * 0.012);
  ctx.fill();
  ctx.save();
  ctx.translate(bx - s * 0.135, by + s * 0.13);
  ctx.rotate(0.16);
  ctx.fillStyle = rgba([240, 222, 178]);
  ctx.beginPath();
  ctx.roundRect(-s * 0.026, -s * 0.11, s * 0.052, s * 0.22, s * 0.024);
  ctx.fill();
  ctx.fillStyle = rgba([196, 64, 52]);
  ctx.fillRect(-s * 0.026, -s * 0.02, s * 0.052, s * 0.03);
  ctx.restore();
  // Belt pouch strapped at the waist, touching the cloak.
  ctx.fillStyle = rgba([110, 76, 48]);
  ctx.beginPath();
  ctx.roundRect(x + s * 0.13, y - s * 0.42, s * 0.095, s * 0.11, s * 0.03);
  ctx.fill();
  ctx.fillStyle = rgba([84, 56, 36]);
  ctx.beginPath();
  ctx.roundRect(x + s * 0.13, y - s * 0.42, s * 0.095, s * 0.042, s * 0.03);
  ctx.fill();
  ctx.fillStyle = rgba([255, 214, 120]);
  ctx.beginPath();
  ctx.arc(x + s * 0.177, y - s * 0.375, s * 0.014, 0, Math.PI * 2);
  ctx.fill();

  // Head from behind: dark hair mass with warm strands, scarf at the neck.
  const hx = x;
  const hy = y - s * 0.9;
  // Golden scarf streaming in the wind behind the neck, two ribbon tails
  // with fold shading and fringe, drawn before the hair mass.
  for (const [drop, len, tone] of [[-0.015, 0.6, [252, 192, 66]], [0.045, 0.47, [236, 158, 46]]]) {
    ctx.beginPath();
    ctx.moveTo(hx - s * 0.04, hy + s * (0.07 + drop));
    ctx.quadraticCurveTo(hx - s * len * 0.55, hy + s * (0.0 + drop), hx - s * len, hy + s * (0.1 + drop));
    ctx.quadraticCurveTo(hx - s * len * 0.6, hy + s * (0.18 + drop), hx - s * 0.05, hy + s * (0.19 + drop));
    ctx.closePath();
    const sg2 = ctx.createLinearGradient(hx, 0, hx - s * len, 0);
    sg2.addColorStop(0, rgba(shade(tone, 0.16)));
    sg2.addColorStop(1, rgba(shade(tone, -0.18)));
    ctx.fillStyle = sg2;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,232,170,0.8)';
    ctx.lineWidth = Math.max(1.3, s * 0.011);
    ctx.beginPath();
    ctx.moveTo(hx - s * 0.05, hy + s * (0.085 + drop));
    ctx.quadraticCurveTo(hx - s * len * 0.55, hy + s * (0.03 + drop), hx - s * len * 0.97, hy + s * (0.1 + drop));
    ctx.stroke();
    for (let f = 0; f < 4; f++) {
      ctx.strokeStyle = rgba(shade(tone, -0.1), 0.9);
      ctx.lineWidth = Math.max(1.2, s * 0.01);
      ctx.beginPath();
      ctx.moveTo(hx - s * len + f * s * 0.012, hy + s * (0.1 + drop) + f * s * 0.008);
      ctx.lineTo(hx - s * (len + 0.045), hy + s * (0.13 + drop) + f * s * 0.01);
      ctx.stroke();
    }
  }
  ctx.fillStyle = rgba([240, 178, 64]);
  ctx.beginPath();
  ctx.ellipse(hx, hy + s * 0.1, s * 0.13, s * 0.055, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(196,120,40,0.85)';
  ctx.lineWidth = Math.max(1.4, s * 0.014);
  ctx.beginPath();
  ctx.ellipse(hx, hy + s * 0.1, s * 0.13, s * 0.055, 0, 0.15, Math.PI - 0.15);
  ctx.stroke();
  ctx.fillStyle = rgba([52, 36, 30]);
  ctx.beginPath();
  ctx.ellipse(hx, hy, s * 0.105, s * 0.125, 0, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 52; i++) {
    const a = rng.range(-2.6, -0.5);
    const hx2 = hx + Math.cos(a) * s * rng.range(0.02, 0.09);
    const hy2 = hy + Math.sin(a) * s * rng.range(0.02, 0.1) + s * 0.03;
    brush(ctx, hx2, hy2, s * rng.range(0.08, 0.18), s * 0.028,
      Math.PI / 2 + rng.range(-0.5, 0.5),
      rng.chance(0.4) ? [150, 96, 58] : [84, 58, 42], rng.range(0.45, 0.85));
  }
  // Hair streaming in the wind + gold rim on the sun side.
  for (let i = 0; i < 7; i++) {
    ctx.strokeStyle = `rgba(64,44,36,${0.75 - i * 0.07})`;
    ctx.lineWidth = Math.max(1.6, s * 0.02);
    ctx.beginPath();
    ctx.moveTo(hx - s * 0.06, hy - s * 0.04 + i * s * 0.018);
    ctx.quadraticCurveTo(hx - s * 0.22, hy + s * 0.02 + i * s * 0.02, hx - s * 0.3, hy + s * 0.12 + i * s * 0.016);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255,222,156,0.95)';
  ctx.lineWidth = Math.max(1.8, s * 0.016);
  ctx.beginPath();
  ctx.arc(hx, hy, s * 0.108, -1.15, 0.75);
  ctx.stroke();
}

// The fox companion, sitting alert beside the hero, tail curled round.
export function fox(ctx, rng, x, y, s, flip = 1) {
  const fur = [222, 120, 52];
  const furLit = [246, 160, 84];
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip, 1);
  ctx.fillStyle = 'rgba(16,40,40,0.38)';
  ctx.beginPath();
  ctx.ellipse(0, s * 0.02, s * 0.42, s * 0.08, 0, 0, Math.PI * 2);
  ctx.fill();
  // Tail sweeping around the side, white tip.
  ctx.beginPath();
  ctx.moveTo(-s * 0.18, -s * 0.08);
  ctx.quadraticCurveTo(-s * 0.62, -s * 0.16, -s * 0.58, -s * 0.5);
  ctx.quadraticCurveTo(-s * 0.4, -s * 0.34, -s * 0.22, -s * 0.3);
  ctx.quadraticCurveTo(-s * 0.05, -s * 0.2, -s * 0.18, -s * 0.08);
  ctx.closePath();
  ctx.fillStyle = rgba(fur);
  ctx.fill();
  brush(ctx, -s * 0.56, -s * 0.46, s * 0.24, s * 0.16, 0.7, [252, 246, 236], 0.95);
  // Haunch and chest.
  ctx.beginPath();
  ctx.ellipse(-s * 0.05, -s * 0.3, s * 0.3, s * 0.34, -0.15, 0, Math.PI * 2);
  ctx.fillStyle = rgba(fur);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(s * 0.14, -s * 0.42, s * 0.2, s * 0.36, 0.1, 0, Math.PI * 2);
  ctx.fillStyle = rgba(furLit);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(s * 0.2, -s * 0.36, s * 0.12, s * 0.28, 0.08, 0, Math.PI * 2);
  ctx.fillStyle = rgba([252, 240, 222]);
  ctx.fill();
  // Front legs and paws.
  ctx.strokeStyle = rgba(shade(fur, -0.16));
  ctx.lineWidth = s * 0.09;
  ctx.lineCap = 'round';
  for (const off of [0.08, 0.22]) {
    ctx.beginPath();
    ctx.moveTo(s * off, -s * 0.34);
    ctx.lineTo(s * off, -s * 0.03);
    ctx.stroke();
  }
  // Head in profile looking toward the valley, ears tall.
  const hx = s * 0.24;
  const hy = -s * 0.82;
  for (const earOff of [-0.06, 0.1]) {
    ctx.beginPath();
    ctx.moveTo(hx + s * earOff - s * 0.07, hy - s * 0.08);
    ctx.lineTo(hx + s * earOff, hy - s * 0.34);
    ctx.lineTo(hx + s * earOff + s * 0.09, hy - s * 0.06);
    ctx.closePath();
    ctx.fillStyle = rgba(shade(fur, -0.1));
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(hx + s * earOff - s * 0.03, hy - s * 0.1);
    ctx.lineTo(hx + s * earOff, hy - s * 0.26);
    ctx.lineTo(hx + s * earOff + s * 0.05, hy - s * 0.08);
    ctx.closePath();
    ctx.fillStyle = rgba([252, 228, 200]);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.ellipse(hx, hy, s * 0.2, s * 0.17, 0.1, 0, Math.PI * 2);
  ctx.fillStyle = rgba(furLit);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(hx + s * 0.1, hy - s * 0.05);
  ctx.quadraticCurveTo(hx + s * 0.34, hy + s * 0.02, hx + s * 0.36, hy + s * 0.1);
  ctx.quadraticCurveTo(hx + s * 0.2, hy + s * 0.16, hx + s * 0.05, hy + s * 0.13);
  ctx.closePath();
  ctx.fillStyle = rgba([252, 240, 222]);
  ctx.fill();
  ctx.fillStyle = rgba([40, 30, 30]);
  ctx.beginPath();
  ctx.ellipse(hx + s * 0.35, hy + s * 0.08, s * 0.035, s * 0.028, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(hx + s * 0.08, hy - s * 0.03, s * 0.03, 0, Math.PI * 2);
  ctx.fill();
  // Fur strokes.
  for (let i = 0; i < 22; i++) {
    brush(ctx, rng.range(-s * 0.3, s * 0.28), rng.range(-s * 0.62, -s * 0.08),
      s * rng.range(0.12, 0.26), s * 0.04, rng.range(0.7, 1.4),
      shade(fur, rng.range(-0.14, 0.2)), rng.range(0.3, 0.6));
  }
  ctx.restore();
}

// A wooden sailing skiff: planked hull, cream sail with a sun emblem,
// lantern at the stern, foam wake trailing behind.
export function skiff(ctx, rng, x, y, s, opt = {}) {
  const dir = opt.dir ?? 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  // Wake.
  if (opt.wake !== false) {
    for (let i = 0; i < 110; i++) {
      const t = rng.next();
      const wx = -s * (0.5 + t * 2.6);
      const wy = s * 0.06 + Math.abs(rng.range(-1, 1)) * s * (0.06 + t * 0.3);
      brush(ctx, wx, wy, s * rng.range(0.18, 0.5) * (0.5 + t), s * rng.range(0.03, 0.07),
        rng.range(-0.16, 0.16), [246, 252, 248], rng.range(0.25, 0.75) * (1 - t * 0.55));
    }
    ctx.strokeStyle = 'rgba(250,253,250,0.65)';
    ctx.lineWidth = Math.max(2, s * 0.03);
    ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(-s * 0.42, s * 0.05);
      ctx.quadraticCurveTo(-s * 1.5, s * (0.05 + side * 0.16), -s * 2.9, s * (0.08 + side * 0.42));
      ctx.stroke();
    }
  }
  // Hull reflection smear.
  brush(ctx, 0, s * 0.2, s * 1.7, s * 0.22, 0, [70, 60, 54], 0.3);
  // Hull.
  ctx.beginPath();
  ctx.moveTo(-s * 0.78, -s * 0.3);
  ctx.quadraticCurveTo(-s * 0.7, s * 0.08, -s * 0.3, s * 0.14);
  ctx.lineTo(s * 0.52, s * 0.14);
  ctx.quadraticCurveTo(s * 0.88, s * 0.02, s * 0.98, -s * 0.42);
  ctx.quadraticCurveTo(s * 0.6, -s * 0.24, 0, -s * 0.22);
  ctx.quadraticCurveTo(-s * 0.55, -s * 0.24, -s * 0.78, -s * 0.3);
  ctx.closePath();
  const hg = ctx.createLinearGradient(0, -s * 0.42, 0, s * 0.16);
  hg.addColorStop(0, rgba([150, 100, 62]));
  hg.addColorStop(0.6, rgba([118, 76, 48]));
  hg.addColorStop(1, rgba([84, 54, 38]));
  ctx.fillStyle = hg;
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = 'rgba(64,40,26,0.55)';
  ctx.lineWidth = Math.max(1.2, s * 0.018);
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(-s * 0.85, -s * 0.18 + i * s * 0.1);
    ctx.quadraticCurveTo(0, -s * 0.1 + i * s * 0.1, s * 1.0, -s * 0.3 + i * s * 0.11);
    ctx.stroke();
  }
  for (let i = 0; i < 26; i++) {
    brush(ctx, rng.range(-s * 0.7, s * 0.8), rng.range(-s * 0.24, s * 0.12),
      s * rng.range(0.16, 0.4), s * 0.035, rng.range(-0.08, 0.08),
      shade([138, 92, 58], rng.range(-0.16, 0.2)), rng.range(0.3, 0.6));
  }
  ctx.restore();
  // Gunwale rim, painted teal with gold trim.
  ctx.strokeStyle = rgba([38, 116, 122]);
  ctx.lineWidth = Math.max(2.4, s * 0.045);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-s * 0.78, -s * 0.3);
  ctx.quadraticCurveTo(0, -s * 0.16, s * 0.98, -s * 0.42);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,206,110,0.85)';
  ctx.lineWidth = Math.max(1.2, s * 0.016);
  ctx.beginPath();
  ctx.moveTo(-s * 0.76, -s * 0.26);
  ctx.quadraticCurveTo(0, -s * 0.12, s * 0.94, -s * 0.37);
  ctx.stroke();
  // Cargo: barrels, crates, coiled rope.
  for (const [cx2, cy2] of [[-s * 0.42, -s * 0.34], [-s * 0.2, -s * 0.36]]) {
    ctx.fillStyle = rgba([140, 96, 60]);
    ctx.beginPath();
    ctx.ellipse(cx2, cy2, s * 0.1, s * 0.13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(70,46,30,0.8)';
    ctx.lineWidth = Math.max(1.2, s * 0.018);
    ctx.beginPath();
    ctx.ellipse(cx2, cy2 - s * 0.05, s * 0.1, s * 0.04, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = rgba([164, 120, 78]);
  ctx.fillRect(s * 0.34, -s * 0.44, s * 0.2, s * 0.2);
  ctx.strokeStyle = 'rgba(90,60,38,0.8)';
  ctx.lineWidth = Math.max(1.2, s * 0.016);
  ctx.strokeRect(s * 0.34, -s * 0.44, s * 0.2, s * 0.2);
  ctx.beginPath();
  ctx.moveTo(s * 0.34, -s * 0.44);
  ctx.lineTo(s * 0.54, -s * 0.24);
  ctx.moveTo(s * 0.54, -s * 0.44);
  ctx.lineTo(s * 0.34, -s * 0.24);
  ctx.stroke();
  // Mast, boom and the great cream sail bellied by wind.
  const mastX = s * 0.08;
  const mastTop = -s * 2.05;
  ctx.strokeStyle = rgba([96, 64, 42]);
  ctx.lineWidth = Math.max(2.6, s * 0.04);
  ctx.beginPath();
  ctx.moveTo(mastX, -s * 0.2);
  ctx.lineTo(mastX, mastTop);
  ctx.stroke();
  ctx.lineWidth = Math.max(2, s * 0.03);
  ctx.beginPath();
  ctx.moveTo(mastX, -s * 0.34);
  ctx.lineTo(mastX - s * 0.92, -s * 0.52);
  ctx.stroke();
  const sail = () => {
    ctx.beginPath();
    ctx.moveTo(mastX + s * 0.03, mastTop + s * 0.08);
    ctx.quadraticCurveTo(mastX - s * 0.72, -s * 1.42, mastX - s * 0.9, -s * 0.52);
    ctx.quadraticCurveTo(mastX - s * 0.4, -s * 0.38, mastX + s * 0.03, -s * 0.36);
    ctx.closePath();
  };
  sail();
  const sg = ctx.createLinearGradient(mastX - s * 0.9, 0, mastX + s * 0.1, 0);
  sg.addColorStop(0, rgba([246, 224, 188]));
  sg.addColorStop(0.6, rgba([253, 242, 216]));
  sg.addColorStop(1, rgba([238, 210, 168]));
  ctx.fillStyle = sg;
  ctx.fill();
  ctx.save();
  sail();
  ctx.clip();
  for (let i = 0; i < 40; i++) {
    brush(ctx, mastX + rng.range(-s * 0.85, 0), rng.range(mastTop, -s * 0.4),
      s * rng.range(0.2, 0.5), s * 0.05, rng.range(-0.7, -0.2),
      shade([250, 234, 198], rng.range(-0.1, 0.06)), rng.range(0.25, 0.55));
  }
  // Sun emblem painted on the sail.
  const ex = mastX - s * 0.38;
  const ey = -s * 1.18;
  ctx.strokeStyle = 'rgba(214,120,52,0.9)';
  ctx.lineWidth = Math.max(2, s * 0.03);
  ctx.beginPath();
  ctx.arc(ex, ey, s * 0.17, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(ex + Math.cos(a) * s * 0.21, ey + Math.sin(a) * s * 0.21);
    ctx.lineTo(ex + Math.cos(a) * s * 0.3, ey + Math.sin(a) * s * 0.3);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(240,170,70,0.9)';
  ctx.beginPath();
  ctx.arc(ex, ey, s * 0.09, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Rigging and pennant.
  ctx.strokeStyle = 'rgba(70,54,44,0.75)';
  ctx.lineWidth = Math.max(1.1, s * 0.014);
  ctx.beginPath();
  ctx.moveTo(mastX, mastTop);
  ctx.lineTo(s * 0.94, -s * 0.4);
  ctx.moveTo(mastX, mastTop);
  ctx.lineTo(-s * 0.74, -s * 0.3);
  ctx.stroke();
  ctx.fillStyle = rgba([196, 64, 52]);
  ctx.beginPath();
  ctx.moveTo(mastX, mastTop);
  ctx.quadraticCurveTo(mastX - s * 0.3, mastTop + s * 0.05, mastX - s * 0.44, mastTop + s * 0.16);
  ctx.quadraticCurveTo(mastX - s * 0.2, mastTop + s * 0.14, mastX, mastTop + s * 0.2);
  ctx.closePath();
  ctx.fill();
  // Stern lantern.
  const lx = -s * 0.8;
  const ly = -s * 0.52;
  ctx.strokeStyle = rgba([96, 64, 42]);
  ctx.lineWidth = Math.max(1.8, s * 0.026);
  ctx.beginPath();
  ctx.moveTo(-s * 0.74, -s * 0.3);
  ctx.lineTo(lx, ly);
  ctx.stroke();
  const lg = ctx.createRadialGradient(lx, ly + s * 0.06, 0, lx, ly + s * 0.06, s * 0.3);
  lg.addColorStop(0, 'rgba(255,224,150,0.9)');
  lg.addColorStop(1, 'rgba(255,224,150,0)');
  ctx.fillStyle = lg;
  ctx.fillRect(lx - s * 0.3, ly - s * 0.24, s * 0.6, s * 0.6);
  ctx.fillStyle = rgba([255, 216, 124]);
  ctx.fillRect(lx - s * 0.045, ly, s * 0.09, s * 0.13);
  ctx.strokeStyle = rgba([70, 52, 40]);
  ctx.lineWidth = Math.max(1.2, s * 0.016);
  ctx.strokeRect(lx - s * 0.045, ly, s * 0.09, s * 0.13);
  ctx.restore();
}

// -------------------------------------------------------------------- HUD

export function roundPanel(ctx, x, y, w, h, r = 12, alpha = 0.7) {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = `rgba(14,38,46,${alpha})`;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,206,110,0.55)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();
}

export function text(ctx, str, x, y, opt = {}) {
  ctx.save();
  ctx.font = `${opt.weight ?? 700} ${opt.size ?? 20}px ${opt.font ?? 'Georgia, "Times New Roman", serif'}`;
  ctx.textAlign = opt.align ?? 'left';
  ctx.textBaseline = opt.baseline ?? 'middle';
  if (opt.shadow !== false) {
    ctx.shadowColor = 'rgba(8,28,36,0.75)';
    ctx.shadowBlur = opt.shadowBlur ?? 5;
    ctx.shadowOffsetY = 2;
  }
  ctx.fillStyle = opt.color ?? '#fff6e0';
  ctx.fillText(str, x, y);
  ctx.restore();
}

export function textWidth(ctx, str, size = 20, weight = 700) {
  ctx.save();
  ctx.font = `${weight} ${size}px Georgia, "Times New Roman", serif`;
  const w = ctx.measureText(str).width;
  ctx.restore();
  return w;
}

// A landmark name tag: dark pill, gold diamond marker, optional sublabel.
export function label(ctx, x, y, name, sub = '', opt = {}) {
  const size = opt.size ?? 19;
  const wName = textWidth(ctx, name, size);
  const wSub = sub ? textWidth(ctx, sub, 13, 400) : 0;
  const w = Math.max(wName, wSub) + 30;
  const h = sub ? 40 : 28;
  const align = opt.align ?? 'center';
  let px = x - w / 2;
  if (align === 'left') px = x;
  if (align === 'right') px = x - w;
  roundPanel(ctx, px, y - h / 2, w, h, 10, opt.alpha ?? 0.44);
  // Diamond marker.
  ctx.save();
  ctx.translate(px + 15, y - (sub ? 8 : 0));
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = '#ffc456';
  ctx.fillRect(-4.5, -4.5, 9, 9);
  ctx.restore();
  text(ctx, name, px + 28, y - (sub ? 9 : 0), { size, align: 'left', color: '#fff6e0' });
  if (sub) text(ctx, sub, px + 28, y + 13, { size: 13, weight: 400, align: 'left', color: '#ffd98f' });
  if (opt.stem) {
    ctx.strokeStyle = 'rgba(255,220,150,0.8)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(x, y + h / 2);
    ctx.lineTo(x, y + h / 2 + opt.stem);
    ctx.stroke();
    ctx.fillStyle = '#ffc456';
    ctx.beginPath();
    ctx.arc(x, y + h / 2 + opt.stem, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

// Slim quest tracker, top-right: task, distance, beacon pips.
export function questHud(ctx, x, y, title, line, lit, total = 5) {
  const w = 308;
  const h = 92;
  roundPanel(ctx, x, y, w, h, 14, 0.42);
  text(ctx, 'QUEST', x + 18, y + 20, { size: 12, color: '#ffc456' });
  text(ctx, title, x + 18, y + 43, { size: 21, color: '#fff6e0' });
  text(ctx, line, x + 18, y + 68, { size: 15, weight: 400, color: '#cfe8e2' });
  for (let i = 0; i < total; i++) {
    const px = x + w - 26 - (total - 1 - i) * 24;
    const py = y + 22;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(Math.PI / 4);
    if (i < lit) {
      ctx.fillStyle = '#ffc456';
      ctx.shadowColor = 'rgba(255,196,86,0.9)';
      ctx.shadowBlur = 9;
      ctx.fillRect(-6, -6, 12, 12);
    } else {
      ctx.strokeStyle = 'rgba(255,220,160,0.75)';
      ctx.lineWidth = 1.8;
      ctx.strokeRect(-6, -6, 12, 12);
    }
    ctx.restore();
  }
}

// Round minimap: painted terrain blobs, gold route, player arrow, ring.
export function minimap(ctx, rng, cx, cy, r, opt = {}) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();
  const g = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
  g.addColorStop(0, '#9fd8c8');
  g.addColorStop(0.5, '#b9dc9a');
  g.addColorStop(1, '#e8d492');
  ctx.fillStyle = g;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  // Sea corner and lake.
  blobPath(ctx, cx + r * 0.78, cy + r * 0.62, r * 0.62, r * 0.5, rng, 0.2);
  ctx.fillStyle = 'rgba(64,178,190,0.9)';
  ctx.fill();
  blobPath(ctx, cx + r * 0.3, cy - r * 0.08, r * 0.34, r * 0.22, rng, 0.18);
  ctx.fillStyle = 'rgba(92,198,204,0.95)';
  ctx.fill();
  // Mountain ticks and forest dabs.
  for (let i = 0; i < 26; i++) {
    const px = cx + rng.range(-r * 0.9, r * 0.35);
    const py = cy + rng.range(-r * 0.92, -r * 0.3);
    ctx.beginPath();
    ctx.moveTo(px - 5, py + 4);
    ctx.lineTo(px, py - 6);
    ctx.lineTo(px + 5, py + 4);
    ctx.closePath();
    ctx.fillStyle = 'rgba(250,252,255,0.78)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(90,120,140,0.7)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }
  for (let i = 0; i < 60; i++) {
    brush(ctx, cx + rng.range(-r, r * 0.5), cy + rng.range(-r * 0.2, r),
      rng.range(7, 15), rng.range(4, 8), rng.range(0, 3),
      rng.pick([[62, 138, 78], [92, 164, 88], [140, 190, 96]]), rng.range(0.5, 0.9));
  }
  // Gold route to the objective.
  const route = opt.route ?? [[-0.55, 0.62], [-0.2, 0.3], [0.18, 0.34], [0.42, 0.02], [0.66, -0.34]];
  ctx.strokeStyle = 'rgba(255,196,86,0.95)';
  ctx.lineWidth = 3.4;
  ctx.lineCap = 'round';
  ctx.setLineDash([7, 6]);
  ctx.beginPath();
  route.forEach(([rx, ry], i) => {
    const px = cx + rx * r;
    const py = cy + ry * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.stroke();
  ctx.setLineDash([]);
  // Objective diamond and player arrow.
  const [ox, oy] = route[route.length - 1];
  ctx.save();
  ctx.translate(cx + ox * r, cy + oy * r);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = '#ffdf8a';
  ctx.shadowColor = 'rgba(255,196,86,1)';
  ctx.shadowBlur = 10;
  ctx.fillRect(-6, -6, 12, 12);
  ctx.restore();
  const [px0, py0] = opt.player ?? route[0];
  ctx.save();
  ctx.translate(cx + px0 * r, cy + py0 * r);
  ctx.rotate(opt.heading ?? -0.7);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = 'rgba(14,38,46,0.9)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, -11);
  ctx.lineTo(7, 8);
  ctx.lineTo(0, 4);
  ctx.lineTo(-7, 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  ctx.restore();
  // Rings and cardinal.
  ctx.strokeStyle = 'rgba(255,206,110,0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(14,38,46,0.65)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(cx, cy, r + 3.5, 0, Math.PI * 2);
  ctx.stroke();
  text(ctx, 'N', cx, cy - r - 13, { size: 15, align: 'center', color: '#ffe9b8' });
}

// Slim control bar along the bottom edge.
export function bottomBar(ctx, left, right) {
  ctx.save();
  const g = ctx.createLinearGradient(0, H - 44, 0, H);
  g.addColorStop(0, 'rgba(10,32,40,0)');
  g.addColorStop(0.45, 'rgba(10,32,40,0.44)');
  g.addColorStop(1, 'rgba(10,32,40,0.42)');
  ctx.fillStyle = g;
  ctx.fillRect(0, H - 44, W, 44);
  ctx.restore();
  text(ctx, left, 22, H - 19, { size: 15, weight: 400, color: '#e8f2e4' });
  text(ctx, right, W - 22, H - 19, { size: 15, weight: 400, align: 'right', color: '#ffd98f' });
}

// Small high-contrast title on a slim dark banner (never pale gold on sky).
export function titleBlock(ctx, x, y, title, sub) {
  const w = Math.max(textWidth(ctx, title, 40), textWidth(ctx, sub, 16, 400)) + 44;
  roundPanel(ctx, x, y, w, 86, 14, 0.34);
  text(ctx, title, x + 22, y + 31, { size: 40, color: '#ffffff' });
  text(ctx, sub, x + 23, y + 64, { size: 16, weight: 400, color: '#ffd98f' });
  // Gold rule under the title word.
  ctx.fillStyle = 'rgba(255,196,86,0.9)';
  ctx.fillRect(x + 23, y + 48, Math.min(w - 46, textWidth(ctx, title, 40)), 2.6);
}

// Glowing route trail: dashed gold ribbon with pulsing chevrons (static in
// screenshots, phase-driven in play).
export function routeTrail(ctx, points, opt = {}) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(255,180,70,0.35)';
  ctx.lineWidth = opt.glowWidth ?? 15;
  ctx.beginPath();
  points.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,222,140,0.95)';
  ctx.lineWidth = opt.width ?? 4.6;
  ctx.setLineDash([14, 11]);
  ctx.lineDashOffset = -(opt.phase ?? 0);
  ctx.beginPath();
  points.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

// Fireflies / drifting light motes.
export function motes(ctx, rng, count, box) {
  for (let i = 0; i < count; i++) {
    const x = box.x + rng.next() * box.w;
    const y = box.y + rng.next() * box.h;
    const r = rng.range(1.4, 3.6);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r * 4);
    g.addColorStop(0, 'rgba(255,240,190,0.95)');
    g.addColorStop(1, 'rgba(255,240,190,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r * 4, y - r * 4, r * 8, r * 8);
  }
}

// Foreground framing: dark cliff shoulders and pine silhouettes at the
// frame edges for cinematic depth (kept small so the sheet stays bright).
export function foregroundFrame(ctx, rng, opt = {}) {
  const rock = opt.rock ?? [112, 170, 150];
  const rockLit = shade(rock, 0.22);
  const shoulder = (side) => {
    const baseX = side < 0 ? -30 : W + 30;
    const topX = side < 0 ? (opt.leftReach ?? 300) : W - (opt.rightReach ?? 240);
    const topY = opt.shoulderY ?? 612;
    ctx.beginPath();
    ctx.moveTo(baseX, H + 10);
    ctx.lineTo(baseX, topY + 66);
    ctx.quadraticCurveTo(baseX + side * -120, topY + 6, topX, topY + 34);
    ctx.quadraticCurveTo(topX + side * 90, topY + 88, topX + side * 130, H + 10);
    ctx.closePath();
    const g = ctx.createLinearGradient(0, topY, 0, H);
    g.addColorStop(0, rgba(rockLit));
    g.addColorStop(1, rgba(shade(rock, -0.3)));
    ctx.fillStyle = g;
    ctx.fill();
    ctx.save();
    ctx.clip();
    strokeField(ctx, rng, { x: Math.min(baseX, topX) - 60, y: topY, w: 460, h: H - topY }, 420,
      (x, y, r) => shade(rock, r.range(-0.2, 0.3)),
      { lenLo: 16, lenHi: 52, widLo: 5, widHi: 11, angle: 0.7, spread: 0.5, alphaLo: 0.2, alphaHi: 0.5 });
    // Grass tufts and wildflowers on the ledge.
    for (let i = 0; i < 90; i++) {
      const gx = lerp(baseX, topX, rng.next());
      const gy = topY + 26 + rng.range(0, 60);
      brush(ctx, gx, gy, rng.range(12, 30), rng.range(3, 6), rng.range(-1.2, -0.5),
        rng.pick([[96, 168, 88], [140, 196, 96], [220, 196, 104]]), rng.range(0.5, 0.9));
      if (rng.chance(0.3)) {
        ctx.fillStyle = rgba(rng.pick([[255, 214, 110], [255, 160, 150], [255, 250, 240]]), 0.95);
        ctx.beginPath();
        ctx.arc(gx + rng.range(-8, 8), gy - rng.range(2, 9), rng.range(2, 3.6), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,222,150,0.55)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(baseX, topY + 66);
    ctx.quadraticCurveTo(baseX + side * -120, topY + 6, topX, topY + 34);
    ctx.stroke();
  };
  shoulder(-1);
  shoulder(1);
  // Silhouette pines hugging the edges.
  conifer(ctx, rng, 26, H - 6, 250, { dark: [30, 104, 84], mid: [62, 162, 108], lit: [140, 214, 140] });
  conifer(ctx, rng, 96, H - 2, 168, { dark: [36, 114, 90], mid: [54, 150, 102], lit: [156, 224, 146] });
  conifer(ctx, rng, W - 20, H - 2, 290, { dark: [30, 104, 84], mid: [62, 162, 108], lit: [140, 214, 140] });
  conifer(ctx, rng, W - 86, H - 4, 190, { dark: [36, 114, 90], mid: [54, 150, 102], lit: [164, 228, 152] });
}

// Teal-and-orange grade plus a gentle vignette to finish the frame.
export function grade(ctx, opt = {}) {
  ctx.save();
  const warm = ctx.createLinearGradient(0, 0, W, H);
  warm.addColorStop(0, 'rgba(40,140,160,0.05)');
  warm.addColorStop(0.55, 'rgba(255,205,120,0.10)');
  warm.addColorStop(1, 'rgba(255,170,80,0.14)');
  ctx.fillStyle = warm;
  ctx.fillRect(0, 0, W, H);
  // Golden-hour exposure lift: a warm sunlight wash that keeps the sheet
  // bright while the saturated palette underneath keeps its chroma.
  ctx.fillStyle = 'rgba(255,246,216,0.13)';
  ctx.fillRect(0, 0, W, H);
  const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.98);
  v.addColorStop(0, 'rgba(6,24,32,0)');
  v.addColorStop(1, `rgba(6,24,32,${opt.vignette ?? 0.18})`);
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}
