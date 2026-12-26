import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {hash2,sampleTerrain} from './relief.mjs';

export const inGarden=t=>t.type==='grass'&&t.x>=3&&t.x<=11&&t.z>=3&&t.z<=11;
const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.92});
const sphere=new T.SphereGeometry(1,8,6),stone=new T.DodecahedronGeometry(1,0);
function model(parts){
 let list=parts.map(([geo,col,x,y,z,sx,sy,sz,ry=0,rz=0])=>{
 let g=geo.index?geo.toNonIndexed():geo.clone(),o=new T.Object3D();
 o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.rotation.set(0,ry,rz);o.updateMatrix();g.applyMatrix4(o.matrix);
 let c=new T.Color(col),colors=new Float32Array(g.attributes.position.count*3);
 for(let i=0;i<colors.length;i+=3){colors[i]=c.r;colors[i+1]=c.g;colors[i+2]=c.b}
 g.setAttribute('color',new T.BufferAttribute(colors,3));return g;
 });
 let g=mergeGeometries(list);list.forEach(v=>v.dispose());return g;
}
const paving=model([[stone,'#c4aa81',0,0,0,.21,.045,.16],[stone,'#e1cba1',0,.025,0,.17,.032,.13]]);
const pebble=model([[stone,'#a2aa93',0,0,0,.085,.055,.075]]);
function bloom(color){
 let parts=[[sphere,'#608e51',0,.105,0,.019,.15,.019],
 [sphere,'#7dac5d',.052,.11,0,.085,.025,.04,0,.4],
 [sphere,'#efc469',0,.26,0,.058,.047,.058]];
 for(let i=0;i<5;i++){let a=i*1.2566;parts.push([sphere,color,Math.cos(a)*.076,.254,Math.sin(a)*.076,.063,.041,.062])}
 return model(parts);
}
const flowers=['#e69ab3','#e8b85d','#ad9bdd','#f1ded0'].map(bloom);
const shrub=model([
 [sphere,'#4f9258',0,.10,0,.22,.14,.20],
 [sphere,'#70ac61',-.10,.17,.02,.14,.13,.14],
 [sphere,'#83b76d',.09,.16,-.02,.15,.13,.15]
]);
const tuft=model(Array.from({length:5},(_,i)=>{
 let a=i*2.4;return [sphere,i%2?'#82b665':'#669e55',Math.cos(a)*.045,.09,Math.sin(a)*.045,.024,.12,.035,a,Math.cos(a)*.35]
}));
function gardenWalk(group,lookup,info,coord){
 let pos=[],colors=[],indices=[];
 const shades=['#d4ba8d','#e2cda5','#e8d6b2','#d9c198'].map(c=>new T.Color(c));
 function stonePatch(points,shade){
 let c=shades[shade%shades.length];
 let cx=points.reduce((n,p)=>n+p[0],0)/4,cz=points.reduce((n,p)=>n+p[1],0)/4;
 let k=pos.length/3;
 for(let ring=0;ring<2;ring++)for(let [x,z] of points){
 let u=ring?cx+(x-cx)*.91:x,v=ring?cz+(z-cz)*.91:z;
 let h=sampleTerrain(u,v,lookup,info).height+(ring?.060:.020);
 pos.push(coord(u),h,coord(v));let shadeColor=c.clone().multiplyScalar(ring?1:.77);
 colors.push(shadeColor.r,shadeColor.g,shadeColor.b);
 }
 indices.push(k+4,k+5,k+6,k+4,k+6,k+7);
 for(let j=0;j<4;j++){let n=(j+1)%4;indices.push(k+j,k+n,k+4+j,k+n,k+4+n,k+4+j)}

 }
 function point(r,a){return [7+Math.cos(a)*r,7+Math.sin(a)*r]}
 for(let i=0;i<32;i++){
 let a=(i+.05)*Math.PI*2/32,b=(i+.95)*Math.PI*2/32;
 stonePatch([point(1.48,a),point(1.97,a),point(1.97,b),point(1.48,b)],i*7);
 }
 for(let d=0;d<4;d++){
 let a=d*Math.PI/2,dx=Math.cos(a),dz=Math.sin(a);
 function p(r,side){
 let bend=.20*Math.sin((r-2)*2.2+d);
 return [7+dx*r-dz*(side+bend),7+dz*r+dx*(side+bend)];
 }
 for(let j=0;j<6;j++){
 let r=2.04+j*.36,s=r+.32;
 stonePatch([p(r,-.24),p(s,-.24),p(s,.24),p(r,.24)],j+d);
 }
 }
 let g=new T.BufferGeometry();g.setIndex(indices);
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();
 let m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide}));
 m.receiveShadow=true;m.userData.owned=true;group.add(m);
}
export function gardenDetails(group,tiles,lookup,info,coord){
 if(tiles.some(t=>t.x===7&&t.z===7&&t.type==='world_tree'))gardenWalk(group,lookup,info,coord);
 let batches=new Map();
 function place(geo,x,z,scale,angle,yOffset=0){
 let y=sampleTerrain(x,z,lookup,info).height+yOffset;
 let o=new T.Object3D();o.position.set(coord(x),y,coord(z));o.rotation.y=angle;o.scale.setScalar(scale);o.updateMatrix();
 if(!batches.has(geo))batches.set(geo,[]);batches.get(geo).push(o.matrix.clone());
 }
 for(let t of tiles){
 if(!inGarden(t))continue;
 let dx=t.x-7,dz=t.z-7,r=Math.hypot(dx,dz),a=hash2(t.x,t.z,361),b=hash2(t.x,t.z,362);
 let onRing=r>1.14&&r<2.28;
 let onWalk=r>1.8&&(Math.abs(dx-.25*Math.sin(dz*1.4))<.66||Math.abs(dz-.25*Math.sin(dx*1.4))<.66);
 if(onRing||onWalk)continue;
 if(r>1.25){
 if(a<.72){
 let f=flowers[Math.floor(hash2(t.x,t.z,363)*flowers.length)];
 for(let j=0;j<3;j++){
 let ang=b*6.28+j*2.1;
 place(f,t.x+Math.cos(ang)*.22,t.z+Math.sin(ang)*.22,.62+hash2(t.x,t.z,400+j)*.45,ang,.012);
 }
 }else if(a<.82)place(shrub,t.x,t.z,.65+b*.45,b*6.28);
 else if(a<.95)place(tuft,t.x,t.z,.75+b*.4,b*6.28);
 else place(pebble,t.x,t.z,1,b*6.28);
 }
 }
 for(let [geo,matrices] of batches){
 let m=new T.InstancedMesh(geo,mat,matrices.length);
 matrices.forEach((v,i)=>m.setMatrixAt(i,v));m.castShadow=m.receiveShadow=true;group.add(m);
 }
}
