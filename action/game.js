// Last Clan: Kurogane Storm — side-view action: combos, juggles, hero switching, style meter.
// World units: the view is always 360 units tall; the ground line is at y = 0, up is negative.
"use strict";
const $ = s => document.querySelector(s);
const cv = $("#cv"), cx = cv.getContext("2d");
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0], clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const IMG = {}, img = k => IMG[k] || (IMG[k] = Object.assign(new Image(), { src: `art/${k}.${/^bg-/.test(k) ? "jpg" : "webp"}` }));
const ready = im => im && im.complete && im.naturalWidth > 0;
const snd = n => { try { SND.play(n); } catch (e) {} };
const BEST_KEY = "lastClanStorm.best";
// music stays off (audio.js reads S.opts)
const S = { opts: { sfx: true, music: false } };
let W = 0, H = 0, DPR = 1, K = 1, VW = 640;
function resize() { DPR = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * DPR; cv.height = H * DPR; cv.style.width = W + "px"; cv.style.height = H + "px"; K = H / 360; VW = W / K; }
addEventListener("resize", resize); resize();
const GROUND = 300; // screen y of the ground line in view units

// ---------------------------------------------------------------- heroes
// pose anchors from Last Clan: [foot x, height vs standing sprite]
const SPR = { miku: 0.52, kagari: 0.38, shiden: 0.38, raider: 0.53, dog: 0.53, robot: 0.49, sniper: 0.31, toxic: 0.4, shade: 0.43, boss: 0.47, warlord: 0.42, violet: 0.32 };
const POSE = { miku: { atk: [0.44, 0.84], hurt: [0.6, 0.9], ult: [0.48, 1.04], win: [0.47, 1] }, kagari: { atk: [0.47, 0.9], hurt: [0.5, 0.95], ult: [0.47, 1.08], win: [0.5, 1] },
  shiden: { atk: [0.48, 0.83], hurt: [0.46, 0.85], ult: [0.54, 1.34], win: [0.45, 1] } };
// a move: dur (s), hit window [t0, t1], box [x0, x1, y0, y1] in front of the feet, dmg, kb [x, y] knockback,
// launch = sends the foe up, lift = moves the hero up too, proj = shoots, fx = art/fx-<fx>
const M = (o) => Object.assign({ dur: 0.32, at: [0.08, 0.16], box: [0, 95, -120, -10], dmg: 10, kb: [140, 0], fx: "slash", pose: "atk", cancel: 0.18 }, o);
const HERO = {
  miku: { name: "Miku", hp: 320, col: "#9a7bff",
    combo: [M({ dmg: 11, fx: "slash" }), M({ dmg: 12, fx: "slash", flip: 1 }), M({ dmg: 18, dur: 0.42, at: [0.1, 0.2], kb: [380, -120], fx: "xcut", big: 1 })],
    launch: M({ dmg: 13, dur: 0.4, kb: [40, -620], launch: 1, lift: -560, fx: "moon", box: [0, 90, -150, 0] }),
    air: [M({ dmg: 10, fx: "slash" }), M({ dmg: 10, fx: "slash", flip: 1 }), M({ dmg: 15, dur: 0.38, kb: [260, -40], fx: "xcut" })],
    slam: M({ dmg: 22, dur: 0.5, at: [0.05, 0.45], kb: [200, -300], fx: "impact", slam: 1, box: [-60, 90, -80, 10] }),
    skill: { name: "Shadow Strike", ki: 30, dmg: 45, fx: "xcut", type: "dashcut" },
    ult: { name: "Clan Seal", type: "seal" } },
  kagari: { name: "Kagari", hp: 260, col: "#ff7a3c",
    combo: [M({ dmg: 10, fx: "flurry", box: [0, 130, -120, -10] }), M({ dmg: 11, fx: "flurry", flip: 1, box: [0, 130, -120, -10] }), M({ dmg: 20, dur: 0.48, at: [0.12, 0.3], kb: [320, -160], fx: "boom", box: [30, 180, -140, 0], big: 1 })],
    launch: M({ dmg: 14, dur: 0.45, kb: [20, -640], launch: 1, lift: -520, fx: "pillar", box: [10, 120, -200, 0] }),
    air: [M({ dmg: 10, fx: "flurry" }), M({ dmg: 13, dur: 0.38, fx: "boom", kb: [240, -60] })],
    slam: M({ dmg: 20, dur: 0.5, at: [0.05, 0.45], kb: [220, -280], fx: "boom", slam: 1, box: [-90, 110, -80, 10] }),
    skill: { name: "Crimson Fan", ki: 30, dmg: 34, fx: "wave", type: "wave" },
    ult: { name: "Phoenix", type: "phoenix" } },
  shiden: { name: "Shiden", hp: 270, col: "#b48cff",
    combo: [M({ dmg: 8, proj: "kunai", dur: 0.24, cancel: 0.12 }), M({ dmg: 8, proj: "kunai", dur: 0.24, cancel: 0.12 }), M({ dmg: 16, dur: 0.42, at: [0.1, 0.22], kb: [300, -100], fx: "bolt", box: [0, 150, -150, 0], big: 1 })],
    launch: M({ dmg: 13, dur: 0.4, kb: [30, -620], launch: 1, lift: -560, fx: "bolt", box: [0, 100, -160, 0] }),
    air: [M({ dmg: 8, proj: "kunai", dur: 0.22, cancel: 0.12 }), M({ dmg: 8, proj: "kunai", dur: 0.22, cancel: 0.12 }), M({ dmg: 14, dur: 0.36, fx: "arc", kb: [240, -40] })],
    slam: M({ dmg: 20, dur: 0.5, at: [0.05, 0.45], kb: [200, -300], fx: "shock", slam: 1, box: [-70, 100, -80, 10] }),
    skill: { name: "Violet Lightning", ki: 30, dmg: 40, fx: "bolt", type: "blink" },
    ult: { name: "Storm Web", type: "storm" } },
};
const ORDER = ["miku", "kagari", "shiden"];

