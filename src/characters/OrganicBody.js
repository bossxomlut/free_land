import * as T from 'three';
const meshes=new Map();
function load(kind){
 if(!meshes.has(kind)){
 let p=fetch('/characters/'+kind+'-sculpt.bin').then(r=>{if(!r.ok)throw new Error('Sculpt unavailable');return r.arrayBuffer()}).then(b=>{
 let h=new DataView(b),n=h.getUint32(0,true),count=h.getUint32(4,true);
 let pos=new Float32Array(b,8,n*3),idx=new Uint32Array(b,8+n*12,count);
 let g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setIndex(new T.BufferAttribute(idx,1));g.computeVertexNormals();return g;
 }).catch(e=>{meshes.delete(kind);console.warn(e);return null});
 meshes.set(kind,p)
 }
 return meshes.get(kind);
}
export function organicBody(parent,config){
 // Smooth fallback while the sculpted mesh loads.
 let fallback=new T.Mesh(new T.SphereGeometry(1,48,32),new T.MeshStandardMaterial({color:config.body,roughness:.9}));
 fallback.scale.set(.48,.42,.40);fallback.position.y=.56;fallback.castShadow=true;parent.add(fallback);
 parent.userData.sculptReady=load(config.id).then(base=>{
 if(!base||!parent.parent?.parent)return;
 let geo=base.clone(),pos=geo.attributes.position,colors=[];
 let main=new T.Color(config.body),warm=new T.Color('#E8C39B'),blue=new T.Color('#B6C8EF'),lav=new T.Color('#D7C3EF');
 for(let i=0;i<pos.count;i++){
 let x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),c=main.clone();
 if(config.id==='mallow'){
 c.lerp(blue,T.MathUtils.clamp((.55-y)*1.1,0,.55));
 c.lerp(lav,Math.max(0,Math.sin(x*7+z*4)-.1)*.29);
 }else c.lerp(warm,T.MathUtils.clamp((.56-y)*.53,0,.27));
 colors.push(c.r,c.g,c.b);
 }
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 let mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.9,metalness:0});
 let mesh=new T.Mesh(geo,mat);mesh.castShadow=true;mesh.receiveShadow=true;
 parent.remove(fallback);fallback.geometry.dispose();fallback.material.dispose();parent.add(mesh);
 });
 return fallback;
}
