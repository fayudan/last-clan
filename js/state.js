// =====================================================================
//  DURUM
// =====================================================================
function newState() {
  return { res: { scrap: 300, food: 200, crystal: 30 }, b: { hq: 2, scrap: 1, food: 1, reactor: 1, barracks: 1, dojo: 1, lab: 1 }, build: null, train: null, boost: { 5: 3, 30: 1, 120: 0 },
    troops: { sword: 10, gun: 0, shield: 0 }, tlv: { sword: 1, gun: 1, shield: 1 }, wounded: { sword: 0, gun: 0, shield: 0 }, form: { cell: {} }, research: {}, rq: null, arena: { rating: 1000, tickets: 5, date: "", wins: 0, rivals: [] },
    heroes: { miku: { lv: 1, eq: {}, stars: 1, shards: 0 }, kagari: { lv: 1, eq: {}, stars: 1, shards: 0 } }, team: ["miku", "kagari"], stage: 1, nodes: [], gathers: {}, nodeSeq: 0, lastTick: Date.now(), tab: "base", seenIntro: false,
    inv: [{ id: 1, slot: "weapon", rarity: 0, lvl: 1, name: "Rusty Tantō", atk: 4 }, { id: 2, slot: "armor", rarity: 0, lvl: 1, name: "Leather Vest", hp: 20 }], itemSeq: 2,
    summon: { pity: 0, free: "", total: 0 }, stats: { wins: 0, ults: 0 }, ach: {},
    login: { day: 0, last: "" }, wboss: { week: "", dmg: 0, best: 0, tries: 2, date: "", claimed: {} }, region: 0, opts: { sfx: true, music: true }, story: {}, tower: { week: "", floor: 0, best: 0 }, exp: { date: "", runs: 1, best: 0, run: null }, en: { v: EN_MAX, t: Date.now() }, stars: {}, starChest: {}, daily: { date: "", prog: {}, claimed: {}, chest: false } };
}
let S = newState();

const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fmt = n => n >= 1e6 ? +(n / 1e6).toFixed(1) + "M" : n >= 1e5 ? Math.floor(n / 1e3) + "K" : n >= 1e4 ? +(n / 1e3).toFixed(1) + "K" : Math.floor(n).toLocaleString("en-US");
const canPay = c => Object.keys(c).every(r => S.res[r] >= c[r]);
const pay = c => { for (const r in c) S.res[r] -= c[r]; };
const costTxt = c => Object.keys(c).map(r => `${RES[r].icon}${fmt(c[r])}`).join(" ");
const dur = s => { s = Math.max(0, Math.ceil(s)); return s >= 3600 ? `${Math.floor(s / 3600)}h ${Math.floor(s % 3600 / 60)}m` : s >= 60 ? `${Math.floor(s / 60)}m ${s % 60}s` : `${s}s`; };
const rnd = a => a[Math.floor(Math.random() * a.length)];
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

function baseStats(id, lv, stars = 1) {
  const h = HEROES[id], sm = 1 + 0.12 * (stars - 1);
  return { hp: Math.round(h.hp * (1 + 0.18 * (lv - 1)) * sm), atk: Math.round(h.atk * (1 + 0.15 * (lv - 1)) * sm) };
}
function heroStats(id) {
  const o = S.heroes[id], stars = o.stars || 1;
  let { hp, atk } = baseStats(id, o.lv, stars), ki = 5 * techLv("kiflow");
  for (const sl in o.eq || {}) { const it = itemById(o.eq[sl]); if (it) { hp += it.hp || 0; atk += it.atk || 0; ki += it.ki || 0; } }
  return { hp: Math.round(hp * (1 + 0.05 * techLv("body"))), atk: Math.round(atk * (1 + 0.04 * techLv("discipline"))), ki, stars };
}

