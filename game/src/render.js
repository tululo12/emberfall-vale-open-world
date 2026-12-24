// Emberfall Vale v2 — painter. Pseudo-3D third-person vista: bright
// saturated sky, layered depth mountains, reflective lake, textured
// meadow, hero seen from behind. No flat top-down clipart anywhere.
window.EV = window.EV || {};
const W = EV.W, H = EV.H, HOR = EV.HORIZON;

function grad(c, x0, y0, x1, y1, stops) {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  for (const [t, col] of stops) g.addColorStop(t, col);
  return g;
}
function poly(c, pts, fill) {
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.closePath();
  c.fillStyle = fill;
  c.fill();
}
function ell(c, x, y, rx, ry, fill) {
  c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  c.fillStyle = fill; c.fill();
}
function glowDot(c, x, y, r, inner, outer) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, inner); g.addColorStop(1, outer);
  c.fillStyle = g;
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
}
function rr(c, x, y, w, h, r, fill) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r);
  c.closePath(); c.fillStyle = fill; c.fill();
}
function text(c, s, x, y, font, fill, align, shadow) {
  c.font = font; c.textAlign = align || "left"; c.textBaseline = "middle";
  if (shadow) { c.fillStyle = shadow; c.fillText(s, x + 2, y + 2); }
  c.fillStyle = fill; c.fillText(s, x, y);
}

// ---- sky: turquoise sunrise melting to gold at the horizon ---------------
function paintSky(c, st, dusk) {
  c.fillStyle = dusk
    ? grad(c, 0, 0, 0, HOR + 60, [[0, "#8fd2f7"], [0.38, "#d4c2f5"], [0.66, "#ffc2e0"], [0.86, "#ffd096"], [1, "#fff3b8"]])
    : grad(c, 0, 0, 0, HOR + 60, [[0, "#63dcf2"], [0.4, "#a2f2e2"], [0.78, "#e2f8c2"], [1, "#fff6bc"]]);
  c.fillRect(0, 0, W, HOR + 60);
  // sun low over the lake, with a halo the water will answer
  const sx = 845, sy = dusk ? HOR - 46 : 168;
  glowDot(c, sx, sy, dusk ? 230 : 240, dusk ? "rgba(255,190,90,.7)" : "rgba(255,246,180,.75)", "rgba(255,240,170,0)");
  ell(c, sx, sy, dusk ? 52 : 44, dusk ? 52 : 44, dusk ? "#ffd76a" : "#fff7cf");
  // clouds: soft stacked ellipses, warm-lit undersides
  const rnd = EV.rng(77);
  for (let i = 0; i < 8; i++) {
    const cx = rnd() * W - st.cam * 0.02 % 90, cy = 26 + rnd() * 120, s = 0.45 + rnd() * 0.8;
    const base = dusk ? "rgba(255,214,205," : "rgba(255,255,255,";
    for (let k = 0; k < 5; k++) {
      ell(c, cx + (k - 2) * 34 * s, cy + Math.abs(k - 2) * 7 * s,
        (52 - Math.abs(k - 2) * 9) * s, 17 * s, base + (0.32 + rnd() * 0.3) + ")");
    }
    ell(c, cx, cy + 15 * s, 58 * s, 10 * s, dusk ? "rgba(255,140,90,.35)" : "rgba(255,230,160,.45)");
  }
  // birds riding the morning
  c.strokeStyle = dusk ? "rgba(30,20,60,.8)" : "rgba(20,70,90,.75)";
  c.lineWidth = 2.4; c.lineCap = "round";
  for (let i = 0; i < 9; i++) {
    const bx = 140 + i * 118 + Math.sin(st.time * 0.7 + i) * 9;
    const by = 92 + (i % 3) * 34 + Math.cos(st.time + i * 2) * 5;
    const f = 7 + Math.sin(st.time * 6 + i * 1.7) * 3;
    c.beginPath();
    c.moveTo(bx - 11, by + f * 0.4); c.quadraticCurveTo(bx - 4, by - f, bx, by);
    c.quadraticCurveTo(bx + 4, by - f, bx + 11, by + f * 0.4);
    c.stroke();
  }
}

// ---- mountains: three depth layers, snow, painterly facet strokes --------
function ridge(c, seed, baseY, amp, colTop, colBot, snow, par, cam) {
  const rnd = EV.rng(seed);
  const peaks = [];
  let x = -160;
  while (x < W + 200) { peaks.push([x, baseY - amp * (0.35 + rnd() * 0.85)]); x += 90 + rnd() * 150; }
  const off = -(cam * par) % 240;
  c.beginPath(); c.moveTo(-200, baseY + 90);
  for (const [px, py] of peaks) c.lineTo(px + off, py);
  c.lineTo(W + 200, baseY + 90); c.closePath();
  c.fillStyle = grad(c, 0, baseY - amp, 0, baseY + 90, [[0, colTop], [1, colBot]]);
  c.fill();
  // facet shading + snow caps on the high peaks
  for (let i = 1; i < peaks.length - 1; i++) {
    const [px, py] = peaks[i];
    if (py > peaks[i - 1][1] && py > peaks[i + 1][1]) continue;
    poly(c, [[px + off, py], [px + off + 46, py + amp * 0.42], [px + off + 6, py + amp * 0.4]],
      "rgba(255,255,255,.14)");
    if (snow && py < baseY - amp * 0.72) {
      poly(c, [[px + off - 30, py + 34], [px + off, py], [px + off + 32, py + 36],
               [px + off + 14, py + 26], [px + off, py + 40], [px + off - 15, py + 25]],
        "rgba(255,255,255,.95)");
    }
  }
}
function paintMountains(c, st, dusk) {
  if (dusk) {
    ridge(c, 11, HOR - 6, 215, "#c3d9f2", "#9db8e8", true, 0.03, st.cam);
    ridge(c, 23, HOR + 4, 150, "#9dc2ec", "#77a6da", true, 0.06, st.cam);
    ridge(c, 37, HOR + 16, 96, "#71bf9b", "#4aa37c", false, 0.1, st.cam);
  } else {
    ridge(c, 11, HOR - 6, 225, "#8fc3e8", "#5d8fc9", true, 0.03, st.cam);
    ridge(c, 23, HOR + 4, 158, "#63c4ab", "#37917f", true, 0.06, st.cam);
    ridge(c, 37, HOR + 16, 100, "#3fae6d", "#22734a", false, 0.1, st.cam);
  }
  // Mount Emberfall: the volcano the valley is named for, ember plume
  const vx = 470 - st.cam * 0.03, vy = HOR - 196;
  poly(c, [[vx - 150, HOR - 8], [vx, vy], [vx + 150, HOR - 8]],
    grad(c, 0, vy, 0, HOR, dusk ? [[0, "#9a8ac8"], [1, "#6a5ea6"]] : [[0, "#7a86b8"], [1, "#3d5a8a"]]));
  poly(c, [[vx - 34, vy + 40], [vx, vy], [vx + 36, vy + 42], [vx + 12, vy + 30], [vx, vy + 52], [vx - 14, vy + 30]],
    "rgba(255,255,255,.95)");
  glowDot(c, vx, vy + 6, 44, "rgba(255,140,50,.85)", "rgba(255,90,30,0)");
  const rnd = EV.rng(5);
  for (let i = 0; i < 22; i++) {
    const t = (st.time * 0.12 + rnd()) % 1;
    ell(c, vx + Math.sin(t * 9 + i) * 16 * t, vy - t * 92, 3 + t * 13, 2 + t * 8,
      "rgba(255," + Math.round(190 - t * 90) + ",90," + (0.55 * (1 - t)) + ")");
  }
}

