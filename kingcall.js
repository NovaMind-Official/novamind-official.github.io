/* Phraortes — Video call with Fravartish (kingcall.js)
   A "video call" with the Median king: an animated portrait that blinks, looks, and moves his mouth as he answers.
   Speak or type. Only the words are sent to the AI; the self-view never leaves the phone.
   Public: window.openKingCall(), window.PHR_KING */
(function () {
  "use strict";
  var W = window, D = document;
  if (W.PHR_KING) return;
  var ov, cv, g, raf = 0, run = 0, S = null, stream = null, rec = null;

  var CSS = "#phr-kc{position:fixed;inset:0;z-index:99980;background:#0d0906;color:#f7efdd;font:15px/1.5 -apple-system,system-ui,'Vazirmatn',sans-serif;overflow:hidden}" +
    "#phr-kc>canvas{position:absolute;inset:0;width:100%;height:100%}" +
    "#phr-kc button{font:600 14px -apple-system,system-ui,'Vazirmatn',sans-serif;border:0;border-radius:99px;min-width:48px;height:48px;padding:0 16px;background:rgba(255,255,255,.14);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);color:#fff;cursor:pointer}#phr-kc button.on{background:#fff;color:#14100a}#phr-kc .end{background:#e5484d}" +
    "#phr-kc .hd{position:absolute;top:calc(env(safe-area-inset-top) + 14px);left:0;right:0;text-align:center;text-shadow:0 2px 8px #000;pointer-events:none}#phr-kc .hd b{display:block;font:700 22px 'Vazirmatn',Georgia,serif}#phr-kc .hd span{font-size:13px;opacity:.75;font-variant-numeric:tabular-nums}" +
    "#phr-kc video{position:absolute;top:calc(env(safe-area-inset-top) + 82px);right:14px;width:86px;height:116px;object-fit:cover;border-radius:16px;border:1px solid #ffffff55;transform:scaleX(-1);background:#000;display:none}" +
    "#phr-kc .ft{position:absolute;left:0;right:0;bottom:0;padding:40px 14px calc(env(safe-area-inset-bottom) + 14px);background:linear-gradient(transparent,#000c 45%);display:flex;flex-direction:column;gap:10px}" +
    "#phr-kc .cap{text-align:center;max-height:32vh;overflow:auto;font-weight:600;font-size:16px;unicode-bidi:plaintext;text-shadow:0 2px 6px #000}" +
    "#phr-kc .row{display:flex;gap:8px;justify-content:center}#phr-kc input{flex:1;min-width:0;height:48px;box-sizing:border-box;border-radius:99px;border:1px solid #ffffff30;background:#00000070;color:#fff;font:16px -apple-system,system-ui,'Vazirmatn',sans-serif;padding:0 18px;outline:0;unicode-bidi:plaintext}";

  /* ───────── the portrait ───────── */
  function ell(x, y, rx, ry, c) { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill() }
  function curl(x, y, r, c, dir) { g.strokeStyle = c; g.lineWidth = r * .34; g.lineCap = "round"; g.beginPath(); for (var a = 0; a < 9.5; a += .35) { var k = r * (1 - a / 12), px = x + Math.cos(a * dir) * k, py = y + Math.sin(a * dir) * k; a ? g.lineTo(px, py) : g.moveTo(px, py) } g.stroke() }
  function portrait(w, h, time) {
    var bg = g.createRadialGradient(w / 2, h * .34, w * .05, w / 2, h * .4, h * .7); bg.addColorStop(0, "#5a3a17"); bg.addColorStop(.55, "#24170c"); bg.addColorStop(1, "#0b0705"); g.fillStyle = bg; g.fillRect(0, 0, w, h);
    [.07, .93].forEach(function (p) { g.fillStyle = "#3a2714"; g.fillRect(w * p - w * .05, h * .08, w * .1, h); g.strokeStyle = "#54391c"; g.lineWidth = w * .006; for (var i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(w * p + i * w * .018, h * .12); g.lineTo(w * p + i * w * .018, h); g.stroke() } g.fillStyle = "#8a6427"; g.fillRect(w * p - w * .07, h * .08, w * .14, h * .022) });
    for (var i = 0; i < 26; i++) ell((i * 61 % 100) / 100 * w, ((i * 37 + time * 4) % 100) / 100 * h * .7, w * .003, w * .003, "rgba(255,210,120," + (.15 + .3 * Math.abs(Math.sin(time + i))) + ")");

    var u = Math.min(w, h * .56), cx = w / 2, br = Math.sin(time * 1.5) * u * .006, cy = h * .36 + br;
    var talking = S.speaking, m = talking ? Math.abs(Math.sin(time * 13)) * .7 + Math.abs(Math.sin(time * 7.3)) * .3 : 0;
    var sway = Math.sin(time * .7) * u * .008 + (talking ? Math.sin(time * 3) * u * .007 : 0); cx += sway;
    // robe
    g.fillStyle = "#5b1520"; g.beginPath(); g.moveTo(cx - u * .48, h); g.quadraticCurveTo(cx - u * .42, cy + u * .34, cx - u * .14, cy + u * .26); g.lineTo(cx + u * .14, cy + u * .26); g.quadraticCurveTo(cx + u * .42, cy + u * .34, cx + u * .48, h); g.fill();
    g.strokeStyle = "#d9a83c"; g.lineWidth = u * .025; g.beginPath(); g.moveTo(cx - u * .2, cy + u * .3); g.quadraticCurveTo(cx, cy + u * .72, cx + u * .2, cy + u * .3); g.stroke();
    for (i = 0; i < 9; i++) { var a = i / 8, bx = cx - u * .2 + u * .4 * a, by = cy + u * .3 + Math.sin(a * Math.PI) * u * .21; ell(bx, by, u * .016, u * .016, "#f5d478") }
    // hair behind, face
    for (i = 0; i < 2; i++) { var sd = i ? 1 : -1; ell(cx + sd * u * .2, cy + u * .05, u * .09, u * .17, "#1d120b"); for (var k = 0; k < 4; k++) curl(cx + sd * u * (.21 + (k % 2) * .03), cy - u * .06 + k * u * .07, u * .032, "#3b2617", sd) }
    ell(cx, cy, u * .2, u * .24, "#c88f63");
    ell(cx - u * .197, cy, u * .03, u * .05, "#b97f55"); ell(cx + u * .197, cy, u * .03, u * .05, "#b97f55");
    [-1, 1].forEach(function (s) { ell(cx + s * u * .2, cy + u * .065, u * .014, u * .014, "#f5d478") });
    // eyes
    var blink = (time % 4.2) < .13 ? .12 : 1, lx = Math.sin(time * .9) * u * .007;
    [-1, 1].forEach(function (s) {
      var ex = cx + s * u * .082, ey = cy - u * .025;
      ell(ex, ey, u * .043, u * .024 * blink, "#fbf3e6"); if (blink === 1) { ell(ex + lx, ey, u * .02, u * .021, "#4a2c12"); ell(ex + lx, ey, u * .01, u * .01, "#120a04"); ell(ex + lx + u * .007, ey - u * .007, u * .005, u * .005, "#fff") }
      g.strokeStyle = "#2a190d"; g.lineWidth = u * .009; g.beginPath(); g.ellipse(ex, ey, u * .046, u * .027 * blink, 0, Math.PI, 0); g.stroke();
      g.lineWidth = u * .024; g.beginPath(); g.moveTo(cx + s * u * .03, cy - u * .068); g.quadraticCurveTo(ex, cy - u * .1 - (talking ? m * u * .012 : 0), cx + s * u * .15, cy - u * .062); g.stroke();
    });
    g.strokeStyle = "#9c6440"; g.lineWidth = u * .012; g.beginPath(); g.moveTo(cx - u * .012, cy - u * .03); g.quadraticCurveTo(cx - u * .02, cy + u * .06, cx - u * .033, cy + u * .072); g.quadraticCurveTo(cx, cy + u * .098, cx + u * .033, cy + u * .072); g.stroke();
    // beard
    g.fillStyle = "#24160d"; g.beginPath(); g.moveTo(cx - u * .19, cy + u * .04); g.quadraticCurveTo(cx - u * .08, cy + u * .12, cx, cy + u * .1); g.quadraticCurveTo(cx + u * .08, cy + u * .12, cx + u * .19, cy + u * .04); g.lineTo(cx + u * .17, cy + u * .34 + m * u * .02); g.quadraticCurveTo(cx, cy + u * .46 + m * u * .02, cx - u * .17, cy + u * .34 + m * u * .02); g.closePath(); g.fill();
    [[5, .2, .14], [5, .255, .145], [4, .31, .115], [3, .36, .075]].forEach(function (r, row) { for (var i = 0; i < r[0]; i++) { var x = cx - u * r[2] + (u * r[2] * 2) * (i / (r[0] - 1)); curl(x, cy + u * r[1] + m * u * .016, u * .03, row % 2 ? "#4a2f1b" : "#5a3a22", i < r[0] / 2 ? 1 : -1) } });
    // mouth and moustache
    ell(cx, cy + u * .138 + m * u * .008, u * .052, u * .008 + m * u * .032, "#3a0f10"); if (m > .25) ell(cx, cy + u * .13, u * .032, u * .007, "#f1e6d6");
    ell(cx, cy + u * .147 + m * u * .036, u * .045, u * .011, "#a85a4c");
    g.fillStyle = "#2b1a0f"; g.beginPath(); g.moveTo(cx, cy + u * .1); g.quadraticCurveTo(cx - u * .08, cy + u * .09, cx - u * .135, cy + u * .17); g.quadraticCurveTo(cx - u * .06, cy + u * .135, cx, cy + u * .128); g.quadraticCurveTo(cx + u * .06, cy + u * .135, cx + u * .135, cy + u * .17); g.quadraticCurveTo(cx + u * .08, cy + u * .09, cx, cy + u * .1); g.fill();
    // Median cap with a gold band
    g.fillStyle = "#6d1d27"; g.beginPath(); g.moveTo(cx - u * .215, cy - u * .11); g.quadraticCurveTo(cx - u * .25, cy - u * .39, cx - u * .02, cy - u * .39); g.quadraticCurveTo(cx + u * .26, cy - u * .39, cx + u * .215, cy - u * .11); g.closePath(); g.fill();
    var gold = g.createLinearGradient(cx - u * .22, 0, cx + u * .22, 0); gold.addColorStop(0, "#9a6f1e"); gold.addColorStop(.45 + Math.sin(time) * .15, "#ffe9a3"); gold.addColorStop(1, "#a87c24");
    g.fillStyle = gold; g.beginPath(); g.moveTo(cx - u * .225, cy - u * .175); g.quadraticCurveTo(cx, cy - u * .21, cx + u * .225, cy - u * .175); g.lineTo(cx + u * .218, cy - u * .11); g.quadraticCurveTo(cx, cy - u * .145, cx - u * .218, cy - u * .11); g.closePath(); g.fill();
    for (i = -3; i <= 3; i++) ell(cx + i * u * .058, cy - u * .159 + Math.abs(i) * u * .0035, u * .012, u * .012, i % 2 ? "#2f8f8a" : "#b8323f");
  }
  function frame(now) {
    if (!S) return; raf = requestAnimationFrame(frame);
    portrait(cv.width, cv.height, now / 1000);
  }

  /* ───────── voice and words ───────── */
  function caption(text) { var c = ov && ov.querySelector(".cap"); if (c) c.textContent = text }
  function quiet() { if (!S) return; clearTimeout(S.mt); S.speaking = false; try { speechSynthesis.cancel() } catch (e) { } try { W.PHR_VOICE && W.PHR_VOICE.stop() } catch (e) { } }
  function speak(text) {
    quiet(); if (S.mute) return mouth(text);
    var me = S, fa = /[\u0600-\u06FF]/.test(text);
    mouth(text);
    function device() {
      try {
        var v = speechSynthesis.getVoices().filter(function (x) { return x.lang.toLowerCase().indexOf(fa ? "fa" : "en") === 0 })[0];
        if (fa && !v) return; var u = new SpeechSynthesisUtterance(text); if (v) u.voice = v; u.lang = fa ? "fa-IR" : "en-GB"; u.pitch = .7; u.rate = .95;
        u.onend = function () { if (S === me) { clearTimeout(S.mt); S.speaking = false } }; speechSynthesis.speak(u);
      } catch (e) { }
    }
    var P = W.PHR_VOICE, deep = !fa && P && P.catalogue().filter(function (v) { return v.sp === "zeus" })[0];
    if (!deep) return device();
    Promise.resolve(P.fetch(text, { voice: deep, loud: true })).then(function (a) { if (S !== me || me.mute) return; if (a) P.play(a); else device() }, device);
  }
  function mouth(text) { S.speaking = true; clearTimeout(S.mt); var me = S; S.mt = setTimeout(function () { me.speaking = false }, Math.min(16000, 900 + text.length * 68)) }

  async function reply() {
    var sys = "You are Fravartish (Phraortes), king of the Medes in the 7th century BC, son of Deioces and father of Cyaxares, on a video call with someone from the far future. Stay in character: warm, regal, witty, curious about their world. Answer in the language of their last message (Persian if they write Persian), in at most 3 short sentences, plain spoken words with no markdown or stage directions. Ancient sources about your life are thin (mostly Herodotus): when you are not sure of a historical fact, say so instead of inventing it. For modern questions, answer correctly and helpfully, as a king amazed by the future.";
    var messages = [{ role: "system", content: sys }].concat(S.hist.slice(-10));
    var models = ["google/gemma-4-31b-it:free", "z-ai/glm-5.3:free", "google/gemma-4-26b-a4b-it:free", "openrouter/free"];
    for (var i = 0; i < models.length; i++) {
      try {
        var ctl = new AbortController(), to = setTimeout(function () { ctl.abort() }, 25000);
        var head = { "Content-Type": "application/json" }; try { Object.assign(head, licenseAuthHeader()) } catch (e) { }
        var r = await fetch(OR_GATEWAY_URL, { method: "POST", headers: head, signal: ctl.signal, body: JSON.stringify({ model: models[i], messages: messages }) });
        var d = await r.json(); clearTimeout(to);
        var out = String((d && d.choices && d.choices[0].message.content) || "").replace(/<think>[\s\S]*?<\/think>/g, "").replace(/[*#`_]/g, "").trim();
        if (out) return out.slice(0, 600);
      } catch (e) { }
    }
    return "";
  }
  async function send(text) {
    text = String(text || "").trim(); if (!text || !S || S.busy) return;
    S.busy = true; quiet(); var me = S; caption("…");
    try { speechSynthesis.speak(new SpeechSynthesisUtterance(" ")) } catch (e) { } // unlock speech inside the tap (iOS)
    me.hist.push({ role: "user", content: text });
    var out = await reply(); if (S !== me) return; me.busy = false;
    if (!out) { me.hist.pop(); return caption("ارتباط قطع و وصل شد. دوباره بپرس. · The line broke up, ask again.") }
    me.hist.push({ role: "assistant", content: out }); caption(out); speak(out);
  }
  function listen(b) {
    var SR = W.SpeechRecognition || W.webkitSpeechRecognition;
    if (!SR) return caption("Voice input isn't available here. Type instead.");
    if (rec) { rec.stop(); return }
    quiet(); var me = S, heard = "";
    rec = new SR(); rec.lang = S.lang === "fa" ? "fa-IR" : "en-US"; rec.interimResults = true;
    rec.onresult = function (e) { heard = Array.from(e.results).map(function (r) { return r[0].transcript }).join(""); caption(heard) };
    rec.onerror = function (e) { if (e.error !== "no-speech" && e.error !== "aborted") caption("میکروفون کار نکرد؛ تایپ کن. · Mic didn't work, type instead.") };
    rec.onend = function () { rec = null; b.classList.remove("on"); if (S === me && heard) send(heard) };
    b.classList.add("on"); try { rec.start() } catch (e) { rec = null; b.classList.remove("on") }
  }

  function close() {
    run++; cancelAnimationFrame(raf); quiet(); if (rec) { rec.onend = null; try { rec.abort() } catch (e) { } rec = null }
    if (S) clearInterval(S.tick); if (stream) stream.getTracks().forEach(function (x) { x.stop() }); stream = null; S = null; if (ov) ov.remove(); ov = null;
  }
  function open() {
    close();
    if (!D.getElementById("phr-kc-css")) { var st = D.createElement("style"); st.id = "phr-kc-css"; st.textContent = CSS; D.head.appendChild(st) }
    try { W.closeAllDropMenus && W.closeAllDropMenus() } catch (e) { }
    ov = D.createElement("div"); ov.id = "phr-kc"; ov.setAttribute("role", "dialog");
    ov.innerHTML = '<canvas></canvas><div class="hd"><b>فرورتیش</b><span>Calling…</span></div><video playsinline muted autoplay></video>' +
      '<div class="ft"><div class="cap"></div><div class="row"><input type="text" enterkeyhint="send" placeholder="بپرس… · Ask the king" aria-label="Message"><button type="button" data-send aria-label="Send">➤</button></div>' +
      '<div class="row"><button type="button" data-mic aria-label="Speak">🎙</button><button type="button" data-lang>فا</button><button type="button" data-cam aria-label="My camera">📷</button><button type="button" data-mute aria-label="Mute">🔊</button><button type="button" class="end" data-end>End call</button></div></div>';
    D.body.appendChild(ov); cv = ov.querySelector("canvas"); g = cv.getContext("2d");
    var dpr = Math.min(2, W.devicePixelRatio || 1); cv.width = Math.round(cv.clientWidth * dpr); cv.height = Math.round(cv.clientHeight * dpr);
    S = { hist: [], speaking: false, mute: false, lang: "fa", busy: false };
    var me = S, q = function (s) { return ov.querySelector(s) }, input = q("input"), t0 = 0;
    var go = function () { var v = input.value; if (!v.trim() || S.busy) return; input.value = ""; input.blur(); send(v) };
    q("[data-send]").onclick = go; input.onkeydown = function (e) { if (e.key === "Enter" && !e.isComposing) go() };
    q("[data-mic]").onclick = function () { listen(this) };
    q("[data-lang]").onclick = function () { S.lang = S.lang === "fa" ? "en" : "fa"; this.textContent = S.lang === "fa" ? "فا" : "EN" };
    q("[data-mute]").onclick = function () { S.mute = !S.mute; this.textContent = S.mute ? "🔇" : "🔊"; if (S.mute) quiet() };
    q("[data-end]").onclick = close;
    q("[data-cam]").onclick = async function () {
      var v = q("video"), b = this;
      if (stream) { stream.getTracks().forEach(function (x) { x.stop() }); stream = null; v.style.display = "none"; b.classList.remove("on"); return }
      try { var s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: false }); if (S !== me || stream) return void s.getTracks().forEach(function (x) { x.stop() }); stream = s; v.srcObject = s; v.style.display = "block"; b.classList.add("on") }
      catch (e) { caption("دسترسی دوربین داده نشد. · Camera not allowed.") }
    };
    raf = requestAnimationFrame(frame);
    S.tick = setInterval(function () {
      if (!t0) return; var s = Math.floor((Date.now() - t0) / 1000); q(".hd span").textContent = "Ecbatana · " + Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
    }, 500);
    setTimeout(function () { if (S !== me) return; t0 = Date.now(); var hi = "درود بر تو، مسافر آینده! من فرورتیش، پادشاه مادها. چه می‌خواهی بدانی؟"; if (!S.hist.length && !S.busy) { caption(hi); speak(hi) } }, 1400);
  }
  W.openKingCall = open;
  W.PHR_KING = { open: open, close: close };
})();
