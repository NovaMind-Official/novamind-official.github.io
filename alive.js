/* Phraortes — Living Drawing (alive.js)
   Draw a character on paper (or with a finger), and it climbs out of the page: it walks, dances, waves, jumps and talks.
   Cut-out and animation run on the device. The drawing and the chat are sent to the AI only if the user taps "Talk".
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
    "#phr-al .home input{width:100%;max-width:320px;box-sizing:border-box;margin-top:10px;font:16px -apple-system,system-ui,'Vazirmatn',sans-serif;border:1px solid #ffffff33;border-radius:99px;padding:14px 18px;background:#ffffff14;color:#fff;outline:0;text-align:center;-webkit-user-select:text;user-select:text;flex:none}" +
    "#phr-al .dock{display:flex;gap:6px;padding:6px;border-radius:99px;background:rgba(14,12,24,.62);-webkit-backdrop-filter:blur(18px);backdrop-filter:blur(18px);align-self:center;width:100%;max-width:400px;box-sizing:border-box}#phr-al .dock button{flex:1;min-width:0;padding:12px 4px;background:transparent;white-space:nowrap;font-size:13.5px}#phr-al .dock button.on{background:#f6f2ea}" +
    "#phr-al .sheet{display:none;grid-template-columns:repeat(3,1fr);gap:7px;padding:9px;border-radius:24px;background:rgba(14,12,24,.68);-webkit-backdrop-filter:blur(18px);backdrop-filter:blur(18px);align-self:center;width:100%;max-width:400px;box-sizing:border-box}#phr-al .sheet.open{display:grid;animation:phrUp .22s ease-out}#phr-al .sheet button{padding:13px 4px;border-radius:15px;background:rgba(255,255,255,.1);font-size:13px;white-space:nowrap;overflow:hidden}#phr-al .sheet button.on{background:#f6f2ea}@keyframes phrUp{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}" +
    "#phr-al [data-extra]:empty{display:none}" +
    "#phr-al .tools{flex-wrap:nowrap!important;justify-content:flex-start!important;overflow-x:auto;scrollbar-width:none;padding:0 2px;-webkit-mask-image:linear-gradient(90deg,#000 86%,transparent);mask-image:linear-gradient(90deg,#000 86%,transparent)}#phr-al .tools::-webkit-scrollbar{display:none}#phr-al .tools button{flex:none;white-space:nowrap}" +
    "#phr-al .pick{position:absolute;inset:0;z-index:6;background:rgba(8,6,16,.94);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:20px}#phr-al .pick canvas{max-width:100%;max-height:60vh;border-radius:18px;touch-action:none}#phr-al .pick p{margin:0;font-weight:700;font-size:18px}" +
    "#phr-al .say{white-space:pre-line}" +
    "#phr-al .row{display:flex;gap:7px;justify-content:center;flex-wrap:wrap}#phr-al .chat:empty{display:none}#phr-al .chat{flex-wrap:nowrap}" +
    "#phr-al .chat input{flex:1;min-width:0;max-width:340px;font:16px -apple-system,system-ui,'Vazirmatn',sans-serif;border:0;border-radius:99px;padding:11px 16px;background:#fff;color:#15121f;outline:0;-webkit-user-select:text;user-select:text}" +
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
      var x0 = w, y0 = h, x1 = 0, y1 = 0, tip = 0;
      for (i = 0; i < n; i++) if (own[i]) { var X = i % w, Y = (i / w) | 0, far = Math.hypot(X - l.x, Y - l.y); x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); if (far > tip) { tip = far; l.ux = (X - l.x) / far; l.uy = (Y - l.y) / far } }
      l.len = tip || 1; l.box = [Math.max(0, x0 - 1), Math.max(0, y0 - 1), Math.min(w, x1 + 2), Math.min(h, y1 + 2)];
      l.img = sprite(own); delete l.px;
    });
    return { core: sprite(body), limbs: limbs };
  }
  /* Movement is built like animation: poses with weight, feet that stay on the floor, springs that give follow-through. */
  var JOINTS = ["hx", "hy", "lean", "head", "turn", "nod", "sq", "aL", "eL", "aR", "eR", "flx", "fly", "frx", "fry", "bend", "wL", "wR", "yaw"];
  var SPRING = { hx: [120, 17], hy: [170, 18], lean: [90, 13], head: [70, 11], turn: [55, 11], nod: [200, 19], sq: [190, 17], aL: [85, 12.5], aR: [85, 12.5], eL: [62, 9], eR: [62, 9], flx: [800, 52], fly: [800, 52], frx: [800, 52], fry: [800, 52], bend: [60, 10], wL: [48, 6.5], wR: [48, 6.5], yaw: [60, 14] };
  // slow, never-repeating wander, so nothing moves on a metronome
  function wander(t, k) { return Math.sin(t * .73 + k) * .5 + Math.sin(t * 1.31 + k * 2.7) * .3 + Math.sin(t * .37 + k * 5.1) * .2 }
  // every dance move is a function of the beat, so the body flows instead of jumping between poses
  var MOVES = [
    function (p, b, s, c) { // hip sway with rolling shoulders
      p.hx = s(.5) * .06; p.bend = -s(.5) * .05; p.lean = s(.5) * .05; p.head = s(.5, .12) * .14; p.aL = .55 + s(.5) * .35; p.aR = .55 - s(.5) * .35; p.eL = .7 + s(1, .1) * .35; p.eR = .7 - s(1, .1) * .35; p.wL = s(1, .25) * .5; p.wR = -s(1, .25) * .5; p.turn = s(.25) * .6 },
    function (p, b, s, c) { // arms in the air, the wave passes from one hand to the other
      p.hx = s(.5) * .045; p.bend = s(.5, .2) * .045; p.aL = 1.3 + s(.5) * .22; p.aR = 1.3 - s(.5) * .22; p.eL = .45 + s(1) * .4; p.eR = .45 + s(1, .5) * .4; p.wL = s(1, .2) * .7; p.wR = s(1, .7) * .7; p.head = s(.5) * .1; p.lean = -s(.5) * .06 },
    function (p, b, s, c) { // Persian style: soft wrists circling, a small shimmy, head gliding
      p.aL = 1.05 + s(.25) * .5; p.aR = 1.05 - s(.25) * .5; p.eL = .75 + s(.5) * .3; p.eR = .75 - s(.5) * .3; p.wL = s(2) * .9; p.wR = s(2, .5) * .9; p.hx = s(2) * .014 + s(.25) * .035; p.bend = s(2, .5) * .022 - s(.25) * .03; p.head = s(.5) * .16; p.turn = s(.25, .1) * .7; p.sq = s(4) * .008 },
    function (p, b, s, c) { // step touch: one foot lifts, both arms swing across
      var q = ((b % 4) + 4) % 4, u = q % 1, lift = Math.sin(u * Math.PI);
      if (q < 1) { p.fly = -.075 * lift; p.flx = -.05 * lift } else if (q >= 2 && q < 3) { p.fry = -.075 * lift; p.frx = .05 * lift }
      p.hx = s(.25) * .05; p.lean = -s(.25) * .09; p.aL = .5 + s(.5) * .7; p.aR = .5 - s(.5) * .7; p.eL = .5 + Math.abs(s(.5)) * .5; p.eR = p.eL; p.wL = s(.5, .2) * .5; p.wR = -p.wL; p.head = s(.5, .1) * .12; p.turn = s(.25) * .7 }
  ];
  function dance(p, t) {
    var clk = beatClock(t), b = clk[0] + clk[1], f = clk[1], loud = .65 + Math.min(1, clk[2] * 1.4) * .55;
    function s(rate, shift) { return Math.sin((b * rate + (shift || 0)) * 2 * Math.PI) }
    var n = MOVES.length, i = ((Math.floor(b / 8) % n) + n) % n, mix = ss(7, 8, ((b % 8) + 8) % 8), A = {}, B = {};
    JOINTS.forEach(function (k) { A[k] = 0; B[k] = 0 }); MOVES[i](A, b, s); MOVES[(i + 1) % n](B, b, s);
    var down = f > .82 ? ss(.82, 1, f) : 1 - ss(0, .82, f); // the weight drops quickly and recovers slowly
    var late = (1 + Math.cos((f - .14) * 2 * Math.PI)) / 2, bar = 1 + .14 * Math.sin(b * Math.PI / 4);
    JOINTS.forEach(function (k) { p[k] = A[k] + (B[k] - A[k]) * mix });
    p.aL *= bar; p.aR *= 2 - bar; p.hy += .012 + down * .03 * loud; p.sq -= down * .012 * loud; p.nod = late * .5 * loud; p.head += wander(t * 1.1, 51) * .07; p.hx += wander(t * .9, 53) * .008;
  }
  var GESTURES = [ // open hand, both hands, hand to chest, pointing out, shrug, telling a story
    { aR: 1.05, eR: -.25, aL: .05, hx: .045, lean: -.05, turn: .6, head: .14 }, { aL: .95, eL: .35, aR: .95, eR: .35, hy: .03, head: -.1, sq: .02 },
    { aR: .15, eR: 2.05, aL: .15, turn: -.35, head: .17, lean: -.04, hx: -.02 }, { aR: 1.4, eR: .6, aL: -.15, hx: -.05, lean: .08, turn: -.7, head: -.08 },
    { aL: .65, eL: 1.35, aR: .65, eR: 1.35, sq: -.045, head: .2, hy: .012 }, { aL: 1.2, eL: .55, aR: -.1, eR: .7, hx: -.04, lean: .06, turn: .8, head: -.15 }
  ];
  function pose(act, t) {
    var p = {}; JOINTS.forEach(function (k) { p[k] = 0 });
    var ph0 = (t * .27 + wander(t * .3, 2) * .06) % 1, br = ph0 < .4 ? ss(0, .4, ph0) : 1 - ss(.4, .96, ph0);
    if (!(t < S.wAt)) { S.wAt = t + 4 + Math.random() * 5; S.w = S.w > 0 ? -1 : 1 }
    p.hx = S.w * .02 + wander(t, 1) * .007; p.lean = -S.w * .016 + wander(t * .8, 3) * .012; p.bend = -S.w * .016 + wander(t * .6, 9) * .008;
    p.hy = .007 - br * .007; p.sq = br * .015 - .006; p.head = S.w * .045 + wander(t * .7, 4) * .06; p.nod = (1 - br) * .14 + wander(t, 6) * .06; p.turn = wander(t * .45, 7) * .45;
    p.aL = br * .08 + S.w * .03 + wander(t, 11) * .04; p.aR = br * .075 - S.w * .03 + wander(t, 13) * .04; p.eL = br * .08 + wander(t, 15) * .09; p.eR = br * .07 + wander(t, 17) * .09; p.wL = wander(t * 1.3, 19) * .12; p.wR = wander(t * 1.3, 23) * .12;
    if (act === "walk") {
      var ph = S.phase % 1, step = S.stride || .05, go = Math.min(1, Math.abs(S.speed) / .11), T = 2 * Math.PI;
      function foot(q) { if (q < .5) return { x: step * (1 - q * 4), y: -.006 * ss(.38, .5, q) }; var u = (q - .5) * 2; return { x: -step * Math.cos(u * Math.PI), y: -.075 * Math.pow(Math.sin(u * Math.PI), .8) } }
      var L = foot(ph), Rf = foot((ph + .5) % 1), c = Math.cos(ph * 2 * T), sw = Math.sin(ph * T), late = Math.sin((ph - .09) * T), later = Math.sin((ph - .18) * T);
      p.flx = L.x * go; p.fly = L.y * go; p.frx = Rf.x * go; p.fry = Rf.y * go;
      p.hy = (.02 + c * .017) * go; p.hx = sw * .008; p.lean = (.045 + sw * .022) * go; p.bend = (.02 - sw * .018) * go; p.head = -late * .055 * go; p.nod = Math.max(0, Math.cos((ph - .08) * 2 * T)) * .45 * go; p.turn = .95 * go; p.yaw = go;
      p.aL = late * .5 * go; p.aR = -late * .5 * go; p.eL = .22 + Math.max(0, later) * .55 * go; p.eR = .22 + Math.max(0, -later) * .55 * go; p.wL = later * .3 * go; p.wR = -later * .3 * go; p.sq = -c * .014 * go;
    } else if (act === "dance") dance(p, t);
    else if (act === "wave") { // look at you, dip, lift from the shoulder, sway the forearm, hand trailing
      var u2 = (t - S.waveAt) % 3.6, up = ss(.2, .75, u2) * (1 - ss(2.75, 3.4, u2)), dip = ss(0, .22, u2) * (1 - ss(.22, .55, u2)), env = ss(.6, 1, u2) * (1 - ss(2.45, 2.85, u2)), st = Math.sin((u2 - .6) * 8.2) * env, tr = Math.sin((u2 - .73) * 8.2) * env;
      p.aR = p.aR * (1 - up) + up * (1.34 + st * .1) - dip * .22; p.eR = p.eR * (1 - up) + up * (.55 + st * .45); p.wR = p.wR * (1 - up) + up * tr * .65;
      p.hy += dip * .028; p.lean -= up * .05 - st * .014; p.bend -= up * .028; p.hx -= up * .022; p.head += up * .13 + tr * .035; p.turn = p.turn * (1 - up) + up * .25; p.aL -= up * .07; p.eL += up * .18; p.nod += dip * .5;
    }
    return p;
  }
  function mood(p, t) { // listening, thinking and talking are laid over whatever the body is doing
    var calm = S.act === "idle";
    if (S.mood === "listen") { p.head = .17; p.turn = .35; p.hy += .022; p.hx = .02; p.lean = .045; if (calm) { p.aR = .25; p.eR = 1.25; p.nod = Math.max(0, Math.sin(t * 2.6)) * .5 } }
    else if (S.mood === "think") { p.head = -.17; p.turn = -.7; p.hx = .035; p.lean = -.04; if (calm) { p.aR = .45; p.eR = 1.75 + Math.sin(t * 6) * .06; p.aL = .08 } }
    else if (S.mood === "speak") {
      if (!(t < S.gnext)) { S.gnext = t + 1.15 + Math.random() * 1.3; var g = (Math.random() * GESTURES.length) | 0; S.gest = g === S.gest ? (g + 1) % GESTURES.length : g; S.rest = !S.rest && Math.random() < .3; S.gsize = .6 + Math.random() * .45; S.gat = t }
      var syl = Math.abs(Math.sin(t * 8.3) * Math.sin(t * 3.1 + 1)), e = Math.min(1.3, .7 + S.beat);
      S.talk = (S.talk || 0) + (syl - (S.talk || 0)) * .12; // the body hears the voice smoothed, only the face follows every syllable
      if (calm) {
        var G = GESTURES[S.gest || 0], k = S.rest ? .18 : S.gsize || .8, since = t - (S.gat || t), prep = since < .22 ? Math.sin(since / .22 * Math.PI) : 0, stroke = Math.exp(-Math.pow((since - .42) / .14, 2));
        for (var n in G) p[n] = p[n] * (1 - k) + G[n] * k;
        p.aR -= prep * .12; p.aL -= prep * .08; p.hy += prep * .008; p.eR += stroke * .22 * k; p.eL += stroke * .14 * k; p.nod += stroke * .25;
        p.wR += wander(t * 2.1, 31) * .3; p.wL += wander(t * 1.8, 37) * .25; p.bend += wander(t * 1.4, 5) * .014; p.hy += br() * .003; p.aR += wander(t * 1.7, 41) * .07; p.aL += wander(t * 1.5, 43) * .06; p.eR += S.talk * .1
      }
      p.nod += S.talk * e * .75; p.head += wander(t * 1.9, 47) * .06; p.hy += S.talk * .006; p.sq += S.talk * .007;
    } else if (calm) { // small things living creatures do when nobody asks them to
      if (!(t < S.next)) { S.next = t + 2.6 + Math.random() * 3.2; S.fidget = { at: t, kind: (Math.random() * 5) | 0, d: Math.random() < .5 ? -1 : 1 } }
      var f = S.fidget, q = f ? (t - f.at) / 1.7 : 1;
      if (q >= 0 && q < 1) { var k = ss(0, .25, q) * (1 - ss(.7, 1, q));
        if (f.kind === 0) { p.turn += f.d * .9 * k; p.head += f.d * .1 * k } else if (f.kind === 1) { p.hx += f.d * .045 * k; p.lean -= f.d * .07 * k }
        else if (f.kind === 2) { p.aL += 1 * k; p.eL += .3 * k; p.head += .14 * k; p.turn -= .7 * k } // admires what it holds
        else if (f.kind === 3) { p.hy += (q < .35 ? .05 : -.008) * k; p.aR += .35 * k; p.eR += .5 * k } else { p.head -= f.d * .16 * k; p.sq += .03 * k } }
    }
    return p;
    function br() { return Math.sin(t * 2.1) }
  }
  function follow(target, dt) {
    var c = S.cur, v = S.vel;
    function lag(x) { return Math.max(-.5, Math.min(.5, x)) }
    target.eL -= lag(v.aL * .07); target.eR -= lag(v.aR * .07); target.wL -= lag(v.eL * .08 + v.aL * .045); target.wR -= lag(v.eR * .08 + v.aR * .045);
    target.head -= lag(v.lean * .22 + v.hx * .5); target.bend -= lag(v.hx * .09);
    for (var n = 0; n < 4; n++) JOINTS.forEach(function (k) { var h = dt / 4, s = SPRING[k]; v[k] += ((target[k] - c[k]) * s[0] - v[k] * s[1]) * h; c[k] += v[k] * h });
    return c;
  }
  function jumping(jt) { // gather, fly, land
    if (!(jt >= 0 && jt < 1.15)) return null;
    if (jt < .24) return { air: 0, hy: .1, aL: -.45, aR: -.45, eL: .5, eR: .5, sq: -.05 };
    if (jt < .82) { var a = Math.sin((jt - .24) / .58 * Math.PI); return { air: a * .24, hy: -.01, aL: 1.35, aR: 1.35, eL: .3, eR: .3, sq: .04, fly: -.07 * a, fry: -.07 * a } }
    return { air: 0, hy: .11 * (1 - ss(.9, 1.15, jt)), aL: .35, aR: .35, eL: .6, eR: .6, sq: -.06 * (1 - ss(.9, 1.15, jt)) };
  }
  function tri(g, img, s, d) {
    var mx = (d[0][0] + d[1][0] + d[2][0]) / 3, my = (d[0][1] + d[1][1] + d[2][1]) / 3;
    g.save(); g.beginPath();
    for (var i = 0; i < 3; i++) { var dx = d[i][0] - mx, dy = d[i][1] - my, l = Math.hypot(dx, dy) || 1, X = d[i][0] + dx / l * .7, Y = d[i][1] + dy / l * .7; i ? g.lineTo(X, Y) : g.moveTo(X, Y) }
    g.closePath(); g.clip();
    var u0 = s[0][0], v0 = s[0][1], u1 = s[1][0] - u0, v1 = s[1][1] - v0, u2 = s[2][0] - u0, v2 = s[2][1] - v0, den = u1 * v2 - u2 * v1;
    var x1 = d[1][0] - d[0][0], y1 = d[1][1] - d[0][1], x2 = d[2][0] - d[0][0], y2 = d[2][1] - d[0][1];
    var a = (x1 * v2 - x2 * v1) / den, b = (y1 * v2 - y2 * v1) / den, c = (x2 * u1 - x1 * u2) / den, e = (y2 * u1 - y1 * u2) / den;
    g.transform(a, b, c, e, d[0][0] - a * u0 - c * v0, d[0][1] - b * u0 - e * v0);
    var bx = Math.max(0, Math.min(s[0][0], s[1][0], s[2][0]) - 2), by = Math.max(0, Math.min(s[0][1], s[1][1], s[2][1]) - 2);
    var bw = Math.min(img.width - bx, Math.abs(u1) + Math.abs(u2) + 4), bh = Math.min(img.height - by, Math.abs(v1) + Math.abs(v2) + 4);
    g.drawImage(img, bx, by, bw, bh, bx, by, bw, bh);
    g.restore();
  }
  function warp(g, img, box, cols, rows, move) { // draw a picture through a bendable grid
    var sx = [], dx = [], i, j, cw = (box[2] - box[0]) / cols, ch = (box[3] - box[1]) / rows;
    for (j = 0; j <= rows; j++) for (i = 0; i <= cols; i++) { var x = box[0] + i * cw, y = box[1] + j * ch; sx.push([x, y]); dx.push(move(x, y)) }
    for (j = 0; j < rows; j++) for (i = 0; i < cols; i++) {
      var a = j * (cols + 1) + i, b = a + 1, c = a + cols + 1, e = c + 1;
      tri(g, img, [sx[a], sx[b], sx[c]], [dx[a], dx[b], dx[c]]); tri(g, img, [sx[b], sx[e], sx[c]], [dx[b], dx[e], dx[c]]);
    }
  }
  function turn(x, y, cx, cy, a) { var s = Math.sin(a), k = Math.cos(a); return [cx + (x - cx) * k - (y - cy) * s, cy + (x - cx) * s + (y - cy) * k] }
  function puppet(g, t, p, core) {
    var img = S.cut.img, iw = img.width, ih = img.height, rig = S.parts, mx = S.cut.cx * iw, neck = ih * .42;
    var legs = rig.limbs.filter(function (l) { return l.type === "leg" });
    var px = legs.length ? legs.reduce(function (a, l) { return a + l.x }, 0) / legs.length : mx, py = legs.length ? legs.reduce(function (a, l) { return a + l.y }, 0) / legs.length : ih;
    var hx = p.hx * ih, hy = legs.length ? p.hy * ih : 0;
    var drag = Math.max(-.05, Math.min(.05, -S.vel.hx * .11 - S.vel.lean * .025));
    function body(x, y) {
      var up = Math.max(0, Math.min(1, (py - y) / (py || 1))), X = px + (x - px) * (1 - p.sq * .8) * (1 - p.yaw * .13) + (Math.sin(up * Math.PI) * p.bend + up * up * drag) * ih;
      var v = turn(X, py + (y - py) * (1 + p.sq), px, py, p.lean); return [v[0] + hx, v[1] + hy];
    }
    function flutter(x, y) { var out = ss(iw * .2, iw * .48, Math.abs(x - mx)) * (1 - ss(ih * .62, ih * .8, y)), k = (x - mx) / iw; return out ? [x + (Math.sin(t * 3.1 + k * 7) * .006 - S.speed * .09 - S.vel.hx * .05) * ih * out * .6, y + (Math.sin(t * 4.3 + k * 11) * .012 + S.vel.hy * .06) * ih * out] : [x, y] }
    function head(x, y) { // the face slides inside the head, which reads as turning to look
      var w = 1 - ss(ih * .3, ih * .52, y), side = (x - mx) / (iw * .34), face = Math.max(0, 1 - side * side);
      var v = turn(x + p.turn * ih * .03 * w * face, y + p.nod * ih * .014 * w, mx, neck, p.head * w); return v;
    }
    if (!rig.limbs.length) return warp(g, core, [0, 0, iw, ih], 9, 14, function (x, y) { var k = 1 - y / ih, v = head(x, y), q = body(v[0] + Math.sin(t * 3 + k * 3) * iw * .012 * k, v[1]); return [q[0], q[1] + p.hy * ih * k] });
    rig.limbs.forEach(function (l) {
      var left = l.side < 0, ax = l.ux, ay = l.uy, L = l.len;
      if (l.type === "leg") {
        var H = body(l.x, l.y), F = [l.x + ax * L + (left ? p.flx : p.frx) * ih, l.y + ay * L + (left ? p.fly : p.fry) * ih];
        var dx = F[0] - H[0], dy = F[1] - H[1], d = Math.hypot(dx, dy) || 1, dir = Math.atan2(dy, dx), k = Math.max(1, d / L), bend = Math.acos(Math.min(1, d / L));
        var out = S.act === "walk" ? 1 : l.side, t1 = dir + bend; if (Math.cos(dir - bend) * out > Math.cos(t1) * out) t1 = dir - bend;
        var K = [H[0] + Math.cos(t1) * L * k / 2, H[1] + Math.sin(t1) * L * k / 2], t2 = Math.atan2(F[1] - K[1], F[0] - K[0]);
        var rest = Math.atan2(ay, ax), A0 = [l.x + ax * L * .8, l.y + ay * L * .8], A = [K[0] + Math.cos(t2) * L * k * .3, K[1] + Math.sin(t2) * L * k * .3];
        warp(g, l.img, l.box, 4, 10, function (x, y) {
          var u = ((x - l.x) * ax + (y - l.y) * ay) / L, side = -(x - l.x) * ay + (y - l.y) * ax;
          function on(o, a, along) { return [o[0] + Math.cos(a) * along - Math.sin(a) * side, o[1] + Math.sin(a) * along + Math.cos(a) * side] }
          var a = on(H, t1, u * L * k), b = on(K, t2, (u - .5) * L * k), m = ss(.42, .58, u), v = [a[0] + (b[0] - a[0]) * m, a[1] + (b[1] - a[1]) * m];
          var foot = ss(.72, .84, u); if (foot) { var tilt = (left ? p.fly : p.fry) * -1.6 * (S.act === "walk" ? 1 : l.side); var f = turn(A[0] + x - A0[0], A[1] + y - A0[1], A[0], A[1], tilt); v = [v[0] + (f[0] - v[0]) * foot, v[1] + (f[1] - v[1]) * foot] }
          return v;
        });
        return;
      }
      var J = body(l.x, l.y), a = 0, e = 0, wr = 0;
      if (l.type === "arm") { // hanging weight: arms keep going when the body stops
        var sway = -S.vel.hx * .55 - S.vel.lean * .09, loose = S.vel.hy * .22;
        a = -l.side * ((left ? p.aL : p.aR) - loose) + sway; e = -l.side * ((left ? p.eL : p.eR) - (left ? S.vel.aL : S.vel.aR) * .045) + sway * .6; wr = -l.side * ((left ? p.wL : p.wR) - (left ? S.vel.eL : S.vel.eR) * .05) }
      else { var hj = head(l.x, l.y); J = body(hj[0], hj[1]); a = p.head - S.vel.head * .07 - S.vel.hx * .9 + Math.sin(t * 3 + l.side) * .04; e = -S.vel.head * .1 - S.vel.nod * .02 }
      var mid = turn(l.x + ax * L * .5, l.y + ay * L * .5, l.x, l.y, a);
      var wp = turn(l.x + ax * L * .76, l.y + ay * L * .76, l.x, l.y, a); wp = turn(wp[0], wp[1], mid[0], mid[1], e);
      warp(g, l.img, l.box, 5, 10, function (x, y) {
        var u = ((x - l.x) * ax + (y - l.y) * ay) / L, v = turn(x, y, l.x, l.y, a * ss(-.02, .14, u));
        v = turn(v[0], v[1], mid[0], mid[1], e * ss(.36, .66, u));
        if (wr) v = turn(v[0], v[1], wp[0], wp[1], wr * ss(.68, .86, u));
        var r = turn(v[0], v[1], l.x, l.y, p.lean * ss(0, .1, u)); return [r[0] + J[0] - l.x, r[1] + J[1] - l.y];
      });
    });
    warp(g, core, [0, 0, iw, ih], 11, 16, function (x, y) { var f = flutter(x, y), v = head(f[0], f[1]); return body(v[0], v[1]) });
  }

  /* ───────── a living face: eyes that blink and look, a mouth that follows the voice ───────── */
  function findFace(img) {
    var w = img.width, h = img.height, d = img.getContext("2d").getImageData(0, 0, w, h).data, H = Math.round(h * .55), n = w * H;
    function lum(i) { return .3 * d[i * 4] + .59 * d[i * 4 + 1] + .11 * d[i * 4 + 2] }
    function blobs(hit) {
      var seen = new Uint8Array(n), out = [];
      for (var i = 0; i < n; i++) {
        if (seen[i] || d[i * 4 + 3] < 200 || !hit(lum(i))) continue;
        var rows = {}, st = [i], c = { n: 0, x: 0, y: 0, x0: w, x1: 0, y0: h, y1: 0, edge: false }; seen[i] = 1;
        while (st.length) {
          var q = st.pop(), x = q % w, y = (q / w) | 0; c.n++; c.x += x; c.y += y; c.x0 = Math.min(c.x0, x); c.x1 = Math.max(c.x1, x); c.y0 = Math.min(c.y0, y); c.y1 = Math.max(c.y1, y);
          var rw = rows[y] || (rows[y] = [x, x]); if (x < rw[0]) rw[0] = x; if (x > rw[1]) rw[1] = x;
          [x ? q - 1 : -1, x < w - 1 ? q + 1 : -1, q - w, q + w].forEach(function (k) { if (k < 0 || k >= n) return; if (d[k * 4 + 3] < 200) c.edge = true; else if (!seen[k] && hit(lum(k))) { seen[k] = 1; st.push(k) } });
        }
        c.x /= c.n; c.y /= c.n; c.a = 0; for (var ry in rows) c.a += rows[ry][1] - rows[ry][0] + 1; c.w = c.x1 - c.x0 + 1; c.h = c.y1 - c.y0 + 1; // .a counts ring-shaped eyes as solid
        if (!c.edge && c.n > 8 && c.w < w * .3 && c.h < h * .14) out.push(c);
      }
      return out;
    }
    var tries = [blobs(function (l) { return l < 85 }), blobs(function (l) { return l < 115 }), blobs(function (l) { return l > 175 })];
    for (var t = 0; t < 3; t++) {
      var list = tries[t], best = null, score = 0;
      for (var a = 0; a < list.length; a++) for (var b = a + 1; b < list.length; b++) {
        var A = list[a], B = list[b], gap = Math.abs(A.x - B.x), ratio = Math.min(A.a, B.a) / Math.max(A.a, B.a);
        if (ratio < .55 || gap < w * .05 || gap > w * .34 || Math.abs(A.y - B.y) > gap * .25) continue;
        if (A.w > A.h * 2.6 || A.h > A.w * 2.6 || A.a / (A.w * A.h) < .55 || B.a / (B.w * B.h) < .55) continue;
        var sc = ratio * Math.min(A.a + B.a, w * h * .02) * (1 - Math.abs((A.x + B.x) / 2 - w / 2) / w) * (1 - (A.y + B.y) / (2 * H) * .5);
        if (sc > score) { score = sc; best = A.x < B.x ? [A, B] : [B, A] }
      }
      if (best) {
        var L = best[0], R = best[1], gp = R.x - L.x, mx = (L.x + R.x) / 2, my = (L.y + R.y) / 2;
        var m = tries[0].concat(tries[2]).filter(function (c) { return c.y > my + gp * .25 && c.y < my + gp * 1.3 && Math.abs(c.x - mx) < gp * .35 && c.w > c.h })[0];
        return { l: { x: L.x, y: L.y, rx: L.w / 2 + 1, ry: L.h / 2 + 1 }, r: { x: R.x, y: R.y, rx: R.w / 2 + 1, ry: R.h / 2 + 1 }, m: { x: m ? m.x : mx, y: m ? m.y : my + gp * .7, w: m ? Math.max(m.w, gp * .42) : gp * .5, has: !!m } };
      }
    }
    return null;
  }
  function around(x, y, rx, ry) { // the colour just outside a feature, used to paint over it
    var g = S.parts.core.getContext("2d"), px = [];
    for (var i = 0; i < 16; i++) { var a = i / 16 * 6.283, q = g.getImageData(Math.round(x + Math.cos(a) * rx * 1.7), Math.round(y + Math.sin(a) * ry * 1.9), 1, 1).data; if (q[3] > 200) px.push(q) }
    if (!px.length) return "#fff";
    px.sort(function (p, q) { return p[0] + p[1] + p[2] - q[0] - q[1] - q[2] }); var c = px[px.length >> 1];
    return "rgb(" + c[0] + "," + c[1] + "," + c[2] + ")";
  }
  function setFace(f) {
    S.face = f; if (!f) return;
    [f.l, f.r].forEach(function (e) { e.skin = around(e.x, e.y, e.rx, e.ry); e.top = around(e.x, e.y - e.ry * .7, e.rx * .8, e.ry * .5) });
    f.m.skin = around(f.m.x, f.m.y, f.m.w / 2, f.m.w * .28);
  }
  function emote(kind, sec) { S.emo = kind; S.emoEnd = performance.now() / 1000 + (sec || 2.5) }
  function faceFrame(t, dt) {
    var f = S.face; if (!f) return S.parts.core;
    var src = S.parts.core, c = S.fc || (S.fc = mk(src.width, src.height)), g = c.getContext("2d");
    g.clearRect(0, 0, c.width, c.height); g.drawImage(src, 0, 0);
    var emo = t < S.emoEnd ? S.emo : "";
    if (!(t < S.blinkAt)) { S.blink = t; S.blinkAt = t + (Math.random() < .2 ? .28 : 1.8 + Math.random() * 3) }
    var bk = t - S.blink, shut = bk < .16 ? Math.sin(bk / .16 * Math.PI) : 0;
    var want = 0;
    if (S.mood === "speak") want = S.env ? S.env() : Math.abs(Math.sin(t * 9.1) * Math.sin(t * 3.7 + 1)) * (.6 + S.beat);
    if (emo === "wow") want = .9; if (emo === "laugh") want = .55 + Math.abs(Math.sin(t * 13)) * .35;
    S.open += (Math.min(1, want) - S.open) * Math.min(1, dt * 34);
    var gap = f.r.x - f.l.x, gx = S.cur.turn * gap * .022 + (Math.floor(Math.sin(t * .83) * 2.2) + Math.floor(Math.sin(t * .31) * 1.6)) * gap * .004, gy = S.mood === "think" ? -gap * .05 : 0;
    [f.l, f.r].forEach(function (e) {
      var happy = emo === "happy" || emo === "laugh", big = emo === "wow" ? 1.2 : 1;
      if (e.rx > src.width * .045 && (happy || shut > .02)) { // large painted eyes get soft lids shaded like the skin around them
        g.save(); g.beginPath(); g.ellipse(e.x, e.y, e.rx * .86, e.ry * .86, 0, 0, 7); g.clip();
        var lg = g.createLinearGradient(0, e.y - e.ry, 0, e.y + e.ry); lg.addColorStop(0, e.top || e.skin); lg.addColorStop(1, e.skin); g.fillStyle = lg; g.strokeStyle = "rgba(60,32,20,.75)"; g.lineWidth = Math.max(1.5, e.ry * .08);
        g.beginPath();
        if (happy) { g.moveTo(e.x - e.rx, e.y + e.ry * .58); g.quadraticCurveTo(e.x, e.y + e.ry * .02, e.x + e.rx, e.y + e.ry * .58); g.lineTo(e.x + e.rx, e.y + e.ry); g.lineTo(e.x - e.rx, e.y + e.ry) }
        else { var ly = e.y - e.ry + e.ry * 2 * shut; g.moveTo(e.x - e.rx, e.y - e.ry); g.lineTo(e.x + e.rx, e.y - e.ry); g.lineTo(e.x + e.rx, ly - e.ry * .2); g.quadraticCurveTo(e.x, ly + e.ry * .25, e.x - e.rx, ly - e.ry * .2) }
        g.closePath(); g.fill(); g.stroke(); g.restore();
      } else if (happy || shut > .02) {
        g.fillStyle = e.skin; g.beginPath(); g.ellipse(e.x, e.y, e.rx * 1.25, e.ry * 1.25, 0, 0, 7);
        if (happy) g.fill(); else { g.save(); g.clip(); g.fillRect(e.x - e.rx * 1.4, e.y - e.ry * 1.4, e.rx * 2.8, e.ry * 2.8 * shut); g.restore() }
        g.strokeStyle = "#1b1424"; g.lineWidth = Math.max(2, e.ry * .32); g.lineCap = "round";
        if (happy) { g.beginPath(); g.moveTo(e.x - e.rx, e.y + e.ry * .25); g.quadraticCurveTo(e.x, e.y - e.ry * 1.1, e.x + e.rx, e.y + e.ry * .25); g.stroke() }
        else if (shut > .7) { g.beginPath(); g.moveTo(e.x - e.rx, e.y); g.quadraticCurveTo(e.x, e.y + e.ry * .5, e.x + e.rx, e.y); g.stroke() }
      } else { // glance: nudge the eye itself
        var sw = e.rx * 2.5, sh = e.ry * 2.5;
        g.save(); g.beginPath(); g.ellipse(e.x, e.y, e.rx * 1.3, e.ry * 1.3, 0, 0, 7); g.clip(); g.fillStyle = e.skin; g.fill();
        g.drawImage(src, e.x - sw / 2, e.y - sh / 2, sw, sh, e.x - sw * big / 2 + gx, e.y - sh * big / 2 + gy, sw * big, sh * big); g.restore();
      }
      if (emo === "wow" || S.mood === "think" && e === f.r) { g.strokeStyle = "#1b1424"; g.lineWidth = Math.max(2, e.ry * .26); g.beginPath(); g.moveTo(e.x - e.rx, e.y - e.ry * 2); g.quadraticCurveTo(e.x, e.y - e.ry * 2.7, e.x + e.rx, e.y - e.ry * 2); g.stroke() }
    });
    var m = f.m, o = S.open, hw = m.w / 2 * (1 - o * .14) * (1 - (S.mood === "speak" ? S.round * .3 : 0)) * (emo === "wow" ? .65 : 1);
    if (o > .05 || emo === "happy") {
      if (m.has) { g.fillStyle = m.skin; g.beginPath(); g.ellipse(m.x, m.y, m.w * .65, m.w * .34, 0, 0, 7); g.fill() }
      var tall = Math.max(m.w * .05, m.w * .52 * o);
      g.beginPath(); g.moveTo(m.x - hw, m.y); g.quadraticCurveTo(m.x, m.y - (emo === "wow" ? tall : tall * .22), m.x + hw, m.y); g.quadraticCurveTo(m.x, m.y + tall * 1.7 + (emo === "happy" ? m.w * .18 : 0), m.x - hw, m.y);
      g.fillStyle = "#35101c"; g.fill(); g.save(); g.clip(); g.fillStyle = "#ff6f8a"; g.beginPath(); g.ellipse(m.x, m.y + tall * .95, hw * .62, tall * .4, 0, 0, 7); g.fill(); g.restore();
      g.strokeStyle = "#1b1424"; g.lineWidth = Math.max(1.5, m.w * .06); g.stroke();
    }
    return c;
  }
  function pickFace() {
    if (!S || !S.cut) return; var me = S, img = S.parts.core, box = el("div", "pick"), c = el("canvas"), p = el("p"), pts = [];
    var ask = ["Tap the LEFT eye", "Tap the RIGHT eye", "Tap the mouth"]; c.width = img.width; c.height = Math.round(img.height * .65);
    var g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0); p.textContent = ask[0];
    box.appendChild(p); box.appendChild(c); var no = el("button", "", "Cancel"); no.type = "button"; no.onclick = function () { box.remove() }; box.appendChild(no); ov.appendChild(box);
    c.onpointerdown = function (e) {
      var r = c.getBoundingClientRect(); pts.push([(e.clientX - r.left) * c.width / r.width, (e.clientY - r.top) * c.height / r.height]); hap();
      g.fillStyle = "#6d4aff"; g.beginPath(); g.arc(pts[pts.length - 1][0], pts[pts.length - 1][1], c.width * .012, 0, 7); g.fill();
      if (pts.length < 3) { p.textContent = ask[pts.length]; return }
      var gap = Math.abs(pts[1][0] - pts[0][0]) || img.width * .15, r0 = Math.max(4, gap * .16);
      if (S === me) { setFace({ l: { x: pts[0][0], y: pts[0][1], rx: r0, ry: r0 }, r: { x: pts[1][0], y: pts[1][1], rx: r0, ry: r0 }, m: { x: pts[2][0], y: pts[2][1], w: gap * .55, has: false } }); emote("happy") }
      box.remove();
    };
  }

  /* ───────── mouth shapes come from the words, timing comes from the real voice ───────── */
  function visemes(text) { // [how open, how round, how long]
    var out = [];
    Array.from(text.toLowerCase()).forEach(function (ch) {
      var v = /[aآا]/.test(ch) ? [1, 0, 1.25] : /[oوøō]/.test(ch) ? [.72, 1, 1.2] : /[uw]/.test(ch) ? [.42, 1, 1] : /[eéـ]/.test(ch) ? [.55, -.4, 1.05] : /[iyی]/.test(ch) ? [.34, -.8, 1] : /[mbpمبپ]/.test(ch) ? [0, 0, .9] : /[fvفو]/.test(ch) ? [.14, -.2, .9] : /[.!?؟…]/.test(ch) ? [0, 0, 3.2] : /[,;:،]/.test(ch) ? [0, 0, 2] : ch === " " ? [.08, 0, .55] : /\S/.test(ch) ? [.28, 0, .65] : null;
      if (v) out.push(v);
    });
    var total = 0; out.forEach(function (v) { total += v[2]; v[3] = total }); out.total = total || 1; return out;
  }
  function shapeAt(v, u) { var x = Math.max(0, Math.min(.9999, u)) * v.total; for (var i = 0; i < v.length; i++) if (v[i][3] >= x) return v[i]; return [0, 0] }
  /* ───────── mouth follows the real voice ───────── */
  var AC = null;
  function audio() { try { AC = AC || new (W.AudioContext || W.webkitAudioContext)(); if (AC.state === "suspended") AC.resume() } catch (e) { } return AC }
  function lipsync(a, shapes) { // measure the clip first, so the very first syllable is already in step
    var me = S, ac = audio(); if (!ac || !a || !a.src) return Promise.resolve();
    var work = fetch(a.src).then(function (r) { return r.arrayBuffer() }).then(function (b) { return new Promise(function (ok, no) { ac.decodeAudioData(b, ok, no) }) }).then(function (buf) {
      if (S !== me) return; var d = buf.getChannelData(0), step = Math.round(buf.sampleRate / 80), env = [], top = 1e-4;
      for (var i = 0; i < d.length; i += step) { var s = 0, k = 0; for (var j = i; j < Math.min(d.length, i + step); j += 3) { s += d[j] * d[j]; k++ } var v = Math.sqrt(s / k); env.push(v); top = Math.max(top, v) }
      var from = 0, to = env.length - 1; while (from < to && env[from] < top * .07) from++; while (to > from && env[to] < top * .07) to--;
      me.env = function () {
        var at = a.currentTime + .045, n = Math.floor(at * 80), v = (env[n] || 0) / top, sh = shapeAt(shapes, (n - from) / Math.max(1, to - from));
        me.beat = Math.max(me.beat, v > .55 ? v * .8 : 0); me.round += (sh[1] - me.round) * .4;
        return Math.max(0, Math.min(1, (v - .07) * 1.5)) * (.35 + .65 * sh[0]);
      };
    }).catch(function () { });
    return Promise.race([work, new Promise(function (ok) { setTimeout(ok, 700) })]);
  }

  /* ───────── dance to your own song ───────── */
  function analyse(buf) { // tempo and first beat from the loudness changes of the first 40 seconds
    var d = buf.getChannelData(0), hop = 512, rate = buf.sampleRate / hop, n = Math.min(Math.floor(d.length / hop), Math.floor(rate * 40)), e = [], on = [], i;
    for (i = 0; i < n; i++) { var s = 0; for (var j = i * hop; j < (i + 1) * hop; j += 4) s += d[j] * d[j]; e.push(Math.sqrt(s)) }
    for (i = 0; i < n; i++) on.push(Math.max(0, e[i] - (e[i - 1] || 0)));
    var best = 0, lag = Math.round(rate / 2);
    for (var L = Math.floor(rate * 60 / 180); L <= Math.ceil(rate * 60 / 70); L++) { var c = 0; for (i = L; i < n; i++) c += on[i] * on[i - L]; c *= 1 - Math.abs(L / rate - .52) * .25; if (c > best) { best = c; lag = L } }
    var off = 0, top = -1; for (var o = 0; o < lag; o++) { var v = 0; for (i = o; i < n; i += lag) v += on[i]; if (v > top) { top = v; off = o } }
    var max = Math.max.apply(null, e) || 1;
    return { beat: lag / rate, off: off / rate, level: function (t) { var k = Math.floor(t * rate) % n; return (e[k] || 0) / max } };
  }
  function stopSong() { var m = S && S.song; if (!m) return; S.song = null; try { m.src.onended = null; m.src.stop() } catch (e) { } }
  function songFile(file) {
    var me = S, ac = audio(); if (!file || !ac) return; bubble("Listening to your song…", true);
    file.arrayBuffer().then(function (b) { return new Promise(function (ok, no) { ac.decodeAudioData(b, ok, no) }) }).then(function (buf) {
      if (S !== me || !ov) return; stopSong(); hush();
      var a = analyse(buf), src = ac.createBufferSource(); src.buffer = buf; src.connect(ac.destination); src.start();
      me.song = { src: src, at: ac.currentTime, a: a, buf: buf }; clearTimeout(me.at); me.act = "dance"; mark(); confetti(cv.width, cv.height); emote("happy", 4);
      bubble(Math.round(60 / a.beat) + " BPM. Let's go!");
      src.onended = function () { if (S === me && me.song && me.song.src === src) { me.song = null; me.act = "idle"; mark(); emote("happy") } };
    }).catch(function () { if (S === me) bubble("I couldn't open that song. Try an mp3 or m4a file.") });
  }
  function beatClock(t) { // [which pose, how far through the beat, loudness]
    var m = S.song;
    if (m && AC) { var at = AC.currentTime - m.at, k = (at - m.a.off) / m.a.beat; return [Math.floor(k), k - Math.floor(k), m.a.level(at)] }
    return [Math.floor(t / .5), t / .5 - Math.floor(t / .5), .6];
  }

  /* ───────── who it is, and what it remembers about you ───────── */
  var MOODS = {
    playful: { label: "Playful", say: "You are bubbly, funny and energetic, and you love to tease gently and invent games.", pace: 1.2, voice: "stella", pitch: 1.45, rate: 1.08 },
    calm: { label: "Gentle", say: "You are calm, kind and soft-spoken, a good listener who comforts and encourages.", pace: .75, voice: "luna", pitch: 1.15, rate: .92 },
    wise: { label: "Wise", say: "You are a curious little sage who explains things simply, shares one surprising fact when it fits and helps people think.", pace: .9, voice: "orion", pitch: .95, rate: .98 }
  };
  function memories() { try { var a = JSON.parse(localStorage.getItem("phr_alive_mem") || "[]"); return Array.isArray(a) ? a.slice(-12) : [] } catch (e) { return [] } }
  function remember(x) { x = String(x).trim().slice(0, 120); if (!x) return; var a = memories(); if (a.indexOf(x) < 0) a.push(x); try { localStorage.setItem("phr_alive_mem", JSON.stringify(a.slice(-12))) } catch (e) { } }
  function forget() { try { localStorage.removeItem("phr_alive_mem") } catch (e) { } bubble("I forgot everything about you.") }
  function character() {
    var keys = Object.keys(MOODS); S.who = keys[(keys.indexOf(S.who) + 1) % keys.length];
    try { localStorage.setItem("phr_alive_who", S.who) } catch (e) { }
    emote("happy"); return MOODS[S.who].label;
  }

  /* ───────── it sees you, through the camera ───────── */
  function stopCam() { if (S && S.cam) { S.cam.stream.getTracks().forEach(function (t) { t.stop() }); S.cam = null } }
  function camera(btn) {
    var me = S; if (me.cam) { stopCam(); btn.classList.remove("on"); btn.textContent = "📷 Camera"; extras(); return }
    if (!navigator.mediaDevices) return bubble("The camera isn't available here.");
    navigator.mediaDevices.getUserMedia({ video: { facingMode: me.facing }, audio: false }).then(function (stream) {
      if (S !== me || !ov) return void stream.getTracks().forEach(function (t) { t.stop() });
      var v = D.createElement("video"); v.muted = true; v.playsInline = true; v.setAttribute("playsinline", ""); v.srcObject = stream; v.play().catch(function () { });
      me.cam = { stream: stream, v: v }; btn.classList.add("on"); btn.textContent = "📷 Camera off"; emote("wow", 1.6); extras();
    }, function () { bubble("I couldn't open the camera. Check the permission.") });
  }
  function flipCam() {
    var b = ov.querySelector("[data-cam]"); S.facing = S.facing === "user" ? "environment" : "user"; stopCam(); camera(b);
  }
  function look() {
    var me = S, v = me.cam && me.cam.v; if (!v || !v.videoWidth || me.busy) return;
    var k = 512 / Math.max(v.videoWidth, v.videoHeight), c = mk(Math.round(v.videoWidth * k), Math.round(v.videoHeight * k)); c.getContext("2d").drawImage(v, 0, 0, c.width, c.height);
    me.seeing = c.toDataURL("image/jpeg", .7); send(me.lang === "fa" ? "الان منو و دور و برم رو از دوربین ببین، چی می‌بینی؟" : "Look through the camera now. What do you see?");
  }
  function cover(g, src, sw, sh, w, h, mirror) { var k = Math.max(w / sw, h / sh); g.save(); if (mirror) { g.translate(w, 0); g.scale(-1, 1) } g.drawImage(src, (w - sw * k) / 2, (h - sh * k) / 2, sw * k, sh * k); g.restore() }

  /* ───────── touch: it feels where you poke it ───────── */
  function poke(px, py) {
    var q = S.hit; if (!q) return; var fy = (py - (q.y - q.ry)) / (2 * q.ry), now = performance.now() / 1000; hap(); S.pokes = now - S.poked < 1.4 ? S.pokes + 1 : 1; S.poked = now;
    if (S.pokes >= 3) { S.vel.hx += (Math.random() < .5 ? -1 : 1) * .9; S.vel.lean += 2.4; S.vel.head -= 4; emote("wow", 1.5); S.pokes = 0; return }
    if (fy < .38) { emote("happy", 1.8); S.vel.head += (px < q.x ? 1 : -1) * 3.2; S.vel.nod += 5 }
    else if (fy < .72) { emote("laugh", 1.4); S.tickle = now }
    else { S.jump = now; emote("wow", .9) }
  }
  function swipe() { S.spinAt = performance.now() / 1000; emote("happy", 1.5); confetti(cv.width, cv.height) }

  /* ───────── a quick game: rock, paper, scissors ───────── */
  var HANDS = ["✊", "✋", "✌️"];
  function game(btn) {
    S.game = !S.game; btn.classList.toggle("on", S.game); S.score = [0, 0]; extras();
    if (S.game) { hush(); bubble("Rock, paper, scissors! Pick one."); emote("happy") }
  }
  function play(i) {
    var me = S; if (me.round) return; me.round = true; clearTimeout(me.at); me.act = "dance"; bubble("3… 2… 1…", true);
    me.gt = setTimeout(function () {
      if (S !== me || !ov) return; me.round = false; me.act = "idle"; mark();
      var j = (Math.random() * 3) | 0, r = (i - j + 3) % 3; if (r === 1) me.score[0]++; if (r === 2) me.score[1]++;
      bubble("You " + HANDS[i] + "  ·  " + HANDS[j] + " Me\n" + (r === 1 ? "You win!" : r === 2 ? "I win!" : "Draw!") + "   " + me.score[0] + " : " + me.score[1]);
      if (r === 2) { emote("laugh", 2); me.jump = performance.now() / 1000; confetti(cv.width, cv.height) } else if (r === 1) { emote("wow", 1.8); me.vel.head += 3 } else emote("happy", 1.5);
    }, 1100);
  }
  function extras() { // the little second row that follows what is switched on
    var row = ov.querySelector("[data-extra]"); if (!row) return; row.textContent = "";
    function add(label, fn) { var b = el("button", "", label); b.type = "button"; b.onclick = function () { hap(); fn(b) }; row.appendChild(b) }
    if (S.game) HANDS.forEach(function (h, i) { add(h, function () { play(i) }) });
    if (S.cam) { add("👀 What do you see?", function () { audio(); unlock(); look() }); add("Flip", flipCam) }
  }

  /* ───────── real 3D worlds, rendered by the app's own engine (g3d.js) ───────── */
  function paintTex(w, h, fn) { var c = mk(w, h); fn(c.getContext("2d"), w, h); return c }
  function rgb(a) { return "rgb(" + a.map(function (v) { return Math.round(v * 255) }).join(",") + ")" }
  function skyCanvas(stops, extra) {
    return paintTex(512, 768, function (g, w, h) {
      var gr = g.createLinearGradient(0, h * .3, 0, h * .63); stops.forEach(function (c, i) { gr.addColorStop(i / (stops.length - 1), c) }); g.fillStyle = gr; g.fillRect(0, 0, w, h); if (extra) extra(g, w, h);
    });
  }
  function orb(g, x, y, r, core, halo) { var q = g.createRadialGradient(x, y, r * .7, x, y, r * 4.5); q.addColorStop(0, halo); q.addColorStop(1, halo.replace(/[\d.]+\)$/, "0)")); g.fillStyle = q; g.beginPath(); g.arc(x, y, r * 4.5, 0, 7); g.fill(); g.fillStyle = core; g.beginPath(); g.ellipse(x, y, r, r, 0, 0, 7); g.fill() }
  function starfield(g, w, h, n) { var s = 7; for (var i = 0; i < n; i++) { s = (s * 16807) % 2147483647; var x = s % w; s = (s * 16807) % 2147483647; var y = h * .25 + s % Math.round(h * .34); g.fillStyle = "rgba(255,255,255," + (.25 + (i % 7) / 10) + ")"; g.fillRect(x, y, i % 9 ? 1.2 : 2.4, i % 9 ? 1.2 : 2.4) } }
  function puffs(g, w, h, col) { [[.3, .38, 1], [.72, .43, .8], [.5, .5, .55]].forEach(function (c) { [[0, 0, 26], [28, -10, 34], [62, 2, 24], [30, 8, 30]].forEach(function (p) { var x = w * c[0] + (p[0] - 30) * c[2], y = h * c[1] + p[1] * c[2], r = p[2] * c[2], q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, col); q.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2) }) }) }
  function noisy(base, dots, n, size) { return paintTex(256, 256, function (g, w, h) { g.fillStyle = base; g.fillRect(0, 0, w, h); var s = 11; for (var i = 0; i < n; i++) { s = (s * 16807) % 2147483647; var x = s % w; s = (s * 16807) % 2147483647; g.fillStyle = dots[i % dots.length]; g.beginPath(); g.ellipse(x, s % h, size * (1 + i % 3 * .5), size * (1 + i % 2 * .4), 0, 0, 7); g.fill() } }) }

  var LOOKS = { // sky colour of the haze, light
    night: { bg: [.17, .14, .36], fog: .022, dir: [-.45, .7, .5], col: [1.15, 1.25, 1.9], sky: [.34, .34, .7], gnd: [.1, .08, .16] },
    day: { bg: [.66, .82, .95], fog: .012, dir: [.55, .8, .35], col: [1.45, 1.3, 1.05], sky: [.33, .46, .7], gnd: [.12, .14, .07] },
    room: { bg: [.2, .12, .09], fog: .004, dir: [.35, .75, .65], col: [1.9, 1.55, 1.15], sky: [.62, .48, .4], gnd: [.2, .13, .09] },
    forest: { bg: [.11, .28, .25], fog: .04, dir: [-.3, .85, .45], col: [1.5, 1.8, 1.25], sky: [.3, .55, .5], gnd: [.07, .12, .07] },
    city: { bg: [.11, .08, .2], fog: .028, dir: [-.3, .7, .65], col: [1.2, 1.0, 1.5], sky: [.36, .28, .6], gnd: [.14, .08, .14] },
    beach: { bg: [.98, .66, .46], fog: .012, dir: [-.25, .42, .85], col: [1.75, 1.1, .7], sky: [.45, .34, .5], gnd: [.35, .22, .14] },
    space: { bg: [.02, .02, .06], fog: .004, dir: [-.75, .5, .42], col: [1.7, 1.65, 1.7], sky: [.12, .12, .26], gnd: [.05, .045, .08] }
  };

  var TINT = { night: ["rgba(90,110,255,.30)", "rgba(40,20,90,.28)"], day: ["rgba(255,236,180,.16)", "rgba(90,150,90,.14)"], room: ["rgba(255,190,110,.18)", "rgba(110,50,30,.18)"],
    forest: ["rgba(190,255,170,.20)", "rgba(10,70,60,.30)"], city: ["rgba(255,90,200,.24)", "rgba(30,150,255,.24)"], beach: ["rgba(255,170,90,.26)", "rgba(120,60,140,.22)"], space: ["rgba(200,215,255,.20)", "rgba(20,10,60,.36)"] };
  function vnoise(x, y) { function h(i, j) { var n = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return n - Math.floor(n) } var i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v }
  function fbm(x, y) { return vnoise(x, y) * .55 + vnoise(x * 2.1, y * 2.1) * .29 + vnoise(x * 4.3, y * 4.3) * .16 }
  function gridData(x0, x1, z0, z1, nx, nz, fy, su, sv) { // a height field with smooth normals
    var P = [], N = [], T = [], I = [], e = .12;
    for (var j = 0; j <= nz; j++) for (var i = 0; i <= nx; i++) { var x = x0 + (x1 - x0) * i / nx, z = z0 + (z1 - z0) * j / nz, dx = (fy(x + e, z) - fy(x - e, z)) / (2 * e), dz = (fy(x, z + e) - fy(x, z - e)) / (2 * e), l = Math.hypot(dx, 1, dz); P.push(x, fy(x, z), z); N.push(-dx / l, 1 / l, -dz / l); T.push(i / nx * su, j / nz * sv) }
    for (j = 0; j < nz; j++) for (i = 0; i < nx; i++) { var k = j * (nx + 1) + i; I.push(k, k + nx + 1, k + 1, k + 1, k + nx + 1, k + nx + 2) }
    return { P: P, N: N, T: T, I: I };
  }
  function blobData(seed, rough, la, lo) { // a lumpy sphere: foliage and stone
    var P = [], N = [], T = [], I = [];
    for (var i = 0; i <= la; i++) for (var j = 0; j <= lo; j++) { var th = i / la * Math.PI, ph = (j % lo) / lo * Math.PI * 2, x = Math.sin(th) * Math.cos(ph), y = Math.cos(th), z = Math.sin(th) * Math.sin(ph), k = 1 + (fbm(x * 2.3 + seed, y * 2.3 + z * 1.7) - .5) * rough; P.push(x * k, y * k, z * k); var n = [x * (2 - k), y * (2 - k), z * (2 - k)], l = Math.hypot(n[0], n[1], n[2]) || 1; N.push(n[0] / l, n[1] / l, n[2] / l); T.push(j / lo, .5 + y * .5) }
    for (i = 0; i < la; i++) for (j = 0; j < lo; j++) { var q = i * (lo + 1) + j, b = q + lo + 1; I.push(q, b, q + 1, b, b + 1, q + 1) }
    return { P: P, N: N, T: T, I: I };
  }
  function pineData(seed) { // one tier of needles with a ragged skirt
    var P = [0, 1, 0], N = [0, 1, 0], T = [0, 1], I = [], seg = 22;
    [[.55, .46], [1, 0]].forEach(function (ring, ri) { for (var j = 0; j <= seg; j++) { var a = (j % seg) / seg * Math.PI * 2, jag = ri ? (j % 2 ? .68 : 1.08) + (vnoise(j % seg + seed, seed) - .5) * .28 : 1 + (vnoise(j % seg, seed * 3) - .5) * .25, rr = ring[0] * jag, y = ring[1] - (ri && j % 2 === 0 ? .07 : 0); P.push(Math.cos(a) * rr, y, Math.sin(a) * rr); var l = Math.hypot(1, .8); N.push(Math.cos(a) / l, .8 / l, Math.sin(a) / l); T.push(j / seg, y) } });
    for (var j = 0; j < seg; j++) { I.push(0, 2 + j, 1 + j); var u = 1 + j, d = seg + 2 + j; I.push(u, u + 1, d, u + 1, d + 1, d) }
    return { P: P, N: N, T: T, I: I };
  }
  var BLADE = { P: [-1, 0, 0, 1, 0, 0, -.6, .55, .08, .6, .55, .08, 0, 1, .3], N: [0, .5, .87, 0, .5, .87, 0, .6, .8, 0, .6, .8, 0, .75, .66], T: [0, 0, 1, 0, 0, .35, 1, .35, .5, 1], I: [0, 1, 2, 1, 3, 2, 2, 3, 4] };
  function skyDetail(g, w, h, o) { // drifting cloud banks and far ridges painted into the sky
    var y0 = Math.round(h * .24), y1 = Math.round(h * .62);
    if (o.cloud) { var cw = 256, ch = 160, c = mk(cw, ch), q = c.getContext("2d"), im = q.createImageData(cw, ch); for (var y = 0; y < ch; y++) for (var x = 0; x < cw; x++) { var v = fbm(x / 38 + o.seed, y / 14), band = Math.sin(Math.PI * y / ch), al = Math.max(0, v - .48) * 2.6 * band, k = (y * cw + x) * 4; im.data[k] = o.cloud[0]; im.data[k + 1] = o.cloud[1]; im.data[k + 2] = o.cloud[2]; im.data[k + 3] = Math.min(1, al) * o.cloud[3] * 255 } q.putImageData(im, 0, 0); g.drawImage(c, 0, y0, w, y1 - y0) }
    (o.ridges || []).forEach(function (rg, n) { g.fillStyle = rg[0]; g.beginPath(); g.moveTo(0, h); for (var x = 0; x <= w; x += 4) g.lineTo(x, h * rg[1] - fbm(x / 70 + n * 9.7, n) * h * rg[2]); g.lineTo(w, h); g.fill() });
  }

  var TL = 18, LEG = 17, BIOMES = ['day', 'forest', 'beach', 'city', 'night', 'space'];
  function buildWorld(r, name) {
    var G = r.geo, M = r.M, items = [], live = [], seed = 5;
    function R() { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
    function add(geo, p, s, mat, rot) { items.push([geo, M.trs(p, rot || null, s), mat]) }
    function box(p, s, c, o, rot) { add(G.box, p, s, Object.assign({ c: c, rough: .8 }, o), rot) }
    function ball(p, s, c, o) { add(G.sphereLo, p, s, Object.assign({ c: c, rough: .85 }, o)) }
    function smooth(p, s, c, o) { add(G.sphere, p, s, Object.assign({ c: c, rough: .8 }, o)) }
    function cyl(p, rad, hh, c, o, rot) { add(G.cyl, p, [rad, hh, rad], Object.assign({ c: c, rough: .8 }, o), rot) }
    var cone = r.cone || (r.cone = G.lathe([[0, 0], [1, 0], [.03, 1], [0, 1]], 14));
    function lamp(p, rad, c, k) { add(G.sphere, p, rad, { c: c, em: [c[0] * c[0] * k * .55, c[1] * c[1] * k * .5, c[2] * c[2] * k * .45], sh: false }) }
    function backdrop(canvas) { add(G.plane, [0, 10, -42], [46, 1, 60], { tex: r.tex(canvas), unlit: true, sh: false }, [Math.PI / 2, 0, 0]) }
    function relief(x, z) { var d = Math.hypot(x * .75, z + .6), k = Math.min(1, Math.max(0, (d - 2.2) / 5)); return k * k * ((fbm(x * .22 + 3, z * .22) - .38) * AMP) }
    var AMP = { night: 1.9, day: 1.7, forest: 1.6, space: 1.5, beach: 0, city: 0, room: 0 }[name] || 0;
    var blobs = [0, 1, 2].map(function (i) { return r.mesh(blobData(i * 7.3 + 1, .55, 9, 13)) }), stones = [0, 1].map(function (i) { return r.mesh(blobData(i * 5.1 + 40, .9, 8, 11)) }), pines = [0, 1, 2].map(function (i) { return r.mesh(pineData(i * 4 + 2)) }), blade = r.mesh(BLADE);
    function ground(canvas, rep, o) { var t = r.tex(canvas, true), mat = Object.assign({ tex: t, c: [1, 1, 1], rough: .92, sh: false, rim: 0 }, o); items.push([r.mesh(gridData(-30, 30, -36, 8, 90, 68, relief, rep, rep * .75)), M.T(0, 0, 0), mat]) }
    function shade(c, k) { return [c[0] * k, c[1] * k, c[2] * k] }
    function tree(x, z, h, a, b) { var y0 = relief(x, z) - .05, tiers = 6; cyl([x, y0 + h * .22, z], h * .035, h * .46, [.26, .17, .11], { rough: 1 }); for (var i = 0; i < tiers; i++) { var u = i / (tiers - 1), rad = h * (.3 - u * .2) * (.9 + R() * .2); add(pines[(i + (R() * 3 | 0)) % 3], [x + (R() - .5) * h * .03, y0 + h * (.2 + u * .58), z], [rad, h * .3, rad], { c: shade(i % 2 ? a : b, .85 + u * .45), rough: .95, rim: .3, sway: .012 }, [0, i * 1.9 + R(), 0]) } }
    function round(x, z, h, c) { var y0 = relief(x, z) - .05; cyl([x, y0 + h * .28, z], h * .055, h * .58, [.38, .25, .16], { rough: 1 }); [-.5, .6].forEach(function (s) { cyl([x + s * h * .09, y0 + h * .55, z], h * .022, h * .3, [.38, .25, .16], null, [0, 0, -s * .8]) }); for (var i = 0; i < 11; i++) { var an = i * 2.4, rr = (i ? .1 + R() * .18 : 0) * h, yy = y0 + h * (.72 + (R() - .4) * .26), s = h * (.13 + R() * .08); add(blobs[i % 3], [x + Math.cos(an) * rr, yy, z + Math.sin(an) * rr * .7], [s, s * .85, s], { c: shade(c, .82 + (yy - y0) / h * .35 + (i % 3) * .06), rough: .95, rim: .25, sway: .016 }, [R(), R() * 6, 0]) } }
    function tufts(n, c, zmin, zmax, spread) { for (var i = 0; i < n * 7; i++) { var x = (R() - .5) * spread * 1.5, z = zmin + R() * (zmax - zmin); if (Math.abs(x) < .9 && z > -.9 && z < .7) continue; var y = relief(x, z), hh = .1 + R() * .2; for (var j = 0; j < 3; j++) add(blade, [x + (j - 1) * .045, y - .01, z + (R() - .5) * .08], [.014 + R() * .008, hh * (.6 + R() * .6), hh * .7], { c: i % 3 ? c : shade(c, 1.3), rough: .9, sh: false, rim: .2, sway: .05 }, [0, (R() - .5) * 2.4, (j - 1) * .28]) } }
    function flowers(n) { var cols = [[1, .45, .55], [1, .85, .3], [.75, .55, 1], [1, 1, 1]]; for (var i = 0; i < n * 2; i++) { var x = (R() - .5) * 9, z = -7 + R() * 8.5; if (Math.abs(x) < 1.1 && z > -1) continue; var y = relief(x, z); cyl([x, y + .11, z], .008, .22, [.25, .5, .2], { sh: false }); for (var p = 0; p < 5; p++) ball([x + Math.cos(p * 1.256) * .035, y + .23, z + Math.sin(p * 1.256) * .035], [.032, .012, .032], cols[i % 4], { sh: false }); ball([x, y + .24, z], .022, [1, .8, .2], { sh: false }) } }
    function rocks(n, c, zmin, zmax, spread, s) { for (var i = 0; i < n * 2; i++) { var x = (R() - .5) * spread, z = zmin + R() * (zmax - zmin); if (Math.abs(x) < 1.4 && z > -1.5) continue; var k = s * (.25 + R() * R() * 1.4); add(stones[i % 2], [x, relief(x, z) + k * .2, z], [k, k * (.45 + R() * .4), k * .8], { c: shade(c, .8 + R() * .35), rough: .9 }, [R() * .4, R() * 6, 0]) } }
    function hills(c1, c2) { [[-25, 2.8, c1, 0], [-31, 5, c2, 13]].forEach(function (L) { var rg = gridData(-34, 34, L[0] - 3, L[0] + 3, 100, 10, function (x, z) { var u = (z - L[0]) / 3; return Math.max(0, 1 - u * u) * L[1] * (.25 + fbm(x * .13 + L[3], z * .2) * 1.3) - .2 }, 1, 1); items.push([r.mesh(rg), M.T(0, 0, 0), { c: L[2], rough: 1, sh: false, rim: .35 }]) }) }

    if (name.indexOf("road:") === 0) return buildRoad(name.slice(5));
    function buildRoad(b) {
      var L = TL, i, x, z, side;
      function sky(st, fn) { backdrop(skyCanvas(st, fn)) }
      if (b === "day") sky(["#3f8fe0", "#8cc8f5", "#dcf1fd"], function (g, w, h) { orb(g, w * .68, h * .36, 20, "#fffbe6", "rgba(255,246,200,.8)"); skyDetail(g, w, h, { seed: 8, cloud: [255, 255, 255, 1], ridges: [["#9fc3dc", .6, .08], ["#86b59c", .625, .055]] }) });
      if (b === "forest") sky(["#0c2b33", "#2c6a5e", "#8fc79a"], function (g, w, h) { skyDetail(g, w, h, { seed: 5, cloud: [170, 220, 190, .4], ridges: [["#2f6a5c", .58, .1], ["#1d4c44", .615, .08]] }) });
      if (b === "beach") sky(["#39357c", "#b1568a", "#ff9d6a", "#ffd59a"], function (g, w, h) { orb(g, w * .5, h * .585, 40, "#fff1c4", "rgba(255,205,130,.75)"); skyDetail(g, w, h, { seed: 21, cloud: [255, 150, 150, .9] }) });
      if (b === "city") sky(["#0d0b28", "#2a1c4f", "#7a3b72"], function (g, w, h) { starfield(g, w, h, 80); skyDetail(g, w, h, { seed: 30, cloud: [190, 90, 170, .6] }); for (var x = 0; x < w; x += 14) { var bh = 30 + vnoise(x * .11, 4) * 90; g.fillStyle = "#2b1c47"; g.fillRect(x, h * .62 - bh, 13, bh + h) } });
      if (b === "night") sky(["#0b0a2a", "#231a55", "#4a3684"], function (g, w, h) { starfield(g, w, h, 420); orb(g, w * .34, h * .38, 22, "#fdf3c8", "rgba(255,240,190,.45)"); skyDetail(g, w, h, { seed: 3, cloud: [130, 120, 220, .55], ridges: [["#2c2462", .6, .07]] }) });
      if (b === "space") sky(["#01010a", "#08061c", "#1a0f38"], function (g, w, h) { [[.25, .42, "rgba(120,80,255,.35)"], [.8, .52, "rgba(40,190,220,.25)"]].forEach(function (n) { var q = g.createRadialGradient(w * n[0], h * n[1], 0, w * n[0], h * n[1], w * .5); q.addColorStop(0, n[2]); q.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = q; g.fillRect(0, 0, w, h) }); starfield(g, w, h, 900) });
      if (b === "space") { add(G.sphere, [3.4, 9, -34], 2.4, { c: [.85, .55, .4], rough: .9, sh: false }); add(G.sphere, [-5, 13, -36], 1, { c: [.45, .65, 1], em: [.05, .1, .25], sh: false }) }
      r.bake(items); var far = r.stat; r.stat = []; items = [];

      var soil = { day: ["#6fae4a", ["#7cbc52", "#649f41", "#8ccb60"], "#c9a26b", ["#d7b37c", "#b58f5c", "#dcc195"]], forest: ["#27502f", ["#2f6038", "#1f4327", "#4a5a2c"], "#6b5335", ["#7a603f", "#5a452b", "#86704c"]], beach: ["#e9bd83", ["#f3cb93", "#d9aa72", "#fbdba8"], "#a9764a", ["#b98757", "#97673f", "#c69565"]], city: ["#1c1a2c", ["#232136", "#171524", "#2c2942"], "#2a2740", ["#34314c", "#211f34", "#3c3856"]], night: ["#2a2852", ["#33315f", "#252347", "#3b3a70"], "#4a4270", ["#574e80", "#3d3660", "#645a90"]], space: ["#77737f", ["#85818d", "#696571", "#96929e"], "#8d8798", ["#9b95a6", "#7a7486", "#aaa4b6"]] }[b];
      var wet = b === "city" ? { rough: .14, metal: .35 } : { rough: .95 };
      add(G.plane, [0, 0, 0], [44, 1, L], Object.assign({ tex: r.tex(noisy(soil[0], soil[1], 2200, 2), true), uvs: [9, L / 5], c: [1, 1, 1], sh: false, rim: 0 }, wet));
      add(G.plane, [0, .006, 0], [2.3, 1, L], Object.assign({ tex: r.tex(noisy(soil[2], soil[3], 1500, 3), true), uvs: [1, L / 2.3], c: [1, 1, 1], sh: false, rim: 0 }, wet));
      function spot(min, max) { x = (R() < .5 ? -1 : 1) * (min + R() * (max - min)); z = (R() - .5) * (L - .6) }
      for (i = 0; i < 26; i++) { side = i % 2 ? 1 : -1; var pz = -L / 2 + (i >> 1) * L / 13 + .3; if (b !== "city") { var s = .08 + R() * .09; add(stones[i % 2], [side * (1.22 + R() * .12), s * .4, pz + R() * .4], [s, s * .7, s], { c: b === "beach" ? [.7, .55, .45] : [.55, .53, .58], rough: .9 }, [0, R() * 6, 0]) } else box([side * 1.22, .05, pz], [.14, .1, .9], [.45, .43, .55]) }
      if (b === "day" || b === "forest") { for (i = 0; i < 620; i++) { spot(1.35, 7); var hh = .1 + R() * .2; for (var j = 0; j < 3; j++) add(blade, [x + (j - 1) * .045, 0, z], [.016, hh * (.6 + R() * .6), hh * .7], { c: b === "day" ? [.36, .62, .2] : [.28, .56, .24], sh: false, rim: .2, sway: .05 }, [0, R() * 6, (j - 1) * .28]) } }
      if (b === "day") {
        for (i = 0; i < 12; i++) { side = i % 2 ? 1 : -1; round(side * (2.3 + R() * 2.6), -L / 2 + 1.5 + (i >> 1) * 3, 2.6 + R() * 1.8, [.3 + R() * .14, .56 + R() * .12, .24]) }
        var cols = [[1, .45, .55], [1, .85, .3], [.75, .55, 1], [1, 1, 1]]; for (i = 0; i < 90; i++) { spot(1.45, 4); cyl([x, .11, z], .008, .22, [.25, .5, .2], { sh: false }); ball([x, .24, z], .055, cols[i % 4], { sh: false }) }
        for (z = -L / 2; z < L / 2; z += .75) { box([-1.75, .35, z], [.07, .7, .1], [.82, .68, .48]) } box([-1.75, .48, 0], [.05, .08, L], [.75, .6, .4]);
      } else if (b === "forest") {
        for (i = 0; i < 34; i++) { side = i % 2 ? 1 : -1; tree(side * (2.1 + R() * 5), -L / 2 + .5 + (i >> 1) * L / 17, 3.4 + R() * 3.6, [.1, .32, .25], [.14, .4, .28]) }
        var mc = [[1, .4, .5], [.35, .9, 1], [.8, .5, 1], [1, .75, .35]]; for (i = 0; i < 14; i++) { spot(1.45, 2.6); var m = .1 + R() * .17, c = mc[i % 4]; cyl([x, m * .7, z], m * .24, m * 1.4, [.93, .89, .78]); add(G.sphere, [x, m * 1.4, z], [m, m * .65, m], { c: c, em: [c[0] * .5, c[1] * .5, c[2] * .5] }) }
      } else if (b === "beach") {
        add(G.plane, [13, .02, 0], [20, 1, L], { c: [.05, .25, .36], rough: .12, metal: .25, sh: false, water: 1, rim: 0 });
        for (i = 0; i < 40; i++) box([3 + Math.sin(i * 1.7) * .1, .03, -L / 2 + i * L / 40], [.12 + R() * .12, .01, .34], [1, .96, .92], { em: [.3, .25, .2], sh: false });
        [[-3.3, -6], [-4.6, -1], [-3.2, 4], [-5.4, 7]].forEach(function (p) { var px = p[0], y = 0; for (var i = 0; i < 9; i++) { cyl([px, y + .22, p[1]], .14 - i * .008, .48, i % 2 ? [.5, .34, .2] : [.56, .39, .23], null, [0, 0, -i * .028]); px += i * .016; y += .42 } for (var j = 0; j < 8; j++) { var an = j / 8 * 6.283, fc = [.14, .4 + (j % 2) * .12, .18]; add(G.sphere, [px + Math.cos(an) * .42, y + .24, p[1] + Math.sin(an) * .42], [.5, .035, .15], { c: fc, sway: .02 }, [0, -an, .22]); add(G.sphere, [px + Math.cos(an) * 1.08, y + .12, p[1] + Math.sin(an) * 1.08], [.45, .025, .1], { c: fc, sway: .045 }, [0, -an, -.55]) } });
        for (i = 0; i < 70; i++) { spot(1.4, 2.9); smooth([x, .025, z], [.07, .035, .06], i % 3 ? [1, .86, .8] : [1, .65, .55]) }
        for (i = 0; i < 8; i++) { x = -1.5 - R() * 2; z = -L / 2 + i * L / 8; ball([x, .12, z], .12 + R() * .1, [.55, .4, .34]) }
      } else if (b === "city") {
        var win = []; for (i = 0; i < 3; i++) win.push(r.tex(paintTex(128, 256, function (g, w, h) { g.fillStyle = ["#171430", "#1d1738", "#131a33"][i]; g.fillRect(0, 0, w, h); for (var y = 10; y < h - 8; y += 20) for (var x = 9; x < w - 14; x += 22) { var v = R(); g.fillStyle = v < .34 ? (v < .2 ? "#ffd87a" : v < .28 ? "#8fe3ff" : "#ff8fc0") : "#27234a"; g.fillRect(x, y, 13, 11) } })));
        for (i = 0; i < 12; i++) { side = i % 2 ? 1 : -1; var bh = 3.5 + R() * 6, bz = -L / 2 + 1.5 + (i >> 1) * 3; box([side * 4.4, bh / 2, bz], [2.6, bh, 2.7], [.1, .09, .2]); add(G.plane, [side * 3.09, bh / 2, bz], [2.6, 1, bh], { tex: win[i % 3], unlit: true, sh: false }, [Math.PI / 2, -side * Math.PI / 2, 0]); add(G.plane, [side * 4.4, bh / 2, bz + 1.36], [2.5, 1, bh], { tex: win[(i + 1) % 3], unlit: true, sh: false }, [Math.PI / 2, 0, 0]); var nc = [[1, .2, .6], [.2, .9, 1], [1, .75, .2]][i % 3]; box([side * 2.95, 1.8 + R(), bz], [.08, .16, 1.1], nc, { em: [nc[0] * 1.5, nc[1] * 1.5, nc[2] * 1.5], sh: false }) }
        [-6, 0, 6].forEach(function (lz, k) { var sd = k % 2 ? 1 : -1; cyl([sd * 1.7, 1.5, lz], .05, 3, [.16, .15, .22], { metal: .7, rough: .4 }); box([sd * 1.5, 3, lz], [.45, .07, .12], [.16, .15, .22]); lamp([sd * 1.3, 2.9, lz], .13, [1, .72, .35], 2.4) });
      } else if (b === "night") {
        for (i = 0; i < 24; i++) { side = i % 2 ? 1 : -1; tree(side * (2.4 + R() * 4), -L / 2 + .7 + (i >> 1) * L / 12, 2.6 + R() * 3, [.1, .18, .32], [.15, .25, .42]) }
        [-6, 0, 6].forEach(function (lz, k) { var sd = k % 2 ? 1 : -1; cyl([sd * 1.6, .65, lz], .045, 1.3, [.2, .15, .14]); lamp([sd * 1.6, 1.38, lz], .14, [1, .75, .35], 2.2); box([sd * 1.6, 1.55, lz], [.3, .07, .3], [.2, .15, .14]) });
        for (i = 0; i < 260; i++) { spot(1.4, 6); add(blade, [x, 0, z], [.02, .12 + R() * .16, .1], { c: [.24, .28, .55], sh: false, sway: .05 }, [0, R() * 6, 0]) }
      } else {
        var tor = G.lathe([[.7, 0], [.82, .14], [1, .19], [1.18, .1], [1.32, 0]], 32);
        for (i = 0; i < 8; i++) { spot(2, 6); var cr = .3 + R() * .8; add(tor, [x, 0, z], cr, { c: [.56, .53, .6], rough: .95 }) }
        for (i = 0; i < 46; i++) { spot(1.4, 6); var k = .08 + R() * R() * .5; add(stones[i % 2], [x, k * .3, z], [k, k * .7, k * .8], { c: [.5, .47, .55], rough: .9 }, [R(), R() * 6, 0]) }
        for (i = 0; i < 10; i++) { side = i % 2 ? 1 : -1; x = side * (1.55 + R() * .9); z = -L / 2 + (i >> 1) * L / 5 + 1; var cc = i % 3 ? [.45, .35, 1] : [.25, .9, 1]; for (j = 0; j < 4; j++) add(cone, [x + (j - 1.5) * .1, 0, z + (j % 2) * .1], [.08, .35 + R() * .55, .08], { c: cc, em: [cc[0] * .7, cc[1] * .7, cc[2] * .7], rough: .2 }, [(R() - .5) * .6, 0, (j - 1.5) * .25]) }
      }
      r.bake(items); var tile = r.stat; r.stat = []; items = [];

      var stone = b === "city" || b === "space" ? [.25, .22, .42] : [.5, .46, .5], glow = { day: [1, .8, .3], forest: [.4, 1, .6], beach: [1, .55, .4], city: [1, .3, .8], night: [.55, .6, 1], space: [.4, .85, 1] }[b];
      [-1, 1].forEach(function (s) { for (var i = 0; i < 9; i++) add(stones[i % 2], [s * 1.85, .25 + i * .42, 0], [.3 - i * .006, .27, .3], { c: stone, rough: .9 }, [0, i * 1.7, 0]); lamp([s * 1.85, 4.15, 0], .17, glow, 2.6) });
      for (i = 0; i <= 28; i++) { var an = i / 28 * Math.PI; lamp([Math.cos(an) * 1.85, 4.1 + Math.sin(an) * 1.5, 0], i % 2 ? .09 : .13, glow, 2.2) }
      r.bake(items); var gate = r.stat; r.stat = [];
      var live = []; for (i = 0; i < 24; i++) live.push({ kind: b === "city" ? "rain" : "fly", p: [(R() - .5) * 6, b === "city" ? R() * 7 : .4 + R() * 3.4, (R() - .5) * 12], k: R() * 9, c: glow });
      r.stat = far; // what the caller keeps: the sky, then the tile and the gate
      r.road = { far: far, tile: tile, gate: gate, glow: glow };
      r.lights = [];
      return live;
    }
    if (name === "night") {
      backdrop(skyCanvas(["#0b0a2a", "#231a55", "#4a3684"], function (g, w, h) { starfield(g, w, h, 420); orb(g, w * .34, h * .38, 22, "#fdf3c8", "rgba(255,240,190,.45)"); [[-7, -4, 5], [6, 5, 4], [-3, 7, 3]].forEach(function (c) { g.fillStyle = "rgba(190,170,140,.28)"; g.beginPath(); g.arc(w * .34 + c[0], h * .38 + c[1], c[2], 0, 7); g.fill() }); skyDetail(g, w, h, { seed: 3, cloud: [130, 120, 220, .55], ridges: [["#2c2462", .6, .07]] }) }));
      ground(noisy("#2a2852", ["#33315f", "#252347", "#3b3a70"], 1400, 2), 9); hills([.13, .11, .28], [.19, .15, .36]);
      tree(-2.9, -4, 3.6, [.12, .2, .34], [.15, .25, .4]); tree(3.3, -6, 4.6, [.1, .17, .3], [.13, .22, .37]); tree(2.4, -2.6, 1.9, [.13, .22, .36], [.17, .28, .44]); tree(-5, -10, 5, [.09, .14, .27], [.11, .18, .32]);
      tufts(60, [.2, .24, .48], -8, 1.5, 9); rocks(9, [.24, .22, .42], -7, 0, 8, .3);
      cyl([-1.9, .65, -1.6], .045, 1.3, [.2, .15, .14]); lamp([-1.9, 1.38, -1.6], .14, [1, .75, .35], 2.2); box([-1.9, 1.55, -1.6], [.3, .07, .3], [.2, .15, .14]);
      for (var i = 0; i < 16; i++) live.push({ kind: "fly", p: [(R() - .5) * 7, .5 + R() * 2.6, -1 - R() * 6], k: R() * 9, c: [1, .9, .45] });
    } else if (name === "day") {
      backdrop(skyCanvas(["#3f8fe0", "#8cc8f5", "#dcf1fd"], function (g, w, h) { orb(g, w * .68, h * .36, 20, "#fffbe6", "rgba(255,246,200,.8)"); skyDetail(g, w, h, { seed: 8, cloud: [255, 255, 255, 1], ridges: [["#9fc3dc", .6, .08], ["#86b59c", .625, .055]] }) }));
      ground(noisy("#6fae4a", ["#7cbc52", "#649f41", "#8ccb60", "#5c933b"], 2200, 2), 10); hills([.42, .66, .34], [.52, .74, .48]);
      round(-3, -4.5, 3.4, [.3, .58, .24]); round(3.4, -7, 4.2, [.38, .64, .22]); round(-5.4, -11, 4.4, [.27, .52, .28]); round(2.6, -2.8, 1.7, [.44, .68, .24]);
      tufts(90, [.36, .62, .2], -8, 1.6, 9); flowers(48); rocks(8, [.62, .6, .56], -7, 0, 9, .28);
      for (i = 0; i < 9; i++) box([-4.6 + i * .5, .35, -5.6], [.09, .7, .06], [.82, .68, .48]); box([-2.6, .48, -5.6], [4.4, .08, .05], [.75, .6, .4]);
      for (i = 0; i < 6; i++) live.push({ kind: "butter", p: [(R() - .5) * 5, .8 + R() * 1.8, -1.5 - R() * 3], k: R() * 9, c: [[1, .6, .2], [.6, .7, 1], [1, .5, .7]][i % 3] });
    } else if (name === "room") {
      var wall = paintTex(512, 512, function (g, w, h) { var q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, "#8a5a48"); q.addColorStop(1, "#b9805f"); g.fillStyle = q; g.fillRect(0, 0, w, h); g.fillStyle = "rgba(255,235,210,.06)"; for (var x = 0; x < w; x += 34) g.fillRect(x, 0, 13, h) });
      add(G.plane, [0, 7, -5.2], [20, 1, 14], { tex: r.tex(wall), c: [1, 1, 1], rough: .95 }, [Math.PI / 2, 0, 0]);
      var wood = paintTex(256, 256, function (g, w, h) { for (var i = 0; i < 8; i++) { g.fillStyle = ["#a86f42", "#9a633a", "#b57b4b", "#93592f"][i % 4]; g.fillRect(i * 32, 0, 32, h); g.fillStyle = "rgba(60,30,10,.5)"; g.fillRect(i * 32, 0, 2, h); g.fillRect(i * 32, (i * 71) % h, 32, 2); g.fillStyle = "rgba(255,220,180,.09)"; for (var j = 0; j < 6; j++) g.fillRect(i * 32 + 4 + j * 4, 0, 1, h) } });
      add(G.plane, [0, 0, 0], [20, 1, 11], { tex: r.tex(wood, true), uvs: [5, 2.4], c: [1, 1, 1], rough: .45 });
      cyl([0, .012, -.3], 1.9, .024, [.55, .2, .24], { sh: false }); cyl([0, .022, -.3], 1.5, .03, [.86, .66, .4], { sh: false }); cyl([0, .032, -.3], 1.15, .034, [.3, .38, .5], { sh: false });
      var view = skyCanvas(["#10194a", "#3b3a8a", "#8a63a8"], function (g, w, h) { starfield(g, w, h, 500) });
      var wt = paintTex(256, 256, function (g, w, h) { var q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, "#151d52"); q.addColorStop(1, "#7a5aa4"); g.fillStyle = q; g.fillRect(0, 0, w, h); orb(g, w * .66, h * .3, 22, "#fdf3c8", "rgba(255,240,190,.4)"); g.fillStyle = "#201a3c"; for (var x = 0; x < w; x += 30) g.fillRect(x, h - 30 - (x * 7 % 40), 27, 90) });
      add(G.plane, [-1.35, 3.5, -5.12], [1.9, 1, 2.3], { tex: r.tex(wt), unlit: true, sh: false }, [Math.PI / 2, 0, 0]);
      [[-2.38, 3.5, .14, 2.55], [-.32, 3.5, .14, 2.55], [-1.35, 3.5, .07, 2.4], [-1.35, 4.72, 2.2, .14], [-1.35, 2.28, 2.3, .16], [-1.35, 3.55, 2, .07]].forEach(function (f) { box([f[0], f[1], -5.02], [f[2], f[3], .14], [.93, .86, .74]) });
      box([-2.55, 3.5, -4.85], [.42, 2.9, .18], [.62, .18, .22]); box([-.15, 3.5, -4.85], [.42, 2.9, .18], [.62, .18, .22]);
      var cols = [[.8, .3, .28], [.25, .45, .62], [.9, .66, .25], [.35, .58, .38], [.55, .35, .58], [.92, .9, .84]];
      [2.35, 3.45].forEach(function (y, row) { box([1.55, y, -4.95], [2.1, .09, .45], [.45, .27, .16]); var x = .65; for (var i = 0; x < 2.4; i++) { var bw = .09 + R() * .09, bh = .45 + R() * .3; if (i === 6) { x += .25; continue } box([x + bw / 2, y + .05 + bh / 2, -4.95], [bw, bh, .3], cols[(i + row * 2) % 6], null, [0, 0, i % 7 === 5 ? -.18 : 0]); x += bw + .015 } });
      box([2.45, .55, -3.9], [1.3, 1.1, .8], [.5, .3, .18]); [.3, .8].forEach(function (y) { box([2.45, y, -3.48], [1.1, .38, .04], [.62, .4, .25]); ball([2.45, y, -3.43], .045, [.95, .8, .45], { metal: .8, rough: .3 }) });
      cyl([2.2, 1.14, -3.8], .2, .08, [.3, .22, .2]); cyl([2.2, 1.45, -3.8], .03, .6, [.3, .22, .2]); add(cone, [2.2, 1.66, -3.8], [.4, .46, .4], { c: [1, .82, .52], em: [.9, .55, .22], sh: false }); lamp([2.2, 1.72, -3.8], .1, [1, .85, .55], 2);
      cyl([-2.5, .34, -3.2], .34, .68, [.72, .4, .26]); for (i = 0; i < 16; i++) { var a = i * 2.4, rr = .12 + R() * .4; smooth([-2.5 + Math.cos(a) * rr, .85 + R() * 1.1, -3.2 + Math.sin(a) * rr], [.17, .28, .07], [.2 + R() * .12, .5 + R() * .15, .26]) }
      [[1.9, .2, -1.8, [.25, .5, .75]], [2.25, .14, -1.3, [.9, .65, .2]], [1.75, .12, -1.05, [.8, .3, .3]]].forEach(function (b) { box([b[0], b[1], b[2]], [b[1] * 2, b[1] * 2, b[1] * 2], b[3], null, [0, b[0] * 2, 0]) });
      for (i = 0; i < 11; i++) { var lx = -3 + i * .6, ly = 5.45 - Math.sin(i / 10 * Math.PI) * .45; lamp([lx, ly, -4.9], .06, [[1, .7, .3], [1, .45, .5], [.5, .8, 1]][i % 3], 1.8) }
      for (i = 0; i < 22; i++) live.push({ kind: "dust", p: [(R() - .5) * 5, .4 + R() * 3.5, -1 - R() * 3], k: R() * 9, c: [1, .9, .7] });
    } else if (name === "forest") {
      backdrop(skyCanvas(["#0c2b33", "#2c6a5e", "#8fc79a"], function (g, w, h) { for (var i = 0; i < 6; i++) { g.save(); g.translate(w * (.2 + i * .13), h * .28); g.rotate(.22); var q = g.createLinearGradient(0, 0, 0, h * .4); q.addColorStop(0, "rgba(240,255,200,.22)"); q.addColorStop(1, "rgba(240,255,200,0)"); g.fillStyle = q; g.fillRect(0, 0, 14 + i % 3 * 12, h * .42); g.restore() } skyDetail(g, w, h, { seed: 5, cloud: [170, 220, 190, .4], ridges: [["#2f6a5c", .58, .1], ["#1d4c44", .615, .08]] }) }));
      ground(noisy("#27502f", ["#2f6038", "#1f4327", "#3a7040", "#4a5a2c"], 2200, 2.4), 10);
      for (i = 0; i < 26; i++) { var z = -5 - R() * 18, x = (R() - .5) * 18; if (Math.abs(x) < 1.6 && z > -9) continue; tree(x, z, 4 + R() * 4.5, [.1, .32, .25], [.14, .4, .28]) }
      [[-2.6, -2.2, .34], [2.9, -3.6, .42]].forEach(function (t) { cyl([t[0], 2.6, t[1]], t[2], 5.4, [.3, .2, .13]); for (var i = 0; i < 5; i++) ball([t[0] + Math.cos(i * 1.3) * t[2] * 1.5, .1, t[1] + Math.sin(i * 1.3) * t[2] * 1.5], [t[2] * .8, t[2] * .5, t[2] * .8], [.27, .18, .11]) });
      [[-1.7, -.9, .26, [1, .4, .5]], [-2.05, -.5, .15, [1, .4, .5]], [1.75, -1.3, .3, [.35, .9, 1]], [2.15, -.8, .17, [.35, .9, 1]], [1.2, -3.2, .22, [.8, .5, 1]], [-1.3, -4, .25, [1, .75, .35]]].forEach(function (m) { cyl([m[0], m[2] * .7, m[1]], m[2] * .24, m[2] * 1.4, [.93, .89, .78]); add(G.sphere, [m[0], m[2] * 1.4, m[1]], [m[2], m[2] * .65, m[2]], { c: m[3], em: [m[3][0] * .5, m[3][1] * .5, m[3][2] * .5] }); for (var j = 0; j < 4; j++) ball([m[0] + Math.cos(j * 1.7) * m[2] * .55, m[2] * 1.82, m[1] + Math.sin(j * 1.7) * m[2] * .55], m[2] * .11, [1, 1, .95], { em: [.6, .6, .5], sh: false }) });
      tufts(100, [.28, .56, .24], -8, 1.6, 9); rocks(12, [.3, .4, .34], -7, 0, 8, .34);
      for (i = 0; i < 16; i++) { var fx = (R() < .5 ? -1 : 1) * (1.3 + R() * 2.8), fz = -5 + R() * 5.6; for (var fj = 0; fj < 9; fj++) add(blade, [fx, relief(fx, fz), fz], [.07, .35 + R() * .3, .55], { c: [.14, .45 + R() * .15, .2], sh: false, sway: .04 }, [.35, fj * .7, 0]) }
      for (i = 0; i < 30; i++) live.push({ kind: "fly", p: [(R() - .5) * 6, .4 + R() * 3.4, -.8 - R() * 6], k: R() * 9, c: [.85, 1, .45] });
    } else if (name === "city") {
      backdrop(skyCanvas(["#0d0b28", "#2a1c4f", "#7a3b72"], function (g, w, h) { starfield(g, w, h, 80); orb(g, w * .68, h * .37, 16, "#f4e9ff", "rgba(210,160,255,.4)"); skyDetail(g, w, h, { seed: 30, cloud: [190, 90, 170, .6] }); for (var x = 0; x < w; x += 14) { var bh = 30 + vnoise(x * .11, 4) * 90; g.fillStyle = "#2b1c47"; g.fillRect(x, h * .62 - bh, 13, bh + h); g.fillStyle = "rgba(255,200,120,.55)"; for (var yy = h * .62 - bh + 5; yy < h * .61; yy += 9) if (vnoise(x, yy) > .66) g.fillRect(x + 4, yy, 3, 3) } }));
      ground(noisy("#1c1a2c", ["#232136", "#171524", "#2c2942"], 1600, 1.6), 9, { rough: .14, metal: .35 });
      var win = []; for (i = 0; i < 3; i++) win.push(paintTex(128, 256, function (g, w, h) { g.fillStyle = ["#171430", "#1d1738", "#131a33"][i]; g.fillRect(0, 0, w, h); for (var y = 10; y < h - 8; y += 20) for (var x = 9; x < w - 14; x += 22) { var v = R(); g.fillStyle = v < .34 ? (v < .2 ? "#ffd87a" : v < .28 ? "#8fe3ff" : "#ff8fc0") : "#27234a"; g.fillRect(x, y, 13, 11) } }));
      [[-3.5, -6, 2.2, 6], [3.6, -7, 2.4, 7.6], [-5.6, -11, 2.8, 10], [5.8, -12, 2.6, 8.8], [-1.9, -15, 2.4, 7], [1.3, -18, 2.8, 11.5], [-4.4, -22, 3, 14], [5, -23, 3.2, 12], [0, -28, 4, 9]].forEach(function (b, k) { var t = r.tex(win[k % 3]); box([b[0], b[3] / 2, b[1] - .7], [b[2], b[3], 1.4], [.1, .09, .2]); add(G.plane, [b[0], b[3] / 2, b[1] + .02], [b[2], 1, b[3]], { tex: t, unlit: true, sh: false }, [Math.PI / 2, 0, 0]); box([b[0], b[3] + .06, b[1] - .7], [b[2] + .14, .12, 1.54], [.23, .19, .38]) });
      [[-2.1, -2.4, [1, .72, .35]], [2.3, -4.6, [1, .72, .35]]].forEach(function (l) { cyl([l[0], 1.5, l[1]], .05, 3, [.16, .15, .22], { metal: .7, rough: .4 }); box([l[0] + (l[0] < 0 ? .18 : -.18), 3, l[1]], [.45, .07, .12], [.16, .15, .22]); lamp([l[0] + (l[0] < 0 ? .36 : -.36), 2.9, l[1]], .13, l[2], 2.4); add(G.cyl, [l[0], .006, l[1]], [1, .01, 1], { c: l[2], em: [.22, .13, .05], a: .34, sh: false }) });
      box([-2.35, 1.9, -5.2], [.12, 1.3, .12], [1, .2, .6], { em: [1.6, .2, .9] }); box([2.35, 2.5, -6.2], [1, .14, .1], [.2, .9, 1], { em: [.2, 1.3, 1.6] }); box([2.35, 2.2, -6.2], [.7, .1, .1], [.2, .9, 1], { em: [.2, 1.3, 1.6] });
      cyl([2.15, .24, -1.5], .13, .48, [.75, .2, .24], { rough: .35 }); smooth([2.15, .5, -1.5], .14, [.75, .2, .24], { rough: .35 }); box([-2.5, .28, -1.2], [.8, .1, .3], [.45, .3, .2]); box([-2.5, .52, -1.34], [.8, .26, .06], [.45, .3, .2]); [-.3, .3].forEach(function (d) { box([-2.5 + d, .12, -1.2], [.06, .24, .26], [.15, .14, .2]) });
      for (i = 0; i < 110; i++) live.push({ kind: "rain", p: [(R() - .5) * 8, R() * 7, 1.5 - R() * 8], k: R(), c: [.6, .7, 1] });
    } else if (name === "beach") {
      backdrop(skyCanvas(["#39357c", "#b1568a", "#ff9d6a", "#ffd59a"], function (g, w, h) { orb(g, w * .5, h * .585, 40, "#fff1c4", "rgba(255,205,130,.75)"); skyDetail(g, w, h, { seed: 21, cloud: [255, 150, 150, .9] }) }));
      add(G.plane, [0, 0, 1], [40, 1, 12], { tex: r.tex(noisy("#e9bd83", ["#f3cb93", "#d9aa72", "#fbdba8", "#cf9c66"], 3200, 1.2), true), uvs: [9, 3], c: [1, 1, 1], rough: .95 });
      add(G.plane, [0, -.02, -23], [70, 1, 36], { c: [.05, .22, .32], rough: .12, metal: .25, sh: false, water: 1, rim: 0 });
      for (i = 0; i < 3; i++) live.push({ kind: "wave", p: [0, .02, -5.15 - i * .5], k: i, c: [1, .92, .86] });
      [[-3, -3.2, 1], [3.5, -4.4, -1]].forEach(function (p) { var x = p[0], y = 0; for (var i = 0; i < 9; i++) { cyl([x, y + .22, p[1]], .14 - i * .008, .48, i % 2 ? [.5, .34, .2] : [.56, .39, .23], null, [0, 0, -p[2] * i * .028]); x += p[2] * i * .016; y += .42 } for (var j = 0; j < 8; j++) { var a = j / 8 * 6.283; var fc = [.14, .4 + (j % 2) * .12, .18]; add(G.sphere, [x + Math.cos(a) * .42, y + .24, p[1] + Math.sin(a) * .42], [.5, .035, .15], { c: fc, rough: .8, sway: .02 }, [0, -a, .22]); add(G.sphere, [x + Math.cos(a) * 1.08, y + .12, p[1] + Math.sin(a) * 1.08], [.45, .025, .1], { c: fc, rough: .8, sway: .045 }, [0, -a, -.55]) } for (j = 0; j < 3; j++) smooth([x + (j - 1) * .16, y - .05, p[1] + .14], .12, [.42, .27, .12]) });
      rocks(8, [.55, .4, .34], -4.5, -.5, 8, .26); for (i = 0; i < 22; i++) { var sx = (R() - .5) * 6, sz = -3.5 + R() * 5; if (Math.abs(sx) < 1.1 && sz > -.8) continue; smooth([sx, .025, sz], [.07, .035, .06], i % 3 ? [1, .86, .8] : [1, .65, .55]) }
      smooth([1.85, .3, -1.3], .3, [.93, .3, .28], { rough: .3 }); smooth([1.85, .3, -1.3], [.305, .09, .305], [1, .96, .9], { rough: .3 });
    } else { // space
      backdrop(skyCanvas(["#01010a", "#08061c", "#1a0f38"], function (g, w, h) { [[.25, .42, "rgba(120,80,255,.35)"], [.8, .52, "rgba(40,190,220,.25)"], [.55, .34, "rgba(255,90,170,.18)"]].forEach(function (n) { var q = g.createRadialGradient(w * n[0], h * n[1], 0, w * n[0], h * n[1], w * .5); q.addColorStop(0, n[2]); q.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = q; g.fillRect(0, 0, w, h) }); starfield(g, w, h, 900) }));
      ground(noisy("#77737f", ["#85818d", "#696571", "#96929e", "#5c5865"], 2400, 2), 9);
      [[-2.6, -2.5, .8], [2.7, -1.4, .5], [1.5, -6, 1.5], [-3.8, -8, 2], [3.9, -11, 2.3], [-1.6, -.2, .25]].forEach(function (c) { var tor = r.ring || (r.ring = G.lathe([[.7, 0], [.82, .14], [1, .19], [1.18, .1], [1.32, 0]], 40)); add(tor, [c[0], 0, c[1]], c[2], { c: [.56, .53, .6], rough: .95 }); cyl([c[0], .004, c[1]], c[2] * .72, .008, [.28, .26, .32], { sh: false }) });
      rocks(30, [.5, .47, .55], -12, 1, 11, .34);
      var band = paintTex(256, 128, function (g, w, h) { ["#e9915c", "#f3b47a", "#c9684e", "#f6d3a0", "#d97c55", "#f0a86e", "#b85a4a"].forEach(function (c, i) { g.fillStyle = c; g.fillRect(0, i * h / 7, w, h / 7 + 1) }) });
      add(G.sphere, [2.9, 9, -22], 2, { tex: r.tex(band), c: [1, 1, 1], rough: .9, sh: false }); add(r.disc || (r.disc = G.lathe([[2.5, 0], [3.7, 0]], 60)), [2.9, 9, -22], 1, { c: [.95, .84, .66], em: [.25, .2, .14], sh: false }, [.34, 0, -.32]);
      smooth([-5, 12, -30], 1, [.45, .65, 1], { em: [.05, .1, .25], sh: false });
      cyl([-2.1, .9, -3.6], .03, 1.8, [.85, .85, .9], { metal: .8, rough: .3 }); box([-1.68, 1.55, -3.6], [.8, .48, .03], [.43, .3, 1], { em: [.1, .06, .3] });
      for (i = 0; i < 2; i++) live.push({ kind: "star", p: [0, 0, -20], k: i * 3.7, c: [1, 1, 1] });
    }
    r.lights = ({
      night: [{ p: [-1.9, 1.4, -1.5], c: [3.4, 2.0, .7] }, { p: [2.6, 2.5, -3], c: [.5, .7, 1.8] }],
      day: [],
      room: [{ p: [2.2, 1.75, -3.6], c: [3.6, 2.2, .9] }, { p: [-1.35, 3.4, -4.4], c: [.8, .9, 2.0] }, { p: [0, 5, -3], c: [1.6, 1.1, .7] }],
      forest: [{ p: [-1.7, .7, -.8], c: [2.0, .7, .9] }, { p: [1.75, .75, -1.2], c: [.6, 1.7, 2.0] }, { p: [1.2, .8, -3.1], c: [1.3, .8, 2.0] }],
      city: [{ p: [-1.75, 2.8, -2.3], c: [4.0, 2.4, 1.0] }, { p: [1.95, 2.8, -4.5], c: [4.0, 2.4, 1.0] }, { p: [-2.3, 1.9, -4.9], c: [3.2, .4, 1.8] }, { p: [2.3, 2.4, -5.8], c: [.4, 2.2, 3.0] }],
      beach: [{ p: [0, 1.2, -6], c: [3.0, 1.4, .6] }],
      space: [{ p: [-1.6, 1.4, -3.4], c: [.9, .6, 2.6] }] })[name] || [];
    r.bake(items);
    return live;
  }
  function moving(r, live, t, at0) {
    var G = r.geo, M = r.M;
    function put(geo, p, s, mat, rot) { r.draw(geo, M.trs(at0 ? [p[0], p[1], p[2] + at0] : p, rot || null, s), mat) }
    live.forEach(function (o) {
      var p = o.p, k = o.k, c = o.c;
      if (o.kind === "fly") { var a = .35 + .65 * Math.max(0, Math.sin(t * 2.2 + k * 3)); put(G.sphereLo, [p[0] + Math.sin(t * .5 + k) * .5, p[1] + Math.sin(t * .9 + k * 2) * .25, p[2] + Math.cos(t * .4 + k) * .3], .028 + a * .012, { c: c, em: [c[0] * a * 2, c[1] * a * 2, c[2] * a * 2], sh: false }) }
      else if (o.kind === "dust") put(G.sphereLo, [p[0] + Math.sin(t * .2 + k) * .3, p[1] + Math.sin(t * .3 + k * 2) * .2, p[2]], .012, { c: c, em: [.7, .55, .35], a: .7, sh: false });
      else if (o.kind === "butter") { var x = p[0] + Math.sin(t * .45 + k) * 1.3, y = p[1] + Math.sin(t * 1.3 + k * 2) * .35, z = p[2] + Math.cos(t * .4 + k) * .6, f = Math.sin(t * 13 + k) * .9;[-1, 1].forEach(function (s) { put(G.sphereLo, [x + s * .06 * Math.cos(f), y + Math.abs(Math.sin(f)) * .05, z], [.075, .012, .055], { c: c, em: [c[0] * .25, c[1] * .25, c[2] * .25], sh: false }, [0, 0, s * f]) }) }
      else if (o.kind === "rain") { var fall = ((p[1] - t * (6 + k * 3)) % 7 + 7) % 7; put(G.box, [p[0] - fall * .08, fall, p[2]], [.008, .24, .008], { c: c, em: [.3, .36, .6], a: .42, sh: false }, [0, 0, -.08]) }
      else if (o.kind === "wave") { var ph = Math.sin(t * .9 - k * .7); put(G.box, [Math.sin(t * .25 + k * 2.3) * (1 + k * .25), .015, p[2] + ph * .35], [3 + (k % 4) * 2.2, .03, .06 + (k < 2 ? .12 : .02)], { c: c, em: [.3, .22, .18], a: k < 2 ? .85 : .45, sh: false }) }
      else if (o.kind === "star") { var u = ((t + k) % 7) / .9; if (u < 1) put(G.box, [4 - u * 9, 12 - u * 4 + k * .4, p[2]], [1.3 * Math.sin(u * Math.PI), .03, .03], { c: c, em: [1.6, 1.6, 2], sh: false }, [0, 0, .42]) }
    });
  }
  function drop3d() { var q = S && S.gl; if (!q) return; S.gl = null; try { var x = q.r.gl.getExtension("WEBGL_lose_context"); x && x.loseContext() } catch (e) { } q.wrap.remove() }
  function world3d(g, w, h, t, name) { // returns false when 3D is not possible, so the flat painting is used instead
    var base = name.replace('road:', ''); if (!W.G3D || !LOOKS[base] || S.no3d) return false;
    try {
      var q = S.gl;
      if (!q) {
        var wrap = el("div"); wrap.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%;opacity:0;pointer-events:none;z-index:-1;overflow:hidden"; ov.appendChild(wrap);
        var r = W.G3D.create(wrap, { height: function () { return cv.clientHeight || 700 }, dpr: Math.min(1.5, W.devicePixelRatio || 1), shadow: 1024, shadowR: 7 });
        if (!r) { wrap.remove(); S.no3d = true; return false }
        q = S.gl = { r: r, wrap: wrap, made: {} }; r.far = 140;
      }
      var R = q.r, look = LOOKS[base], road = name !== base, D0 = road && S.j ? S.j.D : 0;
      if (q.name !== name) {
        if (!q.made[name]) { R.stat = []; var live = buildWorld(R, name); q.made[name] = { stat: R.stat, live: live, lights: R.lights, road: road ? R.road : null } }
        q.name = name; R.stat = q.made[name].stat; R.lights = q.made[name].lights; R.sun = { day: [.5, .25, -1], beach: [0, .1, -1], night: [-.25, .25, -1], forest: [-.3, .5, -1], space: [-.8, .5, -.5] }[name] || [0, .3, -1]; R.sun = { day: [.5, .25, -1], beach: [0, .1, -1], night: [-.25, .25, -1], space: [-.8, .5, -.5] }[base] || R.sun; R.bg = look.bg; R.fogD = look.fog; R.light.dir = R.V.nrm(look.dir); R.light.col = look.col; R.light.sky = look.sky; R.light.gnd = look.gnd;
      }
      var d = 9, fov = .9, floor = Math.min(h * .77, S.floor || h) / h;
      q.ty = q.ty == null ? 2 : q.ty; var ty = (2 * floor - 1) * d * Math.tan(fov / 2) + .1; q.ty += (ty - q.ty) * .1;
      var c = R.cam; c.fov = fov; c.d = d; c.pitch = .09; c.yaw = Math.sin(t * .17) * .045 + (S.x - .5) * .22; c.t = [(S.x - .5) * .5, q.ty, D0];
      var now = performance.now(); q.avg = (q.avg || 16) * .95 + Math.min(100, now - (q.last || now - 16)) * .05; q.last = now; q.n = (q.n || 0) + 1;
      var every = q.avg > 45 ? 3 : q.avg > 27 ? 2 : 1;
      if (q.n % every === 0 || q.drawn !== name || !q.copy) {
        R.time = t; var made = q.made[name], rd = made.road;
        if (rd) { // lay the sky, the tiles around the traveller and the two gates
          var M = R.M, list = [], k = Math.round(D0 / TL), put = function (src, z) { var m = M.T(0, 0, z); for (var i = 0; i < src.length; i++) list.push([src[i][0], m, src[i][2]]) };
          put(rd.far, D0); for (var n = -2; n <= 1; n++) put(rd.tile, (k + n) * TL);
          if (S.j) { put(rd.gate, S.j.G); if (S.j.n > 0) put(rd.gate, S.j.G - LEG) }
          R.stat = list;
          var near = Math.round(D0 / 6) * 6; R.lights = base === 'city' || base === 'night' ? [-6, 0, 6].map(function (dz) { var z = near + dz, ph = ((z % TL) + TL) % TL, sd = Math.round(ph / 6) % 3 === 1 ? 1 : -1; return { p: [sd * 1.5, base === 'city' ? 2.8 : 1.4, z], c: [3.4, 2.0, .8] } }) : [];
          if (S.j) R.lights.push({ p: [0, 4.6, S.j.n > 0 ? S.j.G - LEG : S.j.G], c: [rd.glow[0] * 4, rd.glow[1] * 4, rd.glow[2] * 4] });
        }
        R.begin(); moving(R, made.live, t, D0); R.end();
        var cp = q.copy || (q.copy = mk(2, 2)); if (cp.width !== R.cv.width || cp.height !== R.cv.height) { cp.width = R.cv.width; cp.height = R.cv.height }
        cp.getContext("2d").drawImage(R.cv, 0, 0); q.drawn = name;
      }
      g.drawImage(q.copy, 0, 0, w, h); return true;
    } catch (e) { console.warn("[alive] 3d", e); S.no3d = true; return false }
  }

  /* ───────── the stage ───────── */
  var THEMES = {
    night: { sky: ["#171140", "#3b2a78"], ground: "#1c1838", hill: "#271f55", dot: "#fff" },
    day: { sky: ["#7fd0ff", "#e8f8ff"], ground: "#6bbf59", hill: "#93d77f", dot: "#ffffff" },
    paper: { sky: ["#fbf6ea", "#f3ead6"], ground: "#eadfc4", hill: "#eee5cd", dot: "#c9b98f" }
  };
  var STARS = []; for (var k = 0; k < 46; k++) STARS.push([(k * 73 % 101) / 101, (k * 37 % 97) / 97, k % 3 + 1]);
  function sky(g, w, h, a) { var gr = g.createLinearGradient(0, 0, 0, h); a.forEach(function (c, i) { gr.addColorStop(i / (a.length - 1), c) }); g.fillStyle = gr; g.fillRect(0, 0, w, h) }
  function glow(g, x, y, r, c) { var q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, c); q.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2) }
  var WORLDS = {
    city: function (g, w, h, t) {
      sky(g, w, h, ["#0a0d24", "#27214f", "#a3476a"]); glow(g, w * .75, h * .18, w * .5, "rgba(255,190,150,.28)");
      [[.52, "#1b1838", .13, 6], [.62, "#100e24", .19, 17]].forEach(function (l, k) {
        for (var i = 0; i < 9; i++) { var bw = w / 8, x = ((i * bw - (t * (6 + k * 8)) % bw)), id = Math.floor(t * (6 + k * 8) / bw) + i, bh = h * (l[2] * .5 + ((id * l[3]) % 7) / 7 * l[2]); g.fillStyle = l[1]; g.fillRect(x, h * .74 - bh, bw - 4, bh + h * .02);
          g.fillStyle = "rgba(255,214,120," + (.35 + k * .3) + ")"; for (var r = 0; r < 9; r++) for (var c = 0; c < 3; c++) if ((id * 7 + r * 5 + c * 3 + k) % 6 === 0) g.fillRect(x + 10 + c * bw * .27, h * .74 - bh + 14 + r * h * .022, bw * .12, h * .009) } });
      sky2(g, w, h * .74, h * .26, "#1d1830", "#07060f"); for (var j = 0; j < 7; j++) { g.fillStyle = "rgba(255," + (120 + j * 18) + ",170,.13)"; g.fillRect(w * (j * .15 + .02) + Math.sin(t * 2 + j) * 6, h * .76, w * .03, h * .2) }
    },
    beach: function (g, w, h, t) {
      sky(g, w, h, ["#2b2a6b", "#c8567a", "#ffb36b", "#ffe3a3"]); glow(g, w * .5, h * .5, w * .7, "rgba(255,230,170,.55)"); g.fillStyle = "#fff1c4"; g.beginPath(); g.arc(w * .5, h * .5, w * .15, 0, 7); g.fill();
      sky2(g, w, h * .55, h * .2, "#3d5c9c", "#1d3566");
      for (var i = 0; i < 26; i++) { var y = h * (.56 + i * .0068), ww = w * (.05 + (i % 5) * .03); g.fillStyle = "rgba(255,220,160," + (.55 - i * .017) + ")"; g.fillRect(w * .5 - ww / 2 + Math.sin(t * 1.6 + i * 2.1) * w * .06, y, ww, h * .0025) }
      sky2(g, w, h * .73, h * .27, "#f0c98a", "#b98552"); g.strokeStyle = "rgba(255,255,255,.75)"; g.lineWidth = w * .008; g.beginPath(); for (var x = 0; x <= w; x += w / 24) g.lineTo(x, h * .735 + Math.sin(x / w * 9 + t * 1.8) * h * .006 + Math.sin(t * .8) * h * .005); g.stroke();
    },
    space: function (g, w, h, t) {
      sky(g, w, h, ["#030310", "#0d0a2a", "#1c0f3d"]); glow(g, w * .15, h * .3, w * .8, "rgba(120,80,255,.28)"); glow(g, w * .9, h * .55, w * .7, "rgba(40,190,220,.2)");
      for (var i = 0; i < 110; i++) { var d = i % 3 + 1, x = ((i * 137) % 997 / 997 * w + t * d * 5) % w, y = (i * 251) % 991 / 991 * h * .75; g.fillStyle = "rgba(255,255,255," + (.3 + .6 * Math.abs(Math.sin(t * d + i))) + ")"; g.fillRect(x, y, d * w / 620, d * w / 620) }
      g.save(); g.translate(w * .76, h * .2); g.fillStyle = "#e08a5b"; g.beginPath(); g.arc(0, 0, w * .11, 0, 7); g.fill(); g.strokeStyle = "rgba(255,224,180,.8)"; g.lineWidth = w * .012; g.rotate(-.35); g.beginPath(); g.ellipse(0, 0, w * .19, w * .045, 0, 0, 7); g.stroke(); g.restore();
      g.fillStyle = "#6b6785"; g.beginPath(); g.ellipse(w / 2, h * 1.03, w * 1.05, h * .31, 0, 0, 7); g.fill(); g.fillStyle = "rgba(20,16,40,.3)"; [[.2, .83, .08], [.72, .79, .05], [.55, .9, .1]].forEach(function (c) { g.beginPath(); g.ellipse(w * c[0], h * c[1], w * c[2], w * c[2] * .35, 0, 0, 7); g.fill() });
    },
    forest: function (g, w, h, t) {
      sky(g, w, h, ["#123b3a", "#4f9d7a", "#d9f0b0"]); glow(g, w * .3, h * .2, w * .8, "rgba(255,250,200,.35)");
      [["#3f7d63", .62, .09, 9], ["#24584a", .68, .14, 7], ["#153a32", .74, .2, 4]].forEach(function (l, k) { g.fillStyle = l[0]; for (var i = 0; i <= l[3]; i++) { var x = w * i / l[3] + (k % 2 ? w * .06 : 0), th = h * l[2] * (1 + (i * 3 % 4) * .12), sw = Math.sin(t * .9 + i + k) * w * .008; if (k === 2 && i > 0 && i < l[3]) continue; for (var j = 0; j < 3; j++) { g.beginPath(); g.moveTo(x + sw * (1 - j * .3), h * l[1] - th * (1 + j * .28)); g.lineTo(x - th * .28 * (1 - j * .15), h * l[1] - th * j * .3); g.lineTo(x + th * .28 * (1 - j * .15), h * l[1] - th * j * .3); g.fill() } } g.fillRect(0, h * l[1], w, h) });
      sky2(g, w, h * .75, h * .25, "#3c6b3e", "#1c3a25");
      for (var f = 0; f < 22; f++) { var fx = ((f * 83) % 101 / 101 * w + Math.sin(t * .7 + f) * w * .05), fy = h * (.35 + (f * 47 % 53) / 53 * .5) + Math.sin(t + f * 2) * h * .015, a = Math.max(0, Math.sin(t * 2 + f * 1.7)); glow(g, fx, fy, w * .025, "rgba(255,240,140," + a * .9 + ")") }
    }
  };
  function sky2(g, w, y, hh, a, b) { var gr = g.createLinearGradient(0, y, 0, y + hh); gr.addColorStop(0, a); gr.addColorStop(1, b); g.fillStyle = gr; g.fillRect(0, y, w, hh) }
  var SCENES = ["night", "room", "forest", "city", "beach", "space", "day"];
  var REAL = {
    night: "a quiet moonlit garden on a hill at night, lanterns, stars", room: "a cozy child bedroom with wooden floor, window at night, bookshelf, warm lamp", forest: "an enchanted forest clearing with sun rays and glowing mushrooms", city: "a rainy city street at night with neon reflections", beach: "a tropical beach at golden sunset with palm trees", space: "the surface of the moon with a ringed planet in the sky", day: "a sunny flower meadow with soft hills and blue sky"
  };
  function realPhoto() { // a photographic version of the current place, painted by the AI and kept for this visit
    var me = S, key = REAL[me.theme] ? me.theme : me.photoOf || "night", done = me.photos[key];
    if (done) { me.bg = done; me.theme = "custom"; me.photoOf = key; return }
    bubble("Taking a real photo of this place…", true); emote("wow", 2);
    paint(REAL[key] + ", photorealistic, cinematic lighting, shallow depth of field, eye level view, empty open floor in the lower third, no people, no characters, no text", 768, 1344).then(function (im) {
      if (S !== me || !ov) return; me.photos[key] = me.bg = im; me.photoOf = key; me.theme = "custom"; bubble("Here we are!"); emote("happy");
    }).catch(function () { if (S === me) bubble("The photo didn't work just now. The 3D place is still here.") });
  }
  function makeScene() {
    var me = S, words = W.prompt(S.lang === "fa" ? "چه صحنه‌ای بسازم؟" : "Describe the place"); words = String(words || "").trim().slice(0, 200); if (!words) return;
    bubble("Building your scene…", true); emote("wow", 2);
    paint(words + ", cinematic wide background scenery, empty open ground in the lower third, no people, no characters, no text", 768, 1344).then(function (im) {
      if (S !== me || !ov) return; me.bg = im; me.theme = "custom"; bubble("Wow, look where we are!"); emote("happy");
    }).catch(function () { if (S === me) bubble("I couldn't build that scene just now.") });
  }
  function paint(prompt, w, h) {
    var base = (function () { try { return WORKER_BASE_URL } catch (e) { return "https://phraortes-api.esmaeilimatin20.workers.dev" } })();
    var ctl = new AbortController(), to = setTimeout(function () { ctl.abort() }, 60000), head = { "Content-Type": "application/json" }; try { Object.assign(head, licenseAuthHeader()) } catch (e) { }
    return fetch(base + "/api/img", { method: "POST", headers: head, signal: ctl.signal, body: JSON.stringify({ prompt: prompt, width: w, height: h, seed: Math.floor(Math.random() * 1e6), quality: "standard", engine: "auto" }) }).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status); return r.blob();
    }).then(function (b) {
      clearTimeout(to); if (!b.size || b.type.indexOf("image") !== 0) throw new Error("bad image");
      return new Promise(function (ok, no) { var u = URL.createObjectURL(b), im = new Image(); im.onload = function () { URL.revokeObjectURL(u); ok(im) }; im.onerror = no; im.src = u });
    });
  }
  function stage(g, w, h, t) {
    if (S.cam && S.cam.v.videoWidth) return cover(g, S.cam.v, S.cam.v.videoWidth, S.cam.v.videoHeight, w, h, S.facing === "user");
    if (S.theme === "custom" && S.bg) { var z = 1.08 + Math.sin(t * .11) * .025; g.save(); g.translate(w / 2 - (S.x - .5) * w * .16 + Math.sin(t * .17) * w * .006, h / 2); g.scale(z, z); g.translate(-w / 2, -h / 2); cover(g, S.bg, S.bg.width, S.bg.height, w, h); g.restore(); return }
    if (world3d(g, w, h, t, S.theme)) return;
    if (WORLDS[S.theme]) return WORLDS[S.theme](g, w, h, t);
    var T = THEMES[S.theme] || THEMES.night, gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, T.sky[0]); gr.addColorStop(1, T.sky[1]);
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
    var img = S.cut.img, fit = Math.min(w * .7 / img.width, h * .4 / img.height), floor = Math.min(h * .77, S.floor || h);
    var intro = Math.min(1, (t - S.born) / 2.4);
    if (S.vid) journey(t, dt);
    stage(cx, w, h, t);
    var walking = S.act === "walk" && !S.vid;
    if (walking) { if (S.x > .66) S.dir = -1; if (S.x < .34) S.dir = 1 }
    var goal = walking ? S.dir * .15 : 0; S.speed += Math.max(-dt * .45, Math.min(dt * .45, goal - S.speed)); S.x += S.speed * dt; if (!walking) S.x += (.5 - S.x) * dt * 1.4;
    S.stride = .15 * w * .82 / 4 / (img.height * fit); S.phase += Math.abs(S.speed) * w * dt / (4 * S.stride * img.height * fit);
    S.face_ = walking ? (S.speed >= 0 ? 1 : -1) : 1; S.flipv += (S.face_ - S.flipv) * Math.min(1, dt * 11);
    var J = jumping(t - S.jump), jy = J ? J.air * img.height * fit : 0;
    S.beat = Math.max(0, S.beat - dt * 4); var want = mood(pose(S.act, t), t); if (J) for (var jk in J) if (jk !== "air") want[jk] = J[jk];
    var tk = t - S.tickle; if (tk >= 0 && tk < 1.2) { var fade = 1 - tk / 1.2; want.hx += Math.sin(tk * 34) * .03 * fade; want.sq += Math.abs(Math.sin(tk * 20)) * .03 * fade; want.aL += .7 * fade; want.aR += .7 * fade; want.eL += fade; want.eR += fade; want.head += Math.sin(tk * 26) * .12 * fade }
    var p = follow(want, dt), X = S.x * w, Y = floor - jy, sc = fit, flip = Math.abs(S.flipv) < .08 ? .08 : S.flipv;
    if (intro < 1 && S.photo) { // first the real page, then the character steps out of it
      var ph = S.photo, ps = Math.min(w / ph.width, h / ph.height), ox = (w - ph.width * ps) / 2, oy = (h - ph.height * ps) / 2;
      cx.globalAlpha = 1 - ss(.45, .9, intro); cx.fillStyle = "#0b0a14"; cx.fillRect(0, 0, w, h); cx.drawImage(ph, ox, oy, ph.width * ps, ph.height * ps); cx.globalAlpha = 1;
      var b = S.cut.box, fx = ox + (b.x + b.w / 2) * ps, fy = oy + (b.y + b.h) * ps, m = ss(.4, 1, intro);
      X = fx + (X - fx) * m; Y = fy + (Y - fy) * m - Math.sin(m * Math.PI) * h * .1; sc = ps + (fit - ps) * m;
      cx.shadowColor = "#ffd76a"; cx.shadowBlur = 50 * ss(.08, .4, intro) * (1 - m);
    } else {
      cx.fillStyle = "rgba(0,0,0,.2)"; cx.beginPath(); cx.ellipse(X, floor + 6, img.width * fit * .36 * (1 - jy / h * 2), h * .012, 0, 0, 7); cx.fill();
    }
    var spin = 1; if (S.act === "dance") { var bc = beatClock(t), at = ((bc[0] % 16) + 16) % 16 + bc[1]; if (at > 15) spin = Math.cos(ss(15, 16, at) * 2 * Math.PI) }
    var sw = t - S.spinAt; if (sw >= 0 && sw < .8) spin = Math.cos(ss(0, .8, sw) * 4 * Math.PI);
    if (S.vid) {
      var high = Math.min(h * .47, w * 1.12) / .86, wide = high * .75, hop = spin < .999 ? Math.abs(Math.sin(Math.acos(Math.max(-1, Math.min(1, spin))))) * h * .03 : 0, cf = clipFrame();
      if (cf && S.j && S.j.amp > 0) {
        if (!S.legs) { S.legs = mk(720, 960); S.legs.getContext('2d').drawImage(cf, 0, 0) }
        cf = walker(cf, S.legs, S.j.u, ss(0, 1, S.j.amp));
      } else S.legs = null;
      if (cf) {
        var cy = floor + 6 - high * .935 - jy - hop, breathe = 1 + Math.sin(t * 1.9) * .004, fy = floor + 4, lift = Math.max(0, 1 - (jy + hop) / (h * .12));
        // contact shadow: a soft wide one and a dark core under each boot
        [[0, .34, .050, .42], [-.115, .13, .022, .5], [.075, .13, .022, .5]].forEach(function (s) {
          cx.save(); cx.translate(X + s[0] * wide, fy); cx.scale(1, s[2] / s[1]); var rr = s[1] * wide, sg = cx.createRadialGradient(0, 0, 0, 0, 0, rr);
          sg.addColorStop(0, "rgba(5,3,12," + s[3] * lift + ")"); sg.addColorStop(1, "rgba(5,3,12,0)"); cx.fillStyle = sg; cx.beginPath(); cx.arc(0, 0, rr, 0, 7); cx.fill(); cx.restore();
        });
        var lit = !S.cam && TINT[S.theme.replace('road:', '')], src = cf;
        if (lit) { // wash the figure in the colour of the place so it belongs there
          var tc = S.tc || (S.tc = mk(720, 960)), tg = tc.getContext("2d"); tg.globalCompositeOperation = "copy"; tg.drawImage(cf, 0, 0);
          tg.globalCompositeOperation = "source-atop"; var wash = tg.createLinearGradient(0, 0, 720, 960); wash.addColorStop(0, lit[0]); wash.addColorStop(.55, "rgba(0,0,0,0)"); wash.addColorStop(1, lit[1]); tg.fillStyle = wash; tg.fillRect(0, 0, 720, 960); src = tc;
        }
        var top = cy - high * (breathe - 1);
        cx.drawImage(src, X - wide / 2, top, wide, high * breathe);
        var lx = X - wide * .29, ly = top + high * .46, glow = (S.theme === "day" || S.cam ? .08 : .2) * (.92 + Math.sin(t * 7.3) * .04 + Math.sin(t * 13.1) * .03);
        cx.save(); cx.globalCompositeOperation = "lighter"; var lg = cx.createRadialGradient(lx, ly, 0, lx, ly, wide * .42);
        lg.addColorStop(0, "rgba(255,180,70," + glow + ")"); lg.addColorStop(1, "rgba(255,150,40,0)"); cx.fillStyle = lg; cx.fillRect(lx - wide * .42, ly - wide * .42, wide * .84, wide * .84); cx.restore();
      }
      S.hit = { x: X, y: floor - jy - high * .43, rx: wide * .36, ry: high * .43 };
    } else if (S.d3) {
      var tall = Math.min(h * .43, w * 1.05), side = tall * 2.53 / 2, ang = spin < .999 ? Math.acos(Math.max(-1, Math.min(1, spin))) * 2 : 0, rc = drawRobot(t, dt, p, jy / (img.height * fit) * .9, ang);
      if (rc) { var ry = floor + 6 - side * .93; cx.drawImage(rc, X - side / 2, ry, side, side) }
      S.hit = { x: X, y: floor - jy - tall / 2, rx: tall * .34, ry: tall / 2 };
    } else {
    cx.save(); cx.translate(X, Y); cx.scale(sc * flip * spin, sc); cx.translate(-S.cut.cx * img.width, -img.height);
    if (cx.shadowBlur > 0) cx.drawImage(img, 0, 0); // one clean glow behind, not one per mesh triangle
    cx.shadowBlur = 0; puppet(cx, t, p, faceFrame(t, dt)); cx.restore(); cx.shadowBlur = 0; // restore() brings the intro glow back
    S.hit = { x: X, y: Y - img.height * sc / 2, rx: img.width * sc / 2, ry: img.height * sc / 2 };
    }

    S.fx = S.fx.filter(function (f) { f.l -= dt; f.vy += h * .9 * dt; f.x += f.vx * dt; f.y += f.vy * dt; cx.fillStyle = f.c; cx.fillRect(f.x, f.y, w * .012, w * .02); return f.l > 0 });
    cx.fillStyle = !S.cam && (S.theme === "day" || S.theme === "paper") ? "rgba(20,15,40,.45)" : "rgba(255,255,255,.55)"; cx.font = "600 " + Math.round(w * .032) + "px Georgia,serif"; cx.textAlign = "center";
    cx.fillText((S.name ? S.name + "  ·  " : "") + "made alive by Phraortes", w / 2, h * .05);
    if (S.vid) arrival(t, w, h);
  }

  /* ───────── a real conversation ───────── */
  var rec = null;
  function hush() {
    if (S) { clearTimeout(S.st); if (S.mood === "speak") S.mood = "" }
    try { speechSynthesis.cancel() } catch (e) { } try { W.PHR_VOICE && W.PHR_VOICE.stop() } catch (e) { }
  }
  function speak(text) {
    hush(); var me = S, fa = /[\u0600-\u06FF]/.test(text), M = MOODS[me.who]; me.mood = "speak"; me.env = null;
    function done() { if (S === me && me.mood === "speak") { me.mood = ""; clearTimeout(me.st) } }
    me.st = setTimeout(done, Math.min(15000, 900 + text.length * 75)); // the body keeps talking even if no voice exists
    var shapes = visemes(text), clock = { at: performance.now(), u: 0 }, rate = 13.5 * (M.rate || 1);
    function byText() { // without an audio clip: walk through the letters, re-synced at every word the voice reports
      var u = clock.u + (performance.now() - clock.at) / 1000 * rate / Math.max(1, text.length), sh = shapeAt(shapes, u);
      me.round += (sh[1] - me.round) * .4; return u >= 1 ? 0 : sh[0];
    }
    me.env = byText;
    function device() {
      try {
        var v = speechSynthesis.getVoices().filter(function (v) { return v.lang.toLowerCase().indexOf(fa ? "fa" : "en") === 0 })[0];
        if (fa && !v) return;
        var u = new SpeechSynthesisUtterance(text); if (v) u.voice = v; u.lang = fa ? "fa-IR" : "en-US"; u.pitch = M.pitch; u.rate = M.rate;
        u.onstart = function () { clock.at = performance.now(); clock.u = 0 };
        u.onboundary = function (e) { me.beat = .6; if (e.charIndex != null) { clock.at = performance.now(); clock.u = e.charIndex / Math.max(1, text.length) } }; u.onend = done; speechSynthesis.speak(u);
      } catch (e) { }
    }
    var P = W.PHR_VOICE, list = !fa && P ? P.catalogue() : [], soft = list.filter(function (v) { return v.sp === M.voice })[0] || list.filter(function (v) { return v.sp === "stella" })[0];
    if (!soft) return device();
    Promise.resolve(P.fetch(text, { voice: soft, loud: true })).then(function (a) {
      if (S !== me || me.mood !== "speak") return; if (!a) return device();
      clearTimeout(me.st); me.st = setTimeout(done, 20000);
      lipsync(a, shapes).then(function () { if (S === me && me.mood === "speak") P.play(a, done) });
    }, device);
  }
  function bubble(text, stay) {
    var b = ov.querySelector(".say"); if (!b) { b = el("div", "say"); ov.appendChild(b) }
    b.textContent = text; clearTimeout(S.bt); if (!stay) S.bt = setTimeout(function () { b.remove() }, Math.max(9000, text.length * 110));
  }
  function picture() {
    var flat = mk(S.cut.img.width, S.cut.img.height), g = flat.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, flat.width, flat.height); g.drawImage(S.cut.img, 0, 0);
    return flat.toDataURL("image/jpeg", .85);
  }
  async function ask(hist) {
    var fa = S.lang === "fa";
    var sys = "You ARE the hand-drawn character in the picture, which has just come alive and is chatting with the person who made it. Keep one name and personality for the whole chat. Speak in first person, warm, curious and playful, like a real friend: react to what they actually said, and sometimes ask them something back. Answer " + (fa ? "in natural spoken Persian (Farsi)" : "in the language of their last message") + ", in at most two short sentences. Child-friendly. Plain spoken words only: no emojis, markdown or stage directions. If asked whether you are real, say honestly that you are a drawing brought to life by an AI. " + MOODS[S.who].say;
    var mem = memories(); if (mem.length) sys += " Things you remember about this person from before (use them only when natural): " + mem.join("; ") + ".";
    sys += " If they tell you something lasting and harmless about themselves (name, likes, hobbies, pets, goals), add at the very end [[remember: short note in English]]. Never note health, religion, politics, sexuality, addresses, phone numbers or passwords. Begin your answer with one feeling tag: [happy], [laugh], [wow] or [calm].";
    var messages = [{ role: "system", content: sys }, { role: "user", content: [{ type: "text", text: "This is you. Say hello, tell me your name and mention one real detail of how you look." }, { type: "image_url", image_url: { url: S.pic || (S.pic = picture()) } }] }].concat(hist.slice(-12));
    if (S.seeing) { var last = messages[messages.length - 1]; messages[0].content += " The attached camera photo is what you see right now. Describe friendly, everyday details such as colours, objects and the room. Never identify anyone or guess age, race, health or other sensitive traits."; messages[messages.length - 1] = { role: "user", content: [{ type: "text", text: last.content }, { type: "image_url", image_url: { url: S.seeing } }] }; S.seeing = "" }
    var models = ["google/gemma-4-31b-it:free", "google/gemma-4-26b-a4b-it:free", "nvidia/nemotron-3.5-super-vl:free", "openrouter/free"];
    for (var i = 0; i < models.length; i++) {
      try {
        var ctl = new AbortController(), to = setTimeout(function () { ctl.abort() }, 25000);
        var head = { "Content-Type": "application/json" }; try { Object.assign(head, licenseAuthHeader()) } catch (e) { }
        var r = await fetch(OR_GATEWAY_URL, { method: "POST", headers: head, signal: ctl.signal, body: JSON.stringify({ model: models[i], messages: messages }) });
        var d = await r.json(); clearTimeout(to);
        var out = d && d.choices && d.choices[0] && d.choices[0].message && d.choices[0].message.content;
        out = String(out || "").replace(/<think>[\s\S]*?<\/think>/g, "").replace(/[*#`"_]/g, "").trim().slice(0, 500);
        if (out) return out;
      } catch (e) { }
    }
    return "";
  }
  function unlock() { try { speechSynthesis.speak(new SpeechSynthesisUtterance(" ")) } catch (e) { } } // iOS only speaks if asked inside a tap
  async function send(text) {
    var me = S; if (!me || me.busy) return;
    if (text !== null) { text = String(text || "").trim(); if (!text) return }
    me.busy = true; hush(); me.act = "idle"; mark(); me.mood = "think"; bubble("…", true);
    if (text !== null) { me.hist.push({ role: "user", content: text }); me.want = wanted(text) }
    var out = await ask(me.hist); if (S !== me || !ov) return; me.busy = false;
    if (!out) { me.mood = ""; if (text !== null) me.hist.pop(); return bubble(me.lang === "fa" ? "صدایت را نشنیدم، دوباره بگو." : "I lost you for a moment. Say that again?") }
    var feel = (out.match(/^\s*\[(happy|laugh|wow|calm)\]/i) || [])[1]; (out.match(/\[\[\s*remember:[^\]]*\]\]/gi) || []).forEach(function (x) { remember(x.replace(/^\[\[\s*remember:|\]\]$/gi, "")) });
    out = out.replace(/\[\[[^\]]*\]\]?/g, "").replace(/\[(happy|laugh|wow|calm)\]/gi, "").trim().slice(0, 300);
    if (feel && feel.toLowerCase() !== "calm") emote(feel.toLowerCase(), 2.2);
    me.hist.push({ role: "assistant", content: out }); bubble(out); speak(out);
    if (me.want) obey(me.want); me.want = "";
  }
  function wanted(t) {
    return /\bdance|برقص|رقص/i.test(t) ? "dance" : /\bjump|بپر/i.test(t) ? "jump" : /\bwalk|راه برو|قدم بزن/i.test(t) ? "walk" : /\bwave|دست تکو?ن|دست تکان/i.test(t) ? "wave" : "";
  }
  function obey(a) {
    if (a === "jump") { S.jump = performance.now() / 1000; return }
    var me = S; me.waveAt = performance.now() / 1000; me.act = a; me.mood = ""; mark(); if (a === "dance") confetti(cv.width, cv.height);
    clearTimeout(me.at); me.at = setTimeout(function () { if (S === me && me.act === a) { me.act = "idle"; mark() } }, 6000);
  }
  function listen(b) {
    var SR = W.SpeechRecognition || W.webkitSpeechRecognition;
    if (!SR) return bubble("Voice input isn't available here. Type instead.");
    if (rec) return void rec.stop();
    unlock(); hush(); var me = S, heard = ""; rec = new SR(); rec.lang = me.lang === "fa" ? "fa-IR" : "en-US"; rec.interimResults = true;
    rec.onresult = function (e) { heard = Array.from(e.results).map(function (r) { return r[0].transcript }).join(""); if (S === me) bubble(heard, true) };
    rec.onerror = function (e) { if (S === me && e.error !== "no-speech" && e.error !== "aborted") bubble("The mic didn't work. Type instead.") };
    rec.onend = function () { rec = null; b.classList.remove("on"); if (S !== me) return; if (me.mood === "listen") me.mood = ""; if (heard) send(heard) };
    me.mood = "listen"; b.classList.add("on"); try { rec.start() } catch (e) { rec = null; me.mood = ""; b.classList.remove("on") }
  }
  function talk(btn) {
    S.chat = !S.chat; btn.classList.toggle("on", S.chat);
    var row = ov.querySelector("[data-chat]");
    if (!S.chat) { row.textContent = ""; hush(); if (rec) rec.stop(); return }
    audio();
    var mic = el("button", "", "🎤"), box = el("input"), go = el("button", "go", "➤"); mic.type = go.type = "button"; mic.setAttribute("aria-label", "Speak"); go.setAttribute("aria-label", "Send");
    box.placeholder = S.lang === "fa" ? "چیزی به من بگو…" : "Say something to me…"; box.dir = "auto"; box.enterKeyHint = "send";
    function push() { var t = box.value; if (!t.trim()) return; box.value = ""; unlock(); send(t) }
    mic.onclick = function () { hap(); listen(mic) }; go.onclick = function () { hap(); push() };
    box.onkeydown = function (e) { if (e.key === "Enter") push() };
    row.appendChild(mic); row.appendChild(box); row.appendChild(go);
    unlock(); if (!S.hist.length) send(null);
  }

  /* ───────── video for sharing ───────── */
  function record(btn) {
    if (S.rec) return;
    if (!W.MediaRecorder || !cv.captureStream) return bubble("Video recording is not supported here. Use screen recording.");
    var type = ["video/mp4", "video/webm"].filter(function (m) { return MediaRecorder.isTypeSupported(m) })[0];
    if (!type) return bubble("Video recording is not supported here. Use screen recording.");
    var out = cv.captureStream(30);
    if (S.song && AC && AC.createMediaStreamDestination) { var dest = AC.createMediaStreamDestination(); S.song.src.connect(dest); dest.stream.getAudioTracks().forEach(function (tr) { out.addTrack(tr) }) }
    var rec = new MediaRecorder(out, { mimeType: type, videoBitsPerSecond: 6e6 }), parts = [], me = S;
    S.rec = rec; S.born = performance.now() / 1000; var left = 9; btn.textContent = "● " + left;
    var tick = setInterval(function () { left--; btn.textContent = "● " + left; if (left === 5) { S.act = "walk"; mark() } if (left === 3) { S.act = "dance"; mark(); confetti(cv.width, cv.height) } if (left <= 0) { clearInterval(tick); if (rec.state !== "inactive") rec.stop() } }, 1000);
    S.act = "idle"; mark(); S.tick = tick;
    rec.ondataavailable = function (e) { if (e.data.size) parts.push(e.data) };
    rec.onstop = function () {
      if (S !== me || !ov) return; S.rec = null; btn.textContent = "⏺ Record";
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
  function measure() { var b = ov && ov.querySelector(".bar"); if (b && S && cv.clientHeight) S.floor = cv.height * (1 - (cv.clientHeight - b.offsetTop + 26) / cv.clientHeight) }
  function mark() { ov.querySelectorAll("[data-act]").forEach(function (b) { b.classList.toggle("on", b.dataset.act === S.act) }) }
  function clear() { cancelAnimationFrame(raf); if (S && S.vid && clip) { clip.pause(); clip.muted = true } if (S) { clearInterval(S.tick); clearTimeout(S.bt); clearTimeout(S.st); clearTimeout(S.at); clearTimeout(S.gt); stopSong(); stopCam(); drop3d(); if (rec) { rec.onend = null; try { rec.abort() } catch (e) { } rec = null } try { W.PHR_VOICE && W.PHR_VOICE.stop() } catch (e) { } if (S.rec && S.rec.state !== "inactive") { var r = S.rec; S.rec = null; r.onstop = null; r.stop() } } try { speechSynthesis.cancel() } catch (e) { } if (ov) ov.innerHTML = '<button type="button" class="x" aria-label="Close">✕</button>'; if (ov) ov.querySelector(".x").onclick = close }
  function close() { clear(); if (ov) ov.remove(); ov = null; S = null }

  /* ───────── a real 3D character: a jointed little robot, lit and shaded, that uses the same motion as the drawings ───────── */
  var bot3 = null;
  function robotRig() {
    if (bot3) return bot3;
    if (!W.G3D) return null;
    var wrap = el("div"); wrap.style.cssText = "position:fixed;left:-3000px;top:0;width:520px;pointer-events:none"; D.body.appendChild(wrap);
    var r = W.G3D.create(wrap, { height: 520, dpr: 1.6, shadow: 1024, shadowR: 1.8, alpha: true, fog: 0, ldir: [-.45, .75, .6], lcol: [2.5, 2.25, 1.95], sky: [.55, .62, .85], gnd: [.2, .14, .11] });
    if (!r) { wrap.remove(); return null }
    r.fogD = 0; r.cam = { t: [0, 1.08, 0], d: 7.6, yaw: 0, pitch: .06, fov: .36 };
    var L = function (pr) { // a smooth curve through the profile points
      var q = [], n = pr.length;
      for (var i = 0; i < n - 1; i++) { var a = pr[Math.max(0, i - 1)], b = pr[i], c = pr[i + 1], d = pr[Math.min(n - 1, i + 2)];
        for (var k = 0; k < 5; k++) { var u = k / 5, v = [0, 1].map(function (j) { return .5 * (2 * b[j] + (c[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u * u + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * u * u * u) }); v[0] = Math.max(0, v[0]); q.push(v) } }
      q.push(pr[n - 1]); return r.geo.lathe(q, 64) };
    var G = {
      torso: L([[0, -.3], [.2, -.29], [.29, -.22], [.32, -.05], [.3, .13], [.23, .25], [.12, .3], [0, .31]]),
      head: L([[0, -.3], [.24, -.29], [.36, -.21], [.41, -.06], [.41, .08], [.35, .22], [.22, .31], [0, .345]]),
      boot: L([[0, -.11], [.15, -.11], [.165, -.06], [.15, .02], [.105, .09], [.085, .14], [0, .14]]),
      ring: L([[.17, -.055], [.235, -.03], [.245, .015], [.2, .055], [.15, .04]])
    };
    return bot3 = { r: r, G: G };
  }
  var BRONZE = { c: [.8, .57, .22], rough: .34, metal: .72 }, BRASS = { c: [.95, .74, .34], rough: .26, metal: .8 }, TEAL = { c: [.18, .52, .55], rough: .38, metal: .45 }, DARK = { c: [.16, .14, .17], rough: .4, metal: .65 }, CLOTH = { c: [.96, .6, .08], rough: .92 }, LEATHER = { c: [.45, .25, .12], rough: .7 }, GLOW = { c: [.2, .12, .02], em: [.95, .5, .05], rough: .3 }, WHITE = { c: [1, 1, 1], em: [1.6, 1.6, 1.5] };
  function robotFace(t, dt) { // the same blink, mouth and feeling as the drawn faces
    var emo = t < S.emoEnd ? S.emo : "";
    if (!(t < S.blinkAt)) { S.blink = t; S.blinkAt = t + (Math.random() < .2 ? .28 : 1.8 + Math.random() * 3) }
    var bk = t - S.blink, shut = bk < .16 ? Math.sin(bk / .16 * Math.PI) : 0, want = 0;
    if (S.mood === "speak") want = S.env ? S.env() : Math.abs(Math.sin(t * 9.1) * Math.sin(t * 3.7 + 1)) * (.6 + S.beat);
    if (emo === "wow") want = .9; if (emo === "laugh") want = .55 + Math.abs(Math.sin(t * 13)) * .35;
    S.open += (Math.min(1, want) - S.open) * Math.min(1, dt * 30);
    return { emo: emo, shut: shut };
  }
  function drawRobot(t, dt, p, air, spin) {
    var B = robotRig(); if (!B) return null;
    var r = B.r, G = B.G, M = W.G3D.M, g = r.geo, face = robotFace(t, dt);
    r.begin();
    function at(parent, pos, rot) { return M.mul(parent, M.trs(pos, rot)) }
    function put(parent, geo, pos, size, mat, rot) { r.draw(geo, M.mul(parent, M.trs(pos, rot, size)), mat) }
    function ball(parent, pos, rad, mat) { put(parent, g.sphere, pos, rad, mat) }
    function rod(parent, a, b, rad, mat) { r.draw(g.cyl, M.mul(parent, M.between(a, b, rad)), mat) }
    function pt(m, q) { return M.tp(m, q) }
    var yaw = p.yaw * 1.3 * S.flipv + p.turn * .16 * (1 - p.yaw) + (spin || 0), walk = Math.min(1, p.yaw);
    var root = M.trs([p.hx * 2 * (1 - walk), air * 2, 0], [0, yaw, 0]);
    var hipY = .66 - p.hy * 2;
    var hips = at(root, [0, hipY, 0], [walk * p.lean * 1.6, 0, -(1 - walk) * p.lean * .9]);
    var chest = at(hips, [0, .06, 0], [0, p.turn * .1, -p.bend * 2.2]);
    var sq = 1 + p.sq * .9;
    // body
    put(chest, G.torso, [0, .28 * sq, 0], [1, sq, .86], TEAL);
    put(chest, G.ring, [0, .03, 0], [1.02, .9, .9], BRASS);
    put(chest, g.cyl, [0, .26 * sq, .27], [.135, .05, .135], BRASS, [Math.PI / 2, 0, 0]);
    put(chest, g.cyl, [0, .26 * sq, .292], [.105, .03, .105], GLOW, [Math.PI / 2, 0, 0]);
    rod(chest, [-.11, .26 * sq, .315], [.11, .26 * sq, .315], .012, BRASS); rod(chest, [0, .26 * sq - .11, .315], [0, .26 * sq + .11, .315], .012, BRASS);
    [-1, 1].forEach(function (s) { ball(chest, [s * .2, .06, .235], .022, BRASS); ball(chest, [s * .17, .47 * sq, .19], .022, BRASS) });
    // scarf and its flying tail
    var neck = .57 * sq;
    put(chest, G.ring, [0, neck, 0], [1.05, 1.35, .98], CLOTH);
    var a = [.17, neck - .01, -.1];
    for (var i = 0; i < 4; i++) { var wv = Math.sin(t * 3.4 - i * .9) * (.035 + i * .012), b = [a[0] + .13 + Math.abs(S.speed) * .1, a[1] - .035 + wv + S.vel.hy * .2, a[2] - .045 - walk * .09]; rod(chest, a, b, .062 - i * .009, CLOTH); ball(chest, b, .062 - i * .009, CLOTH); a = b }
    // head
    var head = at(chest, [0, neck + .03, 0], [p.nod * .2 - walk * .03, p.turn * .34, -p.head * 1.15]);
    put(head, G.head, [0, .34, 0], [1, 1, .9], BRONZE);
    put(head, G.ring, [0, .09, 0], [1.02, .55, .94], DARK);
    put(head, G.ring, [0, .53, 0], [1.3, .4, 1.18], BRASS);
    [-1, 1].forEach(function (s) {
      put(head, g.cyl, [s * .41, .34, 0], [.115, .07, .115], BRASS, [0, 0, Math.PI / 2]); put(head, g.cyl, [s * .455, .34, 0], [.065, .04, .065], DARK, [0, 0, Math.PI / 2]);
      var happy = face.emo === "happy" || face.emo === "laugh", big = face.emo === "wow" ? 1.16 : 1, ex = s * .158, ey = .37, ez = .345;
      put(head, g.sphere, [ex, ey, ez - .02], [.14 * big, .14 * big, .055], BRASS);
      put(head, g.sphere, [ex, ey, ez + .012], [.112 * big, .112 * big, .05], DARK);
      if (happy) { for (var k = 0; k < 6; k++) { var a0 = Math.PI * k / 6, a1 = Math.PI * (k + 1) / 6, rr = .072; rod(head, [ex + Math.cos(a0) * rr, ey - .03 + Math.sin(a0) * rr, ez + .066], [ex + Math.cos(a1) * rr, ey - .03 + Math.sin(a1) * rr, ez + .066], .018, GLOW) } }
      else {
        var open = Math.max(.08, 1 - face.shut), look = p.turn * .012 + Math.sin(t * .83) * .004;
        put(head, g.sphere, [ex + look, ey + (S.mood === "think" ? .02 : 0), ez + .045], [.082 * big, .086 * big * open, .032], GLOW);
        if (open > .5) { ball(head, [ex + look - .027, ey + .03 * open, ez + .077], .017, WHITE); ball(head, [ex + look + .022, ey - .028 * open, ez + .074], .008, WHITE) }
      }
      var lift = face.emo === "wow" || (S.mood === "think" && s > 0) ? .05 : 0;
      rod(head, [ex - .065, .53 + lift + s * .004, .318], [ex, .553 + lift, .33], .014, DARK); rod(head, [ex, .553 + lift, .33], [ex + .065, .53 + lift - s * .004, .318], .014, DARK);
      ball(head, [s * .27, .23, .285], .034, { c: [.9, .42, .3], rough: .6 });
    });
    // mouth
    var o = S.open, mw = .085 * (1 - (S.mood === "speak" ? S.round * .35 : 0)) * (face.emo === "wow" ? .7 : 1), my = .185;
    if (o > .06) { put(head, g.sphere, [0, my - o * .025, .353], [mw * (1 - o * .1), .012 + o * .062, .03], { c: [.2, .05, .08], rough: .8 }); if (o > .25) put(head, g.sphere, [0, my - o * .06, .366], [mw * .6, o * .026, .022], { c: [.95, .4, .45], rough: .6 }) }
    else for (var j = -3; j < 3; j++) { var x0 = j * .03, x1 = (j + 1) * .03; rod(head, [x0, my - .022 + x0 * x0 * 3.2, .36], [x1, my - .022 + x1 * x1 * 3.2, .36], .01, DARK) }
    var tip = [-S.vel.head * .05 - S.vel.hx * .2, .86 + Math.sin(t * 2.3) * .006, 0];
    rod(head, [0, .66, 0], tip, .016, DARK); ball(head, tip, .055, GLOW);
    // arms: shoulder, elbow, wrist, fingers
    var hands = [];
    [-1, 1].forEach(function (s) {
      var up = s < 0 ? p.aL : p.aR, el2 = s < 0 ? p.eL : p.eR, wr = s < 0 ? p.wL : p.wR;
      var out = .34 + up * 1.55 * (1 - walk), swing = -up * 1.5 * walk;
      var sh = at(chest, [s * .31, .43 * sq, 0], [swing, 0, s * out]);
      ball(sh, [0, 0, 0], .085, BRASS); rod(sh, [0, 0, 0], [0, -.29, 0], .045, DARK);
      var elb = at(sh, [0, -.29, 0], [-.28 - el2 * .22 - walk * el2 * .5, 0, s * el2 * .75 * (1 - walk)]);
      ball(elb, [0, 0, 0], .058, BRASS); rod(elb, [0, 0, 0], [0, -.25, 0], .052, TEAL); put(elb, g.cyl, [0, -.23, 0], [.07, .055, .07], BRASS);
      var hand = at(elb, [0, -.27, 0], [0, 0, s * wr * .8]);
      put(hand, g.sphere, [0, -.055, 0], [.07, .082, .05], BRONZE);
      for (var f = -1; f <= 1; f++) { var fx = f * .042; rod(hand, [fx, -.11, .004], [fx * 1.45, -.17, .012], .019, BRASS); ball(hand, [fx * 1.45, -.17, .012], .021, BRASS) }
      rod(hand, [-s * .055, -.05, .02], [-s * .11, -.095, .04], .021, BRASS); ball(hand, [-s * .11, -.095, .04], .023, BRASS);
      hands.push(pt(hand, [0, -.13, 0]));
    });
    // the lantern always hangs straight down from the left hand, with a little swing
    var h = hands[0], sway = Math.sin(t * 2.6) * .05 - S.vel.aL * .06 - S.vel.hx * .5, lm = M.trs(h, [0, yaw, Math.max(-.6, Math.min(.6, sway))]);
    rod(lm, [0, 0, 0], [0, -.07, 0], .009, DARK);
    put(lm, g.cyl, [0, -.09, 0], [.09, .03, .09], BRASS); put(lm, g.sphere, [0, -.085, 0], [.055, .04, .055], BRASS);
    put(lm, g.cyl, [0, -.19, 0], [.062, .165, .062], { c: [.3, .2, .05], em: [1.35, .9, .25] });
    [0, 1, 2, 3].forEach(function (k) { var an = k * Math.PI / 2 + .6, x = Math.cos(an) * .075, z = Math.sin(an) * .075; rod(lm, [x, -.09, z], [x, -.285, z], .01, DARK) });
    put(lm, g.cyl, [0, -.29, 0], [.092, .035, .092], BRASS);
    // legs: the knees are solved from where the feet should be, so feet stay planted
    [-1, 1].forEach(function (s) {
      var fx = s < 0 ? p.flx : p.frx, fy = s < 0 ? p.fly : p.fry, H = pt(hips, [s * .13, 0, 0]);
      var F = pt(root, [s * .2 + fx * 2 * (1 - walk) + s * .02, .12 - fy * 2.2, fx * 2.4 * walk]);
      var dx = F[0] - H[0], dy = F[1] - H[1], dz = F[2] - H[2], d = Math.hypot(dx, dy, dz) || .001, l = .31, k = Math.max(1, d / (l * 2));
      var bend = Math.sqrt(Math.max(0, l * l - d * d / 4)), fwd = [Math.sin(yaw), 0, Math.cos(yaw)], dot = (fwd[0] * dx + fwd[2] * dz) / (d * d);
      var n = [fwd[0] - dx * dot, -dy * dot, fwd[2] - dz * dot], nl = Math.hypot(n[0], n[1], n[2]) || 1;
      var K = [(H[0] + F[0]) / 2 + n[0] / nl * bend / k, (H[1] + F[1]) / 2 + n[1] / nl * bend / k, (H[2] + F[2]) / 2 + n[2] / nl * bend / k];
      var I = M.id(); ball(I, H, .07, BRASS); rod(I, H, K, .048, DARK); ball(I, K, .062, BRASS); rod(I, K, F, .055, DARK);
      var toe = at(M.trs(F, [0, yaw + s * .14 * (1 - walk), 0]), [0, 0, 0], [Math.max(0, -fy) * 4 * walk, 0, 0]);
      put(toe, G.boot, [0, .02, 0], [1, 1, 1.05], LEATHER); put(toe, g.sphere, [0, -.045, .1], [.14, .075, .17], LEATHER); put(toe, g.sphere, [0, -.092, .06], [.165, .032, .235], DARK); put(toe, G.ring, [0, .14, 0], [.52, .9, .54], BRASS);
    });
    r.end();
    return r.cv;
  }
  function meetRobot() { // a ready-made 3D friend: no drawing needed
    if (!robotRig()) return home("3D is not available on this device. You can still bring a drawing to life.");
    var c = mk(300, 460), g = c.getContext("2d"); g.fillStyle = "#000"; g.fillRect(0, 0, 300, 460);
    show(null, { img: c, cx: .5, box: { x: 0, y: 0, w: 300, h: 460 } });
    S.d3 = true; S.face = null; S.born -= 3;
    var fix = ov.querySelector("[data-fix]"); if (fix) fix.remove();
    try { // a portrait of the robot, for anything that needs a picture of the character
      JOINTS.forEach(function (k) { S.cur[k] = 0 }); var shot = drawRobot(performance.now() / 1000, .016, S.cur, 0, 0); g.clearRect(0, 0, 300, 460); g.drawImage(shot, shot.width * .19, shot.height * .04, shot.width * .62, shot.height * .93, 0, 0, 300, 460);
    } catch (e) { console.warn("[alive] robot", e) }
  }
  /* ───────── the film-quality Lumi: a rendered clip on green, cut out live ───────── */
  var clip = null, keyer = null;
  // every move in lumi2.mp4 starts and ends on the same pose and plays out-and-back, so it can turn home from anywhere without a jump
  var CUTS = { intro: [0, 10.4167], idle: [10.4167, 12.5], wave: [12.5, 17.4167], talk: [17.4167, 21.25], dance: [21.25, 28.25] };
  function loadClip() {
    if (clip) return clip;
    var v = D.createElement("video"); v.muted = true; v.playsInline = true; v.setAttribute("playsinline", ""); v.setAttribute("webkit-playsinline", ""); v.preload = "auto"; v.src = "ad2196e1-78d8-4e3e-b35a-620620bb6703.mp4";
    v.style.cssText = "position:fixed;left:0;top:0;width:2px;height:2px;opacity:.01;pointer-events:none"; D.body.appendChild(v);
    v.onerror = function () { v.broken = true }; try { v.load() } catch (e) { }
    return clip = v;
  }
  // the light each place throws on the edges of the figure
  var RIM = { night: [.42, .55, 1.0], day: [1.0, .93, .7], room: [1.0, .72, .42], forest: [.55, 1.0, .66], city: [1.0, .36, .82], beach: [1.0, .62, .36], space: [.66, .8, 1.0] };
  function makeKeyer() {
    if (keyer) return keyer;
    var c = mk(720, 960), gl = c.getContext("webgl", { premultipliedAlpha: true, alpha: true }); if (!gl) return null;
    function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s }
    var pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, "attribute vec2 p;varying vec2 u;void main(){u=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}"));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, [
      "precision mediump float;varying vec2 u;uniform sampler2D s;uniform vec3 rim;",
      "const vec2 px=vec2(1./720.,1./960.);",
      "float key(vec3 c){return 1.-smoothstep(.05,.2,c.g-max(c.r,c.b));}",
      "float al(vec2 q){return key(texture2D(s,q).rgb);}",
      "vec3 clean(vec2 q){vec3 c=texture2D(s,q).rgb;float m=max(c.r,c.b);if(c.g-m>-.02)c.g=min(c.g,m+.02);return c;}",
      "void main(){vec3 raw=texture2D(s,u).rgb;float a=key(raw);vec3 c=clean(u);",
      // local contrast: brings out scratches, rivets and the knit of the scarf
      " vec3 soft=(clean(u+vec2(px.x*1.4,0.))+clean(u-vec2(px.x*1.4,0.))+clean(u+vec2(0.,px.y*1.4))+clean(u-vec2(0.,px.y*1.4)))*.25;",
      " c=clamp(c+(c-soft)*.55,0.,1.);",
      // rim light on the edges that face the sky of this place
      " float e1=1.-al(u+vec2(-5.,-4.)*px),e2=1.-al(u+vec2(6.,-2.)*px),e3=1.-al(u+vec2(2.,-3.)*px);",
      " float edge=max(e1*.55,e2)*.7+e3*.45;c=1.-(1.-c)*(1.-rim*clamp(edge,0.,1.)*.62);",
      // glow bleeding from the eyes, chest lamp and lantern
      " vec3 g=vec3(0.);for(int i=0;i<12;i++){float an=float(i)*.5236;float r=(i-(i/2)*2==0)?7.:15.;vec3 q=texture2D(s,u+vec2(cos(an),sin(an))*r*px).rgb;g+=q*smoothstep(.82,1.,q.r)*smoothstep(.45,.8,q.g)*step(q.g,q.r);}",
      " c=1.-(1.-c)*(1.-g/12.*.55);",
      " c=mix(c,c*c*(3.-2.*c),.18);",
      " a*=smoothstep(0.,.015,u.x)*smoothstep(0.,.015,1.-u.x);gl_FragColor=vec4(c*a,a);}"].join("\n")));
    gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.warn("[alive] keyer", gl.getProgramInfoLog(pr)); return null } gl.useProgram(pr);
    var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var at = gl.getAttribLocation(pr, "p"); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    var tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tx);
    [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(function (k) { gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE) });
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    var uRim = gl.getUniformLocation(pr, "rim");
    return keyer = { c: c, draw: function (v) { var k = (S && !S.cam && RIM[String(S.theme).replace("road:", "")]) || [.8, .8, .8]; gl.viewport(0, 0, c.width, c.height); gl.uniform3f(uRim, k[0], k[1], k[2]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, v); gl.drawArrays(gl.TRIANGLES, 0, 3) } };
  }
  function clipFrame() {
    var v = clip, K = makeKeyer(); if (!K) return null;
    function go(name) { S.seg = name; S.back = false; v.playbackRate = 1; v.currentTime = CUTS[name][0] + .001 }
    if (!v.seeking) {
      var want = S.mood === "speak" ? "talk" : S.act === "dance" || S.act === "wave" ? S.act : "idle";
      if (S.act === 'walk' && !S.j) startWalk();
      if (S.intro && S.act === 'walk' && v.currentTime > .2) { S.intro = false; v.muted = true; go('idle') }
      if (S.intro) { if (v.ended || v.currentTime >= CUTS.intro[1] - .06) { S.intro = false; v.muted = true; go(want) } }
      else {
        var c = CUTS[S.seg] || CUTS.idle, len = c[1] - c[0], at = v.currentTime - c[0];
        if (v.ended || at >= len - .06 || at < -.15) go(want);
        else if (want !== S.seg && !S.back) { // head home: the mirrored moment is the very same pose
          S.back = true; v.playbackRate = 1.9; if (at < len / 2) v.currentTime = c[0] + Math.max(len / 2, len - at - 1 / 24);
        } else if (want === S.seg && S.back) { S.back = false; v.playbackRate = 1 }
      }
    }
    if (v.paused && !D.hidden) { var q = v.play(); if (q) q.catch(function () { }) }
    if (v.readyState >= 2 && !v.seeking) { K.draw(v); S.hasFrame = true }
    return S.hasFrame ? K.c : null;
  }
  var HIP = [[200, 424], [290, 424]], KNEE = [[198, 474], [292, 476]], ANK = [[200, 512], [295, 515]];
  var LEGS = [
    { thigh: [[166, 414], [234, 414], [234, 480], [166, 480]], shin: [[164, 468], [232, 468], [232, 506], [164, 506]], boot: [[112, 496], [242, 496], [242, 622], [112, 622]] },
    { thigh: [[256, 414], [318, 414], [318, 482], [256, 482]], shin: [[258, 470], [322, 470], [322, 508], [258, 508]], boot: [[260, 498], [368, 498], [368, 626], [260, 626]] }];
  function cut(g, img, poly) { g.beginPath(); poly.forEach(function (p, i) { g[i ? 'lineTo' : 'moveTo'](p[0], p[1]) }); g.closePath(); g.clip(); g.drawImage(img, 0, 0, 480, 640) }
  function bone(g, img, poly, p0, p1, q0, q1) {
    var a0 = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]), a1 = Math.atan2(q1[1] - q0[1], q1[0] - q0[0]), k = Math.hypot(q1[0] - q0[0], q1[1] - q0[1]) / Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
    g.save(); g.translate(q0[0], q0[1]); g.rotate(a1); g.scale(k, 1); g.rotate(-a0); g.translate(-p0[0], -p0[1]); cut(g, img, poly); g.restore();
  }
  function walker(body, legs, u, amp) { // a walk toward the camera: the knee bends, the boot lifts, the weight shifts
    var c = S.wk || (S.wk = mk(720, 960)), g = c.getContext('2d'); g.setTransform(1.5, 0, 0, 1.5, 0, 0); g.clearRect(0, 0, 480, 640);
    var sway = -Math.sin(u * 6.2832) * 9 * amp, bob = -(.5 - .5 * Math.cos(u * 12.566)) * 9 * amp, tilt = Math.sin(u * 6.2832) * .024 * amp;
    var poses = [0, 1].map(function (i) {
      var p = (u + i * .5) % 1, side = i ? 1 : -1, lift = 0, dy, sc;
      if (p < .56) { var s = p / .56; dy = (3 - 10 * s) * amp; sc = 1 + (.05 - .09 * s) * amp }
      else { var v = (p - .56) / .44; lift = Math.sin(Math.PI * v) * amp; dy = (-7 + 10 * ss(0, 1, v)) * amp; sc = 1 + (-.04 + .09 * ss(0, 1, v)) * amp + .09 * lift }
      var hip = [HIP[i][0] + sway, HIP[i][1] + bob], ank = [ANK[i][0] + side * lift * 6, ANK[i][1] + dy - 42 * lift];
      var knee = [(hip[0] + ank[0]) / 2 + (KNEE[i][0] - (HIP[i][0] + ANK[i][0]) / 2) + side * lift * 13, (hip[1] + ank[1]) / 2 + (KNEE[i][1] - (HIP[i][1] + ANK[i][1]) / 2) - lift * 7];
      return { i: i, hip: hip, knee: knee, ank: ank, lift: lift, sc: sc, side: side };
    });
    poses.sort(function (a, b) { return a.lift - b.lift }).forEach(function (q) {
      var L = LEGS[q.i];
      bone(g, legs, L.thigh, HIP[q.i], KNEE[q.i], q.hip, q.knee);
      bone(g, legs, L.shin, KNEE[q.i], ANK[q.i], q.knee, q.ank);
      g.save(); g.translate(q.ank[0], q.ank[1]); g.rotate(q.side * q.lift * .1); g.scale(q.sc, q.sc * (1 - .12 * q.lift)); g.translate(-ANK[q.i][0], -ANK[q.i][1]); cut(g, legs, L.boot); g.restore();
    });
    g.save(); g.translate(245 + sway, 424 + bob); g.rotate(tilt); g.translate(-245, -424);
    cut(g, body, [[0, 0], [480, 0], [480, 492], [323, 492], [323, 433], [0, 433]]); g.restore();
    return c;
  }
  var stepAC = null;
  function footfall(side) {
    var A = stepAC; if (!A || A.state !== 'running') return;
    try {
      var t = A.currentTime, o = A.createOscillator(), v = A.createGain(); o.frequency.setValueAtTime(side ? 115 : 98, t); o.frequency.exponentialRampToValueAtTime(42, t + .11); v.gain.setValueAtTime(.22, t); v.gain.exponentialRampToValueAtTime(.001, t + .14); o.connect(v); v.connect(A.destination); o.start(t); o.stop(t + .15);
      var m = A.createOscillator(), w = A.createGain(); m.type = 'triangle'; m.frequency.value = 1750 + side * 260; w.gain.setValueAtTime(.025, t); w.gain.exponentialRampToValueAtTime(.001, t + .06); m.connect(w); w.connect(A.destination); m.start(t); m.stop(t + .07);
    } catch (e) { }
  }
  var PLACES = { day: ['Meadow', 'دشت', 'So green out here!', 'چه سرسبزه!'], forest: ['Forest', 'جنگل', 'Stay close, it is getting deep.', 'نزدیکم بمون، جنگل عمیق شد.'], beach: ['Beach', 'ساحل', 'Look, the sea!', 'ببین، دریا!'], city: ['City', 'شهر', 'So many lights!', 'چقدر چراغ!'], night: ['Lantern Road', 'راه فانوس‌ها', 'My kind of road.', 'این راهِ خودمه.'], space: ['Moon', 'ماه', 'We walked all the way to space!', 'تا فضا پیاده اومدیم!'] };
  function startWalk() {
    try { stepAC = stepAC || new (W.AudioContext || W.webkitAudioContext)(); stepAC.resume() } catch (e) { }
    if (S.cam) { var cb = ov.querySelector('[data-cam]'); cb && camera(cb) }
    if (!S.j || S.theme.indexOf('road:') !== 0) {
      var b = S.theme.replace('road:', ''); if (BIOMES.indexOf(b) < 0) b = 'day';
      S.j = { D: 0, G: LEG, n: 0, at: BIOMES.indexOf(b), u: 0, amp: 0, speed: 0, t: -9 }; S.theme = 'road:' + b;
    }
  }
  function journey(t, dt) { // advance along the road; passing a gate leads somewhere new
    var J = S.j; if (!J) return;
    if (S.theme.indexOf('road:') !== 0) { S.j = null; return }
    var go = S.act === 'walk' && !S.intro && (J.amp > 0 || (S.seg === 'idle' && !S.back));
    J.amp = Math.max(0, Math.min(1, J.amp + (go ? dt / .45 : -dt / .45)));
    if (!J.amp) return;
    var before = J.u; J.u = (J.u + dt / 1.15) % 1;
    if (J.u < before) footfall(0); else if (before < .5 && J.u >= .5) footfall(1);
    J.D += dt * 1.7 * J.amp;
    if (J.D + 9 >= J.G) { // through the gate
      J.n++; J.at = (J.at + 1) % BIOMES.length; J.G += LEG; J.t = t; var b = BIOMES[J.at]; S.theme = 'road:' + b;
      var P = PLACES[b]; bubble(P[S.lang === 'fa' ? 3 : 2]);
    }
  }
  function arrival(t, w, h) { // the flash of the gate and the name of the new place
    var J = S.j; if (!J || J.n === 0) return; var age = t - J.t; if (age > 2.8) return;
    var P = PLACES[BIOMES[J.at]];
    if (age < .6) { cx.fillStyle = 'rgba(255,248,232,' + (1 - age / .6) * .92 + ')'; cx.fillRect(0, 0, w, h) }
    var al = Math.min(1, age / .35) * Math.min(1, (2.8 - age) / .5);
    cx.save(); cx.globalAlpha = al; cx.textAlign = 'center'; cx.shadowColor = 'rgba(0,0,0,.65)'; cx.shadowBlur = w * .03; cx.fillStyle = '#fff';
    cx.font = '700 ' + Math.round(w * .1) + 'px Georgia,serif'; cx.fillText(P[S.lang === 'fa' ? 1 : 0], w / 2, h * .2);
    cx.font = '600 ' + Math.round(w * .036) + 'px system-ui,sans-serif'; cx.fillStyle = '#ffe9a8'; cx.fillText(S.lang === 'fa' ? 'مقصد ' + J.n.toLocaleString('fa-IR') : 'PLACE ' + J.n, w / 2, h * .2 + w * .065); cx.restore();
  }
  function meetLumi() {
    var v = loadClip(); if (!v || v.broken || !makeKeyer()) return meetRobot();
    // the first hello has sound, so it has to start inside the tap itself
    v.muted = false; v.playbackRate = 1; try { v.currentTime = 0 } catch (e) { } var q = v.play(); if (q) q.catch(function () { v.muted = true; v.play().catch(function () { }) });
    var c = mk(360, 480), g = c.getContext("2d");
    show(null, { img: c, cx: .5, box: { x: 0, y: 0, w: 360, h: 480 } });
    S.vid = true; S.intro = true; S.seg = "idle"; S.back = false; S.hasFrame = false; S.face = null; S.born -= 3; S.lang = "en";
    ov.querySelectorAll('[data-fix],[data-fa]').forEach(function (x) { x.remove() });
    v.onloadeddata = v.onseeked = null;
    S.shot = function () { var k = makeKeyer(); if (k && v.readyState >= 2) { k.draw(v); g.clearRect(0, 0, 360, 480); g.drawImage(k.c, 0, 0, 360, 480) } };
    setTimeout(function () { if (S && S.vid) S.shot() }, 1200);
    v.addEventListener("error", function () { if (S && S.vid) meetRobot() }, { once: true });
  }
  function home(msg) {
    clear(); S = null;
    var h = el("div", "home", "<h2>Bring your<br>drawing to life</h2><p></p>");
    h.querySelector("p").textContent = msg || "Draw a little person or monster with a dark pen on plain white paper. Arms out, legs apart, the whole page in the photo.";
    var file = el("input"); file.type = "file"; file.accept = "image/*"; file.hidden = true;
    file.onchange = function () { var f = file.files[0]; if (!f) return; var u = URL.createObjectURL(f), im = new Image(); im.onload = function () { URL.revokeObjectURL(u); fromImage(im) }; im.onerror = function () { home("That picture could not be opened.") }; im.src = u };
    [["🤖 Meet Lumi", "go", meetLumi], ["Photograph my drawing", "", function () { file.setAttribute("capture", "environment"); file.click() }], ["Choose from photos", "", function () { file.removeAttribute("capture"); file.click() }], ["Draw with my finger", "", pad]].forEach(function (b) {
      var x = el("button", b[1], b[0]); x.type = "button"; x.onclick = function () { hap(); b[2]() }; h.appendChild(x);
    });
    loadClip();
    var idea = el("input"), make = el("button", "go", "✨ Create it"); idea.placeholder = "…or describe a character"; idea.dir = "auto"; idea.enterKeyHint = "go"; idea.maxLength = 200; make.type = "button";
    make.onclick = function () { hap(); create(idea.value) }; idea.onkeydown = function (e) { if (e.key === "Enter") create(idea.value) };
    h.appendChild(idea); h.appendChild(make);
    h.appendChild(el("small", "", "Your drawing stays on this phone unless you tap Talk. The camera view is sent to the AI only when you tap “What do you see?”.")); h.appendChild(file);
    ov.insertBefore(h, ov.firstChild);
  }
  async function create(words) {
    words = String(words || "").trim(); if (!words || !ov) return;
    clear(); var wait = el("div", "say", "Creating your character…"); ov.appendChild(wait);
    var base = (function () { try { return WORKER_BASE_URL } catch (e) { return "https://phraortes-api.esmaeilimatin20.workers.dev" } })();
    var full = words + ", one single friendly character, full body, facing the viewer, arms held away from the body, legs apart, thin arms and legs, dark ink outline, storybook illustration, plain flat white background, no shadow, no scenery, no text";
    var ctl = new AbortController(), to = setTimeout(function () { ctl.abort() }, 60000), me = ov;
    try {
      var head = { "Content-Type": "application/json" }; try { Object.assign(head, licenseAuthHeader()) } catch (e) { }
      var r = await fetch(base + "/api/img", { method: "POST", headers: head, signal: ctl.signal, body: JSON.stringify({ prompt: full, width: 1024, height: 1024, seed: Math.floor(Math.random() * 1e6), quality: "standard", engine: "auto" }) });
      if (!r.ok) throw new Error("HTTP " + r.status);
      var blob = await r.blob(); clearTimeout(to); if (!blob.size || blob.type.indexOf("image") !== 0) throw new Error("bad image");
      if (ov !== me || !wait.isConnected) return;
      var u = URL.createObjectURL(blob), im = new Image(); im.onload = function () { URL.revokeObjectURL(u); if (ov === me) fromImage(im) }; im.onerror = function () { home("That picture could not be opened.") }; im.src = u;
    } catch (e) { clearTimeout(to); if (ov === me && wait.isConnected) home("I couldn't create it just now. Try again, or photograph your own drawing.") }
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
    S = { photo: photo, cut: cut, parts: makeParts(cut.img), cur: {}, vel: {}, next: 0, gnext: 0, gest: 0, round: 0, photos: {}, photoOf: "", wAt: 0, w: 1, waveAt: 0, speed: 0, phase: 0, flipv: 1, blink: -9, blinkAt: 0, open: 0, emo: "", emoEnd: 0, tickle: -9, spinAt: -9, poked: 0, pokes: 0, facing: "user", who: "playful", cam: null, song: null, stride: .05, beat: 0, mood: "", hist: [], chat: false, act: "idle", x: .5, dir: 1, jump: -9, born: performance.now() / 1000, theme: "night", fx: [], lang: "fa", name: "" };
    JOINTS.forEach(function (k) { S.cur[k] = 0; S.vel[k] = 0 });
    try { var who = localStorage.getItem("phr_alive_who"); if (MOODS[who]) S.who = who } catch (e) { }
    try { setFace(findFace(S.parts.core)) } catch (e) { console.warn("[alive] face", e) }
    var bar = el("div", "bar", '<div class="row" data-extra></div><div class="row chat" data-chat></div><div class="sheet" data-p="move"></div><div class="sheet" data-p="world"></div><div class="sheet" data-p="more"></div><div class="dock"></div>');
    var add = function (where, label, fn, keep) { var b = el("button", "", label); b.type = "button"; b.onclick = function () { hap(); fn(b); if (where !== ".dock" && !keep) sheet("") }; bar.querySelector(where).appendChild(b); return b };
    function sheet(name) { bar.querySelectorAll(".sheet").forEach(function (x) { x.classList.toggle("open", x.dataset.p === name && !x.classList.contains("open")) }); bar.querySelectorAll("[data-tab]").forEach(function (x) { var q = bar.querySelector('[data-p="' + x.dataset.tab + '"]'); x.classList.toggle("on", q.classList.contains("open")) }); measure() }
    var P = '[data-p="move"]', Wd = '[data-p="world"]', Mo = '[data-p="more"]';
    var music = el("input"); music.type = "file"; music.accept = "audio/*,.mp3,.m4a,.wav,.aac"; music.hidden = true; music.onchange = function () { songFile(music.files[0]); music.value = "" }; bar.appendChild(music);

    [["walk", "🚶 Walk"], ["dance", "💃 Dance"], ["wave", "👋 Wave"], ["jump", "⤴️ Jump"]].forEach(function (a) {
      var b = add(P, a[1], function () {
        if (a[0] === "jump") { S.jump = performance.now() / 1000; return }
        stopSong(); clearTimeout(S.at); S.waveAt = performance.now() / 1000; S.act = S.act === a[0] ? "idle" : a[0]; if (S.act === "walk" && S.vid) startWalk(); if (S.act === "dance") confetti(cv.width, cv.height); mark();
      }); if (a[0] !== "jump") b.dataset.act = a[0];
    });
    add(P, "🎵 My song", function () { audio(); if (S.song) { stopSong(); S.act = "idle"; mark() } else music.click() });
    add(P, "✊ Game", game);

    [["night", "🌙 Night"], ["room", "🛏 Room"], ["forest", "🌲 Forest"], ["city", "🌆 City"], ["beach", "🏖 Beach"], ["space", "🪐 Space"], ["day", "☀️ Meadow"]].forEach(function (w) {
      var b = add(Wd, w[1], function () { if (S.cam) camera(camBtn); S.j = null; S.theme = w[0]; wmark() }); b.dataset.world = w[0];
    });
    var camBtn = add(Wd, "📷 Camera", camera); camBtn.setAttribute("data-cam", "");
    add(Wd, "🖼 Real photo", function () { if (S.cam) camera(camBtn); realPhoto() });
    add(Wd, "✨ Imagine", makeScene);
    function wmark() { bar.querySelectorAll("[data-world]").forEach(function (b) { b.classList.toggle("on", b.dataset.world === S.theme) }) }

    add(Mo, "🎭 " + MOODS[S.who].label, function (b) { b.textContent = "🎭 " + character() }, true);
    add(Mo, "🙂 Fix face", pickFace).setAttribute("data-fix", "");
    add(Mo, "🗣 فارسی", function (b) { S.lang = S.lang === "fa" ? "en" : "fa"; b.textContent = S.lang === "fa" ? "🗣 فارسی" : "🗣 English"; var i = ov.querySelector("[data-chat] input"); if (i) i.placeholder = S.lang === "fa" ? "چیزی به من بگو…" : "Say something to me…" }, true).setAttribute("data-fa", "");
    add(Mo, "⏺ Record", function () { var row = ov.querySelector("[data-extra]"); row.textContent = ""; var r = el("button", "go", "●"); r.type = "button"; row.appendChild(r); record(r) });
    add(Mo, "🧽 Forget me", forget);
    add(Mo, "✏️ New", function () { home() });

    add(".dock", "💬 Talk", function (b) { sheet(""); talk(b); measure() });
    [["move", "✨ Move"], ["world", "🌍 World"], ["more", "⚙️ More"]].forEach(function (t) { add(".dock", t[1], function () { sheet(t[0]) }).dataset.tab = t[0] });
    wmark();
    var down = null;
    function spot(e) { var r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height] }
    cv.addEventListener("pointerdown", function (e) { down = spot(e) });
    cv.addEventListener("pointerup", function (e) {
      if (!down) return; var a = down, z = spot(e), q = S.hit; down = null;
      if (Math.abs(z[0] - a[0]) > cv.width * .18) return swipe();
      if (q && Math.abs(z[0] - q.x) < q.rx && Math.abs(z[1] - q.y) < q.ry) poke(z[0], z[1]);
    });
    ov.appendChild(bar);
    var vv = W.visualViewport; if (vv) vv.onresize = function () { var k = Math.max(0, W.innerHeight - vv.height - vv.offsetTop); bar.style.transform = k > 80 ? "translateY(" + -k + "px)" : "" };
    measure(); if (W.ResizeObserver) new ResizeObserver(measure).observe(bar);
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
