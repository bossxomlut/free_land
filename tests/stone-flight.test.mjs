import test from 'node:test';
import assert from 'node:assert/strict';
import {Group} from 'three';
import {stoneFlight,LAUNCH_DISTANCE} from '../src/cultivation/stone-flight.mjs';

test('stone launches at threshold and becomes selectable after returning',()=>{
 const root=new Group(),handle=new Group(),stone=new Group();
 root.add(handle);handle.add(stone);
 const flight=stoneFlight(root,stone,handle,0,0);
 flight.update(0);
 flight.startDrag();
 assert.equal(flight.canSelect(),false);
 assert.equal(flight.drag(LAUNCH_DISTANCE-.01),false);
 handle.position.x=LAUNCH_DISTANCE;
 assert.equal(flight.drag(LAUNCH_DISTANCE),true);
 flight.update(.8);flight.update(3.8);flight.update(6.8);
 assert.equal(flight.canSelect(),false);
 flight.update(8.41);
 assert.equal(flight.canSelect(),true);
 assert.ok(Math.abs(stone.position.x-1.55)<.001);
});

test('short drags return without launching and reset cancels flight',()=>{
 const root=new Group(),handle=new Group(),stone=new Group();
 root.add(handle);handle.add(stone);
 const flight=stoneFlight(root,stone,handle,1,1);
 flight.update(0);flight.startDrag();handle.position.x=.3;
 flight.endDrag();flight.update(1.61);
 assert.equal(flight.canSelect(),true);
 flight.startDrag();flight.drag(1);flight.reset();
 assert.equal(flight.canSelect(),true);
 assert.equal(handle.position.x,0);
});