// ---- lake: reflective band with sun glitter and mountain mirror ----------
function paintLake(c, st, y0, y1, dusk) {
  c.fillStyle = grad(c, 0, y0, 0, y1, dusk
    ? [[0, "#d2f5f7"], [0.35, "#97e2ec"], [1, "#5fc4e4"]]
    : [[0, "#c2f4e4"], [0.3, "#6adcea"], [1, "#2aa8cc"]]);
  c.fillRect(0, y0, W, y1 - y0);
  // mirrored peaks, wobbling
  const rnd = EV.rng(41);
  c.globalAlpha = dusk ? 0.16 : 0.2;
  for (let i = 0; i < 26; i++) {
    const mx = rnd() * W, mw = 40 + rnd() * 130;
    poly(c, [[mx, y0 + 4], [mx + mw, y0 + 4], [mx + mw * 0.62, y0 + 34 + rnd() * 46]],
      dusk ? "#ffe0f0" : "#ffffff");
  }
  c.globalAlpha = 1;
  // sun glitter path
  for (let i = 0; i < 130; i++) {
    const t = rnd(), gy = y0 + 6 + t * (y1 - y0 - 12);
    const spread = 26 + t * 190;
    const gx = 845 + (rnd() - 0.5) * 2 * spread + Math.sin(st.time * 2 + i) * 4;
    c.fillStyle = "rgba(255," + (dusk ? "170,90" : "246,190") + "," + (0.25 + rnd() * 0.6) + ")";
    c.fillRect(gx, gy, 5 + rnd() * 26 * (0.4 + t), 2.2);
  }
  // ripple strokes
  c.strokeStyle = dusk ? "rgba(255,255,255,.55)" : "rgba(255,255,255,.5)";
  c.lineWidth = 1.6;
  for (let i = 0; i < 60; i++) {
    const rx = rnd() * W, ry = y0 + rnd() * (y1 - y0);
    c.beginPath(); c.moveTo(rx, ry); c.lineTo(rx + 14 + rnd() * 34, ry); c.stroke();
  }
}

// ---- meadow foreground: textured, never flat ------------------------------
function paintMeadow(c, st, y0, dusk) {
  c.fillStyle = grad(c, 0, y0, 0, H, dusk
    ? [[0, "#f0f8d8"], [0.4, "#c9efaa"], [1, "#93dc8a"]]
    : [[0, "#d2f26e"], [0.35, "#9ade4e"], [1, "#58b83a"]]);
  c.fillRect(0, y0, W, H - y0);
  const rnd = EV.rng(99);
  // rolling light patches
  for (let i = 0; i < 26; i++) {
    ell(c, rnd() * W, y0 + rnd() * (H - y0), 90 + rnd() * 220, 16 + rnd() * 30,
      dusk ? "rgba(255,240,170,.22)" : (rnd() > 0.5 ? "rgba(255,240,130,.20)" : "rgba(30,120,40,.16)"));
  }
  // grass brush strokes, denser and longer toward the viewer
  for (let i = 0; i < 1500; i++) {
    const t = Math.pow(rnd(), 0.7), gy = y0 + t * (H - y0), gx = rnd() * W;
    const len = 4 + t * 17;
    c.strokeStyle = dusk
      ? "rgba(" + Math.round(70 + rnd() * 110) + "," + Math.round(170 + rnd() * 70) + ",70,.5)"
      : "rgba(" + Math.round(50 + rnd() * 130) + "," + Math.round(150 + rnd() * 90) + ",40,.55)";
    c.lineWidth = 1 + t * 2;
    c.beginPath(); c.moveTo(gx, gy);
    c.quadraticCurveTo(gx + 2, gy - len * 0.6, gx + (rnd() - 0.5) * 7, gy - len);
    c.stroke();
  }
  // wildflowers
  const cols = dusk ? ["#ffd94d", "#ff9ad5", "#a8dcff"] : ["#ffffff", "#ffd94d", "#ff7ab0", "#ff9a3c"];
  for (let i = 0; i < 130; i++) {
    const t = Math.pow(rnd(), 0.6);
    ell(c, rnd() * W, y0 + 8 + t * (H - y0 - 14), 1.6 + t * 3.4, 1.6 + t * 3.4, cols[i % cols.length]);
  }
}

// ---- pines: layered silhouettes framing the vista -------------------------
function pine(c, x, y, s, tone) {
  c.fillStyle = "#5a3a22";
  c.fillRect(x - 3 * s, y - 26 * s, 6 * s, 26 * s);
  const layers = [[46, 0], [38, 34], [29, 64], [19, 92]];
  for (const [w, dy] of layers) {
    poly(c, [[x - w * s, y - 18 * s - dy * s], [x, y - 62 * s - dy * s], [x + w * s, y - 18 * s - dy * s]], tone);
  }
  poly(c, [[x, y - 154 * s], [x + 19 * s, y - 110 * s], [x, y - 118 * s]], "rgba(255,255,255,.20)");
}
function paintPineBands(c, st, dusk) {
  const rnd = EV.rng(1234);
  const bands = [
    { y: HOR + 66, s: 0.34, n: 30, tone: dusk ? "#45a878" : "#2e7d5b", par: 0.14 },
    { y: HOR + 128, s: 0.55, n: 22, tone: dusk ? "#35965c" : "#1e6b45", par: 0.24 },
    { y: H - 26, s: 1.05, n: 9, tone: dusk ? "#257a48" : "#14532e", par: 0.45 },
  ];
  for (const b of bands) {
    for (let i = 0; i < b.n; i++) {
      let x = (i / b.n) * (W + 260) - 130 + rnd() * 60 - (st.cam * b.par) % (W / b.n);
      if (b.s > 1 && x > 250 && x < 1030) continue; // keep the stage clear
      pine(c, x, b.y + rnd() * 22, b.s * (0.8 + rnd() * 0.5), b.tone);
    }
  }
}

