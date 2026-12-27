/* Phraortes · 3D Studio (studio3d.js) — 3D worlds, video maker and 3D games on top of real3d.js. Free, runs on the device. */
(function () {
  "use strict";
  var W = window, D = document, PI = Math.PI;
  var L = {
    en: { title: "3D Studio", back: "Back", world: "3D world", worldS: "City, real place from the map, or a glass villa", video: "Video maker", videoS: "One sentence, up to 60 seconds", game: "3D games", gameS: "Drive, explore, shoot",
      city: "City", villa: "Villa", place: "Real place", placeH: "Place name, e.g. Times Square", cmd: "Say a change: night, rain, taller…", go: "Apply", day: "Day", sunset: "Sunset", night: "Night", clear: "Clear", rain: "Rain", snow: "Snow", fog: "Fog",
      orbit: "Rotate", fly: "Cinematic", walk: "Walk", photo: "Photo", clip: "10s video", glb: "3D file (GLB)", share: "Share link", loading: "Building the world…", maperr: "The map service did not answer. Check the name or try again.", nogl: "This browser cannot run WebGL2 graphics.", copied: "Link copied", notun: "I didn't understand that change.",
      idea: "Describe your video in one sentence", ideaPh: "e.g. A calm ad for my villa rental at sunset", media: "Your photos / videos (optional)", voice: "Your narration audio (optional)", next: "Next", size: "Size", len: "Length", style: "Style", sound: "Sound", st3d: "Cinematic 3D", stmo: "Motion graphics", sttoon: "Cartoon", stph: "My photos", music: "Music + effects", silent: "No music", make: "Make the video", planning: "Writing the storyboard…", recording: "Recording, keep this screen open", done: "Ready", save: "Save / share", again: "Make another", cancel: "Cancel", needph: "Add at least one photo or video for this style.", norec: "This browser cannot record video.",
      gamePh: "e.g. night race in the rain in Manhattan", play: "Play", drive: "Driving", explore: "Explore", shoot: "Drone shooter", score: "Score", time: "Time", win: "Finished!", over: "Time's up", hint: "Tap the drones to shoot", replay: "Play again" },
    fa: { title: "استودیوی سه‌بعدی", back: "برگشت", world: "دنیای سه‌بعدی", worldS: "شهر، مکان واقعی از نقشه، یا ویلای شیشه‌ای", video: "ویدیوساز", videoS: "با یک جمله، تا ۶۰ ثانیه", game: "بازی سه‌بعدی", gameS: "رانندگی، گشت‌وگذار، تیراندازی",
      city: "شهر", villa: "ویلا", place: "مکان واقعی", placeH: "نام مکان، مثلاً Times Square", cmd: "تغییر را بنویس: شب، باران، بلندتر…", go: "اعمال", day: "روز", sunset: "غروب", night: "شب", clear: "صاف", rain: "باران", snow: "برف", fog: "مه",
      orbit: "چرخش", fly: "سینمایی", walk: "قدم زدن", photo: "عکس", clip: "ویدیوی ۱۰ ثانیه", glb: "فایل سه‌بعدی (GLB)", share: "لینک اشتراک", loading: "در حال ساخت دنیا…", maperr: "سرویس نقشه جواب نداد. نام را بررسی کن یا دوباره امتحان کن.", nogl: "این مرورگر گرافیک WebGL2 را اجرا نمی‌کند.", copied: "لینک کپی شد", notun: "این تغییر را متوجه نشدم.",
      idea: "ویدیویت را در یک جمله بگو", ideaPh: "مثلاً تبلیغ آرام برای اجارهٔ ویلا در غروب", media: "عکس یا ویدیوی خودت (اختیاری)", voice: "فایل صدای گویندگی خودت (اختیاری)", next: "بعدی", size: "اندازه", len: "مدت", style: "سبک", sound: "صدا", st3d: "سینمایی سه‌بعدی", stmo: "موشن گرافیک", sttoon: "کارتونی", stph: "عکس‌های من", music: "موسیقی و افکت", silent: "بدون موسیقی", make: "ویدیو را بساز", planning: "در حال نوشتن سناریو…", recording: "در حال ضبط، این صفحه را باز نگه دار", done: "آماده شد", save: "ذخیره / ارسال", again: "یکی دیگر", cancel: "لغو", needph: "برای این سبک حداقل یک عکس یا ویدیو اضافه کن.", norec: "این مرورگر ضبط ویدیو ندارد.",
      gamePh: "مثلاً مسابقهٔ شبانه در باران در منهتن", play: "بازی کن", drive: "رانندگی", explore: "گشت‌وگذار", shoot: "شکار پهپاد", score: "امتیاز", time: "زمان", win: "تمام شد!", over: "وقت تمام شد", hint: "برای شلیک روی پهپادها بزن", replay: "دوباره" }
  };
  function T() { var U = W.PHX && W.PHX.u; return U && U.L ? U.L(L) : L.en }
  function R() { return W.PHR_R3D }
  function el(t, c, x) { var e = D.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e }
  function btn(p, text, fn, cls) { var b = el("button", cls, text); b.type = "button"; b.onclick = fn; p.appendChild(b); return b }
  function row(p, c) { var r = el("div", "row" + (c ? " " + c : "")); p.appendChild(r); return r }
  function chips(p, items, cur, fn) { var r = row(p), bs = items.map(function (it) { return btn(r, it[1], function () { bs.forEach(function (b) { b.classList.remove("on") }); this.classList.add("on"); fn(it[0]) }, it[0] === cur ? "on" : "") }); return r }
  function input(p, ph) { var i = el("input", "in"); i.placeholder = ph; i.dir = "auto"; p.appendChild(i); return i }
  var CSS = "#s3{position:fixed;inset:0;z-index:100006;background:#08080d;color:#f4f1ea;font-family:'Inter Tight','Vazirmatn',system-ui,sans-serif;display:flex;flex-direction:column;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)}#s3 *{box-sizing:border-box}" +
    "#s3 .hd{display:flex;align-items:center;gap:10px;padding:10px 14px}#s3 .hd b{flex:1;font-size:18px}#s3 .bd{flex:1;overflow:auto;padding:2px 14px 20px;-webkit-overflow-scrolling:touch;width:100%;max-width:720px;margin:0 auto}" +
    "#s3 button{font:600 14px inherit;font-family:inherit;color:#f4f1ea;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.13);border-radius:14px;padding:11px 14px;cursor:pointer}#s3 button.on{background:#f4f1ea;color:#111}#s3 .pri{background:linear-gradient(135deg,#ffd76a,#ff9d5c);color:#1a1230;border:0}" +
    "#s3 .row{display:flex;gap:8px;flex-wrap:wrap;margin:9px 0}#s3 input.in{flex:1;min-width:0;width:100%;font:16px inherit;color:#fff;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.15);border-radius:14px;padding:12px}" +
    "#s3 .card{display:block;width:100%;text-align:start;margin:0 0 12px;padding:24px 18px;border-radius:22px;background:linear-gradient(135deg,var(--a),rgba(255,255,255,.03))}#s3 .card b{display:block;font-size:19px;margin-bottom:5px}#s3 .card span{opacity:.72;font-weight:400}" +
    "#s3 .stage{position:relative;margin:0 auto;width:100%}#s3 .stage canvas{display:block;width:100%;border-radius:18px;touch-action:none;background:#111}#s3 .stage canvas.ov{position:absolute;inset:0;height:100%;background:transparent}" +
    "#s3 .note{opacity:.65;font-size:13px;line-height:1.7;margin:8px 0}#s3 h4{margin:14px 0 2px;font-size:14px;opacity:.75}#s3 input[type=range]{width:100%;accent-color:#ffb35c}#s3 .pad{direction:ltr;justify-content:space-between;user-select:none;-webkit-user-select:none}#s3 .pad button{flex:1;height:62px;font-size:22px;touch-action:none;-webkit-touch-callout:none}#s3 progress{width:100%}";
  var ov = null, raf = 0, gen = 0, scene = null, cleanups = [];
  function stop() { gen++; cancelAnimationFrame(raf); cleanups.splice(0).forEach(function (f) { try { f() } catch (e) { } }); if (scene) { try { scene.engine.dispose() } catch (e) { } scene = null } }
  function shell(title, back) {
    stop();
    if (!D.getElementById("s3-css")) { var s = el("style"); s.id = "s3-css"; s.textContent = CSS; D.head.appendChild(s) }
    if (!ov) { ov = el("div"); ov.id = "s3"; D.body.appendChild(ov) }
    var t = T(); ov.dir = t === L.fa ? "rtl" : "ltr"; ov.innerHTML = "";
    var h = el("div", "hd"); ov.appendChild(h); var b = btn(h, t.back, home); b.style.visibility = back ? "visible" : "hidden"; h.appendChild(el("b", null, title)); btn(h, "✕", close);
    var bd = el("div", "bd"); ov.appendChild(bd); return bd;
  }
  function close() { stop(); if (ov) ov.remove(); ov = null }
  function home() {
    var t = T(), bd = shell(t.title);
    [[t.world, t.worldS, "rgba(110,120,255,.35)", worldUI], [t.video, t.videoS, "rgba(255,110,90,.3)", videoUI], [t.game, t.gameS, "rgba(60,210,160,.28)", gameUI]].forEach(function (c) {
      var b = btn(bd, "", function () { c[3]() }, "card"); b.style.setProperty("--a", c[2]); b.appendChild(el("b", null, c[0])); b.appendChild(el("span", null, c[1]));
    });
  }

  /* ───────── shared helpers ───────── */
  function stage(p, ratio, maxH) { var s = el("div", "stage"), c = el("canvas"); s.appendChild(c); p.appendChild(s); if (maxH) s.style.maxWidth = Math.round(W.innerHeight * maxH / ratio) + "px"; return { box: s, cv: c } }
  function newScene(cv, w, h) { var S = R().Scene(cv); S.engine.size(w, h); return S }
  async function build(spec) {
    if (spec.world === "map" && spec.place) return R().mapWorld({ place: spec.place, tall: spec.tall });
    return spec.world === "villa" ? R().villaWorld({ tall: spec.tall }) : R().cityWorld({ tall: spec.tall });
  }
  function save(blob, name) {
    var f; try { f = new File([blob], name, { type: blob.type }) } catch (e) { }
    function dl() { var a = el("a"); a.href = URL.createObjectURL(blob); a.download = name; D.body.appendChild(a); a.click(); a.remove() }
    if (f && navigator.canShare && navigator.canShare({ files: [f] })) navigator.share({ files: [f] }).catch(function (e) { if (e.name !== "AbortError") dl() }); else dl();
  }
  function recType() { var l = ["video/mp4;codecs=avc1.4d002a,mp4a.40.2", "video/mp4", "video/webm;codecs=vp9,opus", "video/webm"]; if (!W.MediaRecorder) return null; for (var i = 0; i < l.length; i++) if (MediaRecorder.isTypeSupported(l[i])) return l[i]; return "" }
  function recorder(cv, audio) {
    var type = recType(), st = cv.captureStream(30); if (audio) audio.stream.getAudioTracks().forEach(function (tr) { st.addTrack(tr) });
    var chunks = [], r = new MediaRecorder(st, { mimeType: type || undefined, videoBitsPerSecond: 8e6 }); r.ondataavailable = function (e) { if (e.data.size) chunks.push(e.data) }; r.start(1000);
    return { stop: function () { return new Promise(function (res) { r.onstop = function () { var m = (r.mimeType || type || "video/webm").split(";")[0]; st.getTracks().forEach(function (t) { t.stop() }); res({ blob: new Blob(chunks, { type: m }), ext: m.indexOf("mp4") > -1 ? "mp4" : "webm" }) }; r.stop() }) } };
  }
  async function ai(system, user) {
    if (typeof OR_GATEWAY_URL === "undefined") return null;
    var models = ["google/gemma-4-31b-it:free", "google/gemma-4-26b-a4b-it:free", "openrouter/free"];
    for (var i = 0; i < models.length; i++) {
      try {
        var ctl = new AbortController(), to = setTimeout(function () { ctl.abort() }, 30000), head = { "Content-Type": "application/json" }; try { Object.assign(head, licenseAuthHeader()) } catch (e) { }
        var r = await fetch(OR_GATEWAY_URL, { method: "POST", headers: head, signal: ctl.signal, body: JSON.stringify({ model: models[i], messages: [{ role: "system", content: system }, { role: "user", content: user }] }) });
        var d = await r.json(); clearTimeout(to);
        var x = d.choices && d.choices[0] && d.choices[0].message.content, m = x && x.match(/\{[\s\S]*\}/); if (m) return JSON.parse(m[0]);
      } catch (e) { }
    }
    return null;
  }
  /* words → scene settings (English + Persian), works with no network */
  function parse(text) {
    var s = " " + String(text || "").toLowerCase() + " ", o = {};
    if (/night|midnight|شب/.test(s)) o.hour = 22; else if (/sunset|dusk|golden|غروب/.test(s)) o.hour = 17.7; else if (/sunrise|dawn|طلوع|صبح/.test(s)) o.hour = 6.6; else if (/\bday\b|noon|روز|ظهر/.test(s)) o.hour = 13;
    if (/rain|باران|بارون/.test(s)) o.weather = "rain"; else if (/snow|برف/.test(s)) o.weather = "snow"; else if (/fog|mist| مه |مه‌آلود/.test(s)) o.weather = "fog"; else if (/clear|sunny|صاف|آفتاب/.test(s)) o.weather = "clear";
    if (/taller|higher|بلندتر|بلند تر|مرتفع/.test(s)) o.grow = 1.3; else if (/shorter|lower|کوتاه/.test(s)) o.grow = .75;
    if (/villa|house|home|ویلا|خانه|خونه/.test(s)) o.world = "villa"; else if (/city|town|street|شهر|خیابان/.test(s)) o.world = "city";
    var m = /منهتن|manhattan/.test(s) ? "Times Square, Manhattan, New York" : /times square|تایمز/.test(s) ? "Times Square, New York" : /paris|پاریس/.test(s) ? "Champs-Élysées, Paris" : /tehran|تهران/.test(s) ? "Valiasr Square, Tehran" : /london|لندن/.test(s) ? "Trafalgar Square, London" : /dubai|دبی/.test(s) ? "Downtown Dubai" : /tokyo|توکیو/.test(s) ? "Shibuya, Tokyo" : /istanbul|استانبول/.test(s) ? "Taksim, Istanbul" : "";
    if (m) { o.world = "map"; o.place = m }
    return o;
  }

  /* ───────── 1 · 3D world ───────── */
  function glb(world) {
    var a = world.geo.a, n = a.length / 12, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), cl = new Float32Array(n * 3), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (var i = 0; i < n; i++) { var k = i * 12, x = a[k + 3], y = a[k + 4], z = a[k + 5], len = Math.hypot(x, y, z) || 1; for (var j = 0; j < 3; j++) { var v = a[k + j]; pos[i * 3 + j] = v; cl[i * 3 + j] = a[k + 6 + j]; if (v < lo[j]) lo[j] = v; if (v > hi[j]) hi[j] = v } nor[i * 3] = x / len; nor[i * 3 + 1] = y / len; nor[i * 3 + 2] = z / len; if (!(x || y || z)) nor[i * 3 + 1] = 1 }
    var bytes = pos.byteLength, js = { asset: { version: "2.0", generator: "Phraortes" }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0 }], meshes: [{ primitives: [{ attributes: { POSITION: 0, NORMAL: 1, COLOR_0: 2 }, material: 0 }] }], materials: [{ pbrMetallicRoughness: { metallicFactor: 0, roughnessFactor: .8 }, doubleSided: true }], buffers: [{ byteLength: bytes * 3 }], bufferViews: [0, 1, 2].map(function (i) { return { buffer: 0, byteOffset: i * bytes, byteLength: bytes, target: 34962 } }), accessors: [0, 1, 2].map(function (i) { var o = { bufferView: i, componentType: 5126, count: n, type: "VEC3" }; if (!i) { o.min = lo; o.max = hi } return o }) };
    var j8 = new TextEncoder().encode(JSON.stringify(js)), jl = j8.length + 3 & ~3, out = new ArrayBuffer(12 + 8 + jl + 8 + bytes * 3), dv = new DataView(out), u8 = new Uint8Array(out);
    [0x46546c67, 2, out.byteLength, jl, 0x4e4f534a].forEach(function (v, i) { dv.setUint32(i * 4, v, true) }); u8.fill(32, 20, 20 + jl); u8.set(j8, 20);
    var o = 20 + jl; dv.setUint32(o, bytes * 3, true); dv.setUint32(o + 4, 0x004e4942, true); o += 8;[pos, nor, cl].forEach(function (f) { u8.set(new Uint8Array(f.buffer), o); o += bytes });
    return new Blob([out], { type: "model/gltf-binary" });
  }
  function worldUI(start) {
    var t = T(), bd = shell(t.world, true), spec = Object.assign({ world: "city", place: "", tall: 1, hour: 17.6, weather: "clear" }, start || {});
    var cmdRow = row(bd), cmd = input(cmdRow, t.cmd);
    var st = stage(bd, 1.2, .5), cv = st.cv, status = el("div", "note"); bd.appendChild(status);
    var cam = { yaw: .7, pitch: .34, zoom: 1 }, mode = "orbit", t0 = performance.now(), me = gen, walk = { x: 0, z: 20, yaw: PI, pitch: .05 }, held = {}, loading = 0;
    try { scene = newScene(cv, 720, 864) } catch (e) { status.textContent = t.nogl; return }
    async function load() {
      var my = ++loading; status.textContent = t.loading;
      try { var w = await build(spec) } catch (e) { if (me === gen) status.textContent = t.maperr; return }
      if (me !== gen || my !== loading) return;
      scene.load(w); status.textContent = spec.world === "map" ? "© OpenStreetMap" : ""; cam.pitch = w.view.pitch; walk.x = w.spawn[0]; walk.z = w.spawn[1];
    }
    function camera(sec) {
      var w = scene.world, K = R();
      if (mode === "walk") { var cp = Math.cos(walk.pitch); return { eye: [walk.x, 1.7, walk.z], at: [walk.x + Math.sin(walk.yaw) * cp * 10, 1.7 + Math.sin(walk.pitch) * 10, walk.z + Math.cos(walk.yaw) * cp * 10], focus: [walk.x, 0, walk.z], radius: 55, fov: 1.05 } }
      if (mode === "fly") { var kinds = ["rise", "orbit", "street", "close", "top"], i = Math.floor(sec / 7) % 5; return K.shot(w, kinds[i], (sec % 7) / 7) }
      return K.orbit(w.view, cam.yaw, cam.pitch, w.view.dist * cam.zoom);
    }
    var last = 0, flyStart = 0;
    function frame(now) {
      if (me !== gen) return; raf = requestAnimationFrame(frame);
      var dt = Math.min(.05, (now - last) / 1000); last = now; if (!scene || !scene.world) return;
      if (mode === "walk") {
        var f = (held.f ? 1 : 0) - (held.b ? 1 : 0); walk.yaw += ((held.l ? 1 : 0) - (held.r ? 1 : 0)) * dt * 1.8;
        var nx = walk.x + Math.sin(walk.yaw) * f * dt * 9, nz = walk.z + Math.cos(walk.yaw) * f * dt * 9, lim = scene.world.reach; if (!scene.blocked(nx, nz, .5) && Math.abs(nx) < lim && Math.abs(nz) < lim) { walk.x = nx; walk.z = nz }
      }
      scene.hour = spec.hour; scene.weather = spec.weather; var sec = (now - t0) / 1000; scene.render(camera(mode === "fly" ? sec - flyStart : sec), sec);
    }
    var pts = {}, pinch = 0;
    cv.onpointerdown = function (e) { pts[e.pointerId] = [e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId); pinch = 0 };
    cv.onpointerup = cv.onpointercancel = function (e) { delete pts[e.pointerId]; pinch = 0 };
    cv.onpointermove = function (e) {
      var p = pts[e.pointerId]; if (!p) return; var dx = e.clientX - p[0], dy = e.clientY - p[1]; pts[e.pointerId] = [e.clientX, e.clientY];
      var ids = Object.keys(pts);
      if (ids.length > 1) { var a = pts[ids[0]], b = pts[ids[1]], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) cam.zoom = R()._.clamp(cam.zoom * pinch / d, .15, 2); pinch = d; return }
      if (mode === "walk") { walk.yaw += dx * .006; walk.pitch = R()._.clamp(walk.pitch - dy * .004, -.6, 1.2) } else if (mode === "orbit") { cam.yaw -= dx * .008; cam.pitch = R()._.clamp(cam.pitch + dy * .005, .03, 1.45) }
    };
    cv.onwheel = function (e) { e.preventDefault(); cam.zoom = R()._.clamp(cam.zoom * (e.deltaY > 0 ? 1.1 : .9), .15, 2) };
    var pad = row(bd, "pad"); pad.style.display = "none";
    [["l", "◀"], ["f", "▲"], ["b", "▼"], ["r", "▶"]].forEach(function (k) { var b = btn(pad, k[1], null); b.onpointerdown = function (e) { e.preventDefault(); held[k[0]] = 1 }; b.onpointerup = b.onpointerleave = b.onpointercancel = function () { held[k[0]] = 0 } });
    chips(bd, [["orbit", t.orbit], ["fly", t.fly], ["walk", t.walk]], "orbit", function (m) { mode = m; flyStart = (performance.now() - t0) / 1000; pad.style.display = m === "walk" ? "flex" : "none" });
    var slider = el("input"); slider.type = "range"; slider.min = 0; slider.max = 24; slider.step = .1; slider.value = spec.hour; slider.dir = "ltr"; slider.oninput = function () { spec.hour = +slider.value }; bd.appendChild(slider);
    var wx = el("div"); bd.appendChild(wx);
    function weatherChips() { wx.innerHTML = ""; chips(wx, [["clear", t.clear], ["rain", t.rain], ["snow", t.snow], ["fog", t.fog]], spec.weather, function (v) { spec.weather = v }) }
    weatherChips();
    var wr = el("div"); bd.appendChild(wr); var placeRow, place;
    chips(wr, [["city", t.city], ["villa", t.villa], ["map", t.place]], spec.world, function (v) { placeRow.style.display = v === "map" ? "flex" : "none"; spec.world = v; if (v !== "map" || spec.place) load() });
    placeRow = row(wr); place = input(placeRow, t.placeH); place.value = spec.place; btn(placeRow, t.go, function () { if (place.value.trim()) { spec.place = place.value.trim(); load() } }, "pri"); placeRow.style.display = spec.world === "map" ? "flex" : "none";
    async function apply() {
      var text = cmd.value.trim(); if (!text) return; var o = parse(text);
      if (!Object.keys(o).length) { status.textContent = t.loading; o = await ai('Turn the request into JSON only, using only the keys that change: {"world":"city|villa|map","place":"real place name for map","hour":0-24,"weather":"clear|rain|snow|fog","grow":1.3 for taller or 0.75 for shorter}', text) || {}; if (me !== gen) return; status.textContent = Object.keys(o).length ? "" : t.notun }
      var rebuild = false;
      if (o.hour != null && isFinite(o.hour)) slider.value = spec.hour = +o.hour;
      if (["clear", "rain", "snow", "fog"].indexOf(o.weather) > -1) { spec.weather = o.weather; weatherChips() }
      if (o.grow) { spec.tall = R()._.clamp(spec.tall * o.grow, .4, 3); rebuild = true }
      if (["city", "villa", "map"].indexOf(o.world) > -1 && (o.world !== spec.world || (o.place && o.place !== spec.place))) { spec.world = o.world; if (o.place) spec.place = place.value = String(o.place); rebuild = true }
      if (rebuild) load(); cmd.value = "";
    }
    btn(cmdRow, t.go, apply, "pri"); cmd.onkeydown = function (e) { if (e.key === "Enter") apply() };
    var ex = row(bd);
    btn(ex, t.photo, function () { if (!scene.world) return; cv.toBlob(function (b) { save(b, "phraortes-3d.png") }, "image/png") });
    var clip = btn(ex, t.clip, function () {
      if (!scene.world || recType() === null) { status.textContent = t.norec; return }
      mode = "fly"; flyStart = (performance.now() - t0) / 1000; clip.disabled = true; status.textContent = t.recording; var rec = recorder(cv);
      var to = setTimeout(function () { rec.stop().then(function (v) { clip.disabled = false; mode = "orbit"; status.textContent = t.done; var b = btn(ex, t.save, function () { save(v.blob, "phraortes-flight." + v.ext) }, "pri") }) }, 10000);
      cleanups.push(function () { clearTimeout(to) });
    });
    btn(ex, t.glb, function () { if (scene.world) save(glb(scene.world), "phraortes-world.glb") });
    btn(ex, t.share, function () {
      var url = location.origin + location.pathname + "#s3=" + btoa(unescape(encodeURIComponent(JSON.stringify(spec))));
      if (navigator.share) navigator.share({ url: url }).catch(function () { }); else navigator.clipboard.writeText(url).then(function () { status.textContent = t.copied }, function () { prompt(t.share, url) });
    });
    load(); raf = requestAnimationFrame(frame);
  }

  /* ───────── 2 · video maker ───────── */
  var SIZES = { "9:16": [720, 1280], "16:9": [1280, 720], "1:1": [960, 960] };
  function defaultPlan(q) {
    var o = parse(q.idea), h = o.hour != null ? o.hour : 17.6, w = o.weather || "clear", fa = /[\u0600-\u06ff]/.test(q.idea);
    var titles = [q.idea, "", "", "", "", ""];
    var shots = ["rise", "orbit", "street", "close", "top", "orbit"], n = Math.max(3, Math.round(q.len / 6));
    var sc = []; for (var i = 0; i < n; i++) sc.push({ shot: shots[i % shots.length], title: i === 0 ? titles[0] : i === n - 1 ? (fa ? "همین امروز" : "Start today") : "", hour: i > n / 2 && o.hour == null ? 21 : h, weather: w, sec: q.len / n });
    return { world: o.world || "city", place: o.place || "", scenes: sc };
  }
  function cleanPlan(p, q) {
    var base = defaultPlan(q); if (!p || !Array.isArray(p.scenes) || !p.scenes.length) return base;
    var sc = p.scenes.slice(0, 14).map(function (s) { return { shot: ["rise", "orbit", "street", "close", "top"].indexOf(s.shot) > -1 ? s.shot : "orbit", title: String(s.title || "").slice(0, 90), sub: String(s.sub || "").slice(0, 120), hour: isFinite(+s.hour) ? +s.hour : 17.6, weather: ["clear", "rain", "snow", "fog"].indexOf(s.weather) > -1 ? s.weather : "clear", sec: Math.max(2, Math.min(12, +s.sec || 5)) } });
    var sum = sc.reduce(function (a, s) { return a + s.sec }, 0); sc.forEach(function (s) { s.sec *= q.len / sum });
    return { world: ["city", "villa", "map"].indexOf(p.world) > -1 ? p.world : base.world, place: String(p.place || base.place), scenes: sc };
  }
  function planVideo(q) {
    return ai('You are a film director. Reply with JSON only: {"world":"city|villa|map","place":"real place if world is map","scenes":[{"shot":"rise|orbit|street|close|top","title":"short on-screen headline","sub":"one short supporting line","hour":0-24,"weather":"clear|rain|snow|fog","sec":number}]}. Write titles in the language of the request. Tell a small story with a hook first and a call to action last. Total length ' + q.len + " seconds.", q.idea).then(function (p) { return cleanPlan(p, q) });
  }
  /* music and effects are synthesised, so they are free to use anywhere */
  function soundtrack(ac, dest, q, plan) {
    var t = ac.currentTime + .1, len = q.len, master = ac.createGain(); master.gain.value = q.voice ? .35 : .7; master.connect(dest);
    master.gain.setValueAtTime(master.gain.value, t + len - 2); master.gain.linearRampToValueAtTime(0, t + len);
    function note(f, at, dur, vol, type) { var o = ac.createOscillator(), g = ac.createGain(); o.type = type || "sine"; o.frequency.value = f; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + Math.min(.4, dur / 3)); g.gain.exponentialRampToValueAtTime(.001, at + dur); o.connect(g); g.connect(master); o.start(at); o.stop(at + dur + .1) }
    var nb = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = nb.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    function noise(at, dur, vol, f0, f1) { var s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nb; s.loop = true; f.type = "bandpass"; f.frequency.setValueAtTime(f0, at); f.frequency.exponentialRampToValueAtTime(f1, at + dur); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + dur * .5); g.gain.linearRampToValueAtTime(0, at + dur); s.connect(f); f.connect(g); g.connect(master); s.start(at); s.stop(at + dur) }
    if (q.music) {
      var chords = [[220, 261.6, 329.6], [174.6, 220, 261.6], [261.6, 329.6, 392], [196, 246.9, 293.7]], bar = 2.4;
      for (var b = 0; b * bar < len; b++) {
        var c = chords[b % 4], at = t + b * bar; c.forEach(function (f) { note(f, at, bar * 1.15, .07, "triangle") }); note(c[0] / 2, at, bar, .16);
        for (var k = 0; k < 8; k++) { note(c[k % 3] * 2, at + k * bar / 8, .35, .035); if (k % 4 === 0) { var o = ac.createOscillator(), g = ac.createGain(), a = at + k * bar / 8; o.frequency.setValueAtTime(130, a); o.frequency.exponentialRampToValueAtTime(45, a + .18); g.gain.setValueAtTime(.35, a); g.gain.exponentialRampToValueAtTime(.001, a + .22); o.connect(g); g.connect(master); o.start(a); o.stop(a + .25) } else if (k % 2 === 0) noise(at + k * bar / 8, .09, .06, 7000, 9000) }
      }
      var at2 = t; plan.scenes.forEach(function (s, i) { if (i) noise(at2 - .35, .7, .22, 300, 4000); if (s.weather === "rain") noise(at2, s.sec, .09, 2500, 3000); at2 += s.sec });
    }
    if (q.voice) { var v = ac.createBufferSource(); v.buffer = q.voice; v.connect(dest); v.start(t); cleanups.push(function () { try { v.stop() } catch (e) { } }) }
  }
  function cover(g, img, w, h, zoom, px, py) { var iw = img.videoWidth || img.naturalWidth, ih = img.videoHeight || img.naturalHeight; if (!iw) return; var k = Math.max(w / iw, h / ih) * zoom, dw = iw * k, dh = ih * k; g.drawImage(img, (w - dw) * (.5 + px), (h - dh) * (.5 + py), dw, dh) }
  function wrapText(g, text, max) { var words = String(text).split(/\s+/), lines = [""]; words.forEach(function (w) { var l = lines[lines.length - 1], n = l ? l + " " + w : w; if (g.measureText(n).width > max && l) lines.push(w); else lines[lines.length - 1] = n }); return lines.slice(0, 4) }
  function titles(g, s, u, w, h, style) {
    if (!s.title) return; var a = Math.min(1, u * s.sec / .6, (1 - u) * s.sec / .45), y = (1 - Math.min(1, u * s.sec / .7)), base = Math.min(w, h), size = Math.round(base * (style === "motion" ? .095 : .07));
    g.save(); g.globalAlpha = Math.max(0, a); g.textAlign = "center"; g.direction = /[\u0600-\u06ff]/.test(s.title) ? "rtl" : "ltr"; g.font = "800 " + size + "px 'Vazirmatn','Inter Tight',system-ui,sans-serif";
    var lines = wrapText(g, s.title, w * .86), top = (style === "motion" ? h * .46 - lines.length * size * .6 : h * .74) + y * y * size;
    if (style !== "motion") { var gr = g.createLinearGradient(0, top - size * 2, 0, h); gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(1, "rgba(0,0,0,.68)"); g.fillStyle = gr; g.fillRect(0, top - size * 2, w, h - top + size * 2) }
    g.shadowColor = "rgba(0,0,0,.6)"; g.shadowBlur = size * .25; g.fillStyle = "#fff"; lines.forEach(function (l, i) { g.fillText(l, w / 2, top + i * size * 1.25) });
    if (s.sub) { g.font = "500 " + Math.round(size * .5) + "px 'Vazirmatn','Inter Tight',system-ui,sans-serif"; g.fillStyle = "#ffd9a0"; wrapText(g, s.sub, w * .82).forEach(function (l, i) { g.fillText(l, w / 2, top + lines.length * size * 1.25 + i * size * .68) }) }
    g.restore();
  }
  function motionBg(g, sec, i, w, h) {
    var hues = [255, 14, 165, 320, 38, 205], hu = hues[i % hues.length], gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, "hsl(" + hu + ",70%,18%)"); gr.addColorStop(1, "hsl(" + (hu + 50) + ",75%,8%)"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.save(); g.globalCompositeOperation = "lighter";
    for (var k = 0; k < 14; k++) { var x = (Math.sin(k * 7.1 + sec * .35) * .5 + .5) * w, y = (Math.cos(k * 3.7 + sec * .27) * .5 + .5) * h, r = Math.min(w, h) * (.08 + (k % 5) * .05), rg = g.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, "hsla(" + (hu + k * 17) + ",90%,62%,.32)"); rg.addColorStop(1, "hsla(" + hu + ",90%,60%,0)"); g.fillStyle = rg; g.fillRect(x - r, y - r, r * 2, r * 2) }
    g.strokeStyle = "rgba(255,255,255,.13)"; g.lineWidth = 2; for (k = 0; k < 4; k++) { g.beginPath(); g.arc(w / 2, h * .46, Math.min(w, h) * (.22 + k * .12), sec * (.3 + k * .1) + k, sec * (.3 + k * .1) + k + 2.2); g.stroke() }
    g.restore();
  }
  function videoUI() {
    var t = T(), bd = shell(t.video, true), q = { idea: "", media: [], voice: null, ratio: "9:16", len: 30, style: "3d", music: true }, me = gen;
    bd.appendChild(el("h4", null, t.idea)); var idea = input(row(bd), t.ideaPh);
    bd.appendChild(el("h4", null, t.media)); var files = el("input"); files.type = "file"; files.accept = "image/*,video/*"; files.multiple = true; bd.appendChild(files);
    bd.appendChild(el("h4", null, t.voice)); var vf = el("input"); vf.type = "file"; vf.accept = "audio/*"; bd.appendChild(vf);
    var note = el("div", "note");
    btn(row(bd), t.next, function () {
      q.idea = idea.value.trim(); if (!q.idea) { idea.focus(); return }
      q.media = Array.prototype.slice.call(files.files || [], 0, 12); q.voiceFile = vf.files && vf.files[0]; ask();
    }, "pri");
    function ask() {
      var bd = shell(t.video, true); if (q.media.length) q.style = "photo";
      bd.appendChild(el("h4", null, t.style)); chips(bd, [["3d", t.st3d], ["motion", t.stmo], ["toon", t.sttoon], ["photo", t.stph]], q.style, function (v) { q.style = v });
      bd.appendChild(el("h4", null, t.size)); chips(bd, [["9:16", "9:16"], ["16:9", "16:9"], ["1:1", "1:1"]], q.ratio, function (v) { q.ratio = v });
      bd.appendChild(el("h4", null, t.len)); chips(bd, [[15, "15s"], [30, "30s"], [45, "45s"], [60, "60s"]], q.len, function (v) { q.len = v });
      bd.appendChild(el("h4", null, t.sound)); chips(bd, [[true, t.music], [false, t.silent]], q.music, function (v) { q.music = v });
      var msg = el("div", "note");
      btn(row(bd), t.make, function () {
        if (q.style === "photo" && !q.media.length) { msg.textContent = t.needph; return }
        if (recType() === null) { msg.textContent = t.norec; return }
        var ac = new (W.AudioContext || W.webkitAudioContext)(); ac.resume(); make(ac);
      }, "pri"); bd.appendChild(msg);
    }
    async function make(ac) {
      var bd = shell(t.video, true), me = gen, size = SIZES[q.ratio], w = size[0], h = size[1];
      cleanups.push(function () { ac.close() });
      var msg = el("div", "note", t.planning); bd.appendChild(msg);
      var plan = await planVideo(q); if (me !== gen) return;
      var media = [];
      for (var i = 0; i < q.media.length; i++) {
        try { media.push(await new Promise(function (res, rej) { var f = q.media[i], u = URL.createObjectURL(f); if (/^video/.test(f.type)) { var v = el("video"); v.muted = true; v.playsInline = true; v.loop = true; v.preload = "auto"; v.onloadeddata = function () { res(v) }; v.onerror = rej; v.src = u; v.load() } else { var im = new Image(); im.onload = function () { res(im) }; im.onerror = rej; im.src = u } setTimeout(rej, 15000) })) } catch (e) { }
      }
      if (q.voiceFile) { try { q.voice = await ac.decodeAudioData(await q.voiceFile.arrayBuffer()) } catch (e) { } }
      if (me !== gen) return;
      var need3d = q.style === "3d" || q.style === "toon", gl = el("canvas");
      if (need3d) {
        msg.textContent = t.loading;
        try { scene = newScene(gl, w, h) } catch (e) { msg.textContent = t.nogl; return }
        var world; try { world = await build(plan) } catch (e) { plan.world = "city"; world = R().cityWorld({}) }
        if (me !== gen) return; scene.load(world);
      }
      var st = stage(bd, h / w, .62), cv = st.cv; cv.width = w; cv.height = h; var g = cv.getContext("2d");
      var bar = el("progress"); bar.max = q.len; bd.appendChild(bar); msg.textContent = t.recording; bd.appendChild(msg);
      var dest = ac.createMediaStreamDestination(), lock = null; try { lock = await navigator.wakeLock.request("screen"); cleanups.push(function () { lock.release() }) } catch (e) { }
      function draw(sec) {
        var i = 0, start = 0; while (i < plan.scenes.length - 1 && sec >= start + plan.scenes[i].sec) start += plan.scenes[i++].sec;
        var s = plan.scenes[i], u = Math.min(1, (sec - start) / s.sec), m = media.length ? media[i % media.length] : null;
        g.fillStyle = "#000"; g.fillRect(0, 0, w, h);
        media.forEach(function (x) { if (x.play && x !== m && !x.paused) x.pause() }); if (m && m.play && m.paused) m.play().catch(function () { });
        if (need3d && !(m && i % 2 === 1)) { scene.hour = s.hour; scene.weather = s.weather; var cam = R().shot(scene.world, s.shot, u); cam.toon = q.style === "toon"; scene.render(cam, sec); g.drawImage(gl, 0, 0, w, h) }
        else if (m) cover(g, m, w, h, 1.04 + (i % 2 ? 1 - u : u) * .14, (i % 3 - 1) * .12 * (u - .5), (i % 2 ? .1 : -.1) * (u - .5));
        else motionBg(g, sec, i, w, h);
        titles(g, s, u, w, h, q.style);
        var fade = Math.max(1 - (sec - start) / .35, (i === plan.scenes.length - 1 ? (sec - q.len + .8) / .8 : 0)); if (fade > 0) { g.fillStyle = "rgba(0,0,0," + Math.min(1, fade) + ")"; g.fillRect(0, 0, w, h) }
      }
      draw(.4);
      var rec = recorder(cv, dest); soundtrack(ac, dest, q, plan);
      var t0 = performance.now(), hidden = false;
      var vis = function () { if (D.hidden) hidden = true }; D.addEventListener("visibilitychange", vis); cleanups.push(function () { D.removeEventListener("visibilitychange", vis) });
      var cancel = btn(row(bd), t.cancel, videoUI);
      (function frame() {
        if (me !== gen) return; var sec = (performance.now() - t0) / 1000;
        if (sec < q.len) { draw(sec); bar.value = sec; raf = requestAnimationFrame(frame); return }
        rec.stop().then(function (v) {
          if (me !== gen) return; cancel.parentNode.remove(); bar.remove(); msg.textContent = t.done + (hidden ? " ⚠︎" : ""); media.forEach(function (x) { if (x.pause) x.pause() });
          var pv = el("video"); pv.controls = true; pv.playsInline = true; pv.src = URL.createObjectURL(v.blob); pv.style.cssText = "width:100%;border-radius:18px"; st.box.innerHTML = ""; st.box.appendChild(pv);
          var r = row(bd); btn(r, t.save, function () { save(v.blob, "phraortes-video." + v.ext) }, "pri"); btn(r, t.again, videoUI);
        });
      })();
    }
  }

  /* ───────── 3 · games ───────── */
  function gameUI() {
    var t = T(), bd = shell(t.game, true), type = "drive", inp = input(row(bd), t.gamePh);
    chips(bd, [["drive", t.drive], ["explore", t.explore], ["shoot", t.shoot]], type, function (v) { type = v });
    btn(row(bd), t.play, function () {
      var text = inp.value, o = parse(text);
      if (/race|driv|car|ماشین|رانندگی|مسابقه/i.test(text)) type = "drive"; else if (/shoot|drone|gun|تیر|شلیک|پهپاد/i.test(text)) type = "shoot"; else if (/explor|walk|collect|گشت|قدم|جمع/i.test(text)) type = "explore";
      play(type, Object.assign({ world: "city", place: "", hour: 17.6, weather: "clear", tall: 1 }, o));
    }, "pri");
  }
  function project(m, p) { var x = m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], y = m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]; return w > 0 ? [x / w * .5 + .5, .5 - y / w * .5] : null }
  async function play(type, spec) {
    var t = T(), bd = shell(t[type], true), me = gen, hud = el("div", "note", t.loading); bd.appendChild(hud);
    var st = stage(bd, 1.25, .62), cv = st.cv, over = el("canvas", "ov"); over.width = 720; over.height = 900; st.box.appendChild(over); var og = over.getContext("2d");
    try { scene = newScene(cv, 720, 900) } catch (e) { hud.textContent = t.nogl; return }
    var world; try { world = await build(spec) } catch (e) { world = R().cityWorld({}) }
    if (me !== gen) return; scene.load(world); scene.hour = spec.hour; scene.weather = spec.weather;
    var held = {}, me_ = { x: world.spawn[0], z: world.spawn[1], yaw: PI, v: 0 }, score = 0, left = 90, done = false, pitch = .02, items = [], shots = [], VP = null;
    var lim = world.villa ? 30 : Math.min(world.reach - 5, 120);
    function place(y) { for (var k = 0; k < 60; k++) { var p; if (world.lanes.length && type === "drive") { var l = world.lanes[Math.random() * world.lanes.length | 0], f = Math.random(), a = l[0], b = l[1] || l[0]; p = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f] } else p = [(Math.random() * 2 - 1) * lim, (Math.random() * 2 - 1) * lim]; if (Math.abs(p[0]) <= lim && Math.abs(p[1]) <= lim && !scene.blocked(p[0], p[1], 1.5)) return [p[0], y, p[1]] } return [me_.x + 6, y, me_.z - 10] }
    if (type === "shoot") for (var i = 0; i < 12; i++) items.push({ c: [me_.x + (Math.random() * 2 - 1) * 25, 4 + Math.random() * 9, me_.z - 8 - Math.random() * 35], p: i });
    else for (i = 0; i < 12; i++) items.push({ c: place(1.1), p: i });
    var total = items.length;
    function end(msg) { done = true; hud.textContent = msg + " — " + t.score + " " + score + "/" + total; var r = row(bd); btn(r, t.replay, function () { play(type, spec) }, "pri") }
    var kd = function (e) { var k = { ArrowUp: "f", ArrowDown: "b", ArrowLeft: "l", ArrowRight: "r" }[e.key]; if (k) { held[k] = e.type === "keydown"; e.preventDefault() } };
    W.addEventListener("keydown", kd); W.addEventListener("keyup", kd); cleanups.push(function () { W.removeEventListener("keydown", kd); W.removeEventListener("keyup", kd) });
    var drag = null;
    over.style.touchAction = "none";
    over.onpointerdown = function (e) {
      drag = [e.clientX, e.clientY, e.clientX, e.clientY];
      if (type !== "shoot" || done || !VP) return; var b = over.getBoundingClientRect(), x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height;
      shots.push({ x: x, y: y, t: .15 });
      for (var i = 0; i < items.length; i++) { var q = items[i].pos && project(VP, items[i].pos); if (q && Math.hypot(q[0] - x, (q[1] - y) * 1.25) < .075) { items.splice(i, 1); score++; break } }
    };
    over.onpointermove = function (e) { if (!drag || type === "drive") return; me_.yaw -= (e.clientX - drag[0]) * .005; if (type === "shoot") pitch = R()._.clamp(pitch + (e.clientY - drag[1]) * -.003, -.2, .7); else pitch = R()._.clamp(pitch + (e.clientY - drag[1]) * -.003, -.4, .6); drag[0] = e.clientX; drag[1] = e.clientY };
    over.onpointerup = over.onpointercancel = function () { drag = null };
    var pad = row(bd, "pad");
    [["l", "◀"], ["f", "▲"], ["b", "▼"], ["r", "▶"]].forEach(function (k) { var b = btn(pad, k[1], null); b.onpointerdown = function (e) { e.preventDefault(); held[k[0]] = 1 }; b.onpointerup = b.onpointerleave = b.onpointercancel = function () { held[k[0]] = 0 } });
    if (type === "shoot") bd.appendChild(el("div", "note", t.hint));
    var last = performance.now(), sec = 0, clock = performance.now();
    function frame(now) {
      if (me !== gen) return; raf = requestAnimationFrame(frame);
      var dt = Math.min(.05, (now - last) / 1000); last = now; sec += dt; var real = D.hidden ? 0 : Math.min(.5, Math.max(0, (now - clock) / 1000)); clock = now;
      var steer = (held.l ? 1 : 0) - (held.r ? 1 : 0), gas = (held.f ? 1 : 0) - (held.b ? 1 : 0), nx, nz;
      if (!done) {
        left -= real;
        if (type === "drive") { me_.v += gas * 16 * dt; me_.v *= Math.pow(gas ? .7 : .35, dt); me_.v = R()._.clamp(me_.v, -8, 24); me_.yaw += steer * dt * 1.9 * R()._.clamp(me_.v / 8, -1, 1) } else { me_.v = gas * 8; me_.yaw += steer * dt * 1.8 }
        nx = me_.x + Math.sin(me_.yaw) * me_.v * dt; nz = me_.z + Math.cos(me_.yaw) * me_.v * dt;
        if (!scene.blocked(nx, nz, type === "drive" ? 1.3 : .5) && Math.abs(nx) < world.reach && Math.abs(nz) < world.reach) { me_.x = nx; me_.z = nz } else me_.v *= -.25;
      }
      var fx = Math.sin(me_.yaw), fz = Math.cos(me_.yaw), cam, gems = [], drones = [];
      if (type === "drive") { scene.extra.car = [[me_.x, 0, me_.z, me_.yaw, 1, 1, 1, 0, .75, .02, .02]]; cam = { eye: [me_.x - fx * 8.5, 3.6, me_.z - fz * 8.5], at: [me_.x + fx * 5, 1.1, me_.z + fz * 5], focus: [me_.x, 0, me_.z], radius: 55, fov: 1.05 } }
      else { scene.extra.car = []; var cp = Math.cos(pitch); cam = { eye: [me_.x, 1.7, me_.z], at: [me_.x + fx * cp * 10, 1.7 + Math.sin(pitch + (type === "shoot" ? .22 : 0)) * 10, me_.z + fz * cp * 10], focus: [me_.x, 0, me_.z], radius: 55, fov: 1.1 } }
      items.forEach(function (it) {
        if (type === "shoot") { it.pos = [it.c[0] + Math.sin(sec * .9 + it.p) * 4, it.c[1] + Math.sin(sec * 1.7 + it.p * 2), it.c[2] + Math.cos(sec * .7 + it.p) * 4]; drones.push([it.pos[0], it.pos[1], it.pos[2], sec + it.p, 1.3, 1.3, 1.3, 0, 1, 1, 1]) }
        else gems.push([it.c[0], it.c[1] + Math.sin(sec * 2 + it.p) * .2, it.c[2], sec * 2, 1.4, 1.4, 1.4, 0, 1, .8, .2]);
      });
      if (type !== "shoot" && !done) for (var i = items.length - 1; i >= 0; i--) if (Math.hypot(items[i].c[0] - me_.x, items[i].c[2] - me_.z) < 2.4) { items.splice(i, 1); score++ }
      scene.extra.gem = gems; scene.extra.drone = drones; VP = scene.render(cam, sec);
      og.clearRect(0, 0, 720, 900);
      if (type === "shoot") { og.strokeStyle = "#ffd76a"; og.lineWidth = 4; shots = shots.filter(function (s) { s.t -= dt; og.beginPath(); og.moveTo(360, 900); og.lineTo(s.x * 720, s.y * 900); og.stroke(); return s.t > 0 }) }
      if (type !== "shoot" && items.length) { var near = items.reduce(function (a, b) { return Math.hypot(a.c[0] - me_.x, a.c[2] - me_.z) < Math.hypot(b.c[0] - me_.x, b.c[2] - me_.z) ? a : b }); var ang = Math.atan2(near.c[0] - me_.x, near.c[2] - me_.z) - me_.yaw; og.save(); og.translate(360, 70); og.rotate(-ang); og.fillStyle = "#ffd76a"; og.beginPath(); og.moveTo(0, -34); og.lineTo(22, 20); og.lineTo(0, 8); og.lineTo(-22, 20); og.fill(); og.restore() }
      dbg.game = { x: me_.x, z: me_.z, score: score, items: items, VP: VP, left: left };
      if (!done) { hud.textContent = t.score + " " + score + "/" + total + "  ·  " + t.time + " " + Math.max(0, Math.ceil(left)); if (!items.length) end(t.win); else if (left <= 0) end(t.over) }
    }
    raf = requestAnimationFrame(frame);
  }

  /* ───────── entry ───────── */
  var dbg = {};
  W.PHR_STUDIO = { dbg: dbg, open: home, close: close, world: worldUI, video: videoUI, game: gameUI, _: { parse: parse, glb: glb, defaultPlan: defaultPlan, cleanPlan: cleanPlan, play: play } };
  function boot() { var m = /^#s3=([A-Za-z0-9+/=]+)$/.exec(location.hash || ""); if (!m) return; try { history.replaceState(null, "", location.pathname + location.search); var o = JSON.parse(decodeURIComponent(escape(atob(m[1])))); worldUI({ world: ["city", "villa", "map"].indexOf(o.world) > -1 ? o.world : "city", place: String(o.place || "").slice(0, 120), tall: +o.tall || 1, hour: +o.hour || 0, weather: ["clear", "rain", "snow", "fog"].indexOf(o.weather) > -1 ? o.weather : "clear" }) } catch (e) { home() } }
  function tile() {
    var g = D.querySelector("#tools-menu .tools-grid"); if (!g) return false; if (g.querySelector("[data-s3]")) return true;
    var d = el("div", "tool-tile"); d.setAttribute("data-s3", "1"); d.style.setProperty("--tile-color", "#7c8cff");
    d.innerHTML = '<i class="tt-ic"><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9"/></svg></i><span class="tt-n">3D Studio</span><small class="tt-s">Worlds, video maker, games</small>';
    d.addEventListener("click", function () { try { W.closeAllDropMenus() } catch (e) { } home() });
    g.insertBefore(d, g.firstChild); return true;
  }
  var tries = 0, iv = setInterval(function () { if (tile() || ++tries > 30) clearInterval(iv) }, 500);
  W.addEventListener("hashchange", boot); boot();
})();