// ---------------------------------------------------------------- enemies
// reach: attack range, wind: warning time before the hit, poise: hits it shrugs off before flinching
const FOE = {
  raider: { name: "Raider", hp: 90, spd: 100, reach: 85, wind: 0.5, dmg: 14, cd: [0.9, 1.6], h: 118, poise: 0 },
  dog: { name: "Mutant Hound", hp: 60, spd: 190, reach: 140, wind: 0.42, dmg: 11, cd: [0.9, 1.5], h: 80, poise: 0, lunge: 420 },
  sniper: { name: "Sniper", hp: 70, spd: 85, reach: 0, keep: 330, wind: 0.9, dmg: 16, cd: [2, 3], h: 118, poise: 0, gun: 1 },
  robot: { name: "Rusted Robot", hp: 260, spd: 55, reach: 95, wind: 0.8, dmg: 22, cd: [1.5, 2.3], h: 104, poise: 5 },
  shade: { name: "Shadow Ninja", hp: 105, spd: 160, reach: 80, wind: 0.36, dmg: 13, cd: [0.8, 1.4], h: 120, poise: 0, blink: 1 },
  toxic: { name: "Toxic Mutant", hp: 180, spd: 70, reach: 105, wind: 0.7, dmg: 18, cd: [1.4, 2.2], h: 114, poise: 3, aoe: 1 },
  // story bosses: moves = what they pick from when ready; right = the sprite faces right (a hero sprite)
  warlord: { name: "Venom Warlord", img: "warlord", hp: 1500, spd: 110, reach: 125, wind: 0.6, dmg: 22, cd: [1, 1.6], h: 140, poise: 10, boss: 1, moves: ["hit", "hit", "leap"] },
  shidenB: { name: "Shiden", img: "shiden", right: 1, hp: 1700, spd: 210, reach: 90, wind: 0.34, dmg: 18, cd: [0.6, 1.1], h: 124, poise: 8, boss: 1, moves: ["hit", "dash", "blink", "shot"] },
  boss: { name: "Crimson Mask", hp: 2800, spd: 140, reach: 115, wind: 0.5, dmg: 24, cd: [0.8, 1.4], h: 150, poise: 14, boss: 1, moves: ["hit", "dash", "leap"] },
  violet: { name: "Violet Shadow", img: "violet", hp: 3600, spd: 190, reach: 115, wind: 0.42, dmg: 26, cd: [0.6, 1.1], h: 150, poise: 16, boss: 1, moves: ["hit", "dash", "blink", "shot", "leap"] },
};
// ---------------------------------------------------------------- story
// a chapter is a long road; at each zone the road locks until its waves are beaten.
// lines: [speaker, text]; speaker is a hero id, a foe id or null for narration
const CHAPTERS = [
  { name: "The Last Kurogane", bg: "bg-waste", team: ["miku"],
    intro: [[null, "Years after the world burned, the ninja clans fight over what is left."], ["miku", "The Venom Warlord's men burned another village last night."], ["miku", "I'm the last of the Kurogane. If nobody else will stop them, I will."]],
    zones: [{ at: 800, waves: [["raider", "raider"], ["dog", "dog", "raider"]] },
      { at: 1600, join: "kagari", talk: [["kagari", "Miku! Did you really think you could take on an army alone?"], ["miku", "Kagari? You followed me."], ["kagari", "The Akagane heir keeps his oath. We burn them together."], [null, "Kagari joined. Tap a portrait at the top to switch heroes."]],
        waves: [["raider", "sniper", "raider"], ["dog", "raider", "sniper", "dog"]] },
      { at: 2400, boss: "warlord", talk: [["warlord", "Kurogane. I heard a rat crawled out of the fire."], ["miku", "You heard wrong. A blade did."]] }],
    outro: [["warlord", "You think this ends with me? The Crimson Mask will hunt you down."], ["kagari", "Let him come."], ["miku", "His messengers fled to the bamboo valley. We follow."]] },
  { name: "Storm in the Bamboo", bg: "bg-valley", team: ["miku", "kagari"],
    intro: [["kagari", "This valley is too quiet."], ["miku", "Someone is watching us from the bamboo. Stay sharp."]],
    zones: [{ at: 800, waves: [["shade", "shade"], ["shade", "dog", "shade"]] },
      { at: 1600, waves: [["robot", "raider"], ["toxic", "shade", "sniper"]] },
      { at: 2400, boss: "shidenB", talk: [["shidenB", "So you're the Kurogane girl the camps whisper about."], ["miku", "And you're the Crimson Mask's dog."], ["shidenB", "I was raised in his camps. Whether I stay there depends on you. Show me."]] }],
    outro: [["shiden", "...Enough. You're the real thing."], ["shiden", "The Mask keeps the stolen Ki Cores in his fortress. I know the way in."], ["miku", "Why should I trust you?"], ["shiden", "You shouldn't. But you need me."], [null, "Shiden joined."]] },
  { name: "Crimson Court", bg: "bg-arena", team: ["miku", "kagari", "shiden"],
    intro: [["shiden", "The fortress court. His guards will be everywhere."], ["kagari", "Good. I was getting bored."]],
    zones: [{ at: 800, waves: [["shade", "raider", "shade"], ["robot", "sniper", "dog"]] },
      { at: 1600, waves: [["toxic", "robot"], ["shade", "shade", "sniper", "toxic"]] },
      { at: 2400, boss: "boss", talk: [["boss", "Three little ninjas. The Kurogane girl, the Akagane heir and my runaway pet."], ["shiden", "I was never your pet."], ["boss", "Then you die like the rest of them."]] }],
    outro: [["boss", "Impossible... She will not forgive this."], ["miku", "She?"], ["shiden", "The Violet Shadow. The one who ordered the Kurogane fire."], ["miku", "Then she's next."]] },
  { name: "Violet Shadow", bg: "bg-shrine", team: ["miku", "kagari", "shiden"],
    intro: [[null, "At the ruined shrine above the clouds, a violet light burns."], ["miku", "This is where my clan's seal was kept."]],
    zones: [{ at: 800, waves: [["shade", "shade", "shade"], ["robot", "toxic", "sniper"]] },
      { at: 1600, waves: [["shade", "robot", "shade", "sniper"], ["toxic", "toxic", "dog", "dog"]] },
      { at: 2400, boss: "violet", talk: [["violet", "Kurogane. Your mother had the same eyes when I took the seal from her."], ["miku", "Then look at them one last time."]] }],
    outro: [["violet", "The seal... answers to you...?"], [null, "The violet light shatters. The stolen clan seal returns to Miku's hand."], ["kagari", "It's over, Miku."], ["miku", "No. It's a beginning. The Kurogane clan lives again."], [null, "The End. Thank you for playing."]] },
];
const CH_LEN = 2900, PROG_KEY = "lastClanStorm.ch";
const RANKS = [["", 0], ["Spark", 60], ["Blaze", 160], ["Storm", 320], ["Fury", 540], ["Kurogane", 820]];

// ---------------------------------------------------------------- state
let G = null; // run state
const CH = () => CHAPTERS[G.ch];
const member = id => ({ id, hp: HERO[id].hp, max: HERO[id].hp, ki: 0 });
function newRun(ch) {
  return { ch, zone: 0, wave: -1, zoneOn: false, lock: null, pickups: [], team: CHAPTERS[ch].team.map(member), cur: 0, score: 0, style: 0, best: 0, time: 0, hurt: 0,
    p: { x: 120, y: 0, vx: 0, vy: 0, face: 1, air: false, jumps: 0, mv: null, mt: 0, hitSet: null, queued: false, ci: 0, ai: 0, dashT: 0, inv: 0, stun: 0, pose: null, seal: 0, trail: [] },
    foes: [], shots: [], fx: [], nums: [], camX: 0, worldW: CH_LEN, hs: 0, slow: 0, shake: 0, used: [], banner: null, state: "play", swapCd: 0, msg: null };
}
const hero = () => G.team[G.cur], HD = () => HERO[hero().id];

