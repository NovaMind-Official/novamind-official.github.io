/* Phraortes · World3D — procedural 3D city kit (facades, streets, shops, cars, people). Shared by the 3D city card and the video studio. */
(function () {
"use strict";
if (!window.G3D) return;
/* ---------- photo → cast member: face texture, skin/hair/clothes colours (all in-browser, no models) ---------- */
function analyzePhoto(img,box){let fx,fy,fw,fh;const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
 const iw=img.naturalWidth||img.width,ih=img.naturalHeight||img.height,sc=Math.min(1,220/Math.max(iw,ih)),w=Math.max(8,iw*sc|0),h=Math.max(8,ih*sc|0),c=mk(w,h),g=c.getContext('2d',{willReadFrequently:true});g.drawImage(img,0,0,w,h);const D=g.getImageData(0,0,w,h).data;
 const px=(x,y)=>{const i=(y*w+x)*4;return[D[i],D[i+1],D[i+2]]};
 const isSkin=(R,G,B)=>{const Y=.299*R+.587*G+.114*B,Cb=128-.169*R-.331*G+.5*B,Cr=128+.5*R-.419*G-.081*B;return Y>45&&Cb>77&&Cb<128&&Cr>134&&Cr<175&&R>G&&G>B*0.85};
 const bx=box||{cx:.5,cy:.33,w:.3};fw=bx.w*w;fh=fw*1.32;fx=bx.cx*w;fy=bx.cy*h-fh/2;
 const S2=1/sc,F={x:fx*S2,y:fy*S2,w:fw*S2,h:fh*S2};
 /* colour sampling helper on the small image */
 const avg=(x0,y0,x1,y1,dark)=>{x0=Math.max(0,x0|0);y0=Math.max(0,y0|0);x1=Math.min(w-1,x1|0);y1=Math.min(h-1,y1|0);const a=[];for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const p=px(x,y);a.push([p[0]+p[1]+p[2],p])}if(!a.length)return null;a.sort((u,v)=>u[0]-v[0]);const sel=dark?a.slice(0,Math.max(1,a.length*dark|0)):a;let r=0,gg=0,b=0;sel.forEach(q=>{r+=q[1][0];gg+=q[1][1];b+=q[1][2]});const L=sel.length;return[r/L/255,gg/L/255,b/L/255]};
 const lin=c=>c&&c.map(v=>Math.pow(v,2.2)),clampc=c=>c&&c.map(v=>Math.max(.02,Math.min(.98,v)));
 const chin=fy+fh,skin=avg(fx-fw*.22,fy+fh*.38,fx+fw*.22,fy+fh*.62,0),hair=avg(fx-fw*.4,fy-fh*.34,fx+fw*.4,fy+fh*.02,.55),top=avg(fx-fw*.35,chin+fh*.5,fx+fw*.35,chin+fh*.95,.8);
 const full=fh/h<.16;let bot=null,shoe=null;if(full){if(chin+fh*3.9<h)bot=avg(fx-fw*.4,chin+fh*3.1,fx+fw*.4,chin+fh*3.9,.8);if(chin+fh*6.2<h)shoe=avg(fx-fw*.7,chin+fh*5.7,fx+fw*.7,chin+fh*6.3,.7)}
 /* equirectangular face texture for an ellipsoid head whose front is at u=.25 */
 const full2=mk(Math.min(1600,iw),Math.min(1600,iw)*ih/iw|0),fg=full2.getContext('2d',{willReadFrequently:true});full2.height=Math.round(full2.width*ih/iw);fg.drawImage(img,0,0,full2.width,full2.height);const fs=full2.width/iw,FD=fg.getImageData(0,0,full2.width,full2.height),FW=full2.width,FH=full2.height;
 const TW=512,TH=256,tc=mk(TW,TH),tg=tc.getContext('2d'),T=tg.createImageData(TW,TH),sk0=(skin||[.7,.5,.4]).map(v=>v*255);
 const Fx=F.x*fs,Fy=F.y*fs,Fw=F.w*fs,Fh=F.h*fs,Ry=.123,top3=.085+.012,bot3=-.115;
 for(let v=0;v<TH;v++){const th=(v+.5)/TH*Math.PI,st=Math.sin(th),yy=Ry*Math.cos(th);for(let u=0;u<TW;u++){const ph=(u+.5)/TW*Math.PI*2,cp=Math.cos(ph),sn=Math.sin(ph),i=(v*TW+u)*4;
  const front=sn,lat=st*cp; /* sn>0 = facing viewer */
  const sx=Fx+lat*Fw*.5,sy=Fy+(top3-yy)/(top3-bot3)*Fh*1.0;let r=sk0[0],gg=sk0[1],b=sk0[2];
  if(front>-.1&&sx>=0&&sy>=0&&sx<FW-1&&sy<FH-1){const xi=sx|0,yi=sy|0,j=(yi*FW+xi)*4,k=Math.min(1,Math.max(0,(front+.1)/.55));r=sk0[0]+(FD.data[j]-sk0[0])*k;gg=sk0[1]+(FD.data[j+1]-sk0[1])*k;b=sk0[2]+(FD.data[j+2]-sk0[2])*k}
  T.data[i]=Math.min(255,r*.9);T.data[i+1]=Math.min(255,gg*.88);T.data[i+2]=Math.min(255,b*.86);T.data[i+3]=255}}
 tg.putImageData(T,0,0);
 const th=mk(96,96),tgx=th.getContext('2d');const cs2=Math.max(F.w,F.h)*1.7;tgx.drawImage(img,F.x+F.w/2-cs2/2,F.y+F.h/2-cs2/2.2,cs2,cs2,0,0,96,96);
 return{face:tc,thumb:th,skin:lin(clampc(skin)),hair:lin(clampc(hair)),top:lin(clampc(top)),bot:lin(clampc(bot)),shoe:lin(clampc(shoe)),full:full,box:F}}

const G3 = G3D, M = G3.M, V = G3.V, PI = Math.PI;
window.W3D = { analyze: analyzePhoto, make: function (r, cfg) {
cfg = cfg || {}; const hs = cfg.style || "lime", HFH = .038;
let tiers = cfg.tiers || [[0, 11, 1.2, .8], [11, 33, .9, .62], [33, 60, .6, .46]]; let heroFloors = Math.max.apply(null, tiers.map(t => t[1]));
function photoTex(an,id){return{tex:r.tex(an.face,false),id:id||1,skin:an.skin,hair:an.hair,top:an.top,bot:an.bot,shoe:an.shoe}}
function setTiers(f) { f = Math.max(8, Math.min(160, Math.round(f))); tiers = f < 20 ? [[0, f, .6, .45]] : [[0, Math.round(f * .18), 1.2, .8], [Math.round(f * .18), Math.round(f * .55), .9, .62], [Math.round(f * .55), f, .6, .46]]; heroFloors = f }
const MODE={night:false,t:'day'};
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
function tile(name){const ck=name+(MODE.night?'n':'');if(TC[ck])return TC[ck];const S=ST[name],N=512,cv=mk(N,N),g=cv.getContext('2d'),bw=N/4,fh=N/4;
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
   if(rnd()<S.lit+.03+(MODE.night?.4:0)){g.fillStyle='rgba(255,226,160,.45)';g.fillRect(x+2,gy,bw-4,fh-sp)}
   g.fillStyle=S.frame;g.fillRect(x,y,3,fh);g.fillRect(x,y,bw,3);g.fillRect(x,y+sp-2,bw,3);
  }else{
   const mx=bw*.2,my=fh*.2,wx=x+mx,wy=y+my,ww=bw-2*mx,wh=fh-2*my-fh*.04;
   if(S.lintel){g.fillStyle=S.lintel;g.fillRect(wx-6,wy-9,ww+12,8)}
   g.fillStyle=S.frame;g.fillRect(wx-4,wy-4,ww+8,wh+8);
   let gg=g.createLinearGradient(0,wy,0,wy+wh);gg.addColorStop(0,S.glass[0]);gg.addColorStop(1,S.glass[1]);g.fillStyle=gg;g.fillRect(wx,wy,ww,wh);
   g.fillStyle='rgba(235,245,255,'+(.1+rnd()*.2)+')';g.beginPath();g.moveTo(wx,wy);g.lineTo(wx+ww*.6,wy);g.lineTo(wx+ww*.1,wy+wh);g.lineTo(wx,wy+wh);g.fill();
   const L=rnd();if(L<S.lit*(MODE.night?9:1)){g.fillStyle='rgba(255,214,140,.65)';g.fillRect(wx,wy,ww,wh)}else if(L<S.lit+S.curt*.5){g.fillStyle=`rgba(${210+rnd()*30|0},${200+rnd()*30|0},${180+rnd()*30|0},.55)`;g.fillRect(wx,wy,ww,wh*(.3+rnd()*.7))}
   g.fillStyle=S.frame;g.fillRect(wx+ww/2-1.5,wy,3,wh);g.fillRect(wx,wy+wh*.38,ww,3); /* mullion + transom */
   if(S.sill){g.fillStyle=S.sill;g.fillRect(wx-8,wy+wh+4,ww+16,7);g.fillStyle='rgba(0,0,0,.22)';g.fillRect(wx-6,wy+wh+11,ww+12,5)}
   g.fillStyle='rgba(0,0,0,.18)';g.fillRect(wx-4,wy-4,ww+8,3); g.fillRect(wx-4,wy-4,3,wh+8);
  }}
 /* floor slab lines */
 g.fillStyle='rgba(0,0,0,.18)';for(let f=0;f<4;f++)g.fillRect(0,f*fh,N,2);
 return TC[ck]={t:r.tex(cv,true),glass:!!S.full}}
/* ground-floor storefront band */
let SF;function shop(){if(SF)return SF;const cv=mk(256,128),g=cv.getContext('2d');g.fillStyle='#2b2623';g.fillRect(0,0,256,128);const cols=['#c9473a','#2f6a8f','#d6a73a','#3b7d52','#8a4f9a'];for(let i=0;i<4;i++){const x=i*64+4;g.fillStyle=cols[(rnd()*5)|0];g.fillRect(x,6,56,16);g.fillStyle='#7fa0b4';g.fillRect(x,30,56,86);g.fillStyle='rgba(255,230,170,.5)';g.fillRect(x,30,56,86*rnd());g.fillStyle='rgba(255,255,255,.25)';g.beginPath();g.moveTo(x,30);g.lineTo(x+30,30);g.lineTo(x,100);g.fill();g.fillStyle='#111';g.fillRect(x+27,30,2,86)}return SF=r.tex(cv,true)}
/* sky dome */
function skyTex(kind){if(kind==='dusk'||kind==='night')return skyTex2(kind);const cv=mk(1024,512),g=cv.getContext('2d');const gr=g.createLinearGradient(0,0,0,512);
 if(kind==='sky'){gr.addColorStop(0,'#7f95b3');gr.addColorStop(.45,'#a9bcd2');gr.addColorStop(.5,'#c9d5e2');gr.addColorStop(1,'#c9d5e2')}else{gr.addColorStop(0,'#6f93c0');gr.addColorStop(.42,'#a8c3e0');gr.addColorStop(.5,'#dfe6ea');gr.addColorStop(1,'#dfe6ea')}
 g.fillStyle=gr;g.fillRect(0,0,1024,512);
 const amount=kind==='sky'?340:160;
 for(let i=0;i<amount;i++){const x=rnd()*1024,y=40+rnd()*190,s=30+rnd()*90;for(let k=0;k<7;k++){const gg=g.createRadialGradient(x+(rnd()-.5)*s,y+(rnd()-.5)*s*.25,0,x,y,s);gg.addColorStop(0,kind==='sky'?'rgba(235,238,245,.34)':'rgba(255,255,255,.4)');gg.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gg;g.fillRect(x-s*1.5,y-s,s*3,s*2)}if(x<150||x>870){/* wrap seam */}}
 return r.tex(cv,false)}
/* ---------- building ---------- */

function skyTex2(kind){const cv=mk(1024,512),g=cv.getContext('2d'),gr=g.createLinearGradient(0,0,0,512);
 if(kind==='dusk'){gr.addColorStop(0,'#3d4a7a');gr.addColorStop(.3,'#a8789a');gr.addColorStop(.46,'#f2a56a');gr.addColorStop(.5,'#ffd9a0');gr.addColorStop(1,'#ffd9a0')}else{gr.addColorStop(0,'#03050d');gr.addColorStop(.35,'#0b1330');gr.addColorStop(.48,'#1d2a55');gr.addColorStop(.5,'#26345f');gr.addColorStop(1,'#26345f')}
 g.fillStyle=gr;g.fillRect(0,0,1024,512);
 if(kind==='night')for(let i=0;i<260;i++){g.fillStyle=`rgba(255,255,255,${.15+rnd()*.7})`;const y=rnd()*230;g.fillRect(rnd()*1024,y,rnd()<.15?2:1,rnd()<.15?2:1)}
 for(let i=0;i<150;i++){const x=rnd()*1024,y=50+rnd()*190,s=30+rnd()*90;for(let k=0;k<6;k++){const gg=g.createRadialGradient(x+(rnd()-.5)*s,y+(rnd()-.5)*s*.25,0,x,y,s);gg.addColorStop(0,kind==='dusk'?'rgba(255,190,150,.28)':'rgba(70,85,130,.25)');gg.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gg;g.fillRect(x-s*1.5,y-s,s*3,s*2)}}
 return r.tex(cv,false)}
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
 add(G().box,M.trs([x,.007,z],[0,al?PI/2:0,0],[L,.008,Wd]),{c:cc,rough:.35,metal:.5,key:'c'+cc[0]});add(G().box,M.trs([x,.0135,z],[0,al?PI/2:0,0],[L*.5,.006,Wd*.85]),{c:[.1,.13,.16],rough:.1,metal:.6,key:'cg'})}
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
 for(let i=0;i<14;i++)add(G().box,M.trs([-SW+rnd()*SW*2,.0025,(rnd()-.5)*m(11)],[0,rnd()*3,0],[.2+rnd()*.5,.002,.15+rnd()*.3]),{c:[.14,.145,.155],rough:1,key:'patch'});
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
  for(const sz of[-1,1])add2(G().box,P([0,.3+Hb/2,sz*(Wb/2+.006)],[Lb*.98,Hb*.82,.01],[0,sz>0?0:PI,0]),{c:[1,1,1],tex:busTex(),rough:.3,metal:.2,key:'busp'});
  add2(G().box,P([Lb/2+.006,.3+Hb*.58,0],[.01,Hb*.5,Wb*.9]),{c:[.05,.08,.12],rough:.05,metal:.7,key:'busg'});add2(G().box,P([Lb/2+.01,.3+Hb*.92,0],[.012,.2,1.4]),{c:[1,.6,.1],em:[1.6,.9,.2],sh:false,key:'busd'});
  add2(G().box,P([0,.3+Hb+.08,0],[Lb*.9,.16,Wb*.85]),{c:[.8,.82,.85],rough:.5,key:'busr'});
  for(const sx of[-3.2,3.2])for(const sz of[-1,1]){add2(G().cyl,P([sx,.5,sz*(Wb/2-.1)],[.5,.3,.5],[PI/2,0,0]),{c:[.04,.04,.05],rough:.9,key:'tyre'});add2(G().cyl,P([sx,.5,sz*(Wb/2+.0)],[.3,.31,.3],[PI/2,0,0]),{c:[.7,.72,.75],metal:.8,rough:.3,key:'rim'})}
  return}
 const g=carGeos(),pm={c:col,rough:.22,metal:.6,rim:.2,key:'cp'+kk};
 add2(g.body,P([0,0,0],1),pm);add2(g.glass,P([0,0,0],1),{c:[.05,.07,.1],rough:.04,metal:.85,rim:.3,key:'cgl2'});add2(g.roof,P([0,0,0],1),pm);
 for(const sx of[-1,1])for(const sz of[-1,1]){add2(G().cyl,P([sx*1.4,.33,sz*.78],[.33,.21,.33],[PI/2,0,0]),{c:[.03,.03,.035],rough:.85,key:'tyre'});add2(G().cyl,P([sx*1.4,.33,sz*.885],[.21,.02,.21],[PI/2,0,0]),{c:[.78,.8,.84],metal:.9,rough:.25,key:'rim'});add2(G().cyl,P([sx*1.4,.33,sz*.9],[.06,.02,.06],[PI/2,0,0]),{c:[.2,.2,.22],metal:.8,key:'hub'})}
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
function drawAv(dt){AV2.forEach(c=>{c.z+=c.v*dt;if(c.z>22)c.z=-22;if(c.z<-22)c.z=22;if(Math.hypot(c.x-r.cam.t[0],c.z-r.cam.t[2])>14)return;r.draw(G().box,M.trs([c.x,.007,c.z],[0,PI/2,0],[.034,.009,.016]),{c:c.col,rough:.35,metal:.5});r.draw(G().box,M.trs([c.x,.0135,c.z],[0,PI/2,0],[.018,.006,.014]),{c:[.1,.13,.16],rough:.1,metal:.6})})}
const ESBT = [[0, 5, 1.55, .82], [5, 21, 1.2, .7], [21, 25, .96, .56], [25, 30, .7, .46], [30, 72, .5, .36], [72, 81, .36, .28], [81, 86, .26, .2]];
const DTT = [[0, 150, .62, .62]];
/* ================= ACTORS: rigged stylised humans with face, hair, clothes ================= */
const SKIN=[[.95,.78,.66],[.86,.66,.5],[.7,.5,.36],[.5,.34,.24],[.36,.24,.17]],HAIR=[[.08,.06,.05],[.22,.14,.08],[.45,.3,.15],[.72,.6,.36],[.65,.65,.67],[.3,.16,.1]];
const COL={red:[.75,.1,.1],blue:[.12,.25,.65],green:[.12,.45,.22],black:[.07,.07,.08],white:[.9,.9,.88],yellow:[.9,.72,.12],orange:[.9,.4,.08],pink:[.9,.45,.6],purple:[.45,.2,.6],gray:[.45,.46,.5],grey:[.45,.46,.5],brown:[.38,.24,.14],navy:[.08,.12,.3],beige:[.76,.66,.5]};
function Actor(d){d=d||{};const f=!!d.female,ph=d.photo||null;return{x:d.x||0,z:d.z||0,yaw:d.yaw||0,h:d.h||(f?1.66:1.78)*(d.kid?.62:1),f:f,kid:!!d.kid,old:!!d.old,photo:ph,
 sk:d.skin||(ph&&ph.skin)||SKIN[(rnd()*3)|0],hair:d.hair||(ph&&ph.hair)||HAIR[(rnd()*HAIR.length)|0],hs:d.hs||(f?pick(['long','long','bun','short']):pick(['short','short','short','bald'])),
 top:d.top||(ph&&ph.top)||pick([[.75,.1,.1],[.12,.25,.65],[.9,.9,.88],[.12,.45,.22],[.9,.72,.12],[.07,.07,.08],[.45,.46,.5]]),bot:d.bot||(ph&&ph.bot)||pick([[.1,.14,.3],[.08,.08,.09],[.35,.3,.22],[.45,.46,.5]]),shoe:d.shoe||(ph&&ph.shoe)||[.1,.08,.07],
 coat:!!d.coat,dress:!!d.dress,jacket:!!d.jacket,cap:!!d.cap,beard:d.beard||null,prop:d.prop||null,lip:d.lip||null,stripe:!!d.stripe,boots:!!d.boots,sleeve:d.sleeve||'long',
 act:d.act||'idle',from:d.from||null,to:d.to||null,sp:d.sp||0,t:rnd()*10,ph:rnd()*6.28,mv:0,dir:1,p:{},hsw:0,hsv:0,seed:rnd()*100}}
