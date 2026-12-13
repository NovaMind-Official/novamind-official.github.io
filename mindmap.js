/* Phraortes · Mind map — ```mindmap   Radial 3D idea map: glossy nodes, branch colours, tap to focus / collapse, outline view. */
(function () {
"use strict";
if (!window.PHX || !window.G3D) return;
const U = PHX.u, esc = U.esc, clamp = U.clamp, G = G3D, M = G.M, V = G.V, PI = Math.PI;
const L = {
  en: { badge: "Mind map", map: "Map", out: "Outline", empty: "Write the tree with indented lines:  - Topic  then  - - Sub-topic (two spaces per level also work)", nogl: "3D needs WebGL2, which this browser doesn't offer.", note: "Tap an idea to focus its branch · tap again to fold it · drag to orbit", all: "Show all", nodes: "ideas" },
  fa: { badge: "نقشهٔ ذهنی", map: "نقشه", out: "فهرست", empty: "درخت را با خط‌های تو رفته بنویس:  - موضوع  و بعد  - - زیرموضوع", nogl: "نمایش سه‌بعدی به WebGL2 نیاز دارد که این مرورگر ندارد.", note: "روی یک ایده بزن تا شاخه‌اش برجسته شود · دوباره بزن تا ببندد · بکش تا بچرخد", all: "نمایش همه", nodes: "ایده" }
};
const HUES = [[.91, .77, .4], [.35, .66, .9], [.25, .82, .63], [.94, .38, .35], [.75, .48, .96], [.96, .68, .33], [.91, .42, .66], [.48, .82, .96]];
function parseTree(body, title) {
  const lines = body.split(/\r?\n/).filter(l => /^\s*[-*•]\s*/.test(l)), root = { t: title || "", ch: [], d: 0, id: 0 }, st = [root]; let id = 1;
  lines.forEach(l => { const m = /^(\s*)((?:[-*•]\s*)+)(.*)$/.exec(l); if (!m) return; const lvl = Math.max(1, m[2].replace(/\s/g, "").length + Math.floor(m[1].replace(/\t/g, "  ").length / 2)), t = m[3].trim(); if (!t) return; const n = { t, ch: [], d: lvl, id: id++ }; while (st.length > lvl) st.pop(); const par = st[st.length - 1] || root; if (st.length < lvl) { /* skipped a level: attach to deepest */ } par.ch.push(n); n.par = par; st.push(n) });
  if (!root.t && root.ch.length === 1) { const r = root.ch[0]; r.par = null; r.d = 0; return r }
  return root
}
function layout(root) {
  const all = []; const gold = PI * (3 - Math.sqrt(5));
  (function place(n, pos, dir, br, depth) {
    n.p = pos; n.br = br; n.depth = depth; all.push(n); const k = n.ch.length; if (!k) return;
    const len = [0, 1.9, 1.5, 1.15, .9, .75][Math.min(depth + 1, 5)] * (1 + Math.min(k, 8) * .03);
    n.ch.forEach((c, i) => {
      let d;
      if (depth === 0) { const y = k === 1 ? 0 : 1 - i / (k - 1) * 2, r = Math.sqrt(Math.max(0, 1 - y * y)), th = i * gold; d = V.nrm([Math.cos(th) * r, y * .75, Math.sin(th) * r]) }
      else { const up = Math.abs(dir[1]) > .9 ? [1, 0, 0] : [0, 1, 0], a = V.nrm(V.cross(dir, up)), b = V.cross(dir, a), th = i * gold + depth, spread = 1.05 + Math.min(.5, k * .08), rr = k === 1 ? .45 : Math.sqrt((i + .5) / k) * spread; d = V.nrm(V.add(dir, V.add(V.mul(a, Math.cos(th) * rr), V.mul(b, Math.sin(th) * rr)))) }
      place(c, V.add(pos, V.mul(d, len)), d, depth === 0 ? i : br, depth + 1)
    })
  })(root, [0, 0, 0], [0, 1, 0], -1, 0);
  /* relax: gentle repulsion so labels don't sit on top of each other */
  for (let it = 0; it < 40; it++) all.forEach((a, i) => { for (let j = i + 1; j < all.length; j++) { const b = all[j], d = V.sub(a.p, b.p), l = V.len(d); if (l < .55 && l > 1e-4) { const f = (.55 - l) * .25, v = V.mul(d, f / l); if (a.depth) a.p = V.add(a.p, v); if (b.depth) b.p = V.sub(b.p, v) } } });
  return all
}
function mount(el, cfg, u) {
  const T = u.L(L), c = cfg.map, root = parseTree(u.body, c.title || c.topic || c.root || "");
  if (!root.ch.length) { el.innerHTML = u.head(T.badge, c.title || "") + `<div class="phx-note">${T.empty}</div>`; return }
  if (!root.t) root.t = c.title || "…";
  const all = layout(root); let sel = null; const fold = new Set(); const nodes = all.length;
  u.css("mm-css", `.mm-v{position:relative;border-radius:18px;overflow:hidden;border:1px solid var(--ln);background:#0b0907}.mm-o{padding:6px 2px}.mm-o ul{list-style:none;margin:0;padding-inline-start:18px;border-inline-start:2px solid var(--ln)}.mm-o>ul{border:0;padding:0}.mm-o li{margin:6px 0;font:500 14px/1.5 'Inter Tight','Vazirmatn'}.mm-o li>span{display:inline-flex;align-items:center;gap:8px}.mm-o i{width:9px;height:9px;border-radius:50%;flex:none}.mm-o li.r>span{font-weight:800;font-size:16px}`);
  const outline = n => `<li class="${n.depth ? "" : "r"}"><span dir="auto"><i style="background:rgb(${HUES[(n.br < 0 ? 0 : n.br) % HUES.length].map(x => Math.round(x * 255))})"></i>${esc(n.t)}</span>${n.ch.length ? `<ul>${n.ch.map(outline).join("")}</ul>` : ""}</li>`;
  el.innerHTML = u.head(T.badge, root.t, `${nodes} ${T.nodes}`) + `<div data-tabs></div>${u.pane("map", `<div class="mm-v" data-v></div><div class="phx-row" style="margin-top:10px"><button class="phx-btn s" data-all>${T.all}</button></div>`, 1)}${u.pane("out", `<div class="mm-o"><ul>${outline(root)}</ul></div>`)}<div class="phx-note">${T.note}</div>`;
  const R0 = G.create(el.querySelector("[data-v]"), { height: w => Math.round(clamp(w * .95, 300, 480)), bg: [.045, .04, .045], fog: .03, shadowR: 7, shadow: 512 }); const tb = u.tabs(el, [["map", T.map], ["out", T.out]], id => { if (id === "map" && R0) R0.fit() }); el.querySelector("[data-tabs]").appendChild(tb.bar);
  if (!R0) { el.querySelector("[data-v]").innerHTML = `<div class="phx-note">${T.nogl}</div>`; return }
  const R = R0; R.cam.d = 10.5; R.cam.pitch = .3; R.light.dir = V.nrm([.4, .8, .5]); let tgt = [0, 0, 0];
  const mem = n => { for (let p = n; p; p = p.par) if (fold.has(p.id) && p !== n) return false; return true }, branchOf = n => { const s = new Set(); (function w(x) { s.add(x.id); x.ch.forEach(w) })(n); for (let p = n.par; p; p = p.par) s.add(p.id); return s };
  R.orbit({ minD: 4, maxD: 22, minP: -.6, maxP: 1.4, free: false, onTap(x, y) { let best = null, bd = 28; all.forEach(n => { if (!mem(n)) return; const q = R.proj(n.p); if (q[2] <= 0) return; const d = Math.hypot(q[0] - x, q[1] - y); if (d < bd) { bd = d; best = n } }); if (best) { if (sel === best && best.ch.length) { fold.has(best.id) ? fold.delete(best.id) : fold.add(best.id) } sel = best; tgt = best.p } else { sel = null; tgt = [0, 0, 0] } } });
  el.querySelector("[data-all]").addEventListener("click", () => { fold.clear(); sel = null; tgt = [0, 0, 0] });
  const live = new Map(); let vis = null;
  u.loop(el, (dt, t) => {
    if (!el.querySelector("[data-v]").offsetParent) return; if (R.idle() && !sel) R.cam.yaw += dt * .09; const k = Math.min(1, dt * 3); R.cam.t = V.add(R.cam.t, V.mul(V.sub(tgt, R.cam.t), k)); const hl = sel ? branchOf(sel) : null;
    R.begin(); const sk = R.light; all.forEach(n => {
      if (!mem(n)) return; const col = n.depth ? HUES[n.br % HUES.length] : [.95, .93, .88], on = !hl || hl.has(n.id), a = on ? 1 : .18, rad = [.3, .2, .15, .12, .1, .09][Math.min(n.depth, 5)] * (sel === n ? 1.25 : 1) * (1 + Math.sin(t * 1.5 + n.id) * .015);
      if (n.par && mem(n.par)) R.limb(n.par.p, n.p, .016 + (4 - Math.min(n.depth, 4)) * .004, { c: col, rough: .4, a: on ? 1 : .22, em: on ? col.map(x => x * .25) : [0, 0, 0], sh: a === 1 }, false);
      R.sphere(n.p, rad, { c: col, rough: .22, metal: n.depth ? .1 : .6, a: a === 1 ? undefined : a, em: sel === n ? col.map(x => x * .7) : col.map(x => x * .1), sh: a === 1 });
      if (fold.has(n.id) && n.ch.length) R.sphere(n.p, rad * 1.5, { c: col, a: .22, sh: false, rim: 0 })
    });
    R.end(); const x = R.ovc, ps = all.filter(mem).map(n => ({ n, q: R.proj(n.p) })).filter(o => o.q[2] > 0).sort((a, b) => b.q[2] - a.q[2]);
    ps.forEach(o => { const n = o.n, on = !hl || hl.has(n.id); const fs = n.depth ? 11 : 14; x.font = (n.depth ? 600 : 800) + " " + fs + "px 'Inter Tight','Vazirmatn'"; x.textAlign = "center"; const txt = n.t.length > 26 ? n.t.slice(0, 25) + "…" : n.t, w = x.measureText(txt).width + 14, dist = clamp(1.25 - (o.q[2] - R.cam.d) * .06, .45, 1); x.globalAlpha = (on ? 1 : .22) * dist; x.fillStyle = "rgba(14,11,9,.82)"; const yy = o.q[1] - [.3, .2, .15, .12, .1, .09][Math.min(n.depth, 5)] * 120 / o.q[2] * 1.6 - 14; x.beginPath(); x.roundRect ? x.roundRect(o.q[0] - w / 2, yy - 10, w, 20, 10) : x.rect(o.q[0] - w / 2, yy - 10, w, 20); x.fill(); x.fillStyle = n === sel ? "#E8C468" : "#F5EEDD"; x.fillText(txt, o.q[0], yy + fs * .35); x.globalAlpha = 1 })
  });
}
const PROMPT = `MIND MAP (the user asks to brainstorm, organise, map out, outline or summarise a topic as connected ideas, or to plan/structure a study subject, project or essay). Emit one \`\`\`mindmap block — the card draws an orbitable 3D idea map and an outline view.
 title: Central topic     lang: fa|en
 - Branch one              (one dash = main branch, two dashes "- -" = sub-idea, three = detail)
 - - Sub-idea
 - - - Detail
 - Branch two
4-7 main branches, 2-4 sub-ideas each, at most 3 levels, labels of 1-4 words. After the block add 2 sentences: how to use the map (what to start with, what connects).`;
PHX.register({ id: "mindmap", alias: ["mindmap", "mind-map", "brainstorm", "concept"], title: { en: "Mind map" }, building: { en: "Connecting ideas…", fa: "در حال اتصال ایده‌ها…" }, act: { en: "Drawing a mind map", fa: "رسم نقشهٔ ذهنی" },
  want: /(mind.?map|brainstorm|concept map|outline|organi[sz]e (my )?(ideas|thoughts)|map out|نقشه.?ذهنی|ذهن.?نگار|طوفان.?فکری|ایده.?پردازی|مفهومی)/i, prompt: PROMPT, mount });
})();
