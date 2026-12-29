import * as T from 'three';

const V=(x,y,z)=>new T.Vector3(x,y,z);
const sphere=new T.SphereGeometry(1,24,18);
const materials=new Map();
function material(color){
 if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:.88}));
 return materials.get(color);
}
function group(parent,x=0,y=0,z=0){
 let g=new T.Group();parent.add(g);g.position.set(x,y,z);return g;
}
function mesh(parent,geo,color){
 let m=new T.Mesh(geo,typeof color==='string'?material(color):color);
 parent.add(m);m.castShadow=true;m.receiveShadow=true;return m;
}
function oval(parent,color,x,y,z,rx,ry,rz){
 let m=mesh(parent,sphere,color);m.position.set(x,y,z);m.scale.set(rx,ry,rz);return m;
}
function curve(parent,points,r0,r1,color,bands=null){
 let c=new T.CatmullRomCurve3(points.map(p=>V(...p))),steps=40,sides=10;
 let geo=new T.TubeGeometry(c,steps,1,sides,false),p=geo.attributes.position,colors=[];
 for(let i=0;i<=steps;i++){
  let t=i/steps,center=c.getPointAt(t),r=T.MathUtils.lerp(r0,r1,t);
  let col=bands?new T.Color(bands(t)):null;
  for(let j=0;j<=sides;j++){
   let k=i*(sides+1)+j,q=new T.Vector3().fromBufferAttribute(p,k).sub(center).multiplyScalar(r).add(center);
   p.setXYZ(k,q.x,q.y,q.z);
   if(col)colors.push(col.r,col.g,col.b);
  }
 }
 if(bands)geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 geo.computeVertexNormals();
 return mesh(parent,geo,bands?new T.MeshStandardMaterial({vertexColors:true,roughness:.88}):color);
}
// A thick, rounded triangular ear, tapered towards the tip.
function earGeometry(height,width,depth,lean){
 let p=[],ix=[],N=20,R=12;
 for(let j=0;j<=R;j++){
  let t=j/R,shape=Math.pow(1-t,.70)*(.88+.24*Math.sin(t*Math.PI));
  for(let i=0;i<=N;i++){
   let a=i/N*Math.PI*2;
   p.push(lean*t+Math.cos(a)*width*shape,height*t,Math.sin(a)*depth*shape);
   if(j<R&&i<N){let k=j*(N+1)+i;ix.push(k,k+N+1,k+1,k+1,k+N+1,k+N+2)}
  }
 }
 let g=new T.BufferGeometry();g.setIndex(ix);g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.computeVertexNormals();return g;
}
function ears(head,outer,inner,height,width,depth,y,z){
 for(let side of [-1,1]){
  let g=group(head,side*width*.93,y,z);g.rotation.z=-side*.13;g.rotation.y=side*.12;
  mesh(g,earGeometry(height,width,depth,side*.035),outer);
  let inset=mesh(g,earGeometry(height*.70,width*.64,depth*.30,side*.025),inner);
  inset.position.set(0,height*.13,depth*.68);
 }
}
function eyes(head,{x,y,z,size,iris}){
 let out=[];
 for(let side of [-1,1]){
  let g=group(head,side*x,y,z);g.rotation.y=side*.24;
  oval(g,'#45352c',0,0,0,size*.81,size,size*.52);
  oval(g,iris,0,-size*.12,size*.37,size*.56,size*.70,size*.22);
  oval(g,'#302b26',0,0,size*.52,size*.29,size*.61,size*.14);
  oval(g,'#fff5df',-size*.24,size*.38,size*.56,size*.19,size*.22,size*.13);
  out.push(g);
 }
 return out;
}
function shadow(root,x,z){
 let m=mesh(root,new T.CircleGeometry(1,36),new T.MeshBasicMaterial({color:0x54634a,transparent:true,opacity:.17,depthWrite:false}));
 m.rotation.x=-Math.PI/2;m.position.set(0,.018,0);m.scale.set(x,z,1);m.castShadow=false;
}
function legs(root,{coat,paw,x,y,front,back,length,width}){
 let result=[];
 for(let side of [-1,1])for(let z of [front,back]){
  let g=group(root,side*x,y,z);
  oval(g,coat,0,-length*.35,0,width*1.1,length*.58,width*1.12);
  oval(g,paw,0,-length*.78,width*.20,width*.83,length*.28,width*.9);
  oval(g,paw,0,-length*.96,width*.38,width*.94,length*.17,width*1.32);
  for(let i of [-1,1])oval(g,paw,i*width*.36,-length*.97,width*1.15,width*.30,length*.12,width*.44);
  result.push(g);
 }
 return result;
}
// A soft, upright Shiba mascot with a lifted tee and gathered joggers.
function shiba(){
 let root=new T.Group();root.scale.setScalar(.82);shadow(root,.37,.29);
 const fur='#d9914e',cream='#f2dbb3',pale='#fae6c6',dark='#49362b';
 const tee='#e86d3e',seam='#bc5031',pants='#886346',cuff='#715039';
 let body=group(root);
 function fabric(rows,color,hem=0){
  let profile=new T.CatmullRomCurve3(rows.map(([y,x,z])=>V(x,y,z)),false,'catmullrom',.35);
  let pos=[],ix=[],N=64,R=30;
  for(let j=0;j<=R;j++){
   let t=j/R,p=profile.getPoint(t);
   for(let i=0;i<=N;i++){
    let a=i/N*Math.PI*2,front=Math.max(0,Math.cos(a));
    let fold=1+.012*Math.sin(a*9+.3)*Math.sin(Math.PI*t);
    pos.push(Math.sin(a)*p.x*fold,p.y+hem*front**4*(1-t)**2,Math.cos(a)*p.z*fold);
    if(j<R&&i<N){let k=j*(N+1)+i;ix.push(k,k+1,k+N+1,k+1,k+N+2,k+N+1)}
   }
  }
  let g=new T.BufferGeometry();g.setIndex(ix);g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.computeVertexNormals();
  return mesh(body,g,new T.MeshStandardMaterial({color,roughness:.96,side:T.DoubleSide}));
 }
 function piping(parent,y,rx,rz,col,r,raise=0){
  let pts=[];
  for(let i=0;i<=48;i++){let a=i/48*Math.PI*2;pts.push([Math.sin(a)*rx,y+raise*Math.max(0,Math.cos(a))**4,Math.cos(a)*rz])}
  return curve(parent,pts,r,r,col);
 }
 // Rounded jogger seat and a warm peach belly.
 fabric([[.30,.20,.16],[.35,.29,.22],[.45,.35,.25],[.58,.34,.24],[.65,.31,.22]],pants);
 oval(body,'#edb58e',0,.755,0,.345,.305,.267);
 oval(body,'#f2bf99',0,.74,.135,.277,.235,.155);
 oval(body,'#b98566',0,.735,.286,.018,.012,.009);
 fabric([[.565,.343,.245],[.59,.353,.255],[.64,.344,.249]],cuff);
 piping(body,.625,.349,.252,'#ad845c',.012);
 // Drawstring and two small cord ends.
 curve(body,[[-.035,.613,.259],[-.07,.57,.275],[-.09,.53,.28]],.012,.008,'#ddbc8b');
 curve(body,[[.025,.613,.259],[.06,.56,.275],[.065,.51,.28]],.012,.008,'#ddbc8b');
 oval(body,'#c69f70',0,.612,.259,.033,.024,.021);
 fabric([[.80,.346,.253],[.86,.34,.258],[.98,.305,.223],[1.08,.235,.17],[1.11,.17,.14]],tee,.115);
 piping(body,.802,.347,.254,seam,.012,.115);
 piping(body,1.107,.174,.142,seam,.014);
 // Short gathered trouser legs and broad paws.
 let feet=[];
 for(let side of [-1,1]){
  let leg=group(root,side*.17,.39,0);
  oval(leg,pants,0,-.075,0,.154,.205,.185);
  let band=mesh(leg,new T.TorusGeometry(.11,.024,10,36),cuff);
  band.rotation.x=Math.PI/2;band.position.y=-.245;band.scale.y=1.15;
  oval(leg,fur,0,-.30,.065,.119,.092,.177);
  for(let j=-1;j<=1;j++)oval(leg,cream,j*.052,-.322,.173,.039,.047,.052);
  feet.push(leg);
 }
 let head=group(body,0,1.205,.015);
 // A broad cheek silhouette with a soft cream mask, baked into the surface.
 let faceGeo=new T.SphereGeometry(1,64,40),p=faceGeo.attributes.position,colors=[];
 let base=new T.Color(fur),milk=new T.Color(cream),warm=new T.Color('#e5a565');
 for(let i=0;i<p.count;i++){
  let x=p.getX(i),y=p.getY(i),z=p.getZ(i);
  let cheek=1+.11*Math.exp(-((y+.28)**2)/.24);
  p.setXYZ(i,x*cheek,y,z);
  let mask=T.MathUtils.smoothstep(-y+.20*Math.abs(x)+.08*z,.23,.72)*T.MathUtils.smoothstep(z,-.25,.55);
  let col=base.clone().lerp(warm,.15+.18*Math.max(0,y)).lerp(milk,mask);
  colors.push(col.r,col.g,col.b);
 }
 faceGeo.setAttribute('color',new T.Float32BufferAttribute(colors,3));faceGeo.computeVertexNormals();
 let face=mesh(head,faceGeo,new T.MeshStandardMaterial({vertexColors:true,roughness:.9}));
 face.scale.set(.342,.292,.282);
 for(let side of [-1,1]){
  let ear=group(head,side*.205,.176,-.035);
  ear.rotation.z=-side*.17;ear.rotation.y=side*.12;
  mesh(ear,earGeometry(.27,.118,.079,side*.025),fur);
  let inner=mesh(ear,earGeometry(.185,.073,.026,side*.018),'#bc806b');
  inner.position.set(0,.035,.047);
  let brow=oval(head,cream,side*.145,.147,.232,.062,.033,.028);
  brow.rotation.z=-side*.28;
 }
 let gaze=eyes(head,{x:.143,y:.040,z:.253,size:.065,iris:'#705139'});
 // Open smile, tongue and a short, rounded muzzle.
 oval(head,'#694034',0,-.132,.273,.098,.078,.045);
 oval(head,'#d7837d',0,-.169,.306,.054,.035,.021);
 for(let side of [-1,1])oval(head,pale,side*.071,-.073,.264,.104,.075,.093);
 oval(head,dark,0,-.027,.346,.072,.046,.049);
 oval(head,'#917260',-.018,-.010,.385,.022,.010,.009);
 let arms=[];
 for(let side of [-1,1]){
  let arm=group(body,side*.272,1.015,0);
  arm.rotation.z=side*.35;
  oval(arm,tee,0,-.115,0,.137,.175,.143);
  let trim=mesh(arm,new T.TorusGeometry(.104,.012,10,32),seam);
  trim.rotation.x=Math.PI/2;trim.position.y=-.23;
  oval(arm,fur,0,-.285,0,.095,.151,.098);
  oval(arm,cream,0,-.393,.018,.102,.108,.101);
  oval(arm,'#aa7866',0,-.409,.103,.045,.046,.016);
  for(let j=-1;j<=1;j++)oval(arm,'#b98674',j*.043,-.361,.094,.022,.024,.015);
  arms.push(arm);
 }
 let tail=group(body,0,.52,-.22);
 curve(tail,[[0,0,0],[-.20,.10,-.15],[-.32,.24,-.13],[-.29,.34,.01],[-.20,.28,.07]],.13,.08,fur);
 oval(tail,cream,-.20,.28,.07,.085,.091,.084);
 return {root,animate(t,phase,moving){
  feet.forEach((f,i)=>{f.rotation.x=moving?Math.sin(t*6+i*Math.PI+phase)*.23:0});
  body.position.y=moving?Math.abs(Math.sin(t*6+phase))*.015:Math.sin(t*2+phase)*.005;
  head.rotation.y=Math.sin(t*1.4+phase)*.12;
  head.rotation.z=Math.sin(t*1.1+phase)*.035;
  tail.rotation.z=Math.sin(t*3+phase)*.12;
  let wave=Math.pow(Math.max(0,Math.sin((t+phase)*.55)),8);
  arms[0].rotation.z=-.32+Math.sin(t*6+phase)*.035;
  arms[1].rotation.z=.32+wave*(1.95+.18*Math.sin(t*9));
  gaze.forEach(e=>e.scale.y=((t+phase)%4.7<.12)?.12:1);
 }};
}
function cat(){
 let root=new T.Group();shadow(root,.25,.45);
 const coat='#94816b',light='#b29d81',stripe='#514638',cream='#d9c7a9',ivory='#ecdfc8';
 let body=group(root);
 oval(body,coat,0,.39,-.09,.235,.26,.425);
 oval(body,light,0,.43,.13,.21,.24,.23);
 oval(body,cream,0,.36,.19,.17,.21,.18);
 for(let side of [-1,1])oval(body,coat,side*.15,.32,-.30,.15,.22,.19);
 let feet=legs(root,{coat:coat,paw:cream,x:.147,y:.33,front:.21,back:-.32,length:.29,width:.077});
 // Tapered mackerel stripes follow the rounded flanks.
 for(let [z,width] of [[-.39,.028],[-.27,.034],[-.12,.036],[.035,.030]]){
  for(let side of [-1,1]){
   let pos=[],idx=[];
   for(let i=0;i<=18;i++){
    let t=i/18,a=.03+t*2.05,zz=z+.065*Math.sin(a*1.7);
    let w=width*Math.pow(Math.sin(Math.PI*t),.65);
    for(let sign of [-1,1]){
     let z1=zz+sign*w,v=(z1+.09)/.425,rr=Math.sqrt(Math.max(.015,1-v*v));
     pos.push(side*.239*rr*Math.sin(a),.39+.264*rr*Math.cos(a),z1);
    }
    if(i<18){let k=i*2;idx.push(k,k+1,k+2,k+1,k+3,k+2)}
   }
   let g=new T.BufferGeometry();g.setIndex(idx);g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.computeVertexNormals();
   mesh(body,g,new T.MeshStandardMaterial({color:stripe,roughness:.95,side:T.DoubleSide}));
  }
 }
 curve(body,[[0,.57,-.44],[0,.64,-.30],[0,.655,-.1],[0,.66,.09]],.024,.012,stripe);
 let head=group(body,0,.64,.30);
 oval(head,light,0,0,0,.285,.255,.25);
 for(let side of [-1,1]){
  oval(head,ivory,side*.09,-.095,.205,.112,.094,.093);
 }
 oval(head,'#bd8278',0,-.05,.286,.048,.035,.034);
 curve(head,[[0,-.067,.286],[0,-.103,.292],[-.046,-.126,.272]],.006,.004,'#9e6952');
 curve(head,[[0,-.103,.292],[.045,-.126,.272]],.006,.004,'#9e6952');
 ears(head,coat,'#c78f82',.29,.117,.076,.15,-.035);
 let gaze=eyes(head,{x:.126,y:.025,z:.213,size:.082,iris:'#87965c'});
 // The classic tabby M, cheek markings and fine whiskers.
 for(let side of [-1,1]){
  curve(head,[[side*.04,.22,.095],[side*.05,.18,.176],[side*.035,.13,.213]],.018,.005,stripe);
  curve(head,[[side*.12,.21,.08],[side*.14,.17,.15],[side*.13,.14,.18]],.015,.004,stripe);
  for(let j=0;j<2;j++){
   let y=.008-j*.065;
   curve(head,[[side*.20,y,.15],[side*.255,y-.018,.10],[side*.278,y-.03,.025]],.015,.004,stripe);
  }
  for(let j=0;j<3;j++){
   let y=-.09+(j-1)*.035;
   curve(head,[[side*.13,y,.25],[side*.24,y+.01,.28],[side*.36,y+(j-1)*.032,.25]],.005,.0025,'#b19a7c');
  }
 }
 let tail=group(body,0,.43,-.43);
 curve(tail,[[0,0,0],[.05,.12,-.15],[.12,.34,-.27],[.10,.59,-.25],[-.03,.70,-.19]],.081,.038,coat,t=>{
  let band=t>.84||Math.sin(t*30)>.60&&t>.12;
  return band?stripe:coat;
 });
 return {root,animate(t,phase,moving){
  feet.forEach((f,i)=>{f.rotation.x=moving?Math.sin(t*8+(i===0||i===3?0:Math.PI)+phase)*.27:0});
  body.position.y=moving?Math.abs(Math.sin(t*8+phase))*.012:Math.sin(t*2+phase)*.004;
  head.rotation.y=Math.sin(t*1.8+phase)*.18;
  tail.rotation.z=Math.sin(t*3+phase)*.11;
  gaze.forEach(e=>e.scale.y=((t+phase)%5.3<.13)?.12:1);
 }};
}
export function makePets(scene,ground){
 let routes=[
  {pet:shiba(),points:[[1.0,2.7],[2.2,2.1],[3.8,2.2],[4.5,3.3],[3.4,3.7],[1.7,3.5]],phase:1,speed:.022},
  {pet:cat(),points:[[-1.6,-1.9],[-.5,-1.4],[.65,-1.8],[1.35,-2.6],[.1,-3.1],[-1.4,-2.8]],phase:3,speed:.016}
 ];
 for(let r of routes){
  scene.add(r.pet.root);
  r.curve=new T.CatmullRomCurve3(r.points.map(([x,z])=>V(x,0,z)),true,'catmullrom',.4);
 }
 return (t,reduced)=>{
  for(let r of routes){
   // Slow, periodic pauses keep the stroll relaxed.
   let time=reduced?0:t,u=(time*r.speed+.015*Math.sin(time*.7+r.phase)+1)%1;
   let p=r.curve.getPointAt(u),d=r.curve.getTangentAt(u);
   r.pet.root.position.set(p.x,ground(p.x,p.z)+.025,p.z);
   r.pet.root.rotation.y=Math.atan2(d.x,d.z);
   r.pet.animate(time,r.phase,!reduced);
  }
 };
}
