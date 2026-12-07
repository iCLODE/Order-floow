/* PATCH v2 - REPLACES the old patch.js completely (select all, paste this) */
document.head.insertAdjacentHTML('beforeend','<style>#fp{max-height:420px;overflow:auto}section.fps{align-self:start}#ai_out{white-space:pre-wrap;margin-top:8px}</style>');
/* remove heatmap + walls/log panels (walls are still computed in the background for liquidity + AI) */
['hm','wl'].forEach(i=>{$(i).closest('section').hidden=true});
$('fp').closest('section').classList.add('fps');
heat=function(){};

/* candles with volume (for VWAP) */
smcKl=async function(k,iv,lim){
  lim=Math.max(lim,600);const c=SYM[k],T=[];
  if(c.bn)T.push(async()=>{const a=await(await fetch(`https://fapi.binance.com/fapi/v1/klines?symbol=${c.bn.toUpperCase()}&interval=${iv}&limit=${lim}`)).json();if(!Array.isArray(a)||a.length<60)throw 0;return a.map(x=>({t:+x[0],o:+x[1],h:+x[2],l:+x[3],c:+x[4],v:+x[5]}))});
  if(c.bg)T.push(async()=>{const j=await fj(`https://api.bitget.com/api/v2/mix/market/candles?symbol=${c.bg}&productType=usdt-futures&granularity=${BGIV[iv]}&limit=${Math.min(lim,1000)}`);if(!j.data||j.data.length<60)throw 0;return j.data.map(x=>({t:+x[0],o:+x[1],h:+x[2],l:+x[3],c:+x[4],v:+x[5]})).sort((a,b)=>a.t-b.t)});
  if(k=='NDX')T.push(()=>kl('xyz:XYZ100',iv,lim));
  if(c.bx)T.push(()=>kl(c.bx,iv,lim));
  for(const t of T){try{return await t()}catch(_){}}
  throw new Error('no candle source reachable for '+k);
};

/* OB / IFVG checkboxes now also control which zones can be used as entries (FVG already did) */
const _cand=smcCand;
smcCand=function(R,d,o,px,hb){const z0=R.zs;R.zs=z0.filter(z=>z.kind=='OB'?$('sm_zo').checked:z.kind=='IFVG'?$('sm_zi').checked:true);let c;try{c=_cand(R,d,o,px,hb)}finally{R.zs=z0}
  if(!c)return c;
  /* rule 1: the setup needs a liquidity sweep OR a displacement impulse (not neither) */
  if(!(c.checks[5].ok||c.checks[6].ok))return null;
  /* rule 2: if an unswept stop pool sits just beyond the stop (within 0.6 ATR), move the stop behind it so it is not hunted first */
  const A=R.A,L=d>0,q=liqMap(R).filter(x=>x.k=='liq'&&(L?x.p<c.sl&&c.sl-x.p<=0.6*A:x.p>c.sl&&x.p-c.sl<=0.6*A)).sort((a,b)=>L?a.p-b.p:b.p-a.p)[0];
  if(q){const sl=L?q.p-0.15*A:q.p+0.15*A,rk=Math.abs(c.entry-sl),rr=Math.abs(c.tp-c.entry)/rk;if(rk<=3*A&&rr>=Math.max(1.2,o.rr*0.8)){c.sl=sl;c.risk=rk;c.rr=rr}}
  return c};
['sm_zo','sm_zi'].forEach(i=>$(i).addEventListener('change',()=>smcRun()));
$('sm_zs').parentElement.insertAdjacentHTML('afterend','<label style="display:flex;gap:5px;align-items:center;color:var(--mu)"><input type="checkbox" id="sm_lq" checked>Liquidity levels</label><button id="ai_rd">AI market read</button>');
$('sm_lq').onchange=()=>smcDraw();
$('sm_cv').insertAdjacentHTML('afterend','<div id="ai_out" class="d" dir="auto"></div>');

