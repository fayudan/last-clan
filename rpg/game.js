// Last Clan: Ashen Roads — engine: map walking, story, turn-based battles, menus.
"use strict";
const $ = s => document.querySelector(s);
const cv = $("#cv"), cx = cv.getContext("2d");
let W = 0, H = 0, DPR = 1;
const SAVE_KEY = "lastClanRpg.v1";
const rnd = (a, b) => a + Math.random() * (b - a), ri = (a, b) => Math.floor(rnd(a, b + 1)), pick = a => a[Math.random() * a.length | 0];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const IMG = {};
const img = k => IMG[k] || (IMG[k] = Object.assign(new Image(), { src: `art/${k}.${/^(bg-|r-map)/.test(k) ? "jpg" : "webp"}` }));
const ready = im => im && im.complete && im.naturalWidth > 0;
const snd = n => { try { SND.play(n); } catch (e) {} };
const music = n => { try { SND.music(n); SND.applyOpts(); } catch (e) {} };
// audio.js reads S.opts: music stays off unless turned on in the menu
const S = { get opts() { return { sfx: true, music: !!(G && G.opts.music) }; } };
const sndInit = () => { try { SND.init(); SND.applyOpts(); } catch (e) {} };

// ---------------------------------------------------------------- save
let G = null;
const mkHero = () => ({ lv: 1, xp: 0, hp: null, ki: null, w: 0, a: 0 });
const newGame = () => ({ map: "village", x: 200, y: 468, party: ["miku"], heroes: { miku: mkHero() }, gold: 40, items: { herb: 3, tonic: 1, charm: 0 }, flags: {}, hounds: 0, chests: {}, opts: { speed: 1 } });
const save = () => { if (G) localStorage.setItem(SAVE_KEY, JSON.stringify(G)); };
const load = () => { try { const g = JSON.parse(localStorage.getItem(SAVE_KEY)); return g && g.party ? Object.assign(newGame(), g) : null; } catch (e) { return null; } };
addEventListener("visibilitychange", () => document.hidden && save());

const need = lv => Math.round(15 * Math.pow(lv, 1.7));
function stat(id) {
  const b = HERO[id], h = G.heroes[id], L = h.lv - 1;
  return { hp: Math.round(b.hp * (1 + 0.14 * L) * (1 + 0.1 * h.a)), ki: Math.round(b.ki * (1 + 0.08 * L)), atk: Math.round(b.atk * (1 + 0.11 * L) * (1 + 0.12 * h.w)),
    def: Math.round(b.def * (1 + 0.1 * L) * (1 + 0.12 * h.a)), spd: b.spd + Math.floor(L / 3) };
}
const hpOf = id => { const h = G.heroes[id]; return h.hp == null ? stat(id).hp : h.hp; };
const kiOf = id => { const h = G.heroes[id]; return h.ki == null ? stat(id).ki : h.ki; };
const known = id => SKILLS[id].filter(s => s.lv <= G.heroes[id].lv);
function join(id) { if (!G.party.includes(id)) { G.party.push(id); const lv = Math.max(1, Math.round(G.party.reduce((s, p) => s + (G.heroes[p]?.lv || 1), 0) / G.party.length) - (id === "shiden" ? 0 : 1)); G.heroes[id] = Object.assign(mkHero(), { lv }); } G.flags["join." + id] = 1; }
function healAll() { for (const id of G.party) { G.heroes[id].hp = null; G.heroes[id].ki = null; } }
function giveXp(n) {
  const msgs = [];
  for (const id of G.party) {
    const h = G.heroes[id], old = h.lv; h.xp += n;
    while (h.xp >= need(h.lv) && h.lv < 30) { h.xp -= need(h.lv); const before = stat(id); h.lv++; const after = stat(id); h.hp = Math.min(after.hp, hpOf(id) + after.hp - before.hp); }
    if (h.lv > old) { msgs.push(`${HERO[id].name} reached Lv ${h.lv}`); for (const s of SKILLS[id]) if (s.lv > old && s.lv <= h.lv) msgs.push(`${HERO[id].name} learned ${s.name}`); }
  }
  return msgs;
}

// ---------------------------------------------------------------- screen + input
function resize() {
  DPR = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight;
  cv.width = W * DPR; cv.height = H * DPR; cv.style.width = W + "px"; cv.style.height = H + "px";
}
addEventListener("resize", resize); resize();
const keys = {};
addEventListener("keydown", e => { keys[e.key.toLowerCase()] = 1; if (e.key === " " || e.key === "Enter") act(); });
addEventListener("keyup", e => { keys[e.key.toLowerCase()] = 0; });
let stick = null, tapAt = null;
cv.addEventListener("pointerdown", e => {
  sndInit();
  if (mode === "battle") return battleTap(e.clientX, e.clientY);
  stick = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, t: performance.now() };
});
cv.addEventListener("pointermove", e => { if (stick && e.pointerId === stick.id) { stick.x = e.clientX; stick.y = e.clientY; } });
const endStick = e => {
  if (!stick || e.pointerId !== stick.id) return;
  const moved = Math.hypot(stick.x - stick.x0, stick.y - stick.y0), quick = performance.now() - stick.t < 300;
  if (moved < 10 && quick) mapTap(stick.x0, stick.y0);
  stick = null;
};
cv.addEventListener("pointerup", endStick); cv.addEventListener("pointercancel", endStick);

function toast(t) { const el = $("#toast"); el.textContent = t; el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => el.hidden = true, 1800); }

