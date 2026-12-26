import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
export function mesh(parent,geometry,color,x=0,y=0,z=0,opts={}){
 const m=new T.Mesh(geometry,new T.MeshStandardMaterial({color,...opts}));parent.add(m);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;return m;
}
export const ball=(p,c,x,y,z,a,b=a,d=a)=>{let m=mesh(p,new T.SphereGeometry(1,20,14),c,x,y,z);m.scale.set(a,b,d);return m};
export const box=(p,c,x,y,z,a,b,d)=>mesh(p,new T.BoxGeometry(a,b,d),c,x,y,z);
export function group(p,x=0,y=0,z=0){let g=new T.Group();p.add(g);g.position.set(x,y,z);return g}
export const WALK_LIMIT=2.85;
export class FloatingIsland{
 constructor(scene){
 this.root=group(scene);this.sat=[];let p=this.root;
 let seed=31;const rand=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
 // Layered, slightly bevelled terrain
 const slab=(w,h,y,c)=>{let m=mesh(p,new T.BoxGeometry(w,h,w,1,1,1),c,0,y,0);return m};
 slab(7.4,.38,-.2,'#88C070');this.ground=slab(7.32,.08,-.035,'#9DD08A');
 slab(7.25,.55,-.65,'#C49A78');slab(6.95,.55,-1.15,'#A07558');
 for(let i=0;i<5;i++){let w=6.7-i*.95;let m=mesh(p,new T.CylinderGeometry(w*.69,w*.53,.56,4),['#C9BFB6','#B8ADA4','#9E938B'][i%3],(rand()-.5)*.22,-1.65-i*.48,(rand()-.5)*.22);m.rotation.y=Math.PI/4}
 for(let i=0;i<36;i++){let x=(rand()-.5)*6.8,z=(rand()-.5)*6.8;let m=mesh(p,new T.DodecahedronGeometry(.22+rand()*.32),['#B8ADA4','#9E938B','#C9BFB6'][i%3],x,-1.5-rand()*.7,z);m.scale.y=.8}
 // hanging grass tufts along rim
 for(let i=0;i<100;i++){let a=rand()*4|0,v=(rand()-.5)*7.2;let x=a<2?(a===0?3.68:-3.68):v,z=a>=2?(a===2?3.68:-3.68):v;ball(p,'#88C070',x,-.29-rand()*.1,z,.07,.16+rand()*.15,.07)}
 // Cobblestone trail
 for(let i=0;i<23;i++){let z=-3.15+i*.28,x=.65*Math.sin(z*1.15);for(let j of [-1,1]){let m=mesh(p,new T.DodecahedronGeometry(1),['#E6CEAB','#D4B996','#F0D9B5'][i%3],x+j*.22,.015,z+(rand()-.5)*.12);m.scale.set(.22+rand()*.08,.055,.18);m.rotation.y=rand()}}
 // shrubs, flowers, coral mushrooms
 for(let i=0;i<26;i++){let x=(rand()-.5)*6.8,z=(rand()-.5)*6.8;if(Math.abs(x)<1.3||Math.abs(z)<2.6)continue;for(let k=0;k<3;k++)ball(p,['#73AF76','#88C888','#A4D397'][k],x+(k-1)*.18,.18,z,.25,.23+rand()*.15,.24)}
 for(let i=0;i<90;i++){let x=(rand()-.5)*7,z=(rand()-.5)*7;if(Math.abs(x)<1.25)continue;
 if(i%3===0){box(p,'#6DAB72',x,.09,z,.025,.18,.025);for(let k=0;k<5;k++){let a=k*1.2566;ball(p,['#F4A9B3','#F5CF85','#C6B4E9'][i%3],x+Math.cos(a)*.073,.19,z+Math.sin(a)*.073,.065,.047,.065)}ball(p,'#F7C948',x,.21,z,.045)}
 else {let m=ball(p,'#87BC75',x,.055,z,.025,.095,.035);m.rotation.z=(rand()-.5)*.6}}
 for(let [x,z] of [[-2.8,-1.9],[2.8,-2.4],[-2.7,1.8]]){for(let j=0;j<3;j++){let xx=x+(j-1)*.19,zz=z+j*.12,h=.18+j*.07;ball(p,'#F7D3AE',xx,h/2,zz,.055,h/2,.055);ball(p,'#EE958D',xx,h,zz,.14,.09,.14);ball(p,'#FFE2CD',xx-.04,h+.06,zz+.04,.035)}}
 // wooden bench and coffee
 let bench=group(p,2.35,0,-1.9);
 for(let x of [-.43,.43]){box(bench,'#93694E',x,.18,0,.09,.36,.37);box(bench,'#93694E',x,.47,-.18,.07,.55,.07)}
 for(let z of [-.12,.08])box(bench,'#C28E60',0,.36,z,1.12,.08,.16);
 box(bench,'#C28E60',0,.66,-.18,1.12,.18,.07);
 mesh(bench,new T.CylinderGeometry(.09,.065,.15,20),'#FFF0D7',.28,.48,.08);
 mesh(bench,new T.CylinderGeometry(.075,.075,.008,20),'#795039',.28,.56,.08);
 // Batch static terrain meshes by material color to reduce draw calls.
 p.updateMatrixWorld(true);
 const batches=new Map();
 p.traverse(o=>{if(!o.isMesh)return;let key=o.material.color.getHexString();if(!batches.has(key))batches.set(key,[]);batches.get(key).push(o)});
 for(const list of batches.values()){
 if(list.length<2)continue;
 let geometries=list.map(o=>{let g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();g.applyMatrix4(o.matrixWorld);return g});
 let merged=mergeGeometries(geometries);if(merged){let m=new T.Mesh(merged,list[0].material.clone());m.castShadow=m.receiveShadow=true;p.add(m);list.forEach(o=>{o.removeFromParent();o.geometry.dispose();o.material.dispose()})}geometries.forEach(g=>g.dispose());
 }
 for(let i=0;i<5;i++){let a=i*1.2566+.4,g=group(scene,Math.cos(a)*5.4,-1.7+rand()*1.7,Math.sin(a)*5.4);let m=mesh(g,new T.DodecahedronGeometry(.22+rand()*.17), '#B8ADA4');m.scale.y=.7;ball(g,'#88C070',0,.13,0,.22,.09,.22);this.sat.push({g,y:g.position.y,phase:i*1.4})}
 }
 update(t){this.root.position.y=Math.sin(t*1.15)*.28;this.root.rotation.z=Math.sin(t*.55)*.012;this.sat.forEach(({g,y,phase})=>{g.position.y=y+Math.sin(t+phase)*.17;g.rotation.y=Math.sin(t*.4+phase)*.12})}
}
