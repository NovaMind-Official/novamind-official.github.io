/**
 * ============================================================
 * PHRAORTES CHECKOUT — payment.js (v3)
 * ============================================================
 * One checkout sheet for every way of paying. It never verifies a payment itself: each method
 * ends in a call to the Cloudflare Worker, which does the real checking and returns a signed
 * license token (see index.js). The client only stores that token.
 *
 * HOW TO TURN A METHOD ON (the only thing you need to edit is PHR_PAY.methods below)
 * ------------------------------------------------------------------------------
 *  type "crypto"  USDT on-chain. Already live: /api/verify-payment and /api/verify-topup.
 *  type "link"    Any hosted checkout (Stripe Payment Link, PayPal, a Rial gateway, ...).
 *                 Set  enabled:true  and  url:"https://..."  — tokens you may use in the url:
 *                 {ref} {plan} {planName} {amount} {period} {topup}
 *                 The user pays on that page, comes back and taps "I've completed payment";
 *                 the app then calls POST /api/verify-link  { ref, plan | topup, isAnnual, methodId }
 *                 and expects  { ok:true, token }  (plan)  or  { ok:true, slots }  (top-up),
 *                 or { ok:false, pending:true } while the gateway has not confirmed yet.
 *  type "manual"  Bank / card-to-card. Fill  details  and set enabled:true. The user sends a
 *                 note (tracking number); the app calls POST /api/submit-manual
 *                 { ref, plan | topup, isAnnual, methodId, note } and expects { ok:true, pending:true }.
 *  Card numbers are never typed into Phraortes: cards always go through a hosted "link" page.
 *
 *  Plan keys stay  starter / pro / ultimate  everywhere (the Worker and licenses use them).
 *  Display names are only labels:  Plus / Pro / Max.
 * ============================================================
 */
let billing=[];try{billing=JSON.parse(localStorage.getItem("phraortes_billing")||"[]")}catch(e){billing=[]}

const PHR_PAY={
  showUnconfigured:true,            // show methods that are not switched on yet as dimmed "Soon" tiles
  support:{telegram:"",email:""},   // optional: shows a "Need help?" link in the checkout
  endpoints:{link:"/api/verify-link",manual:"/api/submit-manual",status:"/api/payment-status"},
  methods:[
    {id:"usdt",type:"crypto",label:"USDT",sub:"BEP20 · automatic",icon:"coin",enabled:true,
     networks:[{id:"bep20",label:"USDT · BEP20 (BNB Smart Chain)"}]},
    {id:"coins",type:"wallet",label:"More coins",sub:"USDT TRC20 · BTC · ETH",icon:"coin",enabled:true},
    {id:"card",type:"link",label:"Card",sub:"Visa · Mastercard · Apple Pay",icon:"card",enabled:false,url:"",
     note:"You will be taken to a secure checkout page. Card details are never entered inside Phraortes."},
    {id:"gateway",type:"link",label:"Rial gateway",sub:"Iranian bank cards",icon:"gate",enabled:false,url:"",
     note:"You will be taken to your bank's secure payment page and returned here afterwards."},
    {id:"paypal",type:"link",label:"PayPal",sub:"Balance or linked card",icon:"pp",enabled:false,url:"",
     note:"You will be taken to PayPal to approve the payment."},
    {id:"bank",type:"manual",label:"Bank transfer",sub:"Approved by our team",icon:"bank",enabled:false,
     details:[["Account name",""],["Card / IBAN",""],["Bank",""]],
     note:"Transfer the exact amount, then send the tracking number below. We activate your plan after checking it."}
  ]
};
window.PHR_PAY=PHR_PAY;
/* ---- more wallets (confirmed by our team, not by the Worker) ----
   Each option: asset, network, address, minimum, confirmations, a TXID pattern and the warnings shown under it.
   The EVM options share one address, so the network warning matters: a wrong EVM network may be unrecoverable. */
