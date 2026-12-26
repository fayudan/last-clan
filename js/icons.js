// =====================================================================
//  SİMGELER — oyundaki bütün simgeler burada kodla çiziliyor (64x64).
//  Kendi çizimini kullanmak için: dosyayı icons/ klasörüne koy ve
//  ICON_FILES'a ekle, örn.  scrap: "icons/scrap.png"
// =====================================================================
const ICON_FILES = Object.fromEntries(["scrap", "food", "crystal", "troops", "power", "attack", "star", "ki", "time", "check", "lock", "chest", "trophy", "up", "hammer", "quests", "map", "hq", "research", "summon", "arena", "sword", "shield", "gun", "bag", "story", "skull", "settings", "camp", "armor", "charm"].map(n => [n, `art/i-${n}.webp`]));
const ICON = (() => {
  // style: flat fills, one 3px ink line, no shine, no gradients, palette shared with the UI
  const TAU = Math.PI * 2, OL = "#07080c", cache = {}, imgs = {};
  const W = "#eef0f6", G = "#a9aec2", ST = "#8b93a7", ST2 = "#5d6578", GOLD = "#ffc93c", RED = "#e23a4e", KI = "#3fd8e0", OK = "#57c97a", WD = "#9a6a3e", PA = "#e9dcbc";
  const P = (c, pts) => { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); c.closePath(); };
  const out = (c, fill, w = 3) => { c.fillStyle = fill; c.fill(); c.lineWidth = w; c.strokeStyle = OL; c.lineJoin = "round"; c.stroke(); };
  const circ = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, TAU); };
  const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
  const line = (c, pts, col, w) => { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); c.strokeStyle = col; c.lineWidth = w; c.lineCap = "round"; c.lineJoin = "round"; c.stroke(); };
  // inked stroke: ink underlay + colored line on top
  const iline = (c, pts, col, w) => { line(c, pts, OL, w + 6); line(c, pts, col, w); };
  function star(c, x, y, R, r, n = 5) { const pts = []; for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / n, d = i % 2 ? r : R; pts.push([x + Math.cos(a) * d, y + Math.sin(a) * d]); } P(c, pts); }
  function katana(c, rot) {
    c.save(); c.translate(32, 32); c.rotate(rot);
    c.beginPath(); c.moveTo(-3, 6); c.lineTo(-3, -18); c.quadraticCurveTo(-2, -26, 3, -30); c.lineTo(3, 6); c.closePath(); out(c, W);
    rr(c, -8, 6, 16, 4, 1); out(c, GOLD, 2.5);
    rr(c, -3.5, 10, 7, 18, 2); out(c, RED, 2.5); line(c, [[-3, 15], [3, 19]], OL, 1.5); line(c, [[-3, 21], [3, 25]], OL, 1.5);
    c.restore();
  }
  function shard(c, col) {
    P(c, [[32, 4], [44, 20], [38, 58], [26, 58], [20, 20]]); out(c, col);
    line(c, [[32, 4], [32, 58]], OL, 1.5);
    P(c, [[16, 30], [22, 36], [20, 56], [12, 50]]); out(c, col, 2.5); P(c, [[48, 30], [42, 36], [44, 56], [52, 50]]); out(c, col, 2.5);
  }
  function medal(c, col) {
    P(c, [[22, 4], [30, 4], [34, 24], [26, 24]]); out(c, RED, 2.5); P(c, [[42, 4], [34, 4], [30, 24], [38, 24]]); out(c, RED, 2.5);
    circ(c, 32, 40, 17); out(c, col); circ(c, 32, 40, 10); c.strokeStyle = OL; c.lineWidth = 2; c.stroke();
  }
  const D = {
    scrap(c) { const pts = []; for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + Math.PI / 6; pts.push([32 + Math.cos(a) * 25, 32 + Math.sin(a) * 25]); } P(c, pts); out(c, ST); circ(c, 32, 32, 9); out(c, "#2c3145"); },
    food(c) { rr(c, 16, 10, 32, 46, 4); out(c, ST); rr(c, 16, 22, 32, 20, 0); out(c, RED, 2.5); line(c, [[16, 16], [48, 16]], OL, 2); line(c, [[16, 50], [48, 50]], OL, 2); },
    crystal(c) { shard(c, KI); },
    diamond(c) { shard(c, "#7aa8ff"); },
    sword(c) { katana(c, Math.PI / 4); },
    attack(c) { katana(c, Math.PI / 4); katana(c, -Math.PI / 4); },
    research(c) { P(c, [[26, 6], [38, 6], [38, 24], [54, 54], [10, 54], [26, 24]]); out(c, W); P(c, [[18, 38], [46, 38], [54, 54], [10, 54]]); out(c, KI, 2.5); line(c, [[22, 6], [42, 6]], OL, 4); },
    power(c) { P(c, [[32, 4], [56, 18], [52, 44], [32, 60], [12, 44], [8, 18]]); out(c, RED); P(c, [[32, 18], [44, 34], [36, 34], [36, 46], [28, 46], [28, 34], [20, 34]]); out(c, W, 2.5); },
    shield(c) { P(c, [[32, 4], [54, 12], [52, 34], [32, 60], [12, 34], [10, 12]]); out(c, ST); line(c, [[32, 12], [32, 50]], OL, 3); },
    hp(c) { c.beginPath(); c.moveTo(32, 4); c.quadraticCurveTo(52, 30, 52, 40); c.arc(32, 40, 20, 0, Math.PI); c.quadraticCurveTo(12, 30, 32, 4); out(c, RED); },
    star(c) { star(c, 32, 32, 28, 9, 4); out(c, GOLD); circ(c, 32, 32, 4); c.fillStyle = OL; c.fill(); },
    ki(c) { P(c, [[38, 4], [14, 36], [30, 36], [24, 60], [50, 26], [34, 26]]); out(c, KI); },
    gun(c) { circ(c, 32, 32, 20); c.strokeStyle = OL; c.lineWidth = 9; c.stroke(); c.strokeStyle = W; c.lineWidth = 3; c.stroke();
      for (const [a, b] of [[[32, 4], [32, 20]], [[32, 44], [32, 60]], [[4, 32], [20, 32]], [[44, 32], [60, 32]]]) iline(c, [a, b], W, 3); circ(c, 32, 32, 4); out(c, RED, 2); },
    time(c) { circ(c, 32, 34, 24); out(c, W); line(c, [[32, 34], [32, 20]], OL, 4); line(c, [[32, 34], [42, 40]], OL, 4); rr(c, 26, 4, 12, 6, 2); out(c, ST, 2.5); },
    troops(c) { circ(c, 32, 32, 25); out(c, "#2c3145"); rr(c, 12, 26, 40, 12, 4); out(c, "#f1c7a5", 2.5); P(c, [[18, 30], [28, 32], [18, 34]]); c.fillStyle = OL; c.fill(); P(c, [[46, 30], [36, 32], [46, 34]]); c.fill(); line(c, [[54, 22], [62, 16]], RED, 4); },
    camp(c) { P(c, [[32, 8], [58, 54], [6, 54]]); out(c, WD); P(c, [[32, 28], [41, 54], [23, 54]]); out(c, "#2c1c12", 2.5); },
    check(c) { iline(c, [[14, 34], [27, 46], [50, 20]], OK, 6); },
    lock(c) { c.beginPath(); c.arc(32, 26, 12, Math.PI, 0); c.strokeStyle = OL; c.lineWidth = 10; c.stroke(); c.strokeStyle = ST; c.lineWidth = 4; c.stroke();
      rr(c, 14, 26, 36, 30, 4); out(c, GOLD); rr(c, 30, 36, 4, 10, 1); c.fillStyle = OL; c.fill(); },
    arena(c) { c.beginPath(); c.moveTo(6, 56); c.lineTo(6, 26); c.quadraticCurveTo(32, 10, 58, 26); c.lineTo(58, 56); c.closePath(); out(c, ST);
      for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(14 + i * 14, 56); c.lineTo(14 + i * 14, 40); c.arc(19 + i * 14, 40, 5, Math.PI, 0); c.lineTo(24 + i * 14, 56); c.fillStyle = "#2c3145"; c.fill(); }
      line(c, [[32, 18], [32, 4]], OL, 3); P(c, [[32, 4], [44, 8], [32, 12]]); out(c, RED, 2); },
    hammer(c) { c.save(); c.translate(32, 32); c.rotate(-0.6); rr(c, -3.5, -6, 7, 34, 2); out(c, WD, 2.5); rr(c, -16, -22, 32, 14, 3); out(c, ST); c.restore(); },
    hq(c) { rr(c, 10, 22, 44, 34, 2); out(c, ST2); rr(c, 27, 40, 10, 16, 1); out(c, OL, 2); for (const x of [15, 41]) { rr(c, x, 28, 8, 6, 1); out(c, KI, 2); }
      line(c, [[20, 22], [20, 4]], OL, 3); P(c, [[20, 4], [36, 8], [20, 13]]); out(c, RED, 2); },
    quests(c) { rr(c, 12, 14, 40, 36, 2); out(c, PA); rr(c, 6, 10, 10, 44, 4); out(c, WD); rr(c, 48, 10, 10, 44, 4); out(c, WD);
      for (let i = 0; i < 3; i++) line(c, [[20, 24 + i * 8], [i === 2 ? 34 : 44, 24 + i * 8]], "#7a6448", 3); },
    up(c) { iline(c, [[14, 38], [32, 20], [50, 38]], OK, 7); },
    bag(c) { c.beginPath(); c.moveTo(20, 18); c.quadraticCurveTo(6, 30, 10, 50); c.quadraticCurveTo(12, 58, 32, 58); c.quadraticCurveTo(52, 58, 54, 50); c.quadraticCurveTo(58, 30, 44, 18); c.closePath(); out(c, WD);
      rr(c, 18, 10, 28, 9, 3); out(c, "#6b4428", 2.5); line(c, [[24, 20], [40, 20]], GOLD, 3); },
    story(c) { P(c, [[32, 16], [58, 10], [58, 52], [32, 58]]); out(c, PA); P(c, [[32, 16], [6, 10], [6, 52], [32, 58]]); out(c, W);
      for (let i = 0; i < 3; i++) { line(c, [[12, 22 + i * 9], [26, 25 + i * 9]], G, 2); line(c, [[38, 25 + i * 9], [52, 22 + i * 9]], G, 2); } },
    chest(c) { rr(c, 8, 26, 48, 30, 3); out(c, WD); rr(c, 8, 14, 48, 14, 3); out(c, "#b07a44"); rr(c, 27, 22, 10, 12, 2); out(c, GOLD, 2.5); },
    trophy(c) { // victory banner (nobori)
      line(c, [[16, 4], [16, 60]], OL, 5); line(c, [[16, 4], [16, 60]], WD, 2); P(c, [[18, 8], [52, 8], [52, 50], [35, 42], [18, 50]]); out(c, GOLD);
      circ(c, 35, 24, 8); out(c, RED, 2.5); },
    skull(c) { circ(c, 32, 28, 22); out(c, W); rr(c, 21, 42, 22, 14, 3); out(c, W);
      circ(c, 24, 29, 6); c.fillStyle = OL; c.fill(); circ(c, 40, 29, 6); c.fill(); P(c, [[32, 35], [29, 41], [35, 41]]); c.fill();
      for (let i = 0; i < 3; i++) line(c, [[27 + i * 5, 46], [27 + i * 5, 54]], OL, 2); },
    map(c) { P(c, [[6, 12], [22, 6], [42, 12], [58, 6], [58, 52], [42, 58], [22, 52], [6, 58]]); out(c, PA);
      line(c, [[22, 6], [22, 52]], "#b8a67a", 2); line(c, [[42, 12], [42, 58]], "#b8a67a", 2); line(c, [[14, 44], [26, 32], [36, 38], [46, 22]], RED, 3); circ(c, 46, 22, 4); out(c, RED, 2); },
    armor(c) { P(c, [[20, 6], [26, 12], [38, 12], [44, 6], [58, 14], [52, 30], [48, 28], [48, 58], [16, 58], [16, 28], [12, 30], [6, 14]]); out(c, ST);
      for (let i = 0; i < 3; i++) line(c, [[18, 34 + i * 8], [46, 34 + i * 8]], OL, 2); },
    charm(c) { // omamori talisman
      line(c, [[32, 14], [26, 4]], RED, 3); line(c, [[32, 14], [38, 4]], RED, 3);
      c.beginPath(); c.moveTo(16, 60); c.lineTo(16, 24); c.quadraticCurveTo(16, 12, 32, 12); c.quadraticCurveTo(48, 12, 48, 24); c.lineTo(48, 60); c.closePath(); out(c, RED);
      rr(c, 24, 26, 16, 26, 1); out(c, PA, 2); circ(c, 32, 33, 4); c.fillStyle = RED; c.fill(); line(c, [[29, 42], [35, 42]], OL, 2); line(c, [[29, 47], [35, 47]], OL, 2); },
    workshop(c) { c.save(); c.translate(32, 32); c.rotate(-Math.PI / 4); rr(c, -4.5, -4, 9, 32, 3); out(c, ST);
      c.beginPath(); c.arc(0, -14, 13, 0, TAU); out(c, ST); rr(c, -5, -30, 10, 14, 1); c.fillStyle = "#11131b"; c.fill(); c.restore(); },
    farm(c) { rr(c, 10, 46, 44, 12, 3); out(c, WD); line(c, [[32, 48], [32, 22]], OL, 6); line(c, [[32, 48], [32, 22]], OK, 2.5);
      c.beginPath(); c.ellipse(21, 26, 12, 6, -0.5, 0, TAU); out(c, OK, 2.5); c.beginPath(); c.ellipse(43, 20, 12, 6, 0.5, 0, TAU); out(c, OK, 2.5); },
    dojo(c) { rr(c, 15, 20, 6, 38, 1); out(c, RED, 2.5); rr(c, 43, 20, 6, 38, 1); out(c, RED, 2.5);
      c.beginPath(); c.moveTo(4, 10); c.quadraticCurveTo(32, 16, 60, 10); c.lineTo(58, 18); c.quadraticCurveTo(32, 23, 6, 18); c.closePath(); out(c, "#2c3145", 2.5); rr(c, 10, 26, 44, 5, 1); out(c, RED, 2.5); },
    drill(c) { iline(c, [[12, 16], [28, 32], [12, 48]], GOLD, 5); iline(c, [[34, 16], [50, 32], [34, 48]], GOLD, 5); },
    bronze(c) { medal(c, "#c9773a"); }, silver(c) { medal(c, "#c9ced8"); }, gold(c) { medal(c, GOLD); },
    bond(c) { for (const [x, col] of [[23, RED], [41, KI]]) { circ(c, x, 32, 15); c.strokeStyle = OL; c.lineWidth = 9; c.stroke(); c.strokeStyle = col; c.lineWidth = 4; c.stroke(); } },
    ticket(c) { c.beginPath(); c.moveTo(6, 16); c.lineTo(58, 16); c.lineTo(58, 26); c.arc(58, 32, 6, -Math.PI / 2, Math.PI / 2, true); c.lineTo(58, 48); c.lineTo(6, 48); c.lineTo(6, 38); c.arc(6, 32, 6, Math.PI / 2, -Math.PI / 2, true); c.closePath(); out(c, GOLD);
      c.setLineDash([3, 3]); line(c, [[42, 20], [42, 44]], OL, 2); c.setLineDash([]); },
    refresh(c) { for (const r of [0, Math.PI]) { c.beginPath(); c.arc(32, 32, 19, r + 0.3, r + 2.6); c.strokeStyle = OL; c.lineWidth = 9; c.stroke(); c.strokeStyle = W; c.lineWidth = 3.5; c.stroke();
      const a = r + 2.6, x = 32 + Math.cos(a) * 19, y = 32 + Math.sin(a) * 19; c.save(); c.translate(x, y); c.rotate(a + Math.PI / 2); P(c, [[-8, -2], [8, -2], [0, 8]]); out(c, W, 2.5); c.restore(); } },
    list(c) { rr(c, 12, 10, 40, 50, 4); out(c, WD); rr(c, 17, 16, 30, 40, 1); out(c, PA, 2.5); rr(c, 24, 6, 16, 9, 2); out(c, ST, 2.5);
      for (let i = 0; i < 3; i++) line(c, [[22, 26 + i * 9], [42, 26 + i * 9]], "#7a6448", 3); },
    boss(c) { circ(c, 32, 34, 24); out(c, RED); P(c, [[14, 20], [8, 2], [24, 14]]); out(c, PA, 2.5); P(c, [[50, 20], [56, 2], [40, 14]]); out(c, PA, 2.5);
      P(c, [[17, 28], [29, 32], [17, 34]]); c.fillStyle = GOLD; c.fill(); P(c, [[47, 28], [35, 32], [47, 34]]); c.fill();
      P(c, [[20, 44], [44, 44], [40, 52], [24, 52]]); out(c, OL, 2); for (const x of [26, 38]) { P(c, [[x - 3, 44], [x + 3, 44], [x, 49]]); c.fillStyle = W; c.fill(); } },
    fire(c) { c.beginPath(); c.moveTo(32, 4); c.quadraticCurveTo(54, 26, 50, 42); c.quadraticCurveTo(46, 60, 32, 60); c.quadraticCurveTo(14, 60, 14, 42); c.quadraticCurveTo(14, 30, 24, 20); c.quadraticCurveTo(26, 30, 30, 30); c.quadraticCurveTo(26, 16, 32, 4); out(c, "#f26b3a");
      c.beginPath(); c.moveTo(32, 32); c.quadraticCurveTo(42, 42, 40, 50); c.quadraticCurveTo(36, 57, 32, 57); c.quadraticCurveTo(25, 57, 25, 48); c.quadraticCurveTo(27, 40, 32, 32); c.fillStyle = GOLD; c.fill(); },
    stun(c) { c.beginPath(); for (let i = 0; i < 60; i++) { const a = i * 0.25, r = 2 + i * 0.4; c.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r * 0.6); } c.strokeStyle = OL; c.lineWidth = 7; c.stroke(); c.strokeStyle = GOLD; c.lineWidth = 3; c.stroke(); },
    reactor(c) { rr(c, 18, 10, 28, 46, 4); out(c, ST2); circ(c, 32, 33, 10); out(c, KI, 2.5); rr(c, 14, 50, 36, 8, 2); out(c, "#2c3145", 2.5); },
    lab(c) { D.research(c); },
    summon(c) { // seal circle
      circ(c, 32, 32, 26); c.strokeStyle = OL; c.lineWidth = 8; c.stroke(); c.strokeStyle = KI; c.lineWidth = 3; c.stroke();
      circ(c, 32, 32, 17); c.strokeStyle = KI; c.lineWidth = 2; c.stroke();
      P(c, [[32, 15], [49, 32], [32, 49], [15, 32]]); c.strokeStyle = KI; c.lineWidth = 2.5; c.stroke(); circ(c, 32, 32, 5); out(c, W, 2); },
    settings(c) { for (let i = 0; i < 8; i++) { c.save(); c.translate(32, 32); c.rotate(i * TAU / 8); rr(c, -5, -28, 10, 12, 2); out(c, ST, 2.5); c.restore(); }
      circ(c, 32, 32, 18); out(c, ST); circ(c, 32, 32, 7); out(c, "#11131b", 2.5); },
    sound(c) { P(c, [[8, 24], [20, 24], [34, 10], [34, 54], [20, 40], [8, 40]]); out(c, ST);
      for (const r of [10, 18]) { c.beginPath(); c.arc(36, 32, r, -0.9, 0.9); c.strokeStyle = OL; c.lineWidth = 7; c.stroke(); c.strokeStyle = W; c.lineWidth = 3; c.stroke(); } },
    music(c) { line(c, [[24, 46], [24, 12], [50, 6], [50, 40]], OL, 8); line(c, [[24, 46], [24, 12], [50, 6], [50, 40]], W, 3);
      c.beginPath(); c.ellipse(18, 46, 9, 7, -0.4, 0, TAU); out(c, W, 2.5); c.beginPath(); c.ellipse(44, 40, 9, 7, -0.4, 0, TAU); out(c, W, 2.5); },
  };
  // emoji → simge adı (metinlerdeki emojiler otomatik değiştirilir)
  const MAP = { "🔩": "scrap", "🥫": "food", "💠": "crystal", "🗡": "sword", "⚔": "attack", "🔬": "research", "💪": "power", "🛡": "shield", "❤": "hp", "⭐": "star",
    "⚡": "ki", "🎯": "gun", "⏱": "time", "🥷": "troops", "⛺": "camp", "✅": "check", "✔": "check", "🔒": "lock", "🏟": "arena", "🔨": "hammer", "🏚": "hq", "📜": "quests",
    "⬆": "up", "🎒": "bag", "📖": "story", "🎁": "chest", "🏆": "trophy", "☠": "skull", "🗺": "map", "🦺": "armor", "📿": "charm", "🔧": "workshop", "🌱": "farm",
    "⛩": "dojo", "⏩": "drill", "🥉": "bronze", "🥈": "silver", "🥇": "gold", "💎": "diamond", "🤝": "bond", "🎫": "ticket", "🔄": "refresh", "📋": "list", "👺": "boss",
    "🔥": "fire", "💫": "stun", "⚙": "settings", "✨": "summon", "🔊": "sound", "🎵": "music" };
  const RE = new RegExp("(" + Object.keys(MAP).join("|") + ")\\uFE0F?", "gu");
  function url(name) {
    if (ICON_FILES[name]) return ICON_FILES[name];
    if (cache[name]) return cache[name];
    const cv = document.createElement("canvas"); cv.width = cv.height = 64; const c = cv.getContext("2d");
    (D[name] || D.star)(c); return cache[name] = cv.toDataURL();
  }
  function img(name) { if (!imgs[name]) { imgs[name] = new Image(); imgs[name].src = url(name); } return imgs[name]; }
  const nameOf = e => MAP[e.replace(/️/g, "")];
  const html = s => String(s).replace(RE, (m, e) => `<img class="ic" src="${url(MAP[e])}" alt="">`);
  // canvas'a simge çiz (x,y = merkez)
  function draw(c, nameOrEmoji, x, y, size) { const n = D[nameOrEmoji] ? nameOrEmoji : nameOf(nameOrEmoji); if (!n) return; const im = img(n); if (im.complete) c.drawImage(im, x - size / 2, y - size / 2, size, size); }
  return { url, img, html, draw, nameOf, names: Object.keys(D) };
})();
const setHTML = (el, h) => { el.innerHTML = ICON.html(pcWords(h)); };
const pcWords = h => { h = ICON.words ? ICON.words(h) : h; return isPC() && matchMedia("(hover: hover)").matches ? h.replace(/\bTap (?=\S)/g, "Click ").replace(/\btap (?=an? )/g, "click ").replace(/([Dd])okun(?![\p{L}])/gu, (_, d) => d === "D" ? "Tıkla" : "tıkla") : h; };   // a mouse clicks

