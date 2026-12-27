// =====================================================================
//  ÇİZİM (ART) — Tüm görseller burada kodla çiziliyor.
//  Kendi çizimlerin gelince bu fonksiyonların yerine resimleri koyacağız.
// =====================================================================
const ART = (() => {
  const TAU = Math.PI * 2;
  function rr(c, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
    c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  function shade(hex, f) {
    const n = parseInt(hex.slice(1), 16), ch = [n >> 16, (n >> 8) & 255, n & 255];
    const m = v => Math.max(0, Math.min(255, Math.round(f < 1 ? v * f : v + (255 - v) * (f - 1))));
    return `rgb(${ch.map(m).join(",")})`;
  }
  function limb(c, x, y, a, len, w, col, end, endLen, tat) {
    c.save(); c.translate(x, y); c.rotate(a);
    c.fillStyle = col; rr(c, -w / 2, -w / 2, w, len + w / 2, w / 2); c.fill();
    if (tat) { c.strokeStyle = tat; c.lineWidth = 1.1; for (const k of [0.3, 0.5]) { c.beginPath(); c.moveTo(-w / 2, len * k); c.lineTo(w / 2, len * k + 2); c.stroke(); } }
    if (end) { const el = endLen || 5; c.fillStyle = end; rr(c, -w / 2 - 0.5, len - el, w + 1, el + w / 2, w / 2); c.fill(); }
    c.restore();
  }

  // ---- Karakter paletleri ----
  const PAL = {
    miku:   { skin: "#f1c7a5", hair: "#f7d65a", style: "pony", top: "#1e1e28", legs: "#f1c7a5", shorts: "#23232e", boots: "#15151c", arm: "#f1c7a5",
              crop: true, tattoo: "#2a2a3a", band: "#3a3f55", weapon: "katana", w: 14 },
    kagari: { skin: "#efc6a3", hair: "#4a1010", style: "long", top: "#9c1f1f", trim: "#f2c14e", legs: "#2b1a1a", boots: "#1a0f0f", arm: "#9c1f1f",
              weapon: "fan", w: 18 },
    iwao:   { skin: "#c99a78", hair: "#2b2b2b", style: "short", top: "#4f5964", legs: "#3a414a", boots: "#22262b", arm: "#7d8a97",
              mechArm: true, shieldBack: true, weapon: "mech", w: 22 },
    hotaru: { skin: "#f3d2b8", hair: "#1f3b40", hairTip: "#d6ff6a", style: "long", top: "#e3efe6", trim: "#8fd16a", legs: "#2d3b35", boots: "#1c2622",
              arm: "#f3d2b8", weapon: "orb", glow: "#d6ff6a", drones: true, w: 13 },
    shiden: { skin: "#e0b896", style: "hood", hood: "#4b2a7a", mask: "#1b1030", top: "#3a2260", legs: "#22163a", boots: "#140d22", arm: "#3a2260",
              cape: "#4b2a7a", weapon: "kunai", sparks: true, w: 15 },
    troop:  { skin: "#d9b08c", style: "hood", hood: "#1a1a1f", mask: "#1a1a1f", top: "#26262e", legs: "#1c1c22", boots: "#111111", arm: "#26262e",
              weapon: "katana", w: 13 },
    troopGun: { skin: "#d9b08c", style: "hood", hood: "#1d3a3a", mask: "#1a1a1f", top: "#24363a", legs: "#1c2426", boots: "#111111", arm: "#24363a",
              weapon: "gun", ranged: true, w: 13 },
    troopShield: { skin: "#d9b08c", style: "hood", hood: "#3a3a44", mask: "#1a1a1f", top: "#4a4f58", legs: "#2a2c32", boots: "#111111", arm: "#4a4f58",
              weapon: "shield", w: 16 },
    raider: { skin: "#c49a7a", hair: "#3b2a1a", style: "mohawk", top: "#6b4a2b", legs: "#3e3326", boots: "#2a2118", arm: "#c49a7a", weapon: "axe", w: 16 },
    sniper: { skin: "#c8a080", hair: "#2a2a2a", style: "goggles", top: "#4d5a3a", legs: "#38402c", boots: "#22271b", arm: "#4d5a3a", weapon: "gun", ranged: true, w: 14 },
    boss:   { skin: "#b88a6a", hair: "#111111", style: "oni", mask: "#c0262a", top: "#2b1515", legs: "#1e1010", boots: "#110909", arm: "#b88a6a",
              weapon: "cleaver", w: 22, cape: "#5a1010" },
    renji:   { skin: "#efc6a3", hair: "#2a3a5a", style: "short", top: "#2a4a6a", trim: "#9adfff", legs: "#1a2a3a", boots: "#10161e", arm: "#2a4a6a",
               cape: "#3a6a9a", weapon: "katana", w: 15 },
    yuki:    { skin: "#f6e0d0", hair: "#e8f4ff", style: "long", top: "#cfe6f5", trim: "#5ab8ff", legs: "#2a3a4a", boots: "#1a2430", arm: "#f6e0d0",
               weapon: "orb", glow: "#9adfff", ranged: true, w: 13 },
    goro:    { skin: "#c99a78", hair: "#7a3a1a", style: "short", top: "#6a4a2a", legs: "#3a2a1a", boots: "#201810", arm: "#8d99a6",
               mechArm: true, weapon: "mech", w: 22 },
    toxic:   { skin: "#8fb07a", hair: "#3a5a2a", style: "mohawk", top: "#4a5a2a", legs: "#2a3320", boots: "#1a2014", arm: "#8fb07a", weapon: "axe", w: 19 },
    shade:   { skin: "#d8b090", style: "hood", hood: "#2a1840", mask: "#120a1e", top: "#221432", legs: "#160e22", boots: "#0d0814", arm: "#221432",
               cape: "#2a1840", weapon: "kunai", ranged: true, w: 14 },
    warlord: { skin: "#9ab08a", hair: "#111111", style: "oni", mask: "#3a8a3a", top: "#1a2a15", legs: "#141e10", boots: "#0a0f08", arm: "#9ab08a",
               weapon: "cleaver", w: 22, cape: "#1a4a1a" },
    violet:  { skin: "#e0b896", style: "hood", hood: "#5a2a9a", mask: "#1b1030", top: "#3a1a6a", legs: "#22163a", boots: "#140d22", arm: "#3a1a6a",
               cape: "#6a2aaa", weapon: "katana", sparks: true, w: 18 },
  };
  PAL.kagari.ranged = true; PAL.hotaru.ranged = true; PAL.shiden.ranged = true;
  const SCALE = { miku: 1.12, colossus: 2.2, goro: 1.2, toxic: 1.15, warlord: 1.3, violet: 1.25, iwao: 1.2, boss: 1.45, troop: 0.75, troopGun: 0.75, troopShield: 0.8, robot: 1.15, oni: 1.35, mirror: 1.2, titan: 1.7, emperor: 1.5, orochi: 1.62 };

  function weapon(c, P, L, s) {
    const k = P.weapon;
    if (k === "katana") {
      c.fillStyle = "#2a1d14"; c.fillRect(-1.6, L - 4, 3.2, 9); c.fillStyle = "#c9a24a"; c.fillRect(-4, L + 4, 8, 2);
      c.fillStyle = "#dfe6ee"; c.beginPath(); c.moveTo(-1.5, L + 6); c.lineTo(1.8, L + 6); c.lineTo(1.2, L + 34); c.lineTo(-1.5, L + 38); c.closePath(); c.fill();
    } else if (k === "fan") {
      c.save(); c.translate(0, L + 2); c.fillStyle = "#c0262a"; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 16, Math.PI / 2 - 1.1, Math.PI / 2 + 1.1); c.closePath(); c.fill();
      c.strokeStyle = "#f2c14e"; c.lineWidth = 1; for (let i = -1.1; i <= 1.11; i += 0.44) { c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(Math.PI / 2 + i) * 16, Math.sin(Math.PI / 2 + i) * 16); c.stroke(); }
      if (s.atk >= 0) { c.fillStyle = "#ffb13b"; c.shadowColor = "#ff6a00"; c.shadowBlur = 12; c.beginPath(); c.arc(0, 18, 5 + Math.sin(s.t * 30) * 1.5, 0, TAU); c.fill(); c.shadowBlur = 0; }
      c.restore();
    } else if (k === "mech") {
      c.fillStyle = "#8d99a6"; rr(c, -7, L - 4, 14, 13, 4); c.fill(); c.fillStyle = "#3fe0d0"; c.fillRect(-2, L + 1, 4, 3);
    } else if (k === "kunai") {
      c.fillStyle = "#222"; c.fillRect(-1, L - 2, 2, 6); c.fillStyle = "#cfd6de"; c.beginPath(); c.moveTo(-2.5, L + 4); c.lineTo(2.5, L + 4); c.lineTo(0, L + 14); c.closePath(); c.fill();
    } else if (k === "axe") {
      c.fillStyle = "#5a3b22"; c.fillRect(-1.5, L - 6, 3, 26); c.fillStyle = "#9aa3ab"; c.beginPath(); c.moveTo(1, L + 12); c.lineTo(11, L + 8); c.lineTo(11, L + 22); c.lineTo(1, L + 19); c.closePath(); c.fill();
    } else if (k === "cleaver") {
      c.fillStyle = "#3a2618"; c.fillRect(-2, L - 6, 4, 12); c.fillStyle = "#8a9096"; rr(c, -3, L + 4, 14, 34, 3); c.fill(); c.fillStyle = "#7a2020"; c.fillRect(-3, L + 30, 14, 4);
    } else if (k === "gun") {
      c.fillStyle = "#2b2f33"; rr(c, -3, L - 6, 6, 32, 2); c.fill(); c.fillStyle = "#555b60"; c.fillRect(-5, L + 2, 3, 9); c.fillStyle = "#111"; c.fillRect(2, L + 4, 3, 6);
    } else if (k === "shield") {
      c.fillStyle = "#2a1d14"; c.fillRect(-1.5, L - 4, 3, 22); c.fillStyle = "#c9ccd2"; c.fillRect(-1, L + 16, 2, 8);
      c.fillStyle = "#6b7480"; rr(c, 2, L - 8, 9, 26, 3); c.fill(); c.strokeStyle = "#3fe0d0"; c.lineWidth = 1.2; c.beginPath(); c.moveTo(6.5, L - 4); c.lineTo(6.5, L + 14); c.stroke();
    } else if (k === "orb") {
      c.fillStyle = P.glow; c.shadowColor = P.glow; c.shadowBlur = 14; c.beginPath(); c.arc(0, L + 3, 4.5 + Math.sin(s.t * 6), 0, TAU); c.fill(); c.shadowBlur = 0;
    }
  }

  function hairBack(c, P, hx, hy, r, t) {
    const sway = Math.sin(t * 3) * 2;
    if (P.style === "pony") {
      c.strokeStyle = P.hair; c.lineWidth = 7; c.lineCap = "round";
      c.beginPath(); c.moveTo(hx - r + 4, hy - 7); c.quadraticCurveTo(hx - r - 12, hy + sway, hx - r - 7 + sway, hy + 18); c.stroke();
    } else if (P.style === "long") {
      c.fillStyle = P.hair; c.beginPath(); c.moveTo(hx - 2, hy - r + 1);
      c.quadraticCurveTo(hx - r - 9, hy, hx - r - 6 + sway, hy + 30); c.lineTo(hx - r + 7 + sway, hy + 31); c.quadraticCurveTo(hx - 2, hy + 12, hx + 3, hy - 4); c.closePath(); c.fill();
      if (P.hairTip) { c.fillStyle = P.hairTip; c.shadowColor = P.hairTip; c.shadowBlur = 10; c.beginPath(); c.ellipse(hx - r + 1 + sway, hy + 30, 7, 3, 0, 0, TAU); c.fill(); c.shadowBlur = 0; }
    } else if (P.style === "hood") {
      c.fillStyle = P.hood; c.beginPath(); c.arc(hx - 1, hy, r + 3, 0, TAU); c.fill();
    } else if (P.style === "oni") {
      c.fillStyle = P.hair; c.beginPath(); c.arc(hx - 2, hy, r + 3, 0, TAU); c.fill();
    }
  }
  function hairFront(c, P, hx, hy, r, t) {
    const st = P.style;
    if (st === "pony" || st === "long" || st === "short" || st === "goggles") {
      c.fillStyle = P.hair; c.beginPath();
      const ext = st === "short" ? 0.5 : 1.5;
      c.arc(hx, hy, r + ext, Math.PI * 0.95, Math.PI * 2.05);
      if (st !== "short") { c.quadraticCurveTo(hx + r - 2, hy - 3, hx + 5, hy - 5); c.lineTo(hx + 2, hy - 1); c.lineTo(hx - 2, hy - 5); c.quadraticCurveTo(hx - r, hy - 4, hx - r - 1, hy + 4); }
      c.closePath(); c.fill();
      if (st === "long") { c.fillRect(hx - r - 1, hy - 4, 5, 16); }
      if (st === "goggles") { c.fillStyle = "#222"; c.fillRect(hx - r, hy - 4, r * 2, 3); c.fillStyle = "#7fd3ff"; c.beginPath(); c.arc(hx + 7, hy - 1, 3.5, 0, TAU); c.fill(); }
    } else if (st === "mohawk") {
      c.fillStyle = P.hair; c.beginPath(); c.moveTo(hx - 6, hy - r + 2);
      for (let i = 0; i < 5; i++) { c.lineTo(hx - 5 + i * 3, hy - r - 7); c.lineTo(hx - 3 + i * 3, hy - r + 1); }
      c.closePath(); c.fill();
    } else if (st === "hood") {
      c.fillStyle = P.hood; c.beginPath(); c.arc(hx, hy, r + 3, Math.PI * 0.9, Math.PI * 2.1); c.arc(hx + 2, hy + 1, r - 2, Math.PI * 1.95, Math.PI * 1.05, true); c.closePath(); c.fill();
      c.fillStyle = P.mask; c.beginPath(); c.arc(hx + 1, hy + 1, r, 0.02 * Math.PI, 0.98 * Math.PI); c.closePath(); c.fill();
    } else if (st === "oni") {
      c.fillStyle = P.mask; c.beginPath(); c.arc(hx + 1, hy, r + 0.5, 0, TAU); c.fill();
      c.fillStyle = "#f2e6c8"; c.beginPath(); c.moveTo(hx - 5, hy - r + 2); c.lineTo(hx - 8, hy - r - 9); c.lineTo(hx - 1, hy - r + 1); c.fill();
      c.beginPath(); c.moveTo(hx + 5, hy - r + 2); c.lineTo(hx + 9, hy - r - 9); c.lineTo(hx + 10, hy - r + 4); c.fill();
      c.fillStyle = "#ffd23a"; c.fillRect(hx + 3, hy - 3, 4, 2.5); c.fillRect(hx + 8, hy - 3, 3, 2.5);
      c.fillStyle = "#fff"; c.beginPath(); c.moveTo(hx + 3, hy + 5); c.lineTo(hx + 5, hy + 10); c.lineTo(hx + 7, hy + 5); c.fill();
    }
  }
  function headband(c, P, hx, hy, r, t) {
    const sway = Math.sin(t * 4) * 2;
    c.fillStyle = P.band;
    c.beginPath(); c.moveTo(hx - r + 1, hy - 6); c.lineTo(hx - r - 11, hy - 3 + sway); c.lineTo(hx - r - 10, hy + 1 + sway); c.lineTo(hx - r + 1, hy - 2); c.fill();
    c.save(); c.beginPath(); c.arc(hx, hy, r + 0.5, 0, TAU); c.clip();
    c.fillRect(hx - r - 1, hy - 8, r * 2 + 2, 4.5);
    c.beginPath(); c.moveTo(hx + 4, hy - 7); c.lineTo(hx + r + 2, hy - 7); c.lineTo(hx + r + 2, hy + 4); c.lineTo(hx + 6, hy + 5); c.closePath(); c.fill();
    c.restore();
    // klan sembolü: ay içinde bıçak
    c.strokeStyle = "#e8e2cf"; c.lineWidth = 1; c.beginPath(); c.arc(hx + 1, hy - 5.8, 2, 0.6, 5.6); c.stroke();
    c.beginPath(); c.moveTo(hx + 1, hy - 8); c.lineTo(hx + 1, hy - 3.6); c.stroke();
  }

  function humanoid(c, P, s) {
    const t = s.t || 0, walk = s.walk ? 1 : 0, ph = Math.sin(t * 11) * walk;
    const bob = walk ? -Math.abs(Math.sin(t * 11)) * 2 : Math.sin(t * 2.5) * 0.7;
    const W = P.w || 15, hip = -20, sh = -40, hx = 1, hy = -53, r = 11.5;
    const tat = P.tattoo ? (s.glow ? "#ffd76a" : P.tattoo) : null;
    c.save(); c.translate(0, bob);
    if (P.cape) { c.fillStyle = P.cape; c.beginPath(); c.moveTo(-W / 2 + 1, sh + 1); c.quadraticCurveTo(-W / 2 - 10 - ph * 3, hip, -W / 2 - 7 - ph * 4, hip + 14); c.lineTo(W / 2 - 4, hip + 6); c.lineTo(W / 2 - 2, sh + 2); c.closePath(); c.fill(); }
    hairBack(c, P, hx, hy, r, t);
    limb(c, -2, sh + 3, 0.3 + ph * 0.5, 16, 5.5, shade(P.arm, 0.75), null, 0, P.arm === P.skin ? tat : null);
    if (P.shieldBack) { c.fillStyle = "#5d6873"; c.beginPath(); c.arc(-9, sh + 14, 11, 0, TAU); c.fill(); c.strokeStyle = "#3fe0d0"; c.lineWidth = 1.5; c.beginPath(); c.arc(-9, sh + 14, 7, 0, TAU); c.stroke(); }
    limb(c, -3, hip, ph * 0.6, 20, 6.5, shade(P.legs, 0.8), P.boots, 7, P.legs === P.skin ? tat : null);
    limb(c, 3, hip, -ph * 0.6, 20, 6.5, P.legs, P.boots, 7, P.legs === P.skin ? tat : null);
    if (P.crop) {
      c.fillStyle = P.top; rr(c, -W / 2, sh, W, 10, 4); c.fill();
      c.fillStyle = P.skin; c.fillRect(-W / 2 + 1, sh + 9, W - 2, hip - sh - 12);
      c.fillStyle = P.shorts; rr(c, -W / 2, hip - 4, W, 9, 3); c.fill();
      if (tat) { c.strokeStyle = tat; c.lineWidth = 1.2; if (s.glow) { c.shadowColor = tat; c.shadowBlur = 8; }
        c.beginPath(); c.moveTo(-3, sh + 11); c.quadraticCurveTo(3, sh + 14, -1, sh + 18); c.moveTo(3, sh + 11); c.lineTo(5, sh + 16); c.stroke(); c.shadowBlur = 0; }
    } else {
      c.fillStyle = P.top; rr(c, -W / 2, sh, W, hip - sh + 4, 4); c.fill();
      if (P.trim) { c.fillStyle = P.trim; c.fillRect(-1, sh, 2.5, hip - sh); c.fillRect(-W / 2, hip - 2, W, 2.5); }
    }
    c.fillStyle = P.skin; c.fillRect(-2, sh - 4, 5, 5);
    c.beginPath(); c.arc(hx, hy, r, 0, TAU); c.fill();
    c.strokeStyle = "#1c1416"; c.lineWidth = 0.9; c.stroke();
    if (P.style !== "oni") {
      const iris = (BUST[s.id] || {}).iris || P.iris || "#4a3a30";
      for (const ex of [hx + 3.6, hx + 8.8]) {
        c.fillStyle = "#fff"; c.beginPath(); c.ellipse(ex, hy + 1, 2.1, 2.7, 0, 0, TAU); c.fill();
        c.fillStyle = iris; c.beginPath(); c.ellipse(ex + 0.4, hy + 1.4, 1.5, 2.2, 0, 0, TAU); c.fill();
        c.fillStyle = "#140a0a"; c.beginPath(); c.ellipse(ex + 0.4, hy + 1.6, 0.7, 1.1, 0, 0, TAU); c.fill();
        c.fillStyle = "#fff"; c.beginPath(); c.arc(ex - 0.3, hy + 0.2, 0.6, 0, TAU); c.fill();
        c.strokeStyle = "#1c1416"; c.lineWidth = 0.9; c.beginPath(); c.moveTo(ex - 2.2, hy - 0.6); c.quadraticCurveTo(ex, hy - 2.4, ex + 2.4, hy - 0.8); c.stroke();
      }
      if (P.style !== "hood") { c.strokeStyle = "#8a4a3e"; c.lineWidth = 0.8; c.beginPath(); c.moveTo(hx + 5, hy + 7); c.quadraticCurveTo(hx + 6.5, hy + 8, hx + 8, hy + 6.8); c.stroke(); }
    }
    hairFront(c, P, hx, hy, r, t);
    if (P.band) headband(c, P, hx, hy, r, t);
    let a;
    if (s.atk >= 0) a = P.ranged ? -0.6 - Math.sin(s.atk * Math.PI) * 1.0 : (0.8 + s.atk * 1.0) * Math.PI;
    else a = -0.35 - ph * 0.5;
    c.save(); c.translate(3, sh + 3); c.rotate(a);
    const L = 16, aw = P.mechArm ? 9 : 6;
    c.fillStyle = P.arm; rr(c, -aw / 2, -3, aw, L + 5, 3); c.fill();
    if (P.mechArm) { c.fillStyle = "#3fe0d0"; c.fillRect(-1, 3, 2, 8); }
    if (tat && P.arm === P.skin) { c.strokeStyle = tat; c.lineWidth = 1.1; for (const y of [4, 8]) { c.beginPath(); c.moveTo(-3, y); c.lineTo(3, y + 2); c.stroke(); } }
    if (!P.mechArm) { c.fillStyle = P.skin; c.beginPath(); c.arc(0, L, 3, 0, TAU); c.fill(); }
    weapon(c, P, L, s);
    c.restore();
    if (P.drones) for (let i = 0; i < 3; i++) {
      const an = t * 2.5 + i * TAU / 3, x = Math.cos(an) * 20, y = -46 + Math.sin(an) * 7;
      c.fillStyle = "#d6ff6a"; c.shadowColor = "#d6ff6a"; c.shadowBlur = 10; c.beginPath(); c.arc(x, y, 2.4, 0, TAU); c.fill(); c.shadowBlur = 0;
    }
    if (P.sparks && Math.sin(t * 7) > 0.85) {
      c.strokeStyle = "#c79bff"; c.lineWidth = 1.2; c.beginPath(); c.moveTo(8, -30); c.lineTo(12, -26); c.lineTo(9, -24); c.lineTo(14, -19); c.stroke();
    }
    c.restore();
  }

  function dog(c, s) {
    const t = s.t || 0, ph = Math.sin(t * 14) * (s.walk ? 1 : 0), lunge = s.atk >= 0 ? Math.sin(s.atk * Math.PI) * 8 : 0;
    c.save(); c.translate(lunge, 0);
    for (const [x, k] of [[-12, 1], [-7, -1], [8, -1], [13, 1]]) limb(c, x, -14, ph * 0.6 * k, 13, 4.5, k > 0 ? "#4e4136" : "#6b5a4a");
    c.fillStyle = "#6b5a4a"; c.beginPath(); c.ellipse(0, -18, 18, 9, 0, 0, TAU); c.fill();
    c.fillStyle = "#7a3a8a"; for (let i = -10; i <= 6; i += 5) { c.beginPath(); c.moveTo(i, -25); c.lineTo(i + 2, -32); c.lineTo(i + 4, -25); c.fill(); }
    c.strokeStyle = "#6b5a4a"; c.lineWidth = 3; c.beginPath(); c.moveTo(-17, -20); c.quadraticCurveTo(-26, -24 + ph * 3, -28, -30); c.stroke();
    c.fillStyle = "#7a6756"; c.beginPath(); c.arc(18, -24, 8, 0, TAU); c.fill(); c.fillRect(20, -25, 11, 6);
    c.fillStyle = "#ff3b3b"; c.shadowColor = "#ff3b3b"; c.shadowBlur = 6; c.beginPath(); c.arc(21, -27, 1.8, 0, TAU); c.fill(); c.shadowBlur = 0;
    if (s.atk >= 0) { c.fillStyle = "#fff"; c.fillRect(24, -19, 6, 2); }
    c.restore();
  }
  function robot(c, s) {
    const t = s.t || 0, bob = Math.sin(t * 3) * 0.8, rec = s.atk >= 0 ? Math.sin(s.atk * Math.PI) * 6 : 0;
    c.fillStyle = "#26231f"; rr(c, -15, -9, 30, 9, 4); c.fill();
    c.fillStyle = "#3a3630"; for (let i = -11; i <= 11; i += 7) { c.beginPath(); c.arc(i + ((t * 20) % 7) * (s.walk ? 1 : 0) * 0, -4, 3, 0, TAU); c.fill(); }
    c.save(); c.translate(0, bob);
    c.fillStyle = "#8a5a3a"; rr(c, -12, -38, 24, 30, 4); c.fill();
    c.fillStyle = "#6a3f26"; c.fillRect(-10, -20, 7, 5); c.fillRect(4, -32, 5, 4);
    c.fillStyle = "#c9c2b8"; for (const [x, y] of [[-9, -35], [9, -35], [-9, -12], [9, -12]]) { c.beginPath(); c.arc(x, y, 1.2, 0, TAU); c.fill(); }
    c.fillStyle = "#6f6a60"; rr(c, -8, -50, 16, 12, 3); c.fill();
    c.fillStyle = "#ff4a2a"; c.shadowColor = "#ff4a2a"; c.shadowBlur = 8; c.fillRect(-2, -46, 9, 3); c.shadowBlur = 0;
    c.strokeStyle = "#6f6a60"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-4, -50); c.lineTo(-6, -58); c.stroke();
    c.fillStyle = Math.sin(t * 5) > 0 ? "#ff4a2a" : "#552"; c.beginPath(); c.arc(-6, -59, 1.6, 0, TAU); c.fill();
    c.fillStyle = "#5c5650"; rr(c, 6 - rec, -30, 18, 7, 3); c.fill(); c.fillStyle = "#222"; c.fillRect(22 - rec, -29, 3, 5);
    c.restore();
  }

  // painted art (art/<id>.png, feet at the bottom): [where the feet sit across the image, drawn height]
  const SPRITE = { miku: [0.52, 70], kagari: [0.38, 70], iwao: [0.35, 70], hotaru: [0.44, 70], shiden: [0.38, 70], renji: [0.65, 70], yuki: [0.56, 70], goro: [0.43, 70],
    raider: [0.37, 70], dog: [0.55, 54], robot: [0.47, 68], sniper: [0.41, 84], boss: [0.47, 70], toxic: [0.45, 70],
    shade: [0.43, 70], warlord: [0.42, 64], violet: [0.32, 60], colossus: [0.53, 70], fang: [0.26, 70], oni: [0.44, 70], mirror: [0.5, 70], emperor: [0.35, 70], orochi: [0.44, 70], frost: [0.41, 70], ash: [0.5, 70] }, IMG = {};
  const FACE = { miku: 1, kagari: 1, iwao: 1, hotaru: 1, shiden: 1, renji: 1, yuki: 1, goro: 1, boss: 1, warlord: 1, violet: 1, colossus: 1, fang: 1, raider: 1, dog: 1, robot: 1, sniper: 1, toxic: 1, shade: 1, oni: 1, mirror: 1, emperor: 1, orochi: 1, frost: 1, ash: 1 };
  const BG = {}; for (const k of ["waste", "valley", "snow", "ash", "arena"]) { BG[k] = new Image(); BG[k].src = `art/bg-${k}.jpg`; }
  const BIMG = {}; for (const k of ["hq", "scrap", "food", "reactor", "barracks", "dojo", "lab"]) { BIMG[k] = new Image(); BIMG[k].src = `art/b-${k}.webp`; }
  // chibi heroes for the village (art/c-<id>): waddle walk, gentle idle breathing
  const CHIBI = {}; for (const k of ["miku", "kagari", "iwao", "hotaru", "shiden", "renji", "yuki", "goro"]) { CHIBI[k] = new Image(); CHIBI[k].src = `art/c-${k}.webp`; }
  function chibi(c, k, s) {
    const im = CHIBI[k]; if (!im || !im.complete || !im.naturalWidth) return false;
    const H = 58, W = H * im.naturalWidth / im.naturalHeight, t = s.t || 0, w = s.walk ? Math.sin(t * 12) : 0;
    c.save(); c.translate(0, s.walk ? -Math.abs(w) * 3 : 0); c.rotate(w * 0.12);
    c.scale(1 + (s.walk ? 0 : Math.sin(t * 3) * 0.015), 1 + (s.walk ? Math.abs(w) * 0.04 : Math.sin(t * 3) * 0.025));
    c.drawImage(im, -W / 2, -H, W, H); c.restore(); return true;
  }
  for (const id in SPRITE) { IMG[id] = new Image(); IMG[id].src = `art/${id}.webp`; }
  // battle poses (art/<id>-<pose>): [foot anchor x, height vs the standing sprite]
  const POSE = {
    miku:   { atk: [0.44, 0.84], hurt: [0.6, 0.9],   ult: [0.48, 1.04], win: [0.47, 1],
      crouch: [0.58, 0.68], run: [0.57, 0.71], rise: [0.35, 1.06], spin: [0.39, 0.88], dive: [0.5, 0.95], land: [0.39, 0.68], sheath: [0.46, 1], leap: [0.5, 0.82] },
    kagari: { atk: [0.47, 0.9],  hurt: [0.5, 0.95],  ult: [0.47, 1.08], win: [0.5, 1] },
    iwao:   { atk: [0.41, 1.16], hurt: [0.48, 0.98], ult: [0.48, 1.04], win: [0.5, 1],
      charge: [0.5, 0.79], bash: [0.5, 0.86], lift: [0.48, 1.36], smash: [0.48, 0.65] },
    hotaru: { atk: [0.48, 0.99], hurt: [0.55, 0.96], ult: [0.51, 1],    win: [0.47, 1] },
    shiden: { atk: [0.48, 0.83], hurt: [0.46, 0.85], ult: [0.54, 1.34], win: [0.45, 1],
      throw: [0.48, 0.85], crouch: [0.53, 0.59], rise: [0.42, 1.41], done: [0.56, 0.73] },
    renji:  { atk: [0.48, 0.84], hurt: [0.5, 0.88],  ult: [0.5, 1.02],  win: [0.5, 1],
      run: [0.5, 0.72], pass: [0.44, 0.69], wheel: [0.38, 0.81], land: [0.42, 0.66] },
    yuki:   { atk: [0.44, 0.95], hurt: [0.54, 0.92], ult: [0.51, 1.17], win: [0.5, 1],
      glide: [0.5, 0.74], twirl: [0.48, 1.08], aim: [0.55, 1.15], cast: [0.55, 0.93] },
    goro:   { atk: [0.46, 0.88], hurt: [0.5, 0.91],  ult: [0.47, 0.92], win: [0.51, 1],
      jab: [0.44, 0.98], upper: [0.5, 1.43], wind: [0.5, 0.84], rocket: [0.42, 0.95] },
    orochi: { atk: [0.355, 0.983], hurt: [0.454, 1.006] },
  }, PIMG = {};
  for (const k in POSE) { PIMG[k] = {}; for (const p in POSE[k]) { PIMG[k][p] = new Image(); PIMG[k][p].src = `art/${k}-${p}.webp`; } }
  function sprite(c, kind, s) {
    const im = IMG[kind]; if (!im || !im.complete || !im.naturalWidth) return false;
    const [ax, H] = SPRITE[kind], iw = im.naturalWidth, ih = im.naturalHeight, W = H * iw / ih, t = s.t || 0, x0 = -W * ax;
    const pz = s.pose && POSE[kind]?.[s.pose], pim = pz && PIMG[kind][s.pose];
    if (pim && pim.complete && pim.naturalWidth) {   // a drawn pose replaces the lean/stretch tricks below
      const h = H * pz[1], w = h * pim.naturalWidth / pim.naturalHeight;
      c.save(); if (s.glow) { c.shadowColor = "#ffd76a"; c.shadowBlur = 14; }
      c.scale(1, 1 + Math.sin(t * 2.5) * 0.01); c.drawImage(pim, -w * pz[0], -h, w, h); c.restore(); return true;
    }
    // attack pose: lean into the dash, wind up back, snap forward, recover (-0.5 .. 1)
    const a = s.atk >= 0 ? Math.min(1, s.atk) : -1;
    const pose = a < 0 ? 0 : a < 0.3 ? 0.3 * a / 0.3 : a < 0.42 ? 0.3 - 0.8 * (a - 0.3) / 0.12 : a < 0.52 ? -0.5 + 1.5 * (a - 0.42) / 0.1 : 1 - (a - 0.52) / 0.48;
    const step = s.walk ? Math.sin(t * 10) : 0, bob = s.walk ? Math.abs(Math.cos(t * 10)) * 1.5 : 0, hit = Math.max(0, pose);
    c.save(); c.translate(pose * 9, -bob); c.rotate(pose * 0.17 + step * 0.03);
    c.scale(1 + hit * 0.07, 1 + Math.sin(t * 2.5) * 0.012 - hit * 0.04);
    if (a > 0.42 && a < 0.64) { const ga = c.globalAlpha; c.globalAlpha = ga * 0.28; c.drawImage(im, x0 - 12, -H, W, H); c.globalAlpha = ga * 0.12; c.drawImage(im, x0 - 26, -H, W, H); c.globalAlpha = ga; }
    if (s.glow) { c.shadowColor = "#ffd76a"; c.shadowBlur = 14; }
    if (step) {
      // walking: legs (lower part, split at the feet line) swing from the hip in opposite directions, body drawn over the seam
      const cut = 0.64, sy = ih * cut, sx = iw * ax, k = W / iw;
      for (const [sx0, sw, dir] of [[0, sx, 1], [sx, iw - sx, -1]]) {
        c.save(); c.translate(0, -H * (1 - cut)); c.rotate(step * 0.24 * dir); c.drawImage(im, sx0, sy, sw, ih - sy, x0 + sx0 * k, 0, sw * k, H * (1 - cut)); c.restore();
      }
      c.drawImage(im, 0, 0, iw, ih * (cut + 0.03), x0, -H, W, H * (cut + 0.03));
    } else c.drawImage(im, x0, -H, W, H);
    c.restore(); return true;
  }
  function unit(c, kind, s) {
    if (sprite(c, kind, s)) return;
    if (kind === "dog") return dog(c, s);
    if (kind === "robot" || kind === "colossus") return robot(c, s);
    humanoid(c, PAL[kind] || PAL.raider, Object.assign({ id: kind }, s));
  }


  // ---- Anime RPG portreleri (göğüs çekimi, 240x240) ----
  const OL = "#1c1416";
  const BUST = {
    miku:   { skin: "#f6d2b4", hair: "#f7d65a", dk: "#c9962a", iris: "#d0453a", style: "pony", fem: true, bg: "#5a3d12" },
    kagari: { skin: "#f3d3b6", hair: "#7a1a1a", dk: "#3e0a0a", iris: "#f2b233", style: "long", fem: false, bg: "#5a1712" },
    iwao:   { skin: "#d2a07c", hair: "#25272b", dk: "#0e0f11", iris: "#7d93a8", style: "spiky", fem: false, big: true, bg: "#2c363e" },
    hotaru: { skin: "#f7dfca", hair: "#21454b", dk: "#10282c", tip: "#d6ff6a", iris: "#8fe04a", style: "long", fem: true, bg: "#1d3a22" },
    shiden: { skin: "#e8c6a6", hair: "#d4d1e6", dk: "#8d89a8", iris: "#b07aff", style: "hood", fem: false, bg: "#2e1a4a" },
    renji:  { skin: "#f3d0b0", hair: "#2a3a5a", dk: "#121a2a", iris: "#7fd3ff", style: "spiky", fem: false, bg: "#1a2a3e" },
    yuki:   { skin: "#fbe6d8", hair: "#eef6ff", dk: "#9ab8d0", iris: "#5ab8ff", style: "long", fem: true, bg: "#1a3348" },
    goro:   { skin: "#c99a78", hair: "#8a4a1a", dk: "#4a2208", iris: "#ff9a3a", style: "spiky", fem: false, big: true, bg: "#3e2a14" },
    boss:   { skin: "#c09070", hair: "#141010", dk: "#000000", iris: "#ffd23a", style: "oni", fem: false, bg: "#4a0e0e" },
    fang:   { skin: "#b88466", hair: "#2a0a0a", dk: "#000000", iris: "#ff5a3a", style: "oni", fem: false, bg: "#2a0a14" },
  };
  function path(c, pts, close = true) { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); if (close) c.closePath(); }
  function fillLine(c, fill, lw = 2.2) { c.fillStyle = fill; c.fill(); c.strokeStyle = OL; c.lineWidth = lw; c.lineJoin = "round"; c.stroke(); }
  function animeEye(c, cx, cy, flip, Bd) {
    const ry = Bd.fem ? 9 : 7.5;
    c.save(); c.beginPath(); c.ellipse(cx, cy, 10.5, ry, 0, 0, TAU); c.fillStyle = "#fff"; c.fill(); c.clip();
    const g = c.createLinearGradient(cx, cy - 9, cx, cy + 9); g.addColorStop(0, shade(Bd.iris, 0.35)); g.addColorStop(0.6, Bd.iris); g.addColorStop(1, shade(Bd.iris, 1.45));
    c.fillStyle = g; c.beginPath(); c.ellipse(cx + flip * 1.5, cy + 1, 7, 9, 0, 0, TAU); c.fill();
    c.fillStyle = "#140a0a"; c.beginPath(); c.ellipse(cx + flip * 1.5, cy + 1.5, 3, 4.5, 0, 0, TAU); c.fill();
    c.fillStyle = "#fff"; c.beginPath(); c.arc(cx + flip * 1.5 - 2.5, cy - 3, 2.6, 0, TAU); c.fill(); c.beginPath(); c.arc(cx + flip * 1.5 + 2.5, cy + 4.5, 1.2, 0, TAU); c.fill();
    c.restore();
    c.strokeStyle = OL; c.lineCap = "round"; c.lineWidth = Bd.fem ? 3.4 : 2.8;
    c.beginPath(); c.moveTo(cx - flip * 10, cy - 1); c.quadraticCurveTo(cx, cy - ry - 4, cx + flip * 11.5, cy - 3); c.stroke();
    if (Bd.fem) { c.lineWidth = 2.2; c.beginPath(); c.moveTo(cx + flip * 10, cy - 4); c.lineTo(cx + flip * 15, cy - 8); c.stroke(); }
    c.lineWidth = 1; c.beginPath(); c.moveTo(cx - 7, cy + ry - 0.5); c.quadraticCurveTo(cx, cy + ry + 2, cx + 7, cy + ry - 1); c.stroke();
  }
  function bangs(c, Bd, tips) {
    c.beginPath(); c.moveTo(161, 112); c.bezierCurveTo(180, 16, 60, 16, 79, 112);
    for (const [x, y] of tips) c.lineTo(x, y);
    c.closePath(); fillLine(c, Bd.hair);
    c.strokeStyle = Bd.dk; c.lineWidth = 1.4;
    for (const [x, y] of tips.filter((_, i) => i % 2 === 1)) { c.beginPath(); c.moveTo(120 + (x - 120) * 0.4, 52); c.quadraticCurveTo(x, y - 30, x, y - 4); c.stroke(); }
    c.fillStyle = "#ffffff55"; c.beginPath(); c.ellipse(108, 58, 16, 4, -0.3, 0, TAU); c.fill();
  }
  const TIPS = [[82, 104], [90, 82], [96, 102], [104, 80], [112, 100], [120, 78], [128, 99], [137, 79], [144, 101], [152, 84], [158, 106]];
  function bust(c, id, t = 0) {
    const Bd = BUST[id]; if (!Bd) return false;
    const g = c.createRadialGradient(120, 90, 10, 120, 120, 170); g.addColorStop(0, shade(Bd.bg, 1.25)); g.addColorStop(1, shade(Bd.bg, 0.25));
    c.fillStyle = g; c.fillRect(0, 0, 240, 240);
    c.fillStyle = "#ffffff10"; for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(30 + i * 40, 40 + (i % 3) * 60, 2, 0, TAU); c.fill(); }
    c.lineJoin = "round"; c.lineCap = "round";
    // --- arka saç / başlık ---
    if (Bd.style === "long") {
      path(c, [[84, 70], [64, 140], [58, 240], [182, 240], [176, 140], [156, 70]]); fillLine(c, Bd.dk);
    } else if (Bd.style === "pony") {
      c.beginPath(); c.moveTo(140, 52); c.bezierCurveTo(210, 30, 230, 120, 196, 190); c.bezierCurveTo(204, 130, 186, 80, 150, 78); c.closePath(); fillLine(c, Bd.hair);
      c.strokeStyle = Bd.dk; c.lineWidth = 1.5; c.beginPath(); c.moveTo(160, 62); c.bezierCurveTo(200, 60, 210, 110, 198, 160); c.stroke();
      c.fillStyle = "#2c3248"; c.beginPath(); c.moveTo(82, 92); c.quadraticCurveTo(50, 96 + Math.sin(t * 3) * 4, 26, 124); c.lineTo(34, 130); c.quadraticCurveTo(56, 106, 84, 100); c.fill();
    } else if (Bd.style === "hood") {
      c.beginPath(); c.arc(120, 100, 74, Math.PI * 0.95, Math.PI * 2.05); c.lineTo(196, 240); c.lineTo(44, 240); c.closePath(); fillLine(c, "#4b2a7a");
    } else if (Bd.style === "oni") {
      path(c, [[76, 70], [56, 40], [70, 100], [44, 120], [78, 140], [162, 140], [196, 120], [170, 100], [184, 40], [164, 70]]); fillLine(c, Bd.hair);
    }
    // --- boyun ve omuzlar ---
    const W = Bd.big ? 1.18 : 1;
    path(c, [[108, 140], [132, 140], [134, 182], [106, 182]]); fillLine(c, Bd.skin, 2);
    c.fillStyle = shade(Bd.skin, 0.8); c.fillRect(108, 150, 24, 10);
    c.beginPath(); c.moveTo(120 - 100 * W, 240); c.bezierCurveTo(120 - 98 * W, 196, 120 - 60 * W, 176, 104, 174); c.lineTo(136, 174);
    c.bezierCurveTo(120 + 60 * W, 176, 120 + 98 * W, 196, 120 + 100 * W, 240); c.closePath();
    const outfit = { miku: Bd.skin, kagari: "#9c1f1f", iwao: "#4f5964", hotaru: "#e3efe6", shiden: "#3a2260", boss: "#2b1515" }[id];
    fillLine(c, outfit);
    if (id === "miku") {
      c.beginPath(); c.moveTo(76, 240); c.quadraticCurveTo(80, 206, 92, 200); c.quadraticCurveTo(120, 214, 148, 200); c.quadraticCurveTo(160, 206, 164, 240); c.closePath(); fillLine(c, "#1e1e28");
      c.strokeStyle = "#1e1e28"; c.lineWidth = 4; c.beginPath(); c.moveTo(96, 202); c.lineTo(104, 176); c.moveTo(144, 202); c.lineTo(136, 176); c.stroke();
      c.fillStyle = "#1e1e28"; c.fillRect(106, 160, 28, 5);
      c.strokeStyle = "#2a2a3a"; c.lineWidth = 2.2;
      for (const sx of [1, -1]) { const x0 = 120 + sx * 62; c.beginPath(); c.moveTo(x0, 188); c.quadraticCurveTo(x0 + sx * 10, 198, x0 + sx * 4, 210); c.moveTo(x0 + sx * 8, 186); c.quadraticCurveTo(x0 + sx * 18, 200, x0 + sx * 14, 214); c.moveTo(x0 - sx * 2, 214); c.lineTo(x0 + sx * 10, 224); c.stroke(); }
    } else if (id === "kagari") {
      path(c, [[104, 174], [120, 222], [136, 174]]); fillLine(c, "#f4ead6", 1.5);
      c.strokeStyle = "#f2c14e"; c.lineWidth = 4; c.beginPath(); c.moveTo(98, 176); c.lineTo(118, 236); c.moveTo(142, 176); c.lineTo(122, 236); c.stroke();
    } else if (id === "iwao") {
      c.beginPath(); c.ellipse(46, 206, 36, 26, -0.3, 0, TAU); fillLine(c, "#8d99a6");
      c.strokeStyle = "#5d6873"; c.lineWidth = 2; c.beginPath(); c.ellipse(46, 206, 24, 16, -0.3, 0, TAU); c.stroke();
      glowDot(c, 50, 204, 4, "#3fe0d0");
    } else if (id === "hotaru") {
      path(c, [[100, 176], [104, 146], [136, 146], [140, 176]]); fillLine(c, "#e3efe6", 1.8);
      c.strokeStyle = "#8fd16a"; c.lineWidth = 3; c.beginPath(); c.moveTo(120, 178); c.lineTo(120, 240); c.moveTo(102, 150); c.lineTo(138, 150); c.stroke();
    } else if (id === "shiden") {
      c.strokeStyle = "#a66bff"; c.lineWidth = 2; c.beginPath(); c.moveTo(70, 210); c.lineTo(84, 198); c.lineTo(80, 192); c.lineTo(94, 182); c.stroke();
    } else if (id === "boss") {
      for (const x of [70, 170]) { c.beginPath(); c.ellipse(x, 204, 30, 20, 0, 0, TAU); fillLine(c, "#5a1010"); }
    }
    // --- yüz ---
    const chin = Bd.fem ? 160 : Bd.big ? 156 : 158, cw = Bd.big ? 6 : 0;
    c.beginPath(); c.moveTo(84 - cw, 78);
    c.bezierCurveTo(82 - cw, 108, 88 - cw, 130, 104 - cw / 2, 148); c.quadraticCurveTo(120, chin + (Bd.fem ? 0 : -2), 136 + cw / 2, 148);
    c.bezierCurveTo(152 + cw, 130, 158 + cw, 108, 156 + cw, 78); c.bezierCurveTo(150, 36, 90, 36, 84 - cw, 78);
    fillLine(c, Bd.skin, 2.4);
    c.fillStyle = shade(Bd.skin, 0.88); c.beginPath(); c.ellipse(120, 82, 38, 10, 0, 0, TAU); c.fill();
    if (Bd.style === "oni") {
      c.beginPath(); c.moveTo(84, 78); c.bezierCurveTo(82, 108, 88, 130, 104, 148); c.quadraticCurveTo(120, 160, 136, 148); c.bezierCurveTo(152, 130, 158, 108, 156, 78); c.bezierCurveTo(150, 36, 90, 36, 84, 78);
      fillLine(c, "#c0262a", 2.4);
      path(c, [[92, 66], [70, 18], [106, 58]]); fillLine(c, "#f2e6c8"); path(c, [[148, 66], [170, 18], [134, 58]]); fillLine(c, "#f2e6c8");
      c.fillStyle = OL; path(c, [[94, 96], [116, 104], [94, 108]]); c.fill(); path(c, [[146, 96], [124, 104], [146, 108]]); c.fill();
      glowDot(c, 104, 104, 3.5, Bd.iris); glowDot(c, 136, 104, 3.5, Bd.iris);
      c.fillStyle = "#7a1010"; c.beginPath(); c.ellipse(120, 136, 16, 7, 0, 0, TAU); c.fill();
      c.fillStyle = "#fff"; for (const x of [108, 128]) { path(c, [[x, 132], [x + 4, 144], [x + 8, 132]]); c.fill(); }
      return true;
    }
    animeEye(c, 103, 112, -1, Bd); animeEye(c, 137, 112, 1, Bd);
    c.strokeStyle = shade(Bd.hair, 0.6); c.lineWidth = Bd.fem ? 2 : 3.2;
    const ang = id === "miku" || id === "iwao" ? 4 : 0;
    c.beginPath(); c.moveTo(92, 95 - ang * 0.2); c.quadraticCurveTo(102, 91, 112, 96 + ang * 0.5); c.moveTo(128, 96 + ang * 0.5); c.quadraticCurveTo(138, 91, 148, 95 - ang * 0.2); c.stroke();
    c.strokeStyle = shade(Bd.skin, 0.65); c.lineWidth = 1.3; c.beginPath(); c.moveTo(121, 124); c.lineTo(119, 130); c.lineTo(122, 130); c.stroke();
    if (Bd.fem) { c.fillStyle = "#ff8a8a40"; c.beginPath(); c.ellipse(98, 128, 8, 4, 0, 0, TAU); c.ellipse(142, 128, 8, 4, 0, 0, TAU); c.fill(); }
    c.strokeStyle = "#8a3a34"; c.lineWidth = 1.8; c.beginPath();
    if (id === "miku") { c.moveTo(113, 140); c.quadraticCurveTo(121, 141, 128, 136); }
    else if (id === "iwao") { c.moveTo(112, 140); c.lineTo(128, 140); }
    else if (id === "hotaru") { c.moveTo(113, 138); c.quadraticCurveTo(120, 144, 127, 138); }
    else { c.moveTo(114, 139); c.quadraticCurveTo(120, 142, 126, 139); }
    c.stroke();
    if (id === "iwao") {
      c.fillStyle = "#00000018"; c.beginPath(); c.moveTo(90, 128); c.quadraticCurveTo(120, 168, 150, 128); c.quadraticCurveTo(120, 152, 90, 128); c.fill();
      c.strokeStyle = "#b0605a"; c.lineWidth = 2; c.beginPath(); c.moveTo(142, 120); c.lineTo(152, 136); c.moveTo(144, 126); c.lineTo(150, 124); c.stroke();
    }
    // --- ön saç ve aksesuarlar ---
    if (Bd.style === "spiky") {
      c.beginPath(); c.moveTo(80, 96); for (const [x, y] of [[78, 50], [92, 64], [96, 28], [110, 54], [120, 20], [130, 52], [146, 26], [150, 62], [164, 48], [160, 96]]) c.lineTo(x, y);
      c.quadraticCurveTo(150, 72, 120, 74); c.quadraticCurveTo(92, 72, 80, 96); fillLine(c, Bd.hair);
    } else if (Bd.style === "hood") {
      c.beginPath(); c.moveTo(88, 96); c.quadraticCurveTo(96, 62, 120, 60); c.quadraticCurveTo(146, 62, 152, 96); c.lineTo(144, 88); c.lineTo(136, 100); c.lineTo(126, 86); c.lineTo(114, 100); c.lineTo(104, 86); c.lineTo(96, 102); c.closePath(); fillLine(c, Bd.hair);
      c.beginPath(); c.moveTo(84, 120); c.lineTo(156, 120); c.bezierCurveTo(152, 132, 146, 142, 136, 148); c.quadraticCurveTo(120, 160, 104, 148); c.bezierCurveTo(94, 142, 88, 132, 84, 120); fillLine(c, "#1b1030");
      c.strokeStyle = "#a66bff"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(92, 128); c.lineTo(148, 128); c.stroke(); glowDot(c, 120, 138, 2.5, "#b07aff");
      c.beginPath(); c.arc(120, 100, 66, Math.PI * 1.02, Math.PI * 1.98); c.strokeStyle = "#2e1650"; c.lineWidth = 14; c.stroke();
      c.strokeStyle = OL; c.lineWidth = 2; c.beginPath(); c.arc(120, 100, 73, Math.PI * 1.0, Math.PI * 2.0); c.stroke();
    } else {
      bangs(c, Bd, TIPS);
      if (Bd.style === "pony" || Bd.style === "long") {
        const len = Bd.style === "long" ? 210 : 150;
        for (const sx of [-1, 1]) { const x = 120 + sx * 38; c.beginPath(); c.moveTo(x, 84); c.quadraticCurveTo(x + sx * 10, 130, x + sx * 4, len); c.lineTo(x - sx * 8, len - 14); c.quadraticCurveTo(x - sx * 2, 120, x - sx * 6, 96); c.closePath(); fillLine(c, Bd.hair, 2); }
        if (Bd.tip) for (const sx of [-1, 1]) glowDot(c, 120 + sx * 38, len - 6, 6, Bd.tip);
      }
    }
    if (id === "miku") {
      c.beginPath(); c.moveTo(80, 86); c.lineTo(160, 78); c.lineTo(161, 92); c.lineTo(81, 100); c.closePath(); fillLine(c, "#2c3248", 2);
      c.beginPath(); c.moveTo(124, 92); c.lineTo(160, 88); c.quadraticCurveTo(164, 112, 156, 126); c.lineTo(128, 128); c.quadraticCurveTo(122, 110, 124, 92); fillLine(c, "#2c3248", 2);
      c.strokeStyle = "#3d4560"; c.lineWidth = 1; for (let y = 100; y < 124; y += 6) { c.beginPath(); c.moveTo(126, y); c.lineTo(158, y - 3); c.stroke(); }
      ART_rr(c, 106, 84, 22, 13, 3); fillLine(c, "#c9ced6", 1.5);
      c.strokeStyle = "#2c3248"; c.lineWidth = 1.6; c.beginPath(); c.arc(117, 90.5, 4, 0.6, 5.6); c.stroke(); c.beginPath(); c.moveTo(117, 85.5); c.lineTo(117, 95.5); c.stroke();
    }
    if (id === "kagari") for (let i = 0; i < 8; i++) glowDot(c, 30 + (i * 37) % 180, 40 + (i * 53) % 160, 1.8, "#ff9a3a");
    if (id === "hotaru") for (const [x, y] of [[48, 80], [194, 64], [186, 168], [36, 160]]) glowDot(c, x, y, 4, "#d6ff6a");
    if (id === "shiden") { c.strokeStyle = "#c79bff"; c.lineWidth = 2; c.beginPath(); c.moveTo(196, 40); c.lineTo(184, 62); c.lineTo(194, 64); c.lineTo(180, 92); c.stroke(); }
    return true;
  }
  const ART_rr = rr;

  const cache = {};
  function portrait(id, size = 240) {
    if (FACE[id]) return `art/${FACE[id] === 1 ? id : FACE[id]}-face.webp`;
    const key = id + ":" + size;
    if (cache[key]) return cache[key];
    const cv = document.createElement("canvas"); cv.width = cv.height = size;
    const c = cv.getContext("2d"); c.scale(size / 240, size / 240);
    if (bust(c, id)) return cache[key] = cv.toDataURL();
    c.scale(2, 2);
    const g = c.createRadialGradient(60, 50, 10, 60, 60, 70); g.addColorStop(0, "#4a3f33"); g.addColorStop(1, "#1a1612");
    c.fillStyle = g; c.fillRect(0, 0, 120, 120);
    c.translate(56, 168); c.scale(2.1, 2.1);
    humanoid(c, PAL[id], { t: 0.3, atk: -1 });
    return cache[key] = cv.toDataURL();
  }

  // the halo is a cached sprite: a live shadowBlur per dot costs most of the frame on a big screen
  const HALO = {};
  function glowDot(c, x, y, r, col) {
    let g = HALO[col]; if (!g) { g = HALO[col] = document.createElement("canvas"); g.width = g.height = 64; const q = g.getContext("2d"), d = q.createRadialGradient(32, 32, 0, 32, 32, 32); d.addColorStop(0, col + "b0"); d.addColorStop(0.4, col + "48"); d.addColorStop(1, col + "00"); q.fillStyle = d; q.fillRect(0, 0, 64, 64); }
    c.drawImage(g, x - r * 3, y - r * 3, r * 6, r * 6); c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  }

  const ahead = kind => { const im = IMG[kind], s = SPRITE[kind]; return im && s && im.naturalHeight ? s[1] * im.naturalWidth / im.naturalHeight * (1 - s[0]) : 0; };   // how far a sprite reaches in front of its feet
  const pics = [IMG, BG, BIMG, CHIBI, ...Object.values(PIMG)].flatMap(o => Object.values(o));   // the splash waits for these
  return { IMG, SPRITE, PIMG, POSE, pics, ahead, BG, BIMG, chibi, unit, portrait, SCALE, PAL, rr, TAU, shade, glowDot };
})();

