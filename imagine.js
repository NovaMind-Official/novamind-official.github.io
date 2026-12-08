/* Phraortes — Image Studio (imagine.js)
   The AI writes a rich English prompt and answers with a ```imagine fence; this file turns that fence into a live
   image card: styles, aspect ratios, variations, prompt editing, save. `/imagine …` works instantly with no AI call. */
(function () {
  "use strict";
  var W = window, D = document;
  var STYLES = {
    auto: ["Auto", ", natural look, realistic proportions and correct anatomy, soft natural light, true-to-life colors, subtle real-world imperfections, not oversaturated, not plastic, sharp focus"],
    photo: ["Photo", ", candid documentary photograph shot on a full-frame camera, 50mm lens, natural available light, true-to-life muted colors, realistic skin texture with pores, natural film grain, authentic imperfections, correct anatomy and hands, no airbrushing, no HDR, not oversaturated, not CGI, not plastic"],
    cinematic: ["Cinematic", ", cinematic still, dramatic lighting, anamorphic lens, film grain, rich color grading"],
    anime: ["Anime", ", anime illustration, clean line art, vibrant colors, studio quality"],
    "3d": ["3D", ", professional 3D render, Pixar-quality, soft studio lighting, global illumination, subsurface scattering, ultra detailed, octane render, 8k"],
    illustration: ["Illustration", ", digital illustration, detailed, rich colors, concept art, trending on artstation"],
    watercolor: ["Watercolor", ", watercolor painting, soft washes, textured paper, delicate details"],
    logo: ["Logo", ", minimal vector logo, flat design, clean geometric shapes, white background"],
    pixel: ["Pixel", ", pixel art, 16-bit, crisp pixels, limited palette"],
    sketch: ["Sketch", ", pencil sketch, hand drawn, cross hatching, paper texture"],
    neon: ["Neon", ", cyberpunk neon, glowing lights, wet reflective streets, volumetric haze, high contrast, cinematic"],
    oil: ["Oil", ", oil painting, visible brush strokes, rich impasto texture, museum quality, dramatic chiaroscuro"],
    iso: ["Isometric", ", isometric 3D illustration, tiny detailed world, soft shadows, clean pastel palette, diorama"],
    product: ["Product", ", premium product photography, seamless studio backdrop, softbox lighting, crisp reflections, commercial advertising quality"],
    fantasy: ["Fantasy", ", epic fantasy concept art, magical atmosphere, intricate detail, painterly, god rays, masterpiece"],
    clay: ["Clay", ", claymation style, handmade plasticine texture, soft studio light, playful, macro photography"],
    minimal: ["Minimal", ", minimalist composition, lots of negative space, subtle gradient, elegant, modern design"]
  };
  var MOODS = { none: ["Mood", ""], golden: ["Golden hour", ", warm golden hour light, long soft shadows"], moody: ["Moody", ", moody low-key lighting, deep shadows, atmospheric"], soft: ["Soft", ", soft diffused light, pastel tones, gentle and calm"], night: ["Night", ", night scene, glowing lights, deep blue tones"], dream: ["Dreamy", ", dreamy ethereal haze, bokeh, glowing highlights"], bold: ["Bold", ", bold saturated colors, strong contrast, dynamic composition"] };
  var RATIOS = { "1:1": [1152, 1152], "4:5": [1024, 1280], "3:2": [1344, 896], "16:9": [1536, 864], "9:16": [864, 1536], "2:3": [960, 1440], "21:9": [1680, 720], "3:1": [1800, 600] };
  var ST = {}, uid = 0;
  /* Output formats: label, ratio key, export pixels (exact size delivered on Save) */
  var PRESETS = [["ig_post", "IG Post", "4:5", 1080, 1350], ["ig_sq", "IG Square", "1:1", 1080, 1080], ["ig_story", "Story · Reel", "9:16", 1080, 1920], ["yt", "YouTube", "16:9", 1920, 1080], ["pin", "Pinterest", "2:3", 1000, 1500], ["x", "X Header", "3:1", 1500, 500], ["wall", "Phone Wallpaper", "9:16", 1290, 2796], ["w4k", "4K Wallpaper", "16:9", 3840, 2160], ["a4", "Poster A4", "2:3", 2480, 3508]];
  var ENGINES = [["auto", "Auto"], ["phoenix", "Phoenix · quality"], ["lucid", "Lucid · photoreal"], ["flux", "FLUX · fast"]], QN = ["Standard", "HD", "Ultra"], QL = [1152, 1536, 2048], MAXPX = 16000000;
  function AR(s) { if (s.cw && s.ch) return [s.cw, s.ch]; return RATIOS[s.aspect] || RATIOS["1:1"] }

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] }) }
  function hash(s) { var h = 2166136261; s = String(s); for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) } return Math.abs(h) % 99999 }
  function css() {
    if (D.getElementById("im-css")) return;
    var s = D.createElement("style"); s.id = "im-css";
    s.textContent = [
      ".im-card{margin:14px 0;border-radius:22px;overflow:hidden;border:1px solid rgba(232,196,104,.28);background:linear-gradient(180deg,#14100a,#0a0806);box-shadow:0 14px 40px rgba(0,0,0,.45);direction:ltr;text-align:left;max-width:520px}",
      ".im-top{display:flex;justify-content:space-between;align-items:center;padding:11px 14px 9px;font:700 10.5px/1 'Space Mono',ui-monospace,monospace;letter-spacing:.2em;color:#E8C468}",
      ".im-top em{font-style:normal;color:#8d8472;letter-spacing:.08em;font-weight:500}",
      ".im-grid{display:grid;grid-template-columns:1fr;gap:6px;padding:0 10px}",
      ".im-grid.two{grid-template-columns:1fr 1fr}",
      ".im-cell{position:relative;border-radius:14px;overflow:hidden;background:#0d0b08;aspect-ratio:var(--ar,1);cursor:zoom-in}",
      ".im-cell img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity .7s}",
      ".im-cell.ok img{opacity:1}",
      ".im-cell .sh{position:absolute;inset:0;background:linear-gradient(110deg,transparent 30%,rgba(232,196,104,.13) 50%,transparent 70%) 0 0/250% 100%,radial-gradient(circle at 50% 50%,rgba(232,196,104,.07),transparent 70%);animation:imsh 1.6s linear infinite}",
      ".im-cell.ok .sh,.im-cell.bad .sh,.im-cell .sh{display:none}",
      ".im-cell .aur{position:absolute;inset:0;overflow:hidden;transition:opacity .9s;background:#0d0b08}",
      ".im-cell .aur b{position:absolute;inset:-10%;filter:blur(34px);animation:imab 4.5s ease-in-out infinite alternate}",
      ".im-cell .aur i{position:absolute;width:62%;height:50%;border-radius:50%;background:radial-gradient(#e8c468,transparent 70%);opacity:.75}",
      ".im-cell .aur i:nth-child(1){left:-12%;top:4%}.im-cell .aur i:nth-child(2){right:-16%;top:36%;background:radial-gradient(#7a4cff,transparent 70%)}.im-cell .aur i:nth-child(3){left:18%;bottom:-12%;background:radial-gradient(#00c2ff,transparent 70%)}",
      "@keyframes imab{to{transform:translate(8%,6%) scale(1.16)}}",
      ".im-cell.rv .aur{opacity:0;pointer-events:none;transition:opacity 1.8s linear}",".im-cell.ok .aur,.im-cell.bad .aur{opacity:0;pointer-events:none}",
      ".im-cell.ok .aur{display:none}",
      ".im-cell .pc{position:absolute;left:50%;top:46%;width:74px;height:74px;margin:-37px 0 0 -37px;display:grid;place-items:center;font:700 15px 'Space Mono',ui-monospace,monospace;color:#fff;transition:opacity .4s}",
      ".im-cell .pc svg{position:absolute;inset:0;transform:rotate(-90deg)}",
      ".im-cell.ok .pc,.im-cell.bad .pc{display:none}",
      ".im-cell canvas.rvc{position:absolute;inset:0;width:100%;height:100%;z-index:2}",
      ".im-cell .rvl{position:absolute;left:0;right:0;height:3px;z-index:3;background:linear-gradient(90deg,transparent,#e8c468,transparent);box-shadow:0 0 22px 6px rgba(232,196,104,.55)}",
      "@keyframes imsh{to{background-position:-250% 0,0 0}}",
      ".im-cell .st{position:absolute;left:0;right:0;bottom:10px;text-align:center;font:600 11px/1 'Space Mono',ui-monospace,monospace;letter-spacing:.12em;color:#c7b27a}",
      ".im-cell.ok .st{display:none}",
      ".im-cell.bad .st{color:#ff8f8f}",
      ".im-tune,.im-acts.im-more2{display:none}.im-card.tn .im-tune{display:block}.im-card.mo .im-acts.im-more2{display:flex}.im-dots{flex:0 0 auto;min-width:42px;letter-spacing:.1em}.im-card.mo .im-dots{background:rgba(232,196,104,.16)}.im-cu{display:flex;align-items:center;gap:5px;flex:none;margin-left:4px}.im-cu input{width:62px;box-sizing:border-box;border-radius:10px;border:1px solid rgba(232,196,104,.3);background:rgba(0,0,0,.35);color:#f3e9cc;padding:6px 8px;font:12px ui-monospace,monospace}.im-cu b{color:#9a8a5c}.im-cu button{flex:none}.im-ex em{flex:none;align-self:center;font:600 11px ui-monospace,monospace;color:#9a8a5c;margin-right:2px;font-style:normal}",".im-chips{display:flex;gap:6px;overflow-x:auto;padding:10px 10px 0;scrollbar-width:none}",
      ".im-chips::-webkit-scrollbar{display:none}",
      ".im-chips button,.im-acts button{flex:none;border:1px solid rgba(232,196,104,.25);background:rgba(232,196,104,.06);color:#d9c58c;border-radius:999px;padding:7px 12px;font:600 11.5px/1 -apple-system,system-ui,sans-serif;cursor:pointer;-webkit-tap-highlight-color:transparent}",
      ".im-chips button.on{background:#E8C468;color:#1a1306;border-color:#E8C468}",
      ".im-acts{display:flex;gap:6px;flex-wrap:wrap;padding:10px}",
      ".im-acts button{border-radius:12px;padding:9px 13px}",
      ".im-acts button:active,.im-chips button:active{transform:scale(.96)}",
      ".im-edit{display:none;padding:0 10px 12px}",
      ".im-edit.on{display:block}",
      ".im-edit textarea{width:100%;box-sizing:border-box;min-height:84px;border-radius:12px;border:1px solid rgba(232,196,104,.3);background:rgba(0,0,0,.35);color:#f3e9cc;padding:10px 12px;font:13px/1.5 -apple-system,system-ui,sans-serif;resize:vertical}",
      ".im-edit button{margin-top:8px;border:0;border-radius:12px;padding:10px 16px;background:#E8C468;color:#1a1306;font:700 12.5px/1 -apple-system,system-ui,sans-serif}",
      /* ── Design A · Aurora glass ── */
      ".im-card{border:1px solid rgba(255,255,255,.09);background:linear-gradient(170deg,#12142b,#0b0c1a);border-radius:24px;box-shadow:0 18px 50px -18px rgba(0,0,0,.7),inset 0 1px 0 rgba(255,255,255,.06)}",
      ".im-top{display:none}",
      ".im-grid{padding:8px;gap:8px}.im-cell{border-radius:18px;background:#10132b}",
      ".im-cell .aur{background:#10132b}.im-cell .aur i{background:radial-gradient(#7a5cff,transparent 70%);opacity:.8}.im-cell .aur i:nth-child(2){background:radial-gradient(#ee6f95,transparent 70%)}.im-cell .aur i:nth-child(3){background:radial-gradient(#3da9ff,transparent 70%)}",
      ".im-cell .rvl{background:linear-gradient(90deg,transparent,#fff,transparent);box-shadow:0 0 22px 6px rgba(190,170,255,.5)}",
      ".im-cell .pc{left:auto;top:auto;right:14px;bottom:12px;width:auto;height:auto;margin:0;font:600 12.5px -apple-system,system-ui,sans-serif;color:rgba(255,255,255,.85)}.im-cell .pc svg{display:none}",
      ".im-cell .st{left:14px;right:70px;bottom:12px;text-align:left;font:500 13.5px/1.2 -apple-system,system-ui,sans-serif;letter-spacing:0;color:#fff;text-shadow:0 1px 10px rgba(0,0,0,.45);display:flex;align-items:center;gap:8px}",
      ".im-cell .st::before{content:'';flex:none;width:8px;height:8px;border-radius:50%;background:#fff;box-shadow:0 0 12px #fff;animation:imbl 1.4s ease-in-out infinite}@keyframes imbl{50%{opacity:.35}}",
      ".im-cell.ok .st{display:none}",
      ".im-cell.bad{aspect-ratio:auto!important;cursor:pointer;background:transparent;border:0;padding:14px 14px 14px 66px;min-height:86px}",
      ".im-cell.bad>img,.im-cell.bad>.sh,.im-cell.bad>.aur,.im-cell.bad>.pc,.im-cell.bad>canvas.rvc,.im-cell.bad>.rvl{display:none!important}",
      ".im-cell.bad::before{content:'✦';position:absolute;left:14px;top:14px;width:38px;height:38px;border-radius:13px;background:rgba(232,196,104,.12);color:#e8c468;display:grid;place-items:center;font-size:16px}",
      ".im-cell.bad .st{position:static;display:block;color:#a7a3b8;text-shadow:none;font:inherit}.im-cell.bad .st::before{display:none}",
      ".im-cell.bad .st b{display:block;color:#f4f1ea;font:600 15px/1.3 -apple-system,system-ui,sans-serif}.im-cell.bad .st span{display:block;font:400 13px/1.45 -apple-system,system-ui,sans-serif;margin:3px 0 11px}",
      ".im-cell.bad .st em{font-style:normal;display:inline-block;padding:8px 16px;border-radius:99px;background:#e8c468;color:#1a1405;font:700 12.5px/1 -apple-system,system-ui,sans-serif}",
      ".im-card:has(.im-cell.bad) .im-acts:not(.im-more2){display:none}",
      ".im-acts{justify-content:center;padding:4px 8px 12px}",
      ".im-acts button{border:0;background:rgba(255,255,255,.07);color:#ebe8f7;border-radius:99px;padding:9px 15px;font:600 12.5px/1 -apple-system,system-ui,sans-serif}",
      ".im-acts button:first-child{background:rgba(255,255,255,.14)}",
      ".im-chips button{border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.05);color:#d8d4ea}.im-chips button.on{background:#f4f1ea;color:#12131f;border-color:#f4f1ea}",
      ".im-edit textarea,.im-cu input{border-color:rgba(255,255,255,.14);background:rgba(0,0,0,.3)}",
      "body.light-theme .im-card{background:linear-gradient(180deg,#fbf8f0,#f3eddd);border-color:rgba(160,120,30,.35)}",
      "body.light-theme .im-chips button,body.light-theme .im-acts button{color:#6b5217;background:rgba(160,120,30,.08)}",
      "body.light-theme .im-chips button.on{color:#1a1306}"
    ].join("\n");
    D.head.appendChild(s);
  }

  function LSget(k) { try { return localStorage.getItem(k) } catch (e) { return null } }
  function parse(src) {
    var t = String(src || "").trim(), j = null;
    try { j = JSON.parse(t) } catch (e) {
      var m = /\{[\s\S]*\}/.exec(t); if (m) { try { j = JSON.parse(m[0]) } catch (e2) { } }
      if (!j && t && t.charAt(0) !== "{") j = { prompt: t }
    }
    if (!j || typeof j !== "object" || !String(j.prompt || "").trim()) return null;
    return j;
  }
  function norm(j) {
    var st = String(j.style || "auto").toLowerCase().replace(/[^a-z0-9]/g, ""); if (!STYLES[st]) st = st === "realistic" || st === "photorealistic" ? "photo" : st === "vector" || st === "icon" ? "logo" : st === "digitalart" || st === "art" ? "illustration" : "auto";
    var ar = String(j.aspect || j.ratio || "1:1").replace(/\s/g, ""); if (!RATIOS[ar]) ar = /^(wide|landscape|16x9)$/i.test(ar) ? "16:9" : /^(tall|portrait|story|9x16)$/i.test(ar) ? "9:16" : "1:1";
    var cw = 0, ch = 0, out = null, sz = String(j.size || j.dimensions || j.resolution || "").match(/(\d{3,5})\s*[x×*]\s*(\d{3,5})/i);
    if (sz) { cw = Math.min(8192, +sz[1]); ch = Math.min(8192, +sz[2]); out = [cw, ch]; ar = RATIOS[ar] && !j.size ? ar : "1:1" }
    else { var pk = String(j.format || j.preset || j.aspect || "").toLowerCase().replace(/[^a-z0-9]/g, ""); var pm = { instagram: "ig_post", igpost: "ig_post", post: "ig_post", instagrampost: "ig_post", square: "ig_sq", igsquare: "ig_sq", story: "ig_story", reel: "ig_story", reels: "ig_story", igstory: "ig_story", instagramstory: "ig_story", youtube: "yt", thumbnail: "yt", pinterest: "pin", wallpaper: "wall", "4k": "w4k", a4: "a4", poster: "a4" }[pk]; if (pm) PRESETS.some(function (q) { if (q[0] === pm) { ar = q[2]; out = [q[3], q[4]]; return true } }) }
    var qv = String(j.quality || "").toLowerCase(), q = /ultra|max|best|4k|8k/.test(qv) ? 2 : /hd|high/.test(qv) || j.hd ? 1 : 0;
    var p = String(j.prompt).trim().slice(0, 900);
    var seed = isFinite(+j.seed) && +j.seed > 0 ? +j.seed : hash(p);
    var mo = String(j.mood || "none").toLowerCase(); if (!MOODS[mo]) mo = "none";
    return { prompt: p, style: st, aspect: ar, seed: seed, mood: mo, q: q, out: out, cw: cw, ch: ch, ex: "auto", engine: /^(phoenix|lucid|flux)$/.test(String(j.engine || "").toLowerCase()) ? String(j.engine).toLowerCase() : "auto" };
  }
  function dims(s) {
    var r = AR(s), q = s.q | 0, L = QL[q] || 1152, w = r[0], h = r[1], k = w / h; k = Math.max(1 / 3, Math.min(3, k));
    var gw, gh; if (k >= 1) { gw = L; gh = L / k } else { gh = L; gw = L * k }
    if (Math.min(gw, gh) < 512) { var f = 512 / Math.min(gw, gh); gw *= f; gh *= f }
    return [Math.min(2048, Math.round(gw / 8) * 8), Math.min(2048, Math.round(gh / 8) * 8)];
  }
  function fullP(s) { var q = s.q | 0, b = (s.style === "logo" || s.style === "pixel" || s.style === "minimal" || s.style === "sketch") ? "" : q === 2 ? ", ultra high resolution, intricate fine detail, crisp micro-contrast, professional color grading, masterpiece quality" : q === 1 ? ", highly detailed, sharp focus, professional quality" : ""; return s.prompt + (MOODS[s.mood || "none"] || MOODS.none)[1] + STYLES[s.style][1] + b; }
  function url(s, seed, model) {
    var r = dims(s), full = fullP(s);
    return "https://image.pollinations.ai/prompt/" + encodeURIComponent(full) + "?width=" + r[0] + "&height=" + r[1] + "&nologo=true&private=true&seed=" + seed + "&model=" + (model || "flux");
  }
  function chips(items, cur, kind) {
    return items.map(function (k) { return '<button type="button" class="' + (k[0] === cur ? "on" : "") + '" data-k="' + kind + '" data-v="' + esc(k[0]) + '" onclick="PHR_IMG.pick(this)">' + esc(k[1]) + "</button>" }).join("");
  }
  function cellHTML(id, seed, s) {
    return '<div class="im-cell" data-seed="' + seed + '" data-try="0" style="--ar:' + AR(s)[0] + "/" + AR(s)[1] + '" onclick="PHR_IMG.zoom(this)"><div class="sh"></div><div class="aur"><b><i></i><i></i><i></i></b></div><div class="pc"><svg viewBox="0 0 74 74"><circle cx="37" cy="37" r="32" fill="none" stroke="rgba(255,255,255,.15)" stroke-width="3"/><circle class="pr" cx="37" cy="37" r="32" fill="none" stroke="#e8c468" stroke-width="3" stroke-linecap="round" stroke-dasharray="0 201"/></svg><span>0%</span></div><div class="st">Preparing…</div></div>';
  }

  function skey(src) { var t = String(src || ""), h1 = 2166136261, h2 = 5381, i; for (i = 0; i < t.length; i++) { h1 ^= t.charCodeAt(i); h1 = Math.imul(h1, 16777619); h2 = (Math.imul(h2, 33) ^ t.charCodeAt(i)) | 0 } return "phr_im_" + (h1 >>> 0).toString(36) + (h2 >>> 0).toString(36) + t.length }
  function saved(k) { try { return JSON.parse(localStorage.getItem(k) || "null") } catch (e) { return null } }
  function persist(id) { var st = ST[id]; if (!st || !st.k) return; try { var o = saved(st.k); localStorage.setItem(st.k, JSON.stringify({ s: st.s, seeds: st.seeds, t: o && o.t || Date.now() })) } catch (e) { } }
  function html(src) {
    css();
    var j = parse(src);
    if (!j) return '<div class="im-card"><div class="im-top"><span>✦ IMAGE</span><em>composing prompt…</em></div><div class="im-grid"><div class="im-cell" style="--ar:1"><div class="sh"></div><div class="st">Writing the prompt…</div></div></div><div style="height:12px"></div></div>';
    var sk = skey(src), sv = saved(sk), s = sv && sv.s && sv.s.prompt ? sv.s : norm(j), id = "im" + (++uid) + "_" + Date.now().toString(36);
    ST[id] = { s: s, seeds: sv && sv.seeds && sv.seeds.length ? sv.seeds.slice(0, 4) : [s.seed], n: 1, k: sk, passive: !!(sv && sv.t && Date.now() - sv.t > 180000) };
    setTimeout(function () { paintAll(id) }, 30);
    return '<div class="im-card" id="' + id + '" data-id="' + id + '"><div class="im-top"><span>✦ IMAGE</span><em class="im-meta">' + esc(STYLES[s.style][0]) + " · " + (s.out ? s.out[0] + "×" + s.out[1] : s.aspect) + '</em></div><div class="im-grid" id="' + id + '-g">' + ST[id].seeds.map(function (sd) { return cellHTML(id, sd, s) }).join("") + "</div>" +
      '<div class="im-tune"><div class="im-chips">' + chips(Object.keys(STYLES).map(function (k) { return [k, STYLES[k][0]] }), s.style, "style") + "</div>" +
      '<div class="im-chips">' + PRESETS.map(function (q) { return '<button type="button" class="' + (s.out && s.out[0] === q[3] && s.out[1] === q[4] ? "on" : "") + '" data-p="' + q[0] + '" onclick="PHR_IMG.fmt(this)">' + esc(q[1]) + "</button>" }).join("") + "</div>" +
      '<div class="im-chips">' + chips(Object.keys(RATIOS).map(function (k) { return [k, k] }), s.cw ? "" : s.aspect, "aspect") + '<span class="im-cu"><input type="number" inputmode="numeric" min="256" max="8192" placeholder="W" data-c="w" value="' + (s.out ? s.out[0] : "") + '"><b>×</b><input type="number" inputmode="numeric" min="256" max="8192" placeholder="H" data-c="h" value="' + (s.out ? s.out[1] : "") + '"><button type="button" onclick="PHR_IMG.custom(this)">Set</button></span></div>' +
      '<div class="im-chips">' + chips(Object.keys(MOODS).map(function (k) { return [k, MOODS[k][0]] }), s.mood, "mood") + '<button type="button" data-k="hd" class="' + (s.q ? "on" : "") + '" onclick="PHR_IMG.hd(this)">' + QN[s.q | 0].toUpperCase() + '</button></div>' +
      '<div class="im-chips"><em style="flex:none;align-self:center;font:600 11px ui-monospace,monospace;color:#9a8a5c;font-style:normal">Engine</em>' + chips(ENGINES, s.engine || "auto", "engine") + "</div>" +
      '<div class="im-chips im-ex"><em>Save as</em>' + [["auto", "Selected size"], ["orig", "Original"], ["x2", "×2"], ["4k", "4K"]].map(function (q) { return '<button type="button" data-ex="' + q[0] + '" class="' + (s.ex === q[0] ? "on" : "") + '" onclick="PHR_IMG.ex(this)">' + q[1] + "</button>" }).join("") + "</div></div>" +
      '<div class="im-acts"><button type="button" onclick="PHR_IMG.more(this)">↻ Variation</button><button type="button" onclick="PHR_IMG.save(this)">⇩ Save</button><button type="button" onclick="PHR_IMG.share(this)">⤴ Share</button><button type="button" class="im-dots" aria-label="More" onclick="PHR_IMG.tog(this,\'mo\')">⋯</button></div>' +
      '<div class="im-acts im-more2"><button type="button" onclick="PHR_IMG.edit(this)">✎ Edit prompt</button><button type="button" onclick="PHR_IMG.improve(this)">✦ Improve</button><button type="button" onclick="PHR_IMG.copy(this)">⧉ Copy prompt</button><button type="button" onclick="PHR_IMG.tog(this,\'tn\')">⚙ Size &amp; style</button></div>' +
      '<div class="im-edit" id="' + id + '-e"><textarea dir="auto" spellcheck="false">' + esc(s.prompt) + '</textarea><button type="button" onclick="PHR_IMG.apply(this)">Generate again</button> <button type="button" onclick="PHR_IMG.apply(this,1)" style="background:transparent;color:#E8C468;border:1px solid rgba(232,196,104,.5)">Tweak · keep look</button></div></div>';
  }
  function root(el) { return el.closest ? el.closest(".im-card") : null }
  function paintAll(id) {
    var card = D.getElementById(id), st = ST[id]; if (!card || !st) return;
    var cells = card.querySelectorAll(".im-cell");
    [].forEach.call(cells, function (c, i) { load(c, id, st.seeds[i] || st.seeds[0], 0) });
    var g = card.querySelector(".im-grid"); g.className = "im-grid" + (cells.length > 1 ? " two" : "");
    var m = card.querySelector(".im-meta"); if (m) m.textContent = STYLES[st.s.style][0] + " · " + (st.s.out ? st.s.out[0] + "×" + st.s.out[1] : st.s.aspect) + (st.s.q ? " · " + QN[st.s.q] : "");
  }
  /* reveal: scan line sweeps down over the aurora, the picture develops from coarse mosaic to sharp while the ring completes */
  function reveal(cell, img, ver, setP, stEl, done) {
    var lite = false; try { lite = D.body.classList.contains("lite") || (window.matchMedia && matchMedia("(prefers-reduced-motion:reduce)").matches) } catch (e) { }
    var W = cell.clientWidth, H = cell.clientHeight; if (lite || !W || !H || !img.naturalWidth) { setP(100); return done() }
    var sc = Math.min(1, 720 / Math.max(W, H)), cw = Math.round(W * sc), ch = Math.round(H * sc);
    var cv = D.createElement("canvas"); cv.className = "rvc"; cv.width = cw; cv.height = ch; var cx = cv.getContext("2d");
    var ln = D.createElement("div"); ln.className = "rvl"; cell.appendChild(cv); cell.appendChild(ln); cell.classList.add("rv");
    var ir = img.naturalWidth / img.naturalHeight, cr = cw / ch, sw, sh, sx, sy;
    if (ir > cr) { sh = img.naturalHeight; sw = sh * cr; sx = (img.naturalWidth - sw) / 2; sy = 0 } else { sw = img.naturalWidth; sh = sw / cr; sx = 0; sy = (img.naturalHeight - sh) / 2 }
    var tmp = D.createElement("canvas"), tx = tmp.getContext("2d"), BL = [48, 32, 22, 14, 9, 6, 4, 2, 1], SL = window.PHR_IMG_SLOW || 1, T_SCAN = 1000 * SL, T_DEV = 1500 * SL, T0 = performance.now(), last = -1;
    function draw(b) { if (b === last) return; last = b; if (b <= 1) { cx.imageSmoothingEnabled = true; cx.drawImage(img, sx, sy, sw, sh, 0, 0, cw, ch); return } var w = Math.max(2, Math.ceil(cw / b)), h = Math.max(2, Math.ceil(ch / b)); tmp.width = w; tmp.height = h; tx.imageSmoothingEnabled = true; tx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h); cx.imageSmoothingEnabled = false; cx.clearRect(0, 0, cw, ch); cx.drawImage(tmp, 0, 0, w, h, 0, 0, cw, ch) }
    stEl.textContent = "SCANNING…"; draw(BL[0]);
    function step(now) {
      if (cell._ver !== ver) { cv.remove(); ln.remove(); return }
      var t = now - T0, k = Math.min(1, t / T_SCAN), e = 1 - Math.pow(1 - k, 3), y = e * 100;
      cv.style.clipPath = "inset(0 0 " + (100 - y) + "% 0)"; ln.style.top = "calc(" + y + "% - 1px)"; ln.style.opacity = k >= 1 ? 0 : 1;
      var dv = Math.max(0, Math.min(1, (t - 450 * SL) / T_DEV)); draw(BL[Math.min(BL.length - 1, Math.floor(dv * BL.length))]);
      if (t > 450 * SL) stEl.textContent = "DEVELOPING…";
      setP(88 + 12 * Math.min(1, t / (T_SCAN + 450)));
      if (t < T_SCAN + T_DEV) return requestAnimationFrame(step);
      draw(1); setP(100); done(); setTimeout(function () { cv.remove(); ln.remove() }, 750)
    }
    requestAnimationFrame(step);
  }
