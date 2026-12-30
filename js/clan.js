// =====================================================================
//  CLAN — clans of real players and the boss they share (Orochi). The server keeps the clan, plays the boss and counts
//  the damage (sunucu/src/index.js: clans, raid, hit); this file only shows it, starts the fight and pays the rewards.
// =====================================================================
const CLAN = (() => {
  const { post, esc, who, flag, push, panel, unpanel, play, down } = ONLINE.net; let d = null, busy = false;
  const ERR = { camp: `Clear Camp ${RAID.camp} first`, name: "Use 3 to 14 letters, digits or spaces", taken: "This name is taken", rude: "This name cannot be used. Pick another one", nobody: "No clan has this name", full: "This clan is full", in: "You are already in a clan" };
  // ---- rewards. S.raid = what was collected: the week, levels and goals ----
  const goals = (x, from) => RAID.tiers.map((t, i) => i).filter(i => i >= from && x.par && x.dmg >= RAID.tiers[i].k * x.par);
  function due(x, got) {
    const n = Math.max(0, x.lv - got.lv), g = goals(x, got.t), out = { crystal: n * RAID.lvRw.crystal, shards: 0 };
    for (const i of g) { out.crystal += RAID.tiers[i].rw.crystal; out.shards += RAID.tiers[i].shards || 0; } return out;
  }
  function pay(x, got) { const r = due(x, got); got.lv = Math.max(got.lv, x.lv); got.t += goals(x, got.t).length; S.res.crystal += r.crystal; if (r.shards) giveShards(r.shards); return r; }
  const rwTxt = r => `💠${r.crystal}${r.shards ? ` ⭐${r.shards}` : ""}`;
  // a new week: what was not collected from the last one is paid at once
  function turn(me) {
    const got = S.raid; if (got && got.week >= me.week) return;
    if (me.prev && (!got || got.week <= me.prev.week)) { const r = pay(me.prev, got && got.week === me.prev.week ? got : { lv: 0, t: 0 }); if (r.crystal) toast(`Last week's clan rewards: ${rwTxt(r)}`); }
    S.raid = { week: me.week, lv: 0, t: 0 }; save(); render();
  }
  function take(r) { d = r; if (r.me) turn(r.me); if (sheetFn === html) refreshSheet(); }
  async function load(body = {}) {
    if (busy) return ""; busy = true; await push(); const r = await post("/clan", body); busy = false;
    if (r.status === 0) { down(); return "No connection. Try again"; } if (r.status !== 200) return r.status === 429 ? "Too many tries. Wait a little" : ERR[r.error] || "The clan did not answer. Try again"; take(r); return "";
  }
  const run = async body => { const e = await load(body); if (e) toast(e); };

  const left = ms => { const h = Math.max(1, Math.ceil((ms - gameNow()) / 36e5)); return h > 48 ? `${Math.floor(h / 24)} days` : `${h} h`; };
  function html() {
    const head = `<div class="stitle2">Clan</div>`; if (!d) return head + `<p class="note">Loading…</p>`;
    const me = d.me, got = S.raid || { lv: 0, t: 0 }, r = due(me, got), pick = r.crystal ? `<button class="b teal full clget" data-act="clget">Collect ${rwTxt(r)}</button>` : "";
    if (!d.clan) return head + `<div class="wbh oro"><img src="art/orochi.webp" alt=""><div><small>Clan boss</small><b>Orochi</b><span>Eight heads, one shared HP bar</span></div></div>
      <p class="note">Join a clan and beat Orochi together. Everybody fights with their own team, and every hit stays on the boss</p>${pick}
      <form id="clform"><input id="clname" class="ninp" maxlength="14" autocomplete="off" spellcheck="false" aria-label="Clan name" placeholder="Clan name"><p class="nerr" id="clerr" role="alert"></p><div class="cltwo"><button class="b" type="submit" value="join">Join</button><button class="b alt" type="submit" value="create">Found a new clan</button></div></form>
      <h2>Open clans</h2>${d.list.length ? d.list.map((c, i) => `<div class="card rival"><div class="grow"><div class="name">${who(c.name, "clan")}${flag(c.name, "clan")}</div><div class="desc">${c.n}/${RAID.seats} members · Boss Lv ${c.lv + 1}</div></div><button class="b" data-act="cljoin" data-arg="${i}">Join</button></div>`).join("") : `<p class="note">No clan yet. Found the first one and invite your friends</p>`}`;
    const c = d.clan, lead = c.members.some(m => m.you && m.leader), pc = Math.max(1, Math.ceil(c.hp / c.max * 100));
    const line = (text, rw, p, n, ok) => `<div class="qrow ${ok ? "got" : ""}"><div class="grow"><div class="name">${text}</div>${ok ? "" : `<div class="qbar"><div class="bar"><div class="fill" style="width:${Math.min(100, p / n * 100)}%"></div></div><small>${Math.floor(Math.min(1, p / n) * 100)}%</small></div>`}<div class="desc"><span>${rw}</span></div></div>${ok ? "✅" : ""}</div>`;
    return head + `<div class="wbh oro"><img src="art/orochi.webp" alt=""><div><small>${who(c.name, "clan")}</small><b>Orochi</b><span>Lv ${c.lv + 1}</span></div>${flag(c.name, "clan")}</div>
      <div class="clhp"><div class="bar hp"><div class="fill" style="width:${pc}%"></div></div><span><b>${fmt(c.hp)}</b> / ${fmt(c.max)} HP</span><span>New week in ${left(c.ends)}</span></div>
      ${me.wait ? `<p class="note">You already fought for another clan this week. You can fight for this one from Monday</p>` : `<button class="b full" data-act="clfight" ${me.left && battleTeam().length ? "" : "disabled"}>Fight · ${me.left}/${RAID.tries} left today</button><p class="note">The HP is shared by the whole clan. Beat the level yourself and you get the try back. No troops are lost</p>`}
      ${pick}<h2>Rewards this week</h2><div class="card"><div class="qrow"><div class="grow"><div class="name">Levels beaten by the clan: ${me.hits ? me.lv : c.lv}</div><div class="desc"><span>💠${RAID.lvRw.crystal} for each level${me.hits ? "" : ", once you have fought"}</span></div></div></div>
        ${RAID.tiers.map((t, i) => me.par ? line(`Deal ${fmt(t.k * me.par)} damage`, rwTxt({ crystal: t.rw.crystal, shards: t.shards }), me.dmg, t.k * me.par, me.dmg >= t.k * me.par) : "").join("") || `<p class="note">Your own goals appear after your first fight</p>`}</div>
      <div class="arow2"><h2>Members</h2><span class="desc">${c.members.length}/${RAID.seats}</span></div><ol class="ptop clmem">${c.members.map((m, i) => `<li class="${m.you ? "you" : ""}"><i>${i + 1}</i><span>${m.you ? esc(m.name) : who(m.name)}<small>${m.leader ? "Leader · " : ""}${m.hits ? `${m.hits} fight${m.hits > 1 ? "s" : ""}` : m.away > 1 ? `away for ${m.away} days` : "no fights yet"}</small></span><b>${fmt(m.dmg)}</b>${m.you ? "" : flag(m.name)}${lead && !m.you ? `<button class="x2" data-act="clkick" data-arg="${i}" aria-label="Remove from the clan">✕</button>` : ""}</li>`).join("")}</ol>
      <button class="rst" data-act="clleave">Leave the clan</button>`;
  }
  // asks before something that cannot be taken back
  function sure(title, text, yes, body) { panel(`<h2>${title}</h2><p class="note">${text}</p><button class="b full" id="clyes">${yes}</button><button class="rst" id="clno">Go back</button>`); $("clno").onclick = unpanel; $("clyes").onclick = () => { unpanel(); run(body); }; }
  document.addEventListener("submit", async e => { if (e.target.id !== "clform") return; e.preventDefault(); const t = await load({ do: e.submitter?.value || "join", name: $("clname").value }); if (t && $("clerr")) $("clerr").textContent = pcWords(t); });
  async function fight() {
    if (busy) return; busy = true; await push(); const r = await post("/raid"); busy = false;
    if (r.status === 200) { closeSheet(); panel(`<h2>Orochi wakes</h2><i class="nspin"></i>`); return play(r); }
    if (r.status === 0) return down(); toast(r.error === "left" ? "No tries left today" : r.status === 429 ? "Too many tries. Wait a little" : r.error === "wait" ? "You can fight for this clan from Monday" : "The boss did not answer. Try again"); load();
  }
  // the text of the result screen
  function result() {
    const e = B.net.end, r = e.raid; if (e.win === "you") qAdd("win");
    if (!r) return `<h2 class="rt">${e.win === "none" ? "Connection lost" : "Fight over"}</h2><div class="desc">${e.win === "none" ? "Auto finishes the fight, the damage still counts" : "The damage did not count, you are no longer in this clan"}</div>`;
    return `<h2 class="rt">${e.win === "you" ? `Orochi Lv ${B.raid.lv} beaten` : "Orochi still stands"}</h2><div>Damage dealt: <b>${fmt(r.dmg)}</b></div>
      ${r.beat ? `<div class="desc" style="margin-top:6px">${e.win === "you" ? "You finished it: the try comes back. " : ""}Lv ${r.lv + 1} is waiting</div>` : `<div class="clhp" style="margin-top:12px"><div class="bar hp"><div class="fill" style="width:${Math.max(1, r.hp / r.max * 100)}%"></div></div><span><b>${fmt(r.hp)}</b> / ${fmt(r.max)} HP left</span></div>`}
      <div class="desc" style="margin-top:6px">${r.left}/${RAID.tries} tries left today</div>`;
  }
  Object.assign(ACT, {
    clan() { if (S.stage <= RAID.camp) return toast(`Clans open after Camp ${RAID.camp}`); openSheet(html); run(); },
    cljoin(i) { run({ do: "join", name: d.list[i].name }); }, clfight: fight, clleave() { sure("Leave the clan?", "Your rewards of this week stay. You can fight for another clan from Monday", "Leave", { do: "leave" }); },
    clkick(i) { sure("Remove this member?", who(d.clan.members[i].name), "Remove", { do: "kick", name: d.clan.members[i].name }); },
    clget() { const r = pay(d.me, S.raid); SND.play("coin"); toast(`Collected ${rwTxt(r)}`); save(); render(); refreshSheet(); },
  });
  return { result, get data() { return d; } };
})();
