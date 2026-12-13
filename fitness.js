/* Phraortes · Fitness coach — ```fitness   A posable 3D athlete (forward + inverse kinematics) performs each exercise with real joint ranges; rep/set/rest runner, muscle highlights, time + calorie estimate. */
(function () {
"use strict";
if (!window.PHX || !window.G3D) return;
const U = PHX.u, esc = U.esc, clamp = U.clamp, G = G3D, M = G.M, V = G.V, PI = Math.PI, D = PI / 180;
const L = {
  en: { badge: "Workout", start: "Start", pause: "Pause", next: "Next", rest: "Rest", skip: "Skip", set: "Set", reps: "reps", sets: "sets", done: "Workout complete", time: "Time", kcal: "Energy", total: "Sets", empty: "Add lines like  exercise: Squat | 3 | 12 | 60 | quads,glutes", nogl: "3D needs WebGL2, which this browser doesn't offer.", tempo: "Tempo", slow: "Slow", normal: "Normal", fast: "Fast", note: "Drag to orbit · tap an exercise to preview it", get: "Get ready", hold: "hold", sec: "s", min: "min",
    m: { quads: "Quads", glutes: "Glutes", hams: "Hamstrings", chest: "Chest", triceps: "Triceps", biceps: "Biceps", shoulders: "Shoulders", core: "Core", back: "Back", calves: "Calves", cardio: "Cardio", full: "Full body" } },
  fa: { badge: "تمرین", start: "شروع", pause: "مکث", next: "بعدی", rest: "استراحت", skip: "رد کن", set: "ست", reps: "تکرار", sets: "ست", done: "تمرین تمام شد", time: "زمان", kcal: "انرژی", total: "ست‌ها", empty: "خط‌هایی مثل  exercise: Squat | 3 | 12 | 60 | quads,glutes اضافه کن", nogl: "نمایش سه‌بعدی به WebGL2 نیاز دارد که این مرورگر ندارد.", tempo: "ریتم", slow: "آهسته", normal: "معمولی", fast: "تند", note: "بکش تا بچرخد · روی یک حرکت بزن تا ببینی", get: "آماده شو", hold: "نگه دار", sec: "ث", min: "دقیقه",
    m: { quads: "چهارسر ران", glutes: "باسن", hams: "همسترینگ", chest: "سینه", triceps: "سه‌سر", biceps: "دوسر بازو", shoulders: "شانه", core: "مرکز بدن", back: "پشت", calves: "ساق", cardio: "قلبی", full: "کل بدن" } }
};
/* kinds: name keywords → motion + default muscles + MET */
const KINDS = [
  ["squat", /squat|اسکات|goblet|سیت/i, ["quads", "glutes", "core"], 5.0], ["pushup", /push.?up|press.?up|شنا/i, ["chest", "triceps", "shoulders", "core"], 6.0], ["lunge", /lunge|split|لانج|پا.*جلو/i, ["quads", "glutes", "hams"], 5.0],
  ["deadlift", /dead.?lift|hinge|rdl|good.?morning|ددلیفت|ددلیفت/i, ["hams", "glutes", "back"], 6.0], ["curl", /curl|bicep|جلو.?بازو|کرل/i, ["biceps"], 3.5], ["press", /press|shoulder|overhead|ohp|پرس|سرشانه/i, ["shoulders", "triceps"], 5.0],
  ["jack", /jump|jack|polyp|burpee|جامپ|پرش|طناب|jumping/i, ["cardio", "calves", "full"], 8.0], ["plank", /plank|hold|پلانک/i, ["core", "shoulders"], 3.8], ["crunch", /crunch|sit.?up|abs|کرانچ|شکم/i, ["core"], 3.8]
];
const kindOf = n => { for (const k of KINDS) if (k[1].test(n)) return k; return KINDS[0] };
const lerp = (a, b, t) => a + (b - a) * t, ez = t => t * t * (3 - 2 * t);
const SKIN = { c: [.86, .62, .5], rough: .55, rim: .5 }, SHIRT = { c: [.1, .13, .17], rough: .8, rim: .25 }, SHORTS = { c: [.9, .74, .3], rough: .75, rim: .2 }, SHOE = { c: [.9, .9, .92], rough: .5 }, HAIR = { c: [.07, .05, .04], rough: .6 };
const LEN = { th: .46, sh: .45, ua: .3, fa: .31, tor: .56, hip: .1 };
/* skeleton solver — all angles in radians, measured from "straight down", forward (+x) positive. */
function solve(o) {
  const J = {}, sd = [1, -1];
  J.hip = [0, 0, 0]; const tl = o.lean, td = [Math.sin(tl), Math.cos(tl)];
  let hipP = [o.hx || 0, o.hy || 0];
  const feetFix = o.feet != null;
  const legs = [0, 1].map(i => { const lg = o.legs[i], a = lg[0], k = lg[1], b = lg[2] || 0; return { a, k, b } });
  function legPts(h, lg, side) { const cb = Math.cos(lg.b), d1 = [Math.sin(lg.a) * cb, -Math.cos(lg.a) * cb, sd[side] * Math.sin(lg.b)], an = lg.a - lg.k, d2 = [Math.sin(an) * cb, -Math.cos(an) * cb, sd[side] * Math.sin(lg.b)], kn = [h[0] + d1[0] * LEN.th, h[1] + d1[1] * LEN.th, h[2] + d1[2] * LEN.th], ak = [kn[0] + d2[0] * LEN.sh, kn[1] + d2[1] * LEN.sh, kn[2] + d2[2] * LEN.sh]; return { kn, ak } }
  let hipsAt = [hipP[0], hipP[1], 0];
  if (feetFix) { /* straight body from the feet: used for push-up / plank */ const inc = o.inc, bd = [Math.cos(inc), Math.sin(inc)], ak = [o.feet, .08], kn = [ak[0] + bd[0] * LEN.sh, ak[1] + bd[1] * LEN.sh], hp = [kn[0] + bd[0] * LEN.th, kn[1] + bd[1] * LEN.th]; hipsAt = [hp[0], hp[1], 0] }
  J.hipP = hipsAt; J.legs = [0, 1].map(i => { const hz = sd[i] * .095, h = [hipsAt[0], hipsAt[1], hz]; if (feetFix) { const inc = o.inc, bd = [Math.cos(inc), Math.sin(inc)], ak = [o.feet, .08, hz], kn = [ak[0] + bd[0] * LEN.sh, ak[1] + bd[1] * LEN.sh, hz]; return { hip: h, kn, ak } } const p = legPts(h, legs[i], i); return { hip: h, kn: p.kn, ak: p.ak } });
  const td3 = feetFix ? [Math.cos(o.inc), Math.sin(o.inc), 0] : [td[0], td[1], 0];
  J.sh = [hipsAt[0] + td3[0] * LEN.tor, hipsAt[1] + td3[1] * LEN.tor, 0]; J.td = td3;
  J.neck = [J.sh[0] + td3[0] * .1, J.sh[1] + td3[1] * .1, 0]; const hd = o.head || 0, hl = feetFix ? [td3[0] * .6 + 0, td3[1] * .6 + .35, 0] : [Math.sin(tl + hd), Math.cos(tl + hd), 0];
  const hn = V.nrm(hl); J.head = [J.neck[0] + hn[0] * .13, J.neck[1] + hn[1] * .13, 0];
  J.arms = [0, 1].map(i => {
    const sp = [J.sh[0], J.sh[1] - .02, sd[i] * .2], ar = o.arms[i], sa = ar[0], ef = ar[1], b = ar[2] || 0, cb = Math.cos(b);
    if (o.hand && o.hand[i]) { /* 2-bone IK to a fixed hand target */ const T = [o.hand[i][0], o.hand[i][1], sp[2]], dv = V.sub(T, sp), dl = Math.min(V.len(dv), LEN.ua + LEN.fa - .005), dn = V.nrm(dv), aa = (LEN.ua * LEN.ua - LEN.fa * LEN.fa + dl * dl) / (2 * dl), hh = Math.sqrt(Math.max(0, LEN.ua * LEN.ua - aa * aa)), pp = [-dn[1], dn[0], 0]; const up = pp[1] < 0 ? [-pp[0], -pp[1], 0] : pp, el = [sp[0] + dn[0] * aa + up[0] * hh * (o.elbowUp == null ? 1 : o.elbowUp), sp[1] + dn[1] * aa + up[1] * hh * (o.elbowUp == null ? 1 : o.elbowUp), sp[2]], wr = [sp[0] + dn[0] * dl, sp[1] + dn[1] * dl, sp[2]]; return { sh: sp, el, wr } }
    const d1 = [Math.sin(sa) * cb, -Math.cos(sa) * cb, sd[i] * Math.sin(b)], fa = sa + ef, d2 = [Math.sin(fa) * cb, -Math.cos(fa) * cb, sd[i] * Math.sin(b)], el = [sp[0] + d1[0] * LEN.ua, sp[1] + d1[1] * LEN.ua, sp[2] + d1[2] * LEN.ua], wr = [el[0] + d2[0] * LEN.fa, el[1] + d2[1] * LEN.fa, el[2] + d2[2] * LEN.fa]; return { sh: sp, el, wr }
  });
  return J
}
/* per-exercise pose: e = 0..1 eccentric→concentric effort, ph = 0..1 cycle phase */
const POSE = {
  squat: (e, ph) => ({ lean: lerp(.05, .75, e), legs: [[lerp(.03, 1.55, e), lerp(.05, 1.9, e), lerp(.06, .12, e)], [lerp(.03, 1.55, e), lerp(.05, 1.9, e), -lerp(.06, .12, e) * 0 + lerp(.06, .12, e)]], arms: [[lerp(.1, 1.45, e), 0], [lerp(.1, 1.45, e), 0]], head: -.1, fixFeet: true }),
  pushup: (e, ph) => { const inc = lerp(.43, .13, e), fx = -1.2; return { feet: fx, inc, lean: 0, legs: [[0, 0], [0, 0]], arms: [[0, 0], [0, 0]], hand: [[fx + 1.18 + .0, .045], [fx + 1.18, .045]], elbowUp: 1 } },
  lunge: (e, ph) => ({ lean: .06, legs: [[lerp(.02, 1.3, e), lerp(.05, 1.65, e)], [lerp(.02, -.62, e), lerp(.05, 1.8, e)]], arms: [[.05, .15], [.05, .15]], head: 0 }),
  deadlift: (e, ph) => { const h = 1 - e; return { lean: lerp(.12, 1.25, h), legs: [[lerp(.05, .55, h), lerp(.05, .75, h)], [lerp(.05, .55, h), lerp(.05, .75, h)]], arms: [[lerp(.0, -.25, h) * 0 + 0, 0], [0, 0]], head: -.5 * h, bar: true } },
  curl: (e, ph) => ({ lean: 0, legs: [[.03, .02], [.03, .02]], arms: [[lerp(.05, .18, e), lerp(.1, 2.55, e)], [lerp(.05, .18, e), lerp(.1, 2.55, e)]], head: 0, db: true }),
  press: (e, ph) => { const sa = lerp(.62, 2.98, e); return { lean: 0, legs: [[.03, .02], [.03, .02]], arms: [[sa, PI - sa + 0.0], [sa, PI - sa + 0.0]], head: 0, db: true } },
  jack: (e, ph) => ({ lean: 0, legs: [[0, 0, lerp(.02, .42, e)], [0, 0, lerp(.02, .42, e)]], arms: [[0, 0, lerp(.05, 2.85, e)], [0, 0, lerp(.05, 2.85, e)]], head: 0, hop: Math.sin(ph * PI * 2 / 2) * 0 + (1 - Math.abs(Math.cos(ph * PI))) * .07 }),
  plank: (e, ph) => ({ feet: -1.25, inc: .17 + Math.sin(ph * PI * 2) * .003, lean: 0, legs: [[0, 0], [0, 0]], arms: [[0, PI / 2], [0, PI / 2]], head: 0, plank: true }),
  crunch: (e, ph) => ({ lean: lerp(-1.45, -.55, e), legs: [[2.25, 1.95], [2.25, 1.95]], arms: [[lerp(1.9, 1.75, e), .2], [lerp(1.9, 1.75, e), .2]], head: lerp(.0, .35, e), lie: true })
};
const MUS = { quads: ["leg"], glutes: ["pelvis", "leg"], hams: ["leg", "pelvis"], chest: ["chest"], triceps: ["arm"], biceps: ["arm"], shoulders: ["sh"], core: ["belly"], back: ["chest", "belly"], calves: ["shin"], cardio: ["chest", "leg", "arm"], full: ["chest", "leg", "arm", "belly"] };

function mount(el, cfg, u) {
  const T = u.L(L), c = cfg.map, wkg = clamp(u.num(c.weight, 70), 35, 200);
  const ex = (cfg.all.exercise || cfg.all.ex || cfg.all.move || []).map(line => { const p = u.split(line), k = kindOf(p[0] || ""), hold = /plank|hold|پلانک/i.test(p[0]) || k[0] === "plank"; let sets = clamp(Math.round(u.num(p[1], 3)), 1, 10), reps = clamp(Math.round(u.num(p[2], hold ? 30 : 10)), 1, 120), rest = clamp(Math.round(u.num(p[3], u.num(c.rest, 45))), 5, 300), mus = (p[4] || "").toLowerCase().split(/[,،/]+/).map(x => x.trim()).filter(x => x); if (!mus.length) mus = k[2]; return { n: p[0] || "Squat", k: k[0], met: k[3], sets, reps, rest, mus, hold: hold && !/rep|تکرار/i.test(p[2] || "") } }).slice(0, 12);
  if (!ex.length) { el.innerHTML = u.head(T.badge, c.title || "") + `<div class="phx-note">${T.empty}</div>`; return }
  u.css("fx-css", `.fx-v{position:relative;border-radius:18px;overflow:hidden;border:1px solid var(--ln);background:#0b0907}.fx-hud{position:absolute;left:12px;right:12px;top:10px;display:flex;justify-content:space-between;align-items:flex-start;pointer-events:none;gap:8px}.fx-hud b{display:block;font:700 15px 'Inter Tight','Vazirmatn';color:#F5EEDD;text-shadow:0 2px 10px #000}.fx-hud small{font:600 10px 'IBM Plex Mono',monospace;letter-spacing:.12em;color:#E8C468;text-transform:uppercase}.fx-big{font:800 44px/1 'Inter Tight';color:#F5EEDD;text-shadow:0 4px 18px #000;font-variant-numeric:tabular-nums;text-align:right}.fx-big span{font-size:18px;opacity:.6}.fx-mus{position:absolute;left:12px;bottom:10px;display:flex;gap:6px;flex-wrap:wrap;pointer-events:none}.fx-mus i{font:600 10.5px 'Inter Tight','Vazirmatn';font-style:normal;padding:4px 9px;border-radius:99px;background:rgba(240,96,90,.2);border:1px solid rgba(240,96,90,.5);color:#ffd9d4;backdrop-filter:blur(6px)}.fx-rest{position:absolute;inset:0;display:none;place-items:center;background:rgba(8,6,4,.62);backdrop-filter:blur(8px);color:#F5EEDD;text-align:center}.fx-rest.on{display:grid}.fx-rest b{display:block;font:800 64px 'Inter Tight';font-variant-numeric:tabular-nums}.fx-rest span{font:600 12px 'IBM Plex Mono',monospace;letter-spacing:.16em;color:#E8C468}.fx-ls{display:grid;gap:7px;margin:12px 0}.fx-it{display:flex;align-items:center;gap:11px;padding:10px 12px;border-radius:15px;background:var(--bg1);border:1px solid var(--ln);cursor:pointer;transition:all .25s}.fx-it.on{border-color:color-mix(in srgb,var(--g) 55%,transparent);background:color-mix(in srgb,var(--g) 10%,transparent)}.fx-it.dn{opacity:.55}.fx-n{flex:none;width:30px;height:30px;border-radius:10px;display:grid;place-items:center;font:700 13px 'IBM Plex Mono',monospace;background:var(--bg2);color:var(--g)}.fx-it b{display:block;font:600 14px 'Inter Tight','Vazirmatn'}.fx-it small{font:500 11.5px 'Inter Tight','Vazirmatn';color:var(--mu)}.fx-bar{height:4px;border-radius:9px;background:var(--bg2);overflow:hidden;margin:2px 0 8px}.fx-bar i{display:block;height:100%;width:0;background:var(--g);transition:width .4s}`);
  const tot = ex.reduce((a, e) => a + e.sets, 0), secOf = e => e.hold ? e.reps : e.reps * 3.2, tsec = ex.reduce((a, e) => a + e.sets * (secOf(e) + e.rest), 0), kc = ex.reduce((a, e) => a + e.met * 3.5 * wkg / 200 * e.sets * secOf(e) / 60, 0);
  el.innerHTML = u.head(T.badge, c.title || ex[0].n, [c.level, `${tot} ${T.sets} · ${Math.round(tsec / 60)} ${T.min} · ≈${Math.round(kc)} kcal`].filter(Boolean).join(" · ")) + `<div style="padding:6px 14px 14px"><div class="fx-v" data-v><div class="fx-hud"><div><small data-set></small><b data-nm></b></div><div class="fx-big" data-big></div></div><div class="fx-mus" data-mus></div><div class="fx-rest" data-rs><div><span>${T.rest}</span><b data-rc>0</b><button class="phx-btn s" data-skip style="pointer-events:auto;margin-top:8px">${T.skip}</button></div></div></div>
  <div class="phx-row" style="margin:12px 0 4px"><button class="phx-btn" data-go style="min-width:104px">${T.start}</button><button class="phx-btn s" data-nx>${T.next}</button><span style="flex:1"></span>${[["slow", 1.6], ["normal", 1], ["fast", .7]].map(t => `<button class="phx-chip${t[0] === "normal" ? " on" : ""}" data-tp="${t[1]}">${T[t[0]]}</button>`).join("")}</div><div class="fx-bar"><i data-pb></i></div><div class="fx-ls" data-ls></div></div><div class="phx-note">${T.note}</div>`;
  const vw = el.querySelector("[data-v]"), R = G.create(vw, { height: w => Math.round(clamp(w * .95, 300, 460)), bg: [.05, .042, .036], fog: .018, shadowR: 3.4 });
  if (!R) { vw.innerHTML = `<div class="phx-note">${T.nogl}</div>`; return }
  R.cam.t = [0, .85, 0]; R.cam.d = 4.1; R.cam.yaw = .55; R.cam.pitch = .12; R.orbit({ minD: 2.4, maxD: 7, minP: -.05, maxP: 1.1 });
  let cur = 0, sets = ex.map(() => 0), running = false, tempo = 1, ph = 0, reps = 0, resting = 0, restLeft = 0, done = false, hold = 0;
  const ls = el.querySelector("[data-ls]"), gi = s => el.querySelector(s);
  function list() { ls.innerHTML = ex.map((e, i) => `<div class="fx-it${i === cur ? " on" : ""}${sets[i] >= e.sets ? " dn" : ""}" data-i="${i}"><span class="fx-n">${sets[i] >= e.sets ? "✓" : i + 1}</span><div style="flex:1;min-width:0"><b dir="auto">${esc(e.n)}</b><small>${e.sets} × ${e.hold ? e.reps + T.sec : e.reps + " " + T.reps} · ${e.mus.map(m => esc(T.m[m] || m)).join(" · ")}</small></div><small>${sets[i]}/${e.sets}</small></div>`).join(""); gi("[data-pb]").style.width = sets.reduce((a, b) => a + b, 0) / tot * 100 + "%"; hud() }
  function hud() { const e = ex[cur]; gi("[data-nm]").textContent = e.n; gi("[data-set]").textContent = `${T.set} ${Math.min(sets[cur] + 1, e.sets)}/${e.sets}`; gi("[data-mus]").innerHTML = e.mus.map(m => `<i>${esc(T.m[m] || m)}</i>`).join(""); big() }
  function big() { const e = ex[cur]; gi("[data-big]").innerHTML = done ? `<span>✓</span>` : e.hold ? `${Math.floor(hold)}<span>/${e.reps}${T.sec}</span>` : `${reps}<span>/${e.reps}</span>` }
  function pick(i) { cur = clamp(i, 0, ex.length - 1); reps = 0; hold = 0; ph = 0; resting = 0; gi("[data-rs]").classList.remove("on"); list() }
  function nextEx() { let n = cur + 1; while (n < ex.length && sets[n] >= ex[n].sets) n++; if (n >= ex.length) { n = ex.findIndex((e, i) => sets[i] < e.sets); if (n < 0) { finish(); return } } pick(n) }
  function finish() { running = false; done = true; gi("[data-go]").textContent = T.start; gi("[data-nm]").textContent = T.done; big() }
  function endSet() { const e = ex[cur]; sets[cur]++; reps = 0; hold = 0; ph = 0; if (sets.every((s, i) => s >= ex[i].sets)) { list(); finish(); return } resting = 1; restLeft = e.rest; gi("[data-rs]").classList.add("on"); list() }
  el.addEventListener("click", e => {
    const b = e.target.closest("button"), it = e.target.closest("[data-i]");
    if (b && b.dataset.go != null) { if (done) { sets = ex.map(() => 0); done = false; pick(0) } running = !running; b.textContent = running ? T.pause : T.start } else if (b && b.dataset.nx != null) { sets[cur] = Math.max(sets[cur], 0); nextEx() } else if (b && b.dataset.skip != null) { resting = 0; gi("[data-rs]").classList.remove("on"); if (sets[cur] >= ex[cur].sets) nextEx(); else { hud() } } else if (b && b.dataset.tp) { tempo = +b.dataset.tp; el.querySelectorAll("[data-tp]").forEach(x => x.classList.toggle("on", x === b)) } else if (it) pick(+it.dataset.i)
  });
  /* rendering */
  const skin = Object.assign({}, SKIN);
  function taper(r, k) { r._tp = r._tp || {}; return r._tp[k] || (r._tp[k] = r.geo.lathe([[0, -.5], [1, -.5], [1, -.5], [{ th: .74, sh: .6, ua: .78, fa: .66 }[k], .5], [0, .5]], 32)) }
  function seg(r, a, b, rad, k, m, glow) { const g = glow ? Object.assign({}, m, { em: [glow * .5, glow * .07, glow * .05] }) : m; r.draw(taper(r, k), M.between(a, b, rad), g); r.sphere(a, rad, g) }
  function ell(r, p, s, m, rot, glow) { const g = glow ? Object.assign({}, m, { em: [glow * .5, glow * .07, glow * .05] }) : m; r.draw(r.geo.sphere, M.trs(p, rot, s), g) }
  function draw(e, ph, breath) {
    const pose = (POSE[e.k] || POSE.squat)(ph < .5 ? ez(ph * 2) : ez(2 - ph * 2), ph), A = e.k === "plank" || e.k === "pushup";
    const o = Object.assign({ hx: 0, hy: 0 }, pose); let J = solve(o);
    /* ground the body */
    let low = 1e9; J.legs.forEach(l => { low = Math.min(low, l.ak[1] - .075, l.kn[1] - .06) }); if (A) J.arms.forEach(a => { low = Math.min(low, a.wr[1] - .04) }); const lift = (pose.hop || 0), dy = -low + lift; const add = (p) => [p[0], p[1] + dy, p[2]];
    const Jn = { hip: add(J.hipP), sh: add(J.sh), neck: add(J.neck), head: add(J.head), legs: J.legs.map(l => ({ hip: add(l.hip), kn: add(l.kn), ak: add(l.ak) })), arms: J.arms.map(a => ({ sh: add(a.sh), el: add(a.el), wr: add(a.wr) })), td: J.td };
    const cx = pose.lie ? -.1 : 0, shift = A ? [.6, 0, 0] : [-Jn.hip[0] * .0, 0, 0];
    const mus = {}; e.mus.forEach(m => (MUS[m] || []).forEach(k => mus[k] = 1)); const eff = (ph < .5 ? ph * 2 : 2 - ph * 2), gl = k => mus[k] ? .25 + .75 * eff : 0;
    R.begin(); R.light.dir = V.nrm([.55, .85, .5]);
    const sk = Object.assign({}, SKIN), mat = { c: [.2, .3, .55], rough: .5 };
    /* floor / mat */
    R.ground(5, [.13, .12, .11]); R.draw(R.geo.box, M.trs([A ? -.2 : 0, .012, 0], null, [A ? 3.3 : 2.4, .025, 1.2]), { c: [.12, .22, .34], rough: .85 });
    const sh = [0, 0, 0], X = p => p; const tc = Jn.td;
    /* legs */
    Jn.legs.forEach((l, i) => {
      const gs = gl("leg"), gk = gl("shin"); const dirT = V.nrm(V.sub(l.kn, l.hip)); const sp = V.add(l.hip, V.mul(dirT, LEN.th * .52));
      seg(R, l.hip, l.kn, .075, "th", skin, gs); seg(R, l.hip, sp, .088, "th", SHORTS, 0); seg(R, l.kn, l.ak, .056, "sh", skin, gk);
      R.sphere(l.kn, .058, skin); const fd = A ? [.02, -.0, 0] : [1, 0, 0]; const toe = [l.ak[0] + .17 * (A ? 0 : 1), l.ak[1] - .03 + (A ? -.0 : 0), l.ak[2]];
      if (A) { ell(R, [l.ak[0] - .02, l.ak[1] - .035, l.ak[2]], [.065, .05, .05], SHOE, null, 0); ell(R, [l.ak[0] + .02, l.ak[1] - .045, l.ak[2]], [.05, .035, .06], SHOE) } else { ell(R, [l.ak[0] + .07, l.ak[1] - .045, l.ak[2]], [.14, .05, .062], SHOE); ell(R, [l.ak[0] + .01, l.ak[1] - .01, l.ak[2]], [.06, .06, .055], skin) }
    });
    /* torso */
    const hip = Jn.hip, shd = Jn.sh, td = tc, tl = V.sub(shd, hip), tn = V.nrm(tl), ang = Math.atan2(tn[0], tn[1]);
    const rotz = (sx, sy, sz) => M.mul(M.RZ(-ang), M.S(sx, sy, sz)); const place = (t, s, m, gw) => { const p = V.add(hip, V.mul(tl, t)); R.draw(R.geo.sphere, M.mul(M.T(p[0], p[1], p[2]), rotz(s[0], s[1], s[2])), gw ? Object.assign({}, m, { em: [gw * .5, gw * .07, gw * .05] }) : m) };
    place(0, [.16, .115, .17], SHORTS, gl("pelvis")); place(.2, [.15, .14, .14], SHIRT, gl("belly")); place(.5, [.17, .17, .165], SHIRT, gl("chest")); place(.82, [.17, .13, .2], SHIRT, gl("sh"));
    const nk = Jn.neck; R.limb(V.add(shd, V.mul(tn, .02)), nk, .05, skin, false); const hd = Jn.head; ell(R, hd, [.095, .115, .1], skin); ell(R, V.add(hd, [-.006, .03, 0]), [.1, .1, .103], HAIR); ell(R, V.add(hd, [.07, -.012, 0]), [.03, .03, .03], skin);
    /* arms */
    Jn.arms.forEach((a, i) => {
      const gs = gl("arm"), sp = V.add(a.sh, [0, 0, 0]); seg(R, a.sh, a.el, .047, "ua", skin, gs); seg(R, a.sh, V.add(a.sh, V.mul(V.sub(a.el, a.sh), .42)), .054, "ua", SHIRT, 0); seg(R, a.el, a.wr, .036, "fa", skin, 0); R.sphere(a.wr, .04, skin); R.sphere(a.sh, .06, SHIRT);
      if (pose.db) { const dd = V.nrm(V.sub(a.wr, a.el)), dd2 = [0, 0, 1]; R.limb(V.add(a.wr, [0, 0, -.07]), V.add(a.wr, [0, 0, .07]), .016, { c: [.7, .7, .75], metal: 1, rough: .3 }, false);[-.09, .09].forEach(z => R.draw(R.geo.cyl, M.mul(M.T(a.wr[0], a.wr[1], a.wr[2] + z), M.mul(M.RX(PI / 2), M.S(.055, .035, .055))), { c: [.12, .12, .14], metal: .6, rough: .4 })) }
    });
    if (pose.bar) { const w = [(Jn.arms[0].wr[0] + Jn.arms[1].wr[0]) / 2, (Jn.arms[0].wr[1] + Jn.arms[1].wr[1]) / 2, 0]; R.limb([w[0], w[1], -.7], [w[0], w[1], .7], .014, { c: [.8, .8, .85], metal: 1, rough: .25 }, false);[-.5, .5].forEach(z => [0, .04].forEach((dz, q) => R.draw(R.geo.cyl, M.mul(M.T(w[0], w[1], z + Math.sign(z) * dz), M.mul(M.RX(PI / 2), M.S(.22 - q * .05, .035, .22 - q * .05))), { c: [.1, .1, .12], rough: .4, metal: .4 }))) }
    /* camera follows the athlete */
    const mid = V.lerp(hip, hd, .5); R.cam.t = [lerp(R.cam.t[0], mid[0], .08), lerp(R.cam.t[1], pose.lie || A ? .35 : .85, .08), 0];
    if (R.idle() && !pose.lie) R.cam.yaw += .0012;
    R.end();
  }
  pick(0); list();
  let lastT = 0, lastRepPh = 0;
  u.loop(el, (dt, t) => {
    const e = ex[cur];
    if (running && !resting && !done) {
      const period = e.hold ? 4 : 3.2 * tempo; ph = (ph + dt / period) % 1;
      if (e.hold) { hold += dt; if (Math.floor(hold) !== Math.floor(hold - dt)) big(); if (hold >= e.reps) endSet() } else { if (ph < lastRepPh) { reps++; big(); if (reps >= e.reps) endSet() } lastRepPh = ph }
    } else if (!running && !resting) ph = (ph + dt / (3.2 * tempo)) % 1;
    if (resting && running) { restLeft -= dt; gi("[data-rc]").textContent = Math.ceil(restLeft); if (restLeft <= 0) { resting = 0; gi("[data-rs]").classList.remove("on"); if (sets[cur] >= e.sets) nextEx(); else hud() } }
    draw(e, resting ? 0 : ph, 0)
  });
}
const PROMPT = `FITNESS COACH (the user asks for a workout, routine, training plan or how to perform an exercise). Emit one \`\`\`fitness block per workout (one day = one block; for a weekly plan emit up to 3 blocks, one per day). The card shows a 3D athlete performing each move, runs reps/sets/rest timers, highlights the muscles, and estimates time and calories.
 title: Push day        level: beginner|intermediate|advanced      weight: 70   (kg, optional)    lang: fa|en
 exercise: Name | sets | reps | rest seconds | muscles      (muscles from: quads, glutes, hams, chest, triceps, biceps, shoulders, core, back, calves, cardio)
Use movements the 3D athlete can show: squat, push-up, lunge, deadlift (hinge), bicep curl, overhead/shoulder press, jumping jacks, plank (reps = seconds to hold), crunch. 4-7 exercises, sensible volume for the level. After the block add 2-3 sentences of coaching cues and a warning to stop if something hurts. You are not a doctor; for injuries or medical conditions suggest a professional.`;
PHX.register({ id: "fitness", alias: ["fitness", "workout", "exercise", "training", "gym", "coach"], title: { en: "Workout" }, building: { en: "Building the plan…", fa: "در حال ساخت برنامه…" }, act: { en: "Planning workout", fa: "ساخت برنامهٔ تمرین" },
  want: /(workout|exercise|training plan|gym|routine|push.?up|squat|plank|lunge|deadlift|cardio|muscle|fitness|تمرین|ورزش|باشگاه|شنا\b|اسکات|پلانک|عضله|بدنسازی|برنامه.*(تمرین|ورزش)|حرکت.*(ورزش|بدنسازی))/i, prompt: PROMPT, mount });
window.PHR_FITNESS = { solve, POSE };
})();
