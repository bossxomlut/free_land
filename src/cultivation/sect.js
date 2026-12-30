import * as T from 'three';
import {V,color,clamp,fbm,mesh,group,ball,block,line,tapered,rng,batch} from './geometry.js';

const stone='#66776e',rim='#9eaa95',dark='#42584f',jade='#376c67',roof='#426f69',
 wood='#84483c',woodHi='#ad6550',gold='#bca16c',ink='#394c49';
export const MEDITATION_Z=3.5;

export function sect(scene){
 let root=group(scene),random=rng(1691);
 // The mountain's inhabited ridge, with exposed layers of dark stone.
 {
  let p=[],c=[],idx=[],N=160;
  let layers=[[1,0,'#83927e'],[1.012,-.19,'#657965'],[.99,-.55,'#526b5b'],[.94,-1.1,'#647666'],[.90,-2.0,'#4a5f55'],[.80,-3.6,'#59695c'],[.66,-5.6,'#43564f'],[.43,-8.0,'#43554e'],[.19,-10,'#42524a']];
  layers.forEach(([r,y,hex],j)=>{
   for(let i=0;i<=N;i++){
    let a=i/N*Math.PI*2,e=1+.055*Math.sin(7*a+.5)+.035*Math.cos(13*a-1);
    let x=Math.cos(a)*6.4*r*e,z=-2.7+Math.sin(a)*10.8*r*e;
    let yy=y+(j===0?0:.12*Math.sin(a*17+j)*r);
    p.push(x,yy,z);
    let col=color(hex).multiplyScalar(.88+.12*Math.sin(a*21+j*.8)+.07*fbm(x,z));c.push(col.r,col.g,col.b);
    if(j<layers.length-1&&i<N){let k=j*(N+1)+i;idx.push(k,k+N+1,k+1,k+1,k+N+1,k+N+2)}
   }
  });
  let g=new T.BufferGeometry();g.setIndex(idx);g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.computeVertexNormals();
  mesh(root,g,new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide}));
  let top=new T.CircleGeometry(1,160);
  top.rotateX(-Math.PI/2);
  let m=mesh(root,top,stone);m.scale.set(6.34,1,10.7);m.position.set(0,-.025,-2.7);
 }
 // Long axial stairs lead from the meditation court to the main hall.
 for(let i=0;i<27;i++){
  let z=.8-i*.27,y=.045+i*.028;
  block(root,i%4===0?'#78867a':'#718175',0,y-.07,z,2.16,.16,.30);
  if(i%2===0)for(let s of [-1,1])block(root,rim,s*1.14,y-.005,z,.16,.19,.29);
 }
 // Octagonal meditation dais and engraved concentric formation.
 let dais=group(root,0,0,MEDITATION_Z);
 for(let [r0,r1,h,y,col] of [[2.28,2.34,.16,.045,dark],[2.20,2.27,.12,.18,stone],[2.12,2.20,.09,.285,rim]]){
  let m=mesh(dais,new T.CylinderGeometry(r0,r1,h,64),col);m.position.y=y;
 }
 function ring(p,r,y,t,c){
  let m=mesh(p,new T.TorusGeometry(r,t,8,112),c);m.rotation.x=Math.PI/2;m.position.y=y;return m;
 }
 [1.96,1.88,1.34,1.29,.85].forEach((r,i)=>ring(dais,r,.337,i===0?.022:.011,i<2?gold:'#9ca48a'));
 for(let i=0;i<32;i++){
  let a=i*Math.PI*2/32,g=group(dais,Math.sin(a)*1.62,.335,Math.cos(a)*1.62);g.rotation.y=a;
  let m=block(g,i%4===0?gold:'#a0aa91',0,0,0,i%4===0?.07:.035,.012,i%4===0?.28:.15);
 }
 // Eight engraved trigrams.
 for(let i=0;i<8;i++){
  let a=i*Math.PI/4,g=group(dais,Math.sin(a)*1.59,.344,Math.cos(a)*1.59);g.rotation.y=a+Math.PI/2;
  for(let j=0;j<3;j++){
   let z=(j-1)*.085;
   if((i>>j)&1)block(g,'#a5ad93',0,0,z,.34,.012,.025);
   else for(let s of [-1,1])block(g,'#a5ad93',s*.105,0,z,.13,.012,.025);
  }
 }
 function roofTier(parent,y,w,d,h){
  let roofGroup=group(parent,0,y,0),N=40,R=16,pos=[],idx=[];
  function point(side,u,v){
   let k=1-v*.76,x,z;
   if(side===0){x=u*w*.5*k;z=d*.5*k}
   if(side===1){x=w*.5*k;z=-u*d*.5*k}
   if(side===2){x=-u*w*.5*k;z=-d*.5*k}
   if(side===3){x=-w*.5*k;z=u*d*.5*k}
   let yy=h*Math.pow(v,1.52)+h*.22*Math.pow(Math.abs(u),7)*Math.pow(1-v,3);
   return [x,yy,z];
  }
  for(let side=0;side<4;side++){
   let offset=pos.length/3;
   for(let j=0;j<=R;j++)for(let i=0;i<=N;i++){
    pos.push(...point(side,i/N*2-1,j/R));
    if(j<R&&i<N){let k=offset+j*(N+1)+i;idx.push(k,k+1,k+N+1,k+1,k+N+2,k+N+1)}
   }
  }
  let g=new T.BufferGeometry();g.setIndex(idx);g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.computeVertexNormals();
  mesh(roofGroup,g,new T.MeshStandardMaterial({color:roof,roughness:.75,side:T.DoubleSide}));
  for(let side=0;side<4;side++){
   let eave=[];for(let i=0;i<=16;i++)eave.push(point(side,i/8-1,0));
   line(roofGroup,eave,.045,gold,false,32);
   let count=side%2?Math.round(d*3):Math.round(w*3);
   for(let i=1;i<count;i++){
    let u=i/count*2-1,pts=[];
    for(let j=0;j<=8;j++){let p=point(side,u,j/8);p[1]+=.025;pts.push(p)}
    line(roofGroup,pts,.018,i%3===0?'#59817a':'#4a7770',false,14);
   }
   let ridge=[];for(let j=0;j<=8;j++){let p=point(side,1,j/8);p[1]+=.035;ridge.push(p)}
   line(roofGroup,ridge,.055,'#91a08b',false,16);
   let tip=point(side,1,0);
   tapered(roofGroup,[tip,[tip[0]*1.025,tip[1]+.09,tip[2]*1.025],[tip[0]*1.045,tip[1]+.23,tip[2]*1.045]],.065,.013,gold);
  }
  let cap=block(roofGroup,jade,0,h-.03,0,w*.25,.13,d*.25);
 }
 function railing(p,y,w,d){
  let n=Math.max(3,Math.round(w/.55));
  for(let z of [-d/2,d/2]){
   for(let i=0;i<=n;i++){
    let x=-w/2+w*i/n;
    block(p,wood,x,y+.28,z,.075,.59,.075);ball(p,gold,x,y+.59,z,.065,.055,.065);
   }
   block(p,woodHi,0,y+.44,z,w,.065,.075);
   block(p,wood,0,y+.16,z,w,.055,.06);
  }
  for(let x of [-w/2,w/2]){
   let m=Math.max(3,Math.round(d/.55));
   for(let i=1;i<m;i++){let z=-d/2+d*i/m;block(p,wood,x,y+.28,z,.075,.59,.075)}
   block(p,woodHi,x,y+.44,0,.075,.065,d);block(p,wood,x,y+.16,0,.06,.055,d);
  }
 }
 function pavilion(x,y,z,scale=1,tiers=2){
  let p=group(root,x,y,z);p.scale.setScalar(scale);
  block(p,dark,0,.06,0,5.45,.20,4.45);
  block(p,rim,0,.20,0,5.25,.16,4.25);
  block(p,stone,0,.32,0,5.05,.12,4.05);
  for(let sx of [-1,1])for(let sz of [-1,1]){
   let xx=sx*2.02,zz=sz*1.52;
   let foot=mesh(p,new T.CylinderGeometry(.23,.28,.23,12),rim);foot.position.set(xx,.49,zz);
   let post=mesh(p,new T.CylinderGeometry(.14,.17,2.42,16),wood);post.position.set(xx,1.75,zz);
   block(p,gold,xx,2.89,zz,.36,.12,.36);
   block(p,woodHi,xx,3.03,zz,.52,.17,.48);
  }
  // Interior screens and the open front veranda.
  block(p,wood,0,1.63,-1.32,3.8,2.35,.15);
  let glow=new T.MeshStandardMaterial({color:0xb69a65,emissive:0x684d24,emissiveIntensity:.18,roughness:.9});
  for(let i=0;i<5;i++){
   let x=(i-2)*.70;
   block(p,glow,x,1.68,-1.22,.57,1.77,.065);
   for(let j=-1;j<=1;j++)block(p,wood,x+j*.17,1.69,-1.16,.035,1.79,.045);
   for(let j=0;j<5;j++)block(p,wood,x,.99+j*.34,-1.15,.58,.035,.045);
  }
  for(let z of [-1.52,1.52])block(p,woodHi,0,2.99,z,4.55,.24,.24);
  for(let x of [-2.02,2.02])block(p,woodHi,x,2.99,0,.24,.24,3.3);
  roofTier(p,3.04,5.85,4.9,1.20);
  if(tiers>1){
   block(p,wood,0,4.12,0,2.45,.65,2.05);
   for(let x of [-1,0,1])block(p,gold,x,4.20,1.04,.06,.48,.05);
   roofTier(p,4.47,3.75,3.25,1.15);
   ball(p,gold,0,5.69,0,.13,.25,.13);
  }
  railing(p,.39,4.85,3.78);
  return p;
 }
 pavilion(0,.20,-8.25,1,2);
 // A smaller cliffside pavilion, linked by a narrow gallery.
 pavilion(-4.72,.11,-5.65,.48,1);
 for(let i=0;i<12;i++){
  let x=-1.25-i*.25,z=-5.5;
  block(root,i%2?'#879284':'#778779',x,.11,z,.28,.14,.92);
 }
 // The ceremonial gate on the stair axis.
 {
  let g=group(root,0,.38,-3.0);
  for(let x of [-1.13,1.13]){
   block(g,stone,x,.12,0,.42,.25,.42);
   let m=mesh(g,new T.CylinderGeometry(.105,.13,2.0,14),wood);m.position.set(x,1.18,0);
  }
  block(g,woodHi,0,2.05,0,2.85,.20,.22);
  block(g,gold,0,1.90,0,2.54,.055,.19);
  roofTier(g,2.17,3.35,1.05,.57);
 }
 function lantern(x,z,y=0){
  let g=group(root,x,y,z);
  block(g,stone,0,.08,0,.42,.16,.42);
  block(g,dark,0,.22,0,.26,.14,.26);
  block(g,ink,0,.55,0,.13,.60,.13);
  block(g,gold,0,.83,0,.32,.08,.32);
  let glow=new T.MeshStandardMaterial({color:0xe8c790,emissive:0xc38c43,emissiveIntensity:.55});
  block(g,glow,0,1.04,0,.25,.37,.25);
  for(let a of [-1,1])for(let b of [-1,1])block(g,wood,a*.14,1.05,b*.14,.035,.39,.035);
  block(g,jade,0,1.27,0,.43,.11,.43);ball(g,gold,0,1.36,0,.07,.10,.07);
 }
 for(let z of [-.5,-2.2,-4.4,-6.2])for(let s of [-1,1])lantern(s*1.43,z,.07+Math.max(0,-z)*.10);
 for(let s of [-1,1])lantern(s*2.15,MEDITATION_Z-.45,.08);
 // Wind-shaped pines along the cliff edges.
 let foliage=[];
 function pine(x,z,y,s,lean){
  let p=group(root,x,y,z);p.scale.setScalar(s);
  tapered(p,[[0,0,0],[lean*.3,.7,0],[lean,1.55,-.08],[lean*1.25,2.45,-.10]],.13,.038,'#665847');
  for(let j=0;j<5;j++){
   let a=j*2.4,r=.55+random()*.36,xx=lean*(.7+j*.12)+Math.cos(a)*r,zz=Math.sin(a)*r;
   let yy=1.35+j*.25;
   tapered(p,[[lean*.5,.8+j*.22,0],[xx*.62,yy-.14,zz*.6],[xx,yy,zz]],.065,.018,'#665847');
   foliage.push({p:[x+xx*s,y+yy*s,z+zz*s],s:[s*.68,s*.20,s*.54],c:j%2?'#557c61':'#426e55',r:[0,a,0]});
   foliage.push({p:[x+(xx+.10)*s,y+(yy+.12)*s,z+zz*s],s:[s*.43,s*.17,s*.39],c:'#729070',r:[0,a,0]});
  }
  foliage.push({p:[x+lean*1.25*s,y+2.48*s,z-.10*s],s:[s*.63,s*.22,s*.55],c:'#678969'});
 }
 [[-4.7,1.4,0,1.04,-.45],[4.8,.5,0,1.16,.40],[-4.4,-2.8,0,.95,-.35],
  [4.5,-3.7,0,1.0,.25],[-5.5,-1.0,0,.70,-.35],[5.5,-1.4,0,.72,.4],
  [-3.2,-7.3,.03,.74,-.25],[3.3,-8,.03,.83,.27],[-2.9,-10.6,.03,.9,-.3],[3.1,-10.3,.03,.88,.3],
  [-3.8,4.9,0,.65,-.2],[3.8,5.2,0,.62,.2]].forEach(a=>pine(...a));
 batch(root,new T.IcosahedronGeometry(1,2),foliage,{roughness:1});
 return root;
}