const _EVM="0xdd96c438bdf70ec037b6a51a34348eb85051a6eb";
PHR_PAY.wallets=[
 {id:"usdt-trc20",asset:"USDT",net:"Tron (TRC20)",addr:"TRTzZt7YzzoGXXSBzMcnthxRNNXZjNxTzB",min:"1 USDT",conf:"",stable:true,tx:/^[a-fA-F0-9]{64}$/,txHint:"64 characters, letters and numbers",
  notes:["Send only USDT on the Tron (TRC20) network. USDT sent on ERC20, BEP20 or any other network to this address is lost for good.",
  "Your wallet needs a little TRX to pay the network fee. When you withdraw from an exchange, add the withdrawal fee on top so the full amount arrives.",
  "Never retype the address. Copy it, then check it starts with TRTzZt and ends with jNxTzB.",
  "Deposits under 1 USDT are not credited."]},
 {id:"btc",asset:"BTC",net:"Bitcoin (SegWit)",addr:"bc1qr43cae982r9qua7adfy7egnw8u4v9s2ruz43wv",min:"0.0003 BTC",conf:"2 network confirmations",coin:"bitcoin",dec:8,tx:/^[a-fA-F0-9]{64}$/,txHint:"64 characters, letters and numbers",
  notes:["Send only Bitcoin (BTC) on the Bitcoin network to an address that starts with bc1q. Lightning, BEP20 or wrapped BTC will not arrive here.",
  "Choose a normal or high network fee, so the transfer confirms quickly.",
  "Bitcoin's price moves while you pay: send a little more than the estimate, never less.",
  "Check the first (bc1qr43) and last (ruz43wv) characters before you send. Deposits under 0.0003 BTC are not credited."]},
 {id:"eth-arb",asset:"ETH",net:"Arbitrum One",addr:_EVM,min:"0.000005 ETH",conf:"20 network confirmations",coin:"ethereum",dec:6,tx:/^0x[a-fA-F0-9]{64}$/,txHint:"starts with 0x, 66 characters",
  notes:["Send only ETH on the Arbitrum One network. Ethereum mainnet, Optimism, Base, BNB Chain and others are different networks.",
  "This address is also used on other EVM networks. A transfer sent on the wrong EVM network can not be recovered, so check the network in your wallet before you confirm.",
  "Send a little more than the estimate to cover price moves.",
  "Check the first (0xdd96) and last (51a6eb) characters of the address."]},
 {id:"eth-bsc",asset:"ETH",net:"BNB Smart Chain (BEP20)",addr:_EVM,min:"0.000005 ETH",conf:"15 network confirmations",coin:"ethereum",dec:6,tx:/^0x[a-fA-F0-9]{64}$/,txHint:"starts with 0x, 66 characters",
  notes:["This is the ETH token on BNB Smart Chain (contract 0x21…33f8). Choose BEP20 / BSC as the network in your wallet.",
  "ETH on Ethereum mainnet or Arbitrum is a different network. Sent here by mistake, it can not be recovered.",
  "This is not USDT. To pay with USDT on BEP20 use the automatic USDT option, which confirms by itself.",
  "Send a little more than the estimate to cover price moves."]},
 {id:"btc-bsc",asset:"BTC",net:"BNB Smart Chain (BEP20)",addr:_EVM,min:"0.0000002 BTC",conf:"15 network confirmations",coin:"bitcoin",dec:8,tx:/^0x[a-fA-F0-9]{64}$/,txHint:"starts with 0x, 66 characters",
  notes:["This is Bitcoin as a token on BNB Smart Chain (contract 0x71…ad9c), not real Bitcoin. Choose BEP20 / BSC as the network in your wallet.",
  "If you hold real Bitcoin, use the Bitcoin (SegWit) option instead.",
  "Real BTC sent to this 0x address is lost. Check the network twice.",
  "Send a little more than the estimate to cover price moves."]}
];
const PK_W={sel:null,ack:false,rates:null,rateTs:0};
async function pkRates(){
  if(PK_W.rates&&Date.now()-PK_W.rateTs<120000)return PK_W.rates;
  try{const r=await fetchWithTimeout("https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum&vs_currencies=usd",{},6000);const j=await r.json();
    if(j&&j.bitcoin&&j.ethereum){PK_W.rates={bitcoin:j.bitcoin.usd,ethereum:j.ethereum.usd};PK_W.rateTs=Date.now()}}catch(e){}
  return PK_W.rates;
}
function pkWOpt(){return PHR_PAY.wallets.find(w=>w.id===PK_W.sel)||null}
function pkWalletHTML(){
  pkWalletCss();const I=pkInfo(),o=pkWOpt();
  const list=PHR_PAY.wallets.map(w=>`<button type="button" class="pw-o${o&&o.id===w.id?" on":""}" data-w="${w.id}"><b>${pkEsc(w.asset)}</b><span>${pkEsc(w.net)}</span></button>`).join("");
  let body=`<div class="pk-info">${pkIcon.lock}<span>Pick the coin and network you will send from. Your plan is activated once our team has seen the transfer confirmed.</span></div>`;
  if(o){
    body+=`<div class="pw-sum"><div><small>Network</small><b>${pkEsc(o.net)}</b></div><div><small>Minimum</small><b>${pkEsc(o.min)}</b></div>${o.conf?`<div><small>Confirmations</small><b>${pkEsc(o.conf)}</b></div>`:""}</div>
    <div class="pk-qr"><div><canvas id="pk-qr" width="150" height="150"></canvas></div></div>
    <div><span class="pk-f">${pkEsc(o.asset)} deposit address · ${pkEsc(o.net)}</span><div class="pk-addr"><input id="pk-addr" readonly value="${pkEsc(o.addr)}"><button class="pk-cp" data-copy="pk-addr">${pkIcon.copy}COPY</button></div></div>
    <div class="pw-amt" id="pw-amt">${o.stable?`Send at least <b>${I.price.toFixed(2)} USDT</b> (1 USDT = $1).`:`Amount to send: worth at least <b>$${I.price.toFixed(2)}</b> in ${pkEsc(o.asset)}. <span id="pw-est">Loading the live rate…</span>`}</div>
    <div class="pw-warn"><div class="pw-wh">Read before you send</div><ul>${o.notes.map(n=>`<li>${pkEsc(n)}</li>`).join("")}</ul></div>
    <label class="pw-ack"><input type="checkbox" id="pw-ack"${PK_W.ack?" checked":""}><span>I will send <b>${pkEsc(o.asset)}</b> on <b>${pkEsc(o.net)}</b> only, and I have checked the address.</span></label>
    <div><span class="pk-f">Transaction ID (TXID)</span><input class="pk-in" id="pk-txid" placeholder="${pkEsc(o.txHint)}" autocomplete="off" autocapitalize="off" spellcheck="false"></div>`;
  }
  return `<div class="pw-list">${list}</div>${body}`;
}
let _pwCss=false;
function pkWalletCss(){if(_pwCss)return;_pwCss=true;const st=document.createElement("style");st.textContent=`
.pw-list{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.pw-o{display:flex;flex-direction:column;align-items:flex-start;gap:2px;padding:10px 12px;border-radius:14px;border:.5px solid rgba(255,255,255,.14);background:rgba(255,255,255,.04);color:#fff;text-align:left;cursor:pointer;font:inherit;transition:border-color .2s,background .2s}
.pw-o b{font:700 14px 'Space Grotesk',sans-serif}.pw-o span{font-size:11.5px;opacity:.6;line-height:1.3}
.pw-o.on{border-color:var(--pc);background:color-mix(in srgb,var(--pc) 14%,transparent)}
.pw-sum{display:flex;gap:14px;flex-wrap:wrap;padding:10px 12px;border-radius:14px;background:rgba(255,255,255,.05)}
.pw-sum small{display:block;font:700 9.5px 'Space Mono',monospace;letter-spacing:.12em;opacity:.45;text-transform:uppercase}.pw-sum b{font-size:13px;font-weight:600}
.pw-amt{font-size:13px;line-height:1.55;color:rgba(243,238,228,.8)}.pw-amt b{color:#fff}
.pw-warn{padding:12px 14px;border-radius:14px;border:.5px solid rgba(255,190,90,.4);background:rgba(255,190,90,.07)}
.pw-wh{font:700 10.5px 'Space Mono',monospace;letter-spacing:.14em;text-transform:uppercase;color:#ffbe5a;margin-bottom:6px}
.pw-warn ul{margin:0;padding-inline-start:18px;font-size:12.5px;line-height:1.55;color:rgba(243,238,228,.78)}.pw-warn li{margin:4px 0}
.pw-ack{display:flex;gap:10px;align-items:flex-start;font-size:12.5px;line-height:1.5;color:rgba(243,238,228,.8);cursor:pointer}
.pw-ack input{flex:none;width:20px;height:20px;margin-top:1px;accent-color:var(--pc)}`;document.head.appendChild(st)}
async function pkWalletEstimate(){
  const o=pkWOpt(),el=$pk("pw-est");if(!o||!el||o.stable)return;
  const r=await pkRates();if(!$pk("pw-est")||pkWOpt()!==o)return;
  if(!r||!r[o.coin]){$pk("pw-est").textContent="Check the live rate in your wallet and send the dollar value above, plus a small margin.";return}
  const need=pkInfo().price/r[o.coin];
  {const pa=$pk("pf-amt");if(pa)pa.textContent="≈ "+(need*1.01).toFixed(o.dec)+" "+o.asset}
  $pk("pw-est").innerHTML=`About <b>${(need*1.01).toFixed(o.dec)} ${pkEsc(o.asset)}</b> at $${Math.round(r[o.coin]).toLocaleString("en-US")} (includes a 1% margin).`;
}
function pkBind(){ // draws the QR and wires the network pickers after a pane renders
  const m=PK.method;if(!m)return;
  if(m.type==="crypto"){const a=$pk("pk-addr");if(a)drawQR(a.value);const n=$pk("pk-net");if(n)n.onchange=()=>{a.value=WALLETS[n.value]||"";drawQR(a.value)}}
  else if(m.type==="wallet"){
    const a=$pk("pk-addr");if(a)drawQR(a.value);
    document.querySelectorAll(".pw-o").forEach(b=>b.onclick=()=>{if(PK.busy||PK_W.sel===b.dataset.w)return;pkHap("light");PK_W.sel=b.dataset.w;PK_W.ack=false;pkSwap(pkPaneHTML(),()=>{pkBind();pkWalletEstimate();try{$pk("pk-pane").scrollIntoView({block:"start",behavior:"smooth"})}catch(e){}});pkBtn()});
    const k=$pk("pw-ack");if(k)k.onchange=()=>{PK_W.ack=k.checked;pkBtn()};
    pkWalletEstimate();
  }
}
function pkWalletReady(){const o=pkWOpt();if(!o)return false;const v=(($pk("pk-txid")||{}).value||"").trim();return PK_W.ack&&o.tx.test(v)}
async function pkSubmitWallet(){
  const o=pkWOpt(),I=pkInfo();if(!o)return pkErr("Choose the coin and network you will pay with.");
  const txid=(($pk("pk-txid")||{}).value||"").trim();
  if(!PK_W.ack)return pkErr("Tick the box to confirm the network and address first.");
  if(!o.tx.test(txid))return pkErr("That doesn't look like a "+o.net+" transaction ID ("+o.txHint+").");
  PK.busy=true;pkBtn();let res;
  try{res=await pkPost(PHR_PAY.endpoints.manual,pkPayload({note:o.asset+" · "+o.net+" · TXID "+txid,asset:o.asset,network:o.net,txid,address:o.addr}))}catch(e){return pkFail()}
  if(!res||!res.ok)return pkFail((res&&res.reason)||"We couldn't submit that.");
  PK.busy=false;pkDone({pending:true,title:"Payment received",sub:"We are waiting for the network to confirm your transfer. Your plan is activated as soon as it is approved.",feats:[],receipt:[["Reference",PK.ref],["Amount","$"+I.price.toFixed(2)],["Paid with",o.asset+" · "+o.net],["TXID",txid.slice(0,10)+"…"+txid.slice(-6)],["Status","Awaiting confirmation"]]});
}
/* ================= CRYPTO FLOW: Concierge → Ticket → Radar ================= */
const PF={step:0,src:null,busy:false,sent:false,logs:[],err:"",more:false};
const PFI={
 bank:'<svg viewBox="0 0 24 24"><path d="M3.5 9.5 12 4l8.5 5.5M5.5 10v7M9.5 10v7M14.5 10v7M18.5 10v7M3.5 20h17M4.5 17h15"/></svg>',
 wallet:'<svg viewBox="0 0 24 24"><path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H18v3M4 7.5V17a2 2 0 0 0 2 2h12.5a1.5 1.5 0 0 0 1.5-1.5v-8A1.5 1.5 0 0 0 18.5 8H6.5A2.5 2.5 0 0 1 4 7.5Z"/><circle cx="16" cy="13.5" r="1.1"/></svg>',
 phone:'<svg viewBox="0 0 24 24"><rect x="7" y="3" width="10" height="18" rx="2.6"/><path d="M10.5 18h3"/></svg>',
 chev:'<svg viewBox="0 0 24 24"><path d="m9.5 6 6 6-6 6"/></svg>',
 back:'<svg viewBox="0 0 24 24"><path d="M15 5.5 8.5 12l6.5 6.5"/></svg>',
 bolt:'<svg viewBox="0 0 24 24"><path d="M13 3 5.5 13.5H11L10 21l7.5-10.5H12z"/></svg>',
 warn:'<svg viewBox="0 0 24 24"><path d="M12 4 3 19.5h18zM12 10v4.5M12 17.2v.1"/></svg>',
 check:'<svg viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7"/></svg>',
 clock:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><path d="M12 8v4.2l2.6 1.6"/></svg>',
 copy:'<svg viewBox="0 0 24 24"><rect x="8.5" y="8.5" width="11" height="11" rx="2.4"/><path d="M15.5 8.5V6.9a2.4 2.4 0 0 0-2.4-2.4H6.9a2.4 2.4 0 0 0-2.4 2.4v6.2a2.4 2.4 0 0 0 2.4 2.4h1.6"/></svg>',
 shield:'<svg viewBox="0 0 24 24"><path d="M12 3.5 5 6.2v5.3c0 4.2 2.8 7.3 7 9 4.2-1.7 7-4.8 7-9V6.2z"/><path d="m9 12 2.2 2.2L15.2 10"/></svg>'
};
const PF_GLYPH={USDT:["₮","#2fd1a3","#0e7a5c"],BTC:["₿","#f7a540","#b8620d"],ETH:["Ξ","#8c9cff","#3d4ab8"]};
const PF_SRC={
 exchange:{ic:"bank",t:"An exchange",s:"Nobitex, Binance, Bybit, OKX…",tag:"Most popular"},
 wallet:{ic:"wallet",t:"My own wallet",s:"Trust Wallet, MetaMask, TronLink…"},
 phone:{ic:"phone",t:"I don't have crypto yet",s:"Show me how to get USDT in a few minutes"}
};
const PF_BEST="usdt-trc20";
function pfGlyph(a,sz){const g=PF_GLYPH[a]||PF_GLYPH.USDT;return `<span class="pf-gl" style="--a:${g[1]};--b:${g[2]};${sz?`width:${sz}px;height:${sz}px`:""}">${g[0]}</span>`}
function pfEl(){let f=$pk("pk-flow");if(!f){f=document.createElement("div");f.id="pk-flow";f.className="pf";$pk("pk").appendChild(f);f.addEventListener("click",pfClick);f.addEventListener("input",pfInput)}return f}
function pkFlowOpen(){
  pfCss();pfStopPoll();Object.assign(PF,{step:0,src:null,busy:false,sent:false,logs:[],err:"",more:false});PK_W.sel=null;PK_W.ack=false;{const _f=$pk("pk-flow");if(_f)_f.classList.remove("show")}
  pfEl().classList.add("show");pfRender();
}
function pkFlowClose(){const f=$pk("pk-flow");if(f)f.classList.remove("show");if(PK.method&&PK.method.type==="wallet"){PK.method=null;document.querySelectorAll("#pk-ms .pk-m").forEach(b=>b.classList.remove("on"));pkBtn()}}
function pfPrice(){const I=pkInfo();return I.price}
function pfTop(){
  const I=pkInfo(),n=I.name;
  return `<div class="pf-top"><button class="pf-ib" data-act="back" aria-label="Back">${PFI.back}</button><div class="pf-ttl">Pay with crypto</div><span class="pf-pill">${pkEsc(n)} · $${I.price.toFixed(2)}</span></div>
  <div class="pf-prog">${[0,1,2,3].map(i=>`<i class="${i<=PF.step?"on":""}"></i>`).join("")}</div>`;
}
function pfRender(){
  const f=pfEl();let body="";
  if(PF.step===0)body=pfStep0();else if(PF.step===1)body=pfStep1();else if(PF.step===2)body=pfStep2();else body=pfStep3();
  f.innerHTML=pfTop()+`<div class="pf-body" id="pf-body">${body}</div>`;
  const b=f.querySelector(".pf-body");b.scrollTop=0;
  if(PF.step===2){const o=pkWOpt();const a=$pk("pk-addr");drawQR(o.addr);pkWalletEstimate();pfBtn()}
  if(PF.step===3)pfRadarTick();
}
function pfStep0(){
  return `<h2 class="pf-h">Where are you <em>paying from?</em></h2><p class="pf-s">We'll pick the cheapest, safest route for you.</p>
  <div class="pf-cards">${Object.entries(PF_SRC).map(([k,v],i)=>`<button class="pf-c" data-act="src" data-v="${k}" style="--i:${i}"><span class="pf-ic">${PFI[v.ic]}</span><span class="pf-tx"><b>${v.t}</b><small>${v.s}</small></span>${v.tag?`<span class="pf-tag">${v.tag}</span>`:""}<span class="pf-ch">${PFI.chev}</span></button>`).join("")}</div>
  <div class="pf-note">${PFI.shield}<span>Funds go straight to our wallet. We never ask for private keys or seed phrases.</span></div>`;
}
function pfOptCard(w,i){
  const best=w.id===PF_BEST&&PF.src!=="wallet"||(w.id===PF_BEST&&PF.src==="wallet");
  return `<button class="pf-c" data-act="opt" data-v="${w.id}" style="--i:${i}">${pfGlyph(w.asset)}<span class="pf-tx"><b>${pkEsc(w.asset)}</b><small>${pkEsc(w.net)}</small></span>${best?`<span class="pf-tag">Low fee</span>`:""}<span class="pf-mt"><small>Min</small><b>${pkEsc(w.min.replace(/ [A-Z]+$/,""))}</b></span><span class="pf-ch">${PFI.chev}</span></button>`;
}
function pfStep1(){
  const I=pkInfo(),opts=PHR_PAY.wallets.slice().sort((a,b)=>(b.id===PF_BEST)-(a.id===PF_BEST));
  const guide=PF.src==="phone"?`<div class="pf-guide"><div class="pf-gh">Get USDT in 3 steps</div><ol><li>Install an exchange app such as Nobitex and verify your account.</li><li>Buy about <b>${(I.price+2).toFixed(0)} USDT</b>. The extra covers the withdrawal fee.</li><li>Withdraw on the <b>TRC20</b> network to the address on the next screen.</li></ol></div>`:"";
  const head=PF.src==="exchange"?["Best route from an exchange","USDT on TRC20 is usually the cheapest to withdraw."]:PF.src==="phone"?["Then pick the network","Choose USDT · Tron (TRC20) to follow the steps above."]:["Choose coin and network","Only valid networks for each coin are listed."];
  return `<h2 class="pf-h">${head[0]}</h2><p class="pf-s">${head[1]}</p>${guide}
  <div class="pf-cards">${opts.map(pfOptCard).join("")}
  <button class="pf-c pf-auto" data-act="auto" style="--i:${opts.length}"><span class="pf-ic">${PFI.bolt}</span><span class="pf-tx"><b>USDT · BEP20</b><small>Instant · verified automatically</small></span><span class="pf-tag pf-tag2">Automatic</span><span class="pf-ch">${PFI.chev}</span></button></div>`;
}
function pfStep2(){
  const o=pkWOpt(),I=pkInfo();
  const first=o.notes.slice(0,2),rest=o.notes.slice(2);
  const li=n=>{const k=n.indexOf(". ");return `<li>${k>0&&k<110?`<b>${pkEsc(n.slice(0,k+1))}</b>${pkEsc(n.slice(k+1))}`:pkEsc(n)}</li>`};
  return `<div class="pf-tk"><div class="pf-tkh"><div><small>PHRAORTES · ${pkEsc(I.name.toUpperCase())}</small><b>Pay in ${pkEsc(o.asset)}</b></div><div class="pf-tot"><small>TOTAL</small><b>$${I.price.toFixed(2)}</b></div></div>
  <div class="pf-tkm"><div class="pf-qr"><canvas id="pk-qr" width="132" height="132"></canvas></div>
   <div class="pf-kv"><small>NETWORK</small><b>${pkEsc(o.net)}</b><small>MINIMUM</small><b>${pkEsc(o.min)}</b><small>SEND</small><b id="pf-amt">${o.stable?I.price.toFixed(2)+" USDT":"…"}</b></div></div>
  <div class="pf-perf"><i></i><u></u><i></i></div>
  <div class="pf-tkb"><small class="pf-al">DEPOSIT ADDRESS</small><div class="pf-ad"><input id="pk-addr" readonly value="${pkEsc(o.addr)}"><button class="pf-cp" data-act="copy">${PFI.copy}<span>Copy</span></button></div>
  <div class="pf-wn"><span class="pf-wi">${PFI.warn}</span><ul>${first.map(li).join("")}${PF.more?rest.map(li).join(""):""}</ul></div>
  ${rest.length?`<button class="pf-more" data-act="more">${PF.more?"Show less":"More tips ("+rest.length+")"}</button>`:""}
  ${o.stable?"":`<div class="pf-est" id="pw-est">Loading the live rate…</div>`}</div></div>
  <label class="pf-ack"><input type="checkbox" id="pw-ack"${PK_W.ack?" checked":""}><span>I'll send <b>${pkEsc(o.asset)}</b> on <b>${pkEsc(o.net)}</b> only and I checked the address.</span></label>
  <div class="pf-f"><span class="pk-f">Transaction ID (TXID)</span><input class="pk-in" id="pk-txid" placeholder="${pkEsc(o.txHint)}" autocomplete="off" autocapitalize="off" spellcheck="false"></div>
  <div class="pk-err pf-err" id="pf-err" role="alert">${pkEsc(PF.err)}</div>
  <div class="pf-bar"><button class="pf-btn" id="pf-btn" data-act="send" disabled>I've sent it</button></div>`;
}
function pfStep3(){
  const o=pkWOpt(),I=pkInfo(),need=PF.need||0,conf=Math.min(PF.conf||0,need||PF.conf||0);
  if(PF.fail)return `<div class="pf-rd"><div class="pf-ring"><svg viewBox="0 0 300 300"><circle class="r0" cx="150" cy="150" r="136"/><circle class="r2" cx="150" cy="150" r="108"/></svg><div class="pf-core pf-bad">${PFI.warn}</div></div>
  <h2 class="pf-h pf-c3">We couldn't match it</h2><p class="pf-s pf-c3" dir="auto">${pkEsc(PF.fail)}</p>
  <div class="pf-bar pf-two"><button class="pf-btn pf-ghost" data-act="copyref">${PFI.copy}<span>${pkEsc(PK.ref)}</span></button><button class="pf-btn" data-act="retry">Try again</button></div></div>`;
  const seen=PF.seen;
  const title=!PF.sent?"Sending…":!seen?"Looking for your transfer":"Confirming on the network";
  const sub=!PF.sent?"One moment.":!seen?"Waiting for the network to see your transaction. This can take a minute.":`${conf} of ${need} confirmations. Your plan activates by itself.`;
  const core=!PF.sent?'<div class="pf-spin"></div>':seen&&need?`<div class="pf-cn"><b>${conf}</b><i>/${need}</i></div>`:PFI.clock;
  const rows=[["Submitted",PF.sent?"ok":"act",(PF.logs[0]||{}).t||""],["Network confirming",PF.sent?"act":"",seen&&need?conf+" / "+need+" confirmations":(o.conf||"Waiting to be seen")],["Approved and active","",pkEsc(I.name)+" unlocks"]];
  return `<div class="pf-rd"><div class="pf-ring"><svg viewBox="0 0 300 300"><circle class="r0" cx="150" cy="150" r="136"/><circle class="r1${PF.sent&&!seen?" slow":""}" cx="150" cy="150" r="136"/><circle class="r2" cx="150" cy="150" r="108"/></svg><div class="pf-core">${core}</div></div>
  <h2 class="pf-h pf-c3">${title}</h2><p class="pf-s pf-c3">${sub}</p>
  <div class="pf-st">${rows.map(r=>`<div class="pf-r ${r[1]}"><i>${r[1]==="ok"?PFI.check:""}</i><div><b>${r[0]}</b><small>${r[2]}</small></div></div>`).join("")}</div>
  <div class="pf-lg">${PF.logs.map(l=>`<div><b>${l.t}</b> ${pkEsc(l.m)}</div>`).join("")}</div>
  <div class="pf-bar pf-two"><button class="pf-btn pf-ghost" data-act="copyref">${PFI.copy}<span>${pkEsc(PK.ref)}</span></button><button class="pf-btn" data-act="check"${PF.polling?" disabled":""}>${PF.polling?"Checking…":"Check now"}</button></div>
  <button class="pf-later" data-act="done">Close · I'll finish later. We'll keep checking.</button></div>`;
}
function pfRadarTick(){}
function pfBtn(){
  const b=$pk("pf-btn");if(!b||PF.step!==2)return;
  b.disabled=!pkWalletReady();b.classList.toggle("load",PF.busy);
  const o=pkWOpt(),v=(($pk("pk-txid")||{}).value||"").trim();
  b.textContent=PF.busy?"Sending…":!PK_W.ack?"Tick the box above first":!(o&&o.tx.test(v))?"Paste your TXID ("+(o?o.txHint:"")+")":"I've sent it · $"+pfPrice().toFixed(2);
}
function pfInput(e){
  if(PF.step!==2)return;
  if(e.target.id==="pw-ack"){PK_W.ack=e.target.checked}
  const o=pkWOpt(),i=$pk("pk-txid");if(i&&o){const v=i.value.trim();i.classList.toggle("good",o.tx.test(v));i.classList.toggle("bad",v.length>=64&&!o.tx.test(v))}
  pfBtn();
}
function pfNow(){return new Date().toLocaleTimeString("en-GB",{hour12:false})}
function pfLog(m){PF.logs.push({t:pfNow(),m});if(PF.logs.length>6)PF.logs.shift()}
function pfSave(extra){try{const k="phr_pay_cx";if(extra===null){localStorage.removeItem(k);return}const o=pkWOpt();localStorage.setItem(k,JSON.stringify(Object.assign({ref:PK.ref,opt:o&&o.id,txid:PF.txid,key:PK.key,topup:PK.topup,an:!!isAnnual,ts:PF.ts||Date.now()},extra||{})))}catch(e){}}
function pfStopPoll(){if(PF.timer){clearInterval(PF.timer);PF.timer=null}}
function pfPayload(){const o=pkWOpt();return pkPayload({opt:o.id,txid:PF.txid,asset:o.asset,network:o.net,address:o.addr})}
function pfFinish(res){ // verified on-chain → licence / slots, then the normal success screen
  pfStopPoll();PF.polling=false;pfSave(null);
  const f=$pk("pk-flow");if(f)f.classList.remove("show");
  PK.busy=false;pkComplete(res,PF.txid.slice(0,12)+"…");
}
function pfApply(res,quiet){ // returns true when the flow is finished
  if(!res||!res.ok){pfStopPoll();PF.fail=(res&&res.reason)||"We couldn't verify that transfer.";pfSave(null);if(PF.step===3)pfRender();return true}
  if(res.token||res.slots){pfFinish(res);return true}
  if(res.pending){
    const seen=!!res.seen,conf=res.confirmations||0;
    const changed=seen!==PF.seen||conf!==PF.conf;
    if(seen&&!PF.seen)pfLog("transfer seen on the network");
    if(changed&&seen)pfLog(conf+" / "+(res.required||PF.need)+" confirmations");
    PF.seen=seen;PF.conf=conf;PF.need=res.required||PF.need;
    if(!quiet&&PF.step===3)pfRender();
  }
  return false;
}
async function pfPoll(manual){
  if(PF.polling||PF.step!==3&&!manual)return;
  PF.polling=true;if(manual&&PF.step===3)pfRender();
  let res=null;
  try{res=await pkPost(PHR_PAY.endpoints.status,pfPayload(),25000)}catch(e){res={ok:true,pending:true,seen:PF.seen,confirmations:PF.conf,required:PF.need}}
  PF.polling=false;
  if(!$pk("pk-flow")||!$pk("pk-flow").classList.contains("show")){return}
  if(!pfApply(res,false)&&manual&&PF.step===3)pfRender();
  if(Date.now()-PF.ts>45*60*1000)pfStopPoll();
}
async function pfSend(){
  const o=pkWOpt();if(!o||PF.busy)return;
  const txid=(($pk("pk-txid")||{}).value||"").trim();
  PF.err="";PF.busy=true;pfBtn();pkHap("double");pfStopPoll();
  Object.assign(PF,{txid,ts:Date.now(),seen:false,conf:0,need:0,fail:"",polling:false,step:3,sent:false,logs:[]});pfRender();
  let res;
  try{res=await pkPost(PHR_PAY.endpoints.manual,pfPayload(),25000)}catch(e){res=null}
  PF.busy=false;
  if(!res||(!res.ok&&!/already used|valid transaction|did not|below the price|failed/i.test(res.reason||""))){PF.step=2;PF.err=(res&&res.reason)||"Couldn't reach the server. Check your connection and try again.";pfRender();const t=$pk("pk-txid");if(t)t.value=txid;const k=$pk("pw-ack");if(k)k.checked=true;pfBtn();pkHap("error");return}
  PF.sent=true;pfLog("TXID "+txid.slice(0,10)+"…"+txid.slice(-6)+" received");pfLog(o.asset+" · "+o.net+" · $"+pfPrice().toFixed(2));
  pfSave();
  if(!res.ok){PF.fail=res.reason;pfSave(null);pkHap("error");pfRender();return}
  pkHap("success");
  if(res.token||res.slots){pfRender();return pfFinish(res)}
  pfApply(res,true);pfRender();
  PF.timer=setInterval(()=>pfPoll(false),12000);
}
function pfClick(e){
  const t=e.target.closest("[data-act]");if(!t)return;const a=t.dataset.act,v=t.dataset.v;
  if(a==="back"){if(PF.busy)return;pkHap("light");if(PF.step===0)return pkFlowClose();if(PF.step===3&&PF.sent&&!PF.fail)return;PF.step=Math.max(0,PF.step-1);if(PF.step===1)PK_W.ack=false;PF.err="";pfRender();return}
  if(a==="src"){pkHap("light");PF.src=v;PF.step=1;pfRender();return}
  if(a==="opt"){pkHap("light");PK_W.sel=v;PK_W.ack=false;PF.step=2;PF.more=false;pfRender();return}
  if(a==="auto"){pkHap("light");pkFlowClose();pkSelect("usdt");return}
  if(a==="copy"){const i=$pk("pk-addr");if(i)pkCopy(Object.assign(t,{dataset:{copy:"pk-addr"}}));return}
  if(a==="more"){PF.more=!PF.more;const keep={a:PK_W.ack,v:(($pk("pk-txid")||{}).value||"")};pfRender();const k=$pk("pw-ack");if(k)k.checked=keep.a;const x=$pk("pk-txid");if(x)x.value=keep.v;pfBtn();return}
  if(a==="send")return pfSend();
  if(a==="copyref"){pkCopy(Object.assign(t,{dataset:{copyText:PK.ref}}));return}
  if(a==="check"){pkHap("light");pfPoll(true);return}
  if(a==="retry"){PF.fail="";PF.step=2;PF.err="";PK_W.ack=false;pfRender();return}
  if(a==="done"){closePayment();return}
}
let _pfCss=false;
function pfCss(){if(_pfCss)return;_pfCss=true;const st=document.createElement("style");st.textContent=`
.pf{position:absolute;inset:0;z-index:6;display:none;flex-direction:column;border-radius:inherit;color:#f3eee4;font-family:'Space Grotesk','Vazirmatn',sans-serif;background:radial-gradient(120% 55% at 50% -8%,color-mix(in srgb,var(--pc) 26%,transparent),transparent 62%),linear-gradient(180deg,#1a130f,#0c0907)}
.pf.show{display:flex;animation:pfIn .4s cubic-bezier(.2,.9,.3,1)}@keyframes pfIn{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
.pf svg{fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
.pf-top{display:flex;align-items:center;gap:12px;padding:16px 16px 10px}
.pf-ib{width:40px;height:40px;border-radius:14px;border:.5px solid rgba(255,255,255,.16);background:rgba(255,255,255,.06);color:#fff;display:grid;place-items:center;cursor:pointer;flex:none}.pf-ib svg{width:20px;height:20px}
.pf-ttl{font:400 20px Georgia,'Times New Roman',serif;flex:1}
.pf-pill{font:700 10px 'Space Mono',monospace;letter-spacing:.1em;color:var(--pc);border:.5px solid color-mix(in srgb,var(--pc) 55%,transparent);padding:6px 10px;border-radius:99px;white-space:nowrap;background:color-mix(in srgb,var(--pc) 8%,transparent)}
.pf-prog{display:flex;gap:6px;padding:0 18px 4px}.pf-prog i{flex:1;height:3px;border-radius:3px;background:rgba(255,255,255,.14);transition:background .4s}.pf-prog i.on{background:var(--pc)}
.pf-body>*{flex-shrink:0}.pf-body{flex:1;overflow-y:auto;padding:14px 16px 24px;display:flex;flex-direction:column;gap:12px;-webkit-overflow-scrolling:touch}
.pf-h{font:400 28px/1.12 Georgia,'Times New Roman',serif;margin:10px 2px 0}.pf-h em{color:var(--pc)}
.pf-s{margin:-4px 2px 6px;font-size:13.5px;opacity:.6}
.pf-cards{display:flex;flex-direction:column;gap:10px}
.pf-c{position:relative;display:flex;align-items:center;gap:14px;width:100%;padding:14px 14px 14px 14px;border-radius:22px;border:.5px solid rgba(255,255,255,.13);background:linear-gradient(180deg,rgba(255,255,255,.075),rgba(255,255,255,.025));box-shadow:inset 0 1px 0 rgba(255,255,255,.07),0 8px 24px -14px rgba(0,0,0,.7);color:inherit;font:inherit;text-align:left;cursor:pointer;opacity:0;animation:pfUp .5s cubic-bezier(.2,.9,.3,1) forwards;animation-delay:calc(var(--i)*70ms);transition:border-color .25s,transform .2s,background .25s}
@keyframes pfUp{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
.pf-c:active{transform:scale(.985);border-color:color-mix(in srgb,var(--pc) 65%,transparent)}
.pf-ic{flex:none;width:50px;height:50px;border-radius:16px;display:grid;place-items:center;color:var(--pc);background:radial-gradient(120% 120% at 20% 10%,color-mix(in srgb,var(--pc) 26%,transparent),color-mix(in srgb,var(--pc) 6%,transparent));border:.5px solid color-mix(in srgb,var(--pc) 40%,transparent);box-shadow:inset 0 1px 0 rgba(255,255,255,.12)}.pf-ic svg{width:24px;height:24px}
.pf-gl{flex:none;width:50px;height:50px;border-radius:50%;display:grid;place-items:center;font:700 22px 'Space Grotesk',sans-serif;color:#fff;background:radial-gradient(circle at 30% 25%,var(--a),var(--b));box-shadow:inset 0 1px 0 rgba(255,255,255,.35),0 6px 16px -6px var(--b)}
.pf-tx{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}.pf-tx b{font-size:16.5px;font-weight:600;letter-spacing:.1px}.pf-tx small{font-size:12.5px;opacity:.58;line-height:1.35}
.pf-tag{position:absolute;top:10px;right:42px;font:700 9px 'Space Mono',monospace;letter-spacing:.1em;text-transform:uppercase;color:var(--pc);padding:3px 7px;border-radius:7px;background:color-mix(in srgb,var(--pc) 12%,transparent);border:.5px solid color-mix(in srgb,var(--pc) 40%,transparent)}
.pf-tag2{color:#fff;background:rgba(255,255,255,.1);border-color:rgba(255,255,255,.22)}
.pf-mt{text-align:right;display:flex;flex-direction:column;margin-top:8px}.pf-mt small{font:600 9px 'Space Mono',monospace;letter-spacing:.1em;opacity:.4;text-transform:uppercase}.pf-mt b{font:600 12.5px 'Space Mono',monospace}
.pf-ch{flex:none;width:18px;opacity:.35}.pf-ch svg{width:18px;height:18px}
.pf-auto{border-style:dashed;background:rgba(255,255,255,.03)}
.pf-note{display:flex;gap:10px;font-size:12.5px;line-height:1.5;color:rgba(243,238,228,.58);padding:6px 4px}.pf-note svg{flex:none;width:18px;height:18px;color:var(--pc);margin-top:1px}
.pf-guide{padding:14px 16px;border-radius:20px;border:.5px solid color-mix(in srgb,var(--pc) 40%,transparent);background:color-mix(in srgb,var(--pc) 8%,transparent)}.pf-gh{font:700 10px 'Space Mono',monospace;letter-spacing:.14em;color:var(--pc);text-transform:uppercase;margin-bottom:6px}.pf-guide ol{margin:0;padding-inline-start:18px;font-size:13px;line-height:1.55;color:rgba(243,238,228,.82)}.pf-guide li{margin:4px 0}
.pf-tk{border-radius:26px;color:#2a1d0c;background:linear-gradient(165deg,#f8efd9,#e8d6a9);position:relative;overflow:hidden;box-shadow:0 24px 40px -22px #000,inset 0 1px 0 #fff8}
.pf-tkh{display:flex;justify-content:space-between;padding:18px 20px 8px}.pf-tkh small,.pf-kv small,.pf-al{display:block;font:700 9px 'Space Mono',monospace;letter-spacing:.16em;opacity:.5}.pf-tkh b{font:400 23px Georgia,serif}.pf-tot{text-align:right}
.pf-tkm{display:flex;gap:16px;align-items:center;padding:6px 20px 16px}
.pf-qr{flex:none;padding:8px;border-radius:16px;background:#fff;box-shadow:0 8px 20px -10px #0006}.pf-qr canvas{display:block;width:132px;height:132px}
.pf-kv b{display:block;font-size:15px;font-weight:700;margin-bottom:9px}
.pf-perf{position:relative;height:22px;display:flex;align-items:center}.pf-perf u{flex:1;border-top:2px dashed rgba(42,29,12,.28)}.pf-perf i{width:24px;height:24px;border-radius:50%;background:#150f0a;margin:0 -12px;flex:none}
.pf-tkb{padding:6px 20px 18px}
.pf-ad{display:flex;gap:8px;margin:6px 0 12px}.pf-ad input{flex:1;min-width:0;height:46px;border-radius:13px;border:0;background:rgba(42,29,12,.08);padding:0 12px;color:#2a1d0c;font:12px 'Space Mono',monospace}
.pf-cp{flex:none;display:flex;align-items:center;gap:6px;padding:0 14px;border-radius:13px;border:0;background:#2a1d0c;color:#f8efd9;font:600 13px 'Space Grotesk',sans-serif;cursor:pointer}.pf-cp svg{width:16px;height:16px}
.pf-wn{display:flex;gap:10px;padding:12px 12px;border-radius:14px;background:rgba(172,38,26,.09);border:.5px solid rgba(172,38,26,.25)}.pf-wi{flex:none;color:#a4261a}.pf-wi svg{width:18px;height:18px}
.pf-wn ul{margin:0;padding-inline-start:16px;font-size:12.5px;line-height:1.5}.pf-wn li{margin:3px 0}.pf-wn b{color:#8f1f14}
.pf-more{margin-top:8px;background:none;border:0;color:#6b4d16;font:600 12.5px 'Space Grotesk',sans-serif;padding:4px 0;cursor:pointer;text-decoration:underline}
.pf-est{margin-top:10px;font-size:12.5px;line-height:1.5;color:#4a3513}
.pf-ack{display:flex;gap:10px;align-items:flex-start;font-size:13px;line-height:1.5;color:rgba(243,238,228,.82);cursor:pointer;padding:2px 4px}.pf-ack input{flex:none;width:22px;height:22px;accent-color:var(--pc);margin-top:0}
.pf-f{display:block}.pf-err{margin:0}
.pf-bar{position:sticky;bottom:-24px;margin:6px -16px -24px;padding:12px 16px 20px;background:linear-gradient(180deg,transparent,#0c0907 40%);display:flex;gap:10px}
.pf-btn{flex:1;height:54px;border-radius:18px;border:0;font:700 16px 'Space Grotesk',sans-serif;cursor:pointer;color:#0c0907;background:linear-gradient(180deg,color-mix(in srgb,var(--pc) 70%,#fff),var(--pc));box-shadow:0 12px 28px -12px var(--pc);display:flex;align-items:center;justify-content:center;gap:8px;transition:opacity .25s,transform .15s}
.pf-btn:active{transform:scale(.98)}.pf-btn:disabled{opacity:.35;box-shadow:none}.pf-btn[data-act=check]:disabled{opacity:.6}.pf-ghost{background:rgba(255,255,255,.07);color:#f3eee4;box-shadow:none;border:.5px solid rgba(255,255,255,.18);font:600 11.5px 'Space Mono',monospace;flex:1.15}.pf-ghost svg{width:16px;height:16px;flex:none}.pf-ghost span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pf-rd{display:flex;flex-direction:column;gap:12px;align-items:stretch}
.pf-ring{position:relative;width:210px;height:210px;margin:6px auto 0}.pf-ring>svg{position:absolute;inset:0;width:100%;height:100%;stroke-width:3}
.pf-ring .r0{stroke:rgba(255,255,255,.1);stroke-width:2}.pf-ring .r1{stroke:var(--pc);stroke-dasharray:300 560;transform-origin:150px 150px;animation:pfRot 2.6s linear infinite;filter:drop-shadow(0 0 8px var(--pc))}.pf-ring .r1.slow{animation-duration:7s}
.pf-ring .r2{stroke:color-mix(in srgb,var(--pc) 35%,transparent);stroke-width:1.4;stroke-dasharray:2 9;transform-origin:150px 150px;animation:pfRot 30s linear infinite reverse}
@keyframes pfRot{to{transform:rotate(360deg)}}
.pf-core{position:absolute;inset:48px;border-radius:50%;display:grid;place-items:center;color:var(--pc);background:radial-gradient(circle at 30% 25%,color-mix(in srgb,var(--pc) 30%,transparent),color-mix(in srgb,var(--pc) 6%,transparent));border:.5px solid color-mix(in srgb,var(--pc) 45%,transparent);box-shadow:0 0 50px -8px var(--pc)}.pf-core svg{width:46px;height:46px}
.pf-spin{width:34px;height:34px;border-radius:50%;border:3px solid rgba(255,255,255,.18);border-top-color:var(--pc);animation:pfRot .8s linear infinite}
.pf-c3{text-align:center;margin-top:2px}.pf-rd .pf-h{font-size:25px}
.pf-st{display:flex;flex-direction:column;border-radius:20px;border:.5px solid rgba(255,255,255,.12);background:rgba(255,255,255,.04);padding:6px 14px}
.pf-r{display:flex;gap:12px;align-items:center;padding:11px 0;border-top:.5px solid rgba(255,255,255,.08);opacity:.45}.pf-r:first-child{border-top:0}
.pf-r i{flex:none;width:24px;height:24px;border-radius:50%;border:1.5px solid rgba(255,255,255,.3);display:grid;place-items:center}.pf-r i svg{width:14px;height:14px}
.pf-r b{display:block;font-size:14px}.pf-r small{font-size:12px;opacity:.6}
.pf-r.ok{opacity:1}.pf-r.ok i{background:var(--pc);border-color:var(--pc);color:#0c0907}
.pf-r.act{opacity:1}.pf-r.act i{border-color:var(--pc);animation:pfPulse 1.6s ease-in-out infinite}
@keyframes pfPulse{50%{box-shadow:0 0 0 6px color-mix(in srgb,var(--pc) 0%,transparent),0 0 14px var(--pc)}}
.pf-lg{font:11.5px/1.9 'Space Mono',monospace;opacity:.7;padding:0 4px}.pf-lg b{color:var(--pc);font-weight:600}
.pf-two{gap:10px}.pf-cn{font:300 44px 'Space Grotesk',sans-serif;line-height:1;color:#fff}.pf-cn i{font-style:normal;font-size:20px;opacity:.5}.pf-bad{color:#ff8a6b;border-color:rgba(255,138,107,.5);background:radial-gradient(circle at 30% 25%,rgba(255,138,107,.25),rgba(255,138,107,.05));box-shadow:0 0 50px -8px #ff8a6b}.pf-later{background:none;border:0;color:rgba(243,238,228,.55);font:13px 'Space Grotesk',sans-serif;padding:6px;cursor:pointer;text-align:center}
@media(prefers-reduced-motion:reduce){.pf-ring .r1,.pf-ring .r2,.pf-spin{animation:none}.pf-c{animation:none;opacity:1}}`;document.head.appendChild(st)}


