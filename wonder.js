/* Phraortes · Wonder lab (wonder.js)
   ROOM   say what you want, get a 3D model, stand it in your real room (iPhone AR Quick Look, USDZ built here)
   GAME   photograph a paper drawing (or draw here) and play it as a level
   TABLE  photograph a receipt or a list and get a live table with totals and a chart
   LINK   each of the three travels inside one link (#wd=…); no server */
(function () {
  "use strict";
  var W = window, D = document, TAU = Math.PI * 2;
  if (W.PHR_WONDER) return;
  var L = {
    en: {
      title: "Wonder lab", room: "3D in your room", roomS: "Say it, then place it on your floor", game: "Drawing to game", gameS: "Your paper becomes a level", table: "Photo to table", tableS: "Receipt or list, totals included", back: "Back", share: "Share link", copied: "Link copied", tooLong: "The link is very long; some messengers may cut it.",
      what: "What should I build?", build: "Build", building: "Designing…", offline: "The AI did not answer, so here is a built-in model.", preset: "The AI did not answer and there is no built-in model for that word. Try one of the chips.", ar: "See it in my room", arNo: "Room view needs iPhone or iPad Safari.", size: "Size",
      photo: "Photo of a drawing", draw: "Draw here", demo: "Try a sample", play: "Play", clear: "Clear", legend: "Black = ground · Red = danger · Yellow = coin · Green = exit · Blue = you", win: "You made it!", again: "Play again", coins: "Coins", thin: "I could not see any ground. Use thicker, darker lines.",
      pick: "Take or choose a photo", reading: "Reading the photo…", readFail: "I could not read it. Try a sharper photo, or fill the table by hand.", manual: "Empty table", check: "Read by AI: check the numbers against the paper.", addRow: "Add row", total: "Total", csv: "Save CSV", item: "Item", amount: "Amount", warnShare: "Anyone with the link can see this table.", bad: "This link is damaged."
    },
    fa: {
      title: "آزمایشگاه شگفتی", room: "سه‌بعدی در اتاق تو", roomS: "بگو، بعد روی زمین اتاقت بگذار", game: "نقاشی به بازی", gameS: "کاغذ تو یک مرحله می‌شود", table: "عکس به جدول", tableS: "فاکتور یا لیست، همراه جمع", back: "برگشت", share: "لینک اشتراک", copied: "لینک کپی شد", tooLong: "لینک خیلی بلند است؛ بعضی پیام‌رسان‌ها آن را می‌برند.",
      what: "چه چیزی بسازم؟", build: "بساز", building: "در حال طراحی…", offline: "هوش مصنوعی جواب نداد؛ این مدل آماده است.", preset: "هوش مصنوعی جواب نداد و برای این کلمه مدل آماده ندارم. یکی از دکمه‌ها را امتحان کن.", ar: "در اتاقم ببینم", arNo: "نمای اتاق فقط در Safari آیفون یا آیپد کار می‌کند.", size: "اندازه",
      photo: "عکس از نقاشی", draw: "همین‌جا بکشم", demo: "نمونه", play: "بازی کن", clear: "پاک کن", legend: "سیاه = زمین · قرمز = خطر · زرد = سکه · سبز = خروج · آبی = تو", win: "رسیدی!", again: "دوباره", coins: "سکه", thin: "زمینی پیدا نکردم. خط‌ها را پررنگ‌تر و کلفت‌تر بکش.",
      pick: "عکس بگیر یا انتخاب کن", reading: "در حال خواندن عکس…", readFail: "نتوانستم بخوانم. عکس واضح‌تر بگیر یا دستی پر کن.", manual: "جدول خالی", check: "هوش مصنوعی خوانده است: عددها را با کاغذ تطبیق بده.", addRow: "ردیف جدید", total: "جمع", csv: "ذخیره CSV", item: "مورد", amount: "مبلغ", warnShare: "هر کس لینک را داشته باشد این جدول را می‌بیند.", bad: "این لینک خراب است."
    }
  };
  function T() { var U = W.PHX && W.PHX.u; return U && U.L ? U.L(L) : L.en }
  function $(s) { return ov.querySelector(s) }
  function el(tag, cls, text) { var e = D.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e }
  function toast(m) { try { W.showToast(m, "success") } catch (e) { var b = el("div", "wd-toast", m); (ov || D.body).appendChild(b); setTimeout(function () { b.remove() }, 2600) } }
  function hex(c, d) { return /^#[0-9a-f]{6}$/i.test(String(c)) ? c : d }
  function rgb(c) { return [1, 3, 5].map(function (i) { return parseInt(c.substr(i, 2), 16) / 255 }) }
  function num(v, a, b, d) { v = +v; return isFinite(v) ? Math.max(a, Math.min(b, v)) : d }

  /* ───────── AI ───────── */
  async function ai(messages) {
    if (typeof OR_GATEWAY_URL === "undefined") return null;
    var models = ["google/gemma-4-31b-it:free", "google/gemma-4-26b-a4b-it:free", "nvidia/nemotron-3.5-super-vl:free", "openrouter/free"];
    for (var i = 0; i < models.length; i++) {
      try {
        var ctl = new AbortController(), to = setTimeout(function () { ctl.abort() }, 40000);
        var head = { "Content-Type": "application/json" }; try { Object.assign(head, licenseAuthHeader()) } catch (e) { }
        var r = await fetch(OR_GATEWAY_URL, { method: "POST", headers: head, signal: ctl.signal, body: JSON.stringify({ model: models[i], messages: messages }) });
        var d = await r.json(); clearTimeout(to);
        var out = d.choices[0].message.content, a = out.indexOf("{"), b = out.lastIndexOf("}");
        return JSON.parse(out.slice(a, b + 1));
      } catch (e) { }
    }
    return null;
  }

  /* ───────── links ───────── */
  function b64(u8) { var s = ""; for (var i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "") }
  function unb64(s) { s = atob(s.replace(/-/g, "+").replace(/_/g, "/")); var u = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u }
  async function pipe(u8, tr) { return new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(tr)).arrayBuffer()) }
  async function pack(o) { var u = new TextEncoder().encode(JSON.stringify(o)); if (W.CompressionStream) return "z" + b64(await pipe(u, new CompressionStream("deflate-raw"))); return "j" + b64(u) }
  async function unpack(s) { var u = unb64(s.slice(1)); if (s[0] === "z") u = await pipe(u, new DecompressionStream("deflate-raw")); if (u.length > 400000) throw 0; return JSON.parse(new TextDecoder().decode(u)) }
  async function share(o) {
    var url = location.origin + location.pathname + "#wd=" + await pack(o);
    if (url.length > 8000) toast(T().tooLong);
    if (navigator.share) { try { await navigator.share({ url: url }); return } catch (e) { if (e && e.name === "AbortError") return } }
    try { await navigator.clipboard.writeText(url); toast(T().copied) } catch (e) { prompt(T().share, url) }
  }

  /* ───────── shell ───────── */
  var CSS = "#wd{position:fixed;inset:0;z-index:100005;background:radial-gradient(120% 80% at 50% 0,#1b1640,#07060f 70%);color:#f4f1ea;font-family:'Inter Tight','Vazirmatn',system-ui,sans-serif;display:flex;flex-direction:column;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)}" +
    "#wd *{box-sizing:border-box}#wd .hd{display:flex;align-items:center;gap:10px;padding:12px 16px}#wd .hd b{flex:1;font-size:18px}#wd .bd{flex:1;overflow:auto;padding:4px 16px 20px;-webkit-overflow-scrolling:touch}" +
    "#wd button,#wd .btn{font:600 14px inherit;font-family:inherit;color:#f4f1ea;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);border-radius:14px;padding:11px 15px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px;text-decoration:none}" +
    "#wd .pri{background:linear-gradient(135deg,#ffd76a,#ff9d5c);color:#1a1230;border:0}#wd .row{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0}#wd input.in{flex:1;min-width:0;font:16px inherit;color:#fff;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.14);border-radius:14px;padding:11px 14px}" +
    "#wd .card{display:block;width:100%;text-align:start;margin:0 0 12px;padding:22px 18px;border-radius:22px;border:1px solid rgba(255,255,255,.12);background:linear-gradient(135deg,var(--a),rgba(255,255,255,.03))}#wd .card b{display:block;font-size:19px;margin-bottom:4px}#wd .card span{opacity:.7;font-weight:400}" +
    "#wd canvas{display:block;width:100%;border-radius:18px;touch-action:none}#wd .note{opacity:.65;font-size:13px;line-height:1.6;margin:8px 0}" +
    "#wd .sw{width:40px;height:40px;border-radius:50%;padding:0;border:3px solid transparent}#wd .sw.on{border-color:#fff}" +
    "#wd .pad{display:flex;justify-content:space-between;direction:ltr;margin-top:10px;user-select:none;-webkit-user-select:none}#wd .pad button{width:76px;height:64px;font-size:24px;touch-action:none}" +
    "#wd table{width:100%;border-collapse:collapse}#wd td,#wd th{border-bottom:1px solid rgba(255,255,255,.09);padding:2px;text-align:start}#wd td input,#wd th input{width:100%;min-width:64px;background:transparent;border:0;color:inherit;font:15px inherit;font-family:inherit;padding:9px 6px}#wd th input{font-weight:700;color:#ffd76a}" +
    ".wd-toast{position:absolute;left:50%;bottom:30px;transform:translateX(-50%);background:#f4f1ea;color:#111;padding:10px 16px;border-radius:12px;z-index:2}";
  var ov = null, raf = 0, alive = 0, keys = null;
  function stop() { cancelAnimationFrame(raf); alive++; if (keys) { W.removeEventListener("keydown", keys); W.removeEventListener("keyup", keys); keys = null } }
  function shell(title, back) {
    stop();
    if (!D.getElementById("wd-css")) { var s = el("style"); s.id = "wd-css"; s.textContent = CSS; D.head.appendChild(s) }
    if (!ov) { ov = el("div"); ov.id = "wd"; D.body.appendChild(ov) }
    var t = T(); ov.dir = t === L.fa ? "rtl" : "ltr"; ov.innerHTML = '<div class="hd"><button data-b></button><b></b><button data-x>✕</button></div><div class="bd"></div>';
    $(".hd b").textContent = title; $("[data-b]").textContent = t.back; $("[data-b]").style.visibility = back ? "visible" : "hidden"; $("[data-b]").onclick = home; $("[data-x]").onclick = close;
    return $(".bd");
  }
  function close() { stop(); if (ov) ov.remove(); ov = null }
  function btn(parent, text, fn, cls) { var b = el("button", cls, text); b.type = "button"; b.onclick = fn; parent.appendChild(b); return b }
  function row(parent) { var r = el("div", "row"); parent.appendChild(r); return r }
  function home() {
    var t = T(), bd = shell(t.title);
    [[t.room, t.roomS, "rgba(110,120,255,.35)", function () { room() }], [t.game, t.gameS, "rgba(255,110,90,.3)", function () { game() }], [t.table, t.tableS, "rgba(60,210,160,.28)", function () { table() }]].forEach(function (c) {
      var b = btn(bd, "", c[3], "card"); b.style.setProperty("--a", c[2]); b.appendChild(el("b", null, c[0])); b.appendChild(el("span", null, c[1]));
    });
  }

  /* ═════════ 1 · 3D in your room ═════════ */
  var P = function (s, p, d, c, r, m) { return { s: s, p: p, d: d, c: c, r: r || [0, 0, 0], m: m || 0 } };
  var PRESETS = {
    table: [P("box", [0, .73, 0], [1.2, .05, .7], "#a9713f")].concat([[-1, -1], [1, -1], [-1, 1], [1, 1]].map(function (k) { return P("cyl", [k[0] * .53, .355, k[1] * .28], [.07, .71, .07], "#3a2a1c") })),
    chair: [P("box", [0, .45, 0], [.46, .06, .46], "#d98f4e"), P("box", [0, .76, -.2], [.46, .42, .05], "#d98f4e", [-8, 0, 0])].concat([[-1, -1], [1, -1], [-1, 1], [1, 1]].map(function (k) { return P("cyl", [k[0] * .19, .21, k[1] * .19], [.045, .42, .045], "#2b2b33", null, 1) })),
    lamp: [P("cyl", [0, .025, 0], [.34, .05, .34], "#c9a14a", null, 1), P("cyl", [0, .75, 0], [.035, 1.4, .035], "#c9a14a", null, 1), P("cone", [0, 1.55, 0], [.44, .32, .44], "#f4e3c1"), P("ball", [0, 1.42, 0], [.12, .12, .12], "#ffe9a0")],
    sofa: [P("box", [0, .24, 0], [1.8, .26, .8], "#3f6f8f"), P("box", [0, .62, -.32], [1.8, .56, .2], "#3f6f8f"), P("box", [-.98, .42, 0], [.2, .52, .8], "#35607d"), P("box", [.98, .42, 0], [.2, .52, .8], "#35607d"), P("box", [-.45, .42, .06], [.86, .14, .62], "#4d86a8"), P("box", [.45, .42, .06], [.86, .14, .62], "#4d86a8")],
    robot: [P("box", [0, .55, 0], [.46, .46, .32], "#2f8a86", null, 1), P("ball", [0, 1.02, 0], [.46, .42, .42], "#a5733f", null, 1), P("ball", [-.09, 1.04, .19], [.11, .12, .07], "#ffc247"), P("ball", [.09, 1.04, .19], [.11, .12, .07], "#ffc247"), P("cyl", [0, 1.29, 0], [.02, .14, .02], "#a5733f", null, 1), P("ball", [0, 1.38, 0], [.06, .06, .06], "#ffd76a"), P("ball", [0, .58, .17], [.14, .14, .05], "#ffd76a"), P("cyl", [-.3, .55, 0], [.08, .4, .08], "#55555f", [0, 0, -14], 1), P("cyl", [.3, .55, 0], [.08, .4, .08], "#55555f", [0, 0, 14], 1), P("cyl", [-.12, .2, 0], [.09, .3, .09], "#55555f", null, 1), P("cyl", [.12, .2, 0], [.09, .3, .09], "#55555f", null, 1), P("box", [-.12, .05, .04], [.17, .1, .25], "#7a3f22"), P("box", [.12, .05, .04], [.17, .1, .25], "#7a3f22")],
    tree: [P("cyl", [0, .45, 0], [.18, .9, .18], "#6b4527"), P("cone", [0, 1.05, 0], [1, .7, 1], "#2f7d4a"), P("cone", [0, 1.4, 0], [.8, .65, .8], "#37915a"), P("cone", [0, 1.72, 0], [.55, .55, .55], "#45a86a")]
  };
  var FA_NAMES = { "میز": "table", "صندلی": "chair", "چراغ": "lamp", "لامپ": "lamp", "مبل": "sofa", "ربات": "robot", "درخت": "tree" };
  function presetFor(q) { q = String(q).toLowerCase(); for (var k in PRESETS) if (q.indexOf(k) >= 0) return PRESETS[k]; for (var f in FA_NAMES) if (q.indexOf(f) >= 0) return PRESETS[FA_NAMES[f]]; return null }
  function cleanParts(a) {
    if (!Array.isArray(a)) return null;
    var out = a.slice(0, 80).map(function (q) {
      if (!q || !q.p || !q.d) return null;
      return P(/^(box|cyl|ball|cone)$/.test(q.s) ? q.s : "box", [0, 1, 2].map(function (i) { return num(q.p[i], -6, 6, 0) }), [0, 1, 2].map(function (i) { return num(q.d[i], .005, 6, .1) }), hex(q.c, "#9aa0b5"), [0, 1, 2].map(function (i) { return num(q.r && q.r[i], -360, 360, 0) }), q.m ? 1 : 0);
    }).filter(Boolean);
    return out.length ? out : null;
  }
  /* geometry: a unit shape, scaled, turned and moved */
  function mesh(q) {
    var pos = [], nor = [], idx = [], hx = q.d[0] / 2, hy = q.d[1] / 2, hz = q.d[2] / 2;
    function grid(nu, nv, f) { var base = pos.length / 3; for (var j = 0; j <= nv; j++) for (var i = 0; i <= nu; i++) { var v = f(i / nu, j / nv); pos.push.apply(pos, v[0]); nor.push.apply(nor, v[1]) } for (j = 0; j < nv; j++) for (i = 0; i < nu; i++) { var a = base + j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; idx.push(a, b, d, a, d, c) } }
    function unit(x, y, z) { var l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l] }
    if (q.s === "ball") grid(32, 20, function (u, v) { var a = u * TAU, b = (v - .5) * Math.PI, n = [Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)]; return [[n[0] * hx, n[1] * hy, n[2] * hz], unit(n[0] / hx, n[1] / hy, n[2] / hz)] });
    else if (q.s === "cyl" || q.s === "cone") {
      var top = q.s === "cone" ? .06 : 1;
      grid(36, 1, function (u, v) { var a = u * TAU, k = v ? top : 1; return [[Math.sin(a) * hx * k, v ? hy : -hy, Math.cos(a) * hz * k], unit(Math.sin(a) / hx, (1 - top) / (2 * hy), Math.cos(a) / hz)] });
      grid(36, 1, function (u, v) { var a = u * TAU, k = 1 - v; return [[Math.sin(a) * hx * top * k, hy, Math.cos(a) * hz * top * k], [0, 1, 0]] });
      grid(36, 1, function (u, v) { var a = u * TAU; return [[Math.sin(a) * hx * v, -hy, Math.cos(a) * hz * v], [0, -1, 0]] });
    } else { // box with rounded edges
      var rad = Math.min(hx, hy, hz) * .22, h = [hx, hy, hz];
      [[0, 1, 2, 1], [0, 1, 2, -1], [1, 2, 0, 1], [1, 2, 0, -1], [2, 0, 1, 1], [2, 0, 1, -1]].forEach(function (f) {
        var ax = f[0], au = f[1], av = f[2], s = f[3];
        function axis(t, hh) { var e = hh - rad; return t < 1 / 2 ? -hh + rad * t * 2 : t > 1 / 2 ? e + rad * (t - .5) * 2 : 0 }
        var seq = [0, .15, .32, .5, .5001, .68, .85, 1];
        grid(seq.length - 1, seq.length - 1, function (u, v) {
          var iu = Math.round(u * (seq.length - 1)), iv = Math.round(v * (seq.length - 1)); if (s < 0) iu = seq.length - 1 - iu;
          var p = [0, 0, 0]; p[ax] = s * h[ax]; p[au] = axis(seq[iu], h[au]); p[av] = axis(seq[iv], h[av]);
          if (seq[iu] === .5) p[au] = -h[au] + rad; if (seq[iu] === .5001) p[au] = h[au] - rad; if (seq[iv] === .5) p[av] = -h[av] + rad; if (seq[iv] === .5001) p[av] = h[av] - rad;
          var core = p.map(function (x, i) { return Math.max(-h[i] + rad, Math.min(h[i] - rad, x)) }), n = unit(p[0] - core[0], p[1] - core[1], p[2] - core[2]);
          return [[core[0] + n[0] * rad, core[1] + n[1] * rad, core[2] + n[2] * rad], n];
        });
      });
    }
    var r = q.r.map(function (a) { return a * Math.PI / 180 });
    function turn(v) { var x = v[0], y = v[1], z = v[2], c, s, t; c = Math.cos(r[0]); s = Math.sin(r[0]); t = y * c - z * s; z = y * s + z * c; y = t; c = Math.cos(r[1]); s = Math.sin(r[1]); t = x * c + z * s; z = -x * s + z * c; x = t; c = Math.cos(r[2]); s = Math.sin(r[2]); t = x * c - y * s; y = x * s + y * c; x = t; return [x, y, z] }
    for (var i = 0; i < pos.length; i += 3) { var a = turn(pos.slice(i, i + 3)), n = turn(nor.slice(i, i + 3)); for (var k = 0; k < 3; k++) { pos[i + k] = a[k] + q.p[k]; nor[i + k] = n[k] } }
    return { pos: pos, nor: nor, idx: idx, c: rgb(q.c), m: q.m };
  }
  function model(parts, scale) {
    var ms = parts.map(mesh), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    ms.forEach(function (m) { for (var i = 0; i < m.pos.length; i++) { lo[i % 3] = Math.min(lo[i % 3], m.pos[i]); hi[i % 3] = Math.max(hi[i % 3], m.pos[i]) } });
    ms.forEach(function (m) { for (var i = 0; i < m.pos.length; i++) m.pos[i] = (m.pos[i] - (i % 3 === 1 ? lo[1] : (lo[i % 3] + hi[i % 3]) / 2)) * scale });
    return { ms: ms, size: [0, 1, 2].map(function (i) { return (hi[i] - lo[i]) * scale }) };
  }
  /* USDZ = a zip with no compression whose file starts on a 64-byte border */
  function usda(M) {
    var f = function (x) { return +x.toFixed(5) }, tri = function (a) { var o = []; for (var i = 0; i < a.length; i += 3) o.push("(" + f(a[i]) + "," + f(a[i + 1]) + "," + f(a[i + 2]) + ")"); return "[" + o.join(",") + "]" };
    var mats = "", body = "";
    M.ms.forEach(function (m, n) {
      var col = m.c.map(function (x) { return f(Math.pow(x, 2.2)) }).join(",");
      mats += 'def Material "m' + n + '" {\ntoken outputs:surface.connect = </R/Mats/m' + n + '/s.outputs:surface>\ndef Shader "s" {\nuniform token info:id = "UsdPreviewSurface"\ncolor3f inputs:diffuseColor = (' + col + ')\nfloat inputs:metallic = ' + (m.m ? .85 : 0) + '\nfloat inputs:roughness = ' + (m.m ? .34 : .6) + '\ntoken outputs:surface\n}\n}\n';
      body += 'def Mesh "p' + n + '" (\nprepend apiSchemas = ["MaterialBindingAPI"]\n) {\nint[] faceVertexCounts = [' + new Array(m.idx.length / 3).fill(3).join(",") + ']\nint[] faceVertexIndices = [' + m.idx.join(",") + ']\npoint3f[] points = ' + tri(m.pos) + '\nnormal3f[] normals = ' + tri(m.nor) + ' (\ninterpolation = "vertex"\n)\nuniform token subdivisionScheme = "none"\nrel material:binding = </R/Mats/m' + n + '>\n}\n';
    });
    return '#usda 1.0\n(\ndefaultPrim = "R"\nmetersPerUnit = 1\nupAxis = "Y"\n)\ndef Xform "R" (\nkind = "component"\n) {\ndef Scope "Mats" {\n' + mats + '}\n' + body + '}\n';
  }
  var CRC = null;
  function crc32(u) { if (!CRC) { CRC = []; for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; CRC[n] = c >>> 0 } } var x = 0xFFFFFFFF; for (var i = 0; i < u.length; i++) x = CRC[(x ^ u[i]) & 255] ^ (x >>> 8); return (x ^ 0xFFFFFFFF) >>> 0 }
  function usdz(text) {
    var data = new TextEncoder().encode(text), name = new TextEncoder().encode("model.usda"), crc = crc32(data);
    var pad = (64 - ((30 + name.length + 4) % 64)) % 64, extra = 4 + pad, start = 30 + name.length + extra;
    var u = new Uint8Array(start + data.length + 46 + name.length + 22), v = new DataView(u.buffer), o = 0;
    function w16(x) { v.setUint16(o, x, true); o += 2 } function w32(x) { v.setUint32(o, x, true); o += 4 } function put(a) { u.set(a, o); o += a.length }
    w32(0x04034b50); w16(20); w16(0); w16(0); w16(0); w16(33); w32(crc); w32(data.length); w32(data.length); w16(name.length); w16(extra); put(name); w16(0x1986); w16(pad); o += pad; put(data);
    var cd = o; w32(0x02014b50); w16(20); w16(20); w16(0); w16(0); w16(0); w16(33); w32(crc); w32(data.length); w32(data.length); w16(name.length); w16(0); w16(0); w16(0); w16(0); w32(0); w32(0); put(name);
    var len = o - cd; w32(0x06054b50); w16(0); w16(0); w16(1); w16(1); w32(len); w32(cd); w16(0);
    return new Blob([u], { type: "model/vnd.usdz+zip" });
  }
  function viewer(canvas) {
    var gl = canvas.getContext("webgl", { antialias: true, alpha: true, preserveDrawingBuffer: true }); if (!gl) return null;
    function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s }
    var pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, "attribute vec3 p,n;uniform vec4 v;uniform vec2 k;varying vec3 N,V;void main(){float c=cos(v.x),s=sin(v.x),a=cos(v.y),b=sin(v.y);vec3 q=vec3(p.x*c+p.z*s,p.y-v.w,-p.x*s+p.z*c);vec3 m=vec3(n.x*c+n.z*s,n.y,-n.x*s+n.z*c);q=vec3(q.x,q.y*a-q.z*b,q.y*b+q.z*a);m=vec3(m.x,m.y*a-m.z*b,m.y*b+m.z*a);N=m;V=vec3(q.xy,q.z-v.z);gl_Position=vec4(q.x*k.x,q.y*k.y,-q.z*.1*v.z,v.z-q.z);}"));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, "precision mediump float;varying vec3 N,V;uniform vec3 col;uniform float met;void main(){vec3 n=normalize(N),e=normalize(-V),l=normalize(vec3(.5,.8,.6));float d=max(dot(n,l),0.),h=.5+.5*n.y,s=pow(max(dot(n,normalize(l+e)),0.),mix(24.,80.,met)),f=pow(1.-max(dot(n,e),0.),3.);vec3 c=col*(mix(vec3(.2,.17,.26),vec3(.55,.6,.72),h)+d*.75)+mix(vec3(1.),col,met)*s*mix(.2,.9,met)+f*.22*vec3(.5,.6,1.);gl_FragColor=vec4(c,1.);}"));
    gl.linkProgram(pr); gl.useProgram(pr); gl.enable(gl.DEPTH_TEST);
    var A = { p: gl.getAttribLocation(pr, "p"), n: gl.getAttribLocation(pr, "n") }, Un = function (n) { return gl.getUniformLocation(pr, n) }, uv = Un("v"), uk = Un("k"), uc = Un("col"), um = Un("met"), bufs = [], yaw = .6, pitch = .35, held = false, size = [1, 1, 1], last = null, mine = alive;
    canvas.onpointerdown = function (e) { held = true; last = [e.clientX, e.clientY]; canvas.setPointerCapture(e.pointerId) };
    canvas.onpointermove = function (e) { if (!held) return; yaw += (e.clientX - last[0]) * .01; pitch = Math.max(-.2, Math.min(1.2, pitch + (e.clientY - last[1]) * .006)); last = [e.clientX, e.clientY] };
    canvas.onpointerup = canvas.onpointercancel = function () { held = false };
    function frame() {
      if (mine !== alive) return; raf = requestAnimationFrame(frame); if (!held) yaw += .006;
      var w = canvas.clientWidth * Math.min(2, W.devicePixelRatio || 1), h = w; if (canvas.width !== (w | 0)) { canvas.width = w | 0; canvas.height = h | 0 }
      gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      var rad = Math.hypot(size[0], size[1], size[2]) / 2 || 1, dist = rad * 3.6, zoom = dist / rad * .9;
      gl.uniform4f(uv, yaw, pitch, dist, size[1] / 2); gl.uniform2f(uk, zoom, zoom);
      bufs.forEach(function (b) { gl.bindBuffer(gl.ARRAY_BUFFER, b.p); gl.enableVertexAttribArray(A.p); gl.vertexAttribPointer(A.p, 3, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, b.n); gl.enableVertexAttribArray(A.n); gl.vertexAttribPointer(A.n, 3, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b.i); gl.uniform3fv(uc, b.c); gl.uniform1f(um, b.m); gl.drawElements(gl.TRIANGLES, b.k, gl.UNSIGNED_SHORT, 0) });
    }
    frame();
    return function (M) {
      size = M.size; bufs = M.ms.map(function (m) { function mk(t, a) { var b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, a, gl.STATIC_DRAW); return b } return { p: mk(gl.ARRAY_BUFFER, new Float32Array(m.pos)), n: mk(gl.ARRAY_BUFFER, new Float32Array(m.nor)), i: mk(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(m.idx)), k: m.idx.length, c: m.c, m: m.m } });
    };
  }
  var THUMB = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
  function room(data) {
    var t = T(), bd = shell(t.room, true), parts = data ? cleanParts(data.parts) : PRESETS.robot, scale = data ? num(data.scale, .2, 3, 1) : 1, href = null, mine = alive;
    var r = row(bd), inp = el("input", "in"); inp.placeholder = t.what; inp.maxLength = 120; r.appendChild(inp);
    var go = btn(r, t.build, function () { make(inp.value) }, "pri");
    var chips = row(bd); Object.keys(PRESETS).forEach(function (k) { btn(chips, t === L.fa ? Object.keys(FA_NAMES).filter(function (f) { return FA_NAMES[f] === k })[0] : k, function () { parts = PRESETS[k]; show() }) });
    var cv = el("canvas"); cv.style.aspectRatio = "1"; bd.appendChild(cv); var set = viewer(cv);
    var info = el("div", "note"); bd.appendChild(info);
    var sl = row(bd); sl.appendChild(el("span", "note", t.size)); var range = el("input"); range.type = "range"; range.min = .2; range.max = 3; range.step = .1; range.value = scale; range.style.flex = 1; sl.appendChild(range); range.onchange = function () { scale = +range.value; show() };
    var act = row(bd), a = el("a", "btn pri"); a.rel = "ar"; a.setAttribute("download", "model.usdz"); var im = new Image(); im.src = THUMB; im.style.cssText = "width:1px;height:1px;opacity:0"; a.appendChild(im); a.appendChild(D.createTextNode(t.ar)); act.appendChild(a);
    var canAR = a.relList && a.relList.supports && a.relList.supports("ar");
    a.addEventListener("click", function (e) { if (!canAR) { e.preventDefault(); toast(t.arNo) } });
    btn(act, t.share, function () { share({ k: "r", parts: parts, scale: scale }) });
    function show() {
      var M = model(parts, scale); if (set) set(M);
      info.textContent = M.size.map(function (x) { return Math.round(x * 100) }).join(" × ") + " cm";
      if (href) URL.revokeObjectURL(href); href = URL.createObjectURL(usdz(usda(M))); a.href = href;
    }
    async function make(q) {
      q = q.trim(); if (!q) return; go.disabled = true; go.textContent = t.building;
      var res = await ai([{ role: "system", content: 'You are a 3D modeller. Reply with JSON only: {"parts":[{"s":"box|cyl|ball|cone","p":[x,y,z],"d":[width,height,depth],"r":[rx,ry,rz],"c":"#rrggbb","m":0}]}. Units are metres, real-world size, y is up, the floor is y=0, the front faces +z, p is the CENTRE of the part, r is in degrees, m=1 means metal. Use 12 to 50 parts, make every part touch another, and add small details.' }, { role: "user", content: q }]);
      if (mine !== alive) return; go.disabled = false; go.textContent = t.build;
      var got = res && cleanParts(res.parts);
      if (got) parts = got; else { var p = presetFor(q); if (p) { parts = p; toast(t.offline) } else { toast(t.preset); return } }
      show();
    }
    inp.onkeydown = function (e) { if (e.key === "Enter") make(inp.value) };
    if (!parts) parts = PRESETS.robot; show();
  }

  /* ═════════ 2 · drawing to game ═════════ */
  var COLS = 64, INK = ["#ffffff", "#17161d", "#e8384f", "#1f9d55", "#f2b705", "#2b6cff"]; // empty ground danger exit coin you
  function classify(src) { // any picture → a grid of cells
    var sw = src.width, sh = src.height, rows = Math.max(24, Math.min(96, Math.round(COLS * sh / sw))), K = 5, w = COLS * K, h = rows * K;
    var c = el("canvas"); c.width = w; c.height = h; var g = c.getContext("2d", { willReadFrequently: true }); g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); g.drawImage(src, 0, 0, w, h);
    var px = g.getImageData(0, 0, w, h).data, BW = 10, bh = Math.ceil(rows / 6), bg = [];
    for (var by = 0; by < bh; by++) for (var bx = 0; bx < BW; bx++) { // paper brightness, patch by patch, so shadows do not become ground
      var vs = []; for (var y = by * h / bh | 0; y < (by + 1) * h / bh; y += 3) for (var x = bx * w / BW | 0; x < (bx + 1) * w / BW; x += 3) { var i = (y * w + x) * 4; vs.push(Math.max(px[i], px[i + 1], px[i + 2])) }
      vs.sort(function (a, b) { return a - b }); bg.push(vs[vs.length * .85 | 0] || 255);
    }
    var grid = new Array(COLS * rows).fill(0);
    for (var cy = 0; cy < rows; cy++) for (var cx = 0; cx < COLS; cx++) {
      var n = [0, 0, 0, 0, 0, 0];
      for (var j = 0; j < K; j++) for (var k = 0; k < K; k++) {
        var p = ((cy * K + j) * w + cx * K + k) * 4, R = px[p], G = px[p + 1], B = px[p + 2], mx = Math.max(R, G, B), mn = Math.min(R, G, B), sat = mx ? (mx - mn) / mx : 0;
        var paper = bg[Math.min(bh - 1, cy * K * bh / h | 0) * BW + Math.min(BW - 1, cx * BW / COLS | 0)];
        if (sat > .36 && mx > 60) { var hu = mx === R ? ((G - B) / (mx - mn) + 6) % 6 * 60 : mx === G ? ((B - R) / (mx - mn) + 2) * 60 : ((R - G) / (mx - mn) + 4) * 60; var cls = hu < 22 || hu > 320 ? 2 : hu < 68 ? 4 : hu < 175 ? 3 : hu < 265 ? 5 : 1; n[cls]++ }
        else if (mx < paper * .62) n[1]++;
      }
      var best = 0, most = 4; [2, 3, 4, 5, 1].forEach(function (q) { if (n[q] > most) { most = n[q]; best = q } });
      grid[cy * COLS + cx] = best;
    }
    return { w: COLS, h: rows, g: grid.join("") };
  }
  function cleanLevel(l) { if (!l || l.w !== COLS || !(l.h >= 24 && l.h <= 96) || typeof l.g !== "string" || l.g.length !== l.w * l.h || /[^0-5]/.test(l.g)) return null; return { w: l.w, h: l.h | 0, g: l.g } }
  function sample() {
    var c = el("canvas"); c.width = 640; c.height = 440; var g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, 640, 440);
    function bar(col, x, y, w, h) { g.fillStyle = INK[col]; g.fillRect(x, y, w, h) }
    bar(1, 0, 420, 230, 20); bar(1, 310, 420, 330, 20); bar(2, 232, 428, 76, 12); bar(1, 180, 340, 130, 14); bar(1, 360, 290, 120, 14); bar(1, 500, 220, 140, 14);
    [[235, 305], [410, 255], [440, 385], [540, 385]].forEach(function (p) { bar(4, p[0], p[1], 20, 20) }); bar(5, 30, 385, 24, 34); bar(3, 590, 170, 30, 48);
    return c;
  }
  function game(data) {
    var t = T(), bd = shell(t.game, true);
    if (data) { var lv = cleanLevel(data.level); if (lv) return play(lv); toast(t.bad) }
    var r = row(bd), lab = el("label", "btn pri", t.photo), f = el("input"); f.type = "file"; f.accept = "image/*"; f.hidden = true; lab.appendChild(f); r.appendChild(lab);
    btn(r, t.draw, pad); btn(r, t.demo, function () { play(classify(sample())) });
    bd.appendChild(el("div", "note", t.legend));
    f.onchange = function () { load(f.files[0], function (img) { var l = classify(img); if (l.g.split("1").length < 12) return toast(t.thin); play(l) }) };
  }
  function load(file, done) { if (!file) return; var u = URL.createObjectURL(file), img = new Image(); img.onload = function () { URL.revokeObjectURL(u); done(img) }; img.onerror = function () { URL.revokeObjectURL(u) }; img.src = u }
  function pad() {
    var t = T(), bd = shell(t.game, true), ink = 1, down = null;
    var sw = row(bd); [1, 2, 4, 3, 5, 0].forEach(function (i) { var b = btn(sw, i ? "" : "⌫", function () { ink = i; [].forEach.call(sw.children, function (x) { x.classList.toggle("on", x === b) }) }, "sw" + (i === 1 ? " on" : "")); b.style.background = i ? INK[i] : "#555" });
    var cv = el("canvas"); cv.width = 640; cv.height = 780; bd.appendChild(cv); var g = cv.getContext("2d");
    function wipe() { g.fillStyle = "#fff"; g.fillRect(0, 0, 640, 780) } wipe();
    function at(e) { var b = cv.getBoundingClientRect(); return [(e.clientX - b.left) * 640 / b.width, (e.clientY - b.top) * 780 / b.height] }
    cv.onpointerdown = function (e) { cv.setPointerCapture(e.pointerId); down = at(e); line(down, down) };
    cv.onpointermove = function (e) { if (down) { var p = at(e); line(down, p); down = p } };
    cv.onpointerup = cv.onpointercancel = function () { down = null };
    function line(a, b) { g.strokeStyle = INK[ink]; g.lineCap = "round"; g.lineWidth = ink ? (ink > 2 ? 22 : 15) : 44; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0] + .1, b[1]); g.stroke() }
    bd.appendChild(el("div", "note", t.legend));
    var r = row(bd); btn(r, t.play, function () { var l = classify(cv); if (l.g.split("1").length < 12) return toast(t.thin); play(l) }, "pri"); btn(r, t.clear, wipe);
  }
  function play(lv) {
    var t = T(), bd = shell(t.game, true), w = lv.w, h = lv.h, g = lv.g.split("").map(Number), mine = alive;
    function at(x, y) { return x < 0 || x >= w ? 1 : y < 0 || y >= h ? 0 : g[y * w + x] }
    var PW = 1.3, PH = 2.1;
    function free(x, y) { for (var j = Math.floor(y); j <= Math.floor(y + PH - .01); j++) for (var i = Math.floor(x); i <= Math.floor(x + PW - .01); i++) if (at(i, j) === 1) return false; return true }
    function touches(x, y, k) { for (var j = Math.floor(y); j <= Math.floor(y + PH - .01); j++) for (var i = Math.floor(x); i <= Math.floor(x + PW - .01); i++) if (at(i, j) === k) return [i, j]; return null }
    function stand(x) { for (var y = h - 3; y >= 0; y--) if (free(x, y) && !free(x, y + .2) && !touches(x, y, 2)) return { x: x, y: y }; return null }
    function lift(x, y) { for (var k = 0; k < 8; k++) if (free(x, y - k)) return { x: x, y: y - k }; return null }
    var blue = [], green = false; g.forEach(function (c, i) { if (c === 5) { blue.push([i % w, i / w | 0]); g[i] = 0 } if (c === 3) green = true });
    var start = null; if (blue.length) { var bx = blue.reduce(function (s, p) { return s + p[0] }, 0) / blue.length, by = Math.max.apply(null, blue.map(function (p) { return p[1] })); start = lift(Math.max(0, Math.min(w - 2, bx - .6)), by - PH + .9) }
    for (var x = 0; !start && x < w - 2; x++) start = stand(x);
    start = start || { x: 2, y: 2 };
    if (!green) for (x = w - 3; x > 0; x--) { var s = stand(x); if (s) { for (var j = 0; j < 3; j++) g[(s.y + j) * w + (s.x | 0) + 1] = 3; break } }
    var total = 0, seen = {}; // coins: one per blob
    g.forEach(function (c, i) { if (c === 4 && !seen[i]) { total++; var q = [i]; seen[i] = total; while (q.length) { var k = q.pop();[k - 1, k + 1, k - w, k + w].forEach(function (n) { if (g[n] === 4 && !seen[n]) { seen[n] = total; q.push(n) } }) } } });
    var hud = el("div", "note"); bd.appendChild(hud);
    var cv = el("canvas"); bd.appendChild(cv);
    var pd = el("div", "pad"); bd.appendChild(pd); var left = el("div", "row"); left.style.margin = 0; pd.appendChild(left);
    var down = { l: false, r: false, u: false };
    function hold(parent, label, k) { var b = btn(parent, label, null); b.onpointerdown = function (e) { e.preventDefault(); down[k] = true; try { b.setPointerCapture(e.pointerId) } catch (er) { } }; b.onpointerup = b.onpointercancel = b.onlostpointercapture = function () { down[k] = false }; b.oncontextmenu = function (e) { e.preventDefault() } }
    hold(left, "◀", "l"); hold(left, "▶", "r"); hold(pd, "▲", "u");
    var r = row(bd); btn(r, t.again, function () { play(lv) }); btn(r, t.share, function () { share({ k: "g", level: lv }) });
    keys = function (e) { var k = { ArrowLeft: "l", ArrowRight: "r", ArrowUp: "u", " ": "u" }[e.key]; if (k) { down[k] = e.type === "keydown"; e.preventDefault() } }; W.addEventListener("keydown", keys); W.addEventListener("keyup", keys);
    var me = { x: start.x, y: start.y, vx: 0, vy: 0, ground: false, face: 1 }, got = {}, count = 0, won = false, last = 0, acc = 0, camx = start.x, camy = start.y;
    function reset() { me.x = start.x; me.y = start.y; me.vx = me.vy = 0 }
    function step(dt) {
      var dir = (down.r ? 1 : 0) - (down.l ? 1 : 0); if (dir) me.face = dir;
      me.vx += (dir * 15 - me.vx) * Math.min(1, dt * 14); me.vy = Math.min(34, me.vy + 70 * dt);
      if (down.u && me.ground) { me.vy = -36; me.ground = false }
      var nx = me.x + me.vx * dt;
      if (free(nx, me.y)) me.x = nx; else if (me.ground && free(nx, me.y - 1.05)) { me.x = nx; me.y -= 1.05 } else me.vx = 0; // small bumps in a hand-drawn line are walked over
      var ny = me.y + me.vy * dt; me.ground = false;
      if (free(me.x, ny)) me.y = ny; else { if (me.vy > 0) me.ground = true; me.vy = 0 }
      if (me.y > h + 3 || touches(me.x, me.y, 2)) return reset();
      var c = touches(me.x, me.y, 4); if (c) { var id = seen[c[1] * w + c[0]]; if (!got[id]) { got[id] = 1; count++ } }
      if (touches(me.x, me.y, 3)) won = true;
    }
    var bgc = el("canvas"), S = 8; bgc.width = w * S; bgc.height = h * S;
    (function () { var b = bgc.getContext("2d"); g.forEach(function (c, i) { var x = i % w * S, y = (i / w | 0) * S; if (c === 1) { b.fillStyle = "#6b5cff"; b.fillRect(x, y, S, S); if (g[i - w] !== 1) { b.fillStyle = "#7dffcf"; b.fillRect(x, y, S, 3) } } else if (c === 2) { b.fillStyle = "#ff4d6d"; b.beginPath(); b.moveTo(x, y + S); b.lineTo(x + S / 2, y); b.lineTo(x + S, y + S); b.fill() } else if (c === 3) { b.fillStyle = "#38e08a"; b.fillRect(x, y, S, S) } }) })();
    function draw(now) {
      var W0 = cv.clientWidth, H0 = Math.max(240, Math.min(W0 * 1.15, W.innerHeight - 330)), dpr = Math.min(2, W.devicePixelRatio || 1);
      if (cv.width !== (W0 * dpr | 0) || cv.height !== (H0 * dpr | 0)) { cv.style.height = H0 + "px"; cv.width = W0 * dpr | 0; cv.height = H0 * dpr | 0 }
      var c = cv.getContext("2d"), s = Math.max(cv.width / w, Math.min(cv.height / h, 9 * dpr)), vw = cv.width / s, vh = cv.height / s;
      camx += (Math.max(0, Math.min(w - vw, me.x - vw / 2)) - camx) * .12; camy += ((h <= vh ? (h - vh) / 2 : Math.max(0, Math.min(h - vh, me.y - vh / 2))) - camy) * .12;
      var gr = c.createLinearGradient(0, 0, 0, cv.height); gr.addColorStop(0, "#1c1650"); gr.addColorStop(1, "#3a2268"); c.fillStyle = gr; c.fillRect(0, 0, cv.width, cv.height);
      c.fillStyle = "rgba(255,255,255,.5)"; for (var i = 0; i < 40; i++) c.fillRect(((i * 97.3 - camx * s * .2) % cv.width + cv.width) % cv.width, (i * 53.7) % cv.height, dpr, dpr);
      c.save(); c.scale(s, s); c.translate(-camx, -camy); c.drawImage(bgc, 0, 0, w, h);
      var done = {}; g.forEach(function (v, i) { if (v !== 4) return; var id = seen[i]; if (got[id] || done[id]) return; done[id] = 1; var bob = Math.sin(now / 250 + id) * .25; c.fillStyle = "#ffd23f"; c.beginPath(); c.ellipse(i % w + 1, (i / w | 0) + 1 + bob, .8 * Math.abs(Math.cos(now / 300 + id)) + .15, .9, 0, 0, TAU); c.fill() });
      c.translate(me.x + PW / 2, me.y + PH); var sq = me.ground ? 1 : 1.06, leg = me.ground && Math.abs(me.vx) > 1 ? Math.sin(now / 60) * .3 : 0;
      c.fillStyle = "#c98a4a"; c.fillRect(-.5 + leg, -.45, .35, .45); c.fillRect(.15 - leg, -.45, .35, .45);
      c.fillStyle = "#2fa39c"; c.fillRect(-.6, -1.25 * sq, 1.2, .9);
      c.fillStyle = "#d9a35c"; c.beginPath(); c.arc(0, -1.62 * sq, .68, 0, TAU); c.fill();
      c.fillStyle = "#1a1230"; [-.22, .22].forEach(function (e) { c.beginPath(); c.arc(e + me.face * .14, -1.66 * sq, .12, 0, TAU); c.fill() });
      c.restore();
    }
    function frame(now) {
      if (mine !== alive) return; raf = requestAnimationFrame(frame);
      acc = Math.min(.1, acc + (now - (last || now)) / 1000); last = now; while (acc > 1 / 120) { if (!won) step(1 / 120); acc -= 1 / 120 }
      draw(now); var msg = (won ? t.win + " · " : "") + t.coins + " " + count + "/" + total; if (hud.textContent !== msg) hud.textContent = msg;
    }
    raf = requestAnimationFrame(frame);
    W.PHR_WONDER.state = function () { return { x: me.x, y: me.y, won: won, coins: count, total: total } };
  }

  /* ═════════ 3 · photo to table ═════════ */
  function latin(s) { return String(s).replace(/[۰-۹]/g, function (d) { return d.charCodeAt(0) - 1776 }).replace(/[٠-٩]/g, function (d) { return d.charCodeAt(0) - 1632 }).replace(/[,٬\s$€£]|تومان|ریال/g, "").replace("٫", ".") }
  function value(s) { var x = latin(s); return /^-?\d+(\.\d+)?$/.test(x) ? +x : null }
  function cleanTable(d) {
    if (!d || !Array.isArray(d.columns) || !d.columns.length || !Array.isArray(d.rows)) return null;
    var cols = d.columns.slice(0, 8).map(function (c) { return String(c == null ? "" : c).slice(0, 60) });
    return { title: String(d.title || "").slice(0, 80), columns: cols, rows: d.rows.slice(0, 150).map(function (r) { return cols.map(function (_, i) { return String(r && r[i] != null ? r[i] : "").slice(0, 120) }) }) };
  }
  function blank() { var t = T(); return { title: "", columns: [t.item, t.amount], rows: [["", ""], ["", ""]] } }
  function table(data) {
    var t = T(), bd = shell(t.table, true);
    if (data) { var d = cleanTable(data.table); if (d) return sheet(d, false); toast(t.bad) }
    var r = row(bd), lab = el("label", "btn pri", t.pick), f = el("input"); f.type = "file"; f.accept = "image/*"; f.hidden = true; lab.appendChild(f); r.appendChild(lab);
    btn(r, t.manual, function () { sheet(blank(), false) });
    var note = el("div", "note"); bd.appendChild(note);
    f.onchange = function () {
      var mine = alive; note.textContent = t.reading;
      load(f.files[0], async function (img) {
        var k = Math.min(1, 1400 / Math.max(img.width, img.height)), c = el("canvas"); c.width = img.width * k; c.height = img.height * k; c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        var res = await ai([{ role: "system", content: 'Copy the receipt, invoice or list in the photo into JSON only: {"title":"","columns":["..."],"rows":[["..."]]}. Keep the original language. Copy numbers exactly; write "" for anything unreadable and never guess. Do not include total or subtotal lines.' }, { role: "user", content: [{ type: "text", text: "Read this." }, { type: "image_url", image_url: { url: c.toDataURL("image/jpeg", .85) } }] }]);
        if (mine !== alive) return;
        var got = res && cleanTable(res); if (got && got.rows.length) sheet(got, true); else note.textContent = t.readFail;
      });
    };
  }
  function sheet(d, fromAI) {
    var t = T(), bd = shell(d.title || t.table, true);
    if (fromAI) bd.appendChild(el("div", "note", "⚠︎ " + t.check));
    var wrap = el("div"); wrap.style.overflowX = "auto"; bd.appendChild(wrap);
    var totals = el("div"); totals.style.cssText = "font:700 20px inherit;margin:14px 0"; bd.appendChild(totals);
    var chart = el("div"); bd.appendChild(chart);
    function sum() {
      var n = -1; for (var i = d.columns.length - 1; i >= 0 && n < 0; i--) { var vals = d.rows.map(function (r) { return r[i] }).filter(Boolean); if (vals.length && vals.every(function (v) { return value(v) !== null })) n = i }
      chart.innerHTML = ""; if (n < 0) { totals.textContent = ""; return }
      var vs = d.rows.map(function (r) { return value(r[n]) || 0 }), tot = vs.reduce(function (a, b) { return a + b }, 0), mx = Math.max.apply(null, vs.map(Math.abs)) || 1;
      totals.textContent = t.total + " (" + d.columns[n] + "): " + (+tot.toFixed(2)).toLocaleString("en-US");
      vs.forEach(function (v, i) { if (!v) return; var line = el("div"); line.style.cssText = "display:flex;align-items:center;gap:8px;margin:5px 0;font-size:13px"; var name = el("span", null, d.rows[i][n ? 0 : 1] || "#" + (i + 1)); name.style.cssText = "width:34%;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;opacity:.8"; var bar = el("span"); bar.style.cssText = "height:14px;border-radius:7px;background:linear-gradient(90deg,#38e0a8,#6b8cff);width:" + Math.abs(v) / mx * 62 + "%"; line.appendChild(name); line.appendChild(bar); chart.appendChild(line) });
    }
    function draw() {
      wrap.innerHTML = ""; var tb = el("table"); wrap.appendChild(tb);
      function tr(cells, head, set) { var r = el("tr"); cells.forEach(function (v, i) { var c = el(head ? "th" : "td"), x = el("input"); x.value = v; x.dir = "auto"; x.oninput = function () { set(i, x.value); sum() }; c.appendChild(x); r.appendChild(c) }); tb.appendChild(r) }
      tr(d.columns, true, function (i, v) { d.columns[i] = v });
      d.rows.forEach(function (row_) { tr(row_, false, function (i, v) { row_[i] = v }) });
      sum();
    }
    var r = row(bd); btn(r, t.addRow, function () { d.rows.push(d.columns.map(function () { return "" })); draw() });
    btn(r, t.csv, function () {
      var csv = "\ufeff" + [d.columns].concat(d.rows).map(function (r) { return r.map(function (v) { if (/^[=+\-@\t\r]/.test(v) && value(v) === null) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"' }).join(",") }).join("\r\n");
      var a = el("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" })); a.download = "table.csv"; D.body.appendChild(a); a.click(); a.remove();
    });
    btn(r, t.share, function () { toast(t.warnShare); share({ k: "t", table: d }) });
    draw();
  }

  /* ───────── entry ───────── */
  W.PHR_WONDER = { open: home, close: close, room: room, game: game, table: table, _: { classify: classify, sample: sample, usda: usda, usdz: usdz, model: model, pack: pack, PRESETS: PRESETS } };
  async function boot() {
    var m = /^#wd=([\w-]+)$/.exec(location.hash || ""); if (!m) return;
    try { history.replaceState(null, "", location.pathname + location.search) } catch (e) { }
    try { var o = await unpack(m[1]); if (o.k === "r") room(o); else if (o.k === "g") game(o); else if (o.k === "t") table(o) } catch (e) { home(); toast(T().bad) }
  }
  function tile() {
    var g = D.querySelector("#tools-menu .tools-grid"); if (!g) return false; if (g.querySelector("[data-wd]")) return true;
    var d = el("div", "tool-tile"); d.setAttribute("data-wd", "1"); d.style.setProperty("--tile-color", "#ffb35c");
    d.innerHTML = '<i class="tt-ic"><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l2.2 6.800L21 12l-6.800 2.200L12 21l-2.200-6.800L3 12l6.800-2.200z"/></svg></i><span class="tt-n">Wonder lab</span><small class="tt-s">AR, drawing games, photo tables</small>';
    d.addEventListener("click", function () { try { W.closeAllDropMenus() } catch (e) { } home() });
    g.insertBefore(d, g.firstChild); return true;
  }
  var tries = 0, iv = setInterval(function () { if (tile() || ++tries > 30) clearInterval(iv) }, 500);
  W.addEventListener("hashchange", boot); boot();
})();