// ---------------------------------------------------------------- input
const key = {}, press = {};
const KEYMAP = { j: "atk", k: "jump", l: "dash", i: "skill", o: "ult", q: "swap", " ": "jump", arrowup: "up", w: "up", arrowdown: "down", s: "down", arrowleft: "left", a: "left", arrowright: "right", d: "right" };
addEventListener("keydown", e => { const k = KEYMAP[e.key.toLowerCase()]; if (!k) return; if (!key[k]) press[k] = 1; key[k] = 1; });
addEventListener("keyup", e => { const k = KEYMAP[e.key.toLowerCase()]; if (k) key[k] = 0; });
for (const b of document.querySelectorAll("#pad .b")) {
  b.addEventListener("pointerdown", e => { e.preventDefault(); sndInit(); press[b.dataset.k] = 1; key[b.dataset.k] = 1; b.classList.add("on"); });
  const up = () => { key[b.dataset.k] = 0; b.classList.remove("on"); };
  b.addEventListener("pointerup", up); b.addEventListener("pointercancel", up); b.addEventListener("pointerleave", up);
}
let stick = null;
cv.addEventListener("pointerdown", e => { sndInit(); if (e.clientX < W * 0.5 && !stick) stick = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY }; });
cv.addEventListener("pointermove", e => { if (stick && stick.id === e.pointerId) { stick.x = e.clientX; stick.y = e.clientY; } });
const endStick = e => { if (stick && stick.id === e.pointerId) stick = null; };
cv.addEventListener("pointerup", endStick); cv.addEventListener("pointercancel", endStick);
function axes() {
  let x = (key.right ? 1 : 0) - (key.left ? 1 : 0), y = (key.down ? 1 : 0) - (key.up ? 1 : 0);
  if (stick) { const dx = stick.x - stick.x0, dy = stick.y - stick.y0; if (Math.abs(dx) > 12) x = clamp(dx / 40, -1, 1); if (Math.abs(dy) > 26) y = dy > 0 ? 1 : -1; }
  return [x, y];
}
const sndInit = () => { try { SND.init(); SND.applyOpts(); } catch (e) {} };
$("#team").addEventListener("pointerdown", e => { const t = e.target.closest("[data-i]"); if (t) { e.preventDefault(); swapTo(+t.dataset.i); } });
$("#pause").onclick = () => { if (G && G.state === "play") { G.state = "pause"; card(`<h2>Paused</h2><button data-c="resume">Resume</button><button data-c="title" class="ghost">Quit to title</button>`); } };

// ---------------------------------------------------------------- player actions
function startMove(mv, kind) {
  const p = G.p; p.mv = mv; p.mt = 0; p.hitSet = new Set(); p.queued = false; p.kind = kind; p.pose = mv.pose;
  if (mv.lift) { p.vy = mv.lift; p.air = true; }
  if (mv.slam) { p.vy = 900; p.vx = p.face * 60; }
  if (mv.proj) { G.shots.push({ x: p.x + p.face * 40, y: p.y - 70, vx: p.face * 900, vy: p.air ? 220 : 0, dmg: mv.dmg, kind: "kunai", mine: 1, life: 0.6 }); snd("shoot"); }
  else snd(mv.big ? "hit" : "slash");
  useMove(kind + (p.kind === "combo" ? p.ci : ""));
}
function useMove(name) { G.used.push(name); if (G.used.length > 8) G.used.shift(); }
function attack() {
  const p = G.p, h = HD(), [, ay] = axes();
  if (p.mv && p.mt < p.mv.cancel) { p.queued = true; return; }
  // keep the chain going if this press follows the same kind of move closely
  const cont = k => (p.mv && p.kind === k) || (!p.mv && p.comboT > 0 && p.lastKind === k);
  if (p.air) {
    if (ay > 0) return startMove(h.slam, "slam");
    p.ai = cont("air") ? (p.ai + 1) % h.air.length : 0; return startMove(h.air[p.ai], "air");
  }
  if (ay < 0) return startMove(h.launch, "launch");
  p.ci = cont("combo") ? (p.ci + 1) % h.combo.length : 0; startMove(h.combo[p.ci], "combo");
}
function dash() {
  const p = G.p; if (p.dashT > 0 || p.dashCd > 0) return;
  const [ax] = axes(); if (ax) p.face = Math.sign(ax);
  p.mv = null; p.dashT = 0.2; p.dashCd = 0.35; p.inv = 0.28; p.vx = p.face * 680; if (p.air) p.vy = Math.min(p.vy, 0); snd("slash"); p.dodgeStart = G.time;
}
function nearestFoe(ahead) { const p = G.p; let best = null, bd = 1e9; for (const f of G.foes) { if (f.dead) continue; const d = (f.x - p.x) * (ahead ? p.face : 1); if (ahead && d < -20) continue; const ad = Math.abs(f.x - p.x); if (ad < bd) { bd = ad; best = f; } } return best; }
function skill() {
  const t = hero(), s = HD().skill, p = G.p; if (t.ki < s.ki) { flash("Need " + s.ki + " Ki"); return; }
  t.ki -= s.ki; banner(s.name, HD().col); useMove("skill"); snd("skill");
  if (s.type === "dashcut") { // blink through enemies ahead, cutting everything on the way
    const x0 = p.x, x1 = clamp(p.x + p.face * 300, 30, G.worldW - 30); p.x = x1; p.inv = 0.4; trailBurst();
    for (const f of G.foes) if (!f.dead && (f.x - x0) * p.face > -20 && (f.x - x1) * p.face < 40 && f.y > -220) hitFoe(f, s.dmg, [p.face * 200, -260], 1);
    addFx(s.fx, (x0 + x1) / 2, p.y - 60, 170, 0.45, { w: Math.abs(x1 - x0) + 120 }); snd("slash");
  } else if (s.type === "wave") {
    G.shots.push({ x: p.x + p.face * 40, y: p.y - 60, vx: p.face * 520, vy: 0, dmg: s.dmg, kind: "wave", mine: 1, life: 1.1, pierce: new Set() }); snd("fire");
  } else if (s.type === "blink") {
    const f = nearestFoe(false); if (!f) return;
    p.x = clamp(f.x - f.face * 60, 30, G.worldW - 30); p.face = Math.sign(f.x - p.x) || 1; p.y = Math.min(p.y, f.y); p.inv = 0.4; trailBurst();
    hitFoe(f, s.dmg, [p.face * 120, -380], 1); f.stunT = 1.2; addFx("bolt", f.x, f.y - 160, 260, 0.45); snd("bolt");
  }
  p.pose = "ult"; p.poseT = 0.35;
}
function ult() {
  const t = hero(), p = G.p; if (t.ki < 100) return;
  t.ki = 0; const u = HD().ult; banner(u.name, HD().col, 1); snd("ult"); G.slow = 0.5; useMove("ult"); p.pose = "ult"; p.poseT = 0.8; p.inv = 0.8;
  if (u.type === "seal") { p.seal = 9; addFx("seal", p.x, p.y - 70, 220, 0.8); }
  else if (u.type === "phoenix") { addFx("phoenix", G.camX + VW / 2, -150, 330, 1.1); for (const f of G.foes) if (!f.dead && Math.abs(f.x - G.camX - VW / 2) < VW / 2 + 40) setTimeout(() => !f.dead && hitFoe(f, 120, [p.face * 150, -420], 1), 350); }
  else if (u.type === "storm") { for (const f of G.foes) if (!f.dead && Math.abs(f.x - G.camX - VW / 2) < VW / 2 + 40) { addFx("bolt", f.x, f.y - 160, 280, 0.5); setTimeout(() => { if (!f.dead) { hitFoe(f, 95, [0, -300], 1); f.stunT = 1.5; } }, 250); } }
  G.shake = 0.5;
}
function swapTo(i) {
  if (!G || G.state !== "play" || i === G.cur || G.team[i].hp <= 0 || G.swapCd > 0) return;
  G.cur = i; G.swapCd = 0.8; const p = G.p; p.mv = null; p.inv = 0.5; trailBurst(); snd("skill");
  // switch-in strike: the new hero enters with an attack
  startMove(Object.assign({}, HD().combo[2], { dmg: HD().combo[2].dmg * 1.4 }), "swap"); addStyle(25, "swap");
  renderTeam();
}

