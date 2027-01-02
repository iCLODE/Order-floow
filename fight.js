/* القطعة تنزل من منصتها وتمشي وتحطم العدو. يُحمَّل بعد pieces.js و decor.js */
(()=>{
let busy=false,pending=null;
const original=window.draw;

/* تقسيم القطعة المهزومة إلى شظايا */
function shatter(obj,dir){
 obj.updateMatrixWorld(true);
 const out=[],v=new T.Vector3(),n=new T.Vector3(),SIZE=.24;
 obj.traverse(o=>{
  if(!o.isMesh)return;
  const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry,P=g.attributes.position,N=g.attributes.normal,U=g.attributes.uv;
  const nm=new T.Matrix3().getNormalMatrix(o.matrixWorld),mat=o.material.clone();mat.side=T.DoubleSide;
  const cells=new Map();
  for(let i=0;i<P.count;i+=3){
   const tri=[0,1,2].map(k=>v.fromBufferAttribute(P,i+k).applyMatrix4(o.matrixWorld).clone());
   const key=[0,1,2].map(a=>Math.floor((tri[0].getComponent(a)+tri[1].getComponent(a)+tri[2].getComponent(a))/3/SIZE)).join();
   let c=cells.get(key);if(!c)cells.set(key,c={p:[],n:[],u:[]});
   tri.forEach((q,k)=>{c.p.push(q.x,q.y,q.z);
    if(N){n.fromBufferAttribute(N,i+k).applyMatrix3(nm).normalize();c.n.push(n.x,n.y,n.z)}
    if(U)c.u.push(U.getX(i+k),U.getY(i+k))});
  }
  for(const c of cells.values()){
   const x=new T.BufferGeometry();x.setAttribute('position',new T.Float32BufferAttribute(c.p,3));
   if(N)x.setAttribute('normal',new T.Float32BufferAttribute(c.n,3));
   if(U)x.setAttribute('uv',new T.Float32BufferAttribute(c.u,2));
   x.computeBoundingBox();const mid=x.boundingBox.getCenter(new T.Vector3());x.translate(-mid.x,-mid.y,-mid.z);
   const m=new T.Mesh(x,mat);m.position.copy(mid);
   const r=()=>Math.random()-.5;
   out.push({m,v:new T.Vector3(dir.x*1.6+r()*2.2,1+Math.random()*2.5,dir.z*1.6+r()*2.2),s:new T.Vector3(r()*12,r()*12,r()*12)});
  }
 });
 return out;
}

/* فصل التمثال عن منصته: ارتفاع المنصة كنسبة من طول كل قطعة (الفيل يُقدَّر تلقائياً) */
const BASE_CUT={p:0,q:.29,k:.29,n:.237};
/*RIG*/
/* مفاصل الجندي p.glb بإحداثيات المجسم: ورك وركبة لكل ساق، وكتف ذراع السيف */
const ramp=(a,b,v)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t)};
const CUT_Y=.285,BODY=.698,CX=.025,LEG_Z=-.17,HIP=CUT_Y+.38*BODY,KNEE=CUT_Y+.22*BODY;
function turn(v,n,py,pz,a){ /* دوران حول محور أفقي جانبي */
 if(!a)return;const c=Math.cos(a),s=Math.sin(a),y=v[1]-py,z=v[2]-pz,ny=n[1],nz=n[2];
 v[1]=py+y*c-z*s;v[2]=pz+y*s+z*c;n[1]=ny*c-nz*s;n[2]=ny*s+nz*c;
}
/* الجندي الروماني soldier.glb: طوله 1 وقدماه عند الصفر ووجهه نحو +z، بلا منصة */
function soldier(v,n,q){
 const x=v[0],y=v[1],z=v[2];
 if(y<.45&&!(x>.13&&y>.28)&&!(z<-.16&&y>.27)){ /* دون غمد السيف */ /* الساقان دون الترس */
  const side=ramp(-.03,.03,x),mix=i=>q.l[i]*(1-side)+q.r[i]*side;
  turn(v,n,.27,-.03,mix(1)*ramp(.30,.23,y));
  turn(v,n,.45,-.03,mix(0)*ramp(.45,.31,y));
 }else{ /* ذراع السيف واليد والنصل */
  const near=(a,b,r)=>{const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],w=[x-a[0],y-a[1],z-a[2]],
    u=Math.max(0,Math.min(1,(w[0]*d[0]+w[1]*d[1]+w[2]*d[2])/(d[0]*d[0]+d[1]*d[1]+d[2]*d[2])));
    return 1-ramp(r,r+.025,Math.hypot(w[0]-d[0]*u,w[1]-d[1]*u,w[2]-d[2]*u))},
   elbow=[-.235,.65,-.05],hand=[-.23,.53,0];
  const arm=x<-.14?Math.max(near([-.19,.75,-.04],elbow,.055),near(elbow,hand,.08)):0,
   sword=near(hand,[.05,.575,.235],.06);
  turn(v,n,.75,-.04,q.arm*Math.max(arm,sword));
 }
}
function joint(v,n,q,type){
 const x=v[0],z=v[2],y=(v[1]-CUT_Y)/BODY;
 if(type=='k'){
  if(y<.44&&x<.085){
   const side=ramp(-.02,.02,x),w=Math.max(ramp(-.04,-.01,z),ramp(.14,.1,y)),mix=i=>(q.l[i]*(1-side)+q.r[i]*side)*w;
   turn(v,n,CUT_Y+.2*.71,.02,mix(1)*ramp(.24,.16,y));
   turn(v,n,CUT_Y+.36*.71,.02,mix(0)*ramp(.44,.3,y));
  }
  return;
 }
 if(type=='p'){soldier(v,n,q);return}
 if(y<.46&&!(x>.175&&y>.27)){ /* الساقان، مع استثناء الدرع */
  const side=ramp(-.035,.035,x-CX),mix=i=>q.l[i]*(1-side)+q.r[i]*side;
  turn(v,n,KNEE,LEG_Z,mix(1)*ramp(.26,.18,y));
  turn(v,n,HIP,LEG_Z,mix(0)*ramp(.46,.32,y));
 }else{ /* ذراع السيف */
  const arm=ramp(-.095,-.15,x)*ramp(.44,.49,y)*ramp(.8,.7,y),sword=ramp(-.02,.025,z)*(y>.45&&y<.68&&(x<.17||z>.03)?1:0);
  turn(v,n,CUT_Y+.76*BODY,-.18,q.arm*Math.max(arm,sword));
 }
}
/*END*/
/* ساقا الملك والوزير وخطوات الملكة تحت الثوب، بإحداثيات نسبة من الطول */
function legs(v,n,q,type){
 const x=v[0],y=v[1],z=v[2];
 if(type=='b'){
  /* رجلاه في وضع خطوة: اليمنى خلف اليسرى، فيُفصل بينهما بمستوى مائل لا بالعرض فقط */
  const side=ramp(-.006,.006,(x+.04)*.14-(z+.16)*.18),walking=q.k||0;
  const mix=(j,fix)=>(q.l[j]*.75+fix*walking)*(1-side)+(q.r[j]*.75-(fix?.34:0)*walking)*side;
  turn(v,n,.23,-.06-.17*side,mix(1,0)*ramp(.26,.19,y));
  turn(v,n,.41,-.13,mix(0,.15)*ramp(.41,.29,y));
  return;
 }
 const k=type=='k',side=ramp(k?-.03:-.08,k?.03:.08,x),w=k?.6*(y<.12?1:ramp(-.1,-.06,z)):.3,mix=j=>(q.l[j]*(1-side)+q.r[j]*side)*w;
 turn(v,n,.25,-.02,mix(1)*ramp(.28,.21,y));
 turn(v,n,.45,-.02,mix(0)*ramp(.45,.25,y));
}
function pose(body,q){
 const v=[0,0,0],n=[0,0,0],p=new T.Vector3();let low=Infinity;
 for(const m of body.children){
  const L=m.userData.legs;
  if(L){const P=m.geometry.attributes.position,N=m.geometry.attributes.normal;
   for(const i of L.ids){
    for(let c=0;c<3;c++){v[c]=L.p[i*3+c];n[c]=L.n[i*3+c]}
    legs(v,n,q,L.type);
    p.set(v[0],v[1],v[2]).applyMatrix4(L.rel);P.setXYZ(i,p.x,p.y,p.z);if(p.y<low)low=p.y;
    p.set(n[0],n[1],n[2]).transformDirection(L.rel);N.setXYZ(i,p.x,p.y,p.z);
   }
   P.needsUpdate=N.needsUpdate=true;continue;
  }
  const r=m.userData.rig;if(!r)continue;
  const P=m.geometry.attributes.position,N=m.geometry.attributes.normal;
  for(let i=0;i<P.count;i++){
   for(let c=0;c<3;c++){v[c]=r.p[i*3+c];n[c]=r.n[i*3+c]}
   joint(v,n,q,r.type);
   p.set(v[0],v[1],v[2]).applyMatrix4(r.rel);P.setXYZ(i,p.x,p.y-r.cut,p.z);if(p.y-r.cut<low)low=p.y-r.cut;
   p.set(n[0],n[1],n[2]).transformDirection(r.rel);N.setXYZ(i,p.x,p.y,p.z);
  }
  P.needsUpdate=N.needsUpdate=true;m.frustumCulled=false;
 }
 return low; /* أخفض نقطة، لتبقى القدم على الأرض */
}
function split(hero,type){
 hero.updateMatrixWorld(true);
 const inv=new T.Matrix4().copy(hero.matrixWorld).invert(),parts=[],v=new T.Vector3();
 if(type=='k'||type=='b'||type=='q'){ /* الملك والوزير بكامل الدقة: تُحرَّك رؤوس الساقين فقط */
  const body=new T.Group();
  hero.traverse(o=>{if(!o.isMesh)return;
   const rel=new T.Matrix4().multiplyMatrices(inv,o.matrixWorld),g=o.geometry.clone();
   const P=g.attributes.position,N=g.attributes.normal,ids=[];
   for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i);
    if(type=='k'?(y<.45&&Math.hypot(x-.137-.056*y,z-.052-.07*y)>.03&&(y<.12||z>-.1)) /* دون العصا المائلة والعباءة */
     :type=='q'?y<.45:(y<.41&&z<.1&&!(x>.09&&y>.3)&&!(x<-.17&&y>.32)))ids.push(i)} /* دون الترس والسيف */
   const p0=P.array.slice(),n0=N.array.slice();g.applyMatrix4(rel);
   const m=new T.Mesh(g,o.material.clone());m.frustumCulled=false;
   m.userData.legs={type,ids,rel,p:p0,n:n0};body.add(m);
  });
  body.scale.copy(hero.scale);return{body,base:new T.Group(),cut:0};
 }
 hero.traverse(o=>{if(!o.isMesh)return;
  const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone(),rel=new T.Matrix4().multiplyMatrices(inv,o.matrixWorld);
  const P=g.attributes.position,tris=[];
  for(let i=0;i<P.count;i+=3)tris.push([0,1,2].map(k=>v.fromBufferAttribute(P,i+k).applyMatrix4(rel).clone()));
  parts.push({g,rel,tris,mat:o.material});
 });
 let H=0;for(const p of parts)for(const t of p.tris)for(const q of t)H=Math.max(H,q.y);
 /* المنصة عريضة، وعند أعلاها يضيق المقطع فجأة */
 const N=40,sl=Array.from({length:N},()=>new T.Box3());
 for(const p of parts)for(const t of p.tris){
  const ys=t.map(q=>q.y),a=Math.max(0,Math.floor(Math.min(...ys)/H*N)),b=Math.min(N-1,Math.floor(Math.max(...ys)/H*N));
  for(let i=a;i<=b;i++)for(const q of t)sl[i].expandByPoint(q);
 }
 const area=b=>b.isEmpty()?0:(b.max.x-b.min.x)*(b.max.z-b.min.z),wide=Math.max(...sl.slice(0,4).map(area));
 let cut=(BASE_CUT[type]||0)*H;
 if(type!='p'&&!cut){const i=sl.findIndex((b,i)=>i>2&&i<N/2&&area(b)<wide*.6);cut=i<0?H*.22:i*H/N+.01}
 const body=new T.Group(),base=new T.Group();
 for(const p of parts){
  for(const[group,low]of[[base,true],[body,false]]){
   if(type=='p'&&low)continue; /* لا منصة للجندي */
   const x=new T.BufferGeometry();
   for(const[name,a]of Object.entries(p.g.attributes)){
    const data=[],get=['getX','getY','getZ','getW'];
    p.tris.forEach((t,j)=>{if(((type!='p'&&(t[0].y+t[1].y+t[2].y)/3<cut))!==low)return;
     for(let k=0;k<3;k++)for(let c=0;c<a.itemSize;c++)data.push(a[get[c]](j*3+k))});
    x.setAttribute(name,new T.Float32BufferAttribute(data,a.itemSize,a.normalized));
   }
   const rig=(type=='p'||type=='k')&&!low&&x.attributes.normal?{p:x.attributes.position.array.slice(),n:x.attributes.normal.array.slice(),rel:p.rel,cut,type}:null;
   x.applyMatrix4(p.rel);if(!low)x.translate(0,-cut,0);
   const mat=p.mat.clone();mat.side=T.DoubleSide;
   const mesh=new T.Mesh(x,mat);mesh.userData.rig=rig;group.add(mesh);
  }
 }
 body.scale.copy(hero.scale);base.scale.copy(hero.scale); /* بحجم القطعة نفسها */
 return{body,base,cut:cut*hero.scale.y};
}

