// The ink scene: four prints in black, paper and red, cut together in code. Poses change on 12 drawings a second, like hand-made animation.
const INKSCENE = (() => {
  const C = { ink: "#120f0e", paper: "#f0e8d6", red: "#c4201e" }, END = 3.2;
  const SOUNDS = [[0, "brush"], [0.95, "skill"], [1.62, "slash"], [1.82, "taiko"], [2.12, "brush"], [2.4, "stamp"], [2.8, "slash"]];
  const img = {}; let left = 4;
  for (const n of ["start", "end", "face", "cut"]) { const i = new Image(); i.onload = async () => { img[n] = await createImageBitmap(i).catch(() => i); left--; }; i.src = `deneme/ink-${n}.webp`; }
  const rnd = s => { const x = Math.sin(s * 127.1) * 43758.5453; return x - Math.floor(x); };   // same marks every time
  const out = k => 1 - Math.pow(1 - Math.min(1, Math.max(0, k)), 3);
  // fills the area, keeping the focus point (0..1 of the picture) near (cx, cy)
  function cover(c, i, W, H, fx, fy, cx, cy, zoom) {
    const s = Math.max(W / i.width, H / i.height) * zoom, w = i.width * s, h = i.height * s;
    c.drawImage(i, Math.min(0, Math.max(W - w, cx * W - fx * w)), Math.min(0, Math.max(H - h, cy * H - fy * h)), w, h);
  }
  // a dry brush stroke from (x0,y0) to (x1,y1): a body and loose bristles that run out at different points
  function brush(c, x0, y0, x1, y1, w, k, col, seed) {
    const L = Math.hypot(x1 - x0, y1 - y0) * k, n = Math.max(14, Math.round(w / 5)); if (k <= 0) return;
    c.save(); c.translate(x0, y0); c.rotate(Math.atan2(y1 - y0, x1 - x0)); c.fillStyle = col;
    for (let i = 0; i < n; i++) { const e = Math.abs(i / (n - 1) - 0.5) * 2, y = (i / (n - 1) - 0.5) * w, a = -rnd(seed + i) * w * 0.35 * (1 - e), b = L * (1 - rnd(seed + i * 3.7) * (0.03 + 0.12 * e)), th = w / n * (1.9 - e * 0.9);
      c.beginPath(); c.moveTo(a, y - th * 0.3); c.quadraticCurveTo(L * 0.4, y - th - e * 3, b, y); c.quadraticCurveTo(L * 0.4, y + th + e * 3, a, y + th * 0.3); c.fill(); }
    c.restore();
  }
  function rays(c, W, H, x, y, r0, n, col, seed) {
    const R = Math.hypot(W, H); c.fillStyle = col;
    for (let i = 0; i < n; i++) { const a = (i + rnd(seed + i)) / n * Math.PI * 2, w = 0.006 + rnd(seed + i * 2.3) * 0.022, r = r0 * (0.8 + rnd(seed + i * 5.1) * 0.7); c.beginPath(); c.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); c.lineTo(x + Math.cos(a - w) * R, y + Math.sin(a - w) * R); c.lineTo(x + Math.cos(a + w) * R, y + Math.sin(a + w) * R); c.fill(); }
  }
  function drops(c, W, H, n, k, col, seed) {   // ink thrown off along the cut
    c.fillStyle = col; const u = Math.min(W, H);
    for (let i = 0; i < n; i++) { const p = rnd(seed + i); if (p > 0.22 && p < 0.62) continue; const side = rnd(seed + i * 1.7) - 0.5, d = side * u * 0.7 * out(k) * (0.4 + rnd(seed + i * 9)), r = u * (0.003 + Math.pow(rnd(seed + i * 4.4), 4) * 0.03), a = Math.atan2(H, W);
      c.save(); c.translate(p * W - Math.sin(a) * d, p * H + Math.cos(a) * d); c.rotate(a + side); c.beginPath(); c.ellipse(0, 0, r * (1 + rnd(seed + i * 8)), r, 0, 0, 7); c.fill(); c.restore(); }
  }
  function cutLine(c, W, H, k, w, col) {   // corner to corner, thin at both ends
    const n = Math.hypot(W, H), a = Math.atan2(H, W); c.save(); c.rotate(a); c.fillStyle = col; const e = n * k; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(e * 0.55, -w, e, 0); c.quadraticCurveTo(e * 0.55, w, 0, 0); c.fill(); c.restore();
  }
  function title(c, W, H, t, who, name) {
    let fs = Math.min(W, H * 0.62) * 0.115; const x = Math.max(20, W * 0.06), y = H * 0.84;
    const fam = getComputedStyle(document.body).getPropertyValue("--disp") || "serif"; c.font = `800 100px ${fam}`; const em = c.measureText(name).width / 100;
    fs = Math.min(fs, (W - x * 2) / (em + 1.3)); c.font = `800 ${fs}px ${fam}`; const w = em * fs;   // the name and the seal always fit
    brush(c, x - fs * 0.4, y - fs * 0.32, x + w + fs * 1.1, y - fs * 0.42, fs * 1.9, out((t - 2.1) / 0.2), C.ink, 40);
    if (t < 2.25) return; c.textAlign = "left"; c.fillStyle = C.paper; c.fillText(name, x, y);
    c.font = c.font.replace(/[\d.]+px/, `${fs * 0.42}px`); c.fillStyle = C.paper; c.fillText(who, x + 2, y - fs * 0.92);
    if (t < 2.4) return; const s = fs * 0.95 * (t < 2.46 ? 1.35 : 1), sx = x + w + fs * 0.75, sy = y - fs * 0.38;   // the clan seal: a blade inside a crescent
    c.save(); c.translate(sx, sy); c.rotate(-0.07); c.fillStyle = C.red; c.beginPath(); c.roundRect(-s / 2, -s / 2, s, s, s * 0.12); c.fill(); c.fillStyle = C.paper; c.beginPath(); c.arc(0, 0, s * 0.36, 0.9, Math.PI * 2 - 0.9); c.arc(s * 0.1, 0, s * 0.27, Math.PI * 2 - 1.1, 1.1, true); c.fill();
    c.beginPath(); c.moveTo(0, -s * 0.33); c.lineTo(s * 0.045, -s * 0.24); c.lineTo(s * 0.045, s * 0.1); c.lineTo(s * 0.13, s * 0.1); c.lineTo(s * 0.13, s * 0.15); c.lineTo(s * 0.035, s * 0.15); c.lineTo(s * 0.035, s * 0.3); c.lineTo(-s * 0.035, s * 0.3); c.lineTo(-s * 0.035, s * 0.15); c.lineTo(-s * 0.13, s * 0.15); c.lineTo(-s * 0.13, s * 0.1); c.lineTo(-s * 0.045, s * 0.1); c.lineTo(-s * 0.045, -s * 0.24); c.fill(); c.restore();
  }
  function shot(c, W, H, t, who, name) {
    const wide = W > H, f = Math.floor(t * 12), T = f / 12, step = Math.floor(f / 2);
    if (t < 0.25) { for (let i = 0; i < 5; i++) { const y = H * (i + 0.5) / 5; brush(c, i % 2 ? W * 1.1 : -W * 0.1, y + (i % 2 ? 30 : -30), i % 2 ? -W * 0.2 : W * 1.2, y - (i % 2 ? 30 : -30), H / 5 * 1.5, out((t - i * 0.02) / 0.15), C.ink, i * 50); } return; }
    if (t < 0.95) { cover(c, img.start, W, H, 0.5, wide ? 0.2 : 0.35, 0.5, wide ? 0.42 : 0.4, 1.02 + step * 0.025); return; }
    if (t < 1.45) {   // the eyes, in a slanted panel
      c.fillStyle = C.red; c.fillRect(0, 0, W, H); rays(c, W, H, W / 2, H / 2, Math.min(W, H) * 0.35, 54, C.ink, f * 7);
      const k = out((T - 0.9) / 0.15), ph = (wide ? H * 0.62 : H * 0.36) * k, sl = H * 0.05, y = H / 2, pan = (T - 0.95) * W * 0.06;
      c.beginPath(); c.moveTo(-10, y - ph / 2 + sl); c.lineTo(W + 10, y - ph / 2 - sl); c.lineTo(W + 10, y + ph / 2 - sl); c.lineTo(-10, y + ph / 2 + sl); c.closePath(); c.lineWidth = Math.min(W, H) * 0.035; c.strokeStyle = C.ink; c.stroke(); c.save(); c.clip();
      const i = img.face, s = Math.max((W * 1.12) / i.width, (ph + sl * 2) * 1.05 / i.height), w = i.width * s, h = i.height * s; c.drawImage(i, (W - w) / 2 + pan - W * 0.02, Math.min(y - ph / 2 - sl, Math.max(y + ph / 2 + sl - h, y - h * 0.7)), w, h); c.restore(); return;
    }
    if (t < 1.7) { c.fillStyle = C.ink; c.fillRect(0, 0, W, H); cutLine(c, W, H, out((t - 1.6) / 0.08), Math.min(W, H) * 0.012, C.paper); return; }   // a held breath, then one line
    if (t < 1.86) {   // two impact drawings
      const neg = t >= 1.78; c.fillStyle = neg ? C.red : C.paper; c.fillRect(0, 0, W, H); rays(c, W, H, W / 2, H * 0.5, Math.min(W, H) * 0.3, 40, C.ink, neg ? 9 : 3);
      const i = img.cut, s = Math.min(W * 1.25 / i.width, H * 0.8 / i.height); c.save(); c.translate(W / 2, H / 2); c.scale(-1, 1); c.drawImage(i, -i.width * s / 2, -i.height * s / 2, i.width * s, i.height * s); c.restore();
      cutLine(c, W, H, 1, Math.min(W, H) * (neg ? 0.02 : 0.05), neg ? C.paper : C.red); return;
    }
    const q = T - 1.83, sh = q < 0.35 ? Math.min(W, H) * 0.018 * (1 - q / 0.35) : 0, z = 1.2 - 0.17 * out(q / 0.25) + Math.max(0, step - 13) * 0.008;
    c.save(); c.translate((rnd(f) - 0.5) * 2 * sh, (rnd(f + 9) - 0.5) * 2 * sh); cover(c, img.end, W, H, 0.56, wide ? 0.33 : 0.42, wide ? 0.6 : 0.52, wide ? 0.5 : 0.42, z); c.restore();
    drops(c, W, H, 46, q / 0.3, C.ink, 5); if (t > 2.1) title(c, W, H, t, who, name);
  }
  function play(box, who, name, done) {
    const cv = document.createElement("canvas"), c = cv.getContext("2d"), old = document.createElement("canvas"), dpr = Math.min(2, devicePixelRatio || 1), W = innerWidth, H = innerHeight;
    cv.width = old.width = W * dpr; cv.height = old.height = H * dpr; box.append(cv); c.scale(dpr, dpr); const o = old.getContext("2d"); o.scale(dpr, dpr); setTimeout(() => shot(o, W, H, 2.79, who, name), 600);
    const snd = SOUNDS.slice(), calm = matchMedia("(prefers-reduced-motion: reduce)").matches; let t0 = null, stop = false, drawn = -1;
    const frame = now => { if (stop) return; t0 ??= now; let t = (now - t0) / 1000; while (snd.length && t >= snd[0][0]) SND.play(snd.shift()[1]); if (calm && t > 1.45 && t < 1.86) t = 1.95;
      if (t >= END) return done(); const d24 = t < 2.8 ? Math.floor(t * 24) : -2; if (d24 === drawn) return requestAnimationFrame(frame); drawn = d24 === -2 ? -1 : d24;   // 24 drawings a second are enough until the picture slides off
      c.clearRect(0, 0, W, H);
      if (t < 2.8) shot(c, W, H, t, who, name);
      else { const k = Math.pow((t - 2.8) / 0.4, 2) * 1.1, a = Math.atan2(H, W);   // the picture itself is cut in two and slides off the fight
        for (const d of [-1, 1]) { c.save(); c.translate(Math.cos(a) * d * W * 0.25 * k - Math.sin(a) * d * -W * k, Math.sin(a) * d * W * 0.25 * k - Math.cos(a) * d * H * k); c.beginPath(); c.moveTo(-60, -60 * H / W); c.lineTo(W + 60, H + 60 * H / W); if (d > 0) { c.lineTo(W + 60, -60); } else { c.lineTo(-60, H + 60); } c.closePath(); c.clip(); c.drawImage(old, 0, 0, W, H); c.restore(); }
        if (t < 2.88) cutLine(c, W, H, 1, Math.min(W, H) * 0.02, C.paper); }
      requestAnimationFrame(frame); };
    requestAnimationFrame(frame); return () => { stop = true; };
  }
  return { play, shot, END, get ready() { return left === 0; } };
})();
