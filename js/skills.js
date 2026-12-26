// =====================================================================
//  SAVAŞ ANİMASYONLARI — ultiler, 30 Ki'lik yetenekler, normal saldırılar ve mermiler (shot) burada kodla çiziliyor.
//  VFX.<ad>(c, f, t, k): f = addFx ile verilen nesne, t = geçen saniye, k = 0..1. under: true olanlar karakterlerin arkasında çizilir.
// =====================================================================
const VFX = (() => {
  const TAU = Math.PI * 2, { sin, cos, min, max, abs, PI } = Math;
  const cl = v => max(0, min(1, v)), out = v => 1 - Math.pow(1 - cl(v), 3), back = v => { v = cl(v) - 1; return 1 + 2.7 * v * v * v + 1.7 * v * v; };
  const span = (t, a, b) => cl((t - a) / (b - a));              // 0..1 between two moments
  const fade = (t, dur, i = 0.12, o = 0.35) => cl(min(t / i, (dur - t) / o));
  const R = (f, i) => { const v = sin(i * 127.1 + (f.seed ||= 1 + Math.random() * 99) * 311.7) * 43758.5453; return v - Math.floor(v); };   // steady per-effect noise
  // soft light from a cached sprite: shadowBlur is too slow on phones
  const GL = {};
  function glow(c, x, y, r, col, a = 1) {
    let g = GL[col]; if (!g) { g = GL[col] = document.createElement("canvas"); g.width = g.height = 64; const q = g.getContext("2d"), d = q.createRadialGradient(32, 32, 0, 32, 32, 32); d.addColorStop(0, col); d.addColorStop(0.35, col + "88"); d.addColorStop(1, col + "00"); q.fillStyle = d; q.fillRect(0, 0, 64, 64); }
    const ga = c.globalAlpha, op = c.globalCompositeOperation; c.globalAlpha = ga * a; c.globalCompositeOperation = "lighter"; c.drawImage(g, x - r, y - r, r * 2, r * 2); c.globalAlpha = ga; c.globalCompositeOperation = op;
  }
  // straight blade flash through (x, y)
  function streak(c, x, y, a, len, w, col) {
    const dx = cos(a), dy = sin(a); c.fillStyle = col; c.beginPath();
    c.moveTo(x - dx * len, y - dy * len); c.lineTo(x - dy * w, y + dx * w); c.lineTo(x + dx * len, y + dy * len); c.lineTo(x + dy * w, y - dx * w); c.fill();
  }

  // painted effects (art/fx-*.webp, cut with araclar/efekt-kes.py)
  const FX = {}; for (const k of "phoenix pillar comet wave boom ground moon xcut seal smoke ki slash bolt arc shock cloud cage kunai tornado airblade flurry gust ring spikes lance shard shatter blizz frost beam lotus orb bloom swarm ridge quake shield impact fist steam".split(" ")) { FX[k] = new Image(); FX[k].src = `art/fx-${k}.webp`; }
  // pictures that burn, blow or drip: [sway in % of the picture, 1 = the left end is loose instead of the top]
  const SWAY = { phoenix: [5, 1], pillar: [6], comet: [11, 1], wave: [5, 1], ground: [7], ki: [6], smoke: [4], beam: [3], tornado: [6], blizz: [8, 1], steam: [4], shard: [10, 1], orb: [11, 1], lance: [9, 1], airblade: [8, 1] }, N = 6, POSES = {};
  // six bent copies of a picture, made once: drawing one of them is as cheap as drawing the picture
  function poses(k) {
    if (POSES[k]) return POSES[k]; const im = FX[k], W = im.naturalWidth, H = im.naturalHeight, [pc, side] = SWAY[k], amp = (side ? H : W) * pc / 100, z = 0.8, pad = Math.ceil(amp * 1.5), L = side ? W : H, n = 22;
    return POSES[k] = { pad, f: Array.from({ length: N }, (_, j) => {
      const cv = document.createElement("canvas"); cv.width = Math.round((W + pad * 2) * z); cv.height = Math.round((H + pad * 2) * z); const q = cv.getContext("2d"), full = document.createElement("canvas"), g = full.getContext("2d"); full.width = W + pad * 2; full.height = H + pad * 2;
      for (let i = 0; i < n; i++) {
        const a = Math.round(L * i / n), b = Math.round(L * (i + 1) / n), u = (i + 0.5) / n, T = TAU * j / N, d = amp * (1 - u) * (sin(T + u * 7) + 0.5 * sin(T * 2 + u * 13));
        if (side) g.drawImage(im, a, 0, b - a, H, pad + a, pad + d, b - a, H); else g.drawImage(im, 0, a, W, b - a, pad + d, pad + a, W, b - a);
      }
      q.drawImage(full, 0, 0, cv.width, cv.height); full.width = 0; return cv;
    }) };
  }
  // (x, y) = where the (ax, ay) point of the picture lands, h = height, ph = start pose
  function paint(c, k, x, y, h, t, o = {}) {
    const im = FX[k]; if (!im?.naturalWidth) return; const s = h / im.naturalHeight, w = im.naturalWidth * s, X = x - w * (o.ax ?? 0.5), Y = y - h * (o.ay ?? 1);
    c.save(); if (o.flip) { c.translate(x * 2, 0); c.scale(-1, 1); }
    if (SWAY[k]) { const p = poses(k), e = p.pad * s; c.drawImage(p.f[(Math.floor(t * 15) + (o.ph || 0)) % N], X - e, Y - e, w + e * 2, h + e * 2); }   // 15 poses a second, like hand-drawn fire
    else c.drawImage(im, X, Y, w, h);
    c.restore();
  }

  // the white sword slash in another colour
  function tint(col) {
    const im = FX.slash, key = "slash" + col; if (!im.naturalWidth || FX[key]) return key; const w = im.naturalWidth, h = im.naturalHeight, cv = document.createElement("canvas"); cv.width = cv.naturalWidth = w; cv.height = cv.naturalHeight = h; const q = cv.getContext("2d");
    q.drawImage(im, 0, 0); q.globalCompositeOperation = "multiply"; q.fillStyle = col; q.fillRect(0, 0, w, h); q.globalCompositeOperation = "destination-in"; q.drawImage(im, 0, 0); q.globalCompositeOperation = "source-atop"; q.globalAlpha = 0.45; q.drawImage(im, w * 0.1, h * 0.1, w * 0.85, h * 0.8); FX[key] = cv; return key;
  }
  // a blade swing: the crescent whips round into place, then thins out
  function swing(c, k, x, y, h, a, t, dir = 1) {
    const p = out(t / 0.1), o = 1 - span(t, 0.12, 0.34); if (t < 0 || o <= 0) return; const ga = c.globalAlpha; c.save(); c.translate(x, y); c.scale(dir, 1); c.rotate(a - (1 - p) * 1.5); c.globalAlpha = ga * o; c.scale(0.6 + 0.4 * o, 1); paint(c, k, 0, 0, h * (0.7 + 0.3 * p), t, { ax: 0.7, ay: 0.5 }); c.restore();
  }
  // lightning between two points; flips over about 15 times a second
  function bolt(c, x1, y1, x2, y2, h, t, i = 0) { const L = Math.hypot(x2 - x1, y2 - y1), im = FX.arc; if (!im.naturalWidth || L < 4) return; c.save(); c.translate(x1, y1); c.rotate(Math.atan2(y2 - y1, x2 - x1)); c.scale(1, (Math.floor(t * 15) + i) % 2 ? 1 : -1); c.drawImage(im, -L * 0.04, -h / 2, L * 1.08, h); c.restore(); }
  // something growing out of the ground: only what is above y shows
  function rise(c, k, x, y, h, p, o) { c.save(); c.beginPath(); c.rect(x - h * 2, y - h * 2, h * 4, h * 2 + 6); c.clip(); paint(c, k, x, y + 6 + h * (1 - p), h, 0, o); c.restore(); }

  return {
    pics: Object.values(FX),
    glow,
    // ---- Miku: Seal Awakening ----
    seal(c, f, t) {   // the Kurogane seal burning on the ground
      c.globalAlpha = fade(t, f.dur); c.translate(f.x, f.y); c.scale(1, 0.36); glow(c, 0, 0, f.r * 1.5, "#ffb02e", 0.5); c.rotate(t * 0.9); paint(c, "seal", 0, 0, f.r * 2.5 * back(t / 0.3), t, { ay: 0.5 });
    },
    ki(c, f, t) {   // golden ki licking up around a buffed ally
      c.globalAlpha = fade(t, f.dur) ; glow(c, f.x, f.y - 40, 62, "#ffb02e", 0.4); paint(c, "ki", f.x, f.y + 10, 140 * out(t / 0.2), t, { flip: Math.floor(t * 6) % 2 });
    },
    vanish(c, f, t, k) { c.globalAlpha = 1 - k * k; paint(c, "smoke", f.x, f.y - 44 - k * 14, 60 + 70 * out(k), t, { ay: 0.5 }); },   // shadow smoke left behind by a teleport
    moonCut(c, f, t) {   // two moon cuts, then one line across the whole screen
      const d = f.dir; swing(c, "moon", f.x, f.y, 165, -0.6, t, d); swing(c, "moon", f.x, f.y, 180, 0.7, t - 0.14, d);
      if (t > 0.32) { const p = t - 0.32, o = 1 - span(p, 0.12, 0.45), L = B.W * 1.4 * out(p / 0.08), a = -0.32 * d; c.globalAlpha = o; paint(c, "xcut", f.x, f.y, 190 * (0.7 + 0.3 * out(p / 0.1)), t, { ay: 0.5 }); streak(c, f.x, f.y, a, L, 9 * o, "#ffc93c"); streak(c, f.x, f.y, a, L, 4 * o, "#fffbe6"); glow(c, f.x, f.y, 90 * o, "#ffd76a", 0.9); }
    },
    // ---- Kagari: Phoenix Awakening ----
    phoenix(c, f, t) {
      const b = cl(t / 0.3), p = Math.pow(span(t, 0.22, f.hit), 1.5), q = 1 - p, cx = (f.x0 + f.x1) / 2, z = f.s || 1, cy = min(f.y0, f.y1) - 120 * z; if (t >= f.hit) return;
      const X = q * q * f.x0 + 2 * q * p * cx + p * p * f.x1, Y = q * q * f.y0 + 2 * q * p * cy + p * p * f.y1, ang = Math.atan2(2 * q * (cy - f.y0) + 2 * p * (f.y1 - cy), 2 * q * (cx - f.x0) + 2 * p * (f.x1 - cx)), S = (0.35 + 0.65 * back(b)) * 1.15 * z, fl = sin(t * 15);
      glow(c, X, Y, 120 * S, "#ff6a1a", 0.5);
      for (const [lag, al] of [[34, 0.3], [0, 1]]) { c.save(); c.globalAlpha = al; c.translate(X - cos(ang) * lag, Y - sin(ang) * lag); c.rotate(ang); c.scale(1, f.dir); c.rotate(0.22); c.scale(1, 1 + fl * 0.13); paint(c, "phoenix", 0, 0, 205 * S, t, { ax: 0.62, ay: 0.6 }); c.restore(); }   // fl beats the wings
      if (B.parts.length < 160) for (let i = 0; i < 2; i++) B.parts.push({ x: X - cos(ang) * 50 + R(f, t * 900 + i) * 20 - 10, y: Y - sin(ang) * 50 + R(f, t * 700 + i) * 20 - 10, vx: -50 * cos(ang), vy: -20, life: 0.55, t: 0, color: i ? "#ffc93c" : "#ff6a1a", r: 2.5, g: -30 });
    },
    firePillar(c, f, t) {
      const up = out(t / 0.16), end = span(t, f.dur - 0.38, f.dur), h = 235 * f.s * (0.25 + 0.75 * up) * (1 + end * 0.18); c.globalAlpha = 1 - end; glow(c, f.x, f.y - 60 * f.s, 140 * f.s, "#ff5a1a", 0.55);
      if (t < 0.22) { c.globalAlpha = 1 - t / 0.22; paint(c, "boom", f.x, f.y - 30 * f.s, 170 * f.s * (0.5 + up * 0.7), t, { ay: 0.5 }); }
      c.save(); c.translate(f.x, f.y + 8); c.scale(1 - end * 0.55, 1); c.globalAlpha = (1 - end) * 0.75; paint(c, "pillar", 0, -4, h * 0.82, t, { flip: 1, ph: 2 }); c.globalAlpha = 1 - end; paint(c, "pillar", 0, 0, h, t, { }); c.restore();   // it thins out and lifts as it dies
      c.globalAlpha = fade(t, f.dur, 0.1, 0.2); paint(c, "ground", f.x, f.y + 14, 62 * f.s * up * (1 - end * 0.5), t, { ph: 4 });
    },
    // ---- Iwao: Like a Mountain ----
    mountain(c, f, t) {   // a stone ridge tears out of the ground behind him
      c.globalAlpha = fade(t, f.dur, 0.04, 0.4); glow(c, f.x, f.y - 60, 150, "#3fe0d0", 0.4 + 0.15 * sin(t * 14)); rise(c, "ridge", f.x, f.y, 200, back(t / 0.26));
    },
    stomp(c, f, t, k) { const o = 1 - span(t, 0.25, f.dur); c.globalAlpha = o; paint(c, "quake", f.x, f.y + 22, 70 + 60 * out(t / 0.3), t); c.globalAlpha = o * 0.5; paint(c, "ring", f.x, f.y, 40 + 110 * out(k), t, { ay: 0.5 }); },
    taunt(c, f, t) {   // a red chain of will drags each enemy's eyes to him
      const p = out(t / 0.25), o = fade(t, f.dur, 0.05, 0.3), n = Math.max(6, Math.round(Math.hypot(f.x2 - f.x1, f.y2 - f.y1) / 15)), a = Math.atan2(f.y2 - f.y1, f.x2 - f.x1); c.globalAlpha = o;
      for (let i = 0; i < n * p; i++) { const k = i / n, w = sin(k * PI) * sin(t * 20 + k * 9) * 5; c.save(); c.translate(f.x1 + (f.x2 - f.x1) * k, f.y1 + (f.y2 - f.y1) * k + w); c.rotate(a); c.lineWidth = 4; c.strokeStyle = "#2a0808"; for (let j = 0; j < 2; j++) { c.beginPath(); c.ellipse(0, 0, 9, i % 2 ? 2 : 5, 0, 0, TAU); c.stroke(); c.lineWidth = 2; c.strokeStyle = "#ff5040"; } c.restore(); }
      const s = 1 + 0.12 * sin(t * 18), r = 25 * s * (2 - p); c.strokeStyle = "#ff3b30"; c.lineWidth = 3; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(f.x2, f.y2, r, i * PI / 2 + 0.3 + t * 2, i * PI / 2 + 1.27 + t * 2); c.stroke(); }
    },
    // ---- Hotaru: Thousand Fireflies ----
    swarm(c, f, t) {   // fireflies spiral out of her hands and split towards every ally
      const g = fade(t, 0.8, 0.15, 0.35); if (g > 0) { c.save(); c.globalAlpha = g; c.translate(f.x, f.y - 6); c.rotate(t * 3.2); paint(c, "swarm", 0, 0, 60 + 90 * out(t / 0.5), t, { ay: 0.5 }); c.restore(); }
      for (let i = 0; i < 40; i++) {
        const to = f.to[i % f.to.length], d = R(f, i) * 0.25, p = span(t, 0.3 + d, 0.75 + d), e = p * p * (3 - 2 * p), an = t * (3 + R(f, i + 100) * 3) + i * 2.4, r = min(t * 200, 24 + R(f, i + 200) * 50) * (1 - e * 0.55);
        c.globalAlpha = fade(t, f.dur, 0.2, 0.45) * (0.55 + 0.45 * sin(t * 16 + i * 3)); glow(c, f.x + (to[0] - f.x) * e + cos(an) * r, f.y - 6 + (to[1] - 44 - f.y) * e + sin(an) * r * 0.6, 7 + (i % 3) * 4, i % 4 ? "#d8ff6a" : "#fff3a0");
      }
    },
    lotus(c, f, t) { c.globalAlpha = fade(t, f.dur, 0.1, 0.4); glow(c, f.x, f.y, 58, "#a8e83a", 0.5); paint(c, "lotus", f.x, f.y + 16, 66 * back(t / 0.35), t); },   // a flower of light opens under each healed ally
    lightPillar(c, f, t) { const u = out(t / 0.22); c.globalAlpha = fade(t, f.dur, 0.1, 0.45) * 0.85; c.translate(f.x, 0); c.scale(0.35 + 0.35 * u, 1); paint(c, "beam", 0, f.y + 12, 185, t, { }); },
    // ---- Shiden: Storm Web ----
    stormSky(c, f, t) {
      const a = fade(t, f.dur, 0.2, 0.4), fl = sin(t * 37) > 0.4; c.globalAlpha = a; const g = c.createLinearGradient(0, f.y - 60, 0, f.y + 130); g.addColorStop(0, "#1a0c33f0"); g.addColorStop(1, "#1a0c3300"); c.fillStyle = g; c.fillRect(-20, -20, B.W + 40, f.y + 150);
      for (let i = 0; i < 4; i++) paint(c, "cloud", B.W * (0.08 + i * 0.28) + sin(t * 1.5 + i * 2) * 10, f.y + 8 + (i % 2) * 16, 118 + (i % 2) * 22, t, { ay: 0.5, flip: i % 2 });
      if (fl) glow(c, R(f, Math.floor(t * 12)) * B.W, f.y, 110, "#b07aff", 0.8);
      if (t < 0.5) { bolt(c, f.hx, f.hy, f.hx + 20, f.y + 10, 46, t); glow(c, f.hx, f.hy, 46, "#b07aff", 0.9); }
    },
    strike(c, f, t, k) {
      const H = f.y + 10; glow(c, f.x, f.y - 30, 95 * (1 - k), "#9a5aff", 0.8); if (t < 0.3 && FX.bolt.naturalWidth) { c.globalAlpha = t < 0.16 ? 1 : 0.6; c.save(); c.translate(f.x, f.y); c.scale(Math.floor(t * 15) % 2 ? -1 : 1, 1); c.drawImage(FX.bolt, -min(H * 0.36, 70), -H, min(H * 0.72, 140), H + 4); c.restore(); }
      c.globalAlpha = 1 - span(t, 0.2, f.dur); paint(c, "shock", f.x, f.y + 14, 70 + 50 * out(t / 0.12), t, { flip: Math.floor(t * 15) % 2 });
    },
    web(c, f, t) {   // currents jump from enemy to enemy
      c.globalAlpha = fade(t, f.dur, 0.04, 0.3); const p = f.pts; for (let i = 1; i < p.length; i++) bolt(c, p[i - 1][0], p[i - 1][1], p[i][0], p[i][1], 46, t, i);
      p.forEach(([x, y], i) => { glow(c, x, y, 46, "#b07aff", 0.6); c.save(); c.translate(x, y); c.rotate(Math.floor(t * 15 + i) * 1.9); paint(c, "cage", 0, 0, 92, t, { ay: 0.5 }); c.restore(); });
    },
    // ---- Renji: Tempest Dance ----
    dash(c, f, t, k) {   // a gust along one pass through the enemy line
      const a = Math.atan2(f.y2 - f.y1, f.x2 - f.x1), L = Math.hypot(f.x2 - f.x1, f.y2 - f.y1); c.globalAlpha = 1 - k; c.translate((f.x1 + f.x2) / 2, (f.y1 + f.y2) / 2); c.rotate(a); c.save(); c.scale(L / 190, 1); paint(c, "gust", 0, 0, 94 * (1 - k * 0.4), t, { ay: 0.5 }); c.restore(); streak(c, 0, 0, 0, L * 0.6, 4 * (1 - k), "#ffffff");
    },
    gale(c, f, t) { swing(c, tint("#8fe6ff"), f.x, f.y, 128, f.a, t, f.dir); c.globalAlpha = 1 - span(t, 0.04, 0.22); paint(c, "flurry", f.x, f.y, 50 + 70 * out(t / 0.15), t, { ay: 0.5 }); },
    tornado(c, f, t) {
      const a = fade(t, f.dur, 0.1, 0.35), g = out(t / 0.25) * (f.s || 1), n = Math.floor(t * 15); c.globalAlpha = a; glow(c, f.x, f.y - 70, 130 * g, "#4fc3f0", 0.35); paint(c, "ring", f.x, f.y, 62 * g, t, { ay: 0.5, flip: n % 2 });
      c.globalAlpha = a * 0.45; paint(c, "tornado", f.x, f.y + 10, 225 * g, t, { flip: (n + 1) % 2, ph: 2 }); c.globalAlpha = a; paint(c, "tornado", f.x, f.y + 10, 225 * g, t, { flip: n % 2 });   // flipping back and forth reads as spinning
    },
    // ---- Yuki: Blizzard ----
    blizzard(c, f, t) {
      const a = fade(t, f.dur, 0.25, 0.45), W = B.W, H = B.H; c.globalAlpha = a * 0.25; c.fillStyle = "#a8dcff"; c.fillRect(-20, -20, W + 40, H + 40); c.lineCap = "round"; if (f.dir < 0) { c.translate(W, 0); c.scale(-1, 1); }
      for (let i = 0; i < 7; i++) { const z = 0.7 + R(f, i + 7) * 0.7, x = ((R(f, i) + t * 1.6 * z) % 1.9 - 0.45) * W; c.globalAlpha = a * 0.5; paint(c, "blizz", x, H * (0.24 + ((i * 3) % 7) * 0.09), 92 * z, t, { ay: 0.5, ph: i }); }
      c.strokeStyle = "#ffffff"; for (let i = 0; i < 70; i++) { const z = 0.4 + R(f, i + 30) * 0.9, p = (R(f, i) + t * z * 1.9) % 1, x = (p * 1.3 - 0.15) * W, y = ((R(f, i + 150) + p * 0.45) % 1.1) * H; c.globalAlpha = a * min(1, z); c.lineWidth = z * 2.4; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 18 * z, y - 7 * z); c.stroke(); }
    },
    iceSpikes(c, f, t) {   // crystals burst out of the ground, then shatter
      const br = f.dur - 0.28, s = f.s; if (t < br) { glow(c, f.x, f.y - 30, 88 * s, "#6cd0ff", 0.45); paint(c, "frost", f.x, f.y + 14, 46 * s * out(t / 0.1), t); rise(c, "spikes", f.x, f.y + 4, 128 * s, back(t / 0.16)); }
      else { const p = (t - br) / 0.28; c.globalAlpha = 1 - p * p; paint(c, "shatter", f.x, f.y - 46 * s, (105 + 65 * out(p)) * s, t, { ay: 0.5 }); }
    },
    // ---- Goro: Overdrive ----
    gears(c, f, t) { c.globalAlpha = fade(t, f.dur, 0.05, 0.5); glow(c, f.x, f.y - 55, 135, "#ff6a1a", 0.7); paint(c, "steam", f.x, f.y + 12, 120 + 110 * out(t / 0.5), t, { }); },   // the engine blows off steam behind him
    overdrive(c, f, t) {
      const a = fade(t, f.dur, 0.04, 0.4); if (t < 0.4) { c.globalAlpha = 1 - t / 0.4; paint(c, "quake", f.x, f.y + 18, 60 + 50 * out(t / 0.2), t); } c.globalAlpha = a; paint(c, "ground", f.x, f.y + 14, 82 * out(t / 0.18), t, { });
      if (t > 0.5 && t < 0.9) { const p = (t - 0.5) / 0.4; c.globalAlpha = 1 - p; paint(c, "impact", f.x, f.y - 50, 80 + 110 * out(p), t, { ay: 0.5 }); }
    },
    aura(c, u, t) { glow(c, u.x, u.y - 42, 62 + sin(t * 9) * 5, "#ff6a1a", 0.35); paint(c, "ground", u.x, u.y + 8, 34, t, { flip: Math.floor(t * 5) % 2 }); },   // Goro stays hot for the rest of the battle
    // ================= projectiles: shot[kind](c, p, t), drawn flying to +x =================
    shot: {
      fire(c, p, t) { glow(c, 0, 0, 50, "#ff6a1a", 0.6); paint(c, "comet", 0, 0, 52 + 3 * sin(t * 40), t, { ax: 0.82, ay: 0.5 }); },
      ice(c, p, t) { glow(c, 0, 0, 34, "#6cd0ff", 0.6); paint(c, "shard", 0, 0, 24, t, { ax: 0.75, ay: 0.5 }); },
      light(c, p, t) { glow(c, 0, 0, 34, "#b8f04a", 0.6); paint(c, "orb", 0, 8, 46, t, { ax: 0.9, ay: 0.45 }); },
      kunai(c, p, t) { glow(c, 0, 0, 30, "#a66bff", 0.5); c.rotate(0.42); paint(c, "kunai", 0, 0, 46, t, { ax: 0.7, ay: 0.35 }); },
      bullet(c) { streak(c, -30, 0, 0, 34, 2, "#9adfff88"); c.lineCap = "round"; for (const [w, col] of [[4, "#1b1510"], [2, "#d8b98a"]]) { c.lineWidth = w; c.strokeStyle = col; c.beginPath(); c.moveTo(-26, 0); c.lineTo(18, 0); c.stroke(); } c.lineWidth = 1; c.strokeStyle = "#1b1510"; c.fillStyle = "#f4f8ff"; for (const d of [-1, 1]) { c.beginPath(); c.moveTo(-16, 0); c.lineTo(-22, d * 5); c.lineTo(-32, d * 5); c.lineTo(-27, 0); c.closePath(); c.fill(); c.stroke(); } c.fillStyle = "#cfe0ea"; c.beginPath(); c.moveTo(27, 0); c.lineTo(17, -3.6); c.lineTo(17, 3.6); c.closePath(); c.fill(); c.stroke(); },   // the masked archer's arrow
      lance(c, p, t) { glow(c, 0, 0, 62, "#6cd0ff", 0.6); paint(c, "lance", 0, 0, 46, t, { ax: 0.75, ay: 0.5 }); },   // Yuki's Frost Needle
      fist(c, p, t) { glow(c, -40, 0, 56, "#ff7a1e", 0.7); paint(c, "fist", 0, 0, 54 + 2 * sin(t * 50), t, { ax: 0.75, ay: 0.5 }); },   // Goro's rocket arm
      blade(c, p, t) { glow(c, 0, 0, 46, "#4fc3f0", 0.4); paint(c, "airblade", 0, 0, 76, t, { ax: 0.8, ay: 0.5 }); },   // Renji's Gale Cut
    },
    // ================= hits =================
    fireBoom(c, f, t, k) {
      const s = f.s || 1; c.globalAlpha = 1 - k * k; glow(c, f.x, f.y, 70 * s * (1 - k), "#ffb12e", 0.9); c.translate(f.x, f.y); c.rotate((R(f, 1) - 0.5) * 1.4); c.scale(R(f, 2) > 0.5 ? 1 : -1, 1); paint(c, "boom", 0, 0, (44 + 62 * out(k * 1.6)) * s, t, { ay: 0.5 });
    },
    iceBreak(c, f, t, k) { c.globalAlpha = 1 - k * k; paint(c, "shatter", f.x, f.y, (42 + 46 * out(k * 1.5)) * (f.s || 1), t, { ay: 0.5 }); },
    lightPop(c, f, t, k) { c.globalAlpha = 1 - k * k; glow(c, f.x, f.y, 52 * (1 - k), "#b8f04a"); c.translate(f.x, f.y); c.rotate(k * 0.5); paint(c, "bloom", 0, 0, 36 + 50 * out(k * 1.5), t, { ay: 0.5 }); },
    spark(c, f, t, k) { c.globalAlpha = 1 - k; glow(c, f.x, f.y, 34, f.col); for (let i = 0; i < 6; i++) { const a = f.a + (R(f, i) - 0.5) * 2.4 + (i % 2 ? PI : 0); streak(c, f.x + cos(a) * 22 * out(k), f.y + sin(a) * 22 * out(k), a, 12 * (1 - k) + 3, 2, i % 2 ? "#ffffff" : f.col); } },
    cut(c, f, t) {   // every sword, claw and cleaver swing, in the fighter's colour (f.core: Miku's moon slash)
      swing(c, f.core ? "moon" : tint(f.col), f.x, f.y, 108 * (f.s || 1), f.a ?? -0.5, t, f.dir);
    },
    glint(c, f, t, k) { const r = 20 * sin(k * PI); glow(c, f.x, f.y, r * 1.3, "#ffe9b0", 0.8); streak(c, f.x, f.y, 0.5, r, 1.6, "#ffffff"); streak(c, f.x, f.y, 0.5 + PI / 2, r * 0.6, 1.6, "#ffffff"); },
    // the heroes' basic attacks: black ink, an edge in the hero's colour (f.col) and paper white
    inkLine(c, f, t) {
      const a = Math.atan2(f.y2 - f.y1, f.x2 - f.x1), L = Math.hypot(f.x2 - f.x1, f.y2 - f.y1) / 2, p = out(t / 0.08), q = 1 - span(t, 0.1, f.dur), x = (f.x1 + f.x2) / 2, y = (f.y1 + f.y2) / 2;
      streak(c, x, y, a, L * 1.1 * p, 7 * q, "#140d1c"); streak(c, x, y + 2, a, L * 1.02 * p, 4 * q, f.col); streak(c, x, y, a, L * p, 2 * q, "#fff4d8");
    },
    moonHit(c, f, t) {
      const q = 1 - span(t, 0.08, f.dur); glow(c, f.x, f.y, 46 * f.s * q, "#fff0c0", 0.8); swing(c, f.col === "#d8283c" ? "moon" : tint(f.col), f.x, f.y, 124 * f.s, f.a, t, f.dir);
      for (let i = 0; i < 6; i++) { const b = R(f, i) * TAU, d = (16 + 46 * R(f, i + 9)) * out(t / 0.2); streak(c, f.x + cos(b) * d, f.y + sin(b) * d, b, 10 * q, 1.8 * q, i % 2 ? "#140d1c" : f.col); }
    },
    moonFall(c, f, t) {   // the last cut falls from behind the target and breaks on the ground
      const p = out(t / 0.09), q = 1 - span(t, 0.16, f.dur), a = f.dir > 0 ? 1.05 : PI - 1.05, y = f.y - f.h;
      glow(c, f.x, y, 90 * q, "#fff0c0", 0.7 * (1 - span(t, 0, 0.3))); streak(c, f.x, y, a, 128 * p, 13 * q, "#140d1c"); streak(c, f.x + 3 * f.dir, y, a, 118 * p, 7 * q, f.col); streak(c, f.x, y, a, 112 * p, 3.4 * q, "#fff4d8");
      swing(c, f.col === "#d8283c" ? "moon" : tint(f.col), f.x, y, 176, 0.35, t, f.dir);
      VFX.crack(c, f, t);
    },
    // broken ground under the last hit
    crack(c, f, t) {
      const q = 1 - span(t, 0.18, f.dur), z = f.s || 1; c.translate(f.x, f.y); c.scale(z, z * 0.34);
      for (let i = 0; i < 14; i++) { const b = i / 14 * TAU + R(f, i) * 0.4, d = (24 + 62 * R(f, i + 20)) * out(t / 0.22); streak(c, cos(b) * d, sin(b) * d, b, (12 + 16 * R(f, i + 40)) * q, 4.5 * q, i % 3 ? "#140d1c" : f.col); }
    },
    // a kunai standing in the ground, waiting for the lightning
    stake(c, f, t) { c.globalAlpha = 1 - span(t, f.dur - 0.12, f.dur); glow(c, f.x, f.y - 12, 24, "#a66bff", 0.6 + 0.3 * sin(t * 40)); c.translate(f.x, f.y); c.rotate(PI / 2 + 0.42); paint(c, "kunai", 0, 0, 34, t, { ax: 0.95, ay: 0.4 }); },
    // power drawn into one point
    gather(c, f, t, k) {
      glow(c, f.x, f.y, 34 * k, f.col, 0.9);
      for (let i = 0; i < 12; i++) { const a = R(f, i) * TAU, p = cl(k * 1.5 - R(f, i + 20) * 0.5), d = (30 + 34 * R(f, i + 40)) * (1 - p * p); if (p > 0 && p < 1) streak(c, f.x + cos(a) * d, f.y + sin(a) * d, a, 7 * p + 2, 1.6, i % 3 ? f.col : "#fff8e0"); }
    },
    // something thrown that lands exactly when f.dur is over, on every screen; f.bow bends its path
    fly(c, f, t, k) {
      const x = f.x1 + (f.x2 - f.x1) * k, y = f.y1 + (f.y2 - f.y1) * k - sin(k * PI) * f.bow, a = Math.atan2(f.y2 - f.y1 - cos(k * PI) * PI * f.bow, f.x2 - f.x1);
      streak(c, x - cos(a) * 26, y - sin(a) * 26, a, 34 * min(1, k * 4), 2.6, f.col || "#fff8e0"); c.translate(x, y); c.rotate(a);
      if (f.s) c.scale(f.s, f.s);
      if (f.what === "cres") { VFX.shot.fire(c, f, t); c.rotate(t * 26 * Math.sign(f.bow)); paint(c, "moon", 0, 0, 84, t, { ay: 0.5 }); } else VFX.shot[f.what](c, f, t);
    },
    bash(c, f, t, k) { c.globalAlpha = 1 - k * k; glow(c, f.x, f.y, 60 * (1 - k), f.col); c.translate(f.x, f.y); c.rotate(R(f, 1) * 2); paint(c, "impact", 0, 0, (52 + 50 * out(t / 0.12)) * (f.s || 1), t, { ay: 0.5 }); },   // Iwao's shield, Goro's fist
    // ================= skills (30 Ki) =================
    shadowCut(c, f, t) {   // Miku: an X of shadow opens behind the blade
      const q = span(t, 0, f.dur); c.globalAlpha = (1 - q) * 0.8; paint(c, "smoke", f.x, f.y, 70 + 80 * out(q), t, { ay: 0.5 }); c.globalAlpha = 1 - span(t, 0.26, 0.55); glow(c, f.x, f.y, 70, "#8a3cff", 0.5); paint(c, "xcut", f.x, f.y, 70 + 95 * out(t / 0.1), t, { ay: 0.5 });
    },
    fanWave(c, f, t) {   // Kagari: the fan opens and throws a wall of fire across the field
      const p = span(t, 0.08, f.dur), o = fade(t, f.dur, 0.06, 0.28); c.globalAlpha = o; glow(c, f.x + f.dir * out(p) * 250, f.y, 130, "#ff5a1a", 0.5); c.translate(f.x, f.y); c.scale(f.dir, 1);
      for (const [lag, al, ph] of [[0.16, 0.35, 5], [0.07, 0.6, 3], [0, 1, 0]]) { const q = out(span(t, 0.08 + lag, f.dur + lag)); if (!q) continue; c.globalAlpha = o * al; c.save(); c.translate(20 + q * 270, 0); c.scale(0.62, 1); paint(c, "wave", 0, 0, 90 + q * 330, t, { ax: 0.9, ay: 0.5, ph }); c.restore(); }
    },
    wall(c, f, t) {   // Iwao: a shell of light locks in front of each ally
      const o = fade(t, f.dur, 0.06, 0.35), q = back(t / 0.22), hit = cl(1 - abs(t - 0.5) / 0.14); c.translate(f.x + f.dir * 14, f.y); c.scale(f.dir * (0.3 + 0.5 * q), 1); glow(c, 0, 0, 70, "#3fe0d0", o * (0.35 + hit * 0.5)); c.globalAlpha = o * 0.75; paint(c, "shield", 0, 0, 102 * (0.8 + 0.2 * q), t, { ay: 0.5 });
    },
    arc(c, f, t) { c.globalAlpha = fade(t, f.dur, 0.03, 0.15); const s = f.s || 1; bolt(c, f.x1, f.y1, f.x2, f.y2, 70 * s, t); bolt(c, f.x1, f.y1, f.x2, f.y2, 38 * s, t, 1); glow(c, f.x1, f.y1, 46 * s, "#b07aff", s); glow(c, f.x2, f.y2, 60 * s, "#b07aff", s); },
  };
})();
