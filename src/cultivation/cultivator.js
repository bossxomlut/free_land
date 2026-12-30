import * as T from 'three';
import {V,color,mesh,group,ball,block,line,tapered,rng} from './geometry.js';
import {MEDITATION_Z} from './sect.js';
import {greatswordTrail} from './greatsword-trail.js';
import {lavaBlade} from './lava-blade.js';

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
 let relic=group(anchor,-.12,1.23,-.33);
 let relicTip=group(relic,0,.83,0);
 let scabbard=group(anchor,-.12,1.23,-.33);scabbard.rotation.z=-1.0;
 {
  relic.rotation.z=-1.0;
  // Broad, flattened scabbard with bronze fittings.
  let sheath=mesh(scabbard,new T.CylinderGeometry(1,.68,1.98,4),'#65432d');
  sheath.position.y=-.59;sheath.scale.set(.25,1,.082);
  for(let y of [-1.53,-1.12,.25,.39]){
   let band=mesh(scabbard,new T.CylinderGeometry(1,1,.055,4),gold);
   band.position.y=y;band.scale.set(y< -1.4?.15:.26,1,.085);
  }
  ball(scabbard,gold,0,-1.58,0,.15,.065,.068);
  block(relic,gold,0,.46,0,.78,.075,.16);
  for(let side of [-1,1])ball(relic,gold,side*.38,.46,0,.07,.065,.08);
  ball(relic,'#ad6336',0,.49,0,.09,.067,.075);
  let grip=mesh(relic,new T.CylinderGeometry(.061,.065,.43,12),'#744630');
  grip.position.y=.71;
  for(let j=0;j<6;j++){
   let wrap=mesh(relic,new T.TorusGeometry(.064,.010,6,20),gold);
   wrap.rotation.x=Math.PI/2;wrap.position.y=.52+j*.072;
  }
  ball(relic,gold,0,.96,0,.095,.10,.085);
  ball(relic,'#e39a48',0,.98,.055,.05,.055,.035);
  var crystalBlade=lavaBlade(relic);
  crystalBlade.visible=false;
 }
 // The ornament floats around the seated figure when clicked.
 const restPosition=relic.position.clone(),restRotation=relic.quaternion.clone();
 const flightStart=new T.Vector3(),flightEnd=new T.Vector3(),direction=new T.Vector3();
 const flightRotation=new T.Quaternion(),upAxis=new T.Vector3(0,1,0);
 const drawAxis=upAxis.clone().applyQuaternion(restRotation).normalize();
 const clearPosition=restPosition.clone().addScaledVector(drawAxis,2.12);
 // The blade clears the scabbard before moving perpendicular to its axis.
 const sidePosition=clearPosition.clone().add(new T.Vector3(0,0,1.15));
 const swordTrail=greatswordTrail(anchor);
 let flightState='idle',flightStarted=0,flightClock=0;
 const ease=q=>q*q*(3-2*q),angle=.7;
 const orbitStart=new T.Vector3(Math.cos(angle)*2.15,1.18+Math.sin(angle*2)*.17,Math.sin(angle)*1.72);
 function tangent(a,out){return out.set(-Math.sin(a),Math.cos(a*2)*.12,Math.cos(a)*.8).normalize()}
 tangent(angle,direction);flightRotation.setFromUnitVectors(upAxis,direction);
 const orbitRotation=flightRotation.clone();
 function clickRelic(){
  if(flightState!=='idle')return;
  crystalBlade.visible=true;flightState='flying';flightStarted=flightClock;
 }
 function resetRelic(){
  swordTrail.reset();flightState='idle';crystalBlade.visible=false;
  relic.position.copy(restPosition);relic.quaternion.copy(restRotation);
 }
 function updateRelic(t){
  flightClock=t;
  if(flightState==='idle')return;
  const elapsed=t-flightStarted;
  // Straight draw, perpendicular glide, turn, three laps, and the reverse return.
  const draw=.65,side=.50,turn=.60,orbit=6;
  const p1=draw,p2=p1+side,p3=p2+turn,p4=p3+orbit,p5=p4+turn,p6=p5+side,p7=p6+draw;
  const progress=(a,b)=>ease(Math.max(0,Math.min(1,(elapsed-a)/(b-a))));
  if(elapsed<p1){
   relic.position.copy(restPosition).lerp(clearPosition,progress(0,p1));
   relic.quaternion.copy(restRotation);
  }else if(elapsed<p2){
   relic.position.copy(clearPosition).lerp(sidePosition,progress(p1,p2));
   relic.quaternion.copy(restRotation);
  }else if(elapsed<p3){
   let k=progress(p2,p3);
   relic.position.copy(sidePosition).lerp(orbitStart,k);
   relic.quaternion.copy(restRotation).slerp(orbitRotation,k);
  }else if(elapsed<p4){
   let a=angle+(elapsed-p3)/orbit*Math.PI*6;
   relic.position.set(Math.cos(a)*2.15,1.18+Math.sin(a*2)*.17,Math.sin(a)*1.72);
   relic.quaternion.setFromUnitVectors(upAxis,tangent(a,direction));
  }else if(elapsed<p5){
   let k=progress(p4,p5);
   relic.position.copy(orbitStart).lerp(sidePosition,k);
   relic.quaternion.copy(orbitRotation).slerp(restRotation,k);
  }else if(elapsed<p6){
   relic.position.copy(sidePosition).lerp(clearPosition,progress(p5,p6));
   relic.quaternion.copy(restRotation);
  }else if(elapsed<p7){
   relic.position.copy(clearPosition).lerp(restPosition,progress(p6,p7));
   relic.quaternion.copy(restRotation);
  }else resetRelic();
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
 const update=(t,breath)=>{
  updateRelic(t);
  swordTrail.update(t,relic,flightState!=='idle');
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
 return {anchor,update,relicTip,clickRelic,resetRelic,relicReady:()=>flightState==='idle'};
}
