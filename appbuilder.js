/* Phraortes · App builder — "/app …" or "build me an app that …" → one complete, self-contained, offline-capable mobile app in a ```html block (live preview comes from the existing HTML playground). */
(function () {
"use strict";
if (!window.PHX) return;
const PROMPT = `APP BUILDER (the user wants a working app, tool, game or mini-site built from a description). Reply with ONE complete, self-contained single file in a \`\`\`html block — it is previewed live and runs offline.
Requirements:
- Mobile-first (iPhone/iPad Safari): viewport meta with viewport-fit=cover, safe-area padding, 44px touch targets, no hover-only UI, no zoom on inputs (font-size ≥16px).
- Distinctive modern design: custom CSS variables, a considered palette, one display + one text font stack (system fonts only), smooth micro-animations (respect prefers-reduced-motion), dark + light via prefers-color-scheme. Not a generic template.
- Vanilla HTML/CSS/JS only. No CDN, no external requests, no frameworks. Persist data with localStorage inside try/catch. Set dir="rtl" and use Persian digits/labels if the user writes Persian.
- Real working logic — validate input, handle empty states, never leave placeholder buttons. Keep it between 150 and 450 lines.
- Add a short <title> and an inline SVG favicon.
After the block, add at most 3 sentences: what the app does, how to use it, and one improvement you can make next. Do not paste the code twice.`;
PHX.register({ id: "appbuilder", alias: [], title: { en: "App" }, building: { en: "Building the app…", fa: "در حال ساخت اپ…" }, act: { en: "Building an app", fa: "ساخت اپ" },
  want: /^\s*\/app\b|(build|make|create|code|write|develop)\s+(me\s+)?(an?\s+)?(mini\s+|small\s+|simple\s+)?(app|web ?app|tool|calculator|game|tracker|planner|timer|dashboard)\b|(یک|یه)\s+(اپ|برنامه|بازی|ماشین.?حساب|ابزار)\s*(بساز|بنویس|درست کن)|(اپ|برنامه|بازی)\s*(بساز|بنویس|درست کن)/i,
  prompt: PROMPT, mount: function () { } });
})();
