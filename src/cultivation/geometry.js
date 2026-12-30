import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
export const V=(x,y,z)=>new T.Vector3(x,y,z);
export const color=c=>new T.Color(c);
export const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
export const smooth=(a,b,x)=>{let t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
export function hash(x,z){let n=(Math.imul(x|0,374761393)+Math.imul(z|0,668265263))|0;n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295}
export function noise(x,z){
 let a=Math.floor(x),b=Math.floor(z),u=x-a,v=z-b;u=u*u*(3-2*u);v=v*v*(3-2*v);
 return T.MathUtils.lerp(T.MathUtils.lerp(hash(a,b),hash(a+1,b),u),T.MathUtils.lerp(hash(a,b+1),hash(a+1,b+1),u),v);
}
export function fbm(x,z){return .55*noise(x,z)+.27*noise(x*2.07+17,z*2.07-5)+.13*noise(x*4.21-8,z*4.21+7)+.05*noise(x*8.31,z*8.31)}
const mats=new Map(),sphere=new T.SphereGeometry(1,24,16),box=new RoundedBoxGeometry(1,1,1,2,.07);
export function material(c){
 if(typeof c!=='string')return c;
 if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:.84}));return mats.get(c);
}
export function group(parent,x=0,y=0,z=0){let g=new T.Group();parent.add(g);g.position.set(x,y,z);return g}
export function mesh(parent,geo,c){let m=new T.Mesh(geo,material(c));parent.add(m);m.castShadow=true;m.receiveShadow=true;return m}
export function ball(p,c,x,y,z,sx,sy,sz){let m=mesh(p,sphere,c);m.position.set(x,y,z);m.scale.set(sx,sy,sz);return m}
export function block(p,c,x,y,z,sx,sy,sz){let m=mesh(p,box,c);m.position.set(x,y,z);m.scale.set(sx,sy,sz);return m}
export function line(p,points,r,c,closed=false,steps=32){
 let curve=new T.CatmullRomCurve3(points.map(v=>V(...v)),closed,'catmullrom',.45);
 return mesh(p,new T.TubeGeometry(curve,steps,r,8,closed),c);
}
export function tapered(p,points,r0,r1,c){
 let curve=new T.CatmullRomCurve3(points.map(v=>V(...v))),n=32,s=9,g=new T.TubeGeometry(curve,n,1,s,false),pos=g.attributes.position;
 for(let i=0;i<=n;i++){
  let center=curve.getPointAt(i/n),r=T.MathUtils.lerp(r0,r1,i/n);
  for(let j=0;j<=s;j++){let k=i*(s+1)+j,q=new T.Vector3().fromBufferAttribute(pos,k).sub(center).multiplyScalar(r).add(center);pos.setXYZ(k,q.x,q.y,q.z)}
 }
 g.computeVertexNormals();return mesh(p,g,c);
}
export function rng(seed=1){return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)}
export function batch(parent,geometry,entries,opts={}){
 if(!entries.length)return;
 let m=new T.InstancedMesh(geometry,new T.MeshStandardMaterial({color:0xffffff,roughness:.88,...opts}),entries.length),d=new T.Object3D();
 entries.forEach(({p,s,c,r},i)=>{d.position.set(...p);d.scale.set(...s);d.rotation.set(...(r||[0,0,0]));d.updateMatrix();m.setMatrixAt(i,d.matrix);m.setColorAt(i,color(c))});
 m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
}
