/* PATCH v5 - REPLACES patch.js completely (select all, paste this)
   - AI logic completely removed (100% deterministic rule-based scalping)
   - Session VWAP indicator drawn directly on chart + toggle checkbox
   - Asia / London / New York session boxes (outline only)
   - ForexFactory red-folder news banner: 10 min before -> 10 min after
   - Win / loss statistics for rule-based trades
   - Automatic MT5 quote gate (PAXG/XAU/BTC/ETH/NDX) & scalping presets */
document.head.insertAdjacentHTML('beforeend','<style>#fp{max-height:420px;overflow:auto}section.fps{align-self:start}#ai_out,#ai_rd,#sm_ai{display:none!important}#ai_st{margin-top:8px;font-size:12px}#ai_stat{margin-top:6px;font-size:12px}#ai_stat table{width:100%;margin-top:4px}#nw_bar{position:fixed;top:8px;left:50%;transform:translateX(-50%);z-index:9999;background:#2a0d10;border:1px solid #e5484d;color:#ffd7d9;padding:8px 14px;border-radius:8px;font:13px/1.6 system-ui,sans-serif;box-shadow:0 4px 18px #0008;max-width:92vw;text-align:center}</style>');
document.body.insertAdjacentHTML('beforeend','<div id="nw_bar" hidden dir="auto"></div>');
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

/* scalping parameters */
const SC={minRisk:0.4,maxRisk:2.5,minRR:1.3,maxTP:5,maxEntry:2.5,gap:60000,refresh:180000};

/* remove heatmap + walls/log panels (walls stay computed in background for liquidity) */
['hm','wl'].forEach(i=>{if($(i)&&$(i).closest('section'))$(i).closest('section').hidden=true});
if($('fp')&&$('fp').closest('section'))$('fp').closest('section').classList.add('fps');
heat=function(){};

/* hide any leftover MACD or AI control in the page */
document.querySelectorAll('label,button,option,th').forEach(e=>{
  if((/macd/i.test(e.textContent)&&e.textContent.length<40)||(/ai review|ai market/i.test(e.textContent)&&e.textContent.length<50))e.hidden=true;
});
if($('sm_ai')){$('sm_ai').checked=false;
  if($('sm_ai').closest('label'))$('sm_ai').closest('label').style.display='none';
}

/* candles with volume (for VWAP) */
smcKl=async function(k,iv,lim){
  lim=Math.max(lim,600);const c=SYM[k],T=[];
  if(c&&c.bn)T.push(async()=>{const a=await(await fetch(`https://fapi.binance.com/fapi/v1/klines?symbol=${c.bn.toUpperCase()}&interval=${iv}&limit=${lim}`)).json();if(!Array.isArray(a)||a.length<60)throw 0;return a.map(x=>({t:+x[0],o:+x[1],h:+x[2],l:+x[3],c:+x[4],v:+x[5]}))});
  if(c&&c.bg)T.push(async()=>{const j=await fj(`https://api.bitget.com/api/v2/mix/market/candles?symbol=${c.bg}&productType=usdt-futures&granularity=${BGIV[iv]}&limit=${Math.min(lim,1000)}`);if(!j.data||j.data.length<60)throw 0;return j.data.map(x=>({t:+x[0],o:+x[1],h:+x[2],l:+x[3],c:+x[4],v:+x[5]})).sort((a,b)=>a.t-b.t)});
  if(k=='NDX')T.push(()=>kl('xyz:XYZ100',iv,lim));
  if(c&&c.bx)T.push(()=>kl(c.bx,iv,lim));
  for(const t of T){try{return await t()}catch(_){}}
  throw new Error('no candle source reachable for '+k);
};

/* ================= SESSION VWAP INDICATOR ================= */
function calcSessionVWAP(K){
  const out=new Array(K.length).fill(null);
  let curDay=null,pv=0,vv=0;
  for(let i=0;i<K.length;i++){
    const c=K[i],day=Math.floor(c.t/864e5);
    if(day!==curDay){curDay=day;pv=0;vv=0}
    const typ=(c.h+c.l+c.c)/3;
    const w=(c.v&&c.v>0)?c.v:1;
    pv+=typ*w;
    vv+=w;
    out[i]=vv>0?(pv/vv):c.c;
  }
  return out;
}

