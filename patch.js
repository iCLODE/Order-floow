/* ===== PATCH: history + liquidity map + AI that reads everything ===== */
/* Paste this block right BEFORE the last line:  start();showAl();refreshTrend();... */

/* 1) more history (600 candles instead of 300) */
const _smcKl=smcKl;smcKl=function(k,iv,lim){return _smcKl(k,iv,Math.max(lim,600))};
const VW={n:150,off:0,out:''};

/* controls */
$('sm_rf').insertAdjacentHTML('afterend',' <label class="fld">Candles<select id="vw_n"><option>90</option><option selected>150</option><option>300</option><option>500</option></select></label><button id="vw_l">◀ Older</button><button id="vw_r">Newer ▶</button><button id="vw_ai">AI liquidity read</button>');
$('sm_card').insertAdjacentHTML('beforebegin','<div id="vw_lq" class="d"></div>');
$('vw_n').onchange=()=>{VW.n=+$('vw_n').value;VW.off=0;smcDraw()};
$('vw_l').onclick=()=>{if(SM.R){VW.off=Math.min(SM.R.K.length-VW.n,VW.off+Math.round(VW.n/2));smcDraw()}};
$('vw_r').onclick=()=>{VW.off=Math.max(0,VW.off-Math.round(VW.n/2));smcDraw()};
(function(){const c=$('sm_cv');let d=null;c.style.touchAction='pan-y';
  c.onpointerdown=e=>{d={x:e.clientX,o:VW.off}};
  c.onpointermove=e=>{if(!d||!SM.R)return;const cw=c.clientWidth/(VW.n+3);VW.off=Math.max(0,Math.min(SM.R.K.length-VW.n,d.o+Math.round((e.clientX-d.x)/cw)));smcDraw()};
  c.onpointerup=c.onpointerleave=()=>{d=null}})();

/* 2) liquidity map: where stops and real orders sit */
function liqMap(R){
  const K=R.K,A=R.A,n=K.length,px=S.px||K[n-1].c,out=[];
  const H=[],L=[];
  for(const p of R.piv){
    let sw=false;
    if(p.t=='H'){for(let j=p.i+1;j<n;j++)if(K[j].h>p.p){sw=true;break}if(!sw)H.push(p.p)}
    else{for(let j=p.i+1;j<n;j++)if(K[j].l<p.p){sw=true;break}if(!sw)L.push(p.p)}
  }
  const cl=(a,hiSide)=>{a.sort((x,y)=>x-y);const g=[];
    for(const v of a){const t=g[g.length-1];if(t&&v-t.mx<=0.25*A){t.c++;t.mx=v}else g.push({c:1,mn:v,mx:v})}
    for(const t of g)out.push({p:hiSide?t.mx:t.mn,k:'liq',w:t.c>1?3+t.c*0.5:1.5,
      type:t.c>1?(hiSide?'Equal highs x'+t.c:'Equal lows x'+t.c):(hiSide?'Swing high':'Swing low')})};
  cl(H,true);cl(L,false);
  const D={};for(const c of K){const d=Math.floor(c.t/864e5),o=D[d]||(D[d]={h:-1e18,l:1e18});o.h=Math.max(o.h,c.h);o.l=Math.min(o.l,c.l)}
  const ds=Object.keys(D).map(Number).sort((a,b)=>a-b),T0=D[ds[ds.length-1]],P0=D[ds[ds.length-2]];
  if(P0){out.push({p:P0.h,k:'liq',w:4,type:'Prev day high'},{p:P0.l,k:'liq',w:4,type:'Prev day low'})}
  if(T0){out.push({p:T0.h,k:'liq',w:2.5,type:'Day high'},{p:T0.l,k:'liq',w:2.5,type:'Day low'})}
  /* real order-flow levels from the live panels */
  for(const w of Object.values(S.w||{}))out.push({p:w.l*S.tick,k:'flow',w:2.5+Math.min(1.5,w.q/(w.mx||w.q)),type:w.s=='b'?'Bid wall':'Ask wall'});
  const P=prof();
  if(P){out.push({p:P.poc*S.tick,k:'flow',w:3.5,type:'POC'},{p:P.vah*S.tick,k:'flow',w:2,type:'VAH'},{p:P.val*S.tick,k:'flow',w:2,type:'VAL'})}
  for(const b of (S.blocks||[]).slice(0,8))out.push({p:b.p,k:'flow',w:2,type:b.buy?'Large buy':'Large sell'});
  /* confluence: levels close to each other get stronger */
  for(const q of out)q.w=Math.min(10,q.w+out.filter(o=>o!==q&&Math.abs(o.p-q.p)<=0.3*A).length*0.7);
  return out.filter(q=>Math.abs(q.p-px)<=15*A).sort((a,b)=>a.p-b.p);
}