/* liquidity map: ONLY stop-liquidity the market hunts (unswept swing highs/lows, equal highs/lows, previous day and session extremes) */
function liqMap(R){
  const K=R.K,A=R.A,n=K.length,px=S.px||K[n-1].c,out=[],H=[],L=[];
  for(const p of R.piv){let sw=false;
    if(p.t=='H'){for(let j=p.i+1;j<n;j++)if(K[j].h>p.p){sw=true;break}if(!sw)H.push(p.p)}
    else{for(let j=p.i+1;j<n;j++)if(K[j].l<p.p){sw=true;break}if(!sw)L.push(p.p)}}
  const cl=(a,hs)=>{a.sort((x,y)=>x-y);const g=[];
    for(const v of a){const t=g[g.length-1];if(t&&v-t.mx<=0.25*A){t.c++;t.mx=v}else g.push({c:1,mn:v,mx:v})}
    for(const t of g)out.push({p:hs?t.mx:t.mn,k:'liq',w:t.c>1?3+t.c*0.5:1.5,type:t.c>1?(hs?'Equal highs x':'Equal lows x')+t.c:(hs?'Swing high':'Swing low')})};
  cl(H,true);cl(L,false);
  const un=(p,i,hs)=>{for(let j=i+1;j<n;j++)if(hs?K[j].h>p:K[j].l<p)return false;return true};
  const ses=h=>h<7?'Asia':h<13?'London':'NY',G={},Dy={};
  K.forEach((c,i)=>{const d=Math.floor(c.t/864e5),s=ses(new Date(c.t).getUTCHours());
    for(const [M,k,nm] of [[G,d+s,s],[Dy,''+d,'Day']]){const o=M[k]||(M[k]={d,nm,hi:-1e18,lo:1e18,ih:0,il:0});if(c.h>o.hi){o.hi=c.h;o.ih=i}if(c.l<o.lo){o.lo=c.l;o.il=i}}});
  const d0=Math.floor(K[n-1].t/864e5),s0=ses(new Date(K[n-1].t).getUTCHours());
  for(const o of Object.values(G)){if(o.d<d0-1||(o.d==d0&&o.nm==s0))continue;
    if(un(o.hi,o.ih,true))out.push({p:o.hi,k:'liq',w:3.5,type:o.nm+' high'});
    if(un(o.lo,o.il,false))out.push({p:o.lo,k:'liq',w:3.5,type:o.nm+' low'})}
  const dk=Object.keys(Dy).map(Number).sort((a,b)=>a-b),T0=Dy[dk[dk.length-1]],P0=Dy[dk[dk.length-2]];
  if(P0){if(un(P0.hi,P0.ih,true))out.push({p:P0.hi,k:'liq',w:4.5,type:'Prev day high'});if(un(P0.lo,P0.il,false))out.push({p:P0.lo,k:'liq',w:4.5,type:'Prev day low'})}
  if(T0)out.push({p:T0.hi,k:'liq',w:2.5,type:'Day high'},{p:T0.lo,k:'liq',w:2.5,type:'Day low'});
  for(const q of out)q.w=Math.min(10,q.w+out.filter(o=>o!==q&&Math.abs(o.p-q.p)<=0.3*A).length*0.7);
  return out.filter(q=>Math.abs(q.p-px)<=15*A).sort((a,b)=>a.p-b.p);
}
/* drawn on top of the page's own chart, so the OB / FVG / IFVG / Past signals toggles keep working */
function drawLiq(){
  const R=SM.R;if(!R||SM.k!=S.k)return;
  const cv=$('sm_cv'),x=cv.getContext('2d'),W=cv.width,H=cv.height,kk=W/(cv.clientWidth||W),K=R.K,NB=+$('sm_nb').value||90;
  const e1=K.length-SM.off,s0=Math.max(0,e1-NB),V=K.slice(s0,e1),g=SIG.cur[sk()],live=g&&(g.st=='pending'||g.st=='active');
  let hi=Math.max(...V.map(c=>c.h)),lo=Math.min(...V.map(c=>c.l));
  if(!SM.off){if(S.px){hi=Math.max(hi,S.px);lo=Math.min(lo,S.px)}if(live)[g.entry,g.sl,g.tp].forEach(p=>{hi=Math.max(hi,p);lo=Math.min(lo,p)})}
  const pd=(hi-lo)*0.06||1;hi+=pd;lo-=pd;
  const RX=W-64*kk,cw=RX/(V.length+3),X=i=>(i-s0)*cw+cw/2,Y=p=>H*(1-(p-lo)/(hi-lo));
  x.font=(10*kk)+'px monospace';x.textAlign='left';
  if($('sm_lq').checked){const used=[];
    for(const q of liqMap(R).filter(q=>q.p>lo&&q.p<hi).sort((a,b)=>b.w-a.w).slice(0,10)){
      const y=Y(q.p),col='#e0b341';
      x.globalAlpha=Math.min(1,0.3+q.w/9);x.strokeStyle=col;x.lineWidth=(0.8+q.w/3.5)*kk;x.setLineDash([2*kk,3*kk]);
      x.beginPath();x.moveTo(0,y);x.lineTo(RX,y);x.stroke();x.setLineDash([]);x.globalAlpha=1;
      const nr=used.find(u=>Math.abs(u.y-y)<13*kk);if(nr){nr.n++;continue}used.push({y,q,n:0})}
    x.fillStyle='#e0b341';
    for(const u of used)x.fillText((u.q.p>V[V.length-1].c?'BSL ':'SSL ')+u.q.type+' '+f2(u.q.p)+' '+'\u2605'.repeat(Math.min(5,Math.round(u.q.w/2)))+(u.n?' +'+u.n:''),4*kk,u.y-3*kk)}
  const st=Math.max(1,Math.round(V.length/5));x.fillStyle='#7f93b0';
  V.forEach((c,j)=>{if(j%st)return;const d=new Date(c.t).toISOString();x.fillText(d.substr(5,2)+'/'+d.substr(8,2)+' '+d.substr(11,5),Math.max(0,X(s0+j)-14*kk),H-3*kk)});
}
const _draw=smcDraw;smcDraw=function(){_draw();try{drawLiq()}catch(e){console.error(e)}};

