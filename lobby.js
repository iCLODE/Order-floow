/* التحديات العامة: chess/lobby/<uid> = {name,code,t,by,byName} */
(()=>{
if(!window.firebase)return;
if(!database){firebase.initializeApp({databaseURL:DB_URL});database=firebase.database()}
const lobby=database.ref('chess/lobby'),DAY=864e5,seen=new Set();
let all={};
const btn=document.createElement('button'),row=document.createElement('div');
row.className='row';btn.id='bCh';row.appendChild(btn);$('top').appendChild(row);
const busy=()=>$('modal').style.display&&$('modal').style.display!='none';
const fail=()=>say('تعذّرت العملية. راجع الإنترنت أو قواعد Firebase.');
const fresh_=c=>c&&c.code&&Date.now()-c.t<DAY;
const open_=()=>Object.entries(all).filter(([id,c])=>id!=uid&&fresh_(c)&&!c.by);
const name_=c=>String(c.name||'لاعب').slice(0,20);
/* قبول التحدي يكفي: القابل يُسجَّل لاعباً فضياً فوراً ولو كان صاحب الغرفة غير متصل */
function seat(code){
 const ref=database.ref('chess/'+code),name=String(store('name')||'لاعب').slice(0,20);
 return ref.child('members').transaction(m=>{
  m=m||{};
  if(Object.entries(m).some(([k,v])=>v.role=='b'&&k!=uid))return;
  m[uid]={role:'b',name};return m;
 }).then(x=>{if(x.committed)return ref.update({['req/'+uid]:null,['denied/'+uid]:null})});
}
function accept(id){withName(()=>{
 let code;
 lobby.child(id).transaction(c=>{
  if(c===null)return null;
  if(c.by&&c.by!=uid)return;
  return Object.assign(c,{by:uid,byName:String(store('name')||'لاعب').slice(0,20)});
 }).then(x=>{const c=x.snapshot.val();
  if(!x.committed||!c)return say('التحدي لم يعد متاحاً.');
  code=c.code;return seat(code).then(()=>join(code));
 }).catch(fail);
})}
function create(){withName(()=>{
 const code=Math.random().toString(36).slice(2,8);
 rooms[code]={host:true,open:true,role:'w',pgn:fresh(),members:{},t:Date.now()};saveRooms();open(code);
 lobby.child(uid).set({name:String(store('name')||'لاعب').slice(0,20),code,t:Date.now()}).catch(fail);
})}
function show_(){
 const list=open_(),mine=fresh_(all[uid])?all[uid]:null;
 ask('التحديات',list.length?'اضغط على تحدٍّ لتقبله أو ترفضه.':'لا توجد تحديات حالياً.',[
  ...list.map(([id,c])=>[name_(c),()=>ask('تحدٍّ',name_(c)+' يتحداك. هل تقبل؟',[['قبول',()=>accept(id)],['رفض']])]),
  mine?['إلغاء تحديّ',()=>lobby.child(uid).remove().catch(fail)]:['أطلب تحدياً',create],
  ...(mine?[['ادخل غرفتي',()=>open(mine.code)]]:[]),
  ['إغلاق']]);
}
btn.onclick=show_;
btn.textContent='⚔️ التحديات';
lobby.on('value',s=>{
 all=s.val()||{};
 const n=open_().length;
 btn.textContent='⚔️ التحديات'+(n?' ('+n+')':'');
 /* قُبل تحديي: أدخل غرفتي مباشرة بدون رسالة */
 const m=all[uid];
 if(fresh_(m)&&m.by&&rooms[m.code]){
  if(!busy()&&(mode=='l'||mode=='a'))open(m.code);
  /* بعد تسجيل الخصم يُحذف التحدي من القائمة */
  database.ref('chess/'+m.code+'/members/'+m.by).once('value').then(x=>{if(x.val())lobby.child(uid).remove()}).catch(()=>{});
 }
 /* تحديات قبلتُها وما زالت تنتظر: سجّلني فيها */
 for(const c of Object.values(all))if(fresh_(c)&&c.by==uid&&!seen.has(c.code)){seen.add(c.code);seat(c.code).catch(()=>seen.delete(c.code))}
},fail);
})();