// ---------------------------------------------------------------- combat
function hitFoe(f, dmg, kb, heavy) {
  if (f.dead) return;
  const p = G.p, mul = (p.seal > 0 ? 1.5 : 1) * (1 + rankIdx() * 0.06), d = Math.round(dmg * mul * rnd(0.92, 1.08));
  f.hp -= d; G.score += Math.round(d * (1 + rankIdx() * 0.5)); num(f.x, f.y - FOE[f.k].h, d, heavy);
  f.flash = 0.1; G.hs = Math.max(G.hs, heavy ? 0.09 : 0.05);
  const armored = FOE[f.k].poise > 0 && f.poise > 0 && !(f.stagger > 0);
  if (armored) { f.poise -= heavy ? 2 : 1; if (f.poise <= 0) { f.stagger = 1.4; f.wind = 0; num(f.x, f.y - FOE[f.k].h - 24, "BREAK", 1, "#ffd76a"); snd("taiko"); G.shake = 0.3; } }
  else if (f.armorT > 0 && !heavy) { f.vx = kb[0] * 0.2; }
  else {
    // a grounded foe that eats too many light hits in a row breaks out and counterattacks
    f.chain = (f.chainT > 0 ? f.chain || 0 : 0) + 1; f.chainT = 1.2; f.hurt = 0.4; f.wind = 0;
    f.vx = kb[0] * (FOE[f.k].boss ? 0.3 : 1);
    if (kb[1] < 0 && (f.air || kb[1] < -250)) { f.vy = kb[1]; f.air = true; } else if (f.air) f.vy = Math.min(f.vy, -160);
  }
  for (const t of G.team) t.ki = Math.min(100, t.ki + (t === hero() ? 4 : 1));
  addStyle(8 + d * 0.25, f.air ? "air" : "ground");
  if (f.hp <= 0) { if (!FOE[f.k].boss && Math.random() < 0.3) G.pickups.push({ x: f.x, t: 0 }); f.dead = true; f.deadT = 0; f.vy = -320; f.vx = kb[0] * 1.5 || p.face * 200; f.air = true; addStyle(30); G.slow = Math.max(G.slow, G.foes.filter(x => !x.dead).length ? 0 : 0.6); snd(FOE[f.k].boss ? "win" : "hit"); }
}
function hurtHero(dmg, from) {
  const p = G.p; if (p.inv > 0) {
    // dodged right as the hit landed: slow time and reward style
    if (p.dashT > 0 && G.time - p.dodgeStart < 0.18 && !p.perfect) { p.perfect = 1; G.slow = 0.9; addStyle(60); num(p.x, p.y - 150, "Perfect dodge", 1, "#8fd8ff"); snd("star"); setTimeout(() => p.perfect = 0, 400); }
    return;
  }
  const t = hero(); t.hp = Math.max(0, t.hp - dmg); G.hurt += dmg; p.inv = 0.6; p.stun = 0.3; p.mv = null; p.vx = Math.sign(p.x - from) * 260; p.vy = p.air ? -200 : -150; p.air = true;
  p.pose = "hurt"; p.poseT = 0.35; num(p.x, p.y - 140, dmg, 0, "#ff7a6a"); G.shake = 0.25; snd("hit");
  G.style = Math.max(0, G.style - Math.max(60, G.style * 0.45));
  if (t.hp <= 0) {
    const nxt = G.team.findIndex(x => x.hp > 0);
    if (nxt < 0) return gameOver();
    banner(HERO[t.id].name + " is down", "#ff6a5a"); G.cur = nxt; p.inv = 1.2;
  }
  renderTeam();
}
function addStyle(n, kind) {
  // repeating the same move earns less style than mixing moves
  const last = G.used[G.used.length - 1], rep = G.used.filter(u => u === last).length;
  G.style = Math.min(1100, G.style + n / Math.max(1, rep - 1)); G.styleT = 0;
}
const rankIdx = () => { let i = 0; RANKS.forEach((r, j) => { if (G.style >= r[1]) i = j; }); return i; };

