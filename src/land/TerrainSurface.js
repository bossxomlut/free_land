import * as T from 'three';
import {familyOf} from './biomes.mjs';
import {sampleTerrain} from './relief.mjs';
const colors=new Map();
function color(hex){if(!colors.has(hex))colors.set(hex,new T.Color(hex));return colors.get(hex)}
const surfaceMaterial=new T.MeshStandardMaterial({vertexColors:true,roughness:.88,side:T.DoubleSide});
surfaceMaterial.onBeforeCompile=shader=>{
 shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
 attribute vec4 biomeWeights;
 varying vec3 vTerrainPosition;
 varying vec4 vBiomeWeights;`).replace('#include <begin_vertex>',`#include <begin_vertex>
 vTerrainPosition=position;
 vBiomeWeights=biomeWeights;`);
 shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
 varying vec3 vTerrainPosition;
 varying vec4 vBiomeWeights;
 float terrainHash(vec2 p){
  vec3 q=fract(vec3(p.xyx)*.1031);
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
 }
 float terrainNoise(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);
  return mix(mix(terrainHash(i),terrainHash(i+vec2(1.,0.)),f.x),
  mix(terrainHash(i+vec2(0.,1.)),terrainHash(i+vec2(1.,1.)),f.x),f.y);
 }`).replace('#include <color_fragment>',`#include <color_fragment>
 vec3 p=vTerrainPosition;
 float n=terrainNoise(p.xz*2.7);
 float fine=terrainNoise(p.xz*18.0);
 float strata=sin(p.y*24.0+n*4.5+p.x*1.4);
 float ripple=sin(p.x*17.0+p.z*6.0+n*5.0);
 float detail=1.0+(n-.5)*.075+(fine-.5)*.055;
 detail+=vBiomeWeights.x*strata*.10;
 detail+=vBiomeWeights.y*ripple*.075;
 detail+=vBiomeWeights.z*sin(p.x*8.0+p.z*4.0+n*6.0)*.035;
 diffuseColor.rgb*=detail;
 float crack=1.0-smoothstep(.018,.058,abs(terrainNoise(p.xz*.85)+.24*terrainNoise(p.xz*2.1)-.61));
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.0,.24,.025),crack*vBiomeWeights.w);
 `).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
 float lavaCrack=1.0-smoothstep(.018,.058,abs(terrainNoise(vTerrainPosition.xz*.85)+.24*terrainNoise(vTerrainPosition.xz*2.1)-.61));
 totalEmissiveRadiance+=vec3(1.0,.16,.012)*lavaCrack*vBiomeWeights.w*1.8;`);
};
const snow=color('#e0e5e6'),cliff=color('#837b83'),shore=color('#e5d49b');
function tint(sample,info){
 let c=new T.Color(0,0,0),f=sample.fields;
 for(let {tile,weight} of sample.parts){
 let base=color(info(tile).color).clone();
 if(familyOf(tile.type)==='stone'){
 base.lerp(cliff,Math.max(0,.55-f.rolling)*.65);
 if(tile.type==='stone'||tile.type==='snow')base.lerp(snow,T.MathUtils.smoothstep(sample.height,2.8,4.5)*.85);
 base.multiplyScalar(.94+.065*Math.sin(sample.height*10+f.rolling*4));
 }else if(familyOf(tile.type)==='sand'){
 base.multiplyScalar(.89+.15*f.dune+.07*f.rolling);
 }else if(familyOf(tile.type)==='water'){
 base.multiplyScalar(.85+.22*f.rolling);
 }else{
 base.multiplyScalar(.80+.24*f.rolling+.13*f.broad);
 }
 c.add(base.multiplyScalar(weight));
 }
 let water=sample.parts.filter(p=>familyOf(p.tile.type)==='water').reduce((n,p)=>n+p.weight,0);
 if(water>.08&&water<.92)c.lerp(shore,Math.sin(water*Math.PI)*.47);
 return c;
}
export function makeSurface(tiles,lookup,info,coord){
 let positions=[],vertexColors=[],biomes=[],indices=[],cache=new Map();
 const N=4;
 function sample(x,z){
 let k=x+','+z,s=cache.get(k);
 if(!s){let t=sampleTerrain(x,z,lookup,info);let w=[0,0,0,0];
 for(let p of t.parts){let i=['stone','sand','water'].indexOf(familyOf(p.tile.type));if(i>=0)w[i]+=p.weight;if(p.tile.type==='volcano')w[3]+=p.weight}
 s={h:t.height,c:tint(t,info),w};cache.set(k,s)}
 return s;
 }
 function vertex(x,y,z,c,w=[0,0,0,0]){positions.push(x,y,z);vertexColors.push(c.r,c.g,c.b);biomes.push(...w)}
 for(let tile of tiles){
 let x=coord(tile.x),z=coord(tile.z),start=positions.length/3;
 for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){
 let u=i/N,v=j/N,s=sample(tile.x+u-.5,tile.z+v-.5);
 vertex(x+u-.5,s.h,z+v-.5,s.c,s.w);
 if(i<N&&j<N){let k=start+j*(N+1)+i;indices.push(k,k+N+1,k+1,k+1,k+N+1,k+N+2)}
 }
 // Close exposed edges using the same sampled heights as the top.
 for(let [dx,dz,ax,az,bx,bz] of [
 [0,-1,-.5,-.5,.5,-.5],[1,0,.5,-.5,.5,.5],
 [0,1,.5,.5,-.5,.5],[-1,0,-.5,.5,-.5,-.5]]){
 if(lookup(tile.x+dx,tile.z+dz))continue;
 for(let j=0;j<N;j++){
 let u=j/N,v=(j+1)/N,px=ax+(bx-ax)*u,pz=az+(bz-az)*u,qx=ax+(bx-ax)*v,qz=az+(bz-az)*v;
 let a=sample(tile.x+px,tile.z+pz),b=sample(tile.x+qx,tile.z+qz),k=positions.length/3;
 vertex(x+px,a.h,z+pz,a.c);vertex(x+qx,b.h,z+qz,b.c);
 vertex(x+px,-.17,z+pz,a.c.clone().multiplyScalar(.60));vertex(x+qx,-.17,z+qz,b.c.clone().multiplyScalar(.60));
 indices.push(k,k+1,k+2,k+1,k+3,k+2);
 }
 }
 }
 let geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 geo.setAttribute('color',new T.Float32BufferAttribute(vertexColors,3));
 geo.setAttribute('biomeWeights',new T.Float32BufferAttribute(biomes,4));
 geo.setIndex(indices);geo.computeVertexNormals();geo.computeBoundingBox();
 let surface=new T.Mesh(geo,surfaceMaterial);surface.castShadow=surface.receiveShadow=true;surface.userData.ownedGeometry=true;return surface;
}