const PLAN_PRICE_DATA={
  Plus:{monthly:14.99,annual:10.49,annualTotal:125.88},
  Pro:{monthly:49.99,annual:34.99,annualTotal:419.88},
  Max:{monthly:119.99,annual:83.99,annualTotal:1007.88}
};
const PLAN_NAME_KEY={Plus:"starter",Pro:"pro",Max:"ultimate",Satrap:"starter",Immortal:"pro",Shahanshah:"ultimate"};
const PLAN_KEY_NAME={starter:"Plus",pro:"Pro",ultimate:"Max"};
const PLAN_COLOR={starter:"#3FD0C9",pro:"#3FE0A0",ultimate:"#E8C468"};
const TOPUP_PACKS={
  slots50:{label:"+50 Extra Slots",price:2.99,slots:50},
  slots200:{label:"+200 Extra Slots",price:8.99,slots:200}
};
const PLAN_FEATURES={
  starter:["Live web search with cited sources","Reads photos, links and documents","Intellect: deep reasoning and research","100 premium requests every month"],
  pro:["Apex: engineering-grade reasoning","Workspace, canvas and PDF export","Deep Research with sourced reports","350 premium requests every month"],
  ultimate:["Sovereign: our most capable engine","Aura live voice, five personalities","Unlimited custom assistants","Unlimited premium requests"]
};
const TXID_PATTERN=/^0x[a-fA-F0-9]{64}$/;   // UX fast-fail only; the server enforces the same pattern
let pendingTopupKey=null;