/* مشي الجندي والملك؛ وعند الأكل يضرب ويحطم خصمه */
function walk(move){
 const eat=!!move.captured;
 const[x1,z1]=pos(move.from),[x2,z2]=pos(move.to);
 const[vx,vz]=pos(move.flags.includes('e')?move.to[0]+move.from[1]:move.to);
 const statue=pieces.children.find(o=>o.userData.sq==move.to);
 const{body:hero,base,cut}=split(statue,move.piece);statue.visible=false;sc.add(base,hero);
 base.quaternion.copy(statue.quaternion);hero.quaternion.copy(statue.quaternion);
 /* توضع في مربع البداية فوراً، حتى لا تومض وسط الرقعة قبل أول إطار */
 base.position.set(x1,0,z1);hero.position.set(x1,cut,z1);
 let victim=null,loser=null,bits=null;
 if(eat){
  loser=pieces.children[pieces.children.length-1];loser.visible=false;
  victim=piece(move.captured,move.color=='w'?'b':'w');victim.position.set(vx,0,vz);sc.add(victim);
 }
 anim=null;
 const start=new T.Vector3(x1,0,z1),end=new T.Vector3(x2,0,z2),goal=new T.Vector3(vx,0,vz);
 const dir=goal.clone().sub(start).normalize(),side=new T.Vector3(dir.z,0,-dir.x),up=new T.Vector3(0,1,0);
 const down=start.clone().addScaledVector(dir,cut?.42:0),stop=goal.clone().addScaledVector(dir,eat?-.6:-.45);
 /* المجسم وجهه نحو +z، فيدار مباشرة نحو الهدف */
 const yaw=Math.atan2(dir.x,dir.z);
 const tilt=a=>hero.quaternion.setFromAxisAngle(up,yaw).premultiply(new T.Quaternion().setFromAxisAngle(side,a));
 const gait=(ph,k)=>({l:[-.75*k*Math.sin(ph),(.1+1.35*Math.max(0,Math.cos(ph)))*k],r:[.75*k*Math.sin(ph),(.1+1.35*Math.max(0,-Math.cos(ph)))*k],arm:-.12*k*Math.sin(ph),k,ph});
 const hop=a=>({l:[-.8*a,1.1*a],r:[-.2*a,.5*a],arm:0});
 const block=document.createElement('div');block.style.cssText='position:fixed;inset:0;z-index:4;touch-action:none';document.body.appendChild(block);
 const STEP=cut?.8:.001,WALK=STEP+Math.min(4,.9+stop.distanceTo(down)*.45),HIT=WALK+.55,CLIMB=eat?HIT+1.1:WALK,END=eat?HIT+2.2:WALK+.6;
 let t=0,last=performance.now(),done=false;
 const finish=()=>{
  if(done)return;done=true;busy=false;block.remove();sc.remove(hero,base);if(victim)sc.remove(victim);
  for(const g of[hero,base])g.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});
  if(bits)bits.forEach(b=>{sc.remove(b.m);b.m.geometry.dispose()});
  dirty=true;const a=pending;pending=null;
  if(a!==null)window.draw(a);else original(false);
 };
 function step(now){
  if(done)return;
  try{
   const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;t+=dt*1.02; /* أسرع بـ2% */
   let q=hop(0),ground=false;
   if(t<STEP){ /* النزول من المنصة */
    const u=t/STEP,a=Math.sin(u*Math.PI);q=hop(a);
    hero.position.lerpVectors(start,down,u);hero.position.y=cut*(1-u*u)+a*.18;tilt(a*.2);
   }else if(t<WALK){
    const u=(t-STEP)/(WALK-STEP);q=gait(u*Math.PI*2*Math.max(2,Math.round(stop.distanceTo(down)*1.2)),ramp(0,.12,u)*ramp(1,.88,u));
    hero.position.lerpVectors(down,stop,u);hero.position.y=0;tilt(.06);ground=true;
    if(move.piece=='q'){const w=q.k*Math.sin(q.ph);hero.quaternion.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),.035*w))} /* تمايل خفيف مع كل خطوة */
    if(!eat)base.position.lerpVectors(start,end,u); /* المنصة تتبعه */
   }else{
    if(!eat)base.position.copy(end);
    if(eat&&t<CLIMB){
     const h=t-WALK,lift=ramp(0,.35,h),cutD=ramp(.4,.55,h),rest=ramp(.9,1.1,h),k=lift*(1-rest);
     q={l:[.4*k,.25*k],r:[-.65*k,.7*k],arm:(-1.35*lift*(1-cutD)+.75*cutD)*(1-rest)};
     const back=ramp(0,.3,h)*(1-ramp(.4,.55,h));
     hero.position.copy(stop).addScaledVector(dir,.35*ramp(.4,.55,h)-.2*back);hero.position.y=0;tilt(-back*.2+.3*cutD*(1-rest));ground=true;
     if(t>=HIT){
      if(!bits){bits=shatter(victim,dir);sc.remove(victim);bits.forEach(b=>sc.add(b.m));if(navigator.vibrate)navigator.vibrate(60)}
     }
     base.position.lerpVectors(start,end,ramp(HIT+.2,CLIMB,t));
    }else{ /* الصعود على المنصة */
     const c=Math.max(0,Math.min(1,(t-CLIMB)/.55)),a=Math.sin(c*Math.PI);q=hop(a);
     base.position.copy(end);
     hero.position.copy(stop);if(eat)hero.position.addScaledVector(dir,.35);
     hero.position.lerp(end,c);hero.position.y=cut*c+a*.3;tilt(0);
     if(!cut){q=gait(c*Math.PI*2,a);hero.position.y=0;ground=true} /* الجندي يمشي إلى مربعه */
    }
   }
   if(bits)for(const b of bits){
    b.v.y-=9*dt;b.m.position.addScaledVector(b.v,dt);
    if(b.m.position.y<.05){b.m.position.y=.05;b.v.set(b.v.x*.7,Math.abs(b.v.y)*.25,b.v.z*.7);b.s.multiplyScalar(.7)}
    b.m.rotation.x+=b.s.x*dt;b.m.rotation.y+=b.s.y*dt;b.m.rotation.z+=b.s.z*dt;
    if(t>END-.4)b.m.scale.setScalar(Math.max(0,(END-t)/.4));
   }
   const low=pose(hero,q);if(ground)hero.position.y-=low; /* القدم على الرقعة */
   dirty=true;ren.shadowMap.needsUpdate=true;
   if(t<END)requestAnimationFrame(step);else finish();
  }catch(e){say('خطأ: '+e.message);finish()}
 }
 requestAnimationFrame(step);
}

