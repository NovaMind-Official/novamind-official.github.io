/* studio2.js — new chat artifacts: gantt (timeline/roadmap), kanban, flow (flowchart), anim (short animation → WebM)
   Each is a ```fence the model writes as JSON; every widget also has an "ask AI to change it" box and undo. */
(function () {
  "use strict";
  var W = window, D = document, PW = W.PHRW;
  if (!PW || W.PHR_S2) return;
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var FA = /[؀-ۿ]/;
  var TX = {
    en: { gantt: "Timeline", kanban: "Board", flow: "Flowchart", anim: "Animation", ask: "Change it… e.g. make it darker", apply: "Apply", undo: "Undo", png: "PNG", svg: "SVG", copy: "Copy", copied: "Copied", err: "Could not read this block", fix: "Fix with AI", working: "Working…", play: "Play", pause: "Pause", rec: "Save video", recing: "Recording…", frame: "Frame PNG", add: "+ Add card", today: "Today", full: "Full screen", fit: "Fit", json: "JSON" },
    fa: { gantt: "خط زمان", kanban: "برد کار", flow: "فلوچارت", anim: "انیمیشن", ask: "تغییر بده… مثلاً تیره‌ترش کن", apply: "اعمال", undo: "بازگشت", png: "PNG", svg: "SVG", copy: "کپی", copied: "کپی شد", err: "این بلوک خوانده نشد", fix: "تعمیر با AI", working: "در حال کار…", play: "پخش", pause: "مکث", rec: "ذخیره ویدیو", recing: "در حال ضبط…", frame: "فریم PNG", add: "+ کارت جدید", today: "امروز", full: "تمام صفحه", fit: "جا بده", json: "JSON" }
  };
  function lang() { try { return (localStorage.getItem("phr_lang") || D.documentElement.lang || "en").slice(0, 2) === "fa" ? "fa" : "en"; } catch (e) { return "en"; } }
  function T(k) { return (TX[lang()] || TX.en)[k] || TX.en[k] || k; }
  var PAL = ["#E8B84A", "#4FD1C5", "#9F7AEA", "#F6866A", "#63B3ED", "#68D391", "#F687B3", "#ECC94B"];

  /* ---------- tolerant JSON ---------- */
  function closeJSON(t) {
    var st = [], inS = false, esc2 = false, last = 0, i, c;
    for (i = 0; i < t.length; i++) { c = t[i]; if (inS) { if (esc2) esc2 = false; else if (c === "\\") esc2 = true; else if (c === '"') inS = false; continue; } if (c === '"') inS = true; else if (c === "{" || c === "[") st.push(c); else if (c === "}" || c === "]") { st.pop(); last = i + 1; if (!st.length) break; } else if (c === "," ) last = i; }
    if (!st.length) return t.slice(0, last || t.length);
    var cut = t.slice(0, last).replace(/,\s*$/, ""); st = []; inS = false; esc2 = false;
    for (i = 0; i < cut.length; i++) { c = cut[i]; if (inS) { if (esc2) esc2 = false; else if (c === "\\") esc2 = true; else if (c === '"') inS = false; continue; } if (c === '"') inS = true; else if (c === "{" || c === "[") st.push(c); else if (c === "}" || c === "]") st.pop(); }
    while (st.length) cut += st.pop() === "{" ? "}" : "]";
    return cut;
  }
  function J(raw) {
    var s = String(raw || "").trim().replace(/^```[a-z0-9]*\s*|\s*```$/gi, ""), a = s.indexOf("{"); if (a < 0) throw new Error("no JSON");
    s = s.slice(a); var b = s.lastIndexOf("}"); if (b > 0) s = s.slice(0, b + 1);
    try { return JSON.parse(s); } catch (e) { }
    var s2 = s.replace(/\/\/[^\n]*/g, "").replace(/,\s*([}\]])/g, "$1"); try { return JSON.parse(s2); } catch (e) { }
    return JSON.parse(closeJSON(s2).replace(/,\s*([}\]])/g, "$1"));
  }
  async function ai(sys, usr) { if (typeof W.fetchAI !== "function") throw new Error("AI unavailable"); var r = await W.fetchAI([{ role: "system", content: sys }, { role: "user", content: usr }], false, false); return String(typeof r === "string" ? r : (r && r.content) || ""); }
  function dl(name, blob) { var a = D.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; D.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000); }
  function svgToPng(svg, w, h, name, scale) {
    var x = new XMLSerializer().serializeToString(svg); if (!/xmlns=/.test(x)) x = x.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"');
    var img = new Image(); img.onload = function () { var c = D.createElement("canvas"); c.width = w * scale; c.height = h * scale; var g = c.getContext("2d"); g.fillStyle = "#0c0a08"; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height); c.toBlob(function (b) { dl(name, b); }, "image/png"); };
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(x);
  }

  /* ---------- CSS ---------- */
  var CSS = ".s2{color:#F4EBDD;font-family:'Space Grotesk','Vazirmatn',system-ui,sans-serif}.s2 *{box-sizing:border-box}" +
    ".s2-body{position:relative;border-top:1px solid rgba(255,255,255,.08);background:#0c0a08;overflow:hidden}" +
    ".s2-sc{overflow:auto;-webkit-overflow-scrolling:touch;scrollbar-width:thin}" +
    ".s2-bar{display:flex;gap:6px;padding:10px 12px 4px;overflow-x:auto;scrollbar-width:none;align-items:center}.s2-bar::-webkit-scrollbar{display:none}" +
    ".s2-b{flex:none;height:34px;padding:0 12px;border-radius:11px;border:1px solid rgba(255,255,255,.13);background:rgba(255,255,255,.06);color:#F4EBDD;font:600 12.5px 'Space Grotesk','Vazirmatn',sans-serif;cursor:pointer;-webkit-tap-highlight-color:transparent}.s2-b.on{background:#F4D98B;color:#1a1206;border-color:#F4D98B}.s2-b:disabled{opacity:.5}" +
    ".s2-in{display:flex;gap:8px;padding:6px 12px 12px}.s2-in input{flex:1;min-width:0;height:42px;border-radius:13px;border:1px solid rgba(244,217,139,.3);background:rgba(255,255,255,.06);color:#fff;padding:0 13px;font:14px 'Space Grotesk','Vazirmatn',sans-serif;outline:0;-webkit-user-select:text;user-select:text}.s2-in .s2-b{height:42px}" +
    ".s2-err{padding:14px;font-size:13.5px;line-height:1.6;color:#ff8d7f}.s2-info{padding:8px 14px 0;font:600 11px 'Space Mono',ui-monospace,monospace;color:#9c9384;letter-spacing:.04em}" +
    ".s2.full .s2-body{position:fixed;inset:0;z-index:10040;border:0}" +
    /* gantt */
    ".gt-svg{display:block}.gt-bar{cursor:pointer}.gt-det{padding:10px 14px;font-size:13px;line-height:1.6;color:#d8cfbd;min-height:42px}.gt-det b{color:#F4D98B}" +
    /* kanban */
    ".kb{display:flex;gap:10px;padding:12px;min-height:200px;align-items:flex-start}.kb-c{flex:none;width:236px;border-radius:16px;background:rgba(255,255,255,.045);border:1px solid rgba(255,255,255,.08);padding:10px;transition:background .15s}.kb-c.over{background:rgba(244,217,139,.12);border-color:rgba(244,217,139,.5)}" +
    ".kb-h{display:flex;justify-content:space-between;align-items:center;padding:2px 4px 10px;font:700 12px 'Space Grotesk','Vazirmatn',sans-serif;letter-spacing:.04em}.kb-h i{font-style:normal;font-weight:600;font-size:11px;padding:2px 8px;border-radius:99px;background:rgba(255,255,255,.09);color:#cfc6b3}" +
    ".kb-k{border-radius:13px;background:#18140f;border:1px solid rgba(255,255,255,.09);padding:10px 11px;margin-bottom:8px;touch-action:pan-y;-webkit-user-select:none;user-select:none;box-shadow:0 6px 16px -10px #000}.kb-k.drag{position:fixed;z-index:10050;pointer-events:none;opacity:.94;transform:rotate(2deg) scale(1.03);box-shadow:0 18px 40px -8px #000;margin:0}.kb-k.ph{opacity:.25}" +
    ".kb-t{font:600 13.5px/1.4 'Space Grotesk','Vazirmatn',sans-serif}.kb-d{font-size:12px;color:#a89f8c;margin-top:4px;line-height:1.5}.kb-m{display:flex;gap:6px;margin-top:8px;flex-wrap:wrap;align-items:center}.kb-g{font:700 10px 'Space Mono',monospace;padding:2px 7px;border-radius:6px;letter-spacing:.04em}.kb-o{margin-inline-start:auto;font-size:11px;color:#9c9384}" +
    ".kb-add{width:100%;height:34px;border-radius:11px;border:1px dashed rgba(255,255,255,.2);background:none;color:#a89f8c;font:600 12px 'Space Grotesk','Vazirmatn',sans-serif;cursor:pointer}" +
    /* flow */
    ".fl-st{height:min(58vh,420px);min-height:260px;touch-action:none;cursor:grab}.fl-st svg{width:100%;height:100%;display:block}" +
    /* anim */
    ".an-st{padding:0;background:#000;display:flex;justify-content:center}.an-st canvas{display:block;width:100%;height:auto;max-height:70vh;object-fit:contain}.s2.full .an-st{align-items:center;height:100%}.an-ctl{display:flex;gap:10px;align-items:center;padding:10px 12px 2px}.an-ctl input[type=range]{flex:1;accent-color:#F4D98B}.an-t{font:600 11px 'Space Mono',monospace;color:#9c9384;min-width:74px;text-align:end}";
  var st = D.createElement("style"); st.id = "s2-css"; st.textContent = CSS; D.head.appendChild(st);

  /* ---------- shell: header + body + bar + "ask AI" ---------- */
  function shell(root, kind, spec, o) {
    var hist = [], cur = spec, cfgRaw = o.raw;
    root.classList.add("s2"); root.setAttribute("dir", FA.test(JSON.stringify(spec).slice(0, 600)) ? "rtl" : "ltr");
    root.innerHTML = '<div class="phr-w-head"><span class="phr-w-badge">' + esc(T(kind)) + '</span><span class="phr-w-title">' + esc(spec.title || "") + '</span></div><div class="s2-body"></div><div class="s2-info"></div><div class="s2-bar"></div><div class="s2-in"><input type="text" placeholder="' + esc(T("ask")) + '" aria-label="ask"><button class="s2-b on" data-a="apply">' + esc(T("apply")) + '</button></div>';
    var body = root.querySelector(".s2-body"), bar = root.querySelector(".s2-bar"), info = root.querySelector(".s2-info"), inp = root.querySelector("input"), self = { body: body, info: info, spec: function () { return cur; } };
    function btn(a, label, on) { var b = D.createElement("button"); b.className = "s2-b" + (on ? " on" : ""); b.setAttribute("data-a", a); b.textContent = label; bar.appendChild(b); return b; }
    var undoB = btn("undo", T("undo")); undoB.hidden = true;
    (o.buttons || []).forEach(function (x) { btn(x[0], x[1]); });
    var fullB = btn("full", T("full"));
    function render(sp) { cur = sp; root.querySelector(".phr-w-title").textContent = sp.title || ""; if (o.destroy) { try { o.destroy(self); } catch (e) { } } body.innerHTML = ""; try { o.render(self, sp); } catch (e) { console.warn("[studio2]", kind, e); body.innerHTML = '<div class="s2-err">' + esc(T("err")) + ": " + esc(e.message || e) + '<div style="margin-top:10px"><button class="s2-b on" data-a="fix">' + esc(T("fix")) + "</button></div></div>"; } }
    async function change(instr, errMsg) {
      var b = root.querySelector('[data-a="apply"]'), old = b.textContent; b.textContent = "…"; b.disabled = true; info.textContent = T("working");
      try { var out = await ai(o.prompt + " Reply with ONLY the complete updated JSON (no fences, no commentary).", (cur ? "Current JSON:\n" + JSON.stringify(cur) + "\n\n" : "Broken JSON:\n" + cfgRaw + "\n\n") + (errMsg ? "It failed: " + errMsg + "\n" : "") + "Request: " + instr); var sp = J(out); if (cur) hist.push(cur); undoB.hidden = !hist.length; render(sp); info.textContent = ""; }
      catch (e) { info.textContent = T("err"); } finally { b.textContent = old; b.disabled = false; }
    }
    root.addEventListener("click", function (e) {
      var t = e.target.closest("[data-a]"); if (!t || !root.contains(t)) return; var a = t.getAttribute("data-a");
      if (a === "apply") { if (inp.value.trim()) { change(inp.value.trim()); inp.value = ""; } }
      else if (a === "fix") change("Fix the JSON so it renders correctly.", "invalid");
      else if (a === "undo") { var p = hist.pop(); if (p) render(p); undoB.hidden = !hist.length; }
      else if (a === "full") { root.classList.toggle("full"); fullB.textContent = root.classList.contains("full") ? "✕" : T("full"); if (o.onResize) setTimeout(function () { o.onResize(self); }, 60); }
      else if (o.action) o.action(a, self, t);
    });
    inp.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); root.querySelector('[data-a="apply"]').click(); } });
    root._s2 = self; self.render = render; self.btn = btn;
    render(spec);
    return self;
  }
  function mk(kind, buildSpec) {
    PW.builders[kind] = function (root) {
      var raw = ""; try { raw = decodeURIComponent(root.getAttribute("data-cfg") || ""); } catch (e) { }
      var spec = null; try { spec = J(raw); } catch (e) { }
      if (!spec) { root.classList.add("s2"); root.innerHTML = '<div class="phr-w-head"><span class="phr-w-badge">' + esc(T(kind)) + '</span></div><div class="s2-err">' + esc(T("err")) + "</div>"; return; }
      buildSpec(root, spec, raw);
    };
  }
  var ALIASES = { gantt: ["gantt", "timeline", "roadmap", "projectplan", "schedule", "گانت"], kanban: ["kanban", "taskboard", "trello", "scrum", "کانبان"], flow: ["flow", "flowchart", "flow-chart", "diagram", "process", "workflow", "فلوچارت"], anim: ["anim", "animation", "video", "motion", "clip", "animate", "انیمیشن"] };
  Object.keys(ALIASES).forEach(function (k) { ALIASES[k].forEach(function (a) { if (!PW.ALIAS[a]) PW.ALIAS[a] = k; }); });

  /* ================================================================ GANTT */
  var DAY = 864e5;
  function pd(v, base) { if (typeof v === "number") return base + v; if (!v) return NaN; var d = Date.parse(String(v)); return isNaN(d) ? NaN : Math.floor(d / DAY); }
  mk("gantt", function (root, spec, raw) {
    var uid = "gt" + Math.random().toString(36).slice(2, 7);
    shell(root, "gantt", spec, {
      raw: raw, buttons: [["png", T("png")], ["svg", T("svg")]],
      prompt: 'You edit Gantt chart JSON: {"title","tasks":[{"n":name,"s":"YYYY-MM-DD"|dayOffset,"e":"YYYY-MM-DD" (or "d":durationDays),"g":group,"o":owner,"p":progress 0-100,"dep":[task names],"m":true for milestone,"c":"#hex"}]}.',
      render: function (S, sp) {
        var tasks = (sp.tasks || []).filter(function (t) { return t && (t.n || t.name); }); if (!tasks.length) throw new Error("no tasks");
        var real = tasks.some(function (t) { return typeof (t.s || t.start) === "string" && !isNaN(Date.parse(t.s || t.start)); }), base = real ? 0 : 0;
        var rows = [], min = 1e12, max = -1e12, gi = {}, gc = 0;
        tasks.forEach(function (t, i) {
          var name = String(t.n || t.name), s = pd(t.s != null ? t.s : t.start, 0), e = pd(t.e != null ? t.e : t.end, 0), d = +(t.d || t.dur || t.days || 0);
          if (isNaN(s)) s = i ? rows[i - 1].e : 0; if (isNaN(e)) e = s + (d || (t.m || t.milestone ? 0 : 5)); if (e < s) e = s;
          var g = t.g || t.group || ""; if (g && gi[g] == null) gi[g] = gc++; var col = t.c || t.color || PAL[(g ? gi[g] : i) % PAL.length];
          rows.push({ n: name, s: s, e: e, g: g, o: t.o || t.owner || "", p: Math.max(0, Math.min(100, +(t.p != null ? t.p : t.progress) || 0)), dep: [].concat(t.dep || t.after || []), m: !!(t.m || t.milestone), c: col });
          min = Math.min(min, s); max = Math.max(max, e);
        });
        var span = Math.max(1, max - min), unit = real ? (span > 200 ? 30 : span > 60 ? 7 : 1) : (span > 60 ? 10 : span > 30 ? 5 : 1);
        var px = Math.max(8, Math.min(46, Math.round(860 / (span / unit + 1) / 1) / 1)) / unit * (unit > 1 ? 1 : 1), pxd = Math.max(5, Math.min(40, 720 / (span + unit)));
        var LW = 118, RH = 36, TH = 44, wTot = LW + (span + unit * 2) * pxd + 20, hTot = TH + rows.length * RH + 14;
        var X = function (v) { return LW + (v - min + unit * .5) * pxd; };
        var g = ['<svg class="gt-svg" id="' + uid + '" width="' + wTot + '" height="' + hTot + '" viewBox="0 0 ' + wTot + " " + hTot + '" font-family="Space Grotesk,Vazirmatn,sans-serif"><rect width="100%" height="100%" fill="#0c0a08"/>'];
        /* grid + scale */
        for (var v = min - (real ? 0 : 0); v <= max + unit; v += unit) {
          var x = X(v), lab = real ? new Date(v * DAY).toLocaleDateString(undefined, unit >= 30 ? { month: "short" } : { month: "short", day: "numeric" }) : (unit > 1 ? "" : "") + (unit === 1 ? "D" + (v - min + 1) : "+" + (v - min));
          g.push('<line x1="' + x + '" y1="' + TH + '" x2="' + x + '" y2="' + hTot + '" stroke="#ffffff" stroke-opacity=".06"/><text x="' + (x + 3) + '" y="26" fill="#8d8575" font-size="10.5" font-weight="600">' + esc(lab) + "</text>");
        }
        rows.forEach(function (r, i) { if (i % 2) g.push('<rect x="0" y="' + (TH + i * RH) + '" width="' + wTot + '" height="' + RH + '" fill="#fff" fill-opacity=".022"/>'); });
        if (real) { var td = Math.floor(Date.now() / DAY); if (td >= min && td <= max) g.push('<line x1="' + X(td) + '" y1="' + (TH - 8) + '" x2="' + X(td) + '" y2="' + hTot + '" stroke="#ff6b5e" stroke-width="1.5" stroke-dasharray="4 3"/><text x="' + (X(td) + 4) + '" y="' + (TH - 12) + '" fill="#ff6b5e" font-size="10" font-weight="700">' + esc(T("today")) + "</text>"); }
        /* deps */
        var byName = {}; rows.forEach(function (r, i) { byName[r.n] = i; });
        rows.forEach(function (r, i) { r.dep.forEach(function (dn) { var j = byName[dn]; if (j == null) return; var a = rows[j], x1 = X(a.e), y1 = TH + j * RH + RH / 2, x2 = X(r.s), y2 = TH + i * RH + RH / 2; g.push('<path d="M' + x1 + " " + y1 + " C" + (x1 + 16) + " " + y1 + " " + (x2 - 16) + " " + y2 + " " + x2 + " " + y2 + '" fill="none" stroke="#F4D98B" stroke-opacity=".5" stroke-width="1.3"/><path d="M' + (x2 - 6) + " " + (y2 - 4) + " L" + x2 + " " + y2 + " L" + (x2 - 6) + " " + (y2 + 4) + '" fill="none" stroke="#F4D98B" stroke-opacity=".7" stroke-width="1.3"/>'); }); });
        /* bars */
        rows.forEach(function (r, i) {
          var y = TH + i * RH, x1 = X(r.s), x2 = Math.max(X(r.e), x1 + 4), c = r.c;
          g.push('<text x="10" y="' + (y + RH / 2 + 4) + '" fill="#e9e1cf" font-size="12" font-weight="600">' + esc(r.n.length > 15 ? r.n.slice(0, 14) + "…" : r.n) + "</text>");
          if (r.m) g.push('<g class="gt-bar" data-i="' + i + '"><path d="M' + x1 + " " + (y + 8) + " l9 10 l-9 10 l-9 -10z" + '" fill="' + c + '" stroke="#0c0a08" stroke-width="2"/></g>');
          else g.push('<g class="gt-bar" data-i="' + i + '"><rect x="' + x1 + '" y="' + (y + 7) + '" width="' + (x2 - x1) + '" height="' + (RH - 14) + '" rx="7" fill="' + c + '" fill-opacity=".28" stroke="' + c + '" stroke-opacity=".9"/>' + (r.p ? '<rect x="' + x1 + '" y="' + (y + 7) + '" width="' + (x2 - x1) * r.p / 100 + '" height="' + (RH - 14) + '" rx="7" fill="' + c + '"/>' : "") + ((x2 - x1) > 54 && r.p ? '<text x="' + (x1 + 8) + '" y="' + (y + RH / 2 + 4) + '" fill="#1a1206" font-size="10.5" font-weight="700">' + r.p + "%</text>" : "") + "</g>");
        });
        g.push("</svg>");
        S.body.innerHTML = '<div class="s2-sc" style="max-height:min(62vh,440px)">' + g.join("") + '</div><div class="gt-det">' + esc(sp.sub || "") + "</div>";
        var det = S.body.querySelector(".gt-det");
        S.body.querySelectorAll(".gt-bar").forEach(function (b) { b.addEventListener("click", function () { var r = rows[+b.getAttribute("data-i")], f = function (v) { return real ? new Date(v * DAY).toLocaleDateString(undefined, { month: "short", day: "numeric" }) : "+" + (v - min); }; det.innerHTML = "<b>" + esc(r.n) + "</b> · " + f(r.s) + (r.m ? "" : " → " + f(r.e) + " (" + (r.e - r.s) + "d)") + (r.p ? " · " + r.p + "%" : "") + (r.o ? " · " + esc(r.o) : "") + (r.g ? " · " + esc(r.g) : ""); }); });
        S.info.textContent = rows.length + " tasks · " + span + (real ? " days" : " units");
        S.dim = [wTot, hTot]; S.uid = uid;
      },
      action: function (a, S) { var svg = S.body.querySelector("svg"); if (!svg) return; if (a === "png") svgToPng(svg, S.dim[0], S.dim[1], "timeline.png", 2); else if (a === "svg") dl("timeline.svg", new Blob([new XMLSerializer().serializeToString(svg)], { type: "image/svg+xml" })); }
    });
  });

  /* ================================================================ KANBAN */
  mk("kanban", function (root, spec, raw) {
    shell(root, "kanban", spec, {
      raw: raw, buttons: [["copy", T("copy")], ["json", T("json")]],
      prompt: 'You edit Kanban board JSON: {"title","columns":[{"n":column name,"cards":[{"t":title,"d":optional detail,"tag":optional label,"p":"high|med|low","o":optional owner}]}]}.',
      render: function (S, sp) {
        var cols = (sp.columns || sp.cols || []).map(function (c) { return { n: c.n || c.name || "", cards: (c.cards || c.items || []).map(function (k) { return typeof k === "string" ? { t: k } : k; }) }; }); if (!cols.length) throw new Error("no columns");
        S.cols = cols;
        var PC = { high: "#ff6b5e", med: "#F4D98B", medium: "#F4D98B", low: "#68D391" };
        var wrap = D.createElement("div"); wrap.className = "s2-sc kb"; S.body.appendChild(wrap);
        function paint() {
          wrap.innerHTML = ""; cols.forEach(function (c, ci) {
            var col = D.createElement("div"); col.className = "kb-c"; col.setAttribute("data-ci", ci);
            col.innerHTML = '<div class="kb-h"><span style="color:' + PAL[ci % PAL.length] + '">● ' + esc(c.n) + "</span><i>" + c.cards.length + "</i></div>";
            c.cards.forEach(function (k, ki) {
              var el = D.createElement("div"); el.className = "kb-k"; el.setAttribute("data-ci", ci); el.setAttribute("data-ki", ki);
              el.innerHTML = '<div class="kb-t">' + esc(k.t || k.n || "") + "</div>" + (k.d ? '<div class="kb-d">' + esc(k.d) + "</div>" : "") + ((k.tag || k.p || k.o) ? '<div class="kb-m">' + (k.tag ? '<span class="kb-g" style="background:' + PAL[(String(k.tag).length) % PAL.length] + '22;color:' + PAL[(String(k.tag).length) % PAL.length] + '">' + esc(k.tag) + "</span>" : "") + (k.p ? '<span class="kb-g" style="background:' + (PC[k.p] || "#888") + '22;color:' + (PC[k.p] || "#888") + '">' + esc(k.p) + "</span>" : "") + (k.o ? '<span class="kb-o">' + esc(k.o) + "</span>" : "") + "</div>" : "");
              drag(el); col.appendChild(el);
            });
            var add = D.createElement("button"); add.className = "kb-add"; add.textContent = T("add"); add.onclick = function () { var t = W.prompt ? W.prompt("") : ""; if (t && t.trim()) { c.cards.push({ t: t.trim() }); paint(); } }; col.appendChild(add);
            wrap.appendChild(col);
          });
        }
        function drag(el) {
          var tm = 0, on = false, ph = null, ox = 0, oy = 0, sx = 0, sy = 0;
          function over(x, y) { var t = D.elementFromPoint(x, y); var c = t && t.closest && t.closest(".kb-c"); wrap.querySelectorAll(".kb-c.over").forEach(function (e) { e.classList.remove("over"); }); if (c && wrap.contains(c)) c.classList.add("over"); return c; }
          el.addEventListener("pointerdown", function (e) {
            sx = e.clientX; sy = e.clientY; clearTimeout(tm);
            tm = setTimeout(function () { on = true; var r = el.getBoundingClientRect(); ox = sx - r.left; oy = sy - r.top; el.style.width = r.width + "px"; el.style.left = r.left + "px"; el.style.top = r.top + "px"; el.classList.add("drag"); try { el.setPointerCapture(e.pointerId); } catch (x) { } try { navigator.vibrate && navigator.vibrate(12); } catch (x) { } wrap.style.touchAction = "none"; }, 230);
          });
          el.addEventListener("pointermove", function (e) { if (!on) { if (Math.abs(e.clientX - sx) > 9 || Math.abs(e.clientY - sy) > 9) clearTimeout(tm); return; } e.preventDefault(); el.style.left = e.clientX - ox + "px"; el.style.top = e.clientY - oy + "px"; over(e.clientX, e.clientY); if (e.clientX > innerWidth - 40) wrap.scrollLeft += 12; else if (e.clientX < 40) wrap.scrollLeft -= 12; });
          function end(e) {
            clearTimeout(tm); if (!on) return; on = false; wrap.style.touchAction = ""; var c = over(e.clientX, e.clientY); wrap.querySelectorAll(".kb-c.over").forEach(function (x) { x.classList.remove("over"); });
            var ci = +el.getAttribute("data-ci"), ki = +el.getAttribute("data-ki");
            if (c) { var to = +c.getAttribute("data-ci"), card = cols[ci].cards.splice(ki, 1)[0], pos = cols[to].cards.length, kids = [].slice.call(c.querySelectorAll(".kb-k:not(.drag)")); for (var i = 0; i < kids.length; i++) { var r = kids[i].getBoundingClientRect(); if (e.clientY < r.top + r.height / 2) { pos = +kids[i].getAttribute("data-ki"); if (ci === to && pos > ki) pos--; break; } } cols[to].cards.splice(pos, 0, card); S.spec().columns = cols; }
            paint();
          }
          el.addEventListener("pointerup", end); el.addEventListener("pointercancel", end);
        }
        paint(); S.paint = paint; S.info.textContent = cols.reduce(function (a, c) { return a + c.cards.length; }, 0) + " cards · " + cols.length + " columns";
      },
      action: function (a, S) {
        var cols = S.cols || [], md = "# " + (S.spec().title || "Board") + "\n\n" + cols.map(function (c) { return "## " + c.n + "\n" + c.cards.map(function (k) { return "- " + (k.t || "") + (k.d ? " — " + k.d : ""); }).join("\n"); }).join("\n\n");
        if (a === "copy") { try { navigator.clipboard.writeText(md); } catch (e) { } var b = S.body.parentNode.querySelector('[data-a="copy"]'); if (b) { var o = b.textContent; b.textContent = T("copied"); setTimeout(function () { b.textContent = o; }, 1200); } }
        else if (a === "json") dl("board.json", new Blob([JSON.stringify({ title: S.spec().title, columns: cols }, null, 1)], { type: "application/json" }));
      }
    });
  });

  /* ================================================================ FLOWCHART */
  mk("flow", function (root, spec, raw) {
    var view = null;
    shell(root, "flow", spec, {
      raw: raw, buttons: [["fit", T("fit")], ["png", T("png")], ["svg", T("svg")]],
      prompt: 'You edit flowchart JSON: {"title","dir":"TB"|"LR","nodes":[{"id":short id,"t":label,"k":"start|end|step|decision|io|note|data","c":optional hex}],"edges":[{"f":from id,"t":to id,"l":optional label}]}.',
      render: function (S, sp) {
        var nodes = (sp.nodes || []).map(function (n) { return { id: String(n.id), t: String(n.t || n.label || n.n || n.id), k: n.k || n.kind || "step", c: n.c || n.color }; }), edges = (sp.edges || sp.links || []).map(function (e) { return { f: String(e.f != null ? e.f : e.from), t: String(e.t != null ? e.t : e.to), l: e.l || e.label || "" }; });
        if (!nodes.length) throw new Error("no nodes"); var TBd = String(sp.dir || "TB").toUpperCase() !== "LR", idx = {}; nodes.forEach(function (n, i) { idx[n.id] = i; });
        edges = edges.filter(function (e) { return idx[e.f] != null && idx[e.t] != null; });
        /* sizes */
        nodes.forEach(function (n) { var lines = wrap(n.t, n.k === "decision" ? 14 : 20); n.lines = lines; var tw = Math.max.apply(null, lines.map(function (l) { return l.length; })) * 7.4 + 30; n.w = Math.max(n.k === "decision" ? 130 : 96, Math.min(n.k === "decision" ? 190 : 210, tw)) ; n.h = Math.max(n.k === "decision" ? 78 : 46, lines.length * 17 + 22); if (n.k === "decision") { n.w = Math.max(n.w, 150); n.h = Math.max(n.h, 84); } });
        /* layering: longest path, ignoring back edges */
        var out = nodes.map(function () { return []; }), state = nodes.map(function () { return 0; }), fw = [];
        edges.forEach(function (e) { out[idx[e.f]].push(idx[e.t]); });
        (function dfs() { function go(u) { state[u] = 1; out[u].forEach(function (v) { if (state[v] === 1) return; fw.push([u, v]); if (!state[v]) go(v); else fw.push([u, v]); }); state[u] = 2; } var hasIn = {}; edges.forEach(function (e) { hasIn[idx[e.t]] = 1; }); nodes.forEach(function (n, i) { if (!hasIn[i] && !state[i]) go(i); }); nodes.forEach(function (n, i) { if (!state[i]) go(i); }); })();
        var seen = {}, DAG = []; fw.forEach(function (p) { var k = p[0] + ">" + p[1]; if (!seen[k]) { seen[k] = 1; DAG.push(p); } });
        var layer = nodes.map(function () { return 0; }); for (var it = 0; it < nodes.length + 2; it++) { var ch = 0; DAG.forEach(function (p) { if (layer[p[1]] < layer[p[0]] + 1) { layer[p[1]] = layer[p[0]] + 1; ch = 1; } }); if (!ch) break; }
        var L = []; nodes.forEach(function (n, i) { (L[layer[i]] = L[layer[i]] || []).push(i); });
        var pos = nodes.map(function () { return 0; }); L.forEach(function (arr) { arr.forEach(function (v, i) { pos[v] = i; }); });
        for (var sw = 0; sw < 4; sw++) { for (var d = 0; d < 2; d++) { L.forEach(function (arr, li) { var ref = d ? (L[li + 1] ? "out" : "in") : "in"; arr.sort(function (a, b) { return bary(a, ref) - bary(b, ref); }); arr.forEach(function (v, i) { pos[v] = i; }); }); } }
        function bary(v, ref) { var ns = DAG.filter(function (p) { return ref === "in" ? p[1] === v : p[0] === v; }).map(function (p) { return pos[ref === "in" ? p[0] : p[1]]; }); return ns.length ? ns.reduce(function (a, b) { return a + b; }, 0) / ns.length : pos[v]; }
        var GAPL = 64, GAPN = 38, along = 0, lay = [];
        L.forEach(function (arr, li) { var crossSize = arr.reduce(function (a, v) { return a + (TBd ? nodes[v].w : nodes[v].h) + GAPN; }, -GAPN), mainSize = Math.max.apply(null, arr.map(function (v) { return TBd ? nodes[v].h : nodes[v].w; })); lay.push({ cs: crossSize, ms: mainSize, at: along, arr: arr }); along += mainSize + GAPL; });
        var maxC = Math.max.apply(null, lay.map(function (l) { return l.cs; }));
        lay.forEach(function (l) { var c = (maxC - l.cs) / 2; l.arr.forEach(function (v) { var n = nodes[v], cs = TBd ? n.w : n.h, ms = TBd ? n.h : n.w; var cc = c + cs / 2, mm = l.at + l.ms / 2; n.x = TBd ? cc : mm; n.y = TBd ? mm : cc; c += cs + GAPN; }); });
        var PADD = 30, x0 = Math.min.apply(null, nodes.map(function (n) { return n.x - n.w / 2; })) - PADD, y0 = Math.min.apply(null, nodes.map(function (n) { return n.y - n.h / 2; })) - PADD, x1 = Math.max.apply(null, nodes.map(function (n) { return n.x + n.w / 2; })) + PADD, y1 = Math.max.apply(null, nodes.map(function (n) { return n.y + n.h / 2; })) + PADD;
        var KC = { start: "#68D391", end: "#F6866A", decision: "#F4D98B", io: "#63B3ED", data: "#9F7AEA", note: "#8d8575", step: "#4FD1C5" };
        function anchor(n, tx, ty) { var dx = tx - n.x, dy = ty - n.y; if (n.k === "decision") { var s = 1 / (Math.abs(dx) / (n.w / 2) + Math.abs(dy) / (n.h / 2) || 1); return [n.x + dx * s, n.y + dy * s]; } var sx = Math.abs(dx) > 1e-6 ? (n.w / 2) / Math.abs(dx) : 1e9, sy = Math.abs(dy) > 1e-6 ? (n.h / 2) / Math.abs(dy) : 1e9, s2 = Math.min(sx, sy, 1); return [n.x + dx * s2, n.y + dy * s2]; }
        var s = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + x0 + " " + y0 + " " + (x1 - x0) + " " + (y1 - y0) + '" font-family="Space Grotesk,Vazirmatn,sans-serif"><defs><marker id="fa" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#c9bfa8"/></marker></defs><g id="vp">'];
        edges.forEach(function (e) {
          var a = nodes[idx[e.f]], b = nodes[idx[e.t]], back = layer[idx[e.t]] <= layer[idx[e.f]], p1, p2, d;
          if (back) { var off = TBd ? [Math.max(a.w, b.w) / 2 + 40, 0] : [0, Math.max(a.h, b.h) / 2 + 40]; p1 = TBd ? [a.x + a.w / 2, a.y] : [a.x, a.y + a.h / 2]; p2 = TBd ? [b.x + b.w / 2, b.y] : [b.x, b.y + b.h / 2]; d = "M" + p1 + " C" + [p1[0] + off[0], p1[1] + off[1]] + " " + [p2[0] + off[0], p2[1] + off[1]] + " " + p2; }
          else { p1 = anchor(a, b.x, b.y); p2 = anchor(b, a.x, a.y); var c1 = TBd ? [p1[0], p1[1] + (p2[1] - p1[1]) * .5] : [p1[0] + (p2[0] - p1[0]) * .5, p1[1]], c2 = TBd ? [p2[0], p2[1] - (p2[1] - p1[1]) * .5] : [p2[0] - (p2[0] - p1[0]) * .5, p2[1]]; d = "M" + p1 + " C" + c1 + " " + c2 + " " + p2; }
          s.push('<path d="' + d + '" fill="none" stroke="#c9bfa8" stroke-opacity=".75" stroke-width="1.6" marker-end="url(#fa)"/>');
          if (e.l) { var mx = (p1[0] + p2[0]) / 2 + (back ? (TBd ? 36 : 0) : 0), my = (p1[1] + p2[1]) / 2 + (back ? (TBd ? 0 : 36) : 0); s.push('<rect x="' + (mx - e.l.length * 3.6 - 6) + '" y="' + (my - 10) + '" width="' + (e.l.length * 7.2 + 12) + '" height="20" rx="6" fill="#0c0a08" stroke="#ffffff" stroke-opacity=".12"/><text x="' + mx + '" y="' + (my + 4) + '" text-anchor="middle" fill="#F4D98B" font-size="11.5" font-weight="700">' + esc(e.l) + "</text>"); }
        });
        nodes.forEach(function (n) {
          var c = n.c || KC[n.k] || KC.step, x = n.x, y = n.y, w = n.w, h = n.h, shape;
          if (n.k === "decision") shape = '<path d="M' + x + " " + (y - h / 2) + " L" + (x + w / 2) + " " + y + " L" + x + " " + (y + h / 2) + " L" + (x - w / 2) + " " + y + 'z"';
          else if (n.k === "start" || n.k === "end") shape = '<rect x="' + (x - w / 2) + '" y="' + (y - h / 2) + '" width="' + w + '" height="' + h + '" rx="' + h / 2 + '"';
          else if (n.k === "io" || n.k === "data") shape = '<path d="M' + (x - w / 2 + 14) + " " + (y - h / 2) + " L" + (x + w / 2 + 14) + " " + (y - h / 2) + " L" + (x + w / 2 - 14) + " " + (y + h / 2) + " L" + (x - w / 2 - 14) + " " + (y + h / 2) + 'z"';
          else shape = '<rect x="' + (x - w / 2) + '" y="' + (y - h / 2) + '" width="' + w + '" height="' + h + '" rx="11"';
          s.push(shape + ' fill="' + c + '" fill-opacity="' + (n.k === "note" ? ".08" : ".16") + '" stroke="' + c + '" stroke-width="1.6"' + (n.k === "note" ? ' stroke-dasharray="4 3"' : "") + "/>");
          var ty = y - (n.lines.length - 1) * 8.5 + 4.5; n.lines.forEach(function (ln, i) { s.push('<text x="' + x + '" y="' + (ty + i * 17) + '" text-anchor="middle" fill="#F4EBDD" font-size="13" font-weight="600">' + esc(ln) + "</text>"); });
        });
        s.push("</g></svg>");
        S.body.innerHTML = '<div class="fl-st">' + s.join("") + "</div>"; S.vb = [x0, y0, x1 - x0, y1 - y0]; S.dim = [x1 - x0, y1 - y0];
        S.info.textContent = nodes.length + " steps · " + edges.length + " links";
        pan(S);
      },
      action: function (a, S) { var svg = S.body.querySelector("svg"); if (!svg) return; if (a === "fit") { svg.setAttribute("viewBox", S.vb.join(" ")); } else if (a === "png") { var c = svg.cloneNode(true); c.setAttribute("viewBox", S.vb.join(" ")); c.setAttribute("width", S.dim[0]); c.setAttribute("height", S.dim[1]); svgToPng(c, S.dim[0], S.dim[1], "flowchart.png", 2); } else if (a === "svg") { var c2 = svg.cloneNode(true); c2.setAttribute("viewBox", S.vb.join(" ")); dl("flowchart.svg", new Blob([new XMLSerializer().serializeToString(c2)], { type: "image/svg+xml" })); } }
    });
    function wrap(t, n) { var w = String(t).split(/\s+/), L = [], cur = ""; w.forEach(function (x) { if ((cur + " " + x).trim().length > n && cur) { L.push(cur); cur = x; } else cur = (cur + " " + x).trim(); }); if (cur) L.push(cur); return L.length ? L.slice(0, 4) : [""]; }
    function pan(S) {
      var st = S.body.querySelector(".fl-st"), svg = st.querySelector("svg"), pts = {}, last = null;
      function vb() { return svg.getAttribute("viewBox").split(" ").map(Number); }
      function set(v) { svg.setAttribute("viewBox", v.join(" ")); }
      st.addEventListener("pointerdown", function (e) { pts[e.pointerId] = [e.clientX, e.clientY]; last = null; try { st.setPointerCapture(e.pointerId); } catch (x) { } });
      st.addEventListener("pointermove", function (e) {
        if (!pts[e.pointerId]) return; var ids = Object.keys(pts), v = vb(), r = st.getBoundingClientRect(), k = v[2] / r.width, old = pts[e.pointerId]; pts[e.pointerId] = [e.clientX, e.clientY];
        if (ids.length === 1) { v[0] -= (e.clientX - old[0]) * k * (v[2] / v[2]); v[1] -= (e.clientY - old[1]) * (v[3] / r.height); set(v); }
        else if (ids.length === 2) { var a = pts[ids[0]], b = pts[ids[1]], dist = Math.hypot(a[0] - b[0], a[1] - b[1]); if (last) { var f = last / dist, cx = v[0] + ((a[0] + b[0]) / 2 - r.left) * k, cy = v[1] + ((a[1] + b[1]) / 2 - r.top) * (v[3] / r.height); var nw = v[2] * f, nh = v[3] * f; v = [cx - (cx - v[0]) * f, cy - (cy - v[1]) * f, nw, nh]; set(v); } last = dist; }
      });
      function up(e) { delete pts[e.pointerId]; last = null; }
      st.addEventListener("pointerup", up); st.addEventListener("pointercancel", up);
      st.addEventListener("wheel", function (e) { e.preventDefault(); var v = vb(), r = st.getBoundingClientRect(), f = e.deltaY > 0 ? 1.12 : .89, cx = v[0] + (e.clientX - r.left) / r.width * v[2], cy = v[1] + (e.clientY - r.top) / r.height * v[3]; set([cx - (cx - v[0]) * f, cy - (cy - v[1]) * f, v[2] * f, v[3] * f]); }, { passive: false });
    }
  });

  /* ================================================================ ANIMATION (canvas timeline → WebM) */
  var EASE = { lin: function (t) { return t; }, in: function (t) { return t * t * t; }, out: function (t) { return 1 - Math.pow(1 - t, 3); }, io: function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }, back: function (t) { var c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); }, bounce: function (t) { var n = 7.5625, d = 2.75; if (t < 1 / d) return n * t * t; if (t < 2 / d) return n * (t -= 1.5 / d) * t + .75; if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + .9375; return n * (t -= 2.625 / d) * t + .984375; }, elastic: function (t) { return t === 0 || t === 1 ? t : Math.pow(2, -10 * t) * Math.sin((t * 10 - .75) * (2 * Math.PI / 3)) + 1; } };
  function ez(n) { return EASE[n] || EASE.io; }
  function hex2rgb(h) { if (typeof h !== "string") return null; var m = /^#([0-9a-f]{3,8})$/i.exec(h.trim()); if (!m) return null; var s = m[1]; if (s.length < 6) s = s.split("").map(function (c) { return c + c; }).join(""); return [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)]; }
  function lerp(a, b, t) { if (typeof a === "number" && typeof b === "number") return a + (b - a) * t; var ca = hex2rgb(a), cb = hex2rgb(b); if (ca && cb) return "rgb(" + ca.map(function (v, i) { return Math.round(v + (cb[i] - v) * t); }).join(",") + ")"; return t < .5 ? a : b; }
  function track(kf, t) { if (!kf || !kf.length) return undefined; if (t <= kf[0][0]) return kf[0][1]; for (var i = 1; i < kf.length; i++) { if (t <= kf[i][0]) { var a = kf[i - 1], b = kf[i], u = (t - a[0]) / Math.max(1e-6, b[0] - a[0]); return lerp(a[1], b[1], ez(b[2])(u)); } } return kf[kf.length - 1][1]; }
  function drawLayer(g, L, t, W0, H0) {
    var p = {}; for (var k in L) p[k] = L[k]; var kk = L.k || {}; for (var key in kk) { var v = track(kk[key], t); if (v !== undefined) p[key] = v; }
    var ox = 0, oy = 0, sc = p.sc != null ? p.sc : 1, op = p.op != null ? p.op : 1, rot = p.rot || 0, reveal = 1, drawP = 1;
    var inn = L.in, out = L.out;
    function fx(spec, u, dirOut) { if (!spec) return; var e = ez(spec.e || (dirOut ? "in" : "out"))(Math.max(0, Math.min(1, u))), f = spec.fx || "fade", amt = dirOut ? e : 1 - e, d = (spec.dist || 60);
      if (f === "fade" || f === "pop" || f === "zoom" || f.indexOf("slide") === 0 || f === "type" || f === "draw") op *= 1 - amt;
      if (f === "pop") sc *= dirOut ? 1 - amt * .6 : .3 + .7 * ez("back")(1 - amt); if (f === "zoom") sc *= 1 + amt * (dirOut ? .6 : -.6) * (dirOut ? 1 : -1) * (dirOut ? 1 : 1);
      if (f === "slide-up") oy += amt * d * (dirOut ? -1 : 1); if (f === "slide-down") oy -= amt * d * (dirOut ? -1 : 1); if (f === "slide-left") ox += amt * d * 1.6 * (dirOut ? -1 : 1); if (f === "slide-right") ox -= amt * d * 1.6 * (dirOut ? -1 : 1);
      if (f === "type") reveal = 1 - amt; if (f === "draw") drawP = 1 - amt; if (f === "spin") { rot += amt * 180 * (dirOut ? 1 : -1); op *= 1 - amt; } }
    if (inn) { var a0 = inn.at || 0, d0 = inn.d || .6; if (t < a0) return; if (t < a0 + d0) fx(inn, (t - a0) / d0, false); }
    if (out) { var b0 = out.at != null ? out.at : 1e9, d1 = out.d || .5; if (t > b0 + d1) return; if (t > b0) fx(out, (t - b0) / d1, true); }
    if (L.loop) { var lp = L.loop, per = lp.per || 3, ph = (t % per) / per; var val = lp.mode === "pulse" ? lp.from + (lp.to - lp.from) * (.5 - .5 * Math.cos(ph * 6.2832)) : lp.from + (lp.to - lp.from) * ph; if (lp.prop === "rot") rot += val; else if (lp.prop === "sc") sc *= val; else if (lp.prop === "op") op *= val; else if (lp.prop === "y") oy += val; else if (lp.prop === "x") ox += val; }
    op = Math.max(0, Math.min(1, op)); if (op <= 0.001) return;
    var x = (p.x != null ? p.x : 50) / 100 * W0 + ox * W0 / 1600, y = (p.y != null ? p.y : 50) / 100 * H0 + oy * H0 / 900, U = W0 / 100;
    g.save(); g.globalAlpha = op; g.translate(x, y); g.rotate(rot * Math.PI / 180); g.scale(sc, sc);
    var fill = p.fill || "#fff", stroke = p.stroke, lw = (p.lw || 0.3) * U / 3;
    if (p.shadow) { g.shadowColor = p.shadow; g.shadowBlur = (p.blur || 3) * U; }
    function paint() { if (p.fill !== "none" && (p.fill || !stroke)) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); } }
    var w = (p.w || 10) * U, h = (p.h != null ? p.h * H0 / 100 : w);
    switch (p.t) {
      case "rect": g.beginPath(); if (g.roundRect) g.roundRect(-w / 2, -h / 2, w, h, (p.rad || 0) * U); else g.rect(-w / 2, -h / 2, w, h); paint(); break;
      case "circle": g.beginPath(); g.arc(0, 0, (p.r || 5) * U, 0, 6.2832); paint(); break;
      case "ring": g.beginPath(); g.arc(0, 0, (p.r || 5) * U, 0, 6.2832 * drawP); g.strokeStyle = stroke || fill; g.lineWidth = lw || U * .5; g.stroke(); break;
      case "star": var n = p.n || 5, R = (p.r || 5) * U, r2 = R * (p.inner || .45); g.beginPath(); for (var i = 0; i < n * 2; i++) { var a = i * Math.PI / n - Math.PI / 2, rr = i % 2 ? r2 : R; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } g.closePath(); paint(); break;
      case "line": g.beginPath(); var x1 = (p.x2 != null ? (p.x2 - p.x) / 100 * W0 : w), y1 = (p.y2 != null ? (p.y2 - p.y) / 100 * H0 : 0); g.moveTo(0, 0); g.lineTo(x1 * drawP, y1 * drawP); g.strokeStyle = stroke || fill; g.lineWidth = lw || U * .4; g.lineCap = "round"; g.stroke(); break;
      case "path": var pts = p.pts || []; if (pts.length > 1) { g.beginPath(); var tot = pts.length - 1, lim = tot * drawP; for (var j = 0; j <= tot; j++) { var px = (pts[j][0] - p.x) / 100 * W0, py = (pts[j][1] - p.y) / 100 * H0; if (j > lim) { var q = pts[Math.floor(lim)], q2 = pts[Math.ceil(lim)], f = lim - Math.floor(lim); px = ((q[0] + (q2[0] - q[0]) * f) - p.x) / 100 * W0; py = ((q[1] + (q2[1] - q[1]) * f) - p.y) / 100 * H0; j === 0 ? g.moveTo(px, py) : g.lineTo(px, py); break; } j === 0 ? g.moveTo(px, py) : g.lineTo(px, py); } g.strokeStyle = stroke || fill; g.lineWidth = lw || U * .4; g.lineCap = "round"; g.lineJoin = "round"; g.stroke(); } break;
      case "emoji": case "text": var size = (p.size || 5) * U, txt = String(p.text != null ? p.text : p.emoji || ""); if (reveal < 1) txt = txt.slice(0, Math.ceil(txt.length * reveal)); g.font = (p.weight || (p.t === "text" ? 700 : 400)) + " " + size + "px " + (p.font || "'Space Grotesk','Vazirmatn',system-ui,sans-serif"); g.textAlign = p.align || "center"; g.textBaseline = "middle"; var lines = txt.split("\n"), lh = size * (p.lh || 1.2); lines.forEach(function (ln, i) { var yy = (i - (lines.length - 1) / 2) * lh; if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.strokeText(ln, 0, yy); } g.fillStyle = fill; g.fillText(ln, 0, yy); }); break;
    }
    g.restore();
  }
  function drawScene(g, sp, t, W0, H0) {
    g.save(); g.clearRect(0, 0, W0, H0); var bg = sp.bg || "#0b0b12";
    if (bg && typeof bg === "object") { var gr = g.createLinearGradient(0, 0, (bg.dir === "h" ? W0 : 0), (bg.dir === "h" ? 0 : H0)); gr.addColorStop(0, bg.from || "#111"); gr.addColorStop(1, bg.to || "#000"); g.fillStyle = gr; } else g.fillStyle = bg; g.fillRect(0, 0, W0, H0);
    var cam = sp.cam, z = 1, cx = 50, cy = 50; if (cam && cam.k) { var zz = track(cam.k.zoom, t), xx = track(cam.k.x, t), yy = track(cam.k.y, t); if (zz != null) z = zz; if (xx != null) cx = xx; if (yy != null) cy = yy; }
    if (z !== 1 || cx !== 50 || cy !== 50) { g.translate(W0 / 2, H0 / 2); g.scale(z, z); g.translate(-cx / 100 * W0, -cy / 100 * H0); }
    (sp.layers || []).forEach(function (L) { try { drawLayer(g, L, t, W0, H0); } catch (e) { } }); g.restore();
  }
  mk("anim", function (root, spec, raw) {
    var rafId = 0, t0 = 0, playing = false, tcur = 0, canvas, g, sp, dur, rec = null;
    function fmt(t) { return t.toFixed(1) + " / " + dur.toFixed(1) + "s"; }
    function stop() { playing = false; cancelAnimationFrame(rafId); }
    var S = shell(root, "anim", spec, {
      raw: raw, buttons: [["play", T("pause")], ["rec", T("rec")], ["frame", T("frame")]],
      prompt: 'You edit short animation JSON for a 2D canvas renderer: {"title","w":1280,"h":720 (or 720,1280 vertical),"dur":seconds 4-15,"bg":"#hex"|{"from","to","dir":"v|h"},"cam":{"k":{"zoom":[[t,v,ease]],"x":[...],"y":[...]}},"layers":[{"t":"rect|circle|ring|star|line|path|text|emoji","x","y":center in % of canvas,"w":% of width,"h":% of height,"r":radius % of width,"size":font % of width,"text","fill","stroke","lw","rad","rot":deg,"sc","op","in":{"fx":"fade|pop|zoom|slide-up|slide-down|slide-left|slide-right|type|draw|spin","at":sec,"d":sec,"e":"lin|in|out|io|back|bounce|elastic"},"out":{...},"k":{"x":[[sec,value,ease],...],"y":[..],"rot":[..],"sc":[..],"op":[..],"fill":[[0,"#f00"],[2,"#00f"]]},"loop":{"prop":"rot|sc|y|x|op","from":0,"to":360,"per":sec,"mode":"pulse"}}]}. Layers draw in order (back to front).',
      render: function (S2, s) {
        stop(); sp = s; var w = Math.max(240, Math.min(1920, +s.w || 1280)), h = Math.max(240, Math.min(1920, +s.h || 720)); dur = Math.max(1, Math.min(60, +s.dur || 8));
        S2.body.className = "s2-body an-st"; S2.body.innerHTML = '<canvas width="' + w + '" height="' + h + '"></canvas>'; canvas = S2.body.querySelector("canvas"); g = canvas.getContext("2d");
        var ctl = D.createElement("div"); ctl.className = "an-ctl"; ctl.innerHTML = '<input type="range" min="0" max="1000" value="0" aria-label="time"><span class="an-t"></span>'; var host = S2.body.parentNode; var old = host.querySelector(".an-ctl"); if (old) old.remove(); host.insertBefore(ctl, host.querySelector(".s2-info"));
        var rg = ctl.querySelector("input"), tl = ctl.querySelector(".an-t"); S2.rg = rg; S2.tl = tl;
        rg.oninput = function () { tcur = rg.value / 1000 * dur; stop(); setPlay(false); draw(); };
        draw(); t0 = performance.now() - tcur * 1000; playing = true; setPlay(true); loop();
        function draw() { drawScene(g, sp, tcur, w, h); rg.value = Math.round(tcur / dur * 1000); tl.textContent = fmt(tcur); }
        S2.draw = draw; S2.w = w; S2.h = h;
        function loop() { rafId = requestAnimationFrame(function () { if (!playing) return; var t = (performance.now() - t0) / 1000; if (t >= dur) { if (rec) { finishRec(); return; } t0 = performance.now(); t = 0; } tcur = t; draw(); loop(); }); }
        S2.loop = loop; S2.info.textContent = w + "×" + h + " · " + dur + "s";
      },
      destroy: function () { stop(); },
      action: function (a, S2, btn) {
        if (a === "play") { if (playing) { stop(); setPlay(false); } else { if (tcur >= dur - .05) tcur = 0; t0 = performance.now() - tcur * 1000; playing = true; setPlay(true); S2.loop(); } }
        else if (a === "frame") { canvas.toBlob(function (b) { dl("frame.png", b); }, "image/png"); }
        else if (a === "rec") startRec(S2, btn);
      }
    });
    function setPlay(on) { var b = root.querySelector('[data-a="play"]'); if (b) b.textContent = on ? T("pause") : T("play"); }
    function startRec(S2, btn) {
      if (rec) return; if (!canvas.captureStream || !W.MediaRecorder) { S2.info.textContent = "Recording is not supported in this browser"; return; }
      var types = ["video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"], mt = ""; for (var i = 0; i < types.length; i++) { try { if (MediaRecorder.isTypeSupported(types[i])) { mt = types[i]; break; } } catch (e) { } }
      var chunks = [], stream = canvas.captureStream(30), mr; try { mr = new MediaRecorder(stream, mt ? { mimeType: mt, videoBitsPerSecond: 8e6 } : {}); } catch (e) { S2.info.textContent = "Recording failed"; return; }
      mr.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
      mr.onstop = function () { var type = mr.mimeType || mt || "video/webm", ext = /mp4/.test(type) ? "mp4" : "webm"; dl((sp.title ? String(sp.title).replace(/[^\w\-]+/g, "_") : "animation") + "." + ext, new Blob(chunks, { type: type })); rec = null; btn.textContent = T("rec"); btn.disabled = false; S2.info.textContent = ""; };
      rec = mr; btn.disabled = true; btn.textContent = T("recing"); stop(); tcur = 0; t0 = performance.now(); playing = true; setPlay(true); mr.start(); S2.loop();
      rec.finish = function () { try { mr.stop(); } catch (e) { } };
    }
    function finishRec() { stop(); playing = false; setPlay(false); tcur = dur; S.draw(); if (rec && rec.finish) setTimeout(rec.finish, 150); }
  });

  /* ================================================================ prompts (taught to the chat model) */
  var P = {
    gantt: 'TIMELINE / GANTT / ROADMAP: when the user wants a project plan, schedule, roadmap or timeline, reply with one short line then a ```gantt block of JSON: {"title":"…","tasks":[{"n":"Research","s":"2026-01-05","e":"2026-01-16","g":"Discovery","o":"Sara","p":100},{"n":"Design","s":"2026-01-12","d":14,"dep":["Research"],"p":40},{"n":"Launch","s":"2026-03-02","m":true}]}. s/e are YYYY-MM-DD (or day offsets), d = duration in days, g = group (colours), p = progress %, dep = names of tasks it follows, m = milestone. 8-20 realistic tasks.',
    kanban: 'KANBAN / TASK BOARD: when the user wants a board, tasks by status, a sprint or a to-do board, reply with one short line then a ```kanban block of JSON: {"title":"…","columns":[{"n":"To do","cards":[{"t":"Write spec","d":"short detail","tag":"docs","p":"high","o":"Sam"}]},{"n":"Doing","cards":[]},{"n":"Done","cards":[]}]}. 3-5 columns, 3-6 meaningful cards each (p = high|med|low).',
    flow: 'FLOWCHART / DIAGRAM: when the user wants a flowchart, process, algorithm, decision tree or workflow, reply with one short line then a ```flow block of JSON: {"title":"…","dir":"TB","nodes":[{"id":"a","t":"Start","k":"start"},{"id":"b","t":"Valid input?","k":"decision"},{"id":"c","t":"Process","k":"step"},{"id":"z","t":"Done","k":"end"}],"edges":[{"f":"a","t":"b"},{"f":"b","t":"c","l":"yes"},{"f":"b","t":"z","l":"no"},{"f":"c","t":"z"}]}. Kinds: start,end,step,decision,io,data,note. Short labels (≤6 words), unique ids, dir TB (tall) or LR (wide). Loops are allowed (edges back).',
    anim: 'SHORT ANIMATION / VIDEO: when the user wants an animation, motion graphic, intro, promo, explainer clip or short video, reply with one short line then an ```anim block of JSON describing a 2D scene (the app plays it and lets the user save a video). Canvas 1280×720 (or "w":720,"h":1280 for vertical/story). All x,y are CENTER positions in % of the canvas; w, r, size are % of canvas WIDTH; h is % of HEIGHT. Example: {"title":"Launch","w":1280,"h":720,"dur":8,"bg":{"from":"#0b0b12","to":"#1b1030"},"layers":[{"t":"circle","x":50,"y":50,"r":14,"fill":"#F4D98B","shadow":"#F4D98B","blur":3,"in":{"fx":"pop","at":0.2,"d":0.8,"e":"back"},"loop":{"prop":"sc","from":0.95,"to":1.05,"per":2,"mode":"pulse"}},{"t":"text","text":"Phraortes","x":50,"y":78,"size":6,"fill":"#fff","in":{"fx":"slide-up","at":1,"d":0.8}},{"t":"star","x":20,"y":25,"r":2,"fill":"#fff","k":{"op":[[0,0.2],[1,1,"io"],[2,0.2,"io"]]},"loop":{"prop":"rot","from":0,"to":360,"per":6}}]}. Layer types: rect,circle,ring,star,line,path(pts:[[x,y],…]),text,emoji. Animate with in/out (fade,pop,zoom,slide-*,type,draw,spin; at/d seconds; e easing lin,in,out,io,back,bounce,elastic), keyframes k:{x,y,rot,sc,op,fill:[[sec,value,ease],…]}, loop, and optional camera cam:{k:{zoom:[[0,1],[8,1.25]]}}. 15-40 layers, 6-12 seconds, tell a story: intro → build-up → payoff → outro; layer order = back to front; use a gradient bg, glow (shadow) and a clear palette.'
  };
  var RX = { gantt: /\b(gantt|timeline|roadmap|project plan|project schedule|schedule)\b|گانت|خط زمان|نقشه راه|برنامه ?ریزی پروژه/i, kanban: /\b(kanban|task board|sprint board|scrum board|trello)\b|کانبان|برد (?:کار|تسک)/i, flow: /\b(flow ?chart|flow diagram|process diagram|decision tree|workflow diagram|algorithm diagram|draw a diagram)\b|فلوچارت|نمودار (?:جریان|گردش)/i, anim: /\b(animat\w*|motion graphic|intro video|promo video|explainer video|short video|make a video|lottie)\b|انیمیشن|ویدیو|کلیپ|موشن/i };
  function guide(txt) { var o = []; for (var k in RX) if (RX[k].test(txt || "")) o.push(P[k]); return o.length ? "\n\n" + o.join("\n\n") : ""; }
  var sg = W.stemGuide; if (typeof sg === "function" && !sg.__s2) { var ns = function (chat, txt) { var r = sg.apply(this, arguments); try { return r + guide(txt); } catch (e) { return r; } }; ns.__s2 = 1; W.stemGuide = ns; }
  W.PHR_S2 = { guide: guide, prompts: P, parse: J };
})();
