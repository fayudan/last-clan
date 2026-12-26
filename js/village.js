// =====================================================================
//  KÖY — bulutların üstünde dağ köyü, binalar ve dolaşan kahramanlar
//  Bütün konumlar boyalı arka planın biriminde: 434 x 768
// =====================================================================
const VW = 434, VH = 768;
const V = { k: 1, ox: 0, walkers: [], pops: [], popT: 0, ctx: null };
const VBG = new Image(); VBG.src = "art/bg-village.jpg";
// where each building stands: centre x, bottom y, width
const VSPOT = { hq: [236, 268, 172], lab: [116, 352, 112], reactor: [310, 372, 112], scrap: [138, 468, 114], food: [304, 480, 114], dojo: [92, 582, 116], barracks: [268, 606, 118] };
// the stairs and paths heroes walk on: points and the links between them
const VPATH = [[233, 262], [212, 308], [200, 320], [242, 342], [190, 345], [180, 414], [212, 432], [244, 436], [234, 458], [206, 526], [186, 545], [168, 564], [150, 594], [214, 688], [280, 742]];
const VLINK = [[0, 1], [1, 2], [2, 3], [2, 4], [4, 5], [5, 6], [6, 7], [6, 8], [8, 9], [9, 10], [10, 11], [11, 12], [12, 13], [13, 14]];
const VNEXT = VPATH.map((_, i) => VLINK.filter(l => l.includes(i)).map(l => l[0] === i ? l[1] : l[0]));
const VLAMP = [[206, 238], [263, 243], [233, 330], [122, 590], [179, 576], [258, 670]];
const VLEAF = Array.from({ length: 16 }, () => ({ x: Math.random() * VW, y: Math.random() * VH, s: 0.6 + Math.random() * 0.8, p: Math.random() * 6 }));
const VCLOUD = [[60, 690, 190, 46, 5], [380, 700, 170, 50, -4], [30, 250, 120, 26, 6], [410, 270, 110, 24, -5], [230, 760, 260, 44, 3]];
const vbox = k => { const [x, y, w] = VSPOT[k], im = ART.BIMG[k], h = im.naturalWidth ? w * im.naturalHeight / im.naturalWidth : w; return { x: x - w / 2, y: y - h, w, h }; };

