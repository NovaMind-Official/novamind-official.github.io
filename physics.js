/* Phraortes · Physics lab — ```physics   Real-time rigid/point-mass simulations rendered in shaded, shadowed 3D (G3D). RK4 integration, live graphs and exact readouts. */
(function () {
"use strict";
if (!window.PHX || !window.G3D) return;
const U = PHX.u, esc = U.esc, clamp = U.clamp, G = G3D, M = G.M, V = G.V, PI = Math.PI;
const L = {
  en: { badge: "Physics", play: "Play", pause: "Pause", reset: "Reset", speed: "Speed", empty: "Unknown simulation. Use type: pendulum | projectile | collision | spring | incline | double.", nogl: "3D needs WebGL2, which this browser doesn't offer.", earth: "Earth", moon: "Moon", mars: "Mars", jup: "Jupiter",
    pendulum: "Pendulum", projectile: "Projectile", collision: "Collision", spring: "Mass on a spring", incline: "Inclined plane", double: "Double pendulum", g: "Gravity", len: "Length", ang: "Angle", damp: "Damping", mass: "Mass", spd: "Launch speed", h: "Height", drag: "Air drag", m1: "Mass A", m2: "Mass B", v1: "Speed A", v2: "Speed B", e: "Elasticity", k: "Stiffness", amp: "Pull-down", mu: "Friction", l1: "Upper rod", l2: "Lower rod", a1: "Upper angle", a2: "Lower angle",
    note: "Drag to orbit · pinch to zoom · change a slider to restart" },
  fa: { badge: "فیزیک", play: "پخش", pause: "مکث", reset: "از نو", speed: "سرعت", empty: "شبیه‌سازی ناشناخته. type را یکی از pendulum | projectile | collision | spring | incline | double بگذار.", nogl: "نمایش سه‌بعدی به WebGL2 نیاز دارد که این مرورگر ندارد.", earth: "زمین", moon: "ماه", mars: "مریخ", jup: "مشتری",
    pendulum: "آونگ", projectile: "پرتاب", collision: "برخورد", spring: "جرم و فنر", incline: "سطح شیب‌دار", double: "آونگ دوتایی", g: "گرانش", len: "طول", ang: "زاویه", damp: "میرایی", mass: "جرم", spd: "سرعت پرتاب", h: "ارتفاع", drag: "مقاومت هوا", m1: "جرم A", m2: "جرم B", v1: "سرعت A", v2: "سرعت B", e: "کشسانی", k: "سختی فنر", amp: "کشش اولیه", mu: "اصطکاک", l1: "میله بالا", l2: "میله پایین", a1: "زاویهٔ بالا", a2: "زاویهٔ پایین",
    note: "بکش تا بچرخد · دو انگشت برای زوم · با لغزنده دوباره شروع می‌شود" }
};
const PLANET = { earth: 9.81, moon: 1.62, mars: 3.71, jup: 24.79 };
const f2 = (x, d) => (+x).toFixed(d == null ? 2 : d);
const col = (r, g, b) => [r / 255, g / 255, b / 255];
const STEEL = { c: col(200, 205, 214), metal: 1, rough: .28 }, GOLD = { c: col(232, 185, 80), metal: 1, rough: .3 }, RED = { c: col(214, 52, 44), rough: .32 }, BLUE = { c: col(52, 110, 220), rough: .32 }, WOOD = { c: col(150, 104, 62), rough: .6 }, DARK = { c: col(40, 40, 46), rough: .5 };

function cone(r, a, b, rad, mat) { const CONE = r._cone || (r._cone = r.geo.lathe([[0, 0], [1, 0], [0, 1]], 28)); const d = V.sub(b, a), l = V.len(d) || 1e-6, y = V.mul(d, 1 / l), h = Math.abs(y[1]) > .95 ? [1, 0, 0] : [0, 1, 0], x = V.nrm(V.cross(h, y)), z = V.cross(y, x), o = M.id(); o[0] = x[0] * rad; o[1] = x[1] * rad; o[2] = x[2] * rad; o[4] = y[0] * l; o[5] = y[1] * l; o[6] = y[2] * l; o[8] = z[0] * rad; o[9] = z[1] * rad; o[10] = z[2] * rad; o[12] = a[0]; o[13] = a[1]; o[14] = a[2]; r.draw(CONE, o, mat) }
function arrow(r, a, b, mat, w) { const d = V.sub(b, a), l = V.len(d); if (l < .03) return; const hl = Math.min(.28, l * .4), e = V.add(a, V.mul(d, (l - hl) / l)); r.limb(a, e, w || .035, mat, false); cone(r, e, b, (w || .035) * 2.6, mat) }

/* ───────── simulations ───────── */
const SIM = {};
SIM.pendulum = {
  P: [["g", 9.81, 1, 25, .01], ["len", 1.5, .3, 3, .05, "m"], ["ang", 50, 5, 170, 1, "°"], ["damp", 0, 0, .8, .01]],
  init(p, s) { s.th = p.ang * PI / 180; s.w = 0; s.t = 0; s.zc = []; s.T = 0; s.lastSign = 0; s.tp = null; s.Tm = 0 },
  step(p, s, dt) { const f = (th, w) => [w, -(p.g / p.len) * Math.sin(th) - p.damp * w]; const k1 = f(s.th, s.w), k2 = f(s.th + dt / 2 * k1[0], s.w + dt / 2 * k1[1]), k3 = f(s.th + dt / 2 * k2[0], s.w + dt / 2 * k2[1]), k4 = f(s.th + dt * k3[0], s.w + dt * k3[1]); const old = s.th; s.th += dt / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]); s.w += dt / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]); s.t += dt; if (old < 0 && s.th >= 0) { if (s.tp != null) s.Tm = s.t - s.tp; s.tp = s.t } },
  cam(r, p) { r.cam.t = [0, 1.9, 0]; r.cam.d = 7.2 },
  draw(r, p, s) {
    const sc = Math.min(1, 2.5 / p.len), Lp = p.len * sc, pv = [0, 3.6, 0], bob = [Math.sin(s.th) * Lp, pv[1] - Math.cos(s.th) * Lp, 0];
    r.box([0, 3.72, 0], [2.2, .16, .6], WOOD); r.box([-1, 1.85, 0], [.14, 3.7, .5], WOOD); r.box([1, 1.85, 0], [.14, 3.7, .5], WOOD); r.sphere(pv, .07, STEEL);
    r.limb(pv, bob, .018, { c: col(190, 190, 200), metal: 1, rough: .4 }, false); r.sphere(bob, .22, GOLD);
    const ar = Math.max(.0, Math.min(Math.abs(s.th), PI)); for (let i = 0; i <= 14; i++) { const a = s.th * i / 14; r.sphere([Math.sin(a) * .62, pv[1] - Math.cos(a) * .62, 0], .012, { c: [1, .8, .4], em: [.6, .4, .1], sh: false }) }
    r.sphere([0, 0.04, 0], .001, { c: [0, 0, 0] });
  },
  info(p, s) { const T0 = 2 * PI * Math.sqrt(p.len / p.g), h = p.len * (1 - Math.cos(s.th)), v = Math.abs(s.w) * p.len; return [["T₀", f2(T0, 3) + " s"], [s.Tm ? "T" : "T", s.Tm ? f2(s.Tm, 3) + " s" : "…"], ["θ", f2(s.th * 180 / PI, 1) + "°"], ["v", f2(v, 2) + " m/s"]] },
  graph(p, s) { const ke = .5 * (s.w * p.len) ** 2, pe = p.g * p.len * (1 - Math.cos(s.th)), tot = p.g * p.len * (1 - Math.cos(p.ang * PI / 180)) || 1; return { v: [s.th / (p.ang * PI / 180 || 1), ke / tot, pe / tot], s: [["θ", "#E8C468"], ["KE", "#3FD0A0"], ["PE", "#BF7AF5"]] } }
};
SIM.projectile = {
  P: [["g", 9.81, 1, 25, .01], ["spd", 22, 3, 60, .5, "m/s"], ["ang", 45, 5, 85, 1, "°"], ["h", 0, 0, 30, .5, "m"], ["drag", 0, 0, .12, .005]],
  init(p, s) { const a = p.ang * PI / 180; s.x = 0; s.y = p.h; s.vx = p.spd * Math.cos(a); s.vy = p.spd * Math.sin(a); s.t = 0; s.tr = []; s.done = false; s.maxH = p.h; s.rng = 0;
    const d = p.spd * Math.sin(a); s.Tf = (d + Math.sqrt(d * d + 2 * p.g * p.h)) / p.g; s.R = p.spd * Math.cos(a) * s.Tf; s.H = p.h + d * d / (2 * p.g); s.k = 0; },
  step(p, s, dt) { if (s.done) return; const sp = Math.hypot(s.vx, s.vy), ax = -p.drag * sp * s.vx, ay = -p.g - p.drag * sp * s.vy; s.vx += ax * dt; s.vy += ay * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.t += dt; s.maxH = Math.max(s.maxH, s.y); if (s.y <= 0) { s.y = 0; s.done = true; s.rng = s.x } if (((s.k++) % 3) === 0) s.tr.push([s.x, s.y]) },
  cam(r, p, s) { const k = 1; r.cam.t = [0, 1.2, 0]; r.cam.d = 9.5; r.cam.yaw = .3; r.cam.pitch = .22 },
  sc(p, s) { return 6.4 / Math.max(s.R * 1.08, s.H * 2.2, 8) },
  draw(r, p, s) {
    const k = this.sc(p, s), X = x => -3.3 + x * k, a = p.ang * PI / 180;
    for (let m = 0; m <= Math.max(s.R * 1.2, 8); m += m < 40 ? 5 : 10) { r.box([X(m), .012, 1.1], [.03, .02, .5], { c: [1, 1, 1], rough: .8 }); }
    r.box([X(0) - .1, p.h * k / 2, 0], [.5, Math.max(.001, p.h * k), .7], { c: col(70, 70, 78), rough: .7 });
    const base = [X(0), p.h * k, 0], tip = V.add(base, [Math.cos(a) * .62, Math.sin(a) * .62, 0]); r.limb(V.add(base, [-Math.cos(a) * .15, -Math.sin(a) * .15, 0]), tip, .09, STEEL, true); r.sphere(base, .16, DARK); r.box([X(0), p.h * k - .1, 0], [.06, .2, .06], DARK);
    s.tr.forEach((q, i) => { if (i % 2) return; r.sphere([X(q[0]), q[1] * k + .03, 0], .018, { c: [1, .84, .4], em: [.6, .4, .1], sh: false }) });
    for (let i = 0; i <= 24 && !s.done && s.t < .05; i++) { }
    const R = Math.max(.001, .1); r.sphere([X(s.x), s.y * k + R, 0], R, RED); if (s.done) { r.draw(r.geo.cyl, M.trs([X(s.x), .01, 0], null, [.3, .02, .3]), { c: [1, .84, .3], em: [.5, .35, .05], a: .9, sh: false }) }
  },
  info(p, s) { return [["R", f2(s.R, 1) + " m"], ["H", f2(s.H, 1) + " m"], ["T", f2(s.Tf, 2) + " s"], ["t", f2(s.t, 2) + " s"]].concat(p.drag > 0 ? [["!", "≈"]] : []) },
  graph(p, s) { return { v: [s.y / (s.H || 1), Math.hypot(s.vx, s.vy) / (p.spd * 1.3)], s: [["y", "#E8C468"], ["v", "#5AA9E6"]] } }
};
SIM.collision = {
  P: [["m1", 2, .5, 8, .1, "kg"], ["m2", 1, .5, 8, .1, "kg"], ["v1", 3, -4, 6, .1, "m/s"], ["v2", -1, -6, 4, .1, "m/s"], ["e", 1, 0, 1, .05]],
  init(p, s) { s.x1 = -2.2; s.x2 = 2.2; s.v1 = p.v1; s.v2 = p.v2; s.t = 0; s.hit = 0; s.p0 = p.m1 * p.v1 + p.m2 * p.v2; s.k0 = .5 * p.m1 * p.v1 ** 2 + .5 * p.m2 * p.v2 ** 2; s.flash = 0 },
  step(p, s, dt) { const w1 = .3 + p.m1 * .08, w2 = .3 + p.m2 * .08; s.x1 += s.v1 * dt * .5; s.x2 += s.v2 * dt * .5; s.t += dt; s.flash = Math.max(0, s.flash - dt * 3); if (s.x2 - s.x1 < w1 + w2 && s.v1 > s.v2) { const m1 = p.m1, m2 = p.m2, u1 = s.v1, u2 = s.v2; s.v1 = (m1 * u1 + m2 * u2 - m2 * p.e * (u1 - u2)) / (m1 + m2); s.v2 = (m1 * u1 + m2 * u2 + m1 * p.e * (u1 - u2)) / (m1 + m2); s.hit++; s.flash = 1; const ov = (w1 + w2) - (s.x2 - s.x1); s.x1 -= ov / 2; s.x2 += ov / 2 } if (Math.abs(s.x1) > 4.6 || Math.abs(s.x2) > 4.6) { s.x1 = clamp(s.x1, -4.6, 4.6); s.x2 = clamp(s.x2, -4.6, 4.6) } },
  cam(r) { r.cam.t = [0, .5, 0]; r.cam.d = 8.8; r.cam.yaw = .25; r.cam.pitch = .3 },
  draw(r, p, s) {
    r.box([0, -.06, 0], [10.4, .12, 1.3], { c: col(58, 62, 72), metal: .6, rough: .4 }); r.box([0, .03, .52], [10.4, .06, .08], STEEL); r.box([0, .03, -.52], [10.4, .06, .08], STEEL);
    [[s.x1, p.m1, RED], [s.x2, p.m2, BLUE]].forEach(c => { const w = .3 + c[1] * .08, hh = .5 + c[1] * .035; r.box([c[0], .16 + hh / 2, 0], [w * 2, hh, .78], c[2]); r.box([c[0], .13, 0], [w * 2 + .02, .06, .8], DARK);[-1, 1].forEach(sx => [-1, 1].forEach(sz => r.draw(r.geo.cyl, M.mul(M.trs([c[0] + sx * w * .7, .1, sz * .4], null, 1), M.mul(M.RX(PI / 2), M.S(.1, .1, .1))), STEEL))) });
    if (s.flash > 0) r.sphere([(s.x1 + s.x2) / 2, .5, 0], .15 + (1 - s.flash) * .6, { c: [1, .9, .5], em: [3 * s.flash, 2 * s.flash, .6 * s.flash], a: s.flash * .7, sh: false });
    const ar = (x, v, y) => { if (Math.abs(v) > .05) arrow(r, [x, y, .6], [x + v * .28, y, .6], { c: [1, 1, 1], em: [.6, .6, .6], sh: false }, .03) }; ar(s.x1, s.v1, 1.6); ar(s.x2, s.v2, 1.6)
  },
  info(p, s) { const pp = p.m1 * s.v1 + p.m2 * s.v2, k = .5 * p.m1 * s.v1 ** 2 + .5 * p.m2 * s.v2 ** 2; return [["p", f2(pp, 2)], ["KE", f2(k, 2) + " J"], ["vA", f2(s.v1, 2)], ["vB", f2(s.v2, 2)]] },
  graph(p, s) { const pp = p.m1 * s.v1 + p.m2 * s.v2, k = .5 * p.m1 * s.v1 ** 2 + .5 * p.m2 * s.v2 ** 2; return { v: [pp / (Math.abs(s.p0) + 3), k / (s.k0 || 1) * .5], s: [["p", "#E8C468"], ["KE", "#F0605A"]] } }
};
SIM.spring = {
  P: [["g", 9.81, 1, 25, .01], ["mass", 1, .2, 5, .05, "kg"], ["k", 40, 5, 200, 1, "N/m"], ["damp", .2, 0, 4, .05], ["amp", .5, .05, 1.1, .01, "m"]],
  init(p, s) { s.eq = p.mass * p.g / p.k; s.y = s.eq + p.amp; s.v = 0; s.t = 0 },
  step(p, s, dt) { const f = (y, v) => [v, p.g - (p.k / p.mass) * y - (p.damp / p.mass) * v]; const k1 = f(s.y, s.v), k2 = f(s.y + dt / 2 * k1[0], s.v + dt / 2 * k1[1]), k3 = f(s.y + dt / 2 * k2[0], s.v + dt / 2 * k2[1]), k4 = f(s.y + dt * k3[0], s.v + dt * k3[1]); s.y += dt / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]); s.v += dt / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]); s.t += dt },
  cam(r) { r.cam.t = [0, 1.6, 0]; r.cam.d = 7.4; r.cam.yaw = .5; r.cam.pitch = .18 },
  draw(r, p, s) {
    const top = 3.6, sc = 1.15, yb = top - .5 - s.y * sc, pts = [], n = 150, turns = 11; r.box([0, top + .08, 0], [2, .16, 1], WOOD); r.limb([-.7, top, 0], [-.7, 0, 0], .02, STEEL, false);
    for (let i = 0; i <= n; i++) { const q = i / n, a = q * turns * 2 * PI, yy = top - .3 - q * (top - .5 - (top - .5 - s.y * sc) - 0.0) * 0; pts.push([Math.cos(a) * .2, top - .1 - q * (top - .1 - (yb + .22)), Math.sin(a) * .2]) }
    r.limb([0, top, 0], pts[0], .03, STEEL, false); for (let i = 0; i < n; i++) r.limb(pts[i], pts[i + 1], .028, { c: col(210, 214, 222), metal: 1, rough: .25 }, false); r.limb(pts[n], [0, yb + .22, 0], .03, STEEL, false);
    const w = .22 + p.mass * .07; r.box([0, yb, 0], [w * 2, w * 1.3, w * 2], GOLD); r.box([0, 0.0, 0], [.001, .001, .001], DARK);
    const ey = top - .5 - s.eq * sc; r.draw(r.geo.cyl, M.trs([0, ey, 0], null, [.55, .006, .55]), { c: [1, 1, 1], em: [.4, .4, .5], a: .25, sh: false })
  },
  info(p, s) { const w = Math.sqrt(p.k / p.mass), T = 2 * PI / w, E = .5 * p.k * (s.y - s.eq) ** 2 + .5 * p.mass * s.v ** 2; return [["ω", f2(w, 2) + " rad/s"], ["T", f2(T, 3) + " s"], ["E", f2(E, 2) + " J"], ["x", f2(s.y - s.eq, 2) + " m"]] },
  graph(p, s) { const A = p.amp || 1, ke = .5 * p.mass * s.v ** 2, pe = .5 * p.k * (s.y - s.eq) ** 2, t0 = .5 * p.k * A * A; return { v: [(s.y - s.eq) / A, ke / t0, pe / t0], s: [["x", "#E8C468"], ["KE", "#3FD0A0"], ["PE", "#BF7AF5"]] } }
};
SIM.incline = {
  P: [["g", 9.81, 1, 25, .01], ["ang", 30, 0, 70, 1, "°"], ["mu", .2, 0, 1, .01], ["mass", 2, .5, 10, .1, "kg"]],
  init(p, s) { s.d = 0; s.v = 0; s.t = 0 },
  step(p, s, dt) { const a = p.ang * PI / 180, drive = p.g * Math.sin(a), fr = p.mu * p.g * Math.cos(a); let acc = 0; if (Math.abs(s.v) < 1e-4) { if (drive > fr) acc = drive - fr } else acc = drive - Math.sign(s.v) * fr; s.v += acc * dt; if (s.v < 0) s.v = 0; s.d += s.v * dt; s.t += dt; if (s.d > 5.4) { s.d = 0; s.v = 0 } },
  cam(r) { r.cam.t = [0, 1.2, 0]; r.cam.d = 9; r.cam.yaw = .55; r.cam.pitch = .25 },
  draw(r, p, s) {
    const a = p.ang * PI / 180, Lr = 6.4, ca = Math.cos(a), sa = Math.sin(a), o = [-3.2, 0, 0], dir = [ca, sa, 0], nrm = [-sa, ca, 0];
    r.draw(r.geo.box, M.mul(M.T(-3.2 + ca * Lr / 2, sa * Lr / 2 - .06, 0), M.mul(M.RZ(a), M.S(Lr, .12, 1.7))), { c: col(120, 124, 134), metal: .3, rough: .55 });
    r.box([-3.2 + ca * Lr / 2 + .0, -.06, 0], [.001, .001, .001], DARK); r.draw(r.geo.box, M.trs([0, .02, 0], null, [9, .04, 3]), { c: [.12, .11, .1], rough: .9, rs: true });
    const pos = V.add(V.add(o, V.mul(dir, .6 + s.d)), V.mul(nrm, .3)); const sz = .45 + p.mass * .035; r.draw(r.geo.box, M.mul(M.T(pos[0], pos[1] + 0, pos[2]), M.mul(M.RZ(a), M.S(sz * 1.5, sz, sz * 1.3))), WOOD);
    const c = V.add(pos, V.mul(nrm, sz * .1)), W = p.mass * p.g, sc = .02;
    arrow(r, c, V.add(c, [0, -W * sc, 0]), { c: col(240, 90, 90), em: [.4, .1, .1], sh: false }, .03);
    const N = W * Math.cos(a); arrow(r, c, V.add(c, V.mul(nrm, N * sc)), { c: col(90, 170, 240), em: [.1, .2, .4], sh: false }, .03);
    const fr = Math.min(p.mu * N, W * Math.sin(a)); if (fr > .05) arrow(r, c, V.add(c, V.mul(dir, -fr * sc)), { c: col(255, 200, 80), em: [.4, .3, .05], sh: false }, .03);
    for (let i = 0; i <= 18; i++) { const q = i / 18 * a; r.sphere([-3.2 + Math.cos(q) * 1.4, Math.sin(q) * 1.4, 1.0], .014, { c: [1, .85, .5], em: [.6, .45, .1], sh: false }) }
  },
  info(p, s) { const a = p.ang * PI / 180, acc = Math.max(0, p.g * (Math.sin(a) - p.mu * Math.cos(a))), crit = Math.atan(p.mu) * 180 / PI; return [["a", f2(acc, 2) + " m/s²"], ["v", f2(s.v, 2) + " m/s"], ["θc", f2(crit, 1) + "°"], [acc > 0 ? "↘" : "■", acc > 0 ? "slides" : "static"]] },
  graph(p, s) { return { v: [s.v / 12, s.d / 5.4], s: [["v", "#5AA9E6"], ["d", "#E8C468"]] } }
};
SIM.double = {
  P: [["g", 9.81, 1, 25, .01], ["l1", 1.2, .4, 2, .05, "m"], ["l2", 1.2, .4, 2, .05, "m"], ["a1", 120, 10, 175, 1, "°"], ["a2", 100, 10, 175, 1, "°"]],
  init(p, s) { s.a = p.a1 * PI / 180; s.b = p.a2 * PI / 180; s.wa = 0; s.wb = 0; s.t = 0; s.tr = []; s.k = 0 },
  step(p, s, dt) {
    const g = p.g, l1 = p.l1, l2 = p.l2, m1 = 1, m2 = 1;
    const f = (a, b, wa, wb) => { const d = a - b, den = 2 * m1 + m2 - m2 * Math.cos(2 * d), n1 = -g * (2 * m1 + m2) * Math.sin(a) - m2 * g * Math.sin(a - 2 * b) - 2 * Math.sin(d) * m2 * (wb * wb * l2 + wa * wa * l1 * Math.cos(d)), n2 = 2 * Math.sin(d) * (wa * wa * l1 * (m1 + m2) + g * (m1 + m2) * Math.cos(a) + wb * wb * l2 * m2 * Math.cos(d)); return [wa, wb, n1 / (l1 * den), n2 / (l2 * den)] };
    const y = [s.a, s.b, s.wa, s.wb], k1 = f(...y), k2 = f(...y.map((v, i) => v + dt / 2 * k1[i])), k3 = f(...y.map((v, i) => v + dt / 2 * k2[i])), k4 = f(...y.map((v, i) => v + dt * k3[i])); s.a += dt / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]); s.b += dt / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]); s.wa += dt / 6 * (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2]); s.wb += dt / 6 * (k1[3] + 2 * k2[3] + 2 * k3[3] + k4[3]); s.t += dt;
    if ((s.k++ % 4) === 0) { const q = this.pos(p, s); s.tr.push(q[1]); if (s.tr.length > 260) s.tr.shift() }
  },
  pos(p, s) { const sc = 2.6 / (p.l1 + p.l2), pv = [0, 3.4, 0], A = [pv[0] + Math.sin(s.a) * p.l1 * sc, pv[1] - Math.cos(s.a) * p.l1 * sc, 0]; return [A, [A[0] + Math.sin(s.b) * p.l2 * sc, A[1] - Math.cos(s.b) * p.l2 * sc, 0], pv] },
  cam(r) { r.cam.t = [0, 1.6, 0]; r.cam.d = 8.2; r.cam.yaw = .25; r.cam.pitch = .1 },
  draw(r, p, s) {
    const q = this.pos(p, s), pv = q[2]; r.box([0, 3.5, -.2], [1.4, .14, .5], WOOD); r.sphere(pv, .07, STEEL); r.limb(pv, q[0], .02, STEEL, false); r.limb(q[0], q[1], .02, STEEL, false); r.sphere(q[0], .14, GOLD); r.sphere(q[1], .17, RED);
    s.tr.forEach((t, i) => { const k = i / s.tr.length; r.sphere([t[0], t[1], -.05], .012 + k * .02, { c: [1, .5 + k * .3, .3], em: [2.2 * k, .9 * k, .25 * k], a: .25 + k * .7, sh: false }) });
    r.draw(r.geo.box, M.trs([0, .015, -.2], null, [7, .03, 2.4]), { c: [.1, .09, .09], rough: .9 })
  },
  info(p, s) { const q = this.pos(p, s), E = -p.g * (p.l1 * 2 * Math.cos(s.a) + p.l2 * Math.cos(s.b)) + .5 * (p.l1 * s.wa) ** 2 * 2 + .5 * ((p.l1 * s.wa) ** 2 + (p.l2 * s.wb) ** 2 + 2 * p.l1 * p.l2 * s.wa * s.wb * Math.cos(s.a - s.b)); return [["θ₁", f2(s.a * 180 / PI % 360, 0) + "°"], ["θ₂", f2(s.b * 180 / PI % 360, 0) + "°"], ["t", f2(s.t, 1) + " s"], ["E", f2(E, 1) + " J"]] },
  graph(p, s) { return { v: [Math.sin(s.a), Math.sin(s.b)], s: [["θ₁", "#E8C468"], ["θ₂", "#F0605A"]] } }
};
const ALIAS = { pendulum: "pendulum", pend: "pendulum", swing: "pendulum", projectile: "projectile", cannon: "projectile", ballistic: "projectile", launch: "projectile", throw: "projectile", collision: "collision", collide: "collision", bounce: "collision", momentum: "collision", spring: "spring", oscillator: "spring", shm: "spring", harmonic: "spring", incline: "incline", slope: "incline", ramp: "incline", friction: "incline", double: "double", doublependulum: "double", chaos: "double", chaotic: "double" };

