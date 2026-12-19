// Last Clan: Open World — a 3D open-world action RPG (Three.js). Characters are built from shapes in code.
import * as THREE from "three";
const $ = s => document.querySelector(s);
const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const snd = n => { try { SND.play(n); } catch (e) {} };
window.S = { opts: { sfx: true, music: false } }; // audio.js reads this: sound effects on, music off
const sndInit = () => { try { SND.init(); SND.applyOpts(); } catch (e) {} };
const SAVE_KEY = "lastClanWorld.v1";

// ---------------------------------------------------------------- renderer
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(1.5, devicePixelRatio || 1));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
$("#gl").append(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xa8cbe6); scene.fog = new THREE.Fog(0xa8cbe6, 70, 190);
const camera = new THREE.PerspectiveCamera(58, 1, 0.1, 400);
function resize() { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
addEventListener("resize", resize); resize();
scene.add(new THREE.HemisphereLight(0xeaf4ff, 0x5a6a3a, 1.1));
const sun = new THREE.DirectionalLight(0xfff0d8, 1.6); sun.position.set(40, 70, 25); sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 160 }); sun.shadow.bias = -0.0008;
scene.add(sun, sun.target);

// anime-style shading: 3 flat tones + a dark outline shell
const grad = new THREE.DataTexture(new Uint8Array([90, 90, 90, 255, 170, 170, 170, 255, 255, 255, 255, 255]), 3, 1);
grad.minFilter = grad.magFilter = THREE.NearestFilter; grad.needsUpdate = true;
const MAT = {}, toon = c => MAT[c] || (MAT[c] = new THREE.MeshToonMaterial({ color: c, gradientMap: grad }));
const OUTLINE = new THREE.MeshBasicMaterial({ color: 0x15121a, side: THREE.BackSide });
function part(geo, color, outline = true) {
  const m = new THREE.Mesh(geo, toon(color)); m.castShadow = true;
  if (outline) { const o = new THREE.Mesh(geo, OUTLINE); o.scale.setScalar(1.06); m.add(o); }
  return m;
}
const TEX = {}, tex = k => TEX[k] || (TEX[k] = Object.assign(new THREE.TextureLoader().load(`art/${k}.webp`), { colorSpace: THREE.SRGBColorSpace }));

// ---------------------------------------------------------------- terrain
const WORLD = 190;
function hash(x, z) { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); }
function vnoise(x, z) { const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi, u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  return lerp(lerp(hash(xi, zi), hash(xi + 1, zi), u), lerp(hash(xi, zi + 1), hash(xi + 1, zi + 1), u), v); }
const PLACES = { village: [0, 0, 34], forest: [95, 10, 22], ruins: [-92, 72, 24], fortress: [0, -138, 26], lake: [-85, -40, 26] };
function height(x, z) {
  let h = (vnoise(x / 28, z / 28) - 0.5) * 9 + (vnoise(x / 9, z / 9) - 0.5) * 2;
  const edge = Math.max(Math.abs(x), Math.abs(z)); if (edge > WORLD - 30) h += (edge - (WORLD - 30)) * 0.9; // mountains around the world
  const fd = Math.hypot(x - 0, z + 138); h += Math.max(0, 1 - fd / 60) * 14; // fortress hill
  for (const [k, [px, pz, r]] of Object.entries(PLACES)) { // flatten places
    const d = Math.hypot(x - px, z - pz), t = clamp((d - r) / 14, 0, 1);
    const flat = k === "fortress" ? 14 : k === "lake" ? -4 : 0.4;
    if (k === "lake") h = lerp(Math.min(h, -3.5), h, t * t); else h = lerp(flat, h, t * t);
  }
  return h;
}
// dirt roads from the village to each place
const ROADS = [[[0, 0], [40, 6], [95, 10]], [[0, 0], [-40, 40], [-92, 72]], [[0, 0], [0, -60], [0, -138]], [[0, 0], [-50, -25], [-70, -40]]];
function roadDist(x, z) {
  let best = 1e9;
  for (const r of ROADS) for (let i = 0; i < r.length - 1; i++) { const [ax, az] = r[i], [bx, bz] = r[i + 1], dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1);
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t)); }
  return best;
}
{
  const SEG = 150, geo = new THREE.PlaneGeometry(WORLD * 2, WORLD * 2, SEG, SEG); geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position, col = new Float32Array(pos.count * 3), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), h = height(x, z); pos.setY(i, h);
    const rd = roadDist(x, z), n = vnoise(x / 4, z / 4);
    if (h > 16 && Math.max(Math.abs(x), Math.abs(z)) > WORLD - 30) c.set(0x8a8f86); else if (rd < 3.2) c.set(0xc9a46e); else if (h < -2) c.set(0x8c8f6a);
    else c.setHSL(0.24 + n * 0.05, 0.42, 0.36 + n * 0.1);
    if (Math.hypot(x, z + 138) < 26) c.set(0x9b9488); // fortress stone yard
    if (Math.hypot(x + 92, z - 72) < 22 && n > 0.45) c.set(0x8d8a80); // ruins paving
    col.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals();
  const ground = new THREE.Mesh(geo, new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: grad })); ground.receiveShadow = true; scene.add(ground);
  const water = new THREE.Mesh(new THREE.CircleGeometry(30, 40), new THREE.MeshPhongMaterial({ color: 0x4f9fd0, transparent: true, opacity: 0.8, shininess: 80 }));
  water.rotation.x = -Math.PI / 2; water.position.set(-85, -2.2, -40); scene.add(water);
}

// ---------------------------------------------------------------- props (solid circles the player can't walk through)
const SOLID = []; // [x, z, r]
function onGround(o, x, z) { o.position.set(x, height(x, z), z); scene.add(o); return o; }
function house(x, z, rot, w = 7, d = 6, col = 0x8a5a3a) {
  const g = new THREE.Group();
  const body = part(new THREE.BoxGeometry(w, 3.6, d), col, false); body.position.y = 1.8; body.receiveShadow = true;
  const roof = part(new THREE.ConeGeometry(Math.hypot(w, d) * 0.62, 2.6, 4), 0x2e3440, false); roof.position.y = 4.9; roof.rotation.y = Math.PI / 4; roof.scale.set(1, 1, d / w);
  const door = part(new THREE.BoxGeometry(1.4, 2.2, 0.1), 0x3b2516, false); door.position.set(0, 1.1, d / 2 + 0.05);
  g.add(body, roof, door); g.rotation.y = rot; onGround(g, x, z); SOLID.push([x, z, Math.max(w, d) * 0.55]); return g;
}
function tree(x, z, kind) {
  const g = new THREE.Group(), s = rnd(0.8, 1.3);
  const trunk = part(new THREE.CylinderGeometry(0.25, 0.4, 3, 6), 0x6b4a2e, false); trunk.position.y = 1.5;
  const leafCol = kind === "sakura" ? 0xf2a7c3 : kind === "maple" ? 0xd8613a : 0x3f7d3f;
  const top = kind === "pine" ? part(new THREE.ConeGeometry(1.9, 4.5, 7), 0x2f5f3a, false) : part(new THREE.IcosahedronGeometry(2.1, 0), leafCol, false);
  top.position.y = kind === "pine" ? 4.6 : 4; g.add(trunk, top); g.scale.setScalar(s); onGround(g, x, z); SOLID.push([x, z, 0.8 * s]);
}
function rock(x, z, s = 1) { const r = part(new THREE.DodecahedronGeometry(s, 0), 0x8b8d8a, false); r.scale.y = 0.7; r.rotation.y = rnd(0, 6); onGround(r, x, z); SOLID.push([x, z, s * 0.9]); }
function torii(x, z, rot, s = 1) {
  const g = new THREE.Group(), red = 0xc23a2b;
  for (const sx of [-1.8, 1.8]) { const p = part(new THREE.CylinderGeometry(0.22, 0.25, 5, 8), red, false); p.position.set(sx, 2.5, 0); g.add(p); }
  const top = part(new THREE.BoxGeometry(5.4, 0.35, 0.5), 0x2a1d1d, false); top.position.y = 5; const mid = part(new THREE.BoxGeometry(4.4, 0.25, 0.3), red, false); mid.position.y = 4.2;
  g.add(top, mid); g.rotation.y = rot; g.scale.setScalar(s); onGround(g, x, z); SOLID.push([x + Math.cos(rot) * 1.8 * s, z - Math.sin(rot) * 1.8 * s, 0.4], [x - Math.cos(rot) * 1.8 * s, z + Math.sin(rot) * 1.8 * s, 0.4]);
}
function wall(x, z, len, rot, h = 4, col = 0x7d7a72) { const w = part(new THREE.BoxGeometry(len, h, 1.4), col, false); w.position.y = h / 2; w.rotation.y = rot; const g = new THREE.Group(); g.add(w); onGround(g, x, z);
  for (let i = -len / 2; i <= len / 2; i += 1.5) SOLID.push([x + Math.cos(rot) * i, z - Math.sin(rot) * i, 1]); }
