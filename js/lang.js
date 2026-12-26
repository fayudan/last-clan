// =====================================================================
//  DİL — the game is written in English; this layer shows it in Turkish. Every text on its way to the screen passes here:
//  setHTML (through pcWords), everything else in the page through an observer, and what the canvas draws. The rules and the server never see it.
// =====================================================================
const LANG = (() => {
  const KEY = "lastClan.lang"; let on = false; try { on = (localStorage.getItem(KEY) || (/^tr/i.test(navigator.language) ? "tr" : "en")) === "tr"; } catch { }
  const dict = new Map(), rules = [], cache = new Map(), miss = new Set(), bare = s => s.replace(/^[^\p{L}\d{+%(]+|[^\p{L}\d}%)!?.…★]+$/gu, "");
  const put = (en, tr) => { if (en.includes("{}")) rules.push([en, tr]); else dict.set(en, tr); };
  function build() {
    for (const l of TR_TEXT.trim().split("\n")) { const i = l.indexOf(" = "); put(l.slice(0, i), l.slice(i + 3)); }
    for (const b of TR_STORY.trim().split(/^## /m).slice(1)) { const [h, ...l] = b.trim().split("\n"), [k, t] = h.split(" | "), s = STORY[k]; dict.set(s.title, t); s.lines.forEach((x, i) => dict.set(x[1], l[i])); }
    // the rule with the most fixed words is tried first
    rules.sort((a, b) => b[0].replace(/\{\}/g, "").length - a[0].replace(/\{\}/g, "").length);
    for (const r of rules) { r[2] = new RegExp("^" + r[0].split("{}").map(x => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("((?:(?! · )[^|])+?)").replace(/\+\?\)\(\(\?:\(\?! · \)\[\^\|\]\)\+/g, m => m.slice(0, -1) + "*") + "$", "s"); r[3] = r[0].split("{}").sort((a, b) => b.length - a.length)[0]; }
  }
  const UNIT = { h: "sa", m: "dk", s: "sn" };
  function find(s) {
    const d = dict.get(s); if (d !== undefined) return d;
    if (/^(\d+[hms] ?)+$/.test(s)) return s.replace(/[hms]/g, u => " " + UNIT[u]);
    if (s.length > 400) return;
    const e = /^(.*?\p{L}[!?.…]?)([^\p{L}]+)$/su.exec(s), core = e && dict.get(e[1]); if (core) return core + (/^[ +]*[\d.,+-]+%$/.test(e[2]) ? e[2].replace(/([\d.,]+)%/, "%$1") : e[2]);   // "Star up 💠480"
    for (const [, tr, re, word] of rules) {
      if (!s.includes(word)) continue; const m = re.exec(s); if (!m) continue; let i = 0;
      return tr.replace(/\{(\d?)\}/g, (_, n) => say(m[n || ++i] || ""));
    }
  }
  // one text without tags; the same text comes back when there is nothing to change
  function say(s) {
    if (on && /^[^A-Za-z]*\d%[^A-Za-z]*$/.test(s)) return s.replace(/([\d.,]+)%/g, "%$1");
    if (!on || !/[A-Za-z]/.test(s) || s.trim()[0] === "\u2063") return s;   // U+2063 marks the name of a player (online.js)
    const c = cache.get(s); if (c !== undefined) return c;
    const t = s.trim(), a = s.indexOf(t); let r = find(t);
    if (r === undefined) for (const cut of ["|", " · ", ": ", " + ", ", ", " and "]) if (t.includes(cut)) { const p = t.split(cut), q = p.map(say); if (q.some((x, i) => x !== p[i])) { r = q.join(cut === " and " ? " ve " : cut); break; } }
    if (r === undefined) { const n = /^(.*[A-Za-z]) ([\d/.,]+)$/.exec(t), w = n && say(n[1]); if (n && w !== n[1]) r = w + " " + n[2]; }   // "Fill 5"
    if (r === undefined) { const b = bare(t); if (b && b !== t) { const q = say(b); if (q !== b) r = t.replace(b, () => q); } else if (miss.size < 3000) miss.add(t); }
    r = (r === undefined ? s : s.slice(0, a) + r + s.slice(a + t.length)).replace(/(\d[KM]?)\/([sh])\b/g, (_, n, u) => `${n}/${UNIT[u]}`).replace(/([\d.]+)% Ki\b/g, "%$1 Ki"); if (cache.size > 6000) cache.clear(); cache.set(s, r); return r;
  }
  const ATTR = ["aria-label", "placeholder", "data-tip", "data-label", "alt"], inTag = new RegExp(`(${ATTR.join("|")})="([^"]*)"`, "g");
  const html = h => on ? h.split(/(<[^>]*>)/).map((x, i) => i % 2 ? x.replace(inTag, (_, k, v) => `${k}="${say(v)}"`) : say(x)).join("") : h;
  const done = new WeakMap();   // what this layer wrote itself, so it is not read again
  function node(n) {
    if (n.nodeType === 3) { if (done.get(n) === n.data || n.parentNode?.closest?.("#stText, script, style, textarea")) return; const t = say(n.data); if (t !== n.data) { done.set(n, t); n.data = t; } return; }
    if (n.nodeType !== 1 || /^(SCRIPT|STYLE)$/.test(n.tagName)) return;
    for (const k of ATTR) attr(n, k); n.childNodes.forEach(node);
  }
  function attr(n, k) { const v = n.getAttribute(k); if (v) { const t = say(v); if (t !== v) n.setAttribute(k, t); } }
  if (on) {
    build(); ICON.words = html; document.documentElement.lang = "tr"; node(document.body);
    new MutationObserver(l => { for (const m of l) if (m.type === "childList") m.addedNodes.forEach(node); else if (m.type === "attributes") attr(m.target, m.attributeName); else node(m.target); }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTR });
    const P = CanvasRenderingContext2D.prototype; for (const f of ["fillText", "strokeText", "measureText"]) { const was = P[f]; P[f] = function (t, ...a) { return was.call(this, typeof t === "string" ? say(t) : t, ...a); }; }
  }
  // the whole page starts again in the other language
  const set = l => { try { localStorage.setItem(KEY, l); } catch { } save(); location.reload(); };
  return { get on() { return on; }, say, html, set, miss, put };
})();
