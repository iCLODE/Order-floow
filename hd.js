/* رسومات واقعية: جيش روماني برونزي ورقعة رخام. يُحمَّل بعد سكربت اللعبة */
(()=>{
const V=(x,y,z)=>new T.Vector3(x,y,z),rnd=Math.random;
function stone(base,a,b,veins){return tex(512,512,g=>{g.fillStyle=base;g.fillRect(0,0,512,512);
 for(let i=0;i<5000;i++){g.globalAlpha=rnd()*.13;g.fillStyle=rnd()<.5?a:b;g.beginPath();g.arc(rnd()*512,rnd()*512,rnd()*rnd()*16,0,7);g.fill()}
 g.strokeStyle=b;for(let i=0;i<veins;i++){let x=rnd()*512,y=rnd()*512;g.globalAlpha=.1+rnd()*.35;g.lineWidth=.5+rnd()*2;g.beginPath();g.moveTo(x,y);for(let k=0;k<12;k++){x+=rnd()*60-20;y+=rnd()*50-25;g.lineTo(x,y)}g.stroke()}})}
const metal=(base,a,b,r)=>{const t=stone(base,a,b,0);t.wrapS=t.wrapT=T.RepeatWrapping;return new T.MeshStandardMaterial({map:t,bumpMap:t,bumpScale:.006,metalness:.85,roughness:r,envMapIntensity:1.3})};
const MAT={w:metal('#b9c4c2','#5f8f92','#f2ead8',.38),b:metal('#7a5038','#24160f','#c98a55',.34)};
const PED={w:metal('#8fa9ab','#3f6a70','#d9e2dc',.5),b:metal('#4a2a20','#160c08','#8a5a3c',.45)};
for(const[m,t]of[[sqL,stone('#b7b0a2','#8d877b','#f0ebe0',14)],[sqD,stone('#37332f','#15120f','#b9b0a0',16)]]){m.map=t;m.roughness=.1;m.metalness=.15;m.envMapIntensity=1.2;m.needsUpdate=true}
const rock=stone('#7d7266','#4c443c','#b4a896',6),rockM=new T.MeshStandardMaterial({map:rock,bumpMap:rock,bumpScale:.04,roughness:.85});
sc.children.forEach(o=>{const p=o.geometry&&o.geometry.parameters;if(p&&p.width>=8.3&&p.width<=9.3)o.material=rockM});

/* أدوات النحت */
const limb=(g,m,a,b,r1,r2=r1)=>{const d=b.clone().sub(a),x=add(new T.CylinderGeometry(r2,r1,d.length(),10),m,0,0,0,g);x.position.copy(a).addScaledVector(d,.5);x.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());add(new T.SphereGeometry(r2,10,8),m,b.x,b.y,b.z,g)};
const robe=(g,m,pts,folds=13,amp=.09)=>{const geo=new T.LatheGeometry(pts.map(p=>new T.Vector2(...p)),64),a=geo.attributes.position;
 for(let i=0;i<a.count;i++){const x=a.getX(i),z=a.getZ(i),y=a.getY(i),t=Math.atan2(x,z),k=1+amp*Math.sin(t*folds+y*5)*Math.max(0,1.2-y);a.setX(i,x*k);a.setZ(i,z*k*.8)}
 geo.computeVertexNormals();add(geo,m,0,0,0,g)};
const ball=(g,m,r,x,y,z,sx=1,sy=1,sz=1)=>add(new T.SphereGeometry(r,16,12),m,x,y,z,g).scale.set(sx,sy,sz);
function head(g,m,y){limb(g,m,V(0,y-.14,0),V(0,y-.06,0),.045);ball(g,m,.095,0,y,0,.9,1.1,.95);ball(g,m,.022,0,y-.01,.09,.8,1.4,1)}
function helmet(g,m,y,crest){ball(g,m,.112,0,y+.035,-.008,1,.85,1.05);add(new T.TorusGeometry(.105,.014,6,24),m,0,y+.025,0,g).rotation.x=1.45;
 if(crest){const c=add(new T.TorusGeometry(.12,.035,6,20,Math.PI),m,0,y+.1,0,g);c.scale.z=.45;if(crest=='s')c.rotation.y=Math.PI/2}}
function soldier(g,m,hy){for(const s of[-1,1]){limb(g,m,V(s*.1,.22,s*.07),V(s*.085,.45,s*.03),.04,.055);limb(g,m,V(s*.085,.45,s*.03),V(s*.07,hy,0),.055,.07)}
 robe(g,m,[[.17,hy-.12],[.12,hy+.08]],18,.16);robe(g,m,[[.11,hy+.05],[.15,hy+.27],[.17,hy+.36],[.06,hy+.42]],8,.02);
 for(const s of[-1,1])ball(g,m,.07,s*.17,hy+.34,0,1.1,.8,1)}
const arm=(g,m,s,e,h)=>{const a=V(s*.18,e.y+.2,0);limb(g,m,a,e,.05,.038);limb(g,m,e,h,.038,.028)};

build=function(t,c){
 const g=new T.Group(),m=MAT[c],p=PED[c];
 bx(.8,.08,.8,p,0,.04,0,g);bx(.66,.1,.66,p,0,.13,0,g);bx(.72,.04,.72,p,0,.2,0,g);
 if(t=='p'){const hy=.64;soldier(g,m,hy);head(g,m,1.15);helmet(g,m,1.15);
  arm(g,m,-1,V(-.22,.82,.08),V(-.14,.84,.2));p.side=T.DoubleSide;add(new T.CylinderGeometry(.3,.3,.58,16,1,true,-.5,1),p,-.1,.72,-.04,g);ball(g,m,.045,-.1,.72,.27);
  arm(g,m,1,V(.27,.78,0),V(.27,.72,.18));limb(g,m,V(.27,.72,.14),V(.3,.86,.52),.022,.004)}
 if(t=='r'){const hy=.72;soldier(g,m,hy);head(g,m,1.32);helmet(g,m,1.32,'s');
  arm(g,m,-1,V(-.28,.94,.05),V(-.25,.9,.2));const s=add(new T.CylinderGeometry(.27,.27,.05,32),p,-.25,.88,.24,g);s.rotation.x=Math.PI/2;ball(g,m,.08,-.25,.88,.27,1,1,.6);
  arm(g,m,1,V(.3,.9,0),V(.32,.72,.16));limb(g,m,V(.32,.72,.16),V(.34,.34,.3),.03,.004)}
 if(t=='n'){robe(g,p,[[.26,.22],[.16,.34],[.21,.46]],8,.03);const n=add(HG,m,0,.45,0,g);n.rotation.y=-Math.PI/2;n.scale.setScalar(1.15);
  for(const z of[-.2,.2])ball(g,p,.035,z*.9,1.25,.16);for(let i=0;i<8;i++)ball(g,p,.055,0,.58+i*.085,-.27+i*i*.006,.6,1,1.4)}
 if(t=='b'){robe(g,m,[[.27,.22],[.2,.6],[.15,.95],[.18,1.17],[.06,1.27]]);head(g,m,1.39);
  arm(g,m,1,V(.24,.98,.04),V(.08,1.02,.2));limb(g,p,V(-.04,.98,.22),V(.17,1.09,.22),.035);arm(g,m,-1,V(-.22,.92,0),V(-.21,.7,.08));limb(g,m,V(-.17,1.2,.08),V(.13,.75,.14),.045,.06)}
 if(t=='q'){robe(g,m,[[.33,.22],[.21,.55],[.12,1.06],[.18,1.3],[.05,1.43]],17,.12);head(g,m,1.55);ball(g,m,.075,0,1.57,-.1);
  for(let i=-3;i<=3;i++)add(new T.ConeGeometry(.018,.13-Math.abs(i)*.014,6),m,i*.03,1.69-i*i*.004,.035,g);
  arm(g,m,1,V(.26,1.12,.05),V(.12,1.15,.2));arm(g,m,-1,V(-.24,1.08,0),V(-.2,.86,.12));ball(g,p,.06,-.2,.86,.16)}
 if(t=='k'){const hy=.95;soldier(g,m,hy);head(g,m,1.56);add(new T.TorusGeometry(.1,.022,6,24),m,0,1.63,0,g).rotation.x=1.3;
  robe(g,m,[[.14,.6],[.17,1.0],[.18,1.3]],10,.1);const cape=add(new T.CylinderGeometry(.19,.34,1.1,24,6,true,1.9,2.5),p,0,.82,-.05,g);p.side=T.DoubleSide;
  arm(g,m,1,V(.32,1.34,.08),V(.32,1.62,.18));limb(g,m,V(.32,.9,.18),V(.32,2.05,.18),.02);ball(g,m,.07,.32,2.09,.18);arm(g,m,-1,V(-.25,1.1,0),V(-.2,.92,.16))}
 g.scale.setScalar(t=='p'?.95:1);g.rotation.y=c=='w'?Math.PI:0;return g};

/* دمج يحافظ على إحداثيات الخامة */
bake=function(g){g.updateMatrixWorld(true);const by=new Map(),out=new T.Group();
 g.traverse(o=>{if(!o.isMesh)return;const x=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();x.applyMatrix4(o.matrixWorld);if(!by.has(o.material))by.set(o.material,{position:[],normal:[],uv:[]});const l=by.get(o.material);for(const k in l)for(const v of x.attributes[k].array)l[k].push(v)});
 for(const[m,l]of by){const x=new T.BufferGeometry();for(const k in l)x.setAttribute(k,new T.Float32BufferAttribute(l[k],k=='uv'?2:3));add(x,m,0,0,0,out)}return out};

const refresh=()=>{for(const k in cache)delete cache[k];draw()};
sun.shadow.mapSize.set(2048,2048);sun.intensity=1.7;sc.children.find(o=>o.isHemisphereLight).intensity=.4;ren.toneMappingExposure=1.05;ren.setPixelRatio(Math.min(devicePixelRatio,2));fit();refresh();

/* اختياري: ضع models/p.glb و r و n و b و q و k لتحل محل المجسمات */
const src=document.createElement('script');src.src='https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/GLTFLoader.js';
src.onload=()=>{const L=new T.GLTFLoader(),H={p:1.25,r:1.5,n:1.5,b:1.65,q:1.85,k:2.1},made={},proc=build;
 build=(t,c)=>{if(!made[t])return proc(t,c);const g=new T.Group(),o=made[t].clone(true);g.userData.glb=true;o.traverse(x=>{if(x.isMesh){x.material=MAT[c];x.castShadow=x.receiveShadow=true}});g.add(o);g.rotation.y=c=='w'?Math.PI:0;return g};
 bake_=bake;bake=g=>g.userData.glb?g:bake_(g);
 for(const t in H)L.load('models/'+t+'.glb',r=>{const o=r.scene,b=new T.Box3().setFromObject(o),s=b.getSize(V()),k=Math.min(H[t]/s.y,.9/Math.max(s.x,s.z)),w=new T.Group();o.position.sub(b.getCenter(V())).y+=s.y/2;w.add(o);w.scale.setScalar(k);made[t]=w;refresh()},undefined,()=>{})};
let bake_;document.body.appendChild(src);
})();
