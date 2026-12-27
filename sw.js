/* Phraortes service worker
 * - App files (same origin): cache first + background refresh, so the app opens instantly even on a slow or filtered network;
 *   a new VERSION re-downloads every file on install and takes over on the next open.
 * - Third-party libraries/fonts (jsDelivr, cdnjs, Google Fonts): stale-while-revalidate.
 * - Never touches API calls, POSTs, or anything else cross-origin (chat, payments, OAuth stay live).
 * Bump VERSION to force every device to drop old caches.
 */
const VERSION = "phraortes-v2-160";
const SHELL = ["./", "manifest.webmanifest", "icon-192.png", "icon-512.png", "apple-touch-icon.png", "security.js", "perf.js", "coderun.js", "purify.min.js", "marked.min.js", "artifacts.js", "pylab.js", "coach.js", "mission.js", "lab.js", "docs.js", "research.js", "learn.js", "chartboard.js", "learner.js", "payment.js", "plans.js", "life.js", "databoard.js", "studio.js", "tasks.js","aura-stage.js","agent.js","hands.js", "wake.js", "board.js", "brain.js", "console.js", "imagine.js", "agentpro.js", "video.js", "capture.js", "agentpanel.js", "autopilot.js", "look.js", "keys.js", "premortem.js", "council.js", "pharma.js", "phx.js", "market.js", "bio.js", "astro.js", "music.js", "g3d.js", "physics.js", "fitness.js", "kitchen.js", "travel.js", "mindmap.js", "debate.js", "appbuilder.js", "city3d.js", "objx3d.js", "dicelab.js","connectors.js","alive.js","magichand.js","treasure.js","kingcall.js","lens.js","livecam.js","simlab.js","worldlab.js","space.js", "world3d.js", "ui2.js", "gateway.js", "exportfile.js", "toolsmenu.js", "wonder.js", "longcode.js", "real3d.js", "studio3d.js", "smart.js", "shadow.js", "acct2.js", "acct3.js", "code2.js", "share.js", "fx2.js", "acts2.js", "mfile.js", "projmem.js", "plan2.js", "dash2.js", "docstudio.js", "stepsui.js", "model3d.js", "studio2.js", "agent2.js","voice.js", "studio-frame.html", "katex.min.js", "mhchem.min.js", "katex.min.css"];
const CDN_HOSTS = ["cdn.jsdelivr.net", "cdnjs.cloudflare.com", "fonts.googleapis.com", "fonts.gstatic.com"];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(VERSION).then((c) => Promise.all(SHELL.map((u) => c.add(new Request(u, { cache: "reload" })).catch(() => null)))).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

function timeout(ms) { return new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), ms)); }

async function networkFirst(req) {
  const cache = await caches.open(VERSION);
  try {
    const res = await Promise.race([fetch(req), timeout(3500)]);
    if (res && res.ok) cache.put(req, res.clone());
    return res;
  } catch (err) {
    const hit = await cache.match(req, { ignoreSearch: req.mode === "navigate" });
    if (hit) return hit;
    if (req.mode === "navigate") { const shell = await cache.match("./"); if (shell) return shell; }
    throw err;
  }
}

/* page loads: serve the cached shell instantly (works on slow / filtered networks), refresh it in the background */
async function navFast(req) {
  const cache = await caches.open(VERSION);
  const hit = (await cache.match(req, { ignoreSearch: true })) || (await cache.match("./"));
  const refresh = fetch(req.url, { cache: "no-cache" }).then((res) => { if (res && res.ok) cache.put(req, res.clone()); return res; }).catch(() => null);
  if (hit) { refresh.catch(() => null); return hit; }
  return (await refresh) || Response.error();
}

async function staleWhileRevalidate(req) {
  const cache = await caches.open(VERSION);
  const hit = await cache.match(req);
  const own = new URL(req.url).origin === self.location.origin; // bypass the 10-minute HTTP cache for our own files
  const refresh = fetch(req, own ? { cache: "no-cache" } : undefined).then((res) => { if (res && (res.ok || res.type === "opaque")) cache.put(req, res.clone()); return res; }).catch(() => null);
  return hit || (await refresh) || Response.error();
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.pathname.endsWith(".mp4")) return; // video is streamed in ranges; the browser handles it
  if (url.pathname.includes("/api/") || url.hostname.endsWith("workers.dev")) return;
  /* the marketing site lives under /Phraortes/ on the same origin: never answer it with the app shell */
  const _sc = new URL(self.registration.scope).pathname;
  if (url.origin === self.location.origin && url.pathname.startsWith(_sc + "Phraortes")) return;
  if (req.mode === "navigate" && url.origin === self.location.origin) {
    const _p = url.pathname;
    if (!(_p === _sc || _p === _sc + "index.html" || _p === _sc + "phraortes.html")) return;
  }
  if (url.origin === self.location.origin) { e.respondWith(req.mode === "navigate" ? navFast(req) : staleWhileRevalidate(req)); return; }
  if (CDN_HOSTS.includes(url.hostname)) { e.respondWith(staleWhileRevalidate(req)); }
});
