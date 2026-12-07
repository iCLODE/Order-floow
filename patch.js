/* PATCH v3.3 - REPLACES the old patch.js completely (select all, paste this) */
document.head.insertAdjacentHTML('beforeend','<style>#fp{max-height:420px;overflow:auto}section.fps{align-self:start}#ai_out{white-space:pre-wrap;margin-top:8px}#ai_st{margin-top:8px;font-size:12px}#ai_stat{margin-top:6px;font-size:12px}#ai_stat table{width:100%;margin-top:4px}#nw_bar{position:fixed;top:8px;left:50%;transform:translateX(-50%);z-index:9999;background:#2a0d10;border:1px solid #e5484d;color:#ffd7d9;padding:8px 14px;border-radius:8px;font:13px/1.6 system-ui,sans-serif;box-shadow:0 4px 18px #0008;max-width:92vw;text-align:center}</style>');
document.body.insertAdjacentHTML('beforeend','<div id="nw_bar" hidden dir="auto"></div>');
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

const SC={minRisk:0.5,maxRisk:2.5,minRR:1.3,maxTP:5,maxEntry:2.5,minConf:60,gap:90000,refresh:240000};

['hm','wl'].forEach(i=>{$(i).closest('section').hidden=true});
$('fp').closest('section').classList.add('fps');
heat=function(){};

document.querySelectorAll('label,button,option,th').forEach(e=>{if(/macd/i.test(e.textContent)&&e.textContent.length<40)e.hidden=true});

const TDIV={'1m':'1min','5m':'5min','15m':'15min','1h':'1h','4h':'4h'};
smcKl=async function(k,iv,lim){
  lim=Math.max(lim,600);const c=SYM[k],T=[];
  if(k=='XAU'&&typeof KEY=='function'&&KEY()&&TDIV[iv]){
    T.push(async()=>{
      const sym=(typeof tdOf=='function'?tdOf('XAUUSD'):'XAU/USD');
      const j=await tdGet([sym],TDIV[iv],Math.min(lim,1000));
      const d=j&&j[sym];
      if(!d||d.status=='error'||!Array.isArray(d.values)||d.values.length<60)throw new Error((d&&d.message)||'TD XAU failed');
      const rows=tdParse(d.values).map(x=>({t:x.t,o:x.o,h:x.h,l:x.l,c:x.c,v:0,src:'td'}));
      if(iv==$('sm_tf').value)SM.xauTd=true;
      return rows;
    });
  }
  if(c.bn)T.push(async()=>{const a=await(await fetch(`https://fapi.binance.com/fapi/v1/klines?symbol=${c.bn.toUpperCase()}&interval=${iv}&limit=${lim}`)).json();if(!Array.isArray(a)||a.length<60)throw 0;return a.map(x=>({t:+x[0],o:+x[1],h:+x[2],l:+x[3],c:+x[4],v:+x[5]}))});
  if(c.bg)T.push(async()=>{const j=await fj(`https://api.bitget.com/api/v2/mix/market/candles?symbol=${c.bg}&productType=usdt-futures&granularity=${BGIV[iv]}&limit=${Math.min(lim,1000)}`);if(!j.data||j.data.length<60)throw 0;return j.data.map(x=>({t:+x[0],o:+x[1],h:+x[2],l:+x[3],c:+x[4],v:+x[5]})).sort((a,b)=>a.t-b.t)});
  if(k=='NDX')T.push(()=>kl('xyz:XYZ100',iv,lim));
  if(c.bx)T.push(()=>kl(c.bx,iv,lim));
  if(k=='XAU'&&iv==$('sm_tf').value)SM.xauTd=false;
  for(const t of T){try{return await t()}catch(_){}}
  throw new Error('no candle source reachable for '+k);
};

function smcPx(R){
  const K=(R&&R.K)||SM.K;
  if(S&&S.k=='XAU'&&SM.xauTd&&K&&K.length)return K[K.length-1].c;
  if(S&&S.px)return S.px;
  if(K&&K.length)return K[K.length-1].c;
  return 0;
}

