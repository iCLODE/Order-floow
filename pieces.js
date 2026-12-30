/* مجسمات البيدق والفيل والملكة والملك (الحصان يبقى من knight.glb) */
/* تقليل لمعان الرقعة حتى لا يظهر ضوء يشبه المصباح عند تدوير المنظر */
sqL.roughness=sqD.roughness=.6;walnut.roughness=.6;dirty=true;
/* لون الفريق الفضي: رمادي داكن. للأغمق جرّب #5a5f69 وللأفتح #a8aeb9 */
silver.color.copy(col('#80858f'));silver.roughness=.3;
if(cache.nb)cache.nb.traverse(o=>{if(o.isMesh){o.material.color.copy(silver.color);o.material.roughness=.3}});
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
    if(c=='w'){mt.color.setRGB(1,.766,.336);mt.roughness=.28}
    mt.normalMap=old.normalMap;mt.normalScale.copy(old.normalScale);
    if(t=='p')mt.side=T.DoubleSide;
    o.material=mt;
   });
   g.add(m);g.rotation.y=c=='w'?Math.PI:0;cache[t+c]=g;
  }
  draw();
 },undefined,()=>say('تعذّر تحميل '+t+'.glb'));
}