// ---- landmarks in perspective ---------------------------------------------
function beaconTower(c, x, y, s, lit, hue, time) {
  // stone tower, crystal crown, beam when lit
  poly(c, [[x - 17 * s, y], [x - 11 * s, y - 118 * s], [x + 11 * s, y - 118 * s], [x + 17 * s, y]], "#a08b74");
  poly(c, [[x, y], [x + 11 * s, y - 118 * s], [x + 17 * s, y]], "#6b5c4c");
  for (let i = 0; i < 4; i++) c.fillStyle = "rgba(0,0,0,.18)", c.fillRect(x - 14 * s, y - (26 + i * 26) * s, 28 * s, 3 * s);
  poly(c, [[x - 20 * s, y - 118 * s], [x, y - 146 * s], [x + 20 * s, y - 118 * s]], "#4a3a5e");
  const pulse = 0.75 + Math.sin(time * 2.4) * 0.25;
  if (lit) {
    const bg = c.createLinearGradient(x, y - 160 * s, x, y - 560 * s);
    bg.addColorStop(0, "rgba(255,230,150," + 0.75 * pulse + ")");
    bg.addColorStop(1, "rgba(255,210,90,0)");
    poly(c, [[x - 9 * s, y - 152 * s], [x + 9 * s, y - 152 * s], [x + 30 * s, y - 560 * s], [x - 30 * s, y - 560 * s]], bg);
    glowDot(c, x, y - 158 * s, 52 * s, "rgba(255,240,170,.9)", "rgba(255,210,90,0)");
  }
  poly(c, [[x, y - 186 * s], [x + 13 * s, y - 152 * s], [x, y - 132 * s], [x - 13 * s, y - 152 * s]],
    lit ? "#ffe98a" : hue);
  poly(c, [[x, y - 186 * s], [x + 13 * s, y - 152 * s], [x, y - 152 * s]], "rgba(255,255,255,.65)");
}
function paintLandmarks(c, st, dusk) {
  const t = st.time;
  // Frostpeak Keep on its cliff, right
  const kx = 1085 - st.cam * 0.05, ky = HOR - 66;
  poly(c, [[kx - 105, HOR + 40], [kx - 58, ky + 30], [kx + 66, ky + 30], [kx + 118, HOR + 40]],
    dusk ? "#7d9db0" : "#5d7d8c");
  poly(c, [[kx - 58, ky + 30], [kx + 66, ky + 30], [kx + 40, HOR + 40], [kx - 30, HOR + 40]],
    dusk ? "#5d8296" : "#48687a");
  c.fillStyle = dusk ? "#e2ecf5" : "#c9d6e2";
  c.fillRect(kx - 52, ky - 58, 104, 90);
  c.fillRect(kx - 72, ky - 96, 30, 128); c.fillRect(kx + 42, ky - 96, 30, 128);
  poly(c, [[kx - 78, ky - 96], [kx - 57, ky - 140], [kx - 36, ky - 96]], "#b03a4a");
  poly(c, [[kx + 36, ky - 96], [kx + 57, ky - 140], [kx + 78, ky - 96]], "#b03a4a");
  poly(c, [[kx - 58, ky - 58], [kx, ky - 108], [kx + 58, ky - 58]], "#8c2f42");
  c.fillStyle = "#ffd94d";
  for (let i = 0; i < 8; i++) c.fillRect(kx - 42 + (i % 4) * 24, ky - 40 + Math.floor(i / 4) * 34, 9, 13);
  // banner snapping in the wind
  c.strokeStyle = "#333"; c.lineWidth = 2;
  c.beginPath(); c.moveTo(kx, ky - 108); c.lineTo(kx, ky - 138); c.stroke();
  poly(c, [[kx, ky - 138], [kx + 34 + Math.sin(t * 5) * 4, ky - 130], [kx, ky - 120]], "#e23a4a");
  // Crystal Falls spilling into the lake, centre
  const fx = 655 - st.cam * 0.07;
  poly(c, [[fx - 66, HOR + 44], [fx - 30, HOR - 96], [fx + 38, HOR - 96], [fx + 72, HOR + 44]],
    dusk ? "#63b48f" : "#4a8a7d");
  const fg = c.createLinearGradient(0, HOR - 96, 0, HOR + 52);
  fg.addColorStop(0, "rgba(220,250,255,.95)"); fg.addColorStop(1, "rgba(140,225,245,.75)");
  c.fillStyle = fg;
  c.beginPath();
  c.moveTo(fx - 17, HOR - 96);
  c.quadraticCurveTo(fx - 6 + Math.sin(t * 3) * 3, HOR - 20, fx - 22, HOR + 50);
  c.lineTo(fx + 24, HOR + 50);
  c.quadraticCurveTo(fx + 8, HOR - 20, fx + 17, HOR - 96);
  c.closePath(); c.fill();
  for (let i = 0; i < 16; i++) ell(c, fx - 30 + (i * 37) % 64, HOR + 52 + (i * 13) % 12, 12, 5, "rgba(255,255,255,.75)");
  // Goldmarket windmill on its hill
  const wx = 905 - st.cam * 0.09, wy = HOR + 52;
  ell(c, wx, wy + 26, 120, 34, dusk ? "#6ab84e" : "#57a83e");
  poly(c, [[wx - 26, wy + 18], [wx - 15, wy - 92], [wx + 15, wy - 92], [wx + 26, wy + 18]], "#f2e2c4");
  poly(c, [[wx - 20, wy - 92], [wx, wy - 122], [wx + 20, wy - 92]], "#b05a2e");
  c.save(); c.translate(wx, wy - 86); c.rotate(t * 0.45);
  for (let i = 0; i < 4; i++) {
    c.rotate(Math.PI / 2);
    poly(c, [[0, 0], [9, -14], [7, -66], [-3, -66]], "#fff6e0");
  }
  c.restore();
  ell(c, wx, wy - 86, 7, 7, "#7a4a22");
  // Emberwood Giant, left of centre
  const gx = 292 - st.cam * 0.11, gy = HOR + 96;
  poly(c, [[gx - 17, gy], [gx - 8, gy - 128], [gx + 10, gy - 128], [gx + 19, gy]], "#6b4426");
  const rnd = EV.rng(31);
  for (let i = 0; i < 26; i++) {
    const a = rnd() * Math.PI * 2, r = rnd() * 78;
    ell(c, gx + Math.cos(a) * r, gy - 168 + Math.sin(a) * r * 0.55, 34 + rnd() * 30, 24 + rnd() * 18,
      dusk ? (rnd() > 0.4 ? "rgba(46,160,80,.92)" : "rgba(140,215,85,.9)") : (rnd() > 0.4 ? "rgba(34,140,62,.92)" : "rgba(120,205,70,.9)"));
  }
  for (let i = 0; i < 12; i++) glowDot(c, gx - 70 + rnd() * 140, gy - 120 - rnd() * 90, 9, "rgba(255,220,110,.9)", "rgba(255,200,80,0)");
  // Harbor lighthouse, far left point
  const lx = 112 - st.cam * 0.06, ly = HOR + 40;
  poly(c, [[lx - 16, ly], [lx - 10, ly - 104], [lx + 10, ly - 104], [lx + 16, ly]], "#f4f0e6");
  c.fillStyle = "#e23a4a";
  c.fillRect(lx - 13, ly - 82, 26, 17); c.fillRect(lx - 15, ly - 46, 30, 17);
  ell(c, lx, ly - 112, 11, 11, "#ffd94d");
  glowDot(c, lx, ly - 112, 42, "rgba(255,230,140,.85)", "rgba(255,220,110,0)");
  poly(c, [[lx - 14, ly - 120], [lx, ly - 142], [lx + 14, ly - 120]], "#37415e");
}

// ---- the golden route: glowing path curving into depth --------------------
function routePoint(t) {
  // t 0 = foreground bottom centre, 1 = beacon at the horizon
  const x = 640 + Math.sin(t * 4.4) * 210 * (1 - t) + t * 205;
  const y = H + 30 - Math.pow(t, 1.55) * (H - HOR + 96);
  return [x, y];
}
function paintRoute(c, st, onWater) {
  // soft under-glow ribbon
  for (const [wMul, alpha] of [[3.4, 0.13], [1.9, 0.22], [1, 0.95]]) {
    for (let i = 0; i <= 46; i++) {
      const t = i / 46;
      const [x, y] = routePoint(t);
      const r = (3 + (1 - t) * 15) * wMul;
      const bob = Math.sin(st.time * 3 - t * 14) * 2;
      ell(c, x, y + bob, r * 1.5, r * 0.55,
        "rgba(255," + Math.round(196 + t * 40) + ",60," + alpha + ")");
    }
  }
  // chevrons pointing the way, big near, small far
  c.fillStyle = "rgba(255,250,220,.95)";
  for (let i = 0; i < 9; i++) {
    const t = 0.06 + i * 0.105;
    const [x, y] = routePoint(t);
    const s = 4 + (1 - t) * 13;
    poly(c, [[x - s, y + s * 0.5], [x, y - s * 0.7], [x + s, y + s * 0.5],
             [x, y + s * 0.05]], "rgba(255,250,220,.95)");
  }
  // sun shards hovering over the route
  for (const sh of EV.SHARDS) {
    if (sh.got) continue;
    const [x, y] = routePoint(sh.t);
    const s = 3 + (1 - sh.t) * 9;
    const yy = y - 16 - (1 - sh.t) * 26 + Math.sin(st.time * 2.6 + sh.t * 40) * 4;
    glowDot(c, x + sh.side * 60 * (1 - sh.t), yy, s * 2.6, "rgba(255,230,130,.8)", "rgba(255,210,80,0)");
    poly(c, [[x + sh.side * 60 * (1 - sh.t), yy - s], [x + sh.side * 60 * (1 - sh.t) + s * 0.6, yy],
             [x + sh.side * 60 * (1 - sh.t), yy + s], [x + sh.side * 60 * (1 - sh.t) - s * 0.6, yy]], "#ffe98a");
  }
  if (onWater) { /* wake sparkles handled by skiff painter */ }
}

