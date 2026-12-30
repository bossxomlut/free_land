import * as T from 'three';
import {mesh,ball,group,V} from './geometry.js';

// Faceted obsidian edges surround a molten, luminous center.
export function lavaBlade(parent){
 const blade=group(parent);
 const rows=[
  [.43,.115,.115,.040],[.30,.20,.20,.065],[.13,.235,.23,.074],
  [-.08,.17,.19,.065],[-.30,.21,.17,.069],[-.52,.16,.205,.061],
  [-.76,.18,.15,.057],[-.98,.125,.17,.050],[-1.19,.13,.10,.043],
  [-1.40,.07,.075,.025],[-1.59,0,0,0]
 ];
 const edge=new T.Color('#501713'),red=new T.Color('#b51d0d'),hot=new T.Color('#ff4b12');
 let pos=[],cols=[],idx=[];
 for(let [y,l,r,d] of rows){
  const section=[[-l,0,edge],[-l*.75,d*.34,red],[0,d,hot],[r*.75,d*.34,red],
   [r,0,edge],[r*.75,-d*.34,red],[0,-d,hot],[-l*.75,-d*.34,red]];
  for(let [x,z,c] of section){pos.push(x,y,z);cols.push(c.r,c.g,c.b)}
 }
 for(let i=0;i<rows.length-1;i++)for(let j=0;j<8;j++){
  let a=i*8+j,b=i*8+(j+1)%8;
  idx.push(a,b,a+8,b,b+8,a+8);
 }
 let geo=new T.BufferGeometry();geo.setIndex(idx);
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 geo.setAttribute('color',new T.Float32BufferAttribute(cols,3));
 geo=geo.toNonIndexed();geo.computeVertexNormals();
 const rock=new T.MeshStandardMaterial({
  vertexColors:true,roughness:.38,metalness:.42,side:T.DoubleSide,
  emissive:0x6e1005,emissiveIntensity:.55
 });
 mesh(blade,geo,rock);
 const molten=new T.MeshStandardMaterial({
  color:0xff4214,emissive:0xff2705,emissiveIntensity:2.2,roughness:.32
 });
 const dark=new T.MeshStandardMaterial({color:0x6b170e,roughness:.4,metalness:.5});
 function segment(a,b,r,mat){
  let p=V(...a),q=V(...b),d=q.clone().sub(p);
  let m=mesh(blade,new T.CylinderGeometry(r,r,d.length(),6),mat);
  m.position.copy(p).addScaledVector(d,.5);
  m.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());
  m.castShadow=false;
 }
 // Angular veins on both faces, with small branching seams.
 for(let side of [-1,1]){
  let vein=[];
  for(let i=1;i<rows.length-1;i++){
   let [y,, ,d]=rows[i];
   vein.push([Math.sin(i*2.3)*.018,y,side*(d+.004)]);
  }
  for(let i=1;i<vein.length;i++)segment(vein[i-1],vein[i],.010,molten);
  for(let i=1;i<vein.length-1;i+=2){
   let [x,y,z]=vein[i],s=i%4===1?1:-1;
   let mid=[s*.07,y-.055,z*.82],end=[s*.13,y-.12,z*.48];
   segment([x,y,z],mid,.006,molten);segment(mid,end,.004,molten);
  }
  // Small dark raised facets frame the glowing center.
  for(let y of [.22,-.28,-.75]){
   let inset=mesh(blade,new T.OctahedronGeometry(1),dark);
   inset.position.set(0,y,side*.075);inset.scale.set(.045,.115,.018);
   let gem=mesh(blade,new T.OctahedronGeometry(1),molten);
   gem.position.set(0,y,side*.09);gem.scale.set(.022,.074,.012);
  }
 }
 return blade;
}
