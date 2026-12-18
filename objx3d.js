/* Phraortes · Object X-Ray 3D — ```object3d   Any device / tool / object as a clean orbitable 3D model with its internals: assembled, exploded, x-ray and cutaway views, tap a part to learn what it does. */
(function () {
"use strict";
if (!window.PHX || !window.G3D) return;
const U = PHX.u, esc = U.esc, clamp = U.clamp, G3 = G3D, M = G3.M, V = G3.V, PI = Math.PI;
const L = {
  en: { badge: "3D inside", asm: "Assembled", exp: "Exploded", xr: "X-ray", cut: "Cutaway", run: "Run", tour: "Part tour", rot: "Auto-rotate", parts: "parts", amt: "Explode", tip: "Tap a part to see what it does · drag to orbit · pinch to zoom", outer: "Outer shell", inner: "Internal", core: "Core", mat: "Material", none: "Nothing to show yet.", nogl: "3D needs WebGL2, which this browser doesn't offer.", hint: "Tap any part" },
  fa: { badge: "سه‌بعدی از درون", asm: "سرهم", exp: "انفجاری", xr: "اشعهٔ ایکس", cut: "برش", run: "اجرا", tour: "تور قطعات", rot: "چرخش خودکار", parts: "قطعه", amt: "باز شدن", tip: "روی هر قطعه بزن تا کارش را ببینی · بکش تا بچرخد · دو انگشتی زوم کن", outer: "پوستهٔ بیرونی", inner: "داخلی", core: "هسته", mat: "جنس", none: "هنوز چیزی برای نمایش نیست.", nogl: "نمایش سه‌بعدی به WebGL2 نیاز دارد که این مرورگر ندارد.", hint: "روی هر قطعه بزن" }
};
const MATS = {
  metal: { rough: .32, metal: .95 }, steel: { rough: .28, metal: .95 }, chrome: { rough: .12, metal: 1 }, aluminum: { rough: .4, metal: .9 }, copper: { rough: .3, metal: .95 },
  brass: { rough: .35, metal: .9 }, gold: { rough: .25, metal: 1 }, plastic: { rough: .5, metal: 0 }, rubber: { rough: .9, metal: 0 }, glass: { rough: .06, metal: .1, a: .35 },
  ceramic: { rough: .25, metal: 0 }, wood: { rough: .75, metal: 0 }, fabric: { rough: .95, metal: 0 }, pcb: { rough: .45, metal: .1 }, led: { rough: .3, metal: 0, glow: 1 }, screen: { rough: .08, metal: .1, glow: .6 }, liquid: { rough: .1, metal: 0, a: .6 }
};
const hex = (s, d) => { s = String(s || "").trim(); let m = s.match(/^#?([0-9a-f]{6})$/i); if (m) { const n = parseInt(m[1], 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255] } m = s.match(/^#?([0-9a-f]{3})$/i); if (m) { const t = m[1]; return [parseInt(t[0] + t[0], 16) / 255, parseInt(t[1] + t[1], 16) / 255, parseInt(t[2] + t[2], 16) / 255] } return d || [.7, .7, .72] };
const SH = { box: 1, rbox: 1, cyl: 1, cylx: 1, cylz: 1, sphere: 1, cone: 1, torus: 1, gear: 1, hex: 1, screw: 1, spring: 1, pipe: 1, fan: 1, lathe: 1, dome: 1, capsule: 1, disc: 1, lens: 1 };
/* ---- procedural mesh library (all meshes are built in the part's own units, axis = Y) ---- */
const GM = (() => {
  const nrm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l] }, sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const B = () => ({ P: [], N: [], T: [], I: [] });
  const vtx = (g, p, n) => { g.P.push(p[0], p[1], p[2]); g.N.push(n[0], n[1], n[2]); g.T.push(0, 0); return g.P.length / 3 - 1 };
  const tri = (g, a, b, c, flat) => { const n = nrm(crs(sub(b, a), sub(c, a))), i = vtx(g, a, n); vtx(g, b, n); vtx(g, c, n); g.I.push(i, i + 1, i + 2) };
  const quad = (g, a, b, c, d) => { tri(g, a, b, c); tri(g, a, c, d) };
  /* extruded polygon with optional bore: poly = [[x,z],…] ccw seen from +y; h = thickness; bore radius ri (0 = none) */
  function prism(poly, h, ri) {
    const g = B(), n = poly.length, y0 = -h / 2, y1 = h / 2, P3 = (p, y) => [p[0], y, p[1]];
    for (let i = 0; i < n; i++) { const a = poly[i], b = poly[(i + 1) % n]; quad(g, P3(a, y0), P3(b, y0), P3(b, y1), P3(a, y1)) }
    if (ri > 0) {
      const bc = poly.map((p, i) => { const an = Math.atan2(p[1], p[0]); return [Math.cos(an) * ri, Math.sin(an) * ri] });
      for (let i = 0; i < n; i++) { const a = poly[i], b = poly[(i + 1) % n], c = bc[i], d = bc[(i + 1) % n]; quad(g, P3(a, y1), P3(b, y1), P3(d, y1), P3(c, y1)); quad(g, P3(c, y0), P3(d, y0), P3(b, y0), P3(a, y0)); quad(g, P3(c, y1), P3(d, y1), P3(d, y0), P3(c, y0)) }
    } else { for (let i = 0; i < n; i++) { const a = poly[i], b = poly[(i + 1) % n]; tri(g, [0, y1, 0], P3(b, y1), P3(a, y1)); tri(g, [0, y0, 0], P3(a, y0), P3(b, y0)) } }
    return g
  }
  const ngon = (n, R, rot) => Array.from({ length: n }, (_, i) => { const a = (rot || 0) + i / n * Math.PI * 2; return [Math.cos(a) * R, Math.sin(a) * R] });
  function gearPoly(teeth, R, depth) {
    const poly = [], ri = R - depth; for (let i = 0; i < teeth; i++) { const a0 = i / teeth * Math.PI * 2, st = Math.PI * 2 / teeth, f = [[0, ri], [.18, ri], [.30, R], [.52, R], [.64, ri]]; f.forEach(([t, r]) => poly.push([Math.cos(a0 + t * st) * r, Math.sin(a0 + t * st) * r])) } return poly
  }
  /* rounded box (w,h,d, corner radius r) */
  function rbox(w, h, d, r) {
    r = Math.max(.0001, Math.min(r, Math.min(w, h, d) / 2 - .0001)); const g = B(), n = 6, hx = w / 2, hy = h / 2, hz = d / 2, bx = hx - r, by = hy - r, bz = hz - r;
    const face = (ax) => { const u = (ax + 1) % 3, v = (ax + 2) % 3; [1, -1].forEach(sg => { const base = g.P.length / 3; for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) { let p = [0, 0, 0]; p[ax] = sg * .5; p[u] = i / n - .5; p[v] = j / n - .5; p = [p[0] * w, p[1] * h, p[2] * d]; const q = [Math.max(-bx, Math.min(bx, p[0])), Math.max(-by, Math.min(by, p[1])), Math.max(-bz, Math.min(bz, p[2]))], nn = nrm(sub(p, q)), pos = [q[0] + nn[0] * r, q[1] + nn[1] * r, q[2] + nn[2] * r]; vtx(g, pos, nn) } for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const a = base + i * (n + 1) + j, b = a + 1, c = a + n + 1, dd = c + 1; if (sg > 0 === (ax !== 1)) g.I.push(a, c, b, b, c, dd); else g.I.push(a, b, c, b, dd, c) } }) };
    face(0); face(1); face(2);
    /* fix winding by testing normals */ for (let k = 0; k < g.I.length; k += 3) { const a = g.I[k], b = g.I[k + 1], c = g.I[k + 2], pa = [g.P[a * 3], g.P[a * 3 + 1], g.P[a * 3 + 2]], pb = [g.P[b * 3], g.P[b * 3 + 1], g.P[b * 3 + 2]], pc = [g.P[c * 3], g.P[c * 3 + 1], g.P[c * 3 + 2]], fn = crs(sub(pb, pa), sub(pc, pa)), vn = [g.N[a * 3], g.N[a * 3 + 1], g.N[a * 3 + 2]]; if (fn[0] * vn[0] + fn[1] * vn[1] + fn[2] * vn[2] < 0) { g.I[k + 1] = c; g.I[k + 2] = b } }
    return g
  }
  /* tube swept along a path of [x,y,z] points */
  function tube(path, rad, seg, closed) {
    seg = seg || 10; const g = B(), n = path.length; let up = [0, 1, 0];
    const ring = [];
    for (let i = 0; i < n; i++) {
      const a = path[Math.max(0, i - 1)], b = path[Math.min(n - 1, i + 1)], t = nrm(sub(b, a)); if (Math.abs(t[1]) > .95) up = [1, 0, 0]; else up = [0, 1, 0];
      const sd = nrm(crs(t, up)), u2 = crs(sd, t), r = [];
      for (let j = 0; j <= seg; j++) { const an = j / seg * Math.PI * 2, c = Math.cos(an), s = Math.sin(an), nn = [sd[0] * c + u2[0] * s, sd[1] * c + u2[1] * s, sd[2] * c + u2[2] * s]; r.push(vtx(g, [path[i][0] + nn[0] * rad, path[i][1] + nn[1] * rad, path[i][2] + nn[2] * rad], nn)) }
      ring.push(r)
    }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) { const a = ring[i][j], b = ring[i][j + 1], c = ring[i + 1][j], d = ring[i + 1][j + 1]; g.I.push(a, c, b, b, c, d) }
    [0, n - 1].forEach(k => { const t = nrm(sub(path[Math.min(n - 1, k + 1)], path[Math.max(0, k - 1)])), sg = k ? 1 : -1, c = vtx(g, path[k], [t[0] * sg, t[1] * sg, t[2] * sg]); const base = ring[k]; for (let j = 0; j < seg; j++) { g.I.push(c, base[j], base[j + 1]) } });
    return g
  }
  const torus = (R, r) => { const path = []; for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI * 2; path.push([Math.cos(a) * R, 0, Math.sin(a) * R]) } const g = tube(path, r, 14); return g };
  /* lathe profiles: [[r,y],…] */
  const PR = {
    dome: [[1, -.5], [.995, -.4], [.95, -.28], [.84, -.14], [.7, -.03], [.5, .08], [.28, .17], [.1, .2], [0, .21]].map(p => [p[0], p[1]]),
    capsule: (() => { const a = []; for (let i = 0; i <= 8; i++) { const t = i / 8 * Math.PI / 2; a.push([Math.cos(t), -.5 + .5 - Math.sin(t) * .5 - .0 ]) } return a })(),
    disc: [[0, -.5], [.98, -.5], [1, -.45], [1, .45], [.98, .5], [0, .5]],
    lens: [[0, -.5], [.35, -.46], [.7, -.35], [.92, -.18], [1, 0], [.92, .18], [.7, .35], [.35, .46], [0, .5]]
  };
  return { prism, ngon, gearPoly, rbox, tube, torus, PR, B, vtx, quad, tri, nrm, crs, sub }
})();
const nums = s => (String(s || "").replace(/[۰-۹]/g, c => c.charCodeAt(0) - 1776).match(/-?\d*\.?\d+/g) || []).map(Number);
function parsePart(line, i) {
  const f = U.split(line, "|"); if (f.length < 4) return null;
  let shape = (f[1] || "box").toLowerCase().replace(/[^a-z]/g, ""); const alias = { cylinder: "cyl", ball: "sphere", roundbox: "rbox", roundedbox: "rbox", bolt: "screw", nut: "hex", ring: "torus", washer: "disc", wire: "pipe", cable: "pipe", hose: "pipe", coil: "spring", propeller: "fan", blade: "fan", bottle: "lathe", cup: "lathe" };
  shape = alias[shape] || shape; if (!SH[shape]) shape = "box";
  let p = nums(f[2]), s = nums(f[3]); const ex = f[10] || "", rot = nums(f[8]).slice(0, 3), anim = nums(f[9])[0] || 0;
  if (shape !== "pipe" && (p.length < 3 || !s.length)) return null; if (shape === "pipe" && !s.length) return null;
  let sz, pr = null, path = null;
  const S1 = (k, d) => s[k] == null ? (d == null ? s[0] : d) : s[k];
  if (shape === "box") sz = [s[0], S1(1), S1(2)];
  else if (shape === "rbox") sz = [s[0], S1(1), S1(2), S1(3, Math.min(s[0], S1(1), S1(2)) * .12)];
  else if (shape === "sphere") sz = [s[0], S1(1), S1(2)];
  else if (shape === "torus") sz = [s[0], S1(1, s[0] * .15)];
  else if (shape === "gear") sz = [s[0], S1(1, s[0] * .15), Math.round(S1(2, Math.max(8, Math.round(s[0] / 3))))];
  else if (shape === "hex") sz = [s[0], S1(1, s[0] * .5)];
  else if (shape === "screw") sz = [s[0], S1(1, s[0] * 4)];
  else if (shape === "spring") sz = [s[0], S1(1, s[0] * 2), S1(2, 8), S1(3, s[0] * .12)];
  else if (shape === "fan") sz = [s[0], S1(1, s[0] * .1), Math.round(S1(2, 5))];
  else if (shape === "pipe") { sz = [s[0], s[0], s[0]]; path = ex.split(";").map(nums).filter(a => a.length >= 3).slice(0, 40); if (path.length < 2) return null; p = [0, 1, 2].map(k => path.reduce((a, b) => a + b[k], 0) / path.length) }
  else if (shape === "lathe") { sz = [s[0], S1(1)]; pr = ex.split(",").map(t => nums(t.replace(":", " "))).filter(a => a.length >= 2).map(a => [Math.abs(a[0]), a[1]]); if (pr.length < 2) pr = [[0, -.5], [1, -.5], [1, .5], [0.9, .5], [.9, -.4], [0, -.4]] }
  else sz = [s[0], S1(1), s[0]];
  if (!sz.every(x => isFinite(x) && x > 0)) return null;
  const mk = (f[5] || "plastic").toLowerCase().replace(/[^a-z]/g, ""), mat = MATS[mk] || MATS.plastic;
  let layer = (f[7] || "").toLowerCase(); layer = /out|shell|بیرون|پوست/.test(layer) ? "outer" : /core|هسته/.test(layer) ? "core" : "inner";
  return { id: i, name: f[0] || ("Part " + (i + 1)), shape, p, sz, col: hex(f[4]), mk, mat, desc: f[6] || "", layer, rot: rot.length === 3 ? rot.map(x => x * PI / 180) : null, anim: anim * PI / 180, pr, path, ex }
}
/* build (cached) mesh for new-style shapes, in the part's own units; returns {geo, h:[hx,hy,hz]} (local half extents, before rotation) */
function meshFor(r, q, cache) {
  const k = q.shape + "|" + q.sz.join(",") + "|" + (q.pr ? q.pr.join(";") : "") + "|" + (q.path ? q.path.join(";") : ""); if (cache[k]) return cache[k]; const s = q.sz; let g, h, g2;
  const up = d => r.mesh(d);
  if (q.shape === "rbox") { g = GM.rbox(s[0], s[1], s[2], s[3]); h = [s[0] / 2, s[1] / 2, s[2] / 2] }
  else if (q.shape === "torus") { g = GM.torus(s[0] / 2 - s[1] / 2, s[1] / 2); h = [s[0] / 2, s[1] / 2, s[0] / 2] }
  else if (q.shape === "gear") { g = GM.prism(GM.gearPoly(s[2], s[0] / 2, Math.max(s[0] * .07, .0001)), s[1], s[0] * .12); h = [s[0] / 2, s[1] / 2, s[0] / 2] }
  else if (q.shape === "hex") { g = GM.prism(GM.ngon(6, s[0] / 2, Math.PI / 6), s[1], s[0] * .22); h = [s[0] / 2, s[1] / 2, s[0] / 2] }
  else if (q.shape === "screw") { const d = s[0], L = s[1], hd = d * 1.7, hh = d * .7, items = []; const pr = [[0, -L / 2 - hh], [hd / 2 * .92, -L / 2 - hh], [hd / 2, -L / 2 - hh * .85], [hd / 2, -L / 2 - hh * .1], [hd / 2 * .9, -L / 2], [d / 2, -L / 2]]; const nt = Math.max(5, Math.round(L / (d * .28))); for (let i = 0; i <= nt; i++) { const y = -L / 2 + L * i / nt; pr.push([d / 2, y - L / nt * .1]); pr.push([d / 2 * .78, y + L / nt * .3]) } pr.push([d / 2 * .55, L / 2 - d * .1], [0, L / 2]); h = [hd / 2, (L + hh) / 2, hd / 2]; cache[k] = { geo: r.geo.lathe(pr, 24), h }; return cache[k] }
  else if (q.shape === "spring") { const R = s[0] / 2, Lh = s[1], co = s[2], w = s[3] / 2, pts = []; const n = Math.round(co * 16); for (let i = 0; i <= n; i++) { const a = i / 16 * Math.PI * 2; pts.push([Math.cos(a) * R, -Lh / 2 + Lh * i / n, Math.sin(a) * R]) } g = GM.tube(pts, w, 8); h = [R + w, Lh / 2 + w, R + w] }
  else if (q.shape === "pipe") { const c = q.p, pts = q.path.map(a => [a[0] - c[0], a[1] - c[1], a[2] - c[2]]), sm = []; for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], pa = pts[Math.max(0, i - 1)], nb = pts[Math.min(pts.length - 1, i + 2)]; for (let t = 0; t < 6; t++) { const u = t / 6, u2 = u * u, u3 = u2 * u; sm.push([0, 1, 2].map(k => .5 * ((2 * a[k]) + (-pa[k] + b[k]) * u + (2 * pa[k] - 5 * a[k] + 4 * b[k] - nb[k]) * u2 + (-pa[k] + 3 * a[k] - 3 * b[k] + nb[k]) * u3))) } } sm.push(pts[pts.length - 1]); g = GM.tube(sm, s[0] / 2, 8); let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; sm.forEach(p => { for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], p[k]); mx[k] = Math.max(mx[k], p[k]) } }); h = [(mx[0] - mn[0]) / 2 + s[0] / 2, (mx[1] - mn[1]) / 2 + s[0] / 2, (mx[2] - mn[2]) / 2 + s[0] / 2] }
  else if (q.shape === "fan") { const R = s[0] / 2, t = s[1], nb = Math.max(2, s[2]), hub = R * .18, g1 = GM.B(); const addBox = (ang) => { const w = R - hub, c = Math.cos(ang), sn = Math.sin(ang); const pts = []; const tw = .5; for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) for (let cc = 0; cc < 2; cc++) { let x = hub + a * w, y = (b - .5) * t, z = (cc - .5) * R * .42 * (1 - .35 * a); const tilt = .5 * (x - hub) / w; const y2 = y + z * Math.sin(tilt), z2 = z * Math.cos(tilt); pts.push([x * c - z2 * sn, y2, x * sn + z2 * c]) } const F = [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]]; F.forEach(f => GM.quad(g1, pts[f[0]], pts[f[1]], pts[f[2]], pts[f[3]])) }; for (let i = 0; i < nb; i++) addBox(i / nb * Math.PI * 2); const hubG = GM.prism(GM.ngon(24, hub * 1.15), t * 1.6, 0); const o = g1.P.length / 3; g1.P.push(...hubG.P); g1.N.push(...hubG.N); g1.T.push(...hubG.T); hubG.I.forEach(i => g1.I.push(i + o)); g = g1; h = [R, t * .8 + R * .18, R] }
  else if (q.shape === "lathe") { let mxr = Math.max(...q.pr.map(p => p[0])) || 1, ys = q.pr.map(p => p[1]), y0 = Math.min(...ys), y1 = Math.max(...ys), yr = (y1 - y0) || 1; const pr = q.pr.map(p => [p[0] / mxr * s[0] / 2, (p[1] - (y0 + y1) / 2) / yr * s[1]]); const geo = r.geo.lathe(pr, 48); cache[k] = { geo, h: [s[0] / 2, s[1] / 2, s[0] / 2] }; return cache[k] }
  else { /* dome capsule disc lens → lathe presets scaled */ const pr = q.shape === "dome" ? GM.PR.dome : q.shape === "disc" ? GM.PR.disc : q.shape === "lens" ? GM.PR.lens : (() => { const a = [], R = 1; for (let i = 0; i <= 8; i++) { const t = i / 8 * Math.PI / 2; a.push([Math.sin(t) * .5, -.5 + (1 - Math.cos(t)) * .25 - .0]) } return a })(); const cap = []; if (q.shape === "capsule") { const e = s[0] / 2, L = s[1]; for (let i = 0; i <= 10; i++) { const t = i / 10 * Math.PI / 2; cap.push([Math.sin(t) * e, -L / 2 + e - Math.cos(t) * e]) } for (let i = 0; i <= 10; i++) { const t = i / 10 * Math.PI / 2; cap.push([Math.cos(t) * e, L / 2 - e + Math.sin(t) * e]) } const geo = r.geo.lathe(cap, 40); cache[k] = { geo, h: [e, L / 2, e] }; return cache[k] }
    const hs = q.shape === "dome" ? .5 : .5; const sc = pr.map(p => [p[0] * s[0] / 2, p[1] * s[1]]); const geo = r.geo.lathe(sc, 48); cache[k] = { geo, h: [s[0] / 2, s[1] / 2, s[0] / 2] }; return cache[k] }
  const geo = up(g); cache[k] = { geo, h }; return cache[k]
}
/* half-extents (axis-aligned, after rotation) for picking / bounds */
function half(q, m) {
  const s = q.sz; let h;
  if (m) h = m.h; else if (q.shape === "box") h = [s[0] / 2, s[1] / 2, s[2] / 2]; else if (q.shape === "sphere") h = [s[0] / 2, s[1] / 2, s[2] / 2];
  else if (q.shape === "cylx") h = [s[1] / 2, s[0] / 2, s[0] / 2]; else if (q.shape === "cylz") h = [s[0] / 2, s[0] / 2, s[1] / 2]; else h = [s[0] / 2, s[1] / 2, s[0] / 2];
  if (q.rot) { const R = G3.M.trs([0, 0, 0], q.rot, 1), o = [0, 0, 0]; for (let i = 0; i < 3; i++) o[i] = Math.abs(R[i]) * h[0] + Math.abs(R[4 + i]) * h[1] + Math.abs(R[8 + i]) * h[2]; return o } return h
}
function rayBox(o, d, c, h) {
  let t0 = 0, t1 = 1e9; for (let k = 0; k < 3; k++) { const a = c[k] - h[k] - o[k], b = c[k] + h[k] - o[k]; if (Math.abs(d[k]) < 1e-8) { if (a > 0 || b < 0) return -1; continue } let u = a / d[k], w = b / d[k]; if (u > w) { const t = u; u = w; w = t } t0 = Math.max(t0, u); t1 = Math.min(t1, w); if (t0 > t1) return -1 } return t0
}
function mount(el, cfg, u) {
  const T = u.L(L), c = cfg.map;
  const parts = (cfg.all.part || []).map(parsePart).filter(Boolean).slice(0, 70);
  const title = c.title || c.name || "";
  el.innerHTML = u.head(T.badge, title, parts.length ? parts.length + " " + T.parts : "") + `<div class="ox-v" data-v style="position:relative;border-radius:18px;overflow:hidden;border:1px solid var(--ln);background:#0a0c11;margin:0 14px"></div><div class="phx-row" style="margin:10px 14px 0;flex-wrap:wrap" data-modes></div><div style="margin:2px 14px 0;display:flex;align-items:center;gap:10px" data-amtw><span class="phx-lbl" style="margin:0;white-space:nowrap">${esc(T.amt)}</span><input class="phx-rng" type="range" min="0" max="100" value="70" data-amt style="flex:1"></div><div data-info style="margin:8px 14px 0;padding:11px 13px;border-radius:14px;background:var(--bg1);border:1px solid var(--ln);min-height:64px;font:500 13px/1.55 'Inter Tight','Vazirmatn'" dir="auto"></div><div data-chips style="margin:10px 14px 0;display:flex;flex-wrap:wrap;gap:6px;max-height:112px;overflow:auto"></div><div class="phx-note">${esc(T.tip)}</div>`;
  const vEl = el.querySelector("[data-v]"), info = el.querySelector("[data-info]"), chips = el.querySelector("[data-chips]"), modesEl = el.querySelector("[data-modes]"), amt = el.querySelector("[data-amt]");
  if (!parts.length) { vEl.outerHTML = `<div class="phx-note">${esc(T.none)}</div>`; return }
  const r = G3.create(vEl, { height: w => Math.round(clamp(w * .95, 300, 520)), bg: [.04, .045, .062], fog: .0, shadowR: 7, shadow: 2048, ldir: [.45, .85, .55], lcol: [2.5, 2.35, 2.2], sky: [.42, .5, .72], gnd: [.12, .1, .1] });
  if (!r) { vEl.innerHTML = `<div class="phx-note">${esc(T.nogl)}</div>`; return }
  const cache = {}; parts.forEach(q => { if (!/^(box|sphere|cyl|cylx|cylz|cone)$/.test(q.shape)) { try { q.m = meshFor(r, q, cache) } catch (e) { console.warn("[object3d]", q.name, e); q.shape = "box"; q.sz = [q.sz[0], q.sz[1] || q.sz[0], q.sz[2] || q.sz[0]]; q.m = null } } });
  /* normalise: max dimension → 3 units, bottom on y=0 */
  let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
  parts.forEach(q => { const h = half(q, q.m); q.hh = h; for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], q.p[k] - h[k]); mx[k] = Math.max(mx[k], q.p[k] + h[k]) } });
  const dim = Math.max(mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]) || 1, S = 3 / dim, ctr = [(mn[0] + mx[0]) / 2, mn[1], (mn[2] + mx[2]) / 2];
  parts.forEach(q => { q.c = [(q.p[0] - ctr[0]) * S, (q.p[1] - ctr[1]) * S, (q.p[2] - ctr[2]) * S]; q.s = q.sz.map(x => x * S); q.h = q.hh.map(x => x * S) });
  const H = (mx[1] - mn[1]) * S, W = (mx[0] - mn[0]) * S, D = (mx[2] - mn[2]) * S, C = [0, H / 2, 0], ext = Math.max(W, H, D);
  parts.forEach((q, i) => {
    let v = V.sub(q.c, C); const l = V.len(v);
    if (l < .12) { const a = i * 2.399; v = [Math.cos(a) * .45, 1, Math.sin(a) * .45] }
    q.dir = V.nrm(v); q.k = (q.layer === "outer" ? 1.0 : q.layer === "inner" ? .62 : .34) * (.8 + .4 * ((i * 7) % 5) / 4)
  });
  r.cam.t = [0, H * .45, 0]; r.cam.d = Math.max(5.6, ext * 2.1); r.cam.yaw = .75; r.cam.pitch = .32; r.near = .2;
  let view = "exp", spin = true, e = 0, eT = .7, sel = -1, yawT = null, t0 = 0, dT = 0, tour = -1, tourT = 0, clock = 0, focus = null;
  const fitD = () => { dT = ext * (2.15 + 1.5 * (view === "exp" ? eT : 0)); r.cam.tT = [0, H * (.45 + .1 * (view === "exp" ? eT : 0)), 0] };
  const modeB = {}, mkB = (k, txt, fn) => { const b = document.createElement("button"); b.type = "button"; b.className = "phx-chip"; b.textContent = txt; b.addEventListener("click", fn); modesEl.appendChild(b); modeB[k] = b; return b };
  function setView(k) {
    if (k !== "tour") stopTour(); view = k; Object.keys(modeB).forEach(x => modeB[x].classList.toggle("on", x === k || (x === "tour" && tour >= 0)));
    eT = k === "exp" ? amt.value / 100 : 0; amt.parentNode.style.display = k === "exp" ? "flex" : "none";
    if (k === "cut") yawT = 1.15; else yawT = null;
    fitD(); if (sel >= 0 && k === "xr" && parts[sel].layer === "outer") pick(-1)
  }
  function stopTour() { tour = -1; focus = null; if (modeB.tour) modeB.tour.classList.remove("on") }
  function startTour() { view = "exp"; Object.keys(modeB).forEach(x => modeB[x].classList.remove("on")); modeB.tour.classList.add("on"); amt.parentNode.style.display = "none"; eT = .62; tour = 0; tourT = 0; yawT = null; stepTour() }
  function stepTour() { if (tour < 0) return; const q = parts[tour]; pick(tour); const o = off(q); focus = [q.c[0] + o[0], q.c[1] + o[1], q.c[2] + o[2]]; dT = Math.max(ext * .9, Math.max(...q.h) * 5.6); r.cam.tT = focus }
  mkB("asm", T.asm, () => setView("asm")); mkB("exp", T.exp, () => setView("exp")); mkB("xr", T.xr, () => setView("xr")); mkB("cut", T.cut, () => setView("cut")); mkB("run", T.run, () => setView("run")); mkB("tour", T.tour, () => { tour >= 0 ? (stopTour(), setView("exp")) : startTour() });
  const rb = mkB("rot", T.rot, () => { spin = !spin; rb.classList.toggle("on", spin) }); rb.classList.toggle("on", spin);
  amt.addEventListener("input", () => { eT = amt.value / 100; fitD(); amt.style.setProperty("--v", amt.value + "%") }); amt.style.setProperty("--v", "70%");
  const LAY = { outer: T.outer, inner: T.inner, core: T.core };
  function showInfo() {
    if (sel < 0) { info.innerHTML = `<span style="color:var(--mu)">${esc(T.hint)}</span>`; return }
    const q = parts[sel], sw = q.col.map(x => Math.round(x * 255)).join(",");
    info.innerHTML = `<div style="display:flex;align-items:center;gap:8px;font-weight:700"><i style="width:12px;height:12px;border-radius:4px;background:rgb(${sw});box-shadow:0 0 0 1px rgba(255,255,255,.25)"></i>${esc(q.name)}<span style="margin-inline-start:auto;font:600 10px 'IBM Plex Mono',monospace;letter-spacing:.1em;color:var(--mu);text-transform:uppercase">${esc(LAY[q.layer])} · ${esc(q.mk)}</span></div>${q.desc ? `<div style="margin-top:4px;color:var(--ink);opacity:.9">${esc(q.desc)}</div>` : ""}`
  }
  const chB = parts.map((q, i) => { const b = document.createElement("button"); b.type = "button"; b.className = "phx-chip"; b.style.cssText = "padding:5px 10px;font-size:11.5px"; b.textContent = q.name; b.addEventListener("click", () => { if (tour >= 0) { stopTour(); view = "exp" } pick(sel === i ? -1 : i) }); chips.appendChild(b); return b });
  function pick(i) { sel = i; chB.forEach((b, k) => b.classList.toggle("on", k === i)); showInfo(); if (i >= 0) r.userT = performance.now() }
  const off = q => { const a = e * ext * .8 * q.k; return [q.dir[0] * a, q.dir[1] * a, q.dir[2] * a] };
  const visible = q => !((view === "xr" || view === "run") && q.layer === "outer");
  r.orbit({ minD: 1.2, maxD: 22, minP: -.1, maxP: 1.45, free: true, onTap: (sx, sy) => {
    const ray = r.ray(sx, sy); let best = -1, bt = 1e9;
    parts.forEach((q, i) => { if (!visible(q)) return; if (view === "cut" && q.layer === "outer" && q.shape !== "box") return; const o = off(q), cc = [q.c[0] + o[0], q.c[1] + o[1], q.c[2] + o[2]], t = rayBox(ray.o, ray.d, cc, q.h); if (t >= 0 && t < bt) { bt = t; best = i } });
    if (tour >= 0) { stopTour(); view = "exp" } pick(best === sel ? -1 : best)
  } });
  const cone = () => cache.cone || (cache.cone = r.geo.lathe([[0, -.5], [1, -.5], [0, .5]], 40));
  function drawPart(q, i) {
    const o = off(q); let p = [q.c[0] + o[0], q.c[1] + o[1], q.c[2] + o[2]], s = q.s.slice(), a = q.mat.a == null ? 1 : q.mat.a;
    const m = { c: q.col, rough: q.mat.rough, metal: q.mat.metal, a: a, rim: .1 };
    if (q.mat.glow) m.em = q.col.map(x => x * q.mat.glow * (view === "run" ? 1.2 + .8 * Math.sin(clock * 5 + i) : 1.6));
    if (!visible(q)) return;
    if (view === "cut" && q.layer === "outer") { if (q.shape === "box" && !q.rot) { s = [s[0] / 2, s[1], s[2]]; p = [p[0] - s[0] / 2, p[1], p[2]] } else { m.a = Math.min(a, .2) } m.rs = false }
    if ((view === "xr" || view === "run") && q.layer === "inner") m.rim = .3;
    if (sel === i) { const k = .5 + .25 * Math.sin(performance.now() / 260); m.em = (m.em || [0, 0, 0]).map((x, j) => x + [.55, .38, .06][j] * k) }
    else if (sel >= 0) { m.a = Math.min(m.a, .5) }
    let g, mat4;
    if (q.m) { g = q.m.geo; mat4 = M.trs(p, q.rot, S) }
    else {
      let rot = q.rot, sc = s; g = r.geo.box;
      if (q.shape === "sphere") { g = r.geo.sphere; sc = [s[0] / 2, s[1] / 2, s[2] / 2] }
      else if (q.shape === "cyl" || q.shape === "cylx" || q.shape === "cylz" || q.shape === "cone") { g = q.shape === "cone" ? cone() : r.geo.cyl; sc = [q.s[0] / 2, q.s[1], q.s[0] / 2]; if (q.shape === "cylx" && !rot) rot = [0, 0, PI / 2]; if (q.shape === "cylz" && !rot) rot = [PI / 2, 0, 0] }
      mat4 = M.trs(p, rot, sc)
    }
    if (q.anim && (view === "run" || tour >= 0)) mat4 = M.mul(mat4, M.RY(clock * q.anim));
    r.draw(g, mat4, m)
  }
  showInfo(); setView("exp");
  u.loop(el, (dt, t) => {
    if (!vEl.offsetParent) return; t0 += dt; clock += dt;
    if (t0 < .7) e = 0; else e += (eT - e) * Math.min(1, dt * 3.2);
    if (tour >= 0) { tourT += dt; if (tourT > 2.6) { tourT = 0; tour++; if (tour >= parts.length) { stopTour(); setView("run"); sel = -1; pick(-1) } else stepTour() } if (tour >= 0) r.cam.yaw += dt * .25 }
    const kk = Math.min(1, dt * 2.2); if (dT && (r.idle() || tour >= 0)) { r.cam.d += (dT - r.cam.d) * kk; const tt = r.cam.tT; if (tt) r.cam.t = r.cam.t.map((x, j) => x + (tt[j] - x) * kk) }
    if (yawT != null) { let d = yawT - r.cam.yaw; r.cam.yaw += d * Math.min(1, dt * 3) } else if (spin && r.idle() && sel < 0 && tour < 0) r.cam.yaw += dt * .22;
    r.begin();
    r.ground(30, [.07, .075, .095], { rough: .5 });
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
const PROMPT = `3D INSIDE OF AN OBJECT (the user names or photographs a device, tool, machine, appliance, gadget, vehicle part, instrument or any physical object and wants to see it in 3D with its internal parts / how it works inside / exploded view / cutaway / teardown). Emit one \`\`\`object3d block — the card draws a realistic orbitable 3D model with Assembled / Exploded / X-ray / Cutaway / Run (parts move) / Part tour (walks through every component) views; tapping a part shows what it does. If the user sent a photo, identify the object first and model what you see (say so if unsure).
 title: Object name
 part: Name | shape | x y z | size | #color | material | what it does (one short sentence) | layer | rx ry rz (degrees, optional) | spin (deg/sec about the part's own axis, optional) | extra (optional)
GOAL: it must look like a real engineered product, NOT a pile of boxes, circles and triangles. Never model a component as a plain box/cylinder when a better shape exists. Real parts have rounded edges, chamfers, holes, teeth, threads, curves.
SHAPES (axis = Y unless rotated with rx ry rz; size numbers in the same unit as x y z, any unit — the card rescales):
 rbox  w h d radius      rounded-edge box — USE THIS for every casing, body, panel, button, battery, board, bracket (radius ≈ 6-15% of the smallest side)
 box   w h d             only for truly sharp parts (PCB, plates, chips)
 cyl   dia h             (cylx / cylz = same but lying along X / Z)
 lathe dia h  + extra "r:y, r:y, …" profile bottom→top (r = relative radius 0..1, y = relative height) — for bottles, cups, knobs, lenses holders, pistons, vases, nozzles, bulbs. Give 8-14 profile points for smooth curves.
 dome / capsule / lens / disc / sphere / cone / torus (outer dia, tube dia)
 gear  dia thickness teeth      real toothed gears (teeth 10-40); give neighbouring gears opposite spin signs
 hex   across-flats height      nuts, hex bolt heads, hex standoffs
 screw head-less dia  length    real screws with head and thread (use many: 4-10 per assembly, near corners/joints)
 spring dia length coils wire   coil springs
 pipe  (pos 0 0 0)  wire-dia  + extra "x y z; x y z; x y z; …" absolute points (3-12)   — wires, cables, hoses, pipes, tubing; the path is smoothed into a curve. Use several: power wires (red/black), signal wires, tubes.
 fan   dia thickness blades     fans, propellers, turbines, impellers
material: metal steel chrome aluminum copper brass gold plastic rubber glass ceramic wood fabric pcb led screen liquid
layer: outer (casing/shell/covers — hidden in X-ray/Run, half-cut in Cutaway) | inner (mechanisms) | core (motor, battery, chip, heart)
spin: moving parts (gears, rotors, fans, pistons' cranks, wheels) get a spin value (e.g. 180) — they turn in the Run view.
RULES: 22-45 part lines, ordered outer → inner, each a real component of THAT object: casing halves with separate button/trigger/port/label parts, then mechanisms, fasteners, wires, boards with chips, sensors, connectors, springs, bearings, seals, rubber feet, etc. Parts must sit inside each other physically (no floating), be centred on x=0 z=0 with the base at y≈0. Use accurate colors (#hex) and materials: dark graphite/black plastics, brushed steel, copper windings, green PCBs with black chips and gold contacts, red/black wires, brand-neutral. Name parts the way an engineer would (e.g. "Brushless motor stator", "Planetary gear stage 1", "Li-ion 18650 cell").
Example lines:
 part: Housing left | rbox | 0 60 -18 | 74 128 38 6 | #2b2d31 | plastic | Left clamshell half | outer
 part: Motor rotor | cyl | 0 92 0 | 30 54 | #b87333 | copper | Copper windings that spin inside the stator | core | 90 0 0 | 3000
 part: Gear stage 1 | gear | 0 92 40 | 34 6 18 | #c9ccd1 | steel | Cuts speed, multiplies torque | inner | 90 0 0 | -400
 part: Screw M3 | screw | 30 120 -4 | 3 12 | #9aa0a6 | steel | Holds the two housing halves together | inner | 90 0 0
 part: Power wire red | pipe | 0 0 0 | 1.6 | #c4261d | plastic | Carries battery current to the motor | inner | | | 0 20 0; 4 40 10; 10 70 14; 6 92 6
After the block add 2-3 sentences in the user's language: how it works inside and the most important part.`;
PHX.register({ id: "object3d", alias: ["object3d", "inside3d", "xray3d", "teardown", "exploded", "cutaway"], title: { en: "3D inside" }, building: { en: "Disassembling the object…", fa: "در حال باز کردن قطعات…" }, act: { en: "Modelling the inside", fa: "ساخت مدل درونی" },
  want: /(exploded view|cut.?away|teardown|tear down|inside (of )?(a |an |the )?\w+ in 3d|internal (parts|structure|components)|how .{0,30} works inside|x.?ray (view|of)|3d.{0,20}(inside|internals?|internal parts)|نمای انفجاری|داخل(ش|\s?\S{0,12})?.{0,20}(سه.?بعدی|3d)|(سه.?بعدی|3d).{0,25}(داخل|درون|قطعات|اجزا)|قطعات (داخلی|درونی)|اجزای (داخلی|درونی)|ساختار (داخلی|درونی)|درون (ابزار|دستگاه|وسیله)|از داخل)/i, prompt: PROMPT, mount });
})();