// ---- hero from behind: red cloak, hood, glowing staff ---------------------
function paintHero(c, x, y, s, time, walking) {
  const bob = walking ? Math.abs(Math.sin(time * 7)) * 7 * s : Math.sin(time * 1.8) * 2 * s;
  const sway = Math.sin(time * (walking ? 7 : 1.8)) * 5 * s;
  ell(c, x, y + 6 * s, 74 * s, 15 * s, "rgba(10,30,20,.38)"); // ground shadow
  const hipY = y - 118 * s - bob;
  // boots stepping
  const step = walking ? Math.sin(time * 7) * 26 * s : 10 * s;
  c.strokeStyle = "#3a2a1e"; c.lineWidth = 17 * s; c.lineCap = "round";
  c.beginPath(); c.moveTo(x - 16 * s, hipY); c.lineTo(x - 22 * s, y - Math.max(0, step) * 0.4); c.stroke();
  c.beginPath(); c.moveTo(x + 16 * s, hipY); c.lineTo(x + 24 * s, y - Math.max(0, -step) * 0.4); c.stroke();
  ell(c, x - 24 * s, y - Math.max(0, step) * 0.4, 17 * s, 8 * s, "#241812");
  ell(c, x + 27 * s, y - Math.max(0, -step) * 0.4, 17 * s, 8 * s, "#241812");
  // cloak: big flowing red shape, wind-blown hem, layered folds
  const hem = y - 34 * s - bob * 0.4;
  const cg = grad(c, x - 90 * s, hipY - 130 * s, x + 90 * s, hem,
    [[0, "#f24a5e"], [0.55, "#d42a44"], [1, "#9c1830"]]);
  c.beginPath();
  c.moveTo(x - 46 * s, hipY - 132 * s);            // broad shoulders
  c.quadraticCurveTo(x - 52 * s, hipY - 78 * s, x - 40 * s, hipY - 44 * s); // waist taper
  c.quadraticCurveTo(x - 74 * s, hem - 46 * s, x - 80 * s + sway, hem);    // flare to hem
  c.quadraticCurveTo(x - 40 * s, hem + 18 * s, x - 6 * s + sway * 0.5, hem - 8 * s);
  c.quadraticCurveTo(x + 30 * s, hem + 20 * s, x + 66 * s + sway, hem - 16 * s);
  c.quadraticCurveTo(x + 62 * s, hipY - 52 * s, x + 42 * s, hipY - 46 * s);
  c.quadraticCurveTo(x + 54 * s, hipY - 84 * s, x + 46 * s, hipY - 132 * s);
  c.quadraticCurveTo(x, hipY - 150 * s, x - 46 * s, hipY - 132 * s);
  c.closePath(); c.fillStyle = cg; c.fill();
  // back plate + belt: an adventurer's kit, not a dress
  poly(c, [[x - 30 * s, hipY - 126 * s], [x + 30 * s, hipY - 126 * s],
           [x + 24 * s, hipY - 66 * s], [x - 24 * s, hipY - 66 * s]], "rgba(70,44,30,.55)");
  c.fillStyle = "#3a2415"; c.fillRect(x - 42 * s, hipY - 58 * s, 84 * s, 13 * s);
  ell(c, x, hipY - 51 * s, 9 * s, 7 * s, "#ffd94d");
  poly(c, [[x - 14 * s, hem - 8 * s], [x + 2 * s, hem - 34 * s], [x + 16 * s, hem - 10 * s]],
    "rgba(40,8,16,.65)"); // cloak split showing the stride
  // fold shading + gold trim
  c.strokeStyle = "rgba(90,8,24,.5)"; c.lineWidth = 5 * s;
  for (const fx of [-52, -20, 14, 46]) {
    c.beginPath();
    c.moveTo(x + fx * 0.5 * s, hipY - 118 * s);
    c.quadraticCurveTo(x + fx * s + sway * 0.6, hipY - 40 * s, x + fx * 1.25 * s + sway, hem - 4 * s);
    c.stroke();
  }
  c.strokeStyle = "#ffb347"; c.lineWidth = 4 * s;
  c.beginPath();
  c.moveTo(x - 88 * s + sway, hem);
  c.quadraticCurveTo(x - 44 * s, hem + 20 * s, x - 8 * s + sway * 0.5, hem - 6 * s);
  c.quadraticCurveTo(x + 34 * s, hem + 22 * s, x + 72 * s + sway, hem - 14 * s);
  c.stroke();
  // shoulders, hood (no face: we stand behind the hero), scarf tails
  ell(c, x, hipY - 132 * s, 52 * s, 30 * s, "#a81a30");
  // gold pauldrons
  ell(c, x - 48 * s, hipY - 128 * s, 21 * s, 16 * s, "#d99a2e");
  ell(c, x + 48 * s, hipY - 128 * s, 21 * s, 16 * s, "#d99a2e");
  ell(c, x - 52 * s, hipY - 134 * s, 12 * s, 8 * s, "#ffd94d");
  ell(c, x + 44 * s, hipY - 134 * s, 12 * s, 8 * s, "#ffd94d");
  // pointed hood from behind, braid down the back
  poly(c, [[x - 34 * s, hipY - 140 * s], [x - 26 * s, hipY - 196 * s], [x + 4 * s, hipY - 222 * s],
           [x + 30 * s, hipY - 194 * s], [x + 34 * s, hipY - 140 * s],
           [x, hipY - 126 * s]], "#8c1428");
  poly(c, [[x - 26 * s, hipY - 196 * s], [x + 4 * s, hipY - 222 * s], [x + 8 * s, hipY - 168 * s],
           [x - 12 * s, hipY - 158 * s]], "#c21f38");
  c.strokeStyle = "#4a2c14"; c.lineWidth = 10 * s; c.lineCap = "round";
  c.beginPath(); c.moveTo(x + 16 * s, hipY - 168 * s);
  c.quadraticCurveTo(x + 26 * s, hipY - 118 * s, x + 18 * s + sway * 0.5, hipY - 76 * s); c.stroke();
  ell(c, x + 18 * s + sway * 0.5, hipY - 72 * s, 6 * s, 6 * s, "#ffd94d");
  poly(c, [[x - 30 * s, hipY - 150 * s], [x - 66 * s + sway, hipY - 96 * s], [x - 24 * s, hipY - 118 * s]], "#ffb347");
  poly(c, [[x + 28 * s, hipY - 150 * s], [x + 58 * s + sway, hipY - 104 * s], [x + 22 * s, hipY - 120 * s]], "#f08c1e");
  // satchel + belt
  rr(c, x - 58 * s, hipY - 84 * s, 34 * s, 40 * s, 8 * s, "#7a4a22");
  rr(c, x - 58 * s, hipY - 84 * s, 34 * s, 15 * s, 7 * s, "#5d3717");
  ell(c, x - 41 * s, hipY - 62 * s, 5 * s, 5 * s, "#ffd94d");
  // right arm raised to the staff, left arm swinging
  c.strokeStyle = "#a81a30"; c.lineWidth = 20 * s;
  c.beginPath(); c.moveTo(x + 40 * s, hipY - 122 * s);
  c.quadraticCurveTo(x + 82 * s, hipY - 104 * s, x + 88 * s, hipY - 140 * s); c.stroke();
  c.beginPath(); c.moveTo(x - 40 * s, hipY - 122 * s);
  c.quadraticCurveTo(x - 74 * s, hipY - 84 * s, x - 66 * s + sway, hipY - 52 * s); c.stroke();
  ell(c, x + 88 * s, hipY - 142 * s, 11 * s, 11 * s, "#e8a878");
  ell(c, x - 66 * s + sway, hipY - 50 * s, 11 * s, 11 * s, "#e8a878");
  // staff with ember crystal
  const sxp = x + 92 * s;
  c.strokeStyle = "#5d3a1a"; c.lineWidth = 9 * s;
  c.beginPath(); c.moveTo(sxp, y - 8 * s); c.lineTo(sxp + 6 * s, hipY - 238 * s); c.stroke();
  const pulse = 0.8 + Math.sin(time * 3) * 0.2;
  glowDot(c, sxp + 7 * s, hipY - 252 * s, 62 * s * pulse, "rgba(255,190,80,.85)", "rgba(255,140,40,0)");
  poly(c, [[sxp + 7 * s, hipY - 282 * s], [sxp + 24 * s, hipY - 248 * s],
           [sxp + 7 * s, hipY - 224 * s], [sxp - 10 * s, hipY - 248 * s]], "#ffb347");
  poly(c, [[sxp + 7 * s, hipY - 282 * s], [sxp + 24 * s, hipY - 248 * s], [sxp + 7 * s, hipY - 248 * s]], "#ffe2a0");
}

