import {test} from 'node:test';
import assert from 'node:assert/strict';
import {allLinks as roads} from '../src/prototypes/lowbeam/freeway/layout/index.ts';
import {places,returnPlaces} from '../src/prototypes/lowbeam/freeway/navigation.ts';
import {destination} from '../src/prototypes/lowbeam/freeway/map/survey.ts';
import {signPlan} from '../src/prototypes/lowbeam/freeway/map/pins.ts';

const near=(n,x,eps=1e-7)=>assert.ok(Math.abs(n-x)<=eps,`${n} should be within ${eps} of ${x}`);

test('NV-97 leaders stay on the paper through fractional pans, filtering and zoom',()=>{
  for (const set of [places,returnPlaces]) for (const scale of [.017,.043,.087]) {
    const pins=set.map(place=>({place,anchor:destination(roads[place.link],place)}));
    const driver=roads[set[0].link].at(set[0].s,-2.4);
    const fit={x:1000,z:250,width:scale*19000,height:scale*14000,scale};
    const plan=signPlan(pins,roads,driver,fit,[]);
    assert.ok(plan(fit).filter(p=>p.alpha>.8).length>=Math.min(25,Math.floor(scale*540)));
    for (const k of [1,1.325,3.1,12,18]) {
      const start={...fit,scale:scale*k}, ref=plan(start);
      for (let frame=0;frame<80;frame++) {
        const dx=frame*3.125, dy=-frame*1.29;
        const now=plan({...start,x:fit.x+dx/start.scale,z:fit.z+dy/start.scale});
        now.forEach(({p,at,alpha},i)=>{
          near(ref[i].at.x-at.x,dx);near(ref[i].at.y-at.y,dy);
          near(ref[i].p.x-p.x,dx);near(ref[i].p.y-p.y,dy);
          near(ref[i].alpha,alpha);
        });
      }
    }
    let prev=plan(fit);
    for (let mag=scale;mag<=2;mag*=1.01) {
      const now=plan({...fit,scale:mag});
      now.forEach(({p,at,alpha},i)=>{
        const old=prev[i];
        if (old.alpha*alpha>0) assert.ok(Math.hypot(at.x-p.x-old.at.x+old.p.x,at.y-p.y-old.at.y+old.p.y)<4);
      });
      prev=now;
    }
  }
});

import {Drive,newProfile,idle,FIXED} from '../src/prototypes/lowbeam/drive.ts';
import {Journey} from '../src/prototypes/lowbeam/freeway/journey.ts';
import {returns,centreLine,shared} from '../src/prototypes/lowbeam/freeway/layout/returns.ts';
import {reverseId,backStation} from '../src/prototypes/lowbeam/freeway/layout/index.ts';
import {plan} from '../src/prototypes/lowbeam/freeway/surface/plan.ts';
import {sites} from '../src/prototypes/lowbeam/freeway/signs/plan.ts';

function drive(link,s,x,car=0,speed=0){
  const profile=newProfile();
  profile.car=car;
  const d=new Drive(profile,0,'cruise');
  const j=new Journey(roads,link,profile);
  d.s=j.s=s;
  j.start(d);
  d.x=x;d.speed=speed;j.sync(d);d.begin();
  return d;
}
test('median openings meet the opposing road at grade and clear road fixtures',()=>{
  let n=0,worst=0;
  for(const road of roads){
    const other=roads[reverseId(road.id)];
    const signs=sites(road).filter(b=>b.side>=0);
    for(const {start,end} of returns[road.id]){
      n++;
      for(let s=start;s<=end;s+=2){
        const peer=backStation(road,s);
        assert.ok(!road.tunnel(s)&&!road.bridge(s));
        near(road.half(s),4.8);
        const gap=road.at(s,centreLine).distanceTo(other.at(peer,centreLine));
        worst=Math.max(worst,gap);
        assert.ok(gap<.03,`${road.name} at ${s} m, ${gap} m step`);
        assert.ok(shared(other.id,peer,-.001));
      }
      for(const post of signs)assert.ok(post.s<start-5||post.s>end+5,road.name+' sign '+post.s);
      for(const pole of plan(road).lamps)assert.ok(pole.side===-1||pole.s<start-1||pole.s>end+1);
    }
  }
  assert.ok(n>=200);
  console.log(n/2,'shared sections, worst joint',worst,'m');
});
test('crossing either way changes the road frame, preserving physical pose, velocity, traffic and GPS',()=>{
  for(const from of roads){
    const d=drive(from.id,220,0);
    const j=d.freeway;
    for(const {start,end} of returns[from.id]){
      // A fresh local odometer avoids accumulating rounding across this sweep.
      const v=drive(from.id,(start+end)*.5,centreLine-.2,0,6);
      const trip=v.freeway,flow=trip.flow;
      trip.select(trip.places[3]);
      v.yaw=-1.28;v.lateral=-v.speed*Math.sin(v.yaw);
      v.x=centreLine+.03;
      const original=from.at(trip.s,v.x);
      const heading=from.frame(trip.s).yaw+v.yaw;
      const before=v.lateral;
      trip.sync(v,FIXED);
      assert.equal(trip.link.id,reverseId(from.id));
      assert.equal(trip.target.name,j.places[3].name);
      assert.equal(trip.flow,flow);
      assert.ok(original.distanceTo(trip.link.at(trip.s,v.x))<.02);
      near(Math.cos(heading-trip.link.frame(trip.s).yaw-v.yaw),1,1e-6);
      near(v.lateral,-before,.02);
      assert.ok(v.roadSpeed<0);
      trip.sync(v,FIXED);
      assert.equal(trip.link.id,reverseId(from.id));
    }
  }
});

