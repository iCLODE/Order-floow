/* ديكور واقعي: طاولة ومزهرية وشموع وأدوات كتابة. يُحمَّل بعد pieces.js */
(()=>{
const TOP=-.41; /* ارتفاع سطح الطاولة، تحت الرقعة مباشرة */
/* إزالة السطح الرمادي الواسع فقط: الطاولة الخشبية تأخذ مكانه وتبقى صورة المكان (room.jpg) ظاهرة.
   أغراضك القديمة تبقى في أماكنها، والمجسمات الجديدة توضع خلفها */
const floor=sc.children.find(o=>o.geometry&&o.geometry.parameters&&o.geometry.parameters.width==90);
if(floor)sc.remove(floor);

const tall=new T.Group(),low=new T.Group();sc.add(tall,low);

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

/* الطاولة: طولها على محور اللاعبَين، وسطحها عند TOP */
load('table',m=>{
 const s=23,h=new T.Box3().setFromObject(m).getSize(new T.Vector3()).y*s;
 place(m,sc,{s,y:TOP-h,turn:Math.PI/2,shadow:false});
});

/* المزهرية والشموع في الطرف البعيد عن اللاعب حتى لا تحجب الرقعة */
load('vase',m=>place(m,tall,{s:10,x:4.6,z:-10.6}));
load('candles',m=>{
 const get=n=>m.getObjectByName('brass_candleholder_0'+n);
 place(get(3),tall,{s:7,x:-4.4,z:-11,turn:.35});
 place(get(2),tall,{s:10,x:-.8,z:-10.4});
 place(get(1),tall,{s:10,x:1.6,z:-10.7});
 /* وهج دافئ قصير المدى حتى لا ينعكس على الرقعة كالمصباح */
 for(const[x,y,z]of[[-4.4,5.7,-11],[-.8,3.8,-10.4]]){const l=new T.PointLight(0xff9a3c,.9,6,2);l.position.set(x,y,z);tall.add(l)}
 m.traverse(o=>{if(o.isMesh&&o.material.name.includes('flame')){o.material.emissive.set(0xffc477);o.material.emissiveIntensity=1.6;o.material.toneMapped=false}});
 dirty=true;
});

/* أدوات الكتابة في الطرف القريب، أمام أغراضك القديمة */
load('stationery',m=>{
 const put=(n,x,z,turn,s=18)=>{const o=m.getObjectByName('stationery_supplies_'+n);if(o)place(o,low,{s,x,z,turn})};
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
