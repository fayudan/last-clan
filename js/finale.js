// =====================================================================
//  MAÇ SONU — mürekkep ve mühür: ekran kâğıda boyanır, en çok vuran kahraman (MVP) girer.
//  Ödül ekranının üstünde oynar; ödüller zaten kaydedilmiştir. Dokununca geçilir.
// =====================================================================
const FINALE = (() => {
  const full = n => Math.round(n).toLocaleString("en-US");
  let box = null, timers = [], keep = [];
  // fetched when the battle opens, so the art is ready at the end
  const load = team => {
    keep = team.flatMap(id => ["win", "hurt"].map(p => { const i = new Image(); i.src = `art/${id}-${p}-big.webp`; return i; }));
    if (document.fonts) document.fonts.load('800 80px "Shippori Mincho B1"', "Victory Defeat MVP 勝敗終").catch(() => {});
  };
  function close() {
    if (!box) return;
    timers.forEach(clearTimeout); timers = []; box.remove(); box = null;
    const r = $("bresult"); if (!r.hidden) { r.hidden = true; void r.offsetWidth; r.hidden = false; }   // its own entrance plays now
  }
  function play(win, kind, dealt, event) {
    close();
    const paper = win ? "#121838" : "#14151d", main = win ? "#e8b550" : "#a3abc4", calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    box = document.createElement("button"); box.id = "finale"; box.style.setProperty("--paper", paper); box.style.setProperty("--main", main); box.style.setProperty("--ring", win ? "#b8323f" : "#5b617a"); box.style.setProperty("--glow", win ? "#46549c" : "#3a3f55");
    const word = win ? "Victory" : event ? "Time up" : "Defeat", art = `art/${kind}-${win ? "win" : "hurt"}-big.webp`;
    box.setAttribute("aria-label", `${word}. MVP ${HEROES[kind].name}, ${full(dealt)} damage. Tap to continue`);
    let paint = "", ring = "", drops = "";
    // brush strokes, alternating sides; the bristles start at different times so the edge looks dry
    for (let i = 0; i < 7; i++) for (let b = 0; b < 6; b++) { const l = i % 2, y = i * 112 + b * 20 - 4 + b * 7 % 5; paint += `<path d="M${l ? 430 : -40} ${y} Q195 ${y - 14} ${l ? -40 : 430} ${y + 6}" data-t="${i * 85 + b * 37 % 90}"/>`; }
    for (let b = 0; b < 8; b++) ring += `<circle cx="195" cy="330" r="${148 + b * 5}" transform="rotate(${-70 - b * 3} 195 330)" stroke-width="${b % 3 ? 5 : 7}" opacity="${b % 4 === 3 ? 0.55 : 1}"/>`;
    for (let i = 0; i < 10; i++) { const z = 4 + i * 5 % 9; drops += `<i style="width:${z}px;height:${z}px"></i>`; }
    setHTML(box, `<svg class="paint" viewBox="0 0 390 760" preserveAspectRatio="none">${paint.replaceAll("<path", '<path pathLength="1"')}</svg>
      <span class="fst"><span class="fkan" aria-hidden="true">${win ? "勝" : event ? "終" : "敗"}</span><svg class="fring" viewBox="0 0 390 760">${ring.replaceAll("<circle", '<circle pathLength="1"')}</svg>
        <span class="fword">${word}</span><img class="fsh" src="${art}" alt=""><img class="fhero" src="${art}" alt="">
        <span class="fname">${HEROES[kind].name}</span><span class="fline"></span><span class="fdmg"><b>0</b> damage dealt</span>
        ${drops}<span class="fseal">MVP</span><span class="fhint">Tap to continue</span></span>`);
    $("battle").appendChild(box);
    const st = box.querySelector(".fst"), q = s => box.querySelector(s), all = [];
    st.style.transform = `translate(-50%, -50%) scale(${Math.min(box.clientWidth / 390, box.clientHeight / 760)})`;
    // later moves on the same element only take over once they begin
    const an = (el, kf, delay, duration, easing = "cubic-bezier(.2,.8,.2,1)", fill = "both") => { const a = el.animate(kf, { delay, duration, easing, fill }); all.push(a); return a; };
    const wipe = (el, t, d) => an(el, [{ clipPath: "inset(-20% 100% -20% 0)" }, { clipPath: "inset(-20% 0% -20% 0)" }], t, d, "cubic-bezier(.4,0,.2,1)"), fade = (el, t) => an(el, [{ opacity: 0 }, { opacity: 1 }], t, 200);
    box.querySelectorAll(".paint path").forEach(p => an(p, [{ strokeDashoffset: 1.05 }, { strokeDashoffset: 0 }], +p.dataset.t, 330, "cubic-bezier(.5,0,.3,1)"));
    an(q(".fkan"), [{ clipPath: "inset(0 0 100% 0)" }, { clipPath: "inset(0 0 0% 0)" }], 640, 420, "cubic-bezier(.5,0,.3,1)");
    wipe(q(".fword"), 960, 420);
    an(q(".fkan"), [{ opacity: 1, transform: "none" }, { opacity: 0.09, transform: "scale(1.25)" }], 1530, 420, undefined, "forwards");
    box.querySelectorAll(".fring circle").forEach((c, b) => { const end = 0.93 - b * 0.022; c.style.strokeDasharray = `${end} 2`; an(c, [{ strokeDashoffset: end + 0.01 }, { strokeDashoffset: 0 }], 1630 + b * 12, 620, "cubic-bezier(.5,0,.2,1)"); });
    an(q(".fsh"), [{ opacity: 0, transform: win ? "translateX(-90px)" : "translateY(-40px)" }, { opacity: 1, transform: "none" }], 1730, 360);
    an(q(".fhero"), [{ clipPath: "circle(0% at 45% 30%)" }, { clipPath: "circle(90% at 45% 30%)" }], 2130, 700, "cubic-bezier(.4,0,.2,1)");
    wipe(q(".fname"), 2380, 320); an(q(".fline"), [{ transform: "scaleX(0)" }, { transform: "none" }], 2480, 360); fade(q(".fdmg"), 2560);
    an(q(".fseal"), [{ opacity: 0, transform: "rotate(-9deg) scale(2.6)" }, { opacity: 1, transform: "rotate(-9deg) scale(.94)", offset: 0.6 }, { opacity: 1, transform: "rotate(-9deg)" }], 2930, 240, "cubic-bezier(.6,0,.9,.5)");
    an(q(".fseal").parentNode, [0, 9, -7, 5, -3, 0].map(x => ({ translate: `${x}px ${-x * 0.6}px` })), 3070, 300, "linear", "none");
    st.querySelectorAll("i").forEach((d, i) => { const a = i * 0.63 + 0.3, r = 70 + i * 23 % 40; an(d, [{ opacity: 0, transform: "none" }, { opacity: 1, offset: 0.05 }, { opacity: 1, transform: `translate(${Math.cos(a) * r}px,${Math.sin(a) * r}px)` }], 3060, 220); });
    fade(q(".fhint"), 3500);
    const num = q(".fdmg b"), up = an(num, [{ opacity: 1 }, { opacity: 1 }], 2560, 800, "linear");
    if (calm) { all.forEach(a => a.finish()); num.textContent = full(dealt); }
    else {
      const me = box; (function count() { if (box !== me) return; const p = Math.max(0, Math.min(1, ((up.currentTime || 0) - 2560) / 800)); num.textContent = full(dealt * (1 - (1 - p) ** 3)); if (p < 1) requestAnimationFrame(count); })();
      for (const [t, s] of [[0, "brush"], [640, "brush"], [1630, "brush"], [3040, "stamp"]]) timers.push(setTimeout(() => SND.play(s), t));
    }
    const born = performance.now(); box.onclick = () => { if (performance.now() - born > 350) close(); };   // a last battle tap must not skip it
    timers.push(setTimeout(close, 6500));
  }
  // main.js stops drawing the battlefield once the paper covers it
  return { load, play, close, get on() { return !!box; } };
})();
