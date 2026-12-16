/* Phraortes · Code runner v2 — replaces the old ▶ Run.
   · HTML: live preview (phone / tablet / desktop frames, fullscreen, reload, download, open in tab) + console + one-line REPL
   · JavaScript: runs in a Web Worker (infinite loops are killed after 5 s, top-level await works); DOM code falls back to a sandboxed frame
   · Python: Pyodide in a Worker (first run downloads ~10 MB), print / errors / last expression
   · SVG: rendered preview · errors show the exact line · "Fix with AI" sends the error back to the model
   · window.PHR_CHECK(code, lang) → headless error check used by the auto-fix loop */
(function () {
"use strict";
var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c] }) };
var FA = /[\u0600-\u06ff]/.test(document.documentElement.lang || "") || (document.documentElement.lang || "").indexOf("fa") === 0;
var T = function (en, fa) { return FA ? fa : en };
var PYV = "https://cdn.jsdelivr.net/pyodide/v0.26.4/full/";
var uid = 0;

/* ---------- code that runs INSIDE the sandbox (as text) ---------- */
function bridge(id) {
  return '<script>(function(){var P=parent,ID=' + JSON.stringify(id) + ';function ser(a){try{if(a instanceof Error)return a.stack||a.message;if(a===undefined)return"undefined";if(typeof a==="object"&&a!==null){var seen=[];return JSON.stringify(a,function(k,v){if(typeof v==="function")return"[Function]";if(typeof v==="object"&&v){if(seen.indexOf(v)>-1)return"[Circular]";seen.push(v)}return v},2)}return String(a)}catch(e){return String(a)}}' +
    'function post(o){o.__cr=ID;try{P.postMessage(o,"*")}catch(e){}}' +
    '["log","info","warn","error","debug"].forEach(function(l){var o=console[l];console[l]=function(){post({t:"log",l:l,m:[].slice.call(arguments).map(ser).join(" ")});try{o.apply(console,arguments)}catch(e){}}});' +
    'console.table=function(d){post({t:"log",l:"log",m:ser(d)})};' +
    'window.addEventListener("error",function(e){if(e.target&&e.target!==window&&e.target.tagName){post({t:"log",l:"warn",m:"Failed to load <"+e.target.tagName.toLowerCase()+"> "+(e.target.src||e.target.href||"")});return}post({t:"err",m:e.message,line:e.lineno,col:e.colno})},true);' +
    'window.addEventListener("unhandledrejection",function(e){var r=e.reason;post({t:"err",m:"Unhandled promise rejection: "+(r&&r.message||ser(r))})});' +
    'try{localStorage.getItem("x")}catch(e){var m={},st={getItem:function(k){return k in m?m[k]:null},setItem:function(k,v){m[k]=String(v)},removeItem:function(k){delete m[k]},clear:function(){m={}},key:function(i){return Object.keys(m)[i]||null}};Object.defineProperty(st,"length",{get:function(){return Object.keys(m).length}});["localStorage","sessionStorage"].forEach(function(n){try{Object.defineProperty(window,n,{value:st,configurable:true})}catch(e){}})}' +
    'window.addEventListener("message",function(e){var d=e.data;if(d&&d.__eval===ID){try{var r=(0,eval)(d.code);if(r&&typeof r.then==="function"){r.then(function(v){post({t:"log",l:"result",m:ser(v)})},function(x){post({t:"err",m:String(x)})})}else post({t:"log",l:"result",m:ser(r)})}catch(x){post({t:"err",m:x&&x.message||String(x)})}}});' +
    'window.addEventListener("load",function(){post({t:"loaded"})});})()<\/script>';
}
function injectHtml(code, id) {
  var b = bridge(id), c = String(code);
  if (/<head[^>]*>/i.test(c)) return c.replace(/<head[^>]*>/i, function (m) { return m + b });
  if (/<html[^>]*>/i.test(c)) return c.replace(/<html[^>]*>/i, function (m) { return m + "<head>" + b + "</head>" });
  if (/<!doctype/i.test(c)) return c.replace(/<!doctype[^>]*>/i, function (m) { return m + "<head>" + b + "</head>" });
  return "<!doctype html><html><head><meta charset=utf-8><meta name=viewport content='width=device-width,initial-scale=1'>" + b + "</head><body>" + c + "</body></html>";
}
function workerSrc(code, id) { /* single-line header keeps user line numbers = (reported line - 1) */
  var h = '(function(){var ID=' + JSON.stringify(id) + ';function ser(a){try{if(a instanceof Error)return a.stack||a.message;if(a===undefined)return"undefined";if(typeof a==="object"&&a!==null)return JSON.stringify(a,null,2);return String(a)}catch(e){return String(a)}}function post(o){o.__cr=ID;postMessage(o)}["log","info","warn","error","debug"].forEach(function(l){console[l]=function(){post({t:"log",l:l,m:[].slice.call(arguments).map(ser).join(" ")})}});console.table=function(d){post({t:"log",l:"log",m:ser(d)})};self.alert=function(m){console.log(m)};self.prompt=function(){return null};self.confirm=function(){return true};self.__post=post;self.__ser=ser})();(async function(){var __t=Date.now();try{';
  var tail = ';}catch(e){var __l=0,__m=/:(\\d+):\\d+/.exec(String(e&&e.stack||"").split("\\n").filter(function(x){return x.indexOf("blob:")>-1})[0]||"");if(__m)__l=+__m[1];__post({t:"err",m:(e&&e.message)||String(e),line:__l})}__post({t:"done",ms:Date.now()-__t})})();';
  return h + "\n" + code + "\n" + tail;
}
function pySrc(code, id) {
  return 'var ID=' + JSON.stringify(id) + ';function post(o){o.__cr=ID;postMessage(o)}post({t:"status",m:"Loading Python…"});importScripts(' + JSON.stringify(PYV + "pyodide.js") + ');(async function(){var __t=Date.now();try{var py=await loadPyodide({indexURL:' + JSON.stringify(PYV) + ',stdout:function(s){post({t:"log",l:"log",m:s})},stderr:function(s){post({t:"log",l:"error",m:s})}});post({t:"status",m:"Running…"});var code=' + JSON.stringify(code) + ';try{await py.loadPackagesFromImports(code)}catch(e){}var r=await py.runPythonAsync(code);if(r!==undefined&&r!==null){var s;try{s=String(r)}catch(e){s="[object]"}post({t:"log",l:"result",m:s})}}catch(e){var m=String(e&&e.message||e),mm=/File "<exec>", line (\\d+)/.exec(m);post({t:"err",m:m.split("\\n").slice(-3).join("\\n"),line:mm?+mm[1]:0})}post({t:"done",ms:Date.now()-__t})})();';
}
var DOMRE = /\b(document|window|localStorage|sessionStorage|alert|confirm|prompt|navigator|requestAnimationFrame|HTMLElement|canvas|getElementById|querySelector|addEventListener)\b/;

