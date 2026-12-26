import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {hash2,sampleTerrain} from './relief.mjs';

// Small, reusable sculptures, batched per terrain chunk.
function sculpture(parts){
 let geos=parts.map(([geo,col,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0])=>{
 let g=geo.index?geo.toNonIndexed():geo.clone(),o=new T.Object3D();
 o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.rotation.set(rx,ry,rz);o.updateMatrix();g.applyMatrix4(o.matrix);
 let c=new T.Color(col),a=new Float32Array(g.attributes.position.count*3);
 for(let i=0;i<a.length;i+=3){a[i]=c.r;a[i+1]=c.g;a[i+2]=c.b}
 g.setAttribute('color',new T.BufferAttribute(a,3));return g;
 });
 let g=mergeGeometries(geos);geos.forEach(p=>p.dispose());return g;
}
const sphere=new T.SphereGeometry(1,9,7),cone=new T.CylinderGeometry(.65,1,1,7);
const rock=new T.DodecahedronGeometry(1,0),crystal=new T.OctahedronGeometry(1,0);
const pine=sculpture([
 [cone,'#76503c',0,.30,0,.065,.60,.065],
 [new T.ConeGeometry(1,1,9),'#326951',0,.64,0,.38,.63,.38],
 [new T.ConeGeometry(1,1,9),'#45875f',0,.91,0,.28,.54,.28],
 [new T.ConeGeometry(1,1,9),'#69a16b',0,1.16,0,.17,.39,.17]
]);
const canopy=sculpture([
 [cone,'#80553b',0,.32,0,.07,.64,.07],
 [sphere,'#427c54',0,.68,0,.39,.32,.37],
 [sphere,'#5e9b58',-.17,.82,.02,.25,.24,.25],
 [sphere,'#78ad64',.13,.89,-.04,.28,.27,.27],
 [sphere,'#8ab96b',.02,1.06,.02,.17,.17,.18]
]);
const flowerColors=['#f3a6bc','#f3d27d','#bbaceb'];
const flowers=flowerColors.map(c=>{
 let p=[[cone,'#4f8953',0,.13,0,.018,.26,.018],
 [sphere,'#74a55f',.052,.10,0,.085,.026,.038,0,0,.45],
 [sphere,'#f5c965',0,.29,0,.058,.048,.058]];
 for(let j=0;j<5;j++){let a=j*Math.PI*2/5;p.push([sphere,c,Math.cos(a)*.076,.285,Math.sin(a)*.076,.06,.043,.06])}
 return sculpture(p);
});
const outcrop=sculpture([
 [rock,'#757e8f',0,.13,0,.45,.31,.37,0,.4,0],
 [rock,'#929aaa',-.24,.11,.12,.24,.24,.23,0,1,0],
 [rock,'#a6aeb7',.16,.27,-.12,.24,.35,.25,.2,.6,0],
 [rock,'#808a99',.31,.08,.17,.19,.16,.18,0,1.7,0]
]);
const geode=sculpture([
 [rock,'#757a96',0,.08,0,.32,.18,.30],
 ...Array.from({length:5},(_,i)=>{
 let a=i*2.4;return [crystal,i%2?'#a3d5ed':'#a59de1',Math.cos(a)*.12,.29+(i===0?.22:0),Math.sin(a)*.12,.095,.28+(i===0?.19:0),.095,Math.sin(a)*.20,0,Math.cos(a)*.20]
 })
]);
const sandstone=sculpture([
 [new T.CylinderGeometry(.58,1,1,7),'#c18d50',0,.17,0,.34,.34,.31],
 [new T.CylinderGeometry(.75,1,1,7),'#d9a65f',0,.42,0,.25,.21,.22],
 [new T.CylinderGeometry(.5,1,1,7),'#e4b975',0,.61,0,.19,.22,.18]
]);
const reeds=sculpture(Array.from({length:5},(_,i)=>{
 let a=i*2.4;return [new T.ConeGeometry(1,1,5),'#719956',Math.cos(a)*.07,.20,Math.sin(a)*.07,.025,.42+i*.025,.025,Math.sin(a)*.20,0,Math.cos(a)*.20]
}));
const lily=sculpture([
 [sphere,'#65a76c',0,.015,0,.16,.022,.13],
 [sphere,'#f4c6cf',.025,.075,0,.047,.064,.047]
]);
const ripple=sculpture([[new T.TorusGeometry(1,.035,5,24),'#a5e0df',0,0,0,.22,.11,.22,Math.PI/2]]);
const grassTuft=sculpture(Array.from({length:5},(_,i)=>{
 let a=i*2.4;return [new T.ConeGeometry(1,1,4),i%2?'#8eb75d':'#6e9c4c',Math.cos(a)*.045,.10,Math.sin(a)*.045,.022,.20+i*.018,.022,Math.sin(a)*.32,0,Math.cos(a)*.32]
}));
// Rare landmarks appear only inside large, established biomes.
const archPath=new T.CatmullRomCurve3([
 new T.Vector3(-1.05,0,0),new T.Vector3(-.85,.90,.03),
 new T.Vector3(-.36,1.48,0),new T.Vector3(.28,1.57,-.03),
 new T.Vector3(.85,.94,0),new T.Vector3(1.04,0,0)
]);
const archTube=new T.TubeGeometry(archPath,18,.26,6,false);
{
 let pos=archTube.attributes.position;
 for(let i=0;i<=18;i++){
 let center=archPath.getPointAt(i/18),factor=1+.55*Math.pow(Math.abs(i/9-1),3);
 for(let j=0;j<=6;j++){let k=i*7+j,v=new T.Vector3().fromBufferAttribute(pos,k);
 v.sub(center).multiplyScalar(factor*(.94+.09*Math.sin(i*2.3+j))).add(center);pos.setXYZ(k,v.x,v.y,v.z)}
 }
 archTube.computeVertexNormals();
}
const arch=sculpture([
 [archTube,'#8991a4',0,0,0,1,1,1],
 [rock,'#747e91',-1.05,.09,0,.54,.36,.52],
 [rock,'#929aac',1.04,.08,0,.54,.35,.50],
 [rock,'#a8adba',-.34,1.55,0,.39,.20,.28],
 [crystal,'#a8c9ea',-.93,.48,.22,.10,.30,.10]
]);
const mesa=sculpture([
 [new T.CylinderGeometry(.68,1,1,8),'#b77e47',0,.22,0,.83,.44,.67],
 [new T.CylinderGeometry(.92,1,1,8),'#d49a55',0,.49,0,.65,.18,.55],
 [new T.CylinderGeometry(.80,1,1,8),'#bc824b',0,.73,0,.62,.33,.51],
 [new T.CylinderGeometry(1,1,1,8),'#e7b56c',0,.94,0,.49,.13,.42],
 [rock,'#d6a05c',.74,.14,.20,.38,.22,.35]
]);
const ancient=sculpture([
 [cone,'#795238',0,.52,0,.17,1.04,.17],
 [cone,'#8e6342',-.18,.83,0,.09,.52,.09,0,0,.55],
 [sphere,'#3e7654',0,1.15,0,.66,.38,.58],
 [sphere,'#579451',-.36,1.32,.05,.42,.36,.40],
 [sphere,'#73aa5b',.26,1.41,-.03,.47,.37,.43],
 [sphere,'#8bb76c',-.02,1.60,.02,.35,.32,.34]
]);
const snowPine=sculpture([
 [cone,'#76503c',0,.30,0,.065,.60,.065],
 [new T.ConeGeometry(1,1,9),'#588a82',0,.65,0,.40,.63,.40],
 [new T.ConeGeometry(1,1,9),'#dfedf2',0,.76,0,.32,.49,.32],
 [new T.ConeGeometry(1,1,9),'#f0f6f7',0,1.03,0,.24,.52,.24],
 [new T.ConeGeometry(1,1,9),'#f7f9fa',0,1.25,0,.14,.34,.14]
]);
const palm=sculpture([
 [cone,'#9a6b44',0,.42,0,.085,.84,.085,0,0,-.12],
 [sphere,'#729044',.05,.90,0,.14,.14,.14],
 ...Array.from({length:7},(_,i)=>{
 let a=i*Math.PI*2/7;return [sphere,i%2?'#439956':'#67ae56',Math.cos(a)*.32,.99,Math.sin(a)*.32,.37,.065,.12,0,-a,-.20]
 })
]);
const acacia=sculpture([
 [cone,'#87603e',0,.39,0,.07,.78,.07],
 [cone,'#87603e',.14,.63,0,.045,.43,.045,0,0,-.65],
 [sphere,'#9caa50',0,.83,0,.47,.15,.35],
 [sphere,'#b3bb62',-.22,.91,.04,.31,.14,.25],
 [sphere,'#aab95a',.25,.92,-.02,.30,.15,.26]
]);
const mushroom=sculpture([
 [cone,'#f0d6bb',0,.34,0,.13,.68,.13],
 [sphere,'#8d609e',0,.64,0,.43,.19,.43],
 [sphere,'#c08bc8',0,.72,0,.34,.17,.34],
 ...Array.from({length:6},(_,i)=>{
 let a=i*2.4;return [sphere,'#eed5ec',Math.cos(a)*.24,.81+Math.sin(i*2)*.025,Math.sin(a)*.24,.055,.025,.055]
 })
]);
const iceSpikes=sculpture([
 [rock,'#a4cbdc',0,.08,0,.31,.17,.30],
 ...Array.from({length:4},(_,i)=>{
 let a=i*2.4;return [crystal,i%2?'#8bd8ed':'#d2f1fb',Math.cos(a)*.13,.30,Math.sin(a)*.13,.10,.37+i*.055,.10,Math.sin(a)*.2,0,Math.cos(a)*.2]
 })
]);
const coral=sculpture([
 [rock,'#a58f81',0,.04,0,.27,.13,.25],
 ...Array.from({length:6},(_,i)=>{
 let a=i*2.4;return [cone,i%2?'#ef8d88':'#e9a260',Math.cos(a)*.13,.25,Math.sin(a)*.13,.048,.42+i*.025,.048,Math.sin(a)*.45,0,Math.cos(a)*.45]
 }),
 ...Array.from({length:4},(_,i)=>[sphere,'#f2a9a2',Math.cos(i*2.4)*.20,.43+i*.025,Math.sin(i*2.4)*.20,.075,.085,.075])
]);
const vent=sculpture([
 [rock,'#67464a',0,.11,0,.44,.24,.41],
 [new T.CylinderGeometry(1,.8,1,9,1,true),'#884439',0,.27,0,.25,.35,.25],
 [new T.TorusGeometry(1,.16,6,14),'#d96737',0,.45,0,.24,.24,.24,Math.PI/2],
 [sphere,'#ff963e',0,.43,0,.20,.035,.20]
]);
const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.92});
export function addScenery(group,tiles,lookup,info,coord){
 let batches=new Map();
 function place(geo,x,y,z,scale,angle){
 if(!batches.has(geo))batches.set(geo,[]);
 let o=new T.Object3D();o.position.set(coord(x),y,coord(z));o.rotation.y=angle;o.scale.setScalar(scale);o.updateMatrix();batches.get(geo).push(o.matrix.clone());
 }
 for(let t of tiles){
 let a=hash2(t.x,t.z,101),b=hash2(t.x,t.z,102),c=hash2(t.x,t.z,103);
 let x=t.x+(b-.5)*.58,z=t.z+(c-.5)*.58,angle=b*Math.PI*2;
 let level=info(t).level;
 let pick=null,scale=.8+c*.45;
 if(level>=2&&hash2(t.x,t.z,211)<.004){
 if(t.type==='stone')pick=arch;
 else if(t.type==='sand')pick=mesa;
 else if(t.type==='grass'||t.type==='moss')pick=ancient;
 if(pick){x=t.x;z=t.z;scale=.85+c*.40}
 }
 if(!pick&&t.type==='meadow'){
 if(a<.48){pick=flowers[Math.floor(b*3)];scale=.85+c*.65}
 else if(a<.70)pick=grassTuft;
 }else if(!pick&&t.type==='savanna'){
 if(a<.045+level*.012){pick=acacia;scale=.85+c*.7}
 else if(a<.42)pick=grassTuft;
 }else if(!pick&&t.type==='snow'){
 if(a<.08+level*.025){pick=snowPine;scale=.75+c*.7}
 else if(a<.18){pick=iceSpikes;scale=.45+c*.4}
 }else if(!pick&&t.type==='ice'){
 if(a<.16){pick=iceSpikes;scale=.55+c*.8}
 }else if(!pick&&t.type==='volcano'){
 if(a<.09){pick=vent;scale=.7+c*.7}
 else if(a<.24)pick=outcrop;
 }else if(!pick&&t.type==='crystal'){
 if(a<.20){pick=geode;scale=.7+c*.85}
 else if(a<.30)pick=outcrop;
 }else if(!pick&&t.type==='canyon'){
 if(a<.12){pick=sandstone;scale=.8+c*.9}
 else if(a<.20)pick=outcrop;
 }else if(!pick&&t.type==='jungle'){
 if(a<.15+level*.025){pick=palm;scale=.85+c*.75}
 else if(a<.35)pick=canopy;
 else if(a<.52)pick=grassTuft;
 }else if(!pick&&t.type==='mushroom'){
 if(a<.15+level*.025){pick=mushroom;scale=.75+c*1.2}
 else if(a<.32)pick=flowers[2];
 }else if(!pick&&t.type==='swamp'){
 if(a<.25)pick=reeds;
 else if(a<.34)pick=lily;
 else if(a<.38){pick=pine;scale=.7+c*.5}
 }else if(!pick&&t.type==='coral'){
 if(a<.35){pick=coral;scale=.65+c*.75}
 else if(a<.46)pick=ripple;
 }else if(!pick&&t.type==='river'){
 if(a<.05)pick=lily;
 else if(a<.25)pick=ripple;
 }else if(pick){}else if(t.type==='grass'){
 if(a<.025+level*.012){pick=canopy;scale=.72+c*.62}
 else if(a<.17){pick=flowers[Math.floor(b*3)];scale=.75+c*.65}
 else if(a<.36)pick=grassTuft;
 }else if(t.type==='moss'){
 if(a<.08+level*.028){pick=pine;scale=.78+c*.74}
 else if(a<.25)pick=flowers[2];
 else if(a<.40)pick=grassTuft;
 }else if(t.type==='stone'){
 if(a<.025+level*.009&&level>=2){pick=geode;scale=.8+c*.55}
 else if(a<.15){pick=outcrop;scale=.65+c*.75}
 }else if(t.type==='sand'){
 if(a<.035){pick=sandstone;scale=.72+c*.6}
 else if(a<.085){pick=outcrop;scale=.32+c*.24}
 }else if(t.type==='water'){
 let shore=[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dz])=>{let p=lookup(t.x+dx,t.z+dz);return p&&p.type!=='water'});
 if(shore&&a<.28)pick=reeds;
 else if(a<.045)pick=lily;
 else if(a<.20){pick=ripple;scale=.65+c*.6}
 }
 if(!pick)continue;
 let h=sampleTerrain(x,z,lookup,info).height;
 place(pick,x,h+.012,z,scale,angle);
 }
 for(let [geo,matrices] of batches){
 let m=new T.InstancedMesh(geo,mat,matrices.length);
 matrices.forEach((v,i)=>m.setMatrixAt(i,v));m.castShadow=m.receiveShadow=true;group.add(m);
 }
}