/* ---------- gold: no free options feed, so show derivatives positioning of the PAXG perpetual (tracks gold) ---------- */
const DX={};
async function dxLoad(){
  const k=S.k,sy={PAXG:'PAXGUSDT',XAU:'PAXGUSDT'}[k];DX.k=k;DX.t=Date.now();DX.d=null;DX.err='';if(!sy)return;
  const g=u=>fetch('https://fapi.binance.com'+u).then(r=>r.json());
  try{const [pi,oh,ls,tk,kc]=await Promise.all([g('/fapi/v1/premiumIndex?symbol='+sy),g('/futures/data/openInterestHist?symbol='+sy+'&period=5m&limit=36'),g('/futures/data/globalLongShortAccountRatio?symbol='+sy+'&period=5m&limit=12'),g('/futures/data/takerlongshortRatio?symbol='+sy+'&period=5m&limit=12'),g('/fapi/v1/klines?symbol='+sy+'&interval=5m&limit=36')]);
    if(DX.k!=k)return;
    DX.d={fr:+pi.lastFundingRate*100,pr:(+pi.markPrice/+pi.indexPrice-1)*100,oi:Array.isArray(oh)?oh:[],ls:Array.isArray(ls)?ls:[],tk:Array.isArray(tk)?tk:[],px:Array.isArray(kc)&&kc.length?[+kc[0][1],+kc[kc.length-1][4]]:null};
  }catch(e){DX.err=e.message}
}
function dxRead(){const d=DX.d;if(!d)return null;const o=d.oi;
  const oc=o.length>1?(+o[o.length-1].sumOpenInterestValue/+o[0].sumOpenInterestValue-1)*100:null,pc=d.px?(d.px[1]/d.px[0]-1)*100:null;
  const lsr=d.ls.length?+d.ls[d.ls.length-1].longShortRatio:null,tkr=d.tk.length?+d.tk[d.tk.length-1].buySellRatio:null;
  let rd='not enough data';
  if(oc!=null&&pc!=null)rd=oc>0.2?(pc>0?'OI up + price up: new longs entering (bullish pressure)':'OI up + price down: new shorts entering (bearish pressure)'):oc<-0.2?(pc>0?'OI down + price up: short covering (weak rally)':'OI down + price down: longs closing (weak selloff)'):'OI flat: no new positioning';
  return{fr:d.fr,pr:d.pr,oc,pc,lsr,tkr,rd}}
const _opt=options;
options=function(){
  const h2=$('osum').closest('section').querySelector('h2');
  if(SYM[S.k].opt){h2.textContent='Options Flow (Deribit)';return _opt()}
  h2.textContent='Derivatives positioning (gold has no free options feed)';
  if(DX.k!=S.k||Date.now()-DX.t>30000)dxLoad();
  const r=dxRead();$('ot').innerHTML='';
  $('onote').textContent='Real gold options (GLD/GC) need a paid feed. This panel uses the PAXG perpetual on Binance (a gold-backed token) to read crowd positioning. Big gold prints are in Large trades below.';
  if(!r){$('osum').innerHTML=S.k!='NDX'?`<div class="note">${DX.err?'Could not load: '+DX.err:'Loading...'}</div>`:'<div class="note">No derivatives feed for this symbol.</div>';return}
  const row=(a,b,c)=>`<tr><td>${a}</td><td>${b}</td><td>${c}</td></tr>`;
  $('osum').innerHTML='<table><tr><th>Metric</th><th>Value</th><th>Reading</th></tr>'+
   row('Funding (per 8h)',`<b class="${r.fr>0?'g':'r'}">${r.fr.toFixed(4)}%</b>`,Math.abs(r.fr)<0.01?'neutral':r.fr>0?'crowded longs (longs pay)':'crowded shorts (shorts pay)')+
   row('Perp vs index',r.pr.toFixed(3)+'%',r.pr>0.05?'perp rich (bullish bias)':r.pr<-0.05?'perp cheap (bearish bias)':'in line')+
   row('Open interest, last 3h',r.oc==null?'-':`<b class="${r.oc>=0?'g':'r'}">${r.oc.toFixed(2)}%</b>`,r.rd)+
   row('Long/short accounts',r.lsr==null?'-':r.lsr.toFixed(2),r.lsr==null?'':r.lsr>1.5?'very long-heavy (contrarian risk)':r.lsr<0.7?'very short-heavy (squeeze risk)':'balanced')+
   row('Taker buy/sell',r.tkr==null?'-':`<b class="${r.tkr>=1?'g':'r'}">${r.tkr.toFixed(2)}</b>`,r.tkr==null?'':r.tkr>1.1?'aggressive buying':r.tkr<0.9?'aggressive selling':'balanced')+'</table>';
};

