import * as T from 'three';
import {MEDITATION_Z} from './sect.js';

// Screen-space handles keep small, moving objects easy to grab.
export function enableObjectDrag(canvas,camera,controls,scene,items){
 const ray=new T.Raycaster(),pointer=new T.Vector2(),plane=new T.Plane();
 const current=new T.Vector3(),previous=new T.Vector3(),delta=new T.Vector3();
 const a=new T.Vector3(),b=new T.Vector3(),world=new T.Vector3(),visible=new T.Vector3();
 const marker=new T.Mesh(new T.RingGeometry(.91,1,48),
  new T.MeshBasicMaterial({color:0xffcf83,transparent:true,opacity:.8,side:T.DoubleSide,depthWrite:false}));
 marker.rotation.x=-Math.PI/2;marker.visible=false;scene.add(marker);
 const badge=document.createElement('div');
 badge.className='object-handle';badge.hidden=true;document.body.append(badge);
 const initial=items.filter(item=>item.move).map(item=>({object:item.move,position:item.move.position.clone()}));
 let active=null,hover=null,pending=null,raf=0;
 const reset=document.querySelector('#reset-layout');
 if(reset)reset.addEventListener('click',()=>{
  if(active)return;
  initial.forEach(({object,position})=>object.position.copy(position));
  items.forEach(item=>{item.flight?.reset();item.reset?.()});
  setHover(null);canvas.style.cursor='auto';
 });
 function ground(x,z){return Math.hypot(x,z-MEDITATION_Z)<2.22?.34:.02}
 function setRay(e){
  const r=canvas.getBoundingClientRect();
  pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);
  ray.setFromCamera(pointer,camera);
 }
 function project(obj,height,rect,out){
  obj.getWorldPosition(out);out.y+=height;
  const depth=-a.copy(out).applyMatrix4(camera.matrixWorldInverse).z;
  if(depth<=0)return null;
  out.project(camera);
  return {x:rect.left+(out.x+1)*rect.width/2,y:rect.top+(1-out.y)*rect.height/2,depth};
 }
 function select(e){
  const rect=canvas.getBoundingClientRect(),touch=e.pointerType==='touch';
  let best=null,bestScore=Infinity;
  for(const item of items){
   if(item.flight&&!item.flight.canSelect())continue;
   if(item.canSelect&&!item.canSelect())continue;
   // A lantern uses a vertical capsule. A rock uses a circular target.
   const lo=project(item.pick,item.kind==='lantern'?.22:0,rect,b);
   if(!lo)continue;
   const hi=item.kind==='lantern'?project(item.pick,1.18,rect,b):lo;
   if(!hi)continue;
   const dx=hi.x-lo.x,dy=hi.y-lo.y,den=dx*dx+dy*dy;
   const t=den?Math.max(0,Math.min(1,((e.clientX-lo.x)*dx+(e.clientY-lo.y)*dy)/den)):0;
   const dist=Math.hypot(e.clientX-lo.x-t*dx,e.clientY-lo.y-t*dy);
   const physical=rect.height/(2*Math.tan(T.MathUtils.degToRad(camera.fov/2))*lo.depth)
     *(item.kind==='lantern'?.20:.23);
   const radius=Math.max(touch?32:19,physical+5);
   const score=dist/radius-(item===hover?.16:0)+lo.depth*.001;
   if(dist<=radius*(item===hover?1.22:1)&&score<bestScore){best=item;bestScore=score}
  }
  return best;
 }
 function setHover(item){
  if(hover!==item){
   if(hover?.kind==='rock')hover.pick.userData.hovered=false;
   hover=item;
   if(hover?.kind==='rock')hover.pick.userData.hovered=true;
  }
  canvas.style.cursor=active?'grabbing':hover?'grab':'auto';
  if(!item){marker.visible=false;badge.hidden=true;return}
  if(item.kind==='relic'){
   marker.visible=false;
   const p=project(item.pick,0,canvas.getBoundingClientRect(),b);
   badge.hidden=!p;
   if(p){badge.textContent='Click to release';badge.style.left=p.x+'px';badge.style.top=p.y+'px'}
   canvas.style.cursor='pointer';return;
  }
  item.pick.getWorldPosition(world);
  marker.position.set(world.x,ground(world.x,world.z)+.045,world.z);
  marker.scale.setScalar(item.kind==='rock'?.28:.34);marker.visible=true;
  const rect=canvas.getBoundingClientRect(),p=project(item.pick,item.kind==='lantern'?1.25:.28,rect,b);
  badge.hidden=!p;
  if(p){badge.textContent=item.kind==='rock'?'Floating stone':'Lantern';
   badge.style.left=p.x+'px';badge.style.top=p.y+'px'}
 }
 function processHover(){
  raf=0;if(!active&&pending){setHover(select(pending));pending=null}
 }
 function move(e){
  if(!active){
   if(e.pointerType==='touch')return;
   pending={clientX:e.clientX,clientY:e.clientY,pointerType:e.pointerType};
   if(!raf)raf=requestAnimationFrame(processHover);
   return;
  }
  if(e.pointerId!==active.id)return;
  setRay(e);
  if(!ray.ray.intersectPlane(plane,current))return;
  delta.copy(current).sub(previous);delta.y=0;
  const obj=active.item.move;
  obj.getWorldPosition(world);active.item.pick.getWorldPosition(visible);
  let nx=visible.x+delta.x,nz=visible.z+delta.z;
  const distance=Math.hypot(nx/5.7,(nz+2.7)/9.7);
  if(distance>1){nx/=distance;nz=-2.7+(nz+2.7)/distance}
  delta.set(nx-visible.x,0,nz-visible.z);
  if(active.item.kind==='lantern')delta.y=ground(nx,nz)+.025-world.y;
  const parent=obj.parent;
  if(parent){
   const from=parent.worldToLocal(world.clone()),to=parent.worldToLocal(world.clone().add(delta));
   obj.position.add(to.sub(from));
  }else obj.position.add(delta);
  previous.copy(current);
  const pullDistance=Math.hypot(obj.position.x-active.startX,obj.position.z-active.startZ);
  if(active.item.flight?.drag(pullDistance)){
   finish(false);return;
  }
  setHover(active.item);
 }
 function down(e){
  if(e.button!==0||active)return;
  pending=null;
  const item=select(e);
  if(!item){setHover(null);return}
  if(item.onClick){
   item.onClick();setHover(null);e.preventDefault();e.stopImmediatePropagation();return;
  }
  setRay(e);item.pick.getWorldPosition(world);
  plane.setFromNormalAndCoplanarPoint(new T.Vector3(0,1,0),world);
  if(!ray.ray.intersectPlane(plane,previous))return;
  active={item,id:e.pointerId,startX:item.move.position.x,startZ:item.move.position.z};
  item.flight?.startDrag();controls.enabled=false;
  canvas.setPointerCapture(e.pointerId);setHover(item);
  e.preventDefault();e.stopImmediatePropagation();
 }
 function finish(ended=true){
  if(!active)return;
  const {item,id}=active;active=null;controls.enabled=true;
  if(ended)item.flight?.endDrag();
  if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);
  setHover(null);
 }
 function up(e){
  if(!active||e.pointerId!==active.id)return;
  finish();e.stopImmediatePropagation();
 }
 canvas.addEventListener('pointerdown',down,true);
 canvas.addEventListener('pointermove',move,true);
 canvas.addEventListener('pointerup',up,true);
 canvas.addEventListener('pointercancel',up,true);
 canvas.addEventListener('lostpointercapture',up,true);
 canvas.addEventListener('pointerleave',()=>{if(!active){pending=null;setHover(null)}});
}
