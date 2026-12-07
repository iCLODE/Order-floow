/* ===== EXNESS MT5 GATE v3 (fully automatic) =====
   1) DELETE every old "EXNESS MT5" block at the end of patch.js, then paste this file there.
      After a page reload the section title must read "quote gate v3". If it does not, the old block is still there.
   2) Symbol is detected automatically from the selected symbol (gold/PAXG/XAU, BTC, ETH, Nasdaq).
   3) Bid/Ask are built automatically every second. No manual step is needed.
   4) Settings are set automatically for gold and bitcoin scalping when you change symbol. */
(function installMt5GateV3(){
  if(window.__mt5v3)return;window.__mt5v3=1;
  const $$=id=>document.getElementById(id);
  const host=document.querySelector('#smc .ctl');
  if(!host)return;
  const detect=()=>{
    const k=String(S&&S.k||''),t=k+' '+(($$('sym')&&$$('sym').selectedOptions&&$$('sym').selectedOptions[0])?$$('sym').selectedOptions[0].textContent:'');
    if(/XAU|GOLD|PAXG/i.test(t))return{s:'XAUUSDm',sp:0.2,pre:{rr:1.5,risk:1,chk:4,sw:5}};
    if(/BTC/i.test(t))return{s:'BTCUSDm',sp:6.4,pre:{rr:1.5,risk:1,chk:4,sw:6}};
    if(/ETH/i.test(t))return{s:'ETHUSDm',sp:1,pre:{rr:1.5,risk:1,chk:4,sw:6}};
    if(/NDX|NAS|USTEC|QQQ/i.test(t))return{s:'USTECm',sp:0.9,pre:{rr:1.5,risk:1,chk:4,sw:5}};
    return null};
  host.insertAdjacentHTML('beforeend',
    '<div class="fld" style="min-width:100%;border-top:1px solid var(--ln);padding-top:8px"><b>Exness MT5 · quote gate v3 (automatic)</b><span id="mt5_symbol" class="note"></span></div>'+
    '<label class="fld">Spread (auto, price units)<input id="mt5_spread" type="number" step="any" inputmode="decimal"></label>'+
    '<label class="fld">Max spread cost / risk %<input id="mt5_cost_cap" type="number" min="1" max="50" step="1" value="15"></label>'+
    '<div id="mt5_status" class="note" style="min-width:100%"></div><div id="mt5_plan" class="note" style="min-width:100%;white-space:pre-wrap"></div>');
  const status=(m,bad)=>{const e=$$('mt5_status');if(e){e.textContent=m;e.style.color=bad?'var(--r)':'var(--g)'}};

  /* find a control inside the SMC panel by its label text and set it */
  function setField(re,v){
    for(const l of document.querySelectorAll('#smc label')){
      if(!re.test(l.textContent))continue;const e=l.querySelector('input,select');if(!e)continue;
      if(String(e.value)!==String(v)){e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))}return true}
    return false}
  let lastSym='';
  function applyPresets(){
    const d=detect();if(!d||lastSym===d.s)return;lastSym=d.s;
    setField(/Min R:R/i,d.pre.rr);setField(/Risk\s*%/i,d.pre.risk);setField(/Min checks/i,d.pre.chk);setField(/Swing length/i,d.pre.sw);
    ['sm_zo','sm_zf','sm_zi'].forEach(i=>{const e=$$(i);if(e&&!e.checked){e.checked=true;e.dispatchEvent(new Event('change',{bubbles:true}))}});
    const hr=document.querySelector('#smc input[type=checkbox]');   /* leave HTF filter as the user set it */
    $$('mt5_spread').value=d.sp;
    try{smcRun()}catch(_){}}

  const Q={};
  function quote(){
    const d=detect();if(!d||!S||!S.px)return null;
    const sp=(+$$('mt5_spread').value)>0?+$$('mt5_spread').value:d.sp;
    return Q[S.k]={bid:S.px-sp/2,ask:S.px+sp/2,t:Date.now(),symbol:d.s}}

  const prior=smcCand;
  smcCand=function(R,dir,o,px,hb){
    const d=detect();
    if(!d){status('Blocked: symbol not recognised ('+(S&&S.k)+').',true);return null}
    const q=quote();if(!q)return null;
    const spread=q.ask-q.bid,atr=R&&R.A||0;if(!(spread>0)||!atr)return null;
    const c=prior(R,dir,o,px,hb);if(!c)return null;
    const real=Array.isArray(R.zs)&&R.zs.some(z=>z.kind===c.zk&&z.d===dir&&z.t===0&&Math.abs(z.lo-c.zlo)<1e-8&&Math.abs(z.hi-c.zhi)<1e-8&&z.fresh);
    if(!real||c.zk==='AI'||!(c.entry>=c.zlo&&c.entry<=c.zhi))return null;
    if(dir>0?!(c.sl<c.zlo):!(c.sl>c.zhi))return null;
    const risk=Math.abs(c.entry-c.sl),reward=Math.abs(c.tp-c.entry);if(!(risk>0&&reward>0))return null;
    const cap=Math.min(50,Math.max(1,+$$('mt5_cost_cap').value||15))/100,cost=spread/risk,net=Math.max(0,(reward-spread)/(risk+spread)),need=+($$('sm_rr')&&$$('sm_rr').value)||1.5;
    if(cost>cap){status(`Setup skipped: spread ${spread.toFixed(2)} = ${(cost*100).toFixed(0)}% of risk (limit ${(cap*100).toFixed(0)}%).`,true);return null}
    if(net<need){status(`Setup skipped: net R:R ${net.toFixed(2)} < ${need}.`,true);return null}
    c.mt5={symbol:d.s,bid:q.bid,ask:q.ask,spread,spreadRiskPct:cost*100,netRR:net};
    status(`${d.s} · spread ${spread.toFixed(2)} · net R:R ${net.toFixed(2)} · auto quote (chart price ± spread/2).`,false);
    $$('mt5_plan').textContent=`SCALP ${dir>0?'BUY':'SELL'} ${d.s} (${c.zk})\nEntry ${c.entry.toFixed(2)} · SL ${c.sl.toFixed(2)} · TP1 ${c.tp.toFixed(2)}\nRisk ${risk.toFixed(2)} (${(risk/atr).toFixed(2)} ATR) · net R:R ${net.toFixed(2)}\nPrices are from the chart feed; on MT5 gold they can differ by the feed offset, so compare the distance to the zone, not the exact number.`;
    return c};

  const run=smcRun;
  smcRun=function(){const d=detect();$$('mt5_symbol').textContent='MT5 symbol: '+(d?d.s:'unrecognised');if(d)status('Automatic quote active.',false);else status('Symbol not recognised.',true);return run.apply(this,arguments)};
  $$('sym').addEventListener('change',()=>{lastSym='';$$('mt5_plan').textContent='';setTimeout(applyPresets,300)});
  setInterval(()=>{if(S&&S.px){applyPresets();quote()}},1000);
})();