/* الحصان والقلعة: يقفز عالياً ويسقط على خصمه فيتحطم */
function slam(move){
 const[x1,z1]=pos(move.from),[x2,z2]=pos(move.to);
 const horse=pieces.children.find(o=>o.userData.sq==move.to),loser=pieces.children[pieces.children.length-1];
 const victim=piece(move.captured,move.color=='w'?'b':'w');victim.position.set(x2,0,z2);
 anim=null;loser.visible=false;sc.add(victim);horse.position.set(x1,0,z1);
 const block=document.createElement('div');block.style.cssText='position:fixed;inset:0;z-index:4;touch-action:none';document.body.appendChild(block);
 let t=0,last=performance.now(),bits=null,done=false;const HIT=.85,END=2;
 const finish=()=>{
  if(done)return;done=true;busy=false;block.remove();sc.remove(victim);
  if(bits)bits.forEach(b=>{sc.remove(b.m);b.m.geometry.dispose()});
  dirty=true;const a=pending;pending=null;
  if(a!==null)window.draw(a);else original(false);
 };
 function step(now){
  if(done)return;
  try{
   const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;t+=dt*1.02; /* أسرع بـ2% */
   const u=Math.min(1,t/HIT),h=ramp(0,.7,u),fall=Math.max(0,(u-.65)/.35);
   horse.position.set(x1+(x2-x1)*h,3.4*Math.sin(Math.min(1,u/.65)*Math.PI/2)*(1-fall*fall),z1+(z2-z1)*h);
   if(u==1&&!bits){bits=shatter(victim,new T.Vector3(x2-x1,0,z2-z1).normalize());sc.remove(victim);bits.forEach(b=>sc.add(b.m));if(navigator.vibrate)navigator.vibrate(80)}
   if(bits)for(const b of bits){
    b.v.y-=9*dt;b.m.position.addScaledVector(b.v,dt);
    if(b.m.position.y<.05){b.m.position.y=.05;b.v.set(b.v.x*.7,Math.abs(b.v.y)*.25,b.v.z*.7);b.s.multiplyScalar(.7)}
    b.m.rotation.x+=b.s.x*dt;b.m.rotation.y+=b.s.y*dt;b.m.rotation.z+=b.s.z*dt;
    if(t>END-.4)b.m.scale.setScalar(Math.max(0,(END-t)/.4));
   }
   dirty=true;
   if(t<END)requestAnimationFrame(step);else finish();
  }catch(e){say('خطأ: '+e.message);finish()}
 }
 requestAnimationFrame(step);
}