/* Persistent image cache (IndexedDB): a picture that was already made is shown again instantly and never regenerated */
  var IDBH = null, IDBW = [];
  function idb(cb) {
    if (IDBH) return cb(IDBH); if (IDBH === false) return cb(null); IDBW.push(cb); if (IDBW.length > 1) return;
    function flush(v) { IDBH = v || false; var q = IDBW; IDBW = []; q.forEach(function (f) { f(v) }) }
    try { var rq = indexedDB.open("phr_img", 1); rq.onupgradeneeded = function () { rq.result.createObjectStore("i") }; rq.onsuccess = function () { flush(rq.result) }; rq.onerror = function () { flush(null) }; rq.onblocked = function () { flush(null) } } catch (e) { flush(null) }
  }
  function ckey(s, dim, seed) { var t = fullP(s) + "|" + (s.engine || "auto") + "|" + dim[0] + "x" + dim[1] + "|" + seed, h1 = 2166136261, h2 = 5381, i; for (i = 0; i < t.length; i++) { h1 ^= t.charCodeAt(i); h1 = Math.imul(h1, 16777619); h2 = (Math.imul(h2, 33) ^ t.charCodeAt(i)) | 0 } return "i" + (h1 >>> 0).toString(36) + (h2 >>> 0).toString(36) + t.length }
  function cget(k, cb) { idb(function (db) { if (!db) return cb(null); try { var r = db.transaction("i").objectStore("i").get(k); r.onsuccess = function () { var v = r.result; try { cb(v && v.ab ? new Blob([v.ab], { type: v.ty || "image/png" }) : v && v.b || null) } catch (e) { cb(null) } }; r.onerror = function () { cb(null) } } catch (e) { cb(null) } }) }
  function mark(k, on) { try { if (on) localStorage.setItem("phr_imd_" + k, "1"); else localStorage.removeItem("phr_imd_" + k) } catch (e) { } }
  function marked(k) { try { return !!localStorage.getItem("phr_imd_" + k) } catch (e) { return false } }
  function cput(k, bl) {
    var go = function (ab) {
      idb(function (db) {
        if (!db) return; try {
          var tx = db.transaction("i", "readwrite"), st = tx.objectStore("i"); st.put({ t: Date.now(), ab: ab, ty: bl.type }, k); tx.oncomplete = function () { mark(k, true) };
          var all = []; st.openCursor().onsuccess = function (e) { var c = e.target.result; if (c) { all.push([c.key, c.value && c.value.t || 0]); c.continue() } else if (all.length > 120) { all.sort(function (a, b) { return a[1] - b[1] }); all.slice(0, all.length - 100).forEach(function (a) { st.delete(a[0]); mark(a[0], false) }) } }
        } catch (e) { }
      });
    };
    try { if (bl.arrayBuffer) bl.arrayBuffer().then(go, function () { }); else { var fr = new FileReader(); fr.onload = function () { go(fr.result) }; fr.readAsArrayBuffer(bl) } } catch (e) { }
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist() } catch (e) { }
  }
  var INFL = {};
  function qlock() { try { return +localStorage.getItem("phr_imq") > Date.now() } catch (e) { return false } }
  function qset() { try { var d = new Date(); localStorage.setItem("phr_imq", String(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1, 0, 5))) } catch (e) { } }
  var QMSG = "DAILY IMAGE QUOTA USED UP · RESETS AT 03:30 TEHRAN · TAP TO RETRY";

  /* Quota screen: calm countdown ring + the pictures already made (replaces the old red text) */
  function qnext() { var d = new Date(); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1, 0, 0) }
  function qtime(ms) { if (ms < 0) ms = 0; var m = Math.ceil(ms / 60000), h = Math.floor(m / 60); m = m % 60; return (h < 10 ? "0" : "") + h + ":" + (m < 10 ? "0" : "") + m }
  function recent(n, cb) {
    idb(function (db) {
      if (!db) return cb([]); var out = [];
      try { var rq = db.transaction("i").objectStore("i").openCursor(); rq.onsuccess = function (e) { var c = e.target.result; if (c) { var v = c.value; if (v && v.ab) out.push([v.t || 0, v]); c.continue() } else { out.sort(function (a, b) { return b[0] - a[0] }); cb(out.slice(0, n).map(function (a) { try { return URL.createObjectURL(new Blob([a[1].ab], { type: a[1].ty || "image/png" })) } catch (x) { return null } }).filter(Boolean)) } }; rq.onerror = function () { cb([]) } } catch (e) { cb([]) }
    });
  }
  function erHTML(t, d, b) { return "<b>" + esc(t) + "</b><span>" + esc(d) + "</span><em>" + esc(b || "Try again") + "</em>" }
  function badHTML(msg) {
    msg = String(msg || "");
    if (/429/.test(msg)) return erHTML("Lots of requests right now", "Give it a moment, then try again.");
    if (/501/.test(msg)) return erHTML("Image creation isn't switched on", "The image service isn't enabled for this app yet.");
    if (/load failed|failed to fetch|networkerror|^network|abort/i.test(msg)) return erHTML("Couldn't reach the image server", "Check your connection or VPN. Nothing was used from your quota.");
    if (/HTTP 5\d\d/.test(msg)) return erHTML("The image server hit a problem", "That one's on our side. Try again in a minute.");
    return erHTML("Couldn't create this image", "Something went wrong while making it. Your prompt is kept.")
  }
  function quotaUI(cell, id, seed, prompt) {
    if (!D.getElementById("im-qcss")) { var sty = D.createElement("style"); sty.id = "im-qcss"; sty.textContent =
      ".im-cell.q{aspect-ratio:auto!important;height:auto!important;display:block;overflow:hidden}.im-cell.q>img,.im-cell.q>.sh,.im-cell.q>.aur,.im-cell.q>.st,.im-cell.q>.pc{display:none!important}" +
      ".imq{position:relative;padding:18px 14px 16px;text-align:center;font-family:Inter,-apple-system,sans-serif;color:#f4efe0;cursor:default;background:radial-gradient(120% 70% at 50% 0%,rgba(232,196,104,.16),transparent 65%)}" +
      ".imq .rg{width:132px;height:132px;position:relative;margin:2px auto 8px}.imq .rg svg{position:absolute;inset:0;transform:rotate(-90deg)}.imq .rg div{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center}" +
      ".imq .rg b{font:700 25px ui-monospace,monospace;letter-spacing:-.02em}.imq .rg small{font:600 9px ui-monospace,monospace;color:#8c7a3c;letter-spacing:.16em}" +
      ".imq h4{margin:0;font:600 17px/1.25 Inter,sans-serif;letter-spacing:-.01em}.imq p{margin:6px auto 0;max-width:30em;color:#a79f86;font-size:13px;line-height:1.5}" +
      ".imq .gh{display:flex;justify-content:space-between;align-items:center;margin:14px 2px 0;font:700 10px ui-monospace,monospace;letter-spacing:.14em;color:#8c7a3c}" +
      ".imq .gl{display:grid;grid-template-columns:repeat(3,1fr);gap:7px;margin-top:8px}.imq .gl img{position:static!important;inset:auto!important;opacity:1!important;height:auto!important;width:100%;aspect-ratio:1;object-fit:cover;border-radius:11px;border:1px solid rgba(232,196,104,.18);cursor:pointer;display:block}" +
      ".imq .bt{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:14px}.imq .bt button{border-radius:999px;padding:10px 17px;font:600 13.5px Inter,sans-serif;cursor:pointer;border:1px solid rgba(232,196,104,.35);background:none;color:#e8c468}.imq .bt button.g{background:linear-gradient(180deg,#f0d27a,#d9ab3c);color:#1a1405;border:0}";
      D.head.appendChild(sty) }
    cell.classList.remove("bad", "ok", "rv"); cell.classList.add("q"); var old = cell.querySelector(".imq"); if (old) old.remove();
    var el = D.createElement("div"); el.className = "imq";
    el.innerHTML = '<div class="rg"><svg viewBox="0 0 132 132"><circle cx="66" cy="66" r="58" fill="none" stroke="#2a2209" stroke-width="6"/><circle class="rp" cx="66" cy="66" r="58" fill="none" stroke="#e8c468" stroke-width="6" stroke-linecap="round" stroke-dasharray="364.4" stroke-dashoffset="0"/></svg><div><small>REFILLS IN</small><b class="rt">--:--</b><small>HOURS : MIN</small></div></div>' +
      '<h4>The image studio is resting</h4><p>Today\'s free image energy is used. It recharges at 03:30 Tehran time. Everything you made is still here.</p>' +
      '<div class="gh" style="display:none"><span>YOUR RECENT PICTURES</span></div><div class="gl"></div>' +
      '<div class="bt"><button type="button" class="g" data-q="cp">Copy prompt</button><button type="button" data-q="re">Try again</button></div>';
    cell.appendChild(el);
    var rt = el.querySelector(".rt"), rp = el.querySelector(".rp"), tm = setInterval(function () { if (!D.body.contains(el)) return clearInterval(tm); tick() }, 20000);
    function tick() { var left = qnext() - Date.now(); rt.textContent = qtime(left); rp.setAttribute("stroke-dashoffset", String(364.4 * (1 - Math.max(0, Math.min(1, left / 86400000))))) } tick();
    recent(3, function (u) { if (!u.length) return; el.querySelector(".gh").style.display = "flex"; var gl = el.querySelector(".gl"); u.forEach(function (x) { var im = D.createElement("img"); im.src = x; im.alt = ""; im.onclick = function (e) { e.stopPropagation(); if (typeof W.openLightbox === "function") W.openLightbox(x) }; gl.appendChild(im) }) });
    el.addEventListener("click", function (e) {
      e.stopPropagation(); var b = e.target.closest && e.target.closest("button"); if (!b) return;
      if (b.dataset.q === "cp") { try { navigator.clipboard.writeText(prompt || ""); b.textContent = "Copied ✓"; setTimeout(function () { b.textContent = "Copy prompt" }, 1600) } catch (x) { } }
      else { try { localStorage.removeItem("phr_imq") } catch (x) { } clearInterval(tm); el.remove(); cell.classList.remove("q"); load(cell, id, seed, 0, true) }
    });
  }
  function load(cell, id, seed, attempt, force) {
    var st = ST[id]; if (!st) return; persist(id);
    cell.classList.remove("ok", "bad", "rv", "q"); var oq = cell.querySelector(".imq"); if (oq) oq.remove(); cell.dataset.seed = seed; var oc = cell.querySelector("canvas.rvc"); if (oc) oc.remove(); var ol = cell.querySelector(".rvl"); if (ol) ol.remove();
    var old = cell.querySelector("img"); if (old) old.remove(); var og = cell.querySelector(".im-cf"); if (og) og.remove();
    cell.style.setProperty("--ar", AR(st.s)[0] + "/" + AR(st.s)[1]);
    var ver = (cell._ver = (cell._ver || 0) + 1), stEl = cell.querySelector(".st");
    stEl.textContent = attempt ? (attempt === 1 ? "Retrying…" : "One more try…") : "Preparing…";
    var pcEl = cell.querySelector(".pc span"), prEl = cell.querySelector(".pr"), t0 = performance.now(), pv = 0;
    function setP(v) { pv = v; if (pcEl) pcEl.textContent = Math.round(v) + "%"; if (prEl) prEl.setAttribute("stroke-dasharray", (v / 100 * 201) + " 201") }
    var pt = setInterval(function () { if (cell._ver !== ver || cell.classList.contains("rv")) return clearInterval(pt); var t = (performance.now() - t0) / 1000; setP(Math.min(88, 88 * (1 - Math.exp(-t / 9)))); if (t > 6) stEl.textContent = "Adding detail…" }, 120); setP(0);
    var img = new Image(); img.alt = st.s.prompt; img.decoding = "async";
    img.onload = function () { if (cell._ver !== ver) return; clearInterval(pt); if (cell._cached) { cell._cached = false; cell.classList.add("ok"); cell.dataset.url = img.src; return } reveal(cell, img, ver, setP, stEl, function () { if (cell._ver !== ver) return; cell.classList.add("ok"); cell.dataset.url = img.src }) };
    img.onerror = function () { fail("image could not be read", true) };
    cell.appendChild(img);
    /* Cloudflare Workers AI through our own Worker — the only image source (no third-party fallback, no watermark) */
    var base = (function () { try { return WORKER_BASE_URL } catch (e) { return "https://phraortes-api.esmaeilimatin20.workers.dev" } })();
    var qEff = Math.max(0, (st.s.q | 0) - attempt), s2 = attempt ? Object.assign({}, st.s, { q: qEff }) : st.s, ctl = new AbortController(), tm = setTimeout(function () { ctl.abort() }, qEff === 2 ? 120000 : 80000), dim = dims(s2), dim0 = dims(st.s);
    function fail(msg, retry, wait) {
      clearTimeout(tm); clearInterval(pt); if (cell._ver !== ver) return;
      try { console.warn("[img]", msg) } catch (e) { }
      if (/4006|daily free allocation|neuron/i.test(msg)) { retry = false; qset() }
      if (retry && attempt < 2) { stEl.textContent = wait ? "Busy · waiting…" : "Retrying…"; setTimeout(function () { if (cell._ver === ver) load(cell, id, seed, attempt + 1) }, wait || 2000); return }
      if (/4006|daily free allocation|neuron/i.test(msg)) { quotaUI(cell, id, seed, st.s.prompt); return }
      cell.classList.add("bad"); stEl.innerHTML = badHTML(msg);
    }
    var ck = ckey(st.s, dim0, seed);
    cget(ck, function (hit) {
      if (cell._ver !== ver) return;
      if (hit) { clearTimeout(tm); clearInterval(pt); cell._cached = true; img.src = URL.createObjectURL(hit); return }
      if (!force && st.passive) { clearTimeout(tm); clearInterval(pt); cell.classList.add("bad"); stEl.innerHTML = erHTML("Tap to create this picture again", "It was made earlier in this chat. Making it again uses a little of your daily quota.", "Create"); return }
      if (!force && marked(ck)) { clearTimeout(tm); clearInterval(pt); cell.classList.add("bad"); stEl.innerHTML = erHTML("This picture was cleared", "Your browser removed the saved copy. You can make it again.", "Create again"); return }
      if (!force && st.passive && qlock()) { clearTimeout(tm); clearInterval(pt); quotaUI(cell, id, seed, st.s.prompt); return }
      if (INFL[ck]) { INFL[ck].then(function (bl) { if (cell._ver === ver) { clearTimeout(tm); img.src = URL.createObjectURL(bl) } }, function () { if (cell._ver === ver) fail("network", false) }); return }
      var fp = fetch(base + "/api/img", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ prompt: fullP(s2), width: dim[0], height: dim[1], seed: seed, quality: QN[qEff].toLowerCase(), engine: st.s.engine || "auto" }), signal: ctl.signal })
      .then(function (res) { if (!res.ok) { return res.text().then(function (tx) { var d = ""; try { d = JSON.parse(tx).detail || "" } catch (x) { } var err = new Error("HTTP " + res.status); err.code = res.status; err.detail = d; throw err }) } return res.blob() })
      .then(function (bl) { clearTimeout(tm); if (!bl.size || bl.type.indexOf("image") !== 0) throw new Error("bad type"); cput(ck, bl); return bl });
      INFL[ck] = fp; fp.then(function (bl) { setTimeout(function () { delete INFL[ck] }, 4000); if (cell._ver === ver) img.src = URL.createObjectURL(bl) }, function () { delete INFL[ck] }).catch(function () { });
      fp
      .catch(function (e) { var c = e && e.code; fail(((e && e.message) || "network") + (e && e.detail ? " · " + e.detail : ""), c !== 501 && c !== 400, c === 429 ? 7000 : 0) });
    });
  }
  function cardOf(el) { var c = root(el); return c ? { c: c, id: c.dataset.id, st: ST[c.dataset.id] } : null }

