// =====================================================================
//  DURUM
// =====================================================================
function newState() {
  return { res: { scrap: 300, food: 200, crystal: 30 }, b: { hq: 2, scrap: 1, food: 1, reactor: 1, barracks: 1, dojo: 1, lab: 1 }, build: null, train: null, boost: { 5: 3, 30: 1, 120: 0 },
    troops: { sword: 10, gun: 0, shield: 0 }, tlv: { sword: 1, gun: 1, shield: 1 }, wounded: { sword: 0, gun: 0, shield: 0 }, form: { cell: {} }, research: {}, rq: null, arena: { rating: 1000, tickets: 5, date: "", wins: 0, rivals: [] },
    heroes: { miku: { lv: 1, eq: {}, stars: 1, shards: 0 }, kagari: { lv: 1, eq: {}, stars: 1, shards: 0 } }, team: ["miku", "kagari"], stage: 1, night: 0, four: true, hard: false, guide: 0, nodes: [], gathers: {}, nodeSeq: 0, lastTick: gameNow(), tab: "base", seenIntro: false,
    inv: [{ id: 1, slot: "weapon", rarity: 0, lvl: 1, name: "Rusty Tantō", atk: 4, set: "gale", sub: {} }, { id: 2, slot: "armor", rarity: 0, lvl: 1, name: "Leather Vest", hp: 20, set: "gale", sub: {} }], itemSeq: 2,
    summon: { pity: 0, free: "", total: 0, ap: ART_PITY - 1 }, art: { lv: {}, n: {}, on: {} }, stats: { wins: 0, ults: 0 }, ach: {},
    login: { day: 0, last: "" }, wboss: { week: "", dmg: 0, best: 0, tries: 2, date: "", claimed: {} }, region: 0, opts: { sfx: true, music: true, scenes: true }, story: {}, tower: { week: "", floor: 0, best: 0 }, exp: { date: "", runs: 1, best: 0, run: null }, en: { v: EN_MAX, t: gameNow() }, stars: {}, starChest: {}, daily: { date: "", prog: {}, claimed: {}, chest: false } };
}
let S = newState();

const $ = id => document.getElementById(id);
// the PC layout; the same limits stand in css/style.css
const isPC = () => innerWidth >= 1000 && innerHeight >= 560;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fmt = n => n >= 1e9 ? +(n / 1e9).toFixed(1) + "B" : n >= 1e6 ? +(n / 1e6).toFixed(1) + "M" : n >= 1e5 ? Math.floor(n / 1e3) + "K" : n >= 1e4 ? +(n / 1e3).toFixed(1) + "K" : Math.floor(n).toLocaleString("en-US");
const canPay = c => Object.keys(c).every(r => S.res[r] >= c[r]);
const pay = c => { for (const r in c) S.res[r] -= c[r]; };
const costTxt = c => Object.keys(c).map(r => `${RES[r].icon}${fmt(c[r])}`).join(" ");
// a cost on a button: what the clan is short of turns red (live)
const price = c => Object.keys(c).map(r => `<span class="pr" data-r="${r}" data-v="${c[r]}">${RES[r].icon}${fmt(c[r])}</span>`).join(" ");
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
  const its = Object.values(o.eq || {}).map(itemById).filter(Boolean), g = gearFx(its); for (const it of its) { hp += it.hp || 0; atk += it.atk || 0; ki += it.ki || 0; }
  return withArt({ hp: Math.round(hp * (1 + 0.05 * techLv("body")) * (1 + g.hp / 100)), atk: Math.round(atk * (1 + 0.04 * techLv("discipline")) * (1 + g.atk / 100)), ki: ki + g.ki, stars, g }, artOf(id));
}

// ---- artifacts ----
const artOf = id => { const k = S.art.on[id]; return k ? [k, S.art.lv[k]] : null; }, artOwner = k => Object.keys(S.art.on).find(id => S.art.on[id] === k);
const artPic = (k, s) => `<img src="art/a-${k}.webp" alt="" width="${s}" height="${s}">`;
function wearArt(id, k) { const o = artOwner(k); if (o) delete S.art.on[o]; S.art.on[id] = k; }
// the best artifact nobody wears: the hero's own first, then the highest level
const artFree = id => Object.keys(S.art.lv).filter(k => artFits(k, id) && !artOwner(k)).sort((a, b) => !!ARTS[b].of - !!ARTS[a].of || S.art.lv[b] - S.art.lv[a])[0];
// keeps only what the rules allow: saves and save codes come from outside
function cleanArt(a) {
  const out = { lv: {}, n: {}, on: {} }; if (!a || typeof a !== "object") return out;
  for (const k in ARTS) { const l = a.lv && a.lv[k]; if (Number.isInteger(l) && l > 0) { out.lv[k] = Math.min(ART_MAX, l); const n = a.n && a.n[k]; out.n[k] = Number.isInteger(n) && n >= 0 && n < out.lv[k] ? n : 0; } }
  for (const id in HEROES) { const k = a.on && a.on[id]; if (typeof k === "string" && Object.hasOwn(out.lv, k) && artFits(k, id) && !Object.values(out.on).includes(k)) out.on[id] = k; }
  return out;
}