// ---------------------------------------------------------------- update
function update(dt) {
  if (G.state !== "play") { for (const k in press) delete press[k]; return; }
  G.time += dt; G.p.comboT = Math.max(0, (G.p.comboT || 0) - dt); G.swapCd = Math.max(0, G.swapCd - dt);
  const p = G.p, h = HD(), [ax, ay] = axes(), seal = p.seal > 0;
  p.seal = Math.max(0, p.seal - dt); p.inv = Math.max(0, p.inv - dt); p.dashCd = Math.max(0, (p.dashCd || 0) - dt); p.stun = Math.max(0, p.stun - dt);
  if (p.poseT > 0 && (p.poseT -= dt) <= 0 && !p.mv) p.pose = null;
  if (seal) hero().hp = Math.min(hero().max, hero().hp + 6 * dt);
  for (const t of G.team) if (t !== hero() && t.hp > 0) t.hp = Math.min(t.max, t.hp + 1.5 * dt);
  // input
  if (p.stun <= 0) {
    if (press.swap) swapTo((G.cur + 1) % G.team.length);
    if (press.ult) ult();
    if (press.skill) skill();
    if (press.dash) dash();
    if (press.jump && p.jumps < 2 && !p.mv) { p.vy = p.jumps ? -560 : -680; p.air = true; p.jumps++; snd("click"); }
    if (press.atk) attack();
  }
  for (const k in press) delete press[k];
  // movement
  const spd = 270 * (seal ? 1.25 : 1);
  if (p.dashT > 0) { p.dashT -= dt; if (p.dashT <= 0) p.vx *= 0.3; }
  else if (p.stun > 0) p.vx *= 0.9;
  else if (p.mv) { p.vx *= 0.8; if (p.mv.slam && p.air) p.vx = p.face * 60; }
  else { p.vx = ax * spd; if (ax) p.face = Math.sign(ax); }
  if (p.mv && p.air && !p.mv.slam && !p.mv.lift) p.vy = Math.min(p.vy, 60); // hang in the air while comboing
  p.vy += 1700 * dt * (p.mv && p.air && !p.mv.slam && !p.mv.lift ? 0.25 : 1);
  const L = G.lock || [0, G.worldW]; p.x = clamp(p.x + p.vx * dt, L[0] + 30, L[1] - 30); p.y += p.vy * dt;
  if (p.y >= 0) { if (p.air && p.mv?.slam) { G.shake = 0.3; addFx("quake", p.x, -20, 120, 0.4); } p.y = 0; p.vy = 0; p.air = false; p.jumps = 0; if (p.mv?.slam) p.mt = Math.max(p.mt, p.mv.dur - 0.15); }
  if (p.dashT > 0 || seal) { p.trail.push([p.x, p.y, 0.25]); }
  p.trail.forEach(t => t[2] -= dt); p.trail = p.trail.filter(t => t[2] > 0);
  // move hitboxes
  if (p.mv) {
    const mv = p.mv; p.mt += dt;
    if (mv.fx && !mv.proj && p.mt - dt < mv.at[0] && p.mt >= mv.at[0]) addFx(mv.fx, p.x + p.face * (mv.box[0] + mv.box[1]) / 2, p.y + (mv.box[2] + mv.box[3]) / 2, Math.abs(mv.box[2] - mv.box[3]) * 1.2, 0.3, { flip: (p.face < 0) !== !!mv.flip, rot: mv.kind });
    if (!mv.proj && p.mt >= mv.at[0] && p.mt <= mv.at[1]) {
      const x0 = p.x + (p.face > 0 ? mv.box[0] : -mv.box[1]), x1 = p.x + (p.face > 0 ? mv.box[1] : -mv.box[0]);
      for (const f of G.foes) if (!f.dead && !p.hitSet.has(f) && f.x + 30 > x0 && f.x - 30 < x1 && f.y - FOE[f.k].h < p.y + mv.box[3] && f.y > p.y + mv.box[2] - 30) {
        p.hitSet.add(f); hitFoe(f, mv.dmg, [p.face * mv.kb[0], mv.kb[1]], mv.big || mv.launch || mv.slam);
        if (p.air && !mv.slam && !mv.lift) p.vy = -60;
      }
    }
    if (p.mt >= mv.dur) { const q = p.queued; p.lastKind = p.kind; p.comboT = 0.35; p.mv = null; p.pose = null; if (q) attack(); }
  }
  // foes
  for (const f of G.foes) updateFoe(f, dt);
  G.foes = G.foes.filter(f => !(f.dead && f.deadT > 1));
  // shots
  for (const s of G.shots) {
    s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
    if (s.mine) { for (const f of G.foes) if (!f.dead && Math.abs(f.x - s.x) < 34 && s.y > f.y - FOE[f.k].h && s.y < f.y + 10 && !(s.pierce && s.pierce.has(f))) {
        hitFoe(f, s.dmg, [Math.sign(s.vx) * (s.kind === "wave" ? 260 : 90), s.kind === "wave" ? -200 : 0], s.kind === "wave"); if (s.pierce) { s.pierce.add(f); if (s.kind === "wave") f.burn = 2; } else { s.life = 0; break; } } }
    else if (Math.abs(p.x - s.x) < 26 && s.y > p.y - 130 && s.y < p.y + 5) { hurtHero(s.dmg, s.x - s.vx); s.life = 0; }
  }
  G.shots = G.shots.filter(s => s.life > 0 && s.y < 40);
  // style decays faster in higher ranks
  G.styleT = (G.styleT || 0) + dt; if (G.styleT > 1.2) G.style = Math.max(0, G.style - dt * (20 + rankIdx() * 14));
  G.best = Math.max(G.best, rankIdx());
  // camera
  const target = G.lock ? G.lock[0] : clamp(p.x - VW * 0.42, 0, Math.max(0, G.worldW - VW)); G.camX += (target - G.camX) * Math.min(1, dt * 6);
  // pickups: healing orbs dropped by foes
  for (const o of G.pickups) { o.t += dt; if (Math.abs(o.x - p.x) < 40 && p.y > -90) { o.t = 99; const h = hero(); h.hp = Math.min(h.max, h.hp + h.max * 0.18); num(p.x, p.y - 140, "+HP", 1, "#8dffa8"); snd("heal"); } }
  G.pickups = G.pickups.filter(o => o.t < 12);
  zoneTick();
}
function updateFoe(f, dt) {
  const d = FOE[f.k], p = G.p;
  f.flash = Math.max(0, f.flash - dt); f.armorT = Math.max(0, (f.armorT || 0) - dt); f.chainT = Math.max(0, (f.chainT || 0) - dt);
  if (f.dead) { f.deadT += dt; f.vy += 1500 * dt; f.x += f.vx * dt; f.y = Math.min(0, f.y + f.vy * dt); return; }
  if (f.burn > 0) { f.burn -= dt; f.burnT = (f.burnT || 0) + dt; if (f.burnT > 0.5) { f.burnT = 0; f.hp -= 4; num(f.x, f.y - d.h, 4, 0, "#ff9a4a"); if (f.hp <= 0) { f.dead = true; f.deadT = 0; f.vy = -200; f.vx = 0; } } }
  // physics
  if (f.air || f.y < 0) { f.vy += 1500 * dt * (f.hurt > 0 ? 0.55 : 1); f.y += f.vy * dt; if (f.y >= 0) { if (f.vy > 500) { G.shake = Math.max(G.shake, 0.12); addFx("impact", f.x, -10, 70, 0.3); } f.y = 0; f.vy = 0; f.air = false; } }
  const L = G.lock || [0, G.worldW]; f.x = clamp(f.x + f.vx * dt, L[0] + 20, L[1] - 20); f.vx *= f.air ? 0.99 : 0.86;
  // after a long combo a grounded foe breaks free and counterattacks right away
  if (!f.air && f.chain >= 6 && !d.gun && f.hurt > 0) { f.chain = 0; f.armorT = 0.8; f.hurt = 0; f.wind = 0.32; f.move = "hit"; f.face = Math.sign(p.x - f.x) || f.face; num(f.x, f.y - d.h - 24, "!", 1, "#ff5a4a"); return; }
  if (f.hurt > 0) { f.hurt -= dt; return; }
  if (f.stagger > 0) { f.stagger -= dt; if (f.stagger <= 0) f.poise = d.poise; return; }
  if (f.stunT > 0) { f.stunT -= dt; return; }
  if (f.air) return;
  const dx = p.x - f.x, dist = Math.abs(dx), rage = d.boss && f.hp < f.max / 2;
  if (f.wind > 0) {
    f.wind -= dt * (rage ? 1.4 : 1);
    if (f.wind <= 0) strike(f);
    return;
  }
  f.cd -= dt * (rage ? 1.5 : 1); f.face = Math.sign(dx) || f.face;
  if (d.gun) { // keep distance and shoot
    if (dist < d.keep - 40) f.vx = -Math.sign(dx) * d.spd; else if (dist > d.keep + 120) f.vx = Math.sign(dx) * d.spd;
    if (f.cd <= 0 && dist < VW) { f.wind = d.wind; f.move = "shot"; }
    return;
  }
  if (d.blink && f.cd <= 0 && dist > 200 && Math.random() < 0.02) { f.x = clamp(p.x - p.face * 90, 20, G.worldW - 20); addFx("smoke", f.x, -60, 120, 0.4); f.face = Math.sign(p.x - f.x); f.wind = d.wind; f.move = "hit"; return; }
  if (d.boss && f.cd <= 0) {
    let mv = pick(d.moves); if (mv === "hit" && dist > 260) mv = d.moves.includes("dash") ? "dash" : d.moves.includes("blink") ? "blink" : "hit";
    if (mv === "dash" && dist < 120) mv = "hit";
    f.move = mv; f.wind = mv === "hit" ? d.wind : mv === "shot" ? 0.55 : 0.75;
    if (mv === "leap") { f.vy = -760; f.air = true; f.vx = clamp(dx, -500, 500) * 1.1; f.wind = 0; f.landHit = 1; }
    if (mv === "blink") { addFx("smoke", f.x, -70, 130, 0.4); f.x = clamp(p.x - p.face * 100, (G.lock || [0])[0] + 20, (G.lock || [0, G.worldW])[1] - 20); f.face = Math.sign(p.x - f.x) || 1; addFx("smoke", f.x, -70, 130, 0.4); f.move = "hit"; f.wind = d.wind + 0.1; snd("bolt"); }
    return;
  }
  if (dist > d.reach * 0.8) f.vx = Math.sign(dx) * d.spd * (rage ? 1.3 : 1);
  else if (f.cd <= 0) { f.wind = d.wind; f.move = "hit"; }
}
function strike(f) {
  const d = FOE[f.k], p = G.p, dx = p.x - f.x;
  f.cd = rnd(d.cd[0], d.cd[1]);
  if (f.move === "shot") { const k = d.boss ? (f.k === "violet" ? "orb" : "kunai") : "bullet", n = d.boss ? 3 : 1;
    for (let i = 0; i < n; i++) G.shots.push({ x: f.x + f.face * 40, y: f.y - 80 + i * 26 - (n - 1) * 13, vx: f.face * (d.boss ? 560 : 720), vy: 0, dmg: Math.round(d.dmg * f.dmgMul * (d.boss ? 0.6 : 1)), kind: k, life: 1.6 }); snd("shoot"); return; }
  if (f.move === "dash") { f.vx = f.face * 900; addFx("slash", f.x + f.face * 120, -80, 160, 0.3, { flip: f.face < 0 }); snd("slash");
    setTimeout(() => { if (!f.dead && Math.abs(G.p.x - f.x) < 140 && G.p.y > -150) hurtHero(Math.round(d.dmg * f.dmgMul), f.x); }, 140); return; }
  if (d.lunge) f.vx = f.face * d.lunge;
  const reach = d.reach + (d.lunge ? 60 : 0) + (d.aoe ? 40 : 0);
  addFx(d.aoe ? "quake" : f.k === "robot" ? "fist" : "slash", f.x + f.face * reach * 0.6, -60, d.h * 0.9, 0.3, { flip: f.face < 0 }); snd(d.aoe ? "taiko" : "slash");
  if ((d.aoe ? Math.abs(dx) : dx * f.face) < reach && (d.aoe || dx * f.face > -30) && p.y > -140) hurtHero(Math.round(d.dmg * f.dmgMul), f.x);
}
// boss leap landing (checked every frame while the boss is airborne)
function bossLand(f) { if (!f.landHit || f.air) return; f.landHit = 0; G.shake = 0.45; addFx("quake", f.x, -20, 180, 0.5); snd("taiko"); if (Math.abs(G.p.x - f.x) < 210 && G.p.y > -60) hurtHero(Math.round((FOE[f.k].dmg + 4) * f.dmgMul), f.x); f.cd = rnd(0.8, 1.2); }