window.fighting=()=>busy; /* هل حركة القتال مستمرة؟ */
window.draw=anm=>{
 if(busy){pending=!!anm;return}
 original(anm);
 if(!anm||free)return;
 const m=game.history({verbose:true}).pop();
 /* الجندي والملك فقط؛ بقية القطع تتحرك كالقلعة */
 const leap=m&&(m.piece=='n'||m.piece=='r')&&m.captured;
 if(m&&!m.promotion&&(leap||m.piece=='p'||m.piece=='k'||m.piece=='b'||m.piece=='q')){
  busy=true;try{leap?slam(m):walk(m)}catch(e){busy=false;say('خطأ: '+e.message);original(false)}
 }
};

const loaded=t=>{const c=cache[t+'w'].children[0];return !!c&&!c.isMesh}; /* الأشكال القديمة أبناؤها Mesh مباشرة */
/* لا تظهر الرقعة إلا بعد تحميل المجسمات، حتى لا تومض الأشكال القديمة */
const show=()=>{ren.domElement.style.animation='none';ren.domElement.style.visibility='visible';dirty=true};
const began=Date.now();
(function wait(){
 if(window.boardReady&&['p','n','b','q','k'].every(t=>cache[t+'w']&&loaded(t))||Date.now()-began>60000)setTimeout(show,200);
 else setTimeout(wait,150);
})();
})();
