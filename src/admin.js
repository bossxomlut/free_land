import {thumbnail} from './characters/Thumbnail.js';
import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {createCharacter,removeCharacter} from './characters/factory.js';
import {readLibrary,writeLibrary,parseSpecs,rigFor,renderConfig} from './config/library.js';
import {usingSupabase,backendReady,loadSpecs,saveSpecs,subscribeSpecs,subscribeResidents,addResident,removeResident} from './backend/worldBackend.js';
import './admin.css';
const root=document.querySelector('#admin');
root.innerHTML=`<header><a class="brand" href="/"><span>✿</span> Pom-Pom & Friends</a><a class="link" href="/world.html">↗ Shared world</a></header>
<main><div class="heading"><div><div class="eyebrow">STUDIO / ADMIN</div><h1>Character Library</h1><p>Import specs, preview characters, and manage world residents.</p></div><button id="import" class="primary">＋ Import spec</button><input id="file" type="file" accept=".md,.json,.txt,application/json,text/markdown" hidden></div>
<div id="notice" role="status"></div>
<div class="layout"><section><div class="section-head"><h2>Characters</h2><span id="count"></span></div><div id="list" class="list"></div></section>
<section class="detail"><div id="preview" class="preview"></div><div id="details"></div></section></div>
<section class="island"><div class="section-head"><h2>In the World</h2><span id="island-count"></span></div><div id="instances"></div></section></main>
<dialog id="import-dialog"><form method="dialog"><div class="section-head"><h2>Import spec</h2><button value="cancel" aria-label="Close">✕</button></div></form><p>Choose a Markdown or JSON file, or paste a spec.</p><button id="choose">Choose file</button><textarea id="paste" placeholder='Paste JSON or Markdown containing JSON blocks…'></textarea><div id="import-error" role="alert"></div><button id="commit" class="primary">Import to library</button></dialog>`;
const $=id=>document.getElementById(id);
const browserLibrary=readLibrary();
let data=usingSupabase?{specs:[],instances:[]}:browserLibrary,selected=data.specs[0]?.character_id,character=null,residents=[];
function el(tag,text,cls){let n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n}
async function persist(specs){if(usingSupabase)await saveSpecs(specs);}
function notify(s){$('notice').textContent=s}
const scene=new T.Scene();scene.background=new T.Color('#F4EFE6');
const camera=new T.PerspectiveCamera(35,1,.1,50);camera.position.set(2.1,1.5,3.5);
const renderer=new T.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.3;$('preview').append(renderer.domElement);
scene.add(new T.HemisphereLight(0xfff8ed,0xe2d5c7,2.4));
let light=new T.DirectionalLight(0xfff2de,2);light.position.set(3,5,4);scene.add(light);
const orbit=new OrbitControls(camera,renderer.domElement);orbit.target.set(0,.68,0);orbit.enableDamping=true;orbit.minDistance=1.5;orbit.maxDistance=5;orbit.maxPolarAngle=Math.PI*.49;
function resize(){let w=$('preview').clientWidth,h=$('preview').clientHeight;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h)}
new ResizeObserver(resize).observe($('preview'));resize();
let last=performance.now(),time=0;
function frame(now){let dt=Math.min(.05,(now-last)/1000);last=now;time+=dt;if(character)character.update(dt,time,()=>{});orbit.update();renderer.render(scene,camera);requestAnimationFrame(frame)}requestAnimationFrame(frame);
function render(){
 $('count').textContent=data.specs.length+' spec';$('list').replaceChildren();
 for(let s of data.specs){let b=el('button',undefined,'item'+(s.character_id===selected?' selected':''));let c=renderConfig(s);let dot=el('canvas',undefined,'thumb');dot.width=dot.height=64;
 thumbnail(s,dot);let info=el('span');info.append(el('strong',s.name),el('small',s.character_id));b.append(dot,info);b.onclick=()=>{selected=s.character_id;render()};$('list').append(b)}
 const s=data.specs.find(x=>x.character_id===selected);$('details').replaceChildren();
 if(character){removeCharacter(character);character=null}
 if(s){character=createCharacter(scene,s);character.setState('wait');character.timer=Infinity;
 let head=el('div',undefined,'detail-head');let title=el('div');title.append(el('div',s.character_id,'eyebrow'),el('h2',s.name));let add=el('button','＋ Add to world','primary');add.onclick=async()=>{add.disabled=true;try{
 await addResident(s);
 notify('Added '+s.name+' to the shared world.');
 }catch(e){notify(e.message||'Unable to add the resident.')}finally{add.disabled=false}};head.append(title,add);$('details').append(head);
 let colors=el('div',undefined,'colors');for(let [name,color] of Object.entries(s.palette_hex||{})){if(typeof color==='string'&&/^#[\da-f]{6}$/i.test(color)){let sw=el('span');sw.style.background=color;sw.title=name+' '+color;colors.append(sw)}}$('details').append(colors);
 if(Array.isArray(s.vibe))$('details').append(el('p',s.vibe.join(' · '),'muted'));
 $('details').append(el('p','3D model · '+rigFor(s),'muted'));
 let det=el('details');det.append(el('summary','View full JSON spec'),el('pre',JSON.stringify(s,null,2)));$('details').append(det);
 }
 renderInstances();
}
function renderInstances(){
 $('island-count').textContent=residents.length+(residents.length===1?' shared resident':' shared residents');$('instances').replaceChildren();
 if(!residents.length)$('instances').append(el('p','No characters in the world yet.','muted'));
 for(let r of residents){let row=el('div',undefined,'instance');row.append(el('span',r.spec.name));let b=el('button','Remove from world');
 b.onclick=async()=>{b.disabled=true;try{await removeResident(r.id);}catch{notify('Unable to remove the resident.');b.disabled=false}};
 row.append(b);$('instances').append(row)}
}
subscribeResidents({list:rows=>{residents=rows;renderInstances()}});
async function refreshSpecs(){
 if(!usingSupabase)return;
 try{let specs=await loadSpecs();data.specs=specs;if(!specs.some(s=>s.character_id===selected))selected=specs[0]?.character_id;render()}
 catch(e){notify(e.message)}
}
if(usingSupabase){
 (async()=>{
  // Preserve specs previously imported into this browser without replacing shared versions.
  const migrationKey='pom-island-supabase-import-v1:'+import.meta.env.VITE_SUPABASE_URL;
  try{
   if(!localStorage.getItem(migrationKey)){
    await saveSpecs(browserLibrary.specs,false);
    localStorage.setItem(migrationKey,'done');
   }
  }catch(e){notify('Browser library import failed. '+e.message)}
  await refreshSpecs();
 })();
 subscribeSpecs(refreshSpecs);
}
if(!backendReady)notify('Configure Supabase to connect to the shared world.');
function showImport(){ $('import-error').textContent='';$('import-dialog').showModal() }
$('import').onclick=showImport;$('choose').onclick=()=>$('file').click();
$('file').onchange=async e=>{let f=e.target.files[0];if(!f)return;$('paste').value=await f.text();e.target.value='';if(!$('import-dialog').open)showImport()};
$('commit').onclick=async()=>{
 $('commit').disabled=true;
 try{let specs=parseSpecs($('paste').value);let updated=specs.filter(s=>data.specs.some(x=>x.character_id===s.character_id)).length;
 await persist(specs);
 if(usingSupabase){await refreshSpecs()}else{
 for(let s of specs){let idx=data.specs.findIndex(x=>x.character_id===s.character_id);if(idx>=0)data.specs[idx]=s;else data.specs.push(s)}
 writeLibrary(data);
 }
 selected=specs[0].character_id;
 $('import-dialog').close();$('paste').value='';notify('Imported '+specs.length+' specs, updated '+updated+' existing IDs.');render();
 }catch(e){$('import-error').textContent=e.message}finally{$('commit').disabled=false}
};
window.addEventListener('storage',()=>{if(usingSupabase)return;data=readLibrary();if(!data.specs.some(s=>s.character_id===selected))selected=data.specs[0]?.character_id;render()});
render();
