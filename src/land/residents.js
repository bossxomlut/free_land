import * as T from 'three';
import {subscribeResidents} from '../backend/worldBackend.js';
import {sampleTerrain} from './relief.mjs';
import {createCharacter,removeCharacter} from '../characters/factory.js';

function elevation(x,z,lookup,info){
 return sampleTerrain(x,z,lookup,info).height;
}
export function residentWorld(scene,{lookup,info,coord,onCount}){
 let actors=new Map();
 function sync(list){
 let ids=new Set(list.map(r=>r.id));
 for(let [id,a] of actors)if(!ids.has(id)){removeCharacter(a.model);actors.delete(id)}
 for(let r of list){
 let signature=JSON.stringify(r.spec),a=actors.get(r.id);
 if(a&&a.signature!==signature){removeCharacter(a.model);actors.delete(r.id);a=null}
 if(!a){
 let model=createCharacter(scene,r.spec);
 model.root.position.set(coord(r.x),elevation(r.x,r.z,lookup,info),coord(r.z));
 model.root.rotation.y=r.yaw||0;
 a={model,signature,target:r};actors.set(r.id,a);
 }else a.target=r;
 }
 onCount?.(actors.size);
 }
 subscribeResidents({list:sync,motion:rows=>{for(let r of rows){let a=actors.get(r.id);if(a)a.target={...a.target,...r}}}});
 function update(dt,t){
 for(let {model,target} of actors.values()){
 let p=model.root.position,k=1-Math.exp(-12*dt);
 p.x=T.MathUtils.lerp(p.x,coord(target.x),k);p.z=T.MathUtils.lerp(p.z,coord(target.z),k);
 let x=p.x+7,z=p.z+7;
 p.y=elevation(x,z,lookup,info)+.018;
 let delta=Math.atan2(Math.sin(target.yaw-model.root.rotation.y),Math.cos(target.yaw-model.root.rotation.y));
 model.root.rotation.y+=delta*k;
 model.update(dt,t,()=>{},target.moving);
 }
 }
 let index=0,selected=null;
 function focus(){
 let list=[...actors.values()];if(!list.length)return null;
 let a=list[index++%list.length];selected=a;return a.model.root.position.clone();
 }
 return {update,focus,position:()=>selected&&[...actors.values()].includes(selected)?selected.model.root.position.clone():null};
}