/* ---------------- state ---------------- */
const PK={built:false,key:null,topup:null,color:"#E8C468",method:null,stage:"idle",ref:"",busy:false,timers:[],price:0};
const $pk=id=>document.getElementById(id);
const pkEsc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const pkHap=t=>{try{haptic(t||"light")}catch(e){}};
const pkIcon={
  coin:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.5h3.8a1.7 1.7 0 0 1 0 3.4H10m0 0h3.6a1.8 1.8 0 0 1 0 3.6H9.5M12 7v2M12 16.5v2"/></svg>',
  card:'<svg viewBox="0 0 24 24"><rect x="2.5" y="5" width="19" height="14" rx="3"/><path d="M2.5 10h19M6.5 15h4"/></svg>',
  gate:'<svg viewBox="0 0 24 24"><path d="M3 10l9-6 9 6M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18"/></svg>',
  pp:'<svg viewBox="0 0 24 24"><path d="M7 20l1.6-11.2A1.5 1.5 0 0 1 10.1 7.5h4.4a3.6 3.6 0 0 1 0 7.2h-2.8"/><path d="M5 17l1.4-10A1.5 1.5 0 0 1 7.9 5.7h4.6"/></svg>',
  bank:'<svg viewBox="0 0 24 24"><path d="M4 9h16M5 9v9m4-9v9m6-9v9m4-9v9M3 20h18M12 3l9 4.5H3z"/></svg>',
  lock:'<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="9" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
  back:'<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
  x:'<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  copy:'<svg viewBox="0 0 24 24"><rect x="9" y="9" width="12" height="12" rx="2.5"/><path d="M5 15H4.5A1.5 1.5 0 0 1 3 13.5v-9A1.5 1.5 0 0 1 4.5 3h9A1.5 1.5 0 0 1 15 4.5V5"/></svg>',
  ext:'<svg viewBox="0 0 24 24"><path d="M7 17L17 7M8 7h9v9"/></svg>',
  bolt:'<svg viewBox="0 0 24 24"><path d="M13 3L5 13.5h6L10 21l8-10.5h-6z"/></svg>'
};

