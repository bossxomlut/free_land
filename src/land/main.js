import * as T from 'three';
import {getLand,placeTiles,subscribeLand,backendReady} from '../backend/worldBackend.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {worldTree} from './WorldTree.js';
import {treeGrowth} from './Growth.js';
import {INITIAL_AREA} from './initialLand.mjs';
import {terrainAt,offsets,rules} from './evolution.mjs';
import {makeSurface} from './TerrainSurface.js';
import {addScenery} from './Scenery.js';
import {gardenDetails,inGarden} from './Garden.js';
import {islandCliffs} from './IslandCliffs.js';
import {sampleTerrain} from './relief.mjs';
import {residentWorld} from './residents.js';
import types from './terrain-types.json';
import {mountTerrainPicker} from './terrainPicker.js';
import './style.css';
import './terrain-picker.css';
const app=document.querySelector('#land-app');
app.innerHTML=`<div id="canvas"></div>
<div class="status"><span class="emblem">✦</span><span><b>World Land</b><small id="connection">Connecting</small></span><span class="divider"></span><span id="count">1 tile · ∞</span></div>
<div class="tree-status" id="tree-status"></div>
<div class="view-tools"><button id="residents-focus" title="Follow residents" aria-label="Follow residents">♧ <span id="resident-count">0</span></button><button id="fit" title="Fit entire land" aria-label="Fit entire land">⛶</button><button id="terrain-info" title="Terrain evolution rules" aria-label="Terrain evolution rules">ⓘ</button></div>
<div class="build-bar">
 <button id="current-terrain" type="button" aria-label="Selected terrain, open library"></button>
 <span class="dock-divider"></span><div class="quick-section"><small>Quick select</small><div id="quick-terrain"></div></div>
 <button id="open-palette" type="button" title="Open terrain library (B)"><span>▦</span> Library</button>
 <span class="dock-divider"></span><div class="mode-tools"><button id="brush" class="active" title="Drag to paint a path">Brush</button><button id="span" title="Drag to fill a rectangle">Area</button></div>
</div>
<div id="message" role="status"></div><div id="terrain-tip"></div>

<dialog id="palette-dialog">
 <div class="picker-head"><div><small>WORLD LAND</small><h2>Terrain Library</h2></div><button id="close-palette" aria-label="Close library">✕</button></div>
 <input id="terrain-search" type="search" placeholder="Search names or terrain types…" aria-label="Search terrain">
 <div class="picker-tabs"><button data-picker-tab="all">All</button><button data-picker-tab="recent">Recent</button><button data-picker-tab="pins">Pinned</button></div>
 <div id="picker-categories" class="picker-categories"></div>
 <div id="palette-result" class="picker-result"></div><div id="palette-list"></div>
 <div class="picker-foot">Select terrain and drag on the land · ★ to pin · B to open the library</div>
</dialog>
<dialog id="rules-dialog"><div class="rules-head"><b>Terrain Evolution</b><button id="close-rules">✕</button></div><p>Each tile checks its 8 neighbors. New levels unlock with 3, 5, or 8 matching tiles.</p><div id="rules-list"></div></dialog>`;
const $=id=>document.getElementById(id);
const scene=new T.Scene();
let sky=document.createElement('canvas');sky.width=4;sky.height=256;let ctx=sky.getContext('2d'),g=ctx.createLinearGradient(0,0,0,256);
g.addColorStop(0,'#d0e5f2');g.addColorStop(.55,'#e5f2ed');g.addColorStop(1,'#f4e7ce');ctx.fillStyle=g;ctx.fillRect(0,0,4,256);
scene.background=new T.CanvasTexture(sky);scene.background.colorSpace=T.SRGBColorSpace;
const camera=new T.PerspectiveCamera(38,1,.15,100000000);camera.position.set(4.5,5.2,6.5);
const renderer=new T.WebGLRenderer({antialias:true,logarithmicDepthBuffer:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;$('canvas').append(renderer.domElement);
const controls=new OrbitControls(camera,renderer.domElement);controls.target.set(-.5,.65,-.5);controls.enableDamping=true;controls.minDistance=3;controls.maxDistance=50000000;controls.maxPolarAngle=Math.PI*.48;
scene.add(new T.HemisphereLight(0xfff6df,0xc3d9ed,2.05));
let sun=new T.DirectionalLight(0xffe8c8,2.25);sun.position.set(6,12,7);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-14,right:14,top:14,bottom:-14,near:.5,far:45});sun.shadow.normalBias=.025;sun.shadow.bias=-.0003;scene.add(sun);
let rim=new T.DirectionalLight(0xc4e6ff,1);rim.position.set(-5,7,-7);scene.add(rim);
const land=new T.Group();scene.add(land);
const treeGroup=new T.Group();scene.add(treeGroup);
let treeLevel=-1,treeModel;
function growTree(area){
 let growth=treeGrowth(area);
 if(treeLevel!==growth.level){
 if(treeModel){treeGroup.remove(treeModel);treeModel.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})}
 treeModel=worldTree(treeGroup,Math.min(7,growth.level));treeLevel=growth.level;
 }
 treeGroup.scale.setScalar(growth.scale);
 $('tree-status').textContent='✦ '+growth.name+' · Level '+(growth.level+1);
}