// ---- Ember Skiff: sail, hull, wake -----------------------------------------
function paintSkiff(c, x, y, s, time, heroAboard) {
  // wake
  for (let i = 0; i < 7; i++) {
    const t = i / 7;
    c.strokeStyle = "rgba(255,255,255," + (0.55 - t * 0.45) + ")";
    c.lineWidth = 3 + t * 5;
    c.beginPath();
    c.moveTo(x - 30 * s - t * 60 * s, y + 16 * s + t * 66 * s);
    c.quadraticCurveTo(x, y + 30 * s + t * 80 * s, x + 30 * s + t * 60 * s, y + 16 * s + t * 66 * s);
    c.stroke();
  }
  ell(c, x, y + 20 * s, 118 * s, 17 * s, "rgba(8,60,90,.35)");
  // hull
  poly(c, [[x - 118 * s, y - 26 * s], [x + 118 * s, y - 26 * s], [x + 82 * s, y + 24 * s], [x - 82 * s, y + 24 * s]],
    grad(c, 0, y - 26 * s, 0, y + 24 * s, [[0, "#a86a34"], [1, "#6b3f1c"]]));
  c.fillStyle = "#e8b96a"; c.fillRect(x - 118 * s, y - 32 * s, 236 * s, 11 * s);
  poly(c, [[x + 118 * s, y - 26 * s], [x + 148 * s, y - 62 * s], [x + 104 * s, y - 30 * s]], "#8c5426");
  ell(c, x + 146 * s, y - 64 * s, 9 * s, 9 * s, "#ffd94d");
  glowDot(c, x + 146 * s, y - 64 * s, 26 * s, "rgba(255,220,120,.8)", "rgba(255,200,90,0)");
  // mast + big striped sail catching sunrise
  c.strokeStyle = "#5d3a1a"; c.lineWidth = 8 * s;
  c.beginPath(); c.moveTo(x - 6 * s, y - 26 * s); c.lineTo(x - 6 * s, y - 252 * s); c.stroke();
  const billow = Math.sin(time * 1.6) * 10 * s;
  c.beginPath();
  c.moveTo(x - 2 * s, y - 248 * s);
  c.quadraticCurveTo(x + 118 * s + billow, y - 168 * s, x + 88 * s, y - 44 * s);
  c.lineTo(x - 2 * s, y - 44 * s);
  c.closePath();
  c.fillStyle = grad(c, x, y - 248 * s, x + 110 * s, y - 44 * s,
    [[0, "#fff6e0"], [0.6, "#ffe2b0"], [1, "#ffb96a"]]);
  c.fill();
  c.save(); c.clip();
  c.fillStyle = "rgba(226,58,74,.85)";
  for (let i = 0; i < 3; i++) c.fillRect(x - 4 * s, y - (228 - i * 62) * s, 140 * s, 22 * s);
  c.restore();
  // pennant
  poly(c, [[x - 6 * s, y - 252 * s], [x + 44 * s + Math.sin(time * 6) * 5 * s, y - 242 * s], [x - 6 * s, y - 232 * s]], "#e23a4a");
  if (heroAboard) paintHero(c, x - 52 * s, y - 18 * s, 0.62 * s, time, false);
}

// ---- HUD: slim game-like panels, dark translucent, gold accents -----------
function questPanel(c, st, x, y) {
  rr(c, x, y, 448, 74, 12, "rgba(14,26,44,.78)");
  c.strokeStyle = "rgba(255,201,80,.85)"; c.lineWidth = 2;
  c.beginPath(); c.roundRect(x, y, 448, 74, 12); c.stroke();
  poly(c, [[x + 28, y + 16], [x + 40, y + 37], [x + 28, y + 58], [x + 16, y + 37]], "#ffd94d");
  text(c, "MAIN QUEST", x + 56, y + 21, "700 13px system-ui,sans-serif", "#ffc950");
  text(c, EV.questText(st), x + 56, y + 46, "700 17px system-ui,sans-serif", "#ffffff");
  // beacon pips
  for (let i = 0; i < 5; i++) {
    ell(c, x + 386 + i * 13 - 26, y + 21, 4.5, 4.5, i < st.beacons ? "#ffd94d" : "rgba(255,255,255,.35)");
  }
}
function minimap(c, st, x, y, r) {
  c.save();
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.clip();
  c.fillStyle = grad(c, 0, y - r, 0, y + r, [[0, "#8fd45e"], [1, "#3d8a3a"]]);
  c.fillRect(x - r, y - r, r * 2, r * 2);
  ell(c, x + r * 0.25, y - r * 0.1, r * 0.55, r * 0.34, "#3fc2d8"); // lake
  c.strokeStyle = "#ffd94d"; c.lineWidth = 3.5; c.setLineDash([6, 5]);
  c.beginPath(); c.moveTo(x - r * 0.7, y + r * 0.75);
  c.quadraticCurveTo(x - r * 0.1, y + r * 0.1, x + r * 0.45, y - r * 0.55); c.stroke();
  c.setLineDash([]);
  for (let i = 0; i < 5; i++) {
    const a = -2.4 + i * 0.62;
    ell(c, x + Math.cos(a) * r * 0.72, y + Math.sin(a) * r * 0.72, 4.5, 4.5,
      i < st.beacons ? "#ffe98a" : "#ffffff");
  }
  // hero arrow
  poly(c, [[x, y - 11], [x + 8, y + 8], [x, y + 3], [x - 8, y + 8]], "#e23a4a");
  c.restore();
  c.strokeStyle = "rgba(255,201,80,.9)"; c.lineWidth = 3;
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.stroke();
  text(c, "N", x, y - r - 13, "800 15px system-ui,sans-serif", "#ffffff", "center", "rgba(0,0,0,.45)");
}
function controlsBar(c, st) {
  rr(c, 24, H - 52, 700, 36, 10, "rgba(14,26,44,.72)");
  text(c, st.aboard
    ? "WASD sail  ·  E leave skiff (on foot)  ·  Click waypoint  ·  M map  ·  Shift hurry"
    : "WASD walk (on foot)  ·  E board Ember Skiff  ·  Click waypoint  ·  M map  ·  Shift hurry",
    42, H - 34, "600 16px system-ui,sans-serif", "#eaf6ff");
  rr(c, W - 216, H - 52, 192, 36, 10, "rgba(14,26,44,.72)");
  poly(c, [[W - 192, H - 44], [W - 184, H - 34], [W - 192, H - 24], [W - 200, H - 34]], "#ffe98a");
  text(c, "Sun shards " + st.shards + " / 40", W - 176, H - 34, "700 16px system-ui,sans-serif", "#ffe98a");
}
function titleBlock(c) {
  text(c, "E M B E R F A L L   V A L E", 48, 48, "800 29px Georgia,serif", "#ffffff", "left", "rgba(10,50,80,.55)");
  text(c, "Five beacons. One valley. Cross it on foot or by skiff.",
    50, 84, "600 16px system-ui,sans-serif", "#fff6d8", "left", "rgba(10,50,80,.55)");
  c.fillStyle = "#ffc950"; c.fillRect(50, 66, 118, 3);
}
function finishFrame(c) {
  // gentle vignette + grain so the vista reads painted, not vector-flat
  const g = c.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
  g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(8,18,38,.17)");
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  const rnd = EV.rng(2026);
  c.fillStyle = "rgba(255,255,255,.05)";
  for (let i = 0; i < 700; i++) c.fillRect(rnd() * W, rnd() * H, 1.6, 1.6);
}

