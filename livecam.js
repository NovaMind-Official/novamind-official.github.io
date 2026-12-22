/* Phraortes · Live camera — keep the camera open, talk or type, get a spoken answer about what it sees.
   Each question sends the sharpest of a few frames through the normal chat pipeline. */
(function () {
"use strict";
if (window.PHR_LIVECAM) return;
const CSS = `
#phr-live{position:fixed;inset:0;z-index:99990;background:#04060c;color:#fff;display:flex;flex-direction:column;font-family:'Inter Tight','Vazirmatn',system-ui,sans-serif}
#phr-live video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
#phr-live .lc-top{position:relative;display:flex;align-items:center;gap:8px;padding:max(14px,env(safe-area-inset-top)) 14px 26px;background:linear-gradient(#000b,transparent)}
#phr-live .lc-st{flex:1;display:flex;align-items:center;gap:9px;font:600 14px 'Inter Tight','Vazirmatn',system-ui,sans-serif}
#phr-live .lc-dot{width:9px;height:9px;border-radius:50%;background:#8a93a8;flex:none}
#phr-live[data-s=listening] .lc-dot{background:#3ddc97;animation:lcp 1.4s infinite}
#phr-live[data-s=thinking] .lc-dot{background:#ffc857;animation:lcp .7s infinite}
#phr-live[data-s=speaking] .lc-dot{background:#6eaaff;animation:lcp 1s infinite}
@keyframes lcp{50%{opacity:.35;transform:scale(1.5)}}
#phr-live button{font-family:inherit;cursor:pointer;color:#fff;border:1px solid #ffffff2e;background:#0009;backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px)}
#phr-live .lc-ib{min-width:40px;height:40px;border-radius:99px;display:grid;place-items:center;padding:0 10px;font-size:12px;font-weight:700}
#phr-live .lc-ib.on{background:#fff;color:#000}
#phr-live .lc-mid{flex:1;position:relative;pointer-events:none}
#phr-live .lc-bot{position:relative;padding:40px 14px max(16px,env(safe-area-inset-bottom));background:linear-gradient(transparent,#000d 35%);display:flex;flex-direction:column;gap:10px}
#phr-live .lc-q{align-self:flex-end;max-width:88%;padding:8px 13px;border-radius:16px;background:#ffffff22;font-size:13.5px;line-height:1.5;unicode-bidi:plaintext}
#phr-live .lc-a{max-height:30vh;overflow:auto;padding:12px 14px;border-radius:18px;background:#070b16d9;border:1px solid #ffffff22;font-size:14.5px;line-height:1.65;unicode-bidi:plaintext;white-space:pre-wrap}
#phr-live .lc-q:empty,#phr-live .lc-a:empty{display:none}
#phr-live .lc-chips{display:flex;gap:7px;overflow-x:auto;scrollbar-width:none}
#phr-live .lc-c{flex:none;padding:9px 14px;border-radius:99px;font-size:12.5px;font-weight:600}
#phr-live .lc-ctl{display:flex;gap:8px;align-items:center}
#phr-live input{flex:1;min-width:0;height:48px;border-radius:99px;border:1px solid #ffffff30;background:#000a;color:#fff;padding:0 18px;font:500 16px 'Inter Tight','Vazirmatn',system-ui,sans-serif;outline:0}
#phr-live .lc-mic,#phr-live .lc-send{width:48px;height:48px;border-radius:50%;flex:none;display:grid;place-items:center;padding:0}
#phr-live .lc-mic.on{background:#3ddc97;border-color:transparent;color:#04130c}
#phr-live .lc-send{background:linear-gradient(135deg,#8f86ff,#38e1ff);border:0;color:#06081a}
#phr-live .lc-mark{position:absolute;inset:0;width:100%;height:100%;display:none;pointer-events:auto}
#phr-live.marked video{filter:blur(18px) brightness(.35)}
#phr-live.marked .lc-chips{display:none}
#phr-live.marked [data-live]{display:block!important;align-self:center}
#phr-live.marked .lc-a{max-height:17vh}
#phr-live.marked .lc-bot{padding-top:8px}
#phr-live .lc-nav{display:none;gap:8px;align-items:center}
#phr-live.marked .lc-nav{display:flex}
#phr-live .lc-nav span{flex:1;text-align:center;font-size:13px;font-weight:700;unicode-bidi:plaintext}
#phr-live .lc-msg{position:absolute;left:24px;right:24px;top:20%;text-align:center;line-height:1.7;color:#fffc}
`;
const I = d => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const T = {
  en: { ready: "Ask me anything about what you see", live: "Back to live", listen: "Listening…", think: "Looking…", speak: "Speaking · tap to stop", type: "Or type here", mic: "Microphone", nocam: "Camera unavailable. Allow camera access in your browser settings.", nomic: "Voice isn't available here. Type your question.", fail: "I couldn't get an answer. Try again.", chat: "Open in chat ↗", chips: [["Show me how", "Point to what I need on this thing and show me how to use it, step by step."], ["What is this?", "What is this? Name it and say how confident you are."], ["How do I fix it?", "What looks wrong here and how do I fix it, step by step? Safety first."], ["Read & translate", "Read all the text you can see and translate it for me."], ["Solve it", "Solve the problem shown here step by step."], ["Count", "Count the items or the dots you can see, and say what is unclear."]] },
  fa: { ready: "هر چی می‌بینی، بپرس", live: "برگشت به دوربین", listen: "گوش می‌دم…", think: "دارم نگاه می‌کنم…", speak: "در حال جواب · برای قطع لمس کن", type: "یا اینجا بنویس", mic: "میکروفون", nocam: "دوربین در دسترس نیست. دسترسی دوربین را در تنظیمات مرورگر روشن کن.", nomic: "تشخیص صدا اینجا در دسترس نیست. سؤالت را بنویس.", fail: "جوابی نگرفتم. دوباره امتحان کن.", chat: "دیدن در چت ↗", chips: [["نشونم بده چطور", "روی همین وسیله جای لازم را نشان بده و قدم‌به‌قدم بگو چطور استفاده‌اش کنم."], ["این چیه؟", "این چیه؟ اسمش را بگو و بگو چقدر مطمئنی."], ["چطور درستش کنم؟", "چه چیزی اینجا ایراد دارد و قدم‌به‌قدم چطور درستش کنم؟ اول ایمنی."], ["بخوان و ترجمه کن", "تمام متنی را که می‌بینی بخوان و به فارسی ترجمه کن."], ["حلش کن", "مسئله‌ای که می‌بینی را قدم‌به‌قدم حل کن."], ["بشمار", "تعداد چیزها یا خال‌هایی که می‌بینی را بشمار و بگو کجا نامشخص است."]] }
};
const HINT = "\n\nLIVE CAMERA MODE: the user is talking to you with the camera open and your answer is read aloud. The attached image is the current frame. Answer in the user's spoken language in 1-3 short natural sentences, no headings or lists, unless they ask for steps or detail. If the frame is blurry or the thing is hidden, say so, give your best guess and how sure you are, and ask them to move closer or hold still. Never invent what you cannot see."
  + "\n\nPOINTING: whenever the question is about where something is, which part, button, port or tool to use, or how to use, assemble, cook, clean or fix what is in the frame, END your answer with one fenced block that marks it on the image:\n```mark\n{\"marks\":[{\"box\":[left,top,right,bottom],\"label\":\"2-4 words\",\"how\":\"one short instruction\"}]}\n```\nbox = integers 0-1000 relative to the attached image (x from the left edge, y from the top edge), drawn tightly around the thing. List marks in the order the user should act, at most 6. label and how are in the user's language. Mark only things really visible; if it is not visible, omit the block and tell them what to show you.";
let shot = null, marks = [], step = 0, anim = 0, speakStep = false, ov = null, stream = null, rec = null, facing = "environment", micOn = true, lang = "en", state = "idle", waiting = false, tok = 0, spokenTo = 0, raw = "", queue = 0, final = false, timer = 0, torch = false, silT = 0, fails = 0;
const L = () => T[lang];
const $ = s => ov && ov.querySelector(s);
function setState(s) { if (!ov) return; state = s; ov.dataset.s = s; $("[data-st]").textContent = s === "listening" ? L().listen : s === "thinking" ? L().think : s === "speaking" ? L().speak : L().ready }
const clean = t => String(t || "").replace(/```[\s\S]*?(```|$)/g, " ").replace(/!\[[^\]]*\]\([^)]*\)/g, " ").replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/https?:\/\/\S+/g, " ").replace(/[*_#`>|]/g, "").replace(/[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/gu, "").replace(/[ \t]+/g, " ").trim();

/* ── voice out: speak sentence by sentence while the answer streams ── */
function hush() { queue = 0; try { speechSynthesis.cancel() } catch (e) { } }
function say(text) {
  if (!text.trim() || !window.speechSynthesis) return finishCheck();
  const u = new SpeechSynthesisUtterance(text), t = tok; u.lang = /[\u0600-\u06ff]/.test(text) ? "fa-IR" : "en-US"; u.rate = 1.03;
  const v = speechSynthesis.getVoices().filter(x => x.lang && x.lang.slice(0, 2) === u.lang.slice(0, 2)); if (v.length) u.voice = v.find(x => /premium|enhanced|natural|siri|samantha/i.test(x.name)) || v[0];
  queue++; let done = false; const end = () => { if (done || t !== tok) return; done = true; queue = Math.max(0, queue - 1); finishCheck() };
  u.onend = u.onerror = end; setState("speaking"); speechSynthesis.speak(u); setTimeout(end, 4000 + text.length * 110);
}
function feed(all, last) {
  let rest = all.slice(spokenTo), m;
  while ((m = /^([\s\S]{12,}?[.!?؟۔…\n])(?=\s)/.exec(rest))) { say(m[1]); spokenTo += m[1].length; rest = all.slice(spokenTo) }
  if (last && rest.trim()) { spokenTo = all.length; say(rest) }
}
function finishCheck() { if (ov && final && !queue && !waiting) { setState("idle"); listen() } }
/* ── pointing: circle the things on the frame that was sent ── */
function parseMarks(t) {
  const m = /```(?:mark|json)\s*([\s\S]*?)```/i.exec(t || ""); if (!m) return [];
  let j; try { j = JSON.parse(m[1].trim().replace(/,\s*([}\]])/g, "$1")) } catch (e) { return [] }
  const list = Array.isArray(j) ? j : j && j.marks; if (!Array.isArray(list)) return [];
  const all = list.flatMap(o => (o && o.box) || []).map(Number), k = all.length && Math.max(...all) <= 1 ? 1 : 1000, c = v => Math.max(0, Math.min(1, v / k));
  return list.slice(0, 6).map(o => {
    const b = o && Array.isArray(o.box) ? o.box.map(Number) : null; if (!b || b.length !== 4 || b.some(v => !isFinite(v))) return null;
    const x1 = c(Math.min(b[0], b[2])), x2 = c(Math.max(b[0], b[2])), y1 = c(Math.min(b[1], b[3])), y2 = c(Math.max(b[1], b[3]));
    return { x: (x1 + x2) / 2, y: (y1 + y2) / 2, w: x2 - x1, h: y2 - y1, label: String(o.label || "").slice(0, 40), how: String(o.how || "").slice(0, 220) }
  }).filter(Boolean)
}
function drawMarks(p) {
  const cv = $(".lc-mark"); if (!cv || !shot || !marks.length) return;
  const d = Math.min(2, window.devicePixelRatio || 1), W = cv.clientWidth, H = cv.clientHeight; if (cv.width !== Math.round(W * d) || cv.height !== Math.round(H * d)) { cv.width = Math.round(W * d); cv.height = Math.round(H * d) }
  const x = cv.getContext("2d"); x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, W, H);
  const k = Math.min(W / shot.width, H / shot.height), iw = shot.width * k, ih = shot.height * k, ox = (W - iw) / 2, oy = (H - ih) / 2;
  x.drawImage(shot, ox, oy, iw, ih);
  const ring = (m, on) => {
    const cx = ox + m.x * iw, cy = oy + m.y * ih, rx = Math.max(20, m.w * iw / 2 * 1.18), ry = Math.max(20, m.h * ih / 2 * 1.18), e = on ? p : 1;
    x.lineCap = "round"; x.strokeStyle = on ? "#3ddc97" : "rgba(255,255,255,.55)"; x.lineWidth = on ? 4 : 2; x.shadowColor = "rgba(0,0,0,.7)"; x.shadowBlur = 8;
    x.beginPath(); x.ellipse(cx, cy, rx, ry, -.06, -1.9, -1.9 + e * Math.PI * 2.12); x.stroke(); x.shadowBlur = 0;
    return { cx, cy, rx, ry }
  };
  marks.forEach((m, i) => { if (i !== step) { const g = ring(m, false); badge(x, g.cx - g.rx * .7, g.cy - g.ry * .7, i + 1, "#fff") } });
  const m = marks[step], g = ring(m, true);
  /* arrow + label, placed on the side with more room */
  const up = g.cy - g.ry > 80, ly = up ? g.cy - g.ry - 52 : Math.min(H - 20, g.cy + g.ry + 52);
  x.font = "700 15px system-ui,'Vazirmatn',sans-serif"; const text = (marks.length > 1 ? (step + 1) + ". " : "") + m.label, tw = Math.min(W - 16, x.measureText(text).width + 24), lx = Math.max(8 + tw / 2, Math.min(W - 8 - tw / 2, g.cx + (g.cx < W / 2 ? 46 : -46)));
  const ay = up ? ly + 17 : ly - 17, ex = g.cx, ey = up ? g.cy - g.ry - 4 : g.cy + g.ry + 4, tx = lx + (ex - lx) * p, ty = ay + (ey - ay) * p, an = Math.atan2(ey - ay, ex - lx);
  x.strokeStyle = x.fillStyle = "#3ddc97"; x.lineWidth = 3; x.beginPath(); x.moveTo(lx, ay); x.lineTo(tx, ty); x.stroke();
  x.beginPath(); x.moveTo(tx, ty); x.lineTo(tx - 11 * Math.cos(an - .45), ty - 11 * Math.sin(an - .45)); x.lineTo(tx - 11 * Math.cos(an + .45), ty - 11 * Math.sin(an + .45)); x.closePath(); x.fill();
  x.beginPath(); x.roundRect ? x.roundRect(lx - tw / 2, ly - 17, tw, 34, 17) : x.rect(lx - tw / 2, ly - 17, tw, 34); x.fill();
  x.fillStyle = "#04130c"; x.textAlign = "center"; x.textBaseline = "middle"; x.direction = /[\u0600-\u06ff]/.test(m.label) ? "rtl" : "ltr"; x.fillText(text, lx, ly + 1, tw - 16)
}
function badge(x, cx, cy, n, col) { x.fillStyle = col; x.beginPath(); x.arc(cx, cy, 10, 0, 7); x.fill(); x.fillStyle = "#04060c"; x.font = "700 11px system-ui"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(n, cx, cy + .5) }
function showStep(i) {
  if (!ov || !marks.length) return; step = (i + marks.length) % marks.length; cancelAnimationFrame(anim);
  const m = marks[step]; $("[data-how]").textContent = (marks.length > 1 ? (step + 1) + " / " + marks.length + " · " : "") + (m.how || m.label);
  const t0 = performance.now(), run = now => { if (!ov || !marks.length) return; const p = Math.min(1, (now - t0) / 650); drawMarks(1 - Math.pow(1 - p, 3)); if (p < 1) anim = requestAnimationFrame(run) }; anim = requestAnimationFrame(run)
}
function setMarks(list) {
  if (!ov) return; marks = list; cancelAnimationFrame(anim); const on = !!(marks.length && shot);
  ov.classList.toggle("marked", on); $(".lc-mark").style.display = on ? "block" : "none"; if (on) showStep(0)
}
function answer(text, isFinal) {
  if (!ov) return; const c = clean(text); $("[data-a]").textContent = c; $("[data-a]").scrollTop = 1e6;
  if (isFinal) { waiting = false; final = true; clearTimeout(timer) }
  feed(c, isFinal); if (isFinal) finishCheck();
}