function stepActor(a,dt){a.t+=dt;const run=a.act==='run',walk=a.act==='walk'||run,sp=a.sp||(run?3.6:1.35);
 if(walk&&a.from&&a.to){const dx=a.to[0]-a.from[0],dz=a.to[1]-a.from[1],L=Math.hypot(dx,dz)||1;a.mv+=a.dir*sp*dt/L;if(a.mv>1){a.mv=1;a.dir=-1}if(a.mv<0){a.mv=0;a.dir=1}a.x=a.from[0]+dx*a.mv;a.z=a.from[1]+dz*a.mv;a.yaw=Math.atan2(-dz*a.dir,dx*a.dir)}
 a.ph+=dt*(run?9:walk?5.6:0);
 /* hair = damped spring driven by head motion (secondary motion) */
 const tgt=(a.p&&a.p.hy||0)*.35+(walk?Math.sin(a.ph)*.3:Math.sin(a.t*.9+a.seed)*.12);a.hsv+=((tgt-a.hsw)*60-a.hsv*7)*dt;a.hsw+=a.hsv*dt}
const sm=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
function poseActor(a){const t=a.t,p=a.ph,P={lean:0,bob:0,hp:0,hy:0,mouth:0,smile:0,brow:0,blink:0,tw:0,aL:{f:.05,ab:.12,e:.15},aR:{f:.05,ab:.12,e:.15},lL:{a:0,b:0},lR:{a:0,b:0},hipDrop:0,sway:0,shift:0,gaze:[0,0],breath:Math.sin(t*1.7+a.seed)};
 const bp=(t*.27+a.seed)%1;P.blink=Math.max(0,1-Math.abs(bp*3.7-.1)/.09);if(P.blink>0)P.blink=Math.min(1,P.blink*1.4);
 P.hy=Math.sin(t*.5+a.seed)*.12;P.hp=Math.sin(t*.4)*.03;P.gaze=[Math.sin(t*.7+a.seed)*.4+Math.sin(t*3.1)*.08,Math.sin(t*.5)*.2];P.bob=P.breath*.003;
 /* idle: weight shift onto one leg, relaxed arms */
 const ws=Math.sin(t*.35+a.seed)*.5,wk=sm(-.2,.6,ws);P.shift=(wk*2-1)*.012;P.sway=P.shift;P.lL.b=.04+wk*.12;P.lR.b=.04+(1-wk)*.12;P.lL.a=.03*wk;P.lR.a=.03*(1-wk);P.tw=Math.sin(t*.3)*.04;P.aL.f=.04+Math.sin(t*.6)*.02;P.aR.f=.05;P.aL.ab=.1;P.aR.ab=.1;
 const walk=a.act==='walk'||a.act==='run',run=a.act==='run';
 if(walk){const A=run?.9:.46,s=Math.sin(p),c=Math.cos(p);P.lL.a=A*s;P.lR.a=-A*s;P.lL.b=Math.max(0,-c)*(run?1.5:.95)*(s>0?0:1)+(run?.3:.07);P.lR.b=Math.max(0,c)*(run?1.5:.95)*(s<0?0:1)+(run?.3:.07);
  const k=run?.8:.42;P.aL.f=-A*s*k*1.15;P.aR.f=A*s*k*1.15;P.aL.e=run?1.3:.22+Math.max(0,s)*.35;P.aR.e=run?1.3:.22+Math.max(0,-s)*.35;P.aL.ab=.09;P.aR.ab=.09;P.lean=run?.28:.045;P.bob=-Math.abs(Math.cos(p))*(run?.04:.02)+.012;P.hy=Math.sin(p*.5)*.05;P.hp=Math.sin(p*2)*.012;P.sway=Math.sin(p)*.03;P.tw=Math.sin(p)*(run?.3:.17);P.shift=0}
 else if(a.act==='talk'){const g1=Math.sin(t*2.3),g2=Math.sin(t*1.7+1),w=Math.sin(t*2.1);P.aR.f=.9+g1*.25;P.aR.e=1.25+g2*.35;P.aR.ab=.22;P.aL.f=.35+g2*.15;P.aL.e=.9+g1*.25;P.aL.ab=.15;P.hp=Math.sin(t*3.1)*.045*(w>0?1:.3)+.02;P.hy=Math.sin(t*.9)*.2;P.mouth=(Math.sin(t*13)*.5+.5)*(Math.sin(t*5.3+1)*.5+.55)*(w>-.3?1:.15);P.smile=.25;P.brow=Math.max(0,Math.sin(t*2.7))*.7;P.tw=Math.sin(t*1.1)*.06}
 else if(a.act==='laugh'){const s=Math.sin(t*15),e2=Math.sin(t*1.4)*.5+.5;P.hp=-.1-e2*.08;P.bob=Math.abs(s)*.006+.002;P.sway=Math.sin(t*3)*.01;P.mouth=.55+Math.abs(s)*.4;P.smile=1;P.blink=.6;P.brow=.5;P.aL.f=.35;P.aL.e=.9;P.aR.f=.2;P.aR.e=.6;P.lean=-.05;P.tw=Math.sin(t*2)*.05;P.hy=Math.sin(t*.8)*.15}
 else if(a.act==='smile'){P.smile=.8;P.mouth=.05;P.hy=Math.sin(t*.4)*.18;P.hp=-.02;P.brow=.2}
 else if(a.act==='wave'){P.aR.f=2.7;P.aR.ab=.55;P.aR.e=Math.sin(t*7)*.55+.4;P.hy=.1;P.mouth=.35;P.smile=.8}
 else if(a.act==='phone'){P.aR.f=2.0;P.aR.e=2.3;P.aR.ab=.1;P.hy=-.5;P.hp=.06;P.mouth=(Math.sin(t*10)*.5+.5)*(Math.sin(t*1.8)>0?1:0)}
 else if(a.act==='dance'){const s=Math.sin(t*5),c=Math.cos(t*5);P.bob=-Math.abs(s)*.04;P.sway=s*.06;P.aL.f=2.2+c*.5;P.aR.f=2.2-c*.5;P.aL.ab=.5;P.aR.ab=.5;P.aL.e=.5;P.aR.e=.5;P.lL.a=.15*s;P.lR.a=-.15*s;P.lL.b=Math.max(0,s)*.5+.1;P.lR.b=Math.max(0,-s)*.5+.1;P.hy=s*.4;P.lean=.05*c;P.mouth=.4;P.smile=.8;P.tw=s*.2}
 else if(a.act==='sit'){P.lL.a=1.45;P.lR.a=1.45;P.lL.b=1.4;P.lR.b=1.4;P.aL.f=.9;P.aR.f=.9;P.aL.e=.7;P.aR.e=.7;P.lean=.05;P.hipDrop=.42;P.hy=Math.sin(t*.6)*.3;P.shift=0;P.sway=0}
 else if(a.act==='look'){P.hy=Math.sin(t*.7)*.9;P.hp=Math.sin(t*.5)*.1;P.gaze=[Math.sin(t*.7)*.3,0]}
 return P}
