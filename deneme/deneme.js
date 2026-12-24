let sceneMode = "ink";   // "ink" or "video", switched by the button in the fight
// Trial: a full-screen anime scene plays when Miku's ultimate starts, then the normal hit lands.
const SCENE = { miku: { src: "deneme/miku-ult.mp4", poster: "deneme/miku-ult.jpg", sounds: [[0.95, "skill"], [2.3, "slash"], [2.38, "flash"], [2.4, "taiko"], [2.5, "fire"]] } };
const scene = document.createElement("div"); scene.id = "uscene"; scene.hidden = true; document.body.append(scene);
let sceneOn = false;
// the whole file is loaded before the fight, so the scene never waits for the network
for (const s of Object.values(SCENE)) fetch(s.src).then(r => r.ok ? r.blob() : Promise.reject(Error(r.status))).then(b => { s.url = URL.createObjectURL(b); }).catch(() => {});
function playScene(kind, enemy) {
  const s = SCENE[kind], who = HEROES[kind].name;
  if (sceneMode === "ink") return new Promise(done => {
    scene.className = "ink"; scene.innerHTML = `<span class="sk">${isPC() ? "Click" : "Tap"} to skip</span>`; scene.hidden = false; sceneOn = true; let ended = false, stop;
    const end = () => { if (ended) return; ended = true; stop(); clearTimeout(guard); scene.hidden = true; scene.className = ""; scene.innerHTML = ""; sceneOn = false; done(); }, guard = setTimeout(end, 6000);
    scene.onclick = end; stop = INKSCENE.play(scene, (enemy ? "Rival " : "") + who, ULT_NAMES[kind], end);
  });
  scene.innerHTML = `<img class="bk" src="${s.poster}" alt=""><video playsinline muted></video><div class="nm"><small>${enemy ? "Rival " : ""}${who}</small><b>${ULT_NAMES[kind]}</b></div><i></i><span class="sk">${isPC() ? "Click" : "Tap"} to skip</span>`;
  const v = scene.querySelector("video"); v.src = s.url; scene.hidden = false; sceneOn = true;
  const t = s.sounds.map(([at, n]) => ({ at, n }));
  return new Promise(done => {
    let ended = false; const end = () => { if (ended) return; ended = true; clearInterval(iv); clearTimeout(guard); scene.classList.add("out"); sceneOn = false; setTimeout(() => { scene.hidden = true; scene.className = ""; scene.innerHTML = ""; }, 180); done(); };
    const iv = setInterval(() => { while (t.length && v.currentTime >= t[0].at) { const n = t.shift().n; n === "flash" ? scene.classList.add("hit") : SND.play(n); } }, 25);
    const guard = setTimeout(end, 9000);   // a phone that cannot play the video goes on with the fight
    v.onended = v.onerror = end; scene.onclick = end; v.play().catch(end);
  });
}
const plainUlt = castUlt, plainUpdate = updateBattle;
updateBattle = dt => { if (!sceneOn) plainUpdate(dt); };
castUlt = (u, tgt) => {
  if (!plainUlt(u, tgt)) return false;
  if (!SCENE[u.kind] || !(sceneMode === "ink" ? INKSCENE.ready : SCENE[u.kind].url)) return true;   // no scene: the usual cut-in
  $("banner").className = ""; for (const t of B.timers) t.t = Math.max(0.05, t.t - CUT_T + 0.05);
  playScene(u.kind, u.side === "e").then(() => { if (u.side === "p") setTimeout(() => { if (B && u.hp > 0) u.energy = 100; }, 2500); });   // the trial refills Miku's Ki
  return true;
};
function trialFight() {
  S = maxState(); S.opts.sfx = S.opts.music = true; S.opts.auto = false; S.opts.speed = 1; S.team = ["miku", "iwao", "hotaru", "yuki"]; S.guide = 99; closeSheet();
  startBattle(40); if (ST) endStory();
  B.units.find(u => u.kind === "miku" && u.side === "p").energy = 100;
}
$("splash").onclick = () => { $("splash").remove(); trialFight(); };
$("splash").insertAdjacentHTML("beforeend", `<span class="trial">Trial: Miku's new ultimate</span>`);
const modeBtn = document.createElement("button"); modeBtn.id = "umode"; modeBtn.className = "b"; const modeText = () => { modeBtn.textContent = `Scene: ${sceneMode === "ink" ? "Ink" : "Video"}`; }; modeText();
modeBtn.onclick = () => { sceneMode = sceneMode === "ink" ? "video" : "ink"; modeText(); }; $("battle").append(modeBtn);
// every button after the fight starts the trial again
$("bresult").addEventListener("click", e => { if (!e.target.closest("button")) return; e.stopImmediatePropagation(); e.preventDefault(); location.reload(); }, true);