/* ---------- AI: taught ICT / SMC rules + all page data ---------- */
const KB=`DEFINITIONS (use exactly these):
- Swing high/low: candle whose high/low is the extreme of N candles on both sides. Trend: HH+HL = uptrend, LH+LL = downtrend, mixed = range. Higher timeframe trend outranks lower.
- BOS: close beyond the last swing in trend direction (continuation). CHoCH: first close beyond the last opposite swing (possible reversal). MSS: CHoCH with displacement (large impulse candles), the strongest reversal signal.
- Liquidity: buy-side (BSL) rests above swing highs, equal highs, previous day high; sell-side (SSL) below swing lows, equal lows, previous day low. Price is drawn to liquidity and often sweeps it (wick beyond, close back) before reversing. Equal highs/lows and untouched swings are the strongest pools.
- Order Block (OB): last opposite candle before the impulse that broke structure. Bullish OB = last bearish candle before an up-impulse (BUY zone); bearish OB = last bullish candle before a down-impulse (SELL zone). Valid only if fresh (not closed through), best after a liquidity sweep.
- FVG: three-candle gap, candle1 high < candle3 low (bullish) or candle1 low > candle3 high (bearish); price tends to return to fill it. IFVG: an FVG price closed through, so it flips role (broken bullish FVG becomes bearish resistance and vice versa).
- Premium/discount: split the dealing range at 50%. BUY zone = discount (below 50%) with a bullish OB/FVG; SELL zone = premium (above 50%) with a bearish OB/FVG. Never buy in premium or sell in discount.
- Support/resistance: levels with 2+ touches; broken resistance becomes support and vice versa.
- VWAP = session fair price: above = buyers control, below = sellers; a pullback to VWAP in trend direction adds confluence. MACD: histogram rising and line above signal = bullish momentum; divergence (price HH but MACD lower high) warns of reversal. MACD is only confirmation, never the reason for a trade.
- Candles: doji = indecision; hammer / long lower wick at a buy zone = rejection; shooting star / long upper wick at a sell zone = rejection; engulfing = momentum shift; marubozu = displacement; inside bar = compression.
VALID LONG: uptrend or bullish MSS on the trading timeframe, price in discount, entry at a fresh bullish OB/FVG/IFVG-support, sell-side sweep before, SL beyond the zone AND beyond the nearest sell-side pool, TP1 at the nearest buy-side pool, R:R >= 1.5, order flow not clearly bearish (delta, walls, large trades, funding/OI). SHORT is the mirror image.
REJECT when: against the higher timeframe without MSS, entry in the wrong half of the range, zone already mitigated, SL inside an obvious liquidity pool (it will be hunted), TP beyond a closer opposing wall/level, MACD+VWAP+flow all against, or no clear structure. When unsure, say there is no trade.
BIG MONEY (whales/institutions cannot be identified by name; infer from SIZE only): large prints = aggressive big orders; a standing bid/ask wall that absorbs trades without price moving = absorption (real); a wall that disappears without fills = spoof/fake; bid-heavy resting book with buyers lifting = support, ask-heavy = resistance; big buys/sells must agree with the structure bias to count; rising open interest with price shows new positions, falling shows closing. Only the visible order-book depth is seen (no hidden/iceberg orders). Treat all of this as probabilistic evidence, never as certainty.`;
const emaS=(a,n)=>{const k=2/(n+1),o=[];let e=a[0];for(const v of a){e=v*k+e*(1-k);o.push(e)}return o};
function indTxt(K,px,A){
  const c=K.map(x=>x.c),n=c.length-1,e12=emaS(c,12),e26=emaS(c,26),m=e12.map((v,i)=>v-e26[i]),sg=emaS(m,9),h=m.map((v,i)=>v-sg[i]),day=Math.floor(K[n].t/864e5);
  let pv=0,vv=0,hv=false;for(const q of K){if(Math.floor(q.t/864e5)!=day)continue;const w=q.v>0?q.v:1;if(q.v>0)hv=true;pv+=(q.h+q.l+q.c)/3*w;vv+=w}
  const vw=pv/vv,e50=emaS(c,50)[n];
  return `MACD(12,26,9): line ${m[n].toFixed(2)} signal ${sg[n].toFixed(2)} histogram ${h[n].toFixed(2)} (${h[n]>h[n-1]?'rising':'falling'}; line ${m[n]>sg[n]?'above':'below'} signal and ${m[n]>0?'above':'below'} zero; histogram 3 candles ago ${h[n-3].toFixed(2)}). Session VWAP${hv?'':' (no volume, equal-weighted)'} ${f2(vw)}: price ${px>vw?'above':'below'} by ${(Math.abs(px-vw)/A).toFixed(1)} ATR. EMA50 ${f2(e50)}: price ${px>e50?'above':'below'}.`}