/* ── voice in ── */
function stopRec() { clearTimeout(silT); if (rec) { const r = rec; rec = null; r.onend = r.onresult = r.onerror = null; try { r.abort() } catch (e) { } } }
function listen() {
  if (!ov || !micOn || waiting || queue || rec || document.hidden) return;
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return micOff(L().nomic);
  let r; try { r = new SR() } catch (e) { return micOff(L().nomic) }
  rec = r; r.lang = lang === "fa" ? "fa-IR" : "en-US"; r.continuous = false; r.interimResults = true;
  let said = "", err = "";
  r.onresult = e => { said = ""; for (let i = 0; i < e.results.length; i++) said += e.results[i][0].transcript; if (!ov) return; $("[data-q]").textContent = said; clearTimeout(silT); silT = setTimeout(() => { try { r.stop() } catch (x) { } }, e.results[e.results.length - 1].isFinal ? 700 : 1300) };
  r.onerror = e => { err = (e && e.error) || "error" };
  r.onend = () => {
    clearTimeout(silT); if (rec !== r) return; rec = null; if (!ov) return;
    if (said.trim().length > 1) { fails = 0; return ask(said.trim()) }
    if (/not-allowed|service|language|audio-capture/.test(err)) return micOff(L().nomic);
    if (++fails > 6) return micOff(L().ready);
    setTimeout(listen, 350);
  };
  try { r.start(); setState("listening") } catch (e) { rec = null; micOff(L().nomic) }
}
function micOff(msg) { micOn = false; stopRec(); if (!ov) return; $("[data-mic]").classList.remove("on"); setState("idle"); if (msg) $("[data-st]").textContent = msg }