/* 3) chart: history window, time axis, liquidity lines, only a few faded zones */
function smcDraw(){
  const cv=$('sm_cv'),x=cv.getContext('2d'),W=cv.width,H=cv.height,R=SM.R;x.clearRect(0,0,W,H);
  if(!R||SM.k!=S.k)return;
  const kk=W/(cv.clientWidth||W),K=R.K,N=VW.n;VW.off=Math.max(0,Math.min(VW.off,Math.max(0,K.length-N)));
  const e1=K.length-VW.off,s0=Math.max(0,e1-N),V=K.slice(s0,e1),g=SIG.cur[sk()],live=g&&(g.st=='pending'||g.st=='active')&&!VW.off;
  const lv=live?[g.entry,g.sl,g.tp]:[];
  let hi=Math.max(...V.map(c=>c.h),...lv),lo=Math.min(...V.map(c=>c.l),...lv);
  if(S.px&&!VW.off){hi=Math.max(hi,S.px);lo=Math.min(lo,S.px)}
  const pd=(hi-lo)*0.06||1;hi+=pd;lo-=pd;
  const RX=W-72*kk,BH=16*kk,cw=RX/(V.length+3),X=i=>(i-s0)*cw+cw/2,Y=p=>(H-BH)*(1-(p-lo)/(hi-lo));
  x.font=(10*kk)+'px monospace';
  for(const z of R.zs.filter(z=>z.fresh&&z.i<e1&&z.hi>lo&&z.lo<hi).slice(-6)){
    const x0=Math.max(0,X(Math.max(z.i,s0))),y0=Y(z.hi),y1=Y(z.lo),col=z.d>0?'63,182,139':'229,100,106';
    x.fillStyle=`rgba(${col},0.10)`;x.fillRect(x0,y0,RX-x0,y1-y0);
    x.strokeStyle=`rgba(${col},0.45)`;x.lineWidth=kk;x.strokeRect(x0,y0,RX-x0,y1-y0);
    x.fillStyle=`rgb(${col})`;x.fillText(z.kind,RX-34*kk,y0+10*kk)}
  V.forEach((c,j)=>{const xx=X(s0+j),up=c.c>=c.o,col=up?'#3fb68b':'#e5646a';
    x.strokeStyle=col;x.lineWidth=kk;x.beginPath();x.moveTo(xx,Y(c.h));x.lineTo(xx,Y(c.l));x.stroke();
    x.fillStyle=col;const yo=Y(c.o),yc=Y(c.c);x.fillRect(xx-cw*0.35,Math.min(yo,yc),cw*0.7,Math.max(1,Math.abs(yo-yc)))});
  for(const e of R.ev){if(e.i<s0||e.i>=e1)continue;const x0=X(Math.max(e.from,s0)),x1=X(e.i),y=Y(e.lvl),col=e.d>0?'#3fb68b':'#e5646a';
    x.strokeStyle=col;x.lineWidth=kk;x.setLineDash([5*kk,4*kk]);x.beginPath();x.moveTo(x0,y);x.lineTo(x1,y);x.stroke();x.setLineDash([]);
    x.fillStyle=col;x.fillText(e.k,(x0+x1)/2-10*kk,y+(e.d>0?-4:12)*kk)}
  for(const s of R.sw){if(s.i<s0||s.i>=e1)continue;x.fillStyle='#e0b341';x.fillText('$',X(s.i)-3*kk,Y(s.lvl)+(s.d>0?12:-4)*kk)}
  /* liquidity levels: gold = resting stops, blue = real orders / profile */
  const LQ=SM.lq=liqMap(R);
  for(const q of LQ){if(q.p<lo||q.p>hi)continue;const y=Y(q.p),col=q.k=='liq'?'#e0b341':'#5fb4ff';
    x.globalAlpha=Math.min(1,0.3+q.w/9);x.strokeStyle=col;x.lineWidth=(0.8+q.w/3.5)*kk;x.setLineDash([2*kk,3*kk]);
    x.beginPath();x.moveTo(0,y);x.lineTo(RX,y);x.stroke();x.setLineDash([]);x.globalAlpha=1;
    if(q.w>=3){x.fillStyle=col;x.fillText(q.type+' '+f2(q.p)+' '+'★'.repeat(Math.min(5,Math.round(q.w/2))),4*kk,y-3*kk)}}
  const line=(p,col,lab,d)=>{const y=Y(p);x.strokeStyle=col;x.lineWidth=1.5*kk;x.setLineDash(d?[6*kk,4*kk]:[]);x.beginPath();x.moveTo(0,y);x.lineTo(RX,y);x.stroke();x.setLineDash([]);x.fillStyle=col;x.fillText(lab+' '+f2(p),RX+3*kk,y+3*kk)};
  if(live){line(g.entry,'#d8e1ee','ENTRY',1);line(g.sl,'#e5646a','SL',0);line(g.tp,'#3fb68b','TP1',0)}
  if(S.px&&!VW.off)line(S.px,'#e0b341','',1);
  const st=Math.max(1,Math.round(V.length/5));x.fillStyle='#7f93b0';
  V.forEach((c,j)=>{if(j%st)return;const d=new Date(c.t).toISOString();x.fillText(d.substr(5,2)+'/'+d.substr(8,2)+' '+d.substr(11,5),Math.max(0,X(s0+j)-14*kk),H-3*kk)});
  if(VW.off){x.fillStyle='#e0b341';x.fillText('◀ history: '+VW.off+' candles back',RX-150*kk,12*kk)}
}

