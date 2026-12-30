/* مجسمات البيدق والفيل والملكة والملك (الحصان يبقى من knight.glb) */
/* تدوير الجندي وحده فوق قاعدته. لتغيير الزاوية عدّل PAWN_TURN (بالدرجات) */
const PAWN_TURN=-60;
function turnSoldier(geo){
 const a=geo.attributes.position,n=geo.attributes.normal,r=PAWN_TURN*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
 for(let i=0;i<a.count;i++){
  const x=a.getX(i),y=a.getY(i),z=a.getZ(i);
  if(!(y>=.105||(y>=.095&&Math.abs(x)<.19&&z>-.2&&z<.02)))continue;
  a.setXYZ(i,x*c+(z+.1)*s,y,-x*s+(z+.1)*c-.1);
  const nx=n.getX(i),nz=n.getZ(i);n.setXYZ(i,nx*c+nz*s,n.getY(i),-nx*s+nz*c);
 }
 geo.computeBoundingBox();geo.computeBoundingSphere();
}
for(const [t,height] of [['p',1.15],['b',1.65],['q',2],['k',2.3]]){
 new T.GLTFLoader().load(t+'.glb',f=>{
  if(t=='p')f.scene.traverse(o=>{if(o.isMesh)turnSoldier(o.geometry)});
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
    o.material=mt;
   });
   g.add(m);g.rotation.y=c=='w'?Math.PI:0;cache[t+c]=g;
  }
  draw();
 },undefined,()=>say('تعذّر تحميل '+t+'.glb'));
}