function drawActor(a){const S=.2,H=a.h*(a.old?.97:1),k=H/1.7,b=a.f?.93:1,P=a.p=poseActor(a),cf=Math.cos(a.yaw),sf=Math.sin(a.yaw),ph=a.photo;
 const W=(x,y,z)=>[(a.x+x*cf+z*sf)*S,y*S,(a.z-x*sf+z*cf)*S];
 const mm=(c,o)=>Object.assign({c:c,rough:.7,rim:.12},o||{});
 const sk=mm(a.sk,{rough:.62,rim:.28,em:a.sk.map(v=>v*.045)}),skM=ph&&ph.tex?mm([1,1,1],{tex:ph.tex,rough:.6,rim:.22,key:'face'+(ph.id||0)}):sk;
 const lea=a.jacket,fab=(c)=>mm(c,{rough:.9,rim:.1}),topM=lea?mm(a.top,{rough:.34,metal:.06,rim:.3}):fab(a.top),botM=mm(a.bot,{rough:.88,rim:.08}),shM=mm(a.shoe,{rough:.45,metal:.08,rim:.15});
 const hairM=mm(a.hair,{rough:.38,metal:.12,rim:.4}),capM=mm(a.cap&&a.hair||a.hair,{rough:.8,rim:.12});
 const lim=(p1,p2,rad,m)=>r.limb(W(...p1),W(...p2),rad*k*S,m,false),bl=(p,rad,m,sc)=>r.draw(G().sphere,M.trs(W(...p),[0,a.yaw,0],sc?sc.map(v=>v*k*S):rad*k*S),m);
 const hipY=.575*H-P.hipDrop+P.bob,hw=.09*k*(a.f?1.08:1),sw=.185*k*b,C=[P.sway,hipY,0],T=.45*k,cs=[Math.sin(P.lean),Math.cos(P.lean)],chest=[C[0]+T*cs[0],C[1]+T*cs[1]];
 const sn=Math.sin(P.tw),cn=Math.cos(P.tw),sn2=Math.sin(-P.tw*1.3),cn2=Math.cos(-P.tw*1.3);
 /* ---- legs ---- */
 const U=.44*k,Ls=.43*k;[[1,P.lL],[-1,P.lR]].forEach(([sd,L])=>{const hp=[C[0]+sd*hw*sn,hipY-.02*k,sd*hw*cn],kn=[hp[0]+U*Math.sin(L.a),hp[1]-U*Math.cos(L.a),hp[2]],an=[kn[0]+Ls*Math.sin(L.a-L.b),kn[1]-Ls*Math.cos(L.a-L.b),hp[2]];
  const sdz=sd*.06*k,tp=.075*k*b;
  lim(hp,kn,.072*k*b,botM);bl([hp[0],hp[1]+.01*k,hp[2]],.08*k,botM,[.075,.085,.08*b]);bl(kn,.056*k,botM);
  const bt=a.boots,calf=a.dress&&a.f?sk:botM;lim(kn,an,.05*k,bt?shM:calf);if(bt){lim(kn,[kn[0]+(an[0]-kn[0])*.45,kn[1]+(an[1]-kn[1])*.45,kn[2]],.056*k,shM)}
  if(a.stripe){const off=sd*.062*k*b;lim([hp[0],hp[1]-.03*k,hp[2]+off*1.02],[kn[0],kn[1],kn[2]+off*.95],.007*k,mm([.93,.93,.93],{rough:.7}));lim([kn[0],kn[1],kn[2]+off*.9],[an[0],an[1]+.04*k,an[2]+off*.78],.006*k,mm([.93,.93,.93],{rough:.7}))}
  const ang=-(L.a-L.b)*.45,hl=[an[0]-.035*k,an[1]-.045*k,hp[2]],to=[an[0]+.115*k*Math.cos(ang),an[1]-.06*k+.1*k*Math.sin(-ang)*-1,hp[2]];lim(hl,to,.035*k,shM);bl([to[0]-.01*k,to[1]-.005*k,hp[2]],.03*k,shM,[.05,.026,.036]);bl([an[0],an[1]-.01*k,hp[2]],.04*k,shM,[.045,.05,.04])});
 /* ---- torso (pelvis, waist, ribcage, shoulders) ---- */
 const mid=[(C[0]+chest[0])/2,(C[1]+chest[1])/2],rib=[C[0]+(chest[0]-C[0])*.78,C[1]+(chest[1]-C[1])*.78],shY=[chest[0],chest[1]-.02*k];
 const body=a.dress?topM:(a.coat?topM:topM);
 bl([C[0],C[1]+.01*k,0],.1*k,a.dress||a.coat?body:botM,[.1,.095,.15*b]);lim([C[0],C[1]+.06*k,0],[mid[0],mid[1],0],.1*k*b,body);
 bl([rib[0],rib[1]-.01*k,0],.1*k,body,[.105,.2,.165*b]);bl([chest[0]+.004*k,chest[1]-.05*k,0],.1*k,body,[.098,.1,.19*b]);
 if(a.f){bl([chest[0]+.062*k,chest[1]-.085*k,.045*k],.046*k,body);bl([chest[0]+.062*k,chest[1]-.085*k,-.045*k],.046*k,body)}
 if(a.coat||a.dress||lea){const hem=[C[0]+Math.sin(P.lean*.3)*.02,hipY-(a.dress?.30:.07)*k];bl([C[0],C[1]-.04*k,0],.11*k,body,[.115,a.dress?.25:.12,.155*b]);if(a.dress)lim([C[0],C[1]-.04*k,0],[hem[0],hem[1]-.12*k,0],.15*k*b,body)}
 /* leather jacket details: front zip, collar, lapels, seams */
 if(lea){const fx=.103*k;lim([chest[0]+fx*.9,chest[1]-.05*k,.012*k],[C[0]+.105*k,C[1]-.06*k,.012*k],.0045*k,mm([.62,.62,.64],{rough:.3,metal:.9}));
  for(const sd of[1,-1]){lim([chest[0]+.07*k,chest[1]+.02*k,sd*.06*k],[chest[0]+.095*k,chest[1]-.09*k,sd*.03*k],.02*k,topM);lim([chest[0]+.03*k,chest[1]+.045*k,sd*.07*k],[chest[0]+.05*k,chest[1]+.02*k,sd*.1*k],.017*k,topM);lim([chest[0]+.02*k,chest[1]-.12*k,sd*.1*k],[C[0]+.02*k,C[1]-.03*k,sd*.145*k],.006*k,mm([.03,.03,.04],{rough:.9}))}
  bl([chest[0]+.07*k,chest[1]-.03*k,0],.04*k,mm([.2,.2,.22],{rough:.9}),[.025,.06,.06])}
 /* shoulders + arms */
 const Ua=.3*k,Fa=.27*k;[[1,P.aL],[-1,P.aR]].forEach(([sd,A])=>{const sp=[shY[0]-sd*sw*Math.sin(P.tw*1.3)*.5,shY[1],sd*sw*cn2],s0=sp;bl(s0,.05*k,topM,[.052,.058,.056]);
  const d1=[Math.sin(A.f)*Math.cos(A.ab),-Math.cos(A.f)*Math.cos(A.ab),sd*Math.sin(A.ab)],el=[s0[0]+Ua*d1[0],s0[1]+Ua*d1[1],s0[2]+Ua*d1[2]],f2=A.f+A.e,d2=[Math.sin(f2)*Math.cos(A.ab*.6),-Math.cos(f2)*Math.cos(A.ab*.6),sd*Math.sin(A.ab*.6)],wr=[el[0]+Fa*d2[0],el[1]+Fa*d2[1],el[2]+Fa*d2[2]];
  const short=a.sleeve==='short',sl=a.sleeve==='none',ua=short||sl?(a.sleeve==='none'?sk:topM):topM,fm=a.coat||lea||a.sleeve==='long'?topM:sk;
  lim(s0,el,.047*k*(lea?1.1:1),short?topM:sl?sk:topM);if(short){const mq=[s0[0]+(el[0]-s0[0])*.55,s0[1]+(el[1]-s0[1])*.55,s0[2]+(el[2]-s0[2])*.55];lim(s0,mq,.054*k,topM);lim(mq,el,.043*k,sk)}
  bl(el,.043*k,short?sk:topM);lim(el,wr,.037*k*(lea?1.1:1),short?sk:fm);if(lea||a.coat){lim([wr[0]-d2[0]*.03*k,wr[1]-d2[1]*.03*k,wr[2]-d2[2]*.03*k],wr,.042*k,topM)}
  /* hand: palm + thumb + four curled fingers */
  const hc=[wr[0]+d2[0]*.045*k,wr[1]+d2[1]*.045*k,wr[2]+d2[2]*.045*k];bl(hc,.04*k,sk,[.05,.058,.026]);bl([hc[0]+.02*k,hc[1]+.01*k,hc[2]-sd*.025*k],.016*k,sk);
  for(let i=0;i<4;i++){const o=(i-1.5)*.0135*k,cl=.24+i*.03,f1=[hc[0]+d2[0]*.06*k+.0,hc[1]+d2[1]*.06*k,hc[2]+d2[2]*.06*k+o*.6],f2=[f1[0]+(d2[0]*.7+.28)*.035*k,f1[1]+d2[1]*.035*k*.85,f1[2]+(-sd*cl)*.03*k];lim([hc[0]+d2[0]*.035*k,hc[1]+d2[1]*.035*k,hc[2]+d2[2]*.035*k+o],f1,.0085*k,sk);lim(f1,f2,.0078*k,sk)}
  if(sd===-1&&a.prop==='camera'){const c0=[hc[0]+.035*k,hc[1]-.055*k,hc[2]];const bm=M.trs(W(...c0),[0,a.yaw,0],[.095*k*S,.06*k*S,.055*k*S]);r.draw(G().box,bm,mm([.04,.04,.045],{rough:.55,metal:.2}));
   lim([c0[0]+.05*k,c0[1]-.004*k,c0[2]],[c0[0]+.115*k,c0[1]-.004*k,c0[2]],.03*k,mm([.03,.03,.035],{rough:.3,metal:.5}));lim([c0[0]+.115*k,c0[1]-.004*k,c0[2]],[c0[0]+.12*k,c0[1]-.004*k,c0[2]],.022*k,mm([.05,.08,.12],{rough:.05,metal:.9,rim:.6}));
   const nkp=[chest[0]+.03*k,chest[1]+.06*k,.075*k];lim([c0[0]-.03*k,c0[1]+.03*k,c0[2]],[(c0[0]+nkp[0])/2-.04*k,(c0[1]+nkp[1])/2,c0[2]*.7],.005*k,mm([.03,.03,.03]));lim([(c0[0]+nkp[0])/2-.04*k,(c0[1]+nkp[1])/2,c0[2]*.7],nkp,.005*k,mm([.03,.03,.03]));lim(nkp,[chest[0]-.03*k,chest[1]+.04*k,-.07*k],.005*k,mm([.03,.03,.03]))}});
 /* ---- neck + head ---- */
 const nb=[chest[0]+.02*k*Math.sin(P.lean),chest[1]+.045*k],hp2=P.hp,hdc=[nb[0]+.09*k*Math.sin(P.lean)+Math.sin(hp2)*.05*k,nb[1]+.115*k*Math.cos(P.lean)+.01*k];
 lim([chest[0],chest[1]-.01*k,0],[nb[0],nb[1]+.045*k,0],.046*k,sk);lim([chest[0]-.01*k,chest[1]-.04*k,0],[chest[0]-.01*k,chest[1]-.03*k,0],.05*k,sk);
 const kh=(a.kid?1.2:1)*1.05,hy=P.hy,ch=Math.cos(hy),sh=Math.sin(hy),cp=Math.cos(hp2),sp2=Math.sin(hp2),ry=a.yaw+hy;
 const HW=(x,y,z)=>{x*=kh;y*=kh;z*=kh;const x1=x*cp+y*sp2,y1=-x*sp2+y*cp;return W(hdc[0]+(x1*ch+z*sh)*k,hdc[1]+y1*k,(-x1*sh+z*ch)*k)};
 const hb=(x,y,z,rad,m,sc)=>r.draw(G().sphere,M.trs(HW(x,y,z),[0,ry,0],(sc?sc:[1,1,1]).map(v=>v*rad*kh*k*S)),m);
 const hl=(p1,p2,rad,m)=>r.limb(HW(...p1),HW(...p2),rad*kh*k*S,m,false);
 if(ph&&ph.tex){r.draw(G().sphere,M.trs(HW(0,-.008,0),[0,ry+PI/2,0],[.082*kh*k*S,.123*kh*k*S,.1*kh*k*S]),skM)} else {hb(0,.004,0,1,sk,[.096,.118,.079]);hb(.028,-.062,0,1,sk,[.066,.06,.062]);hb(.065,-.098,0,1,sk,[.028,.026,.03]);for(const sd of[1,-1])hb(.045,-.03,sd*.052,1,sk,[.04,.038,.032])}
 for(const sd of[1,-1])hb(-.006,-.006,sd*.081,1,sk,[.012,.03,.009]);
 /* face features (procedural faces only; photo faces carry their own) */
 const eyeOpen=1-P.blink*.9,gz=P.gaze;
 if(!(ph&&ph.tex)){const fm=a.f;
  for(const sd of[1,-1]){const ez2=sd*.034;hb(.079,.014,ez2,1,mm([.93,.92,.9],{rough:.25}),[.014,.0105*eyeOpen+.0015,.0165]);hb(.088+gz[0]*.002,.014+gz[1]*.002,ez2+gz[0]*.006,1,mm(fm?[.22,.12,.07]:[.14,.08,.05],{rough:.15,metal:.1}),[.0055,.0075*eyeOpen+.001,.0075]);hb(.0925,.014,ez2+gz[0]*.006,1,mm([.01,.01,.01],{rough:.1}),[.0025,.0035*eyeOpen,.0035]);
   hb(.082,.0245,ez2,1,sk,[.0135,.0035+P.blink*.0095,.0175]);hb(.08,.0035,ez2,1,mm(a.sk.map(v=>v*.85),{rough:.7}),[.012,.003,.0165]);
   lim2(HW(.0845,.043+P.brow*.007,ez2-sd*.012),HW(.0825,.047+P.brow*.009,ez2+sd*.016),.0042,mm(a.hair.map(v=>v*.85),{rough:.9}))}
  const nz=[.087,-.002,0];hl([.088,.006,0],[.106,-.032,0],.0086,sk);hb(.108,-.034,0,1,sk,[.011,.009,.012]);hb(.099,-.036,.011,1,sk,[.009,.007,.007]);hb(.099,-.036,-.011,1,sk,[.009,.007,.007]);
  const lc=a.lip||(fm?[.74,.38,.38]:[.62,.34,.32]),op=P.mouth,sm2=P.smile,mw=.026+sm2*.006;
  if(op>.12){hb(.078,-.066-op*.006,0,1,mm([.14,.03,.04],{rough:.5}),[.012,.006+op*.011,mw*.85]);if(op>.4)hb(.083,-.059,0,1,mm([.92,.9,.86],{rough:.3}),[.006,.003,mw*.7])}
  hb(.083,-.061-sm2*.001,0,1,mm(lc,{rough:.35,rim:.2}),[.009,.0048,mw]);hb(.082,-.07-op*.014,0,1,mm(lc,{rough:.35,rim:.2}),[.01,.0062,mw*.9]);
  for(const sd of[1,-1])hb(.078,-.064+sm2*.005,sd*(mw+.002),1,mm(lc.map(v=>v*.9),{rough:.5}),[.006,.005,.005]);
  if(a.beard){const bm=mm(a.beard,{rough:.9,rim:.1});hb(.058,-.094,0,1,bm,[.034,.03,.038]);hb(.07,-.068,0,1,bm,[.015,.012,.034]);hb(.05,-.07,.04,1,bm,[.03,.03,.014]);hb(.05,-.07,-.04,1,bm,[.03,.03,.014])}}
 else{ /* photo face: nose silhouette + mouth cavity when speaking */
  }
 function lim2(p1,p2,rad,m){r.limb(p1,p2,rad*kh*k*S,m,false)}
 /* ---- hair / cap ---- */
 const hs=a.hs;
 if(a.cap){ /* backwards cap */
  hb(-.01,.048,0,1,capM,[.1,.075,.088]);hb(-.012,.026,0,1,capM,[.099,.03,.087]);lim2(HW(-.105,.03,-.045),HW(-.105,.03,.045),.012,capM);hb(-.118,.032,0,1,capM,[.05,.006,.052]);hl([-.1,.062,-.032],[-.1,.062,.032],.006,mm([.1,.1,.1],{rough:.5}));
  hb(-.04,-.024,.073,1,mm(a.hair.map(v=>v*.9),{rough:.8}),[.045,.04,.016]);hb(-.04,-.024,-.073,1,mm(a.hair.map(v=>v*.9),{rough:.8}),[.045,.04,.016])}
 else if(hs!=='bald'){const sw2=a.hsw*.35;
  hb(-.03,.022,0,1,hairM,[.1,.118,.086]);hb(-.045,-.01,0,1,hairM,[.095,.115,.088]);
  for(const sd of[1,-1]){hb(-.035,-.03,sd*.07,1,hairM,[.06,.098,.026])}
  if(hs==='long'){ /* long straight hair: many strands, swaying, backlit sheen */
   const L0=a.f?.36:.2;for(let i=0;i<22;i++){const f2=i/21,psi=(.95+f2*(6.28-1.9)),cx2=Math.cos(psi),sz=Math.sin(psi),side=Math.abs(sz),j=((i*7919)%13)/13,hm=mm(a.hair.map(v=>v*(.8+j*.45)),{rough:.32,metal:.18,rim:.5}),
    p1=[cx2*.088,.05,sz*.074],p2=[cx2*.098-.012,-.1,sz*.098],front=cx2>0.15,skip=cx2>.3,len=L0*(front?.85:1)*(.85+j*.3),p3=[(front?.03:cx2*.09-.035)+a.hsw*0,-.1-len-(front?.12:.18),sz*.108+a.hsw*.05*(1+side)+sz*.01];
    if(skip)continue;r.limb(HW(...p1),HW(...p2),.026*kh*k*S,hm,false);r.limb(HW(...p2),HW(...p3),.022*kh*k*S,hm,false);r.draw(G().sphere,M.trs(HW(...p3),null,.014*kh*k*S),hm)}
   for(const sd of[1,-1]){[[.0,-.05,.088,.03,.075,.022],[.008,-.18,.1,.03,.09,.02],[.02,-.31,.108,.026,.09,.018]].forEach(q=>hb(q[0],q[1],sd*q[2]+sd*a.hsw*.01,1,hairM,[q[3],q[4],q[5]]))}}
  else if(hs==='bun'){hb(-.1,.1,0,1,hairM,[.04,.04,.04])}
  else if(hs==='short'){for(const sd of[1,-1])hb(-.035,-.01,sd*.075,1,hairM,[.07,.085,.02])}}
}

