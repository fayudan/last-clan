// =====================================================================
//  SAVAŞ — gerçek zamanlı. Karakterler koşar, vurur, Ki toplar, yetenek atar.
//  Ki dolunca kahramanın kartına dokunarak ultiyi sen atarsın (veya "Oto ulti").
// =====================================================================
let B = null;
let BS = 1.35;   // savaşta karakter büyüklüğü
const usc = u => (ART.SCALE[u.kind] || 1) * BS;
const bc = $("bc"), BFONT = "'Zen Kaku Gothic New', Mulish, sans-serif", DFONT = "'Shippori Mincho B1', Baskervville, serif";
function sizeBattle() {
  const w = innerWidth, h = innerHeight, dpr = Math.min(window.devicePixelRatio || 1, isPC() ? Math.max(1, 2560 / w) : 9);   // a PC canvas stays near 2560 px wide, more only costs frames
  bc.width = w * dpr; bc.height = h * dpr; bc.style.width = w + "px"; bc.style.height = h + "px";
  if (!B) return;
  // on a PC the whole field is drawn larger, so fighters fill the bigger screen. B.zoom: screen pixels per field unit
  const z = isPC() ? Math.max(1, h / 640) : 1, old = B.W && { W: B.W, top: B.gTop, span: B.gBot - B.gTop };
  B.zoom = z; B.W = w / z; B.H = h / z; B.dpr = dpr * z; B.gTop = B.H * (isPC() ? 0.38 : 0.42); B.gBot = B.H - 150 / z;
  BS = isPC() ? 1.62 : 1.35 * Math.min(1.14, Math.max(1, h / 720));   // fighters: larger on a PC, a little larger on tall phones; a short phone has no room
  // the window changed size during a fight: everyone keeps their place on the field
  if (old) for (const u of B.units) { const fy = y => B.gTop + (y - old.top) * (B.gBot - B.gTop) / old.span; u.x *= B.W / old.W; u.hx *= B.W / old.W; u.y = fy(u.y); u.hy = fy(u.hy); if (u.lunge) { u.lunge.tx *= B.W / old.W; u.lunge.ty = fy(u.lunge.ty); } }
}
// the turn order icons hang below the top buttons, which move down on phones with a notch
function placeOrder() { if (B) B.orderY = Math.max(88, $("btop").getBoundingClientRect().bottom / B.zoom + 44); }
addEventListener("resize", () => { sizeBattle(); placeOrder(); if (S.tab === "base" && $("villageWrap")) villageInit(); });

// Asker sınıfları: Kılıççı > Nişancı > Muhafız > Kılıççı (karşı sınıfa +%50 hasar)
const CLASS = { troop: "sword", troopGun: "gun", troopShield: "shield", raider: "sword", dog: "sword", boss: "sword", robot: "shield", sniper: "gun",
  toxic: "shield", shade: "gun", warlord: "sword", violet: "sword", colossus: "shield",
  frost: "sword", ash: "shield", oni: "sword", mirror: "sword", titan: "shield", emperor: "sword" };
const BEATS = { sword: "gun", gun: "shield", shield: "sword" };
// elements: fire > ice > wind > fire, light and shadow beat each other, steel is neutral. Strong +30%, weak -20%
const ELEM = { fire: { name: "Fire", col: "#ff8a4a" }, ice: { name: "Ice", col: "#7ad8ff" }, wind: { name: "Wind", col: "#8dffa8" }, light: { name: "Light", col: "#ffe27a" }, shadow: { name: "Shadow", col: "#c09aff" }, steel: { name: "Steel", col: "#c4ccd8" } };
const ELEM_OF = { miku: "shadow", kagari: "fire", iwao: "steel", hotaru: "light", shiden: "shadow", renji: "wind", yuki: "ice", goro: "steel",
  raider: "fire", dog: "wind", robot: "steel", sniper: "ice", boss: "fire", toxic: "wind", shade: "shadow", warlord: "shadow", violet: "shadow", colossus: "steel",
  frost: "ice", ash: "fire", oni: "ice", mirror: "shadow", titan: "steel", emperor: "fire", orochi: "fire" };
const ELEM_BEATS = { fire: ["ice"], ice: ["wind"], wind: ["fire"], light: ["shadow"], shadow: ["light"], steel: [] };
const elemMul = (a, b) => { const x = ELEM_OF[a], y = ELEM_OF[b]; return !x || !y ? 1 : ELEM_BEATS[x].includes(y) ? 1.3 : ELEM_BEATS[y].includes(x) ? 0.8 : 1; };
const elTag = k => ELEM_OF[k] ? `<span class="el" style="--c:${ELEM[ELEM_OF[k]].col}">${ELEM[ELEM_OF[k]].name}</span>` : "";
const weakTo = k => Object.keys(ELEM_BEATS).filter(e => ELEM_BEATS[e].includes(ELEM_OF[k])).map(e => ELEM[e].name).join("/");
const isTroop = u => u.kind.startsWith("troop");
// speed decides who acts next: 100 = once per round, faster units get extra turns over a fight
const SPD = { miku: 115, kagari: 104, iwao: 86, hotaru: 98, shiden: 124, renji: 120, yuki: 108, goro: 90,
  raider: 102, dog: 122, robot: 82, sniper: 94, boss: 100, toxic: 92, shade: 112, warlord: 100, violet: 110, colossus: 100,
  frost: 104, ash: 92, oni: 98, mirror: 115, titan: 84, emperor: 104, orochi: 130 };
// enemy toughness: every hit chips 1 (2 with a weak element); at 0 the enemy is Broken: skips its next turn and takes +50% damage
// (simulated: with these values camp win rates stay close to the old engine)
const TOUGH = u => u.kind === "colossus" || u.kind === "orochi" ? 16 : u.kind === "titan" ? 12 : u.boss ? 8 : u.isHero ? 5 : 4;

function makeUnit(kind, side, hp, atk, x, y, extra = {}) {
  return Object.assign({ kind, side, hp, maxHp: hp, atk, x, y, ...COMBAT[kind], range: COMBAT[kind].range * BS, cd: Math.random() * 0.6, anim: -1, facing: side === "p" ? 1 : -1, energy: 0, spd: SPD[kind] || 100, av: 0,
    skillCd: 2 + Math.random() * 2, burn: 0, burnDps: 0, burnAcc: 0, stun: 0, flash: 0, deadT: 0, t: Math.random() * 5, retarget: 0, target: null, walk: false }, extra);
}
const pSide = () => B.units.filter(u => u.side === "p" && u.hp > 0);
const eSide = () => B.units.filter(u => u.side === "e" && u.hp > 0);
const foes = u => B.units.filter(x => x.side !== u.side && x.hp > 0);
const allies = u => B.units.filter(x => x.side === u.side && x.hp > 0);
const allyHeroes = u => allies(u).filter(x => x.isHero);
const findHero = (id, side) => B.units.find(x => x.kind === id && x.isHero && x.hp > 0 && (!side || x.side === side));

// ---- 3x3 grid per side. cell = col * 3 + row, col 0 = back, col 2 = front ----
const FRONT_FIRST = [7, 6, 8, 3, 5, 4, 1, 0, 2], BACK_FIRST = [1, 0, 2, 4, 3, 5, 7, 6, 8];
const WIDE = ["boss", "warlord", "violet", "oni", "mirror", "titan", "emperor", "orochi"];
const isRanged = k => COMBAT[k].range > 60;
const colOf = cell => Math.floor(cell / 3);
function cellXY(side, cell) {
  const half = B.W / 2, x = half * (0.18 + colOf(cell) * 0.275), y = B.gTop + 40 + (cell % 3) * (B.gBot - B.gTop - 40) / 2.2, slant = isPC() ? 30 * (1 - cell % 3) : 0;   // a PC has room to stand on a slant, so nobody hides the one behind
  return [side === "p" ? x + slant : B.W - x - slant, y];
}
// how far apart two fighters stand, measured on a 390x844 phone: who gets hit must not depend on the screen, or a phone and the 1v1 server disagree
function apart(a, b) {
  const x = u => { const v = 35 + colOf(u.cell) * 53.6; return u.side === "p" ? v : 390 - v; };
  return Math.hypot(x(a) - x(b), (a.cell % 3 - b.cell % 3) * 125);
}
// melee kinds fill the front first, ranged the back; cells already in `used` are skipped
function autoCells(kinds, used = new Set()) {
  const back = kinds.some(k => WIDE.includes(k)) ? [0, 2, 1, 3, 5, 4, 6, 8, 7] : BACK_FIRST;   // nobody stands behind a big boss
  return kinds.map(k => { const c = (isRanged(k) ? back : FRONT_FIRST).find(i => !used.has(i)); used.add(c); return c; });
}
function teamCells(team) {
  const used = new Set(), out = {};
  for (const id of team) { const c = S.form.cell[id]; if (c >= 0 && c < 9 && !used.has(c)) { out[id] = c; used.add(c); } }
  const rest = team.filter(id => !(id in out));
  autoCells(rest, used).forEach((c, i) => out[rest[i]] = c);
  return out;
}
// troops back the heroes instead of fighting: Swordsman → attack, Guardian → HP, Gunner → Ki gain
function troopBonus(t, own) {
  const m = ty => (t[ty] || 0) * (own ? tMul(ty) * (hungry() ? 0.7 : 1) : 1);
  return { atk: 0.005 * m("sword"), hp: 0.008 * m("shield"), ki: 0.01 * m("gun") };
}
const pct = v => `+${Math.round(v * 100)}%`;
function unitAt(kind, side, hp, atk, cell, extra = {}) {
  let [x, y] = cellXY(side, cell);
  if (side === "e" && WIDE.includes(kind)) x = Math.min(B.W - (kind === "orochi" ? 80 : 64), Math.max(x, B.W / 2 - 16 + ART.ahead(extra.art || kind) * (ART.SCALE[kind] || 1) * BS));   // wide bosses keep to their own half
  return makeUnit(kind, side, hp, atk, x, y, Object.assign({ cell, hx: x, hy: y }, extra));
}
function addHeroes(side, list, statsOf, cells, bonus = { atk: 0, hp: 0, ki: 0 }) {
  const ids = new Set(list), sty = stylesOf(list);
  list.forEach(id => {
    const st = statsOf(id), bf = bondFx(id, ids);
    B.units.push(unitAt(id, side, Math.round(st.hp * (1 + bonus.hp) * (1 + bf.hp)), st.atk * (1 + bf.atk) * (1 + bonus.atk), cells[id],
      { isHero: true, kiMul: (1 + (st.ki || 0) / 100) * (1 + bonus.ki) * (1 + bf.kim) * (eventNow()?.k === "kistorm" ? 1.5 : 1), energy: Math.min(100, 10 * ((st.stars || 1) - 1) + bf.ki), healMul: 1 + bf.heal, spd: (SPD[id] || 100) + bf.spd }));
    if (st.art) { const u = B.units[B.units.length - 1]; [u.rel] = st.art; u.rv = artVal(...st.art); if (u.rel === "tabi") u.spd += u.rv; if (u.rel === "ward") u.ward = Math.round(u.maxHp * u.rv); }
    const u = B.units[B.units.length - 1], g = st.g, on = g ? g.on : {}; u.sty = sty; u.set = on; u.atk *= 1 + (sty.wall || 0) * 2 / 3; if (g) { u.spd += g.spd; u.crit = g.crit / 100; u.cdmg = CRIT + g.cdmg / 100; }
    u.burnUp = 1 + (sty.blaze || 0) + (on.ember > 1 ? 0.35 : 0); const w = (sty.wall || 0) + (on.peak > 2 ? 0.12 : 0); if (w) u.ward = (u.ward || 0) + Math.round(u.maxHp * w);
  });
}

const inArena = () => B.mode === "arena" || B.mode === "pvp" && !B.raid;   // B.raid: the clan boss, played on the server like an Arena fight
function initBattle(title, mode) {
  if (!$("battle").hidden) return false;
  B = { title, mode, units: [], projs: [], fx: [], parts: [], texts: [], timers: [], time: 0, shake: 0, speed: 1, auto: false, over: false, endT: 0,
        round: 0, maxRounds: mode === "boss" ? 8 : 20, phase: "p", order: [], cur: null, wait: 1,
        st: { p: { seal: 0, shield: 0, taunt: 0 }, e: { seal: 0, shield: 0, taunt: 0 } } };
  sizeBattle();
  B.sky = Array.from({ length: 14 }, (_, i) => ({ x: i / 14, w: 0.05 + Math.random() * 0.06, h: 0.08 + Math.random() * 0.18, cut: Math.random() }));
  B.debris = Array.from({ length: 18 }, () => ({ x: Math.random(), y: Math.random(), r: 2 + Math.random() * 5 }));
  B.amb = Array.from({ length: 26 }, () => ({ x: Math.random() * B.W, y: Math.random() * B.H, r: 1 + Math.random() * 2.2, vx: Math.random() * 10 - 5, vy: -(6 + Math.random() * 22), ph: Math.random() * 6 }));
  return true;
}
function openBattleUI() {
  B.speed = S.opts.speed || 1; $("bspeed").textContent = `x${B.speed}`; B.auto = !!S.opts.auto; $("bauto").classList.toggle("on", B.auto); $("bpause").hidden = true; $("battle").classList.toggle("net", B.mode === "pvp"); $("bturn").textContent = "";
  $("bheroes").innerHTML = B.units.filter(u => u.isHero && u.side === "p").map((u, i) => `<button class="hb" data-key="${i + 1}" data-tip="${HEROES[u.kind].skills.filter(k => k[1] !== "Passive").map(k => `${k[0]} · ${k[1]}|${k[2]}`).join("|")}" style="--c:${ELEM[ELEM_OF[u.kind]].col}" data-ult="${u.kind}"><img src="${ART.portrait(u.kind)}" alt=""><div class="nm">${HEROES[u.kind].name}<span></span></div>
    <div class="bar hp"><div class="fill"></div></div><div class="bar ki"><div class="fill"></div></div></button>`).join("");
  $("bheroes").classList.toggle("six", B.units.filter(u => u.isHero && u.side === "p").length > 3);
  SND.loadVoices(B.units.filter(u => u.isHero).map(u => u.kind));
  if (typeof INKSCENE !== "undefined" && S.opts.scenes !== false) INKSCENE.load(B.units.filter(u => u.isHero).map(u => u.kind));
  if (typeof FINALE !== "undefined") FINALE.load(B.units.filter(u => u.isHero && u.side === "p").map(u => u.kind));
  $("bresult").hidden = true; $("battle").hidden = false; placeOrder(); SND.music(inArena() ? "arena" : B.units.some(u => u.side === "e" && (u.boss || u.kind === "colossus")) ? "boss" : "battle"); SND.play("taiko");
  floatText(B.W / 2, B.H * 0.32, inArena() ? "Arena" : "Fight", "#ffd76a", isPC() ? 48 : 40);
  for (const u of B.units) faceImg(u.art || u.kind);   // the turn order needs them at once
  B.clock = 0; B.roundAt = 100;
  // first turns come at half a cycle; ties go to our side, then the front column
  for (const u of B.units) { u.av = 5000 / u.spd + (u.side === "e" ? 0.3 : 0) + (8 - u.cell) * 0.01; if (u.set && u.set.gale > 2) u.av *= 0.4; if (u.side === "e" || B.mode === "pvp" && !B.raid) u.tough = u.tMax = TOUGH(u); }
  newRound();
}

