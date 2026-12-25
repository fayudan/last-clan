// =====================================================================
//  GROUND — makes fighters stand on the floor. A dark touch under every sole (js/feet.js knows where they are), the
//  fighter's own shape thrown on the floor as a shadow, a little earth over the shoes, dust when somebody runs or lands.
//  Drawn in one pass before the fighters, so a shadow never lies on another fighter. Pictures only, nothing of the fight.
// =====================================================================
const GROUND = (() => {
  const TAU = Math.PI * 2, LEN = .34, SHEAR = .42;   // how long and how slanted the thrown shadow is
  const TONE = { waste: ["58,26,12", "214,168,104"], valley: ["12,32,22", "124,138,100"], snow: ["34,48,92", "232,236,248"], ash: ["10,6,12", "84,76,80"], arena: ["44,28,40", "206,196,186"] };   // shadow, earth
  const tone = () => TONE[B.mode === "arena" || B.mode === "pvp" ? "arena" : regionOf(campOf(B.stage || 1)).key] || TONE.waste;
  const shapes = new Map(), dust = [], seen = new WeakMap();
  // which drawing is on screen, and where it touches the floor
  function look(u) {
    const kind = u.art || u.kind, pose = heroPose(u), im = pose && ART.PIMG[kind]?.[pose]; if (im && im.naturalWidth) { const [ax, s] = ART.POSE[kind][pose]; return { im, ax, H: ART.SPRITE[kind][1] * s, feet: FEET[kind]?.[pose] || [], key: kind + pose }; }
    const i = ART.IMG[kind]; return i && i.naturalWidth ? { im: i, ax: ART.SPRITE[kind][0], H: ART.SPRITE[kind][1], feet: FEET[kind]?.idle || [], key: kind } : null;
  }
  // the drawing as a soft flat shape, faint at the head. Small on purpose: scaling it up blurs it
  function shape(l, col) {
    const key = l.key + col; let cv = shapes.get(key); if (cv) return cv;
    const h = 44, w = Math.max(8, Math.round(h * l.im.naturalWidth / l.im.naturalHeight)); cv = document.createElement("canvas"); cv.width = w + 12; cv.height = h + 12;
    const x = cv.getContext("2d"); x.imageSmoothingQuality = "high"; x.globalAlpha = .3; for (const [a, b] of [[0, 0], [1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2]]) x.drawImage(l.im, 6 + a, 6 + b, w, h);
    x.globalAlpha = 1; x.globalCompositeOperation = "source-in"; const g = x.createLinearGradient(0, 6, 0, h + 6); g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(.45, `rgba(${col},.55)`); g.addColorStop(1, `rgba(${col},1)`); x.fillStyle = g; x.fillRect(0, 0, w + 12, h + 12);
    if (shapes.size > 90) shapes.clear(); shapes.set(key, cv); return cv;
  }
  // a soft flat ellipse
  function pool(c, x, y, rx, ry, col, a) {
    c.save(); c.translate(x, y); c.scale(rx, ry); const g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(.55, `rgba(${col},${a * .62})`); g.addColorStop(1, `rgba(${col},0)`);
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, 1, 0, TAU); c.fill(); c.restore();
  }
  const span = f => f.length ? [Math.min(...f.map(p => p[0])), Math.max(...f.map(p => p[1])), f.reduce((s, p) => s + p[2], 0) / f.length] : [-12, 12, 0];
  // the middle of a fighter's stance on the field, for the rings of whose turn it is and who can be hit
  function spot(u, x = u.x, y = u.y) { const sc = usc(u), [a, b, m] = span(FEET[u.art || u.kind]?.idle || []); return [x + (a + b) / 2 * u.facing * sc, y + m * sc, Math.max(22, (b - a) / 2 + 9) * sc]; }
  const puff = (x, y, dir, s) => { if (dust.length < 24) dust.push({ x, y, dir, s, t: B.time }); };
  const hopOf = u => B.over && B.win && u.side === "p" && u.hp > 0 ? Math.abs(Math.sin(B.endT * 7 + u.cell)) * 16 : u.hop || 0;
  function draw(c) {
    const [dark, earth] = tone();
    for (const u of B.units) {
      if (u.hp <= 0 && u.deadT > .6) continue; const l = look(u); if (!l) continue;
      const sc = usc(u) * (u.lunge?.cut ? u.tw || 1 : 1), hop = hopOf(u), near = Math.max(0, 1 - hop / 70), fade = (u.hp <= 0 ? Math.max(0, 1 - u.deadT / .6) : u.fade ?? 1), [a, b, m] = span(l.feet), w = l.H * l.im.naturalWidth / l.im.naturalHeight;
      c.save(); c.translate(u.x + (u.push || 0) + (u.kb > 0 ? u.kbDir * 10 * u.kb : 0), u.y); c.scale(u.facing * sc, sc); c.globalAlpha = fade;
      // thrown shape: hinged at the soles, laid towards the viewer
      { const s = shape(l, dark), k = l.H / 44; c.save(); c.globalAlpha = fade * .6 * (.35 + .65 * near); c.transform(1, 0, -SHEAR * u.facing, -LEN, 0, m * .5 + hop * .1); c.imageSmoothingQuality = "high"; c.drawImage(s, -l.ax * w - 6 * k, -l.H - 6 * k, s.width * k, s.height * k); c.restore(); }
      pool(c, (a + b) / 2, m * .8 + .6, (b - a) / 2 + 9, 5.2 + Math.abs(m) * .5, dark, .5 * (.4 + .6 * near));
      if (near > .75) for (const [x0, x1, y] of l.feet) pool(c, (x0 + x1) / 2, y - .2, (x1 - x0) / 2 + 5, 3.6, dark, .95 * near);
      c.restore();
      // dust: a push off, a landing
      const p = seen.get(u) || { hop: 0, run: false }, run = !!u.lunge && !u.lunge.cut && u.lunge.t > .16 && u.lunge.t < .5;
      if (run && !p.run) puff(u.hx, u.hy, -u.facing, sc); if (p.hop > 8 && hop < 3) { puff(u.x - 8 * sc, u.y, -1, sc); puff(u.x + 8 * sc, u.y, 1, sc); }
      if (p.run && !run && u.lunge) puff(u.x, u.y, u.facing, sc * .8);
      p.hop = hop; p.run = run; seen.set(u, p);
    }
    for (let i = dust.length; i--;) { const d = dust[i], q = (B.time - d.t) / .5; if (!(q >= 0 && q < 1)) { dust.splice(i, 1); continue; }
      const o = 1 - Math.pow(1 - q, 3); for (let j = 0; j < 4; j++) pool(c, d.x + d.dir * (5 + j * 6) * o * d.s, d.y - (2 + j % 2 * 4) * o * d.s, (4 + j + o * 5) * d.s, (2.5 + o * 3.4) * d.s, earth, .6 * (1 - q)); }
  }
  // earth over the soles, drawn right after the fighter (in its own place and size)
  function dirt(c, u, sc) {
    if (hopOf(u) > 3 || B.dim) return; const l = look(u); if (!l) return; const earth = tone()[1]; c.save(); c.scale(u.facing * sc, sc);
    for (const [x0, x1, y] of l.feet) pool(c, (x0 + x1) / 2, y + .5, (x1 - x0) / 2 + 1.5, 1.1, earth, .5); c.restore();
  }
  function ring(c, u, col, a, w) { const [x, y, r] = spot(u, u.hx, u.hy); c.save(); c.globalAlpha = a; c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.ellipse(x, y, r, r * .36, 0, 0, TAU); c.stroke(); c.globalAlpha = a * .16; c.fillStyle = col; c.fill(); c.restore(); }
  return { draw, dirt, ring, spot };
})();