function lantern(x, z) { const g = new THREE.Group(); const p = part(new THREE.BoxGeometry(0.5, 1.6, 0.5), 0x9a968c, false); p.position.y = 0.8; const l = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.6, 0.6), new THREE.MeshBasicMaterial({ color: 0xffd27a })); l.position.y = 1.9; g.add(p, l); onGround(g, x, z); SOLID.push([x, z, 0.4]); }
// village
[[-14, -8, 0.3], [14, -10, -0.3], [-18, 10, 1.4], [17, 12, -1.5], [-6, 20, 3.14], [8, -22, 0.1, 9, 7, 0x6f4a30]].forEach(h => house(...h));
torii(0, -27, 0, 1.2); [[-5, -3], [5, -3], [-5, 5], [5, 5]].forEach(p => lantern(...p));
tree(9, -5, "sakura");
// shrine building
{ const g = new THREE.Group(); const b = part(new THREE.BoxGeometry(6, 3, 5), 0x7a3b2b, false); b.position.y = 1.5; const r = part(new THREE.ConeGeometry(5, 2.2, 4), 0x2e3440, false); r.position.y = 4; r.rotation.y = Math.PI / 4; g.add(b, r); onGround(g, 0, -34); SOLID.push([0, -34, 3.6]); }
// scattered nature
for (let i = 0; i < 420; i++) {
  const x = rnd(-WORLD + 20, WORLD - 20), z = rnd(-WORLD + 20, WORLD - 20);
  if (roadDist(x, z) < 5 || Object.values(PLACES).some(([px, pz, r]) => Math.hypot(x - px, z - pz) < r + 3) || height(x, z) > 14) continue;
  const inForest = Math.hypot(x - 95, z - 10) < 60;
  if (Math.random() < 0.82) tree(x, z, inForest ? (Math.random() < 0.7 ? "pine" : "maple") : z < -60 ? "pine" : Math.random() < 0.3 ? "sakura" : Math.random() < 0.5 ? "maple" : "round"); else rock(x, z, rnd(0.8, 1.8));
}
// raider camp in the forest: tents and a fire
for (const [x, z] of [[88, 4], [102, 16], [96, 22]]) { const t = part(new THREE.ConeGeometry(2.4, 3, 4), 0x7b6a4a, false); t.position.y = 1.5; const g = new THREE.Group(); g.add(t); onGround(g, x, z); SOLID.push([x, z, 2]); }
const fire = new THREE.PointLight(0xff8a3c, 2, 14); fire.position.set(95, height(95, 10) + 1, 10); scene.add(fire);
// ruins: broken pillars and walls
for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, x = -92 + Math.cos(a) * 18, z = 72 + Math.sin(a) * 18; if (i % 3 === 2) continue; const p = part(new THREE.CylinderGeometry(0.8, 0.9, rnd(2, 6), 8), 0x8d8a80, false); p.position.y = p.geometry.parameters.height / 2; const g = new THREE.Group(); g.add(p); onGround(g, x, z); SOLID.push([x, z, 1]); }
torii(-92, 58, 0, 1.3);
// fortress walls with a gate on the south side
wall(-14, -114, 18, 0, 6); wall(14, -114, 18, 0, 6); wall(-24, -138, 46, Math.PI / 2, 6); wall(24, -138, 46, Math.PI / 2, 6); wall(0, -161, 48, 0, 6);
torii(0, -116, 0, 1.4);
for (const [x, z] of [[-10, -130], [10, -130], [-10, -148], [10, -148]]) lantern(x, z);