// the four team styles, the open ones first
const styleHtml = team => `<div class="fsty">${Object.keys(STYLES).map(k => [k, styleN(k, team)]).sort((a, b) => b[1] - a[1]).map(([k, n]) => `<div class="${n > 1 ? "on" : ""}"><div class="hd"><b>${STYLES[k].name}</b><span>${STYLES[k].ids.map(i => `<img class="${team.includes(i) ? "" : "no"}" src="${ART.portrait(i)}" alt="${HEROES[i].name}">`).join("")}</span></div><small>${styleTxt(k, Math.max(2, n))}</small></div>`).join("")}</div>`;
let fsel = null;   // hero picked in the formation grid
function formSheet(kind, arg) {
  fsel = null;
  openSheet(() => {
    const foes = kind === "stage" ? stageEnemies(arg) : kind === "arena" ? S.arena.rivals[arg].heroes.map(id => ({ kind: id, name: HEROES[id].name })) : kind === "dungeon" ? stageEnemies(DNG_CAMP[arg % 10])
      : kind === "tower" ? towerEnemies(arg) : kind === "exp" ? expEnemies(arg) : [{ kind: "colossus", name: "Iron Colossus" }];
    const team = battleTeam(), cells = teamCells(team), at = {}, tb = troopBonus(S.troops, true), fcost = kind === "stage" ? enCost(arg) : kind === "tower" ? towerCost(arg) : kind === "dungeon" ? 6 : 0;
    for (const id in cells) at[cells[id]] = id;
    let grid = "";
    for (let row = 0; row < 3; row++) for (let col = 0; col < 3; col++) {
      const i = col * 3 + row, id = at[i];
      grid += `<button class="${id && id === fsel ? "on" : fsel ? "free" : ""}" data-act="fcell" data-arg="${i}" aria-label="${id ? HEROES[id].name : "Empty square"}">${id ? `<img src="art/c-${id}.webp" alt="">` : ""}</button>`;
    }
    const bench = kind === "exp" && S.exp.run && S.exp.run.f ? [] : Object.keys(S.heroes).filter(id => !S.team.includes(id) && available(id));
    const ts = new Set(team), bonds = BONDS.filter(b => ts.has(b.a) && ts.has(b.b));
    return `<div class="stitle2">Formation</div>
      <div class="fgrid${kind === "arena" ? " arena" : kind === "stage" ? " " + regionOf(campOf(arg)).key : ""}"><div class="fside"><div class="fcols"><span>Back</span><span>Middle</span><span>Front</span></div><div class="fcells">${grid}</div></div>
        <div class="ffoes${foes.length > 3 ? " many" : ""}">${foes.map(e => `<img src="${ART.portrait(e.art || e.kind)}" alt="${e.name}">`).join("")}</div></div>
      <div class="desc" style="margin:8px 0 12px">${fsel ? `Tap a square to move ${HEROES[fsel].name}` : "Tap a hero, then a square. Melee heroes reach only the enemy front row"}</div>
      ${bench.length ? `<div class="fbench"><small>${team.length < TEAM_MAX ? "Tap to add" : fsel && fsel !== "miku" ? `Swap with ${HEROES[fsel].name}` : "On the bench"}</small>${bench.map(id => `<button class="${fsel && fsel !== "miku" || S.team.length < TEAM_MAX ? "go" : ""}" data-act="bench" data-arg="${id}" aria-label="${HEROES[id].name}">${avatar(id, 44)}</button>`).join("")}</div>` : ""}
      ${styleHtml(team)}
      <div class="fsup"><div>${TROOPS.sword.icon}<b>${pct(tb.atk)}</b><small>Attack</small></div><div>${TROOPS.shield.icon}<b>${pct(tb.hp)}</b><small>HP</small></div><div>${TROOPS.gun.icon}<b>${pct(tb.ki)}</b><small>Ki gain</small></div></div>
      ${hungry() ? `<div class="desc" style="color:#ff8a8a;margin-top:8px">Your army is hungry: support is 30% weaker</div>` : ""}
      ${bonds.length > 2 ? `<div class="fbonds">${bonds.map(b => `<div>${avatar(b.a, 28)}${avatar(b.b, 28)}<b>${b.link}</b></div>`).join("")}</div>` : bonds.map(b => `<div class="fbond">${avatar(b.a, 32)}${avatar(b.b, 32)}<div class="grow"><b>${b.link}</b><div class="desc">${b.text}</div></div></div>`).join("")}
      <div class="bfoot" style="margin-top:12px"><button class="b full" data-act="fight" data-arg="${kind}:${arg}" ${team.length && energy() >= fcost ? "" : "disabled"}>Fight${fcost ? ` · ⚡${fcost}` : ""}</button></div>`;
  });
}
function startBattle(n) {
  const team = battleTeam(); if (!team.length) return toast("No available heroes in the team");
  if (energy() < enCost(n)) return toast(`Not enough stamina (⚡${enCost(n)} needed)`);
  if (!initBattle(campName(n), "stage")) return;
  S.en.v -= enCost(n); B.stage = n; save();
  addHeroes("p", team, heroStats, teamCells(team), troopBonus(S.troops, true));
  const en = stageEnemies(n), cells = autoCells(en.map(e => e.kind));
  en.forEach((e, i) => B.units.push(unitAt(e.kind, "e", e.hp, e.atk, cells[i], { name: e.name, art: e.art, boss: WIDE.includes(e.kind) })));
  openBattleUI();
}
function startDungeon(a) {
  const d = Math.floor(a / 10), l = a % 10, team = battleTeam();
  if (!dngOpen(d) || S.stage <= DNG_CAMP[l] || dngRuns() <= 0 || !team.length) return toast("This dungeon is closed");
  if (energy() < 6) return toast("Not enough stamina (⚡6 needed)");
  if (!initBattle(`${DUNGEONS[d].name} · Lv ${l + 1}`, "dungeon")) return;
  S.en.v -= 6; B.dng = a; save();
  addHeroes("p", team, heroStats, teamCells(team), troopBonus(S.troops, true));
  const en = stageEnemies(DNG_CAMP[l]), cells = autoCells(en.map(e => e.kind));
  en.forEach((e, i) => B.units.push(unitAt(e.kind, "e", e.hp, e.atk, cells[i], { name: e.name, art: e.art, boss: WIDE.includes(e.kind) })));
  openBattleUI();
}
function startTower() {
  towerCheck(); const f = S.tower.floor + 1, team = battleTeam(); if (!team.length) return toast("No available heroes in the team");
  if (energy() < towerCost(f)) return toast(`Not enough stamina (⚡${towerCost(f)} needed)`);
  if (!initBattle(`Tower · Floor ${f}`, "tower")) return;
  S.en.v -= towerCost(f); B.floor = f; save();
  addHeroes("p", team, heroStats, teamCells(team), troopBonus(S.troops, true));
  const en = towerEnemies(f), cells = autoCells(en.map(e => e.kind));
  en.forEach((e, i) => B.units.push(unitAt(e.kind, "e", e.hp, e.atk, cells[i], { name: e.name, art: e.art, boss: WIDE.includes(e.kind) })));
  openBattleUI();
}
function startExpedition() {
  expCheck(); const run = S.exp.run; if (!run || run.pick) return;
  const team = battleTeam(); if (!team.length) return toast("No available heroes in the team");
  const f = run.f + 1, bo = run.boons, n = k => bo[k] || 0;
  // closing the game in the middle of a fight: one retry per run, the second time it is a defeat
  if (run.open && (run.cuts = (run.cuts || 0) + 1) > 1) { const h = expEnd(); toast("The fight was left twice. " + h.replace(/<[^>]+>/g, " ")); render(); return save(); }
  if (!initBattle(`Expedition · ${f}/${EXP_FLOORS}`, "exp")) return;
  run.open = true; save();
  B.boon = bo; B.expTeam = team;
  const tb = troopBonus(S.troops, true);
  addHeroes("p", team, heroStats, teamCells(team), { atk: tb.atk + 0.15 * n("atk"), hp: tb.hp + 0.2 * n("hp"), ki: tb.ki });
  for (const u of pSide()) { u.hp = Math.max(1, Math.round(u.maxHp * (run.hp[u.kind] ?? 1))); u.energy = Math.min(100, u.energy + 35 * n("ki")); u.spd += 12 * n("spd"); }
  const en = expEnemies(f), cells = autoCells(en.map(e => e.kind));
  en.forEach((e, i) => B.units.push(unitAt(e.kind, "e", e.hp, e.atk, cells[i], { name: e.name, art: e.art, boss: WIDE.includes(e.kind) })));
  openBattleUI();
  if (n("ambush")) for (const u of eSide()) { u.broken = 1; u.tough = 0; }
}
// ends the run and pays for every floor cleared
function expEnd() {
  const f = S.exp.run.f, rw = expReward(f); S.exp.run = null; S.exp.best = Math.max(S.exp.best, f);
  for (const r in rw) S.res[r] += rw[r];
  let h = `<div>Floors cleared: <b>${f}/${EXP_FLOORS}</b> · Reward: ${costTxt(rw)}</div>`;
  if (f >= 4) h += `<div class="desc">${giveShards(Math.floor(f / 2))}</div>`;
  if (f >= EXP_FLOORS) h += `<div style="text-align:left;margin-top:10px">${itemRow(dropItem(Math.min(STAGE_COUNT, S.stage) + S.night, 0.3, 1))}</div>`;
  return h;
}
function startArena(idx) {
  arenaCheck();
  const rv = S.arena.rivals[idx]; if (!rv) return;
  if (S.arena.tickets <= 0) return toast("No arena tickets left today");
  const team = battleTeam(); if (!team.length) return toast("No available heroes in the team");
  if (!initBattle(`🏟️ ${rv.name}`, "arena")) return;
  S.arena.tickets--; B.rival = idx;
  addHeroes("p", team, heroStats, teamCells(team), troopBonus(S.troops, true));
  const ec = autoCells(rv.heroes), cells = {}; rv.heroes.forEach((id, i) => cells[id] = ec[i]);
  addHeroes("e", rv.heroes, rivalStats(rv, idx), cells);
  openBattleUI();
}
function startWorldBoss() {
  wbossCheck(); if (S.wboss.tries <= 0) return toast("No tries left today");
  const team = battleTeam(); if (!team.length) return toast("No available heroes in the team");
  if (!initBattle("⚙️ Iron Colossus", "boss")) return;
  S.wboss.tries--;
  addHeroes("p", team, heroStats, teamCells(team), troopBonus(S.troops, true));
  const st = colossusStats(); B.units.push(unitAt("colossus", "e", st.hp, st.atk, 4, { name: "Iron Colossus" }));
  openBattleUI(); B.bossMax = B.units.find(u => u.kind === "colossus").maxHp;
}
$("bheroes").addEventListener("click", e => {
  const b = e.target.closest("[data-ult]"); if (!b || !B || B.over) return;
  if (B.phase !== "p") return toast("Wait for your turn");
  const u = findHero(b.dataset.ult, "p"); if (!u) return;
  if (u.energy < 100) return toast(`${HEROES[u.kind].name}'s Ki is not full yet`);
  if (u.silence > 0) return toast(`${HEROES[u.kind].name} is silenced`);
  if (B.net && !B.cur) return;
  if (KIT[u.kind].aim) { B.aim = B.aim === u ? null : u; return toast(B.aim ? "Tap an enemy to aim the ult" : "Ult cancelled"); }
  if (B.net) return B.net.send("ult", u);
  castUlt(u);
});
$("bskill").onclick = () => { if (B && B.cur) B.net ? B.net.send("skill", B.cur) : castSkill(B.cur); };
// tap an enemy to attack it with the hero whose turn it is
// (on release, because holding a fighter opens its card instead)
let down = null;
bc.addEventListener("pointerdown", e => { down = [e.clientX, e.clientY]; HUD.press(e, () => { const r = bc.getBoundingClientRect(), u = B && !B.over && HUD.at((e.clientX - r.left) / B.zoom, (e.clientY - r.top) / B.zoom); return u && HUD.card(u); }); });
bc.addEventListener("pointerup", e => {
  if (HUD.held || !down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 24) return;
  if (B && B.over) CHEER.skip();
  if (!B || !B.cur || B.over || B.paused || B.wait > 0 || B.timers.length) return;
  const r = bc.getBoundingClientRect(), x = (e.clientX - r.left) / B.zoom, y = (e.clientY - r.top) / B.zoom;
  const near = foes(B.cur).filter(t => Math.hypot(t.x - x, t.y - 40 * usc(t) - y) < 60).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
  if (!near) return;
  if (B.aim) { const a = B.aim; B.aim = null; if (a.hp > 0) B.net ? B.net.send("ult", a, near) : castUlt(a, near); return; }
  if (!validTargets(B.cur).includes(near)) return toast(B.st[near.side].taunt > 0 ? "Iwao is taunting: hit him first" : "Melee heroes must hit the front column first");
  if (B.net) return B.net.send("act", B.cur, near);
  act(B.cur, near);
});
$("bspeed").onclick = () => { if (!B) return; B.speed = B.speed === 1 ? 2 : B.speed === 2 ? 3 : 1; $("bspeed").textContent = `x${B.speed}`; S.opts.speed = B.speed; };
$("bauto").onclick = () => { if (!B) return; B.auto = !B.auto; S.opts.auto = B.auto; $("bauto").classList.toggle("on", B.auto); };
const pause = on => { if (!B || B.over) return; B.paused = on; $("bpause").hidden = !on; $("bskip").hidden = !B.net; $("bnote").textContent = B.raid ? "If you leave, the damage so far still counts" : "Leaving counts as a defeat"; };
$("bstop").onclick = () => pause(true); $("bgo").onclick = () => pause(false); $("bskip").onclick = () => { if (!B || B.over || !B.net) return; pause(false); B.net.skip(); };
// leaving counts as a defeat (the weekly boss keeps the damage dealt)
$("bquit").onclick = () => { if (!B || B.over) return; pause(false); if (B.net) return B.net.quit(); B.over = true; B.win = false; B.left = true; endBattle(false); };

function floatText(x, y, text, color, size = 14) { B.texts.push({ x: Math.min(B.W - 46, Math.max(46, x)), y, text, color, size, t: 0 }); }   // kept on screen
function addFx(o) { B.fx.push(Object.assign({ t: 0 }, o)); }
function burst(x, y, color, n = 10, sp = 80) { for (let i = 0; i < n; i++) { const a = Math.random() * ART.TAU, v = sp * (0.4 + Math.random()); B.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, life: 0.6 + Math.random() * 0.4, t: 0, color, r: 1.5 + Math.random() * 2 }); } }
const after = (s, fn) => B.timers.push({ t: s, fn });
// blink back to the home cell after a teleport strike
const goHome = (u, s) => after(s, () => { if (u.hp <= 0) return; addFx({ k: "vanish", x: u.x, y: u.y, dur: 0.4 }); u.x = u.hx; u.y = u.hy; u.pz = null; u.facing = u.side === "p" ? 1 : -1; });
const camPunch = (x, y, k, dur) => { B.cam = { x, y, k, dur, t: 0 }; };
const cutIn = (u, text, col) => { B.cut = { u, text, col, t: 0 }; };
// anime impact frame: one inverted blink, then speed lines; at most every 0.6s so it never strobes
const impact = (x, y) => { if (B.imp || B.time - (B.impAt ?? -9) < 0.6) return; B.impAt = B.time; B.imp = { x, y, t: 0, rays: Array.from({ length: 22 }, () => [Math.random() * ART.TAU, 0.012 + Math.random() * 0.025]) }; };

// what a hit is multiplied by, for the blow itself and for the forecast above a target. adv: element and class advantage alone
function dmgMul(src, t) {
  let d = 1, counter = false, em = 1, adv = 1;
  if (src && src.side) {
    if (B.st[src.side].seal > 0) d *= 1.3;
    if (B.link && B.link.t > 0 && B.link.side === src.side) d *= 1.2;
    if (src.kind === "miku" && src.hp < src.maxHp / 2) d *= 1.25;
    if (src.kind !== "miku" && findHero("miku", src.side)) d *= 1.1;
    if (src.kind === "kagari" && t.burn > 0) d *= 1.2 + (src.rel === "kagari" ? src.rv : 0);
    if (src.rel === "shiden" && t.stun > 0) d *= 1 + src.rv;
    if (src.sty) { if (src.sty.hunter && t.hp < t.maxHp / 2) d *= 1 + src.sty.hunter; if (src.sty.storm && (t.broken || t.stun > 0 || t.frozen)) d *= 1 + src.sty.storm; if (src.set.hammer > 1 && t.broken) d *= 1.2; }
    const a = CLASS[src.kind], b = CLASS[t.kind];
    if (a && b && BEATS[a] === b) { d *= 1.5; adv = 1.5; counter = true; }
    em = elemMul(src.kind, t.kind); d *= em; adv *= em; if (em > 1) counter = true;
  }
  const ts = B.st[t.side];
  if (t.broken) d *= 1.5;
  if (t.frozen) { const y = src && src.side && findHero("yuki", src.side); d *= 1.3 + (y && y.rel === "yuki" ? y.rv : 0); }
  if (ts.shield > 0) d *= 0.6;
  if (t.kind === "iwao" && ts.taunt > 0) d *= 0.2;
  if (t.kind === "miku" && t.isHero) d *= 0.85;   // Kurogane Heir
  if (t.rel === "miku" && t.hp < t.maxHp / 2) d *= 1 - t.rv;
  return { k: d, counter, em, adv };
}
function dmg(src, t, amount, color) {
  if (!t || t.hp <= 0) return;
  const { k, counter, em } = dmgMul(src, t), rolls = src && src.crit && src.side !== t.side; let crit = !!(rolls && Math.random() < src.crit), d = amount * k * (crit ? 1 + src.cdmg : 1);
  if (t.frozen) { t.frozen = false; SND.play("shatter"); floatText(t.x, t.y - 90 * usc(t), "Shatter!", "#bdefff", 14); }
  d = Math.max(1, Math.round(d * (0.9 + Math.random() * 0.2)));
  if (t.ward > 0) { const w = Math.min(t.ward, d); t.ward -= w; d -= w; addFx({ k: "ring", x: t.x, y: t.y, dur: 0.5, col: "#ffd76a", r: 40 }); }
  if (B.net) [d, crit] = B.net.hit(t, d, crit);   // online the server rolls the damage, the phone only shows it
  if (src && src.side !== t.side) src.dealt = (src.dealt || 0) + Math.min(d, t.hp);   // picks the MVP
  t.hp = Math.max(0, t.hp - d); t.flash = 0.15; t.hurtT = 0.35; t.sq = 1; t.lagT = 0; B.lastHit = t; if (t.hp <= 0) rise(t);
  if (src && src.side && src.side !== t.side && src.hp > 0) {
    if (src.rel === "blood" && src.hp < src.maxHp) heal(src, d * src.rv);
    if (src.set && src.set.blood > 1 && src.hp < src.maxHp) heal(src, d * 0.08 * (src.set.blood > 2 && src.hp < src.maxHp / 2 ? 2 : 1));
    if (src.set && src.set.ember > 2 && src === B.actor) burnOn(t, src.atk * 0.15, 2, src);
    // Cracked Bastion: the blow comes back, but never kills
    if (t.rel === "iwao" && t.hp > 0) { const r = Math.min(src.hp - 1, Math.round(d * t.rv)); if (r > 0) { src.hp -= r; t.dealt = (t.dealt || 0) + r; src.flash = 0.15; floatText(src.x, src.y - 58 * usc(src), "-" + r, "#7ff5ff", 13); } }
  }
  if (t.isHero) { t.energy = Math.min(100, t.energy + 10 * t.kiMul); if (t.hp > 0 && d > t.maxHp * 0.08) SND.voice(t.kind, "hurt"); }
  const ec = em > 1 ? ELEM[ELEM_OF[src.kind]].col : null;
  floatText(t.x + (Math.random() * 16 - 8), t.y - 72 * usc(t), "-" + d + (counter ? "!" : ""), color || ec || (counter ? "#ffd23a" : t.side === "p" ? "#ff7b6b" : "#ffffff"), counter ? 19 : t.isHero || d > 40 ? 16 : 13);
  if (ec) floatText(t.x, t.y - 92 * usc(t), "Weak spot", ec, 12);
  if (crit) { floatText(t.x, t.y - 128 * usc(t), "Critical!", "#ffe27a", 15); B.shake = Math.max(B.shake, 0.16); }
  if (src && src.side) {
    B.hs = Math.max(B.hs || 0, (counter || t.hp <= 0 ? 0.1 : 0.045) / B.speed);
    if (src.side === "p") { if (!B.tot || B.tot.age > 1) B.tot = { sum: 0, n: 0 }; B.tot.sum += d; B.tot.n++; B.tot.age = 0; }   // total of one move's hits
    if (src.side === "p" && (t.hp <= 0 || counter && d > t.maxHp * 0.2)) impact(t.x, t.y - 40 * usc(t));
    if (counter && d > t.maxHp * 0.15) { B.shake = Math.max(B.shake, 0.15); B.shakeDir = Math.sign(t.x - src.x); }
    if (ELEM_OF[src.kind]) addFx({ k: "imp", el: ELEM_OF[src.kind], x: t.x, y: t.y - 34 * usc(t), dur: 0.35, dir: Math.sign(t.x - src.x) || 1 });
  }
  if (t.tMax && src && src.side && src.side !== t.side && !t.broken && t.hp > 0 && (t.tough -= (em > 1 ? 2 : 1) * (src.side === "p" && B.boon && B.boon.brk ? 2 : 1) + (src.set && src.set.hammer > 2 ? 1 : 0)) <= 0) breakUnit(t);
  if (B.boon && src === B.actor && src.side === "p") { if (B.boon.burn) burnOn(t, src.atk * 0.2 * B.boon.burn, 2, src); if (B.boon.vamp) heal(src, d * 0.12 * B.boon.vamp); }
  // a basic attack on a weak element earns one extra turn (never chains)
  if (em > 1 && src && src === B.actor && !B.noExtra && !B.extra && src.hp > 0) { B.extra = src; floatText(src.x, src.y - 100 * usc(src), "One more!", "#7dffea", 15); cutIn(src, "One more!", "#7dffea"); }
  if (t.hp <= 0) {
    t.flash = 0.3; burst(t.x, t.y - 40, "#ffffff", 14, 130); burst(t.x, t.y - 30, ELEM[ELEM_OF[t.kind]]?.col || "#aaa", 18, 90);
    if (src && src.kind === "miku" && src.isHero && src.hp > 0) { heal(src, src.maxHp * 0.12); src.energy = Math.min(100, src.energy + 25); }
  }
}
// Backup Rocket Arm: once per battle
function rise(u) { if (u.rel !== "goro" || u.risen) return; u.risen = 1; u.hp = Math.round(u.maxHp * u.rv); floatText(u.x, u.y - 96 * usc(u), "Back up!", "#ffb35a", 17); addFx({ k: "ring", x: u.x, y: u.y, dur: 0.8, col: "#ff9a3a", r: 60 }); }
// a heal from Hotaru; her lantern adds Ki
function mend(u, t, v) { heal(t, v); if (u.rel === "hotaru" && t.isHero && t.hp > 0) t.energy = Math.min(100, t.energy + u.rv); }
function heal(t, v) {
  if (!t || t.hp <= 0) return;
  const h = Math.round(Math.min(v, t.maxHp - t.hp)); if (h <= 0) return;
  t.hp += h; SND.play("heal"); floatText(t.x, t.y - 72 * usc(t), "+" + h, "#7dff8c", 15);
}
function breakUnit(t) {
  t.broken = 1; t.tough = 0; SND.play("shield"); B.shake = Math.max(B.shake, 0.25); camPunch(t.x, t.y - 40, 0.07, 0.45);
  floatText(t.x, t.y - 96 * usc(t), "Break!", "#e8f4ff", 18); burst(t.x, t.y - 40, "#e8f4ff", 16, 140); impact(t.x, t.y - 40 * usc(t));
}
const freeze = t => { if (t.hp > 0) { t.stun = Math.max(t.stun, 1); t.frozen = true; } };
// basic attacks of some enemies carry a status
function onHit(src, t) {
  if (!src || t.hp <= 0) return;
  if (src.kind === "toxic") { t.poison = 2; t.pStack = Math.min(3, (t.pStack || 0) + 1); t.pDmg = Math.max(t.pDmg || 0, src.atk * 0.15); }
  if (src.kind === "shade" && t.isHero && Math.random() < 0.25) { t.silence = 2; floatText(t.x, t.y - 90 * usc(t), "Silenced", "#c09aff", 13); }
  if (src.kind === "frost" && t.isHero && Math.random() < 0.25) { pushTurn(t, 20); floatText(t.x, t.y - 90 * usc(t), "Slowed", "#7ad8ff", 13); }
  if (src.kind === "ash" || src.kind === "orochi") burnOn(t, src.atk * 0.08, 1);
}
const burnOn = (t, dps, s, by) => { if (t.hp > 0) { t.burnBy = by; t.burn = Math.max(t.burn, s); t.burnDps = Math.max(t.burnDps, dps * (by && by.burnUp || 1)); } };
const lowestRatio = list => list.reduce((a, b) => (a.hp / a.maxHp <= b.hp / b.maxHp ? a : b), list[0]);

