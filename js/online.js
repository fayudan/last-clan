// =====================================================================
//  ONLINE — hesap, sunucudaki kayıt, bağlantı kontrolü, rakip bulma ve canlı 1v1 maç.
//  Hakem sunucudur (sunucu/): telefon yalnızca hamleyi yollar ve gelen sonucu oynatır.
// =====================================================================
const ONLINE = (() => {
  const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  const SERVER = LOCAL ? "http://localhost:8787" : "https://last-clan-server.vibeq2026.workers.dev";
  const ACC_KEY = "lastClan.account", CODE = /^[0-9a-f]{48}\.[0-9a-f]{48}$/, WIN_CRYSTAL = 15, WIN_PAID = 5;
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), net = $("net"), wait = ms => new Promise(r => setTimeout(r, ms));
  let acc = null, state = "connecting", sent = "", pushing = false, lost = false, top = null, tab = "live", sel = null, line = null;
  try { const a = JSON.parse(store.getItem(ACC_KEY)); if (a && CODE.test(`${a.id}.${a.token}`)) acc = a; } catch {}
  const keep = () => store && store.setItem(ACC_KEY, JSON.stringify(acc)), auth = (a = acc) => `${a.id}.${a.token}`;
  // status 0 = the server could not be reached
  async function post(path, body, a = acc, opts = {}) {
    const c = new AbortController(), t = setTimeout(() => c.abort(), 12000);
    try { const r = await fetch(SERVER + path, { method: "POST", signal: c.signal, headers: { "content-type": "application/json", ...(a ? { Authorization: auth(a) } : {}) }, body: JSON.stringify(body || {}), ...opts }); return { status: r.status, ...(await r.json().catch(() => ({}))) }; }
    catch { return { status: 0 }; } finally { clearTimeout(t); }
  }

  // ---- the full-screen panel: name, connection, waiting for a rival ----
  const panel = html => { setHTML(net, `<div class="ncard">${html}</div>`); net.hidden = false; };
  const unpanel = () => { net.hidden = true; net.innerHTML = ""; };
  const setState = s => { state = s; const t = document.querySelector(".stap"); if (!t) return;
    const wait = s === "ready" && got < pics.length; t.textContent = pcWords(s === "connecting" ? "Connecting…" : s === "down" ? "No connection. Tap to try again" : wait ? `Loading ${Math.floor(got / pics.length * 100)}%` : "Tap to start");
    const b = document.querySelector(".sload"); b.hidden = !wait; b.firstChild.style.transform = `scaleX(${got / pics.length})`; };
  // the splash waits for the battle pictures, or a first fight would start without poses and effects
  const pics = [...ART.pics, ...VFX.pics, VBG]; let got = 0, quiet = 0, allIn; const loaded = new Promise(r => { allIn = r; });
  const count = () => { quiet = 0; if (got < pics.length && ++got === pics.length) allIn(); setState(state); };
  for (const p of pics) if (p.complete) count(); else { p.addEventListener("load", count); p.addEventListener("error", count); }
  const stall = setInterval(() => { if (got >= pics.length) clearInterval(stall); else if (++quiet > 12) { got = pics.length - 1; count(); } }, 1000);   // nothing arrived for 12 s: play with what is here

  // ---- account and save ----
  function takeSave(raw) {
    if (!readSave(raw)) return false;
    store.setItem(SAVE_KEY, raw); load(); V.walkers = []; S.tab = "base"; SND.applyOpts(); closeSheet(); render(); return true;
  }
  async function boot() {
    setState("connecting");
    if (!store) return setState("down");
    const r = await post(acc ? "/load" : "/top");
    if (!acc) return setState(r.status === 401 ? "ready" : "down");
    if (r.status === 401) { acc = null; store.removeItem(ACC_KEY); return setState("ready"); }
    if (r.status !== 200) return setState("down");
    // another phone played on: its save is newer than this one
    if (!inTest() && r.save && r.rev > (acc.rev || 0)) takeSave(r.save);
    acc.rev = r.rev; acc.name = r.name; keep(); setState("ready");
  }
  async function push(last) {
    if (!acc || inTest() || pushing || state !== "ready" || !net.hidden && lost) return; save();
    const raw = store.getItem(SAVE_KEY); if (raw === sent) return; pushing = true;
    const r = await post("/save", { rev: acc.rev || 0, save: raw }, acc, last && raw.length < 60000 ? { keepalive: true } : {}); pushing = false;
    if (r.status === 200) { acc.rev = r.rev; sent = raw; keep(); }
    else if (r.status === 0) down();
    else if (r.status === 401) { panel(`<h2>This account was deleted</h2><p class="note">It was deleted on another device</p><button class="b full" id="nload">Continue</button>`); $("nload").onclick = wipe; }
    else if (r.status === 409) {
      const l = await post("/load"); if (l.status !== 200) return;
      if (l.save === raw) { acc.rev = l.rev; sent = raw; keep(); return; }   // it had arrived, only the answer was lost
      panel(`<h2>Your clan was opened on another device</h2><p class="note">The newest progress is on the server</p><button class="b full" id="nload">Continue with it</button>`);
      $("nload").onclick = () => { if (takeSave(l.save)) { acc.rev = l.rev; sent = l.save; keep(); } unpanel(); };
    }
  }
  // the game is played online only: without a connection it waits
  async function down() {
    if (lost || state !== "ready" || B && B.net) return; lost = true; if (B) pause(true);
    panel(`<h2>Connection lost</h2><p class="note">Last Clan is played online. Trying again…</p><i class="nspin"></i>`);
    while ((await post("/top")).status === 0) await wait(3000);
    lost = false; unpanel(); push();
  }
  addEventListener("offline", down); setInterval(() => push(), 60000);
  document.addEventListener("visibilitychange", () => { if (document.hidden) push(true); });
  // forget this player on this device
  function wipe() { acc = null; wiped = true; for (const k of Object.keys(store)) if (k === ACC_KEY || k.startsWith(SAVE_KEY)) store.removeItem(k); location.reload(); }
  // returns an error text; on success the page starts again
  async function remove() { const r = await post("/delete"); if (r.status !== 200 && r.status !== 401) return "No connection. Your account was not deleted"; wipe(); return ""; }
  function askName(done) {
    panel(`<h2>Name your clan leader</h2><p class="note">Other players see this name. Your progress is saved online</p><form id="nform"><input id="nname" class="ninp" maxlength="14" autocomplete="off" autocapitalize="words" spellcheck="false" aria-label="Your name" placeholder="3 to 14 letters or digits"><p class="nerr" id="nerr" role="alert"></p><button class="b full">Start</button></form>
      <button class="rst" id="nhave">I have a code from another device</button>`);
    $("nform").onsubmit = async e => {
      e.preventDefault(); const b = e.target.querySelector("button"); b.disabled = true; $("nerr").textContent = ""; const r = await post("/join", { name: $("nname").value }, null); b.disabled = false;
      if (r.status !== 200) return $("nerr").textContent = r.error === "taken" ? "This name is taken" : r.error === "name" ? "Use 3 to 14 letters, digits or spaces" : r.error === "busy" ? "Too many new players from here. Try again in an hour" : "No connection. Try again";
      acc = { id: r.id, token: r.token, name: r.name, rev: 0 }; keep(); unpanel(); push(); done();
    };
    $("nhave").onclick = () => {
      panel(`<h2>Bring your clan here</h2><p class="note">On the other device: Settings, then Move to another device</p><textarea id="ncode" class="svc" aria-label="Your account code" placeholder="Paste the code here"></textarea><p class="nerr" id="nerr" role="alert"></p><button class="b full" id="nuse">Continue</button><button class="rst" id="nback">Back</button>`);
      $("nback").onclick = () => askName(done); $("nuse").onclick = async () => { const e = await useCode($("ncode").value); if (e) $("nerr").textContent = e; else { unpanel(); done(); } };
    };
  }
  // returns an error text, or "" when the account was opened
  async function useCode(v) {
    v = v.trim(); if (!CODE.test(v)) return "This is not a valid code"; const [id, token] = v.split("."), a = { id, token }, r = await post("/load", {}, a);
    if (r.status === 401) return "This is not a valid code"; if (r.status !== 200) return "No connection. Try again"; if (r.save && !takeSave(r.save)) return "This save could not be opened";
    acc = { ...a, name: r.name, rev: r.rev }; sent = r.save || ""; keep(); return "";
  }
  const start = done => { if (state === "down") { boot(); return false; } if (state !== "ready" || got < pics.length) return false; if (!acc) { askName(done); return false; } return true; };

  // ---- the Arena sheet: team, rivals, ranking ----
  const mine = () => { const P = S.pvp ||= { team: [], cell: {}, date: "", paid: 0 }; P.team = P.team.filter(id => HEROES[id]).slice(0, PVP.team);
    if (!P.set) { P.set = true; P.team = [...new Set([...S.team, ...Object.keys(HEROES)])].slice(0, PVP.team); } return P; };
  function places(P) {
    const used = new Set(), out = {}; for (const id of P.team) { const c = P.cell[id]; if (c >= 0 && c < 9 && !used.has(c)) { out[id] = c; used.add(c); } }
    const rest = P.team.filter(id => !(id in out)); autoCells(rest, used).forEach((c, i) => out[rest[i]] = c); return P.cell = out;
  }
  async function refresh() { const r = await post("/top"); if (r.status === 200) { top = r; refreshSheet(); } else if (r.status === 0) down(); }
  function html() {
    const seg = `<div class="stitle2">Arena</div><div class="seg" style="margin:0 0 14px">${[["live", "Online 1v1"], ["clans", "Rival clans"]].map(([k, t]) => `<button class="${tab === k ? "on" : ""}" data-act="atab" data-arg="${k}">${t}</button>`).join("")}</div>`;
    if (tab === "clans") return seg + arenaHtml();
    const P = mine(), at = {}, cells = places(P), me = top && top.me, lg = league(me ? me.rating : 1000); for (const id in cells) at[cells[id]] = id;
    let grid = ""; for (let row = 0; row < 3; row++) for (let col = 0; col < 3; col++) { const i = col * 3 + row, id = at[i]; grid += `<button class="${id && id === sel ? "on" : sel ? "free" : ""}" data-act="pcell" data-arg="${i}" aria-label="${id ? HEROES[id].name : "Empty square"}">${id ? `<img src="art/c-${id}.webp" alt="">` : ""}</button>`; }
    return seg + `<div class="arh"><div class="ico">${lg[1]}</div><div class="grow"><div class="name">${esc(acc ? acc.name : "")}</div><div class="desc">${me ? `${lg[0]} League · ${me.wins} won, ${me.losses} lost` : "Loading…"}</div></div><div><b>${me ? me.rating : "–"}</b><small>rating</small></div></div>
      <div class="fgrid arena"><div class="fside"><div class="fcols"><span>Back</span><span>Middle</span><span>Front</span></div><div class="fcells">${grid}</div></div></div>
      <div class="ppick">${Object.keys(HEROES).map(id => `<button class="${P.team.includes(id) ? "on" : ""}" data-act="ppick" data-arg="${id}" aria-pressed="${P.team.includes(id)}">${avatar(id, 48)}<small>${HEROES[id].name}</small></button>`).join("")}</div>
      <p class="note">${sel ? `Tap a square to move ${HEROES[sel].name}` : `Pick ${PVP.team} heroes. Every hero is open at the same level. Artifacts give a small edge`}</p>
      <div class="ppick parts">${P.team.map(id => { const a = artOf(id); return `<button class="${a ? "on" : ""}" data-act="artsheet" data-arg="${id}" aria-label="Artifact of ${HEROES[id].name}">${a ? artPic(a[0], 40) : `<i>+</i>`}<small>${a ? `Lv ${a[1]}` : "Artifact"}</small></button>`; }).join("")}</div>
      <button class="b full" data-act="pfind" ${P.team.length === PVP.team ? "" : "disabled"}>Find a rival</button><div style="margin-top:8px"><button class="b alt full" data-act="pfriend" ${P.team.length === PVP.team ? "" : "disabled"}>Play a friend</button></div>
      <p class="note" style="margin-top:12px">Your first ${WIN_PAID} wins against a found rival pay 💠${WIN_CRYSTAL} each day</p>
      ${top && top.top.length ? `<h2>Ranking</h2><ol class="ptop">${top.top.map((r, i) => `<li class="${r.you ? "you" : ""}"><i>${i + 1}</i><span>${esc(r.name)}</span><b>${r.rating}</b></li>`).join("")}</ol>` : ""}`;
  }

  // ---- finding a rival ----
  function leaveLine() { if (!line) return; clearInterval(line.t); const w = line.ws; line = null; if (w) { w.onclose = null; w.close(); } unpanel(); }
  async function enter(want, code) {
    leaveLine(); await push();   // the server reads the artifacts from the newest save
    const P = mine(), ws = new WebSocket(SERVER.replace("http", "ws") + "/play"), l = line = { ws, at: Date.now() };
    const fail = t => { if (line !== l) return; leaveLine(); toast(t); };
    if (want === "rank") {
      panel(`<h2>Looking for a rival</h2><b class="nclock" id="nclock">0:00</b><i class="nspin"></i><p class="note">Keep the game open</p><button class="b alt full" id="ncancel">Cancel</button>`);
      l.t = setInterval(() => { const s = (Date.now() - l.at) / 1000; $("nclock").textContent = clock(s); }, 250);
    } else panel(`<h2>${want === "host" ? "Your friend code" : "Joining"}</h2><b class="nclock" id="nclock">…</b><i class="nspin"></i><p class="note">${want === "host" ? "Your friend opens Arena, Play a friend, and types this code" : "One moment"}</p><button class="b alt full" id="ncancel">Cancel</button>`);
    $("ncancel").onclick = leaveLine;
    ws.onopen = () => ws.send(JSON.stringify({ auth: auth(), want, code, team: P.team, cell: places(P) }));
    ws.onclose = () => fail("The connection was lost. Try again");
    ws.onmessage = e => { const m = JSON.parse(e.data);
      if (m.t === "code") $("nclock").textContent = m.code;
      if (m.t === "no") fail(m.why === "code" ? "No match is waiting with this code" : "The match could not start. Try again");
      if (m.t === "match") { ws.onclose = null; clearInterval(l.t); l.t = 0; play(m); } };
  }
  function friend() {
    panel(`<h2>Play a friend</h2><button class="b full" id="nhost">Create a code</button><p class="note" style="margin:16px 0 8px">Or type your friend's code</p><form id="nform"><input id="nname" class="ninp code" maxlength="5" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="Friend code"><button class="b alt full">Join</button></form><button class="rst" id="ncancel">Back</button><p class="note">Friend matches do not change your rating</p>`);
    $("nhost").onclick = () => enter("host"); $("ncancel").onclick = unpanel; $("nform").onsubmit = e => { e.preventDefault(); const c = $("nname").value.trim(); if (c.length === 5) enter("join", c); };
  }

  // ---- the match ----
  function play({ room, ticket }) {
    let ws, tries = 0, n = 0, q = [], next = null, busy = false, until = 0, over = null, you = "p", foe = null, U = [], game = null, foeOff = false, heard = 0, hits = [], picks = [];
    // a dead connection can look open for minutes: say hi every 5 seconds and start over after 12 silent ones
    const beat = setInterval(() => { if (over || game && B !== game) return clearInterval(beat); if (ws.readyState === 1) ws.send('{"k":"hi"}'); if (performance.now() - heard > 12000) drop(); }, 5000);
    const drop = () => { ws.onmessage = ws.onclose = null; ws.close(); again(); };
    const again = () => { if (over || game && B !== game) return; if (++tries > 25) { if (game) over = { win: "none", why: "lost" }; else { leaveLine(); toast("The connection was lost. Try again"); } return; } setTimeout(connect, 1500); };
    const connect = () => {
      heard = performance.now(); ws = new WebSocket(`${SERVER.replace("http", "ws")}/match/${room}`); ws.onopen = () => ws.send(JSON.stringify({ ticket }));
      ws.onmessage = e => { const m = JSON.parse(e.data); tries = 0; heard = performance.now(); if (m.t === "start") begin(m); else if (m.t === "turn") { q.push(m); busy = false; } else if (m.t === "bad") { busy = false; if (game && B === game && !q.length && !next) turn(game.net.last); } else if (m.t === "foe") foeOff = !m.on; else if (m.t === "end") { over = m; ws.onclose = null; if (!game) { leaveLine(); toast("Your rival did not arrive. Try again"); } } };
      ws.onclose = again;
    };
    const lim = m => { until = performance.now() + m.ms; };
    // puts the server's truth on the field: both phones and the referee agree after every move
    function show(s) {
      if (s.round > B.round) floatText(B.W / 2, B.gTop - 20, `Round ${s.round}`, "#eef0f6", 16);
      s.u.forEach((v, i) => { const u = U[i], was = { hp: u.hp, stun: u.stun, ice: u.frozen, broken: u.broken, burn: u.burn }; PVP.keep.forEach((k, j) => { u[k] = v[j]; }); u.frozen = !!v[PVP.keep.length]; u.overdrive = !!v[PVP.keep.length + 1]; PVP.more.forEach((k, j) => { u[k] = v[PVP.keep.length + 2 + j]; }); if (u.hp <= 0) return void (u.hp = 0);
        if (was.burn > 0 && was.hp - u.hp >= 1) floatText(u.x, u.y - 66, "-" + Math.round(was.hp - u.hp), "#ff8a3d", 13);
        if (was.stun > u.stun) floatText(u.x, u.y - 84 * usc(u), was.ice ? "Frozen" : "Stunned", was.ice ? "#bdefff" : "#ffc93c", 13);
        if (was.broken && !u.broken) floatText(u.x, u.y - 84 * usc(u), "Recovered", "#e8f4ff", 13); });
      B.st = you === "p" ? s.st : { p: s.st.e, e: s.st.p }; B.round = s.round; B.noExtra = !!s.nx; B.extra = B.again = B.actor = null; turn(s);
    }
    function turn(s) { const u = s.cur >= 0 ? U[s.cur] : null; B.net.last = s; B.net.cur = u; B.phase = u ? u.side : "e"; B.cur = u && u.side === "p" ? u : null; }
    function begin(m) {
      you = m.you; foe = m.foe; n = m.n; q = []; next = null; busy = false; lim(m);
      if (!game) {
        leaveLine(); closeSheet(); if (!initBattle(esc(foe.name), "pvp")) return ws.close(); game = B;
        B.net = { step, send, quit, cur: null, info, hit: (t, d) => { const i = hits.findIndex(h => h[0] === U.indexOf(t)); return i < 0 ? d : hits.splice(i, 1)[0][1]; }, pick: t => U[picks.shift()] || t };
        U = m.units.map(x => { const u = unitAt(x.kind, x.side === you ? "p" : "e", x.hp, 1, x.cell, { isHero: true, spd: x.spd, kiMul: x.kiMul, healMul: x.healMul, rel: x.rel, rv: x.rv }); B.units.push(u); return u; });
        openBattleUI(); B.auto = false; B.speed = PVP.speed; U.forEach((u, i) => { u.tMax = m.units[i].tMax; });
      } else if (B !== game) return ws.close();
      B.timers = []; B.projs = []; B.wait = 0; B.aim = null; show(m.s);
    }
    // called whenever the field is at rest
    function step() {
      if (next) { show(next); next = null; return; }
      if (q.length) {
        const m = q.shift(); n = m.n; lim(m); B.cur = B.aim = null; if (q.length > 1) return show(m.s);   // coming back from the background: catch up at once
        const u = U[m.u], t = U[m.x]; hits = m.hits; picks = m.picks; next = m.s; B.phase = u.side; u.energy = Math.max(u.energy, m.k === "ult" ? 100 : 0);
        if (m.k === "act") act(u, t); else if (m.k === "skill") castSkill(u); else castUlt(u, t); return;
      }
      if (over) { B.over = true; B.win = over.win === "you"; B.left = over.win === "none"; B.endT = 0; B.net.end = over; B.cur = null; SND.play(B.win ? "win" : "lose"); }
    }
    function send(k, u, t) { if (busy || over || ws.readyState !== 1) return; busy = true; B.cur = null; ws.send(JSON.stringify({ n, k, u: U.indexOf(u), t: t ? U.indexOf(t) : -1 })); }
    function quit() { if (over) return; if (ws.readyState === 1) ws.send(JSON.stringify({ k: "quit" })); else { ws.onclose = null; over = { win: "foe", why: "left" }; } }
    function info() {
      const left = Math.max(0, Math.ceil((until - performance.now()) / 1000)), name = esc(foe.name);
      if (ws.readyState !== 1 && !over) return ["Reconnecting…", "off"]; if (foeOff && !over) return [`${name} lost the connection`, "off"];
      if (over || next || q.length || !B.net.cur || B.wait > 0) return ["", ""]; return B.net.cur.side === "p" ? [`Your turn · ${Math.min(20, left)}`, left <= 5 ? "me hot" : "me"] : [`${name}'s turn · ${Math.min(20, left)}`, ""];
    }
    game = null; connect(); play.foe = () => foe;
  }
  // the text of the result screen, and the prize
  function result() {
    const e = B.net.end, f = play.foe(), P = mine(), today = new Date().toDateString(), r = e.rating; let h = "";
    if (P.date !== today) { P.date = today; P.paid = 0; }
    if (e.win === "you" && r && P.paid < WIN_PAID) { P.paid++; S.res.crystal += WIN_CRYSTAL; h = rwChips({ crystal: WIN_CRYSTAL }); }
    if (e.win === "you") qAdd("win");
    const why = { left: e.win === "you" ? `${esc(f.name)} left the match` : "You left the match", away: e.win === "you" ? `${esc(f.name)} lost the connection` : "You lost the connection", slow: e.win === "you" ? `${esc(f.name)} ran out of time` : "You ran out of time", lost: "The connection was lost" }[e.why] || `against ${esc(f.name)}`;
    if (r && top) top.me.rating = r[0];
    return `<h2 class="rt">${{ you: "Victory", foe: "Defeat", draw: "Draw", none: "Match cancelled" }[e.win]}</h2><div class="desc">${why}</div>${r ? `<div style="margin-top:8px">Rating ${r[0]} <b>(${r[1] > 0 ? "+" : ""}${r[1]})</b></div>` : `<div class="desc" style="margin-top:8px">This match did not change your rating</div>`}${h}`;
  }

  Object.assign(ACT, {
    atab(k) { tab = k; sel = null; refreshSheet(); if (k === "live") refresh(); },
    pcell(i) { const P = mine(), at = Object.keys(P.cell).find(id => P.cell[id] === +i && P.team.includes(id)); if (sel) { const from = P.cell[sel]; if (at) P.cell[at] = from; P.cell[sel] = +i; sel = null; } else if (at) sel = at; refreshSheet(); save(); },
    ppick(id) { const P = mine(); sel = null; if (P.team.includes(id)) { P.team = P.team.filter(x => x !== id); delete P.cell[id]; } else if (P.team.length < PVP.team) P.team.push(id); else return toast(`Your team is full. Tap a hero to take them out first`); refreshSheet(); save(); },
    pfind() { enter("rank"); }, pfriend: friend,
  });
  boot();
  return { loaded, remove, start, html, open() { sel = null; openSheet(html); if (tab === "live") refresh(); }, result, useCode, get code() { return acc ? auth() : ""; }, get name() { return acc ? acc.name : ""; }, get state() { return state; }, push };
})();