/* ── frames: take a few and keep the sharpest ── */
function sharpness(c) {
  const s = document.createElement("canvas"); s.width = 160; s.height = Math.max(1, Math.round(160 * c.height / c.width)); const x = s.getContext("2d", { willReadFrequently: true }); x.drawImage(c, 0, 0, s.width, s.height);
  const d = x.getImageData(0, 0, s.width, s.height).data, w = s.width; let sum = 0;
  for (let y = 1; y < s.height - 1; y++) for (let i = 1; i < w - 1; i++) { const p = (y * w + i) * 4, g = q => d[q + 1]; const l = 4 * g(p) - g(p - 4) - g(p + 4) - g(p - w * 4) - g(p + w * 4); sum += l * l }
  return sum
}
async function frame() {
  const v = $("video"); if (!v || !v.videoWidth) return null; let best = null, bs = -1;
  for (let i = 0; i < 4; i++) {
    const k = Math.min(1, 1280 / Math.max(v.videoWidth, v.videoHeight)), c = document.createElement("canvas"); c.width = Math.round(v.videoWidth * k); c.height = Math.round(v.videoHeight * k); c.getContext("2d").drawImage(v, 0, 0, c.width, c.height);
    const s = sharpness(c); if (s > bs) { bs = s; best = c } await new Promise(r => setTimeout(r, 110)); if (!ov) return null
  }
  shot = best;
  return new Promise(r => best.toBlob(r, "image/jpeg", .88))
}

