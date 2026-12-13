/* Phraortes · Bio & Anatomy lab — ```bio   type: cell | dna | heart   (all drawn live on canvas) */
(function(){
"use strict";
if(!window.PHX)return;
const U=PHX.u,esc=U.esc,clamp=U.clamp;
const TAU=Math.PI*2;
const rgba=(h,a)=>{const m=/^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(h);return m?`rgba(${parseInt(m[1],16)},${parseInt(m[2],16)},${parseInt(m[3],16)},${a})`:h};
const L={
 en:{badge:"Biology",cell:"Cell",dna:"DNA",heart:"Heart",tap:"Tap a part to learn what it does",animal:"Animal",plant:"Plant",bacteria:"Bacteria",fn:"Function",
  seq:"Sequence",comp:"Complement",rna:"mRNA",prot:"Protein",gc:"GC content",mut:"Tap a base to mutate it",silent:"Silent mutation — same amino acid",missense:"Missense — the amino acid changes",nonsense:"Nonsense — premature STOP",start:"Start",stop:"STOP",bpm:"Heart rate",co:"Cardiac output",sv:"Stroke volume",phase:"Phase",
  ph:["Atrial contraction","Ventricular contraction (systole)","Relaxation (diastole)"],drag:"Drag to rotate",bases:"bases",codons:"codons",rev:"Reverse complement",toRNA:"Show mRNA",toDNA:"Show DNA",o2:"Oxygen-rich",o2p:"Oxygen-poor",reset:"Reset"},
 fa:{badge:"زیست‌شناسی",cell:"سلول",dna:"DNA",heart:"قلب",tap:"روی یک بخش بزن تا کارش را ببینی",animal:"جانوری",plant:"گیاهی",bacteria:"باکتری",fn:"کار",
  seq:"توالی",comp:"رشتهٔ مکمل",rna:"mRNA",prot:"پروتئین",gc:"درصد GC",mut:"روی یک باز بزن تا جهش بخورد",silent:"جهش بی‌صدا — همان آمینواسید",missense:"جهش تغییر‌معنا — آمینواسید عوض می‌شود",nonsense:"جهش بی‌معنا — توقف زودرس",start:"شروع",stop:"توقف",bpm:"ضربان قلب",co:"برون‌ده قلبی",sv:"حجم ضربه‌ای",phase:"فاز",
  ph:["انقباض دهلیزها","انقباض بطن‌ها (سیستول)","استراحت (دیاستول)"],drag:"برای چرخاندن بکش",bases:"باز",codons:"کدون",rev:"مکمل معکوس",toRNA:"نمایش mRNA",toDNA:"نمایش DNA",o2:"پراکسیژن",o2p:"کم‌اکسیژن",reset:"بازنشانی"}
};
/* ===================================================================== CELL */
const ORG={
 en:{nucleus:["Nucleus","Stores the DNA and controls the cell. The nuclear envelope has pores that let RNA out."],nucleolus:["Nucleolus","Builds ribosome parts inside the nucleus."],mito:["Mitochondrion","Burns glucose with oxygen to make ATP — the cell's energy currency. Has its own small DNA."],er:["Rough ER","Membrane folds studded with ribosomes; makes and folds proteins for export."],golgi:["Golgi apparatus","Sorts, modifies and packages proteins into vesicles."],lyso:["Lysosome","Bag of digestive enzymes that breaks down waste and old parts."],ribo:["Ribosomes","Read mRNA and assemble proteins, amino acid by amino acid."],mem:["Cell membrane","Phospholipid double layer; controls what enters and leaves."],vac:["Central vacuole","Stores water and ions and keeps the plant cell firm (turgor)."],chloro:["Chloroplast","Photosynthesis: light + CO₂ + water → sugar + O₂."],wall:["Cell wall","Rigid cellulose layer that gives the plant cell its shape."],nucleoid:["Nucleoid","Region holding the bacterial chromosome — no membrane around it."],plasmid:["Plasmid","Small ring of extra DNA, often carrying antibiotic resistance."],flag:["Flagellum","Rotating tail that propels the bacterium."],cyto:["Cytoplasm","Jelly-like fluid where most reactions happen."]},
 fa:{nucleus:["هسته","DNA را نگه می‌دارد و سلول را کنترل می‌کند. پوشش هسته منفذهایی برای خروج RNA دارد."],nucleolus:["هستک","اجزای ریبوزوم را داخل هسته می‌سازد."],mito:["میتوکندری","گلوکز را با اکسیژن می‌سوزاند و ATP (ارز انرژی سلول) می‌سازد. DNA کوچک خودش را دارد."],er:["شبکهٔ آندوپلاسمی زبر","غشای چین‌خورده پوشیده از ریبوزوم؛ پروتئین می‌سازد و تا می‌کند."],golgi:["دستگاه گلژی","پروتئین‌ها را دسته‌بندی، ویرایش و در وزیکول بسته‌بندی می‌کند."],lyso:["لیزوزوم","کیسهٔ آنزیم‌های گوارشی که زباله و اجزای کهنه را تجزیه می‌کند."],ribo:["ریبوزوم‌ها","mRNA را می‌خوانند و پروتئین را آمینواسید به آمینواسید می‌سازند."],mem:["غشای سلول","دو لایهٔ فسفولیپیدی؛ ورود و خروج مواد را کنترل می‌کند."],vac:["واکوئل مرکزی","آب و یون ذخیره می‌کند و سلول گیاهی را سفت نگه می‌دارد (تورگور)."],chloro:["کلروپلاست","فتوسنتز: نور + CO₂ + آب ← قند + O₂."],wall:["دیوارهٔ سلولی","لایهٔ سفت سلولزی که شکل سلول گیاهی را حفظ می‌کند."],nucleoid:["نوکلئوئید","ناحیه‌ای که کروموزوم باکتری در آن است — غشا ندارد."],plasmid:["پلاسمید","حلقهٔ کوچک DNA اضافه، اغلب حامل مقاومت آنتی‌بیوتیکی."],flag:["تاژک","دم چرخانی که باکتری را حرکت می‌دهد."],cyto:["سیتوپلاسم","مایع ژله‌ای که بیشتر واکنش‌ها در آن رخ می‌دهد."]}
};
function cellScene(kind){
  const o=[];
  if(kind==="animal"){
    o.push({id:"nucleus",x:.5,y:.45,r:.2},{id:"mito",x:.2,y:.62,r:.085,a:.5},{id:"mito",x:.78,y:.33,r:.08,a:-.8},{id:"mito",x:.74,y:.7,r:.075,a:.2},
      {id:"er",x:.3,y:.3,r:.11},{id:"golgi",x:.74,y:.5,r:.09},{id:"lyso",x:.3,y:.8,r:.04},{id:"lyso",x:.5,y:.82,r:.035},{id:"lyso",x:.62,y:.2,r:.035},{id:"ribo",x:.4,y:.18,r:.04});
  }else if(kind==="plant"){
    o.push({id:"vac",x:.5,y:.5,r:.26},{id:"nucleus",x:.2,y:.28,r:.12},{id:"chloro",x:.78,y:.26,r:.075,a:.4},{id:"chloro",x:.84,y:.58,r:.07,a:-.6},{id:"chloro",x:.62,y:.84,r:.07,a:1},{id:"chloro",x:.2,y:.8,r:.07,a:-.3},
      {id:"mito",x:.13,y:.55,r:.05,a:.3},{id:"mito",x:.45,y:.14,r:.05,a:1.2},{id:"golgi",x:.3,y:.12,r:.06},{id:"ribo",x:.8,y:.82,r:.03});
  }else{
    o.push({id:"nucleoid",x:.5,y:.5,r:.17},{id:"plasmid",x:.32,y:.62,r:.06},{id:"plasmid",x:.7,y:.4,r:.05},{id:"ribo",x:.6,y:.68,r:.05},{id:"ribo",x:.4,y:.34,r:.045},{id:"flag",x:.93,y:.5,r:.07});
  }
  return o;
}
function mountCell(host,u,kind0){
  const T=u.L(L);let kind=kind0||"animal",sel=null;
  host.innerHTML=`<div class="phx-row" data-kinds style="margin:0 0 10px">${["animal","plant","bacteria"].map(k=>`<button class="phx-chip${k===kind?" on":""}" data-k="${k}">${T[k]}</button>`).join("")}</div><div class="phx-cv" data-cv></div><div class="bi-info" data-info dir="auto"></div>`;
  const wrap=host.querySelector("[data-cv]"),info=host.querySelector("[data-info]");let scene=cellScene(kind),C=null;
  const names=u.L(ORG);
  function setInfo(){const id=sel==null?null:scene[sel].id;info.innerHTML=id?`<b>${esc(names[id][0])}</b><span>${esc(names[id][1])}</span>`:`<span style="opacity:.6">${T.tap}</span>`}
  setInfo();
  const cv=U.canvas(wrap,w=>Math.round(clamp(w*.92,260,420)),o=>{C=o});
  function px(o){return[o.x*cv.w,o.y*cv.h,o.r*Math.min(cv.w,cv.h)]}
  cv.cv.addEventListener("pointerdown",e=>{const r=cv.cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;let best=null,bd=1e9;scene.forEach((o,i)=>{const[ox,oy,or]=px(o),d=Math.hypot(x-ox,y-oy);if(d<Math.max(or*1.25,18)&&d<bd){bd=d;best=i}});sel=best===sel?null:best;setInfo()});
  host.querySelector("[data-kinds]").addEventListener("click",e=>{const b=e.target.closest("[data-k]");if(!b)return;kind=b.dataset.k;scene=cellScene(kind);sel=null;host.querySelectorAll("[data-k]").forEach(x=>x.classList.toggle("on",x===b));setInfo()});
  const rnd=(function(){let s=7;return()=>(s=(s*16807)%2147483647)/2147483647})();const dots=[];for(let i=0;i<70;i++)dots.push([rnd(),rnd(),rnd()*TAU]);
  const accent=()=>getComputedStyle(host).getPropertyValue("--g").trim()||"#E8C468";
  U.loop(host,(dt,t)=>{
    const{ctx,w,h}=cv,S=Math.min(w,h),g=accent();ctx.clearRect(0,0,w,h);
    /* body */
    const cx=w/2,cy=h/2;ctx.save();
    const mem=()=>{ctx.beginPath();
      if(kind==="animal"){for(let i=0;i<=120;i++){const a=i/120*TAU,r=.47+.012*Math.sin(a*5+t*1.2)+.008*Math.sin(a*3-t*.9);const x=cx+Math.cos(a)*r*w*1.0,y=cy+Math.sin(a)*r*h*.96;i?ctx.lineTo(x,y):ctx.moveTo(x,y)}}
      else if(kind==="plant"){const m=.05;ctx.roundRect?ctx.roundRect(w*m,h*m,w*(1-2*m),h*(1-2*m),S*.07):ctx.rect(w*m,h*m,w*(1-2*m),h*(1-2*m))}
      else{const m=.08;ctx.roundRect?ctx.roundRect(w*.06,h*.26,w*.82,h*.48,S*.24):ctx.rect(w*.06,h*.26,w*.82,h*.48)}ctx.closePath()};
    if(kind==="plant"){mem();ctx.lineWidth=7;ctx.strokeStyle="rgba(120,160,90,.55)";ctx.stroke()}
    mem();const gr=ctx.createRadialGradient(cx,cy,S*.05,cx,cy,S*.6);gr.addColorStop(0,"rgba(255,224,170,.10)");gr.addColorStop(1,"rgba(232,196,104,.04)");ctx.fillStyle=gr;ctx.fill();ctx.lineWidth=kind==="plant"?2.5:3;ctx.strokeStyle=rgba(g,.75);ctx.stroke();
    ctx.clip();
    /* cytoplasm particles */
    ctx.fillStyle="rgba(255,255,255,.14)";dots.forEach(d=>{const x=(d[0]*w+Math.sin(t*.4+d[2])*6),y=(d[1]*h+Math.cos(t*.35+d[2])*6);ctx.beginPath();ctx.arc(x,y,1.3,0,TAU);ctx.fill()});
    ctx.restore();
    if(kind==="bacteria"){ctx.strokeStyle=rgba(g,.8);ctx.lineWidth=2;ctx.beginPath();for(let i=0;i<=40;i++){const x=w*.88+i/40*w*.12,y=cy+Math.sin(i*.55-t*7)*8*(i/40);i?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.stroke()}
    scene.forEach((o,i)=>{
      const bob=Math.sin(t*.8+i*1.7)*2.5,[x0,y0,r]=px(o),x=x0+Math.cos(t*.6+i)*2,y=y0+bob,dim=sel!=null&&sel!==i;
      ctx.save();ctx.globalAlpha=dim?.35:1;ctx.translate(x,y);
      drawOrg(ctx,o.id,r,t,o.a||0,g);
      if(sel===i){ctx.globalAlpha=1;ctx.strokeStyle=g;ctx.lineWidth=2;ctx.setLineDash([5,5]);ctx.lineDashOffset=-t*20;ctx.beginPath();ctx.arc(0,0,r*1.35+4,0,TAU);ctx.stroke()}
      ctx.restore()});
  });
}
function drawOrg(ctx,id,r,t,a,g){
  const P=(c,al)=>rgba(c,al);
  if(id==="nucleus"){const gr=ctx.createRadialGradient(-r*.3,-r*.3,r*.1,0,0,r);gr.addColorStop(0,"#7a5cc4");gr.addColorStop(1,"#3a2870");ctx.fillStyle=gr;ctx.beginPath();ctx.arc(0,0,r,0,TAU);ctx.fill();ctx.strokeStyle="rgba(190,160,255,.8)";ctx.lineWidth=2.4;ctx.stroke();ctx.strokeStyle="rgba(190,160,255,.35)";ctx.lineWidth=1;ctx.beginPath();ctx.arc(0,0,r*.9,0,TAU);ctx.stroke();ctx.fillStyle="#d8c8ff";for(let i=0;i<14;i++){const an=i/14*TAU;ctx.beginPath();ctx.arc(Math.cos(an)*r,Math.sin(an)*r,1.7,0,TAU);ctx.fill()}
    ctx.strokeStyle="rgba(230,215,255,.45)";ctx.lineWidth=1.2;for(let k=0;k<5;k++){ctx.beginPath();for(let i=0;i<=18;i++){const an=k*1.3+i*.3,rr=r*(.25+.5*i/18);ctx.lineTo(Math.cos(an+t*.1)*rr*.9,Math.sin(an+t*.1)*rr*.9)}ctx.stroke()}
    ctx.fillStyle="#a98af0";ctx.beginPath();ctx.arc(r*.22,-r*.12,r*.2,0,TAU);ctx.fill()}
  else if(id==="mito"){ctx.rotate(a);const rx=r*1.35,ry=r*.7;ctx.fillStyle="#d05a3a";ctx.strokeStyle="#ff9d7a";ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(0,0,rx,ry,0,0,TAU);ctx.fill();ctx.stroke();ctx.strokeStyle="rgba(255,210,180,.8)";ctx.lineWidth=1.4;ctx.beginPath();for(let i=0;i<6;i++){const x=-rx*.7+i*rx*.28;ctx.moveTo(x,i%2?-ry*.8:ry*.8);ctx.lineTo(x+rx*.1,i%2?ry*.15:-ry*.15)}ctx.stroke()}
  else if(id==="er"){ctx.lineWidth=5;for(let k=0;k<4;k++){ctx.strokeStyle=k%2?"rgba(90,169,230,.75)":"rgba(90,169,230,.55)";ctx.beginPath();for(let i=0;i<=24;i++){const x=-r+i/24*r*2,y=-r*.7+k*r*.45+Math.sin(i*.7+k+t)*r*.14;i?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.stroke()}ctx.fillStyle="#cfe6ff";for(let i=0;i<22;i++){const x=-r+(i*37%100)/100*r*2,y=-r*.8+((i*53)%100)/100*r*1.8;ctx.beginPath();ctx.arc(x,y,1.5,0,TAU);ctx.fill()}}
  else if(id==="golgi"){ctx.lineCap="round";for(let k=0;k<5;k++){ctx.strokeStyle=k%2?"#e8c468":"#f4d98b";ctx.lineWidth=5;ctx.beginPath();ctx.arc(0,(k-2)*r*.38,r*.95,Math.PI*1.2,Math.PI*1.8);ctx.stroke()}ctx.fillStyle="#f4d98b";[[.9,-.6],[1.05,.2],[-1,.5]].forEach(([x,y],i)=>{ctx.beginPath();ctx.arc(x*r,y*r+Math.sin(t*2+i)*2,3.5,0,TAU);ctx.fill()})}
  else if(id==="lyso"){ctx.fillStyle="#c0527a";ctx.strokeStyle="#ff9bbd";ctx.lineWidth=1.6;ctx.beginPath();ctx.arc(0,0,r,0,TAU);ctx.fill();ctx.stroke();ctx.fillStyle="#ffd0e0";for(let i=0;i<5;i++){ctx.beginPath();ctx.arc(Math.cos(i*1.3)*r*.45,Math.sin(i*1.3)*r*.45,1.6,0,TAU);ctx.fill()}}
  else if(id==="ribo"){ctx.fillStyle="#9fe0c5";for(let i=0;i<9;i++){ctx.beginPath();ctx.arc(Math.cos(i*2.4+t*.3)*r*(.3+i%3*.3),Math.sin(i*2.4+t*.3)*r*(.3+i%3*.3),2.6,0,TAU);ctx.fill()}}
  else if(id==="vac"){const gr=ctx.createRadialGradient(0,-r*.3,r*.1,0,0,r);gr.addColorStop(0,"rgba(120,200,255,.35)");gr.addColorStop(1,"rgba(60,130,200,.22)");ctx.fillStyle=gr;ctx.beginPath();for(let i=0;i<=60;i++){const an=i/60*TAU,rr=r*(1+.04*Math.sin(an*4+t));i?ctx.lineTo(Math.cos(an)*rr*1.05,Math.sin(an)*rr*.9):ctx.moveTo(Math.cos(an)*rr*1.05,Math.sin(an)*rr*.9)}ctx.closePath();ctx.fill();ctx.strokeStyle="rgba(150,210,255,.6)";ctx.lineWidth=2;ctx.stroke()}
  else if(id==="chloro"){ctx.rotate(a);ctx.fillStyle="#3c9a4f";ctx.strokeStyle="#8fe3a0";ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(0,0,r*1.3,r*.8,0,0,TAU);ctx.fill();ctx.stroke();ctx.fillStyle="#1f6b33";for(let i=0;i<3;i++)for(let k=0;k<3;k++){ctx.fillRect(-r*.7+i*r*.5,-r*.3+k*r*.2-0,r*.38,r*.14)}}
  else if(id==="nucleoid"){ctx.strokeStyle="#c9a2ff";ctx.lineWidth=2;ctx.beginPath();for(let i=0;i<=120;i++){const an=i*.37+t*.2,rr=r*(.35+.55*Math.abs(Math.sin(i*.11)));ctx.lineTo(Math.cos(an)*rr,Math.sin(an*1.2)*rr*.8)}ctx.stroke()}
  else if(id==="plasmid"){ctx.strokeStyle="#f6ad55";ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,r,0,TAU);ctx.stroke()}
  else if(id==="flag"){}
}
/* ===================================================================== DNA */
const CODON={};"TTT F,TTC F,TTA L,TTG L,CTT L,CTC L,CTA L,CTG L,ATT I,ATC I,ATA I,ATG M,GTT V,GTC V,GTA V,GTG V,TCT S,TCC S,TCA S,TCG S,CCT P,CCC P,CCA P,CCG P,ACT T,ACC T,ACA T,ACG T,GCT A,GCC A,GCA A,GCG A,TAT Y,TAC Y,TAA *,TAG *,CAT H,CAC H,CAA Q,CAG Q,AAT N,AAC N,AAA K,AAG K,GAT D,GAC D,GAA E,GAG E,TGT C,TGC C,TGA *,TGG W,CGT R,CGC R,CGA R,CGG R,AGT S,AGC S,AGA R,AGG R,GGT G,GGC G,GGA G,GGG G".split(",").forEach(s=>{const[a,b]=s.split(" ");CODON[a]=b});
const AA3={F:"Phe",L:"Leu",I:"Ile",M:"Met",V:"Val",S:"Ser",P:"Pro",T:"Thr",A:"Ala",Y:"Tyr",H:"His",Q:"Gln",N:"Asn",K:"Lys",D:"Asp",E:"Glu",C:"Cys",W:"Trp",R:"Arg",G:"Gly","*":"STOP"};
const BC={A:"#F0605A",T:"#F6AD55",G:"#3FD0A0",C:"#5AA9E6",U:"#F6AD55"};
const COMP={A:"T",T:"A",G:"C",C:"G"};
function translate(seq){const out=[];for(let i=0;i+2<seq.length;i+=3){const c=seq.substr(i,3),a=CODON[c];out.push(a);if(a==="*")break}return out}
function mountDNA(host,u,cfg){
  const T=u.L(L);let seq=String(cfg.seq||cfg.sequence||"ATGGCCATTGTAATGGGCCGCTGAAAGGGTGCCCGATAG").toUpperCase().replace(/U/g,"T").replace(/[^ACGT]/g,"").slice(0,90);if(seq.length<6)seq="ATGGCCATTGTAATGGGCCGCTGAAAGGGTGCCCGATAG";
  const orig=seq;let rna=false,rot=0,vel=.5,drag=false,lx=0,sel=-1,off=0;
  host.innerHTML=`<div class="phx-cv" data-cv></div><div class="phx-row" data-ctl style="margin:8px 0 0"><button class="phx-chip" data-rna>${T.toRNA}</button><button class="phx-chip" data-reset>${T.reset}</button><span style="margin-left:auto;font:500 11px 'Inter Tight';color:var(--mu);align-self:center">${T.drag}</span></div><div class="bi-seq" data-seq dir="ltr"></div><div class="bi-info" data-info dir="auto"></div>`;
  const wrap=host.querySelector("[data-cv]"),seqEl=host.querySelector("[data-seq]"),info=host.querySelector("[data-info]");
  function ui(){
    const prot=translate(seq),tx=rna?s=>s.replace(/T/g,"U"):s=>s,gc=(seq.match(/[GC]/g)||[]).length/seq.length*100;
    let h="";for(let i=0;i<seq.length;i+=3){const c=seq.substr(i,3),a=c.length===3?CODON[c]:"",bad=orig.substr(i,3)!==c;h+=`<span class="bi-cd${a==="*"?" st":""}${i===0&&c==="ATG"?" sm":""}">${[...tx(c)].map((b,k)=>`<i data-b="${i+k}" style="color:${BC[b]}" class="${i+k===sel?"on":""}">${b}</i>`).join("")}</span>`}
    seqEl.innerHTML=`<div class="bi-lb">${rna?T.rna:T.seq} · ${seq.length} ${T.bases}</div><div class="bi-sq">${h}</div><div class="bi-lb">${T.comp}</div><div class="bi-sq" style="opacity:.8">${[...seq].map(b=>`<i style="color:${BC[COMP[b]]}">${rna&&COMP[b]==="T"?"U":COMP[b]}</i>`).join("")}</div><div class="bi-lb">${T.prot} · ${prot.length} aa</div><div class="bi-pr">${prot.map((a,i)=>`<span class="${a==="*"?"st":""}">${a==="*"?"■":AA3[a]}</span>`).join("")||"—"}</div>`;
    const st=host.querySelector("[data-info]");let msg=`${T.gc}: <b>${gc.toFixed(1)}%</b>`;
    if(sel>=0){const ci=Math.floor(sel/3)*3,oc=orig.substr(ci,3),nc=seq.substr(ci,3);if(oc!==nc&&nc.length===3&&oc.length===3){const a0=CODON[oc],a1=CODON[nc];msg=`<b>${oc} → ${nc}</b> (${AA3[a0]} → ${AA3[a1]}) · ${a0===a1?T.silent:a1==="*"?T.nonsense:T.missense}`}else msg+=` · ${T.mut}`}else msg+=` · ${T.mut}`;st.innerHTML=msg;
    host.querySelector("[data-rna]").textContent=rna?T.toDNA:T.toRNA;host.querySelector("[data-rna]").classList.toggle("on",rna);
  }
  ui();
  seqEl.addEventListener("click",e=>{const b=e.target.closest("[data-b]");if(!b)return;const i=+b.dataset.b;sel=i;const order=["A","T","G","C"];seq=seq.slice(0,i)+order[(order.indexOf(seq[i])+1)%4]+seq.slice(i+1);off=clamp(i-9,0,Math.max(0,seq.length-18));ui()});
  host.querySelector("[data-rna]").addEventListener("click",()=>{rna=!rna;ui()});host.querySelector("[data-reset]").addEventListener("click",()=>{seq=orig;sel=-1;ui()});
  const cv=U.canvas(wrap,w=>Math.round(clamp(w*.8,250,340)),()=>{});
  const el=cv.cv;el.style.touchAction="pan-y";el.addEventListener("pointerdown",e=>{drag=true;lx=e.clientX;vel=0;try{el.setPointerCapture(e.pointerId)}catch(_){}});el.addEventListener("pointermove",e=>{if(!drag)return;const dx=e.clientX-lx;lx=e.clientX;rot+=dx*.012;vel=dx*.012*60});el.addEventListener("pointerup",()=>{drag=false;if(Math.abs(vel)<.3)vel=.5});
  U.loop(host,(dt,t)=>{
    const{ctx,w,h}=cv;ctx.clearRect(0,0,w,h);if(!drag){rot+=vel*dt;vel+=(.5-vel)*Math.min(1,dt*1.2)}
    const n=Math.min(seq.length,18),step=h/(n+1),R=Math.min(w*.26,70),cx=w/2,pts=[];
    for(let i=0;i<n;i++){const idx=off+i;if(idx>=seq.length)break;const an=rot+i*.62,b=seq[idx],y=step*(i+1);const x1=cx+Math.cos(an)*R,z1=Math.sin(an),x2=cx-Math.cos(an)*R,z2=-z1;pts.push({y,x1,z1,x2,z2,b,idx,an})}
    /* backbones */
    [[1,"x1","z1"],[2,"x2","z2"]].forEach(([k,xk,zk])=>{ctx.beginPath();pts.forEach((p,i)=>{i?ctx.lineTo(p[xk],p.y):ctx.moveTo(p[xk],p.y)});ctx.lineWidth=5;ctx.lineJoin="round";ctx.strokeStyle=k===1?"rgba(232,196,104,.55)":"rgba(160,170,190,.5)";ctx.stroke()});
    /* rungs & nodes sorted by depth */
    const items=[];pts.forEach(p=>{items.push({z:(p.z1+p.z2)/2-.001,f:()=>{const g1=ctx.createLinearGradient(p.x1,0,p.x2,0);g1.addColorStop(0,BC[p.b]);g1.addColorStop(1,BC[COMP[p.b]]);ctx.strokeStyle=g1;ctx.lineWidth=4;ctx.globalAlpha=.55+.45*Math.abs(Math.cos(p.an));ctx.beginPath();ctx.moveTo(p.x1,p.y);ctx.lineTo(p.x2,p.y);ctx.stroke();ctx.globalAlpha=1;
      const lab=(x,z,b)=>{const r=7+z*2.4;ctx.fillStyle=BC[b];ctx.beginPath();ctx.arc(x,p.y,r,0,TAU);ctx.fill();if(p.idx===sel){ctx.strokeStyle="#fff";ctx.lineWidth=2;ctx.stroke()}ctx.fillStyle="#10100c";ctx.font=`700 ${9+z*2}px 'IBM Plex Mono',monospace`;ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(b==="T"&&rna?"U":b,x,p.y+.5)};
      if(p.z1>p.z2){lab(p.x2,p.z2,COMP[p.b]);lab(p.x1,p.z1,p.b)}else{lab(p.x1,p.z1,p.b);lab(p.x2,p.z2,COMP[p.b])}}})});
    items.sort((a,b)=>a.z-b.z).forEach(i=>i.f());
    if(seq.length>18){ctx.fillStyle="rgba(255,255,255,.45)";ctx.font="500 10.5px 'IBM Plex Mono',monospace";ctx.textAlign="left";ctx.fillText(`${off+1}–${Math.min(seq.length,off+18)} / ${seq.length}`,10,h-8);}
  });
  /* scroll through long sequences with the wheel / vertical drag on the strand label */
  wrap.addEventListener("wheel",e=>{if(seq.length>18){off=clamp(off+Math.sign(e.deltaY),0,seq.length-18);e.preventDefault()}},{passive:false});
  if(seq.length>18){const bar=document.createElement("input");bar.type="range";bar.className="phx-rng";bar.min=0;bar.max=seq.length-18;bar.value=0;bar.addEventListener("input",()=>{off=+bar.value;bar.style.setProperty("--v",(off/(seq.length-18)*100)+"%")});bar.style.setProperty("--v","0%");wrap.after(bar)}
}
/* ===================================================================== HEART */
const HP={
 en:{ra:["Right atrium","Receives oxygen-poor blood from the body through the vena cavae."],rv:["Right ventricle","Pumps oxygen-poor blood to the lungs through the pulmonary artery."],la:["Left atrium","Receives oxygen-rich blood from the lungs via the pulmonary veins."],lv:["Left ventricle","The strongest chamber: pumps oxygen-rich blood to the whole body through the aorta."],ao:["Aorta","Largest artery; carries oxygen-rich blood away from the left ventricle."],pa:["Pulmonary artery","The only artery that carries oxygen-poor blood — to the lungs."],pv:["Pulmonary veins","Bring oxygen-rich blood from the lungs back to the left atrium."],vc:["Vena cavae","Return oxygen-poor blood from the body to the right atrium."],tv:["Tricuspid / mitral valves","Valves between atria and ventricles stop blood flowing backwards."]},
 fa:{ra:["دهلیز راست","خون کم‌اکسیژن بدن را از طریق ورید‌های اجوف دریافت می‌کند."],rv:["بطن راست","خون کم‌اکسیژن را از راه سرخرگ ششی به ریه‌ها می‌فرستد."],la:["دهلیز چپ","خون پراکسیژن ریه‌ها را از راه سیاهرگ‌های ششی می‌گیرد."],lv:["بطن چپ","قوی‌ترین حفره: خون پراکسیژن را از راه آئورت به کل بدن پمپ می‌کند."],ao:["آئورت","بزرگ‌ترین سرخرگ؛ خون پراکسیژن را از بطن چپ می‌برد."],pa:["سرخرگ ششی","تنها سرخرگی که خون کم‌اکسیژن را می‌برد — به سمت ریه‌ها."],pv:["سیاهرگ‌های ششی","خون پراکسیژن ریه‌ها را به دهلیز چپ برمی‌گردانند."],vc:["ورید‌های اجوف","خون کم‌اکسیژن بدن را به دهلیز راست برمی‌گردانند."],tv:["دریچه‌های سه‌لتی / دولتی","دریچه‌های بین دهلیز و بطن از برگشت خون جلوگیری می‌کنند."]}
};
function mountHeart(host,u,cfg){
  const T=u.L(L),N=u.L(HP);let bpm=clamp(u.num(cfg.bpm,72),40,180),sel=null,phase=0;
  host.innerHTML=`<div class="phx-cv" data-cv></div><div class="phx-k" style="margin-top:10px"><div class="phx-kc"><small>${T.bpm}</small><b data-b>${bpm}</b></div><div class="phx-kc"><small>${T.co}</small><b data-co></b><i style="color:var(--mu)">${T.sv} 70 ml</i></div><div class="phx-kc"><small>${T.phase}</small><b style="font-size:13px;line-height:1.25" data-ph></b></div></div><input class="phx-rng" type="range" min="40" max="180" value="${bpm}" data-r><div class="phx-row" style="margin:0"><span class="mk-leg2" style="margin:0"><span><b style="background:#e0483f"></b>${T.o2}</span><span><b style="background:#4a7fd4"></b>${T.o2p}</span></span></div><div class="bi-info" data-info dir="auto"></div>`;
  const wrap=host.querySelector("[data-cv]"),info=host.querySelector("[data-info]"),rg=host.querySelector("[data-r]");
  const co=()=>{host.querySelector("[data-co]").textContent=(bpm*70/1000).toFixed(1)+" L/min";host.querySelector("[data-b]").textContent=bpm;rg.style.setProperty("--v",((bpm-40)/140*100)+"%")};co();
  rg.addEventListener("input",()=>{bpm=+rg.value;co()});
  function setInfo(){info.innerHTML=sel?`<b>${esc(N[sel][0])}</b><span>${esc(N[sel][1])}</span>`:`<span style="opacity:.6">${T.tap}</span>`}setInfo();
  /* geometry in a 300×300 space */
  const CH={ra:{x:106,y:146,rx:30,ry:38},rv:{x:126,y:218,rx:34,ry:48},la:{x:200,y:140,rx:30,ry:30},lv:{x:188,y:214,rx:42,ry:60}};
  const PATH={
   vc:[[82,34],[84,80],[94,112],[104,146]],
   ra2rv:[[108,150],[116,190],[126,218]],
   rv2pa:[[128,214],[140,160],[148,100],[132,62],[88,48]],
   pv:[[266,122],[240,132],[206,140]],
   la2lv:[[200,140],[194,182],[188,216]],
   lv2ao:[[188,214],[192,150],[200,100],[186,54],[156,36],[128,52],[118,92]]
  };
  const parts=[];for(let i=0;i<40;i++)parts.push({p:i%4===0?"vc":i%4===1?"pv":i%4===2?"ra2rv":"la2lv",t:Math.random()});
  const flow=[["vc","#4a7fd4"],["ra2rv","#4a7fd4"],["rv2pa","#4a7fd4"],["pv","#e0483f"],["la2lv","#e0483f"],["lv2ao","#e0483f"]];
  const along=(pts,t)=>{const n=pts.length-1,f=clamp(t,0,.9999)*n,i=Math.floor(f),k=f-i,a=pts[i],b=pts[i+1];return[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k]};
  const cv=U.canvas(wrap,w=>Math.round(clamp(w*1.12,300,440)),()=>{});
  const el=cv.cv,SC=()=>Math.min(cv.w/225,cv.h*.78/272),OX=()=>(cv.w-225*SC())/2-58*SC(),OY=()=>-22*SC();
  el.addEventListener("pointerdown",e=>{const r=el.getBoundingClientRect(),k=SC(),x=(e.clientX-r.left-OX())/k,y=(e.clientY-r.top-OY())/k;let best=null,bd=1e9;
    const cand=[["ra",CH.ra],["rv",CH.rv],["la",CH.la],["lv",CH.lv]].map(([id,c])=>[id,Math.hypot((x-c.x)/c.rx,(y-c.y)/c.ry)]).filter(a=>a[1]<1.05);cand.sort((a,b)=>a[1]-b[1]);if(cand.length)best=cand[0][0];
    if(!best){const near=(pts,d)=>pts.some((p,i)=>i&&((q)=>Math.hypot(x-q[0],y-q[1])<d)(along(pts,i/(pts.length-1))));if(near(PATH.vc,16))best="vc";else if(near(PATH.lv2ao,16))best="ao";else if(near(PATH.rv2pa.slice(2),16))best="pa";else if(near(PATH.pv,16))best="pv"}
    sel=best===sel?null:best;setInfo()});
  const ecg=t=>{const g=(m,s,a)=>a*Math.exp(-Math.pow((t-m)/s,2));return g(.1,.025,.14)-g(.2,.008,.18)+g(.215,.011,1)-g(.235,.01,.28)+g(.45,.045,.26)};
  const hist=[];
  U.loop(host,(dt,t)=>{
    const{ctx,w,h}=cv;ctx.clearRect(0,0,w,h);const dur=60/bpm;phase=(phase+dt/dur)%1;
    const atr=phase<.14?Math.sin(phase/.14*Math.PI):0,ven=phase>.16&&phase<.5?Math.sin((phase-.16)/.34*Math.PI):0,ph=phase<.14?0:phase<.5?1:2;
    host.querySelector("[data-ph]").textContent=T.ph[ph];
    const k=SC();ctx.save();ctx.translate(OX(),OY());ctx.scale(k,k);
    /* vessels */
    const vessel=(pts,c,wd)=>{ctx.strokeStyle=c;ctx.lineWidth=wd;ctx.lineCap="round";ctx.lineJoin="round";ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.stroke()};
    const hl=id=>sel===id?1:sel?.45:1;
    ctx.globalAlpha=hl("vc");vessel(PATH.vc,"rgba(74,127,212,.55)",15);ctx.globalAlpha=hl("pa");vessel(PATH.rv2pa.slice(1),"rgba(74,127,212,.55)",14);ctx.globalAlpha=hl("pv");vessel(PATH.pv,"rgba(224,72,63,.55)",13);ctx.globalAlpha=hl("ao");vessel(PATH.lv2ao,"rgba(224,72,63,.6)",17);ctx.globalAlpha=1;
    /* chambers */
    const chamber=(id,c,col,pulse)=>{const s=1-pulse*.14,a=sel&&sel!==id?.45:1;ctx.save();ctx.globalAlpha=a;ctx.translate(c.x,c.y);ctx.scale(s,s);const gr=ctx.createRadialGradient(-c.rx*.3,-c.ry*.4,4,0,0,Math.max(c.rx,c.ry));gr.addColorStop(0,col[0]);gr.addColorStop(1,col[1]);ctx.fillStyle=gr;ctx.strokeStyle=sel===id?"#fff":"rgba(255,255,255,.35)";ctx.lineWidth=sel===id?3:1.8;ctx.beginPath();ctx.ellipse(0,0,c.rx,c.ry,id==="lv"?-.18:id==="rv"?.15:0,0,TAU);ctx.fill();ctx.stroke();ctx.restore()};
    ctx.fillStyle="#6b1f1c";ctx.strokeStyle="rgba(255,255,255,.18)";ctx.lineWidth=1.5;Object.keys(CH).forEach(id=>{const c=CH[id];ctx.beginPath();ctx.ellipse(c.x,c.y,c.rx+9,c.ry+9,0,0,TAU);ctx.fill()});chamber("la",CH.la,["#f0675c","#a3302a"],atr);chamber("lv",CH.lv,["#f0675c","#8c1f1a"],ven*1.15);chamber("rv",CH.rv,["#5f8fe0","#27468a"],ven);chamber("ra",CH.ra,["#5f8fe0","#2d5099"],atr);
    /* valves */
    ctx.strokeStyle="rgba(255,255,255,.8)";ctx.lineWidth=3;ctx.lineCap="round";const vopen=ph===2||ph===0;[[CH.ra,CH.rv,112,186],[CH.la,CH.lv,196,168]].forEach(([a,b,x,y])=>{ctx.beginPath();if(vopen){ctx.moveTo(x-9,y-4);ctx.lineTo(x-12,y+8);ctx.moveTo(x+9,y-4);ctx.lineTo(x+12,y+8)}else{ctx.moveTo(x-10,y);ctx.lineTo(x+10,y)}ctx.stroke()});
    /* blood particles */
    const sp=.22*(bpm/72)*(ph===1?1.6:ph===2?.8:.5);
    parts.forEach((q,i)=>{q.t+=dt*sp*(.8+(i%5)*.12);if(q.t>1)q.t-=1;const path=PATH[q.p],c=q.p==="vc"||q.p==="ra2rv"?"#8fb2ff":"#ff9488",[x,y]=along(path,q.t);ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,2.6,0,TAU);ctx.fill()});
    parts.slice(0,18).forEach((q,i)=>{const t2=(q.t*1.3+i*.07)%1;const[x,y]=along(i%2?PATH.rv2pa:PATH.lv2ao,t2);ctx.fillStyle=i%2?"#8fb2ff":"#ff9488";ctx.beginPath();ctx.arc(x,y,2.4,0,TAU);ctx.fill()});
    ctx.restore();
    /* ECG */
    const ey=h*.74+(h*.26)/2,eh=h*.26*.38;hist.push(ecg(phase));const mx=Math.floor(w/2);while(hist.length>mx)hist.shift();
    ctx.strokeStyle="rgba(63,208,160,.9)";ctx.lineWidth=1.8;ctx.beginPath();hist.forEach((v,i)=>{const x=w-(hist.length-i)*2,y=ey-v*eh;i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.stroke();ctx.fillStyle="rgba(255,255,255,.4)";ctx.font="600 9.5px 'IBM Plex Mono',monospace";ctx.fillText("ECG",8,h*.74+12);
  });
}
/* ===================================================================== register */
function mount(el,p,u){
  const T=u.L(L),type=String(p.map.type||p.map.kind||"cell").toLowerCase().replace(/[^a-z]/g,"");
  const ty=/dna|gene|rna|genetic|mutat/.test(type)?"dna":/heart|cardi|cirq|blood/.test(type)?"heart":"cell";
  u.css("bi-css",`.mk-leg2{display:flex;gap:14px;flex-wrap:wrap;font:500 11.5px 'Inter Tight','Vazirmatn';color:var(--mu);margin:4px 2px 2px}.mk-leg2 b{display:inline-block;width:14px;height:4px;border-radius:2px;margin:0 6px 2px 0;vertical-align:middle}.bi-info{margin:12px 0 0;padding:12px 14px;border-radius:16px;background:var(--bg1);border:1px solid var(--ln);font:500 13px/1.55 'Inter Tight','Vazirmatn'}.bi-info b{display:block;font:650 15px 'Inter Tight','Vazirmatn';color:var(--g);margin-bottom:3px}
.bi-seq{margin-top:10px;overflow-x:auto}.bi-lb{font:600 9.5px 'IBM Plex Mono',monospace;letter-spacing:.12em;text-transform:uppercase;color:var(--mu);margin:10px 2px 4px}.bi-sq{display:flex;flex-wrap:wrap;gap:2px 7px;font:600 13px 'IBM Plex Mono',monospace}.bi-sq i{font-style:normal}.bi-cd{display:inline-flex;padding:3px 5px;border-radius:8px;background:var(--bg1);border:1px solid transparent;gap:1px}.bi-cd.sm{border-color:rgba(63,208,160,.6)}.bi-cd.st{border-color:rgba(240,96,90,.7)}.bi-cd i{cursor:pointer;padding:1px 1px;border-radius:4px;font-style:normal}.bi-cd i.on{background:rgba(255,255,255,.18)}
.bi-pr{display:flex;flex-wrap:wrap;gap:5px}.bi-pr span{padding:5px 9px;border-radius:99px;background:color-mix(in srgb,var(--g) 14%,transparent);border:1px solid color-mix(in srgb,var(--g) 35%,transparent);font:600 11.5px 'IBM Plex Mono',monospace;color:var(--g)}.bi-pr span.st{background:rgba(240,96,90,.15);border-color:rgba(240,96,90,.5);color:#F0605A}`);
  el.innerHTML=u.head(T.badge,p.map.title||T[ty],T[ty])+'<div data-host style="padding:6px 14px 14px"></div>'+(p.map.note?`<div class="phx-note" dir="auto">${esc(p.map.note)}</div>`:"");
  const host=el.querySelector("[data-host]");
  if(ty==="dna")mountDNA(host,u,p.map);else if(ty==="heart")mountHeart(host,u,p.map);else mountCell(host,u,/plant/.test(p.map.cell||p.map.kind||p.map.organism||"")?"plant":/bact|prok/.test(p.map.cell||p.map.kind||p.map.organism||"")?"bacteria":"animal");
}
const PROMPT=`BIOLOGY & ANATOMY LAB (the user asks about a cell, organelles, DNA / genes / mutations / protein synthesis, or the heart / circulation). Show an interactive model instead of describing it: one \`\`\`bio block.
 type: cell | dna | heart    title: …    lang: fa|en    note: one-line takeaway
 cell:  kind: animal | plant | bacteria   (tap-to-learn organelles with live animation)
 dna:   seq: ATGGCCATTGTAATGGGCCGCTGA   (A/C/G/T only, up to 90 bases; the card draws a 3D double helix, complement strand, codons, mRNA toggle, the translated protein with the real codon table, and lets the user mutate a base and see silent / missense / nonsense effects). Use a real gene fragment or a short teaching sequence starting with ATG.
 heart: bpm: 72   (animated four-chamber heart, valves, oxygen-rich/poor blood flow, ECG and cardiac output)
Do not restate everything in text: give a 2-3 sentence orientation, then invite the user to tap/mutate/change the heart rate, and explain what they see when they ask. Educational only; no diagnosis.`;
PHX.register({id:"bio",alias:["bio","biology","cell","dna","heart","anatomy","genetics"],title:{en:"Biology"},building:{en:"Building the model…",fa:"در حال ساخت مدل…"},act:{en:"Building a biology model",fa:"ساخت مدل زیستی"},
 want:/(cell\b|organelle|mitochond|nucleus|dna\b|rna\b|gene\b|genetic|mutation|protein synth|codon|heart|cardiac|circulat|blood flow|anatomy|ecg|biolog|سلول|اندامک|میتوکندری|هسته|ژن|جهش|پروتئین|قلب|گردش خون|آناتومی|زیست)/i,prompt:PROMPT,mount});
window.PHR_BIO={translate,CODON};
})();
