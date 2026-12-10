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
    cinematic: { n: "Cinematic", pal: ["#0b0a1f", "#6a3fa0", "#ffb067"], bg: ["city", "ocean", "aurora", "cosmos"], mood: "epic" },
    tech: { n: "Tech · AI", pal: ["#04050f", "#4a5fe0", "#e8c468"], bg: ["cosmos", "grid", "city", "cosmos"], mood: "calm" },
    nature: { n: "Nature", pal: ["#06141a", "#1f7a8c", "#ffd9a0"], bg: ["ocean", "aurora", "ocean", "aurora"], mood: "calm" },
    neon: { n: "Neon city", pal: ["#07061a", "#d0407e", "#5fe0ff"], bg: ["city", "grid", "city", "grid"], mood: "tense" },
    minimal: { n: "Minimal", pal: ["#0c0c10", "#5a5a6a", "#f2efe6"], bg: ["gradient", "gradient", "gradient", "gradient"], mood: "bright" }
  };
  var BGS = ["scene", "cosmos", "city", "ocean", "aurora", "grid", "gradient", "image"];
  var CAMS = ["push", "pull", "panl", "panr", "drift"], TXS = ["fade", "zoom", "wipe", "flash"], FXS = ["stars", "dust", "snow", "embers", "rain", "none"], MOODS = ["calm", "epic", "tense", "bright"];
  var FONT = "'Space Grotesk','Vazirmatn','SF Pro Display',-apple-system,system-ui,'Segoe UI',Tahoma,sans-serif";
  var SIZES = { "9:16": [720, 1280], "16:9": [1280, 720], "1:1": [960, 960] };

  /* ───────────── Storyboard ───────────── */
  function str(x, n) { return String(x == null ? "" : x).replace(/\s+/g, " ").trim().slice(0, n) }
  function pick(a, v, d) { return a.indexOf(v) >= 0 ? v : d }
  function okHex(h) { return /^#?[0-9a-f]{6}$/i.test(String(h || "").trim()) ? ("#" + String(h).trim().replace("#", "")) : null }
  function sanitize(js, o) {
    var S = STYLES[o.style] || STYLES.cinematic, L = o.len, out = { title: str(js && js.title, 60), mood: pick(MOODS, js && js.mood, S.mood), pal: S.pal.slice(), scenes: [] };
    if (js && js.palette && js.palette.length >= 3) { var p = js.palette.map(okHex); if (p[0] && p[1] && p[2]) out.pal = p.slice(0, 3) }
    var sc = (js && js.scenes && js.scenes.length ? js.scenes : []).slice(0, 9), want = Math.max(2, Math.round(L / 4.6));
    sc.forEach(function (s, i) {
      var bg = pick(BGS, s && s.bg, "scene");
      if (bg === "image" && !o.photos) bg = "scene";
      var txt = (o.prompt || "") + " " + str(s.title, 90) + " " + str(s.sub, 140), scn = sanitizeScene(s && s.scene && (s.scene.actors || s.scene.set) ? s.scene : null, o.seed + i * 7);
      if (!(s && s.scene && (s.scene.actors && s.scene.actors.length || s.scene.props && s.scene.props.length))) scn = autoScene(o.prompt || txt, i, o.seed || 1);
      out.scenes.push({ _scene: scn, d: cl(+s.d || 4.5, 2.5, 9), bg: bg, image: str(s.image, 400), title: str(s.title, 90), sub: str(s.sub, 140), tag: str(s.tag, 24), cam: pick(CAMS, s.cam, CAMS[i % 5]), tx: pick(TXS, s.tx, i % 3 === 2 ? "zoom" : "fade"), fx: pick(FXS, s.fx, "dust") });
    });
    if (out.scenes.length < 2) return null;
    var tr = .8, n = out.scenes.length, sum = out.scenes.reduce(function (a, s) { return a + s.d }, 0) - tr * (n - 1), k = L / sum;
    out.scenes.forEach(function (s) { s.d = cl(s.d * k, 2.2, 12) });
    return out;
  }
  function fallbackScript(prompt, o) {
    o.prompt = prompt; var S = STYLES[o.style] || STYLES.cinematic, fa = isRTL(prompt), n = Math.max(2, Math.round(o.len / 4.6)), p = str(prompt, 80);
    var gen = fa ? [["شروع", p], ["ساختن", "قدم به قدم، با دقت"], ["جزئیات", "هر لحظه معنی دارد"], ["آینده", "ایده‌ات زنده می‌شود"], ["حالا", "نوبت توست"]] : [["Begin", p], ["Make", "Step by step, with care"], ["Detail", "Every moment matters"], ["Beyond", "Your idea comes alive"], ["Now", "Your turn"]];
    var sc = []; for (var i = 0; i < n; i++) { var g = gen[Math.min(i, gen.length - 1)]; if (i === n - 1) g = gen[4]; sc.push({ d: 4.6, bg: "scene", title: i === 0 ? p.split(" ").slice(0, 8).join(" ") : "*" + g[0] + "*", sub: i === 0 ? "" : g[1], tag: "", cam: CAMS[i % 5], tx: i % 3 === 2 ? "zoom" : "fade", fx: "dust" }) }
    return sanitize({ title: p, mood: S.mood, scenes: sc }, o);
  }
  async function aiCall(sys, usr) {
    if (typeof W.fetchAI !== "function") throw new Error("AI is not ready");
    var r = await W.fetchAI([{ role: "system", content: sys }, { role: "user", content: usr }], false, false);
    if (r && typeof r === "object") r = r.content || r.text || JSON.stringify(r);
    return String(r || "").trim();
  }
  function jparse(t) {
    t = String(t || "").replace(/```(?:json)?/gi, "").trim(); var a = t.indexOf("{"); if (a < 0) return null;
    var depth = 0, inS = false, esc2 = false, end = -1;
    for (var i = a; i < t.length; i++) { var c = t[i]; if (inS) { if (esc2) esc2 = false; else if (c === "\\") esc2 = true; else if (c === '"') inS = false; continue } if (c === '"') inS = true; else if (c === "{") depth++; else if (c === "}") { depth--; if (!depth) { end = i; break } } }
    if (end < 0) return null; try { return JSON.parse(t.slice(a, end + 1)) } catch (e) { return null }
  }
  async function writeScript(prompt, o) {
    o.prompt = prompt;
    var n = Math.max(2, Math.round(o.len / 4.6)), S = STYLES[o.style] || STYLES.cinematic;
    var SCH = '{"title":"short title","mood":"calm|epic|tense|bright","palette":["#darkbg","#accent","#highlight"],"scenes":[{"d":4.5,"bg":"scene' + (o.photos ? "|image" : "") + '|cosmos|city|ocean|aurora|grid|gradient","title":"caption, max 8 words; wrap ONE key word in *asterisks*","sub":"optional short line, max 12 words","tag":"1-2 word label","cam":"push|pull|panl|panr|drift","tx":"fade|zoom|wipe|flash","fx":"stars|dust|snow|embers|rain|none",' +
      '"scene":{"set":"snow|meadow|beach|city|room|space|ocean|forest|mountain|desert|lab","time":"day|dusk|night|dawn|storm","zoom":1,"focus":0.5,"actors":[{"k":"adult|child|elder|teen|dog|cat|robot|astronaut|bird","a":"stand|walk|run|throw|wave|jump|sit|dance|read|build|point|hug","x":0.5,"d":0.6,"c":"#coat colour","f":1}],"props":[{"k":"tree|pine|house|snowman|tent|fire|bench|lamp|balloon|kite|boat|car|flag|gift|rocket|laptop|tower","x":0.5,"d":0.3,"s":1}]}' + (o.photos ? ',"image":"only if bg is image: detailed photographic prompt of this exact shot"' : "") + "}]}\n";
    var sys = "You are a film director. Turn the idea into a short video storyboard that SHOWS the idea itself: every scene is a different moment of the story, drawn as an animated illustration from the \"scene\" description (who is there, where, what they are doing). Reply with ONE JSON object only, no prose.\nSchema: " + SCH +
      "Rules: exactly " + n + " scenes, d between 3 and 6 seconds. Use bg \"scene\" for almost every scene so the viewer SEES the story (use the abstract backdrops only for a title card or a metaphor). Be LITERAL: if the idea says a family plays snowball with neighbours, draw set snow, several actors (adults, children, a teen, maybe a dog) with a:\"throw\"/\"jump\"/\"run\"/\"wave\", positioned x 0.1-0.9 and depth d 0.2-0.9 (0 far, 1 near, nearer = bigger), with pines, houses, a snowman as props. Vary shots across scenes: wide establishing (zoom 1, 4-7 actors), medium (zoom 1.3-1.6, focus on the main actors), close (zoom 1.7-2, 1-2 actors), then a warm payoff. Keep the same characters (same colours c) across scenes. Never put people on set ocean (use beach for people, ocean only for boats/sea views). Pick time of day that fits the mood (dusk/dawn for warmth, night for magic). Captions are short and sit at the bottom, they must NOT replace the picture. Write ALL captions in the same language as the idea. Palette must suit the style: " + S.n + ".";
    try {
      var r = await aiCall(sys, "Idea: " + prompt + "\nStyle: " + S.n + "\nTotal length: about " + o.len + " seconds.");
      var sc = sanitize(jparse(r), o); if (sc) return sc;
    } catch (e) { }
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
      g.drawImage(im, (w - dw) / 2 + pan.x * .6, (h - dh) / 2 + pan.y * .6, dw, dh)
    }
  };
  /* gradient.draw uses this.b when called as fallback from image — give image its own blobs */
  BD.image.prep0 = BD.image.prep; BD.image.prep = function (S, sc) { BD.gradient.prep.call(this, S); this.img = sc && sc._bmp };

  /* ───────────── Diorama: illustrated scenes drawn from a description ─────────────
     The storyboard describes WHAT happens (setting, time of day, who is there, what they do, props);
     this draws it as a layered, animated paper-cut illustration, so the video shows the idea itself. */
  var SETS = ["snow", "meadow", "beach", "city", "room", "space", "ocean", "forest", "mountain", "desert", "lab"], TIMES = ["day", "dusk", "night", "dawn", "storm"],
    KINDS = ["adult", "child", "elder", "teen", "dog", "cat", "robot", "astronaut", "bird"], ACTS = ["stand", "walk", "run", "throw", "wave", "jump", "sit", "dance", "read", "build", "point", "hug"],
    PROPS = ["tree", "pine", "house", "snowman", "tent", "fire", "bench", "lamp", "balloon", "kite", "boat", "car", "flag", "gift", "rocket", "laptop", "tower"],
    COATS = ["#e8453c", "#2f7de1", "#f2b632", "#3cb371", "#9b59d0", "#ef7f3b", "#e0527f", "#2bb6b0"], SKINS = ["#f2c9a5", "#e0a97c", "#c68a5c", "#8d5a3a", "#ffd9bf"], HAIRS = ["#2b1b12", "#4a2c17", "#c9a227", "#8a3b1d", "#1b1b1f", "#d9d9d9"];
  var SKY = {
    day: { t: "#58aef0", b: "#d6efff", sun: 1, amb: [255, 255, 255, 0] }, dusk: { t: "#3b2a73", b: "#ff9a62", sun: 1, amb: [255, 140, 90, .14] },
    night: { t: "#050a24", b: "#22346d", sun: 0, amb: [40, 60, 140, .32] }, dawn: { t: "#34437a", b: "#ffb88e", sun: 1, amb: [255, 190, 150, .1] }, storm: { t: "#262d3b", b: "#6b7487", sun: 0, amb: [30, 40, 60, .2] }
  };
  var SKYSNOW = { day: { t: "#8fb8d8", b: "#eef6fb" }, dusk: { t: "#4a3a80", b: "#ffb08a" }, night: { t: "#070d2a", b: "#2a3f7a" }, dawn: { t: "#5a6a9a", b: "#ffd3b0" }, storm: { t: "#4a5568", b: "#aab4c2" } };
  var GROUND = { snow: ["#f4f9fd", "#c9dcec"], meadow: ["#74c35c", "#3d8c3f"], beach: ["#f3deae", "#e0c080"], city: ["#4a4d58", "#2c2e36"], room: ["#b98a5a", "#7a5430"], space: ["#9a9aa6", "#50505c"], ocean: ["#2aa6c8", "#0b4f78"], forest: ["#3e8a45", "#1f5a2c"], mountain: ["#8b96a0", "#4d5862"], desert: ["#ecc07a", "#cf9a52"], lab: ["#e6ecf2", "#aeb9c6"] };
  function darker(hex, k) { return rgb(mixc(h2r(hex), [0, 0, 0], k)) }
  function lighter(hex, k) { return rgb(mixc(h2r(hex), [255, 255, 255], k)) }
  function cap(g, x0, y0, x1, y1, w, col) { g.strokeStyle = col; g.lineWidth = w; g.lineCap = "round"; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke() }
  function sanitizeScene(sc, seed) {
    sc = sc || {}; var r = RS(seed + 5), set = pick(SETS, String(sc.set || "").toLowerCase(), "meadow"), tm = pick(TIMES, String(sc.time || "").toLowerCase(), "day"), out = { set: set, time: tm, actors: [], props: [], zoom: cl(+sc.zoom || 1, 1, 2.1), fx: pick(FXS, sc.fx, set === "snow" ? "snow" : "none"), focus: cl(sc.focus == null ? .5 : +sc.focus, 0, 1), seed: seed };
    (sc.actors || []).slice(0, 8).forEach(function (a, i) {
      a = a || {}; var k = pick(KINDS, String(a.k || a.kind || "adult").toLowerCase(), "adult");
      out.actors.push({ k: k, c: okHex(a.c) || COATS[(i * 3 + (seed % 5)) % COATS.length], a: pick(ACTS, String(a.a || a.act || "stand").toLowerCase(), "stand"), x: cl(a.x == null ? (i + 1) / (Math.min(8, sc.actors.length) + 1) : +a.x, .04, .96), d: cl(a.d == null ? .35 + r() * .5 : +a.d, 0, 1), f: +a.f < 0 ? -1 : 1, i: i });
    });
    (sc.props || []).slice(0, 10).forEach(function (p, i) { p = typeof p === "string" ? { k: p } : (p || {}); var k = pick(PROPS, String(p.k || "").toLowerCase(), null); if (k) out.props.push({ k: k, x: cl(p.x == null ? r() : +p.x, 0, 1), d: cl(p.d == null ? r() * .5 : +p.d, 0, 1), s: cl(+p.s || 1, .4, 2.4), c: okHex(p.c), i: i }) });
    return out;
  }
  /* keyword fallback when the AI gave no scene description */
  function autoScene(text, i, seed) {
    var t = String(text || "").toLowerCase(), has = function (re) { return re.test(t) }, set = has(/snow|winter|ski|ice|برف|زمستان|یخ/) ? "snow" : has(/beach|sea|summer|sand|ساحل|دریا|تابستان/) ? "beach" : has(/city|street|urban|car|شهر|خیابان|ماشین/) ? "city" : has(/space|star|planet|rocket|astronaut|فضا|ستاره|سیاره|موشک/) ? "space" : has(/forest|jungle|woods|جنگل/) ? "forest" : has(/mountain|hike|climb|کوه|کوهنوردی/) ? "mountain" : has(/desert|camel|کویر|صحرا|شتر/) ? "desert" : has(/home|room|kitchen|study|office|اتاق|خانه|آشپزخانه|درس|دفتر/) ? "room" : has(/lab|science|robot|ai\b|آزمایشگاه|علم|ربات|هوش/) ? "lab" : has(/ocean|boat|ship|اقیانوس|قایق|کشتی/) ? "ocean" : "meadow";
    var tm = has(/night|moon|شب|ماه/) ? "night" : has(/sunset|evening|dusk|غروب|عصر/) ? "dusk" : has(/morning|sunrise|dawn|صبح|طلوع/) ? "dawn" : has(/storm|rain|طوفان|باران/) ? "storm" : "day";
    var acts = has(/snowball|throw|گلوله|پرت/) ? "throw" : has(/run|race|دو|مسابقه/) ? "run" : has(/dance|party|رقص|جشن/) ? "dance" : has(/read|study|book|خواند|مطالعه|کتاب/) ? "read" : has(/jump|play|پرید|بازی/) ? "jump" : "wave";
    var fam = has(/family|parents|mom|dad|خانواده|پدر|مادر/), kids = has(/kid|child|children|son|daughter|بچه|کودک|فرزند/) || fam, dog = has(/dog|puppy|سگ/), nb = has(/neighbo|friends|team|همسایه|دوست|تیم/);
    var A = [{ k: "adult", a: acts, x: .22, d: .7 }, { k: "adult", a: acts === "read" ? "read" : "wave", x: .5, d: .55 }];
    if (kids) A.push({ k: "child", a: acts === "read" ? "read" : "jump", x: .38, d: .8 }); if (nb) A.push({ k: "teen", a: acts, x: .78, d: .5 }, { k: "child", a: acts, x: .64, d: .35 }); if (dog) A.push({ k: "dog", a: "run", x: .6, d: .85 });
    if (!fam && !kids && !nb) A = [{ k: "adult", a: acts, x: .5, d: .7 }];
    var P = set === "snow" ? ["pine", "pine", "house", "snowman"] : set === "beach" ? ["boat", "flag"] : set === "city" ? ["tower", "lamp", "car"] : set === "space" ? ["rocket"] : set === "room" ? ["laptop", "lamp"] : set === "forest" ? ["tree", "tree", "tent", "fire"] : set === "mountain" ? ["pine", "tent", "flag"] : set === "desert" ? ["tent", "flag"] : set === "ocean" ? ["boat"] : ["tree", "house", "tree", "kite"];
    var rr = RS(seed + i * 11 + 3); A.forEach(function (a, j) { a.x = cl(a.x + (rr() - .5) * .12, .06, .94) }); var shots = [1, 1.25, 1.55, 1.2, 1];
    return sanitizeScene({ set: set, time: tm, actors: A.slice(i % 2 ? 1 : 0, 6), props: P.map(function (k, j) { return { k: k, x: (j + .5) / P.length + (rr() - .5) * .1, d: rr() * .4 } }), zoom: shots[i % shots.length], focus: .3 + rr() * .4 }, seed + i);
  }
  BD.scene = {
    prep: function (S, sc) { this.sp = (sc && sc._scene) || sanitizeScene(null, S.seed); this.r = RS(S.seed + 9); var r = RS(S.seed + 41), i; this.stars = []; for (i = 0; i < 90; i++) this.stars.push([r(), r() * .6, .5 + r() * 1.3, r() * 6.3]); this.clouds = []; for (i = 0; i < 6; i++) this.clouds.push([r(), .06 + r() * .26, .6 + r() * .9, .02 + r() * .03]); this.hills = [r() * 9, r() * 9, r() * 9] },
    draw: function (g, t, p, pan, S) {
      var sp = this.sp, w = S.w, h = S.h, U = S.U, set = sp.set, tm = sp.time, sk = SKY[tm], snowy = set === "snow", hz = h * (set === "room" ? .56 : set === "space" ? .6 : .5), self = this, sky = { t: (snowy ? SKYSNOW[tm].t : sk.t), b: (snowy ? SKYSNOW[tm].b : sk.b) }, night = tm === "night", gr = GROUND[set];
      g.save(); g.translate(w / 2, h * .66); g.scale(sp.zoom, sp.zoom); g.translate(-sp.focus * w, -h * .66); var X0 = -w * .7, X1 = w * 1.7;
      /* sky */
      var q = vgrad(g, 0, -h * .5, 0, hz, [[0, sky.t], [1, sky.b]]); g.fillStyle = q; g.fillRect(X0, -h * .6, X1 - X0, hz + h * .6 + 2);
      if (night || set === "space") { this.stars.forEach(function (s) { g.fillStyle = "rgba(255,255,255," + (.35 + .5 * Math.abs(Math.sin(t * 1.3 + s[3]))) + ")"; g.beginPath(); g.arc(s[0] * w * 1.4 - w * .2 + pan.x * .1, s[1] * hz * 1.3 - h * .12, s[2] * U / 720 * 1.3, 0, 6.3); g.fill() }) }
      var sx = w * (.72 + (tm === "dawn" ? -.4 : 0)) + pan.x * .15, sy = hz * (tm === "day" ? .4 : tm === "dusk" || tm === "dawn" ? .86 : .35);
      if (sk.sun && set !== "space") { var gl = g.createRadialGradient(sx, sy, 0, sx, sy, U * .5); gl.addColorStop(0, "rgba(255,244,205,.9)"); gl.addColorStop(.18, "rgba(255,214,140,.45)"); gl.addColorStop(1, "rgba(255,200,120,0)"); g.fillStyle = gl; g.fillRect(sx - U, sy - U, U * 2, U * 2); g.fillStyle = "#fff6d8"; g.beginPath(); g.arc(sx, sy, U * .055, 0, 6.3); g.fill() }
      else if (night || set === "space") { g.fillStyle = "#f4f1e4"; g.beginPath(); g.arc(sx, sy, U * .05, 0, 6.3); g.fill(); g.fillStyle = "rgba(0,0,0,.08)"; g.beginPath(); g.arc(sx - U * .015, sy - U * .008, U * .012, 0, 6.3); g.fill(); g.beginPath(); g.arc(sx + U * .014, sy + U * .014, U * .008, 0, 6.3); g.fill() }
      if (set === "space") { var pc = g.createRadialGradient(w * .3, hz * .5, 0, w * .3, hz * .5, U * .3); pc.addColorStop(0, "#9fd0ff"); pc.addColorStop(.7, "#3b6fc4"); pc.addColorStop(1, "#14275c"); g.fillStyle = pc; g.beginPath(); g.arc(w * .3 + pan.x * .08, hz * .5, U * .2, 0, 6.3); g.fill() }
      if (tm !== "night" && set !== "space") { this.clouds.forEach(function (c) { var cx = ((c[0] + t * c[3] * .1) % 1.4 - .2) * w * 1.3, cy = c[1] * hz, s = U * .08 * c[2]; g.fillStyle = tm === "storm" ? "rgba(70,78,92,.85)" : tm === "dusk" || tm === "dawn" ? "rgba(255,226,200,.75)" : "rgba(255,255,255,.88)"; g.beginPath(); g.ellipse(cx, cy, s * 1.7, s * .62, 0, 0, 6.3); g.fill(); g.beginPath(); g.ellipse(cx - s, cy + s * .12, s, s * .46, 0, 0, 6.3); g.fill(); g.beginPath(); g.ellipse(cx + s * 1.05, cy + s * .1, s * 1.1, s * .5, 0, 0, 6.3); g.fill() }) }
      /* far layer */
      var far = function (seedI, base, amp, col, par, snowCap) { var pts = [], n = 28, i; g.beginPath(); g.moveTo(X0, hz + 2); for (i = 0; i <= n; i++) { var x = X0 + (X1 - X0) * i / n, y = base - (Math.sin(x * .004 * (1 + seedI * .3) + self.hills[seedI % 3]) * .5 + .5) * amp - Math.abs(Math.sin(x * .011 + seedI * 3)) * amp * .35; pts.push([x + pan.x * par, y]); g.lineTo(x + pan.x * par, y) } g.lineTo(X1, hz + 2); g.closePath(); g.fillStyle = col; g.fill(); if (snowCap) { g.fillStyle = "rgba(255,255,255,.92)"; for (i = 1; i < pts.length - 1; i++) if (pts[i][1] < pts[i - 1][1] && pts[i][1] < pts[i + 1][1] && pts[i][1] < base - amp * .55) { var a = pts[i]; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(a[0] - U * .05, a[1] + U * .05); g.lineTo(a[0] - U * .015, a[1] + U * .035); g.lineTo(a[0] + U * .01, a[1] + U * .06); g.lineTo(a[0] + U * .05, a[1] + U * .05); g.closePath(); g.fill() } } };
      var bgc = function (k) { return rgb(mixc(h2r(sky.b), h2r(k), .62)) };
      if (set === "snow" || set === "mountain") { far(0, hz, U * .24, bgc("#6f8db0"), .15, true); far(1, hz + 4, U * .15, bgc("#4f6d94"), .3, true); }
      else if (set === "meadow" || set === "forest") { far(0, hz, U * .13, bgc("#6aa86a"), .15); far(1, hz + 3, U * .08, bgc("#4d8f55"), .3); }
      else if (set === "desert") { far(0, hz, U * .1, bgc("#e2b072"), .15); far(2, hz + 3, U * .06, bgc("#d49b57"), .3) }
      else if (set === "city") { var r2 = RS(sp.seed + 17), bx; for (bx = X0; bx < X1; bx += U * .055) { var bw = U * (.04 + r2() * .06), bh = U * (.1 + r2() * .34); g.fillStyle = bgc(r2() < .5 ? "#3d4660" : "#4d5878"); g.fillRect(bx + pan.x * .2, hz - bh, bw, bh + 2); if (tm !== "day") { for (var wy = hz - bh + U * .015; wy < hz - U * .012; wy += U * .026) for (var wx = bx + U * .008; wx < bx + bw - U * .01; wx += U * .018) if (hash(wx, wy) > .55) { g.fillStyle = "rgba(255,226,150," + (.55 + .3 * hash(wy, wx)) + ")"; g.fillRect(wx + pan.x * .2, wy, U * .008, U * .012) } } bx += bw * .3 } }
      else if (set === "room") { g.fillStyle = "#d9c7ad"; g.fillRect(X0, -h * .6, X1 - X0, hz + h * .6); g.fillStyle = "rgba(0,0,0,.05)"; for (var s2 = X0; s2 < X1; s2 += U * .12) g.fillRect(s2, -h * .6, U * .004, hz + h * .6); var ww = U * .34, wx0 = w * .62 + pan.x * .2, wy0 = hz - U * .46; g.fillStyle = "#f4f1ea"; g.fillRect(wx0 - 6, wy0 - 6, ww + 12, U * .34 + 12); g.fillStyle = tm === "night" ? "#10183c" : "#9ed3f5"; g.fillRect(wx0, wy0, ww, U * .34); g.fillStyle = "#f4f1ea"; g.fillRect(wx0 + ww / 2 - 3, wy0, 6, U * .34); g.fillRect(wx0, wy0 + U * .17 - 3, ww, 6) }
      else if (set === "lab") { g.fillStyle = "#dfe7ef"; g.fillRect(X0, -h * .6, X1 - X0, hz + h * .6); g.fillStyle = "rgba(60,100,160,.1)"; for (var s3 = X0; s3 < X1; s3 += U * .2) g.fillRect(s3, -h * .6, U * .006, hz + h * .6); for (var k3 = 0; k3 < 3; k3++) { var mx0 = w * (.12 + k3 * .3) + pan.x * .2; g.fillStyle = "#1b2740"; g.fillRect(mx0, hz - U * .4, U * .22, U * .14); g.fillStyle = "rgba(95,224,255," + (.55 + .25 * Math.sin(t * 2 + k3)) + ")"; g.fillRect(mx0 + 5, hz - U * .4 + 5, U * .22 - 10, U * .14 - 10) } }
      else if (set === "beach" || set === "ocean") { }
      /* ground */
      var gq = vgrad(g, 0, hz, 0, h * 1.05, [[0, gr[0]], [1, gr[1]]]); g.fillStyle = gq; g.fillRect(X0, hz, X1 - X0, h * 1.1 - hz);
      if (set === "ocean" || set === "beach") { var sea = set === "beach" ? hz + (h - hz) * .22 : h * 1.1; var sq = vgrad(g, 0, hz, 0, sea, [[0, "#52c4e0"], [1, "#1a82b0"]]); g.fillStyle = sq; g.fillRect(X0, hz, X1 - X0, sea - hz); g.strokeStyle = "rgba(255,255,255,.35)"; g.lineWidth = U * .004; for (var wv = 0; wv < 9; wv++) { var wy2 = hz + (sea - hz) * (wv + 1) / 10; g.beginPath(); for (var wxx = X0; wxx < X1; wxx += U * .04) g.lineTo(wxx + pan.x * .5, wy2 + Math.sin(wxx * .02 + t * (1.2 + wv * .1) + wv) * U * .006 * (wv + 1) * .4); g.stroke() } if (set === "beach") { g.fillStyle = "rgba(255,255,255,.6)"; g.beginPath(); g.moveTo(X0, sea); for (var wxy = X0; wxy < X1; wxy += U * .03) g.lineTo(wxy, sea + Math.sin(wxy * .03 + t * 1.5) * U * .008); g.lineTo(X1, sea + U * .02); g.lineTo(X0, sea + U * .02); g.fill() } }
      if (set === "city") { g.fillStyle = "rgba(255,230,160,.5)"; for (var ln = X0; ln < X1; ln += U * .22) g.fillRect(ln, hz + (h - hz) * .62, U * .12, U * .008) }
      if (set === "snow") { g.fillStyle = "rgba(120,160,200,.16)"; for (var dd = 0; dd < 6; dd++) { g.beginPath(); g.ellipse(w * (dd * .21 + .02) + pan.x * .6, hz + (h - hz) * (.25 + hash(dd, 3) * .6), U * (.1 + hash(dd, 5) * .1), U * .018, 0, 0, 6.3); g.fill() } }
      /* things on the ground, back to front */
      var items = []; sp.props.forEach(function (o) { items.push({ d: o.d, o: o, prop: 1 }) }); sp.actors.forEach(function (a) { items.push({ d: a.d, o: a }) }); items.sort(function (a, b) { return a.d - b.d });
      var gy = function (d) { return hz + (h - hz) * (.1 + .78 * d) }, sc0 = function (d) { return U * (.15 + .34 * d) }, ac = this.sp.actors, glow = tm === "night" || tm === "dusk" || tm === "storm", ph0 = this.sp.seed;
      items.forEach(function (it) {
        var o = it.o, x = o.x * w + pan.x * (.3 + o.d * .7), y = gy(o.d), H = sc0(o.d);
        if (it.prop) drawProp(g, o, x, y, H, t, glow, set); else if (o.k === "bird") drawBird(g, x, hz * .35 + Math.sin(t * .7 + o.i) * U * .02, U * .05, t, o.i); else if (o.k === "dog" || o.k === "cat") drawPet(g, o, x, y, H, t); else drawPerson(g, o, x, y, H, t, set, ac, w, pan, gy, sc0)
      });
      /* snowballs in flight */
      ac.forEach(function (a, i) { if (a.a !== "throw" || ac.length < 2) return; var T = 1.7 + i * .23, cyc = (t + i * .5) / T, ph = cyc % 1, n = Math.floor(cyc), tgt = ac[(((i + 1 + (n % Math.max(1, ac.length - 1))) % ac.length) + ac.length) % ac.length]; if (!tgt || tgt === a) tgt = ac[(i + 1) % ac.length]; if (!tgt) return; var ax = a.x * w + pan.x * (.3 + a.d * .7), ay = gy(a.d) - sc0(a.d) * .85 * (a.k === "child" ? .68 : 1), bx = tgt.x * w + pan.x * (.3 + tgt.d * .7), by = gy(tgt.d) - sc0(tgt.d) * .6 * (tgt.k === "child" ? .68 : 1);
        if (ph > .38 && ph < .8) { var f = (ph - .38) / .42, px = mx(ax, bx, f), py = mx(ay, by, f) - Math.sin(f * Math.PI) * U * .12, rr = sc0(a.d) * .045; g.fillStyle = "rgba(0,0,0,.12)"; g.beginPath(); g.ellipse(px, mx(gy(a.d), gy(tgt.d), f), rr, rr * .35, 0, 0, 6.3); g.fill(); g.fillStyle = "#fff"; g.strokeStyle = "rgba(150,180,215,.9)"; g.lineWidth = 1.5; g.beginPath(); g.arc(px, py, rr, 0, 6.3); g.fill(); g.stroke() }
        else if (ph >= .8) { var f2 = (ph - .8) / .2, k; g.fillStyle = "rgba(255,255,255," + (1 - f2) + ")"; for (k = 0; k < 9; k++) { var an = k / 9 * 6.28 + i; g.beginPath(); g.arc(bx + Math.cos(an) * f2 * U * .06, by + Math.sin(an) * f2 * U * .05 - f2 * U * .02, sc0(tgt.d) * .02 * (1 - f2 * .5), 0, 6.3); g.fill() } } });
      g.restore();
      /* mood grade */
      var am = sk.amb; if (am[3] > 0) { g.fillStyle = "rgba(" + am[0] + "," + am[1] + "," + am[2] + "," + am[3] + ")"; g.globalCompositeOperation = tm === "night" || tm === "storm" ? "multiply" : "soft-light"; g.fillRect(0, 0, w, h); g.globalCompositeOperation = "source-over" }
      if (sk.sun && tm !== "storm") { var ray = g.createLinearGradient(w * .9, 0, w * .2, h * .8); ray.addColorStop(0, "rgba(255,235,180,.16)"); ray.addColorStop(1, "rgba(255,235,180,0)"); g.fillStyle = ray; g.fillRect(0, 0, w, h) }
    }
  };
  function drawProp(g, o, x, y, H, t, glow, set) {
    var s = H * o.s, k = o.k, c = o.c;
    g.fillStyle = "rgba(0,0,0,.14)"; g.beginPath(); g.ellipse(x, y, s * .3, s * .06, 0, 0, 6.3); g.fill();
    if (k === "pine") { var gc = set === "snow" ? "#2f6b4f" : "#2e7a43"; g.fillStyle = "#5a3a22"; g.fillRect(x - s * .03, y - s * .12, s * .06, s * .12); for (var i = 0; i < 4; i++) { var by = y - s * (.1 + i * .25), wd = s * (.38 - i * .07); g.fillStyle = i % 2 ? gc : darker(gc, .15); g.beginPath(); g.moveTo(x - wd, by); g.lineTo(x + wd, by); g.lineTo(x, by - s * .36); g.closePath(); g.fill(); if (set === "snow") { g.fillStyle = "#fff"; g.beginPath(); g.moveTo(x - wd * .6, by - s * .13); g.lineTo(x + wd * .6, by - s * .13); g.lineTo(x, by - s * .36); g.closePath(); g.fill() } } }
    else if (k === "tree") { g.fillStyle = "#6b4a2f"; g.fillRect(x - s * .04, y - s * .45, s * .08, s * .45); var lc = c || "#4aa152"; [[0, -.75, .3], [-.2, -.6, .24], [.2, -.62, .25], [0, -.95, .22]].forEach(function (b, i) { g.fillStyle = i % 2 ? lc : darker(lc, .12); g.beginPath(); g.arc(x + b[0] * s, y + b[1] * s, b[2] * s, 0, 6.3); g.fill() }) }
    else if (k === "house") { var wd2 = s * .62, hh = s * .46; g.fillStyle = c || "#eadfca"; g.fillRect(x - wd2 / 2, y - hh, wd2, hh); g.fillStyle = "#9b3d2f"; g.beginPath(); g.moveTo(x - wd2 * .64, y - hh); g.lineTo(x + wd2 * .64, y - hh); g.lineTo(x, y - hh - s * .3); g.closePath(); g.fill(); if (set === "snow") { g.fillStyle = "#fff"; g.beginPath(); g.moveTo(x - wd2 * .64, y - hh); g.lineTo(x + wd2 * .64, y - hh); g.lineTo(x + wd2 * .5, y - hh - s * .06); g.lineTo(x - wd2 * .5, y - hh - s * .06); g.fill() } g.fillStyle = "#6b3f22"; g.fillRect(x - s * .05, y - s * .22, s * .1, s * .22); g.fillStyle = glow ? "#ffd27a" : "#9ccbff"; g.fillRect(x - wd2 * .4, y - hh * .75, s * .1, s * .1); g.fillRect(x + wd2 * .4 - s * .1, y - hh * .75, s * .1, s * .1); g.fillStyle = "#a45a45"; g.fillRect(x + wd2 * .22, y - hh - s * .3, s * .07, s * .22); g.fillStyle = "rgba(220,220,230,.35)"; for (var i2 = 0; i2 < 3; i2++) { g.beginPath(); g.arc(x + wd2 * .25 + Math.sin(t + i2) * s * .03, y - hh - s * (.38 + i2 * .1 + (t * .1 % .1)), s * (.035 + i2 * .015), 0, 6.3); g.fill() } if (glow) { var gg = g.createRadialGradient(x, y - hh * .6, 0, x, y - hh * .6, s * .5); gg.addColorStop(0, "rgba(255,210,120,.28)"); gg.addColorStop(1, "rgba(255,210,120,0)"); g.fillStyle = gg; g.fillRect(x - s * .6, y - s, s * 1.2, s) } }
    else if (k === "snowman") { g.fillStyle = "#fff"; g.strokeStyle = "rgba(150,180,215,.8)"; g.lineWidth = 1.5;[[0, -.14, .17], [0, -.36, .13], [0, -.53, .095]].forEach(function (b) { g.beginPath(); g.arc(x, y + b[1] * s, b[2] * s, 0, 6.3); g.fill(); g.stroke() }); g.fillStyle = "#222"; g.beginPath(); g.arc(x - s * .03, y - s * .55, s * .012, 0, 6.3); g.moveTo(x + s * .042, y - s * .55); g.arc(x + s * .03, y - s * .55, s * .012, 0, 6.3); g.fill(); g.fillStyle = "#ef7f3b"; g.beginPath(); g.moveTo(x, y - s * .52); g.lineTo(x + s * .09, y - s * .5); g.lineTo(x, y - s * .49); g.fill(); g.fillStyle = "#222"; g.fillRect(x - s * .08, y - s * .66, s * .16, s * .05); g.fillRect(x - s * .055, y - s * .74, s * .11, s * .09); cap(g, x - s * .12, y - s * .38, x - s * .3, y - s * .5, s * .02, "#5a3a22"); cap(g, x + s * .12, y - s * .38, x + s * .3, y - s * .5, s * .02, "#5a3a22") }
    else if (k === "tent") { g.fillStyle = c || "#ef7f3b"; g.beginPath(); g.moveTo(x - s * .4, y); g.lineTo(x, y - s * .5); g.lineTo(x + s * .4, y); g.closePath(); g.fill(); g.fillStyle = "rgba(0,0,0,.35)"; g.beginPath(); g.moveTo(x - s * .1, y); g.lineTo(x, y - s * .3); g.lineTo(x + s * .1, y); g.closePath(); g.fill() }
    else if (k === "fire") { g.fillStyle = "#5a3a22"; cap(g, x - s * .12, y - s * .02, x + s * .12, y - s * .06, s * .035, "#5a3a22"); cap(g, x + s * .12, y - s * .02, x - s * .12, y - s * .06, s * .035, "#4a2e1a"); var fl = g.createRadialGradient(x, y - s * .15, 0, x, y - s * .15, s * .6); fl.addColorStop(0, "rgba(255,170,70,.5)"); fl.addColorStop(1, "rgba(255,120,40,0)"); g.fillStyle = fl; g.fillRect(x - s, y - s * .8, s * 2, s * 1.2);["#ff7a1f", "#ffb347", "#fff1c8"].forEach(function (col, i) { var f = 1 - i * .28, fl2 = .85 + .15 * Math.sin(t * 11 + i * 2); g.fillStyle = col; g.beginPath(); g.moveTo(x - s * .09 * f, y - s * .06); g.quadraticCurveTo(x - s * .1 * f, y - s * .2 * f, x + Math.sin(t * 7 + i) * s * .02, y - s * .34 * f * fl2); g.quadraticCurveTo(x + s * .1 * f, y - s * .2 * f, x + s * .09 * f, y - s * .06); g.fill() }) }
    else if (k === "bench") { g.fillStyle = "#8a5a33"; g.fillRect(x - s * .3, y - s * .2, s * .6, s * .05); g.fillRect(x - s * .3, y - s * .36, s * .6, s * .04); g.fillStyle = "#4a3a30"; g.fillRect(x - s * .27, y - s * .15, s * .03, s * .15); g.fillRect(x + s * .24, y - s * .15, s * .03, s * .15) }
    else if (k === "lamp") { g.fillStyle = "#2b2f38"; g.fillRect(x - s * .015, y - s * .8, s * .03, s * .8); g.fillRect(x - s * .06, y - s * .84, s * .12, s * .05); var lg = g.createRadialGradient(x, y - s * .78, 0, x, y - s * .78, s * .55); lg.addColorStop(0, glow ? "rgba(255,225,150,.55)" : "rgba(255,240,200,.15)"); lg.addColorStop(1, "rgba(255,225,150,0)"); g.fillStyle = lg; g.fillRect(x - s * .6, y - s * 1.4, s * 1.2, s * 1.2); g.fillStyle = "#ffe9a8"; g.beginPath(); g.arc(x, y - s * .8, s * .035, 0, 6.3); g.fill() }
    else if (k === "balloon") { var by2 = y - s * (.9 + .08 * Math.sin(t * .9 + o.i)), bc = c || COATS[o.i % COATS.length]; cap(g, x, by2 + s * .2, x + Math.sin(t) * s * .02, y - s * .05, 1.5, "rgba(255,255,255,.6)"); g.fillStyle = bc; g.beginPath(); g.ellipse(x, by2, s * .13, s * .17, 0, 0, 6.3); g.fill(); g.fillStyle = "rgba(255,255,255,.35)"; g.beginPath(); g.ellipse(x - s * .04, by2 - s * .06, s * .03, s * .05, .5, 0, 6.3); g.fill() }
    else if (k === "kite") { var ky = y - s * (1.2 + .1 * Math.sin(t * .8 + o.i)), kx = x + Math.sin(t * .6) * s * .1; cap(g, kx, ky + s * .15, x - s * .3, y, 1.2, "rgba(255,255,255,.6)"); g.fillStyle = c || "#e8453c"; g.beginPath(); g.moveTo(kx, ky - s * .18); g.lineTo(kx + s * .12, ky); g.lineTo(kx, ky + s * .18); g.lineTo(kx - s * .12, ky); g.closePath(); g.fill(); for (var i3 = 0; i3 < 5; i3++) { g.fillStyle = COATS[(i3 + 1) % COATS.length]; g.beginPath(); g.arc(kx - s * .02 * i3 + Math.sin(t * 3 + i3) * s * .02, ky + s * (.22 + i3 * .06), s * .02, 0, 6.3); g.fill() } }
    else if (k === "boat") { var bb = Math.sin(t * 1.1 + o.i) * s * .015; g.save(); g.translate(x, y + bb); g.rotate(Math.sin(t * .9 + o.i) * .03); g.fillStyle = c || "#8a3b1d"; g.beginPath(); g.moveTo(-s * .4, -s * .1); g.lineTo(s * .4, -s * .1); g.lineTo(s * .28, s * .04); g.lineTo(-s * .28, s * .04); g.closePath(); g.fill(); g.fillStyle = "#5a3a22"; g.fillRect(-s * .01, -s * .75, s * .02, s * .65); g.fillStyle = "#fff"; g.beginPath(); g.moveTo(s * .02, -s * .72); g.lineTo(s * .3, -s * .16); g.lineTo(s * .02, -s * .16); g.fill(); g.fillStyle = "#f2f2f2"; g.beginPath(); g.moveTo(-s * .02, -s * .66); g.lineTo(-s * .24, -s * .16); g.lineTo(-s * .02, -s * .16); g.fill(); g.restore() }
    else if (k === "car") { g.fillStyle = c || "#2f7de1"; g.beginPath(); g.moveTo(-s * .45 + x, y - s * .12); g.lineTo(s * .45 + x, y - s * .12); g.lineTo(s * .42 + x, y - s * .26); g.lineTo(s * .2 + x, y - s * .3); g.lineTo(s * .1 + x, y - s * .46); g.lineTo(-s * .2 + x, y - s * .46); g.lineTo(-s * .3 + x, y - s * .28); g.lineTo(-s * .45 + x, y - s * .24); g.closePath(); g.fill(); g.fillStyle = "rgba(190,225,255,.85)"; g.beginPath(); g.moveTo(x - s * .17, y - s * .42); g.lineTo(x + s * .08, y - s * .42); g.lineTo(x + s * .16, y - s * .29); g.lineTo(x - s * .25, y - s * .29); g.fill(); g.fillStyle = "#15171c";[-.26, .28].forEach(function (dx) { g.beginPath(); g.arc(x + dx * s, y - s * .1, s * .09, 0, 6.3); g.fill(); g.fillStyle = "#b9bdc6"; g.beginPath(); g.arc(x + dx * s, y - s * .1, s * .045, 0, 6.3); g.fill(); g.fillStyle = "#15171c" }); if (glow) { g.fillStyle = "rgba(255,240,180,.8)"; g.beginPath(); g.arc(x + s * .44, y - s * .2, s * .03, 0, 6.3); g.fill() } }
    else if (k === "flag") { cap(g, x, y, x, y - s * .9, s * .025, "#d9dde5"); g.fillStyle = c || "#e8453c"; g.beginPath(); g.moveTo(x, y - s * .9); for (var fx = 0; fx <= 1; fx += .1) g.lineTo(x + fx * s * .36, y - s * .9 + Math.sin(fx * 5 - t * 4) * s * .02); for (var fx2 = 1; fx2 >= 0; fx2 -= .1) g.lineTo(x + fx2 * s * .36, y - s * .66 + Math.sin(fx2 * 5 - t * 4) * s * .02); g.fill() }
    else if (k === "gift") { g.fillStyle = c || "#e0527f"; g.fillRect(x - s * .13, y - s * .22, s * .26, s * .22); g.fillStyle = "#f2b632"; g.fillRect(x - s * .015, y - s * .22, s * .03, s * .22); g.fillRect(x - s * .13, y - s * .12, s * .26, s * .03); g.beginPath(); g.ellipse(x - s * .04, y - s * .25, s * .05, s * .03, -.4, 0, 6.3); g.fill(); g.beginPath(); g.ellipse(x + s * .04, y - s * .25, s * .05, s * .03, .4, 0, 6.3); g.fill() }
    else if (k === "rocket") { var rb = Math.sin(t * 2) * s * .01; g.save(); g.translate(x, y - s * .05 + rb); var fl3 = .8 + .2 * Math.sin(t * 20); g.fillStyle = "#ffb347"; g.beginPath(); g.moveTo(-s * .06, 0); g.lineTo(0, s * .26 * fl3); g.lineTo(s * .06, 0); g.fill(); g.fillStyle = "#f2f4f8"; g.beginPath(); g.moveTo(0, -s * .9); g.quadraticCurveTo(s * .16, -s * .55, s * .13, 0); g.lineTo(-s * .13, 0); g.quadraticCurveTo(-s * .16, -s * .55, 0, -s * .9); g.fill(); g.fillStyle = "#e8453c"; g.beginPath(); g.moveTo(0, -s * .9); g.quadraticCurveTo(s * .08, -s * .78, s * .1, -s * .68); g.lineTo(-s * .1, -s * .68); g.quadraticCurveTo(-s * .08, -s * .78, 0, -s * .9); g.fill(); g.beginPath(); g.moveTo(s * .13, -s * .2); g.lineTo(s * .26, 0); g.lineTo(s * .13, 0); g.moveTo(-s * .13, -s * .2); g.lineTo(-s * .26, 0); g.lineTo(-s * .13, 0); g.fill(); g.fillStyle = "#6ab7ff"; g.beginPath(); g.arc(0, -s * .5, s * .06, 0, 6.3); g.fill(); g.restore() }
    else if (k === "laptop") { g.fillStyle = "#c9ced6"; g.fillRect(x - s * .22, y - s * .03, s * .44, s * .03); g.fillStyle = "#2b2f38"; g.fillRect(x - s * .19, y - s * .27, s * .38, s * .24); g.fillStyle = "rgba(95,224,255," + (.6 + .2 * Math.sin(t * 2)) + ")"; g.fillRect(x - s * .17, y - s * .25, s * .34, s * .2) }
    else if (k === "tower") { var tw = s * .22, th = s * (1 + .5 * (o.i % 3 / 2)); g.fillStyle = c || "#3d4660"; g.fillRect(x - tw / 2, y - th, tw, th); g.fillStyle = glow ? "rgba(255,226,150,.8)" : "rgba(190,225,255,.55)"; for (var wy = y - th + s * .06; wy < y - s * .05; wy += s * .09) for (var wx = x - tw / 2 + s * .03; wx < x + tw / 2 - s * .04; wx += s * .06) g.fillRect(wx, wy, s * .03, s * .045) }
  }
  function drawBird(g, x, y, s, t, i) { var f = Math.sin(t * 7 + i * 2) * .5; g.strokeStyle = "rgba(30,40,60,.8)"; g.lineWidth = s * .12; g.lineCap = "round"; g.beginPath(); g.moveTo(x - s, y - s * f * .5); g.quadraticCurveTo(x - s * .4, y - s * (.4 + f), x, y); g.quadraticCurveTo(x + s * .4, y - s * (.4 + f), x + s, y - s * f * .5); g.stroke() }
  function drawPet(g, o, x, y, H, t) {
    var s = H * .55, f = o.f, ph = o.i * 1.7, run = o.a === "run" || o.a === "walk", cy = t * (o.a === "run" ? 9 : 5) + ph, col = (o.k === "cat" ? ["#d98c3f", "#8d8d96", "#2b2b30", "#e8e0d0"] : ["#a8734a", "#d9c7a0", "#4a3a30", "#e8e0d0"])[o.i % 4], bob = run ? -Math.abs(Math.sin(cy)) * s * .06 : Math.sin(t * 2 + ph) * s * .006;
    g.save(); g.translate(x, y + bob); g.scale(f, 1); g.fillStyle = "rgba(0,0,0,.14)"; g.beginPath(); g.ellipse(0, -bob, s * .4, s * .06, 0, 0, 6.3); g.fill();
    [[-.28, 0], [-.18, Math.PI], [.18, 0], [.28, Math.PI]].forEach(function (L, i) { var a = run ? Math.sin(cy + L[1]) * .6 : 0; cap(g, L[0] * s, -s * .26, L[0] * s + Math.sin(a) * s * .18, -s * .02 + (run ? -Math.abs(Math.cos(a)) * 0 : 0), s * .07, darker(col, .2)) });
    g.fillStyle = col; g.beginPath(); g.ellipse(0, -s * .32, s * .4, s * .2, 0, 0, 6.3); g.fill(); g.fillStyle = lighter(col, .35); g.beginPath(); g.ellipse(s * .05, -s * .26, s * .28, s * .11, 0, 0, 6.3); g.fill();
    var wag = Math.sin(t * 12 + ph) * .5; cap(g, -s * .36, -s * .4, -s * .52, -s * (.55 + wag * .1), s * .06, col);
    g.fillStyle = col; g.beginPath(); g.arc(s * .42, -s * .5, s * .15, 0, 6.3); g.fill(); g.fillStyle = lighter(col, .3); g.beginPath(); g.ellipse(s * .55, -s * .46, s * .09, s * .06, 0, 0, 6.3); g.fill(); g.fillStyle = "#222"; g.beginPath(); g.arc(s * .6, -s * .48, s * .02, 0, 6.3); g.moveTo(s * .468, -s * .54); g.arc(s * .45, -s * .54, s * .018, 0, 6.3); g.fill();
    g.fillStyle = darker(col, .3); if (o.k === "cat") { g.beginPath(); g.moveTo(s * .33, -s * .6); g.lineTo(s * .36, -s * .76); g.lineTo(s * .44, -s * .64); g.fill(); g.beginPath(); g.moveTo(s * .46, -s * .62); g.lineTo(s * .53, -s * .74); g.lineTo(s * .54, -s * .58); g.fill() } else { g.beginPath(); g.ellipse(s * .35, -s * .52 + Math.sin(cy * 2) * s * .01, s * .05, s * .1, .3, 0, 6.3); g.fill() }
    g.restore();
  }
  function drawPerson(g, o, x, y, H, t, set, all, W2, pan, gy, sc0) {
    var k = o.k, f = o.f, i = o.i, K = k === "child" ? .66 : k === "elder" ? .93 : k === "teen" ? .86 : 1, act = o.a, cold = set === "snow" || set === "mountain", skin = SKINS[(i * 2 + 1) % SKINS.length], hair = HAIRS[(i * 3 + 2) % HAIRS.length], coat = o.c, pants = darker(coat, .55);
    if (k === "robot") { skin = "#c9d3de"; hair = "#8da0b5" } if (k === "astronaut") { skin = "#e8edf3"; coat = "#f2f4f8"; pants = "#dfe3ea" }
    var h = H * K, cyc = t * (act === "run" ? 9 : act === "walk" ? 5 : act === "dance" ? 4.2 : 2) + i * 1.3, sit = act === "sit", sw = act === "run" ? .75 : act === "walk" ? .42 : act === "dance" ? .28 : act === "jump" ? .35 : 0;
    var bob = act === "jump" ? -Math.abs(Math.sin(t * 4 + i)) * h * .32 : act === "run" ? -Math.abs(Math.sin(cyc)) * h * .05 : act === "walk" ? -Math.abs(Math.sin(cyc)) * h * .02 : act === "dance" ? Math.sin(cyc * 2) * h * .03 : Math.sin(t * 2 + i) * h * .006;
    g.save(); g.translate(x, y); g.scale(f, 1);
    var gap = act === "jump" ? Math.min(0, bob) : 0; g.fillStyle = "rgba(0,0,0," + (.16 - Math.abs(gap) / h * .2) + ")"; g.beginPath(); g.ellipse(0, 0, h * .2, h * .045, 0, 0, 6.3); g.fill(); g.translate(0, bob);
    var hipY = sit ? -h * .2 : -h * .44, legL = sit ? h * .26 : h * .44, shY = hipY - h * .3;
    for (var s2 = -1; s2 <= 1; s2 += 2) { var a = sit ? 1.3 : Math.sin(cyc + (s2 > 0 ? 3.14 : 0)) * sw; var lx = s2 * h * .06, ex = lx + Math.sin(a) * legL, ey = hipY + Math.cos(a) * legL; cap(g, lx, hipY, ex, ey, h * .105, pants); g.fillStyle = k === "robot" ? "#8da0b5" : "#2b2320"; g.beginPath(); g.ellipse(ex + (sit ? h * .03 : h * .03), ey, h * .075, h * .04, 0, 0, 6.3); g.fill() }
    var tg = g.createLinearGradient(0, shY, 0, hipY); tg.addColorStop(0, lighter(coat, .18)); tg.addColorStop(1, coat); g.fillStyle = tg; g.beginPath(); g.moveTo(-h * .16, shY + h * .04); g.quadraticCurveTo(-h * .17, shY, -h * .11, shY); g.lineTo(h * .11, shY); g.quadraticCurveTo(h * .17, shY, h * .16, shY + h * .04); g.lineTo(h * .14, hipY + h * .04); g.lineTo(-h * .14, hipY + h * .04); g.closePath(); g.fill();
    if (cold) { g.fillStyle = COATS[(i + 3) % COATS.length]; g.fillRect(-h * .12, shY - h * .015, h * .24, h * .05); g.fillRect(h * .02, shY, h * .045, h * .14) }
    /* arms */
    var arm = function (side, th, bend) { var sx2 = side * h * .15, sy2 = shY + h * .035, L = h * .17, ex = sx2 + Math.sin(th) * L, ey = sy2 + Math.cos(th) * L, th2 = th + bend, hx = ex + Math.sin(th2) * L * 1.02, hy = ey + Math.cos(th2) * L * 1.02; cap(g, sx2, sy2, ex, ey, h * .085, coat); cap(g, ex, ey, hx, hy, h * .075, darker(coat, .08)); g.fillStyle = cold ? COATS[(i + 5) % COATS.length] : skin; g.beginPath(); g.arc(hx, hy, h * .05, 0, 6.3); g.fill(); return [hx, hy] };
    var tp = ((t + i * .5) % (1.7 + i * .23)) / (1.7 + i * .23), ar = 0, al = 0, br = .5, bl = .5;
    if (act === "throw") { ar = tp < .3 ? mx(.3, -1.5, ez(tp / .3)) : tp < .42 ? mx(-1.5, 2.3, (tp - .3) / .12) : mx(2.3, .3, ez((tp - .42) / .58)); al = -.4 + Math.sin(t * 2) * .05; br = tp < .42 ? .3 : .6 }
    else if (act === "wave") { ar = 2.7 + Math.sin(t * 7 + i) * .35; al = -.25; br = .35 + Math.sin(t * 7 + i) * .3 }
    else if (act === "jump") { ar = 2.7; al = -2.7; br = bl = .1 }
    else if (act === "dance") { ar = 2.2 + Math.sin(cyc * 2) * .5; al = -2.2 + Math.sin(cyc * 2 + 1.5) * .5; br = bl = .4 }
    else if (act === "run") { ar = Math.sin(cyc) * .95; al = -ar; br = bl = .9 }
    else if (act === "walk") { ar = Math.sin(cyc) * .42; al = -ar; br = bl = .3 }
    else if (act === "read") { ar = .9; al = -.9; br = bl = 1.2 }
    else if (act === "hug") { ar = 1.4; al = -1.4; br = bl = .7 }
    else if (act === "point") { ar = 1.45; al = -.3; br = 0 }
    else if (act === "build") { ar = 1 + Math.sin(t * 6 + i) * .6; al = -.5; br = .5 }
    else { ar = .22 + Math.sin(t * 1.6 + i) * .03; al = -.22; br = bl = .15 }
    var hl = arm(-1, al, -bl), hr = arm(1, ar, br);
    if (act === "read") { g.fillStyle = "#e8453c"; g.fillRect(h * -.02, shY + h * .13, h * .2, h * .13); g.fillStyle = "#fff"; g.fillRect(h * -.005, shY + h * .14, h * .17, h * .11) }
    if (act === "build") { cap(g, hr[0], hr[1], hr[0] + h * .1, hr[1] - h * .08, h * .025, "#6b4a2f"); g.fillStyle = "#8d9097"; g.fillRect(hr[0] + h * .06, hr[1] - h * .13, h * .09, h * .05) }
    /* head */
    var hr0 = h * (k === "child" ? .15 : .115), hy0 = shY - hr0 * .95; g.fillStyle = skin; g.beginPath(); g.arc(0, hy0, hr0, 0, 6.3); g.fill();
    if (k === "astronaut") { g.fillStyle = "#f2f4f8"; g.beginPath(); g.arc(0, hy0, hr0 * 1.25, 0, 6.3); g.fill(); g.fillStyle = "#1b2a4a"; g.beginPath(); g.ellipse(h * .01, hy0, hr0 * .95, hr0 * .8, 0, 0, 6.3); g.fill(); g.fillStyle = "rgba(255,255,255,.3)"; g.beginPath(); g.ellipse(-hr0 * .25, hy0 - hr0 * .25, hr0 * .3, hr0 * .15, -.5, 0, 6.3); g.fill() }
    else if (k === "robot") { g.fillStyle = skin; g.fillRect(-hr0, hy0 - hr0, hr0 * 2, hr0 * 1.9); g.fillStyle = "#5fe0ff"; g.beginPath(); g.arc(-hr0 * .4, hy0 - hr0 * .1, hr0 * .2, 0, 6.3); g.moveTo(hr0 * .6, hy0 - hr0 * .1); g.arc(hr0 * .4, hy0 - hr0 * .1, hr0 * .2, 0, 6.3); g.fill(); cap(g, 0, hy0 - hr0, 0, hy0 - hr0 * 1.6, h * .015, "#8da0b5"); g.fillStyle = "#ff5a5a"; g.beginPath(); g.arc(0, hy0 - hr0 * 1.65, hr0 * .15, 0, 6.3); g.fill() }
    else {
      if (cold) { var bc = COATS[(i + 1) % COATS.length]; g.fillStyle = bc; g.beginPath(); g.arc(0, hy0 - hr0 * .1, hr0 * 1.08, Math.PI, 0); g.lineTo(hr0 * 1.08, hy0 + hr0 * .05); g.lineTo(-hr0 * 1.08, hy0 + hr0 * .05); g.closePath(); g.fill(); g.fillStyle = lighter(bc, .4); g.fillRect(-hr0 * 1.1, hy0 - hr0 * .08, hr0 * 2.2, hr0 * .2); g.beginPath(); g.arc(0, hy0 - hr0 * 1.12, hr0 * .22, 0, 6.3); g.fill() }
      else { g.fillStyle = k === "elder" ? "#d9d9d9" : hair; g.beginPath(); g.arc(0, hy0 - hr0 * .08, hr0 * 1.06, Math.PI * 1.02, Math.PI * 1.98); g.quadraticCurveTo(hr0 * .6, hy0 - hr0 * .5, -hr0 * .2, hy0 - hr0 * .4); g.closePath(); g.fill() }
      g.fillStyle = "#231a16"; g.beginPath(); g.arc(hr0 * .32, hy0 + hr0 * .05, hr0 * .09, 0, 6.3); g.moveTo(-hr0 * .09, hy0 + hr0 * .05); g.arc(-hr0 * .18, hy0 + hr0 * .05, hr0 * .09, 0, 6.3); g.fill();
      g.strokeStyle = "#8a3b2e"; g.lineWidth = Math.max(1.2, hr0 * .07); g.lineCap = "round"; g.beginPath(); g.arc(hr0 * .08, hy0 + hr0 * .22, hr0 * .3, .15, Math.PI - .15); g.stroke(); g.fillStyle = "rgba(255,120,120,.28)"; g.beginPath(); g.arc(hr0 * .5, hy0 + hr0 * .28, hr0 * .15, 0, 6.3); g.moveTo(-hr0 * .2, hy0 + hr0 * .28); g.arc(-hr0 * .35, hy0 + hr0 * .28, hr0 * .15, 0, 6.3); g.fill()
    }
    g.restore();
  }

  /* ───────────── Overlay FX ───────────── */
  function makeFx(kind, S) {
    var r = RS(S.seed + 77), n = kind === "rain" ? 110 : kind === "snow" ? 130 : kind === "embers" ? 60 : kind === "dust" ? 70 : 0, a = [];
    for (var i = 0; i < n; i++) a.push([r(), r(), .4 + r() * 1.2, r() * 6.3, .3 + r() * .7]);
    return function (g, t) {
      var w = S.w, h = S.h, U = S.U / 720, pc = h2r(S.pal[2]);
      if (kind === "dust") { g.globalCompositeOperation = "lighter"; a.forEach(function (p) { var x = ((p[0] + Math.sin(t * .2 * p[4] + p[3]) * .03) % 1 + 1) % 1 * w, y = (((p[1] - t * .012 * p[4]) % 1) + 1) % 1 * h, al = (.12 + .3 * Math.max(0, Math.sin(t * p[4] * 1.4 + p[3]))) * p[4]; g.fillStyle = rgb(mixc(pc, [255, 255, 255], .5), al); g.beginPath(); g.arc(x, y, p[2] * 1.4 * U, 0, 6.3); g.fill() }); g.globalCompositeOperation = "source-over" }
      else if (kind === "snow") { g.fillStyle = "rgba(255,255,255,.75)"; a.forEach(function (p) { var x = ((p[0] + Math.sin(t * .5 + p[3]) * .02) % 1 + 1) % 1 * w, y = (((p[1] + t * .05 * p[4]) % 1) + 1) % 1 * h; g.globalAlpha = .3 + p[4] * .5; g.beginPath(); g.arc(x, y, p[2] * 1.8 * U, 0, 6.3); g.fill() }); g.globalAlpha = 1 }
      else if (kind === "embers") { g.globalCompositeOperation = "lighter"; a.forEach(function (p) { var x = ((p[0] + Math.sin(t * .6 + p[3]) * .04) % 1 + 1) % 1 * w, y = (((p[1] - t * .06 * p[4]) % 1) + 1) % 1 * h; g.fillStyle = "rgba(255," + (120 + p[4] * 90 | 0) + ",60," + (.35 + .4 * Math.sin(t * 5 * p[4] + p[3])) + ")"; g.beginPath(); g.arc(x, y, p[2] * 1.6 * U, 0, 6.3); g.fill() }); g.globalCompositeOperation = "source-over" }
      else if (kind === "rain") { g.strokeStyle = "rgba(190,210,255,.28)"; g.lineWidth = 1.2 * U; g.beginPath(); a.forEach(function (p) { var x = p[0] * w * 1.1, y = (((p[1] + t * (.9 + p[4])) % 1) + 1) % 1 * h * 1.1 - 20; g.moveTo(x, y); g.lineTo(x - 8 * U, y + 26 * U * p[2]) }); g.stroke() }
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
      var bd = Object.create(BD[sc.bg] || BD.gradient), s2 = { w: S.w, h: S.h, U: S.U, pal: S.pal, seed: S.seed + i * 31, rs: RS(S.seed + i * 131 + 3) };
      bd.prep(s2, sc); return { sc: sc, bd: bd, fx: makeFx(sc.fx, S), S2: s2 }
    });
    this.fxOverall = null;
    function drawScene(g, i, lt, cam, alpha) {
      var o = self.sc[i], s = o.sc, p = cl(lt / s.d, 0, 1), c = camOf(s, p), U = S.U, pan = { x: c.x * U * .045, y: c.y * U * .03 };
      g.save(); g.globalAlpha = alpha == null ? 1 : alpha;
      g.translate(S.w / 2, S.h / 2); g.scale(c.z * (cam || 1), c.z * (cam || 1)); g.translate(-S.w / 2, -S.h / 2);
      o.bd.draw(g, lt, p, pan, S); g.restore();
      g.save(); g.globalAlpha = alpha == null ? 1 : alpha; o.fx(g, lt); g.restore();
    }
    function wrap(g, text, maxW) {
      var words = text.split(" "), lines = [], cur = "";
      words.forEach(function (w) { var test = cur ? cur + " " + w : w; if (g.measureText(test.replace(/\*/g, "")).width > maxW && cur) { lines.push(cur); cur = w } else cur = test }); if (cur) lines.push(cur); return lines
    }
    function drawText(g, s, lt, alpha) {
      var w = S.w, h = S.h, U = S.U, pal = S.pal, hi = h2r(pal[2]), rtl = isRTL(s.title + s.sub), por = h > w;
      var low = s.bg === "scene" || s.bg === "image";
      if (low) { var sk2 = Math.min(ez(seg(lt, .2, .9)), ez(seg(s.d - lt - self.tr * .35, 0, .5))) * (alpha == null ? 1 : alpha); var sg = g.createLinearGradient(0, h * (por ? .6 : .55), 0, h); sg.addColorStop(0, "rgba(0,0,0,0)"); sg.addColorStop(1, "rgba(0,0,0," + (.62 * sk2) + ")"); g.fillStyle = sg; g.fillRect(0, h * (por ? .6 : .55), w, h * (por ? .4 : .45)) }
      var inT = lt, outT = s.d - lt - self.tr * .35, k = Math.min(ez(seg(inT, .35, 1)), ez(seg(outT, 0, .5))); if (k <= .002 && lt > .5) return;
      g.save(); g.globalAlpha = (alpha == null ? 1 : alpha); g.direction = rtl ? "rtl" : "ltr"; g.textAlign = "center"; g.textBaseline = "alphabetic";
      var maxW = w * (por ? .84 : .62), fs = U * (por ? .105 : .08) * (low ? .74 : 1); if (s.title.length > 40) fs *= .86; if (s.title.length > 64) fs *= .86;
      var lines, lh, tries = 0; do { g.font = "700 " + fs + "px " + FONT; lines = wrap(g, s.title, maxW); lh = fs * 1.14; if (lines.length * lh > h * .36) fs *= .9; else break } while (++tries < 6);
      var subFs = fs * .36, subLines = []; if (s.sub) { g.font = "500 " + subFs + "px " + FONT; subLines = wrap(g, s.sub, maxW * 1.02) }
      var blockH = lines.length * lh + (subLines.length ? subFs * .9 + subLines.length * subFs * 1.45 : 0), cy = low ? (por ? h * .85 : h * .84) : (por ? h * .6 : h * .5), y0 = cy - blockH / 2, cx = w / 2;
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
      g.globalCompositeOperation = "source-over"; g.globalAlpha = 1; g.fillStyle = S.pal[0]; g.fillRect(0, 0, S.w, S.h);
      if (nextI >= 0 && lt > overlapStart) {
        var f = ez((lt - overlapStart) / tr), tx = s.tx, bt = t - self.starts[nextI];
        drawScene(g, i, lt, tx === "zoom" ? 1 + f * .35 : 1, tx === "zoom" || tx === "fade" ? 1 - f : 1);
        if (tx === "wipe") { g.save(); g.beginPath(); g.rect(0, 0, S.w * f, S.h); g.clip(); drawScene(g, nextI, bt, 1, 1); g.restore(); g.fillStyle = "rgba(255,255,255," + (.5 * Math.sin(f * Math.PI)) + ")"; g.fillRect(S.w * f - 2, 0, 3, S.h) }
        else { drawScene(g, nextI, bt, tx === "zoom" ? .8 + .2 * f : 1, tx === "zoom" ? f : tx === "flash" ? (f > .5 ? 1 : 0) : f); if (tx === "flash") { g.fillStyle = "rgba(255,250,235," + (Math.sin(f * Math.PI) * .85) + ")"; g.fillRect(0, 0, S.w, S.h) } }
        drawText(g, s, lt, (1 - f)); drawText(g, self.sc[nextI].sc, bt, f)
      } else { drawScene(g, i, lt, 1, 1); drawText(g, s, lt, 1) }
      /* grade */
      var w = S.w, h = S.h, pc = h2r(S.pal[1]);
      var vg = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .3, w / 2, h / 2, Math.max(w, h) * .75); vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,0,0,.55)"); g.fillStyle = vg; g.fillRect(0, 0, w, h);
      g.globalCompositeOperation = "soft-light"; g.globalAlpha = .22; g.fillStyle = vgrad(g, 0, 0, 0, h, [[0, rgb(mixc(pc, [0, 0, 0], .3))], [1, rgb(h2r(S.pal[2]))]]); g.fillRect(0, 0, w, h);
      g.globalCompositeOperation = "source-over"; g.globalAlpha = .07; var gt = grainCanvas(), ox = (Math.random() * 256) | 0, oy = (Math.random() * 256) | 0; g.save(); g.translate(-ox, -oy); g.fillStyle = g.createPattern(gt, "repeat"); g.fillRect(ox, oy, w, h); g.restore(); g.globalAlpha = 1;
      var fi = 1 - ez(seg(t, 0, .7)), fo = ez(seg(t, self.total - 1.0, self.total - .15)); if (fi > 0 || fo > 0) { g.fillStyle = "rgba(0,0,0," + Math.max(fi, fo) + ")"; g.fillRect(0, 0, w, h) }
    }
  }

  /* ───────────── Score (generative, WebAudio) ───────────── */
  var SHARED_AC = null;
  function primeAudio() { /* must run inside a tap: iOS only unlocks audio there */
    try { var AC = W.AudioContext || W.webkitAudioContext; if (!AC) return; if (!SHARED_AC || SHARED_AC.state === "closed") SHARED_AC = new AC(); if (SHARED_AC.state !== "running") SHARED_AC.resume(); var b = SHARED_AC.createBuffer(1, 1, 22050), sr = SHARED_AC.createBufferSource(); sr.buffer = b; sr.connect(SHARED_AC.destination); sr.start(0) } catch (e) { }
  }
  function Score(mood, dur, ext) {
    var AC = W.AudioContext || W.webkitAudioContext; if (!AC) return null;
    var ac = ext || (SHARED_AC && SHARED_AC.state !== "closed" ? SHARED_AC : new AC()), dest = ext ? ac.destination : ac.createMediaStreamDestination(), master = ac.createGain(); master.gain.value = 0;
    var lp = ac.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 1400; lp.Q.value = .4;
    var dl = ac.createDelay(1); dl.delayTime.value = .34; var fb = ac.createGain(); fb.gain.value = .36; var dlp = ac.createBiquadFilter(); dlp.type = "lowpass"; dlp.frequency.value = 1800; var wet = ac.createGain(); wet.gain.value = .45;
    lp.connect(master); lp.connect(dl); dl.connect(dlp); dlp.connect(fb); fb.connect(dl); dlp.connect(wet); wet.connect(master); master.connect(dest);
    var N = function (n) { return 440 * Math.pow(2, (n - 69) / 12) };
    var prog = { calm: [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]], epic: [[50, 53, 57], [46, 50, 53], [53, 57, 60], [48, 52, 55]], tense: [[48, 51, 55], [44, 48, 51], [46, 50, 53], [43, 46, 50]], bright: [[48, 52, 55], [55, 59, 62], [57, 60, 64], [53, 57, 60]] }[mood] || [[57, 60, 64]], bpm = mood === "epic" ? 84 : mood === "bright" ? 100 : mood === "tense" ? 76 : 0, bar = 4.2;
    return {
      stream: ext ? null : dest.stream, ctx: ac,
      start: function () {
        if (!ext) { try { ac.resume() } catch (e) { } } var t0 = ac.currentTime + .05, i;
        master.gain.setValueAtTime(0, t0); master.gain.linearRampToValueAtTime(.5, t0 + 1.6); master.gain.setValueAtTime(.5, t0 + Math.max(1.7, dur - 1.8)); master.gain.linearRampToValueAtTime(0, t0 + dur);
        lp.frequency.setValueAtTime(500, t0); lp.frequency.linearRampToValueAtTime(2400, t0 + dur * .7); lp.frequency.linearRampToValueAtTime(900, t0 + dur);
        for (i = 0; i * bar < dur; i++) {
          var ch = prog[i % prog.length], bt = t0 + i * bar;
          ch.concat([ch[0] - 12]).forEach(function (n, k) { [-5, 4].forEach(function (d) { var o = ac.createOscillator(), gn = ac.createGain(); o.type = k === 3 ? "sine" : "triangle"; o.frequency.value = N(n + 12 * (k === 3 ? 0 : 0)); o.detune.value = d; gn.gain.setValueAtTime(0, bt); gn.gain.linearRampToValueAtTime(k === 3 ? .16 : .085, bt + 1.1); gn.gain.linearRampToValueAtTime(.0001, bt + bar + .8); o.connect(gn); gn.connect(lp); o.start(bt); o.stop(bt + bar + .9) }) });
          if (mood !== "calm") { /* soft arpeggio */ for (var a = 0; a < 8; a++) { var nt = ch[a % 3] + 12 + (a > 5 ? 12 : 0), at = bt + a * bar / 8, o = ac.createOscillator(), gn = ac.createGain(); o.type = "sine"; o.frequency.value = N(nt); gn.gain.setValueAtTime(0, at); gn.gain.linearRampToValueAtTime(.05, at + .02); gn.gain.exponentialRampToValueAtTime(.0005, at + .55); o.connect(gn); gn.connect(lp); o.start(at); o.stop(at + .6) } }
        }
        if (bpm) { var step = 60 / bpm; for (i = 0; i * step < dur - .5; i++) if (i % 2 === 0 || mood === "bright") { var kt = t0 + 2 + i * step; if (kt > t0 + dur - 1) break; var o2 = ac.createOscillator(), g2 = ac.createGain(); o2.type = "sine"; o2.frequency.setValueAtTime(110, kt); o2.frequency.exponentialRampToValueAtTime(44, kt + .14); g2.gain.setValueAtTime(.0001, kt); g2.gain.exponentialRampToValueAtTime(.32, kt + .01); g2.gain.exponentialRampToValueAtTime(.0001, kt + .28); o2.connect(g2); g2.connect(master); o2.start(kt); o2.stop(kt + .3) } }
      },
      stop: function () { try { master.gain.cancelScheduledValues(ac.currentTime); master.gain.setValueAtTime(0, ac.currentTime); if (ext) return; master.disconnect(); if (ac !== SHARED_AC) ac.close() } catch (e) { } }
    }
  }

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

  /* ───────────── Frame-exact export: WebCodecs (H.264 + AAC) → MP4 ─────────────
     Renders every frame by time instead of recording the screen, so it cannot come out black
     or depend on the tab staying awake. Falls back to the recorder when unsupported. */
  /* false only when the browser definitely rejects the file */
  function canPlay(blob) {
    return new Promise(function (res) {
      var v = D.createElement("video"), u = "", done = false; v.muted = true; v.playsInline = true; v.preload = "auto";
      function f(ok) { if (done) return; done = true; try { v.removeAttribute("src"); v.load() } catch (e) { } try { URL.revokeObjectURL(u) } catch (e) { } res(ok) }
      v.onloadedmetadata = function () { f(v.videoWidth > 0 ? true : false) }; v.onerror = function () { f(false) }; setTimeout(function () { f(true) }, 5000);
      try { u = URL.createObjectURL(blob); v.src = u; v.load() } catch (e) { f(true) }
    })
  }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms) }) }
  function cat(list) { var n = 0, i; for (i = 0; i < list.length; i++) n += list[i].length; var o = new Uint8Array(n), p = 0; for (i = 0; i < list.length; i++) { o.set(list[i], p); p += list[i].length } return o }
  function u8(a) { return new Uint8Array(a) }
  function u16(n) { return [n >> 8 & 255, n & 255] }
  function u32(n) { return [n >>> 24 & 255, n >>> 16 & 255, n >>> 8 & 255, n & 255] }
  function str4(s) { return [s.charCodeAt(0), s.charCodeAt(1), s.charCodeAt(2), s.charCodeAt(3)] }
  function bx(type) { var parts = [].slice.call(arguments, 1).map(function (p) { return p instanceof Uint8Array ? p : u8(p) }), body = cat(parts); return cat([u8(u32(body.length + 8).concat(str4(type))), body]) }
  function fb(type, ver, parts) { return bx.apply(null, [type, u8([ver, 0, 0, 0])].concat(parts)) }
  function matrix() { return u8([].concat(u32(0x10000), u32(0), u32(0), u32(0), u32(0x10000), u32(0), u32(0), u32(0), u32(0x40000000))) }
  function runs(vals) { var out = [], i = 0; while (i < vals.length) { var j = i; while (j < vals.length && vals[j] === vals[i]) j++; out.push([j - i, vals[i]]); i = j } return out }
  /* v: {w,h,fps,desc,samples:[{d,key}]}  a: null | {sr,ch,asc,samples:[{d,dur}]} */
  function muxMp4(v, a) {
    var vN = v.samples.length, vTs = v.fps * 1000, vDur = vN * 1000, movMs = Math.round(vN / v.fps * 1000), aDur = 0;
    if (a) { a.samples.forEach(function (s) { aDur += s.dur }); a.dur = aDur }
    function trak(id, kind) {
      var isV = kind === "v", s = isV ? v : a, n = s.samples.length, ts = isV ? vTs : a.sr, dur = isV ? vDur : Math.round(a.dur / 1e6 * a.sr);
      var sizes = u8([].concat.apply([], s.samples.map(function (x) { return u32(x.d.length) })));
      var deltas = isV ? s.samples.map(function () { return 1000 }) : s.samples.map(function (x) { return Math.round(x.dur / 1e6 * a.sr) });
      var stts = fb("stts", 0, [u32(runs(deltas).length), u8([].concat.apply([], runs(deltas).map(function (r) { return u32(r[0]).concat(u32(r[1])) })))]);
      var keys = []; if (isV) s.samples.forEach(function (x, i) { if (x.key) keys.push(i + 1) });
      var entry;
      if (isV) entry = bx("avc1", u8([0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0].concat(u16(v.w), u16(v.h), u32(0x480000), u32(0x480000), u32(0), [0, 1], new Array(32).fill(0), [0, 0x18, 0xff, 0xff])), bx("avcC", v.desc));
      else {
        var asc = a.asc, dsi = [5, asc.length].concat([].slice.call(asc)), dcd = [4, 13 + dsi.length, 0x40, 0x15, 0, 0, 0].concat(u32(0), u32(0), dsi), es = [3, 3 + dcd.length + 3, 0, 1, 0].concat(dcd, [6, 1, 2]);
        entry = bx("mp4a", u8([0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0].concat(u16(a.ch), [0, 16, 0, 0, 0, 0], u16(a.sr), [0, 0])), fb("esds", 0, [u8(es)]))
      }
      var stbl = bx("stbl", fb("stsd", 0, [u8(u32(1)), entry]), stts, isV ? fb("stss", 0, [u8(u32(keys.length)), u8([].concat.apply([], keys.map(u32)))]) : u8([]), fb("stsc", 0, [u8([].concat(u32(1), u32(1), u32(n), u32(1)))]), fb("stsz", 0, [u8(u32(0)), u8(u32(n)), sizes]), fb("stco", 0, [u8(u32(1)), u8(u32(trak.off[kind] || 0))]));
      var minf;
      if (isV) minf = bx("minf", bx("vmhd", u8([0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0])), bx("dinf", fb("dref", 0, [u8(u32(1)), u8(u32(12).concat(str4("url "), [0, 0, 0, 1]))])), stbl);
      else minf = bx("minf", bx("smhd", u8([0, 0, 0, 0, 0, 0, 0, 0])), bx("dinf", fb("dref", 0, [u8(u32(1)), u8(u32(12).concat(str4("url "), [0, 0, 0, 1]))])), stbl);
      var tkhd = bx("tkhd", u8([0, 0, 0, 7].concat(u32(0), u32(0), u32(id), u32(0), u32(Math.round((isV ? vN / v.fps : a.dur / 1e6) * 1000)), u32(0), u32(0), [0, 0, 0, 0], isV ? [0, 0] : [1, 0], [0, 0]), matrix(), u8(isV ? u32(v.w << 16).concat(u32(v.h << 16)) : u32(0).concat(u32(0)))));
      var mdhd = bx("mdhd", u8([0, 0, 0, 0].concat(u32(0), u32(0), u32(ts), u32(dur), [0x55, 0xc4, 0, 0])));
      var hdlr = bx("hdlr", u8([0, 0, 0, 0].concat(u32(0), str4(isV ? "vide" : "soun"), u32(0), u32(0), u32(0), [0])));
      return bx("trak", tkhd, bx("mdia", mdhd, hdlr, minf))
    }
    trak.off = {};
    function moov() {
      var mvhd = bx("mvhd", u8([0, 0, 0, 0].concat(u32(0), u32(0), u32(1000), u32(movMs), u32(0x10000), [1, 0, 0, 0], u32(0), u32(0)), matrix(), u8(new Array(24).fill(0)), u8(u32(a ? 3 : 2))));
      return bx.apply(null, ["moov", mvhd, trak(1, "v")].concat(a ? [trak(2, "a")] : []))
    }
    var ftyp = bx("ftyp", u8(str4("isom").concat(u32(512), str4("isom"), str4("iso2"), str4("avc1"), str4("mp41")))), mlen = moov().length, base = ftyp.length + mlen + 8, vBytes = 0;
    v.samples.forEach(function (x) { vBytes += x.d.length });
    trak.off.v = base; trak.off.a = base + vBytes;
    var mo = moov(), data = v.samples.map(function (x) { return x.d }).concat(a ? a.samples.map(function (x) { return x.d }) : []), dl = 0; data.forEach(function (d) { dl += d.length });
    var mdatHead = u8(u32(dl + 8).concat(str4("mdat")));
    return new Blob([ftyp, mo, mdatHead].concat(data), { type: "video/mp4" })
  }
  function copyBytes(b) { var o = new Uint8Array(b.byteLength || b.length); o.set(b instanceof ArrayBuffer ? new Uint8Array(b) : new Uint8Array(b.buffer || b, b.byteOffset || 0, b.byteLength)); return o }
  async function produceWC(script, o, cv, hook) {
    var VE = W.VideoEncoder, VF = W.VideoFrame; if (!VE || !VF) return undefined;
    var w = cv.width & ~1, h = cv.height & ~1, fps = 30, bitrate = Math.round(w * h * fps * .2), cfg = null, cods = ["avc1.640028", "avc1.4d0028", "avc1.42001f"], i;
    if (w !== cv.width || h !== cv.height) return undefined;
    for (i = 0; i < cods.length && !cfg; i++) { try { var sp = await VE.isConfigSupported({ codec: cods[i], width: w, height: h, bitrate: bitrate, framerate: fps, latencyMode: "realtime", avc: { format: "avc" } }); if (sp && sp.supported) cfg = { codec: cods[i], width: w, height: h, bitrate: bitrate, framerate: fps, latencyMode: "realtime", avc: { format: "avc" } } } catch (e) { } }
    if (!cfg) return undefined;
    var wantA = !!o.music, SR = 44100;
    if (wantA) {
      if (!W.AudioEncoder || !W.AudioData || !W.OfflineAudioContext) return undefined;
      try { var sa = await W.AudioEncoder.isConfigSupported({ codec: "mp4a.40.2", sampleRate: SR, numberOfChannels: 2, bitrate: 128000 }); if (!sa || !sa.supported) return undefined } catch (e) { return undefined }
    }
    var eng = new Engine(cv, script, { seed: o.seed }); if (hook.engine) hook.engine(eng);
    var cancelled = false; hook.cancel = function () { cancelled = true };
    var wl = null; try { if (navigator.wakeLock) wl = await navigator.wakeLock.request("screen") } catch (e) { }
    var N = Math.max(2, Math.floor(eng.total * fps)), audio = null;
    try {
      if (wantA) {
        hook.prog && hook.prog(0, "Composing the score…");
        var oc = new W.OfflineAudioContext(2, Math.ceil(SR * eng.total), SR), sc = Score(script.mood, eng.total, oc); sc.start();
        var buf = await oc.startRendering(), asamp = [], asc = null, aerr = null;
        var ae = new W.AudioEncoder({ output: function (ch, meta) { if (!asc && meta && meta.decoderConfig && meta.decoderConfig.description) asc = copyBytes(meta.decoderConfig.description); var d = new Uint8Array(ch.byteLength); ch.copyTo(d); asamp.push({ d: d, dur: ch.duration || Math.round(1024 / SR * 1e6) }) }, error: function (e) { aerr = e } });
        ae.configure({ codec: "mp4a.40.2", sampleRate: SR, numberOfChannels: 2, bitrate: 128000 });
        var L = buf.getChannelData(0), R = buf.getChannelData(1), CH = SR;
        for (i = 0; i < L.length; i += CH) { var n = Math.min(CH, L.length - i), pl = new Float32Array(n * 2); pl.set(L.subarray(i, i + n), 0); pl.set(R.subarray(i, i + n), n); var ad = new W.AudioData({ format: "f32-planar", sampleRate: SR, numberOfFrames: n, numberOfChannels: 2, timestamp: Math.round(i / SR * 1e6), data: pl }); ae.encode(ad); ad.close() }
        await Promise.race([ae.flush(), sleep(20000)]); try { ae.close() } catch (e) { }
        if (aerr || !asamp.length) throw aerr || new Error("audio encode failed");
        audio = { sr: SR, ch: 2, asc: asc || u8([0x12, 0x10]), samples: asamp }
      }
      var vs = [], desc = null, verr = null, poster = null;
      var ve = new VE({ output: function (ch, meta) { if (!desc && meta && meta.decoderConfig && meta.decoderConfig.description) desc = copyBytes(meta.decoderConfig.description); var d = new Uint8Array(ch.byteLength); ch.copyTo(d); vs.push({ d: d, key: ch.type === "key" }) }, error: function (e) { verr = e } });
      ve.configure(cfg);
      var pf = Math.floor(Math.min(2.2, eng.total * .3) * fps), t00 = performance.now();
      for (i = 0; i < N; i++) {
        if (cancelled) { try { ve.close() } catch (e) { } return null }
        if (verr) throw verr;
        eng.frame(i / fps);
        if (i === pf) { try { poster = cv.toDataURL("image/jpeg", .7) } catch (e) { } }
        var fr = new VF(cv, { timestamp: Math.round(i * 1e6 / fps), duration: Math.round(1e6 / fps) }); ve.encode(fr, { keyFrame: i % 60 === 0 }); fr.close();
        hook.prog && hook.prog((i + 1) / N);
        var guard = 0; while (ve.encodeQueueSize > 6 && guard++ < 500) await sleep(4);
        if (i % 3 === 0) await sleep(0)
        if (performance.now() - t00 > 240000) throw new Error("rendering took too long")
      }
      await Promise.race([ve.flush(), sleep(20000)]); try { ve.close() } catch (e) { }
      if (verr) throw verr; if (!desc || vs.length < N * .9) throw new Error("video encode failed");
      var blob = muxMp4({ w: w, h: h, fps: fps, desc: desc, samples: vs }, audio);
      if (blob.size < 6000) throw new Error("empty file");
      return { blob: blob, mime: "video/mp4", ext: "mp4", poster: poster, interrupted: false }
    } finally { try { wl && wl.release() } catch (e) { } }
  }

  /* Render + record. Resolves {blob, mime, ext, poster}. */
  async function produce(script, o, cv, hook) {
    hook = hook || {};
    if (!hook.noWC) { try { var wr = await produceWC(script, o, cv, hook); if (wr !== undefined) { if (wr === null) return wr; wr.path = "frames"; if ((await canPlay(wr.blob)) !== false) return wr; try { console.warn("[video] frame export is not playable here, using the recorder") } catch (e3) { } } } catch (e) { try { console.warn("[video] frame export failed, using the recorder:", e) } catch (e2) { } } }
    var eng = new Engine(cv, script, { seed: o.seed }), mime = pickMime(), score = o.music ? Score(script.mood, eng.total) : null, wl = null;
    if (hook.engine) hook.engine(eng);
    try { if (navigator.wakeLock) wl = await navigator.wakeLock.request("screen") } catch (e) { }
    eng.frame(0);
    if (mime === null) { /* no MediaRecorder: play only */
      return await new Promise(function (res) { var t0 = performance.now(), dead = false; hook.cancel = function () { dead = true; res(null) }; (function loop() { if (dead) return; var t = (performance.now() - t0) / 1000; if (t >= eng.total) { res({ blob: null }); return } eng.frame(t); hook.prog && hook.prog(t / eng.total); requestAnimationFrame(loop) })() })
    }
    if (score && score.ctx.state !== "running") { try { score.ctx.resume() } catch (e) { } await new Promise(function (r) { setTimeout(r, 350) }); if (score.ctx.state !== "running") { score.stop(); score = null } } /* a stalled audio track makes the recorder write an empty video */
    var stream = cv.captureStream(30); if (score) score.stream.getAudioTracks().forEach(function (tk) { stream.addTrack(tk) });
    var opts = { videoBitsPerSecond: 7e6 }; if (mime) opts.mimeType = mime; var rec; try { rec = new MediaRecorder(stream, opts) } catch (e) { rec = new MediaRecorder(stream) }
    var chunks = []; rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data) };
    var done = new Promise(function (res) { rec.onstop = function () { res() } });
    var poster = null, vis = true, onVis = function () { if (D.hidden) vis = false }; D.addEventListener("visibilitychange", onVis);
    rec.start(); if (score) score.start();
    var cancelled = false; hook.cancel = function () { cancelled = true };
    await new Promise(function (res) {
      var t0 = performance.now(); (function loop() {
        if (cancelled) return res(); var t = (performance.now() - t0) / 1000; if (t >= eng.total) { eng.frame(eng.total - .01); return res() }
        eng.frame(t); if (!poster && t > Math.min(2.2, eng.total * .3)) { try { poster = cv.toDataURL("image/jpeg", .7) } catch (e) { } }
        hook.prog && hook.prog(t / eng.total); requestAnimationFrame(loop)
      })()
    });
    await new Promise(function (r) { setTimeout(r, 250) }); try { rec.stop() } catch (e) { } await Promise.race([done, sleep(8000)]); if (score) score.stop();
    D.removeEventListener("visibilitychange", onVis); try { wl && wl.release() } catch (e) { } stream.getTracks().forEach(function (tk) { try { tk.stop() } catch (e) { } });
    if (cancelled) return null;
    var type = (rec.mimeType || mime || "video/webm").split(";")[0], blob = new Blob(chunks, { type: type });
    if (blob.size < 6000) throw new Error("the recording came out empty — please try again");
    return { blob: blob, mime: type, ext: /mp4/.test(type) ? "mp4" : "webm", poster: poster, interrupted: !vis, path: "recorder" }
  }

  /* ───────────── Library (IndexedDB) ───────────── */
  var DB = null;
  function idb() { return DB || (DB = new Promise(function (res, rej) { try { var r = indexedDB.open("phr_vid", 1); r.onupgradeneeded = function () { r.result.createObjectStore("v", { keyPath: "id" }) }; r.onsuccess = function () { res(r.result) }; r.onerror = function () { rej(r.error) } } catch (e) { rej(e) } })) }
  function lib(op, arg) { return idb().then(function (d) { return new Promise(function (res, rej) { var tx = d.transaction("v", op === "list" ? "readonly" : "readwrite"), st = tx.objectStore("v"), q = op === "list" ? st.getAll() : op === "put" ? st.put(arg) : st.delete(arg); q.onsuccess = function () { res(q.result) }; q.onerror = function () { rej(q.error) } }) }) }
  async function libSave(rec) { try { await lib("put", rec); var all = (await lib("list")).sort(function (a, b) { return b.t - a.t }); for (var i = 4; i < all.length; i++) await lib("del", all[i].id) } catch (e) { } }

  /* ───────────── UI ───────────── */
  var UI = { cid: null, open: false, prompt: "", style: "cinematic", fmt: "9:16", len: 20, music: true, photos: false, busy: false, stage: "", pct: 0, err: "", res: null, items: [], cancel: null };
  function css() {
    if (D.getElementById("vsx-css")) return; var s = D.createElement("style"); s.id = "vsx-css";
    s.textContent = "#vsx{position:fixed;inset:0;z-index:100002;display:none;flex-direction:column;background:rgba(5,6,12,.98);color:#f4efe0;font-family:'Space Grotesk','Vazirmatn',-apple-system,system-ui,sans-serif}#vsx.on{display:flex}#vsx *{box-sizing:border-box}" +
      "#vsx .hd{display:flex;align-items:center;gap:10px;padding:calc(14px + env(safe-area-inset-top)) 16px 8px}#vsx .hd b{font:700 18px 'Space Grotesk',sans-serif;letter-spacing:-.02em;flex:1}#vsx .hd em{font:600 10px 'Space Mono',ui-monospace,monospace;color:#8c7a3c;letter-spacing:.14em;font-style:normal}" +
      "#vsx .x{width:38px;height:38px;border-radius:50%;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.06);color:#fff;font-size:18px;cursor:pointer}#vsx .bd{flex:1;overflow-y:auto;padding:6px 16px calc(34px + env(safe-area-inset-bottom));-webkit-overflow-scrolling:touch}" +
      "#vsx .cd{background:linear-gradient(170deg,#12142b,#0b0c1a);border:1px solid rgba(255,255,255,.09);border-radius:22px;padding:14px;margin-bottom:12px}#vsx .mn{font:700 10px 'Space Mono',ui-monospace,monospace;letter-spacing:.14em;color:#8f8ba6;text-transform:uppercase;margin-bottom:6px}" +
      "#vsx textarea{width:100%;min-height:92px;resize:vertical;background:#0a0d1f;border:1px solid #243366;border-radius:14px;color:#fff;padding:12px 14px;font:500 15.5px inherit;outline:0;-webkit-user-select:text;user-select:text}" +
      "#vsx .seg{display:flex;border:1px solid rgba(255,255,255,.12);border-radius:99px;overflow:hidden;margin:2px 0 10px}#vsx .seg button{flex:1;padding:9px 4px;background:none;border:0;color:#a9a58f;font:650 12.5px inherit;cursor:pointer;white-space:nowrap}#vsx .seg button.on{background:#f4f1ea;color:#12131f}" +
      "#vsx .sty{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:8px;margin-bottom:12px}#vsx .sty button{border:1px solid rgba(255,255,255,.1);border-radius:14px;padding:0;background:#0a0d1f;color:#fff;font:650 12.5px inherit;cursor:pointer;overflow:hidden;text-align:left}#vsx .sty button i{display:block;height:44px}#vsx .sty button span{display:block;padding:7px 9px}#vsx .sty button.on{border-color:#e8c468;box-shadow:0 0 0 1px #e8c468}" +
      "#vsx .tg{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:9px 0;font-size:13.5px;border-top:1px solid rgba(255,255,255,.07)}#vsx .tg small{display:block;color:#8d8670;font-size:11.5px;margin-top:2px}#vsx .sw{flex:none;width:44px;height:26px;border-radius:99px;background:#2a2512;border:0;position:relative;cursor:pointer}#vsx .sw::after{content:'';position:absolute;left:3px;top:3px;width:20px;height:20px;border-radius:50%;background:#8d8670;transition:all .2s}#vsx .sw.on{background:#e8c468}#vsx .sw.on::after{left:21px;background:#1a1405}" +
      "#vsx .bt{display:inline-flex;align-items:center;justify-content:center;gap:6px;border-radius:99px;padding:12px 20px;font:700 14px inherit;cursor:pointer;border:0;background:rgba(255,255,255,.09);color:#ebe8f7;margin:4px 6px 4px 0}#vsx .bt.g{background:linear-gradient(180deg,#f0d27a,#d9ab3c);color:#1a1405;border:0;width:100%;padding:14px}#vsx .bt.s{padding:9px 15px;font-size:12.5px}" +
      "#vsx .bar{height:7px;border-radius:7px;background:#1d1808;overflow:hidden;margin:10px 0 4px}#vsx .bar i{display:block;height:100%;background:linear-gradient(90deg,#e8c468,#b88a2a);border-radius:7px;transition:width .25s}#vsx .pv{display:block;margin:0 auto 6px;max-width:100%;max-height:52vh;border-radius:14px;background:#000;box-shadow:0 20px 50px -20px #000}" +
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
    el.addEventListener("click", onClick); el.addEventListener("input", function (e) { if (e.target.id === "vs-p") UI.prompt = e.target.value }); return el;
  }
  var SW = function (on, a) { return '<button type="button" class="sw' + (on ? " on" : "") + '" data-a="' + a + '" role="switch" aria-checked="' + on + '"></button>' };
  function view() {
    var el = ensure(); if (!UI.open) { el.classList.remove("on"); return }
    el.classList.add("on");
    var h = '<div class="hd"><b>Video Studio</b><em>BETA</em><button class="x" data-a="close" aria-label="Close">✕</button></div><div class="bd">';
    if (UI.res && !UI.busy) {
      h += '<div class="cd"><div class="mn">' + esc(UI.res.title || "Your video") + "</div>" + (UI.res.url ? '<video id="vs-v" controls playsinline webkit-playsinline loop preload="auto"></video><div class="row"><button class="bt s" data-a="save">Save</button><button class="bt s" data-a="share">Share</button><button class="bt s" data-a="redo">Make another</button></div>' : '<p class="nt">This browser can\'t record video directly. Use your device\'s screen recording while the preview plays, then run it again.</p>') + "</div>";
    }

    if (!UI.busy) {
      h += '<div class="cd"><div class="mn">Your idea</div><textarea id="vs-p" dir="auto" placeholder="Describe the video — any language…">' + esc(UI.prompt) + '</textarea><div>' + ["A calm intro for my AI study app", "یک ویدیوی کوتاه از آینده‌ی هوش مصنوعی", "A neon city at night, about creating things"].map(function (x) { return '<span class="ch" data-a="ex" data-x="' + esc(x) + '">' + esc(x) + "</span>" }).join("") + "</div></div>";
      h += '<div class="cd"><div class="mn">Style</div><div class="sty">' + Object.keys(STYLES).map(function (k) { var S = STYLES[k]; return '<button type="button" data-a="style" data-k="' + k + '" class="' + (UI.style === k ? "on" : "") + '"><i style="background:linear-gradient(120deg,' + S.pal[0] + ',' + S.pal[1] + ' 60%,' + S.pal[2] + ')"></i><span>' + S.n + "</span></button>" }).join("") + '</div><div class="mn">Format</div><div class="seg">' + ["9:16", "16:9", "1:1"].map(function (f) { return '<button data-a="fmt" data-k="' + f + '" class="' + (UI.fmt === f ? "on" : "") + '">' + f + "</button>" }).join("") + '</div><div class="mn">Length</div><div class="seg">' + [10, 20, 30].map(function (f) { return '<button data-a="len" data-k="' + f + '" class="' + (UI.len === f ? "on" : "") + '">' + f + " s</button>" }).join("") + '</div>' +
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
    var v = D.getElementById("vs-v"); if (v && UI.res && UI.res.url) mountVideo(v, UI.res);
  }
  function mountVideo(v, r) {
    var fresh = r.fresh; r.fresh = false; if (r.poster) v.poster = r.poster;
    v.onerror = function () { if (v.nextSibling && v.nextSibling.className === "nt") return; var m = D.createElement("p"); m.className = "nt"; var er = v.error; m.textContent = "This browser can't preview the video, but it was saved. Tap Save to get the file. [" + (r.path || "stored") + " · " + (r.mime || "?") + " · " + Math.round((r.blob ? r.blob.size : 0) / 1024) + " KB · err " + (er ? er.code : "?") + "]"; v.parentNode && v.parentNode.insertBefore(m, v.nextSibling) };
    v.addEventListener("loadedmetadata", function fx() { if (v.duration === Infinity) { v.removeEventListener("loadedmetadata", fx); v.currentTime = 1e101; v.addEventListener("timeupdate", function f2() { v.removeEventListener("timeupdate", f2); v.currentTime = 0 }) } });
    v.src = r.url; try { v.load() } catch (e) { }
    if (fresh) { var p; try { p = v.play() } catch (e) { } if (p && p.catch) p.catch(function () { try { v.muted = true; v.play().catch(function () { }) } catch (e) { } }) }
  }
  function setStage(s, p) { UI.stage = s; if (p != null) UI.pct = p; if (UI.cid) cardSet(UI.cid, 'run', { t: s.replace(/…$/, '') + '…', p: UI.pct }); view() }
  async function refreshLib() { try { UI.items = (await lib("list")).sort(function (a, b) { return b.t - a.t }) } catch (e) { UI.items = [] } }
  var SEED = 1;
  async function make(auto) {
    var prompt = UI.prompt.trim(); if (!prompt) { UI.err = "Describe the video first."; view(); return }
    UI.err = ""; UI.busy = true; UI.res = null; UI.pct = 2; var o = { style: UI.style, len: UI.len, photos: UI.photos, music: UI.music, seed: (Date.now() % 100000) | 0 };
    setStage("Writing the storyboard…", 4); view();
    var cv, script, eng = null, hook = {};
    try {
      script = await writeScript(prompt, o); if (!UI.busy) return;
      var sz = SIZES[UI.fmt]; setStage("Building the world…", 12);
      cv = D.getElementById("vs-cv"); if (!cv) { await new Promise(function (r) { setTimeout(r, 30) }); cv = D.getElementById("vs-cv") } cv.width = sz[0]; cv.height = sz[1];
      if (UI.photos) {
        var imgs = script.scenes.filter(function (s) { return s.bg === "image" && s.image }).slice(0, 6), k = 0;
        for (var s of imgs) { setStage("Making photo " + (++k) + " of " + imgs.length + "…", 14 + k * 8); try { s._bmp = await fetchPhoto(s.image, sz, o.seed + k) } catch (e) { s.bg = "scene" } if (!UI.busy) return }
        script.scenes.forEach(function (s) { if (s.bg === "image" && !s._bmp) s.bg = "scene" })
      }
      setStage("Recording…", 30); hook.prog = function (f, msg) { UI.pct = 30 + f * 68; var b = D.querySelector("#vsx .bar i"); if (b) b.style.width = Math.round(UI.pct) + "%"; var m = D.querySelector("#vsx .mn"); if (m) m.textContent = "Recording… " + Math.round(f * 100) + "%"; if (UI.cid) cardSet(UI.cid, "run", { t: "Recording…", p: UI.pct }) };
      UI.cancel = function () { if (hook.cancel) hook.cancel() };
      var r = await produce(script, o, cv, hook); UI.cancel = null; if (!UI.busy) return;
      if (!r) { UI.busy = false; view(); return }
      var rec = { id: "v" + Date.now().toString(36), t: Date.now(), title: script.title || str(prompt, 40), poster: r.poster, blob: r.blob, ext: r.ext, mime: r.mime };
      UI.res = { path: r.path, title: rec.title, poster: r.poster, url: r.blob ? URL.createObjectURL(r.blob) : "", blob: r.blob, ext: r.ext, mime: r.mime, fresh: true, id: rec.id, cid: UI.cid };
      if (UI.cid) cardSet(UI.cid, 'ok', { title: rec.title, poster: r.poster });
      if (r.interrupted) UI.err = "The screen was hidden while recording, so parts of the video may be frozen. Run it again and keep the screen open.";
      if (r.blob) await Promise.race([libSave(rec), sleep(4000)]);
      if (false) 0;
    } catch (e) { UI.err = "Couldn't finish the video: " + str(e && e.message || e, 120); if (UI.cid) cardSet(UI.cid, "bad", { t: "Something went wrong while recording. Your idea is kept." }) }
    UI.busy = false; UI.cancel = null; view(); await Promise.race([refreshLib(), sleep(3000)]); view();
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
    if (a === "make") { primeAudio(); make(); return }
    if (a === "cancel") { UI.busy = false; if (UI.cancel) UI.cancel(); view(); return }
    if (a === "save") { download(); return }
    if (a === "share") { share(); return }
    if (a === "redo") { UI.res = null; view(); return }
    if (a === "play") { var it = UI.items.filter(function (x) { return x.id === b.dataset.id })[0]; if (it) { UI.res = { title: it.title, poster: it.poster, url: URL.createObjectURL(it.blob), blob: it.blob, ext: it.ext, mime: it.mime, fresh: true, id: it.id }; view() } return }
  }
  async function open(prompt, auto) {
    primeAudio(); if (!auto && !prompt) UI.cid = null; ensure(); UI.open = true; if (prompt) UI.prompt = prompt; try { if (W.closeToolsMenu) W.closeToolsMenu() } catch (e) { } await refreshLib(); view(); if (auto && prompt && !UI.busy) setTimeout(function () { make(true) }, 80)
  }
  /* chat: a compact card in the assistant bubble; the studio opens and starts at once */
  var CARDS = {};
  function cardHtml(clean, cid) { return '<div class="vsx-card" data-vp="' + esc(clean) + '" data-cid="' + cid + '"><div class="vt" data-vo="1"><img alt="" style="display:none"><span class="pl"></span><div class="cp"><i></i><span>Preparing…</span><u></u></div></div><div class="er"><b></b><span></span><button type="button" data-vo="1">Try again</button></div><div class="ac"><button type="button" data-vo="1">Watch</button><button type="button" data-vs="1">Save</button></div></div>' }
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
    UI.cid = cid; open(clean, true);
  }
  D.addEventListener("click", function (e) {
    var t = e.target.closest && e.target.closest(".vsx-card [data-vo],.vsx-card [data-vs]"); if (!t) return; var c = t.closest(".vsx-card");
    if (t.hasAttribute("data-vs")) { var r = UI.res && UI.res.cid === c.getAttribute("data-cid") ? UI.res : null; if (r) { UI.res = r; download() } else open(c.getAttribute("data-vp"), false); return }
    if (c.classList.contains("bad")) { UI.cid = c.getAttribute("data-cid"); open(c.getAttribute("data-vp"), true); return }
    if (UI.res && UI.res.cid === c.getAttribute("data-cid") && c.classList.contains("ok")) { UI.open = true; ensure(); view(); return }
    open(c.getAttribute("data-vp"), false)
  });
  W.PHR_VIDEO = { open: open, fromChat: fromChat, engine: { muxMp4: muxMp4, produceWC: produceWC, Engine: Engine, produce: produce, sanitize: sanitize, fallbackScript: fallbackScript, writeScript: writeScript, STYLES: STYLES, pickMime: pickMime } };
})();