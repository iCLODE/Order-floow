/* اسم الخصم وعدد المتصلين بالشريط السفلي، ومزامنة وقت الغرفة */
(()=>{
const who=document.createElement('div');who.style.cssText='display:flex;justify-content:center;align-items:center;gap:10px;font:700 13px Tahoma;white-space:nowrap;padding:4px 0';
$('bot').appendChild(who);
/* القائمة تُفتح من زر الإعدادات بالأعلى فقط */
$('bMenu').parentNode.style.display='none';$('menu').appendChild($('bView'));
let all=null,sent='';
const clean=n=>String(n||'').slice(0,20);
const newSolo=()=>ask('اسم خصمك','من يلعب معك على هذا الهاتف؟',[['متابعة',v=>{const n=clean(v).trim();if(!n)return newSolo();local();soloName=n;saveSolo();showTurn()}],['إلغاء']],'');
$('bLocal').onclick=()=>store('solo')?ask('هاتف واحد','لديك لعبة محفوظة.',[['أكمل اللعبة',openSolo],['لعبة جديدة',newSolo],['إلغاء']]):newSolo();
let db=null,me=null,watched='';
soloName=(store('solo')||{}).name||'';
if(window.firebase&&DB_URL){
 if(!database){firebase.initializeApp({databaseURL:DB_URL});database=firebase.database()}
 db=database;me=db.ref('chess/online/'+uid);
 db.ref('.info/connected').on('value',s=>{sent='';if(s.val())me.onDisconnect().remove()});
 db.ref('chess/online').on('value',s=>{all=s.val()||{};if(!all[uid])sent='';show()},()=>{all=null});
}
/* وقت أول فتح للغرفة ونهاية المباراة، موحّد بين اللاعبين */
function times(){
 const code=room,r=code&&rooms[code];if(!db||!r)return;
 const set=(key,field)=>db.ref('chess/'+code+'/'+key).transaction(v=>v||r[field]||undefined).then(x=>{const v=x.snapshot.val();if(v){r[field]=v;saveRooms()}}).catch(()=>{});
 const read=(key,field)=>db.ref('chess/'+code+'/'+key).once('value').then(s=>{if(s.val()){r[field]=s.val();saveRooms()}}).catch(()=>{});
 const k=code+mode+!!result;if(k==watched)return;watched=k;
 if(r.host){r.created=r.created||r.t;set('created','created');if(result)set('ended','end')}
 else{read('created','created');if(result)read('ended','end')}
}
function opponent(){
 if(mode=='a')return 'الكمبيوتر';
 if(mode=='l')return soloName||'لم يُحدَّد';
 const r=rooms[room]||{},other=side()=='w'?'b':'w';
 const live=Object.entries(all||{}).find(([id,p])=>id!=uid&&p.room==room&&p.role==other);
 if(live){if(r.opp!=live[1].name){r.opp=clean(live[1].name);saveRooms()}return r.opp+' 🟢'}
 const seat=r.host&&Object.values(r.members||{}).find(m=>m.role=='b');
 const name=(seat&&seat.name)||r.opp;
 return name?clean(name)+' (غير متصل)':'بانتظار الخصم…';
}
/* اسم صاحب كل لون. إن لم يُعرف يبقى اسم اللون */
window.playerName=c=>{
 if(mode=='a')return c=='w'?myName():'الكمبيوتر';
 if(mode=='l')return c=='w'?myName():soloName;
 if(role==c)return myName();
 const r=rooms[room]||{};
 const live=Object.entries(all||{}).find(([id,p])=>id!=uid&&p.room==room&&p.role==c);
 if(live)return clean(live[1].name);
 const seat=c=='b'&&r.host&&Object.values(r.members||{}).find(m=>m.role=='b');
 return (seat&&clean(seat.name))||(c!=side()?r.opp:'')||'';
};
/* أيقونة الرسوم في الشريط السفلي. تُنشأ مرة واحدة ولا يُعاد بناء الشريط إلا إذا تغير نصه، حتى لا تضيع اللمسة */
const gfxIcon=document.createElement('button');
/* أيقونة مرسومة: نجمة للرسوم القوية وريشة للخفيفة، في سطر مستقل حتى لا تزاحم الكتابة */
const art=LITE?'<path d="M20 4C11 4 6 9 6 16v2l-2 3M6 18c7 0 12-4 14-14M9 14h7"/>':'<path d="M12 3l2.4 6.6L21 12l-6.6 2.4L12 21l-2.4-6.6L3 12l6.6-2.4z"/>';
gfxIcon.innerHTML='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+art+'</svg>';
gfxIcon.setAttribute('aria-label',LITE?'رسوم خفيفة: اضغط للقوية':'رسوم قوية: اضغط للخفيفة');
gfxIcon.style.cssText='flex:none;display:flex;align-items:center;justify-content:center;width:28px;height:22px;min-height:0;margin:0;padding:0;border-radius:7px;pointer-events:auto';
/* شريط رقيق حتى لا يحجب الرؤية (مع الإبقاء على مساحة أزرار الهاتف) */
$('bot').style.setProperty('padding','3px 8px calc(3px + env(safe-area-inset-bottom,0px))','important');
$('bot').style.setProperty('min-height','0','important');
who.style.padding='0';
gfxIcon.onclick=e=>{e.stopPropagation();setGfx(LITE?'full':'lite')};
let shown='';
function show(){
 const key=(all?Object.keys(all).length:'—')+'|'+opponent();if(key==shown&&gfxIcon.parentNode==who)return;shown=key;
 who.textContent='';who.appendChild(gfxIcon);
 const add=(t,css)=>{const d=document.createElement('span');d.textContent=t;d.style.cssText=css;who.appendChild(d)};
 add('المتصلون: '+(all?Object.keys(all).length:'—'),'flex:none');
 add('•','flex:none;opacity:.5');
 add('الخصم: '+opponent(),'min-width:0;overflow:hidden;text-overflow:ellipsis');
}
setInterval(()=>{
 if(me&&myName()){const v={name:myName(),room:room||'',role:room?role:''},k=JSON.stringify(v);if(k!=sent){sent=k;me.set(v).catch(()=>{sent=''})}}
 times();show();showTurn();
},1500);
show();
/* هاتف واحد: بعد كل حركة يدور المنظر إلى صاحب الدور */
const view=()=>(mode=='l'?game.turn():side())=='b'?Math.PI:0;
$('bView').onclick=()=>{pts.clear();moved=false;sel=null;mark();zm=1;tx=tz=0;ph=LITE?.05:.5;th=view();dirty=true};
let turned='w',spin=null;
function rotate(now){
 requestAnimationFrame(rotate);
 if(mode!='l'){turned='w';spin=null;return}
 const t=game.turn();
 if(t!=turned&&!anim&&!(window.fighting&&fighting())&&!game.game_over()){
  turned=t;const to=view();
  spin={from:th,by:Math.atan2(Math.sin(to-th),Math.cos(to-th)),start:now+350};
 }
 if(!spin||now<spin.start)return;
 const u=Math.min(1,(now-spin.start)/800);
 th=spin.from+spin.by*u*u*(3-2*u);
 if(u==1)spin=null;
}
requestAnimationFrame(rotate);
/* عند الدخول: الاسم أولاً ثم اللعب ضد الكمبيوتر (متوسط). رابط الدعوة يفتح الغرفة كالمعتاد */
if(!link)withName(()=>store('last')=='l'&&store('solo')?openSolo():startAI(8,700));
else if(!myName()&&!queue.length)withName(()=>{});
})();
