/* Phraortes · City 3D — ```city3d   Orbitable 3D city / skyscraper with facades, rooftops, street life and a structural cutaway (steel frame, cores, floors). */
(function () {
"use strict";
if (!window.PHX || !window.G3D) return;
const U = PHX.u, esc = U.esc, clamp = U.clamp, G3 = G3D, M = G3.M, V = G3.V, PI = Math.PI;
const L = {
  en: { badge: "3D city", ext: "Exterior", xr: "Structure", sc: { manhattan: "Manhattan", downtown: "Downtown", tower: "Tower", street: "Street" }, rot: "Auto-rotate", floors: "floors", h: "m", note: "Drag to orbit · pinch to zoom · Structure shows the steel frame, cores and floors", nogl: "3D needs WebGL2, which this browser doesn't offer.", load: "Building the city…" },
  fa: { badge: "شهر سه‌بعدی", ext: "نمای بیرونی", xr: "اسکلت", sc: { manhattan: "منهتن", downtown: "مرکز شهر", tower: "برج", street: "خیابان" }, rot: "چرخش خودکار", floors: "طبقه", h: "متر", note: "بکش تا بچرخد · دو انگشتی زوم کن · «اسکلت» قاب فولادی، هستهٔ آسانسور و طبقه‌ها را نشان می‌دهد", nogl: "نمایش سه‌بعدی به WebGL2 نیاز دارد که این مرورگر ندارد.", load: "در حال ساخت شهر…" }
};
function mount(el, cfg, u) {
  const T = u.L(L), c = cfg.map;
  const STY = ["white", "conc", "lime", "brick", "glass", "dark"];
  let scene = ["manhattan", "downtown", "tower", "street"].includes((c.scene || "").toLowerCase()) ? c.scene.toLowerCase() : (c.floors || (cfg.all.tier || []).length ? "tower" : "manhattan");
  let view = "ext", spin = true;
  const hs = STY.includes((c.style || "").toLowerCase()) ? c.style.toLowerCase() : "lime";
  const FL = clamp(Math.round(+c.floors || 60), 8, 160), HFH = .038;
  /* hero tower tiers (from `tier:` lines or an automatic set-back profile) */
  let tiers = (cfg.all.tier || []).map(t => u.split(t).map(x => parseFloat(x))).filter(a => a.length >= 4 && a.every(x => isFinite(x))).map(a => [a[0], a[1], a[2] / 100, a[3] / 100]).sort((p, q) => p[0] - q[0]).slice(0, 10);
  if (!tiers.length) { const f = FL; tiers = f < 20 ? [[0, f, .6, .45]] : [[0, Math.round(f * .18), 1.2, .8], [Math.round(f * .18), Math.round(f * .55), .9, .62], [Math.round(f * .55), f, .6, .46]] }
  const heroFloors = Math.max(...tiers.map(t => t[1])), title = c.title || c.name || (scene === "manhattan" ? "Empire State Building" : "");
  el.innerHTML = u.head(T.badge, title, `${scene === "manhattan" ? 102 : scene === "downtown" ? 150 : heroFloors} ${T.floors}`) + `<div class="phx-row" style="margin-bottom:8px;flex-wrap:wrap" data-chips></div><div class="c3-v" data-v style="position:relative;border-radius:18px;overflow:hidden;border:1px solid var(--ln);background:#0b0d12"></div><div class="phx-row" style="margin-top:10px;flex-wrap:wrap" data-ctl></div><div class="phx-note">${T.note}</div>`;
  const vEl = el.querySelector("[data-v]"); window.__c3 = null;
  const r = G3.create(vEl, { height: w => Math.round(clamp(w * .85, 280, 460)), bg: [.7, .75, .82], fog: .026, shadowR: 16, shadow: 1024 });
  window.__c3 = r; if (!r) { vEl.innerHTML = `<div class="phx-note">${T.nogl}</div>`; return }
  const chips = el.querySelector("[data-chips]"), ctl = el.querySelector("[data-ctl]");
  const mkBtn = (txt, fn, cls) => { const b = document.createElement("button"); b.className = "phx-btn " + (cls || "s"); b.textContent = txt; b.addEventListener("click", fn); return b };
  const sB = {}, vB = {};
  ["manhattan", "downtown", "tower", "street"].forEach(k => { sB[k] = mkBtn(T.sc[k], () => { scene = k; build() }); chips.appendChild(sB[k]) });
  [["ext", T.ext], ["xr", T.xr]].forEach(([k, t]) => { vB[k] = mkBtn(t, () => { view = k; build() }); ctl.appendChild(vB[k]) });
  const rb = mkBtn(T.rot, () => { spin = !spin; rb.style.opacity = spin ? 1 : .5 }); ctl.appendChild(rb);
  const ov = document.createElement("div"); ov.style.cssText = "position:absolute;inset:0;display:none;align-items:center;justify-content:center;background:rgba(10,12,16,.7);color:#fff;font:600 14px 'Inter Tight','Vazirmatn'"; ov.textContent = T.load; vEl.appendChild(ov);
const K = W3D.make(r, { style: hs, tiers });
let busy = false;
function build() {
  if (busy) return; busy = true; ov.style.display = "flex";
  Object.entries(sB).forEach(([k, b]) => b.style.outline = k === scene ? "2px solid var(--ac,#E8C468)" : "none"); Object.entries(vB).forEach(([k, b]) => b.style.outline = k === view ? "2px solid var(--ac,#E8C468)" : "none");
  setTimeout(() => { try { const o = K.buildScene(scene, view); Object.assign(r.cam, o.cam); Object.assign(r.light, o.light); r.bg = o.bg; SKYON = o.sky } catch (e) { console.error(e) } ov.style.display = "none"; busy = false }, 30)
}
let SKYON = false;
r.orbit({ minD: .5, maxD: 34, minP: -.05, maxP: 1.45, free: true });
let lastBuilt = 0; build();
u.loop(el, (dt, t) => {
  if (!vEl.offsetParent || busy) return; if (scene === "street" && view !== "xr") { K.stepDyn(Math.min(dt, .05)); } if (spin && r.idle()) r.cam.yaw += dt * .12;
  r.begin(); if (scene === "street") K.drawDyn(); else if (scene === "manhattan" && view !== "xr") K.drawAv(Math.min(dt, .05)); if (SKYON) r.draw(r.geo.sphere, M.trs(r.cam.t, null, [-100, -100, -100]), { c: [1, 1, 1], tex: K.SKY.cur, unlit: true, sh: false, rim: 0 }); r.end()
});
}
const PROMPT = `3D CITY / BUILDING (the user asks to see, build or model a skyscraper, tower, building, city, skyline or famous landmark in 3D, or sends a photo of one). Emit one \`\`\`city3d block — the card draws an orbitable 3D model with detailed facades, rooftops, streets and a structural cutaway (steel frame, elevator core, floors).
 title: Name of the building / place
 scene: manhattan | downtown | tower | street     (manhattan = Empire State + Manhattan grid with moving traffic; downtown = glass-tower skyline; tower = a custom tower inside a city; street = street level with shops, traffic, pedestrians and traffic lights)
 floors: 60                               (for scene tower; 10-150)
 style: lime | glass | dark | white | brick | conc     (facade material)
 tier: 0 | 12 | 120 | 80                  (optional, repeatable: from-floor | to-floor | width m | depth m — builds set-backs; widths 40-160)
After the block add 2-3 sentences about the real building (height, year, structure) in the user's language.`;
PHX.register({ id: "city3d", alias: ["city3d", "city", "skyscraper", "building3d"], title: { en: "3D city" }, building: { en: "Building the city…", fa: "در حال ساخت شهر…" }, act: { en: "Modelling a 3D city", fa: "ساخت شهر سه‌بعدی" },
  want: /(skyscraper|skyline|empire state|burj|tower in 3d|3d (city|building|tower)|city in 3d|آسمان.?خراش|برج|شهر.{0,6}(سه.?بعدی|3d)|ساختمان.{0,8}(سه.?بعدی|3d)|امپایر)/i, prompt: PROMPT, mount });
})();
