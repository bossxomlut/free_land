import {BasePuffball} from './BasePuffball.js';
import {ball,mesh,group} from '../world/FloatingIsland.js';
import {tube,leaf,ribbon,knit} from './Sculpt.js';
import * as T from 'three';
export class PomPom extends BasePuffball{
 accessory(){
 tube(this.hat,'#6DA45A',[[0,0,0],[-.015,.11,0],[.01,.22,0]],.026);
 leaf(this.hat,'#88C070',-1);leaf(this.hat,'#88C070',1);
 let scarf=mesh(this.body,new T.TorusGeometry(.405,.071,16,64),'#FF7A6B',0,.29,0);
 scarf.rotation.x=Math.PI/2;scarf.scale.y=.89;knit(scarf.material);
 // Fine knitted seams around the scarf.
 for(let y of [.25,.33]){let seam=mesh(this.body,new T.TorusGeometry(.42,.008,8,64),'#E7695D',0,y,0);seam.rotation.x=Math.PI/2;seam.scale.y=.89}
 ball(this.body,'#F28B75',.16,.29,.365,.105,.085,.075);
 ribbon(this.body,'#FF7A6B',.18,.29,.425,.15);
 ribbon(this.body,'#F77A68',.26,.28,.415,.35);
 }
}
