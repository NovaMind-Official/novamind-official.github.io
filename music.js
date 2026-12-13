/* Phraortes · Music studio — ```music   Piano-roll + real-time synth (Web Audio) + playable keyboard + MIDI export. */
(function(){
"use strict";
if(!window.PHX)return;
const U=PHX.u,esc=U.esc,clamp=U.clamp,TAU=Math.PI*2;
const L={
 en:{badge:"Music",play:"Play",stop:"Stop",loop:"Loop",tempo:"Tempo",inst:"Sound",vol:"Volume",midi:"Download MIDI",copy:"Copy notes",copied:"Copied",piano:"Piano",pluck:"Pluck",pad:"Pad",bell:"Bell",key:"Key",ts:"Time",bars:"bars",chords:"Chords",tap:"Tap the keys to play",melody:"Melody",bass:"Bass",drums:"Drums",empty:"No notes to show yet."},
 fa:{badge:"موسیقی",play:"پخش",stop:"توقف",loop:"تکرار",tempo:"تمپو",inst:"صدا",vol:"صدا",midi:"دانلود MIDI",copy:"کپی نت‌ها",copied:"کپی شد",piano:"پیانو",pluck:"زهی",pad:"پد",bell:"زنگ",key:"گام",ts:"میزان",bars:"میزان",chords:"آکوردها",tap:"روی کلیدها بزن تا بنوازی",melody:"ملودی",bass:"بیس",drums:"درام",empty:"هنوز نتی برای نمایش نیست."}
};
const NOTE={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
const midi=(s,def)=>{const m=/^([A-Ga-g])([#b♯♭]?)(-?\d)?$/.exec(String(s).trim());if(!m)return null;let n=NOTE[m[1].toUpperCase()]+(/[#♯]/.test(m[2])?1:/[b♭]/.test(m[2])?-1:0);const o=m[3]!=null?+m[3]:(def==null?4:def);return 12*(o+1)+n};
const NAMES=["C","C#","D","D#","E","F","F#","G","G#","A","A#","B"],nn=m=>NAMES[m%12]+(Math.floor(m/12)-1);
const DUR={w:4,h:2,q:1,e:.5,s:.25,t:1/3,x:.125};
function dur(t,bpb){if(t==null||t==="")return 1;t=String(t);if(/^\d*\.?\d+$/.test(t))return +t;const m=/^([whqestx])(\.?)$/i.exec(t);if(!m)return 1;return DUR[m[1].toLowerCase()]*(m[2]?1.5:1)}
function parseTrack(str,def){
  const ev=[];let t=0;String(str||"").replace(/\|/g," ").split(/[\s,]+/).filter(Boolean).forEach(tok=>{
    const [n,d]=tok.split(":"),du=dur(d);if(/^(r|-|_|rest)$/i.test(n)){t+=du;return}
    const parts=n.split("+");parts.forEach(pn=>{const m=midi(pn,def);if(m!=null)ev.push({t,d:du,m})});t+=du});
  return{ev,len:t};
}
const Q={"":[0,4,7],m:[0,3,7],min:[0,3,7],"-":[0,3,7],7:[0,4,7,10],maj7:[0,4,7,11],M7:[0,4,7,11],m7:[0,3,7,10],min7:[0,3,7,10],dim:[0,3,6],aug:[0,4,8],sus4:[0,5,7],sus2:[0,2,7],5:[0,7],6:[0,4,7,9],m6:[0,3,7,9],add9:[0,4,7,14],9:[0,4,7,10,14],m9:[0,3,7,10,14],dim7:[0,3,6,9],m7b5:[0,3,6,10]};
function chord(sym){const m=/^([A-Ga-g][#b♯♭]?)([^\/]*)(?:\/([A-Ga-g][#b♯♭]?))?$/.exec(sym.trim());if(!m)return null;const r=midi(m[1]+"3");if(r==null)return null;const q=Q[m[2]];if(!q)return null;const b=m[3]?midi(m[3]+"2"):null;return{name:sym,root:r,notes:q.map(i=>r+i),bass:b!=null?b:r-12}}
function parseChords(str,bpb){const o=[];let t=0;String(str||"").replace(/\|/g," ").split(/[\s,]+/).filter(Boolean).forEach(tok=>{const[c,d]=tok.split(":"),ch=chord(c);if(!ch)return;const du=d?dur(d):bpb;o.push(Object.assign({t,d:du},ch));t+=du});return{ch:o,len:t}}
function parseDrums(lines){const o={};(lines||[]).forEach(l=>{String(l).split(/[\s;]+/).forEach(tok=>{const m=/^(kick|snare|hat|clap|ride)\s*[=:]\s*([x\.\-oX]+)$/i.exec(tok.trim());if(m)o[m[1].toLowerCase()]=m[2]})});return o}
/* ---------------------------------------------------------------- synth */
function makeSynth(){
  let ac=null,master=null,verb=null,wet=null;
  function init(){if(ac)return ac;const AC=window.AudioContext||window.webkitAudioContext;ac=new AC();master=ac.createGain();master.gain.value=.8;const comp=ac.createDynamicsCompressor();master.connect(comp);comp.connect(ac.destination);
    verb=ac.createConvolver();const n=Math.floor(ac.sampleRate*1.6),buf=ac.createBuffer(2,n,ac.sampleRate);for(let c=0;c<2;c++){const d=buf.getChannelData(c);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,2.6)}verb.buffer=buf;wet=ac.createGain();wet.gain.value=.18;verb.connect(wet);wet.connect(comp);return ac}
  const hz=m=>440*Math.pow(2,(m-69)/12);
  function out(g){g.connect(master);const s=ac.createGain();s.gain.value=.6;g.connect(s);s.connect(verb)}
  function note(inst,m,t,d,v){
    v=v==null?.5:v;const f=hz(m),g=ac.createGain();g.gain.value=0;const nodes=[];
    const osc=(type,fr,det)=>{const o=ac.createOscillator();o.type=type;o.frequency.value=fr;if(det)o.detune.value=det;nodes.push(o);return o};
    if(inst==="piano"){const hs=[[1,.6],[2,.28],[3,.14],[4,.07]];hs.forEach(([k,a],i)=>{const o=osc(i?"sine":"triangle",f*k),gg=ac.createGain();gg.gain.setValueAtTime(a,t);gg.gain.exponentialRampToValueAtTime(.0001,t+Math.max(.25,Math.min(d*1.1+.6,2.8))/(1+i*.5));o.connect(gg);gg.connect(g)});
      g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v*.55,t+.006);g.gain.exponentialRampToValueAtTime(v*.18,t+.35);g.gain.setValueAtTime(v*.16,t+d);g.gain.exponentialRampToValueAtTime(.0001,t+d+.35)}
    else if(inst==="pluck"){const o=osc("sawtooth",f),lp=ac.createBiquadFilter();lp.type="lowpass";lp.frequency.setValueAtTime(f*9,t);lp.frequency.exponentialRampToValueAtTime(f*1.3,t+.35);o.connect(lp);lp.connect(g);g.gain.setValueAtTime(v*.5,t);g.gain.exponentialRampToValueAtTime(.0001,t+Math.max(.3,Math.min(d,1.4)))}
    else if(inst==="pad"){[-9,0,9].forEach(c=>{const o=osc("sawtooth",f,c),lp=ac.createBiquadFilter();lp.type="lowpass";lp.frequency.value=Math.min(2600,f*5);o.connect(lp);lp.connect(g)});g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v*.2,t+.18);g.gain.setValueAtTime(v*.2,t+d);g.gain.linearRampToValueAtTime(0,t+d+.55)}
    else{[[1,.6],[2.76,.22],[5.4,.1]].forEach(([k,a])=>{const o=osc("sine",f*k),gg=ac.createGain();gg.gain.value=a;o.connect(gg);gg.connect(g)});g.gain.setValueAtTime(v*.55,t);g.gain.exponentialRampToValueAtTime(.0001,t+1.8)}
    out(g);const end=t+Math.max(d,1)+(inst==="bell"?2:inst==="piano"?3.2:1.6);nodes.forEach(o=>{o.start(t);o.stop(end)});
  }
  function drum(kind,t,v){
    v=v==null?.8:v;const g=ac.createGain();
    const noise=len=>{const b=ac.createBuffer(1,Math.floor(ac.sampleRate*len),ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;const s=ac.createBufferSource();s.buffer=b;return s};
    if(kind==="kick"){const o=ac.createOscillator();o.frequency.setValueAtTime(150,t);o.frequency.exponentialRampToValueAtTime(42,t+.12);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+.4);o.connect(g);o.start(t);o.stop(t+.45)}
    else if(kind==="snare"||kind==="clap"){const n=noise(.25),hp=ac.createBiquadFilter();hp.type="highpass";hp.frequency.value=1500;n.connect(hp);hp.connect(g);g.gain.setValueAtTime(v*.7,t);g.gain.exponentialRampToValueAtTime(.001,t+.2);n.start(t);if(kind==="snare"){const o=ac.createOscillator();o.type="triangle";o.frequency.value=190;const og=ac.createGain();og.gain.setValueAtTime(v*.4,t);og.gain.exponentialRampToValueAtTime(.001,t+.12);o.connect(og);og.connect(g);o.start(t);o.stop(t+.15)}}
    else{const n=noise(.1),hp=ac.createBiquadFilter();hp.type="highpass";hp.frequency.value=kind==="ride"?5000:7500;n.connect(hp);hp.connect(g);g.gain.setValueAtTime(v*.3,t);g.gain.exponentialRampToValueAtTime(.001,kind==="ride"?.35+t:t+.06);n.start(t)}
    g.connect(master);
  }
  return{init,note,drum,get ctx(){return ac},set vol(v){if(master)master.gain.value=v}};
}
/* ---------------------------------------------------------------- midi export */
function vlq(n){const b=[n&127];while(n>>=7)b.unshift((n&127)|128);return b}
function buildMidi(tr,bpm,drumEv,prog){
  const PPQ=480,trk=(evs,ch,pg)=>{const a=[];if(pg!=null&&ch!==9)a.push(0,0xC0|ch,pg);const e=[];evs.forEach(x=>{e.push([Math.round(x.t*PPQ),1,x.m,x.v||90],[Math.round((x.t+x.d)*PPQ),0,x.m,0])});e.sort((p,q)=>p[0]-q[0]||p[1]-q[1]);let last=0;e.forEach(x=>{a.push(...vlq(x[0]-last),(x[1]?0x90:0x80)|ch,x[2],x[3]);last=x[0]});a.push(0,0xFF,0x2F,0);return a};
  const chunks=[],mpq=Math.round(60000000/bpm);chunks.push([0,0xFF,0x51,3,(mpq>>16)&255,(mpq>>8)&255,mpq&255].concat(trk([],0,null)));
  [[tr.melody,0,prog],[tr.chords,1,prog],[tr.bass,2,32],[drumEv,9,null]].forEach(([e,c,p])=>{if(e&&e.length)chunks.push(trk(e,c,p))});
  const out=[0x4D,0x54,0x68,0x64,0,0,0,6,0,1,0,chunks.length,PPQ>>8,PPQ&255];chunks.forEach(c=>{out.push(0x4D,0x54,0x72,0x6B,(c.length>>24)&255,(c.length>>16)&255,(c.length>>8)&255,c.length&255,...c)});return new Uint8Array(out);
}
/* ---------------------------------------------------------------- ui */
function mount(el,p,u){
  const T=u.L(L),cfg=p.map;let bpm=clamp(u.num(cfg.tempo||cfg.bpm,100),40,220),inst=/piano|pluck|pad|bell/.test(cfg.instrument||cfg.sound||"")?(cfg.instrument||cfg.sound).match(/piano|pluck|pad|bell/)[0]:"piano";
  const ts=/(\d+)\s*\/\s*(\d+)/.exec(cfg.time||cfg.timesig||"4/4")||[0,4,4],bpb=clamp(+ts[1]*(4/+ts[2]),1,12);
  const mel=parseTrack(cfg.melody,5),bass=parseTrack(cfg.bass,2),chs=parseChords(cfg.chords,bpb),dr=parseDrums(p.all.drums);
  const hasDr=Object.keys(dr).length>0;
  const bpbLen=Math.max(mel.len,bass.len,chs.len,hasDr?bpb:0);const bars=Math.max(1,Math.ceil(bpbLen/bpb-1e-6)),total=bars*bpb;
  if(!mel.ev.length&&!chs.ch.length&&!bass.ev.length&&!hasDr){el.innerHTML=u.head(T.badge,cfg.title||"")+`<div class="phx-note">${T.empty}</div>`;return}
  const chEv=[];chs.ch.forEach((c,ci)=>c.notes.forEach((m,k)=>chEv.push({t:c.t+k*.03,d:c.d-.05,m,v:70,ci})));
  const bassEv=bass.ev.length?bass.ev:chs.ch.map(c=>({t:c.t,d:Math.min(c.d,bpb)*.9,m:c.bass}));
  const drEv=[];const step=bpb/16;Object.keys(dr).forEach(k=>{const pat=dr[k];for(let b=0;b<bars;b++)for(let i=0;i<16;i++){const ch=pat[i%pat.length];if(ch&&/[xXo]/.test(ch))drEv.push({t:b*bpb+i*step,d:step*.9,m:k==="kick"?36:k==="snare"?38:k==="clap"?39:k==="ride"?51:42,k})}});
  const allM=mel.ev.concat(chEv,bassEv).map(e=>e.m);let lo=Math.min.apply(null,allM),hi=Math.max.apply(null,allM);if(!isFinite(lo)){lo=60;hi=72}lo=Math.floor((lo-1)/12)*12;hi=Math.ceil((hi+1)/12)*12-1;if(hi-lo<23)hi=lo+23;
  const KM=(mel.ev.length?mel.ev:chEv.length?chEv:bassEv).map(e=>e.m);let klo=Math.floor((Math.min.apply(null,KM)-1)/12)*12,khi=Math.ceil((Math.max.apply(null,KM)+1)/12)*12-1;if(!isFinite(klo)){klo=60;khi=83}if(khi-klo<23)khi=klo+23;if(khi-klo>35)khi=klo+35;
  u.css("mu-css",`.mu-roll{position:relative}.mu-kb{position:relative;display:flex;height:96px;margin-top:10px;border-radius:14px;overflow:hidden;border:1px solid var(--ln);touch-action:manipulation;user-select:none;-webkit-user-select:none}.mu-w{flex:1;position:relative;background:linear-gradient(#f4efe3,#d9d2c0);border-right:1px solid rgba(0,0,0,.25);transition:background .08s}.mu-w.on{background:linear-gradient(#f0d98a,#e8c468)}.mu-b{position:absolute;top:0;width:3.9%;height:58%;background:linear-gradient(#2b2b2e,#09090a);border-radius:0 0 6px 6px;z-index:2;transform:translateX(-50%);transition:background .08s}.mu-b.on{background:linear-gradient(#e8c468,#8a6a1a)}.mu-w small{position:absolute;bottom:4px;left:0;right:0;text-align:center;font:600 8.5px 'IBM Plex Mono',monospace;color:rgba(0,0,0,.45)}
.mu-ch{display:flex;gap:6px;overflow-x:auto;padding:2px 0 8px;scrollbar-width:none}.mu-ch::-webkit-scrollbar{display:none}.mu-c{flex:none;padding:7px 12px;border-radius:12px;background:var(--bg1);border:1px solid var(--ln);font:650 14px 'Inter Tight';min-width:54px;text-align:center;transition:all .15s}.mu-c.on{background:color-mix(in srgb,#BF7AF5 24%,transparent);border-color:#BF7AF5;color:#e0c4ff;transform:translateY(-2px)}
.mu-top{display:flex;align-items:center;gap:10px;margin-bottom:10px}.mu-pl{width:52px;height:52px;border-radius:50%;border:0;background:var(--g);color:#1a1206;display:grid;place-items:center;cursor:pointer;flex:none;box-shadow:0 8px 22px -8px var(--g);transition:transform .25s var(--spring,ease)}.mu-pl:active{transform:scale(.92)}.mu-meta{flex:1;font:500 12px/1.4 'Inter Tight','Vazirmatn';color:var(--mu)}.mu-meta b{color:var(--ink);font-weight:650}`);
  el.innerHTML=u.head(T.badge,cfg.title||"",[cfg.key?T.key+" "+cfg.key:"",ts[1]+"/"+ts[2],Math.round(bpm)+" BPM"].filter(Boolean).join(" · "))+`<div style="padding:4px 14px 14px">
  <div class="mu-top"><button class="mu-pl" data-play aria-label="Play"><svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path data-ic d="M8 5v14l11-7z"/></svg></button><div class="mu-meta"><b data-bar>1</b> / ${bars} ${T.bars}<br><span data-nm></span></div><button class="phx-chip" data-loop>${T.loop}</button></div>
  ${chs.ch.length?`<div class="mu-ch" data-ch dir="ltr">${chs.ch.map((c,i)=>`<div class="mu-c" data-i="${i}">${esc(c.name)}</div>`).join("")}</div>`:""}
  <div class="phx-cv mu-roll" data-roll></div>
  <div class="mu-kb" data-kb dir="ltr"></div>
  <div class="phx-row" style="margin:12px 0 4px">${["piano","pluck","pad","bell"].map(k=>`<button class="phx-chip${k===inst?" on":""}" data-in="${k}">${T[k]}</button>`).join("")}</div>
  <label class="phx-lbl">${T.tempo} <b data-bpm style="color:var(--ink)">${Math.round(bpm)}</b></label><input class="phx-rng" type="range" min="40" max="220" value="${bpm}" data-tp>
  <div class="phx-row" style="margin-top:4px"><button class="phx-btn s" data-midi>${T.midi}</button><button class="phx-btn s" data-copy>${T.copy}</button></div></div>`;
  const roll=el.querySelector("[data-roll]"),kb=el.querySelector("[data-kb]");
  /* keyboard */
  const whites=[],blacks=[];for(let m=klo;m<=khi;m++){const pc=m%12;[1,3,6,8,10].includes(pc)?blacks.push(m):whites.push(m)}
  kb.innerHTML=whites.map(m=>`<div class="mu-w" data-m="${m}">${m%12===0?`<small>${nn(m)}</small>`:""}</div>`).join("")+blacks.map(m=>{const wi=whites.filter(x=>x<m).length;return`<div class="mu-b" data-m="${m}" style="left:${wi/whites.length*100}%"></div>`}).join("");
  const keyEl={};kb.querySelectorAll("[data-m]").forEach(k=>keyEl[k.dataset.m]=k);
  const S=makeSynth();let playing=false,loop=true,t0=0,pos=0,timer=0,nextIdx=0,sched=[],lastBar=-1,lastCh=-1;
  const flash=(m,ms)=>{const k=keyEl[m];if(!k)return;k.classList.add("on");setTimeout(()=>k.classList.remove("on"),ms)};
  kb.addEventListener("pointerdown",e=>{const k=e.target.closest("[data-m]");if(!k)return;e.preventDefault();S.init();if(S.ctx.state==="suspended")S.ctx.resume();const m=+k.dataset.m;S.note(inst,m,S.ctx.currentTime+.01,.6,.7);flash(m,260)});
  /* roll */
  const lanes=hi-lo+1+(hasDr?3:0);const cv=U.canvas(roll,w=>Math.round(clamp(lanes*5.2,170,300)),()=>{});
  const col={mel:"#E8C468",ch:"#BF7AF5",bass:"#3FD0A0",kick:"#F0605A",snare:"#5AA9E6",hat:"#F6AD55",clap:"#5AA9E6",ride:"#F6AD55"};
  function drawRoll(){
    const{ctx,w,h}=cv,dl=hasDr?3:0,rows=hi-lo+1+dl,rh=h/rows,px=w/total;ctx.clearRect(0,0,w,h);
    for(let m=lo;m<=hi;m++){const y=(hi-m+dl)*rh;if([1,3,6,8,10].includes(m%12)){ctx.fillStyle="rgba(255,255,255,.035)";ctx.fillRect(0,y,w,rh)}if(m%12===0){ctx.fillStyle="rgba(255,255,255,.3)";ctx.font="500 8.5px 'IBM Plex Mono',monospace";ctx.fillText(nn(m),3,y+rh-2)}}
    for(let b=0;b<=bars;b++){ctx.strokeStyle=b%4===0?"rgba(255,255,255,.2)":"rgba(255,255,255,.09)";ctx.beginPath();ctx.moveTo(b*bpb*px,0);ctx.lineTo(b*bpb*px,h);ctx.stroke()}
    const draw=(e,c,al)=>{if(e.m<lo||e.m>hi)return;const y=(hi-e.m+dl)*rh,x=e.t*px,wd=Math.max(2,e.d*px-1);ctx.globalAlpha=al;ctx.fillStyle=c;ctx.beginPath();ctx.roundRect?ctx.roundRect(x,y+1,wd,rh-2,Math.min(3,rh/2)):ctx.rect(x,y+1,wd,rh-2);ctx.fill();ctx.globalAlpha=1};
    chEv.forEach(e=>draw(e,col.ch,.5));bassEv.forEach(e=>draw(e,col.bass,.8));mel.ev.forEach(e=>draw(e,col.mel,1));
    if(hasDr){drEv.forEach(e=>{const ln=e.k==="kick"?0:e.k==="snare"||e.k==="clap"?1:2,y=ln*rh,x=e.t*px;ctx.fillStyle=col[e.k];ctx.beginPath();ctx.arc(x+rh/2,y+rh/2,Math.max(1.4,rh*.32),0,TAU);ctx.fill()})}
    const ph=(playing?pos:0)*px;ctx.fillStyle="rgba(255,255,255,.9)";ctx.fillRect(ph-1,0,2,h);const gr=ctx.createLinearGradient(ph-26,0,ph,0);gr.addColorStop(0,"rgba(255,255,255,0)");gr.addColorStop(1,"rgba(255,255,255,.14)");ctx.fillStyle=gr;ctx.fillRect(ph-26,0,26,h);
  }
  cv.draw=drawRoll;
  /* events list for the scheduler (beat time) */
  const EV=[];mel.ev.forEach(e=>EV.push({t:e.t,d:e.d,m:e.m,tr:"mel",v:.62}));chEv.forEach(e=>EV.push({t:e.t,d:e.d,m:e.m,tr:"ch",v:.34,ci:e.ci}));bassEv.forEach(e=>EV.push({t:e.t,d:e.d,m:e.m,tr:"bass",v:.55}));drEv.forEach(e=>EV.push({t:e.t,d:e.d,k:e.k,tr:"dr"}));EV.sort((a,b)=>a.t-b.t);
  const spb=()=>60/bpm;
  function start(){S.init();if(S.ctx.state==="suspended")S.ctx.resume();playing=true;t0=S.ctx.currentTime+.08;nextIdx=0;pos=0;lastBar=-1;lastCh=-1;setIcon();tick()}
  function stop(){playing=false;clearTimeout(timer);setIcon();el.querySelectorAll(".mu-c.on").forEach(c=>c.classList.remove("on"));drawRoll()}
  function setIcon(){el.querySelector("[data-ic]").setAttribute("d",playing?"M7 5h4v14H7zM13 5h4v14h-4z":"M8 5v14l11-7z")}
  let cycle=0;
  function tick(){
    if(!playing||!el.isConnected){stop();return}
    const now=S.ctx.currentTime,ahead=now+.16;
    while(true){
      if(nextIdx>=EV.length){ // end of the pattern
        if(t0+(total)*spb()<=ahead){if(loop){t0+=total*spb();nextIdx=0;continue}else if(now>t0+total*spb()){stop();return}}
        break}
      const e=EV[nextIdx],at=t0+e.t*spb();if(at>ahead)break;
      if(at>=now-.02){if(e.tr==="dr")S.drum(e.k,at);else S.note(e.tr==="bass"?(inst==="pad"?"pluck":inst==="bell"?"piano":inst):(e.tr==="ch"&&inst==="bell"?"pad":inst),e.m,at,Math.max(.12,e.d*spb()),e.v);
        const dly=Math.max(0,(at-now)*1000);if(e.tr!=="dr"&&e.tr!=="ch")setTimeout(()=>{if(playing)flash(e.m,Math.max(90,e.d*spb()*900))},dly)}
      nextIdx++}
    pos=((now-t0)/spb());if(pos<0)pos=0;if(pos>=total)pos=total-.001;
    const bar=Math.floor(pos/bpb);if(bar!==lastBar){lastBar=bar;el.querySelector("[data-bar]").textContent=bar+1}
    if(chs.ch.length){let ci=-1;chs.ch.forEach((c,i)=>{if(pos>=c.t&&pos<c.t+c.d)ci=i});if(ci!==lastCh){lastCh=ci;el.querySelectorAll(".mu-c").forEach((c,i)=>c.classList.toggle("on",i===ci));const cur=el.querySelector(".mu-c.on");if(cur){try{cur.parentNode.scrollTo({left:cur.offsetLeft-60,behavior:"smooth"})}catch(_){}}}}
    drawRoll();timer=setTimeout(tick,30);
  }
  el.querySelector("[data-play]").addEventListener("click",()=>{playing?stop():start()});
  const lb=el.querySelector("[data-loop]");lb.classList.add("on");lb.addEventListener("click",()=>{loop=!loop;lb.classList.toggle("on",loop)});
  el.querySelectorAll("[data-in]").forEach(b=>b.addEventListener("click",()=>{inst=b.dataset.in;el.querySelectorAll("[data-in]").forEach(x=>x.classList.toggle("on",x===b))}));
  const tp=el.querySelector("[data-tp]"),bl=el.querySelector("[data-bpm]");tp.style.setProperty("--v",((bpm-40)/180*100)+"%");
  tp.addEventListener("input",()=>{const keep=playing?pos:0,nb=+tp.value;if(playing){t0=S.ctx.currentTime-keep*(60/nb);}bpm=nb;bl.textContent=nb;tp.style.setProperty("--v",((nb-40)/180*100)+"%");if(playing){nextIdx=EV.findIndex(e=>e.t>=pos);if(nextIdx<0)nextIdx=EV.length}});
  el.querySelector("[data-midi]").addEventListener("click",()=>{const prog={piano:0,pluck:45,pad:89,bell:14}[inst];const data=buildMidi({melody:mel.ev.map(e=>({t:e.t,d:e.d,m:e.m,v:96})),chords:chEv.map(e=>({t:e.t,d:e.d,m:e.m,v:70})),bass:bassEv.map(e=>({t:e.t,d:e.d,m:e.m,v:90}))},bpm,drEv.map(e=>({t:e.t,d:e.d,m:e.m,v:100})),prog);const blob=new Blob([data],{type:"audio/midi"}),a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=(cfg.title||"phraortes").replace(/[^\w؀-ۿ]+/g,"-")+".mid";document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500)});
  el.querySelector("[data-copy]").addEventListener("click",e=>{const txt=[cfg.title||"",cfg.key?"Key: "+cfg.key:"","Tempo: "+Math.round(bpm),cfg.chords?"Chords: "+cfg.chords:"",cfg.melody?"Melody: "+cfg.melody:"",cfg.bass?"Bass: "+cfg.bass:""].filter(Boolean).join("\n");try{navigator.clipboard.writeText(txt)}catch(_){}const b=e.currentTarget,o=b.textContent;b.textContent=T.copied;setTimeout(()=>b.textContent=o,1200)});
  el.querySelector("[data-nm]").textContent=[mel.ev.length?T.melody:"",chs.ch.length?T.chords:"",bassEv.length?T.bass:"",hasDr?T.drums:""].filter(Boolean).join(" · ");
  const ro=new MutationObserver(()=>{if(!el.isConnected&&playing)stop()});ro.observe(document.body,{childList:true,subtree:true});
  cv.fit();drawRoll();
  window.addEventListener("resize",()=>setTimeout(drawRoll,60));
}
const PROMPT=`MUSIC STUDIO (the user asks to compose, write, harmonise or explain a melody, chord progression, riff, beat or song idea). Do not describe notes only in text: emit one \`\`\`music block and the card plays it (real-time synth), draws the piano roll, shows a playable keyboard and offers a MIDI download.
 title: …   key: A minor   tempo: 96   time: 4/4   instrument: piano | pluck | pad | bell   lang: fa|en
 chords: Am F C G      (one bar each; optional length  Am:2 F:2 ; symbols: m, 7, maj7, m7, dim, aug, sus4, sus2, 5, 6, add9, slash bass like C/E)
 melody: A4:q C5:q E5:h | D5:e C5:e B4:q A4:h      (pitch:duration; durations w h q e s, a dot makes it 1.5×, R = rest, A4+C5 = two notes together; "|" marks bars — bars MUST add up to the time signature)
 bass: A2:h E2:h | F2:h C2:h   (optional; if omitted the card plays the chord roots)
 drums: kick=x...x...x...x...  snare=....x.......x...  hat=x.x.x.x.x.x.x.x.     (16 steps per bar, optional)
Keep it 4-8 bars, musical (stay in the key, resolve the last bar), then add 2-3 sentences: the idea behind the progression and one thing to try (change the tempo, swap the sound). Original music only; do not reproduce an existing copyrighted song's melody.`;
PHX.register({id:"music",alias:["music","song","melody","chords","piano","midi","beat","composition"],title:{en:"Music"},building:{en:"Composing…",fa:"در حال آهنگ‌سازی…"},act:{en:"Composing music",fa:"آهنگ‌سازی"},
 want:/(music|melod|chord|compose|song\b|\bbeat\b|riff|piano|guitar|harmon|scale\b|\bmidi\b|tempo|آهنگ|موسیقی|ملودی|آکورد|پیانو|گیتار|نت\b|ریتم|بساز.*(آهنگ|ملودی)|گام)/i,prompt:PROMPT,mount});
window.PHR_MUSIC={parseTrack,parseChords,chord,midi,buildMidi};
})();
