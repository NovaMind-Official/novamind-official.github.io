/* Phraortes · Connectors — connect outside services from the account page. For now: Gmail.
   The access token lives only in this tab (sessionStorage) and expires after about an hour.
   Nothing read here is sent to any AI model. */
(function () {
"use strict";
if (window.PHR_CONNECT) return;
const TK = "phr_gmail_token", ST = "phr_gmail_state";
const SCOPES = "https://www.googleapis.com/auth/gmail.readonly"; // read-only: all this panel does is show the inbox
const STATE_MS = 10 * 60 * 1000;
const API = "https://gmail.googleapis.com/gmail/v1/users/me/";
let ov = null, lastError = "", expiry = 0;

/* ── OAuth return: runs before the app's own sign-in handler and consumes only our own redirect ── */
let returned = false;
(function receive() {
  const h = location.hash.slice(1); if (!h) return;
  const p = new URLSearchParams(h), state = p.get("state") || "";
  if (state.indexOf("gmail.") !== 0) return;
  history.replaceState(null, "", location.pathname + location.search);
  returned = true;
  // state is single-use, must match exactly and be fresh (CSRF protection)
  let saved = null; try { saved = JSON.parse(localStorage.getItem(ST) || "null"); localStorage.removeItem(ST) } catch (e) { }
  if (!saved || saved.s !== state || !(Date.now() - saved.at < STATE_MS)) { lastError = "The sign-in reply did not match this request. Please try again."; return }
  forget();
  if (p.get("error")) { lastError = p.get("error") === "access_denied" ? "Access was not granted. If Google said the app is being tested, add your email under Test users in Google Cloud." : "Google returned: " + p.get("error"); return }
  const t = p.get("access_token"), life = Number(p.get("expires_in")), scope = p.get("scope") || "";
  if (!t || !(life > 0)) { lastError = "Google did not return a usable token. Please try again."; return }
  if (scope.split(" ").indexOf(SCOPES) < 0) { lastError = "Gmail permission was not granted. Connect again and tick the box."; return }
  try { sessionStorage.setItem(TK, JSON.stringify({ t, exp: Date.now() + life * 1000, scope })) } catch (e) { lastError = "This browser blocked session storage." }
})();

function stored() { try { return JSON.parse(sessionStorage.getItem(TK) || "null") } catch (e) { return null } }
function token() {
  const v = stored(); if (!v) return null;
  if (v.t && v.exp > Date.now() + 30000) return v;
  forget(); lastError = "The connection expired. Connect again."; return null;
}
function forget() { try { sessionStorage.removeItem(TK) } catch (e) { } }
function connect() {
  let state;
  try {
    state = "gmail." + Array.from(crypto.getRandomValues(new Uint8Array(32)), x => x.toString(16).padStart(2, "0")).join("");
    localStorage.setItem(ST, JSON.stringify({ s: state, at: Date.now() }));
  } catch (e) { lastError = "This browser blocked storage, so a safe sign-in is not possible."; return paint() }
  // implicit flow: a Google "Web application" client cannot exchange a code without a secret, and this site has no server
  const p = new URLSearchParams({ client_id: GOOGLE_CLIENT_ID, redirect_uri: REDIRECT_URI, response_type: "token", scope: SCOPES, state });
  location.href = "https://accounts.google.com/o/oauth2/v2/auth?" + p.toString();
}
async function disconnect() {
  const v = stored(); forget(); lastError = "";
  if (v && v.t) {
    let ok = false; try { ok = (await fetch("https://oauth2.googleapis.com/revoke", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: "token=" + encodeURIComponent(v.t) })).ok } catch (e) { }
    if (!ok) lastError = "Disconnected here, but Google did not confirm. You can remove access at myaccount.google.com/permissions.";
  }
  paint();
}
async function api(path) {
  const v = token(); if (!v) throw new Error("The connection expired. Connect again.");
  const r = await fetch(API + path, { headers: { Authorization: "Bearer " + v.t } });
  if (r.ok) return r.json();
  let m = ""; try { m = (await r.json()).error.message || "" } catch (e) { }
  if (r.status === 401) { forget(); throw new Error("The connection expired. Connect again.") }
  if (r.status === 403 && /has not been used|is disabled|accessNotConfigured/i.test(m)) throw new Error("Gmail API is turned off. Enable “Gmail API” in Google Cloud Console, wait a minute, then test again.");
  if (r.status === 403 && /insufficient/i.test(m)) { forget(); throw new Error("Gmail permission was not granted. Connect again and tick every box.") }
  throw new Error("Gmail error " + r.status + (m ? ": " + m : ""));
}

/* ── UI ── */
const CSS = `
#phr-con{position:fixed;inset:0;z-index:99985;background:#0c0b10;color:#f4f1ea;overflow:auto;-webkit-overflow-scrolling:touch;font:15px/1.55 -apple-system,'Space Grotesk','Vazirmatn',system-ui,sans-serif}
#phr-con .w{max-width:560px;margin:0 auto;padding:max(14px,env(safe-area-inset-top)) 18px calc(30px + env(safe-area-inset-bottom))}
#phr-con .h{display:flex;align-items:center;justify-content:space-between;margin-bottom:6px}
#phr-con h2{font:700 28px/1.2 'Playfair Display',Georgia,serif;margin:0}
#phr-con button{font:600 14px -apple-system,'Space Grotesk',system-ui,sans-serif;cursor:pointer;border:0;border-radius:12px;padding:11px 16px;color:inherit;background:rgba(255,255,255,.1)}
#phr-con .x{width:34px;height:34px;padding:0;border-radius:50%}
#phr-con .sub{opacity:.6;margin:0 0 18px;font-size:14px}
#phr-con .card{background:#17161d;border:1px solid #ffffff1c;border-radius:22px;padding:18px}
#phr-con .row{display:flex;align-items:center;gap:13px}
#phr-con .ic{width:44px;height:44px;border-radius:12px;background:#fff;display:grid;place-items:center;flex:none}
#phr-con .n{font-weight:700;font-size:17px}
#phr-con .s{font-size:13px;opacity:.65;unicode-bidi:plaintext}
#phr-con .s.on{color:#3ddc97;opacity:1}
#phr-con .b{display:flex;gap:9px;flex-wrap:wrap;margin-top:15px}
#phr-con .p{background:#f4f1ea;color:#14110d}
#phr-con .err{margin-top:13px;padding:11px 13px;border-radius:12px;background:#ff5f5622;border:1px solid #ff5f5655;font-size:13.5px}
#phr-con .m{border-top:1px solid #ffffff14;padding:10px 0;unicode-bidi:plaintext}
#phr-con .m b{display:block;font-size:13.5px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
#phr-con .m span{display:block;font-size:12.5px;opacity:.6;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
body.light-theme #phr-con{background:#f3eee4;color:#14110d}
body.light-theme #phr-con button{background:rgba(20,17,13,.08)}
body.light-theme #phr-con .card{background:#fff;border-color:#14110d1c}
body.light-theme #phr-con .p{background:#14110d;color:#f3eee4}
body.light-theme #phr-con .s.on{color:#0b7a4b}
body.light-theme #phr-con .m{border-color:#14110d14}
`;
const MAIL = '<svg width="26" height="20" viewBox="0 0 26 20" fill="none"><rect x="1.2" y="1.2" width="23.6" height="17.6" rx="3" stroke="#d93025" stroke-width="2.4"/><path d="M2.5 3.5L13 11.5 23.5 3.5" stroke="#d93025" stroke-width="2.4" stroke-linejoin="round"/></svg>';
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e };
function paint() {
  if (!ov) return; run++; clearTimeout(expiry); const v = token(), on = !!v, q = s => ov.querySelector(s);
  if (on) expiry = setTimeout(paint, v.exp - Date.now() - 29000); // the moment it expires, stop showing "Active"
  q("[data-s]").textContent = on ? "Connected · testing…" : "Not connected"; q("[data-s]").className = "s" + (on ? " on" : "");
  const b = q("[data-b]"); b.textContent = "";
  const add = (label, cls, fn) => { const x = el("button", cls, label); x.type = "button"; x.addEventListener("click", fn); b.appendChild(x) };
  if (on) { add("Test again", "p", test); add("Disconnect", "", disconnect) } else add("Connect Gmail", "p", connect);
  q("[data-l]").textContent = ""; showError(lastError); if (on) test();
}
function showError(m) { if (!ov) return; const e = ov.querySelector("[data-e]"); e.textContent = m || ""; e.style.display = m ? "block" : "none" }
let run = 0;
async function test() {
  if (!ov) return; const id = ++run, s = ov.querySelector("[data-s]"), l = ov.querySelector("[data-l]"); showError(""); lastError = ""; s.textContent = "Testing…";
  try {
    const me = await api("profile"), list = await api("messages?maxResults=5&labelIds=INBOX");
    const msgs = await Promise.all((list.messages || []).map(m => api("messages/" + encodeURIComponent(m.id) + "?format=metadata&metadataHeaders=From&metadataHeaders=Subject")));
    if (!ov || id !== run) return;
    if (!token()) return paint();
    s.textContent = "Active ✓ " + me.emailAddress; s.className = "s on"; l.textContent = "";
    l.appendChild(el("div", "s", msgs.length ? "Latest in your inbox:" : "Connected. Your inbox is empty."));
    msgs.forEach(m => { const h = n => ((m.payload && m.payload.headers) || []).find(x => x.name.toLowerCase() === n)?.value || "", d = el("div", "m"); d.appendChild(el("b", "", h("subject") || "(no subject)")); d.appendChild(el("span", "", h("from"))); l.appendChild(d) });
  } catch (e) {
    if (!ov || id !== run) return; lastError = e && e.message || "Could not reach Gmail.";
    if (!token()) return paint();
    s.textContent = "Connected, but the test failed"; s.className = "s"; showError(lastError);
  }
}
function close() { run++; clearTimeout(expiry); if (ov) { ov.remove(); ov = null } }
function open() {
  close();
  if (!document.getElementById("phr-con-css")) { const s = el("style"); s.id = "phr-con-css"; s.textContent = CSS; document.head.appendChild(s) }
  ov = el("div"); ov.id = "phr-con"; ov.setAttribute("role", "dialog");
  ov.innerHTML = `<div class="w"><div class="h"><h2>Connectors</h2><button type="button" class="x" data-x aria-label="Close">✕</button></div><p class="sub">Connect your services to Phraortes.</p>
  <div class="card"><div class="row"><div class="ic">${MAIL}</div><div><div class="n">Gmail</div><div class="s" data-s></div></div></div><div class="b" data-b></div><div class="err" data-e></div><div data-l style="margin-top:14px"></div></div>
  <p class="sub" style="margin-top:14px;font-size:12.5px">Your mail is shown only on this device and is not sent to any AI model. <a href="privacy.html" style="color:inherit">Privacy Policy</a></p></div>`;
  document.body.appendChild(ov); ov.querySelector("[data-x]").addEventListener("click", close); paint();
}