// ---------------------------------------------------------------- characters
// a humanoid rig: hips > torso > head/arms, hips > legs. Every joint is a group we rotate to animate.
function limb(len, rad, col) { const g = new THREE.Group(); const m = part(new THREE.CapsuleGeometry(rad, len, 3, 8), col); m.position.y = -len / 2 - rad * 0.5; g.add(m); return g; }
function humanoid(o) {
  const root = new THREE.Group(), hips = new THREE.Group(); hips.position.y = 1.0 * o.s; root.add(hips);
  const torso = new THREE.Group(); hips.add(torso);
  const chest = part(new THREE.CapsuleGeometry(0.32 * o.w, 0.55, 4, 10), o.body); chest.position.y = 0.45; torso.add(chest);
  if (o.belly) { const b = part(new THREE.CylinderGeometry(0.27 * o.w, 0.3 * o.w, 0.22, 10), o.skin); b.position.y = 0.12; torso.add(b); }
  if (o.sash) { const s = part(new THREE.TorusGeometry(0.3 * o.w, 0.07, 6, 16), o.sash, false); s.rotation.x = Math.PI / 2; s.position.y = 0.05; torso.add(s); }
  const head = new THREE.Group(); head.position.y = 1.05; torso.add(head);
  const face = part(new THREE.SphereGeometry(0.3, 16, 12), o.skin); face.scale.set(1, 1.08, 1); head.add(face);
  for (const sx of [-0.1, 0.1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), new THREE.MeshBasicMaterial({ color: o.eye || 0x2a1a14 })); e.position.set(sx, 0.02, 0.27); e.scale.set(1, 1.4, 0.5); head.add(e); }
  o.hair && o.hair(head);
  const arm = side => { const sh = new THREE.Group(); sh.position.set(side * 0.42 * o.w, 0.78, 0); torso.add(sh); const up = limb(0.32, 0.1, o.sleeve || o.body); sh.add(up);
    const el = new THREE.Group(); el.position.y = -0.55; up.add(el); const lo = limb(0.28, 0.09, o.glove || o.skin); el.add(lo); const hand = new THREE.Group(); hand.position.y = -0.5; lo.add(hand); return { sh, el, hand }; };
  const leg = side => { const hp = new THREE.Group(); hp.position.set(side * 0.17 * o.w, 0, 0); hips.add(hp); const up = limb(0.38, 0.12, o.legs); hp.add(up);
    const kn = new THREE.Group(); kn.position.y = -0.6; up.add(kn); const lo = limb(0.34, 0.11, o.boots || o.legs); kn.add(lo); return { hp, kn }; };
  const R = { root, hips, torso, head, L: arm(-1), Rr: arm(1), LL: leg(-1), RL: leg(1) };
  if (o.skirt) { const s = part(new THREE.CylinderGeometry(0.3 * o.w, 0.45 * o.w, 0.45, 10, 1, true), o.skirt); s.material = s.material.clone(); s.material.side = THREE.DoubleSide; s.position.y = -0.12; hips.add(s); }
  if (o.weapon) o.weapon(R.Rr.hand, R);
  root.scale.setScalar(o.s); root.traverse(m => { if (m.isMesh && m.material !== OUTLINE) m.castShadow = true; });
  return R;
}
const HAIR = {
  miku(h) { // blonde, red headband with a metal plate over one eye, very long ponytail
    const cap = part(new THREE.SphereGeometry(0.34, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.6), 0xf2d36b); cap.position.y = 0.04; h.add(cap);
    const band = part(new THREE.TorusGeometry(0.31, 0.05, 6, 20), 0x2b2b33, false); band.rotation.x = Math.PI / 2 - 0.15; band.position.y = 0.1; h.add(band);
    const plate = part(new THREE.BoxGeometry(0.16, 0.12, 0.04), 0x9aa3ad, false); plate.position.set(0.1, 0.06, 0.3); h.add(plate);
    const tail = part(new THREE.ConeGeometry(0.16, 1.5, 8), 0xf2d36b); tail.position.set(0, -0.35, -0.42); tail.rotation.x = Math.PI + 0.35; h.add(tail);
    const bow = part(new THREE.TorusGeometry(0.08, 0.035, 6, 10), 0xc0302a, false); bow.position.set(0, 0.2, -0.33); h.add(bow);
    for (const sx of [-0.25, 0.25]) { const s = part(new THREE.ConeGeometry(0.08, 0.45, 6), 0xf2d36b); s.position.set(sx, -0.12, 0.12); s.rotation.x = Math.PI; h.add(s); }
  },
  kagari(h) { // long crimson hair down the back
    const cap = part(new THREE.SphereGeometry(0.35, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), 0xa7232b); cap.position.y = 0.03; h.add(cap);
    const back = part(new THREE.BoxGeometry(0.56, 1.1, 0.16), 0xa7232b); back.position.set(0, -0.4, -0.24); back.rotation.x = 0.12; h.add(back);
    const orn = part(new THREE.SphereGeometry(0.06, 8, 6), 0xe8c27a, false); orn.position.set(0.22, 0.2, 0.15); h.add(orn);
  },
  shiden(h) { // violet hood and a mask over the lower face
    const hood = part(new THREE.SphereGeometry(0.38, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.68), 0x4b2f7a); hood.position.set(0, 0.03, -0.03); h.add(hood);
    const mask = part(new THREE.BoxGeometry(0.42, 0.18, 0.1), 0x1c1826, false); mask.position.set(0, -0.12, 0.26); h.add(mask);
  },
  raider(h) { const b = part(new THREE.SphereGeometry(0.33, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), 0x7a2e24); b.position.y = 0.05; h.add(b);
    const g = part(new THREE.BoxGeometry(0.5, 0.12, 0.08), 0x3a4048, false); g.position.set(0, 0.08, 0.28); h.add(g); },
  mask(h) { const m = part(new THREE.SphereGeometry(0.34, 14, 10), 0xb3201c); m.scale.set(1, 1.1, 0.9); m.position.z = 0.05; h.add(m);
    for (const sx of [-0.18, 0.18]) { const horn = part(new THREE.ConeGeometry(0.07, 0.45, 6), 0xe8e0c8); horn.position.set(sx, 0.38, 0); horn.rotation.z = -sx * 1.2; h.add(horn); }
    const hair = part(new THREE.BoxGeometry(0.6, 0.7, 0.2), 0x151318); hair.position.set(0, -0.15, -0.28); h.add(hair); },
};
const sword = (len, col) => (hand) => { const b = part(new THREE.BoxGeometry(0.06, len, 0.14), col, false); b.position.y = -len / 2 - 0.1; const hilt = part(new THREE.BoxGeometry(0.22, 0.05, 0.22), 0x2a2a2a, false); hilt.position.y = -0.08; hand.add(hilt, b); hand.rotation.x = -Math.PI / 2; };
const fan = hand => { const f = part(new THREE.CircleGeometry(0.55, 12, 0, Math.PI), 0xc0302a, false); f.material = f.material.clone(); f.material.side = THREE.DoubleSide; f.rotation.y = Math.PI / 2; f.position.y = -0.2; hand.add(f); };
const kunai = hand => { const k = part(new THREE.ConeGeometry(0.06, 0.45, 4), 0xb8c0c8, false); k.rotation.x = Math.PI; k.position.y = -0.3; hand.add(k); };
const LOOK = {
  miku: { s: 1, w: 0.95, skin: 0xf3d2bd, body: 0x1d1d24, belly: 1, sash: 0xc0302a, legs: 0x1d1d24, boots: 0x2b2b33, glove: 0x2b2b33, eye: 0x8a1a1a, hair: HAIR.miku, weapon: sword(1.2, 0xd8dee6) },
  kagari: { s: 1.05, w: 1.05, skin: 0xf0cdb4, body: 0x9a1f26, sleeve: 0x2a1a1e, sash: 0xe8c27a, legs: 0x2a1a1e, boots: 0x1a1214, skirt: 0x9a1f26, eye: 0x6a1a10, hair: HAIR.kagari, weapon: fan },
  shiden: { s: 1, w: 1, skin: 0xe9c8b0, body: 0x3a2560, sash: 0x6a4aa0, legs: 0x2a1c44, boots: 0x1a1426, glove: 0x1a1426, eye: 0x7a4ad0, hair: HAIR.shiden, weapon: kunai },
  raider: { s: 1, w: 1.1, skin: 0xd9a988, body: 0x5a5140, sleeve: 0x4a4334, legs: 0x3f4034, boots: 0x2a2418, hair: HAIR.raider, weapon: sword(1, 0x8a7a68) },
  robot: { s: 1.15, w: 1.35, skin: 0x7c8288, body: 0x6b6f73, legs: 0x55595c, boots: 0x3c3f42, glove: 0x55595c, eye: 0xff4020, hair: h => { const e = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff5030 })); e.position.set(0, 0.02, 0.28); h.add(e); } },
  mask: { s: 1.45, w: 1.25, skin: 0xd8b59c, body: 0x1e1c22, sleeve: 0x2c2a30, sash: 0xb3201c, legs: 0x1e1c22, boots: 0x111014, glove: 0x2c2a30, skirt: 0x7a1a18, hair: HAIR.mask, weapon: sword(1.9, 0xcfd6de) },
};
function hound() {
  const root = new THREE.Group(), body = part(new THREE.CapsuleGeometry(0.35, 1.1, 4, 10), 0x6a6e72); body.rotation.z = Math.PI / 2; body.position.y = 0.85; root.add(body);
  const head = new THREE.Group(); head.position.set(0.85, 1.05, 0); root.add(head); const hm = part(new THREE.BoxGeometry(0.5, 0.38, 0.38), 0x6a6e72); head.add(hm);
  const snout = part(new THREE.BoxGeometry(0.3, 0.2, 0.26), 0x575b5e); snout.position.set(0.32, -0.06, 0); head.add(snout);
  for (const sz of [-0.12, 0.12]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 4), new THREE.MeshBasicMaterial({ color: 0xff2a1a })); e.position.set(0.2, 0.06, sz); head.add(e);
    const ear = part(new THREE.ConeGeometry(0.08, 0.22, 4), 0x575b5e); ear.position.set(-0.05, 0.27, sz); head.add(ear); }
  const plate = part(new THREE.BoxGeometry(0.9, 0.12, 0.5), 0x8a8f94, false); plate.position.y = 1.22; root.add(plate);
  const legs = []; for (const [x, z] of [[0.55, -0.2], [0.55, 0.2], [-0.55, -0.2], [-0.55, 0.2]]) { const l = limb(0.4, 0.08, 0x575b5e); l.position.set(x, 0.75, z); root.add(l); legs.push(l); }
  root.rotation.y = -Math.PI / 2; const wrap = new THREE.Group(); wrap.add(root);
  return { root: wrap, hound: true, legs, head };
}
function pose(R, st, t, k) {
  // st: idle | run | atk(1..3) | hurt | jump | cast. k = progress 0..1 for attacks
  if (R.hound) { const s = st === "run" ? Math.sin(t * 16) * 0.7 : 0; R.legs.forEach((l, i) => l.rotation.z = (i % 2 ? s : -s)); R.head.rotation.z = st === "atk" ? -0.4 + Math.sin(k * Math.PI) * 0.6 : 0; return; }
  const run = st === "run", w = run ? Math.sin(t * 11) : 0, br = Math.sin(t * 2.2) * 0.03;
  R.hips.position.y = (1.0 + (run ? Math.abs(Math.sin(t * 11)) * 0.06 : br * 0.5));
  R.LL.hp.rotation.x = w * 0.8; R.RL.hp.rotation.x = -w * 0.8; R.LL.kn.rotation.x = Math.max(0, -w) * 1.1 + 0.05; R.RL.kn.rotation.x = Math.max(0, w) * 1.1 + 0.05;
  R.L.sh.rotation.set(-w * 0.7, 0, 0.12); R.Rr.sh.rotation.set(w * 0.7, 0, -0.12); R.L.el.rotation.x = -0.3; R.Rr.el.rotation.x = -0.3;
  R.torso.rotation.set(run ? 0.15 : br, 0, 0); R.head.rotation.set(0, 0, 0);
  if (st === "atk") { // swing the right arm from high back to low front; alternate sides on 2, spin on 3
    const e = k < 0.35 ? k / 0.35 : 1, sw = k < 0.35 ? -e : -1 + (k - 0.35) / 0.65 * 0.2, n = R.combo || 1;
    R.Rr.sh.rotation.set(n === 2 ? -1.4 + e * 2.6 : -2.6 + e * 3.6, 0, n === 2 ? -1.2 : -0.3); R.Rr.el.rotation.x = -0.2;
    R.torso.rotation.y = (n === 2 ? 0.6 - e * 1.2 : -0.7 + e * 1.4) + (n === 3 ? e * Math.PI * 2 : 0); R.torso.rotation.x = 0.2;
    R.LL.hp.rotation.x = -0.5; R.RL.hp.rotation.x = 0.4; R.LL.kn.rotation.x = 0.6; R.hips.position.y = 0.92; void sw;
  }
  if (st === "cast") { R.Rr.sh.rotation.set(-1.6, 0, -0.2); R.L.sh.rotation.set(-1.6, 0, 0.2); R.torso.rotation.x = -0.15; }
  if (st === "hurt") { R.torso.rotation.x = -0.45; R.head.rotation.x = -0.3; R.L.sh.rotation.z = 0.9; R.Rr.sh.rotation.z = -0.9; }
  if (st === "jump") { R.LL.hp.rotation.x = -0.9; R.LL.kn.rotation.x = 1.4; R.RL.hp.rotation.x = 0.3; R.RL.kn.rotation.x = 0.8; R.L.sh.rotation.z = 1; R.Rr.sh.rotation.z = -1; }
  if (st === "wind") { R.Rr.sh.rotation.set(-2.8, 0, -0.3); R.torso.rotation.set(-0.2, -0.5, 0); }
}