/* ================= PARK: golden-hour park (grass, big trees, path, fence, backlit sun) ================= */
let PK={};
function parkTex(){if(PK.g)return PK;
 let cv=mk(256,256),g=cv.getContext('2d');g.fillStyle='#5d7a2b';g.fillRect(0,0,256,256);
 for(let i=0;i<3400;i++){const x=rnd()*256,y=rnd()*256,l=5+rnd()*13,c=rnd();g.strokeStyle=c<.35?`rgba(${120+rnd()*40|0},${150+rnd()*30|0},${40+rnd()*20|0},.55)`:c<.7?`rgba(${70+rnd()*30|0},${110+rnd()*30|0},${28+rnd()*20|0},.6)`:`rgba(${170+rnd()*40|0},${160+rnd()*30|0},${60+rnd()*20|0},.45)`;g.lineWidth=1+rnd()*.8;g.beginPath();g.moveTo(x,y);g.lineTo(x+(rnd()-.5)*5,y-l);g.stroke()}
 PK.g=r.tex(cv,true);
 cv=mk(128,256);g=cv.getContext('2d');g.fillStyle='#4a3a2c';g.fillRect(0,0,128,256);for(let i=0;i<420;i++){const x=rnd()*128,y=rnd()*256,l=14+rnd()*50;g.strokeStyle=`rgba(${rnd()<.5?'20,14,10':'120,98,76'},${.12+rnd()*.28})`;g.lineWidth=1+rnd()*3;g.beginPath();g.moveTo(x,y);g.bezierCurveTo(x+6,y+l*.3,x-5,y+l*.7,x+2,y+l);g.stroke()}
 g.fillStyle='rgba(70,90,30,.35)';for(let i=0;i<40;i++)g.fillRect(rnd()*128,rnd()*256,6+rnd()*14,2+rnd()*5);PK.b=r.tex(cv,true);
 cv=mk(256,256);g=cv.getContext('2d');g.fillStyle='#4f7a22';g.fillRect(0,0,256,256);for(let i=0;i<2600;i++){const c=rnd();g.fillStyle=c<.3?`rgba(${190+rnd()*50|0},${200+rnd()*40|0},${70+rnd()*30|0},.55)`:c<.65?`rgba(${70+rnd()*40|0},${120+rnd()*40|0},${30+rnd()*20|0},.7)`:`rgba(${26+rnd()*20|0},${58+rnd()*25|0},${18},.7)`;const s=3+rnd()*9;g.beginPath();g.ellipse(rnd()*256,rnd()*256,s,s*.65,rnd()*3,0,6.3);g.fill()}PK.l=r.tex(cv,true);
 cv=mk(128,128);g=cv.getContext('2d');g.fillStyle='#b9a98a';g.fillRect(0,0,128,128);for(let i=0;i<1400;i++){g.fillStyle=`rgba(${rnd()<.5?'255,246,220':'70,58,44'},${.1+rnd()*.35})`;g.fillRect(rnd()*128,rnd()*128,1+rnd()*3,1+rnd()*2)}PK.p=r.tex(cv,true);return PK}