/* ── entry in the account page ──
   acct3.js builds the visible hub (#x4) and hides the older list, so the row has to live in #x4.
   The older list is only a fallback for when acct3.js did not load. */
const PLUG = 'viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"';
const PATH = '<path d="M9 7V3M15 7V3M6 7h12v4a6 6 0 01-12 0zM12 17v4"/>';
function addRow(tries) {
  const list = document.querySelector("#ac2-hub .ac2-list");
  if (list && !document.getElementById("ac2-con")) {
    const b = el("button", "ac2-row"); b.type = "button"; b.id = "ac2-con";
    b.innerHTML = '<span class="ac2-ic" style="background:linear-gradient(145deg,#2fbf9b,#12604d)"><svg ' + PLUG + ' stroke="#fff">' + PATH + '</svg></span>Connectors';
    b.addEventListener("click", open); list.appendChild(b);
  }
  const hub = document.getElementById("x4");
  if (hub && !document.getElementById("x4-con")) {
    const g = el("div", "x4-g"); g.dataset.g = "con";
    g.innerHTML = '<div class="x4-gt">Connectors</div><div class="x4-l"><button type="button" class="x4-r" id="x4-con" data-id="connectors"><svg ' + PLUG + ' stroke="currentColor">' + PATH + '</svg><span class="n">Connectors · Gmail</span><span class="v"></span><svg class="c" ' + PLUG + ' stroke="currentColor"><path d="M9 6l6 6-6 6"/></svg></button></div>';
    g.querySelector("#x4-con").addEventListener("click", open);
    hub.insertBefore(g, hub.querySelector(".x4-g")); // first group, right under the search box
  }
  if (!document.getElementById("x4-con") && tries < 160) setTimeout(() => addRow(tries + 1), 250);
}
document.addEventListener("visibilitychange", () => { if (!document.hidden && ov) paint() });
window.PHR_CONNECT = { open, close };
function start() { addRow(0); if (returned) setTimeout(open, 700) }
if (document.readyState === "complete") start(); else addEventListener("load", start);
})();