// ---------------------------------------------------------------- data
const HERO = {
  miku: { name: "Miku", hp: 160, atk: 14, col: 0x9a7bff, range: 2.7, skill: { name: "Shadow Strike", ki: 30, fx: "xcut" } },
  kagari: { name: "Kagari", hp: 140, atk: 12, col: 0xff7a3c, range: 3.2, skill: { name: "Crimson Fan", ki: 30, fx: "wave" } },
  shiden: { name: "Shiden", hp: 145, atk: 12, col: 0xb48cff, range: 2.8, skill: { name: "Violet Lightning", ki: 30, fx: "bolt" } },
};
const FOE = {
  raider: { name: "Raider", hp: 60, dmg: 9, spd: 4.2, reach: 2.4, wind: 0.55, cd: [1, 1.8], xp: 12, look: "raider" },
  hound: { name: "Mutant Hound", hp: 40, dmg: 7, spd: 7, reach: 2.4, wind: 0.4, cd: [0.8, 1.4], xp: 10, look: "hound" },
  robot: { name: "Rusted Robot", hp: 150, dmg: 15, spd: 2.6, reach: 2.8, wind: 0.8, cd: [1.4, 2.2], xp: 25, look: "robot", heavy: 1 },
  shiden: { name: "Shiden", hp: 520, dmg: 13, spd: 7.5, reach: 2.6, wind: 0.35, cd: [0.6, 1.1], xp: 150, look: "shiden", boss: 1, blink: 1 },
  mask: { name: "Crimson Mask", hp: 1800, dmg: 28, spd: 5, reach: 3.8, wind: 0.6, cd: [0.8, 1.4], xp: 400, look: "mask", boss: 1, heavy: 1, slam: 1 },
};
// enemy groups out in the world: [kind, x, z, count, level, tag]
const GROUPS = [["raider", 88, 12, 3, 1, "camp"], ["raider", 100, 0, 2, 2, "camp"], ["hound", 55, 30, 3, 1], ["hound", -40, 25, 2, 1], ["raider", 30, -60, 2, 2], ["hound", -60, 110, 3, 3],
  ["robot", -80, 80, 2, 3], ["raider", -100, 60, 3, 3], ["robot", 20, -100, 2, 4], ["raider", -15, -95, 3, 4], ["hound", 120, -70, 3, 3], ["robot", 130, 90, 2, 4]];
const CRYSTALS = [[-120, -100], [150, 40], [-150, 120], [60, 140], [140, -140], [-85, -15]];
const NPC = [
  { id: "elder", name: "Elder Sō", face: "r-elder", x: 0, z: -24, look: { s: 0.95, w: 1, skin: 0xe8c8b0, body: 0x6e6e72, legs: 0x5a5a5e, sash: 0x2a2a2a, hair: h => { const b = part(new THREE.SphereGeometry(0.33, 12, 8, 0, 6.3, 0, 1.6), 0xe8e8e8); b.position.y = 0.05; h.add(b); const beard = part(new THREE.ConeGeometry(0.18, 0.5, 8), 0xf0f0f0); beard.position.set(0, -0.32, 0.18); beard.rotation.x = Math.PI; h.add(beard); } } },
  { id: "inn", name: "Innkeeper Fumi", face: "r-inn", x: -10, z: -3, look: { s: 0.95, w: 0.95, skin: 0xf2d2bd, body: 0x3b5f9a, legs: 0x3b5f9a, sash: 0xc0302a, skirt: 0x3b5f9a, hair: h => { const b = part(new THREE.SphereGeometry(0.34, 12, 8, 0, 6.3, 0, 1.8), 0x1d1a1a); h.add(b); const bun = part(new THREE.SphereGeometry(0.15, 8, 6), 0x1d1a1a); bun.position.set(0, 0.32, -0.1); h.add(bun); } } },
  { id: "kid", name: "Little Kei", face: "r-child", x: 6, z: 8, look: { s: 0.7, w: 1, skin: 0xf2d2bd, body: 0x3a4a6a, legs: 0x2a3348, sash: 0xc0302a, hair: h => { const b = part(new THREE.SphereGeometry(0.34, 12, 8, 0, 6.3, 0, 1.7), 0x4a2e1e); h.add(b); } } },
  { id: "kagari", name: "Kagari", face: "kagari-face", x: 4, z: -22, hero: "kagari", hideIf: "join.kagari" },
  { id: "shidenNpc", name: "Shiden", face: "shiden-face", x: -92, z: 72, hero: "shiden", hideIf: "beat.shiden", need: "q1" },
];

// ---------------------------------------------------------------- state
let G = null;
const newGame = () => ({ x: 0, z: 8, team: ["miku"], cur: 0, lv: 1, xp: 0, hp: { miku: 1 }, ki: { miku: 0 }, flags: {}, camp: 0, crystals: [], bonus: 0 });
const save = () => G && localStorage.setItem(SAVE_KEY, JSON.stringify(G));
const load = () => { try { const g = JSON.parse(localStorage.getItem(SAVE_KEY)); return g && g.team ? Object.assign(newGame(), g) : null; } catch (e) { return null; } };
addEventListener("visibilitychange", () => document.hidden && save());
setInterval(save, 8000);
const need = lv => Math.round(40 * Math.pow(lv, 1.5));
const maxHp = id => Math.round(HERO[id].hp * (1 + 0.12 * (G.lv - 1))) + G.bonus;
const atkOf = id => HERO[id].atk * (1 + 0.12 * (G.lv - 1));
const curId = () => G.team[G.cur];

// ---------------------------------------------------------------- player
const P = { x: 0, y: 0, z: 0, vy: 0, yaw: 0, air: false, st: "idle", t: 0, atkT: 0, combo: 0, queued: false, dashT: 0, inv: 0, hurtT: 0, rigs: {}, hit: null };
for (const id of Object.keys(HERO)) { const R = humanoid(LOOK[id]); R.root.visible = false; scene.add(R.root); P.rigs[id] = R; }
const rig = () => P.rigs[curId()];
// selection ring under the player
const ring = new THREE.Mesh(new THREE.RingGeometry(0.6, 0.75, 32), new THREE.MeshBasicMaterial({ color: 0xffd76a, transparent: true, opacity: 0.6 })); ring.rotation.x = -Math.PI / 2; scene.add(ring);
function showHero() { for (const id in P.rigs) P.rigs[id].root.visible = id === curId(); }

// ---------------------------------------------------------------- enemies
const foes = [];
function makeFoe(k, x, z, lv, tag) {
  const d = FOE[k], R = d.look === "hound" ? hound() : humanoid(LOOK[d.look]); scene.add(R.root);
  const hpMax = Math.round(d.hp * (d.boss ? 1 : 1 + 0.35 * (lv - 1)));
  const bar = new THREE.Sprite(new THREE.SpriteMaterial({ map: barTex(1), depthTest: false })); bar.scale.set(1.6, 0.2, 1); bar.renderOrder = 5; scene.add(bar);
  const f = { k, d, R, x, z, hx: x, hz: z, y: height(x, z), yaw: rnd(0, 6), hp: hpMax, max: hpMax, lv, tag, st: "idle", t: rnd(0, 5), cd: rnd(0.5, 1.5), wind: 0, hurtT: 0, vx: 0, vz: 0, dead: false, deadT: 0, bar, wander: 0, tx: x, tz: z, dmgMul: 1 + 0.18 * (lv - 1) };
  foes.push(f); return f;
}
const BARC = document.createElement("canvas"); BARC.width = 64; BARC.height = 8;
const barCache = {};
function barTex(r) { const q = Math.round(r * 20); if (barCache[q]) return barCache[q]; const c = document.createElement("canvas"); c.width = 64; c.height = 8; const g = c.getContext("2d"); g.fillStyle = "rgba(0,0,0,.6)"; g.fillRect(0, 0, 64, 8); g.fillStyle = "#ff5a4a"; g.fillRect(1, 1, 62 * q / 20, 6); const t = new THREE.CanvasTexture(c); return barCache[q] = t; }
function spawnGroups() {
  for (const f of foes) { scene.remove(f.R.root, f.bar); } foes.length = 0;
  for (const [k, x, z, n, lv, tag] of GROUPS) { if (tag === "camp" && G.flags.q1) continue; for (let i = 0; i < n; i++) makeFoe(k, x + rnd(-4, 4), z + rnd(-4, 4), lv, tag); }
  if (!G.flags["beat.mask"]) makeFoe("mask", 0, -146, 6, "boss").yaw = 0;
}