/* ---------------- styles ---------------- */
(function(){const st=document.createElement("style");st.id="pk-css";st.textContent=`
#payment-overlay{position:fixed;inset:0;z-index:29000;display:none;align-items:flex-end;justify-content:center;background:rgba(5,3,2,0);-webkit-backdrop-filter:none;backdrop-filter:none;transition:background .4s}
#payment-overlay.show{display:flex}#payment-overlay.in{background:rgba(5,3,2,.62)}
.pk{--pc:#E8C468;width:100%;max-width:480px;max-height:94vh;max-height:94dvh;display:flex;flex-direction:column;position:relative;overflow:hidden;color:#f3eee4;font-family:'Space Grotesk','Vazirmatn',sans-serif;border-radius:30px 30px 0 0;background:radial-gradient(120% 60% at 50% -10%,color-mix(in srgb,var(--pc) 28%,transparent),transparent 60%),linear-gradient(180deg,rgba(26,19,15,.97),rgba(12,9,7,.99));border:.5px solid color-mix(in srgb,var(--pc) 45%,transparent);border-bottom:0;box-shadow:0 -24px 70px rgba(0,0,0,.65),inset 0 1px 0 rgba(255,255,255,.18);transform:translateY(105%);transition:transform .6s cubic-bezier(.2,1.1,.3,1)}
#payment-overlay.in .pk{transform:none}
@media(min-width:640px){#payment-overlay{align-items:center}.pk{border-radius:30px;border-bottom:.5px solid color-mix(in srgb,var(--pc) 45%,transparent);transform:translateY(40px) scale(.96);opacity:0;transition:transform .5s cubic-bezier(.2,1.1,.3,1),opacity .35s}#payment-overlay.in .pk{opacity:1}}
.pk *{box-sizing:border-box}.pk svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.pk-grip{width:38px;height:4px;border-radius:2px;background:rgba(255,255,255,.22);margin:9px auto 0;flex:none}
.pk-top{display:flex;align-items:center;gap:10px;padding:10px 16px 6px;flex:none}
.pk-ib{width:38px;height:38px;border-radius:50%;border:.5px solid rgba(255,255,255,.16);background:rgba(255,255,255,.07);color:#fff;display:grid;place-items:center;cursor:pointer;flex:none;transition:transform .3s cubic-bezier(.3,1.35,.5,1)}.pk-ib:active{transform:scale(.9)}
.pk-title{flex:1;font:400 20px Georgia,serif;letter-spacing:.005em}
.pk-sec{display:flex;align-items:center;gap:6px;font:700 10px 'Space Mono',monospace;letter-spacing:.12em;color:#7be0a6;padding:6px 10px;border-radius:12px;background:rgba(80,200,130,.1);border:.5px solid rgba(80,200,130,.3)}.pk-sec svg{width:13px;height:13px}
.pk-scroll{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:4px 16px 14px;scrollbar-width:none}.pk-scroll::-webkit-scrollbar{display:none}
.pk-sum{position:relative;margin-top:6px;padding:18px;border-radius:26px;overflow:hidden;background:linear-gradient(160deg,rgba(255,255,255,.11),rgba(255,255,255,.03));border:.5px solid color-mix(in srgb,var(--pc) 40%,transparent);box-shadow:inset 0 1px 0 rgba(255,255,255,.2)}
.pk-sum-row{display:flex;align-items:center;gap:14px}
.pk-orb{flex:none;width:54px;height:54px;border-radius:50%;display:grid;place-items:center;color:#1a1206;background:radial-gradient(circle at 35% 28%,#fff9,var(--pc) 48%,color-mix(in srgb,var(--pc) 40%,#000));box-shadow:0 0 30px color-mix(in srgb,var(--pc) 55%,transparent);animation:pkBreath 4s ease-in-out infinite}.pk-orb svg{width:24px;height:24px}
@keyframes pkBreath{50%{transform:scale(1.07)}}
.pk-nm small{display:block;font:700 10px 'Space Mono',monospace;letter-spacing:.18em;color:var(--pc);text-transform:uppercase}.pk-nm b{font:400 26px Georgia,serif;display:block;margin-top:2px}
.pk-pr{margin-left:auto;text-align:right}.pk-pr b{font:400 32px Georgia,serif;display:block;line-height:1}.pk-pr span{font-size:12px;opacity:.55}
.pk-seg{position:relative;display:grid;grid-template-columns:1fr 1fr;margin-top:16px;padding:3px;border-radius:16px;background:rgba(255,255,255,.07);border:.5px solid rgba(255,255,255,.1)}
.pk-seg i{position:absolute;top:3px;bottom:3px;left:3px;width:calc(50% - 3px);border-radius:13px;background:linear-gradient(180deg,rgba(255,255,255,.24),rgba(255,255,255,.1));box-shadow:inset 0 1px 0 rgba(255,255,255,.3);transition:transform .45s cubic-bezier(.3,1.25,.5,1)}.pk-seg.an i{transform:translateX(100%)}
.pk-seg button{position:relative;z-index:1;height:38px;border:0;background:none;color:rgba(255,255,255,.65);font:600 13px 'Space Grotesk',sans-serif;cursor:pointer;transition:color .25s;display:flex;align-items:center;justify-content:center;gap:6px}.pk-seg button.on{color:#fff}.pk-seg em{font:700 9px 'Space Mono',monospace;font-style:normal;letter-spacing:.06em;padding:2px 6px;border-radius:8px;background:var(--pc);color:#10100c}
.pk-note{margin:12px 2px 0;font-size:12.5px;line-height:1.5;color:rgba(243,238,228,.55)}.pk-note b{color:var(--pc);font-weight:600}
.pk-lab{margin:20px 4px 10px;font:700 10.5px 'Space Mono',monospace;letter-spacing:.2em;color:rgba(243,238,228,.45);text-transform:uppercase}
.pk-ms{display:grid;grid-template-columns:1fr 1fr;gap:9px}
.pk-m{position:relative;text-align:left;padding:14px 14px 13px;border-radius:20px;border:.5px solid rgba(255,255,255,.12);background:linear-gradient(160deg,rgba(255,255,255,.08),rgba(255,255,255,.02));color:#fff;cursor:pointer;font-family:inherit;transition:transform .35s cubic-bezier(.3,1.35,.5,1),border-color .3s,background .3s,box-shadow .3s}
.pk-m:active{transform:scale(.97)}.pk-m svg{width:22px;height:22px;color:var(--pc);margin-bottom:10px;display:block}.pk-m b{display:block;font-size:15px;font-weight:600}.pk-m small{display:block;margin-top:3px;font-size:11px;line-height:1.35;color:rgba(243,238,228,.5)}
.pk-m.on{border-color:var(--pc);background:linear-gradient(160deg,color-mix(in srgb,var(--pc) 22%,transparent),rgba(255,255,255,.03));box-shadow:0 0 28px -6px color-mix(in srgb,var(--pc) 55%,transparent),inset 0 1px 0 rgba(255,255,255,.2)}
.pk-m.on::after{content:"";position:absolute;top:12px;right:12px;width:18px;height:18px;border-radius:50%;background:var(--pc) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%2310100c' stroke-width='3.4' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M5 12.5l4.5 4.5L19 7'/%3E%3C/svg%3E") center/11px no-repeat;animation:pkPop .5s cubic-bezier(.3,1.5,.5,1)}
@keyframes pkPop{from{transform:scale(0)}}
.pk-m.soon{opacity:.45;cursor:default}.pk-m.soon:active{transform:none}.pk-m .pk-soon{position:absolute;top:12px;right:12px;font:700 8.5px 'Space Mono',monospace;letter-spacing:.1em;padding:3px 7px;border-radius:8px;background:rgba(255,255,255,.1)}
.pk-paneW{margin-top:12px;overflow:hidden;transition:height .5s cubic-bezier(.25,1,.35,1)}
.pk-pane{padding:16px;border-radius:22px;background:rgba(255,255,255,.045);border:.5px solid rgba(255,255,255,.1);transition:opacity .22s,transform .22s}.pk-pane.out{opacity:0;transform:translateY(8px)}
.pk-pane>*+*{margin-top:12px}
.pk-f{display:block;font:700 10px 'Space Mono',monospace;letter-spacing:.14em;color:rgba(243,238,228,.45);margin-bottom:6px;text-transform:uppercase}
.pk-in,.pk-sel{width:100%;height:48px;padding:0 14px;border-radius:14px;border:.5px solid rgba(255,255,255,.16);background:rgba(0,0,0,.3);color:#fff;font:500 16px 'Space Grotesk',sans-serif;outline:none;transition:border-color .25s,box-shadow .25s}
.pk-in:focus,.pk-sel:focus{border-color:var(--pc);box-shadow:0 0 0 3px color-mix(in srgb,var(--pc) 22%,transparent)}.pk-in.bad{border-color:#ff6b5e}.pk-in.good{border-color:#5ee09a}
.pk-sel option{background:#1a130f}.pk-chip{display:inline-flex;align-items:center;height:36px;padding:0 12px;border-radius:12px;background:rgba(255,255,255,.07);font-size:13px}
.pk-qr{display:grid;place-items:center}.pk-qr div{padding:10px;border-radius:20px;background:#fff;box-shadow:0 12px 36px rgba(0,0,0,.45)}.pk-qr canvas{display:block;border-radius:8px}
.pk-addr{display:flex;gap:8px}.pk-addr input{flex:1;min-width:0;height:46px;padding:0 12px;border-radius:14px;border:.5px solid rgba(255,255,255,.14);background:rgba(0,0,0,.3);color:rgba(255,255,255,.8);font:12px 'Space Mono',monospace}
.pk-cp{flex:none;height:46px;padding:0 14px;border-radius:14px;border:.5px solid color-mix(in srgb,var(--pc) 50%,transparent);background:color-mix(in srgb,var(--pc) 16%,transparent);color:var(--pc);font:700 12px 'Space Mono',monospace;cursor:pointer;display:flex;align-items:center;gap:6px}.pk-cp svg{width:15px;height:15px}.pk-cp.ok{background:var(--pc);color:#10100c}
.pk-info{display:flex;gap:10px;font-size:12.5px;line-height:1.5;color:rgba(243,238,228,.62)}.pk-info svg{flex:none;width:17px;height:17px;margin-top:1px;color:var(--pc)}
.pk-kv{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:11px 0;border-top:.5px solid rgba(255,255,255,.08);font-size:13.5px}.pk-kv:first-child{border-top:0;padding-top:0}.pk-kv span{opacity:.55}.pk-kv b{font-weight:600;word-break:break-all;text-align:right}
.pk-wait{display:flex;align-items:center;gap:12px;font-size:13.5px}.pk-spin{flex:none;width:22px;height:22px;border-radius:50%;border:2.5px solid rgba(255,255,255,.15);border-top-color:var(--pc);animation:pkSp 1s linear infinite}@keyframes pkSp{to{transform:rotate(360deg)}}
.pk-err{display:none;margin:12px 0 0;padding:12px 14px;border-radius:16px;background:rgba(255,90,80,.12);border:.5px solid rgba(255,90,80,.4);color:#ffb3ac;font-size:13px;line-height:1.5}.pk-err.show{display:block;animation:pkShake .5s}
@keyframes pkShake{20%,60%{transform:translateX(-6px)}40%,80%{transform:translateX(6px)}}
.pk-bar{flex:none;padding:12px 16px calc(14px + env(safe-area-inset-bottom));border-top:.5px solid rgba(255,255,255,.08);background:rgba(12,9,7,.82);-webkit-backdrop-filter:blur(20px);backdrop-filter:blur(20px)}
.pk-btn{position:relative;width:100%;height:56px;border:0;border-radius:28px;font:700 16px 'Space Grotesk',sans-serif;color:#10100c;cursor:pointer;overflow:hidden;background:linear-gradient(180deg,color-mix(in srgb,var(--pc) 55%,#fff),var(--pc) 60%,color-mix(in srgb,var(--pc) 70%,#000));box-shadow:0 12px 30px -8px color-mix(in srgb,var(--pc) 70%,transparent),inset 0 1px 0 rgba(255,255,255,.5);transition:transform .3s cubic-bezier(.3,1.35,.5,1),opacity .25s,filter .25s}
.pk-btn:active{transform:scale(.97)}.pk-btn:disabled{opacity:.42;filter:saturate(.5);cursor:not-allowed;transform:none}
.pk-btn.load{pointer-events:none}.pk-btn.load::after{content:"";position:absolute;inset:0;background:linear-gradient(100deg,transparent 30%,rgba(255,255,255,.45),transparent 70%);transform:translateX(-100%);animation:pkSh 1.1s infinite}@keyframes pkSh{to{transform:translateX(100%)}}
.pk-trust{margin:10px 0 0;text-align:center;font-size:11.5px;color:rgba(243,238,228,.42);display:flex;align-items:center;justify-content:center;gap:6px}.pk-trust svg{width:13px;height:13px}.pk-trust a{color:var(--pc);text-decoration:none}
.pk-ok{position:absolute;inset:0;z-index:5;display:none;flex-direction:column;background:radial-gradient(100% 50% at 50% 0,color-mix(in srgb,var(--pc) 32%,transparent),transparent 70%),linear-gradient(180deg,#1a130f,#0c0907);overflow-y:auto}
.pk-ok.show{display:flex;animation:pkIn .5s ease both}@keyframes pkIn{from{opacity:0}}
.pk-ok-in{padding:48px 24px 10px;text-align:center;flex:1}
.pk-burst{position:relative;width:132px;height:132px;margin:0 auto 8px;display:grid;place-items:center}
.pk-burst .ring{position:absolute;inset:0;border-radius:50%;border:2px solid var(--pc);opacity:0;animation:pkRing 1.5s .25s cubic-bezier(.2,.8,.3,1) both}.pk-burst .ring.r2{animation-delay:.5s}
@keyframes pkRing{0%{transform:scale(.5);opacity:.9}100%{transform:scale(1.9);opacity:0}}
.pk-burst .core{width:92px;height:92px;border-radius:50%;display:grid;place-items:center;background:radial-gradient(circle at 35% 28%,#fff9,var(--pc) 50%,color-mix(in srgb,var(--pc) 40%,#000));box-shadow:0 0 70px color-mix(in srgb,var(--pc) 65%,transparent);animation:pkCore .8s cubic-bezier(.3,1.5,.5,1) both}@keyframes pkCore{from{transform:scale(0)}}
.pk-burst svg{width:44px;height:44px;stroke:#10100c;stroke-width:3.2}.pk-burst svg path{stroke-dasharray:30;stroke-dashoffset:30;animation:pkDraw .6s .55s ease forwards}@keyframes pkDraw{to{stroke-dashoffset:0}}
.pk-burst i{position:absolute;left:50%;top:50%;width:6px;height:6px;border-radius:50%;background:var(--pc);opacity:0;animation:pkPart 1.2s .35s cubic-bezier(.2,.8,.3,1) both}
@keyframes pkPart{0%{opacity:1;transform:translate(-50%,-50%)}100%{opacity:0;transform:translate(calc(-50% + var(--dx)),calc(-50% + var(--dy)))}}
.pk-ok h2{margin:14px 0 6px;font:400 30px Georgia,serif;animation:pkUp .6s .5s both}.pk-ok p{margin:0 auto;max-width:34ch;color:rgba(243,238,228,.62);line-height:1.55;font-size:14.5px;animation:pkUp .6s .6s both}
@keyframes pkUp{from{opacity:0;transform:translateY(12px)}}
.pk-un{list-style:none;margin:22px 0 0;padding:0;text-align:left}.pk-un li{display:flex;align-items:center;gap:12px;padding:13px 4px;border-top:.5px solid rgba(255,255,255,.1);font-size:14.5px;animation:pkUp .5s both}.pk-un li:before{content:"";flex:none;width:9px;height:9px;border-radius:50%;background:var(--pc);box-shadow:0 0 12px var(--pc)}
.pk-rc{margin:20px 0 0;padding:6px 16px;border-radius:20px;background:rgba(255,255,255,.05);border:.5px solid rgba(255,255,255,.1);animation:pkUp .6s 1s both}
.pk-ok-bar{padding:12px 16px calc(14px + env(safe-area-inset-bottom));flex:none}
@media(prefers-reduced-motion:reduce){.pk,.pk-m,.pk-btn,.pk-orb,.pk-burst *,.pk-ok *{animation:none!important;transition:none!important}.pk-burst svg path{stroke-dashoffset:0}}`;document.head.appendChild(st)})();