function spawn(k, i) {
  const L = G.lock, left = i % 2 === 1, x = left ? L[0] + 30 + i * 12 : L[1] - 30 - i * 12, d = FOE[k], sc = d.boss ? 1 : 1 + G.ch * 0.25;
  G.foes.push({ k, x, y: 0, vx: 0, vy: 0, dmgMul: 1.4 + G.ch * 0.2, hp: d.hp * sc, max: d.hp * sc, face: left ? 1 : -1, cd: rnd(0.8, 1.8), wind: 0, poise: d.poise, air: false, hurt: 0, flash: 0 });
  addFx("smoke", x, -60, 120, 0.4);
}
// walking into a zone locks the road, plays its talk, then sends its waves one after another
function zoneTick() {
  const z = CH().zones[G.zone], p = G.p;
  if (!z) { if (!G.ending && p.x > CH_LEN - 220) chapterClear(); return; }
  if (!G.zoneOn) {
    if (p.x < z.at - VW * 0.3) return;
    G.zoneOn = true; G.wave = -1; const l0 = clamp(z.at - VW / 2, 0, CH_LEN - VW); G.lock = [l0, l0 + VW];
    const go = () => { if (z.join && !G.team.some(t => t.id === z.join)) { G.team.push(member(z.join)); renderTeam(); }
      if (z.boss) { G.wave = 0; spawn(z.boss, 0); banner(FOE[z.boss].name, "#ff5a4a", 1); } else nextWave(); };
    if (z.talk) story(z.talk).then(go); else go();
    return;
  }
  if (G.waiting || G.foes.some(f => !f.dead)) return;
  if (z.boss || G.wave >= z.waves.length - 1) {
    G.zone++; G.zoneOn = false; G.lock = null;
    if (z.boss) return chapterClear(); banner("GO  →", "#e8c27a"); return;
  }
  nextWave();
}
function nextWave() {
  const z = CH().zones[G.zone]; G.wave++; G.waiting = true;
  if (G.wave) banner(`Wave ${G.wave + 1}`, "#e8c27a");
  setTimeout(() => { if (!G) return; G.waiting = false; z.waves[G.wave].forEach((k, i) => spawn(k, i)); }, G.wave ? 700 : 200);
}
// grade: the best style rank you reached, one step lower for every 120 damage taken
function grade() { return RANKS[clamp(G.best - Math.floor(G.hurt / 120), 1, 5)][0]; }
async function chapterClear() {
  G.ending = true; G.state = "clear"; snd("win"); G.p.pose = "win"; G.p.poseT = 99;
  await story(CH().outro); G.state = "clear";
  const last = G.ch >= CHAPTERS.length - 1, g = grade();
  localStorage.setItem(PROG_KEY, Math.max(+localStorage.getItem(PROG_KEY) || 0, Math.min(CHAPTERS.length - 1, G.ch + 1)));
  const best = +localStorage.getItem(BEST_KEY) || 0; if (G.score > best) localStorage.setItem(BEST_KEY, G.score);
  card(`<h2>Chapter ${G.ch + 1} clear</h2><p>${CH().name}</p><p class="grade">${g}</p><p>Score ${G.score.toLocaleString()} · Time ${Math.round(G.time)} s · Damage taken ${G.hurt}</p>
    ${last ? `<button data-c="title">Back to title</button>` : `<button data-c="ch" data-n="${G.ch + 1}">Next chapter</button><button data-c="title" class="ghost">Title</button>`}`);
}
function gameOver() { G.state = "over"; snd("lose"); setTimeout(() => card(`<h2>Defeated</h2><p>Chapter ${G.ch + 1}: ${CH().name}</p><button data-c="ch" data-n="${G.ch}">Try again</button><button data-c="title" class="ghost">Title</button>`), 900); }
// story scene: big art on the left for heroes, on the right for foes; tap to go on
const ART = { warlord: "warlord", shidenB: "shiden-big", boss: "boss", violet: "violet" }, WHO = { warlord: "Venom Warlord", shidenB: "Shiden", boss: "Crimson Mask", violet: "Violet Shadow" };
function story(lines) {
  return new Promise(res => {
    const prev = G.state; G.state = "talk"; const el = $("#story"); el.hidden = false; let i = 0;
    const show = () => {
      const [who, text] = lines[i], hero = who && HERO[who], foe = who && !hero;
      el.querySelector(".sl").src = hero ? `art/${who}-big.webp` : ""; el.querySelector(".sl").style.opacity = hero ? 1 : 0;
      el.querySelector(".sr").src = foe ? `art/${ART[who]}.webp` : ""; el.querySelector(".sr").style.opacity = foe ? 1 : 0;
      el.querySelector("b").textContent = hero ? HERO[who].name : foe ? WHO[who] : ""; el.querySelector("b").className = foe ? "foe" : "";
      el.querySelector("p").textContent = text;
    };
    show();
    el.onclick = () => { snd("click"); if (++i < lines.length) return show(); el.hidden = true; el.onclick = null; G.state = prev === "talk" ? "play" : prev; res(); };
  });
}