// ---------------------------------------------------------------- fx: painted sprites from Last Clan, billboarded in 3D
const fxs = [];
function fx(k, x, y, z, size, dur = 0.4, o = {}) {
  const m = new THREE.SpriteMaterial({ map: tex("fx-" + k), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, color: o.color || 0xffffff });
  const s = new THREE.Sprite(m); s.position.set(x, y, z); s.scale.set(size, size, 1); scene.add(s); fxs.push({ s, t: 0, dur, size, grow: o.grow ?? 0.4 });
}
const nums = [];
function num(x, y, z, text, col = "#fff", big) {
  const c = document.createElement("canvas"); c.width = 128; c.height = 48; const g = c.getContext("2d"); g.font = `800 ${big ? 34 : 28}px 'M PLUS Rounded 1c',sans-serif`; g.textAlign = "center";
  g.lineWidth = 6; g.strokeStyle = "rgba(0,0,0,.8)"; g.strokeText(text, 64, 36); g.fillStyle = col; g.fillText(text, 64, 36);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false, transparent: true })); s.scale.set(2.4, 0.9, 1); s.position.set(x + rnd(-0.3, 0.3), y, z); s.renderOrder = 6; scene.add(s); nums.push({ s, t: 0 });
}

// ---------------------------------------------------------------- crystals and NPCs in the world
const crystals = CRYSTALS.map(([x, z], i) => { const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.6), new THREE.MeshBasicMaterial({ color: 0x8fd8ff })); m.position.set(x, height(x, z) + 1.4, z);
  const l = new THREE.PointLight(0x8fd8ff, 1.2, 8); m.add(l); scene.add(m); return { m, i, x, z }; });
const npcs = NPC.map(n => { const R = humanoid(n.hero ? LOOK[n.hero] : n.look); R.root.position.set(n.x, height(n.x, n.z), n.z); R.root.rotation.y = Math.atan2(-n.x, 8 - n.z) * 0 + Math.PI * (n.id === "elder" ? 0 : 0.2); scene.add(R.root); return Object.assign({ R }, n); });
// floating marker over the quest target
const marker = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1, 4), new THREE.MeshBasicMaterial({ color: 0xffd76a })); marker.rotation.x = Math.PI; scene.add(marker);

// ---------------------------------------------------------------- quests
function quest() {
  const f = G.flags;
  if (!f.q0) return { text: "Talk to the Elder at the shrine", at: [0, -24] };
  if (!f.q1) return { text: `Clear the raider camp in the east forest (${Math.min(5, G.camp)}/5)`, at: [95, 10] };
  if (!f.beat_shiden_told && !f["beat.shiden"]) return { text: "Find the ninja hiding in the south-west ruins", at: [-92, 72] };
  if (!f["beat.mask"]) return { text: "Storm the fortress on the northern hill", at: [0, -138] };
  if (!f.end) return { text: "Return to the Elder", at: [0, -24] };
  return { text: `Explore freely. Ki crystals found: ${G.crystals.length}/${CRYSTALS.length}`, at: null };
}
async function talk(n) {
  const f = G.flags;
  if (n.id === "elder") {
    if (!f.q0) {
      await say([["elder", "Miku. The Crimson Mask's raiders have made camp in the east forest. They take our food and our children's courage."],
        ["miku", "Then I'll take their camp."], ["kagari", "We will. You're not going alone."], ["elder", "Clear the camp. Then we talk about the man behind them."]]);
      f.q0 = 1; join("kagari"); toast("Kagari joined. Tap a portrait to switch");
    } else if (f.q1 && !f["beat.shiden"]) await say([["elder", "A ninja in violet has been seen in the south-west ruins. He was one of the Mask's men. Find him."]]);
    else if (f["beat.mask"] && !f.end) { await say([["elder", "The Crimson Mask is gone. Kasumi Village breathes again."], ["miku", "And the Kurogane clan has a home."], ["elder", "Rest. The world is wide, and there are still crystals of old Ki hidden in it."], [null, "Chapter complete. Thank you for playing."]]); f.end = 1; gainXp(200); }
    else await say([["elder", quest().text + "."]]);
  } else if (n.id === "inn") { await say([["inn", "You look worn out, dear. Sit, eat, and let me patch you up."]]); healAll(); toast("Party fully healed. Game saved"); save(); snd("heal"); }
  else if (n.id === "kid") await say([["kid", ["Is it true you can run up walls?", "Grandpa Sō says there are glowing crystals hidden all over the land.", "Kagari's fan is so cool."][Math.floor(Math.random() * 3)]]]);
  else if (n.id === "kagari") await say([["kagari", "The Elder is waiting for us at the shrine, Miku."]]);
  else if (n.id === "shidenNpc") {
    await say([["shiden", "The last Kurogane. They said you'd come."], ["miku", "You're the Mask's dog."], ["shiden", "I walked away from him. But I only fight beside people stronger than me. Prove it."]]);
    n.R.root.visible = false; const s = makeFoe("shiden", n.x, n.z + 4, 5, "duel"); s.yaw = 0;
  }
  updateQuest();
}
function join(id) { if (!G.team.includes(id)) { G.team.push(id); G.hp[id] = maxHp(id); G.ki[id] = 0; } G.flags["join." + id] = 1; refreshNpcs(); renderTeam(); }
function refreshNpcs() { for (const n of npcs) n.R.root.visible = !(n.hideIf && G.flags[n.hideIf]) && !(n.need && !G.flags[n.need]); }
function healAll() { for (const id of G.team) G.hp[id] = maxHp(id); renderTeam(); }

// ---------------------------------------------------------------- dialog + ui
function say(lines) {
  return new Promise(res => {
    G.talking = true; const el = $("#dlg"); el.hidden = false; let i = 0;
    const show = () => { const [who, text] = lines[i], n = NPC.find(x => x.id === who); $("#dface").style.visibility = who ? "visible" : "hidden";
      if (who) $("#dface").src = `art/${HERO[who] ? who + "-face" : n?.face || who}.webp`; $("#dname").textContent = who ? HERO[who]?.name || n?.name || who : ""; $("#dtext").textContent = text; };
    show(); el.onclick = () => { snd("click"); if (++i < lines.length) return show(); el.hidden = true; G.talking = false; res(); };
  });
}
function toast(t) { const e = $("#toast"); e.textContent = t; e.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => e.hidden = true, 2200); }
function renderTeam() {
  $("#team").innerHTML = G.team.map((id, i) => `<div data-i="${i}" class="tm ${i === G.cur ? "cur" : ""} ${G.hp[id] <= 0 ? "ko" : ""}"><img src="art/${id}-face.webp"><div><i class="bar hp"><i style="width:${G.hp[id] / maxHp(id) * 100}%"></i></i><i class="bar ki"><i style="width:${G.ki[id]}%"></i></i></div></div>`).join("");
  $("#lv").textContent = `Lv ${G.lv} · EXP ${G.xp}/${need(G.lv)}`;
}
function updateQuest() { $("#qtext").textContent = quest().text; }
$("#team").addEventListener("pointerdown", e => { const t = e.target.closest("[data-i]"); if (t) { e.preventDefault(); swapTo(+t.dataset.i); } });
function gainXp(n) {
  G.xp += n; let up = false; while (G.xp >= need(G.lv)) { G.xp -= need(G.lv); G.lv++; up = true; }
  if (up) { healAll(); toast(`Level up! Lv ${G.lv}`); snd("star"); fx("seal", P.x, P.y + 1.2, P.z, 3, 0.8); }
  renderTeam();
}

