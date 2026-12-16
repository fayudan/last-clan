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
  // sword arc: thick in the middle, sharp at both ends
  function crescent(c, x, y, r, a0, a1, w, col) {
    c.fillStyle = col; c.beginPath(); const n = 18;
    for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n, q = r + w * sin(PI * i / n) * 0.35; c.lineTo(x + cos(a) * q, y + sin(a) * q); }
    for (let i = n; i >= 0; i--) { const a = a0 + (a1 - a0) * i / n, q = r - w * sin(PI * i / n) * 0.65; c.lineTo(x + cos(a) * q, y + sin(a) * q); }
    c.fill();
  }
  // straight blade flash through (x, y)
  function streak(c, x, y, a, len, w, col) {
    const dx = cos(a), dy = sin(a); c.fillStyle = col; c.beginPath();
    c.moveTo(x - dx * len, y - dy * len); c.lineTo(x - dy * w, y + dx * w); c.lineTo(x + dx * len, y + dy * len); c.lineTo(x + dy * w, y - dx * w); c.fill();
  }
  function leaf(c, x, y, a, len, w, col) {
    c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = col; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(len * 0.45, -w, len, 0); c.quadraticCurveTo(len * 0.45, w, 0, 0); c.fill(); c.restore();
  }
  function flame(c, x, y, w, h, t, i) {
    for (const [s, col] of [[1, "#d4291a"], [0.74, "#ff7a1e"], [0.48, "#ffc93c"], [0.24, "#fff6c8"]]) {
      const W = w * s, H = h * s * (0.9 + 0.1 * sin(t * 19 + i * 2)), lean = sin(t * 13 + i * 1.7) * W * 0.35;
      c.fillStyle = col; c.beginPath(); c.moveTo(x - W / 2, y); c.bezierCurveTo(x - W * 0.75, y - H * 0.45, x - W * 0.1 + lean, y - H * 0.55, x + lean, y - H);
      c.bezierCurveTo(x + W * 0.2 + lean, y - H * 0.5, x + W * 0.75, y - H * 0.4, x + W / 2, y); c.quadraticCurveTo(x, y + W * 0.25, x - W / 2, y); c.fill();
    }
  }
  // jagged lightning with side branches; a new shape about 20 times a second
  function zap(c, f, x1, y1, x2, y2, w, sd, t, jit = 0.16) {
    const n = 9, st = sd + Math.floor(t * 20) * 31, L = Math.hypot(x2 - x1, y2 - y1), nx = -(y2 - y1) / L, ny = (x2 - x1) / L, p = [];
    for (let i = 0; i <= n; i++) { const o = i && i < n ? (R(f, st + i) - 0.5) * L * jit : 0; p.push([x1 + (x2 - x1) * i / n + nx * o, y1 + (y2 - y1) * i / n + ny * o]); }
    const line = (q, lw, col) => { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); for (const [x, y] of q) c.lineTo(x, y); c.stroke(); };
    c.lineJoin = "miter"; const br = [];
    for (let i = 2; i < n - 1; i += 2) { const [x, y] = p[i], a = Math.atan2(y2 - y1, x2 - x1) + (R(f, st + i + 40) - 0.5) * 2.2, l = L * 0.14; br.push([[x, y], [x + cos(a) * l * 0.5 + 4, y + sin(a) * l * 0.5], [x + cos(a) * l, y + sin(a) * l]]); }
    const ga = c.globalAlpha; c.globalAlpha = ga * 0.35; line(p, w * 4, "#7a3cff"); c.globalAlpha = ga; line(p, w * 1.9, "#b07aff"); for (const b of br) line(b, w * 0.8, "#b07aff"); line(p, w * 0.8, "#ffffff");
  }
  const ell = (c, x, y, r, a0 = 0, a1 = TAU) => { c.beginPath(); c.ellipse(x, y, r, r * 0.36, 0, a0, a1); c.stroke(); };
  function shard(c, x, y, a, len, w) {   // ice crystal: lit side and shaded side
    c.save(); c.translate(x, y); c.rotate(a); const p = (col, q) => { c.fillStyle = col; c.beginPath(); for (const [X, Y] of q) c.lineTo(X * w, -Y * len); c.closePath(); c.fill(); };
    p("#e9fbff", [[-0.5, 0], [-0.62, 0.62], [0, 1], [0.08, 0]]); p("#6cc4f2", [[0.08, 0], [0, 1], [0.6, 0.55], [0.5, 0]]); p("#b8ebff", [[-0.2, 0.05], [-0.24, 0.6], [0, 0.94], [0.1, 0.4]]);
    c.strokeStyle = "#2f7fb8"; c.lineWidth = 1; c.beginPath(); for (const [X, Y] of [[-0.5, 0], [-0.62, 0.62], [0, 1], [0.6, 0.55], [0.5, 0]]) c.lineTo(X * w, -Y * len); c.stroke(); c.restore();
  }
  function rock(c, x, y, w, h, i) {
    const lean = ((i * 37) % 10 - 5) * 0.03 * h, p = (col, q) => { c.fillStyle = col; c.beginPath(); for (const [X, Y] of q) c.lineTo(x + X * w + Y * lean, y - Y * h); c.closePath(); c.fill(); };
    p("#1d2027", [[-0.6, -0.03], [-0.5, 0.66], [-0.06, 1.05], [0.5, 0.6], [0.6, -0.03]]); p("#6f7784", [[-0.52, 0], [-0.43, 0.64], [-0.05, 0.99], [0.02, 0]]); p("#444b57", [[0.02, 0], [-0.05, 0.99], [0.43, 0.58], [0.52, 0]]); p("#a3acb8", [[-0.43, 0.64], [-0.05, 0.99], [-0.12, 0.6]]);
  }
  function gear(c, x, y, r, a, n, col, hub) {
    c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = col; c.strokeStyle = "#1a120c"; c.lineWidth = 2; c.beginPath();
    for (let i = 0; i < n; i++) { const s = TAU / n, b = i * s; for (const [o, q] of [[0, 0.8], [0.14, 1], [0.44, 1], [0.58, 0.8]]) c.lineTo(cos(b + o * s) * r * q, sin(b + o * s) * r * q); }
    c.closePath(); c.moveTo(r * 0.42, 0); c.arc(0, 0, r * 0.42, 0, TAU, true); c.fill(); c.stroke();
    c.strokeStyle = hub; c.lineWidth = r * 0.07; c.beginPath(); c.arc(0, 0, r * 0.6, 0, TAU); c.stroke(); c.restore();
  }

  return {
    glow, flame,
    // ---- Miku: Seal Awakening ----
    seal(c, f, t) {   // the Kurogane seal (a moon with a blade in it) burning on the ground
      const a = fade(t, f.dur), r = f.r * back(t / 0.3); c.globalAlpha = a; c.save(); c.translate(f.x, f.y); c.scale(1, 0.36);
      c.globalCompositeOperation = "lighter"; glow(c, 0, 0, r * 1.5, "#ffb02e", 0.5); c.strokeStyle = "#ffd76a"; c.lineWidth = f.r * 0.05;
      for (const q of [1, 0.86]) { c.beginPath(); c.arc(0, 0, r * q, 0, TAU); c.stroke(); }
      c.rotate(t * 1.6); for (let i = 0; i < 12; i++) { c.rotate(TAU / 12); c.beginPath(); c.moveTo(r * 0.88, 0); c.lineTo(r * 0.98, r * 0.05); c.moveTo(r * 0.94, -r * 0.06); c.lineTo(r * 0.94, r * 0.08); c.stroke(); }
      c.rotate(-t * 3.2); c.strokeStyle = "#e8394a"; c.beginPath(); for (let i = 0; i < 3; i++) c.lineTo(cos(i * TAU / 3) * r * 0.84, sin(i * TAU / 3) * r * 0.84); c.closePath(); c.stroke(); c.beginPath(); for (let i = 0; i < 3; i++) c.lineTo(-cos(i * TAU / 3) * r * 0.84, -sin(i * TAU / 3) * r * 0.84); c.closePath(); c.stroke(); c.rotate(t * 1.6);
      crescent(c, 0, 0, r * 0.36, 0.7, TAU - 0.7, r * 0.2, "#fff0b8"); streak(c, 0, 0, -PI / 2, r * 0.5, r * 0.06, "#fff0b8"); c.restore();
    },
    ki(c, f, t) {   // golden ki licking up around a buffed ally
      c.globalAlpha = fade(t, f.dur); c.globalCompositeOperation = "lighter"; glow(c, f.x, f.y - 40, 62, "#ffb02e", 0.45);
      for (let i = 0; i < 9; i++) { const p = (t * (1.1 + R(f, i) * 0.8) + R(f, i + 9)) % 1, x = f.x + (R(f, i + 20) - 0.5) * 54, h = 26 + R(f, i + 30) * 30; c.globalAlpha = fade(t, f.dur) * sin(p * PI) * 0.85; streak(c, x, f.y - 8 - p * 88, -PI / 2, h / 2, 2.2, i % 3 ? "#ffd76a" : "#fff6d0"); }
    },
    vanish(c, f, t, k) {   // shadow smoke left behind by a teleport
      for (let i = 0; i < 12; i++) { const a = R(f, i) * TAU, d = out(k) * (14 + R(f, i + 12) * 34); c.globalAlpha = (1 - k) * 0.8; c.fillStyle = i % 3 ? "#17121f" : "#5b2a86"; c.beginPath(); c.arc(f.x + cos(a) * d * 0.7, f.y - 44 + sin(a) * d - k * 16, (15 - R(f, i + 24) * 8) * (1 - k * 0.6), 0, TAU); c.fill(); }
    },
    moonCut(c, f, t) {   // three black-gold cuts, then one line across the whole screen
      const d = f.dir; [[-0.75, 0], [0.6, 0.1], [-0.15, 0.2]].forEach(([a, at], i) => {
        const p = span(t, at, at + 0.11), o = 1 - span(t, at + 0.16, at + 0.42); if (t < at || o <= 0) return;
        c.save(); c.globalAlpha = o; c.translate(f.x, f.y); c.scale(d, 1); c.rotate(a); const r = 52 + i * 8, e = -1.9 + 3.8 * out(p);
        c.globalAlpha = o * 0.5; crescent(c, -12, 0, r, -1.9, e, 40, "#8a3cff"); c.globalAlpha = o; crescent(c, -12, 0, r, -1.9, e, 27, "#ffc93c"); crescent(c, -12, 0, r - 2, -1.8, e, 17, "#140d1c"); crescent(c, -12, 0, r + 4, -1.6, e, 5, "#fffbe6"); c.restore();
      });
      if (t > 0.32) { const p = t - 0.32, o = 1 - span(p, 0.12, 0.45), L = B.W * 1.4 * out(p / 0.08), a = -0.32 * d; c.globalAlpha = o; streak(c, f.x, f.y, a, L, 11 * o, "#ffc93c"); streak(c, f.x, f.y, a, L, 6 * o, "#140d1c"); streak(c, f.x, f.y, a, L * 0.9, 2 * o, "#ffffff"); glow(c, f.x, f.y, 90 * o, "#ffd76a", 0.9); }
      for (let i = 0; i < 16; i++) { const p = span(t, 0.1 + R(f, i) * 0.25, f.dur), a = R(f, i + 16) * TAU, q = out(p) * (40 + R(f, i + 32) * 90); if (!p) continue; c.globalAlpha = 1 - p; leaf(c, f.x + cos(a) * q, f.y + sin(a) * q * 0.8 + p * p * 46, a + t * 6, 11, 4, i % 2 ? "#e8394a" : "#ff8c9a"); }
    },
    // ---- Kagari: Phoenix Awakening ----
    phoenix(c, f, t) {
      const b = cl(t / 0.3), p = Math.pow(span(t, 0.22, f.hit), 1.5), q = 1 - p, cx = (f.x0 + f.x1) / 2, cy = min(f.y0, f.y1) - 120; if (t >= f.hit) return;
      const X = q * q * f.x0 + 2 * q * p * cx + p * p * f.x1, Y = q * q * f.y0 + 2 * q * p * cy + p * p * f.y1, ang = Math.atan2(2 * q * (cy - f.y0) + 2 * p * (f.y1 - cy), 2 * q * (cx - f.x0) + 2 * p * (f.x1 - cx)), S = (0.35 + 0.65 * back(b)) * 1.15, fl = sin(t * 15);
      glow(c, X, Y, 130 * S, "#ff6a1a", 0.75);
      c.save(); c.translate(X, Y); c.rotate(ang); c.scale(S, S * f.dir);
      for (let i = -2; i <= 2; i++) { const w = sin(t * 12 + i) * 7; for (const [l, th, col] of [[104, 9, "#c81e1e"], [84, 6, "#ff7a1e"], [58, 3, "#ffd75a"]]) { c.fillStyle = col; c.beginPath(); c.moveTo(-14, i * 2); c.bezierCurveTo(-40, i * 9 - th + w, -70, i * 15 + w * 1.6, -14 - l, i * 17 + w * 2); c.bezierCurveTo(-66, i * 13 + th + w, -40, i * 7 + th + w, -14, i * 2 + 3); c.fill(); } }
      for (const s of [1, -1]) for (const [k, col] of [[1, "#b3161c"], [0.82, "#f04a1a"], [0.62, "#ff9a2a"], [0.38, "#ffe27a"]])   // wings: far one first, four layers of feathers
        for (let i = 0; i < 8; i++) { const sp = (0.5 + i * 0.19) + fl * 0.34 * (1 - i * 0.05); leaf(c, 10 - i * 3.4, -s * 5, -s * (PI * 0.36 + sp * 0.62), (92 - i * 6.5) * k * (s > 0 ? 1 : 0.8), 11 * k, col); }
      for (const [k, col] of [[1, "#f04a1a"], [0.72, "#ffa52e"], [0.42, "#fff0a8"]]) { c.fillStyle = col; c.beginPath(); c.moveTo(-26 * k, 0); c.quadraticCurveTo(0, -15 * k, 26, -5 * k); c.quadraticCurveTo(30, 0, 26, 5 * k); c.quadraticCurveTo(0, 15 * k, -26 * k, 0); c.fill(); }
      for (const [k, col] of [[1, "#d8321a"], [0.8, "#ff8a2a"], [0.55, "#ffd75a"]]) { c.fillStyle = col; c.beginPath(); c.moveTo(18, -7 * k); c.quadraticCurveTo(30, -14 * k, 40, -6 * k); c.quadraticCurveTo(50, -3, 56, 5); c.quadraticCurveTo(44, 3, 38, 4 * k); c.quadraticCurveTo(28, 8 * k, 18, 6 * k); c.fill(); }   // head runs into a hooked beak
      c.fillStyle = "#3a0606"; c.beginPath(); c.moveTo(31, -6.5); c.lineTo(40, -2.5); c.quadraticCurveTo(34, -1, 31, -6.5); c.fill(); c.fillStyle = "#fffbe0"; c.beginPath(); c.arc(35.5, -3.6, 1.1, 0, TAU); c.fill();
      for (let i = 0; i < 3; i++) leaf(c, 27, -9, -2.1 - i * 0.35 + fl * 0.1, 22 - i * 3, 3, "#ffc93c"); c.restore();
      if (B.parts.length < 160) for (let i = 0; i < 2; i++) B.parts.push({ x: X - cos(ang) * 50 + R(f, t * 900 + i) * 20 - 10, y: Y - sin(ang) * 50 + R(f, t * 700 + i) * 20 - 10, vx: -50 * cos(ang), vy: -20, life: 0.55, t: 0, color: i ? "#ffc93c" : "#ff6a1a", r: 2.5, g: -30 });
    },
    firePillar(c, f, t) {
      const a = fade(t, f.dur, 0.05, 0.4), g = back(t / 0.18) * (0.4 + 0.6 * a); c.globalAlpha = a; glow(c, f.x, f.y - 50, 150 * f.s, "#ff5a1a", 0.8);
      const ring = out(t / 0.5) * 120 * f.s; c.strokeStyle = "#ff9a2a"; c.lineWidth = 7 * (1 - cl(t / 0.6)) + 0.1; ell(c, f.x, f.y, ring);
      for (const i of [0, 4, 1, 3, 2]) flame(c, f.x + (i - 2) * 17 * f.s, f.y + 3 - abs(i - 2) * 3, 38 * f.s, (165 - abs(i - 2) * 42) * f.s * g, t, i);
      for (let i = 0; i < 7; i++) { const p = span(t, 0.1 + i * 0.03, f.dur), x = f.x + (R(f, i) - 0.5) * 150 * f.s * out(p) + sin(t * 5 + i) * 8, y = f.y - 110 * f.s * out(p * 1.6) + p * p * 70; c.globalAlpha = a * (1 - p * 0.5); leaf(c, x, y, sin(t * 4 + i) + 1.2, 18, 5, i % 2 ? "#ff7a1e" : "#ffc93c"); }
    },
    // ---- Iwao: Like a Mountain ----
    mountain(c, f, t) {   // a stone ridge tears out of the ground behind him
      const a = fade(t, f.dur, 0.06, 0.4); c.globalAlpha = a; glow(c, f.x, f.y - 60, 150, "#3fe0d0", 0.4);
      for (const [i, dx, h, w] of [[0, 0, 178, 62], [1, -44, 128, 50], [2, 46, 138, 50], [3, -78, 76, 40], [4, 80, 84, 40]]) rock(c, f.x + dx, f.y - 14 + i, w, h * back(span(t, i * 0.05, i * 0.05 + 0.22)), i + 3);
      c.globalAlpha = a * (0.6 + 0.4 * sin(t * 14)); c.strokeStyle = "#5ff5e6"; c.lineWidth = 2; for (const [dx, h] of [[0, 120], [-44, 80], [46, 88]]) { c.beginPath(); c.moveTo(f.x + dx, f.y - 22); c.lineTo(f.x + dx - 5, f.y - 22 - h * 0.35); c.lineTo(f.x + dx + 4, f.y - 22 - h * 0.6); c.lineTo(f.x + dx - 2, f.y - 22 - h); c.stroke(); }
    },
    stomp(c, f, t) {
      const a = fade(t, f.dur, 0.02, 0.5);
      for (const d of [0, 0.12]) { const p = span(t, d, d + 0.6); c.globalAlpha = 1 - p; c.strokeStyle = d ? "#5ff5e6" : "#e6d2a8"; c.lineWidth = 9 * (1 - p) + 0.1; ell(c, f.x, f.y, 20 + out(p) * 210); }
      c.globalAlpha = a; c.lineWidth = 2.5; for (let i = 0; i < 9; i++) { const an = i * TAU / 9 + R(f, i) * 0.4, L = (50 + R(f, i + 9) * 60) * out(t / 0.15); c.strokeStyle = "#0e1014"; c.beginPath(); c.moveTo(f.x, f.y); for (let j = 1; j < 5; j++) c.lineTo(f.x + cos(an) * L * j / 4 + (R(f, i * 5 + j) - 0.5) * 14, f.y + (sin(an) * L * j / 4) * 0.36); c.stroke(); }
      for (let i = 0; i < 12; i++) { const p = cl(t / 0.75), an = PI + R(f, i + 50) * PI, v = 60 + R(f, i + 60) * 90; c.globalAlpha = 1 - p * p; rock(c, f.x + cos(an) * v * p, f.y - (v * 1.5 * p - 190 * p * p) * 0.9, 12, 11, i); }
      for (let i = 0; i < 10; i++) { const p = cl(t / 0.8), s = i % 2 ? 1 : -1; c.globalAlpha = 0.35 * (1 - p); c.fillStyle = "#cdbb98"; c.beginPath(); c.arc(f.x + s * out(p) * (30 + i * 13), f.y - R(f, i) * 12 - p * 14, 10 + p * 14, 0, TAU); c.fill(); }
    },
    taunt(c, f, t) {   // a red chain of will drags each enemy's eyes to him
      const p = out(t / 0.25), o = fade(t, f.dur, 0.05, 0.3), n = Math.max(6, Math.round(Math.hypot(f.x2 - f.x1, f.y2 - f.y1) / 15)), a = Math.atan2(f.y2 - f.y1, f.x2 - f.x1); c.globalAlpha = o;
      for (let i = 0; i < n * p; i++) { const k = i / n, w = sin(k * PI) * sin(t * 20 + k * 9) * 5; c.save(); c.translate(f.x1 + (f.x2 - f.x1) * k, f.y1 + (f.y2 - f.y1) * k + w); c.rotate(a); c.lineWidth = 4; c.strokeStyle = "#2a0808"; for (let j = 0; j < 2; j++) { c.beginPath(); c.ellipse(0, 0, 9, i % 2 ? 2 : 5, 0, 0, TAU); c.stroke(); c.lineWidth = 2; c.strokeStyle = "#ff5040"; } c.restore(); }
      const s = 1 + 0.12 * sin(t * 18), r = 25 * s * (2 - p); c.strokeStyle = "#ff3b30"; c.lineWidth = 3; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(f.x2, f.y2, r, i * PI / 2 + 0.3 + t * 2, i * PI / 2 + 1.27 + t * 2); c.stroke(); }
    },
    // ---- Hotaru: Thousand Fireflies ----
    swarm(c, f, t) {   // the swarm spirals out of her hands and splits towards every ally
      const n = 84; for (let i = 0; i < n; i++) {
        const to = f.to[i % f.to.length], d = R(f, i) * 0.25, p = span(t, 0.3 + d, 0.75 + d), e = p * p * (3 - 2 * p), an = t * (3 + R(f, i + 100) * 3) + i * 2.4, r = min(t * 200, 34 + R(f, i + 200) * 62) * (1 - e * 0.55);
        const x = f.x + (to[0] - f.x) * e + cos(an) * r, y = f.y - 6 + (to[1] - 44 - f.y) * e + sin(an) * r * 0.6, tw = 0.55 + 0.45 * sin(t * 16 + i * 3);
        c.globalAlpha = fade(t, f.dur, 0.2, 0.45) * tw; glow(c, x, y, 8 + (i % 3) * 3, i % 4 ? "#c8f04a" : "#fff3a0"); c.fillStyle = "#fffff0"; c.beginPath(); c.arc(x, y, 1.3, 0, TAU); c.fill();
      }
    },
    lotus(c, f, t) {   // a flower of light opens under each healed ally
      const a = fade(t, f.dur, 0.1, 0.4), o = back(t / 0.35); c.globalAlpha = a; c.globalCompositeOperation = "lighter"; glow(c, f.x, f.y, 58, "#a8e83a", 0.7);
      for (const [n, len, w, col, off] of [[8, 50, 24, "#4f9a2a88", 0], [8, 38, 19, "#8fd84a88", 0.39], [6, 24, 14, "#f4ffc0aa", 0]]) for (let i = 0; i < n; i++) { const an = i * TAU / n + off + t * 0.5; c.save(); c.translate(f.x, f.y); c.scale(1, 0.4); leaf(c, 0, 0, an, len * o, w * o, col); c.restore(); }
    },
    lightPillar(c, f, t) {
      const a = fade(t, f.dur, 0.12, 0.45), w = 30 * out(t / 0.2), g = c.createLinearGradient(0, f.y, 0, f.y - 190); g.addColorStop(0, "#d6ff6a99"); g.addColorStop(0.5, "#e8ffa055"); g.addColorStop(1, "#d6ff6a00");
      c.globalAlpha = a * 0.8; c.globalCompositeOperation = "lighter"; c.fillStyle = g; c.beginPath(); c.moveTo(f.x - w, f.y); c.lineTo(f.x - w * 0.8, f.y - 190); c.lineTo(f.x + w * 0.8, f.y - 190); c.lineTo(f.x + w, f.y); c.ellipse(f.x, f.y, w, w * 0.36, 0, 0, PI); c.fill();
      for (let i = 0; i < 7; i++) { const p = (t * 0.9 + R(f, i)) % 1; c.globalAlpha = a * sin(p * PI); const x = f.x + (R(f, i + 7) - 0.5) * 50, y = f.y - p * 130; c.fillStyle = "#f4ffc0"; c.fillRect(x - 1.5, y - 5, 3, 10); c.fillRect(x - 5, y - 1.5, 10, 3); }
    },
    // ---- Shiden: Storm Web ----
    stormSky(c, f, t) {
      const a = fade(t, f.dur, 0.2, 0.4); c.globalAlpha = a; const g = c.createLinearGradient(0, f.y - 60, 0, f.y + 130); g.addColorStop(0, "#1a0c33f0"); g.addColorStop(1, "#1a0c3300"); c.fillStyle = g; c.fillRect(-20, f.y - 60, B.W + 40, 190);
      const n = 15; for (const [dy, col, s] of [[8, "#150a28", 1.1], [-2, "#33205c", 1], [-14, "#5a3a96", 0.8]]) for (let i = 0; i < n; i++) { c.fillStyle = col; c.beginPath(); c.ellipse((i + 0.5) / n * B.W + sin(t * 1.5 + i) * 8, f.y + dy + R(f, i) * 18, 34 * s, 20 * s, 0, 0, TAU); c.fill(); }
      if (sin(t * 37) > 0.4) glow(c, R(f, Math.floor(t * 12)) * B.W, f.y, 110, "#b07aff", 0.8);
      if (t < 0.5) { c.globalAlpha = a; zap(c, f, f.hx, f.hy, f.hx + 20, f.y + 10, 2.4, 5, t); glow(c, f.hx, f.hy, 46, "#b07aff", 0.9); }
    },
    strike(c, f, t, k) {
      const o = 1 - span(t, 0.16, f.dur); c.globalAlpha = o; glow(c, f.x, f.y - 30, 95, "#9a5aff", 0.8); if (t < 0.3) zap(c, f, f.x + (R(f, 1) - 0.5) * 60, f.top, f.x, f.y, 4.2, 9, t);
      c.strokeStyle = "#d9c2ff"; c.lineWidth = 4 * (1 - k) + 0.1; ell(c, f.x, f.y, 12 + out(k) * 52); for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + R(f, i), r = 18 + k * 34; c.lineWidth = 1.8; c.strokeStyle = "#e9dcff"; c.beginPath(); c.moveTo(f.x + cos(a) * r * 0.5, f.y + sin(a) * r * 0.2); c.lineTo(f.x + cos(a + 0.25) * r * 0.8, f.y + sin(a + 0.25) * r * 0.3 - 5); c.lineTo(f.x + cos(a) * r * 1.2, f.y + sin(a) * r * 0.42); c.stroke(); }
    },
    web(c, f, t) {   // currents jump between every enemy
      c.globalAlpha = fade(t, f.dur, 0.04, 0.3); const p = f.pts; if (p.length === 1) for (let i = 0; i < 5; i++) { const a = i * TAU / 5 + t * 2; zap(c, f, p[0][0], p[0][1], p[0][0] + cos(a) * 58, p[0][1] + sin(a) * 58, 1.6, i * 70, t, 0.3); }
      for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) zap(c, f, p[i][0], p[i][1], p[j][0], p[j][1], 1.7, i * 70 + j * 7, t, 0.22); for (const [x, y] of p) glow(c, x, y, 40, "#b07aff", 0.8);
    },
    // ---- Renji: Tempest Dance ----
    dash(c, f, t, k) {   // speed lines along one pass through the enemy line
      const a = Math.atan2(f.y2 - f.y1, f.x2 - f.x1), L = Math.hypot(f.x2 - f.x1, f.y2 - f.y1) / 2, mx = (f.x1 + f.x2) / 2, my = (f.y1 + f.y2) / 2;
      for (let i = -3; i <= 3; i++) { c.globalAlpha = (1 - k) * (1 - abs(i) * 0.16); streak(c, mx - sin(a) * i * 9, my + cos(a) * i * 9, a, L * (1.15 - abs(i) * 0.12), (i ? 2 : 6) * (1 - k), i ? "#8fe6ff" : "#ffffff"); }
    },
    gale(c, f, t) {
      const o = 1 - span(t, 0.12, f.dur), e = -2 + 4 * out(t / 0.12); c.save(); c.translate(f.x, f.y); c.scale(f.dir, 1); c.rotate(f.a); const r = 44 + t * 40;
      c.globalAlpha = o * 0.45; crescent(c, -8, 0, r + 6, -2, e, 36, "#2f9fd8"); c.globalAlpha = o; crescent(c, -8, 0, r, -2, e, 22, "#8fe6ff"); crescent(c, -8, 0, r + 2, -1.8, e, 9, "#ffffff"); c.restore();
    },
    tornado(c, f, t) {
      const a = fade(t, f.dur, 0.12, 0.35), g = out(t / 0.25), H = 210 * g; c.lineCap = "round"; glow(c, f.x, f.y - 70, 130 * g, "#4fc3f0", 0.5 * a);
      for (let i = 0; i < 16; i++) { const p = i / 15, y = f.y - p * H, r = (16 + p * 74) * g * (1 + 0.08 * sin(t * 9 + i)), x = f.x + sin(t * 5 + p * 4) * 11 * p, s = t * (15 - p * 5) + i * 1.3; c.globalAlpha = a * 0.9; for (const [o, len, w, col] of [[0, 2.4, 7, "#3aa6da"], [0.25, 1.9, 3.5, "#a8eeff"], [3.2, 1.7, 5, "#2b86bb"], [3.5, 1.1, 1.8, "#ffffff"]]) { c.strokeStyle = col; c.lineWidth = w * (0.5 + p * 0.6); c.beginPath(); c.ellipse(x, y, r, r * 0.27, 0, s + o, s + o + len); c.stroke(); } }
      for (let i = 0; i < 12; i++) { const p = (t * 1.2 + R(f, i)) % 1, an = t * 9 + i * 2, r = 30 + p * 80; c.globalAlpha = a; leaf(c, f.x + cos(an) * r, f.y - p * H + sin(an) * r * 0.27, an, 10, 3.5, i % 3 ? "#9fe8a8" : "#e8fbff"); }
      c.strokeStyle = "#c8f4ff"; c.globalAlpha = a * 0.7; c.lineWidth = 3; ell(c, f.x, f.y, 40 + (t * 160) % 70);
    },
    // ---- Yuki: Blizzard ----
    blizzard(c, f, t) {
      const a = fade(t, f.dur, 0.25, 0.45), W = B.W, H = B.H; c.globalAlpha = a * 0.3; c.fillStyle = "#a8dcff"; c.fillRect(-20, -20, W + 40, H + 40); c.lineCap = "round";
      for (let i = 0; i < 7; i++) { const x = ((R(f, i) + t * 1.5 * (0.6 + R(f, i + 7))) % 1.4 - 0.2) * W, y = H * (0.2 + R(f, i + 14) * 0.65); glow(c, f.dir > 0 ? x : W - x, y, 95, "#d8f2ff", a * 0.4); }
      for (let i = 0; i < 110; i++) { const z = 0.4 + R(f, i + 30) * 0.9, p = (R(f, i) + t * z * 1.9) % 1, x = (p * 1.3 - 0.15) * W, y = ((R(f, i + 150) + p * 0.45) % 1.1) * H, X = f.dir > 0 ? x : W - x; c.globalAlpha = a * min(1, z); c.strokeStyle = i % 3 ? "#ffffff" : "#b8e8ff"; c.lineWidth = z * 2.4; c.beginPath(); c.moveTo(X, y); c.lineTo(X - f.dir * 18 * z, y - 7 * z); c.stroke(); }
      for (let i = 0; i < 9; i++) { const p = (i / 9 + R(f, 300) + t * 0.6) % 1, x = f.dir > 0 ? p * W : W - p * W, y = (((i * 4) % 9) / 9 * 0.8 + p * 0.25) * H, r = 5 + R(f, i + 320) * 6; c.save(); c.translate(x, y); c.rotate(t * 2 + i); c.globalAlpha = a; c.strokeStyle = "#ffffff"; c.lineWidth = 1.4; for (let j = 0; j < 6; j++) { c.rotate(TAU / 6); c.beginPath(); c.moveTo(0, 0); c.lineTo(r, 0); c.moveTo(r * 0.55, 0); c.lineTo(r * 0.8, r * 0.28); c.moveTo(r * 0.55, 0); c.lineTo(r * 0.8, -r * 0.28); c.stroke(); } c.restore(); }
    },
    iceSpikes(c, f, t) {   // crystals burst out of the ground, then shatter
      const br = f.dur - 0.28, s = f.s, N = [[-0.62, 58, 17, -30], [0.6, 62, 17, 28], [-0.3, 92, 21, -14], [0.32, 86, 20, 15], [0, 116, 25, 0], [-0.9, 36, 13, -38], [0.88, 34, 13, 38]];
      if (t < br) { glow(c, f.x, f.y - 30, 88 * s, "#6cd0ff", 0.65); c.strokeStyle = "#e8fbff"; c.globalAlpha = 1 - cl(t / 0.4); c.lineWidth = 4; ell(c, f.x, f.y, out(t / 0.4) * 70 * s); c.globalAlpha = 0.92; N.forEach(([a, h, w, dx], i) => shard(c, f.x + dx * s * 0.8, f.y + 3 + abs(a) * 3, a, h * s * back(span(t, i * 0.02, i * 0.02 + 0.16)), w * s)); }
      else { const p = (t - br) / 0.28; c.globalAlpha = 1 - p; glow(c, f.x, f.y - 45, 80 * s, "#dff6ff", 0.8); for (let i = 0; i < 16; i++) { const an = R(f, i) * TAU, d = out(p) * (30 + R(f, i + 16) * 62) * s; shard(c, f.x + cos(an) * d, f.y - 45 * s + sin(an) * d + p * p * 26, an + p * 5, (10 + R(f, i + 32) * 14) * s, 7 * s); } }
    },
    // ---- Goro: Overdrive ----
    gears(c, f, t) {
      const a = fade(t, f.dur, 0.12, 0.35), g = back(t / 0.3), v = t * t * 5 + t * 2; c.globalAlpha = a; glow(c, f.x, f.y - 55, 135, "#ff6a1a", 0.8);
      gear(c, f.x - 2, f.y - 62, 70 * g, v, 12, "#6b4a30", "#ff8a2a"); gear(c, f.x - 66, f.y - 104, 32 * g, -v * 2.2, 9, "#8d99a6", "#ffc93c"); gear(c, f.x + 62, f.y - 112, 27 * g, -v * 2.6, 8, "#8d99a6", "#ffc93c");
    },
    overdrive(c, f, t) {
      const a = fade(t, f.dur, 0.04, 0.4); for (const d of [0.15, 0.5]) { const p = span(t, d, d + 0.45); if (!p) continue; c.globalAlpha = 1 - p; c.strokeStyle = "#ff8a2a"; c.lineWidth = 8 * (1 - p) + 0.1; ell(c, f.x, f.y, 18 + out(p) * 120); }
      c.globalAlpha = a; for (const s of [-1, 1]) for (let i = 0; i < 2; i++) flame(c, f.x + s * (34 + i * 15), f.y + 2, 18 - i * 4, (66 - i * 22) * out(t / 0.15) * (0.8 + 0.2 * sin(t * 30 + i)), t, i + s);
      for (let i = 0; i < 18; i++) { const s = i % 2 ? 1 : -1, p = (t * 1.5 + R(f, i)) % 1; c.globalAlpha = a * 0.5 * (1 - p); c.fillStyle = "#f2ece4"; c.beginPath(); c.arc(f.x + s * (16 + out(p) * 74), f.y - 88 - p * 34 + R(f, i + 20) * 18, 5 + p * 17, 0, TAU); c.fill(); }   // steam vents
      for (let i = 0; i < 14; i++) { const p = (t * 1.8 + R(f, i + 50)) % 1, an = -PI / 2 + (R(f, i + 70) - 0.5) * 2.6; c.globalAlpha = a * (1 - p); streak(c, f.x + cos(an) * p * 105, f.y - 60 + sin(an) * p * 105, an, 9, 1.8, "#ffd76a"); }
    },
    aura(c, u, t) {   // Goro stays hot for the rest of the battle
      glow(c, u.x, u.y - 42, 62 + sin(t * 9) * 5, "#ff6a1a", 0.4); for (let i = 0; i < 3; i++) flame(c, u.x + (i - 1) * 19, u.y + 2, 13, 25 + 7 * sin(t * 11 + i * 2), t, i);
    },
    // ================= projectiles: shot[kind](c, p, t), drawn flying to +x =================
    shot: {
      fire(c, p, t) {   // a rolling fireball with a tail of flame
        glow(c, 0, 0, 56, "#ff6a1a", 0.9); c.scale(1.35, 1.35);
        for (const [k, col] of [[1, "#c81e1e"], [0.78, "#ff6a1a"], [0.54, "#ffb12e"], [0.3, "#fff3b8"]]) {
          const R0 = 15 * k; c.fillStyle = col; c.beginPath(); c.arc(0, 0, R0, -PI / 2, PI / 2);
          for (const [x, y] of [[-20, 0.75], [-12, 0.42], [-46, 0.1], [-14, -0.35], [-28, -0.7]]) { c.lineTo(x * k + 5 * sin(t * 40 + y * 9) * k, y * R0 + 2 * sin(t * 33 + x)); c.lineTo((x * 0.35) * k, (y - 0.22) * R0); }
          c.closePath(); c.fill();
        }
        crescent(c, 0, 0, 8, t * 22, t * 22 + 2.4, 5, "#fffbe0");
      },
      ice(c, p, t) { glow(c, 0, 0, 34, "#6cd0ff", 0.9); for (let i = 1; i < 4; i++) { c.globalAlpha = 0.5 - i * 0.13; shard(c, -i * 13, sin(t * 30 + i) * 3, PI / 2, 18, 8); } c.globalAlpha = 1; shard(c, -12, 0, PI / 2, 34, 14); },
      light(c, p, t) { glow(c, 0, 0, 40, "#b8f04a", 0.9); for (let i = 0; i < 5; i++) { const a = t * 14 + i * TAU / 5; glow(c, cos(a) * 11 - i * 4, sin(a) * 9, 9, "#f4ffa0", 0.9); } c.fillStyle = "#fffff0"; c.beginPath(); c.arc(0, 0, 5, 0, TAU); c.fill(); const w = 8 + 5 * sin(t * 60); leaf(c, 0, 0, -2, 15, w * 0.5, "#eaffb0cc"); leaf(c, 0, 0, 2, 15, w * 0.5, "#eaffb0cc"); },
      kunai(c, p, t) {
        glow(c, 0, 0, 30, "#a66bff", 0.8); c.globalAlpha = 0.8; streak(c, -24, 0, 0, 26, 3, "#b98aff"); c.globalAlpha = 1; if (p.src && p.src.kind === "shiden") zap(c, p, -38, 0, 8, 0, 1.1, 3, t, 0.3);
        c.fillStyle = "#1a1424"; c.fillRect(-13, -1.5, 9, 3); c.strokeStyle = "#1a1424"; c.lineWidth = 2; c.beginPath(); c.arc(-15, 0, 3, 0, TAU); c.stroke(); c.fillStyle = "#e6ecf5"; c.beginPath(); c.moveTo(-4, -4.5); c.lineTo(15, 0); c.lineTo(-4, 0); c.fill(); c.fillStyle = "#8d99a6"; c.beginPath(); c.moveTo(-4, 4.5); c.lineTo(15, 0); c.lineTo(-4, 0); c.fill();
      },
      bullet(c) { glow(c, 0, 0, 20, "#ffb02e", 0.9); streak(c, -16, 0, 0, 24, 2.4, "#ffc93c"); c.fillStyle = "#fff8d8"; c.beginPath(); c.ellipse(4, 0, 5, 2, 0, 0, TAU); c.fill(); },
      lance(c, p, t) {   // Yuki's Frost Needle
        glow(c, 0, 0, 62, "#6cd0ff", 0.9); for (let i = 0; i < 3; i++) { const x = -18 - ((t * 5 + i / 3) % 1) * 62; c.globalAlpha = cl(1 + x / 85); c.strokeStyle = "#c8f2ff"; c.lineWidth = 2; c.beginPath(); c.ellipse(x, 0, 5, 14, 0, 0, TAU); c.stroke(); }
        c.globalAlpha = 0.7; streak(c, -50, 0, 0, 60, 5, "#a8e6ff"); c.globalAlpha = 1; for (const y of [-7, 7]) shard(c, -26, y, PI / 2 + y * 0.02, 34, 9); shard(c, -34, 0, PI / 2, 80, 20);
      },
      fist(c, p, t) {   // Goro's rocket arm
        glow(c, -26, 0, 60, "#ff7a1e", 0.9); c.save(); c.rotate(-PI / 2); flame(c, 0, -22, 22, 62, t, 1); c.restore();
        const b = (x, y, w, h, q, col) => { c.fillStyle = col; ART.rr(c, x, y, w, h, q); c.fill(); c.strokeStyle = "#15171c"; c.lineWidth = 2; c.stroke(); };
        b(-30, -11, 26, 22, 4, "#59626e"); b(-26, -11, 6, 22, 2, "#ff9a3a"); b(-8, -15, 24, 30, 6, "#7d8896"); for (let i = 0; i < 4; i++) b(9, -15 + i * 7.5, 15, 7.5, 3, i ? "#a3adb9" : "#c3ccd6"); b(-1, 7, 17, 8, 4, "#8d98a5"); c.fillStyle = "#ffffff88"; c.fillRect(-4, -12, 11, 3);
      },
      blade(c, p, t) { c.globalAlpha = 0.4; crescent(c, -36, 0, 34, -1.25, 1.25, 22, "#4fc3f0"); c.globalAlpha = 1; glow(c, 0, 0, 46, "#4fc3f0", 0.6); crescent(c, -24, 0, 36, -1.35, 1.35, 24, "#58c4ee"); crescent(c, -22, 0, 37, -1.2, 1.2, 10, "#ffffff"); },   // Renji's Gale Cut
    },
    // ================= hits =================
    fireBoom(c, f, t, k) {
      const s = f.s || 1, q = out(k); c.globalAlpha = 1 - k; glow(c, f.x, f.y, 70 * s, "#ff6a1a"); c.strokeStyle = "#ffb12e"; c.lineWidth = 6 * (1 - k) + 0.1; c.beginPath(); c.arc(f.x, f.y, (8 + q * 38) * s, 0, TAU); c.stroke();
      for (let i = 0; i < 9; i++) { const a = i * TAU / 9 + R(f, i), d = q * (16 + R(f, i + 9) * 22) * s; c.save(); c.translate(f.x + cos(a) * d, f.y + sin(a) * d); c.rotate(a + PI / 2); flame(c, 0, 8, 15 * s * (1 - k * 0.6), 34 * s * (1 - k * 0.5), t, i); c.restore(); }
    },
    iceBreak(c, f, t, k) { c.globalAlpha = 1 - k; glow(c, f.x, f.y, 48, "#9adfff"); for (let i = 0; i < 9; i++) { const a = i * TAU / 9 + R(f, i), d = out(k) * (14 + R(f, i + 9) * 30); shard(c, f.x + cos(a) * d, f.y + sin(a) * d + k * k * 18, a + PI / 2 + k * 3, 17, 8); } },
    lightPop(c, f, t, k) { c.globalAlpha = 1 - k; glow(c, f.x, f.y, 52, "#b8f04a"); for (let i = 0; i < 8; i++) streak(c, f.x + cos(i * TAU / 8) * 24 * out(k), f.y + sin(i * TAU / 8) * 24 * out(k), i * TAU / 8, 13, 2.5, i % 2 ? "#f4ffa0" : "#b8f04a"); for (let i = 0; i < 6; i++) glow(c, f.x + cos(i + t * 6) * 30 * out(k), f.y + sin(i * 1.3) * 22 - k * 24, 8, "#e8ff8a"); },
    spark(c, f, t, k) { c.globalAlpha = 1 - k; glow(c, f.x, f.y, 34, f.col); for (let i = 0; i < 6; i++) { const a = f.a + (R(f, i) - 0.5) * 2.4 + (i % 2 ? PI : 0); streak(c, f.x + cos(a) * 22 * out(k), f.y + sin(a) * 22 * out(k), a, 12 * (1 - k) + 3, 2, i % 2 ? "#ffffff" : f.col); } },
    cut(c, f, t) {   // every sword, claw and cleaver swing: f.col outer, f.core inside
      const o = 1 - span(t, 0.1, f.dur), e = -1.9 + 3.8 * out(t / 0.09), s = f.s || 1; c.save(); c.translate(f.x, f.y); c.scale(f.dir * s, s); c.rotate(f.a ?? -0.5);
      c.globalAlpha = o * 0.45; crescent(c, -10, 0, 36, -1.9, e, 24, f.col); c.globalAlpha = o; crescent(c, -10, 0, 34, -1.8, e, 14, f.col); crescent(c, -10, 0, 35, -1.6, e, 6, f.core || "#ffffff"); c.restore();
    },
    bash(c, f, t, k) {   // Iwao's shield / Goro's fist: a blunt starburst
      const n = 9, q = out(t / 0.12); c.globalAlpha = 1 - k; glow(c, f.x, f.y, 56, f.col); c.save(); c.translate(f.x, f.y); c.rotate(R(f, 1) * 2); for (const [s, col] of [[1, "#15171c"], [0.86, f.col], [0.52, "#ffffff"]]) { c.fillStyle = col; c.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i * PI / n, d = (i % 2 ? 13 : 30 + R(f, i) * 12) * s * q; c.lineTo(cos(a) * d, sin(a) * d); } c.fill(); } c.restore();
      c.strokeStyle = f.col; c.lineWidth = 4 * (1 - k) + 0.1; c.beginPath(); c.arc(f.x, f.y, 18 + out(k) * 34, 0, TAU); c.stroke();
    },
    // ================= skills (30 Ki) =================
    shadowCut(c, f, t) {   // Miku: an X of shadow opens behind the blade
      [[0.75, 0], [-0.75, 0.12]].forEach(([a, at]) => { if (t < at) return; const p = t - at, o = 1 - span(p, 0.14, 0.42), L = 78 * out(p / 0.07); c.globalAlpha = o; streak(c, f.x, f.y, a, L, 12 * o, "#8a3cff"); streak(c, f.x, f.y, a, L * 0.96, 8 * o, "#120a1c"); streak(c, f.x, f.y, a, L * 0.85, 2.4 * o, "#ffe9a8"); });
      c.globalAlpha = fade(t, f.dur, 0.05, 0.3); glow(c, f.x, f.y, 62, "#8a3cff", 0.6); for (let i = 0; i < 12; i++) { const p = cl(t / f.dur), a = R(f, i) * TAU, d = out(p) * (26 + R(f, i + 12) * 44); c.globalAlpha = 1 - p; leaf(c, f.x + cos(a) * d, f.y + sin(a) * d - p * 14, a + t * 5, 15, 5, i % 3 ? "#1b1228" : "#8a3cff"); }
    },
    fanWave(c, f, t) {   // Kagari: the fan opens and throws a wall of fire across the field
      const p = span(t, 0.12, f.dur), r = 26 + out(p) * 330, o = fade(t, f.dur, 0.06, 0.3), W = 0.62; c.save(); c.translate(f.x, f.y); c.scale(f.dir, 1);
      if (t < 0.4) { const q = out(t / 0.14); c.globalAlpha = o * (1 - span(t, 0.2, 0.4)); for (let i = 0; i < 9; i++) { const a = (-0.95 + i * 0.2375) * q; leaf(c, 0, 0, a, 76, 11, i % 2 ? "#c81e1e" : "#e8394a"); streak(c, cos(a) * 36, sin(a) * 36, a, 36, 1.3, "#ffd76a"); } }
      c.globalAlpha = o * 0.35; for (const [b, col] of [[0.6, "#c81e1e"], [0.8, "#ff6a1a"]]) crescent(c, 0, 0, r * b, -W, W, 60, col);
      c.globalAlpha = o; for (const [b, n, sz, off] of [[0.84, 12, 0.8, 0.5], [1, 15, 1, 0]]) for (let i = 0; i < n; i++) { const a = -W + (i + off) * 2 * W / (n - 1), d = r * b; if (a > W + 0.1) continue; c.save(); c.translate(cos(a) * d, sin(a) * d); c.rotate(a + PI / 2); flame(c, 0, 14, (20 + r * 0.1) * sz, (38 + r * 0.15 + 16 * sin(i * 2.6 + t * 16)) * sz, t, i); c.restore(); }
      for (const [b, w, col] of [[0.93, 42, "#e8401a"], [0.94, 30, "#ff8a2a"], [0.95, 17, "#ffd75a"], [0.96, 7, "#fff8d8"]]) crescent(c, 0, 0, r * b, -W - 0.1, W + 0.1, w, col);   // white-hot front hides the flame roots
      c.restore();
      glow(c, f.x + f.dir * r * 0.85, f.y, 140, "#ff5a1a", o * 0.6);
    },
    wall(c, f, t) {   // Iwao: hexagon plates fly in and lock into a shield
      const o = fade(t, f.dur, 0.08, 0.35), N = [[0, 0]]; for (let i = 0; i < 6; i++) N.push([cos(i * PI / 3 + PI / 6) * 25, sin(i * PI / 3 + PI / 6) * 25]); for (const y of [-43, 43]) N.push([0, y]); c.save(); c.translate(f.x + f.dir * 16, f.y); c.scale(0.8 * f.dir, 1.15);
      N.forEach(([x, y], i) => { const q = back(span(t, i * 0.03, i * 0.03 + 0.22)), far = (1 - q) * 2.4 + 1, hit = cl(1 - abs(t - 0.5 - i * 0.035) / 0.1); c.globalAlpha = o * cl(q); c.beginPath(); for (let j = 0; j < 6; j++) c.lineTo(x * far + cos(j * PI / 3) * 14 * q, y * far + sin(j * PI / 3) * 14 * q); c.closePath(); c.fillStyle = hit > 0.05 ? "#d8fffaaa" : "#2fb8c866"; c.fill(); c.strokeStyle = "#8ffff2"; c.lineWidth = 2; c.stroke(); }); c.restore(); glow(c, f.x, f.y, 80, "#3fe0d0", o * 0.5);
    },
    arc(c, f, t) { c.globalAlpha = fade(t, f.dur, 0.03, 0.15); zap(c, f, f.x1, f.y1, f.x2, f.y2, 3.4, 11, t, 0.22); zap(c, f, f.x1, f.y1, f.x2, f.y2, 1.2, 77, t, 0.34); glow(c, f.x1, f.y1, 46, "#b07aff"); glow(c, f.x2, f.y2, 60, "#b07aff"); },
  };
})();
