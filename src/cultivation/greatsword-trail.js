import * as T from 'three';
import {rng} from './geometry.js';

// Warm mineral light and drifting embers follow the flying ornament.
export function greatswordTrail(parent){
 const N=42,positions=new Float32Array(N*2*3),colors=new Float32Array(N*2*3),indices=[];
 const hot=new T.Color(0xffab42),cool=new T.Color(0xff5b0b);
 for(let i=0;i<N;i++){
  let c=hot.clone().lerp(cool,i/(N-1)).multiplyScalar(1-i/(N-1));
  c.toArray(colors,i*6);c.toArray(colors,i*6+3);
  if(i<N-1){let k=i*2;indices.push(k,k+1,k+2,k+1,k+3,k+2)}
 }
 let geo=new T.BufferGeometry();geo.setIndex(indices);
 geo.setAttribute('position',new T.BufferAttribute(positions,3));
 geo.setAttribute('color',new T.BufferAttribute(colors,3));
 let ribbon=new T.Mesh(geo,new T.MeshBasicMaterial({
  vertexColors:true,transparent:true,opacity:.52,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending
 }));
 ribbon.frustumCulled=false;ribbon.visible=false;parent.add(ribbon);
 let count=85,embers=new T.InstancedMesh(new T.TetrahedronGeometry(1),new T.MeshBasicMaterial({
  color:0xffb85a,transparent:true,opacity:.85,blending:T.AdditiveBlending,depthWrite:false
 }),count);
 embers.frustumCulled=false;embers.visible=false;parent.add(embers);
 let lamp=new T.PointLight(0xff852e,0,3,2);parent.add(lamp);
 const random=rng(208),motes=Array.from({length:count},()=>({
  sample:Math.floor(random()*N),x:(random()-.5)*.48,y:(random()-.5)*.46,z:(random()-.5)*.48,s:.009+random()*.025
 }));
 let history=[],last=-Infinity;
 let tip=new T.Vector3(),axis=new T.Vector3(),dummy=new T.Object3D();
 function reset(){history=[];last=-Infinity;ribbon.visible=false;embers.visible=false;lamp.intensity=0}
 function update(t,sword,enabled){
  if(!enabled){reset();return}
  tip.set(0,-1.59,0).applyQuaternion(sword.quaternion).add(sword.position);
  axis.set(1,0,0).applyQuaternion(sword.quaternion);
  if(t-last>=1/30||!history.length){
   history.unshift({p:tip.clone(),axis:axis.clone()});if(history.length>N)history.pop();last=t;
  }
  ribbon.visible=history.length>2;embers.visible=history.length>2;
  for(let i=0;i<N;i++){
   let h=history[Math.min(i,history.length-1)],w=.095*(1-i/N);
   for(let side=0;side<2;side++){
    let s=side?1:-1,k=(i*2+side)*3;
    positions[k]=h.p.x+h.axis.x*w*s;positions[k+1]=h.p.y+h.axis.y*w*s;positions[k+2]=h.p.z+h.axis.z*w*s;
   }
  }
  geo.attributes.position.needsUpdate=true;
  motes.forEach((m,i)=>{
   let n=Math.min(m.sample,history.length-1),p=history[n].p,f=n/N;
   dummy.position.set(p.x+m.x*f,p.y+m.y*f+.08*f,p.z+m.z*f);
   dummy.scale.setScalar(m.s*(1-f));dummy.rotation.set(t+i,t*.7+i,0);
   dummy.updateMatrix();embers.setMatrixAt(i,dummy.matrix);
  });
  embers.instanceMatrix.needsUpdate=true;lamp.position.copy(tip);lamp.intensity=4;
 }
 return {update,reset};
}
