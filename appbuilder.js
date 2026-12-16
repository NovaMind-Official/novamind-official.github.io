/* Phraortes · App builder — "/app …" or "build me an app that …" → one complete, self-contained, offline-capable mobile app in a ```html block (live preview comes from the existing HTML playground). */
(function () {
"use strict";
if (!window.PHX) return;
const PROMPT = `APP BUILDER (the user wants a working app, tool, game or mini-site built from a description). Reply with ONE complete, self-contained single file in a \`\`\`html block — it is previewed live (phone / tablet / desktop frames, console, fullscreen) and runs offline.
First decide silently: the core user flow, the data model, the 3 most likely edge cases (empty state, invalid input, large data), and the one signature detail that makes the app feel premium.
Engineering rules:
- Structure: <style> (CSS variables first), semantic HTML, then ONE <script> with clearly commented sections: state → storage → render → events → init. Single source of truth for state; render() redraws from state; no duplicated logic.
- Preview sandbox: NEVER use alert/confirm/prompt (build an in-page toast/modal), wrap localStorage/sessionStorage in try/catch with an in-memory fallback, no external requests, no CDN, no frameworks, no eval. Escape any user text before putting it in innerHTML (use textContent where possible).
- Mobile-first (iPhone/iPad Safari): viewport meta with viewport-fit=cover, safe-area padding, 44px touch targets, no hover-only UI, inputs font-size ≥16px, 100dvh not 100vh, pointer events for drag.
- Design: custom CSS variables, a considered palette (not default blue/purple gradients), one display + one text system font stack, tasteful micro-animations (respect prefers-reduced-motion), dark + light via prefers-color-scheme, real empty/loading/error states. Not a generic template.
- Accessibility: labels for inputs, aria-live for results, visible focus, sufficient contrast, keyboard support.
- Correctness: validate every input, never leave placeholder buttons, guard divisions/parsing, keep numbers formatted (Intl.NumberFormat), handle RTL: if the user writes Persian set dir="rtl", Persian labels and Persian digits (toLocaleString("fa-IR")).
- Games/animation: requestAnimationFrame with delta time, pause on visibilitychange, touch controls on screen.
- Add a short <title>, an inline SVG favicon, and a few console.assert self-checks for the core logic (they must pass).
- Length: 200-600 lines; complete, no "..." and no TODO.
Before answering re-read the code once for: undefined variables, wrong IDs, missing event listeners, unclosed tags.
When the user asks to change an existing app, return the FULL updated file again (never a diff) and keep everything that was not asked to change.
After the block add at most 3 sentences: what it does, how to use it, and one improvement you can make next. Do not paste the code twice.`;
PHX.register({ id: "appbuilder", alias: [], title: { en: "App" }, building: { en: "Building the app…", fa: "در حال ساخت اپ…" }, act: { en: "Building an app", fa: "ساخت اپ" },
  want: /^\s*\/app\b|(build|make|create|code|write|develop|design|program)\s+(me\s+)?(an?\s+)?(mini\s+|small\s+|simple\s+|beautiful\s+|modern\s+|responsive\s+)*(app|web ?app|web ?site|website|landing page|portfolio|pwa|tool|calculator|converter|game|quiz|tracker|planner|timer|stopwatch|dashboard|todo|to-do|notes? app|calendar|form|widget|clock)\b|(یک|یه)?\s*(اپ|اپلیکیشن|برنامه(?!\s*(غذایی|ورزشی|درسی|هفتگی|روزانه|مطالعه|سفر|کاری|رژیم))|بازی|ماشین.?حساب|ابزار|سایت|وب.?سایت|صفحه\s*فرود|لندینگ|پورتفولیو|داشبورد|تایمر|کرونومتر|مبدل|کوییز|فرم)\s*(ی\s*)?(\S+\s+){0,4}?(بساز|بنویس|درست\s*کن|طراحی\s*کن|کد\s*بزن|برنامه.?نویسی\s*کن)/i,
  prompt: PROMPT, mount: function () { } });
})();