function drawVWAP(x,K,s0,e1,X,Y,kk,RX){
  if(!K||!K.length)return;
  const vwap=calcSessionVWAP(K);
  let started=false,lastVal=null,lastX=null,lastY=null;
  x.save();
  x.strokeStyle='#38bdf8';
  x.lineWidth=1.8*kk;
  x.setLineDash([]);
  x.beginPath();
  for(let i=s0;i<e1;i++){
    const v=vwap[i];
    if(v==null||!isFinite(v))continue;
    const px=X(i),py=Y(v);
    if(!started){x.moveTo(px,py);started=true}
    else{
      // break line across day boundary so session VWAP resets cleanly
      const prevDay=Math.floor(K[i-1].t/864e5),curDay=Math.floor(K[i].t/864e5);
      if(curDay!==prevDay){x.moveTo(px,py)}
      else{x.lineTo(px,py)}
    }
    lastVal=v;lastX=px;lastY=py;
  }
  if(started)x.stroke();
  if(lastVal!=null&&lastX!=null&&lastY!=null){
    x.font=(10*kk)+'px monospace';
    x.fillStyle='#38bdf8';
    const label='VWAP '+f2(lastVal);
    const tx=Math.min(RX-65*kk,Math.max(4*kk,lastX+4*kk));
    x.fillText(label,tx,lastY-4*kk);
  }
  x.restore();
}

/* ================= SESSIONS (Asia / London / New York) ================= */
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

/* ================= NEWS (ForexFactory red folders) ================= */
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
    return `🔴 <b>${esc(e.c)}</b> ${esc(e.n)} - ${tm} - ${d>0?'in '+m+'m '+s+'s':'released '+m+'m '+s+'s ago'}${e.f||e.p?` (forecast ${esc(e.f||'-')}, previous${esc(e.p||'-')})`:''}`}).join('<br>')}
setInterval(nwTick,1000);
(async()=>{while(1){const ok=await nwLoad();await new Promise(r=>setTimeout(r,ok?30*6e4:2*6e4))}})();

/* ================= RULE-BASED WIN / LOSS STATISTICS ================= */
const ST={a:[]};
try{ST.a=JSON.parse(localStorage.getItem('ai_stats_v1')||'[]')}catch(_){}
function stSave(){try{localStorage.setItem('ai_stats_v1',JSON.stringify(ST.a.slice(-300)))}catch(_){}}
function stRender(){const el=$('ai_stat');if(!el)return;
  const w=ST.a.filter(x=>x.r=='W').length,l=ST.a.filter(x=>x.r=='L').length,n=w+l,net=ST.a.reduce((t,x)=>t+(x.r=='W'?x.R:-1),0);
  const rows=ST.a.slice(-8).reverse().map(x=>`<tr><td>${new Date(x.t).toLocaleString([],{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'})}</td><td>${esc(x.k)}</td><td>${x.s}</td><td>${x.e}</td><td class="${x.r=='W'?'g':'r'}">${x.r=='W'?'+'+x.R.toFixed(2)+'R':'-1R'}</td></tr>`).join('');
  el.innerHTML=`<b>Rule-based trades:</b> ✅ ${w} wins | ❌ ${l} losses | win rate ${n?Math.round(w/n*100):0}% | net ${net>=0?'+':''}${net.toFixed(2)}R <button id="ai_rs">reset</button>`+(rows?`<table><tr><th>Time</th><th>Symbol</th><th>Side</th><th>Entry</th><th>Result</th></tr>${rows}</table>`:'');
  if($('ai_rs'))$('ai_rs').onclick=()=>{if(confirm('Reset win/loss statistics?')){ST.a=[];stSave();stRender()}}}
function recStat(g,r){
  if(!g||!g.entry||g.st=='pending')return;
  const s=String(r==null?'':(typeof r=='object'?(r.res||r.r||r.st||''):r)).toLowerCase();let res=null;
  if(/\b(tp\d?|win|won|target|profit)/.test(s))res='W';else if(/\b(sl|stop|loss|lost)/.test(s))res='L';
  else if(g.st=='active'&&S.px){const L=g.side>0;if(L?S.px>=g.tp:S.px<=g.tp)res='W';else if(L?S.px<=g.sl:S.px>=g.sl)res='L'}
  if(!res)return;
  const id=[g.k,g.side,g.entry,g.sl,g.tp,g.ta||0].join('|');if(ST.a.some(x=>x.id==id))return;
  ST.a.push({id,t:Date.now(),k:g.k,s:g.side>0?'BUY':'SELL',e:+(+g.entry).toFixed(2),r:res,R:res=='W'?Math.abs(g.tp-g.entry)/Math.abs(g.entry-g.sl):1});stSave();stRender()}
const _end=smcEnd;
smcEnd=function(g,r){try{recStat(g,r)}catch(e){console.error(e)}
  return _end.apply(this,arguments)};

