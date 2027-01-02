/* ديكور واقعي: رقعة رخام وطاولة وأدوات كتابة. يُحمَّل بعد pieces.js */
(()=>{
const TOP=-.41; /* ارتفاع سطح الطاولة، تحت الرقعة مباشرة */
/* إزالة السطح الرمادي الواسع فقط: الطاولة الخشبية تأخذ مكانه وتبقى صورة المكان (room.jpg) ظاهرة.
   أغراضك القديمة تبقى في أماكنها، والمجسمات الجديدة توضع خلفها */
const floor=sc.children.find(o=>o.geometry&&o.geometry.parameters&&o.geometry.parameters.width==90);
if(floor)sc.remove(floor);

/* حذف ساعة الشطرنج والدفتر الأحمر (الطرف البعيد) والعلبة الصفراء */
for(const o of[...sc.children])if(o.isMesh&&(o.position.z<-7||(o.position.x<-6&&Math.abs(o.position.z+4.6)<.1)))sc.remove(o);

/* حذف الكاميرا وكوب القهوة والعلبة الخضراء */
const removeAt=[[-2.6,9.2],[6.5,-1],[6.3,-4.8]];
for(const o of[...sc.children])if(o.isMesh&&removeAt.some(([x,z])=>Math.abs(o.position.x-x)<.05&&Math.abs(o.position.z-z)<.05))sc.remove(o);

const low=new T.Group();sc.add(low);

/* ظل ناعم مرسوم تحت كل غرض (الظلال الحقيقية مطفأة في اللعبة) */
const blob=tex(128,128,g=>{const r=g.createRadialGradient(64,64,6,64,64,64);r.addColorStop(0,'rgba(0,0,0,.6)');r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.fillRect(0,0,128,128)});
const shade=(par,w,d,x,z)=>{const m=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:blob,transparent:true,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.set(x,TOP+.01,z);m.raycast=()=>{};par.add(m)};

/* يضع المجسم بحيث تكون قاعدته على الارتفاع y ومركزه عند x,z */
function place(obj,par,{s,x=0,z=0,y=TOP,turn=0,shadow=true}){
 const o=obj.clone(true);o.position.set(0,0,0);o.rotation.set(0,0,0);o.scale.setScalar(s);
 const box=new T.Box3().setFromObject(o),c=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3());
 o.position.set(-c.x,-box.min.y,-c.z);
 o.traverse(m=>{if(m.isMesh)m.raycast=()=>{}}); /* لا يعترض اللمس */
 const g=new T.Group();g.add(o);g.position.set(x,y,z);g.rotation.y=turn;par.add(g);
 if(shadow)shade(par,Math.max(size.x*1.5,.5),Math.max(size.z*1.5,.5),x,z);
 dirty=true;return size;
}

const L=new T.GLTFLoader();
const load=(name,fn)=>L.load(name+'.glb',f=>{fn(f.scene);dirty=true},undefined,()=>say('تعذّر تحميل '+name+'.glb'));

/* طاولة البوكر: قطرها 30 وحدة وسطحها عند TOP. لتكبيرها أو تصغيرها غيّر الرقم 30 */
/* الوضع الخفيف: طاولة خشبية عادية بدل طاولة البوكر */
/* userData.table يمنع حذفها مع الرقعة القديمة. المقاس يتسع للأوراق والأغراض حول الرقعة */
if(LITE){/* قماش أخضر خالٍ من الأغراض، ورقعة رخام أبيض وأخضر داكن كما في الصورة */
 for(const o of[...sc.children])if(o.isMesh&&!o.userData.sq&&o.position.y<-.3&&(Math.abs(o.position.x)>4.6||Math.abs(o.position.z)>6))sc.remove(o);
 const felt=tex(256,256,g=>{g.fillStyle='#31492a';g.fillRect(0,0,256,256);for(let i=0;i<5000;i++){g.fillStyle=Math.random()<.5?'rgba(0,0,0,.07)':'rgba(255,255,255,.035)';g.fillRect(Math.random()*256,Math.random()*256,1,3)}});
 felt.wrapS=felt.wrapT=T.RepeatWrapping;felt.repeat.set(6,6);
 const t=bx(40,.6,40,new T.MeshBasicMaterial({map:felt,toneMapped:false}),0,TOP-.31,0);t.userData.table=true;t.raycast=()=>{};
 /* رخام: غيوم ناعمة ثم عروق دقيقة متفرعة */
 const face=tex(1024,1024,g=>{const R=Math.random;for(let r=0;r<8;r++)for(let f=0;f<8;f++){const light=(r+f)%2==0,x=f*128,y=r*128;g.save();g.beginPath();g.rect(x,y,128,128);g.clip();
   g.fillStyle=light?'#dcd9d0':'#1e2e2b';g.fillRect(x,y,128,128);
   for(let i=0;i<14;i++){const a=x+R()*128,b=y+R()*128,q=15+R()*45,c=light?'150,145,132':'95,125,115',grad=g.createRadialGradient(a,b,0,a,b,q);grad.addColorStop(0,'rgba('+c+',.2)');grad.addColorStop(1,'rgba('+c+',0)');g.fillStyle=grad;g.fillRect(x,y,128,128)}
   for(let i=0;i<3;i++){let a=x+R()*128,b=y-10,dx=R()*2-1;for(let j=0;j<14;j++){const na=a+dx*9+R()*10-5,nb=b+8+R()*6;g.strokeStyle=light?'rgba(105,100,90,'+(.12+R()*.2)+')':'rgba(200,222,212,'+(.08+R()*.2)+')';g.lineWidth=.4+R()*1.3;g.beginPath();g.moveTo(a,b);g.quadraticCurveTo(a+R()*10-5,nb-5,na,nb);g.stroke();a=na;b=nb}}
   g.restore()}});
 const plane=(w,m,y)=>{const o=new T.Mesh(new T.PlaneGeometry(w,w),m);o.rotation.x=-Math.PI/2;o.position.y=y;o.userData.table=true;o.raycast=()=>{};sc.add(o)};
 plane(8.14,new T.MeshBasicMaterial({color:col('#b89a55')}),.0135);plane(8,new T.MeshBasicMaterial({map:face,toneMapped:false}),.015);
}
else load('sm_pokertable',m=>{
 const size=new T.Box3().setFromObject(m).getSize(new T.Vector3()),s=40/size.x;
 place(m,sc,{s,y:TOP-size.y*s,shadow:false});
});

/* ===== رقعة الرخام: board.glb من مجسم "A Beautiful Game" (Khronos glTF Sample Assets، رخصة CC BY 4.0) =====
   © 2020 ASWF / MaterialX Project، تحويل glTF: Ed Mackey */
const oldBoard=sc.children.filter(o=>o.isMesh&&!o.userData.sq&&!o.userData.table&&o.position.x===0&&[0,5.65].includes(Math.abs(o.position.z)));
/* حافة دائرية: يُقص ما خرج عن الدائرة من الإطار المربع، ويُكمل قرص رخامي جوانبها */
function round(board,half){
 const R=Math.max(5.95,half);
 board.traverse(o=>{if(!o.isMesh)return;o.material=o.material.clone();
  o.material.onBeforeCompile=s=>{
   s.vertexShader='varying vec2 vRound;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvRound=(modelMatrix*vec4(transformed,1.)).xz;');
   s.fragmentShader='varying vec2 vRound;\n'+s.fragmentShader.replace('void main() {','void main() {\nif(length(vRound)>'+R.toFixed(3)+')discard;');
  };});
 /* ألوان ثابتة لا تتأثر بالإضاءة، مطابقة لرخام الإطار حتى لا تظهر هالة خضراء فاتحة */
 const marble=base=>tex(512,512,g=>{g.fillStyle=base;g.fillRect(0,0,512,512);g.strokeStyle='rgba(150,165,155,.09)';
  for(let i=0;i<90;i++){let x=Math.random()*512,y=Math.random()*512;g.lineWidth=.5+Math.random()*2;g.beginPath();g.moveTo(x,y);for(let j=0;j<5;j++){x+=Math.random()*60-20;y+=Math.random()*40-20;g.lineTo(x,y)}g.stroke()}});
 const flat=base=>new T.MeshBasicMaterial({map:marble(base),toneMapped:false});
 const edge=flat('#1d221d'),side=[edge,flat('#30362f'),edge];
 const disc=new T.Mesh(new T.CylinderGeometry(R,R,-TOP-.004,96),side);disc.position.y=(TOP-.004)/2;disc.userData.table=true;disc.raycast=()=>{};sc.add(disc);
}
load('board',m=>{
 /* تظهر اللعبة بعد وصول الرقعة، فلا يُرى شيء قبلها */
 window.boardReady=true;
 if(LITE){ren.domElement.style.animation='none';ren.domElement.style.visibility='visible'}
 m.updateMatrixWorld(true);
 const box=new T.Box3().setFromObject(m);
 /* ارتفاع سطح اللعب داخل المجسم */
 const hit=new T.Raycaster(new T.Vector3(.031,1,.031),new T.Vector3(0,-1,0)).intersectObject(m,true)[0];
 const surface=(hit?hit.point.y:box.max.y)-box.min.y;
 const k=1/.0624,ky=(.012-TOP)/surface; /* كل مربع = وحدة واحدة */
 m.scale.set(k,ky,k);m.position.y=TOP-box.min.y*ky;
 round(m,(box.max.x-box.min.x)*k/2);
 /* ترقيم مطبوع على حافة الرقعة نفسها: a-h و 1-8 */
 m.updateMatrixWorld(true);
 const down=new T.Raycaster(),labels=[];
 const label=(text,x,z)=>{
  const map=tex(128,128,g=>{g.font='bold 84px Georgia,serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#e6c47a';g.fillText(text,64,68)});
  down.set(new T.Vector3(x,2,z),new T.Vector3(0,-1,0));const h=down.intersectObject(m,true)[0];
  const q=new T.Mesh(new T.PlaneGeometry(.46,.46),new T.MeshStandardMaterial({map,transparent:true,depthWrite:false,roughness:.4,metalness:.4,emissive:col('#3a2c10')}));
  q.rotation.x=-Math.PI/2;q.position.set(x,(h?h.point.y:.012)+.006,z);q.raycast=()=>{};sc.add(q);labels.push(q);
 };
 for(let i=0;i<8;i++)for(const side of[-1,1]){label('ABCDEFGH'[i],i-3.5,side*4.45);label(String(8-i),side*4.45,i-3.5)}
 /* تنقلب الكتابة مع دور اللاعب حتى تبقى مقروءة */
 let flip=0;(function turnLabels(){requestAnimationFrame(turnLabels);const a=Math.cos(th)<0?Math.PI:0;if(a!==flip){flip=a;labels.forEach(q=>q.rotation.z=a);dirty=true}})();
 m.traverse(o=>{if(o.isMesh){o.raycast=()=>{};o.material.map.anisotropy=8;o.material.color.copy(col("#b8b8b8"));
  /* سطح غير لامع حتى لا يغطي السطوع المربعات */
  Object.assign(o.material,{roughness:.85,metalness:0,roughnessMap:null,metalnessMap:null,envMapIntensity:.25,clearcoat:0});o.material.needsUpdate=true}});
 sc.add(m);
 /* لا تُحذف الرقعة القديمة إلا بعد وصول الجديدة. المربعات تبقى مخفية لاستقبال اللمس */
 oldBoard.forEach(o=>sc.remove(o));sqL.visible=sqD.visible=false;
 draw();
});
/* القطع المأكولة توضع على الطاولة بجانب الرقعة الجديدة */
const drawPieces=draw;
draw=anm=>{drawPieces(anm);for(const g of pieces.children)if(g.scale.x<.7){g.position.y=TOP;g.position.z+=Math.sign(g.position.z)*1.2}};

/* ذكر صاحب المجسم كما تشترط الرخصة */
const credit=document.createElement('div');credit.style.cssText='font-size:10px;opacity:.7;margin-top:6px';
credit.textContent='Chessboard: "A Beautiful Game" © ASWF, Ed Mackey (CC BY 4.0)';credit.dir='ltr';$('menu').appendChild(credit);

/* أدوات الكتابة في الطرف القريب، أمام أغراضك القديمة */
if(!LITE)load('stationery',m=>{
 const put=(n,x,z,turn,s=18)=>{const o=m.getObjectByName('stationery_supplies_'+n);if(o)place(o,low,{s,x,z:z-.6,turn})};
 put('pen_fancy',.3,10,.18);
 put('pen_blue',.5,10.6,.05);
 put('pencil_used',.2,11.2,-.12);
 put('eraser',2.6,10.4,.5);
 put('pencil_old',3.4,10.9,-.7);
 put('pencil_new_a',-4.9,11,.25);
 put('pen_red',-2.2,11.2,-.2);
});

})();
