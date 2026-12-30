// =====================================================================
//  ONLINE — hesap, sunucudaki kayıt, bağlantı kontrolü, ve Arena: başka oyuncuların savunma takımının kopyasıyla savaş.
//  Hakem sunucudur (sunucu/): kopyayı o oynatır; telefon yalnızca hamleyi yollar ve gelen sonucu oynatır.
// =====================================================================
const ONLINE = (() => {
  const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  const SERVER = LOCAL ? "http://localhost:8787" : "https://last-clan-server.vibeq2026.workers.dev";
  const ACC_KEY = "lastClan.account", CODE = /^[0-9a-f]{48}\.[0-9a-f]{48}$/, WIN_CRYSTAL = 15, WIN_PAID = 5;
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`).replace(/^.+$/, "\u2063$&\u2063"), net = $("net"), wait = ms => new Promise(r => setTimeout(r, ms));
  let acc = null, state = "connecting", sent = "", pushing = false, lost = false, top = null, tab = "live", view = "", def = false, sel = null, going = false, renamed = "";
  try { const a = JSON.parse(store.getItem(ACC_KEY)); if (a && CODE.test(`${a.id}.${a.token}`)) acc = a; } catch {}
  const keep = () => store && store.setItem(ACC_KEY, JSON.stringify(acc)), auth = (a = acc) => `${a.id}.${a.token}`;
  // status 0 = the server could not be reached
  async function post(path, body, a = acc, opts = {}) {
    const c = new AbortController(), t = setTimeout(() => c.abort(), 12000);
    try { const r = await fetch(SERVER + path, { method: "POST", signal: c.signal, headers: { "content-type": "application/json", ...(a ? { Authorization: auth(a) } : {}) }, body: JSON.stringify(body || {}), ...opts }); const d = await r.json().catch(() => ({})); if (typeof d.now === "number") setTime(d.now);
      if (r.status === 401 && a && a === acc && acc.next) { acc.token = acc.next; delete acc.next; keep(); return post(path, body, acc, opts); }   // the new code had arrived, only the answer was lost
      return { status: r.status, ...d }; }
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

  // ---- names of other players and clans: a rude one can be reported, and is hidden for this player from then on ----
  const RULES = "https://fayudan.github.io/last-clan/rules.html", ckey = (name, kind) => `${kind}:${name.toLowerCase()}`, hid = (name, kind) => !!(S.hid && S.hid[ckey(name, kind)]);
  const who = (name, kind = "player") => hid(name, kind) ? (kind === "clan" ? "Hidden clan" : "Hidden player") : esc(name);
  const flag = (name, kind = "player") => `<button class="flag" data-act="rpt" data-arg="${kind}:${encodeURIComponent(name)}" aria-label="Report this name"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 21V4M6 4.5c4-2 7 2 12 0v9c-5 2-8-2-12 0"/></svg></button>`;
  function report(arg) {
    const kind = arg.split(":")[0], name = decodeURIComponent(arg.slice(kind.length + 1)), k = ckey(name, kind), clan = kind === "clan"; let done;
    if (hid(name, kind)) { panel(`<h2>Show this name again?</h2><p class="note">You reported it and hid it for yourself</p><button class="b full" id="nrep">Show the name</button><button class="rst" id="ncancel">Go back</button>`); done = () => { delete S.hid[k]; }; }
    else { panel(`<h2>Report this name?</h2><p class="nwho">${esc(name)}</p><p class="note">${clan ? "Is this clan's name rude or hurtful? We look at every report and can change the name. It is hidden for you right away" : "Is this player's name rude or hurtful? We look at every report and can change the name. It is hidden for you right away"}</p><p class="nerr" id="nerr" role="alert"></p><button class="b full" id="nrep">Report and hide</button><button class="rst" id="ncancel">Go back</button>`);
      done = async () => { $("nrep").disabled = true; const r = await post("/report", { kind, name }); if (r.status !== 200) { if ($("nrep")) { $("nrep").disabled = false; $("nerr").textContent = "No connection. Try again"; } return false; } (S.hid ||= {})[k] = 1; toast("Thank you. The name was reported and hidden"); }; }
    $("ncancel").onclick = unpanel; $("nrep").onclick = async () => { if (await done() === false) return; unpanel(); save(); refreshSheet(); };
  }

  // ---- account and save ----
  function takeSave(raw) {
    if (!cleanSave(raw)) return false;
    store.removeItem(REAL_KEY); store.setItem(SAVE_KEY, raw); load(); V.walkers = []; S.tab = "base"; SND.applyOpts(); closeSheet(); render(); return true;
  }
  // a first connection that fails is tried again by itself
  let again = 0; const failed = () => { setState("down"); clearTimeout(again); again = setTimeout(() => { if (state === "down") boot(); }, 4000); };
  async function boot() {
    clearTimeout(again); setState("connecting");
    if (!store) return setState("down");
    const r = await post(acc ? "/load" : "/top");
    if (!acc) return r.status === 401 ? setState("ready") : failed();
    if (r.status === 401) { acc = null; store.removeItem(ACC_KEY); return setState("ready"); }
    if (r.status !== 200) return failed();
    // another phone played on: its save is newer than this one
    if (!inTest() && r.save && r.rev > (acc.rev || 0)) takeSave(r.save);
    if (acc.name && acc.name !== r.name) renamed = r.name; acc.rev = r.rev; acc.name = r.name; keep(); rank(r); setState("ready"); navigator.storage?.persist?.().catch(() => {});   // asks the browser not to clear the account
  }
  // the rating on the map and the wins for the goal
  const rank = r => { const P = mine(); P.rating = r.rating; P.wins = r.wins; };
  async function push(last) {
    if (!acc || inTest() || pushing || state !== "ready" || !net.hidden && lost) return; save();
    const raw = store.getItem(SAVE_KEY); if (raw === sent) return; pushing = true;
    const r = await post("/save", { rev: acc.rev || 0, save: raw }, acc, last && raw.length < 60000 ? { keepalive: true } : {}); pushing = false;
    if (r.status === 200) { acc.rev = r.rev; sent = raw; keep(); }
    else if (r.status === 0) down();
    else if (r.status === 401) { panel(`<h2>You were signed out</h2><p class="note">The account was deleted, or its code was changed on another device</p><button class="b full" id="nload">Continue</button>`); $("nload").onclick = wipe; }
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
  document.addEventListener("visibilitychange", () => { if (document.hidden) push(true); else if (state === "ready") post("/top"); });   // coming back sets the clock
  // for a code that got into the wrong hands: every other device is signed out. The new one is kept before it is sent
  async function newCode() {
    if (!acc) return "No connection. Try again"; if (!acc.next) { acc.next = Array.from(crypto.getRandomValues(new Uint8Array(24)), b => b.toString(16).padStart(2, "0")).join(""); keep(); }
    const r = await post("/newcode", { token: acc.next }); if (r.status !== 200) return "No connection. Try again";
    if (acc.next) { acc.token = acc.next; delete acc.next; keep(); } return "";
  }
  // forget this player on this device
  function wipe() { acc = null; wiped = true; for (const k of Object.keys(store)) if (k === ACC_KEY || k.startsWith(SAVE_KEY)) store.removeItem(k); location.reload(); }
  // returns an error text; on success the page starts again
  async function remove() { const r = await post("/delete"); if (r.status !== 200 && r.status !== 401) return "No connection. Your account was not deleted"; wipe(); return ""; }
  function askName(done) {
    panel(`<h2>Name your clan leader</h2><p class="note">Other players see this name. Your progress is saved online</p><form id="nform"><input id="nname" class="ninp" maxlength="14" autocomplete="off" autocapitalize="words" spellcheck="false" aria-label="Your name" placeholder="3 to 14 letters or digits"><p class="nerr" id="nerr" role="alert"></p><button class="b full">Start</button></form><p class="note nrul">By starting you accept the <a href="${RULES}" target="_blank" rel="noopener">game rules</a> and the <a href="${RULES.replace("rules", "privacy")}" target="_blank" rel="noopener">privacy policy</a></p>
      <button class="rst" id="nhave">I have a code from another device</button>`);
    $("nform").onsubmit = async e => {
      e.preventDefault(); const b = e.target.querySelector("button"); b.disabled = true; $("nerr").textContent = ""; const r = await post("/join", { name: $("nname").value }, null); b.disabled = false;
      if (r.status !== 200) return $("nerr").textContent = r.error === "taken" ? "This name is taken" : r.error === "rude" ? "This name cannot be used. Pick another one" : r.error === "name" ? "Use 3 to 14 letters, digits or spaces" : r.error === "busy" ? "Too many new players from here. Try again in an hour" : "No connection. Try again";
      acc = { id: r.id, token: r.token, name: r.name, rev: 0 }; keep(); unpanel(); push(); done();
    };
    $("nhave").onclick = () => {
      panel(`<h2>Bring your clan here</h2><p class="note">On the other device: Settings, then Move to another device</p><textarea id="ncode" class="svc" aria-label="Your account code" placeholder="Paste the code here"></textarea><p class="nerr" id="nerr" role="alert"></p><button class="b full" id="nuse">Continue</button><button class="rst" id="nback">Go back</button>`);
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

  // ---- the Arena sheet: rivals, teams, history, ranking ----
  const mine = () => S.pvp ||= { team: null, cell: {}, date: "", paid: 0 };
  function places(ids, cell = {}) {
    const used = new Set(), out = {}; for (const id of ids) { const c = cell[id]; if (c >= 0 && c < 9 && !used.has(c)) { out[id] = c; used.add(c); } }
    const rest = ids.filter(id => !(id in out)); autoCells(rest, used).forEach((c, i) => out[rest[i]] = c); return out;
  }
  // the team on the screen, and a way to change it; until the player picks a defense, the attack team defends
  const squad = () => { const P = mine(), ids = arenaTeam(def); return { ids, cells: places(ids, (def ? P.dcell || P.cell : P.cell)) }; };
  const setSquad = (ids, cells) => { const P = mine(); if (def) { P.def = ids; P.dcell = cells; } else { if (!P.def) { P.def = arenaTeam(true); P.dcell = places(P.def, P.dcell || P.cell); } P.team = ids; P.cell = cells; } sel = null; refreshSheet(); save(); };
  async function refresh(more) {
    await push(); const r = await post("/arena", { refresh: !!more }); if (r.status === 0) return down(); if (r.status !== 200) return toast("The Arena did not answer. Try again"); top = r; rank(r.me);
    const P = mine(); if (r.prize && P.prize !== r.prize.week) { P.prize = r.prize.week; S.res.crystal += r.prize.crystal; save(); render(); toast(`Weekly Arena prize: 💠${r.prize.crystal}`); }
    if ($("sheetBox").querySelector(".arh")) refreshSheet();
  }
  const ago = t => { const m = Math.max(1, Math.round((gameNow() - t) / 6e4)); return m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`; };
  const fresh = () => top ? top.log.filter(f => !f.attack && f.id > (mine().seen || 0)).length : 0;
  function html() {
    const seg = `<div class="stitle2">Arena</div><div class="seg" style="margin:0 0 14px">${[["live", "Players"], ["clans", "Rival clans"]].map(([k, t]) => `<button class="${tab === k ? "on" : ""}" data-act="atab" data-arg="${k}">${t}</button>`).join("")}</div>`;
    if (tab === "clans") return seg + arenaHtml();
    const me = top && top.me, lg = league(me ? me.rating : 1000), back = `<button class="b alt full aback" data-act="aview" data-arg="">Back to rivals</button>`;
    const head = `<div class="arh"><div class="ico">${lg[1]}</div><div class="grow"><div class="name">${esc(acc ? acc.name : "")}</div><div class="desc">${me ? `${lg[0]} League · ${me.rating} points${me.wins + me.losses ? ` · place ${me.place}` : ""}` : "Loading…"}</div></div><div><b>${top && top.left !== undefined ? `${top.left}/${top.daily}` : "–"}</b><small>attacks today</small></div></div>`;
    if (view === "team") {
      const { ids, cells } = squad(), at = {}; for (const id in cells) at[cells[id]] = id; const bench = Object.keys(S.heroes).filter(id => !ids.includes(id));
      let grid = ""; for (let row = 0; row < 3; row++) for (let col = 0; col < 3; col++) { const i = col * 3 + row, id = at[i]; grid += `<button class="${id && id === sel ? "on" : sel ? "free" : ""}" data-act="pcell" data-arg="${i}" aria-label="${id ? HEROES[id].name : "Empty square"}">${id ? `<img src="art/c-${id}.webp" alt="">` : ""}</button>`; }
      return seg + head + `<div class="seg" style="margin:12px 0">${[["", "Attack team"], ["1", "Defense team"]].map(([k, t]) => `<button class="${!!k === def ? "on" : ""}" data-act="adef" data-arg="${k}">${t}</button>`).join("")}</div>
        <p class="note">${def ? "Other players fight a copy of this team while you are away" : "You play this team yourself"} · Power ${fmt(arenaPower(ids))}</p>
        <div class="fgrid arena"><div class="fside"><div class="fcols"><span>Back</span><span>Middle</span><span>Front</span></div><div class="fcells">${grid}</div></div></div>
        <div class="desc" style="margin:8px 0 12px">${sel ? `Tap a square to move ${HEROES[sel].name}, or a hero on the bench to swap` : "Tap a hero to move or swap them"}</div>
        ${bench.length ? `<div class="fbench"><small>${sel ? `Swap with ${HEROES[sel].name}` : "On the bench"}</small>${bench.map(id => `<button class="${sel ? "go" : ""}" data-act="ppick" data-arg="${id}" aria-label="${HEROES[id].name}">${avatar(id, 44)}</button>`).join("")}</div>` : ""}
        ${styleHtml(ids)}${back}`;
    }
    if (view === "log") return seg + head + `<div class="arow2"><h2>History</h2></div>${top && top.log.length ? `<ul class="flog">${top.log.map(f => `<li class="${f.win === 1 ? "won" : ""}"><span class="w">${f.win === 1 ? "Won" : f.win ? "Draw" : "Lost"}</span><div class="grow"><b>${who(f.name)}</b><small>${f.attack ? "You attacked" : "Attacked you"} · ${ago(f.at)}</small></div><span class="d">${f.d > 0 ? "+" : ""}${f.d}</span>${f.back ? `<button class="b" data-act="aback" data-arg="${f.id}">Revenge</button>` : ""}${flag(f.name)}</li>`).join("")}</ul><p class="note">Revenge is free, once per attack, within a day</p>` : `<p class="note">No fights yet. Attack a rival, or wait until somebody attacks you</p>`}${back}`;
    if (view === "rank") return seg + head + `<div class="arow2"><h2>Ranking</h2></div>${top && top.top.length ? `<ol class="ptop">${top.top.map((r, i) => `<li class="${r.you ? "you" : ""}"><i>${i + 1}</i><span>${r.you ? esc(r.name) : who(r.name)}</span><b>${r.rating}</b>${r.you ? "" : flag(r.name)}</li>`).join("")}</ol>` : `<p class="note">Nobody has fought yet</p>`}
      <p class="note" style="margin-top:12px">Every Monday your league pays: Bronze 💠60, Silver 💠120, Gold 💠200, Diamond 💠300, if you attacked in the week before</p>${back}`;
    const n = fresh(), own = arenaPower(arenaTeam(false));
    return seg + head + `<div class="anav">${[["team", "My teams"], ["log", "History"], ["rank", "Ranking"]].map(([k, t]) => `<button class="b alt" data-act="aview" data-arg="${k}">${t}${k === "log" && n ? `<i>${n}</i>` : ""}</button>`).join("")}</div>
      <div class="arow2"><h2>Rivals</h2><button class="b alt" data-act="amore" ${top && top.foes ? "" : "disabled"}>New rivals</button></div>
      <p class="note">You fight a copy of their team. Your power ${fmt(own)}. The first ${WIN_PAID} wins each day pay 💠${WIN_CRYSTAL} each</p>
      ${top && top.foes ? top.foes.map((f, i) => `<div class="card rival ${f.done ? "done" : ""}"><div class="grow"><div class="name">${who(f.name)}${flag(f.name)}</div><div class="desc">${league(f.rating)[1]} ${f.rating} · Power ${fmt(f.power)}</div><div class="rh">${f.show.map(h => `<span>${avatar(h.id, 40)}<small>${h.lv}</small></span>`).join("")}</div></div>
        <button class="b" data-act="afoe" data-arg="${i}" ${f.done || !top.left ? "disabled" : ""}>${f.done ? "Fought" : "Fight"}</button></div>`).join("") : `<p class="note">Looking for rivals…</p>`}
      <button class="b alt full" data-act="pfriend">Fight a friend's team</button>`;
  }

  // ---- starting a fight ----
  async function attack(what) {
    if (going) return ""; going = true; await push();   // the server reads the team from the newest save
    const r = await post("/attack", what); going = false;
    if (r.status === 200) { if (top) top.left = r.left; closeSheet(); unpanel(); panel(`<h2>Entering the Arena</h2><i class="nspin"></i>`); play(r); return ""; }
    if (r.status === 0) return "No connection. Try again"; if (r.status === 429) return "Too many tries. Wait a little"; if (r.error === "left") return "No attacks left today. Revenge is still free"; if (r.error === "nobody") return what.friend ? "No player has this name" : "This rival is gone. Get new rivals"; refresh(); return "This fight is not open any more";
  }
  const go = async what => { const e = await attack(what); if (e) toast(e); };
  function friend() {
    panel(`<h2>Fight a friend's team</h2><p class="note">Type your friend's player name. You fight a copy of their defense team. Points do not change and no attack is used</p><form id="nform"><input id="nname" class="ninp" maxlength="14" autocomplete="off" spellcheck="false" aria-label="Your friend's name" placeholder="Player name"><p class="nerr" id="nerr" role="alert"></p><button class="b full">Fight</button></form><button class="rst" id="ncancel">Go back</button>`);
    $("ncancel").onclick = unpanel; $("nform").onsubmit = async e => { e.preventDefault(); const c = $("nname").value.trim(); if (!c) return; const t = await attack({ friend: c }); if (t && $("nerr")) $("nerr").textContent = t; };
  }

  // ---- the fight ----
  function play({ room, ticket }) {
    let ws, tries = 0, n = 0, q = [], next = null, busy = false, over = null, foe = null, U = [], game = null, heard = 0, hits = [], picks = [];
    // a dead connection can look open for minutes: say hi every 5 seconds and start over after 12 silent ones
    const beat = setInterval(() => { if (over || game && B !== game) return clearInterval(beat); if (ws.readyState === 1) ws.send('{"k":"hi"}'); if (performance.now() - heard > 12000) drop(); }, 5000);
    const drop = () => { ws.onmessage = ws.onclose = null; ws.close(); again(); };
    const again = () => { if (over || game && B !== game) return; if (++tries > 25) { if (game) over = { win: "none", why: "lost" }; else { unpanel(); toast("The connection was lost. Try again"); } return; } setTimeout(connect, 1500); };
    const connect = () => {
      heard = performance.now(); ws = new WebSocket(`${SERVER.replace("http", "ws")}/match/${room}`); ws.onopen = () => ws.send(JSON.stringify({ ticket }));
      ws.onmessage = e => { const m = JSON.parse(e.data); tries = 0; heard = performance.now(); if (m.t === "start") begin(m); else if (m.t === "turn") { q.push(m); busy = false; } else if (m.t === "bad") { busy = false; if (game && B === game && !q.length && !next) turn(game.net.last); } else if (m.t === "end") { over = m; ws.onclose = null; if (!game) { unpanel(); toast(m.raid ? "The fight ended while you were away. The damage counts" : "The fight ended while you were away. See History"); } } };
      ws.onclose = again;
    };
    // puts the server's truth on the field: the phone and the referee agree after every move
    function show(s) {
      if (s.round > B.round) floatText(B.W / 2, B.gTop - 20, `Round ${s.round}`, "#eef0f6", 16);
      s.u.forEach((v, i) => { const u = U[i], was = { hp: u.hp, stun: u.stun, ice: u.frozen, broken: u.broken, burn: u.burn }; PVP.keep.forEach((k, j) => { u[k] = v[j]; }); u.frozen = !!v[PVP.keep.length]; u.overdrive = !!v[PVP.keep.length + 1]; PVP.more.forEach((k, j) => { u[k] = v[PVP.keep.length + 2 + j]; }); if (u.hp <= 0) return void (u.hp = 0);
        if (was.burn > 0 && was.hp - u.hp >= 1) floatText(u.x, u.y - 66, "-" + Math.round(was.hp - u.hp), "#ff8a3d", 13);
        if (was.stun > u.stun) floatText(u.x, u.y - 84 * usc(u), was.ice ? "Frozen" : "Stunned", was.ice ? "#bdefff" : "#ffc93c", 13);
        if (was.broken && !u.broken) floatText(u.x, u.y - 84 * usc(u), "Recovered", "#e8f4ff", 13); });
      B.st = s.st; B.round = s.round; B.noExtra = !!s.nx; B.extra = B.again = B.actor = null; turn(s);
    }
    function turn(s) { const u = s.cur >= 0 ? U[s.cur] : null; B.net.last = s; B.net.cur = u; B.phase = u ? u.side : "e"; B.cur = u && u.side === "p" ? u : null; }
    function begin(m) {
      foe = m.foe; n = m.n; q = []; next = null; busy = false;
      if (!game) {
        unpanel(); closeSheet(); if (!initBattle(m.raid ? `Orochi Lv ${m.raid.lv}` : who(foe.name), "pvp")) return ws.close(); game = B; if (m.raid) { B.raid = m.raid; B.maxRounds = RAID.rounds; }
        B.net = { step, send, quit, skip, cur: null, info, hit: (t, d) => { const i = hits.findIndex(h => h[0] === U.indexOf(t)); if (i < 0) return [d, false]; const h = hits.splice(i, 1)[0]; return [h[1], !!h[2]]; }, pick: t => U[picks.shift()] || t };
        U = m.units.map(x => { const u = unitAt(x.kind, x.side, x.hp, 1, x.cell, { isHero: !x.boss, boss: x.boss, spd: x.spd, kiMul: x.kiMul, healMul: x.healMul, rel: x.rel, rv: x.rv, sty: x.sty, set: x.set }); B.units.push(u); return u; });
        openBattleUI(); U.forEach((u, i) => { u.tMax = m.units[i].tMax; });
      } else if (B !== game) return ws.close();
      B.timers = []; B.projs = []; B.wait = 0; B.aim = null; show(m.s);
    }
    // called whenever the field is at rest
    function step() {
      if (next) { show(next); next = null; return; }
      if (q.length) {
        const m = q.shift(); n = m.n; B.cur = B.aim = null;
        const u = U[m.u], t = U[m.x]; hits = m.hits; picks = m.picks; next = m.s; B.phase = u.side; u.energy = Math.max(u.energy, m.k === "ult" ? 100 : 0);
        if (m.k === "act") act(u, t); else if (m.k === "big") bossMove(u); else if (m.k === "skill") castSkill(u); else castUlt(u, t); return;
      }
      if (over) { if (over.s) { show(over.s); B.cur = null; } B.over = true; B.win = over.win === "you"; B.left = over.win === "none"; B.endT = 0; B.net.end = over; B.cur = null; SND.play(B.win || B.raid ? "win" : "lose"); return; }
      if (B.auto && B.cur && !busy) send("auto", B.cur);
    }
    function send(k, u, t) { if (busy || over || ws.readyState !== 1) return; busy = true; B.cur = null; ws.send(JSON.stringify({ n, k, u: U.indexOf(u), t: t ? U.indexOf(t) : -1 })); }
    function skip() { if (!over && ws.readyState === 1) { busy = true; B.cur = null; q = []; ws.send(JSON.stringify({ k: "skip" })); } }
    function quit() { if (over) return; B.cur = null; if (ws.readyState === 1) ws.send(JSON.stringify({ k: "quit" })); else { ws.onclose = null; over = { win: "foe", why: "left" }; } }
    function info() {
      return ws.readyState !== 1 && !over ? ["Reconnecting…", "off"] : ["", ""];
    }
    game = null; connect(); play.foe = () => foe;
  }
  // the text of the result screen, and the prize
  function result() {
    const e = B.net.end, f = play.foe(), P = mine(), r = e.rating; let h = "";
    if (dayTurned(P.date)) { P.date = dayKey(); P.paid = 0; }
    if (e.win === "you" && r && P.paid < WIN_PAID) { P.paid++; S.res.crystal += WIN_CRYSTAL; h = rwChips({ crystal: WIN_CRYSTAL }); }
    if (e.win === "you") qAdd("win");
    const why = { left: "You left the fight", away: "You were away, so Auto finished the fight", lost: "The connection was lost. Auto finishes the fight, see History" }[e.why] || `against ${who(f.name)}`;
    if (r) { P.rating = r[0]; if (e.win === "you") P.wins = (P.wins || 0) + 1; if (top) top.me.rating = r[0]; }
    return `<h2 class="rt">${{ you: "Victory", foe: "Defeat", draw: "Draw", none: "Connection lost" }[e.win]}</h2><div class="desc">${why}</div>${r ? `<div style="margin-top:8px">${r[0]} points <b>(${r[1] > 0 ? "+" : ""}${r[1]})</b></div>` : `<div class="desc" style="margin-top:8px">${e.win === "none" ? "" : "A friendly fight. Your points did not change"}</div>`}${h}`;
  }

  Object.assign(ACT, {
    atab(k) { tab = k; sel = null; view = ""; refreshSheet(); if (k === "live") refresh(); },
    aview(k) { view = k; sel = null; if (k === "log" && top && top.log.length) { mine().seen = top.log[0].id; save(); } refreshSheet(); $("sheetBox").scrollTop = 0; }, adef(k) { def = !!k; sel = null; refreshSheet(); },
    pcell(i) { const { ids, cells } = squad(), at = ids.find(id => cells[id] === +i); if (!sel) { sel = at || null; return refreshSheet(); } if (at) cells[at] = cells[sel]; cells[sel] = +i; setSquad(ids, cells); },
    ppick(id) { const { ids, cells } = squad(); if (!sel) return toast("Tap a hero in the formation first, then the one to swap in"); cells[id] = cells[sel]; const out = sel; delete cells[out]; setSquad(ids.map(x => x === out ? id : x), cells); },
    amore: () => refresh(true), afoe(i) { go({ foe: +i }); }, aback(id) { go({ back: +id }); }, pfriend: friend, rpt: report,
  });
  // after the tutorial: asks to keep the code, again every three days until it is kept
  function remind() { if (renamed) { panel(`<h2>Your name was changed</h2><p class="note">It was reported and it was against the game rules. Your new name:</p><p class="nwho">${esc(renamed)}</p><button class="b full" id="nok">Continue</button>`); renamed = ""; $("nok").onclick = unpanel; return; }
    if (!acc || S.codeKept || window.desktop || inTest() || TUTOR.on() || S.stage < 6 || ST || !$("sheet").hidden || Date.parse(dayKey()) - Date.parse(S.codeAsk) < 3 * 864e5) return; ACT.keepsafe(); }
  document.addEventListener("DOMContentLoaded", boot);   // a fast answer must not arrive before the last script
  return { net: { post, esc, who, flag, push, panel, unpanel, play, down }, remind, loaded, remove, newCode, start, html, open() { sel = null; view = ""; openSheet(html); if (tab === "live") refresh(); }, result, useCode, get code() { return acc ? auth() : ""; }, get name() { return acc ? acc.name : ""; }, get state() { return state; }, push };
})();