/* ---------- panel ---------- */
var CSS = ".cr{border-top:1px solid rgba(255,255,255,.08);background:rgba(0,0,0,.38);font-family:'Fira Code',monospace}.cr.fs{position:fixed;inset:0;z-index:9999;background:#0b0d12;display:flex;flex-direction:column;padding-top:env(safe-area-inset-top)}.cr-bar{display:flex;align-items:center;gap:4px;padding:6px 8px;border-bottom:1px solid rgba(255,255,255,.06);flex-wrap:wrap}.cr-bar button{background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.1);color:#ddd;border-radius:8px;font-size:12px;min-width:34px;height:30px;padding:0 9px;cursor:pointer}.cr-bar button.on{background:rgba(120,160,255,.25);border-color:rgba(120,160,255,.6);color:#fff}.cr-bar .sp{flex:1}.cr-st{font-size:11px;color:#8a93a6;padding:0 6px}.cr-st.ok{color:#7fdc8f}.cr-st.bad{color:#ff6b61}.cr-body{position:relative}.cr.fs .cr-body{flex:1;display:flex;flex-direction:column;min-height:0}.cr-pv{background:#e9ebef;display:flex;justify-content:center;padding:0}.cr.fs .cr-pv{flex:1;min-height:0}.cr-pv.dev{padding:10px 0;background:#14171f}.cr-pv iframe{border:0;background:#fff;width:100%;height:340px;display:block}.cr.fs .cr-pv iframe{height:100%}.cr-pv.dev iframe{border-radius:18px;box-shadow:0 0 0 6px #262b37}.cr-con{padding:8px 12px;font-size:12px;line-height:1.65;max-height:230px;overflow:auto;color:rgba(255,255,255,.85);white-space:pre-wrap;word-break:break-word}.cr.fs .cr-con{max-height:35vh}.cr-con .l-error{color:#ff6b61}.cr-con .l-warn{color:#e3b95a}.cr-con .l-info{color:#7fb4ff}.cr-con .l-result{color:#c3a6ff}.cr-con .l-log{color:#9be3a4}.cr-con .l-sys{color:#6b7385}.cr-rp{display:flex;gap:6px;padding:6px 8px;border-top:1px solid rgba(255,255,255,.06)}.cr-rp input{flex:1;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);border-radius:8px;color:#fff;font:13px 'Fira Code',monospace;padding:6px 9px;min-width:0}.cr-fix{display:none;padding:8px}.cr-fix button{width:100%;background:linear-gradient(135deg,#5b8cff,#9b6bff);border:0;color:#fff;border-radius:10px;height:38px;font-weight:600;font-size:13px}";
function css() { if (document.getElementById("cr-css")) return; var s = document.createElement("style"); s.id = "cr-css"; s.textContent = CSS; document.head.appendChild(s) }

