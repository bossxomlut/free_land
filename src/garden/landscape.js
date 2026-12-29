import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

const V=(x,y,z)=>new T.Vector3(x,y,z);
const C=c=>new T.Color(c);
const clamp=T.MathUtils.clamp;
const smooth=(a,b,x)=>{let t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};

export function makeLandscape(scene){
 let seed=60423;
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const range=(a,b)=>a+(b-a)*random();
 const root=new T.Group();scene.add(root);
 const materials=new Map();
 function mat(color,extra={}){
  if(Object.keys(extra).length)return new T.MeshStandardMaterial({color,roughness:.82,...extra});
  if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:.82}));
  return materials.get(color);
 }
 function mesh(geo,material,parent=root){
  let m=new T.Mesh(geo,material);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
 }
 const ball=new T.SphereGeometry(1,14,10), pebble=new T.IcosahedronGeometry(1,1);
 const box=new RoundedBoxGeometry(1,1,1,3,.14);
 const leaf=new T.BufferGeometry();
 {
  let p=[],ix=[];
  for(let i=0;i<=8;i++){
   let t=i/8,w=Math.sin(Math.PI*t)*.35;
   p.push(-w,t,.12*Math.sin(Math.PI*t), 0,t,.22*Math.sin(Math.PI*t), w,t,.12*Math.sin(Math.PI*t));
   if(i<8){let k=i*3;ix.push(k,k+3,k+1,k+1,k+3,k+4,k+1,k+4,k+2,k+2,k+4,k+5)}
  }
  leaf.setIndex(ix);leaf.setAttribute('position',new T.Float32BufferAttribute(p,3));leaf.computeVertexNormals();
 }
 const batches=new Map(),dummy=new T.Object3D();
 function stamp(kind,color,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0){
  if(!batches.has(kind))batches.set(kind,[]);
  dummy.position.set(x,y,z);dummy.scale.set(sx,sy,sz);dummy.rotation.set(rx,ry,rz);dummy.updateMatrix();
  batches.get(kind).push([dummy.matrix.clone(),C(color)]);
 }
 function solid(kind,color,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0){
  let m=mesh(kind,mat(color));m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.rotation.set(rx,ry,rz);return m;
 }
 function tube(points,r0,r1,color){
  let curve=new T.CatmullRomCurve3(points.map(p=>V(...p)));
  let n=24,sides=9,g=new T.TubeGeometry(curve,n,1,sides,false),p=g.attributes.position;
  for(let i=0;i<=n;i++){
   let center=curve.getPointAt(i/n),r=T.MathUtils.lerp(r0,r1,i/n);
   for(let j=0;j<=sides;j++){
    let k=i*(sides+1)+j,q=new T.Vector3().fromBufferAttribute(p,k).sub(center).multiplyScalar(r).add(center);
    p.setXYZ(k,q.x,q.y,q.z);
   }
  }
  g.computeVertexNormals();return mesh(g,mat(color));
 }
 function edge(a){return 1+.035*Math.sin(a*5+.4)+.025*Math.cos(a*3-1)+.018*Math.sin(a*9)}
 function ground(x,z){
  let pond=Math.hypot((x-2.75)/2.28,(z+.15)/1.55);
  let r=Math.hypot(x/8.15,z/6.15),a=Math.atan2(z/6.15,x/8.15);
  let waves=.05*Math.sin(x*.9+z*.4)+.035*Math.cos(z*1.3-x*.45);
  return waves*smooth(1.08,1.8,pond)-.10*smooth(.93,1,r/edge(a));
 }
 // A rounded, continuous top with softly varied meadow colors.
 {
  let pos=[],col=[],idx=[],N=192,R=48;
  let low=C('#86b77c'),high=C('#b9d394'),warm=C('#a8c98a');
  for(let j=0;j<=R;j++)for(let i=0;i<=N;i++){
   let a=i/N*Math.PI*2,r=j/R,e=edge(a),x=Math.cos(a)*8.15*r*e,z=Math.sin(a)*6.15*r*e;
   pos.push(x,ground(x,z),z);
   let v=clamp(.52+.17*Math.sin(x*1.2+z*.6)+.15*Math.cos(z*1.7-x*.5)+.07*Math.sin(x*5+z*3),0,1);
   let c=low.clone().lerp(high,v).lerp(warm,.15);col.push(c.r,c.g,c.b);
   if(j<R&&i<N){let k=j*(N+1)+i;idx.push(k,k+1,k+N+1,k+1,k+N+2,k+N+1)}
  }
  let g=new T.BufferGeometry();g.setIndex(idx);g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.computeVertexNormals();
  mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:1}));
  // Moss and warm earth around the tapered edge.
  pos=[];col=[];idx=[];
  let layers=[[1,-.10,'#80a76a'],[1.005,-.20,'#78995e'],[.996,-.31,'#a48161'],[.98,-.52,'#987153'],[.94,-.79,'#84634d'],[.88,-.91,'#735b49'],[.001,-.92,'#735b49']];
  layers.forEach(([r,y,h],j)=>{
   let c=C(h);
   for(let i=0;i<=N;i++){
    let a=i/N*Math.PI*2,e=edge(a),x=Math.cos(a)*8.15*r*e,z=Math.sin(a)*6.15*r*e;
    pos.push(x,y+(j<3?.035:.07)*Math.sin(a*12+j*.7)*r,z);
    let v=c.clone().multiplyScalar(.96+.04*Math.sin(a*29+j));col.push(v.r,v.g,v.b);
    if(j<layers.length-1&&i<N){let k=j*(N+1)+i;idx.push(k,k+N+1,k+1,k+1,k+N+1,k+N+2)}
   }
  });
  g=new T.BufferGeometry();g.setIndex(idx);g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.computeVertexNormals();
  mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide}));
 }
 // Curving pale gravel path and its embedded flagstones.
 function path(points,width){
  let curve=new T.CatmullRomCurve3(points.map(([x,z])=>V(x,0,z)));
  let pos=[],col=[],idx=[],N=120;
  for(let i=0;i<=N;i++){
   let t=i/N,p=curve.getPoint(t),d=curve.getTangent(t),w=width*(1+.08*Math.sin(t*29)+.035*Math.sin(t*71));
   for(let j=0;j<=4;j++){
    let u=j/2-1,x=p.x-d.z*u*w/2,z=p.z+d.x*u*w/2;
    pos.push(x,ground(x,z)+.026+.012*(1-u*u),z);
    let c=C('#d6c5a0').lerp(C('#ecdbb8'),.45+.19*Math.sin(i*.71+j*2));col.push(c.r,c.g,c.b);
    if(i<N&&j<4){let k=i*5+j;idx.push(k,k+1,k+5,k+1,k+6,k+5)}
   }
  }
  let g=new T.BufferGeometry();g.setIndex(idx);g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.computeVertexNormals();
  mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide})).castShadow=false;
  let len=curve.getLength();
  for(let d=.12;d<len;d+=range(.55,.83)){
   let t=d/len,p=curve.getPointAt(t),tan=curve.getTangentAt(t),yaw=Math.atan2(tan.x,tan.z);
   stamp('pebble',random()<.5?'#e7d5b1':'#c9b999',p.x,ground(p.x,p.z)+.055,p.z,width*range(.29,.39),.055,range(.22,.33),0,yaw,0);
  }
  return curve;
 }
 let main=path([[.1,5.65],[-.8,4.3],[-2.05,2.9],[-2.0,1.4],[-2.9,.1],[-3.7,-1.3],[-3.6,-2.5]],1.12);
 path([[-2,1.8],[-.9,1.3],[.1,.55],[.65,-.1]],.76);
 // A shallow, irregular pond with a pale planted bank.
 const px=2.75,pz=-.15;
 function pondPoint(a,r=1){
  let w=1+.11*Math.cos(3*a+.4)+.06*Math.sin(2*a);
  return [px+Math.cos(a)*2.25*w*r,pz+Math.sin(a)*1.52*w*r];
 }
 function pondSurface(radius,y,color,opts={}){
  let p=[px,y,pz],idx=[];
  for(let i=0;i<=160;i++){let [x,z]=pondPoint(i/160*2*Math.PI,radius);p.push(x,y,z);if(i<160)idx.push(0,i+2,i+1)}
  let g=new T.BufferGeometry();g.setIndex(idx);g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.computeVertexNormals();
  let m=mesh(g,mat(color,{side:T.DoubleSide,...opts}));m.castShadow=false;return m;
 }
 pondSurface(1.12,.036,'#b5b98b');
 pondSurface(1.04,.048,'#819f82');
 pondSurface(1,.065,'#82c6c0',{roughness:.23,metalness:.15});
 for(let i=0;i<62;i++){
  let a=i/62*Math.PI*2+range(-.025,.025),[x,z]=pondPoint(a,range(1.015,1.10));
  stamp('pebble',random()<.5?'#b9b39a':'#d0c5aa',x,.065,z,range(.09,.18),range(.055,.11),range(.09,.17),0,range(0,6.28));
 }
 const ripples=[];
 for(let i=0;i<7;i++){
  let x=px+range(-1.45,1.45),z=pz+range(-.85,.85);
  let m=mesh(new T.RingGeometry(.96,1,48),new T.MeshBasicMaterial({color:0xd8f3df,transparent:true,opacity:.4,side:T.DoubleSide,depthWrite:false}));
  m.rotation.x=-Math.PI/2;m.position.set(x,.078+i*.0005,z);m.castShadow=false;ripples.push([m,range(0,6.28)]);
 }
 for(let i=0;i<9;i++){
  let a=range(0,6.28),r=range(.35,.85),[x,z]=pondPoint(a,r);
  stamp('ball','#73a76f',x,.085,z,.20,.024,.17,0,range(0,6.28));
  if(i%3===0){
   for(let j=0;j<5;j++){
    let b=j*2*Math.PI/5;stamp('ball','#f5d9dc',x+.052*Math.cos(b),.15,z+.052*Math.sin(b),.045,.065,.045);
   }
   stamp('ball','#e7be69',x,.18,z,.04,.04,.04);
  }
 }
 // An arched timber footbridge.
 const wood='#a87550',lightWood='#c28d63',darkWood='#87583d';
 function bridgeY(t){return .16+.27*Math.sin(t*Math.PI)}
 for(let i=0;i<15;i++){
  let t=i/14,x=.65+t*4.1,y=bridgeY(t);
  stamp('box',i%3===0?'#b7835c':lightWood,x,y,-.18,.28,.11,.91,0,0,0);
 }
 for(let z of [-.60,.24]){
  let rail=[];
  for(let i=0;i<=4;i++){
   let t=i/4,x=.65+4.1*t,y=bridgeY(t);
   stamp('box',darkWood,x,y+.26,z,.085,.57,.085);
   stamp('ball',lightWood,x,y+.56,z,.069,.055,.069);
   rail.push([x,y+.49,z]);
  }
  tube(rail,.042,.042,wood);
 }
 // Sculpted flowering trees, with tapered branches and layered crowns.
 function crown(x,y,z,s,palette,flowering){
  // Small, overlapping sprays give the canopy a broad, airy silhouette.
  for(let i=0;i<10;i++){
   let a=i*2.39996,rad=s*Math.sqrt((i+.5)/10)*.80;
   let xx=x+Math.cos(a)*rad,zz=z+Math.sin(a)*rad,yy=y+range(-.14,.15)*s;
   stamp('ball',palette[i%palette.length],xx,yy,zz,s*range(.26,.42),s*range(.14,.23),s*range(.27,.42),0,range(0,6.28));
  }
  if(flowering){
   // Individual five-petal blossoms on the outside of the sprays.
   for(let i=0;i<13;i++){
    let a=range(0,6.28),r=s*Math.sqrt(random())*.95;
    let xx=x+Math.cos(a)*r,zz=z+Math.sin(a)*r,yy=y+s*range(.08,.24);
    let pink=random()<.5?'#f8d1d4':'#f5bcc7';
    for(let j=0;j<5;j++){
     let b=j*Math.PI*2/5;
     stamp('ball',pink,xx+Math.cos(b)*.055,yy,zz+Math.sin(b)*.055,.048,.031,.048);
    }
    stamp('ball','#e6b77b',xx,yy+.021,zz,.025,.025,.025);
   }
  }else{
   for(let i=0;i<23;i++){
    let a=range(0,6.28),r=s*Math.sqrt(random())*.95;
    stamp('leaf',palette[i%palette.length],x+Math.cos(a)*r,y+range(.02,.15)*s,z+Math.sin(a)*r,
      .16*s,.24*s,.16*s,range(.6,1.3),a,range(-.5,.5));
   }
  }
 }
 function tree(x,z,scale,flowering){
  let y=ground(x,z),s=scale,bark=flowering?'#865945':'#786146';
  const P=(a,b,c)=>[x+a*s,y+b*s,z+c*s];
  tube([P(0,0,0),P(.12,.65,.04),P(-.12,1.38,0),P(.02,2.05,-.1),P(.13,2.75,-.12)],.25*s,.055*s,bark);
  for(let i=0;i<5;i++){
   let a=i*1.2566,dx=Math.cos(a),dz=Math.sin(a);
   tube([P(0,.5,0),P(dx*.3,.13,dz*.3),P(dx*.6,.025,dz*.6)],.12*s,.015*s,bark);
  }
  let palette=flowering?['#d78e9d','#edacb8','#e5a0ad','#f2bec5']:['#719968','#89ae78','#a3be84','#7fa671'];
  for(let i=0;i<8;i++){
   let a=i*2.39996,dx=Math.cos(a),dz=Math.sin(a),r=range(.95,1.55),h=range(2.15,2.85);
   tube([P(0,1.05+i*.12,0),P(dx*r*.48,1.85+i*.045,dz*r*.48),P(dx*r,h,dz*r)],.105*s,.025*s,bark);
   for(let side of [-1,1]){
    let b=a+side*.65,tx=dx*r+Math.cos(b)*.38,tz=dz*r+Math.sin(b)*.38;
    tube([P(dx*r*.7,h-.38,dz*r*.7),P(dx*r,h-.08,dz*r),P(tx,h+.10,tz)],.038*s,.012*s,bark);
   }
   crown(x+dx*r*s,y+h*s,z+dz*r*s,.72*s,palette,flowering);
  }
  crown(x+.1*s,y+2.92*s,z-.1*s,.83*s,palette,flowering);
 }
 tree(-3.65,-2.35,1.05,true);
 tree(3.2,-3.55,.72,false);
 tree(-5.7,.15,.63,false);
 // A quiet bench faces the pond.
 function bench(x,z,angle){
  let g=new T.Group();root.add(g);g.position.set(x,ground(x,z),z);g.rotation.y=angle;
  function part(c,x,y,z,sx,sy,sz){let m=mesh(box,mat(c),g);m.position.set(x,y,z);m.scale.set(sx,sy,sz)}
  for(let xx of [-.58,.58]){
   for(let zz of [-.20,.20])part('#705c4b',xx,.22,zz,.10,.44,.10);
   part('#705c4b',xx,.53,-.24,.075,.67,.075);
  }
  for(let i=0;i<3;i++)part(lightWood,0,.44,-.17+i*.17,1.48,.08,.145);
  for(let i=0;i<2;i++)part(wood,0,.68+i*.18,-.25,1.48,.145,.075);
 }
 bench(-4.0,1.8,.45);
 function lantern(x,z){
  let y=ground(x,z);
  stamp('ball','#82735c',x,y+.055,z,.18,.075,.18);
  stamp('box','#78664f',x,y+.46,z,.075,.86,.075);
  stamp('box','#806950',x,y+.84,z,.29,.07,.29);
  solid(box,'#f3d79b',x,y+1,z,.20,.26,.20,0,0,0);
  stamp('box','#876f53',x,y+1.15,z,.34,.08,.34);
  stamp('ball','#b48c5d',x,y+1.21,z,.07,.06,.07);
 }
 [[-1.2,3.25],[-1.2,.15],[.5,-1.2]].forEach(([x,z])=>lantern(x,z));
 // Reeds and soft rushes grow at two ends of the pond.
 for(let [bx,bz] of [[4.78,-.73],[.69,-.8],[4.65,.91]]){
  for(let i=0;i<7;i++){
   let x=bx+range(-.22,.22),z=bz+range(-.20,.20),h=range(.38,.72);
   for(let j=0;j<3;j++)stamp('leaf','#729a6b',x,.06,z,.13,h*.8,.13,range(-.35,.35),j*2.1,range(-.3,.3));
   if(i%3===0){
    stamp('box','#789366',x,h/2+.05,z,.024,h,.024);
    stamp('ball','#9a7054',x,h+.08,z,.043,.12,.043);
   }
  }
 }
 // Planting beds are clustered, leaving open lawn between them.
 let beds=[[-5.7,-2.7,1.15],[-5.5,2.7,1.15],[-3.2,4.2,.95],[-.3,4.5,.9],
  [2.5,4.1,1.2],[5.6,2.8,1.2],[6.1,-.8,.95],[4.9,-3.0,1.1],[.0,-4.3,1.05],[-2.1,-4.4,.9],[-.7,-2.5,.75]];
 for(let [bx,bz,rad] of beds){
  for(let i=0;i<10;i++){
   let a=range(0,6.28),r=Math.sqrt(random())*rad,x=bx+Math.cos(a)*r,z=bz+Math.sin(a)*r,y=ground(x,z);
   stamp('ball',random()<.5?'#81a96e':'#9abd80',x,y+.09,z,range(.18,.34),range(.12,.24),range(.18,.31));
   if(i%2===0)for(let j=0;j<4;j++){
    let b=j*1.5708+random()*.3;
    stamp('leaf','#6f9f6a',x,y+.03,z,.19,range(.23,.43),.19,.55,b,0);
   }
  }
  let colors=['#f5e8d2','#f1b9c2','#c8bce7','#f6d3a9'],flower=colors[Math.floor(random()*colors.length)];
  for(let i=0;i<17;i++){
   let a=range(0,6.28),r=Math.sqrt(random())*rad,x=bx+Math.cos(a)*r,z=bz+Math.sin(a)*r,y=ground(x,z),h=range(.19,.40);
   stamp('box','#72945f',x,y+h/2,z,.025,h,.025);
   for(let j=0;j<5;j++){
    let b=j*2*Math.PI/5;
    stamp('ball',flower,x+Math.cos(b)*.055,y+h,z+Math.sin(b)*.055,.052,.039,.052);
   }
   stamp('ball','#e4bc65',x,y+h+.023,z,.036,.034,.036);
  }
 }
 // Fine tufts and scattered tiny meadow flowers.
 for(let i=0;i<480;i++){
  let a=range(0,6.28),r=Math.sqrt(random())*.94,x=Math.cos(a)*7.9*r,z=Math.sin(a)*5.9*r;
  let pd=Math.hypot((x-px)/2.55,(z-pz)/1.8);
  if(pd<1||x>-2.8&&x<-.9&&z>0)continue;
  let y=ground(x,z);
  for(let j=0;j<3;j++)stamp('leaf',random()<.5?'#8eaf73':'#a6c183',x,y+.015,z,.065,range(.10,.23),.065,range(-.5,.5),range(0,6.28),range(-.4,.4));
  if(i%8===0)stamp('ball','#f1d7d0',x,y+.18,z,.045,.035,.045);
 }
 for(let [kind,entries] of batches){
  let geometry={ball,pebble,box,leaf}[kind];
  let material=new T.MeshStandardMaterial({color:0xffffff,roughness:.86,side:kind==='leaf'?T.DoubleSide:T.FrontSide});
  let inst=new T.InstancedMesh(geometry,material,entries.length);
  entries.forEach(([matrix,color],i)=>{inst.setMatrixAt(i,matrix);inst.setColorAt(i,color)});
  inst.castShadow=kind!=='leaf';inst.receiveShadow=true;root.add(inst);
 }
 return {root,ground,ripples,walkPath:main,random};
}