function cName(c,p){const r=c.h-c.l||1e-9,b=Math.abs(c.c-c.o),u=c.h-Math.max(c.o,c.c),l=Math.min(c.o,c.c)-c.l,up=c.c>=c.o;
  if(p&&b>0&&c.h<=p.h&&c.l>=p.l)return 'inside bar';
  if(p&&up&&p.c<p.o&&c.c>=p.o&&c.o<=p.c&&b>Math.abs(p.c-p.o))return 'bullish engulfing';
  if(p&&!up&&p.c>p.o&&c.c<=p.o&&c.o>=p.c&&b>Math.abs(p.c-p.o))return 'bearish engulfing';
  if(b<=0.1*r)return 'doji';
  if(b>=0.9*r)return up?'bullish marubozu':'bearish marubozu';
  if(l>=2*b&&u<=0.35*b+0.1*r)return 'hammer (bullish rejection)';
  if(u>=2*b&&l<=0.35*b+0.1*r)return 'shooting star (bearish rejection)';
  if(u>=0.5*r)return 'long upper wick (selling pressure)';if(l>=0.5*r)return 'long lower wick (buying pressure)';
  return up?'bullish candle':'bearish candle'}
function swTxt(R){let h=null,l=null;for(const q of R.piv){if(q.t=='H'){q.g=h==null?'H':q.p>h?'HH':'LH';h=q.p}else{q.g=l==null?'L':q.p>l?'HL':'LL';l=q.p}}
  return R.piv.slice(-8).map(q=>`${q.g} ${f2(q.p)} (${R.n-1-q.i} candles ago)`).join(', ')}
function srLv(R){const a=R.piv.map(p=>p.p).sort((x,y)=>x-y),g=[];for(const v of a){const t=g[g.length-1];if(t&&v-t.mx<=0.25*R.A){t.c++;t.mx=v;t.s+=v}else g.push({c:1,mx:v,s:v})}return g.filter(t=>t.c>=2).map(t=>({p:t.s/t.c,c:t.c}))}
function whaleTxt(px,A){
  const m=merged(),lv=s=>[...m[s]].map(([l,q])=>({p:l*S.tick,usd:l*S.tick*q})).filter(o=>Math.abs(o.p-px)<=6*A),sum=a=>a.reduce((t,o)=>t+o.usd,0);
  const bi=lv('b'),ak=lv('a'),tp=a=>a.slice().sort((x,y)=>y.usd-x.usd).slice(0,5).map(o=>`${f2(o.p)} $${f(o.usd/1000)}K`).join('; ')||'none',bT=sum(bi),aT=sum(ak);
  const ws=Object.values(S.w).sort((a,b)=>b.q-a.q).slice(0,5).map(w=>`${w.s=='b'?'bid':'ask'} ${(w.l*S.tick).toFixed(dec())} $${f(w.l*S.tick*w.q/1000)}K, standing ${((Date.now()-w.t)/1000)|0}s`).join('; ')||'none';
  const bl=S.blocks.slice(0,10).map(b=>`${new Date(b.ts).toISOString().substr(11,8)} ${b.ex} ${b.buy?'BUY':'SELL'} $${f(b.usd/1000)}K @${f2(b.p)}`).join('; ')||'none';
  let bu=0,se=0;S.blocks.forEach(b=>b.buy?bu+=b.usd:se+=b.usd);
  const pl=S.logs.slice(0,4).map(l=>l.txt).join('; ')||'none';
  const op=SYM[S.k].opt&&S.opt.length?' Big option prints: '+S.opt.slice(0,6).map(o=>`${o.exp} ${o.strike}${o.cp} ${o.buy?'bought':'sold'} $${f(o.prem/1000)}K`).join('; ')+'.':'';
  return `Resting limit orders within 6 ATR (all selected exchanges, approx USD): bids total $${f(bT/1e6)}M vs asks $${f(aT/1e6)}M (${bT>aT*1.2?'bid-heavy':aT>bT*1.2?'ask-heavy':'balanced'}). Largest bids: ${tp(bi)}. Largest asks: ${tp(ak)}. Standing walls: ${ws}. Wall pull/fill log: ${pl}. Big prints: ${bl}. Big buys $${f(bu/1000)}K vs big sells $${f(se/1000)}K.${op}`}