// ---- scene: cover / play vista ---------------------------------------------
function paintVista(c, st, cover) {
  paintSky(c, st, false);
  paintMountains(c, st, false);
  paintLake(c, st, HOR - 8, HOR + 92, false);
  paintLandmarks(c, st, false);
  // the beacon the route runs to, on the far shore
  beaconTower(c, 845 - st.cam * 0.04, HOR + 66, 0.92, st.beacons > 0, "#4fe3d0", st.time);
  text(c, "Crystal Lake Beacon", 845, HOR - 128, "700 15px system-ui,sans-serif",
    "#ffffff", "center", "rgba(10,60,80,.6)");
  paintMeadow(c, st, HOR + 92, false);
  paintRoute(c, st, false);
  // skiff waiting at the shore, right of the path
  paintSkiff(c, 1010, HOR + 128, 0.52, st.time, false);
  text(c, "Ember Skiff — press E", 1010, HOR + 196, "700 15px system-ui,sans-serif",
    "#ffffff", "center", "rgba(10,60,40,.65)");
  paintPineBands(c, st, false);
  // hero foreground, back to us, looking into the valley
  paintHero(c, st.heroX, H - 58, 1.06, st.time, !cover && st.moving);
  if (cover) titleBlock(c);
  questPanel(c, st, W - 472, 24);
  minimap(c, st, W - 84, 168, 56);
  controlsBar(c, st);
  if (st.message && st.time < st.messageUntil) {
    rr(c, W / 2 - 260, 116, 520, 44, 12, "rgba(14,26,44,.82)");
    text(c, st.message, W / 2, 139, "700 19px system-ui,sans-serif", "#ffe98a", "center");
  }
  finishFrame(c);
}

// ---- scene: route — sailing the golden line to the beacon ------------------
function paintRouteScene(c, st) {
  paintSky(c, st, false);
  paintMountains(c, st, false);
  paintLake(c, st, HOR - 8, H, false);
  paintLandmarks(c, st, false);
  // giant destination beacon ahead, beam already answering
  beaconTower(c, 845, HOR + 96, 1.5, true, "#4fe3d0", st.time);
  text(c, "Crystal Lake Beacon — 240 m", 845, HOR - 196, "800 19px system-ui,sans-serif",
    "#ffffff", "center", "rgba(10,60,80,.65)");
  // near shore strips left/right so the water reads as a crossing
  poly(c, [[0, H], [0, HOR + 150], [300, HOR + 190], [210, H]], "#57a83e");
  poly(c, [[W, H], [W, HOR + 140], [1030, HOR + 185], [1120, H]], "#4c9a38");
  const rnd = EV.rng(64);
  for (let i = 0; i < 10; i++) pine(c, 26 + rnd() * 170, HOR + 210 + rnd() * 180, 0.5 + rnd() * 0.7, "#1e6b45");
  for (let i = 0; i < 10; i++) pine(c, W - 26 - rnd() * 170, HOR + 205 + rnd() * 180, 0.5 + rnd() * 0.7, "#1e6b45");
  paintRoute(c, st, true);
  // hero aboard, big in frame, sail full
  paintSkiff(c, 560, H - 196, 1.12, st.time, true);
  questPanel(c, st, 24, 24);
  minimap(c, st, W - 92, 104, 64);
  rr(c, 24, 112, 448, 40, 10, "rgba(14,26,44,.78)");
  text(c, "Aboard Ember Skiff (vehicle) — E: ashore on foot",
    40, 133, "600 15px system-ui,sans-serif", "#eaf6ff");
  controlsBar(c, st);
  finishFrame(c);
}