// ---- ekipman yardımcıları ----
const itemById = id => S.inv.find(i => i.id === id);
const ownerOf = itemId => Object.keys(S.heroes).find(h => Object.values(S.heroes[h].eq || {}).includes(itemId));
const itemPower = it => (it.atk || 0) * 2 + (it.hp || 0) * 0.2 + (it.ki || 0) * 0.5;
function makeItem(slot, rarity, lvl) {
  const m = RARITY[rarity].mul, l = 1 + 0.25 * (lvl - 1);
  const it = { id: ++S.itemSeq, slot, rarity, lvl, name: SLOTS[slot].names[rarity] };
  if (slot === "weapon") it.atk = Math.round(4 * m * l);
  if (slot === "armor") it.hp = Math.round(20 * m * l);
  if (slot === "charm") { it.ki = Math.round(8 * m); it.atk = Math.round(1.5 * m * l); it.hp = Math.round(6 * m * l); }
  return it;
}
function rollRarity(stage, bonus = 0) {
  const b = Math.min(0.25, stage * 0.015) + bonus, r = Math.random();
  return r < 0.02 + b * 0.3 ? 3 : r < 0.10 + b * 0.6 ? 2 : r < 0.35 + b ? 1 : 0;
}
const dropItem = (lvl, bonus, minR = 0) => { const it = makeItem(rnd(Object.keys(SLOTS)), Math.max(minR, rollRarity(lvl, bonus)), lvl); S.inv.push(it); return it; };
const itemStats = it => [it.atk ? `⚔️+${it.atk}` : "", it.hp ? `❤️+${it.hp}` : "", it.ki ? `⚡+${it.ki}% Ki` : ""].filter(Boolean).join(" ");
function itemRow(it, buttons = "") {
  const o = ownerOf(it.id);
  return `<div class="item" style="--rc:${RARITY[it.rarity].color}"><div style="font-size:22px">${SLOTS[it.slot].icon}</div><div class="grow">
    <div class="nm">${it.name} <span class="lv">Lv ${it.lvl} · ${RARITY[it.rarity].name}</span></div><div class="st">${itemStats(it)}${o ? ` · on ${HEROES[o].name}` : ""}</div></div>${buttons}</div>`;
}
const salvageValue = it => ({ scrap: worth("scrap", 0.03 * RARITY[it.rarity].mul, 30), ...(it.rarity ? { crystal: [0, 1, 3, 8][it.rarity] } : {}) });

// ---- günlük görevler ----
function dailyCheck() {
  const today = new Date().toDateString();
  if (S.daily.date !== today) S.daily = { date: today, prog: {}, claimed: {}, chest: false };
}
function qAdd(k, n = 1) {
  if (k === "win") S.stats.wins += n; if (k === "ult") S.stats.ults += n;
  dailyCheck();
  const q = QUESTS.find(x => x.k === k); if (!q) return;
  const before = S.daily.prog[k] || 0; S.daily.prog[k] = before + n;
  if (before < q.n && before + n >= q.n) toast(`📜 Quest complete: ${q.text}`);
  if (S.tab === "quests" && $("battle").hidden) render();
}
const questReady = () => { dailyCheck(); return QUESTS.filter(q => (S.daily.prog[q.k] || 0) >= q.n && !S.daily.claimed[q.k]).length + (QUESTS.every(q => S.daily.claimed[q.k]) && !S.daily.chest ? 1 : 0); };