const TZ={Asia:['Asia/Tokyo',9,18,'#5ea0ff'],London:['Europe/London',8,17,'#ffb347'],'New York':['America/New_York',8,17,'#ff7ab8']};
const TF={},SCc={};
for(const k in TZ)TF[k]=new Intl.DateTimeFormat('en-GB',{timeZone:TZ[k][0],weekday:'short',hour:'2-digit',hourCycle:'h23'});
function inSes(nm,t){const hk=nm+Math.floor(t/36e5);if(hk in SCc)return SCc[hk];
  const s=TF[nm].format(new Date(t)),h=+(s.match(/(\d{2})\s*$/)||s.match(/(\d{2})/)||[0,-1])[1],v=!/Sat|Sun/.test(s)&&h>=TZ[nm][1]&&h<TZ[nm][2];SCc[hk]=v;return v}
function drawSes(x,K,s0,e1,X,Y,cw,kk,RX){
  if(K.length>1&&K[K.length-1].t-K[K.length-2].t>=4*36e5)return;
  let row=0;x.setLineDash([]);
  for(const nm in TZ){row++;const col=TZ[nm][3];let st=-1;
    const box=(a,b)=>{if(b<s0)return;let hi=-1e18,lo=1e18;for(let i=a;i<=b;i++){if(K[i].h>hi)hi=K[i].h;if(K[i].l<lo)lo=K[i].l}
      const x0=Math.max(0,X(a)-cw/2),x1=Math.min(RX,X(b)+cw/2),y0=Y(hi),y1=Y(lo);if(x1<=x0)return;
      x.globalAlpha=1;x.strokeStyle=col;x.lineWidth=1.6*kk;x.strokeRect(x0,y0,x1-x0,y1-y0);
      x.fillStyle=col;x.fillText(nm+' open '+new Date(K[a].t).toISOString().substr(11,5)+'Z',x0+4*kk,y1-4*kk-(row-1)*12*kk)};
    for(let i=Math.max(0,s0-200);i<=e1;i++){
      const on=i<e1&&inSes(nm,K[i].t);
      if(on&&st<0)st=i;
      if(!on&&st>=0){box(st,i-1);st=-1}}}
  x.globalAlpha=1}
function openNow(){const t=Date.now();return Object.keys(TZ).filter(n=>inSes(n,t))}

const NW={ev:[],t:0,err:''};
try{const c=JSON.parse(localStorage.getItem('nw_cache')||'null');if(c&&Date.now()-c.t<6*36e5){NW.ev=c.ev;NW.t=c.t}}catch(_){}
async function nwLoad(){
  const base='https://nfs.faireconomy.media/ff_calendar_thisweek.json';
  for(const u of [base,'https://api.allorigins.win/raw?url='+encodeURIComponent(base),'https://corsproxy.io/?'+encodeURIComponent(base)]){
    const c=new AbortController(),to=setTimeout(()=>c.abort(),15000);
    try{const r=await fetch(u,{signal:c.signal});if(!r.ok)throw new Error('HTTP '+r.status);const j=await r.json();if(!Array.isArray(j))throw new Error('bad feed');
      NW.ev=j.filter(e=>String(e.impact).toLowerCase()=='high').map(e=>({t:Date.parse(e.date),c:e.country,n:e.title,f:e.forecast,p:e.previous})).filter(e=>isFinite(e.t)).sort((a,b)=>a.t-b.t);
      NW.t=Date.now();NW.err='';try{localStorage.setItem('nw_cache',JSON.stringify({t:NW.t,ev:NW.ev}))}catch(_){}return true}
    catch(e){NW.err=e.name=='AbortError'?'timeout':e.message}finally{clearTimeout(to)}}
  return false}
function nwActive(now){return NW.ev.filter(e=>now>=e.t-6e5&&now<=e.t+6e5)}
function nwBlock(){return nwActive(Date.now()).length>0}
function nwTick(){const now=Date.now(),a=nwActive(now),b=$('nw_bar');if(!b)return;
  if(!a.length){b.hidden=true;return}
  b.hidden=false;
  b.innerHTML=a.map(e=>{const d=e.t-now,m=Math.floor(Math.abs(d)/6e4),s=Math.floor(Math.abs(d)%6e4/1e3),tm=new Date(e.t).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
    return `🔴 <b>${esc(e.c)}</b> ${esc(e.n)} - ${tm} - ${d>0?'in '+m+'m '+s+'s':'released '+m+'m '+s+'s ago'}${e.f||e.p?` (forecast ${esc(e.f||'-')}, previous ${esc(e.p||'-')})`:''}`}).join('<br>')}
