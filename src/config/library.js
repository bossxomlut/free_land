import defaults from './characters.json';
import seedSpecs from './seed-specs.json';
const KEY='pom-island-library-v1';
const aliases={pom:'pom',pom_pom_v1:'pom',mallow:'mallow',mallow_cloudy_v1:'mallow',bobo:'bobo',bobo_pop_v1:'bobo'};
function template(id,name,body,accent,speed){return {character_id:id,name,body,accent,speed,archetype:id,palette_hex:{body,accent}}}
const seeds=seedSpecs.map((s,i)=>({...s,rig:defaults[i].id,speed:defaults[i].speed,renderMode:'3d_rig'}));
export function readLibrary(){try{
 let s=JSON.parse(localStorage.getItem(KEY));
 if(Array.isArray(s?.specs)&&Array.isArray(s?.instances)){
 if(!s.sculptMigration){
 s.specs.forEach(spec=>{if(seeds.some(seed=>seed.character_id===spec.character_id))spec.renderMode='3d_rig'});
 s.sculptMigration=true;localStorage.setItem(KEY,JSON.stringify(s));
 }
 return s;
 }
 }catch{}
 return {sculptMigration:true,specs:structuredClone(seeds),instances:seeds.map((s,i)=>({id:'initial-'+i,specId:s.character_id,x:[-.9,.95,-.1][i],z:[.7,.35,-.9][i]}))}
}
export function writeLibrary(data){data.specs.forEach(s=>s.renderMode='3d_rig');localStorage.setItem(KEY,JSON.stringify(data));window.dispatchEvent(new Event('librarychange'))}
export function rigFor(s){return aliases[s.character_id]||aliases[s.rig]||(/star|cloud|dream/i.test(JSON.stringify([s.archetype,s.anatomy?.head_marker]))?'mallow':/glasses|spiky|beanie/i.test(JSON.stringify([s.archetype,s.anatomy?.head_marker]))?'bobo':'pom')}
export function renderConfig(s){let p=s.palette_hex||{},rig=rigFor(s),base=seeds.find(d=>d.rig===rig);let hex=v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v);return {id:rig,name:s.name,renderMode:'3d_rig',outlineColor:/^#[0-9a-f]{6}$/i.test(s.outlineColor||'')?s.outlineColor:'#6B4E3D',fluffSpikes:s.fluffSpikes,body:[s.body,p.cotton_white,p.sky_white,p.fluff_cream,p.creamy_fluff,p.body].find(hex)||base.body,accent:[s.accent,p.coral_ribbon,p.star_gold,p.glasses_mint,p.accent].find(hex)||base.accent,speed:Math.max(.2,Math.min(3,Number(s.speed)||base.speed))}}
export function parseSpecs(text){
 let blocks=[...text.matchAll(/```(?:json)?\s*([\s\S]*?)```/gi)].map(m=>m[1]);
 if(!blocks.length)blocks=[text];
 let specs=[];
 for(let block of blocks){let data;try{data=JSON.parse(block)}catch{continue}
 for(let s of Array.isArray(data)?data:Array.isArray(data?.characters)?data.characters:[data]){
 if(!s||typeof s.character_id!=='string'||!s.character_id.trim()||typeof s.name!=='string'||!s.name.trim())continue;
 let extra={};
 if(block!==text){
 const start=text.indexOf(block),tail=text.slice(start+block.length);
 const section=tail.split(/\n##\s/)[0];
 const prompt=section.match(/###\s*Master Prompt[\s\S]*?>\s*`([^`]+)`/i);
 if(prompt)extra.master_prompt=prompt[1];
 }
 specs.push({...s,...extra,renderMode:'3d_rig',character_id:s.character_id.trim(),name:s.name.trim()});
 }}
 if(!specs.length)throw new Error('No valid JSON with character_id and name was found.');
 return specs;
}
