/* Phraortes · Pharma Lab — conceptual medicine design card.
   Block:  ```pharma  key: value lines  (see PROMPT below).
   Renders: product look (SVG, drawn in code) · 2D molecule (SMILES) · components · mechanism · properties.
   Everything shown is a CONCEPT; the card always carries that notice. */
(function(){
"use strict";
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const clampHex=h=>/^#[0-9a-f]{6}$/i.test(h||"")?h:null;
function shade(hex,f){ // f>0 lighten, f<0 darken
  const n=parseInt(hex.slice(1),16);let r=n>>16,g=(n>>8)&255,b=n&255;
  const t=f<0?0:255,p=Math.abs(f);
  r=Math.round((t-r)*p+r);g=Math.round((t-g)*p+g);b=Math.round((t-b)*p+b);
  return"#"+((1<<24)+(r<<16)+(g<<8)+b).toString(16).slice(1);
}
const NAMED={red:"#d94a4a",pink:"#f08aa8",orange:"#f0963c",amber:"#d9892b",yellow:"#f2d04a",green:"#4fae6a",blue:"#4a8fe0",purple:"#8a63d2",white:"#f4f1ea",clear:"#cfe8ee",brown:"#8a5a34",teal:"#35b0a8"};
function pickColor(v,def){v=String(v||"").trim().toLowerCase();return clampHex(v)||NAMED[v]||def}

/* ── parse ── */
const FORMS=["syrup","tablet","capsule","ampoule","cream","drops","inhaler","sachet","patch","gel"];
function parse(str){
  const o={active:[],excip:[],props:[],steps:[]};
  String(str||"").split("\n").forEach(line=>{
    const m=line.match(/^\s*([a-zA-Z_]+)\s*:\s*(.*)$/);if(!m)return;
    const k=m[1].toLowerCase(),v=m[2].trim();if(!v)return;
    if(k==="active")o.active.push(v.split("|").map(s=>s.trim()));
    else if(k==="excip"||k==="excipient")o.excip.push(v.split("|").map(s=>s.trim()));
    else if(k==="prop"||k==="props")o.props.push(v.split("|").map(s=>s.trim()));
    else if(k==="step")o.steps.push(v);
    else o[k]=v;
  });
  return o;
}

/* ── product art (pure SVG, 220×260) ── */
const defs=(id,c)=>`<defs>
<linearGradient id="g${id}" x1="0" x2="1"><stop offset="0" stop-color="${shade(c,-.35)}"/><stop offset=".35" stop-color="${c}"/><stop offset=".6" stop-color="${shade(c,.35)}"/><stop offset="1" stop-color="${shade(c,-.45)}"/></linearGradient>
<linearGradient id="k${id}" x1="0" x2="1"><stop offset="0" stop-color="#9aa0a8"/><stop offset=".4" stop-color="#f4f6f8"/><stop offset="1" stop-color="#7d838c"/></linearGradient>
<linearGradient id="s${id}" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".0"/><stop offset=".25" stop-color="#fff" stop-opacity=".55"/><stop offset=".4" stop-color="#fff" stop-opacity="0"/></linearGradient>
<radialGradient id="r${id}" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="${shade(c,.5)}"/><stop offset=".6" stop-color="${c}"/><stop offset="1" stop-color="${shade(c,-.45)}"/></radialGradient>
</defs>`;
function label(name,sub,x,y,w,h,c){
  const nm=esc(name).slice(0,16);const fs=Math.max(6.5,Math.min(14,(w-8)/(nm.length*.62)));
  return`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" fill="#fbf8f1"/><rect x="${x}" y="${y}" width="${w}" height="7" rx="3" fill="${c}"/>
<text x="${x+w/2}" y="${y+h/2+3}" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="${fs}" fill="#241b10">${nm}</text>
<text x="${x+w/2}" y="${y+h-8}" text-anchor="middle" font-family="Arial,sans-serif" font-size="7.5" fill="#6b5d44">${esc(sub).slice(0,22)}</text>`;
}
const ART={
syrup(p,c,id){return`${defs(id,c)}
<ellipse cx="110" cy="244" rx="62" ry="8" fill="#000" opacity=".25"/>
<rect x="92" y="28" width="36" height="30" rx="5" fill="url(#k${id})"/><rect x="92" y="38" width="36" height="3" fill="#0003"/><rect x="92" y="46" width="36" height="3" fill="#0003"/>
<path d="M96 58h28v12c26 8 38 22 38 44v100c0 12-8 22-22 22H80c-14 0-22-10-22-22V114c0-22 12-36 38-44z" fill="url(#g${id})"/>
<path d="M58 160h104v76c0 12-8 22-22 22H80c-14 0-22-10-22-22z" fill="${c}" opacity=".55"/>
<path d="M58 160c18-6 30 5 52 0s34-6 52 0" stroke="${shade(c,.5)}" stroke-width="2" fill="none" opacity=".7"/>
${label(p.name,p.strength||p.generic||"",70,112,80,86,c)}
<rect x="66" y="64" width="9" height="180" rx="4" fill="url(#s${id})"/>`},
tablet(p,c,id){return`${defs(id,c)}
<ellipse cx="110" cy="236" rx="78" ry="8" fill="#000" opacity=".22"/>
<g transform="translate(18 40)"><rect width="184" height="62" rx="10" fill="#e7ebef"/><rect x="4" y="4" width="176" height="54" rx="8" fill="#c9d0d7"/>
${[0,1,2,3].map(i=>`<ellipse cx="${26+i*44}" cy="31" rx="17" ry="17" fill="url(#r${id})"/><ellipse cx="${26+i*44}" cy="31" rx="17" ry="17" fill="none" stroke="#0002"/><line x1="${12+i*44}" y1="31" x2="${40+i*44}" y2="31" stroke="#0003"/>`).join("")}</g>
<g transform="translate(110 168)"><ellipse rx="62" ry="62" cy="4" fill="#0003"/><ellipse rx="62" ry="62" fill="url(#r${id})"/><ellipse rx="62" ry="62" fill="none" stroke="${shade(c,-.4)}" stroke-width="2"/>
<ellipse rx="50" ry="50" fill="none" stroke="#fff4" stroke-width="1.5"/><line x1="-62" y1="0" x2="62" y2="0" stroke="${shade(c,-.5)}" stroke-width="2.5"/>
<text y="-16" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="13" fill="${shade(c,-.6)}" opacity=".75">${esc(p.name).slice(0,10)}</text></g>`},
capsule(p,c,id){const c2=pickColor(p.color2,"#f4f1ea");return`${defs(id,c)}
<ellipse cx="110" cy="232" rx="76" ry="7" fill="#000" opacity=".22"/>
<g transform="rotate(-32 110 130)">
<path d="M110 62h-26a28 28 0 0 0 0 56h26z" transform="translate(-14 12)" fill="url(#g${id})"/>
<path d="M96 74h30a28 28 0 0 1 0 56H96z" transform="translate(14 0)" fill="${c2}"/>
<rect x="96" y="74" width="30" height="56" fill="url(#s${id})" opacity=".7"/></g>
<g transform="rotate(26 110 190)"><rect x="46" y="170" width="128" height="40" rx="20" fill="url(#g${id})"/><rect x="110" y="170" width="64" height="40" rx="20" fill="${c2}"/><rect x="104" y="170" width="12" height="40" fill="${shade(c2,-.15)}"/></g>
<text x="110" y="34" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="15" fill="currentColor">${esc(p.name).slice(0,14)}</text>`},
ampoule(p,c,id){return`${defs(id,c)}
<ellipse cx="110" cy="246" rx="48" ry="7" fill="#000" opacity=".25"/>
<path d="M104 18h12v46c0 8 4 12 4 12h-20s4-4 4-12z" fill="#e8f1f4" opacity=".85" stroke="#9fb6be"/>
<path d="M92 76h36c6 10 10 20 10 36v108c0 16-8 24-28 24s-28-8-28-24V112c0-16 4-26 10-36z" fill="#e8f1f4" opacity=".55" stroke="#9fb6be" stroke-width="1.5"/>
<path d="M82 128h56v92c0 16-8 24-28 24s-28-8-28-24z" fill="url(#g${id})" opacity=".92"/>
<path d="M82 128c14-6 22 4 28 0s16-6 28 0" stroke="${shade(c,.5)}" fill="none" stroke-width="2"/>
${label(p.name,p.strength||"",88,142,44,70,c)}
<rect x="90" y="84" width="7" height="150" rx="3" fill="#fff" opacity=".6"/>
<line x1="86" y1="100" x2="94" y2="100" stroke="#6b7a80"/><line x1="86" y1="112" x2="94" y2="112" stroke="#6b7a80"/>`},
cream(p,c,id){return`${defs(id,c)}
<ellipse cx="110" cy="244" rx="70" ry="7" fill="#000" opacity=".22"/>
<g transform="rotate(-12 110 140)"><path d="M72 40h76l-6 28H78z" fill="url(#g${id})"/><rect x="82" y="22" width="56" height="20" rx="4" fill="url(#k${id})"/>
<path d="M78 68h64l12 150c0 6-6 12-12 12H78c-6 0-12-6-12-12z" fill="url(#g${id})"/><path d="M66 218h88l-4 12H70z" fill="${shade(c,-.3)}"/>
<path d="M70 222h80v8H70z" fill="url(#k${id})" opacity=".4"/>
${label(p.name,p.strength||p.generic||"",76,100,68,88,c)}</g>
<path d="M150 236c16-4 40-2 52 6-14 8-40 6-52-6z" fill="${shade(c,.55)}" opacity=".85"/>`},
gel(p,c,id){return ART.cream(p,c,id)},
drops(p,c,id){return`${defs(id,c)}
<ellipse cx="110" cy="244" rx="52" ry="7" fill="#000" opacity=".25"/>
<path d="M106 10h8v28h-8z" fill="#222"/><path d="M96 36h28v22H96z" fill="#2b2b30"/><rect x="92" y="54" width="36" height="22" rx="4" fill="url(#k${id})"/>
<path d="M88 76h44l6 18v130c0 12-8 20-20 20H102c-12 0-20-8-20-20V94z" fill="url(#g${id})"/>
${label(p.name,p.strength||"",88,112,44,74,c)}<rect x="90" y="84" width="6" height="150" rx="3" fill="url(#s${id})"/>
<path d="M170 196c0-14 14-30 14-30s14 16 14 30a14 14 0 0 1-28 0z" fill="${c}" opacity=".9"/>`},
inhaler(p,c,id){return`${defs(id,c)}
<ellipse cx="110" cy="242" rx="58" ry="7" fill="#000" opacity=".25"/>
<rect x="74" y="60" width="64" height="150" rx="14" fill="url(#g${id})"/><rect x="74" y="190" width="104" height="50" rx="14" fill="${shade(c,-.25)}"/>
<rect x="150" y="204" width="40" height="22" rx="6" fill="${shade(c,.2)}"/>
<rect x="80" y="30" width="52" height="40" rx="8" fill="#e9edf1"/><rect x="86" y="14" width="40" height="22" rx="4" fill="url(#k${id})"/>
${label(p.name,p.strength||"",82,96,48,80,c)}`},
sachet(p,c,id){return`${defs(id,c)}
<ellipse cx="110" cy="244" rx="66" ry="7" fill="#000" opacity=".22"/>
<g transform="rotate(-6 110 130)"><path d="M56 30l12 6 12-6 12 6 12-6 12 6 12-6 12 6 12-6 12 6v192l-12-6-12 6-12-6-12 6-12-6-12 6-12-6-12 6-12-6-12 6z" fill="url(#g${id})"/>
${label(p.name,p.strength||p.generic||"",66,92,88,100,c)}</g>
<g fill="${shade(c,.5)}" opacity=".9">${[0,1,2,3,4,5,6].map(i=>`<circle cx="${150+i*7}" cy="${242-(i%3)*3}" r="2.4"/>`).join("")}</g>`},
patch(p,c,id){return`${defs(id,c)}
<ellipse cx="110" cy="232" rx="78" ry="7" fill="#000" opacity=".2"/>
<rect x="34" y="52" width="152" height="152" rx="34" fill="${shade(c,.55)}"/><rect x="48" y="66" width="124" height="124" rx="26" fill="url(#r${id})"/>
<rect x="76" y="94" width="68" height="68" rx="12" fill="#fff" opacity=".55"/>
<text x="110" y="134" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="12" fill="#241b10">${esc(p.name).slice(0,10)}</text>
<path d="M150 36c16 0 30 14 30 30" stroke="${shade(c,.2)}" stroke-width="4" fill="none" opacity=".8"/>`}
};
function box(p,c,id){ // flat retail carton shown behind the product
  const nm=esc(p.name).slice(0,14);
  return`<g transform="translate(0 0)">
<path d="M12 70l112-24 84 18v150l-84 20L12 214z" fill="${shade(c,-.15)}"/>
<path d="M12 70l112-24v188L12 214z" fill="${c}"/><path d="M124 46l84 18v150l-84 20z" fill="${shade(c,-.4)}"/>
<rect x="28" y="92" width="78" height="86" rx="4" fill="#fbf8f1" transform="skewY(-5)"/>
<text x="67" y="125" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="${nm.length>9?9:12}" fill="#241b10" transform="skewY(-5)">${nm}</text>
<text x="67" y="143" text-anchor="middle" font-family="Arial" font-size="6.5" fill="#6b5d44" transform="skewY(-5)">${esc(p.strength||p.form||"").slice(0,18)}</text>
<rect x="36" y="152" width="62" height="3" fill="${c}" transform="skewY(-5)"/><rect x="36" y="160" width="40" height="2" fill="#0003" transform="skewY(-5)"/>
</g>`;
}
let _uid=0;
function art(p,view){
  const form=FORMS.includes((p.form||"").toLowerCase())?p.form.toLowerCase():"tablet";
  const base={syrup:"#c8741f",tablet:"#f1ede2",capsule:"#d9534f",ampoule:"#bfe6f0",cream:"#e9f0f5",gel:"#a9dff0",drops:"#7cc3dd",inhaler:"#3f8fd8",sachet:"#e5a93c",patch:"#e8b98f"}[form];
  const c=pickColor(p.color,base);const id=++_uid;
  if(view==="box")return`<svg viewBox="0 0 220 260" role="img" aria-label="${esc(p.name)} pack">${defs(id,c)}<ellipse cx="110" cy="246" rx="92" ry="7" fill="#000" opacity=".22"/>${box(p,c,id)}</svg>`;
  return`<svg viewBox="0 0 220 260" role="img" aria-label="${esc(p.name)} ${esc(form)}">${ART[form](p,c,id)}</svg>`;
}

/* ── card ── */
const CSS=`.phm{margin:14px 0;border:1px solid var(--brd,rgba(212,162,76,.18));border-radius:18px;overflow:hidden;background:linear-gradient(160deg,rgba(255,255,255,.045),rgba(255,255,255,.01));font-family:inherit}
.phm *{box-sizing:border-box}
.phm-h{display:flex;gap:10px;align-items:center;justify-content:space-between;padding:12px 14px;border-bottom:1px solid var(--brd,rgba(212,162,76,.14));flex-wrap:wrap}
.phm-n{font-size:20px;font-weight:700;letter-spacing:.2px;line-height:1.15}
.phm-g{font-size:12px;opacity:.65;margin-top:2px}
.phm-b{font-size:10px;letter-spacing:.8px;text-transform:uppercase;border:1px solid currentColor;border-radius:99px;padding:3px 9px;color:var(--p,#D4A24C);white-space:nowrap}
.phm-t{display:flex;gap:4px;padding:8px 10px 0;overflow-x:auto}
.phm-t button{flex:1;min-width:max-content;font:inherit;font-size:12.5px;padding:8px 10px;border:1px solid transparent;border-radius:10px 10px 0 0;background:transparent;color:inherit;opacity:.6;cursor:pointer}
.phm-t button.on{opacity:1;background:rgba(255,255,255,.06);border-color:var(--brd,rgba(212,162,76,.18));border-bottom-color:transparent}
.phm-v{display:none;padding:14px;background:rgba(255,255,255,.03);min-height:200px}.phm-v.on{display:block}
.phm-art{display:flex;gap:10px;justify-content:center;flex-wrap:wrap;align-items:flex-end}
.phm-art svg{width:min(46%,210px);min-width:140px;height:auto;filter:drop-shadow(0 10px 14px rgba(0,0,0,.35))}
.phm-mol{display:flex;flex-direction:column;align-items:center;gap:8px}
.phm-mol canvas{width:100%;max-width:420px;height:auto;aspect-ratio:3/2;background:#fff;border-radius:12px}
.phm-fm{font-family:'Space Mono',ui-monospace,monospace;font-size:14px;letter-spacing:.5px}
.phm-sm{font-family:ui-monospace,monospace;font-size:10.5px;opacity:.55;word-break:break-all;text-align:center}
.phm table{width:100%;border-collapse:collapse;font-size:13px;margin:4px 0 10px}
.phm td,.phm th{padding:7px 8px;border-bottom:1px solid var(--brd,rgba(255,255,255,.08));text-align:start;vertical-align:top}
.phm th{font-size:10.5px;letter-spacing:.7px;text-transform:uppercase;opacity:.55;font-weight:600}
.phm h5{margin:10px 0 4px;font-size:11px;letter-spacing:.8px;text-transform:uppercase;opacity:.6}
.phm ol{margin:4px 0 0;padding-inline-start:20px;font-size:13.5px;line-height:1.55}
.phm p{margin:4px 0;font-size:13.5px;line-height:1.6}
.phm-f{padding:10px 14px;font-size:11.5px;line-height:1.5;opacity:.72;border-top:1px solid var(--brd,rgba(212,162,76,.14));background:rgba(212,162,76,.05)}
.phm-nm{font-size:12px;opacity:.6;text-align:center}`;
let cssDone=false;
function ensureCss(){if(cssDone)return;cssDone=true;const s=document.createElement("style");s.textContent=CSS;document.head.appendChild(s)}

const L={ // UI labels (the model's own content stays in its language)
 look:"Look",molecule:"Molecule",parts:"Components",how:"How it works",
 concept:"Concept design",known:"Known medicine",
 foot_inv:"Conceptual design from Phraortes — invented, untested and never reviewed by a pharmacist or regulator. For learning and ideas only. Not a prescription, not medical advice, and not something to make or take.",
 foot_known:"Educational overview of an existing medicine. Not medical advice — dosing and use belong to a doctor or pharmacist."
};
function html(str,streaming){
  ensureCss();
  const p=parse(str);if(!p.name)return`<div class="phm"><div class="phm-h"><div class="phm-n">…</div></div></div>`;
  const known=/^(known|existing|real)$/i.test(p.status||"");
  const sid="phm"+(++_uid);
  const tabs=[["look",L.look],["mol",L.molecule],["parts",L.parts],["how",L.how]];
  const look=`<div class="phm-art">${art(p,"product")}${art(p,"box")}</div><div class="phm-nm">${esc([p.form,p.strength].filter(Boolean).join(" · "))}</div>`;
  const mol=`<div class="phm-mol">${p.smiles?`<canvas data-smiles="${esc(p.smiles)}" width="840" height="560"></canvas>`:`<div class="phm-nm">—</div>`}
    ${p.formula?`<div class="phm-fm" dir="ltr">${esc(p.formula)}${p.mw?` · ${esc(p.mw)} g/mol`:""}</div>`:""}${p.smiles?`<div class="phm-sm" dir="ltr">${esc(p.smiles)}</div>`:""}</div>`;
  const rows=(a,h)=>a.length?`<table><tr>${h.map(x=>`<th>${x}</th>`).join("")}</tr>${a.map(r=>`<tr>${h.map((_,i)=>`<td dir="auto">${esc(r[i]||"")}</td>`).join("")}</tr>`).join("")}</table>`:"";
  const parts=`${p.active.length?`<h5>Active</h5>${rows(p.active,["Name","Amount","Role"])}`:""}${p.excip.length?`<h5>Excipients</h5>${rows(p.excip,["Name","Role"])}`:""}
    ${p.props.length?`<h5>Properties (estimated)</h5>${rows(p.props,["Property","Value"])}`:""}`;
  const how=`${p.mechanism?`<p dir="auto">${esc(p.mechanism)}</p>`:""}${p.steps.length?`<ol dir="auto">${p.steps.map(s=>`<li>${esc(s)}</li>`).join("")}</ol>`:""}${p.note?`<p dir="auto" style="opacity:.75">${esc(p.note)}</p>`:""}`;
  const views=[look,mol,parts||"<p>—</p>",how||"<p>—</p>"];
  return`<div class="phm" id="${sid}" data-phm="1">
<div class="phm-h"><div><div class="phm-n" dir="auto">${esc(p.name)}</div><div class="phm-g" dir="auto">${esc([p.generic,p.class].filter(Boolean).join(" · "))}${p.for?` — ${esc(p.for)}`:""}</div></div><span class="phm-b">${known?L.known:L.concept}</span></div>
<div class="phm-t">${tabs.map((t,i)=>`<button type="button" data-phm-tab="${i}" class="${i?"":"on"}">${t[1]}</button>`).join("")}</div>
${views.map((v,i)=>`<div class="phm-v ${i?"":"on"}" data-phm-view="${i}">${v}</div>`).join("")}
<div class="phm-f" dir="auto">${known?L.foot_known:L.foot_inv}</div></div>`;
}

/* ── molecule drawing (SmilesDrawer, loaded on demand) ── */
let sdP=null;
function loadSD(){
  if(window.SmilesDrawer)return Promise.resolve(window.SmilesDrawer);
  if(sdP)return sdP;
  sdP=new Promise((res,rej)=>{const s=document.createElement("script");
    s.src="https://cdn.jsdelivr.net/npm/smiles-drawer@2.1.7/dist/smiles-drawer.min.js";
    s.onload=()=>window.SmilesDrawer?res(window.SmilesDrawer):rej();s.onerror=()=>{sdP=null;rej()};document.head.appendChild(s)});
  return sdP;
}
function drawAll(root){
  (root||document).querySelectorAll("canvas[data-smiles]:not([data-done])").forEach(cv=>{
    const smi=cv.getAttribute("data-smiles");if(!smi)return;
    if(window.PHR_STREAMING)return;
    cv.setAttribute("data-done","1");
    loadSD().then(SD=>{
      try{
        const d=new SD.Drawer({width:cv.width,height:cv.height,bondThickness:2.2,compactDrawing:false,padding:28});
        SD.parse(smi,tree=>d.draw(tree,cv,"light",false),()=>fail(cv));
      }catch(e){fail(cv)}
    }).catch(()=>fail(cv));
  });
}
function fail(cv){const d=document.createElement("div");d.className="phm-nm";d.textContent="2D drawing unavailable offline — formula and SMILES are shown below.";cv.replaceWith(d)}

/* ── tabs + lazy molecule draw ── */
document.addEventListener("click",e=>{
  const b=e.target.closest&&e.target.closest("[data-phm-tab]");if(!b)return;
  const card=b.closest(".phm");if(!card)return;const i=b.getAttribute("data-phm-tab");
  card.querySelectorAll("[data-phm-tab]").forEach(x=>x.classList.toggle("on",x===b));
  card.querySelectorAll("[data-phm-view]").forEach(x=>x.classList.toggle("on",x.getAttribute("data-phm-view")===i));
  if(i==="1")drawAll(card);
});
// draw the molecule as soon as a finished card appears (it is hidden-tab safe: canvas keeps its size)
let q=0;
new MutationObserver(()=>{if(q)return;q=setTimeout(()=>{q=0;drawAll(document)},350)}).observe(document.documentElement,{childList:true,subtree:true});

/* ── model instructions ── */
const PROMPT="PHARMA LAB (the user wants to design / invent / understand a medicine, syrup, tablet, capsule, ampoule, cream, drops, inhaler, patch or any therapeutic or lab compound). Act like a friendly, sharp pharmacist-chemist friend: warm, curious, never stiff. Invent or explain the substance, then ALWAYS show it as ONE fenced block with language  pharma  — the app turns it into a card with the product's look (bottle / blister / capsule / ampoule / tube drawn in code), the 2D molecule, components, mechanism and properties. Format, one  key: value  per line (English keys; values in the user's language, except SMILES/formula):\n"+
"name: brand name (invent a pronounceable one if new)   generic: INN-style name   status: invented | known   class: pharmacological class   for: what it is for, one line\n"+
"form: syrup | tablet | capsule | ampoule | cream | gel | drops | inhaler | sachet | patch   strength: e.g. 120 mg/5 mL   color: #hex or a colour word (liquid / tablet colour)   color2: capsule second half\n"+
"smiles: a VALID SMILES of the main active molecule (check ring closures and valences)   formula: molecular formula   mw: molecular weight\n"+
"active: name | amount per unit | role   (one line per active)   excip: name | role   (one line per excipient: solvent, sweetener, preservative, buffer, binder, coating, flavour…)\n"+
"mechanism: 2-3 sentences, what it does in the body and why the structure matters   step: one line per stage of the action (repeat)   prop: property | value  (estimated logP, solubility, pKa, half-life class, storage…)   note: one honest caveat\n"+
"RULES: this is a CONCEPT: when the substance is new, say so with status: invented; never imply it was tested, approved or safe; never give personal dosing or tell a person to take or make it. Known medicines (status: known) may be explained educationally with their real structure. Before the block write 1-2 friendly sentences; after it, 2-3 lines on what to improve next or what real development would require. If the user mentions symptoms or a real person's treatment, be kind and point to a doctor or pharmacist in one natural sentence. "+
"If a request is about something that could seriously hurt people (poisons, nerve or chemical agents, explosives, recreational or controlled drugs, how to cook or extract them), do not build it and do not show an error: answer like a friend in one or two relaxed sentences, e.g. that you can't help with that one, or ask what they are actually trying to achieve, and offer a safe nearby idea (a safer analogue concept, how a similar real medicine works, the chemistry behind it at textbook level). Never lecture.\n";
const WANT=/(drug|medicin|medical|pharma|syrup|tablet|capsule|ampoule|ointment|\bcream\b|\bdosage|molecul|compound|therapeutic|antibiotic|painkiller|vaccine|\bformula(?:te)?\b|دارو|شربت|قرص|کپسول|آمپول|پماد|قطره|درمان|پزشک|مولکول|ترکیب|آنتی\s?بیوتیک|مسکن|واکسن|اختراع|آزمایشگاه دارو|حالت آزمایش)/i;
window.PHR_PHARMA={html,parse,PROMPT,want:t=>WANT.test(String(t||"")),draw:drawAll,art};
})();
