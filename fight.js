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
    p.tris.forEach((t,j)=>{if(((t[0].y+t[1].y+t[2].y)/3<cut)!==low)return;
     for(let k=0;k<3;k++)for(let c=0;c<a.itemSize;c++)data.push(a[get[c]](j*3+k))});
    x.setAttribute(name,new T.Float32BufferAttribute(data,a.itemSize,a.normalized));
   }
   x.applyMatrix4(p.rel);if(!low)x.translate(0,-cut,0);
   const mat=p.mat.clone();mat.side=T.DoubleSide;
   group.add(new T.Mesh(x,mat));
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
 const STEP=.6,WALK=STEP+1.3,HIT=WALK+.55,END=HIT+2.2;
 const finish=()=>{
  if(done)return;done=true;busy=false;block.remove();sc.remove(victim,hero,base);for(const g of[hero,base])g.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});if(bits)bits.forEach(b=>{sc.remove(b.m);b.m.geometry.dispose()});
  dirty=true;const a=pending;pending=null;
  if(a!==null)window.draw(a);else original(false);
 };
 const yaw=hero.rotation.y,up=new T.Vector3(0,1,0);
 const tilt=(fwd,roll)=>{hero.quaternion.setFromAxisAngle(up,yaw);
  hero.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(side,fwd)).premultiply(new T.Quaternion().setFromAxisAngle(dir,roll))};
 function step(now){
  if(done)return;
  try{
   const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;t+=dt;
   if(t<STEP){ /* النزول من المنصة */
    const u=t/STEP;hero.position.lerpVectors(start,down,u);
    hero.position.y=cut*(1-u*u)+Math.sin(u*Math.PI)*.18;tilt(Math.sin(u*Math.PI)*.2,0);
   }else if(t<WALK){ /* المشي */
    const u=(t-STEP)/(WALK-STEP),s=Math.sin(u*Math.PI*6);
    hero.position.lerpVectors(down,stop,u);hero.position.y=Math.abs(s)*.1;tilt(.08,s*.11);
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
   dirty=true;ren.shadowMap.needsUpdate=true;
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