function castLabel(u, text) { SND.play("skill"); cutIn(u, text, u.side === "e" ? "#ff6b5b" : "#ffd76a"); }
// a skill's stun or freeze; bosses only lose some time, or 30 Ki would lock them down
const halt = (t, ice) => { if (t.hp <= 0) return; if (t.boss || t.kind === "colossus") pushTurn(t, 25); else if (ice) freeze(t); else t.stun = Math.max(t.stun, 1); };
const KIT = {
  miku: {
    skill(u) { const t = lowestRatio(foes(u)); if (t) scene(u, t, "Shadow Strike", () => dmg(u, t, u.atk * 2.5)); },
    ult(u) {
      B.st[u.side].seal = 2; B.shake = 0.3; addFx({ k: "seal", under: 1, x: u.x, y: u.y, dur: 1.2, r: 78 });
      for (const h of allies(u)) { if (h !== u) addFx({ k: "seal", under: 1, x: h.x, y: h.y, dur: 1.2, r: 38 }); addFx({ k: "ki", under: 1, x: h.x, y: h.y, dur: 1.2 }); }
      after(0.6, () => { const t = lowestRatio(foes(u)); if (!t || u.hp <= 0) return; const side = Math.sign(u.x - t.x) || -1;
        addFx({ k: "vanish", x: u.x, y: u.y, dur: 0.45 }); u.x = t.x - side * 42; u.y = t.y; u.facing = side; u.pz = "atk"; SND.play("swing");
        addFx({ k: "moonCut", x: t.x, y: t.y - 40 * usc(t), dir: -side, dur: 0.95 });
        after(0.12, () => SND.play("swing")); after(0.34, () => { thud("cut", t); dmg(u, t, u.atk * 2.5, "#ffd76a"); B.shake = 0.4; }); goHome(u, 0.75); });
    },
  },
  kagari: {
    skill(u) {
      const es = foes(u); if (es.length) scene(u, es[0], "Crimson Fan", () => es.sort((a, b) => apart(a, u) - apart(b, u)).forEach((e, i) => after(i * 0.07, () => { if (e.hp <= 0) return; dmg(u, e, u.atk); burnOn(e, u.atk * 0.3, 2, u); SND.play(i ? "flame" : "boom", i ? 0.5 : 0.8);
        addFx({ k: "firePillar", x: e.x, y: e.y, s: 0.5 * usc(e), dur: 0.5 }); addFx({ k: "fireBoom", x: e.x, y: e.y - 34 * usc(e), dur: 0.36 }); })), es);
    },
    aim: true,   // the player picks the phoenix's target
    ult(u, t) {
      if (!t || t.hp <= 0) t = aiTarget(u); if (!t) return;
      addFx({ k: "phoenix", x0: u.x, y0: u.y - 95 * usc(u), x1: t.x, y1: t.y - 34, dur: 0.85, hit: 0.85, dir: t.x >= u.x ? 1 : -1 }); SND.play("flame");
      after(0.85, () => {
        dmg(u, t, u.atk * 2.8, "#ffb13b"); burnOn(t, u.atk * 0.6, 2, u); addFx({ k: "firePillar", x: t.x, y: t.y, dur: 0.9, s: 1 }); SND.play("boom");
        for (const e of foes(u)) if (e !== t && apart(e, t) < 170) { dmg(u, e, u.atk * 1.4, "#ffb13b"); burnOn(e, u.atk * 0.4, 2, u); addFx({ k: "firePillar", x: e.x, y: e.y, dur: 0.75, s: 0.55 }); }
        burst(t.x, t.y - 30, "#ff8a2a", 22, 170); B.shake = 0.45;
      });
    },
  },
  iwao: {
    ok: u => B.st[u.side].shield <= 0,
    skill(u) { scene(u, u, "Iron Wall", () => { B.st[u.side].shield = 2; allies(u).forEach((h, i) => after(0.06 + i * 0.09, () => { SND.play("shield", 0.45); addFx({ k: "wall", x: h.x, y: h.y - 36 * usc(h), dir: h.facing, dur: 0.9 }); })); }, allies(u)); },
    ult(u) {
      B.st[u.side].taunt = 2; B.shake = 0.45; SND.play("quake"); addFx({ k: "mountain", under: 1, x: u.x, y: u.y, dur: 1.5 }); addFx({ k: "stomp", x: u.x, y: u.y, dur: 0.9 });
      foes(u).forEach((e, i) => { e.target = u; after(0.35 + i * 0.07, () => addFx({ k: "taunt", x1: u.x, y1: u.y - 50 * usc(u), x2: e.x, y2: e.y - 36 * usc(e), dur: 0.8 })); }); after(1.1, () => {});
    },
  },
  hotaru: {
    ok: u => allyHeroes(u).some(h => h.hp < h.maxHp * 0.8),
    skill(u) { const t = lowestRatio(allyHeroes(u)); scene(u, t, "Swarm of Light", () => mend(u, t, u.atk * 2.6 * u.healMul)); },
    ult(u) {
      const as = allies(u); addFx({ k: "swarm", x: u.x, y: u.y - 55 * usc(u), to: as.map(p => [p.x, p.y]), dur: 1.5 });
      for (const p of as) { pushTurn(p, -30); p.burn = p.poison = p.pStack = p.silence = 0; }
      as.forEach((p, i) => after(0.7 + i * 0.1, () => { addFx({ k: "lotus", under: 1, x: p.x, y: p.y, dur: 1.1 }); addFx({ k: "lightPillar", x: p.x, y: p.y, dur: 1 }); mend(u, p, u.atk * 2.2 * u.healMul); }));
    },
  },
  shiden: {
    skill(u) { const es = foes(u); if (!es.length) return; const t = es.reduce((a, b) => a.atk >= b.atk ? a : b); scene(u, t, "Violet Lightning", () => { dmg(u, t, u.atk, "#d6b3ff"); halt(t, 0); }); },
    ult(u) {
      const top = Math.max(60, B.gTop - 150), es = foes(u), end = 0.4 + es.length * 0.14; SND.play("zap"); addFx({ k: "stormSky", x: 0, y: top, hx: u.x + u.facing * 8, hy: u.y - 92 * usc(u), dur: end + 0.8 });
      es.forEach((e, i) => after(0.4 + i * 0.14, () => { if (e.hp <= 0) return; SND.play("thunder"); B.shake = 0.3; addFx({ k: "strike", x: e.x, y: e.y, dur: 0.5 }); dmg(u, e, u.atk * 1.3, "#d6b3ff"); pushTurn(e, 25); if (Math.random() < 0.6) e.stun = 1; }));
      after(end, () => { addFx({ k: "web", pts: es.map(e => [e.x, e.y - 36 * usc(e)]), dur: 0.65 }); SND.play("zap"); });
    },
  },
  renji: {
    skill(u) {
      const fs = foes(u).sort((a, b) => apart(a, u) - apart(b, u)).slice(0, 2); if (!fs.length) return; const hit = t => { if (t.hp > 0) dmg(u, t, u.atk * 1.6); };
      scene(u, fs[0], "Gale Cut", () => { hit(fs[0]); if (fs[1]) after(0.14, () => hit(fs[1])); }, fs);
    },
    ult(u) {
      const es = foes(u); if (!es.length) return; const xs = es.map(e => e.x), my = es.reduce((a, e) => a + e.y, 0) / es.length, mx = xs.reduce((a, x) => a + x, 0) / xs.length;
      const stop = x => Math.min(B.W - 34, Math.max(34, x)), far = stop(u.facing > 0 ? Math.max(...xs) + 60 : Math.min(...xs) - 60), near = stop(u.facing > 0 ? Math.min(...xs) - 60 : Math.max(...xs) + 60);
      [far, near, far].forEach((x, k) => after(k * 0.35, () => { if (u.hp <= 0) return;
        addFx({ k: "dash", x1: u.x, y1: u.y - 42, x2: x, y2: my - 42, dur: 0.35 }); u.facing = Math.sign(x - u.x) || 1; u.x = x; u.y = my; u.pz = "atk"; SND.play("wind");
        es.forEach((e, i) => after(i * 0.05, () => { if (e.hp <= 0) return; addFx({ k: "gale", x: e.x, y: e.y - 38 * usc(e), dir: k % 2 ? -u.facing : u.facing, a: [-0.5, 0.5, 0][k], dur: 0.35 }); thud("cut", e, 0.6); dmg(u, e, u.atk * 0.9); })); }));
      after(0.8, () => { SND.play("wind"); addFx({ k: "tornado", x: mx, y: my + 8, dur: 0.95 }); B.shake = 0.3; }); goHome(u, 1.35);
    },
  },
  yuki: {
    skill(u) { const es = foes(u); if (!es.length) return; const t = es.reduce((a, b) => a.hp >= b.hp ? a : b); scene(u, t, "Frost Needle", () => { dmg(u, t, u.atk * 2.2, "#9adfff"); halt(t, 1); }); },
    ult(u) {
      SND.play("wind"); addFx({ k: "blizzard", x: 0, y: 0, dir: u.facing, dur: 1.6 });
      foes(u).forEach((e, i) => after(0.45 + i * 0.1, () => { if (e.hp <= 0) return; addFx({ k: "iceSpikes", x: e.x, y: e.y, s: Math.min(1.35, usc(e) / BS), dur: 0.95 }); SND.play("frost"); B.shake = 0.25; dmg(u, e, u.atk * 1.4, "#9adfff"); if (Math.random() < 0.7) freeze(e); }));
    },
  },
  goro: {
    skill(u) { const t = aiTarget(u); if (t) scene(u, t, "Rocket Punch", () => { dmg(u, t, u.atk * 2.4); if (t.hp > 0) pushTurn(t, 25); t.kb = 1.6; t.kbDir = u.facing; }); },
    ult(u) { addFx({ k: "gears", under: 1, x: u.x, y: u.y, dur: 1.4 }); addFx({ k: "overdrive", x: u.x, y: u.y, dur: 1.4 }); SND.play("jet"); B.shake = 0.35;
      after(0.5, () => { heal(u, u.maxHp * 0.35); if (!u.overdrive) { u.overdrive = true; u.atk *= 1.5; } SND.play("boom"); B.shake = 0.3; }); after(1, () => {}); },
  },
};
const ULT_NAMES = { renji: "Tempest Dance", yuki: "Blizzard", goro: "Overdrive", miku: "Seal Awakening", kagari: "Phoenix Awakening", iwao: "Like a Mountain", hotaru: "Thousand Fireflies", shiden: "Storm Web" };
const SKILL_KI = 30, skillReady = u => u && u.isHero && u.hp > 0 && u.energy >= SKILL_KI && !(u.silence > 0) && (!KIT[u.kind].ok || KIT[u.kind].ok(u));
// spends 30 Ki and the hero's turn
function castSkill(u) {
  if (!B || B.over || B.wait > 0 || B.timers.length || !skillReady(u)) return false;
  B.cur = B.aim = null; u.energy -= SKILL_KI; KIT[u.kind].skill(u); return true;
}
const autoSkill = u => Math.random() < 0.4 && castSkill(u);   // Auto and rival heroes: now and then, so they still save up for ults
const CUT_T = 1.6;   // game seconds the cut-in holds before the ult lands
function castUlt(u, tgt) {
  if (!B || B.over || u.hp <= 0 || u.energy < 100 || u.stun > 0 || u.silence > 0 || B.timers.length) return false;
  // a bonded partner with full Ki joins in: both ults fire as one Link Ult
  const pt = B.units.find(x => x !== u && x.side === u.side && x.isHero && x.hp > 0 && x.energy >= 100 && !(x.stun > 0) && !(x.silence > 0) && bondOf(u.kind, x.kind));
  u.energy = 0; SND.play("ult");
  if (u.side === "p") qAdd("ult");
  let cut = CUT_T; const bn = $("banner"), who = `${u.side === "e" ? "Rival " : ""}${HEROES[u.kind].name}${pt ? " + " + HEROES[pt.kind].name : ""}`;
  setHTML(bn, `<div class="pn"><div class="rays"></div>${pt ? `<img class="b2" src="art/${pt.kind}.webp" alt="">` : ""}<img src="art/${u.kind}.webp" alt=""></div><span class="ln a"></span><span class="ln b"></span><span class="tag">${pt ? "LINK ULT" : "ULTIMATE"}</span><div class="t"><small>${who}</small>${pt ? bondOf(u.kind, pt.kind).link : ULT_NAMES[u.kind]}</div><div class="fl"></div>`);
  if (typeof INKSCENE !== "undefined" && INKSCENE.ult(u.kind, u.side, who, pt ? bondOf(u.kind, pt.kind).link : ULT_NAMES[u.kind])) cut = 0.05;   // the scene has already held the fight
  else SND.voice(u.kind, B.auto || B.speed > 1 ? "skill" : "line");   // no scene: a line if there is time for it
  if (pt) { pt.energy = 0; B.timers.push({ t: cut + 0.5, fn: () => { if (pt.hp > 0) KIT[pt.kind].ult(pt); } }); B.link = { side: u.side, t: cut + 3 }; }
  bn.style.setProperty("--c", ELEM[ELEM_OF[u.kind]]?.col || "#ffc93c"); bn.style.setProperty("--d", (CUT_T * 1.05 / B.speed) + "s");
  bn.className = u.side === "e" ? "e" : ""; void bn.offsetWidth; if (cut === CUT_T) bn.classList.add("show");
  B.dim = { t: 0, dur: cut + (pt ? 2.4 : 1.7), on: new Set([u, pt]), who: new Set([u, pt]) };
  B.timers.push({ t: cut, fn: () => { if (u.hp <= 0) return; KIT[u.kind].ult(u, tgt); const fs = foes(u); if (B.dim) for (const f of fs) B.dim.on.add(f);
    if (fs.length) camPunch(fs.reduce((a, f) => a + f.x, 0) / fs.length, fs.reduce((a, f) => a + f.y, 0) / fs.length - 40, 0.07, 0.7); } });
  return true;
}

function pickTarget(u) {
  const fs = foes(u); if (!fs.length) return null;
  const iwao = findHero("iwao", u.side === "p" ? "e" : "p");
  if (iwao && B.st[iwao.side].taunt > 0) return iwao;
  let best = fs[0], bd = Infinity;
  for (const f of fs) { const d = Math.hypot(f.x - u.x, (f.y - u.y) * 1.5); if (d < bd) { bd = d; best = f; } }
  if (iwao && best.kind === "kagari" && Math.random() < 0.5) return iwao;
  return best;
}
// the look of each fighter's plain melee hit
const MELEE = { miku: { k: "cut", col: "#ffc93c", core: "#140d1c", a: -0.6 }, renji: { k: "cut", col: "#58c4ee", a: 0.4 }, iwao: { k: "bash", col: "#3fe0d0" }, goro: { k: "bash", col: "#ff9a3a" }, robot: { k: "cut", col: "#ffb02e" }, colossus: { k: "bash", col: "#ff6a3a" }, dog: { k: "cut", col: "#b46aff", a: 0.8, s: 0.8 }, toxic: { k: "bash", col: "#7ddc3a" }, warlord: { k: "cut", col: "#5fc03a", s: 1.3 }, violet: { k: "cut", col: "#a24aff", s: 1.15 }, boss: { k: "cut", col: "#ff3a3a", s: 1.35 },
  frost: { k: "cut", col: "#7ad8ff" }, ash: { k: "cut", col: "#ff8a3a" }, oni: { k: "cut", col: "#7ad8ff", s: 1.35 }, mirror: { k: "cut", col: "#ff3a4a", core: "#140d1c", s: 1.2 }, titan: { k: "bash", col: "#ff6a3a" }, emperor: { k: "cut", col: "#ff8a3a", s: 1.4 } };