// ---------------------------------------------------------------- input
const key = {}, press = {};
const KM = { w: "f", arrowup: "f", s: "b", arrowdown: "b", a: "l", arrowleft: "l", d: "r", arrowright: "r", j: "atk", k: "jump", " ": "jump", l: "dash", i: "skill", e: "talk", q: "swap" };
addEventListener("keydown", e => { const k = KM[e.key.toLowerCase()]; if (k) { if (!key[k]) press[k] = 1; key[k] = 1; } });
addEventListener("keyup", e => { const k = KM[e.key.toLowerCase()]; if (k) key[k] = 0; });
for (const b of document.querySelectorAll("#pad .b")) {
  b.addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); sndInit(); press[b.dataset.k] = 1; key[b.dataset.k] = 1; b.classList.add("on"); });
  const up = () => { key[b.dataset.k] = 0; b.classList.remove("on"); }; b.addEventListener("pointerup", up); b.addEventListener("pointercancel", up); b.addEventListener("pointerleave", up);
}
// left half: move stick, right half: turn the camera
let stick = null, look = null, camYaw = 0, camPitch = 0.38;
const glEl = renderer.domElement;
glEl.addEventListener("pointerdown", e => { sndInit(); if (e.clientX < innerWidth * 0.45 && !stick) stick = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY }; else if (!look) look = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
glEl.addEventListener("pointermove", e => {
  if (stick && e.pointerId === stick.id) { stick.x = e.clientX; stick.y = e.clientY; }
  if (look && e.pointerId === look.id) { camYaw -= (e.clientX - look.x) * 0.008; camPitch = clamp(camPitch + (e.clientY - look.y) * 0.005, 0.08, 1.1); look.x = e.clientX; look.y = e.clientY; }
});
const endP = e => { if (stick && e.pointerId === stick.id) stick = null; if (look && e.pointerId === look.id) look = null; };
glEl.addEventListener("pointerup", endP); glEl.addEventListener("pointercancel", endP);
const stickEl = document.createElement("div"); stickEl.id = "stick"; stickEl.innerHTML = "<i></i>"; document.body.append(stickEl);

// ---------------------------------------------------------------- combat
function swapTo(i) { if (!G || i === G.cur || i >= G.team.length || G.hp[G.team[i]] <= 0 || P.atkT > 0) return; G.cur = i; showHero(); P.inv = 0.4; fx("smoke", P.x, P.y + 1, P.z, 3, 0.4); snd("skill"); renderTeam(); }
function attack() {
  if (P.hurtT > 0) return;
  if (P.atkT > 0) { if (P.atkT < 0.2) P.queued = true; return; }
  // turn toward the nearest foe in front so taps feel aimed
  const f = nearest(7); if (f) P.yaw = Math.atan2(f.x - P.x, f.z - P.z);
  P.combo = P.comboT > 0 ? P.combo % 3 + 1 : 1; P.atkT = P.combo === 3 ? 0.5 : 0.36; P.atkDur = P.atkT; P.hit = new Set(); rig().combo = P.combo; snd("slash");
}
function nearest(r) { let best = null, bd = r; for (const f of foes) if (!f.dead) { const d = Math.hypot(f.x - P.x, f.z - P.z); if (d < bd) { bd = d; best = f; } } return best; }
function hitFoe(f, dmg, push = 3, big) {
  if (f.dead) return; dmg = Math.round(dmg * rnd(0.9, 1.1)); f.hp -= dmg; num(f.x, f.y + 2.6, f.z, dmg, big ? "#ffd76a" : "#fff", big);
  if (!f.d.heavy || big) { f.hurtT = 0.35; f.wind = 0; }
  const a = Math.atan2(f.x - P.x, f.z - P.z); f.vx = Math.sin(a) * push * (f.d.boss ? 0.3 : 1); f.vz = Math.cos(a) * push * (f.d.boss ? 0.3 : 1);
  G.ki[curId()] = Math.min(100, G.ki[curId()] + 5); hitstop = big ? 0.08 : 0.045; shake = big ? 0.25 : 0.1;
  if (f.hp <= 0) killFoe(f);
}
function killFoe(f) {
  f.dead = true; f.deadT = 0; f.bar.visible = false; gainXp(f.d.xp * f.lv); snd(f.d.boss ? "win" : "hit");
  if (f.tag === "camp" && !G.flags.q1) { G.camp++; if (G.camp >= 5) { G.flags.q1 = 1; toast("Raider camp cleared. Return to the Elder"); refreshNpcs(); } }
  if (f.k === "shiden") { G.flags["beat.shiden"] = 1; setTimeout(async () => { await say([["shiden", "...Enough. You're the real thing."], ["shiden", "The Mask hides in the fortress on the northern hill. I know its gates. Let me fight with you."], ["miku", "One wrong move and you're done."], ["shiden", "Fair."]]); join("shiden"); toast("Shiden joined"); updateQuest(); save(); }, 600); }
  if (f.k === "mask") { G.flags["beat.mask"] = 1; setTimeout(async () => { await say([["mask", "The Violet Shadow... will hear of this..."], ["kagari", "Let her hear. We're done hiding."], ["miku", "Back to the village. The Elder should know."]]); updateQuest(); save(); }, 900); }
  if (Math.random() < 0.25) G.drops = (G.drops || 0) + 1;
  updateQuest();
}
function skill() {
  const id = curId(), s = HERO[id].skill; if (G.ki[id] < s.ki) { toast(`Need ${s.ki} Ki`); return; }
  G.ki[id] -= s.ki; snd("skill"); P.castT = 0.4; P.inv = 0.4; const fwd = [Math.sin(P.yaw), Math.cos(P.yaw)], atk = atkOf(id);
  if (id === "miku") { // dash forward through enemies
    const x0 = P.x, z0 = P.z; for (let i = 0; i < 9; i++) { const nx = P.x + fwd[0], nz = P.z + fwd[1]; if (!blocked(nx, nz)) { P.x = nx; P.z = nz; } }
    for (const f of foes) if (!f.dead && segDist(f.x, f.z, x0, z0, P.x, P.z) < 2) hitFoe(f, atk * 3.2, 6, 1);
    fx("xcut", (x0 + P.x) / 2, P.y + 1.3, (z0 + P.z) / 2, 6, 0.45);
  } else if (id === "kagari") { // fire cone in front
    for (let i = 1; i <= 3; i++) fx("wave", P.x + fwd[0] * i * 2.2, P.y + 1.2, P.z + fwd[1] * i * 2.2, 3 + i, 0.5);
    for (const f of foes) if (!f.dead) { const dx = f.x - P.x, dz = f.z - P.z, d = Math.hypot(dx, dz); if (d < 8 && (dx * fwd[0] + dz * fwd[1]) / d > 0.55) { hitFoe(f, atk * 2.4, 5, 1); f.burn = 3; } } snd("fire");
  } else { // lightning on up to 3 nearby foes
    foes.filter(f => !f.dead && Math.hypot(f.x - P.x, f.z - P.z) < 13).sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z)).slice(0, 3)
      .forEach(f => { fx("bolt", f.x, f.y + 3, f.z, 6, 0.5); hitFoe(f, atk * 2.6, 2, 1); f.stunT = 1.2; }); snd("bolt");
  }
  renderTeam();
}
const segDist = (px, pz, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz || 1, t = clamp(((px - ax) * dx + (pz - az) * dz) / l, 0, 1); return Math.hypot(px - ax - dx * t, pz - az - dz * t); };
function blocked(x, z) { if (Math.abs(x) > WORLD - 22 || Math.abs(z) > WORLD - 22) return true; if (height(x, z) < -2.6) return true; for (const s of SOLID) if (Math.hypot(x - s[0], z - s[1]) < s[2] + 0.4) return true; return false; }
function hurtHero(dmg, from) {
  if (P.inv > 0) { if (P.dashT > 0 && !P.perfect) { P.perfect = 1; slow = 0.8; num(P.x, P.y + 3, P.z, "Perfect", "#8fd8ff", 1); snd("star"); setTimeout(() => P.perfect = 0, 500); } return; }
  const id = curId(); G.hp[id] = Math.max(0, G.hp[id] - dmg); P.hurtT = 0.35; P.inv = 0.5; num(P.x, P.y + 2.4, P.z, dmg, "#ff6a5a"); shake = 0.25; snd("hit");
  const a = Math.atan2(P.x - from.x, P.z - from.z); P.kx = Math.sin(a) * 6; P.kz = Math.cos(a) * 6;
  if (G.hp[id] <= 0) { const nx = G.team.findIndex(t => G.hp[t] > 0); if (nx < 0) return defeated(); G.cur = nx; showHero(); toast(`${HERO[id].name} is down`); }
  renderTeam();
}
async function defeated() {
  G.dead = true; snd("lose"); await say([[null, "The party falls... and wakes up at the village inn."]]);
  G.dead = false; healAll(); P.x = -8; P.z = 0; G.cur = 0; showHero(); for (const f of foes) if (f.d.boss && !f.dead) { f.hp = f.max; f.x = f.hx; f.z = f.hz; }
  if (foes.some(f => f.k === "shiden" && !f.dead)) { const s = foes.find(f => f.k === "shiden"); scene.remove(s.R.root, s.bar); foes.splice(foes.indexOf(s), 1); refreshNpcs(); }
}

