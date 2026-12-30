import * as T from 'three';
import {group,mesh,line,rng,ball} from './geometry.js';
import {MEDITATION_Z} from './sect.js';

export function earthFire(scene){
 const root=group(scene,0,0,MEDITATION_Z),random=rng(407);
 const basalt=new T.MeshStandardMaterial({color:0x514335,roughness:1,flatShading:true});
 const seam=new T.MeshStandardMaterial({color:0xb64d17,emissive:0xff4d09,emissiveIntensity:1.8,roughness:.8});
 const core=new T.MeshBasicMaterial({color:0xffb44b});
 // Molten fissures are flush with the stone, narrowing into branching tips.
 function fissure(points,width,material,height){
  let positions=[],indices=[];
  points.forEach(([x,z],i)=>{
   let prev=points[Math.max(0,i-1)],next=points[Math.min(points.length-1,i+1)];
   let dx=next[0]-prev[0],dz=next[1]-prev[1],len=Math.hypot(dx,dz)||1;
   let w=width*(.15+.85*Math.sin(Math.PI*(i+.5)/points.length));
   positions.push(x-dz/len*w,height,z+dx/len*w,x+dz/len*w,height,z-dx/len*w);
   if(i<points.length-1){let k=i*2;indices.push(k,k+1,k+2,k+1,k+3,k+2)}
  });
  let geo=new T.BufferGeometry();geo.setIndex(indices);
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.computeVertexNormals();
  let m=mesh(root,geo,material);m.castShadow=false;
 }
 basalt.side=seam.side=T.DoubleSide;
 for(let i=0;i<13;i++){
  let angle=i*Math.PI*2/13+.16*random(),pts=[];
  for(let j=0;j<7;j++){
   let r=1.05+j*.145,a=angle+(random()-.5)*.13;
   pts.push([Math.sin(a)*r,Math.cos(a)*r]);
  }
  fissure(pts,.045,basalt,.351);
  fissure(pts,.018,seam,.354);
  let tip=pts[3],a=angle+(i%2?1:-1)*.24;
  let branch=[tip,[Math.sin(a)*1.65,Math.cos(a)*1.65],[Math.sin(a)*1.83,Math.cos(a)*1.83]];
  fissure(branch,.027,basalt,.351);fissure(branch,.010,seam,.354);
 }
 let stones=[];
 for(let i=0;i<9;i++){
  let g=group(root),geo=new T.DodecahedronGeometry(1,0);
  let rock=mesh(g,geo,basalt);
  rock.scale.set(.14+random()*.12,.12+random()*.12,.13+random()*.10);
  // A luminous inner fracture peeks through the floating basalt.
  let ember=mesh(g,new T.DodecahedronGeometry(1,0),seam);
  ember.scale.copy(rock.scale).multiplyScalar(.70);
  let edges=new T.LineSegments(new T.EdgesGeometry(geo),
   new T.LineBasicMaterial({color:0xb7672b,transparent:true,opacity:.62}));
  edges.scale.copy(rock.scale).multiplyScalar(1.003);g.add(edges);
  let angle=i*Math.PI*2/9;
  stones.push({g,angle,phase:random()*6.28});
 }
 const count=95,embers=new T.InstancedMesh(new T.SphereGeometry(1,6,4),core,count);
 root.add(embers);
 const motes=Array.from({length:count},()=>({a:random()*6.28,h:random(),r:1.1+random()*.95,s:.008+random()*.017}));
 const dummy=new T.Object3D();
 const fireLight=new T.PointLight(0xff791d,4,5,2);
 fireLight.position.set(0,.62,0);root.add(fireLight);
 return (t,breath)=>{
  seam.emissiveIntensity=1.35+breath*1.1;
  fireLight.intensity=3+breath*2;
  stones.forEach(({g,angle,phase},i)=>{
   let a=angle+t*.10,r=1.55+.12*Math.sin(t*.7+phase);
   g.position.set(Math.cos(a)*r,.65+(i%3)*.24+.10*Math.sin(t+phase),Math.sin(a)*r*.80);
   g.rotation.set(t*.13+phase,a,t*.09);
  });
  motes.forEach((m,i)=>{
   let h=(m.h+t*.09)%1,a=m.a+t*.16+h*1.4;
   dummy.position.set(Math.cos(a)*m.r,.39+h*2.1,Math.sin(a)*m.r*.8);
   dummy.scale.setScalar(Math.max(.0001,m.s*Math.sin(h*Math.PI)));
   dummy.updateMatrix();embers.setMatrixAt(i,dummy.matrix);
  });
  embers.instanceMatrix.needsUpdate=true;
 };
}
