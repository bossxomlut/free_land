import * as T from 'three';
import {hash2} from './relief.mjs';
const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide});
const layers=['#826341','#b38b5c','#997453','#82705b','#69665c'].map(c=>new T.Color(c));
const dirs=[[0,-1,-.5,-.5,.5,-.5],[1,0,.5,-.5,.5,.5],[0,1,.5,.5,-.5,.5],[-1,0,-.5,.5,-.5,-.5]];
function variation(x,z){return .5*Math.sin(x*2.1+z*.7)+.5*Math.cos(z*2.4-x*.8)}
function depth(x,z){return .72+.16*variation(x,z)+.55*Math.max(0,1-Math.max(Math.abs(x-7),Math.abs(z-7))/5)}
function inset(x,z,y){
 let influence=Math.max(0,1-Math.max(Math.abs(x-7),Math.abs(z-7))/12);
 let f=Math.max(0,-y)*.13*influence;
 return [x+(7-x)*f,z+(7-z)*f];
}
export function islandCliffs(tiles,lookup,coord){
 let pos=[],col=[],idx=[];
 function v(x,y,z,c){pos.push(coord(x),y,coord(z));col.push(c.r,c.g,c.b)}
 function face(a,b,c,d){idx.push(a,b,c,b,d,c)}
 for(let t of tiles){
 // A continuous rocky underside.
 let k=pos.length/3;
 for(let [dx,dz] of [[-.5,-.5],[.5,-.5],[-.5,.5],[.5,.5]]){
 let x=t.x+dx,z=t.z+dz,y=-depth(x,z),p=inset(x,z,y);
 v(p[0],y,p[1],layers[4]);
 }
 face(k,k+1,k+2,k+3);
 for(let [dx,dz,ax,az,bx,bz] of dirs){
 if(lookup(t.x+dx,t.z+dz))continue;
 for(let j=0;j<4;j++){
 let start=pos.length/3;
 for(let [px,pz,layer] of [[ax,az,j],[bx,bz,j],[ax,az,j+1],[bx,bz,j+1]]){
 let x=t.x+px,z=t.z+pz,d=depth(x,z),fraction=[0,.20,.43,.69,1][layer];
 let y=-.165-fraction*(d-.165),p=inset(x,z,y);
 let c=layers[layer].clone().multiplyScalar(.95+variation(x,z)*.06);
 v(p[0],y,p[1],c);
 }
 face(start,start+1,start+2,start+3);
 }
 }
 }
 let geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(col,3));
 geo.setIndex(idx);geo.computeVertexNormals();let m=new T.Mesh(geo,mat);m.castShadow=m.receiveShadow=true;m.userData.ownedGeometry=true;return m;
}