// ---- hikâye oynatıcı ----
let ST = null;
function playStory(key, then) {
  const sc = STORY[key]; if (!sc) { if (then) then(); return; }
  S.story[key] = true; save();
  ST = { sc, i: 0, then, typing: null, full: "" };
  $("stTitle").textContent = sc.title; $("story").style.setProperty("--bg", `url(../art/bg-${(SCENES.find(s => s[0] === key) || SCENES[0])[1]}.jpg)`); $("stPic").hidden = true; $("story").hidden = false; showLine();
}
function showLine() {
  const [who, text] = ST.sc.lines[ST.i];
  // the speaker stands over the scene; while the narrator talks, the last one steps back into the dark
  const pic = who && `art/${who}${HEROES[who] ? "-big" : ""}.webp`;
  if (pic && $("stPic").getAttribute("src") !== pic) { $("stPic").src = pic; $("stPic").style.animation = "none"; $("stPic").offsetWidth; $("stPic").style.animation = ""; }
  if (pic) $("stPic").hidden = false; $("story").classList.toggle("villain", !!who && !HEROES[who]);
  $("stName").textContent = who ? (SPEAKERS[who] || HEROES[who].name) : "";
  $("stBox").classList.toggle("narr", !who);
  clearInterval(ST.typing); ST.full = text; let n = 0; $("stText").textContent = "";
  ST.typing = setInterval(() => { n += 2; $("stText").textContent = text.slice(0, n); if (n >= text.length) { clearInterval(ST.typing); ST.typing = null; } }, 22);
}
function storyNext() {
  if (!ST) return;
  if (ST.typing) { clearInterval(ST.typing); ST.typing = null; $("stText").textContent = ST.full; return; }
  if (++ST.i >= ST.sc.lines.length) endStory(); else showLine();
}
function endStory() { if (!ST) return; clearInterval(ST.typing); const t = ST.then; ST = null; $("story").hidden = true; if (t) t(); }
$("story").addEventListener("click", e => { if (e.target.id === "stSkip") endStory(); else storyNext(); });
const heroLvCost = id => costAt({ scrap: 24, food: 15 }, S.heroes[id].lv, POW.hero);
const available = id => S.heroes[id] && !S.gathers[id];
const battleTeam = () => S.team.filter(available).slice(0, TEAM_MAX);
const unitPower = (hp, atk) => hp * 0.2 + atk * 2;
const armyPower = (t, tech = 1, lv = false) => Object.keys(TROOPS).reduce((s, k) => s + (t[k] || 0) * TROOPS[k].dmg * 3 * tech * (lv ? tMul(k) : 1), 0);
const heroAb = id => S.heroes[id].ab || [1, 1, 1];
const heroPower = id => { const st = heroStats(id), ab = heroAb(id); return Math.round(unitPower(st.hp, st.atk) * (1 + ab.reduce((s, l, i) => s + AB_STEP[i] * (l - 1), 0) / 2)); };
const teamPower = () => Math.round(battleTeam().reduce((s, id) => s + heroPower(id), 0) + armyPower(S.troops, 1 + 0.08 * techLv("blades"), true));
// shards for one hero: owned heroes save them for stars, others join the clan once they have enough
function heroShards(id, k) {
  const o = S.heroes[id]; if (o) { o.shards += k; return `⭐ ${HEROES[id].name} shard x${k}`; }
  S.pend = S.pend || {}; S.pend[id] = (S.pend[id] || 0) + k;
  if (S.pend[id] < UNLOCK_SHARDS) return `⭐ ${HEROES[id].name} shard x${k} (${S.pend[id]}/${UNLOCK_SHARDS} to recruit)`;
  delete S.pend[id]; S.heroes[id] = { lv: 1, eq: {}, stars: 1, shards: 0 }; if (S.team.length < TEAM_MAX) S.team.push(id);
  return `🎉 ${HEROES[id].name} joined the clan!`;
}

// ---- arena ----
function arenaCheck() {
  const today = new Date().toDateString();
  if (S.arena.date !== today) { S.arena.date = today; S.arena.tickets = 5; }
  if (!S.arena.rivals.length) genRivals();
}
function genRivals() {
  const mine = battleTeam().length ? battleTeam() : Object.keys(S.heroes);
  const avgLv = Math.max(1, Math.round(mine.reduce((s, id) => s + S.heroes[id].lv, 0) / mine.length));
  const avgSt = Math.max(1, Math.round(mine.reduce((s, id) => s + (S.heroes[id].stars || 1), 0) / mine.length));
  const all = Object.keys(HEROES), clans = [...RIVAL_CLANS].sort(() => Math.random() - 0.5);
  S.arena.rivals = [-1, 0, 1].map((d, i) => {
    const heroes = [...all].sort(() => Math.random() - 0.5).slice(0, Math.max(2, mine.length)), lv = Math.max(1, avgLv + d + Math.round(Math.random() * 2 - 1)), stars = clamp(avgSt + (d > 0 && Math.random() < 0.4 ? 1 : 0), 1, 5);
    const tot = Math.max(5, Math.round(troopTotal() * (0.7 + 0.25 * i))), troops = { sword: 0, gun: 0, shield: 0 };
    for (let k = 0; k < tot; k++) troops[rnd(["sword", "sword", "gun", "shield"])]++;
    const power = Math.round(heroes.reduce((s, id) => { const st = baseStats(id, lv, stars); return s + unitPower(st.hp, st.atk); }, 0) + armyPower(troops));
    return { name: clans[i], heroes, lv, stars, troops, power, rating: Math.max(800, S.arena.rating + d * 60 + Math.round(Math.random() * 40 - 20)) };
  });
}

