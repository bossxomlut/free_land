import * as T from 'three';
import {V,color,noise,fbm,clamp,smooth,mesh,group,rng,batch} from './geometry.js';

export function mountains(scene){
 let random=rng(7081),root=group(scene),pines=[];
 function peak(cx,cz,rx,rz,base,height,seed,detail=true){
  let N=112,R=58,pos=[],cols=[],idx=[];
  let peaks=[[0,0,1],[-.36,.13,.75],[.33,-.22,.82],[.10,.38,.64]];
  function sample(x,z){
   let xx=x/rx,zz=z/rz,r=Math.hypot(xx,zz),a=Math.atan2(zz,xx);
   let edge=1+.10*Math.sin(5*a+seed)+.07*Math.cos(9*a-seed);
   let fall=clamp(1-r/edge);
   let high=0;
   for(let [px,pz,h] of peaks){
    let d=Math.hypot((xx-px)*1.12,(zz-pz)*1.05);
    high=Math.max(high,h*Math.pow(clamp(1-d/edge),1.28));
   }
   let ridge=1-Math.abs(2*fbm(xx*3.7+seed,zz*3.7-seed)-1);
   let fine=fbm(xx*10+seed,zz*10)-.5;
   return base+height*clamp(high+fall*(ridge-.62)*.45+fall*fine*.14);
  }
  let rock=color('#4d6864'),lit=color('#81918a'),green=color('#527d68'),moss=color('#799570'),snow=color('#d5d8ca');
  for(let j=0;j<=R;j++)for(let i=0;i<=N;i++){
   let a=i/N*Math.PI*2,r=j/R*1.15,edge=1+.10*Math.sin(5*a+seed)+.07*Math.cos(9*a-seed);
   let x=Math.cos(a)*rx*r*edge,z=Math.sin(a)*rz*r*edge,y=sample(x,z);
   pos.push(cx+x,y,cz+z);
   let f=fbm(x*.58+seed,z*.58),slope=Math.hypot(sample(x+.08,z)-y,sample(x,z+.08)-y)/.08;
   let c=rock.clone().lerp(lit,clamp(f*.85)).lerp(green,(1-smooth(.5,1.8,slope))*.78)
    .lerp(moss,(1-smooth(.3,.9,slope))*f*.55);
   c.lerp(snow,smooth(.80,.98,(y-base)/height)*.62);
   cols.push(c.r,c.g,c.b);
   if(j<R&&i<N){let k=j*(N+1)+i;idx.push(k,k+1,k+N+1,k+1,k+N+2,k+N+1)}
  }
  let geo=new T.BufferGeometry();geo.setIndex(idx);geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(cols,3));geo.computeVertexNormals();
  let m=mesh(root,geo,new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide}));m.castShadow=false;
  if(detail)for(let k=0;k<Math.floor(rx*rz*2.2);k++){
   let x=(random()*2-1)*rx*.85,z=(random()*2-1)*rz*.85,y=sample(x,z),h=(y-base)/height;
   let slope=Math.hypot(sample(x+.08,z)-y,sample(x,z+.08)-y)/.08;
   if(h<.14||h>.73||slope>2.0||random()>.70)continue;
   let s=.18+random()*.38;
   pines.push({p:[cx+x,y+s*.38,cz+z],s:[s*.45,s,s*.45],c:random()<.5?'#3c6853':'#557c5c',r:[0,random()*6.28,0]});
  }
 }
 // Close flanking peaks leave a clear valley behind the sect.
 [
  [-15,-7,7,9,-13,22,11,true],[15,-12,8,9,-14,24,28,true],
  [-11,-25,9,9,-14,22,47,true],[5,-29,10,9,-15,21,62,true],
  [24,-29,10,12,-16,28,74,true],[-27,-25,11,12,-16,29,83,true],
  [-32,-46,15,14,-17,27,96,false],[-12,-49,15,13,-17,28,113,false],
  [11,-53,17,15,-18,27,128,false],[37,-48,16,16,-18,30,143,false],
  [-38,-5,12,13,-16,25,157,false],[36,-2,13,15,-17,27,171,false]
 ].forEach(p=>peak(...p));
 // Pine silhouettes, stacked tapered crowns.
 let cone=new T.ConeGeometry(1,1,7,1);
 let trees=[];
 for(let p of pines)for(let j=0;j<3;j++){
  let [x,y,z]=p.p,[sx,sy,sz]=p.s,fac=1-j*.19;
  trees.push({p:[x,y+sy*(j*.27-.12),z],s:[sx*fac,sy*.66,sz*fac],c:p.c,r:p.r});
 }
 let forest=batch(root,cone,trees);if(forest){forest.castShadow=false}
 return root;
}