// ---------------------------------------------------------------- update
let hitstop = 0, slow = 0, shake = 0, last = performance.now(), regenT = 0;
function update(dt) {
  if (!G || G.talking || G.dead) { for (const k in press) delete press[k]; return; }
  const id = curId(), R = rig();
  P.inv = Math.max(0, P.inv - dt); P.hurtT = Math.max(0, P.hurtT - dt); P.comboT = Math.max(0, (P.comboT || 0) - dt); P.castT = Math.max(0, (P.castT || 0) - dt); P.dashCd = Math.max(0, (P.dashCd || 0) - dt);
  // input
  if (press.swap) swapTo((G.cur + 1) % G.team.length);
  if (press.atk) attack();
  if (press.skill) skill();
  if (press.jump && !P.air) { P.vy = 9; P.air = true; snd("click"); }
  if (press.dash && P.dashCd <= 0) { P.dashT = 0.22; P.dashCd = 0.45; P.inv = 0.3; snd("slash"); }
  if (press.talk && nearNpc) talk(nearNpc);
  for (const k in press) delete press[k];
  // move relative to the camera
  let mx = (key.r ? 1 : 0) - (key.l ? 1 : 0), mz = (key.f ? 1 : 0) - (key.b ? 1 : 0);
  if (stick) { const dx = stick.x - stick.x0, dy = stick.y - stick.y0, l = Math.hypot(dx, dy); if (l > 10) { mx = dx / Math.max(l, 50); mz = -dy / Math.max(l, 50); } }
  const ml = Math.hypot(mx, mz); if (ml > 1) { mx /= ml; mz /= ml; }
  const fwdX = -Math.sin(camYaw), fwdZ = -Math.cos(camYaw), rX = Math.cos(camYaw), rZ = -Math.sin(camYaw);
  let vx = (fwdX * mz + rX * mx), vz = (fwdZ * mz + rZ * mx);
  const spd = P.dashT > 0 ? 22 : P.atkT > 0 || P.castT > 0 ? 1.2 : 8.5;
  if (P.dashT > 0) { P.dashT -= dt; if (Math.hypot(vx, vz) < 0.1) { vx = Math.sin(P.yaw); vz = Math.cos(P.yaw); } else { const l = Math.hypot(vx, vz); vx /= l; vz /= l; } fx("smoke", P.x, P.y + 0.8, P.z, 1.6, 0.25, { grow: 0.2 }); }
  if (Math.hypot(vx, vz) > 0.1 && P.atkT <= 0) P.yaw = Math.atan2(vx, vz);
  if (P.hurtT > 0) { vx = 0; vz = 0; }
  const kx = (P.kx || 0) * dt, kz = (P.kz || 0) * dt; P.kx = (P.kx || 0) * 0.85; P.kz = (P.kz || 0) * 0.85;
  const nx = P.x + vx * spd * dt + kx, nz = P.z + vz * spd * dt + kz;
  if (!blocked(nx, nz)) { P.x = nx; P.z = nz; } else if (!blocked(nx, P.z)) P.x = nx; else if (!blocked(P.x, nz)) P.z = nz;
  const gy = height(P.x, P.z); P.vy -= 24 * dt; P.y += P.vy * dt; if (P.y <= gy) { P.y = gy; P.vy = 0; P.air = false; }
  // attack hit window
  if (P.atkT > 0) {
    P.atkT -= dt; const k = 1 - P.atkT / P.atkDur;
    if (k > 0.3 && k < 0.7) for (const f of foes) if (!f.dead && !P.hit.has(f)) {
      const dx = f.x - P.x, dz = f.z - P.z, d = Math.hypot(dx, dz), fwd = (dx * Math.sin(P.yaw) + dz * Math.cos(P.yaw)) / (d || 1);
      if (d < HERO[id].range + (f.d.boss ? 1 : 0) && (fwd > 0.2 || P.combo === 3) && Math.abs(f.y - P.y) < 2.5) { P.hit.add(f); hitFoe(f, atkOf(id) * (P.combo === 3 ? 1.8 : 1), P.combo === 3 ? 6 : 2.5, P.combo === 3);
        fx(id === "kagari" ? "boom" : id === "shiden" ? "arc" : "slash", f.x, f.y + 1.3, f.z, P.combo === 3 ? 3.4 : 2.4, 0.3); }
    }
    if (P.atkT <= 0) { P.comboT = 0.4; if (P.queued) { P.queued = false; attack(); } }
  }
  // out of combat the party slowly heals
  regenT += dt; if (regenT > 1) { regenT = 0; const near = foes.some(f => !f.dead && Math.hypot(f.x - P.x, f.z - P.z) < 25); if (!near) { for (const t of G.team) G.hp[t] = Math.min(maxHp(t), G.hp[t] + 2); renderTeam(); } }
  // crystals
  for (const c of crystals) if (!G.crystals.includes(c.i)) { c.m.rotation.y += dt * 2; if (Math.hypot(c.x - P.x, c.z - P.z) < 1.8) { G.crystals.push(c.i); c.m.visible = false; G.bonus += 15; healAll(); toast(`Ki crystal found (${G.crystals.length}/${CRYSTALS.length}): +15 max HP`); snd("star"); updateQuest(); save(); } }
  // talk prompt
  nearNpc = null; for (const n of npcs) if (n.R.root.visible && Math.hypot(n.x - P.x, n.z - P.z) < 3.2) nearNpc = n;
  $("#bTalk").hidden = !nearNpc;
  // enemies
  for (const f of foes) updateFoe(f, dt);
  // rig
  R.root.position.set(P.x, P.y, P.z); R.root.rotation.y = P.yaw;
  const st = P.hurtT > 0 ? "hurt" : P.castT > 0 ? "cast" : P.atkT > 0 ? "atk" : P.air ? "jump" : Math.hypot(vx, vz) > 0.1 ? "run" : "idle";
  P.t += dt; pose(R, st, P.t, P.atkT > 0 ? 1 - P.atkT / P.atkDur : 0);
  ring.position.set(P.x, gy + 0.05, P.z);
}
let nearNpc = null;
function updateFoe(f, dt) {
  const d = f.d, R = f.R;
  if (f.dead) { f.deadT += dt; R.root.position.y = f.y - f.deadT * 1.2; R.root.rotation.z = Math.min(1.5, f.deadT * 3); if (f.deadT > 1.2) { R.root.visible = false; } return; }
  f.t += dt; const dx = P.x - f.x, dz = P.z - f.z, dist = Math.hypot(dx, dz);
  if (f.burn > 0) { f.burn -= dt; f.burnT = (f.burnT || 0) + dt; if (f.burnT > 0.6) { f.burnT = 0; f.hp -= 4; num(f.x, f.y + 2.4, f.z, 4, "#ff9a4a"); if (f.hp <= 0) killFoe(f); } }
  f.x += f.vx * dt; f.z += f.vz * dt; f.vx *= 0.85; f.vz *= 0.85;
  let st = "idle";
  if (f.hurtT > 0) { f.hurtT -= dt; st = "hurt"; }
  else if (f.stunT > 0) { f.stunT -= dt; st = "hurt"; }
  else if (f.wind > 0) { f.wind -= dt; st = "wind"; if (f.wind <= 0) strike(f, dist); }
  else {
    f.cd -= dt;
    const aggro = dist < (d.boss ? 30 : 16) && !G.talking;
    if (aggro) {
      f.yaw = Math.atan2(dx, dz);
      if (d.blink && f.cd <= 0 && dist > 6 && Math.random() < 0.03) { fx("smoke", f.x, f.y + 1, f.z, 3, 0.4); f.x = P.x - Math.sin(P.yaw) * 2; f.z = P.z - Math.cos(P.yaw) * 2; fx("smoke", f.x, f.y + 1, f.z, 3, 0.4); f.wind = d.wind; snd("bolt"); }
      else if (dist > d.reach * 0.85) { const nx = f.x + dx / dist * d.spd * dt, nz = f.z + dz / dist * d.spd * dt; if (!blocked(nx, nz)) { f.x = nx; f.z = nz; } st = "run"; }
      else if (f.cd <= 0) { f.wind = d.wind; snd("click"); }
    } else { // wander near home
      if (Math.hypot(f.tx - f.x, f.tz - f.z) < 0.5) { f.wander -= dt; if (f.wander <= 0) { f.tx = f.hx + rnd(-6, 6); f.tz = f.hz + rnd(-6, 6); f.wander = rnd(1, 4); } }
      else { const ex = f.tx - f.x, ez = f.tz - f.z, l = Math.hypot(ex, ez), nx = f.x + ex / l * 2 * dt, nz = f.z + ez / l * 2 * dt; if (!blocked(nx, nz)) { f.x = nx; f.z = nz; f.yaw = Math.atan2(ex, ez); st = "run"; } else { f.tx = f.x; f.tz = f.z; } }
    }
  }
  f.y = height(f.x, f.z);
  R.root.position.set(f.x, f.y, f.z); R.root.rotation.y = f.yaw; pose(R, st, f.t, st === "atk" ? f.atkK || 0 : 0);
  if (f.flashT > 0) f.flashT -= dt;
  // red glow while winding up an attack
  R.root.traverse && f.wind > 0 !== !!f.glow && setGlow(f, f.wind > 0);
  f.bar.position.set(f.x, f.y + (d.boss ? 4.2 : f.d.look === "hound" ? 2 : 3), f.z); f.bar.material.map = barTex(Math.max(0, f.hp / f.max)); f.bar.visible = dist < 30;
}
function setGlow(f, on) { f.glow = on; f.R.root.traverse(m => { if (m.isMesh && m.material !== OUTLINE && m.material.emissive) { if (on) { m.userData.mat = m.userData.mat || m.material; m.material = m.material.clone(); m.material.emissive = new THREE.Color(0xff2a1a); m.material.emissiveIntensity = 0.3; } else if (m.userData.mat) m.material = m.userData.mat; } }); }
function strike(f, dist) {
  const d = f.d; f.cd = rnd(d.cd[0], d.cd[1]); snd(d.heavy ? "taiko" : "slash");
  if (d.slam && Math.random() < 0.4) { fx("quake", f.x, f.y + 0.5, f.z, 9, 0.5); shake = 0.4; if (dist < 7) hurtHero(Math.round(d.dmg * 1.2 * f.dmgMul), f); return; }
  const fwdX = Math.sin(f.yaw), fwdZ = Math.cos(f.yaw); fx(d.look === "robot" ? "fist" : "slash", f.x + fwdX * 1.6, f.y + 1.3, f.z + fwdZ * 1.6, d.boss ? 4.5 : 2.6, 0.3);
  if (dist < d.reach + 0.6) hurtHero(Math.round(d.dmg * f.dmgMul), f);
}

