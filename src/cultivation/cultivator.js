import * as T from 'three';
import {V,color,mesh,group,ball,block,line,tapered,rng} from './geometry.js';
import {MEDITATION_Z} from './sect.js';

export function cultivator(scene){
 let anchor=group(scene,0,.355,MEDITATION_Z);anchor.rotation.y=.25;
 const robe='#987047',deep='#65462f',light='#c2955c',lining='#e4cf9f',gold='#d6ad65',
  hair='#263b3c',strand='#405252',skin='#d8ae90',shadow='#9c7560';
 // Pleated fabric spreads over the crossed legs.
 function skirt(){
  let p=[],c=[],ix=[],N=160,R=28;
  let a=color(deep),b=color(robe);
  for(let j=0;j<=R;j++)for(let i=0;i<=N;i++){
   let t=j/R,theta=i/N*Math.PI*2,r=.18+t*.88,fold=Math.sin(theta*22+.4*t)*.035*t;
   let x=Math.sin(theta)*(r+fold),z=Math.cos(theta)*(r+fold)*.75;
   let y=.11+.30*Math.pow(1-t,1.7)+.036*Math.cos(theta*22+.4*t)*t;
   p.push(x,y,z);let col=a.clone().lerp(b,.55+.25*Math.cos(theta*22+.4*t));c.push(col.r,col.g,col.b);
   if(j<R&&i<N){let k=j*(N+1)+i;ix.push(k,k+1,k+N+1,k+1,k+N+2,k+N+1)}
  }
  let g=new T.BufferGeometry();g.setIndex(ix);g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.computeVertexNormals();
  mesh(anchor,g,new T.MeshStandardMaterial({vertexColors:true,roughness:.95,side:T.DoubleSide}));
  for(let radius of [1.01,1.045]){
   let pts=[];for(let i=0;i<100;i++){let a=i/100*Math.PI*2;pts.push([Math.sin(a)*radius,.115+.036*Math.cos(a*22+.4),Math.cos(a)*radius*.75])}
   line(anchor,pts,.008,gold,true,120);
  }
 }
 skirt();
 for(let side of [-1,1]){
  let knee=ball(anchor,robe,side*.52,.24,.03,.49,.22,.32);knee.rotation.y=side*.32;knee.rotation.z=side*.08;
  let shin=ball(anchor,deep,side*.20,.20,.40,.47,.15,.20);shin.rotation.y=side*.35;
  let foot=ball(anchor,lining,-side*.25,.19,.50,.23,.115,.13);foot.rotation.y=side*.22;
  let pts=[];
  for(let j=0;j<=10;j++){let t=j/10;pts.push([side*(.05+t*.79),.26+.12*Math.sin(t*Math.PI),.38-.21*t])}
  line(anchor,pts,.012,gold);
 }
 let upper=group(anchor,0,.42,0);
 // A continuous cross-collared robe, with a softly flared waist.
 {
  let rows=[[0,.32,.23],[.17,.33,.23],[.40,.39,.245],[.65,.46,.235],[.77,.39,.20],[.83,.20,.16]];
  let profile=new T.CatmullRomCurve3(rows.map(([y,x,z])=>V(x,y,z)),false,'catmullrom',.4);
  let pos=[],idx=[],N=64,R=36;
  for(let j=0;j<=R;j++)for(let i=0;i<=N;i++){
   let q=profile.getPoint(j/R),a=i/N*Math.PI*2,f=1+.018*Math.cos(12*a+j/R*2);
   pos.push(Math.sin(a)*q.x*f,q.y,Math.cos(a)*q.z*f);
   if(j<R&&i<N){let k=j*(N+1)+i;idx.push(k,k+1,k+N+1,k+1,k+N+2,k+N+1)}
  }
  let g=new T.BufferGeometry();g.setIndex(idx);g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.computeVertexNormals();
  mesh(upper,g,new T.MeshStandardMaterial({color:robe,roughness:.91,side:T.DoubleSide}));
 }
 // Layered lapels and fine embroidered edging.
 let left=[[-.19,.81,.12],[-.27,.70,.21],[-.13,.48,.255],[.08,.22,.25],[.17,.10,.23]];
 let right=[[.19,.81,.12],[.28,.70,.20],[.16,.51,.25],[-.06,.28,.26],[-.21,.10,.21]];
 line(upper,left,.052,lining);line(upper,right,.055,light);
 line(upper,left.map(([x,y,z])=>[x-.025,y,z+.041]),.010,gold);
 line(upper,right.map(([x,y,z])=>[x+.029,y,z+.044]),.010,gold);
 let sash=mesh(upper,new T.TorusGeometry(.32,.058,12,64),deep);
 sash.rotation.x=Math.PI/2;sash.scale.y=.74;sash.position.y=.10;
 let trim=mesh(upper,new T.TorusGeometry(.327,.011,8,64),gold);
 trim.rotation.x=Math.PI/2;trim.scale.y=.75;trim.position.y=.115;
 ball(upper,gold,0,.10,.244,.073,.068,.035);
 ball(upper,'#83afa1',0,.10,.272,.041,.041,.021);
 // Wide sleeves taper into hands resting on the knees.
 for(let side of [-1,1]){
  let shoulder=[side*.36,.68,.0],elbow=[side*.56,.36,.04],wrist=[side*.65,.10,.28];
  tapered(upper,[shoulder,[side*.50,.54,.01],elbow,wrist],.19,.125,robe);
  let cuff=ball(upper,light,side*.64,.115,.27,.146,.11,.15);
  cuff.rotation.z=side*.33;
  line(upper,[[side*.54,.12,.35],[side*.65,.08,.40],[side*.75,.12,.33]],.013,gold);
  let palm=ball(upper,skin,side*.67,.075,.42,.115,.062,.16);
  palm.rotation.y=side*.28;
  for(let j=0;j<4;j++){
   let x=side*(.59+j*.052);
   tapered(upper,[[x,.075,.45],[x+side*.015,.07,.53],[x+side*.022,.078,.58-j*.012]],.027,.016,skin);
  }
  tapered(upper,[[side*.59,.085,.42],[side*.55,.10,.47],[side*.57,.105,.51]],.038,.024,skin);
 }
 ball(upper,skin,0,.84,0,.14,.16,.14);
 let head=group(upper,0,1.16,.005);
 ball(head,skin,0,0,0,.222,.286,.213);
 ball(head,skin,0,-.013,.199,.047,.069,.062);
 // Closed eyes and brows are thin curved forms, following the face.
 function fz(x,y){return .213*Math.sqrt(Math.max(.05,1-(x/.222)**2-(y/.286)**2))+.009}
 for(let side of [-1,1]){
  let pts=[[.043,.005],[.076,-.008],[.112,-.008],[.153,.011]].map(([x,y])=>[side*x,y,fz(x,y)]);
  line(head,pts,.009,hair);
  line(head,[[side*.050,.070,fz(.050,.070)],[side*.09,.082,fz(.09,.082)],[side*.15,.069,fz(.15,.069)]],.011,strand);
 }
 line(head,[[-.047,-.099,fz(.047,-.099)],[0,-.106,fz(0,-.106)],[.047,-.099,fz(.047,-.099)]],.007,shadow);
 // Sculpted hair cap, with a swept hairline and a long fall behind the shoulders.
 {
  let p=[],idx=[],N=64,R=26;
  for(let j=0;j<=R;j++)for(let i=0;i<=N;i++){
   let a=i/N*Math.PI*2,front=Math.cos(a),limit=1.14+(.5-.5*front)*1.24;
   let t=j/R*limit;
   p.push(Math.sin(a)*Math.sin(t)*.229,Math.cos(t)*.298,Math.cos(a)*Math.sin(t)*.222-.009);
   if(j<R&&i<N){let k=j*(N+1)+i;idx.push(k,k+1,k+N+1,k+1,k+N+2,k+N+1)}
  }
  let g=new T.BufferGeometry();g.setIndex(idx);g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.computeVertexNormals();
  mesh(head,g,new T.MeshStandardMaterial({color:hair,roughness:.60,side:T.DoubleSide}));
 }
 let fall=ball(head,hair,0,-.25,-.19,.205,.42,.105);fall.rotation.x=-.12;
 for(let i=-4;i<=4;i++){
  let x=i*.040;
  tapered(head,[[x*.75,.13,-.16],[x,-.12,-.275],[x*1.08,-.39,-.26],[x*.8,-.61,-.19]],.031,.008,i%2?hair:strand);
 }
 ball(head,hair,0,.283,-.071,.123,.132,.12);
 let pin=mesh(head,new T.TorusGeometry(.104,.019,10,40),gold);pin.rotation.x=Math.PI/2;pin.position.set(0,.29,-.071);
 tapered(head,[[-.20,.31,-.073],[0,.33,-.073],[.22,.35,-.073]],.015,.012,gold);
 ball(head,'#88aa90',.22,.35,-.073,.039,.048,.039);
 for(let i=0;i<9;i++){
  let a=(i-4)*.20;
  line(head,[[Math.sin(a)*.20,.14,Math.cos(a)*.17-.01],[Math.sin(a)*.19,.22,Math.cos(a)*.12-.02],[Math.sin(a)*.09,.29,-.07]],.0035,strand);
 }
 // A ceremonial sword rests in its decorated scabbard behind the cultivator.
 {
  let relic=group(anchor,-.12,.98,-.31);
  relic.rotation.z=-.72;
  let sheath=mesh(relic,new T.CylinderGeometry(.075,.035,1.48,8),'#65432d');
  sheath.position.y=-.35;sheath.scale.z=.70;
  for(let y of [-1.06,-.77,.27,.39]){
   let band=mesh(relic,new T.CylinderGeometry(.082,.082,.046,12),gold);
   band.position.y=y;band.scale.z=.78;
  }
  ball(relic,gold,0,-1.11,0,.050,.082,.038);
  block(relic,gold,0,.46,0,.39,.058,.12);
  ball(relic,'#ad6336',0,.49,0,.09,.067,.075);
  let grip=mesh(relic,new T.CylinderGeometry(.047,.052,.33,12),'#744630');
  grip.position.y=.67;
  for(let j=0;j<6;j++){
   let wrap=mesh(relic,new T.TorusGeometry(.050,.009,6,20),gold);
   wrap.rotation.x=Math.PI/2;wrap.position.y=.53+j*.052;
  }
  ball(relic,gold,0,.86,0,.074,.085,.070);
  ball(relic,'#e39a48',0,.88,.040,.038,.044,.030);
 }
 // Breathing moves only the torso a little; the seated base remains still.
 let qi=group(anchor);
 let glow=new T.MeshBasicMaterial({color:0xffbd62,transparent:true,opacity:.4,depthWrite:false});
 let filaments=[];
 for(let k=0;k<3;k++){
  let pts=[];
  for(let i=0;i<=70;i++){
   let t=i/70,a=t*Math.PI*2*1.18+k*Math.PI*2/3,r=1.0+.16*Math.sin(t*Math.PI);
   pts.push([Math.cos(a)*r,.16+t*1.62,Math.sin(a)*r*.74]);
  }
  let m=line(qi,pts,.010,glow,false,84);m.castShadow=false;filaments.push(m);
 }
 let random=rng(930),count=150,particles=new T.InstancedMesh(new T.SphereGeometry(1,8,6),
  new T.MeshBasicMaterial({color:0xffbb65,transparent:true,opacity:.72,depthWrite:false}),count);
 qi.add(particles);
 let motes=Array.from({length:count},()=>({a:random()*Math.PI*2,h:random(),r:.85+random()*.62,s:.009+random()*.018}));
 let dummy=new T.Object3D();
 return (t,breath)=>{
  upper.position.y=.42+breath*.025;upper.scale.y=1+breath*.018;
  head.rotation.y=Math.sin(t*.7)*.018;head.rotation.z=Math.sin(t*.4)*.012;
  qi.rotation.y=t*.12;glow.opacity=.20+breath*.20;
  filaments.forEach(m=>{m.scale.set(1+breath*.08,1,1+breath*.08)});
  motes.forEach((m,i)=>{
   let h=(m.h+t*.055)%1,a=m.a+t*.24+h*2.2,r=m.r*(.88+breath*.12);
   dummy.position.set(Math.cos(a)*r,.13+h*1.9,Math.sin(a)*r*.78);
   let s=m.s*Math.sin(Math.PI*h);dummy.scale.setScalar(Math.max(.0001,s));dummy.updateMatrix();particles.setMatrixAt(i,dummy.matrix);
  });particles.instanceMatrix.needsUpdate=true;
 };
}
