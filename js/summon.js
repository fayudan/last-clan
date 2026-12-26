// =====================================================================
//  SUMMON SCENE — a brush draws a circle on black paper, a seal is stamped into it, and its sign and colour tell what is coming:
//  grey arms, violet power, red treasure (artifact) or the gold clan sign (hero). The seal breaks; heroes and new artifacts step out of the ink one by one.
//  Rewards are already saved when it starts. A tap moves on, Skip ends it.
// =====================================================================
const RITUAL = (() => {
  const { C, rnd, out, brush, rays, drops, title, mark, jag, disc } = INKSCENE.tools, GRADE = ["#8f897c", "#703eaa", C.red, "#dea01c"];
  const gradeOf = x => x.hero ? (x.isNew || x.n > 3 ? 3 : 1) : x.art ? 2 : x.item && x.item.rarity > 1 ? 1 : 0;
  const starring = x => gradeOf(x) === 3 || x.fresh;
  let box = null, leave = null;

  // the circle, the ten small marks around it and the seal. gold lands red first and turns gold with a second blow
  const HIT = 1, END = g => g === 3 ? 2.75 : 2.05;
  function ritual(c, W, H, t, all, g) {
    const u = Math.min(W, H * 0.7), x = W / 2, y = H * 0.44, R = u * 0.36, f = Math.floor(t * 12), late = g === 3 ? 0.7 : 0, now = g === 3 && t < HIT + 0.6 ? 2 : g, col = GRADE[now];
    if (t < 0.22) { for (let i = 0; i < 5; i++) { const q = H * (i + 0.5) / 5, d = i % 2; brush(c, d ? W * 1.1 : -W * 0.1, q, d ? -W * 0.2 : W * 1.2, q + (d ? 24 : -24), H / 5 * 1.6, out((t - i * 0.02) / 0.13), C.ink, i * 50); } return; }
    c.fillStyle = C.ink; c.fillRect(0, 0, W, H);
    const blow = t >= HIT + 0.6 && late ? t - HIT - 0.6 : t - HIT, sh = blow >= 0 && blow < 0.22 ? u * 0.03 * (1 - blow / 0.22) : 0;
    c.save(); c.translate((rnd(f * 3) - 0.5) * 2 * sh, (rnd(f * 3 + 1) - 0.5) * 2 * sh);
    if (t >= HIT) rays(c, W, H, x, y, R * (1.5 - 0.25 * Math.min(1, blow * 3)), 46, col, f % 3 * 7 + 2);
    const k = out((t - 0.22) / 0.6);   // the brushed circle, each bristle runs dry at its own point
    c.lineCap = "round"; c.strokeStyle = C.paper;
    for (let i = 0; i < 26; i++) {   // full where the brush lands, thinner on the way round, dry and lifting at the end
      const o = i / 25 - 0.5, e = Math.abs(o) * 2, stop = k * (1 - rnd(i * 3.1) * 0.13 * (0.25 + e)); let on = false; c.lineWidth = u * 0.0046 * (1.5 - e * 0.8); c.beginPath();
      for (let j = rnd(i) * 1.6; j / 72 < stop; j++) {
        const p = j / 72, w = u * (0.05 + 0.045 * (1 - p) ** 2 + 0.012 * Math.sin(p * 9)), a = -2.05 + p * 6.35, q = R * (1.035 - 0.07 * p) + o * w; if (p > 0.45 && rnd(i * 7 + Math.floor(j / 7) * 3.3) < (p - 0.45) * 0.95) { on = false; continue; }
        c[on ? "lineTo" : "moveTo"](x + Math.cos(a) * q, y + Math.sin(a) * q); on = true;
      }
      c.stroke();
    }
    if (all.length > 1) all.forEach((r, i) => { const s = t - 0.5 - i * 0.04, a = -Math.PI / 2 + i / all.length * 6.2832; if (s > 0) disc(c, x + Math.cos(a) * R * 1.3, y + Math.sin(a) * R * 1.3, u * 0.017 * (s < 0.08 ? 1.7 : 1), GRADE[t < HIT ? 0 : gradeOf(r) === 3 && t < HIT + 0.6 ? 2 : gradeOf(r)]); });
    if (t > 0.8) {
      const s = u * (now % 2 ? 0.52 : 0.46) * (t < HIT ? 2.3 - 1.3 * ((t - 0.8) / 0.2) ** 2 : late && blow < 0.09 && t > HIT + 0.5 ? 1.18 : 1), split = Math.max(0, t - HIT - 0.55 - late), gap = Math.min(1, split / 0.4) ** 2 * u * 0.7;
      if (t < HIT) c.globalAlpha = (t - 0.8) / 0.2;
      if (split <= 0) { c.save(); c.translate(x, y); c.rotate(-0.07); mark(c, s, now); if (blow > 0.22 + (late && t < HIT + 0.6 ? 9 : 0)) { c.strokeStyle = C.ink; c.lineWidth = u * 0.006; c.lineJoin = "miter"; c.beginPath(); const l = jag(s * 0.42, -s * 0.52, -s * 0.36, s * 0.52, 7, s * 0.07, 4); l.slice(0, 2 + Math.floor((blow - 0.22) * 24)).forEach(([a, b]) => c.lineTo(a, b)); c.stroke(); } c.restore(); }
      else for (const d of [-1, 1]) {   // broken along the crack, light in between
        c.save(); c.translate(x + d * gap * 0.8, y + d * gap * 0.35); c.rotate(-0.07 + d * gap / u * 0.9); const l = jag(s * 0.42, -s * 0.52, -s * 0.36, s * 0.52, 7, s * 0.07, 4); c.beginPath(); l.forEach(([a, b]) => c.lineTo(a, b)); c.lineTo(d * s, s); c.lineTo(d * s, -s); c.closePath(); c.clip(); mark(c, s, now); c.restore();
      }
      c.globalAlpha = 1;
      if (t >= HIT) drops(c, W, H, 40, blow / 0.25, col, 5);
      if (split > 0) { const w = Math.hypot(W, H) * Math.min(1, split / 0.42) ** 3 * 1.2 + u * 0.01, l = jag(x + W * 0.7, -H * 0.15, x - W * 0.7, H * 1.1, 13, u * 0.05, 9); c.fillStyle = C.paper; c.beginPath(); l.forEach(([a, b]) => c.lineTo(a - w, b - w * 0.4)); l.reverse().forEach(([a, b]) => c.lineTo(a + w, b + w * 0.4)); c.fill(); }
    }
    c.restore();
  }

  // a hero or a new artifact: shadow first, then the ink opens
  const REV = 1.9;
  function reveal(c, W, H, t, x, pic) {
    const u = Math.min(W, H * 0.75), f = Math.floor(t * 12), col = x.hero ? INKSCENE.tools.col(x.hero) : C.red, cy = H * 0.4, q = t - 0.42, sh = q > 0 && q < 0.25 ? u * 0.02 * (1 - q / 0.25) : 0;
    c.fillStyle = C.paper; c.fillRect(0, 0, W, H); c.save(); c.translate((rnd(f) - 0.5) * 2 * sh, (rnd(f + 9) - 0.5) * 2 * sh);
    if (q > 0) rays(c, W, H, W / 2, cy, u * (0.46 + 0.25 * out(q / 0.4)), 40, col, 3);
    disc(c, W / 2, cy, u * 0.43 * out(t / 0.3), t < 0.42 && !x.hero ? C.ink : col);
    if (pic) {
      const im = pic.im, s = x.hero ? Math.min(H * 0.86 / im.height, Math.max(W * 1.15, u * 1.2) / im.width) : u * 0.52 / im.height, w = im.width * s, h = im.height * s, X = W / 2 - w / 2, Y = x.hero ? H * 0.92 - h : cy - h / 2, slide = (1 - out((t - 0.12) / 0.26)) * W * 0.3;
      if (t < 0.42) { if (t > 0.12) c.drawImage(x.hero ? pic.shade : pic.light, X - slide, Y, w, h); }
      else { if (q < 0.45) c.drawImage(x.hero ? pic.shade : pic.light, X, Y, w, h); c.save(); c.beginPath(); const r = Math.hypot(w, h) * out(q / 0.45) * 0.75; for (let i = 0; i < 26; i++) { const a = i / 26 * 6.2832, d = r * (0.86 + rnd(f * 0 + i) * 0.28); c.lineTo(W / 2 + Math.cos(a) * d, cy + Math.sin(a) * d); } c.clip(); c.drawImage(im, X, Y, w, h); c.restore(); }
    }
    c.restore(); if (q > 0) drops(c, W, H, 34, q / 0.3, C.ink, 5);
    if (t > 0.75) title(c, W, H, t + 1.35, x.hero ? (x.isNew ? "New hero" : `Hero shards x${x.n}`) : x.sub, x.hero ? HEROES[x.hero].name : ARTS[x.art].name);
  }

  const file = x => x.hero ? `art/${x.hero}-big.webp` : `art/a-${x.art}.webp`;
  async function open(x) {
    const im = new Image(); im.src = file(x); await im.decode();
    const flat = col => { const v = document.createElement("canvas"), q = v.getContext("2d"); v.width = im.width; v.height = im.height; q.drawImage(im, 0, 0); q.globalCompositeOperation = "source-in"; q.fillStyle = col; q.fillRect(0, 0, v.width, v.height); return v; };
    return { im, shade: flat(C.ink), light: flat(C.paper) };
  }
  // shows the results and calls done once, whatever happens; false when the scenes are switched off
  function play(all, done) {
    if (S.opts.scenes === false || box) return false;
    const stars = all.filter(starring).sort((a, b) => gradeOf(a) - gradeOf(b)), g = Math.max(...all.map(gradeOf)), calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    box = document.createElement("div"); box.id = "ritual"; box.innerHTML = `<canvas></canvas><button class="rnext" aria-label="Continue"></button><button class="rskip">Skip</button><span hidden>${isPC() ? "Click" : "Tap"} to continue</span>`; document.body.append(box);
    const mine = box, cv = box.firstChild, c = cv.getContext("2d"), hint = box.lastChild; let W, H, step = -1, t0 = 0, drawn = -1, snd = [], pics = stars.map(x => open(x).catch(() => null)), pic = null;
    const fit = () => { const d = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; c.scale(d, d); drawn = -1; };
    const end = () => { if (box !== mine) return; removeEventListener("resize", fit); removeEventListener("keydown", key, true); mine.remove(); box = leave = null; done(); };
    const len = () => step < 0 ? END(g) : REV;
    const next = async () => {
      const n = step + 1; if (n >= stars.length) return end();
      const p = await Promise.race([pics[n], new Promise(r => setTimeout(r, 4000, null))]); if (box !== mine || step !== n - 1) return;   // a slow picture never holds the rewards
      step = n; pic = p; t0 = performance.now(); drawn = -1; hint.hidden = true; snd = [[0.05, "brush"], [0.42, "taiko"], [0.44, gradeOf(stars[n]) === 3 ? "ult" : "skill"], [0.78, "brush"], [1.05, "stamp"]];
      mine.querySelector(".rnext").setAttribute("aria-label", `${stars[n].hero ? HEROES[stars[n].hero].name : ARTS[stars[n].art].name}. Continue`);
    };
    const key = e => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); end(); } else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); tap(); } };
    const tap = () => { const t = (performance.now() - t0) / 1000; if (step >= 0 && t < 0.9) { t0 -= (1.45 - t) * 1000; snd = []; } else if (t > 0.3) { snd = []; next(); } };   // the first tap finishes a drawing, the next one moves on
    const frame = now => {
      if (box !== mine) return; let t = Math.max(0, (now - t0) / 1000); while (snd.length && t >= snd[0][0]) SND.play(snd.shift()[1]);
      if (calm) t = step < 0 ? END(g) : REV; const over = t >= len(), d = over ? 1e6 : Math.floor(t * 24);
      try { if (d !== drawn) { drawn = d; const s = Math.min(t, len()); step < 0 ? (c.clearRect(0, 0, W, H), ritual(c, W, H, s, all, g)) : reveal(c, W, H, s, stars[step], pic); } } catch (e) { console.error(e); return end(); }
      if (step >= 0 && t > 1.3) hint.hidden = false;
      if (over && step < 0 && !frame.gone) { frame.gone = true; next(); }
      requestAnimationFrame(frame);
    };
    leave = end; mine.querySelector(".rnext").onclick = tap; mine.querySelector(".rskip").onclick = end; addEventListener("resize", fit); addEventListener("keydown", key, true);
    fit(); t0 = performance.now(); snd = [[0, "brush"], [0.24, "brush"], [HIT, "stamp"], ...(g === 3 ? [[HIT + 0.6, "taiko"]] : []), [HIT + 0.55 + (g === 3 ? 0.7 : 0), "swing"]]; requestAnimationFrame(frame); return true;
  }
  return { play, gradeOf, ritual, reveal, get on() { return !!box; } };
})();
