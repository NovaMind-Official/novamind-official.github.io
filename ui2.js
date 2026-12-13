/* Phraortes · UI2 — a light motion layer: AI-glow composer, blur-in messages, glass header on scroll, touch ripples, edge-faded chat.
   Pure additive CSS + tiny JS; respects reduced motion; nothing here changes app logic. */
(function(){
"use strict";
if(window.PHR_UI2)return;window.PHR_UI2=1;
const RM=window.matchMedia&&matchMedia("(prefers-reduced-motion:reduce)").matches;
const css=`
@property --ui2a{syntax:"<angle>";inherits:false;initial-value:0deg}
@keyframes ui2spin{to{--ui2a:360deg}}
@keyframes ui2in{from{opacity:0;filter:blur(10px);transform:translateY(20px) scale(.965)}60%{filter:blur(0)}}
@keyframes ui2rip{from{opacity:.55;transform:translate(-50%,-50%) scale(.2)}to{opacity:0;transform:translate(-50%,-50%) scale(1)}}
@keyframes ui2br{0%,100%{opacity:.5}50%{opacity:1}}
#chat-box{-webkit-mask-image:linear-gradient(to bottom,transparent 0,#000 20px,#000 calc(100% - 30px),transparent 100%);mask-image:linear-gradient(to bottom,transparent 0,#000 20px,#000 calc(100% - 30px),transparent 100%)}
.msg-wrap{animation:ui2in .75s var(--spring,cubic-bezier(.2,1.1,.3,1)) backwards}
#main-input-bar{position:relative}
#main-input-bar::before{content:"";position:absolute;inset:-1.5px;border-radius:inherit;padding:1.5px;pointer-events:none;opacity:0;transition:opacity .6s;
 background:conic-gradient(from var(--ui2a),transparent 0 52%,rgba(232,196,104,.0) 56%,rgba(232,196,104,.95) 76%,#fff4c8 83%,transparent 92%);
 -webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0);mask-composite:exclude;animation:ui2spin 3.4s linear infinite}
#main-input-bar:focus-within::before{opacity:.8}
body.ui2-busy #main-input-bar::before{opacity:1;animation-duration:1.7s}
body.ui2-busy #main-input-bar{box-shadow:0 18px 48px rgba(0,0,0,.5),0 0 38px -8px rgba(232,196,104,.35),inset 0 1px 0 rgba(255,255,255,.05)}
header{transition:background .4s,box-shadow .4s,backdrop-filter .4s}
body.ui2-sc header{background:linear-gradient(to bottom,rgba(10,8,5,.82),rgba(10,8,5,.55))!important;-webkit-backdrop-filter:blur(22px) saturate(1.3);backdrop-filter:blur(22px) saturate(1.3);box-shadow:0 1px 0 rgba(232,196,104,.16),0 12px 30px -18px rgba(0,0,0,.8)}
body.light-theme.ui2-sc header{background:linear-gradient(to bottom,rgba(247,242,231,.9),rgba(247,242,231,.6))!important;box-shadow:0 1px 0 rgba(43,35,19,.1)}
button:not(:disabled):active,.tool-tile:active,.h-item:active{scale:.96;transition:scale .12s}
.ui2-rip{position:fixed;z-index:2147483000;width:150px;height:150px;border-radius:50%;pointer-events:none;border:1.5px solid rgba(232,196,104,.75);background:radial-gradient(circle,rgba(232,196,104,.22),transparent 65%);animation:ui2rip .55s cubic-bezier(.2,.7,.3,1) forwards}
@media (prefers-reduced-motion:reduce){.msg-wrap{animation:none}#main-input-bar::before{animation:none}.ui2-rip{display:none}}
`;
const st=document.createElement("style");st.id="ui2-css";st.textContent=css;document.head.appendChild(st);
if(!RM){
  document.addEventListener("pointerdown",e=>{if(e.pointerType==="mouse"&&e.button)return;const t=e.target.closest&&e.target.closest("button,a,[onclick],.tool-tile,.h-item,.phx-chip,.phx-tab");if(!t||t.disabled)return;const r=document.createElement("i");r.className="ui2-rip";r.style.left=e.clientX+"px";r.style.top=e.clientY+"px";document.body.appendChild(r);setTimeout(()=>r.remove(),600)},{passive:true,capture:true});
}
/* glass header once the chat has scrolled */
let cb=null;const bind=()=>{cb=document.getElementById("chat-box");if(cb&&!cb._ui2){cb._ui2=1;cb.addEventListener("scroll",()=>document.body.classList.toggle("ui2-sc",cb.scrollTop>28),{passive:true})}};
bind();document.addEventListener("DOMContentLoaded",bind);setTimeout(bind,1500);
/* AI-working glow on the composer */
setInterval(()=>{const b=!!window.PHR_busy;if(b!==document.body.classList.contains("ui2-busy"))document.body.classList.toggle("ui2-busy",b)},300);
})();
