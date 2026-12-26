const dirs=[[1,0],[-1,0],[0,1],[0,-1]],key=(x,z)=>x+','+z;
function seedOf(s){let h=2166136261;for(let c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0}
export function planResident(tiles,walkable,residents,id){
 let map=new Map(tiles.map(t=>[key(t.x,t.z),t]));
 let candidates=tiles.filter(t=>walkable.has(t.type)&&!residents.some(r=>Math.hypot(r.x-t.x,r.z-t.z)<1.3));
 if(!candidates.length)return null;
 candidates.sort((a,b)=>Math.hypot(a.x-7,a.z-7)-Math.hypot(b.x-7,b.z-7));
 let start=candidates.find(t=>Math.hypot(t.x-7,t.z-7)>=2.5)||candidates[0];
 let q=[{x:start.x,z:start.z,parent:-1}],seen=new Set([key(start.x,start.z)]);
 for(let i=0;i<q.length&&q.length<220;i++)for(let [dx,dz] of dirs){
 let p=q[i],x=p.x+dx,z=p.z+dz,k=key(x,z),tile=map.get(k);
 if(seen.has(k)||!tile||!walkable.has(tile.type)||Math.abs(x-start.x)>9||Math.abs(z-start.z)>9)continue;
 seen.add(k);q.push({x,z,parent:i});
 }
 let index=q.length>1?Math.max(1,Math.floor(q.length*(.45+(seedOf(id)%1000)/1000*.54))):0;
 let path=[];while(index>=0){let p=q[index];path.push({x:p.x,z:p.z});index=p.parent}
 return path.reverse();
}
export function motionAt(resident,now){
 let path=resident.path||[],start=path[0]||{x:7,z:7};
 let speed=Math.max(.2,Math.min(3,Number(resident.speed)||1.2))*.65;
 if(path.length<2)return {...start,yaw:0,moving:false};
 let lengths=[],distance=0;
 for(let i=1;i<path.length;i++){let d=Math.hypot(path[i].x-path[i-1].x,path[i].z-path[i-1].z);lengths.push(d);distance+=d}
 if(!distance)return {...start,yaw:0,moving:false};
 let travel=distance/speed,pause=2.5,cycle=2*(travel+pause);
 let t=Math.max(0,(now-Date.parse(resident.started_at))/1000)%cycle;
 let reverse=t>=travel+pause;
 if(reverse)t-=travel+pause;
 if(t>=travel)return {...(reverse?path[0]:path.at(-1)),yaw:0,moving:false};
 let remaining=t*speed;
 for(let j=0;j<lengths.length;j++){
 let i=reverse?lengths.length-1-j:j,d=lengths[i];
 if(remaining>d){remaining-=d;continue}
 let a=reverse?path[i+1]:path[i],b=reverse?path[i]:path[i+1],u=d?remaining/d:0;
 return {x:a.x+(b.x-a.x)*u,z:a.z+(b.z-a.z)*u,yaw:Math.atan2(b.x-a.x,b.z-a.z),moving:true};
 }
 return {...start,yaw:0,moving:false};
}
