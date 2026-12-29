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
// A seated, soft-clay Shiba with a broad cream face and closed smiling eyes.
function shiba(){
 let root=new T.Group();root.scale.setScalar(.92);shadow(root,.39,.33);
 const fur='#dba578',warm='#e7b58e',cream='#f1e4d2',milk='#f8eee1',ink='#423b35';
 let body=group(root);
 oval(body,fur,0,.48,-.025,.29,.415,.255);
 // Rounded seated haunches sit behind the front legs.
 for(let side of [-1,1]){
  oval(body,fur,side*.235,.28,-.115,.155,.245,.205);
  oval(body,cream,side*.24,.088,-.09,.115,.078,.166);
 }
 let chestGeo=new T.SphereGeometry(1,48,32),cp=chestGeo.attributes.position;
 for(let i=0;i<cp.count;i++){
  let x=cp.getX(i),y=cp.getY(i),z=cp.getZ(i);
  cp.setXYZ(i,x*(.77+.24*y),y,z);
 }
 chestGeo.computeVertexNormals();
 let bib=mesh(body,chestGeo,cream);bib.position.set(0,.54,.177);bib.scale.set(.285,.365,.126);
 for(let side of [-1,1]){
  let leg=group(body,side*.164,.49,.155);
  let shin=oval(leg,fur,0,-.19,.015,.098,.29,.107);shin.rotation.x=-.04;
  oval(leg,cream,0,-.403,.060,.105,.086,.151);
  // Subtle toe grooves on the rounded cream paws.
  for(let x of [-.034,.034]){
   curve(leg,[[x,-.383,.179],[x,-.414,.190],[x,-.435,.172]],.004,.003,'#c5b5a2');
  }
 }
 let head=group(body,0,1.005,.075);
 let faceGeo=new T.SphereGeometry(1,96,64),p=faceGeo.attributes.position,colors=[];
 let base=new T.Color(fur),top=new T.Color(warm),white=new T.Color(milk);
 for(let i=0;i<p.count;i++){
  let x=p.getX(i),y=p.getY(i),z=p.getZ(i);
  let cheek=1+.10*Math.exp(-((y+.32)**2)/.23);
  let muzzle=.075*Math.exp(-(x*x+(y+.20)**2)/.27)*Math.max(0,z);
  p.setXYZ(i,x*cheek,y,z+muzzle);
  // Cream rises into the cheeks and fades around the back of the head.
  let boundary=.01+.17*Math.abs(x)+.025*Math.cos(x*10);
  let mask=(1-T.MathUtils.smoothstep(y,boundary-.075,boundary+.045))*
    T.MathUtils.smoothstep(z,-.50,.10);
  let col=base.clone().lerp(top,.22+.18*Math.max(0,y)).lerp(white,mask*.96);
  colors.push(col.r,col.g,col.b);
 }
 faceGeo.setAttribute('color',new T.Float32BufferAttribute(colors,3));faceGeo.computeVertexNormals();
 let face=mesh(head,faceGeo,new T.MeshStandardMaterial({vertexColors:true,roughness:.69}));
 face.scale.set(.46,.342,.351);
 for(let side of [-1,1]){
  let ear=group(head,side*.272,.245,-.025);
  ear.rotation.z=-side*.17;ear.rotation.y=side*.12;
  mesh(ear,earGeometry(.255,.128,.087,side*.014),fur);
  let inner=mesh(ear,earGeometry(.168,.078,.026,side*.010),'#ecd0b5');
  inner.position.set(0,.037,.055);
 }
 function faceZ(x,y){
  let v=Math.max(.03,1-(x/.48)**2-(y/.342)**2);
  return .351*Math.sqrt(v)+.019;
 }
 for(let side of [-1,1]){
  let brow=oval(head,cream,side*.143,.207,faceZ(side*.143,.207),.051,.029,.023);
  brow.rotation.z=side*.17;
  let points=[];
  for(let [x,y] of [[.075,.080],[.115,.064],[.17,.066],[.218,.088],[.245,.091]]){
   points.push([side*x,y,faceZ(side*x,y)+.012]);
  }
  curve(head,points,.012,.006,ink);
 }
 // A polished nose and a pair of curved smile lines.
 let nose=oval(head,'#393532',0,.006,.372,.080,.049,.051);
 nose.material=new T.MeshStandardMaterial({color:0x393532,roughness:.27});
 oval(head,'#8a8179',-.021,.025,.409,.025,.010,.010);
 curve(head,[[0,-.025,.400],[0,-.074,.399],[0,-.093,.393]],.011,.009,ink);
 for(let side of [-1,1]){
  curve(head,[[0,-.092,.394],[side*.054,-.128,.390],[side*.112,-.130,.379],[side*.163,-.095,.363]],.010,.006,ink);
 }
 let tail=group(body,-.16,.43,-.20);
 curve(tail,[[0,0,0],[-.18,.03,-.10],[-.28,.16,-.12],[-.23,.27,-.07],[-.12,.27,-.02]],.15,.085,fur);
 oval(tail,cream,-.12,.27,-.02,.095,.091,.085);
 return {root,animate(t,phase){
  body.position.y=Math.sin(t*1.9+phase)*.006;
  head.rotation.z=Math.sin(t*.9+phase)*.025;
  head.rotation.y=Math.sin(t*.65+phase)*.07;
  tail.rotation.z=Math.sin(t*2.6+phase)*.085;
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
  {pet:shiba(),fixed:[2.65,3.12],yaw:.50,phase:1},
  {pet:cat(),points:[[-1.6,-1.9],[-.5,-1.4],[.65,-1.8],[1.35,-2.6],[.1,-3.1],[-1.4,-2.8]],phase:3,speed:.016}
 ];
 for(let r of routes){
  scene.add(r.pet.root);
  if(r.points)r.curve=new T.CatmullRomCurve3(r.points.map(([x,z])=>V(x,0,z)),true,'catmullrom',.4);
 }
 return (t,reduced)=>{
  for(let r of routes){
   // Slow, periodic pauses keep the stroll relaxed.
   if(r.fixed){
    let [x,z]=r.fixed;r.pet.root.position.set(x,ground(x,z)+.02,z);r.pet.root.rotation.y=r.yaw;
    r.pet.animate(reduced?0:t,r.phase,false);continue;
   }
   let time=reduced?0:t,u=(time*r.speed+.015*Math.sin(time*.7+r.phase)+1)%1;
   let p=r.curve.getPointAt(u),d=r.curve.getTangentAt(u);
   r.pet.root.position.set(p.x,ground(p.x,p.z)+.025,p.z);
   r.pet.root.rotation.y=Math.atan2(d.x,d.z);
   r.pet.animate(time,r.phase,!reduced);
  }
 };
}