setInterval(nwTick,1000);
(async()=>{while(1){const ok=await nwLoad();await new Promise(r=>setTimeout(r,ok?30*6e4:2*6e4))}})();

const ST={a:[]};
try{ST.a=JSON.parse(localStorage.getItem('ai_stats_v1')||'[]')}catch(_){}
function stSave(){try{localStorage.setItem('ai_stats_v1',JSON.stringify(ST.a.slice(-300)))}catch(_){}}
function stRender(){const el=$('ai_stat');if(!el)return;
  const w=ST.a.filter(x=>x.r=='W').length,l=ST.a.filter(x=>x.r=='L').length,n=w+l,net=ST.a.reduce((t,x)=>t+(x.r=='W'?x.R:-1),0);
  const rows=ST.a.slice(-8).reverse().map(x=>`<tr><td>${new Date(x.t).toLocaleString([],{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'})}</td><td>${esc(x.k)}</td><td>${x.s}</td><td>${x.e}</td><td class="${x.r=='W'?'g':'r'}">${x.r=='W'?'+'+x.R.toFixed(2)+'R':'-1R'}</td></tr>`).join('');
  el.innerHTML=`<b>Rule-based trades:</b> ✅ ${w} wins | ❌ ${l} losses | win rate ${n?Math.round(w/n*100):0}% | net ${net>=0?'+':''}${net.toFixed(2)}R <button id="ai_rs">reset</button>`+(rows?`<table><tr><th>Time</th><th>Symbol</th><th>Side</th><th>Entry</th><th>Result</th></tr>${rows}</table>`:'');
  $('ai_rs').onclick=()=>{if(confirm('Reset win/loss statistics?')){ST.a=[];stSave();stRender()}}}
function recStat(g,r){
  if(!g||!g.entry||g.st=='pending')return;
  const px=smcPx(SM.R);
  const s=String(r==null?'':(typeof r=='object'?(r.res||r.r||r.st||''):r)).toLowerCase();let res=null;
  if(/\b(tp\d?|win|won|target|profit)/.test(s))res='W';else if(/\b(sl|stop|loss|lost)/.test(s))res='L';
  else if(g.st=='active'&&px){const L=g.side>0;if(L?px>=g.tp:px<=g.tp)res='W';else if(L?px<=g.sl:px>=g.sl)res='L'}
  if(!res)return;
  const id=[g.k,g.side,g.entry,g.sl,g.tp,g.ta||0].join('|');if(ST.a.some(x=>x.id==id))return;
  ST.a.push({id,t:Date.now(),k:g.k,s:g.side>0?'BUY':'SELL',e:+(+g.entry).toFixed(2),r:res,R:res=='W'?Math.abs(g.tp-g.entry)/Math.abs(g.entry-g.sl):1});stSave();stRender()}
const _end=smcEnd;
smcEnd=function(g,r){try{recStat(g,r)}catch(e){console.error(e)} return _end.apply(this,arguments)};

['sm_zo','sm_zi'].forEach(i=>$(i).addEventListener('change',()=>smcRun()));
$('sm_zs').parentElement.insertAdjacentHTML('afterend','<label style="display:flex;gap:5px;align-items:center;color:var(--mu)"><input type="checkbox" id="sm_lq" checked>Liquidity levels</label><label style="display:flex;gap:5px;align-items:center;color:var(--mu)"><input type="checkbox" id="sm_ss" checked>Sessions</label><button id="ai_rd">AI market read</button>');
$('sm_lq').onchange=()=>smcDraw();
$('sm_ss').onchange=()=>smcDraw();
$('sm_cv').insertAdjacentHTML('afterend','<div id="ai_st" class="d" dir="auto"></div><div id="ai_stat" class="d" dir="auto"></div><div id="ai_out" class="d" dir="auto"></div>');
stRender();

