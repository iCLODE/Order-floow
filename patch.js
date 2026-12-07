/* ===== EXNESS MT5 QUOTE GATE v2 =====
   Replace the whole old "EXNESS MT5" block at the END of patch.js with this file.
   Fixes:
   1) PAXG (the gold feed) is now mapped to XAUUSDm -> no more "no confirmed Exness symbol".
   2) Auto quote: bid/ask are built every second from the chart price +- half the typical Exness spread.
   3) PAXG trades ~0.7% below MT5 gold, so ONE manual MT5 quote calibrates the offset (basis);
      the scalp plan then shows entry / SL / TP in MT5 prices.
   4) Spread cost is still charged against net R:R. Slippage / swap are not modelled. */
(function installMt5QuoteGate(){
  const MAP={XAU:'XAUUSDm',PAXG:'XAUUSDm',NDX:'USTECm',BTC:'BTCUSDm',ETH:'ETHUSDm'};
  const SPR={XAUUSDm:0.2,USTECm:0.9,BTCUSDm:6.4,ETHUSDm:1};   /* typical spreads seen in your MT5 */
  const PROXY={PAXG:1};                                        /* feeds that trade at an offset from MT5 */
  const Q=Object.create(null),BASIS=Object.create(null);
  const host=document.querySelector('#smc .ctl');
  if(!host)return;
  host.insertAdjacentHTML('beforeend',
    '<div class="fld" style="min-width:100%;border-top:1px solid var(--ln);padding-top:8px">'+
    '<b>Exness MT5 Standard · quote gate (auto + manual)</b>'+
    '<span id="mt5_symbol" class="note">MT5 symbol: —</span></div>'+
    '<label class="fld" style="flex-direction:row;gap:6px;align-items:center"><input id="mt5_auto" type="checkbox" checked>Auto-register quote</label>'+
    '<label class="fld">MT5 Bid<input id="mt5_bid" type="number" step="any" inputmode="decimal" placeholder="Bid from MT5"></label>'+
    '<label class="fld">MT5 Ask<input id="mt5_ask" type="number" step="any" inputmode="decimal" placeholder="Ask from MT5"></label>'+
    '<label class="fld">Auto spread (price units)<input id="mt5_spread" type="number" step="any" inputmode="decimal" placeholder="auto"></label>'+
    '<label class="fld">Max spread cost / risk %<input id="mt5_cost_cap" type="number" min="1" max="50" step="1" value="10"></label>'+
    '<button id="mt5_apply" type="button">Register current MT5 quote</button>'+
    '<div id="mt5_status" class="note" style="min-width:100%">Waiting for price...</div>'+
    '<div id="mt5_plan" class="note" style="min-width:100%;white-space:pre-wrap"></div>');
  const $$=id=>document.getElementById(id);
  const status=(m,bad=true)=>{const e=$$('mt5_status');if(e){e.textContent=m;e.style.color=bad?'var(--r)':'var(--g)'}};
  const sym=()=>S&&MAP[S.k]?MAP[S.k]:null;
  const fx=v=>(+v).toFixed(2);
  const basisOf=()=>PROXY[S.k]&&BASIS[S.k]?BASIS[S.k].v:0;

  function refreshSymbol(){
    const s=sym();
    $$('mt5_symbol').textContent='MT5 symbol: '+(s?s+(PROXY[S.k]?'  (feed '+S.k+' = gold proxy, offset calibrated by a manual quote)':''):'unsupported — no confirmed Exness symbol');
    if(!s){status('This instrument is not enabled: no confirmed Exness symbol.');return}
    const q=Q[S.k];
    if(q){const age=Math.floor((Date.now()-q.t)/1000);
      status(`${s}: Bid ${q.bid.toFixed(2)} / Ask ${q.ask.toFixed(2)} / spread ${(q.ask-q.bid).toFixed(2)} · ${q.manual?'manual quote, valid '+Math.max(0,30-age)+'s':'auto quote'}`,false)}
    else status('Waiting for price...');
    if(PROXY[S.k]&&!BASIS[S.k])$$('mt5_plan').textContent='PAXG is priced below MT5 gold. Register ONE manual MT5 quote to calibrate the offset; until then levels shown are PAXG prices.';
  }

  /* auto quote: chart price (+ calibrated basis) +- half spread. A fresh manual quote is never overwritten. */
  function autoQuote(){
    if(!$$('mt5_auto').checked||!S||!S.px)return;
    const s=sym();if(!s)return;
    const cur=Q[S.k],now=Date.now();
    if(cur&&cur.manual&&now-cur.t<=30000)return;
    const sp=(+$$('mt5_spread').value)>0?+$$('mt5_spread').value:SPR[s],mid=S.px+basisOf();
    Q[S.k]={bid:mid-sp/2,ask:mid+sp/2,t:now,symbol:s,manual:false};
    [['mt5_bid',mid-sp/2],['mt5_ask',mid+sp/2]].forEach(([id,v])=>{const e=$$(id);if(e&&document.activeElement!==e)e.value=v.toFixed(4)});
  }

  ['mt5_bid','mt5_ask'].forEach(id=>$$(id).addEventListener('input',()=>{
    if(S&&Q[S.k]&&Q[S.k].manual)delete Q[S.k];status('Quote changed. Press Register to start the 30-second window.')}));

  $$('mt5_apply').addEventListener('click',()=>{
    const s=sym(),bid=+$$('mt5_bid').value,ask=+$$('mt5_ask').value;
    if(!s){status('Blocked: no confirmed Exness MT5 symbol for '+(S?S.k:'current instrument')+'.');return}
    if(!(Number.isFinite(bid)&&Number.isFinite(ask)&&bid>0&&ask>bid)){status('Blocked: Bid and Ask must be positive and Ask > Bid.');return}
    const mid=(bid+ask)/2;
    if(PROXY[S.k]&&S.px)BASIS[S.k]={v:mid-S.px,t:Date.now()};   /* calibrate MT5 minus chart-price offset */
    Q[S.k]={bid,ask,t:Date.now(),symbol:s,manual:true};
    $$('mt5_spread').value=(ask-bid).toFixed(2);               /* auto mode reuses the real spread */
    status(`${s}: Bid ${bid} / Ask ${ask} / spread ${(ask-bid).toFixed(2)} · registered`+(PROXY[S.k]?` · offset MT5-PAXG = ${fx(BASIS[S.k].v)}`:''),false);
    try{smcRun()}catch(_){}
  });

  const priorCand=smcCand;
  smcCand=function(R,dir,o,px,hb){
    autoQuote();
    const q=S&&Q[S.k],s=sym(),now=Date.now();
    if(!s){status('Blocked: unsupported Exness symbol.');return null}
    if(!q||q.symbol!==s||(q.manual&&now-q.t>30000)){status('Blocked: no MT5 quote (turn on Auto-register or register one).');return null}
    const spread=q.ask-q.bid,b=basisOf(),mid=(q.bid+q.ask)/2,atr=R&&R.A||0;
    if(!(spread>0)||!atr)return null;
    /* proxy feeds are compared after removing the calibrated offset; plain feeds must match within 0.25 ATR */
    if(!PROXY[S.k]&&Math.abs(mid-px)>0.25*atr){status(`Blocked: MT5 midpoint ${mid.toFixed(2)} differs from chart price ${px} by more than 0.25 ATR.`);return null}
    if(PROXY[S.k]&&BASIS[S.k]&&Math.abs(mid-b-px)>0.25*atr&&q.manual){status('Blocked: manual quote does not match the chart after offset. Register again.');return null}
    const c=priorCand(R,dir,o,px,hb);
    if(!c)return null;
    /* only a real, untouched zone is accepted */
    const real=Array.isArray(R.zs)&&R.zs.some(z=>z.kind===c.zk&&z.d===dir&&z.t===0&&Math.abs(z.lo-c.zlo)<1e-8&&Math.abs(z.hi-c.zhi)<1e-8&&z.fresh);
    if(!real||c.zk==='AI'||!(c.entry>=c.zlo&&c.entry<=c.zhi)){status('Blocked: no real, untouched Fresh zone contains the entry.');return null}
    if(dir>0?!(c.sl<c.zlo):!(c.sl>c.zhi)){status('Blocked: stop loss is not beyond the Fresh zone.');return null}
    const risk=Math.abs(c.entry-c.sl),reward=Math.abs(c.tp-c.entry);
    if(!(risk>0&&reward>0))return null;
    const cap=Math.min(50,Math.max(1,+$$('mt5_cost_cap').value||10))/100,cost=spread/risk,netRR=Math.max(0,(reward-spread)/(risk+spread));
    if(cost>cap){status(`Blocked: spread ${spread.toFixed(2)} = ${(cost*100).toFixed(1)}% of stop risk (limit ${(cap*100).toFixed(0)}%).`);return null}
    const need=+$$('sm_rr').value||1.5;
    if(netRR<need){status(`Blocked: net R:R after spread ${netRR.toFixed(2)} < minimum ${need}.`);return null}
    c.mt5={symbol:s,bid:q.bid,ask:q.ask,spread,spreadRiskPct:cost*100,netRR,basis:b};
    status(`${s} verified · spread ${spread.toFixed(2)} · spread/risk ${(cost*100).toFixed(1)}% · net R:R ${netRR.toFixed(2)} · ${q.manual?'manual':'auto'} quote. Slippage/swap not included.`,false);
    /* scalp plan in MT5 prices (chart level + offset) */
    const L=v=>fx(v+b),atrTxt=(risk/atr).toFixed(2);
    $$('mt5_plan').textContent=
      `SCALP ${dir>0?'BUY':'SELL'} ${s} (${c.zk} zone)\n`+
      `Entry ${L(c.entry)} · SL ${L(c.sl)} · TP1 ${L(c.tp)}\n`+
      `Risk ${fx(risk)} pts (${atrTxt} ATR) · reward ${fx(reward)} pts · net R:R ${netRR.toFixed(2)}\n`+
      `${dir>0?'BUY fills at Ask':'SELL fills at Bid'}: use ${dir>0?q.ask.toFixed(2):q.bid.toFixed(2)} as the market price check.`+
      (PROXY[S.k]&&!BASIS[S.k]?'\n⚠ Levels are PAXG prices: register one MT5 quote to convert them.':'');
    return c;
  };

  const oldRun=smcRun;
  smcRun=function(){autoQuote();refreshSymbol();return oldRun.apply(this,arguments)};
  $$('sym').addEventListener('change',()=>{$$('mt5_plan').textContent='';$$('mt5_spread').value='';refreshSymbol()});
  setInterval(()=>{
    autoQuote();
    const q=S&&Q[S.k];
    if(q&&q.manual&&Date.now()-q.t>30000){delete Q[S.k];status($$('mt5_auto').checked?'Manual quote expired, auto quote resumed.':'Blocked: manual quote expired after 30 seconds.',false)}
  },1000);
  refreshSymbol();
})();
