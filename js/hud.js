// =====================================================================
//  HUD — what the player needs to know in a fight: what a hit will do, who is burning or silenced, when the boss
//  strikes. Drawn on the battle canvas by drawBattle; it only reads the fight and never changes it.
// =====================================================================
const HUD = (() => {
  if (document.fonts) for (const f of ["900 20px 'Zen Kaku Gothic New'", "800 20px 'Shippori Mincho B1'", "700 20px Mulish", "700 20px Baskervville"]) document.fonts.load(f, "Fight 0123ğ").catch(() => {});   // the canvas does not ask for fonts by itself
  const F = "'Zen Kaku Gothic New', Mulish, sans-serif", TAU = Math.PI * 2;
  // every state a fighter can carry: [is it on, colour, sign, what it means, rounds or stacks left]
  const STATES = [
    [u => u.stun > 0 && !u.frozen && u.stun, "#ffc93c", "bolt", "Stunned", "Skips its next turn"],
    [u => u.frozen && 1, "#8fdcff", "star", "Frozen", "Skips a turn. The next hit shatters for +30%"],
    [u => u.broken && 1, "#e8f4ff", "crack", "Broken", "Skips a turn and takes +50% damage"],
    [u => u.burn > 0 && u.burn, "#ff8a3d", "flame", "Burning", "Loses HP every round"],
    [u => u.poison > 0 && (u.pStack || 1), "#7ddc3a", "drop", "Poisoned", "Loses HP every round, up to 3 stacks"],
    [u => u.silence > 0 && u.silence, "#c09aff", "cross", "Silenced", "Cannot use skills or ults"],
    [u => u.enraged && 1, "#ff5a4a", "up", "Enraged", "+35% attack"],
    [u => u.overdrive && 1, "#ff9a3a", "up", "Overdrive", "+50% attack"],
    [u => u.kind === "iwao" && u.isHero && B.st[u.side].taunt, "#ff7a5c", "bang", "Taunting", "Enemies must attack him. Takes 80% less damage"],
    [u => u.ward > 0 && 1, "#ffd76a", "shield", "Warded", "Absorbs damage before HP is lost"],
    [u => B.st[u.side].shield, "#6ab8ff", "shield", "Iron Wall", "Takes 40% less damage"],
    [u => B.st[u.side].seal, "#ffd76a", "up", "Seal power", "+30% damage"],
  ];
  const on = u => STATES.map(s => [s, s[0](u)]).filter(x => x[1] > 0);
  const SIGN = {   // on a 10 x 10 field around 0, 0
    bolt: c => { c.moveTo(1, -4); c.lineTo(-3, 1); c.lineTo(0, 1); c.lineTo(-1, 4); c.lineTo(3, -1); c.lineTo(0, -1); c.closePath(); c.fill(); },
    star: c => { for (let i = 0; i < 3; i++) { const a = i * 1.047, x = Math.sin(a) * 4, y = Math.cos(a) * 4; c.moveTo(x, y); c.lineTo(-x, -y); } c.stroke(); },
    crack: c => { c.moveTo(-1, -4); c.lineTo(1, -1); c.lineTo(-2, 1); c.lineTo(1, 4); c.stroke(); },
    flame: c => { c.moveTo(0, -4.5); c.bezierCurveTo(1, -2, 3.5, -1, 3, 1.5); c.bezierCurveTo(2.7, 4.6, -2.7, 4.6, -3, 1.5); c.bezierCurveTo(-3, 0, -2, -1, -1.6, -2); c.bezierCurveTo(-1, -1, 0, -2, 0, -4.5); c.fill(); },
    drop: c => { c.moveTo(0, -4.4); c.bezierCurveTo(1, -2, 3.2, -.5, 3.2, 1.2); c.arc(0, 1.2, 3.2, 0, Math.PI); c.bezierCurveTo(-3.2, -.5, -1, -2, 0, -4.4); c.fill(); },
    cross: c => { c.moveTo(-3, -3); c.lineTo(3, 3); c.moveTo(3, -3); c.lineTo(-3, 3); c.stroke(); },
    up: c => { c.moveTo(0, -4); c.lineTo(3.6, .4); c.lineTo(1.4, .4); c.lineTo(1.4, 4); c.lineTo(-1.4, 4); c.lineTo(-1.4, .4); c.lineTo(-3.6, .4); c.closePath(); c.fill(); },
    bang: c => { c.moveTo(0, -4); c.lineTo(0, 1); c.moveTo(0, 3.6); c.lineTo(0, 3.7); c.stroke(); },
    shield: c => { c.moveTo(0, -4); c.lineTo(3.4, -2.6); c.bezierCurveTo(3.4, 1.4, 2, 3.2, 0, 4.4); c.bezierCurveTo(-2, 3.2, -3.4, 1.4, -3.4, -2.6); c.closePath(); c.fill(); },
  };
  // small round signs above the HP bar; true when there are any
  function states(c, u, y) {
    const l = on(u).slice(0, 5), g = 14; if (!l.length) return false;
    l.forEach(([s, n], i) => { c.save(); c.translate((i - (l.length - 1) / 2) * g, y);
      c.fillStyle = "#101635f0"; c.strokeStyle = s[1]; c.lineWidth = 1.2; c.beginPath(); c.arc(0, 0, 6.4, 0, TAU); c.fill(); c.stroke();
      c.scale(.86, .86); c.fillStyle = s[1]; c.lineWidth = 1.7; c.lineCap = c.lineJoin = "round"; c.beginPath(); SIGN[s[2]](c);
      if (n > 1) { c.font = `900 8.5px ${F}`; c.textAlign = "center"; c.lineWidth = 2.6; c.strokeStyle = "#101635"; c.strokeText(n, 6, 8); c.fillStyle = "#fff"; c.fillText(n, 6, 8); }
      c.restore(); });
    return true;
  }
  // whose turn is it to be tapped, and may the player choose now
  const picking = () => B.cur && !B.auto && !B.over && !B.aim && B.wait <= 0 && !B.timers.length ? B.cur : null;
  // what a plain attack on this one will do: the HP it takes blinks on the bar, the number stands above it.
  // online the phone does not know the attack values, so there only the arrow shows
  function forecast(c, u, y, w, top) {
    const a = picking(); if (!a || a.side === u.side || !validTargets(a).includes(u)) return;
    const m = dmgMul(a, u), adv = m.adv, d = Math.max(1, Math.round(a.atk * m.k)), hit = Math.max(0, d - (u.ward || 0)), ko = d && hit * .9 >= u.hp;
    if (d) { const f = Math.max(0, u.hp - hit) / u.maxHp, t = u.hp / u.maxHp; c.globalAlpha = .45 + .45 * Math.sin(B.time * 7); c.fillStyle = "#fff"; c.fillRect(-w / 2 + w * f, top, w * (t - f), 5); c.globalAlpha = 1; }
    const txt = ko ? "KO" : d ? fmt(hit) : adv > 1 ? "Strong" : adv < 1 ? "Resists" : ""; if (!txt) return;
    const col = ko ? "#ffc53d" : adv > 1 ? "#7dffb0" : adv < 1 ? "#b9bfdc" : "#ffffff", ar = !ko && adv !== 1 ? 9 : 0;
    c.font = `900 12px ${F}`; c.textAlign = "left"; const tw = c.measureText(txt).width, pw = tw + ar + 12;
    c.fillStyle = "#101635e6"; c.beginPath(); c.roundRect(-pw / 2, y - 8, pw, 16, 5); c.fill(); if (ko || adv > 1) { c.strokeStyle = col; c.lineWidth = 1; c.stroke(); }
    c.fillStyle = col; if (ar) { const x = -pw / 2 + 9, s = adv > 1 ? 1 : -1; c.beginPath(); c.moveTo(x, y - 4 * s); c.lineTo(x + 4, y + 3 * s); c.lineTo(x - 4, y + 3 * s); c.fill(); }
    c.fillText(txt, -pw / 2 + 6 + ar, y + 4.3);
  }
  // rounds until a camp boss strikes the whole team (see bossMove): 0 = this round
  const bigIn = u => !u.boss || !BOSS_MOVE[u.kind] ? -1 : B.round % 3 === 0 ? (u.bigRound === B.round ? 3 : 0) : 3 - B.round % 3;
  const theBoss = () => B.units.find(u => u.side === "e" && u.hp > 0 && (u.boss || u.kind === "colossus"));
  function boss(c) {
    const u = theBoss(); if (!u || B.over) return;
    const pc = isPC(), w = pc ? 300 : Math.min(330, B.W - 32), x = pc ? B.W - w - 14 : (B.W - w) / 2, y = pc ? 74 : (B.orderY || 88) + 92, n = bigIn(u), el = ELEM[ELEM_OF[u.kind]];
    c.save(); c.textAlign = "left"; c.lineJoin = "round"; c.shadowColor = "#0a0e26"; c.shadowBlur = 7;
    c.font = "800 15px 'Shippori Mincho B1', Baskervville, serif"; c.fillStyle = "#fff"; c.fillText(u.name || ENEMIES[u.kind]?.name || "Boss", x, y - 7);
    if (n >= 0) { c.font = `800 12px ${F}`; c.textAlign = "right"; c.fillStyle = n ? "#ffd9a0" : `rgba(255,196,180,${.75 + .25 * Math.sin(B.time * 8)})`; c.fillText(n ? `Big attack in ${n} round${n > 1 ? "s" : ""}` : "Big attack this round", x + w, y - 7); }
    c.shadowBlur = 0; c.fillStyle = "#101635e6"; c.beginPath(); c.roundRect(x - 2, y - 2, w + 4, 20, 5); c.fill();
    const part = (v, col) => { if (v <= 0) return; c.fillStyle = col; c.beginPath(); c.roundRect(x, y, Math.max(6, w * Math.min(1, v)), 11, 3); c.fill(); };
    const g = c.createLinearGradient(0, y, 0, y + 11); g.addColorStop(0, "#ff6a55"); g.addColorStop(1, "#c4232f"); part(u.lag / u.maxHp, "#fff4d8"); part(u.hp / u.maxHp, g);
    if (!u.enraged && u.boss && u.kind !== "orochi") { c.fillStyle = "#101635b0"; c.fillRect(x + w / 2 - 1, y, 2, 11); }   // half HP: it enrages here
    if (u.tMax) { const p = w / u.tMax; for (let i = 0; i < u.tMax; i++) { c.fillStyle = i < u.tough ? "#e8f4ff" : "#ffffff26"; c.fillRect(x + i * p + 1, y + 13, p - 2, 3); } }
    c.font = `800 10px ${F}`; c.textAlign = "right"; c.lineWidth = 2.5; c.strokeStyle = "#4a0c16"; const t = Math.ceil(u.hp / u.maxHp * 100) + "%"; c.strokeText(t, x + w - 5, y + 9.2); c.fillStyle = "#fff"; c.fillText(t, x + w - 5, y + 9.2);
    c.restore();
  }
  const at = (x, y) => B.units.filter(u => u.hp > 0 && Math.abs(u.x - x) < 32 * Math.max(1, usc(u) / 2) && y < u.y + 8 && y > u.y - 84 * usc(u)).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0];
  // everything about one fighter, as a card: "title|text|title|text"
  function card(u) {
    const el = ELEM_OF[u.kind], weak = weakTo(u.kind), out = [u.isHero ? HEROES[u.kind].name : u.name || ENEMIES[u.kind]?.name || "", `HP ${fmt(Math.ceil(u.hp))}/${fmt(u.maxHp)} · Attack ${fmt(Math.round(u.atk))} · Speed ${Math.round(u.spd)}${el ? `<br>${ELEM[el].name}${weak ? `, weak to ${weak}` : ""}` : ""}${ETRAIT[u.kind] && !u.isHero ? `<br>${ETRAIT[u.kind][0].toUpperCase() + ETRAIT[u.kind].slice(1)}` : ""}`];
    if (u.tMax && !u.broken) out.push(`Toughness ${u.tough}/${u.tMax}`, "Every hit takes 1, a weak element takes 2. At 0 the enemy is Broken");
    for (const [s] of on(u)) out.push(s[3], s[4]);
    return out.join("|");
  }
  // damage of each hero after the fight, the best one in gold
  function report(team) {
    const top = Math.max(...team.map(u => u.dealt || 0)); if (!(top > 0)) return "";
    return `<div class="dealt" role="group" aria-label="Damage dealt">${[...team].sort((a, b) => (b.dealt || 0) - (a.dealt || 0)).map((u, i) => `<div class="${i ? "" : "top"}"><span><i style="height:${Math.max(4, (u.dealt || 0) / top * 100)}%"></i></span>${avatar(u.kind, 32)}<b>${fmt(Math.round(u.dealt || 0))}</b></div>`).join("")}</div><div class="desc">Damage dealt</div>`;
  }
  // hold a fighter or a hero card to read about it. A hold must not also attack or cast
  let hold = null, held = false;
  const drop = () => { clearTimeout(hold); hold = null; };
  function press(e, text) {
    drop(); held = false; if (e.pointerType === "mouse") return;   // a mouse has hover cards
    const x = e.clientX, y = e.clientY; hold = setTimeout(() => { const t = text(); if (!t) return; held = true; showTip(t, x - 16, Math.max(8, y - 220)); }, 380);
  }
  const release = () => { drop(); if (held) showTip(""); return held; };
  addEventListener("pointerup", () => { if (hold || held) release(); });
  addEventListener("pointercancel", () => { release(); held = false; });
  bc.addEventListener("contextmenu", e => e.preventDefault());
  $("bheroes").addEventListener("contextmenu", e => e.preventDefault());
  $("bheroes").addEventListener("pointerdown", e => { const b = e.target.closest("[data-tip]"); if (b) press(e, () => b.dataset.tip); });
  $("bheroes").addEventListener("click", e => { if (held) { held = false; e.stopImmediatePropagation(); } }, true);
  return { states, forecast, boss, at, card, report, press, bigIn, get held() { return held; } };
})();