// camp strength, fitted with real auto battles (araclar/kamp-ayar.js): the team you should have by then wins ~70% (the first four are easier)
const CAMP_MUL = [2.8, 1.8, 4.3, 4.3, 4.2, 4.4, 6.1, 4.3, 7.1, 6.2, 5.7, 3.2, 4.4, 4.7, 7.1, 7.9, 7.4, 7.3, 7.3, 10, 12, 15, 16, 11];   // refit 2026-12-19 for 5-a-side lineups
function stageEnemies(n) {
  const r = mulberry(n * 977);
  const pool = n < 3 ? ["raider", "dog"] : n < 6 ? ["raider", "dog", "robot"] : n <= 12 ? ["raider", "dog", "robot", "sniper"] : ["toxic", "shade", "dog", "sniper", "toxic", "shade"];
  const pick = () => pool[Math.floor(r() * pool.length)];
  const list = n === 24 ? ["violet", "shade", "shade", "toxic", "toxic"] : n % 5 === 0 ? [n > 12 ? "warlord" : "boss", ...Array.from({ length: n < 10 ? 2 : n < 15 ? 3 : 4 }, pick)]
                           : Array.from({ length: n === 1 ? 2 : n < 5 ? 3 : n < 8 ? 4 : 5 }, pick);
  const six = n >= 12 && !isBossCamp(n) ? 1.2 : 1;   // these camps had six enemies before the 5-a-side lineup
  const hs = Math.pow(1.3, Math.min(n, 12) - 1) * Math.pow(1.09, Math.max(0, n - 12)), as = Math.pow(1.2, Math.min(n, 12) - 1) * Math.pow(1.06, Math.max(0, n - 12));
  // turn-based heroes fight without troops: scale later camps down (fitted by simulating ~75% wins at hero level ≈ camp number)
  const tb = (n <= 8 ? 1 : n <= 12 ? 0.72 : 0.34 * Math.pow(0.94, n - 15)) * (n > 8 && (n % 5 === 0 || n === 24) ? 0.9 : 1);
  const m = CAMP_MUL[n - 1] || 1, hm = Math.pow(m, 0.6) * (n < 5 ? 0.7 : 0.6), am = Math.pow(m, 1.4);   // less HP, harder hits: six a side must not drag on
  return list.map(k => ({ kind: k, name: k === "boss" && n === 10 ? "Scarlet Fang" : ENEMIES[k].name, art: k === "boss" && n === 10 ? "fang" : k, hp: Math.round(six * ENEMIES[k].hp * hs * tb * hm * (isBossCamp(n) ? (n === 10 ? 1 : 1.15) : 1)), atk: Math.round(six * ENEMIES[k].atk * as * tb * am * (isBossCamp(n) ? (n === 10 ? 0.88 : 1) : 1.3)) }));
}
const stagePower = n => Math.round(stageEnemies(n).reduce((s, e) => s + unitPower(e.hp, e.atk), 0));
// a first win is worth an hour of production (two for a boss), a replay five minutes
function stageReward(n, replay) {
  const h = replay ? 0.08 : isBossCamp(n) ? 2 : 1, m = replay ? 0.4 : 1;
  return { scrap: worth("scrap", n < 4 ? 0 : h, Math.round(70 * n * m)), food: worth("food", n < 4 ? 0 : h, Math.round(50 * n * m)), crystal: replay ? 1 + Math.floor(n / 8) : (15 + 5 * n) * (isBossCamp(n) ? 2 : 1) };
}

const NODE_TYPES = { scrap: { name: "Scrap Heap", icon: "🔩", base: 100 }, food: { name: "Food Cache", icon: "🥫", base: 70 }, crystal: { name: "Crystal Deposit", icon: "💠", base: 3 } };
function newNode() {
  let x, y, tries = 0;
  do { x = 10 + Math.random() * 80; y = 8 + Math.random() * 86; tries++; }
  while (tries < 60 && [...STAGE_POS, ...S.nodes.map(n => [n.x, n.y])].some(([a, b]) => Math.hypot(a - x, (b - y) * 1.6) < 13));
  const type = rnd(["scrap", "scrap", "food", "food", "crystal"]);
  return { id: ++S.nodeSeq, type, x, y, amount: worth(type, 1 / 15, NODE_TYPES[type].base) };
}
function fillNodes() { while (S.nodes.length < 4) S.nodes.push(newNode()); }

