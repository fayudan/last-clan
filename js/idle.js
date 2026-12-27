// =====================================================================
//  IDLE — fighters breathe while they wait. The painted sprite is bent on the graphics chip: shoulders rise with the
//  breath, the head follows late, hair and cloth swing from where they are tied. Weapons and shields stay stiff.
//  No WebGL 2: ART.unit draws the plain sprite as before. Only pictures live here, never the fight itself.
// =====================================================================
const IDLE = (() => {
  // in tenths of the picture. c: chest x, y · h: head x, y · s: soft parts [x, y, rx, ry, tied at x, y, strength, speed]; without a tie the part floats
  // v: breaths per second · l: how deep · w: how much the weight shifts
  const K = {
    miku:   { c: [5.4, 3], h: [5.6, 1.6], v: .42, l: 1.1, w: 1.1, s: [[3, 1.9, 2, 2.4, 5, .8, 1, 1], [8.7, 4, 1.7, 1.6, 6.9, 3.8, 1.3, 1.1], [2.5, 3.9, 1.1, 1.5, 4, 2.7, 1.2, 1.4], [4, 5.3, .7, .8, 4.6, 4.5, 1, 1.5]] },
    kagari: { c: [4.4, 2.6], h: [4.6, 1], v: .32, l: .9, w: 1, s: [[1.7, 3, 1.7, 1.7, 3.8, 1.4, 1, .9], [1.6, 7, 1.7, 1.9, 3.2, 5, .8, .8], [6.8, 7, 1.4, 1.8, 5.6, 5, .8, .9], [9, 1.6, 1.1, 1.5, 8, 2.8, 1, 2.6]] },
    iwao:   { c: [3.8, 2.8], h: [3.7, .9], v: .25, l: .95, w: .7, s: [[4, 5.2, .9, .8, 4, 4.5, .8, 1]] },
    hotaru: { c: [5.2, 2.3], h: [5.1, .9], v: .33, l: .9, w: 1.3, s: [[2.1, 3, 1.9, 1.5, 4.2, 1.6, 1, .8], [7.4, 3.8, 1.5, 1.2, 5.8, 2.6, .8, .9], [7, 5, .9, 1, 6.2, 4, .8, 1], [2, 6.4, .6, .8, 2.3, 5.4, 1, 1.3], [8.5, 1.4, 1.6, 1.7, 0, 0, 1, 1], [2, .9, .8, .7, 0, 0, 1, 1.4]] },
    shiden: { c: [5, 2.5], h: [3.8, 1.2], v: .46, l: 1.1, w: 1.2, s: [[1.2, 3.9, 1.4, 1.5, 3.4, 3, 1.3, 1.2], [7, 3, 1, 1.2, 5.8, 1.8, .7, 1.3]] },
    renji:  { c: [6.3, 2.6], h: [6.5, .8], v: .44, l: 1, w: 1.2, s: [[2, 1.8, 2, 1.5, 5, 1.6, 1.1, 1.2], [8.6, 2.6, 1.4, 1.6, 7, 1.7, 1, 1.3], [3.4, 3.2, 1.4, .8, 4.8, 3, 1, 1.4], [9, 6.6, 1.1, 1.6, 7.6, 5, .9, 1.1], [4.2, 6.8, 1, 1.3, 5.3, 5, .8, 1]] },
    yuki:   { c: [6.4, 2.6], h: [6.3, 1.1], v: .28, l: .85, w: .9, s: [[2.9, 2.3, 2, 1.7, 5.4, 1.2, 1, .8], [1.2, 5, 1.6, 1.8, 3.6, 4, 1, .7], [3.4, 6.2, 1.5, 1.7, 5, 4.4, .9, .8], [8.1, 6.2, .8, 1.5, 7.2, 4.8, .8, .9], [8.9, 1.9, 1, 1.5, 0, 0, 1.1, .9]] },
    goro:   { c: [3.8, 3.4], h: [3.1, 1.9], v: .38, l: 1.25, w: .8, s: [[9.5, 4.1, .6, .7, 9.4, 3.5, 1.4, 4]] },
    raider: { c: [4.4, 2.4], h: [5.9, 1.1], v: .4, l: 1.1, w: 1.2, s: [[7.8, 3.5, .9, .8, 6, 2.8, 1, 1.2], [1.2, 2, 1.1, 1.4, 2.8, 1, .8, 1], [1, 7.6, 1, 1.4, 2.5, 5.5, .6, .9]] },
    dog:    { c: [6, 4.8], h: [8.6, 5.3], v: .62, l: 1.4, w: .8, s: [[1.5, 3.2, 1.6, 2.3, 2.4, 5.4, 1.2, 1.4], [5.4, 1.7, 2.4, 1.7, 5.8, 4, 1, 2.4], [6.8, 7, .9, 1.2, 7, 5.6, 1, 1.2]] },
    robot:  { c: [4, 3], h: [4.1, 1.1], v: .3, l: .8, w: .7, step: 1, s: [[8.7, 4, .8, .9, 8.3, 3, 1, 1.3]] },
    sniper: { c: [3.9, 4], h: [4, 2.9], v: .26, l: .8, w: .6, s: [[6.3, 5, 1, 1.1, 6, 4, .7, 1], [4.8, 6.6, 1.1, .9, 4, 5.4, .8, 1.1]] },
    boss:   { c: [4.9, 4], h: [5, 2.2], v: .27, l: 1.1, w: .8, s: [[1.2, 7.2, 1.3, 2, 2.5, 4.8, .9, .8], [7.4, 6.8, 1.1, 1.9, 6.4, 4.8, .9, .9], [2.3, 2.8, 1.4, 1.4, 4, 1.5, .7, 1]] },
    toxic:  { c: [3, 3], h: [4.5, 1.6], v: .3, l: 1.3, w: .8, s: [[1.4, 2.5, 1.3, 1.9, 3.3, 1.1, .9, .9], [8.2, 8.4, .8, 1, 8.2, 7.4, .8, 1.6]] },
    shade:  { c: [4.7, 2.7], h: [3, 1.4], v: .46, l: 1, w: 1.2, s: [[8.3, 5.2, 1.6, 2.6, 6.6, 2.4, .9, 1], [.8, 3.9, 1.1, .8, 2.4, 3.6, .9, 1.3], [1.1, 6.9, 1, .9, 2.2, 6, .8, 1.2]] },
    warlord:{ c: [4.4, 4], h: [5.1, 1.6], v: .24, l: 1.1, w: .7, s: [[1.8, 6.2, 1.6, 2.2, 3.4, 3.5, .8, .8], [6, 7.4, .8, 1.3, 5.6, 5.4, .8, .9], [1.8, 3.9, 1, 1.3, 2.8, 5.2, .9, 1.7], [2.9, 1.5, .9, .8, 4, 2, .9, 1.1], [7.7, 6, .8, 1, 7.7, 7.4, .8, 2]] },
    violet: { c: [3.2, 3.6], h: [2.6, 1.4], v: .42, l: 1.1, w: 1.1, s: [[6.6, 3.7, 2.4, 1.8, 3.9, 2.6, .9, 1.1], [5, 6.6, 1.4, 1.2, 4, 5, .7, 1.2]] },
    colossus:{ c: [5.4, 3.4], h: [6.2, 1.4], v: .2, l: 1, w: .6, step: 1, s: [[4.5, 2.8, .6, .7, 4.5, 2.2, .8, 1]] },
    fang:   { c: [3.9, 3], h: [4.1, 1.1], v: .36, l: 1.1, w: 1, s: [[1.4, 6.6, 1.5, 2, 2.6, 4.2, .9, .9], [5.8, 7, 1, 1.8, 4.8, 4.8, .9, 1], [2.9, .8, 1.2, 1, 4.2, .6, .7, 1.1], [1.2, 3, .9, .9, 2, 2.6, .8, 1.3]] },
    oni:    { c: [4.5, 3], h: [4.6, 1.6], v: .25, l: 1, w: .7, s: [[1.2, 6.4, 1.4, 2.3, 2.4, 3.4, .8, .8], [7.6, 6.4, 1, 1.6, 6.4, 4.4, .8, .9], [2.2, 2.1, 1.3, 1.6, 3.8, 1.1, .8, .9]] },
    mirror: { c: [5.5, 3], h: [5.6, 1.6], v: .42, l: 1.1, w: 1.1, s: [[3, 1.9, 2, 2.4, 5, .8, 1, 1], [8.7, 4, 1.7, 1.6, 6.9, 3.8, 1.3, 1.1], [2.4, 4, 1.1, 1.4, 4, 2.7, 1.2, 1.4], [1.3, 6.5, 1, 1.2, 2, 7.4, .8, 2]] },
    emperor:{ c: [3.6, 3.2], h: [3.5, 1.4], v: .22, l: 1, w: .7, s: [[7.4, 6.4, 2.4, 2.4, 4.6, 4.6, .8, .7], [6.2, 2.7, .8, 1, 4.6, 2, .7, .8], [1.9, 7.4, .9, 1.6, 2.6, 5.4, .7, .8]] },
    orochi: { c: [4.4, 7.6], h: [5, 2], v: .2, l: .9, w: .5, s: [[8.8, 5.4, 1.5, 1.8, 6.4, 7.2, 1, .7], [7.6, 3, 1.3, 1.6, 5.6, 6.4, .9, .6], [6.5, 4.8, 1.1, 1.6, 4.8, 7, .7, .8], [4.7, 1.5, 1.2, 2.4, 4.4, 6, .9, .55], [2.6, 2, 1.1, 2.4, 4, 6, .9, .65], [1.2, 4, 1.2, 2.2, 2.6, 7, .9, .7]] },
    frost:  { c: [4.2, 3.4], h: [4.8, 2], v: .3, l: 1.1, w: .8, s: [[6.9, 3.6, .7, .9, 6.7, 2.7, 1, 1.2], [4.4, 6.6, 1.1, 1.1, 4.2, 5.2, .6, 1]] },
    ash:    { c: [4, 3], h: [3.9, 1.3], v: .3, l: 1, w: .8, s: [[1.2, 5.6, 1.5, 1.7, 3, 3.8, .9, .9], [8, 4.4, 1.3, 1.5, 6.8, 5.6, .8, 1.3], [1.6, 7.3, .9, .9, 2.6, 6.2, .7, 1.1]] },
  };
  const M = .14, SOFT = 6;   // empty edge around the picture for swinging parts (of its height), most soft parts
  const VS = `#version 300 es
  in vec2 a; uniform vec4 box; uniform float asp; out vec2 p;
  void main(){ gl_Position = vec4(box.xy + a * box.zw, 0., 1.); p = vec2(a.x * (asp + ${2 * M}) - ${M}, 1. + ${M} - a.y * ${1 + 2 * M}); }`;
  const FS = `#version 300 es
  precision highp float; in vec2 p; out vec4 o; uniform sampler2D im; uniform float asp, t, gust; uniform vec4 body, mv; uniform vec2 low; uniform vec4 so[${SOFT}], st[${SOFT}];
  void main(){
    float h = 1. - p.y, k = smoothstep(.02, .62, h); vec2 d = vec2(0.), q;
    q = p - body.xy; d += q * .055 * mv.x * exp(-dot(q, q) / .022);                 // ribs open
    d.y -= mv.x * .034 * k; d.x += mv.z * .024 * k * h;                              // shoulders up, weight from foot to foot
    q = p - body.zw; float hd = exp(-dot(q, q) / .012); d += hd * vec2(mv.z * .006, -mv.y * .011);   // the head comes late
    d += vec2(low.x * h * h, low.y * k);                                            // tired: bent forward and lower
    for (int i = 0; i < ${SOFT}; i++) { vec4 s = so[i], g = st[i]; if (s.z <= 0.) continue;
      q = (p - s.xy) / s.zw; float w = 1. - smoothstep(.45, 1.15, length(q)); if (w <= 0.) continue;
      if (g.x < 0.) { d.y += w * .02 * g.z * sin(t * 1.9 * g.w + float(i) * 2.1); d.x += w * .008 * g.z * sin(t * 1.3 * g.w + float(i)); continue; }
      vec2 r = p - g.xy; float l = length(r);
      d += w * vec2(-r.y, r.x) * g.z * ((.11 + .1 * gust) * sin(t * 2.3 * g.w - l * 9. + float(i) * 1.7) + .035 * sin(t * 4.1 * g.w - l * 16.) - .05 * gust);
    }
    vec2 u = p - d; u.x /= asp; o = u.x < 0. || u.x > 1. || u.y < 0. || u.y > 1. ? vec4(0.) : texture(im, u);
  }`;
  let gl = null, cv = null, U = {}, ok = null, ready = null; const tex = new Map(), mem = new WeakMap(), slot = new Map();
  // the shader is built behind the title screen and only asked for in the first fight, so that fight does not stutter
  function init() {
    ok = false; ready = null; if (!cv) { cv = document.createElement("canvas"); cv.width = cv.height = 16; } gl = cv.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false }); if (!gl) return;
    const pr = gl.createProgram(); for (const [ty, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const s = gl.createShader(ty); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(pr, s); }
    gl.linkProgram(pr); { const par = gl.getExtension("KHR_parallel_shader_compile"); ready = () => { if (!par || gl.getProgramParameter(pr, par.COMPLETION_STATUS_KHR)) finish(pr); }; }   // still building: this frame uses the plain sprite ok = null;
    cv.addEventListener("webglcontextlost", e => { e.preventDefault(); ok = false; ready = null; tex.clear(); slot.clear(); }, { once: true }); cv.addEventListener("webglcontextrestored", init, { once: true });
  }
  function finish(pr) {
    ready = null; ok = false; if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.warn("idle", gl.getProgramInfoLog(pr)); return; }
    gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(pr, "a"); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    for (const n of ["box", "asp", "t", "gust", "body", "mv", "low", "so", "st"]) U[n] = gl.getUniformLocation(pr, n);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); tex.clear();
    ok = true;
  }
  function texture(kind, im) {
    let x = tex.get(kind); if (x) { gl.bindTexture(gl.TEXTURE_2D, x.t); return x; }
    const d = K[kind], asp = im.naturalWidth / im.naturalHeight, so = new Float32Array(SOFT * 4), st = new Float32Array(SOFT * 4);
    d.s.forEach(([cx, cy, rx, ry, ax, ay, f, v], i) => { so.set([cx * asp / 10, cy / 10, rx * asp / 10, ry / 10], i * 4); st.set([ax || ay ? ax * asp / 10 : -1, ay / 10, f, v], i * 4); });
    x = { t: gl.createTexture(), asp, so, st, body: [d.c[0] * asp / 10, d.c[1] / 10, d.h[0] * asp / 10, d.h[1] / 10] };
    gl.bindTexture(gl.TEXTURE_2D, x.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    tex.set(kind, x); return x;
  }
  const breath = a => { const s = Math.sin(a - .45 * Math.cos(a)); return s; };   // in a little faster than out
  // how a fighter feels right now, eased so nothing jumps: speed, depth, sway, bend
  function mood(u, now) {
    let m = mem.get(u); if (!m) mem.set(u, m = { a: (u.cell || 0) * 1.7 + (u.side === "e" ? 2.4 : 0), last: now, v: 1, l: 1, w: 1, b: 0, on: 0 });
    const dt = Math.min(.1, now - m.last), d = K[u.art || u.kind], e = 1 - Math.exp(-dt * 5); m.last = now;
    const hurt = u.hp / u.maxHp < .3, turn = B.cur === u, still = u.frozen, dizzy = u.stun > 0;
    const to = (k, v) => { m[k] += (v - m[k]) * e; };
    to("v", still ? 0 : dizzy ? .8 : hurt ? 1.6 : turn ? 1.35 : 1); to("l", still ? 0 : hurt ? 1.35 : turn ? 1.4 : 1); to("w", still ? 0 : dizzy ? 3.2 : 1); to("b", hurt || dizzy ? 1 : 0); to("on", 1);
    m.a += dt * d.v * 6.283 * m.v; return m;
  }
  // enemies have no drawn poses, so a blow bends them: lean back, throw the weight forward, settle. A hit rocks them back
  function bend(u) {
    const p = u.anim, e = x => x * x * (3 - 2 * x);
    if (p >= 0) return p < .3 ? [-.1 * e(p / .3), .05 * e(p / .3)] : p < .5 ? [-.1 + .22 * e((p - .3) / .2), .05 - .07 * e((p - .3) / .2)] : [.12 * (1 - e((p - .5) / .5)), -.02 * (1 - e((p - .5) / .5))];
    return u.hurtT > 0 ? [-.11 * Math.sin(u.hurtT / .35 * Math.PI), .015] : [0, 0];
  }
  const waits = u => u.hp > 0 && (!u.isHero && !isTroop(u) || u.anim < 0 && !u.walk && !u.lunge && !heroPose(u)) && K[u.art || u.kind] && ART.IMG[u.art || u.kind]?.naturalWidth;
  // before the field is drawn: bend every waiting fighter once, side by side on one hidden canvas
  function frame() {
    slot.clear(); if (ready) ready(); if (!ok) return;
    const now = performance.now() / 1000, list = []; let x = 0, y = 0, row = 0;
    for (const u of B.units) {
      if (!waits(u)) { const m = mem.get(u); if (m) { m.on = 0; m.last = now; } continue; }
      const kind = u.art || u.kind, im = ART.IMG[kind], [ax, H] = ART.SPRITE[kind], asp = im.naturalWidth / im.naturalHeight, px = Math.min(im.naturalHeight, H * usc(u) * B.dpr), w = Math.ceil(px * (asp + 2 * M)), h = Math.ceil(px * (1 + 2 * M));
      if (x + w > 2048) { x = 0; y += row; row = 0; } if (y + h > 4096) break;
      list.push([u, kind, im, x, y, w, h]); slot.set(u, { x, y, w, h, ax, H, asp }); x += w; row = Math.max(row, h);
    }
    if (!list.length) return; const need = Math.min(4096, Math.ceil((y + row) / 256) * 256);
    if (cv.width !== 2048 || cv.height < need) { cv.width = 2048; cv.height = need; } gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    for (const [u, kind, im, x, y, w, h] of list) {
      const d = K[kind], m = mood(u, now), T = texture(kind, im); let a = m.a; if (d.step) { const q = a / 1.571, f = q - Math.floor(q); a = (Math.floor(q) + Math.min(1, f * f * (3 - 2 * f) * 1.6)) * 1.571; }   // machines move in ticks
      gl.uniform4f(U.box, x / cv.width * 2 - 1, 1 - (y + h) / cv.height * 2, w / cv.width * 2, h / cv.height * 2); gl.uniform1f(U.asp, T.asp); gl.uniform4fv(U.body, T.body); gl.uniform4fv(U.so, T.so); gl.uniform4fv(U.st, T.st);
      gl.uniform1f(U.t, m.a / (d.v * 6.283) + (u.cell || 0)); gl.uniform1f(U.gust, m.v < .1 ? 0 : Math.max(0, Math.sin(now * .55 - u.x * .006)) ** 3);   // a gust crosses the field from left to right
      gl.uniform4f(U.mv, breath(a) * d.l * m.l * m.on, breath(a - .9) * d.l * m.l * m.on, Math.sin(a * .5 + 1) * d.w * m.w * m.on, 0); { const [x, y] = u.isHero ? [0, 0] : bend(u); gl.uniform2f(U.low, .035 * m.b + x, .03 * m.b + y); }
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
  }
  // draws the bent sprite at the feet (the caller has set place, side and size); false: draw it the old way
  function draw(c, u, glow) {
    const s = slot.get(u); if (!s) return false; const k = s.H;
    c.save(); if (glow) { c.shadowColor = "#ffd76a"; c.shadowBlur = 14; }
    c.drawImage(cv, s.x, s.y, s.w, s.h, -k * s.asp * s.ax - k * M, -k * (1 + M), k * (s.asp + 2 * M), k * (1 + 2 * M)); c.restore(); return true;
  }
  // a few specks of the fighter's element around heroes and bosses, a pure function of time
  function motes(c, u, sc) {
    const el = ELEM_OF[u.kind]; if (!el || el === "steel" || !(u.isHero || u.boss) || u.frozen || !slot.has(u)) return;
    const now = performance.now() / 1000, col = ELEM[el].col; c.save(); c.fillStyle = c.strokeStyle = col; c.lineCap = "round";
    for (let i = 0; i < 4; i++) {
      const sp = el === "light" ? .16 : .3, q = (now * sp + i * .27 + (u.cell || 0) * .13) % 1, side = (i * 37 + (u.cell || 0) * 11) % 10 / 10 - .5, x = side * 46 * sc + Math.sin(now * 1.3 + i * 2) * 5, up = el === "ice" ? 78 * (1 - q) : 78 * q;
      c.globalAlpha = Math.sin(q * Math.PI) * (el === "light" ? .5 + .5 * Math.sin(now * 5 + i * 2) : .75);
      if (el === "wind") { c.lineWidth = 1.2; const wx = (q - .5) * 70 * sc * u.facing, wy = -(14 + i * 17) * sc; c.beginPath(); c.moveTo(wx - 8 * u.facing, wy); c.quadraticCurveTo(wx, wy - 3, wx + 8 * u.facing, wy + 1); c.stroke(); continue; }
      ART.glowDot(c, x, -up * sc, 1.5 * (1 - q * .4) * sc / 1.35, col);
    }
    c.restore();
  }
  // one throwaway draw as soon as it is built, still behind the title screen
  const warm = () => { if (ready) ready(); if (ready) return setTimeout(warm, 200); if (ok) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.flush(); gl.deleteTexture(t); } };
  setTimeout(() => { init(); warm(); }, 0);
  return { frame, draw, motes, get cv() { return cv; }, get on() { return ok; }, get count() { return slot.size; } };
})();