function run(btn, enc, lang) {
  var wrap = btn.closest(".code-block-wrapper"), ex = wrap.querySelector(".cr,.code-run-output");
  if (ex) { if (ex._stop) ex._stop(); ex.remove(); return }
  css(); try { haptic("light") } catch (e) { }
  var code = decodeURIComponent(enc); lang = String(lang || "").toLowerCase();
  var kind = lang === "html" ? "html" : lang === "svg" ? "svg" : lang === "python" || lang === "py" ? "py" : "js";
  if (kind === "js" && DOMRE.test(code)) kind = "jsdom";
  var id = "cr" + (++uid) + "_" + Date.now(), P = document.createElement("div"); P.className = "cr"; var errs = [], logs = 0, frame = null, worker = null, tmo = null, devMode = "full", doneMs = null, curCode = code;
  var hasPV = kind === "html" || kind === "svg" || kind === "jsdom";
  P.innerHTML = '<div class="cr-bar">' + (hasPV ? '<button data-k="pv" class="on">' + T("Preview", "پیش‌نمایش") + '</button>' : "") + '<button data-k="con"' + (hasPV ? "" : ' class="on"') + '>' + T("Console", "کنسول") + ' <span class="n"></span></button>' + (hasPV ? '<button data-k="ph" title="Phone">📱</button><button data-k="tb" title="Tablet">▭</button><button data-k="dk" title="Desktop">🖥</button>' : "") + '<span class="sp"></span><span class="cr-st"></span><button data-k="rl" title="Run again">↻</button>' + (kind === "html" || kind === "svg" ? '<button data-k="dl" title="Download">⬇</button><button data-k="op" title="Open in tab">↗</button>' : "") + (hasPV ? '<button data-k="fs" title="Fullscreen">⛶</button>' : "") + '<button data-k="x" title="Close">✕</button></div><div class="cr-body">' + (hasPV ? '<div class="cr-pv"></div>' : "") + '<div class="cr-con" ' + (hasPV ? 'style="display:none"' : "") + '></div>' + (kind === "html" || kind === "jsdom" ? '<div class="cr-rp" style="display:none"><input placeholder="' + T("JavaScript expression…", "یک عبارت جاوااسکریپت…") + '" autocapitalize="off" autocorrect="off" spellcheck="false"></div>' : "") + '</div><div class="cr-fix"><button>✨ ' + T("Fix with AI", "رفع خطا با هوش مصنوعی") + '</button></div>';
  wrap.appendChild(P);
  var $ = function (s) { return P.querySelector(s) }, con = $(".cr-con"), st = $(".cr-st"), pv = $(".cr-pv"), fixB = $(".cr-fix"), rp = $(".cr-rp");
  function log(l, m) { var d = document.createElement("div"); d.className = "l-" + l; d.textContent = (l === "error" ? "✗ " : l === "warn" ? "⚠ " : l === "result" ? "← " : "") + m; con.appendChild(d); con.scrollTop = con.scrollHeight; if (l !== "sys") { logs++; $(".n").textContent = "(" + logs + ")" } }
  function status(t, c) { st.textContent = t; st.className = "cr-st " + (c || "") }
  function lineOf(n, off) { var ln = n - (off || 0); return ln > 0 ? " (line " + ln + ")" : "" }
  function onErr(o, off) { var m = o.m + lineOf(o.line, off); errs.push(m); log("error", m); status(T("Error", "خطا"), "bad"); fixB.style.display = "block"; if (hasPV) { var b = P.querySelector('[data-k="con"]'); b.style.background = "rgba(255,80,70,.3)" } }
  function stop() { clearTimeout(tmo); if (worker) { worker.terminate(); worker = null } window.removeEventListener("message", onMsg); if (frame && frame.parentNode && kind !== "html" && kind !== "svg" && kind !== "jsdom") frame.remove() }
  P._stop = stop;
  function onMsg(e) {
    var d = e.data; if (!d || d.__cr !== id) return;
    if (d.t === "log") log(d.l, d.m); else if (d.t === "err") onErr(d, kind === "js" ? 1 : 0); else if (d.t === "status") status(d.m); else if (d.t === "loaded") { if (!errs.length) status("✓ " + T("loaded", "بارگذاری شد"), "ok") }
    else if (d.t === "done") { doneMs = d.ms; clearTimeout(tmo); if (!errs.length) { status("✓ " + d.ms + " ms", "ok"); if (!logs) log("sys", T("Finished with no output. Use console.log() / print() to see values.", "بدون خروجی تمام شد. برای دیدن مقدار از console.log() یا print() استفاده کن.")) } if (kind === "js" || kind === "py") { if (worker) { worker.terminate(); worker = null } } }
  }
  function start() {
    stop(); con.innerHTML = ""; errs = []; logs = 0; $(".n").textContent = ""; fixB.style.display = "none"; status(T("Running…", "در حال اجرا…")); window.addEventListener("message", onMsg);
    if (kind === "html" || kind === "jsdom" || kind === "svg") {
      var html = kind === "html" ? injectHtml(curCode, id) : kind === "svg" ? "<!doctype html><html><head>" + bridge(id) + "<meta name=viewport content='width=device-width,initial-scale=1'><style>html,body{margin:0;height:100%;display:flex;align-items:center;justify-content:center;background:#fff}svg{max-width:100%;max-height:100%}</style></head><body>" + curCode + "</body></html>" : "<!doctype html><html><head><meta name=viewport content='width=device-width,initial-scale=1'>" + bridge(id) + "</head><body><script type=\"module\">\n" + curCode + "\n<\/script></body></html>";
      pv.innerHTML = ""; frame = document.createElement("iframe"); frame.setAttribute("sandbox", "allow-scripts allow-forms allow-modals allow-popups allow-pointer-lock"); frame.srcdoc = html; pv.appendChild(frame); P._html = html;
      if (kind === "jsdom") { tmo = setTimeout(function () { if (!errs.length && st.textContent.indexOf("Running") === 0) status("✓", "ok") }, 1500) }
      if (rp) rp.style.display = "flex"; if (kind === "html") setTimeout(function () { if (st.textContent.indexOf("Running") === 0) status("✓ " + T("loaded", "بارگذاری شد"), "ok") }, 3000);
    } else {
      var src = kind === "py" ? pySrc(curCode, id) : workerSrc(curCode, id), url = URL.createObjectURL(new Blob([src], { type: "text/javascript" }));
      try { worker = new Worker(url) } catch (e) { onErr({ m: String(e.message || e) }); return }
      worker.onmessage = function (ev) { onMsg({ data: ev.data }) }; worker.onerror = function (ev) { ev.preventDefault && ev.preventDefault(); onErr({ m: ev.message || "Script error", line: ev.lineno }, kind === "js" ? 1 : 0); if (worker) { worker.terminate(); worker = null } clearTimeout(tmo) };
      var lim = kind === "py" ? 90000 : 5000; tmo = setTimeout(function () { if (worker) { worker.terminate(); worker = null; var m = kind === "py" ? T("Timed out (90 s).", "زمان اجرا تمام شد (۹۰ ثانیه).") : T("Stopped after 5 s — probably an infinite loop.", "بعد از ۵ ثانیه متوقف شد — احتمالاً حلقه‌ی بی‌پایان."); errs.push(m); log("error", m); status(T("Timeout", "تایم‌اوت"), "bad"); fixB.style.display = "block" } }, lim);
    }
  }
  P.addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return; var k = b.dataset.k;
    if (b.parentNode === fixB) { var q = T("Running this code failed:\n", "اجرای این کد خطا داد:\n") + errs.slice(0, 3).join("\n") + T("\n\nFix the problem and reply with the complete corrected code.", "\n\nمشکل را رفع کن و کد کامل اصلاح‌شده را بفرست."); var ui = document.getElementById("ui"); if (ui && window.send) { if (P.classList.contains("fs")) P.classList.remove("fs"); ui.value = q; try { autoResize(ui) } catch (x) { } window.send() } return }
    if (!k) return;
    if (k === "x") { stop(); P.remove(); return }
    if (k === "rl") { start(); return }
    if (k === "pv" || k === "con") { P.querySelectorAll('[data-k="pv"],[data-k="con"]').forEach(function (x) { x.classList.toggle("on", x === b) }); if (pv) pv.style.display = k === "pv" ? "flex" : "none"; con.style.display = k === "con" ? "" : "none"; return }
    if (k === "ph" || k === "tb" || k === "dk") { var w = k === "ph" ? 390 : k === "tb" ? 768 : 0; P.querySelectorAll('[data-k="ph"],[data-k="tb"],[data-k="dk"]').forEach(function (x) { x.classList.toggle("on", x === b && w > 0 && devMode !== k) }); if (devMode === k) { devMode = "full"; w = 0 } else devMode = k; pv.classList.toggle("dev", w > 0); frame.style.width = w ? w + "px" : "100%"; frame.style.maxWidth = "100%"; if (w) P.querySelector('[data-k="' + k + '"]').classList.add("on"); return }
    if (k === "fs") { P.classList.toggle("fs"); b.classList.toggle("on"); return }
    if (k === "dl") { var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([kind === "svg" ? curCode : curCode], { type: kind === "svg" ? "image/svg+xml" : "text/html" })); a.download = kind === "svg" ? "image.svg" : "app.html"; document.body.appendChild(a); a.click(); setTimeout(function () { a.remove() }, 500); return }
    if (k === "op") { var u = URL.createObjectURL(new Blob([kind === "svg" ? curCode : curCode], { type: kind === "svg" ? "image/svg+xml" : "text/html" })); window.open(u, "_blank"); return }
  });
  if (rp) rp.querySelector("input").addEventListener("keydown", function (e) { if (e.key !== "Enter") return; var v = this.value.trim(); if (!v || !frame) return; log("sys", "> " + v); frame.contentWindow.postMessage({ __eval: id, code: v }, "*"); this.value = "" });
  start();
}

