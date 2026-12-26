// =====================================================================
//  ÖĞRETİCİ — Kagari yeni oyuncuya sıradaki dokunuşu gösterir. Camp 5'in boss'u yenilince biter, Settings'ten kapanır.
//  Hiçbir dokunuşu engellemez: oyuncu başka yere dokunursa alttaki küçük çubuğa çekilir.
// =====================================================================
const TUTOR = (() => {
  const LAST = 5, TAB = (t, text) => [`#tabs [data-arg="${t}"]`, text], BACK = "Good. Close this and let's go on";
  // a goal: title, when it is done, and the way there from the outside in. The deepest button on the screen is the one to tap
  const camp = (n, why) => [`Win Camp ${n}`, () => S.stage > n, () => [
    TAB("map", why || "Next fight. Open the map"), ["#view [data-act=region][data-arg='0']:not(.on)", "Go back to the Wastelands"],
    [`#map [data-act=stage][data-arg="${n}"]`, `Tap Camp ${n}`],
    S.tut.tip !== n && clanLevel() < needLevel(n) && campTips(n).length ? ["#sheetBox .tips button", "This camp is still too strong for us. Do this first, then come back"] : [`#sheetBox [data-act=attack][data-arg="${n}"]`, S.tut.tip === n ? "Ready? Tap Attack. If we lose, we grow stronger and try again" : "These are the enemies waiting for us. Tap Attack"],
    ["#sheetBox [data-act=fight]", "Fast fighters stand in front, archers and healers behind. This looks right. Tap Fight"]]];
  const artHero = () => S.team.find(id => !artOf(id) && artFree(id)) || "miku";
  const GOALS = [
    camp(1, "I'll show you around, Miku. First, a fight. Open the map"),
    ["Raise Miku to Lv 2", () => S.heroes.miku.lv > 1, () => [TAB("heroes", "We won some supplies. Use them to make our heroes stronger"), ["#view [data-act=hsheet][data-arg=miku]", "Tap your own card, Miku"], ["#sheetBox .hpage[data-id=miku] [data-act=lvl]", "Level up: more health and harder hits"]]],
    ["Give Miku a weapon", () => S.heroes.miku.eq.weapon, () => [TAB("heroes", "Your sword arm needs a real blade"), ["#view [data-act=hsheet][data-arg=miku]", "Tap your card again"], ["#sheetBox [data-act=slot][data-arg='miku:weapon']", "This is the weapon slot. It is empty"], ["#sheetBox [data-act=equip]", "Camps drop gear like this. Put it on"]]],
    ["Upgrade the Scrap Workshop", () => S.build || S.b.scrap > 1, () => [TAB("base", "Home is where supplies come from. Go to the base"), [() => spot("scrap"), "The workshop makes scrap all day, even while you are away. Tap it"], ["#sheetBox [data-act=up][data-arg=scrap]", "A higher level makes more scrap"]]],
    ["Train 5 troops", () => S.tut.army || S.stage > 2, () => [TAB("army", "Troops do not fight, but they make every hero stronger"), ["#view [data-act=train]", "Train a few. They need a little time"]]],
    ["Claim your login gift", () => !loginReady(), () => [TAB("quests", "A gift waits for you every day, and small quests too"), ["#view [data-act=qtab][data-arg=login]:not(.on)", "Open the gifts"], ["#view [data-act=login]:not(:disabled)", "Take it"]]],
    ["Use your free summon", () => !freeSummon(), () => [TAB("heroes", "Once a day the shrine calls someone for free"), ["#view [data-act=shrine]", "Open the shrine"], ["#sheetBox [data-act=summon][data-arg=free]", "Let's see who, or what, answers"]]],
    ["Wear your artifact", () => S.stage > 3 || Object.keys(S.art.on).length || !S.team.some(id => artFree(id)), () => [TAB("heroes", "Artifacts give a hero a special power. Let's wear yours"), [`#view [data-act=hsheet][data-arg="${artHero()}"]`, "This hero can wear it"], [`#sheetBox .hpage [data-act=artsheet][data-arg="${artHero()}"]`, "Tap the artifact slot"], ["#sheetBox [data-act=artwear]:not(:disabled)", "Put it on. Copies make it stronger"]]],
    camp(2, "Now the next camp. A new friend is waiting there"),
    camp(3), camp(4, "Someone who can heal us is near Camp 4"), camp(5, "The first boss waits at Camp 5. You are ready for this"),
  ];
  // lessons inside a fight, each until it has been done once (or shown three times)
  const LESSONS = [
    ["ult", u => { const h = S.tut.attack && B.units.find(x => x.isHero && x.side === "p" && x.hp > 0 && x.energy >= 100 && !(x.silence > 0)); return h && [`#bheroes [data-ult="${h.kind}"]`, `${HEROES[h.kind].name}'s Ki is full. Tap the glowing card for the ultimate. It does not use up the turn`, h]; }, (h, u) => h.energy < 100],
    ["skill", u => S.tut.attack && skillReady(u) && [`#bskill`, `${HEROES[u.kind].name} has 30 Ki. This skill hits much harder than a normal attack`, u, u.energy], (h, u, e) => h.energy < e],
    ["attack", u => [() => foe(validTargets(u)[0]), S.tut.attack ? `Now it is ${HEROES[u.kind].name}'s turn. Pick an enemy` : `It is ${HEROES[u.kind].name}'s turn. Tap an enemy to attack`, u], (h, u) => u !== h, 2],
    ["big", u => B.units.some(e => e.side === "e" && e.hp > 0 && e.boss && HUD.bigIn(e) === 1) && ["#bheroes", "The boss hits all of us next round. Heal up, raise a shield, or use your ultimates now", u], (h, u) => u !== h],
    ["auto", () => S.stage > 2 && ["#bauto", "Tired of tapping? Auto lets the team fight alone. x1 makes it faster", B.cur], (h, u) => u !== h || B.auto],
  ];
  const box = document.createElement("div"); box.id = "tutor"; box.hidden = true; document.body.append(box);
  let key = "", target = null, folded = false, foldKey = "", showing = null, last = -1;
  new Image().src = "art/kagari-face.webp";   // ready for the first bubble
  const rectOf = (x, y, w, h) => ({ left: x - w / 2, top: y - h / 2, width: w, height: h });
  function spot(k) { if (S.tab !== "base" || !$("vc") || !V.k) return null; const r = $("vc").getBoundingClientRect(), b = vbox(k); return { left: r.left + V.ox + b.x * V.k, top: r.top + b.y * V.k, width: b.w * V.k, height: b.h * V.k, tap: $("vc") }; }
  function foe(t) { const r = bc.getBoundingClientRect(), s = usc(t); return { ...rectOf(r.left + t.x * B.zoom, r.top + (t.y - 36 * s) * B.zoom, 62 * s * B.zoom, 84 * s * B.zoom), tap: bc }; }
  const on = () => S.opts.tutor !== false && S.stage <= LAST && !inTest();
  const goal = () => { if (S.train) S.tut.army = 1; while (S.guide < GOALS.length && GOALS[S.guide][1]()) S.guide++; return GOALS[S.guide]; };
  // the element of a step if the player can see and reach it now
  function find(how) {
    if (typeof how === "function") return $("sheet").hidden || !$("battle").hidden ? how() : null;
    const el = [...document.querySelectorAll(how)].find(e => e.getClientRects().length); if (!el || $("battle").hidden && !$("sheet").hidden && !$("sheet").contains(el)) return null;
    return el;
  }
  function hide() { if (!box.hidden) { box.hidden = true; box.innerHTML = ""; } key = ""; target = null; }
  function bar(g) {   // the small bar above the tabs while the player looks around alone
    const t = g ? `${S.guide}` : ""; if (bar.was === t) return; bar.was = t; $("guide").hidden = !g;
    if (g) setHTML($("guide"), `<button data-act="tutshow"><small>Step ${S.guide + 1}/${GOALS.length}</small><b>${g[0]}</b><i>Show me</i></button>`);
  }
  function show(k, how, text, note, dim) {
    const at = find(how); if (!at) return hide();
    const r = at.getBoundingClientRect ? at.getBoundingClientRect() : at;
    if (k !== key) {
      key = k; if (at.scrollIntoView && at.closest("#view, #sheetBox") && !at.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2))) at.scrollIntoView({ block: "center" });   // off the screen, or under a floating bar
      setHTML(box, `<i class="tring"></i><div class="tbub"><img src="art/kagari-face.webp" alt=""><div><p role="status">${text}</p><div class="tfoot"><small>${note}</small><button data-act="tutoff">Turn off</button></div></div></div>`);
      box.className = dim ? "dim" : ""; box.hidden = false;
    }
    target = at; place();
  }
  function place() {
    const r = target.getBoundingClientRect ? target.getBoundingClientRect() : target, ring = box.firstChild, bub = box.lastChild, p = 5;
    const L = Math.max(3, r.left - p), T = Math.max(3, r.top - p), R = Math.min(innerWidth - 3, r.left + r.width + p), Bt = Math.min(innerHeight - 3, r.top + r.height + p);
    ring.style.cssText = `left:${L}px;top:${T}px;width:${R - L}px;height:${Bt - T}px`;
    const w = Math.min(380, innerWidth - 24), h = bub.offsetHeight, cx = (L + R) / 2, x = clamp(cx - w / 2, 12, innerWidth - w - 12), sk = target.closest?.("#bheroes") && !$("bskill").hidden, top = sk ? $("bskill").getBoundingClientRect().top + 6 : T, up = top - h - 18 > 8, news = $("toasts").childElementCount && $("toasts").getBoundingClientRect().bottom + 10, low = !up && news > Bt + 18, y = up ? top - h - 18 : Math.min(low ? news : Bt + 18, innerHeight - h - 8);
    bub.style.cssText = `width:${w}px;left:${x}px;top:${y}px;--tx:${clamp(cx - x, 26, w - 26)}px`; bub.className = "tbub " + (sk || low ? "" : up ? "up" : "down");
  }
  function fight() {
    bar(null); const u = B.cur, T = S.tut; if (B.over && !B.win) T.tip = 0;
    if (showing) { const [n, h, done, e, need = 1] = showing; if (done(h, u, e)) { T[n] = (T[n] || 0) + 1; if (T[n] >= need) T[n] = 9; showing = null; } }
    if (B.net || !["stage"].includes(B.mode) || B.auto && !showing || B.over || B.paused || !$("bresult").hidden || !u || u.side !== "p" || B.wait > 0 || B.timers.length || B.aim) return hide();
    for (const [n, when, done, need] of LESSONS) {
      if ((T[n] || 0) >= 9) continue; const s = when(u); if (!s) continue;
      const turn = `${n}:${B.round}:${u.kind}`; if (last !== turn) { last = turn; T["_" + n] = (T["_" + n] || 0) + 1; if (T["_" + n] > 3) { T[n] = 9; continue; } }
      showing = [n, s[2], done, s[3], need]; return show("b:" + turn, s[0], s[1], "Battle lesson", false);
    }
    hide();
  }
  function tick() {
    S.tut = S.tut || {};
    if (!on()) { hide(); bar(null); if (S.stage > LAST && S.tut.on && !S.tut.end && $("battle").hidden && !ST && $("sheet").hidden) finish(); return; }
    if ($("splash") || ST || !$("net").hidden || !$("story").hidden || RITUAL.on || !$("tip").hidden) return hide();
    if (!$("battle").hidden) return $("ultscene") || $("finale") ? hide() : fight();
    showing = null;
    if (S.opts.tutor === undefined) { if (!S.seenIntro || !$("sheet").hidden) return hide(); S.opts.tutor = true; S.tut.on = true; if (S.stage === 1) { hide(); return ask(); } }
    if (!$("sheet").hidden && $("sheetBox").querySelector(".tutask")) return hide();
    S.tut.on = true;
    const g = goal(); if (!g) { hide(); return bar(null); }
    if (folded && foldKey !== g[0]) folded = false;
    if (folded) { hide(); return bar(g); }
    bar(null);
    const way = g[2](), note = `Step ${S.guide + 1}/${GOALS.length}`; let i = way.length - 1; while (i >= 0 && (!find(way[i][0]) || i === 0 && $("tabs").querySelector(".on")?.dataset.arg === way[0][0].match(/arg="(\w+)/)[1])) i--;
    if (i >= 0) {
      const el = find(way[i][0]);
      if (el.disabled) return show(`${S.guide}:wait${i}`, way[i][0], "Not enough for this yet. The base makes more every second, and won camps can be fought again", note, false);
      return show(`${S.guide}:${i}:${way[i][1]}`, way[i][0], way[i][1], note, true);
    }
    if (!$("sheet").hidden) return show(`${S.guide}:x`, "#sheetBox > .x", BACK, note, false);
    hide(); bar(g);
  }
  const ask = () => openSheet(() => `<div class="tutask"><img src="art/kagari-win-big.webp" alt="Kagari"><div class="stitle2">First time here?</div><p class="note">I can walk with you until the first boss at Camp ${LAST} and show you what to tap. You can turn it off at any time in Settings</p>
      <button class="b full" data-act="close">Yes, show me</button><button class="b alt full" data-act="tutoff">No, I'll find my own way</button></div>`);
  function finish() {
    S.tut.end = true; save(); SND.play("star");
    openSheet(() => `<div class="tutask"><img src="art/kagari-win-big.webp" alt="Kagari"><div class="stitle2">You know the way now</div><p class="note">You beat your first boss, so the tutorial ends here. New camps, the Arena and the Tower open on the map. Hold a finger on any fighter to read about them</p><button class="b full" data-act="close">Let's go</button></div>`);
  }
  // a tap somewhere else means the player wants to look around: step back until asked, or until the next goal
  addEventListener("click", e => {
    if (!e.isTrusted && !TUTOR.test || box.hidden || !target || !$("battle").hidden || box.contains(e.target)) return;
    const r = target.getBoundingClientRect ? target.getBoundingClientRect() : target, x = e.clientX, y = e.clientY;
    if ((target.contains && target.contains(e.target)) ? !target.closest(".tips") : x > r.left - 8 && x < r.left + r.width + 8 && y > r.top - 8 && y < r.top + r.height + 8) return;
    if (target.closest?.(".tips") && target.contains(e.target)) S.tut.tip = S.stage;   // the advice is followed once, then the choice is the player's
    folded = true; foldKey = GOALS[S.guide]?.[0]; hide();
  }, true);
  ACT.tutshow = () => { folded = false; closeSheet(); tick(); };
  ACT.tutoff = () => { S.opts.tutor = false; if ($("battle").hidden) { closeSheet(); render(); } tick(); toast("Tutorial off. You can turn it on again in Settings"); save(); };
  setInterval(tick, 200); addEventListener("resize", () => { if (target) place(); });
  return { tick, on, get open() { return S.stage <= LAST && !inTest(); }, get target() { return target; }, get key() { return key; } };
})();