function villageInit() {
  const cv = $("vc"), wrap = $("villageWrap"), dpr = window.devicePixelRatio || 1, w = wrap.clientWidth, h = wrap.clientHeight;
  cv.width = w * dpr; cv.height = h * dpr; cv.style.width = w + "px"; cv.style.height = h + "px";
  // fill the screen from the top; the foot of the mountain may be cut, but never the lowest buildings (y 625)
  const k = Math.min(Math.max(w / VW, h / VH), h / 625);
  Object.assign(V, { w, h, dpr, k, ox: (w - VW * k) / 2, ctx: cv.getContext("2d"), back: null }); V.ctx.imageSmoothingQuality = "high";
  cv.onclick = e => { const r = cv.getBoundingClientRect(); villageTap((e.clientX - r.left - V.ox) / V.k, (e.clientY - r.top) / V.k); };
  syncWalkers();
}
function syncWalkers() {
  const ids = [...S.team, ...Object.keys(S.heroes).filter(id => !S.team.includes(id))].filter(available).slice(0, 5);   // the paths are narrow: team first, five at most
  V.walkers = V.walkers.filter(w => ids.includes(w.id));
  for (const id of ids) if (!V.walkers.find(w => w.id === id)) {
    const used = V.walkers.map(w => w.at), free = VPATH.map((_, i) => i).filter(i => i > 0 && i < 13 && !used.some(u => Math.abs(u - i) < 2)), at = rnd(free.length ? free : [6]);
    V.walkers.push({ id, at, to: at, x: VPATH[at][0], y: VPATH[at][1], wait: Math.random() * 3, facing: 1, walk: false, t: Math.random() * 9 });
  }
}
function villageTap(x, y) {
  for (const w of [...V.walkers].sort((a, b) => b.y - a.y)) if (Math.abs(x - w.x) < 18 && y < w.y + 4 && y > w.y - 56) return ACT.hsheet(w.id);
  for (const k of Object.keys(VSPOT).sort((a, b) => VSPOT[b][1] - VSPOT[a][1])) { const b = vbox(k); if (x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h + 14) return ACT.bsheet(k); }
}
function updateVillage(dt) {
  syncWalkers();
  for (const w of V.walkers) {
    w.t += dt;
    if (w.wait > 0) { w.wait -= dt; w.walk = false; continue; }
    const [tx, ty] = VPATH[w.to], dx = tx - w.x, dy = ty - w.y, d = Math.hypot(dx, dy);
    if (d < 1) {
      const came = w.at; w.at = w.to; if (Math.random() < 0.4) w.wait = 1.5 + Math.random() * 4;
      const nx = VNEXT[w.at], on = nx.filter(i => i !== came); w.to = rnd(on.length ? on : nx); continue;
    }
    const s = Math.min(d, 22 * dt); w.x += dx / d * s; w.y += dy / d * s; w.walk = true; w.facing = dx >= 0 ? 1 : -1;
  }
  for (const p of VLEAF) { p.y += 14 * p.s * dt; p.x += (Math.sin(p.y * 0.03 + p.p) * 12 - 6) * dt; if (p.y > VH) { p.y = -6; p.x = Math.random() * (VW + 60); } }
  V.popT -= dt;
  if (V.popT <= 0) { V.popT = 2.5; const k = rnd(["scrap", "food", "reactor"]); V.pops.push({ k, t: 0, icon: k === "reactor" ? "💠" : RES[k].icon }); }
  V.pops = V.pops.filter(p => (p.t += dt) < 1.6);
}
function vglow(c, x, y, rx, ry, col, a) {   // soft round light or cloud
  c.save(); c.translate(x, y); c.scale(1, ry / rx); c.globalAlpha = a; const g = c.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, col); g.addColorStop(1, col + "00");
  c.fillStyle = g; c.beginPath(); c.arc(0, 0, rx, 0, ART.TAU); c.fill(); c.restore();
}
// a screen wider than the painting: the mountain fades out into a soft, larger copy of the same sky
function wideBack() {
  const mk = () => Object.assign(document.createElement("canvas"), { width: V.w * V.dpr, height: V.h * V.dpr }), out = mk(), o = out.getContext("2d"), art = mk(), a = art.getContext("2d"), s = Math.max(V.w / VW, V.h / VH), w = VW * V.k;
  o.scale(V.dpr, V.dpr); a.scale(V.dpr, V.dpr);
  o.filter = `blur(${14 * V.dpr}px)`; o.drawImage(VBG, (V.w - VW * s) / 2, 0, VW * s, VH * s); o.filter = "none"; o.fillStyle = "#10141f70"; o.fillRect(0, 0, V.w, V.h);
  a.drawImage(VBG, V.ox, 0, w, VH * V.k); a.globalCompositeOperation = "destination-in";
  const g = a.createLinearGradient(V.ox, 0, V.ox + w, 0); g.addColorStop(0, "#0000"); g.addColorStop(0.16, "#000"); g.addColorStop(0.84, "#000"); g.addColorStop(1, "#0000"); a.fillStyle = g; a.fillRect(0, 0, V.w, V.h);
  o.setTransform(1, 0, 0, 1, 0, 0); o.drawImage(art, 0, 0); return out;
}
function drawVillage(now) {
  if (V.ctx && $("villageWrap").clientHeight !== V.h) villageInit();   // a bar above or below came or went
  const c = V.ctx; if (!c) return;
  const t = now / 1000, ready = VBG.complete && VBG.naturalWidth;
  c.setTransform(V.dpr, 0, 0, V.dpr, 0, 0); c.fillStyle = "#1c2740"; c.fillRect(0, 0, V.w, V.h);
  const wide = ready && V.ox > 1; if (wide) c.drawImage(V.back || (V.back = wideBack()), 0, 0, V.w, V.h);
  c.translate(V.ox, 0); c.scale(V.k, V.k);
  if (ready && !wide) c.drawImage(VBG, 0, 0, VW, VH);
  VLAMP.forEach(([x, y], i) => vglow(c, x, y, 26, 26, "#ffc466", 0.34 + 0.1 * Math.sin(t * 5 + i * 2) * Math.sin(t * 1.7 + i)));
  const items = Object.keys(VSPOT).map(k => ({ y: VSPOT[k][1] - 24, f: () => { const b = vbox(k), im = ART.BIMG[k]; if (im.naturalWidth) c.drawImage(im, b.x, b.y, b.w, b.h); } }));
  for (const w of V.walkers) items.push({ y: w.y, f: () => {
    c.save(); c.translate(w.x, w.y); c.fillStyle = "#0006"; c.beginPath(); c.ellipse(0, 0, 10, 4, 0, 0, ART.TAU); c.fill();
    const s = 0.8 * (ART.SCALE[w.id] || 1), st = { t: w.t, walk: w.walk, atk: -1 }; c.scale(w.facing * s, s); ART.chibi(c, w.id, st) || ART.unit(c, w.id, st); c.restore();
  } });
  items.sort((a, b) => a.y - b.y).forEach(i => i.f());
  for (const [x, y, rx, ry, v] of VCLOUD) vglow(c, x + Math.sin(t * 0.05 * v) * 40, y, rx, ry, "#c4d2ea", 0.3);
  c.fillStyle = "#ffc2d6"; for (const p of VLEAF) { c.save(); c.globalAlpha = 0.8; c.translate(p.x, p.y); c.rotate(p.y * 0.04 + p.p); c.beginPath(); c.ellipse(0, 0, 2.6 * p.s, 1.4 * p.s, 0, 0, ART.TAU); c.fill(); c.restore(); }
  // level tags under the buildings
  c.textAlign = "center"; c.textBaseline = "middle";
  for (const k in VSPOT) {
    const [x, by] = VSPOT[k], y = by + 4;
    c.font = "700 13px 'Shippori Mincho B1', Baskervville, serif"; const nm = BUILDINGS[k].name + " ", lv = "Lv " + S.b[k], a = c.measureText(nm).width, w = a + c.measureText(lv).width;
    c.fillStyle = "#182046e6"; ART.rr(c, x - w / 2 - 10, y - 11, w + 20, 22, 4); c.fill(); c.strokeStyle = "#ffc53d73"; c.lineWidth = 1; c.stroke(); c.textAlign = "left"; c.fillStyle = "#f3ede1"; c.fillText(nm, x - w / 2, y + 0.5); c.fillStyle = "#ffc53d"; c.fillText(lv, x - w / 2 + a, y + 0.5); c.textAlign = "center";
    if (S.build && S.build.key === k) {
      const p = progress("build"); c.fillStyle = "#101635d0"; ART.rr(c, x - 34, y + 12, 68, 9, 4.5); c.fill();
      c.fillStyle = "#ffc53d"; ART.rr(c, x - 33, y + 13, Math.max(7, 66 * (p ? p.frac : 0)), 7, 3.5); c.fill(); ICON.draw(c, "hammer", x + 32 + Math.sin(t * 10) * 2, y, 22);
    }
  }
  for (const p of V.pops) { const b = vbox(p.k), y = b.y + 34 - p.t * 14; c.globalAlpha = 1 - p.t / 1.6; c.font = "700 15px 'Zen Kaku Gothic New', Mulish, sans-serif"; c.fillStyle = "#fff"; c.fillText("+", b.x + b.w / 2 - 8, y); ICON.draw(c, p.icon, b.x + b.w / 2 + 8, y, 20); c.globalAlpha = 1; }
}
