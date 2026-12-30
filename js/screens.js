// =====================================================================
//  EKRANLAR
// =====================================================================
const bar = (key, label = "") => `<div class="bar" data-prog="${key}" data-label="${label}"><div class="fill"></div></div><div class="ptxt"></div>`;
const speedBtn = key => `<button class="b teal upb" data-act="rush" data-arg="${key}"><span>Speed up</span><span>⏱</span></button>`;
const avatar = (id, size) => `<img class="av" src="${ART.portrait(id)}" ${size ? `style="width:${size}px;height:${size}px"` : ""} alt="${HEROES[id].name}">`;
const needAttr = (c, block) => `data-need='${JSON.stringify(c)}' data-block="${block ? 1 : 0}"`;

function render() {
  document.querySelectorAll("#tabs button").forEach(b => b.classList.toggle("on", b.dataset.arg === S.tab));
  const v = $("view"), dy = $("bdock") ? $("bdock").scrollTop : 0; v.dataset.tab = S.tab;
  v.classList.toggle("full", S.tab === "base"); v.classList.toggle("mapv", S.tab === "map");
  setHTML(v, VIEWS[S.tab]()); live.grow = 0;
  if (S.tab === "base") { villageInit(); if ($("bdock")) $("bdock").scrollTop = dy; }
  live();
}

// the map opens on the camp you fight next
const toCamp = () => document.querySelector("#map .node.cur")?.scrollIntoView({ block: "center" });