// what a blow sounds like: a blade rings on armor and cuts everything else
const ARMOR = new Set(["robot", "boss", "warlord", "ash", "oni", "emperor", "colossus", "titan", "orochi", "iwao", "troopShield"]);
const BLOW = { dog: "bite", toxic: "punch", colossus: "quake", titan: "quake", iwao: "shield", goro: "punch", troopShield: "shield" }, SHOT_SND = { fire: "flame", light: "chime", bullet: "bow" };   // everyone else has a blade, or throws one
const BIG_SND = { violet: "zap", oni: "shatter", titan: "quake", warlord: "flame", emperor: "flame", orochi: "boom" };
const thud = (snd, t, v) => SND.play(snd === "cut" && ARMOR.has(t.kind) ? "clang" : snd, v);
const meleeFx = (u, t) => addFx({ ...(MELEE[u.kind] || { k: "cut", col: "#ff6a4a" }), x: t.x, y: t.y - 36 * usc(t), dir: u.facing, dur: 0.34 });
const SHOT_HIT = { fire: ["fireBoom", 0.45], ice: ["iceBreak", 0.4], light: ["lightPop", 0.4], kunai: ["spark", 0.28, "#b07aff"], bullet: ["spark", 0.25, "#9adfff"] };
function strike(u) {
  const t = u.strikeT; if (!t || t.hp <= 0) return;
  if (u.isHero) u.energy = Math.min(100, u.energy + 25 * u.kiMul);
  if (u.proj && !u.lunge?.cut) SND.play(SHOT_SND[u.proj] || "kunai"); else thud(u.lunge?.cut ? COMBO[u.kind].snd : BLOW[u.kind] || "cut", t);
  if (u.proj && !u.lunge?.cut) B.projs.push({ kind: u.proj, x: u.x + u.facing * (u.kind === "orochi" ? 38 * usc(u) : 14), y: u.y - 44 * usc(u), tg: t, speed: u.proj === "bullet" ? 650 : u.proj === "kunai" ? 520 : 400, src: u, amt: u.atk });
  else { dmg(u, t, u.atk); onHit(u, t); t.kb = 1; t.kbDir = u.facing; if (!isTroop(u) && !u.lunge?.cut) meleeFx(u, t);
    if (u.rel === "renji") { u.cnt = (u.cnt || 0) + 1; if (u.cnt % 2 === 0 && t.hp > 0) after(0.18, () => { if (u.hp > 0 && t.hp > 0) { thud("cut", t); dmg(u, t, u.atk * u.rv); meleeFx(u, t); } }); } }
}
// ---- turn engine: our side acts, then the enemy side ----
function validTargets(u) {
  const fs = foes(u); if (!fs.length) return [];
  const tank = fs.find(f => f.kind === "iwao" && f.isHero && B.st[f.side].taunt > 0); if (tank) return [tank];
  if (isRanged(u.kind)) return fs;
  const front = Math.max(...fs.map(f => colOf(f.cell)));
  return fs.filter(f => colOf(f.cell) === front);
}
function aiTarget(u) {
  const v = validTargets(u); let t = u.kind === "orochi" ? rnd(v) : v.reduce((a, b) => (a.hp <= b.hp ? a : b), v[0]);
  const iwao = t && t.kind === "kagari" && findHero("iwao", t.side);   // Sworn Shield
  if (iwao && Math.random() < 0.5) t = iwao;
  return B.net ? B.net.pick(t) : t;
}
// ---- timeline: every unit waits `av` ticks (10000 / speed) between turns; a round is 100 ticks ----
function nextActor() {
  const alive = B.units.filter(u => u.hp > 0); if (!alive.length) return null;
  const u = alive.reduce((a, b) => b.av < a.av ? b : a), d = Math.max(0, u.av);
  for (const x of alive) x.av -= d;
  B.clock += d; while (B.clock > B.roundAt) { B.roundAt += 100; newRound(); }
  u.av = 10000 / u.spd;
  return u;
}
// face art when there is one (heroes and bosses), otherwise the top of the full-body sprite
const FACES = {}, faceImg = k => FACES[k] || (FACES[k] = Object.assign(new Image(), { src: `art/${k}-face.webp` }));
function drawFace(c, u, x, y, s) { const im = faceImg(u.art || u.kind); if (im.complete && im.naturalWidth) c.drawImage(im, x, y, s, s); }
function turnQueue(n) {   // who acts next, without touching the real timeline
  const alive = B.units.filter(u => u.hp > 0), av = new Map(alive.map(u => [u, u.av])), out = [B.cur || B.net && B.net.cur, B.extra].filter(Boolean);
  while (out.length < n && alive.length) { const u = alive.reduce((a, b) => av.get(b) < av.get(a) ? b : a), d = av.get(u); for (const x of alive) av.set(x, av.get(x) - d); av.set(u, 10000 / u.spd); out.push(u); }
  return out;
}
const pushTurn = (u, t) => { u.av = Math.max(0, u.av + t); };
function newRound() {
  B.round++;
  if (B.round > 1) for (const sd of ["p", "e"]) for (const k in B.st[sd]) if (B.st[sd][k] > 0) B.st[sd][k]--;
  for (const u of B.units) if (u.hp > 0) {
    if (u.silence > 0) u.silence--;
    if (u.poison > 0) { u.poison--; const d = Math.round(u.pDmg * u.pStack); u.hp = Math.max(1, u.hp - d); floatText(u.x + 12, u.y - 60, "-" + d, "#9dff6a", 13); if (!u.poison) u.pStack = 0; }
  }
  for (const u of B.units) if (u.hp > 0 && u.burn > 0) { u.burn--; const d = Math.round(u.burnDps); if (u.burnBy) u.burnBy.dealt = (u.burnBy.dealt || 0) + Math.min(d, u.hp); u.hp = Math.max(0, u.hp - d); if (u.hp <= 0) rise(u); floatText(u.x, u.y - 66, "-" + d, "#ff8a3d", 13); if (!u.burn) u.burnDps = 0; }
  if (B.round > 1) floatText(B.W / 2, B.gTop - 20, `Round ${B.round}`, "#eef0f6", 16);
}
function turnStep() {
  if (B.net && B.net.step) return B.net.step();   // a phone in an online match waits for the server
  if (B.cur) { if (B.auto && !autoSkill(B.cur)) act(B.cur, aiTarget(B.cur)); return; }   // waiting for the player's tap
  // an ult does not use the turn (again); a weak-element hit earns one more (extra), which cannot earn another
  const u = B.again || B.extra || nextActor();
  B.noExtra = !B.again && u === B.extra || B.again && B.noExtra; B.again = B.extra = B.actor = null;
  if (!u || u.hp <= 0) return;
  B.phase = u.side;
  if (u.broken) { u.broken = 0; u.tough = u.tMax; floatText(u.x, u.y - 84 * usc(u), "Recovered", "#e8f4ff", 13); B.wait = 0.5; return; }
  if (u.stun > 0) { u.stun--; floatText(u.x, u.y - 84 * usc(u), u.frozen ? "Frozen" : "Stunned", u.frozen ? "#bdefff" : "#ffc93c", 13); u.frozen = false; B.wait = 0.5; return; }
  if (B.net || u.side === "p" && !B.auto) { B.cur = u; return; }
  if (u.isHero && u.energy >= 100 && castUlt(u)) { B.again = u; return; }
  if (autoSkill(u)) return;
  if (u.boss && bossMove(u)) return;
  act(u, aiTarget(u));
}
// camp bosses: enrage below half HP, warn one round ahead, then hit the whole team every 3rd round
const BOSS_MOVE = { boss: "Crimson Massacre", warlord: "Venom Rain", violet: "Shadow Veil", oni: "Avalanche", mirror: "Black Reflection", titan: "Siege Stomp", emperor: "Rain of Ash", orochi: "Eight Breaths" };
function bossMove(u) {
  if (!u.enraged && u.kind !== "orochi" && u.hp < u.maxHp / 2) { u.enraged = true; u.atk *= 1.35; castLabel(u, "Enraged!"); addFx({ k: "ring", x: u.x, y: u.y, dur: 0.8, col: "#ff3a3a", r: 60 }); B.shake = 0.3; }
  if (u.kind === "orochi" && u.bigRound !== B.round && B.round % 3 === 0) u.atk *= RAID.rage;   // the clan boss grows angrier with every big attack
  if (B.round % 3 === 2 && u.warned !== B.round) { u.warned = B.round; floatText(u.x, u.y - 100 * usc(u), "Charging a big attack...", "#ff8a8a", 13); }
  if (B.round % 3 !== 0 || u.bigRound === B.round) return false;
  u.bigRound = B.round; u.strikeT = null; u.anim = 0; u.facing = -1; B.shake = 0.45; B.wait = 1.2;
  castLabel(u, BOSS_MOVE[u.kind] || "Big attack"); SND.play(BIG_SND[u.kind] || "cut");
  for (const f of pSide()) {
    dmg(u, f, u.atk * 0.55, "#ff5a5a"); meleeFx(u, f);
    if (u.kind === "orochi") { burnOn(f, u.atk * 0.12, 2); addFx({ k: "firePillar", x: f.x, y: f.y, s: 0.6 * usc(f), dur: 0.6 }); }
    if (u.kind === "warlord") { f.burn = 2; f.burnDps = u.atk * 0.12; }
    if (u.kind === "oni") pushTurn(f, 20);
    if (u.kind === "emperor") { burnOn(f, u.atk * 0.12, 2); f.silence = 2; }
  }
  if (u.kind === "mirror") { u.hp = Math.min(u.maxHp, u.hp + u.maxHp * 0.08); addFx({ k: "ring", x: u.x, y: u.y, dur: 0.6, col: "#ff3a4a", r: 50 }); }
  if (u.kind === "violet") { for (const f of pSide()) f.silence = 2; B.st.e.shield = 2; for (const e of eSide()) addFx({ k: "ring", x: e.x, y: e.y, dur: 0.6, col: "#b46aff", r: 40 }); }
  return true;
}
function act(u, t, go) {
  if (t && u.side === "e" && !go) { B.cur = null; t.warn = 0.6; after(0.4, () => { if (u.hp > 0) act(u, t.hp > 0 ? t : aiTarget(u), true); }); return; }
  B.cur = null; if (!t) return;
  B.actor = u;
  u.facing = t.x > u.x ? 1 : -1; u.strikeT = t; u.anim = 0;
  const cut = u.isHero && COMBO[u.kind]; if (cut || !isRanged(u.kind)) u.lunge = { tx: t.x - u.facing * 36, ty: t.y, t: 0, f: u.facing, cut };
  B.wait = u.lunge?.cut ? CUT_S + 0.05 : 0.85;
}
// Miku's basic attack, three cuts: up (the target leaves the ground), a spin through it, a dive that brings it down. Only the dive does damage, so the numbers are those of one blow
const CUT_S = 1.5, CUT_HIT = 0.94;
// every hero's basic attack: 1.5 s, two light hits for show, then the real one (strike) at CUT_HIT. Each entry moves its hero for one frame.
// k: s = seconds, at(v) = just passed v, pt(a, b) = 0..1 between two moments, near/far = in front of / behind the target, lift = target's height
const eOut = v => 1 - Math.pow(1 - v, 3), eIn = v => v * v * v, mix = (a, b, k) => a + (b - a) * k;
const COMBO = {
  miku: { snd: "cut", kb: 0, ghosts: ["run", "spin", "dive"], run(u, t, k) {
    const { s, f, at, pt, z, near, far, y1, ty } = k, x0 = u.hx - f * 12, col = "#d8283c";
    if (s < 0.24) { k.pz = "crouch"; u.x = mix(u.hx, x0, eOut(pt(0, 0.2))); u.sq = 0.5 * pt(0.1, 0.24); }
    else if (s < 0.38) { k.pz = "run"; k.go(x0, near, y1, eOut(pt(0.24, 0.38))); }
    else if (s < 0.56) { k.pz = "rise"; u.x = near + f * 5 * eOut(pt(0.38, 0.5)); u.y = y1; u.hop = 5 * eOut(pt(0.38, 0.5)); }
    else if (s < 0.76) { k.pz = "spin"; const p = eOut(pt(0.56, 0.72)); u.x = mix(near, far, p); u.y = y1; u.hop = 5 + 30 * p; u.facing = s < 0.64 ? f : -f; }
    else if (s < CUT_HIT) { k.pz = "dive"; const p = pt(0.82, CUT_HIT); u.facing = -f; u.x = mix(far, near - f * 12, p * p); u.y = y1; u.hop = 35 + 26 * eOut(pt(0.76, 0.84)) - 61 * p * p; }
    else if (s < 1.12) { k.pz = "land"; u.facing = -f; u.x = near - f * 12 - f * 10 * eOut(pt(CUT_HIT, 1.12)); u.y = y1; }
    else if (s < 1.28) { k.pz = "sheath"; u.facing = -f; u.x = near - f * 22; u.y = y1; }
    else { k.pz = "leap"; k.home(near - f * 22, y1, 1.28, 26); }
    k.lift = 30 * eOut(pt(0.4, 0.6)) * (1 - Math.pow(pt(0.84, CUT_HIT), 2));
    if (at(0.34) || at(0.56) || at(0.88)) SND.play("swing");
    if (at(1)) SND.play("sheath");   // the click falls 0.2 s later, with the glint
    if (at(0.08)) addFx({ k: "glint", x: u.x - f * 22 * z, y: u.y - 14 * z, dur: 0.18 });
    if (at(0.26)) addFx({ k: "inkLine", x1: x0 - f * 10, y1: u.hy - 26 * z, x2: near, y2: y1 - 26 * z, col, dur: 0.3 });
    if (at(0.4)) k.mark("moonHit", { a: -1.2, s: 0.85, col });
    if (at(0.62)) { k.mark("moonHit", { a: 0.5, s: 1, col }); addFx({ k: "inkLine", x1: near - f * 30, y1: ty - 26, x2: far + f * 16, y2: ty - 26, col, dur: 0.28 }); }
    if (at(0.8)) addFx({ k: "glint", x: u.x + f * 14 * z, y: u.y - u.hop - 66 * z, dur: 0.14 });
    if (at(CUT_HIT)) addFx({ k: "moonFall", x: t.x, y: t.y, h: 36 * usc(t), dir: -f, col, dur: 0.4 });
    if (at(1.2)) addFx({ k: "glint", x: u.x - f * 6 * z, y: u.y - 34 * z, dur: 0.16 });
  } },
  // two spins throw two crescents of fire, then the fan comes down and a small phoenix dives
  kagari: { snd: "boom", kb: 1, ghosts: ["turn"], run(u, t, k) {
    const { s, f, at, pt, z, ty } = k, x0 = u.hx - f * 10, x1 = u.hx + f * 26, hand = [x1 + f * 26 * z, u.hy - 46 * z];
    u.x = s < 0.22 ? mix(u.hx, x0, eOut(pt(0, 0.2))) : mix(x0, x1, eOut(pt(0.22, 0.5)));
    if (s < 0.22) { k.pz = "win"; u.sq = 0.5 * pt(0.1, 0.22); }
    else if (s < 0.64) { k.pz = "atk"; const p = s < 0.44 ? pt(0.22, 0.36) : pt(0.44, 0.56); u.tw = Math.cos(p * Math.PI * 2); u.hop = 7 * Math.sin(p * Math.PI); }
    else if (s < 0.82) { k.pz = "ult"; u.hop = 12 * eOut(pt(0.64, 0.8)); }
    else if (s < 1.22) { k.pz = "atk"; u.hop = 12 * (1 - pt(0.82, 0.9)); u.x = x1 + f * 6 * eOut(pt(0.86, 1)); }
    else { k.pz = "win"; k.home(x1 + f * 6, u.hy, 1.22, 10); }
    if (at(0.06)) addFx({ k: "gather", x: x0 - f * 14 * z, y: u.hy - 56 * z, col: "#ff8a2a", dur: 0.26 });
    for (const [a, i] of [[0.34, 1], [0.54, -1]]) {
      if (at(a)) { SND.play("swing"); addFx({ k: "fly", what: "cres", x1: hand[0], y1: hand[1], x2: t.x, y2: ty, bow: 26 * i, dur: 0.15 }); }
      if (at(a + 0.14)) k.mark("fireBoom", { s: 0.7 }, "flame");
    }
    if (at(0.66)) addFx({ k: "gather", x: x1, y: u.hy - 86 * z, col: "#ffb13b", dur: 0.2 });
    if (at(0.6)) { SND.play("flame"); addFx({ k: "phoenix", x0: x1, y0: u.hy - 92 * z, x1: t.x, y1: ty, dir: f, hit: 0.34, s: 0.55, dur: 0.34 }); }
    if (at(CUT_HIT)) { addFx({ k: "firePillar", x: t.x, y: t.y, s: 0.6 * usc(t), dur: 0.55 }); addFx({ k: "crack", x: t.x, y: t.y, col: "#ff7a1e", dur: 0.45 }); addFx({ k: "fireBoom", x: t.x, y: ty, s: 1.1, dur: 0.36 }); }
  } },
  // rams with the shield, lifts it over his head and breaks the ground
  iwao: { snd: "shield", kb: 0, ghosts: ["charge"], run(u, t, k) {
    const { s, f, at, pt, z, near, y1, ty } = k, x0 = u.hx - f * 14, x = near - f * 16, col = "#3fe0d0";
    if (s < 0.24) { k.pz = "smash"; u.x = mix(u.hx, x0, eOut(pt(0, 0.2))); u.sq = 0.4 * pt(0.1, 0.24); }
    else if (s < 0.4) { k.pz = "charge"; k.go(x0, x, y1, pt(0.24, 0.4) ** 1.4); }
    else if (s < 0.6) { k.pz = "bash"; u.x = x + f * 8 * eOut(pt(0.4, 0.5)); u.y = y1; }
    else if (s < 0.88) { k.pz = "lift"; u.x = x + f * 8; u.y = y1; u.hop = 7 * eOut(pt(0.62, 0.8)); }
    else if (s < 1.24) { k.pz = "smash"; u.x = x + f * 8; u.y = y1; u.hop = 7 * (1 - pt(0.88, CUT_HIT)); }
    else k.home(x + f * 8, y1, 1.24, 12);
    k.lift = 12 * Math.sin(Math.PI * pt(0.42, 0.6)); k.push = 9 * eOut(pt(0.4, 0.5)) * (1 - pt(1.1, 1.3));
    if (at(0.27)) addFx({ k: "inkLine", x1: x0, y1: u.hy - 30 * z, x2: x, y2: y1 - 30 * z, col, dur: 0.3 });
    if (at(0.4)) { k.mark("bash", { col, s: 0.7, dur: 0.26 }, "shield"); B.shake = Math.max(B.shake, 0.16); }
    if (at(0.76)) addFx({ k: "glint", x: u.x + f * 12 * z, y: u.y - u.hop - 92 * z, dur: 0.16 });
    if (at(CUT_HIT)) { SND.play("quake"); addFx({ k: "stomp", x: t.x - f * 12, y: t.y, dur: 0.7 }); addFx({ k: "crack", x: t.x - f * 12, y: t.y, col, s: 1.5, dur: 0.6 }); addFx({ k: "bash", x: t.x, y: ty, col, s: 0.8, dur: 0.3 }); B.shake = Math.max(B.shake, 0.34); }
  } },
  // gathers fireflies, sends three lights one after another, and a flower of light opens under the target
  hotaru: { snd: "chime", kb: 0.6, ghosts: [], run(u, t, k) {
    const { s, f, at, pt, z, ty } = k, col = "#b8f04a", hx = u.hx + f * 24 * z, hy = u.hy - 52 * z;
    k.pz = s < 0.3 ? "ult" : s < 0.68 ? "atk" : s < 1.1 ? "ult" : "win"; u.hop = 9 * eOut(pt(0.04, 0.3)) * (1 - pt(1.24, CUT_S)) + 1.5 * Math.sin(s * 9) * pt(0, 0.3) * (1 - pt(1.2, 1.4));
    u.x = u.hx + f * 8 * eOut(pt(0.3, 0.44)) * (1 - pt(1.24, CUT_S));
    k.lift = 16 * eOut(pt(0.66, 0.88)) * (1 - pt(0.88, CUT_HIT));
    if (at(0.03)) addFx({ k: "gather", x: u.hx, y: u.hy - 50 * z, col, dur: 0.3 });
    for (const [a, bow] of [[0.32, 44], [0.42, -30], [0.52, 60]]) {
      if (at(a)) { SND.play("chime"); addFx({ k: "fly", what: "light", x1: hx, y1: hy, x2: t.x, y2: ty, bow, dur: 0.17 }); }
      if (at(a + 0.16)) k.mark("lightPop", {}, null);
    }
    if (at(0.7)) addFx({ k: "gather", x: t.x, y: t.y - 6, col, dur: 0.24 });
    if (at(0.8)) addFx({ k: "lotus", x: t.x, y: t.y, dur: 0.72, under: 1 });
    if (at(CUT_HIT)) { SND.play("heal"); addFx({ k: "lightPillar", x: t.x, y: t.y, dur: 0.5 }); addFx({ k: "crack", x: t.x, y: t.y, col, dur: 0.45 }); addFx({ k: "lightPop", x: t.x, y: ty, dur: 0.4 }); }
  } },
  // throws a kunai, appears beside it, cuts upwards and lets the lightning fall behind his back
  shiden: { snd: "cut", kb: 0, ghosts: ["rise", "atk"], run(u, t, k) {
    const { s, f, at, pt, z, near, far, y1, ty } = k, col = "#9a5aff";
    if (s < 0.14) { k.pz = "crouch"; u.x = u.hx - f * 8 * eOut(pt(0, 0.12)); u.sq = 0.4 * pt(0.04, 0.14); }
    else if (s < 0.4) { k.pz = "throw"; u.x = u.hx - f * 8 + f * 12 * eOut(pt(0.14, 0.22)); k.fade = 1 - pt(0.34, 0.4); }
    else if (s < 0.52) { k.pz = "crouch"; u.x = far; u.y = y1; u.facing = -f; k.fade = pt(0.4, 0.45); }
    else if (s < 0.78) { k.pz = "rise"; const p = eOut(pt(0.52, 0.7)); u.x = mix(far, behind(t, f, 14), p); u.y = y1; u.facing = -f; u.hop = 34 * p; }
    else if (s < 0.88) { k.pz = "atk"; const p = pt(0.78, 0.88); u.x = mix(behind(t, f, 14), near - f * 22, p); u.y = y1; u.facing = -f; u.hop = 34 * (1 - p * p); }
    else if (s < 1.28) { k.pz = "done"; u.x = near - f * 22 - f * 8 * eOut(pt(0.88, 1)); u.y = y1; u.facing = -f; k.fade = 1 - pt(1.2, 1.28); }
    else { k.pz = "crouch"; k.fade = pt(1.28, 1.36); }
    k.lift = 32 * eOut(pt(0.54, 0.68)) * (1 - Math.pow(pt(0.84, CUT_HIT), 2));
    if (at(0.16)) { SND.play("kunai"); addFx({ k: "fly", what: "kunai", x1: u.x + f * 34 * z, y1: u.hy - 46 * z, x2: t.x, y2: ty, bow: 0, dur: 0.17 }); }
    if (at(0.32)) k.mark("spark", { col: "#b07aff", a: 0, dur: 0.28 });
    if (at(0.36) || at(1.22)) addFx({ k: "vanish", x: u.x, y: u.y, dur: 0.36 });
    if (at(0.4)) addFx({ k: "vanish", x: far, y: y1, dur: 0.2 });
    if (at(1.28)) addFx({ k: "vanish", x: u.hx, y: u.hy, dur: 0.3 });
    if (at(0.5) || at(0.8)) SND.play("swing");
    if (at(0.55)) { SND.play("zap"); k.mark("moonHit", { a: -1.2, s: 0.95, col }); addFx({ k: "arc", x1: far, y1: y1 - 10, x2: t.x, y2: ty - 20, dur: 0.24 }); }
    if (at(0.8)) addFx({ k: "inkLine", x1: behind(t, f, 40), y1: ty - 34, x2: near - f * 40, y2: y1 - 16, col, dur: 0.3 });
    if (at(CUT_HIT)) { SND.play("thunder"); addFx({ k: "strike", x: t.x, y: t.y, dur: 0.5 }); addFx({ k: "crack", x: t.x, y: t.y, col, dur: 0.45 }); }
  } },
  // passes through twice like the wind, then comes down spinning
  renji: { snd: "cut", kb: 0, ghosts: ["run", "pass", "wheel"], run(u, t, k) {
    const { s, f, at, pt, z, near, far, y1, ty } = k, x0 = u.hx - f * 14, a = near - f * 26, b = far + f * 6, col = "#58c4ee";
    if (s < 0.2) { k.pz = "land"; u.x = mix(u.hx, x0, eOut(pt(0, 0.16))); u.sq = 0.5 * pt(0.08, 0.2); }
    else if (s < 0.3) { k.pz = "run"; k.go(x0, near, y1, pt(0.2, 0.3)); }
    else if (s < 0.46) { k.pz = "pass"; u.x = mix(near, b, eOut(pt(0.3, 0.42))); u.y = y1; }
    else if (s < 0.6) { k.pz = "pass"; u.facing = -f; u.x = mix(b, a, eOut(pt(0.46, 0.58))); u.y = y1; }
    else if (s < CUT_HIT) { k.pz = "wheel"; const p = pt(0.6, 0.8), q = pt(0.8, CUT_HIT); u.x = mix(a, t.x - f * 12, eOut(p)); u.y = y1; u.hop = 74 * eOut(p) * (1 - q * q); u.rot = (p * 1.2 + q * 1.8) * Math.PI * 2; }
    else if (s < 1.22) { k.pz = "land"; u.x = t.x - f * 34; u.y = y1; }
    else { k.pz = "run"; u.facing = -f; k.home(t.x - f * 34, y1, 1.22, 0, 1); }
    k.lift = 16 * eOut(pt(0.3, 0.42)) + 14 * eOut(pt(0.5, 0.62)); k.lift *= 1 - Math.pow(pt(0.84, CUT_HIT), 2);
    if (at(0.22)) { SND.play("wind"); addFx({ k: "dash", x1: x0, y1: u.hy - 34 * z, x2: b, y2: y1 - 34 * z, dur: 0.34 }); }
    if (at(0.68) || at(0.86)) SND.play("swing");
    if (at(0.32)) k.mark("moonHit", { a: 0.4, s: 0.85, col });
    if (at(0.48)) { k.mark("moonHit", { a: -0.7, s: 0.95, col }); addFx({ k: "inkLine", x1: b, y1: ty - 20, x2: a, y2: ty - 20, col, dur: 0.3 }); }
    if (at(0.66)) addFx({ k: "gather", x: t.x - f * 12, y: y1 - 110, col, dur: 0.2 });
    if (at(CUT_HIT)) { addFx({ k: "moonFall", x: t.x, y: t.y, h: 36 * usc(t), dir: f, col, dur: 0.4 }); addFx({ k: "gale", x: t.x, y: t.y - 20, a: 0.2, dir: f, dur: 0.35 }); }
  } },
  // skates in, spikes follow her hand over the ground, then she throws an ice lance
  yuki: { snd: "shatter", kb: 0.8, ghosts: ["glide", "twirl"], run(u, t, k) {
    const { s, f, at, pt, z, ty } = k, d = Math.abs(t.x - u.hx), m = u.hx + f * d * 0.3, yy = mix(u.hy, t.y, 0.3);
    if (s < 0.14) { k.pz = "glide"; u.x = u.hx - f * 10 * eOut(pt(0, 0.14)); }
    else if (s < 0.46) { k.pz = "glide"; k.go(u.hx - f * 10, m, yy, eOut(pt(0.14, 0.44))); }
    else if (s < 0.64) { k.pz = "twirl"; u.x = m; u.y = yy; u.tw = Math.cos(pt(0.46, 0.64) * Math.PI * 2); u.hop = 16 * Math.sin(Math.PI * pt(0.46, 0.66)); }
    else if (s < 0.8) { k.pz = "aim"; u.x = m - f * 8 * eOut(pt(0.64, 0.78)); u.y = yy; }
    else if (s < 1.2) { k.pz = "cast"; u.x = m + f * 8 * eOut(pt(0.8, 0.9)); u.y = yy; }
    else { k.pz = "twirl"; k.home(m + f * 8, yy, 1.2, 14); }
    k.lift = 20 * eOut(pt(0.5, 0.64)) * (1 - pt(0.88, CUT_HIT));
    if (at(0.28)) SND.play("frost");
    for (let i = 0; i < 3; i++) if (at(0.28 + i * 0.07)) addFx({ k: "iceSpikes", x: mix(m, t.x, 0.35 + i * 0.22), y: mix(yy, t.y, 0.35 + i * 0.22), s: 0.32 + i * 0.1, dur: 0.6 });
    if (at(0.5)) { k.mark("iceBreak", {}, "shatter"); addFx({ k: "iceSpikes", x: t.x, y: t.y, s: 0.5, dur: 0.55 }); }
    if (at(0.66)) addFx({ k: "glint", x: m + f * 20 * z, y: yy - 78 * z, dur: 0.16 });
    if (at(0.81)) { SND.play("kunai"); addFx({ k: "fly", what: "lance", x1: m + f * 30 * z, y1: yy - 58 * z, x2: t.x, y2: ty, bow: 0, dur: 0.13 }); }
    if (at(CUT_HIT)) { addFx({ k: "iceBreak", x: t.x, y: ty, s: 1.15, dur: 0.42 }); addFx({ k: "crack", x: t.x, y: t.y, col: "#6cd0ff", dur: 0.5 }); addFx({ k: "inkLine", x1: t.x - f * 50, y1: ty - 8, x2: t.x + f * 60, y2: ty + 10, col: "#6cd0ff", dur: 0.3 }); }
  } },
  // jab, uppercut, then the rocket arm meets the target in the air
  goro: { snd: "punch", kb: 1.4, ghosts: ["wind", "upper"], run(u, t, k) {
    const { s, f, at, pt, z, near, y1, ty } = k, x0 = u.hx - f * 14, x = near - f * 12, b = near - f * 34, col = "#ff9a3a";
    if (s < 0.2) { k.pz = "wind"; u.x = mix(u.hx, x0, eOut(pt(0, 0.18))); u.sq = 0.4 * pt(0.08, 0.2); }
    else if (s < 0.31) { k.pz = "wind"; k.go(x0, x, y1, eOut(pt(0.2, 0.31))); }
    else if (s < 0.46) { k.pz = "jab"; u.x = x + f * 6 * eOut(pt(0.31, 0.38)); u.y = y1; }
    else if (s < 0.64) { k.pz = "upper"; u.x = x + f * 10; u.y = y1; u.hop = 20 * Math.sin(Math.PI * pt(0.46, 0.64)); }
    else if (s < 0.86) { k.pz = "wind"; u.x = mix(x + f * 10, b, eOut(pt(0.64, 0.78))); u.y = y1; u.sq = 0.5 * pt(0.72, 0.86); }
    else if (s < 1.22) { k.pz = "rocket"; u.x = b + f * 20 * eOut(pt(0.86, CUT_HIT)) - f * 8 * eOut(pt(CUT_HIT, 1.1)); u.y = y1; u.hop = 5 * (1 - pt(CUT_HIT, 1.02)) * pt(0.86, CUT_HIT); }
    else k.home(b + f * 12, y1, 1.22, 14);
    k.lift = 42 * eOut(pt(0.48, 0.66)) * (1 - 0.6 * pt(0.72, CUT_HIT) ** 2) * (1 - eIn(pt(0.98, 1.12)));
    if (at(0.32)) { k.mark("bash", { col, s: 0.6, dur: 0.22 }, "punch"); }
    if (at(0.49)) { k.mark("bash", { col, s: 0.75, dur: 0.26 }, "punch"); addFx({ k: "inkLine", x1: t.x - f * 8, y1: y1, x2: t.x + f * 4, y2: y1 - 110, col, dur: 0.3 }); B.shake = Math.max(B.shake, 0.12); }
    if (at(0.68)) { SND.play("jet"); addFx({ k: "gather", x: b - f * 20 * z, y: y1 - 48 * z, col: "#ff7a1e", dur: 0.2 }); }
    if (at(0.86)) addFx({ k: "fly", what: "fist", s: 0.6, x1: b + f * 46, y1: y1 - 48 * z, x2: t.x - f * 8, y2: ty - 16, bow: 0, dur: 0.09 });
    if (at(CUT_HIT)) { const y = ty - (t.hop || 0); SND.play("boom"); addFx({ k: "fireBoom", x: t.x, y, s: 1.35, dur: 0.42 }); addFx({ k: "crack", x: t.x, y: t.y, col, dur: 0.45 }); B.shake = Math.max(B.shake, 0.3); }
  } },
};
// the 30 Ki skills, played by the same engine; hit = the moment the skill takes effect
const SKILL_FX = {
  // shadows cut from three sides, then she sheathes the sword and only now the wound opens
  miku: { dur: 1.7, hit: 1.12, ghosts: ["rise", "spin", "dive"], run(u, t, k) {
    const { s, f, at, pt, z, near, far, y1, ty } = k, col = "#d8283c", show = (a, b) => Math.min(pt(a, a + 0.03), 1 - pt(b - 0.04, b));
    if (s < 0.26) { k.pz = "crouch"; u.x = u.hx - f * 8 * eOut(pt(0, 0.2)); k.fade = 1 - pt(0.2, 0.26); }
    else if (s < 0.44) { k.pz = "rise"; u.x = near - f * 8 + f * 16 * eOut(pt(0.28, 0.4)); u.y = y1; u.hop = 10 * pt(0.28, 0.4); k.fade = show(0.28, 0.44); }
    else if (s < 0.6) { k.pz = "spin"; u.facing = -f; u.x = far - f * 26 * eOut(pt(0.44, 0.56)); u.y = y1; u.hop = 24; k.fade = show(0.44, 0.6); }
    else if (s < 0.78) { k.pz = "dive"; const p = pt(0.62, 0.74); u.x = mix(near - f * 4, behind(t, f, 12), p); u.y = y1; u.hop = 92 * (1 - p * p); k.fade = show(0.6, 0.78); }
    else if (s < 0.98) { k.pz = "land"; u.x = far + f * 4 * eOut(pt(0.8, 0.95)); u.y = y1; k.fade = pt(0.8, 0.86); }
    else if (s < 1.42) { k.pz = "sheath"; u.x = far + f * 4; u.y = y1; k.fade = 1 - pt(1.34, 1.42); }
    else { k.pz = "sheath"; k.fade = pt(1.46, 1.54); }
    k.lift = 20 * eOut(pt(0.32, 0.5)) * (1 - pt(HIT_M - 0.06, HIT_M));
    if (at(0.04)) addFx({ k: "gather", x: u.hx, y: u.hy - 30 * z, col, dur: 0.22 });
    if (at(0.2)) addFx({ k: "vanish", x: u.x, y: u.y, dur: 0.36 });
    if (at(0.29) || at(0.45) || at(0.65)) SND.play("swing");
    if (at(HIT_M - 0.2)) SND.play("sheath");   // click, and the wound opens
    if (at(0.34)) k.mark("moonHit", { a: -1.1, s: 0.9, col });
    if (at(0.5)) k.mark("moonHit", { a: 0.5, s: 0.9, col });
    if (at(0.7)) { k.mark("moonHit", { a: 0, s: 1.1, col }); addFx({ k: "crack", x: t.x, y: t.y, col, dur: 0.4 }); }
    if (at(0.76)) addFx({ k: "inkLine", x1: near - f * 40, y1: ty, x2: far + f * 20, y2: ty, col, dur: 0.34 });
    if (at(1.02)) addFx({ k: "glint", x: u.x + f * 4 * z, y: u.y - 36 * z, dur: 0.18 });
    if (at(HIT_M)) { thud("cut", t); addFx({ k: "shadowCut", x: t.x, y: ty, dur: 0.6 }); addFx({ k: "moonFall", x: t.x, y: t.y, h: 36 * usc(t), dir: f, col, dur: 0.42 }); B.shake = Math.max(B.shake, 0.3); }
    if (at(1.36)) addFx({ k: "vanish", x: u.x, y: u.y, dur: 0.34 });
    if (at(1.44)) addFx({ k: "vanish", x: u.hx, y: u.hy, dur: 0.26 });
  } },
  // the fan gathers the fire above his head and one swing sends it over the whole field
  kagari: { dur: 1.6, hit: 0.92, ghosts: ["turn"], run(u, t, k) {
    const { s, f, at, pt, z } = k, x1 = u.hx + f * 22;
    if (s < 0.5) { k.pz = "ult"; u.x = u.hx - f * 8 * eOut(pt(0, 0.4)); u.hop = 20 * eOut(pt(0.06, 0.46)); }
    else if (s < 0.68) { k.pz = "atk"; const p = pt(0.5, 0.66); u.tw = Math.cos(p * Math.PI * 2); u.x = mix(u.hx - f * 8, x1, p); u.hop = 20 * (1 - p * p); }
    else if (s < 1.3) { k.pz = "atk"; u.x = x1 + f * 10 * eOut(pt(0.68, 0.9)); }
    else { k.pz = "win"; k.home(x1 + f * 10, u.hy, 1.3, 10); }
    if (at(0.04)) addFx({ k: "gather", x: u.hx - f * 8, y: u.hy - 66 * z - 6, col: "#ff8a2a", dur: 0.26 });
    if (at(0.28)) { addFx({ k: "gather", x: u.hx - f * 8, y: u.hy - 66 * z - 18, col: "#ffd23a", dur: 0.24 }); addFx({ k: "firePillar", x: u.x, y: u.hy, s: 0.5, under: 1, dur: 0.5 }); }
    if (at(0.6)) { SND.play("flame"); addFx({ k: "fanWave", x: u.x + f * 14, y: u.hy - 42, dir: f, dur: 0.95 }); addFx({ k: "crack", x: x1, y: u.hy, col: "#ff7a1e", dur: 0.4 }); B.shake = Math.max(B.shake, 0.25); }
  } },
  // slams the shield down in front of his friends and a wall of light rises before each of them
  iwao: { dur: 1.6, hit: 0.66, ghosts: [], run(u, t, k) {
    const { s, f, at, pt, z } = k, x1 = u.hx + f * 16, col = "#3fe0d0";
    if (s < 0.14) { k.pz = "smash"; u.sq = 0.4 * pt(0, 0.14); }
    else if (s < 0.6) { k.pz = "lift"; u.x = mix(u.hx, x1, eOut(pt(0.14, 0.5))); u.hop = 14 * eOut(pt(0.16, 0.46)); }
    else if (s < 1.34) { k.pz = "smash"; u.x = x1; u.hop = 14 * (1 - pt(0.6, 0.66)); }
    else k.home(x1, u.hy, 1.34, 8);
    if (at(0.24)) addFx({ k: "gather", x: u.hx + f * 14, y: u.hy - 100 * z, col, dur: 0.34 });
    if (at(0.5)) addFx({ k: "glint", x: x1 + f * 8 * z, y: u.hy - 112 * z, dur: 0.16 });
    if (at(0.66)) { SND.play("shield"); SND.play("quake"); addFx({ k: "stomp", x: x1 + f * 12, y: u.hy, dur: 0.8 }); addFx({ k: "crack", x: x1 + f * 12, y: u.hy, col, s: 1.7, dur: 0.7 }); B.shake = Math.max(B.shake, 0.38); }
  } },
  // rises among her fireflies and sends them all to the friend who needs them
  hotaru: { dur: 1.65, hit: 1, ghosts: [], run(u, t, k) {
    const { s, f, at, pt, z } = k, col = "#b8f04a";
    k.pz = s < 0.92 ? "ult" : s < 1.2 ? "atk" : "win"; u.hop = (24 * eOut(pt(0.05, 0.5)) + 2 * Math.sin(s * 8) * pt(0.1, 0.4)) * (1 - pt(1.2, 1.55));
    if (t !== u) k.lift = 9 * Math.sin(Math.PI * pt(0.9, 1.45));
    if (at(0.02)) addFx({ k: "gather", x: u.hx, y: u.hy - 50 * z, col, dur: 0.3 });
    if (at(0.2)) { addFx({ k: "lotus", x: u.hx, y: u.hy, dur: 1, under: 1 }); addFx({ k: "gather", x: u.hx, y: u.hy - 66 * z, col: "#e8ff9a", dur: 0.26 }); }
    if (at(0.36)) { SND.play("chime"); addFx({ k: "swarm", x: u.hx, y: u.hy - 92 * z, to: [[t.x, t.y]], dur: 1.2 }); }
    if (at(0.86)) addFx({ k: "lotus", under: 1, x: t.x, y: t.y, dur: 0.75 });
    if (at(1)) { addFx({ k: "lightPillar", x: t.x, y: t.y, dur: 0.6 }); addFx({ k: "lightPop", x: t.x, y: t.y - 36 * usc(t), dur: 0.4 }); }
  } },
  // three kunai from above, currents between them, and the storm comes down into the cage
  shiden: { dur: 1.65, hit: 1.08, ghosts: ["rise"], run(u, t, k) {
    const { s, f, at, pt, z, near, y1, ty } = k, up = 104, x = behind(t, f, -46), pin = [[-34, 4], [34, 4], [0, -16]].map(([a, b]) => [t.x + a * f, t.y + b]);
    if (s < 0.24) { k.pz = "crouch"; u.sq = 0.4 * pt(0.06, 0.2); k.fade = 1 - pt(0.18, 0.24); }
    else if (s < 0.7) { k.pz = s < 0.34 ? "rise" : "throw"; u.x = x - f * 8 * pt(0.34, 0.66); u.y = y1; u.hop = up + 6 * Math.sin(Math.PI * pt(0.24, 0.66)); k.fade = Math.min(pt(0.24, 0.29), 1 - pt(0.64, 0.7)); }
    else if (s < 1.38) { k.pz = s < 0.82 ? "crouch" : "done"; u.x = near - f * 34; u.y = y1; u.facing = s < 0.82 ? f : -f; k.fade = Math.min(pt(0.7, 0.75), 1 - pt(1.3, 1.38)); }
    else { k.pz = "crouch"; k.fade = pt(1.42, 1.5); }
    if (at(0.18) || at(1.32)) addFx({ k: "vanish", x: u.x, y: u.y, dur: 0.32 });
    if (at(0.24)) addFx({ k: "vanish", x, y: y1 - up, dur: 0.16 });
    if (at(1.4)) addFx({ k: "vanish", x: u.hx, y: u.hy, dur: 0.24 });
    for (let i = 0; i < 3; i++) {
      if (at(0.36 + i * 0.09)) { SND.play("kunai"); addFx({ k: "fly", what: "kunai", s: 0.8, x1: x + f * 24, y1: y1 - up - 40 * z, x2: pin[i][0], y2: pin[i][1], bow: 0, dur: 0.12 }); }
      if (at(0.48 + i * 0.09)) { addFx({ k: "crack", x: pin[i][0], y: pin[i][1], col: "#9a5aff", s: 0.45, dur: 0.3 }); addFx({ k: "stake", x: pin[i][0], y: pin[i][1], dur: 1.1 - 0.42 - i * 0.09 }); }
      if (at(0.76 + i * 0.05)) { const [a, b] = [pin[i], pin[(i + 1) % 3]]; if (!i) SND.play("zap"); addFx({ k: "arc", x1: a[0], y1: a[1] - 14, x2: b[0], y2: b[1] - 14, s: 0.45, dur: 0.36 }); }
    }
    if (at(0.8)) { t.flash = 0.08; t.hurtT = 0.4; }
    if (at(1.08)) { SND.play("thunder"); addFx({ k: "strike", x: t.x, y: t.y, dur: 0.5 }); addFx({ k: "crack", x: t.x, y: t.y, col: "#9a5aff", s: 1.3, dur: 0.5 }); addFx({ k: "arc", x1: t.x - 60, y1: t.y - 8, x2: t.x + 60, y2: t.y - 8, s: 0.5, dur: 0.4 }); B.shake = Math.max(B.shake, 0.35); }
  } },
  // spins up the wind and lets go of two blades of air
  renji: { dur: 1.6, hit: 0.8, ghosts: ["wheel", "pass"], run(u, t, k) {
    const { s, f, at, pt, z } = k, T = u.lunge.on, x1 = u.hx + f * 24, col = "#58c4ee", y = u.hy - 40 * z;
    if (s < 0.18) { k.pz = "land"; u.x = u.hx - f * 8 * eOut(pt(0, 0.16)); u.sq = 0.4 * pt(0.06, 0.18); }
    else if (s < 0.56) { k.pz = "wheel"; const p = pt(0.18, 0.56); u.x = mix(u.hx - f * 8, x1, p); u.hop = 46 * Math.sin(Math.PI * p); u.rot = eOut(p) * Math.PI * 4; }
    else if (s < 1) { k.pz = "pass"; u.x = x1 + f * (s < 0.72 ? 8 * eOut(pt(0.58, 0.66)) : 8 + 8 * eOut(pt(0.72, 0.8))); }
    else if (s < 1.34) { k.pz = "win"; u.x = x1 + f * 16; }
    else { k.pz = "run"; u.facing = -f; k.home(x1 + f * 16, u.hy, 1.34, 0, 1); }
    if (at(0.08)) addFx({ k: "gather", x: u.hx, y: u.hy - 40 * z, col, dur: 0.2 });
    if (at(0.24)) { SND.play("wind"); addFx({ k: "tornado", x: x1 - f * 14, y: u.hy + 6, s: 0.5, under: 1, dur: 0.55 }); }
    T.forEach((e, i) => {
      const a = 0.6 + i * 0.14, ey = e.y - 36 * usc(e);
      if (at(a)) { SND.play("swing"); addFx({ k: "fly", what: "blade", x1: x1 + f * 30, y1: y, x2: e.x, y2: ey, bow: 0, dur: 0.2 }); }
      if (at(a + 0.2)) { thud("cut", e); addFx({ k: "gale", x: e.x, y: ey, dir: f, a: i ? 0.5 : -0.5, dur: 0.4 }); addFx({ k: "moonHit", x: e.x, y: ey, dir: f, a: i ? 0.6 : -0.6, s: 1, col, dur: 0.36 }); addFx({ k: "crack", x: e.x, y: e.y, col, dur: 0.45 }); }
      if (e !== t) k.air(e, 20 * Math.sin(Math.PI * pt(a + 0.2, a + 0.6))); else k.lift = 20 * Math.sin(Math.PI * pt(a + 0.2, a + 0.6));
    });
  } },
  // turns above the ice, needles first, then the great lance that freezes
  yuki: { dur: 1.7, hit: 1.06, ghosts: ["twirl"], run(u, t, k) {
    const { s, f, at, pt, z, ty } = k, hx = u.hx + f * 30 * z, hy = u.hy - 96 * z, col = "#6cd0ff";
    k.pz = s < 0.44 ? "twirl" : s < 0.9 ? "aim" : s < 1.36 ? "cast" : "win"; if (s < 0.44) u.tw = Math.cos(eOut(pt(0.06, 0.44)) * Math.PI * 4);
    u.hop = 34 * eOut(pt(0.06, 0.44)) * (1 - pt(1.2, 1.5) ** 2); u.x = u.hx + f * (8 * eOut(pt(0.92, 1)) - 6 * pt(0.6, 0.9)) * (1 - pt(1.4, 1.65));
    k.lift = 14 * eOut(pt(0.62, 0.8)) * (1 - pt(1, 1.06));
    if (at(0.03)) addFx({ k: "gather", x: u.hx, y: u.hy - 44 * z, col, dur: 0.28 });
    if (at(0.12)) { SND.play("frost", 0.7); addFx({ k: "iceSpikes", x: u.hx, y: u.hy + 4, s: 0.42, dur: 1.1 }); }
    for (let i = 0; i < 3; i++) {
      if (at(0.46 + i * 0.1)) { SND.play("kunai"); addFx({ k: "fly", what: "lance", s: 0.5, x1: hx - f * (24 - i * 24), y1: hy - 16 + i * 16, x2: t.x, y2: ty + (i - 1) * 12, bow: 0, dur: 0.14 }); }
      if (at(0.6 + i * 0.1)) k.mark("iceBreak", { s: 0.75, dur: 0.3 }, "shatter");
    }
    if (at(0.72)) addFx({ k: "gather", x: u.hx, y: hy - 12 * z, col: "#e8f8ff", dur: 0.2 });
    if (at(0.92)) { SND.play("kunai"); addFx({ k: "fly", what: "lance", s: 1.5, x1: hx, y1: hy, x2: t.x, y2: ty, bow: 0, dur: 0.14 }); }
    if (at(1.06)) { SND.play("frost"); SND.play("shatter"); addFx({ k: "iceSpikes", x: t.x, y: t.y, s: Math.min(1, usc(t) / BS * 0.72), dur: 0.75 }); addFx({ k: "iceBreak", x: t.x, y: ty, s: 1.4, dur: 0.45 }); addFx({ k: "crack", x: t.x, y: t.y, col, s: 1.4, dur: 0.5 }); B.shake = Math.max(B.shake, 0.32); }
  } },
  // charges the arm until it glows; the fist drags the target along and blows up
  goro: { dur: 1.7, hit: 1.1, ghosts: [], run(u, t, k) {
    const { s, f, at, pt, z, ty } = k, col = "#ff9a3a", ax = u.hx - f * (12 + 20 * z), ay = u.hy - 48 * z, x2 = t.x + 26 * f;
    if (s < 0.6) { k.pz = "wind"; u.x = u.hx - f * 12 * eOut(pt(0, 0.5)) + Math.sin(s * 90) * 1.6 * pt(0.2, 0.6); u.sq = 0.6 * pt(0.3, 0.6); }
    else if (s < 1.24) { k.pz = "rocket"; u.x = u.hx - f * 12 + f * 22 * eOut(pt(0.6, 0.66)) - f * 26 * eOut(pt(0.66, 0.95)); u.hop = 5 * Math.sin(Math.PI * pt(0.6, 0.72)); }
    else { k.pz = "win"; u.x = mix(u.hx - f * 16, u.hx, pt(1.24, 1.4)); u.hop = 8 * Math.sin(Math.PI * pt(1.24, 1.42)); }
    k.push = 26 * eOut(pt(0.86, 1.08)) * (1 - eOut(pt(1.3, 1.6))); k.lift = 10 * pt(0.86, 1.06) + 26 * Math.sin(Math.PI * pt(1.1, 1.5)) - 10 * pt(1.1, 1.3);
    for (const [a, c] of [[0.06, col], [0.24, "#ff7a1e"], [0.42, "#ffe08a"]]) if (at(a)) addFx({ k: "gather", x: ax, y: ay, col: c, dur: 0.2 });
    if (at(0.3)) SND.play("jet");
    if (at(0.62)) { SND.play("jet"); addFx({ k: "fireBoom", x: u.hx + f * 40 * z, y: ay - 6, s: 0.8, dur: 0.3 }); addFx({ k: "crack", x: u.hx - f * 10, y: u.hy, col, s: 0.9, dur: 0.4 }); addFx({ k: "fly", what: "fist", s: 1.1, x1: u.hx + f * 46 * z, y1: ay - 6, x2: t.x - f * 10, y2: ty, bow: 0, dur: 0.24 }); B.shake = Math.max(B.shake, 0.22); }
    if (at(0.86)) { k.mark("bash", { col, s: 0.7, dur: 0.24 }, "punch"); addFx({ k: "fly", what: "fist", s: 1.1, x1: t.x - f * 10, y1: ty, x2: x2 - f * 10, y2: ty - 8, bow: 0, dur: 0.24 }); }
    if (at(0.98)) k.mark("bash", { x: t.x + f * 16, col, s: 0.6, dur: 0.2 }, "punch");
    if (at(1.1)) { SND.play("boom"); addFx({ k: "fireBoom", x: x2, y: ty - 8, s: 1.6, dur: 0.5 }); addFx({ k: "crack", x: x2, y: t.y, col, s: 1.5, dur: 0.5 }); B.shake = Math.max(B.shake, 0.42); }
  } },
};
const HIT_M = SKILL_FX.miku.hit;
const behind = (t, f, d) => t.x + f * d;   // d behind the target
const settle = u => { const t = u.strikeT; t.hop = t.push = 0; for (const e of u.lunge.up || []) e.hop = 0; };   // everyone back on the ground
// plays a skill: `deal` is what it does to the fight, `on` = everyone who has to stay on the screen
function scene(u, t, name, deal, on = [t]) {
  const C = SKILL_FX[u.kind]; castLabel(u, name); if (t.x !== u.x) u.facing = t.x > u.x ? 1 : -1; u.strikeT = t;
  u.lunge = { tx: t.x - u.facing * 36, ty: t.y, t: 0, f: u.facing, cut: C, deal, on }; B.wait = C.dur + 0.05;
}
function combo(u, dt) {
  const G = u.lunge, C = G.cut, END = C.dur || CUT_S, HIT = C.hit || CUT_HIT, f = G.f, t = u.strikeT, a = G.t, s = G.t = Math.min(END, a + dt), pt = (x, y) => Math.max(0, Math.min(1, (s - x) / (y - x)));
  const near = G.tx - f * 6, y1 = G.ty + 1, ty = t.y - 36 * usc(t), big = t.boss || t.kind === "colossus";
  const cry = HIT - (G.deal ? 0.5 : 0.14); if (a < cry && s >= cry) SND.voice(u.kind, G.deal ? "skill" : "atk");   // the shout leads the blow
  if (!a) {   // zoom in, but only as far as both fighters stay on the screen
    const xs = [u.hx, ...(G.on || [t]).map(e => e.x)], l = Math.min(...xs), h = Math.max(...xs), z = Math.min(B.speed > 1 ? 0.1 : 0.2, (B.W - 80) / Math.max(1, h - l) - 1);
    if (z > 0.02) B.cam = { x: Math.max((h * (1 + z) - B.W + 40) / z, Math.min((l * (1 + z) - 40) / z, (u.hx + t.x) / 2 + f * 20)), y: G.ty - 46, k: z, dur: (END - 0.08) / B.speed, t: 0, hold: 1 };
    B.dim = { t: 0, dur: END - 0.2, a: G.on ? 0.58 : 0.42, on: new Set(B.units), who: new Set() };
  }
  u.x = u.hx; u.y = u.hy; u.hop = u.rot = 0; u.tw = 1; u.facing = f;
  const k = { s, f, pt, z: usc(u), near, far: Math.max(26, Math.min(B.W - 26, G.tx + f * 84)), y1, ty, at: v => a < v && s >= v, pz: null, lift: 0, push: 0, fade: 1,
    go(from, to, y, p) { u.x = mix(from, to, p); u.y = mix(u.hy, y, p); },
    home(x, y, from, hop, back) { const p = pt(from, END); u.x = mix(x, u.hx, back ? eOut(p) : p); u.y = mix(y, u.hy, p); u.hop = Math.sin(p * Math.PI) * hop; },
    air(e, h) { e.hop = e.hp > 0 ? h * (e.boss || e.kind === "colossus" ? 0.1 : 1) : 0; (G.up ||= new Set()).add(e); },
    mark(fx, o, snd = "cut") { if (snd) thud(snd, t); t.flash = 0.08; t.hurtT = 0.4; t.sq = 0.8; B.hs = Math.max(B.hs || 0, 0.04 / B.speed); addFx({ k: fx, x: t.x, y: ty - (t.hop || 0), dir: u.facing, dur: 0.36, ...o }); } };
  C.run(u, t, k); G.pz = k.pz; u.fade = k.fade;
  if (k.at(HIT)) { if (G.deal) G.deal(); else { strike(u); t.kb = C.kb; } B.hs = Math.max(B.hs || 0, 0.11 / B.speed); B.shake = Math.max(B.shake, 0.2); }
  // the target hangs in the air between the hits; the heavy ones only shake
  if (t !== u) t.hop = t.hp > 0 ? k.lift * (big ? 0.1 : 1) : 0;
  if (t !== u) t.push = t.hp > 0 && !big ? k.push * f : 0;
  if (dt > 0 && !u.ghosts?.some(g => g.a < 0.035) && (C.ghosts.includes(k.pz) || C.ghosts.includes("turn") && u.tw < 0.9)) (u.ghosts ||= []).push({ x: u.x, y: u.y - u.hop, a: 0, pz: k.pz, f: u.facing * u.tw, rot: u.rot });
  if (s >= END) { settle(u); u.x = u.hx; u.y = u.hy; u.hop = u.rot = 0; u.tw = u.fade = 1; u.facing = f; u.anim = -1; u.lunge = null; }
}
function updUnit(u, dt) {
  u.t += dt;
  if (u.sq > 0) u.sq -= dt * 5;
  if (u.warn > 0) u.warn -= dt;
  if (u.hurtT > 0) u.hurtT -= dt;
  if (u.ghosts) u.ghosts = u.ghosts.filter(g => (g.a += dt) < 0.2);
  // the white "lost HP" chunk waits a moment, then melts down to the real HP
  if (u.lag === undefined || u.hp >= u.lag) { u.lag = u.hp; u.lagT = 0; } else if ((u.lagT += dt) > 0.35) u.lag = Math.max(u.hp, u.lag - u.maxHp * 0.9 * dt);
  if (u.hp <= 0) {   // dissolve upward into motes of its element
    if (dt > 0 && u.deadT < 0.55) for (let i = 0; i < 2; i++) B.parts.push({ x: u.x + (Math.random() - 0.5) * 26 * usc(u), y: u.y - Math.random() * 64 * usc(u), vx: (Math.random() - 0.5) * 24, vy: -30 - Math.random() * 50, life: 0.8, t: 0, color: ELEM[ELEM_OF[u.kind]]?.col || "#e8e8f0", r: 1 + Math.random() * 1.8, g: -40 });
    const d0 = u.deadT; u.deadT += dt; if (d0 < 0.2 && u.deadT >= 0.2) { SND.play(["colossus", "titan", "orochi"].includes(u.kind) ? "quake" : "fall"); if (u.isHero) SND.voice(u.kind, "die"); } if (u.lunge?.cut) { settle(u); u.lunge = null; } return;   // killed by its own hit coming back
  }
  if (u.flash > 0) u.flash -= dt;
  if (u.kb > 0) u.kb -= dt * 4;
  if (u.anim >= 0 && !u.lunge?.cut) { const pr = u.anim; u.anim += dt / 0.45; if (pr < 0.38 && u.anim >= 0.38 && u.lunge && !BLOW[u.kind]) SND.play("swing"); if (pr < 0.5 && u.anim >= 0.5) strike(u); if (u.anim >= 1) u.anim = -1; }
  if (u.lunge?.cut) combo(u, dt);
  else if (u.lunge) {
    // wind up (step back and crouch), dash in leaving afterimages, hold for the hit, hop home
    const L = u.lunge; L.t += dt / 0.5; const p = Math.min(1, L.t);
    const k = p < 0.16 ? -0.12 * Math.sin(p / 0.16 * Math.PI / 2) : p < 0.34 ? -0.12 + 1.12 * (1 - Math.pow(1 - (p - 0.16) / 0.18, 3)) : p < 0.66 ? 1 : 1 - (p - 0.66) / 0.34;
    if (p < 0.16) u.sq = 0.6;
    if (p >= 0.16 && p < 0.34 && dt > 0) (u.ghosts ||= []).push({ x: u.x, y: u.y, a: 0 });
    u.x = u.hx + (L.tx - u.hx) * k; u.y = u.hy + (L.ty - u.hy) * k - (p > 0.66 ? Math.sin((p - 0.66) / 0.34 * Math.PI) * 14 : 0); u.walk = p > 0.66 && p < 1;
    if (L.t >= 1) { u.x = u.hx; u.y = u.hy; u.lunge = null; }
  } else if (u.anim < 0) u.facing = u.side === "p" ? 1 : -1;
}
function updateBattle(dt) {
  if (!B || B.paused) return;
  const raw = dt;
  // hit stop freezes the fight for a blink; the battle-ending blow plays in slow motion
  if (B.hs > 0) { B.hs -= raw; dt = 0; }
  if (B.slow > 0) { B.slow -= raw; dt *= 0.3; }
  if (B.cam && (B.cam.t += raw) >= B.cam.dur) B.cam = null;
  for (const m of B.amb) { m.y += m.vy * raw; m.x += (m.vx + Math.sin(B.time * 0.8 + m.ph) * 8) * raw; if (m.y < -10) m.y = B.H + 10; if (m.y > B.H + 10) m.y = -10; if (m.x < -10) m.x = B.W + 10; if (m.x > B.W + 10) m.x = -10; }
  dt *= B.speed;
  if (!B.over) B.time += dt;
  if (B.shake > 0) B.shake -= dt;
  if (B.link) B.link.t -= dt;
  if (B.dim && (B.dim.t += dt) > B.dim.dur) B.dim = null;
  if (B.cut && (B.cut.t += dt) > 0.9) B.cut = null;
  if (B.tot) B.tot.age += dt;
  if (B.imp && (B.imp.t += raw) > 0.32) B.imp = null;
  // run due timers after the list is rebuilt, so timers they add (an ult's delayed hit) are kept
  const due = []; B.timers = B.timers.filter(tm => (tm.t -= dt) > 0 || (due.push(tm), false));
  if (!B.over) for (const tm of due) tm.fn();
  for (const u of B.units) updUnit(u, dt);
  if (!B.over) { if (B.wait > 0) B.wait -= dt; else if (!B.projs.length && !B.timers.length) turnStep(); }
  B.projs = B.projs.filter(p => {
    const tg = p.tg; if (!tg || tg.hp <= 0) return false;
    const tx = tg.x, ty = tg.y - 34 * usc(tg), dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy);
    if (d < 12 || d <= p.speed * dt) { if (p.fn) p.fn(); else if (p.src) { dmg(p.src, tg, p.amt); onHit(p.src, tg); const h = SHOT_HIT[p.kind]; thud(p.kind === "fire" ? "boom" : p.kind === "ice" ? "shatter" : p.kind === "light" ? "chime" : "cut", tg, 0.8); if (h) addFx({ k: h[0], x: tx, y: ty, dur: h[1], col: h[2], a: Math.atan2(dy, dx) }); } return false; }
    const sp = p.speed * dt; p.x += dx / d * sp; p.y += dy / d * sp; p.t = (p.t || 0) + dt; return true;
  });
  B.fx = B.fx.filter(f => (f.t += dt) < f.dur);
  B.parts = B.parts.filter(p => { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.g ?? 160) * dt; return p.t < p.life; });
  B.texts = B.texts.filter(x => (x.t += dt) < 1);
  if (!B.over && !(B.net && B.net.step)) {
    const win = !eSide().length, lose = !pSide().length || B.round > B.maxRounds;
    if (win || lose) { B.over = true; B.win = win; B.endT = 0; B.slow = 0.9; if (B.lastHit) camPunch(B.lastHit.x, B.lastHit.y - 40, 0.12, 1.1); SND.play(win ? "win" : "lose"); if (!win && B.round > B.maxRounds) floatText(B.W / 2, B.H * 0.32, "Out of rounds", "#ff6b5b", 32); }
  } else if (B.over && (B.endT += dt / B.speed) > (B.endAt || 1.1) && $("bresult").hidden) endBattle(B.win);
  for (const el of document.querySelectorAll("#bheroes .hb")) {
    const u = B.units.find(x => x.isHero && x.side === "p" && x.kind === el.dataset.ult);
    el.querySelector(".hp .fill").style.width = (u.hp / u.maxHp * 100) + "%";
    el.querySelector(".ki .fill").style.width = u.energy + "%";
    const hp = Math.max(0, Math.ceil(u.hp)), hpEl = el.querySelector(".nm span"); if (hpEl.textContent !== String(hp)) hpEl.textContent = hp;
    el.classList.toggle("ready", u.hp > 0 && u.energy >= 100 && !B.over);
    el.classList.toggle("dead", u.hp <= 0);
    el.classList.toggle("cur", !!B.cur && B.cur === u);
  }
  const sk = $("bskill"), su = B.cur && B.cur.isHero && !B.auto && !B.over && !B.timers.length && B.wait <= 0 ? B.cur : null; sk.hidden = !su;
  if (su) { const txt = `${HEROES[su.kind].skills[0][0]} · ${SKILL_KI} Ki`; if (sk.txt !== txt) { sk.textContent = sk.txt = txt; sk.style.setProperty("--c", ELEM[ELEM_OF[su.kind]].col); } sk.disabled = !skillReady(su); }
  if (B.net && B.net.info) { const [t, c] = B.net.info(), el = $("bturn"); if (el.txt !== t) el.innerHTML = el.txt = t; if (el.className !== c) el.className = c; return setHTML($("btitle"), B.raid ? `${B.title} · Round ${Math.min(B.round, B.maxRounds)}/${B.maxRounds}` : `vs ${B.title} · Round ${Math.min(B.round, B.maxRounds)}`); }
  setHTML($("btitle"), `${B.title}${B.mode === "boss" ? ` · ${Math.round(Math.max(0, B.units.find(u => u.kind === "colossus").hp) / B.bossMax * 100)}%` : ""} · Round ${Math.min(B.round, B.maxRounds)}/${B.maxRounds}`);
}

