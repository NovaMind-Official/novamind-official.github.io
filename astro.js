/* Phraortes · Solar System lab — ```astro   Real planetary positions (JPL Keplerian elements, 1800–2050) for any date; every figure is computed live. */
(function(){
"use strict";
if(!window.PHX)return;
const U=PHX.u,esc=U.esc,clamp=U.clamp,TAU=Math.PI*2,D2R=Math.PI/180;
/* a, da, e, de, I, dI, L, dL, varpi, dvarpi, Omega, dOmega  (AU, deg, per Julian century) */
const EL={
 mercury:[.38709927,.00000037,.20563593,.00001906,7.00497902,-.00594749,252.25032350,149472.67411175,77.45779628,.16047689,48.33076593,-.12534081],
 venus:[.72333566,.0000039,.00677672,-.00004107,3.39467605,-.0007889,181.9790995,58517.81538729,131.60246718,.00268329,76.67984255,-.27769418],
 earth:[1.00000261,.00000562,.01671123,-.00004392,-.00001531,-.01294668,100.46457166,35999.37244981,102.93768193,.32327364,0,0],
 mars:[1.52371034,.00001847,.0933941,.00007882,1.84969142,-.00813131,-4.55343205,19140.30268499,-23.94362959,.44441088,49.55953891,-.29257343],
 jupiter:[5.202887,-.00011607,.04838624,-.00013253,1.30439695,-.00183714,34.39644051,3034.74612775,14.72847983,.21252668,100.47390909,.20469106],
 saturn:[9.53667594,-.0012506,.05386179,-.00050991,2.48599187,.00193609,49.95424423,1222.49362201,92.59887831,-.41897216,113.66242448,-.28867794],
 uranus:[19.18916464,-.00196176,.04725744,-.00004397,.77263783,-.00242939,313.23810451,428.48202785,170.9542763,.40805281,74.01692503,.04240589],
 neptune:[30.06992276,.00026291,.00859048,.00005105,1.77004347,.00035372,-55.12002969,218.45945325,44.96476227,-.32241464,131.78422574,-.00508664]
};
const ORDER=["mercury","venus","earth","mars","jupiter","saturn","uranus","neptune"];
/* radius km, rotation (hours, negative = retrograde), moons, gravity m/s², mean temp °C, visual size, colours */
const PL={
 mercury:{R:2439.7,rot:1407.6,moons:"0",g:3.7,t:167,s:4.2,c:["#d8d2c8","#7d756a"]},
 venus:{R:6051.8,rot:-5832.5,moons:"0",g:8.87,t:464,s:6.4,c:["#fff0c8","#c8934a"]},
 earth:{R:6371,rot:23.934,moons:"1",g:9.81,t:15,s:6.8,c:["#8fd0ff","#1c5fb0"]},
 mars:{R:3389.5,rot:24.623,moons:"2",g:3.71,t:-65,s:5.2,c:["#ffb08a","#b4411f"]},
 jupiter:{R:69911,rot:9.925,moons:"95+",g:24.79,t:-110,s:13,c:["#f3d9b4","#b57a4a"]},
 saturn:{R:58232,rot:10.66,moons:"270+",g:10.44,t:-140,s:11,c:["#f7e4b2","#c69b57"]},
 uranus:{R:25362,rot:-17.24,moons:"28+",g:8.69,t:-195,s:8,c:["#c8f4f6","#4aa8b8"]},
 neptune:{R:24622,rot:16.11,moons:"16+",g:11.15,t:-200,s:8,c:["#9fb8ff","#2b46c0"]},
 sun:{R:695700,rot:609,moons:"—",g:274,t:5500,s:16,c:["#fff4c0","#ffa51f"]}
};
const NM={en:{sun:"Sun",mercury:"Mercury",venus:"Venus",earth:"Earth",mars:"Mars",jupiter:"Jupiter",saturn:"Saturn",uranus:"Uranus",neptune:"Neptune"},fa:{sun:"خورشید",mercury:"عطارد",venus:"زهره",earth:"زمین",mars:"مریخ",jupiter:"مشتری",saturn:"زحل",uranus:"اورانوس",neptune:"نپتون"}};
const L={
 en:{badge:"Astronomy",today:"Today",play:"Play",pause:"Pause",tilt:"Tilt",real:"Readable scale",inner:"Inner planets",all:"All planets",sun:"From Sun",earth:"From Earth",light:"Light takes",period:"Year length",day:"Day length",radius:"Radius",grav:"Gravity",temp:"Mean temp",moons:"Moons",speed:"Orbital speed",weight:"Your weight here",kg:"kg",days:"days",yrs:"years",au:"AU",tap:"Tap a planet — drag to rotate",retro:"retrograde",min:"min",hr:"h",ang:"Angle to Sun (elongation)",ph:"Position computed from real orbital elements for this date",size:"Size vs Earth",kmps:"km/s",speedx:["1 day/s","10 days/s","1 month/s","1 year/s"],ecc:"Orbit eccentricity",incl:"Inclination"},
 fa:{badge:"نجوم",today:"امروز",play:"پخش",pause:"توقف",tilt:"شیب",real:"مقیاس خوانا",inner:"سیارات داخلی",all:"همهٔ سیارات",sun:"تا خورشید",earth:"تا زمین",light:"نور می‌رسد در",period:"طول سال",day:"طول روز",radius:"شعاع",grav:"گرانش",temp:"دمای میانگین",moons:"قمرها",speed:"سرعت مداری",weight:"وزن تو آنجا",kg:"کیلوگرم",days:"روز",yrs:"سال",au:"AU",tap:"روی یک سیاره بزن — برای چرخش بکش",retro:"چرخش وارونه",min:"دقیقه",hr:"ساعت",ang:"زاویه با خورشید",ph:"موقعیت با عناصر مداری واقعی برای همین تاریخ محاسبه شده",size:"اندازه نسبت به زمین",kmps:"km/s",speedx:["۱ روز/ثانیه","۱۰ روز/ثانیه","۱ ماه/ثانیه","۱ سال/ثانیه"],ecc:"خروج از مرکز مدار",incl:"زاویهٔ مدار"}
};
const jd=d=>d.getTime()/86400000+2440587.5;
function kepler(M,e){let E=M+e*Math.sin(M)*(1+e*Math.cos(M));for(let i=0;i<8;i++){const d=(E-e*Math.sin(E)-M)/(1-e*Math.cos(E));E-=d;if(Math.abs(d)<1e-10)break}return E}
function elements(id,JD){const T=(JD-2451545)/36525,p=EL[id],a=p[0]+p[1]*T,e=p[2]+p[3]*T,I=(p[4]+p[5]*T)*D2R,Lm=p[6]+p[7]*T,w=p[8]+p[9]*T,Om=(p[10]+p[11]*T)*D2R;let M=((Lm-w)%360+540)%360-180;return{a,e,I,M:M*D2R,om:(w-p[10]-p[11]*T)*D2R,Om,T}}
function posAt(el,E){const xv=el.a*(Math.cos(E)-el.e),yv=el.a*Math.sqrt(1-el.e*el.e)*Math.sin(E),co=Math.cos(el.om),so=Math.sin(el.om),cO=Math.cos(el.Om),sO=Math.sin(el.Om),cI=Math.cos(el.I),sI=Math.sin(el.I);
  return[(co*cO-so*sO*cI)*xv+(-so*cO-co*sO*cI)*yv,(co*sO+so*cO*cI)*xv+(-so*sO+co*cO*cI)*yv,(so*sI)*xv+(co*sI)*yv]}
function position(id,JD){const el=elements(id,JD);return posAt(el,kepler(el.M,el.e))}
function orbitPts(id,JD,n){const el=elements(id,JD),o=[];for(let i=0;i<=n;i++)o.push(posAt(el,i/n*TAU));return o}
const fmt=(v,d)=>v.toLocaleString("en-US",{maximumFractionDigits:d==null?2:d});
function mount(el,p,u){
  const T=u.L(L),N=u.L(NM),cfg=p.map;
  let base=new Date();if(cfg.date){const d=new Date(String(u.dig(cfg.date)).replace(/\//g,"-"));if(!isNaN(d))base=d}
  let day=0,play=false,spd=10,tilt=clamp(u.num(cfg.tilt,58),0,85)*D2R,yaw=0,zoomAll=true,sel=(cfg.planet||cfg.focus||"").toLowerCase();if(!PL[sel]||sel==="sun")sel=cfg.select&&PL[cfg.select.toLowerCase()]?cfg.select.toLowerCase():"earth";
  const kg=u.num(cfg.weight,70);
  u.css("as-css",`.as-info{margin-top:12px;padding:14px;border-radius:18px;background:var(--bg1);border:1px solid var(--ln)}.as-info h4{margin:0 0 10px;font:650 18px 'Inter Tight','Vazirmatn';display:flex;align-items:center;gap:9px}.as-info h4 i{width:14px;height:14px;border-radius:50%;flex:none}.as-g{display:grid;grid-template-columns:repeat(auto-fit,minmax(104px,1fr));gap:8px}.as-g div{padding:9px 10px;border-radius:13px;background:var(--bg1);border:1px solid var(--ln)}.as-g small{display:block;font:600 9px 'IBM Plex Mono',monospace;letter-spacing:.1em;text-transform:uppercase;color:var(--mu);margin-bottom:3px}.as-g b{font:650 14px 'Inter Tight';font-variant-numeric:tabular-nums}.as-dt{font:650 22px 'Inter Tight';letter-spacing:-.02em;font-variant-numeric:tabular-nums}.as-r{display:flex;gap:10px;align-items:center}.as-r input[type=number]{width:84px;flex:none}`);
  el.innerHTML=u.head(T.badge,cfg.title||(u.fa?"منظومهٔ شمسی":"Solar System"),T.ph)+`<div style="padding:4px 14px 14px"><div class="phx-cv" data-cv style="background:#05040a"></div>
  <div class="as-r" style="margin:12px 0 2px"><div class="as-dt" data-dt style="flex:1"></div><button class="phx-btn s" data-today>${T.today}</button><button class="phx-btn" data-play style="min-width:76px">${T.play}</button></div>
  <input class="phx-rng" type="range" min="-3650" max="3650" step="1" value="0" data-day>
  <div class="phx-row" style="margin:0 0 4px" data-spd>${T.speedx.map((t,i)=>`<button class="phx-chip${i===1?" on":""}" data-i="${i}">${t}</button>`).join("")}<span style="flex:1"></span><button class="phx-chip on" data-z="1">${T.all}</button><button class="phx-chip" data-z="0">${T.inner}</button></div>
  <div class="as-info" data-info></div></div>`;
  const wrap=el.querySelector("[data-cv]"),dtEl=el.querySelector("[data-dt]"),sl=el.querySelector("[data-day]");
  const cv=U.canvas(wrap,w=>Math.round(clamp(w*.95,280,440)),()=>{});
  const stars=[];for(let i=0;i<110;i++)stars.push([Math.random(),Math.random(),Math.random()*TAU,.4+Math.random()*1.1]);
  const curJD=()=>jd(base)+day;
  const SPEED=[1,10,30,365];
  function fmtDate(){const d=new Date(base.getTime()+day*86400000);return d.toLocaleDateString(u.fa?"fa-IR-u-ca-gregory":"en-US",{year:"numeric",month:"short",day:"numeric"})}
  function info(){
    const J=curJD();let h="";
    if(sel==="sun"){h=`<h4><i style="background:linear-gradient(135deg,${PL.sun.c[0]},${PL.sun.c[1]})"></i>${N.sun}</h4><div class="as-g"><div><small>${T.radius}</small><b>${fmt(PL.sun.R,0)} km</b></div><div><small>${T.size}</small><b>${fmt(PL.sun.R/PL.earth.R,0)}×</b></div><div><small>${T.grav}</small><b>${PL.sun.g} m/s²</b></div></div>`}
    else{const P=PL[sel],pp=position(sel,J),pe=position("earth",J),el=elements(sel,J),r=Math.hypot(pp[0],pp[1],pp[2]),d=Math.hypot(pp[0]-pe[0],pp[1]-pe[1],pp[2]-pe[2]),per=Math.pow(el.a,1.5)*365.25636,v=29.78*Math.sqrt(2/r-1/el.a),lt=d*499.004784/60,sunE=Math.hypot(pe[0],pe[1],pe[2]);
      const el_=Math.acos(clamp((d*d+sunE*sunE-r*r)/(2*d*sunE||1),-1,1))/D2R;
      const rot=Math.abs(P.rot),dayS=rot>=48?`${fmt(rot/24,1)} ${T.days}`:`${fmt(rot,1)} ${T.hr}`;
      h=`<h4><i style="background:linear-gradient(135deg,${P.c[0]},${P.c[1]})"></i>${N[sel]}${P.rot<0?` <small style="font:500 11px 'Inter Tight';color:var(--mu)">${T.retro}</small>`:""}</h4><div class="as-g">
      <div><small>${T.sun}</small><b>${fmt(r,3)} ${T.au}</b></div>
      ${sel!=="earth"?`<div><small>${T.earth}</small><b>${fmt(d,3)} ${T.au}</b></div><div><small>${T.light}</small><b>${lt<90?fmt(lt,1)+" "+T.min:fmt(lt/60,1)+" "+T.hr}</b></div>`:`<div><small>${T.light} (${N.sun})</small><b>${fmt(r*499.004784/60,2)} ${T.min}</b></div>`}
      <div><small>${T.period}</small><b>${per<800?fmt(per,0)+" "+T.days:fmt(per/365.25636,1)+" "+T.yrs}</b></div><div><small>${T.day}</small><b>${dayS}</b></div><div><small>${T.speed}</small><b>${fmt(v,1)} ${T.kmps}</b></div>
      <div><small>${T.radius}</small><b>${fmt(P.R,0)} km</b><small style="margin:3px 0 0;text-transform:none;letter-spacing:0">${fmt(P.R/6371,2)}× ${u.fa?"زمین":"Earth"}</small></div><div><small>${T.grav}</small><b>${P.g} m/s²</b></div><div><small>${T.temp}</small><b>${P.t>0?"+":""}${P.t}°C</b></div><div><small>${T.moons}</small><b>${P.moons}</b></div><div><small>${T.ecc}</small><b>${el.e.toFixed(4)}</b></div><div><small>${T.incl}</small><b>${(el.I/D2R).toFixed(2)}°</b></div></div>
      <div class="as-r" style="margin-top:12px"><span style="font:600 12.5px 'Inter Tight','Vazirmatn';flex:1">${T.weight}</span><input class="phx-in" type="number" inputmode="decimal" value="${kg}" data-w> <b data-wr style="font:700 17px 'Inter Tight';min-width:70px;text-align:end;font-variant-numeric:tabular-nums"></b></div>`}
    const box=el.querySelector("[data-info]");box.innerHTML=h;const wi=box.querySelector("[data-w]");if(wi){const f=()=>{const w=u.num(wi.value,0);box.querySelector("[data-wr]").textContent=fmt(w*PL[sel].g/9.81,1)+" "+T.kg};wi.addEventListener("input",f);f()}
  }
  function sync(){dtEl.textContent=fmtDate();sl.value=clamp(day,-3650,3650);sl.style.setProperty("--v",((clamp(day,-3650,3650)+3650)/7300*100)+"%")}
  sync();info();
  sl.addEventListener("input",()=>{day=+sl.value;sync();info()});
  el.querySelector("[data-today]").addEventListener("click",()=>{day=0;sync();info()});
  const pb=el.querySelector("[data-play]");pb.addEventListener("click",()=>{play=!play;pb.textContent=play?T.pause:T.play});
  el.querySelector("[data-spd]").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;if(b.dataset.i!=null){spd=SPEED[+b.dataset.i];el.querySelectorAll("[data-i]").forEach(x=>x.classList.toggle("on",x===b))}else if(b.dataset.z!=null){zoomAll=b.dataset.z==="1";el.querySelectorAll("[data-z]").forEach(x=>x.classList.toggle("on",x===b))}});
  /* projection */
  let cur=[];const proj=(p,w,h)=>{const r=Math.hypot(p[0],p[1]),maxR=zoomAll?31:1.75,s=Math.min(w,h)*.47/Math.sqrt(maxR),k=r?Math.sqrt(r)*s/r:0;let x=p[0]*k,y=p[1]*k,z=p[2]*k*2.2;const cy=Math.cos(yaw),sy=Math.sin(yaw);const x1=x*cy-y*sy,y1=x*sy+y*cy;const ct=Math.cos(tilt),st=Math.sin(tilt);return{x:w/2+x1,y:h/2+y1*ct-z*st,d:y1*st+z*ct,k}};
  const cvEl=cv.cv;cvEl.style.touchAction="pan-y";let drag=null;
  cvEl.addEventListener("pointerdown",e=>{drag={x:e.clientX,y:e.clientY,yaw,tilt,mv:false};try{cvEl.setPointerCapture(e.pointerId)}catch(_){}});
  cvEl.addEventListener("pointermove",e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.abs(dx)+Math.abs(dy)>7)drag.mv=true;if(drag.mv){yaw=drag.yaw+dx*.008;tilt=clamp(drag.tilt+dy*.006,0,85*D2R)}});
  cvEl.addEventListener("pointerup",e=>{if(drag&&!drag.mv){const r=cvEl.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;let best=null,bd=1e9;cur.forEach(c=>{const d=Math.hypot(c.x-x,c.y-y);if(d<Math.max(c.s+10,20)&&d<bd){bd=d;best=c.id}});if(best){sel=best;info()}}drag=null});
  U.loop(el,(dt,t)=>{
    if(play){day+=dt*spd;sync();if(Math.floor(day*2)%3===0)info()}
    const{ctx,w,h}=cv;ctx.clearRect(0,0,w,h);const J=curJD();
    stars.forEach(s=>{ctx.fillStyle=`rgba(255,255,255,${.25+.35*Math.sin(t*s[3]+s[2])**2})`;ctx.fillRect(s[0]*w,s[1]*h,1.2,1.2)});
    /* orbits */
    ORDER.forEach(id=>{const pts=orbitPts(id,J,90);ctx.beginPath();pts.forEach((q,i)=>{const o=proj(q,w,h);i?ctx.lineTo(o.x,o.y):ctx.moveTo(o.x,o.y)});ctx.strokeStyle=id===sel?"rgba(232,196,104,.8)":"rgba(255,255,255,.14)";ctx.lineWidth=id===sel?1.8:1;ctx.stroke()});
    /* asteroid belt */
    if(zoomAll||true){ctx.fillStyle="rgba(200,190,170,.28)";for(let i=0;i<150;i++){const a=i*2.399+J*.0009*(1+(i%7)*.03),r=2.2+((i*37)%100)/100*1.1,o=proj([Math.cos(a)*r,Math.sin(a)*r,((i*13)%10-5)*.02],w,h);ctx.fillRect(o.x,o.y,1.2,1.2)}}
    /* sun */
    const so=proj([0,0,0],w,h),sr=PL.sun.s*(zoomAll?1:1.6),gr=ctx.createRadialGradient(so.x,so.y,0,so.x,so.y,sr*4.5);gr.addColorStop(0,"rgba(255,200,90,.55)");gr.addColorStop(.3,"rgba(255,160,40,.16)");gr.addColorStop(1,"rgba(255,160,40,0)");ctx.fillStyle=gr;ctx.beginPath();ctx.arc(so.x,so.y,sr*4.5,0,TAU);ctx.fill();
    const sg=ctx.createRadialGradient(so.x-sr*.3,so.y-sr*.3,1,so.x,so.y,sr);sg.addColorStop(0,"#fff6cf");sg.addColorStop(1,"#ff9d1a");ctx.fillStyle=sg;ctx.beginPath();ctx.arc(so.x,so.y,sr,0,TAU);ctx.fill();
    cur=[{id:"sun",x:so.x,y:so.y,s:sr}];
    /* planets sorted by depth */
    const L2=ORDER.map(id=>{const p=position(id,J),o=proj(p,w,h);return{id,o,p}}).sort((a,b)=>a.o.d-b.o.d);
    L2.forEach(({id,o})=>{const P=PL[id],sz=P.s*(zoomAll?.85:1.35),ang=Math.atan2(so.y-o.y,so.x-o.x);
      if(id==="saturn"){ctx.save();ctx.translate(o.x,o.y);ctx.scale(1,Math.cos(tilt)*.5+.18);ctx.strokeStyle="rgba(230,205,150,.75)";ctx.lineWidth=sz*.28;ctx.beginPath();ctx.arc(0,0,sz*1.7,Math.PI,TAU);ctx.stroke();ctx.restore()}
      const g=ctx.createRadialGradient(o.x+Math.cos(ang)*sz*.45,o.y+Math.sin(ang)*sz*.45,sz*.1,o.x,o.y,sz*1.05);g.addColorStop(0,P.c[0]);g.addColorStop(1,P.c[1]);ctx.fillStyle=g;ctx.beginPath();ctx.arc(o.x,o.y,sz,0,TAU);ctx.fill();
      ctx.save();ctx.beginPath();ctx.arc(o.x,o.y,sz,0,TAU);ctx.clip();ctx.fillStyle="rgba(0,0,8,.45)";ctx.beginPath();ctx.arc(o.x-Math.cos(ang)*sz*1.1,o.y-Math.sin(ang)*sz*1.1,sz*1.1,0,TAU);ctx.fill();ctx.restore();
      if(id==="saturn"){ctx.save();ctx.translate(o.x,o.y);ctx.scale(1,Math.cos(tilt)*.5+.18);ctx.strokeStyle="rgba(230,205,150,.75)";ctx.lineWidth=sz*.28;ctx.beginPath();ctx.arc(0,0,sz*1.7,0,Math.PI);ctx.stroke();ctx.restore()}
      if(id===sel){ctx.strokeStyle="#E8C468";ctx.lineWidth=1.8;ctx.setLineDash([4,4]);ctx.lineDashOffset=-t*14;ctx.beginPath();ctx.arc(o.x,o.y,sz+6,0,TAU);ctx.stroke();ctx.setLineDash([])}
      if(zoomAll&&!id!==false&&["mercury","venus","earth","mars"].indexOf(id)>=0&&id!==sel){cur.push({id,x:o.x,y:o.y,s:sz});return}ctx.fillStyle=id===sel?"#E8C468":"rgba(255,255,255,.72)";ctx.font="600 10.5px 'Inter Tight','Vazirmatn',sans-serif";ctx.textAlign="center";ctx.fillText(N[id],o.x,o.y-sz-9);
      cur.push({id,x:o.x,y:o.y,s:sz})});
    /* earth–selected line */
    if(sel!=="earth"&&sel!=="sun"){const a=L2.find(q=>q.id==="earth").o,b=L2.find(q=>q.id===sel).o;ctx.setLineDash([3,5]);ctx.strokeStyle="rgba(143,208,255,.55)";ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();ctx.setLineDash([])}
    ctx.fillStyle="rgba(255,255,255,.38)";ctx.font="500 10px 'IBM Plex Mono',monospace";ctx.textAlign="left";ctx.fillText(T.tap,10,h-10);
  });
}
const PROMPT=`SOLAR SYSTEM LAB (the user asks about planets, orbits, distances, where a planet is now / on a date, years or days on other worlds, light travel time, retrograde, weight on another planet, or space in general). Show the live model: one \`\`\`astro block.
 title: …   date: 2026-12-13 (optional, default today; the card computes real heliocentric positions from JPL orbital elements for any date 1800–2050)   planet: mars (focus: mercury|venus|earth|mars|jupiter|saturn|uranus|neptune|sun)   weight: 70 (optional, for "weight on X")   tilt: 58   lang: fa|en
Do NOT quote distances or positions from memory: the card shows them exactly (distance from Sun and Earth, light time, period, orbital speed, gravity, weight). Give a 2-3 sentence story, then point to what to try: drag to rotate, play time at 1 year/second, tap another planet, slide the date. Dates outside 1800–2050 are not supported by the card: say so.`;
PHX.register({id:"astro",alias:["astro","solar","solarsystem","orrery","planets","space","orbit"],title:{en:"Astronomy"},building:{en:"Computing orbits…",fa:"در حال محاسبهٔ مدارها…"},act:{en:"Computing planetary orbits",fa:"محاسبهٔ مدار سیارات"},
 want:/(planet|solar system|orbit|mercury|venus|\bmars\b|jupiter|saturn|uranus|neptune|astronom|retrograde|light.?year|\bAU\b|space|eclipse|sun\b|سیاره|منظومه|مدار|عطارد|زهره|مریخ|مشتری|زحل|اورانوس|نپتون|ستاره|نجوم|خورشید|فضا|گرفت)/i,prompt:PROMPT,mount});
window.PHR_ASTRO={position,elements,kepler,jd};
})();
