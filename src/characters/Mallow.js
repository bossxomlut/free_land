import {BasePuffball} from './BasePuffball.js';
import {ball,mesh,group} from '../world/FloatingIsland.js';
import {tube,rounded} from './Sculpt.js';
import * as T from 'three';
export class Mallow extends BasePuffball{
 accessory(){
 let shape=new T.Shape();
 for(let i=0;i<10;i++){let a=Math.PI/2+i*Math.PI/5,r=i%2?.105:.225;let x=Math.cos(a)*r,y=Math.sin(a)*r;i?shape.lineTo(x,y):shape.moveTo(x,y)}shape.closePath();
 let star=mesh(this.hat,new T.ExtrudeGeometry(shape,{depth:.08,bevelEnabled:true,bevelSize:.036,bevelThickness:.036,bevelSegments:4}),'#F7C948',0,.13,0);
 star.material.emissive.set('#F7C948');star.material.emissiveIntensity=.12;
 tube(this.body,'#D6A64B',[[-.43,.49,.15],[-.28,.43,.34],[0,.34,.40],[.28,.27,.32],[.39,.28,.20]],.035);
 let bag=group(this.body,.35,.27,.27);bag.rotation.y=.35;bag.rotation.z=-.12;
 rounded(bag,'#E0B354',0,0,0,.25,.23,.15,.055);
 rounded(bag,'#F1CA70',0,.055,.065,.24,.13,.055,.04);
 ball(bag,'#BD8B3A',0,.005,.102,.027,.027,.016);
 }
}
