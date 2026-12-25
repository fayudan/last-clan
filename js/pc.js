// =====================================================================
//  PC — keyboard shortcuts and hover cards. The layout itself is in css/style.css
// =====================================================================
const PC_TABS = ["base", "heroes", "army", "map", "quests"];
// hover card: "title|text|title|text". Fighters on the canvas describe themselves
function showTip(txt, x, y) {
  const el = $("tip"); if (!txt) { el.hidden = true; return; }
  if (el.txt !== txt) { el.txt = txt; setHTML(el, txt.split("|").map((t, i) => i % 2 ? `<p>${t}</p>` : `<b>${t}</b>`).join("")); }
  el.hidden = false; const w = el.offsetWidth, h = el.offsetHeight;
  el.style.left = clamp(x + 16, 8, innerWidth - w - 8) + "px"; el.style.top = (y + 20 + h > innerHeight ? y - h - 12 : y + 20) + "px";
}
function unitTip(e) {
  if (!B || B.over) return ""; const x = e.clientX / B.zoom, y = e.clientY / B.zoom;
  const u = B.units.filter(u => u.hp > 0 && Math.abs(u.x - x) < 32 && y < u.y + 8 && y > u.y - 84 * usc(u)).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0]; if (!u) return "";
  const el = ELEM_OF[u.kind], weak = weakTo(u.kind), state = [u.stun > 0 && (u.frozen ? "Frozen" : "Stunned"), u.burn > 0 && "Burning", u.poison > 0 && "Poisoned", u.silence > 0 && "Silenced", u.broken && "Broken"].filter(Boolean).join(", ");
  return `${u.isHero ? HEROES[u.kind].name : u.name || ENEMIES[u.kind]?.name || ""}|HP ${fmt(Math.ceil(u.hp))}/${fmt(u.maxHp)}${el ? ` · ${ELEM[el].name}` : ""}${weak ? `<br>Weak to ${weak}` : ""}${state ? `<br>${state}` : ""}`;
}
let hover = null;   // the fighter card follows the fight while the mouse rests
addEventListener("pointermove", e => {
  hover = null; if (e.pointerType !== "mouse" || !isPC()) return showTip("");
  const t = e.target.closest && e.target.closest("[data-tip]"); if (e.target === bc) hover = e; showTip(t ? t.dataset.tip : hover ? unitTip(e) : "", e.clientX, e.clientY);
});
addEventListener("pointerdown", () => { hover = null; showTip(""); });
setInterval(() => { if (hover) showTip($("battle").hidden ? "" : unitTip(hover), hover.clientX, hover.clientY); }, 250);

// what a key does right now, from the top layer down; true when it was used
function pcKey(k) {
  const open = id => !$(id).hidden, hit = el => { if (!el || el.disabled) return false; el.click(); return true; }, go = k === " " || k === "Enter", esc = k === "Escape";
  if ($("splash")) return go && hit($("splash"));
  if (open("net")) return esc && hit($("ncancel"));
  if (ST) return go ? (storyNext(), true) : esc && hit($("stSkip"));
  if (open("battle")) {
    if ($("ultscene")) return (go || esc) && hit($("ultscene"));
    if ($("finale")) return (go || esc) && hit($("finale"));
    if (open("bresult")) return go && hit($("bresult").querySelector(".b.full, .b"));
    if (open("bpause")) return (go || esc) && hit($("bgo"));
    if (esc) { if (B.aim) { B.aim = null; toast("Ult cancelled"); return true; } return hit($("bstop")); }
    if (k === "q") return !$("bskill").hidden && hit($("bskill"));
    if (!B.net && k === "a") return hit($("bauto")); if (!B.net && k === "s") return hit($("bspeed"));
    if (k === " ") { if (!B.cur || B.aim || B.wait > 0 || B.timers.length || B.paused) return true; const t = aiPick(B.cur); if (t) B.net ? B.net.send("act", B.cur, t) : act(B.cur, t); return true; }
    return /^[1-6]$/.test(k) && hit($("bheroes").children[k - 1]);
  }
  if (open("sheet")) {
    if (esc) return hit($("sheetBox").querySelector(".x"));
    const page = $("sheetBox").querySelector(".hpage"), d = { ArrowRight: 1, ArrowLeft: -1 }[k];
    if (page && d) { const ids = Object.keys(HEROES), id = page.dataset.id; ACT.hsheet(ids[(ids.indexOf(id) + d + ids.length) % ids.length]); return true; }
    return false;
  }
  if (/^[1-5]$/.test(k)) { ACT.tab(PC_TABS[k - 1]); return true; }
  return false;
}
// the weakest enemy in reach
const aiPick = u => validTargets(u).reduce((a, b) => !a || b.hp < a.hp ? b : a, null);
addEventListener("keydown", e => {
  if (!isPC() || e.repeat || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA)$/.test(e.target.tagName) && !(e.target.type === "range" && e.key === "Escape")) return;
  // Enter on a button reached with Tab keeps its normal meaning
  if (e.key === "Enter" && e.target.tagName === "BUTTON" && e.target.matches(":focus-visible") && e.target.id !== "splash") return;
  if (pcKey(e.key.length === 1 ? e.key.toLowerCase() : e.key)) e.preventDefault();
});
// a clicked button must not keep the focus, or Space would press it again
addEventListener("click", e => { if (isPC() && e.detail && document.activeElement?.tagName === "BUTTON") document.activeElement.blur(); });
// crossing between the phone and the PC layout redraws the screen
{ let was = isPC(); addEventListener("resize", () => { if (isPC() !== was) { was = isPC(); render(); } }); }