function liqMap(R){
  const K=R.K,A=R.A,n=K.length,px=smcPx(R),out=[],H=[],L=[];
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

function drawLiq(){
  const R=SM.R;if(!R||SM.k!=S.k)return;
  const cv=$('sm_cv'),x=cv.getContext('2d'),W=cv.width,H=cv.height,kk=W/(cv.clientWidth||W),K=R.K,NB=+$('sm_nb').value||90;
  const e1=K.length-SM.off,s0=Math.max(0,e1-NB),V=K.slice(s0,e1),g=SIG.cur[sk()],live=g&&(g.st=='pending'||g.st=='active'),px=smcPx(R);
  let hi=Math.max(...V.map(c=>c.h)),lo=Math.min(...V.map(c=>c.l));
  if(!SM.off){if(px){hi=Math.max(hi,px);lo=Math.min(lo,px)}if(live)[g.entry,g.sl,g.tp].forEach(p=>{hi=Math.max(hi,p);lo=Math.min(lo,p)})}
  const pd=(hi-lo)*0.06||1;hi+=pd;lo-=pd;
  const RX=W-64*kk,cw=RX/(V.length+3),X=i=>(i-s0)*cw+cw/2,Y=p=>H*(1-(p-lo)/(hi-lo));
  x.font=(10*kk)+'px monospace';x.textAlign='left';
  if($('sm_ss')&&$('sm_ss').checked)try{drawSes(x,K,s0,e1,X,Y,cw,kk,RX)}catch(e){console.error(e)}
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

const KB=`DEFINITIONS (use exactly these):
- Swing high/low: candle whose high/low is the extreme of N candles on both sides. Trend: HH+HL = uptrend, LH+LL = downtrend, mixed = range. Higher timeframe trend outranks lower.
- BOS: close beyond the last swing in trend direction (continuation). CHoCH: first close beyond the last opposite swing (possible reversal). MSS: CHoCH with displacement (large impulse candles), the strongest reversal signal.
- Liquidity: buy-side (BSL) rests above swing highs, equal highs, previous day high; sell-side (SSL) below swing lows, equal lows, previous day low. Price is drawn to liquidity and often sweeps it (wick beyond, close back) before reversing. Equal highs/lows and untouched swings are the strongest pools.
- Order Block (OB): last opposite candle before the impulse that broke structure. Bullish OB = last bearish candle before an up-impulse (BUY zone); bearish OB = last bullish candle before a down-impulse (SELL zone). Valid only if fresh (not closed through), best after a liquidity sweep.
- FVG: three-candle gap, candle1 high < candle3 low (bullish) or candle1 low > candle3 high (bearish); price tends to return to fill it. IFVG: an FVG price closed through, so it flips role (broken bullish FVG becomes bearish resistance and vice versa).
- Premium/discount: split the dealing range at 50%. BUY zone = discount (below 50%) with a bullish OB/FVG; SELL zone = premium (above 50%) with a bearish OB/FVG. Never buy in premium or sell in discount.
- Support/resistance: levels with 2+ touches; broken resistance becomes support and vice versa.
- VWAP = session fair price: above = buyers control, below = sellers; a pullback to VWAP in trend direction adds confluence. EMA50 = dynamic trend filter.
- Footprint: delta = aggressive buy volume minus aggressive sell volume per candle / price level. Stacked buy imbalances (buy volume >= 3x the sell volume one level below) show aggressive buyers; stacked sell imbalances the opposite. Absorption = heavy volume at a level with little price progress (a reversal clue at a zone). Delta divergence = price makes a new extreme but delta does not confirm (weak move). Delta agreeing with the move = real participation.
- Candles: doji = indecision; hammer / long lower wick at a buy zone = rejection; shooting star / long upper wick at a sell zone = rejection; engulfing = momentum shift; marubozu = displacement; inside bar = compression.
VALID LONG: uptrend or bullish MSS on the trading timeframe, price in discount, entry at a fresh bullish OB/FVG/IFVG-support, sell-side sweep before, SL beyond the zone AND beyond the nearest sell-side pool, TP1 at the nearest buy-side pool, R:R >= 1.3, footprint / order flow not clearly bearish (delta, imbalances, walls, large trades, funding/OI). SHORT is the mirror image.
REJECT when: against the higher timeframe without MSS, entry in the wrong half of the range, zone already mitigated, SL inside an obvious liquidity pool (it will be hunted), TP beyond a closer opposing wall/level, VWAP + footprint + flow all against, red news within 10 minutes, or no clear structure. When unsure, say there is no trade.
BIG MONEY (whales/institutions cannot be identified by name; infer from SIZE only): large prints = aggressive big orders; a standing bid/ask wall that absorbs trades without price moving = absorption (real); a wall that disappears without fills = spoof/fake; bid-heavy resting book with buyers lifting = support, ask-heavy = resistance; big buys/sells must agree with the structure bias to count; rising open interest with price shows new positions, falling shows closing. Only the visible order-book depth is seen (no hidden/iceberg orders). Treat all of this as probabilistic evidence, never as certainty.`;

const SCALP=`
SCALP RULES (medium-range scalping = holding from several minutes up to about 2 hours on the selected timeframe):
- Entry: limit inside a fresh OB / FVG / IFVG that matches the direction (or at market if price is already inside it), at most ${SC.maxEntry} ATR away from price.
- Stop: beyond the zone AND beyond the nearest same-side liquidity pool / swing; distance from entry ${SC.minRisk} to ${SC.maxRisk} ATR.
- TP1: a price taken EXACTLY from the LIQUIDITY / SUPPORT / RESISTANCE lists or the edge of an opposing zone, ${SC.minRR} to ${SC.maxTP} ATR from entry, never beyond a closer opposing wall or level. R:R at least ${SC.minRR} (prefer 1.8 or more).
- Confirmation: use the footprint (delta, stacked imbalances, absorption at the zone, delta divergence), large prints, walls, funding / OI, VWAP and the higher timeframe. Prefer setups after a liquidity sweep or a displacement.
- Do NOT trade: within 10 minutes before or after red news, against the higher timeframe without MSS, in the wrong half of the dealing range, in the middle of the range without a zone, or when the evidence conflicts. Most of the time the right answer is NONE: quality over quantity.
- Do not repeat a setup that just lost; look at RECENT AI TRADES.`;

const emaS=(a,n)=>{const k=2/(n+1),o=[];let e=a[0];for(const v of a){e=v*k+e*(1-k);o.push(e)}return o};
function indTxt(K,px,A){
  const c=K.map(x=>x.c),n=c.length-1,day=Math.floor(K[n].t/864e5);
  let pv=0,vv=0,hv=false;for(const q of K){if(Math.floor(q.t/864e5)!=day)continue;const w=q.v>0?q.v:1;if(q.v>0)hv=true;pv+=(q.h+q.l+q.c)/3*w;vv+=w}
  const vw=pv/vv,e50=emaS(c,50)[n];
  return `Session VWAP${hv?'':' (no volume, equal-weighted)'} ${f2(vw)}: price ${px>vw?'above':'below'} by ${(Math.abs(px-vw)/A).toFixed(1)} ATR. EMA50 ${f2(e50)}: price ${px>e50?'above':'below'}.`}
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
function fpTxt(){
  const ks=Object.keys(S.can).map(Number).sort((a,b)=>b-a).slice(0,6).reverse();if(!ks.length)return 'no data';let cum=0;
  const rows=ks.map(k=>{const lv=S.can[k];let s=0,b=0,mx=0,mp=0,bi=0,si=0;const ls=Object.keys(lv).map(Number).sort((a,b)=>a-b);
    for(const l of ls){const sv=lv[l][0],bv=lv[l][1];s+=sv;b+=bv;if(sv+bv>mx){mx=sv+bv;mp=l}
      const lo=lv[l-1],up=lv[l+1];if(lo&&bv>0&&bv>=3*lo[0])bi++;if(up&&sv>0&&sv>=3*up[1])si++}
    cum+=b-s;return `${new Date(k*1000).toISOString().substr(11,5)} buy ${f(b)} sell ${f(s)} delta ${f(b-s)} heaviest level ${(mp*S.tick).toFixed(dec())} buy-imbalances ${bi} sell-imbalances ${si}`});
  return rows.join(' | ')+` | cumulative delta ${f(cum)}`}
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
  const wl=Object.values(S.w).sort((a,b)=>b.q-a.q).slice(0,5).map(w=>`${w.s=='b'?'bid':'ask'} wall ${(w.l*S.tick).toFixed(dec())} size ${f(w.q)} age ${((Date.now()-w.t)/1000)|0}s`).join('; ')||'none';
  let bu=0,se=0;S.blocks.forEach(b=>b.buy?bu+=b.usd:se+=b.usd);
  const x=dxRead(),dv=x?`Derivatives (PAXG perp): funding ${x.fr.toFixed(4)}%/8h, OI 3h ${x.oc==null?'n/a':x.oc.toFixed(2)+'%'}, long/short ${x.lsr??'n/a'}, taker buy/sell ${x.tkr??'n/a'}; ${x.rd}.`:'';
  const op=SYM[S.k].opt?` Options flow: bullish $${f((S.tot.bC+S.tot.sP)/1000)}K vs bearish $${f((S.tot.bP+S.tot.sC)/1000)}K.`:'';
  const ev=R.ev.slice(-5).map(e=>`${e.k} ${e.d>0?'up':'down'} at ${f2(e.lvl)} (${n-1-e.i} candles ago)`).join('; ');
  const now=Date.now(),nx=NW.ev.filter(e=>e.t>now-6e5&&e.t<now+3*36e5).slice(0,4).map(e=>`${e.c} ${e.n} ${e.t>now?'in '+Math.round((e.t-now)/6e4)+' min':'released '+Math.round((now-e.t)/6e4)+' min ago'}`).join('; ')||'none in the next 3 hours';
  const rec=ST.a.slice(-5).map(q=>`${q.s} ${q.e} ${q.r=='W'?'WIN':'LOSS'}`).join('; ')||'none yet';
  return `Symbol ${S.k}, timeframe ${SM.iv}, price ${f2(px)}, ATR ${f2(A)}. UTC now ${new Date().toISOString().substr(0,16)}Z. Sessions open now: ${openNow().join(', ')||'none'}. RED NEWS: ${nx}${nwBlock()?' (INSIDE THE 10-MINUTE NEWS WINDOW: answer NONE)':''}. STRUCTURE: trading-timeframe trend ${R.tr>0?'bullish':R.tr<0?'bearish':'neutral'}, higher timeframe ${SM.hb>0?'bullish':SM.hb<0?'bearish':'neutral'}. Swings (oldest first, labelled HH/HL/LH/LL): ${swTxt(R)}. Recent breaks: ${ev}. DEALING RANGE (last 100 candles): ${f2(rl)} - ${f2(rh)}, equilibrium ${f2((rl+rh)/2)}, price at ${pct.toFixed(0)}% (${pct<50?'DISCOUNT: buy zone side':'PREMIUM: sell zone side'}). ZONES (fresh): ${zn} SUPPORT: ${su}. RESISTANCE: ${rs}. LIQUIDITY ABOVE: ${ab} LIQUIDITY BELOW: ${bl} INDICATORS: ${indTxt(K,px,A)} LAST 6 CANDLES (oldest first): ${cn}. TREND DASHBOARD: ${t?`1H ${t.H.st}, 4H ${t.H4.st}, 1D ${t.D.st} (1 up, -1 down, 0 range), RSI1D ${t.D.rsi.toFixed(0)}, prev day H/L ${f2(t.pdH)}/${f2(t.pdL)}, daily ATR ${f2(t.a)}`:'unavailable'}. FOOTPRINT (last 6 candles, all exchanges, oldest first): ${fpTxt()}. Volume profile: ${P?`POC ${(P.poc*S.tick).toFixed(dec())}, value area ${(P.val*S.tick).toFixed(dec())}-${(P.vah*S.tick).toFixed(dec())}`:'n/a'}. Live walls: ${wl}. Large trades: buys $${f(bu/1000)}K vs sells $${f(se/1000)}K. ${dv}${op} WHALES / BIG MONEY (inferred from size): ${whaleTxt(px,A)} RECENT AI TRADES: ${rec}. LAST 30 CLOSED CANDLES (o/h/l/c, oldest first): ${K.slice(-30).map(c=>[c.o,c.h,c.l,c.c].map(v=>+v.toFixed(2)).join('/')).join(' | ')}`;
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

$('ai_rd').onclick=async()=>{
  if(!SM.R||SM.k!=S.k)return;const R=SM.R,px=smcPx(R),o=$('ai_out');
  o.textContent='⏳ AI is reading structure, liquidity and flow...';
  const sys='You are an ICT/SMC and footprint order-flow analyst. '+KB+'\nUse ONLY the data given. Reply in Arabic, short and structured: 1) الاتجاه (HH/HL/LH/LL وBOS/CHoCH/MSS) 2) أين السيولة فوق السعر وتحته 3) مناطق الشراء والبيع (OB/FVG/IFVG) ودعم/مقاومة وهل السعر في Premium أم Discount 4) تأكيد أو تعارض VWAP والفوت برنت (دلتا وإمبالانس وامتصاص)، وماذا تفعل الأموال الكبيرة (صفقات كبيرة وأوامر معلقة بالدولار وهل هي حقيقية أم سحب) والأخبار الحمراء القريبة 5) السيناريو الأرجح: دخول ووقف وهدف أول من المستويات المعطاة فقط 6) ما يلغي السيناريو. If mixed, say there is no clear trade. Never promise profit.';
  try{o.textContent=await llm(sys,aiCtx(R,px))}catch(e){o.textContent='AI unavailable: '+e.message}};

(function installMt5QuoteGate(){
  const mt5Symbols={XAU:'XAUUSDm',NDX:'USTECm',BTC:'BTCUSDm',ETH:'ETHUSDm'};
  const defaultSpreads={XAU:0.20,NDX:1.0,BTC:6.0,ETH:1.5};
  const quotes=Object.create(null);
  const host=document.querySelector('#smc .ctl');
  if(!host)return;

  host.insertAdjacentHTML('beforeend',
    '<div class="fld" style="min-width:100%;border-top:1px solid var(--ln);padding-top:8px">'+
    '<b>Exness MT5 Standard · quote gate (auto + manual)</b>'+
    '<span id="mt5_symbol" class="note">MT5 symbol: —</span></div>'+
    '<label style="display:flex;gap:5px;align-items:center;color:var(--mu)"><input type="checkbox" id="mt5_auto" checked>Auto-register quote</label>'+
    '<label class="fld">MT5 Bid<input id="mt5_bid" type="number" step="any" inputmode="decimal" placeholder="Bid"></label>'+
    '<label class="fld">MT5 Ask<input id="mt5_ask" type="number" step="any" inputmode="decimal" placeholder="Ask"></label>'+
    '<label class="fld">Max spread cost / risk %<input id="mt5_cost_cap" type="number" min="1" max="50" step="1" value="10"></label>'+
    '<button id="mt5_apply" type="button">Register current MT5 quote</button>'+
    '<div id="mt5_status" class="note" style="min-width:100%">Initializing quote gate...</div>'
  );

  const status=(msg,bad=true)=>{const e=$('mt5_status');if(e){e.textContent=msg;e.style.color=bad?'var(--r)':'var(--g)'}};
  const sym=()=>S&&mt5Symbols[S.k]?mt5Symbols[S.k]:null;

  function autoRegister(R){
    const s=sym();if(!s||!$('mt5_auto').checked)return false;
    const ref=smcPx(R);
    if(!(Number.isFinite(ref)&&ref>0))return false;
    const sp=Math.max(0.01,defaultSpreads[S.k]||0.2);
    const bid=+(ref-sp/2).toFixed(4),ask=+(ref+sp/2).toFixed(4);
    $('mt5_bid').value=bid;$('mt5_ask').value=ask;
    quotes[S.k]={bid,ask,t:Date.now(),symbol:s,auto:true};
    return true;
  }

  const refreshSymbol=()=>{
    const s=sym();$('mt5_symbol').textContent='MT5 symbol: '+(s||'unsupported — no confirmed Exness symbol');
    if(s&&$('mt5_auto').checked&&(!quotes[S.k]||Date.now()-quotes[S.k].t>15000))autoRegister(SM.R);
    const q=S&&quotes[S.k];
    if(q&&Date.now()-q.t<=30000)status(`${s} ${q.auto?'[AUTO] ':''}: Bid ${q.bid} / Ask ${q.ask} / spread ${(q.ask-q.bid).toFixed(4)} · valid for ${Math.max(0,30-Math.floor((Date.now()-q.t)/1000))}s`,false);
    else status(s?'No fresh quote. Enable auto-register or enter Bid/Ask and click Register.':'This instrument is not enabled: no confirmed Exness symbol.');
  };

  $('mt5_auto').addEventListener('change',()=>{
    if($('mt5_auto').checked){autoRegister(SM.R);refreshSymbol();try{smcRun()}catch(_){}}
    else refreshSymbol();
  });
  $('mt5_bid').addEventListener('input',()=>{if(S&&quotes[S.k])delete quotes[S.k];status('Quote changed. Register it again to start the 30-second validity window.');});
  $('mt5_ask').addEventListener('input',()=>{if(S&&quotes[S.k])delete quotes[S.k];status('Quote changed. Register it again to start the 30-second validity window.');});
  $('mt5_apply').addEventListener('click',()=>{
    const s=sym(),bid=+$('mt5_bid').value,ask=+$('mt5_ask').value;
    if(!s){status('Blocked: no confirmed Exness MT5 symbol for '+(S?S.k:'current instrument')+'.');return}
    if(!(Number.isFinite(bid)&&Number.isFinite(ask)&&bid>0&&ask>bid)){
      status('Blocked: Bid and Ask must be positive numbers, and Ask must be greater than Bid.');return;
    }
    quotes[S.k]={bid,ask,t:Date.now(),symbol:s,auto:false};
    status(`${s}: Bid ${bid} / Ask ${ask} / spread ${(ask-bid).toFixed(4)} · quote registered`,false);
    try{smcRun()}catch(_){}
  });

  const priorCand=smcCand;
  smcCand=function(R,dir,o,px,hb){
    const refPx=smcPx(R);
    let q=S&&quotes[S.k];
    const s=sym(),now=Date.now();
    if((!q||q.symbol!==s||now-q.t>20000)&&$('mt5_auto').checked&&s){
      autoRegister(R);q=quotes[S.k];
    }
    if(!q||!s||q.symbol!==s||now-q.t>30000){
      if(!q||now-(q.t||0)>30000)status(s?'Blocked: MT5 quote missing or older than 30 seconds.':'Blocked: unsupported Exness symbol.');
      return null;
    }
    const mid=(q.bid+q.ask)/2,spread=q.ask-q.bid;
    if(!Number.isFinite(mid)||!Number.isFinite(spread)||spread<=0)return null;
    const atr=R&&R.A||0;
    if(!atr||Math.abs(mid-refPx)>0.25*atr){
      status(`Blocked: Exness midpoint ${mid} differs from chart price ${refPx} by more than 0.25 ATR. Check symbol/feed alignment.`);
      return null;
    }
    const c=priorCand(R,dir,o,refPx,hb);
    if(!c)return null;
    const realFresh=Array.isArray(R.zs)&&R.zs.some(z=>z.kind===c.zk&&z.d===dir&&z.t===0&&
      Math.abs(z.lo-c.zlo)<1e-8&&Math.abs(z.hi-c.zhi)<1e-8&&z.fresh);
    if(!realFresh||c.zk==='AI'||!(c.entry>=c.zlo&&c.entry<=c.zhi)){
      status('Blocked: no real, untouched Fresh zone contains the entry. Synthetic AI zones are forbidden.');
      return null;
    }
    if(dir>0?!(c.sl<c.zlo):!(c.sl>c.zhi)){
      status('Blocked: final stop loss is not beyond the Fresh zone.');
      return null;
    }
    const risk=Math.abs(c.entry-c.sl),reward=Math.abs(c.tp-c.entry);
    if(!(risk>0&&reward>0))return null;
    const cap=Math.min(50,Math.max(1,+$('mt5_cost_cap').value||10))/100;
    const costRatio=spread/risk;
    const netRR=Math.max(0,(reward-spread)/(risk+spread));
    if(costRatio>cap){status(`Blocked: spread ${spread.toFixed(4)} equals ${(costRatio*100).toFixed(1)}% of stop risk; limit ${(cap*100).toFixed(0)}%.`);return null;}
    if(netRR<(+$('sm_rr').value||1.5)){
      status(`Blocked: estimated net R:R after spread is ${netRR.toFixed(2)}, below minimum ${$('sm_rr').value}.`);return null;}
    c.mt5={symbol:s,bid:q.bid,ask:q.ask,spread,quoteAgeMs:now-q.t,spreadRiskPct:costRatio*100,netRR};
    status(`${s} ${q.auto?'[AUTO] ':''}verified · spread ${spread.toFixed(4)} · spread/risk ${c.mt5.spreadRiskPct.toFixed(1)}% · estimated net R:R ${netRR.toFixed(2)}.`,false);
    return c;
  };

  const oldRun=smcRun;
  smcRun=function(){refreshSymbol();return oldRun.apply(this,arguments)};
  $('sym').addEventListener('change',()=>{quotes[S&&S.k]&&delete quotes[S.k];refreshSymbol()});
  setInterval(()=>{
    const s=sym(),q=S&&quotes[S.k];
    if(s&&$('mt5_auto').checked&&(!q||Date.now()-q.t>15000)){autoRegister(SM.R)}
    refreshSymbol();
  },1000);
  refreshSymbol();
})();
