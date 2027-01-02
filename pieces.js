/* مجسمات البيدق والفيل والملكة والملك (الحصان يبقى من knight.glb) */
/* تقليل لمعان الرقعة حتى لا يظهر ضوء يشبه المصباح عند تدوير المنظر */
sqL.roughness=sqD.roughness=.6;walnut.roughness=.6;dirty=true;
/* لون الفريق الثاني: أبيض مائل للرمادي. للأغمق جرّب #b9bcc2 وللأفتح #e8e9ec */
silver.color.copy(col('#b9bec8'));silver.roughness=.15;silver.envMapIntensity=1.6;silver.metalness=.95;
if(cache.nb)cache.nb.traverse(o=>{if(o.isMesh){o.material.color.copy(silver.color);o.material.roughness=.15;o.material.envMapIntensity=1.6;o.material.metalness=.95}});
/* بلا ظلال */
sun.castShadow=false;
/* دقة رسم أعلى */
const setRatio=ren.setPixelRatio.bind(ren);
if(!LITE){ren.setPixelRatio=v=>setRatio(v<1?1.1:Math.min(devicePixelRatio,2));
ren.setPixelRatio(2);fit()}
/* ذهبي معتّق فيه قليل من السواد. للأفتح جرّب #d6a240 وللأغمق #a87a2c */
gold.color.copy(col('#bf8d35'));gold.roughness=.3;
const drawBase=draw;
/* ميلان الحصان بالدرجات حتى يظهر جانبه. 0 = متجه للأمام */
const KNIGHT_TURN=35;
draw=anm=>{if(!LITE)for(const c of ['w','b'])if(cache['n'+c])cache['n'+c].rotation.y=(c=='w'?-1:1)*Math.PI/2+KNIGHT_TURN*Math.PI/180;for(const c of ['w','b'])if(!LITE&&cache['n'+c])cache['n'+c].traverse(o=>{if(o.isMesh&&o.material.side!=T.DoubleSide){o.material.side=T.DoubleSide;o.material.needsUpdate=true}});drawBase(anm)};
draw();
for(const [t,height] of LITE?[]:[['p',1.45],['b',1.95],['q',2],['k',2.3]]){
 new T.GLTFLoader().load({p:'soldier.glb?v=3',b:'bishop.glb',q:'queen.glb',k:'king.glb'}[t],f=>{
  for(const c of ['w','b']){
   const m=f.scene.clone(),g=new T.Group();
   const s=new T.Box3().setFromObject(m).getSize(new T.Vector3());
   m.scale.multiplyScalar(Math.min(height/s.y,(t=='b'?1.35:1.2)/Math.max(s.x,s.z)));
   const box=new T.Box3().setFromObject(m),p=box.getCenter(new T.Vector3());
   /* التوسيط على قاعدة المجسم حتى لا يزيحه الرمح أو السلاح */
   m.updateMatrixWorld(true);
   const foot=new T.Box3(),v=new T.Vector3(),top=box.min.y+(box.max.y-box.min.y)*.1;
   m.traverse(o=>{if(!o.isMesh)return;const a=o.geometry.attributes.position;
    for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld);if(v.y<top)foot.expandByPoint(v)}});
   foot.getCenter(p);
   m.position.x-=p.x;m.position.z-=p.z;m.position.y-=box.min.y;
   m.traverse(o=>{
    if(!o.isMesh)return;
    o.castShadow=o.receiveShadow=true;
    const old=o.material,mt=(c=='w'?porph:silver).clone();
    gild(o.geometry);
    mt.normalMap=old.normalMap;mt.normalScale.copy(old.normalScale);
    if(t=='p')mt.side=T.DoubleSide;
    o.material=mt;
   });
   g.add(m);g.rotation.y=c=='w'?Math.PI:0;cache[t+c]=g;
  }
  draw();
 },undefined,()=>say('تعذّر تحميل '+t+'.glb'));
}

/* بلا صورة محيطة. السماح بإمالة المنظر أكثر لرؤية الطاولة */
const moveCam=cv.onpointermove;
cv.onpointermove=e=>{const p=pts.get(e.pointerId),before=ph,dy=p?e.clientY-p.y:0;moveCam(e);if(p&&pts.size==1&&moved)ph=clamp(before-dy*.005,.05,1.45)};