// ---- ekipman yardımcıları ----
const itemById = id => S.inv.find(i => i.id === id);
const ownerOf = itemId => Object.keys(S.heroes).find(h => Object.values(S.heroes[h].eq || {}).includes(itemId));
const subWorth = it => Object.entries(it.sub || {}).reduce((a, [k, v]) => a + v / SUBS[k][0], 0);
const itemPower = it => ((it.atk || 0) * 2 + (it.hp || 0) * 0.2 + (it.ki || 0) * 0.5) * (1 + 0.12 * subWorth(it));
const setCount = its => { const n = {}; for (const it of its) n[it.set] = (n[it.set] || 0) + 1; return n; };
// what the sets and extra stats of a hero's items add up to. on[set] = pieces worn
function gearFx(its) {
  const g = { atk: 0, hp: 0, spd: 0, crit: 0, cdmg: 0, ki: 0, on: setCount(its) }; for (const it of its) for (const k in it.sub || {}) g[k] += it.sub[k];
  if (g.on.gale > 1) g.spd += 8; if (g.on.claw > 1) g.crit += 12; if (g.on.claw > 2) g.cdmg += 40; if (g.on.peak > 1) g.hp += 12; return g;
}
function rollSubs(it) { it.set = rnd(Object.keys(SETS)); it.sub = {}; const ks = Object.keys(SUBS); for (let i = 0; i < it.rarity; i++) { const k = ks.splice(Math.floor(Math.random() * ks.length), 1)[0]; it.sub[k] = Math.max(1, Math.round(SUBS[k][0] * (0.6 + 0.4 * Math.random()))); } return it; }
// the best three items for a hero out of what is free: strong pieces first, then the ones that make a set
function bestGear(id, free = i => { const o = ownerOf(i.id); return !o || o === id || !S.team.includes(o); }) {
  const pick = Object.keys(SLOTS).map(sl => { const l = S.inv.filter(i => i.slot === sl && free(i)).sort((a, b) => itemPower(b) - itemPower(a)), seen = {}; return l.filter(i => (seen[i.set] = (seen[i.set] || 0) + 1) < 2); });
  let best = [], top = -1; for (const a of pick[0].length ? pick[0] : [null]) for (const b of pick[1].length ? pick[1] : [null]) for (const c of pick[2].length ? pick[2] : [null]) {
    const its = [a, b, c].filter(Boolean), n = Math.max(0, ...Object.values(setCount(its))), v = its.reduce((s, i) => s + itemPower(i), 0) * (n > 2 ? 1.3 : n > 1 ? 1.15 : 1); if (v > top) { top = v; best = its; } }
  return Object.fromEntries(best.map(i => [i.slot, i.id]));
}
function wearGear(id, eq) { for (const sl in eq) { const o = ownerOf(eq[sl]); if (o && o !== id) delete S.heroes[o].eq[sl]; } S.heroes[id].eq = eq; }
function makeItem(slot, rarity, lvl) {
  const m = RARITY[rarity].mul, l = 1 + 0.25 * (lvl - 1);
  const it = { id: ++S.itemSeq, slot, rarity, lvl, name: SLOTS[slot].names[rarity] };
  if (slot === "weapon") it.atk = Math.round(4 * m * l);
  if (slot === "armor") it.hp = Math.round(20 * m * l);
  if (slot === "charm") { it.ki = Math.round(8 * m); it.atk = Math.round(1.5 * m * l); it.hp = Math.round(6 * m * l); }
  return rollSubs(it);
}
function rollRarity(stage, bonus = 0) {
  const b = Math.min(0.25, stage * 0.015) + bonus, r = Math.random();
  return r < 0.02 + b * 0.3 ? 3 : r < 0.10 + b * 0.6 ? 2 : r < 0.35 + b ? 1 : 0;
}
const dropItem = (lvl, bonus, minR = 0) => { const it = makeItem(rnd(Object.keys(SLOTS)), Math.max(minR, rollRarity(lvl, bonus)), lvl); S.inv.push(it); return it; };
const itemStats = it => [it.atk ? `⚔️+${it.atk}` : "", it.hp ? `❤️+${it.hp}` : "", it.ki ? `⚡+${it.ki}% Ki` : ""].filter(Boolean).join(" ");
const subTxt = it => Object.entries(it.sub || {}).map(([k, v]) => `<span>+${v}${SUBS[k][1]}</span>`).join("");
// one drawn mark per set, so sets can be told apart without their colour
const SET_MARK = {
  gale: `<path fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" d="M3 9h10a3 3 0 1 0-3-3M3 14h14.5a3 3 0 1 1-3 3M3 19h6"/>`,
  ember: `<path d="M13 1c1 5 6 7 6 13a7 7 0 0 1-14 1c0-3 1-5 3-7 0 2 1 3 2 3 2-3 3-6 3-10z"/>`,
  claw: `<path d="M3 3c5 5 5 13 1 19 8-5 8-15-1-19zM10 1c5 6 5 15 1 22 8-6 8-17-1-22zM17 3c4 5 4 13 1 18 6-5 6-14-1-18z"/>`,
  hammer: `<path d="M3 3h14l4 4-4 4h-3v12h-5V11H3z"/>`,
  blood: `<path d="M12 1c4 7 7 10 7 14.5a7 7 0 0 1-14 0C5 11 8 8 12 1z"/>`,
  peak: `<path d="M0 21 8.5 4l4.5 8 3-4 8 13z"/>`,
};
const setMark = k => `<svg class="smark" viewBox="0 0 24 24" fill="currentColor" style="color:${SETS[k].col}" aria-hidden="true">${SET_MARK[k]}</svg>`;
const setTag = k => `<span class="set" style="--sc:${SETS[k].col}">${setMark(k)}${SETS[k].name}</span>`;
// the team hero who gains most from a free item, against what that hero wears in the slot now
function itemFor(it) {
  if (ownerOf(it.id)) return null;
  const worn = id => { const w = itemById(S.heroes[id].eq[it.slot]); return w ? itemPower(w) : 0; }, id = S.team.reduce((a, b) => worn(b) < worn(a) ? b : a);
  return itemPower(it) > worn(id) ? id : null;
}
const setLine = (k, n) => `<div class="sline" style="--sc:${SETS[k].col}"><b>${setMark(k)}${SETS[k].name} ${Math.min(n, 3)}/3</b><span class="${n > 1 ? "" : "off"}">${SETS[k].t2}</span><span class="${n > 2 ? "" : "off"}">${SETS[k].t3}</span></div>`;
function itemRow(it, buttons = "", up = false) {
  const o = ownerOf(it.id);
  return `<div class="item" style="--rc:${RARITY[it.rarity].color}"><div style="font-size:22px">${SLOTS[it.slot].icon}</div><div class="grow">
    <div class="nm">${up ? `<i class="iup" role="img" aria-label="Better than the worn item"></i>` : ""}${it.name} <span class="lv">Lv ${it.lvl} · ${RARITY[it.rarity].name}</span>${setTag(it.set)}</div><div class="st">${itemStats(it)}${o ? ` · on ${HEROES[o].name}` : ""}</div>${it.rarity ? `<div class="subs">${subTxt(it)}</div>` : ""}</div>${buttons}</div>`;
}
const salvageValue = it => ({ scrap: worth("scrap", 0.03 * RARITY[it.rarity].mul, 30), ...(it.rarity ? { crystal: [0, 1, 3, 8][it.rarity] } : {}) });