// ---------------------------------------------------------------- map
let mode = "title", busy = false, M = null, trail = [], grace = 0, walkT = 0, cam = { x: 0, y: 0 }, last = performance.now();
const Z = () => Math.max(1.6, W / 660);
function inPoly(x, y, p) { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [xi, yi] = p[i], [xj, yj] = p[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; }
function walkable(x, y, self) {
  const d = MAPS[M.id];
  if (!d.walk.some(p => inPoly(x, y, p))) return false;
  for (const b of d.block) if (Array.isArray(b[0]) ? inPoly(x, y, b) : Math.hypot(x - b[0], y - b[1]) < b[2]) return false;
  for (const n of M.npcs) if (n !== self && Math.hypot(x - n.x, y - (n.y - 2)) < 10) return false;
  return true;
}
const npcShown = n => !(n[6] && G.flags[n[6].slice(1)]);
function enterMap(id, x, y) {
  G.map = id; if (x != null) { G.x = x; G.y = y; }
  const d = MAPS[id];
  M = { id, npcs: NPCS.filter(n => n[1] === id && npcShown(n)).map(n => ({ id: n[0], x: n[2], y: n[3], img: n[4], name: n[5] })),
    chests: CHESTS.filter(c => c[1] === id).map(c => ({ id: c[0], x: c[2], y: c[3], loot: c[4] })),
    foes: (SPAWNS[id] || []).map(s => spawnFoe(s)) };
  trail = []; for (let i = 0; i < 60; i++) trail.push([G.x, G.y - i * 1.2]); grace = 1.5;
  img(d.img); music(d.music); mode = "map"; $("#hud").hidden = false; $("#aname").textContent = d.name; goal(); save();
}
function spawnFoe([x, y, k, lvR, nR, pool]) {
  const n = ri(nR[0], nR[1]), group = [[k, ri(lvR[0], lvR[1])]];
  while (group.length < n) group.push([pick(pool), ri(lvR[0], lvR[1])]);
  return { x, y, hx: x, hy: y, k, lv: Math.max(...group.map(g => g[1])), group, tx: x, ty: y, wait: rnd(0, 2), walk: 0 };
}
function goal() {
  const f = G.flags, t = !f.elder ? "Talk to the Elder at the shrine" : !f["join.iwao"] ? "Cross the Ashen Plains" : !f["join.hotaru"] ? "Find Hotaru in the Ruined Fortress"
    : !f["beat.mask"] ? "Defeat the Crimson Mask at the top of the fortress" : !f.end ? "Bring the Ki Core back to the Elder" : "Chapter 1 complete. Explore freely";
  $("#goal").textContent = t;
}
// what is near the player: an NPC to talk to or a chest
function nearThing() {
  let best = null, bd = 34;
  for (const n of M.npcs) { const d = Math.hypot(n.x - G.x, n.y - G.y); if (d < bd) { bd = d; best = { n }; } }
  for (const c of M.chests) if (!G.chests[c.id]) { const d = Math.hypot(c.x - G.x, c.y - G.y); if (d < bd) { bd = d; best = { c }; } }
  return best;
}
function act() {
  if (mode !== "map" || busy || talking) return; const t = nearThing(); if (!t) return;
  if (t.c) return openChest(t.c);
  talk(t.n.id);
}
$("#actBtn").onclick = act;
function mapTap(sx, sy) {
  if (busy || talking) return; const z = Z(), wx = (sx + cam.x) / z, wy = (sy + cam.y) / z;
  for (const n of M.npcs) if (Math.hypot(n.x - wx, n.y - 16 - wy) < 22 && Math.hypot(n.x - G.x, n.y - G.y) < 70) return talk(n.id);
}
function openChest(c) {
  G.chests[c.id] = 1; snd("coin"); const got = [];
  for (const k in c.loot) { if (k === "gold") { G.gold += c.loot[k]; got.push(c.loot[k] + " gold"); } else { G.items[k] += c.loot[k]; got.push(`${c.loot[k]} ${ITEMS[k].name}`); } }
  toast("Found " + got.join(", ")); save();
}
// story people step up by themselves when you come close
const AUTO = { iwao: 70, hotaru: 60, shiden: 70, mask: 90 };

function updateMap(dt) {
  if (busy || talking) { $("#actBtn").hidden = true; return; }
  let jx = (keys.arrowright || keys.d ? 1 : 0) - (keys.arrowleft || keys.a ? 1 : 0), jy = (keys.arrowdown || keys.s ? 1 : 0) - (keys.arrowup || keys.w ? 1 : 0);
  if (stick) { const dx = stick.x - stick.x0, dy = stick.y - stick.y0, l = Math.hypot(dx, dy); if (l > 8) { jx = dx / Math.max(l, 50); jy = dy / Math.max(l, 50); } }
  const l = Math.hypot(jx, jy); if (l > 1) { jx /= l; jy /= l; }
  const sp = 78 * dt, nx = G.x + jx * sp, ny = G.y + jy * sp, moving = l > 0.1;
  if (moving) {
    if (walkable(nx, ny)) { G.x = nx; G.y = ny; } else if (walkable(nx, G.y)) G.x = nx; else if (walkable(G.x, ny)) G.y = ny;
    const [px, py] = trail[0]; if (Math.hypot(G.x - px, G.y - py) > 2) { trail.unshift([G.x, G.y]); trail.length = 60; }
    walkT += dt; G.face = jx < -0.2 ? -1 : jx > 0.2 ? 1 : G.face || 1;
  } else walkT = 0;
  for (const e of MAPS[M.id].exits) if (G.x >= e[0] && G.x <= e[2] && G.y >= e[1] && G.y <= e[3]) {
    if (e[7] && !G.flags[e[7]]) { G.y -= 14; say([["miku", MAPS[M.id].exitLock.replace("Miku: ", "")]]); return; }
    return fade(() => enterMap(e[4], e[5], e[6]));
  }
  for (const n of M.npcs) if (AUTO[n.id] && Math.hypot(n.x - G.x, n.y - G.y) < AUTO[n.id]) return talk(n.id);
  grace = Math.max(0, grace - dt);
  for (const f of M.foes) {
    const d = Math.hypot(f.x - G.x, f.y - G.y); let tx = f.tx, ty = f.ty, v = 26;
    if (d < 110 && grace <= 0) { tx = G.x; ty = G.y; v = 50; } else if ((f.wait -= dt) <= 0 && Math.hypot(f.tx - f.x, f.ty - f.y) < 4) { f.tx = f.hx + rnd(-50, 50); f.ty = f.hy + rnd(-50, 50); f.wait = rnd(1, 3); }
    const dx = tx - f.x, dy = ty - f.y, dl = Math.hypot(dx, dy);
    if (dl > 2) { const sx = f.x + dx / dl * v * dt, sy = f.y + dy / dl * v * dt; if (walkable(sx, sy)) { f.x = sx; f.y = sy; f.walk += dt; f.face = dx < 0 ? -1 : 1; } else { f.tx = f.x; f.ty = f.y; } }
    if (d < 18 && grace <= 0) return mapFight(f);
  }
  const t = nearThing(), b = $("#actBtn");
  b.hidden = !t; if (t) b.textContent = t.c ? "Open" : "Talk";
}
async function mapFight(f) {
  busy = true; snd("taiko");
  const r = await battle(f.group, { bg: MAPS[M.id].bg });
  if (r === "win") M.foes.splice(M.foes.indexOf(f), 1);
  grace = 2.5; busy = false;
}

function drawChibi(k, x, y, h, walk, face, t) {
  const im = img(k); if (!ready(im)) return;
  const w = h * im.naturalWidth / im.naturalHeight, s = walk ? Math.sin(walk * 12) : 0;
  cx.save(); cx.translate(x, y - (walk ? Math.abs(s) * 3 : 0)); cx.rotate(s * 0.1);
  cx.scale(face < 0 ? -1 : 1, 1 + (walk ? 0 : Math.sin(t * 3) * 0.02));
  cx.drawImage(im, -w / 2, -h, w, h); cx.restore();
}
function shadow(x, y, r) { cx.fillStyle = "rgba(0,0,0,.28)"; cx.beginPath(); cx.ellipse(x, y, r, r * 0.4, 0, 0, 7); cx.fill(); }
function drawMap(t) {
  const z = Z(), d = MAPS[M.id], im = img(d.img), mw = 660 * z, mh = 882 * z;
  cam.x = clamp(G.x * z - W / 2, 0, Math.max(0, mw - W)); cam.y = clamp(G.y * z - H * 0.55, 0, Math.max(0, mh - H));
  cx.fillStyle = "#11131b"; cx.fillRect(0, 0, W, H);
  if (ready(im)) cx.drawImage(im, -cam.x, -cam.y, mw, mh);
  const S = (x, y) => [x * z - cam.x, y * z - cam.y], list = [], hh = 36 * z;
  for (const c of M.chests) if (!G.chests[c.id]) list.push([c.y, () => { const [x, y] = S(c.x, c.y), ic = img("i-chest"); shadow(x, y, 12 * z); if (ready(ic)) cx.drawImage(ic, x - 13 * z, y - 24 * z + Math.sin(t * 3) * 1.5, 26 * z, 26 * z); }]);
  for (const n of M.npcs) list.push([n.y, () => {
    const [x, y] = S(n.x, n.y); shadow(x, y, 10 * z); drawChibi(n.img, x, y, (n.id === "mask" ? 42 : n.img === "r-child" ? 27 : 35) * z, 0, n.x > G.x ? -1 : 1, t + n.x);
    if (AUTO[n.id] || Math.hypot(n.x - G.x, n.y - G.y) < 34) bubble(x, y - (n.id === "mask" ? 46 : 39) * z, t);
  }]);
  for (const f of M.foes) list.push([f.y, () => {
    const [x, y] = S(f.x, f.y); shadow(x, y, 10 * z); drawChibi(FOE[f.k].chibi, x, y, (f.k === "hound" ? 25 : 32) * z, f.walk, f.face, t + f.hx);
    cx.font = `700 ${10 * Math.min(z, 1.6)}px "M PLUS Rounded 1c",sans-serif`; cx.textAlign = "center"; cx.fillStyle = "#ff8a7a"; cx.strokeStyle = "rgba(0,0,0,.7)"; cx.lineWidth = 3;
    cx.strokeText("Lv " + f.lv, x, y - 35 * z); cx.fillText("Lv " + f.lv, x, y - 35 * z);
  }]);
  // party walks in a line behind the leader
  G.party.forEach((id, i) => { const p = i ? trail[Math.min(59, i * 9)] : [G.x, G.y]; list.push([p[1] - i * 0.01, () => {
    const [x, y] = S(p[0], p[1]); shadow(x, y, 10 * z);
    const fx = i ? Math.sign((i > 1 ? trail[(i - 1) * 9] : [G.x])[0] - p[0]) || G.face : G.face;
    drawChibi("c-" + id, x, y, hh, walkT ? walkT + i * 0.2 : 0, fx || 1, t + i);
  }]); });
  list.sort((a, b) => a[0] - b[0]).forEach(e => e[1]());
  if (stick) { cx.strokeStyle = "rgba(255,255,255,.35)"; cx.lineWidth = 2; cx.beginPath(); cx.arc(stick.x0, stick.y0, 44, 0, 7); cx.stroke();
    const dx = stick.x - stick.x0, dy = stick.y - stick.y0, l = Math.min(44, Math.hypot(dx, dy)), a = Math.atan2(dy, dx);
    cx.fillStyle = "rgba(255,255,255,.4)"; cx.beginPath(); cx.arc(stick.x0 + Math.cos(a) * l, stick.y0 + Math.sin(a) * l, 18, 0, 7); cx.fill(); }
}
function bubble(x, y, t) {
  y += Math.sin(t * 4) * 2; cx.fillStyle = "#fff5d6"; cx.strokeStyle = "#3a2a1a"; cx.lineWidth = 2;
  cx.beginPath(); cx.arc(x, y, 9, 0, 7); cx.fill(); cx.stroke(); cx.fillStyle = "#c0392b"; cx.font = "700 13px sans-serif"; cx.textAlign = "center"; cx.fillText("!", x, y + 5);
}
let fadeA = 0;
async function fade(fn) { busy = true; for (let i = 0; i <= 10; i++) { fadeA = i / 10; await sleep(25); } fn(); for (let i = 10; i >= 0; i--) { fadeA = i / 10; await sleep(25); } busy = false; }
const sleep = ms => new Promise(r => setTimeout(r, ms));

// ---------------------------------------------------------------- dialog
const FACE = { miku: "miku-face", kagari: "kagari-face", iwao: "iwao-face", hotaru: "hotaru-face", shiden: "shiden-face", mask: "boss-face" };
const NAME = Object.fromEntries(NPCS.map(n => [n[0], n[5]]));
function say(lines, opts) {
  return new Promise(async res => {
    busy = true; const box = $("#dlg"); box.hidden = false; $("#actBtn").hidden = true;
    for (let i = 0; i < lines.length; i++) {
      const [who, text] = lines[i], npc = NPCS.find(n => n[0] === who);
      if (who) $("#dface").src = `art/${FACE[who] || npc?.[4] || who}.webp`; $("#dface").style.visibility = who ? "visible" : "hidden";
      $("#dname").textContent = who ? (HERO[who]?.name || NAME[who] || who) : ""; $("#dtext").textContent = text; $("#dopts").innerHTML = "";
      if (i === lines.length - 1 && opts) {
        const r = await new Promise(r2 => opts.forEach((o, j) => { const b = document.createElement("button"); b.textContent = o; b.onclick = e => { e.stopPropagation(); r2(j); }; $("#dopts").append(b); }));
        box.hidden = true; busy = false; return res(r);
      }
      await new Promise(r2 => { box.onclick = () => { snd("click"); r2(); }; });
    }
    box.hidden = true; busy = false; res(-1);
  });
}

// ---------------------------------------------------------------- story + people
const TALK = {
  async elder() {
    const f = G.flags;
    if (!f.elder) {
      await say([["elder", "Miku. You came. Sit, child, there is little time."],
        ["elder", "Last night the Crimson Mask's raiders broke into our shrine and stole the Ki Core. Without it the barrier that hides Kasumi Village will fade within days."],
        ["miku", "Crimson Mask... The same dogs who burned the Kurogane clan."],
        ["elder", "Hotaru followed their trail to the Ruined Fortress beyond the Ashen Plains. She has not come back."],
        ["kagari", "Then we go and get both of them back. Right, Miku?"],
        ["miku", "You don't have to come, Kagari. This is a Kurogane grudge."],
        ["kagari", "Your grudge is my grudge. That was the oath, remember?"],
        ["elder", "Take these herbs. Rest at Fumi's inn before you leave, and see Tetsu at the forge. Go with the wind."]]);
      join("kagari"); f.elder = 1; G.items.herb += 3; M.npcs = M.npcs.filter(n => n.id !== "kagari");
      toast("Kagari joined the party"); snd("star"); goal(); save(); return;
    }
    if (f["beat.mask"] && !f.end) {
      await say([["miku", "Elder. The Ki Core."], ["elder", "...It is warm again. The barrier will hold. You have done what the whole village could not."],
        ["elder", "But a Crimson Mask does not act alone. Someone gave that order, and the violet light in the fortress tells me who."],
        ["shiden", "The Violet Shadow. She will come herself next time."], ["miku", "Then next time we'll be ready."],
        [null, "Chapter 1 complete. Thank you for playing. Chapter 2 is coming."]]);
      f.end = 1; G.gold += 300; toast("+300 gold"); goal(); save(); return;
    }
    await say([["elder", f.end ? "The barrier is strong again. Rest, Miku. You have earned it." : "The Ruined Fortress lies past the Ashen Plains, south of the village. Be careful."]]);
  },
  async kagari() { await say([["kagari", "The Elder is waiting for us at the shrine, Miku."]]); },
  async inn() {
    const r = await say([["inn", "Welcome, dear. A warm bath and a hot meal will put you right. Rest a while?"]], ["Rest (free)", "Not now"]);
    if (r === 0) { await fade(() => healAll()); snd("heal"); save(); toast("The party is fully rested. Game saved"); }
  },
  async merchant() { await say([["merchant", "Ona's goods, best in the mountains! Take a look."]]); shop(); },
  async smith() { await say([["smith", "Bring me gold and I'll make that steel sing."]]); forge(); },
  async hunter() {
    const f = G.flags;
    if (!f.hunt) { await say([["hunter", "Mutant hounds have been killing our goats on the Ashen Plains."], ["hunter", "Put down 5 of them and I'll pay you well."]]); f.hunt = 1; G.hounds = 0; save(); return; }
    if (f.hunt === 1 && G.hounds >= 5) { await say([["hunter", "Five hounds! The goats thank you. Here, take this."]]); f.hunt = 2; G.gold += 150; G.items.charm++; toast("+150 gold, +1 Phoenix Charm"); snd("coin"); save(); return; }
    await say([["hunter", f.hunt === 2 ? "The plains are quieter now. Thanks to you." : `Hounds defeated: ${Math.min(5, G.hounds)} of 5.`]]);
  },
  async child() {
    await say([["child", pick(["Are you a real ninja? Can you teach me the shadow step?", "Grandpa Sō says the barrier keeps the bad people out. Is that true?", "Kagari smells like campfire. I like it."])]]);
  },
  async iwao() {
    await say([[null, "A huge man stands guard by the campfire, a mechanical arm humming at his side."],
      ["iwao", "...Young master Kagari."], ["kagari", "Iwao! You were with my father's guard. I thought you were dead."],
      ["iwao", "I swore to protect the Akagane line. I do not die easily."], ["iwao", "Raiders. Behind you."]]);
    join("iwao"); M.npcs = M.npcs.filter(n => n.id !== "iwao"); toast("Iwao joined the party"); goal();
    if (await story("iwao") !== "win") return;
    await say([["iwao", "Miku of Kurogane. ...You fight like your clan did."], ["miku", "Was that a compliment?"], ["iwao", "..."]]);
  },
  async hotaru() {
    await say([["hotaru", "Miku? Kagari! Took you long enough."], ["miku", "Hotaru! Are you hurt?"],
      ["hotaru", "Only my pride. That thing has been guarding me for a day. Big, green and very smelly."]]);
    if (await story("hotaru") !== "win") return;
    join("hotaru"); M.npcs = M.npcs.filter(n => n.id !== "hotaru"); toast("Hotaru joined the party"); goal();
    await say([["hotaru", "My fireflies will keep you standing. The Ki Core is at the top, I saw them carry it up."]]);
  },
  async shiden() {
    await say([["shiden", "So the last Kurogane comes knocking."], ["miku", "Shiden. The Crimson Mask's pet."],
      ["shiden", "Not anymore. But words are cheap. Show me you can beat him... by beating me."]]);
    if (await story("shiden") !== "win") return;
    await say([["shiden", "...Good. You're strong enough."], ["shiden", "I was raised in their camps. I know every trap in this fortress. Let me come."],
      ["miku", "If you betray us, I'll end you myself."], ["shiden", "Fair."]]);
    join("shiden"); M.npcs = M.npcs.filter(n => n.id !== "shiden"); toast("Shiden joined the party"); goal(); save();
  },
  async mask() {
    await say([["mask", "Kurogane. I left one of you alive, and now you crawl back to die properly."], ["miku", "Give back the Ki Core."],
      ["mask", "Come and take it."]]);
    if (await story("mask") !== "win") return;
    G.flags["beat.mask"] = 1; M.npcs = M.npcs.filter(n => n.id !== "mask");
    await say([["mask", "This... changes nothing. The Violet Shadow sees you now."], [null, "The Crimson Mask vanishes into the mist. The Ki Core lies on the stones, glowing."],
      ["kagari", "We did it. Let's take it home."]]);
    toast("Got the Ki Core"); goal(); save();
  },
};
let talking = false;
async function talk(id) { if (busy || talking) return; talking = true; snd("click"); try { await TALK[id](); } finally { talking = false; } }
async function story(id) {
  const s = STORY_FIGHT[id]; music("battle");
  const r = await battle(s.foes, s);
  if (r !== "win") return r;
  G.flags["beat." + id] = 1; save(); return r;
}

// ---------------------------------------------------------------- shop, forge, menu
function sheet(html) { $("#sbox").innerHTML = html; $("#sheet").hidden = false; busy = true; }
function closeSheet() { $("#sheet").hidden = true; busy = false; save(); }
$("#sheet").addEventListener("click", e => { if (e.target.id === "sheet") closeSheet(); });
function shop() {
  sheet(`<h2>Ona's Goods <span class="gold">${G.gold} gold</span></h2>` + Object.entries(ITEMS).map(([k, it]) =>
    `<div class="row"><img src="art/${k === "herb" ? "i-food" : k === "tonic" ? "i-ki" : "i-charm"}.webp"><div><b>${it.name}</b><small>${it.text} · you have ${G.items[k]}</small></div><button data-buy="${k}" ${G.gold < it.price ? "disabled" : ""}>${it.price} g</button></div>`).join("") + `<button class="close">Leave</button>`);
}
function forge() {
  sheet(`<h2>Tetsu's Forge <span class="gold">${G.gold} gold</span></h2>` + G.party.map(id => {
    const h = G.heroes[id], b = (k, n) => h[k] >= GEAR_MAX ? `<button disabled>Max</button>` : `<button data-up="${id}.${k}" ${G.gold < gearCost(h[k]) ? "disabled" : ""}>${n} +${h[k] + 1}<br>${gearCost(h[k])} g</button>`;
    return `<div class="row"><img src="art/${id}-face.webp"><div><b>${HERO[id].name}</b><small>Weapon +${h.w} · Armor +${h.a}</small></div>${b("w", "Weapon")}${b("a", "Armor")}</div>`;
  }).join("") + `<p class="note">Weapon: +12% attack per level. Armor: +12% defense and +10% HP per level.</p><button class="close">Leave</button>`);
}
$("#sbox").addEventListener("click", e => {
  const t = e.target.closest("button"); if (!t) return;
  if (t.classList.contains("close")) return closeSheet();
  if (t.dataset.buy) { const it = ITEMS[t.dataset.buy]; if (G.gold >= it.price) { G.gold -= it.price; G.items[t.dataset.buy]++; snd("coin"); } return shop(); }
  if (t.dataset.up) { const [id, k] = t.dataset.up.split("."), h = G.heroes[id], c = gearCost(h[k]); if (G.gold >= c && h[k] < GEAR_MAX) { const old = stat(id).hp; G.gold -= c; h[k]++; if (h.hp != null) h.hp += stat(id).hp - old; snd("build"); } return forge(); }
  if (t.dataset.use) return useItemMenu(t.dataset.use);
  if (t.dataset.on) { const [k, id] = t.dataset.on.split("."); applyItemOutside(k, id); return menu(); }
  if (t.dataset.music != null) { G.opts.music = !G.opts.music; sndInit(); return menu(); }
  if (t.dataset.title) { closeSheet(); return toTitle(); }
});
$("#menuBtn").onclick = () => { if (!busy && !talking && mode === "map") menu(); };
function bar(v, m, cls) { return `<i class="bar ${cls}"><i style="width:${Math.max(0, Math.min(100, v / m * 100))}%"></i></i>`; }
function menu() {
  sheet(`<h2>Party <span class="gold">${G.gold} gold</span></h2><p class="note">${$("#goal").textContent}</p>` + G.party.map(id => {
    const s = stat(id), h = G.heroes[id];
    return `<div class="card"><img src="art/${id}-face.webp"><div><b>${HERO[id].name} <small>Lv ${h.lv} · ${HERO[id].role}</small></b>
      <small>HP ${hpOf(id)}/${s.hp}</small>${bar(hpOf(id), s.hp, "hp")}<small>Ki ${kiOf(id)}/${s.ki}</small>${bar(kiOf(id), s.ki, "ki")}
      <small>EXP ${h.xp}/${need(h.lv)}</small>${bar(h.xp, need(h.lv), "xp")}
      <small class="st">ATK ${s.atk} · DEF ${s.def} · SPD ${s.spd} · Weapon +${h.w} · Armor +${h.a}</small>
      <div class="sk">${SKILLS[id].map(k => `<span class="${k.lv > h.lv ? "lock" : ""}" title="${k.text}">${k.name} <em>${k.lv > h.lv ? "Lv " + k.lv : k.ki + " Ki"}</em></span>`).join("")}</div></div></div>`;
  }).join("") + `<h2>Items</h2>` + Object.entries(ITEMS).map(([k, it]) => `<div class="row"><div><b>${it.name} x${G.items[k]}</b><small>${it.text}</small></div><button data-use="${k}" ${G.items[k] ? "" : "disabled"}>Use</button></div>`).join("")
    + `<p class="note">The game saves by itself.</p><button data-music class="ghost">Music: ${G.opts.music ? "On" : "Off"}</button><button class="close">Close</button><button data-title="1" class="ghost">Title screen</button>`);
}
function useItemMenu(k) {
  sheet(`<h2>Use ${ITEMS[k].name}</h2>` + G.party.map(id => `<div class="row"><img src="art/${id}-face.webp"><div><b>${HERO[id].name}</b><small>HP ${hpOf(id)}/${stat(id).hp} · Ki ${kiOf(id)}/${stat(id).ki}</small></div><button data-on="${k}.${id}">Use</button></div>`).join("") + `<button class="close">Cancel</button>`);
}
function applyItemOutside(k, id) {
  const it = ITEMS[k], h = G.heroes[id], s = stat(id); if (!G.items[k]) return;
  if (it.heal) { if (hpOf(id) >= s.hp) return toast("Already at full HP"); h.hp = Math.min(s.hp, hpOf(id) + it.heal); }
  else if (it.ki) { if (kiOf(id) >= s.ki) return toast("Already at full Ki"); h.ki = Math.min(s.ki, kiOf(id) + it.ki); }
  else return toast("Use it in battle on a fallen ally");
  G.items[k]--; snd("heal");
}

// ---------------------------------------------------------------- battle
// battle sprites from Last Clan: [foot anchor x, size vs a standing hero]
const SPR = { miku: [0.52, 1], kagari: [0.38, 1], iwao: [0.35, 1], hotaru: [0.44, 1], shiden: [0.38, 1], raider: [0.53, 1], dog: [0.53, 0.66], robot: [0.49, 0.83], sniper: [0.31, 1], boss: [0.47, 1], toxic: [0.4, 0.94], shade: [0.43, 1] };
const POSE = { miku: { atk: [0.44, 0.84], hurt: [0.6, 0.9], win: [0.47, 1] }, kagari: { atk: [0.47, 0.9], hurt: [0.5, 0.95], win: [0.5, 1] }, iwao: { atk: [0.41, 1.16], hurt: [0.48, 0.98], win: [0.5, 1] },
  hotaru: { atk: [0.48, 0.99], hurt: [0.55, 0.96], win: [0.47, 1] }, shiden: { atk: [0.48, 0.83], hurt: [0.46, 0.85], win: [0.45, 1] } };
const HSLOT = [[0.3, 0.6], [0.15, 0.7], [0.31, 0.8], [0.14, 0.9], [0.29, 0.99]], FSLOT = [[0.74, 0.62], [0.88, 0.73], [0.71, 0.84], [0.87, 0.95]];
let B = null;
const bwait = ms => B.sim ? Promise.resolve() : sleep(ms / (G.opts.speed || 1));
function mkUnit(side, o) { return Object.assign({ side, alive: true, buf: { atk: 0, def: 0, taunt: 0 }, burn: 0, stun: 0, guard: false, ox: 0, oy: 0, shake: 0, flash: 0, pose: null, poseT: 0, a: 1, turns: 0 }, o); }
function battle(foes, opt = {}) {
  return new Promise(async res => {
    const heroes = G.party.map((id, i) => { const s = stat(id); return mkUnit(0, { id, img: id, name: HERO[id].name, elem: HERO[id].elem, hp: hpOf(id), max: s.hp, ki: kiOf(id), kmax: s.ki, atk: s.atk, def: s.def, spd: s.spd, slot: HSLOT[i] }); });
    heroes.forEach(u => { if (u.hp <= 0) { u.hp = 0; u.alive = false; } });
    const big = foes.findIndex(f => FOE[f[0]].big), fl = foes.map(([k, lv], i) => { const f = FOE[k], s = foeStats(k, lv);
      return mkUnit(1, { k, lv, img: f.img, name: f.name, weak: f.weak, hp: s.hp, max: s.hp, atk: s.atk, def: s.def, spd: s.spd, big: f.big || 1, flip: f.hero, slot: null }); });
    // a big foe takes the middle spot
    const slots = big >= 0 ? [[0.74, 0.8], [0.66, 0.56], [0.86, 0.63], [0.86, 0.96]] : FSLOT;
    fl.forEach((u, i) => u.slot = slots[big >= 0 ? (i === big ? 0 : i + (i < big ? 1 : 0)) : i]);
    B = { heroes, foes: fl, opt, fx: [], nums: [], pick: null, auto: false, shake: 0, intro: 1, banner: null, sim: !!opt.sim, res };
    if (!B.sim) { mode = "battle"; $("#hud").hidden = true; $("#actBtn").hidden = true; $("#bpanel").hidden = false; $("#btop").hidden = false; img(opt.bg || "bg-waste"); music("battle"); partyRows(); $("#cmd").innerHTML = ""; }
    let result = null;
    await bwait(500);
    while (!result) {
      const order = [...heroes, ...fl].filter(u => u.alive).map(u => [u, u.spd * rnd(0.9, 1.1)]).sort((a, b) => b[1] - a[1]).map(a => a[0]);
      for (let i = 0; i < order.length && !result; i++) {
        const u = order[i]; if (!u.alive) continue;
        B.queue = order.slice(i).filter(x => x.alive); drawOrder();
        result = await takeTurn(u);
        if (!result) result = !heroes.some(h => h.alive) ? "lose" : !fl.some(f => f.alive) ? "win" : null;
      }
    }
    res(await endBattle(result));
  });
}
async function takeTurn(u) {
  u.guard = false;
  if (u.burn > 0) { const d = Math.max(1, Math.round(u.max * 0.06)); u.burn--; hurt(u, d, "#ff9a4a"); await bwait(350); if (!u.alive) return null; }
  for (const k in u.buf) if (u.buf[k] > 0) u.buf[k]--;
  if (u.stun > 0) { u.stun--; num(u, "Stunned", "#d7c4ff"); await bwait(500); return null; }
  u.turns++;
  if (u.side === 0) {
    const c = B.auto || B.sim ? autoCmd(u) : await chooseCmd(u);
    if (c.flee) { if (Math.random() < 0.65) return "flee"; num(u, "Can't escape", "#fff"); await bwait(500); return null; }
    await doCmd(u, c);
  } else await foeTurn(u);
  partyRows(); return null;
}
function autoCmd(u) {
  const foes = B.foes.filter(f => f.alive), allies = B.heroes.filter(h => h.alive), low = allies.filter(h => h.hp < h.max * 0.45).sort((a, b) => a.hp / a.max - b.hp / b.max);
  const sk = SKILLS[u.id].filter(s => s.lv <= G.heroes[u.id].lv && s.ki <= u.ki), weakest = foes.sort((a, b) => a.hp - b.hp)[0];
  const dead = B.heroes.find(h => !h.alive);
  if (dead) { const rv = sk.find(s => s.t === "dead"); if (rv) return { skill: rv, target: dead }; }
  if (low.length) { const hl = sk.find(s => s.heal && (s.t === "allies") === (low.length > 1)) || sk.find(s => s.heal); if (hl) return { skill: hl, target: low[0] }; }
  const dmgSk = sk.filter(s => s.pow).sort((a, b) => (b.t === "all") * foes.length - (a.t === "all") * foes.length || b.pow - a.pow);
  if (dmgSk.length && (Math.random() < 0.55 || foes.length > 2)) { const s = dmgSk[0]; return { skill: s, target: foes.find(f => f.weak === s.elem) || weakest }; }
  if (u.id === "iwao" && !u.buf.taunt && sk[0]?.buf === "taunt" && Math.random() < 0.4) return { skill: sk[0], target: u };
  return { attack: 1, target: foes.find(f => f.weak === u.elem) || weakest };
}
function dmgOf(a, t, pow, elem) {
  let d = a.atk * pow * (a.buf.atk > 0 ? 1.3 : 1) * (a.rage ? 1.3 : 1) * 30 / (30 + t.def) * rnd(0.9, 1.1);
  const weak = !!elem && t.weak === elem; if (weak) d *= 1.5;
  if (t.guard) d *= 0.5; if (t.buf.def > 0) d *= 0.6;
  return { d: Math.max(1, Math.round(d)), weak };
}
const pos = u => { const sh = stageH(); return [u.slot[0] * W, 46 + u.slot[1] * (sh - 56)]; };
const stageH = () => Math.round(H * 0.6);
function hurt(t, d, col, weak) {
  t.hp = Math.max(0, t.hp - d); t.shake = 0.3; t.flash = 0.15; t.pose = "hurt"; t.poseT = 0.35;
  num(t, (weak ? "WEAK " : "") + d, col || (t.side ? "#fff" : "#ff8f8f"), weak);
  if (t.hp <= 0 && t.alive) { t.alive = false; if (t.side === 1 && t.k === "hound" && G.flags.hunt === 1) G.hounds++; }
}
function heal(t, n) { t.hp = Math.min(t.max, t.hp + n); num(t, "+" + n, "#8dffa8"); }
function num(u, text, col, big) { if (B.sim) return; const [x, y] = pos(u); B.nums.push({ x: x + rnd(-8, 8), y: y - sprH(u) * 0.8, text, col, t: 0, big }); }
function fx(k, x, y, h, dur = 0.6, o = {}) { if (!B.sim) B.fx.push(Object.assign({ k, x, y, h, t: 0, dur }, o)); }
const sprH = u => stageH() * 0.24 * (SPR[u.img]?.[1] || 1) * (u.big || 1);
async function lunge(u, t) {
  if (B.sim) return; const [x0] = pos(u), [x1] = pos(t), dist = (x1 - x0) * 0.55;
  u.pose = "atk"; u.poseT = 0.6; for (let i = 1; i <= 6; i++) { u.ox = dist * i / 6; await bwait(16); }
}
async function back(u) { if (B.sim) return; for (let i = 5; i >= 0; i--) { u.ox *= i / 6; await bwait(16); } u.ox = 0; }
async function doCmd(u, c) {
  if (c.guard) { u.guard = true; u.ki = Math.min(u.kmax, u.ki + 6); num(u, "Guard", "#9fd3ff"); await bwait(400); return; }
  if (c.item) return useItem(u, c.item, c.target);
  if (c.attack) {
    const t = c.target.alive ? c.target : B.foes.find(f => f.alive);
    await lunge(u, t); snd("slash"); const [x, y] = pos(t); fx(u.id === "iwao" ? "fist" : "slash", x, y - sprH(t) * 0.5, sprH(t) * 0.9, 0.35, { flip: 1 });
    const r = dmgOf(u, t, 1, u.elem); hurt(t, r.d, null, r.weak); u.ki = Math.min(u.kmax, u.ki + 4); await back(u); await bwait(300); return;
  }
  const s = c.skill; u.ki -= s.ki; banner(u, s.name); snd("skill"); await bwait(450);
  const foes = B.foes.filter(f => f.alive), allies = B.heroes.filter(h => h.alive);
  if (s.pow) {
    const ts = s.t === "all" ? foes : [c.target.alive ? c.target : foes[0]];
    if (s.t === "one") await lunge(u, ts[0]);
    snd(s.elem === "fire" ? "fire" : s.elem === "wind" ? "bolt" : "slash");
    if (s.t === "all") fx(s.fx, W * 0.79, 46 + 0.8 * (stageH() - 56), stageH() * 0.55, 0.8);
    for (const t of ts) {
      const [x, y] = pos(t); if (s.t === "one") fx(s.fx, x, y - sprH(t) * 0.5, sprH(t) * 1.3, 0.6);
      const r = dmgOf(u, t, s.pow, s.elem); hurt(t, r.d, null, r.weak);
      if (s.burn && t.alive) t.burn = 2;
      if (s.stun && t.alive && Math.random() < (FOE[t.k].boss ? s.stun / 3 : s.stun)) { t.stun = 1; num(t, "Stun", "#d7c4ff"); }
    }
    if (s.t === "one") await back(u); await bwait(500); return;
  }
  if (s.buff === "taunt") { u.buf.taunt = 3; fx("shield", ...pos(u), sprH(u) * 1.1, 0.7); num(u, "Provoke", "#ffd27a"); }
  else if (s.buff) for (const a of allies) { a.buf[s.buff] = 3; const [x, y] = pos(a); fx(s.fx, x, y - sprH(a) * 0.4, sprH(a) * 0.9, 0.7); num(a, s.buff === "atk" ? "ATK up" : "DEF up", "#ffd27a"); }
  if (s.heal) { snd("heal"); const ts = s.t === "allies" ? allies : [c.target]; for (const t of ts) { const [x, y] = pos(t); fx(s.fx, x, y - sprH(t) * 0.4, sprH(t), 0.7); heal(t, Math.round((24 + u.atk * 1.6) * s.heal)); if (s.cleanse) { t.burn = 0; t.stun = 0; } } }
  if (s.revive) { const t = c.target; if (t && !t.alive) { t.alive = true; t.hp = 0; snd("heal"); const [x, y] = pos(t); fx(s.fx, x, y, sprH(t) * 1.6, 0.8); heal(t, Math.round(t.max * s.revive)); } }
  await bwait(600);
}
async function useItem(u, k, t) {
  const it = ITEMS[k]; G.items[k]--; snd("heal"); const [x, y] = pos(t); fx("bloom", x, y - sprH(t) * 0.4, sprH(t), 0.6);
  if (it.heal) heal(t, it.heal); else if (it.ki) { t.ki = Math.min(t.kmax, t.ki + it.ki); num(t, "+" + it.ki + " Ki", "#8fd8ff"); }
  else if (it.revive && !t.alive) { t.alive = true; t.hp = 0; heal(t, Math.round(t.max * it.revive)); }
  await bwait(500);
}
async function foeTurn(u) {
  const f = FOE[u.k], hs = B.heroes.filter(h => h.alive);
  if (f.enrage && !u.rage && u.hp < u.max / 2) { u.rage = 1; banner(u, "Enraged"); snd("taiko"); await bwait(700); }
  if (f.sweep && u.turns % f.sweep === 0) {
    banner(u, u.k === "mask" ? "Crimson Sweep" : "Storm Web"); snd("ult"); await bwait(600);
    fx(u.k === "mask" ? "wave" : "cage", W * 0.23, 46 + 0.8 * (stageH() - 56), stageH() * 0.55, 0.8, { flip: 1 }); B.shake = 0.4;
    for (const t of hs) { const r = dmgOf(u, t, 0.7, null); hurt(t, r.d); }
    await bwait(700); return;
  }
  const taunt = hs.find(h => h.buf.taunt > 0);
  const t = taunt || (Math.random() < 0.35 ? hs.sort((a, b) => a.hp - b.hp)[0] : pick(hs));
  await lunge(u, t); snd(u.k === "sniper" ? "shoot" : "hit");
  const [x, y] = pos(t); fx(u.k === "sniper" ? "impact" : u.k === "shiden" ? "bolt" : "slash", x, y - sprH(t) * 0.5, sprH(t) * 0.9, 0.35);
  const r = dmgOf(u, t, 1, null); hurt(t, r.d); B.shake = 0.15;
  if (f.poison && t.alive && Math.random() < 0.3) { t.burn = 2; num(t, "Poison", "#9dff6a"); }
  await back(u); await bwait(350);
}
async function endBattle(r) {
  const sim = B.sim;
  for (const h of B.heroes) { G.heroes[h.id].hp = Math.max(1, h.hp); G.heroes[h.id].ki = h.ki; }
  if (sim) return r;
  B.queue = []; drawOrder(); $("#cmd").innerHTML = "";
  if (r === "win") {
    for (const h of B.heroes) if (h.alive) { h.pose = "win"; h.poseT = 99; }
    const xp = B.foes.reduce((s, f) => s + (FOE[f.k].fixed ? FOE[f.k].xp : FOE[f.k].xp * f.lv), 0), gold = B.foes.reduce((s, f) => s + (FOE[f.k].fixed ? FOE[f.k].gold : FOE[f.k].gold * f.lv), 0);
    G.gold += gold; const drop = Math.random() < 0.25 ? pick(["herb", "herb", "tonic"]) : null; if (drop) G.items[drop]++;
    for (const h of B.heroes) G.heroes[h.id].ki = Math.min(h.kmax, h.ki + Math.round(h.kmax * 0.15));
    snd("win"); const msgs = giveXp(xp);
    await resultBox(`<h2>Victory</h2><p>+${xp} EXP · +${gold} gold${drop ? " · " + ITEMS[drop].name : ""}</p>${msgs.map(m => `<p class="lv">${m}</p>`).join("")}${G.flags.hunt === 1 && B.foes.some(f => f.k === "hound") ? `<p>Hounds for Ren: ${Math.min(5, G.hounds)}/5</p>` : ""}`);
  } else if (r === "lose") {
    snd("lose"); await resultBox(`<h2>Defeated</h2><p>You wake up at the inn. Half of your gold is gone.</p>`);
    G.gold = Math.floor(G.gold / 2); healAll(); closeBattle(); enterMap("village", 200, 468); return r;
  } else { toast("You got away"); }
  closeBattle(); resumeMap(); return r;
}
function resumeMap() { mode = "map"; $("#hud").hidden = false; music(MAPS[M.id].music); goal(); save(); }
function closeBattle() { mode = "map"; $("#bpanel").hidden = true; $("#btop").hidden = true; B.fx = []; }
function resultBox(html) {
  return new Promise(r => { $("#cmd").innerHTML = `<div class="result">${html}<button id="resOk">Continue</button></div>`; $("#resOk").onclick = () => { snd("click"); r(); }; });
}
function banner(u, text) { if (!B.sim) B.banner = { text, side: u.side, t: 0 }; }
function drawOrder() { if (B.sim) return; $("#order").innerHTML = (B.queue || []).slice(0, 8).map(u => `<img class="${u.side ? "foe" : ""}" src="art/${u.side ? (u.k === "mask" ? "boss" : u.img) : u.id}-face.webp">`).join(""); }
function partyRows() {
  if (B.sim) return;
  $("#party").innerHTML = B.heroes.map((h, i) => `<div class="pr ${h.alive ? "" : "ko"} ${B.cur === h ? "cur" : ""}" data-h="${i}"><img src="art/${h.id}-face.webp"><div><b>${h.name}${h.buf.atk ? " <em>ATK</em>" : ""}${h.buf.def ? " <em>DEF</em>" : ""}${h.buf.taunt ? " <em>Taunt</em>" : ""}${h.burn ? " <em class='bad'>Burn</em>" : ""}</b>
    <span>${bar(h.hp, h.max, "hp")}<small>${h.hp}</small></span><span>${bar(h.ki, h.kmax, "ki")}<small>${h.ki}</small></span></div></div>`).join("");
}
$("#party").addEventListener("click", e => { const r = e.target.closest(".pr"); if (r && B?.pick && B.pick.side === 0) { const h = B.heroes[+r.dataset.h]; if (B.pick.ok(h)) B.pick.done(h); } });
$("#spdBtn").onclick = () => { G.opts.speed = G.opts.speed >= 3 ? 1 : G.opts.speed + 1; $("#spdBtn").textContent = "x" + G.opts.speed; };
function chooseCmd(u) {
  B.cur = u; partyRows();
  return new Promise(res => {
    const sk = SKILLS[u.id].filter(s => s.lv <= G.heroes[u.id].lv);
    const main = () => {
      $("#cmd").innerHTML = `<div class="who">${u.name}'s turn</div><div class="cmds"><button data-c="atk">Attack</button><button data-c="skill">Skill</button><button data-c="item">Item</button><button data-c="guard">Guard</button>
        ${B.opt.noFlee ? "" : `<button data-c="flee">Run</button>`}<button data-c="auto" class="ghost">Auto</button></div>`;
    };
    const target = (side, ok, then, label) => {
      $("#cmd").innerHTML = `<div class="who">${label}</div><div class="cmds"><button data-c="back" class="ghost">Back</button></div>`;
      const list = (side ? B.foes : B.heroes).filter(ok);
      if (side === 1 && list.length === 1) return then(list[0]);
      B.pick = { side, ok, done: t => { B.pick = null; then(t); } };
    };
    const finish = c => { B.pick = null; B.cur = null; $("#cmd").innerHTML = ""; res(c); };
    main();
    $("#cmd").onclick = e => {
      const b = e.target.closest("button"); if (!b) return; snd("click"); const c = b.dataset.c;
      if (c === "atk") target(1, f => f.alive, t => finish({ attack: 1, target: t }), "Choose an enemy");
      else if (c === "guard") finish({ guard: 1 });
      else if (c === "flee") finish({ flee: 1 });
      else if (c === "auto") { B.auto = true; finish(autoCmd(u)); }
      else if (c === "back") { B.pick = null; main(); }
      else if (c === "skill") $("#cmd").innerHTML = `<div class="list">${sk.map((s, i) => `<button data-s="${i}" ${s.ki > u.ki ? "disabled" : ""}><b>${s.name}</b><small>${s.text}</small><em>${s.ki} Ki</em></button>`).join("")}<button data-c="back" class="ghost">Back</button></div>`;
      else if (c === "item") $("#cmd").innerHTML = `<div class="list">${Object.entries(ITEMS).map(([k, it]) => `<button data-i="${k}" ${G.items[k] ? "" : "disabled"}><b>${it.name} x${G.items[k]}</b><small>${it.text}</small></button>`).join("")}<button data-c="back" class="ghost">Back</button></div>`;
      else if (b.dataset.s != null) {
        const s = sk[+b.dataset.s];
        if (s.t === "one") target(1, f => f.alive, t => finish({ skill: s, target: t }), "Choose an enemy");
        else if (s.t === "ally") target(0, h => h.alive, t => finish({ skill: s, target: t }), "Choose an ally");
        else if (s.t === "dead") { if (!B.heroes.some(h => !h.alive)) return toast("Nobody has fallen"); target(0, h => !h.alive, t => finish({ skill: s, target: t }), "Choose a fallen ally"); }
        else finish({ skill: s, target: u });
      } else if (b.dataset.i) {
        const k = b.dataset.i, rv = ITEMS[k].revive;
        if (rv && !B.heroes.some(h => !h.alive)) return toast("Nobody has fallen");
        target(0, h => rv ? !h.alive : h.alive, t => finish({ item: k, target: t }), "Choose an ally");
      }
    };
  });
}
function battleTap(x, y) {
  if (!B) return;
  if (B.auto && !B.pick) { B.auto = false; toast("Auto off"); return; }
  if (!B.pick) return;
  const list = (B.pick.side ? B.foes : B.heroes).filter(B.pick.ok);
  let best = null, bd = 1e9;
  for (const u of list) { const [ux, uy] = pos(u), d = Math.hypot(ux + u.ox - x, uy - sprH(u) * 0.5 - y); if (d < bd) { bd = d; best = u; } }
  if (best && bd < 120) B.pick.done(best);
}
// a colored copy of a sprite on a scratch canvas, so the color stays inside the sprite
const TC = document.createElement("canvas"), tcx = TC.getContext("2d");
function tinted(im, col) {
  const w = Math.min(im.naturalWidth, 220), h = Math.round(w * im.naturalHeight / im.naturalWidth); TC.width = w; TC.height = h;
  tcx.globalCompositeOperation = "source-over"; tcx.drawImage(im, 0, 0, w, h); tcx.globalCompositeOperation = "source-atop"; tcx.fillStyle = col; tcx.fillRect(0, 0, w, h); return TC;
}
function drawUnit(u, t) {
  const [x0, y0] = pos(u), h = sprH(u), x = x0 + u.ox + (u.shake > 0 ? Math.sin(t * 90) * 5 : 0), y = y0;
  if (!u.alive && u.a <= 0) return;
  const pz = u.side === 0 && u.pose && POSE[u.id]?.[u.pose], im = img(pz ? `${u.id}-${u.pose}` : u.img), ok = ready(im);
  const use = ok ? im : img(u.img); if (!ready(use)) return;
  const [ax, hr] = pz && ok ? pz : [SPR[u.img]?.[0] ?? 0.5, 1], hh = h * (pz && ok ? hr : 1), ww = hh * use.naturalWidth / use.naturalHeight;
  shadow(x0 + u.ox, y, h * 0.28);
  cx.save(); cx.globalAlpha = u.alive ? 1 : u.a; cx.translate(x, y); if (u.flip) cx.scale(-1, 1);
  const br = u.alive && !u.pose ? 1 + Math.sin(t * 2.4 + x0) * 0.012 : 1; cx.scale(1, br);
  cx.drawImage(use, -ww * ax, -hh, ww, hh);
  if (u.flash > 0) cx.drawImage(tinted(use, "rgba(255,255,255,.7)"), -ww * ax, -hh, ww, hh);
  cx.restore();
  const picking = B.pick && (B.pick.side === u.side) && B.pick.ok(u);
  if (picking) { const ay = y - hh - 14 + Math.sin(t * 6) * 4; cx.fillStyle = "#ffd76a"; cx.beginPath(); cx.moveTo(x - 9, ay - 10); cx.lineTo(x + 9, ay - 10); cx.lineTo(x, ay); cx.fill(); }
  if (u.side === 1 && u.alive) {
    const bw = Math.max(46, h * 0.5), by = y + 6; cx.fillStyle = "rgba(0,0,0,.6)"; cx.fillRect(x0 - bw / 2, by, bw, 5);
    cx.fillStyle = u.rage ? "#ff5a4a" : "#ff8a6a"; cx.fillRect(x0 - bw / 2, by, bw * u.hp / u.max, 5);
    cx.font = "600 10px 'M PLUS Rounded 1c',sans-serif"; cx.textAlign = "center"; cx.fillStyle = "#fff"; cx.fillText(`Lv ${u.lv}${u.stun ? " · Stun" : ""}${u.burn ? " · Burn" : ""}`, x0, by + 16);
  }
}
function drawBattle(t, dt) {
  const sh = stageH(), bg = img(B.opt.bg || "bg-waste");
  const sx = B.shake > 0 ? Math.sin(t * 70) * 6 * B.shake / 0.4 : 0; B.shake = Math.max(0, B.shake - dt);
  cx.fillStyle = "#0c0d13"; cx.fillRect(0, 0, W, H);
  cx.save(); cx.translate(sx, 0);
  if (ready(bg)) { const s = Math.max(W / bg.naturalWidth, sh / bg.naturalHeight), bw = bg.naturalWidth * s; cx.drawImage(bg, (W - bw) / 2, sh - bg.naturalHeight * s, bw, bg.naturalHeight * s); }
  const gr = cx.createLinearGradient(0, sh - 60, 0, sh); gr.addColorStop(0, "rgba(12,13,19,0)"); gr.addColorStop(1, "rgba(12,13,19,1)"); cx.fillStyle = gr; cx.fillRect(0, sh - 60, W, 60);
  for (const u of [...B.heroes, ...B.foes]) {
    u.shake = Math.max(0, u.shake - dt); u.flash = Math.max(0, u.flash - dt);
    if (u.poseT > 0 && (u.poseT -= dt) <= 0) u.pose = null;
    if (!u.alive) u.a = Math.max(0, u.a - dt * 2); else u.a = 1;
  }
  const all = [...B.heroes, ...B.foes].sort((a, b) => a.slot[1] - b.slot[1]);
  for (const u of all) if (u.side === 1 || u.alive || u.a > 0) drawUnit(u, t);
  // fallen heroes stay as a faint shape so you can revive them
  for (const u of B.heroes) if (!u.alive) { const [x, y] = pos(u); cx.fillStyle = "rgba(255,255,255,.5)"; cx.font = "600 11px sans-serif"; cx.textAlign = "center"; cx.fillText(u.name + " fell", x, y - 8); }
  for (const f of B.fx) { f.t += dt; const im = img("fx-" + f.k); if (!ready(im)) continue; const p = f.t / f.dur, s = 0.7 + p * 0.4, hh = f.h * s, ww = hh * im.naturalWidth / im.naturalHeight;
    cx.save(); cx.globalAlpha = p < 0.2 ? p / 0.2 : 1 - (p - 0.2) / 0.8; cx.globalCompositeOperation = "lighter"; cx.translate(f.x, f.y); if (f.flip) cx.scale(-1, 1); cx.drawImage(im, -ww / 2, -hh / 2, ww, hh); cx.restore(); }
  B.fx = B.fx.filter(f => f.t < f.dur);
  cx.restore();
  for (const n of B.nums) { n.t += dt; const a = n.t < 0.8 ? 1 : 1 - (n.t - 0.8) / 0.4; cx.globalAlpha = Math.max(0, a); cx.font = `700 ${n.big ? 20 : 17}px 'M PLUS Rounded 1c',sans-serif`; cx.textAlign = "center";
    cx.lineWidth = 4; cx.strokeStyle = "rgba(0,0,0,.75)"; const y = n.y - Math.min(1, n.t * 3) * 22; cx.strokeText(n.text, n.x, y); cx.fillStyle = n.col; cx.fillText(n.text, n.x, y); cx.globalAlpha = 1; }
  B.nums = B.nums.filter(n => n.t < 1.2);
  if (B.banner) { const b = B.banner; b.t += dt; const a = b.t < 0.15 ? b.t / 0.15 : b.t > 1.1 ? Math.max(0, 1 - (b.t - 1.1) / 0.3) : 1, y = 60;
    cx.globalAlpha = a; cx.fillStyle = b.side ? "rgba(120,20,20,.85)" : "rgba(20,24,40,.85)"; cx.fillRect(0, y, W, 34); cx.fillStyle = "#ffe6a8"; cx.font = "700 16px 'M PLUS Rounded 1c',sans-serif"; cx.textAlign = "center"; cx.fillText(b.text, W / 2, y + 23); cx.globalAlpha = 1; if (b.t > 1.4) B.banner = null; }
  if (B.pick) { cx.fillStyle = "rgba(0,0,0,.5)"; cx.fillRect(0, sh - 26, W, 26); cx.fillStyle = "#ffd76a"; cx.font = "600 13px 'M PLUS Rounded 1c',sans-serif"; cx.textAlign = "center"; cx.fillText(B.pick.side ? "Tap an enemy" : "Tap an ally below", W / 2, sh - 9); }
  if (B.auto) { cx.fillStyle = "#ffd76a"; cx.font = "600 12px sans-serif"; cx.textAlign = "left"; cx.fillText("AUTO · tap to stop", 10, sh - 8); }
}

// ---------------------------------------------------------------- loop + title
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000), t = now / 1000; last = now;
  cx.setTransform(DPR, 0, 0, DPR, 0, 0); cx.imageSmoothingQuality = "high";
  if (mode === "map" && M) { updateMap(dt); drawMap(t); }
  else if (mode === "battle" && B) drawBattle(t, dt);
  if (fadeA > 0) { cx.fillStyle = `rgba(0,0,0,${fadeA})`; cx.fillRect(0, 0, W, H); }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
