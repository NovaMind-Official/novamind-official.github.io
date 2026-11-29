/* Phraortes — Agent Console (console.js)
   A full-screen terminal-style cockpit that opens when the agent is called. It only listens to events from wake.js
   (PHR_CON.ev) and sends typed commands back through PHR_WAKE.run. */
(function () {
  "use strict";
  var W = window, D = document;
  var LS = function (k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v) } catch (e) {} return null };
  var root, logEl, vizC, vctx, stEl, bigEl, micEl, upEl, liveEl, dockLine, inp;
  var S = { open: false, m3: null, dock: false, state: "idle", t0: Date.now(), raf: 0, idle: 0, amp: 0, lines: 0 };
  var COL = { idle: "#3f8a68", wake: "#00c985", cmd: "#00ff9c", think: "#46ffd2", say: "#b8ffdf", off: "#3f8a68", armed: "#3f8a68" };
  var NAME = { idle: "STANDBY", off: "STANDBY", armed: "TAP TO ARM", wake: "SAY “HEY PHRAORTES”", cmd: "LISTENING", think: "THINKING", say: "RESPONDING" };

  function css() {
    if (D.getElementById("cn-css")) return;
    var s = D.createElement("style"); s.id = "cn-css";
    s.textContent = [
      "#cn{--g:#00ff9c;--a:#00ff9c;--b:#46ffd2;--m:#b8ffdf;position:fixed;inset:0;z-index:9500;display:flex;flex-direction:column;background:radial-gradient(120% 55% at 50% 0,#06251a 0,#030a07 55%,#020504 100%);color:#c9ffe6;font:12.5px/1.6 ui-monospace,'SF Mono','Space Mono',Menlo,monospace;transform:translateY(102%);visibility:hidden;transition:transform .55s cubic-bezier(.2,.85,.2,1),visibility 0s .55s;padding-top:env(safe-area-inset-top);overscroll-behavior:contain;-webkit-user-select:none;user-select:none}",
      "#cn.open{transform:none;visibility:visible;transition:transform .55s cubic-bezier(.2,.85,.2,1)}",
      "#cn:before{content:'';position:absolute;inset:0;background:linear-gradient(rgba(111,227,160,.045) 1px,transparent 1px) 0 0/100% 30px,linear-gradient(90deg,rgba(111,227,160,.045) 1px,transparent 1px) 0 0/30px 100%;mask-image:radial-gradient(90% 70% at 50% 25%,#000 20%,transparent 80%);-webkit-mask-image:radial-gradient(90% 70% at 50% 25%,#000 20%,transparent 80%);pointer-events:none}",
      "#cn:after{content:'';position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(0,0,0,.22) 0 1px,transparent 1px 3px);pointer-events:none;mix-blend-mode:multiply;opacity:.7}",
      "#cn>*{position:relative;z-index:1}",
      "#cn .cn-top{display:flex;align-items:center;justify-content:space-between;padding:12px 16px 8px}",
      "#cn .cn-brand{display:flex;align-items:center;gap:9px;font-weight:700;letter-spacing:.22em;font-size:12px;color:#e9fff1}",
      "#cn .cn-brand i{width:8px;height:8px;border-radius:50%;background:var(--c,#6b7a72);box-shadow:0 0 12px var(--c,#6b7a72);animation:cnp 1.6s ease-in-out infinite}",
      "#cn .cn-brand b{color:var(--a);font-weight:700}",
      "@keyframes cnp{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.45;transform:scale(1.5)}}",
      "#cn .cn-btns{display:flex;gap:8px}",
      "#cn button{font:inherit;color:inherit;-webkit-tap-highlight-color:transparent}",
      "#cn .cn-btns button{width:34px;height:34px;border-radius:10px;border:1px solid rgba(111,227,160,.28);background:rgba(111,227,160,.06);color:#bff5d3;font-size:15px;line-height:1;display:flex;align-items:center;justify-content:center}",
      "#cn .cn-btns button:active{background:rgba(111,227,160,.2)}",
      "#cn .cn-stat{display:none;gap:14px;flex-wrap:wrap;padding:0 16px 8px;font-size:10.5px;letter-spacing:.14em;color:#6f8a7c;border-bottom:1px solid rgba(111,227,160,.12)}",
      "#cn .cn-stat em{font-style:normal;color:#bff5d3}",
      "#cn .cn-hero{position:relative;height:292px;flex:none;display:flex;align-items:flex-end;justify-content:center}",
      "#cn canvas{position:absolute;inset:0;width:100%;height:100%}",
      "#cn .cn-big{position:relative;text-align:center;pointer-events:none;padding-bottom:6px}",
      "#cn .cn-big b{display:block;font-size:12px;letter-spacing:.3em;color:var(--c,#6b7a72);text-shadow:0 0 18px var(--c,#6b7a72);font-weight:700}",
      "#cn .cn-big span{display:block;margin-top:6px;font-size:11px;color:#7d968a;letter-spacing:.06em;max-width:230px;min-height:16px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
      "#cn .cn-log{flex:1;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:10px 16px 6px;border-top:1px solid rgba(111,227,160,.12);-webkit-user-select:text;user-select:text;mask-image:linear-gradient(transparent,#000 22px);-webkit-mask-image:linear-gradient(transparent,#000 22px)}",
      "#cn .cd{margin:0 0 9px;border:1px solid rgba(0,255,156,.3);border-radius:16px;background:linear-gradient(160deg,rgba(0,255,156,.07),rgba(0,255,156,.015));overflow:hidden;animation:cnin .3s ease both;flex:none}",
      "@keyframes cnin{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}",
      "#cn .cd .h{display:flex;justify-content:space-between;padding:7px 12px;border-bottom:1px solid rgba(0,255,156,.12);font-size:9.5px;letter-spacing:.16em;font-weight:700;color:var(--g)}",
      "#cn .cd .h em{font-style:normal;color:#4d7e6a;font-weight:600}",
      "#cn .cd .x{padding:9px 12px;white-space:pre-wrap;word-break:break-word;color:#e3fff1;font-size:12.5px;line-height:1.65}",
      "#cn .cd.sys{border-color:rgba(0,255,156,.14);background:none}#cn .cd.sys .h{color:#4d7e6a}#cn .cd.sys .x{color:#5f917c;font-size:11px;padding:6px 12px}",
      "#cn .cd.err{border-color:rgba(255,107,107,.5)}#cn .cd.err .h{color:#ff8b8b}#cn .cd.err .x{color:#ffb8b8}",
      "#cn .cd.ans .x{color:#f0fff8;font-size:13px}",
      "#cn .cd.live .x:after{content:'▍';margin-inline-start:2px;animation:cnb .9s steps(1) infinite}",
      "@keyframes cnb{50%{opacity:0}}",
      "#cn .cd.stage .sg{position:relative;height:230px;background:radial-gradient(70% 60% at 50% 62%,#0b2a1e,#030a07);overflow:hidden}",
      "#cn .cd.stage .pb{height:3px;background:rgba(0,255,156,.12)}#cn .cd.stage .pb i{display:block;height:100%;width:0;background:var(--g);box-shadow:0 0 10px var(--g);transition:width .4s}",
      "#cn .cn-log{display:flex;flex-direction:column}",
      "#cn .cn-chips{display:none!important}",
      "#cn .cn-chips{display:flex;gap:7px;overflow-x:auto;padding:8px 16px 6px;scrollbar-width:none;flex:none}",
      "#cn .cn-chips::-webkit-scrollbar{display:none}",
      "#cn .cn-chips button{flex:none;padding:7px 12px;border-radius:999px;border:1px solid rgba(111,227,160,.26);background:rgba(111,227,160,.05);color:#a5e8c3;font-size:11.5px;white-space:nowrap}",
      "#cn .cn-chips button:active{background:rgba(111,227,160,.22)}",
      "#cn form{flex:none;display:flex;align-items:center;gap:10px;margin:4px 12px calc(12px + env(safe-area-inset-bottom));padding:6px 6px 6px 14px;border-radius:16px;border:1px solid rgba(111,227,160,.32);background:rgba(4,12,9,.8);box-shadow:0 0 0 1px rgba(0,0,0,.4) inset,0 0 26px rgba(111,227,160,.07)}",
      "#cn form:focus-within{border-color:var(--g);box-shadow:0 0 22px rgba(111,227,160,.18)}",
      "#cn form .ps{color:var(--a);font-weight:700}",
      "#cn input{flex:1;min-width:0;background:none;border:0;outline:0;color:#eafff3;font:inherit;font-size:16px;-webkit-user-select:text;user-select:text}",
      "#cn input::placeholder{color:#4d6358}",
      "#cn form button{width:38px;height:38px;border-radius:12px;border:1px solid rgba(111,227,160,.3);background:rgba(111,227,160,.08);color:var(--g);display:flex;align-items:center;justify-content:center;flex:none}",
      "#cn form button.go{display:none}#cn form #cn-mic{width:44px;height:44px;border-radius:14px;background:var(--g);color:#02140c;border-color:var(--g);box-shadow:0 0 22px rgba(0,255,156,.45)}",
      "#cn form #cn-mic:not(.on){background:rgba(0,255,156,.1);color:var(--g);box-shadow:none}",
      "#cn svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}",
      /* docked HUD bar */
      "#cn .cn-dockline{display:none}",
      "#cn.dock{inset:auto 10px calc(10px + env(safe-area-inset-bottom)) 10px;height:auto;border-radius:18px;border:1px solid rgba(111,227,160,.3);padding-top:0;box-shadow:0 14px 40px rgba(0,0,0,.6),0 0 30px rgba(111,227,160,.08);background:rgba(4,9,7,.94);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);overflow:hidden}",
      "#cn.dock .cn-stat,#cn.dock .cn-hero,#cn.dock .cn-log,#cn.dock .cn-chips,#cn.dock form{display:none}",
      "#cn.dock .cn-top{padding:10px 12px 4px}",
      "#cn.dock .cn-dockline{display:block;padding:0 14px 11px;color:#9bd9b8;font-size:11.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
      "#cn.dock:before,#cn.dock:after{display:none}",
      "#cn.dock .cn-top{cursor:pointer}"
    ].join("\n");
    D.head.appendChild(s);
  }

  function esc(t) { return String(t == null ? "" : t).replace(/[&<>]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c] }) }
  function ts() { var d = new Date(); return ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2) + ":" + ("0" + d.getSeconds()).slice(-2) }

  function build() {
    if (root) return;
    css();
    root = D.createElement("div"); root.id = "cn"; root.setAttribute("role", "dialog"); root.setAttribute("aria-label", "Agent console");
    root.innerHTML =
      '<div class="cn-top" id="cn-top"><div class="cn-brand"><i></i>PHRAORTES<b>//AGENT</b></div><div class="cn-btns"><button id="cn-dock" aria-label="Minimize"><svg viewBox="0 0 24 24"><path d="M5 12h14"/></svg></button><button id="cn-x" aria-label="Close"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div></div>' +
      '<div class="cn-dockline" id="cn-dl">standby</div>' +
      '<div class="cn-stat"><span>STATE <em id="cn-st">STANDBY</em></span><span>MIC <em id="cn-mc">OFF</em></span><span>LANG <em id="cn-lg">EN</em></span><span>UP <em id="cn-up">00:00</em></span></div>' +
      '<div class="cn-hero"><canvas id="cn-cv"></canvas><div class="cn-big"><b id="cn-big">STANDBY</b><span id="cn-live"></span></div></div>' +
      '<div class="cn-log" id="cn-log"></div>' +
      '<div class="cn-chips" id="cn-chips"></div>' +
      '<form id="cn-f" autocomplete="off"><input id="cn-in" placeholder="Type a command…" enterkeyhint="send" autocapitalize="off" autocorrect="off" spellcheck="false"><button class="go" type="submit" aria-label="Run"></button><button type="button" id="cn-mic" aria-label="Voice"><svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg></button></form>';
    D.body.appendChild(root);
    logEl = root.querySelector("#cn-log"); stEl = root.querySelector("#cn-st"); bigEl = root.querySelector("#cn-big"); micEl = root.querySelector("#cn-mc");
    upEl = root.querySelector("#cn-up"); liveEl = root.querySelector("#cn-live"); dockLine = root.querySelector("#cn-dl"); inp = root.querySelector("#cn-in");
    vizC = root.querySelector("#cn-cv"); vctx = vizC.getContext("2d");
    var CH = ["capture this", "make an image of a lion at sunset", "open the board", "draw a circle", "set a timer for 5 minutes", "remember my gym is at 7", "what do you remember", "my routines", "open photos", "plot y = x^2", "close console"];
    var ch = root.querySelector("#cn-chips");
    CH.forEach(function (c) { var b = D.createElement("button"); b.type = "button"; b.textContent = c; b.onclick = function () { run(c) }; ch.appendChild(b) });
    root.querySelector("#cn-x").onclick = function (e) { e.stopPropagation(); close() };
    root.querySelector("#cn-dock").onclick = function (e) { e.stopPropagation(); dock(true) };
    root.querySelector("#cn-top").onclick = function () { if (S.dock) dock(false) };
    root.querySelector("#cn-f").onsubmit = function (e) { e.preventDefault(); var v = inp.value.trim(); if (!v) return; inp.value = ""; inp.blur(); run(v) };
    root.querySelector("#cn-mic").onclick = function () {
      var w = W.PHR_WAKE; if (!w) return;
      w.setEnabled(!w.enabled()); setTimeout(paintMic, 60);
    };
    root.addEventListener("pointerdown", function () { clearTimeout(S.idle) }, true);
    W.addEventListener("resize", sizeCanvas);
  }

  function paintMic() {
    if (!root) return;
    var on = W.PHR_WAKE && W.PHR_WAKE.enabled && W.PHR_WAKE.enabled();
    micEl.textContent = on ? "LIVE" : "OFF"; micEl.style.color = on ? "#6fe3a0" : "#ff8f8f";
    var m = root.querySelector("#cn-mic"); m.classList.toggle("on", !!on);
    var l = (W.PHR_WAKE && W.PHR_WAKE.lang && W.PHR_WAKE.lang()) || "en-US"; root.querySelector("#cn-lg").textContent = l.slice(0, 2).toUpperCase();
  }

  /* ---------- log ---------- */
  var LBL = { sys: "SYSTEM", int: "UNDERSTOOD", exe: "RUNNING", ok: "DONE", ans: "RESULT", err: "ERROR", hear: "" };
  function line(kind, tag, text, live) {
    build();
    if (kind === "hear") return { textContent: "", parentNode: null };
    var el = D.createElement("div"); el.className = "cd " + kind + (live ? " live" : "");
    el.innerHTML = '<div class="h"><span>' + (LBL[kind] || tag) + '</span><em>' + ts() + '</em></div><div class="x" dir="auto"></div>';
    var x = el.querySelector(".x"); x.textContent = text || "";
    logEl.appendChild(el); S.lines++;
    while (logEl.children.length > 40) logEl.removeChild(logEl.firstChild);
    logEl.scrollTop = logEl.scrollHeight;
    return x;
  }
  function typeOut(kind, tag, text) {
    text = String(text || ""); var x = line(kind, tag, "", true), n = Math.max(1, Math.ceil(text.length / 38)), i = 0;
    (function step() { i = Math.min(text.length, i + n); x.textContent = text.slice(0, i); logEl.scrollTop = logEl.scrollHeight; if (i < text.length) setTimeout(step, 24); else x.parentNode.classList.remove("live") })();
  }
  /* live 3D build mirrored into the console (called by model3d.js while a model streams in) */
  function m3(sp, fin) {
    try {
      var M = W.PHR_MODEL3D; if (!M || !sp || !S.open) return;
      build();
      if (!S.m3 || !S.m3.card.parentNode) {
        var card = D.createElement("div"); card.className = "cd stage";
        card.innerHTML = '<div class="h"><span>🧊 LIVE BUILD</span><em class="n">0</em></div><div class="sg"></div><div class="pb"><i></i></div>';
        logEl.appendChild(card); logEl.scrollTop = logEl.scrollHeight;
        S.m3 = { card: card, api: null, host: card.querySelector(".sg"), n: card.querySelector(".n"), bar: card.querySelector(".pb i") };
      }
      var o = S.m3;
      if (!o.api) o.api = M.mount(o.host, sp, { look: "space" });
      var r = o.api.live(sp); o.n.textContent = r.n + " PARTS";
      o.bar.style.width = (fin ? 100 : Math.min(92, r.n * 6)) + "%";
      if (fin) { o.n.textContent = r.n + " PARTS · DONE"; }
    } catch (e) { console.warn("[console m3]", e); }
  }
  var liveX = null;
  function intent(c) {
    var s = String(c).toLowerCase();
    if (/board|draw|sketch|plot|circle|cube|line|تخته|بکش|رسم/.test(s)) return ["BOARD", "board.draw"];
    if (/timer|alarm|remind|تایمر|زنگ|یادآور/.test(s)) return ["HANDS", "hands.timer"];
    if (/remember|recall|forget|what do you remember|یادت باشه|یادته|فراموش/.test(s)) return ["BRAIN", "brain.memory"];
    if (/routine|habit|every (day|morning|night)|روتین|هر روز/.test(s)) return ["BRAIN", "brain.routine"];
    if (/^(capture|scan)|اسکن|کپچر/.test(s)) return ["DEVICE", "capture.action"];
    if (/(make|generate|create|imagine).*(image|picture|photo|logo|poster|wallpaper)|عکس.*بساز/.test(s)) return ["LLM", "image.studio"];
    if (/photo|picture|file|camera|عکس|فایل|دوربین/.test(s)) return ["DEVICE", "device.pick"];
    if (/mission|research for me|background|ماموریت|مأموریت/.test(s)) return ["MISSION", "mission.run"];
    return ["LLM", "model.chat"];
  }

  /* ---------- state ---------- */
  function setState(m) {
    S.state = m; if (!root) return;
    var c = COL[m] || COL.idle; root.style.setProperty("--c", c);
    var n = NAME[m] || "STANDBY"; stEl.textContent = n; bigEl.textContent = n; stEl.style.color = c;
    paintMic();
  }

  /* ---------- visualiser ---------- */
  function sizeCanvas() {
    if (!vizC) return; var r = vizC.getBoundingClientRect(), d = Math.min(2, W.devicePixelRatio || 1);
    vizC.width = Math.max(2, r.width * d); vizC.height = Math.max(2, r.height * d); vctx.setTransform(d, 0, 0, d, 0, 0); vizC._w = r.width; vizC._h = r.height;
  }
  var PT = null;
  function rgb(h) { h = h.replace("#", ""); return parseInt(h.slice(0, 2), 16) + "," + parseInt(h.slice(2, 4), 16) + "," + parseInt(h.slice(4, 6), 16) }
  function frame(t) {
    S.raf = 0; if (!S.open || S.dock) return;
    var w = vizC._w || 300, h = vizC._h || 280, m = S.state, C = rgb(COL[m] || COL.idle), sec = t / 1000, x = vctx;
    var k = Math.min(w / 390, h / 330), cx = w / 2, cy = h * .5 - 6, i, a, N = 150;
    var target = m === "cmd" ? 1 : m === "say" ? .85 : m === "think" ? .55 : m === "wake" ? .26 : .1;
    S.amp += (target - S.amp) * .06; var A = S.amp;
    if (!PT) { PT = []; for (i = 0; i < 90; i++) PT.push({ a: Math.random() * 6.283, r: 92 + Math.random() * 100, s: (Math.random() - .5) * .25, z: .5 + Math.random() * 1.3, o: .2 + Math.random() * .7 }) }
    x.clearRect(0, 0, w, h); x.lineCap = "round";
    var g = x.createRadialGradient(cx, cy, 0, cx, cy, 170 * k); g.addColorStop(0, "rgba(" + C + "," + (.14 + A * .22) + ")"); g.addColorStop(.4, "rgba(" + C + ",.07)"); g.addColorStop(1, "rgba(" + C + ",0)"); x.fillStyle = g; x.fillRect(0, 0, w, h);
    /* radial spectrum */
    var r0 = 78 * k, spd = m === "think" ? 7 : 4;
    for (i = 0; i < N; i++) {
      a = i / N * 6.2832 - 1.5708;
      var n = Math.abs(Math.sin(i * .37 + sec * spd * .5) * Math.cos(i * .11 + sec * 1.3 + 1)) * .55 + Math.abs(Math.sin(i * 1.9 - sec * 5.5)) * .3 + (m === "cmd" ? Math.abs(Math.sin(i * 5.1 + sec * 11)) * .5 : 0);
      var len = (3 + n * 62 * A + (m === "wake" ? 3 + Math.sin(sec * 1.4 + i * .3) * 2 : 0)) * k;
      x.strokeStyle = "rgba(" + C + "," + Math.min(1, .3 + len / (40 * k)) + ")"; x.lineWidth = 2 * k;
      x.beginPath(); x.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); x.lineTo(cx + Math.cos(a) * (r0 + len), cy + Math.sin(a) * (r0 + len)); x.stroke();
      x.strokeStyle = "rgba(" + C + ",.12)"; x.beginPath(); x.moveTo(cx + Math.cos(a) * (r0 - 3 * k), cy + Math.sin(a) * (r0 - 3 * k)); x.lineTo(cx + Math.cos(a) * (r0 - 3 * k - len * .35), cy + Math.sin(a) * (r0 - 3 * k - len * .35)); x.stroke();
    }
    function ring(r, lw, al, dash, off) { x.save(); x.strokeStyle = "rgba(" + C + "," + al + ")"; x.lineWidth = lw; if (dash) { x.setLineDash(dash); x.lineDashOffset = off || 0 } x.beginPath(); x.arc(cx, cy, r * k, 0, 7); x.stroke(); x.restore() }
    ring(72, 1.2, .6); ring(66, .8, .3, [2, 5], sec * 6); ring(122, 1, .25, [1, 6], -sec * 4); ring(138, .8, .18);
    /* tick ring (rotates slowly) */
    for (i = 0; i < 120; i++) { a = i / 120 * 6.2832 + sec * .06; var tl = (i % 10 ? 3 : 8) * k; x.strokeStyle = "rgba(" + C + "," + (i % 10 ? .26 : .7) + ")"; x.lineWidth = 1; x.beginPath(); x.moveTo(cx + Math.cos(a) * 138 * k, cy + Math.sin(a) * 138 * k); x.lineTo(cx + Math.cos(a) * (138 * k + tl), cy + Math.sin(a) * (138 * k + tl)); x.stroke() }
    /* scanner arcs */
    x.shadowColor = "rgb(" + C + ")"; x.shadowBlur = 12;
    function arc(r, a0, len, lw, al) { x.strokeStyle = "rgba(" + C + "," + al + ")"; x.lineWidth = lw * k; x.beginPath(); x.arc(cx, cy, r * k, a0, a0 + len); x.stroke() }
    var sp = .35 + A * 1.4 + (m === "think" ? 1.6 : 0);
    arc(122, sec * sp, 1.2, 2.4, 1); arc(122, sec * sp + 3.1, .6, 2.4, .85); arc(60, -sec * sp * 1.3, 1.5, 2, .9); arc(60, -sec * sp * 1.3 + 3.2, .9, 2, .55); arc(150, sec * sp * .6 + 1, .9, 1.6, .8);
    x.shadowBlur = 0;
    /* particles */
    for (i = 0; i < PT.length; i++) { var p = PT[i]; p.a += p.s * .01 * (1 + A * 2); x.fillStyle = "rgba(" + C + "," + (p.o * (.55 + .45 * Math.sin(sec * 2 + i))) + ")"; x.beginPath(); x.arc(cx + Math.cos(p.a) * p.r * k, cy + Math.sin(p.a) * p.r * k, p.z * k, 0, 7); x.fill() }
    /* plasma core */
    var cr = 50 * k * (1 + Math.sin(sec * 2.2) * .02 * (1 + A * 3));
    g = x.createRadialGradient(cx - 8 * k, cy - 10 * k, 2, cx, cy, cr); g.addColorStop(0, "#eafff6"); g.addColorStop(.25, "rgb(" + C + ")"); g.addColorStop(.7, "rgba(" + C + ",.45)"); g.addColorStop(1, "rgba(0,50,30,.7)");
    x.shadowColor = "rgb(" + C + ")"; x.shadowBlur = 40 * k; x.fillStyle = g; x.beginPath(); x.arc(cx, cy, cr, 0, 7); x.fill(); x.shadowBlur = 0;
    x.lineWidth = 1.6 * k; for (var q = 0; q < 4; q++) { x.strokeStyle = "rgba(2,30,20," + (.75 - q * .14) + ")"; x.beginPath(); for (var tt = -44; tt <= 44; tt += 2) { var yy = cy + (q - 1.5) * 9 * k + Math.sin(tt * .22 + q * 1.3 + sec * (2 + A * 6)) * (4 + 8 * A + (m === "wake" ? 1 : 0)) * k * Math.cos(tt / 44 * 1.4); tt == -44 ? x.moveTo(cx + tt * k, yy) : x.lineTo(cx + tt * k, yy) } x.stroke() }
    /* HUD tags */
    x.font = "600 " + Math.round(8.5 * Math.max(1, k)) + "px ui-monospace,Menlo,monospace"; x.fillStyle = "rgba(" + C + ",.7)"; x.textAlign = "left";
    var on = W.PHR_WAKE && W.PHR_WAKE.enabled && W.PHR_WAKE.enabled(), lg = ((W.PHR_WAKE && W.PHR_WAKE.lang && W.PHR_WAKE.lang()) || "en-US").slice(0, 2).toUpperCase();
    x.fillText("MIC " + (on ? "LIVE" : "OFF"), 14, 22); x.fillText("LANG " + lg, 14, 35); x.textAlign = "right"; x.fillText("NEURAL LINK", w - 14, 22); x.fillText(NAME[m] === "SAY “HEY PHRAORTES”" ? "ARMED" : (NAME[m] || ""), w - 14, 35);
    S.raf = requestAnimationFrame(frame);
  }
  function kick() { if (!S.raf && S.open && !S.dock) S.raf = requestAnimationFrame(frame) }

  /* ---------- open / close / dock ---------- */
  var booted = false;
  function boot() {
    if (booted) return; booted = true;
    var L = [["sys", "SYS", "agent core online · voice " + (W.SpeechRecognition || W.webkitSpeechRecognition ? "ok" : "unavailable") + " · " + ["hands", "board", "brain", "mission"].filter(function (k) { return W["PHR_" + k.toUpperCase()] }).length + " modules"]];
    L.forEach(function (l) { line(l[0], l[1], l[2]) });
  }
  function open() {
    build(); clearTimeout(S.idle);
    S.open = true; root.classList.add("open"); dock(false, true);
    setTimeout(function () { sizeCanvas(); kick() }, 30); setTimeout(sizeCanvas, 600);
    setState(S.state === "idle" ? ((W.PHR_WAKE && W.PHR_WAKE.state && W.PHR_WAKE.state().mode) || "idle") : S.state);
    boot(); paintMic();
  }
  function close() { if (!root) return; S.open = false; S.dock = false; root.classList.remove("open", "dock"); clearTimeout(S.idle) }
  function dock(v, silent) {
    build(); S.dock = !!v; root.classList.toggle("dock", !!v);
    if (v) { if (!S.open) { S.open = true; root.classList.add("open") } }
    else { setTimeout(function () { sizeCanvas(); kick() }, 30); try { logEl.scrollTop = logEl.scrollHeight } catch (e) {} }
  }
  function armIdle() { clearTimeout(S.idle); S.idle = setTimeout(function () { if (S.open && !S.dock && S.state === "wake") dock(true) }, 9000) }

  /* ---------- running commands from the console ---------- */
  function run(cmd) {
    var w = W.PHR_WAKE; if (!w || !w.run) { line("err", "ERR", "agent core not ready"); return }
    if (/^(close|hide|dismiss)\s+(the\s+)?console|کنسول.*(ببند|بسته)/i.test(cmd)) { line("hear", "USR", cmd); close(); return }
    w.run(cmd);
  }

  /* ---------- events from wake.js ---------- */
  function ev(t, a, b) {
    if (t === "wake") { open(); line("sys", "SYS", "wake word detected"); return }
    if (t === "mode") {
      setState(a); if (S.open) { dockLine && (dockLine.textContent = NAME[a] || ""); kick() }
      if (a === "wake") armIdle(); else clearTimeout(S.idle);
      if (a === "wake" || a === "cmd") liveEl && (liveEl.textContent = ""); return;
    }
    if (!root) { if (t === "cmd") { build() } else return }
    if (t === "hear") { liveEl.textContent = ""; return }
    if (t === "cmd") {
      var it = intent(a); line("int", "INT", it[1].replace(".", " · ") + "   →   " + it[0].toLowerCase());
      if (/BOARD|DEVICE|MISSION/.test(it[0]) && S.open && !/^close/i.test(a)) setTimeout(function () { dock(true) }, 1400);
      return;
    }
    if (t === "done") { typeOut("ok", "OK", a || "done"); if (S.dock) dockLine.textContent = "✓ " + (a || "done"); return }
    if (t === "answer") { typeOut("ans", "ANS", a); if (S.dock) dockLine.textContent = "« " + String(a).slice(0, 90); return }
    if (t === "err") { line("err", "ERR", a); return }
    if (t === "say") { liveEl && (liveEl.textContent = String(a).slice(0, 60)); return }
  }

  W.PHR_CON = { open: open, close: close, dock: dock, ev: ev, run: run, isOpen: function () { return S.open }, log: function (k, tg, t) { line(k, tg, t) }, m3: m3 };
})();