// where an upgrade is blocked: says what comes first and leads there
const firstBtn = (text, k) => `<button class="first" data-act="go" data-arg="bsheet:${k}"><span>${text}</span><i>Go</i></button>`;
function buildingCard(k) {
  const d = BUILDINGS[k], lv = S.b[k], cost = buildCost(k), time = buildTime(k);
  const capped = k !== "hq" && lv >= S.b.hq;
  const info = { hq: `Max level for other buildings: ${lv}`, scrap: `${rateTxt("scrap", prodRate.scrap())} scrap`, food: `${rateTxt("food", prodRate.food())} food · army eats ${upkeep().toFixed(1)}/s`,
    reactor: `${rateTxt("crystal", prodRate.crystal())} Ki crystals`, barracks: `Troop capacity ${troopCap()} · training speed x${trainSpeed().toFixed(2)}`,
    dojo: `Max hero level: ${heroCap()}`, lab: `Max research level: ${techMax()}` }[k];
  const building = S.build && S.build.key === k, top = k === "lab" && lv >= TECH_TOP;
  const val = { hq: () => S.b.hq, scrap: () => rateTxt("scrap", prodRate.scrap()), food: () => rateTxt("food", prodRate.food()), reactor: () => rateTxt("crystal", prodRate.crystal()), barracks: () => `Troop capacity ${troopCap()}`, dojo: heroCap, lab: techMax }[k];
  S.b[k]++; const next = val(); S.b[k]--;
  return `<div class="card"><div class="row"><img class="bpic" src="art/b-${k}.webp" alt=""><div class="grow"><div class="name">${d.name} <span class="lv">Lv ${lv}${building ? ` → ${lv + 1}` : ""}</span></div><div class="desc">${info}</div>${top ? "" : `<div class="desc nextl">Next level: <b>${next}</b></div>`}</div></div>
    ${building ? bar("build", "Upgrading:") + speedBtn("build") : top ? `<div class="desc" style="margin-top:8px">✅ Max level</div>` : capped ? firstBtn("Upgrade the Command Center first", "hq")
      : `<button class="b alt upb" data-act="up" data-arg="${k}" ${needAttr(cost, !!S.build)}><span>${S.build ? "Builder is busy" : "Upgrade"}</span><span>${price(cost)} ⏱${dur(time)}</span></button>`}</div>`;
}
const unlockTxt = d => d.unlock > 0 ? `Clear Camp ${d.unlock}` : "From Summon";
const elCol = id => ELEM[ELEM_OF[id]].col;
function heroTile(id) {
  const d = HEROES[id], own = S.heroes[id], inTeam = S.team.includes(id);
  return `<button class="htile ${own ? inTeam ? "in" : "" : "lock"}" style="--c:${elCol(id)}" data-act="hsheet" data-arg="${id}"><img src="art/card-${id}.webp" alt="">
    ${own ? `<span class="hlv">Lv ${own.lv}</span>${inTeam ? `<span class="tag team">In team</span>` : S.gathers[id] ? `<span class="tag">Gathering</span>` : ""}` : ""}
    <span class="hcap"><b>${d.name}</b>${own ? `<span class="stars">${starTxt(own.stars)}</span>` : `<small>🔒 ${unlockTxt(d)}</small>`}</span>${own ? `<i class="hup" data-grow="${id}" role="img" aria-label="Can get stronger" hidden></i>` : ""}</button>`;
}
function heroPage(id) {
  const d = HEROES[id], own = S.heroes[id];
  const stage = `<div class="hstage"><img src="art/card-${id}${isPC() ? "-4k" : ""}.webp" alt=""><div class="hname"><div class="name">${d.name}</div><div class="desc">${elTag(id)} ${d.role}</div>${own ? `<div class="stars">${starTxt(own.stars).replace(/./g, "<span>$&</span>")}</div>` : ""}</div>
    <button class="info" data-act="hinfo" data-arg="${id}" aria-label="About ${d.name}">i</button></div>`;
  if (!own) return `<div class="hpage lock" data-id="${id}" style="--c:${elCol(id)}">${stage}<div class="hpanel"><div class="name">🔒 Not in your clan yet</div><div class="desc">${unlockTxt(d)}</div></div></div>`;
  const st = heroStats(id), cost = heroLvCost(id), inTeam = S.team.includes(id), capped = own.lv >= heroCap();
  const need = STAR_SHARDS[own.stars - 1], sc = own.stars < 5 && starCost(own.stars);
  return `<div class="hpage" data-id="${id}" style="--c:${elCol(id)}">${stage}<div class="hpanel">
    <div class="hstats"><div><small>Level</small><b><span data-n="lv">${own.lv}</span><i>/${heroCap()}</i></b></div><div><small>HP</small><b data-n="hp">${st.hp}</b></div><div><small>Attack</small><b data-n="atk">${Math.round(st.atk)}</b></div><div><small>Speed</small><b>${SPD[id] + st.g.spd}</b></div>${st.g.crit ? `<div><small>Critical</small><b>${st.g.crit}%</b></div>` : ""}${st.ki ? `<div><small>Ki gain</small><b>+${st.ki}%</b></div>` : ""}</div>
    <div class="eq">${Object.keys(SLOTS).map(sl => { const it = itemById(own.eq[sl]);
      return `<button class="slot" data-tip="${it ? `${it.name}|${[it.atk && `Attack +${it.atk}`, it.hp && `HP +${it.hp}`, it.ki && `Ki gain +${it.ki}%`].filter(Boolean).join(", ")}` : `${SLOTS[sl].name}|Empty`}" data-act="slot" data-arg="${id}:${sl}" style="border-color:${it ? RARITY[it.rarity].color : "#ffffff22"}">${SLOTS[sl].icon}<small style="color:${it ? RARITY[it.rarity].color : "inherit"}">${it ? it.name : "+ " + SLOTS[sl].name}</small></button>`; }).join("")}${artSlot(id)}</div>
    ${Object.entries(st.g.on).filter(([, n]) => n > 1).map(([k, n]) => setLine(k, n)).join("")}
    ${gearBetter(id) ? `<button class="b alt upb autog" data-act="autogear" data-arg="${id}"><span>Equip best gear</span><span>${gearBetter(id)}</span></button>` : ""}
    ${artOf(id) ? `<button class="aline" data-act="artsheet" data-arg="${id}">${artTxt(...artOf(id))}</button>` : ""}
    ${S.gathers[id] ? bar("g:" + id, "Gathering:") : ""}
    ${sc ? `<div class="row hstar"><div class="grow"><div class="desc">⭐ Shards ${own.shards}/${need}</div><div class="bar"><div class="fill" style="width:${Math.min(100, own.shards / need * 100)}%"></div></div></div>
      <button class="b ${own.shards < need ? "alt" : "teal"}" data-act="star" data-arg="${id}" ${needAttr(sc, own.shards < need)}>Star up ${price(sc)}</button></div>` : `<div class="desc hstar">⭐ Max stars</div>`}
    <div class="hact">${capped ? `<button class="b alt" data-act="go" data-arg="bsheet:dojo">Upgrade Dojo first</button>` : `<button class="b" data-act="lvl" data-arg="${id}" ${needAttr(cost)}>Level up<br>${price(cost)}</button>`}
    ${id === "miku" ? "" : `<button class="b alt" data-act="team" data-arg="${id}">${inTeam ? "Remove from team" : "Add to team"}</button>`}</div>${!inTeam && own.lv === sharedLv() && Object.keys(S.heroes).length > TEAM_MAX ? `<p class="note">${d.name} shares the level of your fourth highest hero. Raise your top four and ${d.name} rises for free</p>` : ""}${isPC() ? `<h3 class="sh">Skills</h3>${heroSkills(id)}` : ""}</div></div>`;
}

// a level or star gained on the open hero page: light climbs the hero, the numbers count up from the old ones
const heroNums = id => { const s = heroStats(id); return { lv: S.heroes[id].lv, hp: s.hp, atk: Math.round(s.atk) }; };
function grew(id, was, star) {
  const pg = $("sheet").hidden ? null : $("sheet").querySelector(`.hpage[data-id="${id}"]`); if (!pg) return false;
  const now = heroNums(id), calm = matchMedia("(prefers-reduced-motion: reduce)").matches, out = "cubic-bezier(0.23,1,0.32,1)", st = pg.querySelector(".hstage"), img = st.querySelector("img");
  const gone = (el, kf, o) => { el.animate(kf, { fill: "both", easing: out, ...o }).onfinish = () => el.remove(); };
  const lit = img.cloneNode(); lit.className = star ? "hlit gold" : "hlit"; img.after(lit);
  gone(lit, calm ? { opacity: [.5, 0] } : { maskPosition: ["0 200%", "0 -100%"], webkitMaskPosition: ["0 200%", "0 -100%"] }, { duration: star ? 900 : 600, easing: "cubic-bezier(0.4,0,0.4,1)" });
  if (!calm) for (let i = 0; i < (star ? 16 : 8); i++) {
    const m = document.createElement("i"); m.className = star ? "hmote gold" : "hmote"; m.style.left = 24 + Math.random() * 52 + "%"; img.after(m);
    gone(m, { transform: ["translateY(0) scaleY(1)", `translateY(-${140 + Math.random() * 180}px) scaleY(.4)`], opacity: [0, 1, 0] }, { duration: 600 + Math.random() * 400, delay: Math.random() * 180 });
  }
  if (star && !calm) { const s = [...pg.querySelectorAll(".hname .stars > *")][S.heroes[id].stars - 1]; if (s) s.animate({ transform: ["scale(2.6) rotate(-40deg)", "scale(1)"], opacity: [0, 1] }, { duration: 450, delay: 250, fill: "backwards", easing: out }); }
  for (const k in now) {
    const el = pg.querySelector(`[data-n="${k}"]`), d = now[k] - was[k]; if (!el || d <= 0) continue;
    const p = document.createElement("em"); p.className = "hplus"; p.textContent = "+" + d; el.closest("div").append(p);
    gone(p, { transform: calm ? "none" : ["translateY(8px)", "none", "none"], opacity: [0, 1, 1, 0] }, { duration: 1300 });
    if (calm) continue;
    const t0 = performance.now(), dur = star ? 700 : 400;
    el.textContent = was[k];
    requestAnimationFrame(function step(t) { const q = Math.min(1, Math.max(0, (t - t0) / dur)); el.textContent = Math.round(was[k] + d * (1 - (1 - q) ** 3)); if (q < 1 && el.isConnected) requestAnimationFrame(step); });
  }
  return true;
}

// how much power the best free gear would add
function gearBetter(id) { const h = S.heroes[id], was = h.eq, p = () => { const s = heroStats(id); return unitPower(s.hp, s.atk) * (Object.values(s.g.on).some(n => n > 2) ? 1.06 : Object.values(s.g.on).some(n => n > 1) ? 1.03 : 1); }, a = p(); h.eq = bestGear(id); const b = p(); h.eq = was; return b > a * 1.01 ? `+${Math.max(1, Math.round((b / a - 1) * 100))}% power` : ""; }
const artSlot = id => { const a = artOf(id); return `<button class="slot art ${a ? "on" : ""}" data-tip="${a ? `${ARTS[a[0]].name} Lv ${a[1]}|${artTxt(...a)}` : "Artifact|Empty"}" data-act="artsheet" data-arg="${id}">${a ? artPic(a[0], 24) : `<span class="ghost">${artPic(id, 24)}</span>`}<small>${a ? `${ARTS[a[0]].name}` : "+ Artifact"}</small></button>`; };
// one artifact: picture, level, effect and how close the next level is
function artRow(k, button = "") {
  const lv = S.art.lv[k], o = artOwner(k), A = ARTS[k];
  return `<div class="arow ${lv ? "" : "un"}">${artPic(k, 56)}<div class="grow"><b>${A.name}</b><small>${lv ? `Lv ${lv}${lv < ART_MAX ? ` · copies ${S.art.n[k]}/${lv}` : " · max"}` : "Not found yet"}${A.of ? ` · ${HEROES[A.of].name} only` : ""}${o ? ` · worn by ${HEROES[o].name}` : ""}</small>
    <p>${artTxt(k, lv || 1)}<br>+${Math.round(ART_BASE * 100 * (lv || 1))}% HP and attack</p>${lv && lv < ART_MAX ? `<p class="nx">Lv ${lv + 1}: ${artTxt(k, lv + 1)}</p>` : ""}</div>${button}</div>`;
}
function artsHtml(id) {
  const own = Object.keys(S.art.lv).length, on = id && S.art.on[id], keys = Object.keys(ARTS).filter(k => !id || artFits(k, id)).sort((a, b) => (b === on) - (a === on) || !!S.art.lv[b] - !!S.art.lv[a]);
  return `<div class="stitle2">${id ? `${HEROES[id].name} · Artifact` : `Artifacts ${own}/${Object.keys(ARTS).length}`}</div><p class="note">${id ? "A hero wears one artifact. It also works in the Arena" : "Found in Summon. Extra copies raise their level. Each hero wears one"}</p>
    ${keys.map(k => artRow(k, !id ? "" : k === on ? `<button class="b alt" data-act="artoff" data-arg="${id}">Remove</button>` : S.art.lv[k] ? `<button class="b teal" data-act="artwear" data-arg="${id}:${k}">Wear</button>` : "")).join("")}
    ${own < Object.keys(ARTS).length ? `<button class="b full" style="margin-top:12px" data-act="shrine">Go to Summon</button>` : ""}`;
}
function heroSkills(id) {
  const d = HEROES[id];
  const bonds = BONDS.filter(b => b.a === id || b.b === id).map(b => `<div class="bnd">${avatar(b.a === id ? b.b : b.a, 40)}<div><b>${HEROES[b.a === id ? b.b : b.a].name}</b><p>${b.text}</p><p>Link Ult: ${b.link}, when both have full Ki</p></div></div>`).join("");
  const sty = Object.keys(STYLES).filter(k => STYLES[k].ids.includes(id)).map(k => `<div class="bnd"><span class="svs">${STYLES[k].ids.map(i => avatar(i, 32)).join("")}</span><div><b>${STYLES[k].name}</b><p>2 heroes: ${styleTxt(k, 2)}</p><p>3 heroes: ${styleTxt(k, 3)}</p></div></div>`).join("");
  return `<div class="skills">${[...d.skills].sort((a, b) => (a[1] === "Passive") - (b[1] === "Passive")).map(s => `<div class="${s[1].split(" ")[0].toLowerCase()}"><b>${s[0]}</b><i>${s[1]}</i><p>${s[2]}</p></div>`).join("")}</div>
    ${sty ? `<h3 class="sh">Team styles</h3><div class="skills">${sty}</div>` : ""}
    ${bonds ? `<h3 class="sh">Bonds</h3><div class="skills">${bonds}</div>` : ""}<div class="desc" style="margin-top:12px">Each star gives +12% attack and HP, and +10 Ki at the start of a battle</div>`;
}
function heroInfo(id) {
  const d = HEROES[id];
  return `<div class="row">${avatar(id)}<div class="grow"><div class="name">${d.name}${elTag(id)}</div><div class="desc">${d.role}</div></div></div>
    <div class="desc" style="margin-top:10px">${d.bio}</div>
    ${heroSkills(id)}`;
}
function researchHtml() {
  let h = "";
  if (S.rq) h += `<div class="card"><div class="name">${TECH[S.rq.key].icon} ${TECH[S.rq.key].name} → Lv ${techLv(S.rq.key) + 1}</div>${bar("rq", "Researching:")}${speedBtn("rq")}</div>`;
  for (const k in TECH) {
    const T = TECH[k], l = techLv(k), c = techCost(k), max = l >= techMax(), req = T.req && techLv(T.req[0]) < T.req[1];
    h += `<div class="card ${req ? "locked" : ""}"><div class="row"><div class="ico">${T.icon}</div><div class="grow"><div class="name">${T.name} <span class="lv">Lv ${l}</span></div>
      <div class="desc">${l >= TECH_TOP ? T.eff(l) : `${l ? `Now: ${T.eff(l)} · ` : ""}Next: ${T.eff(l + 1)}`}</div>
      ${req ? `<div class="desc">🔒 Requires ${TECH[T.req[0]].name} Lv ${T.req[1]}</div>` : ""}</div></div>
      ${req ? "" : l >= TECH_TOP ? `<div class="desc" style="margin-top:8px">✅ Max level</div>` : max ? firstBtn("Upgrade the Laboratory first", "lab") : `<button class="b alt upb" data-act="research" data-arg="${k}" ${needAttr(c, !!S.rq)}><span>${S.rq ? "Lab is busy" : "Research"}</span><span>${price(c)} ⏱${dur(techTime(k))}</span></button>`}</div>`;
  }
  return h;
}
function arenaHtml() {
  arenaCheck();
  const A = S.arena, lg = league(A.rating);
  let h = `<div class="arh"><div class="ico">${lg[1]}</div><div class="grow"><div class="name">${lg[0]} League</div><div class="desc">${A.rating} points · ${A.wins} wins · your Clan Level ${clanLevel()}</div></div><div><b>${A.tickets}/5</b><small>tickets</small></div></div>
    <p class="note">Each win pays 💠${ARENA_CRYSTAL} and hero shards. Tickets refill daily</p>`;
  A.rivals.forEach((r, i) => {
    h += `<div class="card rival"><div class="grow"><div class="name">${r.name}</div><div class="desc">Clan Level ${rivalLevel(r, i)}</div><div class="row" style="gap:${r.heroes.length > 3 ? 4 : 8}px;margin-top:8px">${r.heroes.map(id => avatar(id, r.heroes.length > 3 ? 34 : 48)).join("")}</div></div>
      <button class="b" data-act="arenaFight" data-arg="${i}" ${A.tickets && battleTeam().length ? "" : "disabled"}>Fight</button></div>`;
  });
  return h + `<button class="b alt full" data-act="arenaRefresh">New rivals</button>`;
}

let taps = 0;
let bagTab = "all", bagSel = 0, bagSort = "rarity";   // open page and picked item of the bag
let qtab = "daily";   // open page of the Quests tab
const VIEWS = {
  base() {
    return `<div id="villageWrap"><canvas id="vc"></canvas>
      <div class="vhud"><button class="b alt" data-act="blist">Buildings</button><button class="b alt" data-act="lab">Research</button><span class="grow">${S.rq ? `🔬 ${TECH[S.rq.key].name}` : ""}</span><button class="b alt" data-act="settings" aria-label="Settings">⚙️</button></div>${isPC() ? "" : NEXT}</div>${isPC() ? `<aside id="bdock">${dockHtml()}</aside>` : ""}`;
  },
  heroes() {
    return `<div class="btns" style="margin:0 0 8px;display:grid;grid-template-columns:1fr 1fr"><button class="b alt" data-act="bag">🎒 Bag (${S.inv.length})</button><button class="b alt" data-act="arts">${artPic("jade", 20)} Artifacts</button><button class="b alt" data-act="storylist">📖 Story</button><button class="b" data-act="shrine">✨ Summon${freeSummon() ? " · free" : ""}</button></div>
      <h2>Heroes <span class="lv">Team ${S.team.length}/${TEAM_MAX}</span></h2>${Object.keys(S.heroes).length > TEAM_MAX ? `<p class="note">Your fourth highest hero is Lv ${sharedLv()}. Everyone below rises to it for free</p>` : ""}<div class="hgrid">${Object.keys(HEROES).sort((a, b) => S.team.includes(b) - S.team.includes(a) || !!S.heroes[b] - !!S.heroes[a]).map(heroTile).join("")}</div>`;
  },
  army() {
    const cap = troopCap(), tot = troopTotal(), queued = S.train ? S.train.n : 0, room = cap - tot - queued;
    const tb = troopBonus(S.troops, true), now = { sword: [tb.atk, "hero attack"], gun: [tb.ki, "Ki gain"], shield: [tb.hp, "hero HP"] };
    let h = `<h2>Army <span class="lv">${tot}/${cap}</span></h2>
      <div class="card"><div class="bar" style="margin:0 0 8px"><div class="fill" style="width:${Math.min(100, tot / cap * 100)}%"></div></div><div class="desc">Troops make every hero stronger. They eat 🥫${rateTxt("food", upkeep())}${hungry() ? `<br><b style="color:#ff8a8a">Hungry: support is 30% weaker</b>` : ""}</div>
      ${healable() ? `<button class="b teal upb" data-act="heal" ${needAttr(healCost(healable()))}><span>Heal ${healable()} wounded</span><span>${price(healCost(healable()))}</span></button>` : ""}</div>`;
    if (S.train) h += `<div class="card"><div class="desc">${TROOPS[S.train.type || "sword"].icon} ${S.train.n} ${TROOPS[S.train.type || "sword"].name} in training</div>${bar("train")}${speedBtn("train")}<p class="note" style="margin:8px 0 0">The next training can start when this one ends</p></div>`;
    h += `<div class="tgrid">`;
    for (const ty in TROOPS) {
      const T = TROOPS[ty], tl = S.tlv[ty], tc = tlvCost(ty);
      h += `<div class="card"><div class="row"><div class="ico">${T.icon}</div><div class="grow"><div class="name">${T.name} <span class="lv">Lv ${tl}</span></div><div class="desc">${pct(now[ty][0])} ${now[ty][1]}${S.wounded[ty] ? ` · ${S.wounded[ty]} wounded` : ""}</div></div><div class="trp"><b>${S.troops[ty]}</b><small>ready</small></div></div>
        ${room > 0 && !S.train ? `<div class="trb">` + [...new Set([5, 10, room])].filter(n => n <= room).map(n => { const c = troopCost(ty, n);
          return `<button class="b alt" data-act="train" data-arg="${ty}:${n}" ${needAttr(c, !!S.train)}><b>${n === room ? "Fill " : "+"}${n}</b><small>${price(c)}</small></button>`; }).join("") + `</div>` : ""}
        ${tl < S.b.barracks ? `<button class="b teal upb" data-act="tlv" data-arg="${ty}" ${needAttr(tc)}><span>Level up to ${tl + 1}</span><span>${price(tc)}</span></button>` : ""}</div>`;
    }
    return h + `</div><p class="note">${room <= 0 && !S.train ? "Barracks full. " : ""}Upgrade the Barracks for more room and higher troop levels</p>`;
  },
  quests() {
    dailyCheck();
    const mid = gameDate(); mid.setHours(24, 0, 0, 0);
    wbossCheck();
    const ld = S.login.day % 28, ready = loginReady(), W = S.wboss, cs = colossusStats(), all = QUESTS.every(q => S.daily.claimed[q.k]);
    const dqs = QUESTS.map(q => ({ q, p: Math.min(q.n, S.daily.prog[q.k] || 0), got: S.daily.claimed[q.k] })), achs = ACH.map(a => ({ a, p: Math.min(a.n, a.v()), got: S.ach[a.k] }));
    const tiers = WB_TIERS.map((t, i) => ({ t, i, ok: (W.prog || 0) >= t.prog, got: W.claimed[i] }));
    const dot = { daily: dqs.some(x => !x.got && x.p >= x.q.n) || (all && !S.daily.chest), login: ready, boss: tiers.some(x => x.ok && !x.got), goals: achs.some(x => !x.got && x.p >= x.a.n) };
    // one goal: what, how far, the reward, and a button to claim it or to go where it is done
    const line = (ic, go, text, rw, p, n, got, act, arg, u = "") => `<div class="qrow ${got ? "got" : p >= n ? "ok" : ""}"><span class="qic"><img src="art/i-${ic}.webp" alt=""></span><div class="grow"><div class="name">${text}</div>${got ? "" : `<div class="qbar"><div class="bar"><div class="fill" style="width:${Math.min(100, p / n * 100)}%"></div></div><small>${p}${u}/${n}${u}</small></div>`}<div class="desc">${rw}</div></div>
      ${got ? "✅" : p >= n ? `<button class="b teal" data-act="${act}" data-arg="${arg}">Claim</button>` : go ? `<button class="b alt" data-act="tab" data-arg="${go}">Go</button>` : ""}</div>`;
    const DO = { win: ["attack", "map"], build: ["hammer", "base"], train: ["troops", "army"], lvl: ["up", "heroes"], gather: ["food", "map"], ult: ["ki", "map"] };
    const GOAL = { camp: ["camp", "map"], win: ["attack", "map"], ult: ["ki", "map"], aren: ["arena", "map"], hero: ["story", "heroes"], hq8: ["hq", "base"], sum3: ["summon", "heroes"], star: ["star", "heroes"] }, goal = k => GOAL[Object.keys(GOAL).find(g => k.startsWith(g))] || ["quests", ""];
    const order = (x, n) => x.got ? 2 : x.p >= n ? 0 : 1;
    const n = rewardsReady(), h = `<div class="seg" style="margin:4px 0 16px">${[["daily", "Daily"], ["login", "Login"], ["boss", "Boss"], ["goals", "Goals"]].map(([k, t]) => `<button class="${qtab === k ? "on" : ""}" data-act="qtab" data-arg="${k}">${t}${dot[k] ? `<i class="qdot"></i>` : ""}</button>`).join("")}</div>${n > 1 ? `<button class="b teal upb" style="margin:0 0 16px" data-act="claimall"><span>Claim all</span><span>${n}</span></button>` : ""}`;
    if (qtab === "login") return h + `<h2>Login calendar</h2><div class="lcal">${LOGIN.map((r, i) => { const big = (i + 1) % 7 === 0, k = Object.keys(r).find(x => RES[x]);
        return `<div class="${i < ld ? "got" : i === ld && ready ? "now" : ""} ${big ? "big" : ""}"><small>${i + 1}</small><span>${i < ld ? "✅" : big || r.item ? "🎁" : r.shards ? "⭐" : RES[k].icon}</span><b>${big ? "Chest" : r.item ? "Gear" : fmt(r.shards || r[k])}</b></div>`; }).join("")}</div>
      <button class="b teal full" data-act="login" ${ready ? "" : "disabled"}>${ready ? `Claim day ${ld + 1}: ${loginTxt(LOGIN[ld])} + ${boostTxt(loginBoost(ld))} + ⚡20` : "Come back tomorrow"}</button>`;
    if (qtab === "boss") return h + `<div class="bq"><div><div class="wbh"><img src="art/colossus.webp" alt=""><div><small>Weekly boss</small><b>Iron Colossus</b><span>❤️ ${fmt(cs.hp)}</span><span>⚔️ ${fmt(cs.atk)}</span></div></div>
      <p class="note">Deal as much damage as you can in 8 rounds. It adds up all week, and no troops are lost</p>
      <button class="b full" data-act="wboss" ${W.tries > 0 && battleTeam().length ? "" : "disabled"}>Fight · ${W.tries}/2 left today</button>
      </div><div><h2>Weekly rewards</h2><div class="card">${tiers.map(({ t, i, got }) => line("skull", "", t.prog < 1 ? "Destroy half of it" : t.prog === 1 ? "Destroy it once" : `Destroy it ${t.prog} times`, `<span>${costTxt(t.rw)}${t.shards ? ` ⭐${t.shards}` : ""}</span>`, Math.round(Math.min(t.prog, W.prog || 0) * 100), t.prog * 100, got, "wbclaim", i, "%")).join("")}</div></div></div>`;
    if (qtab === "goals") return h + `<div class="card qgrid">${achs.sort((x, y) => order(x, x.a.n) - order(y, y.a.n)).map(({ a, p, got }) => line(...goal(a.k), a.text, `<span>💠${fmt(a.rw)}</span>`, p, a.n, got, "achclaim", a.k)).join("")}</div>`;
    return h + `<div class="dq">${evCard()}<h2>Daily quests <span class="lv">${mid - gameNow() < 36e5 ? Math.ceil((mid - gameNow()) / 6e4) + " min left" : Math.floor((mid - gameNow()) / 36e5) + "h left"}</span></h2><div class="card qgrid">${dqs.sort((x, y) => order(x, x.q.n) - order(y, y.q.n)).map(({ q, p, got }) => line(...DO[q.k], q.text, `<span>${costTxt(q.rw)}</span>`, p, q.n, got, "claim", q.k)).join("")}</div>
      <div class="card"><div class="row"><div class="ico">🎁</div><div class="grow"><div class="name">Daily chest</div><div class="desc">Finish every quest: Rare gear, 💠30, ⭐3, ⚡30 and 3 speed-ups</div></div>${S.daily.chest ? "✅" : all ? `<button class="b teal" data-act="chest">Open</button>` : ""}</div></div></div>`;
  },
  map() {
    const G = REGIONS[S.region] || REGIONS[0], ev = eventNow(), off = S.hard ? STAGE_COUNT : 0, next = S.hard ? S.night + 1 : S.stage, rs = regionStars(S.region, off);
    const mode = (act, name, ok, sub, lock) => `<button class="mode ${ok ? "" : "lock"}" data-act="${act}"><img src="art/mode-${act}.webp" alt=""><b>${name}</b><small>${ok ? sub() : "🔒 Camp " + lock}</small></button>`;
    // camps keep clear of the bars floating over the top and bottom of the map
    const my = y => (15 + (y - 7) * 0.8).toFixed(1), cur = next - G.from, path = p => p.map(([x, y]) => x + "," + my(y)).join(" ");
    // the event stands where it does not cover the camp you are up to
    const low = ev && !isPC() && cur > 5, evLine = ev ? `<div class="mev">${ev.icon} <b>${ev.name}</b> ${ev.text}</div>` : "";
    let h = `<div class="mtop"><div><div class="seg">${REGIONS.map((g, i) => { const lockd = next < g.from;
        return `<button class="${S.region === i ? "on" : ""}" data-act="region" data-arg="${i}" ${lockd ? "disabled" : ""} title="${g.name}">${lockd ? "🔒 " : ""}${g.short}</button>`; }).join("")}</div>
      <div class="mstars"><b>${S.hard ? "Nightmare " : ""}★ ${rs}/36</b>${S.hard ? "" : STAR_CHEST.map((c, i) => { const got = S.starChest[S.region + "-" + i], ok = rs >= c.need;
        return `<button class="${got ? "got" : ok ? "ok" : ""}" data-act="starchest" data-arg="${S.region}-${i}" ${!got && ok ? "" : "disabled"}>${got ? "✅" : "🎁"} ${c.need}</button>`; }).join("")}${S.stage > STAGE_COUNT ? `<button class="ok" data-act="night">${S.hard ? "Normal" : "Nightmare"}</button>` : ""}</div>
      ${low ? "" : evLine}</div></div>
      <div id="map" class="${G.key}"><svg viewBox="0 0 100 100" preserveAspectRatio="none"><polyline points="${path(G.pos)}"/><polyline class="won" points="${path(G.pos.slice(0, Math.max(0, cur + 1)))}"/></svg>`;
    G.pos.forEach(([x, y], i) => {
      const n = G.from + i, cls = n < next ? "done" : n === next ? "cur" : "lock";
      h += `<button class="node pic ${cls}" style="left:${x}%;top:${my(y)}%" data-act="stage" data-arg="${n + off}"><img class="mi" src="art/m-${n < next ? "done" : isBossCamp(n) ? "boss" : "camp"}.webp" alt=""><span class="n">Camp ${n}</span>${S.stars[n + off] ? `<span class="st">${campStars(S.stars[n + off])}</span>` : ""}</button>`;
    });
    // Miku stands at the camp you are up to (the last camp once the region is cleared)
    const at = Math.min(next, G.from + G.pos.length - 1) - G.from;
    if (at >= 0) { const [x, y] = G.pos[at]; h += `<img class="mhero" src="art/c-miku.webp" alt="Miku" style="left:${x}%;top:${my(y)}%">`; }
    if (!S.region) for (const nd of S.nodes) {
      const who = Object.keys(S.gathers).find(id => S.gathers[id].nodeId === nd.id);
      h += `<button class="node res ${who ? "busy" : "pic"}" style="left:${nd.x}%;top:${my(nd.y)}%" data-act="node" data-arg="${nd.id}">${who ? `<img src="${ART.portrait(who)}">` : `<img class="mi" src="art/m-${nd.type}.webp" alt="${NODE_TYPES[nd.type].name}">`}</button>`;
    }
    return h + `</div><div class="mdock"><div>${low ? evLine : ""}
      ${mode("arena", "Arena", S.stage > ARENA_UNLOCK, () => { const r = S.pvp?.rating ?? 1000; return `${league(r)[0]} ${r}`; }, ARENA_UNLOCK)}
      ${mode("clan", "Clan", S.stage > RAID.camp, () => "Orochi", RAID.camp)}
      ${mode("tower", "Tower", S.stage > TOWER_UNLOCK, () => (towerCheck(), `Floor ${S.tower.floor + 1}`), TOWER_UNLOCK)}
      ${mode("exp", "Expedition", S.stage > EXP_UNLOCK, () => (expCheck(), S.exp.run ? `Floor ${S.exp.run.f + 1}/${EXP_FLOORS}` : `${S.exp.runs} run${S.exp.runs === 1 ? "" : "s"} left`), EXP_UNLOCK)}
      ${mode("dungeon", "Dungeons", S.stage > 5, () => `${dngRuns()}/${DNG_RUNS} runs`, 5)}</div></div>`;
  },
};

// ---- alt sayfa ----
let sheetFn = null, sheetBack = null;   // sheetBack: hero whose page the ✕ returns to
const drawSheet = () => { setHTML($("sheetBox"), `<button class="x" ${sheetBack ? `data-act="hsheet" data-arg="${sheetBack}"` : `data-act="close"`} aria-label="Close">✕</button>` + sheetFn()); live(); };
function openSheet(fn, back = null) { sheetFn = fn; sheetBack = back; $("sheet").hidden = false; drawSheet(); $("sheetBox").scrollTop = 0; }
const NEXT = `<button id="next" data-act="go" hidden></button>`, dockHtml = () => `${NEXT}<div class="stitle2">Buildings</div>${Object.keys(BUILDINGS).map(buildingCard).join("")}`;
// the building list beside the base (PC) is not redrawn with the base, so it follows here
function refreshSheet() { const d = $("bdock"); if (d) { const y = d.scrollTop; setHTML(d, dockHtml()); d.scrollTop = y; drawNext(); live(); } if (sheetFn && !$("sheet").hidden) drawSheet(); }
function closeSheet() { $("sheet").hidden = true; sheetFn = sheetBack = null; }
$("sheet").addEventListener("click", e => { if (e.target.id === "sheet") sheetBack ? ACT.hsheet(sheetBack) : closeSheet(); });

function evCard() {
  const ev = eventNow(); if (ev) return `<div class="card" style="border-color:#ffb53a88"><div class="name">${ev.icon} ${ev.name} <span class="lv">Weekend event · live</span></div><div class="desc">${ev.text}</div></div>`;
  const nx = evOfWeek(), left = (5 - gameDate().getDay() + 7) % 7;
  return `<div class="card" style="opacity:.75"><div class="name">${nx.icon} Next weekend: ${nx.name}</div><div class="desc">${nx.text} · starts in ${left} day${left === 1 ? "" : "s"}</div></div>`;
}
const enemyRows = en => `<div class="foes${en.length > 4 ? " many" : ""}">${en.map(e => `<div class="foe" style="--c:${elCol(e.kind)}"><img src="${ART.portrait(e.art || e.kind)}" alt=""><b>${e.name}</b><small>❤️ ${fmt(e.hp)}</small><small>⚔️ ${fmt(e.atk)}</small>${weakTo(e.kind) ? `<small class="wk">Weak: ${weakTo(e.kind)}</small>` : ""}</div>`).join("")}</div>
  ${[...new Set(en.filter(e => ETRAIT[e.kind]).map(e => `<div class="desc">${e.name}: ${ETRAIT[e.kind]}</div>`))].join("")}`;
// several rewards at once (Claim all) speak once, at the end
let many = false; const claimed = msg => { if (many) return; SND.play("coin"); toast(msg); render(); save(); };
// the one thing worth doing now, for the card on the base: [icon, text, where it leads]. The camp's own tips decide, but only what can be paid for
function nextStep() {
  const n = rewardsReady(); if (n) return ["🎁", n > 1 ? `${n} rewards are waiting for you` : "A reward is waiting for you", "rewards"];
  if (freeSummon()) return ["✨", "Use your free summon", "shrine"];
  const camp = S.stage <= STAGE_COUNT ? S.stage : S.night < STAGE_COUNT ? STAGE_COUNT + S.night + 1 : 0; if (!camp) return null;
  const tips = campTips(camp); if (!tips.length && energy() >= enCost(camp)) return ["⚔️", `You are ready for ${campName(camp)}`, "stage:" + camp];
  const can = t => { const [a, k] = t.go.split(":");
    return a === "bsheet" ? !S.build && canPay(buildCost(k)) : a === "lab" ? !S.rq && Object.keys(TECH).some(x => t.text.includes(TECH[x].name) && canPay(techCost(x))) : t.icon === "⛺" ? !S.train && Object.keys(TROOPS).some(ty => canPay(troopCost(ty, 5))) || healable() > 0 && canPay(healCost(healable())) : t.go === "tab:army" ? Object.keys(TROOPS).some(ty => S.tlv[ty] < S.b.barracks && canPay(tlvCost(ty)))
      : t.icon === "⭐" ? canPay(starCost(S.heroes[k].stars)) : t.icon === "⬆" ? canPay(heroLvCost(k)) && S.heroes[k].lv < heroCap() : t.go !== "tab:map"; };
  const t = tips.find(can); if (t) return [t.icon, t.text, t.go];
  const b = !S.build && ["hq", ...Object.keys(BUILDINGS)].find(k => (k === "hq" || S.b[k] < S.b.hq) && !(k === "lab" && S.b[k] >= TECH_TOP) && canPay(buildCost(k))); if (b) return ["🔨", `Upgrade: ${BUILDINGS[b].name}`, "bsheet:" + b];
  return S.nodes.length && Object.keys(S.heroes).some(id => !S.team.includes(id) && available(id)) ? ["🌱", "Send a hero to gather on the map", "tab:map"] : tips.length && energy() >= 6 ? ["🎁", "Win better gear and hero shards: Dungeons, Tower, Expedition", "tab:map"] : null;
}
function drawNext() {
  const el = $("next"); if (!el) return; const s = TUTOR.on() ? null : nextStep(), k = s ? s.join("|") : ""; el.hidden = !s; if (!s || el.was === k) return;
  el.was = k; el.dataset.arg = s[2]; setHTML(el, `<span>${s[0]}</span><span class="grow"><small>Your next step</small><b>${s[1]}</b></span><i>Go</i>`);
}
const rewardsReady = () => QUESTS.filter(q => (S.daily.prog[q.k] || 0) >= q.n && !S.daily.claimed[q.k]).length + achReady() + bossReady() + (loginReady() ? 1 : 0);
function stageSheet(n) {
  if (!campOpen(n)) return toast("Clear the previous camp first");
  openSheet(() => {
    const en = stageEnemies(n), replay = campDone(n), rw = evBoost(stageReward(n, replay), true), team = battleTeam();
    const unlock = Object.keys(HEROES).find(id => HEROES[id].unlock === n && !S.heroes[id]);
    const busy = S.team.filter(id => S.gathers[id]).map(id => HEROES[id].name);
    const cl = clanLevel(), nl = needLevel(n), got = S.stars[n] || 0;
    return `<div class="stitle2">${campName(n)}${isBossCamp(n) ? `<span class="tag team">Boss</span>` : ""}${replay ? `<span class="tag">Replay</span>` : ""}</div>
      <div class="vsbar"><div><small>Clan Level</small><b style="color:${cl >= nl ? "#7be08a" : "#ff8a8a"}">${cl}</b></div><div class="vsl"><i style="width:${Math.max(6, Math.min(100, cl / nl * 100))}%"></i></div><div><small>Needed</small><b>${nl}</b></div></div>
      ${cl >= nl ? `<div class="desc" style="margin:-4px 0 12px">Your clan is ready for this camp</div>` : got === 3 ? "" : tipsHtml(n)}
      ${enemyRows(en)}${isBossCamp(n) ? `<div class="desc">Unleashes a big attack every 3rd round</div>` : ""}
      ${got === 3 ? "" : `<div class="goals">${["Win the battle", "At most one hero falls", `Win within ${STAR_ROUNDS} rounds`].map((t, i) => `<div><span class="${got > i ? "on" : ""}">★</span>${t}</div>`).join("")}</div>`}
      ${rwChips(rw)}${unlock && !replay ? `<div class="fbond">${avatar(unlock, 40)}<div class="grow"><b>${HEROES[unlock].name} joins your clan</b><div class="desc">${HEROES[unlock].role}</div></div></div>` : ""}
      ${busy.length ? `<div class="desc" style="margin-bottom:8px">${busy.join(", ")} cannot fight: out gathering</div>` : ""}
      ${n === 1 ? `<div class="desc" style="margin-bottom:8px">On each hero's turn tap an enemy. Tap a glowing hero card to use the ult</div>` : ""}
      <div class="bfoot">${energy() < enCost(n) ? `<button class="b teal full" style="margin-bottom:8px" data-act="enbuy" ${(S.daily.enbuy || 0) < EN_BUY.perDay && S.res.crystal >= EN_BUY.cost ? "" : "disabled"}>Refill ⚡${EN_BUY.gain} for 💠${EN_BUY.cost} (${EN_BUY.perDay - (S.daily.enbuy || 0)} left today)</button>` : ""}
      ${replay && got === 3 ? `<div class="two">${[1, 5].map(k => `<button class="b alt" data-act="sweep" data-arg="${n}:${k}" ${energy() >= enCost(n) * k ? "" : "disabled"}>Quick clear x${k} · ⚡${enCost(n) * k}</button>`).join("")}</div>` : replay ? `<div class="desc" style="margin-bottom:8px">Earn 3 stars here to unlock Quick clear</div>` : ""}
      <button class="b full" data-act="attack" data-arg="${n}" ${team.length && energy() >= enCost(n) ? "" : "disabled"}>Attack · ⚡${enCost(n)}</button></div>`;
  });
}
function nodeSheet(id) {
  openSheet(() => {
    const nd = S.nodes.find(n => n.id === +id); if (!nd) return `<div class="desc">This resource is depleted.</div>`;
    const t = NODE_TYPES[nd.type], who = Object.keys(S.gathers).find(h => S.gathers[h].nodeId === nd.id);
    let h = `<div class="stitle2">${t.icon} ${t.name}</div><div class="desc" style="margin:4px 0 10px">${RES[nd.type].icon} ${fmt(nd.amount)} ${RES[nd.type].name} · ⏱ ${dur(GATHER_TIME)}</div>`;
    if (who) return h + `<div class="desc">${HEROES[who].name} is gathering</div>${bar("g:" + who)}`;
    const free = Object.keys(S.heroes).filter(available);
    h += free.length ? `<div class="desc" style="margin-bottom:6px">Who should go? (Gathering heroes can't fight.)</div>` : `<div class="desc">All heroes are busy.</div>`;
    for (const hid of free) h += `<button class="b alt full" style="margin:4px 0;text-align:left;display:flex;align-items:center;gap:8px" data-act="gather" data-arg="${hid}:${nd.id}">${avatar(hid, 32)} Send ${HEROES[hid].name} ${hid === "shiden" ? `· ⏱${dur(GATHER_TIME * 0.6)} · ${RES[nd.type].icon}${fmt(nd.amount * 1.5)}` : ""}</button>`;
    return h;
  });
}

