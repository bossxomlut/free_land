import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {makeLandscape} from './landscape.js';
import {makePets} from './pets.js';
import {createCharacter} from '../characters/factory.js';
import specs from '../config/seed-specs.json';
import './style.css';

const host=document.querySelector('#garden');
const scene=new T.Scene();
const sky=document.createElement('canvas');sky.width=512;sky.height=512;
const ctx=sky.getContext('2d'),bg=ctx.createRadialGradient(245,210,12,256,256,380);
bg.addColorStop(0,'#f6f3e5');bg.addColorStop(.52,'#e4eee5');bg.addColorStop(1,'#cbdedc');
ctx.fillStyle=bg;ctx.fillRect(0,0,512,512);
scene.background=new T.CanvasTexture(sky);scene.background.colorSpace=T.SRGBColorSpace;
let renderer;
try{renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})}
catch{host.textContent='This garden requires WebGL to display.';throw Error('WebGL unavailable')}
renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.02;
host.append(renderer.domElement);
const camera=new T.OrthographicCamera(-10,10,7,-7,.1,100);
camera.position.set(10,12,17);
const controls=new OrbitControls(camera,renderer.domElement);
controls.target.set(0,.45,0);controls.enableDamping=true;controls.enablePan=false;
controls.minZoom=.72;controls.maxZoom=3.2;controls.minPolarAngle=.35;controls.maxPolarAngle=Math.PI*.47;
controls.update();
scene.add(new T.HemisphereLight(0xfff5e5,0xd5e5e2,1.65));
const sun=new T.DirectionalLight(0xffe5bc,2.8);
sun.position.set(4,11,7);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{left:-12,right:12,top:11,bottom:-11,near:1,far:36});
sun.shadow.normalBias=.035;sun.shadow.bias=-.0002;sun.shadow.radius=3;scene.add(sun);
const fill=new T.DirectionalLight(0xd9e8ff,.8);fill.position.set(-7,6,-7);scene.add(fill);

const landscape=makeLandscape(scene);
const updatePets=makePets(scene,landscape.ground);
// Soft contact shadow beneath the floating garden.
const shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=256;
const sh=shadowCanvas.getContext('2d'),gradient=sh.createRadialGradient(128,128,28,128,128,125);
gradient.addColorStop(0,'rgba(61,82,68,.19)');gradient.addColorStop(.62,'rgba(61,82,68,.10)');gradient.addColorStop(1,'rgba(61,82,68,0)');
sh.fillStyle=gradient;sh.fillRect(0,0,256,256);
let shadow=new T.Mesh(new T.PlaneGeometry(20,16),new T.MeshBasicMaterial({map:new T.CanvasTexture(shadowCanvas),transparent:true,depthWrite:false}));
shadow.rotation.x=-Math.PI/2;shadow.position.y=-1.04;scene.add(shadow);

// The three friends follow a gentle closed walk around the lawn.
const trail=new T.CatmullRomCurve3([
 [-1.4,0,4.1],[-.3,0,3.3],[-.1,0,2.2],[-.8,0,1.3],[-2.3,0,1.5],[-2.4,0,2.8]
].map(p=>new T.Vector3(...p)),true,'catmullrom',.4);
const friends=specs.map((spec,i)=>{
 let model=createCharacter(scene,spec);model.root.scale.setScalar(.65);
 return {model,offset:i/3};
});

let seed=802;
const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const butterflies=[];
for(let i=0;i<4;i++){
 let group=new T.Group();scene.add(group);
 let wings=[];
 for(let side of [-1,1]){
  let pivot=new T.Group();group.add(pivot);wings.push(pivot);
  let wing=new T.Mesh(new T.SphereGeometry(1,12,8),new T.MeshStandardMaterial({color:i%2?0xf4d194:0xd5b9e7,roughness:.7}));
  wing.scale.set(.13,.023,.19);wing.position.x=side*.115;wing.rotation.y=side*.45;pivot.add(wing);
  pivot.userData.side=side;
 }
 let body=new T.Mesh(new T.SphereGeometry(1,10,8),new T.MeshStandardMaterial({color:0x705847}));
 body.scale.set(.025,.028,.13);group.add(body);
 butterflies.push({group,wings,phase:rand()*6.28,x:-4+rand()*8,z:-3+rand()*6});
}
const petals=[];
for(let i=0;i<58;i++)petals.push({phase:rand(),x:(rand()-.5)*4,z:(rand()-.5)*3,s:.7+rand()*.7});
const petalMesh=new T.InstancedMesh(new T.SphereGeometry(1,7,5),new T.MeshStandardMaterial({color:0xf3bdc8,roughness:.9}),petals.length);
scene.add(petalMesh);
const dummy=new T.Object3D();
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
function resize(){
 let w=host.clientWidth,h=host.clientHeight,aspect=w/h;
 let height=Math.max(12.8,19/aspect);
 camera.left=-height*aspect/2;camera.right=height*aspect/2;camera.top=height/2;camera.bottom=-height/2;camera.updateProjectionMatrix();
 renderer.setSize(w,h);
}
new ResizeObserver(resize).observe(host);resize();
const clock=new T.Clock();
function frame(){
 let dt=Math.min(.05,clock.getDelta()),t=clock.elapsedTime,anim=reduced?0:t;
 updatePets(anim,reduced);
 for(let {model,offset} of friends){
  let u=(offset+anim*.018)%1,p=trail.getPointAt(u),d=trail.getTangentAt(u);
  model.root.position.set(p.x,landscape.ground(p.x,p.z)+.075,p.z);
  model.root.rotation.y=Math.atan2(d.x,d.z);model.update(dt,anim,()=>{},!reduced);
 }
 for(let [m,phase] of landscape.ripples){
  let s=.11+.035*Math.sin(anim*.7+phase);m.scale.set(s,s,1);
  m.material.opacity=.25+.10*Math.cos(anim*.7+phase);
 }
 butterflies.forEach(({group,wings,phase,x,z})=>{
  group.position.set(x+Math.sin(anim*.75+phase)*.7,1.05+Math.sin(anim*1.6+phase)*.22,z+Math.cos(anim*.65+phase)*.65);
  group.rotation.y=anim*.7+phase;
  wings.forEach(w=>w.rotation.z=w.userData.side*(.3+.6*Math.sin(anim*11+phase)));
 });
 petals.forEach((p,i)=>{
  let u=(p.phase+anim*.045*p.s)%1;
  dummy.position.set(-3.65+p.x+u*.9+Math.sin(u*9+p.phase*20)*.22,3.5-u*3.5,-2.35+p.z+Math.cos(u*7+p.phase*10)*.17);
  dummy.rotation.set(anim*.7+p.phase*8,anim*.4+p.phase*5,u*6);
  dummy.scale.set(.035*p.s,.012*p.s,.054*p.s);dummy.updateMatrix();petalMesh.setMatrixAt(i,dummy.matrix);
 });petalMesh.instanceMatrix.needsUpdate=true;
 controls.update();renderer.render(scene,camera);requestAnimationFrame(frame);
}
frame();
