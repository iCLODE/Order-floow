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
const BASE_CUT={p:.29,q:.29,k:.29,n:.237};
/*RIG*/
/* مفاصل الجندي p.glb بإحداثيات المجسم: ورك وركبة لكل ساق، وكتف ذراع السيف */
const ramp=(a,b,v)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t)};
const CUT_Y=.285,BODY=.698,CX=.025,LEG_Z=-.17,HIP=CUT_Y+.38*BODY,KNEE=CUT_Y+.22*BODY;
function turn(v,n,py,pz,a){ /* دوران حول محور أفقي جانبي */
 if(!a)return;const c=Math.cos(a),s=Math.sin(a),y=v[1]-py,z=v[2]-pz,ny=n[1],nz=n[2];
 v[1]=py+y*c-z*s;v[2]=pz+y*s+z*c;n[1]=ny*c-nz*s;n[2]=ny*s+nz*c;
}
function joint(v,n,q){
 const x=v[0],z=v[2],y=(v[1]-CUT_Y)/BODY;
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
function pose(body,q){
 const v=[0,0,0],n=[0,0,0],p=new T.Vector3();let low=Infinity;
 for(const m of body.children){const r=m.userData.rig;if(!r)continue;
  const P=m.geometry.attributes.position,N=m.geometry.attributes.normal;
  for(let i=0;i<P.count;i++){
   for(let c=0;c<3;c++){v[c]=r.p[i*3+c];n[c]=r.n[i*3+c]}
   joint(v,n,q);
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
 if(!cut){const i=sl.findIndex((b,i)=>i>2&&i<N/2&&area(b)<wide*.6);cut=i<0?H*.22:i*H/N+.01}
 const body=new T.Group(),base=new T.Group();
 for(const p of parts){
  for(const[group,low]of[[base,true],[body,false]]){
   const x=new T.BufferGeometry();
   for(const[name,a]of Object.entries(p.g.attributes)){
    const data=[],get=['getX','getY','getZ','getW'];
    p.tris.forEach((t,j)=>{const cy=(t[0].y+t[1].y+t[2].y)/3,long=Math.max(t[0].distanceTo(t[1]),t[1].distanceTo(t[2]),t[2].distanceTo(t[0]));
     if((cy<cut||(type=='p'&&cy<cut+.05&&long>.09))!==low)return;
     for(let k=0;k<3;k++)for(let c=0;c<a.itemSize;c++)data.push(a[get[c]](j*3+k))});
    x.setAttribute(name,new T.Float32BufferAttribute(data,a.itemSize,a.normalized));
   }
   const rig=type=='p'&&!low&&x.attributes.normal?{p:x.attributes.position.array.slice(),n:x.attributes.normal.array.slice(),rel:p.rel,cut}:null;
   x.applyMatrix4(p.rel);if(!low)x.translate(0,-cut,0);
   const mat=p.mat.clone();mat.side=T.DoubleSide;
   const mesh=new T.Mesh(x,mat);mesh.userData.rig=rig;group.add(mesh);
  }
 }
 return{body,base,cut};
}

function attack(move){
 const enemy=move.color=='w'?'b':'w';
 const[x1,z1]=pos(move.from),[x2,z2]=pos(move.to);
 const[vx,vz]=pos(move.flags.includes('e')?move.to[0]+move.from[1]:move.to);
 const statue=pieces.children.find(o=>o.userData.sq==move.to);
 const{body:hero,base,cut}=split(statue,move.promotion||move.piece);statue.visible=false;sc.add(base,hero);
 const loser=pieces.children[pieces.children.length-1];loser.visible=false; /* النسخة الصغيرة خارج الرقعة */
 const victim=piece(move.captured,enemy);victim.position.set(vx,0,vz);sc.add(victim);
 anim=null;
 const dir=new T.Vector3(vx-x1,0,vz-z1).normalize();
 const down=new T.Vector3(vx-x1,0,vz-z1).normalize().multiplyScalar(.42).add(new T.Vector3(x1,0,z1));
 const stop=new T.Vector3(vx,0,vz).addScaledVector(dir,-.6),start=new T.Vector3(x1,0,z1),end=new T.Vector3(x2,0,z2);
 hero.position.copy(start).setY(cut);base.position.copy(start);
 hero.rotation.y=Math.atan2(dir.x,dir.z)-(move.color=='w'?Math.PI:0)-(move.piece=='n'?KNIGHT_TURN*Math.PI/180:0);
 const side=new T.Vector3(dir.z,0,-dir.x);
 const block=document.createElement('div');block.style.cssText='position:fixed;inset:0;z-index:4;touch-action:none';document.body.appendChild(block);
 let t=0,last=performance.now(),bits=null,done=false;
 const STEP=.8,WALK=STEP+2.6,HIT=WALK+.55,END=HIT+2.2;
 const finish=()=>{
  if(done)return;done=true;busy=false;block.remove();sc.remove(victim,hero,base);for(const g of[hero,base])g.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});if(bits)bits.forEach(b=>{sc.remove(b.m);b.m.geometry.dispose()});
  dirty=true;const a=pending;pending=null;
  if(a!==null)window.draw(a);else original(false);
 };
 const yaw=hero.rotation.y,up=new T.Vector3(0,1,0);
 const tilt=(fwd,roll)=>{hero.quaternion.setFromAxisAngle(up,yaw);
  hero.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(side,fwd)).premultiply(new T.Quaternion().setFromAxisAngle(dir,roll))};
 const rigged=move.piece=='p';
 /* وضعية المفاصل: [ورك،ركبة] لكل ساق + ذراع السيف */
 const gait=(ph,k)=>({l:[-.75*k*Math.sin(ph),(.1+1.35*Math.max(0,Math.cos(ph)))*k],r:[.75*k*Math.sin(ph),(.1+1.35*Math.max(0,-Math.cos(ph)))*k],arm:-.12*k*Math.sin(ph)});
 function animate(){
  if(!rigged)return;let q;
  if(t<STEP){const a=Math.sin(t/STEP*Math.PI);q={l:[-.8*a,1.1*a],r:[-.15*a,.45*a],arm:0}}
  else if(t<WALK){const u=(t-STEP)/(WALK-STEP);q=gait(u*Math.PI*4,ramp(0,.12,u)*ramp(1,.88,u))}
  else{
   const h=t-WALK,up=ramp(0,.35,h),cutD=ramp(.4,.55,h),rest=ramp(.9,1.3,h),k=up*(1-rest);
   q={l:[.4*k,.25*k],r:[-.65*k,.7*k],arm:(-1.35*up*(1-cutD)+.75*cutD)*(1-rest)};
   if(t>HIT+1.1){const c=ramp(HIT+1.1,HIT+1.6,t),a=Math.sin(c*Math.PI);q={l:[-.8*a,1.1*a],r:[-.2*a,.5*a],arm:0}}
  }
  const low=pose(hero,q);
  if(t>STEP&&t<HIT+1.1)hero.position.y-=low; /* القدم تلامس الرقعة */
 }
 let joints=0;hero.children.forEach(m=>{if(m.userData.rig)joints+=m.userData.rig.p.length/3});
 say('حركة v7 — '+(rigged?'نقاط المفاصل: '+joints:'هذه القطعة بلا مفاصل'));
 function step(now){
  if(done)return;
  try{
   const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;t+=dt;
   if(t<STEP){ /* النزول من المنصة */
    const u=t/STEP;hero.position.lerpVectors(start,down,u);
    hero.position.y=cut*(1-u*u)+Math.sin(u*Math.PI)*.18;tilt(Math.sin(u*Math.PI)*.2,0);
   }else if(t<WALK){ /* المشي */
    const u=(t-STEP)/(WALK-STEP),s=rigged?0:Math.sin(u*Math.PI*6);
    hero.position.lerpVectors(down,stop,u);hero.position.y=Math.abs(s)*.1;tilt(.06,s*.11);
   }else if(t<HIT){ /* يرجع للخلف ثم ينقض */
    const u=(t-WALK)/(HIT-WALK),back=u<.6?u/.6:1-(u-.6)/.4,rush=u<.6?0:(u-.6)/.4;
    hero.position.copy(stop).addScaledVector(dir,rush*.35-back*.25);tilt(-back*.4+rush*.6,0);
   }else{
    if(!bits){bits=shatter(victim,dir);sc.remove(victim);bits.forEach(b=>sc.add(b.m));if(navigator.vibrate)navigator.vibrate(60)}
    for(const b of bits){
     b.v.y-=9*dt;b.m.position.addScaledVector(b.v,dt);
     if(b.m.position.y<.05){b.m.position.y=.05;b.v.set(b.v.x*.7,Math.abs(b.v.y)*.25,b.v.z*.7);b.s.multiplyScalar(.7)}
     b.m.rotation.x+=b.s.x*dt;b.m.rotation.y+=b.s.y*dt;b.m.rotation.z+=b.s.z*dt;
     if(t>END-.4)b.m.scale.setScalar(Math.max(0,(END-t)/.4));
    }
    const u=Math.min(1,(t-HIT)/.9),c=Math.max(0,Math.min(1,(t-HIT-1.1)/.5));
    base.position.lerpVectors(start,end,Math.max(0,Math.min(1,(t-HIT-.2)/.8))); /* المنصة تلحق به */
    hero.position.copy(stop).addScaledVector(dir,.35*(1-u)).lerp(end,c);
    hero.position.y=cut*c+Math.sin(c*Math.PI)*.3;tilt(.6*Math.max(0,1-u*2),0);
   }
   animate();dirty=true;ren.shadowMap.needsUpdate=true;
   if(t<END)requestAnimationFrame(step);else finish();
  }catch(e){say('خطأ: '+e.message);finish()}
 }
 requestAnimationFrame(step);
}

window.draw=anm=>{
 if(busy){pending=!!anm;return}
 original(anm);
 if(!anm||free)return;
 const m=game.history({verbose:true}).pop();
 if(m&&m.captured&&m.piece!='r' /* القلعة بلا تمثال */){
  busy=true;try{attack(m)}catch(e){busy=false;say('خطأ: '+e.message);original(false)}
 }
};
})();