/* زر الفأرة الأيمن: يمسك المكان الذي تحت المؤشر ويسحب الكاميرا معه */
let grab=null;
const floor=new T.Plane(new T.Vector3(0,1,0),0);
const under=e=>{ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},cam);return ray.ray.intersectPlane(floor,new T.Vector3())};
const downBase=cv.onpointerdown,dragBase=cv.onpointermove;
cv.addEventListener('contextmenu',e=>e.preventDefault());
cv.onpointerdown=e=>{
 if(e.pointerType!='mouse'||e.button!=2)return downBase(e);
 e.preventDefault();grab=under(e);
 if(grab){try{cv.setPointerCapture(e.pointerId)}catch(x){}cv.style.cursor='grabbing'}
};
cv.onpointermove=e=>{
 if(!grab)return dragBase(e);
 const now=under(e);if(!now)return;
 const x=clamp(tx+grab.x-now.x,-5,5),z=clamp(tz+grab.z-now.z,-6,6);
 cam.position.x+=x-tx;cam.position.z+=z-tz;cam.updateMatrixWorld();
 tx=x;tz=z;dirty=true;
};
const drop=()=>{grab=null;cv.style.cursor=''};
for(const n of ['pointerup','pointercancel','lostpointercapture'])cv.addEventListener(n,drop);

/* تبديل الرسوم (الأيقونة في الشريط السفلي)، وتنبيه إذا كانت الحركة ثقيلة رغم الكشف */
const setGfx=v=>{try{localStorage.setItem('gfx',v);localStorage.removeItem('gfxBoot')}catch(e){return}location.reload()};
if(!LITE&&GFX=='auto'){
 let frames=0,start=0,slow=0;
 const watch=now=>{
  if(!start||document.hidden||now-start>6000){start=now;frames=0}
  else if(++frames&&now-start>=3000){
   slow=frames*1000/(now-start)<24?slow+1:0;start=now;frames=0;
   if(slow>=3&&$('modal').style.display!='flex')return ask('الحركة ثقيلة','هل تريد الوضع الخفيف؟ ستُعاد اللعبة، وقد تبدأ مباراة الكمبيوتر من جديد.',[['نعم',()=>setGfx('lite')],['لا']]);
  }
  requestAnimationFrame(watch);
 };
 setTimeout(()=>requestAnimationFrame(watch),10000);
}

/* الوضع الخفيف: ظل ناعم مرسوم تحت كل قطعة (أخف بكثير من الظلال الحقيقية) */
if(LITE){
 const map=tex(128,128,g=>{const r=g.createRadialGradient(64,64,20,64,64,64);r.addColorStop(0,'rgba(0,0,0,.75)');r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.fillRect(0,0,128,128)});
 const geo=new T.PlaneGeometry(1.15,1.15),mat=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false});
 const plain=draw;
 draw=anm=>{plain(anm);for(const g of pieces.children){if(g.userData.blob)continue;
  const m=new T.Mesh(geo,mat);m.rotation.x=-Math.PI/2;m.position.y=.02;m.raycast=()=>{};g.add(m);g.userData.blob=true}dirty=true};
 draw();
}

/* الوضع الخفيف: القطعة تزحف إلى خصمها فيتكسر إلى شظايا */
if(LITE){
 const shard=new T.TetrahedronGeometry(.13),before=draw;let junk=[],turnNo=0;
 const clear=()=>{turnNo++;for(const o of junk)sc.remove(o);junk=[]};
 draw=anm=>{
  clear();before(anm);
  if(!anm||free||!anim)return;
  const m=game.history({verbose:true}).pop();if(!m||!m.captured)return;
  const[x,z]=pos(m.flags.includes('e')?m.to[0]+m.from[1]:m.to),a=anim,me=turnNo;
  const loser=pieces.children[pieces.children.length-1];loser.visible=false; /* لا يظهر في الجانب قبل كسره */
  const vc=m.color=='w'?'b':'w',victim=piece(m.captured,vc,look(m.captured,vc,m.to));victim.position.set(x,0,z);victim.rotation.y=th;sc.add(victim);junk.push(victim);
  let bits=null,start=0;
  const step=now=>{
   if(me!=turnNo)return;
   if(!bits){
    if(a.t<.72)return requestAnimationFrame(step);
    let mat;victim.traverse(o=>{if(!mat&&o.isMesh)mat=o.material});
    sc.remove(victim);start=now;
    bits=[...Array(36)].map(()=>{const b=new T.Mesh(shard,mat),r=Math.random,h=r()*1.2;b.position.set(x+r()*.4-.2,h,z+r()*.4-.2);b.rotation.set(r()*6,r()*6,r()*6);b.userData.v=[r()*3-1.5,1+r()*2.5,r()*3-1.5];b.raycast=()=>{};sc.add(b);junk.push(b);return b});
    if(navigator.vibrate)navigator.vibrate(50);
   }
   const s=(now-start)/1000;
   for(const b of bits){const v=b.userData.v;
    if(b.position.y>.07){v[1]-=.22;b.position.x+=v[0]*.02;b.position.y+=v[1]*.02;b.position.z+=v[2]*.02;b.rotation.x+=.15}
    else b.position.y=.07;
    b.scale.setScalar(Math.max(0,Math.min(1,(1.4-s)*2.5)))}
   dirty=true;
   if(s<1.4)requestAnimationFrame(step);else{clear();loser.visible=true}
  };
  requestAnimationFrame(step);
 };
}
