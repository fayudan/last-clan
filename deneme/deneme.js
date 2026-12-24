// Trial: every hero's ultimate opens with a full-screen ink scene, then the normal hit lands.
const TEAMS = [["miku", "kagari", "iwao", "hotaru"], ["shiden", "renji", "yuki", "goro"]];
let team = 0, sceneOn = false;
const scene = document.createElement("div"); scene.id = "uscene"; scene.hidden = true; document.body.append(scene);
function playScene(kind, enemy) {
  return new Promise(done => {
    scene.className = "ink"; scene.innerHTML = `<span class="sk">${isPC() ? "Click" : "Tap"} to skip</span>`; scene.hidden = false; sceneOn = true; let ended = false, stop;
    const end = () => { if (ended) return; ended = true; stop(); clearTimeout(guard); scene.hidden = true; scene.className = ""; scene.innerHTML = ""; sceneOn = false; done(); }, guard = setTimeout(end, 6000);
    scene.onclick = end; stop = INKSCENE.play(scene, (enemy ? "Rival " : "") + HEROES[kind].name, ULT_NAMES[kind], end, kind);
  });
}
const plainUlt = castUlt, plainUpdate = updateBattle;
updateBattle = dt => { if (!sceneOn) plainUpdate(dt); };
castUlt = (u, tgt) => {
  if (!plainUlt(u, tgt)) return false;
  const refill = () => { if (u.side === "p") setTimeout(() => { if (B && u.hp > 0) u.energy = 100; }, 2500); };   // the trial refills the Ki
  if (sceneOn || !INKSCENE.ready(u.kind)) { refill(); return true; }   // no scene: the usual cut-in
  $("banner").className = ""; for (const t of B.timers) t.t = Math.max(0.05, t.t - CUT_T + 0.05);
  playScene(u.kind, u.side === "e").then(refill);
  return true;
};
function trialFight() {
  S = maxState(); S.opts.sfx = S.opts.music = true; S.opts.auto = false; S.opts.speed = 1; S.team = TEAMS[team].slice(); S.guide = 99; closeSheet(); S.team.forEach(INKSCENE.load); $("battle").hidden = true; B = null;   // a running fight would block the new one
  startBattle(40); if (ST) endStory();
  for (const u of B.units) if (u.side === "p") u.energy = 100;
}
TEAMS[0].forEach(INKSCENE.load);
$("splash").onclick = () => { $("splash").remove(); trialFight(); };
$("splash").insertAdjacentHTML("beforeend", `<span class="trial">Trial: new ultimates</span>`);
const teamBtn = document.createElement("button"); teamBtn.id = "umode"; teamBtn.className = "b"; teamBtn.textContent = "Other 4 heroes";
teamBtn.onclick = () => { if (sceneOn) return; team = 1 - team; trialFight(); }; $("battle").append(teamBtn);
// every button after the fight starts the trial again
$("bresult").addEventListener("click", e => { if (!e.target.closest("button")) return; e.stopImmediatePropagation(); e.preventDefault(); location.reload(); }, true);
