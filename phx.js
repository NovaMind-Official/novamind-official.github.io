/* Phraortes · PHX core — shared engine for next-generation artifacts (market, bio, astro, music …)
   A module registers a kind; the chat renders ```kind blocks through PHX.html(), nodes are mounted once they are in the DOM.
   window.PHX.register({id, alias:[..], want:RegExp, prompt:"…", act:{en,fa}, mount(el,cfg,u)}) */
(function(){
"use strict";
if(window.PHX)return;
const K={},A={};let uid=0;
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const dig=s=>String(s==null?"":s).replace(/[۰-۹]/g,c=>c.charCodeAt(0)-1776).replace(/[٠-٩]/g,c=>c.charCodeAt(0)-1632).replace(/٫/g,".").replace(/٬/g,",");
const num=(v,d)=>{const x=parseFloat(dig(v).replace(/[,\s]/g,""));return isFinite(x)?x:(d==null?NaN:d)};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
/* "key: value" lines → {map, all:{key:[values]}} (later duplicates are kept in all) */
function parse(str){
  const map={},all={};
  String(str||"").replace(/\r/g,"").split("\n").forEach(line=>{
    const m=line.match(/^\s*([A-Za-z_؀-ۿ][\w؀-ۿ\-]*)\s*[:=]\s*(.*)$/);if(!m)return;
    const k=m[1].toLowerCase(),v=m[2].trim();if(v==="")return;
    if(!(k in map))map[k]=v;(all[k]=all[k]||[]).push(v);
  });
  return{map,all};
}
const split=(s,sep)=>String(s||"").split(sep||"|").map(x=>x.trim());
/* base css (theme-aware: works on dark and on body.light-theme) */
const CSS=`
.phx{--g:var(--p,#E8C468);--ink:var(--text-primary,#F5EEDD);--mu:color-mix(in srgb,var(--ink) 55%,transparent);--ln:color-mix(in srgb,var(--ink) 11%,transparent);--bg1:color-mix(in srgb,var(--ink) 5%,transparent);--bg2:color-mix(in srgb,var(--ink) 9%,transparent);--up:#3FD0A0;--dn:#F0605A;
 position:relative;margin:14px 0;border-radius:24px;overflow:hidden;color:var(--ink);background:linear-gradient(165deg,rgba(255,255,255,.055),rgba(255,255,255,.012)) , rgba(12,9,6,.55);border:1px solid var(--ln);box-shadow:0 20px 50px -24px rgba(0,0,0,.7),inset 0 1px 0 rgba(255,255,255,.05);font-family:'Inter Tight','Space Grotesk','Vazirmatn',system-ui,sans-serif;-webkit-tap-highlight-color:transparent;animation:phxIn .6s var(--spring,cubic-bezier(.2,1.2,.4,1)) both}
body.light-theme .phx{--ink:#2b2313;--g:#B98A1C;--up:#17895f;--dn:#C23B34;background:linear-gradient(165deg,rgba(255,255,255,.9),rgba(255,255,255,.55)),#fbf7ee;box-shadow:0 16px 40px -22px rgba(60,40,10,.35)}
@keyframes phxIn{from{opacity:0;transform:translateY(14px) scale(.985)}}
.phx *{box-sizing:border-box}
.phx-h{display:flex;align-items:center;gap:10px;padding:14px 16px 4px}
.phx-b{flex:none;font:600 10px 'IBM Plex Mono','Space Mono',monospace;letter-spacing:.14em;text-transform:uppercase;color:var(--g);border:1px solid color-mix(in srgb,var(--g) 45%,transparent);border-radius:99px;padding:4px 9px;background:color-mix(in srgb,var(--g) 10%,transparent)}
.phx-t{flex:1;min-width:0;font:600 16px/1.25 'Inter Tight','Vazirmatn',sans-serif;letter-spacing:-.01em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.phx-t small{display:block;font:500 11.5px 'Inter Tight','Vazirmatn';color:var(--mu);margin-top:2px;letter-spacing:0}
.phx-x{flex:none;width:32px;height:32px;border:1px solid var(--ln);background:var(--bg1);color:var(--ink);border-radius:11px;display:grid;place-items:center;cursor:pointer;transition:transform .25s var(--spring,ease),background .2s}.phx-x:active{transform:scale(.9)}
.phx-tabs{position:relative;display:flex;gap:2px;margin:10px 14px 12px;padding:3px;border-radius:15px;background:var(--bg1);border:1px solid var(--ln);overflow-x:auto;scrollbar-width:none}.phx-tabs::-webkit-scrollbar{display:none}
.phx-tab{position:relative;z-index:1;flex:1 0 auto;border:0;background:none;color:var(--mu);padding:8px 12px;border-radius:12px;font:600 12.5px 'Inter Tight','Vazirmatn';cursor:pointer;white-space:nowrap;transition:color .3s}.phx-tab.on{color:var(--ink)}
.phx-pill{position:absolute;z-index:0;top:3px;bottom:3px;border-radius:12px;background:var(--bg2);box-shadow:0 0 0 1px color-mix(in srgb,var(--g) 30%,transparent),0 6px 16px -8px rgba(0,0,0,.6);transition:left .45s var(--spring,cubic-bezier(.2,1.2,.4,1)),width .45s var(--spring,cubic-bezier(.2,1.2,.4,1))}
.phx-pane{display:none;padding:0 14px 14px}.phx-pane.on{display:block;animation:phxP .5s var(--spring,cubic-bezier(.2,1.2,.4,1)) both}@keyframes phxP{from{opacity:0;transform:translateY(10px)}}
.phx-k{display:grid;grid-template-columns:repeat(auto-fit,minmax(96px,1fr));gap:8px}
.phx-kc{padding:11px 12px;border-radius:16px;background:var(--bg1);border:1px solid var(--ln)}.phx-kc small{display:block;font:600 9.5px 'IBM Plex Mono','Space Mono',monospace;letter-spacing:.12em;text-transform:uppercase;color:var(--mu);margin-bottom:5px}.phx-kc b{display:block;font:650 19px/1.1 'Inter Tight','Vazirmatn';letter-spacing:-.02em;font-variant-numeric:tabular-nums}.phx-kc i{display:block;font:500 11.5px 'Inter Tight';font-style:normal;margin-top:3px;font-variant-numeric:tabular-nums}
.phx .up{color:var(--up)}.phx .dn{color:var(--dn)}
.phx-sec{font:600 10px 'IBM Plex Mono','Space Mono',monospace;letter-spacing:.15em;text-transform:uppercase;color:var(--mu);margin:16px 2px 8px}
.phx-cv{position:relative;border-radius:18px;background:var(--bg1);border:1px solid var(--ln);overflow:hidden}.phx-cv canvas,.phx-cv svg{display:block;width:100%;touch-action:pan-y}
.phx-row{display:flex;flex-wrap:wrap;gap:7px;margin:10px 0}
.phx-chip{border:1px solid var(--ln);background:var(--bg1);color:var(--ink);padding:7px 12px;border-radius:99px;font:600 12px 'Inter Tight','Vazirmatn';cursor:pointer;transition:all .25s var(--spring,ease)}.phx-chip.on{background:color-mix(in srgb,var(--g) 18%,transparent);border-color:color-mix(in srgb,var(--g) 55%,transparent);color:var(--g)}.phx-chip:active{transform:scale(.94)}
.phx-in{width:100%;height:40px;border-radius:12px;border:1px solid var(--ln);background:var(--bg1);color:var(--ink);padding:0 12px;font:500 14px 'Inter Tight','Vazirmatn';outline:0;font-variant-numeric:tabular-nums}.phx-in:focus{border-color:color-mix(in srgb,var(--g) 60%,transparent)}
.phx-lbl{display:block;font:600 11px 'Inter Tight','Vazirmatn';color:var(--mu);margin:0 0 5px 2px}
.phx-rng{-webkit-appearance:none;appearance:none;width:100%;height:30px;background:none;margin:0}.phx-rng::-webkit-slider-runnable-track{height:5px;border-radius:9px;background:linear-gradient(90deg,var(--g) var(--v,50%),var(--bg2) var(--v,50%))}.phx-rng::-webkit-slider-thumb{-webkit-appearance:none;width:24px;height:24px;margin-top:-9.5px;border-radius:50%;background:#fff;border:0;box-shadow:0 2px 10px rgba(0,0,0,.45),0 0 0 4px color-mix(in srgb,var(--g) 30%,transparent)}.phx-rng::-moz-range-track{height:5px;border-radius:9px;background:var(--bg2)}.phx-rng::-moz-range-thumb{width:22px;height:22px;border-radius:50%;background:#fff;border:0}
.phx-btn{border:0;background:linear-gradient(135deg,var(--g),var(--p2,var(--g)));color:#fff;padding:10px 16px;border-radius:13px;font:700 13px 'Inter Tight','Vazirmatn';cursor:pointer;transition:transform .25s var(--spring,ease)}.phx-btn:active{transform:scale(.94)}.phx-btn.s{background:var(--bg2);color:var(--ink);border:1px solid var(--ln)}
.phx-note{margin:12px 16px 14px;font:500 11.5px/1.55 'Inter Tight','Vazirmatn';color:var(--mu)}
.phx-sk{padding:18px 16px 20px}.phx-sk i{display:block;height:14px;border-radius:7px;margin:10px 0;background:linear-gradient(90deg,var(--bg1),var(--bg2),var(--bg1));background-size:200% 100%;animation:phxS 1.2s linear infinite}@keyframes phxS{to{background-position:-200% 0}}
.phx-tip{position:absolute;pointer-events:none;padding:6px 10px;border-radius:10px;background:rgba(10,8,5,.88);color:#F5EEDD;font:500 11.5px/1.45 'Inter Tight';white-space:nowrap;opacity:0;transition:opacity .15s;z-index:3;backdrop-filter:blur(8px)}
.phx[dir=rtl] .phx-h,.phx[dir=rtl] .phx-tabs{direction:rtl}
.phx.full{position:fixed;inset:0;z-index:99990;margin:0;border-radius:0;overflow:auto;background:#0b0805;animation:none}
@media (prefers-reduced-motion:reduce){.phx,.phx-pane.on{animation:none}.phx-pill{transition:none}}

body:not(.light-theme) .phx-btn{color:#06081a}
`;
function css(id,text){if(document.getElementById(id))return;const s=document.createElement("style");s.id=id;s.textContent=text;document.head.appendChild(s)}
function ensure(){css("phx-css",CSS)}
/* hidden/offscreen-aware animation loop */
function loop(el,fn){
  let on=true,raf=0,last=performance.now();
  const io=window.IntersectionObserver?new IntersectionObserver(e=>{on=e[0].isIntersecting;if(on&&!raf)raf=requestAnimationFrame(tick)},{rootMargin:"120px"}):null;if(io)io.observe(el);
  function tick(t){raf=0;if(!el.isConnected){if(io)io.disconnect();return}if(!on||document.hidden)return;const dt=Math.min(.05,(t-last)/1000);last=t;fn(dt,t/1000);raf=requestAnimationFrame(tick)}
  document.addEventListener("visibilitychange",()=>{if(!document.hidden&&on&&!raf){last=performance.now();raf=requestAnimationFrame(tick)}});
  raf=requestAnimationFrame(tick);return()=>{on=false;cancelAnimationFrame(raf)};
}
/* crisp canvas bound to a wrapper; calls draw(ctx,w,h) on resize */
function canvas(wrap,height,draw){
  const cv=document.createElement("canvas");wrap.appendChild(cv);const o={cv,ctx:cv.getContext("2d"),w:0,h:0,dpr:1};
  function fit(){const w=wrap.clientWidth||300,h=typeof height==="function"?height(w):height,d=Math.min(window.devicePixelRatio||1,2.5);o.dpr=d;o.w=w;o.h=h;cv.width=Math.round(w*d);cv.height=Math.round(h*d);cv.style.height=h+"px";o.ctx.setTransform(d,0,0,d,0,0);draw&&draw(o)}
  if(window.ResizeObserver){let t=0;new ResizeObserver(()=>{clearTimeout(t);t=setTimeout(fit,30)}).observe(wrap)}else addEventListener("resize",fit);
  o.fit=fit;fit();return o;
}
/* sliding-pill tabs. items:[[id,label]] */
function tabs(root,items,onTab,first){
  const bar=document.createElement("div");bar.className="phx-tabs";bar.innerHTML='<i class="phx-pill"></i>'+items.map(t=>`<button type="button" class="phx-tab" data-t="${esc(t[0])}">${esc(t[1])}</button>`).join("");
  const pill=bar.firstChild;let cur=null;
  function sel(id,silent){cur=id;[...bar.querySelectorAll(".phx-tab")].forEach(b=>{const on=b.dataset.t===id;b.classList.toggle("on",on);if(on){pill.style.left=b.offsetLeft+"px";pill.style.width=b.offsetWidth+"px";try{b.scrollIntoView({inline:"center",block:"nearest",behavior:"smooth"})}catch(e){}}});root.querySelectorAll(":scope>.phx-pane").forEach(p=>p.classList.toggle("on",p.dataset.p===id));if(!silent&&onTab)onTab(id)}
  bar.addEventListener("click",e=>{const b=e.target.closest(".phx-tab");if(b)sel(b.dataset.t)});
  requestAnimationFrame(()=>requestAnimationFrame(()=>sel(first||items[0][0],true)));
  return{bar,sel,get cur(){return cur}};
}
function register(d){K[d.id]=d;(d.alias||[d.id]).concat([d.id]).forEach(a=>A[a.toLowerCase()]=d.id);
  try{const t=(window.ACT_T&&ACT_T)||(typeof ACT_T!=="undefined"?ACT_T:null);if(t&&d.act){Object.keys(d.act).forEach(l=>{if(t[l])t[l]["b_"+d.id]=d.act[l]})}}catch(e){}}
const has=l=>!!A[String(l||"").toLowerCase()];
const act=l=>{const id=A[String(l||"").toLowerCase()];return id?"b_"+id:null};
function html(l,str,streaming){
  ensure();const id=A[String(l||"").toLowerCase()],d=K[id];if(!d)return"";
  const kind=d.title&&d.title.en||id;
  if(streaming)return`<div class="phx" data-k="${id}"><div class="phx-h"><span class="phx-b">${esc(kind)}</span><div class="phx-t">${esc(d.building&&d.building.en||"Building…")}</div></div><div class="phx-sk"><i style="width:70%"></i><i style="width:92%"></i><i style="width:55%"></i></div></div>`;
  return`<div class="phx" data-k="${id}" data-cfg="${encodeURIComponent(String(str||""))}" id="phx${++uid}"></div>`;
}
function mount(el){
  if(el._phx)return;el._phx=1;const id=el.dataset.k,d=K[id];if(!d||el.dataset.cfg==null)return;
  let body="";try{body=decodeURIComponent(el.dataset.cfg)}catch(e){}
  const p=parse(body);const fa=/^(fa|per|farsi)/i.test(p.map.lang||"")||(!p.map.lang&&/[؀-ۿ]/.test((p.map.title||"")+(p.map.note||"")));
  if(fa)el.setAttribute("dir","rtl");
  const u={esc,dig,num,clamp,parse,split,css,loop,canvas,tabs,fa,lang:fa?"fa":"en",L:(o)=>o[fa?"fa":"en"]||o.en,cfg:p,body,
    head(badge,title,sub){return`<div class="phx-h"><span class="phx-b">${esc(badge)}</span><div class="phx-t" dir="auto">${esc(title||"")}${sub?`<small dir="auto">${esc(sub)}</small>`:""}</div><button type="button" class="phx-x" data-full aria-label="Expand"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg></button></div>`},
    pane(id,inner,on){return`<div class="phx-pane${on?" on":""}" data-p="${id}">${inner}</div>`}};
  try{d.mount(el,p,u)}catch(e){console.warn("[PHX]",id,e);el.innerHTML='<div class="phx-note">⚠ '+esc(e&&e.message||e)+"</div>"}
  const fb=el.querySelector("[data-full]");if(fb)fb.addEventListener("click",()=>{const f=el.classList.toggle("full");document.documentElement.style.overflow=f?"hidden":"";fb.style.cssText=f?"position:fixed;top:12px;right:12px;z-index:99991":"";window.dispatchEvent(new Event("resize"))});
}
function scan(n){if(!n||n.nodeType!==1)return;if(n.classList&&n.classList.contains("phx")&&n.dataset.cfg!=null){mount(n);return}n.querySelectorAll&&n.querySelectorAll(".phx[data-cfg]").forEach(mount)}
let q=[],qq=0;
new MutationObserver(m=>{m.forEach(r=>r.addedNodes.forEach(n=>q.push(n)));if(!qq)qq=requestAnimationFrame(()=>{qq=0;const a=q;q=[];a.forEach(scan)})}).observe(document.documentElement,{childList:true,subtree:true});
document.addEventListener("DOMContentLoaded",()=>scan(document.body));if(document.body)scan(document.body);
const prompts=t=>Object.keys(K).map(i=>K[i]).filter(d=>d.want&&d.want.test(String(t||""))).map(d=>d.prompt).join("\n\n");
window.PHX={register,has,html,act,prompts,u:{esc,dig,num,clamp,parse,split,css,loop,canvas,tabs},kinds:K};
})();