function parkSky(){const cv=mk(1024,512),g=cv.getContext('2d'),gr=g.createLinearGradient(0,0,0,512);
 gr.addColorStop(0,'#4f7aa8');gr.addColorStop(.3,'#86aec6');gr.addColorStop(.43,'#f4e0b0');gr.addColorStop(.5,'#ffe9bd');gr.addColorStop(1,'#ffe9bd');g.fillStyle=gr;g.fillRect(0,0,1024,512);
 for(let i=0;i<70;i++){const x=rnd()*1024,y=60+rnd()*150,s=25+rnd()*70;for(let q=0;q<5;q++){const gg=g.createRadialGradient(x+(rnd()-.5)*s,y+(rnd()-.5)*s*.2,0,x,y,s);gg.addColorStop(0,'rgba(255,225,175,.22)');gg.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gg;g.fillRect(x-s*1.5,y-s,s*3,s*2)}}
 const sx=768,sy=222;let gg=g.createRadialGradient(sx,sy,0,sx,sy,330);gg.addColorStop(0,'rgba(255,248,215,1)');gg.addColorStop(.05,'rgba(255,240,190,.95)');gg.addColorStop(.18,'rgba(255,214,140,.55)');gg.addColorStop(.5,'rgba(255,190,110,.18)');gg.addColorStop(1,'rgba(255,190,110,0)');g.fillStyle=gg;g.fillRect(0,0,1024,512);
 return r.tex(cv,false)}
