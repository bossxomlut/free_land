import * as T from 'three';
import {blush} from './Sculpt.js';
import {organicBody} from './OrganicBody.js';
import {ball,box,mesh,group,WALK_LIMIT} from '../world/FloatingIsland.js';
export class BasePuffball{
 constructor(parent,config){
 this.config=config;this.root=group(parent);this.root.scale.setScalar(1.2);this.root.rotation.y=.6;this.body=group(this.root);this.face=group(this.body);this.hat=group(this.body,0,.94,0);this.arms=[];this.state='wait';this.timer=2;this.phase=Math.random()*6;this.target=new T.Vector2();
 this.shadow=mesh(this.root,new T.CircleGeometry(.46,40),'#496b45',0,.025,0,{transparent:true,opacity:.22,depthWrite:false});this.shadow.rotation.x=-Math.PI/2;this.shadow.castShadow=false;
 organicBody(this.body,config);
 this.hitMesh=new T.Mesh(new T.SphereGeometry(.52,20,16),new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}));
 this.hitMesh.position.y=.55;this.root.add(this.hitMesh);
 this.face.position.set(0,.55,.38);
 this.eyes=[];
 for(let x of [-.16,.16]){
   let e=group(this.face,x,.025,0);
   ball(e,'#4B302B',0,0,0,.075,.092,.042);
   ball(e,config.id==='mallow'?'#7766A0':'#85503B',0,-.038,.034,.050,.046,.014);
   ball(e,'#FFFFFF',-.023,.046,.039,.023,.026,.014);
   ball(e,'#FFE8CD',.027,-.024,.049,.010,.012,.008);
   this.eyes.push(e);
 }
 for(let x of [-.31,.31])blush(this.face,x,-.075,-.012,'#F39491');
 let mouth=mesh(this.face,new T.TorusGeometry(.052,.011,10,28,Math.PI),'#77483F',0,-.095,.021);mouth.rotation.z=Math.PI;
 for(let x of [-1,1]){
   let arm=group(this.body,x*.45,.47,.015);
   let hand=ball(arm,config.body,x*.055,-.08,.025,.105,.18,.115);hand.rotation.z=x*.28;this.arms.push(arm);
   
   
 }
 this.feet=[];
 for(let side of [-1,1]){
 let foot=group(this.root,side*.19,.12,.045);
 ball(foot,config.body,0,0,.025,.13,.115,.19);
 this.feet.push(foot);
 }
 this.accessory();
 }
 accessory(){}
 go(x,z){this.target.set(T.MathUtils.clamp(x,-WALK_LIMIT,WALK_LIMIT),T.MathUtils.clamp(z,-WALK_LIMIT,WALK_LIMIT));this.state='wander'}
 setState(s){this.state=s;this.timer=s==='celebrate'?1.6:s==='sleep'?6:1+Math.random()*2}
 update(dt,t,emit,travel=null){
 let hop=0,squash=1;
 if(travel!==null){
 this.state=travel?'travel':'idle';
 }else{
 this.timer-=dt;
 if(this.state==='wait'&&this.timer<=0){if(Math.random()<.13)this.setState('sleep');else this.go((Math.random()-.5)*5.5,(Math.random()-.5)*5.5)}
 if(this.state==='sleep'&&this.timer<=0)this.setState('wait');
 if(this.state==='celebrate'&&this.timer<=0)this.setState('wait');
 if(this.state==='wander'){
 let dx=this.target.x-this.root.position.x,dz=this.target.y-this.root.position.z,d=Math.hypot(dx,dz);
 if(d<.035){this.setState('wait')}else{let v=Math.min(d,this.config.speed*dt);this.root.position.x+=dx/d*v;this.root.position.z+=dz/d*v;
 let yaw=Math.atan2(dx,dz),diff=Math.atan2(Math.sin(yaw-this.root.rotation.y),Math.cos(yaw-this.root.rotation.y));this.root.rotation.y+=diff*(1-Math.exp(-9*dt));
 hop=Math.abs(Math.sin(t*9+this.phase))*.16;squash=1+Math.sin(t*18)*.055}
 }else if(this.state==='celebrate'){hop=Math.abs(Math.sin(t*11))*.45;squash=1+Math.sin(t*22)*.09;if(Math.random()<dt*9)emit(this.root,'heart')}
 else if(this.state==='sleep'){squash=.72;if(Math.random()<dt*.9)emit(this.root,'sleep')}
 else squash=1+Math.sin(t*2.5+this.phase)*.025;
 }
 if(travel!==null){
 if(travel){hop=Math.abs(Math.sin(t*9+this.phase))*.13;squash=1+Math.sin(t*18+this.phase)*.045}
 else squash=1+Math.sin(t*2.5+this.phase)*.025;
 }
 this.body.position.y=hop;this.body.scale.set(1/Math.sqrt(squash),squash,1/Math.sqrt(squash));
 let blink=this.state==='sleep'?.16:((t+this.phase)%3.8<.13?.16:1);this.eyes.forEach(e=>e.scale.y=blink);
 this.arms.forEach((a,i)=>a.rotation.z=(i?1:-1)*(this.state==='celebrate'?1.9+Math.sin(t*13)*.4:Math.sin(t*8+this.phase)*.22));
 this.hat.rotation.z=(this.config.id==='bobo'?-.24:0)+Math.sin(t*5+this.phase)*.04;
 this.feet.forEach((foot,i)=>{
 let moving=travel===true||this.state==='wander';
 let step=moving?Math.sin(t*9+this.phase+i*Math.PI):0;
 foot.position.y=.12+Math.max(0,step)*.06;
 foot.position.z=.045+step*.075;
 foot.rotation.x=step*.25;
 });
 this.shadow.scale.setScalar(1-hop*.45);
 }
}
