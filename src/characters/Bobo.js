import {BasePuffball} from './BasePuffball.js';
import {ball,mesh} from '../world/FloatingIsland.js';
import {tube} from './Sculpt.js';
import * as T from 'three';
export class Bobo extends BasePuffball{
 accessory(){
 this.hat.rotation.z=-.24;
 // A taller soft beanie with diagonal knit stripes.
 let geo=new T.SphereGeometry(1,64,32,0,Math.PI*2,0,Math.PI/2);
 let canvas=document.createElement('canvas');canvas.width=canvas.height=256;
 let ctx=canvas.getContext('2d');ctx.fillStyle='#E58B7D';ctx.fillRect(0,0,256,256);
 for(let x=-256;x<512;x+=64){
 ctx.fillStyle='#9EC9AE';ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+25,0);ctx.lineTo(x-103,256);ctx.lineTo(x-128,256);ctx.closePath();ctx.fill();
 ctx.fillStyle='#F8F3E8';ctx.beginPath();ctx.moveTo(x+27,0);ctx.lineTo(x+33,0);ctx.lineTo(x-95,256);ctx.lineTo(x-101,256);ctx.closePath();ctx.fill();
 }
 let map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
 let cap=new T.Mesh(geo,new T.MeshStandardMaterial({map,roughness:.95,side:T.DoubleSide}));cap.scale.set(.34,.30,.31);this.hat.add(cap);cap.castShadow=true;
 let cuff=mesh(this.hat,new T.TorusGeometry(.305,.048,12,48),'#E58B7D',0,.015,0);cuff.rotation.x=Math.PI/2;
 ball(this.hat,'#F8F3E8',0,.31,0,.076);
 for(let x of [-.16,.16]){
 let rim=mesh(this.face,new T.TorusGeometry(.119,.022,12,40),'#7BC49C',x,.025,.075);
 rim.rotation.y=x>0?.13:-.13;
 }
 tube(this.face,'#7BC49C',[[-.045,.04,.075],[0,.061,.084],[.045,.04,.075]],.018);
 }
}