export function clouds(scene){
 let random=rng(929),time={value:0};
 // A tiled density texture adds soft internal structure to the cloud volumes.
 let size=128,bytes=new Uint8Array(size*size*4);
 for(let z=0;z<size;z++)for(let x=0;x<size;x++){
  let i=(z*size+x)*4,v=Math.round(255*fbm(x/19,z/19));
  bytes[i]=bytes[i+1]=bytes[i+2]=v;bytes[i+3]=255;
 }
 let density=new T.DataTexture(bytes,size,size,T.RGBAFormat);density.wrapS=density.wrapT=T.RepeatWrapping;density.needsUpdate=true;
 let shader=new T.ShaderMaterial({
  uniforms:{density:{value:density},time,light:{value:color('#f7e8d0')},shade:{value:color('#a9c9cb')},fogTint:{value:color('#c4d9d4')}},
  vertexShader:`
   varying vec3 wp; varying vec3 n; varying vec3 eye;
   void main(){
    mat4 m=modelMatrix*instanceMatrix;
    vec4 w=m*vec4(position,1.);
    wp=w.xyz; n=normalize(transpose(inverse(mat3(m)))*normal);
    eye=cameraPosition-w.xyz;
    gl_Position=projectionMatrix*viewMatrix*w;
   }`,
  fragmentShader:`
   uniform sampler2D density;uniform float time;uniform vec3 light;uniform vec3 shade;uniform vec3 fogTint;
   varying vec3 wp;varying vec3 n;varying vec3 eye;
   void main(){
    float a=texture2D(density,wp.xz*.041+vec2(time*.0008,0.)).r;
    float b=texture2D(density,wp.xy*.066+vec2(.2,.4)).r;
    float facing=max(0.,dot(normalize(n),normalize(eye)));
    float alpha=smoothstep(.03,.60,facing)*(.38+.44*a+.15*b);
    float sun=clamp(.46+normalize(n).y*.34+(a-.5)*.55,0.,1.);
    vec3 c=mix(shade,light,sun);
    c=mix(c,fogTint,1.-exp(-length(eye)*.012));
    gl_FragColor=vec4(c,alpha*.84);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`,
  transparent:true,depthWrite:false,side:T.FrontSide
 });
 let entries=[];
 // Overlapping flattened volumes form a sea below the terraces.
 for(let i=0;i<190;i++){
  let x=(random()-.5)*100,z=10-random()*72;
  if(Math.abs(x)<8&&z>-17&&z<12)continue;
  let y=-5.5+random()*2.3+Math.max(0,-z-20)*.035;
  let sx=2.4+random()*5.2,sy=.55+random()*1.15,sz=2.2+random()*4;
  entries.push({x,y,z,sx,sy,sz});
 }
 // Higher wisps curl around the exposed ridge without covering the court.
 for(let side of [-1,1])for(let i=0;i<34;i++){
  let x=side*(8.5+random()*9),z=7-random()*30,y=-2.5+random()*1.6;
  entries.push({x,y,z,sx:1.5+random()*2.5,sy:.4+random()*.65,sz:1.5+random()*2.2});
 }
 for(let i=0;i<36;i++){
  let x=(random()-.5)*58,z=-30-random()*28,y=-.6+random()*2.5;
  entries.push({x,y,z,sx:3+random()*6,sy:.45+random()*.7,sz:3+random()*4});
 }
 let obj=new T.InstancedMesh(new T.SphereGeometry(1,24,14),shader,entries.length),d=new T.Object3D();
 entries.forEach((e,i)=>{d.position.set(e.x,e.y,e.z);d.scale.set(e.sx,e.sy,e.sz);d.updateMatrix();obj.setMatrixAt(i,d.matrix)});
 obj.frustumCulled=false;obj.renderOrder=2;scene.add(obj);
 return t=>{time.value=t};
}
