import * as T from 'three';
import {createCharacter,removeCharacter} from './factory.js';
let renderer,scene,camera,queue=Promise.resolve();
const cache=new Map();
function setup(){
 if(renderer)return;
 renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
 renderer.setSize(128,128);renderer.setClearColor(0xeee5d8,1);
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.3;
 scene=new T.Scene();camera=new T.PerspectiveCamera(35,1,.1,50);
 camera.position.set(2.1,1.5,3.5);camera.lookAt(0,.68,0);
 scene.add(new T.HemisphereLight(0xfff8ed,0xe2d5c7,2.4));
 let light=new T.DirectionalLight(0xfff2de,2);light.position.set(3,5,4);scene.add(light);
}
export function thumbnail(spec,canvas){
 const key=JSON.stringify(spec);
 queue=queue.catch(()=>{}).then(async()=>{
 if(!cache.has(key)){
 setup();let p=createCharacter(scene,spec);
 await p.body.userData.sculptReady;
 renderer.render(scene,camera);
 let copy=document.createElement('canvas');copy.width=copy.height=128;copy.getContext('2d').drawImage(renderer.domElement,0,0);
 cache.set(key,copy);removeCharacter(p);
 }
 canvas.getContext('2d').drawImage(cache.get(key),0,0,canvas.width,canvas.height);
 });
}
