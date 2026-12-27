/* Phraortes — Tools menu v4 (toolsmenu.js)
   Calm on purpose: search, your four favourites, five folders. Folders open in place; ☆ pins a tool to the top.
   It reads the real tool tiles (so every tool added by any script shows up) and a tap runs the original tile. */
(function () {
  "use strict";
  var W = window, D = document, KEY = "phr_tm_fav";
  var LS = function (k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v) } catch (e) { } return null };
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c] }) }
  var cat = "", q = "", built = false, tiles = [];
  var DEF = ["Living drawing", "Magic hand", "Treasure hunt", "Call the King"], fav;
  try { fav = JSON.parse(LS(KEY)) } catch (e) { } if (!Array.isArray(fav)) fav = DEF.slice();
  if (!LS("phr_tm_new1")) { LS("phr_tm_new1", "1"); fav = DEF.slice(); LS(KEY, JSON.stringify(fav)) }

  function svg(d, w) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + (w || 1.7) + '" stroke-linecap="round" stroke-linejoin="round">' + d + "</svg>" }
  /* id, english, persian, icon, tool names. A tool not listed here lands in "Work". */
  var CATS = [
    ["make", "Create", "ساخت", svg('<path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3"/>'), ["3D Studio", "Wonder lab", "Living drawing", "Call the King", "Create image", "Image Studio", "Make video", "Video Studio", "Doc Studio", "3D inside", "Canvas", "Templates"]],
    ["see", "Camera & labs", "دوربین و آزمایشگاه", svg('<rect x="3" y="7" width="18" height="13" rx="4"/><circle cx="12" cy="13.5" r="3.5"/><path d="M8.5 7l1.5-3h4l1.5 3"/>'), ["Treasure hunt", "Magic hand", "Live camera", "Lens", "Photo Solve", "Sim lab", "Space lab", "Dice lab"]],
    ["study", "Study", "درس", svg('<path d="M2 9l10-5 10 5-10 5zM6 11.5V17c3.5 2.5 8.500 2.500 12 0v-5.500"/>'), ["Exam Mode", "Daily Challenge", "Lab Report", "Review", "Focus Timer", "Study Together"]],
    ["work", "Work", "کار", svg('<rect x="3" y="8" width="18" height="12" rx="3"/><path d="M9 8V5h6v3M3 13h18"/>'), ["Deep Research", "Analyze Data", "Projects", "Tasks", "Build", "Agent Studio", "Agent Pro", "Live Dashboard", "Workspace"]],
    ["me", "My assistant", "دستیار من", svg('<circle cx="12" cy="8" r="3.500"/><path d="M5 20c0-4 3-6 7-6s7 2 7 6"/>'), ["Memory", "My Assistants", "Search & Backup", "Siri Links"]]
  ];
  function catOf(n) { for (var i = 0; i < CATS.length; i++) if (CATS[i][4].indexOf(n) >= 0) return CATS[i][0]; return "work" }

  function css() {
    if (D.getElementById("tm-css")) return; var s = D.createElement("style"); s.id = "tm-css";
    s.textContent = [
      // index.html forces the old grid back with an ID-level selector, so this one has to be stronger
      "html body:not(#_):not(#__) #tools-menu.tm3 > .menu-header-label,html body:not(#_):not(#__) #tools-menu.tm3 > .tool-group-label,html body:not(#_):not(#__) #tools-menu.tm3 > .tools-grid,html body:not(#_):not(#__) #tools-menu.tm3 > .tw{display:none!important}",
      "#tools-menu.tm3{max-height:84vh!important;overflow-y:auto!important;overflow-x:hidden!important;-webkit-overflow-scrolling:touch;padding-bottom:calc(10px + env(safe-area-inset-bottom))!important}",
      "#tm2{--ink:#f4f1ea;--mut:rgba(244,241,234,.48);--fill:rgba(255,255,255,.055);--ln:rgba(255,255,255,.075);--ac:var(--p,#E8C468);box-sizing:border-box;width:100%;min-width:0;padding:4px 16px 8px;color:var(--ink);font-family:-apple-system,system-ui,'Vazirmatn',sans-serif}",
      "body.light-theme #tm2{--ink:#211a0e;--mut:rgba(33,26,14,.52);--fill:rgba(60,45,15,.055);--ln:rgba(60,45,15,.09)}",
      "#tm2 button{font:inherit;color:inherit;background:none;border:0;padding:0;cursor:pointer;-webkit-tap-highlight-color:transparent}",
      "#tm2 svg{display:block}",
      "#tm2 .sb{display:flex;align-items:center;gap:10px;height:44px;padding:0 14px;border-radius:14px;background:var(--fill);color:var(--mut)}#tm2 .sb svg{width:17px;height:17px;flex:none}",
      "#tm2 .sb input{flex:1;min-width:0;background:none;border:0;outline:0;color:var(--ink);font-size:16px;-webkit-user-select:text;user-select:text}#tm2 .sb input::placeholder{color:var(--mut)}",
      "#tm2 .fv{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin-top:16px}",
      "#tm2 .fv button{display:flex;flex-direction:column;align-items:center;gap:9px;min-width:0;padding:15px 3px 12px;border-radius:18px;background:var(--fill)}#tm2 .fv .mi{color:var(--ac)}#tm2 .fv svg{width:24px;height:24px}",
      "#tm2 .fv span.n{font-size:11.5px;font-weight:600;line-height:1.25;text-align:center;max-width:100%;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;min-height:2.5em}",
      "#tm2 .ls{margin-top:16px;border-radius:18px;background:var(--fill);overflow:hidden}",
      "#tm2 .rw{display:flex;align-items:center;min-width:0}#tm2 .rw+.rw{border-top:1px solid var(--ln)}",
      "#tm2 .go{flex:1;min-width:0;display:flex;align-items:center;gap:14px;min-height:60px;padding:8px 14px;text-align:start}#tm2 .go:active{background:var(--fill)}",
      "#tm2 .go .mi{flex:none;width:22px;height:22px;opacity:.9}#tm2 .go .mi svg{width:22px;height:22px}",
      "#tm2 .tx{flex:1;min-width:0}#tm2 .tx b{display:block;font-size:15.5px;font-weight:600}#tm2 .tx small{display:block;margin-top:2px;font-size:12px;color:var(--mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
      "#tm2 .cv{color:var(--mut);font-size:20px;line-height:1}[dir=rtl] #tm2 .cv{transform:scaleX(-1)}",
      "#tm2 .st{flex:none;width:46px;height:46px;display:grid;place-items:center;color:var(--mut)}#tm2 .st svg{width:18px;height:18px}#tm2 .st.on{color:var(--ac)}#tm2 .st.on svg{fill:currentColor}",
      "#tm2 .hd{display:flex;align-items:center;gap:6px;margin-top:12px}#tm2 .hd b{font-size:20px;font-weight:700}#tm2 .bk{width:38px;height:38px;font-size:28px;line-height:1;color:var(--ac)}[dir=rtl] #tm2 .bk{transform:scaleX(-1)}",
      "#tm2 .ft{display:flex;justify-content:center;gap:26px;margin-top:14px}#tm2 .ft button{display:flex;align-items:center;gap:7px;padding:8px 2px;font-size:13px;color:var(--mut)}#tm2 .ft svg{width:16px;height:16px}",
      "#tm2 .em{text-align:center;padding:28px 0;color:var(--mut);font-size:14px}"
    ].join("\n");
    D.head.appendChild(s);
  }

  function read() {
    var m = D.getElementById("tools-menu"); if (!m) return [];
    var out = [], seen = {};
    [].forEach.call(m.querySelectorAll(".tool-tile"), function (t) {
      var n = (t.querySelector(".tt-n") || {}).textContent; if (!n) return; n = n.trim(); if (seen[n]) return; seen[n] = 1;
      var grid = t.closest(".tools-grid"), lab = grid && grid.previousElementSibling, g = lab && lab.classList.contains("tool-group-label") ? lab.textContent.trim() : "More";
      var st = t.getAttribute("style") || "", mm = /--tile-color:\s*([^;]+)/.exec(st), ic = t.querySelector(".tt-ic");
      out.push({ n: n, s: ((t.querySelector(".tt-s") || {}).textContent || "").trim(), g: g, c: mm ? mm[1].trim() : "#E8C468", i: ic ? ic.innerHTML : "", el: t });
    });
    if (!seen["Image Studio"]) out.unshift({ n: "Image Studio", s: "Engine · size · quality · prompt", g: "Create", c: "#E8C468", i: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="1.8"/><path d="M4 18l5-5 4 4 3-3 4 4"/><path d="M17.5 3.5v3M16 5h3" stroke-width="1.6"/></svg>', el: { click: function () { if (W.PHR_IMG && W.PHR_IMG.openStudio) W.PHR_IMG.openStudio() } } });
    if (!seen["Video Studio"]) out.unshift({ n: "Video Studio", s: "Describe it · watch it made · save MP4", g: "Create", c: "#E8C468", i: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="13" height="14" rx="3"/><path d="M16 10l5-3v10l-5-3z"/></svg>', el: { click: function () { if (W.PHR_VIDEO && W.PHR_VIDEO.open) W.PHR_VIDEO.open() } } });
    if (!seen["Agent Studio"]) out.unshift({ n: "Agent Studio", s: "Plan · crew · skills · goals · apps", g: "Create", c: "#E8C468", i: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="3.2"/><path d="M5 20c0-3.6 3-6 7-6s7 2.4 7 6"/><path d="M19 3v4M17 5h4"/></svg>', el: { click: function () { if (W.PHR_AP && W.PHR_AP.open) W.PHR_AP.open() } } });
    return out;
  }
  var STAR = svg('<path d="M12 4l2.400 5 5.500.800-4 3.900 1 5.500-4.900-2.600-4.900 2.600 1-5.500-4-3.900 5.500-.800z"/>');
  function by(n) { return tiles.filter(function (t) { return t.n === n })[0] }
  function rows(list) {
    var fa = D.documentElement.dir === "rtl";
    return '<div class="ls">' + list.map(function (t) {
      var on = fav.indexOf(t.n) >= 0;
      return '<div class="rw"><button type="button" class="go" data-n="' + esc(t.n) + '"><span class="mi">' + t.i + '</span><span class="tx"><b>' + esc(t.n) + "</b>" + (t.s ? "<small>" + esc(t.s) + "</small>" : "") + '</span></button><button type="button" class="st' + (on ? " on" : "") + '" data-f="' + esc(t.n) + '" aria-pressed="' + on + '" aria-label="' + (fa ? "سنجاق" : "Pin") + " " + esc(t.n) + '">' + STAR + "</button></div>";
    }).join("") + "</div>";
  }
  function view() {
    var fa = D.documentElement.dir === "rtl", qq = q.trim().toLowerCase();
    if (qq) {
      var hit = tiles.filter(function (t) { return (t.n + " " + t.s + " " + t.g).toLowerCase().indexOf(qq) >= 0 });
      return hit.length ? rows(hit) : '<div class="em">' + (fa ? "ابزاری پیدا نشد" : "No tool matches") + "</div>";
    }
    var c = CATS.filter(function (x) { return x[0] === cat })[0];
    if (c) {
      var inCat = tiles.filter(function (t) { return catOf(t.n) === cat });
      var pos = function (t) { var i = c[4].indexOf(t.n); return i < 0 ? 99 : i };
      inCat.sort(function (a, b) { return pos(a) - pos(b) });
      return '<div class="hd"><button type="button" class="bk" data-c="" aria-label="' + (fa ? "بازگشت" : "Back") + '">\u2039</button><b>' + (fa ? c[2] : c[1]) + "</b></div>" + rows(inCat);
    }
    var top = fav.map(by).filter(Boolean).slice(0, 4);
    return (top.length ? '<div class="fv">' + top.map(function (t) { return '<button type="button" data-n="' + esc(t.n) + '"><span class="mi">' + t.i + '</span><span class="n">' + esc(t.n) + "</span></button>" }).join("") + "</div>" : "") +
      '<div class="ls">' + CATS.map(function (c) {
        var inCat = c[4].map(by).filter(Boolean).concat(tiles.filter(function (t) { return catOf(t.n) === c[0] && c[4].indexOf(t.n) < 0 }));
        if (!inCat.length) return "";
        return '<div class="rw"><button type="button" class="go" data-c="' + c[0] + '"><span class="mi">' + c[3] + '</span><span class="tx"><b>' + (fa ? c[2] : c[1]) + "</b><small>" + inCat.slice(0, 3).map(function (t) { return esc(t.n) }).join(" · ") + '</small></span><span class="cv">\u203a</span></button></div>';
      }).join("") + "</div>" +
      '<div class="ft"><button type="button" data-a="chat">' + svg('<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.300-4.300"/>') + (fa ? "جست‌وجو در گفتگو" : "Search this chat") + '</button><button type="button" data-a="pin">' + svg('<path d="M7 4h10v17l-5-4-5 4z"/>') + (fa ? "پیام‌های سنجاق‌شده" : "Pinned messages") + pins() + "</button></div>";
  }
  function pins() { var p = D.getElementById("pinned-msgs-count"), n = p ? parseInt(p.textContent, 10) || 0 : 0; return n ? " (" + n + ")" : "" }
  function render() {
    var box = D.getElementById("tm2"); if (!box) return;
    tiles = read(); if (!tiles.length) return;
    var fa = D.documentElement.dir === "rtl";
    if (!D.getElementById("tm-q")) {
      box.innerHTML = '<label class="sb">' + svg('<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.300-4.300"/>', 2) + '<input id="tm-q" type="search" enterkeyhint="search" autocomplete="off" placeholder="' + (fa ? "جست‌وجوی ابزار" : "Search tools") + '"></label><div id="tm-b"></div>';
      D.getElementById("tm-q").oninput = function () { q = this.value; D.getElementById("tm-b").innerHTML = view() };
    }
    D.getElementById("tm-q").value = q;
    D.getElementById("tm-b").innerHTML = view();
  }
  function run(name) {
    var t = tiles.filter(function (x) { return x.n === name })[0]; if (!t) return;
    try { if (typeof W.closeAllDropMenus === "function") W.closeAllDropMenus() } catch (e) { }
    setTimeout(function () { try { t.el.click() } catch (e) { } }, 30);
  }
  function build() {
    var m = D.getElementById("tools-menu"); if (!m) return false;
    css(); if (built && D.getElementById("tm2")) return true;
    var box = D.createElement("div"); box.id = "tm2"; m.appendChild(box); m.classList.add("tm3"); built = true;
    box.addEventListener("click", function (e) {
      var b = e.target.closest("[data-n],[data-c],[data-a],[data-f]"); if (!b) return;
      if (b.hasAttribute("data-f")) { var n = b.dataset.f, i = fav.indexOf(n); if (i >= 0) fav.splice(i, 1); else { fav.unshift(n); fav = fav.slice(0, 4) } LS(KEY, JSON.stringify(fav)); try { W.haptic && W.haptic("light") } catch (x) { } render() }
      else if (b.hasAttribute("data-c")) { cat = b.dataset.c; render(); m.scrollTop = 0 }
      else if (b.dataset.n) run(b.dataset.n);
      else if (b.dataset.a === "chat") { try { W.closeAllDropMenus() } catch (e) { } setTimeout(function () { try { W.openChatSearch() } catch (e) { } }, 30) }
      else if (b.dataset.a === "pin") { try { W.closeAllDropMenus() } catch (e) { } setTimeout(function () { try { W.openPinnedMsgsPanel() } catch (e) { } }, 30) }
    });
    var pend = 0, open = false; new MutationObserver(function (ms) { if (pend) return; if (ms.every(function (x) { return box.contains(x.target) })) return; pend = setTimeout(function () { pend = 0; render() }, 200) }).observe(m, { childList: true, subtree: true, characterData: true });
    new MutationObserver(function () { var o = m.classList.contains("show"); if (o && !open) { q = ""; cat = ""; render() } open = o }).observe(m, { attributes: true, attributeFilter: ["class"] });
    render(); return true;
  }
  W.PHR_TM = { render: render, rebuild: function () { render() } };
  (function wait(n) { if (!build() && n < 80) setTimeout(function () { wait(n + 1) }, 150) })(0);
})();

/* Wonder lab loads from here, so index.html stays as it is */
(function () { var s = document.createElement("script"); s.src = "wonder.js"; document.head.appendChild(s) })();

/* 3D engine, 3D Studio and the long-code fix */
["longcode.js", "real3d.js", "studio3d.js"].forEach(function (f) { var s = document.createElement("script"); s.src = f; s.async = false; document.head.appendChild(s) });
