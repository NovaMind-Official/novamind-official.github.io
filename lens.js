/* Phraortes · Lens — point the camera at anything: identify it, see inside it in 3D, fix it, read/translate it, solve it.
   Full-screen live camera (or photo library fallback) → up to 4 shots → attached to the chat with a mode-specific prompt → auto-sent. */
(function () {
"use strict";
const U = (window.PHX && PHX.u) || null;
const L = {
  en: { title: "Lens", identify: "Identify", inside: "Inside 3D", fix: "Fix it", read: "Read", solve: "Solve", hintCam: "Hold steady, tap the ring. Up to 4 photos.", hintLib: "Camera unavailable — choose photos instead.", denied: "Camera permission was denied. You can still pick photos from your library.", note: "Ask something about it (optional)", send: "Send to Phraortes", lib: "Photos", close: "Close", flip: "Flip", torch: "Light", shots: "photos", sending: "Sending…",
    ask: { identify: "Lens · IDENTIFY. Look carefully at the attached photo(s). 1) Name exactly what this is (brand / model / species if visible) and give a confidence %, plus the runner-up guess. 2) What it is for and how it works, in simple words. 3) The main parts you can actually see. 4) One useful fact or tip. If something is unclear in the photo, say what is unclear instead of guessing.",
      inside: "Lens · INSIDE 3D. Look at the attached photo(s) and name the object. Then show it from the inside: give a short explanation of how it works, and an exploded view in 3D as an object3d block (first line 'title: <exact object name in English>', then 25-45 realistic 'part:' lines: real engineered parts, wires, fasteners, gears, boards — never plain boxes and circles). Also list what you cannot know from the photo.",
      fix: "Lens · FIX IT. Look at the attached photo(s). 1) What is it and what looks wrong or worn? 2) Safety first (unplug, power off, hot parts). 3) Most likely causes, ranked, with how to check each. 4) Step-by-step repair with the tools needed. 5) When to stop and call a professional. Say clearly what the photo cannot tell you.",
      read: "Lens · READ. Read ALL the text in the attached photo(s) exactly, keep the layout where it helps, then translate it into my language and summarise it in 2-3 lines. Mark any part that is unreadable instead of guessing.",
      solve: "Lens · SOLVE. The attached photo(s) show a problem or exercise. Copy the problem text first, then solve it step by step, check the result, and give the final answer clearly. If part of the photo is unreadable, say so." } },
  fa: { title: "لنز", identify: "تشخیص", inside: "داخل ۳بعدی", fix: "تعمیر", read: "خواندن", solve: "حل", hintCam: "ثابت نگه دار و روی حلقه بزن. تا ۴ عکس.", hintLib: "دوربین در دسترس نیست — عکس را از گالری انتخاب کن.", denied: "اجازهٔ دوربین داده نشد. هنوز می‌توانی عکس را از گالری انتخاب کنی.", note: "دربارهٔ آن چیزی بپرس (اختیاری)", send: "ارسال به Phraortes", lib: "گالری", close: "بستن", flip: "چرخش", torch: "نور", shots: "عکس", sending: "در حال ارسال…",
    ask: null }
};
function T() { const t = U && U.L ? U.L(L) : L.en; if (!t.ask) t.ask = L.en.ask; return t }
const CSS = `
#phr-lens{position:fixed;inset:0;z-index:100000;background:#000;color:#fff;font-family:'Inter Tight','Vazirmatn',-apple-system,sans-serif;display:flex;flex-direction:column;overscroll-behavior:contain;animation:lnsIn .35s cubic-bezier(.2,.9,.3,1)}
@keyframes lnsIn{from{opacity:0;transform:scale(1.04)}to{opacity:1;transform:none}}
#phr-lens video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;background:#05060f}
#phr-lens .ln-top{position:relative;z-index:2;padding:max(14px,env(safe-area-inset-top)) 14px 10px;background:linear-gradient(#000a,transparent);display:flex;flex-direction:column;gap:12px}
#phr-lens .ln-row{display:flex;align-items:center;gap:10px}
#phr-lens .ln-t{font:500 22px Georgia,'Vazirmatn',serif;letter-spacing:-.01em;flex:1}
#phr-lens .ln-ib{width:40px;height:40px;border-radius:50%;border:1px solid #ffffff30;background:#0008;color:#fff;display:grid;place-items:center;cursor:pointer;backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px)}
#phr-lens .ln-ib.on{background:#fff;color:#000}
#phr-lens .ln-modes{display:flex;gap:8px;overflow-x:auto;scrollbar-width:none;padding-bottom:2px}#phr-lens .ln-modes::-webkit-scrollbar{display:none}
#phr-lens .ln-m{flex:none;padding:9px 16px;border-radius:99px;border:1px solid #ffffff2e;background:#0007;color:#ffffffcc;font:600 13px 'Inter Tight','Vazirmatn';cursor:pointer;backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px)}
#phr-lens .ln-m.on{background:linear-gradient(135deg,#8f86ff,#38e1ff);border-color:transparent;color:#06081a}
#phr-lens .ln-mid{position:relative;flex:1;display:grid;place-items:center;pointer-events:none}
#phr-lens .ln-frame{width:min(72vw,330px);aspect-ratio:1;border-radius:28px;border:2px solid #ffffff55;box-shadow:0 0 0 100vmax #0000002e;position:relative}
#phr-lens .ln-frame:before,#phr-lens .ln-frame:after{content:"";position:absolute;width:34px;height:34px;border:3px solid #fff;border-radius:10px}
#phr-lens .ln-frame:before{top:-3px;left:-3px;border-right:0;border-bottom:0}#phr-lens .ln-frame:after{bottom:-3px;right:-3px;border-left:0;border-top:0}
#phr-lens .ln-hint{position:absolute;bottom:14px;left:0;right:0;text-align:center;font:500 12.5px 'Inter Tight','Vazirmatn';color:#ffffffbb;padding:0 24px}
#phr-lens .ln-bot{position:relative;z-index:2;padding:12px 16px max(18px,env(safe-area-inset-bottom));background:linear-gradient(transparent,#000c 40%);display:flex;flex-direction:column;gap:12px}
#phr-lens .ln-th{display:flex;gap:8px;min-height:0;overflow-x:auto}
#phr-lens .ln-th div{position:relative;flex:none;width:58px;height:58px;border-radius:14px;background-size:cover;background-position:center;border:1.5px solid #ffffff55}
#phr-lens .ln-th div:after{content:"×";position:absolute;top:-6px;right:-6px;width:20px;height:20px;border-radius:50%;background:#fff;color:#000;font:700 13px/20px sans-serif;text-align:center}
#phr-lens .ln-in{width:100%;height:44px;border-radius:14px;border:1px solid #ffffff30;background:#0009;color:#fff;padding:0 14px;font:500 14px 'Inter Tight','Vazirmatn';outline:0;display:none}
#phr-lens .ln-ctl{display:flex;align-items:center;justify-content:space-between}
#phr-lens .ln-lib{width:54px;height:54px;border-radius:16px;border:1px solid #ffffff30;background:#0008;display:grid;place-items:center;cursor:pointer;font:600 10px 'Inter Tight';gap:2px;text-align:center}
#phr-lens .ln-sh{width:78px;height:78px;border-radius:50%;border:4px solid #fff;background:transparent;padding:0;cursor:pointer;display:grid;place-items:center;transition:transform .15s}
#phr-lens .ln-sh:active{transform:scale(.92)}#phr-lens .ln-sh i{width:60px;height:60px;border-radius:50%;background:#fff;display:block}
#phr-lens .ln-go{min-width:54px;height:54px;border-radius:99px;border:0;padding:0 18px;background:linear-gradient(135deg,#8f86ff,#38e1ff);color:#06081a;font:800 14px 'Inter Tight','Vazirmatn';cursor:pointer;display:none}
#phr-lens .ln-fl{position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none;z-index:5}
#phr-lens .ln-msg{position:absolute;left:20px;right:20px;top:38%;text-align:center;font:500 15px/1.6 'Inter Tight','Vazirmatn';color:#fffc;display:none;z-index:1}
`;
const ICON = {
  x: '<path d="M6 6l12 12M18 6L6 18"/>', flip: '<path d="M4 8h13l-3-3M20 16H7l3 3"/>', bolt: '<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>', img: '<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="1.8"/><path d="M4 18l5-5 4 4 3-3 4 4"/>'
};
const svg = (d, s) => `<svg width="${s || 20}" height="${s || 20}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
let ov = null, stream = null, facing = "environment", mode = "identify", shots = [], torchOn = false;

function stopCam() { try { stream && stream.getTracks().forEach(t => t.stop()) } catch (e) { } stream = null }
function close() { stopCam(); shots.forEach(s => URL.revokeObjectURL(s.url)); shots = []; if (ov) { ov.remove(); ov = null } document.documentElement.style.overflow = "" }
async function startCam(t) {
  const v = ov.querySelector("video"), msg = ov.querySelector(".ln-msg"), hint = ov.querySelector(".ln-hint"); stopCam();
  try {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error("nocam");
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: facing }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false });
    v.srcObject = stream; v.setAttribute("playsinline", ""); v.muted = true; await v.play().catch(() => { }); msg.style.display = "none"; hint.textContent = t.hintCam;
    ov.querySelector(".ln-sh").style.display = ""; ov.querySelector(".ln-frame").style.display = "";
  } catch (e) {
    msg.textContent = (e && /denied|notallowed|permission/i.test(String(e.name || e.message))) ? t.denied : t.hintLib; msg.style.display = "block";
    ov.querySelector(".ln-sh").style.display = "none"; ov.querySelector(".ln-frame").style.display = "none"; hint.textContent = ""
  }
}
function renderShots() {
  const th = ov.querySelector(".ln-th"), go = ov.querySelector(".ln-go"), inp = ov.querySelector(".ln-in");
  th.innerHTML = shots.map((s, i) => `<div data-i="${i}" style="background-image:url(${s.url})"></div>`).join("");
  const has = shots.length > 0; go.style.display = has ? "block" : "none"; inp.style.display = has ? "block" : "none"; go.textContent = T().send + " · " + shots.length
}
function addBlob(blob) {
  if (shots.length >= 4) { const o = shots.shift(); URL.revokeObjectURL(o.url) }
  shots.push({ blob, url: URL.createObjectURL(blob) }); renderShots()
}
async function snap() {
  const v = ov.querySelector("video"); if (!v.videoWidth) return;
  const k = Math.min(1, 1280 / Math.max(v.videoWidth, v.videoHeight)), c = document.createElement("canvas"); c.width = Math.round(v.videoWidth * k); c.height = Math.round(v.videoHeight * k); c.getContext("2d").drawImage(v, 0, 0, c.width, c.height);
  const fl = ov.querySelector(".ln-fl"); fl.style.transition = "none"; fl.style.opacity = ".85"; requestAnimationFrame(() => { fl.style.transition = "opacity .3s"; fl.style.opacity = "0" });
  try { haptic("medium") } catch (e) { }
  const blob = await new Promise(r => c.toBlob(r, "image/jpeg", .86)); if (blob) addBlob(blob)
}
async function fromFiles(list) {
  for (const f of Array.from(list || []).slice(0, 4)) {
    if (!/^image\//.test(f.type)) continue;
    try {
      const url = URL.createObjectURL(f), im = new Image(); im.src = url; await new Promise((res, rej) => { im.onload = res; im.onerror = rej });
      const k = Math.min(1, 1280 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement("canvas"); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k); c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      const blob = await new Promise(r => c.toBlob(r, "image/jpeg", .86)); if (blob) addBlob(blob)
    } catch (e) { addBlob(f) }
  }
}
async function send() {
  const t = T(), note = ov.querySelector(".ln-in").value.trim(); if (!shots.length) return;
  const files = shots.map((s, i) => new File([s.blob], `lens_${String(i + 1).padStart(2, "0")}.jpg`, { type: "image/jpeg" })), prompt = t.ask[mode] + " Answer in the language I normally use in this chat." + (note ? "\nMy question: " + note : "");
  ov.querySelector(".ln-go").textContent = t.sending; close();
  try { handleFiles({ target: { files, value: "" } }) } catch (e) { console.warn(e); return }
  let tries = 0; const need = files.length;
  (function wait() {
    let ready = false; try { ready = attachedFiles.length >= need && !attachedFiles.some(f => f.loading) } catch (e) { ready = tries > 6 }
    if (!ready && ++tries < 40) return setTimeout(wait, 150);
    try { fillAndFocus(prompt) } catch (e) { }
    setTimeout(() => { try { send_() } catch (e) { } }, 250)
  })()
}
const send_ = () => { if (typeof window.send === "function") window.send(); else { const b = document.getElementById("send-btn"); b && b.click() } };
async function toggleTorch() {
  try { const tr = stream && stream.getVideoTracks()[0]; if (!tr) return; torchOn = !torchOn; await tr.applyConstraints({ advanced: [{ torch: torchOn }] }); ov.querySelector("[data-torch]").classList.toggle("on", torchOn) } catch (e) { torchOn = false }
}
function open(m) {
  if (ov) close(); const t = T(); mode = m && t.ask[m] ? m : "identify"; shots = []; torchOn = false;
  if (!document.getElementById("phr-lens-css")) { const s = document.createElement("style"); s.id = "phr-lens-css"; s.textContent = CSS; document.head.appendChild(s) }
  try { closeAllDropMenus() } catch (e) { }
  ov = document.createElement("div"); ov.id = "phr-lens"; document.documentElement.style.overflow = "hidden";
  const modes = ["identify", "inside", "fix", "read", "solve"];
  ov.innerHTML = `<video playsinline muted autoplay></video><div class="ln-fl"></div>
  <div class="ln-top"><div class="ln-row"><div class="ln-t">${t.title}</div><button class="ln-ib" data-torch aria-label="${t.torch}">${svg(ICON.bolt)}</button><button class="ln-ib" data-flip aria-label="${t.flip}">${svg(ICON.flip)}</button><button class="ln-ib" data-x aria-label="${t.close}">${svg(ICON.x)}</button></div>
  <div class="ln-modes">${modes.map(k => `<button class="ln-m${k === mode ? " on" : ""}" data-m="${k}">${t[k]}</button>`).join("")}</div></div>
  <div class="ln-mid"><div class="ln-frame"></div><div class="ln-msg"></div><div class="ln-hint"></div></div>
  <div class="ln-bot"><div class="ln-th"></div><input class="ln-in" placeholder="${t.note}" maxlength="300"><div class="ln-ctl"><label class="ln-lib">${svg(ICON.img, 22)}<span>${t.lib}</span><input type="file" accept="image/*" multiple hidden></label><button class="ln-sh" aria-label="shot"><i></i></button><button class="ln-go"></button></div></div>`;
  document.body.appendChild(ov);
  ov.addEventListener("click", e => {
    const b = e.target.closest("button,.ln-th div"); if (!b) return;
    if (b.dataset.x !== undefined) return close();
    if (b.dataset.flip !== undefined) { facing = facing === "environment" ? "user" : "environment"; return startCam(t) }
    if (b.dataset.torch !== undefined) return toggleTorch();
    if (b.dataset.m) { mode = b.dataset.m; ov.querySelectorAll(".ln-m").forEach(x => x.classList.toggle("on", x === b)); try { haptic("light") } catch (er) { } return }
    if (b.classList.contains("ln-sh")) return snap();
    if (b.classList.contains("ln-go")) return send();
    if (b.parentElement && b.parentElement.classList.contains("ln-th")) { const s = shots.splice(+b.dataset.i, 1)[0]; s && URL.revokeObjectURL(s.url); renderShots() }
  });
  ov.querySelector('input[type=file]').addEventListener("change", e => { fromFiles(e.target.files); e.target.value = "" });
  startCam(t)
}
window.openLens = open; window.PHR_LENS = { open, close };
})();
