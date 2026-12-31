/* ديكور واقعي: رقعة خشبية وطاولة وأدوات كتابة. يُحمَّل بعد pieces.js */
(()=>{
const TOP=-.41; /* ارتفاع سطح الطاولة، تحت الرقعة مباشرة */
/* إزالة السطح الرمادي الواسع فقط: الطاولة الخشبية تأخذ مكانه وتبقى صورة المكان (room.jpg) ظاهرة.
   أغراضك القديمة تبقى في أماكنها، والمجسمات الجديدة توضع خلفها */
const floor=sc.children.find(o=>o.geometry&&o.geometry.parameters&&o.geometry.parameters.width==90);
if(floor)sc.remove(floor);

/* حذف ساعة الشطرنج والدفتر الأحمر (الطرف البعيد) والعلبة الصفراء */
for(const o of[...sc.children])if(o.isMesh&&(o.position.z<-7||(o.position.x<-6&&Math.abs(o.position.z+4.6)<.1)))sc.remove(o);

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

/* ===== رقعة خشبية واقعية: قيقب وجوز مع إطار مطعّم وإحداثيات ===== */
/* ضجيج ناعم لرسم عروق الخشب */
const hash=(x,y)=>{const n=Math.sin(x*127.1+y*311.7)*43758.5453;return n-Math.floor(n)};
const noise=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g),a=hash(i,j),b=hash(i+1,j),c=hash(i,j+1),d=hash(i+1,j+1);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v};
const MAPLE=[[214,176,122],[170,124,74]],WALNUT=[[88,52,32],[34,18,10]],FRAME=[[70,36,20],[22,10,5]];
/* يرسم قطعة خشب واحدة. vert: اتجاه العروق، seed: حتى تختلف كل قطعة عن الأخرى */
function plank(g,x0,y0,w,h,[lo,hi],seed,vert){
 const im=g.createImageData(w,h),d=im.data;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const al=(vert?y:x)/128,ac=(vert?x:y)/128;
  const bend=noise(al*.9+seed,ac*2)*.9+noise(al*2+seed,ac*5)*.15;
  const ring=Math.pow(.5+.5*Math.sin((ac*5+bend+seed)*6.283),3);
  const fibre=noise(al*6+seed,ac*90)-.5,cloud=noise(al*1.5+seed*3,ac*1.5)-.5;
  const k=Math.max(0,Math.min(1,ring*.4+fibre*.6+cloud*.6+.18)),i=(y*w+x)*4;
  for(let c=0;c<3;c++)d[i+c]=lo[c]+(hi[c]-lo[c])*k;
  d[i+3]=255;
 }
 g.putImageData(im,x0,y0);
}
const wooden=(map,r=.5)=>new T.MeshStandardMaterial({map,color:col("#d4d4d4"),roughness:r,metalness:0,envMapIntensity:.45});
const flat=(w,d,m,x,y,z)=>{const p=add(new T.PlaneGeometry(w,d),m,x,y,z);p.rotation.x=-Math.PI/2;return p};

/* المربعات الأربعة والستون في صورة واحدة */
const squares=tex(1024,1024,g=>{
 for(let r=0;r<8;r++)for(let f=0;f<8;f++){const dark=(r+f)%2;plank(g,f*128,r*128,128,128,dark?WALNUT:MAPLE,hash(r+1,f+1)*40,!dark)}
 g.strokeStyle='rgba(30,15,5,.55)';g.lineWidth=1.5;
 for(let i=0;i<=8;i++){g.beginPath();g.moveTo(i*128,0);g.lineTo(i*128,1024);g.moveTo(0,i*128);g.lineTo(1024,i*128);g.stroke()}
});
flat(8,8,wooden(squares,.45),0,.012,0);

/* الإطار: أربعة ألواح بارزة قليلاً وخط تطعيم فاتح */
const rail=(seed,vert)=>wooden(tex(vert?128:1024,vert?1024:128,g=>plank(g,0,0,vert?128:1024,vert?1024:128,FRAME,seed,vert)),.42);
const sideA=rail(3,false),sideB=rail(9,false),sideC=rail(15,true),sideD=rail(21,true);
bx(9.34,.13,.66,sideA,0,-.03,4.34);bx(9.34,.13,.66,sideB,0,-.03,-4.34);
bx(.66,.13,8.02,sideC,4.34,-.03,0);bx(.66,.13,8.02,sideD,-4.34,-.03,0);
const inlay=new T.MeshStandardMaterial({color:col('#d9b878'),roughness:.4,metalness:.3});
for(const[s,t]of[[8.08,.03],[9.08,.02]])for(const q of[-1,1]){bx(s,.012,t,inlay,0,.033,q*s/2);bx(t,.012,s,inlay,q*s/2,.033,0)}

/* الإحداثيات، مقروءة من جهة كل لاعب */
const label=(txt,x,z,turn)=>{const m=flat(.34,.34,new T.MeshBasicMaterial({map:tex(64,64,g=>{g.fillStyle='#e8cf9a';g.font='bold 44px Georgia,serif';g.textAlign='center';g.textBaseline='middle';g.fillText(txt,32,34)}),transparent:true,depthWrite:false}),x,.042,z);m.rotation.z=turn};
for(let i=0;i<8;i++){const k=i-3.5,a='abcdefgh'[i],n=String(8-i);
 label(a,k,4.34,0);label(a,k,-4.34,Math.PI);label(n,-4.34,k,0);label(n,4.34,k,Math.PI)}

/* صينيتا القطع المأكولة: جوخ داكن بدل الأخضر الفاتح */
const felt=tex(256,64,g=>{g.fillStyle='#18301f';g.fillRect(0,0,256,64);for(let i=0;i<2500;i++){g.fillStyle=Math.random()<.5?'#0b180f':'#2b4a34';g.fillRect(Math.random()*256,Math.random()*64,1.5,1.5)}});
for(const z of[-5.65,5.65])flat(8.3,1.65,new T.MeshStandardMaterial({map:felt,roughness:1,envMapIntensity:.2}),0,-.002,z);
dirty=true;

const L=new T.GLTFLoader();
const load=(name,fn)=>L.load(name+'.glb',f=>{fn(f.scene);dirty=true},undefined,()=>say('تعذّر تحميل '+name+'.glb'));

/* طاولة البوكر: قطرها 30 وحدة وسطحها عند TOP. لتكبيرها أو تصغيرها غيّر الرقم 30 */
load('sm_pokertable',m=>{
 const size=new T.Box3().setFromObject(m).getSize(new T.Vector3()),s=40/size.x;
 place(m,sc,{s,y:TOP-size.y*s,shadow:false});
});

/* أدوات الكتابة في الطرف القريب، أمام أغراضك القديمة */
load('stationery',m=>{
 const put=(n,x,z,turn,s=18)=>{const o=m.getObjectByName('stationery_supplies_'+n);if(o)place(o,low,{s,x,z:z-.6,turn})};
 put('pencilcup',5,9.6,0);
 put('pen_fancy',.3,10,.18);
 put('pen_blue',.5,10.6,.05);
 put('pencil_used',.2,11.2,-.12);
 put('eraser',2.6,10.4,.5);
 put('pencil_old',3.4,10.9,-.7);
 put('pencil_new_a',-4.9,11,.25);
 put('pen_red',-2.2,11.2,-.2);
});

})();