function mount(el, cfg, u) {
  const T = u.L(L), c = cfg.map, id = ALIAS[String(c.type || c.sim || "pendulum").toLowerCase().replace(/[\s_-]/g, "")] || null;
  if (!id) { el.innerHTML = u.head(T.badge, c.title || "") + `<div class="phx-note">${T.empty}</div>`; return }
  const sim = SIM[id], P = {}; sim.P.forEach(d => { const k = d[0], v = u.num(c[k] != null ? c[k] : c[({ len: "length", ang: "angle", spd: "speed", mass: "m" }[k]) || k], NaN); P[k] = isFinite(v) ? clamp(v, d[2] * (d[2] < 0 ? 1.5 : .5), d[3] * 1.5) : d[1] });
  const sl = {}; sim.P.forEach(d => sl[d[0]] = d);
  u.css("ph-css", `.ph-v{position:relative;border-radius:18px;overflow:hidden;border:1px solid var(--ln);background:#0b0907}.ph-ctl{display:grid;grid-template-columns:1fr 1fr;gap:2px 16px;margin-top:8px}@media(max-width:420px){.ph-ctl{grid-template-columns:1fr}}.ph-top{display:flex;gap:8px;align-items:center;margin:10px 0 2px}.ph-ro{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:10px 0}.ph-ro div{padding:8px 6px;border-radius:12px;background:var(--bg1);border:1px solid var(--ln);text-align:center}.ph-ro small{display:block;font:600 9px 'IBM Plex Mono',monospace;letter-spacing:.1em;color:var(--mu)}.ph-ro b{font:700 13.5px 'IBM Plex Mono',monospace;font-variant-numeric:tabular-nums}.ph-lab{display:flex;justify-content:space-between;font:600 11px 'Inter Tight','Vazirmatn';color:var(--mu)}.ph-lab b{color:var(--ink);font-variant-numeric:tabular-nums}`);
  const hasG = !!sl.g;
  el.innerHTML = u.head(T.badge, c.title || T[id], c.note || "") + `<div style="padding:6px 14px 14px"><div class="ph-v" data-v></div><div class="ph-top"><button class="phx-btn" data-pl style="min-width:92px">${T.pause}</button><button class="phx-btn s" data-rs>${T.reset}</button><span style="flex:1"></span>${["¼", "1", "2"].map((x, i) => `<button class="phx-chip${i === 1 ? " on" : ""}" data-sp="${[.25, 1, 2][i]}">${x}×</button>`).join("")}</div>
  ${hasG ? `<div class="phx-row" style="margin:6px 0 0">${Object.keys(PLANET).map(k => `<button class="phx-chip" data-pl2="${k}">${T[k]}</button>`).join("")}</div>` : ""}
  <div class="ph-ro" data-ro></div><div class="phx-cv" data-gr></div><div class="ph-ctl">${sim.P.map(d => `<div><div class="ph-lab"><span>${T[d[0]]}</span><b data-n="${d[0]}"></b></div><input class="phx-rng" type="range" data-k="${d[0]}" min="${d[2]}" max="${d[3]}" step="${d[4]}" value="${P[d[0]]}"></div>`).join("")}</div></div><div class="phx-note">${T.note}</div>`;
  const vw = el.querySelector("[data-v]"), R = G.create(vw, { height: w => Math.round(clamp(w * .72, 230, 420)), bg: [.043, .037, .031], fog: .012, shadowR: 6 });
  if (!R) { vw.innerHTML = `<div class="phx-note">${T.nogl}</div>`; return }
  R.cam.yaw = .4; R.cam.pitch = .3; R.orbit({ minD: 4, maxD: 14, minP: .02, maxP: 1.3 }); const S = {}; let run = true, speed = 1, acc = 0;
  function reset() { Object.keys(S).forEach(k => delete S[k]); sim.init(P, S); sim.cam && sim.cam(R, P, S); gh.length = 0 }
  const gh = [], gcv = u.canvas(el.querySelector("[data-gr]"), 104, () => { });
  function showNums() { sim.P.forEach(d => { const n = el.querySelector(`[data-n="${d[0]}"]`); n.textContent = f2(P[d[0]], d[4] < .1 ? 2 : d[4] < 1 ? 1 : 0) + (d[5] ? " " + d[5] : ""); const i = el.querySelector(`[data-k="${d[0]}"]`); i.style.setProperty("--v", ((P[d[0]] - d[2]) / (d[3] - d[2]) * 100) + "%") }) }
  showNums(); reset();
  el.addEventListener("input", e => { const k = e.target.dataset && e.target.dataset.k; if (!k) return; P[k] = +e.target.value; showNums(); reset() });
  el.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.pl != null) { run = !run; b.textContent = run ? T.pause : T.play } else if (b.dataset.rs != null) reset(); else if (b.dataset.sp) { speed = +b.dataset.sp; el.querySelectorAll("[data-sp]").forEach(x => x.classList.toggle("on", x === b)) } else if (b.dataset.pl2) { P.g = PLANET[b.dataset.pl2]; const i = el.querySelector('[data-k="g"]'); i.value = P.g; showNums(); reset() }
  });
  function drawGraph() {
    const g = sim.graph(P, S); gh.push(g.v); if (gh.length > 420) gh.shift(); const { ctx, w, h } = gcv; ctx.clearRect(0, 0, w, h); ctx.strokeStyle = "rgba(255,255,255,.08)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2); ctx.stroke();
    g.s.forEach((s, j) => { ctx.strokeStyle = s[1]; ctx.lineWidth = 1.8; ctx.beginPath(); gh.forEach((v, i) => { const x = i / 420 * w, y = h / 2 - clamp(v[j], -1.4, 1.4) * h * .36; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y) }); ctx.stroke(); ctx.fillStyle = s[1]; ctx.font = "600 10px 'IBM Plex Mono',monospace"; ctx.fillText(s[0], 8 + j * 46, 14) })
  }
  const ro = el.querySelector("[data-ro]"); let rt = 0;
  u.loop(el, (dt, t) => {
    if (run) { acc += Math.min(dt, .05) * speed; const h = 1 / 480; let n = 0; while (acc >= h && n < 80) { sim.step(P, S, h); acc -= h; n++ } if (n >= 80) acc = 0 }
    if (R.idle()) R.cam.yaw += dt * .05;
    R.begin(); R.ground(7); sim.draw(R, P, S); R.end();
    if ((rt += dt) > .12) { rt = 0; ro.innerHTML = sim.info(P, S).map(x => `<div><small>${esc(x[0])}</small><b>${esc(x[1])}</b></div>`).join("") } drawGraph()
  });
}
const PROMPT = `PHYSICS LAB (the user asks to simulate, show or explain a mechanics phenomenon: pendulum, projectile, collision, spring, inclined plane/friction, chaos). Emit one \`\`\`physics block — the card runs a real RK4 simulation in shaded 3D with live graphs and sliders.
 type: pendulum | projectile | collision | spring | incline | double     title: …    lang: fa|en    note: one short line
 then optional numeric overrides (SI units): g, length, angle (deg), damp | speed, angle, h, drag | m1, m2, v1, v2, e | mass, k, damp, amp | angle, mu, mass | l1, l2, a1, a2
Add 2-4 sentences afterwards: the governing equation, what to change and what the student should notice.`;
PHX.register({ id: "physics", alias: ["physics", "sim", "simulation", "mechanics", "phys"], title: { en: "Physics" }, building: { en: "Setting up the lab…", fa: "در حال چیدن آزمایشگاه…" }, act: { en: "Simulating physics", fa: "شبیه‌سازی فیزیک" },
  want: /(physic|pendul|projectile|trajectory|collision|momentum|spring|oscillat|incline|friction|gravity|newton|kinematic|فیزیک|آونگ|پرتاب|برخورد|فنر|شیب|اصطکاک|گرانش|نیوتن|سقوط)/i, prompt: PROMPT, mount });
window.PHR_PHYSICS = { SIM };
})();