function leafCluster(x,y,z,R,n){const P=parkTex();for(let i=0;i<n;i++){const a=rnd()*6.28,e=(rnd()-.35)*1.5,d=R*(.35+rnd()*.65),px=x+Math.cos(a)*Math.cos(e)*d,py=y+Math.sin(e)*d*.8,pz=z+Math.sin(a)*Math.cos(e)*d,s=R*(.3+rnd()*.34);
  add(G().sphereLo,M.trs([px,py,pz],[rnd()*3,rnd()*3,0],[s,s*.78,s]),{c:[.8+rnd()*.25,.9+rnd()*.15,.55+rnd()*.2],tex:P.l,uvs:[3,3],rough:.85,rim:.55,key:'lf'+(i%4)})}}
function bigTree(x,z,h,sp){const P=parkTex(),th=h*.52,R=sp;
 const prof=[[0,0],[.1,0],[.088,.01],[.07,.04],[.056,.1],[.05,.3],[.044,.6],[.04,.9],[.034,1],[0,1]].map(q=>[q[0]*h*.18,q[1]*th-th/2]);
 add(G().lathe(prof,20),M.trs([x,th/2,z],null,[1,1,1]),{c:[1,1,1],tex:P.b,uvs:[2,Math.max(2,th*4)],rough:.95,rim:.15,key:'bark'+h.toFixed(1)});
 for(let i=0;i<9;i++)leafCluster(x+(rnd()-.5)*R*1.3,th+h*.17+rnd()*h*.3,z+(rnd()-.5)*R*1.3,R*(.45+rnd()*.35),12)}
