import * as T from 'three';
import {mesh,group,ball} from '../world/FloatingIsland.js';

export function worldTree(parent,level=0){
 const tree=group(parent);tree.scale.setScalar(1.55);
 let seed=1729;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const bark='#805037',ridge='#b57949',gold='#e9bb67';
 function branch(points,r0,r1,col,emission=0){
 let curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
 let steps=24,sides=10,geo=new T.TubeGeometry(curve,steps,1,sides,false),pos=geo.attributes.position;
 for(let i=0;i<=steps;i++){
 let c=curve.getPointAt(i/steps),r=T.MathUtils.lerp(r0,r1,Math.pow(i/steps,.72));
 for(let j=0;j<=sides;j++){
 let n=i*(sides+1)+j,p=new T.Vector3().fromBufferAttribute(pos,n).sub(c).multiplyScalar(r*(1+.035*Math.sin(j*3+i*.4))).add(c);
 pos.setXYZ(n,p.x,p.y,p.z);
 }}
 geo.computeVertexNormals();let m=mesh(tree,geo,col);
 if(emission){m.material.emissive.set(col);m.material.emissiveIntensity=emission}
 return m;
 }
 branch([[0,.01,0],[.12,.48,.01],[-.13,1.13,.03],[.10,1.77,-.04],[0,2.55,0]],.33,.11,bark);
 for(let i=0;i<9;i++){
 let a=i*Math.PI*2/9+.1,dx=Math.cos(a),dz=Math.sin(a),r=.62+rand()*.18;
 branch([[dx*.05,.66,dz*.05],[dx*.27,.27,dz*.27],[dx*r*.72,.085,dz*r*.72],[dx*r,.025,dz*r]],.15,.013,i%3?bark:ridge);
 }
 for(let i=0;i<9;i++){
 let pts=[];
 for(let j=0;j<8;j++){
 let a=i*2*Math.PI/9+j*.26,r=.31-j*.022;
 pts.push([Math.cos(a)*r+.055*Math.sin(j*.92),.10+j*.31,Math.sin(a)*r]);
 }
 branch(pts,i%3===0?.016:.024,.009,i%3===0?gold:ridge,i%3===0?.10:0);
 }
 const dark=new T.Color('#286e52'),mid=new T.Color('#51a366'),sun=new T.Color('#b1d879');
 // Flattened, irregular leaf masses form a tiered umbrella.
 function foliage(x,y,z,sx,sy,sz,phase){
 // A scalloped canopy with a broad, sunlit upper surface and shaded underside.
 let pos=[],cols=[],idx=[],segments=56,rings=12;
 for(let j=0;j<=rings;j++){
 let v=j/rings,upper=v<=.5,r=upper?v*2:(1-v)*2;
 for(let i=0;i<=segments;i++){
 let a=i/segments*Math.PI*2;
 let edge=1+.11*Math.cos(a*7+phase)+.045*Math.sin(a*13-phase);
 let rad=r*edge,yy=upper?Math.pow(1-r*r,.72):-.30*Math.pow(1-r*r,.65);
 yy+=r*.055*Math.sin(a*7+phase);
 pos.push(Math.cos(a)*rad,yy,Math.sin(a)*rad);
 let vein=Math.pow(Math.max(0,Math.cos(a*14+phase+r*2)),8)*r;
 let col=upper?mid.clone().lerp(sun,.27+.28*(1-r)+vein*.23):dark.clone().lerp(mid,r*.23);
 cols.push(col.r,col.g,col.b);
 if(j<rings&&i<segments){let k=j*(segments+1)+i;idx.push(k,k+1,k+segments+1,k+1,k+segments+2,k+segments+1)}
 }}
 let geo=new T.BufferGeometry();geo.setIndex(idx);
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(cols,3));geo.computeVertexNormals();
 let m=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.93,side:T.DoubleSide}));
 m.position.set(x,y,z);m.scale.set(sx,sy*.65,sz);m.castShadow=m.receiveShadow=true;tree.add(m);
 }
 let leaves=[];
 function leaf(x,y,z,angle,size,col){leaves.push({x,y,z,angle,size,col})}
 let arms=7+Math.min(3,level);
 for(let i=0;i<arms;i++){
 let a=i*Math.PI*2/arms+.16,dx=Math.cos(a),dz=Math.sin(a),r=1.0+rand()*.36, y=2.10+rand()*.36;
 branch([[0,1.02+i*.075,0],[dx*.39,1.53+i*.045,dz*.39],[dx*r*.8,y-.19,dz*r*.8],[dx*r,y,dz*r]],.14,.035,bark);
 foliage(dx*r,y+.11,dz*r,.55,.28,.52,i);
 for(let j=0;j<3;j++){
 let b=a+(j-1)*.92,xx=dx*r+Math.cos(b)*.32,zz=dz*r+Math.sin(b)*.32,yy=y+.09+(j===1?.12:0);
 foliage(xx,yy,zz,.31+rand()*.07,.19+rand()*.06,.31+rand()*.07,i*3+j+9);
 }
 for(let j=0;j<18;j++){
 let b=j*Math.PI*2/18,rr=.40+rand()*.13;
 leaf(dx*r+Math.cos(b)*rr,y+.02+rand()*.19,dz*r+Math.sin(b)*rr,b,.15+rand()*.085,j%3);
 }
 }
 foliage(0,2.47,0,.87,.42,.84,22);
 for(let i=0;i<5;i++){
 let a=i*Math.PI*2/5+.4,dx=Math.cos(a),dz=Math.sin(a);
 branch([[0,1.92,0],[dx*.35,2.38,dz*.35],[dx*.63,2.74,dz*.63]],.095,.025,ridge);
 foliage(dx*.62,2.76+(i%2)*.11,dz*.62,.50,.31,.48,i+25);
 }
 foliage(.04,3.00,-.02,.62,.37,.59,40);
 if(level>=1)for(let i=0;i<Math.min(5,level+2);i++){
 let a=i*2.39996;foliage(Math.cos(a)*.6,3.12+level*.045,Math.sin(a)*.6,.42,.28,.42,i+52);
 }
 // Pointed, folded leaves catch the light around the canopy.
 let leafGeo=new T.BufferGeometry();
 leafGeo.setAttribute('position',new T.Float32BufferAttribute([0,0,0,-.40,.48,0,0,.54,.18,.40,.48,0,0,1,0],3));
 leafGeo.setIndex([0,1,2,0,2,3,1,4,2,2,4,3]);leafGeo.computeVertexNormals();
 let leafMat=new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.9});
 let leafMesh=new T.InstancedMesh(leafGeo,leafMat,leaves.length),dummy=new T.Object3D();
 let palette=['#87bd62','#a8ce71','#569e59'];
 leaves.forEach((l,i)=>{
 dummy.position.set(l.x,l.y,l.z);dummy.rotation.set(Math.PI*.36,l.angle,Math.PI*.32,'YXZ');
 dummy.scale.setScalar(l.size);dummy.updateMatrix();leafMesh.setMatrixAt(i,dummy.matrix);leafMesh.setColorAt(i,new T.Color(palette[l.col]));
 });leafMesh.castShadow=true;tree.add(leafMesh);
 // A leaf-shaped amber inlay sits in the bark.
 let outline=new T.CatmullRomCurve3([
 new T.Vector3(0,1.32,.36),new T.Vector3(.15,1.11,.37),
 new T.Vector3(.13,.89,.37),new T.Vector3(0,.73,.37),
 new T.Vector3(-.13,.91,.37),new T.Vector3(-.15,1.12,.37)
 ],true);
 let rim=mesh(tree,new T.TubeGeometry(outline,48,.022,8,true),gold);
 rim.material.metalness=.32;rim.material.roughness=.43;
 let gem=mesh(tree,new T.OctahedronGeometry(.13,0),'#f9a83f',0,1.03,.39);
 gem.scale.y=1.9;gem.material.emissive.set('#e48323');gem.material.emissiveIntensity=.30;
 for(let i=0;i<12;i++){
 let a=i*Math.PI*2/12+.2,r=1.05+rand()*.30;
 let fruit=mesh(tree,new T.OctahedronGeometry(.065+rand()*.025,1),gold,Math.cos(a)*r,2.03+rand()*.20,Math.sin(a)*r);
 fruit.scale.y=1.3;fruit.material.emissive.set('#dc9e3a');fruit.material.emissiveIntensity=.30;
 }
 if(level>=1){
 let halos=group(tree);tree.userData.halos=halos;
 for(let i=0;i<Math.min(level,4);i++){
 let ring=mesh(halos,new T.TorusGeometry(1.68+i*.15,.015,8,100),gold,0,1.45+i*.48,0);
 ring.rotation.x=Math.PI/2+.11*Math.sin(i+1);ring.material.emissive.set(gold);ring.material.emissiveIntensity=.30;
 }
 for(let i=0;i<Math.min(8,level*2);i++){
 let a=i*2.4;let m=mesh(halos,new T.OctahedronGeometry(.09,0),gold,Math.cos(a)*1.75,1.4+i*.20,Math.sin(a)*1.75);m.scale.y=1.6;
 }
 }
 let light=new T.PointLight(0xffd48a,1.6,3.5);light.position.set(0,1.05,.42);tree.add(light);
 return tree;
}