// ---- kayıt ----
const store = (() => { try { localStorage.setItem("_t", "1"); localStorage.removeItem("_t"); return localStorage; } catch { return null; } })();
function save() { if (store) store.setItem(SAVE_KEY, JSON.stringify(S)); }
function load() {
  const raw = store && store.getItem(SAVE_KEY);
  if (raw) { try { S = Object.assign(newState(), JSON.parse(raw)); } catch {} }
  for (const id in S.heroes) { const h = S.heroes[id]; h.eq = h.eq || {}; h.stars = h.stars || 1; h.shards = h.shards || 0; }
  for (const it of S.inv) it.name = SLOTS[it.slot].names[it.rarity];
  if (typeof S.troops === "number") S.troops = { sword: S.troops };
  S.troops = Object.assign({ sword: 0, gun: 0, shield: 0 }, S.troops);
  { const ns = newState(); for (const k of ["tlv", "wounded", "form"]) S[k] = Object.assign(ns[k], S[k]); }
  if (!S.team.includes("miku")) S.team = ["miku", ...S.team].slice(0, TEAM_MAX);
  // saves from when teams had 3 places: fill the new ones with the strongest heroes left
  if (!S.six) { S.six = true; S.arena = Object.assign(newState().arena, S.arena, { rivals: [] }); for (const id of Object.keys(S.heroes).sort((a, b) => S.heroes[b].lv - S.heroes[a].lv)) if (S.team.length < TEAM_MAX && !S.team.includes(id)) S.team.push(id); }
  S.summon = Object.assign({ pity: 0, free: "", total: 0 }, S.summon); const ns = newState();
  for (const k of ["stats", "ach", "login", "wboss"]) S[k] = Object.assign(ns[k], S[k]); wbossCheck(); S.opts = Object.assign({ sfx: true, music: true }, S.opts); if (S.region === undefined) S.region = S.stage > 12 ? 1 : 0; S.b.lab = S.b.lab || 1; S.research = S.research || {}; S.en = S.en || { v: EN_MAX, t: Date.now() }; S.stars = S.stars || {}; S.starChest = S.starChest || {}; S.tower = S.tower || { week: "", floor: 0, best: 0 }; S.exp = S.exp || newState().exp;
  S.arena = Object.assign(newState().arena, S.arena);
  S.team = S.team.slice(0, TEAM_MAX);   // teams of six from before the strike-team battles
  dailyCheck();
  fillNodes();
}

// ---- test mode: a maxed save on this device only. The real save waits under REAL_KEY until the player leaves ----
const REAL_KEY = SAVE_KEY + ".real", inTest = () => !!(store && store.getItem(REAL_KEY));
const CODE_HASH = 1862980287, codeOk = w => [...w.trim().toLowerCase()].reduce((h, c) => Math.imul(h, 31) + c.charCodeAt(0) | 0, 7) === CODE_HASH;
function maxState() {
  const s = newState(), today = new Date().toDateString(), each = (o, v) => Object.fromEntries(Object.keys(o).map(k => [k, v]));
  Object.assign(s, { test: true, seenIntro: true, res: { scrap: 9e8, food: 9e8, crystal: 99999 }, b: each(s.b, 20), boost: { 5: 99, 30: 99, 120: 99 }, stage: STAGE_COUNT + 1, region: 1,
    research: each(TECH, 10), tlv: each(s.tlv, 20), troops: { sword: 105, gun: 100, shield: 100 }, en: { v: 999, t: Date.now() }, story: Object.fromEntries(SCENES.map(x => [x[0], true])), inv: [], itemSeq: 0, team: Object.keys(HEROES).slice(0, TEAM_MAX),
    stats: { wins: 500, ults: 500 }, summon: { pity: 0, free: "", total: 30 }, exp: { date: today, runs: 99, best: 0, run: null } });
  for (let n = 1; n <= STAGE_COUNT; n++) s.stars[n] = 3;
  Object.assign(s.arena, { date: today, tickets: 99, rating: 1600, wins: 10 }); Object.assign(s.wboss, { week: weekKey(), date: today, tries: 99 }); Object.assign(s.daily, { date: today, dng: -96 });
  for (const id in HEROES) { const eq = {}; for (const sl in SLOTS) { const real = S; S = s; const it = makeItem(sl, 3, STAGE_COUNT); S = real; s.inv.push(it); eq[sl] = it.id; } s.heroes[id] = { lv: 100, eq, stars: 5, shards: 0 }; }
  return s;
}
function testMode(on) {
  if (!store || on === inTest()) return;
  if (on) { save(); store.setItem(REAL_KEY, store.getItem(SAVE_KEY)); if (store.getItem(REAL_KEY) !== store.getItem(SAVE_KEY)) return; store.setItem(SAVE_KEY, JSON.stringify(maxState())); }
  else { store.setItem(SAVE_KEY, store.getItem(REAL_KEY)); store.removeItem(REAL_KEY); }
  load(); S.tab = "base"; V.walkers = []; SND.applyOpts(); closeSheet(); render(); save();
}