/* ================= UI ================= */
['sm_zo','sm_zi'].forEach(i=>{if($(i))$(i).addEventListener('change',()=>smcRun())});
if($('sm_zs')&&$('sm_zs').parentElement){$('sm_zs').parentElement.insertAdjacentHTML('afterend',
    '<label style="display:flex;gap:5px;align-items:center;color:var(--mu)"><input type="checkbox" id="sm_vwap" checked>VWAP</label>'+
    '<label style="display:flex;gap:5px;align-items:center;color:var(--mu)"><input type="checkbox" id="sm_lq" checked>Liquidity levels</label>'+
    '<label style="display:flex;gap:5px;align-items:center;color:var(--mu)"><input type="checkbox" id="sm_ss" checked>Sessions</label>');
}
if($('sm_vwap'))$('sm_vwap').onchange=()=>smcDraw();
if($('sm_lq'))$('sm_lq').onchange=()=>smcDraw();
if($('sm_ss'))$('sm_ss').onchange=()=>smcDraw();
if($('sm_cv')){$('sm_cv').insertAdjacentHTML('afterend','<div id="ai_st" class="d" dir="auto"></div><div id="ai_stat" class="d" dir="auto"></div>');
}
stRender();

/* liquidity map: stop-liquidity pools (unswept swings, equal highs/lows, session & daily extremes) */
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

