import {readFileSync,writeFileSync} from 'node:fs';
import {planResident} from '../src/backend/motion.mjs';
const read=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const types=[...read('src/land/terrain-types.json'),{id:'world_tree',walkable:false}],land=read('data/shared-land.json');
try{
 for(const line of readFileSync(new URL('../data/shared-land.json.journal',import.meta.url),'utf8').split('\n').filter(Boolean)){
  const entry=JSON.parse(line);
  if(entry.revision>land.revision&&(entry.tiles||entry.tile)){
   land.tiles.push(...(entry.tiles||[entry.tile]));land.revision=entry.revision;
  }
 }
}catch(e){if(e.code!=='ENOENT')throw e}
const residents=read('data/residents.json'),defaults=read('src/config/characters.json'),seeds=read('src/config/seed-specs.json');
const specs=new Map(seeds.map((s,i)=>[s.character_id,{...s,rig:defaults[i].id,speed:defaults[i].speed,renderMode:'3d_rig'}]));
for(const r of residents)if(!specs.has(r.spec.character_id))specs.set(r.spec.character_id,r.spec);
const walkable=new Set(types.filter(t=>t.walkable).map(t=>t.id)),placed=[];
const routes=residents.map(r=>{
 const path=planResident(land.tiles,walkable,placed,r.id);
 if(!path)throw new Error('No walkable land for '+r.id);
 placed.push(path[0]);return {...r,path,speed:Math.max(.2,Math.min(3,Number(r.spec.speed)||1.2))};
});
const json=x=>"'"+JSON.stringify(x).replaceAll("'","''")+"'::jsonb";
const str=x=>"'"+String(x).replaceAll("'","''")+"'";
const sql=`-- Exported from the local world. Run once after 001_world.sql.
begin;
do $$ begin
 if exists(select 1 from public.world_state where id=1) then
  raise exception 'World already initialized. Seed import cancelled.';
 end if;
end $$;
insert into public.world_terrain_types(id,walkable)
 select id,walkable from jsonb_to_recordset(${json(types.map(({id,walkable})=>({id,walkable})))}) as t(id text,walkable boolean)
 on conflict(id) do update set walkable=excluded.walkable;
insert into public.world_tiles(x,z,type)
 select x,z,type from jsonb_to_recordset(${json(land.tiles)}) as t(x bigint,z bigint,type text);
insert into public.world_specs(id,spec)
 select s->>'character_id',s from jsonb_array_elements(${json([...specs.values()])}) s;
insert into public.world_residents(id,spec,path,speed)
 select r->>'id',r->'spec',r->'path',(r->>'speed')::double precision
 from jsonb_array_elements(${json(routes.map(({id,spec,path,speed})=>({id,spec,path,speed})))}) r;
insert into public.world_state(id,revision) values(1,0);
commit;
`;
writeFileSync(new URL('../supabase/002_seed_current.sql',import.meta.url),sql);
console.log('Exported '+land.tiles.length+' tiles, '+specs.size+' specs and '+routes.length+' residents.');
