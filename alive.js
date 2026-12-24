/* Phraortes — Living Drawing (alive.js)
   Draw a character on paper (or with a finger), and it climbs out of the page: it walks, dances, waves, jumps and talks.
   Cut-out and animation run on the device. The drawing is sent to the AI only if the user taps "Talk".
   Public: window.openAlive(), window.PHR_ALIVE */
(function () {
  "use strict";
  var W = window, D = document;
  if (W.PHR_ALIVE) return;
  var ov, cv, cx, raf = 0, S = null;

  var CSS = "#phr-al{position:fixed;inset:0;z-index:99980;background:#0b0a14;color:#f6f2ea;font:15px/1.45 -apple-system,system-ui,'Vazirmatn',sans-serif;overflow:hidden;-webkit-user-select:none;user-select:none}" +
    "#phr-al canvas.st{position:absolute;inset:0;width:100%;height:100%;touch-action:none}" +
    "#phr-al button{font:600 14px -apple-system,system-ui,'Vazirmatn',sans-serif;border:0;border-radius:99px;padding:11px 17px;background:rgba(20,18,30,.55);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);color:#fff;cursor:pointer;-webkit-tap-highlight-color:transparent}" +
    "#phr-al button:active{transform:scale(.95)}#phr-al button.on,#phr-al button.go{background:#f6f2ea;color:#15121f}" +
    "#phr-al .x{position:absolute;z-index:5;top:calc(env(safe-area-inset-top) + 12px);right:14px;width:40px;height:40px;padding:0}" +
    "#phr-al .home{position:absolute;inset:0;overflow:auto;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:70px 24px 40px;text-align:center;background:radial-gradient(120% 70% at 50% 0,#33256b,#0b0a14 70%)}" +
    "#phr-al h2{margin:0;font:700 34px/1.15 'Playfair Display',Georgia,serif}#phr-al .home p{margin:0 0 12px;opacity:.7;max-width:320px}" +
    "#phr-al .home button{width:100%;max-width:320px;padding:16px}#phr-al .home small{opacity:.55;margin-top:6px}" +
    "#phr-al .bar{position:absolute;z-index:4;left:0;right:0;bottom:calc(env(safe-area-inset-bottom) + 14px);display:flex;flex-direction:column;gap:9px;padding:0 12px}" +
    "#phr-al .row{display:flex;gap:7px;justify-content:center;flex-wrap:wrap}" +
    "#phr-al .say{position:absolute;z-index:3;left:24px;right:24px;top:calc(env(safe-area-inset-top) + 66px);margin:auto;max-width:360px;background:#fff;color:#15121f;border-radius:20px;padding:13px 17px;text-align:center;font-weight:600;unicode-bidi:plaintext;box-shadow:0 10px 30px rgba(0,0,0,.25)}" +
    "#phr-al .pad{position:absolute;inset:0;background:#fff}#phr-al .pad canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none}" +
    "#phr-al .pad .tools{position:absolute;left:0;right:0;bottom:calc(env(safe-area-inset-bottom) + 14px);display:flex;gap:8px;justify-content:center;align-items:center;flex-wrap:wrap;padding:0 10px}" +
    "#phr-al .pad button{background:#15121f}#phr-al .pad button.go{background:#6d4aff;color:#fff}#phr-al .dot{width:34px;height:34px;padding:0;border:3px solid #fff;box-shadow:0 0 0 1px #0002}#phr-al .dot.on{box-shadow:0 0 0 3px #15121f}";

  function el(tag, cls, html) { var e = D.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e }
  function mk(w, h) { var c = D.createElement("canvas"); c.width = w; c.height = h; return c }
  function hap() { try { W.haptic && W.haptic("light") } catch (e) { } }
  function ss(a, b, x) { var t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }

  /* ───────── cut the character out of the paper ───────── */
  function cutout(src) {
    var w = src.width, h = src.height, N = w * h;
    var d = src.getContext("2d").getImageData(0, 0, w, h).data;
    var gray = new Float32Array(N), sat = new Float32Array(N), integ = new Float64Array((w + 1) * (h + 1));
    var i, x, y;
    for (i = 0; i < N; i++) {
      var r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b);
      gray[i] = .3 * r + .59 * g + .11 * b; sat[i] = mx ? (mx - mn) / mx : 0;
    }
    for (y = 0; y < h; y++) { var row = 0; for (x = 0; x < w; x++) { row += gray[y * w + x]; integ[(y + 1) * (w + 1) + x + 1] = integ[y * (w + 1) + x + 1] + row } }
    var samp = []; for (i = 0; i < N; i += 97) samp.push(sat[i]); samp.sort(); var medSat = samp[samp.length >> 1];
    var R = Math.max(12, Math.round(w / 22)), ink = new Uint8Array(N);
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
      var x0 = Math.max(0, x - R), x1 = Math.min(w, x + R + 1), y0 = Math.max(0, y - R), y1 = Math.min(h, y + R + 1);
      var mean = (integ[y1 * (w + 1) + x1] - integ[y0 * (w + 1) + x1] - integ[y1 * (w + 1) + x0] + integ[y0 * (w + 1) + x0]) / ((x1 - x0) * (y1 - y0));
      i = y * w + x;
      if (gray[i] < mean - 18 || sat[i] > medSat + .24 && gray[i] < 245) ink[i] = 1;
    }
    function grow(m, n, val) { // n passes of 4-neighbour dilation (val=1) or erosion (val=0)
      for (var k = 0; k < n; k++) {
        var o = m.slice();
        for (var p = 0; p < N; p++) if (m[p] !== val) { var px = p % w; if (px > 0 && m[p - 1] === val || px < w - 1 && m[p + 1] === val || p >= w && m[p - w] === val || p < N - w && m[p + w] === val) o[p] = val }
        m = o;
      }
      return m;
    }
    // find the sheet of paper first (Otsu split, biggest bright patch, holes filled) so a table around it is ignored
    var hist = new Float64Array(256), sum = 0; for (i = 0; i < N; i++) { hist[gray[i] | 0]++; sum += gray[i] | 0 }
    var wB = 0, sB = 0, best = 0, thr = 128; for (i = 0; i < 256; i++) { wB += hist[i]; sB += i * hist[i]; if (!wB || wB === N) continue; var dif = sB / wB - (sum - sB) / (N - wB), v = wB * (N - wB) * dif * dif; if (v > best) { best = v; thr = i } }
    var seen = new Uint8Array(N), sheet = null, st = [];
    for (i = 0; i < N; i++) {
      if (seen[i] || gray[i] <= thr) continue;
      var part = [], stk = [i]; seen[i] = 1;
      while (stk.length) { var a0 = stk.pop(), ax = a0 % w; part.push(a0); [ax > 0 ? a0 - 1 : -1, ax < w - 1 ? a0 + 1 : -1, a0 - w, a0 + w].forEach(function (n) { if (n >= 0 && n < N && !seen[n] && gray[n] > thr) { seen[n] = 1; stk.push(n) } }) }
      if (!sheet || part.length > sheet.length) sheet = part;
    }
    var paper = new Uint8Array(N).fill(1);
    if (sheet && sheet.length > N * .25) {
      var on = new Uint8Array(N), out0 = new Uint8Array(N); sheet.forEach(function (p) { on[p] = 1 });
      var po = function (p) { if (!on[p] && !out0[p]) { out0[p] = 1; st.push(p) } };
      for (x = 0; x < w; x++) { po(x); po(N - w + x) } for (y = 0; y < h; y++) { po(y * w); po(y * w + w - 1) }
      while (st.length) { var o1 = st.pop(), ox = o1 % w; if (ox > 0) po(o1 - 1); if (ox < w - 1) po(o1 + 1); if (o1 >= w) po(o1 - w); if (o1 < N - w) po(o1 + w) }
      for (i = 0; i < N; i++) paper[i] = out0[i] ? 0 : 1;
      paper = grow(paper, 6, 0);
    }
    for (i = 0; i < N; i++) if (!paper[i]) ink[i] = 0;
    var wall = grow(ink, 3, 1), bg = new Uint8Array(N);
    function push(p) { if (!bg[p] && !wall[p]) { bg[p] = 1; st.push(p) } }
    for (x = 0; x < w; x++) { push(x); push(N - w + x) }
    for (y = 0; y < h; y++) { push(y * w); push(y * w + w - 1) }
    for (i = 0; i < N; i++) if (!paper[i]) push(i);
    while (st.length) { var p = st.pop(), px = p % w; if (px > 0) push(p - 1); if (px < w - 1) push(p + 1); if (p >= w) push(p - w); if (p < N - w) push(p + w) }
    var fg = new Uint8Array(N); for (i = 0; i < N; i++) fg[i] = bg[i] ? 0 : 1;
    fg = grow(fg, 2, 0);
    var lab = new Int32Array(N), comps = [], id = 0;
    for (i = 0; i < N; i++) {
      if (!fg[i] || lab[i]) continue;
      var c = { id: ++id, n: 0, x0: w, y0: h, x1: 0, y1: 0, edge: false }; st = [i]; lab[i] = id;
      while (st.length) {
        var q = st.pop(), qx = q % w, qy = (q / w) | 0; c.n++;
        if (qx < c.x0) c.x0 = qx; if (qx > c.x1) c.x1 = qx; if (qy < c.y0) c.y0 = qy; if (qy > c.y1) c.y1 = qy;
        if (qx < 3 || qy < 3 || qx > w - 4 || qy > h - 4) c.edge = true;
        [qx > 0 ? q - 1 : -1, qx < w - 1 ? q + 1 : -1, q - w, q + w].forEach(function (n) { if (n >= 0 && n < N && fg[n] && !lab[n]) { lab[n] = id; st.push(n) } });
      }
      comps.push(c);
    }
    // things touching the photo border are usually the table or a shadow, not the drawing
    var inner = comps.filter(function (c) { return !c.edge && c.n > N * .002 });
    if (!inner.length) return null;
    inner.sort(function (a, b) { return b.n - a.n });
    var main = inner[0], mw = (main.x1 - main.x0) * .2 + 8, mh = (main.y1 - main.y0) * .2 + 8, keep = {};
    var box = { x0: main.x0, y0: main.y0, x1: main.x1, y1: main.y1 };
    inner.forEach(function (c) {
      if (c.n < main.n * .02 || c.x0 > main.x1 + mw || c.x1 < main.x0 - mw || c.y0 > main.y1 + mh || c.y1 < main.y0 - mh) return;
      keep[c.id] = 1; box.x0 = Math.min(box.x0, c.x0); box.y0 = Math.min(box.y0, c.y0); box.x1 = Math.max(box.x1, c.x1); box.y1 = Math.max(box.y1, c.y1);
    });
    var bw = box.x1 - box.x0 + 1, bh = box.y1 - box.y0 + 1;
    var out = mk(bw + 8, bh + 8), o = out.getContext("2d"), im = o.createImageData(bw + 8, bh + 8), sumx = 0, cnt = 0;
    for (y = 0; y < bh; y++) for (x = 0; x < bw; x++) {
      var s = (y + box.y0) * w + x + box.x0; if (!keep[lab[s]]) continue;
      var t = ((y + 4) * (bw + 8) + x + 4) * 4;
      if (ink[s] || gray[s] <= thr || sat[s] > medSat + .1) { im.data[t] = d[s * 4] * .92; im.data[t + 1] = d[s * 4 + 1] * .92; im.data[t + 2] = d[s * 4 + 2] * .92 }
      else { im.data[t] = Math.min(255, d[s * 4] * .35 + 170); im.data[t + 1] = Math.min(255, d[s * 4 + 1] * .35 + 170); im.data[t + 2] = Math.min(255, d[s * 4 + 2] * .35 + 168) }
      im.data[t + 3] = 255;
      if (y > bh * .35 && y < bh * .75) { sumx += x + 4; cnt++ }
    }
    o.putImageData(im, 0, 0);
    return { img: out, cx: cnt ? sumx / cnt / (bw + 8) : .5, box: { x: box.x0 - 4, y: box.y0 - 4, w: bw + 8, h: bh + 8 } };
  }

  /* ───────── puppet: thin limbs are cut off the body and swung on their own joints ───────── */
  function dist(mask, w, h) { // distance from every pixel to the nearest pixel where mask is 0 (chamfer)
    var d = new Float32Array(w * h), x, y, i;
    for (i = 0; i < w * h; i++) d[i] = mask[i] ? 1e6 : 0;
    function low(i, j, c) { if (d[j] + c < d[i]) d[i] = d[j] + c }
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) { i = y * w + x; if (x) low(i, i - 1, 1); if (y) { low(i, i - w, 1); if (x) low(i, i - w - 1, 1.414); if (x < w - 1) low(i, i - w + 1, 1.414) } }
    for (y = h - 1; y >= 0; y--) for (x = w - 1; x >= 0; x--) { i = y * w + x; if (x < w - 1) low(i, i + 1, 1); if (y < h - 1) { low(i, i + w, 1); if (x < w - 1) low(i, i + w + 1, 1.414); if (x) low(i, i + w - 1, 1.414) } }
    return d;
  }
  function near(set, w, h, r) { var inv = new Uint8Array(w * h), i; for (i = 0; i < w * h; i++) inv[i] = set[i] ? 0 : 1; var d = dist(inv, w, h), o = new Uint8Array(w * h); for (i = 0; i < w * h; i++) o[i] = d[i] <= r ? 1 : 0; return o }
  function makeParts(img) {
    var w = img.width, h = img.height, n = w * h, src = img.getContext("2d").getImageData(0, 0, w, h).data, mask = new Uint8Array(n), i, x, y, total = 0;
    for (i = 0; i < n; i++) if (src[i * 4 + 3] > 10) { mask[i] = 1; total++ }
    var d = dist(mask, w, h), ridge = [];
    for (y = 1; y < h - 1; y++) for (x = 1; x < w - 1; x++) { i = y * w + x; if (mask[i] && d[i] >= d[i - 1] && d[i] >= d[i + 1] && d[i] >= d[i - w] && d[i] >= d[i + w]) ridge.push(d[i]) }
    ridge.sort(function (a, b) { return a - b });
    var half = ridge.length ? ridge[ridge.length >> 1] : 4, r = Math.max(half * 1.7, Math.min(w, h) * .03);
    var deep = new Uint8Array(n); for (i = 0; i < n; i++) deep[i] = d[i] > r ? 1 : 0;
    var core = near(deep, w, h, r + 1.5), cx0 = w, cy0 = h, cx1 = 0, cy1 = 0, cn = 0;
    for (i = 0; i < n; i++) { if (!mask[i]) core[i] = 0; if (core[i]) { x = i % w; y = (i / w) | 0; cn++; cx0 = Math.min(cx0, x); cx1 = Math.max(cx1, x); cy0 = Math.min(cy0, y); cy1 = Math.max(cy1, y) } }
    var lab = new Int32Array(n), size = [0], top = 0;
    for (i = 0; i < n; i++) {
      if (!core[i] || lab[i]) continue;
      var id = size.length, q0 = [i], m = 0; lab[i] = id;
      while (q0.length) { var a0 = q0.pop(), ax = a0 % w; m++; [ax ? a0 - 1 : -1, ax < w - 1 ? a0 + 1 : -1, a0 - w, a0 + w].forEach(function (k) { if (k >= 0 && k < n && core[k] && !lab[k]) { lab[k] = id; q0.push(k) } }) }
      size.push(m); top = Math.max(top, m);
    }
    var sumX = 0; cx0 = w; cy0 = h; cx1 = 0; cy1 = 0; cn = 0;
    for (i = 0; i < n; i++) { if (!core[i]) continue; if (size[lab[i]] < top * .35) { core[i] = 0; continue } x = i % w; y = (i / w) | 0; cn++; sumX += x; cx0 = Math.min(cx0, x); cx1 = Math.max(cx1, x); cy0 = Math.min(cy0, y); cy1 = Math.max(cy1, y) }
    var whole = { core: img, limbs: [] };
    if (cn < total * .25) return whole; // nothing solid to hang limbs on: keep the drawing in one piece
    var seen = new Uint8Array(n), limbs = [], body = new Uint8Array(mask), midX = sumX / cn, chh = cy1 - cy0;
    for (var s0 = 0; s0 < n; s0++) {
      if (!mask[s0] || core[s0] || seen[s0]) continue;
      var stack = [s0], px = [], jx = 0, jy = 0, jn = 0, sx = 0, sy = 0; seen[s0] = 1;
      while (stack.length) {
        var q = stack.pop(); x = q % w; y = (q / w) | 0; px.push(q); sx += x; sy += y; var touch = false;
        for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) {
          var X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; var k = Y * w + X;
          if (core[k]) touch = true; else if (mask[k] && !seen[k]) { seen[k] = 1; stack.push(k) }
        }
        if (touch) { jx += x; jy += y; jn++ }
      }
      if (!jn || px.length < Math.max(total * .008, half * half * 8)) continue;
      jx /= jn; jy /= jn; sx /= px.length; sy /= px.length;
      var far = 0; px.forEach(function (q) { far = Math.max(far, Math.hypot(q % w - jx, ((q / w) | 0) - jy)) });
      if (far < half * 6) continue;
      var type = jy > cy0 + chh * .82 && sy > jy ? "leg" : sy < cy0 && jy < cy0 + chh * .25 ? "feeler" : Math.abs(sx - midX) > (cx1 - cx0) * .2 ? "arm" : null;
      if (type) limbs.push({ px: px, x: jx, y: jy, side: sx < midX ? -1 : 1, type: type });
    }
    if (!limbs.length) return whole;
    function sprite(set) { var c = mk(w, h), g = c.getContext("2d"), im = g.createImageData(w, h); for (var i = 0; i < n; i++) if (set[i]) { im.data[i * 4] = src[i * 4]; im.data[i * 4 + 1] = src[i * 4 + 1]; im.data[i * 4 + 2] = src[i * 4 + 2]; im.data[i * 4 + 3] = src[i * 4 + 3] } g.putImageData(im, 0, 0); return c }
    limbs.forEach(function (l) {
      var own = new Uint8Array(n); l.px.forEach(function (q) { own[q] = 1; body[q] = 0 });
      var reach = near(own, w, h, half + 2), R = half * 2.5; // a little overlap at the joint hides the seam
      for (var i = 0; i < n; i++) if (core[i] && reach[i] && Math.hypot(i % w - l.x, ((i / w) | 0) - l.y) < R) own[i] = 1;
      l.img = sprite(own); delete l.px;
    });
    return { core: sprite(body), limbs: limbs };
  }
  function pose(act, t) {
    var p = { leg: 0, ph: 0, armL: 0, armR: 0, head: Math.sin(t * 1.6) * .04, lift: 0, sq: Math.sin(t * 2.4) * .012, lean: 0 };
    if (act === "walk") { p.ph = t * 7; p.leg = .42; p.armL = Math.sin(t * 7) * .35; p.armR = -Math.sin(t * 7) * .35; p.lift = Math.abs(Math.sin(t * 7)) * .035; p.lean = Math.sin(t * 7) * .03 }
    else if (act === "dance") { p.ph = t * 8; p.leg = .3; p.armL = .55 + Math.sin(t * 8) * .55; p.armR = .55 - Math.sin(t * 8) * .55; p.lean = Math.sin(t * 4) * .16; p.head = Math.sin(t * 8) * .12; p.sq = Math.sin(t * 8) * .06; p.lift = Math.abs(Math.sin(t * 4)) * .05 }
    else if (act === "wave") { p.armR = 1.05 + Math.sin(t * 9) * .4; p.head = .1 + Math.sin(t * 3) * .04 }
    return p;
  }
  function puppet(g, t) {
    var img = S.cut.img, p = pose(S.act, t), rig = S.parts;
    rig.limbs.forEach(function (l) {
      var a = 0, up = 0;
      if (l.type === "arm") a = -l.side * (l.side < 0 ? p.armL : p.armR);
      else if (l.type === "leg") { a = l.side * Math.sin(p.ph) * p.leg * .8; up = Math.max(0, l.side * Math.sin(p.ph)) * img.height * .03 * (p.leg ? 1 : 0) }
      else a = Math.sin(t * 3 + l.side) * .08 + p.head * .6;
      g.save(); g.translate(l.x, l.y - up); g.rotate(a); g.drawImage(l.img, -l.x, -l.y); g.restore();
    });
    g.drawImage(rig.core, 0, 0);
    return p;
  }

  /* ───────── the stage ───────── */
  var THEMES = {
    night: { sky: ["#171140", "#3b2a78"], ground: "#1c1838", hill: "#271f55", dot: "#fff" },
    day: { sky: ["#7fd0ff", "#e8f8ff"], ground: "#6bbf59", hill: "#93d77f", dot: "#ffffff" },
    paper: { sky: ["#fbf6ea", "#f3ead6"], ground: "#eadfc4", hill: "#eee5cd", dot: "#c9b98f" }
  };
  var STARS = []; for (var k = 0; k < 46; k++) STARS.push([(k * 73 % 101) / 101, (k * 37 % 97) / 97, k % 3 + 1]);
  function stage(g, w, h, t) {
    var T = THEMES[S.theme], gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, T.sky[0]); gr.addColorStop(1, T.sky[1]);
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = T.dot;
    if (S.theme === "night") {
      STARS.forEach(function (s, i) { g.globalAlpha = .35 + .5 * Math.abs(Math.sin(t + i)); g.beginPath(); g.arc(s[0] * w, s[1] * h * .62, s[2] * w / 700, 0, 7); g.fill() });
      g.globalAlpha = 1; g.fillStyle = "#fdf3c8"; g.beginPath(); g.arc(w * .2, h * .17, w * .07, 0, 7); g.fill();
    } else if (S.theme === "day") {
      for (var i = 0; i < 3; i++) { var x = ((i * .42 + t * .012) % 1.3 - .15) * w, y = h * (.1 + i * .08); g.globalAlpha = .9;[[0, 0, 1], [.06, -.012, 1.25], [.12, 0, .9]].forEach(function (c) { g.beginPath(); g.arc(x + c[0] * w, y + c[1] * h, c[2] * w * .045, 0, 7); g.fill() }) }
      g.globalAlpha = 1;
    }
    var gy = h * .73;
    g.fillStyle = T.hill; g.beginPath(); g.ellipse(w * .15, gy + h * .05, w * .65, h * .13, 0, 0, 7); g.ellipse(w * .95, gy + h * .07, w * .55, h * .12, 0, 0, 7); g.fill();
    g.fillStyle = T.ground; g.fillRect(0, gy + h * .02, w, h);
  }
  function confetti(w, h) { var c = ["#ff5f7a", "#ffd23f", "#3ddc97", "#6db8ff", "#b58cff"]; for (var i = 0; i < 60; i++) S.fx.push({ x: w / 2, y: h * .45, vx: (Math.random() - .5) * w * .9, vy: -Math.random() * h * .5, c: c[i % 5], l: 1.6 }) }

  function frame(now) {
    if (!S || !S.cut) return;
    raf = requestAnimationFrame(frame);
    var w = cv.width, h = cv.height, t = now / 1000, dt = Math.min(.05, t - (S.last || t)); S.last = t;
    var img = S.cut.img, fit = Math.min(w * .7 / img.width, h * .4 / img.height), floor = h * .77;
    var intro = Math.min(1, (t - S.born) / 2.4);
    stage(cx, w, h, t);
    if (S.act === "walk") { S.x += S.dir * dt * .22; if (S.x > .8) S.dir = -1; if (S.x < .2) S.dir = 1 } else S.x += (.5 - S.x) * dt * 2;
    var jt = t - S.jump, jy = jt >= 0 && jt < .8 ? Math.sin(jt / .8 * Math.PI) * h * .17 : 0;
    var p = pose(S.act, t), X = S.x * w, Y = floor - jy - p.lift * h * .4, sc = fit, flip = S.act === "walk" ? S.dir : 1;

    if (intro < 1 && S.photo) { // first the real page, then the character steps out of it
      var ph = S.photo, ps = Math.min(w / ph.width, h / ph.height), ox = (w - ph.width * ps) / 2, oy = (h - ph.height * ps) / 2;
      cx.globalAlpha = 1 - ss(.45, .9, intro); cx.fillStyle = "#0b0a14"; cx.fillRect(0, 0, w, h); cx.drawImage(ph, ox, oy, ph.width * ps, ph.height * ps); cx.globalAlpha = 1;
      var b = S.cut.box, fx = ox + (b.x + b.w / 2) * ps, fy = oy + (b.y + b.h) * ps, m = ss(.4, 1, intro);
      X = fx + (X - fx) * m; Y = fy + (Y - fy) * m - Math.sin(m * Math.PI) * h * .1; sc = ps + (fit - ps) * m;
      cx.shadowColor = "#ffd76a"; cx.shadowBlur = 50 * ss(.08, .4, intro) * (1 - m);
    } else {
      cx.fillStyle = "rgba(0,0,0,.2)"; cx.beginPath(); cx.ellipse(X, floor + 6, img.width * fit * .36 * (1 - jy / h * 2), h * .012, 0, 0, 7); cx.fill();
    }
    cx.save(); cx.translate(X, Y); cx.rotate(p.lean); cx.scale(sc * flip * (1 - p.sq), sc * (1 + p.sq)); cx.translate(-S.cut.cx * img.width, -img.height);
    if (cx.shadowBlur > 0) cx.drawImage(img, 0, 0); // one clean glow behind, not one per mesh triangle
    cx.shadowBlur = 0; puppet(cx, t); cx.restore(); cx.shadowBlur = 0; // restore() brings the intro glow back
    S.hit = { x: X, y: Y - img.height * sc / 2, rx: img.width * sc / 2, ry: img.height * sc / 2 };

    S.fx = S.fx.filter(function (f) { f.l -= dt; f.vy += h * .9 * dt; f.x += f.vx * dt; f.y += f.vy * dt; cx.fillStyle = f.c; cx.fillRect(f.x, f.y, w * .012, w * .02); return f.l > 0 });
    cx.fillStyle = S.theme === "night" ? "rgba(255,255,255,.55)" : "rgba(20,15,40,.45)"; cx.font = "600 " + Math.round(w * .032) + "px Georgia,serif"; cx.textAlign = "center";
    cx.fillText((S.name ? S.name + "  ·  " : "") + "made alive by Phraortes", w / 2, h * .05);
  }

  /* ───────── talking ───────── */
  function speak(text) {
    try {
      var u = new SpeechSynthesisUtterance(text), fa = /[\u0600-\u06FF]/.test(text);
      var v = speechSynthesis.getVoices().filter(function (v) { return v.lang.toLowerCase().indexOf(fa ? "fa" : "en") === 0 })[0];
      if (fa && !v) return; // no Persian voice on this device: the bubble is enough
      if (v) u.voice = v; u.lang = fa ? "fa-IR" : "en-US"; u.pitch = 1.5; u.rate = 1.05; speechSynthesis.cancel(); speechSynthesis.speak(u);
    } catch (e) { }
  }
  function bubble(text) {
    var b = ov.querySelector(".say"); if (!b) { b = el("div", "say"); ov.appendChild(b) }
    b.textContent = text; clearTimeout(S.bt); S.bt = setTimeout(function () { b.remove() }, 9000);
  }
  async function ask(prompt) {
    var flat = mk(S.cut.img.width, S.cut.img.height), g = flat.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, flat.width, flat.height); g.drawImage(S.cut.img, 0, 0);
    var messages = [{ role: "user", content: [{ type: "text", text: prompt }, { type: "image_url", image_url: { url: flat.toDataURL("image/jpeg", .85) } }] }];
    var models = ["google/gemma-4-31b-it:free", "google/gemma-4-26b-a4b-it:free", "nvidia/nemotron-3.5-super-vl:free", "openrouter/free"];
    for (var i = 0; i < models.length; i++) {
      try {
        var ctl = new AbortController(), to = setTimeout(function () { ctl.abort() }, 25000);
        var head = { "Content-Type": "application/json" }; try { Object.assign(head, licenseAuthHeader()) } catch (e) { }
        var r = await fetch(OR_GATEWAY_URL, { method: "POST", headers: head, signal: ctl.signal, body: JSON.stringify({ model: models[i], messages: messages }) });
        var d = await r.json(); clearTimeout(to);
        var out = d && d.choices && d.choices[0] && d.choices[0].message && d.choices[0].message.content;
        if (out) return String(out).replace(/<think>[\s\S]*?<\/think>/g, "").replace(/[*#`"]/g, "").trim().slice(0, 220);
      } catch (e) { }
    }
    return "";
  }
  async function talk(btn) {
    if (S.busy) return; S.busy = true; btn.textContent = "Thinking…"; var me = S;
    try { speechSynthesis.speak(new SpeechSynthesisUtterance(" ")) } catch (e) { } // unlock speech inside the tap (iOS)
    var lang = S.lang === "fa" ? "Persian (Farsi)" : "English";
    var text = await ask("This is a hand drawing that has just come alive. You ARE this character. In " + lang + ", say hello in first person in at most two short, playful sentences: invent your name and mention one real detail you can see in the drawing. Child-friendly. Reply with the words only.");
    if (S !== me || !ov) return;
    S.busy = false; btn.textContent = "Talk";
    if (!text) return bubble("I can't find my voice right now. Try again.");
    bubble(text); speak(text); S.act = "wave"; mark(); setTimeout(function () { if (S === me && S.act === "wave") { S.act = "idle"; mark() } }, 4000);
  }

  /* ───────── video for sharing ───────── */
  function record(btn) {
    if (S.rec) return;
    if (!W.MediaRecorder || !cv.captureStream) return bubble("Video recording is not supported here. Use screen recording.");
    var type = ["video/mp4", "video/webm"].filter(function (m) { return MediaRecorder.isTypeSupported(m) })[0];
    if (!type) return bubble("Video recording is not supported here. Use screen recording.");
    var rec = new MediaRecorder(cv.captureStream(30), { mimeType: type, videoBitsPerSecond: 6e6 }), parts = [], me = S;
    S.rec = rec; S.born = performance.now() / 1000; var left = 9; btn.textContent = "● " + left;
    var tick = setInterval(function () { left--; btn.textContent = "● " + left; if (left === 5) { S.act = "walk"; mark() } if (left === 3) { S.act = "dance"; mark(); confetti(cv.width, cv.height) } if (left <= 0) { clearInterval(tick); if (rec.state !== "inactive") rec.stop() } }, 1000);
    S.act = "idle"; mark(); S.tick = tick;
    rec.ondataavailable = function (e) { if (e.data.size) parts.push(e.data) };
    rec.onstop = function () {
      if (S !== me || !ov) return; S.rec = null; btn.textContent = "Record video";
      var file = new File(parts, "phraortes-alive." + (type === "video/mp4" ? "mp4" : "webm"), { type: type });
      var save = el("button", "go", "Save video"); save.type = "button";
      save.onclick = function () {
        if (navigator.canShare && navigator.canShare({ files: [file] })) return void navigator.share({ files: [file] }).catch(function () { });
        var a = el("a"); a.href = URL.createObjectURL(file); a.download = file.name; a.click();
      };
      var row = ov.querySelector("[data-extra]"); row.textContent = ""; row.appendChild(save);
    };
    rec.start();
  }

  /* ───────── screens ───────── */
  function mark() { ov.querySelectorAll("[data-act]").forEach(function (b) { b.classList.toggle("on", b.dataset.act === S.act) }) }
  function clear() { cancelAnimationFrame(raf); if (S) { clearInterval(S.tick); clearTimeout(S.bt); if (S.rec && S.rec.state !== "inactive") { var r = S.rec; S.rec = null; r.onstop = null; r.stop() } } try { speechSynthesis.cancel() } catch (e) { } if (ov) ov.innerHTML = '<button type="button" class="x" aria-label="Close">✕</button>'; if (ov) ov.querySelector(".x").onclick = close }
  function close() { clear(); if (ov) ov.remove(); ov = null; S = null }

  function home(msg) {
    clear(); S = null;
    var h = el("div", "home", "<h2>Bring your<br>drawing to life</h2><p></p>");
    h.querySelector("p").textContent = msg || "Draw a little person or monster with a dark pen on plain white paper. Arms out, legs apart, the whole page in the photo.";
    var file = el("input"); file.type = "file"; file.accept = "image/*"; file.hidden = true;
    file.onchange = function () { var f = file.files[0]; if (!f) return; var u = URL.createObjectURL(f), im = new Image(); im.onload = function () { URL.revokeObjectURL(u); fromImage(im) }; im.onerror = function () { home("That picture could not be opened.") }; im.src = u };
    [["Photograph my drawing", "go", function () { file.setAttribute("capture", "environment"); file.click() }], ["Choose from photos", "", function () { file.removeAttribute("capture"); file.click() }], ["Draw with my finger", "", pad]].forEach(function (b) {
      var x = el("button", b[1], b[0]); x.type = "button"; x.onclick = function () { hap(); b[2]() }; h.appendChild(x);
    });
    h.appendChild(el("small", "", "Your drawing stays on this phone unless you tap Talk.")); h.appendChild(file);
    ov.insertBefore(h, ov.firstChild);
  }
  function fromImage(im) {
    var s = Math.min(1, 560 / Math.max(im.width, im.height)), c = mk(Math.round(im.width * s), Math.round(im.height * s)), g = c.getContext("2d");
    g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
    clear(); ov.appendChild(el("div", "say", "Waking it up…"));
    setTimeout(function () {
      if (!ov) return; var cut = null; try { cut = cutout(c) } catch (e) { console.warn("[alive]", e) }
      if (!cut) return home("I couldn't find the drawing. Use a darker pen, plain white paper and good light, and leave a margin around it.");
      show(c, cut);
    }, 60);
  }
  function show(photo, cut) {
    clear();
    cv = el("canvas", "st"); var dpr = Math.min(2, W.devicePixelRatio || 1); ov.insertBefore(cv, ov.firstChild);
    cv.width = Math.round(cv.clientWidth * dpr); cv.height = Math.round(cv.clientHeight * dpr); cx = cv.getContext("2d");
    S = { photo: photo, cut: cut, parts: makeParts(cut.img), act: "idle", x: .5, dir: 1, jump: -9, born: performance.now() / 1000, theme: "night", fx: [], lang: "fa", name: "" };
    var bar = el("div", "bar", '<div class="row" data-extra></div><div class="row" data-a></div><div class="row" data-b></div>');
    var add = function (row, label, fn) { var b = el("button", "", label); b.type = "button"; b.onclick = function () { hap(); fn(b) }; bar.querySelector(row).appendChild(b); return b };
    [["walk", "Walk"], ["dance", "Dance"], ["wave", "Wave"], ["jump", "Jump"]].forEach(function (a) {
      var b = add("[data-a]", a[1], function () {
        if (a[0] === "jump") { S.jump = performance.now() / 1000; return }
        S.act = S.act === a[0] ? "idle" : a[0]; if (S.act === "dance") confetti(cv.width, cv.height); mark();
      }); if (a[0] !== "jump") b.dataset.act = a[0];
    });
    add("[data-b]", "Talk", talk);
    add("[data-b]", "فا", function (b) { S.lang = S.lang === "fa" ? "en" : "fa"; b.textContent = S.lang === "fa" ? "فا" : "EN" });
    add("[data-b]", "Scene", function () { S.theme = S.theme === "night" ? "day" : S.theme === "day" ? "paper" : "night" });
    add("[data-b]", "Record video", record);
    add("[data-b]", "New", function () { home() });
    cv.addEventListener("pointerdown", function (e) {
      var r = cv.getBoundingClientRect(), x = (e.clientX - r.left) * cv.width / r.width, y = (e.clientY - r.top) * cv.height / r.height, q = S.hit;
      if (q && Math.abs(x - q.x) < q.rx && Math.abs(y - q.y) < q.ry) { S.jump = performance.now() / 1000; confetti(cv.width, cv.height); hap() }
    });
    ov.appendChild(bar);
    raf = requestAnimationFrame(frame);
  }
  function pad() {
    clear();
    var box = el("div", "pad"), c = el("canvas"), tools = el("div", "tools"); box.appendChild(c); box.appendChild(tools); ov.insertBefore(box, ov.firstChild);
    var w = c.clientWidth, h = c.clientHeight; c.width = w; c.height = h;
    var g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); g.lineCap = g.lineJoin = "round"; g.lineWidth = 7;
    var color = "#15121f", last = null, drawn = 0;
    c.onpointerdown = function (e) { last = [e.offsetX, e.offsetY]; c.setPointerCapture(e.pointerId) };
    c.onpointermove = function (e) { if (!last) return; g.strokeStyle = color; g.beginPath(); g.moveTo(last[0], last[1]); g.lineTo(e.offsetX, e.offsetY); g.stroke(); last = [e.offsetX, e.offsetY]; drawn++ };
    c.onpointerup = c.onpointercancel = function () { last = null };
    ["#15121f", "#e0364f", "#2563eb", "#12945a", "#e07b00"].forEach(function (col, i) {
      var b = el("button", "dot" + (i ? "" : " on")); b.type = "button"; b.style.background = col; b.setAttribute("aria-label", "Pen colour " + (i + 1));
      b.onclick = function () { color = col; tools.querySelectorAll(".dot").forEach(function (d) { d.classList.toggle("on", d === b) }) }; tools.appendChild(b);
    });
    var cl = el("button", "", "Clear"); cl.type = "button"; cl.onclick = function () { g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); drawn = 0 }; tools.appendChild(cl);
    var go = el("button", "go", "Bring it to life ✨"); go.type = "button"; go.onclick = function () { if (drawn > 5) fromImage(c) }; tools.appendChild(go);
  }
  function open() {
    close();
    if (!D.getElementById("phr-al-css")) { var s = el("style"); s.id = "phr-al-css"; s.textContent = CSS; D.head.appendChild(s) }
    try { W.closeAllDropMenus && W.closeAllDropMenus() } catch (e) { }
    ov = el("div"); ov.id = "phr-al"; ov.setAttribute("role", "dialog"); D.body.appendChild(ov); home();
  }
  W.openAlive = open;
  W.PHR_ALIVE = { open: open, close: close, cutout: cutout };
})();
