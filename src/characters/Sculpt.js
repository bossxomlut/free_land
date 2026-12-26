import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {ball,mesh,group} from '../world/FloatingIsland.js';
export function tube(parent,color,points,radius){
 return mesh(parent,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),32,radius,10,false),color);
}
export function rounded(parent,color,x,y,z,w,h,d,r=.05){
 return mesh(parent,new RoundedBoxGeometry(w,h,d,4,r),color,x,y,z);
}
export function sculptBody(parent,config){
 const kind=config.id,geo=new T.SphereGeometry(1,128,80),p=geo.attributes.position;
 const base=new T.Color(config.body),warm=new T.Color('#EACAA2'),blue=new T.Color('#B7C9F0'),lav=new T.Color('#D8C5F0'),colors=[];
 const lobes=[];
 // Broad sculpted lobes blend into a single continuous volume.
 let n=kind==='mallow'?9:kind==='bobo'?24:13;
 for(let i=0;i<n;i++){
 let a=2*Math.PI*i/n+.08*Math.sin(i*4.3);
 lobes.push(new T.Vector3(Math.cos(a),Math.sin(a),-.12).normalize())
 }
 for(let i=0;i<p.count;i++){
 let v=new T.Vector3(p.getX(i),p.getY(i),p.getZ(i)).normalize(),b=0;
 for(let d of lobes){
 let dist=Math.max(0,1-v.dot(d));
 b+=Math.exp(-dist*(kind==='mallow'?14:kind==='bobo'?80:24))*(kind==='mallow'?.24:kind==='bobo'?.21:.15);
 }
 // The front stays calm so the eyes and expression remain readable.
 let f=1+b*(1-Math.max(0,v.z)*.92);
 p.setXYZ(i,v.x*.49*f,v.y*.435*f,v.z*.415*f);
 let c=base.clone();
 if(kind==='mallow'){c.lerp(blue,Math.max(0,-v.y)*.68);c.lerp(lav,Math.max(0,Math.sin(v.x*5+v.y*3)-.05)*.42)}
 else c.lerp(warm,Math.max(0,-v.y)*.26);
 colors.push(c.r,c.g,c.b);
 }
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
 let body=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.86,metalness:0}));
 body.position.y=.55;body.castShadow=true;body.receiveShadow=true;parent.add(body);
 let edge=new T.Mesh(geo,new T.MeshBasicMaterial({color:config.outlineColor||'#6B4E3D',side:T.BackSide}));
 edge.position.y=.55;edge.scale.setScalar(1.018);parent.add(edge);
 return body;
}
let blushMap;
export function blush(parent,x,y,z,color){
 if(!blushMap){
 let c=document.createElement('canvas');c.width=c.height=128;let ctx=c.getContext('2d'),g=ctx.createRadialGradient(64,64,3,64,64,62);
 g.addColorStop(0,'rgba(255,255,255,.9)');g.addColorStop(.5,'rgba(255,255,255,.52)');g.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=g;ctx.fillRect(0,0,128,128);blushMap=new T.CanvasTexture(c);
 }
 let m=new T.Mesh(new T.PlaneGeometry(.24,.14),new T.MeshBasicMaterial({color,map:blushMap,transparent:true,depthWrite:false,opacity:.8,side:T.DoubleSide}));
 m.position.set(x,y,z);m.rotation.y=x>0?.4:-.4;parent.add(m);
}
export function leaf(parent,color,side){
 let g=group(parent,side*.105,.20,0);g.rotation.z=-side*.5;
 let geo=new T.SphereGeometry(1,32,20),p=geo.attributes.position;
 for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);p.setXYZ(i,x*.078*(1-.38*y),y*.16,z*.035+Math.max(0,1-y*y)*.025)}
 geo.computeVertexNormals();mesh(g,geo,color);
 tube(g,'#65964E',[[0,-.13,.026],[0,0,.066],[0,.13,.025]],.008);
 return g;
}
export function ribbon(parent,color,x,y,z,tilt){
 let g=group(parent,x,y,z);g.rotation.z=tilt;
 // Rounded ribbon with a curved centerline.
 let geo=new T.PlaneGeometry(.15,.35,8,16),p=geo.attributes.position;
 for(let i=0;i<p.count;i++){let xx=p.getX(i),yy=p.getY(i);p.setXYZ(i,xx+Math.sin((yy+.17)*8)*.016,yy-.16,Math.cos(yy*8)*.035)}
 geo.computeVertexNormals();let m=mesh(g,geo,color);m.material.side=T.DoubleSide;
 for(let i=0;i<5;i++)tube(g,color,[[-.06+i*.03,-.32,.02],[-.06+i*.03,-.36,.02]],.009);
 return g;
}
let knitMap;
export function knit(material){
 if(!knitMap){
 let c=document.createElement('canvas');c.width=c.height=128;let ctx=c.getContext('2d');
 ctx.fillStyle='#ff8875';ctx.fillRect(0,0,128,128);
 for(let y=-16;y<144;y+=16)for(let x=-16;x<144;x+=16){
 ctx.lineCap='round';ctx.lineWidth=2.5;ctx.strokeStyle='#e76d60';
 ctx.beginPath();ctx.moveTo(x+2,y+2);ctx.quadraticCurveTo(x+3,y+9,x+8,y+14);ctx.quadraticCurveTo(x+13,y+9,x+14,y+2);ctx.stroke();
 ctx.lineWidth=1.2;ctx.strokeStyle='#ffb09a';ctx.beginPath();ctx.moveTo(x+4,y+3);ctx.lineTo(x+8,y+10);ctx.lineTo(x+12,y+3);ctx.stroke();
 }
 knitMap=new T.CanvasTexture(c);knitMap.colorSpace=T.SRGBColorSpace;knitMap.wrapS=knitMap.wrapT=T.RepeatWrapping;knitMap.repeat.set(12,2);
 }
 material.color.set(0xffffff);material.map=knitMap;material.roughness=1;
}
