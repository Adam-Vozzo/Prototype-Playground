import {test} from 'node:test';
import assert from 'node:assert/strict';
import {drivers,newProfile} from '../src/prototypes/lowbeam/drive.ts';
import {Walker} from '../src/prototypes/lowbeam/on-foot/path.ts';
import {Visit,places} from '../src/prototypes/lowbeam/meet/visit.ts';
import {crowd,hosts,local,onDeck} from '../src/prototypes/lowbeam/meet/layout.ts';
import {clear} from '../src/prototypes/lowbeam/meet/wayfinding.ts';
import {OverlookWalk} from '../src/prototypes/lowbeam/freeway/overlook/path.ts';
import {regulars} from '../src/prototypes/lowbeam/freeway/overlook/layout.ts';

test('only Mako stands on the roof and casts a personal shadow',()=>{
  assert.deepEqual(onDeck,[hosts[0]]);
  for(const [id,{person}] of hosts.entries()){
    assert.equal(crowd.some(q=>q.x===person.x&&q.z===person.z),id===0);
    assert.ok(clear(places[id].approach,places[id].approach));
  }
  for(const link of [29,83]){
    const {stalls,roof}=new OverlookWalk(link,[]);
    for(const {driver,along,x} of stalls){
      assert.ok(roof.some(box=>box.x===x&&box.z===-along));
      const q=regulars[driver];
      assert.equal(roof.some(box=>box.x===q.x&&box.z===-q.along),driver===0);
    }
  }
});

test('each parked Orca accepts a greeting at either door or either end and keeps its driver through dinner and race choices',()=>{
  const profile=newProfile();
  profile.beaten=5;
  const meet=new Visit(profile,{}, {cue(){},persist(){},note(){}}),walker=new Walker();
  for(const [id,{car}] of hosts.entries()){
    meet.target=id;
    for(const [x,z] of [[1.5,0],[-1.5,0],[0,-3.21],[0,3.21]]){
      const here=local(car,x,z);
      Object.assign(walker,here);
      assert.ok(meet.floor.resolve(walker));
      assert.ok(Math.hypot(here.x-walker.x,here.z-walker.z)<.12);
      walker.yaw=Math.atan2(car.x-walker.x,walker.z-car.z);
      const near=meet.closest(walker,16/9);
      assert.equal(near?.key,'host'+id,drivers[id].name+' at '+[x,z]);
      assert.ok(meet.arrived(near));
      assert.equal(meet.desk(near.key).title,drivers[id].name);
      assert.equal(meet.order('pair',near.key),'pair'+id);
      assert.equal(meet.order('bet',near.key),'race'+id);
      walker.yaw+=Math.PI;
      assert.notEqual(meet.closest(walker,16/9)?.key,near.key);
    }
    profile.udon=id;
    walker.yaw-=Math.PI;
    const drop=meet.closest(walker,16/9);
    assert.equal(drop.title,'Udon for '+drivers[id].name);
    assert.equal(meet.order('give',drop.key),drop.key);
    assert.equal(profile.udon,-1);
    assert.ok(profile.dinner&(1<<id));
  }
  assert.equal(profile.dinner,31);
});
