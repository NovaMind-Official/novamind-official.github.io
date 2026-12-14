/* Phraortes · City 3D — ```city3d   Orbitable 3D city / skyscraper with facades, rooftops, street life and a structural cutaway (steel frame, cores, floors). */
(function () {
"use strict";
if (!window.PHX || !window.G3D) return;
const U = PHX.u, esc = U.esc, clamp = U.clamp, G3 = G3D, M = G3.M, V = G3.V, PI = Math.PI;
const L = {
  en: { badge: "3D city", ext: "Exterior", xr: "Structure", sc: { manhattan: "Manhattan", downtown: "Downtown", tower: "Tower", street: "Street" }, rot: "Auto-rotate", floors: "floors", h: "m", note: "Drag to orbit · pinch to zoom · Structure shows the steel frame, cores and floors", nogl: "3D needs WebGL2, which this browser doesn't offer.", load: "Building the city…" },
  fa: { badge: "شهر سه‌بعدی", ext: "نمای بیرونی", xr: "اسکلت", sc: { manhattan: "منهتن", downtown: "مرکز شهر", tower: "برج", street: "خیابان" }, rot: "چرخش خودکار", floors: "طبقه", h: "متر", note: "بکش تا بچرخد · دو انگشتی زوم کن · «اسکلت» قاب فولادی، هستهٔ آسانسور و طبقه‌ها را نشان می‌دهد", nogl: "نمایش سه‌بعدی به WebGL2 نیاز دارد که این مرورگر ندارد.", load: "در حال ساخت شهر…" }
};
function mount(el, cfg, u) {
  const T = u.L(L), c = cfg.map;
  const STY = ["white", "conc", "lime", "brick", "glass", "dark"];
  let scene = ["manhattan", "downtown", "tower", "street"].includes((c.scene || "").toLowerCase()) ? c.scene.toLowerCase() : (c.floors || (cfg.all.tier || []).length ? "tower" : "manhattan");
  let view = "ext", spin = true;
  const hs = STY.includes((c.style || "").toLowerCase()) ? c.style.toLowerCase() : "lime";
  const FL = clamp(Math.round(+c.floors || 60), 8, 160), HFH = .038;
  /* hero tower tiers (from `tier:` lines or an automatic set-back profile) */
  let tiers = (cfg.all.tier || []).map(t => u.split(t).map(x => parseFloat(x))).filter(a => a.length >= 4 && a.every(x => isFinite(x))).map(a => [a[0], a[1], a[2] / 100, a[3] / 100]).sort((p, q) => p[0] - q[0]).slice(0, 10);
  if (!tiers.length) { const f = FL; tiers = f < 20 ? [[0, f, .6, .45]] : [[0, Math.round(f * .18), 1.2, .8], [Math.round(f * .18), Math.round(f * .55), .9, .62], [Math.round(f * .55), f, .6, .46]] }
  const heroFloors = Math.max(...tiers.map(t => t[1])), title = c.title || c.name || (scene === "manhattan" ? "Empire State Building" : "");
  el.innerHTML = u.head(T.badge, title, `${scene === "manhattan" ? 102 : scene === "downtown" ? 150 : heroFloors} ${T.floors}`) + `<div class="phx-row" style="margin-bottom:8px;flex-wrap:wrap" data-chips></div><div class="c3-v" data-v style="position:relative;border-radius:18px;overflow:hidden;border:1px solid var(--ln);background:#0b0d12"></div><div class="phx-row" style="margin-top:10px;flex-wrap:wrap" data-ctl></div><div class="phx-note">${T.note}</div>`;
  const vEl = el.querySelector("[data-v]"); window.__c3 = null;
  const r = G3.create(vEl, { height: w => Math.round(clamp(w * .85, 280, 460)), bg: [.7, .75, .82], fog: .026, shadowR: 16, shadow: 1024 });
  window.__c3 = r; if (!r) { vEl.innerHTML = `<div class="phx-note">${T.nogl}</div>`; return }
  const chips = el.querySelector("[data-chips]"), ctl = el.querySelector("[data-ctl]");
  const mkBtn = (txt, fn, cls) => { const b = document.createElement("button"); b.className = "phx-btn " + (cls || "s"); b.textContent = txt; b.addEventListener("click", fn); return b };
  const sB = {}, vB = {};
  ["manhattan", "downtown", "tower", "street"].forEach(k => { sB[k] = mkBtn(T.sc[k], () => { scene = k; build() }); chips.appendChild(sB[k]) });
  [["ext", T.ext], ["xr", T.xr]].forEach(([k, t]) => { vB[k] = mkBtn(t, () => { view = k; build() }); ctl.appendChild(vB[k]) });
  const rb = mkBtn(T.rot, () => { spin = !spin; rb.style.opacity = spin ? 1 : .5 }); ctl.appendChild(rb);
  const ov = document.createElement("div"); ov.style.cssText = "position:absolute;inset:0;display:none;align-items:center;justify-content:center;background:rgba(10,12,16,.7);color:#fff;font:600 14px 'Inter Tight','Vazirmatn'"; ov.textContent = T.load; vEl.appendChild(ov);
let sd=7;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;const pick=a=>a[(rnd()*a.length)|0];
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
/* ---------- facade tiles: 4 bays x 4 floors, 512px ---------- */
const ST={
 white:{wall:['#dcdedf','#e6e7e6'],frame:'#9aa1a8',glass:['#8da3b8','#4f6379'],sill:'#f1f1ef',curt:.35,lit:.05,spandrel:0},
 conc:{wall:['#b8bbbd','#c6c8c9'],frame:'#6d747b',glass:['#7d92a8','#3f5368'],sill:'#d8dad9',curt:.3,lit:.06,spandrel:0},
 lime:{wall:['#d3c6a6','#ddd1b4'],frame:'#4d453a',glass:['#6f7f8c','#2f3a45'],sill:'#efe6cd',curt:.4,lit:.06,spandrel:0,lintel:'#c1b392'},
 brick:{wall:['#9d6a50','#ab7459'],frame:'#efe4d0',glass:['#5d6c78','#232b33'],sill:'#d8c6a8',curt:.5,lit:.08,spandrel:0,brick:true},
 glass:{wall:['#2b5078','#335c86'],frame:'#10202f',glass:['#6c9ccb','#1d4166'],sill:null,curt:0,lit:.0,spandrel:.32,full:true},
 dark:{wall:['#1b222b','#232b36'],frame:'#0c1118',glass:['#51708f','#17283a'],sill:null,curt:0,lit:.02,spandrel:.3,full:true}
};
const TC={};
function tile(name){if(TC[name])return TC[name];const S=ST[name],N=512,cv=mk(N,N),g=cv.getContext('2d'),bw=N/4,fh=N/4;
 let gr=g.createLinearGradient(0,0,0,N);gr.addColorStop(0,S.wall[0]);gr.addColorStop(1,S.wall[1]);g.fillStyle=gr;g.fillRect(0,0,N,N);
 /* surface grain */
 for(let i=0;i<9000;i++){g.fillStyle=`rgba(${rnd()<.5?'255,255,255':'0,0,0'},${rnd()*.05})`;g.fillRect(rnd()*N,rnd()*N,1+rnd()*2,1+rnd()*2)}
 if(S.brick){g.strokeStyle='rgba(60,30,20,.25)';g.lineWidth=1;for(let y=0;y<N;y+=8){g.beginPath();g.moveTo(0,y);g.lineTo(N,y);g.stroke()}for(let y=0;y<N;y+=8)for(let x=((y/8)%2)*8;x<N;x+=16){g.beginPath();g.moveTo(x,y);g.lineTo(x,y+8);g.stroke()}}
 for(let f=0;f<4;f++)for(let c=0;c<4;c++){const x=c*bw,y=f*fh;
  if(S.full){ /* curtain wall: big glass panels + spandrel band */
   const sp=fh*S.spandrel,gy=y+sp;let gg=g.createLinearGradient(0,gy,0,y+fh);gg.addColorStop(0,S.glass[0]);gg.addColorStop(1,S.glass[1]);
   g.fillStyle=S.wall[0];g.fillRect(x,y,bw,sp);g.fillStyle=gg;g.fillRect(x+2,gy,bw-4,fh-sp);
   /* reflected sky streak + varied tint */
   const t=rnd();g.fillStyle=`rgba(${200+t*40|0},${220+t*30|0},255,${.08+rnd()*.22})`;g.beginPath();g.moveTo(x+2,gy);g.lineTo(x+bw*.55,gy);g.lineTo(x+bw*.15,y+fh);g.lineTo(x+2,y+fh);g.fill();
   if(rnd()<S.lit+.03){g.fillStyle='rgba(255,226,160,.45)';g.fillRect(x+2,gy,bw-4,fh-sp)}
   g.fillStyle=S.frame;g.fillRect(x,y,3,fh);g.fillRect(x,y,bw,3);g.fillRect(x,y+sp-2,bw,3);
  }else{
   const mx=bw*.2,my=fh*.2,wx=x+mx,wy=y+my,ww=bw-2*mx,wh=fh-2*my-fh*.04;
   if(S.lintel){g.fillStyle=S.lintel;g.fillRect(wx-6,wy-9,ww+12,8)}
   g.fillStyle=S.frame;g.fillRect(wx-4,wy-4,ww+8,wh+8);
   let gg=g.createLinearGradient(0,wy,0,wy+wh);gg.addColorStop(0,S.glass[0]);gg.addColorStop(1,S.glass[1]);g.fillStyle=gg;g.fillRect(wx,wy,ww,wh);
   g.fillStyle='rgba(235,245,255,'+(.1+rnd()*.2)+')';g.beginPath();g.moveTo(wx,wy);g.lineTo(wx+ww*.6,wy);g.lineTo(wx+ww*.1,wy+wh);g.lineTo(wx,wy+wh);g.fill();
   const L=rnd();if(L<S.lit){g.fillStyle='rgba(255,214,140,.65)';g.fillRect(wx,wy,ww,wh)}else if(L<S.lit+S.curt*.5){g.fillStyle=`rgba(${210+rnd()*30|0},${200+rnd()*30|0},${180+rnd()*30|0},.55)`;g.fillRect(wx,wy,ww,wh*(.3+rnd()*.7))}
   g.fillStyle=S.frame;g.fillRect(wx+ww/2-1.5,wy,3,wh);g.fillRect(wx,wy+wh*.38,ww,3); /* mullion + transom */
   if(S.sill){g.fillStyle=S.sill;g.fillRect(wx-8,wy+wh+4,ww+16,7);g.fillStyle='rgba(0,0,0,.22)';g.fillRect(wx-6,wy+wh+11,ww+12,5)}
   g.fillStyle='rgba(0,0,0,.18)';g.fillRect(wx-4,wy-4,ww+8,3); g.fillRect(wx-4,wy-4,3,wh+8);
  }}
 /* floor slab lines */
 g.fillStyle='rgba(0,0,0,.18)';for(let f=0;f<4;f++)g.fillRect(0,f*fh,N,2);
 return TC[name]={t:r.tex(cv,true),glass:!!S.full}}
/* ground-floor storefront band */
let SF;function shop(){if(SF)return SF;const cv=mk(256,128),g=cv.getContext('2d');g.fillStyle='#2b2623';g.fillRect(0,0,256,128);const cols=['#c9473a','#2f6a8f','#d6a73a','#3b7d52','#8a4f9a'];for(let i=0;i<4;i++){const x=i*64+4;g.fillStyle=cols[(rnd()*5)|0];g.fillRect(x,6,56,16);g.fillStyle='#7fa0b4';g.fillRect(x,30,56,86);g.fillStyle='rgba(255,230,170,.5)';g.fillRect(x,30,56,86*rnd());g.fillStyle='rgba(255,255,255,.25)';g.beginPath();g.moveTo(x,30);g.lineTo(x+30,30);g.lineTo(x,100);g.fill();g.fillStyle='#111';g.fillRect(x+27,30,2,86)}return SF=r.tex(cv,true)}
/* sky dome */
function skyTex(kind){const cv=mk(1024,512),g=cv.getContext('2d');const gr=g.createLinearGradient(0,0,0,512);
 if(kind==='sky'){gr.addColorStop(0,'#7f95b3');gr.addColorStop(.45,'#a9bcd2');gr.addColorStop(.5,'#c9d5e2');gr.addColorStop(1,'#c9d5e2')}else{gr.addColorStop(0,'#6f93c0');gr.addColorStop(.42,'#a8c3e0');gr.addColorStop(.5,'#dfe6ea');gr.addColorStop(1,'#dfe6ea')}
 g.fillStyle=gr;g.fillRect(0,0,1024,512);
 const amount=kind==='sky'?340:160;
 for(let i=0;i<amount;i++){const x=rnd()*1024,y=40+rnd()*190,s=30+rnd()*90;for(let k=0;k<7;k++){const gg=g.createRadialGradient(x+(rnd()-.5)*s,y+(rnd()-.5)*s*.25,0,x,y,s);gg.addColorStop(0,kind==='sky'?'rgba(235,238,245,.34)':'rgba(255,255,255,.4)');gg.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gg;g.fillRect(x-s*1.5,y-s,s*3,s*2)}if(x<150||x>870){/* wrap seam */}}
 return r.tex(cv,false)}
/* ---------- building ---------- */
let BAKE=[];const add=(g,m,mat)=>BAKE.push([g,m,mat]);const G=()=>r.geo;
const roofC={glass:[.28,.3,.33],conc:[.38,.38,.4],brick:[.3,.22,.18],lime:[.5,.47,.4],dark:[.1,.11,.13],white:[.42,.43,.45]};
function props(x,z,w,d,h,st,rot,tall){const cr=Math.cos(rot),sr=Math.sin(rot);const P=(a,b)=>[x+a*cr+b*sr,z-a*sr+b*cr];
 const n=tall?2:2+((rnd()*3)|0);
 for(let i=0;i<n;i++){const a=(rnd()-.5)*w*.6,b=(rnd()-.5)*d*.6,s=P(a,b),bw=.04+rnd()*Math.min(.12,w*.3),bd=.04+rnd()*Math.min(.12,d*.3),bh=.012+rnd()*.025;add(G().box,M.trs([s[0],h+.024+bh/2,s[1]],[rot,0,0],[bw,bh,bd]),{c:[.5,.52,.54],rough:.55,metal:.4});
  if(rnd()<.5)add(G().cyl,M.trs([s[0]+.02,h+.024+bh+.004,s[1]],null,[bw*.35,.008,bw*.35]),{c:[.2,.2,.22],rough:.6})}
 if(!tall&&rnd()<.28&&w>.3){const s=P((rnd()-.5)*w*.4,(rnd()-.5)*d*.4);const wt=.05,wh=.07; /* water tower */
  add(G().cyl,M.trs([s[0],h+.024+wh+.02,s[1]],null,[wt,wh,wt]),{c:[.42,.3,.2],rough:.9});
  add(G().cyl,M.trs([s[0],h+.024+wh*2+.03,s[1]],null,[wt*1.1,.012,wt*1.1]),{c:[.3,.22,.16],rough:.9});
  for(const [dx,dz] of [[-1,-1],[1,-1],[1,1],[-1,1]])add(G().cyl,M.trs([s[0]+dx*wt*.7,h+.024+.01+.012,s[1]+dz*wt*.7],null,[.003,.05,.003]),{c:[.2,.2,.2],rough:.7})}
 if(rnd()<.55||tall){const s=P(0,0),ah=tall?.12:.04+rnd()*.07;add(G().cyl,M.trs([s[0],h+.024+ah/2,s[1]],null,[.004,ah,.004]),{c:[.7,.7,.72],metal:.8,rough:.3});if(tall)add(G().sphere,M.trs([s[0],h+.024+ah,s[1]],null,.007),{c:[1,.2,.2],em:[1.2,.1,.1],sh:false})}}
function bld(x,z,w,d,h,st,rot=0,o={}){const k=o.sc||1,T=tile(st),bay=o.bay||.045,fl=Math.max(2,Math.round(h/(o.fh||.04))),cols=Math.max(2,Math.round(Math.max(w,d)/bay));
 const body=[x,h/2,z];const hs=st==='glass'||st==='dark';
 add(G().box,M.trs(body,[rot,0,0],[w,h,d]),{c:[1,1,1],tex:T.t,uvs:[cols/4,fl/4],rough:hs?.12:.75,metal:hs?.35:0,rim:.1,key:'f'+st});
 if(!o.nogf&&!hs&&h>.15*k){const sh=.042*k;add(G().box,M.trs([x,sh/2,z],[rot,0,0],[w+.004*k,sh,d+.004*k]),{c:[1,1,1],tex:shop(),uvs:[Math.max(1,Math.round(Math.max(w,d)/(.1*k))),1],rough:.3,metal:.1,key:'shop'})}
 add(G().box,M.trs([x,h+.006*k,z],[rot,0,0],[w*1.04,.012*k,d*1.04]),{c:roofC[st],rough:.8,key:'cor'+st});
 add(G().box,M.trs([x,h+.021*k,z],[rot,0,0],[w*.94,.018*k,d*.94]),{c:[.2,.2,.21],rough:.95,key:'roof'});
 const cr=Math.cos(rot),sr=Math.sin(rot);
 [[0,d/2,w,.01*k],[0,-d/2,w,.01*k],[w/2,0,.01*k,d],[-w/2,0,.01*k,d]].forEach(([a,b,sw,sd2])=>add(G().box,M.trs([x+a*cr+b*sr,h+.032*k,z-a*sr+b*cr],[rot,0,0],[sw,.022*k,sd2]),{c:roofC[st],rough:.8,key:'par'+st}));
 if(!o.noprops)props(x,z,w,d,h,st,rot,o.tall)}

const asph={c:[.2,.21,.23],rough:.95,key:'asph'},walk={c:[.56,.55,.52],rough:.9,key:'walk'};
function car(x,z,al){const cc=[[.75,.1,.1],[.1,.2,.5],[.85,.85,.85],[.08,.08,.09],[.6,.6,.62],[.9,.75,.1],[.15,.4,.25]][(rnd()*7)|0];const L=.034,Wd=.016;
 add(G().box,M.trs([x,.007,z],[al?PI/2:0,0,0],[L,.008,Wd]),{c:cc,rough:.35,metal:.5,key:'c'+cc[0]});add(G().box,M.trs([x,.0135,z],[al?PI/2:0,0,0],[L*.5,.006,Wd*.85]),{c:[.1,.13,.16],rough:.1,metal:.6,key:'cg'})}
function tree(x,z,s){const c=[[.2,.36,.15],[.26,.42,.17],[.18,.32,.13]][(rnd()*3)|0];add(G().cyl,M.trs([x,.02*s,z],null,[.004*s,.04*s,.004*s]),{c:[.3,.22,.15],rough:.9,key:'trunk'});add(G().sphere,M.trs([x,.055*s,z],null,[.028*s,.03*s,.028*s]),{c:c,rough:.9,rim:.05,key:'t'+c[0]})}

function citySky(){
 r.draw(G().plane,M.trs([0,0,-10],null,[110,1,110]),{c:[.3,.32,.35],rough:.95,ground:50});
 const st=['white','conc','conc','lime','white','white'],seen=[];
 /* dense district: block grid with streets, tapered toward back */
 for(let gx=-17;gx<=17;gx++)for(let gz=-26;gz<=3;gz++){const bx=gx*1.05,bz=gz*1.05;if(Math.hypot(bx-0,bz+9)<1&&0)continue;
  add(G().box,M.trs([bx,.004,bz],null,[.86,.008,.86]),walk);
  const n=1+((rnd()*2)|0);const near=1-Math.min(1,Math.abs(gz+9)/12);
  for(let k=0;k<n;k++){const w=.3+rnd()*.28,d=.3+rnd()*.28;const hh=.22+Math.pow(rnd(),2)*1.1*(.5+near*1.1);
   bld(bx+(k?.2:-.18)+(rnd()-.5)*.08,bz+(k?-.2:.18)+(rnd()-.5)*.08,w,d,hh,pick(st),0,{noprops:hh<.3&&rnd()<.5})}
  if(rnd()<.35){tree(bx+.33,bz-.38,1+rnd()*.5);tree(bx-.34,bz+.37,1+rnd()*.4)}
  if(gz%1===0&&rnd()<.5)car(bx+.46,bz+rnd()*.8-.4,true);if(rnd()<.5)car(bx+rnd()*.8-.4,bz+.5,false)}
 /* landmarks */
 [[0,-9,.62,.62,6.3,'glass',0,{tall:true,bay:.04,fh:.05}],[-3.6,-8.4,.78,.55,3.6,'conc',0,{}],[-1.9,-6.8,.55,.55,2.6,'glass',0,{}],[3.2,-7.6,.75,.55,2.5,'conc',0,{}],[-6,-10.5,.85,.6,3,'white',0,{}],[9,-7,.7,.7,2,'white',0,{}],[-9.5,-8,.6,.6,2.5,'conc',0,{}],[-4.8,-4.8,.5,.5,1.7,'white',0,{}]].forEach(b=>bld(...b));
 /* the big glass tower: stepped crown + spire */
 add(G().box,M.trs([0,6.3+.07,-9],null,[.5,.14,.5]),{c:[.2,.3,.42],metal:.5,rough:.2,key:'crown'});add(G().box,M.trs([0,6.3+.2,-9],null,[.34,.12,.34]),{c:[.24,.34,.46],metal:.5,rough:.2,key:'crown'});
 add(G().cyl,M.trs([0,6.3+.7,-9],null,[.012,.9,.012]),{c:[.75,.78,.82],metal:.9,rough:.2,key:'spire'});
 /* twin dark towers w/ link bridge */
 bld(5.7,-11.5,.62,.62,5.4,'dark',0,{tall:true,fh:.05,bay:.04});bld(7.1,-11.5,.62,.62,5.4,'dark',0,{tall:true,fh:.05,bay:.04});
 add(G().box,M.trs([6.4,4.5,-11.5],null,[.82,.14,.2]),{c:[.12,.16,.22],metal:.5,rough:.2,key:'bridge'});
 add(G().box,M.trs([6.4,4.62,-11.5],null,[.82,.02,.22]),{c:[.3,.32,.35],key:'bridge2'});
}
function esb(){
 r.draw(G().plane,M.trs([0,0,0],null,[260,1,260]),{c:[.33,.31,.29],rough:.95,ground:60});
 /* Manhattan grid: avenues run along z (spacing 2.8), streets along x (spacing .85) */
 const AV=2.8,ST_=.86,RW=.3;
 /* river */
 r.draw(G().plane,M.trs([-27,.012,-10],null,[30,1,120]),{c:[.16,.28,.4],rough:.08,metal:.6,rim:.6});
 for(let ax=-5;ax<=8;ax++){const x0=ax*AV,x1=x0+AV;if(x1<-15)continue;
  for(let az=-22;az<=22;az++){const z0=az*ST_;const bx=x0+AV/2,bz=z0+ST_/2,bw=AV-RW,bd=ST_-RW*.6;
   if(Math.abs(bx)<AV/2+.1&&Math.abs(bz)<ST_*.7)continue; /* ESB block */
   add(G().box,M.trs([bx,.006,bz],null,[bw,.012,bd]),walk);
   const dist=Math.hypot(bx,bz),mid=Math.max(0,1-dist/16);const park=(ax===3&&az>=2&&az<=4)||(ax===-3&&az===-7);
   if(park){for(let i=0;i<30;i++)tree(bx+(rnd()-.5)*bw*.9,bz+(rnd()-.5)*bd*.85,.9+rnd()*.6);continue}
   const cols=Math.max(3,(bw/.62)|0);const rowH=.1+Math.pow(rnd(),1.5)*.55*(.3+mid*1.4);
   for(let i=0;i<cols;i++){const w=bw/cols-.015,hh=Math.max(.14,rowH*(.7+rnd()*.6)),sty=pick(['brick','brick','lime','conc','brick','white']);
    for(let j=0;j<2;j++){const hx=-bw/2+(i+.5)*bw/cols,hz=j?bd/4:-bd/4;bld(bx+hx,bz+hz,w,bd/2-.012,hh*(j?.9:1)+(rnd()<.1?.2:0),sty,0,{noprops:rnd()<.3,fh:.036,bay:.04})}}
   if(rnd()<.8)for(let k=0;k<3;k++)car(bx+(rnd()-.5)*bw,z0-.005+(rnd()<.5?0:ST_),false)}
  /* avenue cars */ for(let k=0;k<20;k++)car(x0+ (rnd()<.5?.0:AV),(rnd()-.5)*28,true)}
 /* ESB */
 const FH=.038,T=[[.0,5,1.55,.82],[5,21,1.2,.7],[21,25,.96,.56],[25,30,.7,.46],[30,72,.5,.36],[72,81,.36,.28],[81,86,.26,.2]];
 T.forEach(([f0,f1,w,d],i)=>{const y0=f0*FH,y1=f1*FH,hh=y1-y0,fl=f1-f0,cols=Math.max(3,Math.round(Math.max(w,d)/.04));
  add(G().box,M.trs([0,(y0+y1)/2,0],null,[w,hh,d]),{c:[1,1,1],tex:tile('lime').t,uvs:[cols/4,fl/4],rough:.6,metal:.05,rim:.1,key:'esbf'});
  /* limestone piers (vertical ribs) + set-back ledge */
  add(G().box,M.trs([0,y1+.004,0],null,[w*1.03,.01,d*1.03]),{c:[.78,.74,.64],rough:.7,key:'led'});
  for(let k=0;k<=Math.round(w/.06);k++){const px=-w/2+k*w/Math.round(w/.06);add(G().box,M.trs([px,(y0+y1)/2,d/2+.002],null,[.006,hh,.006]),{c:[.84,.8,.7],rough:.6,key:'rib'});add(G().box,M.trs([px,(y0+y1)/2,-d/2-.002],null,[.006,hh,.006]),{c:[.84,.8,.7],rough:.6,key:'rib'})}});
 const top=86*FH;
 add(G().box,M.trs([0,top+.05,0],null,[.18,.1,.14]),{c:[.82,.8,.74],rough:.4,metal:.3,key:'crwn'});
 add(G().box,M.trs([0,top+.12,0],null,[.12,.06,.1]),{c:[.9,.88,.8],rough:.3,metal:.4,em:[.35,.3,.2],key:'crwn2'});
 add(G().cyl,M.trs([0,top+.28,0],null,[.05,.28,.05]),{c:[.84,.84,.8],rough:.35,metal:.5,key:'dome'});
 add(G().cyl,M.trs([0,top+.52,0],null,[.03,.2,.03]),{c:[.9,.9,.86],rough:.3,metal:.6,key:'dome2'});
 add(G().cyl,M.trs([0,top+.9,0],null,[.012,.6,.012]),{c:[.88,.88,.9],metal:.9,rough:.25,key:'mast'});
 add(G().cyl,M.trs([0,top+1.3,0],null,[.004,.3,.004]),{c:[.9,.9,.92],metal:.9,rough:.25,key:'mast'});
 /* second landmark tower (Chrysler-ish) */
 bld(-3.1,-3.2,.5,.5,2.2,'white',0,{tall:true,fh:.038});add(G().cyl,M.trs([-3.1,2.2+.12,-3.2],null,[.14,.2,.14]),{c:[.8,.82,.86],metal:.9,rough:.18,key:'chr'});add(G().cyl,M.trs([-3.1,2.2+.4,-3.2],null,[.006,.4,.006]),{c:[.8,.82,.86],metal:.9,key:'chr2'});
}

/* ---------- STRUCTURAL CUTAWAY: steel frame, slabs, core, bracing, interiors ---------- */
function frameTower(tiers,FH,opt){opt=opt||{};
 const steel={c:[.55,.2,.12],rough:.5,metal:.6,key:'steel'},steel2={c:[.35,.38,.42],rough:.45,metal:.8,key:'steel2'},slab={c:[.36,.36,.35],rough:.9,key:'slab'},core={c:[.4,.42,.46],rough:.8,key:'core'};
 let prevW=0;
 tiers.forEach(([f0,f1,w,d],ti)=>{const y0=f0*FH,y1=f1*FH,hh=y1-y0,nx=Math.max(2,Math.round(w/.09)),nz=Math.max(2,Math.round(d/.09));
  /* floor slabs + edge beams */
  for(let f=f0;f<=f1;f++){const y=f*FH;add(G().box,M.trs([0,y,0],null,[w,.004,d]),slab);
   [[0,d/2,w,0],[0,-d/2,w,0],[w/2,0,0,d],[-w/2,0,0,d]].forEach(([a,b,sw,sd2])=>add(G().box,M.trs([a,y-.004,b],null,[sw||.006,.007,sd2||.006]),steel));}
  /* columns on a grid */
  for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++){if(i>0&&i<nx&&j>0&&j<nz)continue;add(G().box,M.trs([-w/2+w*i/nx,(y0+y1)/2,-d/2+d*j/nz],null,[.005,hh,.005]),steel)}
  /* interior columns around core */
  for(const [a,b] of [[-.3,-.3],[.3,-.3],[.3,.3],[-.3,.3]])if(w>.55)add(G().box,M.trs([a*w,(y0+y1)/2,b*d],null,[.007,hh,.007]),steel2);
  /* elevator core with shafts */
  const cw=w*.34,cd=d*.4;add(G().box,M.trs([0,(y0+y1)/2,0],null,[cw,hh,cd]),core);
  for(let k=-1;k<=1;k+=2)add(G().box,M.trs([k*cw*.22,(y0+y1)/2,cd/2+.001],null,[.01,hh,.002]),{c:[.9,.75,.3],em:[.5,.4,.1],key:'shaft'});
  /* X-bracing on side faces every few floors */
  const bf=Math.max(2,Math.round((f1-f0)/Math.max(2,Math.round((f1-f0)/6))));
  for(let f=f0;f+bf<=f1;f+=bf){const ya=f*FH,yb=(f+bf)*FH;for(const sd of[1,-1]){}}
  /* interior: partitions + desks + warm light per floor (sparse) */
  for(let f=f0;f<f1;f++){const y=f*FH;if(rnd()<.35)continue;const lit=rnd()<.5;
   for(let k=0;k<3;k++){const a=(rnd()-.5)*w*.7,b=(rnd()-.5)*d*.7;if(Math.abs(a)<cw/2+.02&&Math.abs(b)<cd/2+.02)continue;
    add(G().box,M.trs([a,y+.005,b],null,[.04+rnd()*.05,.006,.02]),{c:[.5,.35,.22],rough:.6,key:'desk'});add(G().box,M.trs([a,y+.011,b-.003],null,[.012,.008,.002]),{c:[.1,.1,.12],em:lit?[.5,.8,1]:[0,0,0],key:lit?'scr1':'scr0'})}
   if(rnd()<.6)add(G().box,M.trs([(rnd()-.5)*w*.5,y+FH*.45,(rnd()>.5?1:-1)*d*.28],null,[.003,FH*.8,d*.28]),{c:[.8,.82,.84],rough:.8,key:'part'});
   if(lit)add(G().box,M.trs([0,y+FH-.003,0],null,[w*.8,.002,d*.8]),{c:[1,.95,.8],em:[1.4,1.25,.9],sh:false,key:'ceil'})}
 });
 /* diagonal bracing built from thin rotated boxes (X per bay on the visible faces) */
 tiers.forEach(([f0,f1,w,d])=>{const step=4;for(let f=f0;f+step<=f1;f+=step*2){const ya=f*FH,yb=(f+step)*FH,L=Math.hypot(w,yb-ya),ang=Math.atan2(yb-ya,w);
  [[1,d/2],[1,-d/2]].forEach(([s,z])=>{for(const sg of[1,-1])add(G().box,M.trs([0,(ya+yb)/2,z],[0,0,sg*ang],[L,.004,.004]),steel2)})}})}

function tower() {
  r.draw(G().plane, M.trs([0, 0, -2], null, [180, 1, 180]), { c: [.3, .32, .34], rough: .95, ground: 50 });
  const st = [hs, "conc", "white", "lime", "brick"];
  for (let gx = -11; gx <= 11; gx++) for (let gz = -11; gz <= 11; gz++) { const bx = gx * 1.05, bz = gz * 1.05; if (Math.abs(bx) < 1.1 && Math.abs(bz) < 1.1) continue;
    add(G().box, M.trs([bx, .004, bz], null, [.86, .008, .86]), walk); const d = Math.hypot(bx, bz) / 12, n = 1 + ((rnd() * 2) | 0);
    for (let k = 0; k < n; k++) { const w = .3 + rnd() * .28, dd = .3 + rnd() * .28, hh = .18 + Math.pow(rnd(), 2) * 1.4 * (1.1 - d * .6); bld(bx + (k ? .2 : -.18) + (rnd() - .5) * .08, bz + (k ? -.2 : .18) + (rnd() - .5) * .08, w, dd, hh, pick(st), 0, { noprops: hh < .3 && rnd() < .5 }) }
    if (rnd() < .35) { tree(bx + .33, bz - .38, 1 + rnd() * .5); tree(bx - .34, bz + .37, 1 + rnd() * .4) } if (rnd() < .5) car(bx + .46, bz + rnd() * .8 - .4, true); if (rnd() < .5) car(bx + rnd() * .8 - .4, bz + .5, false) }
  add(G().box, M.trs([0, .006, 0], null, [1.7, .012, 1.4]), walk);
  heroTower(tiers, HFH, hs);
}
function heroTower(T2, FH, sty) {
  T2.forEach(([f0, f1, w, d], i) => { const y0 = f0 * FH, y1 = f1 * FH, hh = y1 - y0, cols = Math.max(3, Math.round(Math.max(w, d) / .04)), fl = f1 - f0, hsx = sty === "glass" || sty === "dark";
    add(G().box, M.trs([0, (y0 + y1) / 2, 0], null, [w, hh, d]), { c: [1, 1, 1], tex: tile(sty).t, uvs: [cols / 4, fl / 4], rough: hsx ? .12 : .6, metal: hsx ? .4 : .05, rim: .1, key: "hf" + sty });
    add(G().box, M.trs([0, y1 + .004, 0], null, [w * 1.03, .01, d * 1.03]), { c: [.78, .74, .64], rough: .7, key: "led" });
    if (i === T2.length - 1) props(0, 0, w, d, y1 - .02, sty, 0, true) });
  const last = T2[T2.length - 1], top = last[1] * FH, w = last[2];
  add(G().box, M.trs([0, top + .05, 0], null, [w * .55, .1, last[3] * .55]), { c: [.8, .82, .86], metal: .6, rough: .25, key: "hc" });
  add(G().cyl, M.trs([0, top + .5, 0], null, [.01, .9, .01]), { c: [.85, .87, .9], metal: .9, rough: .2, key: "hs" });
}
function xrayScene(T2, FH, sty) {
  r.draw(G().plane, M.trs([0, 0, 0], null, [260, 1, 260]), { c: [.22, .23, .25], rough: .95, ground: 40 });
  const W0 = Math.max(...T2.map(t => t[2])), D0 = Math.max(...T2.map(t => t[3]));
  add(G().box, M.trs([0, -.02, 0], null, [W0 * 1.35, .04, D0 * 1.6]), { c: [.25, .25, .27], rough: .95, key: "fnd" });
  frameTower(T2, FH);
  T2.forEach(([f0, f1, w, d]) => { const y0 = f0 * FH, y1 = f1 * FH, hh = y1 - y0, cols = Math.max(3, Math.round(Math.max(w, d) / .04)), fl = f1 - f0; const m = { c: [1, 1, 1], tex: tile(sty).t, uvs: [cols / 4, fl / 4], rough: .6, key: "hf" + sty };
    add(G().box, M.trs([0, (y0 + y1) / 2, -d / 2], null, [w, hh, .006]), m); add(G().box, M.trs([-w / 2, (y0 + y1) / 2, 0], null, [.006, hh, d]), m); add(G().box, M.trs([w / 2, (y0 + y1) / 2, 0], null, [.006, hh, d * .45]), m) });
  const top = Math.max(...T2.map(t => t[1])) * FH, lw = T2[T2.length - 1][2];
  add(G().box, M.trs([0, top + .05, 0], null, [lw * .55, .1, lw * .5]), { c: [.8, .82, .86], metal: .6, rough: .25, key: "hc" });
  add(G().cyl, M.trs([0, top + .5, 0], null, [.01, .9, .01]), { c: [.85, .87, .9], metal: .9, rough: .2, key: "hs" });
}
/* ======== STREET LEVEL: 1 m = 0.2 units ======== */
const m5=v=>v*.2, SHOPS=[["CAFÉ","#2b1d14","#e8c468"],["PIZZA","#7a1d1d","#fff2d0"],["BOOKS","#1d3a2c","#f0e6c8"],["DELI 24","#183a5c","#ffe08a"],["PHARMACY","#f3f3f0","#1f7a4d"],["SUSHI","#14141a","#ff6b5a"],["BAKERY","#c98d5a","#fff6e5"],["FLOWERS","#2f5a3a","#ffd1e0"],["BARBER","#1c2a4a","#ffffff"],["GALLERY","#e9e6df","#222"],["BAR","#241320","#ff9bd0"],["MARKET","#a63a2a","#ffffff"]];
const SHT={};
function shopTex(i){const [nm,bg,fg]=SHOPS[i%SHOPS.length];if(SHT[nm])return SHT[nm];const cv=mk(512,256),g=cv.getContext('2d');
 g.fillStyle='#4a443d';g.fillRect(0,0,512,256);
 g.fillStyle=bg;g.fillRect(0,0,512,70);g.fillStyle=fg;g.font='bold 46px Georgia,serif';g.textAlign='center';g.textBaseline='middle';g.fillText(nm,256,38);g.strokeStyle=fg;g.globalAlpha=.5;g.strokeRect(10,8,492,54);g.globalAlpha=1;
 let gr=g.createLinearGradient(0,86,0,256);gr.addColorStop(0,'#cfa66a');gr.addColorStop(1,'#5b3f22');g.fillStyle=gr;g.fillRect(24,86,330,160);g.fillStyle='rgba(255,236,190,.35)';g.fillRect(24,86,330,160);
 for(let k=0;k<14;k++){g.fillStyle=`hsl(${rnd()*360|0},${40+rnd()*40|0}%,${40+rnd()*30|0}%)`;const bx=34+rnd()*290,by=150+rnd()*80;g.fillRect(bx,by,14+rnd()*26,16+rnd()*40)}
 g.fillStyle='rgba(255,255,255,.18)';g.beginPath();g.moveTo(24,86);g.lineTo(190,86);g.lineTo(70,246);g.lineTo(24,246);g.fill();
 g.fillStyle='#1b1b1d';g.fillRect(20,82,338,6);g.fillRect(20,246,338,8);g.fillRect(186,86,5,160);
 g.fillStyle='#1d1a17';g.fillRect(376,92,110,164);g.fillStyle='#8fb2c4';g.fillRect(386,102,90,100);g.fillStyle='rgba(255,255,255,.25)';g.fillRect(386,102,30,100);g.fillStyle='#d9c27a';g.fillRect(470,170,6,26);
 g.fillStyle='#ffe9a6';g.font='bold 14px sans-serif';g.fillText('OPEN',431,224);
 return SHT[nm]=r.tex(cv,false)}
const AWN=[[.75,.12,.1],[.1,.3,.55],[.12,.45,.25],[.85,.62,.12],[.55,.15,.45],[.9,.9,.88]];

const KINDS=[["CAFÉ","cafe","#2b1d14","#f0c86a",[.55,.16,.12]],["PIZZA","food","#7a1d1d","#fff2d0",[.12,.45,.25]],["BOOKS","books","#1d3a2c","#f0e6c8",[.1,.3,.55]],["DELI 24","market","#183a5c","#ffe08a",[.85,.62,.12]],["PHARMACY","pharm","#f3f3f0","#1f7a4d",[.9,.9,.88]],["SUSHI","food","#14141a","#ff6b5a",[.5,.1,.1]],["BAKERY","cafe","#c98d5a","#fff6e5",[.55,.15,.45]],["FLOWERS","flower","#2f5a3a","#ffd1e0",[.12,.45,.25]],["MODE","fashion","#1c1c22","#e8e0d0",[.15,.15,.18]],["GALLERY","fashion","#e9e6df","#222222",[.9,.9,.88]],["BAR","bar","#241320","#ff9bd0",[.2,.2,.24]],["MARKET","market","#a63a2a","#ffffff",[.75,.12,.1]]];
const WT={},ST2={},DT={},AT={};
function winTex(kind){if(WT[kind])return WT[kind];const cv=mk(256,192),g=cv.getContext('2d');
 const pal={cafe:['#f0d9a8','#8a5a2b'],food:['#ffd9a0','#7a3b1d'],books:['#e4cf9d','#4a2f1a'],market:['#fff2cc','#5d7a3d'],pharm:['#f4fbf8','#c5e6d8'],flower:['#e9f3e3','#496b3a'],fashion:['#f3f0ea','#a79f94'],bar:['#4a2a3d','#1b0d19']}[kind];
 let gr=g.createLinearGradient(0,0,0,192);gr.addColorStop(0,pal[0]);gr.addColorStop(1,pal[1]);g.fillStyle=gr;g.fillRect(0,0,256,192);
 /* back wall + shelving */ g.fillStyle='rgba(0,0,0,.18)';g.fillRect(0,0,256,18);
 for(let sh=0;sh<3;sh++){const y=34+sh*42;g.fillStyle='rgba(30,20,10,.55)';g.fillRect(8,y+30,240,4);for(let i=0;i<22;i++){const w=6+rnd()*10,h=14+rnd()*22,x=10+i*11+rnd()*3;g.fillStyle=kind==='books'?`hsl(${rnd()*360|0},45%,${30+rnd()*25|0}%)`:`hsl(${rnd()*360|0},${35+rnd()*45|0}%,${42+rnd()*28|0}%)`;g.fillRect(x,y+30-h,w,h)}}
 if(kind==='fashion'){for(let m=0;m<3;m++){const x=50+m*75;g.fillStyle='#d9d2c6';g.beginPath();g.arc(x,70,9,0,7);g.fill();g.fillStyle=pick(['#8a2b3a','#2b4f7a','#222','#cdb88a']);g.beginPath();g.moveTo(x-16,82);g.lineTo(x+16,82);g.lineTo(x+22,150);g.lineTo(x-22,150);g.fill();g.fillStyle='#444';g.fillRect(x-1.5,150,3,40)}}
 if(kind==='cafe'||kind==='bar'||kind==='food'){g.fillStyle='rgba(60,35,18,.85)';g.fillRect(0,140,256,52);g.fillStyle='rgba(255,255,255,.2)';g.fillRect(0,140,256,3);for(let i=0;i<4;i++){g.fillStyle=pick(['#e8d8b0','#c97b4a','#f3efe4']);g.beginPath();g.ellipse(30+i*60,138,16,6,0,0,7);g.fill()}}
 for(let i=0;i<5;i++){const x=22+i*52,gl=g.createRadialGradient(x,6,0,x,6,34);gl.addColorStop(0,'rgba(255,230,170,.75)');gl.addColorStop(1,'rgba(255,230,170,0)');g.fillStyle=gl;g.fillRect(x-36,0,72,56)}
 g.fillStyle='#3a342d';g.fillRect(0,160,256,32);g.fillStyle='rgba(255,255,255,.1)';g.fillRect(0,160,256,2);
 /* glass reflection + frames */ const rf=g.createLinearGradient(0,0,256,192);rf.addColorStop(0,'rgba(190,220,255,.32)');rf.addColorStop(.45,'rgba(190,220,255,.05)');rf.addColorStop(1,'rgba(20,30,50,.12)');g.fillStyle=rf;g.fillRect(0,0,256,160);
 g.fillStyle='#15120f';g.fillRect(0,0,256,5);g.fillRect(0,0,5,192);g.fillRect(251,0,5,192);g.fillRect(0,157,256,5);g.fillRect(124,0,5,160);
 return WT[kind]=r.tex(cv,true)}
function signTex(i){const [nm,kind,bg,fg]=KINDS[i];if(ST2[nm])return ST2[nm];const cv=mk(1024,256),g=cv.getContext('2d');
 g.fillStyle=bg;g.fillRect(0,0,1024,256);const gr=g.createLinearGradient(0,0,0,256);gr.addColorStop(0,'rgba(255,255,255,.16)');gr.addColorStop(1,'rgba(0,0,0,.28)');g.fillStyle=gr;g.fillRect(0,0,1024,256);
 g.strokeStyle=fg;g.lineWidth=5;g.strokeRect(16,16,992,224);g.lineWidth=2;g.strokeRect(28,28,968,200);
 g.font='bold 120px Georgia,"Times New Roman",serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle='rgba(0,0,0,.45)';g.fillText(nm,516,138);g.fillStyle=fg;g.fillText(nm,512,132);
 g.fillStyle=fg;g.font='bold 30px sans-serif';g.fillText('★ ★ ★',512,218);return ST2[nm]=r.tex(cv,false)}
function doorTex(){if(DT.t)return DT.t;const cv=mk(128,256),g=cv.getContext('2d');g.fillStyle='#17130f';g.fillRect(0,0,128,256);const gr=g.createLinearGradient(0,0,0,256);gr.addColorStop(0,'#a8c4d4');gr.addColorStop(1,'#5a6f7c');g.fillStyle=gr;g.fillRect(12,12,104,190);g.fillStyle='rgba(255,236,190,.38)';g.fillRect(12,12,104,190);g.fillStyle='rgba(255,255,255,.3)';g.beginPath();g.moveTo(12,12);g.lineTo(70,12);g.lineTo(12,130);g.fill();g.fillStyle='#d4b86a';g.fillRect(100,110,6,46);g.fillStyle='#2a2520';g.fillRect(12,206,104,40);g.fillStyle='#fff';g.font='bold 12px sans-serif';g.textAlign='center';g.fillText('OPEN 8–22',64,230);return DT.t=r.tex(cv,false)}
function awnTex(col){const k=col.join(',');if(AT[k])return AT[k];const cv=mk(128,64),g=cv.getContext('2d');for(let i=0;i<8;i++){g.fillStyle=i%2?'#f2efe6':`rgb(${col.map(v=>v*255|0)})`;g.fillRect(i*16,0,16,64)}const gr=g.createLinearGradient(0,0,0,64);gr.addColorStop(0,'rgba(255,255,255,.18)');gr.addColorStop(1,'rgba(0,0,0,.18)');g.fillStyle=gr;g.fillRect(0,0,128,64);return AT[k]=r.tex(cv,true)}
function storefront(cx,face,sz,w,idx){const m=m5,[nm,kind,sbg,sfg,ac]=KINDS[idx],pil=m(.55),doorW=m(1.5),doorSide=rnd()<.5?-1:1,span=w-doorW-pil*2,wx=cx-doorSide*(doorW/2),dx=cx+doorSide*(w/2-pil-doorW/2);
 const rotY=sz>0?PI:0,rotZ=sz>0?0:PI,n=Math.max(1,Math.round(span/m(4)));
 /* pilasters + stone base */
 for(const s of[-1,1])add(G().box,M.trs([cx+s*(w/2-pil/2),m(2.1),face-sz*.012],null,[pil,m(4.2),.03]),{c:[.62,.58,.5],rough:.8,key:'pil'});
 add(G().box,M.trs([cx,m(.3),face-sz*.005],null,[w,m(.6),.016]),{c:[.28,.27,.26],rough:.6,key:'bulk'});
 /* window glazing in front of dark recess */
 add(G().box,M.trs([wx,m(1.8),face-sz*.004],[rotY,0,rotZ],[span,m(3.2),.012]),{c:[1,1,1],tex:winTex(kind),uvs:[n,1],rough:.2,metal:.1,rim:.12,key:'win'+kind});
 add(G().box,M.trs([dx,m(1.6),face-sz*.004],[rotY,0,rotZ],[doorW,m(3.2),.012]),{c:[1,1,1],tex:doorTex(),rough:.25,key:'door'});
 /* illuminated sign + cornice */
 const sw=Math.min(w-pil*2,m(9));add(G().box,M.trs([cx,m(3.72),face-sz*m(.12)],[rotY,0,rotZ],[sw,m(.95),m(.2)]),{c:[1,1,1],tex:signTex(idx),unlit:true,key:'sg'+idx});
 add(G().box,M.trs([cx,m(4.25),face-sz*m(.15)],null,[w,m(.14),m(.35)]),{c:[.5,.46,.4],rough:.7,key:'cn'});add(G().box,M.trs([cx,m(3.2),face-sz*m(.02)],null,[w-pil*2,m(.12),m(.1)]),{c:[.14,.13,.12],key:'trim'});
 /* striped awning over window span */
 if(rnd()<.85){const at=awnTex(ac),aw=span*.96,ln=m(1.5);add(G().box,M.trs([wx,m(3.05),face-sz*ln*.45],[0,sz*.0,0],[aw,.012,ln]),{c:[1,1,1],tex:at,uvs:[Math.max(1,Math.round(aw/m(2))),1],rough:.8,key:'aw'+ac[0]});add(G().box,M.trs([wx,m(2.82),face-sz*ln*.95],null,[aw,m(.45),.012]),{c:[1,1,1],tex:at,uvs:[Math.max(1,Math.round(aw/m(2))),1],rough:.8,key:'aw'+ac[0]})}
 /* sidewalk life: cafe tables + umbrella, plants, menu board */
 const out=face-sz*m(2.6);
 if(kind==='cafe'||kind==='bar'||kind==='food'){for(let t=0;t<2;t++){const tx=wx+(t?.3:-.3)*span*.5,tz=out-sz*m(.3);add(G().cyl,M.trs([tx,m(.75),tz],null,[m(.38),.01,m(.38)]),{c:[.2,.2,.22],metal:.6,key:'tt'});add(G().cyl,M.trs([tx,m(.38),tz],null,[.01,m(.75),.01]),{c:[.15,.15,.16],metal:.7,key:'tp'});
   for(const[ox,oz]of[[-1,0],[1,0],[0,-1],[0,1]])add(G().box,M.trs([tx+ox*m(.65),m(.45),tz+oz*m(.65)],null,[m(.4),m(.05),m(.4)]),{c:[.55,.38,.22],rough:.7,key:'ch'}),add(G().box,M.trs([tx+ox*m(.82),m(.7),tz+oz*m(.82)],null,[ox?.008:m(.4),m(.45),oz?.008:m(.4)]),{c:[.55,.38,.22],key:'ch'});
   if(t===0){add(G().cyl,M.trs([tx,m(1.2),tz],null,[.007,m(2.4),.007]),{c:[.8,.8,.8],key:'up'});add(G().cyl,M.trs([tx,m(2.55),tz],null,[m(1.3),m(.45),m(1.3)]),{c:ac.map(v=>v*.9+.08),rough:.9,key:'um'+ac[0]})}}}
 for(const s of[-1,1])if(rnd()<.6){const px=cx+s*(w/2-m(.5)),pz=face-sz*m(.7);add(G().cyl,M.trs([px,m(.3),pz],null,[m(.32),m(.6),m(.32)]),{c:[.45,.3,.22],rough:.9,key:'pot'});add(G().sphere,M.trs([px,m(.85),pz],null,[m(.4),m(.45),m(.4)]),{c:[.2,.45,.2],rough:.95,key:'plant'})}
 if(rnd()<.5){const bx=dx-doorSide*m(1.2),bz=face-sz*m(1.1);add(G().box,M.trs([bx,m(.55),bz],[0,0,0],[m(.7),m(1.1),m(.05)]),{c:[.1,.1,.1],rough:.8,key:'mb2'});add(G().box,M.trs([bx,m(.6),bz-sz*.004],null,[m(.55),m(.8),.003]),{c:[.85,.85,.8],key:'mb3'})}
}
function street(){
 const m=m5,SW=m(60),RW=m(7);
 r.draw(G().plane,M.trs([0,0,0],null,[400,1,400]),{c:[.19,.2,.22],rough:.95,ground:90});
 for(const s of[1,-1]){add(G().box,M.trs([0,.012,s*m(9.2)],null,[SW*2,.024,m(4.5)]),{c:[.58,.57,.54],rough:.9,key:'sw'});add(G().box,M.trs([0,.015,s*(RW+.01)],null,[SW*2,.03,.03]),{c:[.7,.69,.66],rough:.8,key:'kerb'})}
 for(const s of[1,-1]){add(G().box,M.trs([0,.0125,s*m(9.2)],null,[m(10),.025,m(4.5)]),{c:[.19,.2,.22],rough:.95,key:'xs'})}
 for(const s of[-1,1]){let x=-SW;while(x<SW-.2){if(Math.abs(x+.4)>m(7))add(G().box,M.trs([x+.4,.004,s*.03],null,[.8,.002,.02]),{c:[.9,.7,.15],key:'yel'});x+=.9}}
 for(const s of[-1,1]){let x=-SW;while(x<SW-.2){if(Math.abs(x+.4)>m(7))add(G().box,M.trs([x+.4,.004,s*m(4.3)],null,[.5,.002,.012]),{c:[.9,.9,.9],key:'wh'});x+=.8}}
 for(const sx of[-1,1])for(let i=0;i<14;i++)add(G().box,M.trs([sx*m(6.6),.004,-m(6.6)+i*m(1.0)],null,[m(2.6),.002,m(.5)]),{c:[.92,.92,.9],key:'zeb'});
 for(const sz of[-1,1])for(let i=0;i<9;i++)add(G().box,M.trs([-m(4)+i*m(1),.004,sz*m(8.8)],null,[m(.5),.002,m(2.2)]),{c:[.92,.92,.9],key:'zeb'});
 for(const sx of[-1,1]){add(G().box,M.trs([sx*m(9),.004,m(3.6)],null,[m(.4),.002,m(7)]),{c:[.92,.92,.9],key:'stp'});add(G().box,M.trs([-sx*m(9),.004,-m(3.6)],null,[m(.4),.002,m(7)]),{c:[.92,.92,.9],key:'stp'})}
 for(let i=0;i<9;i++)add(G().cyl,M.trs([-SW+rnd()*SW*2,.003,(rnd()-.5)*m(10)],null,[.1,.003,.1]),{c:[.1,.1,.11],rough:.6,metal:.6,key:'mh'});
 for(let i=0;i<14;i++)add(G().box,M.trs([-SW+rnd()*SW*2,.0025,(rnd()-.5)*m(11)],[rnd()*3,0,0],[.2+rnd()*.5,.002,.15+rnd()*.3]),{c:[.14,.145,.155],rough:1,key:'patch'});
 const sty=['brick','brick','lime','conc','white','brick','lime'];
 for(const sz of[-1,1])for(const sx of[-1,1]){let x=m(6);while(x<SW-.5){const w=m(8+rnd()*8),fl=4+((rnd()*10)|0),h=fl*.76+m(4.4),stl=pick(sty),dep=m(16),cz=sz*(m(11.6)+dep/2),cx=sx*(x+w/2);
   bld(cx,cz,w-.02,dep,h,stl,0,{sc:20,bay:.9,fh:.76,nogf:true,noprops:true});
   const face=sz*(m(11.6)-.005);storefront(cx,face,sz,w-.03,(rnd()*SHOPS.length)|0);
   for(let f=2;f<fl;f++){if(rnd()<.18)add(G().box,M.trs([cx+(rnd()-.5)*w*.6,.76*f+m(4.4)-m(1.6),face-sz*m(.4)],null,[m(1),m(.6),m(.6)]),{c:[.7,.72,.74],rough:.6,metal:.3,key:'ac'})}
   if(stl==='brick'&&rnd()<.7&&fl>=5){for(let f=2;f<fl;f++){const y=.76*f+m(3.8);add(G().box,M.trs([cx,y,face-sz*m(.6)],null,[w*.5,.016,m(1.3)]),{c:[.08,.08,.09],metal:.4,rough:.5,key:'fe'});add(G().box,M.trs([cx,y+m(.5),face-sz*m(1.2)],null,[w*.5,m(1),.008]),{c:[.1,.1,.11],key:'fer'})}}
   add(G().box,M.trs([cx+(rnd()-.5)*w*.4,h+m(.8),cz],null,[m(2.5),m(1.6),m(2)]),{c:[.5,.52,.55],metal:.4,key:'rf'});
   if(rnd()<.25){const wx=cx,wy=h+m(3);add(G().cyl,M.trs([wx,wy+m(2.4),cz],null,[m(1.8),m(3),m(1.8)]),{c:[.42,.3,.2],rough:.9,key:'wt'});for(const[dx,dz]of[[-1,-1],[1,-1],[1,1],[-1,1]])add(G().cyl,M.trs([wx+dx*m(1.2),h+m(1.4),cz+dz*m(1.2)],null,[.008,m(3),.008]),{c:[.2,.2,.2],key:'wl'})}
   x+=w}}
 for(let i=0;i<26;i++){const sz=rnd()<.5?1:-1;bld(-SW+rnd()*SW*2,sz*(m(45)+rnd()*m(30)),m(12+rnd()*10),m(12+rnd()*10),m(40+rnd()*70),pick(['glass','white','conc','dark']),0,{sc:20,bay:.9,fh:.76,nogf:true,noprops:true})}
 for(const s of[1,-1]){for(let x=-SW+m(6);x<SW;x+=m(17)){if(Math.abs(x)<m(8))continue;
   const z=s*m(7.9);add(G().cyl,M.trs([x,m(3.6),z],null,[.012,m(7.2),.012]),{c:[.12,.13,.14],metal:.6,rough:.4,key:'pole'});add(G().box,M.trs([x,m(7.2),z-s*m(.9)],null,[.02,.02,m(1.8)]),{c:[.12,.13,.14],metal:.6,key:'arm'});add(G().box,M.trs([x,m(7.1),z-s*m(1.7)],null,[m(.9),.02,m(.4)]),{c:[1,.9,.7],em:[1.6,1.3,.8],sh:false,key:'lamp'})}
  for(let x=-SW+m(9);x<SW;x+=m(11)){if(Math.abs(x)<m(10)||rnd()<.15)continue;const z=s*m(8.6);add(G().cyl,M.trs([x,m(1.4),z],null,[.018,m(2.8),.018]),{c:[.3,.2,.12],rough:.9,key:'tr'});for(let k=0;k<4;k++)add(G().sphere,M.trs([x+(rnd()-.5)*m(2),m(4.4)+rnd()*m(1.8),z+(rnd()-.5)*m(2)],null,m(1.5+rnd()*.9)),{c:[.17+rnd()*.12,.38+rnd()*.12,.14],rough:.95,rim:.05,key:'lf'+(k&1)});add(G().box,M.trs([x,.025,z],null,[m(1.2),.014,m(1.2)]),{c:[.2,.14,.1],key:'pit'})}
  for(let x=-SW+m(14);x<SW;x+=m(26)){if(Math.abs(x)<m(10))continue;const z=s*m(10.6);add(G().box,M.trs([x,m(.5),z],null,[m(1.8),.02,m(.5)]),{c:[.4,.26,.14],rough:.7,key:'bn'});add(G().box,M.trs([x,m(.8),z+s*m(.25)],null,[m(1.8),m(.5),.012]),{c:[.4,.26,.14],key:'bn'});
   add(G().cyl,M.trs([x+m(2.4),m(.45),z],null,[m(.35),m(.9),m(.35)]),{c:[.12,.2,.14],rough:.6,metal:.3,key:'bin'});add(G().cyl,M.trs([x-m(2.2),m(.35),z],null,[m(.2),m(.7),m(.2)]),{c:[.8,.1,.08],rough:.4,key:'hyd'});add(G().box,M.trs([x+m(4),m(.7),z],null,[m(.7),m(1.4),m(.7)]),{c:[.12,.3,.6],rough:.4,metal:.2,key:'mb'})}}
 {const x=m(24),z=m(9.4);add(G().box,M.trs([x,m(1.2),z+m(.9)],null,[m(3.6),m(2.4),.014]),{c:[.6,.8,.9],a:.35,rough:.05,metal:.5,key:'bsg'});add(G().box,M.trs([x,m(2.5),z],null,[m(3.8),.02,m(2)]),{c:[.2,.22,.25],metal:.6,key:'bsr'});for(const dx of[-1,1])add(G().box,M.trs([x+dx*m(1.8),m(1.25),z],null,[.012,m(2.5),m(2)]),{c:[.2,.22,.25],metal:.6,key:'bsr'});add(G().box,M.trs([x+m(3.2),m(1.6),z-m(.3)],null,[.012,m(1.8),m(1.1)]),{c:[1,1,1],em:[.9,.9,.9],key:'ad'})}
 for(const sx of[-1,1])for(const sz of[-1,1]){add(G().cyl,M.trs([sx*m(6),m(2.4),sz*m(7.6)],null,[.012,m(4.8),.012]),{c:[.1,.1,.1],key:'tlp'})}
 for(const s of[1,-1])for(let x=-SW+m(8);x<SW-m(6);x+=m(7+rnd()*5)){if(Math.abs(x)<m(12)||rnd()<.35)continue;parked(x,s*m(5.5),s>0?0:PI)}
}
const sstep=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
function loft(secs,N,ex){const P=[],Nn=[],T=[],I=[],rows=secs.length,e=2/ex;
 for(let i=0;i<rows;i++){const s=secs[i];for(let j=0;j<=N;j++){const th=j/N*PI*2,c=Math.cos(th),sn=Math.sin(th),cx=Math.sign(c)*Math.pow(Math.abs(c),e),cy=Math.sign(sn)*Math.pow(Math.abs(sn),e);P.push(s.x,(s.y0+s.y1)/2+cy*(s.y1-s.y0)/2,cx*s.w);Nn.push(0,0,0);T.push(i/(rows-1),j/N)}}
 for(let i=0;i<rows-1;i++)for(let j=0;j<N;j++){const a=i*(N+1)+j,b=a+1,c=a+N+1,d=c+1;I.push(a,c,b,b,c,d);[[a,c,b],[b,c,d]].forEach(([p,q,r2])=>{const u=[P[q*3]-P[p*3],P[q*3+1]-P[p*3+1],P[q*3+2]-P[p*3+2]],v=[P[r2*3]-P[p*3],P[r2*3+1]-P[p*3+1],P[r2*3+2]-P[p*3+2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];[p,q,r2].forEach(k=>{Nn[k*3]+=n[0];Nn[k*3+1]+=n[1];Nn[k*3+2]+=n[2]})})}
 for(let i=0;i<rows;i++){const a=i*(N+1),b=a+N;for(let k=0;k<3;k++){const v=Nn[a*3+k]+Nn[b*3+k];Nn[a*3+k]=Nn[b*3+k]=v}}
 for(let k=0;k<Nn.length;k+=3){const l=Math.hypot(Nn[k],Nn[k+1],Nn[k+2])||1;Nn[k]/=l;Nn[k+1]/=l;Nn[k+2]/=l}
 return{P,N:Nn,T,I}}
let CG=null;
function carGeos(){if(CG)return CG;const L=4.6,K=36,pts=[[0,.66],[.03,.72],[.12,.86],[.28,.95],[.4,.97],[.85,.99],[.94,.93],[1,.82]];
 const topY=t=>{for(let i=0;i<pts.length-1;i++)if(t<=pts[i+1][0]){const u=(t-pts[i][0])/(pts[i+1][0]-pts[i][0]);return pts[i][1]+(pts[i+1][1]-pts[i][1])*u}return .82};
 const sec=[],ends=(arr)=>{return arr};
 for(let k=0;k<=K;k++){const t=k/K,edge=Math.min(t,1-t);sec.push({x:(t-.5)*L,w:.9*(.74+.26*sstep(0,.16,edge)),y0:.24+.12*(1-sstep(0,.09,edge)),y1:topY(t)})}
 sec.unshift({x:-L/2-.03,w:.05,y0:.42,y1:.7});sec.push({x:L/2+.03,w:.05,y0:.4,y1:.8});
 const body=r.mesh(loft(sec,26,3.2));
 const gs=[],rs=[];const G0=.27,G1=.76,roofH=u=>.96+.5*Math.pow(Math.sin(PI*Math.pow(u,.88)),.62);
 for(let k=0;k<=22;k++){const u=k/22,t=G0+(G1-G0)*u,w=.82*(.5+.5*Math.pow(Math.sin(PI*u),.45));gs.push({x:(t-.5)*L,w:Math.max(.03,w),y0:.93,y1:roofH(u)});
  if(u>.12&&u<.86)rs.push({x:(t-.5)*L,w:Math.max(.03,w*.9),y0:roofH(u)-.05,y1:roofH(u)+.012})}
 gs.unshift({x:(G0-.5)*L-.01,w:.03,y0:.93,y1:.95});gs.push({x:(G1-.5)*L+.01,w:.03,y0:.93,y1:.95});
 CG={body,glass:r.mesh(loft(gs,20,2.6)),roof:r.mesh(loft(rs,20,3.4))};return CG}
const BUSTEX={};function busTex(){if(BUSTEX.t)return BUSTEX.t;const cv=mk(1024,256),g=cv.getContext('2d');g.fillStyle='#1c5ea8';g.fillRect(0,0,1024,256);g.fillStyle='#f2f2f0';g.fillRect(0,170,1024,70);g.fillStyle='#14233a';for(let i=0;i<9;i++){g.fillRect(40+i*105,38,86,110)}g.fillStyle='rgba(255,255,255,.18)';for(let i=0;i<9;i++){g.beginPath();g.moveTo(40+i*105,38);g.lineTo(100+i*105,38);g.lineTo(40+i*105,120);g.fill()}g.fillStyle='#0d1a2b';g.fillRect(470,34,24,206);g.fillStyle='#fff';g.font='bold 30px sans-serif';g.fillText('METRO 42',700,215);g.fillStyle='#ffd23f';g.fillRect(0,150,1024,8);return BUSTEX.t=r.tex(cv,false)}
function carMesh(x,z,yaw,col,o,emit){o=o||{};const add2=emit||((geo,mm,mt)=>r.draw(geo,mm,mt)),S=.2,base=M.mul(M.mul(M.T(x,0,z),M.RY(yaw)),M.S(S)),P=(p,sc,rot)=>M.mul(base,M.trs(p,rot||null,sc));
 const dark={c:[.04,.04,.05],rough:.7,key:'cdk'},kk=col.map(v=>v.toFixed(2)).join('');
 if(o.bus){const Lb=11,Wb=2.55,Hb=3.1;add2(G().box,P([0,.3+Hb/2,0],[Lb,Hb,Wb]),{c:[.12,.37,.66],rough:.35,metal:.3,key:'busb'});
  for(const sz of[-1,1])add2(G().box,P([0,.3+Hb/2,sz*(Wb/2+.006)],[Lb*.98,Hb*.82,.01],[sz>0?0:PI,0,0]),{c:[1,1,1],tex:busTex(),rough:.3,metal:.2,key:'busp'});
  add2(G().box,P([Lb/2+.006,.3+Hb*.58,0],[.01,Hb*.5,Wb*.9]),{c:[.05,.08,.12],rough:.05,metal:.7,key:'busg'});add2(G().box,P([Lb/2+.01,.3+Hb*.92,0],[.012,.2,1.4]),{c:[1,.6,.1],em:[1.6,.9,.2],sh:false,key:'busd'});
  add2(G().box,P([0,.3+Hb+.08,0],[Lb*.9,.16,Wb*.85]),{c:[.8,.82,.85],rough:.5,key:'busr'});
  for(const sx of[-3.2,3.2])for(const sz of[-1,1]){add2(G().cyl,P([sx,.5,sz*(Wb/2-.1)],[.5,.3,.5],[0,PI/2,0]),{c:[.04,.04,.05],rough:.9,key:'tyre'});add2(G().cyl,P([sx,.5,sz*(Wb/2+.0)],[.3,.31,.3],[0,PI/2,0]),{c:[.7,.72,.75],metal:.8,rough:.3,key:'rim'})}
  return}
 const g=carGeos(),pm={c:col,rough:.22,metal:.6,rim:.2,key:'cp'+kk};
 add2(g.body,P([0,0,0],1),pm);add2(g.glass,P([0,0,0],1),{c:[.05,.07,.1],rough:.04,metal:.85,rim:.3,key:'cgl2'});add2(g.roof,P([0,0,0],1),pm);
 for(const sx of[-1,1])for(const sz of[-1,1]){add2(G().cyl,P([sx*1.4,.33,sz*.78],[.33,.21,.33],[0,PI/2,0]),{c:[.03,.03,.035],rough:.85,key:'tyre'});add2(G().cyl,P([sx*1.4,.33,sz*.885],[.21,.02,.21],[0,PI/2,0]),{c:[.78,.8,.84],metal:.9,rough:.25,key:'rim'});add2(G().cyl,P([sx*1.4,.33,sz*.9],[.06,.02,.06],[0,PI/2,0]),{c:[.2,.2,.22],metal:.8,key:'hub'})}
 for(const sz of[-1,1]){add2(G().box,P([2.28,.78,sz*.62],[.05,.13,.4]),{c:[1,.97,.85],em:[1.8,1.7,1.4],sh:false,key:'hl'});add2(G().box,P([-2.28,.88,sz*.66],[.05,.12,.34]),{c:[.8,.02,.02],em:[1.4,.05,.05],sh:false,key:'tl'});add2(G().box,P([.55,1.0,sz*.98],[.12,.08,.08]),pm)}
 add2(G().box,P([2.29,.62,0],[.05,.14,.78]),{c:[.03,.03,.04],rough:.5,key:'gr'});add2(G().box,P([2.3,.43,0],[.08,.12,1.7]),dark);add2(G().box,P([-2.3,.43,0],[.08,.12,1.7]),dark);
 add2(G().box,P([2.3,.5,0],[.02,.11,.5]),{c:[.9,.9,.88],key:'plt'});add2(G().box,P([-2.31,.6,0],[.02,.11,.5]),{c:[.9,.9,.88],key:'plt'});
 if(o.taxi){add2(G().box,P([-.2,1.57,0],[.7,.18,.35]),{c:[1,.95,.6],em:[1.4,1.2,.5],key:'tx'});add2(G().box,P([0,.72,1.0],[2.2,.05,.008]),{c:[.1,.1,.1],key:'tstr'})}}
function parked(x,z,yaw){const c=pick([[.75,.1,.1],[.1,.2,.5],[.85,.85,.85],[.08,.08,.09],[.6,.6,.62],[.15,.4,.25],[.45,.45,.5]]);carMesh(x,z,yaw,c,{},(g,mm,mt)=>add(g,mm,mt))}
const DY={cars:[],peds:[],t:0};
const CYC=30,mainState=t=>{const p=t%CYC;return p<14?0:p<16?1:2};
function initDyn(){sd=99;DY.cars=[];DY.peds=[];DY.t=0;const SW=m5(60);
 const lanes=[{ax:'x',dir:1,fix:m5(2.2),stop:-m5(8.6),len:2*SW,main:true},{ax:'x',dir:-1,fix:-m5(2.2),stop:-m5(8.6),len:2*SW,main:true},{ax:'z',dir:1,fix:-m5(1.5),stop:-m5(11),len:m5(70),main:false},{ax:'z',dir:-1,fix:m5(1.5),stop:-m5(11),len:m5(70),main:false}];
 lanes.forEach((ln,li)=>{const n=li<2?7:2;for(let i=0;i<n;i++){const kind=rnd();DY.cars.push({ln,u:-ln.len/2+(i+rnd()*.6)*ln.len/n,v:0,v0:m5(8+rnd()*4),bus:kind<.1&&ln.main,taxi:kind>=.1&&kind<.4,col:pick([[.75,.1,.1],[.1,.2,.5],[.85,.85,.85],[.08,.08,.09],[.6,.6,.62],[.15,.4,.25]])})}});
 for(let i=0;i<46;i++){const side=rnd()<.5?1:-1;DY.peds.push({kind:i<14?'cross':'walk',x:-SW+rnd()*SW*2,side,dir:rnd()<.5?1:-1,sp:m5(1.1+rnd()*.6),ph:rnd()*6.28,z:side*m5(9.2+(rnd()-.5)*2.6),cx:(rnd()<.5?-1:1)*m5(6.6),st:'wait',col:pick([[.8,.2,.2],[.2,.4,.7],[.15,.15,.18],[.9,.9,.85],[.2,.55,.35],[.85,.65,.2],[.5,.3,.55]]),skin:pick([[.9,.72,.58],[.7,.5,.36],[.45,.3,.2],[.95,.8,.68]]),jean:pick([[.12,.15,.3],[.1,.1,.12],[.35,.3,.22]]),h:1.6+rnd()*.25})}}
function stepDyn(dt){const t=DY.t+=dt,ms=mainState(t);
 const byLane=new Map();DY.cars.forEach(c=>{(byLane.get(c.ln)||byLane.set(c.ln,[]).get(c.ln)).push(c)});
 byLane.forEach((arr,ln)=>{arr.sort((a,b)=>a.u-b.u);const green=ln.main?ms===0:ms===2;
  arr.forEach((c,i)=>{const L=c.bus?m5(11):m5(4.5);const ahead=arr[(i+1)%arr.length];let gap=ahead.u-c.u;if(gap<=0)gap+=ln.len;gap-=(L+(ahead.bus?m5(11):m5(4.5)))/2+m5(2);if(arr.length<2)gap=1e9;
   let vt=c.v0;vt=Math.min(vt,Math.max(0,gap)*1.4);
   const toStop=ln.stop-(c.u+L/2);if(!green&&toStop>-.03&&toStop<m5(14))vt=Math.min(vt,Math.max(0,toStop-.02)*1.6);
   c.v+=(vt-c.v)*Math.min(1,dt*2.2);c.u+=c.v*dt;if(c.u>ln.len/2)c.u-=ln.len})});
 const go=ms===2&&((t%CYC)-16)<3;
 DY.peds.forEach(p=>{p.ph+=dt*p.sp*7;
  if(p.kind==='walk'){p.x+=p.dir*p.sp*dt;if(Math.abs(p.x)>m5(60))p.x=-Math.sign(p.x)*m5(60)}
  else{if(p.st==='wait'){p.z=p.side*m5(8.4);p.x=p.cx;if(go&&!p.armed){p.armed=1;p.st='go'}if(!go)p.armed=0}
   else{p.z-=p.side*p.sp*1.3*dt;if(p.z*p.side<-m5(8.4)){p.side=-p.side;p.st='wait';p.armed=1;p.z=p.side*m5(8.4)}}}})}
function drawDyn(){const t=DY.t;
 DY.cars.forEach(c=>{const ln=c.ln,L=c.bus?m5(11):m5(4.5);let x,z,yaw;if(ln.ax==='x'){x=ln.dir*c.u;z=ln.fix;yaw=ln.dir>0?0:PI}else{z=ln.dir*c.u;x=ln.fix;yaw=ln.dir>0?-PI/2:PI/2}
  carMesh(x,z,yaw,c.bus?[.12,.35,.6]:c.taxi?[.95,.75,.08]:c.col,{taxi:c.taxi,bus:c.bus,L:L,H:c.bus?m5(2.4):undefined})});
 DY.peds.forEach(p=>{let x=p.x,z=p.z,face;if(p.kind==='walk')face=p.dir>0?0:PI;else face=p.st==='go'?(p.side>0?PI/2:-PI/2):(p.side>0?-PI/2:PI/2);
  const s=m5(1),H=p.h*s,sw=Math.sin(p.ph)*.35*(p.kind==='cross'&&p.st==='wait'?0:1),cf=Math.cos(face),sf=Math.sin(face);const P=(dx,dy,dz)=>[x+dx*cf+dz*sf,dy,z-dx*sf+dz*cf];
  const hip=H*.5,sh=H*.82;
  const legM={c:p.jean,rough:.8,key:'lg'+p.jean[0]},topM={c:p.col,rough:.8,key:'tp'+p.col[0]+p.col[1]},skM={c:p.skin,rough:.7,key:'sk'+p.skin[0]};
  r.limb(P(0,hip,.1*s),P(sw*H*.28,m5(.1),.1*s),.075*s,legM,false);r.limb(P(0,hip,-.1*s),P(-sw*H*.28,m5(.1),-.1*s),.075*s,legM,false);
  r.draw(G().box,M.trs(P(0,(hip+sh)/2,0),[face,0,0],[.24*s,(sh-hip)*1.02,.44*s]),topM);
  r.limb(P(0,sh-.04*s,.25*s),P(-sw*H*.2,hip+.05*s,.27*s),.05*s,topM,false);r.limb(P(0,sh-.04*s,-.25*s),P(sw*H*.2,hip+.05*s,-.27*s),.05*s,topM,false);
  r.sphere(P(0,H*.935,0),.115*s,skM);r.draw(G().sphere,M.trs(P(-.02*s,H*.955,0),null,[.12*s,.1*s,.12*s]),{c:[.12,.09,.06],rough:.9,key:'hr'})});
 const ms=mainState(t),col=[[0,.9,.2],[1,.7,0],[1,.1,.05]];
 for(const sx of[-1,1])for(const sz of[-1,1]){const y=m5(4.7),x=sx*m5(6),z=sz*m5(7.6);r.draw(G().box,M.trs([x,y,z],null,[.02,m5(.9),.02]),{c:[.06,.06,.07],rough:.5});[0,1,2].forEach(st=>{const on=ms===st,c=col[st];r.sphere([x,y+(1-st)*m5(.3),z-sz*.011],.014,{c:on?c:[.1,.1,.1],em:on?c.map(v=>v*1.8):[0,0,0],sh:false,rim:0})})}
}

const AV2=[];function initAv(){sd=5;AV2.length=0;for(let ax=-4;ax<=7;ax++)for(let k=0;k<7;k++)AV2.push({x:ax*2.8+(k%2?.07:-.07),z:-20+rnd()*40,v:(k%2?1:-1)*(.35+rnd()*.25),col:pick([[.75,.1,.1],[.95,.75,.08],[.85,.85,.85],[.08,.08,.09],[.1,.2,.5]])})}
function drawAv(dt){AV2.forEach(c=>{c.z+=c.v*dt;if(c.z>22)c.z=-22;if(c.z<-22)c.z=22;if(Math.hypot(c.x-r.cam.t[0],c.z-r.cam.t[2])>14)return;r.draw(G().box,M.trs([c.x,.007,c.z],[PI/2,0,0],[.034,.009,.016]),{c:c.col,rough:.35,metal:.5});r.draw(G().box,M.trs([c.x,.0135,c.z],[PI/2,0,0],[.018,.006,.014]),{c:[.1,.13,.16],rough:.1,metal:.6})})}
const ESBT = [[0, 5, 1.55, .82], [5, 21, 1.2, .7], [21, 25, .96, .56], [25, 30, .7, .46], [30, 72, .5, .36], [72, 81, .36, .28], [81, 86, .26, .2]];
const DTT = [[0, 150, .62, .62]];
const SKY = {}; let busy = false;
function build() {
  if (busy) return; busy = true; ov.style.display = "flex";
  Object.entries(sB).forEach(([k, b]) => b.style.outline = k === scene ? "2px solid var(--ac,#E8C468)" : "none"); Object.entries(vB).forEach(([k, b]) => b.style.outline = k === view ? "2px solid var(--ac,#E8C468)" : "none");
  setTimeout(() => { try {
    sd = 7; BAKE = []; r.stat.length = 0; r.hold = true;
    const xr = view === "xr" && scene !== "street"; r.near = scene === "street" ? .03 : .1; r.fogD = scene === "street" ? .012 : .026; r.shadowR = scene === "street" ? 9 : 16; if (scene === "street") initDyn(); if (scene === "manhattan") initAv();
    if (xr) { scene === "manhattan" ? xrayScene(ESBT, .038, "lime") : scene === "downtown" ? xrayScene(DTT, .042, "glass") : xrayScene(tiers, HFH, hs) }
    else (scene === "manhattan" ? esb : scene === "downtown" ? citySky : scene === "street" ? street : tower)();
    r.hold = false; r.bake(BAKE); BAKE = [];
    const k = scene === "manhattan" || scene === "street" ? "m" : "d"; SKY.cur = xr ? null : (SKY[k] || (SKY[k] = skyTex(scene === "manhattan" ? "esb" : "sky")));
    const L2 = r.light, cm = r.cam;
    if (xr) { const H = scene === "manhattan" ? 86 * .038 : scene === "downtown" ? 150 * .042 : heroFloors * HFH; cm.t = [0, H * .45, 0]; cm.d = H * 1.3 + 1; cm.pitch = .14; cm.yaw = .55; L2.dir = V.nrm([-.4, .6, .7]); L2.col = [1.6, 1.55, 1.5]; L2.sky = [.55, .6, .7]; L2.gnd = [.2, .2, .22]; BG = [.07, .09, .12] }
    else if (scene === "street") { cm.t = [0, .45, 0]; cm.d = 4.2; cm.pitch = .2; cm.yaw = 1.25; L2.dir = V.nrm([-.4, .7, .5]); L2.col = [1.9, 1.75, 1.5]; L2.sky = [.55, .6, .68]; L2.gnd = [.3, .27, .22]; BG = [.74, .76, .8] }
    else if (scene === "manhattan") { cm.t = [0, 1.9, 0]; cm.d = 8; cm.pitch = .36; cm.yaw = .6; L2.dir = V.nrm([-.5, .7, .45]); L2.col = [1.9, 1.75, 1.5]; L2.sky = [.5, .54, .6]; L2.gnd = [.3, .26, .2]; BG = [.74, .76, .8] }
    else if (scene === "downtown") { cm.t = [0, 2.6, -9]; cm.d = 15; cm.pitch = .2; cm.yaw = .5; L2.dir = V.nrm([-.3, .7, .55]); L2.col = [1.3, 1.35, 1.5]; L2.sky = [.42, .47, .57]; L2.gnd = [.22, .23, .25]; BG = [.62, .7, .8] }
    else { const H = heroFloors * HFH; cm.t = [0, H * .4, 0]; cm.d = H * 1.6 + 3; cm.pitch = .25; cm.yaw = .6; L2.dir = V.nrm([-.4, .7, .5]); L2.col = [1.7, 1.6, 1.45]; L2.sky = [.5, .55, .62]; L2.gnd = [.28, .25, .22]; BG = [.7, .75, .82] }
    r.bg = BG;
  } catch (e) { console.error(e) } ov.style.display = "none"; busy = false }, 30)
}
let BG = [.7, .75, .82];
r.orbit({ minD: .5, maxD: 34, minP: -.05, maxP: 1.45, free: true });
let lastBuilt = 0; build();
u.loop(el, (dt, t) => {
  if (!vEl.offsetParent || busy) return; if (scene === "street" && view !== "xr") { stepDyn(Math.min(dt, .05)); } if (spin && r.idle()) r.cam.yaw += dt * .12;
  r.begin(); if (scene === "street") drawDyn(); else if (scene === "manhattan" && view !== "xr") drawAv(Math.min(dt, .05)); if (SKY.cur) r.draw(G().sphere, M.trs(r.cam.t, null, [-100, -100, -100]), { c: [1, 1, 1], tex: SKY.cur, unlit: true, sh: false, rim: 0 }); r.end()
});
}
const PROMPT = `3D CITY / BUILDING (the user asks to see, build or model a skyscraper, tower, building, city, skyline or famous landmark in 3D, or sends a photo of one). Emit one \`\`\`city3d block — the card draws an orbitable 3D model with detailed facades, rooftops, streets and a structural cutaway (steel frame, elevator core, floors).
 title: Name of the building / place
 scene: manhattan | downtown | tower | street     (manhattan = Empire State + Manhattan grid with moving traffic; downtown = glass-tower skyline; tower = a custom tower inside a city; street = street level with shops, traffic, pedestrians and traffic lights)
 floors: 60                               (for scene tower; 10-150)
 style: lime | glass | dark | white | brick | conc     (facade material)
 tier: 0 | 12 | 120 | 80                  (optional, repeatable: from-floor | to-floor | width m | depth m — builds set-backs; widths 40-160)
After the block add 2-3 sentences about the real building (height, year, structure) in the user's language.`;
PHX.register({ id: "city3d", alias: ["city3d", "city", "skyscraper", "building3d"], title: { en: "3D city" }, building: { en: "Building the city…", fa: "در حال ساخت شهر…" }, act: { en: "Modelling a 3D city", fa: "ساخت شهر سه‌بعدی" },
  want: /(skyscraper|skyline|empire state|burj|tower in 3d|3d (city|building|tower)|city in 3d|آسمان.?خراش|برج|شهر.{0,6}(سه.?بعدی|3d)|ساختمان.{0,8}(سه.?بعدی|3d)|امپایر)/i, prompt: PROMPT, mount });
})();