async function ask(q) {
  if (!ov || waiting || !q) return;
  stopRec(); hush(); setMarks([]); shot = null; const t = ++tok; waiting = true; final = false; spokenTo = 0; raw = "";
  $("[data-q]").textContent = q; $("[data-a]").textContent = ""; $("[data-open]").style.display = "none"; setState("thinking");
  /* real actions (timers, alarms, opening tools…) go to the agent first */
  try { if (window.PHR_AGENT && PHR_AGENT.typed) { const done = PHR_AGENT.typed(q); if (done) return answer(typeof done === "string" ? done : "Done.", true) } } catch (e) { }
  const blob = await frame(); if (!ov || t !== tok) return;
  clearTimeout(timer); timer = setTimeout(() => { if (t === tok && waiting) fail() }, 90000);
  try {
    const before = attachedFiles.length;
    if (blob) handleFiles({ target: { files: [new File([blob], "live_" + Date.now() + ".jpg", { type: "image/jpeg" })], value: "" } });
    let n = 0; while (blob && attachedFiles.length <= before && ++n < 60) await new Promise(r => setTimeout(r, 100));
    if (!ov || t !== tok) return;
    uiInput.value = q; await window.send();
    /* send() returned without producing a turn (daily limit, offline…) */
    setTimeout(() => { if (t === tok && waiting && !raw && !uiInput.disabled) fail() }, 1500);
  } catch (e) { console.warn("[live]", e); fail() }
}
function fail() { if (!ov || !waiting) return; clearTimeout(timer); answer(L().fail, true) }