/* ---------------- build ---------------- */
function pkBuild(){
  if(PK.built)return;const ov=$pk("payment-overlay");if(!ov)return;
  ov.innerHTML=`<div class="pk" id="pk" role="dialog" aria-modal="true" aria-label="Checkout">
  <div class="pk-grip"></div>
  <div class="pk-top"><button class="pk-ib" id="pk-back" aria-label="Back">${pkIcon.x}</button><div class="pk-title">Checkout</div><span class="pk-sec">${pkIcon.lock}SECURE</span></div>
  <div class="pk-scroll" id="pk-scroll">
    <div class="pk-sum" id="pk-sum"></div>
    <div class="pk-lab">Payment method</div><div class="pk-ms" id="pk-ms"></div>
    <div class="pk-paneW" id="pk-paneW"><div class="pk-pane" id="pk-pane"></div></div>
    <div class="pk-err" id="pk-err" role="alert"></div>
  </div>
  <div class="pk-bar"><button class="pk-btn" id="pk-btn"></button><div class="pk-trust" id="pk-trust"></div></div>
  <div class="pk-ok" id="pk-ok"></div></div>`;
  ov.onclick=e=>{if(e.target===ov)closePayment()};
  $pk("pk-back").onclick=()=>closePayment();
  $pk("pk-btn").onclick=pkPrimary;
  $pk("pk-ms").onclick=e=>{const b=e.target.closest(".pk-m");if(b&&!b.classList.contains("soon"))pkSelect(b.dataset.id)};
  $pk("pk-sum").onclick=e=>{const b=e.target.closest("[data-bill]");if(b)pkBilling(b.dataset.bill==="an")};
  $pk("pk-pane").addEventListener("input",pkValidate);
  $pk("pk-pane").addEventListener("click",e=>{const c=e.target.closest("[data-copy]");if(c)pkCopy(c)});
  // drag the sheet down to close (touch)
  let y0=null,dy=0;const sh=$pk("pk");
  sh.addEventListener("touchstart",e=>{if(e.target.closest(".pk-grip,.pk-top")&&innerWidth<640)y0=e.touches[0].clientY},{passive:true});
  sh.addEventListener("touchmove",e=>{if(y0===null)return;dy=Math.max(0,e.touches[0].clientY-y0);sh.style.transition="none";sh.style.transform=`translateY(${dy}px)`},{passive:true});
  sh.addEventListener("touchend",()=>{if(y0===null)return;sh.style.transition="";sh.style.transform="";if(dy>110)closePayment();y0=null;dy=0});
  PK.built=true;
}
function pkMethods(){return PHR_PAY.methods.filter(m=>pkLive(m)||PHR_PAY.showUnconfigured)}
function pkLive(m){
  if(!m.enabled)return false;
  if(m.type==="link")return !!m.url;
  if(m.type==="manual")return (m.details||[]).some(d=>d[1]);
  return true;
}
function pkInfo(){
  const topup=PK.topup?TOPUP_PACKS[PK.topup]:null;
  if(topup)return{name:topup.label,tag:"One-time",price:topup.price,per:"one-time",annualOK:false,exp:topup.price};
  const n=PLAN_KEY_NAME[PK.key],pd=PLAN_PRICE_DATA[n],an=!!isAnnual;
  const price=pd?(an?pd.annualTotal:pd.monthly):0;
  return{name:n,tag:"Plan",price,per:an?"per year":"per month",annualOK:!!pd,pd,an,exp:price};
}
function pkRender(){
  const I=pkInfo(),sh=$pk("pk");sh.style.setProperty("--pc",PK.color);PK.price=I.price;
  let h=`<div class="pk-sum-row"><div class="pk-orb">${PK.topup?pkIcon.bolt:`<svg viewBox="0 0 24 24"><path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.4 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z"/></svg>`}</div>
   <div class="pk-nm"><small>${I.tag}</small><b>${pkEsc(I.name)}</b></div>
   <div class="pk-pr"><b id="pk-pn">$${I.price.toFixed(2)}</b><span>${I.per}</span></div></div>`;
  if(I.annualOK){
    h+=`<div class="pk-seg${I.an?" an":""}"><i></i><button data-bill="mo" class="${I.an?"":"on"}">Monthly</button><button data-bill="an" class="${I.an?"on":""}">Annual<em>-30%</em></button></div>
    <div class="pk-note">${I.an?`That is <b>$${I.pd.annual.toFixed(2)}</b> a month. You save <b>$${(I.pd.monthly*12-I.pd.annualTotal).toFixed(2)}</b> compared with paying monthly.`:`Billed monthly. Choose annual to save <b>$${(I.pd.monthly*12-I.pd.annualTotal).toFixed(2)}</b> a year.`}</div>`;
  }else h+=`<div class="pk-note">One-time purchase. The extra slots are added to your account as soon as the payment is confirmed.</div>`;
  $pk("pk-sum").innerHTML=h;
  const ms=pkMethods();
  $pk("pk-ms").innerHTML=ms.map(m=>{const live=pkLive(m);return `<button class="pk-m${live?"":" soon"}${PK.method&&PK.method.id===m.id?" on":""}" data-id="${m.id}" ${live?"":"tabindex=-1"}>${pkIcon[m.icon]||pkIcon.card}<b>${pkEsc(m.label)}</b><small>${pkEsc(m.sub||"")}</small>${live?"":'<span class="pk-soon">SOON</span>'}</button>`}).join("");
  const sup=PHR_PAY.support||{},link=sup.telegram?`https://t.me/${String(sup.telegram).replace(/^@/,"")}`:sup.email?`mailto:${sup.email}`:"";
  $pk("pk-trust").innerHTML=`${pkIcon.lock}<span>${PK.method&&PK.method.type==="crypto"?"Verified automatically on the blockchain":"Payments are confirmed before anything is activated"}</span>${link?` · <a href="${pkEsc(link)}" target="_blank" rel="noopener">Need help?</a>`:""}`;
}
function pkSwap(html,after){
  const w=$pk("pk-paneW"),p=$pk("pk-pane");if(!w||!p)return;
  const h0=w.getBoundingClientRect().height;w.style.height=h0+"px";p.classList.add("out");
  setTimeout(()=>{p.innerHTML=html;if(after)after();p.classList.remove("out");const h1=p.getBoundingClientRect().height;requestAnimationFrame(()=>{w.style.height=h1+"px"});setTimeout(()=>{w.style.height=""},520)},200);
}
function pkPaneHTML(){
  const m=PK.method,I=pkInfo();if(!m)return `<div class="pk-info">${pkIcon.lock}<span>Choose how you would like to pay. You will only be charged after you confirm.</span></div>`;
  if(m.type==="crypto"){
    const nets=m.networks||[];
    return `<div><span class="pk-f">Network</span>${nets.length>1?`<select class="pk-sel" id="pk-net">${nets.map(n=>`<option value="${n.id}">${pkEsc(n.label)}</option>`).join("")}</select>`:`<span class="pk-chip">${pkEsc(nets[0]?nets[0].label:"USDT")}</span>`}</div>
    <div class="pk-qr"><div><canvas id="pk-qr" width="150" height="150"></canvas></div></div>
    <div><span class="pk-f">Wallet address</span><div class="pk-addr"><input id="pk-addr" readonly value="${pkEsc(WALLETS[(nets[0]||{}).id||"bep20"]||"")}"><button class="pk-cp" data-copy="pk-addr">${pkIcon.copy}COPY</button></div></div>
    <div class="pk-info">${pkIcon.lock}<span>Send exactly <b style="color:#fff">$${I.price.toFixed(2)}</b> in USDT, then paste the transaction ID (TXID) below.</span></div>
    <div><span class="pk-f">Transaction ID</span><input class="pk-in" id="pk-txid" placeholder="0x…" autocomplete="off" autocapitalize="off" spellcheck="false"></div>`;
  }
  if(m.type==="wallet")return pkWalletHTML();
  if(m.type==="link"){
    if(PK.stage==="waiting")return `<div class="pk-wait"><div class="pk-spin"></div><div><b>Waiting for your payment</b><div style="opacity:.6;font-size:12.5px;margin-top:3px">Finish paying in the other tab, then come back and confirm.</div></div></div>
      <div class="pk-kv"><span>Reference</span><b>${pkEsc(PK.ref)}</b></div><button class="pk-cp" data-copy-text="${pkEsc(PK.ref)}" style="width:100%;justify-content:center">${pkIcon.copy}COPY REFERENCE</button>`;
    return `<div class="pk-info">${pkIcon.ext}<span>${pkEsc(m.note||"You will be taken to a secure checkout page.")}</span></div>`;
  }
  if(m.type==="manual"){
    const d=(m.details||[]).filter(x=>x[1]).map(x=>`<div class="pk-kv"><span>${pkEsc(x[0])}</span><b>${pkEsc(x[1])}</b></div>`).join("");
    return `<div class="pk-info">${pkIcon.bank}<span>${pkEsc(m.note||"")}</span></div><div>${d}<div class="pk-kv"><span>Amount</span><b>$${I.price.toFixed(2)}</b></div><div class="pk-kv"><span>Reference</span><b>${pkEsc(PK.ref)}</b></div></div>
    <div><span class="pk-f">Tracking number or note</span><input class="pk-in" id="pk-note" placeholder="e.g. last digits of the receipt" autocomplete="off"></div>`;
  }
  return "";
}
function pkSelect(id){
  if(PK.busy)return;const m=PHR_PAY.methods.find(x=>x.id===id);if(!m||!pkLive(m))return;
  if(PK.method&&PK.method.id===id)return;
  pkHap("light");PK.method=m;PK.stage="idle";pkErr("");
  if(m.type==="wallet"){document.querySelectorAll("#pk-ms .pk-m").forEach(b=>b.classList.toggle("on",b.dataset.id===id));pkFlowOpen();return}
  document.querySelectorAll("#pk-ms .pk-m").forEach(b=>b.classList.toggle("on",b.dataset.id===id));
  pkSwap(pkPaneHTML(),pkBind);
  pkBtn();pkRenderTrust();
}
function pkRenderTrust(){const t=$pk("pk-trust");if(!t)return;const s=t.querySelector("span");if(s)s.textContent=PK.method&&PK.method.type==="crypto"?"Verified automatically on the blockchain":"Payments are confirmed before anything is activated"}
function pkBilling(an){
  if(PK.busy||PK.topup||!!isAnnual===an)return;pkHap("light");isAnnual=an;
  try{const t=$pk("prem-toggle");if(t)t.classList.toggle("on",an)}catch(e){}
  const I=pkInfo(),el=$pk("pk-pn"),from=PK.price,to=I.price,t0=performance.now();
  pkRender(); // re-render summary & methods (keeps selection)
  const pn=$pk("pk-pn");if(pn){(function f(t){const p=Math.min(1,(t-t0)/450),e=1-Math.pow(1-p,3);pn.textContent="$"+(from+(to-from)*e).toFixed(2);if(p<1)requestAnimationFrame(f)})(t0)}
  if(PK.method)pkSwap(pkPaneHTML(),pkBind);
  try{window.PHR_PLANS&&PHR_PLANS.sync()}catch(e){}
  pkBtn();
}
function pkCopy(b){
  const t=b.dataset.copy?($pk(b.dataset.copy)||{}).value:b.dataset.copyText;if(!t)return;
  const done=()=>{pkHap("success");const o=b.innerHTML;b.classList.add("ok");b.innerHTML=pkIcon.copy+"COPIED";setTimeout(()=>{b.classList.remove("ok");b.innerHTML=o},1400)};
  (navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(done).catch(()=>{try{const i=document.createElement("input");i.value=t;document.body.appendChild(i);i.select();document.execCommand("copy");i.remove();done()}catch(e){}});
}
function pkErr(msg){const e=$pk("pk-err");if(!e)return;e.classList.remove("show");if(!msg){e.textContent="";return}e.textContent=msg;void e.offsetWidth;e.classList.add("show");e.scrollIntoView({block:"nearest",behavior:"smooth"});pkHap("error")}
function pkValidate(){
  const m=PK.method;if(!m)return;
  if(m.type==="crypto"){const i=$pk("pk-txid");if(i){const v=i.value.trim();i.classList.toggle("good",TXID_PATTERN.test(v));i.classList.toggle("bad",v.length>8&&!TXID_PATTERN.test(v)&&v.length>=66)}}
  if(m.type==="wallet"){const i=$pk("pk-txid"),o=pkWOpt();if(i&&o){const v=i.value.trim();i.classList.toggle("good",o.tx.test(v));i.classList.toggle("bad",v.length>8&&!o.tx.test(v)&&v.length>=64)}}
  pkBtn();
}
function pkBtn(){
  const b=$pk("pk-btn");if(!b)return;const m=PK.method,I=pkInfo();b.classList.toggle("load",PK.busy);
  let label="Choose a payment method",dis=true;
  if(m){
    if(m.type==="crypto"){const v=($pk("pk-txid")||{value:""}).value.trim();label=PK.busy?"Verifying on the blockchain…":"Confirm payment · $"+I.price.toFixed(2);dis=!TXID_PATTERN.test(v)}
    else if(m.type==="link"){label=PK.stage==="waiting"?(PK.busy?"Checking your payment…":"I have completed the payment"):"Continue to secure checkout · $"+I.price.toFixed(2);dis=false}
    else if(m.type==="manual"){label=PK.busy?"Sending…":"Submit payment for approval";dis=false}
    else if(m.type==="wallet"){label=PK.busy?"Sending…":"Submit payment · $"+I.price.toFixed(2);dis=!pkWalletReady()}
  }
  b.textContent=label;b.disabled=dis||PK.busy&&false;if(PK.busy)b.disabled=false;
}
/* ---------------- flows ---------------- */
function pkPrimary(){
  const m=PK.method;if(!m||PK.busy)return;pkErr("");pkHap("light");
  if(m.type==="crypto")return pkVerifyCrypto();
  if(m.type==="link")return PK.stage==="waiting"?pkVerifyRemote("link"):pkOpenLink();
  if(m.type==="manual")return pkSubmitManual();
  if(m.type==="wallet")return pkSubmitWallet();
}
function pkRef(){return "PHR-"+Date.now().toString(36).toUpperCase()+"-"+Math.random().toString(36).slice(2,6).toUpperCase()}
function pkPayload(extra){
  const I=pkInfo(),o={ref:PK.ref,methodId:PK.method&&PK.method.id,isAnnual:!!isAnnual&&!PK.topup,expectedAmount:I.exp};
  if(PK.topup)o.pack=PK.topup;else o.plan=PK.key;return Object.assign(o,extra||{});
}
async function pkPost(path,body,ms){
  const r=await fetchWithTimeout(WORKER_BASE_URL+path,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)},ms||20000);
  if(r.status===404)return{ok:false,reason:"This payment method isn't active yet. Please choose another one."};
  return await r.json();
}
function pkFail(e){PK.busy=false;pkBtn();pkErr(typeof e==="string"?e:"Couldn't reach the server. Check your connection and try again.")}
async function pkVerifyCrypto(){
  const txid=($pk("pk-txid")||{value:""}).value.trim();
  if(!TXID_PATTERN.test(txid))return pkErr("That doesn't look like a transaction hash. It starts with 0x and is 66 characters long.");
  PK.busy=true;pkBtn();pkHap("double");let res;
  try{
    res=PK.topup?await pkPost("/api/verify-topup",{txHash:txid,pack:PK.topup},120000):await pkPost("/api/verify-payment",{txHash:txid,plan:PK.key,isAnnual:!!isAnnual,expectedAmount:pkInfo().exp},120000);
  }catch(e){return pkFail()}
  if(!res||!res.ok)return pkFail((res&&res.reason)||"Verification failed.");
  pkComplete(res,txid.substring(0,12)+"…");
}
function pkOpenLink(){
  const m=PK.method,I=pkInfo();PK.ref=PK.ref||pkRef();
  const url=String(m.url).replace(/\{(\w+)\}/g,(_,k)=>encodeURIComponent({ref:PK.ref,plan:PK.key||"",planName:PK.topup?"":PK.key?PLAN_KEY_NAME[PK.key]:"",amount:I.exp.toFixed(2),period:PK.topup?"once":isAnnual?"year":"month",topup:PK.topup||""}[k]||""));
  try{localStorage.setItem("phr_pay_pending",JSON.stringify({ref:PK.ref,methodId:m.id,key:PK.key,topup:PK.topup,an:!!isAnnual,ts:Date.now()}))}catch(e){}
  const w=window.open(url,"_blank","noopener");if(!w)location.href=url;
  PK.stage="waiting";pkSwap(pkPaneHTML());pkBtn();
}
async function pkVerifyRemote(kind){
  PK.busy=true;pkBtn();let res;
  try{res=await pkPost(PHR_PAY.endpoints[kind],pkPayload())}catch(e){return pkFail()}
  if(res&&res.pending){PK.busy=false;pkBtn();return pkErr(res.reason||"We haven't received the payment yet. Give it a minute and try again.")}
  if(!res||!res.ok)return pkFail((res&&res.reason)||"We couldn't confirm the payment.");
  try{localStorage.removeItem("phr_pay_pending")}catch(e){}
  pkComplete(res,PK.ref);
}
async function pkSubmitManual(){
  const note=(($pk("pk-note")||{}).value||"").trim();
  if(note.length<3)return pkErr("Add your tracking number or a short note so we can find the transfer.");
  PK.busy=true;pkBtn();let res;
  try{res=await pkPost(PHR_PAY.endpoints.manual,pkPayload({note}))}catch(e){return pkFail()}
  if(!res||!res.ok)return pkFail((res&&res.reason)||"We couldn't submit that.");
  PK.busy=false;pkDone({pending:true,title:"Payment received",sub:"We are checking your transfer. Your plan is activated as soon as it is approved.",feats:[],receipt:[["Reference",PK.ref],["Amount","$"+pkInfo().price.toFixed(2)],["Method",PK.method.label],["Status","Awaiting approval"]]});
}
function pkComplete(res,txShort){
  const I=pkInfo(),m=PK.method,date=new Date().toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"});
  if(PK.topup){
    const pack=TOPUP_PACKS[PK.topup];extraSlots+=res.slots||pack.slots;localStorage.setItem("phraortes_extra_slots",String(extraSlots));
    billing.unshift({date:new Date().toLocaleDateString("en-GB"),item:pack.label,txid:txShort,amount:"$"+I.price.toFixed(2)+" · one-time"});
    localStorage.setItem("phraortes_billing",JSON.stringify(billing));try{renderBilling();updatePlanCTAs()}catch(e){}
    PK.busy=false;pendingTopupKey=null;
    return pkDone({title:"Slots added",sub:`+${res.slots||pack.slots} extra slots are in your account now.`,feats:[],receipt:[["Item",pack.label],["Amount","$"+I.price.toFixed(2)],["Method",m.label],["Date",date]]});
  }
  if(res.token)localStorage.setItem("phraortes_license",res.token);
  activePlan=PK.key;localStorage.setItem("phraortes_plan",activePlan);proSlotsUsed=0;trialCount=0;localStorage.setItem("phraortes_slots","0");localStorage.setItem("phraortes_trial","0");
  try{initPlanUI()}catch(e){}
  const per=isAnnual?"/ year":"/ month";
  billing.unshift({date:new Date().toLocaleDateString("en-GB"),item:I.name,txid:txShort,amount:"$"+I.price.toFixed(2)+" "+per});
  localStorage.setItem("phraortes_billing",JSON.stringify(billing));try{renderBilling()}catch(e){}
  PK.busy=false;
  pkDone({title:`Welcome to ${I.name}`,sub:"Your plan is active. Everything below is unlocked right now.",feats:PLAN_FEATURES[PK.key]||[],receipt:[["Plan",I.name+(isAnnual?" · annual":" · monthly")],["Amount","$"+I.price.toFixed(2)],["Method",m.label],["Date",date]]});
  try{window.PHR_PLANS&&PHR_PLANS.refresh()}catch(e){}
  setTimeout(()=>{try{if(typeof Notification==="undefined")return;if(Notification.permission==="granted")new Notification("Phraortes",{body:`${I.name} is now active.`,icon:"icon-192.png"});else if(Notification.permission!=="denied")Notification.requestPermission().then(p=>{if(p==="granted")new Notification("Phraortes",{body:`${I.name} is now active.`,icon:"icon-192.png"})})}catch(e){}},2500);
  try{playSound("chime")}catch(e){}
}
function pkDone(o){
  const ok=$pk("pk-ok");pkHap("success");PK.stage="done";
  const parts=Array.from({length:18},(_,i)=>{const a=i/18*Math.PI*2,r=70+Math.random()*34;return `<i style="--dx:${Math.cos(a)*r|0}px;--dy:${Math.sin(a)*r|0}px;animation-delay:${.35+Math.random()*.2}s"></i>`}).join("");
  ok.innerHTML=`<div class="pk-ok-in"><div class="pk-burst"><span class="ring"></span><span class="ring r2"></span>${parts}<div class="core">${o.pending?`<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><path d="M12 8v4l2.5 2"/></svg>`:`<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7"/></svg>`}</div></div>
   <h2>${pkEsc(o.title)}</h2><p>${pkEsc(o.sub)}</p>
   ${o.feats&&o.feats.length?`<ul class="pk-un">${o.feats.map((f,i)=>`<li style="animation-delay:${.8+i*.12}s">${pkEsc(f)}</li>`).join("")}</ul>`:""}
   <div class="pk-rc">${o.receipt.map(r=>`<div class="pk-kv"><span>${pkEsc(r[0])}</span><b>${pkEsc(r[1])}</b></div>`).join("")}</div></div>
   <div class="pk-ok-bar"><button class="pk-btn" id="pk-done">${o.pending?"Done":"Start using Phraortes"}</button></div>`;
  ok.classList.add("show");$pk("pk-done").onclick=()=>closePayment();
}
/* ---------------- public API (names kept) ---------------- */
function openPayment(planName,fallbackPrice){
  pkBuild();if(!$pk("pk"))return;
  const key=PLAN_NAME_KEY[planName];
  PK.topup=null;pendingTopupKey=null;PK.key=key||null;
  if(!key){const pk=Object.keys(TOPUP_PACKS).find(k=>TOPUP_PACKS[k].label===planName);if(pk)PK.topup=pk;else{showToast("Unknown plan.","error");return}}
  pendingPlan=planName;pkOpen();
}
function openTopupPayment(packKey){
  const pack=TOPUP_PACKS[packKey];if(!pack)return;
  if(activePlan==="free"){showToast("Extra slots need the Plus plan or above.","error");openPremium();return}
  if(activePlan==="ultimate"){showToast("Max already has unlimited usage, so no top-up is needed.","error");return}
  pkBuild();PK.key=null;PK.topup=packKey;pendingTopupKey=packKey;pendingPlan=pack.label;pkOpen();
}
function pkOpen(){
  PK.color=PK.topup?"#E8C468":PLAN_COLOR[PK.key]||"#E8C468";PK.stage="idle";PK.busy=false;PK.ref=pkRef();PK_W.sel=null;PK_W.ack=false;PK.timers.forEach(clearTimeout);PK.timers=[];
  const live=PHR_PAY.methods.filter(pkLive);PK.method=live.length===1?live[0]:null; // a single option is pre-selected
  $pk("pk-ok").classList.remove("show");$pk("pk-ok").innerHTML="";pkErr("");
  pkRender();$pk("pk-pane").innerHTML=pkPaneHTML();$pk("pk-paneW").style.height="";
  setTimeout(pkBind,30);
  pkBtn();
  const ov=$pk("payment-overlay");ov.classList.add("show");void ov.offsetWidth;requestAnimationFrame(()=>ov.classList.add("in"));
  $pk("pk-scroll").scrollTop=0;pkHap("light");
}
function closePayment(){
  const ov=$pk("payment-overlay");if(!ov)return;ov.classList.remove("in");PK.timers.forEach(clearTimeout);
  setTimeout(()=>{if(!ov.classList.contains("in"))ov.classList.remove("show")},420);
}
function drawQR(text){
  const canvas=$pk("pk-qr")||$pk("qr-canvas");if(!canvas)return;
  const css=parseInt(canvas.getAttribute("width"),10)||130,dpr=Math.min(3,window.devicePixelRatio||1);
  canvas.style.width=css+"px";canvas.style.height=css+"px";canvas.width=canvas.height=Math.round(css*dpr);
  const ctx=canvas.getContext("2d");ctx.imageSmoothingEnabled=false;const size=canvas.width;
  ctx.fillStyle="#fff";ctx.fillRect(0,0,size,size);
  if(typeof qrcode==="undefined"||!text){ctx.fillStyle="#1a1a2e";ctx.font=Math.round(11*dpr)+"px sans-serif";ctx.textAlign="center";ctx.fillText("Copy the address below",size/2,size/2);return}
  try{const qr=qrcode(0,"M");qr.addData(text);qr.make();const n=qr.getModuleCount(),quiet=2,cell=Math.floor(size/(n+quiet*2)),off=Math.floor((size-cell*n)/2);ctx.fillStyle="#1a1a2e";for(let r=0;r<n;r++)for(let c=0;c<n;c++){if(qr.isDark(r,c))ctx.fillRect(off+c*cell,off+r*cell,cell,cell)}}
  catch(e){ctx.fillStyle="#1a1a2e";ctx.font=Math.round(11*dpr)+"px sans-serif";ctx.textAlign="center";ctx.fillText("Copy the address below",size/2,size/2)}
}
function copyAddress(){const a=$pk("pk-addr");if(a&&navigator.clipboard)navigator.clipboard.writeText(a.value).then(()=>showToast("Address copied","success"))}
function verifyPayment(){pkPrimary()}
function renderBilling(){
  const list=document.getElementById("billing-scroll");if(!list)return;
  if(!billing.length){list.innerHTML=`<div style="text-align:center;padding:20px 0;color:#444;font-size:13px">No invoices yet</div>`;return}
  list.innerHTML=billing.map(b=>`<div class="billing-item"><div><div class="billing-plan">${pkEsc(b.item)}</div><div class="billing-tx">TX: ${pkEsc(b.txid)}</div></div><div class="billing-date">${pkEsc(b.date)}</div></div>`).join("");
}
/* a gateway can send people back with ?pay=return : reopen the checkout on the "waiting" step */
PHR_PAY.resumeCrypto=async function(){ // paid but closed the app before it confirmed: finish it silently
  try{
    const p=JSON.parse(localStorage.getItem("phr_pay_cx")||"null");if(!p||!p.txid||Date.now()-p.ts>48*36e5){if(p)localStorage.removeItem("phr_pay_cx");return}
    const o=PHR_PAY.wallets.find(w=>w.id===p.opt);if(!o)return;
    const res=await pkPost(PHR_PAY.endpoints.status,{ref:p.ref,opt:p.opt,txid:p.txid,isAnnual:!!p.an&&!p.topup,plan:p.topup?undefined:p.key,pack:p.topup||undefined},25000);
    if(!res)return;
    if(res.ok===false){localStorage.removeItem("phr_pay_cx");return}
    if(res.token||res.slots){
      localStorage.removeItem("phr_pay_cx");isAnnual=!!p.an;
      if(p.topup)openTopupPayment(p.topup);else openPayment(PLAN_KEY_NAME[p.key]);
      PK.ref=p.ref;PK.method=PHR_PAY.methods.find(x=>x.id==="coins")||PK.method;PK_W.sel=p.opt;PF.txid=p.txid;
      pkComplete(res,p.txid.slice(0,12)+"…");
    }
  }catch(e){}
};
PHR_PAY.resume=function(){
  try{PHR_PAY.resumeCrypto()}catch(e){}
  try{const p=JSON.parse(localStorage.getItem("phr_pay_pending")||"null");if(!p||Date.now()-p.ts>864e5)return;
    if(!/[?&]pay=return/.test(location.search))return;const m=PHR_PAY.methods.find(x=>x.id===p.methodId);if(!m||!pkLive(m))return;
    isAnnual=!!p.an;if(p.topup)openTopupPayment(p.topup);else openPayment(PLAN_KEY_NAME[p.key]);
    PK.ref=p.ref;pkSelect(m.id);setTimeout(()=>{PK.stage="waiting";pkSwap(pkPaneHTML());pkBtn()},300);
    history.replaceState(null,"",location.pathname)}catch(e){}
};
