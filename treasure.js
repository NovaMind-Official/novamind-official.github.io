/* Phraortes — Treasure Hunt (treasure.js)
   The game gives a riddle, you find the thing at home and show it to the camera, the AI checks it.
   A photo is sent to the AI only when the player taps "Check". Public: window.openTreasure(), window.PHR_TREASURE */
(function () {
  "use strict";
  var W = window, D = document;
  if (W.PHR_TREASURE) return;
  var ov, stream, run = 0, S = null;

  // [answer the AI checks, fa name, en riddle, fa riddle, en hint, fa hint]
  var BANK = [
    ["spoon", "قاشق", "I go to your mouth many times a day but never eat.", "روزی چند بار تا دهانت می‌آیم ولی خودم چیزی نمی‌خورم.", "Look in the kitchen.", "در آشپزخانه بگرد."],
    ["key", "کلید", "Small and toothy. Without me you stay outside.", "کوچکم و دندانه دارم. بدون من پشت در می‌مانی.", "Near the door.", "نزدیک در خانه."],
    ["book", "کتاب", "I have many leaves but I am not a tree.", "برگ زیاد دارم ولی درخت نیستم.", "Look on a shelf.", "روی قفسه را ببین."],
    ["clock or watch", "ساعت", "I have hands but cannot clap.", "عقربه دارم و همیشه می‌دوم، ولی از جایم تکان نمی‌خورم.", "It tells you when.", "وقت را به تو می‌گوید."],
    ["mirror", "آینه", "Look at me and you will find yourself.", "هر کس به من نگاه کند خودش را می‌بیند.", "Often in the bathroom.", "معمولاً در سرویس بهداشتی است."],
    ["shoe", "کفش", "We walk all day and sleep by the door.", "همه‌ی روز راه می‌روم و شب کنار در می‌خوابم.", "It has a twin.", "یک جفت دارد."],
    ["toothbrush", "مسواک", "I bathe your little white soldiers.", "هر شب سربازهای سفید دهانت را می‌شویم.", "Bathroom.", "کنار روشویی."],
    ["cup or glass", "لیوان", "Empty I wait, full I visit your lips.", "خالی که باشم منتظرم، پر که شوم لب‌هایت را می‌بوسم.", "You drink from it.", "از آن می‌نوشی."],
    ["pair of scissors", "قیچی", "Two legs that meet only to cut.", "دو تیغه‌ام که وقتی به هم می‌رسند، چیزی دو تکه می‌شود.", "Check a drawer.", "کشوها را بگرد."],
    ["plant or flower", "گیاه یا گل", "I drink without a mouth and grow without legs.", "دهان ندارم ولی آب می‌خورم و قد می‌کشم.", "Near a window.", "کنار پنجره."],
    ["pillow", "بالش", "I hear all your dreams and tell no one.", "همه‌ی خواب‌هایت را می‌شنوم و به کسی نمی‌گویم.", "Bedroom.", "اتاق خواب."],
    ["comb or hairbrush", "شانه", "I have many teeth and tidy your head.", "دندان زیاد دارم و سرت را مرتب می‌کنم.", "Near a mirror.", "نزدیک آینه."],
    ["pen or pencil", "خودکار یا مداد", "I talk on paper without a voice.", "صدا ندارم ولی روی کاغذ حرف می‌زنم.", "On a desk.", "روی میز."],
    ["remote control", "کنترل تلویزیون", "Everyone searches for me on the sofa.", "همه روی مبل دنبالم می‌گردند.", "Between the cushions.", "لای کوسن‌ها."],
    ["fruit", "میوه", "I wear a coat you peel before the sweet part.", "از باغ آمده‌ام، رنگی و آبدارم.", "Fridge or table.", "یخچال یا روی میز."]
  ];

  var CSS = "#phr-th{position:fixed;inset:0;z-index:99980;background:#071a17;color:#f5f1e6;font:15px/1.5 -apple-system,system-ui,'Vazirmatn',sans-serif;overflow:auto;-webkit-user-select:none;user-select:none}" +
    "#phr-th button{font:600 15px -apple-system,system-ui,'Vazirmatn',sans-serif;border:0;border-radius:99px;padding:13px 20px;background:rgba(255,255,255,.12);color:inherit;cursor:pointer}#phr-th button:active{transform:scale(.96)}#phr-th button.go{background:#ffd56a;color:#20160a}#phr-th button:disabled{opacity:.45}" +
    "#phr-th .x{position:fixed;z-index:4;top:calc(env(safe-area-inset-top) + 12px);right:14px;width:40px;height:40px;padding:0}" +
    "#phr-th .w{max-width:460px;min-height:100%;margin:auto;box-sizing:border-box;display:flex;flex-direction:column;gap:12px;padding:calc(env(safe-area-inset-top) + 62px) 18px calc(env(safe-area-inset-bottom) + 18px)}" +
    "#phr-th .c{justify-content:center;text-align:center}#phr-th h2{margin:0;font:700 32px/1.25 'Playfair Display','Vazirmatn',serif}#phr-th .dim{opacity:.65;margin:0}" +
    "#phr-th .top{display:flex;justify-content:space-between;font-weight:700;font-variant-numeric:tabular-nums}" +
    "#phr-th .rd{background:linear-gradient(160deg,#fbf0d2,#ecd9a8);color:#2b1d08;border-radius:22px;padding:20px;text-align:center;font:700 19px/1.7 Georgia,'Vazirmatn',serif;unicode-bidi:plaintext}" +
    "#phr-th .cam{position:relative;flex:1;min-height:240px;border-radius:22px;overflow:hidden;background:#000}#phr-th video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}" +
    "#phr-th .msg{min-height:22px;text-align:center;unicode-bidi:plaintext}#phr-th .row{display:flex;gap:8px;justify-content:center}#phr-th .row .go{flex:1}#phr-th .big{font-size:64px}";

  function el(tag, cls, text) { var e = D.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e }
  function btn(label, cls, fn) { var b = el("button", cls, label); b.type = "button"; b.onclick = fn; return b }
  function t(fa, en) { return S.lang === "fa" ? fa : en }
  function hap() { try { W.haptic && W.haptic("light") } catch (e) { } }
  function stopCam() { if (stream) stream.getTracks().forEach(function (x) { x.stop() }); stream = null }
  function screen(cls) {
    ov.textContent = ""; var x = btn("✕", "x", close); x.setAttribute("aria-label", "Close"); ov.appendChild(x);
    var w = el("div", "w " + (cls || "")); w.dir = S.lang === "fa" ? "rtl" : "ltr"; ov.appendChild(w); return w;
  }

  function home() {
    stopCam(); if (S) clearInterval(S.tick);
    var w = screen("c");
    w.appendChild(el("div", "big", "🗺️"));
    w.appendChild(el("h2", "", t("شکار گنج در خانه", "Treasure Hunt at home")));
    w.appendChild(el("p", "dim", t("۵ معما. جواب هر کدام یک وسیله در خانه است. پیدایش کن و جلوی دوربین بگیر.", "5 riddles. Each answer is something at home. Find it and show it to the camera.")));
    w.appendChild(btn(t("شروع بازی", "Start the hunt"), "go", start));
    w.appendChild(btn(S.lang === "fa" ? "English" : "فارسی", "", function () { S.lang = S.lang === "fa" ? "en" : "fa"; home() }));
    var best = null; try { best = +localStorage.getItem("phr_th_best") || null } catch (e) { }
    if (best) w.appendChild(el("p", "dim", t("رکورد تو: ", "Your best: ") + best));
    w.appendChild(el("p", "dim", t("عکس فقط وقتی «بررسی» را بزنی برای هوش مصنوعی فرستاده می‌شود.", "A photo is sent to the AI only when you tap Check.")));
  }
  function start() {
    var pool = BANK.slice(), pick = [];
    while (pick.length < 5) pick.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    S.pick = pick; S.i = 0; S.score = 0; S.found = 0; S.t0 = Date.now(); round();
  }
  async function round() {
    var w = screen(), q = S.pick[S.i], me = run; S.hinted = false; S.busy = false;
    var top = el("div", "top"); top.appendChild(el("span", "", t("معمای ", "Riddle ") + (S.i + 1) + " / 5")); var clock = el("span"); top.appendChild(clock); top.appendChild(el("span", "", "★ " + S.score)); w.appendChild(top);
    clearInterval(S.tick); var tick = function () { var s = Math.floor((Date.now() - S.t0) / 1000); clock.textContent = Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0") }; tick(); S.tick = setInterval(tick, 1000);
    w.appendChild(el("div", "rd", S.lang === "fa" ? q[3] : q[2]));
    var cam = el("div", "cam"), v = el("video"); v.muted = true; v.autoplay = true; v.setAttribute("playsinline", ""); cam.appendChild(v); w.appendChild(cam);
    var msg = el("div", "msg", ""); w.appendChild(msg);
    var row = el("div", "row"), check = btn(t("📸 بررسی", "📸 Check"), "go", function () { verify(v, msg, check) });
    row.appendChild(check);
    row.appendChild(btn(t("راهنما", "Hint"), "", function () { S.hinted = true; msg.textContent = "💡 " + (S.lang === "fa" ? q[5] : q[4]) }));
    row.appendChild(btn(t("بعدی", "Skip"), "", next));
    w.appendChild(row);
    try {
      if (!stream || !stream.active) {
        var s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
        if (me !== run) return void s.getTracks().forEach(function (x) { x.stop() });
        stream = s;
      }
      v.srcObject = stream; await v.play().catch(function () { });
    } catch (e) { msg.textContent = t("دسترسی دوربین لازم است.", "Camera access is needed to play."); check.disabled = true }
  }
  function next() { hap(); S.i++; if (S.i >= S.pick.length) return finish(); round() }

  async function judge(item, image) {
    var messages = [{ role: "user", content: [{ type: "text", text: "Treasure hunt game. Does this photo clearly show a " + item + " as a real physical object? Reply with exactly one word first: YES or NO. Then, after a dash, say in at most 6 words what you see." }, { type: "image_url", image_url: { url: image } }] }];
    var models = ["google/gemma-4-31b-it:free", "google/gemma-4-26b-a4b-it:free", "nvidia/nemotron-3.5-super-vl:free", "openrouter/free"];
    for (var i = 0; i < models.length; i++) {
      try {
        var ctl = new AbortController(), to = setTimeout(function () { ctl.abort() }, 25000);
        var head = { "Content-Type": "application/json" }; try { Object.assign(head, licenseAuthHeader()) } catch (e) { }
        var r = await fetch(OR_GATEWAY_URL, { method: "POST", headers: head, signal: ctl.signal, body: JSON.stringify({ model: models[i], messages: messages }) });
        var d = await r.json(); clearTimeout(to);
        var out = String((d && d.choices && d.choices[0].message.content) || "").replace(/<think>[\s\S]*?<\/think>/g, "");
        var m = /\b(YES|NO)\b/i.exec(out);
        if (m) return { ok: m[1].toUpperCase() === "YES", seen: out.slice(m.index + m[1].length).replace(/^[\s\-—:.,*]+/, "").slice(0, 60) };
      } catch (e) { }
    }
    return null;
  }
  async function verify(v, msg, check) {
    if (S.busy || !v.videoWidth) return; S.busy = true; check.disabled = true; hap();
    var k = Math.min(1, 640 / Math.max(v.videoWidth, v.videoHeight)), c = D.createElement("canvas"); c.width = v.videoWidth * k; c.height = v.videoHeight * k; c.getContext("2d").drawImage(v, 0, 0, c.width, c.height);
    msg.textContent = t("دارم نگاه می‌کنم…", "Looking…");
    var q = S.pick[S.i], me = run, i = S.i, res = await judge(q[0], c.toDataURL("image/jpeg", .8));
    if (me !== run || S.i !== i || !msg.isConnected) return;
    S.busy = false; check.disabled = false;
    if (!res) { msg.textContent = t("نتوانستم بررسی کنم. دوباره بزن.", "I couldn't check that. Try again."); return }
    if (!res.ok) { msg.textContent = "❌ " + t("هنوز نه! ", "Not yet! ") + res.seen; return }
    var pts = S.hinted ? 60 : 100; S.score += pts; S.found++; check.disabled = true; S.busy = true;
    msg.textContent = "✅ " + t("آفرین! " + q[1] + " بود. +", "Yes! It was a " + q[0] + ". +") + pts;
    try { W.haptic && W.haptic("success") } catch (e) { }
    setTimeout(function () { if (me === run && S.i === i && msg.isConnected) next() }, 1700);
  }
  function finish() {
    clearInterval(S.tick); stopCam();
    var secs = Math.floor((Date.now() - S.t0) / 1000), total = S.score + (S.found === 5 ? Math.max(0, 300 - secs) : 0);
    try { if (total > (+localStorage.getItem("phr_th_best") || 0)) localStorage.setItem("phr_th_best", total) } catch (e) { }
    var w = screen("c");
    w.appendChild(el("div", "big", S.found >= 4 ? "🏆" : S.found >= 2 ? "🎉" : "🧭"));
    w.appendChild(el("h2", "", t(S.found.toLocaleString("fa-IR") + " گنج از ۵ پیدا شد", S.found + " of 5 treasures")));
    w.appendChild(el("p", "", t("امتیاز: ", "Score: ") + total + "  ·  " + Math.floor(secs / 60) + ":" + String(secs % 60).padStart(2, "0")));
    w.appendChild(btn(t("دوباره", "Play again"), "go", start)); w.appendChild(btn(t("خانه", "Home"), "", home));
  }
  function close() { run++; stopCam(); if (S) clearInterval(S.tick); if (ov) ov.remove(); ov = null; S = null }
  function open() {
    close();
    if (!D.getElementById("phr-th-css")) { var s = el("style"); s.id = "phr-th-css"; s.textContent = CSS; D.head.appendChild(s) }
    try { W.closeAllDropMenus && W.closeAllDropMenus() } catch (e) { }
    ov = el("div"); ov.id = "phr-th"; ov.setAttribute("role", "dialog"); D.body.appendChild(ov);
    S = { lang: "fa" }; home();
  }
  W.openTreasure = open;
  W.PHR_TREASURE = { open: open, close: close };
})();