// ---------------------------------------------------------------- effects + drawing
function addFx(k, x, y, h, dur, o = {}) { G.fx.push(Object.assign({ k, x, y, h, t: 0, dur }, o)); }
function num(x, y, text, big, col) { G.nums.push({ x: x + rnd(-10, 10), y, text: String(text), big, col: col || (big ? "#ffd76a" : "#fff"), t: 0 }); }
function banner(text, col, big) { G.banner = { text, col, t: 0, big }; }
function flash(t) { G.msg = { t: 0, text: t }; }
function trailBurst() { for (let i = 0; i < 6; i++) G.p.trail.push([G.p.x - G.p.face * i * 30, G.p.y, 0.3]); }
function drawSprite(k, pose, x, y, h, face, o = {}) {
  const pz = pose && POSE[k]?.[pose], im = pz ? img(`${k}-${pose}`) : img(k), use = ready(im) ? im : img(k); if (!ready(use)) return;
  const [ax, hr] = pz && ready(im) ? pz : [SPR[k] ?? 0.5, 1], hh = h * hr, ww = hh * use.naturalWidth / use.naturalHeight;
  cx.save(); cx.translate(x, y); if (face < 0) cx.scale(-1, 1); if (o.rot) cx.rotate(o.rot); if (o.sy) cx.scale(1, o.sy);
  if (o.alpha != null) cx.globalAlpha = o.alpha;
  if (!o.ghost) cx.drawImage(use, -ww * ax, -hh, ww, hh);
  if (o.tint) cx.drawImage(tinted(use, o.tint), -ww * ax, -hh, ww, hh);
  cx.restore();
}
// a colored copy of a sprite (made on a small scratch canvas, so the color stays inside the sprite)
const TC = document.createElement("canvas"), tcx = TC.getContext("2d");
function tinted(im, col) {
  const w = Math.min(im.naturalWidth, 220), h = Math.round(w * im.naturalHeight / im.naturalWidth); TC.width = w; TC.height = h;
  tcx.globalCompositeOperation = "source-over"; tcx.drawImage(im, 0, 0, w, h); tcx.globalCompositeOperation = "source-atop"; tcx.fillStyle = col; tcx.fillRect(0, 0, w, h); return TC;
}
function shadow(x, w) { cx.fillStyle = "rgba(0,0,0,.3)"; cx.beginPath(); cx.ellipse(x, GROUND + 2, w, w * 0.22, 0, 0, 7); cx.fill(); }
const HERO_H = 124;
function draw(t, dt) {
  cx.setTransform(DPR, 0, 0, DPR, 0, 0); cx.fillStyle = "#0c0d13"; cx.fillRect(0, 0, W, H);
  if (!G) return;
  const st = CH(), bg = img(st.bg), sh = G.shake > 0 ? G.shake * 14 : 0; G.shake = Math.max(0, G.shake - dt);
  cx.setTransform(DPR * K, 0, 0, DPR * K, DPR * rnd(-sh, sh), DPR * rnd(-sh, sh) * 0.6);
  if (ready(bg)) { const s = Math.max(360 / bg.naturalHeight, (VW + 200) / bg.naturalWidth) * 1.02, bw = bg.naturalWidth * s, par = G.worldW > VW ? G.camX / (G.worldW - VW) : 0;
    cx.drawImage(bg, -par * (bw - VW), 360 - bg.naturalHeight * s + 30, bw, bg.naturalHeight * s); }
  cx.save(); cx.translate(-G.camX, GROUND);
  const p = G.p, list = [];
  for (const f of G.foes) list.push(() => {
    const d = FOE[f.k], fl = f.wind > 0 ? `rgba(255,60,40,${0.25 + 0.25 * Math.sin(t * 30)})` : f.flash > 0 ? "rgba(255,255,255,.7)" : f.stagger > 0 ? "rgba(255,215,106,.3)" : null;
    if (!f.dead) shadow(f.x, d.h * 0.3);
    const lean = f.dead ? f.deadT * 6 * f.face : f.hurt > 0 ? -0.15 * f.face : f.wind > 0 ? -0.08 * f.face : 0;
    const fpose = d.right ? (f.wind > 0 ? "atk" : f.hurt > 0 || f.stagger > 0 ? "hurt" : null) : null;
    drawSprite(d.img || f.k, fpose, f.x, f.y, d.h, d.right ? f.face : -f.face, { rot: lean, alpha: f.dead ? Math.max(0, 1 - f.deadT) : 1, tint: fl, sy: f.dead ? 1 : 1 + Math.sin(t * 3 + f.x) * 0.01 });
    if (!f.dead && !d.boss) { cx.fillStyle = "rgba(0,0,0,.55)"; cx.fillRect(f.x - 26, f.y - d.h - 14, 52, 5); cx.fillStyle = "#ff6a5a"; cx.fillRect(f.x - 26, f.y - d.h - 14, 52 * f.hp / f.max, 5); }
    if (f.wind > 0 && d.gun) { cx.strokeStyle = `rgba(255,40,40,${0.4 + 0.4 * Math.sin(t * 25)})`; cx.lineWidth = 1.5; cx.beginPath(); cx.moveTo(f.x, f.y - 80); cx.lineTo(f.x + f.face * 900, f.y - 80); cx.stroke(); }
  });
  list.forEach(fn => fn());
  for (const o of G.pickups) { const im = img("fx-orb"); if (ready(im)) { cx.globalAlpha = o.t > 10 ? (Math.sin(t * 20) > 0 ? 1 : 0.3) : 1; cx.drawImage(tinted(im, "rgba(120,255,150,.55)"), o.x - 15, -40 + Math.sin(t * 4 + o.x) * 4, 30, 30); cx.globalAlpha = 1; } }
  // player afterimages
  for (const tr of p.trail) drawSprite(hero().id, p.pose, tr[0], tr[1], HERO_H, p.face, { alpha: Math.min(0.6, tr[2] * 1.4), tint: HD().col, ghost: 1 });
  if (p.seal > 0) { const a = img("fx-ki"); if (ready(a)) { cx.globalAlpha = 0.5 + 0.2 * Math.sin(t * 8); const hh = 170, ww = hh * a.naturalWidth / a.naturalHeight; cx.drawImage(a, p.x - ww / 2, p.y - hh + 10, ww, hh); cx.globalAlpha = 1; } }
  shadow(p.x, 34);
  const pose = p.pose || (p.mv ? "atk" : null), lean = !p.mv && !pose && Math.abs(p.vx) > 20 ? 0.08 : 0, bob = !p.mv && !p.air && Math.abs(p.vx) > 20 ? -Math.abs(Math.sin(t * 14)) * 4 : 0;
  drawSprite(hero().id, pose, p.x, p.y + bob, HERO_H, p.face, { rot: lean, alpha: p.inv > 0 && p.stun > 0 && Math.sin(t * 40) > 0 ? 0.5 : 1 });
  // shots
  for (const s of G.shots) {
    if (s.kind === "wave") { const im = img("fx-wave"); if (ready(im)) { cx.save(); cx.globalCompositeOperation = "lighter"; cx.translate(s.x, s.y); if (s.vx < 0) cx.scale(-1, 1); const hh = 140, ww = hh * im.naturalWidth / im.naturalHeight; cx.drawImage(im, -ww / 2, -hh / 2, ww, hh); cx.restore(); } }
    else if (s.kind === "orb") { const im = img("fx-orb"); if (ready(im)) { cx.save(); cx.globalCompositeOperation = "lighter"; cx.drawImage(im, s.x - 22, s.y - 22, 44, 44); cx.restore(); } }
    else if (s.kind === "kunai") { const im = img("fx-kunai"); if (ready(im)) { cx.save(); cx.translate(s.x, s.y); cx.rotate(Math.atan2(s.vy, s.vx)); cx.drawImage(im, -26, -8, 52, 16); cx.restore(); } }
    else { cx.fillStyle = "#ffdd88"; cx.fillRect(s.x - 10, s.y - 2, 20, 4); }
  }
  // effects
  for (const f of G.fx) { f.t += dt; const im = img("fx-" + f.k); if (!ready(im)) continue; const q = f.t / f.dur, s = 0.75 + q * 0.4, hh = f.h * s, ww = f.w ? f.w * s : hh * im.naturalWidth / im.naturalHeight;
    cx.save(); cx.globalAlpha = q < 0.2 ? q / 0.2 : Math.max(0, 1 - (q - 0.2) / 0.8); cx.globalCompositeOperation = "lighter"; cx.translate(f.x, f.y); if (f.flip) cx.scale(-1, 1); cx.drawImage(im, -ww / 2, -hh / 2, ww, hh); cx.restore(); }
  G.fx = G.fx.filter(f => f.t < f.dur);
  for (const n of G.nums) { n.t += dt; const a = n.t < 0.6 ? 1 : 1 - (n.t - 0.6) / 0.4; cx.globalAlpha = Math.max(0, a); cx.font = `800 ${n.big ? 22 : 16}px 'M PLUS Rounded 1c',sans-serif`; cx.textAlign = "center";
    const y = n.y - Math.min(1, n.t * 4) * 20; cx.lineWidth = 4; cx.strokeStyle = "rgba(0,0,0,.8)"; cx.strokeText(n.text, n.x, y); cx.fillStyle = n.col; cx.fillText(n.text, n.x, y); cx.globalAlpha = 1; }
  G.nums = G.nums.filter(n => n.t < 1);
  cx.restore();
  // boss bar
  const boss = G.foes.find(f => FOE[f.k].boss && !f.dead);
  if (boss) { const bw = VW * 0.5, bx = (VW - bw) / 2; cx.fillStyle = "rgba(0,0,0,.6)"; cx.fillRect(bx, 330, bw, 8); cx.fillStyle = boss.hp < boss.max / 2 ? "#ff3b30" : "#ff7a5a"; cx.fillRect(bx, 330, bw * boss.hp / boss.max, 8);
    cx.font = "700 11px 'M PLUS Rounded 1c',sans-serif"; cx.fillStyle = "#fff"; cx.textAlign = "center"; cx.fillText(FOE[boss.k].name, VW / 2, 325); }
  if (G.banner) { const b = G.banner; b.t += dt; const a = b.t < 0.15 ? b.t / 0.15 : b.t > 1.2 ? Math.max(0, 1 - (b.t - 1.2) / 0.3) : 1;
    cx.globalAlpha = a; cx.fillStyle = "rgba(10,10,16,.75)"; cx.fillRect(0, 62, VW, b.big ? 50 : 36); cx.fillStyle = b.col; cx.font = `800 ${b.big ? 28 : 20}px 'M PLUS Rounded 1c',sans-serif`; cx.textAlign = "center"; cx.fillText(b.text, VW / 2, b.big ? 97 : 87); cx.globalAlpha = 1; if (b.t > 1.5) G.banner = null; }
  if (G.msg) { G.msg.t += dt; cx.fillStyle = "#ffd76a"; cx.font = "700 14px sans-serif"; cx.textAlign = "center"; cx.fillText(G.msg.text, VW / 2, 100); if (G.msg.t > 1) G.msg = null; }
  if (stick) { cx.setTransform(DPR, 0, 0, DPR, 0, 0); cx.strokeStyle = "rgba(255,255,255,.3)"; cx.lineWidth = 2; cx.beginPath(); cx.arc(stick.x0, stick.y0, 40, 0, 7); cx.stroke();
    const dx = clamp(stick.x - stick.x0, -40, 40), dy = clamp(stick.y - stick.y0, -40, 40); cx.fillStyle = "rgba(255,255,255,.35)"; cx.beginPath(); cx.arc(stick.x0 + dx, stick.y0 + dy, 17, 0, 7); cx.fill(); }
}
function renderTeam() {
  $("#team").innerHTML = G.team.map((t, i) => `<div data-i="${i}" class="tm ${i === G.cur ? "cur" : ""} ${t.hp <= 0 ? "ko" : ""}"><img src="art/${t.id}-face.webp"><div><i class="bar hp"><i style="width:${t.hp / t.max * 100}%"></i></i><i class="bar ki ${t.ki >= 100 ? "full" : ""}"><i style="width:${t.ki}%"></i></i></div></div>`).join("");
}
let lastHud = "";
function hud() {
  const r = rankIdx(), next = RANKS[r + 1]?.[1] ?? 1100, prev = RANKS[r][1];
  const s = `${r}|${Math.round((G.style - prev) / (next - prev) * 20)}|${G.score}|${G.team.map(t => Math.round(t.hp / 8) + "," + Math.round(t.ki / 5)).join()}|${G.cur}`;
  if (s === lastHud) return; lastHud = s;
  $("#rank").textContent = RANKS[r][0]; $("#rank").dataset.r = r; $("#rbar i").style.width = clamp((G.style - prev) / (next - prev) * 100, 0, 100) + "%";
  $("#score").textContent = G.score.toLocaleString(); renderTeam();
  $("#bUlt").classList.toggle("ready", hero().ki >= 100); $("#bSkill").classList.toggle("dim", hero().ki < HD().skill.ki);
}

