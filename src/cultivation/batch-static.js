import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Combine stationary pieces of the architecture that share a material.
export function batchStatic(root){
 root.updateWorldMatrix(true,true);
 const inverse=root.matrixWorld.clone().invert(),buckets=new Map();
 root.traverse(object=>{
  if(!object.isMesh||object.isInstancedMesh||Array.isArray(object.material)||object.material.vertexColors) return;
  for(let p=object;p&&p!==root;p=p.parent)if(p.userData.draggable)return;
  const key=object.material.uuid+':'+object.castShadow+':'+object.receiveShadow;
  if(!buckets.has(key))buckets.set(key,[]);
  buckets.get(key).push(object);
 });
 for(const objects of buckets.values()){
  if(objects.length<2)continue;
  const geometries=objects.map(object=>{
   let g=object.geometry.index?object.geometry.toNonIndexed():object.geometry.clone();
   for(const name of Object.keys(g.attributes))if(name!=='position'&&name!=='normal')g.deleteAttribute(name);
   g.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,object.matrixWorld));
   return g;
  });
  const merged=mergeGeometries(geometries,false);
  geometries.forEach(g=>g.dispose());
  if(!merged)continue;
  const combined=new T.Mesh(merged,objects[0].material);
  combined.castShadow=objects[0].castShadow;combined.receiveShadow=objects[0].receiveShadow;
  root.add(combined);
  objects.forEach(o=>o.removeFromParent());
 }
}
