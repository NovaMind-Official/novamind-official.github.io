/* Phraortes · Market & Portfolio lab  — ```market
   Every number is computed here from the data in the block (never by the model). Not investment advice. */
(function(){
"use strict";
if(!window.PHX)return;
const U=PHX.u,esc=U.esc,num=U.num,clamp=U.clamp;
const T={
 en:{badge:"Market",ov:"Overview",ch:"Chart",rk:"Risk",wi:"What-if",sz:"Size",value:"Value",pl:"Profit / loss",ret:"Return",cash:"Cash",cost:"Cost",price:"Price",qty:"Qty",w:"Weight",
  best:"Best",worst:"Worst",alloc:"Allocation",hold:"Holdings",real:"Realized (FIFO)",unreal:"Unrealized",none:"Add holdings or price history to see this.",vol:"Volatility (annual)",dd:"Max drawdown",sharpe:"Sharpe",var:"1-period VaR 95%",
  cur:"Now",corr:"Correlation",contrib:"Risk contribution",eff:"Effective positions",conc:"Concentration",line:"Line",candle:"Candles",range:"Range",all:"All",notsv:"Needs at least 10 prices",scen:"Scenario",
  newval:"New value",chg:"Change",be:"Break-even price",acct:"Account size",riskp:"Risk per trade %",entry:"Entry",stop:"Stop",target:"Target",units:"Position size",posv:"Position value",ofacct:"of account",riskamt:"Money at risk",rr:"Risk : reward",
  long:"Long",short:"Short",reset:"Reset",crash:"Crash −40%",rally:"Rally +30%",flat:"All −20%",fees:"Fees",notadv:"Computed from the numbers above. Not investment advice.",mean:"Avg return",bars:"bars",open:"O",high:"H",low:"L",close:"C",
  stopbad:"Stop must differ from entry",total:"Total",port:"Portfolio",pvol:"Portfolio volatility",ydiv:"Diversification",dr:"Drawdown",copy:"Copy summary",copied:"Copied",pos:"positions"},
 fa:{badge:"بازار",ov:"نمای کلی",ch:"نمودار",rk:"ریسک",wi:"اگر…",sz:"حجم معامله",value:"ارزش",pl:"سود / زیان",ret:"بازده",cash:"نقد",cost:"قیمت خرید",price:"قیمت",qty:"مقدار",w:"سهم",
  best:"بهترین",worst:"بدترین",alloc:"تخصیص دارایی",hold:"دارایی‌ها",real:"سود محقق‌شده (FIFO)",unreal:"سود محقق‌نشده",none:"برای دیدن این بخش دارایی یا تاریخچهٔ قیمت اضافه کن.",vol:"نوسان (سالانه)",dd:"بیشینهٔ افت",sharpe:"شارپ",var:"ارزش در خطر ۹۵٪ (یک دوره)",
  cur:"اکنون",corr:"همبستگی",contrib:"سهم از ریسک",eff:"تعداد مؤثر دارایی",conc:"تمرکز",line:"خطی",candle:"شمعی",range:"بازه",all:"همه",notsv:"حداقل ۱۰ قیمت لازم است",scen:"سناریو",
  newval:"ارزش جدید",chg:"تغییر",be:"قیمت سر‌به‌سر",acct:"اندازهٔ حساب",riskp:"ریسک هر معامله ٪",entry:"ورود",stop:"حد ضرر",target:"هدف",units:"حجم پوزیشن",posv:"ارزش پوزیشن",ofacct:"از حساب",riskamt:"پول در ریسک",rr:"ریسک به ریوارد",
  long:"خرید",short:"فروش",reset:"ریست",crash:"ریزش ۴۰٪",rally:"رشد ۳۰٪",flat:"همه ۲۰٪ افت",fees:"کارمزد",notadv:"محاسبه از روی همین اعداد است؛ توصیهٔ سرمایه‌گذاری نیست.",mean:"میانگین بازده",bars:"کندل",open:"باز",high:"بالا",low:"پایین",close:"بسته",
  stopbad:"حد ضرر باید با ورود فرق کند",total:"مجموع",port:"پورتفولیو",pvol:"نوسان پورتفولیو",ydiv:"تنوع",dr:"افت",copy:"کپی خلاصه",copied:"کپی شد",pos:"پوزیشن"}
};
const PAL=["#E8C468","#5AA9E6","#BF7AF5","#3FD0A0","#F0605A","#E86A9A","#9AA7B5","#C8D65A","#4FD1C5","#F6AD55"];
/* ---------------------------------------------------------------- maths */
const sum=a=>a.reduce((s,x)=>s+x,0),mean=a=>a.length?sum(a)/a.length:0;
const sd=a=>{if(a.length<2)return 0;const m=mean(a);return Math.sqrt(sum(a.map(x=>(x-m)*(x-m)))/(a.length-1))};
const cov=(a,b)=>{const n=Math.min(a.length,b.length);if(n<2)return 0;const x=a.slice(-n),y=b.slice(-n),mx=mean(x),my=mean(y);let s=0;for(let i=0;i<n;i++)s+=(x[i]-mx)*(y[i]-my);return s/(n-1)};
const rets=c=>{const r=[];for(let i=1;i<c.length;i++)r.push(c[i-1]?c[i]/c[i-1]-1:0);return r};
function maxDD(c){let pk=-Infinity,m=0,arr=[];for(let i=0;i<c.length;i++){pk=Math.max(pk,c[i]);const d=pk>0?c[i]/pk-1:0;arr.push(d);if(d<m)m=d}return{m,arr}}
function quant(a,q){if(!a.length)return 0;const s=a.slice().sort((x,y)=>x-y),p=(s.length-1)*q,lo=Math.floor(p),hi=Math.ceil(p);return s[lo]+(s[hi]-s[lo])*(p-lo)}
function sma(c,n){const o=[];let s=0;for(let i=0;i<c.length;i++){s+=c[i];if(i>=n)s-=c[i-n];o.push(i>=n-1?s/n:NaN)}return o}
function bb(c,n,k){const m=sma(c,n),u=[],l=[];for(let i=0;i<c.length;i++){if(i<n-1){u.push(NaN);l.push(NaN);continue}const w=c.slice(i-n+1,i+1),s=Math.sqrt(sum(w.map(x=>(x-m[i])*(x-m[i])))/n);u.push(m[i]+k*s);l.push(m[i]-k*s)}return{m,u,l}}
function rsi(c,n){const o=new Array(c.length).fill(NaN);if(c.length<=n)return o;let g=0,l=0;for(let i=1;i<=n;i++){const d=c[i]-c[i-1];d>=0?g+=d:l-=d}g/=n;l/=n;o[n]=l===0?100:100-100/(1+g/l);for(let i=n+1;i<c.length;i++){const d=c[i]-c[i-1];g=(g*(n-1)+Math.max(d,0))/n;l=(l*(n-1)+Math.max(-d,0))/n;o[i]=l===0?100:100-100/(1+g/l)}return o}
/* ---------------------------------------------------------------- parse + calc */
function parseCfg(p){
  const m=p.map,a=p.all,o={title:m.title||"",cur:(m.currency||m.cur||"USD").trim(),ppy:num(m.ppy,365),rf:num(m.rf,0)/100,hold:[],trades:[],series:{},ohlc:{},cash:num(m.cash,0),note:m.note||"",priceMap:{},acct:num(m.account,NaN),riskp:num(m.riskpct||m.risk,1)};
  (a.hold||a.holding||a.position||[]).forEach(v=>{const s=U.split(v);const q=num(s[1]),c=num(s[2]),pr=num(s[3]);if(s[0]&&isFinite(q)&&isFinite(pr))o.hold.push({sym:s[0].toUpperCase(),qty:q,cost:isFinite(c)?c:pr,price:pr,name:s[4]||""})});
  (a.price||[]).forEach(v=>{const s=U.split(v);if(s[0]&&isFinite(num(s[1])))o.priceMap[s[0].toUpperCase()]=num(s[1])});
  (a.trade||[]).forEach(v=>{const s=U.split(v);const side=(s[1]||"").toLowerCase();const q=num(s[3]),pr=num(s[4]);if(/^(buy|sell|b|s)/.test(side)&&s[2]&&isFinite(q)&&isFinite(pr))o.trades.push({d:s[0],side:/^b/.test(side)?"buy":"sell",sym:s[2].toUpperCase(),qty:q,price:pr,fee:num((s[5]||"").replace(/[^\d.\-]/g,""),0)})});
  (a.series||[]).forEach(v=>{const s=U.split(v);if(!s[0])return;const arr=U.dig(s.slice(1).join("|")).split(/[,;\s|]+/).map(x=>parseFloat(x)).filter(x=>isFinite(x));if(arr.length>=2)o.series[s[0].toUpperCase()]=arr});
  (a.ohlc||[]).forEach(v=>{const s=U.split(v);if(!s[0])return;const bars=U.dig(s.slice(1).join("|")).split(/[;|]/).map(b=>b.trim().split(/[\s,]+/).map(parseFloat)).filter(b=>b.length>=4&&b.slice(0,4).every(isFinite)).map(b=>({o:b[0],h:Math.max(b[0],b[1],b[2],b[3]),l:Math.min(b[0],b[1],b[2],b[3]),c:b[3]}));if(bars.length>=2){o.ohlc[s[0].toUpperCase()]=bars;o.series[s[0].toUpperCase()]=bars.map(b=>b.c)}});
  return o;
}
function fifo(trades){
  const lots={},real={},out={realized:0,fees:0,by:{},open:{}};
  trades.forEach(t=>{const L=lots[t.sym]=lots[t.sym]||[];out.fees+=t.fee;
    if(t.side==="buy")L.push({q:t.qty,p:t.price+(t.qty?t.fee/t.qty:0)});
    else{let rem=t.qty,pnl=0;while(rem>1e-12&&L.length){const l=L[0],take=Math.min(rem,l.q);pnl+=take*(t.price-l.p);l.q-=take;rem-=take;if(l.q<=1e-12)L.shift()}
      pnl-=t.fee;if(rem>1e-9)out.over=(out.over||0)+rem;out.realized+=pnl;out.by[t.sym]=(out.by[t.sym]||0)+pnl}});
  Object.keys(lots).forEach(s=>{const q=sum(lots[s].map(l=>l.q));if(q>1e-12)out.open[s]={qty:q,cost:sum(lots[s].map(l=>l.q*l.p))/q}});
  return out;
}
function calc(o){
  const R={pos:[],cash:o.cash};
  const fi=o.trades.length?fifo(o.trades):null;R.fifo=fi;
  let hs=o.hold.slice();
  if(!hs.length&&fi)Object.keys(fi.open).forEach(s=>{const pr=o.priceMap[s]!=null?o.priceMap[s]:(o.series[s]?o.series[s][o.series[s].length-1]:fi.open[s].cost);hs.push({sym:s,qty:fi.open[s].qty,cost:fi.open[s].cost,price:pr,name:""})});
  hs.forEach(h=>{if(o.priceMap[h.sym]!=null&&!o.hold.length)h.price=o.priceMap[h.sym]});
  const tv=sum(hs.map(h=>h.qty*h.price))+o.cash;R.total=tv;
  hs.forEach(h=>{const v=h.qty*h.price,c=h.qty*h.cost;R.pos.push({sym:h.sym,name:h.name,qty:h.qty,cost:h.cost,price:h.price,value:v,basis:c,pl:v-c,plp:c?(v-c)/Math.abs(c):0,w:tv?v/tv:0})});
  R.pos.sort((a,b)=>b.value-a.value);
  R.invested=sum(R.pos.map(p=>p.value));R.basis=sum(R.pos.map(p=>p.basis));R.pl=R.invested-R.basis;R.plp=R.basis?R.pl/Math.abs(R.basis):0;
  const w=R.pos.map(p=>R.invested?p.value/R.invested:0);R.hhi=sum(w.map(x=>x*x));R.eff=R.hhi?1/R.hhi:0;
  /* risk — needs aligned price history for the held assets */
  const syms=R.pos.filter(p=>o.series[p.sym]&&o.series[p.sym].length>=11).map(p=>p.sym);R.rsyms=syms;
  const per={};Object.keys(o.series).forEach(s=>{const c=o.series[s],r=rets(c),dd=maxDD(c);per[s]={n:c.length,last:c[c.length-1],chg:c[0]?c[c.length-1]/c[0]-1:0,vol:sd(r)*Math.sqrt(o.ppy),mean:mean(r),dd:dd.m,r}});R.per=per;
  if(syms.length){
    const n=Math.min.apply(null,syms.map(s=>per[s].r.length));R.n=n;
    const wr=syms.map(s=>{const p=R.pos.find(x=>x.sym===s);return p.value});const ws=sum(wr);const wt=wr.map(x=>ws?x/ws:0);
    const rs=syms.map(s=>per[s].r.slice(-n));
    const pr=[];for(let i=0;i<n;i++)pr.push(sum(rs.map((r,k)=>wt[k]*r[i])));
    const S=syms.map((a,i)=>syms.map((b,j)=>cov(rs[i],rs[j])));
    const pv=sum(wt.map((wi,i)=>sum(wt.map((wj,j)=>wi*wj*S[i][j]))));const psd=Math.sqrt(Math.max(pv,0));
    R.port={vol:psd*Math.sqrt(o.ppy),mean:mean(pr),sharpe:psd?(mean(pr)*o.ppy-o.rf)/(psd*Math.sqrt(o.ppy)):0,dd:0};
    const idx=[1];pr.forEach(x=>idx.push(idx[idx.length-1]*(1+x)));const d=maxDD(idx);R.port.dd=d.m;R.port.ddArr=d.arr;
    R.var={param:1.645*psd*ws,hist:-quant(pr,.05)*ws,base:ws};
    R.corr=syms.map((a,i)=>syms.map((b,j)=>{const d=Math.sqrt(S[i][i]*S[j][j]);return d?S[i][j]/d:0}));
    R.contrib=syms.map((s,i)=>{const mc=sum(wt.map((wj,j)=>wj*S[i][j]));return{sym:s,share:pv?wt[i]*mc/pv:0,w:wt[i]}});
    const avgvol=sum(syms.map((s,i)=>wt[i]*per[s].vol));R.div=R.port.vol?avgvol/R.port.vol:1;
  }
  return R;
}
/* ---------------------------------------------------------------- ui */
function mount(el,p,u){
  const o=parseCfg(p),L=k=>T[u.lang][k]||T.en[k]||k;
  const R=calc(o);
  const cur=o.cur.toUpperCase();
  let nf;try{nf=new Intl.NumberFormat(u.fa?"en-US":undefined,{style:"currency",currency:cur,maximumFractionDigits:2})}catch(e){nf=null}
  const money=(v,dp)=>{if(!isFinite(v))return"—";const a=Math.abs(v),f=a>=1e6?{notation:"compact",maximumFractionDigits:2}:{maximumFractionDigits:dp!=null?dp:(a>=1000?0:a>=1?2:6)};let s;try{s=nf?new Intl.NumberFormat("en-US",Object.assign({style:"currency",currency:cur},f)).format(v):(cur+" "+v.toLocaleString("en-US",f))}catch(e){s=cur+" "+v.toFixed(2)}return s};
  const pct=(v,d)=>isFinite(v)?(v>0?"+":"")+(v*100).toFixed(d==null?2:d)+"%":"—";
  const nm=(v,d)=>isFinite(v)?v.toLocaleString("en-US",{maximumFractionDigits:d==null?4:d}):"—";
  const cls=v=>v>0?"up":v<0?"dn":"";
  const hasPos=R.pos.length>0,series=Object.keys(o.series),hasSer=series.length>0;
  const ids=[];if(hasPos||hasSer)ids.push(["ov",L("ov")]);if(hasSer)ids.push(["ch",L("ch")]);ids.push(["rk",L("rk")]);if(hasPos)ids.push(["wi",L("wi")]);ids.push(["sz",L("sz")]);
  el.innerHTML=u.head(L("badge"),o.title||L("port"),cur)+`<div class="phx-note" dir="auto">${esc(o.note?o.note+" — ":"")}${esc(L("notadv"))}</div>`;
  const noteEl=el.querySelector(".phx-note");
  el.classList.add("mk");
  u.css("mk-css",`.mk-tb{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}.mk-tb th{font:600 9.5px 'IBM Plex Mono',monospace;letter-spacing:.1em;text-transform:uppercase;color:var(--mu);text-align:right;padding:6px 6px;font-weight:600}.mk-tb th:first-child,.mk-tb td:first-child{text-align:left}[dir=rtl] .mk-tb th:first-child,[dir=rtl] .mk-tb td:first-child{text-align:right}.mk-tb td{padding:10px 6px;border-top:1px solid var(--ln);text-align:right;font:500 13px 'Inter Tight';white-space:nowrap}.mk-tb td b{font-weight:650}.mk-tb td small{display:block;color:var(--mu);font-size:11px;margin-top:2px}
.mk-sym{display:flex;align-items:center;gap:8px}.mk-dot{width:9px;height:9px;border-radius:3px;flex:none}.mk-bar{height:4px;border-radius:3px;background:var(--bg2);margin-top:6px;overflow:hidden}.mk-bar i{display:block;height:100%;border-radius:3px;transition:width .9s var(--spring,ease)}
.mk-don{display:flex;gap:16px;align-items:center;flex-wrap:wrap;justify-content:center}.mk-don svg{width:176px;height:176px;flex:none;overflow:visible}.mk-leg{flex:1;min-width:140px;display:grid;gap:6px}.mk-li{display:flex;align-items:center;gap:8px;font:500 12.5px 'Inter Tight';cursor:pointer;padding:3px 0;transition:opacity .2s}.mk-li span{margin-left:auto;font-variant-numeric:tabular-nums;color:var(--mu)}[dir=rtl] .mk-li span{margin-left:0;margin-right:auto}
.mk-hm{display:grid;gap:3px}.mk-hc{height:42px;border-radius:7px;display:grid;place-items:center;font:600 10.5px 'IBM Plex Mono',monospace;color:#fff;min-width:0}.mk-hl{font:600 10px 'IBM Plex Mono',monospace;color:var(--mu);display:grid;place-items:center}
.mk-g2{display:grid;grid-template-columns:1fr 1fr;gap:9px}.mk-wi{padding:10px 12px;border-radius:16px;background:var(--bg1);border:1px solid var(--ln);margin-bottom:8px}.mk-wi header{display:flex;justify-content:space-between;align-items:baseline;font:600 13px 'Inter Tight'}.mk-wi header span{font-variant-numeric:tabular-nums;font-size:12.5px}.mk-wi footer{display:flex;justify-content:space-between;font:500 11.5px 'Inter Tight';color:var(--mu);font-variant-numeric:tabular-nums}
.mk-big{padding:16px;border-radius:20px;text-align:center;background:linear-gradient(160deg,color-mix(in srgb,var(--g) 16%,transparent),var(--bg1));border:1px solid color-mix(in srgb,var(--g) 30%,transparent);margin-bottom:10px}.mk-big small{font:600 10px 'IBM Plex Mono',monospace;letter-spacing:.14em;text-transform:uppercase;color:var(--mu)}.mk-big b{display:block;font:700 30px 'Inter Tight';letter-spacing:-.03em;margin:4px 0 2px;font-variant-numeric:tabular-nums}.mk-big i{font:600 13px 'Inter Tight';font-style:normal}
.mk-leg2{display:flex;gap:12px;flex-wrap:wrap;font:500 11px 'Inter Tight';color:var(--mu);margin:8px 2px 0}.mk-leg2 b{display:inline-block;width:14px;height:3px;border-radius:2px;margin-right:5px;vertical-align:middle}`);
  const html=[];
  /* ---------- overview ---------- */
  let ov="";
  if(hasPos){
    const best=R.pos.slice().sort((a,b)=>b.plp-a.plp)[0],worst=R.pos.slice().sort((a,b)=>a.plp-b.plp)[0];
    ov+=`<div class="phx-k"><div class="phx-kc"><small>${L("value")}</small><b>${money(R.total)}</b><i class="${cls(R.pl)}">${money(R.pl)} · ${pct(R.plp)}</i></div>
    <div class="phx-kc"><small>${L("cost")}</small><b>${money(R.basis)}</b><i style="color:var(--mu)">${R.pos.length} ${L("pos")}</i></div>
    ${R.cash?`<div class="phx-kc"><small>${L("cash")}</small><b>${money(R.cash)}</b><i style="color:var(--mu)">${(R.total?R.cash/R.total*100:0).toFixed(1)}%</i></div>`:""}
    ${R.pos.length>1?`<div class="phx-kc"><small>${L("best")}</small><b class="up">${esc(best.sym)}</b><i class="up">${pct(best.plp)}</i></div><div class="phx-kc"><small>${L("worst")}</small><b class="${cls(worst.plp)}">${esc(worst.sym)}</b><i class="${cls(worst.plp)}">${pct(worst.plp)}</i></div>`:""}
    <div class="phx-kc"><small>${L("eff")}</small><b>${R.eff.toFixed(1)}</b><i style="color:var(--mu)">${L("conc")} ${(R.hhi*100).toFixed(0)}%</i></div></div>`;
    ov+=`<div class="phx-sec">${L("alloc")}</div><div class="mk-don"><svg viewBox="-88 -88 176 176" data-don></svg><div class="mk-leg" data-leg></div></div>`;
    ov+=`<div class="phx-sec">${L("hold")}</div><div style="overflow-x:auto"><table class="mk-tb"><tr><th></th><th>${L("value")}</th><th>${L("pl")}</th></tr>${R.pos.map((q,i)=>`<tr><td><div class="mk-sym"><i class="mk-dot" style="background:${PAL[i%PAL.length]}"></i><div><b>${esc(q.sym)}</b><small>${nm(q.qty)} × ${money(q.price)}</small></div></div><div class="mk-bar"><i style="width:${(q.w*100).toFixed(1)}%;background:${PAL[i%PAL.length]}"></i></div></td><td><b>${money(q.value)}</b><small>${(q.w*100).toFixed(1)}%</small></td><td class="${cls(q.pl)}"><b>${money(q.pl)}</b><small>${pct(q.plp)}</small></td></tr>`).join("")}</table></div>`;
    if(R.fifo&&o.trades.length){const f=R.fifo;ov+=`<div class="phx-sec">${L("real")}</div><div class="phx-k"><div class="phx-kc"><small>${L("real")}</small><b class="${cls(f.realized)}">${money(f.realized)}</b></div><div class="phx-kc"><small>${L("fees")}</small><b>${money(f.fees)}</b></div>${hasPos?`<div class="phx-kc"><small>${L("unreal")}</small><b class="${cls(R.pl)}">${money(R.pl)}</b></div>`:""}</div>`}
  }else if(hasSer){
    ov+=`<div style="overflow-x:auto"><table class="mk-tb"><tr><th></th><th>${L("price")}</th><th>${L("chg")}</th><th>${L("vol")}</th><th>${L("dd")}</th></tr>${series.map((s,i)=>{const q=R.per[s];return`<tr><td><div class="mk-sym"><i class="mk-dot" style="background:${PAL[i%PAL.length]}"></i><b>${esc(s)}</b></div></td><td>${money(q.last)}</td><td class="${cls(q.chg)}">${pct(q.chg)}</td><td>${(q.vol*100).toFixed(1)}%</td><td class="dn">${(q.dd*100).toFixed(1)}%</td></tr>`}).join("")}</table></div>`;
  }
  /* ---------- chart ---------- */
  let ch=`<div class="phx-row" data-asset></div><div class="phx-cv" data-chart></div><div class="phx-row" data-ctl></div><div class="mk-leg2" data-key></div>`;
  /* ---------- risk ---------- */
  let rk="";
  if(R.port){
    const P=R.port;
    rk+=`<div class="phx-k"><div class="phx-kc"><small>${L("pvol")}</small><b>${(P.vol*100).toFixed(1)}%</b></div><div class="phx-kc"><small>${L("dd")}</small><b class="dn">${(P.dd*100).toFixed(1)}%</b></div><div class="phx-kc"><small>${L("sharpe")}</small><b class="${cls(P.sharpe)}">${P.sharpe.toFixed(2)}</b></div><div class="phx-kc"><small>${L("var")}</small><b class="dn">${money(-R.var.hist)}</b><i style="color:var(--mu)">${L("mean")} ${pct(P.mean,3)} · ${(R.var.base?R.var.hist/R.var.base*100:0).toFixed(1)}%</i></div><div class="phx-kc"><small>${L("ydiv")}</small><b>${R.div.toFixed(2)}×</b></div></div>`;
    rk+=`<div class="phx-sec">${L("dr")}</div><div class="phx-cv" data-dd></div>`;
    rk+=`<div class="phx-sec">${L("contrib")}</div>`+R.contrib.map((c,i)=>`<div class="mk-wi" style="padding:9px 12px"><header><span style="font-family:inherit">${esc(c.sym)}</span><span>${(c.share*100).toFixed(1)}% <small style="color:var(--mu)">/ ${(c.w*100).toFixed(1)}% ${L("w")}</small></span></header><div class="mk-bar"><i style="width:${clamp(c.share*100,0,100)}%;background:${c.share>c.w+.02?"var(--dn)":PAL[i%PAL.length]}"></i></div></div>`).join("");
    if(R.rsyms.length>1){const n=R.rsyms.length;rk+=`<div class="phx-sec">${L("corr")}</div><div class="mk-hm" style="grid-template-columns:auto repeat(${n},1fr)"><i></i>${R.rsyms.map(s=>`<div class="mk-hl">${esc(s.slice(0,5))}</div>`).join("")}${R.rsyms.map((a,i)=>`<div class="mk-hl">${esc(a.slice(0,5))}</div>`+R.corr[i].map(v=>`<div class="mk-hc" style="background:${v>=0?`rgba(232,196,104,${.15+Math.abs(v)*.75})`:`rgba(90,169,230,${.15+Math.abs(v)*.75})`}">${v.toFixed(2)}</div>`).join("")).join("")}</div>`}
  }else if(hasSer){
    rk+=`<div style="overflow-x:auto"><table class="mk-tb"><tr><th></th><th>${L("vol")}</th><th>${L("dd")}</th><th>${L("mean")}</th></tr>${series.map(s=>{const q=R.per[s];return q.n>10?`<tr><td><b>${esc(s)}</b></td><td>${(q.vol*100).toFixed(1)}%</td><td class="dn">${(q.dd*100).toFixed(1)}%</td><td class="${cls(q.mean)}">${pct(q.mean,3)}</td></tr>`:`<tr><td><b>${esc(s)}</b></td><td colspan=3 style="color:var(--mu)">${L("notsv")}</td></tr>`}).join("")}</table></div><div class="phx-note" style="margin:10px 0 0">${L("none")}</div>`;
  }else rk=`<div class="phx-note" style="margin:6px 0">${L("none")}</div>`;
  /* ---------- what-if ---------- */
  let wi="";
  if(hasPos){wi=`<div class="mk-big"><small>${L("scen")} · ${L("newval")}</small><b data-wv>—</b><i data-wd></i></div><div class="phx-row"><button class="phx-chip" data-pre="-20">${L("flat")}</button><button class="phx-chip" data-pre="-40">${L("crash")}</button><button class="phx-chip" data-pre="30">${L("rally")}</button><button class="phx-chip" data-pre="0">${L("reset")}</button></div>`+R.pos.map((q,i)=>`<div class="mk-wi" data-wi="${i}"><header><b style="display:flex;gap:7px;align-items:center"><i class="mk-dot" style="background:${PAL[i%PAL.length]}"></i>${esc(q.sym)}</b><span data-wp>${money(q.price)}</span></header><input class="phx-rng" type="range" min="-80" max="150" step="1" value="0"><footer><span data-wc>0%</span><span>${L("be")}: ${money(q.cost)}</span></footer></div>`).join("")}
  /* ---------- size ---------- */
  const acct0=isFinite(o.acct)?o.acct:(R.total||10000),ent0=hasPos?R.pos[0].price:(hasSer?o.series[series[0]].slice(-1)[0]:100);
  const sz=`<div class="mk-g2"><div><label class="phx-lbl">${L("acct")}</label><input class="phx-in" inputmode="decimal" data-s="acct" value="${acct0}"></div><div><label class="phx-lbl">${L("riskp")}</label><input class="phx-in" inputmode="decimal" data-s="rp" value="${o.riskp}"></div><div><label class="phx-lbl">${L("entry")}</label><input class="phx-in" inputmode="decimal" data-s="en" value="${+ent0.toPrecision(6)}"></div><div><label class="phx-lbl">${L("stop")}</label><input class="phx-in" inputmode="decimal" data-s="st" value="${+(ent0*.95).toPrecision(6)}"></div><div style="grid-column:1/-1"><label class="phx-lbl">${L("target")}</label><input class="phx-in" inputmode="decimal" data-s="tg" value="${+(ent0*1.1).toPrecision(6)}"></div></div><div data-so style="margin-top:12px"></div>`;
  const body={ov,ch,rk,wi,sz};
  ids.forEach((t,i)=>{noteEl.insertAdjacentHTML("beforebegin",u.pane(t[0],body[t[0]],i===0))});
  const tb=u.tabs(el,ids,id=>{if(id==="ch")drawChart();if(id==="rk")drawDD()});el.querySelector(".phx-h").after(tb.bar);
  /* donut */
  const don=el.querySelector("[data-don]");
  if(don){
    const segs=R.pos.map((q,i)=>({k:q.sym,v:q.value,c:PAL[i%PAL.length]}));if(R.cash>0)segs.push({k:L("cash"),v:R.cash,c:"#7d8590"});const tot=sum(segs.map(s=>s.v))||1;
    const r=62,C=2*Math.PI*r;let acc=0,svg='<circle r="62" fill="none" stroke="currentColor" stroke-opacity=".07" stroke-width="22"/>';
    segs.forEach((s,i)=>{const f=s.v/tot;svg+=`<circle class="mk-arc" data-i="${i}" r="${r}" fill="none" stroke="${s.c}" stroke-width="22" stroke-dasharray="${Math.max(0,f*C-1.6)} ${C}" stroke-dashoffset="${-acc*C}" transform="rotate(-90)" style="transition:stroke-width .25s,opacity .25s"/>`;acc+=f});
    svg+=`<text class="mk-c1" y="-2" text-anchor="middle" fill="currentColor" style="font:700 17px 'Inter Tight'">${money(R.total)}</text><text class="mk-c2" y="16" text-anchor="middle" fill="currentColor" fill-opacity=".55" style="font:600 10px 'IBM Plex Mono'">${L("total").toUpperCase()}</text>`;don.innerHTML=svg;
    const leg=el.querySelector("[data-leg]");leg.innerHTML=segs.map((s,i)=>`<div class="mk-li" data-i="${i}"><i class="mk-dot" style="background:${s.c}"></i>${esc(s.k)}<span>${(s.v/tot*100).toFixed(1)}%</span></div>`).join("");
    const hi=i=>{don.querySelectorAll(".mk-arc").forEach((a,j)=>{a.style.opacity=i==null||i===j?1:.25;a.style.strokeWidth=i===j?27:22});leg.querySelectorAll(".mk-li").forEach((a,j)=>a.style.opacity=i==null||i===j?1:.4);const c1=don.querySelector(".mk-c1"),c2=don.querySelector(".mk-c2");if(i==null){c1.textContent=money(R.total);c2.textContent=L("total").toUpperCase()}else{c1.textContent=(segs[i].v/tot*100).toFixed(1)+"%";c2.textContent=String(segs[i].k).slice(0,12).toUpperCase()}};
    let pin=null;[don,leg].forEach(h=>h.addEventListener("click",e=>{const t=e.target.closest("[data-i]");const i=t?+t.dataset.i:null;pin=pin===i?null:i;hi(pin)}));
  }
  /* what-if */
  if(hasPos){
    const sl=[...el.querySelectorAll("[data-wi] input")],pc=sl.map(()=>0);
    function wiUpd(){let nv=R.cash;R.pos.forEach((q,i)=>{const px=q.price*(1+pc[i]/100);nv+=q.qty*px;const row=el.querySelector(`[data-wi="${i}"]`);row.querySelector("[data-wp]").textContent=money(px);const c=row.querySelector("[data-wc]");c.textContent=(pc[i]>0?"+":"")+pc[i]+"%";c.className=cls(pc[i]);const s=row.querySelector("input");s.style.setProperty("--v",((pc[i]+80)/230*100)+"%")});
      el.querySelector("[data-wv]").textContent=money(nv);const d=nv-R.total,wd=el.querySelector("[data-wd]");wd.textContent=money(d)+" · "+pct(R.total?d/R.total:0)+"  |  "+L("pl")+": "+money(nv-R.basis-R.cash)+"";wd.className=cls(d)}
    sl.forEach((s,i)=>{s.style.setProperty("--v",(80/230*100)+"%");s.addEventListener("input",()=>{pc[i]=+s.value;wiUpd()})});
    el.querySelectorAll("[data-pre]").forEach(b=>b.addEventListener("click",()=>{const v=+b.dataset.pre;sl.forEach((s,i)=>{s.value=v;pc[i]=v});wiUpd()}));wiUpd();
  }
  /* size */
  const so=el.querySelector("[data-so]");
  function szUpd(){const g=k=>num(el.querySelector(`[data-s="${k}"]`).value,NaN),ac=g("acct"),rp=g("rp"),en=g("en"),st=g("st"),tg=g("tg");
    if(!(ac>0&&rp>0&&en>0&&st>0)||en===st){so.innerHTML=`<div class="phx-note" style="margin:0">${L("stopbad")}</div>`;return}
    const lng=st<en,risk=ac*rp/100,per=Math.abs(en-st),units=risk/per,pv=units*en,lev=pv/ac;
    let rr="";if(tg>0&&(lng?tg>en:tg<en)){const rw=Math.abs(tg-en)/per;rr=`<div class="phx-kc"><small>${L("rr")}</small><b>1 : ${rw.toFixed(2)}</b><i class="up">+${money(units*Math.abs(tg-en))}</i></div>`}
    so.innerHTML=`<div class="mk-big"><small>${L("units")} · ${lng?L("long"):L("short")}</small><b>${nm(units,units<1?6:2)}</b><i style="color:var(--mu)">${L("posv")}: ${money(pv)} · ${(lev*100).toFixed(0)}% ${L("ofacct")}</i></div><div class="phx-k"><div class="phx-kc"><small>${L("riskamt")}</small><b class="dn">${money(risk)}</b><i style="color:var(--mu)">${rp}%</i></div>${rr}${[1,2,3].map(m=>`<div class="phx-kc"><small>${m}R</small><b class="up">+${money(risk*m)}</b><i style="color:var(--mu)">${money(lng?en+per*m:en-per*m)}</i></div>`).join("")}</div>${lev>1.0001?`<div class="phx-note" style="margin:8px 0 0">⚠ ${(lev).toFixed(2)}×</div>`:""}`}
  el.querySelectorAll("[data-s]").forEach(i=>i.addEventListener("input",szUpd));szUpd();
  /* ---------- candlestick chart ---------- */
  const order=R.pos.map(p=>p.sym).filter(x=>o.series[x]).concat(series.filter(x=>!R.pos.some(p=>p.sym===x)));series.length&&series.splice(0,series.length,...order);const st={sym:series[0],type:"candle",rng:90,off:0,sma:true,sma2:false,bb:false,rsi:false,cross:-1};let cvo=null,ddo=null;
  const assetRow=el.querySelector("[data-asset]"),ctl=el.querySelector("[data-ctl]"),keyEl=el.querySelector("[data-key]");
  if(assetRow){assetRow.innerHTML=series.map(s=>`<button class="phx-chip${s===st.sym?" on":""}" data-sym="${esc(s)}">${esc(s)}</button>`).join("");assetRow.addEventListener("click",e=>{const b=e.target.closest("[data-sym]");if(!b)return;st.sym=b.dataset.sym;st.off=0;st.cross=-1;assetRow.querySelectorAll(".phx-chip").forEach(x=>x.classList.toggle("on",x===b));drawChart()})}
  if(ctl){ctl.innerHTML=`<button class="phx-chip on" data-ty="candle">${L("candle")}</button><button class="phx-chip" data-ty="line">${L("line")}</button><span style="flex:1"></span>`+[["sma","SMA 20"],["sma2","SMA 50"],["bb","Bollinger"],["rsi","RSI 14"]].map(([k,t])=>`<button class="phx-chip${st[k]?" on":""}" data-ind="${k}">${t}</button>`).join("")+`<span style="flex:1"></span>`+[[30,"30"],[90,"90"],[0,L("all")]].map(([v,t])=>`<button class="phx-chip${st.rng===v?" on":""}" data-rg="${v}">${t}</button>`).join("");
    ctl.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;if(b.dataset.ty){st.type=b.dataset.ty;ctl.querySelectorAll("[data-ty]").forEach(x=>x.classList.toggle("on",x===b))}else if(b.dataset.ind){st[b.dataset.ind]=!st[b.dataset.ind];b.classList.toggle("on",st[b.dataset.ind])}else if(b.dataset.rg!=null){st.rng=+b.dataset.rg;st.off=0;ctl.querySelectorAll("[data-rg]").forEach(x=>x.classList.toggle("on",x===b))}drawChart()})}
  const css0=()=>getComputedStyle(el),col=()=>{const c=css0();return{ink:c.getPropertyValue("--ink").trim()||"#F5EEDD",up:c.getPropertyValue("--up").trim()||"#3FD0A0",dn:c.getPropertyValue("--dn").trim()||"#F0605A",g:c.getPropertyValue("--g").trim()||"#E8C468"}};
  function rgba(h,a){const m=/^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(h.trim());if(m)return`rgba(${parseInt(m[1],16)},${parseInt(m[2],16)},${parseInt(m[3],16)},${a})`;return h}
  function drawChart(){
    const wrap=el.querySelector("[data-chart]");if(!wrap||!st.sym)return;
    if(!cvo){cvo=U.canvas(wrap,w=>Math.round(clamp(w*.85,250,380))+(st.rsi?70:0),()=>drawChart2());
      let dragging=false,sx=0,so0=0,moved=false;const cv=cvo.cv;
      const idxAt=x=>{const rect=cv.getBoundingClientRect(),f=(x-rect.left)/rect.width*cvo.w;return Math.round((f-cvo.pl)/cvo.bw-.5)+cvo.s};
      cv.addEventListener("pointerdown",e=>{dragging=true;moved=false;sx=e.clientX;so0=st.off;try{cv.setPointerCapture(e.pointerId)}catch(_){}st.cross=idxAt(e.clientX);drawChart2()});
      cv.addEventListener("pointermove",e=>{if(!dragging&&e.pointerType==="touch")return;if(dragging&&e.pointerType!=="mouse"){const dx=e.clientX-sx;if(Math.abs(dx)>6)moved=true;if(moved){st.off=clamp(Math.round(so0+dx/cvo.bw),0,Math.max(0,cvo.N-cvo.cnt));st.cross=-1}else st.cross=idxAt(e.clientX)}else st.cross=idxAt(e.clientX);drawChart2()});
      cv.addEventListener("pointerup",()=>{dragging=false});cv.addEventListener("pointerleave",e=>{if(e.pointerType==="mouse"){st.cross=-1;drawChart2()}});
    }
    const hh=Math.round(clamp(cvo.w*.85,250,380))+(st.rsi?70:0);if(cvo.h!==hh)cvo.fit();else drawChart2();
  }
  function drawChart2(){
    if(!cvo)return;const{ctx,w,h}=cvo,C=col(),S=st.sym,bars=o.ohlc[S]||o.series[S].map((c,i,a)=>({o:i?a[i-1]:c,h:Math.max(c,i?a[i-1]:c),l:Math.min(c,i?a[i-1]:c),c}));
    const N=bars.length,cnt=st.rng?Math.min(st.rng,N):N,e=N-st.off,s=Math.max(0,e-cnt);const vis=bars.slice(s,e);
    const closes=bars.map(b=>b.c),m20=sma(closes,20),m50=sma(closes,50),B=bb(closes,20,2),RS=rsi(closes,14);
    const pl=8,pr=52,pt=10,pb=22,rh=st.rsi?70:0,H=h-rh,ph=H-pt-pb,pw=w-pl-pr,bw=pw/vis.length;cvo.pl=pl;cvo.bw=bw;cvo.s=s;cvo.N=N;cvo.cnt=cnt;
    ctx.clearRect(0,0,w,h);ctx.font="500 10.5px 'IBM Plex Mono',monospace";
    let lo=Infinity,hi=-Infinity;vis.forEach(b=>{lo=Math.min(lo,b.l);hi=Math.max(hi,b.h)});
    for(let i=s;i<e;i++){if(st.bb&&isFinite(B.u[i])){hi=Math.max(hi,B.u[i]);lo=Math.min(lo,B.l[i])}if(st.sma&&isFinite(m20[i])){hi=Math.max(hi,m20[i]);lo=Math.min(lo,m20[i])}if(st.sma2&&isFinite(m50[i])){hi=Math.max(hi,m50[i]);lo=Math.min(lo,m50[i])}}
    const pad=(hi-lo)*.06||hi*.02||1;lo-=pad;hi+=pad;const Y=v=>pt+(hi-v)/(hi-lo)*ph,X=i=>pl+(i-s+.5)*bw;
    ctx.strokeStyle=rgba(C.ink,.08);ctx.fillStyle=rgba(C.ink,.5);ctx.lineWidth=1;ctx.textAlign="left";
    for(let k=0;k<=4;k++){const v=lo+(hi-lo)*k/4,y=Y(v);ctx.beginPath();ctx.moveTo(pl,y);ctx.lineTo(w-pr+4,y);ctx.stroke();ctx.fillText(+v.toPrecision(5)+"",w-pr+8,y+3.5)}
    if(st.bb){ctx.beginPath();let f=true;for(let i=s;i<e;i++){if(!isFinite(B.u[i]))continue;f?ctx.moveTo(X(i),Y(B.u[i])):ctx.lineTo(X(i),Y(B.u[i]));f=false}for(let i=e-1;i>=s;i--){if(!isFinite(B.l[i]))continue;ctx.lineTo(X(i),Y(B.l[i]))}ctx.closePath();ctx.fillStyle=rgba("#5AA9E6",.1);ctx.fill();ctx.strokeStyle=rgba("#5AA9E6",.5);ctx.stroke()}
    if(st.type==="line"){const g=ctx.createLinearGradient(0,pt,0,pt+ph);g.addColorStop(0,rgba(C.g,.32));g.addColorStop(1,rgba(C.g,0));ctx.beginPath();vis.forEach((b,i)=>{const x=X(s+i),y=Y(b.c);i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.strokeStyle=C.g;ctx.lineWidth=2;ctx.lineJoin="round";ctx.stroke();ctx.lineTo(X(e-1),pt+ph);ctx.lineTo(X(s),pt+ph);ctx.closePath();ctx.fillStyle=g;ctx.fill()}
    else vis.forEach((b,i)=>{const x=X(s+i),up=b.c>=b.o,c=up?C.up:C.dn,bwid=Math.max(1,Math.min(bw*.68,14));ctx.strokeStyle=c;ctx.fillStyle=c;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x,Y(b.h));ctx.lineTo(x,Y(b.l));ctx.stroke();const y1=Y(Math.max(b.o,b.c)),y2=Y(Math.min(b.o,b.c));ctx.fillRect(x-bwid/2,y1,bwid,Math.max(1.2,y2-y1))});
    const line=(arr,c)=>{ctx.beginPath();let f=true;for(let i=s;i<e;i++){if(!isFinite(arr[i]))continue;f?ctx.moveTo(X(i),Y(arr[i])):ctx.lineTo(X(i),Y(arr[i]));f=false}ctx.strokeStyle=c;ctx.lineWidth=1.6;ctx.stroke()};
    if(st.sma)line(m20,"#BF7AF5");if(st.sma2)line(m50,"#F6AD55");
    /* last price tag */
    const last=vis[vis.length-1].c,ly=Y(last);ctx.fillStyle=vis[vis.length-1].c>=vis[vis.length-1].o?C.up:C.dn;ctx.fillRect(w-pr+2,ly-9,pr-2,18);ctx.fillStyle="#08130e";ctx.fillText(+last.toPrecision(5)+"",w-pr+6,ly+3.5);
    if(R.pos.length){const hp=R.pos.find(p=>p.sym===S);if(hp&&hp.cost>=lo&&hp.cost<=hi){const y=Y(hp.cost);ctx.setLineDash([5,4]);ctx.strokeStyle=rgba(C.g,.8);ctx.beginPath();ctx.moveTo(pl,y);ctx.lineTo(w-pr,y);ctx.stroke();ctx.setLineDash([]);ctx.fillStyle=C.g;ctx.fillText(L("cost"),pl+4,y-4)}}
    /* RSI pane */
    if(st.rsi){const y0=H+4,hh=rh-12;ctx.strokeStyle=rgba(C.ink,.1);[30,70].forEach(v=>{const y=y0+(100-v)/100*hh;ctx.beginPath();ctx.moveTo(pl,y);ctx.lineTo(w-pr,y);ctx.stroke();ctx.fillStyle=rgba(C.ink,.45);ctx.fillText(v,w-pr+8,y+3.5)});ctx.beginPath();let f=true;for(let i=s;i<e;i++){if(!isFinite(RS[i]))continue;const y=y0+(100-RS[i])/100*hh;f?ctx.moveTo(X(i),y):ctx.lineTo(X(i),y);f=false}ctx.strokeStyle="#4FD1C5";ctx.lineWidth=1.6;ctx.stroke();ctx.fillStyle=rgba(C.ink,.5);ctx.fillText("RSI",pl+2,y0+10)}
    /* crosshair */
    let k=st.cross;if(k>=s&&k<e){const b=bars[k],x=X(k);ctx.strokeStyle=rgba(C.ink,.35);ctx.setLineDash([3,3]);ctx.beginPath();ctx.moveTo(x,pt);ctx.lineTo(x,H-pb);ctx.stroke();ctx.setLineDash([]);
      const lines=[`#${k+1}  ${L("open")} ${+b.o.toPrecision(6)}  ${L("high")} ${+b.h.toPrecision(6)}`,`${L("low")} ${+b.l.toPrecision(6)}  ${L("close")} ${+b.c.toPrecision(6)}  ${pct(k?b.c/bars[k-1].c-1:0)}`];const tw=Math.max.apply(null,lines.map(t=>ctx.measureText(t).width))+16;let tx=clamp(x-tw/2,pl,w-pr-tw);ctx.fillStyle="rgba(10,8,5,.9)";ctx.beginPath();ctx.roundRect?ctx.roundRect(tx,pt+2,tw,38,9):ctx.rect(tx,pt+2,tw,38);ctx.fill();ctx.fillStyle="#F5EEDD";lines.forEach((t,i)=>ctx.fillText(t,tx+8,pt+18+i*15))}
    ctx.fillStyle=rgba(C.ink,.4);ctx.fillText(`${s+1}–${e} / ${N} ${L("bars")}`,pl,h-rh-6);
    keyEl.innerHTML=(st.sma?`<span><b style="background:#BF7AF5"></b>SMA20</span>`:"")+(st.sma2?`<span><b style="background:#F6AD55"></b>SMA50</span>`:"")+(st.bb?`<span><b style="background:#5AA9E6"></b>BB</span>`:"")+(st.rsi?`<span><b style="background:#4FD1C5"></b>RSI</span>`:"");
  }
  function drawDD(){const wrap=el.querySelector("[data-dd]");if(!wrap||!R.port)return;if(!ddo)ddo=U.canvas(wrap,150,o=>{ddo=o;dd2()});else dd2()}
  function dd2(){const{ctx,w,h}=ddo,C=col(),a=R.port.ddArr,pl=8,pr=44,pt=8,pb=14,mn=Math.min(-.01,Math.min.apply(null,a));ctx.clearRect(0,0,w,h);const X=i=>pl+i/(a.length-1||1)*(w-pl-pr),Y=v=>pt+(v/mn)*(h-pt-pb);ctx.beginPath();ctx.moveTo(X(0),Y(0));a.forEach((v,i)=>ctx.lineTo(X(i),Y(v)));ctx.lineTo(X(a.length-1),Y(0));ctx.closePath();const g=ctx.createLinearGradient(0,pt,0,h);g.addColorStop(0,rgba(C.dn,.05));g.addColorStop(1,rgba(C.dn,.5));ctx.fillStyle=g;ctx.fill();ctx.strokeStyle=C.dn;ctx.lineWidth=1.6;ctx.stroke();ctx.fillStyle=rgba(C.ink,.5);ctx.font="500 10.5px 'IBM Plex Mono',monospace";ctx.fillText((mn*100).toFixed(1)+"%",w-pr+6,Y(mn)+3);ctx.fillText("0%",w-pr+6,Y(0)+10)}
  if(ids[0][0]==="ch")drawChart();
  /* copy summary */
  el._summary=()=>[o.title||L("port"),`${L("value")}: ${money(R.total)}  ${L("pl")}: ${money(R.pl)} (${pct(R.plp)})`].concat(R.pos.map(p=>`${p.sym}: ${money(p.value)} (${(p.w*100).toFixed(1)}%) ${pct(p.plp)}`)).join("\n");
}
const PROMPT=`MARKET & PORTFOLIO LAB (the user shares holdings, trades or prices and wants analysis, or asks to chart / evaluate a position, risk, drawdown, what-if or position size). Do NOT do the arithmetic yourself: emit one \`\`\`market block with the user's REAL numbers and the card computes everything exactly (P/L, weights, FIFO realized profit, volatility, max drawdown, Sharpe, VaR, correlation, risk contribution, scenarios, position sizing).
Lines (key: value):  title: …   currency: USD   cash: 1500   ppy: 365 (periods per year in the series: 365 daily crypto, 252 daily stocks, 52 weekly, 12 monthly)   rf: 0 (annual risk-free %)   account: 10000   riskpct: 1   lang: fa|en
hold: SYMBOL | quantity | average cost | current price | optional name      (one line per holding)
trade: 2026-01-05 | buy | BTC | 0.2 | 40000 | fee 5      (buy/sell; the card derives open lots and realized profit with FIFO; add  price: BTC | 61000  for current prices when there are no hold lines)
series: BTC | 100,102,99,...   (closing prices, oldest first, at least 11 values; same length/period for every asset for correct risk numbers)
ohlc: BTC | open high low close; open high low close; …   (candlestick data, oldest first)
note: one short caveat or finding.
RULES: use only numbers the user gave or that come from a tool you actually ran; never invent prices, history or returns; if prices are missing ask for them or use only hold lines. Then write 2-4 sentences interpreting what the card shows (concentration, biggest risk contributor, drawdown) in the user's language. You are not a financial advisor: no buy/sell calls, no predictions; frame ideas as scenarios and trade-offs.`;
PHX.register({id:"market",alias:["market","portfolio","stocks","crypto","trading","candles","candlestick","pnl","holdings"],title:{en:"Market"},building:{en:"Crunching the numbers…",fa:"در حال محاسبه…"},
  act:{en:"Analysing the market data",fa:"تحلیل داده‌های بازار"},
  want:/(portfolio|holding|\bP\/?L\b|profit|loss|drawdown|sharpe|volatil|candle|stock|crypto|bitcoin|\bbtc\b|\beth\b|trade|trading|position siz|stop.?loss|risk|invest|dividend|پورتفو|سبد|دارایی|سود|زیان|ضرر|سهام|بورس|ارز دیجیتال|بیت.?کوین|اتریوم|معامله|تریدینگ|کندل|حد ضرر|ریسک|سرمایه)/i,
  prompt:PROMPT,mount});
window.PHR_MARKET={calc:(s)=>calc(parseCfg(PHX.u.parse(s))),parse:s=>parseCfg(PHX.u.parse(s)),fifo,rsi,sma,bb,maxDD};
})();
