import assert from 'node:assert/strict';
import test from 'node:test';
import {ChaseArm} from '../src/prototypes/lowbeam/chase.ts';
import {cruiseLinks} from '../src/prototypes/lowbeam/freeway/layout/pass.ts';
import {ibisRoofY,IBIS_BODY} from '../src/prototypes/lowbeam/cars/ibis-spec.ts';

test('the chase arm trails a steady turn across north and settles at the same rate on different displays',()=>{
  for(const side of [-1,1])for(const hz of [24,30,60,72,120,144]){
    const arm=new ChaseArm();
    let delta;
    const angle=i=>side*(3+.29*i/hz);
    for(let i=0;i<=hz;i++){
      const a=angle(i);
      delta=arm.turn(Math.atan2(Math.sin(a),Math.cos(a)),1/hz,22,13,1);
    }
    const decay=Math.exp(-4.29);
    const expected=.29*(1-decay+1.63*(1-5.29*decay))/4.29;
    assert.ok(Math.abs(delta+side*expected)<1e-8);
    const paused=arm.turn(angle(hz),0,22,13,1);
    assert.equal(paused,delta);
    for(let i=0;i<hz;i++)delta=arm.turn(angle(hz),1/hz,22,13,1);
    assert.ok(Math.abs(delta)<.010);
  }
});

test('the car can show its flank on both Nami bends with no steering input relative to the road',()=>{
  const route=cruiseLinks[108];
  for(const [s,sign] of [[1800,1],[4560,-1]]){
    const arm=new ChaseArm();
    let peak=0;
    for(let i=0;i<240;i++){
      const p=route.frame(s+i/3);
      const turn=arm.turn(Math.atan2(-p.f.x,-p.f.z),1/60,20,13,1);
      peak=Math.max(peak,turn*sign);
      assert.ok(Math.abs(turn)<=.265);
    }
    assert.ok(peak>.158,'turn at '+s+' lost its lag');
  }
});

test('low-speed manoeuvres settle quickly, hard spins are bounded and cuts clear history',()=>{
  const arm=new ChaseArm();
  const turn=(a,speed=21,motion=1,cut=false)=>arm.turn(a,1/60,speed,13,motion,cut);
  assert.equal(turn(2),0);
  assert.equal(turn(2.45),-.265);
  assert.equal(turn(2.55,21,1,true),0);
  assert.equal(turn(2.83,21,0),0);
  assert.equal(turn(2.83),0);
  assert.equal(turn(1),0);
  turn(.8,2);
  for(let i=0;i<24;i++)turn(.8,2);
  assert.ok(Math.abs(turn(.8,2))<.002);
});

test('Ibis roof rises smoothly over the unchanged driving position',()=>{
  const eye=IBIS_BODY.eye;
  let top=0,last=-1;
  for(let i=0;i<=100;i++){
    const h=ibisRoofY(0,i/100);
    assert.ok(h>ibisRoofY(1,i/100));
    if(i)assert.ok(Math.abs(last-h)<.003);
    top=Math.max(top,h);last=h;
  }
  assert.ok(Math.abs(top-IBIS_BODY.height)<.002);
  assert.ok(ibisRoofY(eye.x/.61,(eye.z+.435)/.65)-eye.y>.19);
});
