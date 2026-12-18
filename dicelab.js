/* Phraortes · Dice & Object Lab — ```dicelab   Upload a video/photos of a rolling die (or any object), the card extracts key frames, measures motion + impact sounds on-device, then hands frames + measurements to Phraortes for a confidence-rated verdict. */
(function () {
"use strict";
if (!window.PHX) return;
const U = PHX.u, esc = U.esc, clamp = U.clamp;
const L = {
  en: { badge: "Dice lab", title: "Roll analysis", pick: "Choose video or photos", sub: "Video of the roll works best — keep the die visible before the cup lands, and keep the sound on.", busy: "Analysing…", frames: "Key frames", motion: "Motion", sound: "Impact sounds", hits: "impacts", settle: "settles at", s: "s", none: "no clear sound", send: "Analyse with Phraortes", pickF: "Tap frames to include / exclude (max 6)", note: "Everything is measured on your device first. The verdict comes with a confidence level — if the die is hidden the whole time, the honest answer is “can't tell”.", dur: "Length", noVid: "This file can't be read as video here.", sent: "Frames attached — press send in the chat.", ask: "Analyse this dice / object roll. I attached key frames from my video (in time order). Measurements taken on my device: ", rules: "Rules: (1) say what die/object you see and which faces are visible in each frame; (2) track which faces were seen during the roll; (3) use visible faces, edges, shadows/reflections through the cup, and the impact-sound timeline; (4) give the most likely final value with a confidence % and the runner-up; (5) if the die is never visible and the cup is opaque, say clearly that the result cannot be determined and only give the odds — never invent certainty." },
  fa: { badge: "آزمایشگاه تاس", title: "تحلیل پرتاب", pick: "انتخاب ویدیو یا عکس", sub: "ویدیوی پرتاب بهترین نتیجه را می‌دهد؛ تاس قبل از افتادن لیوان دیده شود و صدا روشن باشد.", busy: "در حال تحلیل…", frames: "فریم‌های کلیدی", motion: "حرکت", sound: "صدای برخورد", hits: "برخورد", settle: "ثابت شدن در", s: "ثانیه", none: "صدای واضحی نیست", send: "تحلیل با Phraortes", pickF: "برای انتخاب یا حذف فریم لمس کن (حداکثر ۶)", note: "همه‌چیز اول روی دستگاه خودت اندازه‌گیری می‌شود. نتیجه با درصد اطمینان می‌آید؛ اگر تاس تمام مدت پنهان باشد، پاسخ صادقانه «قابل تشخیص نیست» است.", dur: "مدت", noVid: "این فایل به‌عنوان ویدیو خوانده نمی‌شود.", sent: "فریم‌ها پیوست شد؛ در چت ارسال را بزن.", ask: "این پرتاب تاس / شیء را تحلیل کن. فریم‌های کلیدی ویدیو را به ترتیب زمان پیوست کردم. اندازه‌گیری‌های دستگاه من: ", rules: "قواعد: (۱) بگو چه تاس/شیئی می‌بینی و در هر فریم کدام وجه‌ها دیده می‌شوند؛ (۲) وجه‌هایی را که حین چرخش دیده شده ثبت کن؛ (۳) از وجه‌های دیده‌شده، لبه‌ها، سایه و انعکاس از دیوارهٔ لیوان و خط زمانی صدای برخورد استفاده کن؛ (۴) محتمل‌ترین عدد نهایی را با درصد اطمینان و گزینهٔ دوم بگو؛ (۵) اگر تاس هرگز دیده نمی‌شود و لیوان مات است، صریح بگو نتیجه قابل تشخیص نیست و فقط احتمال‌ها را بده؛ هرگز اطمینان ساختگی نده." }
};
const sleep = ms => new Promise(r => setTimeout(r, ms));
function seek(v, t) { return new Promise(res => { let d = false; const f = () => { if (d) return; d = true; v.removeEventListener("seeked", f); res() }; v.addEventListener("seeked", f); v.currentTime = Math.min(t, Math.max(0, v.duration - .02)); setTimeout(f, 1500) }).then(() => new Promise(r => { let d = false; const k = () => { if (!d) { d = true; r() } }; try { v.requestVideoFrameCallback ? v.requestVideoFrameCallback(k) : 0 } catch (e) { } setTimeout(k, 90) })) }
async function audioHits(file) {
  try {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; const ac = new AC(), buf = await ac.decodeAudioData(await file.arrayBuffer()); const d = buf.getChannelData(0), sr = buf.sampleRate, win = Math.round(sr * .01), env = [];
    for (let i = 0; i + win < d.length; i += win) { let s = 0; for (let j = 0; j < win; j++) s += d[i + j] * d[i + j]; env.push(Math.sqrt(s / win)) }
    const sm = env.map((_, i) => { let s = 0, n = 0; for (let k = -8; k <= 8; k++) { if (env[i + k] != null) { s += env[i + k]; n++ } } return s / n });
    const mx = Math.max(...env) || 1, hits = []; for (let i = 2; i < env.length - 2; i++) { if (env[i] > mx * .22 && env[i] > sm[i] * 1.9 && env[i] >= env[i - 1] && env[i] >= env[i + 1] && (!hits.length || i - hits[hits.length - 1].i > 6)) hits.push({ i, t: i * .01, a: env[i] / mx }) }
    try { ac.close() } catch (e) { } return { hits, env: env.filter((_, i) => i % 5 === 0).map(x => x / mx), dur: buf.duration }
  } catch (e) { return null }
}
async function analyseVideo(file, T, prog) {
  const url = URL.createObjectURL(file), v = document.createElement("video"); v.muted = true; v.playsInline = true; v.preload = "auto"; v.src = url;
  await new Promise((res, rej) => { v.onloadeddata = res; v.onerror = () => rej(new Error("video")); setTimeout(() => rej(new Error("video")), 9000) });
  const dur = v.duration || 0; if (!isFinite(dur) || dur <= 0) throw new Error("video");
  const W = 64, Hh = Math.round(64 * (v.videoHeight / v.videoWidth || 1)), sm = document.createElement("canvas"); sm.width = W; sm.height = Hh; const sx = sm.getContext("2d", { willReadFrequently: true });
  const n = clamp(Math.round(dur * 10), 12, 120), motion = []; let prev = null; const sc = []; /* small frames for scoring */
  for (let i = 0; i < n; i++) { const t = dur * i / (n - 1); await seek(v, t); sx.drawImage(v, 0, 0, W, Hh); const d = sx.getImageData(0, 0, W, Hh).data; let m = 0; if (prev) { for (let k = 0; k < d.length; k += 4) m += Math.abs(d[k] - prev[k]) + Math.abs(d[k + 1] - prev[k + 1]) + Math.abs(d[k + 2] - prev[k + 2]); m /= (d.length / 4) * 765 } motion.push({ t, m }); prev = d.slice(); sc.push(t); if (i % 6 === 0) prog(i / n * .6) }
  const mx = Math.max(...motion.map(x => x.m)) || 1; motion.forEach(x => x.m /= mx);
  let settle = null; for (let i = motion.length - 1; i > 0; i--) { if (motion[i].m > .12) { settle = motion[Math.min(motion.length - 1, i + 1)].t; break } }
  /* key frames: start, 3 around peak motion, just before settle, settled, last */
  const pk = motion.reduce((a, b) => b.m > a.m ? b : a, motion[0]).t, want = [0, dur * .18, pk * .8, pk, Math.min(dur, pk + (dur - pk) * .35), settle == null ? dur * .85 : Math.max(0, settle - .25), settle == null ? dur * .95 : Math.min(dur, settle + .15), dur];
  const uniq = [...new Set(want.map(x => Math.round(Math.max(0, Math.min(dur, x)) * 20) / 20))].sort((a, b) => a - b).slice(0, 8);
  const big = document.createElement("canvas"), sc2 = Math.min(1, 960 / Math.max(v.videoWidth, v.videoHeight)); big.width = Math.round(v.videoWidth * sc2); big.height = Math.round(v.videoHeight * sc2); const bx = big.getContext("2d"), frames = [];
  for (let i = 0; i < uniq.length; i++) { await seek(v, uniq[i]); bx.drawImage(v, 0, 0, big.width, big.height); const blob = await new Promise(r => big.toBlob(r, "image/jpeg", .86)); frames.push({ t: uniq[i], url: URL.createObjectURL(blob), blob, on: true }); prog(.6 + .3 * i / uniq.length) }
  URL.revokeObjectURL(url); const au = await audioHits(file); prog(1);
  return { dur, motion, settle, frames, au }
}
function mount(el, cfg, u) {
  const T = u.L(L); el.innerHTML = u.head(T.badge, cfg.map.title || T.title, "") + `<div style="padding:0 14px 6px"><div class="phx-note" style="margin:0 2px 10px">${esc(T.sub)}</div><label class="phx-btn" style="display:inline-block;cursor:pointer" data-pickl>${esc(T.pick)}<input type="file" accept="video/*,image/*" multiple style="display:none" data-f></label><div data-out style="margin-top:12px"></div></div><div class="phx-note">${esc(T.note)}</div>`;
  const inp = el.querySelector("[data-f]"), out = el.querySelector("[data-out]"), pl = el.querySelector("[data-pickl]");
  function drawChart(cv, R) {
    const w = cv.clientWidth || 300, h = 92, d = Math.min(devicePixelRatio || 1, 2.5); cv.width = w * d; cv.height = h * d; cv.style.height = h + "px"; const x = cv.getContext("2d"); x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, w, h);
    const px = t => 6 + t / R.dur * (w - 12); x.strokeStyle = "rgba(255,255,255,.12)"; x.beginPath(); x.moveTo(6, h - 18.5); x.lineTo(w - 6, h - 18.5); x.stroke();
    x.beginPath(); R.motion.forEach((p, i) => { const X = px(p.t), Y = h - 18 - p.m * (h - 30); i ? x.lineTo(X, Y) : x.moveTo(X, Y) }); const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "rgba(232,196,104,.9)"); g.addColorStop(1, "rgba(232,196,104,.15)"); x.strokeStyle = "#E8C468"; x.lineWidth = 2; x.stroke(); x.lineTo(px(R.motion[R.motion.length - 1].t), h - 18); x.lineTo(px(0), h - 18); x.fillStyle = g; x.globalAlpha = .25; x.fill(); x.globalAlpha = 1;
    if (R.au) R.au.hits.forEach(hh => { const X = px(Math.min(R.dur, hh.t)); x.strokeStyle = "rgba(120,200,255,.9)"; x.lineWidth = 1.5; x.beginPath(); x.moveTo(X, h - 18); x.lineTo(X, h - 18 - 6 - hh.a * 34); x.stroke() });
    if (R.settle != null) { const X = px(R.settle); x.strokeStyle = "#7be3a0"; x.setLineDash([4, 3]); x.beginPath(); x.moveTo(X, 4); x.lineTo(X, h - 18); x.stroke(); x.setLineDash([]) }
    x.fillStyle = "rgba(255,255,255,.5)"; x.font = "10px 'IBM Plex Mono',monospace"; x.fillText("0s", 6, h - 5); x.textAlign = "right"; x.fillText(R.dur.toFixed(1) + "s", w - 6, h - 5)
  }
  function show(R) {
    const hits = R.au ? R.au.hits : null, st = `${T.dur}: ${R.dur.toFixed(1)}${T.s} · ${T.sound}: ${hits ? (hits.length + " " + T.hits) : T.none}${R.settle != null ? " · " + T.settle + " " + R.settle.toFixed(1) + T.s : ""}`;
    out.innerHTML = `<div class="phx-sec" style="margin:4px 2px 6px">${esc(T.motion)} · ${esc(T.sound)}</div><canvas data-c style="width:100%;border-radius:14px;background:var(--bg1);border:1px solid var(--ln)"></canvas><div class="phx-note" style="margin:6px 2px 0">${esc(st)}</div><div class="phx-sec" style="margin:12px 2px 6px">${esc(T.frames)}</div><div style="display:flex;gap:6px;overflow-x:auto;padding-bottom:4px" data-fr>${R.frames.map((f, i) => `<button type="button" data-i="${i}" style="flex:none;position:relative;border:2px solid #E8C468;border-radius:10px;padding:0;background:none;overflow:hidden"><img src="${f.url}" style="display:block;height:92px"><i style="position:absolute;left:4px;bottom:3px;font:600 10px 'IBM Plex Mono',monospace;color:#fff;text-shadow:0 1px 3px #000">${f.t.toFixed(2)}s</i></button>`).join("")}</div><div class="phx-note" style="margin:4px 2px 8px">${esc(T.pickF)}</div><button type="button" class="phx-btn" data-go>${esc(T.send)}</button>`;
    drawChart(out.querySelector("[data-c]"), R);
    out.querySelector("[data-fr]").addEventListener("click", e => { const b = e.target.closest("button[data-i]"); if (!b) return; const f = R.frames[+b.dataset.i]; if (!f.on && R.frames.filter(x => x.on).length >= 6) return; f.on = !f.on; b.style.borderColor = f.on ? "#E8C468" : "transparent"; b.style.opacity = f.on ? 1 : .45 });
    out.querySelector("[data-go]").addEventListener("click", () => {
      const sel = R.frames.filter(f => f.on).slice(0, 6); if (!sel.length) return; const files = sel.map((f, i) => new File([f.blob], `roll_${String(i + 1).padStart(2, "0")}_${f.t.toFixed(2)}s.jpg`, { type: "image/jpeg" }));
      const meas = `${st}. ${hits && hits.length ? "impact times (s): " + hits.slice(0, 14).map(h => h.t.toFixed(2)).join(", ") + ". " : ""}frame times (s): ${sel.map(f => f.t.toFixed(2)).join(", ")}. `;
      try { handleFiles({ target: { files, value: "" } }); fillAndFocus(T.ask + meas + T.rules); u.toast && u.toast(T.sent) } catch (er) { console.warn(er) }
      const go = out.querySelector("[data-go]"); go.textContent = T.sent
    });
  }
  async function run(files) {
    const vid = files.find(f => /^video\//.test(f.type) || /\.(mp4|mov|m4v|webm)$/i.test(f.name)); out.innerHTML = `<div class="phx-note" style="margin:0 2px"><span data-p>${esc(T.busy)}</span><div style="height:5px;border-radius:9px;background:var(--bg2);margin-top:8px;overflow:hidden"><i data-b style="display:block;height:100%;width:3%;background:var(--g);transition:width .2s"></i></div></div>`;
    const pr = x => { const b = out.querySelector("[data-b]"); if (b) b.style.width = Math.round(x * 100) + "%" };
    try {
      if (vid) { show(await analyseVideo(vid, T, pr)) }
      else { /* photos only: just forward them */
        const imgs = files.filter(f => /^image\//.test(f.type)).slice(0, 6); if (!imgs.length) throw new Error("video");
        out.innerHTML = `<div style="display:flex;gap:6px;overflow-x:auto">${imgs.map(f => `<img src="${URL.createObjectURL(f)}" style="height:92px;border-radius:10px">`).join("")}</div><button type="button" class="phx-btn" style="margin-top:10px" data-go>${esc(T.send)}</button>`;
        out.querySelector("[data-go]").addEventListener("click", () => { try { handleFiles({ target: { files: imgs, value: "" } }); fillAndFocus(T.ask + T.rules) } catch (er) { } })
      }
    } catch (e) { out.innerHTML = `<div class="phx-note" style="margin:0 2px">⚠ ${esc(T.noVid)}</div>` }
  }
  inp.addEventListener("change", () => { const fs = [...inp.files]; inp.value = ""; if (fs.length) run(fs) });
}
const PROMPT = `DICE / OBJECT ROLL LAB (the user wants an AI to analyse a thrown die, dice under a cup, a coin flip, a spinning object, "which number will it land on / which faces did it pass", or what is hidden under/behind an object from a video or photo). Emit one \`\`\`dicelab block with just: title: <short title>. The card lets the user pick their video/photos, measures motion and impact sounds on their device, extracts key frames and attaches them to the chat for you to analyse. In your text reply explain in 2-3 sentences how to film it (die visible before the cup lands, steady camera, sound on, good light) and be honest: with an opaque cup and the die never visible, no AI can know the value — only probabilities; with visible rolling, shadows through a translucent cup or clear impact sounds, a confidence-rated estimate is possible.
When key frames arrive attached to a message that starts with "Analyse this dice / object roll": follow the rules in that message exactly — list visible faces per frame, reason from them, give the most likely value with a confidence % and the runner-up, and say "cannot be determined" when evidence is missing.`;
PHX.register({ id: "dicelab", alias: ["dicelab", "dice3d", "diceroll", "rolllab"], title: { en: "Dice lab" }, building: { en: "Preparing the lab…", fa: "در حال آماده‌سازی آزمایشگاه…" }, act: { en: "Dice lab", fa: "آزمایشگاه تاس" },
  want: /(\bdice\b|\bdie\b|تاس|coin flip|سکه|under (a|the) cup|زیر (یک )?لیوان|پشت (اون|آن|این)? ?(لیوان|وسیله)|roll(ing)? analysis|which (number|face)|چه عددی|کدوم عدد)/i, prompt: PROMPT, mount });
})();
