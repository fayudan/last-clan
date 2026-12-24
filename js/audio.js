// =====================================================================
//  SES — ses efektleri sfx/ içindeki kayıtlar, müzik music/ içinde; dosya yüklenmezse kodla üretilen ses çalar.
// =====================================================================
const SND = (() => {
  let ac = null, master, sfxBus, musBus, noiseBuf, track = null, step = 0, timer = null, nextT = 0;
  const last = {};
  const opts = () => (typeof S !== "undefined" && S.opts) || { sfx: true, music: true };
  function init() {
    if (ac) { if (ac.state === "suspended") ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ac = new AC(); master = ac.createGain(); master.gain.value = 0.8; master.connect(ac.destination);
    sfxBus = ac.createGain(); const lim = ac.createDynamicsCompressor(/* many hits at once stay clean */); sfxBus.connect(lim); lim.connect(master); musBus = ac.createGain(); musBus.gain.value = 0.32; musBus.connect(master);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    applyOpts(); if (track) startLoop(); loadFx();
  }
  ["pointerdown", "touchstart", "keydown"].forEach(e => addEventListener(e, init, { passive: true }));
  function applyOpts() { if (!ac) return; sfxBus.gain.value = opts().sfx ? 1 : 0; musBus.gain.value = opts().music ? 0.32 : 0; }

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
  const TAKES = { slash: [1, 3, 4], hit: [1, 2, 3], shoot: [1, 2, 3, 4], fire: [1, 2, 3, 4], ice: [1, 2, 3, 4], bolt: [1, 2, 3, 4], heal: [1, 2, 3, 4], taiko: [1, 2, 3, 4], skill: [1, 2, 3, 4],
    ult: [1, 2, 3, 4], win: [1, 2, 3, 4], lose: [1, 2, 3, 4], stamp: [1, 2, 3, 4], brush: [1, 2, 3, 4],
    click: [1, 4], coin: [1, 2, 3, 4], build: [1, 2, 3, 4], star: [1, 2, 3, 4], summon: [1, 2, 3, 4] }, REC = {}, used = {};
  function loadFx() {
    for (const n in TAKES) for (const i of TAKES[n]) fetch(`sfx/${n}-${i}.m4a`).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(a => ac.decodeAudioData(a)).then(b => (REC[n] ||= []).push(b)).catch(() => {});
  }
  function playRec(name) {
    const l = REC[name]; let i = Math.floor(Math.random() * l.length); if (l.length > 1 && l[i] === used[name]) i = (i + 1) % l.length;
    const s = ac.createBufferSource(); s.buffer = used[name] = l[i]; if (name !== "win" && name !== "lose") s.playbackRate.value = 0.95 + Math.random() * 0.1;
    s.connect(sfxBus); s.start();
  }
  function play(name) {
    if (!ac || !opts().sfx || ac.state !== "running") return;
    const now = performance.now(); if (now - (last[name] || 0) < 45) return; last[name] = now;
    try { REC[name] ? playRec(name) : FX[name] && FX[name](); } catch {}
  }

  // ---- müzik: Japon "In" gamı (D Eb G A Bb) ----
  const IN = [146.8, 155.6, 196, 220, 233.1];
  const note = i => IN[((i % 5) + 5) % 5] * Math.pow(2, Math.floor(i / 5));
  const SONGS = {
    base: { bpm: 84, len: 32, mel: [5, null, 7, 8, 7, null, 5, null, 4, null, 2, null, 4, 5, null, null, 5, null, 7, 9, 10, null, 9, 7, 8, null, 7, 5, 4, null, null, null],
            bass: [0, null, null, null, null, null, null, null, 2, null, null, null, null, null, null, null, 0, null, null, null, null, null, null, null, -1, null, null, null, 0, null, null, null] },
    battle: { bpm: 132, len: 32, mel: [10, null, 9, 10, 12, null, 10, 9, 8, null, 7, null, 8, 9, 10, null, 10, null, 12, 13, 12, null, 10, 9, 8, 7, 8, 9, 10, null, null, null],
              bass: [0, null, 0, 2, 0, null, 0, 2, 3, null, 3, 2, 0, null, -1, null, 0, null, 0, 2, 0, null, 0, 2, 3, null, 4, 3, 2, null, 0, null],
              drum: [1, 0, 0, 1, 2, 0, 1, 0, 1, 0, 0, 1, 2, 0, 1, 1] },
  };
  function schedule() {
    if (!ac || !track) return;
    const song = SONGS[track], sp = 60 / song.bpm / 2;
    while (nextT < ac.currentTime + 0.25) {
      const i = step % song.len, t = Math.max(0, nextT - ac.currentTime);
      const m = song.mel[i]; if (m !== null) { tone(note(m), sp * 3, { type: "triangle", vol: 0.16, t, bus: musBus, attack: 0.003 }); tone(note(m) * 2, sp * 1.2, { type: "sine", vol: 0.04, t, bus: musBus }); }
      const b = song.bass[i]; if (b !== null) tone(note(b) / 2, sp * (track === "base" ? 7 : 1.8), { type: track === "base" ? "sine" : "square", vol: track === "base" ? 0.2 : 0.07, t, bus: musBus, attack: 0.02 });
      if (song.drum) { const d = song.drum[i % 16]; if (d === 1) { tone(70, 0.25, { vol: 0.45, slide: 0.5, t, bus: musBus }); } else if (d === 2) noise(0.08, { vol: 0.25, freq: 1800, t, bus: musBus }); }
      nextT += sp; step++;
    }
  }
  const BUF = {}, loading = {}; let src = null;
  function load(name) { if (loading[name]) return; loading[name] = fetch(`music/${name}.m4a`).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(a => ac.decodeAudioData(a)).then(b => { BUF[name] = b; if (track === name) startLoop(); }).catch(() => { loading[name] = "fail"; if (track === name) startLoop(); }); }
  function startLoop() {
    clearInterval(timer); if (src) { try { src.stop(); } catch {} src = null; } if (!ac) return;
    const b = BUF[track]; if (!b && loading[track] !== "fail") { load(track); return; }
    if (b) { src = ac.createBufferSource(); src.buffer = b; src.loop = true; const g = ac.createGain(); g.gain.value = 1.6; src.connect(g); g.connect(musBus); src.start(); return; }
    nextT = ac.currentTime + 0.1; step = 0; timer = setInterval(schedule, 60);
  }
  function music(name) { if (track === name) return; track = name; startLoop(); }
  return { play, music, applyOpts, init };
})();