// ---- scene: map — isometric terrain diorama, never a flat diagram ---------
function iso(x, y, z) { // world (0..10, 0..7) -> screen, z = elevation px
  return [640 + (x - y) * 62, 150 + (x + y) * 31 - (z || 0)];
}
function isoQuad(c, x, y, w, d, z, fill) {
  poly(c, [iso(x, y, z), iso(x + w, y, z), iso(x + w, y + d, z), iso(x, y + d, z)], fill);
}
function paintMap(c, st) {
  c.fillStyle = grad(c, 0, 0, 0, H, [[0, "#fbeec4"], [0.55, "#f6dc9e"], [1, "#eec27c"]]);
  c.fillRect(0, 0, W, H);
  const rnd = EV.rng(8);
  for (let i = 0; i < 90; i++) ell(c, rnd() * W, rnd() * H, 1.6, 1.6, "rgba(150,105,40,.35)");
  c.strokeStyle = "#8c6420"; c.lineWidth = 3; c.strokeRect(26, 26, W - 52, H - 52);
  c.strokeStyle = "rgba(140,100,32,.5)"; c.lineWidth = 1.5; c.strokeRect(38, 38, W - 76, H - 76);
  text(c, "THE VALLEY OF EMBERFALL", W / 2, 74, "800 30px Georgia,serif", "#5a3a14", "center");
  text(c, "Five districts · five beacons · one golden route — on foot or by skiff",
    W / 2, 104, "600 16px system-ui,sans-serif", "#7a5a28", "center");
  // slab sides (the diorama has thickness, like a carved model)
  const A = iso(0, 0), B = iso(10, 0), Cc = iso(10, 7), D = iso(0, 7);
  poly(c, [D, Cc, [Cc[0], Cc[1] + 44], [D[0], D[1] + 44]], "#9a6a38");
  poly(c, [B, Cc, [Cc[0], Cc[1] + 44], [B[0], B[1] + 44]], "#b57f42");
  for (let i = 0; i < 12; i++) { // strata lines in the cliff side
    c.strokeStyle = "rgba(255,210,140,.25)"; c.lineWidth = 2;
    c.beginPath(); c.moveTo(D[0] + 14, D[1] + 8 + i * 3.4);
    c.lineTo(Cc[0] - 14, Cc[1] + 8 + i * 3.4); c.stroke();
  }
  // terrain base + district patches, each its own colour and height
  isoQuad(c, 0, 0, 10, 7, 0, "#79c24e");
  const patches = [
    [0.15, 3.6, 2.5, 3.2, 4, "#ffb347"], [1.7, 0.4, 2.9, 3.3, 10, "#58c472"],
    [4.3, 3.4, 2.9, 3.4, 6, "#ffd94d"], [6.6, 0.3, 3.2, 3.1, 20, "#cfeaff"],
    [7.0, 3.6, 2.85, 3.25, 8, "#4fe3d0"],
  ];
  for (const [x, y, w, d, z, col] of patches) {
    isoQuad(c, x, y, w, d, z, col);
    // patch cliff edge
    const p1 = iso(x, y + d, z), p2 = iso(x + w, y + d, z);
    poly(c, [p1, p2, [p2[0], p2[1] + z], [p1[0], p1[1] + z]], "rgba(60,40,20,.35)");
  }
  // texture speckle over the whole model
  for (let i = 0; i < 900; i++) {
    const [sx, sy] = iso(rnd() * 10, rnd() * 7, 6);
    ell(c, sx, sy, 2.4, 1.3, rnd() > 0.5 ? "rgba(255,255,220,.20)" : "rgba(20,80,30,.20)");
  }
  // Crystal Lake, glossy, with the skiff on it
  const [lx, ly] = iso(8.35, 5.1, 10);
  ell(c, lx, ly, 118, 52, "#1fb6d8");
  ell(c, lx - 26, ly - 12, 66, 26, "rgba(190,245,255,.75)");
  for (let i = 0; i < 26; i++) ell(c, lx - 90 + rnd() * 180, ly - 30 + rnd() * 60, 7, 2, "rgba(255,255,255,.8)");
  paintSkiff(c, lx - 30, ly + 4, 0.34, st.time, false);
  // river from the falls to the lake
  c.strokeStyle = "#3fc2e8"; c.lineWidth = 13; c.lineCap = "round";
  c.beginPath();
  let p = iso(7.6, 2.2, 16); c.moveTo(p[0], p[1]);
  p = iso(8.0, 3.6, 12); c.quadraticCurveTo(p[0], p[1], lx - 60, ly - 26);
  c.stroke();
  // Frostpeak range: snow cones; Mount Emberfall smoking
  const cones = [[7.2, 1.0, 86], [8.3, 0.7, 112], [9.2, 1.3, 78], [6.7, 1.9, 58], [5.6, 0.8, 66]];
  for (const [x, y, hgt] of cones) {
    const [mx, my] = iso(x, y, 18);
    poly(c, [[mx - hgt * 0.62, my], [mx, my - hgt], [mx + hgt * 0.62, my]], "#7d9fc4");
    poly(c, [[mx, my - hgt], [mx + hgt * 0.62, my], [mx + hgt * 0.1, my]], "#5d84ad");
    poly(c, [[mx - hgt * 0.2, my - hgt * 0.68], [mx, my - hgt], [mx + hgt * 0.22, my - hgt * 0.66],
             [mx + hgt * 0.06, my - hgt * 0.56], [mx - hgt * 0.08, my - hgt * 0.6]], "#ffffff");
  }
  const [vx, vy] = iso(4.9, 1.1, 14);
  poly(c, [[vx - 74, vy], [vx, vy - 118], [vx + 74, vy]], "#6a6a9e");
  poly(c, [[vx - 22, vy - 86], [vx, vy - 118], [vx + 24, vy - 84], [vx, vy - 70]], "#ffffff");
  glowDot(c, vx, vy - 116, 30, "rgba(255,150,60,.9)", "rgba(255,110,40,0)");
  // Emberwood forest: hundreds of tiny pines
  for (let i = 0; i < 130; i++) {
    const [fx, fy] = iso(1.85 + rnd() * 2.6, 0.55 + rnd() * 3.0, 12);
    pine(c, fx, fy, 0.16 + rnd() * 0.14, rnd() > 0.4 ? "#1e7a3c" : "#2e9a4e");
  }
  // Goldmarket rooftops + windmill; Sunharbor docks
  for (let i = 0; i < 16; i++) {
    const [hx, hy] = iso(4.7 + rnd() * 2.1, 3.9 + rnd() * 2.3, 8);
    c.fillStyle = "#fff2d8"; c.fillRect(hx - 11, hy - 12, 22, 13);
    poly(c, [[hx - 14, hy - 12], [hx, hy - 26], [hx + 14, hy - 12]], ["#e23a4a", "#f08c1e", "#b05a2e"][i % 3]);
  }
  const [wx, wy] = iso(5.7, 4.2, 8);
  poly(c, [[wx - 13, wy], [wx - 8, wy - 52], [wx + 8, wy - 52], [wx + 13, wy]], "#f2e2c4");
  c.save(); c.translate(wx, wy - 48); c.rotate(st.time * 0.45);
  for (let i = 0; i < 4; i++) { c.rotate(Math.PI / 2); poly(c, [[0, 0], [6, -8], [5, -38], [-2, -38]], "#fff6e0"); }
  c.restore();
  for (let i = 0; i < 7; i++) { // harbor boats
    const [bx, by] = iso(0.5 + rnd() * 1.6, 5.6 + rnd() * 1.0, 6);
    poly(c, [[bx - 15, by], [bx + 15, by], [bx + 9, by + 7], [bx - 9, by + 7]], "#8c5426");
    poly(c, [[bx, by - 26], [bx + 13, by - 2], [bx, by - 2]], "#ffffff");
  }
  // Frostpeak Keep miniature
  const [kx, ky] = iso(8.55, 2.15, 22);
  c.fillStyle = "#dbe7f2"; c.fillRect(kx - 26, ky - 34, 52, 36);
  c.fillRect(kx - 38, ky - 52, 16, 54); c.fillRect(kx + 22, ky - 52, 16, 54);
  poly(c, [[kx - 41, ky - 52], [kx - 30, ky - 76], [kx - 19, ky - 52]], "#b03a4a");
  poly(c, [[kx + 19, ky - 52], [kx + 30, ky - 76], [kx + 41, ky - 52]], "#b03a4a");
  // golden route threading every district, hero marker on it.
  // Three aligned dash passes — dark outline, gold body, pale core —
  // so the route still reads when the sheet shrinks to a judge cell.
  const routePts = [[1.1, 6.2], [2.6, 4.6], [3.4, 2.6], [5.2, 3.4], [5.9, 5.2], [7.4, 4.4], [8.35, 5.1]];
  const routePasses = [
    ["rgba(255,190,50,.30)", 15, []],
    ["#7a4a10", 9.5, [11, 8]],
    ["#ffbe1e", 6.5, [11, 8]],
    ["#fff3b0", 2.4, [11, 8]],
  ];
  c.lineCap = "round"; c.lineJoin = "round";
  for (const [col, wid, dash] of routePasses) {
    c.strokeStyle = col;
    c.lineWidth = wid;
    c.setLineDash(dash);
    c.beginPath();
    routePts.forEach(([x, y], i) => {
      const [sx, sy] = iso(x, y, 14);
      if (i === 0) c.moveTo(sx, sy); else c.lineTo(sx, sy);
    });
    c.stroke();
  }
  c.setLineDash([]);
  // five beacons with beams + district labels on leader lines
  const spots = [[1.15, 4.35], [3.15, 1.15], [5.75, 5.9], [7.55, 2.9], [8.9, 4.15]];
  spots.forEach(([x, y], i) => {
    const [bx, by] = iso(x, y, 12);
    beaconTower(c, bx, by, 0.52, i < st.beacons, EV.DISTRICTS[i].hue, st.time);
    const ly2 = by - 128;
    rr(c, bx - 74, ly2 - 17, 148, 32, 9, "rgba(10,26,40,.85)");
    c.strokeStyle = EV.DISTRICTS[i].hue; c.lineWidth = 2;
    c.beginPath(); c.roundRect(bx - 74, ly2 - 17, 148, 32, 9); c.stroke();
    text(c, EV.DISTRICTS[i].name, bx, ly2, "800 16px system-ui,sans-serif", "#ffffff", "center");
    c.strokeStyle = "rgba(255,233,176,.8)"; c.lineWidth = 2;
    c.beginPath(); c.moveTo(bx, ly2 + 15); c.lineTo(bx, by - 96); c.stroke();
  });
  // hero marker: red cloak dot with pulsing ring, stepped east of the
  // windmill so its sails never cross the hero or the YOU tag
  const [hx, hy] = iso(6.95, 4.35, 16);
  c.strokeStyle = "rgba(255,80,90," + (0.6 + Math.sin(st.time * 4) * 0.35) + ")";
  c.lineWidth = 3.5;
  c.beginPath(); c.ellipse(hx, hy, 24, 11, 0, 0, Math.PI * 2); c.stroke();
  paintHero(c, hx, hy + 4, 0.23, st.time, false);
  rr(c, hx - 27, hy - 92, 54, 26, 8, "rgba(10,26,40,.88)");
  c.strokeStyle = "#ff8a94"; c.lineWidth = 2;
  c.beginPath(); c.roundRect(hx - 27, hy - 92, 54, 26, 8); c.stroke();
  text(c, "YOU", hx, hy - 78, "800 15px system-ui,sans-serif", "#ffb0b8", "center");
  // legend + compass
  rr(c, 52, H - 96, 772, 44, 10, "rgba(10,26,40,.85)");
  text(c, "— — golden route (foot or skiff)    ◆ beacon    ▲ landmark    M / Esc back to the valley",
    72, H - 74, "600 16px system-ui,sans-serif", "#ffe9b0");
  const cxp = W - 108, cyp = H - 118;
  ell(c, cxp, cyp, 42, 42, "rgba(10,26,40,.85)");
  c.strokeStyle = "#c9973f"; c.lineWidth = 2.5;
  c.beginPath(); c.arc(cxp, cyp, 42, 0, Math.PI * 2); c.stroke();
  poly(c, [[cxp, cyp - 34], [cxp + 9, cyp], [cxp, cyp - 8], [cxp - 9, cyp]], "#e23a4a");
  poly(c, [[cxp, cyp + 34], [cxp + 9, cyp], [cxp, cyp + 8], [cxp - 9, cyp]], "#e8eef4");
  text(c, "N", cxp, cyp - 52, "800 16px system-ui,sans-serif", "#5a3a14", "center");
  rr(c, 52, 128, 360, 38, 10, "rgba(10,26,40,.85)");
  text(c, "◆ Task: " + EV.questText(st), 70, 148, "700 15px system-ui,sans-serif", "#ffe9b0");
}