// which drawn pose a hero shows right now (null = the standing sprite)
const turn = (c, a) => { c.translate(0, -32); c.rotate(a); c.translate(0, 32); };   // somersault round the body
const heroPose = u => u.kind === "orochi" && u.hp > 0 ? (u.anim >= 0.12 && u.anim < 0.9 ? "atk" : u.hurtT > 0 ? "hurt" : null) : !u.isHero || u.hp <= 0 ? null : u.ch ? u.ch.pose : u.pz ? u.pz : B.dim && B.dim.who.has(u) && B.dim.t < B.dim.dur - 0.3 ? "ult"
  : u.lunge?.cut ? u.lunge.pz : u.anim >= 0.18 && u.anim < 0.85 ? "atk" : u.hurtT > 0 ? "hurt" : null;
// the painted background, scaled to the screen once: scaling it every frame halves the frame rate on a big screen
let bgCache = null;
function scaledBg(bg) {
  const w = bc.width, h = bc.height; if (bgCache && bgCache.src === bg.src && bgCache.width === w && bgCache.height === h) return bgCache;
  const k = Math.max(w / bg.naturalWidth, h / bg.naturalHeight), bw = bg.naturalWidth * k, bh = bg.naturalHeight * k, cv = Object.assign(document.createElement("canvas"), { width: w, height: h, src: bg.src }), x = cv.getContext("2d");
  x.imageSmoothingQuality = "high"; x.drawImage(bg, (w - bw) / 2, (h - bh) / 2, bw, bh); return bgCache = cv;
}
function drawBattle() {
  CHEER.frame();
  const c = bc.getContext("2d"), { W, H } = B; c.imageSmoothingQuality = "high";
  c.setTransform(B.dpr, 0, 0, B.dpr, 0, 0);
  if (B.cam) { const { t, dur, k, hold } = B.cam, e = v => v * v * (3 - 2 * v), s = 1 + k * (hold ? e(Math.min(1, t / dur * 4, (dur - t) / dur * 4)) : Math.sin(Math.PI * t / dur)); c.translate(B.cam.x, B.cam.y); c.scale(s, s); c.translate(-B.cam.x, -B.cam.y); }
  if (B.shake > 0) { const a = Math.min(1, B.shake / 0.3) * 9; c.translate((Math.random() - 0.5) * a + (B.shakeDir || 0) * a * 0.4, (Math.random() - 0.5) * a * 0.7); }
  if (B.over && B.look) { const { x, y, z, dx, dy } = B.look; c.translate(x + dx, y + dy); c.scale(1 + z, 1 + z); c.translate(-x, -y); }
  const arena = inArena(), zone = B.raid ? "ash" : regionOf(campOf(B.stage || 1)).key, valley = zone === "valley";
  const bg = ART.BG[arena ? "arena" : zone], painted = bg.complete && bg.naturalWidth > 0;
  if (painted) { if (B.cam) c.imageSmoothingQuality = "low"; c.drawImage(scaledBg(bg), 0, 0, W, H); c.imageSmoothingQuality = "high"; } else {   // zooming resamples the whole picture, high quality is too slow for that
  const sky = c.createLinearGradient(0, 0, 0, B.gTop); sky.addColorStop(0, arena ? "#10141e" : valley ? "#0e1410" : "#1e1012"); sky.addColorStop(1, arena ? "#3a4a6a" : valley ? "#3a5a2a" : "#8a4a2a");
  c.fillStyle = sky; c.fillRect(-10, -10, W + 20, B.gTop + 10);
  c.fillStyle = arena ? "#9ab0ff22" : valley ? "#b0ff9044" : "#e0905044"; c.beginPath(); c.arc(W * 0.72, B.gTop * 0.55, 34, 0, ART.TAU); c.fill();
  for (const b of B.sky) {
    const x = b.x * W, w = b.w * W, h = b.h * H; c.fillStyle = arena ? "#1a1e2a" : "#2a1c18";
    c.beginPath(); c.moveTo(x, B.gTop); c.lineTo(x, B.gTop - h); c.lineTo(x + w * b.cut, B.gTop - h + 12); c.lineTo(x + w, B.gTop - h * 0.8); c.lineTo(x + w, B.gTop); c.fill();
    c.fillStyle = "#ffb05a33"; for (let yy = B.gTop - h + 18; yy < B.gTop - 6; yy += 12) c.fillRect(x + 4, yy, 3, 4);
  }
  const gr = c.createLinearGradient(0, B.gTop, 0, H); gr.addColorStop(0, arena ? "#4a4440" : valley ? "#34402a" : "#5a4532"); gr.addColorStop(1, "#2a2018");
  c.fillStyle = gr; c.fillRect(-10, B.gTop, W + 20, H - B.gTop + 10);
  if (arena) { c.strokeStyle = "#ffffff22"; c.lineWidth = 3; c.beginPath(); c.ellipse(W / 2, (B.gTop + B.gBot) / 2 + 20, W * 0.45, (B.gBot - B.gTop) * 0.45, 0, 0, ART.TAU); c.stroke(); }
  }
  if (valley) { for (let i = 0; i < 4; i++) { const mx = ((B.time * 12 + i * 260) % (W + 400)) - 200, my = B.gTop + 20 + i * (B.gBot - B.gTop) / 4;
    const mg = c.createRadialGradient(mx, my, 10, mx, my, 160); mg.addColorStop(0, "#d8fff422"); mg.addColorStop(1, "#d8fff400"); c.fillStyle = mg; c.fillRect(mx - 160, my - 160, 320, 320); } }
  if (!painted) c.fillStyle = valley ? "#26301e" : "#3a2c20"; if (!painted) for (const d of B.debris) { c.beginPath(); c.ellipse(d.x * W, B.gTop + d.y * (H - B.gTop - 120), d.r * 2, d.r, 0, 0, ART.TAU); c.fill(); }
  { const col = arena ? "#ffc8dc" : valley ? "#b8ffe8" : zone === "snow" ? "#e8f6ff" : "#ffd08a"; c.save(); c.globalCompositeOperation = "lighter";
    for (const m of B.amb) { c.globalAlpha = 0.35 + 0.35 * Math.sin(B.time * 2 + m.ph); ART.glowDot(c, m.x, m.y, m.r, col); } c.restore(); }
  if (B.dim) { const d = B.dim; c.fillStyle = `rgba(4,5,10,${(d.a || 0.6) * Math.max(0, Math.min(1, d.t / 0.25, (d.dur - d.t) / 0.4))})`; c.fillRect(-20, -20, W + 40, H + 40); }
  CHEER.under(c); GROUND.draw(c);
  if (B.cur && !B.over) {
    GROUND.ring(c, B.cur, "#ffc93c", 1, 2.5);
    for (const t of validTargets(B.cur)) GROUND.ring(c, t, "#ff4a4a", 0.6 + 0.35 * Math.sin(B.time * 6), 2);
    c.font = "700 14px 'Zen Kaku Gothic New', Mulish, sans-serif"; c.textAlign = "center"; 
    const tip = S.stage < 5 && (B.units.some(u => u.side === "p" && u.isHero && u.hp > 0 && u.energy >= 100) ? " or a glowing card for its ult" : B.cur.energy >= 30 ? " or use the skill below" : "") || S.stage < 9 && !isPC() && ", hold it for info", my = (B.orderY || 88) + 34, msg = pcWords(`${HEROES[B.cur.kind].name}: tap a target${tip || ""}`), mw = c.measureText(msg).width + 28; c.fillStyle = "#182046e0"; c.beginPath(); c.roundRect(W / 2 - mw / 2, my, mw, 28, 10); c.fill(); c.fillStyle = "#ffd98a"; c.fillText(msg, W / 2, my + 19);
  }
  for (const sd of ["p", "e"]) if (B.st[sd].seal > 0) for (const u of B.units.filter(x => x.side === sd && x.hp > 0)) { c.fillStyle = "#ffd76a33"; c.beginPath(); c.ellipse(u.x, u.y, 22, 8, 0, 0, ART.TAU); c.fill(); }
  for (const f of B.fx) if (f.under) { c.save(); VFX[f.k](c, f, f.t, f.t / f.dur); c.restore(); }
  for (const u of B.units) if (u.overdrive && u.hp > 0) VFX.aura(c, u, u.t);
  for (const u of B.units) if (u.ghosts) for (const g of u.ghosts) {
    c.save(); c.globalAlpha = 0.35 * (1 - g.a / 0.2); c.translate(g.x, g.y); if (g.rot) turn(c, g.rot * u.facing); c.scale((g.f || u.facing) * usc(u), usc(u));
    ART.unit(c, u.art || u.kind, { t: u.t, walk: false, atk: u.anim, pose: g.pz || heroPose(u) || "atk" }); c.restore();
  }
  IDLE.frame();
  for (const u of [...B.units].sort((a, b) => a.y - b.y)) {
    if (u.hp <= 0 && u.deadT > 0.6) continue;
    const hop = u.ch ? u.ch.hop : u.hop || 0;   // cheers, jumps and launches
    const sc = usc(u), st = B.st[u.side];
    c.save(); c.translate(u.x + (u.push || 0) + (u.kb > 0 ? u.kbDir * 10 * u.kb : 0), u.y - hop);
    c.globalAlpha = u.hp <= 0 ? Math.max(0, 1 - u.deadT / 0.6) : u.fade ?? 1;
    c.translate(0, hop);
    if (u.kind === "iwao" && st.taunt > 0) { c.strokeStyle = "#ff5a3c"; c.lineWidth = 2; c.beginPath(); c.ellipse(0, 0, 26, 10, 0, 0, ART.TAU); c.stroke(); }
    c.translate(0, -hop);
    c.save();
    // dying: flare white and swell while fading out; alive: breathe when idle, squash when hit
    const sq = Math.max(0, u.sq || 0) * 0.1, die = u.hp <= 0 ? 1 + u.deadT * 0.4 : 1;
    if (u.ch) { if (u.ch.rot) turn(c, u.ch.rot * u.facing); c.scale(u.ch.sx, u.ch.sy); } else if (u.rot) turn(c, u.rot * u.facing);
    c.scale(u.facing * sc * (1 + sq) * die * (u.lunge?.cut ? u.tw ?? 1 : 1), sc * (1 - sq) * die);
    if (u.hp <= 0) c.filter = "brightness(3)"; else if (u.flash > 0) c.filter = "brightness(2.2)"; else if (B.dim && !B.dim.on.has(u)) c.filter = "brightness(0.45)";
    const glow = u.kind === "miku" && st.seal > 0;
    if (!IDLE.draw(c, u, glow)) ART.unit(c, u.art || u.kind, { t: u.t, walk: u.walk, atk: u.anim, glow, pose: heroPose(u) });
    c.filter = "none";
    c.restore(); GROUND.dirt(c, u, sc); IDLE.motes(c, u, sc);
    if (st.shield > 0 && u.hp > 0) { c.strokeStyle = "#6ab8ffaa"; c.fillStyle = "#6ab8ff1a"; c.lineWidth = 1.5; c.beginPath(); c.ellipse(0, -32 * sc, 22 * sc, 38 * sc, 0, 0, ART.TAU); c.fill(); c.stroke(); }
    if (u.hp > 0 && !u.ch) {
      const top = -72 * sc - 6, w = isTroop(u) ? 22 : u.boss ? 64 : 44;
      const pill = (y, h, v, col) => { if (v <= 0) return; c.fillStyle = col; c.beginPath(); c.roundRect(-w / 2, y, Math.max(h, w * Math.min(1, v)), h, h / 2); c.fill(); };
      c.fillStyle = "#101635d9"; c.beginPath(); c.roundRect(-w / 2 - 1.5, top - 1.5, w + 3, u.isHero ? 12 : 8, 4); c.fill();
      pill(top, 5, u.lag / u.maxHp, "#fff4d8"); pill(top, 5, u.hp / u.maxHp, u.side === "p" ? "#5fd36e" : "#e8483a");
      if (u.isHero) pill(top + 6, 3, u.energy / 100, u.energy >= 100 ? "#ffd76a" : "#3fe0d0");
      c.textAlign = "center";
      const signs = HUD.states(c, u, top - 10);
      if (u.tMax) { const pw = w / u.tMax; for (let i = 0; i < u.tMax; i++) { c.fillStyle = i < u.tough ? "#e8f4ff" : "#ffffff26"; c.fillRect(-w / 2 + i * pw + 0.5, top + (u.isHero ? 12 : 8), pw - 1, 2.5); } }
      HUD.forecast(c, u, top - (signs ? 28 : 13), w, top);
      if (u.frozen) { c.fillStyle = "#bdefff40"; c.strokeStyle = "#bdefffaa"; c.beginPath(); c.ellipse(0, -32 * usc(u), 20 * usc(u), 36 * usc(u), 0, 0, ART.TAU); c.fill(); c.stroke(); }
      if (u.warn > 0) {   // enemy is about to hit this one: a closing red reticle
        const r = 20 * sc * (1 + u.warn * 0.8); c.save(); c.translate(0, -34 * sc); c.strokeStyle = "#ff3b3b"; c.lineWidth = 2.5; c.shadowColor = "#ff0000"; c.shadowBlur = 8;
        c.rotate(B.time * 4); for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(0, 0, r, i * 1.571 + 0.25, i * 1.571 + 1.32); c.stroke(); } c.restore();
        c.font = `900 18px ${BFONT}`; c.fillStyle = "#ff3b3b"; c.fillText("!", 0, top - 8);
      }
    }
    c.restore();
  }
  for (const p of B.projs) { c.save(); c.translate(p.x, p.y); c.rotate(Math.atan2(p.tg.y - 34 * usc(p.tg) - p.y, p.tg.x - p.x)); VFX.shot[p.kind](c, p, p.t || 0); c.restore(); }
  for (const f of B.fx) {
    const k = f.t / f.dur; if (f.under) continue;
    c.save(); if (VFX[f.k]) { VFX[f.k](c, f, f.t, k); c.restore(); continue; }
    c.globalAlpha = 1 - k;
    if (f.k === "ring") { c.strokeStyle = f.col; c.lineWidth = 3; c.beginPath(); c.ellipse(f.x, f.y - 20, f.r * k + 8, (f.r * k + 8) * 0.5, 0, 0, ART.TAU); c.stroke(); }
    else if (f.k === "imp") {   // element hit spark at the contact point
      const r = 10 + k * 26, x = f.x, y = f.y; c.strokeStyle = c.fillStyle = ELEM[f.el].col; c.lineWidth = 2.5 * (1 - k) + 0.5; c.globalCompositeOperation = "lighter";
      const ray = a => { c.beginPath(); c.moveTo(x + Math.cos(a) * r * 0.3, y + Math.sin(a) * r * 0.3); c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); c.stroke(); };
      if (f.el === "fire") { c.beginPath(); c.arc(x, y, r, 0, ART.TAU); c.stroke(); ART.glowDot(c, x, y, 14 * (1 - k) + 2, "#ff8a2a"); }
      else if (f.el === "ice") for (let i = 0; i < 6; i++) ray(i * 1.047 + 0.3);
      else if (f.el === "wind") for (let i = -1; i <= 1; i++) { const o = f.dir * k * 18; c.beginPath(); c.moveTo(x - 22 + o, y + i * 9 - 8); c.lineTo(x + 22 + o, y + i * 9 + 8); c.stroke(); }
      else if (f.el === "shadow") { c.beginPath(); let px = x - 18, py = y - 10; c.moveTo(px, py); for (let i = 0; i < 5; i++) { px += 8; py += (i % 2 ? -1 : 1) * 10; c.lineTo(px, py); } c.stroke(); ART.glowDot(c, x, y, 10 * (1 - k) + 2, "#9a5aff"); }
      else if (f.el === "light") for (let i = 0; i < 8; i++) ray(i * 0.785);
      else for (let i = 0; i < 5; i++) ray((f.dir > 0 ? -0.8 : Math.PI - 0.8) + i * 0.4);
    }
    c.restore();
  }
  for (const p of B.parts) { c.globalAlpha = 1 - p.t / p.life; c.fillStyle = p.color; c.beginPath(); c.arc(p.x, p.y, p.r, 0, ART.TAU); c.fill(); }
  c.globalAlpha = 1; c.textAlign = "center";
  for (const x of B.texts) {   // pop in, overshoot, settle, then fade
    const p = x.t, k = p < 0.1 ? 0.5 + p * 8 : p < 0.2 ? 1.3 - (p - 0.1) * 3 : 1;
    c.globalAlpha = p < 0.6 ? 1 : 1 - (p - 0.6) / 0.4; const num = /^[-+]\d/.test(x.text), sz = x.size * (num ? 1.12 : 1.08);   // numbers in the plain face, words in the display face
    c.font = num ? `900 ${sz}px ${BFONT}` : `800 ${sz}px ${DFONT}`; c.lineWidth = Math.max(3, sz * 0.24); c.lineJoin = "round"; c.strokeStyle = "#101635";
    c.save(); c.translate(x.x, x.y - p * 24); c.scale(k, k); c.strokeText(x.text, 0, 0);
    const g = c.createLinearGradient(0, -sz * 0.8, 0, sz * 0.1); g.addColorStop(0, "#fff"); g.addColorStop(0.65, x.color); c.fillStyle = g; c.fillText(x.text, 0, 0); c.restore();
  }
  c.globalAlpha = 1; CHEER.over(c);
  c.setTransform(B.dpr, 0, 0, B.dpr, 0, 0);
  const vg = c.createRadialGradient(W / 2, H * 0.55, Math.min(W, H) * 0.4, W / 2, H * 0.55, Math.max(W, H) * 0.75); vg.addColorStop(0, "#0000"); vg.addColorStop(1, "#000000a0");
  c.fillStyle = vg; c.fillRect(0, 0, W, H);
  if (B.imp) { const { t, x, y, rays } = B.imp, R = Math.hypot(W, H);
    if (t < 0.07) { c.save(); c.globalCompositeOperation = "difference"; c.fillStyle = "#fff"; c.fillRect(0, 0, W, H); c.restore(); }
    c.save(); c.globalAlpha = 0.85 * (1 - t / 0.32); c.fillStyle = "#fff"; const r0 = 70 + t * 260;
    for (const [a, w] of rays) { c.beginPath(); c.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0); c.lineTo(x + Math.cos(a - w) * R, y + Math.sin(a - w) * R); c.lineTo(x + Math.cos(a + w) * R, y + Math.sin(a + w) * R); c.fill(); }
    c.restore(); }
  if (B.tot && B.tot.n > 1 && B.tot.age < 1.3) { const s = 1 + 0.3 * Math.max(0, 1 - B.tot.age * 6);
    c.save(); c.globalAlpha = B.tot.age < 1 ? 1 : 1 - (B.tot.age - 1) / 0.3; c.translate(W - 16, H * 0.42); c.scale(s, s); c.textAlign = "right"; c.lineWidth = 5; c.lineJoin = "round"; c.strokeStyle = "#101635";
    c.font = `800 14px ${DFONT}`; c.strokeText("Total", 0, -24); c.fillStyle = "#ffe9a8"; c.fillText("Total", 0, -24);
    c.font = `900 31px ${BFONT}`; c.strokeText(B.tot.sum, 0, 4); c.fillStyle = "#ffc93c"; c.fillText(B.tot.sum, 0, 4); c.restore(); }
  if (B.cut) { const { u, text, col, t } = B.cut, e = u.side === "e", bw = Math.min(W * 0.8, 340), h = 50, y = Math.min(H * 0.36, B.gTop - 134);   // just above the back row
   
    const ease = t < 0.16 ? 1 - Math.pow(1 - t / 0.16, 3) : t > 0.72 ? Math.max(0, 1 - (t - 0.72) / 0.18) : 1, bx = e ? W - bw * ease : -bw + bw * ease;
    c.save(); c.globalAlpha = Math.min(1, ease * 1.4); c.fillStyle = "#101635e6"; c.beginPath();
    if (e) { c.moveTo(bx + 22, y); c.lineTo(bx + bw, y); c.lineTo(bx + bw, y + h); c.lineTo(bx, y + h); } else { c.moveTo(bx, y); c.lineTo(bx + bw, y); c.lineTo(bx + bw - 22, y + h); c.lineTo(bx, y + h); }
    c.fill(); c.fillStyle = col; c.fillRect(bx, y + h - 3, bw, 3); c.fillRect(bx, y, bw, 1.5);
    c.globalAlpha *= 0.25; for (let i = 0; i < 4; i++) c.fillRect(bx + ((t * 900 + i * 97) % bw), y + 8 + i * 10, 26, 1.5); c.globalAlpha = Math.min(1, ease * 1.4);
    const fx = e ? bx + bw - h - 6 : bx + 6; c.save(); c.beginPath(); c.rect(fx, y + 2, h - 4, h - 6); c.clip(); drawFace(c, u, fx, y + 2, h - 4); c.restore();
    c.font = `800 22px ${DFONT}`; c.textAlign = e ? "right" : "left"; c.lineWidth = 4; c.lineJoin = "round"; c.strokeStyle = "#101635";
    const tx = e ? fx - 10 : fx + h + 6; c.strokeText(text, tx, y + 32); c.fillStyle = col; c.fillText(text, tx, y + 32); c.restore(); }
  HUD.boss(c);
  // turn order strip: the gold ring acts now, green = ours, red = enemy
  if (!B.over) { const q = turnQueue(7), r = 18, gap = 43, x0 = W / 2 - (q.length - 1) * gap / 2, y0 = B.orderY || 88;
    q.forEach((u, i) => { const x = x0 + i * gap, rr = i ? r : r + 3; c.save(); c.beginPath(); c.arc(x, y0, rr, 0, ART.TAU); c.fillStyle = "#101635d0"; c.fill();
      c.lineWidth = 2; c.strokeStyle = !i ? "#ffc93c" : u.side === "p" ? "#5fd36e" : "#e8483a"; c.stroke(); c.clip();
      drawFace(c, u, x - rr, y0 - rr, rr * 2); c.restore(); }); }
}

