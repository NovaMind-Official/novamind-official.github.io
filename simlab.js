/* Phraortes · Simulation lab — ```simlab   ANY dynamic system from its equations: ODE solver (RK4), live sliders, time plots, phase portrait, animated scene.
   The model writes parameters + equations; this card compiles them with its own safe expression parser (no eval) and runs them on-device. */
(function () {
"use strict";
if (!window.PHX) return;
const U = PHX.u, esc = U.esc, clamp = U.clamp;
const L = {
  en: { badge: "Simulation", play: "Play", pause: "Pause", replay: "Replay", reset: "Reset", params: "Parameters", init: "Initial values", now: "Now", time: "Time", speed: "Speed", plot: "Over time", phase: "Phase portrait", unstable: "The numbers blow up here — this system is unstable with these values. Change a slider.", err: "This simulation could not be built", unknown: "Unknown name", noeq: "No equations were given", cap: "Drag the graph or the bar to scrub time · move a slider to re-run", model: "Equations" },
  fa: { badge: "شبیه‌سازی", play: "پخش", pause: "مکث", replay: "دوباره", reset: "از نو", params: "پارامترها", init: "مقادیر اولیه", now: "اکنون", time: "زمان", speed: "سرعت", plot: "در گذر زمان", phase: "نمودار فاز", unstable: "اعداد در اینجا منفجر می‌شوند — با این مقادیر سیستم ناپایدار است. یک اسلایدر را تغییر بده.", err: "ساخت این شبیه‌سازی ممکن نشد", unknown: "نام ناشناخته", noeq: "معادله‌ای داده نشده", cap: "برای حرکت در زمان روی نمودار یا نوار بکش · با اسلایدر دوباره اجرا می‌شود", model: "معادلات" }
};
/* ─────────── safe expression compiler ─────────── */
const FN = {
  sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos, atan: Math.atan, atan2: Math.atan2, sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh,
  exp: Math.exp, ln: Math.log, log: Math.log10, sqrt: Math.sqrt, abs: Math.abs, min: Math.min, max: Math.max, pow: Math.pow, sign: Math.sign, floor: Math.floor, ceil: Math.ceil, round: Math.round,
  hypot: Math.hypot, mod: (a, b) => a - b * Math.floor(a / b), clamp: (x, a, b) => Math.min(b, Math.max(a, x)), step: x => x >= 0 ? 1 : 0, sat: x => Math.max(-1, Math.min(1, x))
};
const CONST = { pi: Math.PI, e: Math.E, tau: Math.PI * 2 };
function compile(src, idx) {
  const re = /\s*(?:(\d+\.?\d*(?:[eE][+-]?\d+)?|\.\d+)|([A-Za-z_][A-Za-z0-9_]*)|(<=|>=|==|!=|[-+*\/^(),<>%]))/y, tk = []; re.lastIndex = 0; src = String(src).replace(/\u2212/g, "-").replace(/[×·]/g, "*").replace(/÷/g, "/").replace(/\*\*/g, "^");
  let m; while (re.lastIndex < src.length && (m = re.exec(src))) { tk.push(m[1] !== undefined ? { n: parseFloat(m[1]) } : m[2] !== undefined ? { id: m[2] } : { op: m[3] }) }
  if (re.lastIndex < src.trimEnd().length) throw new Error("bad character near “" + src.slice(re.lastIndex, re.lastIndex + 6).trim() + "”");
  let p = 0; const peek = () => tk[p], eat = o => { const t = tk[p]; if (t && t.op === o) { p++; return true } return false };
  function cmp() { let a = add(); const t = peek(); if (t && t.op && /^(<=|>=|==|!=|<|>)$/.test(t.op)) { p++; const b = add(), o = t.op; return o === "<" ? (V, T) => a(V, T) < b(V, T) ? 1 : 0 : o === ">" ? (V, T) => a(V, T) > b(V, T) ? 1 : 0 : o === "<=" ? (V, T) => a(V, T) <= b(V, T) ? 1 : 0 : o === ">=" ? (V, T) => a(V, T) >= b(V, T) ? 1 : 0 : o === "==" ? (V, T) => a(V, T) === b(V, T) ? 1 : 0 : (V, T) => a(V, T) !== b(V, T) ? 1 : 0 } return a }
  function add() { let a = mul(); for (;;) { if (eat("+")) { const x = a, b = mul(); a = (V, T) => x(V, T) + b(V, T) } else if (eat("-")) { const x = a, b = mul(); a = (V, T) => x(V, T) - b(V, T) } else return a } }
  function mul() { let a = una(); for (;;) { if (eat("*")) { const x = a, b = una(); a = (V, T) => x(V, T) * b(V, T) } else if (eat("/")) { const x = a, b = una(); a = (V, T) => x(V, T) / b(V, T) } else if (eat("%")) { const x = a, b = una(); a = (V, T) => x(V, T) % b(V, T) } else return a } }
  function una() { if (eat("-")) { const a = una(); return (V, T) => -a(V, T) } if (eat("+")) return una(); return pw() }
  function pw() { const a = atom(); if (eat("^")) { const b = una(); return (V, T) => Math.pow(a(V, T), b(V, T)) } return a }
  function atom() {
    const t = tk[p++]; if (!t) throw new Error("unexpected end");
    if (t.n !== undefined) { const v = t.n; return () => v }
    if (t.op === "(") { const a = cmp(); if (!eat(")")) throw new Error("missing )"); return a }
    if (t.id) {
      const id = t.id, lo = id.toLowerCase();
      if (peek() && peek().op === "(") {
        p++; const args = []; if (!eat(")")) { do { args.push(cmp()) } while (eat(",")); if (!eat(")")) throw new Error("missing )") }
        if (lo === "if") { if (args.length !== 3) throw new Error("if needs 3 arguments"); const [c, a, b] = args; return (V, T) => c(V, T) ? a(V, T) : b(V, T) }
        const f = FN[lo]; if (!f) throw new Error("unknown function " + id); const n = args.length;
        return n === 1 ? (V, T) => f(args[0](V, T)) : n === 2 ? (V, T) => f(args[0](V, T), args[1](V, T)) : (V, T) => f(...args.map(a => a(V, T)))
      }
      if (id === "t") return (V, T) => T;
      if (idx.has(id)) { const k = idx.get(id); return V => V[k] }
      if (lo in CONST) { const v = CONST[lo]; return () => v }
      throw new Error("unknown name “" + id + "”")
    }
    throw new Error("unexpected “" + (t.op || "") + "”")
  }
  const f = cmp(); if (p < tk.length) throw new Error("unexpected “" + (tk[p].op || tk[p].id || tk[p].n) + "”"); return f
}
/* ─────────── model ─────────── */
const nm = s => String(s || "").trim(), isName = s => /^[A-Za-z_][A-Za-z0-9_]*$/.test(s) && !(s.toLowerCase() in FN) && s !== "t" && !(s in CONST);
const num = (s, d) => { const v = parseFloat(String(s).replace(/[^\d.eE+\-]/g, "")); return isFinite(v) ? v : d };
function build(cfg) {
  const all = cfg.all || {}, S = { params: [], vars: [], eqs: [], calcs: [], T: clamp(num(cfg.map.time, 20), .05, 5000) };
  /* second-order laws:  x'' = expr   (also  d2x/dt2 = expr)  → auto-creates the velocity variable x_v and the two first-order equations; initial velocity from  vel: x | v0  */
  (function () {
    const eqs = [], vars = (all.var || []).slice(), vel = {}; (all.vel || []).forEach(l => { const a = U.split(l); if (a[0]) vel[nm(a[0])] = num(a[1], 0) });
    (all.eq || []).forEach(l => {
      const m = String(l).match(/^\s*(?:([A-Za-z_]\w*)\s*(?:''|"|\u2033|\u2032\u2032|\u2019\u2019)|d2\s*([A-Za-z_]\w*)\s*\/\s*dt2|d\^2\s*([A-Za-z_]\w*)\s*\/\s*dt\^2)\s*=\s*(.+)$/);
      if (!m) { eqs.push(l); return }
      const n = m[1] || m[2] || m[3], v = n + "_v";
      if (!vars.some(x => nm(U.split(x)[0]) === v)) vars.push(v + " | " + (vel[n] || 0) + " | " + n + " velocity");
      eqs.push(n + "' = " + v); eqs.push(v + "' = " + m[4]);
    });
    all.var = vars; all.eq = eqs;
  })();
  (all.param || []).forEach(l => { const a = U.split(l); const n = nm(a[0]); if (!isName(n)) return; const d = num(a[1], 1); let lo = num(a[2], NaN), hi = num(a[3], NaN); if (!isFinite(lo) || !isFinite(hi) || lo >= hi) { lo = d === 0 ? -1 : Math.min(0, d * 2); hi = d === 0 ? 1 : Math.max(0, d * 2); if (lo === hi) { lo = 0; hi = 1 } } S.params.push({ n, v: clamp(d, lo, hi), d, lo, hi, label: nm(a[4]) || n }) });
  (all.var || []).forEach(l => { const a = U.split(l); const n = nm(a[0]); if (!isName(n)) return; const d = num(a[1], 0), lo = num(a[2], NaN), hi = num(a[3], NaN), sl = isFinite(lo) && isFinite(hi) && lo < hi; S.vars.push({ n, v: d, d, lo: sl ? lo : 0, hi: sl ? hi : 0, slider: sl, label: nm(sl ? a[4] : (a[2] && isNaN(parseFloat(a[2])) ? a[2] : a[4])) || n }) });
  const names = new Map(); let k = 0; S.vars.forEach(v => names.set(v.n, k++)); S.params.forEach(p => names.set(p.n, k++)); S.calcs0 = []; (all.calc || []).forEach(l => { const m = String(l).match(/^\s*([A-Za-z_]\w*)\s*=\s*(.+)$/); if (m && isName(m[1]) && !names.has(m[1])) { S.calcs0.push({ n: m[1], src: m[2] }); names.set(m[1], k++) } });
  S.nV = S.vars.length; S.nP = S.params.length; S.size = k; const errs = [];
  S.calcs = S.calcs0.map(c => { try { return { n: c.n, f: compile(c.src, names), k: names.get(c.n), src: c.src } } catch (e) { errs.push(c.n + ": " + e.message); return null } }).filter(Boolean);
  const eqf = new Array(S.nV).fill(null);
  (all.eq || []).forEach(l => { const m = String(l).match(/^\s*(?:d\s*([A-Za-z_]\w*)\s*\/\s*dt|([A-Za-z_]\w*)\s*['’′]|([A-Za-z_]\w*)\s*_dot)\s*=\s*(.+)$/); if (!m) { errs.push("equation “" + l + "” should look like  x' = …"); return } const n = m[1] || m[2] || m[3], i = S.vars.findIndex(v => v.n === n); if (i < 0) { errs.push("equation for “" + n + "” but no var: line"); return } try { eqf[i] = { f: compile(m[4], names), src: m[4] } } catch (e) { errs.push(n + "' : " + e.message) } });
  S.eqf = eqf; S.eqSrc = S.vars.map((v, i) => eqf[i] ? v.n + "' = " + eqf[i].src : null).filter(Boolean);
  if (!S.nV) errs.push(L.en.noeq); else if (!eqf.some(Boolean)) errs.push(L.en.noeq);
  S.errs = errs; S.names = names;
  const want = (key, def) => { const raw = (cfg.map[key] || "").split(",").map(nm).filter(Boolean); return raw.length ? raw : def };
  const outs = S.vars.map(v => v.n).concat(S.calcs.map(c => c.n));
  S.plot = want("plot", S.vars.map(v => v.n)).filter(n => outs.includes(n)); if (!S.plot.length) S.plot = S.vars.map(v => v.n).slice(0, 4);
  const ph = want("phase", []).filter(n => outs.includes(n)); S.phase = ph.length >= 2 ? ph.slice(0, 2) : null;
  const an = U.split(String((all.anim || [])[0] || cfg.map.anim || "")); S.anim = an[0] ? { type: nm(an[0]).toLowerCase(), a: nm(an[1]), b: nm(an[2]), c: nm(an[3]) } : null;
  return S
}
function solve(S) {
  const n = S.nV, N = clamp(Math.ceil(S.T / .004), 800, 7000), h = S.T / N, V = new Float64Array(S.size), y = new Float64Array(n), k1 = new Float64Array(n), k2 = new Float64Array(n), k3 = new Float64Array(n), k4 = new Float64Array(n), tmp = new Float64Array(n);
  S.params.forEach((p, i) => V[n + i] = p.v); S.vars.forEach((v, i) => y[i] = v.v);
  const outs = S.vars.map((v, i) => ({ n: v.n, g: i })).concat(S.calcs.map(c => ({ n: c.n, c }))), data = outs.map(() => new Float64Array(N + 1)), times = new Float64Array(N + 1);
  function der(yy, t, out) { for (let i = 0; i < n; i++) V[i] = yy[i]; for (const c of S.calcs) V[c.k] = c.f(V, t); for (let i = 0; i < n; i++) out[i] = S.eqf[i] ? S.eqf[i].f(V, t) : 0 }
  function save(i, t) { times[i] = t; for (let i2 = 0; i2 < n; i2++) V[i2] = y[i2]; for (const c of S.calcs) V[c.k] = c.f(V, t); outs.forEach((o, j) => { data[j][i] = o.c ? V[o.c.k] : y[o.g] }) }
  let last = N, bad = false; save(0, 0);
  for (let i = 0; i < N; i++) {
    const t = i * h; der(y, t, k1); for (let j = 0; j < n; j++) tmp[j] = y[j] + h / 2 * k1[j]; der(tmp, t + h / 2, k2); for (let j = 0; j < n; j++) tmp[j] = y[j] + h / 2 * k2[j]; der(tmp, t + h / 2, k3); for (let j = 0; j < n; j++) tmp[j] = y[j] + h * k3[j]; der(tmp, t + h, k4);
    for (let j = 0; j < n; j++) { y[j] += h / 6 * (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j]); if (!isFinite(y[j]) || Math.abs(y[j]) > 1e9) bad = true }
    if (bad) { last = i; break } save(i + 1, (i + 1) * h)
  }
  return { N: last, times, data, names: outs.map(o => o.n), bad, T: bad ? times[Math.max(0, last)] : S.T }
}
/* ─────────── drawing ─────────── */
const PAL = ["#8f86ff", "#19b8e6", "#f0b429", "#e5685d", "#3ecf8e", "#c084fc", "#ff8fb1"];
function nice(lo, hi) { if (!(hi > lo)) { const d = Math.abs(lo) || 1; lo -= d * .5; hi += d * .5 } const span = hi - lo, st = Math.pow(10, Math.floor(Math.log10(span / 4))), r = span / 4 / st, f = r < 1.5 ? 1 : r < 3.5 ? 2 : r < 7.5 ? 5 : 10, step = f * st; return { lo: Math.floor(lo / step) * step, hi: Math.ceil(hi / step) * step, step } }
const fmt = v => { if (!isFinite(v)) return "—"; const a = Math.abs(v); return a === 0 ? "0" : a >= 1e4 || a < 1e-3 ? v.toExponential(2) : a >= 100 ? v.toFixed(0) : a >= 10 ? v.toFixed(1) : a >= 1 ? v.toFixed(2) : v.toFixed(3) };
function mount(el, cfg, u) {
  const T = u.L(L), S = build(cfg), title = cfg.map.title || T.badge;
  el.innerHTML = u.head(T.badge, title, "");
  const body = document.createElement("div"); body.style.cssText = "padding:0 14px 14px"; el.appendChild(body);
  if (S.errs.length) { body.innerHTML = `<div class="phx-note" style="margin:6px 2px;color:#e5685d"><b>${esc(T.err)}</b><br>${S.errs.map(esc).join("<br>")}</div>`; return }
  const cs = getComputedStyle(el), ink = () => (getComputedStyle(el).getPropertyValue("--ink") || cs.color || "#999").trim();
  let R = null, head = 0, playing = true, speed = 1, plotOn = new Set(S.plot), dirty = true;
  body.innerHTML = `${S.anim ? `<div class="phx-cv" data-st></div>` : ""}
  <div class="phx-sec" style="margin:14px 2px 6px">${esc(T.plot)}</div><div class="phx-cv" data-pl style="touch-action:none"></div><div data-lg style="display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 2px"></div>
  ${S.phase ? `<div class="phx-sec" style="margin:14px 2px 6px">${esc(T.phase)} · ${esc(S.phase[1])} / ${esc(S.phase[0])}</div><div class="phx-cv" data-ph></div>` : ""}
  <div style="display:flex;align-items:center;gap:8px;margin:14px 0 4px"><button type="button" class="phx-btn" data-play style="min-width:92px"></button><button type="button" class="phx-chip" data-reset>${esc(T.reset)}</button><span style="flex:1"></span>${[.5, 1, 2, 4].map(s => `<button type="button" class="phx-chip${s === 1 ? " on" : ""}" data-sp="${s}">${s}×</button>`).join("")}</div>
  <input type="range" data-scrub min="0" max="1000" value="0" style="width:100%;accent-color:var(--p,#8f86ff);margin:6px 0 2px"><div data-ro style="display:flex;flex-wrap:wrap;gap:6px;margin:6px 0"></div>
  <div data-ctl></div><div class="phx-note" style="margin:10px 2px 0" data-msg></div>`;
  const q = s => body.querySelector(s), ro = q("[data-ro]"), lg = q("[data-lg]"), msg = q("[data-msg]"), pb = q("[data-play]"), sc = q("[data-scrub]");
  /* sliders */
  const ctl = q("[data-ctl]");
  const mk = (list, label, kind) => { if (!list.length) return; const sec = document.createElement("div"); sec.innerHTML = `<div class="phx-sec" style="margin:14px 2px 4px">${esc(label)}</div>`; list.forEach(p => { const row = document.createElement("div"); row.style.cssText = "display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,2fr) 58px;gap:10px;align-items:center;margin:6px 0"; const step = (p.hi - p.lo) / 400; row.innerHTML = `<span style="font:600 12.5px 'Inter Tight','Vazirmatn';color:var(--ink)" dir="auto">${esc(p.label)}</span><input type="range" min="${p.lo}" max="${p.hi}" step="${step}" value="${p.v}" style="width:100%;accent-color:var(--p,#8f86ff)"><b style="font:600 12px 'IBM Plex Mono',monospace;text-align:right;color:var(--ink)">${fmt(p.v)}</b>`; const inp = row.querySelector("input"), out = row.querySelector("b"); inp.addEventListener("input", () => { p.v = parseFloat(inp.value); out.textContent = fmt(p.v); dirty = true; schedule() }); sec.appendChild(row) }); ctl.appendChild(sec) };
  mk(S.params, T.params); mk(S.vars.filter(v => v.slider), T.init);
  let sched = 0; function schedule() { if (!sched) sched = requestAnimationFrame(() => { sched = 0; recompute() }) }
  function recompute() { try { R = solve(S) } catch (e) { msg.textContent = T.err + ": " + e.message; return } if (!R.bad) { dirty = false } msg.textContent = R.bad ? T.unstable : T.cap; head = Math.min(head, R.N); draw() }
  /* canvases */
  const stage = S.anim ? u.canvas(q("[data-st]"), 190, () => draw()) : null, plot = u.canvas(q("[data-pl]"), 170, () => draw()), phase = S.phase ? u.canvas(q("[data-ph]"), w => Math.min(260, Math.max(170, w * .8)), () => draw()) : null;
  const col = n => PAL[Math.max(0, S.plot.indexOf(n)) % PAL.length], series = n => R.data[R.names.indexOf(n)];
  lg.innerHTML = S.plot.map(n => `<button type="button" class="phx-chip on" data-n="${esc(n)}" style="border-color:${col(n)}66"><i style="display:inline-block;width:9px;height:9px;border-radius:50%;background:${col(n)};margin-right:6px"></i>${esc(n)}</button>`).join("");
  lg.addEventListener("click", e => { const b = e.target.closest("[data-n]"); if (!b) return; const n = b.dataset.n; if (plotOn.has(n)) { if (plotOn.size > 1) plotOn.delete(n) } else plotOn.add(n); b.style.opacity = plotOn.has(n) ? 1 : .35; draw() });
  function drawPlot() {
    const o = plot, x = o.ctx, w = o.w, h = o.h, ik = ink(); x.clearRect(0, 0, w, h); const on = S.plot.filter(n => plotOn.has(n)); let lo = Infinity, hi = -Infinity;
    on.forEach(n => { const d = series(n); for (let i = 0; i <= R.N; i += 2) { if (d[i] < lo) lo = d[i]; if (d[i] > hi) hi = d[i] } }); const nc = nice(lo, hi), L0 = 40, Rr = w - 18, Tp = 10, Bt = h - 22, X = t => L0 + t / R.T * (Rr - L0), Y = v => Bt - (v - nc.lo) / (nc.hi - nc.lo) * (Bt - Tp);
    x.font = "10px 'IBM Plex Mono',monospace"; x.textAlign = "right"; x.textBaseline = "middle"; x.lineWidth = 1;
    for (let v = nc.lo; v <= nc.hi + nc.step * .01; v += nc.step) { const yy = Y(v); x.globalAlpha = .13; x.strokeStyle = ik; x.beginPath(); x.moveTo(L0, yy); x.lineTo(Rr, yy); x.stroke(); x.globalAlpha = .55; x.fillStyle = ik; x.fillText(fmt(v), L0 - 5, yy) }
    x.textAlign = "center"; x.textBaseline = "top"; for (let i = 0; i <= 4; i++) { const t = R.T * i / 4; x.globalAlpha = .55; x.fillStyle = ik; x.fillText(fmt(t), X(t), Bt + 6) } x.globalAlpha = 1;
    on.forEach(n => { const d = series(n), c = col(n), st = Math.max(1, Math.floor(R.N / 700)); x.lineWidth = 2; x.lineJoin = "round";
      x.globalAlpha = .28; x.strokeStyle = c; x.beginPath(); for (let i = 0; i <= R.N; i += st) { const px = X(R.times[i]), py = Y(d[i]); i ? x.lineTo(px, py) : x.moveTo(px, py) } x.stroke();
      x.globalAlpha = 1; x.beginPath(); for (let i = 0; i <= head; i += st) { const px = X(R.times[i]), py = Y(d[i]); i ? x.lineTo(px, py) : x.moveTo(px, py) } x.lineTo(X(R.times[head]), Y(d[head])); x.stroke(); x.fillStyle = c; x.beginPath(); x.arc(X(R.times[head]), Y(d[head]), 4, 0, 7); x.fill() });
    x.globalAlpha = .45; x.strokeStyle = ik; x.setLineDash([3, 3]); x.beginPath(); x.moveTo(X(R.times[head]), Tp); x.lineTo(X(R.times[head]), Bt); x.stroke(); x.setLineDash([]); x.globalAlpha = 1; o._X = X; o._L0 = L0; o._Rr = Rr
  }
  function drawPhase() {
    const o = phase, x = o.ctx, w = o.w, h = o.h, ik = ink(), [a, b] = S.phase, da = series(a), db = series(b); x.clearRect(0, 0, w, h);
    let ax0 = Infinity, ax1 = -Infinity, by0 = Infinity, by1 = -Infinity; for (let i = 0; i <= R.N; i += 2) { ax0 = Math.min(ax0, da[i]); ax1 = Math.max(ax1, da[i]); by0 = Math.min(by0, db[i]); by1 = Math.max(by1, db[i]) }
    const na = nice(ax0, ax1), nb = nice(by0, by1), L0 = 40, Rr = w - 12, Tp = 10, Bt = h - 22, X = v => L0 + (v - na.lo) / (na.hi - na.lo) * (Rr - L0), Y = v => Bt - (v - nb.lo) / (nb.hi - nb.lo) * (Bt - Tp);
    x.font = "10px 'IBM Plex Mono',monospace"; x.lineWidth = 1; x.textAlign = "right"; x.textBaseline = "middle";
    for (let v = nb.lo; v <= nb.hi + nb.step * .01; v += nb.step) { x.globalAlpha = .12; x.strokeStyle = ik; x.beginPath(); x.moveTo(L0, Y(v)); x.lineTo(Rr, Y(v)); x.stroke(); x.globalAlpha = .55; x.fillStyle = ik; x.fillText(fmt(v), L0 - 5, Y(v)) }
    x.textAlign = "center"; x.textBaseline = "top"; for (let v = na.lo; v <= na.hi + na.step * .01; v += na.step) { x.globalAlpha = .12; x.strokeStyle = ik; x.beginPath(); x.moveTo(X(v), Tp); x.lineTo(X(v), Bt); x.stroke(); x.globalAlpha = .55; x.fillStyle = ik; x.fillText(fmt(v), X(v), Bt + 6) } x.globalAlpha = 1;
    const st = Math.max(1, Math.floor(R.N / 900)); x.lineWidth = 2; x.lineJoin = "round"; x.strokeStyle = PAL[1]; x.globalAlpha = .28; x.beginPath(); for (let i = 0; i <= R.N; i += st) { i ? x.lineTo(X(da[i]), Y(db[i])) : x.moveTo(X(da[i]), Y(db[i])) } x.stroke();
    x.globalAlpha = 1; x.strokeStyle = PAL[0]; x.beginPath(); for (let i = 0; i <= head; i += st) { i ? x.lineTo(X(da[i]), Y(db[i])) : x.moveTo(X(da[i]), Y(db[i])) } x.lineTo(X(da[head]), Y(db[head])); x.stroke(); x.fillStyle = PAL[0]; x.beginPath(); x.arc(X(da[head]), Y(db[head]), 5, 0, 7); x.fill()
  }
  function drawStage() {
    const o = stage, x = o.ctx, w = o.w, h = o.h, ik = ink(), A = S.anim; x.clearRect(0, 0, w, h); x.lineCap = "round"; x.lineJoin = "round";
    const ser = n => { const i = R.names.indexOf(n); return i < 0 ? null : R.data[i] }, pv = n => { const i = S.params.findIndex(p => p.n === n); return i >= 0 ? S.params[i].v : parseFloat(n) };
    if (A.type === "pendulum") {
      const th = ser(A.a); if (!th) return; const Lr = isFinite(pv(A.b)) ? pv(A.b) : 1, sz = Math.min(h - 36, w * .46), px = w / 2, py = 18, rr = sz, bx = px + Math.sin(th[head]) * rr, by = py + Math.cos(th[head]) * rr;
      x.strokeStyle = ik; x.globalAlpha = .55; x.lineWidth = 3; x.beginPath(); x.moveTo(px - 26, py); x.lineTo(px + 26, py); x.stroke();
      for (let k = 0; k < 90; k++) { const i = Math.max(0, head - k * 3), a = Math.sin(th[i]) * rr + px, b = Math.cos(th[i]) * rr + py; x.globalAlpha = (1 - k / 90) * .35; x.fillStyle = PAL[1]; x.beginPath(); x.arc(a, b, 3, 0, 7); x.fill() }
      x.globalAlpha = 1; x.strokeStyle = ik; x.lineWidth = 2.4; x.beginPath(); x.moveTo(px, py); x.lineTo(bx, by); x.stroke(); x.fillStyle = PAL[0]; x.beginPath(); x.arc(bx, by, 14, 0, 7); x.fill(); x.fillStyle = ik; x.beginPath(); x.arc(px, py, 4, 0, 7); x.fill(); x.globalAlpha = .6; x.font = "11px 'IBM Plex Mono',monospace"; x.textAlign = "left"; x.fillText("L = " + fmt(Lr), 10, h - 10)
    } else if (A.type === "spring") {
      const xs = ser(A.a); if (!xs) return; let mx = 0; for (let i = 0; i <= R.N; i += 3) mx = Math.max(mx, Math.abs(xs[i])); mx = mx || 1; const y0 = h / 2, wall = 20, rest = w * .55, sc2 = (w * .3) / mx, mxp = wall + (rest - wall) + xs[head] * sc2, bw = 46;
      x.strokeStyle = ik; x.globalAlpha = .6; x.lineWidth = 3; x.beginPath(); x.moveTo(wall, y0 - 34); x.lineTo(wall, y0 + 34); x.stroke(); x.beginPath(); x.moveTo(wall, y0 + 34); x.lineTo(w - 12, y0 + 34); x.stroke(); x.globalAlpha = 1; x.lineWidth = 2.2;
      const sx = wall, ex = mxp - bw / 2, N = 14; x.strokeStyle = PAL[1]; x.beginPath(); x.moveTo(sx, y0); for (let i = 0; i < N; i++) { const a = sx + (ex - sx) * (i + .5) / N; x.lineTo(a, y0 + (i % 2 ? 14 : -14)) } x.lineTo(ex, y0); x.stroke();
      x.fillStyle = PAL[0]; x.beginPath(); x.roundRect ? x.roundRect(mxp - bw / 2, y0 - 22, bw, 44, 9) : x.rect(mxp - bw / 2, y0 - 22, bw, 44); x.fill(); x.globalAlpha = .4; x.strokeStyle = ik; x.setLineDash([3, 3]); x.beginPath(); x.moveTo(rest, y0 - 40); x.lineTo(rest, y0 + 30); x.stroke(); x.setLineDash([])
    } else if (A.type === "xy" || A.type === "orbit") {
      const xs = ser(A.a), ys = ser(A.b); if (!xs || !ys) return; let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity; for (let i = 0; i <= R.N; i += 2) { a0 = Math.min(a0, xs[i]); a1 = Math.max(a1, xs[i]); b0 = Math.min(b0, ys[i]); b1 = Math.max(b1, ys[i]) }
      if (A.type === "orbit") { const m = Math.max(Math.abs(a0), Math.abs(a1), Math.abs(b0), Math.abs(b1)) || 1; a0 = b0 = -m; a1 = b1 = m }
      const pad = 24, k = Math.min((w - pad * 2) / ((a1 - a0) || 1), (h - pad * 2) / ((b1 - b0) || 1)), ox = w / 2 - (a0 + a1) / 2 * k, oy = h / 2 + (b0 + b1) / 2 * k, X = v => ox + v * k, Y = v => oy - v * k;
      if (A.type === "orbit") { x.fillStyle = "#f0b429"; x.beginPath(); x.arc(X(0), Y(0), 7, 0, 7); x.fill() }
      x.lineWidth = 2; x.strokeStyle = PAL[1]; x.globalAlpha = .3; x.beginPath(); for (let i = 0; i <= R.N; i += Math.max(1, Math.floor(R.N / 500))) { i ? x.lineTo(X(xs[i]), Y(ys[i])) : x.moveTo(X(xs[i]), Y(ys[i])) } x.stroke(); x.globalAlpha = 1; x.strokeStyle = PAL[0]; x.beginPath(); for (let i = Math.max(0, head - 400); i <= head; i += 2) { i === Math.max(0, head - 400) ? x.moveTo(X(xs[i]), Y(ys[i])) : x.lineTo(X(xs[i]), Y(ys[i])) } x.stroke(); x.fillStyle = PAL[0]; x.beginPath(); x.arc(X(xs[head]), Y(ys[head]), 7, 0, 7); x.fill()
    } else if (A.type === "bars") {
      const names = [A.a, A.b, A.c].filter(Boolean).join(",").split(",").map(nm).filter(n => ser(n)); if (!names.length) return; let mx = 0; names.forEach(n => { const d = ser(n); for (let i = 0; i <= R.N; i += 2) mx = Math.max(mx, Math.abs(d[i])) }); mx = mx || 1;
      const bw = Math.min(70, (w - 40) / names.length - 14), base = h - 28; names.forEach((n, i) => { const v = ser(n)[head], hh = Math.max(2, Math.abs(v) / mx * (h - 60)), bx = w / 2 + (i - (names.length - 1) / 2) * (bw + 14) - bw / 2; x.fillStyle = PAL[i % PAL.length]; x.globalAlpha = .9; x.beginPath(); x.roundRect ? x.roundRect(bx, base - hh, bw, hh, 8) : x.rect(bx, base - hh, bw, hh); x.fill(); x.globalAlpha = 1; x.fillStyle = ik; x.font = "600 11px 'IBM Plex Mono',monospace"; x.textAlign = "center"; x.fillText(fmt(v), bx + bw / 2, base - hh - 7); x.globalAlpha = .6; x.fillText(n, bx + bw / 2, base + 14); x.globalAlpha = 1 })
    }
  }
  function readouts() {
    const names = R.names; ro.innerHTML = `<span class="phx-chip" style="cursor:default"><small style="opacity:.6">${esc(T.time)}</small> <b>${fmt(R.times[head])}</b></span>` + names.map((n, i) => `<span class="phx-chip" style="cursor:default"><small style="opacity:.6">${esc(n)}</small> <b>${fmt(R.data[i][head])}</b></span>`).join("");
    sc.value = Math.round(head / Math.max(1, R.N) * 1000)
  }
  function draw() { if (!R) return; const hf = head; head = Math.min(R.N, Math.max(0, Math.floor(head))); try { drawPlot(); phase && drawPhase(); stage && drawStage(); readouts() } catch (e) { console.warn("simlab", e) } finally { head = hf } pb.textContent = playing ? T.pause : (head >= R.N ? T.replay : T.play) }
  /* interaction */
  pb.addEventListener("click", () => { if (!R) return; if (!playing && head >= R.N) head = 0; playing = !playing; draw() });
  q("[data-reset]").addEventListener("click", () => { head = 0; playing = true; draw() });
  body.querySelectorAll("[data-sp]").forEach(b => b.addEventListener("click", () => { speed = parseFloat(b.dataset.sp); body.querySelectorAll("[data-sp]").forEach(x => x.classList.toggle("on", x === b)) }));
  sc.addEventListener("input", () => { if (!R) return; playing = false; head = Math.round(sc.value / 1000 * R.N); draw() });
  const scrubAt = e => { if (!R || !plot._X) return; const r = plot.cv.getBoundingClientRect(), px = (e.touches ? e.touches[0].clientX : e.clientX) - r.left; const f = clamp((px - plot._L0) / (plot._Rr - plot._L0), 0, 1); playing = false; head = Math.round(f * R.N); draw() };
  let down = false; plot.cv.addEventListener("pointerdown", e => { down = true; plot.cv.setPointerCapture && plot.cv.setPointerCapture(e.pointerId); scrubAt(e) }); plot.cv.addEventListener("pointermove", e => { if (down) scrubAt(e) }); ["pointerup", "pointercancel"].forEach(ev => plot.cv.addEventListener(ev, () => down = false));
  recompute();
  u.loop(el, dt => { if (!R || !playing) return; const rate = Math.max(1, R.T / 20) * speed, add = dt * rate / (R.T / Math.max(1, R.N)); head += add; if (head >= R.N) { head = R.N; playing = false } draw() });
  /* equations line (for transparency) */
  const eqn = document.createElement("div"); eqn.className = "phx-note"; eqn.style.cssText = "margin:8px 2px 0;font-family:'IBM Plex Mono',monospace;font-size:11px;direction:ltr;text-align:left"; eqn.innerHTML = "<b>" + esc(T.model) + "</b><br>" + S.eqSrc.map(esc).join("<br>") + (S.calcs.length ? "<br>" + S.calcs.map(c => esc(c.n + " = " + c.src)).join("<br>") : ""); body.appendChild(eqn)
}
const PROMPT = "```simlab — SIMULATION LAB for ANY dynamic system described by equations (biology, chemistry kinetics, circuits, mechanics beyond the 6 fixed physics sims, economics, epidemics, chaos, control, oscillators, cooling, orbits…). The app solves your equations on-device (RK4) and gives the student sliders, time graphs, a phase portrait and an animation. Use `physics` instead for the six built-in 3D sims (pendulum, projectile, collision, spring, incline, double pendulum). Format, one item per line:\n" +
  "title: Damped driven pendulum\n" +
  "time: 30   (seconds/units to simulate)\n" +
  "param: name | default | min | max | label   (a slider; use real, physically sensible ranges)\n" +
  "var: name | initial | label   (state variable; add | min | max before the label to give it a slider: var: x | 1 | -2 | 2 | position)\n" +
  "eq: x' = expression   (first-order)  OR  eq: x'' = expression   (SECOND-ORDER, Newton-style: the app adds the velocity x_v for you, e.g. eq: theta'' = -(g/L)*sin(theta) - b*theta_v ; give the starting velocity with  vel: theta | 0 ; you can plot/phase/calc with theta_v)\n" +
  "calc: E = 0.5*m*v^2 + m*g*h   (optional derived quantity you can plot)\n" +
  "plot: x, v, E   (what to graph over time)\n" +
  "phase: x, v   (optional phase portrait of two quantities)\n" +
  "anim: pendulum | theta | L   OR  anim: spring | x   OR  anim: xy | x | y   OR  anim: orbit | x | y   OR  anim: bars | a, b, c   (optional animated scene bound to variables)\n" +
  "note: one sentence on what to look for\n" +
  "Expressions use + - * / ^ ( ) and sin cos tan exp ln log sqrt abs min max pow sign floor atan2 if(cond,a,b) step(x), constants pi e, and the time variable t. Names are plain letters/digits/underscore, no spaces. Every var needs an eq. Check units, signs and that the system is stable for the default sliders. After the block, explain in 2-3 lines what the student should try (e.g. 'raise damping and watch the phase spiral in').";
PHX.register({ id: "simlab", alias: ["simlab", "simulator", "ode", "dynamics", "equations-sim"], title: { en: "Simulation" }, building: { en: "Compiling the equations…", fa: "در حال ساخت شبیه‌ساز…" }, act: { en: "Building the simulation", fa: "ساخت شبیه‌سازی" },
  want: /(simulat(e|ion|or)|differential equation|\bODE\b|phase portrait|lotka|predator.?prey|\bSIR\b|epidemic model|logistic growth|population model|chaos|lorenz|RLC|RC circuit|cooling law|شبیه.?ساز|شبیه.?سازی|معادله.{0,3}دیفرانسیل|شکارچی|همه.?گیری|مدار\s*(RC|RLC)|رشد جمعیت)/i,
  prompt: PROMPT, mount });
window.PHR_SIMLAB = { compile, build, solve };
})();