/* 4) liquidity summary card */
function lqCard(){
  const R=SM.R;if(!R||SM.k!=S.k||!SM.lq)return;
  const px=S.px||R.K[R.K.length-1].c,A=R.A,L=SM.lq;
  const up=L.filter(q=>q.p>px).sort((a,b)=>a.p-b.p).slice(0,4),dn=L.filter(q=>q.p<=px).sort((a,b)=>b.p-a.p).slice(0,4);
  const row=q=>`<div>${q.k=='liq'?'💧':'🧱'} ${q.type} <b>${f2(q.p)}</b> · ${(Math.abs(q.p-px)/A).toFixed(1)} ATR · ${'★'.repeat(Math.min(5,Math.max(1,Math.round(q.w/2))))}</div>`;
  $('vw_lq').innerHTML=`<div class="sg" style="margin-bottom:8px"><b>Liquidity map</b> <span class="note">💧 resting stops (equal highs/lows, unswept swings, previous day) · 🧱 real orders (walls, POC, large trades)</span><div class="h">Above price (buy-side)</div>${up.map(row).join('')||'-'}<div class="h">Below price (sell-side)</div>${dn.map(row).join('')||'-'}<div id="vw_out" dir="auto" style="margin-top:8px;white-space:pre-wrap"></div></div>`;
  $('vw_out').textContent=VW.out||'';
}
function smcRender(){try{smcTrack();smcCard();smcHist();if(SMC_N++%2==0){smcDraw();lqCard()}}catch(e){console.error(e)}}

/* 5) AI sees everything on the page */
async function llm(sys,msg){const c=new AbortController(),to=setTimeout(()=>c.abort(),30000);
  try{const r=await fetch('https://text.pollinations.ai/openai',{method:'POST',headers:{'Content-Type':'application/json'},signal:c.signal,body:JSON.stringify({model:'openai',temperature:0.2,messages:[{role:'system',content:sys},{role:'user',content:msg}]})});
    const j=await r.json();return j.choices[0].message.content||''}finally{clearTimeout(to)}}