function toTitle() {
  mode = "title"; $("#hud").hidden = true; $("#actBtn").hidden = true; $("#title").hidden = false;
  const has = !!load();
  $("#title .tbtns").innerHTML = (has ? `<button data-t="go">Continue</button>` : "") + `<button data-t="new" class="${has ? "ghost" : ""}">New Game</button>`;
}
$("#title").addEventListener("click", async e => {
  const b = e.target.closest("button"); if (!b) return;
  sndInit();
  if (b.dataset.t === "new" && load() && !confirm("Start over? Your saved journey will be lost.")) return;
  G = b.dataset.t === "go" ? load() : newGame(); $("#spdBtn").textContent = "x" + (G.opts.speed || 1);
  $("#title").hidden = true; enterMap(G.map, G.x, G.y);
  if (b.dataset.t === "new") {
    await sleep(300);
    await say([[null, "The world ended in fire and steel. The ninja clans that survived hid in the mountains."],
      [null, "Kasumi Village is one of those hiding places. Its barrier keeps the raiders out."],
      ["miku", "...Another nightmare about the Kurogane fire."], ["miku", "The bells are ringing. Something is wrong at the shrine."]]);
  }
});
for (const k of ["c-miku", "c-kagari", "r-map-village", "miku-face", "i-chest"]) img(k);
toTitle();
