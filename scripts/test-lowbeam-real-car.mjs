import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BufferGeometry, Matrix4, PerspectiveCamera, Vector3 } from 'three';
import { Drive, FIXED, idle, newProfile } from '../src/prototypes/lowbeam/drive.ts';
import { runningGear } from '../src/prototypes/lowbeam/cars/wheel-angles.ts';
import { Journey } from '../src/prototypes/lowbeam/freeway/journey.ts';
import { allLinks, backStation, reverseId } from '../src/prototypes/lowbeam/freeway/layout/index.ts';
import { returns } from '../src/prototypes/lowbeam/freeway/layout/returns.ts';
import { advance,motorist } from '../src/prototypes/lowbeam/freeway/traffic/drivers.ts';
import { side } from '../src/prototypes/lowbeam/freeway/traffic/geometry.ts';
import { createShutter } from '../src/prototypes/lowbeam/shutter.ts';

function start(id,s,x,car=0,traffic=false) {
  const profile=newProfile();
  profile.car=car;
  const d=new Drive(profile,0,'cruise'), trip=new Journey(allLinks,id,profile);
  d.s=trip.s=s;
  trip.start(d);
  d.x=x;
  trip.sync(d);
  d.begin();
  // Keep opposing drivers out of the geometry checks. Contact tests below
  // use the live population, including its braking, projection and replay.
  if(!traffic){
    trip.flow.nearby=[];
    trip.flow.update=()=>{};
  }
  return d;
}

const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const heading=d=>d.freeway.link.frame(d.freeway.s).yaw+d.yaw;
const position=d=>d.freeway.link.at(d.freeway.s,d.x);
const near=(x,y,eps=1e-7)=>assert.ok(Math.abs(x-y)<eps,`${x} should be within ${eps} of ${y}`);

// Hold full lock in first or R. Back off the pedal around 13 km/h, then
// unwind and drive straight for another second once the turn is complete.
function turn(d,reverse,radians) {
  const trip=d.freeway, cmd={...idle(),steer:1};
  const direction=reverse?1:-1;
  let angle=0,last=heading(d),prev=position(d),changes=0,straight=0;
  for(let tick=0;tick<1600&&straight<120;tick++){
    const road=trip.link,speed=d.speed;
    cmd[reverse?'brake':'gas']=d.speed<3.5?1:0;
    if(angle>radians-.105){cmd.steer=0;straight++;}
    d.step(cmd);
    const h=heading(d),here=position(d),delta=wrap(h-last);
    angle+=delta*direction;
    if(trip.link!==road)changes++;
    assert.ok(Math.abs(delta)<.009);
    near(here.distanceTo(prev),.5*(speed+d.speed)*FIXED,.001);
    near(Math.hypot(d.roadSpeed,d.lateral),d.speed);
    prev=here;last=h;
  }
  near(angle,radians,.08);
  assert.equal(straight,120);
  assert.equal(d.reverse,reverse);
  assert.ok(d.roadSpeed*direction< -3);
  assert.equal(d.impacts,0);
  assert.equal(d.damage,0);
  return changes;
}

test('drive through every median opening from each carriageway with continuous inputs',()=>{
  let count=0;
  for(const road of allLinks)for(const {start:from,end} of returns[road.id]){
    const d=start(road.id,(from+end)/2,0,count%3);
    assert.equal(turn(d,count%2===1,Math.PI),1);
    assert.equal(d.freeway.link.id,reverseId(road.id));
    count++;
  }
  assert.equal(count,2*129);
});

test('full circles cross the paint twice and return to the original road in either gear',()=>{
  for(const car of [0,1,2])for(const reverse of [false,true]){
    const d=start(0,310,0,car);
    assert.equal(turn(d,reverse,Math.PI*2),2);
    assert.equal(d.freeway.link.id,0);
  }
});

test('both ends of every opening stop a car straddling the centre without a sideways jump',()=>{
  let count=0;
  for(const road of allLinks)for(const cut of returns[road.id])for(const side of [-1,1]){
    const reverse=count%4<2;
    const d=start(road.id,side>0?cut.end-9:cut.start+9,5.64,count%3);
    d.reverse=reverse;
    d.speed=reverse?10:29;
    d.yaw=(side>0)!==reverse?0:Math.PI;
    for(let i=0;i<140;i++){
      const here=position(d),h=heading(d),speed=d.speed;
      d.step(idle());
      assert.ok(position(d).distanceTo(here)<speed*FIXED+.002);
      assert.ok(Math.abs(wrap(heading(d)-h))<.014);
      near(Math.hypot(d.lateral,d.roadSpeed),d.speed);
    }
    assert.equal(d.freeway.link,road);
    assert.equal(d.impacts,1);
    assert.ok(d.damage>0&&d.speed<.5);
    count++;
  }
});

test('at walking pace the rear axle rolls without scrubbing or spinning the tyres',()=>{
  for(const car of [0,1,2])for(const reverse of [false,true]){
    const d=start(0,310,0,car),{rearZ,tyreRadius}=runningGear[car].body;
    const rear=()=>new Vector3(0,0,rearZ).applyAxisAngle(up,heading(d)).add(position(d));
    const up=new Vector3(0,1,0),cmd={...idle(),steer:1};
    d.steer=1;d.reverse=reverse;d.speed=.55;
    let distance=0,roll=0,scrub=0;
    for(let i=0;i<150;i++){
      const before=rear(),h=heading(d),a=d.angles.radians.slice();
      cmd[reverse?'brake':'gas']=d.speed<.55?1:0;
      d.step(cmd);
      if(i<4)continue;
      const delta=rear().sub(before),mid=h+.5*wrap(heading(d)-h);
      distance+=delta.length();
      scrub+=Math.abs(delta.x*Math.cos(mid)-delta.z*Math.sin(mid));
      for(const side of [0,1])roll+=wrap(d.angles.radians[side]-a[side])*tyreRadius*.5;
    }
    assert.ok(distance>.6);
    assert.ok(scrub<.004*distance);
    near(roll/distance,reverse?-1:1,.002);
  }
});