// ---------------------------------------------------------------- camera + minimap + loop
function updateCamera(dt) {
  const tx = P.x, ty = P.y + 1.6, tz = P.z, dist = 8.5;
  const cxp = tx + Math.sin(camYaw) * Math.cos(camPitch) * dist, czp = tz + Math.cos(camYaw) * Math.cos(camPitch) * dist;
  let cyp = ty + Math.sin(camPitch) * dist; cyp = Math.max(cyp, height(cxp, czp) + 1);
  camera.position.lerp(new THREE.Vector3(cxp, cyp, czp), Math.min(1, dt * 10));
  if (shake > 0) { camera.position.x += rnd(-shake, shake) * 0.5; camera.position.y += rnd(-shake, shake) * 0.5; shake = Math.max(0, shake - dt); }
  camera.lookAt(tx, ty, tz);
  sun.position.set(P.x + 40, P.y + 70, P.z + 25); sun.target.position.set(P.x, P.y, P.z);
}
const mini = $("#mini").getContext("2d");
function drawMini() {
  const s = 220 / (WORLD * 2), m = mini; m.clearRect(0, 0, 220, 220); m.fillStyle = "rgba(20,24,18,.65)"; m.beginPath(); m.arc(110, 110, 108, 0, 7); m.fill();
  m.save(); m.beginPath(); m.arc(110, 110, 106, 0, 7); m.clip(); m.translate(110, 110); m.rotate(camYaw - Math.PI); m.translate(-P.x * s * 2.2, -P.z * s * 2.2);
  const Z = s * 2.2; m.strokeStyle = "rgba(201,164,110,.8)"; m.lineWidth = 3; for (const r of ROADS) { m.beginPath(); r.forEach(([x, z], i) => i ? m.lineTo(x * Z, z * Z) : m.moveTo(x * Z, z * Z)); m.stroke(); }
  m.fillStyle = "rgba(79,159,208,.8)"; m.beginPath(); m.arc(-85 * Z, -40 * Z, 28 * Z, 0, 7); m.fill();
  for (const [k, [x, z, r]] of Object.entries(PLACES)) if (k !== "lake") { m.fillStyle = "rgba(255,255,255,.18)"; m.beginPath(); m.arc(x * Z, z * Z, r * Z, 0, 7); m.fill(); }
  m.fillStyle = "#ff5a4a"; for (const f of foes) if (!f.dead) { m.fillRect(f.x * Z - 2, f.z * Z - 2, 4, 4); }
  m.fillStyle = "#8fd8ff"; for (const c of crystals) if (!G.crystals.includes(c.i) && Math.hypot(c.x - P.x, c.z - P.z) < 50) m.fillRect(c.x * Z - 3, c.z * Z - 3, 6, 6);
  const q = quest().at; if (q) { m.fillStyle = "#ffd76a"; m.beginPath(); m.arc(q[0] * Z, q[1] * Z, 6, 0, 7); m.fill(); }
  m.restore();
  m.fillStyle = "#fff"; m.beginPath(); m.moveTo(110, 101); m.lineTo(116, 117); m.lineTo(110, 113); m.lineTo(104, 117); m.closePath(); m.save(); m.translate(110, 110); m.rotate(-(P.yaw - camYaw + Math.PI) + Math.PI); m.translate(-110, -110); m.fill(); m.restore();
}
function frame(now) {
  let dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (hitstop > 0) { hitstop -= dt; dt *= 0.1; } if (slow > 0) { slow -= dt; dt *= 0.35; }
  if (G) {
    update(dt); updateCamera(dt);
    for (const e of fxs) { e.t += dt; const k = e.t / e.dur; e.s.material.opacity = k < 0.2 ? k / 0.2 : Math.max(0, 1 - (k - 0.2) / 0.8); const sc = e.size * (1 + k * e.grow); e.s.scale.set(sc, sc, 1); if (k >= 1) { scene.remove(e.s); e.s.material.dispose(); } }
    for (let i = fxs.length - 1; i >= 0; i--) if (fxs[i].t >= fxs[i].dur) fxs.splice(i, 1);
    for (const n of nums) { n.t += dt; n.s.position.y += dt * 1.5; n.s.material.opacity = 1 - Math.max(0, n.t - 0.5) / 0.4; if (n.t > 0.9) { scene.remove(n.s); n.s.material.map.dispose(); n.s.material.dispose(); } }
    for (let i = nums.length - 1; i >= 0; i--) if (nums[i].t > 0.9) nums.splice(i, 1);
    const q = quest().at; marker.visible = !!q; if (q) { marker.position.set(q[0], height(q[0], q[1]) + 5 + Math.sin(now / 300) * 0.4, q[1]); marker.rotation.y += dt * 2; }
    for (const n of npcs) if (n.R.root.visible) pose(n.R, "idle", now / 1000 + n.x, 0);
    if (stick) { stickEl.style.display = "block"; stickEl.style.left = stick.x0 + "px"; stickEl.style.top = stick.y0 + "px"; const dx = clamp(stick.x - stick.x0, -40, 40), dy = clamp(stick.y - stick.y0, -40, 40); stickEl.firstChild.style.transform = `translate(${dx}px,${dy}px)`; } else stickEl.style.display = "none";
    if ((frame.n = (frame.n || 0) + 1) % 4 === 0) { drawMini(); $("#bSkill").classList.toggle("dim", G.ki[curId()] < 30); }
  }
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}

// ---------------------------------------------------------------- start
function card(html) { $("#card").innerHTML = html; $("#card").hidden = false; }
function title() {
  const has = !!load();
  card(`<div class="ttl"><small>Last Clan</small><h1>Open World</h1><p>Explore the land around Kasumi Village, take on quests and fight in real time with Miku, Kagari and Shiden.</p>
    <p class="help">Left side: drag to move. Right side: drag to turn the camera. Tap Attack for a 3-hit combo, Dash to dodge, Skill when Ki is ready.</p>
    ${has ? `<button data-c="go">Continue</button>` : ""}<button data-c="new" class="${has ? "ghost" : ""}">New game</button></div>`);
}
$("#card").addEventListener("click", async e => {
  const b = e.target.closest("button"); if (!b) return; sndInit();
  if (b.dataset.c === "new" && load() && !confirm("Start over? Your saved journey will be lost.")) return;
  G = b.dataset.c === "go" ? load() : newGame(); for (const id of G.team) { if (!(G.hp[id] > 1)) G.hp[id] = maxHp(id); G.ki[id] ??= 0; }
  $("#card").hidden = true; $("#ui").hidden = false; P.x = G.x; P.z = G.z; P.y = height(P.x, P.z); camYaw = 0;
  for (const c of crystals) c.m.visible = !G.crystals.includes(c.i);
  showHero(); refreshNpcs(); spawnGroups(); renderTeam(); updateQuest();
  if (b.dataset.c === "new") await say([[null, "The world ended in fire and steel. Kasumi Village hides in the green hills, far from the ruins."], ["miku", "The Elder sent for me. Something is wrong."]]);
});
setInterval(() => { if (G) { G.x = P.x; G.z = P.z; } }, 1000);
// world-feeling: a few sakura petals drifting near the camera
{
  const n = 120, geo = new THREE.BufferGeometry(), pos = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) pos[i] = rnd(-20, 20);
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const petals = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffc0d4, size: 0.15 })); scene.add(petals);
  setInterval(() => { if (!G) return; petals.position.set(P.x, P.y + 6, P.z); petals.rotation.y += 0.02; }, 50);
}
window.DBG = { get G() { return G; }, P, foes, npcs, talk, update, height, hurtHero, quest, join, fx, key, press, cam: y => camYaw = y, get near() { return nearNpc; } };
requestAnimationFrame(frame);
title();
