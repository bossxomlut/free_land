import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PGlite} from '@electric-sql/pglite';
import {planResident,motionAt} from '../src/backend/motion.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('world migrations and shared operations',async()=>{
 const db=new PGlite();
 try{
  await db.exec('create role anon; create role authenticated;');
  await db.exec(read('supabase/001_world.sql'));
  await db.exec(read('supabase/002_seed_current.sql'));
  const scalar=async sql=>(await db.query(sql)).rows[0].v;
  let land=await scalar('select world_get() v');
  assert.ok(land.tiles.length>=81);
  assert.equal((await scalar('select world_specs_get() v')).length,3);
  assert.equal((await scalar('select world_residents_get() v')).length,3);
  let edge=land.tiles.reduce((a,b)=>a.x>b.x?a:b),x=edge.x+1,z=edge.z;
  let batch=await scalar(`select world_place_tiles('[{"x":${x},"z":${z}},{"x":${x+1},"z":${z}}]','grass') v`);
  assert.equal(batch.revision,1);assert.equal(batch.tiles.length,2);
  assert.equal((await scalar('select world_changes_since(0) v')).length,1);
  await assert.rejects(db.exec(`select world_place_tiles('[{"x":999999,"z":999999}]','grass')`),/connect/);
  await assert.rejects(db.exec(`select world_place_tiles('[{"x":${x+2},"z":${z}}]','unknown')`),/Unknown/);
  await db.exec(`select world_save_specs('[{"character_id":"test","name":"Test"}]');`);
  assert.equal((await scalar('select world_specs_get() v')).length,4);
  await db.exec(`select world_add_resident('test','{"character_id":"test","name":"Test"}','[{"x":${x},"z":${z}},{"x":${x+1},"z":${z}}]',1.2)`);
  assert.equal((await scalar('select world_residents_get() v')).length,4);
  await assert.rejects(db.exec(`select world_add_resident('bad','{"character_id":"test","name":"Test"}','[{"x":${x},"z":${z}},{"x":${x},"z":${z}}]',1)`),/adjacent/);
  assert.equal(await scalar("select world_remove_resident('test') v"),true);
  await assert.rejects(db.exec(read('supabase/002_seed_current.sql')),/already initialized/);
 }finally{await db.close()}
});
test('motion is deterministic and follows adjacent walkable tiles',()=>{
 let tiles=[{x:7,z:7,type:'grass'},{x:8,z:7,type:'grass'}];
 let path=planResident(tiles,new Set(['grass']),[],'test');
 let r={path,speed:1.2,started_at:'2026-01-01T00:00:00Z'};
 let now=Date.parse(r.started_at)+500;
 assert.deepEqual(motionAt(r,now),motionAt(r,now));
 assert.ok(motionAt(r,now).moving);
});
