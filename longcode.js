/* Phraortes · Long code (longcode.js)
   Long projects arrive in one piece. Wraps fetchAI and, without asking the user:
   1) continues a reply that stopped inside a code block,
   2) continues when the model says "shall I send the rest?",
   3) carries on from the partial text when the stream dies in the middle,
   4) joins the pieces without repeating lines. */
(function () {
  "use strict";
  var W = window, MAX = 10;
  var ASK = /(shall i (continue|send)|(want|would you like) me to (continue|send)|should i continue|type ["'“]?continue|say ["'“]?continue|reply (with )?["'“]?continue|continued? in (the )?(next|part)|part\s*(1|one)\s*(of|\/)|ادامه[‌ ]?(ی|‌ی)?\s*(کد)?.{0,25}(بفرستم|ارسال کنم|می[‌ ]?خوا|بخوا|بگو)|(می[‌ ]?خوا|بخوا).{0,40}ادامه|در (پیام|بخش|قسمت) بعد)/i;
  var LAZY = /(\/\/|\/\*|<!--|#)\s*(\.{3}|…)\s*(the )?(rest|remaining|other|same as|بقیه|ادامه)|(\/\/|<!--|\/\*)\s*(rest of|remaining) (the )?(code|file)/i;
  function openFence(t) { return (t.match(/^\s*```/gm) || []).length % 2 === 1 }
  function needs(t) {
    if (openFence(t)) return "cut";
    if (t.indexOf("```") < 0) return "";
    var tail = t.slice(t.lastIndexOf("```") + 3); if (ASK.test(tail.slice(-500)) || ASK.test(t.slice(0, t.indexOf("```")).slice(-300))) return "more";
    return "";
  }
  function join(base, rest) {
    rest = String(rest || "");
    if (openFence(base)) { rest = rest.replace(/^\s*(?:(?:sure|okay|ok|here(?:'s| is)[^\n]*|continuing[^\n]*|ادامه[^\n]*)[:!.]?\s*\n)?\s*```[\w+-]*[^\n]*\n/i, ""); }
    var max = Math.min(600, base.length, rest.length);
    for (var n = max; n >= 12; n--) if (base.slice(-n) === rest.slice(0, n)) return base + rest.slice(n);
    /* the model restarted the unfinished last line from its beginning */
    var cut = base.lastIndexOf("\n") + 1, line = base.slice(cut);
    if (line.length >= 5 && line.trim().length >= 3 && rest.slice(0, line.length) === line) return base.slice(0, cut) + rest;
    return base + rest;
  }
  var PROMPT = {
    cut: "Your reply was cut off. Continue EXACTLY from the last character, mid-line if needed. Output ONLY the remaining text: no repetition, no apology, no new opening code fence. Finish everything and close the code block.",
    more: "Do not ask me whether to continue. Send everything that is still missing now, complete, in code blocks, without repeating what you already sent."
  };
  function wrap(orig) {
    return async function (messages, useVision, isCodeQuery, opts) {
      opts = opts || {};
      if (opts._cont || opts.toolRound || useVision) return orig(messages, useVision, isCodeQuery, opts);
      var best = "", o = Object.assign({}, opts, { _cont: 4 }); // 4 = the built-in continuation stays out of the way
      if (opts.onDelta) o.onDelta = function (t) { if (t.length >= best.length) best = t; opts.onDelta(t) };
      if (isCodeQuery) messages = [{ role: "system", content: "When you write code, deliver the complete working project in one go. Never stop to ask whether to continue, never split it into parts on purpose, and never replace code with placeholders such as '// rest of the code'." }].concat(messages);
      var out, dead = false;
      try { out = await orig(messages, useVision, isCodeQuery, o) }
      catch (e) {
        if (e.name === "AbortError" || e.message === "phraortes_free_limit_reached" || !(best.length > 200 && openFence(best))) throw e;
        out = best; dead = true;
      }
      if (typeof out !== "string") return out;
      var fails = 0;
      for (var i = 0; i < MAX; i++) {
        var why = needs(out); if (!why) break;
        try { if (W.showToast && i === 0) W.showToast("Long answer: continuing automatically…", "success") } catch (e) { }
        var base = out, got = "";
        var next = { _cont: 4 };
        if (opts.onDelta) next.onDelta = function (t) { if (t.length >= got.length) got = t; opts.onDelta(why === "cut" ? join(base, t) : base + "\n\n" + t) };
        try {
          var rest = await orig(messages.concat([{ role: "assistant", content: base }, { role: "user", content: PROMPT[why] }]), false, isCodeQuery, next);
          var merged = why === "cut" ? join(base, rest) : base + "\n\n" + rest;
          if (merged.length < base.length + 3) break;
          out = merged; fails = 0;
        } catch (e) {
          if (e.name === "AbortError" || e.message === "phraortes_free_limit_reached") break;
          if (got.length > 80) out = why === "cut" ? join(base, got) : base + "\n\n" + got;
          if (++fails >= 2) break;
        }
      }
      if (isCodeQuery && LAZY.test(out)) {
        try {
          var full = await orig(messages.concat([{ role: "assistant", content: out }, { role: "user", content: "Parts of the code were replaced by placeholder comments. Send the whole project again with every line written out." }]), false, true, { _cont: 4 });
          if (typeof full === "string" && full.length > out.length && !openFence(full)) out = full;
        } catch (e) { }
      }
      if (openFence(out)) { out += "\n```\n\n⚠️ " + (/[\u0600-\u06FF]/.test(out) ? "کد کامل نشد. بنویس «ادامه بده» تا از همین‌جا ادامه دهم." : "The code is not complete yet. Send “continue” and it resumes from here.") }
      else if (dead) { try { W.showToast && W.showToast("Connection recovered", "success") } catch (e) { } }
      return out;
    };
  }
  var tries = 0;
  (function install() {
    if (typeof W.fetchAI === "function" && !W.fetchAI._long) { var f = wrap(W.fetchAI); f._long = true; W.fetchAI = f; return }
    if (!W.fetchAI && ++tries < 60) setTimeout(install, 500);
  })();
  W.PHR_LONG = { join: join, needs: needs, wrap: wrap };
})();
