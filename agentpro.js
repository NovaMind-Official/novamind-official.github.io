/* Phraortes — Agent Studio (agentpro.js)
   Plan · Crew · Skills · Goals · Apps · Trust · Log  — one sheet, opened from Tools → "Agent Studio".
   Public: window.PHR_AP = { open(tab), plan(goal), runSkill(id), tools } */
(function () {
  "use strict";
  var W = window, D = document;
  var LS = function (k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v) } catch (e) { } return null };
  var J = function (k, d) { try { var x = JSON.parse(LS(k) || "null"); return x == null ? d : x } catch (e) { return d } };
  var SV = function (k, v) { LS(k, JSON.stringify(v)) };
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] }) }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6) }
  function short(s, n) { s = String(s == null ? "" : s); return s.length > (n || 400) ? s.slice(0, n || 400) + "…" : s }
  var K = { trust: "phr_ap_trust", log: "phr_ap_log", skills: "phr_ap_skills", goals: "phr_ap_goals", apps: "phr_ap_apps", plans: "phr_ap_plans", notes: "phr_ap_notes" };
  var TRUST_DEF = { paused: false, read: "auto", write: "auto", send: "ask", post: "ask", delete: "ask", spend: "block" };
  function trust() { var t = J(K.trust, {}); for (var k in TRUST_DEF) if (!(k in t)) t[k] = TRUST_DEF[k]; return t }
  function base() { try { return (0, eval)("WORKER_BASE_URL") } catch (e) { return "https://phraortes-api.esmaeilimatin20.workers.dev" } }

  /* ───────────── AI helpers ───────────── */
  async function ai(sys, usr) {
    if (typeof W.fetchAI !== "function") throw new Error("AI is not ready yet");
    var r = await W.fetchAI([{ role: "system", content: sys }, { role: "user", content: usr }], false, false);
    if (r && typeof r === "object") r = r.content || r.text || JSON.stringify(r);
    return String(r || "").trim();
  }
  function jparse(t) {
    t = String(t || "").replace(/```(?:json)?/gi, "").trim();
    var a = t.search(/[\[{]/); if (a < 0) return null;
    var open = t[a], close = open === "{" ? "}" : "]", depth = 0, inS = false, esc2 = false, i, end = -1;
    for (i = a; i < t.length; i++) { var c = t[i]; if (inS) { if (esc2) esc2 = false; else if (c === "\\") esc2 = true; else if (c === '"') inS = false; continue } if (c === '"') inS = true; else if (c === open) depth++; else if (c === close) { depth--; if (!depth) { end = i; break } } }
    if (end < 0) return null; try { return JSON.parse(t.slice(a, end + 1)) } catch (e) { return null }
  }
  async function post(path, body, ms) {
    var ctl = new AbortController(), tm = setTimeout(function () { ctl.abort() }, ms || 15000);
    try { var r = await fetch(base() + path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: ctl.signal }); return await r.json() } finally { clearTimeout(tm) }
  }

  /* ───────────── Tools ───────────── */
  function apps() { return J(K.apps, {}) }
  var TOOLS = {
    think: { r: "read", label: "Think", hint: '{"task":"what to work out or write"}', run: async function (a, c) { return await ai("You are a precise assistant completing ONE step of a larger job. Reply with the finished result only. Use the same language as the task.", "Task: " + a.task + (c.ctx() ? "\n\nResults of earlier steps:\n" + c.ctx() : "")) } },
    search: { r: "read", label: "Web search", hint: '{"query":"search words"}', run: async function (a) { var d = await post("/api/search", { query: a.query || "" }, 12000); return short(typeof d === "string" ? d : JSON.stringify(d.results || d), 3500) } },
    read_url: { r: "read", label: "Read page", hint: '{"url":"https://…"}', run: async function (a) { var d = await post("/api/fetch-url", { url: a.url || "" }, 15000); if (d.error) throw new Error(d.error); return short((d.title ? d.title + "\n" : "") + (d.text || ""), 4000) } },
    note: { r: "write", label: "Save note", hint: '{"title":"…","text":"…"}', run: async function (a) { var n = J(K.notes, []); n.unshift({ id: uid(), t: Date.now(), title: a.title || "Note", text: a.text || "" }); SV(K.notes, n.slice(0, 100)); return "Saved note: " + (a.title || "Note") } },
    calendar: { r: "write", label: "Calendar file (.ics)", hint: '{"title":"…","start":"2026-12-07T16:00","minutes":60,"details":"…"}', run: async function (a) {
      var d = new Date(a.start || Date.now() + 3600000); if (isNaN(d)) d = new Date(Date.now() + 3600000); var e = new Date(d.getTime() + (+a.minutes || 60) * 60000);
      var f = function (x) { return x.getUTCFullYear() + ("0" + (x.getUTCMonth() + 1)).slice(-2) + ("0" + x.getUTCDate()).slice(-2) + "T" + ("0" + x.getUTCHours()).slice(-2) + ("0" + x.getUTCMinutes()).slice(-2) + "00Z" };
      var ics = "BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Phraortes//EN\r\nBEGIN:VEVENT\r\nUID:" + uid() + "@phraortes\r\nDTSTAMP:" + f(new Date()) + "\r\nDTSTART:" + f(d) + "\r\nDTEND:" + f(e) + "\r\nSUMMARY:" + String(a.title || "Event").replace(/[\r\n,;]/g, " ") + "\r\nDESCRIPTION:" + String(a.details || "").replace(/[\r\n,;]/g, " ") + "\r\nEND:VEVENT\r\nEND:VCALENDAR";
      var u = URL.createObjectURL(new Blob([ics], { type: "text/calendar" })), l = D.createElement("a"); l.href = u; l.download = "event.ics"; D.body.appendChild(l); l.click(); setTimeout(function () { l.remove(); URL.revokeObjectURL(u) }, 4000); return "Calendar file ready: " + (a.title || "Event") + " · " + d.toLocaleString() } },
    app: { r: "write", label: "Do it in the app", hint: '{"action":"…","args":{}}', run: async function (a) { if (!W.PHR_AGENT || !W.PHR_AGENT.do) throw new Error("In-app agent not available"); var r = await W.PHR_AGENT.do(a.action, a.args || {}); return short(typeof r === "string" ? r : JSON.stringify(r) || "Done", 300) } },
    email: { r: "send", label: "Email (opens your mail app)", hint: '{"to":"a@b.com","subject":"…","body":"…"}', run: async function (a) { W.location.href = "mailto:" + encodeURIComponent(a.to || "") + "?subject=" + encodeURIComponent(a.subject || "") + "&body=" + encodeURIComponent(a.body || ""); return "Email draft opened — press Send in your mail app" } },
    whatsapp: { r: "send", label: "WhatsApp (opens chat)", hint: '{"phone":"98912…","text":"…"}', run: async function (a) { W.open("https://wa.me/" + String(a.phone || "").replace(/\D/g, "") + "?text=" + encodeURIComponent(a.text || ""), "_blank"); return "WhatsApp opened with your message — press Send" } },
    telegram: { r: "send", label: "Telegram message", needs: "telegram", hint: '{"text":"message"}', run: async function (a) {
      var t = apps().telegram || {}; var r = await (await fetch("https://api.telegram.org/bot" + t.token + "/sendMessage", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ chat_id: t.chat, text: String(a.text || "").slice(0, 4000) }) })).json();
      if (!r.ok) throw new Error(r.description || "Telegram refused"); return { out: "Sent to Telegram", undo: { kind: "telegram", mid: r.result.message_id } } },
      undo: async function (u) { var t = apps().telegram || {}; var r = await (await fetch("https://api.telegram.org/bot" + t.token + "/deleteMessage", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ chat_id: t.chat, message_id: u.mid }) })).json(); if (!r.ok) throw new Error(r.description || "Could not delete"); return "Message deleted" } },
    github_issue: { r: "post", label: "GitHub issue", needs: "github", hint: '{"title":"…","body":"…"}', run: async function (a) {
      var g = apps().github || {}; var r = await fetch("https://api.github.com/repos/" + g.repo + "/issues", { method: "POST", headers: { Authorization: "Bearer " + g.token, Accept: "application/vnd.github+json", "Content-Type": "application/json" }, body: JSON.stringify({ title: a.title || "Issue", body: a.body || "" }) }); var d = await r.json();
      if (!r.ok) throw new Error(d.message || "GitHub refused"); return { out: "Issue #" + d.number + " created", undo: { kind: "github", n: d.number } } },
      undo: async function (u) { var g = apps().github || {}; var r = await fetch("https://api.github.com/repos/" + g.repo + "/issues/" + u.n, { method: "PATCH", headers: { Authorization: "Bearer " + g.token, Accept: "application/vnd.github+json", "Content-Type": "application/json" }, body: JSON.stringify({ state: "closed" }) }); if (!r.ok) throw new Error("Could not close"); return "Issue closed" } },
    webhook: { r: "send", label: "Webhook (Make · Zapier · n8n)", needs: "webhook", hint: '{"payload":{"any":"json"}}', run: async function (a) { var w = apps().webhook || {}; var r = await fetch(w.url, { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify({ source: "phraortes", at: new Date().toISOString(), data: a.payload || a }) }); return "Webhook sent (" + r.status + ")" } }
  };
  var RISK = { read: "Read the web & think", write: "Save inside the app / make files", send: "Send messages", post: "Post publicly", delete: "Delete anything", spend: "Spend money" };
  var RISK_HELP = { read: "Searching, reading pages, writing text.", write: "Notes, calendar files, in-app actions.", send: "Telegram, email, WhatsApp, webhooks.", post: "GitHub issues and other public posts.", delete: "Not used by any tool yet — reserved.", spend: "Payments are never made by the agent." };

  /* ───────────── State ───────────── */
  var UI = { tab: "plan", open: false, plans: J(K.plans, []), cur: null, crew: null, busy: {}, lang: "en-US", rec: null };
  if (UI.plans.length) UI.cur = UI.plans[0].id;
  function savePlans() { SV(K.plans, UI.plans.slice(0, 20)) }
  function curPlan() { return UI.plans.filter(function (p) { return p.id === UI.cur })[0] || null }
  function log(e) { var l = J(K.log, []); e.t = Date.now(); e.id = uid(); l.unshift(e); SV(K.log, l.slice(0, 300)); return e }

  /* ───────────── Planning ───────────── */
  function toolsDoc() { return Object.keys(TOOLS).map(function (k) { return "- " + k + " " + TOOLS[k].hint + " — " + TOOLS[k].label }).join("\n") }
  async function makePlan(goal, extra) {
    var ap = ""; try { ap = (W.PHR_AGENT && W.PHR_AGENT.ids || []).slice(0, 40).join(", ") } catch (e) { }
    var conn = apps(), have = ["telegram", "github", "webhook"].filter(function (k) { return conn[k] && (conn[k].token || conn[k].url) }).join(", ") || "none";
    var sys = "You are the planner of an AI agent. Turn the user's goal into a short plan of at most 8 steps using ONLY these tools:\n" + toolsDoc() + "\n\nIn-app actions available to the 'app' tool: " + ap + "\nConnected apps: " + have + " (do not use telegram/github/webhook unless connected).\nRules: reply with ONLY JSON: {\"title\":\"short title\",\"steps\":[{\"tool\":\"name\",\"title\":\"what this step does\",\"args\":{…}}]}. Use {{1}}, {{2}} inside args to insert the output of an earlier step (by number). Search/read before writing when facts are needed. Put sending/posting steps last. Write titles in the user's language. Never invent email addresses, phone numbers or tokens: if unknown, use a 'think' step to draft the text instead.";
    var raw = await ai(sys, goal + (extra ? "\n\n" + extra : "")), j = jparse(raw);
    if (!j || !Array.isArray(j.steps) || !j.steps.length) throw new Error("Could not make a plan — try describing the goal a little differently");
    var steps = j.steps.slice(0, 8).map(function (s, i) { var tool = TOOLS[s.tool] ? s.tool : "think"; var args = s.args && typeof s.args === "object" ? s.args : {}; if (tool === "think" && !args.task) args.task = s.title || goal; return { n: i + 1, tool: tool, title: String(s.title || TOOLS[tool].label).slice(0, 120), args: args, status: "pending" } });
    return { id: uid(), goal: goal, title: String(j.title || goal).slice(0, 80), t: Date.now(), steps: steps };
  }
  function gate(step) {
    var t = trust(), tool = TOOLS[step.tool]; if (t.paused) return "blocked";
    var m = t[tool.r] || "ask"; if (m === "block") return "blocked"; if (m === "ask" && !step.ok) return "waiting"; return "go";
  }
  function fill(v, p) { if (typeof v === "string") return v.replace(/\{\{(\d+)\}\}/g, function (m, n) { var s = p.steps[+n - 1]; return s && s.out ? short(s.out, 1800) : "" }); if (Array.isArray(v)) return v.map(function (x) { return fill(x, p) }); if (v && typeof v === "object") { var o = {}; for (var k in v) o[k] = fill(v[k], p); return o } return v }
  async function runStep(p, s) {
    var tool = TOOLS[s.tool]; var g = gate(s);
    if (g === "blocked") { s.status = "blocked"; s.err = trust().paused ? "Agent is paused in Trust" : "Blocked in Trust: " + RISK[tool.r]; return false }
    if (g === "waiting") { s.status = "waiting"; return false }
    if (tool.needs && !((apps()[tool.needs] || {}).token || (apps()[tool.needs] || {}).url)) { s.status = "failed"; s.err = "Connect " + tool.needs + " in Apps first"; return false }
    s.status = "running"; s.err = ""; render();
    try {
      var args = fill(s.args, p), r = await tool.run(args, { ctx: function () { return p.steps.filter(function (x) { return x.status === "done" && x.out }).map(function (x) { return x.n + ". " + x.title + ":\n" + short(x.out, 1200) }).join("\n\n") } });
      if (r && typeof r === "object") { s.undo = r.undo || null; r = r.out } s.out = String(r == null ? "" : r); s.status = "done"; s.at = Date.now();
      log({ tool: s.tool, title: s.title, status: "done", out: short(s.out, 300), undo: s.undo || null, plan: p.id }); return true;
    } catch (e) { s.status = "failed"; s.err = String(e && e.message || e).slice(0, 200); log({ tool: s.tool, title: s.title, status: "failed", out: s.err, plan: p.id }); return false }
  }
  async function runAll(p) {
    if (UI.busy[p.id]) return; UI.busy[p.id] = 1;
    try { for (var i = 0; i < p.steps.length; i++) { var s = p.steps[i]; if (s.status === "done" || s.status === "skipped") continue; var ok = await runStep(p, s); savePlans(); render(); if (!ok) break } } finally { UI.busy[p.id] = 0; savePlans(); render() }
  }

  /* ───────────── Crew ───────────── */
  var ROLES = [
    ["research", "Researcher", "🔎", "Find the key facts, options and numbers for this goal. Use the search notes if given. Be concrete; bullet points; no fluff."],
    ["build", "Builder", "⌨", "Produce the main deliverable for this goal: the actual content, steps, code or structure — complete and ready to use."],
    ["design", "Designer", "✦", "Propose the look, layout, naming, tone and visual ideas for this goal. Give specific choices (colors, fonts, structure, image prompts)."],
    ["review", "Reviewer", "✓", "You receive the work of the other three. Check it for mistakes, gaps and risks, then write ONE final merged answer for the user: complete, clean and ready to use, with a short list of what to double-check."]
  ];
  async function runCrew(goal) {
    var c = UI.crew = { goal: goal, lanes: ROLES.map(function (r) { return { id: r[0], name: r[1], ic: r[2], st: "wait", out: "" } }), final: "" }; render();
    var L = function (id) { return c.lanes.filter(function (x) { return x.id === id })[0] };
    var work = async function (id) {
      var l = L(id), role = ROLES.filter(function (r) { return r[0] === id })[0]; l.st = "run"; render();
      try {
        var extra = ""; if (id === "research") { try { var d = await post("/api/search", { query: goal.slice(0, 120) }, 12000); extra = "\n\nSearch notes:\n" + short(JSON.stringify(d.results || d), 2500) } catch (e) { } }
        l.out = await ai("You are the " + role[1] + " in a small expert crew. " + role[3] + " Reply in the same language as the goal.", "Goal: " + goal + extra); l.st = "done";
      } catch (e) { l.st = "fail"; l.out = String(e.message || e) } render();
    };
    await Promise.all(["research", "build", "design"].map(work));
    var rv = L("review"); rv.st = "run"; render();
    try { c.final = await ai("You are the Reviewer in a small expert crew. " + ROLES[3][3] + " Reply in the same language as the goal.", "Goal: " + goal + "\n\nRESEARCHER:\n" + short(L("research").out, 3000) + "\n\nBUILDER:\n" + short(L("build").out, 5000) + "\n\nDESIGNER:\n" + short(L("design").out, 3000)); rv.out = c.final; rv.st = "done" } catch (e) { rv.st = "fail"; rv.out = String(e.message || e) }
    log({ tool: "crew", title: short(goal, 70), status: rv.st === "done" ? "done" : "failed", out: short(c.final, 300) }); render();
  }

  /* ───────────── Skills + schedule ───────────── */
  function skills() { return J(K.skills, []) }
  function saveSkill(name, plan) { var s = skills(); s.unshift({ id: uid(), name: String(name || plan.title).slice(0, 60), steps: plan.steps.map(function (x) { return { n: x.n, tool: x.tool, title: x.title, args: x.args } }), sched: null, last: 0 }); SV(K.skills, s.slice(0, 40)) }
  function skillPlan(sk, input) { var steps = JSON.parse(JSON.stringify(sk.steps)).map(function (x) { x.status = "pending"; x.args = JSON.parse(JSON.stringify(x.args).replace(/\{\{input\}\}/g, String(input || "").replace(/["\\\n]/g, " "))); return x }); return { id: uid(), goal: sk.name, title: sk.name, t: Date.now(), steps: steps, skill: sk.id } }
  function runSkill(id, input, bg) {
    var sk = skills().filter(function (x) { return x.id === id })[0]; if (!sk) return null;
    var p = skillPlan(sk, input); UI.plans.unshift(p); UI.cur = p.id; savePlans(); var all = skills(); all.forEach(function (x) { if (x.id === id) x.last = Date.now() }); SV(K.skills, all); runAll(p); if (!bg) UI.tab = "plan"; render(); return p;
  }
  function dueTick() {
    var now = new Date(), hm = ("0" + now.getHours()).slice(-2) + ":" + ("0" + now.getMinutes()).slice(-2), day = now.toDateString(), all = skills(), ch = 0;
    all.forEach(function (sk) { if (sk.sched && sk.sched.on && sk.sched.time && hm >= sk.sched.time && sk.sched.day !== day) { sk.sched.day = day; ch = 1; setTimeout(function () { runSkill(sk.id, "", true); toast("Skill “" + sk.name + "” started") }, 50) } });
    if (ch) SV(K.skills, all);
  }
  function toast(m) { try { if (typeof W.showToast === "function") return W.showToast(m) } catch (e) { } }

  /* ───────────── Goals ───────────── */
  function goals() { return J(K.goals, []) }
  async function goalTick(id) {
    var all = goals(), g = all.filter(function (x) { return x.id === id })[0]; if (!g || UI.busy["g" + id]) return; if (trust().paused || trust().read === "block") { toast("Agent is paused or search is blocked in Trust"); return }
    UI.busy["g" + id] = 1; render();
    try {
      var found = ""; try { var d = await post("/api/search", { query: g.text.slice(0, 120) }, 12000); found = short(JSON.stringify(d.results || d), 2800) } catch (e) { }
      var raw = await ai("You track ONE long-term goal for a user. Given the goal, earlier notes and fresh web search results, reply ONLY with JSON: {\"status\":\"ok|needs_you|done|blocked\",\"note\":\"one or two sentences of progress\",\"next\":\"best next action\"}. Use the user's language. 'needs_you' only if a human decision or approval is needed.", "Goal: " + g.text + "\nEarlier notes: " + (g.hist || []).slice(0, 3).map(function (h) { return h.note }).join(" | ") + "\n\nFresh search results:\n" + found);
      var j = jparse(raw) || { status: "ok", note: short(raw, 200), next: "" }; var st = /^(ok|needs_you|done|blocked)$/.test(j.status) ? j.status : "ok";
      all = goals(); all.forEach(function (x) { if (x.id === id) { x.status = st; x.last = Date.now(); x.hist = [{ t: Date.now(), note: String(j.note || "").slice(0, 300), next: String(j.next || "").slice(0, 200), status: st }].concat(x.hist || []).slice(0, 12) } }); SV(K.goals, all);
      log({ tool: "goal", title: short(g.text, 60), status: "done", out: short(j.note, 200) });
    } catch (e) { toast("Goal check failed: " + short(e.message, 60)) } finally { UI.busy["g" + id] = 0; render() }
  }
  function autoGoals() { goals().filter(function (g) { return g.status !== "done" && g.auto && Date.now() - (g.last || 0) > (g.every || 24) * 3600000 }).slice(0, 2).forEach(function (g, i) { setTimeout(function () { goalTick(g.id) }, 3000 + i * 4000) }) }

  /* ───────────── Voice ───────────── */
  function mic(cb) {
    var SR = W.SpeechRecognition || W.webkitSpeechRecognition; if (!SR) { toast("Voice input is not supported in this browser"); return }
    if (UI.rec) { try { UI.rec.stop() } catch (e) { } UI.rec = null; render(); return }
    var r = new SR(); r.lang = UI.lang; r.interimResults = false; r.maxAlternatives = 1; UI.rec = r;
    r.onresult = function (e) { var t = e.results[0][0].transcript; cb(t) }; r.onend = function () { UI.rec = null; render() }; r.onerror = function () { UI.rec = null; render() };
    try { r.start() } catch (e) { UI.rec = null } render();
  }

  /* ───────────── UI ───────────── */
  var TABS = [["plan", "Plan"], ["crew", "Crew"], ["skills", "Skills"], ["goals", "Goals"], ["apps", "Apps"], ["trust", "Trust"], ["log", "Log"]];
  function css() {
    if (D.getElementById("apx-css")) return; var s = D.createElement("style"); s.id = "apx-css";
    s.textContent = "#apx{position:fixed;inset:0;z-index:100001;display:none;flex-direction:column;background:rgba(5,6,12,.97);color:#f4efe0;font-family:'Space Grotesk','Vazirmatn',-apple-system,system-ui,sans-serif;-webkit-backdrop-filter:blur(18px);backdrop-filter:blur(18px)}#apx.on{display:flex}" +
      "#apx *{box-sizing:border-box}#apx .hd{display:flex;align-items:center;gap:10px;padding:calc(14px + env(safe-area-inset-top)) 16px 8px}#apx .hd>div{flex:1;min-width:0}#apx .hd b{font:700 18px 'Space Grotesk',sans-serif;letter-spacing:-.02em;flex:1}#apx .hd em{font:600 10px 'Space Mono',ui-monospace,monospace;color:#8c7a3c;letter-spacing:.14em;font-style:normal;display:block;margin-bottom:2px}" +
      "#apx .x{width:38px;height:38px;border-radius:50%;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.06);color:#fff;font-size:18px;cursor:pointer}" +
      "#apx .tb{display:flex;gap:7px;overflow-x:auto;padding:4px 16px 10px;scrollbar-width:none}#apx .tb::-webkit-scrollbar{display:none}#apx .tb button{flex:none;padding:8px 15px;border-radius:99px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.05);color:rgba(255,255,255,.75);font:600 13px inherit;cursor:pointer}#apx .tb button.on{background:#e8c468;color:#1a1405;border-color:#e8c468}" +
      "#apx .bd{flex:1;overflow-y:auto;padding:4px 16px calc(30px + env(safe-area-inset-bottom));-webkit-overflow-scrolling:touch}" +
      "#apx .cd{background:linear-gradient(180deg,#120f07,#0c0a06);border:1px solid rgba(232,196,104,.2);border-radius:18px;padding:14px;margin-bottom:12px}#apx .cd h4{margin:0 0 4px;font:650 16px inherit;letter-spacing:-.01em}#apx .mn{font:700 10px 'Space Mono',ui-monospace,monospace;letter-spacing:.14em;color:#8c7a3c;text-transform:uppercase}#apx p{margin:4px 0;color:#a9a58f;font-size:13px;line-height:1.5}" +
      "#apx textarea,#apx input,#apx select{width:100%;background:#0a0d1f;border:1px solid #243366;border-radius:14px;color:#fff;padding:12px 14px;font:500 15px inherit;outline:0;margin:6px 0;-webkit-user-select:text;user-select:text}#apx textarea{min-height:84px;resize:vertical}#apx input[type=time]{width:auto}" +
      "#apx .bt{display:inline-flex;align-items:center;gap:6px;border-radius:99px;padding:10px 17px;font:650 13.5px inherit;cursor:pointer;border:1px solid rgba(232,196,104,.4);background:none;color:#e8c468;margin:4px 6px 4px 0}#apx .bt.g{background:linear-gradient(180deg,#f0d27a,#d9ab3c);color:#1a1405;border:0}#apx .bt.s{padding:7px 12px;font-size:12.5px}#apx .bt:disabled{opacity:.45}#apx .bt.r{border-color:rgba(255,120,120,.4);color:#ff8f8f}" +
      "#apx .ch{display:inline-block;border:1px solid rgba(232,196,104,.25);border-radius:99px;padding:6px 12px;margin:3px 4px 3px 0;color:#e8c468;font-size:12.5px;cursor:pointer;background:#120f07}" +
      "#apx .st{display:flex;gap:11px;align-items:flex-start;padding:11px 0;border-bottom:1px solid #1d1808}#apx .st:last-child{border:0}#apx .ic{flex:none;width:24px;height:24px;border-radius:50%;border:1.5px solid #e8c468;display:grid;place-items:center;font-size:12px;color:#e8c468;margin-top:1px}#apx .ic.done{background:#e8c468;color:#1a1405}#apx .ic.failed,#apx .ic.blocked{border-color:#ff8f8f;color:#ff8f8f}#apx .ic.running{border-style:dashed;animation:apxs 1.2s linear infinite}#apx .ic.waiting{border-color:#7aa7ff;color:#7aa7ff}@keyframes apxs{to{transform:rotate(360deg)}}" +
      "#apx .tg{display:inline-block;font:700 9.5px 'Space Mono',monospace;letter-spacing:.1em;color:#8c7a3c;border:1px solid #3a3013;border-radius:6px;padding:2px 6px;margin-right:6px;vertical-align:middle}#apx .out{margin-top:6px;white-space:pre-wrap;word-break:break-word;font-size:12.5px;color:#cfc9b4;background:#0a0d1f;border:1px solid #1d2a55;border-radius:12px;padding:10px;max-height:190px;overflow:auto}#apx .err{color:#ff8f8f;font-size:12.5px;margin-top:4px}" +
      "#apx .seg{display:flex;border:1px solid #3a3013;border-radius:99px;overflow:hidden}#apx .seg button{flex:1;padding:8px 0;background:none;border:0;color:#a9a58f;font:650 12.5px inherit;cursor:pointer}#apx .seg button.on{background:#e8c468;color:#1a1405}#apx .seg button.on.blk{background:#ff8f8f}" +
      "#apx .bar{height:7px;border-radius:7px;background:#1d1808;overflow:hidden;margin-top:6px}#apx .bar i{display:block;height:100%;width:38%;background:linear-gradient(90deg,#e8c468,#b88a2a);border-radius:7px}#apx .bar.run i{animation:apxb 1.2s ease-in-out infinite alternate}#apx .bar.done i{width:100%}#apx .bar.fail i{width:100%;background:#ff8f8f}@keyframes apxb{from{margin-left:0}to{margin-left:62%}}" +
      "#apx .row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}#apx .grow{flex:1;min-width:0}#apx .dot{width:9px;height:9px;border-radius:50%;display:inline-block;margin-right:6px;background:#3dff9a}#apx .dot.y{background:#e8c468}#apx .dot.g{background:#555}#apx .dot.r{background:#ff8f8f}#apx .sw{flex:none;width:44px;height:26px;border-radius:99px;background:#2a2209;position:relative;border:0;cursor:pointer}#apx .sw::after{content:'';position:absolute;top:3px;left:3px;width:20px;height:20px;border-radius:50%;background:#6b5a22;transition:.2s}#apx .sw.on{background:#e8c468}#apx .sw.on::after{left:21px;background:#1a1405}" +
      "#apx .lg{display:flex;gap:10px;padding:10px 0;border-bottom:1px solid #1d1808;font-size:13px}#apx .lg:last-child{border:0}#apx .lg time{flex:none;font:600 10.5px 'Space Mono',monospace;color:#8c7a3c;width:56px;padding-top:2px}";
    D.head.appendChild(s);
  }
  function ensure() { css(); var el = D.getElementById("apx"); if (!el) { el = D.createElement("div"); el.id = "apx"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "Agent Studio"); D.body.appendChild(el); el.addEventListener("click", onClick); el.addEventListener("change", onChange) } return el }
  function ti(ms) { var d = new Date(ms); return ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2) }
  var ICON = { pending: "·", running: "◌", done: "✓", failed: "!", blocked: "⛔", waiting: "?", skipped: "–" };

  function planView() {
    var p = curPlan(), h = '<div class="cd"><div class="mn">Your goal</div><textarea id="ap-goal" dir="auto" placeholder="Tell the agent what you want done — in any language…">' + esc(UI.draft || "") + '</textarea><div class="row"><button class="bt g" data-a="mkplan"' + (UI.busy.mk ? " disabled" : "") + '>' + (UI.busy.mk ? "Planning…" : "✦ Make a plan") + '</button><button class="bt" data-a="mic">' + (UI.rec ? "■ Stop" : "🎙 Speak") + '</button><button class="bt s" data-a="lang">' + (UI.lang === "fa-IR" ? "FA" : "EN") + '</button></div>' +
      '<div>' + ["Research the best 3 laptops under $900 and give me a comparison", "یک برنامه‌ی مطالعه‌ی هفتگی بساز و فایل تقویمش را آماده کن", "Write a launch post for my app and draft the email"].map(function (x) { return '<span class="ch" data-a="ex" data-v="' + esc(x) + '">' + esc(short(x, 44)) + '</span>' }).join("") + '</div></div>';
    if (UI.plans.length > 1) h += '<div style="margin:0 0 10px">' + UI.plans.slice(0, 6).map(function (x) { var w = x.steps.some(function (s) { return s.status === "waiting" }); return '<span class="ch" style="' + (x.id === UI.cur ? "background:#e8c468;color:#1a1405" : "") + '" data-a="pick" data-id="' + x.id + '">' + (w ? "● " : "") + esc(short(x.title, 22)) + '</span>' }).join("") + '</div>';
    if (!p) return h + '<p style="text-align:center;padding:26px 10px">No plan yet. Describe a goal above — the agent will show every step before it touches anything.</p>';
    var busy = UI.busy[p.id], left = p.steps.filter(function (s) { return s.status !== "done" && s.status !== "skipped" }).length;
    h += '<div class="cd"><div class="row"><div class="grow"><div class="mn">Plan</div><h4>' + esc(p.title) + '</h4></div><button class="bt s r" data-a="delplan">Delete</button></div>';
    p.steps.forEach(function (s, i) {
      var T = TOOLS[s.tool], g = s.status === "pending" || s.status === "waiting" ? gate(s) : "";
      h += '<div class="st"><span class="ic ' + s.status + '">' + ICON[s.status] + '</span><div class="grow"><div><span class="tg">' + esc(T.label.toUpperCase()) + '</span><b style="font-weight:600">' + esc(s.title) + '</b></div>' +
        (s.status === "waiting" ? '<p style="color:#7aa7ff">Needs your OK — this step ' + esc(RISK[T.r].toLowerCase()) + '.</p>' : "") + (s.err ? '<div class="err">' + esc(s.err) + '</div>' : "") + (s.out ? '<div class="out">' + esc(short(s.out, 1500)) + '</div>' : "") +
        '<div class="row" style="margin-top:6px">' + (s.status === "waiting" ? '<button class="bt g s" data-a="ok" data-i="' + i + '">Approve & run</button>' : "") + ((s.status === "pending" || s.status === "failed" || s.status === "blocked") && !busy ? '<button class="bt s" data-a="one" data-i="' + i + '">Run this</button>' : "") + (s.status !== "done" && s.status !== "skipped" && !busy ? '<button class="bt s" data-a="edit" data-i="' + i + '">Edit</button><button class="bt s" data-a="skip" data-i="' + i + '">Skip</button>' : "") + (s.undo && s.status === "done" ? '<button class="bt s r" data-a="undo" data-i="' + i + '">Undo</button>' : "") + '</div></div></div>';
    });
    h += '<div class="row" style="margin-top:8px"><button class="bt g" data-a="runall"' + (busy || !left ? " disabled" : "") + '>' + (busy ? "Running…" : left ? "▶ Run all" : "All done") + '</button><button class="bt" data-a="saveskill">Save as skill</button></div></div>';
    return h;
  }
  function crewView() {
    var c = UI.crew, h = '<div class="cd"><div class="mn">Crew mode</div><p>Four specialists work in parallel on one big goal: researcher, builder, designer — then a reviewer merges and checks everything.</p><textarea id="ap-crew" dir="auto" placeholder="e.g. Launch my coffee-shop brand: name ideas, landing page copy, logo & photo prompts, Instagram plan">' + esc(UI.draftCrew || "") + '</textarea><div class="row"><button class="bt g" data-a="crew"' + (c && c.lanes.some(function (l) { return l.st === "run" }) ? " disabled" : "") + '>✦ Start crew</button><button class="bt" data-a="mic2">' + (UI.rec ? "■ Stop" : "🎙 Speak") + '</button></div></div>';
    if (!c) return h;
    h += '<div class="cd">' + c.lanes.map(function (l) { return '<div class="st"><span class="ic ' + (l.st === "done" ? "done" : l.st === "fail" ? "failed" : l.st === "run" ? "running" : "") + '">' + l.ic + '</span><div class="grow"><div class="mn">' + esc(l.name) + ' · ' + (l.st === "wait" ? "waiting" : l.st === "run" ? "working" : l.st === "done" ? "done" : "failed") + '</div><div class="bar ' + (l.st === "run" ? "run" : l.st === "done" ? "done" : l.st === "fail" ? "fail" : "") + '"><i></i></div>' + (l.out && l.id !== "review" ? '<details><summary class="mn" style="cursor:pointer;margin-top:6px">See work</summary><div class="out">' + esc(short(l.out, 3500)) + '</div></details>' : "") + '</div></div>' }).join("") + '</div>';
    if (c.final) h += '<div class="cd"><div class="mn">Final result</div><div class="out" style="max-height:none;font-size:13.5px">' + esc(c.final) + '</div><div class="row" style="margin-top:8px"><button class="bt g s" data-a="cpfinal">Copy</button><button class="bt s" data-a="crewplan">Turn into a plan</button></div></div>';
    return h;
  }
  function skillsView() {
    var all = skills(), h = '<div class="cd"><div class="mn">Teach a skill</div><p>Describe a job you repeat. The agent builds the steps and remembers them. Use {{input}} for something you type each time.</p><input id="ap-skn" dir="auto" placeholder="e.g. Daily news brief about {{input}}"><button class="bt g" data-a="mkskill"' + (UI.busy.sk ? " disabled" : "") + '>' + (UI.busy.sk ? "Learning…" : "✦ Create skill") + '</button></div>';
    if (!all.length) return h + '<p style="text-align:center;padding:20px">No skills yet. Make one above, or run a plan and tap “Save as skill”.</p>';
    return h + all.map(function (s) { return '<div class="cd"><div class="row"><div class="grow"><h4>' + esc(s.name) + '</h4><div class="mn">' + s.steps.length + ' steps' + (s.last ? ' · last ' + new Date(s.last).toLocaleDateString() : "") + '</div></div><button class="bt s r" data-a="delskill" data-id="' + s.id + '">✕</button></div><div class="row" style="margin-top:6px"><button class="bt g s" data-a="runskill" data-id="' + s.id + '">▶ Run</button><span class="mn">Daily at</span><input type="time" style="margin:0;padding:6px 10px;font-size:14px" data-a="sktime" data-id="' + s.id + '" value="' + esc(s.sched && s.sched.time || "08:00") + '"><button class="sw' + (s.sched && s.sched.on ? " on" : "") + '" data-a="skon" data-id="' + s.id + '" aria-label="Schedule"></button></div></div>' }).join("") + '<p>Scheduled skills run while Phraortes is open (the app checks every 30 seconds, and catches up when you open it).</p>';
  }
  function goalsView() {
    var all = goals(), cnt = { done: 0, needs: 0, ok: 0, blocked: 0 }; all.forEach(function (g) { if (g.status === "done") cnt.done++; else if (g.status === "needs_you") cnt.needs++; else if (g.status === "blocked") cnt.blocked++; else cnt.ok++ });
    var h = '<div class="cd"><div class="mn">Morning brief</div><h4>' + cnt.ok + ' on track · ' + cnt.needs + ' need you · ' + cnt.blocked + ' blocked · ' + cnt.done + ' done</h4><p>Goals are checked with fresh web results when you open the app (every 12–24 h) or when you tap “Check now”.</p></div>' +
      '<div class="cd"><div class="mn">New goal</div><textarea id="ap-goalnew" dir="auto" placeholder="e.g. Find me a flight to Istanbul under $200 · Track the price of an RTX 4070 · Grow my Instagram to 5k"></textarea><div class="row"><select id="ap-every" style="width:auto"><option value="12">Check every 12 h</option><option value="24" selected>Check every 24 h</option><option value="72">Check every 3 days</option></select><button class="bt g" data-a="addgoal">+ Add goal</button></div></div>';
    if (!all.length) return h;
    return h + all.map(function (g) { var l = (g.hist || [])[0], dc = g.status === "done" ? "" : g.status === "needs_you" ? "y" : g.status === "blocked" ? "r" : ""; return '<div class="cd"><div class="row"><span class="dot ' + dc + '"></span><div class="grow"><h4>' + esc(g.text) + '</h4><div class="mn">' + (g.status === "needs_you" ? "needs you" : g.status || "new") + (g.last ? " · checked " + ti(g.last) : "") + '</div></div></div>' + (l ? '<p>' + esc(l.note) + '</p>' + (l.next ? '<p><b style="color:#e8c468">Next:</b> ' + esc(l.next) + '</p>' : "") : "") + '<div class="row"><button class="bt s g" data-a="gtick" data-id="' + g.id + '"' + (UI.busy["g" + g.id] ? " disabled" : "") + '>' + (UI.busy["g" + g.id] ? "Checking…" : "Check now") + '</button><button class="bt s" data-a="gplan" data-id="' + g.id + '">Make a plan</button><button class="bt s" data-a="gdone" data-id="' + g.id + '">Mark done</button><button class="bt s r" data-a="gdel" data-id="' + g.id + '">Delete</button></div></div>' }).join("");
  }
  function appsView() {
    var a = apps(), T = a.telegram || {}, G = a.github || {}, Wh = a.webhook || {}, on = function (x) { return '<span class="dot ' + (x ? "" : "g") + '"></span>' };
    return '<div class="cd"><div class="row">' + on(T.token) + '<h4 class="grow">Telegram</h4></div><p>Create a bot with @BotFather, paste its token, and your chat ID (message @userinfobot). The agent can send you messages — and delete them if you undo.</p><input id="ap-tgt" placeholder="Bot token" value="' + esc(T.token || "") + '" autocomplete="off"><input id="ap-tgc" placeholder="Chat ID" value="' + esc(T.chat || "") + '" inputmode="numeric"><button class="bt g s" data-a="svtg">Save & test</button></div>' +
      '<div class="cd"><div class="row">' + on(G.token) + '<h4 class="grow">GitHub</h4></div><p>A fine-grained token with “Issues: read & write” on one repository. Used for creating (and closing) issues.</p><input id="ap-ght" placeholder="Token" value="' + esc(G.token || "") + '" autocomplete="off"><input id="ap-ghr" placeholder="owner/repository" value="' + esc(G.repo || "") + '"><button class="bt g s" data-a="svgh">Save & test</button></div>' +
      '<div class="cd"><div class="row">' + on(Wh.url) + '<h4 class="grow">Webhook · every other app</h4></div><p>Connect Make, Zapier or n8n here and the agent can reach Gmail, Google Sheets, Notion, Slack, Instagram and thousands more: build a scenario that starts with “Webhook”, paste its URL.</p><input id="ap-whu" placeholder="https://hook.make.com/…" value="' + esc(Wh.url || "") + '"><button class="bt g s" data-a="svwh">Save & test</button></div>' +
      '<div class="cd"><h4>Built in (no setup)</h4><p><span class="dot"></span>Web search & page reading<br><span class="dot"></span>Calendar files (.ics) — open to add to Apple/Google Calendar<br><span class="dot"></span>Email & WhatsApp — opens your app with the message ready<br><span class="dot"></span>Everything inside Phraortes (timers, notes, memory…)</p><p>Keys stay on this device only, in your browser storage.</p></div>';
  }
  function trustView() {
    var t = trust(), h = '<div class="cd"><div class="row"><div class="grow"><h4>Pause everything</h4><p>Stops the agent from doing anything until you switch it back.</p></div><button class="sw' + (t.paused ? " on" : "") + '" data-a="pause" aria-label="Pause"></button></div></div>';
    h += '<div class="cd"><div class="mn">What may the agent do?</div>' + Object.keys(RISK).map(function (k) { var m = t[k]; return '<div style="padding:11px 0;border-bottom:1px solid #1d1808"><div style="font-weight:600">' + RISK[k] + '</div><p style="margin:2px 0 8px">' + RISK_HELP[k] + '</p><div class="seg"><button data-a="tr" data-k="' + k + '" data-v="block" class="' + (m === "block" ? "on blk" : "") + '">Block</button><button data-a="tr" data-k="' + k + '" data-v="ask" class="' + (m === "ask" ? "on" : "") + '">Ask first</button><button data-a="tr" data-k="' + k + '" data-v="auto" class="' + (m === "auto" ? "on" : "") + '">Allow</button></div></div>' }).join("") + '</div>';
    return h + '<p>Passwords and payments are never typed or made by the agent. Every action is recorded in the Log.</p>';
  }
  function logView() {
    var l = J(K.log, []), h = '<div class="row" style="margin-bottom:10px"><button class="bt s" data-a="cplog">Copy log</button><button class="bt s r" data-a="clrlog">Clear</button></div><div class="cd" style="padding:6px 14px">';
    if (!l.length) return h + '<p style="padding:14px 0;text-align:center">Nothing yet. Every step the agent takes will appear here.</p></div>';
    return h + l.slice(0, 80).map(function (e) { return '<div class="lg"><time>' + ti(e.t) + '</time><div class="grow"><div><span class="tg">' + esc(String(e.tool).toUpperCase()) + '</span>' + esc(e.title) + '</div><p style="margin:2px 0;color:' + (e.status === "failed" ? "#ff8f8f" : "#a9a58f") + '">' + esc(e.out || "") + '</p>' + (e.undo && !e.undone ? '<button class="bt s r" data-a="logundo" data-id="' + e.id + '">Undo</button>' : "") + '</div></div>' }).join("") + '</div>';
  }
  function render() {
    var el = D.getElementById("apx"); if (!el || !UI.open) return;
    var keep = {}; ["ap-goal", "ap-crew", "ap-skn", "ap-goalnew", "ap-tgt", "ap-tgc", "ap-ght", "ap-ghr", "ap-whu"].forEach(function (id) { var x = D.getElementById(id); if (x) keep[id] = x.value });
    if (keep["ap-goal"] != null) UI.draft = keep["ap-goal"]; if (keep["ap-crew"] != null) UI.draftCrew = keep["ap-crew"];
    var sc = el.querySelector(".bd"), st = sc ? sc.scrollTop : 0;
    var body = { plan: planView, crew: crewView, skills: skillsView, goals: goalsView, apps: appsView, trust: trustView, log: logView }[UI.tab]();
    el.innerHTML = '<div class="hd"><div><em>PHRAORTES</em><b>Agent Studio</b></div><button class="x" data-a="close" aria-label="Close">✕</button></div><div class="tb">' + TABS.map(function (t) { return '<button data-a="tab" data-v="' + t[0] + '" class="' + (UI.tab === t[0] ? "on" : "") + '">' + t[1] + '</button>' }).join("") + '</div><div class="bd">' + body + '</div>';
    for (var id in keep) { var x = D.getElementById(id); if (x && !x.value) x.value = keep[id] }
    var b = el.querySelector(".bd"); if (b) b.scrollTop = st;
  }
  function val(id) { var x = D.getElementById(id); return x ? x.value.trim() : "" }
  function setApp(k, o) { var a = apps(); a[k] = o; SV(K.apps, a) }

  async function onClick(e) {
    var b = e.target.closest("[data-a]"); if (!b) return; var a = b.dataset.a, p = curPlan(), i = +b.dataset.i;
    if (a === "sktime" || a === "tr" && false) return;
    switch (a) {
      case "close": UI.open = false; D.getElementById("apx").classList.remove("on"); return;
      case "tab": UI.tab = b.dataset.v; break;
      case "ex": UI.draft = b.dataset.v; break;
      case "lang": UI.lang = UI.lang === "fa-IR" ? "en-US" : "fa-IR"; break;
      case "mic": UI.draft = val("ap-goal"); mic(function (t) { UI.draft = (UI.draft ? UI.draft + " " : "") + t; render() }); return;
      case "mic2": UI.draftCrew = val("ap-crew"); mic(function (t) { UI.draftCrew = (UI.draftCrew ? UI.draftCrew + " " : "") + t; render() }); return;
      case "mkplan": { var g = val("ap-goal"); if (!g) { toast("Write a goal first"); return } UI.draft = g; UI.busy.mk = 1; render(); try { var np = await makePlan(g); UI.plans.unshift(np); UI.cur = np.id; UI.draft = ""; savePlans() } catch (er) { toast(short(er.message, 90)) } UI.busy.mk = 0; break }
      case "pick": UI.cur = b.dataset.id; break;
      case "delplan": UI.plans = UI.plans.filter(function (x) { return x.id !== UI.cur }); UI.cur = UI.plans[0] ? UI.plans[0].id : null; savePlans(); break;
      case "runall": if (p) { runAll(p); return } break;
      case "one": if (p) { UI.busy[p.id] = 1; await runStep(p, p.steps[i]); UI.busy[p.id] = 0; savePlans() } break;
      case "ok": if (p) { p.steps[i].ok = true; savePlans(); runAll(p); return } break;
      case "skip": if (p) { p.steps[i].status = "skipped"; savePlans() } break;
      case "edit": if (p) { var s = p.steps[i], key = Object.keys(s.args)[0] || "task", cur = typeof s.args[key] === "string" ? s.args[key] : JSON.stringify(s.args[key]); var nv = W.prompt("Edit “" + key + "” for this step:", cur); if (nv != null) { s.args[key] = nv; s.status = "pending"; s.ok = false; savePlans() } } break;
      case "undo": if (p) { var st = p.steps[i]; try { var m = await TOOLS[st.tool].undo(st.undo); st.undo = null; st.out = (st.out || "") + " → " + m; log({ tool: st.tool, title: "Undo: " + st.title, status: "done", out: m }) } catch (er) { st.err = short(er.message, 100) } savePlans() } break;
      case "saveskill": if (p) { var nm = W.prompt("Name this skill:", p.title); if (nm) { saveSkill(nm, p); toast("Skill saved"); UI.tab = "skills" } } break;
      case "crew": { var cg = val("ap-crew"); if (!cg) { toast("Write a goal first"); return } UI.draftCrew = cg; runCrew(cg); return }
      case "cpfinal": try { await navigator.clipboard.writeText(UI.crew.final); toast("Copied") } catch (er) { } return;
      case "crewplan": UI.draft = UI.crew.goal + "\n\nContext:\n" + short(UI.crew.final, 1500); UI.tab = "plan"; break;
      case "mkskill": { var sn = val("ap-skn"); if (!sn) { toast("Describe the skill first"); return } UI.busy.sk = 1; render(); try { var sp = await makePlan(sn, "Use {{input}} in args where the user will provide a changing value each run."); saveSkill(sn, sp); toast("Skill created") } catch (er) { toast(short(er.message, 90)) } UI.busy.sk = 0; break }
      case "runskill": { var inp = ""; var sk = skills().filter(function (x) { return x.id === b.dataset.id })[0]; if (sk && JSON.stringify(sk.steps).indexOf("{{input}}") > -1) { inp = W.prompt("Input for this run:", "") || "" } runSkill(b.dataset.id, inp); return }
      case "delskill": SV(K.skills, skills().filter(function (x) { return x.id !== b.dataset.id })); break;
      case "skon": { var all = skills(); all.forEach(function (x) { if (x.id === b.dataset.id) { x.sched = x.sched || { time: "08:00" }; x.sched.on = !x.sched.on; if (x.sched.on) { var inp2 = D.querySelector('[data-a="sktime"][data-id="' + x.id + '"]'); if (inp2 && inp2.value) x.sched.time = inp2.value; x.sched.day = null } } }); SV(K.skills, all); break }
      case "addgoal": { var gt = val("ap-goalnew"); if (!gt) { toast("Write a goal first"); return } var ga = goals(), ng = { id: uid(), text: gt.slice(0, 300), status: "new", auto: true, every: +val("ap-every") || 24, hist: [], last: 0 }; ga.unshift(ng); SV(K.goals, ga.slice(0, 30)); goalTick(ng.id); break }
      case "gtick": goalTick(b.dataset.id); return;
      case "gdone": { var gd = goals(); gd.forEach(function (x) { if (x.id === b.dataset.id) x.status = "done" }); SV(K.goals, gd); break }
      case "gdel": SV(K.goals, goals().filter(function (x) { return x.id !== b.dataset.id })); break;
      case "gplan": { var gg = goals().filter(function (x) { return x.id === b.dataset.id })[0]; if (gg) { UI.draft = gg.text + ((gg.hist || [])[0] ? "\n\nLatest note: " + gg.hist[0].note : ""); UI.tab = "plan" } break }
      case "svtg": { var tk = val("ap-tgt"), tc = val("ap-tgc"); setApp("telegram", { token: tk, chat: tc }); if (tk && tc) { try { await TOOLS.telegram.run({ text: "✅ Phraortes is connected." }, { ctx: function () { return "" } }); toast("Telegram works — check your chat") } catch (er) { toast("Telegram: " + short(er.message, 70)) } } break }
      case "svgh": { var gt2 = val("ap-ght"), gr = val("ap-ghr"); setApp("github", { token: gt2, repo: gr }); if (gt2 && gr) { try { var rr = await fetch("https://api.github.com/repos/" + gr, { headers: { Authorization: "Bearer " + gt2 } }); toast(rr.ok ? "GitHub connected" : "GitHub: token or repo is wrong (" + rr.status + ")") } catch (er) { toast("GitHub unreachable") } } break }
      case "svwh": { var wu = val("ap-whu"); setApp("webhook", { url: wu }); if (/^https:\/\//.test(wu)) { try { await TOOLS.webhook.run({ payload: { hello: "from Phraortes" } }); toast("Webhook sent") } catch (er) { toast("Webhook: " + short(er.message, 70)) } } break }
      case "pause": { var t0 = trust(); t0.paused = !t0.paused; SV(K.trust, t0); break }
      case "tr": { var t1 = trust(); t1[b.dataset.k] = b.dataset.v; SV(K.trust, t1); break }
      case "cplog": try { await navigator.clipboard.writeText(JSON.stringify(J(K.log, []), null, 1)); toast("Log copied") } catch (er) { } return;
      case "clrlog": SV(K.log, []); break;
      case "logundo": { var lg = J(K.log, []), en = lg.filter(function (x) { return x.id === b.dataset.id })[0]; if (en && en.undo) { var tn = en.undo.kind === "telegram" ? "telegram" : "github_issue"; try { var mm = await TOOLS[tn].undo(en.undo); en.undone = true; toast(mm) } catch (er) { toast(short(er.message, 80)) } SV(K.log, lg) } break }
    }
    render();
  }
  function onChange(e) { var t = e.target; if (t && t.dataset && t.dataset.a === "sktime") { var all = skills(); all.forEach(function (x) { if (x.id === t.dataset.id) { x.sched = x.sched || { on: false }; x.sched.time = t.value; x.sched.day = null } }); SV(K.skills, all) } }

  function open(tab) { ensure(); UI.open = true; if (tab) UI.tab = tab; D.getElementById("apx").classList.add("on"); try { var tm = D.getElementById("tools-menu"); if (tm && W.closeToolsMenu) W.closeToolsMenu() } catch (e) { } render() }
  W.PHR_AP = { open: open, plan: makePlan, runSkill: runSkill, tools: TOOLS, _ui: UI, _trust: trust };
  setInterval(dueTick, 30000); setTimeout(function () { dueTick(); autoGoals() }, 6000);
})();
