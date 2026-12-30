import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {V,color,group,mesh,line,ball,rng} from './geometry.js';
import {mountains,clouds} from './mountains.js';
import {sect} from './sect.js';
import {batchStatic} from './batch-static.js';
import {cultivator} from './cultivator.js';
import {earthFire} from './earth-fire.js';
import {enableObjectDrag} from './drag.js';
import './style.css';

const host=document.querySelector('#cultivation'),scene=new T.Scene();
const sky=document.createElement('canvas');sky.width=8;sky.height=512;
const ctx=sky.getContext('2d'),gradient=ctx.createLinearGradient(0,0,0,512);
gradient.addColorStop(0,'#789fa9');gradient.addColorStop(.30,'#a6c8c9');
gradient.addColorStop(.58,'#d2dfd3');gradient.addColorStop(.80,'#ebd8b8');gradient.addColorStop(1,'#d7dcca');
ctx.fillStyle=gradient;ctx.fillRect(0,0,8,512);
scene.background=new T.CanvasTexture(sky);scene.background.colorSpace=T.SRGBColorSpace;
scene.fog=new T.FogExp2(0xc4d9d4,.023);
let renderer;
try{renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})}
catch{host.textContent='This scene requires WebGL.';throw Error('WebGL unavailable')}
renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.shadowMap.enabled=true;
renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
host.append(renderer.domElement);
let camera=new T.PerspectiveCamera(42,1,.1,160);
camera.position.set(5.4,5.8,13);
let controls=new OrbitControls(camera,renderer.domElement);
controls.target.set(0,1.45,-1.6);controls.enableDamping=true;controls.enablePan=false;
controls.minDistance=10;controls.maxDistance=25;controls.minPolarAngle=.50;controls.maxPolarAngle=1.40;
controls.minAzimuthAngle=-.45;controls.maxAzimuthAngle=.78;controls.update();
scene.add(new T.HemisphereLight(0xe1efe6,0xb2c7c3,1.75));
let sun=new T.DirectionalLight(0xffdfaa,3.1);sun.position.set(-9,17,-11);sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-13,right:13,top:13,bottom:-13,near:1,far:55});
sun.shadow.normalBias=.028;sun.shadow.bias=-.00025;scene.add(sun);
let fill=new T.DirectionalLight(0xd5e9f1,1.1);fill.position.set(8,9,14);scene.add(fill);
let rim=new T.DirectionalLight(0xf5c587,.7);rim.position.set(-8,4,5);scene.add(rim);
// A warm sun hangs above the distant peaks.
{
 let forward=controls.target.clone().sub(camera.position).normalize();
 let right=new T.Vector3().crossVectors(forward,camera.up).normalize(),up=new T.Vector3().crossVectors(right,forward).normalize();
 let center=camera.position.clone().addScaledVector(forward,75).addScaledVector(right,17).addScaledVector(up,7);
 let sunGroup=group(scene,center.x,center.y,center.z);sunGroup.quaternion.setFromRotationMatrix(new T.Matrix4().lookAt(camera.position,center,camera.up));
 let disk=mesh(sunGroup,new T.CircleGeometry(2.0,80),new T.MeshBasicMaterial({color:0xf5d8a2,fog:false,side:T.DoubleSide}));
 disk.castShadow=false;
 let glowCanvas=document.createElement('canvas');glowCanvas.width=glowCanvas.height=256;
 let c=glowCanvas.getContext('2d'),g=c.createRadialGradient(128,128,15,128,128,128);
 g.addColorStop(0,'rgba(255,224,162,.65)');g.addColorStop(.30,'rgba(255,218,160,.32)');g.addColorStop(1,'rgba(255,218,160,0)');
 c.fillStyle=g;c.fillRect(0,0,256,256);
 let glow=mesh(sunGroup,new T.PlaneGeometry(13,13),new T.MeshBasicMaterial({map:new T.CanvasTexture(glowCanvas),transparent:true,depthWrite:false,fog:false,side:T.DoubleSide}));
 glow.position.z=-.04;glow.castShadow=false;
 let ring=mesh(sunGroup,new T.RingGeometry(2.30,2.33,90),new T.MeshBasicMaterial({color:0xf1d5a0,transparent:true,opacity:.5,fog:false,side:T.DoubleSide}));
 ring.castShadow=false;
}
mountains(scene);
const updateClouds=clouds(scene);
batchStatic(sect(scene));
const hero=cultivator(scene),earth=earthFire(scene);
enableObjectDrag(renderer.domElement,camera,controls,scene,[
 {pick:hero.relicTip,kind:'relic',canSelect:hero.relicReady,onClick:hero.clickRelic,reset:hero.resetRelic},
 ...earth.stones.map(({g,handle,flight})=>({pick:g,move:handle,kind:'rock',flight}))
]);
const updateHero=hero.update,updateEarthFire=earth.update;
// A few distant cranes, gliding through the valley.
const cranes=[],random=rng(19);
for(let i=0;i<7;i++){
 let g=group(scene,-9+i*.85,3.8+random()*1.2,-14-random()*4),wings=[];
 for(let s of [-1,1]){
  let w=group(g,s*.06,0,0);
  line(w,[[0,0,0],[s*.23,.09,-.03],[s*.50,.035,-.16]],.028,'#d5d8c6',false,12);
  wings.push(w);
 }
 ball(g,'#d3d5c5',0,0,0,.09,.062,.23);
 line(g,[[0,.015,.13],[0,.04,.27],[0,.04,.34]],.018,'#b4c1ae',false,10);
 cranes.push({g,wings,x:g.position.x,y:g.position.y,phase:random()*6.28});
}
function resize(){
 let w=host.clientWidth,h=host.clientHeight;camera.aspect=w/h;
 // Keep the temple and the seated figure in frame on narrow screens.
 camera.fov=camera.aspect<.85?54:42;camera.updateProjectionMatrix();renderer.setSize(w,h);
}
new ResizeObserver(resize).observe(host);resize();
const clock=new T.Clock(),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let phase=document.querySelector('#phase'),lastPhase='';
function frame(){
 let t=clock.getElapsedTime(),a=reduced?0:t;
 // Four seconds in, a brief hold, then a six-second exhale.
 let cycle=a%12,breath,label;
 if(cycle<4){let q=cycle/4;breath=.5-.5*Math.cos(Math.PI*q);label='Inhale'}
 else if(cycle<6){breath=1;label='Hold'}
 else{let q=(cycle-6)/6;breath=.5+.5*Math.cos(Math.PI*q);label='Exhale'}
 if(label!==lastPhase){phase.textContent=label;lastPhase=label}
 document.querySelector('.breath-dot').style.transform='scale('+(0.75+breath*.55)+')';
 updateHero(a,breath);updateEarthFire(a,breath);updateClouds(a);
 cranes.forEach(({g,wings,x,y,phase})=>{
  g.position.x=x+Math.sin(a*.12+phase)*1.3;g.position.y=y+Math.sin(a*.22+phase)*.12;
  wings.forEach((w,i)=>{w.rotation.z=(i?1:-1)*Math.sin(a*1.2+phase)*.16});
 });
 controls.update();renderer.render(scene,camera);requestAnimationFrame(frame);
}
frame();