// Savaş sonu: kayıplar, ödüller, parçalar
function troopLosses(win) {
  const hs = B.units.filter(u => u.side === "p" && u.isHero), hurtFrac = hs.reduce((a, u) => a + (u.maxHp - u.hp) / u.maxHp, 0) / Math.max(1, hs.length);
  const lf = win ? 0.08 * hurtFrac : 0.2; let total = 0; const parts = [];
  for (const type in TROOPS) {
    const lost = Math.round((S.troops[type] || 0) * lf), hurt = Math.floor(lost / 2); if (!lost) continue;
    S.troops[type] -= lost; S.wounded[type] += hurt; total += lost;
    parts.push(`${TROOPS[type].icon}${lost - hurt} dead, ${hurt} wounded`);
  }
  return total ? parts.join(" · ") : "none";
}
function giveShards(n) {
  const owned = Object.keys(S.heroes), got = {};
  for (let i = 0; i < n; i++) { const id = rnd(owned); S.heroes[id].shards = (S.heroes[id].shards || 0) + 1; got[id] = (got[id] || 0) + 1; }
  return Object.keys(got).map(id => `⭐ ${HEROES[id].name} shard x${got[id]}`).join(" · ");
}
const rwChips = rw => `<div class="rrw">${Object.keys(rw).map(k => `<span>${RES[k].icon} <b>+${fmt(rw[k])}</b></span>`).join("")}</div>`;
// the team stands over the result: cheering after a win, beaten after a loss
function showResult(win, html) {
  const team = B.units.filter(u => u.side === "p" && u.isHero).sort((x, y) => (y.kind === "miku") - (x.kind === "miku"));
  setHTML($("bresult"), `<div class="bres ${win ? "win" : "lose"}"><div class="rteam${team.length > 3 ? " six" : ""}">${team.map(u => `<img src="art/${u.kind}-${win ? "win" : "hurt"}-big.webp" alt="">`).join("")}</div><div class="rbody">${html}</div></div>`);
  if (typeof HUD !== "undefined") $("bresult").querySelector(".b.full, .b")?.insertAdjacentHTML("beforebegin", HUD.report(team));
  $("bresult").hidden = false; save();
  // the balance tools run without js/finale.js
  if (typeof FINALE !== "undefined" && !B.left) { const mvp = team.reduce((a, u) => (u.dealt || 0) > (a.dealt || 0) ? u : a); FINALE.play(win, mvp.kind, mvp.dealt || 0, B.mode === "boss" || B.raid || B.mode === "pvp" && B.net.end.win === "draw"); }
}
function endBattle(win) {
  const lost = B.mode !== "stage" ? "none (friendly fight)" : troopLosses(win);
  let html;
  if (B.mode === "pvp") html = B.raid ? CLAN.result() : ONLINE.result();
  else if (B.mode === "boss") {
    if (!S.story.colossus_after) B.post = ["colossus_after"];
    const boss = B.units.find(u => u.kind === "colossus"), dealt = Math.round(B.bossMax - Math.max(0, boss.hp));
    S.wboss.dmg += dealt; S.wboss.best = Math.max(S.wboss.best, dealt); S.wboss.prog = (S.wboss.prog || 0) + dealt / B.bossMax;
    html = `<h2 class="rt">${win ? "Colossus destroyed" : "Event battle over"}</h2><div>Damage dealt: <b>${fmt(dealt)}</b> (${Math.round(dealt / B.bossMax * 100)}% of its HP)</div>
      <div class="desc">This week: ${(S.wboss.prog || 0).toFixed(1)} Colossus destroyed · tries left today: ${S.wboss.tries}</div><div class="desc" style="margin-top:6px">Claim rewards in Quests → Weekly Boss.</div>`;
  } else if (B.mode === "exp") {
    const run = S.exp.run; run.open = false;
    for (const u of B.units) if (u.side === "p" && u.isHero) run.hp[u.kind] = u.hp > 0 ? Math.min(1, u.hp / u.maxHp + 0.2) : 0.1;   // the living rest 20%, the fallen get up with 10%
    if (win) {
      run.f++; qAdd("win");
      if (run.f >= EXP_FLOORS) html = `<h2 class="rt">Expedition complete</h2>${expEnd()}`;
      else {
        const hurt = Object.values(run.hp).some(v => v < 0.7), pool = Object.keys(BOONS).filter(k => k !== "rest" || hurt);
        run.pick = pool.sort(() => Math.random() - 0.5).slice(0, 3);
        html = `<h2 class="rt">Floor ${run.f} cleared</h2><div class="desc">Pick a boon for the rest of the run</div>
          ${run.pick.map(k => `<button class="b teal full" style="margin-top:8px" data-act="exppick" data-arg="${k}"><b>${BOONS[k].name}</b><br><small>${BOONS[k].text}</small></button>`).join("")}`;
        showResult(win, html); return;
      }
    } else html = `<h2 class="rt">The expedition ends</h2>${expEnd()}`;
  } else if (B.mode === "dungeon") {
    const d = Math.floor(B.dng / 10), l = B.dng % 10, g = DUNGEONS[d];
    if (win) {
      dailyCheck(); S.daily.dng = (S.daily.dng || 0) + 1; qAdd("win");
      const rw = evBoost(g.rw(l), true); for (const r in rw) S.res[r] += rw[r];
      html = `<h2 class="rt">${g.name} cleared</h2>${rwChips(rw)}${g.shards ? `<div class="desc">${giveShards(g.shards[l])}</div>` : ""}<div class="desc" style="margin-top:6px">${dngRuns()} runs left today</div>`;
    } else { addEnergy(3); html = `<h2 class="rt">Defeat</h2><div class="desc">No run used. ⚡3 stamina refunded.</div>`; }
  } else if (B.mode === "tower") {
    const f = B.floor;
    if (win) {
      towerCheck(); S.tower.floor = Math.max(S.tower.floor, f); S.tower.best = Math.max(S.tower.best, f); qAdd("win");
      const rw = evBoost(towerReward(f), false); for (const r in rw) S.res[r] += rw[r];
      const extra = f % 5 ? "" : `<div style="text-align:left;margin-top:10px">${itemRow(dropItem(towerCamp(f), 0.3, 1))}</div><div class="desc">${giveShards(3)}</div>`;
      html = `<h2 class="rt">Floor ${f} cleared</h2>${rwChips(rw)}${extra}<div class="desc" style="margin-top:6px">Floor ${f + 1} is waiting. Best ever: ${S.tower.best}</div>`;
    } else { addEnergy(Math.floor(towerCost(f) / 2)); html = `<h2 class="rt">Defeat</h2><div class="desc">Floor ${f} holds. ⚡${Math.floor(towerCost(f) / 2)} stamina refunded. Level up and come back.</div>`; }
  } else if (B.mode === "arena") {
    const rv = S.arena.rivals[B.rival];
    const delta = win ? 18 + Math.max(0, Math.round((rv.rating - S.arena.rating) / 10)) : -12;
    S.arena.rating = Math.max(0, S.arena.rating + delta);
    let rewards = "";
    if (win) { S.arena.wins++; S.res.crystal += ARENA_CRYSTAL; rewards = `${rwChips({ crystal: ARENA_CRYSTAL })}<div class="desc" style="margin-top:4px">${giveShards(2)}</div>`; qAdd("win"); }
    const lg = league(S.arena.rating);
    html = `<h2 class="rt">${win ? "Arena victory" : "Arena defeat"}</h2><div>Rating: ${S.arena.rating} (${delta > 0 ? "+" : ""}${delta}) · ${lg[1]} ${lg[0]}</div>${rewards}
      <div class="desc" style="margin-top:6px">Troops lost: ${lost}</div>`;
    genRivals();
  } else {
    const n = B.stage, replay = campDone(n);
    if (win) {
      const rw = evBoost(stageReward(n, replay), true); for (const r in rw) S.res[r] += rw[r];
      const alive = B.units.filter(u => u.side === "p" && u.isHero && u.hp <= 0).length <= 1, stars = 1 + (alive ? 1 : 0) + (B.round <= STAR_ROUNDS ? 1 : 0), best = S.stars[n] || 0;
      S.stars[n] = Math.max(best, stars);
      let extra = `<div class="rstars">${[1, 2, 3].map(i => `<span class="${i <= stars ? "on" : ""}">★</span>`).join("")}</div>
        <div class="desc">${alive ? "✅" : "❌"} At most one hero fell · ${B.round <= STAR_ROUNDS ? "✅" : "❌"} Won within ${STAR_ROUNDS} rounds${stars > best && best ? " · new best" : ""}</div>${rwChips(rw)}`;
      qAdd("win");
      const drops = [];
      if (!replay) { drops.push(n > STAGE_COUNT ? dropItem(n, 0.3, 2) : dropItem(n, 0)); if (isBossCamp(n)) drops.push(dropItem(n, 0.25, 1)); }
      else if (Math.random() < 0.5) drops.push(dropItem(n, 0));
      if (drops.length) extra += `<div style="text-align:left;margin-top:10px">${drops.map(it => itemRow(it)).join("")}</div>`;
      extra += `<div class="desc" style="margin-top:6px">${giveShards(replay ? 1 : isBossCamp(n) ? 5 : 2)}</div>`;
      if (!replay) {
        extra += `<div class="desc" style="margin-top:6px">${giveBoost(isBossCamp(n) ? { 120: 1 } : { 30: 1 })}</div>`;
        if (n > STAGE_COUNT) S.night = campOf(n); else S.stage = n + 1;
        if (STORY_POST[n]) B.post = STORY_POST[n];
        const unlock = Object.keys(HEROES).find(id => HEROES[id].unlock === n && !S.heroes[id]);
        if (unlock) { S.heroes[unlock] = { lv: 1, eq: {}, stars: 1, shards: 0 }; if (S.team.length < TEAM_MAX) S.team.push(unlock); shareLv();
          extra += `<div class="row" style="justify-content:center;margin:12px 0">${avatar(unlock)}<div style="text-align:left"><div class="name">${HEROES[unlock].name} joined the clan</div><div class="desc">${HEROES[unlock].bio}</div></div></div>`; }
        const nr = REGIONS.findIndex(r => r.from === n + 1);
        if (nr > 0) { S.region = nr; extra += `<div class="desc" style="color:#7dff8c">New region unlocked: ${REGIONS[nr].name}</div>`; }
        if (n === STAGE_COUNT) extra += `<div class="desc" style="color:#7dff8c">You cleared every camp. Nightmare mode is open on the map</div>`;
      }
      html = `<h2 class="rt">Victory</h2>${extra}<div class="desc" style="margin-top:6px">Troops lost: ${lost}</div>`;
    } else { addEnergy(Math.floor(enCost(B.stage) / 2)); html = `<h2 class="rt">Defeat</h2><div class="desc">⚡${Math.floor(enCost(B.stage) / 2)} stamina refunded</div><div class="desc" style="margin-top:6px">Troops lost: ${lost}</div>${tipsHtml(B.stage) || `<div class="desc">Your clan is strong enough: save ults for the big attack and hit weak elements first.</div>`}`; }
  }
  showResult(win, html + `<button class="b full" style="margin-top:16px" data-act="bdone">Continue</button>`);
}

