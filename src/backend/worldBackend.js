import {createClient} from '@supabase/supabase-js';
import terrainTypes from '../land/terrain-types.json';
import {planResident,motionAt} from './motion.mjs';

const url=import.meta.env.VITE_SUPABASE_URL;
const key=import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY||import.meta.env.VITE_SUPABASE_ANON_KEY;
export const usingSupabase=Boolean(url&&key);
export const backendReady=usingSupabase||(!url&&!key&&import.meta.env.DEV);
const client=usingSupabase?createClient(url,key):null;
const walkable=new Set(terrainTypes.filter(t=>t.walkable).map(t=>t.id));
let clockOffset=0;
function ready(){if(!backendReady)throw new Error('Configure the Supabase URL and publishable key to connect to the world.')}
async function rpc(name,args={}){
 ready();const {data,error}=await client.rpc(name,args);
 if(error)throw new Error(error.message);return data;
}
async function request(path,options){
 ready();let response=await fetch(path,options),data=await response.json();
 if(!response.ok)throw new Error(data.error||'Request failed.');return data;
}
async function clockSync(){
 let start=Date.now(),server=await rpc('world_clock'),end=Date.now();
 clockOffset=Date.parse(server)-(start+end)/2;
}
export async function getLand(){
 if(!usingSupabase)return request('/api/land');
 let start=Date.now(),data=await rpc('world_get'),end=Date.now();
 if(!data)throw new Error('The shared world has not been initialized.');
 clockOffset=Date.parse(data.server_now)-(start+end)/2;return data;
}
export async function placeTiles(tiles,type){
 if(usingSupabase)return rpc('world_place_tiles',{p_tiles:tiles,p_type:type});
 return request('/api/land/tiles/batch',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({tiles,type})});
}
export function subscribeLand({snapshot,batch,status}){
 if(!backendReady){status(false);return ()=>{}}
 if(!usingSupabase){
 let stream=new EventSource('/api/land/events');
 stream.addEventListener('tile',e=>batch(JSON.parse(e.data)));
 stream.addEventListener('tiles',e=>batch(JSON.parse(e.data)));
 stream.onmessage=e=>{snapshot(JSON.parse(e.data));status(true)};
 stream.onerror=()=>status(false);return ()=>stream.close();
 }
 let revision=-1,queue=Promise.resolve(),closed=false;
 function refresh(full=false){
 queue=queue.catch(()=>{}).then(async()=>{
 if(closed)return;
 if(full||revision<0){
 let data=await getLand();snapshot(data);revision=data.revision;
 }else{
 let changes=await rpc('world_changes_since',{p_revision:revision});
 for(let change of changes){batch(change);revision=change.revision}
 }
 status(true);
 }).catch(e=>{console.error(e);status(false)});
 }
 let channel=client.channel('shared-land').on('postgres_changes',{event:'UPDATE',schema:'public',table:'world_state'},()=>refresh())
 .subscribe(state=>{if(state==='SUBSCRIBED')refresh(true);else if(['CHANNEL_ERROR','TIMED_OUT','CLOSED'].includes(state))status(false)});
 // Periodic reconciliation also covers missed realtime notifications.
 let timer=setInterval(()=>refresh(),15000);
 return ()=>{closed=true;clearInterval(timer);client.removeChannel(channel)};
}
export function subscribeResidents({list,motion=()=>{}}){
 if(!backendReady)return ()=>{};
 if(!usingSupabase){
 let stream=new EventSource('/api/residents/events');
 stream.addEventListener('residents',e=>list(JSON.parse(e.data)));
 stream.addEventListener('motion',e=>motion(JSON.parse(e.data)));
 return ()=>stream.close();
 }
 let residents=[],closed=false,sequence=0;
 function positions(){return residents.map(r=>({id:r.id,spec:r.spec,...motionAt(r,Date.now()+clockOffset)}))}
 async function refresh(){
 let n=++sequence;
 try{let rows=await rpc('world_residents_get');if(closed||n!==sequence)return;
 residents=rows;list(positions());motion(positions());
 }catch(e){console.error(e)}
 }
 let channel=client.channel('world-residents-'+crypto.randomUUID()).on('postgres_changes',{event:'*',schema:'public',table:'world_residents'},refresh)
 .subscribe(state=>{if(state==='SUBSCRIBED'){clockSync().then(refresh).catch(console.error)}});
 let tick=setInterval(()=>motion(positions()),100);
 let reconcile=setInterval(()=>{clockSync().catch(console.error);refresh()},30000);
 return ()=>{closed=true;clearInterval(tick);clearInterval(reconcile);client.removeChannel(channel)};
}
export async function loadSpecs(){return rpc('world_specs_get')}
export async function saveSpecs(specs,overwrite=true){return rpc('world_save_specs',{p_specs:specs,p_overwrite:overwrite})}
export function subscribeSpecs(callback){
 if(!usingSupabase)return ()=>{};
 let channel=client.channel('world-specs-'+crypto.randomUUID()).on('postgres_changes',{event:'*',schema:'public',table:'world_specs'},()=>callback())
 .subscribe();
 return ()=>client.removeChannel(channel);
}
export async function addResident(spec){
 if(!usingSupabase)return request('/api/residents',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({spec})});
 let [land,residents]=await Promise.all([getLand(),rpc('world_residents_get')]);
 let id=crypto.randomUUID(),now=Date.now()+clockOffset;
 let occupied=residents.map(r=>motionAt(r,now));
 let path=planResident(land.tiles,walkable,occupied,id);
 if(!path)throw new Error('No available walkable land for this resident.');
 await rpc('world_add_resident',{p_id:id,p_spec:spec,p_path:path,p_speed:Number(spec.speed)||1.2});return {id};
}
export async function removeResident(id){
 if(usingSupabase)return rpc('world_remove_resident',{p_id:id});
 return request('/api/residents/'+encodeURIComponent(id),{method:'DELETE'});
}
