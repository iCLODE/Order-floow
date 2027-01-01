/* اسم الخصم وعدد المتصلين بالشريط السفلي، ومزامنة وقت الغرفة */
(()=>{
const who=document.createElement('div');who.style.cssText='font:700 14px Tahoma;line-height:1.8';
$('bot').appendChild(who);
/* القائمة تُفتح من زر الإعدادات بالأعلى فقط */
$('bMenu').parentNode.style.display='none';$('menu').appendChild($('bView'));
let all=null,sent='',local2='';
const clean=n=>String(n||'').slice(0,20);
$('bLocal').onclick=()=>{local();local2='';ask('اسم خصمك','من يلعب معك على هذا الهاتف؟',[['متابعة',v=>{local2=clean(v).trim();if(!local2)$('bLocal').onclick();else showTurn()}]],'')};
let db=null,me=null,watched='';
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
 if(mode=='l')return local2||'لم يُحدَّد (من القائمة: هاتف واحد)';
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
 if(mode=='l')return c=='w'?myName():local2;
 if(role==c)return myName();
 const r=rooms[room]||{};
 const live=Object.entries(all||{}).find(([id,p])=>id!=uid&&p.room==room&&p.role==c);
 if(live)return clean(live[1].name);
 const seat=c=='b'&&r.host&&Object.values(r.members||{}).find(m=>m.role=='b');
 return (seat&&clean(seat.name))||(c!=side()?r.opp:'')||'';
};
function show(){
 who.textContent='';
 for(const t of['👤 الخصم: '+opponent(),'🌐 المتصلون بالموقع: '+(all?Object.keys(all).length:'—')]){const d=document.createElement('div');d.textContent=t;who.appendChild(d)}
}
setInterval(()=>{
 if(me&&myName()){const v={name:myName(),room:room||'',role:room?role:''},k=JSON.stringify(v);if(k!=sent){sent=k;me.set(v).catch(()=>{sent=''})}}
 times();show();showTurn();
},1500);
show();
/* هاتف واحد: بعد كل حركة يدور المنظر إلى صاحب الدور */
const view=()=>(mode=='l'?game.turn():side())=='b'?Math.PI:0;
$('bView').onclick=()=>{zm=1;tx=tz=0;ph=.5;th=view();dirty=true};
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
if(!link)withName(()=>startAI(8,700));
else if(!myName()&&!queue.length)withName(()=>{});
})();
