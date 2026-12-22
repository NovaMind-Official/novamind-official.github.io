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
/* ── hand-authored reference models: used whenever the object matches, so the result is always a real, detailed product ── */
const LIB = [
 { re: /(\bdrill|دریل|دریلی|trill)/i, text: `title: Cordless drill / driver
part: Motor housing – left half | rbox | -17.5 140 -24 | 35 72 170 12 | #26292e | plastic | Left half of the clamshell that holds the motor and gearbox | outer
part: Motor housing – right half | rbox | 17.5 140 -24 | 35 72 170 12 | #2b2f35 | plastic | Right half of the clamshell; the two halves are screwed together | outer
part: Handle – left half | rbox | -13 72 -36 | 26 104 52 10 | #26292e | plastic | Left half of the pistol grip | outer | 6 0 0
part: Handle – right half | rbox | 13 72 -36 | 26 104 52 10 | #2b2f35 | plastic | Right half of the pistol grip | outer | 6 0 0
part: Rubber overmold grip | rbox | 0 66 -40 | 58 70 58 14 | #15171a | rubber | Soft rubber grip for comfort and vibration damping | outer | 6 0 0
part: Battery pack shell | rbox | 0 22 -40 | 68 46 100 9 | #1f2226 | plastic | Slide-in battery pack casing | outer
part: Battery latch left | rbox | -37 30 -4 | 7 14 22 3 | #e0a100 | plastic | Spring latch that locks the pack to the tool | outer
part: Battery latch right | rbox | 37 30 -4 | 7 14 22 3 | #e0a100 | plastic | Press both latches to release the battery | outer
part: Torque clutch collar | gear | 0 140 62 | 64 11 36 | #34383f | plastic | Knurled ring: turn it to choose the torque setting | outer | 90 0 0
part: Nose cone | lathe | 0 140 76 | 58 20 | #2b2f35 | plastic | Front cap that covers the gearbox | outer | 90 0 0 |  | 0:0, 0.92:0, 1:0.1, 1:0.7, 0.86:1, 0:1
part: Trigger | rbox | 0 104 -6 | 15 36 15 4 | #e0a100 | plastic | Variable-speed trigger: the harder you press, the faster it spins | inner | 8 0 0
part: Trigger return spring | spring | 0 104 -22 | 8 16 6 1.4 | #cfd3d8 | steel | Pushes the trigger back out when released | inner | 90 0 0
part: Forward / reverse slider | rbox | 0 108 10 | 36 7 14 2 | #0f1114 | plastic | Slides left or right to reverse the motor direction | inner
part: Speed switch contact | box | 0 98 -26 | 16 22 12 | #3a3d44 | plastic | Switch body with a moving contact that feeds the controller | inner
part: Speed controller PCB | box | 0 76 -34 | 3 56 34 | #1f6a3a | pcb | Circuit board that turns trigger travel into motor power | inner | 6 0 0
part: Microcontroller chip | box | 2.5 86 -34 | 2 11 11 | #101114 | plastic | Reads the trigger and controls the power transistors | inner | 6 0 0
part: Power MOSFET | box | 2.5 68 -30 | 3 16 9 | #17181c | plastic | Switches battery current to the motor very fast (PWM) | inner | 6 0 0
part: Capacitor | cyl | 4.5 78 -40 | 8 14 | #1a2a4a | aluminum | Smooths the current so the electronics stay stable | inner
part: Status LED | sphere | 3.2 94 -24 | 4 4 4 | #7dffb0 | led | Lights when the tool is powered | inner
part: Motor stator | cylz | 0 140 -42 | 50 60 | #7d838c | steel | Laminated steel ring that carries the magnets | core
part: Stator magnet left | rbox | -21 140 -42 | 6 22 52 2 | #4a4d55 | steel | Permanent magnet that creates the field | core
part: Stator magnet right | rbox | 21 140 -42 | 6 22 52 2 | #4a4d55 | steel | Permanent magnet on the opposite side | core
part: Rotor copper windings | cylz | 0 140 -42 | 32 54 | #b87333 | copper | Copper wire coils that become electromagnets and spin | core |  | 3000
part: Rotor shaft | cylz | 0 140 -18 | 8 150 | #cfd3d8 | chrome | Steel shaft that carries the motor's turning force forward | core |  | 3000
part: Commutator | cylz | 0 140 -76 | 18 14 | #c98a4b | copper | Copper segments that flip current direction every half turn | core |  | 3000
part: Brush left | rbox | -13 140 -76 | 8 8 14 1.5 | #202226 | plastic | Carbon brush pressing on the commutator | core
part: Brush right | rbox | 13 140 -76 | 8 8 14 1.5 | #202226 | plastic | Second carbon brush that completes the circuit | core
part: Brush spring left | spring | -17 140 -76 | 5 10 4 1 | #cfd3d8 | steel | Keeps the left brush in contact | core | 0 0 90
part: Brush spring right | spring | 17 140 -76 | 5 10 4 1 | #cfd3d8 | steel | Keeps the right brush in contact | core | 0 0 90
part: Cooling fan | fan | 0 140 -62 | 44 5 9 | #2f3b4a | plastic | Pulls air through the motor to carry heat away | inner | 90 0 0 | 3000
part: Rear ball bearing | torus | 0 140 -90 | 22 8 | #b8bcc4 | steel | Supports the rear of the shaft with low friction | inner | 90 0 0
part: Front ball bearing | torus | 0 140 6 | 22 8 | #b8bcc4 | steel | Supports the shaft in front of the motor | inner | 90 0 0
part: Gearbox housing | cylz | 0 140 34 | 56 48 | #5b6068 | aluminum | Metal case holding both planetary gear stages | outer
part: Stage 1 sun gear | gear | 0 140 20 | 14 9 10 | #d8dbe0 | steel | Small gear on the motor shaft that drives the planets | inner | 90 0 0 | 3000
part: Stage 1 planet gear 1 | gear | 0.0 156.0 20 | 19 8 12 | #c9ccd1 | steel | Planet gear that rolls around the sun and slows the speed | inner | 90 0 0 | -1400
part: Stage 1 planet gear 2 | gear | -13.9 132.0 20 | 19 8 12 | #c9ccd1 | steel | Planet gear that rolls around the sun and slows the speed | inner | 90 0 0 | -1400
part: Stage 1 planet gear 3 | gear | 13.9 132.0 20 | 19 8 12 | #c9ccd1 | steel | Planet gear that rolls around the sun and slows the speed | inner | 90 0 0 | -1400
part: Stage 1 carrier plate | cylz | 0 140 27 | 46 3 | #8a8f98 | steel | Plate that carries the planet gears and passes torque on | inner
part: Stage 2 sun gear | gear | 0 140 34 | 12 9 9 | #d8dbe0 | steel | Second sun gear, driven by stage 1 | inner | 90 0 0 | 300
part: Stage 2 planet gear 1 | gear | 12.1 147.0 34 | 16 8 10 | #c9ccd1 | steel | Second reduction: more torque, less speed | inner | 90 0 0 | -110
part: Stage 2 planet gear 2 | gear | -12.1 147.0 34 | 16 8 10 | #c9ccd1 | steel | Second reduction: more torque, less speed | inner | 90 0 0 | -110
part: Stage 2 planet gear 3 | gear | -0.0 126.0 34 | 16 8 10 | #c9ccd1 | steel | Second reduction: more torque, less speed | inner | 90 0 0 | -110
part: Stage 2 carrier plate | cylz | 0 140 41 | 46 3 | #8a8f98 | steel | Output plate of the gearbox | inner
part: Ring gear | torus | 0 140 27 | 50 6 | #9aa0a8 | steel | Toothed outer ring that the planets roll inside | inner | 90 0 0
part: Output spindle | cylz | 0 140 58 | 11 40 | #cfd3d8 | chrome | Carries the slowed, stronger rotation to the chuck | inner |  | 110
part: Clutch spring | spring | 0 140 55 | 34 14 5 3 | #9aa0a8 | steel | Sets how hard the clutch pushes: it limits the torque | inner | 90 0 0
part: Keyless chuck sleeve | lathe | 0 140 98 | 50 54 | #3a3e45 | steel | Twist sleeve that opens and closes the three jaws | outer | 90 0 0 |  | 0:0, .88:0, 1:.05, 1:.12, .94:.14, 1:.18, 1:.26, .94:.28, 1:.32, 1:.42, .94:.44, 1:.48, 1:.7, .8:.78, .6:1, 0:1
part: Chuck jaws | lathe | 0 140 108 | 22 38 | #b8bcc4 | steel | Three steel jaws that clamp the drill bit | inner | 90 0 0 |  | 0:0, .9:0, 1:.2, 1:.8, .5:1, 0:1
part: Drill bit core | cylz | 0 140 142 | 5.4 76 | #c9ccd1 | steel | Steel body of the twist drill bit | inner |  | 110
part: Drill bit flutes | spring | 0 140 142 | 9 74 11 2.4 | #dfe2e6 | steel | Spiral flutes that carry the chips out of the hole | inner | 90 0 0 | 110
part: Drill bit tip | cone | 0 140 182 | 5.6 8 | #dfe2e6 | steel | Cutting point that bites into the material | inner | 90 0 0 | 110
part: Li-ion 18650 cell 1 | cylx | 0 14 -66 | 17.6 62 | #2a6bc4 | metal | Rechargeable lithium-ion cell (3.6 V) | inner
part: Li-ion 18650 cell 2 | cylx | 0 14 -48 | 17.6 62 | #2a6bc4 | metal | Rechargeable lithium-ion cell (3.6 V) | inner
part: Li-ion 18650 cell 3 | cylx | 0 14 -30 | 17.6 62 | #2a6bc4 | metal | Rechargeable lithium-ion cell (3.6 V) | inner
part: Li-ion 18650 cell 4 | cylx | 0 14 -12 | 17.6 62 | #2a6bc4 | metal | Rechargeable lithium-ion cell (3.6 V) | inner
part: Li-ion 18650 cell 5 | cylx | 0 32 -66 | 17.6 62 | #2a6bc4 | metal | Rechargeable lithium-ion cell (3.6 V) | inner
part: Li-ion 18650 cell 6 | cylx | 0 32 -48 | 17.6 62 | #2a6bc4 | metal | Rechargeable lithium-ion cell (3.6 V) | inner
part: Li-ion 18650 cell 7 | cylx | 0 32 -30 | 17.6 62 | #2a6bc4 | metal | Rechargeable lithium-ion cell (3.6 V) | inner
part: Li-ion 18650 cell 8 | cylx | 0 32 -12 | 17.6 62 | #2a6bc4 | metal | Rechargeable lithium-ion cell (3.6 V) | inner
part: Nickel busbar | box | 0 23 -40 | 60 1.4 60 | #b9bcc2 | steel | Strip that wires the cells together | inner
part: Battery management board | box | 0 5 -40 | 54 2.4 70 | #1f6a3a | pcb | Protects against overcharge, over-discharge and heat | inner
part: Positive contact | box | -10 46 -40 | 7 6 14 | #d4af37 | gold | Gold-plated terminal that mates with the tool (+) | inner
part: Negative contact | box | 10 46 -40 | 7 6 14 | #d4af37 | gold | Gold-plated terminal that mates with the tool (−) | inner
part: Charge-level LED | sphere | 0 45 -80 | 4 4 4 | #7dffb0 | led | Shows the remaining charge | inner
part: Battery wire + | pipe | 0 0 0 | 2.2 | #c4261d | plastic | Carries current from the battery to the controller | inner |  |  | -10 46 -40; -10 62 -38; -4 82 -34; -2 98 -30
part: Battery wire − | pipe | 0 0 0 | 2.2 | #15171a | plastic | Return path back to the battery | inner |  |  | 10 46 -40; 10 62 -38; 5 80 -34; 3 98 -30
part: Motor wire + | pipe | 0 0 0 | 2.2 | #c4261d | plastic | Switched power from the controller to the motor | inner |  |  | -2 98 -28; -6 116 -30; -12 130 -50; -13 140 -76
part: Motor wire − | pipe | 0 0 0 | 2.2 | #15171a | plastic | Return wire from the motor | inner |  |  | 2 98 -28; 8 116 -32; 12 130 -52; 13 140 -76
part: Housing screw 1 | screw | 28 165 -88 | 4 20 | #9aa0a6 | steel | Holds the two housing halves together | inner | 0 0 90
part: Housing screw 2 | screw | 28 118 -88 | 4 20 | #9aa0a6 | steel | Holds the two housing halves together | inner | 0 0 90
part: Housing screw 3 | screw | 28 165 36 | 4 20 | #9aa0a6 | steel | Holds the two housing halves together | inner | 0 0 90
part: Housing screw 4 | screw | 28 118 36 | 4 20 | #9aa0a6 | steel | Holds the two housing halves together | inner | 0 0 90
part: Housing screw 5 | screw | 28 90 -52 | 4 20 | #9aa0a6 | steel | Holds the two housing halves together | inner | 0 0 90
part: Housing screw 6 | screw | 28 46 -52 | 4 20 | #9aa0a6 | steel | Holds the two housing halves together | inner | 0 0 90
part: Belt hook | rbox | 36 92 -60 | 3 40 12 1.5 | #8a8f98 | steel | Hangs the tool on a belt or ladder | inner
part: Work light lens | lens | 0 114 62 | 10 3 | #f4f0d0 | glass | Clear lens of the LED work light | inner | 90 0 0
part: Work light LED | sphere | 0 114 58 | 6 6 6 | #fff6c0 | led | Lights the work area when you squeeze the trigger | inner` },
 { re: /(wrist ?watch|mechanical watch|\bwatch\b|ساعت.?مچی|ساعت مکانیکی)/i, text: `title: Mechanical wristwatch
part: Case middle | lathe | 0 6 0 | 42 10 | #b8bcc4 | steel | Stainless-steel case that holds everything | outer |  |  | 0:0, .92:0, 1:.08, 1:.92, .92:1, 0:1
part: Case back | cyl | 0 -0.5 0 | 40 2 | #a9adb5 | steel | Screw-down back with a window to see the movement | outer
part: Sapphire crystal | dome | 0 11.6 0 | 37 3 | #cfe8ff | glass | Scratch-proof glass over the dial | outer
part: Bezel | torus | 0 11 0 | 41 3 | #c9ccd1 | steel | Polished ring that frames the crystal | outer
part: Strap upper | rbox | 0 5 34 | 20 4 30 1.5 | #5a3a22 | fabric | Leather strap (12 o'clock side) | outer
part: Strap lower | rbox | 0 5 -34 | 20 4 30 1.5 | #5a3a22 | fabric | Leather strap (6 o'clock side) | outer
part: Buckle | rbox | 0 6.2 -47 | 22 2 4 1 | #c9ccd1 | steel | Steel pin buckle | outer
part: Crown | cylx | 22.5 6 0 | 6 5 | #c9ccd1 | steel | Winds the spring and sets the time | inner
part: Crown stem | cylx | 15 6 0 | 1.6 18 | #9aa0a8 | steel | Shaft linking the crown to the winding gears | inner
part: Dial | cyl | 0 8.4 0 | 34 .8 | #f2efe6 | ceramic | Printed dial face | outer
part: Hour marker 1 | box | 0.0 9 15.0 | 1.4 .6 4 | #222 | metal | Applied hour index | inner | 0 0 0
part: Hour marker 2 | box | 7.5 9 12.99 | 1.4 .6 2.4 | #222 | metal | Applied hour index | inner | 0 30 0
part: Hour marker 3 | box | 12.99 9 7.5 | 1.4 .6 2.4 | #222 | metal | Applied hour index | inner | 0 60 0
part: Hour marker 4 | box | 15.0 9 0.0 | 1.4 .6 4 | #222 | metal | Applied hour index | inner | 0 90 0
part: Hour marker 5 | box | 12.99 9 -7.5 | 1.4 .6 2.4 | #222 | metal | Applied hour index | inner | 0 120 0
part: Hour marker 6 | box | 7.5 9 -12.99 | 1.4 .6 2.4 | #222 | metal | Applied hour index | inner | 0 150 0
part: Hour marker 7 | box | 0.0 9 -15.0 | 1.4 .6 4 | #222 | metal | Applied hour index | inner | 0 180 0
part: Hour marker 8 | box | -7.5 9 -12.99 | 1.4 .6 2.4 | #222 | metal | Applied hour index | inner | 0 210 0
part: Hour marker 9 | box | -12.99 9 -7.5 | 1.4 .6 2.4 | #222 | metal | Applied hour index | inner | 0 240 0
part: Hour marker 10 | box | -15.0 9 -0.0 | 1.4 .6 4 | #222 | metal | Applied hour index | inner | 0 270 0
part: Hour marker 11 | box | -12.99 9 7.5 | 1.4 .6 2.4 | #222 | metal | Applied hour index | inner | 0 300 0
part: Hour marker 12 | box | -7.5 9 12.99 | 1.4 .6 2.4 | #222 | metal | Applied hour index | inner | 0 330 0
part: Hour hand | box | 0 10 0 | 1.8 .5 15 | #1a1a1a | steel | Shows the hour | inner |  | 1
part: Minute hand | box | 0 10.7 0 | 1.3 .5 22 | #1a1a1a | steel | Shows the minutes | inner |  | 12
part: Second hand | box | 0 11.3 0 | 0.5 .4 26 | #c4261d | steel | Sweeps once a minute | inner |  | 72
part: Hand pivot cap | cyl | 0 11.7 0 | 2.6 1 | #d4af37 | gold | Holds the three hands on the arbor | inner
part: Main plate | cyl | 0 3.2 0 | 31 1.6 | #c9a24c | brass | Brass plate that all gears mount on | core
part: Mainspring barrel | cyl | -6 4.8 4 | 13 3 | #d4af37 | gold | Coiled spring: the watch's energy store | core |  | 2
part: Mainspring | spring | -6 4.8 4 | 10 2.4 5 .5 | #9aa0a8 | steel | Flat spring that unwinds slowly | core |  | 2
part: Centre wheel | gear | 0 5.4 0 | 11 1.2 36 | #d4af37 | gold | Turns once an hour; carries the minute hand | core |  | -12
part: Third wheel | gear | 8 5.4 -3 | 8 1.2 30 | #d4af37 | gold | Transfers motion to the fourth wheel | core |  | 80
part: Fourth wheel | gear | 6 5.4 -9 | 7 1.2 28 | #d4af37 | gold | Turns once a minute; carries the second hand | core |  | -250
part: Escape wheel | gear | 1 5.4 -10 | 6 1.2 15 | #d4af37 | gold | Releases energy one tick at a time | core |  | 500
part: Pallet fork | box | -3 5.4 -12 | 7 .8 1.4 | #c4261d | steel | Rocking lever that locks and releases the escape wheel | core |  | 150
part: Balance wheel | torus | -7 5.8 -6 | 11 1.5 | #d4af37 | gold | Swings back and forth 4 times a second: the watch's heartbeat | core |  | 90
part: Hairspring | spring | -7 5.8 -6 | 6 2 5 .3 | #7fa7d8 | steel | Fine spring that makes the balance oscillate | core |  | 90
part: Ruby jewel 1 | sphere | 0 6.2 0 | 1.6 1.6 1.6 | #d0103a | ceramic | Synthetic ruby bearing: cuts friction | core
part: Ruby jewel 2 | sphere | 8 6.2 -3 | 1.6 1.6 1.6 | #d0103a | ceramic | Synthetic ruby bearing: cuts friction | core
part: Ruby jewel 3 | sphere | 6 6.2 -9 | 1.6 1.6 1.6 | #d0103a | ceramic | Synthetic ruby bearing: cuts friction | core
part: Ruby jewel 4 | sphere | 1 6.2 -10 | 1.6 1.6 1.6 | #d0103a | ceramic | Synthetic ruby bearing: cuts friction | core
part: Ruby jewel 5 | sphere | -7 6.2 -6 | 1.6 1.6 1.6 | #d0103a | ceramic | Synthetic ruby bearing: cuts friction | core
part: Winding rotor | rbox | -5 7.2 2 | 24 1.2 12 5 | #d4af37 | gold | Weighted half-disc: wrist motion winds the spring | inner |  | 30
part: Case-back screw 1 | screw | 12.37 -1.5 12.37 | 1.6 3 | #9aa0a6 | steel | Screw that seals the case back | outer | 180 0 0
part: Case-back screw 2 | screw | 12.37 -1.5 -12.37 | 1.6 3 | #9aa0a6 | steel | Screw that seals the case back | outer | 180 0 0
part: Case-back screw 3 | screw | -12.37 -1.5 -12.37 | 1.6 3 | #9aa0a6 | steel | Screw that seals the case back | outer | 180 0 0
part: Case-back screw 4 | screw | -12.37 -1.5 12.37 | 1.6 3 | #9aa0a6 | steel | Screw that seals the case back | outer | 180 0 0` },
 { re: /(camera|دوربین|dslr)/i, text: `title: DSLR camera
part: Camera body | rbox | 0 50 0 | 142 92 62 9 | #222428 | plastic | Magnesium-alloy body shell | outer
part: Rubber grip | rbox | -62 46 12 | 20 84 40 7 | #15171a | rubber | Textured rubber handgrip | outer
part: Top plate | rbox | 0 98 -3 | 140 8 56 4 | #2b2d33 | plastic | Top cover that holds the dials | outer
part: Viewfinder eyecup | rbox | 0 86 -37 | 36 26 8 3 | #15171a | rubber | Soft rubber eyepiece | outer
part: Rear LCD screen | rbox | 0 48 -33 | 74 52 3 3 | #0b1b2e | screen | 3-inch rear display for review and menus | inner
part: Shutter button | cyl | -50 104 6 | 12 5 | #c4261d | metal | Half-press to focus, full press to shoot | inner
part: Mode dial | gear | 36 104 -10 | 24 7 24 | #3a3d44 | metal | Selects Auto, Av, Tv, Manual… | inner
part: Hot shoe | rbox | 0 105 -30 | 24 3 20 1 | #9aa0a8 | steel | Mount for an external flash | inner
part: Pop-up flash | rbox | 0 100 10 | 26 8 18 2 | #d8dbe0 | plastic | Built-in flash | inner
part: Lens mount ring | torus | 0 50 34 | 62 5 | #b8bcc4 | steel | Bayonet mount that locks the lens | inner | 90 0 0
part: Lens barrel | lathe | 0 50 62 | 72 60 | #1c1e22 | plastic | Lens body | outer | 90 0 0 |  | 0:0, .94:0, 1:.04, 1:.2, .92:.22, 1:.24, 1:.5, .9:.52, .9:.9, 1:.92, 1:1, 0:1
part: Focus ring | gear | 0 50 74 | 76 14 60 | #2b2d33 | rubber | Ribbed ring for manual focus | outer | 90 0 0
part: Front element | lens | 0 50 94 | 56 5 | #bcd7ff | glass | Large front glass element | inner | 90 0 0
part: Lens element 2 | lens | 0 50 82 | 50 4 | #cfe3ff | glass | Glass element that corrects colour and distortion | inner | 90 0 0
part: Lens element 3 | lens | 0 50 70 | 46 4 | #cfe3ff | glass | Glass element that corrects colour and distortion | inner | 90 0 0
part: Lens element 4 | lens | 0 50 58 | 44 4 | #cfe3ff | glass | Glass element that corrects colour and distortion | inner | 90 0 0
part: Lens element 5 | lens | 0 50 48 | 40 4 | #cfe3ff | glass | Glass element that corrects colour and distortion | inner | 90 0 0
part: Aperture blades | fan | 0 50 64 | 40 .8 9 | #101114 | metal | Iris that opens and closes to control light | inner | 90 0 0 | 20
part: Autofocus motor ring | torus | 0 50 52 | 60 6 | #9aa0a8 | steel | Ultrasonic motor that moves the focus group | inner | 90 0 0
part: Mirror | box | 0 52 22 | 58 1.4 36 | #cfd6e0 | glass | Flips up so light reaches the sensor | inner | -45 0 0
part: Focusing screen | box | 0 76 8 | 36 1 26 | #d8e6ee | glass | Frosted screen on which you compose | inner
part: Pentaprism | hex | 0 80 -14 | 34 28 | #9fa6b0 | glass | Flips the image the right way up for the eyepiece | core | 90 0 0
part: Shutter curtain | box | 0 50 -12 | 46 30 1.4 | #0f1013 | metal | Metal blades that open for the exposure time | core
part: Image sensor | box | 0 50 -16 | 36 24 2 | #223a6a | pcb | Full-frame CMOS sensor: turns light into data | core
part: Image processor board | box | 0 50 -22 | 60 50 1.6 | #1f6a3a | pcb | Main board with the image processor | core
part: Processor chip | box | 8 56 -23.4 | 14 14 1.4 | #101114 | plastic | Processes the sensor data into a JPEG/RAW file | core
part: Memory chip | box | -14 44 -23.4 | 10 8 1.2 | #17181c | plastic | Working memory for burst shooting | core
part: SD memory card | box | -48 46 -10 | 24 3 32 | #101114 | plastic | Removable card that stores photos | inner
part: Battery | rbox | 52 42 4 | 30 52 22 3 | #2a6bc4 | metal | Rechargeable Li-ion battery | core
part: Image stabiliser coil | torus | 0 50 -8 | 44 4 | #b87333 | copper | Magnetic coil that shifts the sensor against shake | core | 90 0 0
part: Strap lug left | torus | -72 86 0 | 10 3 | #9aa0a8 | steel | Loop for the neck strap | inner | 0 0 90
part: Strap lug right | torus | 72 86 0 | 10 3 | #9aa0a8 | steel | Loop for the neck strap | inner | 0 0 90
part: Power / shutter wire | pipe | 0 0 0 | 1.6 | #c4261d | plastic | Power to the board | inner |  |  | 52 42 4; 40 44 -8; 20 48 -18; 8 52 -22
part: Sensor flex cable | pipe | 0 0 0 | 2 | #e0a100 | plastic | Ribbon cable from sensor to processor | inner |  |  | 0 50 -17; 0 50 -20; -6 50 -22
part: Body screw 1 | screw | -60 90 -30 | 3 8 | #9aa0a6 | steel | Holds the body shells together | outer | 90 0 0
part: Body screw 2 | screw | 60 90 -30 | 3 8 | #9aa0a6 | steel | Holds the body shells together | outer | 90 0 0
part: Body screw 3 | screw | -60 10 -30 | 3 8 | #9aa0a6 | steel | Holds the body shells together | outer | 90 0 0
part: Body screw 4 | screw | 60 10 -30 | 3 8 | #9aa0a6 | steel | Holds the body shells together | outer | 90 0 0` },
 { re: /(smartphone|iphone|mobile phone|cell ?phone|\bphone\b|گوشی|موبایل)/i, text: `title: Smartphone
part: Aluminium frame | rbox | 0 80 0 | 72 154 8.4 11 | #8e939c | aluminum | Machined metal band: it is the tool's structural skeleton | outer
part: Back glass | rbox | 0 80 -4.3 | 70 152 .9 10 | #1b2230 | glass | Glass back that allows wireless charging | outer
part: Front cover glass | rbox | 0 80 4.3 | 70 152 .9 10 | #aab8d0 | glass | Tough cover glass | outer
part: OLED display | rbox | 0 80 3.2 | 67 146 1 9 | #0a1a33 | screen | OLED panel: each pixel makes its own light | outer
part: Battery cell | rbox | 0 66 -0.4 | 56 78 4.6 3 | #cfd4dc | metal | Lithium-polymer battery | core
part: Logic board | rbox | 0 128 -0.6 | 62 38 1.6 2 | #1f6a3a | pcb | Main board that carries every chip | core
part: System-on-chip (CPU/GPU) | box | -8 130 0.6 | 13 13 1.2 | #101114 | plastic | The processor: CPU, GPU and neural engine in one | core
part: Memory chip | box | 10 130 0.6 | 11 11 1.1 | #17181c | plastic | RAM | core
part: Modem chip | box | -4 116 0.6 | 11 9 1 | #17181c | plastic | Cellular modem | core
part: Wireless charging coil | torus | 0 86 -3 | 44 3 | #b87333 | copper | Copper coil that picks up magnetic charging | inner | 90 0 0
part: Camera plate | rbox | -18 134 -5 | 30 30 1.4 7 | #1b2230 | glass | Raised camera island on the back | outer
part: Camera lens 1 | cylz | -24 141 -7.5 | 11 4 | #101114 | metal | Camera barrel | inner
part: Camera glass 1 | lens | -24 141 -9.6 | 8 1 | #7ea8ff | glass | Coated lens element | inner | 90 0 0
part: Camera lens 2 | cylz | -12 141 -7.5 | 11 4 | #101114 | metal | Camera barrel | inner
part: Camera glass 2 | lens | -12 141 -9.6 | 8 1 | #7ea8ff | glass | Coated lens element | inner | 90 0 0
part: Camera lens 3 | cylz | -18 128 -7.5 | 11 4 | #101114 | metal | Camera barrel | inner
part: Camera glass 3 | lens | -18 128 -9.6 | 8 1 | #7ea8ff | glass | Coated lens element | inner | 90 0 0
part: Flash LED | sphere | -6 136 -6.4 | 4 4 1.6 | #fff3b0 | led | Flash and torch | inner
part: Front camera | cylz | 0 150 3.6 | 4 2 | #101114 | metal | Selfie camera | inner
part: Speaker | rbox | 0 152 1.6 | 14 2.4 3 1 | #cfd4dc | metal | Earpiece speaker | inner
part: Taptic engine | rbox | 18 40 -0.6 | 16 38 5 2 | #9aa0a8 | metal | Linear motor that makes the vibration | core
part: Loudspeaker | rbox | -14 14 -0.6 | 22 10 5 2 | #9aa0a8 | metal | Bottom speaker | inner
part: USB-C port | rbox | 0 3 0 | 9 3.6 3.4 1.2 | #9aa0a8 | steel | Charging and data | inner
part: SIM tray | rbox | 36.4 100 0 | 1.2 24 2.4 .5 | #cfd4dc | steel | Slides out to hold the SIM card | inner
part: Power button | rbox | 36.8 110 0 | 1.6 14 3 .6 | #8e939c | aluminum | Side button | outer
part: Volume buttons | rbox | -36.8 118 0 | 1.6 26 3 .6 | #8e939c | aluminum | Volume up and down | outer
part: Antenna line | pipe | 0 0 0 | 1 | #d4af37 | gold | Part of the frame antenna | inner |  |  | -34 150 0; -34 100 -1; -34 60 0
part: Ribbon cable | pipe | 0 0 0 | 2.2 | #e0a100 | plastic | Flex cable joining display to board | inner |  |  | 0 150 1.8; 4 140 1.4; 6 132 .6
part: Screw 1 | screw | -28 150 0 | 1.4 4 | #9aa0a6 | steel | Pentalobe screw | inner | 90 0 0
part: Screw 2 | screw | 28 150 0 | 1.4 4 | #9aa0a6 | steel | Pentalobe screw | inner | 90 0 0
part: Screw 3 | screw | -28 10 0 | 1.4 4 | #9aa0a6 | steel | Pentalobe screw | inner | 90 0 0
part: Screw 4 | screw | 28 10 0 | 1.4 4 | #9aa0a6 | steel | Pentalobe screw | inner | 90 0 0
part: Screw 5 | screw | -30 80 0 | 1.4 4 | #9aa0a6 | steel | Pentalobe screw | inner | 90 0 0
part: Screw 6 | screw | 30 80 0 | 1.4 4 | #9aa0a6 | steel | Pentalobe screw | inner | 90 0 0` },
 { re: /(headphone|headset|earphone|هدفون|هدست)/i, text: `title: Wireless headphones
part: Headband | pipe | 0 0 0 | 9 | #25272b | plastic | Adjustable band that holds both ear cups | outer |  |  | -62 80 0; -58 118 0; -34 150 0; 0 164 0; 34 150 0; 58 118 0; 62 80 0
part: Headband cushion | pipe | 0 0 0 | 12 | #15171a | rubber | Soft pad on top of the head | outer |  |  | -20 160 0; 0 165 0; 20 160 0
part: Steel slider left | pipe | 0 0 0 | 3 | #b8bcc4 | steel | Telescoping arm that adjusts the size | inner |  |  | -66 78 0; -62 100 0; -58 118 0
part: Steel slider right | pipe | 0 0 0 | 3 | #b8bcc4 | steel | Telescoping arm that adjusts the size | inner |  |  | 66 78 0; 62 100 0; 58 118 0
part: Ear cup left | lathe | -66 80 0 | 74 26 | #25272b | plastic | Outer shell of the ear cup | outer | 0 0 90 |  | 0:0, 0.8:0, 1:.2, 1:.7, .85:1, 0:1
part: Ear pad left | torus | -54 80 0 | 66 20 | #15171a | fabric | Memory-foam pad sealing around the ear | outer | 0 0 90
part: Driver magnet left | cylx | -60 80 0 | 34 8 | #8a8f98 | steel | Neodymium magnet of the speaker driver | core
part: Voice coil left | torus | -56 80 0 | 30 4 | #b87333 | copper | Copper coil that moves the diaphragm | core | 0 0 90
part: Diaphragm left | dome | -52 80 0 | 40 6 | #e8e2d2 | fabric | Thin membrane that pushes the air to make sound | core | 0 0 90
part: Driver frame left | torus | -58 80 0 | 42 4 | #3a3d44 | plastic | Frame holding the diaphragm | inner | 0 0 90
part: Noise-cancel mic left | sphere | -74 98 10 | 3 3 3 | #101114 | metal | Listens to outside noise so it can be cancelled | inner
part: Ear cup right | lathe | 66 80 0 | 74 26 | #25272b | plastic | Outer shell of the ear cup | outer | 0 0 90 |  | 0:0, .8:0, 1:.2, 1:.7, .85:1, 0:1
part: Ear pad right | torus | 54 80 0 | 66 20 | #15171a | fabric | Memory-foam pad sealing around the ear | outer | 0 0 90
part: Driver magnet right | cylx | 60 80 0 | 34 8 | #8a8f98 | steel | Neodymium magnet of the speaker driver | core
part: Voice coil right | torus | 56 80 0 | 30 4 | #b87333 | copper | Copper coil that moves the diaphragm | core | 0 0 90
part: Diaphragm right | dome | 52 80 0 | 40 6 | #e8e2d2 | fabric | Thin membrane that pushes the air to make sound | core | 0 0 -90
part: Driver frame right | torus | 58 80 0 | 42 4 | #3a3d44 | plastic | Frame holding the diaphragm | inner | 0 0 90
part: Noise-cancel mic right | sphere | 74 98 10 | 3 3 3 | #101114 | metal | Listens to outside noise so it can be cancelled | inner
part: Battery | rbox | 72 72 -12 | 10 28 20 2 | #2a6bc4 | metal | Rechargeable cell (30+ hours) | core
part: Bluetooth / ANC board | rbox | -72 74 -10 | 6 30 24 1 | #1f6a3a | pcb | Bluetooth radio and noise-cancelling processor | core
part: Processor chip | box | -75.4 76 -10 | 1.4 9 9 | #101114 | plastic | Audio DSP | core
part: Control buttons | rbox | 80 86 10 | 4 8 24 1.5 | #3a3d44 | plastic | Play, volume and power | inner
part: Charging port | rbox | 72 58 10 | 6 3.4 9 1.2 | #9aa0a8 | steel | USB-C charging | inner
part: Boom mic | rbox | -76 70 22 | 4 3 14 1.2 | #101114 | plastic | Voice microphone | inner
part: Hinge pin left | cylz | -64 114 0 | 5 12 | #9aa0a8 | steel | Lets the cup swivel flat | inner
part: Hinge pin right | cylz | 64 114 0 | 5 12 | #9aa0a8 | steel | Lets the cup swivel flat | inner
part: Signal wire | pipe | 0 0 0 | 1.5 | #c4261d | plastic | Link between the two cups | inner |  |  | -72 84 -8; -66 120 -2; -30 150 -2; 0 160 -2; 30 150 -2; 66 120 -2; 72 84 -8` },
 { re: /(engine|piston|combustion|موتور.?(ماشین|خودرو|بنزینی|احتراق)|پیستون)/i, text: `title: Single-cylinder engine
part: Crankcase | rbox | 0 30 0 | 96 60 70 10 | #6a7079 | aluminum | Case that holds the crankshaft in oil | outer
part: Oil pan | rbox | 0 -4 0 | 84 12 62 5 | #3a3d44 | steel | Oil reservoir at the bottom | outer
part: Cylinder block | lathe | 0 100 0 | 60 80 | #59606a | steel | Cast block that guides the piston | outer |  |  | 0:0, .9:0, 1:.04, .86:.06, .86:.94, 1:.96, 1:1, .78:1, .78:.04, 0:.04
part: Cooling fin 1 | torus | 0 76 0 | 76 3 | #6a7079 | aluminum | Fin that sheds heat to the air | outer
part: Cooling fin 2 | torus | 0 85 0 | 76 3 | #6a7079 | aluminum | Fin that sheds heat to the air | outer
part: Cooling fin 3 | torus | 0 94 0 | 76 3 | #6a7079 | aluminum | Fin that sheds heat to the air | outer
part: Cooling fin 4 | torus | 0 103 0 | 76 3 | #6a7079 | aluminum | Fin that sheds heat to the air | outer
part: Cooling fin 5 | torus | 0 112 0 | 76 3 | #6a7079 | aluminum | Fin that sheds heat to the air | outer
part: Cooling fin 6 | torus | 0 121 0 | 76 3 | #6a7079 | aluminum | Fin that sheds heat to the air | outer
part: Cylinder head | rbox | 0 150 0 | 68 26 56 7 | #59606a | aluminum | Closes the top of the cylinder and holds the valves | outer
part: Valve cover | rbox | 0 170 0 | 60 12 48 5 | #2b2d33 | plastic | Cover for the valve train | outer
part: Piston | cyl | 0 84 0 | 52 34 | #c9ccd1 | aluminum | Slides up and down, pushed by the burning fuel | core
part: Piston ring 1 | torus | 0 94 0 | 53 2 | #2b2d33 | steel | Seals the gap and wipes oil off the wall | core
part: Piston ring 2 | torus | 0 89 0 | 53 2 | #2b2d33 | steel | Seals the gap and wipes oil off the wall | core
part: Piston ring 3 | torus | 0 84 0 | 53 2 | #2b2d33 | steel | Seals the gap and wipes oil off the wall | core
part: Wrist pin | cylz | 0 72 0 | 9 40 | #9aa0a8 | chrome | Joins the piston to the connecting rod | core
part: Connecting rod | rbox | 0 48 0 | 10 50 18 4 | #b8bcc4 | steel | Turns the piston's push into rotation | core
part: Crank pin | cylz | 0 28 0 | 12 22 | #9aa0a8 | chrome | Offset pin that the rod turns around | core |  | 360
part: Crank web | cyl | 0 26 0 | 36 6 | #8a8f98 | steel | Counterweighted arm of the crankshaft | core | 90 0 0 | 360
part: Crankshaft | cylx | 0 24 0 | 14 118 | #cfd3d8 | chrome | Main shaft that carries the engine's power out | core |  | 360
part: Flywheel | cylx | 54 24 0 | 56 12 | #4a4d55 | steel | Heavy wheel that smooths the power strokes | inner |  | 360
part: Flywheel teeth | gear | 54 24 0 | 60 4 40 | #3a3d44 | steel | Starter ring gear | inner | 0 0 90 | 360
part: Camshaft | cylx | 0 52 -20 | 9 66 | #b8bcc4 | steel | Opens the valves at exactly the right moment | core |  | 180
part: Cam lobe intake | cyl | -8 52 -20 | 18 7 | #9aa0a8 | steel | Lobe that pushes the intake valve open | core | 0 0 90 | 180
part: Cam lobe exhaust | cyl | 8 52 -20 | 18 7 | #9aa0a8 | steel | Lobe that pushes the exhaust valve open | core | 0 0 90 | 180
part: Crank timing gear | gear | -34 24 -6 | 30 6 24 | #c9ccd1 | steel | Drives the cam at half speed | inner | 0 0 90 | -360
part: Cam timing gear | gear | -34 52 -20 | 46 6 40 | #c9ccd1 | steel | Twice the size of the crank gear: half the speed | inner | 0 0 90 | 180
part: Valve stem intake | cyl | -10 146 0 | 4 34 | #cfd3d8 | steel | Valve stem | core
part: Valve head intake | cone | -10 128 0 | 14 5 | #9aa0a8 | steel | Valve head that seals the combustion chamber | core | 180 0 0
part: Valve spring intake | spring | -10 150 0 | 12 18 6 1.6 | #c4261d | steel | Closes the valve again | inner
part: Rocker arm intake | rbox | -10 166 0 | 6 5 24 2 | #8a8f98 | steel | Lever from the camshaft push-rod to the valve | inner
part: Valve stem exhaust | cyl | 10 146 0 | 4 34 | #cfd3d8 | steel | Valve stem | core
part: Valve head exhaust | cone | 10 128 0 | 14 5 | #9aa0a8 | steel | Valve head that seals the combustion chamber | core | 180 0 0
part: Valve spring exhaust | spring | 10 150 0 | 12 18 6 1.6 | #c4261d | steel | Closes the valve again | inner
part: Rocker arm exhaust | rbox | 10 166 0 | 6 5 24 2 | #8a8f98 | steel | Lever from the camshaft push-rod to the valve | inner
part: Push rod intake | cyl | -22 110 -10 | 4 90 | #9aa0a8 | steel | Rod that carries cam motion up to the rocker | inner
part: Push rod exhaust | cyl | 22 110 -10 | 4 90 | #9aa0a8 | steel | Rod that carries cam motion up to the rocker | inner
part: Spark plug | lathe | 0 174 18 | 14 34 | #e8e2d2 | ceramic | Makes the spark that ignites the fuel | inner |  |  | 0:0, .5:0, .5:.2, 1:.25, 1:.5, .6:.55, .6:1, 0:1
part: Intake pipe | pipe | 0 0 0 | 12 | #9aa0a8 | aluminum | Brings fuel and air into the cylinder | outer |  |  | -10 146 0; -26 152 18; -44 150 30; -60 146 30
part: Exhaust pipe | pipe | 0 0 0 | 14 | #6a4a3a | steel | Carries burnt gas out | outer |  |  | 10 146 0; 26 150 -18; 46 148 -30; 64 142 -30
part: Head bolt 1 | hex | -24 166 -20 | 7 8 | #9aa0a6 | steel | Clamps the head onto the block | inner
part: Head bolt 2 | hex | 24 166 -20 | 7 8 | #9aa0a6 | steel | Clamps the head onto the block | inner
part: Head bolt 3 | hex | -24 166 20 | 7 8 | #9aa0a6 | steel | Clamps the head onto the block | inner
part: Head bolt 4 | hex | 24 166 20 | 7 8 | #9aa0a6 | steel | Clamps the head onto the block | inner
part: Head bolt 5 | hex | 0 150 -24 | 7 8 | #9aa0a6 | steel | Clamps the head onto the block | inner
part: Head bolt 6 | hex | 0 150 24 | 7 8 | #9aa0a6 | steel | Clamps the head onto the block | inner` },
];
const libFor = s => { s = String(s || ""); for (const m of LIB) if (m.re.test(s)) return m; return null };
window.PHR_OBJ3D = { libFor, libText: str => { const m = libFor(String(str || "").slice(0, 700)); return m ? m.text : null } };
function mount(el, cfg, u) {
  const T = u.L(L); let c = cfg.map, all = cfg.all; const ownTitle = c.title || c.name || "";
  { const lb = libFor(ownTitle + " " + (all.part || []).slice(0, 4).join(" ")); if (lb) { try { const pp = u.parse(lb.text); c = pp.map; all = pp.all } catch (e) { } } }
  const parts = (all.part || []).map(parsePart).filter(Boolean).slice(0, 100);
  const title = ownTitle || c.title || c.name || "";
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
    if (building) { endBuild(); return }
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
    let ghost = false;
    if (building) {
      const f = (bt - q.bt) / FLY;
      if (f <= 0) { if (bt < q.gt) return; ghost = true; m.c = [.35, .6, 1]; m.em = [.08, .2, .42]; m.a = .07 + .16 * Math.max(0, 1 - (bt - q.gt) / .45); m.metal = 0; m.rough = .8; m.rim = .9 }
      else if (f < 1) { const k = 1 - Math.pow(1 - f, 3), lift = (1 - k) * ext * .22; p = [p[0] + q.dir[0] * lift, p[1] + Math.abs(q.dir[1]) * lift + lift * .6, p[2] + q.dir[2] * lift]; m.a = Math.min(a, .25 + .75 * k); m.em = [.1 * (1 - k), .24 * (1 - k), .5 * (1 - k)] }
    }
    if (view === "cut" && q.layer === "outer") { if (q.shape === "box" && !q.rot) { s = [s[0] / 2, s[1], s[2]]; p = [p[0] - s[0] / 2, p[1], p[2]] } else { m.a = Math.min(a, .2) } m.rs = false }
    if ((view === "xr" || view === "run") && q.layer === "inner") m.rim = .3;
    if (ghost) { } else if (sel === i) { const k = .5 + .25 * Math.sin(performance.now() / 260); m.em = (m.em || [0, 0, 0]).map((x, j) => x + [.55, .38, .06][j] * k) }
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
  /* ── staged build: ghost sketch → core → mechanisms → outer shell ── */
  const FA = /[\u0600-\u06ff]/.test(title + " " + (parts[0].name || "")) || /^fa/i.test(document.documentElement.lang || "");
  const STEPS = FA ? ["طرح سایه‌ای", "ساخت هسته", "نصب سازوکار داخلی", "بستن پوسته"] : ["Sketching the blueprint", "Building the core", "Fitting the mechanisms", "Closing the shell"];
  const TS = 1.7, DUR = 6.6, FLY = .55;
  { const groups = ["core", "inner", "outer"].map(n => parts.filter(q => q.layer === n).sort((a, b) => a.c[1] - b.c[1]));
    const total = parts.length || 1; let at = TS;
    groups.forEach((g, gi) => { const span = (DUR - TS - FLY) * g.length / total; g.forEach((q, k) => { q.bt = at + span * k / g.length; q.bs = gi + 1 }); at += span });
    parts.forEach(q => { if (q.bt == null) { q.bt = TS; q.bs = 2 } q.gt = Math.max(0, Math.min(1, q.c[1] / (H || 1))) * (TS - .45) }); }
  let bt = 0, building = true, step = -1;
  const hud = document.createElement("div");
  hud.style.cssText = "position:absolute;left:10px;right:10px;top:10px;padding:9px 12px;border-radius:12px;background:rgba(8,14,26,.82);border:1px solid rgba(110,170,255,.35);color:#dbe9ff;font:600 12px 'Inter Tight','Vazirmatn',sans-serif;pointer-events:none;z-index:2";
  hud.dir = FA ? "rtl" : "ltr";
  hud.innerHTML = `<div style="display:flex;justify-content:space-between;gap:8px"><span data-s></span><span data-n style="opacity:.7"></span></div><div style="height:3px;border-radius:3px;background:rgba(255,255,255,.14);margin-top:7px;overflow:hidden"><i data-b style="display:block;height:100%;width:0;background:#6eaaff"></i></div>`;
  const hS = hud.querySelector("[data-s]"), hN = hud.querySelector("[data-n]"), hB = hud.querySelector("[data-b]");
  vEl.style.position = "relative"; vEl.appendChild(hud);
  function endBuild() { if (!building) return; building = false; bt = DUR; hud.remove(); t0 = .2; }
  function startBuild() { setView("exp"); pick(-1); building = true; bt = 0; step = -1; e = 0; vEl.appendChild(hud); r.cam.d = ext * 2.15; r.cam.t = [0, H * .45, 0] }
  function buildStep(dt) {
    bt += dt; if (bt >= DUR) { endBuild(); return }
    let n = 0, st = 0; parts.forEach(q => { if (bt >= q.bt) { n++; st = Math.max(st, q.bs) } });
    if (st !== step) { step = st; hS.textContent = (step + 1) + "/4 · " + STEPS[step] }
    hN.textContent = n + " / " + parts.length; hB.style.width = (100 * bt / DUR).toFixed(1) + "%";
  }
  setView("exp");
  modesEl.addEventListener("click", ev => { if (ev.target !== bb) endBuild() }, true);
  chips.addEventListener("click", () => endBuild(), true);
  amt.addEventListener("input", () => endBuild());
  const bb = mkB("build", FA ? "ساخت دوباره" : "Rebuild", () => startBuild());
  showInfo(); r.cam.d = ext * 2.15;
  u.loop(el, (dt, t) => {
    if (!vEl.offsetParent) return; t0 += dt; clock += dt;
    if (building) { const b = vEl.getBoundingClientRect(); if (b.bottom > 60 && b.top < innerHeight - 60) buildStep(Math.min(dt, .05)); t0 = 0 }
    if (building || t0 < .7) e = 0; else e += (eT - e) * Math.min(1, dt * 3.2);
    if (tour >= 0) { tourT += dt; if (tourT > 2.6) { tourT = 0; tour++; if (tour >= parts.length) { stopTour(); setView("run"); sel = -1; pick(-1) } else stepTour() } if (tour >= 0) r.cam.yaw += dt * .25 }
    const kk = Math.min(1, dt * 2.2); if (!building && dT && (r.idle() || tour >= 0)) { r.cam.d += (dT - r.cam.d) * kk; const tt = r.cam.tT; if (tt) r.cam.t = r.cam.t.map((x, j) => x + (tt[j] - x) * kk) }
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
PRIORITY: for ANY physical object, tool, machine or device (drill, watch, engine, camera, phone…) ALWAYS answer with this object3d block — never with a generic primitive-shape 3D builder (model3d), because that gives childish boxes and circles. A cordless drill, for example, is already built in: just emit the block with the line 'title: Cordless drill' and one part line (the card fills in the full model of 70+ real parts).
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
  want: /(\b(build|make|create|model|draw|show|design)\b.{0,24}\b(drill|screwdriver|hammer drill|impact driver|saw|grinder|engine|motor|watch|camera|flashlight|vacuum|blender|printer|robot|gearbox|turbine|pump|lock|drone|headphones?|speaker|microphone|keyboard|mouse|clock|bike|bicycle|phone|smartphone|iphone|piston)\b|(دریل|پیچ.?گوشتی|اره|سنگ.?فرز|موتور|ساعت|دوربین|چراغ.?قوه|جاروبرقی|مخلوط.?کن|پرینتر|ربات|گیربکس|توربین|پمپ|قفل|پهپاد|هدفون|بلندگو|میکروفون|کیبورد|ماوس|دوچرخه|گوشی|موبایل|پیستون).{0,12}(بساز|بسازید|درست کن|طراحی کن|نشون بده|نشان بده|مدل کن)|(بساز|بسازید|درست کن|مدل کن).{0,14}(گوشی|موبایل|دریل|پیچ.?گوشتی|اره|سنگ.?فرز|موتور|ساعت|دوربین|چراغ.?قوه|جاروبرقی|ربات|گیربکس|توربین|پمپ|قفل|پهپاد|هدفون)|exploded view|cut.?away|teardown|tear down|inside (of )?(a |an |the )?\w+ in 3d|internal (parts|structure|components)|how .{0,30} works inside|x.?ray (view|of)|3d.{0,20}(inside|internals?|internal parts)|نمای انفجاری|داخل(ش|\s?\S{0,12})?.{0,20}(سه.?بعدی|3d)|(سه.?بعدی|3d).{0,25}(داخل|درون|قطعات|اجزا)|قطعات (داخلی|درونی)|اجزای (داخلی|درونی)|ساختار (داخلی|درونی)|درون (ابزار|دستگاه|وسیله)|از داخل)/i, prompt: PROMPT, mount });
})();
