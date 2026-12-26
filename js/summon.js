// =====================================================================
//  SUMMON SCENE — the sealed gate of the Ki Shrine. Lanterns light up, the player cuts the seal rope with a swipe, light leaks out and the doors open.
//  The light tells what is coming: blue arms, violet power, red treasure (artifact) or gold hero; a hero sometimes starts violet and breaks into gold.
//  One light per reward flies out, the camera dives through, then heroes and new artifacts get their own entrance.
//  Rewards are already saved when it starts. A tap moves on, Skip ends it.
// =====================================================================
const RITUAL = (() => {
  const { C, rnd, out, title, mark, say } = INKSCENE.tools, TAU = Math.PI * 2, LIGHT = ["#3f8dff", "#9440ff", "#ff3a2a", "#ff9a1f"], DEEP = ["#0a2a78", "#2f0a78", "#6e0a12", "#8a3a04"], SKIN = { renji: "#7fd0ff", yuki: "#bfe9ff", goro: "#ff8a2a" };
  const gradeOf = x => x.hero ? (x.isNew || x.n > 3 ? 3 : 1) : x.art ? 2 : x.item && x.item.rarity > 1 ? 1 : 0;
  const starring = x => gradeOf(x) === 3 || x.fresh;
  const clamp = k => Math.min(1, Math.max(0, k)), soft = k => { k = clamp(k); return k * k * (3 - 2 * k); };
  // both pictures of the gate, measured in their own pixels: door corners, the seam, lantern windows, and the lantern tops that stand in front of the doors
  const GATE = {
    w: { src: "gate-w", hole: [1440, 806], w: 2880, h: 1620, x: 1440, top: 447, bot: 1218, tl: 1135, bl: 1099, lamps: [[466, 1050, 26], [2415, 1050, 26], [660, 1092, 20], [2199, 1092, 20], [803, 1120, 16], [2047, 1120, 16], [900, 1138, 13], [1953, 1138, 13]], front: [] },
    p: { src: "gate-p", hole: [724, 1330], w: 1440, h: 2560, x: 720, top: 905, bot: 1870, tl: 372, bl: 348, lamps: [[57, 1867, 26], [1385, 1867, 26], [236, 1900, 18], [1196, 1900, 18], [344, 1920, 14], [1095, 1920, 14], [420, 1927, 11], [1018, 1927, 11]],
      front: [[288, 1885, 330, 1850, 335, 1815, 347, 1808, 360, 1815, 362, 1850, 402, 1883], [376, 1900, 408, 1872, 411, 1845, 420, 1837, 430, 1845, 433, 1872, 465, 1900]] },
  };
  let box = null, leave = null; const DOTS = {};

  // ---- light: one soft dot per colour, stretched and added on top
  function dot(col) {
    if (DOTS[col]) return DOTS[col]; const v = DOTS[col] = document.createElement("canvas"), q = v.getContext("2d"), g = q.createRadialGradient(64, 64, 0, 64, 64, 64); v.width = v.height = 128;
    g.addColorStop(0, "#fff"); g.addColorStop(0.16, col); g.addColorStop(0.45, col + "55"); g.addColorStop(1, col + "00"); q.fillStyle = g; q.fillRect(0, 0, 128, 128); return v;
  }
  const add = (c, a, draw) => { if (a <= 0) return; c.save(); c.globalCompositeOperation = "lighter"; c.globalAlpha = Math.min(1, a); draw(); c.restore(); };
  const glow = (c, x, y, w, h, col, a) => add(c, a, () => c.drawImage(dot(col), x - w / 2, y - h / 2, w, h));
  function beams(c, x, y, R, n, col, a, t, seed) {
    const g = c.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, col); g.addColorStop(0.3, col + "80"); g.addColorStop(0.75, col + "18"); g.addColorStop(1, col + "00");
    for (const wide of [2.2, 1.5, 0.95, 0.5]) add(c, a * 0.36, () => { c.fillStyle = g; c.beginPath();   // four widths on top of each other: the edges fade out
      for (let i = 0; i < n; i++) { const b = (i + rnd(seed + i)) / n * TAU + Math.sin(t * 0.5 + i) * 0.09, w = (0.012 + rnd(seed + i * 3.1) ** 2 * 0.075) * wide; c.moveTo(x, y); c.lineTo(x + Math.cos(b - w) * R, y + Math.sin(b - w) * R); c.lineTo(x + Math.cos(b + w) * R, y + Math.sin(b + w) * R); } c.fill(); });
  }
  const veil = (c, W, H, col, a) => { if (a > 0) { c.save(); c.globalAlpha = Math.min(1, a); c.fillStyle = col; c.fillRect(0, 0, W, H); c.restore(); } };
  function sparks(c, W, H, n, t, col, up, seed) {   // embers that rise, or snow and leaves that fall
    for (let i = 0; i < n; i++) { const v = 0.06 + rnd(seed + i * 2.2) * 0.14, y = (rnd(seed + i) + (up ? -1 : 1) * t * v) % 1, r = Math.min(W, H) * (0.006 + rnd(seed + i * 7) ** 3 * 0.03); glow(c, (rnd(seed + i * 5) + Math.sin(t * 0.9 + i) * 0.02) * W, (y < 0 ? y + 1 : y) * H, r * 2, r * 2, col, 0.5 + 0.4 * Math.sin(t * 5 + i * 2)); }
  }

  // ---- the seal: a twisted rope with paper streamers and the clan's paper charm in the middle
  const SW = 860, SH = 520;
  function seal() {
    const v = document.createElement("canvas"), c = v.getContext("2d"); v.width = SW; v.height = SH; c.lineJoin = "round"; const at = x => 120 + 70 * (1 - ((x - SW / 2) / (SW / 2)) ** 2);
    for (const x of [150, 275, 585, 710]) { c.save(); c.translate(x, at(x)); c.fillStyle = C.paper; c.strokeStyle = "#4a3b33"; c.lineWidth = 3; for (let i = 0; i < 4; i++) { const s = i % 2 ? 20 : -2, y = i * 42; c.beginPath(); c.moveTo(s - 20, y); c.lineTo(s + 22, y + 8); c.lineTo(s + 22, y + 56); c.lineTo(s - 20, y + 46); c.closePath(); c.fillStyle = i % 2 ? "#d5cbb8" : C.paper; c.fill(); c.stroke(); } c.restore(); }
    for (let x = 6; x < SW - 4; x += 17) { c.save(); c.translate(x, at(x)); c.rotate(-0.95 - (x - SW / 2) / SW * 0.6); c.beginPath(); c.ellipse(0, 0, 33, 13, 0, 0, TAU); c.fillStyle = "#c99a4e"; c.fill(); c.lineWidth = 4; c.strokeStyle = "#3a2618"; c.stroke(); c.beginPath(); c.ellipse(3, -4, 21, 3.5, 0, 0, TAU); c.fillStyle = "#f0cf86"; c.fill(); c.restore(); }
    c.translate(SW / 2, 262); c.beginPath(); c.moveTo(-88, -158); c.lineTo(88, -158); c.lineTo(88, 176); c.lineTo(0, 214); c.lineTo(-88, 176); c.closePath(); c.fillStyle = C.paper; c.fill(); c.lineWidth = 5; c.strokeStyle = "#3a2618"; c.stroke();
    c.strokeStyle = C.red; c.lineWidth = 5; c.beginPath(); c.moveTo(-72, -140); c.lineTo(72, -140); c.lineTo(72, 166); c.lineTo(0, 194); c.lineTo(-72, 166); c.closePath(); c.stroke(); mark(c, 138, 4);
    c.fillStyle = C.red; for (const y of [-108, 104]) for (let i = 0; i < 3; i++) c.fillRect(-46 + i * 7, y + i * 12, 92 - i * 14, 5);
    return v;
  }
  // the two door leaves as loose pictures, and a dark copy for when the light stands behind them
  function leaves(im, G, part) {   // part: the picture holds only the doors
    const w = G.x - G.bl, h = G.bot - G.top, k = im.width / (part ? 2 * w : G.w), bx = part ? 0 : G.bl, by = part ? 0 : G.top; return [0, 1].map(r => { const v = document.createElement("canvas"), q = v.getContext("2d"), d = document.createElement("canvas"), e = d.getContext("2d"); v.width = d.width = w; v.height = d.height = h; const s = G.tl - G.bl;
      q.beginPath(); if (r) { q.moveTo(0, 0); q.lineTo(w - s, 0); q.lineTo(w, h); q.lineTo(0, h); } else { q.moveTo(s, 0); q.lineTo(w, 0); q.lineTo(w, h); q.lineTo(0, h); } q.clip(); q.drawImage(im, (bx + r * w) * k, by * k, w * k, h * k, 0, 0, w, h);
      e.drawImage(v, 0, 0); e.globalCompositeOperation = "source-atop"; e.fillStyle = "#0a0610d0"; e.fillRect(0, 0, w, h); return [v, d]; });
  }

  // ---- the gate. t: seconds since the start, q: seconds since the cut (below 0 while the seal holds)
  const CRACK = 0.6, FAKE = 1.05, OPEN = f => f ? 1.45 : 0.5, DIVE = (f, n) => OPEN(f) + (n > 1 ? 1.45 : 1.05), END = (f, n) => DIVE(f, n) + 0.62;
  function gate(c, W, H, t, q, all, g, { G, im, doors, rope, a = -0.7, fake, guest, crack }) {
    const o = OPEN(fake), n = all.length, k = soft((q - o) / 0.8), dive = clamp((q - DIVE(fake, n)) / 0.6), col = LIGHT[fake && q < FAKE ? 1 : g], cy = (G.top + G.bot) / 2, dh = G.bot - G.top, dw = G.x - G.bl;
    const hit = q >= 0 ? Math.max(0, 1 - q / 0.3) : 0, blow = fake && q >= FAKE ? Math.max(0, 1 - (q - FAKE) / 0.4) : 0, tick = fake && q >= CRACK && q < FAKE ? Math.max(0, 1 - (q - CRACK) / 0.18) * 0.6 : 0, leaf = fake && crack && q >= FAKE ? crack.own : doors, rattle = q > 0.3 && q < o ? 0.25 : 0, shake = Math.max(hit * 0.7, blow, tick, rattle, q > o ? 0.5 * Math.max(0, 1 - (q - o) / 0.7) : 0);
    const z = 1.03 + 0.05 * out(t / 2.5) + 0.05 * k + 0.05 * hit + 11 * dive ** 3, s0 = Math.max(W / G.w, H / G.h), s = s0 * z, X = Math.min(0, Math.max(W - G.w * s0, W / 2 - G.x * s0)) + G.x * s0, Y0 = Math.min(0, Math.max(H - G.h * s0, H * 0.47 - cy * s0)) + cy * s0, Y = Y0 + (H / 2 - Y0) * soft(dive * 1.6);
    const u = s0 * 26 * shake, wob = i => Math.sin(t * 71 + i * 2.1) * 0.6 + Math.sin(t * 117 + i) * 0.4;
    c.fillStyle = "#070917"; c.fillRect(0, 0, W, H); c.save(); c.translate(X + wob(1) * u, Y + wob(5) * u); c.scale(s, s); c.translate(-G.x, -cy); c.drawImage(im, 0, 0, G.w, G.h);
    const dim = 0.34 * (1 - k * 0.8) + 0.66 * (1 - out(t / 0.8)), shade = () => { c.save(); c.globalAlpha = dim; c.fillStyle = "#060818"; c.fillRect(0, 0, G.w, G.h); c.restore(); }; shade();
    if (k > 0) {   // light where the doors were, then the leaves swinging inward
      c.save(); c.beginPath(); c.moveTo(G.tl, G.top); c.lineTo(G.x * 2 - G.tl, G.top); c.lineTo(G.x * 2 - G.bl, G.bot); c.lineTo(G.bl, G.bot); c.closePath(); c.clip();
      const l = c.createRadialGradient(G.x, cy, 0, G.x, cy, dh * 0.75); l.addColorStop(0, "#fff"); l.addColorStop(0.2, "#fff4dc"); l.addColorStop(0.5, col); l.addColorStop(1, DEEP[LIGHT.indexOf(col)]); c.fillStyle = l; c.fillRect(G.bl, G.top, dw * 2, dh);
      const w = k * 1.3, N = 26, at = u => { const d = 1 + 0.55 * u * Math.sin(w); return [dw * u * Math.cos(w) / d, dh / d / 2]; };
      for (const r of [0, 1]) { const X = x => r ? G.x * 2 - G.bl - x : G.bl + x, [ex, eh] = at(1); c.save(); c.beginPath(); c.moveTo(X(0), G.top); c.lineTo(X(ex), cy - eh); c.lineTo(X(ex), cy + eh); c.lineTo(X(0), G.bot); c.closePath(); c.clip();   // straight edges, the strips are cut to them
        for (let i = 0; i < N; i++) { const [x0, h0] = at(i / N), [x1] = at((i + 1) / N), sx = (r ? 1 - (i + 1) / N : i / N) * dw; for (const [pic, al] of [[leaf[r][0], 1], [leaf[r][1], k]]) { c.globalAlpha = al; c.drawImage(pic, sx, 0, dw / N, dh, Math.min(X(x0), X(x1)) - 0.4, cy - h0, x1 - x0 + 0.8, h0 * 2); } } c.restore(); } c.restore();
    }
    if (k > 0) for (const f of G.front) for (const m of [0, 1]) { c.save(); c.beginPath(); for (let i = 0; i < f.length; i += 2) c.lineTo(m ? G.x * 2 - f[i] : f[i], f[i + 1]); c.closePath(); c.clip(); c.drawImage(im, 0, 0, G.w, G.h); shade(); c.restore(); }
    G.lamps.forEach(([x, y, r], i) => { const on = out((t - 0.35 - (i >> 1) * 0.2) / 0.25); if (on <= 0) return; const lc = k > 0 ? col : "#ff9a3c", fl = 0.85 + 0.15 * Math.sin(t * 13 + i * 5); glow(c, x, y, r * 11 * on, r * 11 * on, lc, 0.75 * fl); glow(c, x, y, r * 2.6, r * 3.2, lc, on); glow(c, x, G.bot + r * 9, r * 14, r * 4, lc, 0.22 * on * fl); });
    // light through the seam, then all of it
    if (q > 0.12) { const e = out((q - 0.12) / 0.5) * (1 - k * 0.6); glow(c, G.x, cy, 70 + 130 * e + 260 * blow, dh * 1.25 * e, col, e); glow(c, G.x, G.bot, dw * 2.6 * e, 90, col, 0.8 * e); }
    if (fake && crack && q >= CRACK) {   // two blows from inside: a first split, then the doors give way
      const late = q >= FAKE, [x, y] = G.hole, z = late ? 1 : 0.8 + 0.2 * out((q - CRACK) / 0.12);
      if (!late) { const n = crack.first.width * z; c.drawImage(crack.first, x - n / 2, y - n / 2, n, n); } else if (k <= 0) crack.own.forEach(([v], i) => c.drawImage(v, i ? G.x : G.bl, G.top));
      glow(c, x, y, dw * (late ? 1.3 + 2.2 * blow : 0.7 + tick), dh * (late ? 0.8 + blow : 0.36 + 0.5 * tick), col, (late ? 0.3 + 0.5 * blow + 0.05 * Math.sin(t * 31) : 0.4 + 0.5 * tick) * (1 - k)); beams(c, x, y, dh * 1.5, 18, col, (late ? 0.16 + 0.7 * blow : 0.5 * tick) * (1 - k), t, 12);
      for (const [t0, m, seed] of [[CRACK, 10, 50], [FAKE, 46, 70]]) { const f = q - t0; if (f < 0 || f > 1) continue; for (let i = 0; i < m; i++) {   // splinters, thrown from where the planks broke
        const g = j => rnd(seed + i * 1.7 + j * 31), big = g(1) ** 3, z = 1 + f * (0.4 + g(2) * 1.8), x0 = (g(3) + g(4) - 1) * dw * (m > 10 ? 0.75 : 0.25), y0 = (g(5) + g(6) - 1) * dh * 0.26, vx = x0 * 2.4 + (g(7) - 0.5) * 500, vy = y0 * 1.6 - 120 - g(8) * 420, l = (10 + big * 95) * z, b = (2 + big * 9) * z;
        c.save(); c.translate(G.x + x0 + vx * f, y + y0 + vy * f + 1500 * f * f); c.rotate(1.57 + (g(9) - 0.5) * 0.8 + f * (g(10) - 0.5) * 16); c.globalAlpha = clamp((1 - f) * 4) * clamp(f * 14); c.fillStyle = ["#2c180d", "#4a2c18", "#6e4728"][i % 3]; c.beginPath(); c.moveTo(-l / 2, b * 0.2); c.lineTo(-l * 0.32, -b * 0.5); c.lineTo(l * 0.18, -b * 0.42); c.lineTo(l / 2, -b * 0.05); c.lineTo(l * 0.3, b * 0.5); c.lineTo(-l * 0.2, b * 0.38); c.closePath(); c.fill();
        c.globalAlpha *= 0.8 * (1 - f); c.fillStyle = col; c.fillRect(-l * 0.32, -b * 0.5, l * 0.5, b * 0.14); c.restore(); } }
    }
    if (k > 0) { beams(c, G.x, cy, G.h * 1.15, 22, col, 0.62 * k, t, 3); glow(c, G.x, cy, 2500 * k, 2200 * k, col, 0.34 * k); glow(c, G.x, G.bot + 260, 1500, 760, col, 0.55 * k); }
    if (guest && k > 0 && dive < 0.5) { const e = clamp((q - o - 0.35) / 1), h = dh * (0.5 + 0.3 * e), i = guest; c.globalAlpha = 0.85 * soft(e * 2); c.drawImage(i, G.x - h * i.width / i.height / 2, G.bot - h * 1.01, h * i.width / i.height, h); c.globalAlpha = 1; }   // someone stands in the gold light
    if (q < 0.95) {   // the seal, whole or in two falling halves
      const S1 = dw * 2.24 / SW, sy = cy - dh * 0.06, half = d => { const f = q < 0.07 ? 0 : (q - 0.07) / 0.85, nx = -Math.sin(a) * d, ny = Math.cos(a) * d; c.save(); c.globalAlpha = 1 - clamp(f * 1.5 - 0.5); c.translate(G.x + nx * f * 260 + d * f * 60, sy + ny * f * 90 + f * f * 820); c.rotate(d * f * 0.9); c.scale(S1, S1); c.beginPath(); const L = 1200, ex = Math.cos(a) * L, ey = Math.sin(a) * L; c.moveTo(-ex, -ey); c.lineTo(ex, ey); c.lineTo(ex + nx * L, ey + ny * L); c.lineTo(-ex + nx * L, -ey + ny * L); c.closePath(); c.clip(); c.drawImage(rope, -SW / 2, -262); c.restore(); };
      if (q < 0) { const br = 0.5 + 0.5 * Math.sin(t * 2.6); glow(c, G.x, sy, 560, 640, "#ff5a3c", (0.2 + 0.2 * br) * out((t - 0.6) / 0.6)); c.save(); c.globalAlpha = out(t / 0.8); c.translate(G.x, sy); c.scale(S1, S1); c.drawImage(rope, -SW / 2, -262); c.restore(); }
      else { half(-1); half(1); for (let i = 0; i < 34; i++) { const b = rnd(i) * TAU, v = (0.3 + rnd(i * 3)) * 900 * out(q / 0.8), r = 26 * (1 - q / 0.95) * (0.4 + rnd(i * 7)); glow(c, G.x + Math.cos(b) * v, sy + Math.sin(b) * v * 0.8 + q * q * 260, r * 2, r * 2, "#ffc46a", 1); } }
    }
    // one light for each reward, the best one last
    const row = all.map(gradeOf).sort((x, y) => x - y);
    row.forEach((w, i) => { const p = (q - o - 0.3 - i * 0.075) / 0.85; if (p <= 0 || p >= 1) return; const b = n > 1 ? i * 2.4 - 1.2 : -1.9; for (let j = 0; j < 9; j++) { const e = clamp(p - j * 0.022), r = e ** 1.9 * 1350, an = b + e * 1.5, m = (24 + 300 * e * e) * (w > 1 ? 1.35 : 1) * (1 - j * 0.09); glow(c, G.x + Math.cos(an) * r, cy + Math.sin(an) * r * 0.8, m, m, LIGHT[w], (1 - j / 10) * (1 - soft((p - 0.75) / 0.25))); } });
    for (let i = 0; i < 26; i++) { const v = 0.05 + rnd(i * 3) * 0.05, y = (rnd(i) + t * v) % 1, x = (rnd(i * 7) + Math.sin(t * 0.7 + i) * 0.03 + t * 0.012) % 1; c.save(); c.translate(x * G.w, y * G.h); c.rotate(t * (0.6 + rnd(i)) + i); c.globalAlpha = 0.85; c.fillStyle = i % 3 ? "#f3b6c6" : "#ffd9e2"; c.beginPath(); c.ellipse(0, 0, 11 + rnd(i * 2) * 9, 5 + 3 * Math.sin(t * 2 + i), 0, 0, TAU); c.fill(); c.restore(); }   // cherry petals
    c.restore();
    const v = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.45, W / 2, H / 2, Math.hypot(W, H) * 0.6); v.addColorStop(0, "#04061400"); v.addColorStop(1, "#040614c0"); if (k < 1) { c.globalAlpha = 1 - k; c.fillStyle = v; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
    if (q >= 0 && q < 0.32) { veil(c, W, H, "#04050f", 0.6 * (1 - q / 0.32)); slash(c, X, Y0 - dh * 0.06 * s0, a, Math.hypot(W, H), out(q / 0.07), Math.min(W, H) * 0.022 * (1 - q / 0.32), col); }
    veil(c, W, H, "#fff6dc", dive ** 2); return { X, Y: Y0 - dh * 0.06 * s0, r: dw * s0 };
  }
  function slash(c, x, y, a, L, k, w, col) {
    c.save(); c.translate(x, y); c.rotate(a); c.globalCompositeOperation = "lighter"; c.globalAlpha = 0.9; c.drawImage(dot(col), -L * k, -w * 5, L * 2 * k, w * 10); c.globalAlpha = 1; c.fillStyle = "#fff"; c.beginPath(); c.moveTo(-L * k, 0); c.quadraticCurveTo(0, -w, L * k, 0); c.quadraticCurveTo(0, w, -L * k, 0); c.fill(); c.restore();
  }

  // ---- entrances. pic.art: painted entrance of a hero, pic.im: the hero or artifact itself, pic.shade: its shadow
  const REV = 2.7, FULL = 1.3, EYES = { renji: [0.41, 0.343, 0.36], yuki: [0.525, 0.211, 0.42], goro: [0.63, 0.292, 0.36] };
  function reveal(c, W, H, t, x, pic) { (x.hero ? hero : treasure)(c, W, H, t, x, pic); }
  function hero(c, W, H, t, x, pic) {
    const u = Math.min(W, H), wide = W > H, tint = SKIN[x.hero] || LIGHT[3], art = pic?.art, who = x.isNew ? "New hero" : `Hero shards x${x.n}`;
    if (t < 0.72) {   // a shadow walks out of the light
      const g = c.createRadialGradient(W / 2, H * 0.45, 0, W / 2, H * 0.45, Math.hypot(W, H) * 0.6); g.addColorStop(0, "#fffdf2"); g.addColorStop(0.35, "#ffe08a"); g.addColorStop(0.75, "#e08a1c"); g.addColorStop(1, "#6a2f08"); c.fillStyle = g; c.fillRect(0, 0, W, H); beams(c, W / 2, H * 0.42, Math.hypot(W, H), 26, "#fff3c0", 0.8, t * 3, 8);
      if (pic?.shade) { const k = t / 0.72, i = pic.shade, h = H * (wide ? 0.8 : 0.62) * (0.62 + 0.5 * k), w = h * i.width / i.height, st = Math.abs(Math.sin(k * TAU)) * h * 0.012; c.save(); c.globalAlpha = 0.25; c.translate(0, H * 0.9 * 2); c.scale(1, -1); c.drawImage(i, (W - w) / 2, H * 0.9 - h - st, w, h); c.restore(); c.drawImage(i, (W - w) / 2, H * 0.9 - h - st, w, h); }
      sparks(c, W, H, 26, t * 3, "#ffd45e", true, 2); veil(c, W, H, "#fff6dc", 1 - t / 0.25); return;
    }
    if (t < FULL && art) {   // the eyes, in a slanted strip
      const k = out((t - 0.72) / 0.14), [ex, ey, ew] = EYES[x.hero], ph = (wide ? H * 0.46 : H * 0.26) * k, sl = H * 0.03, y = H * 0.48; c.fillStyle = "#0b0a14"; c.fillRect(0, 0, W, H);
      for (let i = 0; i < 90; i++) { const yy = rnd(i) * H, l = W * (0.2 + rnd(i * 3) * 0.5), xx = ((rnd(i * 5) + t * (1.5 + rnd(i * 2) * 2)) % 1.6 - 0.4) * W; add(c, 0.55, () => { c.fillStyle = i % 3 ? tint : "#ffd45e"; c.fillRect(xx, yy, l, u * (0.002 + rnd(i * 9) ** 3 * 0.022)); }); }
      const path = d => { c.beginPath(); c.moveTo(-9, y - ph / 2 + sl - d); c.lineTo(W + 9, y - ph / 2 - sl - d); c.lineTo(W + 9, y + ph / 2 - sl + d); c.lineTo(-9, y + ph / 2 + sl + d); c.closePath(); }; path(u * 0.012); c.fillStyle = "#ffe9b0"; c.fill(); c.save(); path(0); c.clip();
      const s = Math.max(W / (art.width * ew), (ph + sl * 2) / (art.height * 0.16)) * (1.02 + (t - 0.72) * 0.12), w = art.width * s, h = art.height * s; c.drawImage(art, Math.min(0, Math.max(W - w, W / 2 - ex * w)) + (t - 1) * W * 0.05, y - ey * h, w, h); c.restore(); veil(c, W, H, "#fff", 0.8 - (t - 0.72) * 9); return;
    }
    const q = t - FULL, z = 1.02 + 0.32 * (1 - out(q / 0.45)) + 0.012 * q, sh = q < 0.3 ? u * 0.018 * (1 - q / 0.3) : 0, j = i => Math.sin(q * 90 + i) * sh; c.fillStyle = "#0b0a14"; c.fillRect(0, 0, W, H);
    if (art) { const [ex, ey] = EYES[x.hero], s = Math.max(W / art.width, H / art.height) * z, w = art.width * s, h = art.height * s, at = wide ? ey + 0.035 + 0.2 * (1 - out(q / 1.1)) : ey; c.drawImage(art, Math.min(0, Math.max(W - w, W / 2 - (0.5 + (ex - 0.5) * 0.4) * w)) + j(0), Math.min(0, Math.max(H - h, H * 0.42 - at * h)) + j(3), w, h); }
    else if (pic?.im) { beams(c, W / 2, H * 0.4, Math.hypot(W, H), 24, tint, 0.8, q, 5); const i = pic.im, h = H * 0.8, w = h * i.width / i.height; c.drawImage(i, (W - w) / 2, H * 0.12, w, h); }
    beams(c, W / 2, -H * 0.1, Math.hypot(W, H) * 1.2, 26, "#ffe39a", 0.5 * (1 - out(q / 1.2)) + 0.14, q, 4); sparks(c, W, H, 34, t, x.hero === "goro" ? "#ff9a3c" : tint, x.hero === "goro", 5); sparks(c, W, H, 18, t, "#ffd45e", true, 31);
    const g = c.createLinearGradient(0, H * 0.62, 0, H); g.addColorStop(0, "#07081400"); g.addColorStop(1, "#070814d0"); c.fillStyle = g; c.fillRect(0, H * 0.62, W, H * 0.38);
    veil(c, W, H, "#fff", 1 - q / 0.22); if (q > 0.4) title(c, W, H, q + 1.7, who, HEROES[x.hero].name);
  }
  function treasure(c, W, H, t, x, pic) {
    const u = Math.min(W, H * 0.8), cy = H * 0.42, col = LIGHT[2], k = out((t - 0.55) / 0.35), g = c.createRadialGradient(W / 2, cy, 0, W / 2, cy, Math.hypot(W, H) * 0.62); g.addColorStop(0, "#8a1f22"); g.addColorStop(0.5, "#38101c"); g.addColorStop(1, "#0d0711"); c.fillStyle = g; c.fillRect(0, 0, W, H);
    glow(c, W / 2, cy, u * 0.5, H * 2.2, col, 0.75 * out(t / 0.3)); beams(c, W / 2, cy, Math.hypot(W, H), 24, "#ff8a4a", 0.25 + 0.4 * k, t, 6); sparks(c, W, H, 40, t, "#ffb15a", true, 9);
    c.save(); c.translate(W / 2, cy); c.strokeStyle = "#ffd9a0"; for (const [r, w, n, d] of [[0.4, 0.004, 0, 1], [0.44, 0.012, 24, 1], [0.35, 0.006, 40, -1]]) { c.save(); c.globalAlpha = 0.8 * k; c.rotate(t * 0.25 * d); c.lineWidth = u * w; c.setLineDash(n ? [u * r * TAU / n * 0.55, u * r * TAU / n * 0.45] : []); c.beginPath(); c.arc(0, 0, u * r * (1.5 - 0.5 * k), 0, TAU); c.stroke(); c.restore(); } c.restore();
    const drop = out(t / 0.5), y = cy - (1 - drop) * H * 0.6 + Math.sin(t * 2) * u * 0.008, pop = t < 0.55 ? 1 : 1 + 0.35 * Math.exp(-(t - 0.55) * 7) * Math.cos((t - 0.55) * 14), s = u * 0.44 * pop; glow(c, W / 2, y, s * 2.2, s * 2.2, "#ffb15a", 0.6);
    if (pic?.im) { c.drawImage(pic.im, W / 2 - s / 2, y - s / 2, s, s); if (t < 0.8) { c.save(); c.globalAlpha = t < 0.55 ? 1 : 1 - (t - 0.55) / 0.25; c.drawImage(pic.light, W / 2 - s / 2, y - s / 2, s, s); c.restore(); } }
    veil(c, W, H, "#fff6dc", Math.max(1 - t / 0.25, t > 0.55 ? 0.7 - (t - 0.55) * 4 : 0)); if (t > 1) title(c, W, H, t + 1.1, x.sub, ARTS[x.art].name);
  }

  // ---- pictures
  const get = async f => createImageBitmap(await fetch(`art/${f}.webp`).then(r => r.ok ? r.blob() : Promise.reject(Error(f))));
  const flat = (im, col) => { const v = document.createElement("canvas"), q = v.getContext("2d"); v.width = im.width; v.height = im.height; q.drawImage(im, 0, 0); q.globalCompositeOperation = "source-in"; q.fillStyle = col; q.fillRect(0, 0, v.width, v.height); return v; };
  async function open(x) {
    const none = () => null; if (x.art) { const im = await get(`a-${x.art}`); return { im, light: flat(im, "#fff6dc") }; }
    const big = isPC(), [im, art] = await Promise.all([get(`${x.hero}-big`).catch(none), EYES[x.hero] ? get(`s-${x.hero}${big ? "-4k" : ""}`).catch(() => get(`s-${x.hero}`)).catch(none) : null]); return { im, art, shade: im && flat(im, "#2a1206") };
  }
  // shows the results and calls done once, whatever happens; false when the scenes are switched off
  function play(all, done) {
    const stars = all.filter(starring).sort((a, b) => gradeOf(a) - gradeOf(b)), g = Math.max(...all.map(gradeOf)), calm = matchMedia("(prefers-reduced-motion: reduce)").matches, fake = g === 3 && Math.random() < 0.6, pc = isPC();
    if (S.opts.scenes === false || box || calm && !stars.length) return false;
    box = document.createElement("div"); box.id = "ritual"; box.innerHTML = `<canvas></canvas><button class="rnext" aria-label="Cut the seal"></button><button class="rskip">Skip</button><span hidden></span>`; document.body.append(box);
    const mine = box, cv = box.firstChild, c = cv.getContext("2d"), hint = box.lastChild, hit = mine.querySelector(".rnext"), G = GATE[innerWidth / innerHeight < 0.9 ? "p" : "w"], P = { G, fake }, warm = [], all0 = []; let W, H, step = -1, t0 = null, cut = null, snd = [], pic = null, over = false, busy = false, said = false, where = null, from = null, trail = [];
    const keep = (...l) => { for (const i of l) if (i) { warm.push(i); if (i.close) all0.push(i); } }, pics = stars.map(x => open(x).then(p => { if (box === mine) { keep(p.art, p.im, p.shade, p.light); if (gradeOf(x) === 3) P.guest = p.shade; } else [p.art, p.im].forEach(i => i?.close()); return p; }).catch(() => null));
    const fit = () => { W = innerWidth; H = innerHeight; const d = Math.min(2.5, devicePixelRatio || 1, Math.sqrt(3.7e6 / (W * H))); cv.width = W * d; cv.height = H * d; c.setTransform(d, 0, 0, d, 0, 0); };
    const end = () => { if (box !== mine) return; clearTimeout(slow); SND.hush(); removeEventListener("resize", fit); removeEventListener("keydown", key, true); mine.remove(); box = leave = null; all0.forEach(i => i.close()); done(); };
    const tell = s => { hint.textContent = s; hint.hidden = !s; }, now = () => (performance.now() - t0) / 1000;
    const next = async () => {
      if (busy) return; busy = true; const n = step + 1; if (n >= stars.length) return end();
      const p = await Promise.race([pics[n], new Promise(r => setTimeout(r, 4000, null))]); if (box !== mine) return;   // a slow picture never holds the rewards
      const x = stars[n]; step = n; pic = p; busy = over = said = false; t0 = performance.now() - (calm ? REV * 1000 : 0); tell(""); mine.querySelector("p")?.remove();
      snd = calm ? [] : x.hero ? [[0, "wind"], [0.12, "quake", 0.4], [0.42, "quake", 0.5], [0.72, "swing"], [FULL, "ult"], [FULL, "taiko"], [FULL + 0.4, "brush"], [FULL + 0.7, "stamp"]] : [[0, "wind"], [0.5, "chime"], [0.55, "taiko"], [0.6, "star"], [1.05, "brush"], [1.35, "stamp"]];
      hit.setAttribute("aria-label", `${x.hero ? HEROES[x.hero].name : ARTS[x.art].name}. Continue`);
    };
    const strike = a => {   // the cut: from here on the scene runs by itself
      if (cut !== null || t0 === null || now() < 0.5) return; cut = now(); P.a = a; trail = []; tell(""); hit.setAttribute("aria-label", "Continue"); const o = cut + OPEN(fake); SND.voice("miku", "atk");
      snd = [[cut, "swing"], [cut + 0.03, "cut"], [cut + 0.12, "shatter", 0.6], ...(fake ? [[cut + CRACK, "quake", 0.5], [cut + CRACK + 0.02, "bite", 0.5], [cut + FAKE, "thunder"], [cut + FAKE, "taiko"], [cut + FAKE + 0.05, "quake"]] : []), [o, "quake"], [o + 0.05, "wind"], [o + 0.3, "chime"], ...(g > 1 ? [[o + 0.35, "ult", 0.8]] : []), [cut + DIVE(fake, all.length), "skill", 0.7]];
    };
    const tap = () => { if (step < 0) return cut === null ? strike(-0.7) : now() - cut > 0.4 && next(); const t = now(); if (t < REV - 0.7) { t0 -= (REV - 0.7 - t) * 1000; snd = []; } else next(); };   // the first tap finishes a drawing, the next one moves on
    const key = e => { const esc = e.key === "Escape"; if (!esc && e.key !== "Enter" && e.key !== " ") return; e.preventDefault(); e.stopPropagation(); if (!e.repeat) esc || document.activeElement?.className === "rskip" ? end() : tap(); };
    hit.onpointerdown = e => { from = [e.clientX, e.clientY]; trail = []; try { hit.setPointerCapture(e.pointerId); } catch {} };
    hit.onpointermove = e => { if (!from || step >= 0 || cut !== null) return; trail.push([e.clientX, e.clientY, performance.now()]); const dx = e.clientX - from[0], dy = e.clientY - from[1]; if (Math.hypot(dx, dy) > Math.min(W, H) * 0.3) { strike(Math.atan2(dy, dx)); if (cut !== null) from = null; } };
    hit.onpointerup = e => { if (!from) return; const dx = e.clientX - from[0], dy = e.clientY - from[1]; from = null; if (step < 0 && cut === null && Math.hypot(dx, dy) > 24) strike(Math.atan2(dy, dx)); else tap(); }; hit.onpointercancel = () => { from = null; trail = []; };
    hit.onclick = e => { if (!e.detail) tap(); };   // screen readers click without a pointer
    const frame = ms => {
      if (box !== mine) return; if (warm.length) c.drawImage(warm.pop(), 0, 0, 2, 2);   // sends one picture a frame to the graphics card, so none of them stutters later
      try {
        if (step < 0 && !P.im || t0 === null) { c.fillStyle = "#070917"; c.fillRect(0, 0, W, H); return requestAnimationFrame(frame); }
        const t = Math.max(0, (ms - t0) / 1000); while (snd.length && t >= snd[0][0]) { const [, n, v] = snd.shift(); SND.play(n, v); }
        if (step < 0) {
          const q = cut === null ? -1 : t - cut; where = gate(c, W, H, t, q, all, g, P);
          if (cut === null) {
            if (t > 1.1 && hint.hidden) tell(pc ? "Drag across the seal to cut it" : "Swipe to cut the seal"); if (t > 7) strike(-0.7);
            if (t > 1.1 && !trail.length) { const m = (t - 1.1) % 1.7, a = -0.7, r = where.r * 0.95, e = out(m / 0.7), f = 1 - clamp((m - 0.6) / 0.5); for (let i = 0; i < 16; i++) { const p = Math.max(0, e - i * 0.03) * 2 - 1; glow(c, where.X + Math.cos(a) * r * p, where.Y + Math.sin(a) * r * p, r * 0.16 * (1 - i / 17), r * 0.16 * (1 - i / 17), "#bfe3ff", f * (1 - i / 16)); } }   // shows the way to swipe
            const live = trail.filter(p => ms - p[2] < 220); live.forEach(([x, y], i) => { const r = Math.min(W, H) * 0.075 * (i + 1) / live.length; glow(c, x, y, r, r, "#bfe3ff", 0.9); });
          } else if (q >= END(fake, all.length)) next();
        } else {
          reveal(c, W, H, t, stars[step], pic); const x = stars[step];
          if (x.hero && t >= FULL && !said) { said = true; const i = SND.voice(x.hero, "line"); if (i >= 0) hint.insertAdjacentHTML("beforebegin", `<p>${say[x.hero][i]}</p>`); }
          if (t > REV - 0.7 && !over) { over = true; tell(`${pc ? "Click" : "Tap"} to continue`); }
        }
      } catch (e) { console.error(e); return end(); }
      requestAnimationFrame(frame);
    };
    leave = end; mine.querySelector(".rskip").onclick = end; addEventListener("resize", fit); addEventListener("keydown", key, true); fit(); SND.loadVoices(["miku", ...stars.filter(x => x.hero).map(x => x.hero)]);
    const slow = setTimeout(() => { if (!P.im && step < 0) next(); }, 5000);   // no gate picture: straight to the rewards
    if (calm) next(); else get(G.src).then(im => { if (box !== mine) return im.close(); if (step >= 0 || busy) return im.close(); all0.push(im); P.doors = leaves(im, G); P.rope = seal(); if (fake) Promise.all([get(G.src + "-b"), get(G.src + "-a")]).then(([b, a]) => { if (box !== mine) return; P.crack = { own: leaves(b, G, true), first: a }; keep(...P.crack.own.flat()); all0.push(a); b.close(); }).catch(() => 0); P.im = im; keep(P.rope, ...P.doors.flat()); t0 = performance.now(); snd = [[0, "wind"], [0.35, "flame", 0.35], [0.75, "flame", 0.35], [0.95, "flame", 0.35]]; }).catch(() => box === mine && next());
    requestAnimationFrame(frame); return true;
  }
  return { play, gradeOf, gate, reveal, open, tools: { GATE, get, leaves, seal, END, REV }, get on() { return !!box; } };
})();
