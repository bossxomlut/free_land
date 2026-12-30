import * as T from 'three';
import {rng,group,mesh} from './geometry.js';

// Crust plates sit over a hot interior, leaving irregular glowing fissures.
export function lavaRockFactory(){
 const crust=new T.MeshStandardMaterial({
  vertexColors:true,roughness:.97,metalness:.08,flatShading:true,side:T.DoubleSide
 });
 const magma=new T.MeshStandardMaterial({
  color:0xd5360b,emissive:0xff2605,emissiveIntensity:1.65,roughness:.65,flatShading:true
 });
 const shapes=[];
 for(let seed=0;seed<4;seed++){
  let random=rng(640+seed*71),base=new T.DodecahedronGeometry(1,0);
  const attr=base.attributes.position,norm=base.attributes.normal,faces=[];
  function deform(v){
   let x=v.x,y=v.y,z=v.z;
   let r=1+.13*Math.sin(x*8+y*5+seed)*Math.cos(z*7-x*3)+.08*Math.sin(y*9-z*4+seed);
   return v.multiplyScalar(r);
  }
  for(let i=0;i<attr.count;i+=3){
   let n=new T.Vector3().fromBufferAttribute(norm,i);
   let face=faces.find(f=>f.n.dot(n)>.985);
   if(!face){face={n,tri:[]};faces.push(face)}
   let tri=[];
   for(let j=0;j<3;j++)tri.push(deform(new T.Vector3().fromBufferAttribute(attr,i+j)));
   face.tri.push(tri);
  }
  const corePos=[],outerPos=[],colors=[];
  const charcoal=new T.Color('#392c2a'),ash=new T.Color('#66514a');
  for(let face of faces){
   let center=new T.Vector3(),unique=new Map();
   for(let tri of face.tri)for(let p of tri)unique.set(p.toArray().map(x=>x.toFixed(4)).join(','),p);
   for(let p of unique.values())center.add(p);
   center.multiplyScalar(1/unique.size);
   let shrink=.89+random()*.075,shade=charcoal.clone().lerp(ash,random()*.7);
   for(let tri of face.tri)for(let p of tri){
    corePos.push(p.x*.985,p.y*.985,p.z*.985);
    let q=p.clone().lerp(center,1-shrink).addScaledVector(face.n,.008);
    outerPos.push(q.x,q.y,q.z);
    let c=shade.clone().multiplyScalar(.94+random()*.10);
    colors.push(c.r,c.g,c.b);
   }
  }
  function geometry(pos){
   let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));return g;
  }
  let inside=geometry(corePos);inside.computeVertexNormals();
  let outside=geometry(outerPos);
  outside.setAttribute('color',new T.Float32BufferAttribute(colors,3));outside.computeVertexNormals();
  shapes.push({inside,outside});base.dispose();
 }
 return {
  add(parent,index,scale){
   let rock=group(parent);rock.scale.set(...scale);
   let shape=shapes[index%shapes.length];
   mesh(rock,shape.inside,magma);mesh(rock,shape.outside,crust);
   return rock;
  },
  update:(t,breath)=>{magma.emissiveIntensity=1.3+breath*.65+.12*Math.sin(t*2)}
 };
}