// ---- dokunma eylemleri ----
const ACT = {
  // a tip leads to the screen where the upgrade is done (from the result screen, too)
  go(arg) { const [a, ...b] = arg.split(":"); if (B) ACT.bdone(); closeSheet(); ACT[a](b.join(":")); },
  tab(t) { S.tab = t; closeSheet(); render(); $("view").scrollTop = 0; toCamp(); },
  up(k) {
    const lv = S.b[k], cost = buildCost(k);
    if (S.build || !canPay(cost) || (k !== "hq" && lv >= S.b.hq) || (k === "lab" && lv >= TECH_TOP)) return;
    SND.play("build"); qAdd("build"); pay(cost); S.build = { key: k, start: gameNow(), end: gameNow() + buildTime(k) * 1000 };
    toast(`🔨 ${BUILDINGS[k].name} upgrade started`); refreshSheet(); if (S.tab !== "base") render(); save();
  },
  // speed up a running upgrade, research or training: items take minutes off, crystals finish it
  rush(key) {
    const t = timerOf(key); if (!t) return;
    const [pic, name, next] = key === "build" ? [`<img class="bpic" src="art/b-${t.key}.webp" alt="">`, `${BUILDINGS[t.key].name} <span class="lv">Lv ${S.b[t.key] + 1}</span>`, `data-act="bsheet" data-arg="${t.key}"`]
      : key === "rq" ? [`<div class="ico">${TECH[t.key].icon}</div>`, `${TECH[t.key].name} <span class="lv">Lv ${techLv(t.key) + 1}</span>`, `data-act="lab"`] : [`<div class="ico">${TROOPS[t.type || "sword"].icon}</div>`, `${t.n} ${TROOPS[t.type || "sword"].name}`, `data-act="close"`];
    const head = `<div class="row">${pic}<div class="grow"><div class="name">${name}</div>`;
    openSheet(() => timerOf(key) !== t ? `<div class="stitle2">Finished</div>${head}<div class="desc">✅ Ready</div></div></div><button class="b full" style="margin-top:16px" ${next}>Continue</button>`
      : `<div class="stitle2">Speed up</div>${head}${bar(key)}</div></div>
      <div class="spd">${BOOSTS.map(m => `<button data-act="boost" data-arg="${key}:${m}" ${S.boost[m] ? "" : "disabled"}>⏱<b>-${boostName(m)}</b><small>${S.boost[m] ? `Use · ${S.boost[m]} left` : "None left"}</small></button>`).join("")}</div>
      <button class="b full" data-act="finish" data-arg="${key}" data-fin="${key}" data-need='{"crystal":1}'>Finish now · <span class="pr" data-r="crystal" data-v="0">💠<b></b></span></button>
      <p class="note" style="margin:12px 0 0">Earn speed-ups from new camps, the login calendar and the daily chest</p>`);
  },
  boost(arg) {
    const [key, m] = arg.split(":"), t = timerOf(key); if (!t || !S.boost[m]) return;
    S.boost[m]--; t.start -= m * 60000; t.end -= m * 60000; SND.play("build"); tick(); refreshSheet(); save();
  },
  finish(key) {
    const t = timerOf(key); if (!t) return; const c = { crystal: finishCost((t.end - gameNow()) / 1000) };
    if (!canPay(c)) return toast("Not enough Ki crystals");
    pay(c); t.end = gameNow(); SND.play("star"); tick(); save();
  },
  blist() { openSheet(() => `<div class="stitle2">Buildings</div>${Object.keys(BUILDINGS).map(buildingCard).join("")}`); },
  // Quests, on the page that has something to claim
  rewards() { ACT.tab("quests"); const d = document.querySelector("#view .seg .qdot"); if (d) ACT.qtab(d.parentElement.dataset.arg); },
  logintab() { ACT.tab("quests"); ACT.qtab("login"); },
  qtab(k) { qtab = k; render(); $("view").scrollTop = 0; },
  bsheet(k) { openSheet(() => `<div class="stitle2">${k === "lab" ? "Technologies" : "Building"}</div>` + buildingCard(k) + (k === "lab" ? researchHtml() : "")); },
  lab() { ACT.bsheet("lab"); },
  research(k) {
    const c = techCost(k), T = TECH[k];
    if (S.rq || techLv(k) >= techMax() || !canPay(c) || (T.req && techLv(T.req[0]) < T.req[1])) return;
    pay(c); S.rq = { key: k, start: gameNow(), end: gameNow() + techTime(k) * 1000 };
    toast(`🔬 ${T.name} research started`); refreshSheet(); if (S.tab === "base") render(); save();
  },
  star(id) {
    const o = S.heroes[id]; if (o.stars >= 5) return;
    const need = STAR_SHARDS[o.stars - 1], c = starCost(o.stars);
    if (o.shards < need || !canPay(c)) return;
    const was = heroNums(id); SND.play("star"); pay(c); o.shards -= need; o.stars++; refreshSheet(); if (!grew(id, was, true)) toast(`⭐ ${HEROES[id].name} reached ${o.stars} stars`); if (S.tab !== "base") render(); save();
  },
  tower() {
    if (S.stage <= TOWER_UNLOCK) return toast(`The Endless Tower opens after Camp ${TOWER_UNLOCK}`);
    towerCheck();
    openSheet(() => { const f = S.tower.floor + 1, rw = evBoost(towerReward(f), false);
      return `<div class="stitle2">Endless Tower · Floor ${f}${f % 5 ? "" : " · Boss"}</div>
      <div class="desc" style="margin:4px 0 10px">This week: floor ${S.tower.floor} cleared · best: ${S.tower.best} · resets every Monday</div>
      ${enemyRows(towerEnemies(f))}
      <div class="desc" style="margin:10px 0">Reward: ${costTxt(rw)}${f % 5 ? "" : " + gear + ⭐3 hero shards"}</div>
      <button class="b full" data-act="towerfight" ${battleTeam().length && energy() >= towerCost(f) ? "" : "disabled"}>Climb · ⚡${towerCost(f)}</button>`; });
  },
  dungeon() {
    if (S.stage <= 5) return toast("Dungeons open after Camp 5");
    openSheet(() => `<div class="stitle2">Daily dungeons <span class="lv">${dngRuns()}/${DNG_RUNS} runs left</span></div>
      ${DUNGEONS.map((g, d) => [g, d, dngOpen(d)]).sort((a, b) => b[2] - a[2]).map(([g, d, open]) => `<div class="dngc ${open ? "" : "shut"}" style="--bg:url(../art/bg-${g.bg}.jpg)"><div class="dngh"><img src="art/m-${g.k === "ki" ? "crystal" : g.k}.webp" alt=""><div><b>${g.name}</b>
          <small>${open ? "Open today" : `Opens ${g.days.slice(0, 2).map(x => ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][x]).join(" and ")}`}</small></div></div>
        ${open ? `<div class="dngl">${DNG_CAMP.map((c, l) => { const ok = S.stage > c, rw = evBoost(g.rw(l), true);
          return `<button data-act="dngfight" data-arg="${d * 10 + l}" ${ok && dngRuns() > 0 ? "" : "disabled"}><small>Level ${l + 1}</small>${ok ? `<b>${costTxt(rw)}</b>${g.shards ? `<small>⭐ ${g.shards[l]}</small>` : ""}` : `<b>🔒</b><small>Camp ${c}</small>`}</button>`; }).join("")}</div>` : ""}</div>`).join("")}
      <p class="note" style="margin:12px 0 0">All three are open on Sunday. A lost fight does not use a run</p>`);
  },
  dngfight(a) { formSheet("dungeon", +a); },
  exp() {
    if (S.stage <= EXP_UNLOCK) return toast(`The Expedition opens after Camp ${EXP_UNLOCK}`);
    expCheck();
    openSheet(() => {
      const e = S.exp, run = e.run;
      let h = `<div class="stitle2">Expedition</div>
        <div class="desc" style="margin:4px 0 10px">${EXP_FLOORS} battles in a row. Hero HP carries over. Pick a boon after every win. Rewards are paid when the run ends · best: ${e.best}</div>`;
      if (!run) return h + `<div class="desc">Full run reward: ${costTxt(expReward(EXP_FLOORS))} + ⭐5 shards + gear</div>
        <button class="b full" style="margin-top:10px" data-act="expstart" ${e.runs > 0 ? "" : "disabled"}>Start · ${e.runs} run${e.runs === 1 ? "" : "s"} left today</button>`;
      const bo = Object.keys(run.boons);
      h += `<div class="card"><div class="name">Team</div><div class="desc">${battleTeam().map(id => `${HEROES[id].name} ${Math.round((run.hp[id] ?? 1) * 100)}%`).join(" · ")}</div>
        <div class="desc">Boons: ${bo.length ? bo.map(k => BOONS[k].name + (run.boons[k] > 1 ? " x" + run.boons[k] : "")).join(" · ") : "none yet"}</div></div>`;
      if (run.pick) return h + `<div class="desc">Pick a boon:</div>` + run.pick.map(k => `<button class="b teal full" style="margin-top:8px" data-act="exppick" data-arg="${k}"><b>${BOONS[k].name}</b><br><small>${BOONS[k].text}</small></button>`).join("");
      const f = run.f + 1;
      if (run.open) h += `<div class="desc" style="color:#ff8a8a">The last fight was cut off. ${run.cuts ? "Starting again ends the run" : "You can retry it once"}</div>`;
      return h + `<div class="name" style="margin-top:8px">Floor ${f}/${EXP_FLOORS}${f % 5 ? "" : " · Boss"}</div>${enemyRows(expEnemies(f))}
        <button class="b full" style="margin-top:10px" data-act="expfight">Fight</button>
        <button class="b alt full" style="margin-top:8px" data-act="expquit">Leave and take the rewards (${costTxt(expReward(run.f))})</button>`;
    });
  },
  expstart() { expCheck(); if (S.exp.runs <= 0 || S.exp.run) return; S.exp.runs--; S.exp.run = { base: expBase(), f: 0, boons: {}, hp: {}, pick: null }; refreshSheet(); render(); save(); },
  expfight() { const run = S.exp.run; if (run && !run.pick) formSheet("exp", run.f + 1); },
  exppick(k) {
    const run = S.exp.run; if (!run || !run.pick || !run.pick.includes(k)) return;
    if (k === "rest") for (const id in run.hp) run.hp[id] = Math.min(1, run.hp[id] + 0.5);
    else run.boons[k] = (run.boons[k] || 0) + 1;
    run.pick = null; toast(`${BOONS[k].name}: ${BOONS[k].text}`); save();
    if (B && !$("battle").hidden) ACT.bdone(); else refreshSheet();
  },
  expquit() { if (!S.exp.run) return; const h = expEnd(); closeSheet(); setTimeout(() => toast(h.replace(/<[^>]+>/g, " ")), 50); render(); save(); },
  towerfight() { towerCheck(); formSheet("tower", S.tower.floor + 1); },
  arena() { if (S.stage <= ARENA_UNLOCK) return toast(`Arena unlocks after Camp ${ARENA_UNLOCK}`); ONLINE.open(); },
  arenaFight(i) { formSheet("arena", +i); },
  arenaRefresh() { genRivals(); refreshSheet(); save(); },
  hsheet(id) { openSheet(() => heroPage(id)); },
  hinfo(id) { openSheet(() => heroInfo(id), id); },
  train(arg) {
    const [type, ns] = arg.split(":"), n = +ns, T = TROOPS[type], c = troopCost(type, n);
    if (S.train || !canPay(c) || troopTotal() + n > troopCap()) return;
    qAdd("train", n); pay(c); S.train = { type, n, start: gameNow(), end: gameNow() + n * TRAIN_TIME * 1000 / trainSpeed() }; render(); save();
  },
  lvl(id) {
    const c = heroLvCost(id); if (S.heroes[id].lv >= heroCap() || !canPay(c)) return;
    const was = heroNums(id); qAdd("lvl"); pay(c); S.heroes[id].lv++; const up = shareLv(); if (up.length) toast(`⬆️ ${roseTxt(up)}`); refreshSheet(); if (!grew(id, was)) toast(`⬆️ ${HEROES[id].name} reached level ${S.heroes[id].lv}`); if (S.tab !== "base") render(); save();
  },
  team(id) {
    if (id === "miku") return toast("Miku leads the clan and always fights");
    if (S.team.includes(id)) S.team = S.team.filter(x => x !== id);
    else if (S.team.length >= TEAM_MAX) return toast(`Team is full (max ${TEAM_MAX}). Remove a hero first`);
    else S.team.push(id);
    refreshSheet(); if (S.tab !== "base") render(); save();
  },
  stage(n) { stageSheet(+n); },
  night() { if (S.stage <= STAGE_COUNT) return; S.hard = !S.hard; S.region = REGIONS.indexOf(regionOf(Math.min(STAGE_COUNT, S.hard ? S.night + 1 : STAGE_COUNT))); render(); toCamp(); save(); if (S.hard && !S.night) toast("Nightmare: every camp is back and stronger"); },
  region(i) { S.region = +i; render(); $("view").scrollTop = 0; toCamp(); },
  node(id) { nodeSheet(id); },
  close() { closeSheet(); },
  gather(arg) {
    const [hid, nid] = arg.split(":"); const nd = S.nodes.find(n => n.id === +nid);
    if (!nd || !available(hid)) return;
    const sh = hid === "shiden";
    S.gathers[hid] = { nodeId: nd.id, type: nd.type, amount: Math.round(nd.amount * (sh ? 1.5 : 1)), start: gameNow(), end: gameNow() + GATHER_TIME * (sh ? 0.6 : 1) * 1000 };
    qAdd("gather"); toast(`${HEROES[hid].name} went gathering`); closeSheet(); render(); save();
  },
  // a camp beaten with 3 stars pays its replay reward without a fight: same stamina, same drops, no troops lost
  sweep(arg) {
    const [n, k] = arg.split(":").map(Number); if (!campDone(n) || S.stars[n] !== 3 || energy() < enCost(n) * k) return;
    const sum = {}, items = [], had = Object.fromEntries(Object.keys(S.heroes).map(id => [id, S.heroes[id].shards || 0])); S.en.v -= enCost(n) * k;
    for (let i = 0; i < k; i++) { const rw = evBoost(stageReward(n, true), true); for (const r in rw) { S.res[r] += rw[r]; sum[r] = (sum[r] || 0) + rw[r]; } if (Math.random() < 0.5) items.push(dropItem(n, 0)); giveShards(1); qAdd("win"); }
    const sh = Object.keys(had).filter(id => S.heroes[id].shards > had[id]).map(id => `⭐ ${HEROES[id].name} shard x${S.heroes[id].shards - had[id]}`).join(" · ");
    SND.play("coin"); save(); render();
    openSheet(() => `<div class="stitle2">${campName(n)} cleared x${k}</div>${rwChips(sum)}${items.map(it => itemRow(it)).join("")}<div class="desc" style="margin:12px 0">${sh}</div><button class="b full" data-act="stage" data-arg="${n}">Continue</button>`);
  },
  attack(n) { formSheet("stage", +n); },
  enbuy() {
    dailyCheck(); if ((S.daily.enbuy || 0) >= EN_BUY.perDay || S.res.crystal < EN_BUY.cost) return;
    S.res.crystal -= EN_BUY.cost; S.daily.enbuy = (S.daily.enbuy || 0) + 1; addEnergy(EN_BUY.gain); SND.play("coin"); toast(`⚡ +${EN_BUY.gain} stamina`); refreshSheet(); render(); save();
  },
  starchest(arg) {
    const [r, i] = arg.split("-").map(Number), c = STAR_CHEST[i], key = r + "-" + i;
    if (!c || S.starChest[key] || regionStars(r) < c.need) return;
    S.starChest[key] = true; for (const k in c.rw) S.res[k] += c.rw[k]; SND.play("coin");
    toast(`${costTxt(c.rw)} · ${giveShards(c.shards)}`); render(); save();
  },
  fight(arg) {
    const [kind, a] = arg.split(":"), n = +a; closeSheet();
    if (kind === "arena") return startArena(n);
    if (kind === "tower") return startTower();
    if (kind === "dungeon") return startDungeon(n);
    if (kind === "exp") return startExpedition();
    if (kind === "boss") return S.story.colossus ? startWorldBoss() : playStory("colossus", startWorldBoss);
    const pre = n === S.stage ? (STORY_PRE[n] || []).filter(k => !S.story[k]) : [];
    if (pre.length) playScenes(pre, () => startBattle(n)); else startBattle(n);
  },
  fcell(i) {
    i = +i; const cells = teamCells(battleTeam()), at = Object.keys(cells).find(id => cells[id] === i);
    if (!fsel) { fsel = at || null; return refreshSheet(); }
    if (at && at !== fsel) cells[at] = cells[fsel];
    cells[fsel] = i; Object.assign(S.form.cell, cells); fsel = null; refreshSheet(); save();
  },
  tlv(ty) { const c = tlvCost(ty); if (S.tlv[ty] >= S.b.barracks || !canPay(c)) return; pay(c); S.tlv[ty]++; toast(`${TROOPS[ty].name} reached level ${S.tlv[ty]}`); render(); save(); },
  heal() { const n = healable(); if (!n || !canPay(healCost(n))) return;
    let left = n; for (const ty in TROOPS) { const h = Math.min(S.wounded[ty], left); S.wounded[ty] -= h; S.troops[ty] += h; left -= h; }
    pay(healCost(n)); toast(`${n} wounded troops are back in the ranks`); render(); save(); },
  slot(arg) {
    const [hid, sl] = arg.split(":");
    openSheet(() => {
      const cur = itemById(S.heroes[hid].eq[sl]);
      const list = S.inv.filter(i => i.slot === sl && i.id !== (cur && cur.id)).sort((a, b) => itemPower(b) - itemPower(a));
      let h = `<div class="stitle2">${HEROES[hid].name} · ${SLOTS[sl].icon} ${SLOTS[sl].name}</div>`;
      h += cur ? `<h2 style="margin-top:12px">Equipped</h2>` + itemRow(cur, `<button class="b alt" data-act="unequip" data-arg="${hid}:${sl}">Remove</button>`) : `<p class="note" style="margin-top:8px">This slot is empty.</p>`;
      h += `<h2 style="margin-top:12px">Other items</h2>`;
      h += list.length ? list.map(it => { const o = ownerOf(it.id); return itemRow(it, `<button class="b ${o ? "alt" : "teal"}" data-act="equip" data-arg="${hid}:${sl}:${it.id}">${!o ? "Equip" : cur ? "Swap" : "Take"}</button>`, !o && (!cur || itemPower(it) > itemPower(cur))); }).join("")
                       : `<p class="note">No items of this type. Win battles to get gear drops.</p>`;
      return h;
    }, hid);
  },
  equip(arg) {
    const [hid, sl, iid] = arg.split(":"), id = +iid, prev = ownerOf(id);
    // worn by another hero: the two trade places, nobody is left bare without being told
    if (prev) { const mine = S.heroes[hid].eq[sl]; if (mine) S.heroes[prev].eq[sl] = mine; else delete S.heroes[prev].eq[sl]; }
    S.heroes[hid].eq[sl] = id; toast(`${HEROES[hid].name}: ${itemById(id).name} equipped`);
    render(); ACT.hsheet(hid); save();
  },
  autogear(id) { wearGear(id, bestGear(id)); toast(`${HEROES[id].name} wears the best gear`); refreshSheet(); if (S.tab !== "base") render(); save(); },
  // the row under the formation: a hero from the bench takes a free place, or the place of the picked one
  bench(id) {
    if (fsel && fsel !== "miku") { const c = teamCells(battleTeam())[fsel]; S.team = S.team.map(x => x === fsel ? id : x); delete S.form.cell[fsel]; S.form.cell[id] = c; }
    else if (S.team.length < TEAM_MAX) S.team.push(id);
    else return toast(fsel === "miku" ? "Miku leads the clan and always fights" : "Tap a hero in the formation first, then the one to swap in");
    fsel = null; refreshSheet(); if (S.tab !== "base") render(); save();
  },
  unequip(arg) { const [hid, sl] = arg.split(":"); delete S.heroes[hid].eq[sl]; refreshSheet(); render(); save(); },
  bag(tab) {
    if (tab) { bagTab = tab; bagSel = 0; }
    openSheet(() => {
      const sets = Object.keys(SETS), list = S.inv.filter(i => bagTab === "all" || i.slot === bagTab).sort((a, b) => (bagSort === "rarity" ? b.rarity - a.rarity : bagSort === "set" ? sets.indexOf(a.set) - sets.indexOf(b.set) : 0) || itemPower(b) - itemPower(a)), it = itemById(bagSel), o = it && ownerOf(it.id);
      const junk = S.inv.filter(i => !i.rarity && !ownerOf(i.id)), v = it && salvageValue(it), fit = it && itemFor(it);
      return `<div class="stitle2">Bag <span class="lv">${S.inv.length} items</span></div>
        <div class="seg">${[["all", "All"], ...Object.keys(SLOTS).map(k => [k, SLOTS[k].name])].map(([k, t]) => `<button class="${bagTab === k ? "on" : ""}" data-act="bag" data-arg="${k}">${t}</button>`).join("")}</div>
        ${list.length > 1 ? `<div class="bsort"><span>Sort by</span>${[["rarity", "Rarity"], ["power", "Power"], ["set", "Set"]].map(([k, t]) => `<button aria-pressed="${bagSort === k}" data-act="bagsort" data-arg="${k}">${t}</button>`).join("")}</div>` : ""}
        <div class="bgrid">${list.map(i => { const w = ownerOf(i.id); return `<button class="${i.id === bagSel ? "on" : ""}" style="--rc:${RARITY[i.rarity].color}" data-act="bagsel" data-arg="${i.id}" aria-label="${i.name}, ${SETS[i.set].name}${itemFor(i) ? ", better than worn" : ""}">${SLOTS[i.slot].icon}<small>Lv ${i.lvl}</small>${setMark(i.set)}${w ? `<img src="${ART.portrait(w)}" alt="">` : itemFor(i) ? `<i class="iup"></i>` : ""}</button>`; }).join("") || `<p class="note">Nothing here yet. Win battles to get gear</p>`}</div>
        <div class="bfoot">${it ? `<div class="bdet" style="--rc:${RARITY[it.rarity].color}"><div class="grow"><b>${it.name}</b><small>${RARITY[it.rarity].name} · Lv ${it.lvl}</small>${setTag(it.set)}<div>${itemStats(it)}</div><div class="subs">${subTxt(it)}</div><p class="note">2 pieces: ${SETS[it.set].t2}<br>3 pieces: ${SETS[it.set].t3}</p></div>
          ${o ? `<small>Worn by ${HEROES[o].name}</small>` : `<div class="bact">${fit ? `<button class="b teal" data-act="bagwear" data-arg="${fit}:${it.id}">Equip<br><small>${HEROES[fit].name}</small></button>` : ""}<button class="b alt" data-act="salvage" data-arg="${it.id}">Salvage<br><small>${costTxt(v)}</small></button></div>`}</div>`
        : junk.length ? `<button class="b alt upb" data-act="salvall"><span>Salvage all Common (${junk.length})</span><span>${costTxt({ scrap: junk.reduce((s, i) => s + salvageValue(i).scrap, 0) })}</span></button>` : `<p class="note" style="margin:0">Tap an item to see it or salvage it</p>`}</div>`;
    });
  },
  bagsort(k) { bagSort = k; refreshSheet(); },
  bagwear(arg) { const [hid, iid] = arg.split(":"), it = itemById(+iid); if (!it || ownerOf(it.id)) return; S.heroes[hid].eq[it.slot] = it.id; toast(`${HEROES[hid].name}: ${it.name} equipped`); refreshSheet(); render(); save(); },
  bagsel(id) { bagSel = bagSel === +id ? 0 : +id; const y = $("sheetBox").scrollTop; refreshSheet(); $("sheetBox").scrollTop = y; },
  salvall() {
    const junk = S.inv.filter(i => !i.rarity && !ownerOf(i.id)), sum = junk.reduce((s, i) => s + salvageValue(i).scrap, 0); if (!junk.length) return;
    S.res.scrap += sum; S.inv = S.inv.filter(i => !junk.includes(i)); toast(`${junk.length} items salvaged: ${costTxt({ scrap: sum })}`); refreshSheet(); render(); save();
  },
  salvage(id) {
    const it = itemById(+id); if (!it || ownerOf(it.id)) return;
    const v = salvageValue(it); for (const r in v) S.res[r] += v[r];
    bagSel = 0; S.inv = S.inv.filter(i => i !== it); toast(`${it.name} salvaged: ${costTxt(v)}`); refreshSheet(); render(); save();
  },
  claim(k) {
    const q = QUESTS.find(x => x.k === k); dailyCheck();
    if (!q || S.daily.claimed[k] || (S.daily.prog[k] || 0) < q.n) return;
    S.daily.claimed[k] = true; for (const r in q.rw) S.res[r] += q.rw[r]; claimed(`Reward claimed: ${costTxt(q.rw)}`);
  },
  chest() {
    dailyCheck(); if (S.daily.chest || !QUESTS.every(q => S.daily.claimed[q.k])) return;
    S.daily.chest = true; giveBoost({ 5: 2, 30: 1 }); S.res.crystal += 30; addEnergy(30);
    const it = dropItem(Math.max(1, S.stage - 1), 0.1, 1), sh = giveShards(3);
    openSheet(() => `<div class="name" style="font-size:18px;text-align:center">🎁 Daily Chest</div><p class="note" style="text-align:center;margin-top:6px">💠30 Ki crystals, ⚡30 stamina, ⏱3 speed-ups and:</p>${itemRow(it)}<div class="desc" style="text-align:center">${sh}</div>`);
    render(); save();
  },
  storylist() {
    const seen = SCENES.filter(([k]) => S.story[k]).length;
    openSheet(() => `<div class="stitle2">Story <span class="lv">${seen}/${SCENES.length} scenes</span></div><div class="scn">${SCENES.map(sc => { const [k, bg, , who] = sc, ok = S.story[k];
      return `<button style="--bg:url(../art/bg-${bg}.jpg)" ${ok ? `data-act="replay" data-arg="${k}"` : "disabled"}>${ok ? `<img src="art/${who}${HEROES[who] ? "-big" : ""}.webp" alt="" loading="lazy">` : ""}<small>${sceneAt(sc)}</small><b>${ok ? STORY[k].title : "Not seen yet"}</b></button>`; }).join("")}</div>`);
  },
  replay(k) { closeSheet(); playStory(k); },
  login() {
    if (!loginReady()) return; const r = LOGIN[S.login.day % 28];
    S.login.last = dayKey(); S.login.day++; addEnergy(20); if (!many) toast("⚡ +20 stamina");
    const got = [giveBoost(loginBoost((S.login.day - 1) % 28))];
    for (const k in r) if (RES[k]) { S.res[k] += r[k]; got.push(costTxt({ [k]: r[k] })); }
    if (r.shards) got.push(giveShards(r.shards));
    if (r.item) got.push(`🎁 ${dropItem(Math.max(1, S.stage - 1), 0.1, 1).name}`);
    claimed(got.join(" · "));
  },
  wboss() { formSheet("boss", 0); },
  wbclaim(i) {
    const t = WB_TIERS[+i]; if (!t || S.wboss.claimed[i] || (S.wboss.prog || 0) < t.prog) return;
    S.wboss.claimed[i] = true; for (const k in t.rw) S.res[k] += t.rw[k];
    claimed(`Reward: ${costTxt(t.rw)}${t.shards ? " · " + giveShards(t.shards) : ""}`);
  },
  achclaim(k) {
    const a = ACH.find(x => x.k === k); if (!a || S.ach[k] || a.v() < a.n) return;
    S.ach[k] = true; S.res.crystal += a.rw; claimed(`🏆 ${a.text}: 💠${fmt(a.rw)}`);
  },
  claimall() {
    const res = { ...S.res }, inv = S.inv.length, n = { ...S.boost }, shards = () => Object.values(S.heroes).reduce((s, h) => s + (h.shards || 0), 0), sh = shards(), day = loginReady();
    many = true; try { ACT.login(); QUESTS.forEach(q => ACT.claim(q.k)); WB_TIERS.forEach((_, i) => ACT.wbclaim(i)); ACH.forEach(a => ACT.achclaim(a.k)); } finally { many = false; }
    const rw = Object.fromEntries(Object.keys(RES).map(r => [r, Math.round(S.res[r] - res[r])]).filter(x => x[1] > 0)), up = Object.keys(S.boost).map(k => [k, S.boost[k] - (n[k] || 0)]).filter(x => x[1] > 0);
    const more = [shards() > sh && `<span>⭐ <b>+${shards() - sh}</b></span>`, day && `<span>⚡ <b>+20</b></span>`, ...up.map(([k, v]) => `<span>⏱ <b>${v} x ${boostName(k)}</b></span>`)].filter(Boolean).join("");
    SND.play("coin"); render(); save();
    const html = `<div class="stitle2">Rewards claimed</div>${rwChips(rw)}${more ? `<div class="rrw">${more}</div>` : ""}${S.inv.slice(inv).map(i => itemRow(i)).join("")}<button class="b full" style="margin-top:12px" data-act="close">Continue</button>`; openSheet(() => html);
  },
  arts() { openSheet(() => artsHtml()); },
  artsheet(id) { openSheet(() => artsHtml(id), S.heroes[id] ? id : null); },
  artwear(arg) { const [id, k] = arg.split(":"); if (!S.art.lv[k] || !artFits(k, id)) return; wearArt(id, k); SND.play("coin"); refreshSheet(); render(); save(); },
  artoff(id) { delete S.art.on[id]; refreshSheet(); render(); save(); },
  shrine() { openSheet(() => summonHtml()); },
  summon(arg) {
    const n = arg === "10" ? 10 : 1, cost = arg === "free" ? 0 : n === 10 ? SUMMON10_COST : SUMMON_COST;
    if (arg === "free") { if (!freeSummon()) return; S.summon.free = dayKey(); }
    else if (S.res.crystal < cost) return;
    S.res.crystal -= cost;
    const res = Array.from({ length: n }, summonOnce); if (S.tab === "heroes") render(); save();
    const show = () => { openSheet(() => summonHtml(res)); res.forEach((x, i) => setTimeout(() => { if (document.querySelector(".sm.open")) SND.play(RITUAL.gradeOf(x) > 1 ? "star" : "click"); }, cardAt(i) * 1000 + 180)); };
    if (!RITUAL.play(res, show)) { SND.play("summon"); show(); }
  },
  // seven taps on the title ask for the test code
  lang(k) { if (LANG.on !== (k === "tr")) LANG.set(k); },
  ttap() { if (++taps < 7 || inTest()) return; taps = 0; const w = prompt(LANG.say("Code")); if (w === null) return; if (!codeOk(w)) return toast("Wrong code"); testMode(true); toast("Test mode: everything is maxed. Your real save is safe"); },
  testoff() { testMode(false); toast("Welcome back to your real save"); },
  settings() {
    taps = 0; SND.loadVoices(["miku"]);   // the Voices slider lets Miku answer
    openSheet(() => `<div class="stitle2" data-act="ttap">Settings</div>${inTest() ? `<div class="card"><div class="name">Test mode</div><div class="desc">Everything is maxed. Your real save is kept safe on this device</div><button class="b teal upb" data-act="testoff"><span>Return to my real save</span></button></div>` : ""}<div class="seg" role="group" aria-label="Language">${[["en", "English"], ["tr", "Türkçe"]].map(([k, t]) => `<button class="${LANG.on === (k === "tr") ? "on" : ""}" data-act="lang" data-arg="${k}">${t}</button>`).join("")}</div><div class="card sett">${[["sfx", "Sound effects"], ["music", "Music"], ["vox", "Voices"], ["scenes", "Ultimate scenes"], ...(TUTOR.open ? [["tutor", "Tutorial"]] : [])].map(([k, t]) => `<button role="switch" aria-checked="${!!(S.opts[k] ?? k === "vox")}" data-act="opt" data-arg="${k}"><span>${t}${!/^(sfx|music|vox)$/.test(k) ? "" : ` <small>${S.opts[k + "Vol"] ?? 80}%</small>`}</span><i></i></button>${!/^(sfx|music|vox)$/.test(k) ? "" : `<input class="vol" type="range" min="0" max="100" step="5" value="${S.opts[k + "Vol"] ?? 80}" style="--v:${S.opts[k + "Vol"] ?? 80}%" data-vol="${k}" aria-label="${t} volume">`}`).join("")}${window.desktop ? `<button role="switch" aria-checked="${desktop.isFull()}" data-act="dfull"><span>Full screen (F11)</span><i></i></button>` : ""}</div>
      ${inTest() ? "" : `<button class="b alt upb" data-act="savecode"><span>${S.codeKept || window.desktop ? "Move to another device" : "Back up my clan"}</span></button>`}
      ${window.desktop ? `<button class="b alt upb" data-act="dquit"><span>Quit game</span></button>` : ""}
      <button class="rst" data-act="resetask">Delete all progress</button>${inTest() ? "" : `<button class="rst" style="margin-top:4px" data-act="delask">Delete account</button>`}`);
  },
  delask() {
    openSheet(() => `<div class="stitle2">Delete your account?</div><p class="note">Your player name, progress, artifacts, Arena rating and fights are removed from the server and from this device. This cannot be undone</p><p class="nerr" id="derr" role="alert"></p>
      <div class="hact"><button class="b alt" data-act="settings">Keep my account</button><button class="b" data-act="delacc">Delete for good</button></div>`);
  },
  async delacc() { const b = document.querySelector('[data-act="delacc"]'); b.disabled = true; const e = await ONLINE.remove(); if (e) { $("derr").textContent = e; b.disabled = false; } },
  resetask() {
    openSheet(() => `<div class="stitle2">Delete all progress?</div><p class="note">Your heroes, buildings and gear are gone for good. This cannot be undone</p>
      <div class="hact"><button class="b alt" data-act="settings">Keep playing</button><button class="b" data-act="reset">Delete</button></div>`);
  },
  savecode() {
    const code = ONLINE.code;
    openSheet(() => `<div class="stitle2">Move to another device</div><p class="note">Your progress is saved online. This code opens your clan on another phone or PC. Anyone who has it can play as you, so do not share it</p>
      <textarea id="svout" class="svc" readonly aria-label="Your account code">${code}</textarea><button class="b teal full" data-act="codecopy">Copy code</button><button class="rst" data-act="newask">Somebody else has my code</button>
      <h2 style="margin-top:20px">Use a code</h2><textarea id="svin" class="svc" placeholder="Paste an account code or an old save code" aria-label="Code to use"></textarea>
      <p class="note">Loading replaces the progress on this device</p><button class="b full" data-act="codeload">Load and replace</button>`);
  },
  codecopy() {
    const t = $("svout"), ok = () => { S.codeKept = true; save(); toast("Code copied. Keep it somewhere safe"); }, old = () => { t.select(); document.execCommand("copy") ? ok() : toast("Hold the code and copy it"); };
    if (navigator.clipboard) navigator.clipboard.writeText(t.value).then(ok, old); else old();
  },
  newask() {
    openSheet(() => `<div class="stitle2">Change your code?</div><p class="note">The old code stops working and every other device is signed out. Keep the new code somewhere safe</p><p class="nerr" id="derr" role="alert"></p>
      <div class="hact"><button class="b alt" data-act="savecode">Keep my code</button><button class="b" data-act="newcode">Make a new code</button></div>`);
  },
  async newcode() { const b = document.querySelector('[data-act="newcode"]'); b.disabled = true; const e = await ONLINE.newCode(); if (e) { if ($("derr")) $("derr").textContent = e; b.disabled = false; return; } S.codeKept = false; save(); ACT.savecode(); toast("Your code is new. The old one no longer works"); },
  codeshare() { navigator.share({ title: LANG.say("Last Clan account code"), text: ONLINE.code }).then(() => { S.codeKept = true; save(); toast("Keep it somewhere safe"); }, () => {}); },
  // browsers may clear a site that is not opened for a while, and the code is the only way back in
  keepsafe() {
    S.codeAsk = dayKey(); save(); const home = /iPhone|iPad/.test(navigator.userAgent) && !navigator.standalone;
    openSheet(() => `<div class="stitle2">Keep your clan safe</div><p class="note">Your browser can forget your clan if you clear it${home ? ", or if you do not play for a week" : ""}. With this code you can always come back. Do not share it with anyone</p>
      <textarea id="svout" class="svc" readonly aria-label="Your account code">${ONLINE.code}</textarea>${home ? `<p class="note">You can also add the game to your Home Screen: Share, then Add to Home Screen. Bring this code, the new icon asks for it once</p>` : ""}
      <button class="b full" data-act="codecopy">Copy code</button>${navigator.share ? `<button class="b alt full" style="margin-top:8px" data-act="codeshare">Send it to myself</button>` : ""}<button class="rst" data-act="close">Later</button>`);
  },
  async codeload() {
    const v = $("svin").value, raw = readCode(v); if (!raw) { const e = await ONLINE.useCode(v); return toast(e || `Welcome back, ${ONLINE.name}`); }
    store.setItem(SAVE_KEY, raw); load(); V.walkers = []; SND.applyOpts(); S.tab = "base"; closeSheet(); render(); save(); toast("Save loaded");
  },
  // only in the desktop program (masaustu/app)
  dfull() { desktop.toggleFull(); setTimeout(refreshSheet, 400); },
  dquit() { save(); desktop.quit(); },
  opt(k) { S.opts[k] = !(S.opts[k] ?? k === "vox"); SND.init(); SND.applyOpts(); refreshSheet(); save(); },
  reset() { if (store) { store.removeItem(SAVE_KEY); store.removeItem(BAK_KEY); } S = newState(); fillNodes(); closeSheet(); render(); intro(); },
  bdone() { SND.music("base"); const post = B && B.post, raid = B && B.raid, arena = B && (B.mode === "arena" || B.mode === "pvp"), exp = B && B.mode === "exp" && S.exp.run; $("battle").hidden = true; B = null; render(); if (post) playScenes(post); else if (raid) ACT.clan(); else if (arena) ACT.arena(); else if (exp) ACT.exp(); else ONLINE.remind(); },
};
// volume sliders: heard while dragging, saved on release; moving one also turns its sound on
document.addEventListener("input", e => {
  const k = e.target.dataset.vol; if (!k) return; const v = +e.target.value, b = e.target.previousElementSibling;
  S.opts[k + "Vol"] = v; S.opts[k] = true; SND.init(); SND.applyOpts();
  e.target.style.setProperty("--v", v + "%"); b.setAttribute("aria-checked", "true"); b.querySelector("small").textContent = v + "%";
});
document.addEventListener("change", e => { if (!e.target.dataset.vol) return; const k = e.target.dataset.vol; if (k === "sfx") SND.play("coin"); if (k === "vox") SND.voice("miku", "atk"); save(); });
document.addEventListener("click", e => { const b = e.target.closest("[data-act]"); if (!b || b.disabled) return; SND.play("click"); ACT[b.dataset.act](b.dataset.arg); });

