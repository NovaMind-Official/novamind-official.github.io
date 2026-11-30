/* Phraortes — Autopilot (autopilot.js)
   Scheduling for routines: time + days, in-app scheduler with missed-run catch-up, tap-to-run prompts (or opt-in auto-run),
   snooze/skip, run history, natural-language commands (EN/FA), and a repeating Calendar alarm for when the app is closed.
   Honest limit: a web app cannot run while it is closed — the Calendar alarm is what wakes the user, then Autopilot catches up. */
(function () {
  "use strict";
  var W = window, D = document;
  if (W.PHR_AUTO) return;
  var LS = function (k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) {} return null; };
  var KEY = "phr_routines_v1", DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  var EN = { sunday: 0, sun: 0, monday: 1, mon: 1, tuesday: 2, tue: 2, tues: 2, wednesday: 3, wed: 3, thursday: 4, thu: 4, thur: 4, thurs: 4, friday: 5, fri: 5, saturday: 6, sat: 6 };
  var FA = { "یکشنبه": 0, "دوشنبه": 1, "سه شنبه": 2, "چهارشنبه": 3, "پنجشنبه": 4, "پنج شنبه": 4, "جمعه": 5, "شنبه": 6 };
  function norm(t) { return String(t || "").toLowerCase().replace(/ي/g, "ی").replace(/ك/g, "ک").replace(/[۰-۹]/g, function (d) { return "۰۱۲۳۴۵۶۷۸۹".indexOf(d); }).replace(/[٠-٩]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩".indexOf(d); }).replace(/‌/g, " ").replace(/\s+/g, " ").trim(); }
  function fa(t) { return /[؀-ۿ]/.test(t); }
  function L(t, en, f) { return fa(t) ? f : en; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function routines() { try { var a = JSON.parse(LS(KEY) || "[]"); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function save(a) { LS(KEY, JSON.stringify(a)); }
  function today() { var d = new Date(); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function toast(m) { try { W.PHR_AX && PHR_AX.toast ? PHR_AX.toast(m) : W.showToast && showToast(m, "success"); } catch (e) {} }
  function busy() { return typeof W.PHR_busy === "function" ? W.PHR_busy() : false; }
  function dueAt(r, d) { var m = /^(\d{1,2}):(\d{2})$/.exec((r.sch || {}).t || ""); if (!m) return null; var x = new Date(d); x.setHours(+m[1], +m[2], 0, 0); return x; }
  function dayName(d) { return d.length === 7 ? "Every day" : (d.length === 5 && [1, 2, 3, 4, 5].every(function (x) { return d.indexOf(x) >= 0; })) ? "Weekdays" : d.map(function (x) { return DAYS[x]; }).join(" "); }

  /* ---------- run ---------- */
  function run(r) {
    var A = W.PHR_AGENT; if (!A) return false;
    try { A.typed("run " + r.name); } catch (e) { return false; }
    var a = routines(); a.forEach(function (x) { if (x.name === r.name) { x.runs = (x.runs || 0) + 1; x.lastRun = Date.now(); if (x.sch) x.sch.last = today(); } }); save(a);
    return true;
  }
  /* ---------- ticker ---------- */
  function ping(r, late) {
    var F = fa(r.name), title = (F ? "وقت روتین: " : "Time for ") + r.name;
    var sub = late ? (F ? "از ساعت " + r.sch.t + " مونده بود" : "Missed at " + r.sch.t) : (F ? "طبق برنامه" : "Scheduled " + r.sch.t);
    try { if (D.hidden && W.PHR_BRAIN && PHR_BRAIN.notify(title, sub)) return; } catch (e) {}
    try { navigator.vibrate && navigator.vibrate([25, 40, 25]); } catch (e) {}
    try { W.PHR_HANDS.card("▶ " + title, sub, F ? "اجرا" : "Run now", function () { run(r); }, { ttl: 120000 }); } catch (e) {}
  }
  var asked = {};
  function tick(first) {
    var now = new Date(), t0 = today(), a = routines(), changed = false;
    a.forEach(function (r) {
      var s = r.sch; if (!s || !s.on || s.last === t0) return;
      if (s.skip === t0) return;
      if ((s.d || []).indexOf(now.getDay()) < 0) return;
      var d = dueAt(r, now); if (!d || now < d) return;
      var late = now - d; if (late > 12 * 3600e3) return;
      if (s.snz && now < s.snz) return;
      var k = r.name + t0, lastAsk = asked[k] || 0; if (Date.now() - lastAsk < 25 * 60e3) return;
      asked[k] = Date.now();
      if (s.auto && !busy() && (first || late < 20 * 60e3)) { if (run(r)) { changed = true; toast((fa(r.name) ? "اجرای خودکار: " : "Auto-ran: ") + r.name); } }
      else ping(r, late > 90e3);
    });
    if (changed) try { W.PHR_AX && PHR_AX.rerender && PHR_AX.rerender(); } catch (e) {}
  }
  function nextRun() {
    var now = new Date(), best = null;
    routines().forEach(function (r) {
      var s = r.sch; if (!s || !s.on) return;
      for (var i = 0; i < 8; i++) { var d = new Date(now); d.setDate(d.getDate() + i); if ((s.d || []).indexOf(d.getDay()) < 0) continue; var x = dueAt(r, d); if (!x) break; if (x > now || (i === 0 && s.last !== today())) { if (!best || x < best.at) best = { r: r, at: x }; break; } }
    });
    return best;
  }
  /* ---------- schedule API ---------- */
  function find(k) { var a = routines(); return typeof k === "number" ? a[k] : a.filter(function (r) { return norm(r.name) === norm(k); })[0]; }
  function set(k, patch) {
    var a = routines(), r = typeof k === "number" ? a[k] : a.filter(function (x) { return norm(x.name) === norm(k); })[0]; if (!r) return false;
    r.sch = Object.assign({ t: "08:00", d: [0, 1, 2, 3, 4, 5, 6], on: 1, auto: 0, last: "" }, r.sch || {}, patch || {}); save(a); return r;
  }
  function ics(r) {
    var s = r.sch, m = /^(\d{1,2}):(\d{2})$/.exec(s.t), d = new Date(); d.setHours(+m[1], +m[2], 0, 0); if (d < new Date()) d.setDate(d.getDate() + 1);
    var f = function (x) { return x.getFullYear() + pad(x.getMonth() + 1) + pad(x.getDate()) + "T" + pad(x.getHours()) + pad(x.getMinutes()) + "00"; };
    var by = (s.d.length < 7 ? ";BYDAY=" + s.d.map(function (x) { return ["SU", "MO", "TU", "WE", "TH", "FR", "SA"][x]; }).join(",") : "");
    var l = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Phraortes//EN", "BEGIN:VEVENT", "UID:p" + Date.now() + "@phraortes", "DTSTAMP:" + new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, ""), "DTSTART:" + f(d), "DURATION:PT10M", "RRULE:FREQ=DAILY" + by, "SUMMARY:Phraortes — " + r.name, "DESCRIPTION:Open Phraortes — your routine runs from the prompt.", "BEGIN:VALARM", "TRIGGER:PT0S", "ACTION:DISPLAY", "DESCRIPTION:Phraortes — " + r.name, "END:VALARM", "END:VEVENT", "END:VCALENDAR"];
    return URL.createObjectURL(new Blob([l.join("\r\n")], { type: "text/calendar" }));
  }
  /* ---------- natural language ---------- */
  function parseTime(t) {
    var m = /(?:\bat |ساعت |ساعت\b)\s*(\d{1,2})(?:[:٫.](\d{2}))?\s*(am|pm|صبح|عصر|شب|بعد از ظهر|ظهر)?/.exec(t) || /\b(\d{1,2}):(\d{2})\s*(am|pm)?/.exec(t) || /\b(\d{1,2})\s*(am|pm)\b/.exec(t);
    if (!m) return null;
    var h = +m[1], mi = m[2] && /^\d+$/.test(m[2]) ? +m[2] : 0, ap = (m[3] || (/^(am|pm)$/.test(m[2] || "") ? m[2] : "")) || "";
    if (/pm|عصر|شب|بعد از ظهر/.test(ap) && h < 12) h += 12; if (/am|صبح/.test(ap) && h === 12) h = 0; if (/ظهر/.test(ap) && h < 11) h += 12;
    if (h > 23 || mi > 59) return null; return pad(h) + ":" + pad(mi);
  }
  function parseDays(t) {
    if (/weekdays?|working days|روزهای کاری|روز های کاری/.test(t)) return [1, 2, 3, 4, 5];
    if (/weekends?|آخر هفته|آخر هفته ها/.test(t)) return [0, 6];
    var out = []; Object.keys(EN).forEach(function (k) { if (new RegExp("\\b" + k + "s?\\b").test(t) && out.indexOf(EN[k]) < 0) out.push(EN[k]); });
    var tf = t; Object.keys(FA).sort(function (a, b) { return b.length - a.length; }).forEach(function (k) { if (tf.indexOf(k) >= 0) { var v = FA[k]; if (out.indexOf(v) < 0) out.push(v); tf = tf.split(k).join(" "); } });
    return out.length ? out.sort() : [0, 1, 2, 3, 4, 5, 6];
  }
  function cmd(t, raw, findR) {
    var m, r;
    if (/^(?:what(?:'s| is)? scheduled|(?:show|list)(?: my)? (?:schedule|automations?)|برنامه(?: ‌|\s)?(?:ها)?(?:م)? (?:چیه|رو نشون بده)|زمان ?بندی(?: ها)?(?:م)? (?:چیه|رو نشون بده))/.test(t)) {
      var s = routines().filter(function (x) { return x.sch && x.sch.on; });
      if (!s.length) return L(t, "Nothing scheduled. Say: schedule study mode at 7:30 on weekdays.", "چیزی زمان‌بندی نشده. بگو: روتین مطالعه رو ساعت ۷:۳۰ روزهای کاری زمان‌بندی کن.");
      return s.map(function (x) { return x.name + " · " + x.sch.t + " · " + dayName(x.sch.d) + (x.sch.auto ? " · auto" : ""); }).join("\n");
    }
    if ((m = /^(?:unschedule|stop|cancel|pause)(?: the)?(?: schedule(?: for)?)? (.+?)(?: routine)?(?: schedule)?$/.exec(t)) || (m = /^زمان ?بندی (.+?)(?: رو| را)? (?:لغو|حذف|متوقف) کن$/.exec(t))) {
      r = findR(norm(m[1])); if (r && r.sch) { set(r.name, { on: 0 }); return L(t, "Schedule for “" + r.name + "” paused.", "زمان‌بندی «" + r.name + "» متوقف شد."); }
      return false;
    }
    var isSch = /\b(schedule|every ?day|daily|each (?:morning|day|evening)|every (?:morning|evening|night|weekday|monday|tuesday|wednesday|thursday|friday|saturday|sunday)|automate)\b|زمان ?بندی|هر روز|هر صبح|هر شب|هر عصر|روزانه|هر (?:دوشنبه|شنبه|یکشنبه|سه شنبه|چهارشنبه|پنجشنبه|پنج شنبه|جمعه)/.test(t);
    if (!isSch) return false;
    r = findR(t); if (!r) return false;
    var tm = parseTime(t); if (!tm) return L(t, "What time? e.g. “schedule " + r.name + " at 7:30 on weekdays”.", "چه ساعتی؟ مثلاً «" + r.name + " رو ساعت ۷:۳۰ روزهای کاری زمان‌بندی کن».");
    var days = parseDays(t), auto = /auto(?:matically)?|by itself|خودکار|خودش/.test(t) ? 1 : 0;
    r = set(r.name, { t: tm, d: days, on: 1, auto: auto, last: "", skip: "" });
    try { W.PHR_HANDS.card(L(t, "Add a repeating alarm", "آلارم تکرارشونده"), L(t, "Rings even when the app is closed", "حتی وقتی اپ بسته‌ست زنگ می‌خوره"), L(t, "Add to Calendar", "افزودن به تقویم"), null, { href: ics(r), download: "phraortes-routine.ics", ttl: 90000 }); } catch (e) {}
    return L(t, "Scheduled “" + r.name + "” at " + tm + " · " + dayName(days) + (auto ? " · auto-run" : "") + ". While Phraortes is open I'll prompt you (or catch up if you were away).", "«" + r.name + "» ساعت " + tm + " زمان‌بندی شد (" + dayName(days) + (auto ? "، اجرای خودکار" : "") + "). وقتی اپ بازه بهت یادآوری می‌کنم، و اگه نبودی موقع باز کردن جبران می‌کنم.");
  }
  /* ---------- panel UI ---------- */
  var st = D.createElement("style");
  st.textContent = ".au{margin:-4px 0 10px;padding:10px 12px;border-radius:12px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.08);font:13px -apple-system,system-ui,sans-serif;color:inherit}.au-r{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.au input[type=time]{background:rgba(255,255,255,.08);color:inherit;border:1px solid rgba(255,255,255,.14);border-radius:9px;padding:7px 9px;font:600 14px 'IBM Plex Mono',monospace;color-scheme:dark}.au-d{display:flex;gap:4px;margin-top:8px}.au-d button{flex:1;padding:7px 0;border-radius:8px;border:1px solid rgba(255,255,255,.12);background:transparent;color:inherit;font:600 11px -apple-system,system-ui,sans-serif;opacity:.55}.au-d button.on{opacity:1;background:rgba(232,196,104,.16);border-color:rgba(232,196,104,.5);color:#E8C468}.au-t{display:inline-flex;align-items:center;gap:6px;padding:6px 10px;border-radius:999px;border:1px solid rgba(255,255,255,.14);background:transparent;color:inherit;font:600 12px -apple-system,system-ui,sans-serif;opacity:.6}.au-t.on{opacity:1;border-color:rgba(88,196,143,.6);color:#58C48F;background:rgba(88,196,143,.1)}.au-i{font-size:11.5px;opacity:.55;margin-top:8px}.au-n{margin:0 0 10px;padding:12px 14px;border-radius:12px;background:linear-gradient(135deg,rgba(232,196,104,.14),rgba(88,196,143,.08));border:1px solid rgba(232,196,104,.3);font:600 13px -apple-system,system-ui,sans-serif}";
  D.head.appendChild(st);
  function html(i) {
    var r = routines()[i]; if (!r) return "";
    var s = r.sch, on = s && s.on, q = function (a) { return "PHR_AUTO.act(" + i + "," + a + ")"; };
    if (!s) return '<div class="au"><div class="au-r"><button class="au-t" onclick="' + q("'on'") + '">⏱ Schedule</button><span class="au-i" style="margin:0">Run this on a time, automatically prompted.</span></div></div>';
    return '<div class="au"><div class="au-r"><input type="time" value="' + esc(s.t) + '" onchange="' + q("'t',this.value") + '"><button class="au-t' + (on ? " on" : "") + '" onclick="' + q("'toggle'") + '">' + (on ? "● On" : "○ Paused") + '</button><button class="au-t' + (s.auto ? " on" : "") + '" onclick="' + q("'auto'") + '">Auto-run</button><button class="au-t" onclick="' + q("'ics'") + '">⏰ Alarm</button><button class="au-t" onclick="' + q("'off'") + '">✕</button></div>' +
      '<div class="au-d">' + DAYS.map(function (n, d) { return '<button class="' + (s.d.indexOf(d) >= 0 ? "on" : "") + '" onclick="' + q("'day'," + d) + '">' + n[0] + (n === "Thu" || n === "Tue" ? n[1] : "") + "</button>"; }).join("") + "</div>" +
      '<div class="au-i">' + (r.runs ? "Ran " + r.runs + "× · last " + new Date(r.lastRun).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }) : "Never ran") + (s.auto ? " · runs by itself while the app is open" : " · asks you with a tap") + "</div></div>";
  }
  function banner() {
    var n = nextRun(); if (!n) return "";
    var t = n.at, sameDay = t.toDateString() === new Date().toDateString();
    return '<div class="au-n">Next up · ' + esc(n.r.name) + " · " + (sameDay ? "today" : t.toLocaleDateString([], { weekday: "short" })) + " " + pad(t.getHours()) + ":" + pad(t.getMinutes()) + "</div>";
  }
  function act(i, k, v) {
    var a = routines(), r = a[i]; if (!r) return;
    if (k === "on") set(i, { on: 1 });
    else if (k === "off") { delete r.sch; save(a); }
    else if (k === "t" && /^\d{1,2}:\d{2}$/.test(v)) set(i, { t: pad(+v.split(":")[0]) + ":" + v.split(":")[1], last: "", skip: "" });
    else if (k === "toggle") set(i, { on: r.sch && r.sch.on ? 0 : 1 });
    else if (k === "auto") set(i, { auto: r.sch && r.sch.auto ? 0 : 1 });
    else if (k === "day") { var d = (r.sch.d || []).slice(), x = d.indexOf(v); if (x >= 0) { if (d.length > 1) d.splice(x, 1); } else d.push(v); set(i, { d: d.sort() }); }
    else if (k === "ics") { var u = ics(r), l = D.createElement("a"); l.href = u; l.download = "phraortes-routine.ics"; D.body.appendChild(l); l.click(); l.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 5000); return; }
    try { PHR_AX.rerender(); } catch (e) {}
  }
  W.PHR_AUTO = { cmd: cmd, tick: tick, html: html, banner: banner, act: act, set: set, next: nextRun, ics: ics };
  setInterval(function () { if (!D.hidden) tick(false); }, 20000);
  D.addEventListener("visibilitychange", function () { if (!D.hidden) setTimeout(function () { tick(true); }, 600); });
  setTimeout(function () { tick(true); }, 4000);
})();