test('steering and throttle alone can turn all three cars around on Quay Line',()=>{
  for(const car of [0,1,2]){
    const d=drive(0,290,0,car,2);
    const j=d.freeway;
    const heading=()=>j.link.frame(j.s).yaw+d.yaw;
    const start=heading();
    let across=false,last=start;
    for(let t=0;t<860;t++){
      const yaw=j.link.id===0?Math.abs(d.yaw):Math.PI-d.yaw;
      d.step({...idle(),steer:yaw<3.02?1:0,gas:d.speed<3.8?.45:.04});
      if(d.roadSpeed<0)across=true;
      assert.ok(Math.cos(heading()-last)>.9995);
      last=heading();
    }
    assert.ok(across);
    assert.equal(j.link.id,reverseId(0));
    assert.equal(d.impacts,0);
    assert.equal(d.damage,0);
    assert.ok(Math.cos(heading()-start)<-.995&&d.roadSpeed>3);
  }
});

test('a wrong-way car can drive, collide head-on and displace a van',()=>{
  const d=drive(0,416,-2.4,0,21);
  d.yaw=Math.PI;
  const j=d.freeway;
  const van=j.flow.nearby.find(c=>c.link===j.link);
  assert.ok(van);
  Object.assign(van,{s:408,x:-2.4,lane:-1,kind:4,speed:15,long:2.41,plan:2,change:0,acceleration:0});
  for(let i=0;i<24&&!d.impacts;i++)d.step(idle());
  assert.ok(j.s<415);
  assert.equal(d.impacts,1);
  assert.ok(d.wearNose>0&&d.speed<1);
  assert.ok(van.speed<1&&van.touched);
  assert.equal(d.passes,0);
  assert.equal(d.reverse,false);
});
test('side load moves the real traffic body and the impulse survives a checkpoint',()=>{
  const d=drive(0,402,-.35,0,10);
  const j=d.freeway;
  const car=j.flow.nearby.find(c=>c.link===j.link);
  Object.assign(car,{s:402,x:1.48,lane:1,wide:.9,long:2.17,speed:10,change:0,deflection:-.92,plan:1});
  d.yaw=-.32;
  d.step(idle());
  assert.ok(car.kick>0&&car.x>1.48&&car.touched>0);
  const copy=d.snapshot();
  const x=car.x;
  for(let i=0;i<24;i++){d.step(idle());copy.step(idle());}
  assert.ok(car.x>x+.1);
  const saved=copy.freeway.flow.nearby.find(c=>c.id===car.id);
  assert.deepEqual(saved,car);
});

test('a missed stop uses a real cut and the pump on the return side, including recovery',()=>{
  const d=drive(37,963,0);
  const j=d.freeway;
  const goal=places.find(p=>p.name==='Market Slip'&&p.kind==='fuel');
  const other=returnPlaces[goal.id];
  j.select(goal);
  const leg=j.steps[0];
  assert.equal(leg.turn,true);
  assert.ok(shared(37,leg.to));
  assert.equal(j.path.at(-1),other.link);
  near(j.steps.at(-1).to,other.s);
  near(j.remaining,leg.to-j.s+Math.PI*centreLine+other.s-backStation(j.link,leg.to));
  assert.ok(j.remaining<3000);
  assert.equal(j.nearestPump(),other);
  d.wearNose=1;d.wearRight=1;
  assert.equal(j.dock(d,180),other);
  assert.equal(j.link.id,other.link);
  assert.equal(j.target,null);
  near(j.s,other.s);
});

test('every GPS leg joins the next at a fork, merge, or shared patch of pavement',()=>{
  for(const road of roads) {
    const j=new Journey(roads,road.id,newProfile());
    j.s=road.length*.56;
    for(const goal of j.places){
      const r=j.preview(goal);
      assert.ok(Number.isFinite(r.distance));
      const steps=r.steps;
      let dist=0;
      for(const [i,leg] of steps.entries()){
        const link=roads[leg.link], next=steps[i+1];
        assert.ok(leg.to>=leg.from&&leg.to<=link.length);
        dist+=leg.to-leg.from;
        if(leg.turn){
          assert.equal(next.link,reverseId(leg.link));
          assert.ok(shared(leg.link,leg.to));
          near(next.from,backStation(link,leg.to));
          dist+=Math.PI*centreLine;
        }else if(next){
          assert.ok(link.next.includes(next.link));
          near(leg.to,link.length);near(next.from,0);
        }else assert.ok([goal.link,reverseId(goal.link)].includes(leg.link));
      }
      near(r.distance,dist);
    }
  }
});
