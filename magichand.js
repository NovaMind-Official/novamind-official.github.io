/* Phraortes — Magic Hand (magichand.js)
   Front camera + on-device hand tracking: pinch to grab and throw a 3D object, two pinches to resize it,
   open your hand to take it apart, make a fist to put it back. No video leaves the phone.
   Tracking model: MediaPipe Hand Landmarker, downloaded the first time it is opened.
   Public: window.openMagicHand(), window.PHR_HAND3D */
(function () {
  "use strict";
  var W = window, D = document;
  if (W.PHR_HAND3D) return;
  var LIB = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14";
  var MODEL = "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";
  var ov, cv, g, video, stream, raf = 0, tracker = null, run = 0, S = null;

  var CSS = "#phr-mh{position:fixed;inset:0;z-index:99980;background:#05060d;color:#fff;font:15px/1.4 -apple-system,system-ui,'Vazirmatn',sans-serif;overflow:hidden;-webkit-user-select:none;user-select:none}" +
    "#phr-mh canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none}#phr-mh video{position:absolute;width:2px;height:2px;opacity:0;pointer-events:none}" +
    "#phr-mh button{font:600 14px -apple-system,system-ui,sans-serif;border:0;border-radius:99px;padding:11px 16px;background:rgba(10,12,24,.6);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);color:#fff;cursor:pointer}#phr-mh button.on,#phr-mh button.go{background:#fff;color:#0b0c18}" +
    "#phr-mh .x{position:absolute;z-index:3;top:calc(env(safe-area-inset-top) + 12px);right:14px;width:40px;height:40px;padding:0}" +
    "#phr-mh .msg{position:absolute;z-index:2;top:calc(env(safe-area-inset-top) + 62px);left:16px;right:16px;margin:auto;width:fit-content;max-width:88%;text-align:center;padding:9px 15px;border-radius:16px;background:rgba(10,12,24,.62);font-size:13.5px}" +
    "#phr-mh .bar{position:absolute;z-index:2;left:0;right:0;bottom:calc(env(safe-area-inset-bottom) + 16px);display:flex;gap:8px;justify-content:center;flex-wrap:wrap;padding:0 12px}";

  /* ───────── tiny solid 3D: no libraries ───────── */
  function part(dir, faces) { return { dir: dir, faces: faces } }
  function lathe(prof, n, col) { // prof: [[radius, y], ...]
    var f = [];
    for (var k = 0; k < prof.length - 1; k++) for (var i = 0; i < n; i++) {
      var a = i / n * 6.2832, b = (i + 1) / n * 6.2832, p = prof[k], q = prof[k + 1];
      var P = function (r, y, t) { return [Math.cos(t) * r, y, Math.sin(t) * r] };
      f.push({ v: [P(p[0], p[1], a), P(p[0], p[1], b), P(q[0], q[1], b), P(q[0], q[1], a)], c: typeof col === "function" ? col(i, k) : col });
    }
    return f;
  }
  function fin(a) {
    var c = Math.cos(a), s = Math.sin(a), P = function (r, y) { return [c * r, y, s * r] };
    return [{ v: [P(.32, -.45), P(.74, -.95), P(.74, -.72), P(.32, -.05)], c: [232, 76, 96], two: 1 }];
  }
  function ball(r, n, col, off) {
    var prof = []; for (var i = 0; i <= n; i++) { var t = -1.5708 + Math.PI * i / n; prof.push([Math.cos(t) * r, Math.sin(t) * r]) }
    var f = lathe(prof, n * 2, col); if (off) f.forEach(function (q) { q.v = q.v.map(function (v) { return [v[0] + off[0], v[1] + off[1], v[2] + off[2]] }) });
    return f;
  }
  var MODELS = [
    { name: "Rocket", parts: function () { return [
      part([0, 1, 0], lathe([[.32, .42], [.27, .68], [.15, .9], [0, 1.08]], 16, [232, 76, 96])),
      part([0, .25, 0], lathe([[.32, -.1], [.34, .16], [.32, .42]], 16, [236, 238, 245])),
      part([0, -.4, 0], lathe([[.26, -.6], [.32, -.1]], 16, [190, 196, 214])),
      part([0, -.95, 0], lathe([[.23, -.82], [.13, -.6]], 14, [80, 84, 104])),
      part([0, .2, 1], ball(.13, 5, [96, 184, 255], [0, .16, .3])),
      part([1, -.3, 0], fin(0)), part([-.5, -.3, .87], fin(2.094)), part([-.5, -.3, -.87], fin(4.189))] } },
    { name: "Planet", parts: function () { return [
      part([0, 0, 0], ball(.55, 10, function (i, k) { return (i * 7 + k * 13) % 11 < 4 ? [70, 190, 120] : [54, 128, 230] })),
      part([0, 1, 0], lathe([[.8, .02], [1.02, .02]], 30, [224, 190, 120]).map(function (q) { q.two = 1; return q })),
      part([0, -.8, 0], lathe([[1.08, -.02], [1.18, -.02]], 30, [180, 150, 100]).map(function (q) { q.two = 1; return q })),
      part([1, .5, 0], ball(.13, 5, [200, 200, 210], [.95, .35, 0]))] } },
    { name: "Atom", parts: function () {
      var ring = function (tilt, col) { return lathe([[.9, 0], [.95, 0]], 36, col).map(function (q) { q.two = 1; q.v = q.v.map(function (v) { var c = Math.cos(tilt), s = Math.sin(tilt); return [v[0] * c - v[1] * s, v[0] * s + v[1] * c, v[2]] }); return q }) };
      var out = [part([0, 0, 0], ball(.2, 6, [255, 120, 90], [.1, 0, 0])), part([0, .6, 0], ball(.19, 6, [96, 160, 255], [-.1, .08, .05])), part([0, -.6, 0], ball(.19, 6, [96, 160, 255], [0, -.12, -.08]))];
      [0, 1.05, -1.05].forEach(function (t, i) { var c = Math.cos(t), s = Math.sin(t); out.push(part([c, s, 0], ring(t, [150, 130, 255]))); out.push(part([c, s, .4], ball(.08, 4, [255, 222, 100], [.92 * c, .92 * s, 0]))) });
      return out } }
  ];

  function drawModel() {
    var o = S.obj, W2 = cv.width, size = Math.min(cv.width, cv.height) * .27 * o.s;
    var cy = Math.cos(o.yaw), sy = Math.sin(o.yaw), cp = Math.cos(o.pitch), sp = Math.sin(o.pitch), list = [];
    S.parts.forEach(function (pt) {
      var ex = o.ex * .75;
      pt.faces.forEach(function (f) {
        var pts = f.v.map(function (v) {
          var x = v[0] + pt.dir[0] * ex, y = v[1] + pt.dir[1] * ex, z = v[2] + pt.dir[2] * ex;
          var X = x * cy + z * sy, Z = -x * sy + z * cy, Y = y * cp - Z * sp; Z = y * sp + Z * cp;
          return [X, Y, Z];
        });
        var a = pts[0], b = pts[1], c = pts[2], d = pts[3];
        var ux = c[0] - a[0], uy = c[1] - a[1], uz = c[2] - a[2], vx = d[0] - b[0], vy = d[1] - b[1], vz = d[2] - b[2];
        var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz) || 1;
        var light = .42 + .58 * Math.abs((nx * -.4 + ny * .6 + nz * .7) / l);
        list.push({ z: (a[2] + b[2] + c[2] + d[2]) / 4, c: f.c, k: light, p: pts.map(function (q) { var per = 4 / (4 - q[2]); return [o.x * W2 + q[0] * size * per, o.y * cv.height - q[1] * size * per] }) });
      });
    });
    list.sort(function (a, b) { return a.z - b.z });
    list.forEach(function (f) {
      var col = "rgb(" + (f.c[0] * f.k | 0) + "," + (f.c[1] * f.k | 0) + "," + (f.c[2] * f.k | 0) + ")";
      g.beginPath(); f.p.forEach(function (p, i) { i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]) }); g.closePath();
      g.fillStyle = g.strokeStyle = col; g.lineWidth = 1; g.fill(); g.stroke();
    });
    S.radius = size;
  }

  /* ───────── gestures ───────── */
  function dist(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]) }
  function read(pts, prev) { // pts: 21 landmarks in canvas pixels
    var palm = dist(pts[0], pts[9]) || 1, ratio = dist(pts[4], pts[8]) / palm;
    var spread = (dist(pts[8], pts[0]) + dist(pts[12], pts[0]) + dist(pts[16], pts[0]) + dist(pts[20], pts[0])) / 4 / palm;
    var fist = spread < 1.25, pinch = !fist && (prev && prev.pinch ? ratio < .55 : ratio < .35);
    return { pinch: pinch, fist: fist, open: !pinch && spread > 1.7, at: [(pts[4][0] + pts[8][0]) / 2, (pts[4][1] + pts[8][1]) / 2], palm: pts[9], pts: pts };
  }
  function gestures(hands, dt) {
    var o = S.obj, w = cv.width, h = cv.height;
    var hs = hands.map(function (p, i) { return read(p, S.hands[i]) }), pin = hs.filter(function (x) { return x.pinch });
    S.hands = hs;
    if (pin.length >= 2) {
      var d = dist(pin[0].at, pin[1].at), ang = Math.atan2(pin[1].at[1] - pin[0].at[1], pin[1].at[0] - pin[0].at[0]);
      if (S.two) { o.s = Math.max(.35, Math.min(2.6, o.s * d / S.two.d)); var da = ang - S.two.a; if (Math.abs(da) < 1) o.yaw += da * 2.2 }
      S.two = { d: d, a: ang }; S.grab = null; return "Stretch to resize, turn to rotate";
    }
    S.two = null;
    if (pin.length === 1) {
      var at = pin[0].at, near = dist(at, [o.x * w, o.y * h]) < S.radius * 1.5;
      if (!S.grab && near) { S.grab = { at: at }; hap() }
      if (S.grab) {
        var dx = (at[0] - S.grab.at[0]) / w, dy = (at[1] - S.grab.at[1]) / h; o.x += (at[0] / w - o.x) * .45; o.y += (at[1] / h - o.y) * .45;
        o.yaw += dx * 6; o.pitch += dy * 4; o.vx = o.vx * .5 + dx / Math.max(dt, .016) * .5; o.vy = o.vy * .5 + dy / Math.max(dt, .016) * .5; S.grab.at = at; return "Got it. Let go to throw";
      }
      return "Pinch on the object to grab it";
    }
    S.grab = null;
    if (!hs.length) return "Show your hand to the camera";
    if (hs.some(function (x) { return x.fist })) { S.exT = 0; return "Fist: back together" }
    if (hs.some(function (x) { return x.open })) { S.exT = 1; return "Open hand: taking it apart" }
    return "Pinch to grab · open hand to take apart";
  }
  function hap() { try { W.haptic && W.haptic("light") } catch (e) { } }

  /* ───────── frame ───────── */
  function frame(now) {
    if (!S) return; raf = requestAnimationFrame(frame);
    var w = cv.width, h = cv.height, t = now / 1000, dt = Math.min(.05, t - (S.last || t)); S.last = t;
    var vw = video.videoWidth, vh = video.videoHeight, k = vw ? Math.max(w / vw, h / vh) : 1, ox = (w - vw * k) / 2, oy = (h - vh * k) / 2;
    var bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, "#14123a"); bg.addColorStop(1, "#05060d"); g.fillStyle = bg; g.fillRect(0, 0, w, h);
    if (vw) { g.save(); g.translate(w, 0); g.scale(-1, 1); g.drawImage(video, ox, oy, vw * k, vh * k); g.restore(); g.fillStyle = "rgba(5,6,20,.38)"; g.fillRect(0, 0, w, h) }
    if (tracker && vw && video.currentTime !== S.vt) {
      S.vt = video.currentTime;
      try {
        var res = tracker.detectForVideo(video, now), hands = (res.landmarks || []).map(function (lm) { return lm.map(function (p) { return [w - (ox + p.x * vw * k), oy + p.y * vh * k] }) });
        say(gestures(hands, t - (S.dt || t - .033))); S.dt = t;
      } catch (e) { console.warn("[magichand]", e) }
    }
    var o = S.obj;
    if (!S.grab) {
      o.x += o.vx * dt; o.y += o.vy * dt; o.vx *= .975; o.vy *= .975; o.yaw += dt * .5 + o.vx * dt * 5;
      if (o.x < .12 || o.x > .88) { o.vx *= -.85; o.x = Math.max(.12, Math.min(.88, o.x)) }
      if (o.y < .18 || o.y > .8) { o.vy *= -.85; o.y = Math.max(.18, Math.min(.8, o.y)) }
    }
    o.ex += (S.exT - o.ex) * Math.min(1, dt * 6);
    drawModel();
    S.hands.forEach(function (hd) {
      var col = hd.pinch ? "#ffd76a" : "#7df9ff";
      g.strokeStyle = col; g.lineWidth = w * .006; g.lineCap = "round"; g.shadowColor = col; g.shadowBlur = w * .03;
      [[0, 1, 2, 3, 4], [0, 5, 6, 7, 8], [5, 9, 10, 11, 12], [9, 13, 14, 15, 16], [13, 17, 18, 19, 20], [0, 17]].forEach(function (chain) { g.beginPath(); chain.forEach(function (i, n) { n ? g.lineTo(hd.pts[i][0], hd.pts[i][1]) : g.moveTo(hd.pts[i][0], hd.pts[i][1]) }); g.stroke() });
      if (hd.pinch) { g.fillStyle = col; g.beginPath(); g.arc(hd.at[0], hd.at[1], w * .022, 0, 7); g.fill() }
      g.shadowBlur = 0;
    });
    g.fillStyle = "rgba(255,255,255,.6)"; g.font = "600 " + Math.round(w * .032) + "px Georgia,serif"; g.textAlign = "center"; g.fillText("Magic Hand · Phraortes", w / 2, h * .865);
  }
  function say(t) { var m = ov && ov.querySelector(".msg"); if (m && m.textContent !== t) m.textContent = t }

  async function loadTracker() {
    var lib = await import(LIB + "/vision_bundle.mjs"), files = await lib.FilesetResolver.forVisionTasks(LIB + "/wasm");
    var opt = function (d) { return { baseOptions: { modelAssetPath: MODEL, delegate: d }, runningMode: "VIDEO", numHands: 2 } };
    try { return await lib.HandLandmarker.createFromOptions(files, opt("GPU")) } catch (e) { return lib.HandLandmarker.createFromOptions(files, opt("CPU")) }
  }

  function record(btn) {
    if (S.rec) return;
    var type = W.MediaRecorder && cv.captureStream && ["video/mp4", "video/webm"].filter(function (m) { return MediaRecorder.isTypeSupported(m) })[0];
    if (!type) return say("Video recording is not supported here. Use screen recording.");
    var rec = new MediaRecorder(cv.captureStream(30), { mimeType: type, videoBitsPerSecond: 6e6 }), parts = [], me = S, left = 12; S.rec = rec; btn.textContent = "● " + left;
    S.tick = setInterval(function () { btn.textContent = "● " + --left; if (left <= 0) { clearInterval(me.tick); if (rec.state !== "inactive") rec.stop() } }, 1000);
    rec.ondataavailable = function (e) { if (e.data.size) parts.push(e.data) };
    rec.onstop = function () {
      if (S !== me || !ov) return; S.rec = null; btn.textContent = "Record video";
      var file = new File(parts, "phraortes-magic-hand." + (type === "video/mp4" ? "mp4" : "webm"), { type: type });
      var old = ov.querySelector("[data-save]"); if (old) old.remove();
      var save = D.createElement("button"); save.type = "button"; save.className = "go"; save.dataset.save = 1; save.textContent = "Save video";
      save.onclick = function () {
        if (navigator.canShare && navigator.canShare({ files: [file] })) return void navigator.share({ files: [file] }).catch(function () { });
        var a = D.createElement("a"); a.href = URL.createObjectURL(file); a.download = file.name; a.click();
      };
      ov.querySelector(".bar").appendChild(save);
    };
    rec.start();
  }

  function close() {
    run++; cancelAnimationFrame(raf); if (S) { clearInterval(S.tick); if (S.rec && S.rec.state !== "inactive") { S.rec.onstop = null; S.rec.stop() } }
    if (stream) stream.getTracks().forEach(function (t) { t.stop() }); stream = null; S = null; if (ov) ov.remove(); ov = null;
  }
  async function open() {
    close(); var me = ++run;
    if (!D.getElementById("phr-mh-css")) { var st = D.createElement("style"); st.id = "phr-mh-css"; st.textContent = CSS; D.head.appendChild(st) }
    try { W.closeAllDropMenus && W.closeAllDropMenus() } catch (e) { }
    ov = D.createElement("div"); ov.id = "phr-mh"; ov.setAttribute("role", "dialog");
    ov.innerHTML = '<canvas></canvas><video playsinline muted autoplay></video><button type="button" class="x" aria-label="Close">✕</button><div class="msg">Starting the camera…</div><div class="bar"></div>';
    D.body.appendChild(ov); ov.querySelector(".x").onclick = close;
    cv = ov.querySelector("canvas"); video = ov.querySelector("video"); g = cv.getContext("2d");
    var dpr = Math.min(1.6, W.devicePixelRatio || 1); cv.width = Math.round(cv.clientWidth * dpr); cv.height = Math.round(cv.clientHeight * dpr);
    var idx = 0;
    S = { obj: { x: .5, y: .46, s: 1, yaw: .6, pitch: -.25, vx: 0, vy: 0, ex: 0 }, exT: 0, parts: MODELS[0].parts(), hands: [], radius: 100 };
    var bar = ov.querySelector(".bar"), add = function (label, fn) { var b = D.createElement("button"); b.type = "button"; b.textContent = label; b.onclick = function () { hap(); fn(b) }; bar.appendChild(b); return b };
    add(MODELS[0].name + " ›", function (b) { idx = (idx + 1) % MODELS.length; S.parts = MODELS[idx].parts(); S.exT = 0; var o = S.obj; o.ex = o.vx = o.vy = 0; o.s = 1; o.x = .5; o.y = .46; b.textContent = MODELS[idx].name + " ›" });
    add("Take apart", function () { S.exT = S.exT ? 0 : 1 });
    add("Reset", function () { var o = S.obj; o.x = .5; o.y = .46; o.s = 1; o.vx = o.vy = 0; S.exT = 0 });
    add("Record video", record);
    var last = null; // finger control, also the fallback when tracking cannot load
    cv.onpointerdown = function (e) { last = [e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId) };
    cv.onpointermove = function (e) { if (!last || !S) return; S.obj.yaw += (e.clientX - last[0]) * .012; S.obj.pitch += (e.clientY - last[1]) * .012; last = [e.clientX, e.clientY] };
    cv.onpointerup = cv.onpointercancel = function () { last = null };
    raf = requestAnimationFrame(frame);
    try {
      var s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } }, audio: false });
      if (me !== run) return void s.getTracks().forEach(function (t) { t.stop() });
      stream = s; video.srcObject = s; await video.play().catch(function () { });
    } catch (e) { return say("Camera is not available. Allow camera access, or move the object with your finger.") }
    say("Loading hand tracking (first time only takes longer)…");
    try { if (!tracker) tracker = await loadTracker(); if (me === run) say("Show your hand to the camera") }
    catch (e) { console.warn("[magichand]", e); if (me === run) say("Hand tracking could not load. Check your connection; finger control still works.") }
  }
  W.openMagicHand = open;
  W.PHR_HAND3D = { open: open, close: close, state: function () { return S && { x: S.obj.x, y: S.obj.y, s: S.obj.s, ex: S.obj.ex, grab: !!S.grab } } };
})();