function aiCtx(R,px){
  const K=R.K,n=K.length,A=R.A,LQ=liqMap(R);
  const fm=q=>`${q.type} ${f2(q.p)} (${((q.p-px)/A).toFixed(1)} ATR, strength ${q.w.toFixed(1)}, ${q.k=='liq'?'resting stops':'real orders'})`;
  const up=LQ.filter(q=>q.p>px).sort((a,b)=>a.p-b.p).slice(0,7).map(fm).join('; ')||'none';
  const dn=LQ.filter(q=>q.p<=px).sort((a,b)=>b.p-a.p).slice(0,7).map(fm).join('; ')||'none';
  const T=({XAU:'XAUUSD',NDX:'NASDAQ100',BTC:'BTCUSD'})[S.k],t=T&&TD[T]&&!TD[T].err?TD[T]:null;
  const P=prof();
  const fp=Object.keys(S.can).map(Number).sort((a,b)=>b-a).slice(0,3).map(k=>{let s=0,b=0;for(const l in S.can[k]){s+=S.can[k][l][0];b+=S.can[k][l][1]}return `${new Date(k*1000).toISOString().substr(11,5)} sell ${f(s)} buy ${f(b)} delta ${f(b-s)}`}).join(' | ')||'no data';
  const wl=Object.values(S.w).sort((a,b)=>b.q-a.q).slice(0,5).map(w=>`${w.s=='b'?'bid':'ask'} wall ${(w.l*S.tick).toFixed(dec())} size ${f(w.q)} age ${((Date.now()-w.t)/1000)|0}s`).join('; ')||'none';
  const lg=S.logs.slice(0,4).map(l=>l.txt).join('; ')||'none';
  let bu=0,se=0;S.blocks.forEach(b=>b.buy?bu+=b.usd:se+=b.usd);
  const o=SYM[S.k].opt?` Options flow: bullish $${f((S.tot.bC+S.tot.sP)/1000)}K vs bearish $${f((S.tot.bP+S.tot.sC)/1000)}K.`:'';
  const ev=R.ev.slice(-5).map(e=>`${e.k} ${e.d>0?'up':'down'} at ${f2(e.lvl)} (${n-1-e.i} candles ago)`).join('; ');
  const rows=K.slice(-30).map(c=>[c.o,c.h,c.l,c.c].map(v=>+v.toFixed(2)).join('/')).join(' | ');
  return `Symbol ${S.k}, timeframe ${SM.iv}, price ${f2(px)}, ATR ${f2(A)}. Structure ${R.tr>0?'bullish':R.tr<0?'bearish':'neutral'}, higher timeframe ${SM.hb>0?'bullish':SM.hb<0?'bearish':'neutral'}. Recent breaks: ${ev}.
LIQUIDITY ABOVE: ${up}
LIQUIDITY BELOW: ${dn}
Trend dashboard: ${t?`1H ${t.H.st}, 4H ${t.H4.st}, 1D ${t.D.st} (1 up, -1 down, 0 range), RSI1D ${t.D.rsi.toFixed(0)}, prev day H/L ${f2(t.pdH)}/${f2(t.pdL)}, 7d H/L ${f2(t.wH)}/${f2(t.wL)}, daily ATR ${f2(t.a)}`:'unavailable'}.
Order flow (last 3 candles, all exchanges): ${fp}. Volume profile: ${P?`POC ${(P.poc*S.tick).toFixed(dec())}, value area ${(P.val*S.tick).toFixed(dec())}-${(P.vah*S.tick).toFixed(dec())}`:'n/a'}. Live walls: ${wl}. Wall pull/fill log: ${lg}. Large trades: buys $${f(bu/1000)}K vs sells $${f(se/1000)}K.${o}
Last 30 closed candles (o/h/l/c, oldest first): ${rows}`;
}
async function smcAi(g,R,px,b){
  g.ai={v:'checking'};const L=g.side>0;
  try{
    const sys='You are a strict SMC/ICT + order-flow scalping reviewer. You get ALL the data the trader sees: structure, liquidity pools, footprint delta, volume profile, walls, large trades, trend. Judge the proposed scalp. Rules: entry at a valid zone or liquidity pool in the trade direction (discount for buys, premium for sells), stop beyond the real invalidation and beyond nearby stop pools, TP1 at the nearest meaningful opposing liquidity pool, order flow must not clearly contradict. If the plan is mostly right but levels are poor, answer ADJUST and give better entry/sl/tp using ONLY prices from the lists provided. If the setup is wrong, answer NOT_LOGICAL. Reply JSON only: {"verdict":"LOGICAL"|"ADJUST"|"NOT_LOGICAL","entry":number|null,"sl":number|null,"tp":number|null,"reason":"1-2 short sentences in Arabic naming the liquidity and flow evidence"}';
    const msg=aiCtx(R,px)+`\nPROPOSED: ${L?'BUY':'SELL'} entry ${f2(g.entry)} (${g.st=='active'?'market':'limit'}), stop ${f2(g.sl)}, TP1 ${f2(g.tp)}, R:R ${g.rr.toFixed(2)}, zone ${g.zk} ${f2(g.zlo)}-${f2(g.zhi)}, shifts ${g.kinds}. Checks passed: ${g.checks.filter(c=>c.ok).map(c=>c.y).join('; ')}. Failed: ${g.checks.filter(c=>!c.ok).map(c=>c.n).join('; ')||'none'}.`;
    const t=await llm(sys,msg),o=JSON.parse(t.match(/\{[\s\S]*\}/)[0]),vd=String(o.verdict).trim().toUpperCase();
    const why=String(o.reason||'').slice(0,260);
    if(vd=='NOT_LOGICAL'){g.ai={v:'no',why};if(g.st=='pending'||g.st=='active'){SM.rej={k:g.k,side:L?'BUY':'SELL',why};smcEnd(g,'rejected')}}
    else{
      let adj=false;
      if(vd=='ADJUST'){
        const e=+o.entry,s=+o.sl,p=+o.tp,A=R.A,rk=Math.abs(e-s);
        const good=[e,s,p].every(isFinite)&&(L?(s<e&&e<p&&e<=px+0.1*A):(s>e&&e>p&&e>=px-0.1*A))&&rk>=0.5*A&&rk<=4*A&&Math.abs(p-e)/rk>=1.2&&Math.abs(e-px)<=4*A;
        if(good){g.entry=e;g.sl=s;g.tp=p;g.rr=Math.abs(p-e)/rk;
          const act=L?px<=e:px>=e;g.st=act?'active':'pending';g.ta=act?Date.now():0;adj=true}
      }
      g.ai={v:'ok',why:(adj?'تم تعديل المستويات: ':'')+why};
      smcNote(`${g.k} ${L?'BUY':'SELL'} ${g.st=='active'?'now':'limit'} ${f2(g.entry)} SL ${f2(g.sl)} TP1 ${f2(g.tp)} (${g.grade}, AI${adj?' adjusted':''})`);
    }
  }catch(e){g.ai={v:'na'};smcNote(`${g.k} ${L?'BUY':'SELL'} ${g.st=='active'?'now':'limit'} ${f2(g.entry)} SL ${f2(g.sl)} TP1 ${f2(g.tp)} (${g.grade})`)}
  sigSave();
}

/* 6) on-demand AI read of the whole market, even with no signal */
$('vw_ai').onclick=async()=>{
  if(!SM.R||SM.k!=S.k)return;const R=SM.R,px=S.px||R.K[R.K.length-1].c;
  VW.out='⏳ AI is reading liquidity and order flow...';lqCard();
  const sys='You are an SMC/ICT and order-flow analyst. Use ONLY the data given. Reply in Arabic, short and structured: 1) الاتجاه والسياق 2) أين السيولة الحقيقية فوق السعر وتحته (أقوى مستويين لكل جهة، مع السبب: تجمع ستوبات أو أوامر حقيقية) 3) ما يقوله تدفق الأوامر (delta, walls, large trades) وهل يؤكد أو يناقض 4) السيناريو الأرجح ومنطقة دخول منطقية ووقف وهدف أول من المستويات المعطاة فقط 5) ما يلغي السيناريو. If data is mixed, say there is no clear trade. Never promise profit.';
  try{VW.out=await llm(sys,aiCtx(R,px))}catch(e){VW.out='AI unavailable: '+e.message}
  lqCard()};
