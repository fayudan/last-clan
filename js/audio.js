// =====================================================================
//  SES — ses efektleri sfx/ içindeki kayıtlar, müzik music/ içinde. Efekt dosyası yüklenmezse kodla üretilen ses çalar.
// =====================================================================
const SND = (() => {
  let ac = null, master, duck, sfxBus, voxBus, musBus, noiseBuf, track = null;
  const last = {};
  const opts = () => (typeof S !== "undefined" && S.opts) || { sfx: true, music: true };
  function init() {
    if (ac) { if (ac.state === "suspended") ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ac = new AC(); master = ac.createGain(); master.gain.value = 0.8; master.connect(ac.destination);
    duck = ac.createGain(); duck.connect(master); voxBus = ac.createGain(); voxBus.connect(master);   // everything but the voices steps back while a hero speaks
    sfxBus = ac.createGain(); const lim = ac.createDynamicsCompressor(/* many hits at once stay clean */); sfxBus.connect(lim); lim.connect(duck); musBus = ac.createGain(); musBus.gain.value = 0.32; musBus.connect(duck);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    applyOpts(); start(1.2); loadFx();
  }
  ["pointerdown", "touchstart", "keydown"].forEach(e => addEventListener(e, init, { passive: true }));
  // 0 to 100 from the settings; 80 is the level the sounds were mixed for, squared because ears are not linear
  const vol = k => (opts()[k] ?? true) ? Math.pow((opts()[k + "Vol"] ?? 80) / 80, 2) : 0;
  function applyOpts() { if (!ac) return; sfxBus.gain.value = vol("sfx"); musBus.gain.value = 0.32 * vol("music"); voxBus.gain.value = vol("vox"); }

  function tone(f, dur, { type = "sine", vol = 0.3, slide = 0, t = 0, bus = sfxBus, attack = 0.005 } = {}) {
    const t0 = ac.currentTime + t, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t0); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f * slide), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + attack); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(bus); o.start(t0); o.stop(t0 + dur + 0.05);
  }
  function noise(dur, { vol = 0.3, freq = 1200, q = 1, type = "bandpass", t = 0, bus = sfxBus, sweep = 0 } = {}) {
    const t0 = ac.currentTime + t, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf; f.type = type; f.frequency.setValueAtTime(freq, t0); f.Q.value = q; if (sweep) f.frequency.exponentialRampToValueAtTime(freq * sweep, t0 + dur);
    g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(f); f.connect(g); g.connect(bus); s.start(t0); s.stop(t0 + dur + 0.05);
  }
  const FX = {
    click: () => tone(660, 0.06, { type: "triangle", vol: 0.15 }),
    coin: () => { tone(988, 0.08, { type: "square", vol: 0.08 }); tone(1319, 0.18, { type: "square", vol: 0.08, t: 0.07 }); },
    build: () => { for (let i = 0; i < 3; i++) { noise(0.05, { vol: 0.35, freq: 900, q: 3, t: i * 0.12 }); tone(180, 0.06, { type: "square", vol: 0.1, t: i * 0.12 }); } },
    slash: () => noise(0.12, { vol: 0.25, freq: 3000, q: 0.8, sweep: 0.3 }),
    hit: () => { tone(140, 0.1, { type: "square", vol: 0.12, slide: 0.5 }); noise(0.06, { vol: 0.2, freq: 600 }); },
    shoot: () => { tone(900, 0.08, { type: "sawtooth", vol: 0.06, slide: 0.3 }); noise(0.05, { vol: 0.15, freq: 2500 }); },
    ice: () => noise(0.25, { vol: 0.25, freq: 5000, q: 0.8, sweep: 0.5 }),
    fire: () => noise(0.35, { vol: 0.25, freq: 500, q: 0.6, sweep: 3 }),
    heal: () => [784, 988, 1175].forEach((f, i) => tone(f, 0.25, { vol: 0.07, t: i * 0.06 })),
    bolt: () => { noise(0.25, { vol: 0.35, freq: 4000, q: 0.5, sweep: 0.2 }); tone(80, 0.3, { type: "sawtooth", vol: 0.12, slide: 0.5 }); },
    skill: () => { tone(440, 0.15, { type: "triangle", vol: 0.12, slide: 2 }); },
    ult: () => { tone(110, 0.9, { type: "sawtooth", vol: 0.12, slide: 4, attack: 0.05 }); noise(0.9, { vol: 0.2, freq: 300, sweep: 8 }); [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.4, { type: "triangle", vol: 0.1, t: 0.3 + i * 0.07 })); },
    taiko: () => { tone(90, 0.35, { vol: 0.5, slide: 0.5 }); noise(0.08, { vol: 0.2, freq: 200 }); },
    win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i === 5 ? 0.7 : 0.18, { type: "square", vol: 0.07, t: i * 0.13 })),
    lose: () => [392, 349, 311, 262].forEach((f, i) => tone(f, 0.4, { type: "triangle", vol: 0.12, t: i * 0.22 })),
    brush: () => noise(0.4, { vol: 0.22, freq: 700, q: 0.5, sweep: 3.5 }),
    stamp: () => { tone(120, 0.28, { vol: 0.55, slide: 0.4 }); noise(0.07, { vol: 0.35, freq: 350 }); },
    star: () => [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.3, { type: "triangle", vol: 0.1, t: i * 0.08 })),
    summon: () => { noise(1.2, { vol: 0.25, freq: 200, sweep: 20 }); [392, 523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.5, { type: "triangle", vol: 0.08, t: 0.6 + i * 0.09 })); },
  };
  // recorded sounds: sfx/<name>-<take>.m4a; the takes alternate so a fight does not repeat one sound
  const TAKES = { swing: [1, 2, 3, 4], cut: [1, 2, 3, 4], clang: [1, 2, 3, 4], sheath: [1, 2, 3], kunai: [1, 2, 3, 4], thunder: [1, 2, 3], zap: [1, 2, 3, 4], flame: [1, 2, 3, 4], boom: [1, 2, 3], jet: [1, 2, 3], frost: [1, 2, 3, 4], shatter: [1, 2, 3, 4],
    punch: [1, 2, 3], shield: [1, 2, 3, 4], quake: [1, 2, 3, 4], fall: [1, 2, 3, 4], wind: [1, 2, 3], bow: [1, 2, 3], bite: [1, 2, 3], chime: [1, 2, 3], heal: [1, 2, 3, 4], taiko: [1, 2, 3, 4], skill: [1, 2, 3, 4],
    ult: [1, 2, 3, 4], win: [1, 2, 3, 4], lose: [1, 2, 3, 4], stamp: [1, 2, 3, 4], brush: [1, 2, 3, 4],
    click: [1, 4], coin: [1, 2, 3, 4], build: [1, 2, 3, 4], star: [1, 2, 3, 4], summon: [1, 2, 3, 4] }, REC = {}, used = {};
  // the coded sound that stands in while a recording is missing
  const LIKE = { swing: "slash", cut: "slash", clang: "hit", sheath: "slash", kunai: "shoot", thunder: "bolt", zap: "bolt", flame: "fire", boom: "fire", jet: "fire", frost: "ice", shatter: "ice", punch: "hit", shield: "hit", quake: "taiko", fall: "hit", wind: "slash", bow: "shoot", bite: "hit", chime: "heal" };
  function loadFx() {
    for (const n in TAKES) for (const i of TAKES[n]) fetch(`sfx/${n}-${i}.m4a`).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(a => ac.decodeAudioData(a)).then(b => (REC[n] ||= []).push(b)).catch(() => {});
  }
  function playRec(name, v) {
    const l = REC[name]; let i = Math.floor(Math.random() * l.length); if (l.length > 1 && l[i] === used[name]) i = (i + 1) % l.length;
    const s = ac.createBufferSource(); s.buffer = used[name] = l[i]; if (name !== "win" && name !== "lose") s.playbackRate.value = 0.95 + Math.random() * 0.1;
    const g = ac.createGain(); g.gain.value = v; s.connect(g); g.connect(sfxBus); s.start();
  }
  function play(name, v = 1) {   // v: 0 to 1, for sounds under another one
    if (!ac || !opts().sfx || ac.state !== "running") return;
    const now = performance.now(); if (now - (last[name] || 0) < 45) return; last[name] = now;
    try { const f = FX[name] || FX[LIKE[name]]; REC[name] ? playRec(name, v) : f && f(); } catch {}
  }

  // ---- hero voices: sfx/v-<hero>.m4a holds all sounds of one hero, each kind at a fixed place (araclar/konusma-hazirla.py writes them)
  // kind: [first second, seconds each, how many, rank (a higher one cuts a lower one off), silence after it in ms]
  const VO = { line: [0, 3.2, 2, 3, 300], atk: [6.4, 0.9, 6, 1, 900], skill: [11.8, 1.8, 2, 2, 500], hurt: [15.4, 0.8, 4, 1, 1600], die: [18.6, 1, 2, 2, 400] }, VOX = {}, turn = {};
  let vox = null;
  function loadVoices(kinds) {
    if (!ac || !vol("vox")) return;
    for (const k of new Set(kinds)) if (!VOX[k]) { VOX[k] = "loading"; fetch(`sfx/v-${k}.m4a`).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(a => ac.decodeAudioData(a)).then(b => { VOX[k] = b; }).catch(() => { delete VOX[k]; }); }
  }
  function hush() { if (!vox) return; const t = ac.currentTime; vox.g.gain.setTargetAtTime(0, t, 0.03); try { vox.s.stop(t + 0.2); } catch {} duck.gain.cancelScheduledValues(t); duck.gain.setTargetAtTime(1, t, 0.1); vox = null; }
  function voice(kind, what) {   // which of its sounds was played, -1 for none
    if (!ac || !vol("vox") || ac.state !== "running") return -1;
    const [at, len, n, rank, rest] = VO[what], now = performance.now(), b = VOX[kind];
    if (!b || b === "loading") { loadVoices([kind]); return -1; }
    if (vox && now < vox.until && rank <= vox.rank) return -1;
    hush(); const id = kind + what, i = turn[id] = ((turn[id] ?? Math.floor(Math.random() * n)) + 1) % n, t = ac.currentTime, s = ac.createBufferSource(), g = ac.createGain();
    s.buffer = b; s.connect(g); g.connect(voxBus); s.start(t, at + i * len, len - 0.05); vox = { s, g, rank, until: now + (rank === 1 ? rest : len * 1000 * 0.8 + rest) };
    if (what === "line") { duck.gain.setTargetAtTime(0.45, t, 0.06); duck.gain.setTargetAtTime(1, t + 2.3, 0.15); }
    return i;
  }

  // ---- music: every place has its own pieces. They take turns with a soft crossfade, so nothing loops in your ear.
  const LIST = { base: ["village-1", "village-2"], story: ["story"], battle: ["battle-1", "battle-2"], boss: ["boss"], arena: ["arena"] }, at = {}, OPEN = {};
  let cur = null, run = 0;
  // 32 kHz keeps two minutes at 31 MB of memory; only the piece that plays and the next one stay open
  const openTrack = f => OPEN[f] ||= fetch(`music/${f}.m4a`).then(r => r.ok ? r.arrayBuffer() : Promise.reject(Error(f))).then(a => new OfflineAudioContext(2, 1, 32000).decodeAudioData(a)).catch(e => { delete OPEN[f]; throw e; });
  const pos = () => cur.off + ac.currentTime - cur.t0, piece = (name, k = 0) => LIST[name][(at[name].i + k) % LIST[name].length];
  async function start(fade) {
    if (!ac || !track) return;
    const id = ++run, name = track, p = at[name] ||= { i: Math.floor(Math.random() * LIST[name].length), off: 0 }, f = piece(name); let b;
    try { b = await openTrack(f); } catch { setTimeout(() => { if (id === run) start(fade); }, 15000); return; }   // offline or slow: the old piece goes on, try again later
    if (id !== run) return; for (const k in OPEN) if (k !== f) delete OPEN[k];
    const t = ac.currentTime, old = cur, src = ac.createBufferSource(), g = ac.createGain();
    if (old) { old.g.gain.cancelScheduledValues(t); old.g.gain.setValueAtTime(old.g.gain.value, t); old.g.gain.linearRampToValueAtTime(0, t + fade); old.src.stop(t + fade + 0.1); }
    src.buffer = b; src.connect(g); g.connect(musBus); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + fade); src.start(t, p.off); cur = { name, src, g, t0: t, off: p.off, end: b.duration };
  }
  setInterval(() => {
    if (!cur || cur.done || cur.name !== track) return; const left = cur.end - pos();
    if (left < 20) openTrack(piece(track, 1)).catch(() => {});
    if (left < 4) { cur.done = true; at[track].i++; at[track].off = 0; start(3.5); }
  }, 500);
  function music(name) {
    if (track === name) return;
    if (cur && cur.name === track && !cur.done) { const p = at[track]; if (track === "base") p.off = pos(); else { p.i++; p.off = 0; } }   // home goes on where it stopped, a new fight brings the other piece
    track = name; start(1.2);
  }
  document.addEventListener("visibilitychange", () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); });   // no sound from a hidden game
  return { play, voice, hush, loadVoices, music, applyOpts, init, get level() { return ac && { sfx: sfxBus.gain.value, music: musBus.gain.value }; }, get now() { return cur && { name: cur.name, at: pos(), end: cur.end, state: ac.state }; } };
})();