// ---------------------------------------------------------------- loop, cards, title
let last = performance.now();
function frame(now) {
  let dt = Math.min(0.033, (now - last) / 1000); last = now; const t = now / 1000;
  if (G) {
    if (G.hs > 0) { G.hs -= dt; dt *= 0.08; }
    if (G.slow > 0) { G.slow -= dt; dt *= 0.35; }
    for (const f of G.foes) bossLand(f);
    update(dt); draw(t, dt); if (G.state === "play") hud();
  } else draw(t, dt);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
let cardCb = null;
function card(html, cb) { $("#card").innerHTML = html; $("#card").hidden = false; cardCb = cb || null; }
$("#card").addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return; snd("click"); const c = b.dataset.c; $("#card").hidden = true;
  if (c === "fight" && cardCb) return cardCb();
  if (c === "resume") G.state = "play";
  else if (c === "ch") start(+b.dataset.n);
  else if (c === "title") title();
});
async function start(ch) {
  sndInit(); G = newRun(ch); img(CH().bg); $("#ui").hidden = false; renderTeam(); lastHud = "";
  banner(`Chapter ${ch + 1}: ${CH().name}`, "#e8c27a", 1); await story(CH().intro);
}
function title() {
  G = null; $("#ui").hidden = true; const best = +localStorage.getItem(BEST_KEY) || 0, open = +localStorage.getItem(PROG_KEY) || 0;
  card(`<div class="ttl"><div class="art"><img src="art/miku-big.webp"><img src="art/kagari-big.webp"><img src="art/shiden-big.webp"></div><small>Last Clan</small><h1>Kurogane Storm</h1>
    <div class="chs">${CHAPTERS.map((c, i) => `<button data-c="ch" data-n="${i}" ${i > open ? "disabled" : ""} class="${i === open ? "" : "ghost"}">${i + 1}. ${i > open ? "Locked" : c.name}</button>`).join("")}</div>
    <p class="help">Left side: drag to move. Up + Attack launches, Down + Attack in the air slams. Dash right before a hit to slow time. Tap a portrait to switch heroes.</p>
    ${best ? `<p>Best score ${best.toLocaleString()}</p>` : ""}</div>`);
}
for (const k of ["miku", "kagari", "shiden", "miku-atk", "kagari-atk", "shiden-atk", "fx-slash", "fx-xcut", "bg-waste"]) img(k);
title();
