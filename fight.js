/* مشهد سينمائي: عندما يأكل جندي جندياً. يُحمَّل بعد سكربت اللعبة و pieces.js و decor.js */
(()=>{
const FILES={hit:'Fist_Fight_A.fbx',die:'Walking_To_Dying.fbx',model:'soldier.fbx' /* اختياري */};
let data=null,busy=false,pending=null;
/* مؤشر الحالة: اضغط عليه لتجربة المشهد */
const tag=document.createElement('button');
tag.style.cssText='position:fixed;left:8px;top:calc(80px + env(safe-area-inset-top,0px));z-index:3;max-width:90%;font-size:12px';
const info=m=>tag.textContent=m;
info('⚔️ جارٍ تحميل الحركات…');document.body.appendChild(tag);
const get=u=>fetch(u).then(r=>{if(!r.ok)throw Error(u+' ('+r.status+')');return r.arrayBuffer()});
Promise.all([get(FILES.hit),get(FILES.die),get(FILES.model).catch(()=>null)]).then(([h,d,m])=>{
 if(!T.FBXLoader)throw Error('FBXLoader لم يُحمَّل');
 data={h,d,m};info('⚔️ جرّب المشهد');
}).catch(e=>info('خطأ: '+e.message));
tag.onclick=()=>{
 if(!data||busy)return;busy=true;
 try{scene({from:'e4',to:'d5',color:'w'})}catch(e){busy=false;info('خطأ: '+e.message)}
};

const bonesOf=o=>{const b={};o.traverse(n=>{const k=n.name.match(/^mixamorig\d*:?(\w+)/);if(k&&!b[k[1]])b[k[1]]=n});return b};
const wp=n=>n.getWorldPosition(new T.Vector3());

/* يثبت الجسم في مكانه أفقياً ويبقي الارتفاع (السقوط) */
function inPlace(clip){
 const c=clip.clone(),t=c.tracks.find(t=>/Hips\.position$/.test(t.name));
 if(t){const v=t.values.slice(),x=v[0],z=v[2];for(let i=0;i<v.length;i+=3){v[i]=x;v[i+2]=z}t.values=v}
 return c;
}

/* مجسم بسيط على الهيكل العظمي إن لم يوجد soldier.fbx */
function dress(bones,H,mat){
 const up=new T.Vector3(0,1,0);
 const part=(geo,m,par)=>{const x=new T.Mesh(geo,m);x.castShadow=true;par.add(x);return x};
 for(const[name,b]of Object.entries(bones)){
  const p=b.parent;if(!p||!/^mixamorig/.test(p.name)||/Thumb|Index|Middle|Ring|Pinky|_End/.test(name))continue;
  const len=b.position.length();if(len<H*.01)continue;
  const r=H*(/Spine|Neck/.test(name)?.085:/Leg|Foot/.test(name)?.045:.03);
  const c=part(new T.CylinderGeometry(r*.85,r,len,10),mat,p);
  c.position.copy(b.position).multiplyScalar(.5);c.quaternion.setFromUnitVectors(up,b.position.clone().normalize());
  part(new T.SphereGeometry(r,10,8),mat,b);
 }
 if(bones.Head){
  part(new T.SphereGeometry(H*.07,16,12),mat,bones.Head).position.y=H*.05;
  part(new T.SphereGeometry(H*.082,16,8,0,Math.PI*2,0,Math.PI/2),gold,bones.Head).position.y=H*.07;
 }
}

function fighter(loader,anim,color){
 const src=loader.parse(anim.slice(0),''),clip=inPlace(src.animations[0]);
 const obj=data.m?loader.parse(data.m.slice(0),''):src;
 const bones=bonesOf(obj);obj.updateMatrixWorld(true);
 const ys=Object.values(bones).map(b=>wp(b).y),H=Math.max(...ys)-Math.min(...ys);
 const mat=color=='w'?gold:silver;
 let skinned=false;
 obj.traverse(o=>{if(o.isMesh){skinned=true;o.castShadow=true;o.frustumCulled=false;o.material=mat.clone();o.material.skinning=true}});
 if(!skinned)dress(bones,H,mat);
 obj.scale.multiplyScalar(1.6/H);
 const root=new T.Group();root.add(obj);
 const mixer=new T.AnimationMixer(obj),act=mixer.clipAction(clip);
 act.setLoop(T.LoopOnce);act.clampWhenFinished=true;act.play();
 return{root,mixer,bones,dur:clip.duration,clip,seek(t){act.time=Math.max(0,Math.min(t,clip.duration));mixer.update(0);root.updateMatrixWorld(true)}};
}

/* لحظة الضربة: أبعد امتداد لليد أو القدم أمام الجسم */
function hitTime(f){
 let best=0,at=f.dur*.5;
 for(let t=0;t<f.dur;t+=1/30){f.seek(t);const z=wp(f.bones.Hips).z;
  for(const n of['RightHand','LeftHand','RightFoot','LeftFoot'])if(f.bones[n]){const e=wp(f.bones[n]).z-z;if(e>best){best=e;at=t}}}
 return at;
}
/* بداية السقوط: أول هبوط واضح للحوض */
function fallTime(f){
 f.seek(0);const y0=wp(f.bones.Hips).y;
 for(let t=0;t<f.dur;t+=1/30){f.seek(t);if(wp(f.bones.Hips).y<y0*.82)return Math.max(0,t-.35)}
 return f.dur*.5;
}

function scene(move){
 const loader=new T.FBXLoader(),enemy=move.color=='w'?'b':'w';
 const A=fighter(loader,data.h,move.color),B=fighter(loader,data.d,enemy);
 const hit=hitTime(A),fall=fallTime(B);
 const[x1,z1]=pos(move.from),[x2,z2]=pos(move.to);
 const dir=new T.Vector3(x2-x1,0,z2-z1).normalize(),mid=new T.Vector3(x2,0,z2).addScaledVector(dir,-.45);
 A.root.position.set(x2-dir.x*.9,0,z2-dir.z*.9);A.root.rotation.y=Math.atan2(dir.x,dir.z);
 B.root.position.set(x2,0,z2);B.root.rotation.y=Math.atan2(-dir.x,-dir.z);
 const stand=pieces.children.find(o=>o.userData.sq==move.to);if(stand)stand.visible=false;
 sc.add(A.root,B.root);anim=null;

 const ui=document.createElement('div');
 ui.style.cssText='position:fixed;inset:0;z-index:4;touch-action:none';
 ui.innerHTML='<div style="position:absolute;top:0;left:0;right:0;height:11%;background:#000"></div><div style="position:absolute;bottom:0;left:0;right:0;height:11%;background:#000;display:flex;align-items:center;justify-content:center"><button style="flex:0;padding:8px 22px">تخطي</button></div>';
 document.body.appendChild(ui);

 const end=Math.max(A.dur,hit+B.dur-fall)+.3,side=Math.atan2(dir.x,dir.z)+Math.PI/2;
 let t=0,last=performance.now(),done=false;
 const finish=()=>{
  if(done)return;done=true;busy=false;sc.remove(A.root,B.root);ui.remove();
  if(stand)stand.visible=true;dirty=true;ren.shadowMap.needsUpdate=true;
  if(pending!==null){const a=pending;pending=null;window.draw(a)}
 };
 ui.querySelector('button').onclick=finish;
 (function step(now){
  if(done)return;
  const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;
  t+=dt*(Math.abs(t-hit)<.22?.3:1); /* حركة بطيئة عند الضربة */
  A.seek(t);B.seek(t+fall-hit);
  const u=Math.min(1,t/end),a=side-.6+u*1.4,d=4.6-1.4*Math.sin(u*Math.PI);
  const shake=t>hit&&t<hit+.15?(Math.random()-.5)*.09:0;
  cam.position.set(mid.x+Math.sin(a)*d+shake,1.5+u*.8+shake,mid.z+Math.cos(a)*d);cam.lookAt(mid.x,.8,mid.z);
  head.position.copy(cam.position);ren.shadowMap.needsUpdate=true;ren.render(sc,cam);
  if(t>=end)finish();else requestAnimationFrame(step);
 })(last);
}

const original=window.draw;
window.draw=anm=>{
 if(busy){pending=!!anm;return}
 original(anm);
 if(!anm||free||!data||!T.FBXLoader)return;
 const m=game.history({verbose:true}).pop();
 if(m&&m.captured=='p'&&m.piece=='p'){ /* احذف m.piece=='p' ليقاتل أي مهاجم */
  busy=true;try{scene(m)}catch(e){busy=false;info('خطأ: '+e.message);original(false)}
 }
};
})();
