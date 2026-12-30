import * as T from 'three';

const smooth=t=>t*t*(3-2*t);
export const LAUNCH_DISTANCE=.9;

// Each stone can be grabbed only while resting at its home position.
export function stoneFlight(root,g,handle,angle,index){
 const home=new T.Vector3(Math.cos(angle)*1.55,.65+(index%3)*.24,Math.sin(angle)*1.55*.8);
 const start=new T.Vector3(),end=new T.Vector3(),point=new T.Vector3();
 let state='idle',started=0,initialAngle=angle,clock=0;
 const trailPositions=new Float32Array(24*3);
 const trailGeometry=new T.BufferGeometry();
 trailGeometry.setAttribute('position',new T.BufferAttribute(trailPositions,3));
 const trail=new T.Line(trailGeometry,new T.LineBasicMaterial({
  color:0xffb85e,transparent:true,opacity:.55,depthWrite:false,blending:T.AdditiveBlending
 }));
 trail.visible=false;trail.frustumCulled=false;root.add(trail);
 function snapshot(){
  start.copy(g.position).add(handle.position);
  handle.position.set(0,0,0);g.position.copy(start);
 }
 function goBack(){
  snapshot();state='return';started=clock;trail.visible=false;
 }
 function launch(){
  snapshot();initialAngle=Math.atan2(start.z/.8,start.x);
  state='out';started=clock;
 }
 function orbitPoint(a,r,y,out){
  return out.set(Math.cos(a)*r,y,Math.sin(a)*r*.8);
 }
 function update(t){
  clock=t;
  if(state==='idle'){
   if(!g.userData.hovered){
    g.position.copy(home);g.position.y+=.055*Math.sin(t*.8+angle);
    g.rotation.set(t*.13+angle,t*.10+angle,t*.09);
   }
   return;
  }
  if(state==='drag')return;
  const elapsed=t-started;
  if(state==='out'){
   const q=Math.min(1,elapsed/.8);
   orbitPoint(initialAngle,3.25,1.25+(index%3)*.18+Math.sin(initialAngle*2)*.18,end);
   g.position.copy(start).lerp(end,smooth(q));g.position.y+=Math.sin(q*Math.PI)*.35;
   if(q>=1){state='orbit';started=t}
  }else if(state==='orbit'){
   const q=Math.min(1,elapsed/6),a=initialAngle+q*Math.PI*6;
   orbitPoint(a,3.25,1.25+(index%3)*.18+Math.sin(a*2)*.18,g.position);
   if(q>=1){start.copy(g.position);state='return';started=t}
  }else if(state==='return'){
   const q=Math.min(1,elapsed/1.6);
   g.position.copy(start).lerp(home,smooth(q));
   g.position.y+=Math.sin(q*Math.PI)*.24;
   if(q>=1){state='idle';g.position.copy(home);trail.visible=false;return}
  }
  g.rotation.x+=.025;g.rotation.y+=.035;
  // Keep the trail in root coordinates, including any drag offset.
  const arr=trailGeometry.attributes.position.array;
  if(!trail.visible){
   point.copy(g.position).add(handle.position);
   for(let i=0;i<24;i++)point.toArray(arr,i*3);
   trail.visible=true;
  }else{
   arr.copyWithin(3,0,23*3);
   point.copy(g.position).add(handle.position).toArray(arr,0);
  }
  trailGeometry.attributes.position.needsUpdate=true;
 }
 return {
  update,
  reset:()=>{state='idle';handle.position.set(0,0,0);g.position.copy(home);trail.visible=false},
  canSelect:()=>state==='idle',
  startDrag:()=>{if(state==='idle'){state='drag';trail.visible=false}},
  drag:distance=>{
   if(state==='drag'&&distance>=LAUNCH_DISTANCE){launch();return true}
   return false;
  },
  endDrag:()=>{if(state==='drag')goBack()}
 };
}