function aiCtx(R,px){
  const K=R.K,n=K.length,A=R.A,LQ=liqMap(R),fm=q=>`${q.type} ${f2(q.p)} (${((q.p-px)/A).toFixed(1)} ATR, strength ${q.w.toFixed(1)})`;
  const ab=LQ.filter(q=>q.p>px).sort((a,b)=>a.p-b.p).slice(0,6).map(fm).join('; ')||'none',bl=LQ.filter(q=>q.p<=px).sort((a,b)=>b.p-a.p).slice(0,6).map(fm).join('; ')||'none';
  const sr=srLv(R),rs=sr.filter(q=>q.p>px).sort((a,b)=>a.p-b.p).slice(0,3).map(q=>`${f2(q.p)} (${q.c} touches)`).join('; ')||'none',su=sr.filter(q=>q.p<=px).sort((a,b)=>b.p-a.p).slice(0,3).map(q=>`${f2(q.p)} (${q.c} touches)`).join('; ')||'none';
  const en={OB:$('sm_zo').checked,FVG:$('sm_zf').checked,IFVG:$('sm_zi').checked};
  const zn=R.zs.filter(z=>z.fresh&&en[z.kind]).map(z=>[z,(z.lo+z.hi)/2]).sort((a,b)=>Math.abs(a[1]-px)-Math.abs(b[1]-px)).slice(0,8).map(([z,c])=>`${z.d>0?'bullish':'bearish'} ${z.kind} ${f2(z.lo)}-${f2(z.hi)} = ${z.d>0?'BUY':'SELL'} zone, ${((c-px)/A).toFixed(1)} ATR from price, ${z.t} retests`).join('; ')||'none';
  const W=K.slice(-100),rh=Math.max(...W.map(c=>c.h)),rl=Math.min(...W.map(c=>c.l)),pct=(px-rl)/(rh-rl)*100;
  const cn=K.slice(-6).map((c,i,a)=>cName(c,a[i-1]||K[n-7])).join(', ');
  const T=({XAU:'XAUUSD',NDX:'NASDAQ100',BTC:'BTCUSD'})[S.k],t=T&&TD[T]&&!TD[T].err?TD[T]:null,P=prof();
  const fp=Object.keys(S.can).map(Number).sort((a,b)=>b-a).slice(0,3).map(k=>{let s=0,b=0;for(const l in S.can[k]){s+=S.can[k][l][0];b+=S.can[k][l][1]}return `${new Date(k*1000).toISOString().substr(11,5)} sell ${f(s)} buy ${f(b)} delta ${f(b-s)}`}).join(' | ')||'no data';
  const wl=Object.values(S.w).sort((a,b)=>b.q-a.q).slice(0,5).map(w=>`${w.s=='b'?'bid':'ask'} wall ${(w.l*S.tick).toFixed(dec())} size ${f(w.q)} age ${((Date.now()-w.t)/1000)|0}s`).join('; ')||'none';
  let bu=0,se=0;S.blocks.forEach(b=>b.buy?bu+=b.usd:se+=b.usd);
  const x=dxRead(),dv=x?`Derivatives (PAXG perp): funding ${x.fr.toFixed(4)}%/8h, OI 3h ${x.oc==null?'n/a':x.oc.toFixed(2)+'%'}, long/short ${x.lsr??'n/a'}, taker buy/sell ${x.tkr??'n/a'}; ${x.rd}.`:'';
  const op=SYM[S.k].opt?` Options flow: bullish $${f((S.tot.bC+S.tot.sP)/1000)}K vs bearish $${f((S.tot.bP+S.tot.sC)/1000)}K.`:'';
  const ev=R.ev.slice(-5).map(e=>`${e.k} ${e.d>0?'up':'down'} at ${f2(e.lvl)} (${n-1-e.i} candles ago)`).join('; ');
  return `Symbol ${S.k}, timeframe ${SM.iv}, price ${f2(px)}, ATR ${f2(A)}.
STRUCTURE: trading-timeframe trend ${R.tr>0?'bullish':R.tr<0?'bearish':'neutral'}, higher timeframe ${SM.hb>0?'bullish':SM.hb<0?'bearish':'neutral'}. Swings (oldest first, labelled HH/HL/LH/LL): ${swTxt(R)}. Recent breaks: ${ev}.
DEALING RANGE (last 100 candles): ${f2(rl)} - ${f2(rh)}, equilibrium ${f2((rl+rh)/2)}, price at ${pct.toFixed(0)}% (${pct<50?'DISCOUNT: buy zone side':'PREMIUM: sell zone side'}).
ZONES (fresh): ${zn}
SUPPORT: ${su}. RESISTANCE: ${rs}.
LIQUIDITY ABOVE: ${ab}
LIQUIDITY BELOW: ${bl}
INDICATORS: ${indTxt(K,px,A)}
LAST 6 CANDLES (oldest first): ${cn}.
TREND DASHBOARD: ${t?`1H ${t.H.st}, 4H ${t.H4.st}, 1D ${t.D.st} (1 up, -1 down, 0 range), RSI1D ${t.D.rsi.toFixed(0)}, prev day H/L ${f2(t.pdH)}/${f2(t.pdL)}, daily ATR ${f2(t.a)}`:'unavailable'}.
ORDER FLOW (last 3 candles, all exchanges): ${fp}. Volume profile: ${P?`POC ${(P.poc*S.tick).toFixed(dec())}, value area ${(P.val*S.tick).toFixed(dec())}-${(P.vah*S.tick).toFixed(dec())}`:'n/a'}. Live walls: ${wl}. Large trades: buys $${f(bu/1000)}K vs sells $${f(se/1000)}K. ${dv}${op}
WHALES / BIG MONEY (inferred from size): ${whaleTxt(px,A)}
LAST 30 CLOSED CANDLES (o/h/l/c, oldest first): ${K.slice(-30).map(c=>[c.o,c.h,c.l,c.c].map(v=>+v.toFixed(2)).join('/')).join(' | ')}`;
}
async function llm(sys,msg){
  const body=JSON.stringify({model:'openai',temperature:0.2,messages:[{role:'system',content:sys},{role:'user',content:msg}]});let err='';
  for(const u of ['https://text.pollinations.ai/openai','https://text.pollinations.ai/']){
    const c=new AbortController(),to=setTimeout(()=>c.abort(),40000);
    try{const r=await fetch(u,{method:'POST',headers:{'Content-Type':'application/json'},signal:c.signal,body});
      if(!r.ok)throw new Error('HTTP '+r.status);const tx=await r.text();let t=tx;
      try{const j=JSON.parse(tx);t=(j.choices&&j.choices[0].message.content)||j.content||tx}catch(_){}
      if(t&&t.length>2)return t}catch(e){err=e.name=='AbortError'?'timeout':e.message}finally{clearTimeout(to)}}
  throw new Error(err||'empty reply')}
