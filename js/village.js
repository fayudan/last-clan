// =====================================================================
//  KÖY — izometrik sığınak, binalar ve dolaşan kahramanlar
// =====================================================================
const V = { cx: null, cy: null, scale: 1, pointers: new Map(), moved: false, walkers: [], pops: [], popT: 0, ctx: null };
function villageInit() {
  const cv = $("vc"), wrap = $("villageWrap"), dpr = window.devicePixelRatio || 1;
  const w = wrap.clientWidth, h = wrap.clientHeight;
  cv.width = w * dpr; cv.height = h * dpr; cv.style.width = w + "px"; cv.style.height = h + "px";
  Object.assign(V, { w, h, dpr, ctx: cv.getContext("2d") }); V.ctx.imageSmoothingQuality = "high";
  if (V.cx === null) { const c = ART.iso(GRID / 2, GRID / 2); V.cx = c[0]; V.cy = c[1] - 30; V.scale = clamp(w / 430, 0.6, 1.2); }
  cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); V.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY }); V.moved = false; V.pinch = null; };
  cv.onpointermove = e => {
    const p = V.pointers.get(e.pointerId); if (!p) return;
    if (V.pointers.size === 1) {
      const dx = e.clientX - p.x, dy = e.clientY - p.y;
      if (Math.abs(dx) + Math.abs(dy) > 1) { V.cx -= dx / V.scale; V.cy -= dy / V.scale; }
      if (Math.hypot(e.clientX - (p.sx ?? (p.sx = p.x)), e.clientY - (p.sy ?? (p.sy = p.y))) > 8) V.moved = true;
    } else {
      const pts = [...V.pointers.values()], d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (V.pinch) V.scale = clamp(V.scale * d / V.pinch, 0.4, 1.8); V.pinch = d; V.moved = true;
    }
    p.x = e.clientX; p.y = e.clientY; clampCam();
  };
  cv.onpointerup = cv.onpointercancel = e => {
    if (V.pointers.size === 1 && !V.moved && e.type === "pointerup") { const r = cv.getBoundingClientRect(); villageTap(e.clientX - r.left, e.clientY - r.top); }
    V.pointers.delete(e.pointerId); if (V.pointers.size < 2) V.pinch = null;
  };
  cv.onwheel = e => { e.preventDefault(); V.scale = clamp(V.scale * (1 - e.deltaY * 0.001), 0.4, 1.8); };
  syncWalkers();
}
function clampCam() { V.cx = clamp(V.cx, -GRID * 32, GRID * 32); V.cy = clamp(V.cy, -60, GRID * 32); }
const toWorld = (sx, sy) => [(sx - V.w / 2) / V.scale + V.cx, (sy - V.h / 2) / V.scale + V.cy];
function inBuilding(x, y, m = 0.2) { return Object.values(BUILDINGS).some(b => x > b.pos[0] - m && x < b.pos[0] + b.pos[2] + m && y > b.pos[1] - m && y < b.pos[1] + b.pos[2] + m); }
function randomSpot() { for (let i = 0; i < 40; i++) { const x = 0.8 + Math.random() * (GRID - 1.6), y = 0.8 + Math.random() * (GRID - 1.6); if (!inBuilding(x, y)) return [x, y]; } return [9.5, 9.5]; }
function syncWalkers() {
  const ids = Object.keys(S.heroes).filter(available);
  V.walkers = V.walkers.filter(w => ids.includes(w.id));
  for (const id of ids) if (!V.walkers.find(w => w.id === id)) { const [x, y] = randomSpot(); V.walkers.push({ id, x, y, tx: x, ty: y, wait: Math.random() * 2, facing: 1, walk: false, t: Math.random() * 9 }); }
}
function buildingBox(k) {
  const [gx, gy, s] = BUILDINGS[k].pos;
  return { x0: ART.iso(gx, gy + s)[0], x1: ART.iso(gx + s, gy)[0], y0: ART.iso(gx, gy)[1] - BUILDINGS[k].h, y1: ART.iso(gx + s, gy + s)[1] };
}
function villageTap(sx, sy) {
  const [wx, wy] = toWorld(sx, sy);
  for (const w of V.walkers) { const [px, py] = ART.iso(w.x, w.y); if (Math.abs(wx - px) < 18 && wy < py + 4 && wy > py - 60) return ACT.hsheet(w.id); }
  const ks = Object.keys(BUILDINGS).sort((a, b) => { const A = BUILDINGS[a].pos, Bp = BUILDINGS[b].pos; return (Bp[0] + Bp[1] + Bp[2]) - (A[0] + A[1] + A[2]); });
  for (const k of ks) { const b = buildingBox(k); if (wx > b.x0 && wx < b.x1 && wy > b.y0 && wy < b.y1) return ACT.bsheet(k); }
}
function updateVillage(dt) {
  syncWalkers();
  for (const w of V.walkers) {
    w.t += dt;
    if (w.wait > 0) { w.wait -= dt; w.walk = false; continue; }
    const dx = w.tx - w.x, dy = w.ty - w.y, d = Math.hypot(dx, dy);
    if (d < 0.05) { w.wait = 1 + Math.random() * 3; [w.tx, w.ty] = randomSpot(); continue; }
    const sp = Math.min(d, 1.3 * dt); w.x += dx / d * sp; w.y += dy / d * sp; w.walk = true;
    w.facing = (dx - dy) >= 0 ? 1 : -1;
  }
  V.popT -= dt;
  if (V.popT <= 0) { V.popT = 2.5; const k = rnd(["scrap", "food", "reactor"]); V.pops.push({ k, t: 0, icon: k === "reactor" ? "💠" : RES[k].icon }); }
  V.pops = V.pops.filter(p => (p.t += dt) < 1.6);
}
function drawVillage(now) {
  const c = V.ctx; if (!c) return;
  const t = now / 1000;
  c.setTransform(V.dpr, 0, 0, V.dpr, 0, 0);
  const g = c.createLinearGradient(0, 0, 0, V.h); g.addColorStop(0, "#2b231a"); g.addColorStop(1, "#1b1712");
  c.fillStyle = g; c.fillRect(0, 0, V.w, V.h);
  c.translate(V.w / 2, V.h / 2); c.scale(V.scale, V.scale); c.translate(-V.cx, -V.cy);
  ART.ground(c, GRID);
  const items = [];
  for (const k in BUILDINGS) { const [gx, gy, s] = BUILDINGS[k].pos; items.push({ d: gx + gy + s, f: () => { const h = ART.bimg(c, k, gx, gy, s); if (h) BUILDINGS[k].h = Math.round(h); else ART.BUILD[k](c, gx, gy, s, S.b[k], t); } }); }
  for (const [k, x, y] of VILLAGE_DECOR) items.push({ d: x + y, f: () => ART.dimg(c, k, x, y, t) || ART.DECOR[k]?.(c, x, y, t) });
  for (const w of V.walkers) items.push({ d: w.x + w.y, f: () => {
    const [px, py] = ART.iso(w.x, w.y); c.save(); c.translate(px, py);
    c.fillStyle = "#0005"; c.beginPath(); c.ellipse(0, 0, 9, 4, 0, 0, ART.TAU); c.fill();
    const sc = 0.85 * (ART.SCALE[w.id] || 1); c.scale(w.facing * sc, sc); const st = { t: w.t, walk: w.walk, atk: -1 }; ART.chibi(c, w.id, st) || ART.unit(c, w.id, st); c.restore();
  } });
  items.sort((a, b) => a.d - b.d).forEach(i => i.f());
  // etiketler
  c.font = "bold 11px -apple-system, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle";
  for (const k in BUILDINGS) {
    const [gx, gy, s] = BUILDINGS[k].pos, m = ART.iso(gx + s / 2, gy + s / 2), y = m[1] - BUILDINGS[k].h + 6;
    c.fillStyle = "#000a"; ART.rr(c, m[0] - 22, y - 9, 44, 18, 9); c.fill(); ICON.draw(c, BUILDINGS[k].icon, m[0] - 9, y, 15); c.fillStyle = "#fff"; c.fillText(S.b[k], m[0] + 8, y);
    if (S.build && S.build.key === k) {
      const p = progress("build");
      c.fillStyle = "#000c"; ART.rr(c, m[0] - 30, y + 12, 60, 8, 4); c.fill();
      c.fillStyle = "#ffc93c"; ART.rr(c, m[0] - 29, y + 13, 58 * (p ? p.frac : 0), 6, 3); c.fill();
      ICON.draw(c, "hammer", m[0] + 38 + Math.sin(t * 10) * 2, y + 16, 16);
    }
  }
  for (const p of V.pops) {
    const k = p.k, [gx, gy, s] = BUILDINGS[k].pos, m = ART.iso(gx + s / 2, gy + s / 2);
    c.globalAlpha = 1 - p.t / 1.6; c.font = "bold 14px -apple-system, sans-serif"; c.fillStyle = "#fff";
    const py = m[1] - BUILDINGS[k].h - 6 - p.t * 22; c.fillText("+", m[0] + 12, py); ICON.draw(c, p.icon, m[0] + 26, py, 18); c.globalAlpha = 1;
  }
  for (const w of V.walkers) {
    const [px, py] = ART.iso(w.x, w.y); c.font = "bold 9px -apple-system, sans-serif"; c.fillStyle = "#fff"; c.globalAlpha = .8;
    c.fillText(HEROES[w.id].name, px, py - 64 * (ART.SCALE[w.id] || 1)); c.globalAlpha = 1;
  }
}

