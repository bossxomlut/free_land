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
function shiba(){
 let root=new T.Group();shadow(root,.30,.51);
 const coat='#d8914e',sun='#e5a663',cream='#f4dfb7',light='#f9e7c8',earPink='#cb8c76';
 let body=group(root);
 oval(body,coat,0,.46,-.10,.27,.29,.46);
 oval(body,sun,0,.48,.12,.26,.29,.29);
 oval(body,cream,0,.45,.27,.20,.28,.18);
 oval(body,cream,0,.33,-.10,.225,.14,.35);
 let feet=legs(root,{coat,paw:cream,x:.175,y:.39,front:.22,back:-.36,length:.35,width:.105});
 let head=group(body,0,.72,.32);
 oval(head,sun,0,0,0,.33,.30,.29);
 // Pale cheeks and a compact wedge-shaped muzzle.
 for(let side of [-1,1]){
  oval(head,cream,side*.215,-.085,.15,.145,.15,.15);
  oval(head,light,side*.085,-.09,.265,.13,.108,.15);
  let brow=oval(head,cream,side*.15,.16,.222,.086,.041,.045);brow.rotation.z=-side*.25;
 }
 oval(head,'#48372e',0,-.035,.384,.081,.055,.052);
 oval(head,'#b78871',-.020,-.012,.426,.023,.011,.009);
 curve(head,[[-.077,-.139,.326],[0,-.156,.342],[.077,-.139,.326]],.008,.008,'#805541');
 ears(head,coat,earPink,.31,.135,.087,.19,-.035);
 let gaze=eyes(head,{x:.15,y:.025,z:.255,size:.090,iris:'#986440'});
 // A narrow woven collar and a small round tag.
 let collar=mesh(body,new T.TorusGeometry(.225,.028,10,42),'#7fa99c');
 collar.position.set(0,.54,.22);collar.rotation.x=Math.PI/2+.28;collar.scale.y=.91;
 oval(body,'#d7ae63',0,.43,.405,.052,.063,.025);
 let tail=group(body,0,.48,-.43);
 curve(tail,[[0,0,0],[.04,.18,-.17],[.15,.42,-.22],[.24,.51,-.10],[.20,.47,.045],[.10,.39,.04]],.128,.070,coat);
 oval(tail,cream,.115,.392,.035,.079,.077,.073);
 return {root,animate(t,phase,moving){
  feet.forEach((f,i)=>{f.rotation.x=moving?Math.sin(t*7+(i===0||i===3?0:Math.PI)+phase)*.32:0});
  body.position.y=moving?Math.abs(Math.sin(t*7+phase))*.016:Math.sin(t*2+phase)*.006;
  head.rotation.y=Math.sin(t*1.5+phase)*.14;
  tail.rotation.z=Math.sin(t*4+phase)*.08;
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