function knownTP(R,L,p,px){const A=R.A,c=[...liqMap(R).map(q=>q.p),...srLv(R).map(q=>q.p),...R.zs.filter(z=>z.fresh&&z.d==(L?-1:1)).map(z=>L?z.lo:z.hi)];return c.some(v=>Math.abs(v-p)<=0.25*A&&(L?v>px:v<px))}
async function smcAi(g,R,px,b){
  g.ai={v:'checking'};const L=g.side>0;
  try{
    const sys='You are a strict ICT/SMC + order-flow + big-money reviewer. '+KB+'\nYou receive ALL data the trader sees. Decide:\n- NOT_LOGICAL ONLY if the DIRECTION is wrong (against structure/higher timeframe without MSS), the entry is in the wrong half of the range, or no valid zone exists.\n- ADJUST if the direction is right but entry zone, stop or TP1 is poor: choose entry inside ANY fresh zone from the ZONES list that matches the trade direction (you may pick a different zone than proposed); stop beyond that zone AND beyond the nearest same-side liquidity pool; TP1 exactly at a price from the LIQUIDITY / SUPPORT / RESISTANCE lists or the edge of an opposing zone. Use ONLY prices from the lists; no invented numbers.\n- LOGICAL if it is already good.\nBig-money data (large prints, walls in USD, book imbalance) must be used as evidence for or against. Reply JSON only: {"verdict":"LOGICAL"|"ADJUST"|"NOT_LOGICAL","entry":number|null,"sl":number|null,"tp":number|null,"reason":"2 short sentences in Arabic: which liquidity is targeted, why the stop is there, and what the big money shows"}';
    const msg=aiCtx(R,px)+`\nPROPOSED: ${L?'BUY':'SELL'} entry ${f2(g.entry)} (${g.st=='active'?'market':'limit'}), stop ${f2(g.sl)}, TP1 ${f2(g.tp)}, R:R ${g.rr.toFixed(2)}, zone ${g.zk} ${f2(g.zlo)}-${f2(g.zhi)}, shifts ${g.kinds}. Checks passed: ${g.checks.filter(c=>c.ok).map(c=>c.y).join('; ')}. Failed: ${g.checks.filter(c=>!c.ok).map(c=>c.n).join('; ')||'none'}.`;
    const t=await llm(sys,msg),o=JSON.parse(t.match(/\{[\s\S]*\}/)[0]),vd=String(o.verdict).trim().toUpperCase(),why=String(o.reason||'').slice(0,320);
    if(vd=='NOT_LOGICAL'){g.ai={v:'no',why};if(g.st=='pending'||g.st=='active'){SM.rej={k:g.k,side:L?'BUY':'SELL',why};smcEnd(g,'rejected')}}
    else{let adj=false,note='';
      if(vd=='ADJUST'){const e=+o.entry,s=+o.sl,p=+o.tp,A=R.A,rk=Math.abs(e-s),en={OB:$('sm_zo').checked,FVG:$('sm_zf').checked,IFVG:$('sm_zi').checked};
        const z=R.zs.find(z=>z.fresh&&en[z.kind]&&z.d==g.side&&e>=z.lo-0.15*A&&e<=z.hi+0.15*A&&(L?s<=z.lo-0.1*A:s>=z.hi+0.1*A));
        const side=[e,s,p].every(isFinite)&&(L?(s<e&&e<p&&e<=px+0.1*A):(s>e&&e>p&&e>=px-0.1*A));
        if(side&&z&&rk>=0.5*A&&rk<=4*A&&Math.abs(p-e)/rk>=1.2&&Math.abs(e-px)<=4*A&&knownTP(R,L,p,px)){
          g.entry=e;g.sl=s;g.tp=p;g.rr=Math.abs(p-e)/rk;g.zk=z.kind;g.zlo=z.lo;g.zhi=z.hi;
          const act=L?px<=e:px>=e;g.st=act?'active':'pending';g.ta=act?Date.now():0;adj=true}
        else note='(\u0631\u064f\u0641\u0636 \u062a\u0639\u062f\u064a\u0644 \u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064a: \u0627\u0644\u062f\u062e\u0648\u0644 \u062e\u0627\u0631\u062c \u0645\u0646\u0637\u0642\u0629 \u0635\u0627\u0644\u062d\u0629 \u0623\u0648 \u0627\u0644\u0648\u0642\u0641 \u0644\u064a\u0633 \u062e\u0644\u0641\u0647\u0627 \u0623\u0648 \u0627\u0644\u0647\u062f\u0641 \u0644\u064a\u0633 \u0639\u0646\u062f \u0645\u0633\u062a\u0648\u0649 \u0645\u0639\u0631\u0648\u0641) '}
      g.ai={v:'ok',why:(adj?'\u062a\u0645 \u062a\u0639\u062f\u064a\u0644 \u0627\u0644\u0645\u0633\u062a\u0648\u064a\u0627\u062a: ':'')+note+why};
      smcNote(`${g.k} ${L?'BUY':'SELL'} ${g.st=='active'?'now':'limit'} ${f2(g.entry)} SL ${f2(g.sl)} TP1 ${f2(g.tp)} (${g.grade}, AI${adj?' adjusted':''})`)}
  }catch(e){g.ai={v:'na',why:'AI error: '+e.message};smcNote(`${g.k} ${L?'BUY':'SELL'} ${g.st=='active'?'now':'limit'} ${f2(g.entry)} SL ${f2(g.sl)} TP1 ${f2(g.tp)} (${g.grade})`)}
  sigSave();
}
$('ai_rd').onclick=async()=>{
  if(!SM.R||SM.k!=S.k)return;const R=SM.R,px=S.px||R.K[R.K.length-1].c,o=$('ai_out');
  o.textContent='⏳ AI is reading structure, liquidity and flow...';
  const sys='You are an ICT/SMC and order-flow analyst. '+KB+'\nUse ONLY the data given. Reply in Arabic, short and structured: 1) الاتجاه (HH/HL/LH/LL وBOS/CHoCH/MSS) 2) أين السيولة فوق السعر وتحته 3) مناطق الشراء والبيع (OB/FVG/IFVG) ودعم/مقاومة وهل السعر في Premium أم Discount 4) تأكيد أو تعارض VWAP وMACD، وماذا تفعل الأموال الكبيرة (صفقات كبيرة وأوامر معلقة بالدولار وهل هي حقيقية أم سحب) 5) السيناريو الأرجح: دخول ووقف وهدف أول من المستويات المعطاة فقط 6) ما يلغي السيناريو. If mixed, say there is no clear trade. Never promise profit.';
  try{o.textContent=await llm(sys,aiCtx(R,px))}catch(e){o.textContent='AI unavailable: '+e.message}};