function parkScene(){const P=parkTex();sd=11;
 add(G().plane,M.trs([0,0,0],null,[520,1,520]),{c:[1,1,1],tex:P.g,uvs:[170,170],rough:.96,rim:.06,key:'grass'});
 for(let i=0;i<2600;i++){const x=(rnd()-.5)*10,z=(rnd()-.5)*9,s=.5+rnd()*1.2,c=rnd();add(G().box,M.trs([x,.006*s,z],[(rnd()-.5)*.7,rnd()*3,(rnd()-.5)*.7],[.002,.014*s,.0012]),{c:c<.5?[.38,.56,.16]:[.62,.66,.28],rough:.8,rim:.6,key:'bl'+(c<.5)})}
 for(let i=-40;i<40;i++){const x=i*.5,z=1.9+Math.sin(x*.12)*.8;add(G().box,M.trs([x,.003,z],[0,-Math.atan(Math.cos(x*.12)*.096),0],[.55,.006,.85]),{c:[1,1,1],tex:P.p,uvs:[1,1],rough:.95,key:'path'})}
 for(let x=-40;x<40;x+=.17)add(G().cyl,M.trs([x,.095,6.2+Math.sin(x*.05)*.4],null,[.0035,.19,.0035]),{c:[.05,.05,.06],rough:.5,metal:.6,key:'fn'});
 for(const y of[.06,.17])add(G().box,M.trs([0,y,6.2],null,[80,.004,.005]),{c:[.05,.05,.06],rough:.5,metal:.6,key:'fr'});
 bigTree(2.2,-.4,2.9,1.55);bigTree(-5.5,3.4,3.1,1.7);bigTree(8.5,4.6,2.7,1.5);bigTree(-14,6,3.2,1.8);bigTree(15,8,3.0,1.8);
 for(let i=0;i<16;i++){const x=-60+i*7.4+rnd()*2,z=14+rnd()*30;bigTree(x,z,2.4+rnd()*1.2,1.2+rnd()*.8)}
 for(let i=0;i<9;i++){const x=-48+i*11+rnd()*3,z=-28-rnd()*30;bigTree(x,z,2.2+rnd(),1.1+rnd()*.7)}
 const bx=-3.2,bz=1.9;add(G().box,M.trs([bx,.085,bz],null,[.34,.012,.09]),{c:[.38,.24,.14],rough:.7,key:'bn'});add(G().box,M.trs([bx,.145,bz+.045],null,[.34,.07,.01]),{c:[.38,.24,.14],rough:.7,key:'bn'});for(const s of[-1,1])add(G().box,M.trs([bx+s*.15,.045,bz],null,[.012,.09,.09]),{c:[.08,.08,.09],rough:.5,metal:.6,key:'bnl'});
 add(G().cyl,M.trs([-1.2,.2,2.6],null,[.006,.4,.006]),{c:[.06,.06,.07],rough:.5,metal:.5,key:'lp'});
 for(let i=0;i<14;i++)leafCluster(-12+rnd()*24,.05,3+rnd()*2.5,.12+rnd()*.12,5);
 for(let i=0;i<260;i++){const x=(rnd()-.5)*12,z=(rnd()-.5)*11,c=pick([[.95,.95,.9],[.95,.8,.2],[.9,.5,.65]]);add(G().sphereLo,M.trs([x,.012+rnd()*.01,z],null,[.004,.003,.004]),{c:c,rough:.7,rim:.5,key:'fl'+c[1]})}}