/* overlay drawing: VWAP + sessions + liquidity */
function drawLiq(){
  const R=SM.R;if(!R||SM.k!=S.k)return;
  const cv=$('sm_cv'),x=cv.getContext('2d'),W=cv.width,H=cv.height,kk=W/(cv.clientWidth||W),K=R.K,NB=+$('sm_nb').value||90;
  const e1=K.length-SM.off,s0=Math.max(0,e1-NB),V=K.slice(s0,e1),g=SIG.cur[sk()],live=g&&(g.st=='pending'||g.st=='active');
  const vwapArr=calcSessionVWAP(K);
  let hi=Math.max(...V.map(c=>c.h)),lo=Math.min(...V.map(c=>c.l));
  if($('sm_vwap')&&$('sm_vwap').checked){
    for(let i=s0;i<e1;i++){if(vwapArr[i]!=null&&isFinite(vwapArr[i])){hi=Math.max(hi,vwapArr[i]);lo=Math.min(lo,vwapArr[i])}}
  }
  if(!SM.off){if(S.px){hi=Math.max(hi,S.px);lo=Math.min(lo,S.px)}if(live)[g.entry,g.sl,g.tp].forEach(p=>{hi=Math.max(hi,p);lo=Math.min(lo,p)})}
  const pd=(hi-lo)*0.06||1;hi+=pd;lo-=pd;
  const RX=W-64*kk,cw=RX/(V.length+3),X=i=>(i-s0)*cw+cw/2,Y=p=>H*(1-(p-lo)/(hi-lo));
  x.font=(10*kk)+'px monospace';x.textAlign='left';
  if($('sm_ss')&&$('sm_ss').checked)try{drawSes(x,K,s0,e1,X,Y,cw,kk,RX)}catch(e){console.error(e)}
  if($('sm_vwap')&&$('sm_vwap').checked)try{drawVWAP(x,K,s0,e1,X,Y,kk,RX)}catch(e){console.error(e)}
  if($('sm_lq')&&$('sm_lq').checked){const used=[];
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

/* ---------- gold: derivatives positioning of PAXG perpetual ---------- */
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
  const h2=$('osum')&&$('osum').closest('section')?$('osum').closest('section').querySelector('h2'):null;
  if(SYM[S.k]&&SYM[S.k].opt){if(h2)h2.textContent='Options Flow (Deribit)';return _opt()}
  if(h2)h2.textContent='Derivatives positioning (gold has no free options feed)';
  if(DX.k!=S.k||Date.now()-DX.t>30000)dxLoad();
  const r=dxRead();if($('ot'))$('ot').innerHTML='';
  if($('onote'))$('onote').textContent='Real gold options (GLD/GC) need a paid feed. This panel uses the PAXG perpetual on Binance (a gold-backed token) to read crowd positioning.';
  if(!r){if($('osum'))$('osum').innerHTML=S.k!='NDX'?`<div class="note">${DX.err?'Could not load: '+DX.err:'Loading...'}</div>`:'<div class="note">No derivatives feed for this symbol.</div>';return}
  const row=(a,b,c)=>`<tr><td>${a}</td><td>${b}</td><td>${c}</td></tr>`;
  if($('osum'))$('osum').innerHTML='<table><tr><th>Metric</th><th>Value</th><th>Reading</th></tr>'+
   row('Funding (per 8h)',`<b class="${r.fr>0?'g':'r'}">${r.fr.toFixed(4)}%</b>`,Math.abs(r.fr)<0.01?'neutral':r.fr>0?'crowded longs (longs pay)':'crowded shorts (shorts pay)')+
   row('Perp vs index',r.pr.toFixed(3)+'%',r.pr>0.05?'perp rich (bullish bias)':r.pr<-0.05?'perp cheap (bearish bias)':'in line')+
   row('Open interest, last 3h',r.oc==null?'-':`<b class="${r.oc>=0?'g':'r'}">${r.oc.toFixed(2)}%</b>`,r.rd)+
   row('Long/short accounts',r.lsr==null?'-':r.lsr.toFixed(2),r.lsr==null?'':r.lsr>1.5?'very long-heavy (contrarian risk)':r.lsr<0.7?'very short-heavy (squeeze risk)':'balanced')+
   row('Taker buy/sell',r.tkr==null?'-':`<b class="${r.tkr>=1?'g':'r'}">${r.tkr.toFixed(2)}</b>`,r.tkr==null?'':r.tkr>1.1?'aggressive buying':r.tkr<0.9?'aggressive selling':'balanced')+'</table>';
};

/* ================= SCALP RULE FILTER + EXNESS MT5 GATE v5 ================= */
(function installMt5GateV5(){
  if(window.__mt5v5)return;window.__mt5v5=1;
  const g=id=>document.getElementById(id);
  const host=document.querySelector('#smc .ctl');
  if(!host)return;
  const detect=()=>{
    const sel=g('sym'),t=String(S&&S.k||'')+' '+(sel&&sel.selectedOptions&&sel.selectedOptions[0]?sel.selectedOptions[0].textContent:'');
    if(/XAU|GOLD|PAXG/i.test(t))return{s:'XAUUSDm',sp:0.2};
    if(/BTC/i.test(t))return{s:'BTCUSDm',sp:6.4};
    if(/ETH/i.test(t))return{s:'ETHUSDm',sp:1};
    if(/NDX|NAS|USTEC|QQQ/i.test(t))return{s:'USTECm',sp:0.9};
    return null};
  host.insertAdjacentHTML('beforeend',
    '<div class="fld" style="min-width:100%;border-top:1px solid var(--ln);padding-top:8px"><b>Exness MT5 · quote gate v5 (rule-only scalping)</b><span id="mt5_symbol" class="note"></span></div>'+
    '<label class="fld">Spread (price units)<input id="mt5_spread" type="number" step="any" inputmode="decimal"></label>'+
    '<label class="fld">Max spread cost / risk %<input id="mt5_cost_cap" type="number" min="1" max="50" step="1" value="20"></label>'+
    '<div id="mt5_status" class="note" style="min-width:100%"></div><div id="mt5_plan" class="note" style="min-width:100%;white-space:pre-wrap"></div>');
  const status=(m,bad)=>{const e=g('mt5_status');if(e){e.textContent=m;e.style.color=bad?'var(--r)':'var(--g)'}};
  const put=(id,v)=>{const e=g(id);if(!e)return;
    if(e.type=='checkbox'){if(e.checked!==!!v){e.checked=!!v;e.dispatchEvent(new Event('change'))}}
    else{e.value=v;try{localStorage.setItem('of_'+id,String(v))}catch(_){}}};
  function applyPresets(){
    const d=detect();if(!d)return;
    const fk='of_preset_v5_'+d.s;let done=false;try{done=localStorage.getItem(fk)=='1'}catch(_){}
    if(!done){
      put('sm_rr',1.5);put('sm_rk',1);put('sm_mc',4);put('sm_sl',4);
      put('sm_zo',true);put('sm_zf',true);put('sm_zi',true);put('sm_ai',false);put('sm_ht',false);
      try{localStorage.setItem(fk,'1')}catch(_){}
      try{smcRun()}catch(_){}}
    const sp=g('mt5_spread');if(sp&&!sp.value)sp.value=d.sp}
  const Q={};
  function quote(){
    const d=detect();if(!d||!S||!S.px)return null;
    const sp=(+g('mt5_spread').value)>0?+g('mt5_spread').value:d.sp;
    return Q[S.k]={bid:S.px-sp/2,ask:S.px+sp/2,t:Date.now(),symbol:d.s}}
  const prior=smcCand;
  smcCand=function(R,dir,o,px,hb){
    if(nwBlock()){status('Setup skipped: inside red-folder news window (±10 min).',true);return null}
    const d=detect();
    if(!d){status('Symbol not recognised: '+(S&&S.k),true);return null}
    const q=quote();if(!q)return null;
    const spread=q.ask-q.bid,atr=R&&R.A||0;if(!(spread>0)||!atr)return null;
    const c=prior(R,dir,o,px,hb
