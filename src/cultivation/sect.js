import * as T from 'three';
import {V,color,clamp,fbm,mesh,group,ball,block,line,tapered,rng,batch} from './geometry.js';

const stone='#66776e',rim='#9eaa95',dark='#42584f',jade='#376c67',roof='#426f69',
 wood='#84483c',woodHi='#ad6550',gold='#bca16c',ink='#394c49';
export const MEDITATION_Z=3.5;

export function sect(scene){
 let root=group(scene),random=rng(1691);
 // The mountain ridge, with exposed layers of dark stone.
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
 // A natural, flat-topped basalt outcrop supports the meditation scene.
 {
  const pos=[],colors=[],idx=[],N=96;
  const layers=[[.02,.334,'#697568'],[.52,.334,'#697568'],[.94,.334,'#697568'],
   [1,.30,'#59665c'],[1.035,.12,'#485950'],[1.10,-.04,'#526455']];
  layers.forEach(([r,y,hex],j)=>{
   for(let i=0;i<=N;i++){
    let a=i/N*Math.PI*2,edge=1+.035*Math.sin(7*a)+.025*Math.cos(11*a);
    let x=Math.cos(a)*2.18*r*edge,z=MEDITATION_Z+Math.sin(a)*2.18*r*edge;
    pos.push(x,y+(j>2?.018*Math.sin(a*13):0),z);
    let c=color(hex).multiplyScalar(.94+.09*fbm(x*2,z*2));colors.push(c.r,c.g,c.b);
    if(j<layers.length-1&&i<N){let k=j*(N+1)+i;idx.push(k,k+1,k+N+1,k+1,k+N+2,k+N+1)}
   }
  });
  let geo=new T.BufferGeometry();geo.setIndex(idx);
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
  mesh(root,geo,new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide}));
 }
 // Natural rock outcrops fill the northern ridge.
 let rocks=[],grass=[];
 for(let i=0;i<38;i++){
  let x=(random()-.5)*9,z=-12+random()*8.3;
  if((x/6.0)**2+((z+2.7)/10.4)**2>.88)continue;
  let r=.16+random()*.55;
  rocks.push({p:[x,r*.22-.02,z],s:[r,r*(.45+random()*.7),r*.85],
   c:random()<.5?'#647266':'#738071',r:[random()*.3,random()*6.28,random()*.2]});
 }
 batch(root,new T.DodecahedronGeometry(1,0),rocks,{flatShading:true});
 for(let i=0;i<650;i++){
  let x=(random()-.5)*12,z=-13+random()*20;
  if((x/6.0)**2+((z+2.7)/10.3)**2>.88||Math.hypot(x,z-MEDITATION_Z)<2.4)continue;
  let h=.07+random()*.19;
  grass.push({p:[x,h*.35-.02,z],s:[.025,h*.65,.025],
   c:random()<.5?'#758768':'#899474',r:[random()*.25,random()*6.28,random()*.25]});
 }
 batch(root,new T.ConeGeometry(1,1,4),grass);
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
