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
function accept(id){withName(()=>{
 let code;
 lobby.child(id).transaction(c=>{
  if(c===null)return null;
  if(c.by&&c.by!=uid)return;
  return Object.assign(c,{by:uid,byName:String(store('name')||'لاعب').slice(0,20)});
 }).then(x=>{const c=x.snapshot.val();
  if(!x.committed||!c)return say('التحدي لم يعد متاحاً.');
  code=c.code;join(code);
 }).catch(fail);
})}
function create(){withName(()=>{
 const code=Math.random().toString(36).slice(2,8);
 rooms[code]={host:true,open:true,role:'w',pgn:fresh(),members:{},t:Date.now()};saveRooms();open(code);
 lobby.child(uid).set({name:String(store('name')||'لاعب').slice(0,20),code,t:Date.now()}).catch(fail);
})}
async function show_(){
 const list=open_(),mine=fresh_(all[uid])?all[uid]:null;
 const on=await Promise.all(list.map(([id,c])=>database.ref('chess/'+c.code+'/presence/'+id).once('value').then(s=>s.val()?'🟢 متصل':'⚪ غير متصل').catch(()=>'')));
 ask('التحديات',list.length?'اضغط على تحدٍّ لقبوله.':'لا توجد تحديات حالياً.',[
  ...list.map(([id,c],i)=>[name_(c)+' | '+on[i],()=>accept(id)]),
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
 if(busy())return;
 const m=all[uid];
 if(fresh_(m)&&m.by&&room!=m.code&&!seen.has(m.code+m.by)){
  seen.add(m.code+m.by);
  return ask('قُبل تحديك',String(m.byName||'لاعب').slice(0,20)+' ينتظرك في الغرفة.',[['دخول',()=>open(m.code)],['لاحقاً']]);
 }
 const nw=open_().find(([id,c])=>!seen.has(c.code));
 if(nw){open_().forEach(([id,c])=>seen.add(c.code));
  ask('تحدٍّ جديد',name_(nw[1])+' يطلب من يتحداه.',[['قبول',()=>accept(nw[0])],['لاحقاً']]);}
},fail);
})();