const tileGroup=new T.Group();land.add(tileGroup);
const guides=new T.Group();scene.add(guides);guides.visible=false;
const ghost=new T.Group();scene.add(ghost);ghost.visible=false;
let selected='grass',state={size:null,tiles:[],revision:-1},connected=false;
const coord=(v)=>v-7;
const key=(x,z)=>x+','+z;
const mats=new Map();function material(c){if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:.92}));return mats.get(c)}
const topGeo=new RoundedBoxGeometry(.999,.16,.999,3,.016);
const dirtGeo=new RoundedBoxGeometry(.998,.30,.998,2,.02);
const rockGeo=new T.CylinderGeometry(.62,.20,.46,4,1);rockGeo.rotateY(Math.PI/4);
const guideGeo=new T.RingGeometry(.38,.42,4,1,Math.PI/4);guideGeo.rotateX(-Math.PI/2);
const guideMat=new T.MeshBasicMaterial({color:0xf8f5d5,transparent:true,opacity:.7,side:T.DoubleSide,depthWrite:false});
const hitGeo=new T.PlaneGeometry(1,1);hitGeo.rotateX(-Math.PI/2);
const hitMat=new T.MeshBasicMaterial({visible:false,side:T.DoubleSide});
let occupied=new Set(),candidates=new Set(),drawing=tileGroup;
const tileIndex=new Map(),terrainCache=new Map();
const lookup=(x,z)=>tileIndex.get(key(x,z));
function info(tile){
 let k=key(tile.x,tile.z);if(!terrainCache.has(k))terrainCache.set(k,terrainAt(tile,lookup));
 return terrainCache.get(k);
}
const chunks=new Map(),CHUNK=16,dirs=[[1,0],[-1,0],[0,1],[0,-1]];
const chunkKey=(x,z)=>Math.floor(x/CHUNK)+','+Math.floor(z/CHUNK);
function clear(group){for(let c of [...group.children]){group.remove(c);if(c.isInstancedMesh)c.dispose();if(c.userData.owned){c.geometry?.dispose();c.material?.dispose()}else if(c.userData.ownedGeometry)c.geometry?.dispose()}}
function instance(geo,col,positions){
 if(!positions.length)return;
 let m=new T.InstancedMesh(geo,material(col),positions.length),matrix=new T.Matrix4();
 positions.forEach(([x,y,z],i)=>{matrix.makeTranslation(x,y,z);m.setMatrixAt(i,matrix)});m.castShadow=m.receiveShadow=true;drawing.add(m)
}
function renderChunk(chunk){
 clear(chunk.group);drawing=chunk.group;
 let surface=makeSurface(chunk.tiles,lookup,info,coord);chunk.surface=surface;drawing.add(surface);
 addScenery(drawing,chunk.tiles.filter(t=>!inGarden(t)),lookup,info,coord);
 gardenDetails(drawing,chunk.tiles,lookup,info,coord);
 drawing.add(islandCliffs(chunk.tiles,lookup,coord));
}
function addToChunk(tile){
 let k=chunkKey(tile.x,tile.z),chunk=chunks.get(k);
 if(!chunk){let group=new T.Group();tileGroup.add(group);chunk={group,tiles:[]};chunks.set(k,chunk)}
 chunk.tiles.push(tile);return chunk;
}
let guideHeights=new Map(),guideHit=null,pointCache=null;
function guideHeight(x,z){
 let k=key(x,z);if(guideHeights.has(k))return guideHeights.get(k);
 let total=0,n=0;
 for(let [dx,dz] of dirs){let t=lookup(x+dx,z+dz);if(t){total+=sampleTerrain(t.x,t.z,lookup,info).height;n++}}
 let h=n?total/n:0;guideHeights.set(k,h);return h;
}
function renderGuides(){
 guideHeights.clear();pointCache=null;
 if(guideHit){guideHit.dispose();guideHit=null}
 clear(guides);
 if(!candidates.size)return;
 let m=new T.InstancedMesh(guideGeo,guideMat,candidates.size),matrix=new T.Matrix4(),i=0;
 for(let k of candidates){let [x,z]=k.split(',').map(Number);matrix.makeTranslation(coord(x),guideHeight(x,z)+.025,coord(z));m.setMatrixAt(i++,matrix)}
 guides.add(m);
 guideHit=new T.InstancedMesh(hitGeo,hitMat,candidates.size);
 guideHit.instanceMatrix.copy(m.instanceMatrix);guideHit.updateMatrixWorld(true);

}
function updateCandidates(tile){
 candidates.delete(key(tile.x,tile.z));
 for(let [dx,dz] of dirs){let x=tile.x+dx,z=tile.z+dz,k=key(x,z);if(!occupied.has(k))candidates.add(k)}
}
function updateWorldInfo(){
 treeGroup.position.set(coord(7),0,coord(7));
 $('count').textContent=state.tiles.length.toLocaleString('en-US')+(state.tiles.length===1?' tile':' tiles')+' · ∞';
 growTree(state.tiles.length);
}
function rebuild(){
 for(let chunk of chunks.values()){clear(chunk.group);tileGroup.remove(chunk.group)}chunks.clear();
 occupied=new Set(state.tiles.map(t=>key(t.x,t.z)));candidates=new Set();
 tileIndex.clear();terrainCache.clear();for(let t of state.tiles)tileIndex.set(key(t.x,t.z),t);
 for(let tile of state.tiles){addToChunk(tile);updateCandidates(tile)}
 for(let chunk of chunks.values())renderChunk(chunk);
 renderGuides();updateWorldInfo();
}
let ghostTop=new T.Mesh(topGeo,material(types[0].top).clone());ghostTop.material.transparent=true;ghostTop.material.opacity=.72;ghostTop.position.y=-.06;ghost.add(ghostTop);
let ghostEdge=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(1.01,.18,1.01)),new T.LineBasicMaterial({color:0xfff4c2}));ghostEdge.position.y=-.06;ghost.add(ghostEdge);
mountTerrainPicker(types,t=>{
 selected=t.id;ghostTop.material.dispose();ghostTop.material=material(t.top).clone();
 ghostTop.material.transparent=true;ghostTop.material.opacity=.72;
});
const dialog=$('rules-dialog');
$('terrain-info').onclick=()=>dialog.showModal();$('close-rules').onclick=()=>dialog.close();
for(let type of types){
 let row=document.createElement('div');row.className='rule-row';
 let title=document.createElement('b');title.textContent=type.name;row.append(title);
 let text=document.createElement('span');text.textContent=rules[type.id].map(r=>r[0]).join(' → ');row.append(text);$('rules-list').append(row);
}
let ray=new T.Raycaster(),pointer=new T.Vector2(),mode='brush',stroke=null,pending=false;
const LIMIT=4096,groundPlane=new T.Plane(new T.Vector3(0,1,0),-.02);
const previewMat=new T.MeshStandardMaterial({color:types[0].top,transparent:true,opacity:.68,depthWrite:false});
let strokePreview=null;
function gridPoint(e){
 if(pointCache&&pointCache.x===e.clientX&&pointCache.y===e.clientY)return pointCache.point;
 let r=renderer.domElement.getBoundingClientRect();
 pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(pointer,camera);
 let p=new T.Vector3();
 // Raycast only the terrain in nearby chunks before falling back to the build plane.
 let surfaces=[...chunks.values()].map(c=>c.surface).filter(Boolean);
 let hits=ray.intersectObjects(surfaces,false);
 let guide=guideHit?ray.intersectObject(guideHit,false)[0]:null;
 if(guide&&(!hits.length||guide.distance<hits[0].distance))p.copy(guide.point);
 else if(hits.length)p.copy(hits[0].point);
 else if(!ray.ray.intersectPlane(groundPlane,p))return null;
 let x=Math.round(p.x+7),z=Math.round(p.z+7);
 let point=Number.isSafeInteger(x)&&Number.isSafeInteger(z)?{x,z}:null;
 pointCache={x:e.clientX,y:e.clientY,point};return point;
}
function pick(e){let p=gridPoint(e);return p&&candidates.has(key(p.x,p.z))?p:null}
function setMode(value){
 mode=value;
 for(let id of ['brush','span']){$(id).classList.toggle('active',id===value);$(id).setAttribute('aria-pressed',String(id===value))}
}
$('brush').onclick=()=>setMode('brush');$('span').onclick=()=>setMode('span');setMode('brush');
function clearPreview(){
 if(strokePreview){scene.remove(strokePreview);strokePreview.dispose();strokePreview=null}
}
function showPreview(){
 clearPreview();if(!stroke?.tiles.size)return;
 previewMat.color.set(types.find(t=>t.id===selected).top);
 strokePreview=new T.InstancedMesh(topGeo,previewMat,stroke.tiles.size);
 let matrix=new T.Matrix4(),i=0;
 for(let p of stroke.tiles.values()){matrix.makeTranslation(coord(p.x),guideHeight(p.x,p.z)-.045,coord(p.z));strokePreview.setMatrixAt(i++,matrix)}
 scene.add(strokePreview);
}
function addStrokeCell(x,z){
 let k=key(x,z);if(occupied.has(k)||stroke.tiles.has(k)||stroke.tiles.size>=LIMIT)return;
 if(!dirs.some(([dx,dz])=>occupied.has(key(x+dx,z+dz))||stroke.tiles.has(key(x+dx,z+dz))))return;
 stroke.tiles.set(k,{x,z});
}
function extendBrush(p){
 // Walk a cardinal grid line between samples so fast drags leave no gaps.
 let x=stroke.last.x,z=stroke.last.z,steps=Math.abs(p.x-x)+Math.abs(p.z-z);
 if(steps>LIMIT)return;
 while(x!==p.x||z!==p.z){
 let dx=p.x-x,dz=p.z-z;
 if(Math.abs(dx)>=Math.abs(dz)&&dx)x+=Math.sign(dx);else z+=Math.sign(dz);
 addStrokeCell(x,z);
 if(stroke.tiles.size>=LIMIT)break;
 }
 stroke.last={x,z};
}
function extendSpan(p){
 let a=stroke.start,minX=Math.min(a.x,p.x),maxX=Math.max(a.x,p.x),minZ=Math.min(a.z,p.z),maxZ=Math.max(a.z,p.z);
 let area=(maxX-minX+1)*(maxZ-minZ+1);stroke.overflow=area>LIMIT;
 if(stroke.overflow)return;
 stroke.tiles.clear();
 // The rectangle contains the starting cell, which touches existing land.
 for(let x=minX;x<=maxX;x++)for(let z=minZ;z<=maxZ;z++)if(!occupied.has(key(x,z)))stroke.tiles.set(key(x,z),{x,z});
}
function extend(e){
 let p=gridPoint(e);if(!p)return;
 if(mode==='brush')extendBrush(p);else extendSpan(p);
 showPreview();
}
function cancelStroke(){
 stroke=null;clearPreview();controls.enabled=true;ghost.visible=false;
}
renderer.domElement.addEventListener('pointerdown',e=>{
 if(e.button!==0||!connected||pending||stroke)return;
 let at=pick(e);if(!at)return;
 e.preventDefault();e.stopImmediatePropagation();
 stroke={pointer:e.pointerId,start:at,last:at,tiles:new Map(),overflow:false};
 stroke.tiles.set(key(at.x,at.z),at);
 controls.enabled=false;ghost.visible=false;guides.visible=true;renderer.domElement.setPointerCapture(e.pointerId);showPreview();
},true);
renderer.domElement.addEventListener('pointermove',e=>{
 if(stroke&&e.pointerId===stroke.pointer){
 e.preventDefault();e.stopImmediatePropagation();extend(e);return;
 }
 let at=pick(e);guides.visible=!!at&&connected;ghost.visible=!!at&&connected&&!pending;
 let point=gridPoint(e),tile=point&&lookup(point.x,point.z),tip=$('terrain-tip');
 if(tile&&!at){let t=info(tile);tip.textContent=t.name+' · '+t.neighbors+'/8 matching neighbors';tip.classList.add('show')}
 else tip.classList.remove('show');
 if(at)ghost.position.set(coord(at.x),guideHeight(at.x,at.z),coord(at.z));
},true);
renderer.domElement.addEventListener('pointerleave',()=>{if(!stroke){ghost.visible=false;guides.visible=false}$('terrain-tip').classList.remove('show')});
renderer.domElement.addEventListener('pointercancel',e=>{if(stroke&&e.pointerId===stroke.pointer)cancelStroke()},true);
renderer.domElement.addEventListener('lostpointercapture',e=>{if(stroke&&e.pointerId===stroke.pointer)cancelStroke()});
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&stroke)cancelStroke()});
renderer.domElement.addEventListener('pointerup',async e=>{
 if(!stroke||e.pointerId!==stroke.pointer)return;
 e.preventDefault();e.stopImmediatePropagation();
 extend(e);let tiles=[...stroke.tiles.values()],overflow=stroke.overflow,type=selected;
 cancelStroke();if(overflow){message('A region can contain up to 4,096 tiles per stroke.');return}
 if(!tiles.length||!connected)return;
 pending=true;
 try{
 let data=await placeTiles(tiles,type);applyBatch(data);
 }catch(e){message(e.message||'Unable to connect to the world.')}finally{pending=false}
},true);
let msgTimer;
function message(s){$('message').textContent=s;$('message').classList.add('show');clearTimeout(msgTimer);msgTimer=setTimeout(()=>$('message').classList.remove('show'),2200)}
function apply(data){if(data.revision<state.revision)return;if(data.revision===state.revision)return;let first=state.revision<0;state=data;rebuild();ghost.visible=false;if(first)fitWorld();}
function applyBatch({tile,tiles,revision}){
 if(revision<=state.revision)return;
 if(revision!==state.revision+1){getLand().then(apply).catch(()=>{});return}
 let added=tiles||[tile],dirty=new Set();
 for(let p of added){
 if(occupied.has(key(p.x,p.z)))continue;
 state.tiles.push(p);occupied.add(key(p.x,p.z));tileIndex.set(key(p.x,p.z),p);dirty.add(addToChunk(p));
 }
 for(let p of added){
 updateCandidates(p);
 // Neighbor levels can change; their shared corners also affect a second ring.
 for(let dx=-2;dx<=2;dx++)for(let dz=-2;dz<=2;dz++){
 let k=key(p.x+dx,p.z+dz);terrainCache.delete(k);
 let chunk=chunks.get(chunkKey(p.x+dx,p.z+dz));if(chunk)dirty.add(chunk);
 }
 }
 for(let chunk of dirty)renderChunk(chunk);
 renderGuides();updateWorldInfo();state.revision=revision;ghost.visible=false;
}
subscribeLand({snapshot:apply,batch:applyBatch,status:online=>{
 connected=online;$('connection').textContent=online?'Shared Land · Online':backendReady?'Reconnecting':'Supabase configuration required';
 if(!online)ghost.visible=false;
}});
function fitWorld(){
 let minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity;
 for(let tile of state.tiles){let x=coord(tile.x),z=coord(tile.z);minX=Math.min(minX,x);maxX=Math.max(maxX,x);minZ=Math.min(minZ,z);maxZ=Math.max(maxZ,z)}
 if(!Number.isFinite(minX))return;
 let cx=(minX+maxX)/2,cz=(minZ+maxZ)/2,span=Math.max(maxX-minX+1,maxZ-minZ+1,3);
 let height=(3+Math.min(7,treeLevel)*.36)*treeGrowth(state.tiles.length).scale;
 let d=Math.max(7.5,span*2.2,height*2.2);
 controls.target.set(cx,height*.22,cz);camera.position.set(cx+d*.50,d*.66,cz+d*.65);controls.update()
}
$('fit').onclick=()=>{followLast=null;fitWorld()};
function resize(){let w=innerWidth,h=innerHeight;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h)}
window.addEventListener('resize',resize);resize();
let followLast=null;
const residents=residentWorld(scene,{lookup,info,coord,onCount:n=>{
 $('resident-count').textContent=n;

}});
$('residents-focus').onclick=()=>{
 let p=residents.focus();if(!p)return;followLast=p.clone();
 let offset=camera.position.clone().sub(controls.target);
 if(offset.length()>15)offset.set(3.4,2.7,4.6);
 controls.target.copy(p).add(new T.Vector3(0,.55,0));
 camera.position.copy(controls.target).add(offset);controls.update();
};
controls.addEventListener('start',()=>{followLast=null});
controls.addEventListener('change',()=>{pointCache=null});
const clock=new T.Clock();
function frame(){requestAnimationFrame(frame);let dt=Math.min(.05,clock.getDelta()),t=clock.elapsedTime;residents.update(dt,t);
 if(followLast){
 let p=residents.position();if(p){let delta=p.clone().sub(followLast);camera.position.add(delta);controls.target.add(delta);followLast.copy(p)}else followLast=null;
 }
 if(treeModel?.userData.halos)treeModel.userData.halos.rotation.y=t*.035;
 controls.update();renderer.render(scene,camera)}frame();