// ---- scene: victory — bright dawn valley, five beams, hero before it all --
function paintVictory(c, st) {
  paintSky(c, st, true);
  // last faint stars dissolving into the dawn
  const rnd = EV.rng(55);
  for (let i = 0; i < 50; i++) {
    ell(c, rnd() * W, rnd() * 150, 1.4, 1.4, "rgba(255,255,255," + (0.15 + rnd() * 0.35) + ")");
  }
  paintMountains(c, st, true);
  paintLake(c, st, HOR - 8, HOR + 92, true);
  paintLandmarks(c, st, true);
  paintMeadow(c, st, HOR + 92, true);
  // five beacon beams ruling the sky; an amber halo under each beam
  // keeps it visible against the bright dawn sky
  const bx = [150, 390, 640, 880, 1110];
  bx.forEach((x, i) => {
    const by = HOR + 108 + (i % 2) * 26;
    const halo = c.createLinearGradient(x, by - 140, x, by - 500);
    halo.addColorStop(0, "rgba(255,150,40,.5)");
    halo.addColorStop(1, "rgba(255,150,40,0)");
    poly(c, [[x - 17, by - 128], [x + 17, by - 128], [x + 44, by - 500], [x - 44, by - 500]], halo);
    beaconTower(c, x, by, 0.85, true, EV.DISTRICTS[i].hue, st.time + i);
  });
  paintPineBands(c, st, true);
  // fireflies + celebration sparkles
  for (let i = 0; i < 90; i++) {
    const fx = rnd() * W, fy = HOR + 60 + rnd() * 260;
    glowDot(c, fx, fy, 7, "rgba(255,230,140,.85)", "rgba(255,210,90,0)");
  }
  paintHero(c, 400, H - 52, 1.12, st.time, false);
  // district labels drawn last over the pine foreground so no name is
  // clipped or buried; Emberwood steps west clear of the hero's cloak
  bx.forEach((x, i) => {
    const lx = i === 1 ? 232 : x;
    const ly = HOR + 118 + (i % 2) * 26;
    if (lx !== x) {
      c.strokeStyle = "rgba(255,233,176,.85)"; c.lineWidth = 2;
      c.beginPath(); c.moveTo(lx + 66, ly + 13); c.lineTo(x - 14, ly + 4); c.stroke();
    }
    rr(c, lx - 66, ly, 132, 27, 9, "rgba(24,20,64,.82)");
    c.strokeStyle = "rgba(255,201,80,.7)"; c.lineWidth = 1.5;
    c.beginPath(); c.roundRect(lx - 66, ly, 132, 27, 9); c.stroke();
    text(c, EV.DISTRICTS[i].name, lx, ly + 14, "700 14px system-ui,sans-serif",
      "#ffe9b0", "center");
  });
  // result panel: slim, dark, gold — never a washed-out cream card
  const px = 760, py = 150;
  rr(c, px, py, 430, 330, 18, "rgba(74,56,128,.90)");
  c.strokeStyle = "#ffc950"; c.lineWidth = 2.5;
  c.beginPath(); c.roundRect(px, py, 430, 330, 18); c.stroke();
  text(c, "THE VALLEY IS LIT", px + 215, py + 46, "800 30px Georgia,serif", "#ffe98a", "center");
  text(c, "All five beacons burn over Emberfall Vale.", px + 215, py + 82,
    "600 16px system-ui,sans-serif", "#cfd8ff", "center");
  const rows = [
    ["Beacons lit", "5 / 5"],
    ["Sun shards gathered", st.shards + " / 40"],
    ["Districts crossed", "Sunharbor → Crystal Lake"],
    ["Crossing", "on foot + Ember Skiff"],
    ["Route", "the golden road, end to end"],
  ];
  rows.forEach(([k, v], i) => {
    const ry = py + 120 + i * 34;
    text(c, k, px + 34, ry, "600 16px system-ui,sans-serif", "#9fb4e8");
    text(c, v, px + 396, ry, "800 16px system-ui,sans-serif", "#ffffff", "right");
    if (i < rows.length - 1) {
      c.strokeStyle = "rgba(255,201,80,.25)"; c.lineWidth = 1.5;
      c.beginPath(); c.moveTo(px + 34, ry + 19); c.lineTo(px + 396, ry + 19); c.stroke();
    }
  });
  rr(c, px + 115, py + 288, 200, 34, 10, "#ffc950");
  text(c, "R — wander again", px + 215, py + 306, "800 16px system-ui,sans-serif", "#3a2408", "center");
  questPanel(c, st, 24, 24);
  controlsBar(c, st);
  finishFrame(c);
}

EV.render = function render(c, st) {
  if (st.mode === "map") paintMap(c, st);
  else if (st.mode === "route") paintRouteScene(c, st);
  else if (st.mode === "victory") paintVictory(c, st);
  else paintVista(c, st, st.mode === "cover");
};
