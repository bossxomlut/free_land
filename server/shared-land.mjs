import {readFileSync,writeFileSync,appendFileSync,renameSync,mkdirSync,existsSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {initialLand} from '../src/land/initialLand.mjs';
const types=JSON.parse(readFileSync(new URL('../src/land/terrain-types.json',import.meta.url),'utf8'));
const allowed=new Set(types.map(t=>t.id));
const file=resolve(process.env.LAND_DATA_FILE||'data/shared-land.json');
const clients=new Set();
let state=initialLand();
if(existsSync(file)){
 const saved=JSON.parse(readFileSync(file,'utf8'));
 if(Array.isArray(saved.tiles))state={...saved,size:null,origin:saved.origin||{x:7,z:7}};
}
const journal=file+'.journal';
// Replay committed placements after the last snapshot. Revisions make replay idempotent.
if(existsSync(journal)){
 const lines=readFileSync(journal,'utf8').split('\n').filter(Boolean);
 for(const line of lines){
 let entry;try{entry=JSON.parse(line)}catch{continue}
 if(entry.revision>state.revision&&(entry.tile||entry.tiles)){
 state.tiles.push(...(entry.tiles||[entry.tile]));state.revision=entry.revision;
 }
 }
}
function checkpoint(){
 try{
 writeFileSync(file+'.tmp',JSON.stringify(state));renameSync(file+'.tmp',file);
 writeFileSync(journal,'');
 }catch(e){console.warn('Land checkpoint deferred',e.message)}
}
const key=(x,z)=>x+','+z;
const occupied=new Set(state.tiles.map(t=>key(t.x,t.z)));
function send(res,status,data){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(data))}
function broadcast(tiles){
 let batch=tiles.length!==1;
 let data=batch?{tiles,revision:state.revision,count:state.tiles.length}:{tile:tiles[0],revision:state.revision,count:state.tiles.length};
 let msg='event: '+(batch?'tiles':'tile')+'\ndata: '+JSON.stringify(data)+'\n\n';
 for(let res of clients)res.write(msg);
}
function commitTiles(res,tiles){
 if(!tiles.length)return send(res,409,{error:'These tiles are already occupied.'});
 let revision=state.revision+1;
 try{
 mkdirSync(dirname(file),{recursive:true});
 let entry=tiles.length===1?{revision,tile:tiles[0]}:{revision,tiles};
 appendFileSync(journal,JSON.stringify(entry)+'\n');
 }catch{return send(res,500,{error:'Unable to save land.'})}
 for(let tile of tiles){state.tiles.push(tile);occupied.add(key(tile.x,tile.z))}
 state.revision=revision;if(revision%1000===0)checkpoint();
 let data=tiles.length===1?{tile:tiles[0],revision,count:state.tiles.length}:{tiles,revision,count:state.tiles.length};
 send(res,200,data);broadcast(tiles);
}
function middleware(req,res,next){
 const path=(req.url||'').split('?')[0];
 if(!path.startsWith('/api/land'))return next();
 if(path==='/api/land'&&req.method==='GET')return send(res,200,state);
 if(path==='/api/land/events'&&req.method==='GET'){
 res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-cache',Connection:'keep-alive','X-Accel-Buffering':'no'});
 res.write('data: '+JSON.stringify(state)+'\n\n');clients.add(res);
 const heartbeat=setInterval(()=>res.write(': heartbeat\n\n'),20000);
 req.on('close',()=>{clearInterval(heartbeat);clients.delete(res)});return;
 }
 const batch=path==='/api/land/tiles/batch';
 if((!batch&&path!=='/api/land/tiles')||req.method!=='POST')return send(res,404,{error:'Not found.'});
 let body='';req.on('data',chunk=>{body+=chunk;if(body.length>300000)req.destroy()});
 req.on('end',()=>{
 let input;try{input=JSON.parse(body)}catch{return send(res,400,{error:'Invalid data.'})}
 let type=input?.type,points=batch?input?.tiles:[input];
 if(!allowed.has(type)||!Array.isArray(points)||points.length<1||points.length>4096)return send(res,400,{error:'Invalid placement region.'});
 let pending=new Map();
 for(let p of points){
 let {x,z}=p||{};
 if(!Number.isSafeInteger(x)||!Number.isSafeInteger(z))return send(res,400,{error:'Invalid coordinates.'});
 let k=key(x,z);
 if(occupied.has(k)){if(!batch)return send(res,409,{error:'This tile is already occupied.'});continue}
 pending.set(k,{x,z,type});
 }
 // Flood from existing land so every new tile is connected, including rectangle fills.
 let queue=[],seen=new Set(),dirs=[[1,0],[-1,0],[0,1],[0,-1]];
 function enqueue(x,z){let k=key(x,z);if(pending.has(k)&&!seen.has(k)){seen.add(k);queue.push(pending.get(k))}}
 for(let p of pending.values())if(dirs.some(([dx,dz])=>occupied.has(key(p.x+dx,p.z+dz))))enqueue(p.x,p.z);
 for(let i=0;i<queue.length;i++){let p=queue[i];for(let [dx,dz] of dirs)enqueue(p.x+dx,p.z+dz)}
 if(seen.size!==pending.size)return send(res,400,{error:'All new tiles must connect to the existing land.'});
 commitTiles(res,queue);
 });
}
export function sharedLand(){return {name:'shared-land',configureServer(server){server.middlewares.use(middleware)},configurePreviewServer(server){server.middlewares.use(middleware)}}}

// Read-only access for the resident simulation.
export function landTiles(){return state.tiles}