// ---- günlük görevler ----
function dailyCheck() {
  if (dayTurned(S.daily.date)) S.daily = { date: dayKey(), prog: {}, claimed: {}, chest: false };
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

const bossReady = () => { wbossCheck(); return WB_TIERS.filter((t, i) => (S.wboss.prog || 0) >= t.prog && !S.wboss.claimed[i]).length; };

// a hero can get stronger right now: stars for anybody, level and gear for the team (the bench rises for free)
function canGrow(id) {
  const h = S.heroes[id]; if (!h) return false;
  if (h.stars < 5 && h.shards >= STAR_SHARDS[h.stars - 1] && canPay(starCost(h.stars))) return true;
  return S.team.includes(id) && (h.lv < heroCap() && canPay(heroLvCost(id)) || !!gearBetter(id));
}

// ---- hikâye oynatıcı ----
let ST = null;
function playStory(key, then) {
  const sc = STORY[key]; if (!sc) { if (then) then(); return; }
  S.story[key] = true; save();
  ST = { sc, i: 0, then, typing: null, full: "" };
  $("stTitle").textContent = sc.title; $("story").style.setProperty("--bg", `url(../art/bg-${(SCENES.find(s => s[0] === key) || SCENES[0])[1]}.jpg)`); $("stPic").hidden = true; $("story").hidden = false; SND.music("story"); showLine();
}
function showLine() { $("stHint").textContent = pcWords("Tap to continue ▸");
  const [who, line] = ST.sc.lines[ST.i], text = ICON.words ? ICON.words(line) : line;
  // the speaker stands over the scene; while the narrator talks, the last one steps back into the dark
  const pic = who && `art/${who}${HEROES[who] ? "-big" : ""}.webp`;
  if (pic && $("stPic").getAttribute("src") !== pic) { $("stPic").src = pic; $("stPic").style.animation = "none"; $("stPic").offsetWidth; $("stPic").style.animation = ""; }
  if (pic) $("stPic").hidden = false; $("story").classList.toggle("villain", !!who && !HEROES[who] && who !== "takeru");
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
function endStory() { if (!ST) return; clearInterval(ST.typing); const t = ST.then; ST = null; $("story").hidden = true; if (t) t(); if (!ST && !B) SND.music("base"); }
$("story").addEventListener("click", e => { if (e.target.id === "stSkip") endStory(); else storyNext(); });
const heroLvCost = id => costAt({ scrap: 24, food: 15 }, S.heroes[id].lv, POW.hero);
// shared level: every hero is at least as high as the fourth highest one, so another team can be tried without paying for it again. Levels only go up.
// Call it after a hero joins or gains a level; returns the heroes that rose
const sharedLv = () => Object.values(S.heroes).map(h => h.lv).sort((a, b) => b - a)[TEAM_MAX - 1] || 1;
function shareLv() { const lv = sharedLv(), up = Object.keys(S.heroes).filter(id => S.heroes[id].lv < lv); for (const id of up) S.heroes[id].lv = lv; return up; }
const roseTxt = up => `${up.length > 2 ? `${up.length} heroes` : up.map(id => HEROES[id].name).join(" and ")} rose to Lv ${sharedLv()} for free`;
let shareNews = "";   // told once, when the game opens
const available = id => S.heroes[id] && !S.gathers[id];
const battleTeam = () => S.team.filter(available);
const unitPower = (hp, atk) => hp * 0.2 + atk * 2;
const armyPower = (t, tech = 1, lv = false) => Object.keys(TROOPS).reduce((s, k) => s + (t[k] || 0) * TROOPS[k].dmg * 3 * tech * (lv ? tMul(k) : 1), 0);
const teamPower = (ids = battleTeam()) => Math.round(ids.reduce((s, id) => { const st = heroStats(id); return s + unitPower(st.hp, st.atk); }, 0) + armyPower(S.troops, 1 + 0.08 * techLv("blades"), true));

// ---- arena ----
// the four who attack, or who defend while the player is away; free places go to the strongest heroes left
function arenaTeam(def) {
  const P = S.pvp || {}, list = def && Array.isArray(P.def) ? P.def : P.team, own = id => typeof id === "string" && Object.hasOwn(HEROES, id) && S.heroes[id], p = id => { const h = heroStats(id); return unitPower(h.hp, h.atk); };
  const t = [...new Set(Array.isArray(list) ? list : S.team)].filter(own);
  return [...t, ...Object.keys(S.heroes).filter(id => own(id) && !t.includes(id)).sort((a, b) => p(b) - p(a))].slice(0, PVP.team);
}
const arenaPower = ids => Math.round(ids.reduce((s, id) => { const h = heroStats(id); return s + unitPower(h.hp, h.atk); }, 0));
function arenaCheck() {
  if (dayTurned(S.arena.date)) { S.arena.date = dayKey(); S.arena.tickets = 5; }
  if (!S.arena.rivals.length) genRivals();
}
// a rival team has a share (k) of your own full team's HP and attack, so gear, research, troops and Ki gain count on both sides
const ARENA_K = [0.7, 0.85, 1], rivalK = (rv, i) => rv.k || ARENA_K[i], rivalLevel = (rv, i) => clanLevel(teamPower(S.team) * rivalK(rv, i));
function rivalStats(rv, i) {
  const sum = (ids, f, k) => ids.reduce((s, id) => s + f(id)[k], 0), base = id => baseStats(id, rv.lv, rv.stars), tb = troopBonus(S.troops, true), k = rivalK(rv, i);
  const hm = k * sum(S.team, heroStats, "hp") * (1 + tb.hp) / sum(rv.heroes, base, "hp"), am = k * sum(S.team, heroStats, "atk") * (1 + tb.atk) / sum(rv.heroes, base, "atk");
  const ki = Math.round(((1 + sum(S.team, heroStats, "ki") / S.team.length / 100) * (1 + tb.ki) - 1) * 100);
  return id => { const b = base(id); return { hp: Math.round(b.hp * hm), atk: Math.round(b.atk * am), ki, stars: rv.stars }; };
}
function genRivals() {
  const mine = battleTeam().length ? battleTeam() : Object.keys(S.heroes);
  const avgLv = Math.max(1, Math.round(mine.reduce((s, id) => s + S.heroes[id].lv, 0) / mine.length));
  const avgSt = Math.max(1, Math.round(mine.reduce((s, id) => s + (S.heroes[id].stars || 1), 0) / mine.length));
  const all = Object.keys(HEROES);
  S.arena.rivals = [-1, 0, 1].map((d, i) => {
    const heroes = [...all].sort(() => Math.random() - 0.5).slice(0, Math.max(2, mine.length)), lv = Math.max(1, avgLv + d + Math.round(Math.random() * 2 - 1)), stars = clamp(avgSt + (d > 0 && Math.random() < 0.4 ? 1 : 0), 1, 5);
    const tot = Math.max(5, Math.round(troopTotal() * (0.7 + 0.25 * i))), troops = { sword: 0, gun: 0, shield: 0 };
    for (let k = 0; k < tot; k++) troops[rnd(["sword", "sword", "gun", "shield"])]++;
    return { name: rivalName(), heroes, lv, stars, troops, k: ARENA_K[i], rating: Math.max(800, S.arena.rating + d * 60 + Math.round(Math.random() * 40 - 20)) };
  });
}

// ---- camp strength ----
// who the player should be at a camp: [camp, hero level, team HP, team attack, team power], read from simulated players (araclar/ekonomi-bot.js)
const EXPECT = [[1, 2, 335, 74, 232], [4, 2.3, 740, 95, 375], [5, 3.5, 1050, 137, 510], [6, 4.5, 1300, 175, 660], [7, 4.9, 1450, 190, 720], [8, 5.7, 1850, 250, 950], [10, 7.6, 2750, 375, 1360], [12, 9.5, 3900, 540, 1850], [16, 12.7, 7000, 880, 2880],
  [20, 15.2, 10500, 1290, 3900], [24, 17.8, 17300, 1830, 5300], [30, 20.3, 22400, 2480, 6470], [36, 22.5, 30900, 3330, 8000], [42, 24.5, 39500, 4250, 9450], [48, 27, 51000, 5450, 10900]];
const expect = (n, i) => { let k = 1; while (k < EXPECT.length - 1 && n > EXPECT[k][0]) k++; const a = EXPECT[k - 1], b = EXPECT[k]; return a[i] * Math.pow(b[i] / a[i], (n - a[0]) / (b[0] - a[0])); };
// enemy HP and attack of a whole camp, as multiples of that team's attack and HP (araclar/kamp-ayar.js)
const CAMP_HP = [0.9, 1.2, 2.3, 4, 6.3, 7.5, 7.9, 8.3, 8.8, 12.8, 9.6, 10, 10.6, 12.4, 18.3, 13.8, 14.4, 15.2, 15.8, 23.1, 17.9, 19.2, 20.7, 30.8, 22.8, 26.6, 27.5, 28.4, 29.1, 53.8, 30.1, 30.2, 30.4, 30.5, 30.8, 55.2, 31, 31.1, 31.2, 31.4, 31.5, 44.4, 31.8, 32, 32.1, 32.2, 32.4, 45.5],
  CAMP_ATK = [0.5, 0.32, 0.4, 0.29, 0.29, 0.42, 0.46, 0.34, 0.55, 0.32, 0.47, 0.48, 0.36, 0.34, 0.33, 0.4, 0.36, 0.34, 0.3, 0.26, 0.39, 0.43, 0.47, 0.2, 0.41, 0.71, 0.35, 0.5, 0.68, 1.44, 0.34, 0.73, 0.55, 0.75, 0.38, 0.92, 0.62, 0.52, 0.75, 0.85, 0.88, 1.1, 0.6, 0.69, 0.4, 0.55, 0.58, 0.56];
// one number for everything (heroes, stars, gear, troops, research): Clan Level n = the team power expected at Camp n. Heroes out gathering still count
const clanLevel = (p = teamPower(S.team)) => { let l = 1; while (expect(l + 1, 4) <= p) l++; return l; };
// what to upgrade to reach the Clan Level of Camp n: upgrades are tried on a copy of the save, free ones first, until the level is reached
function campTips(n) {
  n = needLevel(n); if (clanLevel() >= n) return [];
  const real = S, need = expect(n, 4), L = Math.ceil(expect(n, 1)), tips = [], lack = () => teamPower(S.team) < need;
  const tip = (icon, text, go) => { const t = { icon, text, go }; tips.push(t); return t; }, names = ids => ids.length >= S.team.length && ids.length > 2 ? "your whole team" : ids.slice(0, 3).map(i => HEROES[i].name).join(", ") + (ids.length > 3 ? ` and ${ids.length - 3} more` : "");
  try {
    S = JSON.parse(JSON.stringify(S));
    const rest = Object.keys(S.heroes).filter(i => !S.team.includes(i)).sort((a, b) => S.heroes[b].lv - S.heroes[a].lv);
    while (rest.length && S.team.length < TEAM_MAX) { const id = rest.shift(); S.team.push(id); tip("🥷", `Add ${HEROES[id].name} to your team`, "hsheet:" + id); }
    const geared = [], pw = id => { const h = heroStats(id); return unitPower(h.hp, h.atk); };
    for (const id of S.team) { const was = S.heroes[id].eq, p = pw(id); S.heroes[id].eq = bestGear(id); if (pw(id) > p * 1.02) geared.push(id); else S.heroes[id].eq = was; }
    if (geared.length) tip("🎒", `Equip better gear on ${names(geared)}`, "hsheet:" + geared[0]);
    const bare = S.team.filter(i => !S.art.on[i] && artFree(i)), worn = []; for (const i of bare) { const k = artFree(i); if (k) { wearArt(i, k); worn.push(i); } }
    if (worn.length) tip("📿", `Give an artifact to ${names(worn)}`, "artsheet:" + worn[0]);
    const star = S.team.filter(i => S.heroes[i].stars < 5 && S.heroes[i].shards >= STAR_SHARDS[S.heroes[i].stars - 1]);
    if (star.length && lack()) { for (const i of star) S.heroes[i].stars++; tip("⭐", `Star up ${names(star)}`, "hsheet:" + star[0]); }
    const room = troopCap() - troopTotal() - (S.train ? S.train.n : 0), hurt = healable();
    if (room >= troopCap() * 0.1 && lack()) { for (let i = 0; i < room; i++) S.troops[["sword", "gun", "shield"][i % 3]]++; tip("⛺", hurt ? `Heal ${hurt} wounded troop${hurt > 1 ? "s" : ""}${room > hurt ? ` and train ${room - hurt}` : ""}` : `Train ${room} troops`, "tab:army"); }
    // hero levels up to `top`; the Dojo has to grow first when it caps them
    let dojo, lvl; const raised = new Set();
    const levels = top => { while (lack()) {
      const id = [...S.team].sort((a, b) => S.heroes[a].lv - S.heroes[b].lv)[0]; if (S.heroes[id].lv >= top) return;
      if (S.heroes[id].lv >= heroCap()) { if (S.b.dojo >= 20) return; S.b.dojo++; dojo = dojo || tip("⛩", "", "bsheet:" + (S.b.dojo > S.b.hq ? "hq" : "dojo")); dojo.text = `${S.b.dojo > S.b.hq ? `Upgrade the Command Center, then the Dojo, to Lv ${S.b.dojo}` : `Upgrade the Dojo to Lv ${S.b.dojo}`} (hero level cap ${heroCap()})`; }
      lvl = lvl || tip("⬆", "", "hsheet:" + id); S.heroes[id].lv++; raised.add(id); lvl.text = `Raise ${names([...raised])} to Lv ${S.heroes[id].lv}`;
    } };
    levels(L);
    for (const ty in TROOPS) if (S.tlv[ty] < S.b.barracks && lack()) { S.tlv[ty] = S.b.barracks; tip("⚔️", `Raise ${TROOPS[ty].name} to Lv ${S.b.barracks}`, "tab:army"); }
    for (const k of ["discipline", "body", "blades"]) { const from = techLv(k); while (techLv(k) < Math.min(techMax(), from + 2) && lack()) S.research[k] = techLv(k) + 1; if (techLv(k) > from) tip("🔬", `Research ${TECH[k].req && real.research[TECH[k].req[0]] < 1 ? TECH[TECH[k].req[0]].name + ", then " : ""}${TECH[k].name} to Lv ${techLv(k)}`, "lab"); }
    levels(L + 3);
    if (lack()) tip("🎁", "Win better gear and hero shards: Dungeons, Tower, Expedition", "tab:map");
  } finally { S = real; }
  return tips;
}
const tipsHtml = n => { const t = campTips(n); return t.length ? `<div class="tips"><b>${t.length > 4 ? "First steps to" : "To reach"} Clan Level ${needLevel(n)}</b>${t.slice(0, 4).map(x => `<button data-act="go" data-arg="${x.go}"><span>${x.icon}</span><span class="grow">${x.text}</span><i>Go</i></button>`).join("")}</div>` : ""; };
function stageEnemies(num) {
  const n = campOf(num);
  const r = mulberry(n * 977);
  const pool = n < 3 ? ["raider", "dog"] : n < 6 ? ["raider", "dog", "robot"] : n <= 12 ? ["raider", "dog", "robot", "sniper"] : n <= 24 ? ["toxic", "shade", "dog", "sniper", "toxic", "shade"] : n <= 36 ? ["frost", "frost", "shade", "sniper", "dog"] : ["ash", "ash", "robot", "shade", "frost"];
  const pick = () => pool[Math.floor(r() * pool.length)];
  const top = { 30: "oni", 36: "mirror", 42: "titan", 48: "emperor" }[n];
  const list = top ? [top, ...Array.from({ length: 4 }, pick)] : n > 24 ? Array.from({ length: 6 }, pick) : n === 24 ? ["violet", "shade", "shade", "toxic", "toxic"] : n % 5 === 0 ? [n > 12 ? "warlord" : "boss", ...Array.from({ length: n < 10 ? 2 : n < 15 ? 3 : 4 }, pick)]
                           : Array.from({ length: n === 1 ? 2 : n < 5 ? 3 : n < 8 ? 4 : n < 12 ? 5 : 6 }, pick);
  const sum = k => list.reduce((t, e) => t + ENEMIES[e][k], 0), hm = expect(needLevel(num), 3) * CAMP_HP[n - 1] / sum("hp"), am = expect(needLevel(num), 2) * CAMP_ATK[n - 1] / sum("atk");
  return list.map(k => ({ kind: k, name: k === "boss" && n === 10 ? "Scarlet Fang" : ENEMIES[k].name, art: k === "boss" && n === 10 ? "fang" : k === "titan" ? "colossus" : k, hp: Math.round(ENEMIES[k].hp * hm), atk: Math.round(ENEMIES[k].atk * am) }));
}
// a first win is worth an hour of production (two for a boss), a replay five minutes
function stageReward(n, replay) {
  if (n > STAGE_COUNT) { if (!replay) return { scrap: worth("scrap", 2, 0), food: worth("food", 2, 0), crystal: isBossCamp(n) ? 200 : 80 }; n = STAGE_COUNT; }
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
let wiped = false;   // the account was deleted: the timer and the closing page must not write the clan back
function save() { if (store && !wiped) store.setItem(SAVE_KEY, JSON.stringify(S)); }
const BAK_KEY = SAVE_KEY + ".bak";
function readSave(raw) { try { const s = JSON.parse(raw); return s && s.res && s.heroes && s.heroes.miku && s.stage > 0 && Array.isArray(s.team) ? s : null; } catch { return null; } }
// save code: the whole save as text, to keep or to move to another phone. Codes come from outside, so any text that could be markup is refused
const saveCode = () => btoa(Array.from(new TextEncoder().encode(JSON.stringify(S)), b => String.fromCharCode(b)).join(""));
// text that could run as part of the page never belongs in a save
function cleanSave(raw) {
  const s = readSave(raw); let ok = !!s; if (ok) JSON.parse(raw, (k, v) => { if (/[<>"&]/.test(k) || typeof v === "string" && /[<>"&]/.test(v)) ok = false; return v; });
  return ok && Object.keys(s.heroes).every(id => Object.hasOwn(HEROES, id)) ? s : null;
}
function readCode(code) {
  try {
    const raw = new TextDecoder().decode(Uint8Array.from(atob(code.replace(/\s/g, "")), c => c.charCodeAt(0))), s = cleanSave(raw);
    return s && !s.test && s.team.every(id => s.heroes[id]) && RES_OK(s) ? raw : null;
  } catch { return null; }
}
const RES_OK = s => Object.keys(RES).every(r => Number.isFinite(s.res[r]) && s.res[r] >= 0);
function load() {
  // the last good save is kept as a backup; a broken one is put aside and the backup opens instead
  const raw = store && store.getItem(SAVE_KEY), s = readSave(raw), bak = raw && !s && readSave(store.getItem(BAK_KEY));
  if (s) { S = Object.assign(newState(), { four: false }, s); }
  else if (raw) { store.setItem(SAVE_KEY + ".broken", raw); S = Object.assign(newState(), bak ? { four: false } : {}, bak || {}); setTimeout(() => toast(bak ? "Your save was damaged. The backup was restored" : "Your save was damaged and could not be opened"), 800); }
  for (const id in S.heroes) { const h = S.heroes[id]; h.eq = h.eq || {}; h.stars = h.stars || 1; h.shards = h.shards || 0; }
  for (const it of S.inv) { it.name = SLOTS[it.slot].names[it.rarity]; if (!SETS[it.set]) rollSubs(it); }   // items from before sets existed get one
  if (typeof S.troops === "number") S.troops = { sword: S.troops };
  S.troops = Object.assign({ sword: 0, gun: 0, shield: 0 }, S.troops);
  { const ns = newState(); for (const k of ["tlv", "wounded", "form"]) S[k] = Object.assign(ns[k], S[k]); }
  if (!S.team.includes("miku")) S.team = ["miku", ...S.team].slice(0, TEAM_MAX);
  // saves from when teams had 3 places: fill the new ones with the strongest heroes left
  if (!S.six) { S.six = true; S.arena = Object.assign(newState().arena, S.arena, { rivals: [] }); for (const id of Object.keys(S.heroes).sort((a, b) => S.heroes[b].lv - S.heroes[a].lv)) if (S.team.length < TEAM_MAX && !S.team.includes(id)) S.team.push(id); }
  S.summon = Object.assign({ pity: 0, free: "", total: 0, ap: ART_PITY - 1 }, S.summon); S.art = cleanArt(S.art); const ns = newState();
  for (const k of ["stats", "ach", "login", "wboss"]) S[k] = Object.assign(ns[k], S[k]); wbossCheck(); S.opts = Object.assign({ sfx: true, music: true, scenes: true }, S.opts); if (S.region === undefined) S.region = S.stage > 12 ? 1 : 0; S.b.lab = S.b.lab || 1; S.research = S.research || {}; S.en = S.en || { v: EN_MAX, t: gameNow() }; S.stars = S.stars || {}; S.starChest = S.starChest || {}; S.tower = S.tower || { week: "", floor: 0, best: 0 }; S.exp = S.exp || newState().exp;
  S.arena = Object.assign(newState().arena, S.arena);
  // teams went from six to four: Miku and her three strongest stay, the others keep everything they have
  if (!S.four) { S.four = true; if (S.team.length > TEAM_MAX) { const p = id => { const h = heroStats(id); return unitPower(h.hp, h.atk); }; S.team = ["miku", ...S.team.filter(i => i !== "miku").sort((a, b) => p(b) - p(a)).slice(0, TEAM_MAX - 1)]; S.arena.rivals = []; setTimeout(() => toast("Teams now have 4 heroes. Pick yours before a fight"), 900); } }
  // camps won before a scene existed: the scene waits in the Story list; a save that had finished Camp 24 opens on the new region
  for (const [k, , n] of SCENES) if (n && n < S.stage) S.story[k] = true;
  if (S.stage > 24 && S.region === 1 && !S.stars[25]) S.region = 2;
  { const up = shareLv(); if (up.length) shareNews = roseTxt(up); }
  dailyCheck();
  fillNodes();
  if (s && !s.test) store.setItem(BAK_KEY, raw);   // only a save that opened without trouble becomes the backup
}

// ---- test mode: a maxed save on this device only. The real save waits under REAL_KEY until the player leaves ----
const REAL_KEY = SAVE_KEY + ".real", inTest = () => !!(store && store.getItem(REAL_KEY));
const CODE_HASH = 1862980287, codeOk = w => [...w.trim().toLowerCase()].reduce((h, c) => Math.imul(h, 31) + c.charCodeAt(0) | 0, 7) === CODE_HASH;
function maxState() {
  const s = newState(), today = dayKey(), each = (o, v) => Object.fromEntries(Object.keys(o).map(k => [k, v]));
  Object.assign(s, { test: true, seenIntro: true, res: { scrap: 9e8, food: 9e8, crystal: 99999 }, b: each(s.b, 20), boost: { 5: 99, 30: 99, 120: 99 }, stage: STAGE_COUNT + 1, region: 3,
    research: each(TECH, 10), tlv: each(s.tlv, 20), troops: { sword: 105, gun: 100, shield: 100 }, en: { v: 999, t: gameNow() }, story: Object.fromEntries(SCENES.map(x => [x[0], true])), inv: [], itemSeq: 0, team: Object.keys(HEROES).slice(0, TEAM_MAX),
    stats: { wins: 500, ults: 500 }, summon: { pity: 0, free: "", total: 30 }, exp: { date: today, runs: 99, best: 0, run: null } });
  for (let n = 1; n <= STAGE_COUNT; n++) s.stars[n] = 3;
  s.b.dojo = 65; Object.assign(s.arena, { date: today, tickets: 99, rating: 1600, wins: 10 }); Object.assign(s.wboss, { week: weekKey(), date: today, tries: 99 }); Object.assign(s.daily, { date: today, dng: -96 });
  for (const id in HEROES) { const eq = {}; for (const sl in SLOTS) { const real = S; S = s; const it = makeItem(sl, 3, STAGE_COUNT); it.set = Object.keys(SETS)[Object.keys(HEROES).indexOf(id) % 6]; S = real; s.inv.push(it); eq[sl] = it.id; } s.heroes[id] = { lv: 100, eq, stars: 5, shards: 0 }; }
  for (const k in ARTS) { s.art.lv[k] = ART_MAX; s.art.n[k] = 0; if (ARTS[k].of) s.art.on[k] = k; }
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
  if (!timeKnown()) return; const now = gameNow(), ahead = S.lastTick - now;
  // a save made under a phone clock that ran ahead: its timers move back by the same amount
  if (ahead > 6e4) { for (const t of [S.build, S.train, S.rq, ...Object.values(S.gathers)]) if (t) { t.start -= ahead; t.end -= ahead; } S.en.t -= ahead; S.lastTick = now; }
  const dt = Math.min(Math.max(0, (now - S.lastTick) / 1000), MAX_OFFLINE);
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
  const now = gameNow(); return { frac: Math.min(1, (now - t.start) / (t.end - t.start)), left: (t.end - now) / 1000 };
}
const clock = sec => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, "0")}`;
function live() {
  const chips = [...Object.keys(RES).map(r => `${RES[r].icon} ${fmt(S.res[r])}<small${netRate(r) < 0 ? ' style="color:var(--red)"' : ""}>${netRate(r) < 0 ? "" : "+"}${rateTxt(r)}</small>`),
    `⚡ ${energy()}/${EN_MAX}<small>${S.en.v >= EN_MAX ? "Stamina" : "+1 " + clock(enNext())}</small>`, `💪 ${clanLevel()}<small>Clan Level</small>`];
  // rebuild the bar only when its text changes, so the icon images are not recreated 4 times a second
  const top = chips.map(c => `<div class="chip">${c}</div>`).join(""); if (top !== live.top) { live.top = top; setHTML($("top"), top); }
  const qr = questReady() + achReady() + bossReady() + (loginReady() ? 1 : 0); $("qbadge").textContent = qr ? qr : "";
  if (performance.now() - (live.grow || -1e4) > 2000) {   // trying on all the gear is too much work for four times a second
    live.grow = performance.now(); const up = Object.keys(S.heroes).filter(canGrow); $("hdot").hidden = !up.length;
    document.querySelectorAll("[data-grow]").forEach(e => { e.hidden = !up.includes(e.dataset.grow); });
    if ($("battle").hidden) drawNext();
  }
  document.querySelectorAll("[data-fin]").forEach(b => {   // the crystal price falls with the time left
    const p = progress(b.dataset.fin), n = p && finishCost(p.left); if (!n || b.dataset.n === String(n)) return;
    b.dataset.n = n; b.dataset.need = JSON.stringify({ crystal: n }); b.querySelector("b").textContent = fmt(n); b.querySelector(".pr").dataset.v = n;
  });
  document.querySelectorAll(".pr").forEach(e => e.classList.toggle("no", S.res[e.dataset.r] < +e.dataset.v));
  document.querySelectorAll("[data-need]").forEach(b => { b.disabled = b.dataset.block === "1" || !canPay(JSON.parse(b.dataset.need)); });
  document.querySelectorAll("[data-prog]").forEach(el => {
    const p = progress(el.dataset.prog); if (!p) return;
    el.querySelector(".fill").style.width = (p.frac * 100) + "%";
    const t = el.parentElement.querySelector(".ptxt"); if (t) t.textContent = `${el.dataset.label || ""} ${dur(p.left)} left`;
  });
}

