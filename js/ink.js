// =====================================================================
//  ULT SCENE — a full-screen ink print when an ultimate starts: standing print, eyes, one breath, impact, strike, and an ending per hero.
//  Drawn in code from four pictures a hero (art/ink-*). Marks change on 12 drawings a second, like hand-made animation; the camera moves on every frame. A tap skips it.
// =====================================================================
const INKSCENE = (() => {
  const C = { ink: "#120f0e", paper: "#f0e8d6", red: "#c4201e" }, END = 3.2;
  const SOUNDS = [[0, "brush"], [0.95, "skill"], [1.6, "swing"], [1.72, "cut"], [1.82, "taiko"], [2.12, "brush"], [2.4, "stamp"], [2.6, "sheath"]];
  const SRC = {}, P = {};   // SRC: downloaded pictures; P: the opened ones, only for the hero on screen
  const rnd = s => { const x = Math.sin(s * 127.1) * 43758.5453; return x - Math.floor(x); };   // same marks every time
  const out = k => 1 - Math.pow(1 - Math.min(1, Math.max(0, k)), 3);
  // fills the area, keeping the focus point (0..1 of the picture) near (cx, cy)
  // a tall picture may hold only the band a wide screen shows: tall is its full height, top where the band starts
  const spot = (i, W, H, fx, fy, cx, cy, zoom) => { const ih = i.tall || i.height, s = Math.max(W / i.width, H / ih) * zoom, w = i.width * s, h = ih * s; return { s, w, h, x: Math.min(0, Math.max(W - w, cx * W - fx * w)), y: Math.min(0, Math.max(H - h, cy * H - fy * h)) }; };
  function cover(c, i, ...at) { const { s, w, x, y } = spot(i, ...at); c.drawImage(i, x, y + (i.top || 0) * s, w, i.height * s); }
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
  // the printed seals (araclar/muhur): 0 grey 武 arms, 1 violet 力 power, 2 red 宝 treasure, 3 gold 族 clan, 4 the clan's red name seal
  const SEALS = new Image(); addEventListener("load", () => { SEALS.src = "art/seals.webp"; });
  function mark(c, s, n = 4) { const q = SEALS.naturalHeight; if (q) c.drawImage(SEALS, n * q, 0, q, q, -s * 0.53, -s * 0.53, s * 1.06, s * 1.06); }
  function title(c, W, H, t, who, name) {
    let fs = Math.min(W, H * 0.62) * 0.115; const x = Math.max(20, W * 0.06), y = H * 0.84;
    const fam = getComputedStyle(document.body).getPropertyValue("--disp") || "serif"; c.font = `800 100px ${fam}`; const em = c.measureText(name).width / 100;
    fs = Math.min(fs, (W - x * 2) / (em + 1.3)); c.font = `800 ${fs}px ${fam}`; const w = em * fs;   // the name and the seal always fit
    brush(c, x - fs * 0.4, y - fs * 0.32, x + w + fs * 1.1, y - fs * 0.42, fs * 1.9, out((t - 2.1) / 0.2), C.ink, 40);
    if (t < 2.25) return; c.textAlign = "left"; c.fillStyle = C.paper; c.fillText(name, x, y);
    c.font = c.font.replace(/[\d.]+px/, `${fs * 0.42}px`); c.fillStyle = C.paper; c.fillText(who, x + 2, y - fs * 0.92);
    if (t < 2.4) return; const s = fs * 0.95 * (t < 2.46 ? 1.35 : 1), sx = x + w + fs * 0.75, sy = y - fs * 0.38;
    c.save(); c.translate(sx, sy); c.rotate(-0.07); mark(c, s); c.restore();
  }
  function shot(c, W, H, t, who, name, kind = "miku") {
    if (kind !== "miku") return heroShot(c, W, H, t, who, name, kind);
    const wide = W > H, f = Math.floor(t * 12);
    if (t < 0.25) { for (let i = 0; i < 5; i++) { const y = H * (i + 0.5) / 5; brush(c, i % 2 ? W * 1.1 : -W * 0.1, y + (i % 2 ? 30 : -30), i % 2 ? -W * 0.2 : W * 1.2, y - (i % 2 ? 30 : -30), H / 5 * 1.5, out((t - i * 0.02) / 0.15), C.ink, i * 50); } return; }
    if (t < 0.95) { cover(c, P.miku.start, W, H, 0.5, wide ? 0.2 : 0.35, 0.5, wide ? 0.42 : 0.4, 1.02 + t * 0.15); return; }
    if (t < 1.45) {   // the eyes, in a slanted panel
      c.fillStyle = C.red; c.fillRect(0, 0, W, H); rays(c, W, H, W / 2, H / 2, Math.min(W, H) * 0.35, 54, C.ink, f * 7);
      const k = out((t - 0.9) / 0.15), ph = (wide ? H * 0.62 : H * 0.36) * k, sl = H * 0.05, y = H / 2, pan = (t - 0.95) * W * 0.06;
      c.beginPath(); c.moveTo(-10, y - ph / 2 + sl); c.lineTo(W + 10, y - ph / 2 - sl); c.lineTo(W + 10, y + ph / 2 - sl); c.lineTo(-10, y + ph / 2 + sl); c.closePath(); c.lineWidth = Math.min(W, H) * 0.035; c.strokeStyle = C.ink; c.stroke(); c.save(); c.clip();
      const i = P.miku.face, s = Math.max((W * 1.12) / i.width, (ph + sl * 2) * 1.05 / i.height), w = i.width * s, h = i.height * s; c.drawImage(i, (W - w) / 2 + pan - W * 0.02, Math.min(y - ph / 2 - sl, Math.max(y + ph / 2 + sl - h, y - h * 0.7)), w, h); c.restore(); return;
    }
    if (t < 1.7) { c.fillStyle = C.ink; c.fillRect(0, 0, W, H); cutLine(c, W, H, out((t - 1.6) / 0.08), Math.min(W, H) * 0.012, C.paper); return; }   // a held breath, then one line
    if (t < 1.86) {   // two impact drawings
      const neg = t >= 1.78; c.fillStyle = neg ? C.red : C.paper; c.fillRect(0, 0, W, H); rays(c, W, H, W / 2, H * 0.5, Math.min(W, H) * 0.3, 40, C.ink, neg ? 9 : 3);
      const i = P.miku.cut, s = Math.min(W * 1.25 / i.width, H * 0.8 / i.height); c.save(); c.translate(W / 2, H / 2); c.scale(-1, 1); c.drawImage(i, -i.width * s / 2, -i.height * s / 2, i.width * s, i.height * s); c.restore();
      cutLine(c, W, H, 1, Math.min(W, H) * (neg ? 0.02 : 0.05), neg ? C.paper : C.red); return;
    }
    const q = t - 1.83, sh = q < 0.35 ? Math.min(W, H) * 0.018 * (1 - q / 0.35) : 0, z = 1.2 - 0.17 * out(q / 0.25) + Math.max(0, t - 2.17) * 0.048;
    c.save(); c.translate((rnd(f) - 0.5) * 2 * sh, (rnd(f + 9) - 0.5) * 2 * sh); cover(c, P.miku.end, W, H, 0.56, wide ? 0.33 : 0.42, wide ? 0.6 : 0.52, wide ? 0.5 : 0.42, z); c.restore();
    drops(c, W, H, 46, q / 0.3, C.ink, 5); if (t > 2.1) title(c, W, H, t, who, name);
  }
  // ---- the other heroes: standing print, eyes, one breath, two impact drawings, the strike, and an ending of their own ----
  const K = {
    miku: { snd: SOUNDS },
    kagari: { col: "#e2601a", dark: 1, eyes: [0.5, 0.45], breath: "ember", exit: "burn", snd: [[0, "brush"], [0.3, "flame"], [0.95, "skill"], [1.7, "flame"], [1.86, "taiko"], [2.12, "brush"], [2.4, "stamp"], [2.8, "flame"]] },
    iwao: { col: "#169696", eyes: [0.5, 0.33], hit: [0.5, 0.29, 0.42], breath: "drop", exit: "crack", snd: [[0, "brush"], [0.95, "skill"], [1.7, "shield"], [1.84, "quake"], [2.12, "brush"], [2.4, "stamp"], [2.8, "shield"]] },
    hotaru: { col: "#a0b81c", dark: 1, eyes: [0.5, 0.5], breath: "ember", exit: "dots", snd: [[0, "brush"], [0.95, "skill"], [1.7, "chime"], [2.12, "brush"], [2.4, "stamp"]] },
    shiden: { col: "#703eaa", dark: 1, eyes: [0.5, 0.42], hit: [0.5, 0.3, 0.36], breath: "bolt", exit: "zigzag", snd: [[0, "brush"], [0.6, "zap"], [0.95, "skill"], [1.6, "thunder"], [1.86, "taiko"], [2.12, "brush"], [2.4, "stamp"], [2.8, "thunder"]] },
    renji: { col: "#2662b0", eyes: [0.5, 0.45], hit: [0.5, 0.2, 0.33], breath: "three", exit: "strips", snd: [[0, "brush"], [0.95, "skill"], [1.4, "wind"], [1.48, "swing"], [1.56, "swing"], [1.64, "cut"], [1.84, "taiko"], [2.12, "brush"], [2.4, "stamp"], [2.8, "swing"]] },
    yuki: { col: "#5ca6ce", dark: 1, eyes: [0.5, 0.38], hit: [0.5, 0.17, 0.3], breath: "still", exit: "glass", snd: [[0, "brush"], [0.95, "skill"], [1.7, "shatter"], [1.88, "taiko"], [2.12, "brush"], [2.4, "stamp"], [2.8, "shatter"]] },
    goro: { col: "#dea01c", eyes: [0.5, 0.4], hit: [0.5, 0.25, 0.45], breath: "fuse", exit: "hole", snd: [[0, "brush"], [0.95, "skill"], [1.5, "jet"], [1.7, "punch"], [1.86, "boom"], [2.12, "brush"], [2.4, "stamp"], [2.8, "punch"]] },
  };
  // what they shout, in the order of the recordings
  const SAY = {
    miku: ["The Kurogane blood still lives!", "Seal, awaken!"], kagari: ["Rise from the ashes, phoenix!", "Behold the flame of Akagane!"], iwao: ["You go no further!", "I am the mountain."],
    hotaru: ["My light is with you.", "It's not over yet. Stand up!"], shiden: ["There is nowhere to run.", "Heavens, roar!"], renji: ["Can you catch the wind?", "Come on, let's dance!"],
    yuki: ["Freeze in silence.", "Winter has come."], goro: ["Full throttle, here I go!", "Remember this fist!"],
  };
  const PICS = kind => kind === "miku" ? ["start", "end", "face", "cut"] : ["full", "face", "cut", "hit"];
  // called when the battle opens, so no ult waits for the network. Computers get the 4K pictures, phones the lighter ones (also the way back when a 4K one fails)
  const load = kinds => { for (const k in OPEN) drop(k); for (const kind of kinds) if (K[kind]) for (const n of PICS(kind)) { const f = `art/ink-${kind}-${n}.webp`; if (!SRC[f]) { const i = SRC[f] = new Image(), small = () => { i.onerror = () => { delete SRC[f]; }; i.src = f; }; if (isPC()) { i.onerror = small; i.src = f.replace(".webp", "-4k.webp"); } else small(); } } };
  const ready = kind => !!K[kind] && PICS(kind).every(n => { const i = SRC[`art/ink-${kind}-${n}.webp`]; return i && i.complete && i.naturalWidth; });
  let res = 1;   // goes down for the next scenes when this machine cannot keep up
  const dots = (W, H) => Math.min(3, devicePixelRatio || 1, Math.sqrt(8.3e6 / (W * H))) * res;   // every pixel of the screen, up to 4K
  const OPEN = {};   // the running or finished opening of each hero, with the screen size it was made for
  // opened at the size this screen needs, away from the main thread, and dropped after the scene: all heroes at once would fill a phone's memory
  function open(kind) {
    const size = innerWidth + "x" + innerHeight; if (OPEN[kind]?.size === size) return OPEN[kind].done; drop(kind);
    const me = OPEN[kind] = { size }; return me.done = pictures(kind).then(p => { if (OPEN[kind] === me) P[kind] = p; else shut(p); });
  }
  async function pictures(kind) {
    const p = {}, W = innerWidth, H = innerHeight, wide = W > H; await Promise.all(PICS(kind).map(async n => {
      const i = SRC[`art/ink-${kind}-${n}.webp`], file = await fetch(i.src).then(r => r.ok ? r.blob() : i).catch(() => i), w = i.naturalWidth, h = i.naturalHeight, at = { start: [0.2, 0.42], end: [0.33, 0.5], hit: K[kind].hit && [K[kind].hit[1], 0.42] }[n];
      const k = Math.min(1, dots(W, H) * (at ? Math.max(W / w, H / h) * 1.2 : n === "cut" ? Math.min(W * 1.25 / w, H * 0.86 / h) : n === "face" ? Math.max(W * 1.12 / w, H * 1.15 / h) : H * (wide ? 2.4 : 1.5) / h));
      let top = 0, end = h; if (at && wide) {   // half of a tall picture never shows on a wide screen
        const see = z => { const q = spot(i, W, H, 0.5, at[0], 0.5, at[1], z); return [-q.y / q.s, (H - q.y) / q.s]; }, a = see(1), b = see(1.25); top = Math.max(0, Math.floor(Math.min(a[0], b[0]) - h * 0.03)); end = Math.min(h, Math.ceil(Math.max(a[1], b[1]) + h * 0.03)); }
      p[n] = await createImageBitmap(file, 0, top, w, end - top, { resizeWidth: Math.round(w * k), resizeHeight: Math.round((end - top) * k), resizeQuality: "high" }).then(b => Object.assign(b, { top: top * k, tall: h * k }), () => i); }));
    return p;
  }
  const shut = p => { for (const i of Object.values(p || {})) if (i.close) i.close(); };
  const drop = kind => { shut(P[kind]); delete P[kind]; delete OPEN[kind]; };
  // every frame of a fight: opens the pictures of the two heroes closest to an ultimate, one at a time, so the scene starts at once
  function prep(b) {
    const next = b.over || S.opts.scenes === false ? [] : b.units.filter(u => u.isHero && u.hp > 0 && u.energy >= 70 && ready(u.kind) && (b.net || !b.auto && b.speed === 1 || !seen.get(b)?.has(u.side + u.kind))).sort((x, y) => y.energy - x.energy).slice(0, 2).map(u => u.kind);
    for (const k in OPEN) if (!next.includes(k)) drop(k);
    const k = next.find(k => !OPEN[k]); if (k && Object.keys(OPEN).every(k => P[k])) open(k).catch(() => {});
  }
  const poly = (c, pts) => { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); };
  const disc = (c, x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, Math.max(0, r), 0, 7); c.fill(); };
  // a jagged line between two points, as a list of points
  const jag = (x0, y0, x1, y1, n, amp, seed) => Array.from({ length: n + 1 }, (_, i) => { const k = i / n, d = i % n ? (rnd(seed + i) - 0.5) * 2 * amp : 0, a = Math.atan2(y1 - y0, x1 - x0); return [x0 + (x1 - x0) * k - Math.sin(a) * d, y0 + (y1 - y0) * k + Math.cos(a) * d]; });
  function bolt(c, x0, y0, x1, y1, w, col, seed) { const a = jag(x0, y0, x1, y1, 9, Math.hypot(x1 - x0, y1 - y0) * 0.07, seed), an = Math.atan2(y1 - y0, x1 - x0); c.fillStyle = col; poly(c, [...a, ...a.slice(1, -1).reverse().map(([x, y], i) => { const q = w * (0.25 + 0.75 * (i / 8)); return [x + Math.sin(an) * q, y - Math.cos(an) * q]; })]); c.fill(); }
  // a feather or flame: thin at both ends, bent to one side
  function flame(c, x, y, a, len, w, bend, col) { c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = col; c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(len * 0.3, -w, len * 0.7, -w * 0.6 + bend, len, bend); c.bezierCurveTo(len * 0.65, w * 0.5 + bend * 0.6, len * 0.3, w, 0, 0); c.fill(); c.restore(); }
  function phoenix(c, x, y, u, k, f) {   // wings raised, tail below, the head above the fan
    for (const side of [-1, 1]) { c.save(); c.translate(x, y); c.scale(side, 1);
      for (let i = 0; i < 11; i++) { const a = -1.2 + i * 0.135, l = u * (0.72 + 0.42 * Math.sin((i + 1) / 11 * 2.4)) * k * (0.97 + rnd(f + i) * 0.06); flame(c, u * 0.08, u * 0.05, a, l, u * 0.06, -u * 0.26, i % 3 === 1 ? C.paper : K.kagari.col); }
      for (let i = 0; i < 4; i++) flame(c, 0, u * 0.25, 1.1 + i * 0.14, u * (1.15 - i * 0.05) * k, u * 0.05, u * 0.14, i % 2 ? C.paper : K.kagari.col); c.restore(); }
    c.save(); c.translate(x, y - u * 0.86 * k); c.fillStyle = K.kagari.col; c.beginPath(); c.moveTo(-u * 0.13, u * 0.5); c.quadraticCurveTo(-u * 0.16, u * 0.05, -u * 0.03, -u * 0.05); c.quadraticCurveTo(u * 0.08, -u * 0.09, u * 0.11, 0); c.lineTo(u * 0.24, u * 0.055); c.lineTo(u * 0.1, u * 0.07); c.quadraticCurveTo(u * 0.05, u * 0.2, u * 0.13, u * 0.5); c.fill();
    for (let i = 0; i < 3; i++) flame(c, -u * 0.03, -u * 0.02, -2.2 - i * 0.35, u * (0.26 - i * 0.04), u * 0.02, u * 0.05, i === 1 ? C.paper : K.kagari.col); disc(c, u * 0.045, u * 0.005, u * 0.016, C.paper); c.restore();
  }
  function flies(c, W, H, k, n, seed, cx, cy, kind = "hotaru") {   // k 0 gathered at the point, 1 spread over the picture
    const R = Math.hypot(W, H) * 0.6, u = Math.min(W, H);
    for (let i = 0; i < n; i++) { const a = rnd(seed + i) * 6.283, d = R * k * (0.35 + 0.65 * Math.sqrt(rnd(seed + i * 2.1))), s = u * (0.004 + 0.016 * Math.pow(rnd(seed + i * 3.3), 3)); disc(c, cx + Math.cos(a) * d, cy + Math.sin(a) * d, s, i % 3 ? K[kind].col : C.paper); }
  }
  function ground(c, W, H, kind, T, f) {   // what stands behind the first print
    const h = K[kind], u = Math.min(W, H), k = out((T - 0.2) / 0.5), cx = W * 0.5; c.fillStyle = h.dark ? C.ink : C.paper; c.fillRect(0, 0, W, H);
    if (kind === "kagari") { disc(c, cx, H * 0.36, u * 0.44, h.col); for (let i = 0; i < 26; i++) flame(c, W * (i / 25), H * 1.02, -1.57 + (rnd(f + i) - 0.5) * 0.3, H * (0.16 + rnd(i) * 0.24) * (0.85 + rnd(f * 3 + i) * 0.3), W * 0.035 + u * 0.01, (rnd(i * 7) - 0.5) * u * 0.1, i % 4 ? h.col : C.paper); }
    if (kind === "iwao") { disc(c, W * 0.74, H * 0.2, u * 0.13, h.col); const up = (1 - k) * H * 0.7; const m = (x0, x1, top, seed, col) => { c.fillStyle = col; const l = jag(x0, H, (x0 + x1) / 2, H * top + up, 9, u * 0.03, seed), q = jag((x0 + x1) / 2, H * top + up, x1, H, 9, u * 0.03, seed + 20); poly(c, [...l, ...q]); c.fill(); }; m(-W * 0.5, W * 0.6, 0.3, 3, "#968e80"); m(-W * 0.05, W * 1.35, 0.14, 8, C.ink); }
    if (kind === "hotaru") { c.lineWidth = u * 0.012; c.strokeStyle = h.col; c.beginPath(); c.arc(cx, H * 0.36, u * 0.4, 0, 7); c.stroke(); flies(c, W, H, 1.25 - 0.75 * k, 130, 11, cx, H * 0.36); }
    if (kind === "shiden") { const on = f % 4 < 2; if (on) { c.fillStyle = h.col; c.fillRect(0, 0, W, H); } for (let i = 0; i < 4; i++) bolt(c, W * (0.1 + i * 0.28), -10, W * (0.02 + i * 0.3 + (rnd(f + i) - 0.5) * 0.2), H * (0.55 + rnd(i) * 0.5), u * 0.03, on ? C.paper : h.col, (f >> 1) * 9 + i * 13); }
    if (kind === "renji") for (let i = 0; i < 7; i++) { const y = H * (0.02 + i * 0.16); brush(c, -W * 0.1, y + H * 0.12, W * 1.15, y - H * 0.06, H * (0.03 + rnd(i) * 0.05), out((T - 0.22 - i * 0.03) / 0.3), i % 3 === 2 ? C.ink : h.col, i * 31); }
    if (kind === "yuki") { disc(c, cx, H * 0.33, u * 0.43, h.col); disc(c, cx, H * 0.33, u * 0.4, C.paper); for (let i = 0; i < 90; i++) disc(c, rnd(i) * W, rnd(i * 2.7) * H, u * (0.003 + Math.pow(rnd(i * 5), 3) * 0.013), i % 4 ? C.paper : h.col); }   // snow that hangs still
    if (kind === "goro") { c.fillStyle = h.col; c.fillRect(0, 0, W, H); for (const [x, y, q, d] of [[0.12, 0.16, 0.34, 1], [0.95, 0.4, 0.42, -1], [0.08, 0.82, 0.3, -1]]) { const R = u * q, a0 = f * 0.13 * d; c.save(); c.translate(W * x, H * y); c.rotate(a0); c.fillStyle = C.ink; c.beginPath(); for (let i = 0; i < 24; i++) { const a = i / 24 * 6.2832; c.lineTo(Math.cos(a) * R * (i % 4 < 2 ? 1 : 0.82), Math.sin(a) * R * (i % 4 < 2 ? 1 : 0.82)); } c.closePath(); c.fill(); disc(c, 0, 0, R * 0.5, h.col); disc(c, 0, 0, R * 0.2, C.ink); c.restore(); } }
  }
  // a standing cut-out, shown from the head down to the thighs
  function stand(c, i, W, H, zoom, fx, top) { const s = Math.max(H * 0.62 / (i.height * 0.62), 0) * 1.32 * zoom, w = i.width * s; c.drawImage(i, W / 2 - w * fx, H * top, w, i.height * s); }
  function eyes(c, W, H, h, i, t, f, kind) {
    const wide = W > H, k = out((t - 0.9) / 0.15), calm = kind === "yuki" || kind === "hotaru", full = calm && wide, slit = kind === "shiden", sl = { iwao: 0, shiden: 0, kagari: -0.05, yuki: 0, hotaru: 0 }[kind] ?? 0.05, S0 = H * sl, y = H / 2;
    c.fillStyle = slit || calm ? C.ink : h.col; c.fillRect(0, 0, W, H); if (calm) flies(c, W, H, 1, 90, 3, W / 2, H / 2, kind); else if (!slit) rays(c, W, H, W / 2, H / 2, Math.min(W, H) * 0.35, 54, C.ink, f * 7);
    const ph = (full ? H * 1.1 : slit ? H * (wide ? 0.34 : 0.15) : wide ? H * 0.62 : H * 0.36) * k, pan = (t - 0.95) * W * 0.05 * (kind === "renji" ? -1 : 1);
    c.save(); poly(c, [[-10, y - ph / 2 + S0], [W + 10, y - ph / 2 - S0], [W + 10, y + ph / 2 - S0], [-10, y + ph / 2 + S0]]); if (!full && !slit) { c.lineWidth = Math.min(W, H) * 0.035; c.strokeStyle = C.ink; c.stroke(); } c.clip();
    const P0 = ph + Math.abs(S0) * 2, s = Math.max(W * 1.12 / i.width, P0 * 1.04 / i.height), w = i.width * s, hh = i.height * s; c.drawImage(i, (W - w) / 2 + pan - W * 0.02, Math.min(y - P0 / 2, Math.max(y + P0 / 2 - hh, y - hh * h.eyes[1])), w, hh); c.restore();
  }
  function breath(c, W, H, h, t) {
    c.fillStyle = C.ink; c.fillRect(0, 0, W, H); const k = out((t - 1.5) / 0.18), u = Math.min(W, H), cx = W / 2, cy = H / 2;
    if (h.breath === "ember") disc(c, cx, cy, u * 0.018 * (1 + k), h.col);
    if (h.breath === "drop") { c.fillStyle = C.paper; c.fillRect(cx - u * 0.004, 0, u * 0.008, H * k); }
    if (h.breath === "bolt" && t > 1.6) bolt(c, W * 0.65, -5, W * 0.4, H + 5, u * 0.03, h.col, 4);
    if (h.breath === "three") for (let i = 0; i < 3; i++) if (t > 1.48 + i * 0.08) { c.save(); c.translate(0, H * (i * 0.27 - 0.27)); cutLine(c, W, H, 1, u * 0.012, i === 1 ? h.col : C.paper); c.restore(); }
    if (h.breath === "still") for (let i = 0; i < 30; i++) disc(c, rnd(i) * W, rnd(i * 2.7) * H, u * (0.004 + Math.pow(rnd(i * 5), 3) * 0.012), C.paper);
    if (h.breath === "fuse") { c.fillStyle = h.col; c.fillRect(0, cy - u * 0.005, W * k, u * 0.01); disc(c, W * k, cy, u * 0.03, C.paper); }
  }
  function heroShot(c, W, H, t, who, name, kind) {
    const h = K[kind], p = P[kind], wide = W > H, u = Math.min(W, H), f = Math.floor(t * 12);
    if (t < 0.25) return shot(c, W, H, t, who, name, "miku");
    if (t < 0.95) { ground(c, W, H, kind, t, f); stand(c, p.full, W, H, (wide ? 1.35 : 1) * (1 + t * 0.12), { iwao: 0.42, renji: 0.62, goro: 0.62, shiden: 0.55, yuki: 0.5, hotaru: 0.45 }[kind] ?? 0.45, wide ? 0.06 : { iwao: 0.2, goro: 0.16, renji: 0.12 }[kind] ?? 0.08); return; }
    if (t < 1.45) return eyes(c, W, H, h, p.face, t, f, kind);
    if (t < 1.7) return breath(c, W, H, h, t);
    if (t < 1.86) {
      const neg = t >= 1.78, pale = kind === "yuki"; c.fillStyle = pale ? (neg ? C.ink : h.col) : neg ? h.col : C.paper; c.fillRect(0, 0, W, H); rays(c, W, H, W / 2, H / 2, u * 0.3, 40, pale && neg ? h.col : C.ink, neg ? 9 : 3);
      const i = p.cut, s = Math.min(W * 1.15 / i.width, H * 0.86 / i.height); c.drawImage(i, (W - i.width * s) / 2, (H - i.height * s) / 2, i.width * s, i.height * s); return;
    }
    const q = t - 1.83, sh = q < 0.35 ? u * (kind === "iwao" || kind === "goro" ? 0.03 : 0.016) * (1 - q / 0.35) : 0, z = 1.2 - 0.17 * out(q / 0.25) + Math.max(0, t - 2.17) * 0.048;
    c.fillStyle = C.ink; c.fillRect(0, 0, W, H); c.save(); c.translate((rnd(f) - 0.5) * 2 * sh, (rnd(f + 9) - 0.5) * 2 * sh);
    if (h.hit) { const [fx, fy, wy] = h.hit; cover(c, p.hit, W, H, fx, wide ? fy : wy, 0.5, wide ? 0.42 : 0.4, z); }
    else {   // no painted strike for these two: the pose stands in front of a drawing made here
      const k = 0.55 + 0.45 * out((q + 0.1) / 0.35), cy = H * (wide ? 0.45 : 0.42);
      if (kind === "kagari") { phoenix(c, W / 2, wide ? H * 0.72 : cy + H * 0.04, wide ? H * 0.8 : Math.min(W * 0.9, H * 0.5), k, f); } else { rays(c, W, H, W / 2, cy, u * 0.52, 60, h.col, f); disc(c, W / 2, cy, u * 0.47 * k, h.col); disc(c, W / 2, cy, u * 0.44 * k, C.ink); flies(c, W, H, k, 260, 40, W / 2, cy); }
      const i = p.hit, s = Math.min(W * (kind === "kagari" ? 0.95 : 1.5) / i.width, H * (wide ? 2.05 : 0.98) / i.height) * z / 1.05; c.drawImage(i, W / 2 - i.width * s * 0.5, H * (wide ? (kind === "kagari" ? 0.03 : 0.05) : kind === "kagari" ? 0.24 : 0.12), i.width * s, i.height * s);
    }
    c.restore(); if (t > 2.1) title(c, W, H, t, who, name);
  }
  // how each picture leaves the screen; k runs from 0 to 1
  function leave(c, old, W, H, k, kind) {
    const e = K[kind].exit, col = K[kind].col, pic = () => c.drawImage(old, 0, 0, W, H), u = Math.min(W, H), piece = (pts, dx, dy, a) => { let x = 0, y = 0; for (const q of pts) { x += q[0] / pts.length; y += q[1] / pts.length; } c.save(); c.translate(x + dx, y + dy); c.rotate(a); c.translate(-x, -y); poly(c, pts); c.clip(); pic(); c.restore(); };
    if (e === "burn") { pic(); const n = 70, hole = (g, add) => { c.beginPath(); for (let i = 0; i < n; i++) { const x = rnd(i * 1.3) * W, y = rnd(i * 2.9) * H, r = (k * 1.5 - (1 - y / H) * 0.45 - rnd(i * 4.7) * 0.25) * u * 0.42 + add; if (r > add) { c.moveTo(x + r, y); for (let a = 1; a <= 14; a++) { const q = a / 14 * 6.2832, d = r * (0.86 + rnd(i * 17 + a % 14) * 0.24); c.lineTo(x + Math.cos(q) * d, y + Math.sin(q) * d); } } } c.fill(); }; c.save(); c.globalCompositeOperation = "source-atop"; c.fillStyle = col; hole(0, u * 0.025); c.globalCompositeOperation = "destination-out"; hole(0, 0); c.restore(); }
    if (e === "dots") { const g = u / 13, R = g * 0.86 * (1 - k); c.save(); c.beginPath(); for (let y = 0; y < H + g; y += g) for (let x = 0; x < W + g; x += g) { const r = Math.max(0, R - g * 0.3 * k * rnd(x + y * 3)), up = k * k * H * 0.25 * rnd(x * 3 + y); c.moveTo(x + r, y - up); c.arc(x, y - up, r, 0, 7); } c.clip(); pic(); c.restore(); for (let i = 0; i < 70; i++) disc(c, rnd(i) * W, rnd(i * 3) * H - k * H * 0.3, u * 0.012 * Math.sin(Math.PI * k) * (0.4 + rnd(i * 7)), i % 3 ? col : C.paper); }
    if (e === "strips") for (let i = -4; i < 12; i++) { const s = H / 8, y = i * s, sl = H * 0.4, d = (i & 1 ? 1 : -1) * Math.pow(k, 1.6) * W * (1.2 + rnd(i + 9) * 0.5); c.save(); c.translate(d, -d / W * sl); poly(c, [[-2, y + sl], [W + 2, y], [W + 2, y + s + 1], [-2, y + s + sl + 1]]); c.clip(); pic(); c.restore(); }
    if (e === "zigzag") { const z = jag(W * 0.72, -20, W * 0.28, H + 20, 9, W * 0.13, 6), d = Math.pow(k, 1.8) * W * 0.95; for (const m of [-1, 1]) { c.save(); c.translate(m * d, 0); poly(c, [...z, [m < 0 ? -20 : W + 20, H + 20], [m < 0 ? -20 : W + 20, -20]]); c.clip(); pic(); c.restore(); } if (k < 0.3) { c.lineWidth = u * 0.02; c.strokeStyle = k < 0.15 ? C.paper : col; c.lineJoin = "miter"; c.beginPath(); z.forEach(([x, y]) => c.lineTo(x, y)); c.stroke(); } }
    if (e === "hole") { const g = Math.pow(Math.max(0, k - 0.12) / 0.88, 1.7) * Math.hypot(W, H) * 0.75 + u * 0.05 * (k > 0.05), n = 22, pt = r => Array.from({ length: n }, (_, i) => { const a = i / n * 6.2832, d = r * (i % 2 ? 1.25 : 0.85) * (0.85 + rnd(i) * 0.3); return [W / 2 + Math.cos(a) * d, H / 2 + Math.sin(a) * d]; }); pic(); c.fillStyle = col; poly(c, pt(g * 1.12 + u * 0.02)); c.fill(); c.save(); c.globalCompositeOperation = "destination-out"; poly(c, pt(g)); c.fill(); c.restore(); c.lineWidth = u * 0.006; c.strokeStyle = C.ink; if (k < 0.6) for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28 + 0.2; c.beginPath(); jag(W / 2 + Math.cos(a) * g, H / 2 + Math.sin(a) * g, W / 2 + Math.cos(a) * u * 0.9, H / 2 + Math.sin(a) * u * 0.9, 6, u * 0.03, i * 9).forEach(([x, y]) => c.lineTo(x, y)); c.stroke(); } }
    if (e === "crack" || e === "glass") {   // stone drops, glass flies apart
      const nx = W > H ? 7 : 4, ny = W > H ? 4 : 7, at = (i, j) => [W * (i + (i % nx ? (rnd(i * 5 + j * 11) - 0.5) * 0.8 : 0)) / nx, H * (j + (j % ny ? (rnd(i * 13 + j * 3) - 0.5) * 0.8 : 0)) / ny], q = Math.max(0, k - 0.18) / 0.82;
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = at(i, j), b = at(i + 1, j), d = at(i, j + 1), g = at(i + 1, j + 1); [[a, b, d], [b, g, d]].forEach((t3, m) => { const s = i * 31 + j * 7 + m, x = (t3[0][0] + t3[1][0] + t3[2][0]) / 3 - W / 2, y = (t3[0][1] + t3[1][1] + t3[2][1]) / 3 - H / 2; e === "crack" ? piece(t3, (rnd(s) - 0.5) * W * 0.15 * q, Math.pow(Math.max(0, q * 1.35 - rnd(s) * 0.35), 2) * H * 1.35, (rnd(s + 1) - 0.5) * 1.2 * q) : piece(t3, x * q * q * 3.4 + (rnd(s) - 0.5) * u * 0.4 * q, y * q * q * 3.4 + (rnd(s + 3) - 0.5) * u * 0.4 * q, (rnd(s + 1) - 0.5) * 3 * q); if (k < 0.22) { c.lineWidth = u * 0.005; c.strokeStyle = e === "crack" ? C.ink : col; poly(c, t3); c.stroke(); c.lineWidth *= 0.4; c.strokeStyle = C.paper; c.stroke(); } }); }
    }
  }
  function play(box, who, name, done, kind = "miku") {
    const cv = document.createElement("canvas"), c = cv.getContext("2d"), old = document.createElement("canvas"), W = innerWidth, H = innerHeight, dpr = dots(W, H);
    cv.width = old.width = W * dpr; cv.height = old.height = H * dpr; box.append(cv); c.scale(dpr, dpr); const o = old.getContext("2d"); o.scale(dpr, dpr); let last = false;
    const snd = K[kind].snd.slice(), calm = matchMedia("(prefers-reduced-motion: reduce)").matches; let t0 = null, warm = null, frames = 0, stop = false, said = false;
    const frame = now => { if (stop) return; t0 ??= now;
      if (P[kind]) warm ??= Object.values(P[kind]);
      if (now - t0 > 230 && (!warm || warm.length)) t0 = now - 230;   // the black screen holds until the pictures are ready
      let t = (now - t0) / 1000; while (snd.length && t >= snd[0][0]) SND.play(snd.shift()[1]); if (calm && t > 1.45 && t < 1.86) t = 1.95;
      if (t >= 0.3 && !said) { said = true; const i = SND.voice(kind, "line"); if (i >= 0) box.insertAdjacentHTML("beforeend", `<p>${SAY[kind][i]}</p>`); }
      if (t > 0.25 && t < 2.8) frames++; if (t >= END) { if (frames < 60) res = Math.max(0.5, res * 0.7); return done(); }
      if (t > 1.46 && !last) { last = true; shot(o, W, H, 2.79, who, name, kind); }   // the closing picture is made while the screen is dark
      c.clearRect(0, 0, W, H);
      if (warm?.length) c.drawImage(warm.pop(), 0, 0, 2, 2);   // sends one picture a frame to the graphics card behind the black strokes, so none of them stutters later
      if (t < 2.8) shot(c, W, H, t, who, name, kind);
      else if (kind !== "miku") leave(c, old, W, H, (t - 2.8) / 0.4, kind);
      else { const k = Math.pow((t - 2.8) / 0.4, 2) * 1.1, a = Math.atan2(H, W);   // the picture itself is cut in two and slides off the fight
        for (const d of [-1, 1]) { c.save(); c.translate(Math.cos(a) * d * W * 0.25 * k - Math.sin(a) * d * -W * k, Math.sin(a) * d * W * 0.25 * k - Math.cos(a) * d * H * k); c.beginPath(); c.moveTo(-60, -60 * H / W); c.lineTo(W + 60, H + 60 * H / W); if (d > 0) { c.lineTo(W + 60, -60); } else { c.lineTo(-60, H + 60); } c.closePath(); c.clip(); c.drawImage(old, 0, 0, W, H); c.restore(); }
        if (t < 2.88) cutLine(c, W, H, 1, Math.min(W, H) * 0.02, C.paper); }
      requestAnimationFrame(frame); };
    requestAnimationFrame(frame); return () => { stop = true; };
  }
  let box = null, seen = new WeakMap();
  // runs the scene and freezes the fight; false when the old cut-in should play. On Auto and at x2 or x3 each hero's scene plays once a fight
  function ult(kind, side, who, name) {
    if (S.opts.scenes === false || box || !ready(kind)) return false;
    const s = seen.get(B) || seen.set(B, new Set()).get(B), key = side + kind; if (s.has(key) && !B.net && (B.auto || B.speed > 1)) return false; s.add(key);
    box = document.createElement("button"); box.id = "ultscene"; box.setAttribute("aria-label", `${who}, ${name}. Skip`); box.innerHTML = `<span>${isPC() ? "Click" : "Tap"} to skip</span>`; document.body.append(box);
    let stop = () => {}; const end = () => { if (!box) return; stop(); clearTimeout(guard); box.remove(); box = null; drop(kind); }, guard = setTimeout(end, 6000);   // a hidden page or a broken picture never holds the fight
    box.onclick = () => { SND.hush(); end(); }; stop = play(box, who, name, end, kind); const mine = box; open(kind).then(() => { if (box !== mine) drop(kind); }, () => { if (box === mine) end(); });
    return true;
  }
  const tools = { C, rnd, out, brush, rays, drops, title, mark, jag, disc, say: SAY, col: kind => K[kind].col || C.red };   // shared with js/summon.js
  return { load, ult, prep, open, shot, leave, ready, tools, get on() { return !!box; } };
})();
