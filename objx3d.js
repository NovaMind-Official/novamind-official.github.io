/* Phraortes · Object X-Ray 3D — ```object3d   Any device / tool / object as a clean orbitable 3D model with its internals: assembled, exploded, x-ray and cutaway views, tap a part to learn what it does. */
(function () {
"use strict";
if (!window.PHX || !window.G3D) return;
const U = PHX.u, esc = U.esc, clamp = U.clamp, G3 = G3D, M = G3.M, V = G3.V, PI = Math.PI;
const L = {
  en: { badge: "3D inside", asm: "Assembled", exp: "Exploded", xr: "X-ray", cut: "Cutaway", rot: "Auto-rotate", parts: "parts", amt: "Explode", tip: "Tap a part to see what it does · drag to orbit · pinch to zoom", outer: "Outer shell", inner: "Internal", core: "Core", mat: "Material", none: "Nothing to show yet.", nogl: "3D needs WebGL2, which this browser doesn't offer.", hint: "Tap any part" },
  fa: { badge: "سه‌بعدی از درون", asm: "سرهم", exp: "انفجاری", xr: "اشعهٔ ایکس", cut: "برش", rot: "چرخش خودکار", parts: "قطعه", amt: "باز شدن", tip: "روی هر قطعه بزن تا کارش را ببینی · بکش تا بچرخد · دو انگشتی زوم کن", outer: "پوستهٔ بیرونی", inner: "داخلی", core: "هسته", mat: "جنس", none: "هنوز چیزی برای نمایش نیست.", nogl: "نمایش سه‌بعدی به WebGL2 نیاز دارد که این مرورگر ندارد.", hint: "روی هر قطعه بزن" }
};
const MATS = {
  metal: { rough: .32, metal: .95 }, steel: { rough: .28, metal: .95 }, chrome: { rough: .12, metal: 1 }, aluminum: { rough: .4, metal: .9 }, copper: { rough: .3, metal: .95 },
  brass: { rough: .35, metal: .9 }, gold: { rough: .25, metal: 1 }, plastic: { rough: .5, metal: 0 }, rubber: { rough: .9, metal: 0 }, glass: { rough: .06, metal: .1, a: .35 },
  ceramic: { rough: .25, metal: 0 }, wood: { rough: .75, metal: 0 }, fabric: { rough: .95, metal: 0 }, pcb: { rough: .45, metal: .1 }, led: { rough: .3, metal: 0, glow: 1 }, screen: { rough: .08, metal: .1, glow: .6 }, liquid: { rough: .1, metal: 0, a: .6 }
};
const hex = (s, d) => { s = String(s || "").trim(); let m = s.match(/^#?([0-9a-f]{6})$/i); if (m) { const n = parseInt(m[1], 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255] } m = s.match(/^#?([0-9a-f]{3})$/i); if (m) { const t = m[1]; return [parseInt(t[0] + t[0], 16) / 255, parseInt(t[1] + t[1], 16) / 255, parseInt(t[2] + t[2], 16) / 255] } return d || [.7, .7, .72] };
const nums = s => (String(s || "").replace(/[۰-۹]/g, c => c.charCodeAt(0) - 1776).match(/-?\d*\.?\d+/g) || []).map(Number);
const SH = { box: 1, cyl: 1, cylx: 1, cylz: 1, sphere: 1, cone: 1 };
function parsePart(line, i) {
  const f = U.split(line, "|"); if (f.length < 4) return null;
  let shape = (f[1] || "box").toLowerCase().replace(/[^a-z]/g, ""); if (!SH[shape]) shape = shape === "cylinder" ? "cyl" : shape === "ball" ? "sphere" : "box";
  const p = nums(f[2]), s = nums(f[3]); if (p.length < 3 || !s.length) return null;
  let sz; if (shape === "box") sz = [s[0], s[1] == null ? s[0] : s[1], s[2] == null ? s[0] : s[2]]; else if (shape === "sphere") sz = [s[0], s[1] == null ? s[0] : s[1], s[2] == null ? s[0] : s[2]]; else sz = [s[0], s[1] == null ? s[0] : s[1], s[0]];
  if (!sz.every(x => isFinite(x) && x > 0)) return null;
  const mk = (f[5] || "plastic").toLowerCase().replace(/[^a-z]/g, ""), mat = MATS[mk] || MATS.plastic;
  let layer = (f[7] || "").toLowerCase(); layer = /out|shell|بیرون|پوست/.test(layer) ? "outer" : /core|هسته/.test(layer) ? "core" : "inner";
  return { id: i, name: f[0] || ("Part " + (i + 1)), shape, p, sz, col: hex(f[4]), mk, mat, desc: f[6] || "", layer };
}
/* half-extents (axis-aligned) for picking / bounds */
function half(q) {
  const s = q.sz; if (q.shape === "box") return [s[0] / 2, s[1] / 2, s[2] / 2]; if (q.shape === "sphere") return [s[0] / 2, s[1] / 2, s[2] / 2];
  if (q.shape === "cylx") return [s[1] / 2, s[0] / 2, s[0] / 2]; if (q.shape === "cylz") return [s[0] / 2, s[0] / 2, s[1] / 2]; return [s[0] / 2, s[1] / 2, s[0] / 2];
}
function rayBox(o, d, c, h) {
  let t0 = 0, t1 = 1e9; for (let k = 0; k < 3; k++) { const a = c[k] - h[k] - o[k], b = c[k] + h[k] - o[k]; if (Math.abs(d[k]) < 1e-8) { if (a > 0 || b < 0) return -1; continue } let u = a / d[k], w = b / d[k]; if (u > w) { const t = u; u = w; w = t } t0 = Math.max(t0, u); t1 = Math.min(t1, w); if (t0 > t1) return -1 } return t0
}
function mount(el, cfg, u) {
  const T = u.L(L), c = cfg.map;
  const parts = (cfg.all.part || []).map(parsePart).filter(Boolean).slice(0, 60);
  const title = c.title || c.name || "";
  el.innerHTML = u.head(T.badge, title, parts.length ? parts.length + " " + T.parts : "") + `<div class="ox-v" data-v style="position:relative;border-radius:18px;overflow:hidden;border:1px solid var(--ln);background:#0a0c11;margin:0 14px"></div><div class="phx-row" style="margin:10px 14px 0;flex-wrap:wrap" data-modes></div><div style="margin:2px 14px 0;display:flex;align-items:center;gap:10px" data-amtw><span class="phx-lbl" style="margin:0;white-space:nowrap">${esc(T.amt)}</span><input class="phx-rng" type="range" min="0" max="100" value="70" data-amt style="flex:1"></div><div data-info style="margin:8px 14px 0;padding:11px 13px;border-radius:14px;background:var(--bg1);border:1px solid var(--ln);min-height:64px;font:500 13px/1.55 'Inter Tight','Vazirmatn'" dir="auto"></div><div data-chips style="margin:10px 14px 0;display:flex;flex-wrap:wrap;gap:6px;max-height:112px;overflow:auto"></div><div class="phx-note">${esc(T.tip)}</div>`;
  const vEl = el.querySelector("[data-v]"), info = el.querySelector("[data-info]"), chips = el.querySelector("[data-chips]"), modesEl = el.querySelector("[data-modes]"), amt = el.querySelector("[data-amt]");
  if (!parts.length) { vEl.outerHTML = `<div class="phx-note">${esc(T.none)}</div>`; return }
  /* normalise: max dimension → 3 units, bottom on y=0 */
  let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
  parts.forEach(q => { const h = half(q); for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], q.p[k] - h[k]); mx[k] = Math.max(mx[k], q.p[k] + h[k]) } });
  const dim = Math.max(mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]) || 1, S = 3 / dim, ctr = [(mn[0] + mx[0]) / 2, mn[1], (mn[2] + mx[2]) / 2];
  parts.forEach(q => { q.c = [(q.p[0] - ctr[0]) * S, (q.p[1] - ctr[1]) * S, (q.p[2] - ctr[2]) * S]; q.s = q.sz.map(x => x * S); q.h = half({ shape: q.shape, sz: q.s }) });
  const H = (mx[1] - mn[1]) * S, W = (mx[0] - mn[0]) * S, D = (mx[2] - mn[2]) * S, C = [0, H / 2, 0], ext = Math.max(W, H, D);
  /* explode directions */
  parts.forEach((q, i) => {
    let v = V.sub(q.c, C); const l = V.len(v);
    if (l < .12) { const a = i * 2.399; v = [Math.cos(a) * .45, 1, Math.sin(a) * .45] }
    q.dir = V.nrm(v); q.k = (q.layer === "outer" ? 1.0 : q.layer === "inner" ? .62 : .34) * (.8 + .4 * ((i * 7) % 5) / 4)
  });
  const r = G3.create(vEl, { height: w => Math.round(clamp(w * .95, 300, 520)), bg: [.045, .05, .07], fog: .0, shadowR: 7, shadow: 1024, ldir: [.45, .85, .55], lcol: [2.4, 2.25, 2.1], sky: [.42, .5, .72], gnd: [.1, .09, .1] });
  if (!r) { vEl.innerHTML = `<div class="phx-note">${esc(T.nogl)}</div>`; return }
  r.cam.t = [0, H * .45, 0]; r.cam.d = Math.max(5.6, ext * 2.1); r.cam.yaw = .75; r.cam.pitch = .32; r.near = .2;
  let view = "exp", spin = true, e = 0, eT = .7, sel = -1, yawT = null, t0 = 0, dT = 0;
  const fitD = () => { dT = ext * (2.15 + 1.5 * (view === "exp" ? eT : 0)); r.cam.tT = [0, H * (.45 + .1 * (view === "exp" ? eT : 0)), 0] };
  const modeB = {}, mkB = (k, txt, fn) => { const b = document.createElement("button"); b.type = "button"; b.className = "phx-chip"; b.textContent = txt; b.addEventListener("click", fn); modesEl.appendChild(b); modeB[k] = b; return b };
  function setView(k) {
    view = k; Object.keys(modeB).forEach(x => modeB[x].classList.toggle("on", x === k));
    eT = k === "exp" ? amt.value / 100 : 0; amt.parentNode.style.display = k === "exp" ? "flex" : "none";
    if (k === "cut") yawT = 1.15; else yawT = null;
    fitD(); if (sel >= 0 && k === "xr" && parts[sel].layer === "outer") pick(-1)
  }
  mkB("asm", T.asm, () => setView("asm")); mkB("exp", T.exp, () => setView("exp")); mkB("xr", T.xr, () => setView("xr")); mkB("cut", T.cut, () => setView("cut"));
  const rb = mkB("rot", T.rot, () => { spin = !spin; rb.classList.toggle("on", spin) }); rb.classList.toggle("on", spin);
  amt.addEventListener("input", () => { eT = amt.value / 100; fitD(); amt.style.setProperty("--v", amt.value + "%") }); amt.style.setProperty("--v", "70%");
  const LAY = { outer: T.outer, inner: T.inner, core: T.core };
  function showInfo() {
    if (sel < 0) { info.innerHTML = `<span style="color:var(--mu)">${esc(T.hint)}</span>`; return }
    const q = parts[sel], sw = q.col.map(x => Math.round(x * 255)).join(",");
    info.innerHTML = `<div style="display:flex;align-items:center;gap:8px;font-weight:700"><i style="width:12px;height:12px;border-radius:4px;background:rgb(${sw});box-shadow:0 0 0 1px rgba(255,255,255,.25)"></i>${esc(q.name)}<span style="margin-inline-start:auto;font:600 10px 'IBM Plex Mono',monospace;letter-spacing:.1em;color:var(--mu);text-transform:uppercase">${esc(LAY[q.layer])} · ${esc(q.mk)}</span></div>${q.desc ? `<div style="margin-top:4px;color:var(--ink);opacity:.9">${esc(q.desc)}</div>` : ""}`
  }
  const chB = parts.map((q, i) => { const b = document.createElement("button"); b.type = "button"; b.className = "phx-chip"; b.style.cssText = "padding:5px 10px;font-size:11.5px"; b.textContent = q.name; b.addEventListener("click", () => pick(sel === i ? -1 : i)); chips.appendChild(b); return b });
  function pick(i) { sel = i; chB.forEach((b, k) => b.classList.toggle("on", k === i)); showInfo(); if (i >= 0) r.userT = performance.now() }
  /* world offset of a part for the current explode amount */
  const off = q => { const a = e * ext * .8 * q.k; return [q.dir[0] * a, q.dir[1] * a, q.dir[2] * a] };
  const visible = q => !(view === "xr" && q.layer === "outer");
  r.orbit({ minD: 2, maxD: 22, minP: -.1, maxP: 1.45, free: true, onTap: (sx, sy) => {
    const ray = r.ray(sx, sy); let best = -1, bt = 1e9;
    parts.forEach((q, i) => { if (!visible(q)) return; if (view === "cut" && q.layer === "outer" && q.shape !== "box") return; const o = off(q), cc = [q.c[0] + o[0], q.c[1] + o[1], q.c[2] + o[2]], t = rayBox(ray.o, ray.d, cc, q.h); if (t >= 0 && t < bt) { bt = t; best = i } });
    pick(best === sel ? -1 : best)
  } });
  const geoCache = {}; const cone = () => geoCache.cone || (geoCache.cone = r.geo.lathe([[0, -.5], [1, -.5], [0, .5]], 40));
  function drawPart(q, i) {
    const o = off(q); let p = [q.c[0] + o[0], q.c[1] + o[1], q.c[2] + o[2]], s = q.s.slice(), a = q.mat.a == null ? 1 : q.mat.a;
    const m = { c: q.col, rough: q.mat.rough, metal: q.mat.metal, a: a, rim: .1 };
    if (q.mat.glow) m.em = q.col.map(x => x * q.mat.glow * 1.6);
    if (view === "xr" && q.layer === "outer") return;
    if (view === "cut" && q.layer === "outer") { if (q.shape === "box") { s = [s[0] / 2, s[1], s[2]]; p = [p[0] - s[0] / 2, p[1], p[2]] } else { m.a = Math.min(a, .2) } m.rs = false }
    if (view === "xr" && q.layer === "inner") m.rim = .3;
    if (sel === i) { const k = .5 + .25 * Math.sin(performance.now() / 260); m.em = (m.em || [0, 0, 0]).map((x, j) => x + [.55, .38, .06][j] * k) }
    else if (sel >= 0) { m.a = Math.min(m.a, .5) }
    let g = r.geo.box, rot = null, sc = s;
    if (q.shape === "sphere") { g = r.geo.sphere; sc = [s[0] / 2, s[1] / 2, s[2] / 2] }
    else if (q.shape === "cyl") { g = r.geo.cyl; sc = [s[0] / 2, s[1], s[2] / 2] }
    else if (q.shape === "cylx") { g = r.geo.cyl; sc = [s[0] / 2, s[1], s[2] / 2]; rot = [0, 0, PI / 2] }
    else if (q.shape === "cylz") { g = r.geo.cyl; sc = [s[0] / 2, s[1], s[2] / 2]; rot = [PI / 2, 0, 0] }
    else if (q.shape === "cone") { g = cone(); sc = [s[0] / 2, s[1], s[2] / 2] }
    if (q.shape === "cylx" || q.shape === "cylz") sc = [q.s[0] / 2, q.s[1], q.s[0] / 2];
    r.draw(g, M.trs(p, rot, sc), m)
  }
  showInfo(); setView("exp");
  u.loop(el, (dt, t) => {
    if (!vEl.offsetParent) return; t0 += dt;
    if (t0 < .7) e = 0; else e += (eT - e) * Math.min(1, dt * 3.2);
    const kk = Math.min(1, dt * 2.2); if (dT && r.idle()) { r.cam.d += (dT - r.cam.d) * kk; const tt = r.cam.tT; if (tt) r.cam.t = r.cam.t.map((x, j) => x + (tt[j] - x) * kk) }
    if (yawT != null) { let d = yawT - r.cam.yaw; r.cam.yaw += d * Math.min(1, dt * 3) } else if (spin && r.idle() && sel < 0) r.cam.yaw += dt * .22;
    r.begin();
    r.ground(30, [.075, .08, .1], { rough: .55 });
    parts.forEach(drawPart);
    r.end();
    if (sel >= 0) {
      const q = parts[sel], o = off(q), pt = r.proj([q.c[0] + o[0], q.c[1] + o[1] + q.h[1], q.c[2] + o[2]]); if (pt[2] > 0) {
        const x = r.ovc, tx = clamp(pt[0], 40, r.w - 40), ty = Math.max(24, pt[1] - 26); x.save(); x.font = "600 12px 'Inter Tight','Vazirmatn',sans-serif"; const w = x.measureText(q.name).width + 18;
        x.strokeStyle = "rgba(232,196,104,.8)"; x.lineWidth = 1.2; x.beginPath(); x.moveTo(pt[0], pt[1]); x.lineTo(tx, ty + 12); x.stroke();
        x.fillStyle = "rgba(10,8,5,.88)"; x.beginPath(); x.roundRect ? x.roundRect(tx - w / 2, ty - 10, w, 22, 8) : x.rect(tx - w / 2, ty - 10, w, 22); x.fill(); x.strokeStyle = "rgba(232,196,104,.6)"; x.stroke();
        x.fillStyle = "#F5EEDD"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(q.name, tx, ty + 1); x.restore()
      }
    }
  });
}
const PROMPT = `3D INSIDE OF AN OBJECT (the user names or photographs a device, tool, machine, appliance, gadget, vehicle part, instrument or any physical object and wants to see it in 3D with its internal parts / how it works inside / exploded view / cutaway). Emit one \`\`\`object3d block — the card draws a clean orbitable 3D model with Assembled / Exploded / X-ray / Cutaway views; tapping a part shows what it does. If the user sent a photo, identify the object first and model what you see (state your confidence if unsure).
 title: Object name
 part: Name | shape | x y z | size | #color | material | what it does (one short sentence) | layer
RULES: 14-32 part: lines, one per physical component, ordered outer → inner. y is up. Use any consistent unit (mm or cm) — the card rescales; keep the object centred on x=0,z=0 with its base at y≈0.
 shape: box (size = w h d) | cyl (size = diameter height, axis Y) | cylx (diameter length, axis X) | cylz (diameter length, axis Z) | sphere (size = diameter) | cone (diameter height)
 material: metal steel chrome aluminum copper brass gold plastic rubber glass ceramic wood fabric pcb led screen liquid
 layer: outer (casing/shell/cover — hidden in X-ray, half-cut in Cutaway) | inner (mechanisms) | core (motor, battery, chip, heart of the object)
Build it like a real teardown: casing halves, then mechanisms, fasteners (screws as small cyl), wires/cables (thin cyl), gears (flat wide cyl), springs, boards (thin box, pcb), chips (small boxes), batteries, motors (cyl), lenses (cyl + sphere), buttons/switches, handles. Parts must be positioned so they fit inside each other realistically and do not float apart. Use varied accurate colors (#hex) and materials. Example line: part: Stator | cylx | 0 12 0 | 38 52 | #b87333 | copper | Copper windings that create the rotating magnetic field | inner
After the block add 2-3 sentences in the user's language: how the object works inside and the most important part.`;
PHX.register({ id: "object3d", alias: ["object3d", "inside3d", "xray3d", "teardown", "exploded", "cutaway"], title: { en: "3D inside" }, building: { en: "Disassembling the object…", fa: "در حال باز کردن قطعات…" }, act: { en: "Modelling the inside", fa: "ساخت مدل درونی" },
  want: /(exploded view|cut.?away|teardown|tear down|inside (of )?(a |an |the )?\w+ in 3d|internal (parts|structure|components)|how .{0,30} works inside|x.?ray (view|of)|3d.{0,20}(inside|internals?|internal parts)|نمای انفجاری|داخل(ش|\s?\S{0,12})?.{0,20}(سه.?بعدی|3d)|(سه.?بعدی|3d).{0,25}(داخل|درون|قطعات|اجزا)|قطعات (داخلی|درونی)|اجزای (داخلی|درونی)|ساختار (داخلی|درونی)|درون (ابزار|دستگاه|وسیله)|از داخل)/i, prompt: PROMPT, mount });
})();
