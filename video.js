/* Phraortes — Video Studio (video.js)
   Describe a video → the AI writes a storyboard → a built-in cinematic engine renders it
   (procedural worlds, kinetic type, camera moves, transitions, grain, generative score) → recorded on-device to MP4/WebM.
   Works with no image quota: every scene has a procedural backdrop; AI photos are optional.
   Public: window.PHR_VIDEO = { open(prompt,auto), fromChat(aiId,txt), engine } */
(function () {
  "use strict";
  var W = window, D = document;
  var LS = function (k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v) } catch (e) { } return null };
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] }) }
  function cl(x, a, b) { return x < a ? a : x > b ? b : x }
  function seg(t, a, b) { return cl((t - a) / (b - a), 0, 1) }
  function ez(t) { return t * t * (3 - 2 * t) }
  function eo(t) { return 1 - Math.pow(1 - t, 3) }
  function eio(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2 }
  function mx(a, b, t) { return a + (b - a) * t }
  function RS(s) { var x = (s | 0) % 2147483647; if (x <= 0) x += 2147483646; return function () { x = x * 16807 % 2147483647; return (x - 1) / 2147483646 } }
  function hash(x, y) { var h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h) }
  function vn(x, y) { var ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy), a = hash(ix, iy), b = hash(ix + 1, iy), c = hash(ix, iy + 1), d = hash(ix + 1, iy + 1); return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy }
  function fbm(x, y, o) { var s = 0, a = .5, t = 0; for (var i = 0; i < o; i++) { s += vn(x, y) * a; t += a; x = x * 2.03 + 17.1; y = y * 2.03 + 9.7; a *= .5 } return s / t }
  function h2r(h) { h = String(h || "").replace("#", ""); if (h.length === 3) h = h.replace(/./g, "$&$&"); var n = parseInt(h, 16); return isNaN(n) ? [0, 0, 0] : [(n >> 16) & 255, (n >> 8) & 255, n & 255] }
  function rgb(c, a) { return "rgba(" + (c[0] | 0) + "," + (c[1] | 0) + "," + (c[2] | 0) + "," + (a == null ? 1 : a) + ")" }
  function mixc(a, b, t) { return [mx(a[0], b[0], t), mx(a[1], b[1], t), mx(a[2], b[2], t)] }
  function mk(w, h) { var c = D.createElement("canvas"); c.width = Math.max(2, Math.round(w)); c.height = Math.max(2, Math.round(h)); return c }
  var isRTL = function (s) { return /[֐-ࣿיִ-﷿ﹰ-﻿]/.test(s || "") };

  /* ───────────── Styles ───────────── */
  var STYLES = {
    world: { n: "3D cinematic", pal: ["#0a0e16", "#3f6fa8", "#ffc98a"], bg: ["world", "world", "world", "world"], mood: "epic" },
    real: { n: "Photoreal", pal: ["#0a0f1a", "#3a6a8a", "#ffcf8a"], bg: ["land", "land", "land", "land"], mood: "calm" },
    cinematic: { n: "Cinematic", pal: ["#0b0a1f", "#6a3fa0", "#ffb067"], bg: ["land", "land", "land", "land"], mood: "epic" },
    tech: { n: "Tech · AI", pal: ["#04050f", "#4a5fe0", "#e8c468"], bg: ["cosmos", "bokeh", "grid", "cosmos"], mood: "calm" },
    nature: { n: "Nature", pal: ["#06141a", "#1f7a8c", "#ffd9a0"], bg: ["land", "land", "land", "land"], mood: "calm" },
    neon: { n: "Neon city", pal: ["#07061a", "#d0407e", "#5fe0ff"], bg: ["bokeh", "city", "bokeh", "grid"], mood: "tense" },
    minimal: { n: "Minimal", pal: ["#0c0c10", "#5a5a6a", "#f2efe6"], bg: ["gradient", "gradient", "gradient", "gradient"], mood: "bright" }
  };
  var WORLDS = ["street", "park", "manhattan", "downtown", "tower"], SHOTS3 = ["crane", "dolly", "orbit", "low", "reveal", "aerial", "follow", "closeup"], TIMES = ["day", "dusk", "night"], ACTS = ["idle", "walk", "run", "talk", "wave", "phone", "dance", "sit", "look", "laugh", "smile"];
  var BGS = ["land", "world", "cosmos", "city", "ocean", "aurora", "grid", "gradient", "seascape", "mountains", "bokeh", "sky", "forest", "image"];
  var CAMS = ["push", "pull", "panl", "panr", "drift"], TXS = ["fade", "zoom", "wipe", "flash"], FXS = ["stars", "dust", "snow", "embers", "rain", "mist", "none"], MOODS = ["calm", "epic", "tense", "bright"];
  var FONT = "'Space Grotesk','Vazirmatn','SF Pro Display',-apple-system,system-ui,'Segoe UI',Tahoma,sans-serif";
  var SIZES = { "9:16": [720, 1280], "16:9": [1280, 720], "1:1": [960, 960] };


  /* ───────────── Story → 3D land (World Lab) ───────────── */
  var LANDSTYLES = { cinematic: 1, real: 1, nature: 1 }, LBIOMES = ["island", "alpine", "desert", "forest", "jungle", "tundra", "canyon", "volcano", "alien", "farmland"], LSTR = ["pyramid", "temple", "castle", "village", "windmill", "lighthouse", "ruins", "city", "ship", "hut", "camp", "obelisk", "tower", "dock"], LWEA = ["clear", "sunny", "cloudy", "fog", "rain", "storm", "snow"], LSHOT = ["orbit", "fly", "push", "crane", "static"];
  var KW_BIOME = [[/volcan|lava|eruption|آتشفشان|گدازه/, "volcano"], [/alien|exoplanet|other planet|space colony|mars\b|سیاره|فضایی|مریخ/, "alien"], [/desert|dune|sahara|sand sea|egypt|pharaoh|nomad|camel|بیابان|صحرا|کویر|مصر|شتر|فرعون/, "desert"], [/canyon|gorge|mesa|wild west|cowboy|گردنه|دره سرخ|وسترن/, "canyon"], [/arctic|polar|tundra|iceberg|glacier|snowfield|north pole|یخ|قطب|یخچال/, "tundra"], [/jungle|rainforest|amazon|tropical forest|جنگل بارانی|آمازون/, "jungle"], [/island|beach|tropical|ocean|\bsea\b|shore|coast|pirate|sail|lighthouse|harbor|harbour|دریا|ساحل|جزیره|اقیانوس|فانوس|دزد دریایی|بندر/, "island"], [/mountain|alps|alpine|peak|summit|climb|snow-?capped|himalaya|کوه|قله|کوهستان|کوهنورد|هیمالیا/, "alpine"], [/farm|field|harvest|village|countryside|meadow|wheat|مزرعه|روستا|دشت|کشاورز|مرتع/, "farmland"], [/forest|woods|woodland|tree|fairy|jungle|جنگل|درخت/, "forest"]];
  var KW_STR = [[/pyramid|pharaoh|sphinx|egypt|اهرام|هرم|فرعون|مصر/, "pyramid"], [/temple|parthenon|acropolis|greek|athens|god|معبد|یونان|آتن/, "temple"], [/castle|palace|kingdom|medieval|knight|king|queen|dragon|قلعه|کاخ|شوالیه|پادشاه|اژدها|قرون وسطی/, "castle"], [/lighthouse|فانوس|دریانورد/, "lighthouse"], [/windmill|آسیاب/, "windmill"], [/ruin|ancient|lost city|abandoned|collapse|خراب|ویران|باستان|متروک/, "ruins"], [/skyscraper|skyline|metropolis|downtown|manhattan|futur(e|istic) city|cyber|city|town square|شهر|آسمان‌?خراش|برج‌ها|آینده/, "city"], [/village|farm|hamlet|cottage|houses|روستا|مزرعه|خانه‌ها|کلبه‌ها/, "village"], [/ship|boat|pirate|galleon|voyage|sailor|کشتی|قایق|دزد دریایی|ملوان|دریانورد/, "ship"], [/camp|tent|campfire|bonfire|nomad|کمپ|چادر|آتش|کوچ/, "camp"], [/hut|cabin|shack|کلبه|کوخ/, "hut"], [/obelisk|ستون/, "obelisk"], [/watchtower|tower|برج دیده‌بانی|برج/, "tower"], [/dock|pier|port|اسکله|بندر/, "dock"]];
  var KW_TIME = [[/midnight|night|moonlit|stars|dark|شب|نیمه.?شب|ستاره|مهتاب|تاریک/, 22.5], [/sunset|dusk|golden hour|evening|غروب|عصر|شامگاه/, 18.2], [/sunrise|dawn|daybreak|first light|طلوع|سپیده|سحر/, 6.4], [/noon|midday|ظهر/, 12.5], [/morning|صبح/, 9], [/afternoon|بعدازظهر/, 15.5]];
  var KW_WEA = [[/thunder|storm|hurricane|tempest|lightning|طوفان|رعد|صاعقه|توفان/, "storm"], [/rain|drizzle|wet|باران|بارش/, "rain"], [/snow|blizzard|winter|برف|زمستان|کولاک/, "snow"], [/fog|mist|haze|مه|غبار/, "fog"], [/cloud|overcast|gloomy|ابری|ابر/, "cloudy"], [/sunny|clear sky|bright day|آفتابی|صاف/, "sunny"]];
  function kwFirst(tab, t) { for (var i = 0; i < tab.length; i++) if (tab[i][0].test(t)) return tab[i][1]; return null }
  function kwAll(tab, t) { var o = []; tab.forEach(function (p) { if (p[0].test(t) && o.indexOf(p[1]) < 0) o.push(p[1]) }); return o }
  function hash32(t) { var h = 2166136261; t = String(t); for (var i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619) } return h >>> 0 }
  function kwLand(text) { var t = String(text || "").toLowerCase(); return { biome: kwFirst(KW_BIOME, t), structs: kwAll(KW_STR, t), time: kwFirst(KW_TIME, t), weather: kwFirst(KW_WEA, t), close: /close.?up|portrait|detail|نزدیک|جزئیات/.test(t), aerial: /aerial|drone|bird.?s.?eye|from above|from the sky|هوایی|پهپاد|از بالا/.test(t), low: /\blow\b|from below|ground level|پایین|از پایین/.test(t) } }
  function structsFor(kw, bio) { var l = kw.structs.slice(); if (bio === "desert" && l.indexOf("pyramid") < 0 && /egypt|pharaoh|اهرام|مصر|فرعون/.test("")) l.unshift("pyramid"); return l.slice(0, 3) }
  var BIOME_DEFAULT_STR = { island: ["lighthouse"], alpine: ["castle"], desert: ["pyramid"], forest: ["windmill"], jungle: ["ruins"], tundra: ["camp"], canyon: ["camp"], volcano: [], alien: [], farmland: ["village", "windmill"] };
  function landBase(prompt, js) {
    var kw = kwLand(prompt + " " + (js && js.title || "")), jl = js && js.land || {}, bio = LBIOMES.indexOf(jl.biome) >= 0 ? jl.biome : (kw.biome || (kw.structs.indexOf("pyramid") >= 0 ? "desert" : kw.structs.indexOf("castle") >= 0 ? "alpine" : kw.structs.indexOf("lighthouse") >= 0 || kw.structs.indexOf("ship") >= 0 || kw.structs.indexOf("dock") >= 0 ? "island" : kw.structs.indexOf("city") >= 0 ? "island" : "alpine"));
    var st = (jl.structures || []).map(function (x) { x = String(x).toLowerCase(); return LSTR.indexOf(x) >= 0 ? x : null }).filter(Boolean); if (!st.length) st = kw.structs.slice(); if (st.indexOf("lighthouse") >= 0) st = st.filter(function (x) { return x !== "tower" }); if (!st.length && !(js && js.land)) st = (BIOME_DEFAULT_STR[bio] || []).slice(0, 1); if (bio === "desert" && /egypt|pharaoh|pyramid|اهرام|مصر|فرعون/i.test(prompt) && st.indexOf("pyramid") < 0) st.unshift("pyramid");
    return { biome: bio, structures: st.slice(0, 3), seed: (+jl.seed > 0 ? +jl.seed : hash32(prompt) % 97 + 1), weather: LWEA.indexOf(jl.weather) >= 0 ? jl.weather : kw.weather, kw: kw }
  }
  var SHOT_CYCLE = ["crane", "orbit", "fly", "push", "orbit", "fly", "static", "crane"], FOCUS_CYCLE = ["struct0", "peak", "coast", "struct0", "water", "struct1", "peak", "center"];
  function landScene(s, i, n, base, prompt) {
    var tx = [s.title, s.sub, s.image, s.text].join(" "), kw = kwLand(tx), hour = null;
    if (typeof s.time === "number" || /^\d+(\.\d+)?$/.test(String(s.time || ""))) hour = cl(+s.time, 0, 24); else if (typeof s.time === "string") { var tm = { dawn: 6.4, sunrise: 6.4, morning: 9, day: 13, noon: 12.5, afternoon: 15.5, sunset: 18.2, dusk: 18.4, evening: 19, night: 22.5, midnight: 23.5 }[s.time.toLowerCase()]; if (tm != null) hour = tm }
    if (hour == null) hour = kw.time != null ? kw.time : (base.kw.time != null && n < 3 ? base.kw.time : [7, 9.6, 13, 16.2, 18.1, 19.4, 21.8, 6.5][Math.min(7, Math.round(i / Math.max(1, n - 1) * 7))] );
    var wea = LWEA.indexOf(s.weather) >= 0 ? s.weather : kw.weather; if (/(storm|rain|snow|fog|blizzard)[^.]{0,24}(ends|ended|over|passes|passed|clears|cleared|stops|stopped|dies|fades)|calm after|طوفان[^.]{0,14}(تمام|فروکش|آرام)|باران[^.]{0,14}(بند|تمام)/i.test(tx)) wea = "clear"; if (wea) base.wea = wea; else wea = base.wea || (base.anyWea ? "clear" : (base.weather || "clear")); var fo = String(s.focus || ""); var hasS = base.structures.length;
    if (!/^(struct\d|peak|coast|water|center)$/.test(fo) || (!hasS && /^struct/.test(fo))) { fo = FOCUS_CYCLE[i % FOCUS_CYCLE.length]; if (!hasS && /^struct/.test(fo)) fo = ["peak", "coast", "water"][i % 3] ; if (hasS === 1 && fo === "struct1") fo = "struct0" }
    var sh = LSHOT.indexOf(s.lshot || s.shot) >= 0 ? (s.lshot || s.shot) : (kw.aerial ? "fly" : kw.close ? "push" : kw.low ? "static" : SHOT_CYCLE[i % SHOT_CYCLE.length]);
    var hr1 = hour + (sh === "crane" || sh === "fly" ? .35 : .18), seed = base.seed;
    return { biome: LBIOMES.indexOf(s.biome) >= 0 ? s.biome : base.biome, structures: base.structures, seed: seed, t0: hour, t1: hr1, weather: wea, focus: fo, shot: sh, rev: (i === n - 1 && sh === "crane"), k: i }
  }
  function landKey(L) { return L.biome + "|" + L.seed + "|" + L.structures.join(",") }

  /* ───────────── Storyboard ───────────── */
  function str(x, n) { return String(x == null ? "" : x).replace(/\s+/g, " ").trim().slice(0, n) }
  function pick(a, v, d) { return a.indexOf(v) >= 0 ? v : d }
  function okHex(h) { return /^#?[0-9a-f]{6}$/i.test(String(h || "").trim()) ? ("#" + String(h).trim().replace("#", "")) : null }
  function sanitize(js, o) {
    var S = STYLES[o.style] || STYLES.cinematic, L = o.len, out = { title: str(js && js.title, 60), mood: pick(MOODS, js && js.mood, S.mood), pal: S.pal.slice(), scenes: [] };
    if (js && js.palette && js.palette.length >= 3) { var p = js.palette.map(okHex); if (p[0] && p[1] && p[2]) out.pal = p.slice(0, 3) }
    var sc = (js && js.scenes && js.scenes.length ? js.scenes : []).slice(0, 32), want = Math.max(2, Math.round(L / 4.6));
    sc.forEach(function (s, i) {
      var bg = pick(BGS, s && s.bg, S.bg[i % S.bg.length]);
      if (LANDSTYLES[o.style] && bg !== "world" && bg !== "image") bg = "land"; else if (bg === "land" && !LANDSTYLES[o.style]) bg = S.bg[i % S.bg.length];
      if (o.style === "world" && bg !== "world" && bg !== "image") bg = "world"; if (bg === "image" && !o.photos) bg = S.bg[i % S.bg.length];
      out.scenes.push({ world: pick(WORLDS, s.world, "street"), shot: pick(SHOTS3, s.shot, ["crane", "dolly", "follow", "orbit", "closeup", "low", "reveal"][i % 7]), time: pick(TIMES, s.time, "day"), floors: cl(+s.floors || 60, 10, 150), actors: (s.actors || []).slice(0, 4).map(function (a) { return { who: str(a && (a.who || a.name || a), 60), act: pick(ACTS, a && (a.do || a.act), "walk") } }), d: cl(+s.d || 4.5, 2.5, 9), bg: bg, image: str(s.image, 400), title: str(s.title, 90), sub: str(s.sub, 140), text: str(s.text, 200), tag: str(s.tag, 24), cam: pick(CAMS, s.cam, CAMS[i % 5]), tx: pick(TXS, s.tx, i % 3 === 2 ? "zoom" : "fade"), fx: pick(FXS, s.fx, "dust"), _raw: s });
    });
    if (out.scenes.length < 2) return null;
    var lb = null; out.scenes.forEach(function (q, i) { if (q.bg === "land") { if (!lb) { lb = landBase(o.prompt || out.title || "", js); lb.wea = null; lb.anyWea = out.scenes.some(function (z) { var r = z._raw || {}; return LWEA.indexOf(r.weather) >= 0 || kwLand([z.title, z.sub, r.text].join(" ")).weather }) } q.land = landScene(q._raw || {}, i, out.scenes.length, lb, o.prompt || ""); if (q.fx === "dust") q.fx = "none"; var last = i === out.scenes.length - 1; if (i === 0 && !q.title) q.title = out.title; if (i !== 0 && !last) { if (!q.sub && q.title) q.sub = q.title; q.title = "" } if (q.tag) q.tag = "" } delete q._raw });
    var tr = .8, n = out.scenes.length, sum = out.scenes.reduce(function (a, s) { return a + s.d }, 0) - tr * (n - 1), k = L / sum;
    out.scenes.forEach(function (s) { s.d = cl(s.d * k, 2.2, 12) });
    return out;
  }
  function storyBeats(prompt, n) {
    var parts = String(prompt || "").replace(/\s+/g, " ").split(/(?<=[.!?؟…])\s+|[\n;]+|،\s+(?=[^\s]{3,}\s+[^\s]{3,}\s+[^\s]{3,})/).map(function (x) { return x.trim() }).filter(function (x) { return x.length > 6 });
    if (!parts.length) parts = [String(prompt || "")]; while (parts.length > n) { var k = 0, ml = 1e9; for (var i = 0; i < parts.length - 1; i++) { var l = parts[i].length + parts[i + 1].length; if (l < ml) { ml = l; k = i } } parts.splice(k, 2, parts[k] + " " + parts[k + 1]) }
    while (parts.length < n && n < 90) { var bi = 0, bl = 0; parts.forEach(function (p, i) { if (p.length > bl) { bl = p.length; bi = i } }); var pp = parts[bi], cut = pp.lastIndexOf(" ", pp.length / 2); if (cut < 12 || pp.length < 40) break; parts.splice(bi, 1, pp.slice(0, cut), pp.slice(cut + 1)) }
    return parts
  }
  function fallbackScript(prompt, o) {
    if (LANDSTYLES[o.style]) { var nn0 = Math.max(3, Math.round(o.len / 5)), sen = storyBeats(prompt, 99), nn = sen.length >= 3 ? Math.min(sen.length, 10) : nn0, beats = storyBeats(prompt, nn), sc2 = beats.map(function (b, i) { return { d: 5, bg: "land", title: i === 0 || i === beats.length - 1 ? "" : "", sub: str(b, 130), cam: CAMS[i % 5], tx: i % 3 === 2 ? "zoom" : "fade", fx: "none" } }); o.prompt = o.prompt || prompt; var sr = sanitize({ title: "", mood: (STYLES[o.style] || STYLES.cinematic).mood, scenes: sc2 }, o); if (sr) return sr }
    var S = STYLES[o.style] || STYLES.cinematic, fa = isRTL(prompt), n = Math.max(2, Math.round(o.len / 4.6)), p = str(prompt, 80);
    var gen = fa ? [["شروع", p], ["ساختن", "قدم به قدم، با دقت"], ["جزئیات", "هر لحظه معنی دارد"], ["آینده", "ایده‌ات زنده می‌شود"], ["حالا", "نوبت توست"]] : [["Begin", p], ["Make", "Step by step, with care"], ["Detail", "Every moment matters"], ["Beyond", "Your idea comes alive"], ["Now", "Your turn"]];
    var sc = []; for (var i = 0; i < n; i++) { var g = gen[Math.min(i, gen.length - 1)]; if (i === n - 1) g = gen[4]; sc.push({ d: 4.6, bg: S.bg[i % 4], title: i === 0 ? p : "*" + g[0] + "*", sub: i === 0 ? "" : g[1], tag: "", cam: CAMS[i % 5], tx: i % 3 === 2 ? "zoom" : "fade", fx: "dust" }) }
    return sanitize({ title: p, mood: S.mood, scenes: sc }, o);
  }
  async function aiCall(sys, usr, ms) {
    if (typeof W.fetchAI !== "function") throw new Error("AI is not ready");
    var r = await Promise.race([W.fetchAI([{ role: "system", content: sys }, { role: "user", content: usr }], false, false), new Promise(function (_, rej) { setTimeout(function () { rej(new Error("timeout")) }, ms || 45000) })]);
    if (r && typeof r === "object") r = r.content || r.text || JSON.stringify(r);
    return String(r || "").trim();
  }
  function jparse(t) {
    t = String(t || "").replace(/```(?:json)?/gi, "").trim(); var a = t.indexOf("{"); if (a < 0) return null;
    var depth = 0, inS = false, esc2 = false, end = -1;
    for (var i = a; i < t.length; i++) { var c = t[i]; if (inS) { if (esc2) esc2 = false; else if (c === "\\") esc2 = true; else if (c === '"') inS = false; continue } if (c === '"') inS = true; else if (c === "{") depth++; else if (c === "}") { depth--; if (!depth) { end = i; break } } }
    if (end < 0) return null; try { return JSON.parse(t.slice(a, end + 1)) } catch (e) { return null }
  }
  function parseScenes(prompt, o) {
    var txt = String(prompt || "").replace(/\r/g, ""), re = /(?:^|\n)\s*(?:scene|shot|صحنه|سکانس)\s*[0-9۰-۹]+\s*(?:\(([^)]*)\))?\s*[:：\-–]\s*([^\n]+)/gi, m, raw = [];
    while ((m = re.exec(txt))) raw.push({ meta: (m[1] || "").toLowerCase(), body: m[2] });
    if (raw.length < 2) return null;
    var head = txt.slice(0, txt.search(/(?:^|\n)\s*(?:scene|shot|صحنه|سکانس)\s*[0-9۰-۹]+/i)).toLowerCase(), closing = /closing line\s*[:：]\s*["“”']?([^"“”'\n]+)/i.exec(txt), gW = /park|پارک/.test(head) ? "park" : /street|خیابان/.test(head) ? "street" : /manhattan|منهتن/.test(head) ? "manhattan" : /downtown|skyline|شهر/.test(head) ? "downtown" : /tower|skyscraper|برج/.test(head) ? "tower" : "";
    var SHOTW = [[/close.?up|closeup|portrait|نزدیک/, "closeup"], [/aerial|drone|bird|هوایی/, "aerial"], [/\blow\b|پایین/, "low"], [/orbit|چرخ/, "orbit"], [/follow|tracking|دنبال/, "follow"], [/\bcrane\b|\brising\b|بالا/, "crane"], [/dolly|push/, "dolly"], [/reveal|wide|establish/, "reveal"]];
    var WHO = [[/grandmother|grandma|old woman/, "old woman grandmother", 1], [/grandfather|grandpa|old man/, "old man grandfather", 1], [/granddaughter/, "kid girl", 1], [/grandson/, "kid boy", 1], [/two (kids|children)/, "kid", 2], [/kids|children|child\b/, "kid", 2], [/little girl|\bgirl\b|daughter/, "kid girl", 1], [/little boy|\bboy\b|\bson\b/, "kid boy", 1], [/mother|\bmom\b|young woman|woman|lady/, "young woman mother", 1], [/father|\bdad\b|young man|\bman\b|guy/, "man father", 1], [/cast ?([1-3])/, "", 1]];
    var ACTW = [[/run|running|دو/, "run"], [/laugh|خند/, "laugh"], [/wav|دست تکان/, "wave"], [/danc|رقص/, "dance"], [/talk|speak|chat|حرف/, "talk"], [/walk|stroll|راه/, "walk"], [/smil|لبخند/, "smile"], [/sit|نشست/, "sit"], [/look|gaz|نگاه/, "look"]];
    var n = raw.length, d = Math.max(3, Math.min(8, o.len / n)), scenes = raw.map(function (r, i) {
      var low = (r.body + " " + r.meta).toLowerCase(), shot = ""; SHOTW.some(function (p) { if (p[0].test(r.meta) || (!shot && p[0].test(low))) { shot = p[1]; return true } });
      var world = /park|پارک/.test(r.meta) ? "park" : /street|خیابان/.test(r.meta) ? "street" : /manhattan/.test(r.meta) ? "manhattan" : /downtown/.test(r.meta) ? "downtown" : /tower/.test(r.meta) ? "tower" : (/park|پارک/.test(low) ? "park" : /street|خیابان/.test(low) ? "street" : gW || "park");
      var tm = /night|شب/.test(low) ? "night" : /golden|sunset|dusk|sunrise|غروب|طلوع/.test(low + " " + head) ? "dusk" : "day";
      var tt = /title\s*[:：]\s*["“”']?([^"“”'\n.]+)/i.exec(r.body); var ttl = tt ? tt[1].trim() : "";
      var actors = [], clauses = r.body.replace(/title\s*[:：].*$/i, "").toLowerCase().split(/[,;]|\bwhile\b|\band\b|\bnext to\b|\bbehind\b/);
      clauses.forEach(function (c) { var act = ""; ACTW.some(function (p) { if (p[0].test(c)) { act = p[1]; return true } }); WHO.forEach(function (p) { var mm = p[0].exec(c); if (!mm) return; c = c.replace(p[0], " "); var who = p[1] || ("cast" + mm[1]); for (var q = 0; q < p[2] && actors.length < 3; q++) actors.push({ who: who, do: act || (shot === "follow" ? "walk" : "idle") }) }) });
      var seen = {}, ac = actors.filter(function (a) { var k = a.who + a.do; if (seen[k] && a.who.indexOf("kid") !== 0) return false; seen[k] = 1; return true }).slice(0, 3);
      if (!ac.length && (shot === "closeup" || shot === "follow") && world === "park") ac = [{ who: "young woman", do: shot === "closeup" ? "smile" : "walk" }];
      var last = i === n - 1, ctitle = last && closing ? closing[1].trim() : ttl;
      return { d: d, bg: "world", text: r.body, title: ctitle, sub: "", tag: "", cam: ["push", "drift", "panl", "pull", "panr"][i % 5], tx: ["fade", "zoom", "fade", "wipe", "fade"][i % 5], fx: world === "park" ? "dust" : "none", world: world, shot: shot || ["crane", "low", "closeup", "orbit", "follow", "reveal"][i % 6], time: world === "park" ? "dusk" : tm, floors: 60, actors: ac }
    });
    var tl = /title\s*[:：]\s*["“”']?([^"“”'\n.]+)/i.exec(txt);
    return { title: tl ? tl[1].trim() : "", mood: /joy|bright|warm|شاد/i.test(txt) ? "bright" : /epic|حماس/i.test(txt) ? "epic" : "calm", palette: ["#140c08", "#ff9a3c", "#ffe0a0"], scenes: scenes }
  }

  function landPrompt(o, n, S) {
    return "You are a film director. Turn the idea into a short film storyboard that TELLS THE STORY through cinematic 3D landscape shots (real terrain, sea, sky, weather, buildings). Reply with ONE JSON object only, no prose.\n" +
      'Schema: {"title":"short film title","mood":"calm|epic|tense|bright","land":{"biome":"' + LBIOMES.join("|") + '","structures":["' + LSTR.join("|") + '", up to 3],"seed":1-99,"weather":"' + LWEA.join("|") + '"},"scenes":[{"d":4.5,"sub":"narration line for this beat, max 14 words","time":6.5,"weather":"' + LWEA.join("|") + '","focus":"struct0|struct1|peak|coast|water|center","shot":"' + LSHOT.join("|") + '","title":"ONLY on the first and last scene: short headline, else empty","cam":"push|pull|panl|panr|drift","tx":"fade|zoom|wipe|flash"}]}\n' +
      "How to direct: the footage must SHOW what the story says. Pick the biome and structures that the story is about (pyramids → desert + pyramid; a lighthouse keeper → island + lighthouse; a knight and a dragon → alpine + castle; a pirate voyage → island + ship + dock; a futuristic city → city; an expedition to the pole → tundra + camp). If the story has several places, keep the main one in \"land\". \"time\" is the hour of day 0-24 (6.5 = sunrise, 12 = noon, 18.2 = sunset, 22 = night) and must follow the mood arc of the story (calm sunrise → storm → golden sunset, etc.). Change weather to match each beat (rain, storm, fog, snow, clear). focus = what the camera looks at; shot: crane = rising reveal, orbit = circling, fly = travelling across the land, push = slow move in, static = low-angle hold. Vary focus, shot and time across scenes; open with a wide establishing shot and end on a strong closing image. \"sub\" is subtitle narration that describes or advances the story beat by beat (not slogans, not a repeat of the title), written in the same language as the idea. Exactly " + n + " scenes, d between 3.5 and 7 seconds. Never put big text on middle scenes.";
  }
  async function writeScript(prompt, o) {
    var n = Math.max(2, Math.round(o.len / 4.6)), S = STYLES[o.style] || STYLES.cinematic;
    var sys = "You are a film director and motion designer. Turn the idea into a short video storyboard. Reply with ONE JSON object only, no prose.\n" +
      'Schema: {"title":"short title","mood":"calm|epic|tense|bright","palette":["#darkbg","#accent","#highlight"],"scenes":[{"d":4.5,"bg":"world|seascape|mountains|bokeh|sky|forest|cosmos|city|ocean|aurora|grid|gradient' + (o.photos ? "|image" : "") + '","title":"headline, max 9 words; wrap ONE key word in *asterisks*","sub":"one supporting line, max 14 words","tag":"1-2 word label","cam":"push|pull|panl|panr|drift","tx":"fade|zoom|wipe|flash","fx":"dust|snow|rain|mist|embers|stars|none"' + (o.photos ? ',"image":"detailed photographic prompt, only when bg is image"' : "") + "}]}\n" +
      "For 3D scenes (bg \"world\") ALSO add: \"world\":\"street|park|manhattan|downtown|tower\",\"shot\":\"crane|dolly|orbit|low|reveal|aerial|follow|closeup\",\"time\":\"day|dusk|night\",\"floors\":60 (tower only, 10-150),\"actors\":[{\"who\":\"short description, e.g. young woman in a red coat\",\"do\":\"walk|run|talk|laugh|smile|wave|phone|dance|sit|look|idle\"}] (max 3; actors appear in worlds street and park). World park = golden-hour sunset park with big trees and grass: the best choice for portraits, people and emotional moments (closeup there gives a portrait). " + (o.castN ? "The user supplied " + o.castN + " real-person photo(s): refer to them as who:\"cast1\"" + (o.castN > 1 ? ", \"cast2\"" : "") + " in actors, use them in most scenes, in world park or street, and favour closeup, follow and orbit shots. " : "") + " Use shots follow/closeup on a street scene with an actor for human moments; crane/aerial/reveal for establishing shots; orbit for hero buildings; vary shot and time across scenes. " + (o.style === "world" ? "Every scene MUST use bg \"world\". " : "Use bg \"world\" for scenes about cities, streets, people, buildings or skylines when it fits. ") + "Rules: exactly " + n + " scenes, d between 3 and 6 seconds. A clear arc: hook → development → payoff. Prefer the PHOTOREAL backdrops whenever the subject allows (seascape = sea, sunset, travel, calm, freedom; mountains = journey, adventure, effort, nature, goals; bokeh = rainy night city, emotion, loneliness, reflection, memory; sky = clouds, time passing, hope, weather, dreams; forest = mist, nature, peace, focus). Use the others only for abstract subjects (cosmos = AI/space/ideas, city = tech/business/night, ocean = calm/travel/nature, aurora = wonder/cold/north, grid = retro/digital/music, gradient = clean/minimal). Write ALL on-screen text in the same language as the idea. Palette must suit the style: " + S.n + ". Never put the same bg in more than two scenes.";
    /* a storyboard the user already wrote ("Scene 1 (aerial shot, world park): …") is parsed locally — instant, exact, no AI call */
    try { var loc = parseScenes(prompt, o); if (loc) { if (LANDSTYLES[o.style] && !/park|street|manhattan|downtown|tower|skyscraper|خیابان|پارک|شهر|برج/i.test(prompt)) { loc.scenes.forEach(function (q) { q.bg = "land"; q.sub = q.sub || str(q.text, 130) || q.title; q.title = "" }); loc.scenes[0].title = loc.title || ""; } var ls = sanitize(loc, o); if (ls) return ls } } catch (e) { }
    if (LANDSTYLES[o.style]) sys = landPrompt(o, n, S);
    var usr = "Idea: " + prompt + "\nStyle: " + S.n + "\nTotal length: about " + o.len + " seconds.";
    for (var tries = 0; tries < 2; tries++) {
      try {
        var r = await aiCall(tries ? sys + "\nIMPORTANT: keep it compact: at most 6 scenes, shortest possible text fields." : sys, tries ? usr.slice(0, 700) : usr, tries ? 14000 : 24000);
        var sc = sanitize(jparse(r), o); if (sc) return sc;
      } catch (e) { }
    }
    return fallbackScript(prompt, o);
  }

  /* ───────────── Backdrops ─────────────
     Each backdrop: prep(S) once, draw(g,t,p,pan) every frame. S = {w,h,U,pal,rs} ; pan = px offsets (x,y). All draw over a margin so the camera can move. */
  var BD = {};
  function glowSprite(col) { var c = mk(64, 64), g = c.getContext("2d"), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, rgb(mixc(col, [255, 255, 255], .6), 1)); q.addColorStop(.25, rgb(col, .5)); q.addColorStop(1, rgb(col, 0)); g.fillStyle = q; g.fillRect(0, 0, 64, 64); return c }
  function vgrad(g, x0, y0, x1, y1, stops) { var q = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(function (s) { q.addColorStop(s[0], s[1]) }); return q }

  BD.cosmos = {
    prep: function (S) {
      var w = S.w, h = S.h, r = S.rs, c0 = h2r(S.pal[0]), c1 = h2r(S.pal[1]), c2 = h2r(S.pal[2]), sw = 150, sh = Math.round(150 * h / w), nb = mk(sw, sh), q = nb.getContext("2d"), id = q.createImageData(sw, sh), seed = r() * 90;
      for (var y = 0; y < sh; y++) for (var x = 0; x < sw; x++) {
        var n = fbm(x * .03 + seed, y * .03 * w / h + seed, 6), m = fbm(x * .05 + 9, y * .05 + 3 + seed, 5), a = ez(seg(n, .42, .78)) * .95, k = ez(seg(m, .3, .7)), i = (y * sw + x) * 4, col = mixc(mixc(c1, c2, k * .55), [255, 255, 255], .04);
        id.data[i] = c0[0] + (col[0] - c0[0]) * a; id.data[i + 1] = c0[1] + (col[1] - c0[1]) * a; id.data[i + 2] = c0[2] + (col[2] - c0[2]) * a; id.data[i + 3] = 255
      }
      q.putImageData(id, 0, 0); this.neb = nb;
      this.st = []; for (var i = 0; i < 280; i++) { var br = Math.pow(r(), 3); this.st.push([r(), r(), .5 + br * 1.6, .25 + br * .75, r() * 6.3, .6 + r() * 2]) }
      var N = this.N = []; for (i = 0; i < 40; i++) N.push({ x: r() * 1.2 - .1, y: r() * 1.1 - .05, d: Math.pow(r(), 1.3) }); N.sort(function (a, b) { return a.d - b.d });
      var BD0 = this; var E2 = this.E = []; N.forEach(function (a, i) { var best = []; N.forEach(function (b, j) { if (i !== j) best.push([Math.hypot((a.x - b.x) * w / h, a.y - b.y), j]) }); best.sort(function (p, q) { return p[0] - q[0] }); for (var k = 0; k < 2; k++) if (best[k][0] < .32 && best[k][1] > i) E2.push([i, best[k][1]]) });
      this.P = []; [[.2, .3], [.46, .2], [.76, .33], [.62, .5], [.34, .58], [.5, .72]].forEach(function (q) { N.push({ x: q[0], y: q[1] * (h > w ? 1 : .9), d: .95 }); BD0.P.push(N.length - 1) });
      this.g1 = glowSprite(c2); this.g2 = glowSprite(mixc(c1, [150, 210, 255], .6));
    },
    draw: function (g, t, p, pan, S) {
      var w = S.w, h = S.h, U = S.U, m = 1.28, nw = w * m, nh = h * m;
      g.drawImage(this.neb, (w - nw) / 2 + pan.x * .3 + Math.sin(t * .08) * U * .02, (h - nh) / 2 + pan.y * .3, nw, nh);
      var c2 = h2r(S.pal[2]);
      this.st.forEach(function (s) { var x = ((s[0] * w * 1.2 - w * .1 + pan.x * (.2 + s[3] * .3)) % w + w) % w, y = (s[1] * h * 1.1 + pan.y * .2) % h, tw = .65 + .35 * Math.sin(t * s[5] + s[4]); g.fillStyle = "rgba(255,255,255," + (s[3] * tw) + ")"; g.fillRect(x, y, s[2], s[2]) });
      var N = this.N, X = function (n) { return n.x * w + pan.x * (.3 + n.d * .9) }, Y = function (n) { return n.y * h + pan.y * (.3 + n.d * .9) };
      g.globalCompositeOperation = "lighter"; g.lineCap = "round";
      this.E.forEach(function (e) { var a = N[e[0]], b = N[e[1]], al = (.08 + Math.min(a.d, b.d) * .4); g.strokeStyle = "rgba(150,200,255," + al + ")"; g.lineWidth = .6 + Math.min(a.d, b.d) * 1.3; g.beginPath(); g.moveTo(X(a), Y(a)); g.lineTo(X(b), Y(b)); g.stroke() });
      var gl = this.g2, g1 = this.g1; N.forEach(function (n) { var r = (6 + n.d * 22) * U / 720; g.globalAlpha = .35 + n.d * .5; g.drawImage(gl, X(n) - r, Y(n) - r, r * 2, r * 2) }); g.globalAlpha = 1;
      var P = this.P, q = ez(p) * (P.length - 1) * 1.15;
      for (var k = 0; k < P.length - 1; k++) {
        var f = cl(q - k, 0, 1); if (f <= 0) break; var a = N[P[k]], b = N[P[k + 1]], x0 = X(a), y0 = Y(a), x1 = mx(x0, X(b), f), y1 = mx(y0, Y(b), f);
        g.strokeStyle = rgb(c2, .22); g.lineWidth = 9 * U / 720; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.strokeStyle = rgb(mixc(c2, [255, 255, 255], .5), .95); g.lineWidth = 2 * U / 720; g.stroke();
        if (f >= 1) { var pu = (t * .35 + k * .3) % 1, r2 = 9 * U / 720; g.drawImage(g1, mx(x0, X(b), pu) - r2, mx(y0, Y(b), pu) - r2, r2 * 2, r2 * 2) }
      }
      for (k = 0; k < P.length; k++) { var on = cl(q - k + .6, 0, 1); if (on <= 0) continue; var n = N[P[k]], s = (30 + Math.sin(t * 3 + k) * 4) * U / 720; g.globalAlpha = on; g.drawImage(g1, X(n) - s, Y(n) - s, s * 2, s * 2); g.fillStyle = "#fff"; g.beginPath(); g.arc(X(n), Y(n), 3 * U / 720, 0, 6.3); g.fill() }
      g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
      var ss = (t * .22) % 3; if (ss < .5) { var f2 = ss / .5, sx = w * (.9 - f2 * .5), sy = h * (.1 + f2 * .18); g.strokeStyle = vgrad(g, sx, sy, sx + 120 * U / 720, sy - 40 * U / 720, [[0, "rgba(255,255,255,.9)"], [1, "rgba(255,255,255,0)"]]); g.lineWidth = 2 * U / 720; g.globalAlpha = Math.sin(f2 * Math.PI); g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + 120 * U / 720, sy - 40 * U / 720); g.stroke(); g.globalAlpha = 1 }
    }
  };

  BD.city = {
    prep: function (S) {
      var w = S.w, h = S.h, r = S.rs, c0 = h2r(S.pal[0]), c1 = h2r(S.pal[1]), c2 = h2r(S.pal[2]), hz = h * .66, mw = Math.round(w * 1.3);
      var sk = mk(w, h), g = sk.getContext("2d"); g.fillStyle = vgrad(g, 0, 0, 0, hz, [[0, rgb(c0)], [.45, rgb(mixc(c0, c1, .55))], [.8, rgb(mixc(c1, c2, .45))], [1, rgb(mixc(c1, c2, .85))]]); g.fillRect(0, 0, w, h);
      var hb = g.createRadialGradient(w * .5, hz, 0, w * .5, hz, w * .9); hb.addColorStop(0, rgb(c2, .5)); hb.addColorStop(.5, rgb(c1, .18)); hb.addColorStop(1, rgb(c1, 0)); g.fillStyle = hb; g.fillRect(0, 0, w, h);
      this.sky = sk; this.hz = hz; this.mw = mw;
      var U = S.U / 720;
      function bands(cfg, seed) {
        var cv = mk(mw, hz + 40), q = cv.getContext("2d"), rr = RS(seed), x = -20;
        while (x < mw + 20) {
          var bw = (cfg.w[0] + rr() * (cfg.w[1] - cfg.w[0])) * U, bh = (cfg.h[0] + Math.pow(rr(), 1.5) * (cfg.h[1] - cfg.h[0])) * U * (h / w > 1 ? 1.15 : .9), top = hz - bh;
          q.fillStyle = rgb(cfg.col); q.fillRect(x, top, bw, hz + 40 - top); q.fillStyle = rgba2(mixc(c2, [255, 255, 255], .2), .22 * (1 - cfg.f)); q.fillRect(x + bw - 2 * U, top, 2 * U, hz + 40 - top);
          var st = cfg.step * U; for (var yy = top + 8 * U; yy < hz; yy += st) for (var xx = x + 4 * U; xx < x + bw - 5 * U; xx += st) if (rr() < cfg.win) { var wc = rr(); q.fillStyle = wc < .72 ? rgba2(mixc(c2, [255, 240, 200], .4), cfg.wa * (.4 + rr() * .5)) : wc < .92 ? "rgba(120,210,255," + cfg.wa * .7 + ")" : rgba2(mixc(c1, [255, 90, 160], .5), cfg.wa * .8); q.fillRect(xx, yy, (cfg.step < 8 ? 2 : 3.5) * U, (cfg.step < 8 ? 3 : 5) * U) }
          x += bw + (2 + rr() * 6) * U
        } return cv
      }
      function rgba2(c, a) { return rgb(c, a) }
      this.far = bands({ w: [30, 70], h: [70, 230], col: mixc(mixc(c0, c1, .55), c2, .08), f: .5, step: 7, win: .1, wa: .3 }, 11);
      this.mid = bands({ w: [38, 90], h: [100, 330], col: mixc(c0, c1, .3), f: .3, step: 8, win: .22, wa: .6 }, 17);
      this.near = bands({ w: [60, 140], h: [140, 520], col: mixc(c0, [0, 0, 0], .55), f: .1, step: 10, win: .34, wa: .95 }, 23);
      this.cars = []; for (var i = 0; i < 18; i++) this.cars.push([r(), .12 + r() * .3, 40 + r() * 140, (r() < .5 ? -1 : 1) * (.03 + r() * .06), r() < .5 ? 0 : 1]);
      this.stars = []; for (i = 0; i < 120; i++) this.stars.push([r(), r() * .4, r()]);
      this.glow = glowSprite(c2); this.c1 = c1; this.c2 = c2;
    },
    draw: function (g, t, p, pan, S) {
      var w = S.w, h = S.h, U = S.U / 720, hz = this.hz, c2 = this.c2;
      g.drawImage(this.sky, -w * .06 + pan.x * .1, -h * .06, w * 1.12, h * 1.12);
      this.stars.forEach(function (s) { g.fillStyle = "rgba(255,255,255," + (.15 + s[2] * .5 * (.7 + .3 * Math.sin(t * 2 + s[0] * 9))) + ")"; g.fillRect(s[0] * w, s[1] * h, 1.4, 1.4) });
      var mw = this.mw, rise = 1;
      var lay = [[this.far, .18, 0], [this.mid, .4, 6], [this.near, .75, 14]];
      lay.forEach(function (L) { g.drawImage(L[0], (w - mw) / 2 + pan.x * L[1] - (p - .5) * w * .06 * L[1] * 2, L[2] * U + pan.y * L[1] * .5) });
      g.globalCompositeOperation = "lighter"; var gs = this.glow;
      this.cars.forEach(function (c) { var x = ((c[0] + t * c[3]) % 1 + 1) % 1 * (w + c[2] * 2) - c[2], y = h * c[1], len = c[2] * U, dir = c[3] > 0 ? 1 : -1; g.strokeStyle = vgrad(g, x, 0, x - dir * len, 0, [[0, "rgba(255,235,210,.95)"], [1, "rgba(255,120,110,0)"]]); g.lineWidth = 2 * U; g.beginPath(); g.moveTo(x, y); g.lineTo(x - dir * len, y); g.stroke(); g.globalAlpha = .7; g.drawImage(gs, x - 8 * U, y - 8 * U, 16 * U, 16 * U); g.globalAlpha = 1 });
      g.globalCompositeOperation = "source-over";
      /* street + mirrored reflection */
      var sg = vgrad(g, 0, hz, 0, h, [[0, rgb(mixc(this.c1, [0, 0, 0], .72))], [1, "#03040a"]]); g.fillStyle = sg; g.fillRect(-4, hz, w + 8, h - hz + 4);
      g.save(); g.beginPath(); g.rect(0, hz, w, h - hz); g.clip(); g.globalAlpha = .3; g.translate(0, hz * 2); g.scale(1, -1); g.drawImage(this.near, (w - mw) / 2 + pan.x * .75 - (p - .5) * w * .06 * 1.5, 14 * U); g.restore(); g.globalAlpha = 1;
      var rg = vgrad(g, 0, hz, 0, h, [[0, "rgba(3,4,10,0)"], [.7, "rgba(3,4,10,.75)"], [1, "rgba(3,4,10,1)"]]); g.fillStyle = rg; g.fillRect(0, hz, w, h - hz);
      g.globalCompositeOperation = "lighter"; var vx = w / 2; for (var i = 0; i < 16; i++) { var ex = ((i / 15) - .5) * w * 3 + w / 2, al = .22 + .12 * Math.sin(t * 1.2 + i); g.strokeStyle = rgb(i % 2 ? c2 : [255, 235, 210], al); g.lineWidth = (1 + (i % 3)) * U; g.beginPath(); g.moveTo(vx, hz + 2); g.lineTo(ex, h); g.stroke() }
      g.globalCompositeOperation = "source-over";
    }
  };

  BD.ocean = {
    prep: function (S) { this.c = [h2r(S.pal[0]), h2r(S.pal[1]), h2r(S.pal[2])]; var r = S.rs; this.gl = []; for (var i = 0; i < 140; i++) this.gl.push([r(), r(), r(), r()]); this.cl = []; for (i = 0; i < 7; i++) this.cl.push([r(), .08 + r() * .3, .25 + r() * .5, r() * 5]); this.sp = glowSprite(this.c[2]) },
    draw: function (g, t, p, pan, S) {
      var w = S.w, h = S.h, U = S.U / 720, c = this.c, hz = h * (.5 + Math.sin(t * .35) * .004) + pan.y * .2, sx = w * (.5 + (p - .5) * .1) + pan.x * .25;
      g.fillStyle = vgrad(g, 0, 0, 0, hz, [[0, rgb(c[0])], [.55, rgb(mixc(c[0], c[1], .6))], [.9, rgb(mixc(c[1], c[2], .55))], [1, rgb(mixc(c[1], c[2], .9))]]); g.fillRect(-4, -4, w + 8, hz + 6);
      g.globalCompositeOperation = "lighter"; var sg = g.createRadialGradient(sx, hz, 0, sx, hz, w * .8); sg.addColorStop(0, rgb(c[2], .8)); sg.addColorStop(.18, rgb(c[2], .3)); sg.addColorStop(1, rgb(c[2], 0)); g.fillStyle = sg; g.fillRect(0, 0, w, h);
      this.cl.forEach(function (k) { var cx = ((k[0] + t * .004 * (1 + k[2])) % 1.4 - .2) * w, cy = hz * k[1] + pan.y * .1, rw = w * k[2] * .6; var q = g.createRadialGradient(cx, cy, 0, cx, cy, rw); q.addColorStop(0, rgb(mixc(c[1], c[2], .6), .12)); q.addColorStop(1, rgb(c[1], 0)); g.save(); g.translate(0, cy); g.scale(1, .18); g.translate(0, -cy); g.fillStyle = q; g.fillRect(cx - rw, cy - rw, rw * 2, rw * 2); g.restore() });
      g.globalCompositeOperation = "source-over";
      g.fillStyle = vgrad(g, 0, hz, 0, h, [[0, rgb(mixc(c[1], c[2], .35))], [.12, rgb(mixc(c[0], c[1], .5))], [1, rgb(mixc(c[0], [0, 0, 0], .5))]]); g.fillRect(-4, hz, w + 8, h - hz + 6);
      var N = 46; g.lineWidth = 1.3 * U;
      for (var i = 0; i < N; i++) {
        var f = Math.pow(i / N, 1.9), y = hz + 2 + f * (h - hz), amp = (1 + f * 16) * U, fr = .014 / (.25 + f * 1.4), ph = t * (.5 + f * .9) + i * 1.7;
        g.strokeStyle = rgb(mixc(c[1], c[2], .4 + .3 * Math.sin(i)), .05 + f * .16); g.beginPath();
        for (var x = -10; x <= w + 10; x += 22) { var yy = y + Math.sin(x * fr + ph) * amp + Math.sin(x * fr * 2.3 - ph * 1.3) * amp * .4; if (x < 0) g.moveTo(x, yy); else g.lineTo(x, yy) } g.stroke()
      }
      g.globalCompositeOperation = "lighter";
      this.gl.forEach(function (k) { var f = Math.pow(k[0], 1.5), y = hz + 6 + f * (h - hz), sp = (1 - f) * .05 + .02, spread = (.04 + f * .5) * w, x = sx + (k[1] - .5) * spread * 2 + Math.sin(t * .9 + k[2] * 9) * 6 * U, len = (6 + f * 60) * U * (.5 + k[3]), tw = Math.max(0, Math.sin(t * (1.5 + k[2] * 3) + k[1] * 20)); g.fillStyle = rgb(mixc(c[2], [255, 255, 255], .5), (.25 + f * .5) * tw * (1 - Math.abs(k[1] - .5)) * 1.4); g.fillRect(x - len / 2, y, len, (1 + f * 2.2) * U) });
      g.drawImage(this.sp, sx - 90 * U, hz - 90 * U, 180 * U, 180 * U); g.globalCompositeOperation = "source-over";
    }
  };

  BD.aurora = {
    prep: function (S) {
      var w = S.w, h = S.h, r = S.rs; this.c = [h2r(S.pal[0]), h2r(S.pal[1]), h2r(S.pal[2])]; this.st = []; for (var i = 0; i < 260; i++) this.st.push([r(), r() * .7, Math.pow(r(), 3), r() * 6, .5 + r() * 2]);
      this.mt = []; var pts = 90, sd = r() * 50; for (i = 0; i <= pts; i++) { var x = i / pts, y = .74 + fbm(x * 5 + sd, 1.3, 5) * .16 - Math.pow(Math.abs(x - .55), 2) * .1; this.mt.push([x, y]) }
      this.rb = [[.28, 1.0, 0], [.34, .8, 2.1], [.22, 1.25, 4.3]]
    },
    draw: function (g, t, p, pan, S) {
      var w = S.w, h = S.h, U = S.U / 720, c = this.c; g.fillStyle = vgrad(g, 0, 0, 0, h, [[0, rgb(c[0])], [.6, rgb(mixc(c[0], c[1], .3))], [1, rgb(mixc(c[0], c[1], .55))]]); g.fillRect(-4, -4, w + 8, h + 8);
      this.st.forEach(function (s) { g.fillStyle = "rgba(255,255,255," + (.15 + s[2] * .7) * (.7 + .3 * Math.sin(t * s[4] + s[3])) + ")"; g.fillRect(s[0] * w + pan.x * .15, s[1] * h, .8 + s[2] * 1.6, .8 + s[2] * 1.6) });
      g.globalCompositeOperation = "lighter";
      this.rb.forEach(function (R, k) {
        var col = k === 0 ? mixc(c[1], [80, 255, 190], .55) : k === 1 ? mixc(c[2], [120, 200, 255], .5) : mixc(c[1], [255, 120, 220], .5), base = h * R[0] + pan.y * .3, amp = h * .08 * R[1], pts = [];
        for (var x = -20; x <= w + 20; x += 7) { var u = x / w; pts.push([x + pan.x * .4, base + Math.sin(u * 4 + t * .35 * R[1] + R[2]) * amp + Math.sin(u * 9 - t * .5 + R[2]) * amp * .35]) }
        var ln = h * .42 * (.75 + .25 * Math.sin(t * .6 + R[2]));
        for (var j = 0; j < pts.length - 1; j++) { var a = pts[j], b = pts[j + 1], al = (.28 + .2 * Math.sin(j * .6 + t * .8 + R[2])) * (.6 + .4 * Math.sin(j * .21 + R[2])); var gr = g.createLinearGradient(0, a[1] - ln, 0, a[1] + ln * .25); gr.addColorStop(0, rgb(col, 0)); gr.addColorStop(.7, rgb(col, al * .6)); gr.addColorStop(.9, rgb(mixc(col, [255, 255, 255], .35), al)); gr.addColorStop(1, rgb(col, 0)); g.fillStyle = gr; g.fillRect(a[0], a[1] - ln, b[0] - a[0] + 1, ln * 1.25) }
      });
      g.globalCompositeOperation = "source-over";
      g.fillStyle = rgb(mixc(c[0], [0, 0, 0], .8)); g.beginPath(); g.moveTo(-10, h + 10); this.mt.forEach(function (m) { g.lineTo(m[0] * w * 1.04 - w * .02 + pan.x * .6, m[1] * h + pan.y * .5) }); g.lineTo(w + 10, h + 10); g.closePath(); g.fill();
      g.fillStyle = vgrad(g, 0, h * .78, 0, h, [[0, "rgba(0,0,0,0)"], [1, "rgba(0,0,0,.55)"]]); g.fillRect(0, h * .78, w, h * .22)
    }
  };

  BD.grid = {
    prep: function (S) { this.c = [h2r(S.pal[0]), h2r(S.pal[1]), h2r(S.pal[2])]; var r = S.rs, sd = r() * 40; this.mt = []; for (var i = 0; i <= 60; i++) { var x = i / 60; this.mt.push([x, fbm(x * 6 + sd, 2.1, 4)]) } this.sp = glowSprite(this.c[1]) },
    draw: function (g, t, p, pan, S) {
      var w = S.w, h = S.h, U = S.U / 720, c = this.c, hz = h * .56 + pan.y * .2, cx = w / 2 + pan.x * .3;
      g.fillStyle = vgrad(g, 0, 0, 0, hz, [[0, rgb(c[0])], [.6, rgb(mixc(c[0], c[1], .45))], [1, rgb(mixc(c[1], c[2], .6))]]); g.fillRect(-4, -4, w + 8, hz + 6);
      var sr = Math.min(w * .3, h * .2), sy = hz - sr * .55 + pan.y * .1; g.globalCompositeOperation = "lighter"; g.drawImage(this.sp, cx - sr * 2.2, sy - sr * 2.2, sr * 4.4, sr * 4.4); g.globalCompositeOperation = "source-over";
      g.save(); g.beginPath(); g.arc(cx, sy, sr, 0, 6.3); g.clip(); g.fillStyle = vgrad(g, 0, sy - sr, 0, sy + sr, [[0, rgb(c[2])], [1, rgb(mixc(c[1], [255, 80, 160], .6))]]); g.fillRect(cx - sr, sy - sr, sr * 2, sr * 2); g.fillStyle = rgb(mixc(c[0], c[1], .25)); for (var i = 0; i < 7; i++) { var yy = sy + sr * (.05 + i * .14), hh = sr * (.012 + i * .016); g.fillRect(cx - sr, yy, sr * 2, hh) } g.restore();
      g.fillStyle = rgb(mixc(c[0], [0, 0, 0], .5)); g.beginPath(); g.moveTo(0, hz); this.mt.forEach(function (m) { g.lineTo(m[0] * w, hz - m[1] * h * .2 - 6 * U) }); g.lineTo(w, hz); g.closePath(); g.fill();
      g.strokeStyle = rgb(c[1], .9); g.lineWidth = 1.5 * U; g.beginPath(); this.mt.forEach(function (m, i) { var x = m[0] * w, y = hz - m[1] * h * .2 - 6 * U; if (!i) g.moveTo(x, y); else g.lineTo(x, y) }); g.stroke();
      g.fillStyle = vgrad(g, 0, hz, 0, h, [[0, rgb(mixc(c[0], c[1], .15))], [1, "#02030a"]]); g.fillRect(-4, hz, w + 8, h - hz + 6);
      g.globalCompositeOperation = "lighter"; var col = rgb(mixc(c[1], c[2], .35), .8);
      g.strokeStyle = col; g.lineWidth = 1.4 * U; for (i = -16; i <= 16; i++) { g.beginPath(); g.moveTo(cx + i * w * .02, hz); g.lineTo(cx + i * w * .24, h + 4); g.stroke() }
      for (i = 0; i < 14; i++) { var f = ((i + (t * .4) % 1) / 14), y = hz + Math.pow(f, 2.2) * (h - hz); g.strokeStyle = rgb(mixc(c[1], c[2], .35), .2 + f * .7); g.lineWidth = (.8 + f * 2.4) * U; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke() }
      var hg = g.createLinearGradient(0, hz - 20 * U, 0, hz + 60 * U); hg.addColorStop(0, rgb(c[1], 0)); hg.addColorStop(.4, rgb(c[2], .35)); hg.addColorStop(1, rgb(c[1], 0)); g.fillStyle = hg; g.fillRect(0, hz - 20 * U, w, 80 * U); g.globalCompositeOperation = "source-over"
    }
  };

  BD.gradient = {
    prep: function (S) { this.c = [h2r(S.pal[0]), h2r(S.pal[1]), h2r(S.pal[2])]; var r = S.rs; this.b = []; for (var i = 0; i < 5; i++) this.b.push([r() * 6.3, .12 + r() * .25, .3 + r() * .5, r() * 6.3, .35 + r() * .55, i % 2]) },
    draw: function (g, t, p, pan, S) {
      var w = S.w, h = S.h, c = this.c; g.fillStyle = rgb(c[0]); g.fillRect(-4, -4, w + 8, h + 8); g.globalCompositeOperation = "lighter";
      this.b.forEach(function (b, i) { var x = w * (.5 + Math.cos(t * b[1] * .6 + b[0]) * .34) + pan.x * .4, y = h * (.5 + Math.sin(t * b[1] * .5 + b[3]) * .32) + pan.y * .4, r = Math.max(w, h) * b[4], col = mixc(c[1], c[2], b[5] ? .75 : .15); var q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, rgb(col, .55 * b[2] + .15)); q.addColorStop(1, rgb(col, 0)); g.fillStyle = q; g.fillRect(0, 0, w, h) });
      g.globalCompositeOperation = "source-over"
    }
  };

  BD.image = {
    prep: function (S, sc) { this.img = sc && sc._bmp; this.c = [h2r(S.pal[0]), h2r(S.pal[1]), h2r(S.pal[2])] },
    draw: function (g, t, p, pan, S) {
      var w = S.w, h = S.h, im = this.img; if (!im) { BD.gradient.draw.call(this, g, t, p, pan, S); return }
      var iw = im.width || im.naturalWidth, ih = im.height || im.naturalHeight, k = Math.max(w / iw, h / ih) * 1.22, dw = iw * k, dh = ih * k;
      g.drawImage(im, (w - dw) / 2 + pan.x * .6, (h - dh) / 2 + pan.y * .6, dw, dh); this.real = true
    }
  };
  /* gradient.draw uses this.b when called as fallback from image — give image its own blobs */
  BD.image.prep0 = BD.image.prep; BD.image.prep = function (S, sc) { BD.gradient.prep.call(this, S); this.img = sc && sc._bmp };

  /* ───────────── Photoreal backdrops (v2) ─────────────
     Natural light, atmospheric depth, real sky/sea/mountain/rain-on-glass behaviour. Tileable noise table keeps per-frame cost low. */
  var NS = 128, NT = null;
  function ntab() {
    if (NT) return NT; NT = new Float32Array(NS * NS); var r = RS(991), acc = new Float32Array(NS * NS), amp = .5, tot = 0, i, y, x;
    for (var o = 0; o < 5; o++) {
      var f = 4 << o, L = new Float32Array(f * f); for (i = 0; i < L.length; i++) L[i] = r();
      for (y = 0; y < NS; y++) {
        var fy = y * f / NS, iy = Math.floor(fy), ty = fy - iy; ty = ty * ty * (3 - 2 * ty); var y0 = iy % f, y1 = (iy + 1) % f;
        for (x = 0; x < NS; x++) { var fx = x * f / NS, ix = Math.floor(fx), tx = fx - ix; tx = tx * tx * (3 - 2 * tx); var x0 = ix % f, x1 = (ix + 1) % f, a = L[y0 * f + x0], b = L[y0 * f + x1], c = L[y1 * f + x0], d = L[y1 * f + x1]; acc[y * NS + x] += amp * (a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty) }
      }
      tot += amp; amp *= .5
    }
    for (i = 0; i < acc.length; i++) NT[i] = cl((acc[i] / tot - .5) * 2.1 + .5, 0, 1); return NT
  }
  function N(x, y) { var T = NT || ntab(), ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy; ix &= 127; iy &= 127; var jx = (ix + 1) & 127, jy = (iy + 1) & 127, a = T[iy << 7 | ix], b = T[iy << 7 | jx], c = T[jy << 7 | ix], d = T[jy << 7 | jx]; return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy }
  function ss(a, b, x) { var t = cl((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }
  function gauss(r) { return (r() + r() + r() + r() - 2) * 1.2 }
  var SKYV = [
    { top: [44, 84, 148], mid: [132, 174, 214], hor: [255, 206, 152], sun: [255, 216, 160], cl: [255, 228, 200], cd: [96, 88, 112], cov: [.44, .68] },
    { top: [28, 36, 92], mid: [156, 96, 134], hor: [255, 148, 98], sun: [255, 172, 112], cl: [255, 196, 176], cd: [58, 46, 86], cov: [.52, .76] },
    { top: [104, 126, 156], mid: [156, 174, 192], hor: [224, 228, 228], sun: [255, 248, 236], cl: [240, 244, 248], cd: [108, 120, 136], cov: [.36, .62] },
    { top: [14, 26, 64], mid: [58, 84, 134], hor: [246, 168, 130], sun: [255, 190, 140], cl: [236, 190, 190], cd: [40, 48, 84], cov: [.5, .74] }
  ];
  function makeSky(S, v, hzPx, sunU) {
    var w = S.w, h = S.h, gh = Math.max(8, Math.round(hzPx + h * .06)), gc = mk(4, gh), gx = gc.getContext("2d"), q = gx.createLinearGradient(0, 0, 0, gh);
    q.addColorStop(0, rgb(v.top)); q.addColorStop(.42, rgb(mixc(v.top, v.mid, .7))); q.addColorStop(.78, rgb(v.mid)); q.addColorStop(.95, rgb(v.hor)); q.addColorStop(1, rgb(v.hor)); gx.fillStyle = q; gx.fillRect(0, 0, 4, gh);
    var cwid = Math.round(w * 1.7), chh = Math.max(16, Math.round(hzPx)), cw = 420, chn = Math.max(24, Math.round(cw * chh / cwid)), cc = mk(cw, chn), cg = cc.getContext("2d"), id = cg.createImageData(cw, chn), D = id.data, sd = S.rs() * 60;
    for (var j = 0; j < chn; j++) {
      var qq = 1 - j / chn, pz = .12 + qq, ty = 11 / pz * ((chh / cwid) / .182) + sd, fade = ss(0, .2, qq) * (.55 + .45 * ss(.05, .5, qq));
      for (var i = 0; i < cw; i++) {
        var tx = i * 128 / cw, d = N(tx, ty) * .55 + N(tx * 2.7 + 9, ty * 2.3) * .3 + N(tx * 7.1 + 3, ty * 5.9) * .15, d2 = N(tx + 1.2, ty + 1.4) * .55 + N((tx + 1.2) * 2.7 + 9, (ty + 1.4) * 2.3) * .3 + N((tx + 1.2) * 7.1 + 3, (ty + 1.4) * 5.9) * .15,
          dens = ss(v.cov[0], v.cov[1], d), lit = cl(.5 + (d - d2) * 7, 0, 1), c = mixc(mixc(v.cd, v.mid, .35), v.cl, .15 + .85 * lit), ed = 1 - dens; c = mixc(c, v.cl, ed * .35 * lit); c = mixc(c, v.hor, (1 - ss(0, .45, qq)) * .55);
        var k = (j * cw + i) * 4; D[k] = c[0]; D[k + 1] = c[1]; D[k + 2] = c[2]; D[k + 3] = dens * fade * 255
      }
    }
    cg.putImageData(id, 0, 0); return { g: gc, gh: gh, c: cc, cwid: cwid, chh: chh }
  }
  function drawSky(g, S, sk, t, pan, speed, hzPx) {
    var W2 = S.w * 1.12, X0 = -.06 * S.w + pan.x * .5; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high";
    g.drawImage(sk.g, X0, -.04 * S.h + pan.y * .3, W2, sk.gh); return { X0: X0, W2: W2 }
  }
  function drawClouds(g, S, sk, t, pan, speed, hzPx) {
    var X0 = -.06 * S.w + pan.x * .5, off = (t * speed * S.w * .012) % sk.cwid, y = hzPx - sk.chh + pan.y * .4;
    for (var k = 0; k < 2; k++) g.drawImage(sk.c, X0 - off + k * sk.cwid, y, sk.cwid, sk.chh)
  }
  function sunGlow(g, S, x, y, col, k) {
    var U = S.U, R = U * (1.0 + .3 * k), q = g.createRadialGradient(x, y, 0, x, y, R); g.globalCompositeOperation = "lighter";
    q.addColorStop(0, rgb(col, .4 * k)); q.addColorStop(.1, rgb(col, .2 * k)); q.addColorStop(.4, rgb(mixc(col, [255, 120, 60], .4), .06 * k)); q.addColorStop(1, rgb(col, 0)); g.fillStyle = q; g.fillRect(x - R, y - R, R * 2, R * 2);
    var d = U * .022, q2 = g.createRadialGradient(x, y, 0, x, y, d); q2.addColorStop(0, "rgba(255,255,255," + Math.min(1, k * 1.2) + ")"); q2.addColorStop(.55, rgb(mixc(col, [255, 255, 255], .5), .8 * k)); q2.addColorStop(1, rgb(col, 0)); g.fillStyle = q2; g.fillRect(x - d, y - d, d * 2, d * 2); g.globalCompositeOperation = "source-over"
  }
  function birds(g, S, t, list, col) {
    var U = S.U / 720; g.strokeStyle = col; g.lineCap = "round";
    list.forEach(function (b) {
      var x = ((b.x + t * b.v * .012) % 1.3 - .15) * S.w, y = b.y * S.h + Math.sin(t * .6 + b.p) * 6 * U, s = b.s * U, fl = Math.sin(t * b.f + b.p) * .9; g.lineWidth = Math.max(1, s * .18);
      g.beginPath(); g.moveTo(x - s, y - fl * s * .8); g.quadraticCurveTo(x - s * .45, y - s * .5 - fl * s * .3, x, y); g.quadraticCurveTo(x + s * .45, y - s * .5 - fl * s * .3, x + s, y - fl * s * .8); g.stroke()
    })
  }
  function mkBirds(r, n, y0, y1) { var a = [], cx = r(), cy = y0 + r() * (y1 - y0); for (var i = 0; i < n; i++) a.push({ x: cx + (r() - .5) * .12, y: cy + (r() - .5) * .05, s: 4 + r() * 4, v: .7 + r() * .3, f: 7 + r() * 3, p: r() * 6 }); return a }

  BD.seascape = {
    real: true,
    prep: function (S) {
      var r = S.rs, w = S.w, h = S.h; this.v = SKYV[(r() * 3 | 0) % 3]; if (S.seed % 5 === 0) this.v = SKYV[3];
      this.hz = .54 + r() * .06; this.su = .3 + r() * .4; this.hzPx = h * this.hz; this.sk = makeSky(S, this.v, this.hzPx);
      this.sw = Math.round(Math.min(260, w / 4.5)); this.sh = Math.round(this.sw * (h * (1.06 - this.hz)) / (w * 1.12)); this.wc = mk(this.sw, this.sh); this.wid = this.wc.getContext("2d").createImageData(this.sw, this.sh); this.sd = r() * 90;
      this.gl = []; for (var i = 0; i < 170; i++) this.gl.push([gauss(r), r(), r() * 6.3, 2 + r() * 6, r()]); this.birds = r() < .6 ? mkBirds(r, 4, .22, .4) : null
    },
    draw: function (g, t, p, pan, S) {
      var w = S.w, h = S.h, U = S.U / 720, v = this.v, hz = this.hzPx, W2 = w * 1.12, X0 = -.06 * w + pan.x * .5, su = this.su + (p - .5) * .03, sx = X0 + su * W2, sy = hz - h * .075;
      drawSky(g, S, this.sk, t, pan, 1, hz); var over = v === SKYV[2] ? .45 : 1; sunGlow(g, S, sx, sy, v.sun, over); drawClouds(g, S, this.sk, t, pan, 1, hz); sunGlow(g, S, sx, sy, v.sun, .22 * over);
      if (this.birds) birds(g, S, t, this.birds, "rgba(20,20,30,.55)");
      /* sea */
      var sw = this.sw, sh = this.sh, D = this.wid.data, hor = v.hor, mid = v.mid, deep = mixc(v.top, [6, 38, 50], .62), sd = this.sd, sp = 5.2, k = 0, sunc = v.sun, suU = su;
      for (var j = 0; j < sh; j++) {
        var q = (j + .5) / sh, z = 1 / (q * 1.15 + .06), cosv = Math.min(1, q * 1.7 + .03), F = .05 + .95 * Math.pow(1 - cosv, 4.2), hh = ss(0, .25, q), pw = .012 + .17 * q;
        for (var i = 0; i < sw; i++) {
          var u = (i + .5) / sw, wx = (u - .5) * z * 8.5 + sd, wz = z * 8.5 - t * sp * .35, a = wx * 1.15, b = wz * 1.15,
            h0 = N(a, b) + .3 * N(a * 3.7 + 5, b * 3.7 - t * .9), hx = N(a + .7, b) + .3 * N((a + .7) * 3.7 + 5, b * 3.7 - t * .9), hy = N(a, b + .7) + .3 * N(a * 3.7 + 5, (b + .7) * 3.7 - t * .9), slx = (hx - h0) * 3.2, slz = (hy - h0) * 3.2;
          var rf = cl(.1 + q * .55 + slz * .5, 0, 1), rc = mixc(hor, mid, rf), br = .82 + slz * .55 + slx * .1, dc = .5 + h0 * .55;
          var cr = (deep[0] * dc * (1 - F) + rc[0] * br * F), cg = (deep[1] * dc * (1 - F) + rc[1] * br * F), cb = (deep[2] * dc * (1 - F) + rc[2] * br * F);
          var du = (u - suU + slx * .012) / pw, path = Math.exp(-du * du), sp2 = ss(.56, .92, N(a * 2.4 + 3, b * 2.4 + 7 + t * .35) * .6 + h0 * .25 + slz * .5), sun = path * (.22 * (1 - q * .5) + sp2 * 1.5 * (.4 + hh * .6));
          cr += sunc[0] * sun; cg += sunc[1] * sun; cb += sunc[2] * sun;
          var hz2 = Math.exp(-q * 11) * .65; cr = cr + (hor[0] - cr) * hz2; cg = cg + (hor[1] - cg) * hz2; cb = cb + (hor[2] - cb) * hz2;
          D[k] = cr > 255 ? 255 : cr; D[k + 1] = cg > 255 ? 255 : cg; D[k + 2] = cb > 255 ? 255 : cb; D[k + 3] = 255; k += 4
        }
      }
      this.wc.getContext("2d").putImageData(this.wid, 0, 0); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high";
      var yb = hz - 1, hb = h * 1.06 - yb; g.drawImage(this.wc, X0, yb, W2, hb);
      /* sparkling glints on the sun path (full resolution) */
      g.globalCompositeOperation = "lighter"; g.lineCap = "round"; var gl = this.gl, wl = h * 1.06 - hz;
      for (var n = 0; n < gl.length; n++) {
        var e = gl[n], qq = Math.pow(e[1], 1.5), pw2 = .012 + .17 * qq, x = X0 + (suU + e[0] * pw2 * 1.1) * W2, y = hz + qq * wl, fl = Math.pow(Math.max(0, Math.sin(t * (2.5 + e[4] * 7) + e[2])), 3), len = (3 + e[3] * qq * 2.2) * U * (S.w > S.h ? 1.2 : 1);
        if (fl < .05) continue; g.strokeStyle = rgb(mixc(sunc, [255, 255, 255], .4), fl * (.35 + (1 - qq) * .5) * over); g.lineWidth = (.8 + qq * 2.2) * U; g.beginPath(); g.moveTo(x - len, y); g.lineTo(x + len, y); g.stroke()
      }
      g.globalCompositeOperation = "source-over"; this.sun = { x: sx, y: sy, col: v.sun, k: over }
    }
  };

  BD.sky = {
    real: true,
    prep: function (S) {
      var r = S.rs, h = S.h, w = S.w; this.v = SKYV[(r() * 4 | 0)]; this.hz = .8; this.hzPx = h * this.hz; this.sk = makeSky(S, this.v, this.hzPx); this.birds = mkBirds(r, 6, .18, .45); this.su0 = .25 + r() * .5;
      var lw = Math.round(w * 1.4), c = mk(lw, Math.round(h * .3)), q = c.getContext("2d"), sd = r() * 60, hh = c.height; q.beginPath(); q.moveTo(0, hh);
      for (var x = 0; x <= lw; x += 4) { var yy = hh * .82 - (N(x * .05 + sd, sd) * .8 + N(x * .2 + 3, sd) * .15) * hh * .7; q.lineTo(x, yy) } q.lineTo(lw, hh); q.closePath();
      var gr = q.createLinearGradient(0, 0, 0, hh); gr.addColorStop(0, rgb(mixc(this.v.hor, [10, 14, 22], .86))); gr.addColorStop(1, "rgb(8,11,17)"); q.fillStyle = gr; q.fill(); this.hill = c
    },
    draw: function (g, t, p, pan, S) {
      var w = S.w, h = S.h, v = this.v, hz = this.hzPx, W2 = w * 1.12, X0 = -.06 * w + pan.x * .5, sx = X0 + (this.su0 + p * .08) * W2, sy = hz - h * (.2 - p * .06);
      drawSky(g, S, this.sk, t, pan, 1, hz); sunGlow(g, S, sx, sy, v.sun, v === SKYV[2] ? .5 : .9); drawClouds(g, S, this.sk, t, pan, 3.2, hz); sunGlow(g, S, sx, sy, v.sun, .28);
      birds(g, S, t, this.birds, "rgba(14,16,24,.6)");
      g.fillStyle = "rgb(8,11,17)"; g.fillRect(0, hz + h * .1, w, h); var lw = this.hill.width; g.drawImage(this.hill, (w - lw) / 2 + pan.x * .9, hz - this.hill.height * .5 + pan.y * .6 + h * .09, lw, this.hill.height);
      this.sun = { x: sx, y: sy, col: v.sun, k: .8 }
    }
  };

  BD.mountains = {
    real: true,
    prep: function (S) {
      var r = S.rs, w = S.w, h = S.h, U = S.U / 720; this.v = SKYV[(r() * 4 | 0)]; var v = this.v; this.hzPx = h * .7; this.sk = makeSky(S, v, this.hzPx); this.su = .25 + r() * .5;
      var lw = Math.round(w * 1.45), far = mixc(v.hor, v.mid, .25), ground = [12, 18, 28], L = this.L = [], base = [.62, .68, .74, .82, .93], amp = [.11, .13, .15, .17, .2];
      for (var li = 0; li < 5; li++) {
        var c = mk(lw, h), q = c.getContext("2d"), t01 = li / 4, col = mixc(mixc(far, [90, 100, 120], .3), ground, Math.pow(t01, .8)), sd = r() * 100 + li * 17, f = .9 + li * .5;
        var pts = []; for (var x = 0; x <= lw; x += 3) { var xx = x / lw * 22 * f, ri = 1 - Math.abs(N(xx * 1.0 + sd, 5 + li * 3) * 2 - 1), r2 = 1 - Math.abs(N(xx * 3.1 + sd, 9 + li) * 2 - 1), r3 = N(xx * 8 + sd, 2) ; pts.push(h * base[li] - h * amp[li] * (Math.pow(ri, 1.6) * .8 + r2 * .22 + r3 * .06)) }
        var gr = q.createLinearGradient(0, h * (base[li] - amp[li]), 0, h * (base[li] + .12)); gr.addColorStop(0, rgb(col)); gr.addColorStop(1, rgb(mixc(col, v.hor, .35 * (1 - t01 * .8))));
        q.beginPath(); q.moveTo(0, h); for (var i = 0; i < pts.length; i++) q.lineTo(i * 3, pts[i]); q.lineTo(lw, h); q.closePath(); q.fillStyle = gr; q.fill();
        q.lineJoin = "round"; q.beginPath(); for (i = 0; i < pts.length; i++) i ? q.lineTo(i * 3, pts[i]) : q.moveTo(0, pts[i]); q.strokeStyle = rgb(mixc(v.sun, [255, 255, 255], .2), .16 + .26 * (1 - t01)); q.lineWidth = 1.6 * U; q.stroke();
        L.push(c)
      }
      var mw = 256, mh = 40, mc = mk(mw, mh), mg = mc.getContext("2d"), id = mg.createImageData(mw, mh), D = id.data; for (var j = 0; j < mh; j++) for (i = 0; i < mw; i++) { var d = ss(.35, .75, N(i * .5 + sd0(r), j * 1.6) * .8 + N(i * 1.9, j * 4) * .2) * Math.sin(j / mh * Math.PI), k = (j * mw + i) * 4; D[k] = v.hor[0]; D[k + 1] = v.hor[1]; D[k + 2] = v.hor[2]; D[k + 3] = d * 150 }
      mg.putImageData(id, 0, 0); this.mist = mc; this.birds = mkBirds(r, 5, .3, .45)
      function sd0(rr) { return 3 }
    },
    draw: function (g, t, p, pan, S) {
      var w = S.w, h = S.h, v = this.v, hz = this.hzPx, W2 = w * 1.12, X0 = -.06 * w + pan.x * .5, sx = X0 + this.su * W2, sy = h * .36;
      drawSky(g, S, this.sk, t, pan, 1, hz); sunGlow(g, S, sx, sy, v.sun, v === SKYV[2] ? .45 : 1); drawClouds(g, S, this.sk, t, pan, 1.3, hz);
      g.globalCompositeOperation = "lighter"; for (var k = 0; k < 7; k++) { var an = (k - 3) * .2 + Math.sin(t * .15 + k) * .03 + 1.57, L = h * 1.3, x2 = sx + Math.cos(an) * L, y2 = sy + Math.sin(an) * L, wd = L * .07, q = g.createLinearGradient(sx, sy, x2, y2); q.addColorStop(0, rgb(v.sun, .1 + .04 * Math.sin(t * .4 + k * 2))); q.addColorStop(1, rgb(v.sun, 0)); g.fillStyle = q; g.beginPath(); g.moveTo(sx, sy); g.lineTo(x2 - wd, y2); g.lineTo(x2 + wd, y2); g.closePath(); g.fill() } g.globalCompositeOperation = "source-over";
      birds(g, S, t, this.birds, "rgba(20,22,32,.5)");
      for (var li = 0; li < 5; li++) {
        var c = this.L[li], lw = c.width; g.drawImage(c, (w - lw) / 2 + pan.x * (.12 + li * .3), pan.y * (.08 + li * .22) + (li === 4 ? h * .02 : 0), lw, h);
        if (li < 4) { var mw = w * 1.5, off = (t * (6 + li * 4) * (S.U / 720)) % mw, my = h * ([.6, .66, .74, .84][li]) - h * .06; g.globalAlpha = .55 - li * .1; g.drawImage(this.mist, -off - w * .1, my, mw, h * .16); g.drawImage(this.mist, mw - off - w * .1, my, mw, h * .16); g.globalAlpha = 1 }
      }
      this.sun = { x: sx, y: sy, col: v.sun, k: .9 }
    }
  };

  BD.bokeh = {
    real: true,
    prep: function (S) {
      var r = S.rs, w = S.w, h = S.h, U = S.U / 720, cols = [[255, 188, 98], [255, 214, 150], [120, 176, 255], [255, 84, 96], [150, 255, 200], [255, 255, 255], [255, 140, 200]], wt = [.28, .2, .16, .1, .06, .12, .08], L = [], i;
      for (i = 0; i < 150; i++) { var q = r(), ci = 0, a = 0; for (var k = 0; k < wt.length; k++) { a += wt[k]; if (q < a) { ci = k; break } } L.push({ x: r() * 1.2 - .1, y: .15 + Math.pow(r(), .8) * .8, r: (5 + Math.pow(r(), 2) * 38) * U, c: cols[ci], a: .35 + r() * .55, z: r() }) }
      this.L = L; this.can = [.12, .55, 1].map(function (bs) {
        var c = mk(w * 1.2, h * 1.2), g = c.getContext("2d"), bg = g.createLinearGradient(0, 0, 0, c.height); bg.addColorStop(0, "#04060d"); bg.addColorStop(.55, "#0c1424"); bg.addColorStop(.85, "#241a22"); bg.addColorStop(1, "#1a1320"); g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height); var cgl = g.createRadialGradient(c.width * .5, c.height * .78, 0, c.width * .5, c.height * .78, c.width * .6); cgl.addColorStop(0, "rgba(255,150,80,.22)"); cgl.addColorStop(.5, "rgba(120,90,160,.1)"); cgl.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = cgl; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = "lighter";
        L.forEach(function (o) { var R = Math.max(1.6 * U, o.r * (.25 + bs * .85)), x = (o.x + .1) * w, y = (o.y + .1) * h, al = o.a * (R > 4 * U ? Math.min(1, (o.r * .6) / R * 1.2 + .15) : 1) * .8, q = g.createRadialGradient(x, y, 0, x, y, R); q.addColorStop(0, rgb(o.c, al * .55)); q.addColorStop(.78, rgb(o.c, al * .75)); q.addColorStop(.93, rgb(mixc(o.c, [255, 255, 255], .3), al)); q.addColorStop(1, rgb(o.c, 0)); g.fillStyle = q; g.beginPath(); g.arc(x, y, R, 0, 6.3); g.fill() });
        return c
      });
      this.cars = []; for (i = 0; i < 7; i++) this.cars.push({ y: .62 + r() * .16, v: (.02 + r() * .035) * (r() < .5 ? 1 : -1), x: r(), r: (14 + r() * 26) * U, c: r() < .5 ? [255, 70, 70] : [255, 240, 210], p: r() });
      var dr = this.dr = [], n = Math.round(46 * (w * h) / (720 * 1280) * 1.3 + 22); for (i = 0; i < n; i++) dr.push({ x: r(), y: r(), r: (3 + Math.pow(r(), 2.2) * 15) * U });
      this.run = []; for (i = 0; i < 6; i++) this.run.push({ x: .1 + r() * .8, y0: r() * .4, r: (5 + r() * 6) * U, v: .03 + r() * .05, p: r() * 20, tr: [] });
      this.mf = mk(2, 2)
    },
    draw: function (g, t, p, pan, S) {
      var w = S.w, h = S.h, U = S.U / 720, C = this.can, f = .5 + .5 * Math.sin(t * .55 + 1), fi = f * 2, a = Math.min(1, fi), b = Math.max(0, fi - 1), cw = C[0].width, ch = C[0].height, ox = -(cw - w) / 2 + pan.x * .5, oy = -(ch - h) / 2 + pan.y * .4;
      g.drawImage(C[1], ox, oy); if (fi < 1) { g.globalAlpha = 1 - a; g.drawImage(C[0], ox, oy); g.globalAlpha = 1 } else { g.globalAlpha = b; g.drawImage(C[2], ox, oy); g.globalAlpha = 1 }
      g.globalCompositeOperation = "lighter";
      this.cars.forEach(function (c) { var x = (((c.x + t * c.v) % 1.3 + 1.3) % 1.3 - .15) * w, y = c.y * h + pan.y * .3, R = c.r * (1.1 + .4 * (1 - f)), q = g.createRadialGradient(x, y, 0, x, y, R); q.addColorStop(0, rgb(c.c, .4)); q.addColorStop(.8, rgb(c.c, .5)); q.addColorStop(.93, rgb(mixc(c.c, [255, 255, 255], .4), .7)); q.addColorStop(1, rgb(c.c, 0)); g.fillStyle = q; g.beginPath(); g.arc(x, y, R, 0, 6.3); g.fill() });
      g.globalCompositeOperation = "source-over";
      /* raindrops on the glass: each drop is a tiny inverted, in-focus lens of the city behind it */
      var src = C[2];
      function drop(x, y, r, tall) {
        var rx = r, ry = r * (tall || 1.15); g.save(); g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 6.3); g.clip();
        var sr = r * 3.4; g.translate(x, y); g.scale(1, -1); g.drawImage(src, x - ox - sr, y - oy - sr, sr * 2, sr * 2, -rx * 1.2, -ry * 1.2, rx * 2.4, ry * 2.4); g.restore();
        var q = g.createRadialGradient(x, y + ry * .15, ry * .3, x, y, ry * 1.05); q.addColorStop(0, "rgba(0,0,0,0)"); q.addColorStop(.7, "rgba(0,0,0,.18)"); q.addColorStop(1, "rgba(0,0,0,.6)"); g.fillStyle = q; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 6.3); g.fill();
        g.fillStyle = "rgba(255,255,255,.65)"; g.beginPath(); g.ellipse(x - rx * .35, y - ry * .45, rx * .22, ry * .14, -.5, 0, 6.3); g.fill(); g.strokeStyle = "rgba(255,255,255,.14)"; g.lineWidth = Math.max(1, r * .12); g.beginPath(); g.ellipse(x, y, rx, ry, 0, .2, 2.9); g.stroke()
      }
      this.dr.forEach(function (d) { drop(d.x * w, d.y * h, d.r, 1.12) });
      this.run.forEach(function (d) {
        var cyc = 9 + d.p % 4, tt = (t + d.p) % cyc, mvT = Math.max(0, Math.min(1, tt / (cyc * .8))), y = (d.y0 + Math.pow(mvT, 1.6) * .75 * d.v / .05) * h; if (y > h + 30 || mvT >= 1) return;
        var x = d.x * w + Math.sin(tt * 1.3 + d.p) * 3 * U; g.strokeStyle = "rgba(190,210,255,.035)"; g.lineWidth = d.r * .7; g.lineCap = "round"; g.beginPath(); g.moveTo(x, d.y0 * h); g.lineTo(x, y); g.stroke(); drop(x, y, d.r, 1.35)
      });
      this.mood = 1
    }
  };

  BD.forest = {
    real: true,
    prep: function (S) {
      var r = S.rs, w = S.w, h = S.h, U = S.U / 720; this.v = SKYV[r() < .5 ? 0 : 2]; var v = this.v, lw = Math.round(w * 1.4), fog = mixc(v.hor, [200, 220, 215], .4), L = this.L = [];
      this.su = .6 + r() * .25;
      for (var li = 0; li < 5; li++) {
        var c = mk(lw, h), q = c.getContext("2d"), t01 = li / 4, col = mixc(mixc(fog, [92, 116, 104], .5), [18, 28, 22], Math.pow(t01, 1.15)), n = 14 + li * 9, wd = (2.5 + li * 5.2) * U;
        for (var i = 0; i < n; i++) {
          var x = r() * lw, tw = wd * (.6 + r() * .8), lean = (r() - .5) * .03 * h, top = -h * .1, gr = q.createLinearGradient(x - tw, 0, x + tw, 0); gr.addColorStop(0, rgb(mixc(col, [0, 0, 0], .15))); gr.addColorStop(.5, rgb(mixc(col, v.sun, .22 * (1 - t01)))); gr.addColorStop(1, rgb(mixc(col, [0, 0, 0], .22)));
          q.fillStyle = gr; q.beginPath(); q.moveTo(x - tw, h); q.lineTo(x - tw * .75 + lean, top); q.lineTo(x + tw * .75 + lean, top); q.lineTo(x + tw, h); q.closePath(); q.fill();
          q.globalAlpha = .18; q.strokeStyle = rgb(mixc(col, [0, 0, 0], .5)); q.lineWidth = Math.max(1, tw * .06); for (var k = 0; k < 5; k++) { var xx = x - tw * .6 + r() * tw * 1.2; q.beginPath(); q.moveTo(xx, h); q.lineTo(xx + lean * .8, top); q.stroke() } q.globalAlpha = 1
        }
        q.globalCompositeOperation = "source-atop"; var fg = q.createLinearGradient(0, 0, 0, h); fg.addColorStop(0, rgb(fog, .12 + .1 * (1 - t01))); fg.addColorStop(.5, rgb(fog, .3 * (1 - t01 * .85))); fg.addColorStop(1, rgb(fog, .55 * (1 - t01 * .9))); q.fillStyle = fg; q.fillRect(0, 0, lw, h);
        q.globalCompositeOperation = "source-over"; var cc = mixc(col, [4, 12, 8], .45 - t01 * .2);
        for (i = 0; i < 70 + li * 10; i++) { var bx = r() * lw, by = r() * h * (.16 + t01 * .06), br = (14 + r() * 40 + li * 8) * U, bg2 = q.createRadialGradient(bx, by, 0, bx, by, br); bg2.addColorStop(0, rgb(cc, .8)); bg2.addColorStop(1, rgb(cc, 0)); q.fillStyle = bg2; q.fillRect(bx - br, by - br, br * 2, br * 2) }
        if (li >= 3) { q.fillStyle = rgb(mixc(col, [4, 10, 8], .35)); for (i = 0; i < 90; i++) { var fx = r() * lw, fh = (30 + r() * 90) * U * (.6 + t01), lean2 = (r() - .5) * fh * .8; q.beginPath(); q.moveTo(fx - 3 * U, h); q.quadraticCurveTo(fx + lean2 * .2, h - fh * .6, fx + lean2, h - fh); q.quadraticCurveTo(fx + lean2 * .3 + 3 * U, h - fh * .55, fx + 3 * U, h); q.fill() } }
        L.push(c)
      }
      this.sh = []; for (i = 0; i < 6; i++) this.sh.push({ a: -.18 + i * .09 + (r() - .5) * .05, w: .05 + r() * .09, p: r() * 6.3, k: .5 + r() * .5 })
    },
    draw: function (g, t, p, pan, S) {
      var w = S.w, h = S.h, v = this.v, sx = w * this.su + pan.x * .3, sy = -h * .08, bgc = mixc(v.hor, [255, 255, 235], .35), q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, rgb(mixc(v.mid, [170, 200, 190], .5))); q.addColorStop(1, rgb(mixc(v.hor, [200, 222, 214], .4))); g.fillStyle = q; g.fillRect(-w * .1, -h * .1, w * 1.2, h * 1.2);
      sunGlow(g, S, sx, sy + h * .12, v.sun, .75);
      for (var li = 0; li < 5; li++) {
        var c = this.L[li], lw = c.width; g.drawImage(c, (w - lw) / 2 + pan.x * (.15 + li * .35) + Math.sin(t * .3 + li) * 2, pan.y * (.1 + li * .2), lw, h);
        if (li === 1 || li === 3) {
          g.globalCompositeOperation = "lighter"; this.sh.forEach(function (s) {
            var an = 1.57 + s.a + Math.sin(t * .12 + s.p) * .02, L = h * 1.4, x2 = sx + Math.cos(an) * L, y2 = sy + Math.sin(an) * L, wd = L * s.w, gr = g.createLinearGradient(sx, sy, x2, y2), al = (.07 + .05 * Math.sin(t * .35 + s.p)) * s.k * (li === 1 ? 1 : .7);
            gr.addColorStop(0, rgb(v.sun, al * 1.5)); gr.addColorStop(1, rgb(v.sun, 0)); g.fillStyle = gr; g.beginPath(); g.moveTo(sx, sy); g.lineTo(x2 - wd, y2); g.lineTo(x2 + wd, y2); g.closePath(); g.fill()
          }); g.globalCompositeOperation = "source-over"
        }
      }
      this.sun = { x: sx, y: sy + h * .12, col: v.sun, k: .6 }
    }
  };


  /* ───────────── 3D worlds (WebGL city kit → 2D film pipeline) ───────────── */
  var W3 = null;
  function w3get(S) {
    if (W3) return W3; if (!W.G3D || !W.W3D) return null;
    var wrap = D.createElement("div"); wrap.style.cssText = "position:fixed;left:-9999px;top:0;width:" + S.w + "px;height:" + S.h + "px;pointer-events:none"; D.body.appendChild(wrap);
    var r = null; try { r = W.G3D.create(wrap, { height: S.h, bg: [.7, .75, .82], fog: .012, shadowR: 9, shadow: 1024, dpr: 1 }) } catch (e) { }
    if (!r) { try { wrap.remove() } catch (e2) { } return null }
    W3 = { r: r, wrap: wrap, K: W.W3D.make(r, {}), snaps: {}, cur: null }; return W3
  }
  function w3free() { if (W3) { try { W3.wrap.remove() } catch (e) { } W3 = null } }
  var CN = { red: [.75, .1, .1], "قرمز": [.75, .1, .1], blue: [.12, .25, .65], "آبی": [.12, .25, .65], green: [.12, .45, .22], "سبز": [.12, .45, .22], black: [.07, .07, .08], "مشکی": [.07, .07, .08], white: [.9, .9, .88], "سفید": [.9, .9, .88], yellow: [.9, .72, .12], "زرد": [.9, .72, .12], orange: [.9, .4, .08], "نارنجی": [.9, .4, .08], pink: [.9, .45, .6], "صورتی": [.9, .45, .6], purple: [.45, .2, .6], "بنفش": [.45, .2, .6], gray: [.45, .46, .5], grey: [.45, .46, .5], "خاکستری": [.45, .46, .5], brown: [.38, .24, .14], "قهوه‌ای": [.38, .24, .14], navy: [.08, .12, .3] };
  function castOf(K, T, S, w, i) {
    var cs = S.cast; if (!cs || !cs.length) return null; var m = /(?:cast|photo|@|عکس|نفر)\s*([1-9۱-۹])/.exec(w), k = i % cs.length; if (m) { var dg = m[1].charCodeAt(0); k = (dg >= 1776 ? dg - 1776 : +m[1]) - 1; if (k < 0 || k >= cs.length) k = i % cs.length }
    T.cast = T.cast || {}; if (!T.cast[k]) T.cast[k] = K.photoTex(cs[k].an, k + 1); return { ph: T.cast[k], c: cs[k] }
  }
  function makeActor(K, a, i, T, S, world) {
    var w = String(a.who || "").toLowerCase(), d = { act: a.act || "walk" }, ct = castOf(K, T, S, w, i);
    d.female = /woman|girl|lady|she\b|female|mother|queen|زن|دختر|خانم|مادر|بانو/.test(w) || (!/man|boy|he\b|male|father|مرد|پسر|آقا|پدر/.test(w) && i % 2 === 1);
    d.kid = /child|kid|boy|girl|baby|son\b|daughter|بچه|پسر|دختر|کودک/.test(w) && !/woman|man\b/.test(w); d.old = /old|elder|grand|senior|پیر|مسن/.test(w);
    d.coat = /coat|jacket|کت|پالتو|بارانی/.test(w); d.dress = d.female && /dress|پیراهن/.test(w);
    for (var k in CN) if (w.indexOf(k) >= 0) { d.top = CN[k]; break }
    if (/blond|بلوند/.test(w)) d.hair = [.72, .6, .36]; if (/gr[ae]y hair|white hair|مو.?سفید/.test(w)) d.hair = [.7, .7, .72];
    if (ct) { d.photo = ct.ph; d.female = !!ct.c.female; d.jacket = !!ct.c.jacket; d.kid = false; d.hs = d.female ? "long" : "short"; if (!d.female && ct.c.cap) d.cap = true; if (/cap|کلاه/.test(w)) d.cap = true; d.sleeve = ct.c.jacket ? "long" : "short"; d.lip = null }
    var side = i % 2 ? -1 : 1, act = d.act;
    if (world === "park") { if (act === "walk" || act === "run") { d.from = [-3.2, 1.3 + i * .8]; d.to = [3.2, 1.3 + i * .8]; d.x = d.from[0]; d.z = d.from[1] } else { d.x = -1.2 + i * 2.3; d.z = 1.2 + (i % 2) * .5; d.yaw = Math.PI / 2 } return K.Actor(d) }
    if (act === "walk" || act === "run") { d.from = [-16 + i * 3, side * 9.4]; d.to = [16 + i * 3, side * 9.4]; d.x = d.from[0]; d.z = d.from[1] }
    else if (act === "sit") { d.x = 6 + (i > 1 ? 26 : 0); d.z = side * 10.4; d.yaw = side > 0 ? Math.PI / 2 : -Math.PI / 2 }
    else { d.x = -2 + i * 2.4; d.z = side * 8.7; d.yaw = side > 0 ? Math.PI / 2 : -Math.PI / 2 }
    return K.Actor(d)
  }
  function parkFx(self, g, r, t, S) {
    var cm = r.cam, cy = Math.cos(cm.yaw), sy = Math.sin(cm.yaw), cp = Math.cos(cm.pitch), sp = Math.sin(cm.pitch), f = [-sy * cp, -sp, -cy * cp], rt = [cy, 0, -sy], up = [rt[1] * f[2] - rt[2] * f[1], rt[2] * f[0] - rt[0] * f[2], rt[0] * f[1] - rt[1] * f[0]], L = r.light.dir, zc = L[0] * f[0] + L[1] * f[1] + L[2] * f[2], th = Math.tan((cm.fov || .72) / 2);
    if (zc > .08) { self.sun = { x: S.w / 2 + (L[0] * rt[0] + L[1] * rt[1] + L[2] * rt[2]) / zc / th * S.h / 2, y: S.h / 2 - (L[0] * up[0] + L[1] * up[1] + L[2] * up[2]) / zc / th * S.h / 2, col: [255, 214, 150], k: .9 } } else self.sun = null;
    if (!self.bk) { var rr = RS(S.seed + 9); self.bk = []; for (var i = 0; i < 34; i++) self.bk.push([rr(), rr() * .5, .012 + rr() * .05, .05 + rr() * .12, rr() * 6.3]) }
    g.save(); g.globalCompositeOperation = "lighter"; self.bk.forEach(function (b) { var x = (b[0] + Math.sin(t * .1 + b[4]) * .01) * S.w, y = b[1] * S.h, R = b[2] * S.U, gr = g.createRadialGradient(x, y, 0, x, y, R); gr.addColorStop(0, "rgba(255,220,150," + b[3] * .5 + ")"); gr.addColorStop(.85, "rgba(255,206,130," + b[3] * .7 + ")"); gr.addColorStop(1, "rgba(255,200,120,0)"); g.fillStyle = gr; g.beginPath(); g.arc(x, y, R, 0, 6.3); g.fill() }); g.restore()
  }
  BD.world = {
    real: true,
    prep: function (S, sc) {
      var T = w3get(S); this.T = T; this.sc = sc; if (!T) return; var K = T.K, key = sc.world + "|" + (sc.world === "park" ? "dusk" : sc.time) + "|" + (sc.world === "tower" ? sc.floors : 0);
      var sn = T.snaps[key]; if (!sn) { if (sc.world === "tower") K.setTiers(sc.floors); var o = K.buildScene(sc.world, "ext", { time: sc.world === "park" ? "dusk" : sc.time }); sn = T.snaps[key] = o.snap; sn.cam = o.cam }
      this.sn = sn; this.lt = -1;
      var acts = (sc.actors && sc.actors.length ? sc.actors : (sc.shot === "follow" || sc.shot === "closeup" ? [{ who: "", act: sc.shot === "closeup" ? "talk" : "walk" }] : [])); var has3 = sc.world === "street" || sc.world === "park"; if (S.cast && S.cast.length && !acts.length && sc.world === "park") acts = [{ who: "cast1", act: "talk" }]; this.actors = has3 ? acts.map(function (a, i) { return makeActor(K, a, i, T, S, sc.world) }) : [];
      if (sc.world === "park" && this.actors.length) { var ax = 0, az = 0; this.actors.forEach(function (a) { ax += a.from ? (a.from[0] + a.to[0]) / 2 : a.x; az += a.from ? (a.from[1] + a.to[1]) / 2 : a.z }); ax /= this.actors.length; az /= this.actors.length; this.base = { t: [ax * .2, .3, az * .2], d: 2.7, yaw: Math.PI + .15, pitch: .05 } } else this.base = this.sn.cam;
      var self = this; this.actors.forEach(function (a) { for (var q = 0; q < 6; q++) K.stepActor(a, .2) })
    },
    draw: function (g, t, p, pan, S) {
      var T = this.T; if (!T) { g.fillStyle = "#10141c"; g.fillRect(0, 0, S.w, S.h); return }
      var r = T.r, K = T.K, sc = this.sc; if (T.cur !== this) { K.use(this.sn); T.cur = this; this.lt = -1 }
      var dt = this.lt < 0 ? 0 : cl(t - this.lt, 0, .1); this.lt = t; K.stepDyn(dt); this.actors.forEach(function (a) { K.stepActor(a, dt) });
      var c = (sc.world === "street" || (sc.world === "park" && (sc.shot === "follow" || sc.shot === "closeup"))) ? K.shotCam(sc.shot, p, { actors: this.actors, tight: sc.world === "park" }) : K.shotBase(sc.shot, p, this.base); if (sc.world === "park" && c.pitch > .2) c.pitch = .2; Object.assign(r.cam, c);
      r.begin(); if (sc.world === "street") K.drawDyn(); this.actors.forEach(function (a) { K.drawActor(a) });
      if (this.sn.sky) r.draw(r.geo.sphere, W.G3D.M.trs(r.cam.t, null, [-100, -100, -100]), { c: [1, 1, 1], tex: this.sn.sky, unlit: true, sh: false, rim: 0 }); r.end();
      g.drawImage(r.cv, 0, 0, S.w, S.h);
      if (sc.world === "park") parkFx(this, g, r, t, S)
    }
  };

  /* ───────────── Overlay FX ───────────── */
  function makeFx(kind, S) {
    var r = RS(S.seed + 77), n = kind === "rain" ? 140 : kind === "snow" ? 150 : kind === "embers" ? 60 : kind === "dust" ? 46 : 0, a = [], pc = h2r(S.pal[2]), soft = glowSprite([255, 244, 224]), mist = null;
    for (var i = 0; i < n; i++) a.push([r(), r(), .4 + r() * 1.2, r() * 6.3, .3 + r() * .7, r()]);
    if (kind === "mist") { var mw = 128, mh = 40, c = mk(mw, mh), q = c.getContext("2d"), id = q.createImageData(mw, mh), sd = r() * 50; for (var y = 0; y < mh; y++) for (var x = 0; x < mw; x++) { var d = ss(.38, .8, N(x + sd, y * 2.2 + sd)) * Math.sin(y / mh * Math.PI), k = (y * mw + x) * 4; id.data[k] = 225; id.data[k + 1] = 232; id.data[k + 2] = 240; id.data[k + 3] = d * 110 } q.putImageData(id, 0, 0); mist = c }
    return function (g, t) {
      var w = S.w, h = S.h, U = S.U / 720;
      if (kind === "mist") { var mw2 = w * 1.6, off = (t * 9 * U) % mw2; g.globalAlpha = .55; for (var k = 0; k < 2; k++) { g.drawImage(mist, -off + k * mw2 - w * .3, h * .52, mw2, h * .5) } g.globalAlpha = .3; for (k = 0; k < 2; k++) g.drawImage(mist, -((t * 5 * U) % mw2) + k * mw2 - w * .1, h * .3, mw2, h * .4); g.globalAlpha = 1 }
      else if (kind === "dust") { /* out-of-focus motes drifting through a light beam; nearer = larger, softer, faster */
        g.globalCompositeOperation = "lighter"; a.forEach(function (p) {
          var dz = .3 + p[5] * .9, x = ((p[0] + Math.sin(t * .17 * p[4] + p[3]) * .03 * dz + t * .004 * dz) % 1 + 1) % 1 * w, y = (((p[1] - t * .012 * dz) % 1) + 1) % 1 * h, R = (3 + p[2] * 7 * dz * dz) * U * (1 + .2 * Math.sin(t * .9 + p[3])), al = (.1 + .5 * Math.max(0, Math.sin(t * p[4] * 1.1 + p[3]))) * (.35 + .65 * (1 - dz * .5)) * (dz > .9 ? .5 : 1);
          g.globalAlpha = Math.min(1, al); g.drawImage(soft, x - R, y - R, R * 2, R * 2)
        }); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"
      }
      else if (kind === "snow") { a.forEach(function (p) { var dz = .35 + p[5] * .85, x = (((p[0] + Math.sin(t * .5 * dz + p[3]) * .025 + t * .01) % 1) + 1) % 1 * w, y = (((p[1] + t * .055 * dz) % 1) + 1) % 1 * h, R = (1 + p[2] * 2.4 * dz * dz) * U; g.globalAlpha = Math.min(1, .25 + dz * .55) * (dz > .95 ? .6 : 1); g.drawImage(soft, x - R * 1.7, y - R * 1.7, R * 3.4, R * 3.4); g.globalAlpha = Math.min(1, .35 + dz * .4); g.fillStyle = "#fff"; g.beginPath(); g.arc(x, y, R * .55, 0, 6.3); g.fill() }); g.globalAlpha = 1 }
      else if (kind === "embers") { g.globalCompositeOperation = "lighter"; a.forEach(function (p) { var x = ((p[0] + Math.sin(t * .6 + p[3]) * .04) % 1 + 1) % 1 * w, y = (((p[1] - t * .06 * p[4]) % 1) + 1) % 1 * h; g.fillStyle = "rgba(255," + (120 + p[4] * 90 | 0) + ",60," + (.35 + .4 * Math.sin(t * 5 * p[4] + p[3])) + ")"; g.beginPath(); g.arc(x, y, p[2] * 1.6 * U, 0, 6.3); g.fill() }); g.globalCompositeOperation = "source-over" }
      else if (kind === "rain") { g.lineCap = "round"; [0, 1, 2].forEach(function (L) { g.strokeStyle = "rgba(200,215,240," + (.1 + L * .09) + ")"; g.lineWidth = (.7 + L * .55) * U; g.beginPath(); for (var i = L; i < a.length; i += 3) { var p = a[i], sp = .75 + p[4] * .7 + L * .45, x = p[0] * w * 1.15 - ((t * sp * .1) % 1) * w * .1, y = (((p[1] + t * sp) % 1) + 1) % 1 * h * 1.1 - 30 * U, len = (14 + 22 * p[2]) * (.6 + L * .5) * U; g.moveTo(x, y); g.lineTo(x - len * .12, y + len) } g.stroke() }) }
    }
  }

  /* ───────────── Compositor ───────────── */
  var grainTile = null;
  function grainCanvas() { if (grainTile) return grainTile; var c = mk(256, 256), g = c.getContext("2d"), id = g.createImageData(256, 256), r = RS(5); for (var i = 0; i < id.data.length; i += 4) { var v = r() * 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255 } g.putImageData(id, 0, 0); return (grainTile = c) }
  function camOf(sc, p) {
    var e = eio(p), z = 1, px = 0, py = 0;
    switch (sc.cam) { case "push": z = 1 + .12 * e; break; case "pull": z = 1.13 - .12 * e; break; case "panl": z = 1.06; px = mx(.5, -.5, e); break; case "panr": z = 1.06; px = mx(-.5, .5, e); break; default: z = 1.04 + .02 * Math.sin(p * 3); px = Math.sin(p * 2.4) * .3; py = Math.cos(p * 2) * .2 }
    return { z: z, x: px, y: py }
  }
  function Engine(cv, script, opt) {
    var S = { w: cv.width, h: cv.height, U: Math.min(cv.width, cv.height), pal: script.pal, seed: opt.seed || 7 }, g = cv.getContext("2d"), self = this, tr = .8;
    this.script = script; this.S = S; this.cv = cv; this.tr = tr;
    var t0 = 0; this.starts = script.scenes.map(function (s, i) { var st = t0; t0 += s.d - (i < script.scenes.length - 1 ? tr : 0); return st }); this.total = t0 + .2;
    this.sc = script.scenes.map(function (sc, i) {
      var bd = Object.create(BD[sc.bg] || BD.gradient), s2 = { cast: script.cast, w: S.w, h: S.h, U: S.U, pal: S.pal, seed: S.seed + i * 31, rs: RS(S.seed + i * 131 + 3) };
      bd.prep(s2, sc); return { sc: sc, bd: bd, fx: makeFx(sc.fx, S), S2: s2 }
    });
    this.fxOverall = null; this.q = 2; var PW = Math.max(8, S.w >> 2), PH = Math.max(8, S.h >> 2), pa = mk(PW, PH), pb = mk(Math.max(4, S.w >> 4), Math.max(4, S.h >> 4)), pc2 = mk(Math.max(4, S.w >> 4), Math.max(4, S.h >> 4)), M = mk(S.w, S.h), M2 = mk(S.w, S.h), lastT = 0, slow = 0, real = false;
    function flare(g, sun, w, h, U, a) {
      var x = sun.x, y = sun.y; if (x < -w * .2 || x > w * 1.2 || y < -h * .2 || y > h * 1.2) return; var c = sun.col, k = (sun.k || 1) * a; g.save(); g.globalCompositeOperation = "lighter";
      var st = g.createLinearGradient(x - w * .55, y, x + w * .55, y); st.addColorStop(0, rgb(c, 0)); st.addColorStop(.5, rgb(mixc(c, [255, 255, 255], .5), .32 * k)); st.addColorStop(1, rgb(c, 0)); g.fillStyle = st; g.fillRect(x - w * .55, y - U * .0035, w * 1.1, U * .007);
      var cx = w / 2, cy = h / 2, vx = cx - x, vy = cy - y, gh = [[.35, .035, .05], [.75, .02, .035], [1.25, .05, .04], [1.7, .03, .05]], tint = [[255, 190, 120], [120, 200, 255], [255, 120, 160], [160, 255, 200]];
      gh.forEach(function (q, i) { var gx = x + vx * q[0], gy = y + vy * q[0], R = U * q[1] * 1.6, gr = g.createRadialGradient(gx, gy, 0, gx, gy, R); gr.addColorStop(0, rgb(tint[i], 0)); gr.addColorStop(.8, rgb(tint[i], q[2] * k)); gr.addColorStop(1, rgb(tint[i], 0)); g.fillStyle = gr; g.beginPath(); for (var j = 0; j < 6; j++) { var an = j * Math.PI / 3 + .3; j ? g.lineTo(gx + Math.cos(an) * R, gy + Math.sin(an) * R) : g.moveTo(gx + Math.cos(an) * R, gy + Math.sin(an) * R) } g.closePath(); g.fill() });
      g.restore()
    }
    function drawScene(g, i, lt, cam, alpha) {
      var o = self.sc[i], s = o.sc, p = cl(lt / s.d, 0, 1), c = camOf(s, p), U = S.U, pan = { x: c.x * U * .045, y: c.y * U * .03 }, rl = !!o.bd.real, hs = rl ? 1 : .35, sdd = o.S2.seed * .37;
      /* handheld: slow organic drift + breathing, never a perfect robot move */
      var hx = (vn(lt * .55 + sdd, 3.1) - .5) * U * .014 * hs, hy = (vn(lt * .47 + sdd, 8.7) - .5) * U * .011 * hs + Math.sin(lt * 1.9) * U * .0012 * hs, hr = (vn(lt * .38 + sdd, 5.3) - .5) * .0075 * hs, hb = 1 + (vn(lt * .3 + sdd, 1.7) - .5) * .008 * hs;
      g.save(); g.globalAlpha = alpha == null ? 1 : alpha;
      g.translate(S.w / 2, S.h / 2); g.scale(c.z * (cam || 1) * hb * (rl ? 1.012 : 1), c.z * (cam || 1) * hb * (rl ? 1.012 : 1)); g.rotate(hr); g.translate(-S.w / 2 + hx, -S.h / 2 + hy);
      o.bd.draw(g, lt, p, pan, S); if (o.bd.sun) { var sf = ez(seg(lt, 0, .8)) * (1 - ez(seg(lt, s.d - .5, s.d))); flare(g, o.bd.sun, S.w, S.h, U, .8 * sf) } g.restore(); if (rl) real = true;
      g.save(); g.globalAlpha = alpha == null ? 1 : alpha; o.fx(g, lt); g.restore();
    }
    function wrap(g, text, maxW) {
      var words = text.split(" "), lines = [], cur = "";
      words.forEach(function (w) { var test = cur ? cur + " " + w : w; if (g.measureText(test.replace(/\*/g, "")).width > maxW && cur) { lines.push(cur); cur = w } else cur = test }); if (cur) lines.push(cur); return lines
    }
    function drawText(g, s, lt, alpha) {
      if (s.bg === "land") { if (s.title) drawBig(g, { title: s.title, sub: "", tag: "", d: s.d, bg: "land" }, lt, alpha); if (s.sub) drawSubtitle(g, s, lt, alpha); return }
      drawBig(g, s, lt, alpha)
    }
    function drawSubtitle(g, s, lt, alpha) {
      var w = S.w, h = S.h, U = S.U, rtl = isRTL(s.sub), por = h > w, k = Math.min(ez(seg(lt, .3, .9)), ez(seg(s.d - lt - self.tr * .35, 0, .45))); if (k <= .002) return;
      g.save(); g.globalAlpha = (alpha == null ? 1 : alpha) * k; var fs = U * (por ? .047 : .036), maxW = w * (por ? .86 : .66); g.font = "600 " + fs + "px " + FONT; g.direction = rtl ? "rtl" : "ltr"; g.textAlign = "center"; g.textBaseline = "middle";
      var lines = wrap(g, s.sub, maxW), lh = fs * 1.38, bh = lines.length * lh, cy = h * (por ? .86 : .88) - bh / 2 + lh / 2, grd = g.createLinearGradient(0, h - bh - U * .16, 0, h); grd.addColorStop(0, "rgba(0,0,0,0)"); grd.addColorStop(1, "rgba(0,0,0,.55)"); g.fillStyle = grd; g.fillRect(0, h - bh - U * .2, w, bh + U * .2);
      g.shadowColor = "rgba(0,0,0,.8)"; g.shadowBlur = fs * .45; g.fillStyle = "#fff"; lines.forEach(function (ln, i) { g.fillText(ln.replace(/\*/g, ""), w / 2, cy + i * lh + (1 - k) * 8) }); g.restore()
    }
    function drawBig(g, s, lt, alpha) {
      if (!s.title && !s.sub) return; var w = S.w, h = S.h, U = S.U, pal = S.pal, hi = h2r(pal[2]), rtl = isRTL(s.title + s.sub), por = h > w;
      var inT = lt, outT = s.d - lt - self.tr * .35, k = Math.min(ez(seg(inT, .35, 1)), ez(seg(outT, 0, .5))); if (k <= .002 && lt > .5) return;
      g.save(); g.globalAlpha = (alpha == null ? 1 : alpha); g.direction = rtl ? "rtl" : "ltr"; g.textAlign = "center"; g.textBaseline = "alphabetic";
      var maxW = w * (por ? .84 : .62), fs = U * (por ? .105 : .08); if (s.title.length > 40) fs *= .86; if (s.title.length > 64) fs *= .86;
      var lines, lh, tries = 0; do { g.font = "700 " + fs + "px " + FONT; lines = wrap(g, s.title, maxW); lh = fs * 1.14; if (lines.length * lh > h * .36) fs *= .9; else break } while (++tries < 6);
      var subFs = fs * .36, subLines = []; if (s.sub) { g.font = "500 " + subFs + "px " + FONT; subLines = wrap(g, s.sub, maxW * 1.02) }
      var blockH = lines.length * lh + (subLines.length ? subFs * .9 + subLines.length * subFs * 1.45 : 0), cy = por ? h * .6 : h * .5, y0 = cy - blockH / 2, cx = w / 2;
      g.shadowColor = "rgba(0,0,0,.55)"; g.shadowBlur = fs * .5;
      if (s.tag) { var ta = ez(seg(lt, .15, .7)) * k; g.font = "700 " + subFs * .78 + "px " + FONT; g.fillStyle = rgb(hi, ta); g.shadowBlur = 0; var tg = rtl ? s.tag : s.tag.toUpperCase().split("").join(" "); g.fillText(tg, cx, y0 - lh * .55 - (1 - ta) * 10); g.shadowBlur = fs * .5 }
      var wi = 0; g.font = "700 " + fs + "px " + FONT;
      lines.forEach(function (ln, li) {
        var y = y0 + (li + .85) * lh, parts = ln.split(" ");
        if (rtl) { var a = ez(seg(lt, .4 + li * .18, 1.1 + li * .18)) * k; g.globalAlpha = (alpha == null ? 1 : alpha) * a; var hl = /\*[^*]+\*/.test(ln); g.fillStyle = hl ? rgb(mixc(hi, [255, 255, 255], .35)) : "#fff"; g.fillText(ln.replace(/\*/g, ""), cx, y + (1 - a) * fs * .4); g.globalAlpha = alpha == null ? 1 : alpha; wi += parts.length; return }
        var ws = parts.map(function (p) { return g.measureText(p.replace(/\*/g, "") + " ").width }), tot = ws.reduce(function (a, b) { return a + b }, 0) - g.measureText(" ").width, x = cx - tot / 2; g.textAlign = "left";
        parts.forEach(function (pw, pi) {
          var hl = /^\*.*\*$/.test(pw), txt = pw.replace(/\*/g, ""), a = ez(seg(lt, .4 + wi * .11, 1.0 + wi * .11)) * k, sc2 = 1 + (1 - a) * .08;
          g.save(); g.globalAlpha = (alpha == null ? 1 : alpha) * a; g.translate(x + ws[pi] / 2 - g.measureText(" ").width / 2, y + (1 - a) * fs * .45); g.scale(sc2, sc2); g.textAlign = "center";
          if (hl) { g.fillStyle = rgb(mixc(hi, [255, 255, 255], .3)); g.shadowColor = rgb(hi, .55); g.shadowBlur = fs * .7 } else g.fillStyle = "#fff";
          g.fillText(txt, 0, 0); g.restore(); x += ws[pi]; wi++
        }); g.textAlign = "center"
      });
      if (subLines.length) { g.shadowBlur = subFs * .6; g.font = "500 " + subFs + "px " + FONT; var sy = y0 + lines.length * lh + subFs * .5; subLines.forEach(function (ln, i) { var a = ez(seg(lt, .4 + wi * .11 + .2, 1.3 + wi * .11 + .2)) * k; g.globalAlpha = (alpha == null ? 1 : alpha) * a * .9; g.fillStyle = "rgba(245,242,234,1)"; g.fillText(ln, cx, sy + (i + 1) * subFs * 1.45 + (1 - a) * 12) }) }
      var la = ez(seg(lt, .2, .9)) * k; g.shadowBlur = 0; g.globalAlpha = (alpha == null ? 1 : alpha) * la * .8; g.fillStyle = rgb(hi); var lw = U * .09 * la; g.fillRect(cx - lw / 2, y0 - lh * (s.tag ? .95 : .7), lw, Math.max(2, U * .004));
      g.restore()
    }
    this.frame = function (t) {
      var n = self.sc.length, i = 0; for (var k = 0; k < n; k++) if (t >= self.starts[k]) i = k;
      var s = self.sc[i].sc, lt = t - self.starts[i], nextI = i + 1 < n ? i + 1 : -1, overlapStart = s.d - tr;
      var TT = [], nowT = performance.now(); real = false;
      if (lastT) { var dt = nowT - lastT; if (dt > 44) slow++; else if (slow > 0 && dt < 30) slow -= .25; if (slow > 18 && self.q > 0) { self.q--; slow = 0 } } lastT = nowT;
      g.globalCompositeOperation = "source-over"; g.globalAlpha = 1; g.fillStyle = S.pal[0]; g.fillRect(0, 0, S.w, S.h);
      if (nextI >= 0 && lt > overlapStart) {
        var f = ez((lt - overlapStart) / tr), tx = s.tx, bt = t - self.starts[nextI];
        drawScene(g, i, lt, tx === "zoom" ? 1 + f * .35 : 1, tx === "zoom" || tx === "fade" ? 1 - f : 1);
        if (tx === "wipe") { g.save(); g.beginPath(); g.rect(0, 0, S.w * f, S.h); g.clip(); drawScene(g, nextI, bt, 1, 1); g.restore(); g.fillStyle = "rgba(255,255,255," + (.5 * Math.sin(f * Math.PI)) + ")"; g.fillRect(S.w * f - 2, 0, 3, S.h) }
        else { drawScene(g, nextI, bt, tx === "zoom" ? .8 + .2 * f : 1, tx === "zoom" ? f : tx === "flash" ? (f > .5 ? 1 : 0) : f); if (tx === "flash") { g.fillStyle = "rgba(255,250,235," + (Math.sin(f * Math.PI) * .85) + ")"; g.fillRect(0, 0, S.w, S.h) } }
        TT.push([s, lt, 1 - f], [self.sc[nextI].sc, bt, f])
      } else { drawScene(g, i, lt, 1, 1); TT.push([s, lt, 1]) }
      /* ── camera & lens ── */
      var w = S.w, h = S.h, pc = h2r(S.pal[1]), cq = self.q, a2;
      g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "low";
      var qa = pa.getContext("2d"), qb = pb.getContext("2d"), qc = pc2.getContext("2d");
      qa.globalCompositeOperation = "copy"; qa.drawImage(cv, 0, 0, pa.width, pa.height); qb.globalCompositeOperation = "copy"; qb.drawImage(pa, 0, 0, pb.width, pb.height);
      /* depth of field: edges fall out of focus (soft lens), centre stays crisp */
      if (cq >= 1) {
        var mg = M.getContext("2d"); mg.globalCompositeOperation = "copy"; mg.drawImage(pa, 0, 0, w, h); mg.globalCompositeOperation = "destination-in";
        var rg = mg.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .4, w / 2, h / 2, Math.max(w, h) * .75); rg.addColorStop(0, "rgba(0,0,0,0)"); rg.addColorStop(1, "rgba(0,0,0,.8)"); mg.fillStyle = rg; mg.fillRect(0, 0, w, h); g.drawImage(M, 0, 0)
      }
      /* bloom + warm halation from highlights only (squared = threshold) */
      qc.globalCompositeOperation = "copy"; qc.drawImage(pb, 0, 0); qc.globalCompositeOperation = "multiply"; qc.drawImage(pb, 0, 0); qc.globalCompositeOperation = "multiply"; qc.fillStyle = "rgb(255,205,170)"; qc.fillRect(0, 0, pc2.width, pc2.height);
      g.globalCompositeOperation = "screen"; g.globalAlpha = real ? .5 : .4; g.drawImage(pc2, 0, 0, w, h); g.globalAlpha = real ? .1 : .2; g.drawImage(pa, 0, 0, w, h); g.globalAlpha = 1;
      /* lateral chromatic aberration, strongest at the edges */
      if (cq >= 2 && real) {
        var m2 = M2.getContext("2d"); m2.globalCompositeOperation = "copy"; m2.drawImage(cv, 0, 0); g.globalCompositeOperation = "source-over"; g.fillStyle = "#000"; g.fillRect(0, 0, w, h);
        [[255, 0, 0, 1.008], [0, 255, 0, 1.004], [0, 0, 255, 1.0005]].forEach(function (ch) { var mg = M.getContext("2d"); mg.globalCompositeOperation = "copy"; mg.drawImage(M2, (w - w * ch[3]) / 2, (h - h * ch[3]) / 2, w * ch[3], h * ch[3]); mg.globalCompositeOperation = "multiply"; mg.fillStyle = "rgb(" + ch[0] + "," + ch[1] + "," + ch[2] + ")"; mg.fillRect(0, 0, w, h); g.globalCompositeOperation = "lighter"; g.drawImage(M, 0, 0) })
      }
      g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
      if (TT.length) { var sa = real ? .34 : 0; if (sa) { var cy2 = h > w ? h * .6 : h * .5, sg = g.createRadialGradient(w / 2, cy2, 0, w / 2, cy2, Math.max(w * .55, h * .32)); sg.addColorStop(0, "rgba(6,10,18," + sa + ")"); sg.addColorStop(1, "rgba(6,10,18,0)"); g.fillStyle = sg; g.fillRect(0, 0, w, h) } }
      TT.forEach(function (q) { drawText(g, q[0], q[1], q[2]) });
      /* grade: lifted blacks, gentle S-curve, split-tone, soft vignette, luminance grain */
      g.globalCompositeOperation = "lighten"; g.fillStyle = real ? "rgb(12,16,24)" : "rgb(6,6,10)"; g.fillRect(0, 0, w, h); g.globalCompositeOperation = "source-over";
      var vg = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .34, w / 2, h / 2, Math.max(w, h) * .78); vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,0,0," + (real ? .42 : .55) + ")"); g.fillStyle = vg; g.fillRect(0, 0, w, h);
      g.globalCompositeOperation = "soft-light"; g.globalAlpha = real ? .1 : .22; g.fillStyle = vgrad(g, 0, 0, 0, h, [[0, rgb(mixc(pc, [0, 0, 0], .3))], [1, rgb(h2r(S.pal[2]))]]); g.fillRect(0, 0, w, h);
      if (cq >= 1) { var mg2 = M.getContext("2d"); mg2.globalCompositeOperation = "copy"; mg2.drawImage(cv, 0, 0); g.globalCompositeOperation = "soft-light"; g.globalAlpha = real ? .38 : .15; g.drawImage(M, 0, 0) }
      g.globalCompositeOperation = "overlay"; g.globalAlpha = real ? .085 : .08; var gt = grainCanvas(), ox = (Math.random() * 256) | 0, oy = (Math.random() * 256) | 0, gs = 1.6; g.save(); g.translate(-ox * gs, -oy * gs); g.scale(gs, gs); g.fillStyle = g.createPattern(gt, "repeat"); g.fillRect(ox, oy, w / gs + 256, h / gs + 256); g.restore(); g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
      var fi = 1 - ez(seg(t, 0, .7)), fo = ez(seg(t, self.total - 1.0, self.total - .15)); if (fi > 0 || fo > 0) { g.fillStyle = "rgba(0,0,0," + Math.max(fi, fo) + ")"; g.fillRect(0, 0, w, h) }
    }
  }

  /* ───────────── Score (generative, WebAudio) ───────────── */
  function Score(mood, dur) {
    var AC = W.AudioContext || W.webkitAudioContext; if (!AC) return null;
    var ac = new AC(), dest = ac.createMediaStreamDestination(), master = ac.createGain(); master.gain.value = 0;
    var lp = ac.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 1400; lp.Q.value = .4;
    var dl = ac.createDelay(1); dl.delayTime.value = .34; var fb = ac.createGain(); fb.gain.value = .36; var dlp = ac.createBiquadFilter(); dlp.type = "lowpass"; dlp.frequency.value = 1800; var wet = ac.createGain(); wet.gain.value = .45;
    lp.connect(master); lp.connect(dl); dl.connect(dlp); dlp.connect(fb); fb.connect(dl); dlp.connect(wet); wet.connect(master); master.connect(dest);
    var N = function (n) { return 440 * Math.pow(2, (n - 69) / 12) };
    var prog = { calm: [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]], epic: [[50, 53, 57], [46, 50, 53], [53, 57, 60], [48, 52, 55]], tense: [[48, 51, 55], [44, 48, 51], [46, 50, 53], [43, 46, 50]], bright: [[48, 52, 55], [55, 59, 62], [57, 60, 64], [53, 57, 60]] }[mood] || [[57, 60, 64]], bpm = mood === "epic" ? 84 : mood === "bright" ? 100 : mood === "tense" ? 76 : 0, bar = 4.2;
    return {
      stream: dest.stream, ctx: ac,
      start: function () {
        try { ac.resume() } catch (e) { } var t0 = ac.currentTime + .05, i;
        master.gain.setValueAtTime(0, t0); master.gain.linearRampToValueAtTime(.5, t0 + 1.6); master.gain.setValueAtTime(.5, t0 + Math.max(1.7, dur - 1.8)); master.gain.linearRampToValueAtTime(0, t0 + dur);
        lp.frequency.setValueAtTime(500, t0); lp.frequency.linearRampToValueAtTime(2400, t0 + dur * .7); lp.frequency.linearRampToValueAtTime(900, t0 + dur);
        for (i = 0; i * bar < dur; i++) {
          var ch = prog[i % prog.length], bt = t0 + i * bar;
          ch.concat([ch[0] - 12]).forEach(function (n, k) { [-5, 4].forEach(function (d) { var o = ac.createOscillator(), gn = ac.createGain(); o.type = k === 3 ? "sine" : "triangle"; o.frequency.value = N(n + 12 * (k === 3 ? 0 : 0)); o.detune.value = d; gn.gain.setValueAtTime(0, bt); gn.gain.linearRampToValueAtTime(k === 3 ? .16 : .085, bt + 1.1); gn.gain.linearRampToValueAtTime(.0001, bt + bar + .8); o.connect(gn); gn.connect(lp); o.start(bt); o.stop(bt + bar + .9) }) });
          if (mood !== "calm") { /* soft arpeggio */ for (var a = 0; a < 8; a++) { var nt = ch[a % 3] + 12 + (a > 5 ? 12 : 0), at = bt + a * bar / 8, o = ac.createOscillator(), gn = ac.createGain(); o.type = "sine"; o.frequency.value = N(nt); gn.gain.setValueAtTime(0, at); gn.gain.linearRampToValueAtTime(.05, at + .02); gn.gain.exponentialRampToValueAtTime(.0005, at + .55); o.connect(gn); gn.connect(lp); o.start(at); o.stop(at + .6) } }
        }
        if (bpm) { var step = 60 / bpm; for (i = 0; i * step < dur - .5; i++) if (i % 2 === 0 || mood === "bright") { var kt = t0 + 2 + i * step; if (kt > t0 + dur - 1) break; var o2 = ac.createOscillator(), g2 = ac.createGain(); o2.type = "sine"; o2.frequency.setValueAtTime(110, kt); o2.frequency.exponentialRampToValueAtTime(44, kt + .14); g2.gain.setValueAtTime(.0001, kt); g2.gain.exponentialRampToValueAtTime(.32, kt + .01); g2.gain.exponentialRampToValueAtTime(.0001, kt + .28); o2.connect(g2); g2.connect(master); o2.start(kt); o2.stop(kt + .3) } }
      },
      stop: function () { try { master.gain.cancelScheduledValues(ac.currentTime); master.gain.setValueAtTime(0, ac.currentTime); ac.close() } catch (e) { } }
    }
  }


  /* ───────────── 3D land backdrop (World Lab): real terrain, sea, sky, weather, architecture ───────────── */
  var LH = null;
  function loadWorldLib() { return new Promise(function (res) { if (W.PHR_WORLD) return res(true); var sc = D.createElement("script"); sc.src = "worldlab.js"; sc.onload = function () { res(!!W.PHR_WORLD) }; sc.onerror = function () { res(false) }; D.head.appendChild(sc); setTimeout(function () { res(!!W.PHR_WORLD) }, 9000) }) }
  function landFree() { if (LH) { try { LH.w.destroy() } catch (e) { } try { LH.wrap.remove() } catch (e) { } LH = null } }
  function landHost(S) {
    if (LH && LH.sw === S.w && LH.sh === S.h && !LH.w.destroyed) return LH; landFree(); var P = W.PHR_WORLD; if (!P) return null;
    var wrap = D.createElement("div"); wrap.style.cssText = "position:fixed;left:-99999px;top:0;width:" + S.w + "px;height:" + S.h + "px;pointer-events:none"; D.body.appendChild(wrap);
    var w = null; try { w = P.create(wrap, { biome: "island", seed: 1, structures: [], trees: .8 }, { manual: true, fixed: true, keep: true, dpr: 1, noInput: true, quality: S.w * S.h > 700000 ? .8 : .9 }) } catch (e) { w = null }
    if (!w) { wrap.remove(); return null } LH = { wrap: wrap, w: w, key: "", sw: S.w, sh: S.h }; return LH
  }
  function landCfg(L) { return { biome: L.biome, seed: L.seed, structures: L.structures.map(function (t) { return { type: t } }), trees: 1 } }
  function shotFor(w, L) {
    var I = w.info, st = I.structs || [], P = W.PHR_WORLD, m = /^struct(\d)/.exec(L.focus), stc = m ? st[Math.min(+m[1], st.length - 1)] : null, rnd = hash32(L.seed + ":" + L.k + ":" + L.focus), a0 = (rnd % 628) / 100;
    var Hs = stc ? (P.STRUCT[stc.type].h || 10) * (stc.scale || 1) : (L.focus === "peak" ? 18 : 12), rad = stc ? stc.r : 55, c = w.pointOf(L.focus), sp;
    if (L.shot === "orbit") sp = { kind: "orbit", center: L.focus, r: rad * 2.2 + 60, h0: Hs * 1.1 + 30, h1: Hs * .6 + 14, a0: a0, a1: a0 + 1.05, lookH: Hs * .4 };
    else if (L.shot === "fly") { var d = 230, from = [clampN(c[0] + Math.cos(a0) * d, 250), clampN(c[1] + Math.sin(a0) * d, 250)]; sp = { kind: "fly", center: from, to: c, h0: 46, h1: 17 + Hs * .3, lookH: Hs * .35 } }
    else if (L.shot === "push") sp = { kind: "push", center: L.focus, a0: a0, r0: rad * 3 + 130, r1: rad * 1.3 + 32, h0: Hs + 42, h1: Hs * .35 + 9, lookH: Hs * .45 };
    else if (L.shot === "crane") sp = { kind: "crane", center: L.focus, a0: a0, sweep: .55, r0: rad * 1.7 + 55, r1: rad * 2.4 + 95, h0: 4, h1: Hs * 2 + 95, lookH: Hs * .4 };
    else { var dd = rad * 1.3 + 85; sp = { kind: "static", center: [clampN(c[0] + Math.cos(a0) * dd, 255), clampN(c[1] + Math.sin(a0) * dd, 255)], target: c, h0: 2.6, h1: 4.2, lookH: Hs * .55 } }
    if (L.rev) sp.reverse = true; sp.shake = .15; return sp
  }
  function clampN(v, m) { return v < -m ? -m : v > m ? m : v }
  BD.land = {
    real: true,
    prep: function (S, sc) { this.sc = sc; this.L = sc.land; this.key = landKey(sc.land); this.snap = null; this.lt = -1; this.n = 0 },
    draw: function (g, t, p, pan, S) {
      var H = landHost(S), L = this.L; if (!H) { g.fillStyle = "#10141c"; g.fillRect(0, 0, S.w, S.h); return }
      if (H.key !== this.key) { if (this.snap && p > .5) { g.drawImage(this.snap, 0, 0, S.w, S.h); return } H.w.rebuild(landCfg(L)); H.key = this.key }
      var w = H.w, dt = this.lt < 0 ? .016 : cl(t - this.lt, 0, .1); this.lt = t;
      w.setWeather(L.weather, t < .1); w.setTime(L.t0 + (L.t1 - L.t0) * p); w.renderAt(p, shotFor(w, L), dt); g.drawImage(w.canvas, 0, 0, S.w, S.h);
      if (p > .55 && (this.n++ % 10 === 0)) { if (!this.snap) this.snap = mk(S.w >> 1, S.h >> 1); this.snap.getContext("2d").drawImage(w.canvas, 0, 0, this.snap.width, this.snap.height) }
    }
  };

  /* ───────────── Recording ───────────── */
  function pickMime() {
    if (typeof MediaRecorder === "undefined") return null;
    var c = ["video/mp4;codecs=avc1.42E01E,mp4a.40.2", "video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"];
    for (var i = 0; i < c.length; i++) { try { if (MediaRecorder.isTypeSupported(c[i])) return c[i] } catch (e) { } } return ""
  }
  function loadBitmap(blob) { return (W.createImageBitmap ? W.createImageBitmap(blob) : new Promise(function (res, rej) { var im = new Image(); im.onload = function () { res(im) }; im.onerror = rej; im.src = URL.createObjectURL(blob) })) }
  function base() { try { return (0, eval)("WORKER_BASE_URL") } catch (e) { return "https://phraortes-api.esmaeilimatin20.workers.dev" } }
  async function fetchPhoto(prompt, size, seed) {
    var por = size[1] > size[0], dim = por ? [768, 1344] : size[0] > size[1] ? [1344, 768] : [1024, 1024], ctl = new AbortController(), tm = setTimeout(function () { ctl.abort() }, 70000);
    try {
      var r = await fetch(base() + "/api/img", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ prompt: prompt + ", cinematic photograph, natural light, high detail, no text", width: dim[0], height: dim[1], seed: seed, quality: "standard", engine: "auto" }), signal: ctl.signal });
      if (!r.ok) throw new Error("HTTP " + r.status); var b = await r.blob(); if (!b.size || b.type.indexOf("image") !== 0) throw new Error("bad image"); return await loadBitmap(b)
    } finally { clearTimeout(tm) }
  }

  /* Render + record. Resolves {blob, mime, ext, poster}. */
  async function produce(script, o, cv, hook) {
    hook = hook || {}; var eng = new Engine(cv, script, { seed: o.seed }), mime = pickMime(), score = o.music ? Score(script.mood, eng.total) : null, wl = null;
    if (hook.engine) hook.engine(eng);
    try { if (navigator.wakeLock) wl = await Promise.race([navigator.wakeLock.request("screen"), new Promise(function (r) { setTimeout(function () { r(null) }, 1200) })]) } catch (e) { }
    if (score) { try { await Promise.race([score.ctx.resume(), new Promise(function (r) { setTimeout(r, 700) })]) } catch (e) { } if (score.ctx.state !== "running") { try { score.stop() } catch (e) { } score = null } } /* a suspended audio context stalls the recorder on iOS: record silently instead */
    eng.frame(0);
    if (mime === null) { /* no MediaRecorder: play only */
      return await new Promise(function (res) { var t0 = performance.now(), dead = false; hook.cancel = function () { dead = true; res(null) }; (function loop() { if (dead) return; var t = (performance.now() - t0) / 1000; if (t >= eng.total) { res({ blob: null }); return } eng.frame(t); hook.prog && hook.prog(t / eng.total); requestAnimationFrame(loop) })() })
    }
    var stream = cv.captureStream(30); if (score) score.stream.getAudioTracks().forEach(function (tk) { stream.addTrack(tk) });
    var opts = { videoBitsPerSecond: 7e6 }; if (mime) opts.mimeType = mime; var rec; try { rec = new MediaRecorder(stream, opts) } catch (e) { rec = new MediaRecorder(stream) }
    var chunks = []; rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data) };
    var done = new Promise(function (res) { rec.onstop = function () { res() } });
    var poster = null, vis = true, onVis = function () { if (D.hidden) vis = false }; D.addEventListener("visibilitychange", onVis);
    rec.start(400); if (score) score.start();
    var cancelled = false; hook.cancel = function () { cancelled = true };
    await new Promise(function (res) {
      var t0 = performance.now(), tk = 0, fails = 0; setTimeout(res, (eng.total + 12) * 1000); /* hard failsafe: never hang */
      function sched() { var id = ++tk, f = function () { if (id !== tk) return; tk++; loop() }; requestAnimationFrame(f); setTimeout(f, 300) } /* timer fallback: rAF pauses when hidden */
      function loop() {
        if (cancelled) return res(); var t = (performance.now() - t0) / 1000; if (t >= eng.total) { try { eng.frame(eng.total - .01) } catch (fe) { } return res() }
        try { eng.frame(t) } catch (fe) { fails++; if (fails === 1 && W.console) console.warn('video frame', fe) } if (!poster && t > Math.min(2.2, eng.total * .3)) { try { poster = cv.toDataURL("image/jpeg", .7) } catch (e) { } }
        hook.prog && hook.prog(t / eng.total); sched()
      }
      loop()
    });
    hook.fin && hook.fin();
    try { rec.requestData() } catch (e) { }
    await new Promise(function (r) { setTimeout(r, 300) }); try { rec.stop() } catch (e) { }
    await Promise.race([done, new Promise(function (r) { setTimeout(r, 5000) })]); /* onstop can never fire on some iOS builds */
    try { if (score) score.stop() } catch (e) { }
    D.removeEventListener("visibilitychange", onVis); try { wl && wl.release() } catch (e) { } stream.getTracks().forEach(function (tk) { try { tk.stop() } catch (e) { } });
    if (cancelled) return null;
    var type = (rec.mimeType || mime || "video/webm").split(";")[0], blob = new Blob(chunks, { type: type }); if (!blob.size) throw new Error("the browser returned an empty recording — try again with the screen on");
    return { blob: blob, mime: type, ext: /mp4/.test(type) ? "mp4" : "webm", poster: poster, interrupted: !vis }
  }

  /* ───────────── Library (IndexedDB) ───────────── */
  var DB = null;
  function idb() { return DB || (DB = new Promise(function (res, rej) { try { var r = indexedDB.open("phr_vid", 1); r.onupgradeneeded = function () { r.result.createObjectStore("v", { keyPath: "id" }) }; r.onsuccess = function () { res(r.result) }; r.onerror = function () { rej(r.error) } } catch (e) { rej(e) } })) }
  function lib(op, arg) { return idb().then(function (d) { return new Promise(function (res, rej) { var tx = d.transaction("v", op === "list" ? "readonly" : "readwrite"), st = tx.objectStore("v"), q = op === "list" ? st.getAll() : op === "put" ? st.put(arg) : st.delete(arg); q.onsuccess = function () { res(q.result) }; q.onerror = function () { rej(q.error) } }) }) }
  async function libSave(rec) { try { await lib("put", rec); var all = (await lib("list")).sort(function (a, b) { return b.t - a.t }); for (var i = 4; i < all.length; i++) await lib("del", all[i].id) } catch (e) { } }

  /* ───────────── UI ───────────── */
  var UI = { cid: null, open: false, prompt: "", style: "cinematic", fmt: "9:16", len: 20, music: true, photos: false, cast: [], castEdit: null, busy: false, stage: "", pct: 0, err: "", res: null, items: [], cancel: null };
  function css() {
    if (D.getElementById("vsx-css")) return; var s = D.createElement("style"); s.id = "vsx-css";
    s.textContent = "#vsx{position:fixed;inset:0;z-index:100002;display:none;flex-direction:column;background:rgba(5,6,12,.98);color:#f4efe0;font-family:'Space Grotesk','Vazirmatn',-apple-system,system-ui,sans-serif}#vsx.on{display:flex}#vsx *{box-sizing:border-box}" +
      "#vsx .hd{display:flex;align-items:center;gap:10px;padding:calc(14px + env(safe-area-inset-top)) 16px 8px}#vsx .hd b{font:700 18px 'Space Grotesk',sans-serif;letter-spacing:-.02em;flex:1}#vsx .hd em{font:600 10px 'Space Mono',ui-monospace,monospace;color:#8c7a3c;letter-spacing:.14em;font-style:normal}" +
      "#vsx .x{width:38px;height:38px;border-radius:50%;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.06);color:#fff;font-size:18px;cursor:pointer}#vsx .bd{flex:1;overflow-y:auto;padding:6px 16px calc(34px + env(safe-area-inset-bottom));-webkit-overflow-scrolling:touch}" +
      "#vsx .cd{background:linear-gradient(170deg,#12142b,#0b0c1a);border:1px solid rgba(255,255,255,.09);border-radius:22px;padding:14px;margin-bottom:12px}#vsx .mn{font:700 10px 'Space Mono',ui-monospace,monospace;letter-spacing:.14em;color:#8f8ba6;text-transform:uppercase;margin-bottom:6px}" +
      "#vsx textarea{width:100%;min-height:92px;resize:vertical;background:#0a0d1f;border:1px solid #243366;border-radius:14px;color:#fff;padding:12px 14px;font:500 15.5px inherit;outline:0;-webkit-user-select:text;user-select:text}" +
      "#vsx .seg{display:flex;border:1px solid rgba(255,255,255,.12);border-radius:99px;overflow:hidden;margin:2px 0 10px}#vsx .seg button{flex:1;padding:9px 4px;background:none;border:0;color:#a9a58f;font:650 12.5px inherit;cursor:pointer;white-space:nowrap}#vsx .seg button.on{background:#f4f1ea;color:#12131f}" +
      "#vsx .sty{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:8px;margin-bottom:12px}#vsx .sty button{border:1px solid rgba(255,255,255,.1);border-radius:14px;padding:0;background:#0a0d1f;color:#fff;font:650 12.5px inherit;cursor:pointer;overflow:hidden;text-align:left}#vsx .sty button i{display:block;height:44px}#vsx .sty button span{display:block;padding:7px 9px}#vsx .sty button.on{border-color:#e8c468;box-shadow:0 0 0 1px #e8c468}" +
      "#vsx .cast{display:flex;gap:10px;flex-wrap:wrap;margin:6px 0 10px}#vsx .cc{position:relative;width:74px;text-align:center;font-size:11px}#vsx .cc img{width:74px;height:74px;border-radius:16px;object-fit:cover;display:block;border:1px solid rgba(255,255,255,.14)}#vsx .cc button{margin-top:4px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.06);color:inherit;border-radius:9px;font-size:11px;padding:3px 7px;margin-inline:1px}#vsx .cc .rm{position:absolute;top:-6px;right:-6px;width:22px;height:22px;border-radius:50%;padding:0;margin:0;background:#000a;border:1px solid #fff4}#vsx .cc .on{background:rgba(255,200,90,.25);border-color:rgba(255,200,90,.6)}#vsx .ced{position:relative;display:table;margin:8px auto;max-width:100%;touch-action:none;line-height:0}#vsx .ced img{max-width:100%;max-height:52vh;border-radius:14px;display:block;margin:auto}#vsx .ced i{position:absolute;border:2px solid #ffd27a;border-radius:50%;box-shadow:0 0 0 9999px rgba(0,0,0,.45);transform:translate(-50%,-50%);pointer-events:none}#vsx .tg{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:9px 0;font-size:13.5px;border-top:1px solid rgba(255,255,255,.07)}#vsx .tg small{display:block;color:#8d8670;font-size:11.5px;margin-top:2px}#vsx .sw{flex:none;width:44px;height:26px;border-radius:99px;background:#2a2512;border:0;position:relative;cursor:pointer}#vsx .sw::after{content:'';position:absolute;left:3px;top:3px;width:20px;height:20px;border-radius:50%;background:#8d8670;transition:all .2s}#vsx .sw.on{background:#e8c468}#vsx .sw.on::after{left:21px;background:#1a1405}" +
      "#vsx .bt{display:inline-flex;align-items:center;justify-content:center;gap:6px;border-radius:99px;padding:12px 20px;font:700 14px inherit;cursor:pointer;border:0;background:rgba(255,255,255,.09);color:#ebe8f7;margin:4px 6px 4px 0}#vsx .bt.g{background:linear-gradient(180deg,#f0d27a,#d9ab3c);color:#1a1405;border:0;width:100%;padding:14px}#vsx .bt.s{padding:9px 15px;font-size:12.5px}" +
      "#vsx .bar{height:7px;border-radius:7px;background:#1d1808;overflow:hidden;margin:10px 0 4px}#vsx .bar i{display:block;height:100%;background:linear-gradient(90deg,#e8c468,#fff3c4,#b88a2a,#e8c468);background-size:200% 100%;animation:vsbar 1.2s linear infinite;border-radius:7px;transition:width .25s}@keyframes vsbar{to{background-position:-200% 0}}#vsx .pv{display:block;margin:0 auto 6px;max-width:100%;max-height:52vh;border-radius:14px;background:#000;box-shadow:0 20px 50px -20px #000}" +
      "#vsx video{display:block;margin:0 auto 8px;max-width:100%;max-height:60vh;border-radius:14px;background:#000}#vsx .er{color:#ff9f9f;font-size:13px;margin:6px 0}#vsx .lb{display:flex;gap:10px;overflow-x:auto;padding-bottom:4px}#vsx .lb button{flex:none;width:92px;border:1px solid #2a2512;border-radius:12px;padding:0;background:#0a0d1f;overflow:hidden;cursor:pointer}#vsx .lb img{display:block;width:100%;height:120px;object-fit:cover}#vsx .lb span{display:block;font-size:10.5px;color:#a9a58f;padding:5px 6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
      "#vsx .ch{display:inline-block;border:1px solid rgba(232,196,104,.25);border-radius:99px;padding:6px 12px;margin:3px 4px 3px 0;color:#e8c468;font-size:12.5px;cursor:pointer;background:#120f07}#vsx .nt{font-size:12px;color:#8d8670;line-height:1.5;margin-top:8px}" +
      ".vsx-card{position:relative;max-width:360px;border-radius:24px;overflow:hidden;border:1px solid rgba(255,255,255,.09);background:linear-gradient(170deg,#12142b,#0b0c1a);box-shadow:0 18px 50px -18px rgba(0,0,0,.7);padding:8px;margin:6px 0;color:#f4f1ea;font-family:-apple-system,system-ui,sans-serif;direction:ltr;text-align:left}" +
      ".vsx-card .vt{position:relative;border-radius:18px;overflow:hidden;aspect-ratio:9/11;background:radial-gradient(120% 90% at 30% 20%,#5b3fa8,transparent 55%),radial-gradient(100% 80% at 80% 85%,#e0708a,transparent 55%),#10132b;display:flex;align-items:flex-end;cursor:pointer}" +
      ".vsx-card .vt img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.vsx-card .vt::after{content:'';position:absolute;inset:0;background:linear-gradient(100deg,transparent 30%,rgba(255,255,255,.16) 50%,transparent 70%);animation:vxsh 2.2s linear infinite}.vsx-card.ok .vt::after{display:none}@keyframes vxsh{from{transform:translateX(-60%)}to{transform:translateX(60%)}}" +
      ".vsx-card .cp{position:relative;z-index:2;display:flex;align-items:center;gap:8px;padding:14px;font-size:13.5px;text-shadow:0 1px 10px rgba(0,0,0,.45);width:100%}.vsx-card .cp i{flex:none;width:8px;height:8px;border-radius:50%;background:#fff;box-shadow:0 0 12px #fff;animation:vxbl 1.4s ease-in-out infinite}@keyframes vxbl{50%{opacity:.35}}.vsx-card .cp u{margin-left:auto;text-decoration:none;opacity:.85}" +
      ".vsx-card .pl{position:absolute;left:50%;top:50%;z-index:2;width:58px;height:58px;margin:-29px 0 0 -29px;border-radius:50%;background:rgba(10,10,22,.5);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);border:1px solid rgba(255,255,255,.3);display:none;place-items:center}.vsx-card.ok .pl{display:grid}.vsx-card .pl::after{content:'';border-left:15px solid #fff;border-top:10px solid transparent;border-bottom:10px solid transparent;margin-left:4px}" +
      ".vsx-card .ac{display:flex;justify-content:center;gap:6px;padding:10px 4px 6px}.vsx-card .ac button{border:0;border-radius:99px;padding:9px 16px;background:rgba(255,255,255,.07);color:#ebe8f7;font:600 12.5px/1 -apple-system,system-ui,sans-serif;cursor:pointer}.vsx-card .ac button:first-child{background:rgba(255,255,255,.14)}" +
      ".vsx-card .er{display:none;padding:14px 14px 16px 62px;position:relative}.vsx-card.bad .er{display:block}.vsx-card.bad .vt,.vsx-card.bad .ac{display:none}.vsx-card .er::before{content:'✦';position:absolute;left:14px;top:14px;width:38px;height:38px;border-radius:13px;background:rgba(232,196,104,.12);color:#e8c468;display:grid;place-items:center}.vsx-card .er b{display:block;font-size:15px}.vsx-card .er span{display:block;color:#a7a3b8;font-size:13px;margin:3px 0 10px}.vsx-card .er button{border:0;border-radius:99px;padding:8px 16px;background:#e8c468;color:#1a1405;font:700 12.5px/1 -apple-system,system-ui,sans-serif}";
    D.head.appendChild(s);
  }
  function ensure() {
    css(); var el = D.getElementById("vsx"); if (el) return el; el = D.createElement("div"); el.id = "vsx"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "Video Studio"); D.body.appendChild(el);
    el.addEventListener("click", onClick); el.addEventListener("change", function (e) { if (e.target.id === "vs-cf") { castAdd(e.target.files && e.target.files[0]); e.target.value = "" } });
    el.addEventListener("input", function (e) { if (e.target.id === "vs-p") UI.prompt = e.target.value; if (e.target.id === "vs-csz" && UI.castEdit != null) { var b = UI.cast[UI.castEdit].box; b.w = e.target.value / 100; var o = D.getElementById("vs-oval"); if (o) o.style.width = b.w * 100 + "%" } });
    var pk = function (e) { var ed = e.target.closest && e.target.closest("#vs-ced"); if (!ed || UI.castEdit == null || (e.type === "pointermove" && !e.buttons)) return; var im = ed.querySelector("img"), rc = im.getBoundingClientRect(), b = UI.cast[UI.castEdit].box; b.cx = Math.max(.02, Math.min(.98, (e.clientX - rc.left) / rc.width)); b.cy = Math.max(.02, Math.min(.98, (e.clientY - rc.top) / rc.height)); var o = D.getElementById("vs-oval"); if (o) { o.style.left = b.cx * 100 + "%"; o.style.top = b.cy * 100 + "%"; o.style.display = "block" } };
    el.addEventListener("pointerdown", pk); el.addEventListener("pointermove", pk); return el;
  }
  var SW = function (on, a) { return '<button type="button" class="sw' + (on ? " on" : "") + '" data-a="' + a + '" role="switch" aria-checked="' + on + '"></button>' };
  function castCard() {
    if (UI.castEdit != null) { var c = UI.cast[UI.castEdit], b = c.box; return '<div class="cd"><div class="mn">Tap the face, then set its size</div><div class="ced" id="vs-ced"><img alt="" src="' + c.url + '"><i id="vs-oval" style="left:' + b.cx * 100 + '%;top:' + b.cy * 100 + '%;width:' + b.w * 100 + '%;aspect-ratio:1/1.32"></i></div><input type="range" id="vs-csz" min="4" max="60" value="' + Math.round(b.w * 100) + '" style="width:100%"><div class="row"><button class="bt s" data-a="cdone">Use this person</button><button class="bt s" data-a="crm" data-i="' + UI.castEdit + '">Remove</button></div><div class="nt">Use photos of yourself or people who agreed. Photos stay on your device.</div></div>' }
    var h = '<div class="cd"><div class="mn">Cast · real people (optional)</div><div class="cast">' + UI.cast.map(function (c, i) { return '<div class="cc"><img alt="" src="' + c.thumb + '"><button class="rm" data-a="crm" data-i="' + i + '" aria-label="Remove">✕</button><div>cast' + (i + 1) + '</div><button data-a="cfem" data-i="' + i + '" class="' + (c.female ? "on" : "") + '">Woman</button><button data-a="cmal" data-i="' + i + '" class="' + (!c.female ? "on" : "") + '">Man</button><button data-a="cjk" data-i="' + i + '" class="' + (c.jacket ? "on" : "") + '">Jacket</button><button data-a="ccap" data-i="' + i + '" class="' + (c.cap ? "on" : "") + '">Cap</button><button data-a="cedit" data-i="' + i + '">Face</button></div>' }).join("") + '</div>' + (UI.cast.length < 3 ? '<button class="bt s" data-a="cadd">+ Add a photo</button>' : "") + '<input type="file" id="vs-cf" accept="image/*" hidden><div class="nt">Their real face, skin, hair and clothes colours are used in the 3D scenes. Mention them in your idea (e.g. “cast1 laughing in the park”).</div></div>'; return h
  }
  function castAdd(file) {
    if (!file) return; var url = URL.createObjectURL(file), im = new Image(); im.onload = function () {
      var th = D.createElement("canvas"); th.width = th.height = 96; th.getContext("2d").drawImage(im, 0, 0, 96, 96);
      UI.cast.push({ img: im, url: url, thumb: th.toDataURL("image/jpeg", .7), box: { cx: .5, cy: .33, w: .28 }, female: true, jacket: false, cap: false, an: null }); UI.castEdit = UI.cast.length - 1; view()
    }; im.src = url
  }
  function castDone() {
    var c = UI.cast[UI.castEdit]; if (!c) return; try { c.an = W.W3D.analyze(c.img, c.box); c.thumb = c.an.thumb.toDataURL("image/jpeg", .75); c.jacket = c.jacket || (c.an.top && (c.an.top[0] + c.an.top[1] + c.an.top[2]) < .09 && c.female) } catch (e) { UI.err = "Could not read that photo." } UI.castEdit = null; view()
  }
  function view() {
    var el = ensure(); if (!UI.open) { el.classList.remove("on"); return }
    el.classList.add("on");
    var h = '<div class="hd"><b>Video Studio</b><em>BETA</em><button class="x" data-a="close" aria-label="Close">✕</button></div><div class="bd">';
    if (UI.res && !UI.busy) {
      h += '<div class="cd"><div class="mn">' + esc(UI.res.title || "Your video") + "</div>" + (UI.res.url ? '<video id="vs-v" src="' + UI.res.url + '" controls playsinline loop poster="' + esc(UI.res.poster || "") + '"></video><div class="row"><button class="bt s" data-a="save">Save</button><button class="bt s" data-a="share">Share</button><button class="bt s" data-a="redo">Make another</button></div>' : '<p class="nt">This browser can\'t record video directly. Use your device\'s screen recording while the preview plays, then run it again.</p>') + "</div>";
    }

    if (!UI.busy) {
      h += '<div class="cd"><div class="mn">Your idea</div><textarea id="vs-p" dir="auto" placeholder="Describe the video — any language…">' + esc(UI.prompt) + '</textarea><div>' + ["A calm intro for my AI study app", "یک ویدیوی کوتاه از آینده‌ی هوش مصنوعی", "A neon city at night, about creating things", "یک دقیقه ویدیوی سینمایی از یک دختر که توی خیابون شهر راه میره"].map(function (x) { return '<span class="ch" data-a="ex" data-x="' + esc(x) + '">' + esc(x) + "</span>" }).join("") + "</div></div>";
      h += castCard();
      h += '<div class="cd"><div class="mn">Style</div><div class="sty">' + Object.keys(STYLES).map(function (k) { var S = STYLES[k]; return '<button type="button" data-a="style" data-k="' + k + '" class="' + (UI.style === k ? "on" : "") + '"><i style="background:linear-gradient(120deg,' + S.pal[0] + ',' + S.pal[1] + ' 60%,' + S.pal[2] + ')"></i><span>' + S.n + "</span></button>" }).join("") + '</div><div class="mn">Format</div><div class="seg">' + ["9:16", "16:9", "1:1"].map(function (f) { return '<button data-a="fmt" data-k="' + f + '" class="' + (UI.fmt === f ? "on" : "") + '">' + f + "</button>" }).join("") + '</div><div class="mn">Length</div><div class="seg">' + [10, 20, 30, 60, 120].map(function (f) { return '<button data-a="len" data-k="' + f + '" class="' + (UI.len === f ? "on" : "") + '">' + f + " s</button>" }).join("") + '</div>' +
        '<div class="tg"><div>Music<small>A score made on the spot, in the video</small></div>' + SW(UI.music, "music") + '</div><div class="tg"><div>AI photos<small>Uses your daily image quota. Off = fully procedural worlds</small></div>' + SW(UI.photos, "photos") + "</div></div>";
      if (UI.err) h += '<div class="er">' + esc(UI.err) + "</div>";
      h += '<button class="bt g" data-a="make">Create video</button><div class="nt">Rendered on your device in real time, so keep this screen open while it records. No watermark.</div>';
    } else {
      h += '<div class="cd"><div class="mn">' + esc(UI.stage) + '</div><canvas id="vs-cv" class="pv"></canvas><div class="bar"><i style="width:' + Math.round(UI.pct) + '%"></i></div><button class="bt s" data-a="cancel">Cancel</button><div class="nt">Keep this screen open until it finishes.</div></div>';
    }
    if (UI.items.length && !UI.busy) h += '<div class="cd"><div class="mn">Recent</div><div class="lb">' + UI.items.map(function (v) { return '<button data-a="play" data-id="' + v.id + '"><img alt="" src="' + esc(v.poster || "") + '"><span>' + esc(v.title || "Video") + "</span></button>" }).join("") + "</div></div>";
    h += "</div>";
    var cvOld = D.getElementById("vs-cv"), keep = cvOld && UI.busy ? cvOld : null; if (keep) { /* keep the live canvas element: only update the text/bar */ var bar = el.querySelector(".bar i"), mn = el.querySelector(".mn"); if (bar) bar.style.width = Math.round(UI.pct) + "%"; if (mn) mn.textContent = UI.stage; return }
    var ta = D.getElementById("vs-p"), sel = ta ? ta.selectionStart : 0; el.innerHTML = h; if (ta && D.activeElement === ta) { var n = D.getElementById("vs-p"); n && n.focus() }
    var v = D.getElementById("vs-v"); if (v && UI.res && UI.res.fresh) { UI.res.fresh = false; try { v.play().catch(function () { }) } catch (e) { } }
  }
  function setStage(s, p) { UI.stage = s; if (p != null) UI.pct = p; if (UI.cid) cardSet(UI.cid, 'run', { t: s.replace(/…$/, '') + '…', p: UI.pct }); view() }
  async function refreshLib() { try { UI.items = (await lib("list")).sort(function (a, b) { return b.t - a.t }) } catch (e) { UI.items = [] } }
  var SEED = 1;
  async function make(auto) {
    var prompt = UI.prompt.trim(); if (!prompt) { UI.err = "Describe the video first."; view(); return } var pl = parseLen(prompt); if (pl) UI.len = pl;
    UI.err = ""; UI.busy = true; UI.res = null; UI.pct = 2; var cast = UI.cast.filter(function (c) { return c.an }), o = { style: cast.length ? "world" : UI.style, len: UI.len, photos: UI.photos, music: UI.music, castN: cast.length, seed: (Date.now() % 100000) | 0 };
    setStage("Writing the storyboard…", 4); view();
    var cv, script, eng = null, hook = {}, tick = null, lt0 = performance.now(); o.prompt = prompt;
    try {
      var sz0 = SIZES[UI.fmt], cv0 = D.getElementById("vs-cv"); if (cv0) { cv0.width = Math.round(sz0[0] / 2); cv0.height = Math.round(sz0[1] / 2) }
      var MSG = ["Writing the storyboard", "Choosing scenes and camera moves", "Picking colours and mood", "Almost ready to record"];
      tick = setInterval(function () {
        var s = (performance.now() - lt0) / 1000; UI.pct = 4 + 8 * (1 - Math.exp(-s / 14)); UI.stage = MSG[Math.min(3, Math.floor(s / 7))] + "… " + Math.floor(s) + "s";
        var b = D.querySelector("#vsx .bar i"), m = D.querySelector("#vsx .mn"); if (b) b.style.width = UI.pct + "%"; if (m) m.textContent = UI.stage; if (UI.cid) cardSet(UI.cid, "run", { t: "Writing the storyboard", p: UI.pct });
        var c = D.getElementById("vs-cv"); if (c) { var g = c.getContext("2d"), w = c.width, h = c.height, q = g.createLinearGradient(0, 0, w, h); q.addColorStop(0, "#0b0a1a"); q.addColorStop(1, "#1b1440"); g.fillStyle = q; g.fillRect(0, 0, w, h); for (var i = 0; i < 7; i++) { var a = s * .9 + i * .9, x = w / 2 + Math.cos(a) * w * .26, y = h / 2 + Math.sin(a * 1.3) * h * .16, r = Math.min(w, h) * (.09 + .03 * Math.sin(s * 2 + i)), rg = g.createRadialGradient(x, y, 0, x, y, r * 2.4); rg.addColorStop(0, "rgba(160,150,255,.85)"); rg.addColorStop(1, "rgba(160,150,255,0)"); g.fillStyle = rg; g.fillRect(x - r * 2.4, y - r * 2.4, r * 4.8, r * 4.8) } g.fillStyle = "rgba(255,255,255,.85)"; g.font = Math.round(w * .055) + "px system-ui,sans-serif"; g.textAlign = "center"; g.fillText("Creating your video…", w / 2, h * .9) }
      }, 60);
      script = await writeScript(prompt, o); clearInterval(tick); tick = null; if (!UI.busy) return; if (cast.length) script.cast = cast.map(function (c) { return { an: c.an, female: c.female, jacket: c.jacket, cap: c.cap } });
      var sz = SIZES[UI.fmt]; setStage("Building the world…", 12);
      if (script.scenes.some(function (q) { return q.bg === "land" })) { var gl2 = false; try { gl2 = !!D.createElement("canvas").getContext("webgl2") } catch (e) { } var okw = gl2 && await loadWorldLib(); if (!okw) script.scenes.forEach(function (q, i) { if (q.bg === "land") { q.bg = ["seascape", "mountains", "sky", "forest"][i % 4]; q.title = q.title || ""; } }) }
      cv = D.getElementById("vs-cv"); if (!cv) { await new Promise(function (r) { setTimeout(r, 30) }); cv = D.getElementById("vs-cv") } cv.width = sz[0]; cv.height = sz[1];
      if (UI.photos) {
        var imgs = script.scenes.filter(function (s) { return s.bg === "image" && s.image }).slice(0, 4), k = 0;
        for (var s of imgs) { setStage("Making photo " + (++k) + " of " + imgs.length + "…", 14 + k * 8); try { s._bmp = await fetchPhoto(s.image, sz, o.seed + k) } catch (e) { s.bg = "gradient" } if (!UI.busy) return }
        script.scenes.forEach(function (s) { if (s.bg === "image" && !s._bmp) s.bg = "gradient" })
      }
      setStage("Recording…", 30); hook.prog = function (f) { UI.pct = 30 + f * 68; var b = D.querySelector("#vsx .bar i"); if (b) b.style.width = Math.round(UI.pct) + "%"; var m = D.querySelector("#vsx .mn"); if (m) m.textContent = "Recording… " + Math.round(f * 100) + "%"; if (UI.cid) cardSet(UI.cid, "run", { t: "Recording…", p: UI.pct }) };
      hook.fin = function () { setStage("Finishing the file…", 99) };
      UI.cancel = function () { if (hook.cancel) hook.cancel() };
      var r = await produce(script, o, cv, hook); UI.cancel = null; if (!UI.busy) return;
      if (!r) { UI.busy = false; view(); return }
      var rec = { id: "v" + Date.now().toString(36), t: Date.now(), title: script.title || str(prompt, 40), poster: r.poster, blob: r.blob, ext: r.ext, mime: r.mime };
      UI.res = { title: rec.title, poster: r.poster, url: r.blob ? URL.createObjectURL(r.blob) : "", blob: r.blob, ext: r.ext, mime: r.mime, fresh: true, id: rec.id, cid: UI.cid };
      if (UI.cid) cardSet(UI.cid, 'ok', { title: rec.title, poster: r.poster });
      if (r.interrupted) UI.err = "The screen was hidden while recording, so parts of the video may be frozen. Run it again and keep the screen open.";
      if (r.blob) await Promise.race([libSave(rec), new Promise(function (q) { setTimeout(q, 4000) })]);
      if (r.blob && UI.cid) persistCard(UI.cid, rec.id);
    } catch (e) { if (tick) clearInterval(tick); UI.err = "Couldn't finish the video: " + str(e && e.message || e, 120); if (UI.cid) cardSet(UI.cid, "bad", { t: "Something went wrong while recording. Your idea is kept." }) }
    w3free(); landFree(); UI.busy = false; UI.cancel = null; view(); await Promise.race([refreshLib(), new Promise(function (q) { setTimeout(q, 3000) })]); view();
  }
  function parseLen(t) {
    t = String(t || "").replace(/[۰-۹]/g, function (d) { return "۰۱۲۳۴۵۶۷۸۹".indexOf(d) }).replace(/[٠-٩]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩".indexOf(d) }).toLowerCase();
    var m = t.match(/(\d+(?:\.\d+)?)\s*(?:-|to)?\s*(minutes?|mins?|دقیقه|دقيقه|seconds?|secs?|s\b|ثانیه|ثانيه)/); if (!m) { if (/یک\s*دقیقه|one minute|a minute/.test(t)) return 60; if (/دو\s*دقیقه|two minutes/.test(t)) return 120; if (/سه\s*دقیقه|three minutes/.test(t)) return 180; return 0 }
    var v = +m[1], mi = /^(m|د)/.test(m[2]); v = mi ? v * 60 : v; return v >= 6 ? Math.min(180, Math.round(v)) : 0
  }
  function download() {
    var r = UI.res; if (!r || !r.blob) return; var a = D.createElement("a"); a.href = r.url; a.download = "phraortes-video." + r.ext; D.body.appendChild(a); a.click(); setTimeout(function () { a.remove() }, 3000)
  }
  async function share() {
    var r = UI.res; if (!r || !r.blob) return; try { var f = new File([r.blob], "phraortes-video." + r.ext, { type: r.mime }); if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: r.title }); return } } catch (e) { if (e && e.name === "AbortError") return } download()
  }
  async function onClick(e) {
    var b = e.target.closest("[data-a]"); if (!b) return; var a = b.dataset.a;
    if (a === "close") { UI.open = false; if (UI.busy && UI.cancel) UI.cancel(); UI.busy = false; view(); return }
    if (a === "ex") { UI.prompt = b.dataset.x; view(); return }
    if (a === "style") { UI.style = b.dataset.k; view(); return }
    if (a === "fmt") { UI.fmt = b.dataset.k; view(); return }
    if (a === "len") { UI.len = +b.dataset.k; view(); return }
    if (a === "music") { UI.music = !UI.music; view(); return }
    if (a === "photos") { UI.photos = !UI.photos; view(); return }
    if (a === "cadd") { var f = D.getElementById("vs-cf"); if (f) f.click(); return }
    if (a === "cdone") { castDone(); return }
    if (a === "cedit") { UI.castEdit = +b.dataset.i; view(); return }
    if (a === "crm") { UI.cast.splice(+b.dataset.i, 1); UI.castEdit = null; view(); return }
    if (a === "cfem" || a === "cmal") { UI.cast[+b.dataset.i].female = a === "cfem"; view(); return }
    if (a === "cjk") { var cj = UI.cast[+b.dataset.i]; cj.jacket = !cj.jacket; view(); return }
    if (a === "ccap") { var cc = UI.cast[+b.dataset.i]; cc.cap = !cc.cap; view(); return }
    if (a === "make") { make(); return }
    if (a === "cancel") { UI.busy = false; if (UI.cancel) UI.cancel(); view(); return }
    if (a === "save") { download(); return }
    if (a === "share") { share(); return }
    if (a === "redo") { UI.res = null; view(); return }
    if (a === "play") { var it = UI.items.filter(function (x) { return x.id === b.dataset.id })[0]; if (it) { UI.res = { title: it.title, poster: it.poster, url: URL.createObjectURL(it.blob), blob: it.blob, ext: it.ext, mime: it.mime, fresh: true, id: it.id }; view() } return }
  }
  async function open(prompt, auto) {
    if (!auto && !prompt) UI.cid = null; ensure(); UI.open = true; if (prompt) UI.prompt = prompt; try { if (W.closeToolsMenu) W.closeToolsMenu() } catch (e) { } await refreshLib(); view(); if (auto && prompt && !UI.busy) setTimeout(function () { make(true) }, 80)
  }
  /* chat: a compact card in the assistant bubble; the studio opens and starts at once */
  var CARDS = {}, MSGS = {};
  function persistCard(cid, vid) { var r = MSGS[cid]; if (!r) return; try { r.msg.a = cardHtml(r.clean, cid, vid); if (typeof W.save === 'function') W.save() } catch (e) { } }
  function cardHtml(clean, cid, vid) { return '<div class="vsx-card" data-vp="' + esc(clean) + '" data-cid="' + cid + '"' + (vid ? ' data-vid="' + vid + '"' : '') + '><div class="vt" data-vo="1"><img alt="" style="display:none"><span class="pl"></span><div class="cp"><i></i><span>Preparing…</span><u></u></div></div><div class="er"><b></b><span></span><button type="button" data-vo="1">Try again</button></div><div class="ac"><button type="button" data-vo="1">Watch</button><button type="button" data-vs="1">Save</button></div></div>' }
  function cardSet(cid, st, o) {
    D.querySelectorAll('.vsx-card[data-cid="' + cid + '"]').forEach(function (c) {
      c.classList.remove("ok", "bad"); if (st === "ok") c.classList.add("ok"); if (st === "bad") c.classList.add("bad");
      var sp = c.querySelector(".cp span"), u = c.querySelector(".cp u"), im = c.querySelector(".vt img");
      if (st === "run") { if (sp) sp.textContent = o.t; if (u) u.textContent = o.p != null ? Math.round(o.p) + "%" : "" }
      if (st === "ok") { if (sp) sp.textContent = o.title || "Ready"; if (u) u.textContent = ""; if (im && o.poster) { im.src = o.poster; im.style.display = "block" } var dot = c.querySelector(".cp i"); if (dot) dot.style.display = "none" }
      if (st === "bad") { var b = c.querySelector(".er b"), d = c.querySelector(".er span"); if (b) b.textContent = "Couldn't finish the video"; if (d) d.textContent = o.t || "Something went wrong. Your idea is kept." }
    })
  }
  function fromChat(aiId, txt, chat, dispHtml, idx) {
    var clean = String(txt || "").replace(/^\/video\s*/i, "").trim(); css();
    var cid = "c" + Date.now().toString(36), html = cardHtml(clean, cid), raw = "[Video] " + clean; CARDS[cid] = 1;
    try { if (typeof W.finishTurn === "function") W.finishTurn(aiId, html, raw, chat, dispHtml, txt, idx); else { var el = D.getElementById(aiId); if (el) el.innerHTML = html } } catch (e) { var el2 = D.getElementById(aiId); if (el2) el2.innerHTML = html }
    try { var ms = chat && chat.msgs && chat.msgs[chat.msgs.length - 1]; if (ms && ms.aRaw === raw) MSGS[cid] = { chat: chat, msg: ms, clean: clean } } catch (e) { }
    UI.cid = cid; open(clean, true);
  }

  /* saved chats: a card re-opened later is restored from the library instead of staying "Preparing…" */
  var hyBusy = 0;
  async function hydrate() {
    if (hyBusy) return; var cs = D.querySelectorAll(".vsx-card:not(.ok):not(.bad):not([data-hy])"); if (!cs.length) return; css(); hyBusy = 1;
    try {
      await refreshLib();
      cs.forEach(function (c) {
        var cid = c.getAttribute("data-cid"); if (CARDS[cid] && UI.busy && UI.cid === cid) return; c.setAttribute("data-hy", "1");
        var vid = c.getAttribute("data-vid"), it = vid && UI.items.filter(function (x) { return x.id === vid })[0];
        if (it) { c.setAttribute("data-cid", cid); cardSet(cid, "ok", { title: it.title, poster: it.poster }) }
        else cardSet(cid, "bad", { t: "This video isn't saved on this device anymore. Tap to make it again." })
      })
    } catch (e) { }
    hyBusy = 0
  }
  try { new MutationObserver(function () { clearTimeout(hydrate._t); hydrate._t = setTimeout(hydrate, 300) }).observe(D.body, { childList: true, subtree: true }) } catch (e) { }
  D.addEventListener("click", function (e) {
    var t = e.target.closest && e.target.closest(".vsx-card [data-vo],.vsx-card [data-vs]"); if (!t) return; var c = t.closest(".vsx-card");
    if (t.hasAttribute("data-vs")) { var r = UI.res && UI.res.cid === c.getAttribute("data-cid") ? UI.res : null; if (r) { UI.res = r; download() } else open(c.getAttribute("data-vp"), false); return }
    if (c.classList.contains("bad")) { UI.cid = c.getAttribute("data-cid"); open(c.getAttribute("data-vp"), true); return }
    var hv = c.getAttribute("data-vid"); if (hv && c.classList.contains("ok") && !(UI.res && UI.res.id === hv)) { var hi = UI.items.filter(function (x) { return x.id === hv })[0]; if (hi && hi.blob) { UI.res = { title: hi.title, poster: hi.poster, url: URL.createObjectURL(hi.blob), blob: hi.blob, ext: hi.ext, mime: hi.mime, fresh: true, id: hi.id, cid: c.getAttribute("data-cid") }; UI.open = true; ensure(); view(); return } }
    if (UI.res && UI.res.cid === c.getAttribute("data-cid") && c.classList.contains("ok")) { UI.open = true; ensure(); view(); return }
    open(c.getAttribute("data-vp"), false)
  });
  W.PHR_VIDEO = { open: open, fromChat: fromChat, engine: { Engine: Engine, produce: produce, sanitize: sanitize, fallbackScript: fallbackScript, writeScript: writeScript, STYLES: STYLES, pickMime: pickMime } };
})();