test('a reversing rail strike preserves the velocity vector and scuffs the exposed flank',()=>{
  for(const reverse of [true,false])for(const facingBack of [true,false]){
    const d=start(0,430,2.9);
    d.speed=reverse?7:10;
    d.reverse=reverse;
    d.yaw=(facingBack?Math.PI:0)+(reverse===facingBack?-.42:.42);
    d.lateral=-d.signedSpeed*Math.sin(d.yaw);
    for(let i=0;i<100;i++){
      d.step(idle());
      near(Math.hypot(d.lateral,d.roadSpeed),d.speed);
      assert.ok(d.x<=d.rightLimit+.013);
    }
    assert.ok((facingBack?d.wearLeft:d.wearRight)>0);
    assert.equal(facingBack?d.wearRight:d.wearLeft,0);
  }
});

test('either bumper can push a stopped van and the driver brakes again on release',()=>{
  for(const reverse of [false,true]){
    const d=start(0,416,-2.4,0,true),trip=d.freeway;
    const van=trip.flow.nearby.find(c=>c.link===trip.link);
    Object.assign(van,{s:410,x:-2.4,lane:-1,kind:4,speed:0,long:2.41,plan:2,change:0,acceleration:0});
    d.yaw=reverse?0:Math.PI;
    const push={...idle(),[reverse?'brake':'gas']:1};
    for(let i=0;i<240&&!van.touched;i++)d.step(push);
    assert.ok(van.touched>0);
    const at=van.s;
    for(let i=0;i<180;i++){
      d.step(push);
      near(trip.s-van.s,4.55,.012);
      near(d.speed,Math.hypot(d.lateral,d.roadSpeed));
    }
    assert.ok(van.s<at-2&&van.shove< -1);
    assert.equal(d.impacts,1);
    assert.equal(d.passes,0);
    const replay=d.snapshot();
    for(let i=0;i<120;i++){
      d.step({...idle(),hand:true});
      replay.step({...idle(),hand:true});
    }
    assert.equal(van.shove,0);
    assert.deepEqual(replay.freeway.flow.nearby.find(c=>c.id===van.id),van);
  }
});

test('a bumper reaching across the median meets a truck before the road changes',()=>{
  for(const id of [0,reverseId(0)])for(const yaw of [-1.15,-2.1]){
    const d=start(id,310,5.42,1,true),trip=d.freeway;
    const truck=trip.flow.nearby.find(c=>c.link.id===reverseId(id));
    Object.assign(truck,{s:backStation(trip.link,trip.s),x:2.4,lane:1,kind:5,wide:1.17,long:3.7,
      speed:0,plan:2,change:0,acceleration:0,deflection:0});
    d.yaw=yaw;d.speed=3;
    let changes=0,firstContact;
    for(let i=0;i<180;i++){
      const before=position(d),speed=d.speed,old=trip.link;
      d.step({...idle(),gas:.65});
      if(old!==trip.link)changes++;
      if(d.impacts)firstContact??=trip.link.id;
      assert.ok(position(d).distanceTo(before)<speed*FIXED+.008);
    }
    assert.equal(firstContact,id);
    assert.equal(d.impacts,1);
    assert.ok(changes<=1&&truck.x<2.35);
    assert.equal(d.passes,0);assert.equal(d.inDraft,0);
  }
});

test('a shove carries a released car backwards across every fork and merge',()=>{
  for(const from of allLinks)for(const id of from.next){
    const road=allLinks[id],car=motorist(3,road,.03,()=>.26);
    Object.assign(car,{speed:0,shove:-6,previous:from.id,touched:1.6});
    if(road.prev.length===2)car.lane=side(road.prev,from.id);
    car.x=car.lane*(road.half(car.s)-2.4);
    const before=road.at(car.s,car.x);
    advance(car,FIXED,allLinks);
    assert.equal(car.link,from);
    near(car.s,from.length-.02);
    near(from.at(car.s,car.x).distanceTo(before),.05,.0001);
    near(car.indicator,0,.005);
  }
});

test('motion blur tracks the actual car at every heading, including reverse',t=>{
  const geometry=new BufferGeometry();
  const shutter=createShutter({setRenderTarget(){},render(){}},geometry,false);
  t.after(()=>{shutter.dispose();geometry.dispose();});
  const input={width:640,height:360,depthTexture:{},texture:{}};
  const camera=new PerspectiveCamera(),d=start(0,310,0);
  const u=shutter.pass.material.uniforms;
  d.speed=10;
  for(const reverse of [false,true])for(const yaw of [0,-Math.PI/2,Math.PI,Math.PI/2]){
    d.yaw=yaw;d.reverse=reverse;
    d.lateral=-d.signedSpeed*Math.sin(yaw);
    const {r,u:up,f}=d.road.frame(d.s);
    camera.matrixWorld.makeBasis(r,up,f.negate()).setPosition(position(d)).multiply(new Matrix4().makeRotationY(yaw));
    camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
    shutter.expose(input,camera,{drive:d,motion:1,pose:0},1);
    // The camera here rides at the model origin. In that local frame the
    // previous pose differs only by the distance rolled during exposure.
    const previous=camera.projectionMatrixInverse.clone().multiply(u.clipFromLastBody.value);
    const expected=new Matrix4().makeTranslation(0,0,-d.signedSpeed*.0116);
    previous.elements.forEach((n,i)=>near(n,expected.elements[i]));
  }
});
