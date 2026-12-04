/* perf.js — adaptive "lite" mode for weak phones: drops the costly effects (blur, backdrop-filter, endless background
   animation) when the device looks slow or the live frame-rate probe is low. Manual override: PHR_PERF.set(true|false|null). */
(function () {
  "use strict";
  var D = document, KEY = "phr_lite";
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { } return null; }
  var st = D.createElement("style"); st.id = "phr-lite-css";
  st.textContent = "body.lite #aurora{display:none!important}" +
    "body.lite *,body.lite *::before,body.lite *::after{-webkit-backdrop-filter:none!important;backdrop-filter:none!important;text-shadow:none!important}" +
    "body.lite .sph,body.lite .sph-s,body.lite .sph-glow,body.lite .hq-r,body.lite .hall-dashboard *,body.lite .phr-orb *{animation:none!important}" +
    "body.lite .sph-glow{filter:none!important}" +
    "body.lite .msg-wrap,body.lite .phr-w{animation-duration:.01s!important}";
  D.head.appendChild(st);
  function apply(on) { D.body.classList.toggle("lite", !!on); }
  function weak() {
    try {
      var n = navigator, c = n.hardwareConcurrency || 8, m = n.deviceMemory || 8;
      if (n.connection && n.connection.saveData) return true;
      if (window.matchMedia && matchMedia("(prefers-reduced-motion:reduce)").matches) return true;
      return c <= 4 || m <= 3;
    } catch (e) { return false; }
  }
  function probe(done) {
    var f = 0, t0 = 0, dead = 0;
    function tick(t) { if (D.hidden) { dead = 1; return done(60); } if (!t0) t0 = t; f++; if (t - t0 < 1500) requestAnimationFrame(tick); else done(f / ((t - t0) / 1000)); }
    requestAnimationFrame(tick);
  }
  var pref = ls(KEY);
  function boot() {
    if (pref === "1") return apply(true);
    if (pref === "0") return;
    if (weak()) apply(true);
    setTimeout(function () { probe(function (fps) { if (fps < 42 && !D.body.classList.contains("lite")) { apply(true); ls(KEY, "auto"); } }); }, 3500);
    if (pref === "auto") apply(true);
  }
  window.PHR_PERF = { set: function (v) { ls(KEY, v === null ? null : v ? "1" : "0"); apply(v === null ? weak() : v); }, on: function () { return D.body.classList.contains("lite"); } };
  if (D.body) boot(); else D.addEventListener("DOMContentLoaded", boot);
})();