/* ---------- headless check used by the auto-fix loop ---------- */
function check(code, lang) {
  return new Promise(function (resolve) {
    lang = String(lang || "").toLowerCase(); var id = "ck" + (++uid), done = false, f = document.createElement("iframe"), w = null;
    function fin(v) { if (done) return; done = true; window.removeEventListener("message", h); try { f.remove() } catch (e) { } if (w) w.terminate(); resolve(v) }
    var off = (lang === "html" || DOMRE.test(code)) ? 0 : 1;
    function h(e) { var d = e.data; if (!d || d.__cr !== id) return; if (d.t === "err") fin(d.m + (d.line - off > 0 ? " (line " + (d.line - off) + ")" : "")); else if (d.t === "done") setTimeout(function () { fin(null) }, 300) }
    window.addEventListener("message", h);
    if (lang === "html") { f.style.display = "none"; f.setAttribute("sandbox", "allow-scripts allow-forms allow-modals"); f.srcdoc = injectHtml(code, id); document.body.appendChild(f); setTimeout(function () { fin(null) }, 2500); return }
    if (DOMRE.test(code)) { f.style.display = "none"; f.setAttribute("sandbox", "allow-scripts allow-modals"); f.srcdoc = "<!doctype html><html><head>" + bridge(id) + "</head><body><script type=\"module\">\n" + code + "\n<\/script></body></html>"; document.body.appendChild(f); setTimeout(function () { fin(null) }, 2000); return }
    try { w = new Worker(URL.createObjectURL(new Blob([workerSrc(code, id)], { type: "text/javascript" }))) } catch (e) { fin(null); return }
    w.onmessage = function (ev) { h({ data: ev.data }) }; w.onerror = function (ev) { fin((ev.message || "Error") + (ev.lineno > 1 ? " (line " + (ev.lineno - 1) + ")" : "")) }; setTimeout(function () { fin(null) }, 3500);
  });
}
window.runCodeBlock = run; window.PHR_CHECK = check; window.PHR_CODERUN = { injectHtml: injectHtml };
})();