/* Export at an exact pixel size: stepwise high-quality upscale (<=2x per pass), cover-crop, then unsharp mask */
  function exportBlob(url, s, cb) {
    var im = new Image(); im.onload = function () {
      var nw = im.naturalWidth, nh = im.naturalHeight, tw = nw, th = nh, ex = s.ex || "auto";
      if (ex === "x2") { tw = nw * 2; th = nh * 2 } else if (ex === "4k") { var L = Math.max(nw, nh); var f = 3840 / L; tw = Math.round(nw * f); th = Math.round(nh * f) } else if (ex === "auto" && s.out) { tw = s.out[0]; th = s.out[1] }
      if (tw * th > MAXPX) { var k = Math.sqrt(MAXPX / (tw * th)); tw = Math.floor(tw * k); th = Math.floor(th * k) }
      var tr = tw / th, sr = nw / nh, sx = 0, sy = 0, sw = nw, sh = nh;
      if (sr > tr) { sw = nh * tr; sx = (nw - sw) / 2 } else { sh = nw / tr; sy = (nh - sh) / 2 }
      if (tw === nw && th === nh && sx === 0 && sy === 0) return fin(null, nw, nh);
      var cur = D.createElement("canvas"); cur.width = Math.round(sw); cur.height = Math.round(sh); var cx = cur.getContext("2d"); cx.drawImage(im, sx, sy, sw, sh, 0, 0, cur.width, cur.height);
      var guard = 0; while ((cur.width < tw || cur.height < th) && guard++ < 6) {
        var nwid = Math.min(tw, Math.max(cur.width + 1, Math.round(cur.width * 2))), nhei = Math.min(th, Math.max(cur.height + 1, Math.round(cur.height * 2)));
        if (cur.width >= tw) nwid = tw; if (cur.height >= th) nhei = th;
        var c2 = D.createElement("canvas"); c2.width = nwid; c2.height = nhei; var x2 = c2.getContext("2d"); x2.imageSmoothingEnabled = true; x2.imageSmoothingQuality = "high"; x2.drawImage(cur, 0, 0, nwid, nhei); cur = c2;
      }
      if (cur.width > tw || cur.height > th) { var c3 = D.createElement("canvas"); c3.width = tw; c3.height = th; var x3 = c3.getContext("2d"); x3.imageSmoothingQuality = "high"; x3.drawImage(cur, 0, 0, tw, th); cur = c3 }
      var up = cur.width / Math.max(1, sw);
      try { sharpen(cur, up > 1.15 ? Math.min(0.9, 0.35 + (up - 1) * 0.28) : 0.25) } catch (e) { }
      fin(cur, cur.width, cur.height);
    };
    im.onerror = function () { cb(null) }; im.src = url;
    function fin(cv, w, h) {
      if (!cv) { fetch(url).then(function (r) { return r.blob() }).then(function (b) { cb(b, w, h) }).catch(function () { cb(null) }); return }
      var big = w * h > 6000000; cv.toBlob(function (b) { cb(b, w, h) }, big ? "image/jpeg" : "image/png", 0.96);
    }
  }
  function sharpen(cv, amt) { /* unsharp mask: original + amt*(original - blur) using a 3x3 box blur */
    var w = cv.width, h = cv.height, ctx = cv.getContext("2d"), src = ctx.getImageData(0, 0, w, h), d = src.data, o = new Uint8ClampedArray(d.length), x, y, c, i, sum;
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) { i = (y * w + x) * 4; for (c = 0; c < 3; c++) { sum = 0; var yy, xx; for (yy = -1; yy <= 1; yy++) { var py = y + yy; py = py < 0 ? 0 : py >= h ? h - 1 : py; for (xx = -1; xx <= 1; xx++) { var px = x + xx; px = px < 0 ? 0 : px >= w ? w - 1 : px; sum += d[(py * w + px) * 4 + c] } } o[i + c] = d[i + c] + amt * (d[i + c] - sum / 9) } o[i + 3] = d[i + 3] }
    src.data.set(o); ctx.putImageData(src, 0, 0);
  }
  function fname(s, w, h, blob) { return "phraortes-" + w + "x" + h + (blob && blob.type === "image/jpeg" ? ".jpg" : ".png") }


  /* ===== Image Studio (opened from the Tools menu): pick engine, style, size, quality, then the prompt ===== */
  var SS = { engine: "auto", style: "auto", fmt: "ig_post", q: 1, mood: "none", w: "", h: "" };
  function studioCSS() {
    if (D.getElementById("ims-css")) return; var st = D.createElement("style"); st.id = "ims-css";
    st.textContent = "#ims{position:fixed;inset:0;z-index:100000;display:flex;align-items:flex-end;justify-content:center;background:rgba(4,3,2,.62);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);animation:imsF .2s ease}@keyframes imsF{from{opacity:0}}#ims .sh{width:min(560px,100%);max-height:92vh;overflow:auto;border-radius:24px 24px 0 0;background:linear-gradient(180deg,#17130c,#0c0a07);border:1px solid rgba(232,196,104,.25);border-bottom:0;padding:16px 16px calc(18px + env(safe-area-inset-bottom));color:#f3e9cc;animation:imsU .32s cubic-bezier(.22,.9,.3,1)}@keyframes imsU{from{transform:translateY(40px);opacity:0}}#ims h3{margin:0 0 2px;font:700 18px system-ui;letter-spacing:.01em}#ims .sub{font:12px system-ui;color:#9a8a5c;margin-bottom:12px}#ims .x{position:absolute;right:14px;top:12px;width:34px;height:34px;border-radius:50%;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.06);color:#fff;font-size:16px}#ims .lb{margin:12px 0 6px;font:600 10.5px ui-monospace,monospace;letter-spacing:.14em;text-transform:uppercase;color:#9a8a5c}#ims .row{display:flex;gap:7px;flex-wrap:wrap}#ims .row button{border:1px solid rgba(232,196,104,.28);background:rgba(232,196,104,.07);color:#e8d9a8;border-radius:99px;padding:7px 12px;font:600 12.5px system-ui;-webkit-tap-highlight-color:transparent}#ims .row button.on{background:#E8C468;color:#1a1306;border-color:#E8C468}#ims .eng button{flex:1 1 45%;border-radius:14px;text-align:left;padding:9px 11px}#ims .eng small{display:block;font:400 10.5px system-ui;opacity:.75;margin-top:2px}#ims textarea{width:100%;box-sizing:border-box;min-height:92px;border-radius:14px;border:1px solid rgba(232,196,104,.3);background:rgba(0,0,0,.4);color:#fff;padding:11px 12px;font:15px/1.5 system-ui;resize:vertical}#ims .cu{display:flex;align-items:center;gap:6px;margin-top:8px}#ims .cu input{width:84px;box-sizing:border-box;border-radius:10px;border:1px solid rgba(232,196,104,.3);background:rgba(0,0,0,.4);color:#fff;padding:7px 9px;font:13px ui-monospace,monospace}#ims .go{margin-top:14px;width:100%;height:50px;border:0;border-radius:16px;background:linear-gradient(180deg,#f0d27a,#c99a2e);color:#1a1306;font:800 15px system-ui;letter-spacing:.02em;box-shadow:0 8px 24px rgba(201,154,46,.32)}#ims .hint{margin-top:8px;font:11.5px system-ui;color:#8c8266;text-align:center}";
    D.head.appendChild(st);
  }
  function studioHTML() {
    var P = function (a, cur, k) { return a.map(function (x) { return '<button type="button" data-k="' + k + '" data-v="' + esc(x[0]) + '" class="' + (String(x[0]) === String(cur) ? "on" : "") + '">' + esc(x[1]) + "</button>" }).join("") };
    var eng = [["auto", "Auto", "Best available, falls back automatically"], ["phoenix", "Phoenix", "Highest quality, best prompt following"], ["lucid", "Lucid Origin", "Photorealistic, natural look"], ["flux", "FLUX Schnell", "Fastest, uses the least quota"]];
    return '<div class="sh"><button class="x" data-a="close">✕</button><h3>✦ Image Studio</h3><div class="sub">Choose the engine and settings, then describe the picture.</div>' +
      '<div class="lb">Engine</div><div class="row eng">' + eng.map(function (e) { return '<button type="button" data-k="engine" data-v="' + e[0] + '" class="' + (SS.engine === e[0] ? "on" : "") + '">' + e[1] + "<small>" + e[2] + "</small></button>" }).join("") + "</div>" +
      '<div class="lb">Style</div><div class="row">' + P(Object.keys(STYLES).map(function (k) { return [k, STYLES[k][0]] }), SS.style, "style") + "</div>" +
      '<div class="lb">Format</div><div class="row">' + P(PRESETS.map(function (q) { return [q[0], q[1] + " " + q[3] + "×" + q[4]] }).concat([["custom", "Custom"]]), SS.fmt, "fmt") + '</div><div class="cu" ' + (SS.fmt === "custom" ? "" : 'hidden') + '><input type="number" inputmode="numeric" placeholder="Width" data-i="w" value="' + esc(SS.w) + '"><b>×</b><input type="number" inputmode="numeric" placeholder="Height" data-i="h" value="' + esc(SS.h) + '"></div>' +
      '<div class="lb">Quality</div><div class="row">' + P([[0, "Standard"], [1, "HD"], [2, "Ultra"]], SS.q, "q") + "</div>" +
      '<div class="lb">Mood</div><div class="row">' + P(Object.keys(MOODS).map(function (k) { return [k, MOODS[k][0]] }), SS.mood, "mood") + "</div>" +
      '<div class="lb">Prompt</div><textarea dir="auto" placeholder="Describe the image… (any language)"></textarea>' +
      '<button type="button" class="go" data-a="go">✦ Create image</button><div class="hint">Higher quality and bigger sizes use more of the daily image quota. Pictures you already made are saved and never regenerated.</div></div>';
  }
  function openStudio() {
    css(); studioCSS(); var old = D.getElementById("ims"); if (old) old.remove();
    var el = D.createElement("div"); el.id = "ims"; el.innerHTML = studioHTML(); D.body.appendChild(el);
    var ta = el.querySelector("textarea");
    el.addEventListener("click", function (e) {
      if (e.target === el) { el.remove(); return }
      var b = e.target.closest("button"); if (!b) return;
      if (b.dataset.a === "close") { el.remove(); return }
      if (b.dataset.k) { SS[b.dataset.k] = b.dataset.k === "q" ? +b.dataset.v : b.dataset.v; [].forEach.call(b.parentNode.querySelectorAll("button"), function (x) { x.classList.toggle("on", x === b) }); if (b.dataset.k === "fmt") { var cu = el.querySelector(".cu"); if (cu) cu.hidden = SS.fmt !== "custom" } return }
      if (b.dataset.a === "go") {
        var txt = ta.value.trim(); if (!txt) { ta.focus(); return }
        var wi = el.querySelector('[data-i="w"]'), hi = el.querySelector('[data-i="h"]'); SS.w = wi ? wi.value : SS.w; SS.h = hi ? hi.value : SS.h;
        var spec = { prompt: txt, style: SS.style, quality: QN[SS.q].toLowerCase(), mood: SS.mood, engine: SS.engine };
        if (SS.fmt === "custom") { var cw = Math.round(+SS.w), ch = Math.round(+SS.h); if (!(cw >= 256 && ch >= 256)) { toast("Enter width and height (256–8192)"); return } spec.size = cw + "x" + ch }
        else PRESETS.some(function (q) { if (q[0] === SS.fmt) { spec.size = q[3] + "x" + q[4]; return true } });
        W.__phrImgSpec = spec; el.remove();
        var inp = D.getElementById("ui");
        if (inp && typeof W.send === "function") { inp.value = "/imagine " + txt; try { inp.dispatchEvent(new Event("input", { bubbles: true })) } catch (x) { } W.send() }
      }
    });
  }
  var API = {
    openStudio: openStudio,
    html: html,
    pick: function (b) {
      var o = cardOf(b); if (!o || !o.st) return; var k = b.dataset.k, v = b.dataset.v;
      o.st.s[k] = v; if (k === "aspect") { o.st.s.cw = o.st.s.ch = 0; o.st.s.out = null; [].forEach.call(o.c.querySelectorAll("[data-p]"), function (x) { x.classList.remove("on") }) } [].forEach.call(b.parentNode.children, function (x) { x.classList.toggle("on", x === b) });
      paintAll(o.id);
    },
    more: function (b) {
      var o = cardOf(b); if (!o || !o.st) return;
      if (o.st.seeds.length >= 4) { o.st.seeds = [o.st.seeds[0]]; o.c.querySelector(".im-grid").innerHTML = cellHTML(o.id, o.st.seeds[0], o.st.s) }
      var seed = Math.floor(Math.random() * 99998) + 1; o.st.seeds.push(seed);
      var g = o.c.querySelector(".im-grid"); g.insertAdjacentHTML("beforeend", cellHTML(o.id, seed, o.st.s));
      g.className = "im-grid two"; load(g.lastElementChild, o.id, seed, 0);
    },
    edit: function (b) { var o = cardOf(b); if (!o) return; var e = D.getElementById(o.id + "-e"); e.classList.toggle("on"); if (e.classList.contains("on")) { var t = e.querySelector("textarea"); setTimeout(function () { try { t.focus() } catch (x) { } }, 60) } },
    apply: function (b, keep) { var o = cardOf(b); if (!o || !o.st) return; var t = o.c.querySelector(".im-edit textarea").value.trim(); if (!t) return; o.st.s.prompt = t.slice(0, 900); if (!keep) o.st.seeds = [Math.floor(Math.random() * 99998) + 1]; else o.st.seeds = [o.st.seeds[0]]; o.c.querySelector(".im-grid").innerHTML = cellHTML(o.id, o.st.seeds[0], o.st.s); o.c.querySelector(".im-edit").classList.remove("on"); paintAll(o.id) },
    copy: function (b) { var o = cardOf(b); if (!o || !o.st) return; var t = fullP(o.st.s); try { navigator.clipboard.writeText(t); toast("Prompt copied") } catch (e) { toast("Couldn't copy") } },
    hd: function (b) { var o = cardOf(b); if (!o || !o.st) return; o.st.s.q = ((o.st.s.q | 0) + 1) % 3; b.textContent = QN[o.st.s.q].toUpperCase(); b.classList.toggle("on", o.st.s.q > 0); paintAll(o.id) },
    fmt: function (b) { var o = cardOf(b); if (!o || !o.st) return; PRESETS.some(function (q) { if (q[0] === b.dataset.p) { var s = o.st.s; s.aspect = q[2]; s.cw = s.ch = 0; s.out = [q[3], q[4]]; return true } }); [].forEach.call(o.c.querySelectorAll("[data-p]"), function (x) { x.classList.toggle("on", x === b) }); [].forEach.call(o.c.querySelectorAll('[data-k="aspect"]'), function (x) { x.classList.toggle("on", x.dataset.v === o.st.s.aspect) }); var w = o.c.querySelector('[data-c="w"]'), h = o.c.querySelector('[data-c="h"]'); if (w) w.value = o.st.s.out[0]; if (h) h.value = o.st.s.out[1]; paintAll(o.id) },
    custom: function (b) { var o = cardOf(b); if (!o || !o.st) return; var w = Math.round(+o.c.querySelector('[data-c="w"]').value), h = Math.round(+o.c.querySelector('[data-c="h"]').value); if (!(w >= 256 && h >= 256)) { toast("Enter width and height (256–8192)"); return } w = Math.min(8192, w); h = Math.min(8192, h); var s = o.st.s; s.cw = w; s.ch = h; s.out = [w, h]; [].forEach.call(o.c.querySelectorAll("[data-p],[data-k=aspect]"), function (x) { x.classList.remove("on") }); paintAll(o.id) },
    ex: function (b) { var o = cardOf(b); if (!o || !o.st) return; o.st.s.ex = b.dataset.ex; [].forEach.call(b.parentNode.querySelectorAll("button"), function (x) { x.classList.toggle("on", x === b) }) },
    improve: function (b) {
      var o = cardOf(b); if (!o || !o.st || typeof W.fetchAI !== "function") return; var old = b.textContent; if (b._busy) return; b._busy = 1; b.textContent = "✦ …";
      var sys = "You are an expert image prompt engineer. Rewrite the user's image prompt into one richer ENGLISH prompt of 50-90 words: precise subject, setting, composition and camera angle, lighting, materials, color palette, mood, medium. Keep the original idea. No text-in-image, no quotes, no preamble. Reply with ONLY the prompt.";
      W.fetchAI([{ role: "system", content: sys }, { role: "user", content: o.st.s.prompt }], false, false).then(function (r) {
        var t = String(r || "").replace(/^["'\s]+|["'\s]+$/g, "").replace(/^prompt\s*:\s*/i, "").slice(0, 900); if (t.length < 12) throw 0;
        o.st.s.prompt = t; o.c.querySelector(".im-edit textarea").value = t; o.st.seeds = [Math.floor(Math.random() * 99998) + 1]; o.c.querySelector(".im-grid").innerHTML = cellHTML(o.id, o.st.seeds[0], o.st.s); paintAll(o.id);
      }).catch(function () { toast("Couldn't improve the prompt") }).then(function () { b._busy = 0; b.textContent = old });
    },
    share: function (b) {
      var o = cardOf(b); if (!o) return; var cell = o.c.querySelector(".im-cell.ok"); if (!cell) { toast("Wait for the image first"); return }
      toast("Preparing…");
      exportBlob(cell.dataset.url, o.st.s, function (bl, w, h) {
        if (!bl) { API.save(b); return }
        var f = new File([bl], fname(o.st.s, w, h, bl), { type: bl.type || "image/png" });
        if (navigator.canShare && navigator.canShare({ files: [f] })) navigator.share({ files: [f], text: o.st.s.prompt.slice(0, 120) }).catch(function (e) { if (!(e && e.name === "AbortError")) API.save(b) });
        else API.save(b);
      });
    },
    tog: function (b, c) { var r = root(b); if (r) r.classList.toggle(c) },
    zoom: function (cell) { if (cell.classList.contains("bad")) { var c0 = root(cell); if (c0) load(cell, c0.dataset.id, +cell.dataset.seed, 0, true); return } var u = cell.dataset.url; if (u && typeof W.openLightbox === "function") W.openLightbox(u) },
    save: function (b) {
      var o = cardOf(b); if (!o) return; var cell = o.c.querySelector(".im-cell.ok"); if (!cell) { toast("Wait for the image first"); return }
      var u = cell.dataset.url; toast("Preparing full-size image…");
      exportBlob(u, o.st.s, function (bl, w, h) {
        if (!bl) { if (typeof W.openLightbox === "function") W.openLightbox(u); toast("Press and hold the image to save it"); return }
        var a = D.createElement("a"); a.href = URL.createObjectURL(bl); a.download = fname(o.st.s, w, h, bl); D.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href) }, 6000);
        toast("Saved · " + w + "×" + h);
      });
    },
    /* /imagine <text>: no AI round trip */
    direct: function (aiId, chat, dispHtml, txt, idx) {
      if (W.__phrImgSpec) { var sp0 = W.__phrImgSpec; W.__phrImgSpec = null; var f0 = "```imagine\n" + JSON.stringify(sp0) + "\n```"; try { finishTurn(aiId, renderMD(f0), f0, chat, dispHtml, txt, idx) } catch (e) { } return }
      var raw = String(txt || "").replace(/^\/imagine\s*/i, "").trim() || "a futuristic city at dusk, glowing neon, cinematic";
      function go(spec) {
        var fence = "```imagine\n" + JSON.stringify(spec) + "\n```";
        try { finishTurn(aiId, renderMD(fence), fence, chat, dispHtml, txt, idx) } catch (e) { if (typeof W.animImgLoader === "function") W.animImgLoader(aiId, chat, dispHtml, txt, idx) }
      }
      function quick() {
        var style = "auto", aspect = "1:1", L = raw.toLowerCase();
        var sm = { photo: /\b(photo|photograph|realistic)\b|واقعی|عکاسی/, cinematic: /\bcinematic\b|سینمایی/, anime: /\banime\b|انیمه/, "3d": /\b3d\b|سه بعدی|سه‌بعدی/, watercolor: /\bwatercolou?r\b|آبرنگ/, logo: /\blogo\b|لوگو/, pixel: /\bpixel/, sketch: /\bsketch\b|طراحی با مداد/, illustration: /\billustration\b|ایلاستریشن/ };
        Object.keys(sm).some(function (k) { if (sm[k].test(L)) { style = k; return true } });
        var aspect = /\b(wide|landscape|16:9)\b|عریض/.test(L) ? "16:9" : /\b(story|vertical|9:16|phone wallpaper)\b|استوری|ریلز|والپیپر/.test(L) ? "9:16" : /\b(portrait|4:5|poster|instagram)\b|پوستر|پست اینستا/.test(L) ? "4:5" : "1:1";
        return { prompt: raw, style: style, aspect: aspect, quality: /ultra|اولترا|4k|فوق/i.test(L) ? "ultra" : "hd" };
      }
      /* Non-English or short requests are rewritten into a rich English prompt first (never a refusal: it is only a prompt for an image generator) */
      if (typeof W.fetchAI !== "function") return go(quick());
      var el = D.getElementById(aiId); if (el) el.innerHTML = '<div class="dynamic-loader"><div class="dot-matrix"><span></span><span></span><span></span></div></div>';
      var sys = "You convert the user's request into a text-to-image prompt for an image generator. This is NOT a conversation: never refuse, never explain, never mention being an AI. Words like 'photo', 'photograph' or 'professional photographer' simply mean photorealistic style. Reply with ONLY one JSON object: {\"prompt\":\"<rich ENGLISH prompt, 50-90 words: subject, setting, composition, camera/lens or medium, lighting, colours, mood, fine details; no text inside the image unless asked>\",\"style\":\"auto|photo|cinematic|anime|3d|illustration|watercolor|logo|pixel|sketch|neon|oil|iso|product|fantasy|clay|minimal\",\"aspect\":\"1:1|4:5|3:2|16:9|9:16|2:3|21:9\",\"format\":\"\" or one of ig_post|ig_sq|story|youtube|pinterest|wallpaper|4k|a4 when the user names a platform,\"size\":\"WxH only if the user states exact pixels\",\"quality\":\"standard|hd|ultra\"}. Use style photo for realistic photos, quality hd for wallpapers, posters and anything for publishing (ultra only if the user asks for it).";
      var done = false, tm = setTimeout(function () { if (!done) { done = true; go(quick()) } }, 25000);
      W.fetchAI([{ role: "system", content: sys }, { role: "user", content: raw.slice(0, 1500) }], false, false).then(function (r) {
        if (done) return; done = true; clearTimeout(tm);
        var m = String(r || "").match(/\{[\s\S]*\}/), j = null; try { j = JSON.parse(m && m[0]) } catch (e) { }
        if (j && typeof j.prompt === "string" && j.prompt.length > 15 && !/can't|cannot|I'm sorry|as an AI/i.test(j.prompt.slice(0, 80))) go(j); else go(quick());
      }).catch(function () { if (done) return; done = true; clearTimeout(tm); go(quick()) });
    },
    prompt: function () {
      return "\n\nIMAGE CREATION: you CAN create images. When the user asks you to make, generate, draw (as a picture), design or illustrate an image, photo, poster, wallpaper, avatar, logo or artwork, reply with one short friendly line in THEIR language, then exactly one fenced block: ```imagine\n{\"prompt\":\"<rich ENGLISH description: subject, setting, composition, lighting, mood, lens/medium, colours, details; 40-90 words; no text inside the image unless asked>\",\"style\":\"auto|photo|cinematic|anime|3d|illustration|watercolor|logo|pixel|sketch|neon|oil|iso|product|fantasy|clay|minimal\",\"aspect\":\"1:1|4:5|3:2|16:9|9:16|2:3|21:9\",\"format\":\"optional: ig_post|ig_sq|story|youtube|pinterest|wallpaper|4k|a4\",\"size\":\"optional exact pixels like 1080x1350 when the user states a size\",\"quality\":\"standard|hd|ultra\",\"mood\":\"none|golden|moody|soft|night|dream|bold\"}\n```. Pick the style and aspect that fit the request (wallpaper for phone = 9:16, banner = 16:9, avatar = 1:1). For Instagram: post = format ig_post, story/reel = story; if the user states a size or resolution, put it in size; for posters, wallpapers or anything for publishing use quality hd (ultra only if the user asks). Always translate the idea to English in the prompt, whatever language the user wrote. This OVERRIDES any rule about SVG: whenever the user asks you to draw, paint, illustrate, sketch or render a subject (a house, animal, person, character, scene, object, art, \"نقاشی\"), produce this image block, never SVG and never a childish drawing. For draw/paint requests choose style 3d (or cinematic/photo/illustration when the user implies it) and write a premium prompt: precise subject, materials, camera angle, professional lighting, depth, background, colour palette, \"ultra detailed, sharp focus, 4k\". Never say you cannot create images. For a logo or flat vector, use style logo. Do not describe the picture again after the block.";
    }
  };
  function toast(t) { try { if (typeof W.showToast === "function") W.showToast(t, "info") } catch (e) { } }
  W.PHR_IMG = API;

  /* teach the model about the fence (rides on the agent prompt) */
  function install() {
    var A = W.PHR_AGENT; if (!A || A.__img) return false; A.__img = true;
    var oP = A.prompt; A.prompt = function (t) { return oP(t) + API.prompt() };
    return true;
  }
  (function wait(n) { if (!install() && n < 120) setTimeout(function () { wait(n + 1) }, 150) })(0);
})();
