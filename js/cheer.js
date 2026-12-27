// =====================================================================
//  CHEER — the moment after a win: every hero of the winning side does an own move, one after another, and settles into
//  the victory pose; the light falls on whoever hit hardest. Pictures only: it sets u.ch while drawing and the
//  fight, the rewards and the server never look at it. A tap skips it.
// =====================================================================
const CHEER = (() => {
  // [drawing, seconds, height it reaches, turns round the body]; "land" marks how hard the feet come down at the end
  const MOVES = {
    miku:   { s: [["crouch", .16], ["spin", .36, 34], ["land", .2], ["sheath", .34]], land: 1 },
    kagari: { s: [["ult", .4, 10], ["atk", .22]], land: .7 },
    iwao:   { s: [["lift", .42, 12], ["smash", .34]], land: 2 },
    hotaru: { s: [["ult", .62, 20]], land: .4 },
    shiden: { s: [["crouch", .16], ["rise", .34, 40], ["done", .34]], land: .8 },
    renji:  { s: [["wheel", .46, 46, 1], ["land", .24]], land: 1 },
    yuki:   { s: [["twirl", .5, 22], ["cast", .26]], land: .4 },
    goro:   { s: [["wind", .22], ["upper", .4, 26]], land: 1.7 },
  };
  const len = k => MOVES[k].s.reduce((a, s) => a + s[1], 0), clamp = v => Math.max(0, Math.min(1, v)), out = v => 1 - (1 - v) ** 3;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let bits = [], shake = 0;
  // who celebrates: the winners' heroes, the hardest hitter first, the others from near to far
  function start() {
    const side = B.win || B.raid && !B.left ? "p" : B.mode === "pvp" && !B.left ? "e" : ""; bits = []; shake = 0;
    const who = B.units.filter(u => u.side === side && u.isHero && u.hp > 0 && MOVES[u.kind]); if (!who.length) return B.cheer = { who };
    const mvp = who.reduce((a, u) => (u.dealt || 0) > (a.dealt || 0) ? u : a); who.sort((a, b) => Math.hypot(a.hx - mvp.hx, a.hy - mvp.hy) - Math.hypot(b.hx - mvp.hx, b.hy - mvp.hy));
    const rate = B.speed > 1 ? 1.45 : 1; B.endAt = (calm.matches ? 1.1 : 2.75 / rate);   // faster for players who run the fights fast
    B.cheer = { who, mvp, rate };
  }
  // specks thrown up when the feet come down, in the hero's own colour. Fixed angles: no dice while drawing
  function land(u, f, t) { const n = 7 + Math.round(f * 4); for (let i = 0; i < n; i++) bits.push({ x: u.hx, y: u.hy, t, a: Math.PI * (.08 + .84 * i / (n - 1)), v: (46 + (i * 37 + u.cell * 11) % 34) * (.7 + f * .3), z: 2 + (i * 5 + u.cell) % 4 * .7, col: i % 3 ? ELEM[ELEM_OF[u.kind]].col : "#fff6e0" }); if (f > 1.5) shake = t; }
  function frame() {
    for (const u of B.units) u.ch = null; if (!B.over || INKSCENE.on) return; if (!B.cheer) start(); const { who, mvp, rate } = B.cheer; if (!who.length) return;
    const T = B.endT * rate, FROM = .45;
    who.forEach((u, i) => {
      const t = T - FROM - i * .13; if (t < 0) return; const M = MOVES[u.kind], end = len(u.kind), sc = usc(u);
      if (calm.matches || t >= end) {   // standing in the victory pose: a small settle, then breathing
        const q = t - end, b = Math.exp(-q * 7) * Math.sin(q * 22) * .07 * M.land; if (!u.chDone) { u.chDone = true; if (!calm.matches) land(u, M.land, T); }
        const br = calm.matches ? 0 : Math.sin(q * 2.6 + i) * .012; return u.ch = { pose: "win", hop: 0, rot: 0, sx: 1 + b - br * .5, sy: 1 - b + br };
      }
      let a = 0, k = 0; while (t >= a + M.s[k][1]) a += M.s[k++][1];
      const [pose, d, h = 0, rot = 0] = M.s[k], p = (t - a) / d, up = h * Math.sin(Math.PI * Math.pow(p, .8)) * sc / 1.35, st = h ? Math.cos(Math.PI * p) * .06 : -.05 * (1 - out(p));
      u.ch = { pose, hop: up, rot: rot * Math.PI * 2 * p, sx: 1 - st, sy: 1 + st };
    });
    // the camera eases in on the winners' side; the outer edge and the front row stay where they are, so nobody is cut off
    if (!calm.matches) { const q = clamp((T - .7) / 1.1), e = q * q * (3 - 2 * q), z = .2 * e, k = shake && T - shake < .35 ? (1 - (T - shake) / .35) ** 2 * 5 : 0; B.look = { x: mvp.side === "p" ? 0 : B.W, y: Math.max(...who.map(u => u.hy)), z, dx: Math.sin(T * 71) * k, dy: Math.sin(T * 57 + 1) * k * .7 }; }
  }
  // the losing half of the field falls into shade, light stays on the winners; drawn on the ground, under everybody
  function under(c) {
    const C = B.cheer; if (!B.over || !C || !C.who.length) return; const T = B.endT * C.rate, a = clamp((T - .4) / .6), { W, H } = B, l = C.mvp.side === "p";
    const g = c.createLinearGradient(l ? 0 : W, 0, l ? W : 0, 0); g.addColorStop(.3, "rgba(12,16,42,0)"); g.addColorStop(1, `rgba(12,16,42,${.62 * a})`); c.save(); c.fillStyle = g; c.fillRect(-W, -H, W * 3, H * 3);
    const m = C.mvp, r = 70 * usc(m) / 1.35, col = ELEM[ELEM_OF[m.kind]].col, o = out(clamp((T - .45) / .9)); c.translate(m.hx, m.hy); c.scale(1, .34); const q = c.createRadialGradient(0, 0, 0, 0, 0, r * o + 1); q.addColorStop(0, col + "88"); q.addColorStop(.7, col + "33"); q.addColorStop(1, col + "00"); c.fillStyle = q; c.beginPath(); c.arc(0, 0, r * o + 1, 0, Math.PI * 2); c.fill(); c.restore();
  }
  function over(c) {
    if (!B.over || !B.cheer || !B.cheer.who.length) return; const T = B.endT * B.cheer.rate; c.save();
    for (const b of bits) { const q = (T - b.t) / .7; if (q < 0 || q >= 1) continue; const o = out(q), x = b.x + Math.cos(b.a) * b.v * o, y = b.y - Math.sin(b.a) * b.v * .75 * o + 34 * q * q; c.globalAlpha = 1 - q * q; c.fillStyle = b.col; c.save(); c.translate(x, y); c.rotate(-b.a + q * 2); c.beginPath(); c.ellipse(0, 0, b.z * 2.1 * (1 - q * .6), b.z * .7, 0, 0, Math.PI * 2); c.fill(); c.restore(); }
    // petals drift across once the team has settled
    if (!calm.matches) for (let i = 0; i < 26; i++) { const t = T - .9 - (i * 7 % 26) * .05; if (t < 0) continue; const x = (i * 97 % 100) / 100 * (B.W + 80) - 60 + t * (22 + i * 5 % 17), y = -14 + t * (B.H * .28 + i * 13 % 60), s = 2.6 + i * 3 % 4 * .6; c.globalAlpha = .9 * clamp(t * 4); c.fillStyle = i % 4 ? "#ffb3c4" : "#ffe3a0"; c.save(); c.translate(x + Math.sin(t * 3 + i) * 9, y); c.rotate(t * 2 + i); c.scale(1, .35 + .65 * Math.abs(Math.sin(t * 4 + i))); c.beginPath(); c.ellipse(0, 0, s * 1.5, s, 0, 0, Math.PI * 2); c.fill(); c.restore(); }
    c.restore();
  }
  const skip = () => { if (B && B.over && B.cheer && B.endT > .5) B.endT = Math.max(B.endT, B.endAt || 0); };
  return { frame, under, over, skip };
})();