/* ================= CAMERA SHOTS ================= */
const ez=t=>t*t*(3-2*t);
const SHOTS={ /* each: from/to keyframes of {t,d,yaw,pitch,fov}; yaw 1.4 looks down the avenue */
 crane:{a:{t:[0,1.7,0],d:10,yaw:1.0,pitch:.62,fov:.72},b:{t:[0,.55,0],d:4,yaw:1.42,pitch:.14,fov:.72}},
 dolly:{a:{t:[3.5,.45,0],d:5,yaw:1.5,pitch:.12,fov:.72},b:{t:[-1,.45,0],d:3.6,yaw:1.5,pitch:.12,fov:.72}},
 orbit:{a:{t:[0,.5,0],d:4.5,yaw:.5,pitch:.14,fov:.72},b:{t:[0,.5,0],d:4.5,yaw:2.3,pitch:.2,fov:.72}},
 low:{a:{t:[1.6,.12,0],d:2.2,yaw:1.4,pitch:.02,fov:.8},b:{t:[.2,.15,0],d:1.8,yaw:1.5,pitch:.04,fov:.8}},
 reveal:{a:{t:[0,.25,1.9],d:1.2,yaw:.2,pitch:.02,fov:.7},b:{t:[0,.6,0],d:6.5,yaw:1.35,pitch:.24,fov:.7}},
 aerial:{a:{t:[0,2.2,0],d:14,yaw:.4,pitch:.7,fov:.72},b:{t:[0,1.6,0],d:9,yaw:1.4,pitch:.42,fov:.72}}
};
function shotCam(name,p,K){const e=ez(Math.max(0,Math.min(1,p)));let A,B;
 if(name==='follow'||name==='closeup'||name==='pan'){const a=K.actors[0];if(!a)return shotCam('dolly',p,K);const hd=a.h*.2,sg=a.z>=0?1:-1;
  if(name==='closeup')return{t:[a.x*.2,hd*(K.tight?1.0:.9),a.z*.2],d:(K.tight?.95-.18*e:.78-.2*e),yaw:a.yaw+PI/2+sg*(.5-.5*e),pitch:.03+.02*e,fov:K.tight?.34:.5};
  return{t:[a.x*.2,hd*.55,a.z*.2],d:1.9+.5*e,yaw:a.yaw+PI/2+sg*(.8-.5*e),pitch:.07+.04*e,fov:.62}}
 const S=SHOTS[name]||SHOTS.crane;A=S.a;B=S.b;const L=(x,y)=>x+(y-x)*e;
 return{t:[L(A.t[0],B.t[0]),L(A.t[1],B.t[1]),L(A.t[2],B.t[2])],d:L(A.d,B.d),yaw:L(A.yaw,B.yaw),pitch:L(A.pitch,B.pitch),fov:L(A.fov,B.fov)}}

function shotBase(name, p, b) { const e = ez(Math.max(0, Math.min(1, p))), L = (x, y) => x + (y - x) * e, d = b.d, o = { t: b.t.slice(), d: d, yaw: b.yaw, pitch: b.pitch, fov: .72 };
  switch (name) { case "crane": o.pitch = L(b.pitch + .5, b.pitch - .05); o.d = L(d * 1.25, d * .8); break; case "dolly": o.d = L(d * 1.3, d * .7); o.yaw = b.yaw + .2; break; case "low": o.pitch = .03; o.d = L(d * .7, d * .5); o.t[1] = b.t[1] * .5; break; case "reveal": o.d = L(d * .45, d * 1.25); o.pitch = L(.05, b.pitch + .1); break; case "aerial": o.pitch = L(.95, .6); o.d = L(d * 1.3, d); break; default: o.yaw = L(b.yaw - .5, b.yaw + 1.2); o.d = d * 1.05 }
  return o }
function buildScene(scene, view, o) { o = o || {}; MODE.t = o.time === 'dusk' || o.time === 'golden' ? 'dusk' : o.time === 'night' ? 'night' : 'day'; MODE.night = MODE.t === 'night';
  sd = 7; BAKE = []; r.stat = []; r.hold = true;
  const xr = view === "xr" && scene !== "street"; r.near = scene === "street" || scene === "park" ? .03 : .1; r.fogD = scene === "street" ? .012 : scene === "park" ? .02 : .026; r.shadowR = scene === "street" || scene === "park" ? 9 : 16; if (scene === "street") initDyn(o.noPeople); if (scene === "manhattan") initAv();
  if (xr) { scene === "manhattan" ? xrayScene(ESBT, .038, "lime") : scene === "downtown" ? xrayScene(DTT, .042, "glass") : xrayScene(tiers, HFH, hs) }
  else (scene === "park" ? parkScene : scene === "manhattan" ? esb : scene === "downtown" ? citySky : scene === "street" ? street : tower)();
  r.hold = false; r.bake(BAKE); BAKE = [];
  const k = (scene === "manhattan" || scene === "street" ? "m" : "d") + MODE.t; SKY.cur = scene === "park" ? (SKY.park || (SKY.park = parkSky())) : xr ? null : (SKY[k] || (SKY[k] = skyTex(MODE.t !== "day" ? MODE.t : scene === "manhattan" || scene === "street" ? "esb" : "sky")));
  const out = { sky: !!SKY.cur }, cm = {}, L2 = {};
  if (xr) { const H = scene === "manhattan" ? 86 * .038 : scene === "downtown" ? 150 * .042 : heroFloors * HFH; Object.assign(cm, { t: [0, H * .45, 0], d: H * 1.3 + 1, pitch: .14, yaw: .55 }); Object.assign(L2, { dir: V.nrm([-.4, .6, .7]), col: [1.6, 1.55, 1.5], sky: [.55, .6, .7], gnd: [.2, .2, .22] }); out.bg = [.07, .09, .12] }
  else if (scene === "park") { Object.assign(cm, { t: [0, .32, 0], d: 4.4, pitch: .06, yaw: Math.PI }); Object.assign(L2, { dir: V.nrm([-.2, .2, .96]), col: [3.0, 2.1, 1.1], sky: [.74, .72, .72], gnd: [.6, .52, .28] }); out.bg = [.98, .84, .58] }
  else if (scene === "street") { Object.assign(cm, { t: [0, .45, 0], d: 4.2, pitch: .2, yaw: 1.25 }); Object.assign(L2, { dir: V.nrm([-.4, .7, .5]), col: [1.9, 1.75, 1.5], sky: [.55, .6, .68], gnd: [.3, .27, .22] }); out.bg = [.74, .76, .8] }
  else if (scene === "manhattan") { Object.assign(cm, { t: [0, 1.9, 0], d: 8, pitch: .36, yaw: .6 }); Object.assign(L2, { dir: V.nrm([-.5, .7, .45]), col: [1.9, 1.75, 1.5], sky: [.5, .54, .6], gnd: [.3, .26, .2] }); out.bg = [.74, .76, .8] }
  else if (scene === "downtown") { Object.assign(cm, { t: [0, 2.6, -9], d: 15, pitch: .2, yaw: .5 }); Object.assign(L2, { dir: V.nrm([-.3, .7, .55]), col: [1.3, 1.35, 1.5], sky: [.42, .47, .57], gnd: [.22, .23, .25] }); out.bg = [.62, .7, .8] }
  else { const H = heroFloors * HFH; Object.assign(cm, { t: [0, H * .4, 0], d: H * 1.6 + 3, pitch: .25, yaw: .6 }); Object.assign(L2, { dir: V.nrm([-.4, .7, .5]), col: [1.7, 1.6, 1.45], sky: [.5, .55, .62], gnd: [.28, .25, .22] }); out.bg = [.7, .75, .82] }
  if (scene !== 'park' && MODE.t === 'dusk') { Object.assign(L2, { dir: V.nrm([-.75, .26, .5]), col: [2.4, 1.5, .8], sky: [.5, .42, .5], gnd: [.3, .22, .18] }); out.bg = [.98, .72, .52] }
  if (scene !== 'park' && MODE.t === 'night') { Object.assign(L2, { dir: V.nrm([-.3, .55, .6]), col: [.95, 1.1, 1.7], sky: [.3, .36, .6], gnd: [.16, .16, .24] }); out.bg = [.06, .08, .16] }
  out.cam = cm; out.light = L2; out.near = r.near; out.fogD = r.fogD; out.shadowR = r.shadowR * (MODE.t === 'night' ? 1.6 : 1);
  out.snap = { stat: r.stat.slice(), sky: SKY.cur, cars: DY.cars, peds: DY.peds, near: r.near, fogD: out.fogD * (MODE.t === 'night' ? 1.8 : 1), shadowR: out.shadowR, light: L2, bg: out.bg };
  return out }
let curSn = null;
function use(sn) { if (curSn) curSn.t = DY.t; curSn = sn; r.stat = sn.stat; SKY.cur = sn.sky; DY.cars = sn.cars; DY.peds = sn.peds; DY.t = sn.t || 0; r.near = sn.near; r.fogD = sn.fogD; r.shadowR = sn.shadowR; Object.assign(r.light, sn.light); r.bg = sn.bg }
const SKY = {};

return { photoTex, use, setTiers, shotBase, Actor, stepActor, drawActor, shotCam, SHOTS, MODE, buildScene, initDyn, stepDyn, drawDyn, drawAv, SKY, DY, carMesh, G, add: add, rnd, pick, m5, PI };

} };
})();
