/* مجسمات البيدق والفيل والملكة والملك (الحصان يبقى من knight.glb) */
/* تقليل لمعان الرقعة حتى لا يظهر ضوء يشبه المصباح عند تدوير المنظر */
sqL.roughness=sqD.roughness=.6;walnut.roughness=.6;dirty=true;
/* لون الفريق الفضي: رمادي داكن. للأغمق جرّب #5a5f69 وللأفتح #a8aeb9 */
silver.color.copy(col('#80858f'));silver.roughness=.3;
if(cache.nb)cache.nb.traverse(o=>{if(o.isMesh){o.material.color.copy(silver.color);o.material.roughness=.3}});
/* بلا ظلال */
sun.castShadow=false;
/* دقة رسم أعلى */
const setRatio=ren.setPixelRatio.bind(ren);
ren.setPixelRatio=v=>setRatio(v<1?1.1:Math.min(devicePixelRatio,2));
ren.setPixelRatio(2);fit();
/* ذهبي معتّق فيه قليل من السواد. للأفتح جرّب #d6a240 وللأغمق #a87a2c */
gold.color.copy(col('#bf8d35'));gold.roughness=.3;
const drawBase=draw;
/* ميلان الحصان بالدرجات حتى يظهر جانبه. 0 = متجه للأمام */
const KNIGHT_TURN=35;
draw=anm=>{for(const c of ['w','b'])if(cache['n'+c])cache['n'+c].rotation.y=(c=='w'?-1:1)*Math.PI/2+KNIGHT_TURN*Math.PI/180;for(const c of ['w','b'])if(cache['n'+c])cache['n'+c].traverse(o=>{if(o.isMesh&&o.material.side!=T.DoubleSide){o.material.side=T.DoubleSide;o.material.needsUpdate=true}});if(cache.nw)cache.nw.traverse(o=>{if(o.isMesh){o.material.color.copy(gold.color);o.material.roughness=.3}});drawBase(anm)};
draw();
for(const [t,height] of [['p',1.45],['b',1.65],['q',2],['k',2.3]]){
 new T.GLTFLoader().load(t+'.glb'+(t=='p'?'?v=3':''),f=>{
  for(const c of ['w','b']){
   const m=f.scene.clone(),g=new T.Group();
   const s=new T.Box3().setFromObject(m).getSize(new T.Vector3());
   m.scale.multiplyScalar(Math.min(height/s.y,1.2/Math.max(s.x,s.z)));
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
    const old=o.material,mt=(c=='w'?gold:silver).clone();
    if(c=='w')mt.roughness=.3;
    mt.normalMap=old.normalMap;mt.normalScale.copy(old.normalScale);
    if(t=='p')mt.side=T.DoubleSide;
    o.material=mt;
   });
   g.add(m);g.rotation.y=c=='w'?Math.PI:0;cache[t+c]=g;
  }
  draw();
 },undefined,()=>say('تعذّر تحميل '+t+'.glb'));
}

/* محيط 360: ملف EXR بدقته الأصلية. لتغيير المكان غيّر اسم الملف في آخر سطر */
const addScript=src=>new Promise((ok,no)=>{const e=document.createElement('script');e.src=src;e.onload=ok;e.onerror=no;document.head.appendChild(e)});
const three='https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/';
addScript(three+'libs/fflate.min.js').then(()=>addScript(three+'loaders/EXRLoader.js')).then(()=>{
 new T.EXRLoader().setDataType(T.HalfFloatType).load('jongersfontein_rocks_2k.exr',t=>{
  t.mapping=T.EquirectangularReflectionMapping;sc.background=t;
  /* السماح بإمالة المنظر أكثر لرؤية المكان */
  const move=cv.onpointermove;
  cv.onpointermove=e=>{const p=pts.get(e.pointerId),before=ph,dy=p?e.clientY-p.y:0;move(e);if(p&&pts.size==1&&moved)ph=clamp(before-dy*.005,.05,1.45)};
  ph=1.1;dirty=true;
 },undefined,()=>say('تعذّر تحميل صورة المكان'));
}).catch(()=>say('تعذّر تحميل قارئ صورة المكان'));