/* ── camera + UI ── */
function stopCam() { try { stream && stream.getTracks().forEach(t => t.stop()) } catch (e) { } stream = null }
async function startCam() {
  stopCam(); const msg = $(".lc-msg");
  try {
    const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: facing }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false });
    if (!ov) { s.getTracks().forEach(t => t.stop()); return } stream = s; const v = $("video"); v.srcObject = s; await v.play().catch(() => { }); msg.textContent = ""
  } catch (e) { if (ov) msg.textContent = L().nocam }
}
function paint() {
  $("input").placeholder = L().type; $("[data-lang]").textContent = lang.toUpperCase(); $("[data-open]").textContent = L().chat; $("[data-live]").textContent = L().live; $("[data-mic]").classList.toggle("on", micOn);
  $(".lc-chips").innerHTML = L().chips.map((c, i) => `<button type="button" class="lc-c" data-c="${i}">${c[0]}</button>`).join(""); setState(state)
}
function close() { marks = []; shot = null; cancelAnimationFrame(anim); tok++; waiting = false; clearTimeout(timer); stopRec(); hush(); stopCam(); if (ov) { ov.remove(); ov = null } document.documentElement.style.overflow = "" }
function open() {
  if (ov) close();
  if (!document.getElementById("phr-live-css")) { const s = document.createElement("style"); s.id = "phr-live-css"; s.textContent = CSS; document.head.appendChild(s) }
  try { closeAllDropMenus() } catch (e) { }
  try { lang = localStorage.getItem("phr_live_lang") || (/^fa/i.test(navigator.language || "") ? "fa" : "en") } catch (e) { }
  micOn = true; state = "idle"; waiting = false; final = false; fails = 0; torch = false; marks = []; shot = null;
  ov = document.createElement("div"); ov.id = "phr-live";
  ov.innerHTML = `<video playsinline muted autoplay></video>
  <div class="lc-top"><div class="lc-st"><i class="lc-dot"></i><span data-st></span></div><button type="button" class="lc-ib" data-lang></button><button type="button" class="lc-ib" data-torch aria-label="Light">${I('<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>')}</button><button type="button" class="lc-ib" data-flip aria-label="Flip">${I('<path d="M4 8h13l-3-3M20 16H7l3 3"/>')}</button><button type="button" class="lc-ib" data-x aria-label="Close">${I('<path d="M6 6l12 12M18 6L6 18"/>')}</button></div>
  <div class="lc-mid"><canvas class="lc-mark"></canvas><div class="lc-msg"></div></div>
  <div class="lc-bot"><div class="lc-q" data-q></div><div class="lc-a" data-a></div><button type="button" class="lc-c" data-open style="display:none;align-self:flex-start"></button><div class="lc-nav"><button type="button" class="lc-ib" data-prev aria-label="Previous">‹</button><span data-how></span><button type="button" class="lc-ib" data-next aria-label="Next">›</button></div><button type="button" class="lc-c" data-live style="display:none"></button><div class="lc-chips"></div>
  <form class="lc-ctl"><button type="button" class="lc-mic" data-mic aria-label="Microphone">${I('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M6 11a6 6 0 0012 0M12 17v4"/>')}</button><input enterkeyhint="send" maxlength="500"><button type="submit" class="lc-send" aria-label="Send">${I('<path d="M5 12h14M13 6l6 6-6 6"/>')}</button></form></div>`;
  document.body.appendChild(ov); document.documentElement.style.overflow = "hidden";
  ov.querySelector("form").addEventListener("submit", e => { e.preventDefault(); const i = $("input"), q = i.value.trim(); if (q && !waiting) { i.value = ""; i.blur(); ask(q) } });
  $("input").addEventListener("focus", () => { stopRec(); if (state === "listening") setState("idle") });
  $(".lc-mark").addEventListener("click", () => { if (state !== "speaking") showStep(step + 1) });
  ov.addEventListener("click", e => {
    const b = e.target.closest("button");
    if (state === "speaking" && (!b || b.dataset.mic !== undefined)) { tok++; hush(); if (!waiting) { setState("idle"); listen() } return }
    if (!b) return; const d = b.dataset;
    if (d.x !== undefined) return close();
    if (d.live !== undefined) return setMarks([]);
    if (d.next !== undefined || d.prev !== undefined) { showStep(step + (d.next !== undefined ? 1 : -1)); tok++; hush(); stopRec(); waiting = false; final = true; say(marks[step].how || marks[step].label); return }
    if (d.open !== undefined) return close();
    if (d.flip !== undefined) { facing = facing === "environment" ? "user" : "environment"; return startCam() }
    if (d.torch !== undefined) { try { torch = !torch; stream.getVideoTracks()[0].applyConstraints({ advanced: [{ torch }] }).then(() => b.classList.toggle("on", torch)).catch(() => { torch = false }) } catch (x) { } return }
    if (d.lang !== undefined) { lang = lang === "fa" ? "en" : "fa"; try { localStorage.setItem("phr_live_lang", lang) } catch (x) { } stopRec(); paint(); return void listen() }
    if (d.mic !== undefined) { if (micOn) return micOff(); micOn = true; fails = 0; b.classList.add("on"); return void listen() }
    if (d.c !== undefined) return void ask(L().chips[+d.c][1]);
  });
  /* unlock speech output while we still have the tap */
  try { const u = new SpeechSynthesisUtterance(" "); u.volume = 0; speechSynthesis.speak(u) } catch (e) { }
  paint(); startCam().then(listen);
}
document.addEventListener("visibilitychange", () => { if (!ov) return; if (document.hidden) { stopRec(); hush(); stopCam() } else startCam().then(listen) });
window.PHR_LIVECAM = {
  open, close,
  get active() { return !!ov && waiting },
  hint: () => (ov && waiting ? HINT : ""),
  delta(t) { if (ov && waiting) { raw = t; answer(t, false) } },
  done(t) { if (ov && waiting) { raw = t || raw; const box = $("[data-open]"); box.style.display = /```(?!mark)\w/.test(raw) ? "block" : "none"; answer(raw, true); setMarks(parseMarks(raw)) } },
  fail
};
window.openLiveCam = open;
})();
