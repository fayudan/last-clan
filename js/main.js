// =====================================================================
//  ANA DÖNGÜ + BAŞLAT
// =====================================================================
function toast(msg) {
  // the same message again only restarts it, and at most 3 are on screen
  const box = $("toasts"), same = [...box.children].find(x => x.msg === msg); if (same) same.remove(); while (box.children.length > 2) box.firstChild.remove();
  const d = document.createElement("div"); d.className = "toast"; d.msg = msg; setHTML(d, msg); box.appendChild(d); setTimeout(() => d.remove(), 2600);
}
function intro() { if (S.seenIntro || S.story.intro) return; S.seenIntro = true; playStory("intro"); }

let lastFrame = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastFrame) / 1000); lastFrame = now;
  if (B && !$("battle").hidden) { if (INKSCENE.on) return void requestAnimationFrame(frame); INKSCENE.prep(B); updateBattle(dt); if (!FINALE.on || B.endT < (B.endAt || 1.1) + 1.1) drawBattle(); }
  else if (S.tab === "base" && V.ctx && $("vc")) { updateVillage(dt); drawVillage(now); }
  requestAnimationFrame(frame);
}

// Ana ekran simgesi (iPhone "Ana Ekrana Ekle")
(() => { if (location.protocol === "https:") return; const img = new Image(); img.onload = () => {
  const c = document.createElement("canvas"); c.width = c.height = 180; const x = c.getContext("2d");
  x.fillStyle = "#15130f"; x.fillRect(0, 0, 180, 180); x.drawImage(img, 0, 0, 180, 180);
  const l = document.createElement("link"); l.rel = "apple-touch-icon"; l.href = c.toDataURL("image/png"); document.head.appendChild(l);
}; img.src = ART.portrait("miku"); })();

// Çevrimdışı çalışma (yalnızca HTTPS sitede; telefon uygulamasında dosyalar zaten içeride)
if ("serviceWorker" in navigator && location.protocol === "https:" && !window.Capacitor) ONLINE.loaded.then(() => navigator.serviceWorker.register("sw.js")).catch(() => {});   // it downloads everything again for later visits, so not before the first pictures are in

setHTML($("tabs"), $("tabs").innerHTML);
load();
SND.music("base");
render();
// the splash stays until the server answers and the player has a name
const enterGame = () => { const el = $("splash"); el.onclick = null; el.classList.add("out"); setTimeout(() => { el.remove(); intro(); tick(); if (shareNews) toast(`⬆️ ${shareNews}`); ONLINE.remind(); }, 450); };
$("splash").onclick = () => { if (ONLINE.start(enterGame)) enterGame(); };
// the back button of a phone closes what is open, like Esc on a PC; false: nothing is left to close
function goBack() {
  const rite = document.querySelector(".rskip"); if (rite) rite.click();
  else if (!pcKey("Escape")) { if (!$("battle").hidden) $("bresult").querySelector(".b.full, .b")?.click(); else if (!$("net").hidden) {} else if (S.tab !== "base") ACT.tab("base"); else { toast("Press back again to leave"); return false; } }
  return true;
}
// in a browser one extra history entry catches the button; at the base a second press leaves
const guard = () => { if (!isPC() && !window.Capacitor && !$("splash") && !history.state?.lc) history.pushState({ lc: 1 }, ""); };
addEventListener("click", guard, true);
addEventListener("popstate", () => { if (isPC() || $("splash") || history.state?.lc) return; if (goBack()) guard(); });
// the Android app asks here (MainActivity.java); false: leave the game
let askedLeave = -1e9;
window.appBack = () => { if ($("splash")) return false; if (goBack()) return true; const again = performance.now() - askedLeave < 2600; askedLeave = performance.now(); return !again; };
setInterval(tick, 250);
setInterval(save, 5000);
document.addEventListener("visibilitychange", () => { if (document.hidden) save(); });
addEventListener("pagehide", save);
requestAnimationFrame(frame);