// ---- zaman akışı ----
const rateTxt = (r, v = netRate(r)) => r === "crystal" ? `${(v * 3600).toFixed(0)}/h` : `${v >= 100 ? fmt(v) : v.toFixed(1)}/s`;
function awaySheet(dt) {   // back after 10+ minutes: show what the base made
  const got = {}; for (const r in RES) if (netRate(r) * dt >= 1) got[r] = Math.floor(netRate(r) * dt);
  openSheet(() => `<div class="stitle2">Welcome back</div><div class="desc" style="margin-bottom:12px">Your clan worked for ${dur(dt)}${dt >= MAX_OFFLINE ? ". Storage is full after 8 hours" : ""}</div>${rwChips(got)}<button class="b full" style="margin-top:12px" data-act="close">Continue</button>`);
}
function tick() {
  const now = Date.now(), dt = Math.min(Math.max(0, (now - S.lastTick) / 1000), MAX_OFFLINE);
  S.lastTick = now;
  if (dt > 600 && $("sheet").hidden) awaySheet(dt);
  for (const r in RES) S.res[r] = Math.max(0, S.res[r] + netRate(r) * dt);
  let changed = false;
  if (S.build && now >= S.build.end) { S.b[S.build.key]++; toast(`✅ ${BUILDINGS[S.build.key].name} reached level ${S.b[S.build.key]}`); S.build = null; changed = true; }
  if (S.train && now >= S.train.end) { const ty = S.train.type || "sword"; S.troops[ty] += S.train.n; toast(`${TROOPS[ty].icon} ${S.train.n} ${TROOPS[ty].name} trained`); S.train = null; changed = true; }
  if (S.rq && now >= S.rq.end) { S.research[S.rq.key] = techLv(S.rq.key) + 1; toast(`🔬 ${TECH[S.rq.key].name} Lv ${techLv(S.rq.key)} complete`); S.rq = null; changed = true; if (S.tab === "base") render(); }
  for (const id in S.gathers) {
    const g = S.gathers[id]; if (now < g.end) continue;
    S.res[g.type] += g.amount; toast(`${HEROES[id].name} returned: ${RES[g.type].icon}+${fmt(g.amount)}`);
    S.nodes = S.nodes.filter(n => n.id !== g.nodeId); delete S.gathers[id]; fillNodes(); changed = true;
  }
  if (changed) { if (S.tab !== "base") render(); refreshSheet(); save(); }
  live();
}
const timerOf = key => key === "build" ? S.build : key === "train" ? S.train : key === "rq" ? S.rq : S.gathers[key.slice(2)];
function progress(key) {
  const t = timerOf(key);
  if (!t) return null;
  const now = Date.now(); return { frac: Math.min(1, (now - t.start) / (t.end - t.start)), left: (t.end - now) / 1000 };
}
const clock = sec => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, "0")}`;
function live() {
  const chips = [...Object.keys(RES).map(r => `${RES[r].icon} ${fmt(S.res[r])}<small${netRate(r) < 0 ? ' style="color:var(--red)"' : ""}>${netRate(r) < 0 ? "" : "+"}${rateTxt(r)}</small>`),
    `⚡ ${energy()}/${EN_MAX}<small>${S.en.v >= EN_MAX ? "stamina" : "+1 " + clock(enNext())}</small>`, `💪 ${teamPower()}<small>power</small>`];
  // rebuild the bar only when its text changes, so the icon images are not recreated 4 times a second
  const top = chips.map(c => `<div class="chip">${c}</div>`).join(""); if (top !== live.top) { live.top = top; setHTML($("top"), top); }
  const qr = questReady() + achReady() + (loginReady() ? 1 : 0); $("qbadge").textContent = qr ? qr : "";
  document.querySelectorAll("[data-fin]").forEach(b => {   // the crystal price falls with the time left
    const p = progress(b.dataset.fin), n = p && finishCost(p.left); if (!n || b.dataset.n === String(n)) return;
    b.dataset.n = n; b.dataset.need = JSON.stringify({ crystal: n }); b.querySelector("b").textContent = n;
  });
  document.querySelectorAll("[data-need]").forEach(b => { b.disabled = b.dataset.block === "1" || !canPay(JSON.parse(b.dataset.need)); });
  document.querySelectorAll("[data-prog]").forEach(el => {
    const p = progress(el.dataset.prog); if (!p) return;
    el.querySelector(".fill").style.width = (p.frac * 100) + "%";
    const t = el.parentElement.querySelector(".ptxt"); if (t) t.textContent = `${el.dataset.label || ""} ${dur(p.left)} left`;
  });
}

