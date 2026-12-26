import {readFileSync,writeFileSync,renameSync,mkdirSync,existsSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {randomUUID} from 'node:crypto';
import {landTiles} from './shared-land.mjs';

const terrainTypes=JSON.parse(readFileSync(new URL('../src/land/terrain-types.json',import.meta.url),'utf8'));
const walkableTypes=new Set(terrainTypes.filter(t=>t.walkable).map(t=>t.id));
const seeds=JSON.parse(readFileSync(new URL('../src/config/seed-specs.json',import.meta.url),'utf8'));
const defaults=JSON.parse(readFileSync(new URL('../src/config/characters.json',import.meta.url),'utf8'));
const file=resolve(process.env.RESIDENT_DATA_FILE||'data/residents.json');
const dirs=[[1,0],[-1,0],[0,1],[0,-1]], key=(x,z)=>x+','+z;
const clients=new Set();
let residents=[],lastTiles=null,land=new Map(),lastTick=Date.now();
function refreshLand(){
 const tiles=landTiles();if(tiles===lastTiles)return;
 lastTiles=tiles;land=new Map(tiles.map(t=>[key(t.x,t.z),t]));
}
function walkable(x,z){let t=land.get(key(x,z));return !!t&&walkableTypes.has(t.type)}
function save(){
 mkdirSync(dirname(file),{recursive:true});
 writeFileSync(file+'.tmp',JSON.stringify(residents.map(({id,spec,x,z})=>({id,spec,x,z}))));
 renameSync(file+'.tmp',file);
}
function spawnPoint(){
 refreshLand();let origin={x:7,z:7},queue=[origin],seen=new Set([key(7,7)]),fallback=null;
 for(let i=0;i<queue.length;i++){
 let p=queue[i];
 if(walkable(p.x,p.z)&&!residents.some(r=>Math.hypot(r.x-p.x,r.z-p.z)<.8)){
 if(Math.hypot(p.x-7,p.z-7)>=2.5)return p;
 if(!fallback)fallback=p;
 }
 if(i>5000)break;
 for(let [dx,dz] of dirs){let x=p.x+dx,z=p.z+dz,k=key(x,z);
 if(!seen.has(k)&&land.has(k)){seen.add(k);queue.push({x,z})}}
 }
 return fallback;
}
function make(id,spec,x,z){return {id,spec,x,z,yaw:0,moving:false,path:[],rest:Math.random()*3}}
if(existsSync(file)){
 try{residents=JSON.parse(readFileSync(file,'utf8')).map(r=>make(r.id,r.spec,r.x,r.z))}catch(e){console.warn('Cannot read residents',e.message)}
}else{
 for(let i=0;i<seeds.length;i++){
 let p=spawnPoint();if(!p)break;
 residents.push(make('seed-'+i,{...seeds[i],rig:defaults[i].id,speed:defaults[i].speed,renderMode:'3d_rig'},p.x,p.z));
 }
 save();
}
function snapshot(){return residents.map(({id,spec,x,z,yaw,moving})=>({id,spec,x,z,yaw,moving}))}
function broadcast(event,data){let msg='event: '+event+'\ndata: '+JSON.stringify(data)+'\n\n';for(let res of clients)res.write(msg)}
// Breadth-first search over nearby connected land. Return a route to a random reachable cell.
function route(r){
 let start={x:Math.round(r.x),z:Math.round(r.z),parent:-1};
 let q=[start],seen=new Set([key(start.x,start.z)]);
 for(let i=0;i<q.length&&q.length<220;i++){
 let p=q[i];for(let [dx,dz] of dirs){
 let x=p.x+dx,z=p.z+dz,k=key(x,z);
 if(seen.has(k)||!walkable(x,z)||Math.abs(x-start.x)>9||Math.abs(z-start.z)>9)continue;
 seen.add(k);q.push({x,z,parent:i});
 }}
 if(q.length<2)return [];
 let idx=1+Math.floor(Math.random()*(q.length-1)),path=[];
 while(idx>0){let p=q[idx];path.push({x:p.x,z:p.z});idx=p.parent}
 return path.reverse();
}
function tick(){
 let now=Date.now(),dt=Math.min(.35,(now-lastTick)/1000);lastTick=now;
 if(!clients.size)return;
 refreshLand();
 for(let r of residents){
 if(!walkable(Math.round(r.x),Math.round(r.z))){
 let p=spawnPoint();if(p){r.x=p.x;r.z=p.z;r.path=[]}else continue;
 }
 if(r.rest>0){r.rest-=dt;r.moving=false;continue}
 if(!r.path.length){
 // First return to the center of the current cell before choosing a new route.
 let x=Math.round(r.x),z=Math.round(r.z);
 if(Math.hypot(x-r.x,z-r.z)>.02)r.path=[{x,z}];
 else r.path=route(r);
 if(!r.path.length){r.rest=1;r.moving=false;continue}
 }
 let p=r.path[0];
 if(!walkable(p.x,p.z)){r.path=[];r.moving=false;continue}
 let dx=p.x-r.x,dz=p.z-r.z,d=Math.hypot(dx,dz),speed=Math.max(.2,Math.min(3,Number(r.spec.speed)||1.2))*.65;
 if(d>0){r.yaw=Math.atan2(dx,dz);let step=Math.min(d,speed*dt);r.x+=dx/d*step;r.z+=dz/d*step}
 r.moving=true;
 if(d<=speed*dt+.001){r.x=p.x;r.z=p.z;r.path.shift();if(!r.path.length){r.rest=1+Math.random()*4;r.moving=false}}
 }
 broadcast('motion',residents.map(({id,x,z,yaw,moving})=>({id,x,z,yaw,moving})));
}
const timer=setInterval(tick,200);timer.unref();
function send(res,status,data){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(data))}
function middleware(req,res,next){
 let path=(req.url||'').split('?')[0];
 if(!path.startsWith('/api/residents'))return next();
 if(path==='/api/residents'&&req.method==='GET')return send(res,200,snapshot());
 if(path==='/api/residents/events'&&req.method==='GET'){
 res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-cache',Connection:'keep-alive','X-Accel-Buffering':'no'});
 res.write('event: residents\ndata: '+JSON.stringify(snapshot())+'\n\n');clients.add(res);
 let heartbeat=setInterval(()=>res.write(': heartbeat\n\n'),20000);
 req.on('close',()=>{clearInterval(heartbeat);clients.delete(res)});return;
 }
 if(path==='/api/residents'&&req.method==='POST'){
 let body='';req.on('data',c=>{body+=c;if(body.length>100000)req.destroy()});
 req.on('end',()=>{
 let spec;try{spec=JSON.parse(body).spec}catch{return send(res,400,{error:'Invalid spec.'})}
 if(!spec||typeof spec.character_id!=='string'||!spec.character_id.trim()||typeof spec.name!=='string'||!spec.name.trim())return send(res,400,{error:'Invalid spec.'});
 let p=spawnPoint();if(!p)return send(res,409,{error:'No walkable land is available.'});
 let r=make(randomUUID(),spec,p.x,p.z);residents.push(r);
 try{save()}catch{residents.pop();return send(res,500,{error:'Unable to save residents.'})}
 broadcast('residents',snapshot());send(res,201,{id:r.id});
 });return;
 }
 if(path.startsWith('/api/residents/')&&req.method==='DELETE'){
 let id=path.slice('/api/residents/'.length),old=residents;residents=residents.filter(r=>r.id!==id);
 if(old.length===residents.length)return send(res,404,{error:'Resident not found.'});
 try{save()}catch{residents=old;return send(res,500,{error:'Unable to save residents.'})}
 broadcast('residents',snapshot());return send(res,200,{ok:true});
 }
 return send(res,404,{error:'Not found.'});
}
export function sharedResidents(){return {name:'shared-residents',configureServer(s){s.middlewares.use(middleware)},configurePreviewServer(s){s.middlewares.use(middleware)}}}
